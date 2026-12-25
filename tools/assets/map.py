"""Draws the map of a region like a cut and painted toy board, in the same facets as the rest of the interface.

node tools/mapdata.mjs map.json [cross] && python map.py map.json [preview.png]
"""
import sys, json, base64
from PIL import ImageDraw
from skimage import measure
from facet import *
D = json.load(open(sys.argv[1])); M = D['map']; TOWN = D.get('id') == 'cross'; NAME = 'map_cross' if TOWN else 'map'; K = 32; OUTK = 16; W, H = int((M['x1'] - M['x0']) * K), int((M['z1'] - M['z0']) * K)          # pixels per metre while drawing and when saved
F = {k: np.frombuffer(base64.b64decode(v), np.float32).reshape(D['h'], D['w']) for k, v in D['fields'].items()}; rng = np.random.default_rng(5); ST = D['step']
P = lambda x, z: ((x - M['x0']) * K, (z - M['z0']) * K)
def at(f, x, z): return f[min(D['h'] - 1, max(0, int((z - M['z0']) / ST))), min(D['w'] - 1, max(0, int((x - M['x0']) / ST)))]
RGB = lambda c: tuple(int(v * 255) for v in np.clip(c, 0, 1))
im = Image.new('RGB', (W, H), '#4f8a34'); d = ImageDraw.Draw(im)


# ---- the ground: one sheet of triangles, coloured by what grows there
def board(cell, colour, keep=None, seed=1):
    r = np.random.default_rng(seed); X = np.arange(M['x0'] - cell, M['x1'] + 2 * cell, cell); Z = np.arange(M['z0'] - cell, M['z1'] + 2 * cell, cell * .88); p = np.array([(x + (j % 2) * cell / 2 + r.uniform(-.28, .28) * cell, z + r.uniform(-.28, .28) * cell) for j, z in enumerate(Z) for x in X])
    for t in Delaunay(p).simplices:
        q = p[t]; c = q.mean(0)
        if keep and not keep(*c): continue
        h = [at(F['height'], *v) for v in q]; n = np.cross(np.r_[q[1] - q[0], h[1] - h[0]], np.r_[q[2] - q[0], h[2] - h[0]]); n = n / np.linalg.norm(n); n = n if n[2] > 0 else -n; s = 1 + np.clip(-(n[0] * .5 + n[1] * .85) * .9, -.14, .14) + r.uniform(-.045, .045); d.polygon([P(*v) for v in q], fill=RGB(hx(colour(*c)) * s))
soft = nd.gaussian_filter(rng.random((40, 48)) - .5, 2.2); soft /= np.abs(soft).max()
def meadow(x, z): v = soft[int((z - M['z0']) / 3) % 40, int((x - M['x0']) / 3) % 48]; return '#74b348' if v > .35 else '#66a640' if v > -.05 else '#579a3c' if v > -.45 else '#4b8c3a'
board(4.2, meadow)
XX, ZZ = np.meshgrid(np.linspace(M['x0'], M['x1'], D['w']), np.linspace(M['z0'], M['z1'], D['h'])); pond = np.where((ZZ > 16) & (ZZ < 32), F['pond'], 9.) if TOWN else np.where((XX > -46) & (XX < -5) & (ZZ > 15) & (ZZ < 50), F['pond'], 9.); worn = F['worn']
def shapes(f, level, tol=.35):
    """the outline of a field as straight cuts. The rim is padded so shapes close at the edge of the map"""
    g = np.pad(f, 2, constant_values=9.); return [[P(M['x0'] + (x - 2) * ST, M['z0'] + (y - 2) * ST) for y, x in measure.approximate_polygon(c, tol / ST)] for c in measure.find_contours(g, level) if len(c) > 30]
def lay(L, fill, line, w):
    for p in L: d.line(p + [p[0], p[1]], fill=line, width=w * 2, joint='curve')
    for p in L: d.polygon(p, fill=fill)
def tint(L, fn):
    """facets only inside a shape"""
    global im, d; m = Image.new('L', im.size); q = ImageDraw.Draw(m); [q.polygon(p, fill=255) for p in L]; back = im.copy(); fn(); front = im; back.paste(front, (0, 0), m); im = back; d = ImageDraw.Draw(im)
