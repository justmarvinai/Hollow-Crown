"""The wagon with the tithe and its wheels, a millstone on its edge, Ada's clock, and what is laid across the road at the toll; Hob's mule.   used by fields.py (mule and pole: wild.py)"""
import acre
from build import *
from crofts import OAK_, stone_
from wild import tilt, blade


def wagon(load=True):
    """without wheels, forwards = +z"""
    keep, acre.wheel = acre.wheel, lambda *a, **k: []
    try: g = acre.wain(True, load)
    finally: acre.wheel = keep
    return xf(lighten(g, .24 if load else .5), s=.8, ry=np.pi / 2)
def wagon_bare():
    """once you have taken the tithe back: a few sheaves are left"""
    rg = np.random.default_rng(3); g = [wagon(False)]
    for x, y, z, d in ((-.35, 1.10, -.7, (.2, .1, 1)), (.3, 1.12, 1.1, (1, .05, .4)), (.1, 1.10, .1, (-.5, .04, 1))): g += acre.sheaves(rg, (x, y, z), d, .92, 0)
    return join(g)
def wagon_wheel(): return xf(lighten(join(acre.wheel((0, 0, 0), 1.0, 3)), .8), ry=np.pi / 2)
def millwheel():
    """rolls about x"""
    g = stone_(.70, .28, 5); g['v'] = g['v'] - A(0, .14, 0); return join([xf(g, R=[[0, 1, 0], [1, 0, 0], [0, 0, 1]]), ring((0, 0, 0), .705, .03, (1, 0, 0), IRON * 1.1, M_IRON, 30, 5)])
def clock():
    """a mantel clock with a painted face, taken from a house in Sixpenny"""
    c = hexc('6d3f24'); g = [xf(block((.40, .06, .24), c, (0, .5, 0), .015, .002, 2), (0, .03, 0)), xf(block((.32, .38, .18), c * 1.15, (0, .5, 0), .02, .002, 3), (0, .25, 0)), xf(block((.38, .04, .23), c, (0, .5, 0), .012, .002, 2), (0, .455, 0))]
    g.append(sculpt(lambda p: np.maximum(np.maximum(np.hypot(p[:, 0], (p[:, 1] - .46) * 1.2) - .165, .46 - p[:, 1]), np.abs(p[:, 2]) - .09), (-.18, .45, -.1), (.18, .62, .1), .016, lambda p, n: c * 1.2 * (.75 + .4 * fbm(p * 20, 2)[:, None]), (0, .5, 0), .6)); g += [ball((0, .625, 0), .03, GOLD, 2, M_GOLD)] + [ball((s * .165, .495, .06), .02, GOLD, 2, M_GOLD) for s in (-1, 1)]
    def face(v): a, r = np.arctan2(v[:, 0], v[:, 1]), np.hypot(v[:, 0], v[:, 1]) / .115; h = (np.abs((a / 6.283 * 12 + .5) % 1 - .5) < .09) & (r > .72) & (r < .93); return np.where(h[:, None], hexc('2a2320'), hexc('f4ead2'))
    t = np.linspace(0, 6.2832, 73)[:-1]; P = [A(0, 0, 0)[None]] + [np.stack([np.sin(t) * r, np.cos(t) * r, t * 0], 1) for r in (.05, .083, .107, .115)]; v = np.concatenate(P); F = [[0, 1 + i, 1 + (i + 1) % 72] for i in range(72)] + [q for k in range(3) for i in range(72) for q in ([1 + k * 72 + i, 73 + k * 72 + i, 1 + k * 72 + (i + 1) % 72], [1 + k * 72 + (i + 1) % 72, 73 + k * 72 + i, 73 + k * 72 + (i + 1) % 72])]; g.append(orient(geo(v + A(0, .29, .096), np.array(F), np.tile(A(0, 0, 1.), (len(v), 1)), face(v), (0, .35, 0))))
    g += [ring((0, .29, .096), .12, .012, (0, 0, 1), GOLD, M_GOLD, 26, 6), beam((0, .28, .104), (.045, .345, .104), .012, .006, 1, hexc('1c1816')), beam((0, .28, .108), (-.02, .385, .108), .009, .006, 2, hexc('1c1816')), ball((0, .29, .108), .01, GOLD, 1, M_GOLD)] + [ball((x, .115, .095), .017, hexc(k), 3, (0, .5, 0), .9) for x, k in ((-.07, 'd8536e'), (-.02, 'f0c24a'), (.03, '5f86c8'), (.08, 'd8536e'))]; return join(g)


