"""What can be worked, searched and found out in the open: veins, trees to fell, herbs, hay, the bell, straw dollies, animals, tools and fish.

python wild.py [out folder] [only,these]     writes wild.bin. PART=0/2 and PART=1/2 share the work, then `python wild.py [out] join` puts the parts together
Trees start at the cut: their stumps are models of their own (stump_…) and stay behind.
"""
import os, sys, pickle
from world import *
from loot import planks, linen, tilt, orient_, ss_, OAK, IRON, BRASS, M_IRON, M_BRASS

Y = A(0, 1, 0); EARTH = hexc('6b4a30')
def blade(a, b, w, c, bend=.03, nu=4, nv=7, k=.7):
    """one leaf or petal from a to b"""
    a, b = A(*a), A(*b); s = norm(np.cross(b - a, Y) + 1e-6); g = sheet(lambda u, v: a + np.outer(v, b - a) + np.outer((u - .5) * w * np.sin(np.clip(v, .04, .97) * np.pi) ** k, s) + np.outer(np.sin(v * np.pi) * bend, Y), nu, nv, c, (0, .6, 0)); g['n'] *= np.sign(g['n'][:, 1:2] + 1e-9); return g
def vein_(c, k=.5): return lambda u, v, p: hexc(c) * (.78 + k * np.abs(u - .5) * 2)[:, None]
def spread(n, rg, j=.35):
    """n directions, evenly spread and then disturbed"""
    k = np.arange(n) + .5; y = 1 - 2 * k / n; a = k * 2.39996; r = np.sqrt(1 - y * y); return norm(np.stack([np.cos(a) * r, y, np.sin(a) * r], 1) + rg.normal(size=(n, 3)) * j)
_IC = None
def bead(at, r, c, mat=(0, .35, 0), squash=1.):
    """a berry: twenty triangles, round in the light"""
    global _IC
    if _IC is None:
        q = (1 + 5 ** .5) / 2; v = norm(np.array([(-1, q, 0), (1, q, 0), (-1, -q, 0), (1, -q, 0), (0, -1, q), (0, 1, q), (0, -1, -q), (0, 1, -q), (q, 0, -1), (q, 0, 1), (-q, 0, -1), (-q, 0, 1)], float)); f = np.array([(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]); _IC = v, f
    v, f = _IC; return geo(v * r * A(1, squash, 1) + np.asarray(at, float), f, v, np.asarray(c) * (.86 + .22 * v[:, 1:2]), mat)
def nodule(c, r, seed, mat, up=Y, sides=9, long=1.):
    """a cut lump of something: flat faces, one end up"""
    from scipy.spatial import HalfspaceIntersection, ConvexHull
    rg = np.random.default_rng(seed); pl = spread(sides + 3, rg, .28); off = rg.uniform(.62, .95, len(pl)) * r; P = HalfspaceIntersection(np.column_stack([pl, -off]), np.zeros(3)).intersections; P = P * np.minimum(1, 1.25 * r / np.linalg.norm(P, axis=1))[:, None] * A(1, long, 1); h = ConvexHull(P); t = P[h.simplices]; n = norm(h.equations[:, :3]); w = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * n).sum(1) < 0; t[w] = t[w][:, ::-1]; f = Frame(A(0, 0, 0), np.asarray(up, float))
    v = f.back(t.reshape(-1, 3)); return geo(v, np.arange(len(v)).reshape(-1, 3), np.repeat(n, 3, 0) @ f.R, np.asarray(c) * np.repeat(rg.uniform(.86, 1.14, len(t)), 3)[:, None], mat)

# ------------------------------------------------------------------ rocks with something in them
def crisp(g, deg=30.):
    """hard edges where the surface really turns, so broken stone looks broken"""
    v, f = g['v'], g['f']; t = v[f]; a = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); w = (a * g['n'][f].mean(1)).sum(1) < 0; a[w] *= -1; u = norm(a + 1e-12); k = np.cos(np.radians(deg)); near = [[] for _ in range(len(v))]
    for i, x in enumerate(f):
        for q in x: near[q].append(i)
    out, idx, V = {}, np.zeros_like(f), []
    for i, x in enumerate(f):
        for c, q in enumerate(x):
            m = [j for j in near[q] if u[j] @ u[i] > k]; n = norm(a[m].sum(0) + 1e-12); key = (q, *np.round(n * 12).astype(int))
            if key not in out: out[key] = len(V); V.append((q, n))
            idx[i, c] = out[key]
    q = np.array([x[0] for x in V]); return dict(v=v[q], f=idx, n=np.array([x[1] for x in V]), c=g['c'][q], m=g['m'][q], uv=g['uv'][q])

SEAM = ((norm(A(.62, .74, .25)), .62), (norm(A(-.70, .66, .28)), .30))          # two seams run through the block, crossing at the front
def seam(p): b = .07 * np.sin(p[:, 0] * 6 + p[:, 2] * 4) + .05 * np.sin(p[:, 1] * 9); return np.minimum.reduce([np.abs(p @ n - d + b * (1 if i else -1)) for i, (n, d) in enumerate(SEAM)])
def crag(seed, cut=False, groove=True):
    """three boulders grown together. cut = broken open, with nothing left inside"""
    rg = np.random.default_rng(seed); parts = []
    for i, (x, z, r, h) in enumerate(((0, 0, .60, 1.12), (-.56, .14, .40, .70), (.50, .22, .42, .78))):
        pl = spread(15, rg, .30); off = rg.uniform(.66, .94, 15) * r; parts.append((A(x, h * .36, z), pl, off, h / (2 * r), r))
    def fn(p):
        d = 9 + 0 * p[:, 0]
        for c, pl, off, k, r in parts: q = (p - c) * A(1, 1 / k, 1); d = smin(d, np.maximum(np.max([q @ pl[i] - off[i] for i in range(15)], 0), np.linalg.norm(q, axis=1) - r * 1.22) * min(1, k), .03)
        d = d + (fbm(p * 5 + seed, 3) - .5) * .045
        if groove and not cut: d = d + .040 * np.exp(-(seam(p) / .055) ** 2)
        if cut: d = np.maximum(d, np.maximum.reduce([(p - A(.02, .34, .12)) @ norm(A(*n)) - o for n, o in (((.10, .90, .42), .10), ((.62, .55, .55), .22), ((-.66, .52, .54), .20))]) + .05 * (np.abs(((p[:, 0] * 2.1 + p[:, 1] * 3.1) % 1) - .5) - .25) + .05 * (fbm(p * 5 + 3, 2) - .5))
        return np.maximum(d, -p[:, 1] - .12)
    return fn

def rockcol(seed, cut=False, base='8f8a7e'):
    def col(p, n):
        k = fbm(p * 8 + seed, 4)[:, None]; c = hexc(base) * (.60 + .62 * k) * (.88 + .26 * np.clip(n[:, 1], -.4, 1))[:, None]; w = (np.clip(n[:, 1] - .5, 0, 1) * np.clip((fbm(p * 4 + 9, 3) - .48) * 6, 0, 1))[:, None]; c = c * (1 - w) + MOSS * (.7 + .6 * k) * w
        if cut: q = np.maximum.reduce([(p - A(.02, .34, .12)) @ norm(A(*n_)) - o for n_, o in (((.10, .90, .42), .10), ((.62, .55, .55), .22), ((-.66, .52, .54), .20))]); f = np.clip((q + .055) * 26, 0, 1)[:, None]; c = c * (1 - f) + hexc('c4bdac') * (.62 + .55 * fbm(p * 13, 3)[:, None]) * f
        return c
    return col

#          seam stain, ore, how it shines, cut lumps: sides, length, how many
ORE = dict(iron=('6e3a22', '8f4a2c', '5a5058', (.55, .46, 0), 9, 1.1, 24), copper=('3f8f78', 'c87040', '55ae90', (.80, .30, 0), 9, 1.2, 24), silver=('7f8a96', 'dfe7ee', 'a8b6c4', (.95, .22, 0), 7, 2.0, 26), star=('2c3560', '20284a', '86a8ff', (.70, .16, .12), 9, 1.0, 22))
def vein(kind):
    seed = dict(iron=3, copper=8, silver=40, star=21)[kind]; stain, a_, b_, mat, sides, long, many = ORE[kind]; fn = crag(seed); base = rockcol(seed, False, dict(silver='85888c', star='7d7f8c').get(kind, '8f8a7e'))
    def col(p, n):
        c = base(p, n); s = seam(p); b = np.exp(-(s / .085) ** 2) * (.55 + .6 * fbm(p * 13, 2))
        if kind == 'iron': b = np.maximum(b, np.clip((fbm(np.stack([p[:, 0] * 8, p[:, 1] * 1.2, p[:, 2] * 8], 1) + 4, 3) - .55) * 7, 0, 1) * .7)          # rust runs down
        b = np.clip(b, 0, .95)[:, None]; return c * (1 - b) + hexc(stain) * (.62 + .75 * fbm(p * 15, 2)[:, None]) * b
    body = sculpt(fn, (-1.05, -.12, -.75), (1.05, 1.25, .8), .036, col, (0, .9, 0), .46); g = [crisp(body)]; v, n = body['v'], body['n']; rg = np.random.default_rng(seed + 1); at = []
    for i in rg.permutation(np.where((v[:, 1] > .10) & (n[:, 2] + n[:, 1] * .7 > -.10) & (seam(v) < .05))[0]):
        if len(at) >= many: break
        r = rg.uniform(.055, .105) * (1.12 if v[i, 2] > .1 else .9)
        if any(np.linalg.norm(v[i] - q) < (r + w) * .80 for q, w in at): continue
        at.append((v[i], r)); u = norm(n[i] + rg.normal(size=3) * .35); c = hexc(a_ if rg.random() < .62 else b_) * rg.uniform(.82, 1.18)
        for j in range(3 if kind == 'silver' else 1): w = norm(u + rg.normal(size=3) * .5) if kind == 'silver' else u; g.append((xf(nodule(c, r * (rg.uniform(.45, .72) if kind == 'silver' else 1), int(i) + j, mat, w, sides, long), v[i] + w * r * (.35 if kind == 'silver' else .05))))
    if kind == 'star':          # it came down here: one black stone with thumb marks, sunk into the grey
        c = A(.02, .98, .16); g.append(sculpt(lambda p: ell(p - c, (.30, .27, .28)) + .055 * np.abs(np.sin(p[:, 0] * 13 + 1) * np.sin(p[:, 1] * 14) * np.sin(p[:, 2] * 12 + 2)) - .02, c - .34, c + .34, .024, lambda p, n: hexc('262c42') * (.8 + .9 * np.clip(fbm(p * 14, 3) - .35, 0, 1))[:, None] + hexc('7f9cf0') * (np.clip((fbm(p * 11 + 7, 2) - .66) * 9, 0, 1) * .8)[:, None], (.8, .20, .06), .5))
    return join(g)

def vein_rest():
    g = [crisp(sculpt(crag(3, True), (-1.05, -.12, -.75), (1.05, .95, .8), .036, rockcol(3, True), (0, .9, 0), .42))]; rg = np.random.default_rng(6)
    for i in range(18): a = rg.uniform(-1.4, 1.4); r = rg.uniform(.55, 1.0); q = rg.uniform(.05, .13); g.append((xf(nodule(hexc('b3ac9b') * rg.uniform(.7, 1.1), q, i, (0, .9, 0)), (np.sin(a) * r, q * .35, np.cos(a) * r * .75 + .12))))
    return join(g)

