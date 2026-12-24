"""The weapons and charms people carry in Kingsacre. All of it was a tool first.

python arms.py share|lid|leaf|fan|crook|lantern|hookR|hookL|maulR|maulL|feather|dolly|brass|holed|key|whistle|bell|token [out]
"""
from kingsacre import *
from cantor import bell as handbell

WOODD, ASH, WILLOW, STEEL = '4a2f22', '7d5a38', 'b88a4c', 'c6d0db'


def held(side='R'):
    """weapon frame: y runs along the weapon, z is the edge"""
    g = 1 if side == 'R' else -1; d = norm(A(.56, -.80, .22)); d = norm(d - A(0, 0, d[2])); return Frame(A(0, 0, 0), A(0, 0, 1), d * A(-g, 1, 1))


def wrap(name, bone, f, r, y0, y1, base, pitch=230, k=1.):
    return Piece(name, hide(base, orn=lambda l: ss(.7, .9, np.sin(l[:, 1] * pitch + np.arctan2(l[:, 0], l[:, 2]))) * .7), bone, lambda p: np.maximum(np.hypot(p[:, 0] * k, p[:, 2]) - r, np.maximum(y0 - p[:, 1], p[:, 1] - y1)), (-r * 1.4, y0 - .02, -r * 1.4), (r * 1.4, y1 + .02, r * 1.4), .0048, 520, f, lambda p: .0018 * np.sin(p[:, 1] * pitch + np.arctan2(p[:, 0], p[:, 2])), density=1.2)


# ------------------------------------------------------------------ warden
def share_(b):
    """a coulter: the knife that runs in front of a plough, straight back, one edge, heavy towards the end"""
    f = held(); W = lambda y: .040 + .034 * np.clip((y - .10) / .80, 0, 1) ** 1.5
    def blade(p):
        y, z = p[:, 1], p[:, 2]; w = W(y); back = -z - .030 + .006 * np.sin(y * 9) * 0; edge = z - w; tip = (y - 1.03) * .82 + (z + .03) * .57 - .0; tip2 = .10 - y; e = np.maximum.reduce([back, edge, tip, tip2]); d = np.minimum(-edge, .2); d2 = np.minimum(-tip, .2); th = np.minimum(.0125, .0025 + .30 * np.maximum(np.minimum(d, d2 * 1.2), 0)); hole = .017 - np.hypot(y - .885, z - .012); return smax(np.maximum(np.maximum(e, hole) * .85, (np.abs(p[:, 0]) - th) * .92), -9 + 0 * y, .002)
    ed = lambda l: l[:, 2] - W(l[:, 1]); hl = lambda l: np.hypot(l[:, 1] - .885, l[:, 2] - .012)
    orn = lambda l: np.maximum.reduce([line(l[:, 2] + .021, .0050) * (l[:, 1] > .10) * (l[:, 1] < 1.0), line(hl(l) - .025, .0038), ear(l[:, 2] - .008, l[:, 1] - .20, .20) * (l[:, 1] < .46), line(l[:, 2] - .008, .0016) * (l[:, 1] > .13) * (l[:, 1] < .30)])
    S = [Piece('blade', metal(base='6d727c', rough=.32, orn=orn, trimc=BRASS, wear=1.2, grad=0, field=lambda l: ss(-.026, -.018, ed(l)), fieldc='d3dae2'), 'gripR', blade, (-.02, .08, -.04), (.02, 1.10, .11), .0040, 2200, f, lambda p: .0014 * (noise(p, 34, 3, 4) - .5) * ss(-.018, -.04, ed(p)) + .0011 * orn(p), density=1.4, edge=.003),
         Piece('riv', metal(base=BRASS), 'gripR', lambda p: np.minimum.reduce([ell(p - A(0, y, -.006), (.0175, .0085, .0085)) for y in (.55, .65, .75)]), (-.03, .53, -.03), (.03, .77, .02), .0036, 500, f, density=1.4),
         Piece('collar', metal(base=BRASS, orn=lambda l: line(np.abs(l[:, 1] - .075) - .020, .0025), trimc='f2cf78'), 'gripR', lambda p: np.minimum(smax(rbox(p - A(0, .078, .002), (.020, .032, .034), .009), -9 + 0 * p[:, 0], .002), rbox(p - A(0, .050, .010), (.014, .012, .078), .010)), (-.03, .03, -.08), (.03, .13, .11), .0042, 1100, f, density=1.3),
         wrap('grip', 'gripR', f, .0195, -.115, .045, '27452f'),
         Piece('ring', metal(base=BRASS), 'gripR', lambda p: np.minimum(torus((p - A(0, -.158, 0))[:, [1, 0, 2]], .026, .0078), rcone(p - A(0, -.128, 0), .014, .012, .02)), (-.02, -.20, -.045), (.02, -.10, .045), .0040, 900, f, density=1.3)]
    q = lambda p: p - A(0, -.185, .0)
    S.append(Piece('tassel', strawp(lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .016 + x['l'][:, 0], x['l'][:, 1]), a='b8842f', b='ffe9a6'), 'gripR', lambda p: np.minimum(rcone(q(p) - A(0, -.075, 0), .017, .007, .07), ell(q(p), (.010, .012, .010))) - .0014 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9), (-.03, -.29, -.03), (.03, -.16, .03), .0040, 500, f, density=1.3))
    forge('share', S, [('gripR', None, A(0, 0, 0))], OUT[0], 640, dict(tip=1.02, dyed=0))


