"""The Reaver's first gear: the fox. A pelt over one shoulder, one spiked plate on the other, red cloth trailing behind,
an iron half-mask with ears, and two axes.

python reaver.py chest|helm|hands|legs|boots|axe|axe2 [out]
"""
from hero import *

RD, IRON, BRONZE, FOX, FTIP = MADDER, '5b626c', 'b98142', 'b4521f', 'f0a45a'
LT, LD = '5c3524', '35211a'
FP = lambda **k: fur(FOX, FTIP, '3a150a', **k)


def spikes(p, pts):
    D = np.full(len(p), 9.)
    for o, d, L, r in pts: D = np.minimum(D, seg(p, o, o + norm(d) * L, r, r * .06))
    return D


def tufts(name, b, skin, fn, lo, hi, n, L, W, flow, paint, seed=1, frame=None, droop=.6, sel=None):
    """loose fur standing off a sculpted surface"""
    rng = np.random.default_rng(seed); p = rng.uniform(lo, hi, (n * 14, 3)); d = fn(p); k = np.abs(d) < .035; p = p[k]
    for _ in range(4): p = p - Piece.grad(fn, p, .002) * fn(p)[:, None]
    p = p[np.abs(fn(p)) < .002]; p = p[sel(p)] if sel else p; p = p[:n]; K = len(p); g = Piece.grad(fn, p, .003); f = np.asarray(flow(p) if callable(flow) else np.broadcast_to(flow, p.shape), float) + rng.normal(0, .28, (K, 3)); f = norm(f - g * (f * g).sum(1)[:, None]); s = np.cross(f, g); l = rng.uniform(*L, K)[:, None]; w = rng.uniform(*W, K)[:, None]; tone = rng.random(K); q = p - g * .003; d = norm(f + g * .42); V, Q, N = [], [], []
    for j, ww in enumerate((1., .85, 0.)): V += [q - s * w * ww, q + s * w * ww] if ww else [q]; Q += [np.column_stack([np.full(K, j / 2), tone, 0 * tone])] * (2 if ww else 1); N += [norm(g + f * .25 * j)] * (2 if ww else 1); q = q + d * l / 2; d = norm(d - g * .35 + A(0, -droop * .3, 0))
    v = np.stack(V, 1).reshape(-1, 3); q = np.stack(Q, 1).reshape(-1, 3); nn = np.stack(N, 1).reshape(-1, 3); t = (np.array([[0, 1, 3], [0, 3, 2], [2, 3, 4]])[None] + np.arange(K)[:, None, None] * 5).reshape(-1, 3)
    if frame is not None: v = frame.back(v); nn = nn @ frame.R
    a, c_, r_ = hexc(FOX), hexc(FTIP), hexc('5a2412'); pt = paint or (lambda x: (mixc(mixc(r_, a, ss(0, .45, x['uv'][:, 0])), c_, ss(.35, 1, x['uv'][:, 0]) * (.35 + .65 * x['uv'][:, 1])), 0, .85, 0)); return Piece(name, pt, skin, raw=(v, t, nn, q), density=.7, cull=False, lit=True, ao=.35)


def chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b, 0, .98, 1.0)
    # --- shirt and jerkin ---
    add(Piece('shirt', fabric(RD, dirt=0, fade=0), b.trunk_skin(), ts, (-.26, .84, -.2), (.26, 1.56, .2), .009, 1300, None, lambda p: .003 * np.sin(p[:, 0] * 90 + p[:, 1] * 25) * noise(p, 9, 2)))
    js = lambda p: smin(ts(p) - .012, ell(p - A(0, 1.36, .03), (.200, .13, .128)), .04); jc = lambda p: np.maximum.reduce([1.055 - p[:, 1] - .03 * np.cos(p[:, 0] * 12), .082 - np.hypot(np.abs(p[:, 0]) - .245, p[:, 1] - 1.445), np.where(p[:, 2] > 0, .030 + .55 * np.maximum(p[:, 1] - 1.33, 0) - np.abs(p[:, 0]), -1), .085 - np.hypot(p[:, 0], (p[:, 1] - 1.555))])
    jq = lambda p: (lambda u, v: quilt(u, v, .052, .0045, 'diamond'))(*cylc(p, R=.17)); studs = lambda p: (lambda u, v: ss(.0062, .0048, np.hypot((lambda a, c: ((a - np.round(a)) + (c - np.round(c))) * .026)((u + v) / .052, (u - v) / .052), (lambda a, c: ((a - np.round(a)) - (c - np.round(c))) * .026)((u + v) / .052, (u - v) / .052))))(*cylc(p, R=.17)) * (jc(p) < -.014)
    add(Piece('jerkin', hide(LT, orn=lambda l: np.maximum(studs(l), 0), ornc=BRONZE), b.trunk_skin(), lambda p: np.minimum(smax(shell(js(p), .0055), jc(p), .004), roll(js(p), jc(p), .0072)), (-.28, 1.0, -.21), (.28, 1.56, .22), .0068, 2800, None, lambda p: jq(p) * (jc(p) < -.012) + .003 * studs(p), density=1.2))
    lace = lambda p: np.minimum.reduce([np.minimum(seg(p, A(-.036, y, .168 + .5 * (y - 1.09) * .1), A(.036, y + .034, .168 + .5 * (y - 1.05) * .1), .0042), seg(p, A(.036, y, .168 + .5 * (y - 1.09) * .1), A(-.036, y + .034, .168 + .5 * (y - 1.05) * .1), .0042)) for y in (1.09, 1.135, 1.18, 1.225, 1.27)]); add(Piece('lace', hide('8a5a34'), b.trunk_skin(), lambda p: lace(p - A(0, 0, -.008 + 0)), (-.06, 1.06, .12), (.06, 1.33, .22), .0042, 1200))
    # --- crossed straps with a ring where they meet ---
    st = lambda p: ts(p) - .024
    for i, g in enumerate((1, -1)):
        pl = lambda p, g=g: (p[:, 0] * g * .66 + (p[:, 1] - 1.275) * .75); add(Piece(f'strap{i}', hide(LD, orn=lambda l, pl=pl: ss(.0052, .0042, np.hypot(pl(l), ((l[:, 1] / .034) - np.round(l[:, 1] / .034)) * .034)), ornc=BRONZE), b.trunk_skin(), lambda p, pl=pl, i=i: smax(shell(st(p) - .003 * i, .005), np.maximum(np.abs(pl(p)) - .021, 1.03 - p[:, 1]), .004), (-.26, 1.02, -.2), (.26, 1.52, .22), .0062, 1200, None, lambda p, pl=pl: .0014 * ss(.003, .001, np.abs(np.abs(pl(p)) - .015)), density=1.2))
    t = np.linspace(.08, .28, 400); zf = lambda y: t[np.argmin(np.abs(st(np.column_stack([0 * t, 0 * t + y, t])) - .006))]; o = A(0, 1.275, zf(1.275)); fr = Frame(o, o + A(0, 1, -.05), (0, .05, 1))
    add(Piece('ring', metal(base=BRONZE, trimc=GILT, orn=lambda l: rope(np.arctan2(l[:, 0], l[:, 1]) * .036, np.hypot(l[:, 0], l[:, 1]) - .036, .012, .007) * .6), 'chest', lambda p: np.minimum(np.hypot(np.hypot(p[:, 0], p[:, 1]) - .036, p[:, 2]) - .0085, foxmask(p / .92) * .92), (-.06, -.06, -.03), (.06, .06, .04), .0030, 2200, fr, density=1.6))
    # --- the pelt: over the left shoulder, a ruff behind the neck ---
    pj = J['padL']; fsk = shoulders(.10, .24, .8)
    def pelt(p):
        d = ell(p - A(.225, 1.475, -.012), (.150, .092, .152)); d = smin(d, ell(p - A(.300, 1.415, -.010), (.092, .098, .128)), .07); d = smin(d, ell(p - A(.12, 1.505, -.095), (.150, .058, .088)), .07); d = smin(d, ell(p - A(-.060, 1.515, -.130), (.120, .046, .062)), .06); d = smin(d, ell(p - A(.135, 1.455, .100), (.082, .072, .062)), .06); return smax(d, -(np.hypot(p[:, 0], p[:, 2] + .012) - .078), .02)
    flow = lambda p: np.column_stack([.55 * np.sign(p[:, 0] - .12) * ss(0, .1, np.abs(p[:, 0] - .12)), 0 * p[:, 0] - 1., -.25 + 0 * p[:, 0]]); add(Piece('pelt', FP(), fsk, pelt, (-.21, 1.28, -.23), (.42, 1.6, .2), .0072, 3400, None, lambda p: fur_relief(p, 42, .010), density=1.1, edge=.012)); add(tufts('pelttuft', b, fsk, pelt, A(-.21, 1.28, -.23), A(.42, 1.6, .2), 1300, (.040, .070), (.0060, .0105), flow, None, 2))
    # the fox's own face, resting on the front of the shoulder
    o = A(.170, 1.452, .150); ff = Frame(o, o + A(-.10, 1, -.42), (.16, .42, 1)); add(Piece('mask', lambda x: foxpaint(x), fsk, lambda p: foxhead(p), (-.09, -.10, -.06), (.09, .12, .10), .0046, 3000, ff, lambda p: fur_relief(p, 70, .0035, (1, .5, 1)) * ss(.0, .03, np.hypot(p[:, 0], p[:, 1] + .055)), density=1.6, edge=.005))
    # --- one plate on the right ---
    o = J['padR'] + A(-.012, .014, 0); f = Frame(o, o + A(-.78, -.63, 0), (0, 0, 1)); Q = lambda p: out(p, -1)
    cap = lambda p: ell(Q(p) - A(-.03, .005, 0), (.152, .148, .154)); cu = lambda p: (lambda q: np.maximum(np.maximum(q[:, 1] - .045, -.115 - q[:, 1]), .010 - q[:, 0]))(Q(p)); az = lambda p: np.arctan2(Q(p)[:, 2], Q(p)[:, 0] + .03)
    rd = lambda p: np.abs(az(p)) * .15; add(plate('pcap', 'padR', cap, cu, (-.2, -.17, -.2), (.2, .11, .2), th=.006, rim=.0095, tris=2400, frame=f, base=IRON, trimc=BRONZE, orn=lambda p: np.maximum(line(Q(p)[:, 1] + .02 - .35 * rd(p), .003), line(Q(p)[:, 1] + .055 - .35 * rd(p), .003)) * (rd(p) < .16), bump=lambda p: .0022 * (noise(p, 32, 2, 4) - .5), density=1.35))
    for i in range(2):
        y0 = .020 + .052 * i; ls = lambda p, i=i: ell(Q(p) - A(-.036 - .008 * i, .005 + .036 * i, 0), (.160 - .009 * i, .15, .160 - .009 * i)); lc = lambda p, y0=y0: np.maximum(np.maximum(Q(p)[:, 1] - y0 - .058 - .018 * np.abs(np.sin(az(p) * 3.2)), y0 - Q(p)[:, 1]), .008 - Q(p)[:, 0]); add(plate(f'lame{i}', 'padR' if i == 0 else (lambda p: (['padR', 'armR'], np.full((len(p), 2), .5))), ls, lc, (-.2, -.02, -.2), (.2, .24, .2), rim=.0068, tris=1800, frame=f, base=IRON, trimc=BRONZE, bump=lambda p: .002 * (noise(p, 32, 2, 4) - .5), density=1.2))
    def sp(p): q = Q(p); return spikes(q, [(A(.105, -.03, 0), A(1, -.35, 0), .105, .020), (A(.075, -.03, .095), A(.72, -.3, .72), .085, .017), (A(.075, -.03, -.095), A(.72, -.3, -.72), .085, .017), (A(.115, .03, .045), A(1, .15, .35), .060, .013), (A(.115, .03, -.045), A(1, .15, -.35), .060, .013)])
    add(Piece('spikes', metal(base='8b929c', orn=lambda l: ss(.142, .136, np.linalg.norm(Q(l) - A(-.03, .005, 0), axis=1)) * 0, wear=1.3), 'padR', sp, (-.24, -.13, -.2), (.24, .1, .2), .0052, 1500, f, density=1.2)); add(Piece('spikeb', metal(base=BRONZE), 'padR', lambda p: np.minimum.reduce([np.hypot(np.linalg.norm(Q(p) - c_, axis=1) - r_, 0) - .006 for c_, r_ in ((A(.118, -.034, 0), .021),)] + [np.full(len(p), 9.)]), (-.16, -.08, -.05), (.16, .02, .05), .0055, 300, f))
    # --- red cloth: a wrap at the neck and two tails down the back ---
    def scarf(p): a = np.arctan2(p[:, 0], p[:, 2] + .02); q = np.stack([np.hypot(p[:, 0] / 1.12, p[:, 2] + .018) - .108 - .014 * np.cos(a), p[:, 1] - 1.535 + .038 * np.maximum(np.cos(a), 0) - .010 * np.sin(a * 2)], 1); f_ = .012 * np.sin(a * 6 + p[:, 1] * 60); return smin(np.hypot(q[:, 0], q[:, 1]) - .034 - f_ * .5, np.hypot(q[:, 0] - .012, q[:, 1] + .038) - .030 + f_ * .4, .016) * .8
    add(Piece('scarf', fabric(RD, dirt=0, fade=0), lambda p: (['neck', 'chest'], np.stack([ss(1.51, 1.60, p[:, 1]) * .5, 1 - ss(1.51, 1.60, p[:, 1]) * .5], 1)), scarf, (-.2, 1.42, -.2), (.2, 1.62, .2), .0066, 2200, None, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 17 + p[:, 1] * 130) + weave(p[:, 0] + p[:, 2], p[:, 1], .0042, .0004), density=1.15))
    rag = lambda s_, a: (lambda u: a * noise(np.stack([u * 7 + s_, 0 * u, 0 * u], 1), 1, 2) + a * .8 * np.abs(2 * u - 1) * (s_ % 2))
    for i, (u0, u1, v1, lf) in enumerate(((.24, .46, .98, .020), (.52, .72, .86, .034))):
        w = (u1 - u0) * .75; th = lambda x, w=w: np.maximum(line(np.minimum(x['uv'][:, 0], 1 - x['uv'][:, 0]) * w - .010, .0030), 0); stp = lambda x: np.maximum.reduce([band((1 - x['uv'][:, 1]), a, a + .022) for a in (.13, .18, .23)])
        add(panel(f'tail{i}', b, fabric(RD, accent=stp, accentc='2a1712', dirt=.3), u0, u1, -.03, v1, 'cloak', lift=lf, hem=rag(3. + i, .16), folds=1.5, amp=.016, res=(21, 40), thick=.007, relief=lambda q, p, w=w: weave(q[:, 0] * w, q[:, 1], .0045, .0005) + .008 * (noise(np.stack([q[:, 0] * 5, q[:, 1] * 2, 0 * q[:, 0]], 1), 1, 3) - .5), density=1.2, taper=-.35, seed=i * 2.))
    # the brush hangs from the pelt
    tr = lambda t: .020 + .058 * np.sin(np.clip(t, 0, 1) ** .72 * np.pi) ** .85 * (1 - .2 * t); T = np.linspace(0, 1, 26); cp = cloak_sheet(np.full(26, .80), .10 + .62 * T) + A(.0, 0, -.045); CR = lambda p: (lambda D: (D.argmin(1), D.min(1)))(np.linalg.norm(p[:, None] - cp[None], axis=2))
    def brush(p): i, d = CR(p); return (d - tr(T[i])) * .8
    bskin = lambda p: b.sk_cloak(np.column_stack([np.full(len(p), .80), .10 + .62 * T[CR(p)[0]]])); lo, hi = cp.min(0) - .09, cp.max(0) + .09
    tipc = lambda x: (lambda c: (mixc(c[0], hexc('f2e6d2') * (.7 + .5 * noise(x['p'], 50, 2))[:, None], ss(.72, .80, T[CR(x['p'])[0]] + .06 * noise(x['p'], 30, 2))), *c[1:]))(FP()(x)); add(Piece('brush', tipc, bskin, brush, lo, hi, .0078, 1800, None, lambda p: fur_relief(p, 40, .010), density=1.0, edge=.012))
    add(tufts('brushtuft', b, bskin, brush, lo, hi, 700, (.045, .080), (.0065, .011), A(0, -1., -.1), lambda x: (lambda t, w: (mixc(mixc(hexc('6a2a14'), hexc(FTIP), t * (.5 + .5 * x['uv'][:, 1])), hexc('f2e6d2') * .9, w), 0, .85, 0))(ss(0, 1, x['uv'][:, 0]), ss(.70, .78, T[CR(x['p'])[0]])), 5))
    # --- arms: bare, one band each ---
    for c, g in SIDE.items():
        def arm(p, d, L): return smin(smin(d, ell(p - A(0, L * .36, .018), (.056, .088, .050)), .03), ell(p - A(0, L * .46, -.022), (.050, .085, .044)), .03)
        add(limb('arm' + c, b, 'arm' + c, 'fore' + c, .066, .048, bare(), b.limb_skin(['arm' + c, 'fore' + c]), (.02, .078, 0), None, 1300, extra=lambda p, d, L: arm(p, d, L))); add(limb('fore' + c, b, 'fore' + c, 'hand' + c, .049, .034, bare(), b.limb_skin(['arm' + c, 'fore' + c]), (.26, .058, 0), None, 900))
        ab = limbf(b, 'arm' + c, 'fore' + c); y0 = .185; sf = lambda p, L=ab.L: arm(p, rcone(p, .066, .048, L), L) - .005; add(Piece('band' + c, hide(LD, orn=lambda l: beads(np.arctan2(l[:, 0], l[:, 2]) * .06, l[:, 1] - y0, .024, .0065), ornc=BRONZE), 'arm' + c, lambda p, sf=sf: smax(shell(sf(p), .005), np.abs(p[:, 1] - y0) - .020, .004), (-.1, .13, -.1), (.1, .24, .1), .0055, 520, ab, lambda p: .003 * beads(np.arctan2(p[:, 0], p[:, 2]) * .06, p[:, 1] - y0, .024, .0065), density=1.2)); add(Piece('ragtie' + c, fabric(RD, dirt=0, fade=0), 'arm' + c, lambda p, sf=sf: smax(shell(sf(p) - .002, .006), np.abs(p[:, 1] - y0 - .045 - .1 * p[:, 0]) - .013, .005), (-.1, .19, -.1), (.1, .27, .1), .0055, 420, ab, lambda p: .003 * np.sin(p[:, 1] * 420 + p[:, 0] * 60), density=1.1))
    return P