def boulder():
    """as high as a man, with a crack somebody could use"""
    rg = np.random.default_rng(31); pl = spread(16, rg, .30); off = rg.uniform(.78, 1.0, 16); crack = lambda p: np.abs(p[:, 0] - .10 - .16 * np.sin(p[:, 1] * 2.6) - .05 * np.sin(p[:, 1] * 9)) - .028 - .025 * np.clip(p[:, 1], 0, 2)
    def fn(p): q = (p - A(0, .80, 0)) * A(.98, .92, 1.06); return np.maximum(np.maximum(np.maximum(np.max([q @ pl[i] - off[i] for i in range(16)], 0), np.linalg.norm(q, axis=1) - 1.24) + (fbm(p * 3.4 + 5, 4) - .5) * .09, -np.maximum(crack(p), .45 - p[:, 2])), -p[:, 1] - .15)
    def col(p, n): c = rockcol(31)(p, n); k = np.clip(1 - np.maximum(crack(p), 0) * 26, 0, 1) * (p[:, 2] > .2); return c * (1 - .62 * k)[:, None]
    g = [crisp(sculpt(fn, (-1.35, -.15, -1.2), (1.35, 1.95, 1.2), .055, col, (0, .9, 0), .5))]
    for i in range(7): a = rg.uniform(0, 6.28); g.append((xf(nodule(hexc('8f8a7e') * rg.uniform(.7, 1), rg.uniform(.10, .2), 40 + i, (0, .9, 0)), (np.sin(a) * 1.2, .05, np.cos(a) * 1.1))))
    return join(g)

def rubble():
    rg = np.random.default_rng(8); g = []
    for i in range(26): a = rg.uniform(0, 6.28); r = rg.uniform(.1, 1.45); s = rg.uniform(.08, .30) * (1.1 - r * .3); g.append((xf(nodule(hexc('aaa392') * rg.uniform(.62, 1.05), s, i, (0, .9, 0)), (np.sin(a) * r, s * .3, np.cos(a) * r))))
    return join(g)

# ------------------------------------------------------------------ trees that can come down
TREE = dict(ash=dict(seed=5, H=6.0, trunk=.17, wide=1.55, cards=620, leaf=.86, pal=('6f9a3e', 'c0d36c'), bark='a09a88', kids=(5, 3, 2), up=.55, lo=.36), oak=dict(seed=14, H=5.4, trunk=.25, wide=2.1, cards=860, leaf=.92, pal=('41691f', '86a23a'), bark='6d5641', kids=(6, 4, 3), up=.20, lo=.34),
            yew=dict(seed=9, H=4.5, trunk=.23, wide=1.55, cards=1000, leaf=.66, pal=('2a5a34', '6f9f4e'), bark='8a4b32', kids=(7, 4, 2), up=.10, lo=.12), thorn=dict(seed=22, H=3.1, trunk=.13, wide=1.45, cards=430, leaf=.52, pal=('5f7436', 'a9ae60'), bark='38302e', kids=(6, 4, 3), up=.12, lo=.22))
def tree(kind):
    """starts at the cut, thirty centimetres up"""
    K = TREE[kind]; rg = np.random.default_rng(K['seed']); parts, tips = [], []; H = K['H']; bark = lambda v: hexc(K['bark']) * (.52 + .85 * fbm(v * (A(9, 1.6, 9) if kind != 'yew' else A(16, 1.1, 16)) + K['seed'], 4)[:, None])
    def grow(p, d, L, r, depth):
        n = 7; pts = [p]; q = p.copy(); dd = d.copy(); w = (.10 if kind != 'thorn' else .26) if depth else (.05 if kind == 'ash' else .10)
        for i in range(n - 1): dd = norm(dd + rg.normal(size=3) * w + Y * (.06 if depth else .02)); q = q + dd * L / (n - 1); pts.append(q.copy())
        parts.append(tube(pts, np.linspace(r, r * .55, n), max(4, 10 - depth * 2), bark))
        if depth: tips.extend(pts[3 if depth < 2 else 2:])
        if depth == 3: return
        k = K['kids'][depth]
        for i in range(k): t = rg.uniform(K['lo'], 1) if not depth else rg.uniform(.45, 1); o = pts[min(n - 1, int(t * (n - 1)))]; a = i / k * 6.283 + rg.uniform(-.5, .5); s = A(np.cos(a), 0, np.sin(a)); grow(o, norm(dd * [.45, .6, .6][depth] + s * [1., .85, .8][depth] + Y * K['up']), L * rg.uniform(.42, .60) * (1.25 - t * .45), r * [.46, .5, .5][depth], depth + 1)
    grow(A(0, 0, 0), norm(A(.03, 1, .02)), H * (.72 if kind != 'thorn' else .55), K['trunk'], 0); T = np.array(tips); c = A(0, H * .58, 0); n = K['cards']
    if kind == 'yew': t = rg.random(n) ** .8; a = rg.random(n) * 6.283; R = K['wide'] * (1 - t) ** .75 * (.45 + .55 * rg.random(n) ** .4) + .10; P = np.stack([np.cos(a) * R, .38 + t * (H - .45), np.sin(a) * R], 1); out = norm(np.stack([np.cos(a), .95 + a * 0, np.sin(a)], 1))
    else: b = T[rg.integers(0, len(T), n)]; d = norm(rg.normal(size=(n, 3)) + Y * .3); P = b + d * rg.uniform(.12, .55 if kind != 'thorn' else .34, (n, 1)); out = norm((P - c) / A(K['wide'], H * .42, K['wide']) + d * .5)
    lf = canopy(P, out, K['leaf'], rg, K['pal'], c, H); q = np.linalg.norm((P - c) / A(K['wide'] * 1.05, H * .42, K['wide'] * 1.05), axis=1); q = R / (K['wide'] * (1 - t) ** .75 + .10) if kind == 'yew' else q * (1.5 if kind == 'thorn' else 1); lf['ao'] = np.repeat(np.clip(.34 + .66 * q ** 1.4, .5 if kind in ('yew', 'thorn') else .3, 1), 4)
    if kind in ('yew', 'thorn'):
        for i in rg.permutation(n)[:46]:
            parts.append(bead(P[i] + out[i] * .10, .034 if kind == 'yew' else .042, hexc('c8302a') if kind == 'yew' else hexc('3b4a86')))
    parts.append(disc_(K['trunk'], kind)); return join(parts), lf

def rings(kind): c = dict(ash='ead9ae', oak='d2a86a', yew='d98a56', thorn='c99a72')[kind]; return lambda p, n: np.where((np.hypot(p[:, 0], p[:, 2]) > TREE[kind]['trunk'] * .90)[:, None], hexc(TREE[kind]['bark']) * .8, hexc(c) * (.80 + .22 * np.sin(np.hypot(p[:, 0] + .02, p[:, 2]) * 190))[:, None])
def disc_(r, kind): return sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - r, np.abs(p[:, 1] - .01) - .014), (-r, -.02, -r), (r, .04, r), .016, rings(kind), (0, .8, 0), .6)
def stump(kind):
    K = TREE[kind]; r = K['trunk'] * 1.04; a_ = lambda p: np.arctan2(p[:, 0], p[:, 2]); f = lambda p: np.maximum(smin(np.hypot(p[:, 0], p[:, 2]) - r * (1 + .9 * np.exp(-np.maximum(p[:, 1], 0) * 13) * (.62 + .38 * np.sin(a_(p) * 5 + 1))), 9, .01), np.maximum(p[:, 1] - .30 - .05 * (p[:, 2] > r * .45) - .012 * np.sin(p[:, 0] * 60), -p[:, 1] - .12))
    bark = lambda p: hexc(K['bark']) * (.5 + .85 * fbm(p * A(12, 2.4, 12), 4)[:, None]); top = rings(kind); return sculpt(f, (-r * 2.2, -.12, -r * 2.2), (r * 2.2, .37, r * 2.2), .018, lambda p, n: np.where(((n[:, 1] > .6) & (p[:, 1] > .24))[:, None], top(p, n), bark(p)), (0, .85, 0), .42)

def billet(kind='ash'):
    """one length of wood, bark on"""
    f = Frame(A(-.26, 0, 0), A(.26, 0, 0)); K = TREE[kind]; top = rings(kind); r = .075; return sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - r - .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7), np.abs(p[:, 1] - .26) - .26), (-.1, -.02, -.1), (.1, .54, .1), .013, lambda p, n: np.where((np.abs(n[:, 1]) > .7)[:, None], hexc('ead9ae') * (.8 + .2 * np.sin(np.hypot(p[:, 0], p[:, 2]) * 260))[:, None], hexc(K['bark']) * (.5 + .8 * fbm(p * A(20, 4, 20), 3))[:, None]), (0, .85, 0), .5, f)

def log(cut=False):
    """an old oak across the way. cut = somebody has been through it"""
    rg = np.random.default_rng(17); g = []; L = 3.35; R = lambda x: .43 - .03 * x + .05 * np.sin(x * 1.7); bark = lambda p: hexc('5f4c3a') * (.5 + .85 * fbm(p * A(1.6, 9, 9), 4)[:, None])
    def body(p): d = np.hypot(p[:, 1] - .40, p[:, 2] - .05 * np.sin(p[:, 0] * 1.2)) - R(p[:, 0]) - .03 * np.sin(np.arctan2(p[:, 1] - .4, p[:, 2]) * 9 + p[:, 0]); d = np.maximum(d, np.abs(p[:, 0]) - L); return np.maximum(d, .74 - np.abs(p[:, 0] - .2)) if cut else d
    def col(p, n):
        c = bark(p); m = (np.clip(n[:, 1] - .2, 0, 1) * np.clip((fbm(p * A(2.2, 3, 3) + 4, 3) - .38) * 6, 0, 1))[:, None]; c = c * (1 - m) + MOSS * (.7 + .6 * fbm(p * 14, 2)[:, None]) * m; e = np.abs(n[:, 0]) > .7; rr = np.hypot(p[:, 1] - .4, p[:, 2]); return np.where(e[:, None], hexc('d2a86a' if cut else '8d7352') * (.72 + .25 * np.sin(rr * 120))[:, None], c)
    g.append(sculpt(body, (-L - .05, -.15, -.62), (L + .05, 1.02, .62), .040, col, (0, .9, 0), .42))
    for i in range(7):
        x = rg.uniform(-2.9, 2.9); a = rg.uniform(-1.3, 1.3)
        if cut and abs(x - .2) < 1.0: continue
        d = norm(A(rg.uniform(-.4, .6), np.cos(a), np.sin(a))); o = A(x, .40, 0) + d * .30; l = rg.uniform(.4, 1.1); g.append(tube([o, o + d * l * .5 + A(.04, 0, 0), o + d * l + A(.12, .05, 0)], [.10, .075, .045], 7, lambda v: bark(v)))
    for i in range(5):
        x = rg.uniform(-2.8, 2.8)
        if cut and abs(x - .2) < 1.0: continue
        for j in range(3): g.append(xf(sculpt(lambda p: np.maximum(ell(p, (.12, .05, .10)), -p[:, 1]), (-.13, 0, -.11), (.13, .06, .11), .02, lambda p, n: hexc('d9a24c') * (.75 + .35 * (np.sin(np.hypot(p[:, 0], p[:, 2]) * 90) > 0))[:, None], (0, .8, 0), .6), (x + j * .06, .42 + j * .10, .40 - j * .03), rg.uniform(-.4, .4), rg.uniform(.6, 1.1)))
    return join(g)

