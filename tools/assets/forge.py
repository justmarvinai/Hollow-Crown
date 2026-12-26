"""Turns sculpted pieces into a rigged, textured game model.

A Piece is either a solid (signed distance function) or a sheet (parametric cloth). Coarse shape goes into the
mesh. Fine relief, colour, wear and shade are evaluated per texel straight from the maths, so nothing is lost to
the low triangle count. Normals are stored in bind space and rotated by the bones in the game's shader.
"""
import json, os, struct, time
import numpy as np
import numba as nb
import fast_simplification, xatlas
from PIL import Image
from scipy import ndimage
from skimage import measure
from kit import A, Frame, bake_ao, norm, smooth_normals

FAST = bool(os.environ.get('FAST'))
lin = lambda c: np.where(np.asarray(c) <= .04045, np.asarray(c) / 12.92, ((np.asarray(c) + .055) / 1.055) ** 2.4)
_P = np.random.default_rng(3).random((64, 64, 64)).astype(np.float32)


@nb.njit(parallel=True, fastmath=True, cache=True)
def _fbm(p, o, T):
    out = np.empty(len(p), np.float32)
    for n in nb.prange(len(p)):
        x, y, z = p[n, 0], p[n, 1], p[n, 2]; s = 0.; a = .5; t = 0.
        for _ in range(o):
            i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - i, y - j, z - k
            u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); i0, i1, j0, j1, k0, k1 = i & 63, (i + 1) & 63, j & 63, (j + 1) & 63, k & 63, (k + 1) & 63
            c00 = T[i0, j0, k0] * (1 - u) + T[i1, j0, k0] * u; c10 = T[i0, j1, k0] * (1 - u) + T[i1, j1, k0] * u; c01 = T[i0, j0, k1] * (1 - u) + T[i1, j0, k1] * u; c11 = T[i0, j1, k1] * (1 - u) + T[i1, j1, k1] * u
            s += a * ((c00 * (1 - v) + c10 * v) * (1 - w) + (c01 * (1 - v) + c11 * v) * w); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 17.1; z = z * 2.03 + 17.1
        out[n] = s / t
    return out


def noise(p, f=1., o=3, seed=0.): return _fbm(np.asarray(p, np.float64) * f + seed, o, _P)