# ------------------------------------------------------------------ in wild.bin, because it is needed in the West Fields as well
def pole():
    """lies across the road. The hinge is at the origin, the pole goes along +x"""
    return join([tube([A(-.7 + i * .56, 0, 0), A(-.7 + (i + 1) * .56, 0, 0)], [.080 - .002 * i, .078 - .002 * i], 9, hexc('e9dfc8') if i % 2 else hexc('3c5fa8')) for i in range(10)] + [xf(boulder((.52, .44, .46), 5, .06, .4, 2), (-.78, -.05, 0)), rod((0, 0, -.2), (0, 0, .2), .035), ball((4.92, 0, 0), .085, GOLD, 1, M_GOLD)])
def pole_posts(): return join([beam((0, -.2, s * .17), (0, 1.32, s * .17), .17, .12, 3 + s, OAK_) for s in (-1, 1)] + [beam((4.7, -.2, s * .15), (4.7, 1.25, s * .15), .14, .1, 6 + s, OAK_) for s in (-1, 1)] + [xf(boulder((.6, .22, .7), 8, .06, .5, 2), (0, .04, 0)), xf(boulder((.5, .2, .6), 9, .06, .5, 2), (4.7, .04, 0)), rod((4.7, .98, -.2), (4.7, .98, .2), .03)])
HIDE = lambda p, n: hexc('7b6a5a') * (.62 + .55 * fbm(p * A(30, 18, 30), 3)[:, None]) + hexc('d9c9ae') * (np.clip(-n[:, 1] * 1.4 - .2, 0, 1) * .45)[:, None]
def mule():
    """without head, tail, legs and pack. Hooves would be at 0, forwards = +z"""
    f = lambda p: smin(smin(smin(ell(p - A(0, .93, -.02), (.265, .27, .56)), ell(p - A(0, .97, -.42), (.25, .255, .25)), .10), ell(p - A(0, .92, .40), (.22, .27, .22)), .10), seg(p, A(0, 1.0, .48), A(0, 1.30, .74), .165, .115), .10); L = [(s * .13, z) for s in (-1, 1) for z in (.40, -.44)]
    def leg(p):
        d = 9 + 0 * p[:, 0]
        for x, z in L: d = np.minimum(d, seg(p, A(x, .90, z), A(x, .80, z), .115, .098))
        return d
    mane = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .022, seg(p, A(0, 1.12, .44), A(0, 1.42, .70), .11, .09)), -9)
    def col(p, n): c = HIDE(p, n); m = (mane(p) < .012)[:, None]; low = np.clip((.42 - p[:, 1]) * 4, 0, .6)[:, None]; c = c * (1 - low) + hexc('3b2f28') * low; c = np.where(m, hexc('2f2622'), c); return np.where((p[:, 1] < .055)[:, None], hexc('2a2320'), c)
    return sculpt(lambda p: np.minimum(smin(f(p), leg(p), .05), mane(p)), (-.32, -.02, -.72), (.32, 1.6, .92), .029, col, (0, .85, 0), .6)
def limb_(hind):
    """the upper half of a leg. Origin where it turns, 0.38 down to the knee"""
    r = .118 if hind else .102; f = lambda p: smin(smin(seg(p, A(0, .02, 0), A(0, -.20, .01 if hind else 0), r, r * .72), seg(p, A(0, -.18, .01 if hind else 0), A(0, -.38, 0), r * .72, .052), .05), ell(p - A(0, -.38, 0), (.050, .055, .056)), .02)
    return sculpt(f, (-.15, -.46, -.16), (.15, .16, .16), .022, lambda p, n: HIDE(p + A(0, .86, 0), n) * (1 - np.clip((-.24 - p[:, 1]) * 2.4, 0, .3))[:, None] + hexc('d9c9ae') * (np.clip((p[:, 1] + .24) * 1.1, 0, .20))[:, None], (0, .85, 0), .55)