def bramble():
    """arching canes with thorns and black fruit, seven metres of it"""
    rg = np.random.default_rng(13); st = []; C = []
    for i in range(46):
        x = -3.6 + 7.2 * (i + rg.random()) / 46; z = rg.uniform(-.35, .35); a = rg.uniform(0, 6.283); l = rg.uniform(.7, 1.5); e = A(np.sin(a) * l * 1.2, 0, np.cos(a) * l * .55); h = rg.uniform(.75, 1.35); pts = [A(x, -.05, z), A(x, h * .7, z) + e * .2, A(x, h, z) + e * .55, A(x, h * .55, z) + e]; q = [((1 - t) ** 3) * pts[0] + 3 * (1 - t) ** 2 * t * pts[1] + 3 * (1 - t) * t * t * pts[2] + t ** 3 * pts[3] for t in np.linspace(0, 1, 8)]
        st.append(tube(q, np.linspace(.022, .008, 8), 5, hexc('6d3f3a') * rg.uniform(.7, 1.3))); C += q[2:]
    C = np.array(C); n = 900; b = C[rg.integers(0, len(C), n)]; d = norm(rg.normal(size=(n, 3)) + Y * .2); P = b + d * rg.uniform(.02, .20, (n, 1)); P[:, 1] = np.maximum(P[:, 1], .06)
    for i in range(74):
        o = C[rg.integers(0, len(C))] + rg.normal(size=3) * .07 + Y * .06; c = hexc(['201a30', '201a30', '8e2130', 'b9474a'][rg.integers(0, 4)])
        st.append(bead(o, .046, c, (0, .3, 0)))
    lf = canopy(P, norm(d + Y * .5 + A(0, 0, 1) * np.sign(P[:, 2:3])), .34, rg, ('2f5424', '7f9a3e'), A(0, .6, 0), 2.); lf['ao'] = np.repeat(np.clip(.35 + .6 * P[:, 1], .3, 1), 4); return join(st), lf

# ------------------------------------------------------------------ herbs
def sorrel(bunch=False):
    """bunch: for the picture, more leaf and fewer seed heads, or it looks like a chilli"""
    rg = np.random.default_rng(2); g = []
    for i in range(24 if bunch else 17): a = i * 2.4; l = rg.uniform(.34, .60) if bunch else rg.uniform(.20, .36); d = A(np.sin(a), 0, np.cos(a)); b = d * .03; t = b + d * l * .55 + Y * l * .95; g.append(tube([b, b * .4 + t * .6], [.007, .005], 4, hexc('9a3f34'))); g.append(blade(b * .55 + t * .45, t + d * .06 + Y * (.12 if bunch else .02), .17 if bunch else .085, vein_('5f9a3c'), .035))
    for i in range(3 if bunch else 7):
        a = i * .9 + .3; r = rg.uniform(.02, .09); H = rg.uniform(.50, .74); b, t = A(np.sin(a) * r, 0, np.cos(a) * r), A(np.sin(a) * r * 2.4, H, np.cos(a) * r * 2.4); g.append(tube([b, t], [.009, .005], 5, hexc('a8492f')))
        for j in range(16): q = b + (t - b) * (.45 + j * .036); w = j * 2.4; g.append(bead(q + A(np.sin(w), 0, np.cos(w)) * .022, .021, hexc('c8502f') * rg.uniform(.75, 1.25), (0, .7, 0), .85))
    return join(g)

def garlic():
    rg = np.random.default_rng(3); g = []
    for i in range(22): a = i * 2.4 + rg.normal() * .2; l = rg.uniform(.24, .38); d = A(np.sin(a), 0, np.cos(a)); b = d * rg.uniform(.02, .10); g.append(blade(b, b + d * l * .75 + Y * l * .62, .095, vein_('4f9440', .35), .09, 4, 8))
    for i in range(9):
        a = i * .7; r = rg.uniform(.03, .17); H = rg.uniform(.34, .47); t = A(np.sin(a) * r * 1.5, H, np.cos(a) * r * 1.5); g.append(tube([A(np.sin(a) * r, 0, np.cos(a) * r), t], [.007, .006], 5, hexc('86a85a')))
        for j in range(11):
            y = 1 - 2 * (j + .5) / 13; w = j * 2.4; d = A(np.sin(w) * np.sqrt(1 - y * y), y, np.cos(w) * np.sqrt(1 - y * y)); c = t + d * .055; e1 = norm(np.cross(d, Y + .01)); e2 = np.cross(d, e1)
            for k in range(5): o = np.cos(k * 1.2566) * e1 + np.sin(k * 1.2566) * e2; g.append(blade(c, c + o * .030 + d * .012, .020, hexc('fdfbf2'), .002, 3, 3))
    return join(g)

def borage():
    rg = np.random.default_rng(4); g = []
    for i in range(13): a = i * 2.4; l = rg.uniform(.18, .32); d = A(np.sin(a), 0, np.cos(a)); b = d * .03 + Y * (.02 + .02 * i); g.append(blade(b, b + d * l + Y * l * .35, .13, vein_('6f8f5c', .4), .05))
    for i in range(6):
        a = i / 6 * 6.283; H = rg.uniform(.42, .64); d = A(np.sin(a), 0, np.cos(a)); t = d * .13 + Y * H; g.append(tube([d * .02, d * .06 + Y * H * .6, t], [.013, .010, .006], 5, hexc('8a7f62')))
        for j in range(5):
            w = a + (j - 2) * .75; c = t + A(np.sin(w) * .075, .02 - j * .025, np.cos(w) * .075); u = norm(A(np.sin(w) * .8, .55, np.cos(w) * .8)); e1 = norm(np.cross(u, Y)); e2 = np.cross(u, e1); g.append(tube([t, c], [.005, .004], 4, hexc('8a7f62')))
            for k in range(5): o = np.cos(k * 1.2566) * e1 + np.sin(k * 1.2566) * e2; g.append(blade(c, c + o * .056 + u * .010, .036, lambda u_, v, p: hexc('3f6ae0') * (1.15 - .35 * v)[:, None] + .25 * np.clip(.25 - v, 0, 1)[:, None], .004, 3, 4))
            g.append(bead(c + u * .012, .013, hexc('241c30'), (0, .6, 0)))
    return join(g)

def saffron():
    rg = np.random.default_rng(5); g = []
    for i in range(26): a = i * 2.4; b = A(np.sin(a), 0, np.cos(a)) * rg.uniform(.0, .22); d = A(np.sin(a), 0, np.cos(a)); g.append(blade(b, b + d * .09 + Y * rg.uniform(.13, .22), .014, vein_('4f7f3c'), .02, 3, 5))
    for i in range(10):
        a = i * 2.4; r = .06 * np.sqrt(i) + .01; o = A(np.sin(a) * r, 0, np.cos(a) * r); H = rg.uniform(.12, .19); g.append(tube([o, o + Y * H], [.006, .008], 5, hexc('d9cfe6'))); c = o + Y * H
        for k in range(6): w = k * 1.047 + i; d = A(np.sin(w), 0, np.cos(w)); g.append(blade(c, c + d * (.052 if k % 2 else .040) + Y * (.085 if k % 2 else .098), .052, lambda u, v, p: hexc('8a55c8') * (.80 + .45 * v)[:, None] + .10 * (np.abs(u - .5) < .1)[:, None], -.012, 4, 5))
        for k in range(3): w = k * 2.094 + i * .5; g.append(tube([c + Y * .02, c + A(np.sin(w) * .026, .085, np.cos(w) * .026), c + A(np.sin(w) * .052, .092, np.cos(w) * .052)], [.004, .0045, .0055], 4, hexc('e8431c'), (0, .5, .15)))
    return join(g)

def cutherb():
    """what the sickle leaves"""
    rg = np.random.default_rng(9); return join([tube([A(np.sin(i * 2.4) * .03 * np.sqrt(i), 0, np.cos(i * 2.4) * .03 * np.sqrt(i)), A(np.sin(i * 2.4) * .036 * np.sqrt(i), rg.uniform(.04, .08), np.cos(i * 2.4) * .036 * np.sqrt(i))], [.008, .008], 5, hexc('9fb070') * rg.uniform(.7, 1.1)) for i in range(16)])

def sprig():
    """a bunch in the air, on its way to you"""
    rg = np.random.default_rng(3); g = [tube([A(0, -.12, 0), A(0, .02, 0)], [.018, .026], 6, hexc('b8a060'))]
    for i in range(12): a = i * 2.4; d = A(np.sin(a), 0, np.cos(a)); g.append(blade(A(0, -.02, 0), d * .10 + Y * rg.uniform(.12, .20), .05, A(.92, .95, .9), .02))
    return join(g)

# ------------------------------------------------------------------ hay, water, light, bell
STRAWS = ('e2bd62', 'cfa348', 'efd384')
def haycol(k=1.): return lambda p, n: hexc('d2a850') * k * (.42 + .85 * fbm(np.stack([np.arctan2(p[:, 0], p[:, 2]) * 15 + p[:, 1] * 3, p[:, 1] * 9, p[:, 0] * 2], 1), 3))[:, None]
def cock(flat=False):
    """a heap of hay as people leave it overnight, with a fork in it"""
    rg = np.random.default_rng(7); H, R = (.52, 1.42) if flat else (1.42, 1.02); prof = lambda y: R * np.clip(1 - np.clip(y / H, 0, 1) ** (1.5 if flat else 1.25), 0, 1) ** .62; f = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - prof(p[:, 1]) * (1 + .07 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 5) + .3 * (fbm(p * 2.6, 2) - .5)), np.maximum(-p[:, 1] - .05, p[:, 1] - H)) * .75
    g = [sculpt(f, (-1.8, -.05, -1.8), (1.8, H + .05, 1.8), .055, haycol(), (0, .95, 0), .4)]; v, n = g[0]['v'], g[0]['n']
    for i in rg.choice(len(v), 250 if not flat else 210): d = norm(np.cross(n[i], rg.normal(size=3)) + n[i] * rg.uniform(.15, .8) - Y * .25); l = rg.uniform(.12, .34); g.append(tube([v[i] - d * .03, v[i] + d * l], [.011, .004], 3, hexc(STRAWS[i % 3]) * rg.uniform(.7, 1.15)))
    if flat:
        for i in range(60): a = rg.uniform(0, 6.283); r = rg.uniform(1.2, 2.0); d = A(np.sin(a * 7), .05, np.cos(a * 7)); o = A(np.sin(a) * r, .02, np.cos(a) * r); g.append(tube([o, o + d * rg.uniform(.15, .3)], [.010, .004], 3, hexc(STRAWS[i % 3]) * rg.uniform(.7, 1.1)))
    else:
        a, b = A(.52, .75, .46), A(.98, 2.05, .80); g.append(tube([a, b], [.020, .019], 7, lambda v: hexc('a9773f') * (.7 + .5 * fbm(v * 14, 3))[:, None]))
        for s in (-1, 0, 1): d = norm(a - b); e = norm(np.cross(d, Y)); g.append(tube([a, a + e * s * .10 + d * .10, a + e * s * .12 + d * .42], [.012, .012, .006], 5, IRON, M_IRON))
    return join(g)

def font():
    """a trough cut from one stone, and a wooden spout with water coming out of it"""
    g = [sculpt(lambda p: np.maximum(rbox(p - A(0, .26, .12), (.62, .30, .34), .05) + .02 * (fbm(p * 7, 3) - .5), -rbox(p - A(0, .52, .12), (.52, .22, .24), .04)), (-.7, -.06, -.3), (.7, .6, .55), .026, lambda p, n: hexc('a39d90') * (.6 + .62 * fbm(p * 7, 4))[:, None] * (1 - .25 * np.clip(.18 - p[:, 1], 0, .2) * 5)[:, None] * np.where((p[:, 1] > .5) & (n[:, 1] > .5), 1.12, 1)[:, None] + MOSS * (np.clip((fbm(p * 5 + 3, 3) - .52) * 7, 0, 1) * np.clip(.42 - p[:, 1], 0, 1))[:, None], (0, .85, 0), .42), xf(stone((.46, .95, .30), 3, .05, .02, 4, .9), (0, .45, -.42)), xf(stone((.62, .16, .40), 5, .04, .012, 3, 1.), (0, .98, -.42))]
    g.append(tube([A(0, .74, -.36), A(0, .72, -.02)], [.045, .045], 8, lambda v: hexc('7a5a38') * (.6 + .6 * fbm(v * 20, 3))[:, None])); w = sheet(lambda u, v: np.stack([(u - .5) * 1.06, .475 + .004 * np.sin(u * 30) * np.sin(v * 24), .12 + (v - .5) * .50], 1), 14, 9, lambda u, v, p: hexc('6fb3c4') * (.75 + .35 * fbm(p * 12, 2))[:, None], (0, .06, .04)); w['n'] *= np.sign(w['n'][:, 1:2] + 1e-9); g.append(w)
    g.append(tube([A(0, .70, -.01), A(0, .66, .05), A(0, .47, .075)], [.022, .020, .016], 7, hexc('cfeaf0'), (0, .05, .12)))
    cup = lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - .036) - .007, np.abs(p[:, 1]) - .05); g.append(xf(sculpt(cup, (-.05, -.06, -.05), (.05, .06, .05), .011, hexc('9a7038'), (0, .7, 0), .7), (.17, 1.11, -.40))); g.append(xf(sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .036, np.abs(p[:, 1] + .045) - .008), (-.05, -.06, -.05), (.05, 0, .05), .011, hexc('9a7038'), (0, .7, 0), .7), (.17, 1.11, -.40))); return join(g)

