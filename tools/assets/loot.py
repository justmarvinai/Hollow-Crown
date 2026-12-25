"""Chests, the things that lie on the ground until somebody picks them up, and what stands in the practice yard (yard.py).

python loot.py [out folder]     writes loot.bin
Parts ending in _tie are drawn in the colour of the item's rarity.
"""
import sys
from world import *
from yard import yard
from tricks import tricks         # what the Harrier leaves behind
from town import lamp, brazier      # what gives light out in the country is the same as in town

OAK, IRON, BRASS, LINEN, CREAM, STRAW = (hexc(h) for h in ('86592f', '62666e', 'e8b448', 'e0d3b4', 'ecdfc0', 'e2bd62')); PLUM = hexc('7c1f3e')
M_IRON, M_BRASS = (.85, .42, 0), (.95, .30, 0); W, D, H = .98, .62, .46              # the coffer's outer size


def planks(p, ax, w, seed=0):
    """oak boards that run along x, stacked along `ax`"""
    i = np.floor(p[:, ax] / w + seed); k = np.sin(i * 91.7 + seed * 7) * 43758.5 % 1; gr = fbm(np.stack([p[:, 0] * 5 + k * 30, p[:, 1] * 46, p[:, 2] * 46], 1), 3); gap = np.abs(p[:, ax] / w + seed - np.round(p[:, ax] / w + seed)) * w
    return (OAK * (.62 + .30 * k)[:, None] * (.60 + .80 * gr)[:, None]) * (1 - .62 * (gap < .0085))[:, None]


def painted(c, gap, p, up=0.):
    """mulberry paint over boards: rubbed off along the joints and wherever hands and rain get at it"""
    k = fbm(p * A(7, 26, 7) + 5, 3); keep = np.clip((.80 - k - up) * 7, 0, 1) * np.clip(gap / .016, 0, 1); return c * (1 - keep)[:, None] + PLUM * (.72 + .60 * fbm(p * A(3, 60, 60), 2))[:, None] * keep[:, None]


def sheaf():
    """a tied wheatsheaf in brass, about 0.2 high, flat on the xy plane"""
    def f(p):
        d = 9 + 0 * p[:, 0]
        for a in (-.62, -.31, 0, .31, .62):
            b, h = A(np.sin(a) * .018, -.012, 0), A(np.sin(a) * .078, np.cos(a) * .070, 0); d = np.minimum(d, seg(p, b, h, .0042)); fr = Frame(h, h + (h - b)); q = fr.to(p); d = np.minimum(d, ell(q - A(0, .014, 0), (.0135, .030, .009)) + .0016 * np.sin(q[:, 1] * 420 + np.abs(q[:, 0]) * 260)); d = np.minimum(d, seg(p, b, A(np.sin(a) * .058, -.078, 0), .0042))
        return np.minimum(d, rbox(p - A(0, -.012, 0), (.021, .010, .009), .006))
    return sculpt(f, (-.09, -.09, -.012), (.09, .125, .012), .0050, hexc('f0c45e'), (.7, .36, 0), .30)


def band(x, w=.046, over=.016):
    """a brass strap around the box at x"""
    g = [xf(block((w * 2, H + .01, over), BRASS, M_BRASS, .006, .001, 3), (x, H / 2, D / 2 + over * .4)), xf(block((w * 2, H + .01, over), BRASS, M_BRASS, .006, .001, 3), (x, H / 2, -D / 2 - over * .4)), xf(block((w * 2, over, D + .02), BRASS, M_BRASS, .005, .001, 2), (x, .004, 0))]
    for y in (.07, H * .5, H - .07): g.append(sculpt(lambda p: ell(p, (.018, .018, .012)), (-.02, -.02, -.014), (.02, .02, .014), .009, IRON, M_IRON, .5, None)); g[-1] = xf(g[-1], (x, y, D / 2 + over * .95))
    return g


