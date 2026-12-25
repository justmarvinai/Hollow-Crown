"""The Cantor's first vestments: bells. A stepped mantle that hangs like one, a gilt bell-wheel standing behind the
head, small bells along every hem, and a staff that carries the big one.

python cantor.py chest|helm|hands|legs|boots|staff [out]
"""
from hero import *

TL, CR, INK = TEAL, 'e9dcbc', '173a40'
band = lambda q, a, b, w: ss(a - .0015 / w, a + .0015 / w, q) * ss(b + .0015 / w, b - .0015 / w, q)


def lit(p, k=.35):
    """lies under something in the A-pose but not when the arm is raised: only a little of that shade is painted on"""
    p.ao = k; return p


def chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    ts = torso(b, .004, 1.02, .97)
    def brocade(x): p = x['p']; u, v = np.arctan2(p[:, 0], p[:, 2] + .01) * .15, p[:, 1]; a, c_ = u / .062, v / .085; i = np.round(c_); a = a - .5 * (i % 2); return rosette((a - np.round(a)) * .062, (c_ - i) * .085, .017)
    def rosette(x, y, R): r = np.hypot(x, y); a = np.arctan2(y, x); return np.maximum(ss(.0016, -.0004, r - R * (.55 + .45 * np.abs(np.cos(a * 3)))) * ss(R * .16, R * .26, r), ss(R * .15, R * .08, r)) * .9
    add(Piece('coat', fabric(CR, thread=brocade, dye=False, dirt=0, fade=0), b.trunk_skin(), ts, (-.26, .84, -.2), (.26, 1.56, .2), .0085, 2400, None, lambda p: weave(*cylc(p, R=.16), .004, .0004) + .0016 * brocade(dict(p=p)), density=1.1))
    # front of the coat: teal facings, gilt edges, a row of bell-shaped buttons
    fc = lambda p: np.abs(p[:, 0]) - .030 - .085 * ss(1.24, 1.46, p[:, 1]); fs = lambda p: ts(p) - .006
    add(Piece('facing', fabric(TL, thread=lambda x: np.maximum(line(fc(x['p']) + .010, .0045), scrolls(x['p'][:, 1], np.abs(x['p'][:, 0]) - .016 - .042 * ss(1.24, 1.46, x['p'][:, 1]), .042, .0016) * (fc(x['p']) < -.016)), dirt=0, fade=0), b.trunk_skin(), lambda p: smax(shell(fs(p), .004), np.maximum(fc(p), np.maximum(-p[:, 2], 1.0 - p[:, 1])), .004), (-.18, .95, .0), (.18, 1.52, .22), .0062, 1500, None, lambda p: .0014 * line(fc(p) + .010, .0045), density=1.35))
    for i in range(6): y = 1.085 + .052 * i; z = .165; pz = 0
    for i in range(5):
        y = 1.09 + .055 * i; t = np.linspace(.05, .25, 400); q = np.column_stack([0 * t, 0 * t + y, t]); z = t[np.argmin(np.abs(ts(q) - .012))]; add(Piece(f'btn{i}', metal(base=GILT), b.trunk_skin(), lambda p, y=y, z=z: ell(p - A(0, y, z), (.0115, .0115, .008)), A(-.02, y - .02, z - .02), A(.02, y + .02, z + .02), .003, 180, density=1.5))
    # --- the mantle: three tiers like the steps of a bell ---
    scallop = lambda n, d: (lambda u: d * (1 - np.abs(np.sin(u * n * np.pi)) ** .6)); sk0 = shoulders()
    def flap(p):                                                          # the lowest tier lies on the upper arms, so its sides go where they go
        w = ss(.13, .25, np.abs(p[:, 0])) * .8; a = ss(.23, .36, np.abs(p[:, 0])) * .62; l = p[:, 0] > 0; return ['chest', 'padL', 'padR', 'armL', 'armR'], np.stack([1 - w, w * (1 - a) * l, w * (1 - a) * ~l, w * a * l, w * a * ~l], 1)
    tiers = [(.175, .325, 1.452, 1.285, TL, 16, .055), (.140, .280, 1.500, 1.408, CR, 14, .06), (.105, .228, 1.540, 1.488, TL, 12, .07)]   # each tier clears the one below by a centimetre all the way round
    for i, (r0, r1, y0, y1, col, n, hd) in enumerate(tiers):
        C_ = (r1 + .02) * 6.0; H_ = np.hypot(r1 - r0, y0 - y1); hem = scallop(n, hd / H_ * .45); sk = flap if i == 0 else sk0; prof = lambda v, r0=r0, r1=r1, y0=y0, y1=y1: (r0 + (r1 - r0) * np.sin(np.clip(v, 0, 1.2) * np.pi / 2 * .92) ** 1.1, y0 - (y0 - y1) * (1 - np.cos(np.clip(v, 0, 1.2) * np.pi / 2)) - .010 * v)
        def th(x, hem=hem, C_=C_, H_=H_, n=n): q = x['uv']; d = (1 - q[:, 1]) * H_ * (1 - hem(q[:, 0])); return np.maximum.reduce([line(d - .008, .0065), line(d - .024, .0016), scrolls(q[:, 0] * C_, d - .045, C_ / n / 2, .0024) * band(d, .027, .066, 1), line(d - .069, .0016)])
        rl = lambda q, p, th=th, C_=C_, H_=H_: weave(q[:, 0] * C_, q[:, 1] * H_, .0042, .0004) + .0018 * th(dict(uv=q))
        add((lambda q: lit(q, .3) if i == 0 else q)(hoop(f'tier{i}', fabric(col, thread=th, dye=col == TL, dirt=0, fade=0), sk, prof, 129, 16, ex=1.13 + .06 * (i == 0), o=(0, -.012), thick=.010, relief=rl, hem=hem, folds=9 - i, amp=.004, density=1.2, side=(.088, .098, .110)[i])))
        for k in range(n):                                              # a bell at every point of the lowest tier
            if i: continue
            u = (k + .5) / n; r, y = prof(np.array([1. - hem(np.array([u]))[0]])); th_ = u * 2 * np.pi; o = A(np.sin(th_) * (r[0] + .002) * 1.19, y[0] - .002 + .088 * np.sin(th_) ** 2 * np.sin((1 - hem(np.array([u]))[0]) * 2.2), np.cos(th_) * (r[0] + .002) - .012); add(bell(f'tb{k}', sk, o, .0135, tris=420, density=2.6))
    # --- high collar, open at the throat ---
    cp = lambda v: (.098 + .055 * np.maximum(v, 0) ** 1.6, 1.500 + .118 * v); ch = lambda u: .55 * (np.abs(u - .5) * 2) ** 3
    cth = lambda x: (lambda q: np.maximum.reduce([line((1 - q[:, 1]) * .12 * (1 - ch(q[:, 0])) - .007, .0055), scrolls(q[:, 0] * .62, q[:, 1] * .118 * (1 - ch(q[:, 0])) - .052, .05, .0022) * band(q[:, 1], .2, .8, .12), line(np.minimum(q[:, 0], 1 - q[:, 0]) * .62 - .007, .0045)]))(x['uv'])
    add(hoop('collar', fabric(TL, thread=cth, dirt=0, fade=0), 'chest', cp, 65, 14, ex=1.02, o=(0, -.02), thick=.010, relief=lambda q, p: .002 * cth(dict(uv=q)), hem=ch, open_=.62, density=1.5))
    add(hoop('shirt', fabric('f0e6cf', dye=False, dirt=0, fade=0), 'chest', lambda v: (.066 + .018 * (1 - v), 1.47 + .066 * v), 49, 8, o=(0, -.022), thick=.008, density=.9))
    # --- the wheel ---
    W = A(0, 1.640, -.205); fw = Frame(W, W + A(0, 1, -.12), (0, .12, 1)); R = .235
    def wheel(p):
        r = np.hypot(p[:, 0], p[:, 1]); a = np.arctan2(p[:, 0], p[:, 1]); D = np.hypot(np.maximum(np.abs(r - R) - .011, 0), np.maximum(np.abs(p[:, 2]) - .004, 0)) - .0055; D = np.minimum(D, np.hypot(r - R + .046, p[:, 2]) - .0052); n = 16; s = a / (2 * np.pi) * n; f = (s - np.round(s)) * 2 * np.pi / n; x = r * np.sin(f); y = r * np.cos(f); D = np.minimum(D, np.maximum(np.hypot(x, p[:, 2]) - .0045, np.maximum(R - .05 - y, y - R + .005))); big = np.round(s) % 4 == 0
        D = np.minimum(D, np.where(big | True, np.hypot(np.hypot(x, (y - R - .026 - .010 * big) * .72), p[:, 2] * 1.6) - .0105 - .006 * big, 9)); return D * .85
    add(Piece('wheel', metal(base=GILT, trimc='f2cf78', orn=lambda l: rope(np.arctan2(l[:, 0], l[:, 1]) * R, np.hypot(l[:, 0], l[:, 1]) - R, .022, .010) * .0 + line(np.hypot(l[:, 0], l[:, 1]) - R, .0035)), 'chest', wheel, (-.32, -.32, -.03), (.32, .32, .03), .0050, 7000, fw, lambda p: -.0016 * line(np.hypot(p[:, 0], p[:, 1]) - R, .0035), density=1.1))
    add(Piece('stem', metal(base=GILT), 'chest', lambda p: np.minimum(np.minimum(seg(p, A(0, 1.36, -.150), A(0, 1.44, -.190), .013, .011), seg(p, A(0, 1.44, -.190), A(-.055, 1.468, -.186), .010, .007)), seg(p, A(0, 1.44, -.190), A(.055, 1.468, -.186), .010, .007)), (-.09, 1.32, -.23), (.09, 1.5, -.11), .0052, 700))
    # --- arms: fitted cream sleeves, then the great bell of the outer sleeve ---
    for c, g in SIDE.items():
        add(lit(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .058, .053, fabric(CR, dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.45, .064, 0), lambda u, v: weave(u, v, .004, .0004) + .003 * np.sin(v * 95 + np.sin(u * 40) * .7), 900))); add(limb('under' + c, b, 'fore' + c, 'hand' + c, .053, .038, fabric(CR, dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .056, 0), lambda u, v: .0028 * np.sin(v * 120 + np.sin(u * 40) * .7), 500))
        L = np.linalg.norm(J['hand' + c] - J['fore' + c]); hs = lambda u: .05 * np.sin(u * 2 * np.pi * 2)
        for k, (r0, r1, l0, l1, col, nm) in enumerate(((.074, .128, -.105, L - .015, TL, 'bellsleeve'), (.062, .098, -.03, L + .008, CR, 'insleeve'))):
            tw = lambda x, r1=r1, l0=l0, l1=l1, k=k: (lambda q, d: np.maximum.reduce([line(d - .008, .0062), line(d - .023, .0016), (scrolls(q[:, 0] * r1 * 6.28, d - .045, r1 * 6.28 / 12, .0024) * band(d, .026, .065, 1) if k == 0 else 0 * d), line(d - .068, .0016) * (k == 0)]))(x['uv'], (1 - x['uv'][:, 1]) * (l1 - l0))
            add(sleeve(nm + c, b, c, b.limb_skin(['arm' + c, 'fore' + c]), fabric(col, thread=tw, dye=k == 0, dirt=0, fade=0), 'fore' + c, 'hand' + c, r0, r1, l0, l1, droop=.045 - .02 * k, nu=57, nv=14, thick=.008, relief=lambda q, p, tw=tw: .0018 * tw(dict(uv=q)) + weave(q[:, 0] * .7, q[:, 1] * .3, .004, .0004), folds=5, amp=.006, density=1.15))
        ab = Frame(J['arm' + c], J['fore' + c], (0, 0, 1)); add(plate('armband' + c, 'arm' + c, lambda p: rcone(p, .076, .064, ab.L), lambda p: np.abs(p[:, 1] - .20) - .022, (-.1, .15, -.1), (.1, .25, .1), th=.004, rim=.0058, vox=.005, tris=800, frame=ab, base=GILT, field=lambda p: 1 - beads(np.arctan2(p[:, 0], p[:, 2]) * .07, p[:, 1] - .2, .022, .007), fieldc=TL, density=1.1))
    return P


def legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.65
    for c, g in SIDE.items(): add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .092, .062, fabric('2f6f6b', dirt=.3), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.3, .096, .004), None, 700))
    # under-robe: cream, long, deep folds
    ut = lambda x: np.maximum(line((1 - x['uv'][:, 1]) * .80 - .012, .0075), line((1 - x['uv'][:, 1]) * .80 - .030, .0018))
    u = panel('robe', b, fabric(CR, thread=ut, dye=False, dirt=.45), 0, 1, 0, 1.30, folds=13, amp=.013, res=(161, 26), thick=.009, relief=lambda q, p: weave(q[:, 0] * circ, q[:, 1] * .8, .0045, .0004) + .0015 * ut(dict(uv=q)) + .003 * np.sin(q[:, 0] * 2 * np.pi * 52), density=1.); u.closed = True; add(u)
    # over-robe: four teal panels, longer behind
    for i, (u0, u1, v1, tp) in enumerate(((.055, .285, 1.02, 0), (.715, .945, 1.02, 0), (.30, .495, 1.16, 1), (.505, .70, 1.16, 1))):
        w = (u1 - u0) * circ; H = .62 * v1; hem = lambda u, i=i: .10 * ((1 - u) if i % 2 == 0 else u) if i < 2 else .05 * np.abs(2 * u - 1)
        def th(x, w=w, H=H, hem=hem): q = x['uv']; d = (1 - q[:, 1]) * H * (1 - hem(q[:, 0])); e = np.minimum(q[:, 0], 1 - q[:, 0]) * w; m = np.minimum(d, e); return np.maximum.reduce([line(m - .009, .0068), line(m - .026, .0017), scrolls(q[:, 0] * w - w / 2, d - .055, .062, .0028) * (d > .031) * (d < .081) * (e > .030), line(d - .084, .0017) * (e > .027), scrolls((1 - q[:, 1]) * H, e - .047, .05, .0020) * 0])
        add(panel(f'over{i}', b, fabric(TL, thread=th, dirt=.35), u0, u1, 0, v1, hem=hem, lift=.034, folds=2.5, amp=.012, res=(43, 26), thick=.010, relief=lambda q, p, th=th, w=w: .0018 * th(dict(uv=q)) + weave(q[:, 0] * w, q[:, 1] * .6, .0042, .0004), density=1.1))
    # stole: two cream bands down the front, weighted with bells
    for g in (1, -1):
        uc = .024 * g; w, H = .062, .62 * .98
        def th(x, w=w, H=H): q = x['uv']; d = (1 - q[:, 1]) * H; e = np.minimum(q[:, 0], 1 - q[:, 0]) * w; X = (q[:, 0] - .5) * w; r = np.hypot(X, d - .085); return np.maximum.reduce([line(np.minimum(d, e) - .006, .0036), line(r - .017, .0016), ss(.009, .008, r), line(d - .052, .0018), line(d - .118, .0018), scrolls(d, X, .034, .0014) * (d > .13)]) * 1.
        add(panel(f'stole{g}', b, fabric(CR, thread=th, dye=False, dirt=.3), uc - .0195, uc + .0195, -.02, .98, lift=.030, res=(9, 26), thick=.010, relief=lambda q, p, th=th: .0018 * th(dict(uv=q)), density=1.4))
        e = skirt_sheet(np.array([uc % 1]), np.array([.985]))[0] + A(0, 0, .034)
        for k in (-1, 0, 1): add(bell(f'sb{g}{k}', lambda p, uc=uc: b.sk_skirt(np.column_stack([np.full(len(p), uc % 1), np.full(len(p), .98)])), e + A(k * .021, .004, 0), .0115, tris=240, density=1.2))
    # sash and its clasp, a big bell in relief
    sr = lambda v: (.166 + .012 * np.sin(v * np.pi), 1.075 - .115 * v); add(hoop('sash', fabric(INK, thread=lambda x: np.maximum(line(np.minimum(x['uv'][:, 1], 1 - x['uv'][:, 1]) * .115 - .008, .0045), beads(x['uv'][:, 0] * 1.12, x['uv'][:, 1] * .115 - .0575, .035, .0085)), dye=False, dirt=0, fade=0), b.trunk_skin(), sr, 97, 12, ex=1.10, o=(0, .002), thick=.010, relief=lambda q, p: .004 * np.sin(q[:, 1] * 24 + np.sin(q[:, 0] * 30) * .8) * 0 + .003 * beads(q[:, 0] * 1.12, q[:, 1] * .115 - .0575, .035, .0085), density=1.1))
    o = A(0, 1.018, .186); f = Frame(o, o + A(0, 1, 0), (0, 0, 1)); bl = lambda p: np.maximum(np.abs(p[:, 0]) - (.016 + .012 * ss(.022, -.012, p[:, 1]) + .014 * ss(-.004, -.026, p[:, 1])), np.maximum(-.028 - p[:, 1], p[:, 1] - .024))
    add(plate('clasp', 'pelvis', lambda p: p[:, 2] + 1.2 * np.hypot(p[:, 0], p[:, 1]) ** 2 - .006, lambda p: np.hypot(p[:, 0], p[:, 1]) - .052, (-.07, -.07, -.03), (.07, .07, .03), th=.005, rim=.0076, vox=.0036, tris=1100, frame=f, base=GILT, field=lambda p: ss(-.0005, .0005, bl(p)) * ss(.040, .039, np.hypot(p[:, 0], p[:, 1])), fieldc=TL, bump=lambda p: .004 * ss(.001, -.003, bl(p)), density=1.7))
    for k in range(3): add(bell(f'hip{k}', lambda p, k=k: b.sk_skirt(np.column_stack([np.full(len(p), .20), np.clip((.965 - p[:, 1]) / .62, 0, 1)])), A(.200 + .012 * k, .915 - .055 * k, .055 - .028 * k), .024 - .003 * k, tris=420)); 
    add(Piece('cord', hide('7a5a2a'), lambda p: b.sk_skirt(np.column_stack([np.full(len(p), .20), np.clip((.965 - p[:, 1]) / .62, 0, 1)])), lambda p: np.minimum.reduce([seg(p, A(.18, .985, .05), A(.200 + .012 * k, .915 - .055 * k, .055 - .028 * k), .0036) for k in range(3)]), (.15, .77, -.03), (.25, 1.01, .09), .0036, 300))
    return P


def boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .05, 0), .064, .050, .35), ell(p - A(0, .13, -.018), (.062, .11, .064)), .03); add(Piece('leg' + c, hide('6b4630', orn=lambda l: np.maximum(line(l[:, 1] - .10, .004), line(l[:, 1] - .115, .0014))), b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .055 - p[:, 1], .006), (-.1, .03, -.11), (.1, .45, .1), .0066, 900, fk, lambda p: .0026 * np.sin(p[:, 1] * 60 + np.sin(p[:, 0] * 50)) * ss(.28, .36, p[:, 1])))
        for i, y in enumerate((.17, .235, .30)): add(Piece(f'wrap{i}{c}', hide('3a261a', orn=lambda l, y=y: ss(.009, .008, np.hypot(l[:, 0], l[:, 1] - y)) * (l[:, 2] > 0)), 'shin' + c, lambda p, y=y: smax(shell(lg(p) - .003, .0045), np.abs(p[:, 1] - y - .02 * p[:, 0]) - .012, .003), (-.1, y - .03, -.11), (.1, y + .03, .1), .0055, 360, fk, lambda p, y=y: .003 * ss(.009, .006, np.hypot(p[:, 0], p[:, 1] - y)) * (p[:, 2] > 0)))
        k = 1.16; add(boot('boot' + c, b, c, hide('6b4630', orn=lambda l, k=k: line(l[:, 1] / k - .034 - .10 * np.maximum(.12 - l[:, 2] / k, 0) * 0, .0018) * (l[:, 2] / k > .02)), k, False, tris=1500)); a, t = J['foot' + c], J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d)
        add(plate('cap' + c, 'toe' + c, lambda p, k=k: (smin(ell(p / k - A(0, .036, .128), (.054, .046, .078)), ell(p / k - A(0, .024, .200), (.022, .020, .030)), .04)) * k, lambda p, k=k: np.maximum(.150 * k - p[:, 2] + .5 * np.abs(p[:, 0]), .012 - p[:, 1]), (-.09, -.005, .1), (.09, .12, .32), th=.004, rim=.005, vox=.005, tris=800, frame=fr, base=GILT, orn=None, density=1.2))
    return P


def hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        w, G = J['hand' + c], J['grip' + c]; d = norm(G - w); fh = Frame(w, w + d, (0, 0, 1)); # the glove itself is the body's own palm in another colour (GLOVE in fit.ts)
        cs = lambda p: rcone(p + A(0, .085, 0), .056, .047, .085); add(plate('cuff' + c, 'hand' + c, cs, lambda p: np.maximum(-.085 - p[:, 1], p[:, 1] + .010), (-.08, -.12, -.08), (.08, .02, .08), th=.004, rim=.0055, vox=.0048, tris=1000, frame=fh, base=GILT, orn=None, field=lambda p: 1 - scrolls(np.arctan2(p[:, 0], p[:, 2]) * .052, p[:, 1] + .047, .036, .0022), fieldc=TL, density=1.3))
        o = A(g * .629, 1.030, .042); fs = Frame(o, o + A(g * .41, .87, -.26), (0, 0, 1))      # the back of the real hand, brought back to the mannequin
        add(Piece('stud' + c, metal(base=GILT, field=lambda l: ss(.0125, .0115, np.hypot(l[:, 0], l[:, 2])), fieldc=TL), 'hand' + c, lambda p: np.minimum(ell(p, (.020, .0075, .020)), ell(p - A(0, .003, 0), (.0125, .0095, .0125))), A(-.03, -.02, -.03), A(.03, .02, .03), .0034, 320, fs, density=1.5))
    return P


