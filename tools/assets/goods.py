"""Pictures of what you gather, cook and work with: small still lifes put together from the parts of wild.py and lit like icons.py.

python goods.py [name …] [out=folder]     renders each one and puts the sheet together: assets/ui/goods.avif
The order is the order in src/ui/icons.ts: twenty-seven materials, twelve dishes, four tools, a paper and a straw doll. Keep a folder that has all of them.
"""
import os, sys
from wild import *
MATS = ['iron', 'copper', 'silver', 'star', 'peridot', 'sapphire', 'amethyst', 'amber', 'ash', 'oak', 'yew', 'thorn', 'sorrel', 'garlic', 'borage', 'saffron', 'gudgeon', 'perch', 'tench', 'eel', 'pike', 'miller', 'cep', 'trout', 'venison', 'boarhide', 'deerhide']
DISH = ['gudgeons', 'broth', 'perch_', 'crust', 'tench_', 'jelly', 'trout_', 'stew', 'smoked', 'roast', 'stuffed', 'supper']; TOOLS = ['pick', 'axe', 'sickle', 'rod']; NAMES = MATS + DISH + TOOLS + ['paper', 'doll']; CELL, COLS = 176, 8
WOODC = dict(ash=('b5ad98', 'f0dfb2'), oak=('6a5a44', 'cfa264'), yew=('8a4a34', 'e08a54'), thorn=('3c3238', 'c08a72')); GEMC = dict(peridot='4fb81c', sapphire='1746d8', amethyst='8420d0', amber='f07c00')
up = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
def tinted(g, c, k=1.): return {**g, 'c': g['c'] * hexc(c) * k}
def ry(g, a, t=(0, 0, 0), s=1.): return xf(g, t, a, s)
def lay(g, rz, t=(0, 0, 0)): return tilt(g, 0, rz, t)

def ore(k):
    """a broken piece of rock with what you came for in it, and two loose bits"""
    stain, a_, b_, mat, sides, long, _ = ORE[k]; rg = np.random.default_rng(7); rock = dict(silver='8a8d94', star='6e7084').get(k, '8f877a'); g = [ry(nodule(hexc(rock), .150, 12, (0, .85, 0), norm(A(.1, 1, .2)), 11), .3, (0, .10, 0))]
    P = [(-.055, .185, .075, .070), (.050, .200, .060, .062), (.100, .110, .105, .066), (-.020, .110, .140, .072), (-.115, .100, .090, .056), (.030, .040, .140, .050), (.0, .235, -.02, .055), (.135, .165, .02, .046), (-.130, .180, .0, .044)]
    for i, (x, y, z, r) in enumerate(P): o = A(x, y - .10, z); g.append(xf(nodule(hexc(a_ if i % 3 else b_) * 1.15, r, 30 + i, mat, norm(o + rg.normal(size=3) * .05), sides, long * (1.15 if k == 'silver' else 1)), (x, y, z)))
    for i, (x, z, r) in enumerate(((.205, .14, .058), (-.20, .16, .050))): g.append(xf(nodule(hexc(a_) * 1.1, r, 50 + i, mat, Y, sides), (x, r * .3 - .02, z)))
    return join(g), 24, 14
