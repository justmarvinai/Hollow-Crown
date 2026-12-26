"""Three harnesses made in Hartwood, one per weight. Anyone may wear them, in any mixture.

verderer  heavy   the officers of the wood: plates ridged like bark, bracket fungus on the shoulders, a visor with a boar's snout and tusks
beater    medium  those who drive the game: collar leather, buckles, bells on every point, a hood with a long tail
bluebell  light   violet wool in petals, a hat that hangs like the flower, cuffs of birch bark

python hartwood.py verderer|beater|bluebell chest|helm|hands|legs|boots [out]
"""
from kingsacre import *

BARK, BARK2, SILVER, MOSS, TUSK, BRIST = '74695a', '5b5146', 'cfc7ae', '8c8a34', 'efe2c0', '33261e'      # verderer
COLLAR, COLLAR2, WOOL, LINING, BELL = '8c3a26', '4a2a1c', 'c8963c', '2f4a37', 'dcae48'                   # beater
VIOLET, VEIN, PALE, STEM, BIRCH = '5f55c4', '39308c', 'cfcaf4', '6f9440', 'f1ebdd'                        # bluebell


# ---------- shared shapes ----------
def barky(p, f=30., k=.14, seed=0.):
    """bark: long plates standing up between deep cracks. height 0 (in a crack) to 1"""
    q = p * A(1, k, 1) + .007 * noise(p, 22, 2, seed + 3)[:, None]; n = noise(q, f * 1.25, 2, seed); a = np.clip(np.abs(n - .5) * 9.5, 0, 1); m = noise(p * A(1, 1.3, 1), f * .8, 2, seed + 5); g = noise(p * A(1, .10, 1), f * 6, 2, seed + 7); return np.minimum(a ** .55, ss(.0, .06, np.abs(m - .46)) * .45 + .55) * .84 + .16 * g


def oakleaf(x, y, L=.1):
    """an oak leaf standing on (0,0): round lobes and ribs. returns outline and ribs, inside"""
    X, Y = np.abs(x) / L, y / L; cap = lambda ax, ay, bx, by, r: (lambda t: np.hypot(X - ax - t * (bx - ax), Y - ay - t * (by - ay)) - r)(np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1))
    D = cap(0, .06, 0, .84, .060); ribs = np.abs(X) + 9 * ((Y < -.16) | (Y > .90))
    for y0, l, r in ((.17, .115, .062), (.33, .180, .080), (.51, .220, .090), (.69, .165, .086)): D = smin(D, cap(0, y0, l, y0 + .10, r), .035); ribs = np.minimum(ribs, cap(0, y0, l, y0 + .10, 0) * 1.3)
    D = smin(D, cap(0, .84, 0, .90, .085), .05) * L; ins = (D < 0).astype(float); st = line(x, .0016) * (y > -.16 * L) * (y <= .02 * L); return np.maximum.reduce([line(D + .0012, .0014, .0010), line(ribs * L, .0011, .0008) * ins, st]), ins


def acorn(name, skin, o, up, r=.016):
    """a cast acorn hanging from o"""
    o = np.asarray(o, float); f = Frame(o, o - np.asarray(up, float), (0, 0, 1))
    return Piece(name, metal(base='b98a3c', trimc=SILVER, orn=lambda l: ss(1.12 * r, 1.05 * r, l[:, 1]) * 1., wear=1.2, rough=.3), skin, lambda p: np.minimum.reduce([smax(ell(p - A(0, .95 * r, 0), (1.02 * r, .86 * r, 1.02 * r)), p[:, 1] - 1.10 * r, .002), smin(ell(p - A(0, 1.35 * r, 0), (.80 * r, 1.12 * r, .80 * r)), seg(p, A(0, 2.3 * r, 0), A(0, 2.65 * r, 0), .10 * r, .05 * r), .004), seg(p, A(0, -.5 * r, 0), A(0, .3 * r, 0), .20 * r)]), A(-1.3, -.8, -1.3) * r, A(1.3, 2.9, 1.3) * r, max(.14 * r, .0024), 420, f, lambda p: .07 * r * np.maximum(np.sin(p[:, 1] / r * 11), 0) * np.maximum(np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + np.floor(p[:, 1] / r * 11 / (2 * np.pi)) * np.pi), 0) * (p[:, 1] < 1.1 * r), density=1.6)


def buckle(name, skin, o, n, up, w=.030, h=.024, base=BRASS):
    """a square buckle with its tongue. up points along the width of the strap"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) + np.asarray(up, float), n)
    return Piece(name, metal(base=base, trimc='f6d584', wear=1.3, rough=.28), skin, lambda p: np.minimum(smax(rbox(p, (h, w, .0050), .006), -rbox(p, (h - .0085, w - .0085, .02), .004), .003), rbox(p - A(.002, 0, .0050), (h, .0035, .0030), .002)), A(-h - .012, -w - .012, -.016), A(h + .012, w + .012, .018), .0030, 520, f, density=1.7)


def strap(name, skin, st, pl, w, rng_, lo, hi, col=COLLAR, tris=1200, stud=.027, frame=None, off=.002, dens=1.2, th=.0052, vox=.0058):
    """a strap of collar leather lying on st: stitched along both edges, a row of studs down its middle"""
    q = lambda p: pl(p); sd = lambda l, s: ss(.0056, .0042, np.hypot(q(l), s(l)))
    return lambda along: Piece(name, hide(col, dark='1c0d08', orn=lambda l: sd(l, lambda l: (along(l) / stud - np.round(along(l) / stud)) * stud) if stud else 0 * l[:, 0], ornc=BELL), skin, lambda p: smax(shell(st(p) - off, th), np.maximum(np.abs(q(p)) - w, rng_(p)), .004), lo, hi, vox, tris, frame, lambda p: -.0016 * ss(.0022, .001, np.abs(np.abs(q(p)) - w + .0065)) + (.0028 * sd(p, lambda l: (along(l) / stud - np.round(along(l) / stud)) * stud) if stud else 0), density=dens)


# =====================================================================================  verderer
def bark_plate(name, skin, surf, cut, lo, hi, base=BARK, deep=.0068, f=30., k=.14, seed=0., orn=None, axis=None, **pk):
    """a plate whose face was hammered and cut to look like bark. The rolled edge stays smooth"""
    tw = axis or (lambda p: p); rim = pk.get('rim', .0082); b = lambda p: deep * (barky(tw(p), f, k, seed) - .6) * ss(max(rim, .002) * .7, max(rim, .002) * 1.9, -cut(p)) * (1 if orn is None else 1 - .8 * orn(p)); u = pk.pop('trimc', SILVER); w = pk.pop('width', .003)
    q = plate(name, skin, surf, cut, lo, hi, base=base, trimc=u, bump=b, orn=orn, deep='15110d', width=w, rough=pk.pop('rough', .60), **pk); return dull(q, lambda l: barky(tw(l), f, k, seed) * ss(max(rim, .002) + w - .001, max(rim, .002) + w + .003, -cut(l)))


def dull(q, where):
    """where a plate is bark it is rough and dark in its cracks, and only its worn ridges shine"""
    p0 = q.paint
    def f(x): c, m, r, g, d = p0(x); h = where(x.get('l', x['p'])); n = noise(x['p'], 24, 2, 9); k = ss(.02, .10, h); c = np.asarray(c) * (1 - k + k * (.42 + .75 * h * (.7 + .5 * n)))[:, None]; e = ss(.55, .95, h) * n; return c, m * (1 - k * (.60 - .35 * e)), r * (1 - k) + k * (.74 - .26 * e), g, d
    q.paint = f; return q


def bracket(name, skin, o, g, R, up, seed, drop=.0, turn=0., tris=1500):
    """a bracket fungus of steel: a shelf with rings of colour, standing out from the shoulder"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) + up, (0, 0, 1)); q = lambda p: (g * p[:, 0] * np.cos(turn) + p[:, 2] * np.sin(turn), p[:, 1], -g * p[:, 0] * np.sin(turn) + p[:, 2] * np.cos(turn)); g_ = g * (1 if f.R[0] @ A(1, 0, 0) > 0 else -1)
    def rr(p): x, y, z = (lambda a, b, c: (a, b, c))(*q(p * A(g_ * g, 1, 1))); r = np.hypot(np.maximum(x + .02, .55 * (x + .02)), z * .80); a = np.arctan2(z, x + .02); return x, y, z, r, a, R * (1 + .050 * np.sin(a * 5 + seed) + .030 * np.sin(a * 11 + seed * 2)) * (1 - .10 * np.abs(a / 1.9) ** 3)
    top = lambda r, R_: .050 * R / .15 * (1 - (r / R_) ** 2.2) - drop * (r / R_) ** 2
    def fn(p): x, y, z, r, a, R_ = rr(p); t = r / R_; h = y - top(r, R_); th = .0060 + .010 * np.clip(1 - t, 0, 1); d = smax(np.abs(h + th * .6) - th, (r - R_) * .9, .006); d = np.minimum(d, np.hypot(r - R_ + .004, h + .004) - .0088); return np.maximum(d, -.045 - x)
    zone = lambda p: (lambda x, y, z, r, a, R_: r / R_ + .025 * noise(p, 26, 2, seed))(*rr(p))
    C = [hexc(c) for c in ('4a4034', '7c6d52', '5a4f42', 'a5915f', '6b5d48', 'cbb983')]
    def paint(x):
        t = zone(x['l']); n = noise(x['p'], 50, 2, 3); m = metal(base=BARK, trimc=SILVER, deep='15110d', rough=.42, wear=1.1)(x); c = np.ones((len(t), 3)) * C[0]
        for i, (e, k) in enumerate(((.30, 1), (.46, 2), (.58, 3), (.72, 4), (.86, 5))): c = mixc(c, C[k], ss(e - .012, e + .012, t))
        c = c * (.72 + .55 * n)[:, None]; c = mixc(c, hexc('15110d'), ss(.12, .7, x['cav']) * .8); c = mixc(c, np.minimum(c * 1.5 + .06, 1), ss(.1, .6, x['edge']) * .8); return c, .55 + .35 * ss(.84, .88, t), .44 - .12 * ss(.84, .88, t), 0, 0
    return Piece(name, paint, skin, fn, A(-R * 1.18, -.055 - drop, -R * 1.4), A(R * 1.18, .075, R * 1.4), .0056, tris, f, lambda p: .0030 * np.sin(zone(p) * 2 * np.pi * 7) * ss(.12, .3, zone(p)), density=1.25, cull=False)


