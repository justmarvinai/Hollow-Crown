"""The Warden's first harness: the windhover, a small falcon that hangs over the barley.
Told three ways: shoulder plates laid like flight feathers, wings on the helmet, a cloak cut like a tail.

python warden.py chest|helm|hands|legs|boots|sword|shield [out] [size]
"""
from hero import *

ST, DK = '9fadc0', '77859a'


def featherplate(W, L, k=.0020):
    """relief and gilt outline for plates that carry chased feathers; uv(p) -> metres"""
    return lambda uv: (lambda p: k * feathers(*uv(p), W, L)[0]), lambda uv: (lambda p: np.maximum(feathers(*uv(p), W, L)[1] * .0, feathers(*uv(p), W, L)[2] * .85))


def chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    # --- padded coat and mail ---
    ts = torso(b); add(Piece('coat', fabric('26314a', dye=False, dirt=0), b.trunk_skin(), ts, (-.26, .84, -.2), (.26, 1.56, .2), .009, 1500, None, lambda p: quilt(*cylc(p, R=.16), .04, .005, 'channel')))
    nk = lambda p: (np.hypot(p[:, 0], (p[:, 2] + .012)) - .088 - .4 * np.maximum(1.565 - p[:, 1], 0) - 2.4 * np.maximum(1.5 - p[:, 1], 0)) * .8
    add(Piece('collar', mail('aab4c0'), lambda p: (['neck', 'chest'], np.stack([ss(1.48, 1.56, p[:, 1]), 1 - ss(1.48, 1.56, p[:, 1])], 1)), lambda p: smax(shell(nk(p), .006), np.maximum(1.47 - p[:, 1], p[:, 1] - 1.6), .006), (-.24, 1.44, -.22), (.24, 1.63, .22), .0068, 1200, None, lambda p: rings(*cylc(p, (0, 0, -.012), .12))))
    # --- breastplate: a deep chest, a hard waist, two wings rising from the keel ---
    bd = lambda p: smin(smin(smin(ell(p - A(0, 1.355, .014), (.205, .172, .146)), ell(p - A(0, 1.17, .016), (.146, .13, .118)), .07), ell(p - A(0, 1.30, .075), (.13, .125, .088)), .05), np.maximum(rbox(p - A(0, 1.27, .14), (.003, .17, .05), .003), ell(p - A(0, 1.27, .055), (.2, .2, .137))), .045)
    def bc(p): x, y = np.abs(p[:, 0]), p[:, 1]; return np.maximum(np.maximum(1.108 - .055 * np.exp(-(x / .06) ** 2) - y, .088 - np.hypot(x - .245, y - 1.445)), np.maximum(.10 - np.hypot(x, (y - 1.555) * .95), -.035 - p[:, 2]))
    wing = lambda p: fan(np.abs(p[:, 0]) - .006, p[:, 1] - 1.19, .20, 1.50, 5, .035, lambda t: .222 - .085 * t, .5)
    def born(p): o, i = wing(p); y = p[:, 1]; ch = np.maximum(line(y - 1.166 + .55 * np.abs(p[:, 0]), .0035), line(y - 1.150 + .55 * np.abs(p[:, 0]), .0016)) * (np.abs(p[:, 0]) < .115); return np.maximum(o * (bc(p) < -.014), ch) * (p[:, 2] > 0)
    add(plate('breast', 'chest', bd, bc, (-.26, 1.03, -.06), (.26, 1.55, .26), rim=.0095, vox=.006, tris=3000, orn=born, field=lambda p: wing(p)[1] * (bc(p) < -.014) * (p[:, 2] > 0), bump=lambda p: .0045 * wing(p)[1] * (bc(p) < -.014) * (p[:, 2] > 0), base=ST, density=1.25, width=.005))
    bk = lambda p: smin(ell(p - A(0, 1.345, -.03), (.2, .185, .135)), ell(p - A(0, 1.16, -.014), (.144, .13, .112)), .07); kc = lambda p: np.maximum(np.maximum(1.10 - p[:, 1], p[:, 1] - 1.50), np.maximum(p[:, 2] + .03, .086 - np.hypot(np.abs(p[:, 0]) - .245, p[:, 1] - 1.445)))
    add(plate('back', 'chest', bk, kc, (-.26, 1.05, -.22), (.26, 1.55, .02), vox=.008, tris=1000, base=DK, density=.7))
    # --- standing gorget ---
    gs = lambda p: (np.hypot(p[:, 0] * .96, p[:, 2] + .012) - .102 - .16 * np.maximum(1.60 - p[:, 1], 0) - 1.1 * np.maximum(1.515 - p[:, 1], 0)) * .8; gc = lambda p: np.maximum(p[:, 1] - 1.578 - .02 * ss(.02, -.1, p[:, 2]) + .02 * ss(0, .1, p[:, 2]), 1.500 - .012 * np.exp(-(p[:, 0] / .05) ** 2) * (p[:, 2] > 0) - p[:, 1])
    add(plate('gorget', 'chest', gs, gc, (-.24, 1.40, -.24), (.24, 1.64, .24), rim=.0075, tris=2000, orn=lambda p: scrolls(np.arctan2(p[:, 0], p[:, 2]) * .13, p[:, 1] - 1.540, .036, .0016) * (gc(p) < -.014), base=ST, density=1.2))
    # --- hoops round the waist ---
    for i in range(3):
        y = 1.118 - .036 * i; r = .137 + .013 * i; el = lambda p, r=r, y=y: (np.hypot(p[:, 0] / (r + .017), (p[:, 2] - .006) / (r - .012)) - 1) * r + (p[:, 1] - y) * .34; cc = lambda p, y=y: np.maximum(y - .027 - .006 * np.abs(np.cos(np.arctan2(p[:, 0], p[:, 2]) * 5)) - p[:, 1], p[:, 1] - y - .024)
        add(plate(f'fauld{i}', ['spine1', 'spine1', 'pelvis'][i], el, cc, (-.25, y - .06, -.23), (.25, y + .05, .23), rim=.0062, vox=.0062, tris=1400, base=ST, density=1.05))
    # --- shoulders: an enamelled cap, a wall by the neck, three rows of flight feathers ---
    for c, g in SIDE.items():
        big = 1.18 if c == 'L' else 1.02; o = J['pad' + c] + A(g * .012, .012, 0); f = Frame(o, o + A(g * .78, -.63, 0), (0, 0, 1)); Q = lambda p, big=big, g=g: out(p, g) / big
        cap = lambda p, Q=Q, big=big: ell(Q(p) - A(-.03, .005, 0), (.148, .142, .148)) * big; cu = lambda p, Q=Q, big=big: (lambda q: np.maximum(np.maximum(q[:, 1] - .052, -.105 - q[:, 1]), .012 - q[:, 0]))(Q(p)) * big
        arcp = lambda p, Q=Q: (lambda q: (np.arctan2(q[:, 2], q[:, 0] + .03) * .15, q[:, 1]))(Q(p))
        co = lambda p, arcp=arcp: (lambda u, v: np.maximum.reduce([line(v - .018 - .28 * np.abs(u), .0028), line(v + .012 - .28 * np.abs(u), .0028), line(v + .042 - .28 * np.abs(u), .0028)]) * (np.abs(u) < .16))(*arcp(p))
        add(plate('pcap' + c, 'pad' + c, cap, cu, A(-.19, -.16, -.2) * big, A(.19, .12, .2) * big, th=.006, rim=.0092, tris=2400, frame=f, orn=co, field=lambda p: np.ones(len(p)), base=ST, density=1.4, width=.004))
        for i in range(3):
            y0 = .030 + .050 * i; R = .158 - .009 * i; ls = lambda p, Q=Q, big=big, R=R, i=i: ell(Q(p) - A(-.034 - .008 * i, .005 + .034 * i, 0), (R, .15, R)) * big
            W = .052; lc = lambda p, Q=Q, big=big, y0=y0, i=i: (lambda q: (lambda a: np.maximum(np.maximum(q[:, 1] - y0 - .046 - .026 * np.sqrt(np.clip(1 - (2 * np.abs((a / W + .5 * i) - np.round(a / W + .5 * i))) ** 2, 0, 1)), y0 - q[:, 1]), .008 - q[:, 0]))(np.arctan2(q[:, 2], q[:, 0] + .03) * .15))(Q(p)) * big
            def orn(p, Q=Q, i=i): q = Q(p); a = np.arctan2(q[:, 2], q[:, 0] + .03) * .15 / W + .5 * i; return line((a - np.round(a)) * W, .0016)
            def bmp(p, Q=Q, i=i): q = Q(p); a = np.arctan2(q[:, 2], q[:, 0] + .03) * .15 / W + .5 * i; x = np.abs(a - np.round(a)); return -.004 * ss(.42, .5, x) + .0007 * np.sin((x * W - q[:, 1] * .8) / .0036 * np.pi)
            add(plate(f'pf{i}{c}', 'pad' + c if i < 2 else (lambda p, c=c: (['pad' + c, 'arm' + c], np.full((len(p), 2), .5))), ls, lc, A(-.2, -.02, -.2) * big, A(.2, .24, .2) * big, th=.0045, rim=.0056, tris=2400, frame=f, orn=orn, bump=bmp, base='aebccd', density=1.25, width=.0025))
        wl = lambda p, Q=Q, big=big: ell(Q(p) - A(-.03, .005, 0), (.182, .176, .182)) * big; wc = lambda p, Q=Q, big=big: (lambda q: np.maximum(np.maximum(np.abs(q[:, 1] + .062 + .02 * np.cos(np.arctan2(q[:, 2], q[:, 0]) * 1.5)) - .026, .052 - q[:, 0]), 0 * q[:, 0] - .1))(Q(p)) * big
        add(plate('wall' + c, 'pad' + c, wl, wc, A(-.22, -.16, -.22) * big, A(.22, .02, .22) * big, th=.005, rim=.0075, tris=1500, frame=f, orn=lambda p, Q=Q: scrolls(np.arctan2(Q(p)[:, 2], Q(p)[:, 0]) * .18, Q(p)[:, 1] + .064, .034, .0018) * (Q(p)[:, 0] > 0), base=ST, density=1.3))
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .074, .056, mail('9aa5b2'), b.limb_skin(['arm' + c, 'fore' + c]), (.35, .076, 0), rings, 1300)); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .056, .042, fabric('26314a', dye=False, dirt=0), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .06, 0), lambda u, v: quilt(v, u, .03, .004, 'channel'), 500))
    # --- capelet of cream feathers under the cloak's collar ---
    scal = lambda n: (lambda u: 1 - np.sqrt(np.clip(1 - (2 * np.abs(u * n - np.floor(u * n) - .5)) ** 2, 0, 1)))
    for i, (v1, col, lf) in enumerate(((.36, CREAM, .016), (.22, BLUE, .032))):
        n = 7 - i; hem = scal(n); rel = lambda q, p, n=n, v1=v1: .006 * np.sqrt(np.clip(1 - (2 * np.abs(q[:, 0] * n - np.floor(q[:, 0] * n) - .5)) ** 2, 0, 1)) + .0010 * np.sin((np.abs(q[:, 0] * n - np.floor(q[:, 0] * n) - .5) / n * .6 - q[:, 1] * v1 * .8) / .0042 * np.pi)
        th = lambda x, n=n, hem=hem, v1=v1: (lambda q, f: np.maximum(ss(.965 - .0, .985, q[:, 1]), ss(.0035, .002, f / n * .5) * (q[:, 1] < .93)))(x['uv'], np.abs(x['uv'][:, 0] * n - np.floor(x['uv'][:, 0] * n) - .5))
        add(panel(f'capelet{i}', b, fabric(col, thread=th, dye=col == BLUE, dirt=0, fade=0), .0, 1., -.035, v1, 'cloak', lift=lf, hem=lambda u, h=hem: .24 * h(u), res=(n * 12 + 1, 16), thick=.009, relief=rel, density=1.0))
    # --- cloak ---
    lob = lambda u: 1 - np.abs(np.sin(u * 5 * np.pi)) ** .55; hem = lambda u: .115 * lob(u) + .05 * (np.abs(u - .5) * 2) ** 2
    def cth(x):
        q = x['uv']; u, v = q[:, 0], q[:, 1]; L = 1 - hem(u); d = (1 - v) * L * 1.0; f = np.abs(u * 5 - np.floor(u * 5) - .5) / 5 * .8; return np.maximum(np.maximum(line(d - .012, .0075), line(d - .085, .003)), ss(.0040, .0025, f) * ss(.60, .66, v) * (d > .085))
    cac = lambda x: (lambda d: ss(.019, .021, d) * ss(.083, .081, d))((1 - x['uv'][:, 1]) * (1 - hem(x['uv'][:, 0])))
    def crel(q, p):
        u, v = q[:, 0], q[:, 1]; f = np.abs(u * 5 - np.floor(u * 5) - .5) / 5 * .8; L = 1 - hem(u); return weave(u * .8, v, .0042, .0004) + .007 * (noise(np.stack([u * 10, v * 1.5, 0 * u], 1), 1, 3) - .5) + .0012 * np.sin((f - v * .8) / .006 * np.pi) * ss(.45, .7, v) + .002 * line((1 - v) * L - .012, .0075)
    add(panel('cloak', b, fabric(BLUE, accent=cac, accentc=CREAM, thread=cth, dirt=.25), 0, 1, 0, 1., 'cloak', hem=hem, folds=3.5, amp=.03, res=(91, 44), thick=.007, relief=crel, density=1.05))
    def mantle(p):                                                      # rolled cloth round the neck
        a = np.arctan2(p[:, 0], p[:, 2] + .02); q = np.stack([np.hypot(p[:, 0] / 1.2, p[:, 2] + .022) - .15 - .012 * np.cos(a * 2), p[:, 1] - 1.505 + .05 * np.maximum(np.cos(a), 0) - .008 * np.sin(a * 3)], 1); f = .010 * np.sin(a * 9 + p[:, 1] * 55); return (np.hypot(q[:, 0], q[:, 1] * 1.05) - .036 - f * .5) * .8
    add(Piece('mantle', fabric(BLUE, dirt=0, fade=0), 'chest', lambda p: np.maximum(mantle(p), p[:, 2] - .115), (-.26, 1.4, -.26), (.26, 1.58, .13), .0075, 1500, None, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 23 + p[:, 1] * 90)))
    for g in (1, -1):                                                   # two brooches carry the cloak
        o = A(g * .148, 1.468, .108); f = Frame(o, o + A(0, 1, 0), (g * .45, .12, 1)); add(Piece(f'brooch{g}', metal(base=GILT, trimc=BLUE, wear=.7, orn=None, field=lambda l: ss(.0165, .0155, np.hypot(l[:, 0], l[:, 1])), fieldc=BLUE), 'chest', lambda p: np.minimum(smax(cylz(p, .029, .007), -cylz(p - A(0, 0, .008), .019, .005), .002), ell(p - A(0, 0, .003), (.0165, .0165, .008))), (-.04, -.04, -.02), (.04, .04, .02), .003, 520, f, lambda p: .0012 * beads(np.arctan2(p[:, 1], p[:, 0]) * .024, np.hypot(p[:, 0], p[:, 1]) - .024, .0095, .0035), density=1.6))
    return P


def legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    # --- belt, buckle, pouch ---
    bel = lambda p: (np.hypot(p[:, 0] / .204, (p[:, 2] - .006) / .172) - 1) * .185; dip = lambda p: 1.012 - .034 * np.minimum(np.abs(p[:, 0]) * 2 - .3, 1) * 0 - .02 * np.cos(np.arctan2(p[:, 0], p[:, 2]))
    add(Piece('belt', hide('5a3422', orn=lambda l: beads(np.arctan2(l[:, 0], l[:, 2]) * .185, l[:, 1] - dip(l), .034, .008)), 'pelvis', lambda p: smax(shell(bel(p), .0065), np.abs(p[:, 1] - dip(p)) - .025, .004), (-.24, .92, -.21), (.24, 1.08, .21), .006, 1100, None, lambda p: .0015 * ss(.003, .001, np.abs(np.abs(p[:, 1] - dip(p)) - .018)) + .003 * beads(np.arctan2(p[:, 0], p[:, 2]) * .185, p[:, 1] - dip(p), .034, .008), density=1.2))
    o = A(0, .990, .183); fb = Frame(o, o + A(0, 1, 0), (0, -.05, 1)); add(plate('buckle', 'pelvis', lambda p: p[:, 2] + .9 * np.hypot(p[:, 0], p[:, 1]) ** 2 - .008, lambda p: np.hypot(p[:, 0], p[:, 1]) - .044, (-.06, -.06, -.02), (.06, .06, .025), th=.005, rim=.0072, vox=.0035, tris=900, frame=fb, orn=lambda p: np.maximum(fan(np.abs(p[:, 0]), p[:, 1] + .024, .1, 1.5, 4, .008, lambda t: .052 - .02 * t)[0], line(np.hypot(p[:, 0], p[:, 1]) - .034, .0012)), field=lambda p: np.ones(len(p)), density=1.7, wear=.6))
    pc = A(-.186, .925, .07); add(Piece('pouch', hide('6a4128'), 'pelvis', lambda p: np.minimum(rbox((p - pc) @ RY(-1.15), (.046, .05, .03), .02), smax(rbox((p - pc - A(0, .02, 0)) @ RY(-1.15) - A(0, 0, .012), (.05, .034, .024), .012), -(p[:, 1] - pc[1] + .008), .01)), pc - .09, pc + .09, .0048, 520))
    # --- cloth: mail, then a split coat, then the tabard ---
    circ = .24 * 6.283; mhem = lambda u: .06 * np.abs(np.sin(u * 16 * np.pi))
    add(panel('mailskirt', b, mail('8f9aa8'), 0, 1, 0, .50, hem=mhem, folds=9, amp=.007, res=(129, 14), relief=lambda q, p: rings(q[:, 0] * circ, q[:, 1] * .31), thick=.008, density=.95)); P[-1].closed = True
    for i, (u0, u1, v1) in enumerate(((.135, .30, .80), (.70, .865, .80), (.32, .455, .74), (.545, .68, .74))):
        qh = lambda u: .10 * (2 * u - 1) ** 2; w = (u1 - u0) * circ * 1.15; th = lambda x, qh=qh, w=w, v1=v1: np.maximum(line((1 - x['uv'][:, 1]) * .5 - .010, .0055), line(np.minimum(x['uv'][:, 0], 1 - x['uv'][:, 0]) * w - .010, .0045))
        add(panel(f'coat{i}', b, fabric(CREAM, thread=th, dye=False, dirt=.35), u0, u1, 0, v1, hem=qh, lift=.010, folds=1.5, amp=.012, res=(25, 20), relief=lambda q, p, w=w: quilt(q[:, 0] * w, q[:, 1] * .48, .045, .004, 'channel'), density=.95))
    for i, (uc, v1) in enumerate(((0., .98), (.5, .90))):
        W, H = .235, .62 * v1; pt = lambda u: .16 * np.abs(2 * u - 1)
        def edge(q, H=H, W=W): return np.minimum(np.minimum(q[:, 0], 1 - q[:, 0]) * W * (1 + .35 * q[:, 1]), (1 - q[:, 1]) * H * (1 - pt(q[:, 0])))
        def xy(q, H=H, W=W): return (q[:, 0] - .5) * W * (1 + .35 * q[:, 1]), q[:, 1] * H * (1 - pt(q[:, 0]))
        def th(x, edge=edge, xy=xy, H=H): q = x['uv']; X, Y = xy(q); e = edge(q); o_, _ = fan(np.abs(X), -(Y - H * .52), .12, 1.7, 5, .012, lambda t: .115 - .05 * t); return np.maximum.reduce([line(e - .009, .0042), line(e - .0215, .0014), o_ * (e > .024) * 1.])
        def ac(x, edge=edge, xy=xy, H=H): q = x['uv']; X, Y = xy(q); k = np.zeros(len(q)); return np.maximum.reduce([ss(.013, .011, np.abs(Y - H * s - .5 * np.abs(X) * -1)) for s in (.70, .79)]) * (edge(q) > .024)
        add(panel(f'tabard{i}', b, fabric(BLUE, accent=ac, thread=th, dirt=.3), uc - .092, uc + .092, .0, v1, hem=pt, lift=.022, folds=1., amp=.008, res=(27, 26), thick=.010, relief=lambda q, p, H=H, W=W: weave(q[:, 0] * W, q[:, 1] * H, .0042, .0004) + .0018 * np.maximum(line(np.minimum(q[:, 0], 1 - q[:, 0]) * W - .009, .0042), 0), density=1.25, taper=-.25))
    # --- hip feathers and legs ---
    for c, g in SIDE.items():
        for i in range(3):                                              # tassets: three feathers down the outside of the thigh
            a0 = A(g * .190, 1.01 - .010 * i, .055 - .058 * i + .02); a1 = A(g * .262, .77 - .012 * i, .075 - .066 * i + .02); f = Frame(a0, a1, norm(A(g * 1.0, .2, .35 - .55 * i))); L = f.L + .02
            su = lambda p: p[:, 2] + 2.2 * p[:, 0] ** 2 - .012 + .10 * (p[:, 1] - .1) ** 2 * 4; cu = lambda p, L=L: np.maximum(np.abs(p[:, 0]) - .052 * np.sqrt(np.clip(1 - (np.clip(p[:, 1] - L * .55, 0, 1) / (L * .47)) ** 2, 0, 1)) - .001, np.maximum(-p[:, 1], p[:, 1] - L)) * .8
            add(plate(f'tasset{i}{c}', lambda p, c=c: (['pelvis', 'thigh' + c], np.stack([1 - ss(1.0, .84, p[:, 1]) * .8, ss(1.0, .84, p[:, 1]) * .8], 1)), su, cu, (-.07, -.02, -.05), (.07, L + .02, .04), th=.0045, rim=.0060, vox=.0055, tris=900, frame=f, orn=lambda p, L=L: line(p[:, 0], .0018) * (p[:, 1] < L * .92), bump=lambda p: .0009 * np.sin((np.abs(p[:, 0]) - p[:, 1] * .8) / .0042 * np.pi), base='aebccd', density=1.15, width=.003, cull=False))
        add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .098, .066, fabric('26314a', dye=False), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.3, .102, .004), None, 800)); ft = limbf(b, 'thigh' + c, 'shin' + c)
        cs = lambda p: smin(rcone(p - A(0, .1, .006), .106, .079, .27), np.maximum(rbox(p - A(0, .25, .1), (.002, .16, .03), .002), rcone(p, .13, .09, .4)), .035); cc = lambda p: np.maximum(np.maximum(.10 - p[:, 1], p[:, 1] - .372), -p[:, 2] - .035)
        add(plate('cuisse' + c, 'thigh' + c, cs, cc, (-.15, .05, -.14), (.15, .42, .17), rim=.0072, vox=.0066, tris=1500, frame=ft, orn=lambda p: np.maximum(line(p[:, 1] - .335 + .30 * np.abs(p[:, 0]), .0022), line(p[:, 1] - .315 + .30 * np.abs(p[:, 0]), .0011)) * (p[:, 2] > 0), base=ST, density=1.))
    return P


def boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); Q = lambda p, g=g: out(p, g)
        kn = lambda p: smin(ell(p - A(0, -.006, .018), (.078, .082, .078)), np.maximum(rbox(p - A(0, 0, .096), (.003, .066, .03), .003), ell(p, (.12, .1, .118))), .03); kc = lambda p: np.maximum(np.abs(p[:, 1] + .004 * np.cos(p[:, 0] * 40)) - .068, -p[:, 2] - .012)
        add(plate('poleyn' + c, 'shin' + c, kn, kc, (-.12, -.1, -.06), (.12, .1, .15), rim=.0074, vox=.0056, tris=1700, frame=fk, orn=lambda p: fan(np.abs(p[:, 0]), p[:, 1] + .055, .10, 1.2, 4, .02, lambda t: .115 - .03 * t)[0] * (p[:, 2] > .02), base=ST, density=1.25))
        for i in range(3):                                              # a small wing outside each knee
            a = .35 + .55 * i; o = A(-g * .074, .0, .0); d = A(-g * .42, -np.cos(a) * 1.0, -np.sin(a) * .95); f0 = Frame(o, o + d, (-g, 0, .2)); Lf = .098 - .012 * i; add(Piece(f'kw{i}{c}', metal(base=GILT, trimc=GILT), 'shin' + c, lambda p, f0=f0, Lf=Lf: ell(f0.to(p) - A(0, Lf * .5, -.002 * 1), (.0225, Lf * .58, .006)), (-.17, -.13, -.13), (.17, .13, .08), .0046, 420, fk, lambda p, f0=f0: (lambda q: -.0014 * line(q[:, 0], .0016) + .0008 * np.sin((np.abs(q[:, 0]) - q[:, 1] * .8) / .0036 * np.pi))(f0.to(p)), density=1.2))
        gr = lambda p: smin(smin(rcone(p - A(0, .06, 0), .074, .056, .33), ell(p - A(0, .14, -.022), (.069, .12, .072)), .03), np.maximum(rbox(p - A(0, .2, .068), (.0025, .17, .028), .002), rcone(p, .1, .074, .4)), .03); gc = lambda p: np.maximum(.052 - .02 * np.exp(-(p[:, 0] / .03) ** 2) * (p[:, 2] > 0) - p[:, 1], p[:, 1] - .375)
        def go(p): X = np.abs(p[:, 0]); y = p[:, 1]; fr = p[:, 2] > 0; return np.maximum.reduce([line(y - .115 - .45 * X, .0026) * fr, line(y - .135 - .45 * X, .0012) * fr, line(y - .325, .0022), scrolls(np.arctan2(p[:, 0], p[:, 2]) * .062, y - .347, .032, .0015)])
        add(plate('greave' + c, 'shin' + c, gr, gc, (-.11, .02, -.12), (.11, .41, .12), rim=.0074, vox=.0062, tris=1900, frame=fk, orn=go, field=lambda p: ss(.123, .125, p[:, 1] - .45 * np.abs(p[:, 0])) * ss(.0, .002, p[:, 2] - .012) * ss(.320, .318, p[:, 1]) * 0, base=ST, density=1.1))
        for y in (.16, .28): add(Piece(f'gstrap{y}{c}', hide('4a2e20'), 'shin' + c, lambda p, y=y: np.maximum(smax(shell(gr(p) - .003, .005), np.abs(p[:, 1] - y) - .010, .003), p[:, 2] + .012), (-.11, y - .03, -.12), (.11, y + .03, .02), .0055, 260, fk))
        k = 1.16; add(boot('boot' + c, b, c, hide('3a2a22'), k, False, tris=1000))
        a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d); jt = A(0, 0, .098 * k); ds = np.stack([np.cross(A(0, 1, 0), d), A(0, 1, 0), d]).T
        fs = lambda p, a=a, ds=ds, c=c: (['foot' + c, 'toe' + c], chain((p - A(a[0], 0, a[2])) @ ds, [(jt, A(0, 0, 1))], .05))
        base = lambda p, k=k: (lambda q: smin(smin(smin(ell(q - A(0, .032, .130), (.053, .044, .085)), ell(q - A(0, .022, .205), (.024, .022, .042)), .05), ell(q - A(0, .052, .045), (.047, .060, .09)), .05), rcone(q - A(0, .07, -.006), .052, .062, .1), .04))(p / k) * k
        for i in range(5):                                              # sabaton lames, overlapping toward the toe
            z0 = (.218 - .047 * i) * k; add(plate(f'sab{i}{c}', fs, lambda p, i=i: base(p) - .004 - .0016 * (4 - i), lambda p, z0=z0, i=i: np.maximum(np.maximum(z0 - .048 - p[:, 2] - .35 * np.maximum(p[:, 1] - .05, 0), p[:, 2] - z0 - .008 * np.cos(p[:, 0] * 40) - (.05 if i == 0 else 0)), .012 - p[:, 1]), (-.1, -.005, -.12), (.1, .17, .34), rim=.0052, vox=.0056, tris=720, frame=fr, base=ST, density=1.0, width=.002))
        add(plate('ankle' + c, 'foot' + c, lambda p: base(p) - .006, lambda p: np.maximum(np.maximum(p[:, 2] - .06, .03 - p[:, 1]), p[:, 1] - .165), (-.11, .0, -.12), (.11, .2, .1), rim=.006, vox=.006, tris=900, frame=fr, base=DK, density=.9))
    return P


def hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fe = limbf(b, 'fore' + c, 'hand' + c); L = fe.L
        el = lambda p: np.minimum(ell(p - A(0, 0, -.010), (.072, .070, .076)), ell(p - A(0, -.004, -.072), (.026, .036, .034))); ec = lambda p: np.maximum(np.abs(p[:, 1]) - .05, p[:, 2] - .034)
        add(plate('couter' + c, 'fore' + c, el, ec, (-.1, -.08, -.13), (.1, .08, .09), rim=.0064, vox=.0052, tris=1100, frame=fe, base=ST, density=1.1, orn=lambda p: fan(p[:, 1], -p[:, 2] - .02, -1.2, 1.2, 5, .02, .07)[0] * (np.abs(p[:, 0]) > .03)))
        va = lambda p: rcone(p - A(0, .055, 0), .076, .057, L - .07); vc = lambda p: np.maximum(.055 - p[:, 1], p[:, 1] - L + .0); add(plate('vambrace' + c, 'fore' + c, va, vc, (-.09, .02, -.09), (.09, L + .03, .09), solid=True, rim=.006, vox=.0056, tris=900, frame=fe, base=DK, density=.9))
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); cw = .034
        cs = lambda p: rcone(p + A(0, .13, 0), .098, .054, .125); N = 7                                             # flared cuff, scalloped like a wing's edge
        def cc(p): a = np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) * N; s = np.sqrt(np.clip(1 - (2 * np.abs(a - np.round(a))) ** 2, 0, 1)); return np.maximum(-.098 - .024 * s - p[:, 1], p[:, 1] + .002)
        def co(p): a = np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) * N; return np.maximum(line((a - np.round(a)) * .07, .0014) * (p[:, 1] < -.035), line(p[:, 1] + .030, .0024))
        add(plate('cuff' + c, 'hand' + c, cs, cc, (-.14, -.17, -.14), (.14, .02, .14), th=.004, rim=.0066, vox=.0054, tris=2200, frame=fh, orn=co, field=lambda p: ss(-.032, -.034, p[:, 1]), base=ST, density=1.3, cull=False))
        add(hand('hand' + c, b, c, hide('3a2a22'), 1.32)); gx = fh.to(G[None])[0]; k = 1.32
        def back(p, g=g, gx=gx): q = (p - gx) / k; return (rbox(q - A(-g * .036, -.030, 0), (.006, .045, .050), .006) + 9 * 0) * k
        add(plate('backp' + c, 'hand' + c, back, lambda p, gx=gx: np.full(len(p), -1.), gx + A(-.09, -.13, -.1), gx + A(.09, .05, .1), solid=True, rim=0, vox=.0044, tris=700, frame=fh, base=ST, density=1.2, orn=lambda p, g=g, gx=gx: (lambda q: fan(np.abs(q[:, 2]), q[:, 1] + .07, .05, 1.3, 3, .015, .082)[0])((p - gx) / k)))
        def kn(p, g=g, gx=gx):
            q = (p - gx) / k; D = np.full(len(p), 9.)
            for i in range(4): z = .033 - i * .0215; D = np.minimum(D, ell(q - A(-g * .034, .021, z), (.013, .017, .0120))); D = np.minimum(D, ell(q - A(-g * .024, .042, z), (.013, .013, .0112)))
            return D * k
        add(Piece('knuck' + c, metal(base='aebccd'), 'hand' + c, kn, gx + A(-.09, -.03, -.09), gx + A(.09, .1, .09), .0042, 1200, fh, density=1.2))
    return P