def gem(k):
    j = jewel(); c = GEMC[k]; j['c'] = np.repeat(np.array([.55, 1.20, .85, 1.55, .70, 1.05, 1.35, .62] * 40)[:len(j['v']) // 3], 3)[:, None] * hexc(c); j['m'] = np.tile(A(0, .05, .14), (len(j['v']), 1))
    one = lambda s, t, a, q: xf(tilt(j, .25, q, (0, 0, 0)), t, a, s); return join([one(1.55, (0, .07, 0), .25, -.10), one(.78, (.105, .015, .085), .9, .5), one(.62, (-.115, .005, .075), .1, -.6)]), 6, 22
def wood(k):
    bark, face = WOODC[k]; top = rings('ash')
    def one(r, L, seed):
        f = Frame(A(-L, 0, 0), A(L, 0, 0)); return sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - r - .010 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7 + seed) - .012 * (fbm(p * 14 + seed, 2) - .5), np.abs(p[:, 1] - L) - L), (-r * 1.3, -.02, -r * 1.3), (r * 1.3, 2 * L + .02, r * 1.3), .009, lambda p, n: np.where((np.abs(n[:, 1]) > .7)[:, None], hexc(face) * (.84 + .20 * np.sin(np.hypot(p[:, 0], p[:, 2]) * (330 if k != 'yew' else 260)))[:, None] * np.where((np.hypot(p[:, 0], p[:, 2]) > r * .86)[:, None], .62, 1.05), hexc(bark) * (.42 + 1.0 * fbm(p * A(26, 5, 26) + seed, 3))[:, None]), (0, .8, 0), .6, f)
    g = [ry(one(.075, .24, 1), 1.02, (.02, .0, -.07)), ry(one(.070, .24, 4), .98, (.17, .0, .02)), ry(one(.068, .23, 7), 1.05, (.095, .128, -.03))]
    if k == 'thorn':
        rg = np.random.default_rng(2)
        for i in range(17): t = rg.uniform(-.2, .2); w = rg.uniform(.2, 2.6); b = A(.095, .128, -.03) + A(np.cos(-1.05), 0, np.sin(-1.05) * -1) * 0 + xf(dict(v=A(t, np.sin(w) * .062, np.cos(w) * .062)[None], f=np.zeros((0, 3), int), n=A(0, 1, 0)[None], c=A(1, 1, 1)[None], m=A(0, 1, 0)[None], uv=np.zeros((1, 2))), (0, 0, 0), 1.05)['v'][0]; o = norm(b - A(.095, .128, -.03) + 1e-6); g.append(tube([b, b + o * .05 + A(0, .02, 0)], [.010, .001], 5, hexc('54404a')))
        for i in range(6): w = i * 1.3; g.append(bead(A(.02 + .05 * np.cos(w) - .10, .035 + .02 * (i % 2), .16 + .03 * np.sin(w)), .026, hexc('2f3a78'), (0, .4, 0)))
    if k == 'oak': g += [xf(bead((0, 0, 0), .034, hexc('a9803c'), (0, .4, 0), 1.35), (-.10, .0, .17)), xf(bead((0, .034, 0), .036, hexc('6a5030'), (0, .9, 0), .6), (-.10, .0, .17))]
    if k == 'yew': g += [bead((-.11 + .05 * i, -.02 + .012 * i, .16 + .015 * (i % 2)), .027, hexc('e0302a'), (0, .3, 0)) for i in range(3)]
    return join(g), 16, 24
def herb(k):
    """a bunch, tied"""
    g = dict(sorrel=sorrel, garlic=garlic, borage=borage, saffron=saffron)[k](**(dict(bunch=True) if k == 'sorrel' else {})); s = dict(sorrel=1., garlic=1.22, borage=1.05, saffron=1.9)[k]; v = g['v'] * s; pull = .30 + .70 * np.clip(v[:, 1] / .5, 0, 1) ** .8; g = {**g, 'v': v * np.stack([pull, np.ones(len(v)), pull], 1)}
    tie = [xf(sculpt(lambda p: torus(p, .062, .013), (-.08, -.02, -.08), (.08, .02, .08), .010, hexc('d8c08a'), (0, .8, 0), .6), (0, y, 0)) for y in (.055, .078)]; stem = [tube([A(np.sin(i * 2.4) * .034, .10, np.cos(i * 2.4) * .034), A(np.sin(i * 2.4) * .055, -.12 - .03 * (i % 3), np.cos(i * 2.4) * .055)], [.012, .011], 5, hexc('8fae5a' if k != 'sorrel' else 'a5564a')) for i in range(11)]
    return lay(join([g] + tie + stem), -.20), 10, 8
def catch(k):
    """held out sideways, nose up to the left"""
    g = fish(k); q = ry(g, -np.pi / 2 - .22); return lay(q, -.44), 0, 6

def haunch(col, mat=(0, .42, 0)):
    """a leg of venison lying on its side, tied with string, the bone to the right"""
    d = lambda p: smin(smin(ell(p - A(-.13, .0, 0), (.215, .150, .125)), ell(p - A(.06, -.012, 0), (.185, .088, .080)), .07), seg(p, A(.10, -.01, 0), A(.285, .012, 0), .036, .032), .06); g = [sculpt(d, (-.38, -.18, -.15), (.34, .18, .15), .011, col, mat, .6)]
    g += [tube([A(.25, .012, 0), A(.36, .022, 0), A(.415, .026, 0)], [.020, .017, .022], 9, hexc('f3e6c8'), (0, .4, 0)), bead((.425, .046, 0), .030, hexc('f3e6c8'), (0, .4, 0)), bead((.428, .010, 0), .028, hexc('f3e6c8'), (0, .4, 0))]
    for x, ry_, rz in ((-.22, .134, .112), (-.12, .154, .129), (-.02, .138, .114), (.07, .102, .090)): g.append(tube([A(x + .012 * np.sin(a * 2), np.cos(a) * ry_, np.sin(a) * rz) for a in np.linspace(0, 6.29, 25)], [.0065] * 25, 5, hexc('e8d3a0'), (0, .8, 0)))
    return join(g)