def verderer_chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b)
    add(Piece('coat', fabric('4b4322', dye=False, dirt=0), b.trunk_skin(), ts, (-.26, .84, -.2), (.26, 1.56, .2), .009, 1500, None, lambda p: quilt(*cylc(p, R=.16), .036, .005, 'channel')))
    nk = lambda p: (np.hypot(p[:, 0], (p[:, 2] + .012)) - .088 - .4 * np.maximum(1.565 - p[:, 1], 0) - 2.4 * np.maximum(1.5 - p[:, 1], 0)) * .8
    add(Piece('collar', mail('857f74'), lambda p: (['neck', 'chest'], np.stack([ss(1.48, 1.56, p[:, 1]), 1 - ss(1.48, 1.56, p[:, 1])], 1)), lambda p: smax(shell(nk(p), .006), np.maximum(1.47 - p[:, 1], p[:, 1] - 1.6), .006), (-.24, 1.44, -.22), (.24, 1.63, .22), .0068, 1000, None, lambda p: rings(*cylc(p, (0, 0, -.012), .12))))
    # --- the breastplate: a trunk with a keel down its middle, one big oak leaf left smooth on it ---
    bd = lambda p: smin(smin(smin(ell(p - A(0, 1.335, .010), (.208, .188, .152)), ell(p - A(0, 1.16, .012), (.152, .14, .124)), .08), ell(p - A(0, 1.29, .064), (.118, .13, .100)), .06), np.maximum(rbox(p - A(0, 1.27, .160), (.004, .17, .03), .004), ell(p - A(0, 1.28, .05), (.2, .2, .150))), .035)
    def bc(p): x, y = np.abs(p[:, 0]), p[:, 1]; return np.maximum(np.maximum(1.095 - .10 * np.maximum(.09 - x, 0) - y + .010 * np.sin(x * 95), .088 - np.hypot(x - .245, y - 1.445)), np.maximum(.10 - np.hypot(x, (y - 1.555) * .95), -.035 - p[:, 2]))
    lf = lambda p: (p[:, 2] > 0) * oakleaf(p[:, 0] * .94, p[:, 1] - 1.142, .250)[1]; lo_ = lambda p: (p[:, 2] > 0) * oakleaf(p[:, 0] * .94, p[:, 1] - 1.142, .250)[0]
    bk_ = lambda p: .0072 * (barky(p, 27) - .6) * ss(.008, .020, -bc(p)) * (1 - lf(p)) + .0040 * lf(p) - .0022 * lo_(p) * lf(p) + .0018 * (noise(p, 60, 2, 3) - .5) * lf(p)
    add(dull(plate('breast', 'chest', bd, bc, (-.27, 1.02, -.06), (.27, 1.55, .27), rim=.0100, vox=.0056, tris=3600, base=BARK, trimc=SILVER, orn=lambda p: lo_(p) * (1 - 0 * p[:, 0]) * lf(p) * .8, field=lambda p: lf(p), fieldc=MOSS, bump=bk_, raise_=0., deep='15110d', rough=.60, density=1.35, width=.004), lambda p: barky(p, 27) * ss(.013, .018, -bc(p)) * (1 - lf(p))))
    bk = lambda p: smin(ell(p - A(0, 1.345, -.03), (.205, .19, .142)), ell(p - A(0, 1.16, -.014), (.150, .13, .118)), .07); kc = lambda p: np.maximum(np.maximum(1.10 - p[:, 1], p[:, 1] - 1.50), np.maximum(p[:, 2] + .03, .086 - np.hypot(np.abs(p[:, 0]) - .245, p[:, 1] - 1.445)))
    add(bark_plate('back', 'chest', bk, kc, (-.27, 1.05, -.24), (.27, 1.55, .02), base=BARK2, vox=.0070, tris=1500, density=.9, seed=4.))
    gs = lambda p: (np.hypot(p[:, 0] * .94, p[:, 2] + .012) - .110 - .22 * np.maximum(1.62 - p[:, 1], 0) - 1.2 * np.maximum(1.515 - p[:, 1], 0)) * .8; gc = lambda p: np.maximum(p[:, 1] - 1.600 - .034 * ss(.02, -.1, p[:, 2]) + .040 * ss(0, .1, p[:, 2]) - .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13), 1.495 - p[:, 1])
    add(bark_plate('gorget', 'chest', gs, gc, (-.25, 1.40, -.25), (.25, 1.68, .25), rim=.0086, tris=2200, density=1.2, seed=2., f=34))
    for i in range(3):
        y = 1.108 - .040 * i; r = .146 + .015 * i; el = lambda p, r=r, y=y: (np.hypot(p[:, 0] / (r + .017), (p[:, 2] - .006) / (r - .010)) - 1) * r + (p[:, 1] - y) * .30; cc = lambda p, y=y, i=i: np.maximum(y - .030 - p[:, 1] + .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11 + i), p[:, 1] - y - .026)
        add(bark_plate(f'fauld{i}', ['spine1', 'spine1', 'pelvis'][i], el, cc, (-.26, y - .06, -.24), (.26, y + .05, .24), base=BARK if i != 1 else BARK2, rim=.0070, vox=.0060, tris=1400, deep=.0045, density=1.05, seed=6. + i))
    # --- shoulders: a cap of bark, and shelves of bracket fungus growing out of it ---
    for c, g in SIDE.items():
        big = 1.14 if c == 'L' else 1.0; o = J['pad' + c] + A(g * .012, .012, 0); f = Frame(o, o + A(g * .78, -.63, 0), (0, 0, 1)); Q = lambda p, big=big, g=g: out(p, g) / big
        cap = lambda p, Q=Q, big=big: ell(Q(p) - A(-.03, .005, 0), (.146, .146, .150)) * big; cu = lambda p, Q=Q, big=big: (lambda q: np.maximum(np.maximum(q[:, 1] - .070, -.112 - q[:, 1]), .008 - q[:, 0]))(Q(p)) * big
        add(bark_plate('pcap' + c, 'pad' + c, cap, cu, A(-.2, -.17, -.2) * big, A(.2, .12, .2) * big, th=.006, rim=.0088, tris=2200, frame=f, density=1.2, seed=8.))
        ls = lambda p, Q=Q, big=big: ell(Q(p) - A(-.040, .030, 0), (.150, .155, .152)) * big; lc = lambda p, Q=Q, big=big: np.maximum(np.maximum(Q(p)[:, 1] - .150 - .010 * np.sin(np.arctan2(Q(p)[:, 2], Q(p)[:, 0]) * 9), .060 - Q(p)[:, 1]), .008 - Q(p)[:, 0]) * big
        add(bark_plate('lame' + c, lambda p, c=c: (['pad' + c, 'arm' + c], np.full((len(p), 2), .5)), ls, lc, A(-.2, -.02, -.2) * big, A(.2, .24, .2) * big, base=BARK2, rim=.0076, tris=1500, frame=f, density=1.1, seed=9.))
        for i, (dx, dy, dz, R, tn, dr) in enumerate(((.050, .098, -.018, .118, -.30, .012), (.098, .040, .024, .128, .25, .020), (.104, -.026, -.030, .108, -.35, .026))[:3 if c == 'L' else 2]):
            add(bracket(f'shelf{i}{c}', 'pad' + c if i < 2 else (lambda p, c=c: (['pad' + c, 'arm' + c], np.full((len(p), 2), .5))), J['pad' + c] + A(g * dx, dy, dz) * big, g, R * big, A(-g * (.34 - .10 * i), 1, .0), 1.7 * i + (0 if c == 'L' else .8), dr, tn))
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .074, .056, mail('857f74'), b.limb_skin(['arm' + c, 'fore' + c]), (.35, .076, 0), rings, 1300)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .056, .042, fabric('4b4322', dye=False, dirt=0), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .06, 0), lambda u, v: quilt(v, u, .03, .004, 'channel'), 500))
    # --- a mantle of boar hide across the back, its mane standing up along the spine, and a half cape of moss velvet under it ---
    hem = lambda u: .06 * np.abs(np.sin(u * 7 * np.pi)) ** .8
    def cth(x): q = x['uv']; d = (1 - q[:, 1]) * .60 * (1 - hem(q[:, 0])); X = (q[:, 0] - .5) * .74; i = np.round(X / .105); return np.maximum.reduce([line(d - .010, .0060), line(d - .022, .0014), oakleaf(X - i * .105, d - .040, .078)[0] * (np.abs(i) < 4)])
    add(panel('cape', b, fabric(MOSS, thread=cth, threadc=SILVER, dirt=.0), .04, .96, -.02, .58, 'cloak', hem=hem, lift=.004, folds=3, amp=.018, res=(85, 26), thick=.009, relief=lambda q, p: weave(q[:, 0] * .8, q[:, 1] * .6, .0042, .0004) + .0016 * cth(dict(uv=q)) + .006 * (noise(np.stack([q[:, 0] * 9, q[:, 1] * 1.2, 0 * q[:, 0]], 1), 1, 3) - .5), density=1.1))
    rl = lambda p: (lambda a: np.hypot(np.hypot(p[:, 0] / 1.30, (p[:, 2] + .022)) - .150, (p[:, 1] - 1.500 + .03 * np.maximum(np.cos(a), 0)) * .82) - .034 - .006 * np.sin(a * 7 + p[:, 1] * 40))(np.arctan2(p[:, 0], p[:, 2] + .02)) * .8; rl2 = lambda p: np.maximum(rl(p), p[:, 2] - .02); sk = shoulders()
    add(Piece('hide', fur('4a372a', '8d7358', '1a120d'), sk, rl2, (-.28, 1.41, -.27), (.28, 1.58, .05), .0072, 1500, None, lambda p: fur_relief(p, 42, .008), edge=.01)); bri = lambda x: (mixc(hexc('1c130e'), hexc('9a8062'), np.clip(x['uv'][:, 0] * .8 + .25 * x['uv'][:, 1] - .1, 0, 1)), 0, .8, 0, 0)
    add(tufts('hair', b, sk, rl2, A(-.27, 1.42, -.26), A(.27, 1.58, .03), 620, (.040, .075), (.0045, .0075), lambda p: A(0, -1, -.35), bri, 31)); add(tufts('mane', b, 'chest', lambda p: ell(p - A(0, 1.50, -.185), (.030, .075, .022)), A(-.04, 1.42, -.23), A(.04, 1.60, -.15), 170, (.060, .105), (.0040, .0065), lambda p: A(0, .55, -1), bri, 32, droop=-.2))
    for g in (1, -1): t = np.linspace(.05, .30, 400); x, y = g * .118, 1.392; z = t[np.argmin(np.abs(bd(np.column_stack([0 * t + x, 0 * t + y, t])) - .008))]; add(acorn(f'clasp{g}', 'chest', A(x, y + .014, z + .012), (0, 1, .12), .0165))
    return P


