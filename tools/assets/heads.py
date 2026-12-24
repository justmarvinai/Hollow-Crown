"""Faces, hair and beards for the character page. Hair is grown as clumps that follow the skull, then given strands.

python heads.py face0..face5|hair1..hair8|beard1..beard3 [out]
"""
import numba as nb
from hero import *

O = A(0, 1.698, .018); SK_C, SK_R = A(0, .030, -.022), A(.0735, .093, .096)
FACES = [  # width, jaw, chin, cheekbone, soft cheeks, brow, nose length, nose width, bridge bump, lips, eye size, eye tilt, neck, extras
    dict(w=1.04, jaw=1.10, chin=1.12, bone=.9, soft=.0, brow=1.25, nl=1.05, nw=1.05, hump=.5, lip=.85, eye=.96, tilt=.0, neck=1.10, stub=.55, skin='c99272', iris='4d6f86', thick=1.25),
    dict(w=.95, jaw=.86, chin=.80, bone=1.1, soft=.6, brow=.70, nl=.92, nw=.86, hump=.0, lip=1.20, eye=1.12, tilt=.10, neck=.88, stub=0, skin='d9a788', iris='5b7a4a', thick=.85),
    dict(w=1.0, jaw=.98, chin=1.0, bone=1.25, soft=-.4, brow=1.05, nl=1.12, nw=.92, hump=1.2, lip=.90, eye=1.0, tilt=.05, neck=1.0, stub=.25, skin='8d5a3e', iris='3a2618', thick=1.1, lines=.6),
    dict(w=.98, jaw=.90, chin=.88, bone=1.3, soft=.3, brow=.78, nl=.98, nw=1.02, hump=.1, lip=1.45, eye=1.10, tilt=.13, neck=.90, stub=0, skin='6e432d', iris='2c1c12', thick=.95),
    dict(w=1.08, jaw=1.16, chin=1.05, bone=.8, soft=.8, brow=1.35, nl=1.0, nw=1.25, hump=.8, lip=.95, eye=.92, tilt=-.06, neck=1.18, stub=.4, skin='d6a182', iris='6b6a58', thick=1.35, lines=1., scar=1),
    dict(w=.94, jaw=.84, chin=.92, bone=1.15, soft=.1, brow=.85, nl=1.06, nw=.84, hump=.35, lip=1.0, eye=1.08, tilt=.08, neck=.90, stub=0, skin='e2b597', iris='6e8fa3', thick=.9, freckle=1),
]


def half(p): q = p - O; return np.column_stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]])
EY = lambda f: (A(.0312, .0022, .0655), .0136 * f['eye'])


def opening(s, f):
    """positive inside the eye opening, in metres"""
    c, r = EY(f); x = (s[:, 0] - c[0]) / (r * 1.14); y = s[:, 1] - c[1] - f['tilt'] * (s[:, 0] - c[0]); up, lo = .0066 * f['eye'], .0050 * f['eye']; k = np.clip(1 - np.abs(x) ** 2.2, 0, 1); return np.minimum(up * k ** .8 - y, y + lo * k ** .9)


