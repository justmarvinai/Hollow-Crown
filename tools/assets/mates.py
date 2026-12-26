"""What you know Hob, Maud and Perrin by, whatever armour they wear: his hat and moustache, her headscarf, Perrin's cap, and what hangs from their belts.
Cut on the same stands as the clothes of Harrow Cross. Their faces are in visage.py: python townsfolk.py <folder> facem6 facef5 facef6

hob, maud, perrin: what they always wear. hob_own, maud_own, perrin_own: their own clothes, until you hand them something better.

python mates.py <folder> [name …]          Afterwards pack.py, then slim.py once.
"""
import sys
from townsfolk import *
import beards
from scipy.spatial import cKDTree


def fat(s, p, k):
    """the same piece, thicker: thin cloth over a hollow comes out torn"""
    f = p.fn; p.fn = lambda x: f(x) - k; return p
def dots(n=150, r=.115, seed=2):
    """0 to 1: evenly spread dots on something round, seen from the middle of the head"""
    i = np.arange(n) + .5; h = 1 - 2 * i / n; a = np.pi * (1 + 5 ** .5) * i; T = cKDTree(np.column_stack([np.cos(a) * np.sqrt(1 - h * h), h, np.sin(a) * np.sqrt(1 - h * h)])); return lambda q: ss(.0052, .0040, T.query(norm(q))[0] * r)


def at_belt(s, a, loose=.062, down=.015):
    """a hook on the belt, a radians round from the front, far enough out for any armour"""
    y = s.waist - down; r = s.ring(y, np.array([a]), 0., .40)[0] + loose; n = A(np.sin(a), 0, np.cos(a)); o = n * r + A(0, y, 0); return Frame(o, o + A(0, 1, 0), n), f'skirt{round(a / (2 * np.pi) * 8) % 8}_0'


def owed(s, loose=.062):
    """tally sticks for everything he owes, on a red cord"""
    g = np.random.default_rng(4); f, b = at_belt(s, np.radians(224), loose); T = [(A(.011 * (i - 2.5), -.028, .006 * (i % 2)), A(.021 * (i - 2.5) + g.uniform(-.004, .004), -.165 - g.uniform(0, .045), .006 * (i % 2) + .004)) for i in range(6)]; nick = lambda p: ss(.0016, .0008, np.abs(np.mod(p[:, 1], .0135) - .005)) * ss(-.05, -.065, p[:, 1])
    def sticks(p): return np.min([(lambda d: smax(d, np.abs(p[:, 2] - (a[2] + b_[2]) / 2) - .0052, .002))(seg(p, a, b_, .0088, .0096)) for a, b_ in T], axis=0)
    return [Piece('tallies', stitched(wood('d0a469'), nick, '4a2c16', .9, True), b, sticks, (-.085, -.235, -.012), (.085, .0, .026), .0030, 900, f, lambda p: -.0026 * nick(p), cull=False), Piece('cord', plain('a13a2a', dirt=0), b, lambda p: np.minimum(np.min([seg(p, A(0, .004, 0), a - A(0, .006, -.004), .0028) for a, _ in T], axis=0), np.minimum(np.hypot(np.hypot(p[:, 0], (p[:, 1] - .010) * .8) - .013, p[:, 2]) - .0034, smax(np.abs(rbox(p - A(0, -.046, .004), (.030, .006, .010), .006)) - .0016, -1 + 0 * p[:, 0], .001))), (-.045, -.060, -.016), (.045, .032, .024), .0028, 520, f, cull=False)]


def lost(s, loose=.062):
    """the name tags of everybody she lost count of, and linen"""
    f, b = at_belt(s, np.radians(136), loose); g = np.random.default_rng(9); H = [(.019 * (i - 2), -.060 - .017 * (i % 2) - g.uniform(0, .010), .007 * (i % 2) + .004, g.uniform(-.16, .16) + .13 * (i - 2)) for i in range(5)]
    def turn(p, h): x, y, z, a = h; q = p - A(x, y, z); return np.column_stack([q[:, 0] * np.cos(a) + q[:, 1] * np.sin(a), q[:, 1] * np.cos(a) - q[:, 0] * np.sin(a), q[:, 2]])
    def tags(p): return np.min([(lambda q: np.maximum(np.maximum(np.maximum(np.abs(q[:, 0]) - .0150, np.abs(q[:, 1]) - .029), (np.abs(q[:, 0]) + q[:, 1] - .036) * .72), np.maximum(np.abs(q[:, 2]) - .0028, .0032 - np.hypot(q[:, 0], q[:, 1] - .021))))(turn(p, h)) for h in H], axis=0)
    def name(p): i = np.argmin([np.hypot(turn(p, h)[:, 0], turn(p, h)[:, 1] * .5) for h in H], axis=0); q = np.stack([turn(p, h) for h in H])[i, np.arange(len(p))]; return band(np.mod(q[:, 1] + .03, .0115), .0045, .0068, .0006) * (np.abs(q[:, 0]) < .0115) * (q[:, 1] < .012) * ss(-.5, -.1, np.sin(q[:, 0] * 1000 + i * 3 + np.floor((q[:, 1] + .03) / .0115) * 2))
    P = [Piece('tags', stitched(wood('e0c48e'), name, '3a2412', .9, True), b, tags, (-.080, -.125, -.010), (.080, -.015, .024), .0025, 900, f, cull=False), Piece('strings', plain('b8402f', dirt=0), b, lambda p: np.minimum(np.min([seg(p, A(h[0] * .35, .004, .004), A(h[0] + .021 * np.sin(-h[3]), h[1] + .021, h[2]), .0019) for h in H], axis=0), np.hypot(np.hypot(p[:, 0], (p[:, 1] - .006) * .9) - .015, p[:, 2] - .002) - .0030), (-.075, -.075, -.012), (.075, .030, .024), .0024, 520, f, cull=False)]
    f, b = at_belt(s, np.radians(226), loose - .004); roll = lambda p: np.minimum(*(np.maximum(np.hypot(p[:, 1] + .024 + .040 * j, p[:, 2] - .010) - .0195 + .0014 * np.sin(np.hypot(p[:, 1] + .024 + .040 * j, p[:, 2] - .010) * 1500) * (np.abs(p[:, 0]) > .027), np.abs(p[:, 0]) - .030 + .004 * j) for j in (0, 1)))
    return P + [Piece('linen', plain('efe5cc', dirt=0), b, roll, (-.045, -.095, -.018), (.045, .008, .040), .0030, 620, f, fold(60, .0012), cull=False), Piece('straps', hide('6a4428'), b, lambda p: np.min([smax(np.abs(np.hypot(np.maximum(np.abs(p[:, 1] + .044) - .020, 0), p[:, 2] - .010) - .0215) - .0022, np.abs(p[:, 0] - x) - .0055, .001) for x in (-.014, .014)], axis=0), (-.030, -.100, -.020), (.030, .012, .042), .0030, 420, f, cull=False)]


