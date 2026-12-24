"""The Warden's starting kit: a hired guard's harness. Good steel, badly matched, looked after."""
import sys
from human import *

BLUE, CREAM = '2c4f8f', 'd9cba6'


def torso_sdf(b, grow=0.):
    P, C = b.J['pelvis'], b.J['chest']
    def fn(p):
        d = ell(p - C - A(0, .045, .008), (.172 + grow, .185 + grow, .128 + grow)); d = smin(d, ell(p - P - A(0, .10, .004), (.142 + grow, .15, .112 + grow)), .1); d = smin(d, ell(p - P - A(0, -.02, -.004), (.155 + grow, .11, .125 + grow)), .07); return smin(d, ell(p - A(0, 1.47 * b.h, -.02), (.15 + grow, .05 + grow, .07 + grow)), .07)
    return fn


def warden():
    b = Body(k=1.09); J = b.J; P = []; add = lambda *x: P.extend(x)
    St, Dk = steel(), steel('8f99a6', .42); Br = steel('c39a4c', .36, grime='3c2a16'); Lt, Lt2 = leather(), leather('4a2e20')
    # --- padded coat under everything ---
    ts = torso_sdf(b); add(Piece('coat', cloth('c9b78f', dirt=.2), b.trunk_skin(), ts, (-.25, .8, -.2), (.25, 1.56, .2), .009, 1500, None, lambda p: quilt(*cylc(p, R=.16), .042, .005, 'channel')))
    # --- cuirass ---
    C = J['chest']; bd = lambda p: smin(smin(ell(p - C - A(0, .02, .03), (.182, .2, .142)), ell(p - C - A(0, -.05, .062), (.135, .16, .112)), .06), np.maximum(rbox(p - C - A(0, -.03, .12), (.002, .17, .055), .002), ell(p - C - A(0, -.02, .05), (.2, .2, .136))), .05)
    def cut(p):
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); c = C[1] - .165 + .0 * q[:, 0] - q[:, 1] + .35 * np.maximum(q[:, 0] - .02, 0) * 0; c = np.maximum(c, .072 - np.hypot(np.hypot(q[:, 0] - .24, q[:, 1] - C[1] - .1) * 1., 0) + .0); c = np.maximum(c, .088 - np.hypot(q[:, 0], (q[:, 1] - C[1] - .235) * 1.05)); return np.maximum(c, -.035 - q[:, 2])
    def breast(p): d = bd(p); c = cut(p); return np.minimum(smax(d, c, .008), roll(d + .001, c, .0095))
    band = lambda x: ss(.006, .002, np.abs(cut(x['p']) + .016))
    dents = lambda p: -.0035 * ss(.62, .75, noise(p, 9, 2, 20)) + .0025 * ss(.004, .001, np.abs(np.abs(p[:, 0]) - .055 - .35 * np.maximum(p[:, 1] - C[1] + .1, 0)))
    add(Piece('breast', steel(trim=band, trimc='b98f49'), 'chest', breast, (-.24, C[1] - .2, -.07), (.24, C[1] + .24, .24), .0062, 2600, None, dents, density=1.1))
    bk = lambda p: ell(p - C - A(0, .01, -.03), (.184, .205, .132)); bc = lambda p: np.maximum(np.maximum(C[1] - .16 - p[:, 1], p[:, 1] - C[1] - .17), np.maximum(p[:, 2] + .03, .072 - np.hypot(np.abs(p[:, 0]) - .24, p[:, 1] - C[1] - .1)))
    add(Piece('back', Dk, 'chest', lambda p: np.minimum(smax(bk(p), bc(p), .008), roll(bk(p), bc(p), .008)), (-.24, C[1] - .2, -.22), (.24, C[1] + .2, 0), .008, 900))
    for g in (1, -1):   # shoulder straps
        add(Piece(f'strap{g}', Lt, 'chest', lambda p, g=g: smax(shell(torso_sdf(b, .03)(p), .004), np.abs(p[:, 0] - g * .115) - .021, .004), (g * .115 - .05, C[1] + .1, -.14), (g * .115 + .05, C[1] + .27, .14), .006, 420))
    # --- fauld: three hoops over the hips ---
    for i in range(3):
        y = 1.13 - .038 * i; r = .158 + .014 * i; fr = lambda p, y=y, r=r: ell(p * A(1, .0, 1) + A(0, 0, -.006), (r + .02, 1, r - .012)) ; el = lambda p, y=y, r=r: (np.hypot(p[:, 0] / (r + .02), (p[:, 2] - .012) / (r - .014)) - 1) * (r - .01) + (p[:, 1] - y) * .32
        fn = lambda p, y=y, el=el: np.minimum(smax(shell(el(p), .0042), np.abs(p[:, 1] - y) - .026, .003), roll(el(p), p[:, 1] - y + .024, .0062))
        add(Piece(f'fauld{i}', St, ['spine1', 'pelvis', 'pelvis'][i], fn, (-.25, y - .05, -.24), (.25, y + .05, .24), .0065, 900))
    # --- belt, pouch, scabbard ---
    bel = lambda p: (np.hypot(p[:, 0] / .208, (p[:, 2] - .012) / .172) - 1) * .185; add(Piece('belt', Lt2, 'pelvis', lambda p: smax(shell(bel(p), .005), np.abs(p[:, 1] - 1.005 - .03 * np.sign(p[:, 0]) * np.minimum(np.abs(p[:, 0]) * 2, 1) ** 2) - .019, .004), (-.23, .93, -.2), (.23, 1.08, .2), .006, 900, None, lambda p: .0012 * ss(.003, .001, np.abs(np.abs(p[:, 1] - 1.005 - .03 * np.sign(p[:, 0]) * np.minimum(np.abs(p[:, 0]) * 2, 1) ** 2) - .013))))
    add(Piece('buckle', Br, 'pelvis', lambda p: np.minimum(np.maximum(shell(rbox(p - A(0, 1.005, .187), (.024, .024, .006), .006), .0045), np.abs(p[:, 2] - .187) - .006), seg(p, A(-.02, 1.005, .192), A(.022, 1.005, .194), .0035)), (-.05, .96, .16), (.05, 1.05, .21), .003, 420, density=1.4))
    pc = A(-.178, .935, .085); add(Piece('pouch', Lt, 'pelvis', lambda p: np.minimum(rbox((p - pc) @ RY(-1.05), (.045, .05, .027), .02), smax(rbox((p - pc - A(0, .02, 0)) @ RY(-1.05) - A(0, 0, .012), (.049, .033, .021), .012), -(p[:, 1] - pc[1] + .008), .01)), pc - .09, pc + .09, .0045, 500))
    # --- neck: mail collar, gorget ---
    nk = lambda p: (np.hypot(p[:, 0], (p[:, 2] + .014)) - .085 - .42 * np.maximum(1.565 - p[:, 1], 0) - 2.2 * np.maximum(1.5 - p[:, 1], 0)) * .8
    add(Piece('collar', mail(), lambda p: (['neck', 'chest'], np.stack([ss(1.47, 1.56, p[:, 1]), 1 - ss(1.47, 1.56, p[:, 1])], 1)), lambda p: smax(shell(nk(p), .006), np.maximum(1.5 - p[:, 1], p[:, 1] - 1.6), .006), (-.2, 1.46, -.2), (.2, 1.62, .2), .0065, 1100, None, lambda p: rings(*cylc(p, (0, 0, -.014), .12))))
    # --- helm ---
    H = A(0, 1.705, .0); hs = lambda p: smin(ell(p - H, (.116, .142, .136)), ell(p - H - A(0, -.075, -.03), (.107, .1, .115)), .05); comb = lambda p: smin(hs(p), np.maximum(ell(p - H, (.2, .158, .153)), np.abs(p[:, 0]) - .006), .022)
    def skull(p):
        c = np.maximum(1.575 + .25 * np.maximum(p[:, 2] + .02, 0) - p[:, 1], np.minimum(p[:, 2] - .035, 0) * 0 + np.minimum(np.minimum(p[:, 2] - .03, 1.745 - p[:, 1]), .05)); d = comb(p); return np.minimum(smax(d, c, .006), roll(d, c, .0085))
    add(Piece('skull', steel(trim=lambda x: ss(.012, .008, np.abs(x['p'][:, 1] - 1.757 - .02 * (x['p'][:, 2] > 0) * 0)) , trimc='b98f49'), 'head', skull, (-.17, 1.54, -.19), (.17, 1.89, .19), .0058, 2600, None, lambda p: .0022 * ss(.013, .0115, np.abs(p[:, 1] - 1.757)) - .0025 * ss(.64, .75, noise(p, 11, 2, 31)), density=1.35))
    vs = lambda p: smin(ell(p - H - A(0, -.03, .0), (.127, .135, .149)), ell(p - H - A(0, -.052, .10), (.052, .06, .092)), .07)
    def visor(p):
        ax = np.abs(p[:, 0]); d = vs(p); y = p[:, 1] - H[1]; top = y - .052 + .28 * np.maximum(ax - .02, 0) * 0 - .012 * np.cos(ax * 22); c = np.maximum(np.maximum(top, -.128 - y + .3 * np.maximum(ax - .05, 0)), .012 - p[:, 2]); body = np.minimum(smax(shell(d, .0045), c, .004), roll(d, c, .0075))
        slit = np.maximum(np.abs(y - .02 + .10 * ax) - .0062, np.abs(ax - .052) - .037); lip = np.maximum(shell(d - .004, .006), np.maximum(np.abs(np.abs(y - .02 + .10 * ax) - .0125) - .0042, np.abs(ax - .052) - .044)); body = np.minimum(body, lip); body = smax(body, -slit, .002)
        for i in range(3):
            for j in range(3): body = np.maximum(body, .0052 - np.hypot(ax - .036 - .017 * j, y + .045 + .021 * i + .006 * j) + 9 * (p[:, 2] < .05))
        return body
    add(Piece('visor', steel('b4bcc6', .34), 'head', visor, (-.16, 1.55, .0), (.16, 1.8, .23), .0042, 4200, None, density=1.6, cull=False, edge=.004))
    add(Piece('dark', lambda x: (hexc('0b0a0d'), 0, .9, 0), 'head', lambda p: ell(p - H - A(0, -.03, -.005), (.108, .118, .125)), (-.13, 1.54, -.14), (.13, 1.81, .14), .012, 300, ao=0, density=.3))
    for g in (1, -1): add(Piece(f'pivot{g}', Br, 'head', lambda p, g=g: np.minimum(cylx(p - A(g * .124, 1.712, .03), .021, .008), sphere(p - A(g * .131, 1.712, .03), .011)), A(g * .124, 1.712, .03) - .04, A(g * .124, 1.712, .03) + .04, .0035, 260, density=1.2))
    # --- horsehair crest, on two springy bones ---
    b.extra += [('crest0', 'head', A(0, 1.86, .02)), ('crest1', 'crest0', A(0, 1.84, -.12)), ('crest2', 'crest1', A(0, 1.74, -.215))]
    ca = lambda p: np.arctan2(p[:, 2] + .0, p[:, 1] - 1.66)
    def crest(p):
        a = ca(p); r = np.hypot(p[:, 2], p[:, 1] - 1.66); t = np.clip((.75 - a) / 3.1, 0, 1); R0 = .178 + .02 * t; hgt = .075 * np.sin(np.clip(t * 1.25 + .16, 0, 1) * np.pi) ** .6 + .055 * t ** 2; w = .024 + .012 * np.sin(np.clip(t, 0, 1) * np.pi) - .1 * np.maximum(r - R0 - hgt * .4, 0); d = np.maximum(np.abs(r - R0 - hgt * .5) - hgt * .5, np.maximum(a - .72, -2.35 - a) * .16)
        rag = .012 * (noise(np.stack([a * 16, p[:, 0] * 30, 0 * a], 1), 1, 2) - .5); return smax(d + rag, np.abs(p[:, 0]) - w, .012) * .8
    hair = lambda p: .0035 * (noise(np.stack([ca(p) * 42 + 4 * np.hypot(p[:, 2], p[:, 1] - 1.66), p[:, 0] * 90, np.hypot(p[:, 2], p[:, 1] - 1.66) * 7], 1), 1, 2) - .5) * 2
    def crskin(p): a = ca(p); return ['head', 'crest0', 'crest1', 'crest2'], chain(np.column_stack([a, 0 * a, 0 * a]), [(A(.55, 0, 0), A(-1, 0, 0)), (A(-.35, 0, 0), A(-1, 0, 0)), (A(-1.3, 0, 0), A(-1, 0, 0))], .7)
    def hairp(x): k = np.clip((np.hypot(x['p'][:, 2], x['p'][:, 1] - 1.66) - .17) / .12, 0, 1); n = noise(np.stack([ca(x['p']) * 30, x['p'][:, 0] * 60, 0 * k], 1), 1, 2); c = mixc(hexc(CREAM) * .8, hexc('f3ead2'), k) * (.72 + .5 * n)[:, None]; return mixc(c, hexc(BLUE) * (.8 + .4 * n)[:, None], ss(.42, .3, k)), 0, .7, 0
    add(Piece('crest', hairp, crskin, crest, (-.06, 1.44, -.36), (.06, 1.98, .2), .0062, 1900, None, hair, density=.95, edge=.01))
    # --- arms ---
    for c, g in SIDE.items():
        sk = b.limb_skin(['arm' + c, 'fore' + c]); f = Frame(J['arm' + c], J['fore' + c], (0, 0, 1)); L = f.L
        add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .066, .052, mail(), sk, (.35, .068, 0), rings, 1100))
        add(limb('under' + c, b, 'fore' + c, 'hand' + c, .05, .037, cloth('c9b78f', dirt=.1), b.limb_skin(['arm' + c, 'fore' + c]), (.25, .054, 0), lambda u, v: quilt(v, u, .03, .004, 'channel'), 500))
        big = 1.36 if c == 'L' else 1.16
        def cop(p, g=g, big=big):                                    # shoulder cap
            q = p - A(g * .004, .008, 0); d = ell(q, A(.1, .1, .118) * big); cr = np.maximum(p[:, 1] - .062, -g * p[:, 0] - .052); return d, cr
        def pau(p): d, cr = cop(p); r = np.minimum(smax(shell(d, .005), cr, .004), roll(d, cr, .0088)); return r
        add(Piece('pad' + c, steel('b4bcc6', .33, trim=lambda x, c_=cop: ss(.013, .009, np.abs(c_(x['l'])[1] + .016)), trimc='b98f49'), 'pad' + c, pau, A(-.15, -.14, -.15) * big, A(.15, .09, .15) * big, .0058, 2000, f, lambda p, c_=cop: .002 * ss(.0125, .0105, np.abs(c_(p)[1] + .016)) - .003 * ss(.6, .72, noise(p + g, 10, 2, 40)), density=1.25))
        for i in range(3 if c == 'L' else 2):                          # lames down the arm
            y = .072 + .034 * i; r = (.094 - .007 * i) * (big * .6 + .4); ld = lambda p, r=r, y=y: rcone(p + A(0, .05, 0), r + .004, r - .006, .3); lc = lambda p, y=y, g=g: np.maximum(np.abs(p[:, 1] - y) - .024, -g * p[:, 0] - .035)
            add(Piece(f'lame{i}{c}', St, 'arm' + c if i else 'pad' + c, lambda p, ld=ld, lc=lc, y=y: np.minimum(smax(shell(ld(p), .004), lc(p), .003), smax(roll(ld(p), p[:, 1] - y - .021, .0062), lc(p) - .004, .003)), (-.13, y - .05, -.13), (.13, y + .05, .13), .0058, 620, f))
        if c == 'L':                                                    # haute-piece on the shield side
            hp = lambda p, g=g: np.maximum(ell(p - A(g * .004, .008, 0), (.121, .150, .1435)), 0) ; 
        fe = Frame(J['fore' + c], J['hand' + c], (0, 0, 1)); el = lambda p: np.minimum(ell(p - A(0, 0, -.008), (.062, .058, .066)), np.maximum(ell(p - A(0, 0, -.0), (.028, .062, .085)), -p[:, 2] * 0 - .0)); ec = lambda p: np.maximum(np.abs(p[:, 1]) - .042, p[:, 2] - .03)
        add(Piece('couter' + c, St, 'fore' + c, lambda p: np.minimum(smax(el(p), ec(p), .006), roll(el(p), np.abs(p[:, 1]) - .042, .006) + 9 * (p[:, 2] > .03)), (-.09, -.07, -.12), (.09, .07, .08), .005, 800, fe))
        va = lambda p: rcone(p - A(0, .055, 0), .068, .053, fe.L - .07); vc = lambda p: np.maximum(.06 - p[:, 1], p[:, 1] - fe.L + .012)
        add(Piece('vambrace' + c, Dk, 'fore' + c, lambda p: np.minimum(smax(va(p), vc(p), .004), roll(va(p), vc(p), .0058)), (-.08, .03, -.08), (.08, fe.L + .02, .08), .0052, 900, fe, lambda p: .0018 * ss(.004, .001, np.abs(p[:, 0]))))
        for y in (.1, .19): add(Piece(f'vstrap{y}{c}', Lt2, 'fore' + c, lambda p, y=y: smax(shell(va(p) - .003, .0045), np.abs(p[:, 1] - y) - .0085, .003), (-.08, y - .03, -.08), (.08, y + .03, .08), .0048, 300, fe))
        add(*fist('hand' + c, b, c, Lt2 if 0 else steel('9aa4b0', .4), (.064, .042, -.075, -.005, steel('b4bcc6', .35)), True, k=1.12))
    # --- legs ---
    for c, g in SIDE.items():
        sk = b.limb_skin(['thigh' + c, 'shin' + c], .07); add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .088, .062, cloth('4c4a52', dirt=.2), sk, (.3, .09, .004), None, 700)); ft = Frame(J['thigh' + c], J['shin' + c], (0, 0, 1))
        cu = lambda p: smin(rcone(p - A(0, .1, .004), .092, .07, .27), np.maximum(rbox(p - A(0, .25, .085), (.002, .14, .03), .002), rcone(p, .115, .08, .4)), .03); cc = lambda p, g=g: np.maximum(np.maximum(.13 - p[:, 1] + .4 * -g * p[:, 0], p[:, 1] - .375), -p[:, 2] - .03)
        add(Piece('cuisse' + c, St, 'thigh' + c, lambda p: np.minimum(smax(cu(p), cc(p), .006), roll(cu(p), cc(p), .007)), (-.13, .05, -.13), (.13, .42, .14), .0065, 1000, ft))
        fk = Frame(J['shin' + c], J['foot' + c], (0, 0, 1)); kn = lambda p: smin(ell(p - A(0, -.004, .012), (.068, .072, .07)), np.maximum(rbox(p - A(0, 0, .078), (.002, .055, .02), .002), ell(p, (.09, .08, .1))), .025); wing = lambda p, g=g: ell(p - A(g * .062, .0, -.012), (.013, .052, .048))
        add(Piece('poleyn' + c, steel('b4bcc6', .34), 'shin' + c, lambda p, g=g: np.minimum(np.minimum(smax(kn(p), np.maximum(np.abs(p[:, 1]) - .058, -p[:, 2] - .018), .006), roll(kn(p), np.abs(p[:, 1]) - .055, .0062) + 9 * (p[:, 2] < -.018)), wing(p, g)), (-.11, -.09, -.08), (.11, .09, .13), .0055, 1100, fk, density=1.1))
        gr = lambda p: smin(smin(rcone(p - A(0, .06, 0), .063, .046, .33), ell(p - A(0, .14, -.016), (.058, .11, .062)), .03), np.maximum(rbox(p - A(0, .2, .056), (.002, .16, .025), .002), rcone(p, .085, .06, .4)), .025); gc = lambda p: np.maximum(.05 - p[:, 1], p[:, 1] - .39)
        add(Piece('greave' + c, St, 'shin' + c, lambda p: np.minimum(smax(gr(p), gc(p), .004), roll(gr(p), gc(p), .0062)), (-.1, .03, -.11), (.1, .42, .11), .006, 1200, fk, lambda p: -.003 * ss(.62, .74, noise(p + g, 10, 2, 60))))
        for y in (.12, .3): add(Piece(f'gstrap{y}{c}', Lt2, 'shin' + c, lambda p, y=y: np.maximum(smax(shell(gr(p) - .003, .0045), np.abs(p[:, 1] - y) - .009, .003), p[:, 2] - .02), (-.1, y - .03, -.11), (.1, y + .03, .05), .005, 260, fk))
        add(boot('boot' + c, b, c, Dk, 1.08, True))
        ta = Frame(A(g * .118, .985, .135), A(g * .128, .80, .172), (g * .35, 0, 1)); td = lambda p: ell(p - A(0, .1, -.09), (.115, .19, .098)); tc = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .068 + .12 * np.maximum(p[:, 1] - .1, 0) * 2, -p[:, 1]), p[:, 1] - .2)
        add(Piece('tasset' + c, steel('b4bcc6', .34, trim=lambda x: ss(.012, .008, np.abs(tc(x['l']) + .015)), trimc='b98f49'), lambda p, c=c: (['pelvis', 'thigh' + c], np.stack([1 - ss(.99, .84, p[:, 1]) * .75, ss(.99, .84, p[:, 1]) * .75], 1)), lambda p: np.minimum(smax(shell(td(p), .0045), tc(p), .004), roll(td(p), tc(p), .0075)), (-.1, -.03, -.06), (.1, .23, .06), .0055, 900, ta, lambda p: .002 * ss(.0118, .0098, np.abs(tc(p) + .015)), cull=False))
    # --- cloth ---
    circ = .26 * 2 * np.pi; add(skirt('skirt', b, cloth('c9b78f', dirt=.45, accent=lambda x: ss(.90, .92, x['uv'][:, 1]), accentc='8c7448'), .31, .178, .25, .03, 8, .008, lambda q, p: quilt(q[:, 0] * circ, q[:, 1] * .31, circ / 32, .006, 'channel') * ss(.93, .9, q[:, 1]) + weave(q[:, 0] * circ, q[:, 1] * .31), thick=.012))
    stripe = lambda x: np.maximum(ss(.952, .956, x['uv'][:, 1]) * 0 + ss(.885, .89, x['uv'][:, 1]) * ss(.94, .935, x['uv'][:, 1]), 0)
    add(cloak('cloak', b, cloth(BLUE, dirt=.4, accent=stripe, accentc=CREAM), .98, .2, .43, relief=lambda q, p: weave(q[:, 0] * .7, q[:, 1] * .93, .0045, .0005) + .0018 * ss(.012, .004, np.abs(q[:, 1] - .965)) + .012 * (noise(np.stack([q[:, 0] * 9, q[:, 1] * 1.6, 0 * q[:, 0]], 1), 1, 3) - .5), jag=.02))
    man = lambda p: ell(p - A(0, 1.475, -.035), (.198, .052, .142)); mc = lambda p: np.maximum(.115 - np.hypot(p[:, 0], (p[:, 2] + .01) * 1.02) - .15 * (1.50 - p[:, 1]), 1.43 + .35 * np.maximum(p[:, 2], 0) - p[:, 1])
    def mantle(p):                                                      # bunched cloth round the neck
        a = np.arctan2(p[:, 0], p[:, 2]); R = .148 + .02 * np.cos(a * 2); f = .012 * np.sin(a * 7 + 3 * p[:, 1] * 20) + .008 * np.sin(a * 13 + 1); q = np.stack([np.hypot(p[:, 0] / 1.16, p[:, 2] + .012) - R, p[:, 1] - 1.492 + .045 * np.maximum(np.cos(a), 0) - .012 * np.sin(a * 3)], 1); return smin((np.hypot(q[:, 0], q[:, 1] * .95) - .037 - f * .5) * .8, (np.hypot(q[:, 0] - .02, (q[:, 1] + .036)) - .03 + f * .5) * .8, .02)
    add(Piece('mantle', cloth(BLUE, dirt=0), 'chest', mantle, (-.24, 1.38, -.24), (.24, 1.57, .24), .0075, 1700, None, lambda p: .003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 21 + p[:, 1] * 90) + .003 * (noise(p, 22, 2) - .5)))
    add(Piece('clasp', Br, 'chest', lambda p: np.minimum(cylz(p - A(.0, 1.44, .182), .024, .007), smax(cylz(p - A(0, 1.44, .187), .017, .008), -cylz(p - A(0, 1.44, .194), .011, .006), .002)), (-.04, 1.4, .16), (.04, 1.48, .21), .003, 380, density=1.5))
    for p in P:
        if p.skin == 'head' or p.name == 'crest': p.swell = (A(0, 1.57, -.01), 1.13)
        elif p.name[:4] == 'hand': p.swell = (J['grip' + p.name[4]], 1.18)
    for n in ('crest0', 'crest1', 'crest2'): i = [e[0] for e in b.extra].index(n); e = b.extra[i]; b.extra[i] = (e[0], e[1], (e[2] - A(0, 1.57, -.01)) * 1.13 + A(0, 1.57, -.01))
    return b, P


