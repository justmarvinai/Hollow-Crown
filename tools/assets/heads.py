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


def hair(b, n):
    rng = np.random.default_rng(40 + n); N = lambda k, s=.25: rng.normal(0, s, (k, 3)); cap = lambda g, f=hairline, **kw: (lambda q: smax(ell(q - SK_C, SK_R + g), np.where(f(q, **kw), -.02, .02) * 0 - (q[:, 1] - np.where(q[:, 2] > .03, .058, np.where(q[:, 2] < -.05, -.055, .0))) , .02)); H = lambda n_, **kw: scalp(n_, lambda q: hairline(q, **kw), n)
    back = lambda q: norm(np.column_stack([q[:, 0] * .5, .35 + 0 * q[:, 0], -1 + 0 * q[:, 0]]))
    if n == 1:    # short, tousled
        q, d = H(330, front=.060); up = ss(.02, .07, q[:, 2]) * ss(.03, .07, q[:, 1]); C, R = grow(q, norm(d * (.30 + .75 * up[:, None]) + np.column_stack([.30 * up + q[:, 0] * 3, -.75 * (1 - up), .55 * up + .25 * (q[:, 2] > 0) - .15]) + N(len(q), .16)), (.026 + .012 * up) * rng.uniform(.85, 1.2, len(q)), .0082, 5, .55, .06, .003 + .013 * ss(.035, .065, q[:, 2]), rng, wave=.08); hairpiece('hair1', C, R, .008, cap=cap(.006), b=b)
    elif n == 2:  # swept back, to the collar
        q, d = H(170, front=.058); C, R = grow(q + d * .003, norm(back(q) + d * .55 + N(len(q), .12)), np.where(q[:, 1] > .03, .15, .085) * rng.uniform(.85, 1.15, len(q)), .0105, 8, .85, .05, .008, rng, wave=.10); hairpiece('hair2', C, R, cap=cap(.006), b=b)
    elif n == 3:  # long and loose, parted
        q, d = H(260, front=.058); sd = np.sign(q[:, 0] + .008 + 1e-6); C, R = grow(q + d * .002, norm(np.column_stack([sd * .75, -.25 + 0 * sd, np.where(q[:, 2] > .02, -.18, -.45)]) + d * .12 + N(len(q), .06)), (.20 + .7 * np.maximum(q[:, 1], 0) + .05 * ss(.0, -.1, q[:, 2])) * rng.uniform(.90, 1.08, len(q)), .0108, 11, 4.2, .015, .009, rng, wave=.10, taper=2.6, keep=True); hairpiece('hair3', C, R, cap=cap(.007), b=b, tris=7000, size=768)
    elif n == 4:  # one heavy plait down the back
        q, d = H(170, front=.060); C, R = grow(q + d * .002, norm(back(q) * 1.1 + d * .25 + N(len(q), .05) - A(1, 0, 0) * q[:, :1] * 5), .13 + 0 * q[:, 0], .0095, 7, .9, .0, .006, rng); t = np.linspace(0, 1, 64); path = np.stack([0 * t, -.035 - .27 * t, -.118 - .055 * np.sin(np.minimum(t * 1.5, 1) * np.pi / 2)], 1); S = []; rr = []
        for j in range(3): a = t * 2 * np.pi * 5.2 + j * 2.094; w = .0145 * (1 - .35 * t); c = path + np.stack([np.sin(a) * w * 1.35, 0 * t, np.sin(2 * a) * w * .55], 1); S.append(c); rr.append(.0118 * (1 - .4 * t) * np.where(t > .95, .8, 1))
        S = np.stack(S); rr = np.stack(rr); seg_ = [S[:, i * 9:(i + 1) * 9 + 1] for i in range(7)]; rs = [rr[:, i * 9:(i + 1) * 9 + 1] for i in range(7)]; tf, tr = grow(np.repeat(path[-1:], 9, 0) + N(9, .006), A(0, -1, -.1) + N(9, .22), .06, .0065, 4, .3, 0, -.1, rng)
        m = 10; pad = lambda c: np.concatenate([c, np.repeat(c[:, -1:], m - c.shape[1], 1)], 1) if c.shape[1] < m else c; padr = lambda c: np.concatenate([c, np.repeat(c[:, -1:], m - c.shape[1], 1)], 1) if c.shape[1] < m else c
        C = np.concatenate([pad(C)] + [pad(x) for x in seg_] + [pad(tf)]); R = np.concatenate([padr(R)] + [padr(x) for x in rs] + [padr(tr)]); hairpiece('hair4', C, R, .0035, cap=cap(.005), b=b, skin=b.tail_skin(), bone=None, tris=7000, size=768)
    elif n == 5:  # gathered in a knot, some of it escaping
        q, d = H(170, front=.060); kn = A(0, .088, -.098); C, R = grow(q + d * .002, norm(norm(kn - q) + d * .35 + N(len(q), .05)), np.linalg.norm(kn - q, axis=1) * 1.08, .0088, 7, .0, .0, .005, rng); a = np.linspace(0, 6.28, 13)[:-1]; T_ = np.linspace(0, 1, 8); B = np.stack([np.stack([kn[0] + (.024 + .010 * np.sin(i * 2.)) * np.cos(x0 + T_ * 3.6), kn[1] + .010 + (.016) * np.sin(x0 * 2 + T_ * 5), kn[2] - .010 + (.024 + .008 * np.cos(i * 1.7)) * np.sin(x0 + T_ * 3.6)], 1) for i, x0 in enumerate(a)]); w = np.array([[s * .062, -.005 - .01 * k, .040 - .02 * k] for s in (1, -1) for k in range(3)]); Wc, Wr = grow(w, A(0, -1, .15) + N(6, .12), .085, .0045, 7, .4, .05, .004, rng, wave=.22)
        hairpiece('hair5', np.concatenate([C, B, Wc]), np.concatenate([R, np.full(B.shape[:2], .0115), Wr]), .0045, cap=cap(.004), b=b)
    elif n == 6:  # tight curls
        q, d = H(420, front=.060, side=-.022, nape=-.062); T_ = np.linspace(0, 1, 8); x = norm(np.cross(d, N(len(q), 1.))); y = np.cross(d, x); r0 = rng.uniform(.0060, .0105, len(q)); ln = rng.uniform(.010, .034, len(q)); a0 = rng.uniform(0, 6.28, len(q)); C = np.stack([q + d * (ln * t)[:, None] + x * (r0 * np.cos(a0 + t * 8.5))[:, None] + y * (r0 * np.sin(a0 + t * 8.5))[:, None] for t in T_], 1); hairpiece('hair6', C, np.full(C.shape[:2], .0050), .002, cap=lambda q_: smax(ell(q_ - SK_C, SK_R + .012), .0 - (q_[:, 1] - np.where(q_[:, 2] > .03, .062, np.where(q_[:, 2] < -.05, -.05, .012))), .02), b=b, vox=.0034, tris=9000, strands=3., size=768)
    elif n == 7:  # cut at the jaw, straight fringe
        q, d = H(210, front=.050); fr = (q[:, 2] > .035) & (np.abs(q[:, 0]) < .055); dr = np.where(fr[:, None], np.column_stack([q[:, 0] * 3, 0 * q[:, 0] - .5, 0 * q[:, 0] + 1.]), np.column_stack([np.sign(q[:, 0]) * 1.0 * np.minimum(np.abs(q[:, 0]) * 30, 1), 0 * q[:, 0], np.where(q[:, 2] < -.04, -1., -.15)])); lo_y = np.where(fr, .030, -.088); L = np.clip((q[:, 1] - lo_y) * 1.08 + .02, .018, .3); C, R = grow(q + d * .004, norm(dr + d * .5 + N(len(q), .05)), L, .0115, 9, 2.3, .0, .013, rng, taper=4.); hairpiece('hair7', C, R, cap=cap(.009), b=b)
    elif n == 8:  # shaved sides, long on top, thrown to one side
        q, d = scalp(420, lambda q: (np.abs(q[:, 0] + .002) < .043) & hairline(q, front=.060, nape=.02), 8); C, R = grow(q + d * .003, norm(np.column_stack([.85 + 0 * q[:, 0], .75 + 0 * q[:, 0], .15 - q[:, 2] * 4]) + d * .5 + N(len(q), .12)), rng.uniform(.085, .13, len(q)), .0098, 8, 1.5, .03, .006, rng, wave=.06); hairpiece('hair8', C, R, cap=lambda q_: smax(ell(q_ - SK_C, SK_R + .0018), .0 - (q_[:, 1] - np.where(q_[:, 2] > .03, .058, np.where(q_[:, 2] < -.05, -.05, .010))), .02), b=b)


