"""Harrow Cross: houses, stalls, everything that stands in the square, and the room inside The Spare Horse.

python town.py [names …]     builds these (or everything) and writes ../../assets/world/town.bin. Finished models are
kept in $TOWN_CACHE (default /tmp/town), so changing one takes seconds. Then: python pack.py ../../assets/world/town.bin
"""
import sys, time, pickle
from build import *

PL = dict(cream='efe2c4', white='f1ead9', ochre='e3c07c', rose='dfae93', sage='cfd3ae', sky='c9d6d6')


def shell(W, D, h1, h2, over, seed, low='stone', plaster='cream', side=.0):
    """the four walls of both floors. Upstairs juts out by `over` to the front"""
    lo = [Side((-W, D), (W, D), seed), Side((W, D), (W, -D), seed + 1), Side((W, -D), (-W, -D), seed + 2), Side((-W, -D), (-W, D), seed + 3)]; w, d = W + side, D + over; up = [Side((-w, d), (w, d), seed + 4), Side((w, d), (w, -D), seed + 5), Side((w, -D), (-w, -D), seed + 6), Side((-w, -D), (-w, d), seed + 7)]
    return lo, up


def jetty_(W, z0, z1, y, seed, n):
    """the heavy beam under an upper floor that juts out, on the ends of the joists"""
    g = [beam((-W, y - .02, z1 - .02), (W, y - .02, z1 - .02), .22, .2, seed), xf(block((W * 2, .05, z1 - z0 + .1), DARK * .5, r=.01, sub=2), (0, y - .06, (z0 + z1) / 2))]
    for i in range(n): x = -W + .2 + i * (2 * W - .4) / (n - 1); g.append(beam((x, y - .16, z0 - .1), (x, y - .16, z1 + .1), .16, .16, seed + i, DARK * .9, up=(0, 1, 0)))
    for x in (-W + .16, 0, W - .16): g.append(beam((x, y - .85, z0 + .02), (x, y - .12, z1 - .1), .13, .13, seed + 50, DARK, up=(1, 0, 0)))
    return join(g)


def saddle(X, zf, zb, ye, top, pal=CLAY, kind='pan', seed=0, w=.27, h=.23, cut=None, zr=0., yb=None):
    """two slopes with a ridge along x at z = zr. zf and zb: eaves in front and behind"""
    yb = ye if yb is None else yb; g = []
    for o, u, v, c, k in (((-X, ye, zf), (1, 0, 0), (0, top - ye, zr - zf), cut, 0), ((X, yb, zb), (-1, 0, 0), (0, top - yb, zr - zb), None, 1)):
        S = np.linalg.norm(A(*v)); g.append(tiles(o, u, v, 2 * X, S, pal, seed + k, w, h, kind, c)); o, u, v = A(*o), A(*u) * 2 * X, A(*v); n = norm(np.cross(u, v)); n = n * np.sign(n[1])
        if c is None: q = np.array([[o, o + u, o + u + v, o + v]]); g += [quads(q - n * .02, n[None], pal[3][None] * .62), quads(q - n * .06, -n[None], DARK[None] * .7)]
    g.append(ridge((-X - .02, top + .02, zr), (X + .02, top + .02, zr), .14, pal, seed)); return join(g)


def verges(X, zf, zb, ye, top, seed=0, zr=0., yb=None):
    yb = ye if yb is None else yb; return join([barge((s * (X - .02), y - .1, z), (s * (X - .02), top - .07, zr), seed + s + i, .26, DARK * 1.1) for s in (-1, 1) for i, (y, z) in enumerate(((ye, zf), (yb, zb)))] + [ball((s * X, top + .16, zr), .12, DARK, s) for s in (-1, 1)])


def bay(x, W, z0, z1, y0, y1, top, seed, pal=CLAY, kind='pan', col='cream', win=(1.1, 1.15, 'green', 'red'), brace='//', back=None):
    """a gabled piece with its ridge running to the front. z1 = its face"""
    c = hexc(PL[col]); F, R, L = Side((x - W, z1), (x + W, z1), seed), Side((x + W, z1), (x + W, z0), seed + 1), Side((x - W, z0), (x - W, z1), seed + 2); m = (y0 + y1) / 2
    if win: F.hole(W, y0 + .8, win[0], win[1])
    for S in (F, R, L): S.plaster(y0, y1, c)
    F.frame(y0, y1, [.09, W - (win[0] / 2 + .55 if win else .6), W + (win[0] / 2 + .55 if win else .6), 2 * W - .09], brace[0] + ' ' + brace[1]); 
    for S in (R, L): S.frame(y0, y1, [.09, S.L - .1], ' ')
    if win: F.window(W, y0 + .82, *win[:3], box=win[3])
    G = Side((x - W, z1), (x + W, z1), seed + 4); gable_(G, y1, top - .12, col=c); g = F.g + R.g + L.g + G.g; e = .34; sl = (top - y1) / W; zb = z0 if back is None else back; Ln = z1 + .3 - zb
    for s in (-1, 1):
        o = (x - (W + e), y1 - e * sl, zb) if s < 0 else (x + W + e, y1 - e * sl, z1 + .3); u = (0, 0, 1) if s < 0 else (0, 0, -1); v = A(-s * (W + e), top - y1 + e * sl, 0); g.append(tiles(o, u, v, Ln, np.linalg.norm(v), pal, seed + 9 + s, .27, .23, kind)); n = norm(A(s * (top - y1), W, 0)); q = A(*o); u = A(*u) * Ln; Q = np.array([[q, q + u, q + u + v, q + v]]); g += [quads(Q - n * .02, n[None], pal[3][None] * .62), quads(Q - n * .06, -n[None], DARK[None] * .7), barge((x + s * (W + e), y1 - e * sl - .1, z1 + .28), (x, top - .07, z1 + .28), seed + s, .24, DARK * 1.1, (0, 0, 1))]
    g += [ridge((x, top + .02, zb), (x, top + .02, z1 + .32), .13, pal, seed), beam((x, top - .5, z1 + .3), (x, top + .42, z1 + .3), .1, .1, seed)]; return join(g)


# ------------------------------------------------------------------ the houses that matter
def inn():
    W, D, h1, h2, top, ov = 6.9, 3.3, 2.75, 5.45, 8.7, .5; lo, up = shell(W, D, h1, h2, ov, 11); F, R, B, L = lo; g = []; lf = []; U = F.L / 2; door = U + 2.2
    F.hole(door, 0, 1.75, 2.45)
    for u in (1.7, 4.3, 11.9): F.hole(u, .85, 1.35, 1.2)
    F.rubble(0, h1, big=.44); [S.rubble(0, h1, big=.52) for S in (R, L)]; B.plaster(0, h1); F.quoins(0, h1); F.door(door, 1.25, 2.2, '4f6f4c')
    for u in (1.7, 4.3, 11.9): F.window(u, .92, 1.1, 1.05, 'green', 'red' if u < 5 else 'white', warm=.25, stone_=True)
    F_, R_, B_, L_ = up; [S.plaster(h1, h2, hexc(PL['cream'])) for S in up]; F_.hole(9, 0, 0, 0); us = [.1, 1.05, 2.4, 3.6, 5.1, 6.3, 6.95, 11.3, 12.6, 13.7]; F_.frame(h1, h2, us, '/-X-X- -\\', .44)
    for u in (1.72, 4.35, 12.0): F_.window(u, h1 + 1.0, .82, 1.0, 'green', 'rose', warm=.1)
    for S in (R_, L_): S.frame(h1, h2, [.1, 1.5, 3.5, 5.4, S.L - .1], '/X X', .44); S.window(2.5, h1 + 1.0, .8, .95, 'green', None); G = Side((S.a[0], S.a[2]), (S.b[0], S.b[2]), S.seed + 9)
    # the gables sit over the ridge at z = .25
    for s, S in ((1, R_), (-1, L_)): G = Side((s * W, D + ov) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D + ov), 60 + s); gable_(G, h2, top - .12); G.window(G.L / 2, h2 + .75, .6, .75, None); g += G.g
    g += F.g + R.g + B.g + L.g + F_.g + R_.g + B_.g + L_.g; g.append(jetty_(W, D, D + ov, h1, 5, 17))
    zr = ov / 2; cut = lambda x, y: (np.abs(x - (W + .5) - 2.2) < 2.45 - y * .74) & (y < 3.0); g += [saddle(W + .5, D + ov + .5, -D - .5, h2 - .42, top, CLAY, 'pan', 3, cut=None, zr=zr), verges(W + .5, D + ov + .5, -D - .5, h2 - .42, top, 3, zr)]
    # over the door: a gabled room on two posts, and the porch under it
    g.append(bay(2.2, 2.05, D, D + 1.55, h1 + .02, h2 + .1, h2 + 2.35, 21, win=(1.5, 1.15, 'green', 'red'), back=.6)); 
    for s in (-1, 1): x = 2.2 + s * 1.9; g += [xf(boulder((.46, .5, .46), 30 + s, .05, .5, 2), (x, .22, D + 1.4)), beam((x, .42, D + 1.4), (x, h1, D + 1.4), .22, .22, 31 + s), beam((x, h1 - .95, D + 1.4), (x - s * .75, h1 - .08, D + 1.4), .14, .14, 33 + s), beam((x, h1 - .14, D), (x, h1 - .14, D + 1.55), .2, .2, 35 + s, DARK, (0, 1, 0))]
    g.append(beam((.2, h1 - .06, D + 1.52), (4.2, h1 - .06, D + 1.52), .26, .22, 37)); g.append(chimney(-4.6, -1.2, 5.6, top + 1.3, .95, .85, 4)); g.append(chimney(5.2, -1.6, 5.6, top + .9, .8, .75, 8))
    # two dormers in the long part of the roof
    for i, x in enumerate((-4.4, -1.6)): g.append(bay(x, .72, .9, 2.75, 6.1, 7.15, 7.95, 41 + i * 7, win=(.72, .75, None, None), brace='  ', back=.3))
    for u, y, k in ((.55, 4.6, 330), (3.05, 3.4, 220), (9.9 + .75, 2.6, 0)):
        if k: a, b = climber(F, u, y, 1.5, int(u * 9), k); g.append(a); lf.append(b)
    # a lantern by the door
    g += [rod((3.65, 2.2, D + .05), (3.65, 2.32, D + .42), .018), lantern((3.65, 1.86, D + .42))]; return settle(join(g), W, top, .13, .006, 1), leaves(lf)


