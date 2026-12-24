"""Hollowed people of Kingsacre. Working clothes first; what is wrong with them comes second."""
import sys
from human import *
from warden import cylx, cylz, RY


def scatter(rng, piece, K, keep):
    """random points on a built piece where keep(p, n) holds"""
    piece.build(); v, f, n = piece.v, piece.f, piece.n; t = v[f]; ar = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); i = rng.choice(len(f), K * 30, p=ar / ar.sum()); w = rng.dirichlet((1, 1, 1), len(i)); p = (t[i] * w[..., None]).sum(1); m = norm((n[f[i]] * w[..., None]).sum(1)); k = keep(p, m); return p[k][:K], m[k][:K]


def nearest_skin(src, b):
    """skin small things like the surface they grow on"""
    from scipy.spatial import cKDTree
    def g(names, W, tree): return lambda p: (names, W[tree.query(p)[1]])
    if isinstance(src.skin, str): return src.skin
    names, W = src.skin(src.q if src.sheet else src.v); return g(names, W, cKDTree(src.v))


def shirt_sdf(b, w=.0, loose=.02):
    P, C = b.J['pelvis'], b.J['chest']
    def fn(p):
        d = ell(p - C - A(0, .045, .006), (.166 + w + loose * .4, .19, .118 + loose * .4)); d = smin(d, ell(p - P - A(0, .11, .004), (.138 + w + loose, .15, .11 + loose)), .1); d = smin(d, ell(p - P - A(0, -.02, -.004), (.158 + w + loose, .12, .125 + loose)), .07); return smin(d, ell(p - A(0, 1.468 * b.h, -.02), (.145, .05, .068)), .07)
    return fn


