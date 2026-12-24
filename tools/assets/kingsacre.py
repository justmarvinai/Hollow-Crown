"""Three harnesses made in Kingsacre, one per weight. Anyone may wear them, in any mixture.

tithe    heavy   the Reeve's collectors: shoulders shaped like ploughshares, a bound sheaf standing on the helmet
carter   medium  the men with the wagons: a horse collar, harness straps, horse brasses, a feed sack for a hood
gleaner  light   those who pick up what is left: a straw mantle over poppy-dyed linen

python kingsacre.py tithe|carter|gleaner chest|helm|hands|legs|boots [out]
"""
from hero import *
from reaver import tufts
import numba

IRON, BRASS, GREEN = '6f7078', 'd2a044', '2f6242'                     # tithe
TAN, HARN, SMOCK, SACK, TICK = '94622f', '33231a', '3f6a94', 'd3c093', 'e9dcbc'  # carter
POPPY, STRAW, LINEN = 'cf3f26', 'd9ae52', 'eadbb6'                     # gleaner


# ---------- shared shapes ----------
def curve(P, n=48, closed=False):
    """a smooth line through a few points"""
    P = np.asarray(P, float); k = len(P); t = np.linspace(0, k if closed else k - 1, n, endpoint=not closed); i = np.floor(t).astype(int); f = (t - i)[:, None]
    g = (lambda j: P[j % k]) if closed else (lambda j: P[np.clip(j, 0, k - 1)]); a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)


@numba.njit(cache=True, fastmath=True)
def _near(p, C, closed):
    n = len(C); m = n if closed else n - 1; D = np.empty(len(p)); T = np.empty(len(p)); N = np.empty((len(p), 3))
    for k in range(len(p)):
        x, y, z = p[k, 0], p[k, 1], p[k, 2]; best = 1e9
        for i in range(m):
            a = C[i]; b = C[(i + 1) % n]; dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]; t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / max(dx * dx + dy * dy + dz * dz, 1e-9); t = min(1., max(0., t)); qx, qy, qz = a[0] + t * dx, a[1] + t * dy, a[2] + t * dz; r = (x - qx) ** 2 + (y - qy) ** 2 + (z - qz) ** 2
            if r < best: best = r; T[k] = (i + t) / m; N[k, 0] = qx; N[k, 1] = qy; N[k, 2] = qz
        D[k] = np.sqrt(best)
    return D, T, N


def near(p, C, closed=False):
    """distance to a line, how far along it we are (0..1) and the nearest point"""
    return _near(np.asarray(p, float), np.asarray(C, float), closed)


def share(p, C, Nr, W, th=.0075, ridge=.010):
    """a blade that follows a line: wide where W is wide, with a ridge down its middle. returns distance, along, across, half width"""
    d, t, q = near(p, C); x = np.linspace(0, 1, len(C)); f = lambda V: np.stack([np.interp(t, x, V[:, i]) for i in range(3)], 1); n = norm(f(Nr)); tan = norm(f(np.gradient(C, axis=0))); s = norm(np.cross(n, tan)); o = p - q; a = (o * s).sum(1); h = (o * n).sum(1); e = np.abs((o * tan).sum(1)); w = np.interp(t, x, W); k = np.clip(1 - np.abs(a) / np.maximum(w, .004), 0, 1)
    return np.maximum(np.maximum((np.abs(a) - w) * .8, np.abs(h - .20 * a * a / .09 * -.3) - th - ridge * k ** 1.3 * np.minimum(w / .05, 1)), e - .004) * .75, t, a, w


def plait(u, v, w=.016, p=.034):
    """three straws over and under: height 0..1 for a band 2w high running along u"""
    H = np.zeros(len(u))
    for k in range(3):
        a = 2 * np.pi * (u / p + k / 3) / 1.; c = w * .52 * np.sin(a); z = .5 + .5 * np.cos(2 * a + .6); d = np.abs(v - c) / (w * .46); H = np.maximum(H, np.sqrt(np.clip(1 - d * d, 0, 1)) * (.45 + .55 * z))
    return H


def stalks(u, s=.0052, seed=0.):
    """how high each straw stands and which straw it is"""
    i = np.round(u / s + .35 * np.sin(u * 40 + seed)); r = np.abs(np.sin(i * 127.1 + seed) * 43758.5) % 1; f = u / s + .35 * np.sin(u * 40 + seed) - i; return np.sqrt(np.clip(1 - (2 * f) ** 2, 0, 1)) * (.55 + .45 * r), r


def strawp(uv=None, a='a9762b', b='f6dd92', deep='4a2f12', s=.0052, tie=None, tiec=POPPY):
    """straw. uv(x) -> metres across, 0..1 down"""
    A_, B_, D_ = hexc(a), hexc(b), hexc(deep)
    def f(x):
        p = x['p']; u, v = uv(x) if uv else (np.arctan2(p[:, 0], p[:, 2]) * .2, p[:, 1]); h, r = stalks(u, s); n = noise(p, 9, 3, 2); c = mixc(A_, B_, np.clip(.15 + .55 * r + .5 * (n - .3), 0, 1)); c = mixc(c, D_, ss(.45, .05, h) * .75); c = mixc(c, D_, ss(.1, .8, x['cav']) * .7); c = mixc(c, np.minimum(c * 1.25 + .06, 1), ss(.1, .6, x['edge']) * .6); ro = .62 + .1 * (1 - h)
        if tie is not None: k = tie(x); c = mixc(c, hexc(tiec) * (.8 + .4 * n)[:, None], k)
        return c, 0, ro, 0, 0
    return f


loosestraw = lambda x: (mixc(hexc('a87428'), hexc('f8e19a'), np.clip(.15 + x['uv'][:, 1] * .6 + x['uv'][:, 0] * .3, 0, 1)), 0, .7, 0, 0)
def fringe(name, b, skin, P0, dirs, nor, L=(.05, .09), W=(.0022, .0042), droop=1., seed=1, paint=loosestraw, dens=1.5):
    """loose straws hanging from given points"""
    rng = np.random.default_rng(seed); K = len(P0); f = norm(np.asarray(dirs, float) + rng.normal(0, .16, (K, 3))); g = norm(nor); s = norm(np.cross(f, g)); l = rng.uniform(*L, K)[:, None]; w = rng.uniform(*W, K)[:, None]; tone = rng.random(K); q = P0 + g * rng.uniform(-.002, .006, (K, 1)); V, Q, N = [], [], []; d = f
    for j, ww in enumerate((1., 1., .35)): V += [q - s * w * ww, q + s * w * ww]; Q += [np.column_stack([np.full(K, j / 2), tone, 0 * tone])] * 2; N += [norm(g + A(0, .2, 0))] * 2; q = q + d * l / 2; d = norm(d + A(0, -.25 * droop, 0))
    v = np.stack(V, 1).reshape(-1, 3); q = np.stack(Q, 1).reshape(-1, 3); nn = np.stack(N, 1).reshape(-1, 3); t = (np.array([[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]])[None] + np.arange(K)[:, None, None] * 6).reshape(-1, 3); return Piece(name, paint, skin, raw=(v, t, nn, q), density=dens, cull=False, lit=True, ao=.22)


def poppy(name, skin, o, n, r=.026):
    """one flower lying on n"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) + (A(0, 1, 0) if abs(n[1]) < .8 else A(0, 0, 1)), n)
    def fn(p):
        q = p / r; D = np.full(len(p), 9.)
        for i in range(4): a = i * np.pi / 2 + .35 * (i % 2); c, s = np.cos(a), np.sin(a); x, y = q[:, 0] * c + q[:, 1] * s, -q[:, 0] * s + q[:, 1] * c; D = np.minimum(D, np.maximum(np.hypot((y - .52) / .62, x / .74) - 1, np.abs(q[:, 2] - .10 - .34 * np.hypot(x, y) ** 2 - .10 * (i % 2) - .05 * np.sin(x * 9)) - .11) * .55)
        return np.minimum(D, ell(q - A(0, 0, .26), (.22, .22, .20))) * r
    def paint(x): l = x['l'] / r; h = np.hypot(l[:, 0], l[:, 1]); n1 = noise(x['p'], 60, 2, 2); c = hexc('e2401f') * (.72 + .4 * n1 + .16 * x['edge'])[:, None]; c = mixc(c, hexc('8c1a10'), ss(.1, .8, x['cav']) * .7); c = mixc(c, hexc('1c1014'), ss(.42, .30, h + .1 * (n1 - .5))); c = mixc(c, hexc('8aa04c'), ss(.20, .15, h) * (l[:, 2] > .2)); return c, 0, .6, 0, 0
    return Piece(name, paint, skin, fn, A(-1.3, -1.3, -.3) * r, A(1.3, 1.3, .8) * r, max(.12 * r, .0024), 360, f, density=1.8, cull=False)


def brass(name, skin, o, n, r=.034, kind='wheel', up=A(0, 1, 0), tris=700):
    """a horse brass: a cast disc with a cut-out"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) + up, n)
    def fn(p):
        q = p / r; h = np.hypot(q[:, 0], q[:, 1]); a = np.arctan2(q[:, 0], q[:, 1]); D = np.abs(h - .86) - .15
        if kind == 'wheel': s = a / (2 * np.pi) * 8; D = np.minimum(D, np.maximum(np.abs(np.sin((s - np.round(s)) * 2 * np.pi / 8) * h) - .075, h - .86)); D = np.minimum(D, h - .24)
        if kind == 'moon': D = np.minimum(D, np.maximum(h - .70, .56 - np.hypot(q[:, 0], q[:, 1] - .30)))
        if kind == 'heart': X = np.abs(q[:, 0]); D = np.minimum(D, np.minimum(np.hypot(X - .22, q[:, 1] - .16) - .27, np.maximum((X * .74 + (-q[:, 1] - .42) * .67), q[:, 1] - .2)) )
        if kind == 'ear': D = np.minimum(D, np.minimum.reduce([np.hypot((np.abs(q[:, 0]) - .15) * .8 - (q[:, 1] - y) * .3, (q[:, 1] - y) * .62) - .13 for y in (-.38, -.12, .14, .40)] + [np.maximum(np.abs(q[:, 0]) - .05, np.abs(q[:, 1]) - .8)]))
        rim = np.abs(h - .86) < .16; return smax(D * .8, np.abs(q[:, 2] - .10 + .16 * h * h) - .085 - .05 * rim, .06) * r
    return Piece(name, metal(base=BRASS, trimc='f6d584', orn=lambda l: line(np.hypot(l[:, 0], l[:, 1]) - .86 * r, .035 * r, .02 * r), wear=1.3, rough=.28), skin, fn, A(-1.1, -1.1, -.4) * r, A(1.1, 1.1, .4) * r, max(.085 * r, .0024), tris, f, density=1.7)


def ears3(x, y, L):
    """three ears of barley growing out of (0,0)"""
    m = np.zeros(len(x))
    for a, k, u in ((0., .62, .42), (.40, .46, .40), (-.40, .46, .40)): c, s = np.cos(a), np.sin(a); X, Y = x * c - y * s, x * s + y * c; m = np.maximum(m, ear(X, Y - u * L, L * k)); m = np.maximum(m, line(X, .0024) * (Y > 0) * (Y < (u + .1) * L))
    m = np.maximum(m, ss(1.1, .9, np.hypot(x / (.10 * L), (y - .20 * L) / (.030 * L))))
    return m