def lantern(at, s=1.):
    x, y, z = at; g = [quads(np.array([[(x + s * a, y + s * b, z + s * c) for a, b, c in q] for q in ([(-.08, 0, .08), (.08, 0, .08), (.1, .26, .1), (-.1, .26, .1)], [(.08, 0, -.08), (-.08, 0, -.08), (-.1, .26, -.1), (.1, .26, -.1)], [(.08, 0, .08), (.08, 0, -.08), (.1, .26, -.1), (.1, .26, .1)], [(-.08, 0, -.08), (-.08, 0, .08), (-.1, .26, .1), (-.1, .26, -.1)])]), np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]], float), np.tile(hexc('ffd07a'), (4, 1)), (0, .4, .9))]
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): g.append(rod((x + a * .085 * s, y - .01, z + b * .085 * s), (x + a * .105 * s, y + .27 * s, z + b * .105 * s), .012 * s, 4))
    v = np.array([[-.15, .27, .15], [.15, .27, .15], [.15, .27, -.15], [-.15, .27, -.15], [0, .42, 0]]) * s + A(x, y, z); f = np.array([[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]); V = v[f].reshape(-1, 3); n = np.repeat(norm(np.cross(v[f][:, 1] - v[f][:, 0], v[f][:, 2] - v[f][:, 0])), 3, 0); g += [orient(geo(V, np.arange(12).reshape(-1, 3), n * np.sign(n[:, 1:2]), IRON, M_IRON)), xf(block((.2, .03, .2), IRON, M_IRON, .01, .0, 1), (x, y - .01, z), s=s), ring((x, y + .45 * s, z), .035 * s, .01 * s, (1, 0, 0))]; return join(g)


def smithy():
    """open to the front: a stone back, a forge with its hood, a shingle roof on posts"""
    X, zb, zf = 4.3, -3.4, 1.5; g = []; B = Side((-X, zb + .2), (X, zb + .2), 71); B.rubble(0, 2.9, big=.5); L, R = Side((-X + .1, zf - 1.2), (-X + .1, zb), 72), Side((X - .1, zb), (X - .1, zf - 1.2), 73)
    for S in (L, R): S.rubble(0, 2.2, big=.5); S.beam((0, 2.25), (S.L, 2.25), .2, .3, -.05)
    for a, b in (((-X, zb), (-X, zf - 1.2)), ((X, zf - 1.2), (X, zb))): S = Side(a, b, 74); S.rubble(0, 2.2, big=.5); g += S.g
    g += B.g + L.g + R.g; ye, top = 3.15, 5.3
    for x in (-X + .15, -1.45, 1.45, X - .15): g += [xf(boulder((.42, .36, .42), int(80 + x), .05, .4, 2), (x, .14, zf)), beam((x, .3, zf), (x, ye, zf), .24, .24, 81 + x)]; g += [beam((x, ye - .8, zf), (x + q * .7, ye - .08, zf), .13, .13, 83 + x) for q in ((1,) if x < -4 else (-1,) if x > 4 else (-1, 1))]
    g += [beam((-X - .2, ye, zf), (X + .2, ye, zf), .26, .24, 90), beam((-X - .1, ye - .15, zb + .1), (X + .1, ye - .15, zb + .1), .22, .22, 91)]
    for x in (-X, 0, X): g.append(beam((x, ye + .02, zf), (x, ye + .02, zb), .2, .2, 92 + x, DARK, (0, 1, 0)))
    zr = (zf + zb) / 2; g += [saddle(X + .55, zf + .75, zb - .5, ye - .28, top, SHINGLE, 'shake', 6, .3, .3, zr=zr), verges(X + .55, zf + .75, zb - .5, ye - .28, top, 7, zr)]
    for s in (-1, 1):
        G = Side((s * (X + .1), zf) if s > 0 else (s * (X + .1), zb), (s * (X + .1), zb) if s > 0 else (s * (X + .1), zf), 95 + s)
        for i in range(12): u = (i + .5) * G.L / 12; h = (1 - abs(u - G.L / 2) / (G.L / 2)) * (top - ye); G.beam((u, ye - .1), (u, ye + h - .02), G.L / 12 * .96, .05, 0, WOOD * (.8 + .07 * (i % 4)))
        g += G.g
    # the forge: a hearth at hip height, coals, a hood into the chimney, the bellows
    H = Side((-1.5, zb + 1.75), (1.5, zb + 1.75), 101); H.rubble(0, .86, big=.38, moss=0); g += H.g; g += [xf(boulder((3.2, .16, 1.7), 7, .05, 0, 4), (0, .92, zb + 1.0)), xf(boulder((3.3, .24, .3), 8, .05, 0, 2), (0, 1.02, zb + 1.72)), xf(boulder((.3, .3, 1.6), 9, .05, 0, 2), (-1.5, 1.04, zb + .95)), xf(boulder((.3, .3, 1.6), 10, .05, 0, 2), (1.5, 1.04, zb + .95))]; rg = np.random.default_rng(8)
    for i in range(150): x, z = rg.normal() * .5, zb + 1.0 + rg.normal() * .24; h = max(0, 1 - (x / .95) ** 2 - ((z - zb - 1) / .5) ** 2); k = rg.random() * (.35 + .8 * h); g.append(ball((x, 1.02 + .16 * h, z), rg.uniform(.05, .09), hexc('2a2321') * (1 - min(k, 1)) + hexc('ff7a28') * min(k, 1), i, (0, .9, min(1, k * 1.1))))
    for q in (-1, 1): g.append(quads(np.array([[(q * 1.45, 2.05, zb + 1.8), (q * 1.45, 2.05, zb + .2), (q * .5, 3.6, zb + .2), (q * .5, 3.6, zb + 1.0)]]), np.array([[q * .85, .5, 0]]), hexc('7f7362')[None]))
    S = Side((-1.45, zb + 1.8), (1.45, zb + 1.8), 103); rows = 6
    for r in range(rows):
        t0, t1 = r / rows, (r + 1) / rows; w = 1.45 - .95 * (t0 + t1) / 2; n = 5 - r // 2
        for i in range(n): x = (-1 + (2 * i + 1) / n) * w; g.append(xf(boulder((2 * w / n * .97, 1.6 / rows * 1.03, .24), 110 + r * 7 + i, .04, 0, 1), (x, 2.05 + 1.55 * (t0 + t1) / 2, zb + 1.8 - .8 * (t0 + t1) / 2 - .06), R=[[1, 0, 0], [0, .89, -.45], [0, .45, .89]]))
    g += [beam((-1.6, 2.0, zb + 1.8), (1.6, 2.0, zb + 1.8), .2, .22, 119), chimney(0, zb + .62, 3.2, top + 1.35, 1.0, .9, 12, 1)]
    bl = sculpt(lambda p: rbox(p, (.34, .06 + .17 * np.clip((p[:, 2] + .55) / 1.1, 0, 1) if False else .16, .55), .06) + .012 * np.sin(p[:, 1] * 95), (-.4, -.24, -.62), (.4, .24, .62), .03, lambda p, n: np.where((np.abs(p[:, 1]) > .13)[:, None], WOOD, hexc('7b4a2c')) * (.7 + .5 * fbm(p * 8, 3)[:, None]), (0, .8, 0), .5); g += [xf(bl, (-2.3, 1.05, zb + 1.1), 1.35), beam((-2.3, 0, zb + 1.0), (-2.3, .9, zb + 1.0), .14, .14, 120), rod((-1.75, 1.05, zb + 1.05), (-1.3, 1.06, zb + 1.02), .035)]
    # tools on the wall, horseshoes on the beam, a barrel to quench in
    for i in range(7): x = 1.9 + i * .3; g += [rod((x, 1.3 + .1 * (i % 3), zb + .42), (x, 2.0, zb + .42), .018, 5, WOOD if i % 2 else IRON, (0, .7, 0)), xf(block((.18 if i % 2 else .1, .1, .08), IRON, M_IRON, .02, .004, 1), (x, 1.3 + .1 * (i % 3), zb + .42))]
    g.append(beam((1.7, 2.05, zb + .36), (4.0, 2.05, zb + .36), .1, .06, 121))
    for i in range(6):
        x = -3.4 + i * 1.36; t = np.linspace(-2.45, 2.45, 9); g.append(tube([A(x + np.sin(k) * .11, ye - .02 - np.cos(k) * -.12, zf + .16) for k in t], [.02] * 9, 5, hexc('6b6f77'), M_IRON))
    g += [tub((3.1, 0, .4), .36, .66, 'water', 5)]; return settle(join(g), X, top, .09, .004, 3)


def tub(at, r=.4, h=.6, fill='water', seed=0, col='8a6238'):
    x, y, z = at; c = hexc(col); st = 14; g = [sheet(lambda u, v: np.stack([x + np.sin(u * 6.2832) * r * (.88 + .12 * v), y + v * h, z + np.cos(u * 6.2832) * r * (.88 + .12 * v)], 1), 43, 4, lambda u, v, p: c * (.55 + .5 * fbm(np.stack([np.floor(u * st) * 3.3 + seed, v * 3, u * 0], 1), 2) + .12 * (np.floor(u * st) % 3))[:, None] * np.where(np.abs((u * st) % 1 - .5) > .42, .5, 1)[:, None], closed=True)]
    g += [ring((x, y + h * k, z), r * (.88 + .12 * k) + .012, .022, n=22, sides=5) for k in (.2, .78)]; g.append(ring((x, y + h, z), r * .985, .028, col=c * .9, mat=(0, .8, 0), n=22)); w = hexc({'water': '3d6f7f', 'red': '9c2f2b', 'blue': '2c4c8c', 'gold': 'd19a2c', 'dark': '241a14'}.get(fill, fill)); g.append(disc((x, y + h * .86, z), r * .97, lambda v: w * (.85 + .4 * fbm(v * 7, 2)[:, None]), mat=(0, .15 if fill != 'dark' else .8, 0))); return join(g)


def hall():
    """the counting house: dressed stone, tall windows, slate, and the Crown's sign over the door"""
    W, D, h1, h2, top = 4.5, 3.1, 3.1, 5.9, 9.2; lo, up = shell(W, D, h1, h2, .28, 131); F, R, B, L = lo; g = []; lf = []; U = F.L / 2; base = hexc('cdbf9f'); F.hole(U, 0, 1.9, 2.75)
    for u in (1.5, 7.5): F.hole(u, .75, 1.35, 1.75)
    F.rubble(0, h1, big=.52, moss=.25, base=base); [S.rubble(0, h1, big=.6, moss=.25, base=base) for S in (R, L)]; B.plaster(0, h1); F.quoins(0, h1); F.door(U, 1.35, 2.5, '35557f')
    for u in (1.5, 7.5): F.window(u, .82, 1.1, 1.6, 'blue', None, warm=.15, stone_=True)
    F_, R_, B_, L_ = up; [S.plaster(h1, h2, hexc(PL['white'])) for S in up]; F_.frame(h1, h2, [.1, .95, 2.4, 3.6, 5.4, 6.6, 8.05, 8.9], 'X   \u0020 X', .42)
    for u in (1.68, 4.5, 7.32): F_.window(u, h1 + .85, .9 if u != 4.5 else 1.25, 1.3, 'blue' if u != 4.5 else None, None)
    for S in (R_, L_): S.frame(h1, h2, [.1, 1.6, 3.4, 5.0, S.L - .1], '/X X', .42); S.window(2.5, h1 + .85, .8, 1.2, 'blue', None)
    for s in (1, -1): G = Side((s * W, D + .28) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D + .28), 140 + s); gable_(G, h2, top - .12, col=hexc(PL['white'])); g += G.g
    for S in lo + up: g += S.g
    g.append(jetty_(W, D, D + .28, h1, 9, 12)); g += [saddle(W + .4, D + .75, -D - .45, h2 - .42, top, SLATES, 'flat', 13, .3, .24, zr=.14), verges(W + .4, D + .75, -D - .45, h2 - .42, top, 14, .14), chimney(3.2, -1.0, 6.4, top + .8, .75, .7, 15, 2, base)]
    # a bell in a little turret on the ridge
    for x, z in ((-.42, -.3), (.42, -.3), (.42, .58), (-.42, .58)): g.append(beam((x, top - .7, z), (x, top + 1.05, z), .13, .13, 150 + x))
    g += [xf(block((1.05, .7, 1.05), DARK * .9, r=.02, sub=2), (0, top - .35, .14)), xf(block((1.1, .12, 1.1), DARK, r=.02, sub=2), (0, top + 1.06, .14)), sheet(lambda u, v: np.stack([np.sin(u * 6.2832) * np.interp(v, [0, .3, .75, 1], [.06, .16, .22, .3]), top + .85 - v * .5, .14 + np.cos(u * 6.2832) * np.interp(v, [0, .3, .75, 1], [.06, .16, .22, .3])], 1), 19, 8, hexc('b98a3c'), (.85, .35, 0), closed=True)]
    for a in range(4):
        q = a * np.pi / 2; d, e = A(np.sin(q), 0, np.cos(q)), A(np.cos(q), 0, -np.sin(q)); c = A(0, 0, .14); o = c + d * .78 - e * .78 + UP * (top + 1.05); vv = c + UP * (top + 2.55) - (c + d * .78 + UP * (top + 1.05)); tl = tiles(o, e, vv, 1.56, np.linalg.norm(vv), SLATES, 160 + a, .24, .2, 'flat', cut=lambda x, y: np.abs(x - .78) > .80 * (1 - y / 1.7) + .05); g.append(tl)
    g += [rod((0, top + 2.4, .14), (0, top + 3.1, .14), .03, 6, GOLD, M_GOLD, .015), ball((0, top + 2.62, .14), .1, GOLD, 1, M_GOLD)]
    # the sign: a painted shield with the crown
    sh = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .46, p[:, 1] - .5), np.hypot(np.abs(p[:, 0]) + .26, np.minimum(p[:, 1] - .05, 0)) - .74); mark = lambda p: crown_mark(p[:, 0], p[:, 1] - .06, .3); s = sculpt(lambda p: np.maximum(sh(p), np.abs(p[:, 2]) - .05 - .02 * mark(p) - .02 * (sh(p) > -.06)), (-.5, -.8, -.09), (.5, .55, .09), .018, lambda p, n: np.where((mark(p) | (sh(p) > -.065))[:, None], GOLD, ROYAL) * (.85 + .25 * fbm(p * 9, 2)[:, None]), lambda p, n: np.where((mark(p) | (sh(p) > -.065))[:, None], A(*M_GOLD), A(0, .6, 0)), .6); g.append(xf(s, (0, 3.42, D + .45)))
    for x in (-1.35, 1.35): g += [rod((x, 2.5, D + .1), (x, 2.62, D + .5), .02), lantern((x, 2.16, D + .5), 1.1)]
    for i, (w, h) in enumerate(((3.1, .14), (2.5, .28))): g.append(xf(boulder((w, .16, 1.5 - i * .5), 170 + i, .05, .2, 3, base), (0, h - .08, D + .75 - i * .25)))
    return settle(join(g), W, top, .05, .003, 5)


def houseA():
    """tall and narrow-shouldered: a gable to the front, ochre plaster, clay tiles"""
    W, D, h1, h2 = 3.6, 2.5, 2.5, 4.9; lo, up = shell(W, D, h1, h2, .42, 201); F, R, B, L = lo; g = []; F.hole(1.6, 0, 1.6, 2.4); c = hexc(PL['ochre'])
    for S in lo: S.plaster(0, h1, c)
    for S in (F, R, L): S.rubble(0, .62, big=.4); 
    F.frame(.6, h1, [.1, .8, 2.4, 3.4, 5.6, F.L - .1], '/  - \\'); F.door(1.6, 1.1, 2.05, '8a4a34', stone_=False); F.window(4.5, 1.0, 1.2, 1.05, 'teal', 'white', warm=.15); [S.frame(.6, h1, [.1, 1.7, 3.3, S.L - .1], '/-\\') for S in (R, L)]; [S.window(2.5, 1.05, .8, .85, 'teal') for S in (R, L)]
    F_, R_, B_, L_ = up; [S.plaster(h1, h2, c) for S in up]; F_.frame(h1, h2, [.1, 1.2, 2.5, 4.7, 6.0, F_.L - .1], 'X-  -X'.replace('  ', ' '), .45); F_.window(3.6, h1 + .95, 1.5, 1.05, 'teal', 'red'); [S.frame(h1, h2, [.1, 1.8, 3.6, S.L - .1], 'X X', .45) for S in (R_, L_)]; [S.window(2.7, h1 + .95, .8, .95, 'teal', 'white') for S in (R_, L_)]
    for S in lo + up: g += S.g
    top = 7.5
    for s in (1, -1): G = Side((s * W, D + .42) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D + .42), 210 + s); gable_(G, h2, top - .12, col=c); G.window(G.L / 2, h2 + .55, .55, .7, None); g += G.g
    g += [jetty_(W, D, D + .42, h1, 211, 10), saddle(W + .45, D + .95, -D - .45, h2 - .4, top, CLAY, 'pan', 212, zr=.21), verges(W + .45, D + .95, -D - .45, h2 - .4, top, 213, .21), bay(0, 1.25, .8, D + .5, h2 - .1, h2 + 1.05, h2 + 2.35, 214, col='ochre', win=(.95, .9, 'teal', 'rose'), brace='  ', back=.4), chimney(-2.4, -1.1, 5.2, top + .85, .75, .7, 216)]; a, b = climber(F, 3.0, 3.4, 1.2, 4, 220, ('f0c24a', 'f6dc8c', 'fbf0d2')); g.append(a); return settle(join(g), W, top, .1, .012, 2), b


def houseB():
    """long, low and thatched, white with green shutters. The weaver's"""
    W, D, h1, top = 3.9, 2.45, 2.55, 6.1; g = []; F, R, B, L = shell(W, D, h1, h1, 0, 231)[0]; c = hexc(PL['white']); F.hole(3.0, 0, 1.6, 2.3)
    for S in (F, R, B, L): S.plaster(0, h1, c)
    for S in (F, R, L): S.rubble(0, .55, big=.42)
    F.frame(.5, h1, [.1, 2.2, 3.8, 5.0, 6.9, F.L - .1], ' '); F.door(3.0, 1.1, 2.0, '4d7a55', stone_=False); F.window(1.15, .95, 1.15, 1.0, 'green', 'rose', warm=.12); F.window(5.95, .95, 1.15, 1.0, 'green', 'white', warm=.12)
    for S in (R, L): S.frame(.5, h1, [.1, 1.6, 3.3, S.L - .1], '/ \\'); S.window(2.45, .98, .85, .95, 'green', 'red')
    for s in (1, -1): G = Side((s * W, D) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D), 240 + s); gable_(G, h1, top - .35, col=c); G.window(G.L / 2, h1 + .75, .75, .8, 'green'); g += G.g
    for S in (F, R, B, L): g += S.g
    g += [thatch(W + .55, D + .75, h1 - .1, top, 3), chimney(2.3, -.6, 4.4, top + .75, .8, .75, 242)]
    # an eyebrow window: the straw lifts over it like a lid and runs back into the roof
    eav, y0 = D + .75, h1 - .1; slope = lambda z: (lambda v: top - (top - y0) * v + .24 * np.sin(v * 3.14))(np.clip((z - .03 - .16 * np.sin(np.clip((z - .1) / eav, 0, 1) * 3.14)) / eav, 0, 1)); hump = lambda s: np.maximum(np.cos(np.clip(np.abs(s), 0, 1) ** 1.7 * 1.5708), 0)
    z1, z0 = 2.98, 1.5; lid = lambda u, v: (lambda s, z: np.stack([-1 + s * 1.5, slope(z) - .03 + hump(s) * 1.02 * v ** .85, z + hump(s) * .1 * v], 1))((u - .5) * 2, z0 + (z1 - z0) * v)
    straw = lambda u, v, p: THATCH * (.42 + .95 * fbm(np.stack([u * 60, v * 5, u * 0 + 7], 1), 3)[:, None]) * (.82 + .3 * fbm(p * .7, 3))[:, None]; g.append(sheet(lid, 44, 14, straw, (0, 1, 0))); g[-1]['n'] = norm(g[-1]['n'] * np.where(g[-1]['n'][:, 1:2] < 0, -1, 1)); orient(g[-1])
    def brim(u, v): p = lid(u, u * 0 + 1.); p[:, 1] -= v * .3 * hump((u - .5) * 2) ** .5; p[:, 2] -= v * .12; return p
    g.append(sheet(brim, 44, 4, lambda u, v, p: THATCH * .6 * (.6 + .7 * fbm(np.stack([u * 50, v * 3, u * 0], 1), 2)[:, None]), (0, 0, 1))); g[-1]['n'] = norm(g[-1]['n'] * np.where(g[-1]['n'][:, 2:] < 0, -1, 1)); orient(g[-1])
    w = 2.74; E = Side((-1.95, w), (-.05, w), 245); E.plaster(float(slope(w)) - .15, float(slope(w)) + .62, c); E.window(.95, float(slope(w)) + .12, .95, .46, None); g += E.g; a, b = climber(R, .7, 2.6, 1.3, 8, 200); g.append(a); a2, b2 = climber(F, 4.4, 2.5, 1.0, 9, 170); g.append(a2); return settle(join(g), W, top, .1, .008, 4), leaves([b, b2])