def lid(b):
    """the lid of a brewing vat with a boss hammered on"""
    d = norm(A(.56, -.80, .22)); n = norm(np.cross(d, A(0, 0, 1))); n = n if n[0] > 0 else -n; f = Frame(n * .080, n * .080 + A(0, 0, 1), n); R = .385
    r = lambda p: np.hypot(p[:, 0], p[:, 1]); face = lambda p: p[:, 2] + .34 * r(p) ** 2 - .030; st = lambda p: p[:, 0] / .088 + .5; gap = lambda p: np.abs(st(p) - np.round(st(p))) * .088; idx = lambda p: np.floor(st(p) + .5)
    ring = lambda p: ss(.0725, .0705, np.abs(r(p) - .265)) * (face(p) > .001); rr = lambda p: line(np.abs(r(p) - .265) - .062, .0042); ang = lambda p: np.arctan2(p[:, 0], p[:, 1])
    def ears_(p): a = ang(p); k = np.round(a / (np.pi / 4)) * np.pi / 4; c, s = np.cos(-k), np.sin(-k); x, y = p[:, 0] * c + p[:, 1] * s, -p[:, 0] * s + p[:, 1] * c; return ear(x, y - .212, .108) * (r(p) > .20) * (r(p) < .33)
    def paint(x):
        l = x['l']; w = hide(ASH, dark='2c1a10', rough=.62)(x); k = (.80 + .30 * (np.sin(idx(l) * 127.1) * 43758.5 % 1))[:, None]; gr = noise(np.stack([l[:, 0] * 60, l[:, 1] * 4, l[:, 2] * 0], 1), 1, 3); c = w[0] * k * (.72 + .6 * gr)[:, None]; g = np.clip(ears_(l) + rr(l), 0, 1) * (face(l) > .001); en = ring(l) * (1 - g); chip = ss(.62, .70, noise(l, 19, 3, 8) * .75 + .3 * gr); en = en * (1 - chip); c = mixc(c, hexc(GREEN) * (.8 + .45 * gr)[:, None], en); c = mixc(c, hexc(BRASS) * (.8 + .4 * gr)[:, None], g * (1 - .4 * chip)); c = c * (1 - .72 * ss(.0040, .0016, gap(l)))[:, None]; return c, .9 * g * (1 - .4 * chip), np.clip(w[2] - .22 * g - .12 * en, .2, 1), 0, en
    S = [Piece('board', paint, 'gripL', lambda p: smax(shell(face(p), .0125), r(p) - R, .006), (-.41, -.41, -.09), (.41, .41, .06), .0085, 2600, f, lambda p: -.0050 * ss(.0060, .0010, gap(p)) + .0016 * (noise(np.stack([p[:, 0] * 60, p[:, 1] * 4, 0 * p[:, 0]], 1), 1, 3) - .5) + .0022 * (ears_(p) + rr(p)) * (face(p) > 0), density=1.35, cull=False),
         Piece('rim', metal(base=IRON, wear=1.4), 'gripL', lambda p: np.hypot(np.maximum(np.abs(face(p)) - .010, 0), np.maximum(np.abs(r(p) - R) - .012, 0)) - .0095, (-.43, -.43, -.09), (.43, .43, .05), .0078, 3000, f, lambda p: .0016 * (noise(p, 30, 3, 2) - .5)),
         Piece('studs', metal(base=BRASS), 'gripL', lambda p: (lambda a: ell(np.stack([r(p) * np.sin(a - np.round(a / (np.pi / 8)) * np.pi / 8), r(p) * np.cos(a - np.round(a / (np.pi / 8)) * np.pi / 8) - R - .002, face(p) - .017], 1), (.0125, .0125, .0090)))(ang(p)), (-.42, -.42, -.07), (.42, .42, .06), .0060, 1500, f),
         Piece('boss', metal(base=BRASS, orn=lambda l: np.maximum(beads(ang(l) * .090, r(l) - .090, .0200, .0062), line(r(l) - .052, .0035)), trimc='f6d584', wear=1.3), 'gripL', lambda p: np.minimum(smax(shell(ell(p - A(0, 0, .010), (.082, .082, .080)), .006), .012 - p[:, 2], .004), np.maximum(np.abs(face(p) - .016) - .0065, r(p) - .108)), (-.12, -.12, -.01), (.12, .12, .11), .0055, 1700, f, density=1.35),
         Piece('knob', metal(base=BRASS), 'gripL', lambda p: np.minimum(ell(p - A(0, 0, .104), (.021, .021, .017)), cyl((p - A(0, 0, .090))[:, [0, 2, 1]], .013, .012, .002)), (-.03, -.03, .07), (.03, .03, .13), .0044, 420, f, density=1.3),
         Piece('straps', hide(), 'gripL', lambda p: smax(shell(ell(p, (.085, .2, .105)), .005), np.maximum(np.abs(p[:, 1]) - .022, p[:, 2] + .005), .004), (-.11, -.05, -.13), (.11, .05, .02), .006, 400, f)]
    forge('lid', S, [('gripL', None, A(0, 0, 0))], OUT[0], 1024, dict(dyed=1))