def post():
    """a box on a post, open to the road, with a candle in it"""
    g = [timber((0, -.1, 0), (0, 1.18, 0), .13, .13, 3, WOOD * 1.1), timber((-.20, 1.20, 0), (.20, 1.20, 0), .26, .05, 5, WOOD * 1.2), timber((-.05, .72, .0), (-.17, 1.17, .0), .05, .05, 6), timber((.05, .72, .0), (.17, 1.17, .0), .05, .05, 7)]
    for x in (-.155, .155): g.append(timber((x, 1.22, -.01), (x, 1.60, -.01), .045, .22, 8 + x, hexc('3f63a8') * 1.05, (0, 0, 1)))
    g.append(timber((0, 1.22, -.11), (0, 1.62, -.11), .30, .03, 11, hexc('3a5a96'), (0, 0, 1)))
    for s in (-1, 1): g.append(xf(block((.30, .035, .34), hexc('a5492f'), (0, .8, 0), .012, .004, 4), (s * .115, 1.68, .0), 0, R=[[.84, s * .54, 0], [-s * .54, .84, 0], [0, 0, 1]]))
    g.append(tube([A(0, 1.23, .02), A(0, 1.41, .02)], [.040, .036], 9, hexc('f4ead0'), (0, .45, .10))); g.append(tube([A(0, 1.41, .02), A(.004, 1.435, .02)], [.005, .004], 4, hexc('2a2018')))
    for i in range(5):          # a flower cut into the back board
        a = i * 1.2566; g.append(blade(A(0, 1.50, -.092), A(np.sin(a) * .06, 1.50 + np.cos(a) * .06, -.086), .04, hexc('f0d48a'), .0, 3, 4))
    return join([orient_(q) for q in g])

def camp():
    """a fire somebody keeps going: a ring of stones, logs, embers, and a hook over it for whoever has a pan"""
    rg = np.random.default_rng(12); g = []
    for i in range(10): a = i * .628 + rg.uniform(-.08, .08); r = rg.uniform(.085, .125); g.append(xf(nodule(hexc('8d857a') * rg.uniform(.75, 1.1), r, 60 + i, (0, .85, 0), Y, 9), (np.sin(a) * .47, r * .45, np.cos(a) * .47), a))
    ash = sculpt(lambda p: ell(p, (.42, .055, .42)) + .02 * (fbm(p * 9, 2) - .5), (-.46, -.05, -.46), (.46, .09, .46), .022, lambda p, n: np.where((fbm(p * 13 + 4, 3) > .54)[:, None], hexc('3a322e'), hexc('8a8078')) * (.7 + .5 * fbm(p * 30, 2))[:, None], (0, .95, 0), .6); g.append(ash)
    for i in range(5): a = i * 1.257 + .4; d = A(np.sin(a), 0, np.cos(a)); g.append(tube([d * .40 + Y * .05, d * .20 + Y * .15, d * -.03 + Y * .27], [.052, .048, .036], 7, lambda v, d=d: np.where((np.hypot(v[:, 0], v[:, 2]) > .27)[:, None], hexc('7a5c3e'), hexc('241c18')) * (.6 + .7 * fbm(v * A(22, 9, 22), 3))[:, None], (0, .85, 0)))
    for i in range(16): a = i * 2.4; r = .06 * np.sqrt(i); g.append(bead((np.sin(a) * r, .06, np.cos(a) * r), rg.uniform(.022, .042), hexc('ff7a22') * rg.uniform(.7, 1.3), (0, .8, 1.1), .7))
    bark = lambda v: hexc('6d543a') * (.6 + .6 * fbm(v * 13, 3))[:, None]
    for s in (-1, 1): g += [tube([A(s * .66, -.12, .02), A(s * .62, .80, 0)], [.026, .021], 7, bark), tube([A(s * .62, .78, 0), A(s * .72, .95, .03)], [.019, .012], 6, bark), tube([A(s * .62, .78, 0), A(s * .54, .95, -.03)], [.019, .012], 6, bark)]
    g.append(tube([A(-.82, .85, 0), A(.82, .85, 0)], [.019, .017], 7, bark)); g.append(tube([A(-.12, .87, 0), A(-.12, .74, .01), A(-.09, .70, .01)], [.007, .007, .007], 5, STEEL, M_STEEL)); pot = lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) / .17, (p[:, 1] - .52) / .15)
    g.append(sculpt(lambda p: np.maximum(np.maximum((pot(p) - 1) * .15, -(pot(p) - .88) * .15), p[:, 1] - .60), (-.19, .36, -.19), (.19, .62, .19), .0165, lambda p, n: hexc('34363c') * (.7 + .6 * fbm(p * 20, 2))[:, None], (.7, .5, 0), .5)); g[-1]['v'] = g[-1]['v'] + A(-.10, 0, 0); g.append(tube([A(-.27, .59, 0), A(-.20, .69, 0), A(-.09, .715, 0), A(.0, .69, 0), A(.07, .59, 0)], [.007] * 5, 5, STEEL, M_STEEL))
    return join(g)

def toll():
    """the harvest bell's frame: two posts, a beam, a little shingled roof"""
    g = [timber((s * .78, -.15, 0), (s * .78, 2.32, 0), .17, .17, s + 2, WOOD * 1.1) for s in (-1, 1)] + [timber((-1.02, 2.24, 0), (1.02, 2.24, 0), .17, .20, 9, WOOD * 1.2)] + [timber((s * .78, 1.62, 0), (s * .34, 2.18, 0), .09, .09, s + 5) for s in (-1, 1)] + [timber((s * .78, .05, .52), (s * .78, .72, .04), .09, .09, s + 7) for s in (-1, 1)] + [timber((s * .78, .05, -.52), (s * .78, .72, -.04), .09, .09, s + 17) for s in (-1, 1)] + [timber((s * .78, .02, -.60), (s * .78, .02, .60), .13, .12, s + 27) for s in (-1, 1)]; rg = np.random.default_rng(5)
    for s in (-1, 1):
        for r in range(3):
            for i in range(9): g.append(xf(block((.25, .028, .26), hexc('8a5b3c') * rg.uniform(.65, 1.15), (0, .9, 0), .008, .004, 1, i + r * 9), (-1.02 + i * .255 + .12 * (r % 2), 2.78 - r * .145 + .02, s * (.12 + r * .20)), 0, R=[[1, 0, 0], [0, .80, -s * .60], [0, s * .60, .80]]))
    g += [timber((-1.1, 2.86, 0), (1.12, 2.86, 0), .10, .07, 41, WOOD * .9), timber((-.95, 2.32, 0), (-.95, 2.84, 0), .10, .10, 42), timber((.95, 2.32, 0), (.95, 2.84, 0), .10, .10, 43)]; return join(g)

def toll_bell():
    """hangs from its own origin, with the rope"""
    prof = lambda y: .105 + .10 * np.clip((-y - .16) / .34, 0, 1) ** 1.9 + .035 * np.exp(-np.abs(y + .52) * 26); r = lambda p: np.hypot(p[:, 0], p[:, 2]); f = lambda p: np.maximum(np.maximum(np.maximum(r(p) - prof(p[:, 1]) - .006 * (np.abs(p[:, 1] + .22) < .008) - .006 * (np.abs(p[:, 1] + .43) < .010), -(r(p) - prof(p[:, 1]) + .022 + .2 * (p[:, 1] > -.14))), -p[:, 1] - .535), p[:, 1] + .085); dome = lambda p: np.maximum(ell(p - A(0, -.13, 0), (.112, .065, .112)), -.16 - p[:, 1])
    g = [sculpt(lambda p: np.minimum(f(p), dome(p)), (-.27, -.56, -.27), (.27, -.05, .27), .0145, lambda p, n: hexc('b88a3c') * (.72 + .5 * fbm(p * 9, 3))[:, None] * (1 - .28 * np.clip((fbm(p * 5 + 9, 3) - .52) * 7, 0, 1))[:, None] + hexc('3f8a72') * (np.clip((fbm(p * 5 + 9, 3) - .58) * 7, 0, 1) * .35)[:, None], (.9, .30, 0), .45)]
    g += [xf(sculpt(lambda p: torus(p[:, [0, 2, 1]], .04, .013), (-.06, -.06, -.02), (.06, .06, .02), .012, IRON, M_IRON, .6), (0, -.03, 0)), tube([A(0, -.12, 0), A(0, -.50, 0)], [.010, .012], 5, IRON, M_IRON), xf(sculpt(lambda p: sphere(p, .042), (-.05,) * 3, (.05,) * 3, .018, IRON, M_IRON, .7), (0, -.54, 0)), tube([A(0, -.56, 0), A(.01, -.95, .01), A(-.01, -1.32, 0)], [.010, .010, .012], 6, hexc('c9ab6a')), xf(sculpt(lambda p: ell(p, (.026, .045, .026)), (-.03, -.05, -.03), (.03, .05, .03), .016, hexc('b8402f'), (0, .9, 0), .7), (-.01, -1.34, 0))]
    return join(g)

def dolly():
    """a figure of plaited straw with a red ribbon, sat down"""
    st = lambda p, n: hexc('e2bd62') * (.50 + .75 * fbm(p * A(70, 14, 70), 3))[:, None]; twist = lambda p, a=60: .006 * np.sin(p[:, 1] * a + np.arctan2(p[:, 0], p[:, 2]) * 3); g = [sculpt(lambda p: smin(ell(p - A(0, .115, 0), (.055, .085, .046)) + twist(p), rcone(p, .085, .05, .10) + twist(p, 90), .02), (-.1, -.01, -.1), (.1, .22, .1), .0115, st, (0, .95, 0), .5), sculpt(lambda p: ell(p - A(0, .245, 0), (.043, .048, .042)) + twist(p, 130), (-.06, .18, -.06), (.06, .31, .06), .0095, st, (0, .95, 0), .5)]
    for s in (-1, 1): g.append(tube([A(s * .045, .175, 0), A(s * .11, .15, .03), A(s * .135, .095, .06)], [.017, .014, .017], 6, hexc('d8b056'))); [g.append(tube([A(s * .135, .095, .06), A(s * .135 + np.sin(k * 1.7) * .018, .06, .07 + np.cos(k * 1.7) * .018)], [.005, .003], 3, hexc('efd384'))) for k in range(5)]
    for k in range(18): a = k * 2.4; g.append(tube([A(np.sin(a) * .06, .012, np.cos(a) * .06), A(np.sin(a) * .115, .004, np.cos(a) * .115)], [.006, .003], 3, hexc(STRAWS[k % 3])))
    for k in range(9): a = k * .7; g.append(tube([A(np.sin(a) * .015, .285, np.cos(a) * .015), A(np.sin(a) * .05, .34 - .01 * (k % 3), np.cos(a) * .05)], [.007, .003], 3, hexc(STRAWS[k % 3])))
    g += [sculpt(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .034, (p[:, 1] - .198)) - .011, (-.05, .18, -.05), (.05, .215, .05), .009, hexc('b8302a'), (0, .7, 0), .7), blade(A(0, .198, .040), A(-.045, .145, .062), .024, hexc('c23a30'), 0, 3, 4), blade(A(0, .198, .040), A(.040, .135, .066), .024, hexc('c23a30'), 0, 3, 4)] + [xf(sculpt(lambda p: sphere(p, .0055), (-.007,) * 3, (.007,) * 3, .006, hexc('2a2018'), (0, .4, 0), 1.), (s * .015, .252, .041)) for s in (-1, 1)]; return join(g)