def harvester():
    rng = np.random.default_rng(5); b = Body(1.0, 1.02, hunch=1.1); J = b.J; P = []; add = lambda *x: P.extend(x)
    linen = cloth('cfc3a4', dirt=.5, fade=.3); sack = cloth('8f7850', dirt=.5); hose = cloth('5c4a38', dirt=.6); skin = skin_paint('b98a68')
    fold = lambda f, a=.006: (lambda p: a * (noise(p * A(1, .45, 1), f, 3, 3) - .5) * 2)
    shirt = Piece('shirt', linen, b.trunk_skin(), shirt_sdf(b), (-.25, .78, -.2), (.25, 1.56, .2), .0085, 1700, None, fold(17, .009)); add(shirt)
    ap = lambda p: smin(shirt_sdf(b, .004, .026)(p), 9 + 0 * p[:, 0], .01)
    add(Piece('apron', sack, b.trunk_skin(), lambda p: smax(shell(ap(p), .005), np.maximum(np.maximum(np.abs(p[:, 0]) - .12 - .06 * ss(1.15, .95, p[:, 1]), p[:, 1] - 1.36), np.maximum(-p[:, 2] + .02, .84 - p[:, 1])), .005), (-.22, .8, 0), (.22, 1.4, .22), .0065, 1000, None, lambda p: fold(20, .004)(p) + weave(p[:, 0], p[:, 1], .007, .0008), density=1.1))
    add(Piece('rope', cloth('a68b55', dirt=.1), 'pelvis', lambda p: (np.hypot((np.hypot(p[:, 0] / .196, (p[:, 2] - .002) / .152) - 1) * .172, p[:, 1] - 1.02 - .012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 2)) - .0115) * .85, (-.24, .97, -.2), (.24, 1.07, .2), .006, 700, None, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 60 + p[:, 1] * 300)))
    add(skirt('skirt', b, linen, .30, .172, .245, .02, 9, .014, lambda q, p: .006 * (noise(np.stack([q[:, 0] * 30, q[:, 1] * 3, 0 * q[:, 0]], 1), 1, 3) - .5), res=(81, 14), thick=.008))
    hd, O = head(b, skin_paint('b98a68', b.J['head'] + HEAD_UP, glow=.9, k=1.2, beard=.35), 1.2, 1.15, .95, gaunt=1, brow=1.2, mouth=.003); add(hd)
    # straw hat
    hc = O + A(0, .088, -.014); tilt = Frame(hc, hc + A(0, 1, .06))
    def hat(p): r = np.hypot(p[:, 0], p[:, 2]); a = np.arctan2(p[:, 0], p[:, 2]); wav = .012 * np.sin(a * 3 + 1) * (r / .3) ** 2 + .006 * np.sin(a * 7); brim = np.maximum(np.abs(p[:, 1] + .02 + .11 * np.maximum(r - .1, 0) - wav) - .005, r - .285 - .006 * np.sin(a * 19)); crown = smax(shell(ell(p - A(0, .0, 0), (.122, .122, .128)), .005), -p[:, 1] - .02, .004); return smin(brim, crown, .018) * .85
    hatp = lambda p: .0016 * np.sin(np.hypot(p[:, 0], p[:, 2]) * 520 + 90 * p[:, 1]) + .0012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 70 + np.floor((np.hypot(p[:, 0], p[:, 2]) + p[:, 1] * .3) * 82) * 1.7)
    hatpaint = lambda x: (lambda n, rr: (mixc(mixc(hexc('b08a42'), hexc('e6c678'), np.clip(n * 1.1 + x['h'] * 130 + .1, 0, 1)), hexc('6d5128'), ss(.2, .9, x['cav']) * .6), 0, .8, 0))(noise(x['p'], 12, 3), 0)
    H = Piece('hat', hatpaint, 'head', hat, (-.32, -.08, -.32), (.32, .14, .32), .0065, 2200, tilt, hatp, density=1.15, cull=False); add(H)
    add(Piece('band', cloth('7c2f26', dirt=0), 'head', lambda p: smax(shell(ell(p, (.127, .127, .133)), .005), np.abs(p[:, 1] - .012) - .016, .004), (-.14, -.02, -.14), (.14, .05, .14), .005, 500, tilt))
    for c, g in SIDE.items():
        sk = b.limb_skin(['arm' + c, 'fore' + c]); add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .064, .062, linen, sk, (.6, .074, 0), None, 900, extra=lambda p, d, L: smin(np.maximum(d, p[:, 1] - L * 1.12), roll(np.hypot(p[:, 0], p[:, 2]) - .064, p[:, 1] - L * 1.08, .013), .01)))
        P[-1].relief = lambda p: .006 * (noise(p * A(1, .6, 1), 26, 3, 1) - .5) * 2
        add(limb('fore' + c, b, 'fore' + c, 'hand' + c, .043, .029, skin, sk, (.28, .049, 0), None, 500)); add(*fist('hand' + c, b, c, skin, None, False, 1000, 1.18))
        st = J['arm' + c] + (J['fore' + c] - J['arm' + c]) * 1.12; ax = norm(J['hand' + c] - J['fore' + c]); an = rng.uniform(0, 6.28, 60); u = norm(np.cross(ax, A(0, 0, 1))); w = np.cross(ax, u); rd = np.cos(an)[:, None] * u + np.sin(an)[:, None] * w; add(Piece('cuff' + c, straw_paint(), 'fore' + c, raw=tatters(rng, st + rd * .052, ax * 1.1 + rd * .5, (.07, .16), (.0045, .0085)), density=.7, cull=False, ao=.4))
        sk = b.limb_skin(['thigh' + c, 'shin' + c], .07); add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .088, .058, hose, sk, (.3, .088, .004), None, 700, extra=lambda p, d, L: d)); P[-1].relief = lambda p: .005 * (noise(p * A(1, .5, 1), 22, 3, 2) - .5) * 2
        def wrap(p, d, L): return d
        add(limb('wrap' + c, b, 'shin' + c, 'foot' + c, .053, .043, cloth('b0a07c', dirt=.75), sk, (.3, .06, -.008), None, 800)); P[-1].relief = lambda p: .0045 * (((p[:, 1] * 24 + np.arctan2(p[:, 0], p[:, 2]) / 6.283 + .6 * np.sin(np.arctan2(p[:, 0], p[:, 2]))) % 1) ** 3)
        add(boot('boot' + c, b, c, leather('59402a', .7), 1.08))
    # straw packing out of collar and a tear in the back
    K = 110; an = rng.uniform(0, 6.28, K); rd = np.stack([np.sin(an), 0 * an, np.cos(an)], 1); add(Piece('ruff', straw_paint(), 'chest', raw=tatters(rng, A(0, 1.475, J['neck'][2]) + rd * A(.082, 0, .075), rd * 1.1 + A(0, .45, 0), (.07, .17), (.005, .009)), density=.7, cull=False, ao=.4))
    p, n = scatter(rng, shirt, 90, lambda p, n: (n[:, 2] < -.35) & (np.abs(p[:, 0] - .03 - .25 * (p[:, 1] - 1.3)) < .045) & (p[:, 1] > 1.14) & (p[:, 1] < 1.42)); add(Piece('tear', straw_paint(), nearest_skin(shirt, b), raw=tatters(rng, p - n * .01, n, (.05, .14), (.005, .009)), density=.7, cull=False, ao=.4))
    p, n = scatter(rng, shirt, 15, lambda p, n: (n[:, 2] < .1) & (p[:, 1] > 1.3) & (np.hypot(p[:, 0] - .1, p[:, 1] - 1.43) < .13)); add(Piece('wort', crownwort_paint, nearest_skin(shirt, b), raw=crownwort(rng, p, n, (.024, .042)), density=1.4, cull=False, ao=.3))
    q = rng.uniform(-.6, 1.1, 7) + 2.2; R = .12; hp = tilt.back(np.column_stack([np.sin(q) * R, np.full(7, .012) + rng.uniform(-.008, .03, 7), np.cos(q) * R])); add(Piece('hatwort', crownwort_paint, 'head', raw=crownwort(rng, hp, np.column_stack([np.sin(q), 0 * q + .8, np.cos(q)]), (.026, .042)), density=1.4, cull=False, ao=.3))
    return b, P