# =====================================================================================  tithe guard
def tithe_chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b)
    add(Piece('coat', fabric('2a2620', dye=False, dirt=0), b.trunk_skin(), ts, (-.26, .84, -.2), (.26, 1.56, .2), .009, 1500, None, lambda p: quilt(*cylc(p, R=.16), .04, .005, 'channel')))
    nk = lambda p: (np.hypot(p[:, 0], (p[:, 2] + .012)) - .088 - .4 * np.maximum(1.565 - p[:, 1], 0) - 2.4 * np.maximum(1.5 - p[:, 1], 0)) * .8
    add(Piece('collar', mail('8d8a86'), lambda p: (['neck', 'chest'], np.stack([ss(1.48, 1.56, p[:, 1]), 1 - ss(1.48, 1.56, p[:, 1])], 1)), lambda p: smax(shell(nk(p), .006), np.maximum(1.47 - p[:, 1], p[:, 1] - 1.6), .006), (-.24, 1.44, -.22), (.24, 1.63, .22), .0068, 1000, None, lambda p: rings(*cylc(p, (0, 0, -.012), .12))))
    # --- a barrel of a breastplate, broad band down the middle, three ears of barley raised on it ---
    bd = lambda p: smin(smin(ell(p - A(0, 1.34, .014), (.210, .185, .158)), ell(p - A(0, 1.17, .014), (.158, .14, .130)), .08), ell(p - A(0, 1.27, .070), (.120, .14, .104)), .06)
    def bc(p): x, y = np.abs(p[:, 0]), p[:, 1]; return np.maximum(np.maximum(1.098 + .06 * np.minimum(x, .1) - y, .090 - np.hypot(x - .245, y - 1.445)), np.maximum(.10 - np.hypot(x, (y - 1.555) * .95), -.035 - p[:, 2]))
    cb = lambda p: np.abs(p[:, 0]) - .066 - .10 * np.maximum(p[:, 1] - 1.30, 0); er = lambda p: ears3(p[:, 0], p[:, 1] - 1.155, .235) * (p[:, 2] > 0)
    riv = lambda p: ss(.0075, .006, np.hypot(np.abs(p[:, 0]) - .092 - .10 * np.maximum(p[:, 1] - 1.30, 0), (p[:, 1] / .046 - np.round(p[:, 1] / .046)) * .046)) * (bc(p) < -.02) * (p[:, 2] > 0)
    add(plate('breast', 'chest', bd, bc, (-.27, 1.03, -.06), (.27, 1.55, .27), rim=.0105, vox=.006, tris=3200, base=IRON, trimc=BRASS, orn=lambda p: np.maximum.reduce([er(p), line(cb(p) - .003, .0040) * (p[:, 2] > 0) * (bc(p) < -.012), riv(p)]), field=lambda p: ss(-.004, -.006, cb(p)) * (p[:, 2] > 0), fieldc=GREEN, bump=lambda p: .004 * ss(.004, -.004, cb(p)) * (p[:, 2] > 0) + .0018 * er(p) + .0012 * (noise(p, 28, 2, 4) - .5) + .003 * riv(p), density=1.25, width=.005))
    bk = lambda p: smin(smin(ell(p - A(0, 1.345, -.03), (.205, .19, .142)), ell(p - A(0, 1.16, -.014), (.150, .13, .118)), .07), np.maximum(rbox(p - A(0, 1.30, -.165), (.004, .16, .03), .004), ell(p - A(0, 1.3, -.06), (.2, .22, .135))), .03); kc = lambda p: np.maximum(np.maximum(1.10 - p[:, 1], p[:, 1] - 1.50), np.maximum(p[:, 2] + .03, .086 - np.hypot(np.abs(p[:, 0]) - .245, p[:, 1] - 1.445)))
    add(plate('back', 'chest', bk, kc, (-.27, 1.05, -.24), (.27, 1.55, .02), vox=.0075, tris=1200, base='5a5b62', trimc=BRASS, density=.8))
    gs = lambda p: (np.hypot(p[:, 0] * .94, p[:, 2] + .012) - .108 - .20 * np.maximum(1.62 - p[:, 1], 0) - 1.2 * np.maximum(1.515 - p[:, 1], 0)) * .8; gc = lambda p: np.maximum(p[:, 1] - 1.592 - .03 * ss(.02, -.1, p[:, 2]) + .035 * ss(0, .1, p[:, 2]), 1.495 - p[:, 1])
    add(plate('gorget', 'chest', gs, gc, (-.25, 1.40, -.25), (.25, 1.67, .25), rim=.0090, tris=2000, base=IRON, trimc=BRASS, orn=lambda p: line(p[:, 1] - 1.545 + .02 * ss(0, .1, p[:, 2]), .003), density=1.2))
    for i in range(3):
        y = 1.112 - .040 * i; r = .146 + .015 * i; el = lambda p, r=r, y=y: (np.hypot(p[:, 0] / (r + .017), (p[:, 2] - .006) / (r - .010)) - 1) * r + (p[:, 1] - y) * .30; cc = lambda p, y=y: np.maximum(y - .030 - p[:, 1], p[:, 1] - y - .026)
        add(plate(f'fauld{i}', ['spine1', 'spine1', 'pelvis'][i], el, cc, (-.26, y - .06, -.24), (.26, y + .05, .24), rim=.0070, vox=.0062, tris=1300, base=IRON if i != 1 else '5a5b62', trimc=BRASS, orn=lambda p, y=y: ss(.0068, .0055, np.hypot((np.arctan2(p[:, 0], p[:, 2]) * .16 / .05 - np.round(np.arctan2(p[:, 0], p[:, 2]) * .16 / .05)) * .05, p[:, 1] - y + .004)), density=1.05))
    # --- the ploughshares ---
    for c, g in SIDE.items():
        big = 1.16 if c == 'R' else 1.02; o = J['pad' + c] + A(g * .012, .012, 0); f = Frame(o, o + A(g * .78, -.63, 0), (0, 0, 1)); Q = lambda p, big=big, g=g: out(p, g) / big; az = lambda p, Q=Q: np.arctan2(Q(p)[:, 2], Q(p)[:, 0] + .03)
        cap = lambda p, Q=Q, big=big: ell(Q(p) - A(-.03, .005, 0), (.150, .146, .154)) * big; cu = lambda p, Q=Q, big=big: (lambda q: np.maximum(np.maximum(q[:, 1] - .058, -.112 - q[:, 1]), .008 - q[:, 0]))(Q(p)) * big
        add(plate('pcap' + c, 'pad' + c, cap, cu, A(-.2, -.17, -.2) * big, A(.2, .12, .2) * big, th=.006, rim=.0095, tris=2000, frame=f, base='5a5b62', trimc=BRASS, density=1.2))
        for i in range(2):
            y0 = .036 + .052 * i; ls = lambda p, Q=Q, big=big, i=i: ell(Q(p) - A(-.036 - .008 * i, .005 + .036 * i, 0), (.158 - .009 * i, .15, .158 - .009 * i)) * big; lc = lambda p, Q=Q, big=big, y0=y0: np.maximum(np.maximum(Q(p)[:, 1] - y0 - .056, y0 - Q(p)[:, 1]), .008 - Q(p)[:, 0]) * big
            add(plate(f'lame{i}{c}', 'pad' + c if i == 0 else (lambda p, c=c: (['pad' + c, 'arm' + c], np.full((len(p), 2), .5))), ls, lc, A(-.2, -.02, -.2) * big, A(.2, .24, .2) * big, rim=.0074, tris=1500, frame=f, base=IRON, trimc=BRASS, density=1.15))
        for i, (C, Nr, W) in enumerate((([(.075, -.075, .165), (.135, -.045, .085), (.160, -.005, -.03), (.168, .050, -.150), (.205, .105, -.275)], [(.6, -.45, .66), (.88, -.35, .30), (.96, -.2, -.1), (.9, .05, -.35), (.8, .25, -.5)], [.030, .078, .092, .070, .004]), ([(.085, .030, .150), (.140, .055, .070), (.150, .085, -.03), (.150, .125, -.130), (.170, .165, -.215)], [(.6, .2, .66), (.9, .2, .30), (.96, .2, -.1), (.9, .3, -.35), (.8, .45, -.4)], [.022, .052, .060, .046, .004]))):
            C, Nr, W = curve(C, 22), curve(Nr, 22), np.maximum(curve(np.array(W)[:, None] * np.ones(3), 22)[:, 0], .003); fn = lambda p, Q=Q, C=C, Nr=Nr, W=W, big=big: share(Q(p), C, Nr, W)[0] * big
            def orn(p, Q=Q, C=C, Nr=Nr, W=W, i=i): _, t, a, w = share(Q(p), C, Nr, W); e = w - np.abs(a); m = np.maximum(ss(.0115, .0095, e), line(e - .018, .0014) * (t < .8)); return np.maximum(m, ear(a, (t - .14) * .5, .20) * (t < .62) * (e > .02)) if i == 0 else m
            fld = lambda p, Q=Q, C=C, Nr=Nr, W=W: (lambda r: ss(.0185, .020, r[3] - np.abs(r[2])) * (r[1] < .86))(share(Q(p), C, Nr, W))
            add(Piece(f'share{i}{c}', metal(base='8b8f98', trimc=BRASS, orn=orn, field=fld if i == 0 else None, fieldc=GREEN, wear=1.2), 'pad' + c, fn, A(-.26, -.18, -.31) * big if g > 0 else A(.0, -.18, -.31) * big, A(.0, .22, .22) * big if g > 0 else A(.26, .22, .22) * big,   .0050, 3200 if i == 0 else 1800, f, lambda p, orn=orn: .0014 * orn(p), density=1.35, edge=.004, cull=False))
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .074, .056, mail('8d8a86'), b.limb_skin(['arm' + c, 'fore' + c]), (.35, .076, 0), rings, 1300)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .056, .042, fabric('2a2620', dye=False, dirt=0), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .06, 0), lambda u, v: quilt(v, u, .03, .004, 'channel'), 500))
    # --- a half cape, tied high and cut straight, with ears along its hem ---
    hem = lambda u: .05 * np.abs(2 * u - 1) ** 2
    def cth(x): q = x['uv']; d = (1 - q[:, 1]) * .60 * (1 - hem(q[:, 0])); X = (q[:, 0] - .5) * .74; i = np.round(X / .092); return np.maximum.reduce([line(d - .011, .0070), line(d - .024, .0016), ear(X - i * .092, d - .034, .105) * (np.abs(i) < 4), line(d - .165, .0016)])
    add(panel('cape', b, fabric(GREEN, thread=cth, accent=lambda x: ss(.012, .010, np.abs((1 - x['uv'][:, 1]) * .60 - .195)), accentc=LINEN, dirt=.0), .04, .96, -.02, .56, 'cloak', hem=hem, lift=.004, folds=3, amp=.018, res=(73, 26), thick=.009, relief=lambda q, p: weave(q[:, 0] * .8, q[:, 1] * .6, .0042, .0004) + .0018 * cth(dict(uv=q)) + .006 * (noise(np.stack([q[:, 0] * 9, q[:, 1] * 1.2, 0 * q[:, 0]], 1), 1, 3) - .5), density=1.1))
    rl = lambda p: (lambda a: np.hypot(np.hypot(p[:, 0] / 1.24, p[:, 2] + .022) - .148, p[:, 1] - 1.498 + .03 * np.maximum(np.cos(a), 0)) - .026 - .005 * np.sin(a * 9 + p[:, 1] * 55))(np.arctan2(p[:, 0], p[:, 2] + .02)) * .8
    add(Piece('caperoll', fabric(GREEN, dirt=0, fade=0), 'chest', lambda p: np.maximum(rl(p), p[:, 2] - .03), (-.26, 1.42, -.26), (.26, 1.57, .05), .0070, 1000, None, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 23 + p[:, 1] * 90)))
    return P