def paper():
    """a sheet with a stone on it, so that it stays"""
    t = sheet(lambda u, v: np.stack([(u - .5) * .34, .012 + .05 * np.clip(np.abs(v - .45) * 2 - .55, 0, 1) ** 1.5 + .010 * np.sin(u * 8 + v * 6), (v - .5) * .46], 1), 18, 24, lambda u, v, p: np.where(((np.abs((v * 13) % 1 - .5) < .2) & (np.abs(u - .5) < .34 - .09 * np.sin(np.floor(v * 13) * 7)) & (v > .12) & (v < .84))[:, None], hexc('6a5a48'), hexc('f3e8cb') * (.92 + .12 * fbm(p * 13, 2)[:, None])), (0, .9, 0)); t['n'] *= np.sign(t['n'][:, 1:2] + 1e-9); return join([t, xf(nodule(hexc('9a9488'), .062, 5, (0, .9, 0), Y, 9), (.03, .045, -.05))])

def mound(open_=False):
    """earth that somebody has turned over, and what is left when you have been there"""
    rg = np.random.default_rng(3); R = .62; f = lambda p: np.maximum(p[:, 1] - (.17 * np.exp(-(p[:, 0] ** 2 + p[:, 2] ** 2) * 6) if not open_ else .20 * np.exp(-((np.hypot(p[:, 0], p[:, 2]) - .50) * 6) ** 2) - .02) - .05 * (fbm(p * 9, 3) - .4), np.maximum(-.10 - p[:, 1], np.hypot(p[:, 0], p[:, 2]) - R - (.1 if open_ else 0))) * .8
    g = [sculpt(f, (-.8, -.1, -.8), (.8, .3, .8), .026, lambda p, n: EARTH * (.45 + .85 * fbm(p * 11, 3))[:, None] * (np.where(np.hypot(p[:, 0], p[:, 2]) < .34, .45, 1)[:, None] if open_ else 1), (0, .95, 0), .4)]
    for i in range(12): a = rg.uniform(0, 6.28); r = rg.uniform(.3, .8); g.append(xf(nodule(EARTH * rg.uniform(.6, 1.2), rg.uniform(.02, .05), i, (0, .95, 0)), (np.sin(a) * r, .02, np.cos(a) * r)))
    if not open_: g += [timber((-.17, .12, .02), (.17, .30, .0), .035, .03, 1, WOOD * 1.3), timber((.15, .10, .0), (-.13, .31, .02), .035, .03, 2, WOOD * 1.3)]
    return join(g)

# ------------------------------------------------------------------ things that break
def crate():
    g = []; S = .33; B = lambda i: OAK * (1.0 + .10 * np.sin(i * 7.7))
    for i in range(4):
        y = .09 + i * .165
        for s in (-1, 1): g += [timber((-S, y, s * S), (S, y, s * S), .035, .150, i + s, B(i + s)), timber((s * S, y, -S), (s * S, y, S), .035, .150, 9 + i + s, B(i + s + 3))]
    for sx in (-1, 1):
        for sz in (-1, 1): g.append(timber((sx * (S + .005), -.02, sz * (S + .005)), (sx * (S + .005), .70, sz * (S + .005)), .085, .085, sx + sz * 2, OAK * .85))
    g += [timber((-S, .655, -S + .085 + i * .165), (S, .665, -S + .085 + i * .165), .155, .035, 30 + i, B(i + 11)) for i in range(4)]; g += [timber((-S, .12, S + .03), (S, .56, S + .03), .025, .075, 40, OAK * .9), timber((-S, .12, -S - .03), (S, .56, -S - .03), .025, .075, 41, OAK * .9)]; return join(g)

def pot():
    prof = lambda y: .05 + .225 * np.sin(np.clip((y + .03) / .52, 0, 1) * np.pi * .86 + .32) ** .9; r = lambda p: np.hypot(p[:, 0], p[:, 2]); body = lambda p: np.maximum(r(p) - prof(p[:, 1]), np.maximum(-p[:, 1], p[:, 1] - .44)); neck = lambda p: np.maximum(np.maximum(np.abs(r(p) - .115 - .035 * np.clip((p[:, 1] - .47) / .06, 0, 1)) - .016, .40 - p[:, 1]), p[:, 1] - .535)
    g = [sculpt(lambda p: np.maximum(smin(body(p), neck(p), .02), -np.maximum(r(p) - .095, .40 - p[:, 1])), (-.32, -.01, -.32), (.32, .56, .32), .0165, lambda p, n: np.where(((np.abs(p[:, 1] - .30) < .032) & (np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + (p[:, 1] - .30) * 60) > .0))[:, None], hexc('ead9ae'), hexc('a9613e') * (.72 + .45 * fbm(p * A(5, 26, 5), 3))[:, None]) * (1 - .35 * (p[:, 1] > .5))[:, None], (0, .45, 0), .5)]
    for s in (-1, 1): g.append(tube([A(s * .120, .505, 0), A(s * .175, .525, 0), A(s * .225, .500, 0), A(s * .250, .440, 0), A(s * .248, .370, 0), A(s * .225, .33, 0)], [.018, .017, .016, .016, .017, .020], 7, hexc('a9613e'), (0, .45, 0)))
    return join(g)

def sack():
    f = lambda p: smin(ell(p - A(0, .27, 0), (.255, .30, .215)) + .014 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7) * np.clip(p[:, 1] - .2, 0, 1) * 3, np.maximum(rcone(p - A(0, .50, 0), .10, .15, .15) + .012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11), 0 * p[:, 0] - 9), .06)
    g = [sculpt(lambda p: np.maximum(f(p), -p[:, 1]) + .010 * (fbm(p * 9, 3) - .5), (-.3, -.01, -.26), (.3, .72, .26), .020, linen(1.0), (0, .95, 0), .45), sculpt(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .118, p[:, 1] - .535) - .019, (-.16, .5, -.16), (.16, .57, .16), .013, hexc('8a6a3a'), (0, .9, 0), .6)]
    g.append(sheet(lambda u, v: (lambda x, y: np.stack([x, y, .215 * np.sqrt(np.clip(1 - (x / .262) ** 2 - ((y - .27) / .31) ** 2, 0, 1)) + .012], 1))((u - .5) * .20, .18 + v * .18), 9, 9, lambda u, v, p: np.where((np.abs(np.hypot(u - .5, v - .5) - .34) < .07)[:, None], hexc('9a3a2c'), LINEN_ * (.8 + .2 * fbm(p * 30, 2))[:, None]), (0, .95, 0))); return join(g)
LINEN_ = hexc('e0d3b4')

# ------------------------------------------------------------------ animals
def coat(c, k=.35, f=22): return lambda p, n: hexc(c) * (1 - k / 2 + k * fbm(p * A(f, f * .6, f), 3))[:, None] * (.86 + .18 * np.clip(n[:, 1], -1, 1))[:, None]
def dog():
    """sits: chest up, haunches down. Head and tail are models of their own"""
    f = lambda p: smin(smin(smin(ell(p - A(0, .20, -.13), (.125, .17, .17)), seg(p, A(0, .24, -.06), A(0, .46, .09), .115, .088), .10), seg(p, A(0, .45, .09), A(0, .56, .12), .080, .066), .05), np.minimum(np.minimum(seg(p, A(.065, .34, .10), A(.062, .03, .135), .038, .024), seg(p, A(-.065, .34, .10), A(-.062, .03, .135), .038, .024)), np.minimum(ell(p - A(.125, .10, -.07), (.05, .10, .13)), ell(p - A(-.125, .10, -.07), (.05, .10, .13)))), .04); paws = lambda p: np.minimum.reduce([ell(p - A(s * x, .025, z), (.034, .026, .052)) for s in (-1, 1) for x, z in ((.062, .155), (.13, .06))])
    def col(p, n): c = coat('b98a52')(p, n); w = (np.clip((p[:, 2] - .10) * 18, 0, 1) * (np.abs(p[:, 0]) < .06) * (p[:, 1] > .16) + (p[:, 1] < .075)).clip(0, 1)[:, None]; s = np.clip((-p[:, 2] + p[:, 1] * .55 - .12) * 9, 0, 1)[:, None] * .55; c = c * (1 - s) + hexc('4a3524') * s; return c * (1 - w) + hexc('f2e8d6') * w
    return sculpt(lambda p: smin(f(p), paws(p), .02) + .010 * (fbm(p * A(24, 12, 24), 3) - .5), (-.2, -.01, -.33), (.2, .64, .24), .0155, col, (0, .9, 0), .5)
def dog_head():
    """origin at the neck, looking along +z"""
    f = lambda p: smin(smin(ell(p - A(0, .055, .035), (.076, .070, .088)), seg(p, A(0, .035, .09), A(0, .022, .185), .046, .032), .04), ell(p - A(0, .0, .12), (.036, .020, .07)), .02); ear = lambda p: np.minimum.reduce([ell(Frame(A(s * .072, .095, .02), A(s * .098, -.02, .045)).to(p) - A(0, .055, 0), (.036, .072, .016)) for s in (-1, 1)]); nose = lambda p: ell(p - A(0, .038, .212), (.018, .014, .014))
    def col(p, n): c = coat('b98a52')(p, n); e = ear(p) < .006; w = ((np.abs(p[:, 0]) < .022) & (p[:, 1] > .02)) | ((p[:, 2] > .13) & (p[:, 1] < .045)); c = np.where(w[:, None], hexc('f2e8d6'), c); c = np.where(e[:, None], hexc('5a3f28') * (.8 + .4 * fbm(p * 30, 2))[:, None], c); c[nose(p) < .004] = hexc('1c1614'); return c
    g = [sculpt(lambda p: np.minimum(smin(f(p), ear(p), .012), nose(p)), (-.13, -.05, -.07), (.13, .14, .24), .0098, col, (0, .8, 0), .5)] + [xf(bead((0, 0, 0), .0125, hexc('1a1210'), (0, .12, 0)), (s * .034, .075, .108)) for s in (-1, 1)]; g.append(blade(A(0, .005, .16), A(0, -.03, .20), .030, hexc('d9756e'), -.004, 3, 4)); return join(g)
def dog_tail(): return sculpt(lambda p: np.minimum(seg(p, A(0, 0, 0), A(0, .05, -.10), .022, .028), seg(p, A(0, .05, -.10), A(0, .16, -.15), .028, .014)), (-.04, -.03, -.2), (.04, .2, .04), .012, lambda p, n: np.where((p[:, 1] > .12)[:, None], hexc('f2e8d6'), coat('8a6238')(p, n)), (0, .9, 0), .5)
def cat():
    """curled up on the warm stones"""
    a = np.linspace(-.4, 3.9, 9); P = [A(np.cos(t) * .125, .075, np.sin(t) * .115) for t in a]; r = [.055, .072, .084, .086, .082, .080, .076, .066, .055]
    def f(p):
        d = 9 + 0 * p[:, 0]
        for i in range(8): d = smin(d, seg(p, P[i], P[i + 1], r[i], r[i + 1]), .03)
        return np.maximum(smin(d, ell(p - A(0, .05, 0), (.12, .05, .11)), .05), -p[:, 1])
    st = lambda p: np.sin(np.arctan2(p[:, 2], p[:, 0]) * 15 + 3 * fbm(p * 9, 2)); return sculpt(f, (-.24, -.01, -.24), (.24, .19, .24), .0125, lambda p, n: coat('d08a3e')(p, n) * np.where(st(p) > .35, .62, 1.05)[:, None], (0, .9, 0), .5)