bar = shapes(1 - F['barley'], .52, .6); lay(bar, '#e9a92f', '#7a4a1c', 9); tint(bar, lambda: board(3.4, lambda x, z: ('#f6c64c', '#f0b83e', '#e5a532')[int(rng.integers(3))], seed=4))
for zi in np.arange(M['z0'] + 1, M['z1'], 2.6):
    for xi in np.arange(22, M['x1'], 2.1):
        x, z = xi + (int(zi / 2.6) % 2) * 1.05, zi
        if at(F['barley'], x, z) < .9 or at(F['barley'], x - 1, z) < .9 or at(F['barley'], x, z + 1) < .8: continue
        a, b = P(x, z)
        for s in (-1, 1):
            for q in (0, 1): d.polygon([(a, b + 9 - q * 13), (a + s * 9, b - 3 - q * 13), (a + s * 7, b - 11 - q * 13), (a, b - 2 - q * 13)], fill='#ffe48c' if s < 0 else '#b8701f')
        d.polygon([(a - 4, b - 14), (a, b - 26), (a + 4, b - 14)], fill='#fff0a8')
way = shapes(np.minimum(worn, np.where(pond < 1, 9, worn)), 1.12, .22); lay(way, '#ecd19a', '#7d5a30', 9); tint(way, lambda: board(2.8, lambda x, z: ('#f0d8a4', '#e8cb92', '#dfbf84')[int(rng.integers(3))], seed=6))
ring = shapes(F['floor'], -.05, .3); lay(ring, '#f3dca6', '#b98f4e', 5)
if TOWN: tint(ring, lambda: board(1.7, lambda x, z: ('#e3dcd2', '#d3cabf', '#c4bbb2', '#efe7d8')[int(rng.integers(4))], seed=9))
wat = shapes(pond, 0, .3); lay(wat, '#2f9fc0', '#123f5e', 12); tint(wat, lambda: board(3., lambda x, z: '#1f7fb0' if at(pond, x, z) < -1.8 else '#2f9cc8' if at(pond, x, z) < -.8 else '#54bcdc', seed=8))
for _ in range(1500):                                     # flowers, a few big ones
    x, z = rng.uniform(M['x0'], M['x1']), rng.uniform(M['z0'], M['z1'])
    if at(F['barley'], x, z) > .15 or at(worn, x, z) < 2 or at(pond, x, z) < 1.2: continue
    a, b = P(x, z); r = rng.uniform(4.5, 7.5); d.polygon(ngon(a, b, r, 5, rng.random() * 6), fill=('#ffffff', '#ffffff', '#ff4a3c', '#3f74ff', '#ffd23a')[int(rng.integers(5))])


# ---- what stands on it: small toys seen from above. one unit = an eighth of a metre
HELD = {}
def toy(x, z, r, f, key=None, seed=1, drop=(0, 2.6, 2.2, .5)):
    if key is None or key not in HELD:
        T = Toy(r * 2, r * 2, 4, 1 if r > 60 else 2, seed=seed); T.at(r, r); f(T); T.lay(shadow=drop, bright=.05); i = T.image()
        if key is not None: HELD[key] = i
    else: i = HELD[key]
    a, b = P(x, z); im.paste(i, (int(a - r * 4), int(b - r * 4)), i)
def crown(T, r, col, n=9, fruit=0):
    t = T.rng; o = [(math.cos(a) * r * q, math.sin(a) * r * q) for a, q in ((i / n * 6.283 + t.uniform(-.1, .1), t.uniform(.9, 1.06)) for i in range(n))]; q = [(math.cos(a) * r * .55, math.sin(a) * r * .55, r * .52) for a in ((i / 6 * 6.283 + .4 + t.uniform(-.2, .2)) for i in range(6))]; T.relief(o, q + [(-r * .1, -r * .12, r * .8)], col, jit=.06)
    for i in range(fruit): a = i * 2.4; T.gem(ngon(math.cos(a) * r * (.3 + .09 * i), math.sin(a) * r * (.3 + .09 * i), 2.6, 5), '#ff3a2c', 2, .4, z=r * .42)
def crown_at(T, u, w, r, col): a = T.T; X, Y = T._t([(u, w)])[0]; T.T = (X, Y, *a[2:]); crown(T, r, col, 7); T.T = a
def blocks(T, l, w, n, mats, h=4):
    for i in range(n): u = (i + .5) / n * 2 - 1; g = l / n - .5; T.cast([(u * l - g, -w), (u * l + g, -w), (u * l + g, w), (u * l - g, w)], [(0, 0), (1.4, h * .7)], mats[i % len(mats)], jit=.07)
