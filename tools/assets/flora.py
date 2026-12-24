"""Meadow plants and barley. About 1.5 times life size, built petal by petal.

Vertex colour: grass stores (height along blade, tone, dryness, sway); flowers and barley store (r, g, b, sway).
Every plant exists three times: @0 for the title and close-ups, @1 for where you fight, @2 for further away. Fewer and
wider pieces, the same outline: at 20 metres a petal is three pixels long.
"""
import os, sys
import numpy as np
from kit import A, hexc, norm
from forge import pack


class Plant:
    lod = 0
    def __init__(s): s.v, s.f, s.n, s.c, s.o = [], [], [], [], 0

    def add(s, v, f, n, c):
        v = np.asarray(v, float); s.v.append(v); s.f.append(np.asarray(f, int) + s.o); s.n.append(np.broadcast_to(n, v.shape)); s.c.append(np.broadcast_to(c, (len(v), 4))); s.o += len(v)

    def strip(s, pts, w, side, c, up=.55, cup=0.):
        """leaf or blade along pts; normals lean toward the sky so fields shade softly"""
        pts = np.asarray(pts, float); k = len(pts); w = np.broadcast_to(w, (k,)); c = np.broadcast_to(c, (k, 4)); keep = 9 if s.lod == 0 else 3 if s.lod == 1 else 2
        if k > keep: q = np.unique(np.linspace(0, k - 1, keep).round().astype(int)); w = w[q] * (1.12 if s.lod == 1 else 1.35); pts, c, k = pts[q], c[q], len(q)
        T = norm(np.gradient(pts, axis=0)); S = norm(side - T * (T @ side)[:, None]); N = np.cross(S, T); N = N * np.sign(N[:, 1:2] + 1e-6); V, NN, C = [], [], []
        for i in range(k):
            for g in ((-1, 1) if w[i] > 1e-4 else (0,)): V.append(pts[i] + S[i] * w[i] * g + N[i] * cup * w[i]); NN.append(norm(N[i] * (1 - up) + S[i] * g * .45 + A(0, up, 0))); C.append(c[i])
        f = []; j = 0
        for i in range(k - 1):
            if w[i + 1] > 1e-4: f += [[j, j + 1, j + 3], [j, j + 3, j + 2]]; j += 2
            else: f.append([j, j + 1, j + 2])
        s.add(V, f, np.array(NN), np.array(C))

    def out(s): return dict(pos=np.concatenate(s.v), nor=np.concatenate(s.n), col=np.concatenate(s.c), idx=np.concatenate(s.f))


def arc(o, d, L, droop, k, bend=0.):
    p = [np.asarray(o, float)]; d = norm(np.asarray(d, float))
    for i in range(k): p.append(p[-1] + d * L / k); d = norm(d + A(0, -droop / k, 0) + bend / k * A(d[2], 0, -d[0]))
    return np.array(p)


def grass(seed, n, R, H, W, lean, droop, seg=3, dry=.0, heads=0, lod=0):
    rg = np.random.default_rng(seed); P = Plant(); P.lod = lod; Hm = H[1]
    for i in range(n):
        a = rg.uniform(0, 6.283); r = R * np.sqrt(rg.random()); o = A(np.cos(a) * r, -.015, np.sin(a) * r); b = a + rg.normal(0, .8); l = rg.uniform(*lean); h = rg.uniform(*H); p = arc(o, A(np.cos(b) * l, 1, np.sin(b) * l), h, droop * rg.uniform(.6, 1.3), seg, rg.normal(0, .3)); t = np.linspace(0, 1, seg + 1); w = rg.uniform(*W) * (1 - t ** 1.8) * (.7 + .6 * np.minimum(t * 3, 1) * .5); w[-1] = 0; tone = rg.random(); d = min(1, max(0, rg.normal(dry, .16)))
        if P.lod == 2 and i % 2: continue
        P.strip(p, w * (1.75 if P.lod == 2 else 1), A(-np.sin(b), .1, np.cos(b)), np.column_stack([t * h / Hm, np.full(seg + 1, tone), np.full(seg + 1, d), (p[:, 1] / Hm).clip(0) ** 1.5]))
    for i in range(heads):                                          # seed heads above the leaves
        a = rg.uniform(0, 6.283); o = A(np.cos(a) * R * .6, 0, np.sin(a) * R * .6); h = Hm * rg.uniform(1.15, 1.5); p = arc(o, A(np.cos(a) * .22, 1, np.sin(a) * .22), h, .35, 4); t = np.linspace(0, 1, 5); P.strip(p, np.full(5, .0022), A(-np.sin(a), 0, np.cos(a)), np.column_stack([t * .9 + .1, 0 * t + .8, 0 * t + .55, t ** 1.5 * 1.]))
        for k in range(9):
            if P.lod and k % (2 * P.lod): rg.uniform(); continue
            u = .72 + .3 * k / 9; q = p[0] + (p[-1] - p[0]) * u; q = np.array([np.interp(u * h, np.linspace(0, h, 5), p[:, j]) for j in range(3)]); e = rg.uniform(0, 6.283); P.strip([q, q + A(np.cos(e) * .012, .012, np.sin(e) * .012), q + A(np.cos(e) * .02, .03, np.sin(e) * .02)], [.002, .0042, 0], A(-np.sin(e), 0, np.cos(e)), A(1, .9, .8, 1))
    return P.out()