def coffer():
    def box(p): o = rbox(p - A(0, H / 2, 0), (W / 2, H / 2, D / 2), .014); i = rbox(p - A(0, H / 2 + .06, 0), (W / 2 - .042, H / 2, D / 2 - .042), .01); return np.maximum(o, -i) + .004 * (np.abs(p[:, 1] / .115 - np.round(p[:, 1] / .115)) * .115 < .006)
    def col(p, n):
        c = painted(planks(p, 1, .115), np.abs(p[:, 1] / .115 - np.round(p[:, 1] / .115)) * .115, p); return np.where((p[:, 1] > .05)[:, None] & (rbox(p - A(0, H / 2, 0), (W / 2 - .03, H, D / 2 - .03), .01) < 0)[:, None], planks(p, 1, .115) * .55, c)
    g = [sculpt(box, (-W / 2 - .01, -.01, -D / 2 - .01), (W / 2 + .01, H + .01, D / 2 + .01), .0165, col, (0, .62, 0), .5)]
    u = lambda a, b, n: np.linspace(a, b, n)
    def paint(u, v, p): k = fbm(p * A(9, 34, 9) + 3, 3); w = (k > .60) | (np.minimum(np.minimum(u, 1 - u) * .60, np.minimum(v, 1 - v) * .29) < .012 + .03 * np.maximum(k - .45, 0)); return np.where(w[:, None], OAK * (.45 + .7 * k)[:, None], CREAM * (.80 + .40 * k)[:, None])
    g.append(sheet(lambda u, v: np.stack([(u - .5) * .60, H * .5 - (v - .5) * .29, 0 * u + D / 2 + .0035], 1), 61, 30, paint, (0, .55, 0)))
    for s in (-1, 1): g += [xf(block((.60, .012, .010), BRASS, M_BRASS, .003, .001, 3), (0, H * .5 + s * .142, D / 2 + .005)), xf(block((.012, .29, .010), BRASS, M_BRASS, .003, .001, 3), (s * .297, H * .5, D / 2 + .005)), xf(sheaf(), (s * .185, H * .5 - .012, D / 2 + .008))]
    for x in (-.40, .40): g += band(x)
    for sx in (-1, 1):
        for sz in (-1, 1): g.append(xf(block((.11, .055, .11), OAK * .7, (0, .7, 0), .014, .002, 2), (sx * (W / 2 - .07), -.018, sz * (D / 2 - .07))))
        g.append(sculpt(lambda p: np.maximum(torus(p[:, [1, 0, 2]] * A(1, 1, 1), .058, .011), p[:, 1] - .02), (-.02, -.08, -.08), (.02, .03, .08), .009, IRON, M_IRON, .5, Frame(A(sx * (W / 2 + .018), H * .66, 0), A(sx * (W / 2 + .018), H * .66 + 1, 0))))
    st = lambda p, n: STRAW * (.45 + .8 * fbm(p * A(60, 40, 14), 2))[:, None]; g.append(sculpt(lambda p: np.maximum(p[:, 1] - .30 - .05 * np.sin(p[:, 0] * 9) * np.cos(p[:, 2] * 11) - .035 * fbm(p * 30, 2), rbox(p - A(0, .2, 0), (W / 2 - .035, .2, D / 2 - .035), .01)), (-W / 2, .20, -D / 2), (W / 2, .42, D / 2), .021, st, (0, .9, 0), .4))
    rng = np.random.default_rng(5)
    for _ in range(26): a, b = rng.uniform(-.36, .36), rng.uniform(-.2, .2); g.append(xf(coin(rng.uniform(.9, 1.2)), (a, .345 + .05 * np.sin(a * 9) * np.cos(b * 11) + rng.uniform(-.006, .012), b), rng.uniform(0, 6), 1.6))
    return join(g)