def mule_fore(): return limb_(False)
def mule_hind(): return limb_(True)
def mule_shin():
    """origin at the knee, the hoof stands 0.46 below it"""
    f = lambda p: smin(smin(seg(p, A(0, 0, 0), A(0, -.36, -.012), .050, .034), ell(p - A(0, -.375, 0), (.044, .045, .046)), .02), np.maximum(rcone(p - A(0, -.46, .018), .072, .046, .085), -(p[:, 1] + .46)), .012)
    def col(p, n): low = np.clip(.45 - p[:, 1] * 1.3, 0, .8)[:, None]; c = HIDE(p, n) * (1 - low) + hexc('3b2f28') * low; return np.where((p[:, 1] < -.385)[:, None], hexc('2a2320') * (.8 + .5 * fbm(p * A(40, 8, 40), 2)[:, None]), c)
    return sculpt(f, (-.1, -.48, -.1), (.1, .07, .12), .0165, col, (0, .7, 0), .55)
def mule_head():
    """origin at the top of the neck, nose towards +z and down a little"""
    f = lambda p: smin(smin(ell(p - A(0, .02, .08), (.105, .13, .155)), seg(p, A(0, .0, .16), A(0, -.13, .40), .092, .074), .06), seg(p, A(0, -.04, -.10), A(0, .0, .05), .115, .10), .05); ear = lambda p: np.minimum.reduce([ell(Frame(A(s * .055, .12, .02), A(s * .13, .40, -.02)).to(p) - A(0, .13, 0), (.042, .165, .022)) for s in (-1, 1)])
    def col(p, n): c = HIDE(p, n); w = np.clip((p[:, 2] - .30) * 9, 0, 1)[:, None]; c = c * (1 - w) + hexc('cbbba2') * w; tip = np.clip((p[:, 2] - .425) * 22, 0, 1)[:, None]; c = c * (1 - tip) + hexc('6f5d50') * tip; mouth = (np.abs(p[:, 1] + .165 + (p[:, 2] - .44) * .5) < .008) & (p[:, 2] > .36); c[mouth] = hexc('3a2c26'); e = ear(p) < .006; c[e & (n[:, 2] > .4)] = hexc('c9a58c'); c[e & (p[:, 1] > .36)] = hexc('2f2622'); return c
    g = [sculpt(lambda p: smin(f(p), ear(p), .015), (-.2, -.25, -.25), (.2, .5, .52), .018, col, (0, .85, 0), .5)] + [xf(bead_((0, 0, 0), .024, hexc('17100e'), (0, .12, 0)), (s * .088, .035, .17)) for s in (-1, 1)] + [ball((s * .046, -.108, .449), .013, hexc('2b1f1b'), 1) for s in (-1, 1)]
    return join(g + [ring((0, -.055, .26), .098, .011, (0, -.35, 1), hexc('7a3b26'), (0, .6, 0), 16, 5), tube([A(.1, -.05, .25), A(.12, .02, .12), A(.10, .10, -.02)], [.010] * 3, 5, hexc('7a3b26')), tube([A(-.1, -.05, .25), A(-.12, .02, .12), A(-.10, .10, -.02)], [.010] * 3, 5, hexc('7a3b26'))])
from wild import bead as bead_
def mule_tail(): return join([tube([A(0, 0, 0), A(0, -.10, -.08), A(0, -.34, -.09)], [.03, .026, .02], 6, hexc('6a5a4c')), sculpt(lambda p: ell(p - A(0, -.50, -.09), (.045, .21, .045)) + .012 * np.sin(p[:, 0] * 160), (-.07, -.75, -.17), (.07, -.25, 0), .02, lambda p, n: hexc('2f2622') * (.7 + .6 * fbm(p * A(60, 6, 60), 2)[:, None]), (0, .9, 0), .5)])
def mule_pack():
    """what it was carrying when it ran off: Hob's name is on it"""
    g = [sculpt(lambda p: np.maximum(np.abs(ell(p - A(0, .93, -.05), (.30, .305, .60))) - .018, np.maximum(np.abs(p[:, 2] + .05) - .30, .86 - p[:, 1])), (-.36, .8, -.4), (.36, 1.3, .3), .03, lambda p, n: np.where((np.abs(p[:, 2] + .05) > .25)[:, None], hexc('e2b24a'), hexc('3f6b7a')) * (.7 + .5 * fbm(p * 14, 2)[:, None]), (0, .95, 0), .5)]
    for s in (-1, 1): g += [xf(block((.24, .36, .5), hexc('a9834f'), r=.05, jit=.01, sub=4), (s * .40, .93, -.05)), beam((s * .53, .78, -.05), (s * .53, 1.09, -.05), .05, .02, 2, hexc('5a3a24')), beam((s * .27, 1.12, -.05), (s * .52, 1.10, -.05), .06, .03, 3, hexc('5a3a24'))]
    return join(g + [xf(tube([A(-.42, 0, 0), A(0, .01, 0), A(.42, 0, 0)], [.10, .11, .10], 9, hexc('c9b48a')), (0, 1.31, -.18)), pan_((.33, 1.18, .16))])