class Piece:
    def __init__(s, name, paint, skin, fn=None, lo=None, hi=None, vox=.006, tris=1500, frame=None, relief=None, sheet=None, res=(40, 30), closed=False, thick=0., density=1., cull=True, ao=1., edge=.006, flip=False, swell=None, raw=None, lit=False):
        s.__dict__.update({k: v for k, v in locals().items() if k != 's'})

    def P(s, uv):  # sheet surface with thickness side in uv[:,2]
        return s.sheet(uv[:, 0], uv[:, 1])

    def build(s):
        if s.raw:                             # ready-made strips and petals: v, f, n, per-vertex q
            v, f, n, q = s.raw; k = len(v)
            if s.lit: s.v, s.f, s.n, s.q = v, f, n, q; return s          # lies flat on something: seen from one side only
            s.v, s.n, s.q = np.concatenate([v, v]), np.concatenate([n, -n]), np.concatenate([q, q]); s.f = np.concatenate([f, f[:, ::-1] + k]); return s
        if s.sheet:
            nu, nv = s.res; u, w = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); u, w = u.ravel(), w.ravel(); v = s.sheet(u, w)
            i = np.arange(nu * nv).reshape(nu, nv); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
            if s.flip: f = f[:, ::-1]
            n = smooth_normals(v, f)
            if s.closed: N = n.reshape(nu, nv, 3); e = norm(N[0] + N[-1]); N[0] = N[-1] = e; n = N.reshape(-1, 3)
            uv = np.stack([u, w, np.zeros_like(u)], 1)
            if s.thick:  # inner face, so cloth has a visible underside
                rim = i[:, -1]; k = len(v); v = np.concatenate([v, v - n * s.thick]); f = np.concatenate([f, f[:, ::-1] + k]); uv = np.concatenate([uv, uv + A(0, 0, 1)]); n = np.concatenate([n, -n])
                edges = [i[:, -1]] + ([] if s.closed else [i[0], i[-1]]) + [i[:, 0]]
                inner = [i[:, -2]] + ([] if s.closed else [i[1], i[-2]]) + [i[:, 1]]; V, N_, U, T, o = [v], [n], [uv], [f], len(v)
                for e, g in zip(edges, inner):                               # the rim has corners of its own that look outward. Shared ones turn from front to back halfway and bake black
                    m = len(e); w_ = v[e] - v[g]; w_ = norm(w_ - n[e] * (w_ * n[e]).sum(1)[:, None]); a = np.arange(m - 1) + o; b = a + 1; t = np.concatenate([np.stack([a, b, b + m], 1), np.stack([a, b + m, a + m], 1)]); P = np.concatenate([v[e], v[e + k]]); c = np.cross(P[1] - P[0], P[m + 1] - P[0]) @ w_[0]
                    V.append(P); N_.append(np.concatenate([w_, w_])); U.append(np.concatenate([uv[e] + A(0, 0, .25)] * 2)); T.append(t if c > 0 else t[:, ::-1]); o += 2 * m
                v, n, uv, f = np.concatenate(V), np.concatenate(N_), np.concatenate(U), np.concatenate(T)
            s.v, s.f, s.n, s.q = v, f, n, uv; return s
        lo, hi = np.asarray(s.lo, float), np.asarray(s.hi, float); ax = [np.arange(lo[i] - s.vox * 2, hi[i] + s.vox * 2.5, s.vox) for i in range(3)]
        g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([s.fn(x) for x in np.array_split(g, max(1, len(g) // 300000))]).reshape([len(a) for a in ax])
        if d.min() > 0 or d.max() < 0: raise ValueError(f'{s.name}: empty')
        v, f, _, _ = measure.marching_cubes(d, 0, spacing=(s.vox,) * 3); v = v + A(*[a[0] for a in ax])
        if getattr(s, 'solo', False):         # drop crumbs that came loose
            from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
            _, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v),) * 2), directed=False); big = np.bincount(lab)[lab[f[:, 0]]] > (.03 if s.solo is True else s.solo) * len(v); f = f[big]; u, f = np.unique(f, return_inverse=True); v, f = v[u], f.reshape(-1, 3)
        if len(f) > s.tris: v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), 1 - s.tris / len(f), agg=5)
        v = v.astype(float)
        for _ in range(3): v -= s.grad(s.fn, v, s.vox * .5) * np.clip(s.fn(v), -s.vox, s.vox)[:, None]   # back onto the true surface
        n = s.grad(s.fn, v, s.vox * .6); t = v[f]; fl = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * n[f].mean(1)).sum(1) < 0; f = f.copy(); f[fl] = f[fl][:, ::-1]
        s.q = v; s.v, s.n = (v, n) if s.frame is None else (s.frame.back(v), n @ s.frame.R); s.f = f; return s

    @staticmethod
    def grad(fn, p, e):
        k = A(1, -1, -1), A(-1, -1, 1), A(-1, 1, -1), A(1, 1, 1); return norm(sum(np.outer(fn(p + d * e), d) for d in k))

    def bake(s, q, n0):
        """q: local points or sheet uvs; n0: mesh normal in bind space -> normal, rgb, metal, rough, glow, cavity"""
        if s.raw: n = n0; ctx = dict(p=q[:, :3] * 0, n=n, uv=q, edge=np.zeros(len(q)), cav=np.zeros(len(q)), h=np.zeros(len(q)))
        elif s.sheet:
            e = 1.2e-3; back = q[:, 2] > .5; u, w = q[:, 0], q[:, 1]
            def pt(u, w):
                p = s.sheet(u, w); return p
            c = pt(u, w); du = (pt(u + e, w) - pt(u - e, w)) / (2 * e); dv = (pt(u, w + e) - pt(u, w - e)) / (2 * e); n = norm(np.cross(du, dv)); sg = np.sign((n * n0).sum(1)); n = n * np.where(sg == 0, 1, sg)[:, None]
            if s.relief:
                h = s.relief(q, c); hu = (s.relief(q + A(e, 0, 0), None) - s.relief(q - A(e, 0, 0), None)) / (2 * e); hv = (s.relief(q + A(0, e, 0), None) - s.relief(q - A(0, e, 0), None)) / (2 * e)
                # surface gradient of the height field on a skewed basis
                E, F, G = (du * du).sum(1), (du * dv).sum(1), (dv * dv).sum(1); D = np.maximum(E * G - F * F, 1e-12); g = du * ((G * hu - F * hv) / D)[:, None] + dv * ((E * hv - F * hu) / D)[:, None]
                n = norm(n - g * np.where(back, .5, 1)[:, None])
            rim = (q[:, 2] > .1) & (q[:, 2] < .4); n = np.where(rim[:, None], n0, n)
            ctx = dict(p=c, n=n, uv=q, back=back, edge=np.zeros(len(q)), cav=np.zeros(len(q)), h=h if s.relief else np.zeros(len(q)))
        else:
            fn = s.fn if s.relief is None else (lambda p: s.fn(p) - s.relief(p)); p = q
            for _ in range(2): p = p - s.grad(fn, p, .0012) * np.clip(fn(p), -.004, .004)[:, None]
            n = s.grad(fn, p, .0009); e = s.edge; edge = np.clip((fn(p - n * e) + e) / e, 0, 1); cav = np.clip((e - fn(p + n * e)) / e, 0, 1)
            ctx = dict(l=p, p=p if s.frame is None else s.frame.back(p), n=n, edge=edge, cav=cav, h=s.relief(p) if s.relief else np.zeros(len(p)))
            if s.frame is not None: n = n @ s.frame.R
            ctx['n'] = n
        c, m, r, g, *d = s.paint(ctx); N = len(q); b = lambda x: np.broadcast_to(np.asarray(x, float), (N,)); return n, np.clip(np.broadcast_to(c, (N, 3)), 0, 1), b(m), b(r), b(g), b(d[0] if d else 0)