def coffer_lid():
    """origin on the hinge: the lid turns about x and reaches towards +z. Flat on top with two slopes, so nobody takes it for a barrel"""
    R = D / 2 + .014; HL = .235; zz = lambda p: np.abs(p[:, 2] - R); f = lambda p: np.maximum(np.maximum(zz(p), p[:, 1] * R / HL), (zz(p) + p[:, 1] * R / HL) * .665); ends = lambda p, o: np.abs(p[:, 0]) + np.maximum(p[:, 1] - .06, 0) * .42 - W / 2 - o; m = lambda p: p[:, 2] / .108
    out = lambda p, o: np.maximum(np.maximum(f(p) - R - o, -p[:, 1]), ends(p, .010 + o))
    def fn(p): return np.maximum(out(p, 0), -np.maximum(np.maximum(f(p) - R + .045, -.02 - p[:, 1]), np.abs(p[:, 0]) - W / 2 + .06)) + .0045 * (np.abs(m(p) - np.round(m(p))) < .045)
    def col(p, n): i = np.floor(m(p)); k = np.sin(i * 77.7) * 43758.5 % 1; gr = fbm(np.stack([p[:, 0] * 5 + k * 30, p[:, 1] * 30, p[:, 2] * 46], 1), 3); wood = OAK * (.66 + .32 * k)[:, None] * (.60 + .82 * gr)[:, None]; g = np.abs(m(p) - np.round(m(p))) * .108; return np.where((f(p) < R - .03)[:, None], wood * .55, painted(wood, g, p[:, [0, 2, 1]]) * (1 - .55 * (g < .006))[:, None])
    g = [sculpt(fn, (-W / 2 - .02, -.005, -.02), (W / 2 + .02, HL + .02, 2 * R + .02), .0165, col, (0, .55, 0), .85)]
    for x in (-.40, .40):
        g.append(xf(sculpt(lambda p: np.maximum(np.maximum(np.abs(f(p) - R - .010) - .010, -p[:, 1]), np.abs(p[:, 0]) - .046), (-.05, -.005, -.03), (.05, HL + .03, 2 * R + .03), .0095, BRASS, M_BRASS, .45), (x, 0, 0)))
        for y, z in ((.06, 2 * R + .018), (HL * .80, 2 * R - .085), (HL + .015, R + .09), (HL + .015, R - .09), (HL * .80, .085)): g.append(xf(sculpt(lambda p: ell(p, (.019, .019, .019)), (-.02,) * 3, (.02,) * 3, .009, IRON, M_IRON, .5), (x, y, z)))
    rim = lambda p: np.maximum(np.maximum(np.maximum(f(p) - R - .015, ends(p, .024)), np.abs(p[:, 1] - .026) - .026), -np.maximum(f(p) - R + .02, np.abs(p[:, 0]) - W / 2 + .05)); g.append(sculpt(rim, (-W / 2 - .04, -.005, -.03), (W / 2 + .04, .06, 2 * R + .03), .0125, BRASS, M_BRASS, .5))
    k = lambda p: fbm(p * A(26, 9, 26) + 3, 3); g.append(sheet(lambda u, v: np.stack([(u - .5) * .37, 0 * u + HL + .006, R + (v - .5) * .21], 1), 41, 24, lambda u, v, p: CREAM * (.86 + .34 * k(p))[:, None], (0, .55, 0)))
    for q in (-1, 1): g += [xf(block((.40, .016, .014), BRASS, M_BRASS, .003, .001, 3), (0, HL + .006, R + q * .108)), xf(block((.014, .016, .23), BRASS, M_BRASS, .003, .001, 3), (q * .193, HL + .006, R))]
    g.append(tilt(xf(sheaf(), s=1.12), -np.pi / 2, 0, (0, HL + .015, R + .012)))
    g.append(xf(sculpt(lambda p: smax(rbox(p, (.080, .096, .016), .012), .013 - np.hypot(p[:, 0], p[:, 1] + .030), .004) + .006 * (np.abs(np.hypot(p[:, 0], p[:, 1] - .034) - .024) < .005), (-.09, -.11, -.02), (.09, .11, .02), .0070, BRASS, M_BRASS, .6), (0, -.014, 2 * R + .022))); g.append(xf(block((.036, .12, .022), IRON, M_IRON, .006, .001, 2), (0, .10, 2 * R - .004)))
    return join(g)


def stand():
    """what you stand on in the character page: a hewn drum of stone, a brass rim, the top at height 0"""
    ang = lambda p: np.arctan2(p[:, 0], p[:, 2]); rad = lambda p: np.hypot(p[:, 0], p[:, 2]); STONE = hexc('b7ae9d'); N = 14
    def fn(p):
        a, r = ang(p), rad(p); i = np.floor(a / (2 * np.pi) * N); k = np.sin(i * 37.1) * 43758.5 % 1; g = np.abs(a / (2 * np.pi) * N - np.round(a / (2 * np.pi) * N)) * 2 * np.pi / N * r
        side = np.maximum(np.maximum(r - .99 - .022 * k, p[:, 1] + .045), -.30 - p[:, 1]); side = smax(side, .012 - g, .012) + .010 * fbm(p * 9, 3); top = np.maximum(np.maximum(r - .93, p[:, 1]), -.09 - p[:, 1]); ring_ = np.abs(r - .60) - .010; q = np.abs(a / (2 * np.pi) * 7 - np.round(a / (2 * np.pi) * 7)) * 2 * np.pi / 7 * r; top = smax(top, np.minimum(p[:, 1] * 0 + 9, .014 - np.maximum(np.where(r > .60, q, 9), 0) * 1.) * 1, .008); top = smax(top, -np.maximum(np.abs(ring_), -.02 - p[:, 1]) + .004, .006) + .004 * fbm(p * 14, 3)
        return np.minimum(side, top)
    def col(p, n): r = rad(p); f = fbm(p * 5, 4); i = np.floor(ang(p) / (2 * np.pi) * N); k = np.sin(i * 37.1) * 43758.5 % 1; c = STONE * (.62 + .62 * f)[:, None] * np.where(r > .94, .82 + .26 * k, 1.0)[:, None]; moss = np.clip((fbm(p * 7 + 9, 3) - .55) * 6, 0, 1) * np.clip(1 - n[:, 1] * .8, .15, 1); return c * (1 - .55 * moss)[:, None] + hexc('6f8a3c') * (.5 * moss)[:, None]
    g = [sculpt(fn, (-1.06, -.33, -1.06), (1.06, .03, 1.06), .0215, col, (0, .86, 0), .42)]
    g.append(sculpt(lambda p: np.hypot(np.maximum(np.abs(rad(p) - .945) - .012, 0), np.maximum(np.abs(p[:, 1] + .022) - .010, 0)) - .012 + .003 * (np.abs(np.sin(ang(p) * 21)) < .10), (-1., -.06, -1.), (1., .02, 1.), .0135, BRASS, M_BRASS, .35)); g.append(sculpt(lambda p: np.hypot(np.maximum(np.abs(rad(p) - 1.03) - .02, 0), np.maximum(np.abs(p[:, 1] + .315) - .028, 0)) - .012, (-1.1, -.37, -1.1), (1.1, -.25, 1.1), .0170, BRASS, M_BRASS, .35)); return join(g)


