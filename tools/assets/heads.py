"""Eight hairstyles, grown as clumps that follow the skull, then given strands. The two from the model sheets are in visage.py, beards in beards.py, faces in visage.py and bodies.py.

python heads.py hair1..hair8 [out]
"""
import numba as nb
from hero import *

O = A(0, 1.698, .018); SK_C, SK_R = A(0, .030, -.022), A(.0735, .093, .096)


@nb.njit(fastmath=True, cache=True)
def _cr(t, a, b, c, d): return .5 * ((-t + 2 * t * t - t ** 3) * a + (2 - 5 * t * t + 3 * t ** 3) * b + (t + 4 * t * t - 3 * t ** 3) * c + (t ** 3 - t * t) * d)


@nb.njit(fastmath=True, cache=True)
def _crd(t, a, b, c, d): return .5 * ((-1 + 4 * t - 3 * t * t) * a + (-10 * t + 9 * t * t) * b + (1 + 8 * t - 9 * t * t) * c + (3 * t * t - 2 * t) * d)


@nb.njit(fastmath=True, cache=True)
def _slide(px, py, pz, c, r, s0):
    """closest point on the smooth curve through a clump's joints, starting from a guess"""
    S = c.shape[0]; s = s0 * (S - 1)
    for it in range(3):
        j = min(max(int(np.floor(s)), 0), S - 2); t = s - j; a = max(j - 1, 0); b = j + 1; e = min(j + 2, S - 1)
        vx = px - _cr(t, c[a, 0], c[j, 0], c[b, 0], c[e, 0]); vy = py - _cr(t, c[a, 1], c[j, 1], c[b, 1], c[e, 1]); vz = pz - _cr(t, c[a, 2], c[j, 2], c[b, 2], c[e, 2])
        if it < 2:
            gx = _crd(t, c[a, 0], c[j, 0], c[b, 0], c[e, 0]); gy = _crd(t, c[a, 1], c[j, 1], c[b, 1], c[e, 1]); gz = _crd(t, c[a, 2], c[j, 2], c[b, 2], c[e, 2]); s = min(max(s + (vx * gx + vy * gy + vz * gz) / (gx * gx + gy * gy + gz * gz + 1e-12), 0.), S - 1.)
    return np.sqrt(vx * vx + vy * vy + vz * vz) - _cr(t, r[a], r[j], r[b], r[e]), s / (S - 1), np.arctan2(vx * .8 + vz * .6, vy + vz * .3)


@nb.njit(parallel=True, fastmath=True, cache=True)
def _clumps(P, C, R, k):
    """smooth union of tapering strands. returns distance, clump id, position along it, angle around it"""
    N, K, S = len(P), C.shape[0], C.shape[1]; D = np.empty(N); I = np.empty(N); T = np.empty(N); W = np.empty(N); M = np.zeros((K, 3)); B = np.zeros(K)
    for i in range(K):                                                  # a ball round every clump, so far ones are skipped
        for a in range(3): M[i, a] = C[i, :, a].mean()
        for j in range(S): B[i] = max(B[i], np.sqrt((C[i, j, 0] - M[i, 0]) ** 2 + (C[i, j, 1] - M[i, 1]) ** 2 + (C[i, j, 2] - M[i, 2]) ** 2) + R[i, j])
    for n in nb.prange(N):
        px, py, pz = P[n, 0], P[n, 1], P[n, 2]; d = 9.; best = 9.; bi = 0; bt = 0.; bw = 0.; near = 9.; first = 0
        for i in range(K):
            q = (px - M[i, 0]) ** 2 + (py - M[i, 1]) ** 2 + (pz - M[i, 2]) ** 2
            if q < near: near = q; first = i
        for e in range(-1, K):
            i = first if e < 0 else e
            if e >= 0 and (i == first or np.sqrt((px - M[i, 0]) ** 2 + (py - M[i, 1]) ** 2 + (pz - M[i, 2]) ** 2) - B[i] > best + k): continue
            dm = 9.; tm = 0.; wm = 0.
            for j in range(S - 1):
                ax, ay, az = C[i, j, 0], C[i, j, 1], C[i, j, 2]; ux, uy, uz = C[i, j + 1, 0] - ax, C[i, j + 1, 1] - ay, C[i, j + 1, 2] - az; qx, qy, qz = px - ax, py - ay, pz - az; l2 = ux * ux + uy * uy + uz * uz + 1e-12; t = min(max((qx * ux + qy * uy + qz * uz) / l2, 0.), 1.); vx, vy, vz = qx - ux * t, qy - uy * t, qz - uz * t; r = R[i, j] * (1 - t) + R[i, j + 1] * t; q = np.sqrt(vx * vx + vy * vy + vz * vz) - r
                if q < dm: dm = q; tm = (j + t) / (S - 1); wm = np.arctan2(vx * .8 + vz * .6, vy + vz * .3)
            if dm < best + k: dm, tm, wm = _slide(px, py, pz, C[i], R[i], tm)
            if dm < best: best = dm; bi = i; bt = tm; bw = wm
            h = max(k - abs(d - dm), 0.) / k; d = min(d, dm) - h * h * k * .25
        D[n] = d; I[n] = bi; T[n] = bt; W[n] = bw
    return D, I, T, W


