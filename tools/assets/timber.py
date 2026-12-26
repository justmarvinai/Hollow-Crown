"""Trees of a high forest, and what grows under them. The camera looks down from eleven metres, so what counts is the foot of a tree: roots, bark, moss. Crowns are mostly there for their shadow.

bole() makes a trunk with ridged bark and roots, tall() a whole tree: (wood, leaves, leaves for the shadow).
"""
import numpy as np
from kit import A, fbm, geo, hexc, join, norm, sculpt, smin, smooth_normals, tube, xf
from world import canopy

MOSSY = hexc('6f8a2e')
KIND = dict(
    roakA=dict(seed=31, H=12.0, r=.60, base=4.2, wide=4.4, limbs=6, bark='6f5a44', rough=.075, roots=6, flare=1.15, cards=860, leaf=1.35, pal=('3f6a22', '8fae3a'), bend=.16, up=.30),
    roakB=dict(seed=52, H=11.0, r=.50, base=3.8, wide=4.1, limbs=5, bark='75614b', rough=.07, roots=5, flare=1.0, cards=760, leaf=1.3, pal=('44702a', '93b344'), bend=.20, up=.26),
    roakC=dict(seed=77, H=12.5, r=.72, base=4.4, wide=4.8, limbs=7, bark='66533f', rough=.085, roots=7, flare=1.3, cards=940, leaf=1.4, pal=('3a6420', '86a636'), bend=.14, up=.32),
    beechA=dict(seed=11, H=14.0, r=.52, base=5.6, wide=3.7, limbs=8, bark='a8a390', rough=.012, roots=8, flare=1.25, cards=820, leaf=1.25, pal=('5a8a2c', 'b4cc55'), bend=.07, up=.62),
    beechB=dict(seed=23, H=13.0, r=.46, base=5.2, wide=3.5, limbs=7, bark='b0aa98', rough=.012, roots=7, flare=1.1, cards=740, leaf=1.2, pal=('5f9030', 'bcd35e'), bend=.09, up=.62),
    birchA=dict(seed=5, H=9.5, r=.17, base=3.4, wide=1.9, limbs=9, bark='e6e2d6', rough=.006, roots=4, flare=.7, cards=420, leaf=.95, pal=('6f9f36', 'c3d568'), bend=.10, up=.75),
    birchB=dict(seed=8, H=9.0, r=.15, base=3.1, wide=1.8, limbs=8, bark='ddd9cb', rough=.006, roots=4, flare=.7, cards=380, leaf=.9, pal=('74a43a', 'c8da70'), bend=.13, up=.75),
)


def bark_of(K, kind):
    c = hexc(K['bark'])
    def f(v, cav=None):
        if kind[:5] == 'birch':
            t = fbm(v * A(3, 11, 3) + K['seed'], 3); b = fbm(v * A(9, 34, 9) + 7, 2); dark = np.clip((b - .60) * 14, 0, 1) * np.clip((t - .38) * 6, 0, 1) + np.clip(.75 - v[:, 1] * 1.2, 0, 1) * np.clip((t - .3) * 5, 0, 1); dark = np.clip(dark, 0, .92)[:, None]
            return c * (.86 + .2 * t[:, None]) * (1 - dark) + hexc('2e2822') * dark
        k = fbm(v * (A(7, 1.5, 7) if kind[0] == 'r' else A(2.2, 1.1, 2.2)) + K['seed'], 4)[:, None]; o = c * ((.42 + .95 * k) if kind[0] == 'r' else (.74 + .46 * k))
        if kind[0] == 'b': o = o * (1 - .22 * np.clip((fbm(v * A(1.2, 9, 1.2) + 3, 2)[:, None] - .55) * 6, 0, 1))
        return o
    return f