def verderer_helm(b):
    """a skull of bark, a snout to breathe through, two pairs of tusks, and the bristles of the boar on top"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.712, -.004); s_ = lambda p: np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]])
    hs = lambda p: smin(smin(ell(p - H, (.112, .134, .138)), ell(p - A(0, 1.640, .006), (.106, .080, .122)), .06), np.maximum(rbox(p - A(0, 1.80, -.02), (.005, .09, .12), .004), ell(p - A(0, 1.715, -.01), (.13, .150, .154))), .03)
    ey = lambda p: np.maximum(np.abs(p[:, 1] - 1.716 - .16 * (np.abs(p[:, 0]) - .05)) - .0095, np.abs(np.abs(p[:, 0]) - .054) - .032); cut = lambda p: np.maximum(np.minimum(-ey(p), p[:, 2] - .02), 1.562 - p[:, 1])
    add(bark_plate('skull', 'head', hs, lambda p: np.maximum(1.60 - p[:, 1], np.minimum(-(ey(p) - .014), p[:, 2] - .02)), (-.16, 1.52, -.19), (.16, 1.89, .19), th=.0055, rim=0, vox=.0050, tris=2800, density=1.45, f=33, orn=lambda p: ss(.0075, .006, np.abs(p[:, 0])) * (p[:, 1] > 1.79) * (p[:, 2] > -.13), cull=False))
    # the visor: cheeks and a snout drawn out to the front, cut off flat, with two holes in it
    sn = lambda p: rcone((lambda q: np.column_stack([q[:, 0], q[:, 2], q[:, 1]]))((p - A(0, 1.632, .080)) @ np.array([[1, 0, 0], [0, .985, .17], [0, -.17, .985]]).T), .070, .038, .110); vs = lambda p: smin(hs(p) - .010, smax(sn(p), p[:, 2] - .204 + .10 * (p[:, 1] - 1.64), .010), .035)
    brow = lambda p: p[:, 1] - 1.748 - .34 * np.maximum(np.abs(p[:, 0]) - .012, 0) + .012 * ss(.03, 0, np.abs(p[:, 0])); vc = lambda p: np.maximum(np.maximum(np.maximum(brow(p), -.004 - p[:, 2]), 1.556 - p[:, 1]), -ey(p)); nos = lambda p: ss(.0085, .0065, np.hypot((np.abs(p[:, 0]) - .0165) * 1.25, p[:, 1] - 1.640)) * (p[:, 2] > .185); wr = lambda p: np.sin((p[:, 2] + .25 * np.abs(p[:, 0])) * 340) * ss(.125, .150, p[:, 2]) * ss(.198, .188, p[:, 2])
    vb = lambda p: barky(np.column_stack([p[:, 0], p[:, 1] * .7 + p[:, 2] * .3, p[:, 2]]), 34, .20, 3.) * ss(.150, .110, p[:, 2])
    add(dull(plate('visor', 'head', vs, vc, (-.17, 1.52, -.04), (.17, 1.83, .24), th=.0048, rim=.0068, vox=.0044, tris=4600, base='857a69', trimc=SILVER, orn=None, deep='15110d', rough=.42, bump=lambda p: .0048 * (vb(p) - .6) * ss(.006, .016, -vc(p)) * ss(.150, .100, p[:, 2]) - .0060 * nos(p) + .0022 * wr(p), density=1.65, width=.003, cull=False), lambda p: vb(p) * ss(.010, .014, -vc(p))))
    add(bark_plate('tail', 'head', lambda p: (np.hypot(p[:, 0] / .98, p[:, 2] + .004) - .118 - .55 * np.maximum(1.612 - p[:, 1], 0)) * .85, lambda p: np.maximum(np.maximum(1.540 - p[:, 1] + .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11), p[:, 1] - 1.618), p[:, 2] - .055), (-.21, 1.5, -.23), (.21, 1.65, .09), base=BARK2, th=.0045, rim=.0066, vox=.0054, tris=1300, density=1.1, cull=False))
    add(Piece('dark', lambda x: (np.full((len(x['p']), 3), .012), 0, .95, 0, 0), 'head', lambda p: hs(p) + .013, (-.13, 1.56, -.16), (.13, 1.86, .16), .0075, 600, ao=0, density=.3, cull=False))
    def tusk(C, r0, r1): return lambda p: (lambda r: (r[0] - (r0 + (r1 - r0) * r[1] ** 1.15)) * .95)(near(p, C))
    ivory = lambda C: (lambda x: (lambda t, n: (mixc(mixc(hexc('b98f52'), hexc(TUSK), ss(.02, .45, t)) * (.80 + .32 * n)[:, None], hexc('6b4a26'), ss(.15, .8, x['cav']) * .7), 0, .34 + .1 * n, 0, 0))(near(x['p'], C)[1], noise(x['p'] * A(1, .4, 1), 70, 2, 4)))
    for g in (1, -1):
        for j, (L, r0) in enumerate((([(.040, 1.594, .135), (.072, 1.590, .168), (.100, 1.622, .178), (.106, 1.676, .172), (.092, 1.728, .170)], .0175), ([(.058, 1.606, .088), (.100, 1.594, .108), (.130, 1.624, .112), (.138, 1.672, .098)], .0150))):
            C = curve([(g * x, y, z) for x, y, z in L], 26); add(Piece(f'tusk{j}{g}', ivory(C), 'head', tusk(C, r0, .0022), C.min(0) - .03, C.max(0) + .03, .0038, 900, density=1.7, cull=False)); a = C[2]; d = norm(C[4] - C[0]); fr = Frame(a, a + d, (0, .3, 1)); add(Piece(f'ferrule{j}{g}', metal(base=SILVER, trimc='ffffff', wear=1.2), 'head', lambda p, r0=r0: np.minimum(torus(p, r0 + .0005, .0050), torus(p - A(0, .0085, 0), r0 - .0005, .0040)), (-.035, -.015, -.035), (.035, .025, .035), .0034, 420, fr, density=1.5))
        add(Piece(f'pivot{g}', metal(base=SILVER, trimc='ffffff'), 'head', lambda p, g=g: np.minimum(cylx(p - A(g * .124, 1.728, .012), .020, .009), ell(p - A(g * .132, 1.728, .012), (.008, .012, .012))), A(g * .124, 1.728, .012) - .04, A(g * .124, 1.728, .012) + .04, .0036, 360, density=1.5))
    # bristles: a stiff comb from the brow to the neck
    cr = lambda p: np.maximum(np.abs(np.hypot(p[:, 1] - 1.705, p[:, 2] + .012) - .150) - .012, np.abs(p[:, 0]) - .010); rad = lambda p: norm(np.column_stack([p[:, 0] * 2.5, p[:, 1] - 1.705, p[:, 2] + .012 - .055])); bri = lambda x: (mixc(hexc('17100c'), hexc('a78b68'), np.clip(x['uv'][:, 0] * .9 + .25 * x['uv'][:, 1] - .15, 0, 1)), 0, .8, 0, 0)
    for s in range(2): add(tufts(f'comb{s}', b, 'head', cr, A(-.014, 1.70, -.175), A(.014, 1.87, .085), 330, (.060, .105), (.0040, .0065), lambda p: rad(p) + A(0, 0, -.35), bri, 41 + s, droop=-.1, sel=lambda p: (np.arctan2(p[:, 2] + .012, p[:, 1] - 1.705) < .62) & (np.arctan2(p[:, 2] + .012, p[:, 1] - 1.705) > -2.05)))
    add(Piece('root', hide('33261e', dark='0f0a07'), 'head', lambda p: np.maximum(np.maximum(np.hypot(np.hypot(p[:, 1] - 1.705, p[:, 2] + .012) - .148, p[:, 0]) - .011, -(1.64 - p[:, 1]) - 9), np.where(p[:, 2] > .075, p[:, 2] - .075, 1.655 - p[:, 1]) * 1.), (-.03, 1.64, -.19), (.03, 1.88, .10), .0046, 700, density=1.1))
    return swelled(P)


def verderer_hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fe = limbf(b, 'fore' + c, 'hand' + c); L = fe.L; el = lambda p: smin(ell(p - A(0, 0, -.010), (.078, .076, .082)), ell(p - A(0, 0, -.080), (.026, .026, .034)), .03); ec = lambda p: np.maximum(np.abs(p[:, 1]) - .058, p[:, 2] - .034); knot = lambda p: .0036 * np.sin(np.hypot(p[:, 0], p[:, 1]) * 520 + 2 * noise(p, 30, 2, 2)) * (p[:, 2] < 0) * ss(.062, .050, np.hypot(p[:, 0], p[:, 1]))
        add(plate('couter' + c, 'fore' + c, el, ec, (-.11, -.09, -.15), (.11, .09, .09), rim=.0072, vox=.0052, tris=1400, frame=fe, base=BARK, trimc=SILVER, bump=knot, deep='15110d', rough=.44, density=1.2))
        va = lambda p: rcone(p - A(0, .055, 0), .080, .060, L - .07); vc = lambda p: np.maximum(.050 - p[:, 1], p[:, 1] - L); add(bark_plate('vambrace' + c, 'fore' + c, va, vc, (-.1, .02, -.1), (.1, L + .03, .1), base=BARK2, solid=True, rim=.0068, vox=.0056, tris=1200, frame=fe, density=1.05, deep=.0050, f=38))
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); cs = lambda p: rcone(p + A(0, .135, 0), .106, .056, .13); cc = lambda p, g=g: np.maximum(-.112 - .040 * ss(-.03, .06, -g * p[:, 0]) + .009 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9) - p[:, 1], p[:, 1] + .002); lf = lambda p, g=g: oakleaf(p[:, 2], -p[:, 1] - .030, .098)[1] * (-g * p[:, 0] > 0)
        add(dull(plate('cuff' + c, 'hand' + c, cs, cc, (-.15, -.19, -.15), (.15, .02, .15), th=.0045, rim=.0076, vox=.0052, tris=2300, frame=fh, base=BARK, trimc=SILVER, raise_=0., orn=lambda p, g=g: oakleaf(p[:, 2], -p[:, 1] - .030, .098)[0] * (-g * p[:, 0] > 0), field=lf, fieldc=MOSS, bump=lambda p, lf=lf: .0055 * (barky(p, 34, seed=5.) - .6) * (1 - lf(p)) * ss(.006, .016, -cc(p)) + .0028 * lf(p), deep='15110d', rough=.60, density=1.35, cull=False), lambda p, lf=lf, cc=cc: barky(p, 34, seed=5.) * ss(.011, .015, -cc(p)) * (1 - lf(p))))
        add(hand('hand' + c, b, c, hide('2f261c'), 1.34)); gx = fh.to(G[None])[0]; k = 1.34
        add(dull(plate('backp' + c, 'hand' + c, lambda p, g=g, gx=gx: (lambda q: rbox(q - A(-g * .037, -.028, 0), (.006, .046, .050), .008) * k)((p - gx) / k), lambda p: np.full(len(p), -1.), gx + A(-.1, -.13, -.1), gx + A(.1, .05, .1), solid=True, rim=0, vox=.0044, tris=900, frame=fh, base=BARK, trimc=SILVER, bump=lambda p: .0044 * (barky(p, 40, seed=7.) - .6), deep='15110d', density=1.3), lambda p: barky(p, 40, seed=7.)))
        def kn(p, g=g, gx=gx):
            q = (p - gx) / k; D = np.full(len(p), 9.)
            for i in range(4): z = .033 - i * .0215; D = np.minimum(D, ell(q - A(-g * .035, .021, z), (.014, .018, .0120))); D = np.minimum(D, ell(q - A(-g * .024, .042, z), (.013, .013, .0112)))
            return D * k
        add(Piece('knuck' + c, metal(base='857a69', deep='15110d'), 'hand' + c, kn, gx + A(-.09, -.03, -.09), gx + A(.09, .1, .09), .0042, 1100, fh, density=1.2))
    return P


def verderer_legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.5
    bel = lambda p: (np.hypot(p[:, 0] / .206, (p[:, 2] - .006) / .174) - 1) * .187; add(Piece('belt', hide('4a3422', orn=lambda l: ss(.0075, .006, np.hypot((np.arctan2(l[:, 0], l[:, 2]) * .19 / .036 - np.round(np.arctan2(l[:, 0], l[:, 2]) * .19 / .036)) * .036, l[:, 1] - .998)), ornc=SILVER), 'pelvis', lambda p: smax(shell(bel(p), .008), np.abs(p[:, 1] - .998) - .032, .004), (-.25, .93, -.22), (.25, 1.07, .22), .006, 1200, None, lambda p: .0015 * ss(.003, .001, np.abs(np.abs(p[:, 1] - .998) - .024)), density=1.2))
    # the buckle: two leaves and an acorn between them
    o = A(0, .998, .188); fb = Frame(o, o + A(0, 1, 0), (0, -.05, 1)); rot = lambda p, a: (p[:, 0] * np.cos(a) - (p[:, 1] + .034) * np.sin(a), p[:, 0] * np.sin(a) + (p[:, 1] + .034) * np.cos(a)); L2 = lambda p: [oakleaf(*rot(p, a), .092) for a in (.95, -.95)]
    add(plate('seal', 'pelvis', lambda p: p[:, 2] + .7 * np.hypot(p[:, 0], p[:, 1]) ** 2 - .010, lambda p: np.hypot(p[:, 0], p[:, 1]) - .054, (-.07, -.07, -.02), (.07, .07, .03), th=.005, rim=.0080, vox=.0036, tris=1000, frame=fb, base=SILVER, trimc='f4efdd', orn=lambda p: np.maximum.reduce([L2(p)[0][0], L2(p)[1][0]]), field=lambda p: 1 - np.maximum(L2(p)[0][1], L2(p)[1][1]), fieldc=MOSS, density=1.7, wear=.6)); add(acorn('nut', 'pelvis', A(0, 1.026, .207), (0, 1, 0), .0165))
    u = panel('kilt', b, mail('7d776c'), 0, 1, 0, .58, hem=lambda u: .05 * np.abs(np.sin(u * 14 * np.pi)), folds=9, amp=.007, res=(129, 14), relief=lambda q, p: rings(q[:, 0] * circ, q[:, 1] * .34), thick=.008, density=.95); u.closed = True; add(u)
    # moss velvet, cut along its hem like the edge of an oak leaf
    for i, (u0, u1, v1) in enumerate(((.02, .235, .86), (.765, .98, .86), (.265, .49, .96), (.51, .735, .96))):
        w = (u1 - u0) * circ * 1.1; H = .62 * v1; hem = lambda u: .14 * np.abs(np.sin(u * 2.5 * np.pi)) ** .7 * (1 - .0 * u) + .10 * np.abs(2 * u - 1) ** 2
        def th(x, H=H, w=w, hem=hem): q = x['uv']; d = (1 - q[:, 1]) * H * (1 - hem(q[:, 0])); return np.maximum.reduce([line(d - .009, .0060), line(d - .022, .0014), oakleaf((q[:, 0] - .5) * w, d - .060, .135)[0]])
        add(panel(f'velvet{i}', b, fabric(MOSS, thread=th, threadc=SILVER, dirt=.3), u0, u1, 0, v1, hem=hem, lift=.016 + .004 * (i % 2), folds=2.5, amp=.011, res=(49, 26), thick=.009, relief=lambda q, p, th=th, w=w: .0015 * th(dict(uv=q)) + weave(q[:, 0] * w, q[:, 1] * .5, .0042, .0004), density=1.15))
    for c, g in SIDE.items():
        for i in range(3):                                              # tassets: slabs of bark, lapped like shingles
            a0 = A(g * (.130 + .040 * i), 1.004 - .004 * i, .150 - .115 * i); a1 = A(g * (.185 + .058 * i), .760 + .012 * i, .196 - .140 * i); f = Frame(a0, a1, norm(A(g * (.55 + .32 * i), .2, .92 - .75 * i))); L = f.L + .02; hw = .054 - .002 * i; su = lambda p: p[:, 2] + 2.2 * p[:, 0] ** 2 - .014 + .40 * (p[:, 1] - .1) ** 2; cu = lambda p, L=L, hw=hw, i=i: np.maximum(np.abs(p[:, 0] + .004 * np.sin(p[:, 1] * 60 + i)) - hw, np.maximum(-p[:, 1], p[:, 1] - L + .010 * np.sin(p[:, 0] * 95 + i))) * .9
            add(bark_plate(f'tasset{i}{c}', lambda p, c=c: (['pelvis', 'thigh' + c], np.stack([1 - ss(1.0, .84, p[:, 1]) * .8, ss(1.0, .84, p[:, 1]) * .8], 1)), su, cu, (-.09, -.03, -.06), (.09, L + .03, .05), base=BARK if i != 1 else BARK2, th=.0055, rim=.0066, vox=.0050, tris=1200, frame=f, density=1.3, seed=11. + i, f=33, cull=False))
        add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .100, .068, fabric('3a3320', dye=False), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.3, .104, .004), None, 800)); ft = limbf(b, 'thigh' + c, 'shin' + c)
        cs = lambda p: rcone(p - A(0, .1, .006), .111, .084, .27); cc = lambda p: np.maximum(np.maximum(.10 - p[:, 1], p[:, 1] - .372), -p[:, 2] - .035)
        add(bark_plate('cuisse' + c, 'thigh' + c, cs, cc, (-.16, .05, -.14), (.16, .42, .18), base=BARK2, rim=.0078, vox=.0062, tris=1600, frame=ft, density=1.1, seed=14.))
    return P


def verderer_boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c)
        # the knee is a knot in the wood: rings round a burl
        kn = lambda p: smin(ell(p - A(0, -.006, .012), (.083, .088, .082)), ell(p - A(0, -.004, .086), (.034, .036, .030)), .03); kc = lambda p: np.maximum(np.abs(p[:, 1]) - .068, -p[:, 2] - .012); kr = lambda p: np.hypot(p[:, 0], p[:, 1] + .004) + .006 * noise(p, 26, 2, 6)
        add(plate('poleyn' + c, 'shin' + c, kn, kc, (-.12, -.11, -.06), (.12, .11, .14), rim=.0078, vox=.0052, tris=1700, frame=fk, base=BARK, trimc=SILVER, bump=lambda p: .0036 * np.sin(kr(p) * 480) * (p[:, 2] > .02) * ss(.070, .058, kr(p)), deep='15110d', rough=.44, density=1.3))
        for q in (1, -1): wf = lambda p, q=q: (lambda r: np.maximum(np.abs(p[:, 0] - q * .083) - .0050, r - .038 - .004 * np.sin(np.arctan2(p[:, 1], p[:, 2]) * 5)) * .9)(np.hypot(p[:, 1] + .004, p[:, 2] - .010)); add(Piece(f'wing{q}{c}', metal(base=SILVER, trimc='f4efdd', orn=lambda l: line(np.hypot(l[:, 1] + .004, l[:, 2] - .010) - .024, .0022), deep='2a241a'), 'shin' + c, wf, A(q * .083 - .02, -.06, -.05), A(q * .083 + .02, .05, .06), .0042, 460, fk, density=1.1))
        gr = lambda p: smin(rcone(p - A(0, .06, 0), .080, .060, .33), ell(p - A(0, .14, -.022), (.073, .12, .076)), .03); gc = lambda p: np.maximum(.045 - p[:, 1] - .010 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 8), p[:, 1] - .378)
        add(bark_plate('greave' + c, 'shin' + c, gr, gc, (-.12, .02, -.13), (.12, .41, .13), rim=.0076, vox=.0058, tris=2200, frame=fk, density=1.25, seed=17., deep=.0066))
        for y in (.13, .25): add(Piece(f'gstrap{y}{c}', hide('4a3422'), 'shin' + c, lambda p, y=y: np.maximum(smax(shell(gr(p) - .006, .005), np.abs(p[:, 1] - y) - .011, .003), p[:, 2] + .012), (-.12, y - .03, -.13), (.12, y + .03, .02), .0055, 260, fk))
        ff = lambda p: smin(torus(p - A(0, .028, -.002), .076, .020), torus(p - A(0, .052, 0), .076, .016), .02); add(Piece('moss' + c, fur('6d7030', 'b9b95c', '2c2f14', f=60.), 'shin' + c, ff, (-.12, -.01, -.12), (.12, .09, .12), .0064, 800, fk, lambda p: fur_relief(p, 70, .007), edge=.01))
        k = 1.20; add(boot('boot' + c, b, c, hide('3a2e22'), k, False, tris=1000)); a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); jt = A(0, 0, .098 * k); ds = np.stack([np.cross(A(0, 1, 0), d), A(0, 1, 0), d]).T; fs = lambda p, a=a, ds=ds, c=c: (['foot' + c, 'toe' + c], chain((p - A(a[0], 0, a[2])) @ ds, [(jt, A(0, 0, 1))], .05))
        base = lambda p, k=k: (lambda q: smin(smin(smin(ell(q - A(0, .032, .130), (.056, .046, .085)), ell(q - A(0, .022, .200), (.032, .024, .040)), .05), ell(q - A(0, .052, .045), (.049, .062, .09)), .05), rcone(q - A(0, .07, -.006), .054, .064, .1), .04))(p / k) * k
        for i in range(4): z0 = (.214 - .056 * i) * k; add(bark_plate(f'sab{i}{c}', fs, lambda p, i=i: base(p) - .004 - .0018 * (3 - i), lambda p, z0=z0, i=i: np.maximum(np.maximum(z0 - .058 - p[:, 2] - .35 * np.maximum(p[:, 1] - .05, 0) + .004 * np.sin(p[:, 0] * 120), p[:, 2] - z0 - (.05 if i == 0 else 0)), .012 - p[:, 1]), (-.11, -.005, -.12), (.11, .18, .36), base=BARK if i % 2 else BARK2, rim=.0058, vox=.0054, tris=800, frame=fr, density=1.1, deep=.0040, f=40, axis=lambda p: p[:, [0, 2, 1]], seed=20. + i))
        add(bark_plate('ankle' + c, 'foot' + c, lambda p: base(p) - .006, lambda p: np.maximum(np.maximum(p[:, 2] - .06, .03 - p[:, 1]), p[:, 1] - .170), (-.12, .0, -.13), (.12, .21, .1), base=BARK2, rim=.0064, vox=.006, tris=900, frame=fr, density=.95, deep=.0045))
    return P


# =====================================================================================  beater
def hung(pc, u, v=1.):
    """where a piece of cloth is at (u, v), and what moves it there"""
    q = np.array([[u, v]]); o = pc.sheet(q[:, 0], q[:, 1])[0]
    if isinstance(pc.skin, str): return o, pc.skin
    n, w = pc.skin(q); return o, (lambda p: (n, np.repeat(np.asarray(w), len(p), 0)))


def chime(name, skin, o, r=.018, tris=300):
    """a round bell for a collar: a ball with a slit and a hole at each end of it"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) + A(0, -1, 0), (0, 0, 1))
    def fn(p): q = p / r; d = np.linalg.norm(q - A(0, 1.15, 0), axis=1) - 1.; d = np.minimum(d, np.hypot(np.hypot(q[:, 0], q[:, 1] - .02) - .24, q[:, 2]) - .10); d = np.minimum(d, np.maximum(np.abs(np.hypot(q[:, 0], q[:, 2]) - 1.0) - .10, np.abs(q[:, 1] - 1.10) - .09)); return d * r
    slit = lambda l: np.maximum(ss(.13, .08, np.abs(l[:, 0] / r)) * (l[:, 1] / r > 1.35), ss(.24, .17, np.hypot(np.abs(l[:, 2] / r) - .62, l[:, 0] / r)) * (l[:, 1] / r > 1.3))
    m = metal(base=BELL, trimc='8a5a1c', wear=1.2, rough=.26); return Piece(name, lambda x: (lambda c, k: (mixc(c[0], hexc('1a0f06'), k), c[1] * (1 - k), c[2] * (1 - k) + .8 * k, 0, 0))(m(x), slit(x['l'])), skin, fn, A(-1.25, -.4, -1.25) * r, A(1.25, 2.3, 1.25) * r, max(.17 * r, .0026), tris, f, density=1.4)


