"""The twelve weapon types of M4, one look each. Like everything in Kingsacre, most of them had another job first.

python arsenal.py mace|star|hamR|hamL|great|pole|wand|tome|crossbow|short|dagR|dagL|greataxe|spear|bowR|bowL [out]

Weapon frame: y runs along the weapon away from the hand, z is the side that strikes, x is thickness.
"""
from arms import *

BLUED, OAK, WAL, RUST, INKB = '46546c', '6b4628', '3f281c', 'a8321f', '27452f'
fold = lambda a, n: a - np.round(a / (2 * np.pi / n)) * 2 * np.pi / n
polar = lambda p, z0=0.: (np.hypot(p[:, 0], p[:, 2] - z0), np.arctan2(p[:, 0], p[:, 2] - z0))


def haft(f, bone, y0, y1, r=.0175, wood=None, swell=.005, tris=1100, taper=0.):
    return Piece('haft', wood or hide(OAK, dark='2a180e', rough=.45), bone, lambda p: np.maximum(np.hypot(p[:, 0] * 1.08, p[:, 2]) - r - swell * ss(y0 + .10, y0 + .02, p[:, 1]) + taper * (p[:, 1] - y0) - .0008 * np.sin(p[:, 1] * 31), np.maximum(y0 - p[:, 1], p[:, 1] - y1)) * .9, (-r * 2.2, y0 - .02, -r * 2.2), (r * 2.2, y1 + .02, r * 2.2), .0050, tris, f, lambda p: .0012 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.1)


def cap(f, bone, y, r=.024, h=.020, base=BRASS, name='butt'): return Piece(name, metal(base=base), bone, lambda p: ell(p - A(0, y, 0), (r, h, r)), (-r - .015, y - h - .012, -r - .015), (r + .015, y + h + .012, r + .015), .0045, 320, f)


def rings(f, bone, ys, r=.0205, w=.0058, base=BRASS): return [Piece(f'ring{i}', metal(base=base), bone, lambda p, y=y: np.minimum(torus(p - A(0, y - .010, 0), r, w), np.minimum(torus(p - A(0, y + .010, 0), r, w), cyl(p - A(0, y, 0), r + .003, .010, .002))), (-r - .02, y - .03, -r - .02), (r + .02, y + .03, r + .02), .0044, 360, f) for i, y in enumerate(ys)]


def strips(f, bone, y, L, col, n=2, w=.028, dye=True, z=0.):
    """ends of cloth hanging behind the grip"""
    out = []
    for i in range(n):
        g, l = (1, -1)[i % 2], L * (1, .76, .9)[i % 3]
        def fn(u, v, g=g, l=l): x = (u - .5) * w * (1 + .5 * v); return f.back(np.stack([g * (.010 + .018 * v) + .010 * np.sin(v * 6 + g), y - l * v, z + x + g * .020 * np.sin(v * 4)], 1))
        out.append(Piece(f'strip{i}', fabric(col, dirt=0, fade=0, dye=dye, accent=lambda x: ss(.90, .93, x['uv'][:, 1]) * ss(.99, .97, x['uv'][:, 1]), accentc='f0dca8'), bone, sheet=fn, res=(4, 14), thick=.004, density=1.1))
    return out


# ------------------------------------------------------------------ one hand
def mace(b):
    """a verger's mace, carried in front of the bishop: six flanges like folded leaves round a brass bud"""
    f = held(); T = .565; n = 6
    R = lambda y: .046 + .060 * np.exp(-((y - T - .030) / .046) ** 2) + .034 * np.exp(-((y - T + .062) / .040) ** 2)
    def head(p):
        r, a = polar(p); h = fold(a, n); ac, ra = r * np.sin(h), r * np.cos(h); y = p[:, 1]; e = np.maximum(ra - R(y), np.maximum(T - .120 - y, y - T - .118)); th = .0050 + .10 * np.clip(-(ra - R(y)), 0, .05); return np.maximum(e * .8, (np.abs(ac) - th) * .92)
    core = lambda p: smin(ell(p - A(0, T, 0), (.046, .105, .046)), rcone(p - A(0, T + .10, 0), .030, .010, .055), .02)
    ed = lambda l: (lambda r, a: r * np.cos(fold(a, n)) - R(l[:, 1]))(*polar(l))
    orn = lambda l: np.maximum(line(ed(l) + .018, .0026), line(ed(l) + .026, .0010)) * (polar(l)[0] > .050)
    S = [haft(f, 'gripR', -.21, .47, .0180), wrap('wrap', 'gripR', f, .0225, -.13, .12, '2c3c66'),
         Piece('flanges', metal(base='b9c4d2', rough=.28, orn=orn, trimc=BRASS, wear=1.3, grad=0), 'gripR', head, (-.13, T - .14, -.13), (.13, T + .14, .13), .0052, 3600, f, lambda p: .0010 * orn(p) + .0010 * (noise(p, 34, 3, 2) - .5), density=1.4, edge=.004),
         Piece('core', metal(base=BRASS, orn=lambda l: line(np.sin(l[:, 1] * 150), .12), trimc='f6d584'), 'gripR', core, (-.07, T - .13, -.07), (.07, T + .19, .07), .0050, 900, f, density=1.2),
         Piece('bud', metal(base=BRASS, trimc='f6d584'), 'gripR', lambda p: np.minimum(ell(p - A(0, T + .168, 0), (.022, .026, .022)), torus(p - A(0, T + .138, 0), .022, .0065)), (-.04, T + .12, -.04), (.04, T + .21, .04), .0044, 520, f, density=1.3),
         Piece('collar', metal(base=BRASS, orn=lambda l: line(np.abs(l[:, 1] - T + .150) - .018, .003), trimc='f6d584'), 'gripR', lambda p: np.minimum(cyl(p - A(0, T - .150, 0), .0265, .030, .006), np.minimum(torus(p - A(0, T - .122, 0), .032, .0080), torus(p - A(0, T - .180, 0), .025, .0065))), (-.05, T - .20, -.05), (.05, T - .10, .05), .0048, 800, f, density=1.25), cap(f, 'gripR', -.222, .028, .022)]
    S += rings(f, 'gripR', (-.155, .150), .0220) + strips(f, 'gripR', -.225, .17, BLUE)
    forge('mace', S, [('gripR', None, A(0, 0, 0))], OUT[0], 640, dict(tip=.76, dyed=1))


