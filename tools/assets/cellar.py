"""The Undercroft: floor, walls, pillars, and what people kept down here. Pieces of three metres, laid out in src/sim/lands/vault.ts. Walls towards the player are knee high.   used by fields.py"""
from build import *
from town import sack
from wild import tilt
from crofts import OAK_, EAR

ASH = [hexc(h) for h in ('8f887c', '7d7870', '9b9284', '86806f', '938a80')]
WAX, FLAME = hexc('f0e2bf'), hexc('ffc25a')
def slab(size, seed, r=.03, k=1., sub=2, moss=.0, jit=1.): g = boulder(size, seed, r, moss, sub, ASH[seed % 5] * k); return g


def vfloor(kind):
    """flags of different sizes, worn hollow in the middle, straw and grain in the joints"""
    rg = np.random.default_rng(40 + kind); g = [xf(block((3.4, .1, 3.4), hexc('3a352f'), r=.004, jit=0, sub=1), (0, -.085 - .003 * kind, 0))]; cuts = [[(0, 0, 1, 2), (1, 0, 2, 1), (1, 1, 1, 1), (2, 1, 1, 1), (0, 2, 2, 1), (2, 2, 1, 1)], [(0, 0, 2, 1), (2, 0, 1, 2), (0, 1, 1, 1), (1, 1, 1, 2), (0, 2, 1, 1), (2, 2, 1, 1)], [(0, 0, 1, 1), (1, 0, 1, 1), (2, 0, 1, 1), (0, 1, 1, 1), (1, 1, 2, 2), (0, 2, 1, 1)]][kind]
    for i, (a, b, w, d) in enumerate(cuts):
        q = slab((w - .035, .12, d - .035), int(rg.integers(1e5)), .02, rg.uniform(.92, 1.12), 3); q['v'][:, 1] = np.minimum(q['v'][:, 1], .062) - .012 * np.exp(-((q['v'][:, 0] / w) ** 2 + (q['v'][:, 2] / d) ** 2) * 6); q['n'] = norm(q['n'] + A(0, .4, 0) * (q['n'][:, 1:2] > .4)); g.append(xf(q, (-1.5 + a + w / 2, -.055 + rg.uniform(-.006, .006), -1.5 + b + d / 2)))
    for i in range(7): x, z, a = rg.uniform(-1.3, 1.3), rg.uniform(-1.3, 1.3), rg.uniform(0, 3.1); d = A(np.cos(a), 0, np.sin(a)) * rg.uniform(.08, .2); g.append(tube([A(x, .016, z) - d, A(x, .02, z), A(x, .012, z) + d], [.006, .006, .003], 3, EAR * rg.uniform(.5, .8)))
    return join(g)


def course(g, rg, w, y0, y1, z, depth, big=.55, k=1., x0=None):
    """rows of cut stone, x from -w/2 to w/2"""
    y = y0
    while y < y1 - .06:
        h = min(rg.uniform(.75, 1.05) * big * .72, y1 - y); h = y1 - y if y1 - y - h < .14 else h; x = -w / 2 - rg.uniform(0, .3)
        while x < w / 2 - .02:
            l = rg.uniform(.8, 1.5) * big; a, b = max(x, -w / 2), min(x + l, w / 2); x += l
            if b - a > .06: q = slab((b - a - .014, h - .014, depth), int(rg.integers(1e6)), .028, k * (.86 + .18 * y / 3), 1); g.append(xf(q, ((a + b) / 2, y + h / 2, z + rg.normal() * .014)))
        y += h