def coin(s=1.): return sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .017 * s, np.abs(p[:, 1]) - .0030 + .0012 * (np.abs(np.hypot(p[:, 0], p[:, 2]) - .0125 * s) < .0016)), (-.02 * s, -.004, -.02 * s), (.02 * s, .004, .02 * s), .0022, lambda p, n: np.where((np.hypot(p[:, 0], p[:, 2]) > .0140 * s)[:, None], hexc('f2d488'), hexc('d9ab4e')), (.95, .3, 0), .24)
def coins():
    rng = np.random.default_rng(2); g = []
    for i in range(9): r, a = .045 * np.sqrt(i), i * 2.4; g.append(tilt(xf(coin(1.5), s=1.35), rng.uniform(-.35, .35), rng.uniform(-.35, .35), (np.cos(a) * r, .016 + .010 * (i < 4) + .008 * (i % 3), np.sin(a) * r)))
    return join(g)


def tilt(g, rx, rz, t): cx, sx, cz, sz = np.cos(rx), np.sin(rx), np.cos(rz), np.sin(rz); return xf(g, t, R=np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]))
def linen(k=1.): return lambda p, n: LINEN * k * (.70 + .30 * fbm(p * 7, 3) + .16 * fbm(p * A(120, 30, 120), 2))[:, None] * (.84 + .22 * np.clip(n[:, 1], -1, 1))[:, None]


def bow(R=.055, t=.013, up=0., tail=.13):
    """a flat bow with two tails"""
    g = []
    for s in (-1, 1):
        g.append(sheet(lambda u, v, s=s: np.stack([s * (np.sin(u * np.pi) * R * 1.9), up + .004 + np.sin(u * 2 * np.pi) * R * .42 + R * .42 * np.sin(u * np.pi), (v - .5) * R * (.35 + 1.0 * np.sin(u * np.pi))], 1), 11, 3, (1, 1, 1), (0, .55, 0)))
        g.append(sheet(lambda u, v, s=s: np.stack([s * (.012 + u * tail * .75) + (v - .5) * R * .62 * .7, up + .010 * np.sin(u * 5 + s) + .004 - u * .012, .018 + u * tail * .85 - s * (v - .5) * R * .62 * .7], 1), 8, 3, (1, 1, 1), (0, .55, 0)))
    g.append(sculpt(lambda p: ell(p - A(0, up + .012, 0), (.018, .014, .020)), (-.02, up - .005, -.022), (.02, up + .03, .022), .0075, A(1, 1, 1), (0, .55, 0), .5)); return join(g)


def bundle():
    """armour, folded into a linen sheet; corners stick out"""
    f = lambda p: rbox(p - A(0, .12, 0), (.23, .115, .17), .085) + .010 * np.sin(p[:, 0] * 21 + np.sin(p[:, 2] * 17) * 1.4) * np.cos(p[:, 2] * 15) - .020 * np.exp(-(np.minimum(np.abs(p[:, 0]), np.abs(p[:, 2])) / .020) ** 2) * -1 * .9
    g = [sculpt(f, (-.27, -.01, -.21), (.27, .27, .21), .013, linen(), (0, .92, 0), .5)]
    for x, z, a in ((.215, .155, .6), (-.215, .155, -.6), (.215, -.155, 2.5), (-.215, -.155, -2.5)): g.append(sculpt(lambda p: rcone(p, .036, .012, .085) + .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 4), (-.05, -.05, -.05), (.05, .11, .05), .010, linen(.95), (0, .92, 0), .5, Frame(A(x * .86, .055, z * .84), A(x * 1.25, .035, z * 1.35))))
    return join(g)