def helm(b):
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.714, -.004)
    hs = lambda p: smin(ell(p - H, (.108, .131, .134)), ell(p - A(0, 1.652, -.062), (.104, .066, .108)), .07); comb = lambda p: smin(hs(p), np.maximum(ell(p - H - A(0, .006, -.004), (.2, .150, .150)), np.abs(p[:, 0]) - .004), .03)
    brow = lambda x: 1.728 + .16 * x - .055 * np.exp(-(x / .011) ** 2); side = lambda y: .060 - .030 * ss(1.668, 1.640, y) * ss(1.592, 1.625, y) + .004 * ss(1.69, 1.72, y)
    def cut(p): x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; op = np.minimum(np.minimum(brow(x) - y, side(y) - x), z - .01); bot = 1.596 - .05 * ss(.03, .10, z) * 0 + .034 * ss(-.03, .06, z) * ss(1.7, 1.6, y) * 0 - .03 * ss(0, -.12, z) - y - .02 * ss(.02, .1, z); return np.maximum(op, bot)
    def orn(p): x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; bl = y - 1.775 - .03 * ss(0, .13, z); return np.maximum.reduce([ss(.0135, .012, np.abs(bl)) * 0 + line(np.abs(bl) - .0135, .0022), scrolls(np.arctan2(p[:, 0], p[:, 2]) * .118, bl, .034, .0017) * (np.abs(bl) < .0125), ss(.0065, .005, x) * (y > 1.79)])
    add(plate('skull', 'head', comb, cut, (-.17, 1.52, -.21), (.17, 1.9, .19), th=.0062, rim=.0078, vox=.0052, tris=4200, orn=orn, bump=lambda p: .0015 * (np.abs(p[:, 1] - 1.775 - .03 * ss(0, .13, p[:, 2])) < .0135), base=ST, density=1.5, width=.003, cull=False))
    # a beak over the brow
    add(Piece('beak', metal(base=GILT, trimc=GILT), 'head', lambda p: smin(ell(p - A(0, 1.752, .122), (.013, .034, .026)), ell(p - A(0, 1.722, .137), (.0085, .028, .013)), .02), (-.04, 1.67, .08), (.04, 1.81, .18), .0036, 700, None, lambda p: -.0012 * line(np.abs(p[:, 0]) - .007, .0009), density=1.7))
    # wings laid back along the head: three layers, longest on top
    for g in (1, -1):
        root = A(g * .104, 1.735, .045)
        for r in range(2):
            n = 5 - r
            for i in range(n):
                a = .30 + 1.05 * i / (n - 1) + .1 * r; Lf = (.235 - .055 * (i / (n - 1)) ** 1.0) * (1 if r == 0 else .62); d = A(g * (.62 + .16 * i / n), np.cos(a) * .95, -np.sin(a) * .92 - .10); o = root + A(g * (.004 + .011 * r), -.012 * i, -.022 * i); f0 = Frame(o, o + d, norm(A(g, -.35, .55))); W = .0235 - .001 * i
                def fe(p, f0=f0, Lf=Lf, W=W): q = f0.to(p); t = np.clip(q[:, 1] / Lf, 0, 1); bend = q[:, 0] + .030 * t * t * np.sign(1); w = W * np.sqrt(np.clip(1 - (np.clip(t - .55, 0, 1) / .46) ** 2, 0, 1)) + .0005; return np.maximum(np.maximum(np.hypot(np.maximum(np.abs(q[:, 0]) - w, 0), 0) + np.abs(q[:, 2] + .06 * q[:, 1] ** 2 * 0) - .0045 - .002 * (1 - np.abs(q[:, 0]) / (w + .001)), q[:, 1] - Lf), -q[:, 1]) * .8
                col = CREAM if r == 0 else GILT
                add(Piece(f'wing{g}{r}{i}', metal(base='dfe6ee' if r == 0 else GILT, trimc=GILT, orn=(lambda l, f0=f0, Lf=Lf, W=W: (lambda q, t: np.maximum(line(q[:, 0], .0018), ss(.0045, .003, W * np.sqrt(np.clip(1 - (np.clip(t - .55, 0, 1) / .46) ** 2, 0, 1)) - np.abs(q[:, 0]))))(f0.to(l), np.clip(f0.to(l)[:, 1] / Lf, 0, 1))) if r == 0 else None), 'head', fe, np.minimum(o, o + d * Lf) - .04, np.maximum(o, o + d * Lf) + .04, .0042, 420, None, lambda p, f0=f0: (lambda q: .0010 * np.sin((np.abs(q[:, 0]) - q[:, 1] * .8) / .0062 * np.pi))(f0.to(p)), density=1.5, cull=False))
        add(Piece(f'boss{g}', metal(base=GILT, field=lambda l, g=g: ss(.0145, .0135, np.hypot(l[:, 1] - 1.728, l[:, 2] - .048)), fieldc=BLUE), 'head', lambda p, g=g: np.minimum(cylx(p - A(g * .112, 1.728, .048), .025, .011), ell(p - A(g * .121, 1.728, .048), (.009, .0145, .0145))), A(g * .112, 1.728, .048) - .045, A(g * .112, 1.728, .048) + .045, .0034, 460, density=1.6))
    add(Piece('lining', hide('2a1c16'), 'head', lambda p: smax(hs(p) + .010, -np.minimum(np.minimum(brow(np.abs(p[:, 0])) - .004 - p[:, 1], .068 - np.abs(p[:, 0])), p[:, 2] - .0) * 0 + np.maximum(-(hs(p) + .016), cut(p) + .004), .003), (-.13, 1.56, -.16), (.13, 1.86, .15), .0065, 900, ao=1, density=.6, cull=False))
    return swelled(P)