def hob():
    """a hat that was slept on, a spoon in case somebody is cooking, two pawn tickets, and tally sticks for everything he owes"""
    s = Stand('m'); P = []; add = lambda *x: P.extend(x); tl = (-10, 7); a_ = lambda q: np.arctan2(q[:, 0], q[:, 2])
    rad = lambda a: .176 + .007 * np.sin(3 * a + 1.1) + .004 * np.sin(7 * a) - .030 * np.exp(-((np.mod(a + 2.35 + np.pi, 2 * np.pi) - np.pi) / .13) ** 2)
    def lay(q):                                                          # height of the brim: up in front, tired at the sides and behind
        a, r = a_(q), np.hypot(q[:, 0], q[:, 2]); k = np.maximum(r - .092, 0); return .026 + k * (.30 * np.cos(a) - .22 - .20 * np.cos(2 * a + .3) + .16 * np.sin(3 * a + .6)) - 1.4 * k ** 2
    def felt(p):
        q = s.hatspace(p, tl); q = q - A(1, 0, 0) * (.16 * np.maximum(q[:, 1] - .07, 0))[:, None]; a, r = a_(q), np.hypot(q[:, 0], q[:, 2]); crown = ell(q - A(0, .050, -.004), (.0985, .104, .119)); crown = smax(crown, -ell(q - A(.004, .172, .004), (.030, .050, .100)), .022); crown = smax(crown, -ell(q - A(-.105, .125, .055), (.036, .040, .050)), .020); crown = np.maximum(crown, .022 - q[:, 1])
        brim = smax(np.abs(q[:, 1] - lay(q)) - .0046, r - rad(a), .004); d = smin(crown, brim, .016); q0 = s.hatspace(p, tl); return np.maximum(d, -np.minimum(ell(q0, (.083, .094, .106)), np.maximum(np.hypot(q0[:, 0] / .083, q0[:, 2] / .106) * .094 - .094, np.abs(q0[:, 1]) - .03)))
    bnd = lambda p: (lambda q: ss(.0145, .0120, np.abs(q[:, 1] - .046 - .004 * np.sin(a_(q) * 2))) * (np.hypot(q[:, 0], q[:, 2] * .85) < .112))(s.hatspace(p, tl)); sweat = lambda p: (lambda q: ss(.040, .0, np.abs(q[:, 1] - .064 - .006 * np.sin(a_(q) * 5))) * (np.hypot(q[:, 0], q[:, 2]) < .13))(s.hatspace(p, tl))
    rim = lambda p: (lambda q: ss(.012, .004, rad(a_(q)) - np.hypot(q[:, 0], q[:, 2])))(s.hatspace(p, tl)); pat = lambda p: (lambda q: np.maximum(np.abs(q[:, 0] + .062 + .2 * (q[:, 1] - .1)) - .024, np.abs(q[:, 1] - .098) - .021) * 1. + 9 * (q[:, 2] > .02))(s.hatspace(p, tl))
    cl = stitched(stitched(spots(spots(plain('9b7647', dirt=0, rough=.97), '6a4d2b', 0, .45, 9), 'c2a06c', 0, .45, 14, 8), sweat, '5b4024', .45), rim, 'c9a873', .5); cl = stitched(stitched(cl, bnd, '33241d', .97), lambda p: ss(.0008, -.0008, pat(p)), '7d3d2c', .85); cl = stitched(cl, lambda p: ss(.0024, .0012, np.abs(pat(p) - .002)) * ss(-.1, .3, np.sin((p[:, 0] + p[:, 1] + p[:, 2]) * 900)), 'e6d6b0', .9)
    add(hat('hat', cl, felt, s, .235, .235, .06, .0048, 2300, lambda p: fold(22, .0034)(p) - .0014 * ss(.002, -.001, np.abs(pat(p))) + .0016 * bnd(p)))
    hs = lambda x, y, z: A(x, s.eye + .036 + y, -.012 + z); sa, sb = hs(.091, .048, .028), hs(.121, .142, -.034); sd = norm(sb - sa); F = Frame(sb + sd * .018, sb + sd * .10, norm(A(.55, .15, .9)))
    add(hat('spoon', wood('b98a55'), lambda p: np.minimum(seg(p, sa, sb, .0036, .0036), (lambda q: np.maximum(ell(q, (.0225, .034, .0100)), -ell(q - A(0, .002, .0085), (.0175, .028, .0085))))((p - F.o) @ F.R.T)), s, .19, .27, -.03, .0025, 620, cull=False))
    for i, (x, z, r_, h) in enumerate(((-.078, .080, -.30, .034), (-.094, .058, .05, .028))):                                # the tickets, each with a seal
        o = hs(x, .052, z); n = norm(A(x * 1.4, .012, z)); up = norm(A(.0, 1, 0) + .35 * n * 0 + np.cross(n, A(0, 1, 0)) * r_); f = Frame(o + n * .016, o + n * .016 + up, n); ink = lambda p, h=h: band(np.mod(p[:, 1], .0082), .0024, .0040, .0005) * (np.abs(p[:, 0]) < .013) * ss(-.3, .1, np.sin(p[:, 0] * 900 + np.floor(p[:, 1] / .0082) * 5)) * (p[:, 1] < h - .007)
        pp = stitched(stitched(plain('cdb98a' if i else 'b99c66', dirt=0), ink, "4a3626", .8, True), lambda p, h=h: ss(.0052, .0044, np.hypot(p[:, 0] - .008, p[:, 1] - h + .011)), 'a5352a', .95, True); q = Piece(f'ticket{i}', pp, 'head', lambda p, h=h: rbox(p - A(0, h * .5 - .004, .006 * np.sin(1.) - 0) - np.column_stack([0 * p[:, 0], 0 * p[:, 0], .16 * p[:, 1] - .10 * p[:, 0] ** 2 / .02]), (.0175, h * .5 + .004, .0012), .0018), (-.024, -.012, -.012), (.024, h + .010, .022), .0016, 300, f, cull=False, density=1.4); q.group = 'hat'; add(q)
    add(s.crop('hair', '8d6b41', 'bb9863', '4f3820', [(0, .058), (.5, .05), (.9, .024), (1.05, -.004), (1.2, -.040), (1.36, .004), (1.85, .000), (2.1, -.036), (2.5, -.078), (3.15, -.090)], (.007, .009), 1200, 3))
    sc = Sculpt('m', 6); y = sc.f.head.y; lo, hi = (-.12, y - .24, -.10), (.12, y + .06, .15); sk = Grid(sc.f.full, lo, hi, .003); B = beards.Beard(sc, sk); on = (.0015, .0045, .0055, .0050, .0020)                          # a moustache that filters soup
    B.add([(2.2, -45, 98), (12, -47, 95), (23, -53, 87), (33, -64, 80), (38, -80, 75)], (3.6, 6.4, 7.2, 6.0, .4), (2.6, 4.6, 5.0, 4.0, .4), on=on); B.add([(3, -50, 98), (12, -55, 95), (22, -63, 88), (30, -76, 81), (33, -90, 77)], (3.2, 5.6, 6.2, 5.0, .4), (2.6, 4.4, 4.6, 3.6, .4), on=on); B.add([(5, -43.5, 97), (17, -45, 91), (28, -51, 83), (37, -62, 76)], (2.4, 4.4, 4.6, .4), (1.8, 3.2, 3.2, .4), on=on[:3] + (.0015,))
    B.col = ('a0703f', 'd8b27c', '4a2d18'); h = B.done(lambda q: np.full(len(q), 1.)); own = lambda x: (*h.paint(x)[:4], np.zeros(len(x['p']))); m = Piece('moustache', own, 'head', h.fn, (-.055, y - .105, .05), (.055, y - .03, .125), .0013, 1500, edge=.004, cull=False, density=1.2); m.solo = True; add(m)
    add(*grouped('belt', *owed(s))); return s, P