def petal(P, o, n, d, L, W, cup, curl, ca, cb, tip=.6, seg=3, sway=1., ruffle=0.):
    """one petal: d outward, n flower axis"""
    s = np.cross(n, d); V, C, N = [], [], []; ca, cb = np.asarray(ca), np.asarray(cb)
    if P.lod:                                                       # a kite, further away a plain triangle
        at = lambda t, j, w: (V.append(o + d * L * t + s * w * j + n * (cup * t - curl * t * t) * L), C.append([*(ca * (1 - t) + cb * t), sway]), N.append(norm(n * 1. - d * (cup - 2 * curl * t) * .6 - s * j * .35)))
        at(0, 0, 0)
        if P.lod == 1: [at(.66, j, W) for j in (-1, 1)]; [at(1, j, W * tip * .9) for j in (-1, 1)]; P.add(V, [[0, 1, 2], [1, 3, 4], [1, 4, 2]] if min(L, W) > .006 else [[0, 1, 2], [1, 3, 2]], np.array(N), np.array(C))
        else: [at(.94, j, W * 1.02) for j in (-1, 1)]; P.add(V, [[0, 1, 2]], np.array(N), np.array(C))
        return
    for i in range(seg + 1):
        t = i / seg; h = cup * t - curl * t * t; w = W * np.sin(np.clip(t * (1 - tip * .3) + .12, 0, 1) * np.pi) ** .7 if i < seg else W * tip
        for j in (-1, 0, 1): V.append(o + d * L * t * (1 - .08 * abs(j) * (t == 1)) + s * w * j + n * (h * L + abs(j) * w * .35 * cup + ruffle * L * np.sin(i * 2.3 + j * 2))); C.append([*(ca * (1 - t) + cb * t), sway]); N.append(norm(n * 1. - d * (cup - 2 * curl * t) * .6 - s * j * .35))
    f = []
    for i in range(seg):
        for j in range(2): a = i * 3 + j; f += [[a, a + 1, a + 4], [a, a + 4, a + 3]]
    P.add(V, f, np.array(N), np.array(C))


def disc(P, o, n, r, h, c, k=7, sway=1.):
    if P.lod: k = min(k, 5 if P.lod == 1 else 3); r = r * (1.05 if P.lod == 1 else 1.3)
    x = norm(np.cross(n, A(.3, .1, 1))); y = np.cross(n, x); a = np.arange(k) * 6.2832 / k; V = [o + n * h] + [o + r * (np.cos(t) * x + np.sin(t) * y) for t in a]; P.add(V, [[0, i + 1, (i + 1) % k + 1] for i in range(k)], np.array([n] + [norm(n * .6 + np.cos(t) * x + np.sin(t) * y) for t in a]), np.array([[*c, sway]] + [[*(np.asarray(c) * .7), sway]] * k))


def stem(P, o, d, L, droop, c, w=.0032, k=4, base=0.):
    p = arc(o, d, L, droop, k); t = np.linspace(0, 1, k + 1); col = np.column_stack([np.tile(hexc(c) * .8, (k + 1, 1)) * (.55 + .5 * t[:, None]), t ** 1.5]); P.strip(p, np.full(k + 1, w), A(1, 0, .3), col); P.lod or P.strip(p, np.full(k + 1, w), A(-.3, 0, 1), col); return p, norm(p[-1] - p[-2])