def sword(b):
    """blade along +z, modelled round the grip"""
    d = norm(A(.56, -.80, .22)); d = norm(d - A(0, 0, d[2])); f = Frame(A(0, 0, 0), A(0, 0, 1), d * A(-1, 1, 1)); Br = dict(base=GILT, trimc=GILT)     # local: y = blade, z = edge
    def blade(p):
        y = p[:, 1]; t = np.clip((y - .10) / .92, 0, 1); w = (.050 * (1 - .30 * t) + .006 * np.exp(-((y - .16) / .05) ** 2)) * np.sqrt(np.clip((1.10 - y) / .20, 0, 1)) + .0005; e = np.abs(p[:, 2]); dia = (np.abs(p[:, 0]) * 3.4 + e - w) * .3; full = np.hypot(p[:, 0] - np.sign(p[:, 0]) * .0175, p[:, 2] * .8) - .0115; dia = np.maximum(dia, np.where(y < .66, -full, -1)); return np.maximum(dia, np.maximum(.07 - y, y - 1.10))
    run = lambda l: scrolls(l[:, 1] - .1, l[:, 2], .05, .0016) * (l[:, 1] < .56) * (l[:, 1] > .12) * (np.abs(l[:, 2]) < .012)
    def wing(p, s):
        D = np.full(len(p), 9.)
        for i in range(4): a = 1.42 - .26 * i; q0 = Frame(A(0, .045 + .012 * i, s * .02), A(0, .045 + .012 * i + np.cos(a), s * (.02 + np.sin(a))), (1, 0, 0)).to(p); Lf = .165 - .028 * i; D = smin(D, ell(q0 - A(0, Lf * .5, 0), (.0165, Lf * .56, .0125 - .0015 * i)), .004)
        return D
    S = [Piece('blade', metal(base='c6d0db', rough=.24, orn=run, wear=1.2, grad=0), 'gripR', blade, (-.02, .05, -.07), (.02, 1.12, .07), .0036, 1700, f, density=1.35, edge=.003),
         Piece('guard', metal(**Br), 'gripR', lambda p: np.minimum(np.minimum(wing(p, 1), wing(p, -1)), rbox(p - A(0, .055, 0), (.017, .022, .028), .01)), (-.04, .01, -.21), (.04, .16, .21), .0044, 1700, f, lambda p: .0010 * np.sin((np.abs(p[:, 2]) * .5 - p[:, 1]) / .0042 * np.pi), density=1.3),
         Piece('jewel', metal(base=GILT, field=lambda l: np.ones(len(l)), fieldc=BLUE), 'gripR', lambda p: ell(p - A(0, .058, 0), (.0225, .014, .014)), (-.04, .03, -.03), (.04, .09, .03), .003, 300, f, density=1.8),
         Piece('grip', hide('2c3c66', orn=lambda l: ss(.55, .8, np.sin(l[:, 1] * 330 + np.arctan2(l[:, 0], l[:, 2]))) * .9), 'gripR', lambda p: ell(p * A(1, .28, 1), (.0175, .031, .021)), (-.03, -.13, -.03), (.03, .13, .03), .005, 460, f, lambda p: .0018 * np.sin(p[:, 1] * 330 + np.arctan2(p[:, 0], p[:, 2]))),
         plate('pommel', 'gripR', lambda p: ell(p - A(0, -.138, 0), (.016, .036, .036)), lambda p: np.full(len(p), -1.), (-.03, -.19, -.05), (.03, -.09, .05), solid=True, rim=0, vox=.0042, tris=600, frame=f, base=GILT, orn=lambda p: fan(p[:, 2], -(p[:, 1] + .108), -1.1, 1.1, 5, .01, .062)[0] * 0, density=1.4)]
    save('sword', S, b, 640, bone=None) if 0 else forge('sword', S, [('gripR', None, A(0, 0, 0))], OUT[0], 640, dict(tip=1.1))