H = 3.05
def vwall(kind):
    """three metres of it, looking towards +z, standing behind the edge. 0 plain, 1 with a niche and a bone box, 2 with a blind arch"""
    rg = np.random.default_rng(60 + kind); g = [xf(block((3, H - .05, .1), hexc('35302b'), r=.005, jit=0, sub=1), (0, H / 2, -.2))]
    if kind == 1:
        course(g, rg, 3, 0, 1.0, -.16, .34); G2 = []; course(G2, rg, 3, 1.0, 1.85, -.16, .34); g += [q for q in G2 if abs((q['v'][:, 0].min() + q['v'][:, 0].max()) / 2) > .62]; course(g, rg, 3, 1.85, H - .3, -.16, .34)
        g += [xf(slab((1.36, .12, .44), 3, .03, 1.1), (0, .98, -.13)), xf(slab((1.4, .22, .40), 4, .03, 1.12), (0, 1.9, -.12)), xf(block((1.15, .8, .04), hexc('191614'), r=.01, sub=1), (0, 1.42, -.32))]
        g += [xf(block((.62, .3, .2), hexc('6b5236'), r=.02, sub=2), (-.1, 1.2, -.16)), xf(block((.66, .06, .24), hexc('7d6040'), r=.02, sub=1), (-.1, 1.37, -.16))] + [xf(ball((0, 0, 0), .10, hexc('d8ccae'), 4, (0, .8, 0), 1.05), (.38, 1.12, -.15)), xf(block((.11, .07, .09), hexc('d2c5a6'), r=.02, sub=1), (.38, 1.06, -.08)), ball((.345, 1.13, -.062), .022, hexc('241d18'), 1), ball((.415, 1.13, -.062), .022, hexc('241d18'), 2)]
    elif kind == 2:
        course(g, rg, 3, 0, H - .3, -.23, .22, k=.86); R_ = 1.02
        for s in (-1, 1):
            for i in range(4): g.append(xf(slab((.36, .40, .42), 70 + i + s * 9, .03, 1.12), (s * (R_ + .14), .2 + i * .41, -.1)))
            g.append(xf(slab((.46, .14, .50), 90 + s, .03, 1.2), (s * (R_ + .14), 1.70, -.08)))
        for i in range(11): a = (i + .5) / 11 * np.pi; g.append(xf(slab((.30, R_ * 3.14 / 11 * .98 + .03, .40), 95 + i, .03, 1.12, 1), (np.cos(a) * (R_ + .13), 1.77 + np.sin(a) * (R_ + .02) * .86, -.1), R=np.stack([norm(A(np.cos(a), np.sin(a), 0)), norm(A(-np.sin(a), np.cos(a), 0)), A(0, 0, 1)], 1)))
    else: course(g, rg, 3, 0, H - .3, -.16, .34)
    x = -1.5; i = 0
    while x < 1.49: l = min(rg.uniform(.5, .8), 1.5 - x); g.append(xf(slab((l - .012, .3, .46), 120 + kind * 9 + i, .035, 1.08, 1), (x + l / 2, H - .16, -.15))); x += l; i += 1
    # soot and damp
    g = join(g); d = np.clip((fbm(g['v'] * A(1.6, .5, 1) + kind * 5, 3) - .52) * 4, 0, 1)[:, None] * .35; g['c'] = g['c'] * (1 - d) + hexc('4a4a3e') * d; g['v'][:, 2] -= .0; return g
def vlow():
    """what is left of the wall on the near side: knee high, broken off, so that you can see over it. Looks towards -z"""
    rg = np.random.default_rng(77); g = []; x = -1.5
    for row, (y0, h) in enumerate(((0, .30), (.30, .24))):
        x = -1.5 - row * .2
        while x < 1.49:
            l = rg.uniform(.45, .8); a, b = max(-1.5, x), min(1.5, x + l); x += l
            if b - a > .07 and not (row and rg.random() < .14): hh = h * rg.uniform(.86, 1.06); g.append(xf(slab((b - a - .014, hh, .42), int(rg.integers(1e6)), .035, .95 + .1 * row, 2), ((a + b) / 2, y0 + hh / 2, .16)))
    return join(g + [xf(block((3, .5, 1.2), hexc('0f0d0c'), r=.01, jit=0, sub=1), (0, .02, .96))])