def leaves(P, rg, p, n, L, W, c, up=.6):
    for i in range(n):
        t = rg.uniform(.05, .65); o = p[0] + (p[-1] - p[0]) * t; a = rg.uniform(0, 6.283); q = arc(o, A(np.cos(a), up, np.sin(a)), L * rg.uniform(.6, 1.1) * (1 - t * .6), 1.3, 3)
        if i % (P.lod + 1): continue
        P.strip(q, np.array([.4, 1, .7, 0]) * W, A(-np.sin(a), 0, np.cos(a)), np.column_stack([np.tile(hexc(c), (4, 1)) * np.array([.55, .8, 1, 1.1])[:, None], np.full(4, t * .6)]))


def flower(kind, seed, lod=0):
    rg = np.random.default_rng(seed); P = Plant(); P.lod = lod; m = {'poppy': 3, 'corn': 3, 'daisy': 4, 'butter': 5, 'parsley': 1, 'clary': 2, 'wort': 4}[kind]
    for i in range(m):
        a = i * 6.283 / m + rg.uniform(-.7, .7); o = A(np.cos(a), 0, np.sin(a)) * rg.uniform(.02, .1); u = A(np.cos(a) * .3, 1, np.sin(a) * .3); y = rg.uniform(.7, 1.1)
        if kind == 'poppy':
            p, d = stem(P, o, u, .52 * y, .25, '6f8a42', .0034); leaves(P, rg, p, 4, .16, .013, '5d7d3a'); n = norm(d + A(0, .35, 0) + rg.normal(0, .22, 3)); x = norm(np.cross(n, A(.2, 0, 1))); z = np.cross(n, x); R = rg.uniform(.046, .06); up = rg.uniform(.35, .85)
            for k in range(5): t = k * 1.2566 + rg.uniform(-.1, .1); petal(P, p[-1] + n * .004 * (k % 2), n, np.cos(t) * x + np.sin(t) * z, R, R * .72, up, .28, hexc('6e0d0c'), hexc('e2341f') * rg.uniform(.9, 1.06), .75, 3, 1, .05)
            disc(P, p[-1] + n * .006, n, .011, .014, hexc('26301a'))
        elif kind == 'corn':
            p, d = stem(P, o, u, .46 * y, .2, '7f9a78', .0028); leaves(P, rg, p, 5, .17, .006, '7b9872'); n = norm(d + A(0, .6, 0)); x = norm(np.cross(n, A(.2, 0, 1))); z = np.cross(n, x); R = rg.uniform(.032, .042); disc(P, p[-1] - n * .012, -n, .011, .014, hexc('5b6c3c'), 6)
            for k in range(9): t = k * .698 + rg.uniform(-.1, .1); petal(P, p[-1], n, np.cos(t) * x + np.sin(t) * z, R, R * .3, .55, .1, hexc('2a3fa8'), hexc('4f7cf0'), 1.25, 2)
            disc(P, p[-1], n, .013, .014, hexc('4a2a8c'), 6)
        elif kind == 'daisy':
            p, d = stem(P, o, u, .40 * y, .15, '6c8b42', .0026); leaves(P, rg, p, 3, .1, .008, '587a36'); n = norm(d + A(0, .9, 0) + rg.normal(0, .15, 3)); x = norm(np.cross(n, A(.2, 0, 1))); z = np.cross(n, x); R = rg.uniform(.034, .043); up = rg.uniform(-.1, .25)
            for k in range(13): t = k * .4833; petal(P, p[-1], n, np.cos(t) * x + np.sin(t) * z, R, R * .15, up, .18, hexc('e3e1cf'), hexc('fffdf2'), .7, 1)
            disc(P, p[-1] + n * .002, n, .0125, .009, hexc('f2b51f'), 7)
        elif kind == 'butter':
            p, d = stem(P, o, u, .34 * y, .1, '6f9140', .0022); leaves(P, rg, p, 2, .1, .01, '557a33'); n = norm(d + A(0, .5, 0)); x = norm(np.cross(n, A(.2, 0, 1))); z = np.cross(n, x); R = rg.uniform(.018, .023)
            for k in range(5): t = k * 1.2566; petal(P, p[-1], n, np.cos(t) * x + np.sin(t) * z, R, R * .55, .6, .1, hexc('e2a80e'), hexc('ffe04a'), .8, 1)
        elif kind == 'parsley':
            p, d = stem(P, o * .3, A(np.cos(a) * .1, 1, np.sin(a) * .1), .78 * y, .05, '7f9a55', .0045, 5); leaves(P, rg, p, 7, .24, .022, '5f8440', .35); K = 9
            for k in range(K):
                t = k * 2.4; r = .075 * np.sqrt((k + .3) / K); e = p[-1] + A(np.cos(t) * r, .07 - .35 * r * r / .075, np.sin(t) * r); P.strip([p[-1], e], [.0014, .0012], A(-np.sin(t), 0, np.cos(t)), A(*hexc('86a05c'), 1))
                for j in range(0, 5, lod + 1): b = j * 1.2566 + k; q = e + A(np.cos(b) * .0125, .003 * (j % 2), np.sin(b) * .0125); disc(P, q, norm(A(np.cos(b) * .3, 1, np.sin(b) * .3)), .0115 * (1 + .28 * lod), .003, hexc('f8f6e6') * rg.uniform(.9, 1), 4)
        elif kind == 'clary':
            p, d = stem(P, o, u * A(.4, 1, .4), .5 * y, .05, '6d8748', .0034, 5); leaves(P, rg, p, 5, .13, .022, '5b7c3b', .3)
            for k in range(0, 20, lod + 1): t = .42 + .58 * k / 20; q = np.array([np.interp(t * 5, np.arange(6), p[:, j]) for j in range(3)]); b = k * 2.4; e = A(np.cos(b), .35, np.sin(b)); petal(P, q, norm(A(np.cos(b) * .5, 1, np.sin(b) * .5)), norm(e * A(1, 0, 1)), .024 * (1 + .3 * lod) * (1.15 - .7 * (t - .42) / .58), .0085 * (1 + .45 * lod), .5, .2, hexc('4a2f96'), hexc('9a78e6'), .8, 1)
        else:                                                         # crownwort: the wrong kind of beautiful
            p, d = stem(P, o, u, .30 * y, .12, '8a8a34', .0036); leaves(P, rg, p, 4, .13, .012, '7f8a30'); n = norm(d + A(0, .5, 0) + rg.normal(0, .15, 3)); x = norm(np.cross(n, A(.2, 0, 1))); z = np.cross(n, x); R = rg.uniform(.042, .054)
            for ring, (cnt, cup, sc) in enumerate(((6, .35, 1.), (5, .95, .72))):
                for k in range(cnt): t = (k + ring * .5) * 6.2832 / cnt; petal(P, p[-1] + n * .004 * ring, n, np.cos(t) * x + np.sin(t) * z, R * sc, R * .4 * sc, cup, .1, hexc('d9640a'), hexc('ffb420'), .45, 2)
            disc(P, p[-1] + n * .008, n, .012, .016, hexc('ffe27a'), 6)
    return P.out()