def star(b):
    """the clapper of a church bell on its own chain, with nails driven through"""
    f = held(); J = [A(0, 0, 0), A(0, 0, .50), A(0, 0, .66), A(0, 0, .82)]; bones = [('gripR', None, J[0]), ('flail0', 'gripR', J[1]), ('flail1', 'flail0', J[2]), ('flail2', 'flail1', J[3])]; C = .915; R = .092
    links = lambda p: np.minimum.reduce([(lambda q: np.hypot(np.hypot(q[:, i % 2 * 2], np.maximum(np.abs(q[:, 1]) - .020, 0)) - .0165, q[:, 2 - i % 2 * 2]) - .0066)(p - A(0, .520 + .0485 * i, 0)) for i in range(7)]); lsk = lambda p: (['flail0', 'flail1'], np.stack([1 - ss(.60, .72, p[:, 2]), ss(.60, .72, p[:, 2])], 1))
    G = np.array([(0, 1, 0)] + [(np.cos(t) * np.cos(e), np.sin(e), np.sin(t) * np.cos(e)) for e, k, o in ((.62, 5, 0), (-.05, 6, .5), (-.72, 5, .3)) for t in (np.arange(k) + o) * 2 * np.pi / k]) * A(1, 1, 1); O = A(0, C, 0)
    nails = lambda p: np.minimum.reduce([seg(p, O + g * (R - .012), O + g * (R + .050), .0190, .0022) for g in G]); hoop_ = lambda l: np.abs(l[:, 1] - C)
    S = [haft(f, 'gripR', -.22, .44, .0185, hide(WAL, dark='1d110b', rough=.42)), wrap('wrap', 'gripR', f, .0230, -.14, .12, '2c3c66'),
         Piece('cap', metal(base=IRON, orn=lambda l: line(np.abs(l[:, 1] - .43) - .026, .0035), trimc=BRASS, wear=1.3), 'gripR', lambda p: np.minimum(cyl(p - A(0, .43, 0), .0255, .046, .006), torus((p - A(0, .492, 0))[:, [0, 2, 1]], .018, .0070)), (-.045, .37, -.045), (.045, .53, .045), .0048, 900, f, density=1.25),
         Piece('links', metal(base='7d8794', wear=1.4), lsk, links, (-.04, .47, -.04), (.04, .86, .04), .0044, 2200, f),
         Piece('ball', metal(base='596273', rough=.34, orn=lambda l: np.maximum(line(hoop_(l) - .020, .0030), beads(np.arctan2(l[:, 0], l[:, 2]) * R, hoop_(l), .026, .0070)), trimc=BRASS, wear=1.5, grad=0), 'flail2', lambda p: np.minimum(sphere(p - O, R) * .95, smin(rcone(p - A(0, C - R - .030, 0), .020, .034, .050), sphere(p - O, R - .004), .02)), (-.11, C - R - .06, -.11), (.11, C + R + .02, .11), .0062, 1700, f, lambda p: .0022 * (noise(p, 26, 3, 2) - .5), density=1.35),
         Piece('nails', metal(base='c9d2dc', rough=.28, wear=1.3), 'flail2', nails, (-.16, C - .16, -.16), (.16, C + .16, .16), .0054, 2400, f, density=1.2), cap(f, 'gripR', -.232, .029, .022)]
    S += rings(f, 'gripR', (-.165, .150, .345), .0225) + strips(f, 'gripR', -.235, .16, BLUE)
    forge('star', S, bones, OUT[0], 640, dict(tip=.50, dyed=1))


def short(b):
    """a short, broad sword with a brass shell guard: cuts, but would rather thrust"""
    f = held(); T = .745; W = lambda y: (.0415 - .010 * np.clip((y - .10) / .6, 0, 1) + .006 * np.exp(-((y - .13) / .04) ** 2)) * np.sqrt(np.clip((T - y) / .20, 0, 1)) + .0004
    def blade(p): y = p[:, 1]; e = np.abs(p[:, 2]); w = W(y); th = .0025 + .26 * np.maximum(w - e, 0); ful = np.where((y > .11) & (y < .50), np.hypot(np.abs(p[:, 0]) - .0170, np.maximum(np.abs(p[:, 2]) - .004, 0)) - .0112, 9); d = np.maximum(np.maximum(e - w, (np.abs(p[:, 0]) - np.minimum(th, .0115)) * .9), np.maximum(.07 - y, y - T)); return np.maximum(d, -ful)
    orn = lambda l: np.maximum(ear(l[:, 2] * 1.5, l[:, 1] - .125, .16), line(np.abs(l[:, 2]) - W(l[:, 1]) + .010, .0012) * (l[:, 1] < .60)) * (l[:, 1] > .11)
    shell_ = lambda p: (lambda q: smax(shell(ell(q, (.026, .050, .072)), .0048), q[:, 1] + .004 - 0 * q[:, 1], .004))(p - A(0, .078, .004))
    S = [Piece('blade', metal(base='c9d3dd', rough=.22, orn=orn, trimc=BRASS, wear=1.1, grad=0), 'gripR', blade, (-.02, .05, -.06), (.02, .77, .06), .0036, 1700, f, lambda p: .0008 * orn(p), density=1.45, edge=.003),
         Piece('guard', metal(base=BRASS, orn=lambda l: line(np.sin(np.arctan2(l[:, 2], .10 - l[:, 1]) * 12), .16) * (l[:, 1] < .072), trimc='f6d584'), 'gripR', lambda p: np.minimum(shell_(p), rbox(p - A(0, .072, 0), (.0165, .013, .034), .008)), (-.05, .01, -.09), (.05, .12, .09), .0044, 1700, f, density=1.35),
         Piece('quill', metal(base=BRASS), 'gripR', lambda p: np.minimum.reduce([seg(p, A(0, .074, s * .03), A(0, .074 + s * .018, s * .098), .0082, .0062) for s in (1, -1)] + [sphere(p - A(0, .074 + s * .022, s * .108), .0125) for s in (1, -1)]), (-.03, .03, -.14), (.03, .12, .14), .0042, 700, f, density=1.3),
         wrap('grip', 'gripR', f, .0190, -.108, .048, '5a2620', 260),
         Piece('pommel', metal(base=BRASS, orn=lambda l: np.maximum(line(np.hypot(l[:, 1] + .142, l[:, 2]) - .026, .0028), 0), trimc='f6d584'), 'gripR', lambda p: np.minimum(smax(np.hypot(p[:, 1] + .142, p[:, 2]) - .036, np.abs(p[:, 0]) - .0135, .008), ell(p - A(0, -.142, 0), (.021, .017, .017))), (-.03, -.19, -.05), (.03, -.10, .05), .0042, 700, f, density=1.35)]
    forge('short', S, [('gripR', None, A(0, 0, 0))], OUT[0], 640, dict(tip=.745, dyed=0))