def face_sdf(f):
    def fn(p):
        s = half(p); E = lambda c, r: ell(s - A(*c), r); w, j = f['w'], f['jaw']
        d = ell(s - SK_C, SK_R); d = smin(d, E((0, -.034, .017), (.0545 * w, .080, .066)), .045); d = smin(d, E((.0400 * j, -.070, -.002), (.0130, .025, .036)), .030); d = smin(d, E((0, -.1065, .0480), (.0215 * f['chin'], .0150, .0165)), .034)
        d = smin(d, E((.0440 * w, -.0150, .0470), (.0190, .0105 * f['bone'], .0195)), .022); d = smin(d, E((.0290, -.046, .0480), (.018, .023, .0165 + .0045 * f['soft'])), .026)
        d = smax(d, -E((.0315, .0035, .0905), (.0225, .0125, .0195)), .018)                                                                              # eye socket
        if f['soft'] < 0: d = smax(d, -E((.055, -.050, .052), (.016, .030, .020)), .035)
        d = smin(d, E((.0265, .0255, .0705), (.0255, .0070 * f['brow'], .0105 * (.6 + .4 * f['brow']))), .018)
        nl, nw = f['nl'], f['nw']; tip = A(0, -.0255, .0890 + .0090 * nl); d = smin(d, seg(s, A(0, .021, .0715), tip + A(0, .005, -.0035), .0060, .0072), .012); d = smin(d, E((0, .002, .0815 + .0022 * f['hump']), (.0062, .012, .0065)), .010)
        d = smin(d, ell(s - tip, (.0092 * (.5 + .5 * nw), .0078, .0088)), .009); d = smin(d, E((.0098 * nw, -.0282, .0845), (.0062, .0060, .0092)), .006); d = smax(d, -E((.0056 * nw, -.0345, .0905), (.0032, .0036, .0050)), .003)
        L = f['lip']; ln = -.0588 + .0012 * (s[:, 0] / .02) ** 2; d = smin(d, E((0, -.056, .0665), (.028, .019, .0125)), .022); up = E((.0062, -.0537, .0792), (.0128, .0040 * (.55 + .45 * L), .0062)); lo = E((0, -.0645, .0772), (.0150, .0056 * (.45 + .55 * L), .0072)); d = smin(d, np.minimum(up, lo), .0048)
        d = smax(d, -(np.hypot((s[:, 1] - ln) / 1.0, np.maximum(s[:, 0] - .0205, 0)) - .0005 - .0004 * ss(.02, .0, s[:, 0]) + 9 * (s[:, 2] < .06)), .0026); d = smax(d, -E((0, -.0445, .0900), (.0030, .0060, .0040)), .004)          # mouth, philtrum
        c, r = EY(f); e = sphere(s - c, r); op = opening(s, f); lid = smax(shell(sphere(s - c, r + .0014), .0013), op, .0010); d = smin(d, lid, .0050); d = np.minimum(smax(d, np.minimum(-sphere(s - c, r + .012), op), .0008), e)
        ear = smax(E((.0785, -.004, -.014), (.0088, .029, .018)), -E((.0895, -.003, -.012), (.0068, .019, .0105)), .004); ear = np.minimum(ear, E((.081, -.004, -.005), (.005, .009, .006))); d = smin(d, ear, .006)
        q = p - O; nk = seg(q, A(0, -.20, -.046), A(0, -.05, -.034), .0560 * f['neck'], .0465 * f['neck']); mus = seg(s, A(.047, -.045, -.032), A(.012, -.175, .000), .0110, .0085); return smin(d, smin(nk, mus, .020), .018)
    return fn