def tithe_helm(b):
    """closed, a slit to look through, and a bound sheaf standing on top"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.712, -.004)
    hs = lambda p: smin(smin(ell(p - H, (.112, .134, .138)), ell(p - A(0, 1.640, .010), (.106, .080, .124)), .06), np.maximum(rbox(p - A(0, 1.66, .13), (.003, .075, .02), .003), ell(p - A(0, 1.66, .02), (.13, .1, .150))), .03)
    ey = lambda p: np.maximum(np.abs(p[:, 1] - 1.700 - .10 * np.abs(p[:, 0])) - .0085, np.abs(np.abs(p[:, 0]) - .046) - .034); cut = lambda p: np.maximum(np.minimum(-ey(p), p[:, 2] - .02), 1.562 + .02 * ss(-.02, -.1, p[:, 2]) - p[:, 1])
    vz = lambda p: np.maximum(p[:, 1] - 1.752 - .10 * np.abs(p[:, 0]), -.012 - p[:, 2]); hol = lambda p: ss(.0052, .0040, np.minimum.reduce([np.hypot(np.abs(p[:, 0]) - .030 - .016 * i, p[:, 1] - 1.640 + .016 * j) for i in range(3) for j in range(3 - i)])) * (p[:, 2] > 0)
    add(plate('skull', 'head', hs, lambda p: np.maximum(1.60 - p[:, 1], np.minimum(-(ey(p) - .012), p[:, 2] - .02)), (-.16, 1.52, -.19), (.16, 1.89, .19), th=.0055, rim=0, vox=.0052, tris=2400, base=IRON, trimc=BRASS, orn=lambda p: np.maximum(ss(.0085, .007, np.abs(p[:, 0])) * (p[:, 1] > 1.77), line(p[:, 1] - 1.772 - .10 * np.abs(p[:, 0]), .0045)), bump=lambda p: .0014 * (noise(p, 30, 2, 4) - .5), density=1.4, cull=False))
    add(plate('visor', 'head', lambda p: hs(p) - .009, lambda p: np.maximum(np.maximum(vz(p), 1.555 - p[:, 1]), -ey(p)), (-.17, 1.52, -.05), (.17, 1.80, .20), th=.0045, rim=.0064, vox=.0044, tris=3600, base='85878f', trimc=BRASS, orn=lambda p: ss(.0065, .005, np.abs(p[:, 0])), bump=lambda p: -.0045 * hol(p), density=1.6, width=.003, cull=False))
    add(plate('tail', 'head', lambda p: (np.hypot(p[:, 0] / .98, p[:, 2] + .004) - .118 - .55 * np.maximum(1.612 - p[:, 1], 0)) * .85, lambda p: np.maximum(np.maximum(1.545 - p[:, 1], p[:, 1] - 1.618), p[:, 2] - .055), (-.21, 1.5, -.23), (.21, 1.65, .09), th=.0045, rim=.0066, vox=.0054, tris=1200, base='5a5b62', trimc=BRASS, orn=None, density=1.1, cull=False))
    for g in (1, -1): add(Piece(f'pivot{g}', metal(base=BRASS, trimc='f6d584'), 'head', lambda p, g=g: np.minimum(cylx(p - A(g * .122, 1.728, .012), .021, .009), ell(p - A(g * .130, 1.728, .012), (.008, .012, .012))), A(g * .122, 1.728, .012) - .04, A(g * .122, 1.728, .012) + .04, .0036, 360, density=1.5))
    add(Piece('dark', lambda x: (np.full((len(x['p']), 3), .012), 0, .95, 0, 0), 'head', lambda p: hs(p) + .013, (-.13, 1.56, -.16), (.13, 1.86, .16), .0075, 600, ao=0, density=.3, cull=False))
    # the sheaf: a waist tied with cord, ears spreading above it, stalk ends below
    O = A(0, 1.858, -.012); rng = np.random.default_rng(4); E = []
    for i in range(34): a = i * 2.39996; r = np.sqrt((i + .5) / 34); d = norm(A(np.sin(a) * r * .80, 1, np.cos(a) * r * 1.15 - .22)); E.append((O + A(np.sin(a) * r * .020, .020, np.cos(a) * r * .024), d, rng.uniform(.080, .100) * (1 - .10 * r), rng.random()))
    def she(p):
        D = np.full(len(p), 9.)
        for o_, d, L, _ in E: q = Frame(o_, o_ + d, (0, 0, 1)).to(p); D = np.minimum(D, np.minimum(seg(q, A(0, -.02, 0), A(0, L * .5, 0), .0052, .0046), ell(q - A(0, L * .86, 0), (.0125, L * .40, .0125))))
        return np.minimum(D, seg(p, O - A(0, .012, 0), O + A(0, .024, 0), .030, .024))
    def shr(p): a = np.arctan2(p[:, 0], p[:, 2]); return .0020 * np.sin(p[:, 1] * 420 + a * 3) * ss(O[1] + .055, O[1] + .075, p[:, 1])
    add(Piece('sheaf', lambda x: (lambda c, k: (mixc(c[0], np.minimum(hexc('f3cf72') * (.75 + .5 * noise(x['p'], 40, 2, 1))[:, None], 1), ss(.02, .08, k)), .0, .55, 0, 0))(strawp()(x), x['p'][:, 1] - O[1] - .03), 'head', she, O + A(-.14, -.03, -.19), O + A(.14, .19, .14), .0048, 5200, None, shr, density=1.35, edge=.006, cull=False))
    top = np.array([o_ + d * L * 1.22 for o_, d, L, _ in E]); K = np.repeat(np.arange(len(E)), 4); add(fringe('awns', b, 'head', top[K], np.array([e[1] for e in E])[K], np.cross(np.array([e[1] for e in E])[K], A(.3, .1, 1)), (.035, .060), (.0010, .0016), .1, 3))
    add(Piece('tie', hide(GREEN, dark='14281a', orn=None), 'head', lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2] - O[2]) - .030, (np.abs(p[:, 1] - O[1] - .012) - .006)) - .0072, O - A(.05, .01, .05), O + A(.05, .035, .05), .0038, 420, None, lambda p: .0016 * np.sin(np.arctan2(p[:, 0], p[:, 2] - O[2]) * 22 + p[:, 1] * 400), density=1.4))
    return swelled(P)


def tithe_hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fe = limbf(b, 'fore' + c, 'hand' + c); L = fe.L; el = lambda p: smin(ell(p - A(0, 0, -.010), (.076, .074, .080)), np.maximum(rbox(p - A(0, 0, -.092), (.003, .05, .03), .003), ell(p, (.1, .08, .122))), .02); ec = lambda p: np.maximum(np.abs(p[:, 1]) - .056, p[:, 2] - .034)
        add(plate('couter' + c, 'fore' + c, el, ec, (-.11, -.09, -.15), (.11, .09, .09), rim=.0072, vox=.0052, tris=1200, frame=fe, base=IRON, trimc=BRASS, density=1.1))
        va = lambda p: rcone(p - A(0, .055, 0), .080, .060, L - .07); vc = lambda p: np.maximum(.050 - p[:, 1], p[:, 1] - L); add(plate('vambrace' + c, 'fore' + c, va, vc, (-.1, .02, -.1), (.1, L + .03, .1), solid=True, rim=.0068, vox=.0056, tris=1000, frame=fe, base='5a5b62', trimc=BRASS, orn=lambda p: np.maximum(line(p[:, 1] - .10, .003), line(p[:, 1] - L + .05, .003)), density=.95))
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); cs = lambda p: rcone(p + A(0, .135, 0), .104, .056, .13); cc = lambda p, g=g: np.maximum(-.112 - .040 * ss(-.03, .06, -g * p[:, 0]) - p[:, 1], p[:, 1] + .002)
        add(plate('cuff' + c, 'hand' + c, cs, cc, (-.15, -.19, -.15), (.15, .02, .15), th=.0045, rim=.0078, vox=.0054, tris=2000, frame=fh, base=IRON, trimc=BRASS, orn=lambda p, g=g: np.maximum(ear(p[:, 2], -p[:, 1] - .035, .085) * (-g * p[:, 0] > 0), line(p[:, 1] + .030, .0028)), field=lambda p: ss(-.034, -.036, p[:, 1]), fieldc=GREEN, density=1.3, cull=False))
        add(hand('hand' + c, b, c, hide('2e2620'), 1.34)); gx = fh.to(G[None])[0]; k = 1.34
        add(plate('backp' + c, 'hand' + c, lambda p, g=g, gx=gx: (lambda q: smin(rbox(q - A(-g * .036, -.028, 0), (.006, .046, .050), .006), rbox(q - A(-g * .044, -.028, 0), (.004, .046, .003), .002), .012) * k)((p - gx) / k), lambda p: np.full(len(p), -1.), gx + A(-.1, -.13, -.1), gx + A(.1, .05, .1), solid=True, rim=0, vox=.0044, tris=700, frame=fh, base=IRON, trimc=BRASS, density=1.2))
        def kn(p, g=g, gx=gx):
            q = (p - gx) / k; D = np.full(len(p), 9.)
            for i in range(4): z = .033 - i * .0215; D = np.minimum(D, ell(q - A(-g * .035, .021, z), (.014, .018, .0120))); D = np.minimum(D, ell(q - A(-g * .024, .042, z), (.013, .013, .0112)))
            return D * k
        add(Piece('knuck' + c, metal(base='85878f'), 'hand' + c, kn, gx + A(-.09, -.03, -.09), gx + A(.09, .1, .09), .0042, 1100, fh, density=1.2))
    return P


def tithe_legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.5
    bel = lambda p: (np.hypot(p[:, 0] / .206, (p[:, 2] - .006) / .174) - 1) * .187; add(Piece('belt', hide('3b2a1e', orn=lambda l: ss(.0085, .007, np.hypot((np.arctan2(l[:, 0], l[:, 2]) * .19 / .040 - np.round(np.arctan2(l[:, 0], l[:, 2]) * .19 / .040)) * .040, np.abs(l[:, 1] - .998) - .014)), ornc=BRASS), 'pelvis', lambda p: smax(shell(bel(p), .008), np.abs(p[:, 1] - .998) - .032, .004), (-.25, .93, -.22), (.25, 1.07, .22), .006, 1200, None, lambda p: .0015 * ss(.003, .001, np.abs(np.abs(p[:, 1] - .998) - .026)), density=1.2))
    o = A(0, .998, .188); fb = Frame(o, o + A(0, 1, 0), (0, -.05, 1)); add(plate('seal', 'pelvis', lambda p: p[:, 2] + .7 * np.hypot(p[:, 0], p[:, 1]) ** 2 - .010, lambda p: np.hypot(p[:, 0], p[:, 1]) - .052, (-.07, -.07, -.02), (.07, .07, .03), th=.005, rim=.0080, vox=.0036, tris=1000, frame=fb, base=BRASS, trimc='f6d584', orn=lambda p: np.maximum(ears3(p[:, 0], p[:, 1] + .034, .072), line(np.hypot(p[:, 0], p[:, 1]) - .042, .0013)), field=lambda p: np.ones(len(p)), fieldc=GREEN, density=1.7, wear=.6))
    # tally sticks on a thong: what everybody owes, cut into hazel
    tk = lambda p: b.sk_skirt(np.column_stack([np.full(len(p), .185), np.clip((.965 - p[:, 1]) / .62, 0, 1)]))
    for k in range(4): a0 = A(.196 + .010 * k, .955 - .010 * k, .082 - .030 * k); a1 = a0 + A(.030 + .006 * k, -.150 - .012 * (k % 2), .008 - .010 * k); f = Frame(a0, a1, (1, .1, .2)); add(Piece(f'tally{k}', hide(['b98d54', 'a67a43', 'c39a63', '9a6d3a'][k], dark='3a2412', orn=lambda l: ss(.0026, .0016, np.abs((l[:, 1] / .0125 - np.round(l[:, 1] / .0125)) * .0125)) * (l[:, 0] > .001) * (l[:, 1] > .03), ornc='2a180c', met=0), tk, lambda p, f=f: smax(np.hypot(p[:, 0], p[:, 2]) - .0095, np.abs(p[:, 1] - f.L / 2) - f.L / 2, .003), (-.02, -.01, -.02), (.02, .18, .02), .0036, 260, f, density=1.4))
    ut = lambda x: np.maximum(line((1 - x['uv'][:, 1]) * .40 - .010, .006), 0); u = panel('kilt', b, mail('86827c'), 0, 1, 0, .56, hem=lambda u: .05 * np.abs(np.sin(u * 14 * np.pi)), folds=9, amp=.007, res=(129, 14), relief=lambda q, p: rings(q[:, 0] * circ, q[:, 1] * .34), thick=.008, density=.95); u.closed = True; add(u)
    # skirt of the surcoat: knife pleats, banded hem
    for i, (u0, u1, v1) in enumerate(((.02, .235, .82), (.765, .98, .82), (.265, .49, .88), (.51, .735, .88))):
        w = (u1 - u0) * circ * 1.1; H = .62 * v1; n = 6
        th = lambda x, H=H, w=w: np.maximum(line((1 - x['uv'][:, 1]) * H - .010, .0065), line((1 - x['uv'][:, 1]) * H - .062, .0020)); ac = lambda x, H=H: ss(.018, .0165, np.abs((1 - x['uv'][:, 1]) * H - .040)); saw = lambda q, n=n: (q[:, 0] * n) % 1
        add(panel(f'surcoat{i}', b, fabric(GREEN, accent=ac, accentc=LINEN, thread=th, dirt=.3), u0, u1, 0, v1, lift=.016, folds=0, amp=0, res=(n * 8 + 1, 24), thick=.009, relief=lambda q, p, saw=saw: .011 * saw(q) * ss(.0, .15, q[:, 1]) - .005 * ss(.93, 1., saw(q)) + weave(q[:, 0] * .3, q[:, 1] * .5, .0042, .0004), density=1.15))
    for c, g in SIDE.items():
        for i in range(2):                                              # tassets: two broad plates, shaped like a share
            a0 = A(g * .160, 1.000 - .006 * i, .125 - .125 * i); a1 = A(g * .240, .740 - .010 * i, .160 - .150 * i); f = Frame(a0, a1, norm(A(g * (.75 + .3 * i), .2, .75 - .85 * i))); L = f.L + .02; wd = lambda y, L=L: .070 * np.sqrt(np.clip(1 - (np.clip(y - L * .45, 0, 1) / (L * .57)) ** 1.6, 0, 1)); su = lambda p: p[:, 2] + 2.0 * p[:, 0] ** 2 - .014 + .40 * (p[:, 1] - .1) ** 2 - .010 * np.clip(1 - np.abs(p[:, 0]) / .02, 0, 1); cu = lambda p, L=L, wd=wd: np.maximum(np.abs(p[:, 0]) - wd(p[:, 1]) - .001, np.maximum(-p[:, 1], p[:, 1] - L)) * .8
            add(plate(f'tasset{i}{c}', lambda p, c=c: (['pelvis', 'thigh' + c], np.stack([1 - ss(1.0, .84, p[:, 1]) * .8, ss(1.0, .84, p[:, 1]) * .8], 1)), su, cu, (-.09, -.02, -.06), (.09, L + .02, .05), th=.005, rim=.0072, vox=.0055, tris=1100, frame=f, orn=lambda p, L=L: ear(p[:, 0], p[:, 1] - .07, .13), base=IRON, trimc=BRASS, density=1.2, cull=False))
        add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .100, .068, fabric('2a2620', dye=False), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.3, .104, .004), None, 800)); ft = limbf(b, 'thigh' + c, 'shin' + c)
        cs = lambda p: smin(rcone(p - A(0, .1, .006), .110, .083, .27), np.maximum(rbox(p - A(0, .25, .104), (.002, .16, .03), .002), rcone(p, .135, .095, .4)), .035); cc = lambda p: np.maximum(np.maximum(.10 - p[:, 1], p[:, 1] - .372), -p[:, 2] - .035)
        add(plate('cuisse' + c, 'thigh' + c, cs, cc, (-.16, .05, -.14), (.16, .42, .18), rim=.0078, vox=.0066, tris=1400, frame=ft, base='5a5b62', trimc=BRASS, orn=lambda p: line(p[:, 1] - .33, .003) * (p[:, 2] > 0), density=1.))
    return P


def tithe_boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); sh = curve([(0, .075, .072), (0, .030, .096), (0, -.030, .104), (0, -.095, .098), (0, -.140, .112)], 18); sn = curve([(0, .3, 1), (0, .15, 1), (0, -.05, 1), (0, .0, 1), (0, .1, 1)], 18); sw = np.interp(np.linspace(0, 1, 18), [0, .3, .55, .8, 1], [.034, .066, .066, .040, .004])
        kn = lambda p: ell(p - A(0, -.006, .012), (.082, .086, .080)); kc = lambda p: np.maximum(np.abs(p[:, 1]) - .066, -p[:, 2] - .012); add(plate('poleyn' + c, 'shin' + c, kn, kc, (-.12, -.11, -.06), (.12, .11, .14), rim=.0078, vox=.0056, tris=1300, frame=fk, base='5a5b62', trimc=BRASS, density=1.1))
        orn = lambda p: (lambda r: ss(.0080, .006, r[3] - np.abs(r[2])))(share(p, sh, sn, sw, .005, .012)); add(Piece('kshare' + c, metal(base='8b8f98', trimc=BRASS, orn=orn, wear=1.2), 'shin' + c, lambda p: share(p, sh, sn, sw, .005, .012)[0], (-.09, -.16, .05), (.09, .10, .16), .0048, 1200, fk, density=1.4, cull=False))
        gr = lambda p: smin(smin(rcone(p - A(0, .06, 0), .079, .060, .33), ell(p - A(0, .14, -.022), (.073, .12, .076)), .03), np.maximum(rbox(p - A(0, .2, .073), (.0025, .17, .028), .002), rcone(p, .106, .079, .4)), .03); gc = lambda p: np.maximum(.045 - p[:, 1], p[:, 1] - .378)
        add(plate('greave' + c, 'shin' + c, gr, gc, (-.12, .02, -.13), (.12, .41, .13), rim=.0080, vox=.0062, tris=1800, frame=fk, orn=lambda p: np.maximum(np.maximum(line(p[:, 1] - .325, .0028), line(p[:, 1] - .340, .0012)), ear(p[:, 0], .29 - p[:, 1], .15) * (p[:, 2] > 0)), base=IRON, trimc=BRASS, density=1.15))
        for y in (.13, .25): add(Piece(f'gstrap{y}{c}', hide('3b2a1e'), 'shin' + c, lambda p, y=y: np.maximum(smax(shell(gr(p) - .003, .005), np.abs(p[:, 1] - y) - .011, .003), p[:, 2] + .012), (-.12, y - .03, -.13), (.12, y + .03, .02), .0055, 260, fk))
        k = 1.20; add(boot('boot' + c, b, c, hide('2e2620'), k, False, tris=1000)); a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); jt = A(0, 0, .098 * k); ds = np.stack([np.cross(A(0, 1, 0), d), A(0, 1, 0), d]).T; fs = lambda p, a=a, ds=ds, c=c: (['foot' + c, 'toe' + c], chain((p - A(a[0], 0, a[2])) @ ds, [(jt, A(0, 0, 1))], .05))
        base = lambda p, k=k: (lambda q: smin(smin(smin(ell(q - A(0, .032, .130), (.056, .046, .085)), ell(q - A(0, .022, .200), (.032, .024, .040)), .05), ell(q - A(0, .052, .045), (.049, .062, .09)), .05), rcone(q - A(0, .07, -.006), .054, .064, .1), .04))(p / k) * k
        for i in range(4): z0 = (.214 - .056 * i) * k; add(plate(f'sab{i}{c}', fs, lambda p, i=i: base(p) - .004 - .0018 * (3 - i), lambda p, z0=z0, i=i: np.maximum(np.maximum(z0 - .058 - p[:, 2] - .35 * np.maximum(p[:, 1] - .05, 0), p[:, 2] - z0 - (.05 if i == 0 else 0)), .012 - p[:, 1]), (-.11, -.005, -.12), (.11, .18, .36), rim=.0058, vox=.0056, tris=720, frame=fr, base=IRON if i % 2 else '5a5b62', trimc=BRASS, density=1.0, width=.002))
        add(plate('ankle' + c, 'foot' + c, lambda p: base(p) - .006, lambda p: np.maximum(np.maximum(p[:, 2] - .06, .03 - p[:, 1]), p[:, 1] - .170), (-.12, .0, -.13), (.12, .21, .1), rim=.0064, vox=.006, tris=900, frame=fr, base='5a5b62', trimc=BRASS, density=.9))
    return P


# =====================================================================================  carter
def ticking(p, w=.017, tone=None):
    """mattress ticking: thin blue lines in pairs"""
    a = p / w; f = np.abs(a - np.round(a)); return ss(.15, .11, np.abs(f - .20)) * .9


def carter_chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b, .006, 1.02, 1.0)
    smk = lambda p: (lambda u, v: quilt(u, v, .026, .0042, 'diamond') * ss(1.20, 1.26, v) * ss(.135, .10, np.abs(u)) * (p[:, 2] > 0))(*cylc(p, R=.16)); fold = lambda p: .0045 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 21) * ss(1.24, 1.12, p[:, 1])
    add(Piece('smock', fabric(SMOCK, thread=lambda x: ss(.0022, .0010, np.abs(np.abs(np.arctan2(x['p'][:, 0], x['p'][:, 2]) * .16) - .118)) * (x['p'][:, 1] > 1.2) * (x['p'][:, 2] > 0), threadc=TICK, dirt=0, fade=.06), b.trunk_skin(), ts, (-.27, .84, -.21), (.27, 1.56, .21), .008, 2400, None, lambda p: smk(p) + fold(p) + weave(*cylc(p, R=.16), .0045, .0005), density=1.15))
    # --- the horse collar: straw stuffed into leather and ticking, two brass-shod hames ---
    RC = curve([(0, 1.555, -.150), (.135, 1.545, -.105), (.205, 1.485, .000), (.170, 1.390, .118), (.085, 1.290, .182), (0, 1.245, .196), (-.085, 1.290, .182), (-.170, 1.390, .118), (-.205, 1.485, .000), (-.135, 1.545, -.105)], 60, True); rr = lambda t: .034 + .016 * np.sin(np.pi * np.clip(np.minimum(t, 1 - t) * 2, 0, 1)) ** .8; csk = shoulders(.15, .27, .35)
    def cr(p): d, t, q = near(p, RC, True); return d, t, q
    def cpaint(x):
        d, t, q = cr(x['p']); o = x['p'] - q; ins = (o * norm(q - A(0, 1.42, -.02))).sum(1) < -.006; w = hide('4a3020', orn=lambda l: 0 * l[:, 0])(x); f = fabric(TICK, accent=lambda x_: ticking(t * 1.05, .020), accentc='4d6f96', dye=False, dirt=0, fade=0)(x); k = ins.astype(float); st = ss(.0030, .0018, np.abs((o * norm(q - A(0, 1.42, -.02))).sum(1) + .006)) * (np.sin(t * 700) > -.2); c = mixc(mixc(w[0], f[0], k), hexc(TICK), st * .9); return c, 0, w[2] * (1 - k) + f[2] * k, 0, 0
    add(Piece('hcollar', cpaint, csk, lambda p: (lambda r: r[0] - rr(r[1]))(cr(p)), (-.30, 1.18, -.25), (.30, 1.65, .27), .0066, 3400, None, lambda p: (lambda r: .0045 * np.sin(r[1] * 2 * np.pi * 34) ** 2)(cr(p)) + .002 * (noise(p, 22, 2, 3) - .5), density=1.3))
    for g in (1, -1):
        HC = curve([(g * .012, 1.236, .236), (g * .110, 1.300, .222), (g * .205, 1.400, .148), (g * .250, 1.500, .012), (g * .205, 1.590, -.075), (g * .180, 1.655, -.085)], 40); add(Piece(f'hame{g}', metal(base='6b4a2c', trimc=BRASS, orn=lambda l, HC=HC: (lambda t: np.maximum(ss(.86, .87, t), ss(.10, .09, t)))(near(l, HC)[1]), rough=.45), csk, lambda p, HC=HC: (lambda r: np.minimum(r[0] - .0125, np.linalg.norm(p - HC[-1], axis=1) - .0200) * .95)(near(p, HC)), np.minimum.reduce(HC) - .035, np.maximum.reduce(HC) + .035, .0050, 1300, None, density=1.2)); 
        for t in (.30, .55): o = HC[int(t * 39)]; n = norm(o - A(0, 1.42, -.02)); add(Piece(f'terret{g}{t}', metal(base=BRASS), csk, lambda p: np.hypot(np.hypot(p[:, 0], p[:, 1] - .024) - .017, p[:, 2]) - .0045, (-.03, -.01, -.01), (.03, .05, .01), .0030, 340, Frame(o, o + n, norm(np.cross(n, A(0, 1, 0)))), density=1.2))
    # --- straps with brasses: from the collar to the girth, and a broad girth ---
    st = lambda p: ts(p) - .012; stp = lambda name, pl, w, rng_, tr=1100: Piece(name, hide(HARN, orn=lambda l: ss(.0050, .0038, np.hypot(np.abs(pl(l)) - w + .007, (l[:, 1] / .026 - np.round(l[:, 1] / .026)) * .026)), ornc=BRASS), b.trunk_skin(), lambda p: smax(shell(st(p) - .002, .0055), np.maximum(np.abs(pl(p)) - w, rng_(p)), .004), (-.27, 1.0, -.21), (.27, 1.5, .24), .0062, tr, None, lambda p: .0014 * ss(.003, .001, np.abs(np.abs(pl(p)) - w + .012)), density=1.2)
    add(stp('girth', lambda p: p[:, 1] - 1.115, .026, lambda p: 0 * p[:, 0] - 1, 1600)); add(stp('breast', lambda p: p[:, 0], .020, lambda p: np.maximum(np.maximum(-p[:, 2], p[:, 1] - 1.27), 1.09 - p[:, 1])))
    for g in (1, -1): add(stp(f'side{g}', lambda p, g=g: (g * p[:, 0] - .095 - .30 * (p[:, 1] - 1.2)) * .95, .0145, lambda p: np.maximum(p[:, 1] - 1.42, 1.09 - p[:, 1]), 1200))
    t = np.linspace(.05, .30, 500); zf = lambda x, y: t[np.argmin(np.abs(st(np.column_stack([0 * t + x, 0 * t + y, t])) - .012))]
    add(brass('brass0', b.trunk_skin(), A(0, 1.186, zf(0, 1.186)), (0, -.12, 1), .040, 'ear')); add(brass('brass1', b.trunk_skin(), A(0, 1.112, zf(0, 1.112)), (0, .05, 1), .031, 'wheel'))
    for g in (1, -1): x, y = g * .108, 1.225; add(brass(f'brass2{g}', b.trunk_skin(), A(x, y, zf(x, y)), (g * .55, 0, 1), .028, 'moon' if g > 0 else 'heart'))
    # --- a blanket rolled up and strapped across the back ---
    bo = A(0, 1.300, -.205); rl = lambda p: smax(np.hypot((p[:, 1] - bo[1]) * 1.02, p[:, 2] - bo[2] - .35 * p[:, 0] ** 2) - .058, np.abs(p[:, 0]) - .205, .018); sp = lambda p: (lambda a, r: r - .009 * a / 6.283)(np.arctan2(p[:, 1] - bo[1], p[:, 2] - bo[2]) % (2 * np.pi), np.hypot(p[:, 1] - bo[1], p[:, 2] - bo[2]))
    add(Piece('blanket', fabric(TICK, accent=lambda x: np.maximum.reduce([ss(.012, .010, np.abs(np.abs(x['p'][:, 0]) - a)) for a in (.055, .090)] + [ss(.032, .030, np.abs(np.abs(x['p'][:, 0]) - .160))]), accentc=SMOCK, dye=False, dirt=0, fade=0), 'chest', rl, (-.23, 1.22, -.29), (.23, 1.38, -.10), .0066, 1700, None, lambda p: -.005 * ss(.0022, .0008, np.abs(((sp(p) / .010) - np.round(sp(p) / .010)) * .010)) * (np.abs(p[:, 0]) > .196) + .003 * (noise(p, 26, 2, 3) - .5) + weave(p[:, 0], np.arctan2(p[:, 1] - bo[1], p[:, 2] - bo[2]) * .058, .0048, .0006), density=1.15))
    for g in (1, -1): add(Piece(f'bstrap{g}', hide(HARN, orn=lambda l, g=g: ss(.012, .010, np.hypot(l[:, 0] - g * .118, l[:, 1] - bo[1] + .0)) * (l[:, 2] < bo[2]), ornc=BRASS), 'chest', lambda p, g=g: smax(shell(rl(p) - .005, .0045), np.abs(p[:, 0] - g * .118) - .013, .003), A(g * .118 - .03, 1.21, -.30), A(g * .118 + .03, 1.39, -.10), .0052, 420, density=1.2))
    # --- shoulders: blinkers, one leather cup over another ---
    for c, g in SIDE.items():
        o = J['pad' + c] + A(g * .014, .012, 0); f = Frame(o, o + A(g * .78, -.63, 0), (0, 0, 1)); Q = lambda p, g=g: out(p, g); az = lambda p, Q=Q: np.arctan2(Q(p)[:, 2], Q(p)[:, 0] + .03)
        for i in range(3):
            y0 = -.050 + .050 * i; ls = lambda p, Q=Q, i=i: ell(Q(p) - A(-.034 - .006 * i, .000 + .034 * i, 0), (.156 - .006 * i, .148, .158 - .006 * i)); lc = lambda p, Q=Q, az=az, y0=y0, i=i: np.maximum(np.maximum(Q(p)[:, 1] - y0 - .066 - .022 * np.cos(np.clip(az(p), -1.5, 1.5)) ** 2, y0 - (.09 if i == 0 else 0) - Q(p)[:, 1]), .008 - Q(p)[:, 0]); stu = lambda p, Q=Q, az=az, lc=lc: ss(.0062, .0048, np.hypot((az(p) * .15 / .030 - np.round(az(p) * .15 / .030)) * .030, lc(p) + .0165)) * (lc(p) < -.004)
            add(Piece(f'pad{i}{c}', hide(TAN if i != 1 else '7a4c26', dark='2a180d', orn=lambda l, stu=stu, lc=lc: np.maximum(stu(l), 0), ornc=BRASS), 'pad' + c if i < 2 else (lambda p, c=c: (['pad' + c, 'arm' + c], np.full((len(p), 2), .5))), lambda p, ls=ls, lc=lc: np.minimum(smax(shell(ls(p), .0065), lc(p), .005), roll(ls(p), lc(p), .0082)), (-.2, -.17, -.2), (.2, .24, .2), .0062, 1700, f, lambda p, stu=stu, lc=lc: .003 * stu(p) - .0014 * ss(.0022, .001, np.abs(lc(p) + .028)) + .002 * (noise(p, 30, 2, 4) - .5), density=1.2))
        add(brass(f'pbrass{c}', 'pad' + c, o + A(g * .108, .080, .062), (g * .62, .55, .56), .036, 'wheel'))
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .070, .058, fabric(SMOCK, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.5, .078, 0), lambda u, v: .006 * np.sin(v * 70 + np.sin(u * 30) * .8) + weave(u, v, .0045, .0005), 1200)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .058, .040, fabric(TICK, accent=lambda x: ticking(x['l'][:, 0] * 1., .018) * 0 + ticking(np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .055, .018), accentc='4d6f96', dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .060, 0), lambda u, v: .004 * np.sin(v * 95 + np.sin(u * 40) * .8), 600))
        fe = limbf(b, 'fore' + c, 'hand' + c); add(Piece('rolled' + c, fabric(SMOCK, dirt=0, fade=0), 'fore' + c, lambda p: smin(torus(p - A(0, .030, 0), .055, .017), torus(p - A(0, .056, 0), .054, .014), .008), (-.09, -.01, -.09), (.09, .09, .09), .0056, 700, fe, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + p[:, 1] * 120), density=1.15))
    nk = lambda p: (lambda a: np.hypot(np.hypot(p[:, 0] / 1.05, p[:, 2] + .014) - .088 - .012 * np.cos(a), p[:, 1] - 1.532 + .03 * np.maximum(np.cos(a), 0)) - .026 - .005 * np.sin(a * 7 + p[:, 1] * 70))(np.arctan2(p[:, 0], p[:, 2])) * .85
    add(Piece('kerchief', fabric('c8502c', accent=lambda x: ss(.0052, .004, np.hypot((lambda a: a - np.round(a))(np.arctan2(x['p'][:, 0], x['p'][:, 2]) * .1 / .022) * .022, (lambda a: a - np.round(a))(x['p'][:, 1] / .020) * .020)), accentc=TICK, dye=False, dirt=0, fade=0), lambda p: (['neck', 'chest'], np.stack([ss(1.51, 1.60, p[:, 1]) * .5, 1 - ss(1.51, 1.60, p[:, 1]) * .5], 1)), nk, (-.16, 1.45, -.16), (.16, 1.60, .17), .0060, 1300, None, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 15 + p[:, 1] * 120), density=1.2))
    return P


def carter_helm(b):
    """a feed sack with its corners still on, held by a bridle"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.716, -.012); s_ = lambda p: np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]])
    hs = lambda p: smin(smin(smin(ell(p - H, (.112, .134, .140)), ell(p - A(0, 1.60, -.030), (.106, .095, .110)), .06), seg(s_(p), A(.050, 1.825, -.055), A(.096, 1.915, -.092), .034, .010), .045), ell(p - A(0, 1.815, -.075), (.075, .036, .060)), .05)
    op = lambda p: (np.hypot(p[:, 0] / .076, (p[:, 1] - 1.676) / .100) - 1) * .07; cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .012), 1.545 - p[:, 1])
    fold = lambda p: .005 * np.sin(np.arctan2(p[:, 1] - 1.62, -p[:, 2] + .06) * 9 + np.abs(p[:, 0]) * 24) * ss(.05, -.04, p[:, 2]) + .006 * (noise(p, 14, 2, 3) - .5)
    stripes = lambda p: np.maximum(ss(.0105, .009, np.abs(np.abs(p[:, 0]) - .022)), ss(.0035, .0025, np.abs(np.abs(p[:, 0]) - .042))) * ss(1.70, 1.72, p[:, 1] + .3 * (p[:, 2] < 0)); patch = lambda p: rbox(np.column_stack([p[:, 2] + .040 - .1 * (p[:, 1] - 1.73), p[:, 1] - 1.735, 0 * p[:, 0]]), (.030, .034, 9), .004) + 9 * (p[:, 0] < 0); stc = lambda p: ss(.0024, .0014, np.abs(patch(p) + .0055)) * (np.sin((p[:, 1] + p[:, 2]) * 520) > -.2); seam = lambda p: ss(.0022, .0012, np.abs(op(p) - .016)) * (np.sin(np.arctan2(p[:, 0], p[:, 1] - 1.676) * 46) > -.2) * (p[:, 2] > 0)
    def paint(x): p = x['p']; c = fabric(SACK, accent=lambda x_: stripes(p) * (patch(p) > 0), accentc=SMOCK, dye=False, dirt=0, fade=0, rough=.95)(x); k = ss(.001, -.001, patch(p)); d = stripes(p) * (patch(p) > 0); col = mixc(c[0], hexc(TAN) * (.7 + .5 * noise(p, 30, 2, 1))[:, None], k); col = mixc(col, hexc('5a4024'), np.maximum(stc(p), seam(p)) * .85); return col, 0, c[2], 0, d * (1 - k)
    add(Piece('sack', paint, 'head', lambda p: np.minimum(smax(shell(hs(p), .0060), cut(p), .005), roll(hs(p), cut(p), .0095)), (-.16, 1.51, -.21), (.16, 1.95, .17), .0054, 4600, None, lambda p: fold(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0062, .0009) + .0020 * ss(.001, -.001, patch(p)), density=1.35, cull=False))
    ruff = lambda p: (lambda a: np.hypot(np.hypot(p[:, 0] / 1.08, p[:, 2] + .012) - .104, (p[:, 1] - 1.562) * .8) - .024 - .006 * np.sin(a * 8 + p[:, 1] * 60))(np.arctan2(p[:, 0], p[:, 2])) * .8; add(Piece('ruff', fabric(SACK, accent=lambda x: ss(.006, .005, np.abs(x['p'][:, 1] - 1.566)), accentc=SMOCK, dye=False, dirt=0, fade=0), 'head', ruff, (-.17, 1.51, -.18), (.17, 1.61, .16), .0062, 1300, None, lambda p: .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 17) + weave(p[:, 0] + p[:, 2], p[:, 1], .0062, .0008)))
    # the bridle: browband, cheek straps, rosettes
    yb = lambda p: 1.768 - .020 * ss(.02, .13, p[:, 2]); add(Piece('browband', hide(HARN, orn=lambda l: ss(.0052, .004, np.hypot((np.arctan2(l[:, 0], l[:, 2]) * .12 / .024 - np.round(np.arctan2(l[:, 0], l[:, 2]) * .12 / .024)) * .024, l[:, 1] - yb(l))), ornc=BRASS), 'head', lambda p: smax(shell(hs(p) - .006, .0050), np.abs(p[:, 1] - yb(p)) - .0145, .003), (-.16, 1.70, -.20), (.16, 1.82, .18), .0048, 2000, None, lambda p: .0012 * ss(.003, .001, np.abs(np.abs(p[:, 1] - yb(p)) - .010)), density=1.5))
    ck = lambda p: p[:, 2] - .042 + .25 * (p[:, 1] - 1.70); add(Piece('cheeks', hide(HARN), 'head', lambda p: smax(shell(hs(p) - .006, .0048), np.maximum(np.abs(ck(p)) - .0105, np.maximum(p[:, 1] - 1.76, 1.565 - p[:, 1])), .003), (-.17, 1.55, -.02), (.17, 1.78, .13), .0048, 900, density=1.3))
    for g in (1, -1): add(brass(f'rosette{g}', 'head', A(g * .122, 1.764, .032), (g, .12, .25), .028, 'wheel', tris=560)); add(brass(f'bit{g}', 'head', A(g * .116, 1.640, .052), (g, 0, .35), .019, 'none', tris=360))
    z = .150; add(brass('forehead', 'head', A(0, 1.752, z), (0, .12, 1), .026, 'ear', tris=700)); return swelled(P)