def turned(ry, f): return lambda T: (T.at(*T.T[:2], 1, -math.degrees(ry)), f(T))
def roof(T, w, dd, col): T.mesh([(-w, -dd, 0), (w, -dd, 0), (w, dd, 0), (-w, dd, 0), (-w * .8, 0, dd * .8), (w * .8, 0, dd * .8)], [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 5, 2)], col, .03)
def house(T, w, dd, col, pots=((.6, -.2),), dorm=(), h=.42):
    """a roof with its ridge along the front, chimneys, and small gables towards the street. w, dd: half the length and depth"""
    e = 1.6; T.cast(cutbox(-w - e, -dd - e, w + e, dd + e, .6), [(0, 0), (1, 1.2)], 'wood'); T.mesh([(-w, -dd, 2), (w, -dd, 2), (w, dd, 2), (-w, dd, 2), (-w * .94, 0, dd * h), (w * .94, 0, dd * h)], [(0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 5, 2)], col, .04)
    for i in range(1, 4): y = dd * i / 4; [T.blade([(-w * .97, q), (w * .97, q)], .5, .5, col, z=dd * h * (1 - i / 4) + 2) for q in (-y, y)]
    T.lay()
    for u in dorm: T.mesh([(u * w - 5, dd * .92, 3), (u * w + 5, dd * .92, 3), (u * w, dd * .92, 9), (u * w, dd * .2, 11), (u * w - 5, dd * .5, 6), (u * w + 5, dd * .5, 6)], [(0, 2, 3, 4), (2, 1, 5, 3)], col, .03)
    for a, b in pots: T.cast(cutbox(a * w - 3.4, b * dd - 3.4, a * w + 3.4, b * dd + 3.4, .8), [(0, 0), (1.4, 5), (2.2, 5)], 'pewter', z=dd * h * (1 - abs(b)))