def face(b, i):
    f = FACES[i]; base = hexc(f['skin']); c, r = EY(f)
    def paint(x):
        p = x['p']; s = half(p); q = p - O; n1 = noise(p, 18, 3, 7); n2 = noise(p, 170, 2, 1); n3 = noise(p, 420, 1, 2); G = lambda a, w: np.exp(-(((s - A(*a)) / A(*w)) ** 2).sum(1)); k = (.90 + .17 * n1 + .06 * (n2 - .5))[:, None]; col = base * k; rough = .50 + .14 * (n2 - .5) + .06 * (n3 - .5)
        red = .55 * G((.040, -.028, .062), (.020, .017, .03)) + .6 * G((0, -.028, .097), (.013, .011, .02)) + .5 * G((.082, -.004, -.012), (.012, .03, .03)) + .25 * G((0, -.105, .06), (.02, .014, .03)); col = mixc(col, col * A(1.10, .74, .66), np.clip(red, 0, 1)); cool = .5 * G((.031, -.012, .075), (.017, .006, .02)); col = mixc(col, col * A(.84, .74, .80), np.clip(cool, 0, 1))
        col = mixc(col, base * A(.56, .36, .33), ss(.1, .8, x['cav']) * .8); col = mixc(col, np.minimum(col * 1.15 + .02, 1), ss(.1, .7, x['edge']) * .35)
        front = s[:, 2] > .05; ln = -.0588 + .0012 * (s[:, 0] / .02) ** 2; lx = np.clip(s[:, 0] / .0215, 0, 1); top = ln + .0074 * f['lip'] ** .5 * (1 - lx ** 1.6) * (1 - .22 * np.exp(-(s[:, 0] / .004) ** 2)); bot = ln - .0108 * f['lip'] ** .5 * np.sqrt(np.clip(1 - lx ** 2, 0, 1)); lm = ss(-.0006, .0008, np.minimum(top - s[:, 1], s[:, 1] - bot)) * front * (lx < 1); col = mixc(col, base * A(.90, .50, .47), lm * .62); rough = rough - .12 * lm; col = mixc(col, base * A(.34, .16, .15), line(s[:, 1] - ln, .0009, .0007) * (s[:, 0] < .0215) * front * .9)
        if f.get('freckle'): fr = ss(.70, .78, noise(p, 260, 1, 5)) * np.clip(1.2 * G((.03, -.018, .08), (.032, .016, .04)) + G((0, -.012, .09), (.02, .014, .03)), 0, 1); col = mixc(col, base * A(.68, .46, .36), fr * .8)
        if f.get('lines'): ll = np.maximum.reduce([line(s[:, 1] - .050 - .004 * np.cos(s[:, 0] * 50), .0009), line(s[:, 1] - .060 - .003 * np.cos(s[:, 0] * 50), .0008)]) * (s[:, 0] < .035) * front; nas = line((s[:, 0] - .0215) * .8 + (s[:, 1] + .042) * .55, .0010, .0014) * (s[:, 1] < -.028) * (s[:, 1] > -.054) * front; col = mixc(col, base * A(.62, .44, .40), np.maximum(ll, nas) * .55 * f['lines'])
        if f.get('scar'): sc = line((q[:, 0] + .036) * .9 + (q[:, 1] - .005) * .25, .0012, .0008) * (np.abs(q[:, 1] - .004) < .034) * front; col = mixc(col, np.minimum(base * A(1.22, 1.02, 1.0), 1), sc * .8)
        skin = np.ones(len(p)); hair = np.zeros(len(p)); hc = hexc('5a4230')
        if f['stub']: st = ss(-.022, -.050, s[:, 1] + .010 * (n1 - .5) - .35 * np.maximum(s[:, 0] - .045, 0)) * ss(-.03, .0, s[:, 2]) * ss(-.128, -.112, s[:, 1]) * (1 - lm); st = np.maximum(st, ss(-.036, -.044, s[:, 1]) * ss(-.055, -.050, s[:, 1]) * front * (1 - lm)); col = mixc(col, col * A(.60, .60, .66), st * f['stub'] * (.55 + .7 * n3))
        by = .0218 + .0040 * np.sin(np.clip((s[:, 0] - .010) / .042, 0, 1) * np.pi * .62) + f['tilt'] * .10 * (s[:, 0] - .02); bt = np.clip((s[:, 0] - .009) / .043, 0, 1); bw = .0036 * f['thick'] * (1 - .62 * bt) * ss(0, .06, bt + .02); br = ss(.0014, -.0006, np.abs(s[:, 1] - by) - bw) * (s[:, 0] > .0085) * (bt < 1) * front; br = br * (.62 + .6 * noise(np.column_stack([s[:, 0] * 1.0 - s[:, 1] * 1.6, s[:, 1] * .2, 0 * s[:, 0]]), 420, 1, 3)); br = np.clip(br, 0, 1)
        col = mixc(col, hc * (.75 + .5 * n2)[:, None], br); hair = np.maximum(hair, br); skin = skin * (1 - br); op = opening(s, f); on = np.abs(sphere(s - c, r)) < .0016; eye_ = on & (op > -.0004)
        lash = ss(.0019, .0004, np.abs(op + .0003)) * front * (s[:, 1] > c[1] - .0012 + f['tilt'] * (s[:, 0] - c[0])) * (np.linalg.norm(s - c, axis=1) < r + .006); col = mixc(col, hexc('1c120e'), lash * .92); skin = skin * (1 - lash); low = ss(.0012, .0003, np.abs(op)) * front * (np.linalg.norm(s - c, axis=1) < r + .005); col = mixc(col, col * A(.62, .44, .42), low * .5)
        ex, ey = s[:, 0] - c[0] + .0006, s[:, 1] - c[1] - .0006; er = np.hypot(ex, ey); R = .0067 * f['eye']; sc = hexc('ded8ce') * (1 - .45 * ss(.0035, .0, op))[:, None]; sc = mixc(sc, hexc('c98f80'), ss(.010, .016, np.abs(ex)) * .5); ir = hexc(f['iris']); a = np.arctan2(ey, ex); irc = ir * (.75 + .7 * noise(np.column_stack([np.cos(a) * 3, np.sin(a) * 3, er * 60]), 3, 2) + .9 * np.clip(-ey / R, 0, 1) * .6)[:, None]; irc = mixc(irc, ir * .22, ss(R * .78, R, er)); ec = mixc(sc, irc, ss(R + .0003, R - .0003, er)); ec = mixc(ec, A(.012, .010, .012), ss(.0032, .0026, er)); ec = mixc(ec, A(.02, .015, .015), ss(.0020, .0, op) * (ey > 0) * .75); gl = ss(.0014, .0009, np.hypot((q[:, 0] - np.sign(q[:, 0]) * c[0]) - .0024, ey - .0027)); ec = mixc(ec, A(1, 1, 1), gl)
        col = np.where(eye_[:, None], ec, col); skin = np.where(eye_, 0, skin); hair = np.where(eye_, 0, hair); rough = np.where(eye_, .22, rough); return col, 0, np.clip(rough, .2, 1), skin, hair
    lo, hi = O + A(-.10, -.23, -.135), O + A(.10, .14, .125); P = [Piece('face', paint, 'head', face_sdf(f), lo, hi, .0032, 9000, density=1.0, edge=.0035)]
    forge(f'face{i}', swelled(P), [('head', None, b.J['head'])], OUT[0], 1024, dict(skin=f['skin'], hair='5a4230'), origin=b.J['head'])