def vpost(): rg = np.random.default_rng(5); g = []; [g.append(xf(slab((.5, .37, .5), int(rg.integers(1e6)), .04, 1.05 + .02 * i, 2), (0, .185 + i * .372, 0))) for i in range(7)]; return join(g + [xf(slab((.58, .3, .58), 9, .04, 1.12, 2), (0, 2.88, 0))])
def vpillar():
    """as thick as two people, eight-sided, a capital with ears of corn, and the beginning of the vault above it: broken off where you look in"""
    oct_ = lambda p, r: np.maximum(np.maximum(np.abs(p[:, 0]), np.abs(p[:, 2])), (np.abs(p[:, 0]) + np.abs(p[:, 2])) * .7071) - r; joint = lambda p: .012 * (np.abs(((p[:, 1] - .42) / .46) % 1 - .5) > .46); stone = lambda p, n: (ASH[2] * 1.06) * ((.64 + .5 * fbm(p * 5, 4))[:, None]) * np.where(joint(p) > 0, .6, 1.)[:, None] * (.82 + .25 * np.clip(p[:, 1] / 3, 0, 1))[:, None]
    shaft = lambda p: np.maximum(oct_(p, .40 - .012 * p[:, 1]) + joint(p), np.abs(p[:, 1] - 1.4) - 1.2); base = lambda p: np.minimum(np.maximum(oct_(p, .62), np.abs(p[:, 1] - .11) - .13), np.maximum(oct_(p, .52 - .2 * np.clip(p[:, 1] - .24, 0, 1)), np.abs(p[:, 1] - .3) - .10)); cap = lambda p: np.maximum(oct_(p, .38 + .30 * np.clip((p[:, 1] - 2.45) / .42, 0, 1) ** 1.5), np.abs(p[:, 1] - 2.68) - .24); top = lambda p: np.maximum(rbox(p - A(0, 3.0, 0), (.70, .11, .70), .03), -9)
    stump = lambda p: np.maximum(oct_(p, .50 - .10 * np.clip(p[:, 1] - 3.1, 0, 1)) + .014 * (np.abs(((p[:, 1] - 3.06) / .30) % 1 - .5) > .46), np.maximum(2.9 - p[:, 1], p[:, 1] - 3.22 - .5 * fbm(np.stack([np.floor(p[:, 0] * 3.2) * .7, np.floor(p[:, 2] * 3.2) * .7, p[:, 0] * 0], 1) + 4, 2)))
    g = [sculpt(lambda p: np.minimum.reduce([smin(shaft(p), cap(p), .05), base(p), top(p), stump(p)]) + .014 * (fbm(p * 6, 3) - .5), (-.95, -.02, -.95), (.95, 3.75, .95), .052, stone, (0, .92, 0), .8)]; rg = np.random.default_rng(3)
    for k in range(8):
        a = k * .7854; o = A(np.sin(a) * .44, 2.42, np.cos(a) * .44); e = A(np.sin(a) * .66, 2.80, np.cos(a) * .66); u = A(np.cos(a), 0, -np.sin(a)); g.append(tube([o, (o + e) / 2 - A(0, .03, 0), e], [.012, .012, .010], 4, ASH[2] * 1.2))
        for j in range(5):
            for q in (-1, 1): p = o + (e - o) * (.35 + j * .15); g.append(ball(p + u * q * .035 + A(np.sin(a), 0, np.cos(a)) * .02, .032, ASH[2] * 1.2, j, squash=1.4))
    return join(g)


def vstairs():
    """up to the churchyard, daylight at the top"""
    g = [xf(slab((3.0, .2 + i * .24, .44), 200 + i, .035, .95 + .05 * i, 3), (0, .1 + i * .12, -.6 + i * .42)) for i in range(8)]
    for s in (-1, 1): g += [xf(slab((.42, .8 + i * .30, .68), 220 + i + s * 5, .04, 1., 2), (s * 1.7, .4 + i * .15, -.55 + i * .66)) for i in range(5)]
    l = xf(block((2.5, .02, .7), hexc('ffe9b8'), (0, .9, .5), .004, 0, 1), (0, 2.02, 2.62)); return join(g + [l])