def awning(T, c): [T.mesh([(-11 + i * 3.7, -7, 1), (-7.3 + i * 3.7, -7, 1), (-7.3 + i * 3.7, 7, 4), (-11 + i * 3.7, 7, 4)], [(0, 1, 2, 3)], c if i % 2 == 0 else 'bone', .02) for i in range(6)]
RED, SLATE, THATCH = '#d8402c', '#3f78c0', 'straw'
BUILT = dict(inn=(80, lambda T: house(T, 61, 33, RED, ((-.72, -.35), (.7, -.35)), (-.52, -.2, .28))), smithy=(60, lambda T: house(T, 39, 25, 'leather', ((.05, -.5),))), hall=(64, lambda T: house(T, 41, 32, SLATE, ((.76, -.2),))), houseA=(52, lambda T: house(T, 31, 25, RED, ((-.7, -.6),), (0,))), houseB=(52, lambda T: house(T, 34, 23, THATCH, ((.7, -.3),))), houseC=(46, lambda T: house(T, 26, 23, SLATE, ((-.5, -.6),))), hut=(34, lambda T: house(T, 19, 16, THATCH, ((.1, -.4),))),
    stallA=(18, lambda T: awning(T, '#2f9a5a')), stallB=(18, lambda T: awning(T, '#f0a82e')), stallC=(18, lambda T: awning(T, '#d83a34')), towngate=(56, lambda T: ([T.cast(cutbox(t * 29 - 8, -17, t * 29 + 8, 17, 2), [(0, 0), (2, 5)], 'pewter') for t in (-1, 1)], T.lay(), house(T, 31, 15, SLATE, ()))),
    well=(16, lambda T: (T.ring(0, 0, 10, [(9, 0), (8, 4), (5.6, 4), (5, 1), (0, 0)], 'pewter'), T.lay(), roof(T, 9, 5, RED))), cross=(26, lambda T: (T.gem(ngon(0, 0, 17, 8, .39), 'pewter', 3, .8), T.gem(ngon(0, 0, 11.6, 8, .39), 'steel', 3, .75, z=3), T.star([(0, -9), (2.4, -2.4), (8, 0), (2.4, 2.4), (0, 9), (-2.4, 2.4), (-8, 0), (-2.4, -2.4)], 'gold', 5, z=6))), bridge=(40, lambda T: [T.cast([(-13, w), (13, w), (13, w + 4.6), (-13, w + 4.6)], [(0, 0), (1.2, 2)], 'wood', jit=.09) for w in np.arange(-31, 30, 5.2)]),
    tollbar=(32, lambda T: [T.blade([(-26 + i * 9, 0), (-17 + i * 9, 0)], 2.2, 2, '#e8402e' if i % 2 else 'bone') for i in range(6)]), handcart=(18, lambda T: T.cast([cutbox(-10, -5, 8, 5, 1.6), cutbox(-7, -3, 5, 3, 1)], [(0, 0), (1.6, 4), (3, 4)], '#c8322a')), maptable=(14, lambda T: (T.cast(cutbox(-6, -4, 6, 4, .8), [(0, 0), (1.4, 3)], 'wood'), T.cast(cutbox(-4, -2.4, 4, 2.4, .2), [(0, 0), (.6, .8)], 'bone', z=3))), board=(16, lambda T: (T.cast(cutbox(-10, -2.4, 10, 2.4, .6), [(0, 0), (1.4, 3)], 'wood'), [T.cast(cutbox(u - 2, -1.6, u + 2, 1.6, .2), [(0, 0), (.4, .6)], 'bone', z=3) for u in (-6, 0, 6)])),
    desk=(14, lambda T: T.cast(cutbox(-6, -4, 6, 4, .8), [(0, 0), (1.4, 3)], 'wood')), anvil=(12, lambda T: T.cast(cutbox(-5, -2.6, 5, 2.6, 1), [(0, 0), (1.4, 3)], 'iron')), washing=(22, lambda T: [T.mesh([(u, -3, 1), (u + 6, -3, 1), (u + 6, 4, 3), (u, 4, 3)], [(0, 1, 2, 3)], c) for u, c in ((-14, '#ffffff'), (-6, '#dce9ff'), (2, '#ffffff'), (10, '#ffe0a0'))]), dyeline=(20, lambda T: [T.mesh([(u, -2, 1), (u + 7, -2, 1), (u + 7, 4, 3), (u, 4, 3)], [(0, 1, 2, 3)], c) for u, c in ((-13, '#d8242a'), (-4, '#2f6be8'), (5, '#ffc22e'))]), bench=(12, lambda T: T.cast(cutbox(-8, -1.8, 8, 1.8, .4), [(0, 0), (1, 2)], 'wood')), vats=(14, lambda T: [T.gem(ngon(u, 0, 4.4, 8), c, 2, .7) for u, c in ((-5, '#2f6be8'), (5, '#d8242a'))]), trough=(12, lambda T: T.cast(cutbox(-6, -2.4, 6, 2.4, .8), [(0, 0), (1.2, 2.4), (2, 1)], '#3aa8dc')))