def levy():
    rng = np.random.default_rng(9); b = Body(1.02, 1.07, hunch=.35); J = b.J; P = []; add = lambda *x: P.extend(x); C = J['chest']
    red = cloth('8e2f2a', dirt=.3, fade=.25); redq = lambda p: quilt(*cylc(p, R=.17), .05, .0075); steelk = steel('949ba3', .46, wear=1.2, grime='4a2f1c'); lt = leather('5e4128'); hose = cloth('4d4a42', dirt=.6); skin = skin_paint('c0906e')
    jack = Piece('jack', red, b.trunk_skin(), shirt_sdf(b, .02, .02), (-.27, .78, -.22), (.27, 1.56, .22), .0085, 1900, None, redq); add(jack)
    add(skirt('skirt', b, red, .30, .19, .262, .02, 7, .006, lambda q, p: quilt(q[:, 0] * 1.42, q[:, 1] * .30, 1.42 / 28, .007), res=(81, 14), thick=.016))
    # one good piece of iron: a plain breastplate, badly strapped
    bd = lambda p: smin(ell(p - C - A(0, .02, .035), (.186, .2, .148)), ell(p - C - A(0, -.06, .07), (.13, .15, .112)), .06); bc = lambda p: np.maximum(np.maximum(C[1] - .13 - p[:, 1], .078 - np.hypot(np.abs(p[:, 0]) - .25, p[:, 1] - C[1] - .1)), np.maximum(.1 - np.hypot(p[:, 0], (p[:, 1] - C[1] - .24)), .0 - p[:, 2]))
    add(Piece('breast', steelk, 'chest', lambda p: np.minimum(smax(bd(p), bc(p), .008), roll(bd(p), bc(p), .0095)), (-.24, C[1] - .18, -.03), (.24, C[1] + .24, .26), .0068, 1700, None, lambda p: -.004 * ss(.6, .72, noise(p, 9, 2, 3)), density=1.05))
    for g in (1, -1): add(Piece(f'strap{g}', lt, 'chest', lambda p, g=g: smax(shell(shirt_sdf(b, .02, .045)(p), .0045), np.abs(p[:, 0] - g * (.11 - .5 * np.maximum(1.3 - p[:, 1], 0) * (p[:, 2] < 0) * g * 1.)) - .021, .004) + 9 * ((p[:, 2] > .05) & (p[:, 1] < 1.42)), (-.2, 1.1, -.2), (.2, 1.56, .16), .0065, 520))
    bel = lambda p: (np.hypot(p[:, 0] / .222, (p[:, 2] + .0) / .175) - 1) * .197; add(Piece('belt', lt, 'pelvis', lambda p: smax(shell(bel(p), .006), np.abs(p[:, 1] - 1.02) - .024, .004), (-.25, .97, -.2), (.25, 1.07, .2), .0065, 700)); add(Piece('buckle', steelk, 'pelvis', lambda p: np.maximum(shell(rbox(p - A(0, 1.02, .183), (.032, .031, .007), .008), .0055), np.abs(p[:, 2] - .183) - .008), (-.06, .97, .15), (.06, 1.07, .21), .004, 300, density=1.2))
    add(Piece('knife', leather('3c2a1c'), 'pelvis', lambda p: seg(p, A(.2, 1.03, .07), A(.245, .8, .1), .02, .011), (.15, .76, .03), (.3, 1.08, .14), .006, 260))
    # mail collar and kettle hat
    nk = lambda p: (np.hypot(p[:, 0], p[:, 2] + .012) - .088 - .75 * np.maximum(1.56 - p[:, 1], 0) - 1.5 * np.maximum(1.47 - p[:, 1], 0)) * .75
    add(Piece('collar', mail('7d8083'), lambda p: (['neck', 'chest'], np.stack([ss(1.47, 1.58, p[:, 1]), 1 - ss(1.47, 1.58, p[:, 1])], 1)), lambda p: smax(shell(nk(p), .007), np.maximum(1.41 - p[:, 1] + .012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9), p[:, 1] - 1.61), .006), (-.29, 1.36, -.29), (.29, 1.65, .29), .008, 1200, None, lambda p: rings(*cylc(p, (0, 0, -.012), .15), .014)))
    hd, O = head(b, skin_paint('c0906e', J['head'] + HEAD_UP, glow=.9, k=1.2, beard=.7), 1.2, .95, 1.12, gaunt=0, brow=1.1); add(hd); hc = O + A(0, .07, -.01); tilt = Frame(hc, hc + A(0, 1, .03))
    def kettle(p): r = np.hypot(p[:, 0], p[:, 2] * .96); br = np.abs(p[:, 1] + .012 + .42 * np.maximum(r - .108, 0)) - .0045; brim = np.maximum(br, r - .212); cr = smax(smin(ell(p, (.118, .135, .124)), np.maximum(ell(p, (.2, .149, .142)), np.abs(p[:, 0]) - .005), .02), -p[:, 1] - .015, .003); return np.minimum(smin(brim, cr, .012), np.hypot(r - .212, p[:, 1] + .012 + .42 * .104) - .0085)
    khr = lambda p: .003 * ss(.013, .011, np.abs(p[:, 1] - .016)) + .004 * ss(.0085, .006, np.hypot(((np.arctan2(p[:, 0], p[:, 2]) * 8 / 6.283) % 1 - .5) * .094, p[:, 1] - .016)) - .004 * ss(.6, .7, noise(p, 9, 2, 12))
    add(Piece('kettle', steelk, 'head', kettle, (-.24, -.09, -.24), (.24, .17, .24), .0058, 2400, tilt, khr, density=1.3, cull=False)); add(Piece('chin', lt, 'head', lambda p: smax(shell(ell(p - O - A(0, -.02, .012), (.1, .142, .1)), .004), np.maximum(np.abs(p[:, 2] - O[2] - .012 - .15 * (p[:, 1] - O[1])) - .011, p[:, 1] - O[1] - .06), .003), O + A(-.14, -.2, -.08), O + A(.14, .08, .1), .0055, 420))
    for c, g in SIDE.items():
        sk = b.limb_skin(['arm' + c, 'fore' + c]); add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .074, .06, red, sk, (.35, .078, 0), lambda u, v: quilt(u, v, .046, .007), 1000)); add(limb('fore' + c, b, 'fore' + c, 'hand' + c, .058, .043, red, sk, (.25, .062, 0), lambda u, v: quilt(u, v, .042, .006), 700)); add(*fist('hand' + c, b, c, lt, (.053, .058, -.055, .0, lt), False, 1000, 1.18))
        fe = Frame(J['fore' + c], J['hand' + c], (0, 0, 1)); sp = Frame(J['arm' + c], J['fore' + c], (0, 0, 1)); d = lambda p: ell(p - A(g * .004, .005, 0), (.112, .108, .125)); cu = lambda p, g=g: np.maximum(p[:, 1] - .07, -g * p[:, 0] - .05)
        if c == 'R': add(Piece('spaulder', steelk, 'pad' + c, lambda p: np.minimum(smax(shell(d(p), .005), cu(p), .004), roll(d(p), cu(p), .009)), (-.15, -.14, -.16), (.15, .1, .16), .0065, 1100, sp, lambda p: -.004 * ss(.6, .72, noise(p, 10, 2, 7)), density=1.1))
        sk = b.limb_skin(['thigh' + c, 'shin' + c], .07); add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .092, .062, hose, sk, (.3, .094, .004), None, 700)); P[-1].relief = lambda p: .005 * (noise(p * A(1, .5, 1), 22, 3, 2) - .5) * 2
        add(limb('shin' + c, b, 'shin' + c, 'foot' + c, .06, .052, leather('4f3825'), sk, (.3, .066, -.008), None, 800)); P[-1].relief = lambda p: .004 * ss(.012, .008, np.abs(p[:, 1] - .3)) + .004 * ss(.012, .008, np.abs(p[:, 1] - .12)); add(boot('boot' + c, b, c, leather('4f3825'), 1.1))
        fk = Frame(J['shin' + c], J['foot' + c], (0, 0, 1)); add(Piece('knee' + c, steelk, 'shin' + c, lambda p: smax(shell(ell(p - A(0, 0, .012), (.075, .072, .078)), .005), np.maximum(np.abs(p[:, 1]) - .05, -p[:, 2] - .005), .004), (-.1, -.08, -.03), (.1, .08, .11), .006, 500, fk))
    K = 70; an = rng.uniform(0, 6.28, K); rd = np.stack([np.sin(an), 0 * an, np.cos(an)], 1); add(Piece('ruff', straw_paint(), 'chest', raw=tatters(rng, A(0, 1.46, J['neck'][2]) + rd * A(.12, 0, .12), rd + A(0, .3, 0), (.06, .13), (.005, .009)), density=.7, cull=False, ao=.4))
    p, n = scatter(rng, jack, 17, lambda p, n: (np.hypot(p[:, 0] - .13, p[:, 1] - 1.42) < .13) & (n[:, 1] > -.2) & (n[:, 2] < .5)); add(Piece('wort', crownwort_paint, nearest_skin(jack, b), raw=crownwort(rng, p + n * .008, n, (.026, .044)), density=1.4, cull=False, ao=.3))
    return b, P