def cask(at, r, h, seed, col='7a5434', lid=True):
    x, y, z = at; c = hexc(col); st = 15; bulge = lambda v: r * (.80 + .20 * np.sin(v * 3.14) ** .8); g = [sheet(lambda u, v: np.stack([x + np.sin(u * 6.2832) * bulge(v), y + v * h, z + np.cos(u * 6.2832) * bulge(v)], 1), 46, 9, lambda u, v, p: c * (.5 + .55 * fbm(np.stack([np.floor(u * st) * 3.3 + seed, v * 3, u * 0], 1), 2) + .14 * (np.floor(u * st) % 3))[:, None] * np.where(np.abs((u * st) % 1 - .5) > .43, .45, 1)[:, None], (0, .75, 0), closed=True)]
    g += [ring((x, y + h * k, z), bulge(np.array(k)) + .012, .024, n=22, sides=5) for k in (.06, .28, .72, .94)] + [disc((x, y + h * .955, z), r * .82, lambda v: c * 1.15 * (.6 + .5 * fbm(v * A(16, 1, 3), 2)[:, None]))]; return g
def vcask(): return join(cask((0, 0, 0), .56, 1.18, 3) + [ball((.18, 1.15, .1), .05, hexc('caa878'), 2, squash=.6), rod((0, .3, .54), (0, .3, .70), .03, 6, hexc('b98a3c'), (.85, .35, 0)), rod((0, .3, .67), (0, .38, .67), .018, 5, hexc('b98a3c'), (.85, .35, 0))])
def vtomb():
    """somebody in stone with folded hands. Head towards -z"""
    rg = np.random.default_rng(9); g = [xf(slab((1.16, .16, 2.2), 300, .04, .95, 4), (0, .08, 0))]
    for i, z in enumerate((-.72, 0, .72)): g += [xf(slab((.94, .46, .70), 303 + i, .03, 1.05, 2), (0, .38, z))] + [xf(slab((.05, .3, .42), 310 + i, .02, .8, 1), (s * .475, .38, z)) for s in (-1, 1)]
    g.append(xf(slab((1.12, .13, 2.14), 320, .04, 1.16, 4), (0, .67, 0))); m = lambda p: np.maximum(smin(smin(ell(p - A(0, .80, -.72), (.115, .12, .14)), ell(p - A(0, .74, -.18), (.24, .13, .42)), .08), smin(seg(p, A(0, .75, .1), A(0, .74, .78), .20, .13), np.minimum(ell(p - A(.07, .82, .84), (.06, .13, .07)), ell(p - A(-.07, .82, .84), (.06, .13, .07))), .05), .1), .70 - p[:, 1]); hands = lambda p: np.minimum.reduce([seg(p, A(s * .2, .84, -.2), A(s * .03, .90, -.32), .05, .04) for s in (-1, 1)] + [seg(p, A(0, .90, -.32), A(0, .97, -.44), .045, .02)]); fold = lambda p: .012 * np.sin(p[:, 0] * 46) * (p[:, 2] > .05) * (p[:, 2] < .78)
    g += [sculpt(lambda p: smin(m(p), hands(p), .03) + fold(p), (-.3, .69, -.95), (.3, 1.02, .98), .024, lambda p, n: ASH[2] * 1.28 * (.66 + .5 * fbm(p * 9, 3)[:, None]), (0, .9, 0), .5), xf(slab((.44, .12, .3), 330, .05, 1.2, 2), (0, .76, -.78))]; return join(g)
def candle_(at, h, r=.035, lit=True):
    x, y, z = at; g = [tube([A(x, y, z), A(x, y + h * .5, z), A(x, y + h, z)], [r * 1.12, r, r * .92], 8, lambda v: WAX * (.8 + .25 * (v[:, 1:2] - y) / h), (0, .5, .10)), disc((x, y + h, z), r * .9, WAX * 1.05, mat=(0, .5, .3))]; g += [ball((x + np.sin(a) * r, y + h * k, z + np.cos(a) * r), r * .32, WAX, i, (0, .5, .05), 1.8) for i, (a, k) in enumerate(((.4, .75), (2.6, .5), (4.6, .85)))]
    if lit: f = sculpt(lambda p: ell(p - A(0, .035, 0), (.014, .042, .014)), (-.02, -.01, -.02), (.02, .085, .02), .009, lambda p, n: FLAME, (0, .5, 1.), .8); g += [xf(f, (x, y + h + .005, z))]
    return g