def leaf(b):
    """a hedge blade: leaf shaped, with a hook on its back for pulling branches"""
    f = held(); T = .98
    def ww(y): t = np.clip((y - .10) / (T - .10), 0, 1); return (.024 + .036 * np.sin(np.clip(t * 1.12, 0, 1) * np.pi) ** 1.3 * (t > 0) + .012 * np.exp(-((t - .02) / .06) ** 2)) * np.sqrt(np.clip((1 - t) * 5.5, 0, 1))
    def hook(p): y, z = p[:, 1] - .66, p[:, 2] + .040; a = np.hypot(y + .030, z + .040); return np.maximum.reduce([a - .080, .050 - np.hypot(y + .055, z + .046), -(y + .045), z - .030])
    def blade(p):
        y, z = p[:, 1], p[:, 2]; w = ww(y); d = np.maximum(np.maximum(np.abs(z) - w, .09 - y), y - T); th = np.minimum(.0100, .0018 + .24 * np.maximum(w - np.abs(z), 0)) + .0045 * np.clip(1 - np.abs(z) / .008, 0, 1) * (y < T - .1); h = hook(p); th2 = np.minimum(.0085, .002 + .28 * np.maximum(-h, 0)); return np.minimum(np.maximum(d * .85, (np.abs(p[:, 0]) - th) * .92), np.maximum(h * .9, np.abs(p[:, 0]) - th2))
    orn = lambda l: np.maximum.reduce([scrolls(l[:, 1] - .12, l[:, 2] * 1., .058, .0019) * (l[:, 1] < .50) * (np.abs(l[:, 2]) < ww(l[:, 1]) - .012), line(np.abs(l[:, 2]) - ww(l[:, 1]) + .011, .0014) * (l[:, 1] < .84)])
    S = [Piece('blade', metal(base=STEEL, rough=.25, orn=orn, trimc=BRASS, wear=1.1, grad=0), 'gripR', blade, (-.02, .08, -.13), (.02, 1.02, .07), .0036, 2400, f, lambda p: .0009 * orn(p), density=1.5, edge=.003),
         Piece('guard', metal(base=BRASS, trimc='f6d584'), 'gripR', lambda p: np.minimum.reduce([rbox(p - A(0, .072, 0), (.017, .024, .030), .010)] + [ell(Frame(A(0, .062, s * .026), A(0, .078, s * .10), (1, 0, 0)).to(p) - A(0, .045, 0), (.011, .052, .0150)) for s in (1, -1)]), (-.03, .03, -.13), (.03, .12, .13), .0044, 1100, f, density=1.35),
         wrap('grip', 'gripR', f, .0185, -.115, .045, 'a8321f'),
         Piece('plait', strawp(lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .02 + x['l'][:, 1], x['l'][:, 1]), a='b8842f', b='ffe9a6'), 'gripR', lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .0185, p[:, 1] + .112) - .0095, (-.04, -.13, -.04), (.04, -.09, .04), .0040, 700, f, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 10 + p[:, 1] * 300), density=1.3),
         Piece('pommel', metal(base=BRASS, orn=lambda l: line(l[:, 1] + .150, .003), trimc='f6d584'), 'gripR', lambda p: ell(p - A(0, -.147, 0), (.022, .026, .024)), (-.03, -.19, -.04), (.03, -.11, .04), .0042, 420, f, density=1.3), poppy('poppy', 'gripR', f.back(A(.018, .074, 0)[None])[0], f.R[0], .024)]
    for i, (g, L) in enumerate(((1, .21), (-1, .16))):
        def fn(u, v, g=g, L=L): x = (u - .5) * .026 * (1 + .5 * v); return f.back(np.stack([g * (.010 + .016 * v) + .008 * np.sin(v * 6 + g), -.160 - L * v, x + g * .018 * np.sin(v * 4)], 1))
        S.append(Piece(f'ribbon{i}', fabric(POPPY, dirt=0, fade=0, dye=False), 'gripR', sheet=fn, res=(4, 14), thick=.004, density=1.1))
    forge('leaf', S, [('gripR', None, A(0, 0, 0))], OUT[0], 640, dict(tip=.98, dyed=0))


def fan_(b):
    """a winnowing basket: a wide woven tray with one flat side, tougher than it looks"""
    d = norm(A(.56, -.80, .22)); n = norm(np.cross(d, A(0, 0, 1))); n = n if n[0] > 0 else -n; f = Frame(n * .080, n * .080 + A(0, 0, 1), n)
    def edge(p): x, y = np.abs(p[:, 0]), p[:, 1]; return np.maximum(np.hypot(x / .345, (y - .02) / .43) - 1, 0 * x - 9) * .36 * (y < .02) + (y >= .02) * (np.maximum(np.hypot(np.maximum(x - .245, 0) / .100, np.maximum(y - .17, 0) / .135) - 1, np.maximum(x - .345, y - .305) / .1) * .1)
    r2 = lambda p: (p[:, 0] / .36) ** 2 + ((p[:, 1]) / .42) ** 2; face = lambda p: p[:, 2] - .050 * np.clip(1 - r2(p), -.4, 1) + .01
    a = lambda p: np.arctan2(p[:, 0], p[:, 1] + .02); r = lambda p: np.hypot(p[:, 0], (p[:, 1] + .02) * .9)
    def wv(p): u = a(p) / (2 * np.pi) * 34; v = r(p) / .0150; k = np.floor(u); s = np.where(k % 2 == 0, 1., -1.); row = np.floor(v); t = np.where(row % 2 == 0, 1., -1.); return np.abs(np.sin((v % 1) * np.pi)) ** .7 * (.55 + .45 * s * t * np.cos((u % 1 - .5) * np.pi) ** .6), row, k
    bnd = lambda p: ss(.031, .029, np.abs(r(p) - .235)) * (face(p) > .0)
    def paint(x):
        l = x['l']; h, row, k = wv(l); q = (np.sin(row * 12.9 + k * .7) * 43758.5) % 1; c = mixc(hexc('8a5a26'), hexc('f0c878'), np.clip(.25 + .55 * h + .35 * (q - .5), 0, 1)); c = mixc(c, hexc('3a2210'), ss(.40, .02, h) * .8); e = bnd(l); c = mixc(c, hexc(POPPY) * (.7 + .5 * h)[:, None], e); return c, 0, .66 - .1 * h, 0, e * ss(.05, .3, h)
    S = [Piece('tray', paint, 'gripL', lambda p: smax(shell(face(p), .0110), edge(p), .006), (-.38, -.45, -.08), (.38, .34, .08), .0085, 3000, f, lambda p: .0060 * wv(p)[0] - .003, density=1.4, cull=False),
         Piece('rim', strawp(lambda x: (a(x['l']) * .33 + face(x['l']) * .8, x['l'][:, 1]), a='8f5f28', b='e6b866', deep='3a2210', s=.0085), 'gripL', lambda p: np.hypot(face(p), np.maximum(np.abs(edge(p)) - .008, 0)) - .0170, (-.40, -.47, -.09), (.40, .35, .08), .0072, 3800, f, lambda p: .0050 * rope(a(p) * .33, face(p), .036, .016), density=1.1),
         Piece('ribs', hide(ASH, dark='2c1a10'), 'gripL', lambda p: np.minimum.reduce([np.hypot(np.abs(p[:, 0]) - x, face(p) - .0125) - .0080 for x in (.0, .17)] + [np.hypot(p[:, 1] - .235, face(p) - .0125) - .0085]) * .9 + 9 * (edge(p) > .004), (-.36, -.45, -.06), (.36, .33, .08), .0062, 2200, f),
         Piece('straps', hide(), 'gripL', lambda p: smax(shell(ell(p, (.085, .2, .105)), .005), np.maximum(np.abs(p[:, 1]) - .022, p[:, 2] + .005), .004), (-.11, -.05, -.13), (.11, .05, .02), .006, 400, f)]
    for i, (x, y, s) in enumerate(((.02, .225, .050), (-.075, .195, .040), (.115, .200, .040))): o = A(x, y, .066 - .03 * (x / .36) ** 2); S.append(poppy(f'pop{i}', 'gripL', f.back(o[None])[0], norm(f.R[2] + f.R[0] * x), s))
    forge('fan', S, [('gripL', None, A(0, 0, 0))], OUT[0], 1024, dict(dyed=1))