def carter_hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); gx = fh.to(G[None])[0]; k = 1.34; gl = hide(TAN, dark='2a180d')
        def paint(x, gx=gx, g=g): l = (x['l'] - gx) / k; s = np.minimum.reduce([np.abs(l[:, 2] - z) for z in (.022, 0, -.022)]); st = ss(.0016, .0009, s) * (l[:, 1] < .012) * (l[:, 1] > -.075) * (-g * l[:, 0] > .02) * (np.sin(l[:, 1] * 900) > -.3); a = gl(x); pm = ss(.004, -.004, -g * l[:, 0]); c_ = mixc(a[0], hexc('5a3a20') * (.8 + .4 * noise(x['p'], 30, 2, 3))[:, None], pm * .8); return mixc(c_, hexc(TICK), st), 0, a[2], 0, 0
        add(hand('hand' + c, b, c, paint, k, tris=2200)); cs = lambda p: rcone(p + A(0, .150, 0), .092, .054, .145); N = 5; edge = lambda p: -.138 - .014 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 2) - p[:, 1]; cc = lambda p: np.maximum(edge(p), p[:, 1] + .004)
        stu = lambda p: ss(.0060, .0046, np.hypot((np.arctan2(p[:, 0], p[:, 2]) * .085 / .030 - np.round(np.arctan2(p[:, 0], p[:, 2]) * .085 / .030)) * .030, edge(p) + .020)); lac = lambda p: ss(.0026, .0014, np.abs(np.abs(np.sin(p[:, 1] * 105)) * .018 - np.abs(p[:, 2]))) * (g * p[:, 0] > 0) * (p[:, 1] < -.03) * (p[:, 1] > -.115)
        add(Piece('cuff' + c, hide('7a4c26', dark='2a180d', orn=stu, ornc=BRASS), 'hand' + c, lambda p: np.minimum(smax(shell(cs(p), .0055), cc(p), .004), roll(cs(p), edge(p), .0082)), (-.13, -.18, -.13), (.13, .02, .13), .0052, 1900, fh, lambda p: .003 * stu(p) + .003 * lac(p) - .0014 * ss(.0022, .001, np.abs(edge(p) + .034)), density=1.3, cull=False))
        add(Piece('wrist' + c, hide(HARN, orn=lambda l, g=g: ss(.014, .0125, np.hypot(l[:, 2], l[:, 1] + .034)) * (-g * l[:, 0] > 0) * ss(.0085, .010, np.hypot(l[:, 2], l[:, 1] + .034)), ornc=BRASS), 'hand' + c, lambda p: smax(shell(cs(p) - .005, .0052), np.abs(p[:, 1] + .034) - .0125, .003), (-.1, -.06, -.1), (.1, 0, .1), .0046, 560, fh, density=1.2))
        o = gx + A(-g * .044, -.022, 0) * k; add(brass('stud' + c, 'hand' + c, fh.back(o[None])[0], (np.array([-g, 0, 0.]) @ fh.R), .021, 'wheel', up=d, tris=420))
    return P