@nb.njit(cache=True)
def _raster(uv, f, S):
    tid = np.full((S, S), -1, np.int32); ba = np.zeros((S, S, 3), np.float32)
    for t in range(len(f)):
        a, b, c = uv[f[t, 0]], uv[f[t, 1]], uv[f[t, 2]]; x0 = max(int(min(a[0], b[0], c[0])) - 1, 0); x1 = min(int(max(a[0], b[0], c[0])) + 2, S); y0 = max(int(min(a[1], b[1], c[1])) - 1, 0); y1 = min(int(max(a[1], b[1], c[1])) + 2, S)
        D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(D) < 1e-9: continue
        for y in range(y0, y1):
            for x in range(x0, x1):
                px, py = x + .5, y + .5; w1 = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / D; w2 = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / D; w0 = 1 - w1 - w2; m = min(w0, w1, w2)
                if m >= -.02 or (m > -.35 and tid[y, x] < 0):
                    if tid[y, x] >= 0 and min(ba[y, x, 0], ba[y, x, 1], ba[y, x, 2]) >= m: continue
                    tid[y, x] = t; ba[y, x, 0], ba[y, x, 1], ba[y, x, 2] = w0, w1, w2
    return tid, ba


def chain(p, joints, band):
    """weights along a limb: joints[i] separates bone i and i+1. joints: list of (point, axis)"""
    w = [np.ones(len(p))]
    for (o, ax) in joints:
        t = np.clip(((p - o) @ ax) / band * .5 + .5, 0, 1); t = t * t * (3 - 2 * t); w.append(w[-1] * t); w[-2] = w[-2] * (1 - t)
    return np.stack(w, 1)


