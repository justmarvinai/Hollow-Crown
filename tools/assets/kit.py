"""Small SDF sculpting + mesh kit. Every shape in the style lab starts here.

A "geo" is a dict of flat numpy arrays:
  v (N,3) f (M,3) n (N,3) c (N,3 sRGB 0..1) m (N,3 metal, rough, emissive) uv (N,2)
"""
import numpy as np
from skimage import measure
import fast_simplification

A = lambda *x: np.array(x, dtype=np.float64)
RNG = np.random.default_rng(7)


def norm(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def hexc(h):
    h = h.lstrip('#')
    return A(*[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


# ---------- noise ----------
_perm = np.random.default_rng(3).random((64, 64, 64))


def vnoise(p):
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f)
    g = lambda a, b, c: _perm[(i[:, 0] + a) & 63, (i[:, 1] + b) & 63, (i[:, 2] + c) & 63]
    x, y, z = f.T
    l = lambda a, b, t: a + (b - a) * t
    return l(l(l(g(0, 0, 0), g(1, 0, 0), x), l(g(0, 1, 0), g(1, 1, 0), x), y),
             l(l(g(0, 0, 1), g(1, 0, 1), x), l(g(0, 1, 1), g(1, 1, 1), x), y), z)


def fbm(p, o=4):
    s = 0; a = .5; t = 0
    for _ in range(o):
        s = s + a * vnoise(p); t += a; p = p * 2.03 + 17.1; a *= .5
    return s / t


# ---------- sdf primitives (P is (N,3)) ----------
def sphere(p, r): return np.linalg.norm(p, axis=1) - r


def ell(p, r):
    r = np.asarray(r, float)
    k0 = np.linalg.norm(p / r, axis=1); k1 = np.linalg.norm(p / (r * r), axis=1) + 1e-9
    return k0 * (k0 - 1) / k1


def rbox(p, b, r=.01):
    q = np.abs(p) - np.asarray(b, float) + r
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r


def cyl(p, r, h, rd=.005):
    d = np.stack([np.hypot(p[:, 0], p[:, 2]) - r + rd, np.abs(p[:, 1]) - h + rd], 1)
    return np.minimum(d.max(1), 0) + np.linalg.norm(np.maximum(d, 0), axis=1) - rd


def torus(p, R, r):
    return np.hypot(np.hypot(p[:, 0], p[:, 2]) - R, p[:, 1]) - r


def rcone(p, r1, r2, h):
    """round cone from origin (r1) to y=h (r2)"""
    q0 = np.hypot(p[:, 0], p[:, 2]); q1 = p[:, 1]
    b = (r1 - r2) / h; a = np.sqrt(max(1 - b * b, 1e-6)); k = -b * q0 + a * q1
    d = q0 * a + q1 * b - r1
    d = np.where(k < 0, np.hypot(q0, q1) - r1, d)
    return np.where(k > a * h, np.hypot(q0, q1 - h) - r2, d)


def seg(p, a, b, r1, r2=None):
    f = Frame(a, b); return rcone(f.to(p), r1, r1 if r2 is None else r2, f.L)


def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def shell(d, t): return np.abs(d) - t


class Frame:
    """bone-local frame: +y runs a->b, +z is as close to fwd as possible"""

    def __init__(s, a, b, fwd=(0, 0, 1)):
        s.o = np.asarray(a, float); d = np.asarray(b, float) - s.o; s.L = np.linalg.norm(d)
        y = d / s.L; f = np.asarray(fwd, float); z = f - y * (f @ y)
        if np.linalg.norm(z) < 1e-3: z = A(1, 0, 0) - y * y[0]
        z = z / np.linalg.norm(z); s.R = np.stack([np.cross(y, z), y, z])

    def to(s, p): return (p - s.o) @ s.R.T
    def back(s, q): return q @ s.R + s.o


# ---------- geo ----------
def geo(v, f, n, col, mat=(0, .8, 0), uv=None):
    N = len(v)
    c = np.broadcast_to(np.asarray(col, float), (N, 3)).copy()
    m = np.broadcast_to(np.asarray(mat, float), (N, 3)).copy()
    return dict(v=np.asarray(v, float), f=np.asarray(f, int), n=np.asarray(n, float), c=c, m=m,
                uv=np.zeros((N, 2)) if uv is None else np.asarray(uv, float))


def join(gs):
    o = 0; out = {k: [] for k in 'v f n c m uv'.split()}
    for g in gs:
        for k in out: out[k].append(g[k] + o if k == 'f' else g[k])
        o += len(g['v'])
    return {k: np.concatenate(x) for k, x in out.items()}


def xf(g, t=(0, 0, 0), ry=0, s=1, R=None):
    g = {k: x.copy() for k, x in g.items()}
    c, d = np.cos(ry), np.sin(ry)
    M = np.array([[c, 0, d], [0, 1, 0], [-d, 0, c]]) if R is None else np.asarray(R)
    g['v'] = (g['v'] * s) @ M.T + np.asarray(t, float); g['n'] = g['n'] @ M.T
    return g


def smooth_normals(v, f):
    n = np.zeros_like(v); t = v[f]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    for i in range(3): np.add.at(n, f[:, i], fn)
    return norm(n)


def sculpt(fn, lo, hi, vox, col, mat=(0, .8, 0), keep=.35, frame=None):
    """Mesh an SDF. fn/col take local points; frame maps local -> world."""
    lo = np.asarray(lo, float); hi = np.asarray(hi, float)
    ax = [np.arange(lo[i] - vox * 2, hi[i] + vox * 2.5, vox) for i in range(3)]
    g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    d = np.concatenate([fn(x) for x in np.array_split(g, max(1, len(g) // 400000))])
    d = d.reshape([len(a) for a in ax])
    if d.min() > 0 or d.max() < 0: raise ValueError('empty sdf')
    v, f, _, _ = measure.marching_cubes(d, 0, spacing=(vox,) * 3)
    v = v + np.array([a[0] for a in ax]); f = f[:, ::-1] if False else f
    if keep < .5: keep *= .42  # shading normals come from the SDF, so low poly still reads smooth
    if keep < 1 and len(f) > 60:
        v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), 1 - keep)
        v = v.astype(float)
    e = vox * .6
    n = norm(np.stack([fn(v + d_) - fn(v - d_) for d_ in np.eye(3) * e], 1))
    # orient faces along the gradient
    t = v[f]; fnm = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    flip = (fnm * n[f].mean(1)).sum(1) < 0; f[flip] = f[flip][:, ::-1]
    c = col(v, n) if callable(col) else col
    m = mat(v, n) if callable(mat) else mat
    r = geo(v, f, n, c, m)
    if frame is not None: r['v'] = frame.back(v); r['n'] = n @ frame.R
    return r


def sheet(fn, nu, nv, col, mat=(0, .9, 0), closed=False, flip=False):
    """parametric cloth: fn(u,v)->(N,3)"""
    u, w = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij')
    u = u.ravel(); w = w.ravel(); v = fn(u, w)
    i = np.arange(nu * nv).reshape(nu, nv); a, b, c, d = i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]
    f = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])
    if flip: f = f[:, ::-1]
    n = smooth_normals(v, f)
    if closed:
        n = n.reshape(nu, nv, 3); e = norm(n[0] + n[-1]); n[0] = e; n[-1] = e; n = n.reshape(-1, 3)
    c_ = col(u, w, v) if callable(col) else col
    return geo(v, f, n, c_, mat, np.stack([u, w], 1))


def tube(pts, rad, sides, col, mat=(0, .9, 0)):
    pts = np.asarray(pts, float); k = len(pts); T = norm(np.gradient(pts, axis=0))
    up = A(0, 0, 1) if abs(T[0][2]) < .9 else A(1, 0, 0); V = []; N = []
    x = norm(np.cross(T[0], up))
    for i in range(k):
        x = norm(x - T[i] * (x @ T[i])); y = np.cross(T[i], x)
        a = np.linspace(0, 2 * np.pi, sides, endpoint=False)
        r = np.outer(np.cos(a), x) + np.outer(np.sin(a), y); V.append(pts[i] + r * rad[i]); N.append(r)
    f = []
    for i in range(k - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides; f += [[a, b, b + sides], [a, b + sides, a + sides]]
    v = np.concatenate(V); c = col(v) if callable(col) else col
    g = geo(v, f, np.concatenate(N), c, mat)
    t = v[g['f']]; fl = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * g['n'][g['f'][:, 0]]).sum(1) < 0
    g['f'][fl] = g['f'][fl][:, ::-1]
    return g


def block(size, col, mat=(0, .92, 0), r=.03, jit=.012, sub=3, seed=0):
    """hand-cut stone / timber: rounded, slightly wonky box"""
    s = np.asarray(size, float) / 2; V = []; F = []; o = 0; ls = np.linspace(-1, 1, sub + 2)
    ls = np.sign(ls) * np.abs(ls) ** .55
    for ax in range(3):
        for sg in (-1, 1):
            a, b = np.meshgrid(ls, ls, indexing='ij'); p = np.zeros((a.size, 3))
            p[:, ax] = sg; p[:, (ax + 1) % 3] = a.ravel(); p[:, (ax + 2) % 3] = b.ravel(); V.append(p)
            n = sub + 2; i = np.arange(n * n).reshape(n, n)
            q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
            t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); F.append((t if sg > 0 else t[:, ::-1]) + o); o += n * n
    v = np.concatenate(V) * s; r = min(r, s.min() * .8)
    core = np.clip(v, -(s - r), s - r); d = v - core; n = norm(d + 1e-9); on = np.linalg.norm(d, axis=1) > 1e-9
    v = np.where(on[:, None], core + n * r, v)
    q = v * 5 + seed * 13.7
    v = v + n * ((fbm(q, 2) - .5)[:, None]) * jit * 4
    return geo(v, np.concatenate(F), n, col, mat)