def skull_push(p, m=.0, keep=False):
    """keep points outside the skull; p relative to O"""
    m = np.reshape(m, (-1, 1)); r = (p - SK_C) / (SK_R + m); l = np.linalg.norm(r, axis=1); m = m[:, 0]; k = np.where(l < 1, 1 / np.maximum(l, 1e-6), 1); q = SK_C + (p - SK_C) * k[:, None]; 
    if keep: x = np.abs(q[:, 0]); lim = (.069 + m * .3) * ss(.062, .022, q[:, 1]) * ss(.012, .035, q[:, 2]); q[:, 0] = np.where(x < lim, np.where(q[:, 0] < -.004, -lim, lim), q[:, 0])   # never across the face
    return q


def grow(root, dir_, L, r, steps=7, grav=.0, curl=0., hug=.012, rng=None, wave=0., taper=1.4, keep=False):
    K = len(root); p = root.copy(); d = norm(dir_); C = [p]; L = np.broadcast_to(L, (K,)); ph = rng.uniform(0, 6.28, K); ax = norm(rng.normal(0, 1, (K, 3)))
    for j in range(steps):
        n = norm((p - SK_C) / SK_R ** 2); d = d - n * np.minimum((d * n).sum(1), 0)[:, None] * .9; d = norm(d + A(0, -1, 0) * grav / steps * 1.6 + curl * np.cross(ax, d) + wave * np.sin(ph + j * 1.7)[:, None] * norm(np.cross(d, A(0, 1, .2)))); p = skull_push(p + d * (L / steps)[:, None], hug, keep); C.append(p)
    t = np.linspace(0, 1, steps + 1); R = np.broadcast_to(r, (K,))[:, None] * (np.minimum(1, .55 + t * 2.2) * (1 - t ** taper * .80))[None]; return np.stack(C, 1), R


def scalp(n, line_=lambda q: q[:, 1] > .0, seed=0):
    i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = np.pi * (1 + 5 ** .5) * i + seed; d = np.column_stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)]); q = SK_C + d * SK_R; return q[line_(q)], d[line_(q)]


def hairline(q, front=.062, side=-.005, nape=-.055):
    """where hair grows: high at the brow, down past the ears, to the nape"""
    a = np.arctan2(np.abs(q[:, 0]) / .076, q[:, 2] + .022); lim = np.where(a < 1.15, front + (.040 - front) * ss(.55, 1.15, a), .040 + (side - .040) * ss(1.15, 1.5, a)); lim = np.where(a > 1.75, side + (nape - side) * ss(1.75, 2.4, a), lim); return q[:, 1] > lim