def houseC():
    """a small one: rose plaster, a slate roof, a stone stair to the door"""
    W, D, h1, h2, top = 3.1, 2.3, 2.4, 4.6, 7.0; lo, up = shell(W, D, h1, h2, .3, 261); F, R, B, L = lo; g = []; F.hole(4.4, 0, 1.6, 2.4); c = hexc(PL['rose']); [S.rubble(0, h1, big=.48) for S in (F, R, L)]; B.plaster(0, h1); F.door(4.4, 1.1, 2.1, '6b5236'); F.window(1.6, .95, 1.05, 1.0, 'ochre', 'blue', warm=.15, stone_=True); [S.window(2.3, .95, .8, .9, 'ochre', None, stone_=True) for S in (R, L)]
    F_, R_, B_, L_ = up; [S.plaster(h1, h2, c) for S in up]; F_.frame(h1, h2, [.1, 1.05, 2.2, 3.95, 5.15, F_.L - .1], '/   \\', .45); F_.window(1.62, h1 + .85, .75, .95, 'ochre', 'white'); F_.window(4.55, h1 + .85, .75, .95, 'ochre', 'white'); F_.beam((2.2, h1 + .2), (3.95, h2 - .2), .14, .08); F_.beam((2.2, h2 - .2), (3.95, h1 + .2), .14, .08); [S.frame(h1, h2, [.1, 1.7, 3.2, S.L - .1], '/ \\', .45) for S in (R_, L_)]; [S.window(2.45, h1 + .85, .75, .9, 'ochre') for S in (R_, L_)]
    for S in lo + up: g += S.g
    for s in (1, -1): G = Side((s * W, D + .3) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D + .3), 270 + s); gable_(G, h2, top - .12, col=c); g += G.g
    g += [jetty_(W, D, D + .3, h1, 271, 9), saddle(W + .4, D + .8, -D - .45, h2 - .38, top, SLATES, 'flat', 272, .28, .23, zr=.15), verges(W + .4, D + .8, -D - .45, h2 - .38, top, 273, .15), chimney(-1.9, -.9, 4.8, top + .8, .7, .65, 274, 1)]; a, b = climber(F, 3.1, 2.6, 1.0, 12, 170, ('c9c4ea', 'a99ad8', 'efeaf8')); g.append(a); return settle(join(g), W, top, .08, .012, 7), b


def hut():
    """Grete's: one room, a deep straw hat, bunches of herbs under the eaves"""
    W, D, h1, top = 1.95, 1.6, 2.0, 4.5; F, R, B, L = shell(W, D, h1, h1, 0, 291)[0]; g = []; F.hole(1.2, 0, 1.4, 2.0); c = hexc(PL['sage'])
    for S in (F, R, B, L): S.plaster(0, h1, c); S.frame(.3, h1, [.1, S.L - .1], ' ')
    for S in (F, R, L): S.rubble(0, .5, big=.36)
    F.door(1.2, .95, 1.8, '5a6f3e', stone_=False); F.window(2.95, .85, .8, .8, 'ochre', 'gold', warm=.2); [S.window(1.6, .85, .7, .75, 'ochre', 'white') for S in (R, L)]
    for s in (1, -1): G = Side((s * W, D) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D), 295 + s); gable_(G, h1, top - .4, col=c, timber_=True); g += G.g
    for S in (F, R, B, L): g += S.g
    g += [thatch(W + .55, D + .75, h1 - .08, top, 7, .3), chimney(1.0, -.5, 3.0, top + .5, .6, .6, 297, 1)]; rg = np.random.default_rng(3)
    for i in range(9): x = -1.7 + i * .42; k = [hexc(q) for q in ('7f9a55', 'a58a4a', '9c86c4', 'c9a94e')][i % 4]; g += [rod((x, 1.86, D + .38), (x, 1.7, D + .38), .01, 4, hexc('8a6a34'), (0, .9, 0)), *[rod((x, 1.72, D + .38), (x + rg.normal() * .07, 1.36 + rg.uniform(-.05, .05), D + .38 + rg.normal() * .06), .012, 3, k * rg.uniform(.7, 1.1), (0, .9, 0), .03) for _ in range(9)]]
    g.append(beam((-1.85, 1.88, D + .38), (1.85, 1.88, D + .38), .05, .05, 298)); a, b = climber(R, 2.4, 2.0, .9, 14, 120, ('f4efe0', 'f7e6a0', 'fffaf0')); g.append(a); return settle(join(g), W, top, .06, .02, 9), b


def towngate():
    """two square towers and a room over the arch"""
    g = []; base = hexc('b9ae99')
    for s in (-1, 1):
        x = s * 2.9; w = 1.2; H = 5.4; Q = [Side((x - w, w), (x + w, w), 301 + s), Side((x + w, w), (x + w, -w), 303 + s), Side((x + w, -w), (x - w, -w), 305 + s), Side((x - w, -w), (x - w, w), 307 + s)]; Q[0].hole(1.2, 2.2, .5, 1.0)
        for i, S in enumerate(Q): S.rubble(0, H, big=.55, base=None, moss=.6, depth=.24) if i != 2 else S.plaster(0, H, base); S.quoins(0, H) if i != 2 else 0
        Q[0].window(1.2, 2.25, .32, .85, None, None, stone_=True); 
        for S in Q: g += S.g
        g.append(xf(boulder((2.75, .22, 2.75), 310 + s, .05, .5, 3), (x, H + .05, 0)))
        for a in range(4):
            q = a * np.pi / 2; d, e = A(np.sin(q), 0, np.cos(q)), A(np.cos(q), 0, -np.sin(q)); c = A(x, 0, 0); r, y, t = 1.62, H + .1, H + 2.7; o = c + d * r - e * r + UP * y; v = c + UP * t - (c + d * r + UP * y); S = np.linalg.norm(v); g.append(tiles(o, e, v, 2 * r, S, SLATES, 320 + a, .28, .24, 'flat', cut=lambda X, Y, r=r, S=S: np.abs(X - r) > r * (1 - Y / S) + .08)); g.append(quads(np.array([[o, o + e * 2 * r, c + UP * t, c + UP * t]]) - d * .03, norm(d + UP * .6)[None], SLATES[3][None] * .4))
        g += [rod((x, H + 2.6, 0), (x, H + 3.5, 0), .035, 6, GOLD, M_GOLD, .015), sheet(lambda u, v: np.stack([x + u * .75, H + 3.42 - v * .32 * (1 - u * .55) + .05 * np.sin(u * 7) * u, .1 * np.sin(u * 6)], 1), 12, 5, ROYAL * 1.15)]; g[-1] = join([g[-1], xf(g[-1], (0, 0, 0))]); k = len(g[-1]['v']) // 2; m = len(g[-1]['f']) // 2; g[-1]['f'][m:] = g[-1]['f'][m:][:, ::-1]; g[-1]['n'][k:] *= -1
    r = 1.72; hp = 2.0      # the arch between them, a ring of cut stones front and back
    for z in (.95, -.95):
        for i in range(13):
            a = (i + .5) / 13 * np.pi; d = A(np.cos(a), np.sin(a), 0); b = boulder((.52, r * 3.1416 / 13 * 1.12, .42), 330 + i, .04, .3, 1, STONE[2]); g.append(xf(b, A(0, hp, z) + d * (r + .2), R=np.stack([d, A(-d[1], d[0], 0), A(0, 0, 1)], 1)))
        for i in range(64):
            X, Y = (i % 8 - 3.5) * .5, hp + .3 + (i // 8) * .32
            if np.hypot(X, Y - hp) > r + .3 and Y < 4.35: g.append(xf(boulder((.5, .31, .36), 350 + i, .035, .3, 1), (X, Y, z * .97)))
    vault = sheet(lambda u, v: np.stack([np.cos(u * np.pi) * r, hp + np.sin(u * np.pi) * r, -1 + v * 2], 1), 18, 5, lambda u, v, p: hexc('8d8270') * (.6 + .5 * fbm(p * 3, 3)[:, None])); vault['n'] = -np.abs(vault['n']) * np.sign(vault['v'] - A(0, hp, 0)) * A(1, 1, 0) + 1e-6; vault['n'] = norm(vault['n']); g.append(orient(vault))
    F = Side((-1.75, 1.2), (1.75, 1.2), 361); F.plaster(4.3, 6.2, hexc(PL['cream'])); F.frame(4.3, 6.2, [.05, .95, 2.55, 3.45], '/ \\', .45); F.window(1.75, 5.0, 1.1, .85, 'blue', None); g += F.g + [beam((-1.85, 4.3, 1.22), (1.85, 4.3, 1.22), .24, .24, 362), saddle(1.95, 1.75, -1.6, 5.95, 7.6, SLATES, 'flat', 363, .28, .24, zr=0), verges(1.95, 1.75, -1.6, 5.95, 7.6, 364)]
    sh = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .4, p[:, 1] - .42), np.hypot(np.abs(p[:, 0]) + .22, np.minimum(p[:, 1] - .05, 0)) - .63); mark = lambda p: crown_mark(p[:, 0], p[:, 1] - .05, .26); s = sculpt(lambda p: np.maximum(sh(p), np.abs(p[:, 2]) - .05 - .02 * mark(p)), (-.45, -.7, -.09), (.45, .48, .09), .02, lambda p, n: np.where((mark(p) | (sh(p) > -.055))[:, None], GOLD, ROYAL) * (.85 + .25 * fbm(p * 9, 2)[:, None]), (0, .55, 0), .6); g.append(xf(s, (0, 3.95, 1.22)))
    for s in (-1, 1):   # the leaves of the gate, thrown open to the south
        for i in range(6): d = norm(A(s * .30, 0, .95)); o = A(s * 1.68, 0, 1.0) + d * (i + .5) * .27; g.append(beam(o + UP * .08, o + UP * (3.0 + .28 * (5 - i) / 5 * 0 + .5 * np.sin((5 - i + .5) / 6 * 1.4) * -1 + .5), .26, .09, 370 + i, WOOD * (.8 + .07 * (i % 3)), up=A(.95, 0, -.3 * s)))
        for y in (.5, 1.5, 2.5): o = A(s * 1.68, y, 1.0) - A(s, 0, -.3) * .07; e = o + norm(A(s * .30, 0, .95)) * 1.6; g.append(beam(o, e, .1, .05, 380 + y, IRON)); g[-1]['m'][:] = M_IRON
    return settle(join(g), 4.2, 8, .02, .002, 1)


def townwall():
    """six metres of town wall, squeezed to three, because rows are stretched to fit"""
    S = Side((-3, .55), (3, .55), 391); S.rubble(0, 2.75, big=.6, moss=.8, depth=.28); g = S.g; g.append(xf(block((6, 2.75, .8), hexc('8d8270'), r=.02, sub=3), (0, 1.37, .05)))
    for i in range(7): g.append(xf(boulder((.84, .24, 1.35), 400 + i, .05, 1, 2), (-2.57 + i * .857, 2.86, 0)))
    for i in range(4): g.append(xf(boulder((.82, .62, .5), 410 + i, .05, .9, 2), (-2.25 + i * 1.5, 3.25, .32)))
    o = join(g); o['v'][:, 0] *= .5; o['n'] = norm(o['n'] * A(2, 1, 1)); return o


# ------------------------------------------------------------------ in front of the houses
def horsesign():
    """a grey horse looking over its shoulder, with a second bridle over its neck"""
    def horse(d, S):
        q = lambda P: [(x * S, y * S * .82) for x, y in P]; d.polygon(q([(.20, .50), (.26, .40), (.40, .37), (.56, .38), (.64, .30), (.68, .18), (.72, .10), (.75, .15), (.80, .17), (.90, .30), (.88, .35), (.82, .34), (.78, .33), (.77, .44), (.74, .54), (.70, .60), (.71, .78), (.72, .92), (.67, .92), (.65, .78), (.62, .64), (.44, .63), (.38, .66), (.36, .78), (.38, .92), (.33, .92), (.30, .78), (.27, .66), (.22, .60)]), fill=255); d.polygon(q([(.20, .46), (.12, .52), (.10, .72), (.14, .84), (.17, .70), (.22, .56)]), fill=170); d.polygon(q([(.64, .30), (.60, .34), (.64, .22), (.68, .16)]), fill=170); d.line(q([(.80, .18), (.79, .33)]), fill=90, width=5); d.line(q([(.80, .18), (.88, .31)]), fill=90, width=4); d.line(q([(.79, .33), (.60, .44), (.56, .38)]), fill=90, width=5); d.line(q([(.60, .36), (.66, .50), (.74, .46)]), fill=60, width=6)
    m = picture(1.5, 1.23, horse, 320); g = [beam((0, -.3, 0), (0, 3.6, 0), .2, .2, 1), beam((-.15, 3.35, 0), (1.95, 3.35, 0), .15, .15, 2), beam((0, 2.6, 0), (.75, 3.3, 0), .12, .12, 3), xf(boulder((.55, .3, .55), 3, .05, .6, 2), (0, .06, 0)), ball((0, 3.7, 0), .13, DARK, 1)]
    for z in (.045, -.045):
        def c(u, v, p):
            x, y = (u - .5) * 1.5, (.5 - v) * 1.23; k = m(x if z > 0 else -x, y); e = np.maximum(np.abs(x) / .75, np.abs(y) / .615) > .92; b = hexc('3f7a5e') * (.8 + .3 * fbm(np.stack([x * 4, y * 30, x * 0], 1), 2)[:, None]); h = (hexc('d8d6cf') * np.clip(k, .5, 1)[:, None]) * (.85 + .25 * fbm(np.stack([x * 14, y * 14, x * 0], 1), 2)[:, None]); h = np.where(((k > .2) & (k < .45))[:, None], hexc('c23b2e'), h); return np.where(e[:, None], GOLD, np.where((k > .2)[:, None], h, b))
        s = sheet(lambda u, v: np.stack([1.0 + (u - .5) * 1.5, 2.52 + (.5 - v) * 1.23 + .05 * np.cos((u - .5) * 3) * (v < .5), u * 0 + z], 1), 60, 48, c, (0, .6, 0)); s['n'][:] = A(0, 0, np.sign(z)); g.append(orient(s))
    g += [beam((.22, 3.14, 0), (1.78, 3.14, 0), .08, .13, 4), beam((.22, 1.88, 0), (1.78, 1.88, 0), .08, .13, 5), beam((.24, 1.86, 0), (.24, 3.16, 0), .08, .13, 6), beam((1.76, 1.86, 0), (1.76, 3.16, 0), .08, .13, 7)] + [rod((x, 3.16, 0), (x, 3.32, 0), .015) for x in (.5, 1.5)]; return join(g)


def bench_(L=2., back=False, seed=0): return join([beam((-L / 2, .46, z), (L / 2, .46, z), .17, .06, seed + i, WOOD * 1.1, up=(0, 1, 0)) for i, z in enumerate((-.1, .1))] + [beam((s * (L / 2 - .2), 0, z * .8), (s * (L / 2 - .2), .43, z), .09, .09, seed + 9) for s in (-1, 1) for z in (-.12, .12)] + ([beam((-L / 2, y, -.24), (L / 2, y, -.24), .15, .05, seed + 20 + y, WOOD) for y in (.74, .95)] + [beam((s * (L / 2 - .1), .3, -.2), (s * (L / 2 - .1), 1.02, -.26), .09, .07, seed + 30) for s in (-1, 1)] if back else []))
def porchbench(): return bench_(2.1, True, 11)
def bench(): return bench_(1.9, False, 17)


def table():
    rg = np.random.default_rng(3); g = []
    for i in range(6): x = -.62 + i * .248; h = np.sqrt(max(.80 ** 2 - x * x, .05)); g.append(beam((x, .755, -h), (x, .755, h), .24, .06, i, WOOD * rg.uniform(.95, 1.25), up=(0, 1, 0)))
    g += [ring((0, .74, 0), .79, .035, col=DARK, mat=(0, .8, 0), n=24), beam((0, .02, 0), (0, .74, 0), .2, .2, 9)] + [beam((0, .35, 0), (np.sin(a) * .5, .03, np.cos(a) * .5), .1, .1, a, DARK) for a in (.6, 2.17, 3.74, 5.31)]; return join(g)