def dagger(b, side):
    """eel knives: thin, slightly bent, with a ring to spin them on"""
    f = held(side); bone = 'grip' + side; T = .470; bend = lambda y: .40 * np.maximum(y - .10, 0) ** 2
    W = lambda y: (.0285 + .0065 * np.sin(np.clip((y - .08) / .34, 0, 1) * np.pi)) * np.sqrt(np.clip((T - y) / .16, 0, 1)) + .0004
    def blade(p):
        y = p[:, 1]; z = p[:, 2] + bend(y); w = W(y); back = -z - .016 * np.sqrt(np.clip((T - y) / .10, 0, 1)); e = np.maximum.reduce([z - w, back, .06 - y, y - T]); th = np.minimum(.0085, .0020 + .26 * np.maximum(w - z, 0)); notch = np.where((y > .12) & (y < .25), .0052 - np.hypot((y - np.round(y / .022) * .022), z + .017), -9); return np.maximum(np.maximum(e * .85, notch), (np.abs(p[:, 0]) - th) * .92)
    orn = lambda l: np.maximum(line(l[:, 2] + bend(l[:, 1]) + .004, .0018) * (l[:, 1] < .36), scrolls(l[:, 1] - .09, l[:, 2] + bend(l[:, 1]) - .008, .034, .0014) * (l[:, 1] < .22) * (np.abs(l[:, 2] + bend(l[:, 1]) - .008) < .010))
    S = [Piece('blade', metal(base='aebac8', rough=.22, orn=orn, trimc=BRASS, wear=1.2, grad=0, field=lambda l: ss(-.010, -.004, l[:, 2] + bend(l[:, 1]) - W(l[:, 1])), fieldc='e6edf4'), bone, blade, (-.02, .04, -.11), (.02, .49, .06), .0034, 1700, f, lambda p: .0008 * orn(p), density=1.55, edge=.003),
         Piece('guard', metal(base=BRASS, trimc='f6d584'), bone, lambda p: np.minimum(rbox(p - A(0, .066, 0), (.0150, .0135, .030), .008), smin(seg(p, A(0, .066, .026), A(0, .098, .052), .0085, .0055), seg(p, A(0, .066, -.026), A(0, .040, -.050), .0085, .0055), .004)), (-.03, .02, -.07), (.03, .12, .07), .0040, 800, f, density=1.35),
         wrap('grip', bone, f, .0180, -.090, .048, RUST, 260),
         Piece('ring', metal(base='8d98a6', wear=1.3), bone, lambda p: np.minimum(torus((p - A(0, -.134, 0))[:, [1, 0, 2]], .0275, .0074), rcone(p - A(0, -.098, 0), .015, .013, .018)), (-.02, -.18, -.045), (.02, -.075, .045), .0040, 800, f, density=1.3)]
    S += strips(f, bone, -.158, .15, MADDER, 2, .022)
    forge('dag' + side, S, [(bone, None, A(0, 0, 0))], OUT[0], 512, dict(tip=.47, dyed=1))


def smith(b, side):
    """a smith's hammer: square face in front, wedge behind, the oath of the guild round its cheeks"""
    f = held(side); bone = 'grip' + side; T = .475
    def head(p):
        q = p - A(0, T, 0); z = q[:, 2]; face = rbox(q - A(0, 0, .085), (.050, .054, .046), .010); neck = rbox(q - A(0, 0, .030), (.038, .042, .030), .008); w = np.clip((-z - .02) / .11, 0, 1); peen = np.maximum(np.maximum(np.abs(q[:, 0]) - .036 * (1 - w) - .006, np.abs(q[:, 1]) - .040 - .012 * w), np.maximum(-z - .135, z + .0)) * .85; return smin(smin(face, neck, .010), smax(peen, -9 + 0 * z, .004), .012)
    cheek = lambda l: (np.abs(l[:, 0]) > .030); q = lambda l: (l[:, 2], l[:, 1] - T)
    orn = lambda l: np.maximum.reduce([line(np.abs(l[:, 2] - .085) - .036, .0030), line(np.abs(l[:, 1] - T) - .040, .0024) * (l[:, 2] > .045), beads(l[:, 1] - T, l[:, 2] - .085, .024, .0070) * cheek(l), line(l[:, 2] + .035, .0028)])
    S = [haft(f, bone, -.21, .555, .0180, hide(ASH, dark='2f1c10', rough=.45)), wrap('wrap', bone, f, .0225, -.13, .12, '2c3c66'),
         Piece('head', metal(base='8794a6', rough=.32, orn=orn, trimc=BRASS, wear=1.5, grad=0), bone, head, (-.07, T - .08, -.15), (.07, T + .08, .15), .0054, 2300, f, lambda p: .0018 * (noise(p, 28, 3, 4) - .5) + .0012 * orn(p), density=1.4),
         Piece('face', metal(base='d6dee6', rough=.24, wear=1.2, grad=0), bone, lambda p: rbox(p - A(0, T, .134), (.045, .049, .0085), .006), (-.06, T - .06, .11), (.06, T + .06, .16), .0050, 420, f, density=1.2),
         Piece('cheeks', metal(base=BRASS, trimc='f6d584'), bone, lambda p: np.minimum.reduce([rbox(p - A(s * .021, T - .080, 0), (.0055, .070, .017), .004) for s in (1, -1)] + [ell(p - A(s * .027, T - .080 + k, 0), (.0065, .0080, .0080)) for s in (1, -1) for k in (-.045, 0, .040)]), (-.045, T - .17, -.03), (.045, T + .01, .03), .0042, 900, f, density=1.25), cap(f, bone, T + .088, .024, .012, BRASS, 'wedge'), cap(f, bone, -.220, .026, .020)]
    S += rings(f, bone, (-.155, .150), .0220) + strips(f, bone, -.225, .15, BLUE)
    forge('ham' + side, S, [(bone, None, A(0, 0, 0))], OUT[0], 640, dict(tip=.60, dyed=1))