def maud():
    """a headscarf knotted over the forehead, a braid that won't stay in, the name tags of everybody she lost count of, and linen"""
    s = Stand('f'); P = []; add = lambda *x: P.extend(x); el = [(0, .062), (.35, .066), (.7, .054), (.95, .034), (1.15, .010), (1.4, -.018), (1.8, -.044), (2.3, -.068), (3.15, -.080)]; cap = V.cap_of(s.head, s.f.head, el, [(-.10, .009), (0, .0125), (.05, .0150), (.10, .0150)])
    Q = lambda p: np.column_stack([p[:, 0], p[:, 1] - s.eye, p[:, 2]]); kn = A(.004, .0850, .0985)
    def wrap(p):
        q = Q(p); a = np.arctan2(q[:, 0], q[:, 2] + .012); v = q - kn; way = np.arctan2(np.abs(v[:, 0]), -v[:, 2] + .02); r = np.linalg.norm(v, axis=1); pull = np.sin(way * 15 + 2.2 * noise(p, 16, 2, 3)) * ss(.02, .06, r) * ss(.20, .08, r); d = cap(q) - .0024 * pull; d = smin(d, ell(q - A(0, .006, -.108), (.050, .046, .036)) - .0022 * np.sin(a * 0 + q[:, 0] * 130 + q[:, 1] * 60), .024)
        d = smin(d, smax(np.abs(cap(q) - .0005) - .0042, np.abs(q[:, 1] - np.interp(np.abs(a), *zip(*el)) - .009) - .0080, .004), .002); return d
    def knot(p):
        q = Q(p) - kn; q = np.column_stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]]); d = ell(q, (.0165, .0135, .0135)); c, n = np.cos(.66), np.sin(.66); e = q - A(.0385, .0270, .0); u = np.column_stack([e[:, 0] * c + e[:, 1] * n, e[:, 1] * c - e[:, 0] * n, e[:, 2] - .14 * e[:, 0] + .010 * np.sin(e[:, 0] * 60)]); w = .0200 * np.clip(1 - np.abs((u[:, 0] - .006) / .040) ** 2.4, .02, 1); lobe = smax(np.maximum(np.abs(u[:, 1]) - w, np.abs(u[:, 0]) - .040), np.abs(u[:, 2] - .0020 * np.sin(u[:, 1] * 260)) - .0052, .004); return smin(d, lobe, .006)
    dt = dots(); sp = lambda x: dt(Q(x['p']) - A(0, .025, -.015)); red = plain('b3392c', accent=sp, accentc='f0e2c2', dirt=0)
    add(hat('scarf', red, wrap, s, .15, .18, .13, .0042, 2100, fold(24, .0016))); add(hat('knot', plain('a83327', accent=lambda x: ss(.0036, .0026, np.hypot(np.mod(x['p'][:, 0] + .1, .019) - .0095, np.mod(x['p'][:, 1], .019) - .0095)), accentc='f0e2c2', dirt=0), knot, s, .12, .17, -.045, .0026, 900, fold(46, .0018), cull=False))
    hl = [(0, .055), (.3, .050), (.6, .038), (.9, .016), (1.08, -.016), (1.22, -.040), (1.36, -.022), (1.6, .0), (2.0, -.05), (2.5, -.085), (3.15, -.095)]; add(s.crop('hair', '54392a', '8f6e55', '2a1a12', hl, (.0075, .0080), 1300, 4))
    st = lambda p: (lambda q: ss(.012, .004, np.abs(q[:, 0] - .026 - .25 * np.maximum(.06 - q[:, 1], 0))) * (q[:, 2] > .02))(Q(p)); P[-1].paint = stitched(P[-1].paint, st, 'c9c2b6', .8) if hasattr(P[-1], 'paint') else None
    e = s.eye; curl = lambda p: np.min([seg(p, A(g * .0745, e - .010, .040), A(g * .0790, e - .040, .046), .0036, .0040) for g in (1, -1)] + [seg(p, A(g * .0790, e - .040, .046), A(g * .0755, e - .070, .038), .0040, .0008) for g in (1, -1)], axis=0); add(Piece('locks', P[-1].paint, 'head', curl, (-.095, e - .09, .02), (.095, e + .005, .065), .0026, 360, cull=False, density=1.2))
    add(*grouped('belt', *lost(s))); return s, P