def pan_(at): x, y, z = at; return join([xf(disc((0, 0, 0), .1, hexc('8a4a2a'), (1, 0, 0), (.7, .35, 0)), (x + .25, y - .2, z)), ring((x + .25, y - .2, z), .1, .012, (1, 0, 0), hexc('b0623a'), (.8, .3, 0), 16, 5), rod((x + .25, y - .1, z), (x + .22, y + .08, z), .01)])


HAUL = dict(wagon=wagon, wagon_bare=wagon_bare, wagon_wheel=wagon_wheel, millwheel=millwheel, clock=clock)
def dough():
    """Lene's table: boards on two trestles, flour, a lump of dough, a bowl, and what is already out of the oven. She stands on the side of -z"""
    H = .86; g = [beam((-.72, H - .03, z), (.72, H - .03, z), .19, .055, 5 + i, hexc('b08a5a') * (.95 + .06 * (i % 2)), up=(0, 1, 0)) for i, z in enumerate((-.29, -.1, .09, .28))]; rg = np.random.default_rng(4)
    for x in (-.55, .55): g += [beam((x, 0, -.27), (x, H - .06, -.12), .07, .06, 20, OAK_), beam((x, 0, .27), (x, H - .06, .12), .07, .06, 21, OAK_), beam((x, .3, -.24), (x, .3, .24), .06, .045, 22, OAK_)]
    lump_ = sculpt(lambda p: ell(p - A(0, H + .06, -.06), (.17, .085, .125)) + .018 * (fbm(p * 11, 2) - .5), (-.22, H - .02, -.24), (.22, H + .17, .1), .017, lambda p, n: hexc('ead9b4') * (.92 + .16 * fbm(p * 12, 2))[:, None], (0, .7, 0), .5); g.append(lump_)
    g.append(sheet(lambda u, v: np.stack([(.42 + .05 * np.sin(u * 31)) * v * np.sin(u * 6.283), np.full(len(u), H + .004), -.05 + (.25 + .03 * np.sin(u * 23)) * v * np.cos(u * 6.283)], 1), 25, 4, hexc('f6efdd'), (0, .98, 0)))
    for i, (x, z, a) in enumerate(((.48, .16, .4), (.56, -.12, -.3), (.36, .24, 1.2))): g.append(xf(sculpt(lambda p: ell(p, (.135, .062, .078)) + .012 * np.clip(np.cos(p[:, 0] * 62), .55, 1), (-.16, -.07, -.1), (.16, .09, .1), .014, lambda p, n: hexc('c4853c') * (.7 + .5 * np.clip(n[:, 1], 0, 1) * fbm(p * 14 + i, 2) + .2 * (np.cos(p[:, 0] * 62) > .7))[:, None], (0, .55, 0), .5), (x, H + .055, z), a))
    g += [drum((-.5, H, .13), .09, .16, .11, hexc('8d5a3c'), (0, .5, 0), 16, 3), disc((-.5, H + .1, .13), .148, hexc('f4ecd8'), n=16), rod((-.62, H + .02, -.16), (-.28, H + .02, -.22), .026, 8, hexc('c39a63'), (0, .6, 0))]
    return join(g)