def hairpiece(name, C, R, k=.006, cap=None, vox=.0036, tris=5200, skin='head', bone='head', b=None, base='6b4a30', strands=5., size=640):
    C = C + O; lo, hi = C.min((0, 1)) - .03, C.max((0, 1)) + .03; memo = {}
    def fld(p):
        key = (len(p), p[:3].tobytes(), p[-3:].tobytes()); 
        if key not in memo: memo.clear(); memo[key] = _clumps(p.astype(np.float64), C, R, k)
        return memo[key]
    def fn(p): d = fld(p)[0]; return d if cap is None else smin(d, cap(p - O), .008)
    def rel(p): _, i, t, w = fld(p); return .0007 * np.sin(w * strands + i * 2.1) * ss(1., .7, t) * ss(0, .15, t) + .0016 * (noise(np.column_stack([np.cos(w) * 1.6 + i * 3.7, np.sin(w) * 1.6, t * .9]), 2.4, 3, 4) - .5) * ss(0, .1, t)
    hb = hexc(base)
    def paint(x):
        p = x['p']; _, i, t, w = fld(p); v = .62 + .42 * noise(np.column_stack([i * 7.3, 0 * i, 0 * i]), 1, 1) + .45 * (noise(np.column_stack([w * 3 + i * 3.7, t * 1.2, i]), 3, 2, 9) - .5) + .26 * t; v = v * (1 - .55 * ss(.1, .8, x['cav'])) + .22 * x['edge']; return hb * np.clip(v, .15, 1.6)[:, None], 0, .48 + .15 * noise(p, 90, 2), 0, 1.
    P = swelled([Piece('hair', paint, skin, fn, lo, hi, vox, tris, None, rel, density=1., edge=.005)]); P[0].solo = True
    if bone: forge(name, P, [(bone, None, b.J[bone])], OUT[0], size, dict(hair=base), origin=b.J[bone])
    else: forge(name, P, b.all_bones(), OUT[0], size, dict(hair=base))


def lay(p, m):
    """put points on a shell m metres outside the skull"""
    r = (p - SK_C) / (SK_R + np.reshape(m, (-1, 1))); return SK_C + (p - SK_C) / np.maximum(np.linalg.norm(r, axis=1), 1e-6)[:, None]


def comb(q, flow, L, r, lift, steps=9, taper=2.2, fall=.35, thick=.45, tip=0., rng=None, mess=.0):
    """hair laid along a direction field, held close to the skull. lift(t) = height above it. Below the widest part of the head it hangs"""
    K = len(q); L = np.broadcast_to(L, (K,)); p = lay(q, np.full(K, lift(0.))); C = [p]; d = None; jit = rng.normal(0, mess, (K, 3)); up = rng.uniform(.75, 1.3, K)
    for j in range(steps):
        t = (j + 1) / steps; n = norm((p - SK_C) / SK_R ** 2); f = flow(p) + jit; f = norm(f - n * (f * n).sum(1)[:, None]); d = f if d is None else norm(d * .45 + f * .55); hang = ss(.10, -.25, n[:, 1])[:, None] * ss(.03, -.02, p[:, 1])[:, None]
        g = norm(np.where(hang > 0, d * (1 - hang) + hang * (A(0, -1, 0) + n * tip * (t - .5)), d)); nx = p + g * (L / steps)[:, None]; on = lay(nx, lift(t) * up); p = on * (1 - hang) + nx * hang; C.append(p)
    t = np.linspace(0, 1, steps + 1); return np.stack(C, 1), np.broadcast_to(r, (K,))[:, None] * (np.minimum(1, thick + t * 2.4) * (1 - t ** taper * .82))[None]


def hood(g, front=.056, side=.0, nape=-.055):
    """solid hair under the locks, so no skin shows between them. ends where the hairline does"""
    def f(q): a = np.arctan2(np.abs(q[:, 0]) / .076, q[:, 2] + .022); lim = front + (.036 - front) * ss(.55, 1.15, a) + (side - .036) * ss(1.15, 1.5, a) + (nape - side) * ss(1.75, 2.4, a); return smax(ell(q - SK_C, SK_R + g), lim - q[:, 1], .012)
    return f