def cat_head():
    f = lambda p: smin(ell(p - A(0, .02, .02), (.058, .050, .055)), ell(p - A(0, .008, .062), (.026, .020, .024)), .02); ear = lambda p: np.minimum.reduce([rcone(Frame(A(s * .034, .052, .01), A(s * .048, .105, .0)).to(p), .024, .003, .055) for s in (-1, 1)])
    def col(p, n): c = coat('d08a3e')(p, n) * np.where(np.sin(p[:, 0] * 160) * (p[:, 1] > .04) > .5, .62, 1)[:, None]; w = (p[:, 2] > .055) & (p[:, 1] < .022); c[w] = hexc('f4ead8'); c[(np.abs(p[:, 0]) < .006) & (p[:, 2] > .080) & (p[:, 1] > .008)] = hexc('c9706a'); return c
    g = [sculpt(lambda p: smin(f(p), ear(p), .008), (-.08, -.04, -.05), (.08, .115, .1), .0055, col, (0, .85, 0), .55)] + [xf(sculpt(lambda p: ell(p, (.010, .0035, .006)), (-.012, -.006, -.008), (.012, .006, .008), .005, hexc('2a1c12'), (0, .3, 0), 1.), (s * .025, .030, .070)) for s in (-1, 1)]; return join(g)
def cat_tail(): return sculpt(lambda p: np.minimum(seg(p, A(0, .03, 0), A(.10, .03, .07), .024, .024), seg(p, A(.10, .03, .07), A(.20, .025, .06), .024, .014)), (-.04, -.01, -.04), (.23, .07, .11), .0105, lambda p, n: coat('d08a3e')(p, n) * np.where(np.sin(p[:, 0] * 95) > .2, .6, 1)[:, None], (0, .9, 0), .5)
def hare():
    """crouched, ears up"""
    f = lambda p: smin(smin(ell(p - A(0, .125, -.06), (.080, .105, .135)), ell(p - A(0, .15, .09), (.055, .070, .085)), .06), ell(p - A(0, .235, .165), (.042, .044, .062)), .035); leg = lambda p: np.minimum.reduce([ell(p - A(s * .07, .055, -.05), (.036, .058, .11)) for s in (-1, 1)] + [seg(p, A(s * .035, .12, .12), A(s * .035, .012, .155), .020, .015) for s in (-1, 1)]); ear = lambda p: np.minimum.reduce([ell(Frame(A(s * .018, .265, .15), A(s * .040, .40, .105)).to(p) - A(0, .070, 0), (.018, .078, .009)) for s in (-1, 1)]); tail = lambda p: ell(p - A(0, .13, -.20), (.026, .030, .026))
    def col(p, n): c = coat('a9834f', .5, 34)(p, n); w = (p[:, 1] < .06)[:, None] * .6; c = c * (1 - w) + hexc('efe2c8') * w; c[tail(p) < .006] = hexc('f8f2e4'); c[(ear(p) < .006) & (p[:, 1] > .375)] = hexc('2c2018'); return c
    return join([sculpt(lambda p: smin(smin(smin(f(p), leg(p), .02), ear(p), .008), tail(p), .01), (-.12, -.01, -.24), (.12, .43, .24), .0122, col, (0, .9, 0), .5)] + [xf(sculpt(lambda p: sphere(p, .0095), (-.012,) * 3, (.012,) * 3, .007, hexc('1a1210'), (0, .12, 0), 1.), (s * .036, .247, .185)) for s in (-1, 1)])
def sheep():
    """grazes: body without head"""
    f = lambda p: ell(p - A(0, .56, 0), (.27, .25, .42)) - .060 * np.abs(np.sin(p[:, 0] * 13 + 1) * np.sin(p[:, 1] * 13 + 1) * np.sin(p[:, 2] * 13)) ** .6 - .03 * fbm(p * 7, 2); g = [sculpt(f, (-.40, .20, -.57), (.40, .92, .57), .030, lambda p, n: hexc('efe6d2') * (.50 + .30 * fbm(p * 11, 3) + .32 * np.abs(np.sin(p[:, 0] * 13 + 1) * np.sin(p[:, 1] * 13 + 1) * np.sin(p[:, 2] * 13)) ** .5)[:, None], (0, .95, 0), .8)]
    for s in (-1, 1):
        for z in (-.26, .25): g.append(tube([A(s * .15, .42, z), A(s * .145, .20, z + .01), A(s * .145, 0, z)], [.050, .032, .034], 7, hexc('3a3230')))
    return join(g)
def sheep_head():
    """origin at the neck. Turned down it eats, turned up it looks at you"""
    f = lambda p: smin(seg(p, A(0, 0, 0), A(0, .02, .14), .080, .062), seg(p, A(0, .02, .15), A(0, -.02, .30), .060, .042), .04); ear = lambda p: np.minimum.reduce([ell(Frame(A(s * .05, .05, .14), A(s * .17, .03, .12)).to(p) - A(0, .06, 0), (.026, .066, .014)) for s in (-1, 1)]); return join([sculpt(lambda p: smin(f(p), ear(p), .012), (-.19, -.1, -.09), (.19, .12, .36), .0165, lambda p, n: np.where((p[:, 2] < .10)[:, None], hexc('efe6d2') * (.7 + .35 * fbm(p * 14, 3))[:, None], hexc('3a3230') * (.8 + .4 * fbm(p * 20, 2))[:, None]), (0, .9, 0), .5)] + [xf(sculpt(lambda p: sphere(p, .013), (-.015,) * 3, (.015,) * 3, .009, hexc('d9a24c'), (0, .15, 0), 1.), (s * .052, .035, .205)) for s in (-1, 1)])
def hen(c='b5552c'):
    f = lambda p: smin(smin(ell(p - A(0, .17, -.01), (.082, .088, .125)), seg(p, A(0, .19, .08), A(0, .31, .115), .055, .030), .05), ell(p - A(0, .335, .125), (.030, .032, .036)), .015); tail = lambda p: np.minimum.reduce([ell(Frame(A(s * .02, .20, -.10), A(s * .05, .36 - .02 * k, -.20 - .03 * k)).to(p) - A(0, .07, 0), (.028, .085, .010)) for s in (-1, 0, 1) for k in (0, 1)])
    def col(p, n): c_ = coat(c, .6, 44)(p, n); t = tail(p) < .006; c_[t] = hexc('2c2f3a') * 1.1; w = ((np.abs(p[:, 0]) > .06) & (np.sin(p[:, 2] * 70 - p[:, 1] * 30) > .2) & (p[:, 1] < .21))[:, None]; return np.where(w, c_ * .66, c_)
    g = [sculpt(lambda p: smin(f(p), tail(p), .012), (-.11, .06, -.3), (.11, .38, .17), .0112, col, (0, .85, 0), .5), xf(sculpt(lambda p: ell(p, (.009, .012, .020)), (-.011, -.014, -.022), (.011, .014, .022), .008, hexc('e2a13a'), (0, .5, 0), 1.), (0, .330, .168)), sculpt(lambda p: np.minimum.reduce([ell(p - A(0, .375 + .006 * np.sin(k), .105 + k * .018), (.007, .020, .013)) for k in range(3)] + [ell(p - A(0, .305, .152), (.007, .018, .010))]), (-.012, .28, .08), (.012, .4, .17), .0068, hexc('c8302a'), (0, .6, 0), .8)]
    for s in (-1, 1): g += [tube([A(s * .035, .10, .0), A(s * .035, .012, .01)], [.009, .008], 5, hexc('d9a24c')), tube([A(s * .035, .010, -.02), A(s * .035, .008, .05)], [.007, .005], 4, hexc('d9a24c')), xf(sculpt(lambda p: sphere(p, .006), (-.008,) * 3, (.008,) * 3, .006, hexc('1a1210'), (0, .1, 0), 1.), (s * .027, .342, .138))]
    return join(g)
def crow():
    """body and head, wings folded away: those are drawn on their own when it flies"""
    f = lambda p: smin(smin(ell(p - A(0, .13, -.01), (.058, .062, .115)), ell(p - A(0, .20, .095), (.036, .036, .044)), .04), ell(p - A(0, .115, -.17), (.030, .010, .085)), .03); beak = lambda p: rcone(Frame(A(0, .198, .125), A(0, .186, .20)).to(p), .015, .002, .062); return join([sculpt(lambda p: smin(f(p), beak(p), .006), (-.08, .05, -.27), (.08, .25, .21), .0105, lambda p, n: hexc('23242e') * (.8 + .5 * fbm(p * 24, 3))[:, None] + hexc('3a4a86') * (np.clip(n[:, 1], 0, 1) * .16)[:, None], (0, .38, 0), .55)] + [tube([A(s * .022, .08, .0), A(s * .022, .004, .012), A(s * .022, .003, .045)], [.006, .005, .004], 4, hexc('2a2422')) for s in (-1, 1)])
def crow_wing():
    """the left one, from the shoulder outwards along +x"""
    g = []; k = lambda u, v, p: hexc('23242e') * (.8 + .5 * np.abs(u - .5) * 2)[:, None]; g.append(sheet(lambda u, v: np.stack([u * .22, .014 * np.sin(u * 3), .055 - v * (.15 - .02 * u)], 1), 7, 5, hexc('2a2c38'), (0, .4, 0)))
    for i in range(7): a = i / 6; o = A(.10 + a * .13, .008, .03 - a * .02); d = A(.10 + .16 * a, 0, -.19 + .16 * a); g.append(blade(o, o + d, .046, k, .008, 3, 5, .5))
    for q in g: q['n'] *= np.sign(q['n'][:, 1:2] + 1e-9)
    b = join(g); d = {**b, 'v': b['v'] - A(0, .003, 0), 'n': -b['n'], 'f': b['f'][:, ::-1]}; return join([b, d])
def goose_wing():
    """the left one, spread. Two rows of feathers, the long ones a little grey at the tip"""
    g = [sheet(lambda u, v: np.stack([u * .30, .020 * np.sin(u * 3), .060 - v * (.17 - .02 * u)], 1), 8, 5, hexc('f1ede2'), (0, .5, 0))]; k = lambda u, v, p: (hexc('f4f1e8') * (1 - v[:, None] ** 3) + hexc('a9a69e') * v[:, None] ** 3) * (.84 + .3 * np.abs(u - .5) * 2)[:, None]; c = lambda u, v, p: hexc('f7f4ec') * (.86 + .28 * np.abs(u - .5) * 2)[:, None]
    for i in range(9): a = i / 8; o = A(.06 + a * .24, .008, .015 - a * .02); g.append(blade(o, o + A(.05 + .24 * a, -.004, -.27 + .20 * a), .068, k, .012, 4, 6, .5))
    for i in range(6): a = i / 5; o = A(.04 + a * .22, .020, .045 - a * .012); g.append(blade(o, o + A(.03 + .09 * a, .004, -.14 + .06 * a), .062, c, .010, 4, 4, .5))
    for q in g: q['n'] *= np.sign(q['n'][:, 1:2] + 1e-9)
    b = join(g); d = {**b, 'v': b['v'] - A(0, .003, 0), 'n': -b['n'], 'f': b['f'][:, ::-1]}; return join([b, d])
def purse():
    """tied round a goose's neck"""
    return join([sculpt(lambda p: smin(ell(p - A(0, -.075, 0), (.052, .056, .046)) + .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7), rcone(p - A(0, -.035, 0), .018, .030, .035), .015), (-.06, -.14, -.06), (.06, .01, .06), .0095, lambda p, n: hexc('7c2f2a') * (.7 + .55 * fbm(p * 20, 3))[:, None], (0, .8, 0), .5), sculpt(lambda p: torus(p - A(0, -.032, 0), .021, .007), (-.03, -.045, -.03), (.03, -.02, .03), .006, BRASS, M_BRASS, .7), sculpt(lambda p: torus(p - A(0, .008, -.045), .050, .007), (-.06, -.004, -.1), (.06, .02, .015), .0075, hexc('d9b45a'), (0, .8, 0), .7)])