def raw(p, n): fat = np.clip((p[:, 1] - .03 - .05 * fbm(p * A(7, 7, 7), 2)) * 22, 0, 1)[:, None]; return (hexc('a8352a') * (.72 + .55 * fbm(p * A(9, 34, 34), 3))[:, None]) * (1 - fat) + hexc('f1dcb4') * (.86 + .2 * fbm(p * 20, 2))[:, None] * fat
def done_(p, n): return (hexc('b0642a') * (.55 + .9 * fbm(p * 13, 3))[:, None]) * (1 - .42 * (np.abs(np.sin((p[:, 0] + p[:, 1]) * 48)) > .95) - .42 * (np.abs(np.sin((p[:, 0] - p[:, 1]) * 48)) > .95))[:, None]
def hide(k):
    rg = np.random.default_rng(3)
    if k == 'boarhide':
        R, L = .135, .25; th = lambda p: np.arctan2(p[:, 1], p[:, 2]); q = lambda p: np.hypot(p[:, 1], p[:, 2]); coil = lambda p: np.abs(((q(p) - .030 * th(p) / 6.283 + .004) / .030) % 1 - .5); fur = lambda p: hexc('4a382c') * (.55 + .9 * fbm(p * A(8, 26, 26), 3))[:, None]
        g = [sculpt(lambda p: smax(q(p) - R - .004 * np.sin(th(p) * 5), np.abs(p[:, 0]) - L + .016 * (np.abs(p[:, 0]) > L - .03) * (coil(p) > .34), .02), (-L - .02, -R - .02, -R - .02), (L + .02, R + .02, R + .02), .0085, lambda p, n: np.where(((np.abs(n[:, 0]) > .6) & (np.abs(p[:, 0]) > L - .04))[:, None], np.where((coil(p) > .34)[:, None], hexc('57402e'), hexc('e2bd8c')), fur(p)), (0, .85, 0), .7)]
        for i in range(1500):
            a = rg.uniform(-.7, 3.4); x = rg.uniform(-L + .01, L - .01); back = np.exp(-((a - 1.75) / .30) ** 2); o = A(0, np.sin(a), np.cos(a)); s = A(rg.normal() * .25, 0, 0) + o * (.55 + .8 * back) + A(0, np.cos(a), -np.sin(a)) * .75; l = rg.uniform(.024, .040) + .045 * back; b = A(x, 0, 0) + o * (R - .004); c = hexc('8a6a4c' if rg.random() < .22 + .3 * back else '3c2d24') * rg.uniform(.7, 1.25); g.append(tube([b, b + s * l], [.0044, .0008], 3, c, (0, .7, 0)))
        for x in (-.13, .13): g.append(tube([A(x + .006 * np.sin(a * 3), np.sin(a) * (R + .012), np.cos(a) * (R + .012)) for a in np.linspace(0, 6.29, 30)], [.011] * 30, 6, hexc('c99a58'), (0, .8, 0))); g += [bead((x, R * .75, R * .82), .021, hexc('c99a58'), (0, .8, 0)), tube([A(x, R * .74, R * .86), A(x + .03, R * .4, R * 1.10), A(x + .02, R * .05, R * 1.12)], [.009, .008, .007], 5, hexc('c99a58'), (0, .8, 0))]
        return lay(ry(join(g), -.52), .16), 0, 20
    cap = lambda p, a, b, r0, r1: (lambda t: np.hypot(p[:, 0] - a[0] - (b[0] - a[0]) * t, p[:, 1] - a[1] - (b[1] - a[1]) * t) - r0 - (r1 - r0) * t)(np.clip(((p[:, 0] - a[0]) * (b[0] - a[0]) + (p[:, 1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1))
    def flat_(p):
        f = np.hypot(p[:, 0] / .19, p[:, 1] / .25) - 1; f = f * .19
        for s in (-1, 1): f = smin(f, cap(p, (s * .10, .15), (s * .275, .25), .075, .030), .05); f = smin(f, cap(p, (s * .11, -.16), (s * .265, -.29), .080, .030), .05)
        return smin(smin(f, cap(p, (0, .20), (0, .36), .085, .050), .05), cap(p, (0, -.22), (0, -.345), .045, .018), .04) + .010 * (fbm(p * A(16, 16, 0), 2) - .5)
    wave = lambda p: .030 * np.sin(p[:, 0] * 11 + 1) * np.sin(p[:, 1] * 8) + .55 * np.maximum(np.hypot(p[:, 0], p[:, 1] * .8) - .16, 0) ** 1.5; D = [(rg.uniform(-.15, .15), rg.uniform(-.22, .22)) for _ in range(60)]; D = [d for i, d in enumerate(D) if abs(d[0]) > .03 and all(np.hypot(d[0] - e[0], d[1] - e[1]) > .040 for e in D[:i])]
    def col(p, n):
        e = np.clip(-flat_(p) / .10, 0, 1)[:, None]; c = hexc('e4bd86') * (1 - e) + hexc('b0672f') * e; c = c * (1 - .38 * np.exp(-(p[:, 0] / .026) ** 2) * (np.abs(p[:, 1]) < .33))[:, None] * (.72 + .5 * fbm(p * A(60, 14, 0), 3))[:, None]; spot = np.min([np.hypot(p[:, 0] - x, (p[:, 1] - y) * .8) for x, y in D], 0); c = np.where((spot < .0125)[:, None], hexc('fbeccb'), c); return np.where((np.abs(n[:, 2]) < .5)[:, None], hexc('f0d6a8'), c)
    return lay(ry(sculpt(lambda p: np.maximum(flat_(p), np.abs(p[:, 2] - wave(p)) - .011) * .8, (-.34, -.38, -.05), (.34, .43, .20), .0085, col, (0, .8, 0), .7), .25), -.22), 0, 4

def plate(r=.30, c='d9dde4', mat=(.75, .30, 0), rim=None):
    d = lambda p: np.hypot(p[:, 0], p[:, 2]); f = lambda p: np.abs(p[:, 1] - .030 * up(r * .62, r, d(p)) ** 1.3 - .012) - .009; return sculpt(lambda p: np.maximum(f(p), d(p) - r), (-r - .02, -.02, -r - .02), (r + .02, .07, r + .02), .011, lambda p, n: np.where(((d(p) > r * .93) if rim else np.zeros(len(p), bool))[:, None], hexc(rim or c), hexc(c)) * (.86 + .24 * fbm(p * 9, 2))[:, None], mat, .5)
def pool(r, c, y=.022, wob=.12, seed=0, mat=(0, .22, 0)): return sculpt(lambda p: ell(p - A(0, y, 0), (r * 1., .016, r)) + wob * r * (fbm(p * 9 + seed, 2) - .5), (-r * 1.2, y - .03, -r * 1.2), (r * 1.2, y + .03, r * 1.2), .010, lambda p, n: hexc(c) * (.80 + .4 * fbm(p * 24, 2))[:, None], mat, .5)
def fried(g, k=.75, c='d08a34'): b = (.55 + .8 * fbm(g['v'] * 9, 3))[:, None]; return {**g, 'c': g['c'] * (1 - k) * 1.1 + hexc(c) * b * k, 'm': np.tile(A(0, .42, 0), (len(g['v']), 1))}
def flat(k, a, t, s=.52, c=None, how=.7): g = fish(k); g = fried(g, how, c) if c else g; return xf(tilt(g, 0, np.pi / 2 - .28, (0, 0, 0)), t, a, s)
def leafs(L, c='5f9a3c', w=.055, l=.12, y=.035, b=.02): return [blade(A(x, y, z), A(x + np.sin(a) * l, y + .02, z + np.cos(a) * l), w, vein_(c), b) for x, z, a in L]
def star5(x, y, z, r=.034, c='3f6ae0'): return [blade(A(x, y, z), A(x + np.sin(q * 1.2566) * r, y + .006, z + np.cos(q * 1.2566) * r), r * .62, vein_(c, .3), .004, 3, 4) for q in range(5)] + [bead((x, y + .006, z), r * .24, hexc('241c30'))]
def threads(P, y=.075): return [tube([A(x, y, z), A(x + np.sin(a) * .018, y + .010, z + np.cos(a) * .018), A(x + np.sin(a + .7) * .036, y + .004, z + np.cos(a + .7) * .036)], [.0030, .0034, .0026], 4, hexc('e8431c'), (0, .5, .2)) for x, z, a in P]
def dish(k):
    rg = np.random.default_rng(4); el = 47
    if k == 'gudgeons':
        d = lambda p: np.hypot(p[:, 0], p[:, 2]); iron = lambda p, n: hexc('4a4e56') * (.7 + .6 * fbm(p * 18, 3))[:, None]; g = [sculpt(lambda p: np.maximum(np.maximum(d(p) - .25 - .25 * p[:, 1], -np.maximum(d(p) - .232 - .25 * p[:, 1], .016 - p[:, 1])), np.maximum(-p[:, 1], p[:, 1] - .07)), (-.28, -.01, -.28), (.28, .08, .28), .011, iron, (.8, .45, 0), .5), tube([A(.20, .06, .10), A(.33, .09, .165), A(.44, .10, .22)], [.020, .017, .021], 8, hexc('6a4526'), (0, .6, 0))]
        g += [flat('gudgeon', .5 + .06 * i, (-.115 + .078 * i, .05 + .004 * i, .015 - .012 * i), .40, 'd99238') for i in range(4)] + leafs([(-.12, .15, 1.2), (.06, .17, -.4)], l=.10)
    elif k == 'broth':
        d = lambda p: np.hypot(p[:, 0], p[:, 2]); w = lambda p: .11 + .20 * np.sqrt(np.clip(p[:, 1] / .17, 0, 1)); g = [sculpt(lambda p: np.maximum(np.maximum(d(p) - w(p), -np.maximum(d(p) - w(p) + .022, .02 - p[:, 1])) * .7, np.maximum(-p[:, 1], p[:, 1] - .165)), (-.33, -.01, -.33), (.33, .18, .33), .012, lambda p, n: hexc('8a5a34') * (.6 + .7 * fbm(p * A(8, 34, 8), 3))[:, None], (0, .6, 0), .5), pool(.272, '7fae34', .130, .04)]
        g += leafs([(.02, .06, .6), (-.13, -.03, 2.2), (.10, -.10, 4.)], '4f9440', .05, .11, .148, .012); [g.extend([blade(A(x, .155, z), A(x + np.sin(q * 1.2566) * .032, .160, z + np.cos(q * 1.2566) * .032), .020, hexc('fdfbf2'), .003, 3, 3) for q in range(5)]) for x, z in ((-.05, .12), (.13, .05), (-.02, -.13))]; g += [bead((x, .146, z), .017, hexc('e8d9a0'), (0, .3, 0), .6) for x, z in ((.03, .16), (-.17, .05), (.19, -.04), (.02, -.03), (-.10, -.14))]
        g.append(lay(join([tube([A(0, 0, 0), A(0, .34, 0)], [.012, .016], 7, hexc('b98850'), (0, .5, 0))]), -.75, (.10, .12, -.10))); el = 34
    elif k == 'perch_': g = [plate(.31), pool(.215, '78a832', .030, .20, 2), flat('perch', 1.25, (0, .085, 0), .54, 'b07a30', .45)] + leafs([(-.20, .06, 2.2), (.17, .13, .9), (-.05, .19, .3)], l=.11, w=.065)
    elif k == 'crust': g = [plate(.30, 'c9b58c', (0, .55, 0), None), flat('perch', 1.25, (0, .085, -.01), .54, 'e0a440', .94)] + [bead((x, .11 + .05 * np.exp(-(z / .06) ** 2) - .02, z), rg.uniform(.008, .015), hexc('f0cf86') * rg.uniform(.7, 1.1), (0, .8, 0)) for x, z in zip(rg.uniform(-.15, .16, 46), rg.uniform(-.045, .05, 46))] + leafs([(-.15, .13, 1.9), (-.02, .15, 1.2), (.12, .12, .8)], '4f9440', .05, .16) + [bead((x, .045, z), .026, hexc('f6efdc'), (0, .4, 0), 1.1) for x, z in ((.18, .11), (.215, .06), (-.21, .02))]
    elif k == 'tench_': g = [plate(.32, 'e9e4d6', (0, .30, 0), '3f68c8'), pool(.20, 'e8dcae', .030, .22, 5), flat('tench', 1.2, (0, .095, 0), .56, 'c08a34', .35)]; [g.extend(star5(x, y, z, .038)) for x, y, z in ((-.10, .165, .01), (.03, .175, .0), (.15, .12, .03), (-.18, .05, .13), (.10, .05, .17), (-.03, .05, .19))]; g += leafs([(.20, .10, 1.5), (-.22, .02, 4.4)], '6f8f5c', .075, .10)
    elif k == 'jelly':
        d = lambda p: np.hypot(p[:, 0], p[:, 2]); th = lambda p: np.arctan2(p[:, 0], p[:, 2]); f = lambda p: np.maximum(d(p) - (.205 - .10 * up(.0, .20, p[:, 1]) ** 2.2) - .014 * np.cos(th(p) * 10) * (1 - up(.10, .2, p[:, 1])), np.maximum(-p[:, 1] + .02, p[:, 1] - .20)); g = [plate(.31), sculpt(lambda p: smax(f(p), p[:, 1] - .19, .05), (-.24, .0, -.24), (.24, .21, .24), .011, lambda p, n: hexc('b8b04a') * (.62 + .55 * up(.0, .2, p[:, 1]) + .25 * fbm(p * 7, 2))[:, None], (0, .06, .10), .6)]
        for i in range(7): a = i * .9 - 2.2; q = A(np.sin(a) * .185, .085 + .035 * (i % 2), np.cos(a) * .185); o = norm(A(np.sin(a), .25, np.cos(a))); F = Frame(q - o * .012, q + o * .010); g += [sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .036, np.abs(p[:, 1] - .011) - .011), (-.045, -.01, -.045), (.045, .035, .045), .007, lambda p, n: np.where((np.hypot(p[:, 0], p[:, 2]) > .027)[:, None], hexc('3f4632'), np.where((np.hypot(p[:, 0], p[:, 2]) < .007)[:, None], hexc('a89a78'), hexc('efe6c8'))), (0, .2, 0), .7, F)]
        [g.extend(star5(x, y, z, .034)) for x, y, z in ((0, .205, .0), (-.06, .197, .05), (.06, .197, .035))]; g += leafs([(-.24, .08, 2.6), (.22, .12, .8)], '6f8f5c', .06, .10); el = 26
    elif k == 'trout_':
        from lodge import cep; g = [plate(.33, 'e9e4d6', (0, .30, 0), '4f8a4a'), pool(.21, 'c98f3a', .030, .20, 6), flat('trout', 1.22, (0, .090, -.02), .60, 'c07a30', .34)] + leafs([(-.22, .05, 2.4), (.20, .10, .8), (.02, .20, 1.9)], l=.11, w=.06)
        for x, z, a, s in ((-.12, .15, .4, .62), (.10, .17, 2.1, .55), (-.02, .215, 3.4, .44)): g.append(xf(dict((q, v) for q, v in cep().items()), (x, .035, z), a, s))
    elif k == 'stew':
        d = lambda p: np.hypot(p[:, 0], p[:, 2]); w = lambda p: .20 + .10 * np.sin(np.clip(p[:, 1] / .19, 0, 1) * 2.4); g = [sculpt(lambda p: np.maximum(np.maximum(d(p) - w(p), -np.maximum(d(p) - w(p) + .026, .02 - p[:, 1])) * .8, np.maximum(-p[:, 1], p[:, 1] - .185)), (-.33, -.01, -.33), (.33, .20, .33), .012, lambda p, n: np.where((np.abs(p[:, 1] - .125) < .016)[:, None], hexc('e2c48a'), hexc('a24a2c')) * (.74 + .45 * fbm(p * 12, 3))[:, None], (0, .34, 0), .5), pool(.268, '8a4a22', .150, .06, 2, (0, .16, 0))]
        g += [xf(block((.075, .055, .065), hexc(c), (0, .35, 0), .018, .006, 2, i), (x, .160, z), a) for i, (x, z, a, c) in enumerate(((-.12, .06, .4, '6e3420'), (.05, .13, 1.2, '7a3c24'), (.14, -.02, .2, '6e3420'), (-.04, -.12, 2., '84452a'), (-.17, -.08, 1., '743a22'), (.10, -.15, .7, '6e3420')))]
        for x, z, a in ((-.02, .03, .3), (.17, .10, 1.9), (-.15, .16, 2.6), (.03, -.05, 4.)): g += [xf(sculpt(lambda p: np.maximum(np.minimum(np.hypot(p[:, 0] / 1.3, p[:, 2] - .012) - .034, np.maximum(np.abs(p[:, 0]) - .017, np.abs(p[:, 2] + .035) - .038)), np.abs(p[:, 1]) - .007), (-.06, -.012, -.08), (.06, .012, .06), .006, lambda p, n: np.where((p[:, 2] > .010)[:, None], hexc('b47a44'), hexc('f3e3bd')), (0, .4, 0), .7), (x, .176, z), a)]
        g += leafs([(-.08, .10, .9), (.11, .05, 2.4), (-.12, -.02, 3.6)], '4f9440', .045, .10, .172, .014); g += [bead((x, .160, z), .021, hexc('e2902c'), (0, .3, 0)) for x, z in ((.0, .19), (-.20, .02), (.20, .05), (.02, -.19))]; el = 40
    elif k == 'roast':
        g = [xf(block((.92, .045, .44), hexc('9a6a3c'), (0, .7, 0), .014, .003, 3), (.03, 0, 0)), xf(haunch(done_, (0, .30, 0)), (0, .145, 0))] + leafs([(-.36, .12, 1.3), (-.20, .16, .8), (.12, .15, 1.6), (.27, .12, 1.)], '6f8f5c', .07, .12, .035); [g.extend(star5(x, .045, z, .040)) for x, z in ((-.30, .16), (-.06, .18), (.20, .17), (.36, .14))]; el = 30
    elif k == 'smoked':
        g = [xf(block((.66, .040, .34), hexc('9a6a3c'), (0, .7, 0), .012, .003, 3), (0, 0, 0))]; e = fried(fish('eel'), .82, 'a8541c'); v = e['v'] * A(1.35, 1.5, 1); z = v[:, 2]; bits = np.floor((z + .52) / .172); keep = np.array([len(set(bits[t])) == 1 for t in e['f']]); v[:, 2] += (bits - 2.5) * .020; v[:, 0] += .012 * np.where(bits % 2 == 0, 1, -1); e = {**e, 'v': v, 'f': e['f'][keep]}; g.append(ry(xf(e, (0, 0, 0), 0, .60), np.pi / 2 + .12, (0, .058, .0)))
        for i in range(1, 6): zz = -.52 + i * .172 + (i - 3) * .020; a = np.pi / 2 + .12; p = A(np.sin(a) * zz * .60, .058, np.cos(a) * zz * .60); o = A(np.sin(a), 0, np.cos(a)); [g.append(sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .036, np.abs(p[:, 1]) - .004), (-.045, -.012, -.045), (.045, .012, .045), .007, hexc('f0d9b0'), (0, .4, 0), .7, Frame(p + o * sd * .006, p + o * (sd * .006 + .01)))) for sd in (-1, 1)]
        g += leafs([(-.25, .12, .9), (-.14, .14, 1.4)], '6f8f5c', .06, .11, .03); [g.extend(star5(x, .034, z)) for x, z in ((.16, .13), (.24, .11))]; el = 38
    elif k == 'stuffed':
        g = [plate(.38, 'd9dde4', (.75, .3, 0), 'e8b84a'), flat('pike', 1.36, (.01, .085, 0), .70, 'b8862e', .5)]; g += [bead((x, .118 + rg.uniform(0, .012), .012 + rg.uniform(-.022, .022)), rg.uniform(.013, .021), hexc(c), (0, .5, 0)) for x, c in zip(np.linspace(-.13, .13, 24), ['f0dfae', 'c8502f', '6f9a3e', 'e8c25a'] * 6)]; g += [xf(fruit(), (.315, .02, .085), .4, .62)] + threads([(x, .02 - .015 * (i % 3), i * 1.7) for i, x in enumerate(np.linspace(-.12, .14, 9))], .137) + leafs([(-.22, .14, 1.2), (-.06, .17, 1.7), (.10, .17, 1.2), (-.26, -.06, 4.)], '4f9440', .055, .14)
    else:
        g = [plate(.40, 'f0c860', (.85, .24, 0), 'fff0b0'), pool(.27, 'e8a83a', .030, .16, 3), flat('miller', 1.22, (0, .115, -.01), .66, 'd8902c', .4)]; g += threads([(x, z, i * 1.3) for i, (x, z) in enumerate(((-.12, .03), (-.04, .05), (.05, .02), (.12, .05), (.0, -.04)))], .205); [g.extend(star5(x, .055, z, .040)) for x, z in ((-.22, .19), (.22, .17), (.02, .27))]; sf = saffron(); g += [xf(sf, (-.10, .03, .235), 0, .38), xf(sf, (.13, .03, .235), 1, .36)]; g += [xf(fruit(), (x, .03, z), a, .55) for x, z, a in ((-.31, .06, 0), (.33, .03, 1.2))] + leafs([(-.26, .12, 1.2), (.25, .10, .4), (-.03, .22, 1.6)], '5f9a3c', .06, .12)
    return join(g), -18, el