# ------------------------------------------------------------------ Hob's cart, on its way to Harrow Cross
PLANK_ = hexc('8f6f4a')
def flour_sack(L=.74, W=.23, H=.135, seed=0, tone=1.):
    """a full sack lying on its side, along z, its lowest point at 0"""
    q = lambda p: p - A(0, H, 0); lump = lambda p: .013 * (fbm(p * 4 + seed * 3.1, 2) - .5) * 2 + .007 * np.sin(p[:, 0] * 46 + p[:, 2] * 9 + seed)
    body = lambda p: (lambda a: (((np.abs(a[:, 0]) / W) ** 2.6 + (np.abs(a[:, 1]) / H) ** 2.4 + (np.abs(a[:, 2]) / (L * .46)) ** 3.2) ** (1 / 2.7) - 1) * H * .9)(q(p)); neck = lambda p: seg(q(p), A(0, -.01, L * .40), A(.01, .02, L * .60), .055, .085); flat = lambda p: -p[:, 1]
    col = lambda p, n: hexc('c9b486') * tone * (.60 + .42 * fbm(p * 7 + seed, 3)[:, None] + .10 * (np.sin(p[:, 0] * 190) * np.sin(p[:, 2] * 190))[:, None]) * np.where((np.abs(p[:, 2] - L * .43) < .013)[:, None], .45, 1.)
    return sculpt(lambda p: np.maximum(smin(body(p), neck(p), .05) + lump(p), flat(p)), (-W - .06, -.02, -L * .5 - .06), (W + .06, H * 2 + .06, L * .7), .026, col, (0, .93, 0), .4)
def haycart():
    """without wheels, forwards = +z. The board to sit on is at 1.10, the sacks to lie on at 1.06"""
    g = [beam((x, .80, -1.18), (x, .80, 1.12), .205, .05, 40 + i, PLANK_ * (.86 + .07 * ((i * 3) % 4)), up=(0, 1, 0)) for i, x in enumerate((-.43, -.215, 0, .215, .43))]
    for s in (-1, 1):
        for y, o in ((.97, .565), (1.17, .60)): g.append(beam((s * o, y, -1.20), (s * o, y + .02, 1.16), .15, .036, 50 + s + int(y * 9), PLANK_ * (1.02 if y > 1 else .84), up=(0, 1, 0)))
        for z in (-1.1, -.1, .98): g.append(beam((s * .53, .70, z), (s * .635, 1.31, z), .07, .055, 60 + s + int(z * 7), OAK_, up=(0, 0, 1)))
        g += [beam((s * .40, .70, .2), (s * .41, .70, 3.15), .075, .07, 70 + s, OAK_ * 1.1, up=(0, 1, 0)), ring((s * .41, .70, 2.98), .052, .010, (0, 0, 1)), beam((s * .34, .73, -1.16), (s * .34, .73, 1.1), .08, .08, 73 + s, OAK_), rod((s * .64, 1.02, -1.1), (s * .30, .74, -1.22), .010)]
    g += [beam((-.74, .56, -.1), (.74, .56, -.1), .10, .10, 80, OAK_ * .9), beam((-.36, .63, -.1), (.36, .63, -.1), .12, .12, 81, OAK_), beam((-.66, 1.075, 1.05), (.66, 1.075, 1.05), .30, .05, 82, PLANK_ * 1.1, up=(0, 1, 0)), beam((-.60, .92, 1.17), (.60, .92, 1.17), .24, .035, 83, PLANK_ * .9, up=(0, 1, 0)), beam((-.52, .60, 1.46), (.52, .60, 1.46), .13, .04, 84, PLANK_, up=(0, 1, 0))] + [beam((s * .38, .72, 1.1), (s * .38, .60, 1.46), .05, .05, 86 + s, OAK_) for s in (-1, 1)]
    k = 0
    for z in (-.80, -.08, .62):
        for x in (-.265, .265): k += 1; g.append(xf(flour_sack(.76, .245, .125, k, .92 + .05 * (k % 3)), (x, .825, z), (.06 if k % 2 else np.pi - .05)))
    g += [xf(flour_sack(.70, .22, .13, 11, 1.02), (.02, 1.055, .70), np.pi / 2 + .08), xf(flour_sack(.6, .19, .11, 12, .95), (.30, 1.05, -.98), 1.2)]
    g += [tube([A(-.60, 1.30, -1.05), A(-.58, 1.33, 0), A(-.60, 1.31, .9)], [.085, .095, .08], 9, hexc('5d7a86')), ring((-.59, 1.325, -.5), .10, .012, (0, 0, 1), hexc('7a4a2c'), (0, .8, 0)), ring((-.59, 1.325, .45), .10, .012, (0, 0, 1), hexc('7a4a2c'), (0, .8, 0))]
    g += [drum((.0, .34, -.98), .10, .115, .22, hexc('7d6244'), (0, .8, 0), 12, 3), rod((-.09, .56, -.98), (-.10, .72, -.98), .008), rod((.09, .56, -.98), (.10, .72, -.98), .008)]
    return join(g)