# ------------------------------------------------------------------ tools. The hand is at the origin, the haft runs along +y, the edge looks along +z
def haft(y0, y1, r0, r1, c='a87642', bend=0.):
    ys = np.linspace(y0, y1, 9); return tube([A(0, y, bend * np.sin((y - y0) / (y1 - y0) * np.pi)) for y in ys], np.linspace(r0, r1, 9), 9, lambda v: hexc(c) * (.62 + .6 * fbm(v * A(40, 5, 40), 3))[:, None], (0, .55, 0))
STEEL, M_STEEL = hexc('6d747e'), (.9, .34, 0)
def edge(c0, w, lim): return lambda p, n: np.where((w(p) < lim)[:, None], hexc('d5dce4'), c0) * (.80 + .35 * fbm(p * 30, 2))[:, None]
def pick():
    top = .62; arc = lambda p: p[:, 1] - top + .55 * p[:, 2] ** 2; f = lambda p: np.maximum(np.maximum(np.abs(arc(p)) - .030 * np.clip(1.15 - np.abs(p[:, 2]) / .36, .12, 1), np.abs(p[:, 0]) - .020 - .010 * np.clip(p[:, 2] / .3, 0, 1) - .012 * np.exp(-(p[:, 2] / .05) ** 2)), np.abs(p[:, 2]) - .37); g = [haft(-.24, top + .055, .021, .019), sculpt(f, (-.05, top - .13, -.38), (.05, top + .05, .38), .0098, edge(STEEL, lambda p: .37 - np.abs(p[:, 2]), .10), M_STEEL, .6), xf(block((.070, .085, .085), STEEL * .9, M_STEEL, .014, .002, 2), (0, top, 0))]; return join(g)
def axe():
    top = .60; f = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .024 * np.clip(1.02 - p[:, 2] / .20, .06, 1), np.abs(p[:, 1] - top + .015 * p[:, 2] / .2) - (.040 + .058 * np.clip(p[:, 2] / .19, 0, 1) ** 1.8)), np.maximum(-.055 - p[:, 2], np.hypot(p[:, 1] - top, p[:, 2] + .10) - .295)); return join([haft(-.24, top + .06, .021, .020, 'b98850', .018), sculpt(f, (-.04, top - .13, -.07), (.04, top + .13, .22), .0062, edge(STEEL, lambda p: .295 - np.hypot(p[:, 1] - top, p[:, 2] + .10), .035), M_STEEL, .5)])
def sickle():
    P = [A(0, .11 + .30 * (1 - np.cos(t * 1.02)) / 2 + .02 * t, .17 * np.sin(t * .98)) for t in np.linspace(0, 3.3, 24)]; W = np.sin(np.linspace(.35, 3.05, 24)) ** .7 * .034 + .003; T = norm(np.gradient(np.array(P), axis=0)); N = np.stack([T[:, 0], -T[:, 2], T[:, 1]], 1) * -1; g = [haft(-.09, .10, .020, .017, '8a5a30'), xf(sculpt(lambda p: ell(p, (.024, .016, .024)), (-.03, -.02, -.03), (.03, .02, .03), .012, BRASS, M_BRASS, .7), (0, .102, 0))]; V = []; col = []
    for i in range(24): p, n = P[i], N[i]; V += [p + n * W[i] * .5 + A(.0055, 0, 0), p - n * W[i] * .7, p + n * W[i] * .5 - A(.0055, 0, 0)]; col += [STEEL * 1.1, hexc('e3e9ee'), STEEL * 1.1]
    V = np.array(V); F = [];
    for i in range(23):
        for k in range(3): a_, b_ = i * 3 + k, i * 3 + (k + 1) % 3; F += [[a_, b_, b_ + 3], [a_, b_ + 3, a_ + 3]]
    F = np.array(F); n = smooth_normals(V, F); m = geo(V, F, n, np.array(col), M_STEEL); cen = np.repeat(np.array(P), 3, 0); s = np.sign((n * (V - cen)).sum(1)); m['n'] = n * np.where(s == 0, 1, s)[:, None]; g.append(orient_(m)); return join(g)
def rod(end=2.18):
    """two and a half metres of hazel; the line hangs from the tip (0, 2.18, .10). In the hand only the lower half metre is this model, the rest bends (cane)"""
    ys = np.linspace(-.34, end, 14 if end > 1 else 5); g = [tube([A(0, y, .10 * (max(0, y) / 2.18) ** 2) for y in ys], np.interp(ys, [-.34, 2.18], [.017, .0045]), 7, lambda v: hexc('b98a4c') * (.66 + .5 * fbm(v * A(30, 6, 30), 3))[:, None] * np.where(np.abs((v[:, 1] * 3.1) % 1 - .5) > .47, .55, 1)[:, None], (0, .5, 0)), tube([A(0, -.16, 0), A(0, .16, 0)], [.0215, .0215], 8, lambda v: hexc('6a3a24') * (.7 + .5 * (np.sin(v[:, 1] * 260) > 0))[:, None], (0, .8, 0))]
    g += [xf(sculpt(lambda p: torus(p, .019, .005), (-.026, -.008, -.026), (.026, .008, .026), .006, BRASS, M_BRASS, .7), (0, y, 0)) for y in (-.17, .17)]; return join(g)
def cane():
    """a piece of the rod that bends: one long, one thick, the game makes it as thin and short as it should be"""
    return tube([A(0, -.02, 0), A(0, 1.02, 0)], [1, .90], 7, lambda v: hexc('b98a4c') * (.66 + .5 * fbm(v * A(1, 5, 1), 3))[:, None], (0, .5, 0))
def pasty():
    """what you eat on the road, whatever was in the pan: folded dough with a crimped edge, brown on top"""
    f = lambda p: np.maximum(ell(p - A(0, 0, .012), (.088, .034, .056)), -(p[:, 2] + .022)) ; g = [sculpt(f, (-.10, -.05, -.04), (.10, .05, .08), .012, lambda p, n: hexc('d99a48') * (.62 + .55 * fbm(p * 26, 3))[:, None] * np.where((p[:, 1] > .012)[:, None], .92, 1.12), (0, .5, 0), .7)]
    return join(g + [bead((np.sin(t) * .086, 0, .014 + np.cos(t) * .054), .013, hexc('c58338') * (.9 + .2 * (i % 2)), (0, .55, 0)) for i, t in enumerate(np.linspace(-1.7, 1.7, 13))])
def bob(): return join([sculpt(lambda p: ell(p, (.030, .042, .030)), (-.034, -.046, -.034), (.034, .046, .034), .010, lambda p, n: np.where((p[:, 1] > .004)[:, None], hexc('d23a28'), hexc('f6f0e0')), (0, .35, 0), .7), tube([A(0, .03, 0), A(0, .115, 0)], [.006, .004], 5, hexc('f6f0e0'))])
def pail():
    """a fishing place: a bucket, a stool with three legs, a forked stick"""
    r = lambda p: np.hypot(p[:, 0], p[:, 2]); wall = lambda y: .135 + .10 * y; g = [sculpt(lambda p: np.maximum(np.maximum(np.maximum(r(p) - wall(p[:, 1]), -(r(p) - wall(p[:, 1]) + .020 + 0 * p[:, 0]) * (p[:, 1] > .02) - 9 * (p[:, 1] <= .02)), -p[:, 1]), p[:, 1] - .30), (-.19, -.01, -.19), (.19, .32, .19), .0150, lambda p, n: OAK * (.62 + .30 * (np.sin(np.floor(np.arctan2(p[:, 0], p[:, 2]) / 6.283 * 14) * 77.7) * 43758.5 % 1) + .35 * fbm(p * A(30, 5, 30), 3))[:, None] * np.where((np.abs(p[:, 1] - .07) < .014) | (np.abs(p[:, 1] - .23) < .014), .45, 1)[:, None], (0, .75, 0), .5), sheet(lambda u, v: np.stack([np.sin(u * 6.283) * v * .150, 0 * u + .24, np.cos(u * 6.283) * v * .150], 1), 13, 3, hexc('5f9fae'), (0, .05, .04)), tube([A(np.cos(t) * .165, .29 + np.sin(t) * .15, .02) for t in np.linspace(0, np.pi, 11)], [.007] * 11, 5, IRON, M_IRON)]
    g[1]['n'] = np.tile(Y, (len(g[1]['v']), 1)); g[1] = orient_(g[1]); s = [xf(sculpt(lambda p: np.maximum(r(p) - .17, np.abs(p[:, 1]) - .022), (-.18, -.03, -.18), (.18, .03, .18), .018, lambda p, n: OAK * (.7 + .5 * fbm(p * A(5, 30, 40), 3))[:, None], (0, .7, 0), .5), (.52, .33, .10))] + [timber((.52 + np.sin(a) * .09, .32, .10 + np.cos(a) * .09), (.52 + np.sin(a) * .17, -.03, .10 + np.cos(a) * .17), .035, .035, a) for a in (0, 2.1, 4.2)]
    b = lambda v: hexc('8a6a44') * (.6 + .6 * fbm(v * 12, 3))[:, None]; return join(g + s + [tube([A(-.30, -.1, .30), A(-.30, .46, .32)], [.018, .015], 6, b), tube([A(-.30, .45, .32), A(-.38, .60, .33)], [.014, .009], 6, b), tube([A(-.30, .45, .32), A(-.23, .61, .33)], [.014, .009], 6, b)])
def pan():
    r = lambda p: np.hypot(p[:, 0], p[:, 2]); g = [sculpt(lambda p: np.maximum(np.maximum(r(p) - .19 - .16 * p[:, 1], -np.maximum(r(p) - .175 - .16 * p[:, 1], .014 - p[:, 1])), np.maximum(-p[:, 1], p[:, 1] - .055)), (-.21, -.01, -.21), (.21, .06, .21), .0105, hexc('3d4046'), (.8, .5, 0), .5), tube([A(.18, .045, 0), A(.34, .075, 0), A(.56, .085, 0)], [.014, .012, .014], 7, hexc('3d4046'), (.8, .5, 0))]
    for i, (x, z, a) in enumerate(((-.05, -.05, .3), (.03, .055, .5))): g.append(xf(tilt(fish('gudgeon'), 0, np.pi / 2, (0, 0, 0)), (x, .040, z), a, .27))
    return join(g + [blade(A(np.sin(q) * .02, .03, np.cos(q) * .02), A(np.sin(q) * .13, .035, np.cos(q) * .13), .05, vein_('5f9a3c'), .012) for q in (1.2, 2.9, 5.1)])

# ------------------------------------------------------------------ fish. Nose along +z, one metre long unless said otherwise in the game
FISH = dict(gudgeon=dict(h=.115, w=.085, back='7d7a58', side='c9bd92', belly='f0e8d2', bars=0, fin='c2a878', spots=1), perch=dict(h=.175, w=.095, back='4c6a34', side='b8a846', belly='f2ead0', bars=6, fin='d9552c', spots=0), tench=dict(h=.165, w=.110, back='3d5230', side='7f8a3c', belly='c9b258', bars=0, fin='4a5232', spots=0),
            eel=dict(h=.046, w=.044, back='3a4030', side='6d6f46', belly='d9cf9a', bars=0, fin='3a4030', spots=0), pike=dict(h=.092, w=.070, back='4a5c30', side='8f9a4c', belly='efe8c8', bars=0, fin='a8713a', spots=2), miller=dict(h=.205, w=.140, back='6a4a22', side='d0963a', belly='f0dca0', bars=0, fin='a85a2a', spots=3), trout=dict(h=.118, w=.082, back='54502c', side='b39a4e', belly='f4e4b8', bars=0, fin='c9783a', spots=4))