def bole(pts, rad, sides, bark, rough=.07, roots=6, flare=1.1, seed=0, moss=1., ground=0.):
    """a trunk: rings along a path, pushed out by ridges of bark and, at the foot, by roots"""
    pts = np.asarray(pts, float); k = len(pts); T = norm(np.gradient(pts, axis=0)); x = norm(np.cross(T[0], A(0, 0, 1))); V = []; Rn = []
    for i in range(k):
        x = norm(x - T[i] * (x @ T[i])); y = np.cross(T[i], x); a = np.linspace(0, 2 * np.pi, sides, endpoint=False); d = np.outer(np.cos(a), x) + np.outer(np.sin(a), y); h = max(pts[i][1] - ground, 0)
        lobe = (.5 + .5 * np.cos(a * roots + seed + np.sin(a * 2 + seed) * .8)) ** 1.6; r = rad[i] * (1 + flare * np.exp(-h * 3.4) * lobe + .22 * flare * np.exp(-h * 2.0)); q = d * 3.1 + A(0, h * .55, 0) + seed; r = r * (1 + rough * 2.4 * (fbm(q * A(2.6, 1, 2.6), 3) - .5) * 2)
        V.append(pts[i] + d * r[:, None]); Rn.append(d)
    v = np.concatenate(V); f = []; i = np.arange(k * sides).reshape(k, sides); j = np.roll(i, -1, 1); f = np.concatenate([np.stack([i[:-1], j[1:], j[:-1]], -1).reshape(-1, 3), np.stack([i[:-1], i[1:], j[1:]], -1).reshape(-1, 3)]); n = smooth_normals(v, f)
    if (n * np.concatenate(Rn)).sum() < 0: f = f[:, ::-1]; n = -n
    c = bark(v); h = np.clip(v[:, 1] - ground, 0, 99); m = np.clip((fbm(v * 1.7 + seed * 3, 3) - .40 + .34 * np.exp(-h * 1.1) + .18 * np.clip(n[:, 1], 0, 1)) * 5, 0, 1) * np.clip(1.25 - h * .30, 0, 1) * moss; g = MOSSY * (.55 + .8 * fbm(v * 14, 3)[:, None]); c = c * (1 - .85 * m[:, None]) + g * .85 * m[:, None]
    o = geo(v, f, n, np.clip(c, 0, 1), (0, .9, 0)); o['ao'] = np.clip(.38 + h * .75, .38, 1) * np.clip(.78 + .44 * (fbm(v * A(7, 1.5, 7) + seed, 3) - .3), .6, 1); return o


def tall(kind):
    K = KIND[kind]; rg = np.random.default_rng(K['seed']); H, R = K['H'], K['r']; bark = bark_of(K, kind); parts, tips = [], []; Y = A(0, 1, 0)
    def limb(p, d, L, r, depth):
        n = 6; pts = [p]; q = p.copy(); dd = d.copy()
        for i in range(n - 1): dd = norm(dd + rg.normal(size=3) * K['bend'] + Y * .05); q = q + dd * L / (n - 1); pts.append(q.copy())
        t = tube(pts, np.linspace(r, r * .5, n), [7, 5, 4][depth], lambda v: bark(v)); t['ao'] = np.full(len(t['v']), .82); parts.append(t); tips.extend(pts[2 if depth else 3:])
        if depth == 1: return
        for i in range([4, 3][depth]): t = rg.uniform(.45, 1); o = pts[min(n - 1, int(t * (n - 1)))]; a = rg.uniform(0, 6.283); limb(o, norm(dd * .7 + A(np.cos(a), .25, np.sin(a)) * .8), L * rg.uniform(.45, .65), r * .5, depth + 1)
    lean = rg.normal(size=2) * (0. if K.get('still') else .05 if kind[0] == 'r' else .03); ys = np.concatenate([[-.25, 0, .12, .28, .5, .8, 1.2, 1.7], np.linspace(2.4, H * .72, 8)]); wob = rg.uniform(0, 6, 2); amp = 0. if K.get('still') else .16 if kind[0] == 'r' else .06 if kind[:2] == 'be' else .1
    P = np.stack([lean[0] * ys + amp * (np.sin(ys * .55 + wob[0]) - np.sin(wob[0])), ys, lean[1] * ys + amp * (np.sin(ys * .5 + wob[1]) - np.sin(wob[1]))], 1); rad = R * np.interp(ys, [0, K['base'], H * .72], [1, .78, .30]); trunk = (bole(P, rad, 20 if R > .3 else 12, bark, K['rough'], K['roots'], K['flare'], K['seed'], 1. if kind[0] == 'r' else .55))
    for i in range(K['limbs']): h = K['base'] + (H * .72 - K['base']) * (i / (K['limbs'] - 1)) ** .9; o = np.array([np.interp(h, ys, P[:, j]) for j in range(3)]); a = i * 2.4 + rg.uniform(-.4, .4); k = 1 - .5 * i / K['limbs']; limb(o, norm(A(np.cos(a), K['up'], np.sin(a))), K['wide'] * k * rg.uniform(.75, .95), R * .42 * k, 0)
    T = np.array(tips); top = np.array([np.interp(H * .72, ys, P[:, j]) for j in range(3)]); T = np.vstack([T, [top + A(rg.normal() * .5, rg.uniform(0, H * .2), rg.normal() * .5) for _ in range(8)]]); c = A(P[-1][0], (K['base'] + H) * .5, P[-1][2])
    def crown(n, leaf, spread):
        b = T[rg.integers(0, len(T), n)]; d = norm(rg.normal(size=(n, 3)) + Y * .25); Q = b + d * rg.uniform(.15, 1, (n, 1)) ** .6 * spread; e = Q - c; e[:, [0, 2]] *= np.minimum(1, K['wide'] * 1.06 / (np.hypot(e[:, 0], e[:, 2]) + 1e-6))[:, None]; Q = c + e; Q[:, 1] = np.clip(Q[:, 1], K['base'] - .5, H); out = norm(e / A(K['wide'], H * .3, K['wide']) + d * .5)
        g = canopy(Q, out, leaf, rg, K['pal'], c, H - K['base']); q = np.linalg.norm(e / A(K['wide'], (H - K['base']) * .55, K['wide']), axis=1); g['ao'] = np.repeat(np.clip(.30 + .7 * q ** 1.5, .28, 1), 4); return g
    return {'': trunk, '_limb': join_ao(parts), '_leaf': crown(K['cards'], K['leaf'], K['wide'] * .30), '_dim_leaf': crown(int(K['cards'] * .17), K['leaf'] * 1.22, K['wide'] * .34)}