band = lambda q, a, b: ss(a - .004, a + .004, q) * ss(b + .004, b - .004, q)


def RX(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def foxhead(p):
    """a small stylised fox face: +z out, +y toward the ears"""
    s = np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]]); d = ell(s - A(0, .015, .0), (.056, .050, .040)); d = smin(d, ell(s - A(.036, -.012, .002), (.032, .030, .026)), .03); d = smin(d, seg(s, A(0, -.005, .020), A(0, -.074, .046), .028, .0125), .03); d = smin(d, ell(s - A(0, -.081, .052), (.0095, .008, .008)), .004); d = smax(d, -ell(s - A(.026, .004, .043), (.012, .0075, .010)), .006)
    e = Frame(A(.034, .040, -.004), A(.056, .108, -.010), (.2, 0, 1)); q = e.to(s); ear = smax(ell(q - A(0, .024, 0), (.026, .050, .012)), -ell(q - A(0, .024, .011), (.015, .036, .009)), .003); return smin(d, ear, .012)


def foxmask(p): return foxhead(p * 2.6) / 2.6


def foxpaint(x):
    p = x['l']; ax = np.abs(p[:, 0]); n = noise(x['p'], 60, 3, 3); n2 = noise(x['p'], 9, 2, 5); c = mixc(hexc(FOX) * .85, hexc(FTIP), ss(.35, .95, n * .7 + .25 * x['edge'] - .3 * x['cav'] + .2 * n2) * .55); w = ss(.012, .030, ax - .30 * (p[:, 1] + .04)) * ss(.012, -.006, p[:, 1]); c = mixc(c, hexc('efe2cc') * (.7 + .5 * n)[:, None], w); c = mixc(c, hexc('20120d'), np.maximum(ss(.013, .010, np.linalg.norm(p - A(0, -.081, .054), axis=1)), ss(.074, .092, p[:, 1]) * .9)); e = ss(.0105, .0085, np.hypot((ax - .026) * .72, (p[:, 1] - .004) * 1.35)); c = mixc(c, hexc('120c0a'), e); return c, 0, .82 - .5 * e, 0


def legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    bel = lambda p: (np.hypot(p[:, 0] / .202, (p[:, 2] - .004) / .168) - 1) * .185; yb = lambda p: 1.020 + .10 * p[:, 0] * 0
    add(Piece('belt', hide(LT, orn=lambda l: np.maximum(beads(np.arctan2(l[:, 0], l[:, 2]) * .185, l[:, 1] - 1.046, .030, .0065), beads(np.arctan2(l[:, 0], l[:, 2]) * .185, l[:, 1] - .996, .030, .0065)), ornc=BRONZE), b.trunk_skin(), lambda p: smax(shell(bel(p) + .02 * ss(1.02, 1.09, p[:, 1]), .007), np.abs(p[:, 1] - 1.021) - .043, .005), (-.24, .95, -.21), (.24, 1.09, .21), .0062, 1500, None, lambda p: .0022 * ss(.005, .002, np.abs(np.abs(p[:, 1] - 1.021) - .012)), density=1.15))
    o = A(0, 1.020, .180); f = Frame(o, o + A(0, 1, 0), (0, 0, 1)); add(Piece('buckle', metal(base=BRONZE, trimc=GILT, orn=None), 'pelvis', lambda p: np.minimum(foxhead((p - A(0, .004, -.002)) * 1.45) / 1.45, np.hypot(np.hypot(p[:, 0], p[:, 1]) - .056, p[:, 2]) - .0072), (-.075, -.075, -.03), (.075, .085, .05), .0034, 2400, f, density=1.6))
    # sash: madder tails, one long on the left hip
    rag = lambda s_, a: (lambda u: a * noise(np.stack([u * 6 + s_, 0 * u, 0 * u], 1), 1, 2) + a * .6 * np.abs(2 * u - 1))
    for i, (u0, u1, v1, lf) in enumerate(((-.085, .085, .92, .026), (.13, .23, 1.10, .030), (.40, .60, .98, .012), (.80, .875, .82, .026))):
        w = (u1 - u0) * 1.55; stp = lambda x: np.maximum.reduce([band(1 - x['uv'][:, 1], a, a + .025) for a in (.12, .175, .23)]); add(panel(f'sash{i}', b, fabric(RD, accent=stp, accentc='2a1712', dirt=.4), u0, u1, -.01, v1, lift=lf, hem=rag(2. + i * 3, .16), folds=1.5, amp=.012, res=(21, 26), thick=.008, relief=lambda q, p, w=w: weave(q[:, 0] * w, q[:, 1] * .6, .0045, .0005) + .007 * (noise(np.stack([q[:, 0] * 4, q[:, 1] * 2, 0 * q[:, 0]], 1), 1, 3) - .5), density=1.15, taper=-.2, seed=i))
    # studded leather strips
    k = 0
    for u0 in (.095, .165, .235, .305, .375, .560, .630, .700, .770, .840):
        k += 1; w = .060 * 1.5; st = lambda l, w=w: 0 * l[:, 0]
        def pt(x, w=w): q = x['uv']; d = np.hypot((q[:, 0] - .5) * w * .8, ((q[:, 1] * 6 - .5) - np.round(q[:, 1] * 6 - .5)) * .054); s_ = ss(.0092, .0078, d); a = hide(LT if k % 2 else LD)(dict(x, l=x['p'])); e = line(np.minimum(np.minimum(q[:, 0], 1 - q[:, 0]) * w * .8, (1 - q[:, 1]) * .32) - .006, .0014); c = mixc(a[0] * (1 - .45 * e)[:, None], hexc(BRONZE), s_); return c, s_, a[2] * (1 - s_) + .32 * s_, 0
        add(panel(f'strip{k}', b, pt, u0, u0 + .060, .0, .54, lift=.006 + .005 * (k % 2), hem=lambda u: .10 * np.abs(2 * u - 1) ** 2, res=(7, 12), thick=.008, relief=lambda q, p, w=w: .004 * ss(.0092, .004, np.hypot((q[:, 0] - .5) * w * .8, ((q[:, 1] * 6 - .5) - np.round(q[:, 1] * 6 - .5)) * .054)), density=1.1))
    for c, g in SIDE.items():
        add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .102, .068, fabric('3a2c2a', accent=lambda x: ss(-.1, .1, np.sin(np.arctan2(x['l'][:, 0], x['l'][:, 2]) * 9)) * .55, accentc='54392f', dye=False), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.32, .106, .006), lambda u, v: .004 * (noise(np.column_stack([u * 20, v * 9, 0 * u]), 1, 3) - .5) + .0012 * np.sin(u / .10 * 9), 1100)); ft = limbf(b, 'thigh' + c, 'shin' + c)
        ts_ = lambda p: rcone(p, .102, .068, ft.L) - .012
        for y in (.20, .27): add(Piece(f'tstrap{y}{c}', hide(LD, orn=lambda l, y=y: ss(.010, .0088, np.hypot(l[:, 0], l[:, 1] - y)) * (l[:, 2] > 0), ornc=BRONZE), 'thigh' + c, lambda p, y=y: smax(shell(ts_(p), .0055), np.abs(p[:, 1] - y - .05 * p[:, 0]) - .012, .004), (-.14, y - .04, -.14), (.14, y + .04, .14), .0062, 460, ft))
    # a long knife on the right thigh
    ft = limbf(b, 'thighR', 'shinR'); add(Piece('knife', hide(LT, orn=lambda l: ss(.075, .073, l[:, 1]) * ss(.045, .047, l[:, 1]) + ss(.265, .268, l[:, 1]), ornc=BRONZE), 'thighR', lambda p: np.minimum(np.maximum(ell(p - A(.112, .19, .0), (.012, .15, .022)), .06 - p[:, 1]), np.minimum(seg(p, A(.114, .055, 0), A(.116, -.035, 0), .0125, .011), sphere(p - A(.116, -.045, 0), .0165))), (.08, -.08, -.04), (.15, .32, .04), .0050, 700, ft, density=1.2))
    return P


def boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .05, 0), .070, .054, .35), ell(p - A(0, .13, -.020), (.068, .11, .070)), .03); add(Piece('leg' + c, hide(LT), b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .055 - p[:, 1], .006), (-.1, .03, -.12), (.1, .45, .1), .0066, 900, fk, lambda p: .003 * np.sin(p[:, 1] * 65 + np.sin(p[:, 0] * 50)) * ss(.27, .35, p[:, 1])))
        cf = lambda p: smin(torus(p - A(0, .066, -.004), .070, .026), torus(p - A(0, .092, -.004), .068, .020), .02); add(Piece('cuff' + c, FP(), 'shin' + c, cf, (-.13, .02, -.13), (.13, .13, .13), .0068, 1100, fk, lambda p: fur_relief(p, 44, .008), edge=.01)); add(tufts('cufft' + c, b, 'shin' + c, cf, A(-.13, .03, -.13), A(.13, .13, .13), 260, (.03, .055), (.0055, .0095), A(0, 1., 0), None, 11 if c == 'L' else 12, fk))
        gs = lambda p: smin(lg(p) - .006, np.maximum(rbox(p - A(0, .22, .076), (.002, .13, .024), .002), rcone(p, .1, .076, .4)), .03); gc = lambda p: np.maximum.reduce([.130 - .045 * np.exp(-(p[:, 0] / .025) ** 2) - p[:, 1], p[:, 1] - .345 + .05 * np.exp(-(p[:, 0] / .022) ** 2) * 0, .012 - p[:, 2]]); add(plate('shinp' + c, 'shin' + c, gs, gc, (-.11, .06, -.02), (.11, .38, .13), rim=.0070, vox=.0058, tris=1500, frame=fk, base=IRON, trimc=BRONZE, orn=lambda p: np.maximum(line(p[:, 1] - .18 - .5 * np.abs(p[:, 0]), .0026), line(p[:, 1] - .205 - .5 * np.abs(p[:, 0]), .0026)), bump=lambda p: .002 * (noise(p, 34, 2, 4) - .5), density=1.2))
        for y in (.175, .30): add(Piece(f'strap{y}{c}', hide(LD, orn=lambda l, y=y: ss(.0085, .0075, np.hypot(np.abs(l[:, 0]) - .058, l[:, 1] - y)), ornc=BRONZE), 'shin' + c, lambda p, y=y: np.maximum(smax(shell(lg(p) - .004, .005), np.abs(p[:, 1] - y) - .011, .003), p[:, 2] - .034), (-.11, y - .03, -.12), (.11, y + .03, .06), .0055, 320, fk))
        k = 1.18; add(boot('boot' + c, b, c, hide(LT, orn=lambda l, k=k: ss(.0055, .0045, np.hypot(((l[:, 2] / k + .04) / .03 - np.round((l[:, 2] / k + .04) / .03)) * .03, l[:, 1] / k - .030)), ornc=BRONZE), k, False, tris=1500))
        a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); add(plate('cap' + c, 'toe' + c, lambda p, k=k: (smin(ell(p / k - A(0, .036, .128), (.055, .047, .080)), ell(p / k - A(0, .024, .200), (.024, .021, .030)), .04)) * k, lambda p, k=k: np.maximum(.145 * k - p[:, 2] - .4 * np.abs(p[:, 0]), .012 - p[:, 1]), (-.09, -.005, .08), (.09, .12, .32), rim=.0058, vox=.005, tris=800, frame=fr, base=IRON, trimc=BRONZE, density=1.1))
    return P


def hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fe = limbf(b, 'fore' + c, 'hand' + c); L = fe.L; va = lambda p: rcone(p - A(0, .055, 0), .066, .048, L - .07); vc = lambda p: np.maximum(.048 - p[:, 1], p[:, 1] - L + .008)
        add(Piece('bracer' + c, hide(LT), 'fore' + c, lambda p: np.minimum(smax(va(p), vc(p), .004), np.minimum(roll(va(p), .048 - p[:, 1], .0085), roll(va(p), p[:, 1] - L + .008, .007))), (-.09, .02, -.09), (.09, L + .03, .09), .0056, 1100, fe, lambda p: .002 * ss(.004, .001, np.abs(np.abs(np.arctan2(p[:, 0], p[:, 2])) - 2.6) * .06)))
        ip = lambda p: va(p) - .007; ic = lambda p, g=g: np.maximum(np.maximum(.075 - p[:, 1], p[:, 1] - L + .035), .020 + .10 * (p[:, 1] - .07) * 0 - (-g * p[:, 0])); add(plate('bplate' + c, 'fore' + c, ip, ic, (-.1, .04, -.1), (.1, L, .1), rim=.0060, vox=.0052, tris=1000, frame=fe, base=IRON, trimc=BRONZE, orn=lambda p: line(p[:, 2], .0024), bump=lambda p: .002 * (noise(p, 34, 2, 4) - .5), density=1.25)); add(Piece('bspike' + c, metal(base='8b929c', wear=1.3), 'fore' + c, lambda p, g=g: spikes(out(p, g), [(A(.060 - .10 * (y - .1), y, 0), A(1, -.35, 0), .046, .0125) for y in (.10, .145, .19)]), (-.13, .05, -.03), (.13, .22, .03), .0046, 600, fe))
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); gx = fh.to(G[None])[0]; k = 1.26; gl = hide(LD); sk = bare()
        def paint(x, gx=gx): l = (x['l'] - gx) / k; m = ss(.014, .018, l[:, 1])[:, None]; a, b_ = gl(x), sk(x); return a[0] * (1 - m) + b_[0] * m, 0, a[2] * (1 - m[:, 0]) + b_[2] * m[:, 0], m[:, 0], 0
        add(hand('hand' + c, b, c, paint, k, tris=2200))
        def kn(p, g=g, gx=gx): q = (p - gx) / k; return np.minimum.reduce([ell(q - A(-g * .035, .018, .033 - i * .0215), (.011, .013, .0105)) for i in range(4)]) * k
        add(Piece('stud' + c, metal(base=BRONZE), 'hand' + c, kn, gx + A(-.08, -.02, -.08), gx + A(.08, .07, .08), .0040, 700, fh, density=1.2))
    return P