# ------------------------------------------------------------------ both hands
def great(b):
    """a sword that hung over a gate for sixty years: as long as a person, with wings on its guard and lugs on the blade"""
    f = held(); T = 1.46; t_ = lambda y: np.clip((y - .12) / (T - .12), 0, 1)
    W = lambda y: (.0580 - .0150 * t_(y) + .010 * np.exp(-((y - .15) / .05) ** 2)) * np.sqrt(np.clip((T - y) / .24, 0, 1)) + .0005
    lug = lambda p: np.minimum.reduce([(lambda q: np.maximum.reduce([q[:, 1] - .060, -q[:, 1] - .012, np.abs(q[:, 0]) - .030 * np.clip(1 - q[:, 1] / .066, 0, 1) - .003]))(Frame(A(0, .335, s * .036), A(0, .335 + .50, s * (.036 + .86)), (1, 0, 0)).to(p)) for s in (1, -1)])
    def blade(p):
        y = p[:, 1]; e = np.abs(p[:, 2]); w = W(y); th = np.minimum(.0145, .0028 + .24 * np.maximum(w - e, 0)); ful = np.where((y > .16) & (y < .92), np.hypot(np.abs(p[:, 0]) - .0225, p[:, 2] * .62) - .0138, 9); d = np.maximum(np.maximum(np.maximum(e - w, (np.abs(p[:, 0]) - th) * .9), np.maximum(.08 - y, y - T)), -ful); l = np.maximum(lug(p) * .8, np.abs(p[:, 0]) - .0075); return np.minimum(d, l)
    orn = lambda l: np.maximum.reduce([scrolls(l[:, 1] - .16, l[:, 2], .070, .0021) * (l[:, 1] < .90) * (l[:, 1] > .40) * (np.abs(l[:, 2]) < .014), bird(l[:, 2], .30 - l[:, 1], .050, .010)[0] * (np.abs(l[:, 1] - .27) < .07) * (np.abs(l[:, 2]) < .046), line(np.abs(l[:, 2]) - W(l[:, 1]) + .013, .0013) * (l[:, 1] > .38) * (l[:, 1] < 1.20)])
    def wing(p, s):
        D = np.full(len(p), 9.)
        for i in range(5): a = 1.50 - .20 * i; o = A(0, .050 + .010 * i, s * .02); q0 = Frame(o, o + A(0, np.cos(a), np.sin(a) * s), (1, 0, 0)).to(p); Lf = .215 - .032 * i; D = smin(D, ell(q0 - A(0, Lf * .5, 0), (.0190, Lf * .56, .0140 - .0012 * i)), .004)
        return D
    S = [Piece('blade', metal(base='c3cedb', rough=.24, orn=orn, trimc=BRASS, wear=1.2, grad=0), 'gripR', blade, (-.025, .06, -.11), (.025, 1.48, .11), .0044, 3000, f, lambda p: .0010 * orn(p), density=1.25, edge=.0035),
         Piece('guard', metal(base=BRASS, trimc='f6d584', orn=lambda l: line(np.abs(l[:, 1] - .055) - .016, .002) * (np.abs(l[:, 2]) < .03)), 'gripR', lambda p: np.minimum(np.minimum(wing(p, 1), wing(p, -1)), rbox(p - A(0, .055, 0), (.022, .028, .038), .010)), (-.045, .00, -.27), (.045, .17, .27), .0048, 2400, f, lambda p: .0012 * np.sin((np.abs(p[:, 2]) * .5 - p[:, 1]) / .0048 * np.pi), density=1.3),
         Piece('jewel', metal(base=BRASS, field=lambda l: np.ones(len(l)), fieldc=BLUE), 'gripR', lambda p: ell(p - A(0, .058, 0), (.0290, .0185, .0185)), (-.045, .02, -.035), (.045, .10, .035), .0034, 360, f, density=1.7),
         wrap('grip', 'gripR', f, .0205, -.385, .045, '2c3c66', 190), Piece('waist', metal(base=BRASS), 'gripR', lambda p: np.minimum(torus(p - A(0, -.150, 0), .0215, .0064), np.minimum(torus(p - A(0, -.170, 0), .0215, .0064), cyl(p - A(0, -.160, 0), .0245, .010, .002))), (-.04, -.19, -.04), (.04, -.13, .04), .0044, 480, f),
         Piece('pommel', metal(base=BRASS, orn=lambda l: line(np.sin(np.arctan2(l[:, 0], l[:, 2]) * 4), .10) * (l[:, 1] < -.40), trimc='f6d584'), 'gripR', lambda p: smin(ell(p - A(0, -.428, 0), (.034, .040, .034)), ell(p - A(0, -.474, 0), (.015, .018, .015)), .010), (-.05, -.51, -.05), (.05, -.37, .05), .0046, 700, f, density=1.3)]
    S += strips(f, 'gripR', -.395, .24, BLUE, 3, .034)
    forge('great', S, [('gripR', None, A(0, 0, 0))], OUT[0], 1024, dict(tip=1.46, dyed=1))


def pole_(b):
    """a pilgrim's staff with a shoe at both ends, wound with the cloth of whoever carried it last"""
    f = held(); wood = hide(ASH, dark='2f1c10', rough=.42)
    def shoe(p):
        y = np.abs(p[:, 1]); r = np.hypot(p[:, 0], p[:, 2]); a = np.arctan2(p[:, 0], p[:, 2]); body = np.maximum(r - .0265 - .010 * ss(.80, .93, y) + .0022 * np.cos(a * 8) * ss(.74, .80, y), np.maximum(.74 - y, y - .945)); return np.minimum(body * .9, np.minimum(np.hypot(r - .034, y - .765) - .0095, np.hypot(np.maximum(r - .024, 0), y - .955) - .012))
    orn = lambda l: np.maximum(line(np.abs(np.abs(l[:, 1]) - .845) - .036, .0036), beads(np.arctan2(l[:, 0], l[:, 2]) * .030, np.abs(l[:, 1]) - .845, .0236, .0072))
    def band(s):
        def g(p): y = p[:, 1] * s; a = np.arctan2(p[:, 0], p[:, 2]); return np.maximum(np.hypot(p[:, 0], p[:, 2]) - .0265 - .0028 * np.sin(y * 260 + a * s), np.maximum(.42 - y, y - .66))
        return g
    S = [pole(f, wood, -.92, .92, .0185, 1500), Piece('shoes', metal(base='8b97a8', rough=.30, orn=orn, trimc=BRASS, wear=1.5, grad=0), 'gripR', shoe, (-.055, -.99, -.055), (.055, .99, .055), .0058, 3600, f, lambda p: .0012 * (noise(p, 30, 3, 2) - .5) + .0010 * orn(p), density=1.25), wrap('wrap', 'gripR', f, .0225, -.17, .17, '3a2a22', 200)]
    for s in (1, -1): S.append(Piece(f'cloth{s}', fabric(TEAL, dirt=0, fade=0, dye=True, accent=lambda x, s=s: ss(.3, .7, np.sin(x['l'][:, 1] * s * 260 + np.arctan2(x['l'][:, 0], x['l'][:, 2]) * s)) * .25), 'gripR', band(s), (-.045, .40 if s > 0 else -.68, -.045), (.045, .68 if s > 0 else -.40, .045), .0054, 900, f, density=1.15))
    S += rings(f, 'gripR', (-.70, -.39, -.20, .20, .39, .70), .0225, .0062)
    for s in (1, -1): S += [setattr(q, 'name', q.name + str(s)) or q for q in strips(f, 'gripR', s * .60, .20, TEAL, 2, .030)]
    forge('pole', S, [('gripR', None, A(0, 0, 0))], OUT[0], 768, dict(tip=.96, dyed=1))