def stool(): return join([disc((0, .46, 0), .2, lambda v: WOOD * 1.2 * (.7 + .5 * fbm(v * A(20, 1, 4), 2)[:, None])), drum((0, .40, 0), .2, .2, .06, WOOD * .9, rows=2)] + [rod((np.sin(a) * .12, .42, np.cos(a) * .12), (np.sin(a) * .2, 0, np.cos(a) * .2), .026, 5, DARK, (0, .8, 0)) for a in (.4, 2.5, 4.6)])


def mug(at, col='8f6a42', seed=0, foam=True): x, y, z = at; a = seed * 2.4; return join([drum(at, .052, .046, .13, hexc(col), sides=9, rows=2), disc((x, y + .118, z), .045, hexc('f1e3bf') if foam else hexc('6d2b20'), n=9), tube([A(x + np.sin(a) * .046, y + .1, z + np.cos(a) * .046), A(x + np.sin(a) * .09, y + .085, z + np.cos(a) * .09), A(x + np.sin(a) * .085, y + .045, z + np.cos(a) * .085), A(x + np.sin(a) * .05, y + .03, z + np.cos(a) * .05)], [.01] * 4, 4, hexc(col) * .8)])
def mugs(): return join([mug((-.2, 0, .1), seed=1), mug((.16, 0, .2), '7a5a3a', 2), mug((.08, 0, -.22), 'a9a08c', 3, False), sheet(lambda u, v: np.stack([np.sin(u * 6.2832) * np.interp(v, [0, .4, .75, 1], [.07, .11, .05, .06]) - .12, v * .3, np.cos(u * 6.2832) * np.interp(v, [0, .4, .75, 1], [.07, .11, .05, .06]) - .2], 1), 13, 8, hexc('5f7f8c'), (0, .35, 0), closed=True), disc((.28, .012, -.05), .12, hexc('c9bfa8')), ball((.28, .05, -.05), .075, hexc('c98d45'), 3, squash=.6)])
def bowl(): return join([sheet(lambda u, v: np.stack([np.sin(u * 6.2832) * (.06 + .07 * v ** .6), v * .07, np.cos(u * 6.2832) * (.06 + .07 * v ** .6)], 1), 15, 4, hexc('9a7046'), closed=True), disc((0, .058, 0), .12, lambda v: hexc('b0632f') * (.7 + .6 * fbm(v * 30, 2)[:, None]), mat=(0, .3, 0)), rod((.05, .07, .02), (.2, .13, .08), .012, 4, WOOD, (0, .8, 0)), ball((-.24, .05, .06), .07, hexc('c98d45'), 5, squash=.65), mug((.1, 0, -.26), seed=4)])
def candle(): return join([disc((0, .012, 0), .09, hexc('8d7340'), mat=(.8, .4, 0)), drum((0, 0, 0), .09, .1, .025, hexc('8d7340'), (.8, .4, 0), 12, 2), rod((0, .01, 0), (.004, .17, .003), .026, 7, hexc('f2e6c4'), (0, .6, .12), .023), ball((.004, .205, .003), .02, hexc('ffd27a'), 1, (0, .5, 1), 1.9)])


def anvil():
    b = lambda p: smin(np.maximum(np.abs(p[:, 1] - .2) - .075, np.maximum(np.abs(p[:, 2]) - .085, np.abs(p[:, 0] + .03) - .23)), smin(seg(p, A(.15, .225, 0), A(.47, .245, 0), .07, .012), rbox(p - A(-.02, .04, 0), (.17 - 0, .055, .13), .02), .03), .03); w = lambda p: np.minimum(b(p), np.maximum(np.abs(p[:, 1] - .1) - .09, np.hypot(p[:, 0] * .8, p[:, 2]) - .085)); s = sculpt(w, (-.3, -.03, -.16), (.5, .3, .16), .016, lambda p, n: np.where((p[:, 1] > .262)[:, None], hexc('a9b0b8'), hexc('4c5058')) * (.75 + .4 * fbm(p * 12, 3)[:, None]), (.8, .38, 0), .5)
    st = drum((0, 0, 0), .3, .27, .5, lambda u, v, p: hexc('6d5238') * (.5 + .8 * fbm(p * A(9, 1.5, 9), 3)[:, None])); return join([xf(s, (0, .52, 0)), st, disc((0, .5, 0), .27, lambda v: hexc('b08a5a') * (.7 + .4 * np.sin(np.hypot(v[:, 0], v[:, 2]) * 60)[:, None] * .3)), ring((0, .4, 0), .285, .018, n=20), rod((-.08, .84, .1), (.24, .84, -.12), .018, 5, WOOD, (0, .8, 0)), xf(block((.17, .085, .085), hexc('6d7178'), M_IRON, .015, .003, 1), (-.09, .85, .11), .6)])


def trough(): return join([beam((-.75, .32, s * .24), (.75, .32, s * .24), .5, .08, 3 + s, WOOD * .95, up=(0, 0, 1)) for s in (-1, 1)] + [xf(block((.08, .5, .5), WOOD * .9, r=.02, sub=2), (s * .74, .32, 0)) for s in (-1, 1)] + [quads(np.array([[(-.72, .48, .21), (.72, .48, .21), (.72, .48, -.21), (-.72, .48, -.21)]]), UP[None], hexc('3d7486')[None], (0, .12, 0))] + [beam((s * .5, .04, -.34), (s * .5, .04, .34), .14, .12, 6 + s, DARK, (0, 1, 0)) for s in (-1, 1)])


def grind():
    f = Frame(A(0, .62, 0), A(1, .62, 0)); s = sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .36 + .008 * np.sin(p[:, 0] * 30), np.abs(p[:, 1]) - .055), (-.4, -.08, -.4), (.4, .08, .4), .026, lambda p, n: hexc('a8a193') * (.7 + .5 * fbm(p * 9, 3)[:, None]), (0, .85, 0), .5, f); return join([s, rod((-.34, .62, 0), (.42, .62, 0), .025), rod((.42, .62, 0), (.42, .42, .12), .018), rod((.42, .42, .12), (.56, .42, .12), .024, 5, WOOD, (0, .8, 0))] + [beam((s * .2, .6, z * .1), (s * .24, 0, z * .5), .1, .09, s + z) for s in (-1, 1) for z in (-1, 1)] + [beam((s * .24, .16, -.42), (s * .24, .16, .42), .08, .07, 9 + s, up=(0, 1, 0)) for s in (-1, 1)] + [tub((0, .02, .02), .2, .2, 'water', 2)])


def wheel(c, R=.52, axis=(0, 0, 1), seed=0):
    f = Frame(A(*c), A(*c) + norm(A(*axis)), (1, 0, 0) if abs(axis[0]) < .9 else (0, 1, 0)); g = [sculpt(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - R) - .045, np.abs(p[:, 1]) - .036), (-R - .07, -.05, -R - .07), (R + .07, .05, R + .07), .022, lambda p, n: np.where((np.hypot(p[:, 0], p[:, 2]) > R + .03)[:, None], IRON, WOOD) * (.6 + .6 * fbm(p * 14, 3)[:, None]), (0, .8, 0), .5, f), sculpt(lambda p: cyl(p, .09, .1), (-.1, -.12, -.1), (.1, .12, .1), .02, hexc('4a4038'), (.6, .6, 0), .5, f)]
    for k in range(10): a = k / 10 * 6.2832; d = f.back(A(np.cos(a), 0, np.sin(a))[None])[0] - f.o; g.append(beam(f.o + d * .06, f.o + d * (R - .02), .05, .045, k + seed, WOOD, up=axis))
    return join(g)
def wheels(): return join([wheel((0, .56, -.12), .55, (0, .22, .97), 1), wheel((.75, .5, .02), .5, (-.12, .3, .95), 2), wheel((-.55, .07, .5), .45, (0, 1, .02), 3)])


def woodpile():
    rg = np.random.default_rng(6); g = []
    for r in range(5):
        for i in range(8 - r % 2): x = -.82 + (i + .5 * (r % 2)) * .235 + rg.normal() * .01; y = .11 + r * .2; R = rg.uniform(.095, .12); L = rg.uniform(.36, .44); c = hexc('6d5641') * rg.uniform(.8, 1.15); g += [tube([A(x, y, -L), A(x, y, L)], [R, R], 7, c), disc((x, y, L), R, lambda v: hexc('c99f6a') * (.78 + .22 * np.cos(np.hypot(v[:, 0], v[:, 2]) * 70))[:, None] * rg.uniform(.85, 1.1), (0, 0, 1), n=8)]
    g += [beam((s * .98, 0, .1), (s * 1.0, 1.15, .1), .09, .09, s + 3) for s in (-1, 1)] + [drum((1.5, 0, .3), .22, .2, .46, hexc('6d5641') * .9), disc((1.5, .46, .3), .2, hexc('c99f6a')), rod((1.5, .5, .3), (1.86, .92, .22), .022, 5, WOOD, (0, .8, 0)), xf(block((.05, .13, .2), hexc('8d949c'), M_IRON, .015, .003, 1), (1.52, .52, .3), .4)]; return join(g)


def sack(at, h=.62, w=.27, seed=0, col='b79a68', lean=0.):
    rg = np.random.default_rng(seed); c = hexc(col); s = sculpt(lambda p: smin(ell(p - A(0, h * .42, 0), (w, h * .47, w * .84)) + .012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7 + p[:, 1] * 9 + seed), rcone(p - A(0, h * .84, 0), .05, .1, .08), .1), (-w - .05, -.02, -w - .05), (w + .05, h + .22, w + .05), .034, lambda p, n: c * (.62 + .6 * fbm(p * A(9, 14, 9) + seed, 3)[:, None]), (0, .95, 0), .5); s['v'][:, 1] = np.maximum(s['v'][:, 1], 0); s['v'][:, 0] += lean * s['v'][:, 1]; return join([xf(s, at, rg.random() * 6), ring((at[0] + lean * h * .8, at[1] + h * .87, at[2]), .06, .016, (lean, 1, 0), hexc('7d6236'), (0, .9, 0), 10, 4)])
def sacks(): return join([sack((-.3, 0, .12), .7, .29, 1), sack((.3, 0, -.05), .62, .28, 2, 'c4ab7c', .1), sack((.02, 0, .42), .5, .25, 3, 'a98c5c'), sack((-.02, .44, -.2), .5, .24, 4, 'bfa374', -.12)])


def crate(c, s, ry=0, seed=0, top=False):
    g = []; w, h, d = s; col = WOOD * 1.15; n = 4
    for i in range(n):
        y = (i + .5) * h / n
        for q in (-1, 1): g += [beam((-w / 2, y, q * d / 2), (w / 2, y, q * d / 2), h / n * .9, .03, seed + i + q, col, up=(0, 0, 1)), beam((q * w / 2, y, -d / 2), (q * w / 2, y, d / 2), h / n * .9, .03, seed + 20 + i + q, col, up=(1, 0, 0))]
    for a in (-1, 1):
        for b in (-1, 1): g.append(beam((a * (w / 2 - .02), 0, b * (d / 2 + .005)), (a * (w / 2 - .02), h, b * (d / 2 + .005)), .07, .06, seed + 40, DARK * 1.2))
    if top: g += [beam((-w / 2, h, -d / 2 + (i + .5) * d / 4), (w / 2, h, -d / 2 + (i + .5) * d / 4), d / 4 * .93, .03, seed + 60 + i, col, up=(0, 1, 0)) for i in range(4)]
    return xf(join(g), c, ry)
def fruit(c, w, d, n, cols, r=.06, seed=0, squash=.92): rg = np.random.default_rng(seed); return [ball((c[0] + rg.uniform(-w, w), c[1] + rg.uniform(-.02, .06), c[2] + rg.uniform(-d, d)), r * rg.uniform(.85, 1.15), hexc(cols[rg.integers(len(cols))]), i, (0, .45, 0), squash) for i in range(n)]
def crates(): return join([crate((-.3, 0, 0), (.8, .5, .6), .1, 1, True), crate((.52, 0, .16), (.62, .42, .55), -.3, 2), crate((-.24, .52, -.02), (.62, .42, .5), .35, 3), *fruit((.52, .36, .16), .22, .18, 26, ('b3261c', 'd9a43a', '8fa83a'), .07, 1), *fruit((-.24, .88, -.02), .2, .16, 16, ('7fa04a', '9ab95e'), .1, 2)])


def upright(at, s=1., seed=0, lid=True):
    b = lambda y: .30 + .055 * np.sin(np.clip(y, 0, 1) * np.pi); x, y0, z = at; h = .86 * s; st = 15; c = hexc('8a5a30'); g = [sheet(lambda u, v: np.stack([x + np.sin(u * 6.2832) * b(v) * s, y0 + v * h, z + np.cos(u * 6.2832) * b(v) * s], 1), 46, 9, lambda u, v, p: c * (.55 + .5 * fbm(np.stack([np.floor(u * st) * 3.3 + seed, v * 3, u * 0], 1), 2) + .12 * (np.floor(u * st) % 3))[:, None] * np.where(np.abs((u * st) % 1 - .5) > .42, .5, 1)[:, None], closed=True)]
    g += [ring((x, y0 + h * k, z), b(k) * s + .008, .02, n=24, sides=5) for k in (.08, .3, .7, .92)] + ([disc((x, y0 + h * .95, z), .3 * s, lambda v: hexc('a5713e') * (.65 + .5 * fbm(v * A(16, 1, 3), 2)[:, None]))] if lid else [disc((x, y0 + h * .9, z), .3 * s, hexc('2d5f6e'), mat=(0, .12, 0))]) + [ring((x, y0 + h, z), .3 * s, .022, col=c * .8, mat=(0, .8, 0), n=22)]; return join(g)
def barrels(): return join([upright((-.36, 0, 0), 1.05, 1), upright((.36, 0, .1), 1., 2, False), upright((.06, 0, -.55), 1.12, 3)])


def basket(c, r=.26, h=.26, seed=0, fill=None):
    x, y, z = c; g = [sheet(lambda u, v: np.stack([x + np.sin(u * 6.2832) * r * (.72 + .28 * v) * (1 + .03 * np.sin(u * 75 + np.floor(v * 7) * 3.14)), y + v * h, z + np.cos(u * 6.2832) * r * (.72 + .28 * v) * (1 + .03 * np.sin(u * 75 + np.floor(v * 7) * 3.14))], 1), 49, 9, lambda u, v, p: hexc('b98c4c') * (.62 + .45 * (np.sin(u * 75 + np.floor(v * 7) * 3.14) > 0) + .2 * fbm(p * 20, 2))[:, None], (0, .95, 0), closed=True), ring((x, y + h, z), r, .025, col=hexc('a87c40'), mat=(0, .9, 0), n=18), disc((x, y + h * .6, z), r * .9, hexc('5d4526'))]
    if fill: rg = np.random.default_rng(seed); g += [ball((x + np.sin(a) * q, y + h * .78 + .07 * (1 - q / r), z + np.cos(a) * q), fill[1] * rg.uniform(.85, 1.15), hexc(fill[0][rg.integers(len(fill[0]))]), i, (0, .5, 0), fill[2]) for i, (a, q) in enumerate(zip(rg.random(fill[3]) * 6.28, np.sqrt(rg.random(fill[3])) * r * .75))]
    return join(g)
APPLES, ONIONS, CABBAGE, EGGS, BREAD, PLUMS = (('b3261c', 'c9402a', 'd9a43a'), .058, .92, 20), (('c98a4a', 'b0713a', 'e0c48a'), .055, .9, 20), (('7fa04a', '9ab95e', '6b8c3e'), .11, .85, 8), (('efe3cc', 'e0c7a0'), .038, 1.2, 26), (('c98d45', 'b5742f', 'd7a45c'), .09, .62, 9), (('6a3f7d', '4f3f8a', '7d3560'), .042, 1, 30)
def baskets(): return join([basket((-.26, 0, .08), .3, .3, 1, APPLES), basket((.3, 0, .16), .26, .26, 2, ONIONS), basket((.06, 0, -.34), .28, .32, 3, CABBAGE)])


