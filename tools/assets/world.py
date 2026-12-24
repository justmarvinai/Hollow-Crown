"""Kingsacre environment kit: trees, masonry, farm props, distant landmarks."""
import os
from kit import *

ROYAL, CREAM, GOLD, M_GOLD = hexc('2c4f8f'), hexc('e0d2ab'), hexc('c39a4c'), (.95, .36, 0)


def crown_mark(x, y, s):
    """heraldic three-point crown, x/y in local units"""
    x, y = x / s, y / s; band = (np.abs(x) < .8) & (np.abs(y + .52) < .14); top = np.where(np.abs(x) < .8, .55 - np.abs(((x + .8) / .8 + .5) % 1 - .5) * 1.9 + .1, -9)
    body = (np.abs(x) < .8) & (y > -.3) & (y < np.maximum(.5 - 1.7 * np.minimum(np.abs(x), np.minimum(np.abs(x - .72), np.abs(x + .72))), -.25))
    pearl = np.minimum(np.hypot(x, y - .66), np.minimum(np.hypot(x - .74, y - .66), np.hypot(x + .74, y - .66))) < .14
    return band | body | pearl

STONE = [hexc(h) for h in ('b8ad98', 'a69c8a', 'c6baa2', '9b958a', 'b3a488')]
WOOD, THATCH, SLATE = hexc('7d5c3d'), hexc('c7a45c'), hexc('3d6a9e')
MOSS = hexc('7c8a3c')


def stone(size, seed, r=.035, jit=.014, sub=3, moss=.5):
    rg = np.random.default_rng(seed); g = block(size, STONE[seed % 5] * rg.uniform(.88, 1.08), (0, .9, 0), r, jit, sub, seed)
    k = fbm(g['v'] * 9 + seed, 4); g['c'] = np.clip(g['c'] * (.72 + .56 * k[:, None]), 0, 1)
    w = np.clip((g['n'][:, 1] - .3) * 1.4, 0, 1) * np.clip((fbm(g['v'] * 5 + seed * 3, 3) - .42) * 6, 0, 1) * moss; g['c'] = g['c'] * (1 - w[:, None]) + MOSS * (.7 + .5 * k[:, None]) * w[:, None]; return g


def timber(a, b, w, h, seed=0, col=WOOD, up=(0, 1, 0)):
    a, b = A(*a), A(*b); f = Frame(a, b, up); g = block((w, f.L, h), col, (0, .85, 0), .012, .004, 4, seed)
    k = fbm(g['v'] * A(26, 3, 26) + seed, 3); g['c'] = np.clip(g['c'] * (.6 + .8 * k[:, None]), 0, 1); g['v'] = f.back(g['v'] + A(0, f.L / 2, 0)); g['n'] = g['n'] @ f.R; return g


def oak(seed=1, H=6.4, spread=3.5, trunk=.42, cards=2100, leaf=.95, palette=('4f7a2a', '86a83a')):
    rg = np.random.default_rng(seed); parts = []; tips = []
    bark = lambda v: hexc('6d5641') * (.5 + .85 * fbm(v * A(7, 1.6, 7) + seed, 4)[:, None])
    def grow(p, d, L, r, depth):
        n = 7; pts = [p]; q = p.copy(); dd = d.copy()
        for i in range(n - 1):
            dd = norm(dd + rg.normal(size=3) * .13 + A(0, .05 if depth else .0, 0)); q = q + dd * L / (n - 1); pts.append(q.copy())
        rad = np.linspace(r, r * .6, n)
        if depth == 0: rad = rad * (1 + .95 * np.exp(-np.linspace(0, 1, n) * 9))
        parts.append(tube(pts, rad, max(5, 13 - depth * 3), bark))
        if depth >= 2: tips.extend(pts[2:])
        if depth == 3: return
        k = [6, 4, 3][depth]
        for i in range(k):
            t = rg.uniform(.55, 1) if depth else rg.uniform(.62, 1); o = pts[min(n - 1, int(t * (n - 1)))]; a = i / k * 2 * np.pi + rg.uniform(-.4, .4); side = A(np.cos(a), 0, np.sin(a)); nd = norm(dd * [.35, .55, .6][depth] + side * [1.0, .85, .8][depth] + A(0, .28, 0)); grow(o, nd, L * rg.uniform(.6, .78), r * [.46, .52, .5][depth], depth + 1)
    grow(A(0, -.15, 0), norm(A(.08, 1, .05)), H * .46, trunk, 0)
    for i in range(6):  # roots
        a = i / 6 * 6.28 + .3; e = A(np.cos(a), 0, np.sin(a)); parts.append(tube([A(0, .5, 0) + e * .2, e * .55 + A(0, .16, 0), e * 1.05 + A(0, .02, 0), e * 1.5 - A(0, .12, 0)], [.2, .16, .1, .03], 7, bark))
    T = np.array(tips); T = T[T[:, 1] > H * .3]; c = T.mean(0); blobs = T[rg.choice(len(T), 34, replace=False)]
    b = blobs[rg.integers(0, len(blobs), cards)]; d = norm(rg.normal(size=(cards, 3)) + A(0, .25, 0)); R = rg.uniform(.75, 1.25, cards)[:, None] * spread * .3; P = b + d * R * rg.uniform(.55, 1, (cards, 1)) ** .5
    out = norm((P - c) / A(spread, H * .4, spread) + d * .55); return join(parts), canopy(P, out, leaf, rg, palette, c, H)