def carter_legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.55
    bel = lambda p: (np.hypot(p[:, 0] / .204, (p[:, 2] - .004) / .170) - 1) * .186; add(Piece('belt', hide('5a3a20', dark='21130a', orn=lambda l: 0 * l[:, 0]), b.trunk_skin(), lambda p: smax(shell(bel(p) + .02 * ss(1.02, 1.09, p[:, 1]), .0085), np.abs(p[:, 1] - 1.015) - .040, .005), (-.25, .95, -.22), (.25, 1.08, .22), .0062, 1500, None, lambda p: -.0016 * ss(.0024, .001, np.abs(np.abs(p[:, 1] - 1.015) - .030)) + .0016 * (noise(p, 30, 2, 2) - .5), density=1.15))
    o = A(0, 1.015, .186); f = Frame(o, o + A(0, 1, 0), (0, 0, 1)); add(Piece('buckle', metal(base=BRASS, trimc='f6d584', wear=1.3), 'pelvis', lambda p: np.minimum(smax(rbox(p, (.050, .046, .006), .010), -rbox(p, (.034, .030, .02), .008), .004), rbox(p - A(-.006, 0, .006), (.044, .006, .005), .003)), (-.065, -.06, -.02), (.065, .06, .025), .0036, 800, f, density=1.6))
    # rope on the left, a hoof pick on the right
    ro = A(.205, .905, .010); fr = Frame(ro, ro + A(.06, 1, 0), (1, -.05, .15)); tk = lambda u0: (lambda p: b.sk_skirt(np.column_stack([np.full(len(p), u0), np.clip((.965 - p[:, 1]) / .62, 0, 1)])))
    def coil(p): h = np.hypot(p[:, 0], p[:, 1] * .82); D = np.full(len(p), 9.); 
    def coilf(p):
        h = np.hypot(p[:, 0], p[:, 1] * .82); D = np.full(len(p), 9.)
        for r, z in ((.052, .004), (.066, .000), (.080, .004), (.059, .018), (.073, .018)): D = np.minimum(D, np.hypot(h - r, p[:, 2] - z) - .0088)
        return np.minimum(D, np.maximum(np.hypot(p[:, 0], (p[:, 2] - .008) * .9) - .026, np.abs(p[:, 1] - .070) - .020)) * .9
    add(Piece('rope', hide('c39c5c', dark='4a3216'), tk(.25), coilf, (-.10, -.12, -.02), (.10, .12, .04), .0046, 2400, fr, lambda p: .0022 * np.sin((np.arctan2(p[:, 0], p[:, 1]) * .07 / .0075 + (np.hypot(p[:, 0], p[:, 1] * .82) + p[:, 2]) / .010) * np.pi) * (np.abs(p[:, 0]) > .028) + .002 * np.sin(p[:, 0] * 500) * (np.abs(p[:, 0]) <= .028), density=1.3))
    u = panel('breech', b, fabric('6b5236', dye=False, dirt=.3), 0, 1, 0, .50, folds=9, amp=.012, res=(97, 12), thick=.008, relief=lambda q, p: weave(q[:, 0] * circ, q[:, 1] * .3, .0045, .0005), density=.8); u.closed = True; add(u)
    # tails of the smock: gathered, slit at the sides, a pale hem
    for i, (u0, u1, v1) in enumerate(((.075, .245, .78), (.755, .925, .78), (.275, .49, .92), (.51, .725, .92))):
        w = (u1 - u0) * circ * 1.1; H = .62 * v1; th = lambda x, H=H: np.maximum(line((1 - x['uv'][:, 1]) * H - .020, .0016), line((1 - x['uv'][:, 1]) * H - .040, .0016)) * (np.sin(x['uv'][:, 0] * 260) > -.3); ac = lambda x, H=H: np.maximum(ss(.0085, .007, np.abs((1 - x['uv'][:, 1]) * H - .0085)), ss(.007, .0055, np.abs((1 - x['uv'][:, 1]) * H - .060)))
        add(panel(f'tail{i}', b, fabric(SMOCK, accent=ac, accentc=TICK, thread=th, threadc=TICK, dirt=.35), u0, u1, 0, v1, hem=lambda u: .05 * np.abs(2 * u - 1) ** 2, lift=.022, folds=3.5, amp=.012, res=(41, 22), thick=.009, relief=lambda q, p, w=w: weave(q[:, 0] * w, q[:, 1] * .5, .0045, .0005) + .004 * np.sin(q[:, 0] * 95) * ss(.35, .0, q[:, 1]), density=1.1))
    # leather apron in front, with a strap of brasses down the middle
    W, H = .30, .56; ed = lambda q: np.minimum(np.minimum(q[:, 0], 1 - q[:, 0]) * W, (1 - q[:, 1]) * H); crn = lambda u: .10 * np.abs(2 * u - 1) ** 3
    add(panel('apron', b, hide_uv('8a5a2e', lambda q: ss(.0022, .0012, np.abs(ed(q) - .012)) * (np.sin((q[:, 0] * W + q[:, 1] * H) * 420) > -.2)), -.088, .088, -.01, .90, hem=crn, lift=.036, folds=1.5, amp=.006, res=(23, 24), thick=.010, relief=lambda q, p: .003 * (noise(np.stack([q[:, 0] * 7, q[:, 1] * 12, 0 * q[:, 0]], 1), 1, 3) - .5) - .0016 * ss(.0022, .0012, np.abs(ed(q) - .012)), density=1.15, taper=-.12))
    add(panel('martin', b, hide_uv(HARN, lambda q: 0 * q[:, 0]), -.0125, .0125, -.02, .80, lift=.048, res=(5, 22), thick=.009, density=1.2))
    for i, (v, kd, r) in enumerate(((.24, 'moon', .029), (.45, 'wheel', .031), (.68, 'heart', .034))): q = skirt_sheet(np.array([0.]), np.array([v]))[0] + A(0, 0, .056); add(brass(f'mb{i}', lambda p, v=v: b.sk_skirt(np.column_stack([np.full(len(p), .0), np.full(len(p), v)])), q, (0, .14, 1), r, kd))
    for c, g in SIDE.items():
        add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .108, .074, fabric('6b5236', accent=lambda x: ss(.0022, .0012, np.abs(np.abs(x['l'][:, 0]) - .098)) * 0, dye=False), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.32, .114, .004), lambda u, v: .005 * np.sin(v * 46 + np.sin(u * 25)) + .004 * (noise(np.column_stack([u * 20, v * 9, 0 * u]), 1, 3) - .5), 1100)); ft = limbf(b, 'thigh' + c, 'shin' + c)
        add(Piece('kpatch' + c, hide(TAN, orn=None), 'thigh' + c, lambda p: smax(shell(rcone(p, .108, .074, ft.L) - .006, .0055), np.maximum(np.hypot(p[:, 0] / .062, (p[:, 1] - .345) / .062) - 1, -p[:, 2] * 9) * .06, .004), (-.12, .25, .0), (.12, .44, .14), .0058, 500, ft, lambda p: -.0016 * ss(.0022, .001, np.abs(np.hypot(p[:, 0], p[:, 1] - .345) - .052)), density=1.1))
    return P