def forge(name, pieces, bones, out, size=1024, meta=None, ao_dist=.45, log=True, origin=None, occluder=None, apart=False):
    """bones: list of (name, parent, bind position). Writes <name>.bin, <name>_c/_n/_m.avif. origin: save relative to this point. occluder: (v, f) of something that only casts shade.
    apart: the groups are never seen together, so they don't shade each other"""
    if FAST: size = min(size, 900)
    t0 = time.time(); say = lambda *a: log and print(f'[{name}] {time.time() - t0:5.1f}s', *a, flush=True); ix = {b[0]: i for i, b in enumerate(bones)}
    for p in pieces:
        p.build()
        if p.swell: o_, k_ = p.swell; p.v = (p.v - o_) * k_ + o_ + getattr(p, 'shift', 0)   # larger than life, without touching the sculpt
    # throw away triangles nobody can ever see
    V, F, N, pid, o = [], [], [], [], 0
    for k, p in enumerate(pieces): V.append(p.v); F.append(p.f + o); N.append(p.n); pid.append(np.full(len(p.f), k)); o += len(p.v)
    V, F, N, pid = np.concatenate(V), np.concatenate(F), np.concatenate(N), np.concatenate(pid); Q = np.concatenate([p.q for p in pieces]); say(len(F), 'triangles sculpted')
    g = dict(v=V, f=F, n=N); bake_ao(g, dist=.25, samples=24, ground=False); gh = np.array([getattr(p, 'ghost', False) for p in pieces])[pid]
    if gh.any(): g2 = dict(v=V, f=F[~gh], n=N); bake_ao(g2, dist=.25, samples=24, ground=False); own = np.zeros(len(V), bool); own[F[gh].ravel()] = True; g['ao'] = np.where(own, g['ao'], g2['ao'])  # somebody may go without these pieces, so what lies under them must be whole and lit
    cull = np.array([p.cull for p in pieces])[pid]; keep = ~((g['ao'][F].max(1) < .012) & cull); F, pid = F[keep], pid[keep]; say(len(F), 'kept')
    dens = np.array([p.density for p in pieces]); vd = np.ones(len(V)); vd[F.ravel()] = np.repeat(dens[pid], 3)
    vm, idx, uv = [], [], []; at = xatlas.Atlas(); cnt = []
    for k in range(len(pieces)):
        f = F[pid == k]; u, inv = np.unique(f, return_inverse=True); at.add_mesh((V[u] * dens[k]).astype(np.float32), inv.reshape(-1, 3).astype(np.uint32), N[u].astype(np.float32)); cnt.append(u)
    co = xatlas.ChartOptions(); co.max_iterations = 2; po = xatlas.PackOptions(); po.resolution = size; po.padding = 3; po.bilinear = True; po.create_image = False; at.generate(co, po)
    W, H = at.width, at.height; fid = []; o = 0
    for k in range(len(pieces)): m, i, t = at[k]; vm.append(cnt[k][m]); idx.append(i + o); uv.append(t); fid.append(np.full(len(i), k)); o += len(m)
    vm, idx, uv, fid = np.concatenate(vm), np.concatenate(idx).astype(int), np.concatenate(uv), np.concatenate(fid); uv = uv * A(W, H) / max(W, H); say(f'atlas {W}x{H}, {len(vm)} vertices')
    v, n, q = V[vm], N[vm], Q[vm]; tid, ba = _raster(uv * size, idx, size); ok = tid >= 0; T = tid[ok]; B = ba[ok]; B = np.clip(B, 0, 1); B /= B.sum(1, keepdims=True); mix = lambda a: (a[idx[T]] * B[..., None]).sum(1); qp, np_ = mix(q), norm(mix(n)); own = fid[T]
    im = {k: np.zeros((size, size, 3), np.float32) for k in 'cnm'}; glow, dyed = np.zeros((size, size), np.float32), np.zeros((size, size), np.float32); C, Nn, M, Gl, Dy = np.zeros((len(T), 3)), np.zeros((len(T), 3)), np.zeros((len(T), 3)), np.zeros(len(T)), np.zeros(len(T))
    for k, p in enumerate(pieces):
        s = own == k
        if s.any(): Nn[s], C[s], M[s, 2], M[s, 1], Gl[s], Dy[s] = p.bake(qp[s], np_[s])
    say('painted')
    away = 0
    if apart: names = [getattr(p, 'group', None) for p in pieces]; away = np.concatenate([np.full(len(at[k][0]), names.index(names[k])) for k in range(len(pieces))])[:, None] * A(9., 0, 0)
    ao = ao_image(v + away, idx, n, uv, size, ao_dist, 10 if FAST else 24, occluder); st = np.array([p.ao for p in pieces])[own]; a = np.clip(ao[ok], 0, 1)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
    e = np.concatenate([idx[:, :2], idx[:, 1:]]); ch = connected_components(coo_matrix((np.ones(len(e)), e.T), (len(v), len(v))), False)[1][idx[T, 0]]; tiny = np.bincount(ch)[ch] < 260
    if tiny.any() and not tiny.all(): a[tiny] = np.percentile(a[~tiny][cKDTree(qp[~tiny]).query(qp[tiny], k=60)[1]], 75, axis=1)           # islands of a few pixels are missed by the shade bake and came out black
    a = 1 - (1 - a) * st; M[:, 0] = a; say('shade baked')
    shade = np.clip(a, 0, 1)[:, None]; C = C * (A(.52, .47, .55) + (1 - A(.52, .47, .55)) * shade ** .8)   # painterly: creases drift toward a cool brown
    im['c'][ok] = C; im['n'][ok] = Nn * .5 + .5; im['m'][ok] = M; glow[ok] = Gl; dyed[ok] = Dy; has = Dy.max() > .01
    near = ndimage.distance_transform_edt(~ok, return_distances=False, return_indices=True); fill = lambda x: x[near[0], near[1]]; b8 = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8); os.makedirs(out, exist_ok=True)
    Image.fromarray(*((b8(np.dstack([fill(im['c']), fill(dyed)])), 'RGBA') if has else (b8(fill(im['c'])),))).save(f'{out}/{name}_c.avif', quality=80, subsampling='4:4:4', speed=6); Image.fromarray(b8(fill(im['n']))).save(f'{out}/{name}_n.avif', quality=76, subsampling='4:4:4', speed=6)
    Image.fromarray(b8(np.dstack([fill(im['m']), fill(glow)])), 'RGBA').save(f'{out}/{name}_m.avif', quality=68, subsampling='4:4:4', speed=6)
    # skin
    wt = np.zeros((len(V), len(bones)), np.float32); o = 0
    for p in pieces:
        k = len(p.v)
        if isinstance(p.skin, str): wt[o:o + k, ix[p.skin]] = 1
        else:
            names, w = p.skin(p.q if p.sheet else p.v)
            for j, b in enumerate(names): wt[o:o + k, ix[b]] += w[:, j]
        o += k
    wt = wt[vm]; top = np.argsort(-wt, 1)[:, :4]; tw = np.take_along_axis(wt, top, 1); tw /= tw.sum(1, keepdims=True); tb = np.round(tw * 255).astype(int); tb[:, 0] += 255 - tb.sum(1)
    uv = mend(uv, idx, v, n, size)
    if origin is not None: v = v - origin
    if any(getattr(p, 'group', None) for p in pieces):                  # pieces of one group stand together, so the game can leave a hat or an apron out
        g = np.array([getattr(p, 'group', None) or 'main' for p in pieces])[fid]; at_ = np.r_[0, np.flatnonzero(g[1:] != g[:-1]) + 1, len(g)]; meta = dict(meta or {}, regions={str(g[a]): [int(a * 3), int((b - a) * 3)] for a, b in zip(at_, at_[1:])})
    pack(f'{out}/{name}.bin', dict(bones=[dict(n=b[0], p=ix.get(b[1], -1), t=[round(float(x), 5) for x in b[2]]) for b in bones], tris=len(idx), **(meta or {})),
         pos=v.astype(np.float32), nor=(np.clip(np.column_stack([n, 0 * n[:, 0]]), -1, 1) * 127).round().astype(np.int8), uv=(np.clip(uv, 0, 1) * 65535).round().astype(np.uint16), si=top.astype(np.uint8), sw=tb.astype(np.uint8), idx=idx.astype(np.uint16 if len(v) < 65536 else np.uint32))
    say('done', os.path.getsize(f'{out}/{name}.bin') // 1024, 'KB mesh,', sum(os.path.getsize(f'{out}/{name}_{k}.avif') for k in 'cnm') // 1024, 'KB textures')


def mend(uv, idx, v, n, size, small=60):
    """slivers that got an island of a few pixels show their neighbours' colours as thin lines. They take one spot of the nearest large island instead"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
    e = np.concatenate([idx[:, :2], idx[:, 1:]]); ch = connected_components(coo_matrix((np.ones(len(e)), e.T), (len(v), len(v))), False)[1]; q = uv[idx] * size; a, b = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; area = np.bincount(ch[idx[:, 0]], .5 * np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]), ch.max() + 1); tiny = area < small; big = ~tiny[ch]
    if big.all() or not big.any(): return uv
    uv = uv.copy(); T = cKDTree(np.column_stack([v[big], n[big] * .004])); at = np.where(big)[0]
    for c in np.where(tiny)[0]:
        k = ch == c
        if k.any(): uv[k] = uv[at[T.query(np.r_[v[k].mean(0), norm(n[k].mean(0)) * .004])[1]]]
    return uv


def pack(path, meta, **arr):
    """[u32 json length][json][buffers, 4-byte aligned]"""
    bufs, off, bl = {}, 0, []
    for k, a in arr.items(): b = np.ascontiguousarray(a).tobytes(); b += b'\0' * (-len(b) % 4); bufs[k] = dict(o=off, n=int(a.size), s=int(a.shape[1]) if a.ndim > 1 else 1, t=a.dtype.name); off += len(b); bl.append(b)
    j = json.dumps(dict(meta, buffers=bufs), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<I', len(j)) + j + b''.join(bl))


def ao_image(v, f, n, uv, size, dist, spp=24, occluder=None):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = spp; w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = dist
    me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], f.tolist()); me.update(); u = me.uv_layers.new(name='u'); u.data.foreach_set('uv', np.column_stack([uv[f.ravel(), 0], uv[f.ravel(), 1]]).astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist()); o = bpy.data.objects.new('o', me); s.collection.objects.link(o); S = size // 2; img = bpy.data.images.new('a', S, S, float_buffer=True)
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; me.materials.append(m); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if occluder is not None: ov, of = occluder; om = bpy.data.meshes.new('q'); om.from_pydata(np.stack([ov[:, 0], -ov[:, 2], ov[:, 1]], 1).tolist(), [], of.tolist()); om.update(); s.collection.objects.link(bpy.data.objects.new('q', om))
    s.render.bake.margin = 6; bpy.ops.object.bake(type='AO')
    a = np.empty(S * S * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(S, S, 4)[..., 0]; a = ndimage.median_filter(a, 3); return np.clip(ndimage.zoom(a, size / S, order=1), 0, 1)


# ---------- look at the result ----------
def preview(path, outpng, views=((20, 8),), size=(420, 640), spp=20, target=(0, .95, 0), span=2.25, extra=(), floor=0.):
    """Cycles turntable of a forged model in its bind pose"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.render.film_transparent = False
    root = {}
    for pth in (path, *extra):
        me_, bf = unpack(pth + '.bin'); root = root or {b['n']: b['t'] for b in me_['bones']}; v = bf['pos'] + (np.array(root[me_['bones'][0]['n']]) if len(me_['bones']) == 1 and not me_.get('body') else 0); f = bf['idx'].reshape(-1, 3); uv = bf['uv'] / 65535; T = {k: np.asarray(Image.open(f'{pth}_{k}.avif').convert('RGBA'), np.float32) / 255 for k in 'cnm'}
        me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], f.tolist()); me.update(); u = me.uv_layers.new(name='u'); u.data.foreach_set('uv', uv[f.ravel()].astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
        o = bpy.data.objects.new('o', me); s.collection.objects.link(o); m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); L = nt.links.new
        def tex(k, cs):
            im = bpy.data.images.new(k, *T[k].shape[:2][::-1], float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(cs(T[k]).astype(np.float32).ravel()); n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; return n
        c = tex('c', lambda x: np.dstack([lin(x[..., :3]), x[..., 3:] * 0 + 1])); r = tex('m', lambda x: x); n = tex('n', lambda x: np.dstack([x[..., 0], 1 - x[..., 2], x[..., 1], x[..., 3] * 0 + 1]))
        L(c.outputs[0], b.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); L(r.outputs[0], sp.inputs[0]); L(sp.outputs[1], b.inputs['Roughness']); L(sp.outputs[2], b.inputs['Metallic']); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.space = 'OBJECT'; L(n.outputs[0], nm.inputs['Color']); L(nm.outputs[0], b.inputs['Normal'])
        L(c.outputs[0], b.inputs['Emission Color']); L(r.outputs[1], b.inputs['Emission Strength']); me.materials.append(m)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, floor)); gm = bpy.data.materials.new('g'); gm.use_nodes = True; next(x for x in gm.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.13, .17, .06, 1); bpy.context.object.data.materials.append(gm)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .7, 1, 1); bg.inputs[1].default_value = .75
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 4.2; sun.angle = .02; sun.color = (1, .87, .68); so = bpy.data.objects.new('s', sun); so.rotation_euler = (.85, .25, -.75); s.collection.objects.link(so); s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    cam = bpy.data.cameras.new('c'); cam.lens = 85; cam.sensor_width = 36; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; s.render.resolution_x, s.render.resolution_y = size; ims = []
    from mathutils import Vector
    for az, el in views:
        a, e = np.radians(az), np.radians(el); d = span / (2 * np.tan(np.arctan(12 / 85))); t = Vector((target[0], -target[2], target[1])); co.location = t + Vector((np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e))) * d; co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler()
        s.render.filepath = f'/tmp/_pv{os.getpid()}.png'; bpy.ops.render.render(write_still=True); ims.append(np.asarray(Image.open(s.render.filepath).convert('RGB')))
    os.remove(s.render.filepath); Image.fromarray(np.hstack(ims)).save(outpng)


def unpack(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); o = 4 + n
    return m, {k: np.frombuffer(b, d['t'], d['n'], o + d['o']).reshape(-1, d['s']) if d['s'] > 1 else np.frombuffer(b, d['t'], d['n'], o + d['o']) for k, d in m['buffers'].items()}