# ------------------------------------------------------------------ cantor
def pole(f, wood, y0=-.88, y1=.86, r=.0165, tris=1800):
    def fn(p): y = p[:, 1]; t = (y - y0) / (y1 - y0); a = np.arctan2(p[:, 0], p[:, 2]); k = .0040 * np.exp(-((y - .30) / .02) ** 2) + .0040 * np.exp(-((y + .47) / .02) ** 2); return np.maximum(np.hypot(p[:, 0] - .004 * np.sin(y * 7), p[:, 2] - .004 * np.cos(y * 5)) - r - k - .0010 * np.cos(a * 5 + y * 14), np.maximum(y0 - y, y - y1)) * .9
    return Piece('shaft', wood, 'gripR', fn, (-.035, y0 - .02, -.035), (.035, y1 + .02, .035), .0054, tris, f, lambda p: .0012 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.1)


def crook(b):
    """a long shepherd's crook with a ram bell in its curl and a hank of wool under it"""
    f = held(); wood = hide(ASH, dark='2f1c10', rough=.45); th = np.linspace(-np.pi * .5, np.pi * 1.32, 40); R0 = .150; C = np.array([[0, 1.02 + 0, 0]]); cx = R0
    arc = [(0, .55, 0), (0, .70, 0), (0, .84, -.004)] + [(0, 1.02 + (R0 - .030 * k) * np.sin(a), .135 - (R0 - .030 * k) * np.cos(a)) for k, a in zip(np.linspace(0, 1, 26), np.linspace(-.12, np.pi * 1.32, 26))]; C = curve(arc, 90)
    def head(p): d, t, q = near(p, C); return (d - (.0170 - .0030 * t) - .010 * ss(.955, 1., t)) * .9
    ty = lambda p: near(p, C)[1]
    S = [pole(f, wood, -.88, .60), Piece('curl', hide(ASH, dark='2f1c10', rough=.40), 'gripR', head, (-.045, .52, -.04), (.045, 1.22, .33), .0056, 4200, f, lambda p: .0014 * np.sin(ty(p) * 260 + np.arctan2(p[:, 0], .01) * 0) * (ty(p) > .42) * (ty(p) < .93) + .0012 * (noise(p, 40, 3, 1) - .5), density=1.25),
         wrap('wrap', 'gripR', f, .0210, -.15, .15, '7a3b22', 210), Piece('butt', metal(base=BRASS), 'gripR', lambda p: np.minimum(rcone(p - A(0, -.98, 0), .006, .022, .12), torus(p - A(0, -.86, 0), .020, .007)), (-.04, -1.0, -.04), (.04, -.82, .04), .0048, 420, f)]
    for i, t in enumerate((.255, .62, .985)): o = np.array([np.interp(t, np.linspace(0, 1, 90), C[:, k]) for k in range(3)]); o2 = np.array([np.interp(t - .012, np.linspace(0, 1, 90), C[:, k]) for k in range(3)]); fr = Frame(f.back(o2[None])[0], f.back(o[None])[0]); S.append(Piece(f'band{i}', metal(base=BRASS, orn=lambda l: line(l[:, 1], .004), trimc='f6d584'), 'gripR', lambda p, k=1 - .15 * i: np.minimum(cyl(p, .0225 * k + .001, .014, .003), np.minimum(torus(p - A(0, .014, 0), .0205 * k, .0055), torus(p + A(0, .014, 0), .0205 * k, .0055))), (-.035, -.03, -.035), (.035, .03, .035), .0044, 460, fr, density=1.2))
    o = f.back(A(0, 1.075, .135)[None])[0]; top = f.back(A(0, 1.165, .135)[None])[0]
    q = handbell('ram', 'gripR', (0, 0, 0), .043, metal(base=BRASS, orn=lambda l: np.maximum(line(l[:, 1] - .034, .0022), line(l[:, 1] - .064, .0022)), trimc='8a5a1c'), tris=1800, density=1.5); q.frame = Frame(o, o - (top - o), (0, 1, 0)); S.append(q)
    S.append(Piece('cord', hide('c39c5c', dark='4a3216'), 'gripR', lambda p: seg(p, A(0, 1.150, .135), A(0, 1.085, .135), .0055), (-.02, 1.06, .11), (.02, 1.17, .16), .0040, 260, f))
    wl = lambda p: smin(ell(p - A(0, .50, 0), (.040, .072, .040)), ell(p - A(0, .42, .010), (.026, .050, .026)), .02); S.append(Piece('wool', fur('d8cba8', 'fffaf0', '7a6a50', f=30), 'gripR', wl, (-.06, .34, -.06), (.06, .60, .06), .0060, 1000, f, lambda p: .0060 * np.sin(p[:, 0] * 150 + np.sin(p[:, 1] * 90) * 2) * np.sin(p[:, 1] * 130 + p[:, 2] * 150), density=1.2))
    S.append(Piece('tie', hide(POPPY), 'gripR', lambda p: torus(p - A(0, .545, 0), .0230, .0085), (-.04, .52, -.04), (.04, .57, .04), .0048, 360, f))
    forge('crook', S, [('gripR', None, A(0, 0, 0))], OUT[0], 768, dict(tip=1.15, dyed=0))