def greataxe(b):
    """an axe for oaks: a bearded blade as wide as a shield, a hammer poll behind it, brass straps down the haft"""
    f = held(); T = .735
    ed = lambda p: np.hypot(p[:, 1] - T + .020, p[:, 2] + .115) - .390
    def head(p):
        y, z = p[:, 1] - T, p[:, 2]; top = y - .070 - .36 * np.maximum(z, 0) - 1.15 * np.maximum(z - .08, 0) ** 2; bot = -.045 - y - .40 * np.maximum(z, 0) - 4.6 * np.maximum(z - .055, 0) ** 2; beard = .092 - np.hypot(y + .165, z - .012); e = np.maximum.reduce([top, bot, ed(p), beard, -.03 - z]); dist = np.minimum(-ed(p), .3); th = np.minimum(.0230 * (1 - .60 * ss(.0, .24, z)), .0040 + .30 * np.maximum(dist, 0)); hole = np.maximum(.030 - np.hypot(y - .012, (z - .105) * 1.0), -9); return smax(np.maximum(np.maximum(e, hole) * .8, (np.abs(p[:, 0]) - th) * .92), -9 + 0 * z, .002)
    hr = lambda l: np.hypot(l[:, 1] - T - .012, l[:, 2] - .105)
    orn = lambda l: np.maximum.reduce([line(ed(l) + .070, .0030), line(ed(l) + .083, .0013), line(hr(l) - .040, .0040), scrolls(l[:, 1] - T + .02, l[:, 2] - .165, .070, .0028) * (ed(l) < -.095) * (hr(l) > .048)]) * (l[:, 2] > .035)
    S = [haft(f, 'gripR', -.56, .84, .0195, hide('4b2e20', rough=.45), .006, 1700), wrap('wrap', 'gripR', f, .0240, -.14, .14, '4a1f18', 210), wrap('wrap2', 'gripR', f, .0240, -.50, -.28, '4a1f18', 210),
         Piece('head', metal(base='687381', rough=.32, orn=orn, trimc=BRASS, wear=1.2, field=lambda l: ss(-.036, -.022, ed(l)), fieldc='d6dee6', grad=0), 'gripR', head, (-.035, T - .36, -.05), (.035, T + .32, .31), .0056, 3400, f, lambda p: .0020 * (noise(p, 30, 3, 4) - .5) * ss(-.02, -.06, ed(p)) + .0014 * orn(p), density=1.35, edge=.0035),
         Piece('socket', metal(base=IRON, trimc=BRASS, orn=lambda l: line(np.abs(l[:, 1] - T - .010) - .058, .005), wear=1.3), 'gripR', lambda p: smin(smax(np.hypot(p[:, 0], p[:, 2] - .002) - .0345, np.abs(p[:, 1] - T - .010) - .074, .006), rbox(p - A(0, T + .010, -.070), (.026, .032, .036), .008), .014), (-.05, T - .09, -.13), (.05, T + .11, .05), .0054, 1000, f, density=1.3),
         Piece('straps', metal(base=BRASS), 'gripR', lambda p: np.minimum.reduce([rbox(p - A(s * .0205, T - .165, 0), (.0055, .115, .013), .004) for s in (1, -1)] + [ell(p - A(s * .026, T - .165 + k, 0), (.0065, .0080, .0080)) for s in (1, -1) for k in (-.085, -.03, .03, .08)]), (-.045, T - .30, -.03), (.045, T - .03, .03), .0044, 1000, f), cap(f, 'gripR', .852, .026, .018), Piece('butt', metal(base=IRON, wear=1.3), 'gripR', lambda p: np.minimum(cyl(p - A(0, -.560, 0), .0265, .026, .006), ell(p - A(0, -.592, 0), (.020, .016, .020))), (-.04, -.62, -.04), (.04, -.52, .04), .0050, 420, f)]
    S += rings(f, 'gripR', (-.27, -.155, .155), .0238, .0064) + strips(f, 'gripR', T - .270, .24, MADDER, 3, .034, z=-.024)
    forge('greataxe', S, [('gripR', None, A(0, 0, 0))], OUT[0], 896, dict(tip=1.02, dyed=1))


def spear(b):
    """a boar spear: a long leaf, and a bar behind it so the boar stops there"""
    f = held(); T = 1.30; B0 = .86
    W = lambda y: (.020 + .036 * np.sin(np.clip((y - B0) / (T - B0), 0, 1) ** .62 * np.pi) ** 1.1) * (y > B0 - .05) * np.sqrt(np.clip((T - y) / .06, 0, 1)) + .0004
    def blade(p): y = p[:, 1]; e = np.abs(p[:, 2]); w = W(y); th = np.minimum(.0125, .0022 + .26 * np.maximum(w - e, 0)) + .0050 * np.clip(1 - e / .009, 0, 1) * (y < T - .06); d = np.maximum(np.maximum(e - w, B0 - .02 - y), y - T); return np.maximum(d * .85, (np.abs(p[:, 0]) - th) * .92)
    orn = lambda l: np.maximum(line(np.abs(l[:, 2]) - W(l[:, 1]) + .012, .0015) * (l[:, 1] > B0 + .05), ear(l[:, 2] * 1.1, l[:, 1] - B0 - .07, .19) * (np.abs(l[:, 2]) < W(l[:, 1]) - .016))
    bar = lambda p: np.minimum.reduce([smax((lambda q: np.maximum(np.abs(q[:, 0]) - .019 * np.clip(1.2 - q[:, 1] / .13, .3, 1), np.maximum(-q[:, 1], q[:, 1] - .120)))(Frame(A(0, .80, s * .012), A(0, .80 + .30, s * (.012 + .95)), (1, 0, 0)).to(p)), np.abs(p[:, 0]) - .0088, .003) for s in (1, -1)])
    S = [pole(f, hide(ASH, dark='2f1c10', rough=.42), -.92, .80, .0180, 1500), Piece('blade', metal(base='bcc7d4', rough=.24, orn=orn, trimc=BRASS, wear=1.2, grad=0), 'gripR', blade, (-.025, B0 - .04, -.07), (.025, T + .02, .07), .0038, 1900, f, lambda p: .0009 * orn(p), density=1.45, edge=.003),
         Piece('socket', metal(base=IRON, trimc=BRASS, orn=lambda l: np.maximum(line(l[:, 1] - .735, .004), line(l[:, 1] - .835, .004)), wear=1.3), 'gripR', lambda p: smin(rcone(p - A(0, .70, 0), .0265, .0145, .19), torus(p - A(0, .705, 0), .0255, .0072), .004), (-.045, .67, -.045), (.045, .92, .045), .0048, 1000, f, density=1.25),
         Piece('bar', metal(base='8b97a8', trimc=BRASS, orn=lambda l: line(np.abs(l[:, 2]) - .098, .005), wear=1.3), 'gripR', bar, (-.02, .75, -.15), (.02, .90, .15), .0044, 1100, f, density=1.35),
         wrap('wrap', 'gripR', f, .0215, -.14, .14, '4a1f18', 220), wrap('wrap2', 'gripR', f, .0215, .32, .56, '4a1f18', 220), Piece('butt', metal(base=IRON), 'gripR', lambda p: np.minimum(rcone(p - A(0, -1.03, 0), .005, .024, .13), torus(p - A(0, -.90, 0), .022, .0075)), (-.045, -1.05, -.045), (.045, -.86, .045), .0050, 460, f)]
    S += rings(f, 'gripR', (-.155, .155, .305, .575), .0218, .0060) + strips(f, 'gripR', .690, .27, MADDER, 3, .040)
    forge('spear', S, [('gripR', None, A(0, 0, 0))], OUT[0], 768, dict(tip=1.30, dyed=1))