def beard(b, n):
    rng = np.random.default_rng(70 + n); fs = face_sdf(FACES[0]); N = lambda k, s: rng.normal(0, s, (k, 3)); th = rng.uniform(-1.9, 1.9, 1600); ph = rng.uniform(-1.35, -.25, 1600); d = np.column_stack([np.sin(th) * np.cos(ph), np.sin(ph), np.cos(th) * np.cos(ph)]); o = A(0, -.03, .01); p = o + d * .02 + O
    for _ in range(40): p = p + d * np.clip(-fs(p), -.01, .01)[:, None]
    q = p - O; x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; mus = (y < -.037) & (y > -.052) & (x < .034) & (z > .06); jaw = (y < -.045 - .3 * np.maximum(.045 - x, 0) * (x > .024) + .55 * np.maximum(x - .052, 0) * 1.0) & (y > -.118) & (z > .0) & ~((x < .024) & (y > -.076)); side = (x > .055) & (y < .0) & (y > -.07) & (z > -.004) & (z < .034); gn = lambda q: norm(Piece.grad(fs, q + O, .002))
    def lay(sel, L, r, down, out_, k, steps=4, wave=.0): i = np.where(sel)[0]; i = i[:k]; g = gn(q[i]); return grow(q[i] + g * .0005, norm(g * out_ + down(q[i]) + N(len(i), .16)), L * rng.uniform(.8, 1.2, len(i)), r, steps, .4, .05, -.2, rng, wave=wave)
    md = lambda q: np.column_stack([np.sign(q[:, 0]) * 1.3, 0 * q[:, 0] - .55, 0 * q[:, 0]]); jd = lambda q: np.column_stack([q[:, 0] * -4, 0 * q[:, 0] - 1, .25 + 0 * q[:, 0]])
    G = [lay(jaw | side, .013, .0044, jd, .55, 380), lay(mus, .012, .0036, md, .5, 90)] if n == 1 else [lay(jaw | side, .058, .0078, jd, .45, 260, wave=.10), lay(mus, .030, .0050, md, .55, 90)] if n == 2 else [lay(mus, .036, .0048, md, .55, 90, wave=.05), lay((x < .021) & (y < -.080) & (y > -.114) & (z > .03), .040, .0055, jd, .4, 60)]
    C = np.concatenate([g[0] for g in G]); R = np.concatenate([g[1] for g in G]); hairpiece(f'beard{n}', C, R, .003, b=b, vox=.0030, tris=4200, strands=4., size=512)


if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; b = HeroBody(); n = int(what[-1]); {'face': face, 'hair': hair, 'beard': beard}[what[:-1]](b, n)