def lantern(b):
    """a horn lantern swinging from an iron arm on a dark pole, for bringing in the last cart"""
    f = held(); wood = hide(WOODD, rough=.42); arm = curve([(0, .70, 0), (0, .92, -.012), (0, 1.13, .010), (0, 1.235, .085), (0, 1.215, .175), (0, 1.165, .190)], 60); L = A(0, 1.02, .180); oct_ = lambda p, r: np.max([np.abs(p[:, 0] * np.cos(a) + p[:, 2] * np.sin(a)) for a in np.arange(4) * np.pi / 4], 0) - r
    q = lambda p: p - L
    fr = Frame(f.back(L[None])[0], f.back(L[None])[0] + A(0, 0, 1), f.R[2])
    def cage(p): h = np.abs(p[:, 1]); a = np.arctan2(p[:, 0], p[:, 2]); s = (a / (np.pi / 4)) % 1 - .5; post = np.maximum(np.abs(oct_(p, .062)) - .006, np.maximum(h - .070, (.5 - np.abs(s)) * .05 - .0065)); base = np.minimum(np.maximum(oct_(p, .070), np.abs(p[:, 1] + .076) - .010), np.maximum(oct_(p, .056), np.abs(p[:, 1] + .090) - .012)); top = np.maximum(oct_(p, .072), np.abs(p[:, 1] - .074) - .008); return np.minimum.reduce([post, base, top])
    roof = lambda p: np.minimum(np.maximum(oct_(p, .070 - .62 * np.maximum(p[:, 1] - .078, 0)) * .85, np.maximum(.076 - p[:, 1], p[:, 1] - .150)), np.minimum(ell(p - A(0, .156, 0), (.018, .014, .018)), torus((p - A(0, .186, 0))[:, [0, 2, 1]], .017, .0048)))
    def glass(x): l = x['l']; h = np.clip((l[:, 1] + .07) / .14, 0, 1); n = noise(l, 30, 3, 2); fl = np.exp(-((l[:, 1] + .015) / .040) ** 2); c = mixc(hexc('f08a1c'), hexc('fff0b0'), np.clip(fl * 1.1 + .25 * (n - .5), 0, 1)); return c, 0, .35, .30 + .70 * fl, 0
    S = [pole(f, wood, -.88, .74), Piece('arm', metal(base=IRON, wear=1.3), 'gripR', lambda p: (near(p, arm)[0] - .0118 + .003 * near(p, arm)[1]) * .9, (-.03, .66, -.04), (.03, 1.27, .22), .0054, 2200, f, lambda p: .0014 * (noise(p, 40, 3, 3) - .5), density=1.2),
         Piece('leafy', metal(base=BRASS, trimc='f6d584'), 'gripR', lambda p: np.minimum.reduce([ell(Frame(A(0, y, z), A(0, y + dy, z + dz), (1, 0, 0)).to(p) - A(0, .030, 0), (.0085, .036, .014)) for y, z, dy, dz in ((.95, -.012, .6, -.5), (.95, -.004, .6, .6), (1.16, .034, .8, -.5), (1.16, .034, -.2, .9))]), (-.02, .92, -.07), (.02, 1.24, .12), .0042, 1100, f, density=1.2),
         Piece('cage', metal(base=BRASS, trimc='f6d584', orn=lambda l: line(np.abs(l[:, 1]) - .076, .004), wear=1.3), 'gripR', cage, (-.085, -.11, -.085), (.085, .09, .085), .0046, 3000, fr, density=1.3), Piece('roof', metal(base='4d7466', trimc=BRASS, orn=lambda l: line(np.abs((np.arctan2(l[:, 0], l[:, 2]) / (np.pi / 4)) % 1 - .5) - .5, .05) * (l[:, 1] < .15), wear=1.1), 'gripR', roof, (-.085, .06, -.085), (.085, .22, .085), .0046, 1500, fr, density=1.3),
         Piece('horn', glass, 'gripR', lambda p: np.maximum(oct_(p, .0555), np.abs(p[:, 1]) - .068), (-.07, -.08, -.07), (.07, .08, .07), .0060, 900, fr, density=1.3),
         wrap('wrap', 'gripR', f, .0205, -.15, .15, '1f5a58', 210), Piece('butt', metal(base=IRON), 'gripR', lambda p: np.minimum(rcone(p - A(0, -.98, 0), .006, .022, .12), torus(p - A(0, -.86, 0), .020, .007)), (-.04, -1.0, -.04), (.04, -.82, .04), .0048, 420, f)]
    for y in (.30, .62, .73): S.append(Piece(f'band{y}', metal(base=BRASS), 'gripR', lambda p, y=y: np.minimum(torus(p - A(0, y - .012, 0), .0185, .0062), np.minimum(torus(p - A(0, y + .012, 0), .0185, .0062), cyl(p - A(0, y, 0), .0215, .012, .002))), (-.04, y - .03, -.04), (.04, y + .03, .04), .0044, 360, f))
    forge('lantern', S, [('gripR', None, A(0, 0, 0))], OUT[0], 768, dict(tip=1.2, lit=1, dyed=0))