def dags(n, deep=.5, k=1.): return lambda u: deep * np.abs(2 * ((u * n) % 1) - 1) ** k                     # an edge cut into n points


def beater_chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b, .005, 1.0, 1.0)
    ch = lambda p: quilt(*cylc(p, R=.16), .034, .0062, 'channel'); ln = lambda x: ss(.0016, .0008, np.abs(((np.arctan2(x['p'][:, 0], x['p'][:, 2]) * .16) / .034 + .5) % 1 - .5) * .034) * .5
    add(Piece('jerkin', fabric(WOOL, accent=ln, accentc='7a5416', dirt=0, fade=.06), b.trunk_skin(), ts, (-.27, .84, -.21), (.27, 1.56, .21), .0078, 2600, None, lambda p: ch(p) + weave(*cylc(p, R=.16), .0045, .0004), density=1.2))
    # --- straps: two dog collars crossed over the chest, a girth under them, each with its buckle ---
    st = lambda p: ts(p) - .010; lo, hi = (-.27, 1.0, -.22), (.27, 1.54, .24); sk = b.trunk_skin()
    for g in (1, -1):
        pl = lambda p, g=g: (g * p[:, 0] * .78 - (p[:, 1] - 1.300) * .62 * np.where(p[:, 2] > 0, 1, 1)) * .98; al = lambda p, g=g: g * p[:, 0] * .62 + p[:, 1] * .78
        add(strap(f'cross{g}', sk, (lambda p, g=g: st(p) - (.0045 if g > 0 else 0)), pl, .0195, lambda p: np.maximum(np.maximum(p[:, 1] - 1.475, 1.105 - p[:, 1]), .02 - p[:, 2]), lo, hi, COLLAR, 1500)(al)); add(strap(f'crossb{g}', sk, (lambda p, g=g: st(p) - (.0045 if g > 0 else 0)), pl, .0195, lambda p: np.maximum(np.maximum(p[:, 1] - 1.475, 1.105 - p[:, 1]), p[:, 2] + .02), lo, hi, COLLAR, 1000)(al))
    add(strap('girth', sk, st, lambda p: p[:, 1] - 1.105, .024, lambda p: 0 * p[:, 0] - 1, lo, hi, COLLAR2, 1700, stud=.030)(lambda p: np.arctan2(p[:, 0], p[:, 2]) * .15))
    t = np.linspace(.05, .30, 500); zf = lambda x, y: t[np.argmin(np.abs(st(np.column_stack([0 * t + x, 0 * t + y, t])) - .010))]
    add(buckle('gbuckle', sk, A(.030, 1.105, zf(.03, 1.105)), (.15, 0, 1), (0, 1, 0), .031, .025))
    for g in (1, -1): x, y = g * .088, 1.300 + g * 0 + .088 * .78 / .62; add(buckle(f'cbuckle{g}', sk, A(x, y, zf(x, y) + .004), (g * .45, .25, 1), norm(A(g * .78, -.62, 0)), .026, .022))
    add(Piece('ring', metal(base=BELL, wear=1.3), sk, lambda p: torus((p - A(0, 1.300, zf(0, 1.3) + .009))[:, [0, 2, 1]], .030, .0062), (-.05, 1.25, .08), (.05, 1.35, .24), .0034, 700, density=1.5))
    # --- the whistle: horn, on a cord out of the collar ---
    wc = curve([(.075, 1.500, .110), (.105, 1.440, .165), (.112, 1.375, .172), (.106, 1.335, .172)], 20); add(Piece('cord', hide('2f3a20'), sk, lambda p: near(p, wc)[0] - .0040, wc.min(0) - .02, wc.max(0) + .02, .0036, 360, density=1.2)); wo = wc[-1]; wf = Frame(wo, wo + A(-.35, -1, .10), (0, .1, 1))
    add(Piece('whistle', lambda x: (lambda c, k: (mixc(c, hexc('c9a14a'), k), k, .36, 0, 0))(mixc(hexc('f0dfb4'), hexc('6a4522'), ss(.055, .0, x['l'][:, 1]) * .8 + .2 * noise(x['p'], 60, 2, 2)), ss(.006, .004, np.abs(x['l'][:, 1] - .012))), sk, lambda p: np.minimum(smax(rcone(p, .0100, .0145, .062), -rbox(p - A(0, .044, .014), (.006, .006, .008), .001), .002), np.hypot(np.hypot(p[:, 0], p[:, 1] + .010) - .0085, p[:, 2]) - .0030), (-.022, -.025, -.022), (.022, .080, .024), .0030, 520, wf, density=1.7))
    # --- the shoulder cape of the hood, cut into points, a bell on each ---
    sh = shoulders(); X0, OZ = 1.14, -.012; r0, r1, y0, y1, sd = .090, .262, 1.532, 1.385, .098; n = 14
    prof = lambda v: (r0 + (r1 - r0) * np.sin(np.clip(v, 0, 1.2) * np.pi / 2 * .88) ** 1.05, y0 - (y0 - y1) * (1 - np.cos(np.clip(v, 0, 1.2) * np.pi / 2)) - .016 * v); hem = lambda u: .30 * np.abs(2 * ((u * n + .5) % 1) - 1) ** 1.2
    ed = lambda q: (1 - q[:, 1]) * .21 * (1 - hem(q[:, 0])); cp = hoop('capelet', fabric(LINING, thread=lambda x: np.maximum(line(ed(x['uv']) - .007, .0036), line(ed(x['uv']) - .017, .0012)), threadc='c9952c', dye=False, dirt=0, fade=0), sh, prof, 169, 16, ex=X0, o=(0, OZ), thick=.010, relief=lambda q, p: weave(q[:, 0] * 1.3, q[:, 1] * .2, .0044, .0004) + .0014 * line(ed(q) - .007, .0036) + .003 * np.sin(q[:, 0] * 2 * np.pi * 7), hem=hem, folds=7, amp=.004, density=1.4, side=sd); add(cp)
    for i in range(n): o, s_ = hung(cp, i / n); add(chime(f'cbell{i}', s_, o + A(0, .004, 0), .0150, 240))
    # --- the collar itself: broad, buckled at the side, blunt spikes all round, one large bell in front ---
    cz = lambda p: (np.hypot(p[:, 0] / 1.06, p[:, 2] + .016) - .112 - .25 * np.maximum(1.565 - p[:, 1], 0)) * .95; cv = lambda p: p[:, 1] - 1.546 + .010 * np.cos(np.arctan2(p[:, 0], p[:, 2] + .016)); ang_ = lambda p: np.arctan2(p[:, 0], p[:, 2] + .014) * .108
    add(strap('dcollar', 'chest', cz, cv, .0265, lambda p: 0 * p[:, 0] - 1, (-.18, 1.49, -.19), (.18, 1.61, .17), COLLAR, 2400, stud=0, th=.0062, vox=.0052, dens=1.5)(ang_))
    for i in range(12):
        a = (i + .5) / 12 * 2 * np.pi; r = .1235; o = A(np.sin(a) * r * 1.06, 1.546 - .010 * np.cos(a), -.016 + np.cos(a) * r); d = norm(A(np.sin(a), .1, np.cos(a))); add(Piece(f'spike{i}', metal(base=BELL, wear=1.4, rough=.26), 'chest', lambda p: np.minimum(rcone(p, .0100, .0052, .020), ell(p, (.0125, .0050, .0125))), (-.016, -.008, -.016), (.016, .030, .016), .0034, 170, Frame(o, o + d, (0, 1, 0)), density=1.3))
    add(Piece('loop', metal(base=BELL), 'chest', lambda p: torus((p - A(0, 1.540, .150))[:, [0, 2, 1]], .0125, .0038), (-.03, 1.51, .12), (.03, 1.57, .18), .0032, 260, density=1.3)); add(bell('bigbell', 'chest', A(0, 1.541, .166), .030, metal(base=BELL, trimc='8a5a1c', orn=lambda l: np.maximum(line(l[:, 1] - .024, .0016, .001), line(l[:, 1] - .046, .0016, .001)), wear=1.2, rough=.28), up=(0, .66, -.75), tris=900, density=1.7))
    # --- shoulders: a cap of collar leather, and tongues of it hanging over the arm ---
    for c, g in SIDE.items():
        o = J['pad' + c] + A(g * .012, .010, 0); f = Frame(o, o + A(g * .80, -.60, 0), (0, 0, 1)); Q = lambda p, g=g: out(p, g); az = lambda p, Q=Q: np.arctan2(Q(p)[:, 2], Q(p)[:, 0] + .03)
        cap = lambda p, Q=Q: ell(Q(p) - A(-.034, .000, 0), (.150, .150, .152)); cc = lambda p, Q=Q: np.maximum(np.maximum(Q(p)[:, 1] - .052, -.12 - Q(p)[:, 1]), .008 - Q(p)[:, 0]); stu = lambda p, Q=Q, az=az, cc=cc: ss(.0064, .005, np.hypot((az(p) * .15 / .029 - np.round(az(p) * .15 / .029)) * .029, cc(p) + .017)) * (cc(p) < -.004)
        n_ = 7
        for i in range(n_):
            a0 = -1.28 + 2.56 * i / (n_ - 1); L_ = .150 + .020 * np.cos(a0); w_ = .046
            def fn(u, v, a0=a0, L_=L_, w_=w_, f=f, g=g, i=i):
                x = (u - .5) * w_ * (1 - .10 * v) * np.where(v > .80, np.sqrt(np.clip(1 - ((v - .80) / .215) ** 2, .02, 1)), 1); a = a0 + x / .150; r = .122 + .034 * v + .004 * (i % 2); y = .030 + L_ * v; return f.back(np.stack([-g * (np.cos(a) * r - .034), y, np.sin(a) * r], 1))
            tp = hide_uv2(COLLAR if i % 2 == 0 else COLLAR2, w_, L_); pc = Piece(f'tongue{i}{c}', tp, (lambda q, c=c: (['pad' + c, 'arm' + c], np.stack([1 - .75 * ss(.15, .85, q[:, 1]), .75 * ss(.15, .85, q[:, 1])], 1))), sheet=fn, res=(5, 12), thick=.0075, relief=lambda q, p, w_=w_, L_=L_: -.0014 * ss(.0022, .001, np.abs(np.minimum(np.minimum(q[:, 0], 1 - q[:, 0]) * w_, (1 - q[:, 1]) * L_ * .8) - .006)), density=1.35, flip=g > 0); add(pc)
            ob, s_ = hung(pc, .5, .97); add(chime(f'tbell{i}{c}', s_, ob + A(g * .002, .004, 0), .0145, 240))
        add(Piece('pcap' + c, hide(COLLAR, dark='1c0d08', orn=stu, ornc=BELL), 'pad' + c, lambda p, cap=cap, cc=cc: np.minimum(smax(shell(cap(p), .0065), cc(p), .005), roll(cap(p), cc(p), .0085)), (-.2, -.17, -.2), (.2, .10, .2), .0060, 2000, f, lambda p, stu=stu, cc=cc: .003 * stu(p) - .0014 * ss(.0022, .001, np.abs(cc(p) + .030)) + .002 * (noise(p, 30, 2, 4) - .5), density=1.25)); add(brass(f'pbrass{c}', 'pad' + c, f.back(A(-g * .116, -.004, 0)[None])[0], A(-g, 0, 0) @ f.R, .034, 'wheel'))
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .070, .058, fabric(WOOL, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.5, .078, 0), lambda u, v: .006 * np.sin(v * 74 + np.sin(u * 30) * .8) + weave(u, v, .0045, .0005), 1200)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .057, .042, fabric(LINING, dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .060, 0), lambda u, v: .004 * np.sin(v * 95 + np.sin(u * 40) * .8), 700))
        fe = limbf(b, 'fore' + c, 'hand' + c); th = lambda p: np.minimum(np.abs(((np.arctan2(p[:, 0], p[:, 2]) * .056 + p[:, 1] * .9) / .088 + .5) % 1 - .5), np.abs(((np.arctan2(p[:, 0], p[:, 2]) * .056 - p[:, 1] * .9) / .088 + .5) % 1 - .5)) * .088; add(Piece('thong' + c, hide(COLLAR2), b.limb_skin(['arm' + c, 'fore' + c]), lambda p, L=fe.L: smax(shell(rcone(p, .061, .046, L) - .002, .0045), np.maximum((th(p) - .0065) * .7, np.maximum(.055 - p[:, 1], p[:, 1] - L + .05)), .003), (-.09, .02, -.09), (.09, fe.L, .09), .0052, 1300, fe, density=1.1))
    return P