def hob_own():
    """a striped shirt, a jerkin that has been let out twice, knee pads because of the knees"""
    s = Stand('m', belly=.036); P = []; add = lambda *x: P.extend(x); W = s.waist; r = s.L1 + .035; cream, ox = 'e4d5b0', '7c3f2a'
    stripe = lambda x: (lambda t, on: np.where(on, ss(.0045, .003, np.abs(np.mod(t, .030) - .015)), ss(.0045, .003, np.abs(np.mod(x['p'][:, 0], .030) - .015))))(*s.arm(x['p'])); add(s.top('shirt', plain(cream, accent=stripe, accentc='b9772f', dirt=.1), s.garment(W, r, .019, s.neckline(.045, vee=.045), blouse=.004, folds=.0055), W, r, 2100, relief=fold(16, .008))); add(s.cuff('rolls', plain('d8c79f', accent=stripe, accentc='b9772f', dirt=.1), r - .012, .024, .026, .012))
    vn = s.neckline(.10, vee=.080); lea = hide(ox, dark='2a120a'); front = lambda p: np.abs(p[:, 0] - .004) + 9 * (p[:, 2] < 0); q_ = lambda p: quilt(np.arctan2(p[:, 0], p[:, 2]) * .17, p[:, 1] + .3 * np.arctan2(p[:, 0], p[:, 2]) * .17 * 0, .046, .0040)
    seam = lambda p: np.maximum(band(front(p), .013, .0155, .0008), band(vn(p) - p[:, 1], .010, .0125, .0008) * (p[:, 1] < s.nk - .085) * (p[:, 2] > 0)); add(s.top('jerkin', stitched(stitched(spots(lea, '5a2c1c', 0, .4, 12, 5), lambda p: ss(.0024, .0012, front(p)), '1c0d08', .9), seam, 'd9b483', .75), s.garment(W - .04, .020, .031, vn, blouse=.004, folds=.0022, k=1), W - .04, .02, 2200, .0054, relief=lambda p: q_(p) * ss(.022, .03, front(p)) + fold(20, .003)(p)))
    add(s.skirt('skirts', stitched(spots(lea, '5a2c1c', 0, .4, 12, 5), lambda p: 0 * p[:, 0]), W + .008, .70, .030, .060, 7, .010, .07, 2 * np.pi - .07, seed=.8, res=(97, 12), thick=.010)); pts = [s.on(.004, y, .034)[0] for y in np.linspace(W + .055, s.nk - .20, 5)]; add(button('buttons', pts, metal(base='c9a24a', wear=.5), 'chest', .0095))
    o, n = s.on(-.085, W + .225, .0385); add(Piece('patch', stitched(plain('3f7d74', dirt=0), lambda p: ss(.0020, .0010, np.abs(np.maximum(np.abs(p[:, 0]) - .026, np.abs(p[:, 1]) - .030) + .0055)) * ss(-.1, .3, np.sin((p[:, 0] + p[:, 1]) * 700)), 'f6e9c6', 1.), 'chest', lambda p: rbox(p - np.column_stack([0 * p[:, 0], 0 * p[:, 0], -.9 * p[:, 0] ** 2]), (.026, .030, .0030), .0032), (-.034, -.038, -.034), (.034, .038, .012), .0030, 360, Frame(o, o + A(.004, 1, 0), n), cull=False))
    add(s.belt('belt', W + .002, .026, hide('452818', orn=lambda l: ss(.0045, .0025, np.hypot(np.mod(np.arctan2(l[:, 0], l[:, 2]) * .17, .040) - .020, l[:, 1] - W - .002))), .038, th=.0055)); o, n = s.on(0, W + .002, .046); add(buckle('buckle', o, n, metal(base=GILT, wear=.4), .034, .030, r=.0044)); add(bag('purse', *s.on(-.115, W - .020, .050), (.030, .034, .020), hide('9a6a38'), flap=False)); add(bag('box', *s.on(.125, W - .016, .050), (.038, .036, .020), hide('5b3420')))
    add(s.legs('trousers', stitched(spots(plain('6a5741', dirt=.45), '4e3f2e', 0, .4, 9, 4), lambda p: 0 * p[:, 0]), .15, None, .016, 1700, fold(14, .007), blouse=.016)); add(s.shoes('boots', hide('4a2d1c'), .24, .012, 1700, turn=.040, heel=.006)); k = s.J['shinL']
    pad = lambda p: (lambda x, y, z: smax(np.abs(s.soft(p, 1) - .030 - .014 * np.clip(1 - (x / .055) ** 2 - (y / .066) ** 2, 0, 1)) - .0058, np.maximum((np.hypot(x / .055, y / .068) - 1) * .055, .0 - z), .003))(np.abs(p[:, 0]) - k[0], p[:, 1] - k[1] - .012, p[:, 2] - k[2] + .0)
    st = lambda p: (lambda e: band(e, -.012, -.0096, .0008))((np.hypot((np.abs(p[:, 0]) - k[0]) / .055, (p[:, 1] - k[1] - .012) / .068) - 1) * .055); add(Piece('pads', stitched(hide('8a5530'), st, 'e6cfa0', .8), s.skin, pad, (-.24, k[1] - .08, 0), (.24, k[1] + .10, .20), .0048, 900, None, fold(24, .003)))
    def strap(p): x, y = np.abs(p[:, 0]) - k[0], p[:, 1] - k[1]; return smax(np.abs(s.soft(p, 1) - .021) - .0040, np.maximum(np.minimum(np.abs(y - .046) - .008, np.abs(y + .028) - .008), np.abs(p[:, 0]) * 0 - 1), .002)
    add(Piece('padstraps', hide('4a2c1a'), s.skin, strap, (-.24, k[1] - .05, -.14), (.24, k[1] + .07, .18), .0048, 900)); add(s.scarf('neckcloth', plain('2f8279', accent=lambda x: ss(.45, .62, np.sin(x['p'][:, 1] * 210 + x['p'][:, 0] * 60) * .5 + .5) * .35, accentc='8fc4b4', dirt=0), r=.024, R=.076, drop=.036, tails=.07)); add(*owed(s, .046)); return s, P