# ---------- hair ----------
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
        q, d = H(260, front=.058); sd = np.sign(q[:, 0] + .008 + 1e-6); C, R = grow(q + d * .002, norm(np.column_stack([sd * .75, -.25 + 0 * sd, np.where(q[:, 2] > .02, -.18, -.45)]) + d * .12 + N(len(q), .06)), (.20 + .7 * np.maximum(q[:, 1], 0) + .05 * ss(.0, -.1, q[:, 2])) * rng.uniform(.90, 1.08, len(q)), .0108, 11, 4.2, .015, .009, rng, wave=.10, taper=2.6, keep=True); hairpiece('hair3', C, R, cap=hood(.007), b=b, tris=7000, size=768)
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
        q, d = H(230, front=.052, side=.0, nape=-.045); q = np.concatenate([q, lay(np.column_stack([rng.uniform(-.02, .02, 26), .11 + 0 * np.arange(26.), rng.uniform(-.07, .0, 26)]), np.full(26, 0.))]); fl = lambda p: col(p[:, 0] * 16, -.4 - 6 * np.maximum(.1 - p[:, 1], 0), np.where(np.abs(p[:, 0]) < .058, 1.2 * np.tanh((p[:, 2] + .035) * 40), -.10)); fr = (q[:, 2] > -.005) & (np.abs(q[:, 0]) < .052)
        L = np.where(fr, np.clip((q[:, 1] - .036) * 1.25 + (.06 - q[:, 2]) * .55, .012, .12), np.clip((q[:, 1] + .092) * 1.18 + .02, .03, .27)); C, R = comb(q, fl, L * rng.uniform(.96, 1.04, len(q)), .0125, lambda t: .006 + .009 * t, 11, rng=rng, mess=.03, tip=-1.1, taper=5.); ok = ~((C[..., 2] > .035) & (np.abs(C[..., 0]) < .060) & (C[..., 1] < .026)).any(1); hairpiece('hair7', C[ok], R[ok], .0050, cap=hood(.009, front=.046), b=b, tris=6400)
    elif n == 8:  # shaved sides, long on top, thrown to one side
        q, d = scalp(420, lambda q: (np.abs(q[:, 0] + .004) < .046) & hairline(q, front=.056, nape=.035), 8); fr = ss(.0, .06, q[:, 2]); fl = lambda p: col(1.1, .5 * ss(.03, -.02, p[:, 0]) - 2.2 * ss(.045, .075, p[:, 0]), -.35 - 3 * p[:, 2]); C, R = comb(q, fl, (.075 + .055 * ss(.03, -.045, q[:, 0])) * U(len(q)), .0122, lambda t: .006 + .020 * np.sin(np.pi * min(.15 + t * .85, 1)), 9, rng=rng, mess=.09, taper=2.4); C = C + (fr[:, None] * np.sin(np.linspace(0, 1, 10) * 2.6)[None] * .012)[..., None] * A(0, 1, .2); hairpiece('hair8', *clear(C, R, .026, .006), .0046, cap=lambda q_: smin(hood(.0018, side=.0, nape=-.05)(q_), smax(hood(.008)(q_), np.abs(q_[:, 0] + .004) - .044, .006), .004), b=b)