def hide_uv(base, stitch):
    h = hide(base, dark='241509')
    def f(x): c = h(dict(x, l=x['p'])); k = stitch(x['uv']); return mixc(c[0], hexc(TICK) * .85, k), 0, c[2], 0, 0
    return f


def carter_boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .05, 0), .073, .060, .35), ell(p - A(0, .13, -.020), (.071, .11, .073)), .03); az = lambda p, g=g: np.arctan2(-g * p[:, 0], p[:, 2])
        # canvas gaiters, buttoned down the outside
        bt = lambda p, az=az: ss(.0068, .0055, np.hypot((az(p) - 1.25) * .065, (p[:, 1] / .038 - np.round(p[:, 1] / .038)) * .038)) * (p[:, 1] > .08) * (p[:, 1] < .36); sm = lambda p, az=az: ss(.0022, .0012, np.abs((az(p) - 1.05) * .065))
        add(Piece('gaiter' + c, (lambda F, bt=bt, sm=sm: (lambda x: (lambda c_, k: (mixc(mixc(c_[0], hexc('6a5030'), sm(x['l']) * .8), hexc(BRASS), k), k * .9, c_[2] * (1 - k) + .3 * k, 0, 0))(F(x), bt(x['l']))))(fabric(SACK, dye=False, dirt=.7)), b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .055 - p[:, 1], .006), (-.11, .03, -.12), (.11, .45, .11), .0062, 1300, fk, lambda p, bt=bt: .0035 * np.sin(p[:, 1] * 60 + np.sin(p[:, 0] * 45)) * ss(.24, .34, p[:, 1]) + .003 * bt(p) + weave(np.arctan2(p[:, 0], p[:, 2]) * .065, p[:, 1], .005, .0006), density=1.1))
        for y, w in ((.085, .015), (.30, .012)): add(Piece(f'gstrap{y}{c}', hide(HARN, orn=lambda l, y=y, az=az: ss(.012, .0105, np.hypot((az(l) - .3) * .07, l[:, 1] - y)) * ss(.006, .0075, np.hypot((az(l) - .3) * .07, l[:, 1] - y)), ornc=BRASS), 'shin' + c, lambda p, y=y, w=w: smax(shell(lg(p) - .005, .0055), np.abs(p[:, 1] - y) - w, .003), (-.12, y - .04, -.13), (.12, y + .04, .12), .0056, 560, fk, density=1.15))
        # long hair over the hoof, like a shire horse's
        ff = lambda p: smin(torus(p - A(0, .335, .000), .058, .024), torus(p - A(0, .362, .002), .066, .022), .02); hp = fur('d9c9a4', 'fbf1d8', '6a5438'); add(Piece('feather' + c, hp, lambda p, c=c: (['shin' + c, 'foot' + c], np.stack([.5 + 0 * p[:, 0], .5 + 0 * p[:, 0]], 1)), ff, (-.12, .27, -.12), (.12, .41, .12), .0066, 1000, fk, lambda p: fur_relief(p, 44, .008), edge=.01)); add(tufts('featht' + c, b, lambda p, c=c: (['shin' + c, 'foot' + c], np.stack([.45 + 0 * p[:, 0], .55 + 0 * p[:, 0]], 1)), ff, A(-.12, .28, -.12), A(.12, .40, .12), 340, (.045, .080), (.0050, .0085), A(0, 1., 0), lambda x: (mixc(hexc('b59f74'), hexc('fff6de'), np.clip(.2 + .8 * x['uv'][:, 0] * .6 + .4 * x['uv'][:, 1], 0, 1)), 0, .85, 0, 0), 21 if c == 'L' else 22, fk))
        k = 1.22; nail = lambda l, k=k: ss(.0052, .0042, np.hypot(((l[:, 2] / k + .04) / .024 - np.round((l[:, 2] / k + .04) / .024)) * .024, l[:, 1] / k - .012)); add(boot('boot' + c, b, c, hide('5a3a20', dark='21130a', orn=nail, ornc='9aa0a8'), k, False, tris=1500))
        a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); add(Piece('iron' + c, metal(base='8b8f98', wear=1.4), 'toe' + c, lambda p, k=k: smax((smin(ell(p / k - A(0, .034, .128), (.055, .046, .082)), ell(p / k - A(0, .024, .200), (.028, .021, .030)), .04)) * k, np.maximum(np.maximum(.178 * k - p[:, 2] - .3 * np.abs(p[:, 0]), p[:, 1] - .050), .004 - p[:, 1]), .003), (-.09, -.005, .1), (.09, .12, .33), .005, 420, fr, density=1.1))
    return P