def maud_own():
    """a grey-blue work dress with the sleeves up, and an apron that has seen everything except rest"""
    s = Stand('f', belly=.022); P = []; add = lambda *x: P.extend(x); W = s.waist + .02; slate, lin = '56707f', 'ece1c8'; r = s.L1 - .012; mark = lambda b: spots(spots(b, 'b99a55', 0, .42, 9, 4), '7f9a72', 0, .30, 13, 9)
    add(s.top('dress', plain(slate, accent=lambda x: ss(.0032, .0020, np.abs(x['p'][:, 0])) * (x['p'][:, 2] > 0) * .8, accentc='2b3947', dirt=.08), s.garment(W - .03, r, .019, s.neckline(.012), blouse=.008, folds=.0055), W - .03, r, 2300, relief=fold(16, .007))); add(s.cuff('rolls', plain('e2d7bd', dirt=0), r - .010, .020, .028, .012)); add(fat(s, s.collar('collar', plain(lin, dirt=0), .032, .018, .030), .0022))
    add(s.skirt('skirt', plain(slate, accent=lambda x: band(x['uv'][:, 1], .90, .93) + band(x['uv'][:, 1], .95, .965), accentc='2b3947', dirt=.35), W, .070, .022, .145, 10, .018, seed=1.0))
    lap = s.skirt('lap', mark(plain(lin, accent=lambda x: band(x['uv'][:, 1], .90, .915, .004), accentc='b3392c', dirt=.2)), W + .012, .17, a0=-1.45, a1=1.45, lift=.011, res=(65, 18), taper=-.05, over=True); add(*grouped('apron', lap, s.belt('string', W + .012, .017, hide('6a4026', orn=lambda l: 0 * l[:, 0]), .033))); o, n = s.on(0, W + .012, .046); add(*grouped('apron', buckle('buckle', o, n, metal(base=GILT, wear=.4), .025, .023, r=.0042)))
    top_ = W + .205; w = lambda y: .102 + .020 * ss(top_, W, y); add(*grouped('apron', Piece('bib', mark(plain(lin, accent=lambda x: band(top_ - x['p'][:, 1], .012, .017, .001), accentc='b3392c', dirt=0)), s.skin, lambda p: smax(np.abs(s.soft(p) - .034) - .0038, np.maximum(np.maximum(np.abs(p[:, 0]) - w(p[:, 1]), p[:, 1] - top_), np.maximum(W - .02 - p[:, 1], .02 - p[:, 2])), .003), (-.14, W - .04, 0), (.14, top_ + .02, .27), .005, 800, None, fold(18, .004))))
    def strap(p): q = np.abs(p[:, 0]); x = .082 + .010 * ss(top_, s.nk - .07, p[:, 1]) - .30 * np.maximum(-p[:, 2] - .03, 0); return smax(np.abs(s.soft(p, 1) - .032) - .0068, np.maximum(np.maximum(np.abs(q - x) - .014, p[:, 1] - s.nk + .030), np.maximum(top_ - .02 - p[:, 1] - 9 * (p[:, 2] < 0) * 1., np.where(p[:, 2] < 0, W + .02 - p[:, 1], -1))), .003)
    add(*grouped('apron', Piece('straps', plain(lin, dirt=0), s.skin, strap, (-.13, W, -.22), (.13, s.nk, .24), .005, 800)))
    for i, (x, y, hw) in enumerate(((-.44, .155, .050), (.43, .150, .046))):                                                 # pockets: rolls of linen in one, bottles and shears in the other
        o, n = lap.spot(x, W - y, .013); f = Frame(o, o + A(0, 1, 0), n); add(*grouped('apron', Piece(f'pocket{i}', stitched(mark(plain('ddd0b2', dirt=0)), lambda p: ss(.0020, .0010, np.abs(p[:, 1] - .036)), 'b3392c', .8, True), lap.cling, lambda p, hw=hw: rbox(p, (hw, .050, .012), .011), (-.07, -.07, -.02), (.07, .07, .03), .0045, 280, f)))
        if i == 0: add(*grouped('apron', Piece('rolls_', plain('f3ead4', dirt=0), lap.cling, lambda p: np.min([smax(np.hypot(p[:, 0] - x_, p[:, 2] - .002) - .0135 + .0010 * np.sin(np.hypot(p[:, 0] - x_, p[:, 2] - .002) * 1900) * (p[:, 1] > .06), np.abs(p[:, 1] - .048) - .024 - k_, .003) for x_, k_ in ((-.028, .0), (.002, .010), (.031, .002))], axis=0), (-.06, .02, -.018), (.06, .095, .024), .0028, 620, f, cull=False)))
        else:
            for x_, c, hh in ((-.022, '4f8f5a', .026), (.004, 'c98a2c', .020)): add(*grouped('apron', Piece(f'bottle{c}', (lambda c: (lambda q: (np.where((q['l'][:, 1] > .076)[:, None], hexc('b98a5a'), hexc(c) * (.75 + .5 * noise(q['p'], 40, 2, 1))[:, None]), 0, .20, .06)))(c), lap.cling, lambda p, x_=x_, hh=hh: np.minimum(smin(rbox(p - A(x_, .038, .002), (.0105, hh, .0095), .009), seg(p, A(x_, .06, .002), A(x_, .078, .002), .0050), .006), seg(p, A(x_, .080, .002), A(x_, .086, .002), .0052)), (x_ - .02, .0, -.014), (x_ + .02, .10, .020), .0028, 260, f, cull=False)))
            add(*grouped('apron', Piece('shears', metal(base='b9c0c8'), lap.cling, lambda p: np.min([np.hypot(np.hypot(p[:, 0] - .030 - g_ * .010, (p[:, 1] - .068) * .75) - .0095, p[:, 2] - .001) - .0025 for g_ in (1, -1)] + [seg(p, A(.030 - g_ * .006, .056, .001), A(.030 + g_ * .004, .02, .001), .0032) for g_ in (1, -1)], axis=0), (.004, .01, -.010), (.056, .092, .012), .0024, 420, f, cull=False)))
    add(s.shoes('boots', hide('4a3224'), .17, .010, 1500, turn=.030, heel=.010)); add(*lost(s, .050)); return s, P


def wires(s, loose=.062):
    """what a poacher needs before breakfast: snares, and the pegs for them"""
    f, b = at_belt(s, np.radians(222), loose); R = ((-.012, -.052, .000, .040), (.010, -.058, .007, .036), (.000, -.046, .013, .031))
    P = [Piece('snares', metal(base='c08a45', wear=.5), b, lambda p: np.min([np.hypot(np.hypot(p[:, 0] - x, (p[:, 1] - y) * .92) - r, p[:, 2] - z - .10 * (p[:, 0] - x)) - .0023 for x, y, z, r in R] + [seg(p, A(0, .010, .002), A(0, -.018, .006), .0040)], axis=0), (-.062, -.108, -.014), (.056, .016, .028), .0026, 900, f, cull=False, density=1.3)]
    g = [(-.024, -.150, -.10), (-.004, -.166, .02), (.017, -.146, .12)]
    def pegs(p): return np.min([(lambda e: smax(seg(p, A(x * .5, -.060, .016), e, .0052, .0030), -(np.hypot(p[:, 0] - x * .5 - (x + a * .04 - x * .5) * .2, p[:, 1] + .078) - .0040) * 1., .001))(A(x + a * .04, y, .018)) for x, y, a in g], axis=0)
    return P + [Piece('pegs', wood('c39a63'), b, pegs, (-.040, -.180, .004), (.040, -.050, .032), .0028, 620, f, cull=False), Piece('peg_tie', plain('6f5aa6', dirt=0), b, lambda p: smax(np.abs(rbox(p - A(0, -.070, .016), (.018, .0075, .0065), .006)) - .0020, -1 + 0 * p[:, 0], .001), (-.030, -.086, .000), (.030, -.056, .032), .0028, 260, f, cull=False)]