def bundle_tie():
    s = lambda p: rbox(p - A(0, .12, 0), (.23, .115, .17), .085); g = [sculpt(lambda p: np.maximum(np.abs(s(p) + .002) - .007, np.minimum(np.abs(p[:, 0]), np.abs(p[:, 2])) - .017), (-.25, 0, -.19), (.25, .26, .19), .0095, A(1, 1, 1), (0, .55, 0), .5), xf(bow(), (0, .238, 0), .5)]; return join(g)


def parcel():
    """a weapon, rolled in linen; hilt and tip show. It lies along x"""
    r = lambda x: .050 + .014 * np.exp(-((x + .28) / .12) ** 2) - .012 * ss_(.2, .5, x)
    g = [sculpt(lambda p: np.maximum(np.hypot(p[:, 1] - .058, p[:, 2] * .72) - r(p[:, 0]) + .005 * np.sin(p[:, 0] * 90 + np.arctan2(p[:, 1] - .058, p[:, 2]) * 2), np.abs(p[:, 0]) - .43), (-.45, -.02, -.12), (.45, .15, .12), .0125, linen(), (0, .92, 0), .5)]
    g.append(sculpt(lambda p: np.minimum(cyl(p - A(0, .10, 0), .017, .10), ell(p - A(0, .215, 0), (.028, .026, .028))), (-.04, -.02, -.04), (.04, .25, .04), .009, lambda p, n: np.where((p[:, 1] > .185)[:, None], BRASS, hexc('6a3b22')), (.35, .45, 0), .5, Frame(A(-.41, .058, 0), A(-1.4, .075, 0)))); g.append(sculpt(lambda p: rbox(p, (.018, .018, .105), .012), (-.02, -.02, -.12), (.02, .02, .12), .009, BRASS, M_BRASS, .5, Frame(A(-.435, .062, 0), A(-.435, 1.06, 0))))
    g.append(sculpt(lambda p: np.maximum(np.abs(p[:, 0]) * 1.5 + np.maximum(p[:, 1] - .02, 0) * .32 - .034, np.maximum(np.abs(p[:, 2]) - .008, np.maximum(-p[:, 1], p[:, 1] - .13))), (-.04, 0, -.012), (.04, .13, .012), .007, hexc('ccd5df'), (.95, .26, 0), .5, Frame(A(.42, .058, 0), A(1.4, .05, 0), (0, 1, 0)))); return join(g)


def ss_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def parcel_tie():
    g = [sculpt(lambda p, x=x: np.hypot(np.maximum(np.abs(p[:, 0] - x) - .012, 0), np.hypot(p[:, 1] - .058, p[:, 2] * .72) - (.050 + .014 * np.exp(-((x + .28) / .12) ** 2) - .012 * ss_(.2, .5, x)) - .004) - .0075, (x - .03, -.02, -.12), (x + .03, .15, .12), .0095, A(1, 1, 1), (0, .55, 0), .5) for x in (-.24, .26)]; g.append(xf(bow(.050, tail=.11), (-.24, .126, 0), .3)); return join(g)


def pouch():
    """a charm, in a little bag"""
    f = lambda p: np.minimum(smin(ell(p - A(0, .070, 0), (.092, .076, .088)), rcone(p - A(0, .13, 0), .028, .050, .055), .05) + .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9) * ss_(.06, .15, p[:, 1]), 9 + 0 * p[:, 0]); return join([sculpt(f, (-.11, -.01, -.11), (.11, .25, .11), .0105, lambda p, n: hexc('9a5b32') * (.62 + .7 * fbm(p * 14, 3))[:, None], (0, .75, 0), .5)])


def pouch_tie(): return join([sculpt(lambda p: torus(p - A(0, .142, 0), .036, .0105), (-.06, .12, -.06), (.06, .17, .06), .008, A(1, 1, 1), (0, .55, 0), .5), xf(tilt(bow(.036, tail=.075), 1.05, 0, (0, .142, .042)), (0, 0, 0), .35)])