def canopy(P, out, leaf, rg, pal, c, H, up=.35):
    k = len(P); a = norm(np.cross(out + rg.normal(size=(k, 3)) * .55, rg.normal(size=(k, 3)))); b = norm(np.cross(a, out + rg.normal(size=(k, 3)) * .5)); s = leaf * rg.uniform(.65, 1.15, (k, 1)) * .5
    v = np.stack([P - a * s - b * s, P + a * s - b * s, P + a * s + b * s, P - a * s + b * s], 1).reshape(-1, 3); n = np.repeat(norm(out + A(0, up, 0)), 4, 0); i = np.arange(k)[:, None] * 4
    f = np.concatenate([i + A(0, 1, 2).astype(int), i + A(0, 2, 3).astype(int)]); t = np.clip((P[:, 1] - c[1]) / H * 1.3 + .45 + rg.normal(size=k) * .16, 0, 1)[:, None]; col = hexc(pal[0]) * (1 - t) + hexc(pal[1]) * t
    g = geo(v, f, n, np.repeat(col, 4, 0), (0, .75, 0), np.tile([[0, 0], [1, 0], [1, 1], [0, 1]], (k, 1))); q = np.linalg.norm((P - c) / A(3.4, H * .36, 3.4), axis=1); g['ao'] = np.repeat(np.clip(.28 + .72 * q ** 1.5, .25, 1), 4); return g


def poplar(seed=2):
    rg = np.random.default_rng(seed); bark = lambda v: hexc('7a6a55') * (.6 + .6 * fbm(v * 5, 3)[:, None]); k = 620; t = rg.random(k) ** .85; a = rg.random(k) * 6.28; R = (.25 + 1.0 * np.sin(np.clip(t * 1.05 + .06, 0, 1) * np.pi) ** .8) * rg.uniform(.6, 1, k); P = np.stack([np.cos(a) * R, 1.1 + t * 8.4, np.sin(a) * R], 1)
    g = canopy(P, norm(np.stack([np.cos(a), a * 0 + .25, np.sin(a)], 1)), 1.05, rg, ('48702d', '93ad45'), A(0, 5, 0), 9); return tube([A(0, -.1, 0), A(.03, 3, 0), A(0, 6, .03), A(0, 9, 0)], [.2, .15, .1, .03], 8, bark), g


def rock(seed=0):
    rg = np.random.default_rng(seed); pl = norm(rg.normal(size=(11, 3))); off = rg.uniform(.36, .52, 11)
    def fn(p): return smax(np.max(p @ pl.T - off, 1) if False else np.max([p @ pl[i] - off[i] for i in range(11)], 0), sphere(p, .58), .06) + (fbm(p * 5 + seed, 3) - .5) * .07
    def col(p, n): k = fbm(p * 8 + seed, 4)[:, None]; c = STONE[seed % 5] * (.6 + .62 * k); w = (np.clip(n[:, 1] - .35, 0, 1) * np.clip((fbm(p * 4 + 9, 3) - .4) * 6, 0, 1))[:, None]; return np.clip(c * (1 - w) + MOSS * (.7 + .6 * k) * w, 0, 1)
    g = sculpt(fn, (-.62,) * 3, (.62,) * 3, .035, col, (0, .9, 0), .35); g['v'] = g['v'] * A(1, .72, .85); return g


def wall(L=3., H=.78, seed=0, broken=0.):
    rg = np.random.default_rng(seed); g = []; y = 0; row = 0
    while y < H:
        h = rg.uniform(.13, .2); x = -L / 2 - rg.uniform(0, .2)
        while x < L / 2:
            w = rg.uniform(.2, .46); t = (x + L / 2) / L
            if y < H * (1 - broken * max(0, t * 1.6 - .5)): 
                for z in (-.1, .1): g.append(xf(stone((w * .97, h * .97, .24), int(rg.integers(1e6)), .035, .016, 2), (x + w / 2, y + h / 2, z + rg.normal() * .015), rg.normal() * .05))
            x += w
        y += h; row += 1
    x = -L / 2
    while x < L / 2 and broken == 0: w = rg.uniform(.13, .2); g.append(xf(stone((w * .95, .26, .44), int(rg.integers(1e6)), .04, .02, 2, .9), (x + w / 2, y + .1, 0), rg.normal() * .06, R=None)); x += w
    return join(g)