# ------------------------------------------------------------------ reaver
def hook_(b, side):
    """a reaping hook: a long crescent that comes back towards the hand"""
    f = held(side); bone = 'grip' + side; R = .245; O = A(0, .300, .118)
    q = lambda p: p - O; rr = lambda p: np.hypot(q(p)[:, 1], q(p)[:, 2]); a = lambda p: np.arctan2(q(p)[:, 2], q(p)[:, 1]); t = lambda p: np.clip((a(p) + 2.35) / 3.95, 0, 1)      # from the socket over the top to the point
    wd = lambda p: .046 * np.sqrt(np.clip(1.02 - t(p), 0, 1)) * (.55 + .45 * ss(0, .30, t(p))); mid = lambda p: R - .5 * wd(p)
    def blade(p): x = np.abs(rr(p) - mid(p)) - wd(p) * .62; inn = rr(p) - mid(p) + wd(p) * .62; ends = np.maximum(-2.42 - a(p), a(p) - 1.60) * R; e = np.maximum(x, ends); th = np.minimum(.0085, .0014 + .26 * np.maximum(inn, 0)); return np.maximum(e * .85, (np.abs(p[:, 0]) - th) * .92)
    ed = lambda l: rr(l) - mid(l) + wd(l) * .62; orn = lambda l: np.maximum(line(ed(l) - .034, .0022), beads(a(l) * R, rr(l) - R - .004, .034, .0062) * (t(l) < .8)) * (t(l) > .06)
    S = [Piece('blade', metal(base='59606b', rough=.30, orn=orn, trimc=BRASS, wear=1.2, field=lambda l: ss(.020, .012, ed(l)), fieldc='dfe6ee', grad=0), bone, blade, (-.02, .02, -.16), (.02, .58, .40), .0044, 3200, f, lambda p: .0012 * (noise(p, 36, 3, 4) - .5) + .0010 * orn(p), density=1.45, edge=.003),
         Piece('haft', hide(ASH, dark='2f1c10', rough=.45), bone, lambda p: np.maximum(np.hypot(p[:, 0] * 1.1, p[:, 2]) - .0175 - .006 * ss(-.10, -.17, p[:, 1]), np.maximum(-.19 - p[:, 1], p[:, 1] - .10)) * .9, (-.03, -.21, -.03), (.03, .12, .03), .0050, 700, f, density=1.1), wrap('wrap', bone, f, .0215, -.115, .070, 'a8321f'),
         Piece('socket', metal(base=BRASS, trimc='f6d584', orn=lambda l: line(np.abs(l[:, 1] - .108) - .022, .003)), bone, lambda p: smin(smax(np.hypot(p[:, 0], p[:, 2] - .002) - .0245, np.abs(p[:, 1] - .105) - .034, .006), seg(p, A(0, .12, -.004), A(0, .152, -.040), .0165, .0125), .02), (-.035, .05, -.07), (.035, .18, .04), .0044, 800, f, density=1.3),
         Piece('plait', strawp(lambda x: (np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .022 + x['l'][:, 1], x['l'][:, 1]), a='b8842f', b='ffe9a6'), bone, lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .0205, p[:, 1] - .064) - .0105, (-.04, .04, -.04), (.04, .09, .04), .0040, 800, f, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 10 + p[:, 1] * 300), density=1.3), Piece('butt', metal(base=BRASS), bone, lambda p: ell(p - A(0, -.193, 0), (.024, .018, .024)), (-.04, -.22, -.04), (.04, -.17, .04), .0045, 300, f)]
    for i, (g, L) in enumerate(((1, .20), (-1, .15))):
        def fn(u, v, g=g, L=L): x = (u - .5) * .026 * (1 + .5 * v); return f.back(np.stack([g * (.012 + .016 * v) + .008 * np.sin(v * 6 + g), -.195 - L * v, x + g * .018 * np.sin(v * 4)], 1))
        S.append(Piece(f'ribbon{i}', fabric(POPPY, dirt=0, fade=0, dye=False), bone, sheet=fn, res=(4, 14), thick=.004, density=1.1))
    forge('hook' + side, S, [(bone, None, A(0, 0, 0))], OUT[0], 640, dict(tip=.56, dyed=0))


def maul(b, side):
    """a post maul: a length of oak in two iron rings"""
    f = held(side); bone = 'grip' + side; T = .50; q = lambda p: (p - A(0, T, 0))[:, [0, 2, 1]]; r = lambda p: np.hypot(p[:, 0], p[:, 1] - T); z = lambda p: p[:, 2]
    def paint(x):
        l = x['l']; a = np.arctan2(l[:, 0], l[:, 1] - T); gr = noise(np.stack([a * 7, l[:, 2] * 5, r(l) * 0], 1), 1, 3); end = ss(.108, .112, np.abs(z(l))); rg = .5 + .5 * np.sin(r(l) * 520 + 3 * noise(l, 22, 2, 1)); c = hexc('8a5f38') * (.55 + .8 * gr)[:, None]; c = mixc(c, hexc('c89a62') * (.6 + .5 * rg)[:, None], end); c = mixc(c, hexc('2c1a10'), ss(.1, .7, x['cav']) * .8); c = mixc(c, hexc('e0b67c'), x['edge'] * .45); return c, 0, .62, 0, 0
    S = [Piece('haft', hide(ASH, dark='2f1c10', rough=.45), bone, lambda p: np.maximum(np.hypot(p[:, 0] * 1.12, p[:, 2]) - .0175 - .005 * ss(-.14, -.20, p[:, 1]), np.maximum(-.21 - p[:, 1], p[:, 1] - .62)) * .9, (-.03, -.23, -.03), (.03, .64, .03), .0050, 1200, f, lambda p: .0012 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.1), wrap('wrap', bone, f, .0220, -.13, .13, '3a2a22'),
         Piece('head', paint, bone, lambda p: smax(r(p) - .073 - .004 * np.sin(np.arctan2(p[:, 0], p[:, 1] - T) * 7), np.abs(z(p)) - .118, .010), (-.09, T - .09, -.14), (.09, T + .09, .14), .0058, 1700, f, lambda p: .0022 * (noise(np.stack([np.arctan2(p[:, 0], p[:, 1] - T) * 7, p[:, 2] * 5, 0 * p[:, 0]], 1), 1, 3) - .5), density=1.3),
         Piece('nail', metal(base=BRASS), bone, lambda p: np.minimum(ell(p - A(0, T + .076, 0), (.020, .011, .020)), ell(p - A(0, .632, 0), (.016, .014, .016))), (-.03, T + .06, -.03), (.03, .66, .03), .0040, 300, f), Piece('butt', metal(base=IRON), bone, lambda p: ell(p - A(0, -.215, 0), (.023, .020, .023)), (-.04, -.25, -.04), (.04, -.18, .04), .0048, 260, f)]
    for g in (-1, 1): S.append(Piece(f'hoop{g}', metal(base=IRON, trimc=BRASS, orn=lambda l, g=g: line(np.abs(z(l) - g * .083) - .012, .0032), wear=1.4), bone, lambda p, g=g: smax(np.abs(r(p) - .077) - .0085, np.abs(z(p) - g * .083) - .021, .004), (-.10, T - .10, g * .083 - .03), (.10, T + .10, g * .083 + .03), .0050, 1300, f, lambda p: .0018 * (noise(p, 30, 3, 2) - .5), density=1.25)); S.append(Piece(f'riv{g}', metal(base=BRASS), bone, lambda p, g=g: (lambda a: ell(np.stack([r(p) * np.sin(a - np.round(a / (np.pi / 4)) * np.pi / 4), r(p) * np.cos(a - np.round(a / (np.pi / 4)) * np.pi / 4) - .086, z(p) - g * .083], 1), (.0080, .0070, .0080)))(np.arctan2(p[:, 0], p[:, 1] - T)), (-.10, T - .10, g * .083 - .015), (.10, T + .10, g * .083 + .015), .0042, 700, f))
    forge('maul' + side, S, [(bone, None, A(0, 0, 0))], OUT[0], 640, dict(tip=.60, dyed=0))


