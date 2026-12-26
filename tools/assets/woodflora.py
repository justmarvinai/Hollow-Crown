"""Plants of the wood: bluebells, ferns, bracken, anemones, foxgloves. Made with the same tools as the meadow (flora.py), in a file of their own because nobody needs them before Hartwood.

Run: python woodflora.py [out dir]
"""
import os, sys
import numpy as np
from kit import A, hexc, norm
from forge import pack
from flora import Plant, arc, disc, grass, petal, stem

UP = A(0, 1, 0)


def frond(P, rg, o, d, L, W, droop, ca, cb, n, tip=.0):
    """a fern leaf: a rib with pinnae on both sides, longest a third of the way up"""
    lod = P.lod; p = arc(o, d, L, droop, 8); side = norm(np.cross(d * A(1, 0, 1) + A(1e-6, 0, 0), UP)); at = lambda t: np.array([np.interp(t * 8, range(9), p[:, j]) for j in range(3)]); h = max(p[:, 1].max(), .2)
    P.strip(p, np.full(9, .0045 if lod < 2 else .008) * np.linspace(1, .3, 9), side, np.column_stack([np.tile(ca * .8, (9, 1)), (np.linspace(0, 1, 9)) ** 1.4]))
    k = [n, n * 2 // 3, n // 2][lod]
    for i in range(k):
        t = .16 + .82 * (i + .5) / k; q = at(t); T = norm(at(min(t + .04, 1)) - at(t - .04)); w = W * np.sin(np.clip((t - .05) / .95, 0, 1) ** .62 * np.pi) ** .85 * (1 + tip * t); N = np.cross(side, T); N = N * np.sign(N[1] + 1e-6); c = ca * (1 - t) + cb * t; c = c * rg.uniform(.92, 1.08); sw = t ** 1.4
        for g in (-1, 1):
            e = norm(side * g + T * .42 - UP * .10); r = q + e * w; b = L / k * [.50, .52, .56][lod]; V = [q - T * b * .8, q + T * b * .7, r]
            if lod == 0: m = q + e * w * .55; V = [q - T * b * .75, q + T * b * .65, m - T * b * .62, m + T * b * .5, r]; P.add(V, [[0, 1, 3], [0, 3, 2], [2, 3, 4]], norm(N * .6 + UP * .5 + e * .2), np.array([[*(c * .86), sw]] * 2 + [[*c, sw]] * 2 + [[*(c * 1.12), sw]]))
            else: P.add(V, [[0, 1, 2]], norm(N * .6 + UP * .5 + e * .2), np.array([[*(c * .88), sw]] * 2 + [[*(c * 1.1), sw]]))


def wood(kind, seed, lod=0):
    rg = np.random.default_rng(seed); P = Plant(); P.lod = lod
    if kind == 'bell':
        gl = hexc('3f6a2c'); n = 3
        for i in range([7, 5, 3][lod]):
            a = i * 2.2 + rg.uniform(-.3, .3); d = A(np.cos(a), 0, np.sin(a)); L = rg.uniform(.22, .34); p = arc(d * .03, d * .55 + UP, L, 1.5, 4); t = np.linspace(0, 1, 5); P.strip(p, np.array([.007, .009, .0085, .006, 0]) * [1, 1.15, 1.6][lod], A(-np.sin(a), 0, np.cos(a)), np.column_stack([gl * (.7 + .5 * t[:, None]), t ** 1.6 * .6]), cup=.3)
        for i in range([n, n, 2][lod]):
            a = i * 2.1 + seed; lean = A(np.cos(a), 0, np.sin(a)); o = lean * .05; H = rg.uniform(.34, .46); p = arc(o, lean * .10 + UP, H, .15, 7); p[-3:] += lean * np.array([.010, .030, .062])[:, None] - UP * np.array([0, .008, .034])[:, None]; t = np.linspace(0, 1, 8); P.strip(p, np.full(8, .0032) * [1, 1.2, 1.7][lod], A(-np.sin(a), 0, np.cos(a)), np.column_stack([np.tile(hexc('5d6a4a'), (8, 1)) * (1 - t[:, None]) + hexc('5a4a8c') * t[:, None], t ** 1.5]))
            m = [8, 6, 4][lod]; c0, c1 = hexc('4a3cb0') * rg.uniform(.94, 1.08), hexc('8d7cf0') * rg.uniform(.94, 1.06)
            for k in range(m):
                u = .58 + .42 * (k + .5) / m; q = np.array([np.interp(u * 7, range(8), p[:, j]) for j in range(3)]); b = a + (k % 2 - .5) * 1.3; e = A(np.cos(b), 0, np.sin(b)); q = q + e * .016 - UP * .006; ax = norm(-UP + e * .35); s = 1.15 - .35 * (u - .58) / .42; x = norm(np.cross(ax, UP + e)); y = np.cross(ax, x); L = .034 * s
                if lod == 2: P.add([q + x * .010, q - x * .010, q + ax * L * 1.3 + x * .017, q + ax * L * 1.3 - x * .017], [[0, 1, 3], [0, 3, 2]], norm(e + UP * .7), np.array([[*c0, 1]] * 2 + [[*c1, 1]] * 2)); continue
                K = 5 if lod == 0 else 3; V, C = [], []; ring = ((0, .004, 0), (.5, .0088, .3), (.88, .0095, .8), (1.0, .0165, 1.)) if lod == 0 else ((0, .006, 0), (1.0, .015, 1.))
                for f_, r, mix in ring:
                    for j in range(K): h = j / K * 6.2832; V.append(q + ax * L * f_ + (np.cos(h) * x + np.sin(h) * y) * r * s); C.append([*(c0 * (1 - mix) + c1 * mix), 1])
                F = []
                for r in range(len(ring) - 1):
                    for j in range(K): a0, a1 = r * K + j, r * K + (j + 1) % K; F += [[a0, a1, a1 + K], [a0, a1 + K, a0 + K]]
                V = np.array(V); P.add(V, F, norm(V - (q + ax * L * .4) + UP * .012), np.array(C))
    elif kind == 'fern':
        n = [9, 8, 6][lod]; ca, cb = hexc('2f5a22'), hexc('7fae3e')
        for i in range(n): a = i / n * 6.283 + rg.uniform(-.25, .25); d = A(np.cos(a), 0, np.sin(a)); frond(P, rg, d * .04, d * rg.uniform(.42, .7) + UP, rg.uniform(.62, .86), rg.uniform(.115, .15), 1.45, ca * rg.uniform(.9, 1.1), cb * rg.uniform(.9, 1.1), 15)
    elif kind == 'brake':                                              # bracken: one stalk, then three flat fans
        ca, cb = hexc('3f6b25'), hexc('9cbb48')
        for i in range([3, 3, 2][lod]):
            a = i * 2.3 + seed; o = A(np.cos(a), 0, np.sin(a)) * .08; H = rg.uniform(.42, .66); p = arc(o, A(np.cos(a) * .2, 1, np.sin(a) * .2), H, .2, 4); P.strip(p, np.full(5, .007), A(-np.sin(a), 0, np.cos(a)), np.column_stack([np.tile(hexc('6f7a35'), (5, 1)), np.linspace(0, .5, 5)]))
            for j, (b, L) in enumerate(((0, .58), (1.15, .42), (-1.15, .42))): d = A(np.cos(a + b), .28, np.sin(a + b)); frond(P, rg, p[-1] - UP * .03 * j, d, L * rg.uniform(.9, 1.1), L * .36, .75, ca * rg.uniform(.92, 1.08), cb * rg.uniform(.92, 1.08), 11)
    elif kind == 'anem':
        for i in range([4, 3, 2][lod]):
            a = i * 1.9 + seed; o = A(np.cos(a), 0, np.sin(a)) * .06 * (i > 0); p, d = stem(P, o, UP + A(np.cos(a), 0, np.sin(a)) * .2, .15 * rg.uniform(.85, 1.15), .1, '6d7a42', .0026, 3); n = norm(d + A(np.cos(a) * .3, .3, .3)); x = norm(np.cross(n, A(.3, 0, 1))); z = np.cross(n, x)
            for k in range(3):
                t = k * 2.094 + a; e = np.cos(t) * x + np.sin(t) * z
                for g in ((-.5, 0, .5) if lod == 0 else (0,)): petal(P, p[2], norm(UP * .9 + e * .2), norm(e + np.cross(UP, e) * g), .062, .017 * (1 if lod == 0 else 2.0), .1, .35, hexc('36602a'), hexc('5f8f3a'), .3, 2, .6)
            for k in range(6): t = k * 1.0472; petal(P, p[-1], n, np.cos(t) * x + np.sin(t) * z, .036, .013, .28, .2, hexc('f3e9f0'), hexc('fffdf6'), .55, 2)
            disc(P, p[-1] + n * .004, n, .0085, .007, hexc('e8d04a'), 6)
    elif kind == 'fox':
        for i in range([7, 6, 4][lod]): a = i * 2.4; d = A(np.cos(a), 0, np.sin(a)); petal(P, d * .03, norm(UP + d * .1), norm(d + UP * .35), rg.uniform(.17, .24), .048, .2, .45, hexc('47652f'), hexc('7f9a52'), .25, 3, .3)
        for i in range([2, 2, 1][lod]):
            H = (.98, .70)[i]; o = A(.03 * i, 0, -.05 * i); lean = A(np.cos(seed + i * 2), 0, np.sin(seed + i * 2)); p = arc(o, UP + lean * .06, H, .06, 6); P.strip(p, np.linspace(.0075, .0035, 7), A(1, 0, 0), np.column_stack([np.tile(hexc('6f8248'), (7, 1)), np.linspace(0, 1, 7) ** 1.6])); m = [20, 13, 8][lod]; cc = (hexc('c03a8c'), hexc('efa0cf')) if seed % 2 else (hexc('a83aa8'), hexc('e6a4e0'))
            for k in range(m):
                u = .36 + .62 * k / m; q = np.array([np.interp(u * 6, range(7), p[:, j]) for j in range(3)]); b = np.arctan2(lean[2], lean[0]) + (k % 3 - 1) * .95 + rg.normal(0, .15); e = A(np.cos(b), 0, np.sin(b)); s = 1.15 - .85 * (u - .36) / .62; ax = norm(e * .8 - UP * .75); x = norm(np.cross(ax, UP)); y = np.cross(ax, x); L = .058 * s; K = 5 if lod == 0 else 3; ring = ((0, .006, 0), (.45, .015, .25), (1., .021, 1.)) if lod == 0 else ((0, .008, 0), (1., .023, 1.)); V, C = [], []
                for f_, r, mix in ring:
                    for j in range(K): h = j / K * 6.2832; V.append(q + ax * L * f_ + (np.cos(h) * x + np.sin(h) * y) * r * s * (1.3 if lod == 2 else 1)); C.append([*(cc[0] * (1 - mix) + cc[1] * mix), .9])
                F = []
                for r in range(len(ring) - 1):
                    for j in range(K): a0, a1 = r * K + j, r * K + (j + 1) % K; F += [[a0, a1, a1 + K], [a0, a1 + K, a0 + K]]
                V = np.array(V); P.add(V, F, norm(V - (q + ax * L * .4) + UP * .02), np.array(C))
    return P.out()


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/world'; M = {}
    for lod in range(3):
        for k in ('bell', 'fern', 'brake', 'anem', 'fox'):
            for j in (0, 1): M[f'{k}{j}@{lod}'] = wood(k, 30 + j * 7 + len(k), lod)
    arr = {}
    for k, g in M.items(): n = len(g['pos']); arr[k + '.pos'] = g['pos'].astype(np.float32); arr[k + '.nor'] = (np.column_stack([np.clip(g['nor'], -1, 1), np.zeros(n)]) * 127).round().astype(np.int8); arr[k + '.col'] = (np.clip(g['col'], 0, 1) * 255).round().astype(np.uint8); arr[k + '.idx'] = g['idx'].ravel().astype(np.uint16); print(k, n, 'v', len(g['idx']), 't', end='; ')
    pack(f'{out}/woodflora.bin', dict(plants=list(M)), **arr); print('\nwoodflora', os.path.getsize(f'{out}/woodflora.bin') // 1024, 'KB')