def gate():
    """old toll gate: two piers, pointed arch, half its parapet gone"""
    rg = np.random.default_rng(11); g = []; W = 2.15; T = 1.05; Hp = 2.7
    for s in (-1, 1):
        y = 0; r = 0
        while y < Hp + (1.5 if s < 0 else .55):
            h = rg.uniform(.27, .36); n = 3 if r % 2 else 2; ww = 1.3 + (.24 if y < .5 else 0); xs = np.linspace(-ww / 2, ww / 2, n + 1)
            for a, b in zip(xs[:-1], xs[1:]):
                for z, d in (((-T / 4), T / 2), ((T / 4), T / 2)):
                    if y > Hp + .3 and rg.random() < .28: continue
                    g.append(xf(stone(((b - a) * .985, h * .98, d * .985 + (.12 if y < .5 else 0)), int(rg.integers(1e6)), .04, .016, 3, .7), (s * (W + .62) + (a + b) / 2 + rg.normal() * .008, y + h / 2, z + rg.normal() * .01)))
            y += h; r += 1
        g.append(xf(stone((1.55, .16, 1.28), 5 + s, .04, .01, 3, .3), (s * (W + .62), Hp - .08, 0)))
    R = W * 1.32; cx = R - W; k = 9  # pointed arch voussoirs
    for s in (-1, 1):
        a0 = 0; a1 = np.arccos(cx / R)
        for i in range(k):
            a = (i + .5) / k * a1; P = A(s * (R * np.cos(a) - cx) + s * .24 * np.cos(a), Hp + (R + .24) * np.sin(a), 0)
            for z in (-.26, .26):
                b = stone((.5, a1 * R / k * 1.05, .515), int(rg.integers(1e6)), .035, .012, 3, .5); c, d = np.cos(a * s), np.sin(a * s); g.append(xf(b, P + A(0, 0, z + rg.normal() * .008), R=[[c, -d, 0], [d, c, 0], [0, 0, 1]]))
    for i in range(24):  # parapet ruin above
        x = rg.uniform(-2.3, 1.2); y0 = Hp + np.sqrt(max((R + .5) ** 2 - (abs(x) + cx) ** 2, 0)); lv = rg.integers(0, 3 if x < -.4 else 1); g.append(xf(stone((rg.uniform(.35, .6), .3, .9), int(rg.integers(1e6)), .045, .02, 3, .9), (x, y0 + .12 + lv * .29, 0), rg.normal() * .05))
    for i in range(13): g.append(xf(stone(rg.uniform(.2, .5, 3) * A(1, .8, 1), int(rg.integers(1e6)), .05, .03, 3), (rg.uniform(2.6, 5), rg.uniform(.05, .18), rg.uniform(-1.4, 1.4)), rg.random() * 6))
    # carved crown keystone
    ks = sculpt(lambda p: np.maximum(np.where(crown_mark(p[:, 0], p[:, 1], .26), np.abs(p[:, 2]) - .045, np.maximum(np.hypot(p[:, 0], p[:, 1]) - .36, np.abs(p[:, 2]) - .012)), np.hypot(p[:, 0], p[:, 1]) - .37), (-.4, -.4, -.07), (.4, .4, .07), .014, lambda p, n: np.where((p[:, 2] > .02)[:, None], GOLD * .85, STONE[1] * .8), (0.3, .6, 0), .5); g.append(xf(ks, (0, Hp + np.sqrt(R * R - cx * cx) + .45, .56)))
    st = join(g); iv = []; k = 900; P = []
    while len(P) < k:
        x, y = rg.uniform(-3.5, -2.05), rg.uniform(0, 4.2); m = fbm(np.array([[x * 1.7, y * 1.1, 0]]), 3)[0]
        if m > .47 - .05 * (y < 2): P.append([x, y, .55 + rg.random() * .1 + (.06 if y < .5 else 0)])
    P = np.array(P); return st, canopy(P, norm(np.tile([[0, .2, 1.]], (k, 1)) + rg.normal(size=(k, 3)) * .25), .34, rg, ('35591f', '7a9a35'), A(-2.7, 2, .5), 4)


def heraldry(p, s):
    return crown_mark(p[:, 0], p[:, 1], s)


def banner():
    g = [tube([A(0, -.2, 0), A(0, 2.4, 0), A(0, 4.7, 0)], [.05, .045, .035], 9, WOOD), tube([A(-.62, 4.35, .06), A(.62, 4.35, .06)], [.024] * 2, 7, WOOD), sculpt(lambda p: ell(p, (.07, .12, .07)), (-.1, -.15, -.1), (.1, .15, .1), .016, GOLD, M_GOLD, .5, Frame(A(0, 4.78, 0), A(0, 5, 0)))]
    def fn(u, v):
        x = (u - .5) * 1.12; end = 2.15 + .3 * (1 - np.abs(u - .5) * 2) * 1; y = 4.33 - v * end; sw = v ** 1.4; return np.stack([x + .1 * sw * np.sin(v * 4), y, .1 + .34 * sw + .09 * sw * np.sin(u * 7 + v * 5) + .03 * np.sin(u * 13)], 1)
    def c(u, v, p):
        x = (u - .5) * 1.12; y = 1.02 - v * 2.3; b = np.where((v > .52)[:, None] if False else (np.abs(u - .5) > .43)[:, None], GOLD, ROYAL); b = np.where(crown_mark(x, y + .02, .34)[:, None], GOLD, b); b = np.where(((np.abs(v - .66) < .02) | (np.abs(v - .72) < .012) | (v > .965) | (v < .02))[:, None], GOLD, b); return b * (.85 + .25 * fbm(np.stack([u * 30, v * 60, u * 0], 1), 2)[:, None])
    g.append(sheet(fn, 70, 120, c, (0, .9, 0))); return join(g)