def stall(cols, goods, seed, shut=False):
    """a counter under a striped cloth. shut = the cloth is off and lies over the counter instead, tied down"""
    g = []; a, b = hexc(cols[0]), hexc(cols[1]); rg = np.random.default_rng(seed)
    for x in (-1.25, 1.25): g += [beam((x, 0, .5), (x, 2.05, .5), .09, .09, x + seed), beam((x, 0, -.62), (x, 2.42, -.62), .09, .09, x + 3 + seed), beam((x, 1.94, .5), (x, 2.38, -.62), .07, .07, x + 5)]
    def cloth(u, v): x = (u - .5) * 2.9; z = .82 - v * 1.72; y = 1.98 + v * .72 - .1 * np.sin(v * 3.14) - .05 * np.cos(x * 2.5) ** 2 * np.sin(v * 3.14); return np.stack([x, y, z], 1)
    st = lambda u: (np.floor(u * 11) % 2 == 0)[:, None]; pc = lambda u, v, p: np.where(st(u), a, b) * (.82 + .3 * fbm(p * 2.4, 3)[:, None]); top = sheet(cloth, 67, 14, pc, (0, .95, 0)); top['n'] *= np.sign(top['n'][:, 1:2]); g.append(orient(top)); un = {k: q.copy() for k, q in top.items()}; un['n'] *= -1; un['v'] = un['v'] - A(0, .02, 0); un['c'] *= .55; g.append(orient(un))
    def val(u, v): p = cloth(u, u * 0); k = np.abs(((u * 11) % 1) - .5) * 2; p[:, 1] -= v * (.27 - .1 * k ** 2); p[:, 2] += .012 * np.sin(u * 60); return p
    f = sheet(val, 89, 4, pc, (0, .95, 0)); f['n'][:] = A(0, .1, 1); f['n'] = norm(f['n']); g.append(orient(f))
    if shut:
        g = g[:6]
        def lid(u, v): x = (u - .5) * 2.72; w = np.clip(v, .12, .88); z = .72 - (w - .12) / .76 * 1.0; y = 1.0 + .2 * (.55 - z) + .035 * np.sin(x * 7 + z * 5) * np.sin(z * 9) + .05 * np.exp(-((x - .5) / .3) ** 2) - np.maximum(.12 - v, 0) * 3.4 - np.maximum(v - .88, 0) * 2.6; return np.stack([x, y, z + .03 * np.sin(x * 16) * (np.abs(v - .5) > .38)], 1)
        c_ = sheet(lid, 60, 30, lambda u, v, p: hexc('8b8672') * (.72 + .5 * fbm(p * 3, 3)[:, None]), (0, .95, 0)); c_['n'] *= np.sign(c_['n'][:, 1:2] * .6 + c_['n'][:, 2:3] + 1e-6); g.append(orient(c_)); g += [tube([A(x, .62, .77), A(x, 1.06, .72), A(x, 1.12, .2), A(x, 1.25, -.28), A(x, .8, -.34)], [.014] * 5, 5, hexc('b59a63'), (0, .9, 0)) for x in (-.8, .75)]; goods = ()
    for i in range(4): g.append(beam((-1.3, .86 + .04 * i, .55 - i * .2), (1.3, .86 + .04 * i, .55 - i * .2), .2, .04, seed + i, WOOD * 1.1, up=(0, 1, .2)))
    for i in range(9): g.append(beam((-1.2 + i * .3, .06, .6), (-1.2 + i * .3, .84, .6), .27, .03, seed + 20 + i, WOOD * (.8 + .1 * (i % 3))))
    for i, (kind, x, z) in enumerate(goods):
        y = .9 + .2 * (.55 - z)
        g.append(basket((x, y, z), .21, .15, seed + i, kind) if not callable(kind) else kind((x, y, z)))
    return join(g)