def pipes(s, loose=.062):
    """three pipes cut from bone: one the hounds come to, one they don't, and one for everybody else"""
    f, b = at_belt(s, np.radians(140), loose); T = ((-.018, -.072, .054, .05), (.002, -.096, .044, -.03), (.021, -.064, .036, .10))
    def pp(p):
        d = []
        for x, y, h, a in T: q = p - A(x, y, .008 + x * .1); q = np.column_stack([q[:, 0] * np.cos(a) - q[:, 1] * np.sin(a), q[:, 1] * np.cos(a) + q[:, 0] * np.sin(a), q[:, 2]]); r = np.hypot(q[:, 0], q[:, 2]); e = smax(r - .0078 - .0014 * np.cos(q[:, 1] * 95), np.abs(q[:, 1]) - h * .5, .002); e = np.maximum(e, -np.maximum(np.maximum(np.abs(q[:, 1] - h * .24) - .0042, .0015 - q[:, 2]), np.abs(q[:, 0]) - .0052)); d.append(np.maximum(e, -np.minimum.reduce([np.hypot(q[:, 0], (q[:, 1] + k * h) / 1.) - .0019 + 9 * (q[:, 2] < .003) for k in (.05, .20, .33)])))
        return np.min(d, axis=0)
    ring = lambda p: np.max([band(np.abs(p[:, 1] - y), h * .40, h * .40 + .0022, .0005) for x, y, h, a in T], axis=0) * 1.
    return [Piece('pipes', stitched(lambda x: (hexc('e6d8b4') * (.80 + .3 * noise(x['p'] * A(1, .3, 1), 60, 2, 3))[:, None] * (1 - .6 * ss(.1, .7, x['cav']))[:, None], 0, .42, 0), ring, '7a4a2a', .7, True), b, pp, (-.040, -.128, -.008), (.040, -.028, .026), .0021, 1000, f, cull=False, density=1.4), Piece('pipecords', plain('6f5aa6', dirt=0), b, lambda p: np.minimum(np.min([seg(p, A(x * .3, .004, .004), A(x - np.sin(a) * h * .4, y + h * .5, .008 + x * .1), .0021) for x, y, h, a in T], axis=0), np.hypot(np.hypot(p[:, 0], (p[:, 1] - .006) * .9) - .014, p[:, 2] - .002) - .0030), (-.040, -.080, -.012), (.040, .030, .024), .0024, 520, f, cull=False)]