def stook(seed=0):
    rg = np.random.default_rng(seed); g = []
    for i in range(150):
        a = rg.random() * 6.28; r0 = rg.uniform(.12, .42); r1 = rg.uniform(.02, .3); H = rg.uniform(.85, 1.12); b = A(np.cos(a) * r0, 0, np.sin(a) * r0); t = A(np.cos(a) * r1 * 1.25, H, np.sin(a) * r1 * 1.25); m = A(np.cos(a) * .13, .62, np.sin(a) * .13) * A(1, 1, 1); c = hexc('d8b257') * rg.uniform(.7, 1.1); pts = [b, (b + m) / 2, m, (m + t) / 2, t]; g.append(tube(pts, [.017, .015, .013, .013, .012], 4, c)); d = norm(t - m); g.append(tube([t, t + d * .06, t + d * .15 + A(0, -.02, 0)], [.014, .03, .003], 5, hexc('ecc663') * rg.uniform(.85, 1.05)))
    g.append(sculpt(lambda p: torus(p, .165, .02), (-.2, -.03, -.2), (.2, .03, .2), .014, hexc('8a6a34'), (0, .9, 0), .5, Frame(A(0, .62, 0), A(0, 1, 0)))); return join(g)


def cart():
    g = []
    for i in range(5): g.append(timber((-.85, .72, -.44 + i * .22), (.95, .72, -.44 + i * .22), .045, .2, i))
    for s in (-1, 1):
        for y in (.86, 1.05): g.append(timber((-.88, y, s * .56), (.98, y + .03, s * .58), .14, .035, y * 9 + s))
        for x in (-.8, .05, .9): g.append(timber((x, .66, s * .55), (x, 1.2, s * .6), .06, .05, x * 5))
        g.append(timber((-.9, .66, s * .4), (-2.5, .34, s * .33), .07, .07, 3 + s)); R = .52; c = A(.1, .5, s * .74); rim = Frame(c, c + A(0, 0, 1), (1, 0, 0))
        g.append(sculpt(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - R) - .042, np.abs(p[:, 1]) - .036), (-.6, -.05, -.6), (.6, .05, .6), .02, lambda p, n: WOOD * (.6 + .5 * fbm(p * 14, 3)[:, None]), (0, .85, 0), .5, rim)); g.append(sculpt(lambda p: cyl(p, .09, .1), (-.1, -.12, -.1), (.1, .12, .1), .018, hexc('4a4038'), (.6, .6, 0), .5, rim))
        for k in range(8): a = k / 8 * 6.28; e = A(np.cos(a), np.sin(a), 0); g.append(timber(c + e * .06, c + e * .5, .045, .04, k, up=(0, 0, 1)))
    rg = np.random.default_rng(4)
    for i in range(5): g.append(xf(stook(i), (-.45 + i * .24, .74, rg.uniform(-.2, .2)), s=.62, R=np.array([[.1, 1, 0], [-.35 + rg.normal() * .1, .1, .9], [.9, 0, .35]]) if False else None, ry=i))
    return join(g)


def shrine():
    g = [xf(stone((.9, .22, .8), 3, .04, .015), (0, .1, 0)), xf(stone((.62, .75, .5), 8, .04, .015), (0, .58, 0)), xf(stone((.85, .14, .7), 12, .04, .012), (0, 1.02, 0))]
    for s in (-1, 1): g.append(xf(stone((.13, .55, .5), 20 + s, .03, .01), (s * .31, 1.36, 0))); g.append(xf(stone((.62, .1, .74), 30 + s, .03, .01, 3, 1), (s * .23, 1.76, 0), R=[[.82, .57 * s, 0], [-.57 * s, .82, 0], [0, 0, 1]]))
    g.append(sculpt(lambda p: np.minimum(ell(p - A(0, .14, 0), (.075, .16, .065)), sphere(p - A(0, .33, 0), .055)), (-.1, -.03, -.1), (.1, .4, .1), .014, hexc('d8cdb5'), (0, .7, 0), .5, Frame(A(0, 1.09, .02), A(0, 2, .02))))
    for i, (x, z, h) in enumerate(((-.2, .2, .12), (.17, .22, .17), (.24, .12, .1))): g.append(tube([A(x, 1.08, z), A(x, 1.08 + h, z)], [.026, .024], 8, hexc('f0e2bd'))); g.append(sculpt(lambda p: ell(p - A(0, .03, 0), (.014, .034, .014)), (-.02, -.01, -.02), (.02, .07, .02), .007, hexc('ffc861'), (0, .5, 1.), 1, Frame(A(x, 1.08 + h, z), A(x, 2, z))))
    return join(g)