def join_ao(gs):
    o = join(gs); o['ao'] = np.concatenate([g.get('ao', np.ones(len(g['v']))) for g in gs]); return o


def stems(seed, n, H, R, spread, bark, pal, cards, leaf, lo=.25, sides=5, gloss=.75):
    """hazel, holly and what else grows from the root in many rods"""
    rg = np.random.default_rng(seed); parts, T = [], []
    for i in range(n):
        a = i / n * 6.283 + rg.uniform(-.4, .4); e = A(np.cos(a), 0, np.sin(a)); h = H * rg.uniform(.7, 1.05); w = spread * rg.uniform(.6, 1.05); pts = [e * .06 - A(0, .06, 0), e * w * .22 + A(0, h * .33, 0), e * w * .58 + A(0, h * .68, 0), e * w + A(0, h * .92, 0)]; g = tube(pts, [R, R * .8, R * .55, R * .2], sides, lambda v: hexc(bark) * (.6 + .7 * fbm(v * A(12, 4, 12), 2)[:, None])); g['ao'] = np.clip(.4 + g['v'][:, 1] * .8, .4, 1); parts.append(g)
        for t in np.linspace(lo, 1, 7): T.append(np.array([np.interp(t * 3, range(4), np.array(pts)[:, j]) for j in range(3)]))
    T = np.array(T); b = T[rg.integers(0, len(T), cards)]; d = norm(rg.normal(size=(cards, 3)) + A(0, .4, 0)); Q = b + d * rg.uniform(.1, 1, (cards, 1)) * spread * .36; Q[:, 1] = np.maximum(Q[:, 1], .12); c = A(0, H * .5, 0); g = canopy(Q, norm((Q - c) / A(spread, H * .55, spread) + d * .6 + A(0, .35, 0)), leaf, rg, pal, c, H * 1.2); q = np.linalg.norm((Q - c) / A(spread * 1.1, H * .55, spread * 1.1), axis=1); g['ao'] = np.repeat(np.clip(.32 + .68 * q ** 1.4, .3, 1), 4); g['m'][:, 1] = gloss
    return join_ao(parts), g


def berries(g, Q, r, col, seed=0): return g


def mossy(size, seed, vox=.05, moss=.7, cut=5, keep=.25, col='8d8879'):
    """a boulder that has lain in a wood for a long time"""
    rg = np.random.default_rng(seed); s = np.asarray(size, float) / 2; N = norm(rg.normal(size=(cut + 5, 3)) * A(1, .8, 1)); D = rg.uniform(.74, 1.0, cut + 5); o = rg.uniform(0, 50, 3)
    def f(p):
        q = p / s; d = np.linalg.norm(q, axis=1) - 1
        for n, k in zip(N, D): d = np.maximum(d, q @ n - k)
        return d * s.min() + (fbm(p * 2.1 + o, 3) - .5) * .16 * s.min() + (fbm(p * 7 + o, 2) - .5) * .05
    def c(p, n):
        k = fbm(p * 5 + o, 4)[:, None]; b = hexc(col) * (.62 + .66 * k); m = np.clip((n[:, 1] - .18) * 1.7 + (fbm(p * 2.6 + o, 3) - .5) * 3.2, 0, 1) * moss; l = np.clip((fbm(p * 9 + o * 2, 2) - .66) * 12, 0, 1)[:, None] * .5; b = b * (1 - l) + hexc('c9c6a8') * l; return np.clip(b * (1 - m[:, None]) + MOSSY * (.5 + .85 * fbm(p * 16, 3)[:, None]) * m[:, None], 0, 1)
    g = sculpt(f, -s * 1.15, s * 1.15, vox, c, (0, .92, 0), keep); g['v'] += A(0, s[1] * .52, 0); return g