def perrin():
    """a cap with flaps that never both stay up, snare wire round it, hair cut with the same knife as everything else"""
    s = Stand('f'); P = []; add = lambda *x: P.extend(x); tl = (-7, 5); hq = lambda p: s.hatspace(p, tl); a_ = lambda q: np.arctan2(q[:, 0], q[:, 2]); LOW = ((0, .020), (.5, .018), (1.0, .003), (1.45, -.006), (1.9, -.022), (2.4, -.056), (3.15, -.070)); low = lambda a: np.interp(np.abs(a), *zip(*LOW)); shell = lambda q, g=0.: ell(q - A(0, .008, -.003), (.0905 + g, .103 + g, .1130 + g))
    gore = lambda q: np.min([np.abs(q[:, 0]), np.abs(q[:, 2] + .006) + 9 * (q[:, 1] < .02)], axis=0)
    def cap_(p):
        q = hq(p); q = q - A(0, 0, 1) * (-.10 * np.maximum(q[:, 1] - .07, 0))[:, None]; d = shell(q) + .0016 * ss(.006, .001, gore(q)) - .0022 * np.sin(a_(q) * 5 + 40 * q[:, 1]) * ss(.0, .05, q[:, 1]) * ss(.10, .06, q[:, 1]); d = np.minimum(d, sphere(q - A(0, .1125, -.003), .0085)); q0 = hq(p); return np.maximum(smax(d, low(a_(q0)) - q0[:, 1], .004), -ell(q0, (.083, .094, .106)))
    lea = hide('7a6238', dark='2c2312', rough=.72); seams = lambda p: (lambda q: ss(.0022, .0010, np.abs(gore(q) - .0050)) * ss(-.2, .3, np.sin((q[:, 0] + q[:, 1] + q[:, 2]) * 850)))(hq(p)); dark = lambda p: (lambda q: ss(.0020, .0008, gore(q)))(hq(p))
    add(hat('cap', stitched(stitched(spots(lea, '54452a', 0, .5, 13, 6), dark, '1f170c', .8), seams, 'd8c79a', .85), cap_, s, .135, .17, .06, .0042, 1700, fold(26, .0024)))
    rab = fur('8f7f68', 'e0d3bb', '4a3c2c', f=52.); add(hat('capfur', rab, lambda p: (lambda q: np.hypot(shell(q, .001), q[:, 1] - low(a_(q)) - .004) - .0135)(hq(p)), s, .135, .10, .07, .0044, 1300, lambda p: fur_relief(p, 52., .0042)))
    def flap(g, up):
        o = A(g * .0905, .016, -.010); u = norm(A(g * np.cos(up), np.sin(up), -.16)); v = norm(A(0, 0, 1) - u * (u @ A(0, 0, 1))); w = np.cross(v, u) * g; w = w if w[1] > 0 else -w
        def loc(p): q = hq(p) - o; x = q @ u; return x, q @ v, q @ w - (1.6 if up > 0 else -2.6) * np.maximum(x, 0) ** 2 * np.sign(np.sin(up) + .01) * (1 if up > 0 else -1)
        def board(p, t, off, k=0.): x, y, z = loc(p); h = .036 - .010 * np.clip(x / .09, 0, 1) - k; return smax(np.maximum(smax(np.abs(y) - h, np.hypot(np.maximum(x - .058, 0), y) - h, .003), np.abs(x - .036) - .062 + k), np.abs(z - off) - t, .0025)
        edge = lambda p: (lambda x, y, z: ss(.0018, .0008, np.abs(np.maximum(np.abs(y) - .036 + .010 * np.clip(x / .09, 0, 1), np.hypot(np.maximum(x - .058, 0), y) - .026) + .0055)) * ss(-.2, .3, np.sin((x + y) * 800)))(*loc(p)); tip = lambda x, z=0.: o + u * x + w * ((1.6 if up > 0 else -2.6) * x * x * (1 if up > 0 else -1) * np.sign(np.sin(up) + .01) + z)
        n = 'r' if g < 0 else 'l'; add(hat(f'flap{n}', stitched(spots(lea, '54452a', 0, .5, 13, 6), edge, 'd8c79a', .85), lambda p: board(p, .0036, .0030), s, .22, .16, .10, .0036, 420, fold(30, .002), cull=False)); add(hat(f'flapfur{n}', rab, lambda p: board(p, .0050, -.0050, -.003), s, .22, .16, .10, .0040, 420, lambda p: fur_relief(p, 52., .0042), cull=False))
        e, d = tip(.076), A(.004 * g, -.062, .008); add(hat(f'string{n}', plain('6f5aa6', dirt=0), lambda p: (lambda q: np.minimum(np.minimum(seg(q, e, e + d * .55 + A(.006, 0, .004), .0031), seg(q, e + d * .55 + A(.006, 0, .004), e + d, .0029)), np.minimum(sphere(q - e - d, .0062), sphere(q - e, .0058))))(hq(p)), s, .23, .17, .12, .0026, 300, cull=False))
    flap(-1, .62); flap(1, -.42)
    wire = lambda q, y, k: np.hypot(shell(q, .0016), q[:, 1] - y - .0040 * np.sin(a_(q) * 2 + k)) - .0040; N = norm(A(-.50, .55, .62)); O = A(-.0503, .060, .0746) + N * .0035 + norm(A(0, 1, 0) - N * N[1]) * .010; add(hat('wire', metal(base='cf9a4e', wear=.4), lambda p: (lambda q: np.min([wire(q, .0475, 0) , wire(q, .0530, 1.5), (lambda e: np.hypot(np.linalg.norm(e - np.outer(e @ N, N), axis=1) - .017, e @ N) - .0037)(q - O)], axis=0))(hq(p)), s, .13, .15, 0., .0026, 1300, density=1.4, cull=False))
    hl = [(0, .046), (.25, .036), (.5, .050), (.75, .030), (.95, .014), (1.08, -.030), (1.22, -.052), (1.36, -.016), (1.6, .006), (2.0, -.044), (2.3, -.074), (2.7, -.080), (3.15, -.094)]; add(s.crop('hair', '5f3c22', '9a6a3c', '2b180d', hl, (.0085, .0095), 1300, 7)); hp = P[-1].paint
    def at_(a, y, out): r = np.linspace(.03, .16, 131); q = np.column_stack([np.sin(a) * r, np.full(131, y), np.cos(a) * r - .012]); k = r[np.argmax(s.head(q + A(0, s.eye, 0)) > out)]; return A(np.sin(a) * k, y + s.eye, np.cos(a) * k - .012)
    L = [(-.62, .050, -.50, .014), (-.36, .052, -.16, .010), (-.05, .052, .16, .020), (.26, .052, .34, .018), (.55, .050, .66, .006), (1.04, .010, 1.02, -.046), (-1.04, .010, -1.00, -.052), (1.98, -.040, 1.90, -.088), (-2.0, -.040, -1.94, -.082), (2.5, -.060, 2.62, -.104), (-2.55, -.060, -2.44, -.108), (3.0, -.06, 3.1, -.112)]; K = [(at_(a, y, .009), at_((a + b_) / 2, (y + z) / 2, .0125), at_(b_, z, .0085)) for a, y, b_, z in L]
    add(Piece('locks', hp, 'head', lambda p: np.min([np.minimum(seg(p, a, m, .0062, .0056), seg(p, m, b_, .0056, .0008)) for a, m, b_ in K], axis=0), (-.12, s.eye - .14, -.15), (.12, s.eye + .07, .13), .0028, 900, cull=False, density=1.2))
    add(*grouped('belt', *wires(s), *pipes(s))); return s, P