def clear(C, R, brow=.030, cheek=.0):
    """drop locks that would hang across the eyes or down the cheeks"""
    x, y, z = np.abs(C[..., 0]), C[..., 1], C[..., 2]; ok = ~(((z > .040) & (x < .056) & (y < brow)) | ((z > .012) & (y < cheek))).any(1); return C[ok], R[ok]


def join(*G):
    m = max(c.shape[1] for c, _ in G); pad = lambda c: np.concatenate([c, np.repeat(c[:, -1:], m - c.shape[1], 1)], 1) if c.shape[1] < m else c; return np.concatenate([pad(c) for c, _ in G]), np.concatenate([pad(r) for _, r in G])


def hair(b, n):
    rng = np.random.default_rng(40 + n); N = lambda k, s=.25: rng.normal(0, s, (k, 3)); H = lambda n_, **kw: scalp(n_, lambda q: hairline(q, **kw), n); one = lambda q: np.ones(len(q)); col = lambda *c: np.column_stack(np.broadcast_arrays(*c)).astype(float)
    back = lambda q: norm(col(q[:, 0] * .5, .35, -1)); U = lambda k: rng.uniform(.86, 1.16, k)
    if n == 1:    # short, parted on one side, a little height at the front
        q, d = H(150, front=.056, side=.012, nape=-.045); fr = lambda p: ss(.00, .06, p[:, 2]) * ss(.045, .075, p[:, 1])
        fl = lambda p: col(np.where(p[:, 0] > .030, .25, -.95) * ss(.02, .08, p[:, 1]), .9 * fr(p) - 1.2 * ss(.075, .03, p[:, 1]), -.55 + .25 * fr(p))
        C, R = comb(q, fl, (.050 + .022 * fr(q)) * U(len(q)), .0118, lambda t: .004 + .006 * t, 7, rng=rng, mess=.10); up = fr(q)[:, None] * np.linspace(0, 1, 8)[None] ** 1.3; C = C + (up * .020)[..., None] * A(-.25, 1, .15); hairpiece('hair1', *clear(C, R, .034, -.004), .0045, cap=hood(.0055, side=.012, nape=-.045), b=b)
    elif n == 2:  # swept back, to the collar
        q, d = H(150, front=.057); fl = lambda p: col(p[:, 0] * 3, .55 * ss(.02, .06, p[:, 2]) - 1.1 * ss(-.04, -.10, p[:, 2]) - .35, -1.); C, R = comb(q, fl, np.where(q[:, 1] > .03, .19, .115) * U(len(q)), .0122, lambda t: .005 + .012 * np.sin(np.pi * min(t * 1.3, 1)), 10, rng=rng, mess=.10, tip=.9, taper=2.6); hairpiece('hair2', *clear(C, R, .040, -.020), .0048, cap=hood(.007), b=b, tris=6000)
    elif n == 3:  # long and loose, parted
        q, d = H(260, front=.058); sd = np.sign(q[:, 0] + .008 + 1e-6); C, R = grow(q + d * .002, norm(np.column_stack([sd * .75, -.25 + 0 * sd, np.where(q[:, 2] > .02, -.18, -.45)]) + d * .12 + N(len(q), .06)), (.20 + .7 * np.maximum(q[:, 1], 0) + .05 * ss(.0, -.1, q[:, 2])) * rng.uniform(.90, 1.08, len(q)), .0108, 11, 4.2, .015, .009, rng, wave=.10, taper=2.6, keep=True); b0 = lay(np.column_stack([rng.uniform(-.030, .030, 44), rng.uniform(-.045, .075, 44), np.full(44, -.09)]), np.full(44, .004)); C, R = join((C, R), grow(b0, norm(np.column_stack([b0[:, 0] * 3 + rng.normal(0, .06, 44), np.full(44, -1.), np.full(44, -.10)])), (.185 + .9 * b0[:, 1]) * rng.uniform(.92, 1.08, 44), .0118, 11, 4.2, .010, .012, rng, wave=.08, taper=2.6)); hairpiece('hair3', C, R, cap=hood(.007), b=b, tris=7000, size=768)
    elif n == 4:  # one heavy plait down the back
        q, d = H(170, front=.060); kn = A(0, -.030, -.104); T_ = np.linspace(0, 1, 10); C = np.stack([lay(q * (1 - t) + kn * t + A(0, .055, -.02) * np.sin(np.pi * t), np.full(len(q), .005 + .009 * t)) for t in T_], 1); R = .0108 * U(len(q))[:, None] * (np.minimum(1, .5 + T_ * 2) * (1 - .35 * T_))[None]; t = np.linspace(0, 1, 64); path = np.stack([0 * t, -.035 - .27 * t, -.118 - .055 * np.sin(np.minimum(t * 1.5, 1) * np.pi / 2)], 1); S = []; rr = []
        for j in range(3): a = t * 2 * np.pi * 5.2 + j * 2.094; w = .0145 * (1 - .35 * t); c = path + np.stack([np.sin(a) * w * 1.35, 0 * t, np.sin(2 * a) * w * .55], 1); S.append(c); rr.append(.0118 * (1 - .4 * t) * np.where(t > .95, .8, 1))
        S = np.stack(S); rr = np.stack(rr); C, R = join((C, R), *[(S[:, i * 9:(i + 1) * 9 + 1], rr[:, i * 9:(i + 1) * 9 + 1]) for i in range(7)], grow(np.repeat(path[-1:], 9, 0) + N(9, .006), A(0, -1, -.1) + N(9, .22), .06, .0065, 4, .3, 0, -.1, rng)); hairpiece('hair4', C, R, .0040, cap=hood(.0055), b=b, skin=b.tail_skin(), bone=None, tris=7000, size=768)
    elif n == 5:  # pulled up into a knot, two locks escaping
        q, d = H(150, front=.058, nape=-.060); kn = A(0, .098, -.092); T_ = np.linspace(0, 1, 10); C = np.stack([lay(q * (1 - t * .97) + kn * t * .97, np.full(len(q), .005 + .012 * t ** 2)) for t in T_], 1); R = .0112 * U(len(q))[:, None] * (np.minimum(1, .5 + T_ * 2) * (1 - .35 * T_))[None]
        ax = norm(kn - SK_C); e1 = norm(np.cross(ax, A(1, 0, 0))); e2 = np.cross(ax, e1); c0 = kn + ax * .026; a0 = np.arange(9) * 6.283 / 9; T2 = np.linspace(0, 1, 10); B = np.stack([np.stack([c0 + (e1 * np.cos(a + t * 3.3) + e2 * np.sin(a + t * 3.3)) * (.030 * (1 - .62 * t)) + ax * (-.014 + .040 * t - .010 * t * t) for t in T2]) for a in a0]); BR = np.broadcast_to(.0118 * (1 - .25 * T2), (9, 10))
        tie = np.stack([kn + ax * .006 + (e1 * np.cos(a) + e2 * np.sin(a)) * .021 for a in np.linspace(0, 6.283, 10)])[None]; w0 = np.array([[s * .066, .036 - .010 * k, .030 - .012 * k] for s in (1, -1) for k in range(2)]); Wc, Wr = grow(w0, A(0, -1, .10) + w0 * A(3, 0, 0), .105, .0062, 9, .5, .03, .006, rng, wave=.16, taper=2.); hairpiece('hair5', *join((C, R), (B, BR), (tie, np.full((1, 10), .0050)), (Wc, Wr)), .0042, cap=hood(.0055, nape=-.060), b=b, tris=6400)
    elif n == 6:  # thick curls
        q, d = H(210, front=.054, side=.004, nape=-.058); T_ = np.linspace(0, 1, 10); x = norm(np.cross(d, N(len(q), 1.))); y = np.cross(d, x); r0 = rng.uniform(.0115, .0165, len(q)); a0 = rng.uniform(0, 6.28, len(q)); turn = rng.choice([-1., 1.], len(q)) * 7.6; top = .013 + .012 * ss(-.03, .09, q[:, 1]); C = np.stack([lay(q, top + .012 * t) + ((x * np.cos(a0 + turn * t)[:, None] + y * np.sin(a0 + turn * t)[:, None]) * (r0 * (1 - .78 * t))[:, None]) for t in T_], 1); R = np.broadcast_to(.0066 * (1 - .25 * T_), C.shape[:2]).copy(); hairpiece('hair6', C, R, .0026, cap=hood(.017, front=.058, side=.010), b=b, vox=.0034, tris=9000, strands=3., size=768)
    elif n == 7:  # cut at the jaw, straight fringe
        q, d = H(230, front=.052, side=.0, nape=-.045); q = np.concatenate([q, lay(np.column_stack([rng.uniform(-.02, .02, 26), .11 + 0 * np.arange(26.), rng.uniform(-.07, .0, 26)]), np.full(26, 0.))]); fl = lambda p: col(p[:, 0] * (2 + 14 * ss(-.085, -.045, p[:, 2])), -.4 - 6 * np.maximum(.1 - p[:, 1], 0), np.where(np.abs(p[:, 0]) < .058, 1.2 * np.tanh((p[:, 2] + .035) * 40), -.10)); fr = (q[:, 2] > -.005) & (np.abs(q[:, 0]) < .052)
        L = np.where(fr, np.clip((q[:, 1] - .036) * 1.25 + (.06 - q[:, 2]) * .55, .012, .12), np.clip((q[:, 1] + .092) * 1.18 + .02, .03, .27)); C, R = comb(q, fl, L * rng.uniform(.96, 1.04, len(q)), .0125, lambda t: .006 + .009 * t, 11, rng=rng, mess=.03, tip=-1.1, taper=5.); ok = ~((C[..., 2] > .035) & (np.abs(C[..., 0]) < .060) & (C[..., 1] < .026)).any(1); b0 = lay(np.column_stack([rng.uniform(-.026, .026, 30), rng.uniform(-.040, .085, 30), np.full(30, -.09)]), np.full(30, .006)); C, R = join((C[ok], R[ok]), grow(b0, norm(np.column_stack([b0[:, 0] * 2, np.full(30, -1.), np.full(30, -.12)])), np.clip(b0[:, 1] + .108, .06, .2), .0128, 11, 4.5, 0., .013, rng, taper=5.)); hairpiece('hair7', C, R, .0050, cap=hood(.009, front=.046), b=b, tris=6400)
    elif n == 8:  # shaved sides, long on top, thrown to one side
        q, d = scalp(420, lambda q: (np.abs(q[:, 0] + .004) < .046) & hairline(q, front=.056, nape=.035), 8); fr = ss(.0, .06, q[:, 2]); fl = lambda p: col(1.1, .5 * ss(.03, -.02, p[:, 0]) - 2.2 * ss(.045, .075, p[:, 0]), -.35 - 3 * p[:, 2]); C, R = comb(q, fl, (.075 + .055 * ss(.03, -.045, q[:, 0])) * U(len(q)), .0122, lambda t: .006 + .020 * np.sin(np.pi * min(.15 + t * .85, 1)), 9, rng=rng, mess=.09, taper=2.4); C = C + (fr[:, None] * np.sin(np.linspace(0, 1, 10) * 2.6)[None] * .012)[..., None] * A(0, 1, .2); hairpiece('hair8', *clear(C, R, .026, .006), .0046, cap=lambda q_: smin(hood(.0018, side=.0, nape=-.05)(q_), smax(hood(.008)(q_), np.abs(q_[:, 0] + .004) - .044, .006), .004), b=b)


if __name__ == '__main__':
    n = int(sys.argv[1][-1]); OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; hair(HeroBody(), n)