# ------------------------------------------------------------------ what people have lost
UP_ = A(0, 1, 0)
def waybill():
    """a carter's paper, rolled out, with the counting house's seal on it"""
    def at(u, v): x, z = (u - .5) * .30, (v - .5) * .42; return np.stack([x, .03 + .06 * np.clip(np.abs(v - .5) * 2 - .62, 0, 1) ** 1.4 * 2 + .008 * np.sin(u * 9 + v * 5), z], 1)
    def ink(u, v, p): r = v * 15; return np.where(((np.abs(r % 1 - .5) < .2) & (np.abs(u - .5) < .34 - .07 * np.sin(np.floor(r) * 7)) & (v > .16) & (v < .78))[:, None], hexc('6d5638'), hexc('f0e2bd') * (.9 + .16 * fbm(p * 13, 2)[:, None]))
    t = sheet(at, 26, 46, ink, (0, .9, 0)); t['n'] *= np.sign(t['n'][:, 1:2] + 1e-9); return join([t, tube([A(-.16, .085, -.205), A(.16, .085, -.205)], [.026, .026], 9, hexc('e3cf9f')), tube([A(-.16, .085, .205), A(.16, .085, .205)], [.026, .026], 9, hexc('e3cf9f')), sculpt(lambda p: ell(p - A(.05, .045, .125), (.036, .014, .036)), (0, .02, .08), (.1, .07, .17), .008, hexc('a5241c'), (0, .35, 0), .8)])


def smithhammer():
    f = Frame(A(-.32, .06, 0), A(.22, .10, 0)); return xf(join([sculpt(lambda p: rcone(p - A(0, 0, 0), .024, .019, .52), (-.04, -.04, -.04), (.04, .58, .04), .009, lambda p, n: hexc('a87642') * (.6 + .6 * fbm(p * A(40, 5, 40), 3)[:, None]), (0, .55, 0), .6, f), sculpt(lambda p: np.maximum(rbox(p - A(0, .52, 0), (.052, .055, .15), .018), np.abs(p[:, 2]) * .5 + np.abs(p[:, 0]) - .1), (-.07, .44, -.17), (.07, .6, .17), .010, lambda p, n: np.where((np.abs(p[:, 2]) > .132)[:, None], hexc('cfd6de'), hexc('6d747e')) * (.8 + .35 * fbm(p * 30, 2)[:, None]), (.9, .32, 0), .7, f)]), s=1.15)


def comb():
    """a piece of honeycomb on two dock leaves, running a little"""
    def cell(p): x, z = p[:, 0] / .052, p[:, 2] / .045; r = np.round(z); q = np.round(x - .5 * (r % 2)); dx, dz = np.abs(x - .5 * (r % 2) - q), np.abs(z - r); return np.maximum(dx, dx * .5 + dz * .866)
    edge = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .17 + .03 * np.sin(p[:, 2] * 21), np.abs(p[:, 2]) - .125 + .03 * np.sin(p[:, 0] * 19 + 1)), np.abs(p[:, 1] - .055) - .03); f = lambda p: np.maximum(edge(p), -np.maximum(cell(p) * .05 - .0195, .062 - p[:, 1])); g = [sculpt(f, (-.2, 0, -.17), (.2, .11, .17), .0075, lambda p, n: np.where((p[:, 1] > .076)[:, None], hexc('f7dc8a'), hexc('e2992a')) * (.85 + .3 * fbm(p * 22, 2)[:, None]), (0, .3, .1), .55)]
    for a, (x, z) in ((.4, (-.02, 0)), (2.6, (.02, .02))): d, e = A(np.sin(a), 0, np.cos(a)), A(np.cos(a), 0, -np.sin(a)); l = sheet(lambda u, v, d=d, e=e, x=x, z=z: A(x, .012, z) + np.outer((v - .35) * .6, d) + np.outer((u - .5) * .3 * np.sin(np.clip(v, .03, .98) * np.pi) ** .6, e) + np.outer(.02 * np.abs(u - .5) + .012 * np.sin(v * 9), UP_), 9, 16, lambda u, v, p: hexc('5f8f3f') * (.7 + .5 * np.abs(u - .5) * 2)[:, None], (0, .6, 0)); l['n'] *= np.sign(l['n'][:, 1:2] + 1e-9); g.append(l)
    return join(g)