def hide_uv2(base, W, L):
    """leather for a tongue: sewn along its edge, a row of studs down its middle"""
    h = hide(base, dark='1c0d08')
    def f(x): q = x['uv']; c = h(dict(x, l=x['p'])); e = np.minimum(np.minimum(q[:, 0], 1 - q[:, 0]) * W, (1 - q[:, 1]) * L * .8); k = ss(.0020, .0011, np.abs(e - .006)) * (np.sin((q[:, 0] * W + q[:, 1] * L) * 420) > -.2); s = ss(.0056, .0042, np.hypot((q[:, 0] - .5) * W, (q[:, 1] * L / .034 - np.round(q[:, 1] * L / .034)) * .034)) * (q[:, 1] > .1) * (q[:, 1] < .86); col = mixc(mixc(c[0], hexc('d8b27a'), k * .8), hexc(BELL), s); return col, s, c[2] * (1 - s) + .3 * s, 0, 0
    return f


def beater_helm(b):
    """a hood with a long tail and a bell at the end of it, held by a dog's collar"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.716, -.012)
    hs = lambda p: smin(smin(smin(ell(p - H, (.112, .134, .140)), ell(p - A(0, 1.60, -.030), (.106, .095, .110)), .06), ell(p - A(0, 1.795, -.090), (.068, .066, .074)), .05), near(p, TL)[0] - .040 + 9 * (near(p, TL)[1] > .5), .04)
    TL = curve([(0, 1.800, -.080), (0, 1.838, -.165), (0, 1.790, -.238), (.006, 1.680, -.262), (.014, 1.545, -.262), (.018, 1.405, -.262), (.016, 1.290, -.268)], 40); hs0 = lambda p: smin(smin(ell(p - H, (.112, .134, .140)), ell(p - A(0, 1.60, -.030), (.106, .095, .110)), .06), ell(p - A(0, 1.805, -.085), (.062, .058, .070)), .05); hs = hs0
    op = lambda p: (np.hypot(p[:, 0] / .078, (p[:, 1] - 1.672) / .102) - 1) * .07; cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .012), 1.545 - p[:, 1])
    fold = lambda p: .005 * np.sin(np.arctan2(p[:, 1] - 1.62, -p[:, 2] + .06) * 9 + np.abs(p[:, 0]) * 24) * ss(.05, -.04, p[:, 2]) * .7 + .003 * (noise(p, 14, 2, 3) - .5) + .0015; th = lambda x: np.maximum(line(op(x['p']) - .011, .0050), line(op(x['p']) - .022, .0013)) * (x['p'][:, 2] > .0)
    add(Piece('hood', fabric(WOOL, accent=lambda x: ss(.0105, .009, np.abs(op(x['p']) - .012)) * (x['p'][:, 2] > 0), accentc=LINING, thread=lambda x: line(op(x['p']) - .024, .0014) * (x['p'][:, 2] > 0), threadc='7a5416', dirt=0, fade=0), 'head', lambda p: np.minimum(smax(shell(hs(p), .0060), cut(p), .005), roll(hs(p), cut(p), .0085)), (-.16, 1.51, -.21), (.16, 1.89, .17), .0054, 4000, None, lambda p: fold(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0045, .0005), density=1.35, cull=False))
    # the tail: twisted wool, swinging, bound three times
    sw = lambda p: (lambda t: (['head', 'tail0', 'tail1', 'tail2'], np.stack([1 - ss(.22, .42, t), ss(.22, .42, t) * (1 - ss(.45, .62, t)), ss(.45, .62, t) * (1 - ss(.68, .84, t)), ss(.68, .84, t)], 1)))(near(p, TL)[1]); tr = lambda t: .046 * (1 - t) ** 1.0 + .013 + .004 * np.sin(t * 9)
    def td(p): d, t, q = near(p, TL); return (d - tr(t)) * .85
    tw = lambda p: (lambda r: .0040 * np.sin(np.arctan2(p[:, 0] - r[2][:, 0], (p[:, 2] - r[2][:, 2]) + (p[:, 1] - r[2][:, 1])) * 3 + r[1] * 42) * ss(.05, .25, r[1]))(near(p, TL)); tie = lambda x: (lambda t: np.maximum.reduce([ss(.012, .010, np.abs(t - a)) for a in (.42, .66, .90)]))(near(x['p'], TL)[1])
    add(Piece('tail', fabric(WOOL, accent=tie, accentc=LINING, dirt=0, fade=0), sw, td, TL.min(0) - .07, TL.max(0) + .07, .0058, 1800, None, lambda p: tw(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0045, .0004) - .003 * tie(dict(p=p)), density=1.3)); e = TL[-1]; add(bell('tbell', lambda p: (['tail2'], np.ones((len(p), 1))), e + A(0, .004, 0), .0235, metal(base=BELL, trimc='8a5a1c', orn=lambda l: line(l[:, 1] - .036, .0014, .001), wear=1.2, rough=.28), tris=520, density=1.6))
    # the collar round the brow, buckled over one ear
    yb = lambda p: 1.772 - .014 * ss(.02, .13, p[:, 2]) - .020 * ss(-.02, -.13, p[:, 2]); u_ = lambda p: np.arctan2(p[:, 0], p[:, 2]) * .128
    add(strap('band', 'head', lambda p: hs(p) - .008, lambda p: p[:, 1] - yb(p), .0165, lambda p: 0 * p[:, 0] - 1, (-.17, 1.70, -.22), (.17, 1.83, .19), COLLAR, 2600, stud=.030, th=.0055, vox=.0048, dens=1.6)(u_)); s0 = A(.1330, 1.767, .012); add(buckle('bbuckle', 'head', s0, (1, .12, .15), (0, 1, 0), .023, .019))
    tz = np.linspace(.05, .22, 400)
    for i, x in enumerate((-.062, -.021, .021, .062)): z = tz[np.argmin(np.abs(hs(np.column_stack([0 * tz + x, 0 * tz + 1.748, tz])) - .010))]; add(chime(f'bbell{i}', 'head', A(x, 1.752 - .003 * (abs(x) > .04), z + .010), .0135, 260))
    # a strap under the chin
    cs = lambda p: p[:, 2] - .036 + .20 * (p[:, 1] - 1.66); add(strap('chin', 'head', lambda p: hs(p) - .006, cs, .0095, lambda p: np.maximum(p[:, 1] - 1.765, 1.552 - p[:, 1]), (-.17, 1.53, -.04), (.17, 1.79, .13), COLLAR2, 1000, stud=0, vox=.0048, dens=1.3)(u_))
    return swelled(P)


def beater_hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); gx = fh.to(G[None])[0]; k = 1.33; gl = hide('6b3d26', dark='1c0d08')
        def paint(x, gx=gx, g=g): l = (x['l'] - gx) / k; s = np.minimum.reduce([np.abs(l[:, 2] - z) for z in (.022, 0, -.022)]); st = ss(.0016, .0009, s) * (l[:, 1] < .012) * (l[:, 1] > -.075) * (-g * l[:, 0] > .02) * (np.sin(l[:, 1] * 900) > -.3); a = gl(x); pm = ss(.004, -.004, -g * l[:, 0]); c_ = mixc(a[0], hexc('4a2a1c') * (.8 + .4 * noise(x['p'], 30, 2, 3))[:, None], pm * .8); return mixc(c_, hexc('d8b27a'), st), 0, a[2], 0, 0
        add(hand('hand' + c, b, c, paint, k, tris=2200))
        # the cuff turned down in points, wool outside
        n = 7; hem = lambda u: .42 * np.abs(2 * ((u * n + .5) % 1) - 1) ** 1.1; ed = lambda q: (1 - q[:, 1]) * .115 * (1 - hem(q[:, 0]))
        def fn(u, v, fh=fh): a = u * 2 * np.pi; vv = v * (1 - hem(u)); r = .056 + .040 * np.maximum(vv, 0) ** .8; return fh.back(np.stack([np.sin(a) * r, -.028 - .118 * vv, np.cos(a) * r], 1))
        cf = Piece('cuff' + c, fabric(WOOL, accent=lambda x: ss(.0075, .006, np.abs(ed(x['uv']) - .005)), accentc=LINING, thread=lambda x: line(ed(x['uv']) - .018, .0013), threadc='7a5416', dirt=0, fade=0), 'hand' + c, sheet=fn, res=(85, 10), closed=True, thick=.0085, relief=lambda q, p: weave(q[:, 0] * .4, q[:, 1] * .12, .0045, .0005), density=1.45, flip=True); add(cf)
        for i in range(n): o, s_ = hung(cf, i / n); add(chime(f'cbell{i}{c}', 'hand' + c, o + A(0, .004, 0), .0120, 200))
        cs = lambda p: rcone(p + A(0, .06, 0), .066, .056, .055); add(strap('collar' + c, 'hand' + c, lambda p: cs(p) - .001, lambda p: p[:, 1] + .034, .0150, lambda p: 0 * p[:, 0] - 1, (-.1, -.065, -.1), (.1, .0, .1), COLLAR, 1300, stud=.026, frame=fh, vox=.0046, dens=1.5)(lambda p: np.arctan2(p[:, 0], p[:, 2]) * .060)); add(buckle('hbuckle' + c, 'hand' + c, fh.back(A(-g * .0700, -.034, .0)[None])[0], A(-g, 0, 0) @ fh.R, d, .021, .018))
    return P


def beater_legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.55
    bel = lambda p: (np.hypot(p[:, 0] / .204, (p[:, 2] - .004) / .170) - 1) * .186; al = lambda p: np.arctan2(p[:, 0], p[:, 2]) * .19
    add(strap('belt', b.trunk_skin(), lambda p: bel(p) + .02 * ss(1.02, 1.09, p[:, 1]), lambda p: p[:, 1] - 1.018, .033, lambda p: 0 * p[:, 0] - 1, (-.25, .95, -.22), (.25, 1.08, .22), COLLAR, 1900, stud=.040, th=.0080)(al)); add(buckle('buckle', 'pelvis', A(0, 1.018, .186), (0, 0, 1), (0, 1, 0), .043, .038))
    # a second collar slung low, with what a beater needs on it: a coiled leash, a pouch, a clapper of two boards
    lw = lambda p: p[:, 1] - .962 + .16 * p[:, 0]; add(strap('sling', lambda p: b.sk_skirt(np.column_stack([np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) % 1, np.full(len(p), .06)])), lambda p: (np.hypot(p[:, 0] / .222, (p[:, 2] - .002) / .190) - 1) * .20, lw, .0165, lambda p: 0 * p[:, 0] - 1, (-.27, .88, -.24), (.27, 1.03, .24), COLLAR2, 1700, stud=.034, th=.0070)(al)); tk = lambda u0: (lambda p: b.sk_skirt(np.column_stack([np.full(len(p), u0), np.clip((.965 - p[:, 1]) / .62, 0, 1)])))
    ro = A(.226, .845, .040); fr = Frame(ro, ro + A(.05, 1, 0), (1, -.05, .25))
    def coil(p):
        h = np.hypot(p[:, 0], p[:, 1] * .74); D = np.full(len(p), 9.)
        for r, z in ((.046, .004), (.059, .000), (.052, .016)): D = np.minimum(D, np.maximum(np.hypot((h - r) * 1.0, (p[:, 2] - z) * .8) - .0072, -9))
        return np.minimum(D, np.maximum(np.hypot(p[:, 0], (p[:, 2] - .008) * .9) - .021, np.abs(p[:, 1] - .062) - .013)) * .85
    add(Piece('leash', hide(COLLAR, dark='1c0d08', orn=lambda l: ss(.012, .0105, np.abs(l[:, 1] - .062)) * (np.abs(l[:, 0]) < .024) * .0), tk(.24), coil, (-.09, -.10, -.02), (.09, .10, .035), .0044, 1700, fr, lambda p: .0010 * np.sin(np.arctan2(p[:, 0], p[:, 1]) * 40), density=1.3)); add(Piece('snap', metal(base=BELL), tk(.24), lambda p: np.minimum(torus((p - A(.014, -.118, .010))[:, [0, 2, 1]], .0135, .0040), seg(p, A(.010, -.066, .008), A(.013, -.104, .010), .0052)), (-.02, -.15, -.01), (.045, -.05, .03), .0034, 420, fr, density=1.4))
    bo = A(-.214, .930, .058); fb = Frame(bo, bo + A(-.10, -1, .02), (-1, -.1, .35))
    for i, z in enumerate((-.008, .008)): add(Piece(f'clap{i}', hide(['b07d45', 'c4935a'][i], dark='3a2412', orn=lambda l: ss(.006, .0045, np.hypot(np.abs(l[:, 0]) - .022, l[:, 1] - .020)), ornc=BELL), tk(.78), lambda p, z=z, i=i: rbox(p - A(0, .098 - .006 * i, z) - (.05 * i * (p[:, 1] - .02))[:, None] * A(0, 0, 1), (.034, .086, .0052), .004) * .9, (-.05, -.01, -.03), (.05, .21, .04), .0044, 520, fb, lambda p: .0012 * np.sin(p[:, 0] * 380 + 3 * noise(p, 20, 2, 2)), density=1.2))
    add(Piece('clapcord', hide('2f3a20'), tk(.78), lambda p: np.minimum(torus((p - A(0, -.004, 0))[:, [0, 2, 1]], .014, .0038), rbox(p - A(0, .020, .0), (.030, .0035, .018), .003)), (-.05, -.03, -.03), (.05, .04, .03), .0036, 420, fb))
    u = panel('breech', b, fabric(LINING, dye=False, dirt=.3), 0, 1, 0, .46, folds=9, amp=.012, res=(97, 12), thick=.008, relief=lambda q, p: weave(q[:, 0] * circ, q[:, 1] * .3, .0045, .0005), density=.8); u.closed = True; add(u)
    # tails of the jerkin: long points, one ochre and one dark, a bell on each
    # laid like the feathers of a tail: ochre on top, green showing between
    T = [(.030, .155, .86, 0), (.135, .260, .80, 1), (.245, .375, .90, 0), (.360, .490, .98, 1), (.510, .640, .98, 0), (.625, .755, .90, 1), (.740, .865, .80, 0), (.845, .970, .86, 1)]
    for i, (u0, u1, v1, k) in enumerate(T):
        w = (u1 - u0) * circ * 1.1; H = .62 * v1; hem = lambda u: .52 * np.abs(2 * u - 1) ** 1.15
        def ed(q, H=H, w=w): return np.minimum((1 - q[:, 1]) * H * (1 - hem(q[:, 0])) * .62, np.minimum(q[:, 0], 1 - q[:, 0]) * w + .012)
        ac = lambda x, ed=ed: ss(.0085, .007, np.abs(ed(x['uv']) - .0055)); th = lambda x, ed=ed: line(ed(x['uv']) - .020, .0014)
        pc = panel(f'point{i}', b, fabric(LINING if k else WOOL, accent=ac, accentc=WOOL if k else LINING, thread=th, threadc='c9952c' if k else '7a5416', dye=not k, dirt=.35), u0, u1, 0, v1, hem=hem, lift=.020 + .009 * k, folds=1.2, amp=.007, res=(15, 24), thick=.0095, relief=lambda q, p, w=w, ed=ed: weave(q[:, 0] * w, q[:, 1] * .5, .0045, .0005) + .0012 * line(ed(q) - .020, .0014), density=1.15); add(pc); o, s_ = hung(pc, .5); add(chime(f'lbell{i}', s_, o + A(0, .005, 0), .0175, 320))
    for c, g in SIDE.items():
        F = fabric(LINING, dye=False, dirt=.3)
        add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .100, .070, F, b.limb_skin(['thigh' + c, 'shin' + c], .07), (.32, .106, .004), lambda u, v: .004 * np.sin(v * 46 + np.sin(u * 25)) + weave(u, v, .0045, .0004), 1000)); ft = limbf(b, 'thigh' + c, 'shin' + c)
        for j, y in enumerate((.215, .335)): add(strap(f'tstrap{j}{c}', 'thigh' + c, lambda p, ft=ft: rcone(p, .103, .072, ft.L) - .004, lambda p, y=y: p[:, 1] - y - .10 * p[:, 0] * (1 if y < .3 else -1), .0135, lambda p: 0 * p[:, 0] - 1, (-.13, y - .05, -.13), (.13, y + .05, .13), COLLAR, 900, stud=.032, frame=ft)(lambda p: np.arctan2(p[:, 0], p[:, 2]) * .09)); add(buckle(f'tbuckle{j}{c}', 'thigh' + c, ft.back(A(g * .020, y, .100 - .020 * j)[None])[0], A(g * .2, 0, 1) @ ft.R, A(0, 1, 0) @ ft.R, .020, .017))
    return P


def beater_boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .05, 0), .071, .057, .35), ell(p - A(0, .13, -.020), (.069, .11, .071)), .03); lac = lambda p: ss(.0030, .0018, np.abs(np.abs(((p[:, 1] - .14) / .046) % 1 - .5) * .046 - np.abs(p[:, 0]) * .62)) * (np.abs(p[:, 0]) < .030) * (p[:, 2] > 0) * (p[:, 1] > .14); gap = lambda p: ss(.0062, .0045, np.abs(p[:, 0])) * (p[:, 2] > 0) * (p[:, 1] > .12)
        h = hide('6b3d26', dark='1c0d08'); add(Piece('shaft' + c, (lambda x, lac=lac, gap=gap: (lambda c_: (mixc(mixc(c_[0], hexc('140a06'), gap(x['l']) * .9), hexc('d8b27a'), lac(x['l'])), 0, c_[2], 0, 0))(h(x))), b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .060 - p[:, 1], .006), (-.11, .03, -.12), (.11, .45, .11), .0060, 1700, fk, lambda p, lac=lac, gap=gap: .0032 * np.sin(p[:, 1] * 55 + np.sin(p[:, 0] * 45)) * ss(.22, .34, p[:, 1]) + .0026 * lac(p) - .0024 * gap(p), density=1.25))
        n = 7; hem = lambda u: .40 * np.abs(2 * ((u * n + .5) % 1) - 1) ** 1.1; ed = lambda q: (1 - q[:, 1]) * .13 * (1 - hem(q[:, 0]))
        def fn(u, v, fk=fk): a = u * 2 * np.pi; vv = v * (1 - hem(u)); r = .070 + .036 * np.sin(np.clip(vv * 1.5, 0, 1) * np.pi / 2) + .006 * vv; return fk.back(np.stack([np.sin(a) * r, .040 + .125 * vv - .018 * np.sin(np.clip(vv * 3, 0, 1) * np.pi), np.cos(a) * r], 1))
        cf = Piece('cuff' + c, fabric(WOOL, accent=lambda x: ss(.0080, .0065, np.abs(ed(x['uv']) - .0055)), accentc=LINING, thread=lambda x: line(ed(x['uv']) - .020, .0014), threadc='7a5416', dirt=.2, fade=0), 'shin' + c, sheet=fn, res=(85, 12), closed=True, thick=.009, relief=lambda q, p: weave(q[:, 0] * .55, q[:, 1] * .13, .0045, .0005), density=1.4, flip=False); add(cf)
        for i in range(n): o, s_ = hung(cf, i / n); add(chime(f'cbell{i}{c}', 'shin' + c, o + A(0, .004, 0), .0135, 220))
        k = 1.18; nail = lambda l, k=k: ss(.0050, .0040, np.hypot(((l[:, 2] / k + .04) / .024 - np.round((l[:, 2] / k + .04) / .024)) * .024, l[:, 1] / k - .012)); add(boot('boot' + c, b, c, hide('6b3d26', dark='1c0d08', orn=nail, ornc='9aa0a8'), k, False, tris=1500)); a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); bf = lambda p, k=k: (lambda q: smin(smin(ell(q - A(0, .038, .125), (.050, .043, .075)), ell(q - A(0, .05, .045), (.043, .052, .085)), .05), rcone(q - A(0, .06, -.008), .05, .056, .1), .035))(p / k) * k
        add(strap('astrap' + c, 'foot' + c, lambda p: bf(p) - .003, lambda p: (p[:, 1] - .122 - .34 * p[:, 2]) * .94, .0135, lambda p: 0 * p[:, 0] - 1, (-.1, .07, -.1), (.1, .19, .14), COLLAR, 1000, stud=.027, frame=fr)(lambda p: np.arctan2(p[:, 0], p[:, 2]) * .065)); add(strap('istrap' + c, 'foot' + c, lambda p: bf(p) - .003, lambda p: (p[:, 2] - .072 - .45 * (p[:, 1] - .05)) * .9, .0120, lambda p: .016 - p[:, 1], (-.09, .012, .0), (.09, .13, .17), COLLAR2, 700, stud=.024, frame=fr)(lambda p: p[:, 0])); o = fr.back(A(g * (1 if fr.R[0][0] > 0 else -1) * .072, .123, .004)[None])[0]; add(buckle('abuckle' + c, 'foot' + c, o, (g, .05, 0), (0, 1, 0), .020, .017))
        for i, a_ in enumerate((-.42, 0, .42)): q = A(np.sin(a_) * .062, .132, .010 + np.cos(a_) * .068); add(chime(f'abell{i}{c}', 'foot' + c, fr.back(q[None])[0], .0135, 220))
    return P


# =====================================================================================  bluebell
def petalp(uv, W, L, tip, base=VIOLET, edge=PALE, dye=True, dirt=0.):
    """wool for one petal: a dark vein down its middle, finer ones beside it, a pale edge. uv(x) -> across from the middle (m), 0..1 down; tip(q) = distance to the edge"""
    F = fabric(base, dye=dye, dirt=dirt, fade=.04)
    def f(x):
        X, v = uv(x); c = F(x); n = noise(x['p'], 40, 2, 3); e = tip(x); vn = np.maximum(ss(.0026, .0012, np.abs(X)), .55 * np.maximum.reduce([ss(.0016, .0007, np.abs(np.abs(X) - W * a * np.sin(np.clip(v, 0, 1) * np.pi * .8 + .25))) for a in (.16, .30)])) * ss(.0, .15, v); lt = ss(.35, 1.05, v) * .34; col = mixc(c[0], hexc(edge), lt + .0 * n); col = mixc(col, hexc(VEIN), vn * .75); k = ss(.0085, .0060, e); col = mixc(col, hexc(edge), k * .9); return col, 0, c[2], 0, c[4] * (1 - np.maximum(k * .9, vn * .75)) * (1 - lt * .6)
    return f


def curl(pc, amt=.03, frm=.72, up=.35, axis=lambda p: p * A(1, 0, 1), flat=1.):
    """the tips of petals roll outward and up"""
    f0 = pc.sheet
    def fn(u, v): p = f0(u, v); d = norm(axis(p)); t = np.clip((v - frm) / (1 - frm), 0, 1.2)[:, None] ** 1.7; return p + d * amt * t + A(0, 1, 0) * amt * up * t ** 2
    pc.sheet = fn; return pc


def birch(uv):
    """birch bark: white, papery, with short dark dashes across it. uv(x) -> along the dashes, across them"""
    def f(x):
        u, v = uv(x); q = np.column_stack([u, v, 0 * u]); n = noise(x['p'], 14, 3, 2); r = np.floor(v / .0052); h = np.abs(np.sin(r * 91.7 + np.floor(u / .032 + 3.1 * np.sin(r * 12.9)) * 47.3) * 43758.5) % 1; fx = np.abs((u / .032 + 3.1 * np.sin(r * 12.9)) % 1 - .5) * .032; dash = ss(.0105 * h + .002, .0105 * h, fx) * ss(.0016, .0009, np.abs(v / .0052 - r - .5) * .0052) * (h > .30); bl = ss(.66, .70, noise(q * A(1, 2.6, 1), 17, 2, 8)); c = hexc(BIRCH) * (.80 + .30 * n)[:, None]; c = mixc(c, hexc('d9b08a'), ss(.45, .75, noise(q * A(1, 4, 1), 26, 2, 5)) * .45); c = mixc(c, hexc('3a302a'), np.maximum(dash * .85, bl * .9)); c = mixc(c, hexc('7a5636'), ss(.12, .8, x['cav']) * .75); c = mixc(c, np.minimum(c * 1.2 + .05, 1), ss(.1, .6, x['edge']) * .5)
        if x.get('back') is not None: c = np.where(x['back'][:, None], hexc('c98a58') * (.75 + .4 * n)[:, None], c)
        return c, 0, .62 + .15 * n, 0, 0
    return f


def flower(name, skin, o, d, r=.022, base='6f66d6', tris=520):
    """one bluebell hanging from o along d, its six tips rolled back"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) + norm(np.asarray(d, float)), (0, .2, 1))
    def fn(p):
        q = p / r; h = np.hypot(q[:, 0], q[:, 2]); a = np.arctan2(q[:, 0], q[:, 2]); y = q[:, 1]; lob = .5 + .5 * np.cos(a * 6); R = .30 + .42 * ss(0, .7, y) + .10 * ss(.7, 1.7, y) + .75 * np.clip(y - 1.75, 0, 1) ** 1.3 * (.4 + .6 * lob); d_ = np.maximum(np.abs(h - R + .06) - .085, np.maximum(-.02 - y, y - 1.85 - .52 * lob)) * .72; d_ = np.minimum(d_, ell(q - A(0, .06, 0), (.36, .26, .36))); d_ = np.minimum(d_, seg(q, A(0, -.55, 0), A(0, .05, 0), .11)); return np.minimum(d_, seg(q, A(0, .2, 0), A(0, 1.75, 0), .07)) * r
    def paint(x): l = x['l'] / r; a = np.arctan2(l[:, 0], l[:, 2]); n = noise(x['p'], 60, 2, 1); k = ss(.4, 2.2, l[:, 1]); c = mixc(hexc(base), hexc(PALE), k * .65) * (.82 + .30 * n)[:, None]; c = mixc(c, hexc(VEIN), ss(.10, .04, np.abs(np.sin(a * 3))) * .5 * (1 - k)); c = mixc(c, hexc(VEIN) * .5, ss(.1, .8, x['cav']) * .7); g = ss(.16, .08, l[:, 1]); c = mixc(c, hexc(STEM) * (.75 + .4 * n)[:, None], g); c = mixc(c, hexc('f3e8a8'), ss(.14, .10, np.hypot(l[:, 0], l[:, 2])) * (l[:, 1] > .6)); return c, 0, .6, 0, 0
    return Piece(name, paint, skin, fn, A(-1.75, -.75, -1.75) * r, A(1.75, 2.75, 1.75) * r, max(.115 * r, .0025), tris, f, density=1.7, cull=False)