def helm(b):
    """iron brow and muzzle guard with ears, over a hood of hide and fur"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.712, -.010); hs = lambda p: smin(ell(p - H, (.106, .130, .133)), ell(p - A(0, 1.60, -.045), (.100, .080, .096)), .06); op = lambda p: (np.hypot(p[:, 0] / .070, (p[:, 1] - 1.672) / .092) - 1) * .07; cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .012), 1.555 - p[:, 1])
    add(Piece('hood', hide('4a2a1c', orn=None), 'head', lambda p: np.minimum(smax(shell(hs(p), .006), cut(p), .005), roll(hs(p), cut(p), .008)), (-.15, 1.53, -.18), (.15, 1.88, .16), .0056, 3000, None, lambda p: -.0030 * line(np.abs(p[:, 0]) - .045 - .02 * ss(1.8, 1.6, p[:, 1]), .0022) + .003 * (noise(p, 16, 2, 3) - .5), density=1.2, cull=False))
    rf = lambda p: np.hypot(np.hypot(p[:, 0] / 1.1, (p[:, 2] + .015)) - .098 - .022 * ss(0, -.1, p[:, 2]), (p[:, 1] - 1.578) * .75) - .026; add(Piece('ruff', FP(), 'head', rf, (-.18, 1.52, -.19), (.18, 1.64, .16), .0066, 1600, None, lambda p: fur_relief(p, 44, .008), edge=.01)); add(tufts('rufft', b, 'head', rf, A(-.18, 1.52, -.19), A(.18, 1.64, .16), 360, (.03, .055), (.0055, .0095), A(0, -1., -.2), None, 21))
    ms = lambda p: hs(p) - .010; ay = lambda p: p[:, 1] - 1.712; ax = lambda p: np.abs(p[:, 0])
    brow = lambda p: smin(ms(p), seg(np.column_stack([ax(p), p[:, 1], p[:, 2]]), A(.012, 1.738, .124), A(.078, 1.764, .084), .011, .009), .02)
    low = lambda p: 1.722 + .30 * np.maximum(ax(p) - .012, 0); bc = lambda p: np.maximum(np.maximum(low(p) - p[:, 1], p[:, 1] - 1.800 - .035 * ss(.0, .1, ax(p)) + .05 * ss(.03, .0, ax(p)) * 0), -.02 - p[:, 2])
    add(plate('browp', 'head', brow, bc, (-.15, 1.62, -.05), (.15, 1.87, .20), th=.006, rim=.0070, vox=.0046, tris=3600, base=IRON, trimc=BRONZE, orn=lambda p: np.maximum(line(p[:, 1] - 1.765 - .25 * ax(p), .0030), line(p[:, 1] - 1.782 - .25 * ax(p), .0014)) * (ax(p) > .012), bump=lambda p: .002 * (noise(p, 34, 2, 4) - .5), density=1.6, width=.003, cull=False))
    ns = lambda p: (lambda q: smax(np.maximum(np.abs(q[:, 0]) - .0085 - .0085 * ss(.0, -.034, q[:, 1]) + .30 * np.maximum(-.034 - q[:, 1], 0) * 1.6, np.abs(q[:, 1]) - .056) * .9, np.abs(q[:, 2] + 1.2 * np.abs(q[:, 0]) * .35) - .0052, .004))((p - A(0, 1.700, .144)) @ RX(-.20).T); add(Piece('nasal', metal(base=IRON, trimc=BRONZE, orn=lambda l: np.maximum(line(l[:, 0], .0022), ss(1.668, 1.664, l[:, 1]) * 0)), 'head', ns, (-.03, 1.63, .10), (.03, 1.79, .19), .0040, 700, density=1.7))
    for g in (1, -1):                                                   # ears: short, broad, pointed
        e = Frame(A(g * .070, 1.806, .022), A(g * .112, 1.930, .004), (g * .38, -.05, 1)); W_ = lambda y: .046 * np.clip(1 - np.maximum(y, 0) / .112, 0, 1) ** .72
        es = lambda p: smax(smax((np.abs(p[:, 0]) - W_(p[:, 1])) * .75, np.abs(p[:, 2] + .30 * p[:, 0] ** 2 / .046 - .010) - .0095 - .010 * ss(.06, .0, p[:, 1]), .004), -ell(p - A(0, .030, .026), (.029, .062, .017)), .003); add(Piece(f'ear{g}', metal(base=IRON, trimc=BRONZE, orn=lambda l: ss(.0075, .0055, np.maximum(W_(l[:, 1]) - np.abs(l[:, 0]), 0)) * (l[:, 2] > .004), field=lambda l: ss(1.04, .97, np.hypot(l[:, 0] / .028, (l[:, 1] - .030) / .060)) * (l[:, 2] > .004), fieldc=RD), 'head', lambda p, es=es: np.maximum(es(p), -.035 - p[:, 1]), (-.06, -.05, -.03), (.06, .13, .05), .0040, 1000, e, lambda p: .0012 * (noise(p, 34, 2, 4) - .5), density=1.5))
        ek = lambda p, g=g: ell(p - A(g * .100, 1.640, .040), (.018, .062, .050)); add(plate(f'cheek{g}', 'head', lambda p, g=g: hs(p) - .012, lambda p, g=g: np.maximum(np.hypot((p[:, 1] - 1.662) / .062, (p[:, 2] - .050 + .25 * (p[:, 1] - 1.66)) / .036) - 1, 0 * p[:, 0] - g * p[:, 0] * 9) * .045, A(-.15, 1.58, -.02), A(.15, 1.74, .13), th=.0045, rim=.0052, vox=.0046, tris=700, base=IRON, trimc=BRONZE, density=1.3))
    return swelled(P)


def axe(b, side='R', name='axe'):
    """bearded axe held along +z; the edge faces the way the swing goes"""
    g = 1 if side == 'R' else -1; d = norm(A(.56, -.80, .22)); d = norm(d - A(0, 0, d[2])); f = Frame(A(0, 0, 0), A(0, 0, 1), d * A(-g, 1, 1)); T = .50     # local: y = haft, z = edge
    haft = lambda p: np.maximum(np.hypot(p[:, 0] * 1.15, (p[:, 2] - .018 * np.sin((p[:, 1] + .1) * 5)) * .85) - .0165 - .004 * ss(-.14, -.20, p[:, 1]), np.maximum(-.21 - p[:, 1], p[:, 1] - .60)) * .85
    def bladep(p):
        y, z = p[:, 1] - T, p[:, 2]; top = y - .060 - .30 * np.maximum(z, 0) - 2.4 * np.maximum(z - .09, 0) ** 2; bot = -.030 - y - .32 * np.maximum(z, 0) - 9.5 * np.maximum(z - .045, 0) ** 2; edge = np.hypot(y + .035, z + .055) - .245; beard = .062 - np.hypot(y + .115, z - .018); e = np.maximum.reduce([top, bot, edge, beard, -.03 - z]); dist = np.minimum(-edge, .2); th = np.minimum(.0165 * (1 - .55 * ss(.0, .16, z)), .0035 + .34 * np.maximum(dist, 0)); return smax(np.maximum(e * .8, (np.abs(p[:, 0]) - th) * .92), -9 + 0 * z, .002)
    ed = lambda l: np.hypot(l[:, 1] - T + .035, l[:, 2] + .055) - .245
    orn = lambda l: np.maximum.reduce([line(ed(l) + .062, .0024), line(ed(l) + .072, .0011), scrolls(l[:, 1] - T + .02, l[:, 2] - .070, .058, .0024) * (ed(l) < -.078) * (np.abs(l[:, 1] - T + .01) < .075)]) * (l[:, 2] > .03)
    S = [Piece('haft', hide('4b2e20', rough=.45), 'grip' + side, haft, (-.03, -.23, -.05), (.03, .62, .05), .005, 1300, f, lambda p: .0012 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.1),
         Piece('wrap', hide(MADDER, orn=lambda l: ss(.7, .9, np.sin(l[:, 1] * 230 + np.arctan2(l[:, 0], l[:, 2]))) * .8, ornc=BRONZE), 'grip' + side, lambda p: np.maximum(np.hypot(p[:, 0] * 1.1, (p[:, 2] - .018 * np.sin((p[:, 1] + .1) * 5)) * .85) - .0205, np.maximum(-.13 - p[:, 1], p[:, 1] - .13)), (-.03, -.15, -.04), (.03, .15, .05), .005, 500, f, lambda p: .0018 * np.sin(p[:, 1] * 230 + np.arctan2(p[:, 0], p[:, 2]))),
         Piece('head', metal(base='6d7681', rough=.32, orn=orn, trimc=BRONZE, wear=1.1, field=lambda l: ss(-.028, -.018, ed(l)), fieldc='d3dae2'), 'grip' + side, bladep, (-.03, T - .22, -.05), (.03, T + .20, .20), .0042, 2600, f, lambda p: .0016 * (noise(p, 36, 3, 4) - .5) * ss(-.02, -.05, ed(p)) + .0012 * orn(p), density=1.5, edge=.003),
         Piece('socket', metal(base=IRON, trimc=BRONZE, orn=lambda l: np.maximum(line(np.abs(l[:, 1] - T - .01) - .052, .004), 0)), 'grip' + side, lambda p: smin(smax(np.hypot(p[:, 0], p[:, 2] - .002) - .0275, np.abs(p[:, 1] - T - .01) - .062, .006), rbox(p - A(0, T + .008, -.045), (.012, .020, .022), .006), .012), (-.04, T - .07, -.09), (.04, T + .09, .04), .0048, 700, f, density=1.3),
         Piece('butt', metal(base=BRONZE), 'grip' + side, lambda p: ell(p - A(0, -.215, -.008), (.019, .022, .024)), (-.04, -.25, -.05), (.04, -.18, .04), .005, 240, f)]
    forge(name, S, [('grip' + side, None, A(0, 0, 0))], OUT[0], 640, dict(tip=.66))


if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; b = HeroBody()
    if what == 'axe': axe(b)
    elif what == 'axe2': axe(b, 'L', 'axe2')
    else: save('reaver_' + what, globals()[what](b), b, dict(chest=2048, helm=1024, hands=1024, legs=1536, boots=1024)[what], bone='head' if what == 'helm' else None, meta=dict(skin=SKIN))
