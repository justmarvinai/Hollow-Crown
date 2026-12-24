"""Draws the map of the field the way a clerk with good pens would: washes, ink and a little gold leaf.

node tools/mapdata.mjs map.json && python map.py map.json
"""
import sys, json, base64, os, math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage import measure
D = json.load(open(sys.argv[1])); M = D['map']; K = 32; W, H = int((M['x1'] - M['x0']) * K), int((M['z1'] - M['z0']) * K); OUTK = 16          # pixels per metre while drawing and when saved
F = {k: np.frombuffer(base64.b64decode(v), np.float32).reshape(D['h'], D['w']) for k, v in D['fields'].items()}; rng = np.random.default_rng(5)
P = lambda x, z: ((x - M['x0']) * K, (z - M['z0']) * K)
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
G = 8                                                     # washes are worked at an eighth of the ink
def up(a, k=G): return nd.zoom(a, (H / k / a.shape[0], W / k / a.shape[1]), order=1)[:H // k, :W // k]
f = {k: up(v) for k, v in F.items()}; h, w = f['road'].shape
def noise(s, seed): r = np.random.default_rng(seed); n = r.random((int(h / s) + 3, int(w / s) + 3)); return nd.gaussian_filter(nd.zoom(n, s, order=1)[:h, :w], s * .4)
n1, n2, n3 = noise(40, 1) - .5, noise(9, 2) - .5, noise(3, 3) - .5; wob = (n2 * 1.6 + n3 * .5)

# ---- washes on vellum
img = np.ones((h, w, 3), np.float32) * hx('#ead9b0'); img *= (1 + n1 * .16 + n2 * .05 + n3 * .05)[..., None]
def wash(m, col, a=.8, rim=.35, seed=0):
    """thin colour that gathers at its edges, as it does on skin"""
    global img; e = nd.gaussian_filter(m, 1.2); r = np.clip(e - nd.gaussian_filter(m, 7), 0, 1) * 2 * rim; d = np.clip(e * a * (1 + n1 * .9 + n2 * .5) + r * e, 0, 1)[..., None]; img = img * (1 - d) + img * hx(col) * 1.12 * d
worn = np.minimum(np.minimum(f['road'], f['track'] + .45), f['floor'] + .4) + wob * .25; bar = ss(.35, .6, f['barley'] + wob * .08); XX, ZZ = np.meshgrid(np.linspace(M['x0'], M['x1'], w), np.linspace(M['z0'], M['z1'], h)); f['pond'] = np.where((XX > -46) & (XX < -5) & (ZZ > 15) & (ZZ < 50), f['pond'], 9); pond = ss(.12, -.12, f['pond'] + wob * .1); way = ss(1.25, 1.0, worn); grass = (1 - bar) * (1 - pond) * (1 - way)
wash(grass, '#a9bd68', .72, .5); wash(grass * ss(.44, .7, noise(26, 9)), '#87a95a', .55, .3); hill = nd.gaussian_filter(f['height'], 3); gy, gx = np.gradient(hill); lit = np.clip((-(gx + gy)) * 1.7, -.5, .5); img *= (1 + np.clip(lit, -.16, .10) * grass)[..., None]
wash(bar, '#e2b450', .72, .4); wash(way, '#e8d3a0', .5, .2); wash(pond, '#63a3bb', .85, .7); wash(ss(-1.0, -3, f['pond']) * pond, '#3f83a8', .5, .1); wash(ss(.2, -.1, f['floor']), '#cfc3a4', .7, .3)
ink = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(ink); INK = (58, 34, 20); A = lambda c, a=255: (*c, a)
def pen(pts, wd=3, col=INK, a=235, wobble=1.6, close=False):
    """a quill line: thick and thin, never quite straight"""
    p = np.array(pts, float); p = np.vstack([p, p[:1]]) if close else p; L = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    if L[-1] < 1: return
    n = max(2, int(L[-1] / 14)); t = np.linspace(0, L[-1], n); q = np.c_[np.interp(t, L, p[:, 0]), np.interp(t, L, p[:, 1])] + nd.gaussian_filter1d(rng.normal(0, wobble * 2.2, (n, 2)), 1.6, axis=0); th = wd * (1 + .45 * nd.gaussian_filter1d(rng.normal(0, 1.6, n), 3))
    for i in range(n - 1): ww = max(1, int(round(th[i]))); d.line([tuple(q[i]), tuple(q[i + 1])], fill=A(col, a), width=ww); d.ellipse([q[i][0] - ww / 2, q[i][1] - ww / 2, q[i][0] + ww / 2, q[i][1] + ww / 2], fill=A(col, a))
def outline(field, level, wd, col=INK, a=220, mn=40):
    for c in measure.find_contours(field, level):
        if len(c) > mn: pen([(x * G, y * G) for y, x in c[::2]], wd, col, a, 1.0)
outline(way, .5, 4, (110, 74, 40), 210); outline(pond, .5, 5, (24, 58, 84), 235); outline(bar, .5, 4, (128, 82, 22), 220)
for lv in (-.7, -1.5): outline(f['pond'] + wob * .1, lv, 2.4, (32, 78, 110), 120)
X, Y = np.meshgrid(np.arange(w), np.arange(h))
def at(m, x, z): i, j = int((x - M['x0']) * K / G), int((z - M['z0']) * K / G); return m[min(h - 1, max(0, j)), min(w - 1, max(0, i))]
# ears of barley, row on row
for zi in np.arange(M['z0'], M['z1'], 1.55):
    for xi in np.arange(24, M['x1'], 1.05):
        x, z = xi + rng.normal(0, .1) + (int(zi / 1.55) % 2) * .5, zi + rng.normal(0, .1)
        if x > M['x1'] - .5 or at(bar, x, z) < .8: continue
        a, b = P(x, z); l = rng.normal(0, 3); pen([(a, b + 17), (a + l, b - 9)], 2.4, (126, 80, 20), 210, .5)
        for q in (-9, -3, 3): d.ellipse([a + l - 6.5, b + q - 5, a + l - .5, b + q + 1], fill=(156, 98, 24, 235)); d.ellipse([a + l + .5, b + q - 5, a + l + 6.5, b + q + 1], fill=(178, 118, 32, 235))
# grass tufts and flowers
for _ in range(2600):
    x, z = rng.uniform(M['x0'], M['x1']), rng.uniform(M['z0'], M['z1'])
    if at(grass, x, z) < .95: continue
    a, b = P(x, z)
    if rng.random() < .62:
        for q in (-6, 0, 6): d.line([(a + q, b), (a + q * 1.7, b - 11 - 4 * (q == 0))], fill=(74, 92, 40, 170), width=3)
    else: c = [(178, 44, 34), (52, 84, 168), (244, 238, 222), (222, 176, 48)][rng.integers(4)]; [d.ellipse([a + u - 3.6, b + v - 3.6, a + u + 3.6, b + v + 3.6], fill=(*c, 230)) for u, v in ((-4, 0), (4, 0), (0, -4), (0, 4))]
# crownwort in gold leaf
gold = Image.new('L', (W, H)); gd = ImageDraw.Draw(gold)
for _ in range(1500):
    x, z = rng.uniform(M['x0'], M['x1']), rng.uniform(M['z0'], M['z1'])
    if at(f['wort'], x, z) < .3 or rng.random() > at(f['wort'], x, z): continue
    a, b = P(x, z); r = rng.uniform(5, 9)
    for q in range(5): t = q * 1.2566 + rng.random(); d.ellipse([a + math.cos(t) * r - 4.5, b + math.sin(t) * r - 4.5, a + math.cos(t) * r + 4.5, b + math.sin(t) * r + 4.5], fill=(122, 78, 16, 255)); gd.ellipse([a + math.cos(t) * r - 3.4, b + math.sin(t) * r - 3.6, a + math.cos(t) * r + 2.8, b + math.sin(t) * r + 2.8], fill=255)
def blob(x, y, r, fill, line=INK, n=9, bump=.16, wd=3.4):
    t = np.linspace(0, 2 * math.pi, 70); rr = r * (1 - bump + bump * np.abs(np.sin(t * n / 2 + x))); p = [(x + math.cos(a) * q, y + math.sin(a) * q) for a, q in zip(t, rr)]; d.polygon(p, fill=fill); pen(p, wd, line, 235, .5)
def tree(x, z, r, apple=False, dark=False):
    a, b = P(x, z); r *= K; d.ellipse([a - r * .8, b + r * .12, a + r * 1.25, b + r * .85], fill=(60, 52, 24, 70)); d.polygon([(a - r * .13, b), (a + r * .13, b), (a + r * .2, b + r * .62), (a - r * .2, b + r * .62)], fill=(112, 74, 42, 255)); pen([(a - r * .13, b), (a - r * .2, b + r * .62)], 3); pen([(a + r * .13, b), (a + r * .2, b + r * .62)], 3)
    c = (104, 134, 62, 255) if not dark else (78, 108, 58, 255); blob(a, b - r * .35, r, c, n=11); blob(a - r * .24, b - r * .55, r * .55, (142, 166, 82, 255), (104, 134, 62), 8, .14, 1)
    for _ in range(9): t, q = rng.uniform(-.4, 2.2), rng.uniform(.45, .85); u, v = a + math.cos(t) * r * q, b - r * .35 + math.sin(t) * r * q; d.arc([u - 9, v - 7, u + 9, v + 7], 20, 160, fill=(52, 70, 30, 220), width=3)
    if apple:
        for _ in range(7): t, q = rng.uniform(0, 6.28), rng.uniform(.1, .75); u, v = a + math.cos(t) * r * q, b - r * .35 + math.sin(t) * r * q; d.ellipse([u - 6, v - 6, u + 6, v + 6], fill=(182, 40, 28, 255), outline=(90, 20, 14, 255), width=2)
def wall(x, z, ry, s):
    a, b = P(x, z); l = 1.5 * s * K; c, n = math.cos(ry), -math.sin(ry); d.line([(a - c * l + 5, b - n * l + 8), (a + c * l + 5, b + n * l + 8)], fill=(60, 52, 24, 90), width=16); d.line([(a - c * l, b - n * l), (a + c * l, b + n * l)], fill=A(INK), width=19); d.line([(a - c * l, b - n * l), (a + c * l, b + n * l)], fill=(196, 188, 168, 255), width=13)
    for q in np.linspace(-1, 1, 7)[:-1]: u, v = a + c * l * q, b + n * l * q; d.line([(u - n * 6, v + c * 6), (u + n * 6, v - c * 6)], fill=(92, 78, 62, 255), width=3)
def fence(x, z, ry, s):
    a, b = P(x, z); l = 1.5 * s * K; c, n = math.cos(ry), -math.sin(ry); pen([(a - c * l, b - n * l), (a + c * l, b + n * l)], 5, (98, 62, 34), 255, .6)
    for q in (-.9, 0, .9): u, v = a + c * l * q, b + n * l * q; d.rectangle([u - 4, v - 13, u + 4, v + 8], fill=(134, 90, 52, 255), outline=A(INK), width=2)
def house(x, z, ww, dd, hh, roof, door=True, thatch=False):
    a, b = P(x, z); u, v, q = ww * K / 2, dd * K / 2, hh * K; d.polygon([(a - u + 10, b + v + 8), (a + u + 26, b + v + 8), (a + u + 26, b - v), (a + u, b - v)], fill=(60, 52, 24, 80)); d.rectangle([a - u, b + v - q, a + u, b + v], fill=(232, 220, 192, 255)); [pen(e, 3.6) for e in ([(a - u, b + v - q), (a - u, b + v)], [(a + u, b + v - q), (a + u, b + v)], [(a - u, b + v), (a + u, b + v)])]
    for t in np.linspace(-.82, .82, 5): pen([(a + u * t, b + v - q), (a + u * t, b + v)], 3, (112, 74, 42))
    if door: d.rectangle([a - 12, b + v - q * .8, a + 12, b + v], fill=(70, 42, 24, 255))
    r = [(a - u * 1.1, b + v - q), (a - u * .78, b - v - q * .9), (a + u * .78, b - v - q * .9), (a + u * 1.1, b + v - q)]; d.polygon(r, fill=roof); pen(r, 4, close=True)
    for t in np.linspace(-.9, .9, 13): pen([(a + u * .78 * t, b - v - q * .85), (a + u * 1.06 * t, b + v - q * 1.04)], 2.4, (112, 40, 26) if not thatch else (128, 90, 40), 190, .8)
for p in sorted(D['props'], key=lambda p: p['z']):
    k, x, z, s = p['k'], p['x'], p['z'], p.get('s', 1)
    if not (M['x0'] - 2 < x < M['x1'] + 2 and M['z0'] - 3 < z < M['z1'] + 3): continue
    a, b = P(x, z)
    if k.startswith('oak'): tree(x, z, 2.7 * s, dark=k == 'oakB')
    elif k == 'apple': tree(x, z, 2.0 * s, True)
    elif k == 'poplar': d.ellipse([a - 24, b - 104, a + 24, b + 6], fill=(78, 108, 58, 255), outline=A(INK), width=3)
    elif k.startswith('bush'): blob(a, b, .9 * K * s, (112, 138, 70, 255), n=7)
    elif k.startswith('wall'): wall(x, z, p['ry'], s)
    elif k.startswith('fence'): fence(x, z, p['ry'], s)
    elif k.startswith('rock'): r = .75 * K * s; blob(a, b, r, (188, 182, 168, 255), n=5, bump=.1); pen([(a - r * .3, b - r * .5), (a + r * .1, b), (a, b + r * .5)], 2.6)
    elif k.startswith('menhir'): d.ellipse([a - 6, b, a + 34, b + 14], fill=(60, 52, 24, 90)); q = [(a - 15, b + 8), (a - 12, b - 40), (a, b - 50), (a + 12, b - 38), (a + 15, b + 8)]; d.polygon(q, fill=(196, 190, 176, 255)); pen(q, 3.6, close=True); pen([(a + 4, b - 36), (a + 6, b)], 2.4)
    elif k.startswith('stook') or k == 'rick': r = (1.9 if k == 'rick' else .62) * K * s; q = [(a - r, b + r * .5), (a - r * .75, b - r * .4), (a, b - r * 1.25), (a + r * .75, b - r * .4), (a + r, b + r * .5)]; d.polygon(q, fill=(222, 176, 84, 255)); pen(q, 3.4, close=True); [pen([(a, b - r * 1.05), (a + r * t, b + r * .4)], 2.4, (142, 96, 34), 220, .6) for t in (-.6, -.2, .2, .6)]
    elif k == 'cottage': house(x, z, 7 * s, 4 * s, 2.6 * s, (176, 78, 54, 255))
    elif k == 'barn': house(x, z, 11, 6.4, 3, (206, 160, 84, 255), thatch=True)
    elif k == 'gate': [(d.rectangle([a + t * 2.75 * K - 20, b - 92, a + t * 2.75 * K + 20, b + 18], fill=(206, 198, 180, 255), outline=A(INK), width=4), d.polygon([(a + t * 2.75 * K - 26, b - 92), (a + t * 2.75 * K, b - 128), (a + t * 2.75 * K + 26, b - 92)], fill=(176, 78, 54, 255), outline=A(INK))) for t in (-1, 1)]; d.rectangle([a - 2.4 * K, b - 66, a + 2.4 * K, b - 50], fill=(150, 104, 60, 255), outline=A(INK), width=3)
    elif k == 'jetty': [d.rectangle([a - 2.6 * K + i * 17, b - 26, a - 2.6 * K + i * 17 + 14, b + 26], fill=(156, 112, 70, 255), outline=A(INK), width=2) for i in range(10)]
    elif k == 'cart': q = [(a - 34, b - 16), (a + 34, b - 16), (a + 28, b + 12), (a - 28, b + 12)]; d.polygon(q, fill=(156, 108, 62, 255)); pen(q, 3.4, close=True); d.ellipse([a - 20, b - 2, a + 16, b + 34], outline=A(INK), width=5); pen([(a - 30, b + 4), (a - 74, b + 20)], 4)
    elif k == 'scarecrow': pen([(a, b + 12), (a, b - 52)], 5, (98, 62, 34)); pen([(a - 30, b - 34), (a + 30, b - 34)], 5, (98, 62, 34)); d.polygon([(a - 16, b - 36), (a + 16, b - 36), (a + 12, b - 2), (a - 12, b - 2)], fill=(70, 58, 66, 255)); d.ellipse([a - 10, b - 60, a + 10, b - 40], fill=(226, 196, 130, 255), outline=A(INK), width=3)
    elif k == 'shrine':
        for t in (-24, 0, 24): q = 34 + 14 * (t == 0); d.rectangle([a + t - 8, b - q, a + t + 8, b + 8], fill=(244, 236, 214, 255), outline=A(INK), width=3); gd.ellipse([a + t - 7, b - q - 28, a + t + 7, b - q - 4], fill=255); d.ellipse([a + t - 8, b - q - 29, a + t + 8, b - q - 3], fill=(178, 96, 20, 255))
    elif k == 'sign': pen([(a, b + 10), (a, b - 40)], 5, (98, 62, 34)); d.polygon([(a - 24, b - 42), (a + 18, b - 42), (a + 28, b - 33), (a + 18, b - 24), (a - 24, b - 24)], fill=(176, 126, 74, 255), outline=A(INK))
    elif k == 'banner': pen([(a, b + 6), (a, b - 78)], 4, (98, 62, 34)); d.polygon([(a, b - 78), (a + 34, b - 70), (a + 26, b - 54), (a + 34, b - 38), (a, b - 44)], fill=(44, 76, 164, 255), outline=A(INK))
for t in D['things']:
    a, b = P(t['x'], t['z'])
    if t['kind'] == 'hive': d.rectangle([a - 16, b, a + 16, b + 6], fill=(98, 62, 34, 255)); d.pieslice([a - 15, b - 28, a + 15, b + 26], 180, 360, fill=(226, 176, 72, 255), outline=A(INK), width=3)
    else: d.ellipse([a - 11, b - 11, a + 11, b + 11], fill=(150, 98, 54, 255), outline=A(INK), width=3)
# ---- put the ink on the washes, lay the gold, age the edges
im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC); im.paste(ink, (0, 0), ink); im = im.resize((W * OUTK // K, H * OUTK // K), Image.LANCZOS); o = np.asarray(im).astype(np.float32) / 255; g = np.asarray(gold.resize(im.size, Image.LANCZOS)).astype(np.float32) / 255; ge = nd.gaussian_filter(g, 1.2); gy, gx = np.gradient(ge); lg = np.clip(.75 - (gx + gy) * 5, .3, 1.6)[..., None]; o = o * (1 - g[..., None]) + np.clip(hx('#f0c04a') * lg, 0, 1) * g[..., None]
hh, ww = o.shape[:2]; r = np.random.default_rng(8); fib = nd.gaussian_filter(r.random((hh, ww)), (.6, 1.4)); o *= (1 + (fib - .5) * .22)[..., None]; UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'ui'); im = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)); im.save(os.path.join(UI, 'map.avif'), quality=62, speed=4)
# ---- blank vellum for what has not been seen yet, repeats
n = 512; v = np.ones((n, n, 3)) * hx('#e6d3a6'); r = np.random.default_rng(3); q = sum(nd.gaussian_filter(r.random((n, n)) - .5, s, mode='wrap') * s * a for s, a in ((60, .55), (18, .5), (1.2, .1))); v *= (1 + q * .55)[..., None]; Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).save(os.path.join(UI, 'vellum.avif'), quality=62, speed=4)
print('map', im.size, os.path.getsize(os.path.join(UI, 'map.avif')) // 1024, 'KB'); im.resize((1360, 1100), Image.LANCZOS).save(sys.argv[2]) if len(sys.argv) > 2 else None