green = lambda dye=False, c=STEM: fabric(c, dye=dye, dirt=0, fade=.05)


def leafp(L, W):
    """a strap leaf: grooves along it, a paler keel"""
    F = fabric(STEM, dye=False, dirt=.2, fade=0)
    def f(x): q = x['uv']; c = F(x); X = (q[:, 0] - .5) * W; g = .5 + .5 * np.sin(X * 1100); col = c[0] * (.82 + .24 * g)[:, None]; col = mixc(col, hexc('c4d884'), np.maximum(ss(.0030, .0015, np.abs(X)), ss(.006, .004, np.minimum(q[:, 0], 1 - q[:, 0]) * W)) * .7); return mixc(col, hexc('3f5f2a'), ss(.25, 0, q[:, 1]) * .5), 0, .62, 0, 0
    return f


def bluebell_chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b, .002, .98, .97); sk = b.trunk_skin()
    add(Piece('shift', fabric('b9b4e6', dye=False, dirt=0, fade=0), sk, ts, (-.26, .84, -.2), (.26, 1.56, .2), .0085, 1500, None, lambda p: .0040 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 24 + np.sin(p[:, 1] * 14)) + weave(*cylc(p, R=.16), .0044, .0005)))
    # --- a bodice of birch bark, laced in front with green cord. Its edges are rolled, its upper edge dips like a petal ---
    bs = lambda p: ts(p) - .009; bc = lambda p: np.maximum.reduce([1.020 - p[:, 1] - .045 * np.cos(p[:, 0] * 14) * (p[:, 2] > 0), p[:, 1] - 1.372 + .30 * np.maximum(np.abs(p[:, 0]) - .09, 0) * (p[:, 2] > 0) - .030 * np.cos(np.clip(p[:, 0] / .10, -1, 1) * np.pi) * (p[:, 2] > 0) * -1, np.where(p[:, 2] > 0, .010 + .05 * np.maximum(p[:, 1] - 1.1, 0) - np.abs(p[:, 0]), -1), .086 - np.hypot(np.abs(p[:, 0]) - .235, p[:, 1] - 1.415)])
    uvb = lambda x: (np.arctan2(x['p'][:, 0], x['p'][:, 2]) * .15, x['p'][:, 1]); hole = lambda p: ss(.0055, .0042, np.hypot(np.abs(p[:, 0]) - .026 - .05 * np.maximum(p[:, 1] - 1.1, 0), ((p[:, 1] - 1.050) / .034 - np.round((p[:, 1] - 1.050) / .034)) * .034)) * (p[:, 2] > 0) * (p[:, 1] < 1.34)
    add(Piece('bark', (lambda F: (lambda x: (lambda c, k: (mixc(c[0], hexc(STEM) * .7, k), 0, c[2], 0, 0))(F(x), ss(.0030, .0018, np.abs(bc(x['p']) + .011)))))(birch(uvb)), sk, lambda p: np.minimum(smax(shell(bs(p), .0055), bc(p), .004), roll(bs(p), bc(p), .0070)), (-.27, .96, -.21), (.27, 1.46, .22), .0058, 3000, None, lambda p: .0022 * (noise(p * A(1, 3.4, 1), 22, 3, 4) - .5) - .0016 * ss(.0022, .001, np.abs(bc(p) + .011)) - .003 * hole(p), density=1.35))
    t = np.linspace(.05, .30, 400); zf = lambda x, y: t[np.argmin(np.abs(bs(np.column_stack([0 * t + x, 0 * t + y, t])) - .007))]; ys = [1.050 + .034 * i for i in range(9)]; LC = [(A(-.026, y, zf(-.026, y)), A(.026, y + .034, zf(.026, y + .034))) for y in ys[:-1]] + [(A(.026, y, zf(.026, y)), A(-.026, y + .034, zf(-.026, y + .034))) for y in ys[:-1]]
    add(Piece('lace', hide('8fb457', dark='33501f'), sk, lambda p: np.minimum.reduce([seg(p, a, c, .0034) for a, c in LC]), (-.05, 1.03, .09), (.05, 1.35, .22), .0038, 1200))
    # --- the mantle: three flowers, one over the other, six petals each ---
    sh = shoulders(); X0, OZ = 1.13, -.012; tiers = [(.140, .322, 1.462, 1.262, .080, VIOLET, 0.), (.115, .272, 1.505, 1.372, .094, '7a70da', .5), (.090, .206, 1.545, 1.452, .108, '9d95ea', 0.)]; N = 6
    for i, (r0, r1, y0, y1, sd, col, off) in enumerate(tiers):
        prof = lambda v, r0=r0, r1=r1, y0=y0, y1=y1: (r0 + (r1 - r0) * np.sin(np.clip(v, 0, 1.2) * np.pi / 2 * .88) ** 1.05, y0 - (y0 - y1) * (1 - np.cos(np.clip(v, 0, 1.2) * np.pi / 2)) - .012 * v); Hh = np.hypot(r1 - r0, y0 - y1) * 1.12; C_ = (r0 * .35 + r1 * .65) * 6.6; loc = lambda u, off=off: ((u * N + off + .5) % 1) - .5; hem = lambda u, loc=loc: .44 * np.abs(2 * loc(u)) ** 1.7
        ed = lambda q, hem=hem, Hh=Hh: (1 - q[:, 1]) * Hh * (1 - hem(q[:, 0])) * .8; pc = hoop(f'petals{i}', petalp(lambda x, loc=loc, C_=C_: (loc(x['uv'][:, 0]) * C_ / N, x['uv'][:, 1]), C_ / N, Hh, lambda x, ed=ed: ed(x['uv']), base=col), sh, prof, 145, 20, ex=X0, o=(0, OZ), thick=.0105, relief=lambda q, p, loc=loc, C_=C_: weave(q[:, 0] * C_, q[:, 1] * .2, .0044, .0004) - .0026 * ss(.0045, .0015, np.abs(loc(q[:, 0]) * C_ / N)) + .0045 * np.cos(loc(q[:, 0]) * 2 * np.pi) * ss(.1, .5, q[:, 1]), hem=hem, folds=0, amp=0, density=1.35, side=sd)
        f0 = pc.sheet
        def fn(u, v, f0=f0, loc=loc, off=off, i=i): p = f0(u, v); k = np.abs(2 * loc(u)); d = norm(p * A(1, 0, 1) - A(0, 0, OZ)); e = np.clip((v - .62) / .38, 0, 1.2) ** 1.8; return p + d * (.010 * (1 - k ** 2) * ss(0, .5, v) + (.034 - .006 * i) * e * (1 - .7 * k))[:, None] + A(0, 1, 0) * ((.026 - .004 * i) * e ** 1.5 * (1 - .8 * k))[:, None]
        pc.sheet = fn; add(pc)
    # the calyx: a green collar standing in points
    cx = hoop('calyx', green(), 'chest', lambda v: (.112 - .038 * np.clip(v, 0, 1.1) ** .7 + .020 * np.maximum(v - .55, 0) ** 1.3 * 2.2, 1.518 + .092 * v), 97, 12, o=(0, -.016), thick=.009, hem=lambda u: .42 * np.abs(2 * ((u * 8 + .5) % 1) - 1) ** 1.3, relief=lambda q, p: .0020 * np.sin(q[:, 0] * 2 * np.pi * 8 * 5) + .003 * np.cos(q[:, 0] * 2 * np.pi * 8), density=1.4); cx.flip = False; add(cx)
    # --- behind: four long strap leaves in place of a cloak ---
    for i, (u0, u1, v1, l_, s) in enumerate(((.30, .50, .92, .010, .3), (.50, .70, .92, .010, -.3), (.10, .32, .72, .028, .5), (.68, .90, .72, .028, -.5))):
        W = (u1 - u0) * .62; pt = lambda u, s=s: .60 * np.abs(2 * u - 1) ** 1.5; pc = panel(f'leaf{i}', b, leafp(1., W), u0, u1, .02, v1, 'cloak', hem=pt, lift=l_, folds=0, amp=0, res=(13, 34), thick=.0085, relief=lambda q, p, W=W: .0012 * np.sin((q[:, 0] - .5) * W * 1100) + .0025 * ss(.004, .001, np.abs(q[:, 0] - .5) * W), density=1.05, taper=.35); f0 = pc.sheet; pc.sheet = lambda u, v, f0=f0: f0(u, v) + A(0, 0, -1) * (.030 * (2 * u - 1) ** 2 * np.minimum(v * 2, 1) + .05 * np.clip(v - .75, 0, 1) ** 1.5)[:, None]; add(pc)
    # --- arms: a small bell for a sleeve, close pale wool under it, birch rings ---
    for c, g in SIDE.items():
        ab = limbf(b, 'arm' + c, 'fore' + c); hem = lambda u: .34 * np.abs(2 * ((u * 5 + .5) % 1) - 1) ** 1.6; L = ab.L
        def sl(u, v, ab=ab, L=L): a = u * 2 * np.pi; vv = np.maximum(v * (1 - hem(u)), 0); k = np.abs(2 * ((u * 5 + .5) % 1) - 1); e = np.clip((vv - .70) / .30, 0, 1.2) ** 1.7; r = .072 + .030 * np.sin(np.clip(vv * 1.25, 0, 1) * np.pi / 2) + .032 * e * (1 - .5 * k); return ab.back(np.stack([np.sin(a) * r, .040 + (L - .020) * vv * .98 - .010 * e, np.cos(a) * r], 1))
        ed = lambda q, L=L: (1 - q[:, 1]) * L * (1 - hem(q[:, 0])) * .8; loc = lambda u: ((u * 5 + .5) % 1) - .5; s_ = b.limb_skin(['arm' + c, 'fore' + c]); add(Piece('bell' + c, petalp(lambda x: (loc(x['uv'][:, 0]) * .11, x['uv'][:, 1]), .11, L, lambda x, ed=ed: ed(x['uv']), base='7a70da'), 'arm' + c, sheet=sl, res=(81, 14), closed=True, thick=.009, relief=lambda q, p: weave(q[:, 0] * .5, q[:, 1] * .26, .0044, .0004) - .0024 * ss(.0045, .0015, np.abs(loc(q[:, 0]) * .11)) + .004 * np.cos(loc(q[:, 0]) * 2 * np.pi) * ss(.1, .5, q[:, 1]), density=1.35, flip=True))
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .062, .052, fabric('b9b4e6', dye=False, dirt=0, fade=0), s_, (.62, .066, 0), lambda u, v: .003 * np.sin(v * 95 + np.sin(u * 40) * .8), 900)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .053, .041, fabric('b9b4e6', dye=False, dirt=0, fade=0), s_, (.40, .056, 0), lambda u, v: .003 * np.sin(v * 120 + np.sin(u * 40) * .8), 700))
        fe = limbf(b, 'fore' + c, 'hand' + c); spiral = lambda p: np.abs(((np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) + p[:, 1] / .085) % 1) - .5) * .085; add(Piece('vine' + c, hide('8fb457', dark='33501f'), b.limb_skin(['arm' + c, 'fore' + c]), lambda p, L=fe.L: smax(np.hypot(rcone(p, .057, .045, L) - .001, spiral(p)) - .0052, np.maximum(.045 - p[:, 1], p[:, 1] - L + .06), .003), (-.08, .03, -.08), (.08, fe.L, .08), .0044, 900, fe, density=1.2))
    # a sprig over the heart
    for i, (x, y, dx) in enumerate(((.070, 1.420, .25), (.098, 1.404, .55), (.054, 1.394, -.10))): add(flower(f'sprig{i}', sh, A(x, y, .196 + .014 * (i == 0)), A(dx, -1, .35), .0185))
    return P