def haywheel():
    """rolls about x"""
    R = .56; g = [sculpt(lambda p: np.maximum(np.abs(np.hypot(p[:, 1], p[:, 2]) - R + .035) - .045, np.abs(p[:, 0]) - .036), (-.05, -.62, -.62), (.05, .62, .62), .021, lambda p, n: hexc('8a6a48') * (.62 + .5 * fbm(p * 13, 3)[:, None]), (0, .85, 0), .5), ring((0, 0, 0), R + .008, .013, (1, 0, 0), IRON * 1.1, M_IRON, 34, 5), rod((-.11, 0, 0), (.12, 0, 0), .085, 10, hexc('6e5238'), (0, .7, 0)), ring((.09, 0, 0), .088, .012, (1, 0, 0), IRON, M_IRON, 14, 5), ring((-.08, 0, 0), .088, .012, (1, 0, 0), IRON, M_IRON, 14, 5)]
    for k in range(10): a = k / 10 * 6.2832 + .1; e = A(0, np.cos(a), np.sin(a)); g.append(beam(e * .07, e * (R - .05), .05, .038, 90 + k, hexc('a07a50') * (.9 + .06 * (k % 3)), up=(1, 0, 0)))
    return join(g)
def oldhat():
    """Dunstan's: brown felt, thirty summers old, a red cloth round it. Origin where it sits on the head"""
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); a_ = lambda p: np.arctan2(p[:, 0], p[:, 2]); r = lambda p: np.hypot(p[:, 0], p[:, 2] * .95); droop = lambda p: .035 * ss(.12, .29, r(p)) * (1.2 + np.sin(a_(p) * 2 + 1.1)) - .012 * np.sin(a_(p) * 5)
    brim = lambda p: np.maximum(np.abs(p[:, 1] - .012 + droop(p)) - .0075, r(p) - .268 - .008 * np.sin(a_(p) * 3)); crown = lambda p: np.maximum(np.maximum(ell(p - A(0, .02, 0), (.120, .175, .138)), .0 - p[:, 1]), -ell(p - A(.01, .215, .01), (.050, .054, .105))); hollow = lambda p: -np.maximum(ell(p - A(0, -.01, 0), (.108, .150, .126)), p[:, 1] - .30)
    g = [sculpt(lambda p: np.maximum(smin(brim(p), crown(p), .014), hollow(p)), (-.30, -.10, -.30), (.30, .22, .30), .0135, lambda p, n: hexc('7a5c40') * (.62 + .55 * fbm(p * 9, 3)[:, None]) * np.where((r(p) > .255)[:, None], .7, 1.), (0, .95, 0), .4)]
    t = np.linspace(0, 6.55, 26); g.append(tube([A(np.sin(q) * .124, .040 + .004 * np.sin(q * 3), np.cos(q) * .140) for q in t], [.019] * 26, 6, hexc('a8402f'), (0, .9, 0))); g.append(xf(sheet(lambda u, v: np.stack([.02 + .10 * v + .01 * np.sin(v * 7), .035 - .05 * v + (u - .5) * .045 * (1 + v), -.145 - .05 * v + .012 * np.sin(v * 9)], 1), 3, 7, hexc('a8402f'), (0, .9, 0)))); return join(g)
ROADSIDE = dict(mule_fore=mule_fore, mule_hind=mule_hind, mule_shin=mule_shin, haycart=haycart, haywheel=haywheel, oldhat=oldhat, dough=dough, pole=pole, pole_posts=pole_posts, mule=mule, mule_head=mule_head, mule_tail=mule_tail, mule_pack=mule_pack)