for b_ in ('bedA', 'bedB'): BUILT[b_] = (16, lambda T: (T.cast(cutbox(-8.6, -4, 8.6, 4, .6), [(0, 0), (1.2, 1.6)], 'wood'), [T.star(ngon(u, 0, 2.6, 6), c, 3, z=2) for u, c in ((-6, '#6cc04a'), (-2, '#8a6ae0'), (2, '#6cc04a'), (6, '#8a6ae0'))]))
for p in sorted(D['props'], key=lambda p: (not p['k'].startswith(('wall', 'fence', 'hedge', 'townwall')), p['z'])):
    k, x, z, s, ry = p['k'], p['x'], p['z'], p.get('s', 1), p.get('ry', 0); v = int(rng.integers(5))
    if not (M['x0'] - 3 < x < M['x1'] + 3 and M['z0'] - 3 < z < M['z1'] + 3): continue
    if TOWN and k in BUILT: R_, f_ = BUILT[k]; toy(x, z, int(R_ * max(1, s)), lambda T: (T.at(*T.T[:2], s, -math.degrees(ry)), f_(T)), seed=v + 1); continue
    if k == 'townwall': toy(x, z, 40, turned(ry, lambda T: (T.cast(cutbox(-25.6, -5.4, 25.6, 5.4, .8), [(0, 0), (1.6, 5), (3, 5)], 'pewter'), [T.cast(cutbox(u - 2.2, -5.2, u + 2.2, -1, .4), [(0, 0), (.8, 2)], 'steel', z=5) for u in np.arange(-22.4, 23, 6.4)])), seed=v); continue
    if k.startswith('hedge'): toy(x, z, 28, turned(ry, lambda T: [crown_at(T, u, 0, 6.6, '#4d9a40') for u in (-10, -3.4, 3.4, 10)]), seed=v + 1); continue
    if k == 'willow': toy(x, z, 34, lambda T: crown(T, 22 * s, '#8fc25a', 12), seed=v + 1); continue
    if k in ('flowers', 'baskets'): toy(x, z, 14, lambda T: [T.gem(ngon(u, w, 2.4, 5), c, 1.6, .4) for u, w, c in ((-5, 0, '#ff4a3c'), (-1, 2, '#ffd23a'), (3, -1, '#ffffff'), (6, 1, '#ff4a3c'))], (k,)); continue
    if k in ('crates', 'chestbox', 'sacks', 'barrels', 'table', 'herbtable', 'bolts', 'grind', 'wheels', 'woodpile'): toy(x, z, 14, turned(ry, lambda T: T.cast(cutbox(-4.4, -3.4, 4.4, 3.4, 1), [(0, 0), (1.4, 3)], 'straw' if k == 'sacks' else 'wood')), seed=v); continue
    if k.startswith('oak'): toy(x, z, 34, lambda T: crown(T, 24 * min(s, 1.2), '#62b04c' if k != 'oakB' else '#4a9a4c', 10), seed=v + 1)
    elif k == 'apple': toy(x, z, 24, lambda T: crown(T, 15 * s, '#56ab46', 8, 5), ('a', v, round(s, 1)), v + 1)
    elif k == 'poplar': toy(x, z, 16, lambda T: crown(T, 9, '#4a9a4c', 7), ('p', v), v + 1)
    elif k.startswith('bush'): toy(x, z, 16, lambda T: crown(T, 8.4 * s, '#5aa848', 7), ('b', v, round(s, 1)), v + 1)
    elif k.startswith('wall'): toy(x, z, 28, turned(ry, lambda T: blocks(T, 12.4 * s, 3.6, max(2, round(4 * s)), ['pewter', 'steel', 'pewter'], 5)), seed=v)
    elif k.startswith('fence'): toy(x, z, 28, turned(ry, lambda T: (T.blade([(-12.4 * s, 0), (12.4 * s, 0)], 1.9, 2, 'wood'), [T.gem(ngon(u * 11 * s, 0, 3.2, 4, .785), 'wood', 4, .5) for u in (-1, 0, 1)])), seed=v)
    elif k.startswith('rock'): toy(x, z, 18, lambda T: T.star(ngon(0, 0, 7.4 * s, 7, v), 'pewter', 6 * s, tip=(-1.5, -2)), ('r', v, round(s, 1)), v)
    elif k.startswith('menhir'): toy(x, z, 18, lambda T: T.star([(-5, 7), (-6, -4), (-1, -11), (5, -5), (6, 7)], 'steel', 9, tip=(0, -4)), ('m', v), v)
    elif k == 'rick' or k.startswith('stook'): r = 13 if k == 'rick' else 6.5; toy(x, z, 22, lambda T: T.star(ngon(0, 0, r * s, 8, .2), 'straw', r * .9), (k, round(s, 1)), 2)
    elif k == 'cottage': toy(x, z, 52, lambda T: (roof(T, 30 * s, 19 * s, '#d8402c'), T.cast(cutbox(12, -14, 19, -7, 1), [(0, 0), (2, 3)], 'pewter', z=16)))
    elif k == 'barn': toy(x, z, 70, lambda T: roof(T, 46, 28, 'straw'))
    elif k == 'gate': toy(x, z, 40, lambda T: (T.cast(cutbox(-22, -3.4, 22, 3.4, 1), [(0, 0), (3, 4)], 'wood'), [T.cast(cutbox(t * 22 - 9, -9, t * 22 + 9, 9, 3), [(0, 0), (3, 6)], 'pewter', z=3) for t in (-1, 1)], [T.star(ngon(t * 22, 0, 7.4, 4, .785), '#d8402c', 8, z=9) for t in (-1, 1)]))
    elif k == 'jetty': toy(x, z, 34, lambda T: [T.cast([(u, -9), (u + 4.4, -9), (u + 4.4, 9), (u, 9)], [(0, 0), (1.2, 2)], 'wood', jit=.09) for u in np.arange(-21, 20, 5)])
    elif k == 'cart': toy(x, z, 24, lambda T: (T.blade([(10, 0), (22, 2)], 1.6, 2, 'wood'), T.cast([cutbox(-13, -8, 11, 8, 2), cutbox(-9, -5, 7, 5, 1)], [(0, 0), (1.6, 4), (3, 4)], 'wood', z=2), [T.cast(cutbox(-5, t - 2, 5, t + 2, 1), [(0, 0), (1.5, 3)], 'iron') for t in (-10, 10)]), 'cart')
    elif k == 'scarecrow': toy(x, z, 20, lambda T: (T.blade([(-12, 0), (12, 0)], 3, 3, '#7a4aa8'), T.star(ngon(0, 0, 8, 8), 'straw', 6, z=3), T.star(ngon(0, 0, 3.4, 6), '#c8322a', 4, z=8)))
    elif k == 'shrine': toy(x, z, 30, lambda T: ([T.gem(ngon(0, 0, 15, 10), 'pewter', 3, .8)], [T.gem(ngon(u, w, 4, 6), 'bone', 5, .6, z=3) for u, w in ((-7, 3), (0, -5), (7, 3))], [T.star(diamond(u, w - 5, 3, 6), '#ffb52e', 4, z=8) for u, w in ((-7, 3), (0, -5), (7, 3))]))
    elif k == 'sign': toy(x, z, 14, lambda T: T.cast([(-9, -4), (5, -4), (10, 0), (5, 4), (-9, 4)], [(0, 0), (1.8, 3)], 'wood'), 'sign')
    elif k == 'banner': toy(x, z, 18, lambda T: (T.mesh([(0, -6, 0), (6, -5, 3), (13, -7, 0), (13, 5, 0), (6, 7, 3), (0, 6, 0)], [(0, 1, 4, 5), (1, 2, 3, 4)], '#2f6be8'), T.star(ngon(0, 0, 4, 6), 'gold', 5, z=2)), 'banner')