def flag(seed=0):
    rg = np.random.default_rng(seed); n = 7; a = np.sort(rg.uniform(0, 6.28, n)); a = np.linspace(0, 6.28, n, endpoint=False) + rg.normal(size=n) * .2; nn = np.stack([np.cos(a), a * 0, np.sin(a)], 1); off = rg.uniform(.36, .48, n)
    g = sculpt(lambda p: smax(np.max([p @ nn[i] - off[i] for i in range(n)], 0), np.abs(p[:, 1]) - .07 + (fbm(p * 7 + seed, 3) - .5) * .05, .04), (-.6, -.12, -.6), (.6, .12, .6), .035, lambda p, n: STONE[seed % 5] * 1.04 * (.68 + .55 * fbm(p * 9 + seed, 4)[:, None]), (0, .88, 0), .4); return g


def tower(x, z, r, h, cone=1.5, seed=0, roof=SLATE, wins=True):
    c = hexc('e0d4bb'); g = []; n = 26; ys = np.linspace(0, h, 14)
    def fn(u, v): th = u * 2 * np.pi; R = r * (1.1 - .1 * np.minimum(v * 5, 1)); return np.stack([x + np.sin(th) * R, v * h, z + np.cos(th) * R], 1)
    g.append(sheet(fn, 32, 26, lambda u, v, p: c * (.74 + .4 * fbm(p * A(.7, 1.6, .7) + seed, 4)[:, None]) * (1 - .55 * ((np.abs((u * 8 % 1) - .5) < .05) & (np.abs((v * h / 5 % 1) - .5) < .12) if wins else u * 0))[:, None], (0, .95, 0), closed=True))
    def top(u, v): th = u * 2 * np.pi; prof = np.interp(v, [0, .3, .3001, 1], [r, r * 1.22, r * 1.22, r * 1.2]); return np.stack([x + np.sin(th) * prof, h - .2 + v * r * .8, z + np.cos(th) * prof], 1)
    g.append(sheet(top, 24, 6, c * .92, (0, .95, 0), closed=True))
    for i in range(12): a = i / 12 * 6.28; g.append(xf(block((r * .32, r * .34, r * .16), c * .95, r=.03, sub=1), (x + np.sin(a) * r * 1.16, h + r * .75, z + np.cos(a) * r * 1.16), a))
    def rf(u, v): th = u * 2 * np.pi; R = r * 1.12 * (1 - v) ** 1.12; return np.stack([x + np.sin(th) * R, h + r * .5 + v * r * 2 * cone, z + np.cos(th) * R], 1)
    if cone: g.append(sheet(rf, 20, 6, lambda u, v, p: roof * (.72 + .5 * fbm(p * A(2, 3, 2), 3)[:, None]) * (1 - .18 * ((v * 14 % 1) < .2))[:, None], (0, .7, 0), closed=True)); t = h + r * .5 + r * 2 * cone; g.append(tube([A(x, t - .3, z), A(x, t + r * .8, z)], [.12, .04], 5, GOLD, M_GOLD)); g.append(sheet(lambda u, v: np.stack([x + u * r * 1.3, t + r * .75 - v * r * .42 * (1 - u * .5) + .18 * np.sin(u * 6) * u, z + .3 * np.sin(u * 5)], 1), 14, 5, ROYAL * 1.1))
    return join(g)


def castle():
    g = []; c = hexc('dccfb4')
    T = [(-19, 0, 3.4, 15, 1.4), (19, 1, 3.4, 15, 1.4), (-9.5, 5, 2.6, 13, 0), (9.5, 5, 2.6, 13, 0), (-3.6, 6, 2.2, 12, 1.5), (3.6, 6, 2.2, 12, 1.5), (0, -10, 5.4, 30, 1.6), (-9, -9, 3.2, 24, 1.7), (9.5, -11, 3.6, 22, 1.6), (-4, -4, 2., 27, 2.), (5, -5, 1.8, 24, 2.1), (-15, -14, 3, 18, 1.5), (16, -15, 3, 19, 1.5)]
    for i, (x, z, r, h, k) in enumerate(T): g.append(tower(x, z, r, h, k, i))
    P = [(-19, 0), (-9.5, 5), (-3.6, 6), (3.6, 6), (9.5, 5), (19, 1), (16, -15), (-15, -14), (-19, 0)]
    for (x0, z0), (x1, z1) in zip(P[:-1], P[1:]):
        L = np.hypot(x1 - x0, z1 - z0); a = np.arctan2(-(z1 - z0), x1 - x0); b = block((L, 9.5, 1.4), c, r=.05, jit=.02, sub=6); b['c'] = b['c'] * (.74 + .4 * fbm(b['v'] * A(.6, 1.5, .6), 4)[:, None]); g.append(xf(b, ((x0 + x1) / 2, 4.7, (z0 + z1) / 2), a))
        for i in range(int(L / 1.7)): t = (i + .5) * 1.7 / L; g.append(xf(block((.95, 1., .6), c, r=.04, sub=1), (x0 + (x1 - x0) * t, 9.9, z0 + (z1 - z0) * t), a))
    k = block((17, 17, 10), c, r=.1, jit=.03, sub=10); k['c'] = k['c'] * (.74 + .4 * fbm(k['v'] * A(.6, 1.2, .6), 4)[:, None]) * (1 - .5 * ((np.abs((k['v'][:, 0] / 2.6 % 1) - .5) < .13) & (np.abs((k['v'][:, 1] / 5 % 1) - .5) < .2)))[:, None]; g.append(xf(k, (0, 8.5, -9)))
    v = np.array([[-8.9, 17, -3.6], [8.9, 17, -3.6], [8.9, 17, -14.4], [-8.9, 17, -14.4], [-7, 23, -9], [7, 23, -9]], float); f = np.array([[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]]); v2 = v[f].reshape(-1, 3); f2 = np.arange(18).reshape(-1, 3); g.append(geo(v2, f2, smooth_normals(v2, f2), SLATE * .9, (0, .7, 0))); return join(g)