def vcandles():
    """an iron rack of candles, half of them burnt down"""
    g = [rod((0, 0, 0), (0, 1.15, 0), .028)] + [rod((0, .04, 0), (np.sin(a) * .34, 0, np.cos(a) * .34), .024) for a in (0, 2.09, 4.19)] + [ring((0, 1.12, 0), .34, .018, n=20), ring((0, 1.32, 0), .16, .015, n=14), rod((0, 1.15, 0), (0, 1.42, 0), .02)] + [rod((0, 1.0, 0), (np.sin(a) * .34, 1.12, np.cos(a) * .34), .014, 4) for a in np.arange(6) * 1.047]; rg = np.random.default_rng(2)
    for i in range(9): a = i / 9 * 6.283; q = A(np.sin(a) * .34, 1.12, np.cos(a) * .34); g += [disc(q + A(0, .02, 0), .06, IRON, mat=M_IRON, n=9)] + candle_(q + A(0, .02, 0), rg.uniform(.07, .24), .027)
    return join(g + candle_((0, 1.42, 0), .22, .034))
def books(g, rg, x0, x1, y, z, depth=.2):
    x = x0
    while x < x1 - .04:
        w = rg.uniform(.035, .085); h = rg.uniform(.19, .29); c = [hexc(k) for k in ('6b2f26', '2f4b6b', '4d5a34', '8a6a3a', '523a5c', '9b8a6a')][int(rg.integers(6))] * rg.uniform(.8, 1.15); lean = rg.normal() * .05
        q = beam((x + w / 2, y, z), (x + w / 2 + lean, y + h, z), w * .94, depth * rg.uniform(.8, 1), int(rg.integers(99)), c); g.append(q); g.append(beam((x + w / 2, y + h * .8, z + depth * .5), (x + w / 2 + .001, y + h * .86, z + depth * .5), w * .9, .012, 1, GOLD)); x += w + (.0 if rg.random() > .16 else rg.uniform(.05, .22))
def vshelf():
    """two metres of ledgers. Against the wall, looks towards +z"""
    rg = np.random.default_rng(21); g = [beam((s * 1.12, 0, 0), (s * 1.12, 2.15, 0), .1, .36, 400 + s, OAK_ * .8) for s in (-1, 0, 1)] + [xf(block((2.3, 2.1, .04), OAK_ * .45, r=.01, sub=1), (0, 1.05, -.17))]
    for i, y in enumerate((.12, .62, 1.12, 1.62, 2.12)): g.append(beam((-1.16, y, .0), (1.16, y, .0), .38, .055, 410 + i, OAK_ * .95, up=(0, 1, 0)))
    for y in (.15, .65, 1.15, 1.65): books(g, rg, -1.04, -.08, y, .02, .25) if rg.random() > .1 else 0; books(g, rg, .08, 1.04, y, .02, .25)
    for i in range(7): a = rg.uniform(-.9, .9); g.append(xf(tube([A(-.16, 0, 0), A(.16, 0, 0)], [.028, .028], 7, hexc('e9ddbd')), (a, 2.18 + .05 * (i % 2), .02), rg.uniform(-.5, .5)))
    return join(g)
def vgrain():
    """old corn, grey where it touches the floor. Things have been at it"""
    f = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - 1.42 * np.clip(1 - p[:, 1] / 1.0, 0, 1) ** .8 * (1 + .1 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 3)) - .06 * fbm(p * 5, 2), -p[:, 1] - .05) * .6; holes = [(.62, .42, .7), (-.7, .3, .75), (.1, .62, .55), (-.3, .2, 1.05), (.95, .14, .2)]; hole = lambda p: np.maximum.reduce([-(sphere(p - A(*h), .17)) for h in holes]); rg = np.random.default_rng(2)
    g = [sculpt(lambda p: np.maximum(f(p), hole(p) * .8), (-1.7, -.05, -1.7), (1.7, 1.05, 1.7), .062, lambda p, n: hexc('c69a4e') * (.45 + .7 * vnoise(p * 26)[:, None]) * (.55 + .5 * np.clip(p[:, 1] * 2.5, 0, 1))[:, None] * np.where(hole(p) > -.03, .5, 1.)[:, None], (0, .9, 0), .8)]
    return join(g + [ball((np.sin(a) * r, .03, np.cos(a) * r), rg.uniform(.02, .04), hexc('c69a4e') * rg.uniform(.6, 1.), i, squash=.6) for i, (a, r) in enumerate(zip(rg.uniform(0, 6.28, 90), rg.uniform(1.2, 2.0, 90)))])