# ------------------------------------------------------------------ crossbows: z points at the ground, x runs along the bow
def arbalest(name, bone, f, k, y0, yb, half, back, nut, col, size, one=True):
    """k = scale of the thick parts, y0 = butt, yb = where the bow sits, half = its half width, back = how far its ends come back, nut = where the string is held"""
    sec = lambda y: (.0185 + .010 * ss(yb - .30, yb - .04, y) * 0 + .006 * ss(.10, y0, y)) * k; top = lambda y: -.026 * k + 0 * y; bot = lambda y: (.030 - .010 * ss(-.03, .06, y) + .020 * ss(-.14, y0, y) * (1 if one else .3)) * k
    def stock(p): y = p[:, 1]; w = sec(y); c, h = (top(y) + bot(y)) / 2, (bot(y) - top(y)) / 2; d = smax(np.abs(p[:, 0]) - w, np.abs(p[:, 2] - c) - h, .010); d = smax(d, np.maximum(y0 - y, y - yb - .035), .010); return np.maximum(d, .0062 * k - np.hypot(p[:, 0], p[:, 2] - top(y))) * .9
    u = lambda p: np.clip(np.abs(p[:, 0]) / half, 0, 1); mid = lambda p: yb - back * u(p) ** 1.7 + .030 * np.clip((u(p) - .82) / .18, 0, 1) ** 2; zb = -.006 * k
    prod = lambda p: smax(np.abs(p[:, 1] - mid(p)) - (.0135 - .0065 * u(p)) * k, np.abs(p[:, 2] - zb) - (.0215 - .0105 * u(p)) * k, .005)
    prod_ = lambda p: np.maximum(prod(p), np.abs(p[:, 0]) - half) * .8; tipy = yb - back + .030; zs = top(0) - .004 * k
    string = lambda p: np.minimum.reduce([seg(p, A(s * (half - .012), tipy, zb), A(s * .008, nut, zs), .0036, .0036) for s in (1, -1)] + [seg(p, A(-.010, nut, zs), A(.010, nut, zs), .0056)])
    lash = lambda p: np.maximum(np.minimum.reduce([seg(p, A(s * .034 * k, yb - .010, -.030 * k), A(-s * .034 * k, yb - .070 * k, .020 * k), .0074 * k) for s in (1, -1)] + [seg(p, A(s * .034 * k, yb - .010, .020 * k), A(-s * .034 * k, yb - .070 * k, -.030 * k), .0074 * k) for s in (1, -1)]), -9)
    orn = lambda l: np.maximum.reduce([line(np.abs(l[:, 0]) / half * 3 % 1 - .5, .05), line(np.abs(l[:, 2] - zb) - .010 * k, .0022)])
    S = [Piece('stock', hide(WAL, dark='1c100a', rough=.40, orn=lambda l: np.maximum(line(np.abs(l[:, 2] - .004) - .012 * k, .0016) * (l[:, 1] > .05), beads(l[:, 1], l[:, 2] - .004, .040, .0052) * (l[:, 1] > .07)) * (np.abs(l[:, 0]) > .012 * k) * (l[:, 1] < yb - .08), ornc='ecd9a6', met=.25), bone, stock, (-.05 * k, y0 - .02, -.05 * k), (.05 * k, yb + .06, .08 * k), .0050, 1900, f, lambda p: .0012 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.25),
         Piece('prod', metal(base=BLUED, rough=.26, orn=orn, trimc=BRASS, wear=1.3, grad=0), bone, prod_, (-half - .02, yb - back - .04, -.05), (half + .02, yb + .05, .04), .0050, 1900, f, lambda p: .0008 * orn(p), density=1.3),
         Piece('tips', metal(base=BRASS), bone, lambda p: np.minimum.reduce([ell(p - A(s * (half - .004), tipy + .004, zb), (.0125, .0135, .0135)) for s in (1, -1)]), (-half - .03, tipy - .03, -.04), (half + .03, tipy + .04, .03), .0046, 420, f),
         Piece('string', hide('d9c79c', dark='6a5530'), bone, string, (-half, min(nut, tipy) - .02, -.06), (half, max(nut, tipy) + .02, .02), .0036, 700, f), Piece('lash', hide(col, dark='1c1210'), bone, lash, (-.06 * k, yb - .10 * k, -.05 * k), (.06 * k, yb + .015, .04 * k), .0046, 900, f, density=1.15),
         Piece('nut', metal(base=BRASS, trimc='f6d584', orn=lambda l: line(np.hypot(l[:, 1] - nut, l[:, 2]) - .014 * k, .002)), bone, lambda p: np.minimum(cylx(p - A(0, nut, -.012 * k), .0190 * k, .0215 * k), np.minimum.reduce([rbox(p - A(s * .0215 * k, nut - .010, .002), (.0040, .052 * k, .0135 * k), .003) for s in (1, -1)])), (-.05 * k, nut - .09 * k, -.05 * k), (.05 * k, nut + .08 * k, .04 * k), .0044, 900, f, density=1.3),
         Piece('lever', metal(base='8b97a8', wear=1.3), bone, lambda p: np.minimum(seg(p, A(0, nut - .02, .022 * k), A(0, nut - .10 * k, .052 * k), .0062, .0055), seg(p, A(0, nut - .10 * k, .052 * k), A(0, y0 * .62, .044 * k + (.020 if one else .004)), .0055, .0050)), (-.02, y0 * .62 - .03, .0), (.02, nut + .02, .10), .0042, 500, f),
         Piece('bolt', hide('b88a4c', dark='4a3216', rough=.6), bone, lambda p: seg(p, A(0, nut + .010, zs - .003), A(0, yb + .040, zs - .003), .0056), (-.015, nut - .01, -.05), (.015, yb + .06, .0), .0036, 320, f), Piece('point', metal(base='d6dee6', rough=.24), bone, lambda p: np.minimum(rcone(p - A(0, yb + .038, zs - .003), .0110, .0010, .058 * k), torus(p - A(0, yb + .034, zs - .003), .0062, .0040)), (-.02, yb + .02, -.06), (.02, yb + .12, .0), .0036, 320, f, density=1.3)]
    for i in range(3): a = i * 2 * np.pi / 3 + np.pi; S.append(Piece(f'vane{i}', fabric('e9dcbc' if i else col, dirt=0, fade=0, dye=False), bone, sheet=lambda u_, v_, a=a: f.back(np.stack([np.sin(a) * (.004 + .020 * u_ * np.sin(np.clip(v_ * 1.1, 0, 1) * np.pi) ** .5), nut + .022 + .070 * k * v_, zs - .003 + np.cos(a) * (.004 + .020 * u_ * np.sin(np.clip(v_ * 1.1, 0, 1) * np.pi) ** .5)], 1)), res=(3, 6), thick=.0024))
    if one:
        ring_ = lambda p: (lambda q: np.hypot(np.hypot(q[:, 0], np.maximum(np.abs(q[:, 1]) - .018, 0)) - .036, q[:, 2]) - .0075)(p - A(0, yb + .072, .0))
        S += [Piece('stirrup', metal(base=IRON, wear=1.4), bone, ring_, (-.06, yb + .0, -.02), (.06, yb + .15, .02), .0046, 900, f), Piece('plate', metal(base=BRASS, trimc='f6d584', orn=lambda l: scrolls(l[:, 1] - y0, l[:, 2] - .02, .05, .002)), bone, lambda p: np.maximum(shell(np.maximum(np.abs(p[:, 0]) - sec(p[:, 1]) - .001, np.abs(p[:, 2] - (top(p[:, 1]) + bot(p[:, 1])) / 2) - (bot(p[:, 1]) - top(p[:, 1])) / 2 - .001), .0040), np.maximum(y0 - .006 - p[:, 1], p[:, 1] - y0 - .050)), (-.06, y0 - .02, -.06), (.06, y0 + .07, .09), .0050, 900, f, density=1.2)]
    else:
        spur = lambda p: (lambda y, z: np.maximum(np.maximum(np.hypot(y - yb + .040, z - .012) - .098, .078 - np.hypot(y - yb + .078, z + .004)), np.maximum(-z + .018, np.abs(p[:, 0]) - .0062)))(p[:, 1], p[:, 2])
        S += [Piece('spur', metal(base='c9d3dd', rough=.24, wear=1.3, grad=0), bone, spur, (-.02, yb - .08, .0), (.02, yb + .08, .12), .0040, 800, f, density=1.4, edge=.003), cap(f, bone, y0 - .004, .026, .016)]
    return S