def perrin_own():
    """a coat with too many pockets, a shirt somebody else threw away, and shoes you don't hear"""
    s = Stand('f', belly=.010); P = []; add = lambda *x: P.extend(x); W = s.waist; tt = s.L1 + s.L2; moss, brown, bell = '7d8459', '6f5034', '7f69ba'; vn = s.neckline(.075, vee=.070)
    add(s.top('shirt', plain('d9cdb0', dirt=.12), s.garment(W, tt - .012, .0085, s.neckline(.020, vee=.028), blouse=.002, folds=.003), W, tt, 1500, relief=fold(18, .005)))
    twill = lambda x: ss(.2, .7, np.sin((x['p'][:, 0] + x['p'][:, 1] * 1.6 + x['p'][:, 2] * .4) * 900)) * .22; cloth = spots(spots(plain(moss, accent=twill, accentc='a2a878', dirt=.35), '5b6340', 0, .45, 9, 4), '8f8455', 0, .35, 14, 9); front = lambda p: np.abs(p[:, 0]) + 9 * (p[:, 2] < 0)
    def elbow(p): q = np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]]); t, on = s.arm(p); v = q - s.a1; return np.where(on, np.hypot(t - s.L1, (np.hypot(v[:, 1] * .4, v[:, 2] + .05)) * .9) - .062, 9)
    def patched(base):
        b = hide('7c5632', rough=.7)
        def f(x): r, h_ = list(base(x)), b(x); k = ss(.0015, -.0015, elbow(x['p'])); r[0] = mixc(np.broadcast_to(r[0], (len(k), 3)), h_[0], k); return r
        return stitched(f, lambda p: ss(.0020, .0010, np.abs(elbow(p) + .0060)) * ss(-.2, .3, np.sin((p[:, 1] + p[:, 2] * 1.3) * 700)), 'e2d3a4', .9)
    hemline = lambda p: np.maximum(band(front(p), .058, .0605, .0008) * (p[:, 1] < s.nk - .11), band(vn(p) - p[:, 1], .012, .0145, .0008) * (p[:, 2] > 0))
    add(s.top('coat', stitched(patched(cloth), hemline, 'c9bd86', .7), s.garment(W - .04, tt - .040, .0175, vn, blouse=.004, folds=.0042, cut=lambda p, t, on: np.where(~on & (p[:, 2] > 0), .030 - np.abs(p[:, 0]) + .10 * np.maximum(W + .10 - p[:, 1], 0) * 0, -1)), W - .04, tt, 2500, .0058, relief=lambda p: fold(15, .0075)(p) + .0022 * ss(.001, -.001, elbow(p))))
    add(s.cuff('turned', spots(plain('b9a672', dirt=.2), '8f7d50', 0, .4, 14, 5), tt - .062, .024, .026, .009, 700)); add(fat(s, s.collar('collar', spots(plain(brown, dirt=.1), '4c3522', 0, .4, 16, 3), .040, .040, .027, stand=.012), .0026))
    sk = s.skirt('tails', stitched(cloth, lambda p: 0 * p[:, 0]), W + .010, .500, .022, .062, 8, .013, .22, 2 * np.pi - .22, seed=1.7, res=(97, 18), thick=.010); add(sk)
    for i, (th, y, hw, hh, c) in enumerate(((.95, .150, .064, .062, '7a6a3e'), (-.95, .160, .064, .066, '5a6338'), (1.95, .140, .052, .050, brown), (-2.0, .150, .052, .052, '7d7443'))):                     # pockets, two of them too small for what is in them
        o, n = sk.spot(th, W - y, .012); f = Frame(o, o + A(0, 1, 0), n); add(Piece(f'pocket{i}', stitched(stitched(spots(plain(c, dirt=.2), '4a4028', 0, .35, 18, i), lambda p, hw=hw, hh=hh: ss(.0020, .0010, np.abs(np.maximum(np.abs(p[:, 0]) - hw, np.abs(p[:, 1]) - hh) + .0065)) * ss(-.2, .3, np.sin((p[:, 0] + p[:, 1]) * 640)), 'e2d3a4', .85, True), lambda p, hh=hh: ss(.0024, .0010, np.abs(p[:, 1] - hh * .30)), '2b2412', .8, True), sk.cling, lambda p, hw=hw, hh=hh: np.minimum(rbox(p - A(0, -.004, .004), (hw, hh, .014), .013), rbox(p - A(0, hh * .66, .014), (hw + .003, hh * .36, .010), .008)), (-.09, -.09, -.02), (.09, .09, .04), .0050, 320, f))
        if i == 0: add(Piece('net', stitched(plain('a48a52', dirt=0), lambda p: np.maximum(ss(.4, .8, np.sin((p[:, 0] + p[:, 1]) * 620)), ss(.4, .8, np.sin((p[:, 0] - p[:, 1]) * 620))), '4a3a1c', .8, True), sk.cling, lambda p: smin(ell(p - A(-.012, .070, .010), (.036, .024, .018)), ell(p - A(.022, .064, .012), (.026, .020, .017)), .012) - .0030 * np.sin(p[:, 0] * 230) * np.sin(p[:, 1] * 260 + 1), (-.06, .03, -.014), (.06, .11, .036), .0036, 420, f, cull=False))
        if i == 1:                                                       # a decoy, with an expression
            H = A(.006, .104, .016); duck = lambda p: smin(smin(ell(p - H, (.0195, .0195, .0190)), seg(p, A(-.006, .050, .008), H - A(.004, .010, 0), .0130, .0110), .010), ell(p - H - A(.029, -.004, .001), (.0185, .0048, .0105)), .005)
            def dp(x): p = x['l']; c_ = mixc(np.broadcast_to(hexc('3f6b45'), (len(p), 3)), hexc('8a5a34'), ss(.083, .078, p[:, 1])); c_ = mixc(c_, hexc('eee6d2'), band(p[:, 1], .0790, .0850, .0008)); c_ = mixc(c_, hexc('d79a35'), ss(.018, .021, p[:, 0] - H[0])); c_ = mixc(c_, hexc('14100c'), ss(.0040, .0030, np.hypot(p[:, 0] - H[0] - .006, p[:, 1] - H[1] - .006))); return c_ * (.86 + .2 * noise(x['p'], 60, 2, 3))[:, None], 0, .5, 0
            add(Piece('decoy', dp, sk.cling, duck, (-.03, .035, -.012), (.062, .130, .042), .0030, 520, f, cull=False, density=1.3))
    add(s.belt('belt', W + .002, .019, hide('4a3020', orn=lambda l: ss(.0042, .0025, np.hypot(np.mod(np.arctan2(l[:, 0], l[:, 2]) * .17, .034) - .017, l[:, 1] - W - .002))), .031, th=.0050)); o, n = s.on(0, W + .002, .039); add(buckle('buckle', o, n, metal(base='a9a294', wear=.5), .026, .024, r=.0042)); add(bag('purse', *s.on(-.098, W - .018, .043), (.026, .032, .018), hide('8a6a3c'), flap=False))
    add(s.legs('breeches', spots(plain('5a4a3a', dirt=.4), '43382c', 0, .4, 10, 6), .30, None, .018, 1500, fold(14, .007), blouse=.012)); wr = lambda p: np.mod(p[:, 1] * 24 + np.arctan2(p[:, 2], np.abs(p[:, 0]) - s.J['shinL'][0]) / (2 * np.pi), 1.)
    add(s.legs('wraps', stitched(spots(plain('a89a78', dirt=.5), '80724f', 0, .4, 12, 2), lambda p: ss(.10, .03, np.minimum(wr(p), 1 - wr(p))), '3c3322', .7), .085, .345, .0125, 1100, lambda p: .0036 * ss(.0, .5, wr(p)) * ss(1., .92, wr(p)) + fold(24, .002)(p), folds=.001)); add(s.shoes('shoes', hide('5f4229', rough=.75), .105, .010, 1300, turn=.022, heel=.0, relief=fold(26, .003)))
    add(s.scarf('scarf', plain(bell, accent=lambda x: ss(.5, .75, np.sin(x['p'][:, 1] * 190 + x['p'][:, 0] * 80) * .5 + .5) * .5, accentc='a99ad8', dirt=0), r=.030, R=.078, drop=.044, tails=.11)); add(*wires(s, .050), *pipes(s, .050)); return s, P


MATES = dict(hob=hob, maud=maud, hob_own=hob_own, maud_own=maud_own, perrin=perrin, perrin_own=perrin_own)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or list(MATES): s, P = MATES[n](); P.sort(key=lambda p: ('main', 'apron', 'hat', 'belt').index(getattr(p, 'group', None) or 'main')); hv, ht = s.sc.head_mesh(3250); v, t = s.sc.body_mesh(8900); forge(f'mate_{n}', P, s.sc.rig.bones, out, 1024, dict(body=s.w), occluder=(hv, ht) if n[-4:] != '_own' else (np.concatenate([v, hv]), np.concatenate([t, ht + len(v)])), apart=n[-4:] != '_own'); s.sc.finish(f'{out}/mate_{n}.bin')