def arms():
    """sword and shield, modelled round the grip: blade and shield-top point along +z"""
    d = norm(A(.56, -.80, .22)); d = norm(d - A(0, 0, d[2])); St = steel('bcc4ce', .3, wear=1.1); Br = steel('c39a4c', .36, grime='3c2a16'); Lt = leather('5a3322')
    f = Frame(A(0, 0, 0), A(0, 0, 1), d * A(-1, 1, 1)); bones = [('gripR', None, A(0, 0, 0))]   # local: y = blade, z = edge
    def blade(p): y = p[:, 1]; t = np.clip((y - .09) / .86, 0, 1); w = .041 * (1 - .3 * t) * np.sqrt(np.clip((1.0 - y) / .16, 0, 1)) + .0005; e = np.abs(p[:, 2]); dia = (np.abs(p[:, 0]) * 3.2 + e - w) * .3; full = np.hypot(p[:, 0] - np.sign(p[:, 0]) * .0148, p[:, 2] * .9) - .0095; dia = np.maximum(dia, np.where(y < .62, -full, -1)); return np.maximum(dia, np.maximum(.06 - y, y - 1.0))
    S = [Piece('blade', St, 'gripR', blade, (-.02, .05, -.05), (.02, 1.01, .05), .0032, 1500, f, density=1.3, edge=.003),
         Piece('guard', Br, 'gripR', lambda p: smin(np.minimum(seg(p, A(0, .062, -.115), A(0, .066, 0), .0125, .0155), seg(p, A(0, .062, .115), A(0, .066, 0), .0125, .0155)), np.minimum(sphere(p - A(0, .062, .12), .017), sphere(p - A(0, .062, -.12), .017)), .012), (-.03, .03, -.15), (.03, .1, .15), .0045, 700, f, density=1.3),
         Piece('grip', Lt, 'gripR', lambda p: ell(p * A(1, .28, 1), (.0155, .03, .019)), (-.03, -.12, -.03), (.03, .12, .03), .005, 420, f, lambda p: .0016 * np.sin(p[:, 1] * 420 + np.arctan2(p[:, 0], p[:, 2]))),
         Piece('pommel', Br, 'gripR', lambda p: np.minimum(cylx(p - A(0, -.122, 0), .031, .0105), ell(p - A(0, -.122, 0), (.018, .02, .02))), (-.04, -.17, -.05), (.04, -.07, .05), .0045, 500, f, density=1.3)]
    forge('sword', S, bones, OUT, 512, dict(tip=1.0))
    n = norm(np.cross(d, A(0, 0, 1))); n = n if n[0] > 0 else -n; f = Frame(A(0, 0, 0) + n * .075, n * .075 + A(0, 0, 1), n); bones = [('gripL', None, A(0, 0, 0))]     # local: y = up, z = outward
    def out2(p): x, y = np.abs(p[:, 0]), p[:, 1] + .02; top = y - .30 - .02 * np.cos(x * 10); side = np.where(y > .02, x - .275, np.hypot(x + .30, y - .02) - .575); return np.maximum(top, side)
    face = lambda p: p[:, 2] + 1.05 * p[:, 0] ** 2 + .22 * np.maximum(-p[:, 1], 0) ** 2 - .03
    def board(p): return smax(shell(face(p), .0085), out2(p), .006)
    def rim(p): return np.hypot(face(p), np.maximum(np.abs(out2(p)) - .012, 0)) - .0125
    def device(x):                                                # field: blue and cream, parted by a chevron
        q = x['l']; k = ss(.004, -.004, np.abs(q[:, 1] - .055 + .85 * np.abs(q[:, 0])) - .052); return k * (q[:, 2] > face(np.column_stack([q[:, 0], q[:, 1], 0 * q[:, 2]])) * 0 - 9)
    def board_paint(x):
        c, m, r, g = cloth(BLUE, dirt=0, rough=.62, accent=device, accentc='e0d2ab')(x); q = x['l']; front = face(q) > .002; grain = noise(q * A(26, 2.2, 6), 1, 3); wood = hexc('8a6238') * (.62 + .66 * grain)[:, None]
        chip = ss(.60, .66, noise(q, 16, 3, 8) * .75 + .3 * noise(q, 60, 2, 3) + .35 * x['edge']); s = np.zeros(len(q))
        for a, o in ((.9, .06), (-.5, -.1), (1.6, .0)): u = q[:, 0] * np.sin(a) + (q[:, 1] - o) * np.cos(a); v = q[:, 0] * np.cos(a) - (q[:, 1] - o) * np.sin(a); s = np.maximum(s, ss(.0042, .001, np.abs(u + .01 * np.sin(v * 9))) * ss(.13, .09, np.abs(v)))
        k = np.where(front, np.maximum(chip, s), 1); return mixc(c, wood, k), 0, r + .2 * k, 0
    riv = [(s * .245, y) for s in (-1, 1) for y in (.2, .05)] + [(0, .245), (0, -.33), (.2, -.16), (-.2, -.16)]
    zf = lambda x, y: float(-face(np.array([[x, y, 0.]]))[0])
    def rivets(p): D = np.full(len(p), 9.); [np.minimum(D, ell(p - A(x, y, zf(x, y) + .008), (.0125, .0125, .009)), out=D) for x, y in riv]; return D
    S = [Piece('board', board_paint, 'gripL', board, (-.31, -.42, -.12), (.31, .34, .06), .0085, 1500, f, lambda p: .0012 * noise(p * A(26, 2.2, 6), 1, 3), density=1.25, cull=False),
         Piece('rim', steel('a4adb8', .4), 'gripL', rim, (-.32, -.44, -.14), (.32, .35, .07), .0068, 3000, f),
         Piece('rivets', Br, 'gripL', rivets, (-.28, -.36, -.12), (.28, .29, .06), .0045, 900, f, density=1.2),
         Piece('boss', Br, 'gripL', lambda p: np.minimum(ell(p - A(0, .0, .034), (.05, .05, .034)), smax(cylz(p - A(0, .0, .036), .068, .008), -9 + 0 * p[:, 0], .001)), (-.09, -.09, 0), (.09, .09, .09), .005, 700, f, density=1.2),
         Piece('straps', leather(), 'gripL', lambda p: np.minimum(smax(shell(ell(p - A(0, 0, .0), (.075, .2, .1)), .004), np.maximum(np.abs(p[:, 1]) - .02, p[:, 2] + .005), .004), 9 + 0 * p[:, 0]), (-.11, -.05, -.13), (.11, .05, .02), .006, 400, f)]
    forge('shield', S, bones, OUT, 512)


def RY(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def cylx(p, r, h): return cyl(p[:, [1, 0, 2]], r, h, .002)
def cylz(p, r, h): return cyl(p[:, [0, 2, 1]], r, h, .002)


if __name__ == '__main__':
    what = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else '../../assets/people'; size = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
    if what == 'arms': arms()
    else: b, P = warden(); forge('warden', P, b.all_bones(), OUT, size, dict(height=1.84))