def vrack():
    """hams, cheeses, strings of onions: for the Reeve's table"""
    g = [beam((s * 1.3, 0, 0), (s * 1.3, 2.2, 0), .12, .3, 430 + s, OAK_ * .8) for s in (-1, 1)] + [beam((-1.4, y, 0), (1.4, y, 0), .44, .06, 435 + i, OAK_, up=(0, 1, 0)) for i, y in enumerate((.5, 1.15))] + [beam((-1.4, 2.12, 0), (1.4, 2.12, 0), .1, .1, 440, OAK_ * .8)]; rg = np.random.default_rng(6)
    for y in (.53, 1.18):
        x = -1.05
        while x < 1.1: r = rg.uniform(.15, .21); h = rg.uniform(.10, .15); g += [drum((x, y, 0), r, r, h, hexc('d9ab4c') * rg.uniform(.8, 1.1), (0, .5, 0), 14, 2), disc((x, y + h, 0), r, hexc('e6c065'), mat=(0, .5, 0))]; x += r * 2 + rg.uniform(.05, .3)
    for i, x in enumerate((-1.0, -.55, -.05, .4, .9)):
        if i % 2: g += [rod((x, 2.1, .06), (x, 1.95, .06), .01, 4, hexc('b59a68'), (0, .9, 0))] + [ball((x + rg.normal() * .05, 1.9 - k * .09, .06 + rg.normal() * .04), .065, hexc('c98a3a') * rg.uniform(.85, 1.1), k, (0, .4, 0), .9) for k in range(6)]
        else: g += [rod((x, 2.1, .06), (x, 1.98, .06), .01, 4, hexc('b59a68'), (0, .9, 0)), sculpt(lambda p: smin(ell(p - A(0, -.17, 0), (.12, .19, .10)), seg(p, A(0, -.02, 0), A(0, .1, 0), .05, .028), .06), (-.16, -.4, -.14), (.16, .14, .14), .026, lambda p, n: hexc('8c3f2a') * (.6 + .6 * fbm(p * 9, 3)[:, None]) + hexc('e8d8b8') * (np.clip(p[:, 0] * 6, 0, 1) * .4)[:, None], (0, .5, 0), .5, Frame(A(x, 1.9, .06), A(x, 2.9, .06)))]
    return join(g)
def nest():
    """chewed straw in a ring, and what she has put in it: pale eggs with a light inside"""
    rg = np.random.default_rng(14); f = lambda p: np.hypot((np.hypot(p[:, 0], p[:, 2]) - .78 - .08 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 4 + 1)), p[:, 1] * 1.25 - .02) - .24 - .08 * fbm(p * 5, 3); g = [sculpt(f, (-1.3, -.03, -1.3), (1.3, .45, 1.3), .055, lambda p, n: hexc('9a7a44') * (.42 + .75 * fbm(p * A(16, 30, 16), 3)[:, None]), (0, .95, 0), .5), disc((0, .03, 0), .75, hexc('4a3a26'))]
    for i in range(170): a = rg.uniform(0, 6.28); r = .78 + rg.normal() * .2; y = .06 + rg.uniform(0, .26); t = a + 1.57 + rg.normal() * .5; d = A(np.sin(t), rg.normal() * .35, np.cos(t)) * rg.uniform(.1, .24); o = A(np.sin(a) * r, y, np.cos(a) * r); g.append(tube([o - d, o + d], [.011, .004], 3, hexc('d1ad66') * rg.uniform(.6, 1.05)))
    for i in range(11): a = i * 2.4; r = .5 * np.sqrt((i + .5) / 11); t = rg.uniform(.10, .15); g.append(xf(sculpt(lambda p: ell(p, (t, t * 1.35, t)), (-.18,) * 3, (.18,) * 3, .036, lambda p, n: hexc('f2dfae') * (.8 + .25 * np.clip(n[:, 1:2], -1, 1)) - A(0, .05, .12) * (np.clip(-p[:, 1:2] * 5, 0, 1)), lambda p, n: np.column_stack([p[:, 0] * 0, p[:, 0] * 0 + .35, .12 + .22 * np.clip(-p[:, 1] * 6 + .3, 0, 1)]), .7), (np.sin(a) * r, .14 + .02 * (i % 3), np.cos(a) * r), rg.uniform(0, 6)))
    return join(g)