# ------------------------------------------------------------------ charms: they hang from the belt by a cord, y = 0 is the knot, +z faces out
def charm(name):
    D = [Piece('cord', hide('6b4326', dark='23140d'), 'pelvis', lambda p: np.minimum.reduce([seg(p, A(0, .004, 0), A(0, -.034, .004), .0050), ell(p - A(0, 0, .003), (.0115, .0095, .0095)), ell(p - A(0, -.034, .004), (.0085, .0080, .0080))]), (-.02, -.05, -.015), (.02, .02, .02), .0034, 420, density=1.2)]; o = A(0, -.040, .006); add = D.append; cl = lambda l: A(0, 0, 0)
    K = 1.35                                                           # worn a good deal larger than life, or nobody would see them
    if name == 'feather':
        for i, (a, L, c0) in enumerate(((.16, .150, 'f4f1e8'), (-.22, .118, 'cfd3d6'))):
            fr = Frame(o + A(0, 0, .002 * i), o + A(np.sin(a), -np.cos(a), .05)); 
            def wf(p, L=L): t = np.clip(p[:, 1] / L, 0, 1); w = .0215 * np.sin(np.clip(t * 1.05, 0, 1) * np.pi) ** .6 * (t > .10) + .0022; return np.maximum(np.maximum(np.abs(p[:, 0]) - w, np.maximum(-p[:, 1], p[:, 1] - L)) * .8, np.abs(p[:, 2] - .16 * p[:, 0] ** 2 / .02 - .018 * t ** 2) - .0036)
            def pf(x, c0=c0, L=L): l = x['l']; b_ = np.sin((np.abs(l[:, 0]) * 1.1 - l[:, 1] * .8) * 1500); q = ss(.0026, .0012, np.abs(l[:, 0])); c = hexc(c0) * (.86 + .12 * b_)[:, None]; c = mixc(c, hexc('6a6f78'), ss(.80, .97, l[:, 1] / L) * .85); c = mixc(c, hexc('d9b878'), q); return c, 0, .72, 0
            add(Piece(f'f{i}', pf, 'pelvis', wf, (-.028, -.005, -.02), (.028, L + .005, .05), .0034, 900, fr, lambda p: .0012 * ss(.0030, .001, np.abs(p[:, 0])), density=1.3))
        add(Piece('bead', metal(base=BRASS), 'pelvis', lambda p: ell(p - o, (.0105, .0085, .0105)), o - .02, o + .02, .0032, 260))
    if name == 'dolly':
        body = lambda p: np.minimum.reduce([rcone(p - o - A(0, -.088, 0), .0300, .0090, .066), ell(p - o - A(0, -.006, 0), (.0125, .0145, .0115)), np.maximum(seg(p, o + A(-.036, -.040, .002), o + A(.036, -.040, .002), .0068), 0 * p[:, 0] - 9)])
        add(Piece('doll', strawp(lambda x: (x['p'][:, 0] * 1.0, x['p'][:, 1]), a='b8842f', b='ffe9a6', s=.0040, tie=lambda x: np.maximum(ss(.0055, .0040, np.abs(x['p'][:, 1] - o[1] + .024)), ss(.0045, .0035, np.abs(np.abs(x['p'][:, 0]) - .030))), tiec=POPPY), 'pelvis', body, o + A(-.05, -.135, -.035), o + A(.05, .014, .035), .0038, 1500, None, lambda p: .0020 * stalks(p[:, 0] / np.maximum(.2 + 4 * np.maximum(o[1] - p[:, 1], 0), .3), .010)[0], density=1.4))
        rng = np.random.default_rng(4); k = 46; a = rng.uniform(0, 6.283, k); P0 = np.column_stack([np.sin(a) * .026, np.full(k, o[1] - .110), o[2] + np.cos(a) * .026]); D.extend(fringe('straws', None, 'pelvis', P0, np.column_stack([np.sin(a) * .3, -1 + 0 * a, np.cos(a) * .3]), np.column_stack([np.sin(a), .2 + 0 * a, np.cos(a)]), (.022, .040), (.0016, .0024), .5, 2) if isinstance(fringe('s', None, 'pelvis', P0[:1], P0[:1], P0[:1]), list) else [fringe('straws', None, 'pelvis', P0, np.column_stack([np.sin(a) * .3, -1 + 0 * a, np.cos(a) * .3]), np.column_stack([np.sin(a), .2 + 0 * a, np.cos(a)]), (.022, .040), (.0016, .0024), .5, 2)])
    if name == 'brass': add(brass('disc', 'pelvis', o + A(0, -.040, .002), (0, .05, 1), .042, 'wheel', tris=1500)); add(Piece('tab', hide('33231a'), 'pelvis', lambda p: rbox(p - o - A(0, -.002, 0), (.012, .013, .004), .003), o - .03, o + .03, .0034, 260))
    if name == 'holed':
        c0 = o + A(0, -.040, 0); add(Piece('stone', lambda x: (lambda n: (mixc(hexc('8f948f') * (.7 + .5 * n)[:, None], hexc('d8dcd4'), ss(.52, .56, np.abs(np.sin(x['p'][:, 1] * 70 + x['p'][:, 0] * 60 + n * 4))) * .35), 0, .55, 0))(noise(x['p'], 40, 3, 2)), 'pelvis', lambda p: smax(ell(p - c0, (.040, .044, .014)), .0125 - np.hypot(p[:, 0] - c0[0] - .004, p[:, 1] - c0[1] - .008), .010) + .003 * (noise(p, 40, 2, 5) - .5), c0 - A(.05, .055, .025), c0 + A(.05, .055, .025), .0036, 1500, density=1.5)); add(Piece('loop', hide('b03a24'), 'pelvis', lambda p: np.hypot(np.hypot(p[:, 1] - c0[1] - .030, p[:, 2] - c0[2]) - .0225, p[:, 0] - c0[0] - .004) - .0042, c0 + A(-.02, -.01, -.035), c0 + A(.03, .065, .035), .0032, 600))
    if name == 'key':
        c0 = o + A(0, -.016, .002); add(Piece('key', metal(base='8b8f96', trimc=BRASS, orn=lambda l: line(l[:, 1] - c0[1] + .030, .004), wear=1.4), 'pelvis', lambda p: np.minimum.reduce([np.hypot(np.hypot((p[:, 0] - c0[0]) * .9, p[:, 1] - c0[1]) - .0185, p[:, 2] - c0[2]) - .0052, seg(p, c0 + A(0, -.022, 0), c0 + A(0, -.108, 0), .0058), rbox(p - c0 - A(.016, -.098, 0), (.014, .0055, .0040), .002), rbox(p - c0 - A(.013, -.082, 0), (.011, .0050, .0040), .002), rbox(p - c0 - A(.026, -.091, 0), (.0045, .010, .0040), .002)]), c0 - A(.035, .125, .015), c0 + A(.045, .035, .015), .0033, 1700, density=1.5))
    if name == 'whistle':
        fr = Frame(o + A(0, -.004, .004), o + A(.010, -.110, .012)); add(Piece('bone', lambda x: (lambda n, l: (mixc(mixc(hexc('eadfc0') * (.82 + .3 * n)[:, None], hexc('5a3a22'), np.maximum(line(l[:, 1] - .022, .0016), np.maximum(line(l[:, 1] - .028, .0016), line(l[:, 1] - .092, .0016)))), hexc('2a1a10'), ss(.0072, .0056, np.hypot(l[:, 0], ((l[:, 1] - .050) / .018 - np.round((l[:, 1] - .050) / .018)) * .018)) * (l[:, 2] > 0) * (l[:, 1] > .040) * (l[:, 1] < .078)), 0, .38, 0))(noise(x['p'], 30, 3, 2), x['l']), 'pelvis', lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .0125 - .0035 * np.cos(p[:, 1] * 55), np.maximum(-p[:, 1], p[:, 1] - .108)), (-.022, -.005, -.022), (.022, .113, .022), .0036, 1200, fr, density=1.6)); add(Piece('cap', metal(base=BRASS), 'pelvis', lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .0175, np.abs(p[:, 1] - .004) - .008), (-.025, -.01, -.025), (.025, .02, .025), .0036, 320, fr))
    if name == 'bell': q = handbell('bell', 'pelvis', (0, 0, 0), .034, metal(base=BRASS, orn=lambda l: np.maximum(line(l[:, 1] - .028, .002), line(l[:, 1] - .050, .002)), trimc='8a5a1c'), tris=1800, density=1.6); q.frame = Frame(o + A(0, .006, 0), o + A(0, -1, 0), (0, 0, 1)); add(q); add(Piece('ribbon', hide(POPPY), 'pelvis', lambda p: np.minimum(torus(p - o - A(0, .004, 0), .0085, .0050), np.minimum(ell(p - o - A(.018, .004, .004), (.014, .009, .005)), ell(p - o - A(-.018, .004, .004), (.014, .009, .005)))), o - .04, o + .04, .0034, 460))
    if name == 'token':
        c0 = o + A(0, -.036, .002)
        def tok(p): x, y = p[:, 0] - c0[0], p[:, 1] - c0[1]; h = np.hypot(x, y); return smax(h - .036, np.abs(p[:, 2] - c0[2]) - .0052 - .0016 * (np.abs(h - .032) < .004), .003)
        def orn(l): x, y = l[:, 0] - c0[0], l[:, 1] - c0[1]; h = np.hypot(x, y); w = np.maximum(line(np.hypot(x, y + .004) - .0125, .0022), line(np.minimum(np.abs(x), np.abs(y + .004)), .0014) * (np.hypot(x, y + .004) < .012)); return np.maximum.reduce([line(h - .0290, .0014), w, line(y - .013, .0016) * (np.abs(x) < .017), line(np.abs(x) - .017, .0016) * (y > .001) * (y < .013)])
        add(Piece('token', metal(base='b8763e', trimc='f0c890', orn=orn, wear=1.4), 'pelvis', tok, c0 - A(.045, .045, .015), c0 + A(.045, .045, .015), .0033, 1300, None, lambda p: .0016 * orn(p), density=1.8)); add(Piece('ring', metal(base='8b8f96'), 'pelvis', lambda p: torus((p - o - A(0, -.001, .001))[:, [2, 0, 1]], .0085, .0026), o - .02, o + .02, .0028, 360))
    for p in D: p.swell = (A(0, 0, 0), K)
    forge('charm_' + name, D, [('pelvis', None, A(0, 0, 0))], OUT[0], 384, dict(dyed=0))


CHARM = ['feather', 'dolly', 'brass', 'holed', 'key', 'whistle', 'bell', 'token']
if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]
    if what in CHARM: charm(what)
    elif what[:4] in ('hook', 'maul'): dict(hook=hook_, maul=maul)[what[:4]](None, what[4])
    else: dict(share=share_, lid=lid, leaf=leaf, fan=fan_, crook=crook, lantern=lantern)[what](None)