def bogbean():
    """white fringed stars over three-fingered leaves, growing at the pond"""
    rg = np.random.default_rng(4); g = []; blade = lambda a, b, w, c: sheet(lambda u, v: A(*a) + np.outer(v, A(*b) - A(*a)) + np.outer((u - .5) * w * np.sin(np.clip(v, .04, .97) * np.pi) ** .7, norm(np.cross(A(*b) - A(*a), UP_) + 1e-6)) + np.outer(np.sin(v * np.pi) * .03, UP_), 5, 8, c, (0, .6, 0))
    for i in range(7):
        q = i / 7 * 6.283 + rg.normal() * .2; r = rg.uniform(.05, .13); t = A(np.sin(q) * r * 1.8, rg.uniform(.22, .32), np.cos(q) * r * 1.8); g.append(tube([A(np.sin(q) * .03, 0, np.cos(q) * .03), t], [.010, .008], 5, hexc('5d7d3a')))
        for j in range(3): w = q + (j - 1) * .9; b = blade(t, t + A(np.sin(w) * .16, .02, np.cos(w) * .16), .085, lambda u, v, p: hexc('4f8a3c') * (.75 + .5 * np.abs(u - .5) * 2)[:, None]); b['n'] *= np.sign(b['n'][:, 1:2] + 1e-9); g.append(b)
    for i in range(3):
        x, z, H = rg.normal() * .05, rg.normal() * .05, rg.uniform(.5, .66); g.append(tube([A(x * .4, 0, z * .4), A(x, H, z)], [.012, .008], 5, hexc('7a8a48')))
        for j in range(9):
            y = H - .02 - j * .026; a = j * 2.4; c = A(x + np.sin(a) * .045, y, z + np.cos(a) * .045); d = norm(A(np.sin(a), .5, np.cos(a))); e1 = norm(np.cross(d, UP_)); e2 = np.cross(d, e1)
            for k in range(5): w = k * 1.2566; o = np.cos(w) * e1 + np.sin(w) * e2; b = blade(c, c + o * .046 + d * .012, .034, hexc('fbf6f0') if j > 2 else hexc('f0b9c4')); g.append(b)
            g.append(sculpt(lambda p, c=c: ell(p - c, (.012, .012, .012)), c - .02, c + .02, .009, hexc('e2a13a'), (0, .7, 0), 1.))
    return join(g)


def bale():
    """a roll of woad-blue cloth, tied twice"""
    c = lambda v: hexc('35589c') * (.72 + .45 * fbm(v * A(6, 30, 30), 3)[:, None]); g = [sculpt(lambda p: np.maximum(np.hypot(p[:, 1] - .17, p[:, 2]) - .165 - .008 * np.sin(np.arctan2(p[:, 1] - .17, p[:, 2]) * 5 + p[:, 0] * 6), np.abs(p[:, 0]) - .42), (-.45, -.02, -.2), (.45, .38, .2), .017, lambda p, n: np.where((np.abs(p[:, 0]) > .405)[:, None], hexc('2b4780') * (.75 + .35 * np.sin(np.hypot(p[:, 1] - .17, p[:, 2]) * 210))[:, None], c(p)), (0, .95, 0), .5)]
    for x in (-.24, .24): g.append(sculpt(lambda p, x=x: np.hypot(np.maximum(np.abs(p[:, 0] - x) - .012, 0), np.hypot(p[:, 1] - .17, p[:, 2]) - .176) - .009, (x - .04, -.04, -.21), (x + .04, .38, .21), .011, hexc('c9b07a'), (0, .9, 0), .5))
    e = sheet(lambda u, v: np.stack([(u - .5) * .8, .10 - v * .09 + .012 * np.sin(u * 14), .165 + v * .2 + .01 * np.sin(u * 9)], 1), 26, 7, lambda u, v, p: c(p), (0, .95, 0)); e['n'] *= np.sign(e['n'][:, 1:2] + 1e-9); g.append(e); return join(g)