def windmill():
    c = hexc('efe4cc'); g = []
    def bd(u, v): th = u * 2 * np.pi; R = 2.7 - 1.05 * v; return np.stack([np.sin(th) * R, v * 8, np.cos(th) * R], 1)
    g.append(sheet(bd, 40, 40, lambda u, v, p: np.where((v < .16)[:, None], STONE[0], c) * (.78 + .34 * fbm(p * 1.6, 4)[:, None]) * (1 - .7 * ((np.abs(u * 4 % 1 - .5) < .07) & (np.abs(v * 3 % 1 - .5) < .14)))[:, None], (0, .95, 0), closed=True)); g.append(sheet(lambda u, v: np.stack([np.sin(u * 6.2832) * 1.95 * (1 - v) ** .7, 7.9 + v * 2.3, np.cos(u * 6.2832) * 1.95 * (1 - v) ** .7], 1), 36, 12, lambda u, v, p: hexc('8f3f2c') * (.7 + .5 * fbm(p * 3, 3)[:, None]), (0, .85, 0), closed=True))
    for k in range(4):
        a = k * np.pi / 2 + .42; e = A(np.cos(a), np.sin(a), 0); o = A(0, 8.5, 2.25); s = A(-e[1], e[0], 0); g.append(timber(o, o + e * 6, .2, .16, k, up=(0, 0, 1)))
        for i in range(11): q = o + e * (1.1 + i * .48); g.append(timber(q, q + s * 1.35, .06, .05, i, up=(0, 0, 1)))
        for w in (.7, 1.35): g.append(timber(o + e * 1 + s * w, o + e * 6 + s * w, .06, .05, 9, up=(0, 0, 1)))
        g.append(sheet(lambda u, v: o + np.outer(1.1 + u * 4.8, e) + np.outer(.08 + v * 1.2, s) + np.outer(.05 + .1 * np.sin(v * 3.1), A(0, 0, 1)), 12, 6, lambda u, v, p: CREAM * (.85 + .2 * fbm(p * 3, 2)[:, None])))
    g.append(tube([A(0, 8.5, 1), A(0, 8.5, 2.5)], [.22, .2], 9, WOOD)); return join(g)


def cottage(seed=0):
    g = []; w = block((5, 2.5, 3.6), hexc('eadfc6'), r=.05, jit=.02, sub=12); w['c'] = w['c'] * (.8 + .3 * fbm(w['v'] * 2, 3)[:, None]); g.append(xf(w, (0, 1.25, 0)))
    for x in (-2.45, -.9, .9, 2.45): g.append(timber((x, 0, 1.83), (x, 2.5, 1.83), .17, .1, x))
    for y in (1.3, 2.45): g.append(timber((-2.5, y, 1.84), (2.5, y, 1.84), .15, .1, y))
    g.append(timber((-2.4, 1.35, 1.84), (-1, 2.4, 1.84), .13, .08, 4)); g.append(xf(block((.95, 1.9, .1), WOOD * .8, r=.02), (0, .95, 1.86)))
    for s in (-1, 1): g.append(sheet(lambda u, v: np.stack([(u - .5) * (6 + .2 * v), 4.55 - v * 2.45 + .12 * np.sin(v * 3.1), s * (.02 + v * 2.55 + .12 * np.sin(v * 3.1))], 1), 40, 18, lambda u, v, p: THATCH * (.6 + .7 * fbm(np.stack([u * 60, v * 5, u * 0], 1), 3)[:, None]), (0, 1, 0), flip=s < 0))
    for s in (-1, 1): v = np.array([[s * 2.5, 2.5, -1.8], [s * 2.5, 2.5, 1.8], [s * 2.5, 4.4, 0.]]); f = np.array([[0, 1, 2]]); g.append(geo(v, f, np.tile([[s, 0, 0]], (3, 1)), hexc('e2d5b8')))
    g.append(xf(stone((.8, 2.8, .8), 3, .05, .02), (1.7, 4, -.5))); return join(g)