def loaf(c): x, y, z = c; return join([ball((x + i * .15 - .22, y + .08, z + .03 * (i % 2)), .1, hexc('c98d45'), i, squash=.7) for i in range(4)] + [ball((x + i * .17 - .17, y + .2, z), .09, hexc('b5742f'), i + 9, squash=.7) for i in range(3)])
def cheese(c): x, y, z = c; return join([drum((x, y, z), .17, .17, .1, hexc('e2b84f'), (0, .5, 0), 14, 2), disc((x, y + .1, z), .17, hexc('efcf76')), drum((x + .02, y + .1, z), .13, .13, .09, hexc('c9763a'), (0, .5, 0), 12, 2), disc((x + .02, y + .19, z), .13, hexc('d98d4e'))])
def jars(c): x, y, z = c; return join([sheet(lambda u, v, i=i: np.stack([x + (i - 1.5) * .15 + np.sin(u * 6.2832) * np.interp(v, [0, .5, .8, 1], [.05, .07, .035, .045]), y + v * .24, z + np.cos(u * 6.2832) * np.interp(v, [0, .5, .8, 1], [.05, .07, .035, .045])], 1), 10, 6, hexc(('5f7f8c', 'a8643f', 'c9bfa8', '6b8c5a')[i]), (0, .3, 0), closed=True) for i in range(4)])
def rolls(c): x, y, z = c; return join([tube([A(x - .2, y + .06 + (i // 3) * .11, z - .1 + (i % 3) * .12 + (i // 3) * .06), A(x + .22, y + .06 + (i // 3) * .11, z - .1 + (i % 3) * .12 + (i // 3) * .06)], [.06, .06], 9, hexc(q)) for i, q in enumerate(('9c2f2b', '2c4c8c', 'd19a2c', '5a7a4a', 'e6dcc4'))])
def hams(c): x, y, z = c; return join([q for i in range(3) for q in (ball((x + (i - 1) * .2, y + .1, z + .05 * (i % 2)), .115, hexc(('a4553c', 'b5644a', '96492f')[i]), i, (0, .4, 0), 1.25), rod((x + (i - 1) * .2, y + .2, z + .05 * (i % 2)), (x + (i - 1) * .2 + .03, y + .32, z - .02), .02, 6, hexc('e8dcc0')))])
def ceps(c): x, y, z = c; q = basket((x, y, z), .23, .14, 6, None); r = np.random.default_rng(int(x * 100) % 97); return join([q] + [ball((x + np.sin(i * 2.4) * .06 * i ** .55, y + .15 + .03 * (i % 3), z + np.cos(i * 2.4) * .06 * i ** .55), r.uniform(.045, .065), hexc('8a5226') * r.uniform(.8, 1.2), i, (0, .6, 0), .72) for i in range(11)] + [drum((x + s * .1, y + .13, z + .1), .022, .03, .06, hexc('e9dcc0'), sides=7, rows=2) for s in (-1, 1)])
def pelts(c): x, y, z = c; return join([tube([A(x - .24, y + .06 + (i // 2) * .11, z - .06 + (i % 2) * .15 + (i // 2) * .07), A(x + .26, y + .06 + (i // 2) * .11, z - .06 + (i % 2) * .15 + (i // 2) * .07)], [.075, .07], 9, hexc(q), (0, .95, 0)) for i, q in enumerate(('8a5a34', '6a4a32', 'a06c40'))])
def coal(c): x, y, z = c; r = np.random.default_rng(4); q = basket((x, y, z), .24, .16, 9, None); return join([q] + [ball((x + r.normal() * .09, y + .15 + r.uniform(0, .07), z + r.normal() * .08), r.uniform(.035, .06), hexc('26242a') * r.uniform(.7, 1.5), i, (.1, .5, 0), .8) for i in range(16)])
def stallwood():
    from lodge import antlers; x = np.linspace(-1.05, 1.05, 6)
    return join([stall(('3f6b3f', 'efe6cc'), ((hams, -.8, .3), (ceps, -.15, .32), (pelts, .5, .3), (ceps, 1.02, .32), (coal, -.95, -.08), (coal, -.35, -.08), (pelts, .4, -.08)), 11), xf(antlers((0, 2.02, .66), .5, 0, .2, 4, 2), (0, 0, 0))] + [g for i in range(5) for g in (rod((-.9 + i * .45, 1.98, .1), (-.9 + i * .45, 1.8, .1), .008, 4, hexc('8d7340')), ball((-.9 + i * .45, 1.7, .1), .055, hexc(('a4553c', 'c0b394')[i % 2]), i, (0, .5, 0), 1.9))])
def stallshut(): return stall(('3f6b3f', 'efe6cc'), (), 11, True)
def stallA(): return stall(('5f8a4f', 'f0e6cc'), ((CABBAGE, -.95, .32), (APPLES, -.45, .34), (ONIONS, .05, .32), (EGGS, .5, .36), (PLUMS, .98, .32), (APPLES, -.7, -.05), (jars, .1, -.06), (CABBAGE, .85, -.05)), 3)
def stallB(): return stall(('d8a23f', 'f3ead2'), ((loaf, -.85, .3), (BREAD, -.3, .32), (cheese, .25, .3), (loaf, .85, .3), (cheese, -.75, -.06), (jars, -.1, -.06), (BREAD, .62, -.05)), 5)
def stallC(): return stall(('b4553f', 'efe0c4'), ((rolls, -.8, .28), (jars, -.12, .3), (rolls, .55, .28), (jars, -.75, -.06), (PLUMS, 1.05, .3), (rolls, .1, -.08), (jars, .8, -.06)), 8)


def board():
    """the notice board, under a roof of its own"""
    g = [beam((s * .82, -.2, 0), (s * .82, 2.35, 0), .14, .14, 1 + s) for s in (-1, 1)] + [beam((-.82, .95 + i * .2, 0), (.82, .95 + i * .2, 0), .19, .05, 5 + i, WOOD * (1.05 + .08 * (i % 2))) for i in range(6)] + [xf(boulder((.4, .24, .36), 11 + s, .05, .6, 2), (s * .82, .06, 0)) for s in (-1, 1)]; rg = np.random.default_rng(12)
    g += [tiles((-1.15, 2.2, .42), (1, 0, 0), (0, .42, -.42), 2.3, .6, SHINGLE, 4, .24, .2, 'shake'), tiles((1.15, 2.2, -.42), (-1, 0, 0), (0, .42, .42), 2.3, .6, SHINGLE, 5, .24, .2, 'shake'), beam((-1.15, 2.63, 0), (1.15, 2.63, 0), .1, .1, 9)] + [beam((s * .82, 2.0, .02), (s * .82, 2.2, .38), .08, .08, 13, up=(1, 0, 0)) for s in (-1, 1)]
    for i, (x, y, w, h) in enumerate(((-.55, 1.75, .3, .38), (-.18, 1.62, .26, .34), (.2, 1.78, .34, .3), (.58, 1.6, .28, .42), (-.5, 1.25, .34, .28), (-.05, 1.2, .3, .36), (.42, 1.14, .24, .28))):
        a = rg.normal() * .06; c, s_ = np.cos(a), np.sin(a); f = lambda u, v: np.stack([x + (u - .5) * w * c - (.5 - v) * h * s_, y + (u - .5) * w * s_ + (.5 - v) * h * c, .035 + .05 * v ** 3 * np.sin(u * 3 + i) ** 2], 1); s = sheet(f, 9, 14, lambda u, v, p: np.where(((np.abs((v * 9) % 1 - .5) < .2) & (np.abs(u - .5) < .36 + .06 * np.sin(np.floor(v * 9) * 5)) & (v > .18))[:, None], hexc('8d7a5c'), hexc('efe3c4')) * (.92 + .1 * fbm(p * 9, 2)[:, None]), (0, .9, 0)); s['n'] = norm(s['n'] * np.sign(s['n'][:, 2:3])); g += [orient(s), ball((x, y + h * .42, .055), .018, hexc('b3261c') if i % 2 else IRON, i)]
    return join(g)


def lamp(): return join([beam((0, -.2, 0), (0, 2.75, 0), .12, .12, 3), beam((-.05, 2.6, 0), (.55, 2.6, 0), .08, .08, 4), beam((0, 2.2, 0), (.34, 2.56, 0), .06, .06, 5), rod((.48, 2.56, 0), (.48, 2.42, 0), .012), lantern((.48, 1.96, 0), 1.05), xf(boulder((.36, .26, .36), 7, .05, .7, 2), (0, .06, 0))])
def brazier():
    rg = np.random.default_rng(2); g = [rod((np.sin(a) * .13, .62, np.cos(a) * .13), (np.sin(a) * .32, 0, np.cos(a) * .32), .022) for a in (0, 2.09, 4.19)] + [ring((0, y, 0), r, .02, n=18) for y, r in ((.6, .2), (.78, .27), (.95, .31))] + [rod((np.sin(a) * .2, .6, np.cos(a) * .2), (np.sin(a) * .31, .96, np.cos(a) * .31), .014, 4) for a in np.linspace(0, 6.28, 11)] + [disc((0, .62, 0), .2, hexc('2a2321'))]
    for i in range(60): k = rg.random(); q = rg.uniform(0, .24); a = rg.random() * 6.28; g.append(ball((np.sin(a) * q, .72 + .2 * (1 - (q / .28) ** 2) + rg.uniform(-.05, .02), np.cos(a) * q), rg.uniform(.04, .07), hexc('2a2321') * (1 - k) + hexc('ff7a28') * k, i, (0, .9, k)))
    return join(g)


def hung(x0, x1, y, col, L, seed, z=0.):
    """a cloth over a line, both sides"""
    c = hexc(col); out = []
    for s in (-1, 1):
        def f(u, v): x = x0 + (x1 - x0) * u; return np.stack([x + .02 * np.sin(v * 5 + seed), y - v * L * (1 if s > 0 else .8) - .03 * np.sin(u * 3.14), z + s * (.02 + .05 * v) + .06 * v * np.sin(u * 9 + seed + v * 2)], 1)
        q = sheet(f, 16, 14, lambda u, v, p: c * (.75 + .4 * fbm(p * 3 + seed, 3)[:, None]) * (1 - .15 * (v > .95))[:, None], (0, .95, 0)); q['n'] = norm(q['n'] * np.sign(q['n'][:, 2:3] * s)); out.append(orient(q))
    return out
def line_(L, h, seed): return [beam((s * L / 2, -.2, 0), (s * L / 2, h + .1, 0), .1, .1, seed + s) for s in (-1, 1)] + [tube([A(-L / 2 + L * t, h - .12 * np.sin(t * 3.14), 0) for t in np.linspace(0, 1, 9)], [.012] * 9, 4, hexc('8a6a34'))]
def dyeline(): return join(line_(3.7, 2.15, 1) + hung(-1.6, -.75, 2.08, 'a8322c', 1.35, 1) + hung(-.62, .2, 2.04, 'd19a2c', 1.2, 2) + hung(.34, 1.05, 2.06, '3f5fa8', 1.4, 3) + hung(1.16, 1.66, 2.1, '6b8c4a', 1.05, 4))
def washing(): return join(line_(3.7, 2.05, 5) + hung(-1.55, -.5, 1.98, 'f3efe4', 1.25, 5) + hung(-.38, .12, 1.94, 'e6d9bd', .7, 6) + hung(.24, .7, 1.95, 'f3efe4', .62, 7) + hung(.86, 1.6, 1.99, 'cfdbe2', 1.15, 8) + [basket((.4, 0, .5), .3, .22, 3), *[ball((.4 + i * .12 - .12, .22, .5), .13, hexc('f0ebdd'), i, squash=.6) for i in range(3)]])
def vats(): return join([tub((-.55, 0, 0), .52, .62, 'red', 1), tub((.55, 0, .05), .5, .62, 'blue', 2), rod((-.75, .3, .1), (-.3, 1.5, -.1), .025, 5, WOOD, (0, .8, 0)), rod((.75, .3, .1), (.4, 1.4, .3), .025, 5, WOOD, (0, .8, 0)), basket((0, 0, .62), .2, .2, 4, (('d19a2c', 'e8c25a'), .04, 1, 24))])
def bolts():
    g = [beam((-.7, .72, z), (.7, .72, z), .24, .05, i, WOOD * 1.1, up=(0, 1, 0)) for i, z in enumerate((-.24, 0, .24))] + [beam((x, 0, z), (x, .7, z), .08, .08, x + z) for x in (-.58, .58) for z in (-.26, .26)]
    for i, q in enumerate(('9c2f2b', '2c4c8c', 'd19a2c', '5a7a4a', 'e6dcc4', '7a4a6e', 'c06a3a')): r, k = divmod(i, 4); x = -.42 + k * .28 + r * .14; y = .82 + r * .13; c = hexc(q); g += [tube([A(x, y, -.32), A(x, y, .32)], [.075, .075], 11, lambda v, c=c: c * (.75 + .4 * fbm(v * A(12, 12, 3), 2)[:, None])), disc((x, y, .32), .075, c * .7, (0, 0, 1), n=11)]
    g += hung(.3, .66, .76, '9c2f2b', .55, 3, .36)[1:]; return join(g)


def bed(plants, seed):
    rg = np.random.default_rng(seed); g = [beam((-1.1, .16, s * .5), (1.1, .16, s * .5), .34, .08, seed + s, WOOD * .9) for s in (-1, 1)] + [beam((s * 1.1, .16, -.5), (s * 1.1, .16, .5), .34, .08, seed + 3 + s, WOOD * .9, up=(1, 0, 0)) for s in (-1, 1)] + [sheet(lambda u, v: np.stack([(u - .5) * 2.16, .27 + .05 * fbm(np.stack([u * 9, v * 6, u * 0], 1), 2), (.5 - v) * .96], 1), 18, 9, lambda u, v, p: hexc('5b4330') * (.6 + .7 * fbm(p * 12, 3)[:, None]))]; lf = []
    for x0, kind, cols in plants:
        for i in range(9 if kind != 'cab' else 4):
            x, z = x0 + rg.uniform(-.26, .26), rg.uniform(-.38, .38)
            if kind == 'cab': g += [ball((x, .34, z), .15, hexc(cols[0]), i, squash=.8)]; P = np.array([[x + np.sin(a) * .13, .33, z + np.cos(a) * .13] for a in np.linspace(0, 6.28, 9)]); lf.append(canopy(P, norm(P - A(x, .15, z)), .24, rg, ('4c7a34', '9ab95e'), A(x, .3, z), .5)); continue
            h = rg.uniform(.28, .5) if kind == 'spike' else rg.uniform(.16, .26); P = A(x, .3, z) + rg.normal(size=(7, 3)) * A(.07, .05, .07) + np.linspace(0, h * .8, 7)[:, None] * UP; lf.append(canopy(P, norm(rg.normal(size=(7, 3)) + UP), .17, rg, ('4a7038', '94b558'), A(x, .4, z), .6))
            for j in range(4 if kind == 'spike' else 3): q = A(x, .3 + h + rg.uniform(-.12, .06), z) + rg.normal(size=3) * A(.06, 0, .06); g.append(ball(q, .045 if kind == 'spike' else .05, hexc(cols[rg.integers(len(cols))]), i * 5 + j, (0, .7, 0), 1.9 if kind == 'spike' else .7))
    for l in lf: l['ao'] = np.maximum(l['ao'], .6)
    return join(g), leaves(lf)
def bedA(): return bed(((-.75, 'spike', ('8a7cc8', 'a596dc')), (0, 'dot', ('f4efe0', 'f0c24a')), (.75, 'spike', ('d8708c', 'e89ab0'))), 5)
def bedB(): return bed(((-.75, 'cab', ('8fae5c',)), (0, 'dot', ('e88a35', 'f0b53a')), (.75, 'cab', ('7fa04a',))), 6)
def herbtable():
    rg = np.random.default_rng(5); g = [beam((-.75, .74, z), (.75, .74, z), .22, .05, i, WOOD * 1.1, up=(0, 1, 0)) for i, z in enumerate((-.22, 0, .22))] + [beam((x, 0, z), (x, .72, z), .08, .08, x + z) for x in (-.62, .62) for z in (-.24, .24)] + [jars((-.36, .77, -.14)), drum((.1, .77, .02), .08, .11, .13, hexc('b7b0a2'), (0, .7, 0), 12, 3), disc((.1, .87, .02), .1, hexc('5c7a42')), rod((.1, .86, .02), (.2, 1.02, -.04), .022, 6, hexc('b7b0a2'), (0, .7, 0), .014), basket((.52, .77, .02), .17, .13, 3, (('8a7cc8', 'a596dc', '6b8c4a'), .035, 1.4, 26))]
    for i in range(16): x = -.5 + rg.uniform(-.14, .3); g.append(rod((x, .79, .1), (x + rg.normal() * .05, .8 + rg.uniform(0, .04), .3), .01, 3, hexc('6b8c4a'), (0, .9, 0), .025))
    return join(g)


# ------------------------------------------------------------------ the middle of the square
def cross():
    """the market cross: three worn steps, a shaft, a head like a small stone house, and somebody's garland"""
    g = []; c = hexc('c9bda3')
    for i, (R, y) in enumerate(((2.05, .0), (1.55, .27), (1.08, .54))):
        n = 16 - i * 4
        for k in range(n): a = (k + .5 * (i % 2)) / n * 6.2832; w = 2 * np.pi * (R - .2) / n; g.append(xf(boulder((w * .98, .3, .62), 400 + i * 20 + k, .05, .35, 2, c), (np.sin(a) * (R - .3), y + .12, np.cos(a) * (R - .3)), a))
        g.append(disc((0, y + .24, 0), R - .5, lambda v: c * .8 * (.7 + .5 * fbm(v * 3, 3)[:, None])))
    g += [xf(boulder((.85, .62, .85), 431, .06, .4, 3, c), (0, 1.12, 0)), xf(boulder((.66, .2, .66), 432, .05, .2, 2, c), (0, 1.5, 0))]
    oct_ = lambda p, r: np.maximum(np.maximum(np.abs(p[:, 0]), np.abs(p[:, 2])), (np.abs(p[:, 0]) + np.abs(p[:, 2])) * .7071) - r; g.append(sculpt(lambda p: np.maximum(oct_(p, .19 - .028 * (p[:, 1] - 1.5)) + (fbm(p * 6, 3) - .5) * .02, np.abs(p[:, 1] - 2.75) - 1.3), (-.25, 1.4, -.25), (.25, 4.1, .25), .035, lambda p, n: c * (.68 + .5 * fbm(p * 6, 4)[:, None]), (0, .9, 0), .5)); g.append(xf(boulder((.62, .16, .62), 433, .05, .2, 2, c), (0, 4.08, 0)))
    head = lambda p: np.minimum(np.minimum(rbox(p - A(0, .42, 0), (.115, .55, .1), .03), rbox(p - A(0, .5, 0), (.44, .11, .1), .03)), np.maximum(np.abs(np.hypot(p[:, 0], p[:, 1] - .5) - .31) - .05, np.abs(p[:, 2]) - .07)); g.append(xf(sculpt(lambda p: head(p) + (fbm(p * 7, 3) - .5) * .02, (-.5, -.15, -.14), (.5, 1.05, .14), .024, lambda p, n: c * 1.05 * (.68 + .5 * fbm(p * 8, 4)[:, None]), (0, .9, 0), .5), (0, 4.28, 0))); rg = np.random.default_rng(4); P = []
    for t in np.linspace(0, 1, 90): a = t * 6.2832 * 2.6; r = .30 - .02 * t; P.append(A(np.sin(a) * r, 1.75 + t * 1.9, np.cos(a) * r))
    P = np.repeat(np.array(P), 3, 0) + rg.normal(size=(270, 3)) * .045; lf = canopy(P, norm(P * A(1, 0, 1) + rg.normal(size=P.shape) * .1), .2, rg, ('3f6f30', '8db04c'), A(0, 2.6, 0), 2.6); lf['ao'][:] = .92; g += [ball(P[rg.integers(len(P))] * A(1.18, 1, 1.18), rg.uniform(.045, .075), hexc(('e58aa0', 'f4efe0', 'f0c24a', 'c8322f')[i % 4]), i, (0, .7, 0), .8) for i in range(110)]; return join(g), lf


def well():
    g = []; R = .86
    for r in range(4):
        for k in range(12): a = (k + .5 * (r % 2)) / 12 * 6.2832; g.append(xf(boulder((.44, .22, .28), 500 + r * 13 + k, .045, .6, 1), (np.sin(a) * R, .1 + r * .215, np.cos(a) * R), a))
    for k in range(10): a = k / 10 * 6.2832; g.append(xf(boulder((.56, .13, .4), 560 + k, .04, .5, 2, STONE[2]), (np.sin(a) * R, .92, np.cos(a) * R), a))
    g += [disc((0, .35, 0), .8, hexc('1c3c46'), mat=(0, .08, 0), n=20)] + [beam((s * .98, 0, 0), (s * .98, 2.35, 0), .16, .16, s + 3) for s in (-1, 1)] + [tiles((-1.3, 2.05, .78), (1, 0, 0), (0, .85, -.78), 2.6, 1.15, CLAY, 7, .26, .23), tiles((1.3, 2.05, -.78), (-1, 0, 0), (0, .85, .78), 2.6, 1.15, CLAY, 8, .26, .23), ridge((-1.3, 2.92, 0), (1.3, 2.92, 0), .12, CLAY, 3)]
    for s in (-1, 1):
        g += [beam((s * .98, 2.1, 0), (s * .98, 2.86, 0), .1, .1, 9), beam((s * .98, 2.1, .7), (s * .98, 2.86, .02), .1, .08, 10, up=(1, 0, 0)), beam((s * .98, 2.1, -.7), (s * .98, 2.86, -.02), .1, .08, 11, up=(1, 0, 0)), beam((s * .98, 2.08, -.72), (s * .98, 2.08, .72), .12, .1, 12, up=(0, 1, 0))]
    g += [tube([A(-.9, 1.55, 0), A(.9, 1.55, 0)], [.1, .1], 9, WOOD), rod((.9, 1.55, 0), (1.2, 1.55, 0), .02), rod((1.2, 1.55, 0), (1.2, 1.25, .1), .02), rod((1.2, 1.25, .1), (1.38, 1.25, .1), .026, 5, WOOD, (0, .8, 0))] + [ring((x, 1.55, 0), .115, .018, (1, 0, 0), hexc('a8874e'), (0, .9, 0), 12, 4) for x in np.linspace(-.22, .22, 11)] + [rod((.05, 1.45, .1), (.05, 1.12, .1), .012, 4, hexc('a8874e'), (0, .9, 0)), tub((.05, .94, .5), .14, .22, 'water', 4), ring((.05, 1.2, .5), .12, .01, (1, 0, 0))]; return join(g)


def maptable():
    g = [beam((-.7, .76, z), (.7, .76, z), .22, .05, i, WOOD * 1.05, up=(0, 1, 0)) for i, z in enumerate((-.22, 0, .22))] + [beam((s * .5, 0, z), (s * .5, .75, -z), .07, .07, s + z) for s in (-1, 1) for z in (-.28, .28)]
    def c(u, v, p): x, y = u * 7, v * 5; k = fbm(np.stack([x, y, x * 0], 1), 3); w = np.abs(k - .5) < .012; r = np.abs(v - .4 - .12 * np.sin(u * 7)) < .016; e = np.maximum(np.abs(u - .5), np.abs(v - .5)) > .47; b = np.where((k > .53)[:, None], hexc('d9c48a'), hexc('ecdcb0')); return np.where((w | e)[:, None], hexc('6d5232'), np.where(r[:, None], hexc('5b86a8'), b))
    s = sheet(lambda u, v: np.stack([(u - .5) * .92, .795 + .05 * np.abs(u - .5) ** 3 * 8 * .6, (.5 - v) * .56], 1), 46, 30, c, (0, .9, 0)); s['n'] *= np.sign(s['n'][:, 1:2]); g.append(orient(s))
    for i, (x, z, a) in enumerate(((-.58, .1, .1), (-.6, -.1, -.1), (.6, 0, .2))): d = A(np.sin(a), 0, np.cos(a)) * .25; g += [tube([A(x, .84, z) - d, A(x, .84, z) + d], [.04, .04], 8, hexc('e6d6ab')), ring((x, .84, z), .043, .01, d, hexc('b3261c'), (0, .8, 0), 10, 4)]
    g += [drum((.42, .78, -.2), .035, .045, .08, hexc('3a3a42'), (0, .4, 0), 9, 2), rod((.42, .84, -.2), (.5, 1.08, -.26), .006, 4, hexc('f0ebdd'), (0, .8, 0), .022), ball((-.2, .82, .2), .04, hexc('b98a3c'), 1, (.8, .35, 0))]; return join(g)


def bunting():
    """little flags on a line between two poles, seven metres apart"""
    g = [beam((s * 3.5, -.2, 0), (s * 3.5, 3.5, 0), .1, .1, s + 3) for s in (-1, 1)] + [ball((s * 3.5, 3.56, 0), .09, GOLD, s, M_GOLD) for s in (-1, 1)]; f = lambda t: A(-3.5 + 7 * t, 3.42 - .62 * np.sin(t * np.pi), .06 * np.sin(t * 9)); g.append(tube([f(t) for t in np.linspace(0, 1, 17)], [.012] * 17, 4, hexc('8a6a34'))); cols = ('c8453a', 'f0e6cc', 'd9a43a', '5f8a4f', 'f0e6cc', 'c98aa0'); n = 21
    for i in range(n):
        t = (i + .8) / (n + .6); p, q = f(t - .015), f(t + .015); m = (p + q) / 2 - UP * .34 + A(0, 0, .06 * np.sin(i * 2.1)); c = hexc(cols[i % 6]); nn = A(0, .05, 1)
        for s in (1, -1): g.append(orient(geo(np.array([p, q, m]) + A(0, 0, s * .004), np.array([[0, 1, 2]]), np.tile(norm(nn * s), (3, 1)), np.stack([c, c, c * .82]), (0, .9, 0))))
    return join(g)


def flowers():
    """a trough of flowers under a window"""
    S = Side((-1.1, 0), (1.1, 0), 41); rg = np.random.default_rng(7); S.g += [beam((-1.1, .2, .2), (1.1, .2, .2), .34, .05, 1, WOOD * .9), beam((-1.1, .2, -.16), (1.1, .2, -.16), .34, .05, 2, WOOD * .9), beam((-1.1, .2, -.16), (-1.1, .2, .2), .34, .05, 3, WOOD * .9, up=(1, 0, 0)), beam((1.1, .2, -.16), (1.1, .2, .2), .34, .05, 4, WOOD * .9, up=(1, 0, 0))]; S.flowers(.1, .8, .46, .0, 'red', rg, 26); S.flowers(.8, 1.5, .5, .0, 'white', rg, 26); S.flowers(1.45, 2.1, .46, .0, 'blue', rg, 26); return join(S.g)


def desk():
    """where Harm Voss counts, out in the open because the light is better"""
    g = [beam((-.7, .8 + .05 * i, .26 - i * .17), (.7, .8 + .05 * i, .26 - i * .17), .18, .04, i, hexc('7a4f30'), up=(0, 1, .3)) for i in range(4)] + [beam((x, 0, z), (x, .8 + (.15 if z < 0 else 0), z), .08, .08, x + z, hexc('6a4228')) for x in (-.6, .6) for z in (-.28, .28)] + [beam((-.6, .4, -.28), (.6, .4, -.28), .5, .03, 9, hexc('7a4f30'))]
    def page(x0, s): q = sheet(lambda u, v: np.stack([x0 + s * u * .22, .885 + .05 * np.sin(u * 2.6) + (v) * .13, .2 - v * .42], 1), 8, 12, lambda u, v, p: np.where(((np.abs((v * 10) % 1 - .5) < .2) & (u > .15) & (u < .85))[:, None], hexc('9c8a68'), hexc('f1e7cc'))); q['n'] *= np.sign(q['n'][:, 1:2]); return orient(q)
    g += [page(-.05, -1), page(-.05, 1), drum((.42, .93, -.14), .04, .035, .07, hexc('2f3a5a'), (0, .3, 0), 9, 2), rod((.42, .98, -.14), (.5, 1.24, -.2), .006, 4, hexc('f0ebdd'), (0, .8, 0), .026)]
    for i in range(9): g.append(drum((-.45 + (i % 3) * .07, .9 + (i // 3) * 0 , -.02 - (i // 3) * .08), .03, .03, .05 + .02 * (i % 4), GOLD, M_GOLD, 8, 2)); g.append(disc((-.45 + (i % 3) * .07, .95 + .02 * (i % 4), -.02 - (i // 3) * .08), .03, GOLD * 1.1, mat=M_GOLD, n=8))
    g += [bench_(.6, False, 5)]; g[-1] = xf(g[-1], (0, 0, -.62)); return join(g)


def chestbox():
    b = sculpt(lambda p: np.minimum(rbox(p - A(0, .22, 0), (.42, .22, .27), .03), np.maximum(np.hypot(p[:, 1] - .42, p[:, 2]) - .27, np.maximum(np.abs(p[:, 0]) - .42, .42 - p[:, 1]))), (-.45, 0, -.3), (.45, .72, .3), .028, lambda p, n: np.where(((np.abs(np.abs(p[:, 0]) - .28) < .045) | (np.abs(p[:, 1] - .43) < .03) | (np.abs(p[:, 0]) > .39))[:, None], IRON * 1.1, hexc('7a5534') * (.6 + .6 * fbm(p * A(3, 22, 22), 3)[:, None])), lambda p, n: np.where(((np.abs(np.abs(p[:, 0]) - .28) < .045) | (np.abs(p[:, 1] - .43) < .03) | (np.abs(p[:, 0]) > .39))[:, None], A(*M_IRON), A(0, .8, 0)), .7); return join([b, xf(block((.14, .16, .05), GOLD, M_GOLD, .02, .002, 1), (0, .42, .29)), ring((.45, .3, 0), .07, .014, (1, 0, 0)), ring((-.45, .3, 0), .07, .014, (1, 0, 0))])
def stashbox(): return xf(chestbox(), s=1.25)


def handcart():
    g = [beam((-.62, .56, -.3 + i * .15), (.62, .56, -.3 + i * .15), .15, .04, i, WOOD * 1.05, up=(0, 1, 0)) for i in range(5)] + [beam((-.62, y, s * .4), (.62, y, s * .4), .12, .035, 6 + s + y, WOOD) for s in (-1, 1) for y in (.66, .82)] + [beam((-.62, .74, -.4), (-.62, .74, .4), .28, .035, 9, WOOD, up=(1, 0, 0)), beam((.62, .74, -.4), (.62, .74, .4), .28, .035, 10, WOOD, up=(1, 0, 0))]; g += [wheel((-.12, .42, s * .5), .4, (0, 0, 1), 5 + s) for s in (-1, 1)] + [beam((.6, .6, s * .33), (1.5, .72, s * .28), .06, .06, 12 + s) for s in (-1, 1)] + [beam((1.45, .71, -.3), (1.45, .71, .3), .05, .05, 15, up=(0, 1, 0)), beam((.55, .02, 0), (.55, .55, 0), .07, .07, 16), sack((-.28, .58, 0), .5, .24, 5), sack((.22, .58, .06), .46, .23, 6, 'c4ab7c')]; return join(g)


# ------------------------------------------------------------------ hedges, trees, the water side
def hedge(seed):
    """three metres of clipped hawthorn, not very well clipped"""
    rg = np.random.default_rng(seed); k = 620; P = np.stack([rg.uniform(-1.62, 1.62, k), rg.uniform(.08, 1.18, k), rg.uniform(-.44, .44, k)], 1); e = np.stack([P[:, 0] * 0, (P[:, 1] - .55) / .65, P[:, 2] / .44], 1); m = np.abs(e).max(1); j = np.abs(e).argmax(1); push = np.where(m > .01, 1 / np.maximum(m, .55), 1); P[:, 1] = np.where(j == 1, .55 + (P[:, 1] - .55) * push * .98, P[:, 1]); P[:, 2] = np.where(j == 2, P[:, 2] * push, P[:, 2]); P[:, 1] = np.maximum(P[:, 1] + .1 * np.sin(P[:, 0] * 2.2 + seed), .06); n = norm(e + rg.normal(size=(k, 3)) * .22); lf = canopy(P, n, .46, rg, ('355a26', '6f9440'), A(0, .6, 0), 1.6); lf['ao'] = np.repeat(np.clip(.45 + .5 * P[:, 1], .4, 1), 4)
    g = [rod((x, -.1, 0), (x + rg.normal() * .1, .8, rg.normal() * .12), .035, 5, hexc('5f4c38'), (0, .9, 0), .015) for x in np.linspace(-1.35, 1.35, 7)] + [xf(block((3.2, .9, .55), hexc('2f4a20'), r=.1, sub=3), (0, .5, 0))] + [ball(P[i] + n[i] * .1, rg.uniform(.035, .06), hexc(('f4efe0', 'f2d6dc', 'f4efe0')[i % 3]), i, (0, .7, 0), .8) for i in range(90)]; return join(g), lf


def willow():
    """over the leat, its branches almost in the water"""
    rg = np.random.default_rng(3); bark = lambda v: hexc('6f5d47') * (.55 + .75 * fbm(v * A(8, 2, 8), 4)[:, None]); H = 4.4; st = [tube([A(0, -.2, 0), A(.12, 1.1, .05), A(.05, 2.2, .1), A(.2, 3.2, .1), A(.1, H, .05)], [.42, .34, .3, .22, .08], 11, bark)]; P, N = [], []
    for i in range(17):
        a = i / 17 * 6.2832 * 3.1; r = rg.uniform(1.0, 2.5); b = A(.1, rg.uniform(2.4, 4.1), .08); t = A(np.sin(a) * r, H + rg.uniform(-.5, .5), np.cos(a) * r); st.append(tube([b, (b + t) / 2 + UP * .3, t], [.11, .07, .03], 6, bark))
        for j in range(7):
            q = t * rg.uniform(.55, 1.12) + A(rg.normal() * .35, .1, rg.normal() * .35); q[1] = H + .35 - .16 * np.hypot(q[0], q[2]) + rg.uniform(-.2, .3); L = rg.uniform(1.9, 3.5); o = norm(A(q[0], 0, q[2]) + rg.normal(size=3) * .2)
            for m in range(int(L / .24)): P.append(q + o * .1 * m * .24 - UP * m * .24 + rg.normal(size=3) * .04); N.append(norm(o + UP * .25))
    P, N = np.array(P), np.array(N); k = P[:, 1] > .25; P, N = P[k], N[k]; n = len(P); s = rg.uniform(.10, .15, (n, 1)); d = norm(-UP + N * .15 + rg.normal(size=(n, 3)) * .12); w = norm(np.cross(d, N)); V = np.stack([P - w * s - d * .19, P + w * s - d * .19, P + w * s + d * .19, P - w * s + d * .19], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; t = np.clip(P[:, 1] / 5 + rg.normal(size=n) * .15, 0, 1)[:, None]; c = hexc('6f8f3a') * (1 - t) + hexc('b9c860') * t; g = geo(V, np.concatenate([i + np.array([0, 1, 2]), i + np.array([0, 2, 3])]), np.repeat(N, 4, 0), np.repeat(c, 4, 0), (0, .75, 0), np.tile([[.2, .1], [.8, .1], [.8, .9], [.2, .9]], (n, 1))); g['ao'] = np.repeat(np.clip(.5 + .5 * np.hypot(P[:, 0], P[:, 2]) / 2.6, .45, 1), 4); return join(st), g


def tollbar(): return join([beam((-2.75, -.2, 0), (-2.75, 1.25, 0), .22, .22, 1), beam((2.6, -.2, .12), (2.6, 1.05, .12), .16, .16, 2), beam((2.6, -.2, -.12), (2.6, 1.05, -.12), .16, .16, 3), xf(boulder((.6, .42, .5), 5, .06, .4, 2), (-3.2, 1.02, 0))] + [tube([A(-3.4 + i * .62, 1.02 - .004 * i, 0), A(-3.4 + (i + 1) * .62, 1.02 - .004 * i, 0)], [.075 - .003 * i, .072 - .003 * i], 8, hexc('e9dfc8') if i % 2 else hexc('c2683a')) for i in range(10)] + [rod((-2.75, 1.02, -.16), (-2.75, 1.02, .16), .03), rod((-3.2, .78, 0), (-3.2, 1.0, 0), .02)])


def bridge():
    """planks over the leat; its height follows the rules in cross.ts"""
    rg = np.random.default_rng(8); y = lambda z: .34 - .34 * (z / 4) ** 2; g = []; n = 30
    for i in range(n): z = -3.95 + (i + .5) * 7.9 / n; g.append(beam((-1.62 + rg.uniform(-.05, .05), y(z) - .04, z), (1.62 + rg.uniform(-.05, .05), y(z) - .04 + rg.uniform(-.008, .008), z), .25, .07, i, WOOD * rg.uniform(.85, 1.25), up=(0, 1, 0)))
    for s in (-1, 1):
        zs = np.linspace(-3.9, 3.9, 7); g += [beam((s * 1.45, y(a) - .2, a), (s * 1.45, y(b) - .2, b), .24, .18, 40 + i, WOOD * .7, up=(0, 1, 0)) for i, (a, b) in enumerate(zip(zs[:-1], zs[1:]))]; ps = np.linspace(-3.5, 3.5, 6); g += [beam((s * 1.62, y(z) - .5, z), (s * 1.62, y(z) + .92, z), .14, .14, 50 + i) for i, z in enumerate(ps)]
        for h, w in ((.84, .12), (.45, .09)): g += [beam((s * 1.62, y(a) + h, a), (s * 1.62, y(b) + h, b), w, .09, 60 + i + h, WOOD * .95) for i, (a, b) in enumerate(zip(ps[:-1], ps[1:]))]
        for z in (-1.5, 1.5): g.append(beam((s * 1.3, -1.7, z), (s * 1.3, .2, z), .22, .22, 70 + z, WOOD * .6))
    return join(g)


def washstones():
    g = [xf(boulder((1.0, .22, .8), 601, .08, .5, 4), (-.9, .05, .1), .2), xf(boulder((1.1, .2, .85), 602, .08, .4, 4), (.25, .04, .25), -.15), xf(boulder((.8, .24, .7), 603, .08, .7, 4), (1.3, .05, -.1), .4), beam((-.2, .1, .5), (.35, .5, .2), .4, .04, 3, WOOD * 1.1, up=(0, .6, .8)), basket((1.25, .16, -.1), .28, .22, 3)]; g += [ball((1.2 + i * .1, .4, -.1 + .05 * i), .13, hexc(('f0ebdd', 'cfdbe2', 'e6d9bd')[i]), i, squash=.6) for i in range(3)]; return join(g)


# ------------------------------------------------------------------ The Spare Horse, inside
def tavern():
    """one big room without its south wall: planks, a great fire, the bar, the stairs"""
    X, Z, H = 8.2, 5.6, 3.1; rg = np.random.default_rng(9); g = []; c = hexc(PL['cream']) * .96
    for i in range(int(2 * Z / .28)):       # the floor, board by board
        z = -Z + (i + .5) * .28; x = -X - rg.uniform(0, 1.6)
        while x < X: L = rg.uniform(1.8, 3.4); a, b = max(x, -X), min(x + L, X); x += L; g.append(beam((a + .008, -.03, z), (b - .008, -.03, z), .272, .06, int(rg.integers(1e5)), hexc('9a7d60') * rg.uniform(.8, 1.12), up=(0, 1, 0))) if b - a > .2 else 0
    N = Side((-X, -Z), (X, -Z), 701); N.n = A(0, 0, 1); E = Side((X, -Z), (X, Z), 702); W = Side((-X, Z), (-X, -Z), 703)
    for S in (N, E, W): S.plaster(0, H, c); us = list(np.linspace(.1, S.L - .1, 9 if S is N else 6)); S.frame(0, H, us, '-' * 9, .32, .2)
    for S, us in ((N, (2.0, 12.2)), (W, (2.6, 8.4)), (E, (3.0,))):
        for u in us: S.window(u, 1.25, 1.3, 1.1, None, None, warm=.3)
    for S in (N, E, W):
        n = int(S.L / .3)
        for i in range(n): S.beam(((i + .5) * S.L / n, 0), ((i + .5) * S.L / n, .98), S.L / n * .95, .04, .03, hexc('86684a') * rg.uniform(.8, 1.1))
        S.beam((0, 1.0), (S.L, 1.0), .1, .1, .07); g += S.g
    for x in (-3.3, 2.7): g += [beam((x, 0, -3.4), (x, H, -3.4), .26, .26, 712 + x)] + [beam((x, H + .02, -3.2), (x, H + .02, -Z), .3, .3, 710 + x), beam((x, H - .85, -3.4), (x, H - .08, -4.2), .15, .15, 713)]        # they run to the wall: across the room they would hide what hangs over the fire
    # the fire: stone cheeks, a mantel with things on it, a chimney breast up the wall
    F = Side((-1.75, -Z + .75), (1.75, -Z + .75), 720); F.n = A(0, 0, 1); F.hole(1.75, 0, 1.95, 1.3); F.rubble(0, 1.62, big=.36, moss=0); g += F.g[1:]; 
    for s in (-1, 1): Q = Side((s * 1.75, -Z + .75), (s * 1.75, -Z), 722 + s) if s > 0 else Side((s * 1.75, -Z), (s * 1.75, -Z + .75), 722 + s); Q.rubble(0, 1.62, big=.36, moss=0); g += Q.g
    g += [beam((-1.95, 1.72, -Z + .5), (1.95, 1.72, -Z + .5), .2, .75, 724, up=(0, 0, 1)), quads(np.array([[(-1, 0, -Z + .12), (1, 0, -Z + .12), (1, 1.5, -Z + .12), (-1, 1.5, -Z + .12)]]), A(0, 0, 1)[None], hexc('1b1512')[None]), xf(boulder((2.6, .1, 1.0), 726, .04, 0, 4), (0, .03, -Z + .85))]
    for s in (-1, 1): g.append(quads(np.array([[(s * .98, 0, -Z + .1), (s * .98, 0, -Z + .72), (s * .98, 1.35, -Z + .72), (s * .98, 1.35, -Z + .1)]]), A(-s, 0, 0)[None], hexc('2a211c')[None]))
    B = Side((-1.3, -Z + .55), (1.3, -Z + .55), 727); B.n = A(0, 0, 1); B.plaster(1.8, H, c * .97); g += B.g + [quads(np.array([[(s * 1.3, 1.8, -Z + .55), (s * 1.3, 1.8, -Z), (s * 1.3, H, -Z), (s * 1.3, H, -Z + .55)]]), A(s, 0, 0)[None], (c * .85)[None]) for s in (-1, 1)]
    for i in range(5): a = -.6 + i * .3; g.append(tube([A(a - .3, .14 + .05 * (i % 2), -Z + .42), A(a + .28, .17 + .07 * (i % 3), -Z + .5)], [.075, .07], 7, hexc('3a2a20')))
    for i in range(70): k = rg.random(); g.append(ball((rg.normal() * .42, .1 + rg.uniform(0, .08), -Z + .45 + rg.normal() * .1), rg.uniform(.04, .07), hexc('2a2321') * (1 - k) + hexc('ff7a28') * k, i, (0, .9, k)))
    g += [jars((-1.2, 1.83, -Z + .5)), xf(candle(), (.6, 1.83, -Z + .55)), xf(candle(), (1.5, 1.83, -Z + .5)), cheese((1.1, 1.83, -Z + .45))]; tb = [(-.3 + .1 * i, 1.35) for i in range(7)]
    f = Frame(A(0, 2.42, -Z + .6), A(0, 2.42, -Z + 1)); shoe = np.linspace(-2.4, 2.4, 13); g.append(tube([A(np.sin(k) * .26, 2.46 + np.cos(k) * .30, -Z + .62) for k in shoe], [.045] * 13, 6, hexc('8d949c'), M_IRON))
    # the bar and what is behind it
    y = 1.06
    for i in range(17): g.append(beam((2.95 + i * .25, .02, -2.72), (2.95 + i * .25, y - .04, -2.72), .24, .06, 730 + i, hexc('7c5a3e') * (.9 + .12 * (i % 3))))
    for i in range(7): g.append(beam((2.82, .02, -2.9 - i * .25), (2.82, y - .04, -2.9 - i * .25), .24, .06, 750 + i, hexc('7c5a3e') * (.9 + .12 * (i % 3)), up=(1, 0, 0)))
    g += [beam((2.62, y, -2.92), (7.2, y, -2.92), .56, .1, 760, hexc('a67c52'), up=(0, 1, 0)), beam((3.0, y, -3.0), (3.0, y, -4.55), .56, .1, 761, hexc('a67c52'), up=(0, 1, 0)), rod((2.7, .22, -2.52), (7.1, .22, -2.52), .035, 7, hexc('b98a3c'), (.85, .35, 0))]
    for r, yy in enumerate((1.5, 2.05, 2.6)):
        g.append(beam((3.2, yy, -Z + .22), (7.6, yy, -Z + .22), .34, .06, 765 + r, WOOD, up=(0, 1, 0)))
        for i in range(15): q = 3.4 + i * .29; k = rg.integers(4); g.append(mug((q, yy + .03, -Z + .24), ('8f6a42', 'a9a08c', '7a5a3a', '5f7f8c')[k], i, False) if k < 3 else jars((q, yy + .03, -Z + .22)) if i % 5 == 0 else mug((q, yy + .03, -Z + .24), 'a8643f', i, False))
    for x in (4.2, 5.1, 6.0): g += [xf(upright((0, 0, 0), .78, int(x * 3)), (x, .62, -Z + .9), R=[[1, 0, 0], [0, 0, -1], [0, 1, 0]]), rod((x, .5, -Z + 1.0), (x, .5, -Z + 1.12), .02, 6, hexc('b98a3c'), (.85, .35, 0))]; g[-2]['v'][:, 2] -= .3
    g.append(beam((3.7, .28, -Z + .7), (6.5, .28, -Z + .7), .5, .14, 770, DARK, up=(0, 1, 0)))
    # the stairs up to the rooms, along the east wall
    for i in range(9): zz = 2.9 - i * .42; g += [xf(block((1.25, .06, .46), hexc('a67c52') * (.9 + .1 * (i % 2)), r=.015, sub=2), (7.5, .2 + i * .3, zz)), xf(block((1.2, .28, .05), hexc('7c5a3e'), r=.01, sub=1), (7.5, .06 + i * .3, zz + .2))]
    g += [beam((6.88, .1, 3.15), (6.88, 2.75, -.62), .26, .08, 780, hexc('7c5a3e'), up=(1, 0, 0)), beam((6.86, 1.15, 3.1), (6.86, 3.5, -.2), .09, .08, 781, hexc('8a5a34'), up=(1, 0, 0)), beam((6.86, 0, 3.12), (6.86, 1.3, 3.12), .16, .16, 782)] + [beam((6.86, .35 + i * .285, 2.8 - i * .4), (6.86, 1.2 + i * .285, 2.8 - i * .4), .05, .05, 783 + i) for i in range(8)]
    # a wheel of candles, a rug, the door mat, somebody's saddle on the wall
    def rug(u, v, p): e = np.maximum(np.abs(u - .5), np.abs(v - .5)) > .44; d = (np.floor(np.abs(u - .5) * 14 + np.abs(v - .5) * 9) % 3); return np.where(e[:, None], hexc('2f4d6e'), np.where((d == 0)[:, None], hexc('d9b25a'), np.where((d == 1)[:, None], hexc('8e2f2a'), hexc('a8463a')))) * (.8 + .3 * fbm(p * 8, 2)[:, None])
    s = sheet(lambda u, v: np.stack([-.2 + (u - .5) * 3.4, .012 + .008 * fbm(np.stack([u * 9, v * 9, u * 0], 1), 2), -2.35 + (.5 - v) * 2.2], 1), 60, 40, rug, (0, 1, 0)); s['n'] *= np.sign(s['n'][:, 1:2]); g.append(orient(s))
    s = sheet(lambda u, v: np.stack([-5.6 + (u - .5) * 1.4, u * 0 + .012, 4.9 + (.5 - v) * .8], 1), 14, 8, lambda u, v, p: hexc('8d7340') * (.6 + .6 * (np.floor(v * 8) % 2))[:, None], (0, 1, 0)); s['n'] *= np.sign(s['n'][:, 1:2]); g.append(orient(s))
    for S, u, col in ((W, 5.4, 'a8463a'), (E, 6.2, '2f4d6e')):
        c0 = hexc(col); q = sheet(lambda a, b, S=S, u=u: np.array([S.at(u + (x - .5) * 1.5, 2.75 - y_ * 1.35 - .14 * abs(x - .5) * 0, .09 + .03 * np.sin(x * 14)) for x, y_ in zip(a, b)]), 26, 20, lambda a, b, p, c0=c0: np.where(((np.abs(a - .5) > .42) | (np.abs(b - .5) > .43) | (np.hypot((a - .5) * 1.5, (b - .5) * 1.35) < .3))[:, None], GOLD, c0) * (.8 + .3 * fbm(p * 6, 2)[:, None]), (0, .95, 0)); q['n'] = norm(q['n'] * np.sign(q['n'] @ S.n)[:, None]); g.append(orient(q))
    g += [beam((-X - .1, -.12, Z), (X + .1, -.12, Z), .3, .16, 790, DARK)]; return join(g)


def settle_():
    """a high-backed bench by the fire"""
    g = [beam((-.75 + i * .25, .12, -.24), (-.75 + i * .25, 1.35, -.3), .24, .05, i, hexc('7a4f30') * (.92 + .1 * (i % 2))) for i in range(7)] + [beam((-.88, .44, z), (.88, .44, z), .2, .06, 9 + z, hexc('8a5a34'), up=(0, 1, 0)) for z in (-.1, .1)] + [xf(block((.07, 1.2, .5), hexc('7c5a3e'), r=.02, sub=2), (s * .9, .6, -.05)) for s in (-1, 1)] + [beam((-.95, 1.38, -.3), (.95, 1.38, -.3), .12, .12, 13, hexc('7c5a3e')), ball((-.45, .56, .02), .2, hexc('a8463a'), 2, (0, .95, 0), .5), ball((.4, .56, .0), .2, hexc('d9b25a'), 3, (0, .95, 0), .5)]; return join(g)


# ---- what Berta puts up in the inn, one after the other. Each hangs with its back at z = 0
def plaque(w, h, seed, col='7e4f2e'):
    """a shield of oak with a brighter rim"""
    u = np.linspace(0, 1, 25); half = lambda y: w * (.5 * np.clip((1 - y) / .16, 0, 1) ** .5 if y > .84 else .5 * (1 - .82 * np.clip((.55 - y) / .55, 0, 1) ** 1.7)); g = []
    P = np.array([(half(y), (y - .5) * h) for y in np.linspace(0, .999, 26)]); ring = np.concatenate([P, P[::-1] * A(-1, 1)]); m = len(ring)
    for r0, r1, z0, z1, c in ((0, .86, .05, .05, hexc(col)), (.86, .9, .05, .085, hexc('9a6a3c')), (.9, .98, .085, .085, hexc('a87646')), (.98, 1., .085, .0, hexc('6a4526'))):
        a = np.column_stack([ring * r0, np.full(m, z0)]); b = np.column_stack([ring * r1, np.full(m, z1)]); v = np.concatenate([a, b]); f = np.array([[i, (i + 1) % m, m + (i + 1) % m] for i in range(m)] + [[i, m + (i + 1) % m, m + i] for i in range(m)]); fn = np.zeros((len(v), 3)); t_ = v[f]; q = np.cross(t_[:, 1] - t_[:, 0], t_[:, 2] - t_[:, 0]); q *= np.where(q[:, 2:] < 0, -1, 1); [np.add.at(fn, f[:, i], q) for i in range(3)]
        k = .82 + .34 * fbm(np.column_stack([v[:, 0] * 30, v[:, 1] * 3, v[:, 2] * 0]) + seed, 3)[:, None]; g.append(dict(v=v, f=f, n=norm(fn + A(0, 0, 1e-6)), c=np.clip(c * k, 0, 1), m=np.tile(A(0, .55, 0), (len(v), 1)), uv=np.zeros((len(v), 2))))
    return join(g)
def bust(name, at, s, cut, pitch, drop=()):
    """the head of one of the animals of Hartwood, out of its finished model: everything in front of the plane z = cut. $BEASTS is the folder with the models before packing"""
    from forge import unpack; from PIL import Image
    D = os.environ.get('BEASTS', '/tmp/beasts'); me, b = unpack(f'{D}/{name}.bin'); v, f, uv = b['pos'].astype(float), b['idx'].reshape(-1, 3).astype(int), b['uv'] / 65535.; n = norm(b['nor'][:, :3].astype(float)); names = [q['n'] for q in me['bones']]; own = np.zeros(len(v))
    for i in range(4): own += np.isin(b['si'][:, i], [names.index(q) for q in ('head', 'jaw', 'earL', 'earR', 'neck')]) * b['sw'][:, i] / 255.
    keep = (own > .5) & (v[:, 2] > cut); f = f[keep[f].any(1) & (own[f] > .2).all(1)]; use = np.unique(f); w = np.full(len(v), -1); w[use] = np.arange(len(use)); v, n, uv, f = v[use], n[use], uv[use], w[f]
    T = {k: np.asarray(Image.open(f'{D}/{name}_{k}.avif').convert('RGB'), float) / 255 for k in 'cm'}; H = T['c'].shape[0]; px = lambda k: T[k][np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * H).astype(int), 0, H - 1)]
    c = np.clip(px('c') * 1.7 + .03, 0, 1); m = px('m'); v = v - A(0, me['ends']['nose'][1] + .12, cut); v[:, 2] = np.maximum(v[:, 2], -.02); a, q = np.cos(pitch), np.sin(pitch); R = np.array([[1, 0, 0], [0, a, -q], [0, q, a]])
    return dict(v=(v * s) @ R.T + A(*at), f=f, n=n @ R.T, c=c, m=np.column_stack([m[:, 2] * 0, np.clip(m[:, 1], .5, 1), m[:, 0] * 0]), uv=np.zeros((len(v), 2)))
def plate(y, w=.26): return [xf(block((w, .075, .018), hexc('c79a42'), r=.006, sub=1), (0, y, .095))]
def oldgaffer(): return join([plaque(1.02, 1.16, 3)] + [bust('gaffer', (0, .06, .08), 1.42, .56, .16)] + plate(-.47, .3))
def boarplaque(): g = [plaque(.52, .6, 5)]; return join(g + [tube([A(s * .05, -.02, .07), A(s * .13, -.06, .13), A(s * .185, .03, .17), A(s * .17, .15, .17), A(s * .125, .21, .15)], [.032, .03, .025, .016, .004], 8, hexc('e8dcc0'), (0, .35, 0)) for s in (-1, 1)] + [ball((0, -.03, .075), .07, hexc('4a3426'), 4, (0, .9, 0), .7)] + plate(-.21, .16))
def stagplaque():
    from lodge import antlers; return join([plaque(.52, .66, 7), xf(antlers((0, .02, .11), .66, 0, .15, 4, 3), (0, 0, 0))] + plate(-.23, .16))
def houndplaque(): a = np.linspace(0, 2 * np.pi, 25); return join([plaque(.5, .58, 9), tube([A(np.sin(k) * .135, .03 + np.cos(k) * .125, .115 + .02 * np.cos(k)) for k in a], [.026] * 25, 6, hexc('8e2f2a'), (0, .5, 0))] + [ball((np.sin(k) * .14, .03 + np.cos(k) * .13, .145 + .02 * np.cos(k)), .014, hexc('d8b25a'), 1, (.85, .3, 0)) for k in a[1:-1:3]] + [ball((0, -.125, .14), .034, hexc('d8b25a'), 2, (.85, .3, 0)), rod((0, .17, .05), (0, .17, .15), .014, 6, hexc('8d949c'), (.9, .4, 0))] + plate(-.215, .15))


LIST = dict(inn=inn, horsesign=horsesign, porchbench=porchbench, table=table, stool=stool, mugs=mugs, smithy=smithy, anvil=anvil, trough=trough, grind=grind, wheels=wheels, woodpile=woodpile, hall=hall, desk=desk, chestbox=chestbox, sacks=sacks, houseA=houseA, houseB=houseB, houseC=houseC, hedgeA=lambda: hedge(1), hedgeB=lambda: hedge(5), board=board, towngate=towngate, townwall=townwall, lamp=lamp, brazier=brazier, crates=crates, dyeline=dyeline, vats=vats, bolts=bolts, hut=hut, bedA=bedA, bedB=bedB, herbtable=herbtable, washing=washing, cross=cross, stallA=stallA, stallB=stallB, stallC=stallC, well=well, maptable=maptable, bunting=bunting, bench=bench, baskets=baskets, handcart=handcart, barrels=barrels, flowers=flowers, bridge=bridge, washstones=washstones, willow=willow, tollbar=tollbar, tavern=tavern, settle=settle_, bowl=bowl, candle=candle, stashbox=stashbox, stallwood=stallwood, stallshut=stallshut, oldgaffer=oldgaffer, boarplaque=boarplaque, stagplaque=stagplaque, houndplaque=houndplaque)
BIG = {'inn', 'hall', 'smithy', 'houseA', 'houseB', 'houseC', 'towngate', 'tavern', 'hut'}


def make(name):
    t = time.time(); fd = os.dup(1)
    try: r = LIST[name]()
    except Exception as e: import traceback; print(name, 'FAILED', traceback.format_exc()[-700:], flush=True); return
    os.dup2(os.open(os.devnull, os.O_WRONLY), 1); body, leaf = r if isinstance(r, tuple) else (r, None); body = orient(body); out = {name: bake_ao(body, 1.5 if name in BIG else .6, 20, name != 'tavern', .85)}
    if leaf is not None: out[name + '_leaf'] = leaf
    os.dup2(fd, 1); pickle.dump(out, open(f'{CACHE}/{name}.pkl', 'wb')); print(f'{name:11s}', {k: len(g['f']) for k, g in out.items()}, round(time.time() - t, 1), 's', flush=True)


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    CACHE = os.environ.get('TOWN_CACHE', '/tmp/town'); os.makedirs(CACHE, exist_ok=True); names = sys.argv[1:] or list(LIST)
    with ProcessPoolExecutor(3) as ex: list(ex.map(make, names))
    res = {}; missing = [n for n in LIST if not os.path.exists(f'{CACHE}/{n}.pkl')]
    for n in LIST:
        if n not in missing: res.update(pickle.load(open(f'{CACHE}/{n}.pkl', 'rb')))
    write('../../assets/world/town.bin', res); print('town', os.path.getsize('../../assets/world/town.bin') // 1024, 'KB', sum(len(g['f']) for g in res.values()), 'tris', 'missing: ' + ' '.join(missing) if missing else '')