def tools():
    """scythe and bill, modelled along +z through the right hand grip"""
    f = Frame(A(0, 0, 0), A(0, 0, 1), (0, 1, 0)); bones = [('gripR', None, A(0, 0, 0))]; iron = steel('8d949c', .42, wear=1.4, grime='4a2c18')      # local: y = along the shaft
    def ash(x): l = x['l']; n = noise(l * A(30, 2.4, 30), 1, 3); return mixc(hexc('6e4d2c'), hexc('b08a56'), n) * (1 - .35 * ss(.15, .7, x['cav']))[:, None], 0, .62, 0
    bend = lambda y: .05 * np.sin((y + .5) * 2.1)
    def snath(p): q = p.copy(); q[:, 2] -= bend(p[:, 1]); return np.minimum(seg(q, A(0, -.62, 0), A(0, 1.02, 0), .0185, .0165), seg(q, A(0, .42, -.01), A(0, .42, -.12), .0135, .0145))
    def sblade(p):                                                  # long curved edge sweeping to one side
        q = p - A(0, 1.0, bend(1.0)); a = np.arctan2(-q[:, 2] - .0, -(q[:, 1] - .0 - .85)); r = np.hypot(q[:, 2], q[:, 1] - .85 + 0); r0 = .85; t = np.clip(a / .98, 0, 1); w = .046 * (1 - t ** 1.7) + .003; mid = r - r0 + w * .5; d = np.maximum(np.abs(mid) - w, np.abs(q[:, 0]) - .0045 * np.clip((w - mid) / w * .5, .2, 1)); back = np.maximum(np.hypot(mid - w * .85, q[:, 0]) - .0068, -9); d = np.minimum(d, back); return np.maximum(d, np.maximum(-a, a - .98) * .85) * .8
    S = [Piece('snath', ash, 'gripR', snath, (-.03, -.66, -.16), (.03, 1.06, .1), .0055, 1100, f), Piece('blade', iron, 'gripR', sblade, (-.03, .92, -.78), (.03, 1.5, .1), .0045, 2200, f, density=1.2, edge=.004), Piece('collar', iron, 'gripR', lambda p: np.minimum(seg(p - A(0, 0, bend(1.)), A(0, .95, 0), A(0, 1.03, 0), .0225, .0225), rbox(p - A(0, 1.0, bend(1.) - .012), (.012, .05, .03), .006)), (-.05, .9, -.06), (.05, 1.08, .1), .005, 400, f)]
    forge('scythe', S, bones, OUT, 512, dict(tip=1.2))
    shaft = lambda p: seg(p, A(0, -.85, 0), A(0, 1.0, 0), .0175, .0165)
    def bill(p):                                                    # hook, spike and beak
        y, z = p[:, 1], p[:, 2]; spike = (np.abs(z) + np.abs(p[:, 0]) * 1.8 - .02 * np.clip((1.5 - y) / .24, 0, 1.2)) * .6; spike = np.maximum(spike, np.maximum(1.2 - y, y - 1.5)); body = np.maximum(np.abs(z - .012) - .034, np.maximum(1.0 - y, y - 1.27)); hook = np.maximum(np.abs(np.hypot(z - .062, y - 1.2) - .072) - .02 * np.clip(1.25 - (y - 1.2) * -4, .3, 1), np.maximum(.01 - z, -(y - 1.13))); beak = np.maximum(np.abs(y - 1.16 + (z + .03) * .22) - .024 * np.clip((z + .15) / .12, 0, 1), z + .02); pl = np.minimum(np.minimum(body, hook), beak); return np.minimum(spike, np.maximum(pl, np.abs(p[:, 0]) - .0062)) * .8
    S = [Piece('shaft', ash, 'gripR', shaft, (-.03, -.88, -.03), (.03, 1.03, .03), .0055, 600, f), Piece('head', iron, 'gripR', bill, (-.03, .98, -.17), (.03, 1.52, .16), .004, 1900, f, density=1.25, edge=.004), Piece('socket', iron, 'gripR', lambda p: np.minimum(seg(p, A(0, .9, 0), A(0, 1.04, 0), .021, .024), np.minimum(rbox(p - A(.017, .78, 0), (.0035, .13, .009), .003), rbox(p - A(-.017, .78, 0), (.0035, .13, .009), .003))), (-.04, .62, -.04), (.04, 1.08, .04), .0045, 600, f)]
    forge('bill', S, bones, OUT, 512, dict(tip=1.5))


if __name__ == '__main__':
    what = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else '../../assets/people'; size = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
    if what == 'tools': tools()
    else: b, P = globals()[what](); forge(what, P, b.all_bones(), OUT, size, dict(height=1.8))