def chest():
    g = [xf(block((.86, .4, .54), hexc('6e4426'), r=.02, sub=5), (0, .2, 0))]; g.append(sculpt(lambda p: np.maximum(np.maximum(np.hypot(p[:, 1], p[:, 2]) - .27, -p[:, 1]), np.abs(p[:, 0]) - .43), (-.45, 0, -.3), (.45, .3, .3), .02, lambda p, n: hexc('6e4426') * (.7 + .6 * fbm(p * A(5, 20, 20), 3)[:, None]), (0, .7, 0), .5, Frame(A(0, .41, 0), A(0, 1, 0))))
    for x in (-.34, 0, .34): g.append(xf(sculpt(lambda p: np.maximum(np.maximum(smax(np.hypot(p[:, 1] - .41, p[:, 2]) - .29, -1 + 0 * p[:, 1], .01), .41 - p[:, 1]), np.abs(p[:, 0]) - .035), (-.04, .4, -.31), (.04, .72, .31), .016, GOLD, M_GOLD, .5), (x, 0, 0))); g.append(xf(block((.07, .42, .58), GOLD, M_GOLD, .01, .001, 2), (x, .2, 0)))
    g.append(xf(block((.16, .2, .06), GOLD, M_GOLD, .02, .001, 2), (0, .4, .3))); return join(g)


def leaf_texture(path, S=512):
    from PIL import Image, ImageDraw, ImageFilter
    rg = np.random.default_rng(1); im = Image.new('LA', (S, S), (150, 0))
    for i in range(125):
        a = rg.random() * 6.28; r = rg.random() ** .6 * S * .37; x = S / 2 + np.cos(a) * r; y = S / 2 + np.sin(a) * r; L = S * rg.uniform(.085, .13); d = a + rg.normal() * .7; sh = int(np.clip(118 + i * .95 + rg.normal() * 14, 90, 255)); lay = Image.new('LA', (S, S), (sh, 0)); dr = ImageDraw.Draw(lay); t = np.linspace(0, np.pi, 12); w = L * .36
        px = np.concatenate([np.linspace(-1, 1, 12) * L, np.linspace(1, -1, 12) * L]); py = np.concatenate([np.sin(t) * w, -np.sin(t) * w]); X = x + px * np.cos(d) - py * np.sin(d); Y = y + px * np.sin(d) + py * np.cos(d); dr.polygon(list(zip(X, Y)), fill=(sh, 255)); dr.line([(x - np.cos(d) * L, y - np.sin(d) * L), (x + np.cos(d) * L, y + np.sin(d) * L)], fill=(int(sh * .78), 255), width=2); im = Image.alpha_composite(im.convert('RGBA'), lay.convert('RGBA')).convert('LA')
    im.convert('RGBA').save(path)



def fence(L=3., seed=0, broken=False):
    """split-rail fence panel"""
    rg = np.random.default_rng(seed); g = []; J = lambda k=.03: rg.normal(size=3) * k
    for x in (-L / 2, 0): g.append(timber(A(x, -.2, 0) + J(.02), A(x, 1.02 + rg.uniform(-.06, .08), 0) + J(.03), .12, .1, seed + x))
    for y in (.42, .82):
        if broken and y > .5: g.append(timber(A(-L / 2 - .1, y, .05), A(L * .1, .1, .32), .085, .06, seed + y)); continue
        g.append(timber(A(-L / 2 - .12, y, .06) + J(), A(L / 2 + .12, y + rg.uniform(-.04, .04), .06) + J(), .09, .06, seed + y))
    return join(g)


def scarecrow():
    g = [timber((0, -.2, 0), (0, 2.1, 0), .08, .08, 1), timber((-.85, 1.5, 0), (.85, 1.56, 0), .06, .06, 2)]; rg = np.random.default_rng(3); cloth_ = lambda c: (lambda u, v, p: hexc(c) * (.7 + .5 * fbm(p * 9, 3)[:, None]))
    g.append(sheet(lambda u, v: np.stack([np.sin(u * 6.2832) * (.2 + .13 * v + .02 * np.sin(u * 40)), 1.62 - v * .95 - .06 * np.sin(u * 19) * v, np.cos(u * 6.2832) * (.13 + .12 * v)], 1), 40, 14, cloth_('6d5a3e'), closed=True))
    for s in (-1, 1): g.append(sheet(lambda u, v: np.stack([s * (.15 + v * .62), 1.55 + np.cos(u * 6.2832) * (.085 + .03 * v) - .03 * v, np.sin(u * 6.2832) * (.085 + .03 * v)], 1), 18, 8, cloth_('7a6647'), closed=True, flip=s > 0))
    g.append(sculpt(lambda p: ell(p, (.13, .16, .13)) + .012 * np.sin(p[:, 1] * 60), (-.16, -.2, -.16), (.16, .2, .16), .02, lambda p, n: hexc('b79c68') * (.7 + .5 * fbm(p * 12, 3)[:, None]), (0, .95, 0), .5, Frame(A(0, 1.82, .02), A(0, 2.8, .1)))); H = Frame(A(0, 1.93, .02), A(.06, 2.9, .1))
    g.append(sculpt(lambda p: smin(np.maximum(np.abs(p[:, 1] + .1 * np.hypot(p[:, 0], p[:, 2])) - .01, np.hypot(p[:, 0], p[:, 2]) - .29), np.maximum(ell(p, (.13, .15, .13)), -p[:, 1]), .02), (-.32, -.08, -.32), (.32, .17, .32), .018, lambda p, n: hexc('a98c50') * (.6 + .6 * fbm(p * 14, 3)[:, None]), (0, .9, 0), .5, H)); straw = []
    for i in range(70): s = rg.choice([-1, 1]); a = A(s * .76, 1.55, 0); straw.append(tube([a, a + A(s * rg.uniform(.06, .2), rg.uniform(-.14, .06), rg.uniform(-.1, .1))], [.006, .002], 3, hexc('d6b661') * rg.uniform(.7, 1.1)))
    return join(g + straw)