def beard(b, n):
    rng = np.random.default_rng(70 + n); fs = face_sdf(FACES[0]); g_ = lambda q: norm(Piece.grad(fs, q + O, .002))
    def on(q, m):
        for _ in range(12): q = q - g_(q) * np.clip(fs(q + O) - m, -.01, .01)[:, None] * .9
        return q
    top = lambda x: -.079 + .036 * ss(.022, .034, x) + .053 * ss(.036, .068, x); full = lambda q: np.minimum(np.minimum(top(np.abs(q[:, 0])) - q[:, 1], q[:, 1] + .122), q[:, 2] + .006 + .4 * np.maximum(q[:, 1] + .02, 0)); goat = lambda q: np.minimum(np.minimum(-.078 - q[:, 1], .024 - np.abs(q[:, 0])), q[:, 2] - .02); lip = lambda q: np.minimum(np.minimum(-.0375 - .10 * np.abs(q[:, 0]) - q[:, 1], q[:, 1] + .052 + .10 * np.abs(q[:, 0])), np.minimum(.034 - np.abs(q[:, 0]), q[:, 2] - .05))
    under = lambda area, m: (lambda q: smax(fs(q + O) - m, -area(q), .004)); th = np.arange(2600) * 2.39996; h = (np.arange(2600) + .5) / 2600; d = np.column_stack([np.sin(th) * np.sqrt(1 - (1 - 2 * h) ** 2), 1 - 2 * h, np.cos(th) * np.sqrt(1 - (1 - 2 * h) ** 2)]); p = A(0, -.03, .01) + d * .02 + O
    for _ in range(40): p = p + d * np.clip(-fs(p), -.01, .01)[:, None]
    P = p - O; P = P[P[:, 1] < .012]
    def down(area, L, r, k, lift, steps=5, spread=0., fwd=.25, wave=0.):
        q = P[area(P) > .0015]; q = q[rng.permutation(len(q))[:k]]; f = norm(np.column_stack([q[:, 0] * -4 * (1 - spread), np.full(len(q), -1.), np.full(len(q), fwd)]) + rng.normal(0, .12, (len(q), 3))); C = [on(q, .0005)]; L = L * rng.uniform(.8, 1.15, len(q)) * (1 if L < .02 else .22 + .78 * ss(-.005, -.075, q[:, 1])); ph = rng.uniform(0, 6.3, len(q))
        for j in range(steps): t = (j + 1) / steps; nx = C[-1] + (f + wave * np.sin(ph + j * 1.9)[:, None] * A(1, 0, 0)) * (L / steps)[:, None]; dd = fs(nx + O) - lift * t; C.append(nx + g_(nx) * np.maximum(-dd, 0)[:, None])
        t = np.linspace(0, 1, steps + 1); return np.stack(C, 1), np.broadcast_to(r * np.minimum(1, .6 + t * 2) * (1 - t ** 2 * .75), (len(q), steps + 1))
    def tache(m, reach, r, curl):
        G = []; t = np.linspace(0, 1, 9)
        for s in (1, -1):
            for k in range(m): u = k / max(m - 1, 1); x = .0015 + .002 * u + (reach * (1 - .30 * u)) * t; y = -.0385 - .0035 * u - .016 * np.sin(t * 1.6) * (1 - .1 * u) + curl * ss(.55, 1., t); G.append(on(np.column_stack([s * x, y, np.full(9, .085)]), .0018 + .0012 * u))
        return np.stack(G), np.broadcast_to(r * np.minimum(1, .75 + t) * (1 - t ** 2.4 * .8), (len(G), 9))
    if n == 1: C, R = join(down(full, .013, .0042, 700, .0035, 4), tache(4, .032, .0040, 0)); cap = under(lambda q: np.maximum(full(q), lip(q)), .0032)
    elif n == 2: C, R = join(down(full, .066, .0088, 210, .010, 7, wave=.18), tache(4, .046, .0060, -.012)); cap = lambda q: smax(fs(q + O) - .0025 - .0045 * ss(.0, -.06, q[:, 1]), -np.maximum(full(q), lip(q)), .004)
    else: C, R = join(down(goat, .040, .0066, 60, .006, 6), tache(4, .050, .0052, .016)); cap = under(lambda q: np.maximum(goat(q), lip(q)), .0040)
    hairpiece(f'beard{n}', C, R, .0030, cap=cap, b=b, vox=.0030, tris=5200, strands=4., size=512)


if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; b = HeroBody(); n = int(what[-1]); {'face': face, 'hair': hair, 'beard': beard}[what[:-1]](b, n)