# =====================================================================================  gleaner
def gleaner_chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b, .002, .98, .97)
    hs_ = lambda x: (lambda u, v: np.maximum(line(np.abs(u) - .012, .0016), ss(.0044, .003, np.abs(np.abs(u) - .030 - .006 * np.sign(np.sin(v * 240)))) * 0) * (v > 1.20))(x['p'][:, 0], x['p'][:, 1]) * (x['p'][:, 2] > 0)
    add(Piece('shift', fabric(LINEN, dye=False, dirt=0, fade=0), b.trunk_skin(), ts, (-.26, .84, -.2), (.26, 1.56, .2), .0085, 1500, None, lambda p: .0040 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 24 + np.sin(p[:, 1] * 14)) + weave(*cylc(p, R=.16), .0044, .0005)))
    # a poppy-red bodice, laced, embroidered with ears
    bs = lambda p: ts(p) - .008; bc = lambda p: np.maximum.reduce([1.035 - p[:, 1] - .04 * np.cos(p[:, 0] * 14) * (p[:, 2] > 0), p[:, 1] - 1.395 + .55 * np.maximum(.09 - np.abs(p[:, 0]), 0) * (p[:, 2] > 0), np.where(p[:, 2] > 0, .012 + .10 * np.maximum(p[:, 1] - 1.1, 0) - np.abs(p[:, 0]), -1), .078 - np.hypot(np.abs(p[:, 0]) - .235, p[:, 1] - 1.430)])
    be = lambda x: (lambda p: np.maximum.reduce([line(bc(p) + .009, .0052), ear(np.abs(p[:, 0]) - .070 - .10 * (p[:, 1] - 1.1), p[:, 1] - 1.125, .20) * (p[:, 2] > 0) * (bc(p) < -.014)]))(x['p'])
    add(Piece('bodice', fabric(POPPY, thread=be, threadc='e8c060', dirt=0, fade=.04), b.trunk_skin(), lambda p: np.minimum(smax(shell(bs(p), .0050), bc(p), .004), roll(bs(p), bc(p), .0062)), (-.27, .98, -.21), (.27, 1.5, .21), .0062, 2600, None, lambda p: weave(*cylc(p, R=.16), .0042, .0004) + .0018 * be(dict(p=p)) + .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 16) * (p[:, 2] < 0), density=1.3))
    lace = lambda p: np.minimum.reduce([np.minimum(seg(p, A(-.030, y, .150), A(.030, y + .030, .150), .0036), seg(p, A(.030, y, .150), A(-.030, y + .030, .150), .0036)) for y in (1.09, 1.13, 1.17, 1.21, 1.25)]); add(Piece('lace', hide('e8c060', dark='7a5420'), b.trunk_skin(), lambda p: lace(p - np.stack([0 * p[:, 0], 0 * p[:, 0], .010 + .018 * ss(1.1, 1.28, p[:, 1])], 1)), (-.05, 1.07, .10), (.05, 1.30, .22), .0040, 900))
    # --- the mantle: three tiers of straw, each bound along its top with a plait ---
    sk = shoulders(); tiers = [(.150, .345, 1.470, 1.250, .078), (.125, .285, 1.512, 1.372, .092), (.098, .215, 1.552, 1.462, .108)]; X0, OZ = 1.13, -.012
    for i, (r0, r1, y0, y1, sd) in enumerate(tiers):
        prof = lambda v, r0=r0, r1=r1, y0=y0, y1=y1: (r0 + (r1 - r0) * np.sin(np.clip(v, 0, 1.2) * np.pi / 2 * .88) ** 1.05, y0 - (y0 - y1) * (1 - np.cos(np.clip(v, 0, 1.2) * np.pi / 2)) - .012 * v); Hh = np.hypot(r1 - r0, y0 - y1); C_ = (r0 * .4 + r1 * .6) * 6.6; hem = lambda u, i=i: .10 + .10 * noise(np.stack([u * 60 + i * 7, 0 * u, 0 * u], 1), 1, 2) - .05
        tie = lambda x, i=i: ss(.020, .017, np.abs(x['uv'][:, 1] - .40)) * (i < 2)
        add(hoop(f'straw{i}', strawp(lambda x, C_=C_: (x['uv'][:, 0] * C_, x['uv'][:, 1]), tie=tie, tiec=POPPY, a=['9a6a26', 'a9762b', 'b8842f'][i]), sk, prof, 161, 16, ex=X0, o=(0, OZ), thick=.011, relief=lambda q, p, C_=C_, i=i: .0048 * stalks(q[:, 0] * C_)[0] - .0030 * ss(.03, .012, np.abs(q[:, 1] - .40)) * (i < 2) + .004 * noise(np.stack([q[:, 0] * 30, 0 * q[:, 0], 0 * q[:, 0]], 1), 1, 2), hem=hem, folds=7 - i, amp=.004, density=1.35, side=sd))
        rng = np.random.default_rng(10 + i); K = (430, 330, 220)[i]; u = rng.random(K); v = rng.uniform(.66, .90, K); fn = lambda u, v, prof=prof, sd=sd: (lambda r, y, th: np.stack([np.sin(th) * r * X0, y + sd * np.sin(th) ** 2 * np.sin(np.clip(v, 0, 1) * 2.2), OZ + np.cos(th) * r], 1))(*prof(v), u * 2 * np.pi); p0 = fn(u, v); dv = norm(fn(u, v + .06) - p0); rad = norm(np.column_stack([np.sin(u * 2 * np.pi), .55 + 0 * u, np.cos(u * 2 * np.pi)])); add(fringe(f'loose{i}', b, sk, p0 + rad * .005, dv + rad * .10, rad, (.050, .095), (.0036, .0060), .8, 20 + i))
        # the plait
        r_, y_ = prof(np.array([.06])); rp, yp = r_[0] + .004, y_[0] + .006; add(hoop(f'plait{i}', strawp(lambda x, rp=rp: (x['uv'][:, 0] * rp * 6.6 + x['uv'][:, 1] * .03, x['uv'][:, 1]), a='b8842f', b='ffe9a6'), sk, lambda v, rp=rp, yp=yp: (rp + .012 * np.sin(np.clip(v, 0, 1) * np.pi) + .010 * v, yp - .034 * (v - .5)), 129, 9, ex=X0, o=(0, OZ), thick=.012, relief=lambda q, p, rp=rp: .0085 * plait(q[:, 0] * rp * 6.6, (q[:, 1] - .5) * .036, .017, .046), density=1.7, side=sd * .1))
    for i, (x, y, z, n, r) in enumerate(((.115, 1.455, .165, (.35, .55, 1), .034), (.158, 1.425, .165, (.5, .5, .9), .025), (.080, 1.418, .195, (.2, .5, 1), .024))): add(poppy(f'poppy{i}', sk, A(x, y, z), n, r))
    # --- the shawl: a point of linen down the back ---
    pt = lambda u: .62 * np.abs(2 * u - 1) ** 1.15; W, H = .80, .86
    def sth(x): q = x['uv']; X = (q[:, 0] - .5) * W; d = (1 - q[:, 1]) * H * (1 - pt(q[:, 0])); return np.maximum.reduce([line(d - .010, .0060), line(d - .030, .0016), ear(np.abs(X) * .82 - d * .3 - .030, d - .040, .10) * (np.abs(X) < .2), beads(X, d - .021, .022, .005)])
    add(panel('shawl', b, fabric(POPPY, thread=sth, threadc='e8c060', dirt=.15), .04, .96, -.02, .86, 'cloak', hem=pt, lift=.002, folds=3, amp=.020, res=(73, 34), thick=.007, relief=lambda q, p: weave(q[:, 0] * W, q[:, 1] * H, .0044, .0005) + .0016 * sth(dict(uv=q)) + .006 * (noise(np.stack([q[:, 0] * 9, q[:, 1] * 1.4, 0 * q[:, 0]], 1), 1, 3) - .5), density=1.05))
    # --- arms: wide linen sleeves, tied at elbow and wrist with straw rope ---
    for c, g in SIDE.items():
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .068, .058, fabric(LINEN, dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.62, .086, 0), lambda u, v: .006 * np.sin(u * 95 + np.sin(v * 18)) + weave(u, v, .0044, .0005), 1200)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .056, .042, fabric(LINEN, dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.42, .076, 0), lambda u, v: .006 * np.sin(u * 110 + np.sin(v * 22)) + weave(u, v, .0044, .0005), 900))
        ab = limbf(b, 'arm' + c, 'fore' + c); add(Piece('eband' + c, strawp(lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .07 + x['l'][:, 1], x['l'][:, 1]), a='b8842f', b='ffe9a6'), 'arm' + c, lambda p, L=ab.L: smax(shell(np.hypot(p[:, 0], p[:, 2]) - .069, .009), np.abs(p[:, 1] - L * .93) - .015, .006), (-.1, ab.L * .93 - .04, -.1), (.1, ab.L * .93 + .04, .1), .0050, 700, ab, lambda p, L=ab.L: .006 * plait(np.arctan2(p[:, 0], p[:, 2]) * .069, p[:, 1] - L * .93, .015, .038), density=1.3)); add(Piece('ribbon' + c, fabric(POPPY, dirt=0, fade=0), 'arm' + c, lambda p: np.minimum(smax(shell(rcone(p, .073, .080, .3) - .004, .0045), np.abs(p[:, 1] - .150) - .011, .003), np.minimum(ell(p - A(-g * .086, .168, .010), (.007, .026, .013)), ell(p - A(-g * .086, .134, -.006), (.007, .024, .012)))), (-.12, .09, -.1), (.12, .21, .1), .0050, 620, ab, density=1.2))
    add(hoop('neck', fabric(LINEN, dye=False, dirt=0, fade=0), 'chest', lambda v: (.068 + .020 * (1 - v), 1.49 + .058 * v), 49, 8, o=(0, -.022), thick=.008, relief=lambda q, p: .003 * np.sin(q[:, 0] * 200), density=.9))
    return P