def bush(seed=0, R=.9, pal=('3f5f26', '7f9f3c'), k=420):
    """hawthorn: a few crooked stems and layered leaf clumps"""
    rg = np.random.default_rng(seed); st = []; C = []
    for i in range(7): a = i / 7 * 6.28 + rg.uniform(-.3, .3); e = A(np.cos(a) * R * .62, R * rg.uniform(.7, 1.1), np.sin(a) * R * .62); st.append(tube([A(np.cos(a) * .08, -.05, np.sin(a) * .08), e * A(.5, .55, .5) + rg.normal(size=3) * .05, e], [.045, .03, .012], 6, hexc('6a5742'))); C.append(e)
    C = np.array(C + [A(0, R * 1.1, 0)]); b = C[rg.integers(0, len(C), k)]; d = norm(rg.normal(size=(k, 3))); P = b + d * R * .42 * rg.uniform(.6, 1, (k, 1)); P[:, 1] = np.maximum(P[:, 1], .1); c = A(0, R * .75, 0); return join(st), canopy(P, norm((P - c) + d * .3), .42, rg, pal, c, R * 2)


def props():
    o1, l1 = oak(1); o2, l2 = oak(9, 5.4, 3., .34, 1500, .95, ('5d7f2c', 'a3b445')); p, pl = poplar(); gt, iv = gate(); h1, hl1 = bush(1); h2, hl2 = bush(4, 1.15, ('46682a', '8fa840'), 520)
    return dict(oakA=o1, oakA_leaf=l1, oakB=o2, oakB_leaf=l2, poplar=p, poplar_leaf=pl, gate=gt, gate_leaf=iv, bushA=h1, bushA_leaf=hl1, bushB=h2, bushB_leaf=hl2, rock0=rock(0), rock1=rock(2), rock2=rock(4), wallA=wall(3, .72, 1), wallB=wall(3, .72, 2), wallC=wall(3, .78, 3, .9),
                fenceA=fence(3, 1), fenceB=fence(3, 2), fenceC=fence(3, 3, True), banner=banner(), stook=stook(), stook1=stook(5), cart=cart(), shrine=shrine(), flag0=flag(0), flag1=flag(2), flag2=flag(4), scarecrow=scarecrow(), chest=chest(), castle=castle(), windmill=windmill(), cottage=cottage())


FAR = {'castle', 'windmill', 'cottage'}


def job(a):
    name, g = a; fd = os.dup(1); os.dup2(os.open(os.devnull, os.O_WRONLY), 1)
    if 'ao' not in g: g = bake_ao(g, 6. if name in FAR else .7, 24, True, .45 if name in ('stook', 'stook1', 'cart', 'scarecrow') else 1.)
    os.dup2(fd, 1); return name, g


if __name__ == '__main__':
    import os, sys, time
    from concurrent.futures import ProcessPoolExecutor
    from forge import pack
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/world'; os.makedirs(out, exist_ok=True); t = time.time(); W = props(); arr, meta = {}, {}
    with ProcessPoolExecutor(3) as ex: res = dict(ex.map(job, W.items()))
    for k, g in res.items():
        lo, hi = g['v'].min(0), g['v'].max(0); n = len(g['v']); q = lambda x, s: np.round(np.clip(x, -1 if s == 127 else 0, 1) * s)
        arr[k + '.pos'] = np.column_stack([q((g['v'] - lo) / (hi - lo + 1e-9), 65535), np.zeros(n)]).astype(np.uint16); arr[k + '.nor'] = np.column_stack([q(g['n'], 127), np.zeros(n)]).astype(np.int8); arr[k + '.col'] = np.column_stack([q(g['c'], 255), q(g['ao'], 255)]).astype(np.uint8); arr[k + '.mat'] = np.column_stack([q(g['m'], 255), np.zeros(n)]).astype(np.uint8)
        if k.endswith('_leaf'): arr[k + '.uv'] = q(g['uv'], 65535).astype(np.uint16)
        arr[k + '.idx'] = g['f'].ravel().astype(np.uint16 if n < 65536 else np.uint32); meta[k] = dict(lo=lo.round(4).tolist(), hi=hi.round(4).tolist())
    pack(f'{out}/props.bin', dict(props=meta), **arr); leaf_texture(f'{out}/leaf.png', 512); print('props', os.path.getsize(f'{out}/props.bin') // 1024, 'KB', sum(len(g['f']) for g in res.values()), 'tris', round(time.time() - t), 's')