def fish(k):
    K = FISH[k]; el = k == 'eel'; pk = k == 'pike'; L = .5; mid = lambda z: .055 * np.sin(z * 9) if el else 0 * z; s = lambda z: np.clip((L - z) / (2 * L), 0, 1)
    prof = lambda z: (np.sin(np.clip(s(z) * 1.0, 0, 1) ** (.66 if not pk else .84) * np.pi) ** .72 * .93 + .07 * np.clip(s(z) * 5, 0, 1) + (.16 * np.clip(.13 - s(z), 0, .13) / .13 if pk else 0)) if not el else np.clip(np.minimum(s(z) * 14 + .35, (1 - s(z)) * 2.4 + .1), 0, 1); f = lambda p: np.maximum(np.hypot((p[:, 0] - mid(p[:, 2])) / K['w'], p[:, 1] / K['h']) - prof(p[:, 2]), np.abs(p[:, 2]) * 2 - 2 * L + .01) * min(K['h'], K['w'])
    def col(p, n):
        y = p[:, 1] / (K['h'] * prof(p[:, 2]) + 1e-6); b = np.clip(y * 1.4 - .05, 0, 1)[:, None]; u = np.clip(-y * 1.7 - .35, 0, 1)[:, None]; c = hexc(K['side']) * (1 - b) + hexc(K['back']) * b; c = c * (1 - u) + hexc(K['belly']) * u; sc = .90 + .16 * np.abs(np.sin(p[:, 2] * 95 + np.round(p[:, 1] * 60) * np.pi / 2)) * (not el); c = c * sc[:, None] * (.88 + .24 * fbm(p * 14, 2))[:, None]
        if K['bars']: c = np.where(((np.sin((p[:, 2] + .06) * 36) > .45) & (y > -.35) & (p[:, 2] < .27) & (p[:, 2] > -.36))[:, None], hexc('2f4426') * .9 + c * .2, c)
        if K['spots'] == 1: c = np.where(((fbm(p * 26, 2) > .60) & (np.abs(y) < .3))[:, None], c * .5, c)
        if K['spots'] == 2: c = np.where(((fbm(p * A(20, 20, 13) + 3, 2) > .57) & (y > -.4))[:, None], hexc('d9cf8a'), c)
        if K['spots'] == 3: c = np.where((np.abs(np.sin(p[:, 2] * 38) * np.sin(p[:, 1] * 48)) > .62)[:, None], np.clip(c * 1.35, 0, 1), c)
        if K['spots'] == 4: q = p * A(0, 34, 34); q[:, 1] += np.floor(q[:, 2]) % 2 * .5; d = np.hypot((q[:, 1] % 1) - .5, (q[:, 2] % 1) - .5); on = (fbm(np.floor(q) * .7 + 5, 1) > .42) & (y > -.45) & (p[:, 2] < .30); c = np.where((on & (d < .36))[:, None], hexc('f0dfae'), c); c = np.where((on & (d < .24))[:, None], np.where((np.floor(q[:, 2]) % 3 == 0)[:, None], hexc('d0402c'), hexc('2c2820')), c)
        g = np.abs(p[:, 2] - .27 + .5 * (p[:, 1] / 1.) ** 2 * 3) < .008; c[g & (not el)] *= .55; return c
    g = [sculpt(f, (-K['w'] * 1.2 - (.06 if el else 0), -K['h'] * 1.1, -L), (K['w'] * 1.2 + (.06 if el else 0), K['h'] * 1.1, L), .017 if not el else .013, col, (.10, .28, 0), .5)]; fc = lambda u, v, p: hexc(K['fin']) * (.62 + .5 * (np.sin(u * 40) > 0) + .1 * v)[:, None]
    def fin(a, b, c_, d, x=0.): q = sheet(lambda u, v: np.outer((1 - u) * (1 - v), a) + np.outer(u * (1 - v), b) + np.outer(u * v, c_) + np.outer((1 - u) * v, d), 7, 4, fc, (0, .4, 0)); r = {**q, 'n': -q['n'], 'f': q['f'][:, ::-1], 'v': q['v'] + norm(q['n'].mean(0)) * -.003}; return [q, r]
    H = K['h']
    if el: g += fin(A(mid(-.1), H * .8, -.1), A(mid(-.46), H * .5, -.46), A(mid(-.5), 0, -.52), A(mid(-.12), H * 1.3, -.12))
    else:
        for y in (1, -1): g += fin(A(0, 0, -L + .09), A(0, 0, -L - .045), A(0, y * max(H, .13) * 1.0, -L - .15), A(0, y * max(H, .13) * .66, -L - .065))
        z0 = -.16 if pk else .16; g += fin(A(0, H * prof(np.array([z0]))[0] * .93, z0), A(0, H * prof(np.array([z0 - .24]))[0] * .9, z0 - .24), A(0, H * prof(np.array([z0 - .24]))[0] * .9 + .05, z0 - .30), A(0, H * prof(np.array([z0]))[0] + (.095 if k != 'tench' else .06), z0 - .07)); g += fin(A(0, -H * .55, -.24), A(0, -H * .42, -.36), A(0, -H * .8, -.40), A(0, -H * 1.1, -.31))
        for s_ in (-1, 1): g += fin(A(s_ * K['w'] * .85, -H * .35, .20), A(s_ * K['w'] * .88, -H * .5, .15), A(s_ * (K['w'] + .06), -H * .85, .05), A(s_ * (K['w'] + .055), -H * .55, .06))
    ze = .36 if not pk else .30; pe = prof(np.array([ze]))[0]
    for s_ in (-1, 1): g += [xf(sculpt(lambda p: sphere(p, .024), (-.028,) * 3, (.028,) * 3, .013, hexc('e8c65a'), (0, .15, 0), 1.), (mid(np.array([ze]))[0] + s_ * K['w'] * pe * .80, H * pe * .30, ze)), xf(sculpt(lambda p: sphere(p, .015), (-.018,) * 3, (.018,) * 3, .010, hexc('140f0c'), (0, .1, 0), 1.), (mid(np.array([ze]))[0] + s_ * (K['w'] * pe * .80 + .014), H * pe * .30, ze + .004))]
    return join(g)

def lump(): return nodule(A(.95, .95, .95), .085, 5, (.25, .55, 0), Y, 9)
def jewel():
    """cut, white: the game gives it its colour"""
    n = 8; V = [A(0, -.075, 0)] + [A(np.sin(i / n * 6.283) * .060, .010, np.cos(i / n * 6.283) * .060) for i in range(n)] + [A(np.sin((i + .5) / n * 6.283) * .042, .040, np.cos((i + .5) / n * 6.283) * .042) for i in range(n)] + [A(0, .042, 0)]; F = []
    for i in range(n): j = (i + 1) % n; F += [[0, 1 + j, 1 + i], [1 + i, 1 + j, 1 + n + i], [1 + j, 1 + n + j, 1 + n + i], [1 + n + i, 1 + n + j, 2 * n + 1]]
    V = np.array(V)[np.array(F)].reshape(-1, 3); f = np.arange(len(V)).reshape(-1, 3); t = V[f]; fn = norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])); s = np.sign((fn * t.mean(1)).sum(1)); fn = fn * s[:, None]; f[s < 0] = f[s < 0][:, ::-1]; return geo(V, f, np.repeat(fn, 3, 0), A(1, 1, 1), (.05, .06, .22))
def fruit(): return join([sculpt(lambda x: np.maximum(ell(x - A(0, .058, 0), (.066, .060, .066)), -(np.hypot(x[:, 0], x[:, 2]) * .9 + (.066 - (x[:, 1] - .058)))), (-.08, -.01, -.08), (.08, .13, .08), .014, lambda p, n: hexc('c22a1e') * (.8 + .4 * fbm(p * 14, 2))[:, None] + hexc('d9b23a') * np.clip((fbm(p * A(9, 4, 9) + 3, 2) - .5) * 2, 0, .6)[:, None], (0, .28, 0), .6), tube([A(0, .10, 0), A(.012, .145, .004)], [.005, .005], 4, hexc('5a4024')), blade(A(.004, .125, 0), A(.06, .15, .03), .03, vein_('6f9a3e'), .01, 3, 5)])
def ragged():
    """Grete's sickle as she left it: stuck in the ground, a blue rag on the handle"""
    s = xf(tilt(sickle(), np.pi, .16, (0, .34, 0)), s=1.25); g = [s]; g.append(sheet(lambda u, v: np.stack([.03 + u * .20, .40 - .05 * u + (v - .5) * .11 * (1 - .3 * u) + .02 * np.sin(u * 7), .02 * np.sin(u * 9 + v * 2)], 1), 12, 6, lambda u, v, p: hexc('3f63a8') * (.75 + .4 * fbm(p * 20, 2))[:, None], (0, .9, 0))); q = g[-1]; g.append({**q, 'n': -q['n'], 'f': q['f'][:, ::-1], 'v': q['v'] - q['n'] * .003}); g.append(xf(sculpt(lambda p: torus(p, .024, .011), (-.04, -.014, -.04), (.04, .014, .04), .009, hexc('34549a'), (0, .9, 0), .6), (0, .40, 0))); return join(g)
def stuck(): return xf(tilt(pick(), np.pi + .22, .08, (0, .66, .06)), s=1.12)
def leaning(): return tilt(rod(), .30, .22, (0, .36, 0))

def models():
    G = {f'vein_{k}': vein(k) for k in ORE}; G['vein_rest'] = vein_rest()
    for k in TREE: G[f'tree_{k}'], G[f'tree_{k}_leaf'] = tree(k); G[f'stump_{k}'] = stump(k)
    G['bramble'], G['bramble_leaf'] = bramble(); LESS = dict(tree_oak=.7, tree_thorn=.7, tree_yew=.75, log=.6, log_rest=.7, boulder=.6, crate=.6, pot=.45, dog=.6, camp=.55, pail=.5, pan=.45, toll=.7, dolly=.7, hole=.5, mound=.6, fish_miller=.6, fish_perch=.6, fish_tench=.6, fish_gudgeon=.6, fish_pike=.7, cat=.6, cat_head=.6, sheep=.6, hen=.7, hare=.7, vein_star=.7)
    R = dict(**G, boulder=boulder(), rubble=rubble(), log=log(), log_rest=log(True), sorrel=sorrel(), garlic=garlic(), borage=borage(), saffron=saffron(), cutherb=cutherb(), sprig=sprig(), cock=cock(), cock_rest=cock(True), font=font(), post=post(), toll=toll(), toll_bell=toll_bell(), dolly=dolly(), camp=camp(), paper=paper(), mound=mound(), hole=mound(True), crate=crate(), pot=pot(), sack=sack(),
                dog=dog(), dog_head=dog_head(), dog_tail=dog_tail(), cat=cat(), cat_head=cat_head(), cat_tail=cat_tail(), hare=hare(), sheep=sheep(), sheep_head=sheep_head(), hen=hen(), crow=crow(), crow_wing=crow_wing(), goose_wing=goose_wing(), purse=purse(), pick=pick(), axe=axe(), sickle=sickle(), rod=rod(.5), cane=cane(), pasty=pasty(), bob=bob(), pail=pail(), pan=pan(), billet=billet(), lump=lump(), jewel=jewel(), fruit=fruit(), find_pick=stuck(), find_sickle=ragged(), find_rod=leaning(), **{f'fish_{k}': fish(k) for k in FISH})
    from haul import ROADSIDE; R.update({k: f() for k, f in ROADSIDE.items()})
    return {k: lighten(g, LESS[k]) if k in LESS else g for k, g in R.items()}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/world'; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; from concurrent.futures import ProcessPoolExecutor
    if only != ['join']:
        G = {k: orient_(g) if not k.endswith('_leaf') else g for k, g in models().items() if not only or k in only}
        with ProcessPoolExecutor(3) as ex: res = dict(ex.map(job, G.items(), chunksize=3))
        old = pickle.load(open(f'{out}/wild.pkl', 'rb')) if only and os.path.exists(f'{out}/wild.pkl') else {}; old.update(res); pickle.dump(old, open(f'{out}/wild.pkl', 'wb')); res = old
    else: res = pickle.load(open(f'{out}/wild.pkl', 'rb'))
    write(f'{out}/wild.bin', res); print(os.path.getsize(f'{out}/wild.bin') // 1024, 'KB', {k: len(g['f']) for k, g in res.items()})