def tint(g, amt=.1, freq=3., seed=0., warm=0.):
    """break up flat colour so nothing reads as plastic"""
    k = (fbm(g['v'] * freq + seed, 4) - .5) * 2
    g['c'] = np.clip(g['c'] * (1 + amt * k[:, None]) + warm * np.maximum(k, 0)[:, None] * A(.6, .35, 0), 0, 1); return g


def ik(a, c, l1, l2, pole):
    a = np.asarray(a, float); d = np.asarray(c, float) - a; L = min(np.linalg.norm(d), (l1 + l2) * .998); dn = d / np.linalg.norm(d)
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(l1 * l1 - x * x, 0)); pole = np.asarray(pole, float)
    q = pole - dn * (pole @ dn); q /= np.linalg.norm(q); return a + dn * x + q * h, a + dn * L


def bake_ao(g, dist=.6, samples=48, ground=True, strength=1.):
    """Cycles AO into a per-vertex value"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = dist
    v = g['v']; me = bpy.data.meshes.new('m'); z = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
    me.from_pydata(z.tolist(), [], g['f'].tolist()); me.update()
    n = np.stack([g['n'][:, 0], -g['n'][:, 2], g['n'][:, 1]], 1)
    me.normals_split_custom_set_from_vertices(n.tolist())
    o = bpy.data.objects.new('o', me); s.collection.objects.link(o)
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -.004)); bpy.ops.object.select_all(action='DESELECT')
    me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color_index = 0
    bpy.context.view_layer.objects.active = o; o.select_set(True); s.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO')
    a = np.empty(len(me.color_attributes[0].data) * 4, np.float32); me.color_attributes[0].data.foreach_get('color', a)
    ao = a.reshape(-1, 4)[:, 0]
    # one smoothing pass over edges to hide per-vertex noise
    acc = ao.copy(); cnt = np.ones(len(ao)); f = g['f']
    for i, j in ((0, 1), (1, 2), (2, 0)):
        np.add.at(acc, f[:, i], ao[f[:, j]]); np.add.at(cnt, f[:, i], 1)
    g['ao'] = np.clip(acc / cnt, 0, 1) ** strength; return g