def lute():
    """pear-shaped, eight ribs, one string gone"""
    top = lambda p: np.hypot(p[:, 0] / (.17 * np.clip(1 - .55 * ss_(.05, .42, p[:, 2]), .1, 1)), np.where(p[:, 2] < 0, p[:, 2] / .17, p[:, 2] / .36)); w = lambda p: np.maximum(np.hypot(np.maximum(top(p), 1e-4), np.minimum(p[:, 1] - .15, 0) / .14) - 1, (p[:, 1] - .15) / .15) * .12; hole = lambda p: np.hypot(p[:, 0], p[:, 2] - .07) < .042
    g = [sculpt(w, (-.2, -.02, -.2), (.2, .18, .4), .013, lambda p, n: np.where((p[:, 1] > .143)[:, None], np.where(hole(p)[:, None], hexc('3a2412'), hexc('dcae68') * (.82 + .3 * fbm(p * A(50, 4, 4), 2)[:, None])), np.where((np.floor(np.arctan2(p[:, 0], .16 - p[:, 1]) * 4.2) % 2 == 0)[:, None], hexc('8a4a22'), hexc('b06a32'))), (0, .32, 0), .7), xf(block((.042, .03, .40), hexc('4a2c18'), r=.01, sub=2), (0, .148, .52)), xf(block((.055, .026, .15), hexc('4a2c18'), r=.01, sub=2), (0, .115, .75), 0, R=[[1, 0, 0], [0, .82, .57], [0, -.57, .82]]), xf(block((.11, .014, .018), hexc('3a2412'), r=.004, sub=1), (0, .158, -.09))]
    for i in range(5): x = (i - 2) * .0085; g.append(tube([A(x * 2, .166, -.09), A(x, .168, .70)], [.0018, .0018], 3, hexc('f2e6c8')))
    for i in range(6): g.append(tube([A(-.05 if i % 2 else .05, .10 - .025 * (i // 2), .74 + .03 * (i // 2)), A(-.02 if i % 2 else .02, .10 - .025 * (i // 2), .74 + .03 * (i // 2))], [.008, .008], 5, hexc('8a4a22')))
    return xf(join(g), (0, 0, -.2))


def hat():
    """straw, wide, a blue band, one bite out of the brim"""
    a_ = lambda p: np.arctan2(p[:, 0], p[:, 2]); r = lambda p: np.hypot(p[:, 0], p[:, 2]); bite = lambda p: np.hypot(p[:, 0] - .24, p[:, 2] - .1) - .055; brim = lambda p: np.maximum(np.maximum(np.abs(p[:, 1] - .035 - .02 * np.sin(a_(p) * 2 + .6) * r(p) / .26) - .008, r(p) - .265), -bite(p)); crown = lambda p: np.maximum(np.maximum(ell(p - A(0, .03, 0), (.125, .155, .14)), .03 - p[:, 1]), -ell(p - A(0, .2, 0), (.035, .035, .08))); f = lambda p: smin(brim(p), crown(p), .02); band = lambda p: (p[:, 1] > .045) & (p[:, 1] < .085) & (r(p) < .16); return sculpt(f, (-.29, -.02, -.29), (.29, .2, .29), .0115, lambda p, n: np.where(band(p)[:, None], hexc('3f63a8'), hexc('dcb964') * (.7 + .4 * (np.sin(r(p) * 210 + np.sin(a_(p) * 40) * .8) > 0) + .15 * fbm(p * 20, 2))[:, None]), (0, .95, 0), .6)


def tag():
    """a wooden tag on a loop of string, as big as two fingers, with a name burnt into it"""
    ink = lambda p: (np.abs(np.abs(p[:, 2]) - .030) < .006) & (np.abs(p[:, 0] + .02 + .02 * np.sin(p[:, 2] * 90)) < .075 + .02 * np.sin(p[:, 2] * 200)) & (np.sin(p[:, 0] * 260 + p[:, 2] * 90) > -.55)
    f = lambda p: np.maximum(np.maximum(np.maximum(np.abs(p[:, 0]) - .13, np.abs(p[:, 2]) - .068) , (np.abs(p[:, 0]) + np.abs(p[:, 2]) - .165) * .7), np.maximum(np.abs(p[:, 1] - .016) - .011, .016 - np.hypot(p[:, 0] - .100, p[:, 2])))
    g = [sculpt(f, (-.15, -.01, -.09), (.15, .04, .09), .0072, lambda p, n: np.where((ink(p) & (n[:, 1] > .5))[:, None], hexc('3a2412'), hexc('e6cf9c') * (.76 + .4 * fbm(p * A(9, 9, 60), 3))[:, None]), (0, .85, 0), .7)]
    t = np.linspace(0, 6.283, 26); g.append(tube([A(.10 + .10 * (1 - np.cos(a)) , .020 + .012 * np.sin(a * 2) ** 2, .075 * np.sin(a) * (1 + .25 * np.sin(a * 2))) for a in t], [.0062] * 26, 5, hexc('b8402f'))); return join(g)


def orient_(g):
    t = g['v'][g['f']]; w = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * g['n'][g['f']].mean(1)).sum(1) < 0; g['f'][w] = g['f'][w][:, ::-1]; return g


LOST = dict(waybill=waybill, hammer=smithhammer, comb=comb, bogbean=bogbean, bale=bale, lute=lute, hat=hat, tag=tag)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/world'; from concurrent.futures import ProcessPoolExecutor
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; G = dict(chest=coffer(), chest_lid=coffer_lid(), bundle=bundle(), bundle_tie=bundle_tie(), parcel=parcel(), parcel_tie=parcel_tie(), pouch=pouch(), pouch_tie=pouch_tie(), coins=coins(), stand=stand(), **{k: orient_(f()) for k, f in LOST.items()}, lamp=orient_(lamp()), brazier=orient_(brazier()), **yard(), **{k: orient_(g) for k, g in tricks().items()})
    with ProcessPoolExecutor(2) as ex: res = dict(ex.map(job, [(k, lighten(g, dict(bundle=.6, bundle_tie=.8, parcel=.7).get(k, 1)) if k in ('bundle', 'parcel') else g) for k, g in G.items()]))
    write(f'{out}/loot.bin', res); print(os.path.getsize(f'{out}/loot.bin') // 1024, 'KB', {k: len(g['f']) for k, g in res.items()})