def helm(b):
    """a chorister's hood under a gilt circlet"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.714, -.012)
    hs = lambda p: smin(smin(ell(p - H, (.106, .130, .134)), ell(p - A(0, 1.800, -.105), (.045, .040, .060)), .07), ell(p - A(0, 1.60, -.030), (.098, .090, .100)), .06)
    op = lambda p: np.maximum.reduce([np.hypot(p[:, 0] / .074, (p[:, 1] - 1.678) / .102) - 1, 0 * p[:, 0] - 9]) * .07
    cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .012), 1.555 - p[:, 1]); ed = lambda l: ss(.0195, .0185, np.abs(op(l))) * (l[:, 2] > .0)
    fold = lambda p: .005 * np.sin(np.arctan2(p[:, 1] - 1.62, -p[:, 2] + .06) * 11 + np.abs(p[:, 0]) * 30) * ss(.03, -.06, p[:, 2]) + .003 * (noise(p, 18, 2, 3) - .5)
    hd = Piece('hood', fabric(TL, thread=lambda x: np.maximum(line(op(x['p']) - .012, .0075), line(op(x['p']) - .0255, .0015)) * (x['p'][:, 2] > .0), dirt=0, fade=0), 'head', lambda p: np.minimum(smax(shell(hs(p), .0060), cut(p), .005), roll(hs(p), cut(p), .0085)), (-.15, 1.53, -.20), (.15, 1.88, .16), .0054, 4200, None, lambda p: fold(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0042, .0004) + .0018 * line(op(p) - .012, .0075) * (p[:, 2] > 0), density=1.35, cull=False); add(hd)
    ys = lambda p: 1.772 - .10 * np.maximum(p[:, 2], 0) * 0 - .030 * ss(.02, .13, p[:, 2]); cy = lambda p: np.abs(p[:, 1] - ys(p)) - .0135 - .010 * np.exp(-(p[:, 0] / .020) ** 2) * (p[:, 2] > 0)
    add(plate('circlet', 'head', lambda p: hs(p) - .007, cy, (-.15, 1.70, -.20), (.15, 1.82, .17), th=.004, rim=.0052, vox=.0046, tris=2400, base=GILT, field=lambda p: 1 - beads(np.arctan2(p[:, 0], p[:, 2]) * .12, p[:, 1] - ys(p), .024, .0072), fieldc=INK, density=1.6))
    o = A(0, 1.752, .140); add(Piece('jewel', metal(base=GILT, field=lambda l: ss(.0145, .0135, np.hypot(l[:, 0], (l[:, 1] - o[1]) * .8)), fieldc='38c0b0'), 'head', lambda p: np.minimum(ell(p - o, (.019, .024, .009)), ell(p - o - A(0, 0, .005), (.0135, .0175, .010))), o - .04, o + .04, .0032, 420, density=1.8))
    for g in (1, -1): add(bell(f'temple{g}', 'head', A(g * .104, 1.752, .052), .0165, tris=360))
    return swelled(P)


def staff(b):
    """held along +z, modelled round the right hand"""
    d = norm(A(.56, -.80, .22)); d = norm(d - A(0, 0, d[2])); f = Frame(A(0, 0, 0), A(0, 0, 1), d * A(-1, 1, 1)); wood = hide('4a2f22', rough=.42); T = 1.06; R = .118
    def shaft(p): y = p[:, 1]; t = np.clip((y + .86) / 1.72, 0, 1); a = np.arctan2(p[:, 0], p[:, 2]); return np.maximum(np.hypot(p[:, 0], p[:, 2]) - .0165 - .002 * np.sin(t * 9) - .0012 * np.cos(a * 6 + y * 14), np.maximum(-.88 - y, y - .86)) * .9
    rg = lambda p: p - A(0, T, 0); al = lambda p: np.arctan2(rg(p)[:, 2], -rg(p)[:, 1])         # 0 at the shaft side
    def head(p):
        q = rg(p); r = np.hypot(q[:, 1], q[:, 2]); D = np.hypot(np.maximum(np.abs(r - R) - .010, 0), np.maximum(np.abs(q[:, 0]) - .006, 0)) - .0065; a = np.arctan2(q[:, 2], q[:, 1]); n = 12; s = a / (2 * np.pi) * n; f_ = (s - np.round(s)) * 2 * np.pi / n; k = np.round(s); x, y = r * np.sin(f_), r * np.cos(f_); big = np.where(k == 0, 1., 0.); D = np.minimum(D, np.where(np.abs(k) < 5, (np.hypot(x * 1.0, np.maximum(np.abs(y - R - .022 - .020 * big) - .012 - .016 * big, 0)) - (.0085 + .003 * big) * np.clip(1.4 - (y - R) / (.05 + .04 * big), .25, 1)), 9)); D = np.minimum(D, np.hypot(np.hypot(q[:, 0], q[:, 2]), 0) * 0 + seg(q, A(0, R - .004, 0), A(0, R - .040, 0), .0055)); return np.minimum(D, seg(p, A(0, T - R - .10, 0), A(0, T - R - .005, 0), .021, .014)) * .85
    S = [Piece('shaft', wood, 'gripR', shaft, (-.03, -.90, -.03), (.03, .88, .03), .0052, 1800, f, lambda p: .0012 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.1),
         Piece('ring', metal(base=GILT, trimc='f2cf78', orn=lambda l: line(np.hypot(rg(l)[:, 1], rg(l)[:, 2]) - R, .003)), 'gripR', head, (-.04, T - R - .13, -R - .07), (.04, T + R + .11, R + .07), .0046, 5200, f, lambda p: -.0015 * line(np.hypot(rg(p)[:, 1], rg(p)[:, 2]) - R, .003), density=1.25),
         Piece('wrap', hide('1f5a58', orn=lambda l: ss(.6, .85, np.sin(l[:, 1] * 210 + np.arctan2(l[:, 0], l[:, 2]))) * .8), 'gripR', lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .0205, np.abs(p[:, 1]) - .15), (-.03, -.17, -.03), (.03, .17, .03), .0052, 420, f, lambda p: .0016 * np.sin(p[:, 1] * 210 + np.arctan2(p[:, 0], p[:, 2])), density=1.1),
         Piece('butt', metal(base=GILT, orn=None), 'gripR', lambda p: np.minimum(rcone(p - A(0, -.98, 0), .006, .022, .12), torus(p - A(0, -.86, 0), .020, .007)), (-.04, -1.0, -.04), (.04, -.82, .04), .0048, 420, f)]
    for y in (-.42, .30, .62, .80): S.append(Piece(f'band{y}', metal(base=GILT), 'gripR', lambda p, y=y: np.minimum(torus(p - A(0, y - .012, 0), .0185, .0062), np.minimum(torus(p - A(0, y + .012, 0), .0185, .0062), cyl(p - A(0, y, 0), .0215, .012, .002))), (-.04, y - .03, -.04), (.04, y + .03, .04), .0044, 360, f))
    bl = bell('great', 'gripR', (0, 0, 0), .046, metal(base=GILT, orn=lambda l: np.maximum.reduce([line(l[:, 1] - .036, .0022), line(l[:, 1] - .072, .0022), scrolls(np.arctan2(l[:, 0], l[:, 2]) * .040, l[:, 1] - .054, .034, .0018)]), trimc='8a5a1c'), tris=2400, density=1.6); o = f.back((A(0, T + R - .040, 0))[None])[0]; bl.frame = Frame(o, o - A(0, 0, 1), (0, 1, 0)); S.append(bl)
    for g in (1, -1): o = f.back(A(0, T - R * .62, g * R * .80)[None])[0]; q = bell(f'side{g}', 'gripR', (0, 0, 0), .015, tris=320); q.frame = Frame(o + A(0, 0, -.012), o - A(0, 0, 1), (0, 1, 0)); S.append(q)
    forge('staff', S, [('gripR', None, A(0, 0, 0))], OUT[0], 768, dict(tip=1.2))


if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; b = HeroBody()
    if what == 'staff': staff(b)
    else: save('cantor_' + what, globals()[what](b), b, dict(chest=2048, helm=1024, hands=768, legs=2048, boots=768)[what], bone='head' if what == 'helm' else None, meta=dict(skin=SKIN))