def crossbow(b):
    f = held(); S = arbalest('crossbow', 'gripR', f, 1.22, -.36, .470, .365, .125, .100, '1f5a58', 768); S += [wrap('wrap', 'gripR', f, .0335, -.075, .060, '1f5a58', 210)] + strips(f, 'gripR', .400, .17, TEAL, 2, .030, z=.034)
    forge('crossbow', S, [('gripR', None, A(0, 0, 0))], OUT[0], 768, dict(tip=.56, dyed=1))


def latchbow(b, side):
    f = held(side); bone = 'grip' + side; S = arbalest('bow', bone, f, .98, -.125, .335, .235, .085, .098, 'a8321f', 640, one=False); S += [wrap('wrap', bone, f, .0270, -.070, .056, '35211a', 230)] + strips(f, bone, -.130, .14, MADDER, 2, .022)
    forge('bow' + side, S, [(bone, None, A(0, 0, 0))], OUT[0], 640, dict(tip=.42, dyed=1))


# ------------------------------------------------------------------ wand and tome
def wand(b):
    """a pen for writing in the air: dark wood, a brass spiral, a bead of lamp glass"""
    f = held(); T = .505
    def fn(p): y = p[:, 1]; t = np.clip((y + .12) / (T + .10), 0, 1); a = np.arctan2(p[:, 0], p[:, 2]); return np.maximum(np.hypot(p[:, 0] - .006 * np.sin(y * 9) * t, p[:, 2] - .006 * np.cos(y * 9) * t) - .0165 * (1 - .52 * t) - .0050 * np.exp(-((y - .085) / .018) ** 2) - .0040 * np.exp(-((y + .10) / .022) ** 2) - .0010 * np.cos(a * 5 + y * 60), np.maximum(-.135 - y, y - T + .06)) * .9
    vine = lambda p: (lambda y, t: np.where((y > .10) & (y < T - .07), np.hypot(p[:, 0] - (.0150 - .0060 * t) * np.sin(y * 46), p[:, 2] - (.0150 - .0060 * t) * np.cos(y * 46)) * .72 - .0042, .02))(p[:, 1], np.clip((p[:, 1] + .12) / (T + .10), 0, 1))
    glassy = lambda x: (lambda n: (mixc(hexc('5fe0cc'), hexc('f2fff4'), np.clip(n * 1.3 - .2 + x['edge'], 0, 1)), 0, .2, .75 + .25 * n, 0))(noise(x['p'], 60, 2, 3))
    S = [Piece('wood', hide(WAL, dark='160c07', rough=.32), 'gripR', fn, (-.035, -.16, -.035), (.035, T - .03, .035), .0042, 1300, f, density=1.35), Piece('vine', metal(base=BRASS, trimc='f6d584'), 'gripR', vine, (-.03, .09, -.03), (.03, T - .05, .03), .0036, 1300, f, density=1.2),
         Piece('claw', metal(base=BRASS), 'gripR', lambda p: np.minimum.reduce([seg(p, A(np.sin(a) * .007, T - .078, np.cos(a) * .007), A(np.sin(a) * .024, T - .030, np.cos(a) * .024), .0052, .0040) for a in np.arange(4) * np.pi / 2] + [seg(p, A(np.sin(a) * .024, T - .030, np.cos(a) * .024), A(np.sin(a) * .010, T + .022, np.cos(a) * .010), .0040, .0022) for a in np.arange(4) * np.pi / 2] + [torus(p - A(0, T - .076, 0), .0110, .0050)]), (-.04, T - .10, -.04), (.04, T + .04, .04), .0036, 1100, f, density=1.3),
         Piece('bead', glassy, 'gripR', lambda p: ell(p - A(0, T - .018, 0), (.0195, .0265, .0195)), (-.03, T - .06, -.03), (.03, T + .02, .03), .0036, 500, f, density=1.4), wrap('wrap', 'gripR', f, .0190, -.078, .050, '1f5a58', 260), cap(f, 'gripR', -.142, .019, .015)]
    S += strips(f, 'gripR', -.150, .13, TEAL, 2, .018); forge('wand', S, [('gripR', None, A(0, 0, 0))], OUT[0], 512, dict(tip=.52, dyed=1))