def shield(b):
    d = norm(A(.56, -.80, .22)); n = norm(np.cross(d, A(0, 0, 1))); n = n if n[0] > 0 else -n; f = Frame(n * .080, n * .080 + A(0, 0, 1), n)     # local: y = up, z = outward
    K = 1.13
    def edge(p): x, y = np.abs(p[:, 0]) / K, p[:, 1] / K + .02; top = y - .30 - .055 * np.exp(-(x / .055) ** 2) + .05 * np.sin(np.clip(x / .28, 0, 1) * np.pi) - .02 * ss(.2, .285, x); side = np.where(y > .02, x - .285 - .015 * ss(.2, .3, y), np.hypot(x + .33, y - .02) - .615); return np.maximum(top, side) * K * .9
    face = lambda p: p[:, 2] + .95 * p[:, 0] ** 2 + .25 * np.maximum(-p[:, 1], 0) ** 2 - .035
    wing = lambda p: fan(np.abs(p[:, 0]), p[:, 1] + .15, .06, 1.50, 7, .055, lambda t: .37 - .165 * t, .5)
    fr = lambda p: face(p) > .001
    def orn(p): e = edge(p); return np.maximum.reduce([wing(p)[0] * (e < -.052), line(e + .046, .0024), beads(ang2(p), e + .034, .022, .0062)]) * fr(p)
    def ang2(p): return np.arctan2(p[:, 0], p[:, 1] + .1) * .3
    fld = lambda p: ss(-.050, -.052, edge(p)) * (1 - wing(p)[1]) * fr(p)
    wood = lambda x: hide('5a3a22')(x)
    def paint(x):
        l = x['l']; c, m, r, g, d_ = metal(base='c3cdd8', orn=orn, field=fld, rough=.36)(x); w = wood(x); bk = (face(l) < -.002)[:, None]; c = np.where(bk, w[0], c); bk = bk[:, 0]; chip = ss(.66, .72, noise(l, 17, 3, 8) * .75 + .3 * noise(l, 60, 2, 3)) * (d_ > .5); return mixc(c, hexc('8d99a8'), chip), np.where(bk, 0, np.maximum(m, chip)), np.where(bk, .7, r), 0, np.where(bk, 0, d_ * (1 - chip))
    S = [Piece('board', paint, 'gripL', lambda p: smax(shell(face(p), .0095), edge(p), .006), (-.36, -.48, -.16), (.36, .42, .07), .0085, 2600, f, lambda p: .0035 * wing(p)[1] * fr(p) * (edge(p) < -.052) + .0022 * orn(p) + .0008 * wing(p)[1] * np.sin((np.hypot(p[:, 0], p[:, 1] + .15)) / .005 * np.pi) * 0, density=1.45, cull=False),
         Piece('rim', metal(base=GILT), 'gripL', lambda p: np.hypot(face(p), np.maximum(np.abs(edge(p)) - .012, 0)) - .0145, (-.37, -.5, -.18), (.37, .43, .08), .0072, 3600, f, lambda p: .0015 * rope(ang2(p), face(p), .024, .012), density=1.05),
         Piece('boss', metal(base=GILT, field=lambda l: ss(.029, .028, np.hypot(l[:, 0], l[:, 1] + .13)), fieldc=BLUE), 'gripL', lambda p: np.minimum(smax(ell(p - A(0, -.13, .024), (.062, .062, .036)), -(np.hypot(np.hypot(p[:, 0], p[:, 1] + .13) - .035, p[:, 2] - .06) - .010), .003), ell(p - A(0, -.13, .046), (.029, .029, .022))), (-.09, -.22, -.02), (.09, -.04, .09), .0048, 900, f, density=1.5),
         Piece('straps', hide(), 'gripL', lambda p: smax(shell(ell(p, (.085, .2, .105)), .005), np.maximum(np.abs(p[:, 1]) - .022, p[:, 2] + .005), .004), (-.11, -.05, -.13), (.11, .05, .02), .006, 400, f)]
    forge('shield', S, [('gripL', None, A(0, 0, 0))], OUT[0], 1024)


if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; b = HeroBody()
    if what in ('sword', 'shield'): globals()[what](b)
    else: save('warden_' + what, globals()[what](b), b, dict(chest=2048, helm=1024, hands=1024, legs=1536, boots=1024)[what], bone='head' if what == 'helm' else None)