def gleaner_helm(b):
    """a linen headcloth held by a plait of straw, poppies tucked behind one ear"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.722, -.012)
    hs = lambda p: smin(smin(ell(p - H, (.110, .132, .138)), ell(p - A(0, 1.745, -.115), (.066, .060, .050)), .05), ell(p - A(0, 1.63, -.055), (.100, .080, .090)), .06); op = lambda p: (np.hypot(p[:, 0] / .083, (p[:, 1] - 1.660) / .108) - 1) * .08; bot = lambda p: 1.565 + .040 * ss(-.04, .06, p[:, 2]) - p[:, 1]; cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .008), bot(p))
    fold = lambda p: .0055 * np.sin(np.arctan2(p[:, 1] - 1.70, -p[:, 2] - .02) * 8 + np.abs(p[:, 0]) * 38) * ss(.07, -.02, p[:, 2]) + .003 * (noise(p, 16, 2, 3) - .5); th = lambda x: np.maximum(line(op(x['p']) - .011, .0050), line(op(x['p']) - .022, .0014)) * (x['p'][:, 2] > .0)
    add(Piece('cloth', fabric(POPPY, thread=th, threadc='e8c060', dirt=0, fade=0), 'head', lambda p: np.minimum(smax(shell(hs(p), .0060), cut(p), .005), roll(hs(p), cut(p), .0080)), (-.16, 1.53, -.21), (.16, 1.89, .17), .0054, 3800, None, lambda p: fold(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0044, .0005) + .0014 * th(dict(p=p)), density=1.35, cull=False))
    # knot and two tails behind: these swing
    kn = A(0, 1.650, -.165); add(Piece('knot', fabric(POPPY, dirt=0, fade=0), lambda p: (['head', 'tail0'], np.full((len(p), 2), .5)), lambda p: smin(ell(p - kn, (.036, .026, .024)), smin(ell(p - kn - A(.036, .010, 0), (.026, .019, .014)), ell(p - kn - A(-.036, .010, 0), (.026, .019, .014)), .01), .012), kn - .08, kn + .08, .0044, 700, None, lambda p: .003 * np.sin(p[:, 0] * 260 + p[:, 1] * 90), density=1.3)); ts_ = b.tail_skin()
    for i, (g, L, w) in enumerate(((1, .31, .046), (-1, .25, .042))):
        def fn(u, v, g=g, L=L, w=w): x = (u - .5) * w * (1 + .7 * v); return np.stack([g * (.016 + .034 * v) + x * .92, 1.642 - L * v - .02 * np.abs(2 * u - 1) * v * 0, -.176 - .052 * np.sin(np.minimum(v * 1.8, 1) * np.pi / 2) - .010 * v + .010 * np.sin(u * 6.28 + v * 5)], 1)
        tq = lambda x, L=L, w=w: (lambda q: np.maximum(line((1 - q[:, 1]) * L - .012, .0045), line((1 - q[:, 1]) * L - .028, .0014)))(x['uv']); add(Piece(f'ktail{i}', fabric(POPPY, thread=tq, threadc='e8c060', dirt=0, fade=0), lambda q, fn=fn: ts_(fn(q[:, 0], q[:, 1])), sheet=fn, res=(9, 20), thick=.006, relief=lambda q, p: weave(q[:, 0] * .05, q[:, 1] * .3, .0044, .0004), density=1.4))
    # the plait round the brow, with a corn knot at each temple
    yb = lambda p: 1.782 - .012 * ss(.02, .13, p[:, 2]) - .030 * ss(-.02, -.14, p[:, 2]); u_ = lambda p: np.arctan2(p[:, 0], p[:, 2]) * .128
    add(Piece('wreath', strawp(lambda x: (u_(x['p']) + x['p'][:, 1], x['p'][:, 1]), a='b8842f', b='ffe9a6'), 'head', lambda p: np.hypot((hs(p) - .012), (p[:, 1] - yb(p)) * .72) - .0125, (-.17, 1.70, -.21), (.17, 1.84, .18), .0046, 3600, None, lambda p: .0080 * plait(u_(p), p[:, 1] - yb(p), .018, .044) - .004, density=1.7))
    rng = np.random.default_rng(3); K = 90; a = rng.uniform(-np.pi, np.pi, K); R = np.column_stack([np.sin(a) * .128, 1.785 + 0 * a, -.012 + np.cos(a) * .152]); d = np.column_stack([np.cos(a) * rng.choice([1, -1], K), rng.uniform(.1, .7, K), -np.sin(a) * rng.choice([1, -1], K)]); add(fringe('wisps', b, 'head', R, d, np.column_stack([np.sin(a), .3 + 0 * a, np.cos(a)]), (.025, .050), (.0026, .0040), .3, 6))
    for g in (-1,):
        for j in range(3): o0 = A(g * .128, 1.770, .030 - .012 * j); f = Frame(o0, o0 + A(g * (.35 + .1 * j), -1, .1 - .25 * j), (g, .2, 0)); add(Piece(f'dolly{g}{j}', strawp(a='b8842f', b='ffe9a6'), 'head', lambda p: np.minimum(seg(p, A(0, 0, 0), A(0, .055, 0), .0045, .0040), ell(p - A(0, .080, 0), (.0115, .032, .0115))), (-.02, -.01, -.02), (.02, .12, .02), .0036, 420, f, lambda p: .0018 * np.sin(p[:, 1] * 420 + np.arctan2(p[:, 0], p[:, 2]) * 3) * (p[:, 1] > .045), density=1.4))
    for i, (x, y, z, n, r) in enumerate(((.122, 1.792, .058, (.8, .35, .5), .033), (.136, 1.768, .016, (1, .2, .1), .026), (.100, 1.812, .088, (.6, .5, .7), .023))): add(poppy(f'poppy{i}', 'head', A(x, y, z), n, r))
    return swelled(P)


def gleaner_hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); gx = fh.to(G[None])[0]; k = 1.20; gl = fabric(LINEN, dye=False, dirt=0, fade=0); sk = bare()
        def paint(x, gx=gx, g=g): l = (x['l'] - gx) / k; m = ss(.010, .013, l[:, 1])[:, None]; a, b_ = gl(x), sk(x); s = np.abs(((l[:, 1] + .35 * l[:, 2]) / .017) % 1 - .5) * 2; c0 = a[0] * (.62 + .45 * ss(0, .35, 1 - s))[:, None]; return c0 * (1 - m) + b_[0] * m, 0, a[2] * (1 - m[:, 0]) + b_[2] * m[:, 0], m[:, 0], 0
        add(hand('hand' + c, b, c, paint, k, relief=lambda p, gx=gx: (lambda l: .0030 * np.sqrt(np.clip(1 - (np.abs(((l[:, 1] + .35 * l[:, 2]) / .017) % 1 - .5) * 2) ** 2, 0, 1)) * (l[:, 1] < .010))((p - gx) / k), tris=2200))
        cs = lambda p: rcone(p + A(0, .095, 0), .058, .047, .095); add(Piece('wrap' + c, fabric(LINEN, dye=False, dirt=0, fade=0), 'hand' + c, lambda p: smax(shell(cs(p), .006), np.maximum(-.100 - p[:, 1], p[:, 1] + .004), .005), (-.08, -.13, -.08), (.08, .02, .08), .0050, 800, fh, lambda p: .0040 * np.sqrt(np.clip(1 - (np.abs(((p[:, 1] + .30 * p[:, 2]) / .019) % 1 - .5) * 2) ** 2, 0, 1)), density=1.2))
        for j, (y, r, pc) in enumerate(((-.030, .058, None), (-.074, .063, None))): add(Piece(f'braid{j}{c}', strawp(lambda x, r=r: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * r + x['l'][:, 1], x['l'][:, 1]), a='b8842f', b='ffe9a6'), 'hand' + c, lambda p, y=y, r=r: np.hypot(np.hypot(p[:, 0], p[:, 2]) - r + .004, (p[:, 1] - y) * .72) - .0095, (-.09, y - .03, -.09), (.09, y + .03, .09), .0042, 1100, fh, lambda p, y=y, r=r: .0062 * plait(np.arctan2(p[:, 0], p[:, 2]) * r, p[:, 1] - y, .013, .036) - .003, density=1.5))
        add(Piece('ribbon' + c, fabric(POPPY, dirt=0, fade=0), 'hand' + c, lambda p: smax(shell(cs(p) - .004, .005), np.abs(p[:, 1] + .052) - .009, .003), (-.08, -.08, -.08), (.08, -.03, .08), .0046, 420, fh, density=1.2)); o = fh.back(A(-g * .066, -.052, .012)[None])[0]; add(poppy('poppy' + c, 'hand' + c, o, A(-g, 0, .15) @ fh.R, .021))
    return P


def gleaner_legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.6
    for c, g in SIDE.items(): add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .092, .064, fabric('b7a47c', dye=False, dirt=.3), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.3, .097, .004), lambda u, v: .003 * np.sin(v * 60 + np.sin(u * 30)), 700))
    # linen skirt, kilted up on the right
    ut = lambda x: np.maximum(line((1 - x['uv'][:, 1]) * .72 - .040, .0016), line((1 - x['uv'][:, 1]) * .72 - .052, .0016)); hem = lambda u: .06 + .06 * np.sin(u * 2 * np.pi - .6)
    u = panel('under', b, fabric(LINEN, accent=lambda x: ss(.009, .0075, np.abs((1 - x['uv'][:, 1]) * .72 - .012)), accentc=POPPY, thread=ut, threadc='c79a44', dye=False, dirt=.4), 0, 1, 0, 1.18, hem=hem, folds=12, amp=.014, res=(161, 24), thick=.009, relief=lambda q, p: weave(q[:, 0] * circ, q[:, 1] * .7, .0046, .0005) + .003 * np.sin(q[:, 0] * 2 * np.pi * 48), density=1.); u.closed = True; add(u)
    # poppy overskirt in petals
    for i, (u0, u1, v1, s) in enumerate(((.10, .30, .84, .35), (.70, .90, .84, -.35), (.28, .52, .98, .2), (.48, .72, .98, -.2))):
        w = (u1 - u0) * circ * 1.1; H = .62 * v1; pt = lambda u, s=s: .30 * np.abs(2 * u - 1 + s * .3) ** 2.2
        def th(x, w=w, H=H, pt=pt): q = x['uv']; d = (1 - q[:, 1]) * H * (1 - pt(q[:, 0])); e = np.minimum(q[:, 0], 1 - q[:, 0]) * w * 1.05; m = np.minimum(d, e); return np.maximum.reduce([line(m - .009, .0055), line(m - .022, .0014), ear((q[:, 0] - .5) * w, d - .045, .12)])
        add(panel(f'petal{i}', b, fabric(POPPY, thread=th, threadc='e8c060', dirt=.3), u0, u1, 0, v1, hem=pt, lift=.034 + .009 * (i % 2), folds=1.5, amp=.008, res=(35, 24), thick=.009, relief=lambda q, p, th=th, w=w: .0016 * th(dict(uv=q)) + weave(q[:, 0] * w, q[:, 1] * .55, .0044, .0005) + .005 * (noise(np.stack([q[:, 0] * 5, q[:, 1] * 1.5, 0 * q[:, 0] + i], 1), 1, 3) - .5), density=1.1))
    # the gathering apron: its corners tucked up into a pouch full of ears
    ed = lambda q: np.minimum(np.minimum(q[:, 0], 1 - q[:, 0]) * .30, (1 - q[:, 1]) * .34); add(panel('apron', b, fabric(LINEN, accent=lambda x: np.maximum.reduce([ss(.006, .0045, np.abs((1 - x['uv'][:, 1]) * .34 - a)) for a in (.035, .055)]), accentc=POPPY, dye=False, dirt=.3), -.085, .085, -.02, .70, hem=lambda u: .16 * np.abs(2 * u - 1) ** 2, lift=.050, folds=2.5, amp=.007, res=(27, 18), thick=.009, relief=lambda q, p: weave(q[:, 0] * .3, q[:, 1] * .4, .0046, .0005) + .002 * line(ed(q) - .010, .003), density=1.15))
    # belt: straw plait, with a sickle through it
    bel = lambda p: (np.hypot(p[:, 0] / .192, (p[:, 2] - .004) / .160) - 1) * .174; add(Piece('sash', fabric(POPPY, dirt=0, fade=0), b.trunk_skin(), lambda p: smax(shell(bel(p) + .004, .008), np.abs(p[:, 1] - 1.020) - .044, .006), (-.24, .95, -.21), (.24, 1.09, .21), .0064, 1300, None, lambda p: .004 * np.sin(p[:, 1] * 230 + np.sin(np.arctan2(p[:, 0], p[:, 2]) * 5) * 1.5), density=1.05))
    add(Piece('plait', strawp(lambda x: (np.arctan2(x['p'][:, 0], x['p'][:, 2]) * .18 + x['p'][:, 1], x['p'][:, 1]), a='b8842f', b='ffe9a6'), b.trunk_skin(), lambda p: np.hypot(bel(p) - .012, (p[:, 1] - 1.018) * .62) - .0145, (-.25, .97, -.22), (.25, 1.07, .22), .0054, 2800, None, lambda p: .0090 * plait(np.arctan2(p[:, 0], p[:, 2]) * .18, p[:, 1] - 1.018, .022, .055) - .004, density=1.4))
    tk = lambda u0: (lambda p: b.sk_skirt(np.column_stack([np.full(len(p), u0), np.clip((.965 - p[:, 1]) / .62, 0, 1)])))
    for j in range(3): o0 = A(.085 + .016 * j, 1.000, .172 - .012 * j); f = Frame(o0, o0 + A(.10 + .06 * j, -1, .22), (0, .2, 1)); L = .17 - .025 * j; add(Piece(f'hang{j}', strawp(a='b8842f', b='ffe9a6'), tk(.09), lambda p, L=L: np.minimum(seg(p, A(0, 0, 0), A(0, L, 0), .0050, .0042), ell(p - A(0, L + .030, 0), (.0125, .038, .0125))), (-.02, -.01, -.02), (.02, L + .08, .02), .0040, 420, f, lambda p, L=L: .0018 * np.sin(p[:, 1] * 400 + np.arctan2(p[:, 0], p[:, 2]) * 3) * (p[:, 1] > L - .01), density=1.3))
    so = A(-.196, 1.010, .030); fs = Frame(so, so + A(-.14, -1, -.05), (-1, .15, .1)); ct = A(.0, .215, .0)
    def sick(p): q = p - ct; h = np.hypot(q[:, 0] - .050, q[:, 1]); a = np.arctan2(q[:, 1], q[:, 0] - .050); wd = .016 * np.clip((2.95 - np.abs(a - .35)) / 2.2, .12, 1); return np.maximum(np.maximum(np.abs(h - .078) - wd, np.abs(p[:, 2]) - .0035), -(q[:, 1] + .02) * (q[:, 0] < -.0) - .02 * (q[:, 0] >= 0)) * .8
    add(Piece('sickle', metal(base='c6d0db', rough=.26, wear=1.3), tk(.76), sick, (-.06, .10, -.01), (.16, .33, .01), .0040, 900, fs, density=1.4, edge=.003)); add(Piece('shandle', hide('7a4c26', orn=lambda l: line(np.abs(l[:, 1] - .125) - .0, .006), ornc=BRASS), tk(.76), lambda p: seg(p, A(-.028, .020, 0), A(-.028, .200, 0), .0125, .0105), (-.05, .0, -.02), (.0, .23, .02), .0044, 420, fs, density=1.2))
    return P


def gleaner_boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .05, 0), .063, .048, .35), ell(p - A(0, .13, -.018), (.060, .11, .063)), .03); w_ = lambda p: (p[:, 1] + .028 * np.sin(np.arctan2(p[:, 0], p[:, 2]))) / .036; rl = lambda p: np.sqrt(np.clip(1 - (2 * np.abs(w_(p) % 1 - .5)) ** 2, 0, 1))
        add(Piece('wraps' + c, (lambda F: (lambda x: (lambda c_: (c_[0] * (.60 + .46 * ss(0, .5, rl(x['l'])))[:, None], 0, c_[2], 0, 0))(F(x))))(fabric(LINEN, dye=False, dirt=.7)), b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .045 - p[:, 1], .006), (-.1, .02, -.11), (.1, .45, .1), .0058, 1400, fk, lambda p: .0050 * rl(p) + weave(np.arctan2(p[:, 0], p[:, 2]) * .06, p[:, 1], .0046, .0005), density=1.15))
        crs = lambda p: np.minimum(np.abs(((np.arctan2(p[:, 0], p[:, 2]) * .060 + (p[:, 1] - .20) * .8) / .094 + .5) % 1 - .5), np.abs(((np.arctan2(p[:, 0], p[:, 2]) * .060 - (p[:, 1] - .20) * .8) / .094 + .5) % 1 - .5)) * .094
        add(Piece('garter' + c, fabric(POPPY, dirt=.3, fade=0), 'shin' + c, lambda p: smax(shell(lg(p) - .006, .0045), np.maximum((crs(p) - .0085) * .7, np.maximum(.085 - p[:, 1], p[:, 1] - .335)), .003), (-.1, .06, -.11), (.1, .36, .1), .0050, 1900, fk, density=1.2))
        cf = lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .064, (p[:, 1] - .070) * .7) - .0125; add(Piece('kplait' + c, strawp(lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .066 + x['l'][:, 1], x['l'][:, 1]), a='b8842f', b='ffe9a6'), 'shin' + c, cf, (-.1, .03, -.1), (.1, .11, .1), .0046, 1300, fk, lambda p: .0075 * plait(np.arctan2(p[:, 0], p[:, 2]) * .066, p[:, 1] - .070, .017, .042) - .003, density=1.4)); o = fk.back(A(-g * .074, .072, .030)[None])[0]; add(poppy('poppy' + c, 'shin' + c, o, A(g, .1, .4), .025))
        k = 1.14; add(boot('boot' + c, b, c, hide('8a5a34', dark='2e1a0e', orn=lambda l, k=k: ss(.0018, .001, np.abs(l[:, 0]) - 0) * (l[:, 2] / k > .06) * 0), k, False, tris=1500)); a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); bf = lambda p, k=k: (lambda q: smin(smin(ell(q - A(0, .038, .125), (.050, .043, .075)), ell(q - A(0, .05, .045), (.043, .052, .085)), .05), rcone(q - A(0, .06, -.008), .05, .056, .1), .035))(p / k) * k
        add(Piece('sstrap' + c, hide('5a3a20'), 'foot' + c, lambda p: smax(shell(bf(p) - .004, .0055), np.minimum(np.abs(p[:, 2] - .060 - .5 * (p[:, 1] - .05)) - .011, np.maximum(np.abs(p[:, 1] - .125) - .010, 0 * p[:, 0] - 1)), .003), (-.09, .012, -.1), (.09, .18, .16), .0050, 700, fr, density=1.1))
    return P


SIZE = dict(chest=2048, helm=1024, hands=1024, legs=1536, boots=1024)
if __name__ == '__main__':
    who, part = sys.argv[1:3]; OUT[0] = sys.argv[3] if len(sys.argv) > 3 else OUT[0]; b = HeroBody()
    save(f'{who}_{part}', globals()[f'{who}_{part}'](b), b, SIZE[part], bone='head' if part == 'helm' else None, meta=dict(skin=SKIN))