def vdesk():
    """his desk: he brought it down himself so nobody would see him count"""
    g = [beam((-1.05, .78, z), (1.05, .78, z), .29, .07, 450 + i, hexc('7d4f2e') * (1 + .05 * i), up=(0, 1, 0)) for i, z in enumerate((-.29, 0, .29))] + [xf(block((.5, .74, .74), hexc('6d4428'), r=.03, sub=2), (s * .72, .38, 0)) for s in (-1, 1)] + [xf(block((.42, .2, .03), hexc('8a5a36'), r=.015, sub=1), (s * .72, y, -.385)) for s in (-1, 1) for y in (.2, .43, .64)] + [ball((s * .72, y, -.41), .022, GOLD, 1, M_GOLD) for s in (-1, 1) for y in (.2, .43, .64)] + [beam((-1.08, .72, .38), (1.08, .72, .38), .07, .03, 459, GOLD)]
    rg = np.random.default_rng(4); g += [xf(block((.3, .05, .22), hexc(c), r=.012, sub=1), (.68, .84 + i * .055, .08), rg.normal() * .25) for i, c in enumerate(('6b2f26', '2f4b6b', '8a6a3a', '4d5a34'))]
    for i in range(6): g.append(xf(block((.2, .004, .27), hexc('efe3c4') * rg.uniform(.9, 1.05), r=.002, jit=0, sub=1), (-.62 + rg.normal() * .12, .822 + i * .004, rg.normal() * .1), rg.uniform(-.6, .6)))
    for i in range(22): k = i % 5; g.append(drum((-.2 + (i // 5) * .085, .82 + k * .014, .25), .034, .034, .012, GOLD * (1 if i % 3 else 1.1), M_GOLD, 9, 2))
    g += candle_((.36, .82, -.2), .2, .034) + candle_((.46, .82, -.14), .12, .03) + [drum((.05, .82, -.24), .05, .04, .07, hexc('2f3a4a'), (0, .3, 0), 10, 2), tube([A(.05, .86, -.24), A(.10, 1.02, -.26), A(.17, 1.14, -.24)], [.004, .012, .002], 4, hexc('f4f0e4'))]; return join(g)
def vtorch():
    """an iron arm in the wall with a burning end. Origin where it leaves the wall"""
    g = [xf(block((.12, .3, .05), IRON, M_IRON, .01, .002, 1), (0, 0, 0)), rod((0, -.05, .02), (0, .02, .26), .022), rod((0, .02, .26), (0, .34, .32), .03, 7, OAK_, (0, .8, 0)), ring((0, .12, .28), .05, .014, (0, .95, .2)), ring((0, .3, .31), .055, .016, (0, .95, .2))]; rg = np.random.default_rng(3)
    for i in range(16): a = rg.uniform(0, 6.28); r = rg.uniform(0, .06); k = rg.random(); g.append(ball((np.sin(a) * r, .37 + rg.uniform(-.03, .08), .325 + np.cos(a) * r), rg.uniform(.03, .05), hexc('2a2321') * (1 - k) + hexc('ff7a28') * k, i, (0, .9, k)))
    return join(g)
def grille():
    """iron bars across the way to the nave, three metres wide. Origin on the floor in the middle: it goes up when the wheel turns"""
    g = [rod((x, .02, 0), (x, 2.75, 0), .034, 6) for x in np.linspace(-1.36, 1.36, 11)] + [tube([A(x, .1, 0), A(x, .02, 0), A(x, -.06, 0)], [.034, .03, .004], 6, IRON, M_IRON) for x in np.linspace(-1.36, 1.36, 11)] + [xf(block((2.86, .09, .06), IRON * .9, M_IRON, .01, .002, 3), (0, y, 0)) for y in (.42, 1.2, 1.98, 2.72)]
    return join(g + [ball((x, y, .035), .035, IRON * 1.3, 1, M_IRON, .8) for x in np.linspace(-1.36, 1.36, 11)[::2] for y in (.42, 1.2, 1.98)])
def grille_frame():
    """the stones it runs in, with the chain that goes to the wheel"""
    g = []; rg = np.random.default_rng(8)
    for s in (-1, 1): g += [xf(slab((.42, .44, .62), 500 + i + s * 9, .04, 1.1, 2), (s * 1.62, .22 + i * .445, 0)) for i in range(7)]
    g += [xf(slab((.86, .42, .64), 520 + i, .05, 1.15, 2), (-1.38 + i * .92, 3.3, 0)) for i in range(4)]; return join(g)
def wheel_():
    """on the wall: eight spokes, a chain round the hub. Turns about z"""
    g = [ring((0, 0, .16), .52, .045, (0, 0, 1), OAK_ * .9, (0, .75, 0), 26, 7), ring((0, 0, .16), .52, .05, (0, 0, 1), IRON, M_IRON, 26, 4)] + [rod((np.cos(a) * .08, np.sin(a) * .08, .16), (np.cos(a) * .72, np.sin(a) * .72, .16), .028, 6, OAK_ * 1.1, (0, .7, 0)) for a in np.arange(8) * .7854] + [ball((np.cos(a) * .72, np.sin(a) * .72, .16), .042, OAK_ * 1.2, 3, (0, .6, 0)) for a in np.arange(8) * .7854] + [tube([A(0, 0, -.12), A(0, 0, .24)], [.12, .11], 12, IRON, M_IRON), disc((0, 0, .24), .11, IRON * 1.2, (0, 0, 1), M_IRON, 12)] + [ring((0, 0, z), .13, .02, (0, .1, 1), IRON * 1.3, M_IRON, 14, 5) for z in (-.02, .03, .08)]; return join(g)
def ledger():
    """the Reeve's book, open, with a ribbon"""
    g = [xf(block((.62, .035, .42), hexc('6b2a22'), r=.01, sub=2), (0, .018, 0))]
    for s in (-1, 1):
        q = sheet(lambda u, v, s=s: np.stack([s * (.005 + u * .285), .045 + .05 * np.sin(np.clip(u * 1.15, 0, 1) * 3.0) * .9, (v - .5) * .385], 1), 10, 14, lambda u, v, p, s=s: np.where(((np.abs((v * 13) % 1 - .5) < .16) & (u > .12) & (u < .88 - .18 * (np.sin(np.floor(v * 13) * 7.7) > .2)) & (v > .08) & (v < .92))[:, None], hexc('6a5a44'), hexc('f3e8cc')) * (.92 + .1 * fbm(p * 12, 2)[:, None]), (0, .8, 0)); q['n'] = norm(q['n'] * np.sign(q['n'][:, 1:2])); g += [orient(q), xf(block((.285, .045, .385), hexc('e2d4b0'), r=.008, jit=0, sub=1), (s * .148, .05, 0))]
    g.append(sheet(lambda u, v: np.stack([(u - .5) * .02 + .02 * np.sin(v * 5), .096 - .085 * np.clip(v * 3 - 1.9, 0, 1), -.17 + v * .5], 1), 3, 12, ROYAL * 1.4, (0, .6, 0))); return join(g)


CELLAR = dict(vfloor0=lambda: vfloor(0), vfloor1=lambda: vfloor(1), vfloor2=lambda: vfloor(2), vwall0=lambda: vwall(0), vwall1=lambda: vwall(1), vwall2=lambda: vwall(2), vlow=vlow, vpost=vpost, vpillar=vpillar, vstairs=vstairs, vcask=vcask, vtomb=vtomb, vcandles=vcandles, vshelf=vshelf, vgrain=vgrain, vrack=vrack, nest=nest, vdesk=vdesk, vtorch=vtorch, grille=grille, grille_frame=grille_frame, wheel=wheel_, ledger=ledger)