def barley(seed, n=8, R=.13, green=0., lod=0):
    rg = np.random.default_rng(seed); P = Plant(); P.lod = lod
    for i in range(n):
        a = rg.uniform(0, 6.283); o = A(np.cos(a), 0, np.sin(a)) * R * np.sqrt(rg.random()); h = rg.uniform(.78, .98); b = rg.uniform(0, 6.283); st_ = hexc('c69c4a') * rg.uniform(.85, 1.1); p = arc(o, A(np.cos(b) * .12, 1, np.sin(b) * .12), h, .35, 4); t = np.linspace(0, 1, 5); sw = (t * h / 1.05) ** 1.6; P.strip(p, np.full(5, .0036), A(-np.sin(b), 0, np.cos(b)), np.column_stack([st_ * (.38 + .62 * t[:, None]), sw]))
        d = norm(p[-1] - p[-2] + A(np.cos(b) * .5, -.15, np.sin(b) * .5)); s = norm(np.cross(d, A(0, 1, 0))); u = np.cross(s, d); L = rg.uniform(.085, .12); ec = hexc('e3b85a') * rg.uniform(.85, 1.12); swt = 1.
        if lod:                                                       # the ear as one leaf-shaped piece, the awns as a brush of a few long triangles
            e0, e1 = p[-1], p[-1] + d * L * 1.12 - A(0, .012, 0); P.strip([e0 - d * .006, e0 + (e1 - e0) * .4, e1], np.array([.0035, .0088, .0025]) * (1 if lod == 1 else 1.4), u, np.array([[*(ec * q), swt] for q in (.74, .9, 1.06)]), up=.35)
            lod == 1 and P.strip([e0 - d * .006, e0 + (e1 - e0) * .4, e1], [.0025, .0078, .002], s, np.array([[*(ec * q), swt] for q in (.7, .86, 1.0)]), up=.35)
            for k in range(13 if lod == 1 else 5): q = e0 + d * L * (k % 5) / 5.2; g = (-1, 1)[k % 2]; aw = norm(d + s * g * .3 + u * rg.normal(0, .22)); w = np.cross(aw, u); w = w / np.linalg.norm(w); P.strip([q, q + aw * rg.uniform(.12, .17) - A(0, .01, 0)], [.0019 if lod == 1 else .0042, 0], w, A(*np.minimum(ec * 1.18, 1), swt), up=.5)
        for k in range(0 if lod else 6):                              # paired grains and long awns
            q = p[-1] + d * L * k / 6 - A(0, 1, 0) * .012 * (k / 6) ** 2
            for g in (-1, 1): e = norm(d + s * g * .55 + u * rg.normal(0, .15)); P.strip([q, q + e * .012 + s * g * .004, q + e * .03], [.003, .0068, 0], u * g, A(*(ec * (.8 + .05 * k)), swt), up=.3); aw = norm(d + s * g * .3 + u * rg.normal(0, .12)); r = q + e * .024; P.strip([r, r + aw * .06, r + aw * .13 - A(0, .012, 0)], [.0013, .0011, 0], u, A(*np.minimum(ec * 1.22, 1), swt), up=.5)
        if i % 2 == 0: q = arc(p[1] + (p[2] - p[1]) * rg.random(), A(np.cos(b + 2), .9, np.sin(b + 2)), .24, 1.8, 3); P.strip(q, [.005, .0065, .0045, 0], A(-np.sin(b + 2), 0, np.cos(b + 2)), np.column_stack([np.tile(hexc('b98f45'), (4, 1)) * np.array([.6, .8, .95, 1])[:, None], np.array([.3, .4, .5, .5])]))
    return P.out()


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/world'; os.makedirs(out, exist_ok=True)
    G = dict(turf0=(1, 13, .13, (.09, .2), (.0042, .0075), (.1, .75), .9), turf1=(2, 13, .14, (.08, .18), (.0042, .008), (.2, .9), 1.1), tall0=(3, 12, .11, (.2, .42), (.0045, .0085), (.05, .5), .85, 4, .12, 0), tall1=(4, 9, .1, (.22, .46), (.004, .0075), (.05, .42), .8, 4, .4, 3), broad0=(5, 8, .06, (.12, .24), (.012, .02), (.5, 1.2), 1.3, 4)); M = {}
    for lod in range(3):
        for k, a in G.items(): M[f'{k}@{lod}'] = grass(*a, lod=lod)
        for k in ('poppy', 'corn', 'daisy', 'butter', 'parsley', 'clary', 'wort'):
            for j in (0, 1): M[f'{k}{j}@{lod}'] = flower(k, 20 + j * 7 + len(k), lod)
        for j in range(3): M[f'barley{j}@{lod}'] = barley(40 + j, lod=lod)
    arr = {}
    for k, g in M.items(): n = len(g['pos']); arr[k + '.pos'] = g['pos'].astype(np.float32); arr[k + '.nor'] = (np.column_stack([np.clip(g['nor'], -1, 1), np.zeros(n)]) * 127).round().astype(np.int8); arr[k + '.col'] = (np.clip(g['col'], 0, 1) * 255).round().astype(np.uint8); arr[k + '.idx'] = g['idx'].ravel().astype(np.uint16); print(k, n, 'v', len(g['idx']), 't', end='; ')
    pack(f'{out}/flora.bin', dict(plants=list(M)), **arr); print('\nflora', os.path.getsize(f'{out}/flora.bin') // 1024, 'KB')