def fallen(L, r, seed, bark='6a5742', rot=.5, roots=True):
    """a tree the wind took: lying along x, its root plate standing up at the left end"""
    rg = np.random.default_rng(seed); o = rg.uniform(0, 40, 3); b = lambda v: hexc(bark) * (.45 + .9 * fbm(v * A(1.5, 7, 7) + seed, 4)[:, None])
    def f(p):
        t = np.clip((p[:, 0] + L / 2) / L, 0, 1); R = r * (1 - .32 * t); cy = r * .82 + .05 * np.sin(p[:, 0] * .9); d = np.hypot(p[:, 1] - cy, p[:, 2] - .10 * np.sin(p[:, 0] * .7)) - R * (1 + .16 * (fbm(p * A(.8, 3.4, 3.4) + o, 3) - .5)); d = np.maximum(d, np.abs(p[:, 0]) - L / 2 - .1 * np.sin(p[:, 1] * 9 + p[:, 2] * 7)); hole = np.hypot(p[:, 1] - cy, p[:, 2]) - R * .62; d = np.maximum(d, -np.maximum(hole, L / 2 - .7 - p[:, 0]))
        if roots:
            q = p - A(-L / 2 + .1, r * 1.05, 0); a = np.arctan2(q[:, 1], q[:, 2]); m = np.hypot(q[:, 1], q[:, 2]); plate = np.maximum(m - r * (2.0 + .55 * np.cos(a * 7 + seed) + .3 * np.sin(a * 3)), np.abs(q[:, 0]) - .16 - .16 * np.clip(1 - m / (r * 2), 0, 1) - .10 * (fbm(p * 5 + o, 2) - .5)); d = smin(d, plate, .22)
        return d
    def c(p, n):
        m = np.clip((n[:, 1] - .1) * 1.6 + (fbm(p * 2.2 + o, 3) - .52) * 3.4, 0, 1) * rot; k = b(p); e = (p[:, 0] < -L / 2 + .34) & (np.hypot(p[:, 1] - r, p[:, 2]) > r * 1.05) & roots; k = np.where(e[:, None], hexc('6b4c34') * (.55 + .8 * fbm(p * 8, 3)[:, None]), k); en = (p[:, 0] > L / 2 - .7) & (np.abs(n[:, 0]) > .5); k = np.where(en[:, None], hexc('b48a5a') * (.6 + .6 * fbm(p * A(1, 14, 14), 2)[:, None]), k); return np.clip(k * (1 - m[:, None]) + MOSSY * (.5 + .85 * fbm(p * 15, 3)[:, None]) * m[:, None], 0, 1)
    h = r * 3.8 if roots else r * 2.1; return sculpt(f, (-L / 2 - .35, -.08, -r * 2.7), (L / 2 + .15, h, r * 2.7), .055, c, (0, .92, 0), .2)


def stub(r, h, seed, bark='6f5a44', cut=True):
    """what is left where a big tree was felled long ago"""
    o = np.random.default_rng(seed).uniform(0, 40, 3)
    def f(p):
        a = np.arctan2(p[:, 0], p[:, 2]); m = np.hypot(p[:, 0], p[:, 2]); R = r * (1 + 1.0 * np.exp(-np.maximum(p[:, 1], 0) * 4.2) * (.5 + .5 * np.cos(a * 6 + seed)) ** 1.5 + .12 * (fbm(p * A(4, 1.2, 4) + o, 3) - .5)); return np.maximum(m - R, np.maximum(p[:, 1] - h - (.07 * np.sin(p[:, 0] * 5) if cut else .28 * (fbm(p * A(5, .4, 5) + o, 2) - .5)), -p[:, 1] - .2)) * .8
    def c(p, n):
        m = np.hypot(p[:, 0], p[:, 2]); top = (n[:, 1] > .6) & (p[:, 1] > h * .6); w = hexc('b99567') * (.66 + .34 * np.sin(m * 90 + fbm(p * 3, 2) * 5))[:, None] * (.75 + .4 * fbm(p * 5, 3)[:, None]); k = np.where(top[:, None], w, hexc(bark) * (.45 + .9 * fbm(p * A(7, 1.6, 7) + seed, 4)[:, None])); q = np.clip((fbm(p * 2.4 + o, 3) - .5) * 4 + .25 + n[:, 1] * .4 - p[:, 1] * .4, 0, 1)[:, None] * .85; return np.clip(k * (1 - q) + MOSSY * (.5 + .85 * fbm(p * 15, 3)[:, None]) * q, 0, 1)
    return sculpt(f, (-r * 2.3, -.18, -r * 2.3), (r * 2.3, h + .25, r * 2.3), .05, c, (0, .92, 0), .22)


def hazel(k): return stems(60 + k, 9, 2.9 - .3 * k, .035, 1.35, '8a6f50', ('4f7f2c', 'a5c24e'), 230, .62)
def holly(k): return stems(80 + k, 5, 3.0 - .4 * k, .045, .85, '6f6a58', ('1f4a2a', '4f7f42'), 300, .46, .1, 5, .45)