def bluebell_helm(b):
    """a hat that hangs over the head like the flower over the moss. The stem bends back, and a bud nods at the end of it"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.712, -.012)
    hs = lambda p: smin(smin(ell(p - H, (.107, .129, .135)), ell(p - A(0, 1.60, -.030), (.097, .088, .099)), .06), ell(p - A(0, 1.690, -.085), (.074, .080, .066)), .05); op = lambda p: (np.hypot(p[:, 0] / .078, (p[:, 1] - 1.668) / .102) - 1) * .078; cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .010), 1.553 - p[:, 1]); fold = lambda p: .005 * np.sin(np.arctan2(p[:, 1] - 1.62, -p[:, 2] + .06) * 11 + np.abs(p[:, 0]) * 30) * ss(.03, -.06, p[:, 2]) * .7 + .002 * (noise(p, 18, 2, 3) - .5) + .0015
    add(Piece('hood', fabric('b9b4e6', accent=lambda x: ss(.0075, .006, np.abs(op(x['p']) - .009)) * (x['p'][:, 2] > 0), accentc=STEM, dye=False, dirt=0, fade=0), 'head', lambda p: np.minimum(smax(shell(hs(p), .0060), cut(p), .005), roll(hs(p), cut(p), .0085)), (-.15, 1.53, -.20), (.15, 1.86, .16), .0056, 3200, None, lambda p: fold(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0042, .0004), density=1.2, cull=False))
    # the flower, a little tipped to the back. u runs round it, v from the stalk down to the tips
    tl = norm(A(.03, 1, -.13)); fw = norm(A(0, 0, 1) - tl * tl[2]); O = A(0, 1.915, -.030); fc = Frame(O, O - tl, fw); N = 6; loc = lambda u: ((u * N) % 1) - .5; hem = lambda u: .30 * np.abs(2 * loc(u)) ** 1.7; HB = .172
    def body(u, v):
        a = u * 2 * np.pi; k = np.abs(2 * loc(u)); vv = np.maximum(v * (1 - hem(u)), 0); e = np.clip((vv - .60) / .40, 0, 1.2) ** 1.7; r = .026 + .100 * np.sin(np.clip(vv * 1.9, 0, 1) * np.pi / 2) ** .85 + .016 * ss(.4, .8, vv) + .006 * (1 - k ** 2) * ss(.1, .4, vv) + .066 * e * (1 - .45 * k); y = -.004 + HB * vv - .044 * e ** 1.6 * (1 - .6 * k); return fc.back(np.stack([np.sin(a) * r * .95, y, np.cos(a) * r * 1.13], 1))
    ed = lambda q: (1 - q[:, 1]) * HB * 1.25 * (1 - hem(q[:, 0])) * .8; pc = Piece('flower', petalp(lambda x: (loc(x['uv'][:, 0]) * .125, x['uv'][:, 1]), .125, HB, lambda x: ed(x['uv'])), 'head', sheet=body, res=(121, 26), closed=True, thick=.0105, relief=lambda q, p: weave(q[:, 0] * .8, q[:, 1] * .24, .0044, .0004) - .0030 * ss(.0050, .0018, np.abs(loc(q[:, 0]) * .125)) + .0042 * np.cos(loc(q[:, 0]) * 2 * np.pi) * ss(.1, .4, q[:, 1]), density=1.7, flip=False); add(pc)
    cx = Piece('calyx', green(), 'head', sheet=lambda u, v: (lambda a, vv: fc.back(np.stack([np.sin(a) * (.014 + .062 * np.sin(np.clip(vv * 1.2, 0, 1) * np.pi / 2)), -.016 + .066 * vv ** 1.4, np.cos(a) * (.014 + .070 * np.sin(np.clip(vv * 1.2, 0, 1) * np.pi / 2))], 1)))(u * 2 * np.pi, np.maximum(v * (1 - .50 * np.abs(2 * (((u * N + .5) % 1) - .5)) ** 1.3), 0)), res=(73, 10), closed=True, thick=.0095, relief=lambda q, p: .0022 * np.cos(q[:, 0] * 2 * np.pi * N * 3), density=1.6); add(cx)
    # a belt of birch bark between hood and petals
    # the stem and its bud: these swing
    SC = curve([O + tl * .004, O + A(.004, .050, -.020), O + A(.006, .088, -.075), O + A(.004, .078, -.140), O + A(0, .030, -.185), O + A(-.004, -.030, -.200)], 40); sw = lambda p: (lambda t: (['head', 'tail0', 'tail1', 'tail2'], np.stack([1 - ss(.25, .55, t), ss(.25, .55, t) * (1 - ss(.60, .78, t)), ss(.60, .78, t) * (1 - ss(.82, .97, t)), ss(.82, .97, t)], 1)))(near(p, SC)[1])
    add(Piece('stem', hide(STEM, dark='2c4418', rough=.62), sw, lambda p: (lambda r: (r[0] - (.0145 - .0070 * r[1])) * .95)(near(p, SC)), SC.min(0) - .03, SC.max(0) + .03, .0042, 900, None, lambda p: .0010 * np.sin(np.arctan2(p[:, 0], p[:, 1] + p[:, 2]) * 8), density=1.4)); e = SC[-1]; tb = lambda p: (['tail2'], np.ones((len(p), 1))); add(flower('bud', tb, e + A(0, -.006, 0), A(0, -1, -.15), .034, '6f66d6', 900))
    q = SC[24]; add(flower('bud2', lambda p: (['tail1'], np.ones((len(p), 1))), q + A(.012, -.012, 0), A(.55, -1, -.1), .022, '8a82e2', 560)); lf = Frame(SC[14], SC[14] + A(.10, .10, -.10), A(.3, 1, .3)); add(Piece('bract', green(), lambda p: (['head', 'tail0'], np.full((len(p), 2), .5)), sheet=lambda u, v: lf.back(np.stack([(u - .5) * .030 * np.sin(np.clip(v * .93 + .05, 0, 1) * np.pi) ** .7, v * .10, .010 * np.sin(v * 3) - .030 * (2 * u - 1) ** 2 * .2], 1)), res=(5, 10), thick=.004, density=1.4))
    return swelled(P)


def bluebell_hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); gl = fabric('5148a8', dye=False, dirt=0, fade=0); add(hand('hand' + c, b, c, gl, 1.24, tris=2000))
        # two turns of birch bark, the end of it standing off
        cs = lambda p: rcone(p + A(0, .128, 0), .076, .054, .122); az = lambda p, g=g: np.arctan2(-g * p[:, 0], p[:, 2]); r_ = lambda p: cs(p) - .0045 * ((az(p) + np.pi) / (2 * np.pi)); cc = lambda p: np.maximum(-.126 - .007 * np.sin(az(p) * 3 + 1) - p[:, 1], p[:, 1] + .006); uvb = lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .068, x['l'][:, 1])
        add(Piece('bark' + c, birch(uvb), 'hand' + c, lambda p, cc=cc, r_=r_: np.minimum(smax(shell(r_(p), .0048), cc(p), .003), roll(r_(p), cc(p), .0066)), (-.12, -.16, -.12), (.12, .02, .12), .0046, 2200, fh, lambda p: .0022 * (noise(p * A(1, 3.4, 1), 26, 3, 4) - .5), density=1.4, cull=False))
        def flap(u, v, g=g, fh=fh): a = -.55 + .75 * v; r = .072 + .034 * v ** 2; y = -.112 + .092 * u; return fh.back(np.stack([-g * np.sin(a) * r, y, np.cos(a) * r], 1))
        add(Piece('peel' + c, birch(lambda x: (x['uv'][:, 1] * .055, x['uv'][:, 0] * .092)), 'hand' + c, sheet=flap, res=(9, 9), thick=.0042, density=1.5, relief=lambda q, p: .0015 * (noise(np.stack([q[:, 1] * 2, q[:, 0] * 9, 0 * q[:, 0]], 1), 1, 3) - .5)))
        for y in (-.036, -.094): add(Piece(f'cord{y}{c}', hide('8fb457', dark='33501f'), 'hand' + c, lambda p, y=y, r_=r_: np.minimum(np.hypot(r_(p) - .006, p[:, 1] - y) - .0046, np.hypot(r_(p) - .006, p[:, 1] - y - .0085) - .0040), (-.1, y - .02, -.1), (.1, y + .025, .1), .0040, 900, fh, density=1.3))
        for i, a in enumerate((-.38, .22)): o = fh.back(A(-g * np.cos(a) * .080, -.092 + .008 * i, np.sin(a) * .080)[None])[0]; add(flower(f'fl{i}{c}', 'hand' + c, o, A(-g * .35, 1, .3 * a) @ fh.R, .0185, '8a82e2' if i else '6f66d6', 520))
    return P


def bluebell_legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.6
    for c, g in SIDE.items(): add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .092, .064, fabric('8f89cf', dye=False, dirt=.3), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.3, .097, .004), lambda u, v: .003 * np.sin(v * 60 + np.sin(u * 30)), 700))
    ut = lambda x: line((1 - x['uv'][:, 1]) * .70 - .034, .0016); u = panel('under', b, fabric('b9b4e6', accent=lambda x: ss(.010, .0085, np.abs((1 - x['uv'][:, 1]) * .70 - .012)), accentc=STEM, thread=ut, threadc='8fb457', dye=False, dirt=.35), 0, 1, 0, 1.10, hem=lambda u: .03 + .03 * np.abs(np.sin(u * 9 * np.pi)), folds=12, amp=.013, res=(161, 24), thick=.009, relief=lambda q, p: weave(q[:, 0] * circ, q[:, 1] * .7, .0046, .0005) + .003 * np.sin(q[:, 0] * 2 * np.pi * 48), density=1.); u.closed = True; add(u)
    # two flowers of six petals: the upper one hangs in the gaps of the lower one
    for ring, (v1, lft, col, off, w_) in enumerate(((.98, .026, VIOLET, 0., .196), (.70, .044, '7a70da', .5, .180))):
        for i in range(6):
            m = (i + off) / 6 + (.0833 if ring == 0 else 0); u0, u1 = m - w_ / 2, m + w_ / 2; w = w_ * circ * 1.1; H = .62 * v1; hem = lambda u: .46 * np.abs(2 * u - 1) ** 2.3; ed = lambda q, H=H, w=w: np.minimum((1 - q[:, 1]) * H * (1 - hem(q[:, 0])) * .8, np.minimum(q[:, 0], 1 - q[:, 0]) * w + .002)
            pc = panel(f'petal{ring}{i}', b, petalp(lambda x, w=w: ((x['uv'][:, 0] - .5) * w, x['uv'][:, 1]), w * .8, H, lambda x, ed=ed: ed(x['uv']), base=col, dirt=.25), u0, u1, 0, v1, hem=hem, lift=lft + .004 * (i % 2), folds=0, amp=0, res=(17, 26), thick=.0095, relief=lambda q, p, w=w: weave(q[:, 0] * w, q[:, 1] * .55, .0044, .0004) - .0026 * ss(.0050, .0018, np.abs(q[:, 0] - .5) * w), density=1.1); f0 = pc.sheet
            pc.sheet = lambda u, v, f0=f0, ring=ring: (lambda p, k, e: p + norm(p * A(1, 0, 1)) * (.016 * (1 - k ** 2) * ss(0, .4, v) + .052 * e * (1 - .5 * k))[:, None] + A(0, 1, 0) * (.030 * e ** 1.6)[:, None])(f0(u, v), np.abs(2 * u - 1), np.clip((v - .74) / .26, 0, 1.2) ** 1.7); add(pc)
    # leaves round the waist, and a sash of birch bark with a cord
    for i, (m, v1) in enumerate(((.09, .52), (.91, .58), (.30, .46), (.70, .46), (.50, .60))): W = .042 * circ; pc = panel(f'wleaf{i}', b, leafp(.3, W * 1.1), m - .021, m + .021, -.02, v1, hem=lambda u: .5 * np.abs(2 * u - 1) ** 1.6, lift=.066, res=(7, 18), thick=.0075, relief=lambda q, p, W=W: .0010 * np.sin((q[:, 0] - .5) * W * 1100), density=1.15); f0 = pc.sheet; pc.sheet = lambda u, v, f0=f0: f0(u, v) + (norm(f0(u, v) * A(1, 0, 1))) * (.040 * np.clip(v - .55, 0, 1) ** 1.5)[:, None]; add(pc)
    bel = lambda p: (np.hypot(p[:, 0] / .194, (p[:, 2] - .004) / .162) - 1) * .176; bb = lambda p: np.maximum(p[:, 1] - 1.058 + .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 5), .968 - p[:, 1]); add(Piece('band', birch(lambda x: (np.arctan2(x['p'][:, 0], x['p'][:, 2]) * .185, x['p'][:, 1])), b.trunk_skin(), lambda p: np.minimum(smax(shell(bel(p), .0070), bb(p), .004), roll(bel(p), bb(p), .0085)), (-.24, .94, -.21), (.24, 1.09, .21), .0060, 2000, None, lambda p: .0024 * (noise(p * A(1, 3.4, 1), 22, 3, 4) - .5), density=1.25))
    for y in (.995, 1.004, 1.030): add(Piece(f'wcord{y}', hide('8fb457', dark='33501f'), b.trunk_skin(), lambda p, y=y: np.hypot(bel(p) - .0085, p[:, 1] - y - .0) - .0050, (-.24, y - .02, -.21), (.24, y + .02, .21), .0048, 900, density=1.1))
    # a bunch of them at the hip, head down
    tk = lambda u0: (lambda p: b.sk_skirt(np.column_stack([np.full(len(p), u0), np.clip((.965 - p[:, 1]) / .62, 0, 1)])))
    for i, (x, y, z, dx, dz, r) in enumerate(((.172, .915, .128, .5, .6, .024), (.205, .880, .100, .7, .35, .022), (.150, .868, .158, .3, .8, .021), (.192, .835, .138, .55, .6, .020))): o = A(x, y, z); k0 = A(.150 + .004 * i, .990, .112); C = curve([k0, (k0 + o) / 2 + A(.022, .012, .022), o], 14); add(Piece(f'stalk{i}', hide(STEM, dark='2c4418'), tk(.14), lambda p, C=C: near(p, C)[0] - .0042, C.min(0) - .015, C.max(0) + .015, .0036, 260, density=1.1)); add(flower(f'hip{i}', tk(.14), o, A(dx * .5, -1, dz * .5), r, ['6f66d6', '8a82e2', '9d95ea', '7a70da'][i], 560))
    return P


def bluebell_boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .05, 0), .064, .049, .35), ell(p - A(0, .13, -.018), (.061, .11, .064)), .03); wool = fabric('5148a8', dye=False, dirt=.5, fade=0)
        add(Piece('shaft' + c, wool, b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .045 - p[:, 1], .006), (-.1, .02, -.11), (.1, .45, .1), .0060, 1200, fk, lambda p: .0034 * np.sin(p[:, 1] * 70 + np.sin(p[:, 0] * 45)) * ss(.20, .34, p[:, 1]) + weave(np.arctan2(p[:, 0], p[:, 2]) * .06, p[:, 1], .0046, .0005), density=1.1))
        # a guard of birch bark over the shin, bound with green cord
        gd = lambda p: lg(p) - .010; gc = lambda p: np.maximum.reduce([.100 - p[:, 1] - .022 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 1.6), p[:, 1] - .325, -p[:, 2] - .012]); add(Piece('guard' + c, birch(lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .070, x['l'][:, 1])), 'shin' + c, lambda p: np.minimum(smax(shell(gd(p), .0055), gc(p), .004), roll(gd(p), gc(p), .0072)), (-.11, .05, -.06), (.11, .35, .12), .0052, 1700, fk, lambda p: .0024 * (noise(p * A(1, 3.4, 1), 24, 3, 4) - .5), density=1.3))
        for y in (.150, .215, .280): add(Piece(f'bind{y}{c}', hide('8fb457', dark='33501f'), 'shin' + c, lambda p, y=y: np.hypot(np.where(p[:, 2] > -.02, gd(p) - .007, lg(p) - .002), p[:, 1] - y - .06 * p[:, 0]) - .0048, (-.11, y - .03, -.12), (.11, y + .03, .12), .0048, 700, fk, density=1.1))
        # the cuff: a flower turned upside down over the calf
        N = 6; loc = lambda u: ((u * N) % 1) - .5; hem = lambda u: .36 * np.abs(2 * loc(u)) ** 1.7
        def fn(u, v, fk=fk): a = u * 2 * np.pi; k = np.abs(2 * loc(u)); vv = np.maximum(v * (1 - hem(u)), 0); e = np.clip((vv - .62) / .38, 0, 1.2) ** 1.7; r = .064 + .030 * np.sin(np.clip(vv * 1.6, 0, 1) * np.pi / 2) + .005 * (1 - k ** 2) * ss(.1, .5, vv) + .034 * e * (1 - .5 * k); return fk.back(np.stack([np.sin(a) * r, .030 + .112 * vv - .022 * e ** 1.5, np.cos(a) * r], 1))
        ed = lambda q: (1 - q[:, 1]) * .125 * (1 - hem(q[:, 0])) * .8; add(Piece('cuff' + c, petalp(lambda x: (loc(x['uv'][:, 0]) * .095, x['uv'][:, 1]), .095, .12, lambda x: ed(x['uv'])), 'shin' + c, sheet=fn, res=(97, 14), closed=True, thick=.0095, relief=lambda q, p: weave(q[:, 0] * .55, q[:, 1] * .13, .0044, .0004) - .0024 * ss(.0045, .0015, np.abs(loc(q[:, 0]) * .095)) + .0035 * np.cos(loc(q[:, 0]) * 2 * np.pi) * ss(.1, .5, q[:, 1]), density=1.45))
        k = 1.14; add(boot('boot' + c, b, c, wool, k, False, tris=1500)); a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); bf = lambda p, k=k: (lambda q: smin(smin(ell(q - A(0, .038, .125), (.050, .043, .075)), ell(q - A(0, .05, .045), (.043, .052, .085)), .05), rcone(q - A(0, .06, -.008), .05, .056, .1), .035))(p / k) * k
        add(Piece('welt' + c, birch(lambda x: (x['l'][:, 2] + x['l'][:, 0], x['l'][:, 1] * 1.5)), (lambda p, c=c: (['foot' + c], np.ones((len(p), 1)))), lambda p: np.maximum(np.maximum(shell(bf(p) - .003, .0055), p[:, 1] - .038), np.maximum(.010 - p[:, 1], p[:, 2] - .125)), (-.09, .0, -.1), (.09, .06, .14), .0050, 900, fr, density=1.1))
        tc = curve([(0, .034, .215), (0, .044, .252), (0, .078, .272), (0, .098, .252)], 16); add(Piece('toe' + c, wool, 'toe' + c, lambda p: (lambda r: r[0] - (.0230 - .0165 * r[1]))(near(p, tc)), (-.05, .0, .17), (.05, .14, .31), .0048, 420, fr, density=1.1))
    return P


SIZE = dict(chest=2048, helm=1024, hands=1024, legs=1536, boots=1024)
if __name__ == '__main__':
    who, part = sys.argv[1:3]; OUT[0] = sys.argv[3] if len(sys.argv) > 3 else OUT[0]; b = HeroBody()
    save(f'{who}_{part}', globals()[f'{who}_{part}'](b), b, SIZE[part], bone='head' if part == 'helm' else None, meta=dict(skin=SKIN))