def tome(b):
    """an open hymn book lying on the hand. Local: y = top of the page, x = across, z = towards the reader"""
    d = norm(A(.56, -.80, .22)); n = norm(np.cross(d, A(0, 0, 1))); n = n if n[0] > 0 else -n; z_ = -n; f = Frame(z_ * .018, z_ * .018 + A(0, 0, 1), z_); W, H = .205, .150
    lift = lambda x: .034 * np.sin(np.clip(np.abs(x) / W, 0, 1) * np.pi * .62) ** .8 + .006; cov = lambda x: .010 + .050 * np.clip(np.abs(x) / W, 0, 1.2) ** 1.6
    cover = lambda p: smax(shell(p[:, 2] - cov(p[:, 0]) + .012, .0076), np.maximum(np.abs(p[:, 0]) - W - .014, np.abs(p[:, 1]) - H - .012), .004)
    block_ = lambda p: np.maximum(np.maximum(p[:, 2] - cov(p[:, 0]) - lift(p[:, 0]), cov(p[:, 0]) - .006 - p[:, 2]) * .8, np.maximum(np.abs(p[:, 0]) - W + .15 * np.maximum(p[:, 2] - cov(p[:, 0]), 0), np.abs(p[:, 1]) - H + .004))
    def page(x):
        l = x['l']; u, v = np.abs(l[:, 0]) / W, l[:, 1] / H; gr = noise(l, 40, 3, 2); c = hexc('f3e6c4') * (.84 + .22 * gr)[:, None]; side = (np.abs(l[:, 0]) > W - .012) | (np.abs(l[:, 1]) > H - .008); c = np.where((side & (np.sin(l[:, 2] * 1500) > .1))[:, None], c * .72, c)
        on = (u > .14) & (u < .86) & (np.abs(v) < .82) & ~side; row = v * 6.5; st = np.abs(row - np.round(row)); five = line((row * 5 / 3.2) % 1 - .5, .10) * (st < .30); word = (noise(np.stack([l[:, 0] * 160, np.round(row * 2) * 7, 0 * u], 1), 1, 2, 4) > .52) * (np.abs(st - .42) < .05); note = np.exp(-((np.hypot((l[:, 0] * 46 + np.round(row) * .37) % 1 - .5, (row - np.round(row)) * 1.6 - .30 * np.sin(np.floor(l[:, 0] * 46) * 2.1 + np.round(row) * 3)) / .16) ** 4)); ink = np.clip(five * .55 + word * .7 + note * .95, 0, 1) * on
        cap_ = on & (l[:, 0] < 0) & (u > .66) & (v > .42); c = mixc(c, hexc('2a1d18'), ink * ~cap_); c = mixc(c, hexc('a82f24'), cap_ * (.65 + .3 * gr)); c = mixc(c, hexc('e8bf5c'), cap_ * np.clip(scrolls(l[:, 1] * 1., np.abs(l[:, 0]) - W * .76, .05, .003), 0, 1)); red = on & (np.abs(u - .10) < .02); c = mixc(c, hexc('a82f24'), red * .8); c = c * (1 - .55 * np.exp(-(np.abs(l[:, 0]) / .012) ** 2))[:, None]; return c, 0, .9, 0, 0
    leather = hide('1f5a58', dark='0c2321', rough=.5, orn=lambda l: np.maximum.reduce([line(np.maximum(np.abs(np.abs(l[:, 0]) - W * .52) - W * .40, np.abs(l[:, 1]) - H * .86), .003), line(np.hypot(np.abs(l[:, 0]) - W * .52, l[:, 1]) - .042, .003), ear(np.abs(l[:, 0]) - W * .52, l[:, 1] + .045, .09)]) * (l[:, 2] < cov(l[:, 0]) - .010))
    corner = lambda p: smax(shell(p[:, 2] - cov(p[:, 0]) + .012, .0145), np.maximum.reduce([np.abs(p[:, 0]) - W - .021, np.abs(p[:, 1]) - H - .019, (W + H - .052 - np.abs(p[:, 0]) - np.abs(p[:, 1])) * .7]), .005)
    S = [Piece('cover', leather, 'gripL', cover, (-W - .03, -H - .03, -.02), (W + .03, H + .03, .09), .0056, 1900, f, density=1.25), Piece('pages', page, 'gripL', block_, (-W - .02, -H - .02, -.01), (W + .02, H + .02, .12), .0060, 2400, f, density=1.7), Piece('corners', metal(base=BRASS, trimc='f6d584'), 'gripL', corner, (-W - .04, -H - .04, -.02), (W + .04, H + .04, .09), .0050, 1200, f, density=1.2),
         Piece('spine', hide('17403f', dark='0c2321'), 'gripL', lambda p: np.maximum(np.hypot(p[:, 0] * .7, p[:, 2] - .012) - .020, np.abs(p[:, 1]) - H - .010), (-.04, -H - .02, -.02), (.04, H + .02, .04), .0050, 700, f, lambda p: .003 * ss(.6, 1, np.cos(p[:, 1] * 130)))]
    for i, (x, L) in enumerate(((.02, .16), (-.05, .12))):
        def fn(u, v, x=x, L=L): return f.back(np.stack([x + (u - .5) * .022 + .012 * np.sin(v * 5 + x * 40), -H + .02 - L * v, .060 * (1 - v) ** 2 - .020 * v + .010 * np.sin(v * 6)], 1))
        S.append(Piece(f'mark{i}', fabric(TEAL if i else MADDER, dirt=0, fade=0, dye=bool(i)), 'gripL', sheet=fn, res=(4, 12), thick=.003, density=1.1))
    forge('tome', S, [('gripL', None, A(0, 0, 0))], OUT[0], 768, dict(dyed=1))


if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; two = dict(ham=smith, dag=dagger, bow=latchbow)
    if what[:3] in two and what[3:] in ('R', 'L'): two[what[:3]](None, what[3])
    else: dict(mace=mace, star=star, great=great, pole=pole_, wand=wand, tome=tome, crossbow=crossbow, short=short, greataxe=greataxe, spear=spear)[what](None)