def tool(k):
    if k == 'rod': g = [rod(.95), tube([A(0, .95, .10 * (.95 / 2.18) ** 2), A(-.03, .86, .13), A(-.02, .50, .16), A(0, .26, .10)], [.003] * 4, 4, hexc('f4f0e4')), xf(bob(), (0, .20, .10), 0, 1.5), xf(sculpt(lambda p: np.maximum(np.hypot(p[:, 1], p[:, 2]) - .062, np.abs(p[:, 0]) - .022), (-.03, -.07, -.07), (.03, .07, .07), .009, hexc('a87642'), (0, .5, 0), .6), (0, -.02, .055))]; g = join(g); g['v'] = g['v'] * A(1.7, .72, 1.7)
    else: g = dict(pick=pick, axe=axe, sickle=sickle)[k](); g['v'] = g['v'] * (A(1.35, .78, 1.0) if k != 'sickle' else A(1.4, 1, 1))
    g['v'] = g['v'] - (g['v'].max(0) + g['v'].min(0)) / 2; q = ry(g, np.pi / 2 - .35 if k != 'pick' else np.pi / 2 - .25); return lay(q, -.62 if k != 'pick' else -.55), 0, 6
def scene(k):
    if k in ORE: return ore(k)
    if k in GEMC: return gem(k)
    if k in WOODC: return wood(k)
    if k in ('sorrel', 'garlic', 'borage', 'saffron'): return herb(k)
    if k in FISH: return catch(k)
    if k == 'cep': from lodge import cep; return cep(), 24, 16
    if k == 'venison': return lay(ry(haunch(raw), .18), .34), 0, 8
    if k.endswith('hide'): return hide(k)
    if k in DISH: return dish(k)
    if k in TOOLS: return tool(k)
    return (paper(), 18, 58) if k == 'paper' else (dolly(), 20, 6)