for t in D['things']: toy(t['x'], t['z'], 12, (lambda T: T.star(ngon(0, 0, 6.4, 8), 'straw', 6)) if t['kind'] == 'hive' else (lambda T: T.gem(ngon(0, 0, 5.6, 8), 'wood', 3.4, .62)), t['kind'])
im = im.resize((W * OUTK // K, H * OUTK // K), Image.LANCZOS); im.save(os.path.join(UI, NAME + '.avif'), quality=58, speed=4)
if TOWN: print(NAME, im.size, os.path.getsize(os.path.join(UI, NAME + '.avif')) // 1024, 'KB'); im.resize((1100, 1100 * im.size[1] // im.size[0]), Image.LANCZOS).save(sys.argv[2]) if len(sys.argv) > 2 else None; sys.exit()
# ---- what nobody has walked yet: night-blue facets, repeats
n = 512; T = Toy(256, 256, 2, 2, seed=4); q = 256 / 6; V = [[(i * q + (T.rng.uniform(-8, 8)), j * q + T.rng.uniform(-8, 8)) for i in range(6)] for j in range(6)]; g = Image.new('RGB', (n, n)); e = ImageDraw.Draw(g); G = lambda i, j: (V[j % 6][i % 6][0] + (i // 6) * 256, V[j % 6][i % 6][1] + (j // 6) * 256)
for j in range(-1, 7):
    for i in range(-1, 7):
        for a, t in enumerate((((i, j), (i + 1, j), (i, j + 1)), ((i + 1, j), (i + 1, j + 1), (i, j + 1)))): c = ((i % 6) * 7 + (j % 6) * 11 + a * 5) % 5; e.polygon([(u * 2, v * 2) for u, v in (G(*w) for w in t)], fill=('#143253', '#17395d', '#12304f', '#1a3e64', '#153558')[c])
g.save(os.path.join(UI, 'unseen.avif'), quality=60, speed=4)
print('map', im.size, os.path.getsize(os.path.join(UI, 'map.avif')) // 1024, 'KB'); im.resize((1360, 1100), Image.LANCZOS).save(sys.argv[2]) if len(sys.argv) > 2 else None