def render(names, out):
    import bpy; from icons import turn
    for name in names:
        bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.film_transparent = True; g, az, el = scene(name); F = g['f'].astype(int); p = turn(turn(g['v'].astype(float), 0, -az, 0), el, 0, 0); n = turn(turn(g['n'].astype(float), 0, -az, 0), el, 0, 0); u = np.unique(F); lo, hi = p[u].min(0), p[u].max(0); span = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.05; q = (p - (lo + hi) / 2) / span
        t = q[F]; w = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * n[F].mean(1)).sum(1) < 0; F[w] = F[w][:, ::-1]; me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1).tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist()); o = bpy.data.objects.new('o', me); s.collection.objects.link(o)
        m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); L = nt.links.new; M = np.broadcast_to(g['m'], (len(p), 3))
        for nm, v in (('c', np.clip(g['c'], 0, 1.6) ** 2.2), ('m', M)):
            a = me.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[v, np.ones(len(p))].astype(np.float32).ravel()); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = nm
            if nm == 'c': L(a.outputs[0], b.inputs['Base Color']); L(a.outputs[0], b.inputs['Emission Color'])
            else: sp = nt.nodes.new('ShaderNodeSeparateColor'); L(a.outputs[0], sp.inputs[0]); L(sp.outputs[0], b.inputs['Metallic']); L(sp.outputs[1], b.inputs['Roughness']); L(sp.outputs[2], b.inputs['Emission Strength'])
        me.materials.append(m); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .76, 1, 1); bg.inputs[1].default_value = 1.0
        for e, col, rot in ((4.6, (1, .90, .74), (.75, -.55, -.35)), (2.2, (.45, .72, 1), (1.15, .9, 2.5))): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = .08; l.color = col; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; s.collection.objects.link(o)
        s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = -.12; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('c', cam); co.location = (0, -5, 0); co.rotation_euler = (np.pi / 2, 0, 0); s.collection.objects.link(co); s.camera = co; s.render.resolution_x = s.render.resolution_y = 480; s.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    from PIL import Image, ImageEnhance; from icons import finish; from multiprocessing import get_context
    A_ = sys.argv[1:]; out = next((a[4:] for a in A_ if a.startswith('out=')), '/tmp/goods'); want = [a for a in A_ if '=' not in a]; os.makedirs(out, exist_ok=True); todo = [n for n in NAMES if n in want] if want else NAMES
    if 'sheet' not in want:
        with get_context('spawn').Pool(3) as p: p.starmap(render, [(todo[i::3], out) for i in range(3)])
    W = Image.new('RGBA', (CELL * COLS, CELL * -(-len(NAMES) // COLS)))
    for i, n in enumerate(NAMES):
        f = f'{out}/{n}.png'
        if os.path.exists(f): im = Image.open(f).convert('RGBA'); a = im.getchannel('A'); im = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.24)).enhance(1.10).convert('RGBA'); im.putalpha(a); W.paste(finish(im), (i % COLS * CELL, i // COLS * CELL))
    W.save(f'{out}/sheet.png'); dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ui/goods.avif'); W.save(dest, quality=74, speed=4); print(len(NAMES), W.size, os.path.getsize(dest) // 1024, 'KB')
