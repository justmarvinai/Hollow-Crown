"""Paints the map of a region over photographs of the real place from straight above, so map and world always agree.

npm run lab && IN=kingsacre OUT=<folder> node tools/shoot.mjs tools/survey.mjs 512 512 q=high     (twenty squares, a minute)
node tools/mapdata.mjs map.json [kingsacre|cross|upper|vault] && python map.py map.json <folder> [preview.png]        (the inn: IN=horse above, then map.py horse <folder>)
"""
import sys, json, base64, os, glob, re
import numpy as np, scipy.ndimage as nd
from PIL import Image, ImageDraw
from skimage import measure, color
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ui')
IN = sys.argv[1] == 'horse'; D = json.load(open(sys.argv[2] + '/plan_horse.json')) if IN else json.load(open(sys.argv[1])); M = D['map']; D['id'] = 'horse' if IN else D['id']; NAME = 'map' if D['id'] == 'kingsacre' else 'map_' + D['id']; DEEP = D['id'] == 'vault'; K = 48 if IN else 32 if DEEP else 16; W, H = round((M['x1'] - M['x0']) * K), round((M['z1'] - M['z0']) * K); rng = np.random.default_rng(5)
F = {k: np.frombuffer(base64.b64decode(v), np.float32).reshape(D['h'], D['w']) for k, v in D.get('fields', {}).items()}
big = lambda f: np.clip(nd.zoom(np.nan_to_num(f, posinf=99, neginf=-99).astype(np.float32), (H / f.shape[0], W / f.shape[1]), order=1), -99, 99)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); G = nd.gaussian_filter
def cloud(*sizes):
    """soft noise, 0 to 1 around a half"""
    n = sum(G(rng.random((H, W)).astype(np.float32) - .5, s, mode='wrap') * s for s in sizes); return np.clip(n / n.std() * .2 + .5, 0, 1)

# ---- the photographs, side by side
P = Image.new('RGB', (W, H)); near = lambda i: i.resize((384, 384), Image.LANCZOS) if IN else i
for f in glob.glob(os.path.join(sys.argv[2], D['id'] + '_*.png')):
    m = re.match(r'.*_(-?[\d.]+)_(-?[\d.]+)\.png$', f)
    if m: P.paste(near(Image.open(f).convert('RGB')), (round((float(m[1]) - M['x0']) * K), round((float(m[2]) - M['z0']) * K)))
photo = np.asarray(P, np.float32) / 255

# ---- brushwork: every spot takes the colour of its calmest side, so flowers run together and edges stay
def brush(im, r, parts=8):
    n = int(r * 3) | 1; y, x = np.mgrid[-n:n + 1, -n:n + 1]; a = np.arctan2(y, x); d = np.hypot(x, y); lum = im @ np.float32([.3, .59, .11]); up = down = 0
    for i in range(parts):
        t = (a - i * 2 * np.pi / parts + np.pi) % (2 * np.pi) - np.pi; k = np.exp(-(t / (np.pi / parts * 1.1)) ** 2) * np.exp(-(d / r) ** 2 / 2); k[n, n] = 1; k = (k / k.sum()).astype(np.float32)
        from scipy.signal import fftconvolve; g = lambda f: fftconvolve(np.pad(f, n, mode='reflect'), k, 'valid')
        mean = np.stack([g(im[..., c]) for c in range(3)], -1); var = np.clip(g(lum * lum) - g(lum) ** 2, 1e-6, None); w = (var ** -2.4)[..., None]; up = up + mean * w; down = down + w
    return up / down
if IN:   # a room: the floor plan is the photograph with a little brushwork and a dark rim
    im = brush(photo, 1.9); lab = color.rgb2lab(np.clip(im, 0, 1)); lab[..., 0] = np.clip(lab[..., 0] * 1.06 + 5, 0, 100); lab[..., 1:] *= .86; im = color.lab2rgb(lab); X, Z = np.meshgrid(M['x0'] + (np.arange(W) + .5) / K, M['z0'] + (np.arange(H) + .5) / K)
    x0, x1, z0, z1 = -8.32, 8.18, -5.72, 5.62; d = np.minimum.reduce([X - x0, x1 - X, Z - z0, z1 - Z]) + (cloud(5, 14) - .5) * .1; a = ss(-.06, .06, d); im = im * (1 - np.exp(-(d / .16) ** 2) * .6)[..., None] * (1 + (cloud(1, 2) - .5) * .1)[..., None]; out = Image.fromarray((np.dstack([np.clip(im, 0, 1), a]) * 255 + .5).astype(np.uint8), 'RGBA'); out.save(os.path.join(UI, 'map_horse.avif'), quality=62, speed=3); print('map_horse', out.size, os.path.getsize(os.path.join(UI, 'map_horse.avif')) // 1024, 'KB'); len(sys.argv) > 3 and out.save(sys.argv[3]); sys.exit()
if DEEP:   # a cellar: what is dug out of the rock, with a dark rim where the walls stand
    im = brush(photo, 2.6); lab = color.rgb2lab(np.clip(im, 0, 1)); lab[..., 0] = np.clip(58 + (lab[..., 0] - np.median(lab[..., 0][big(F['room']) > .5])) * .95, 0, 100); lab[..., 1:] = lab[..., 1:] * .8 + np.float32([1.5, 7]); im = color.lab2rgb(lab); R = big(F['room']) > .5; d = (nd.distance_transform_edt(~R) - nd.distance_transform_edt(R)) / K; d = d + (cloud(8, 20) - .5) * .22; a = ss(.86, .66, d); rim = np.exp(-(np.clip(d - .45, -9, 9) / .22) ** 2) * .55 + np.exp(-(d / .13) ** 2) * .3
    im = im * (1 - np.clip(rim, 0, .8))[..., None] * (1 + (cloud(1, 2.5) - .5) * .12 + (cloud(40, 90) - .5) * .14)[..., None]
if not DEEP: calm = brush(photo, 3.2); coarse = brush(calm, 6.5)
if not DEEP:
    worn, pond = big(F['worn']), big(F['pond']); X, Z = np.meshgrid(M['x0'] + (np.arange(W) + .5) / K, M['z0'] + (np.arange(H) + .5) / K)
    wet = ss(.25, -.1, pond) * ((X > -46) & (X < -5) & (Z > 15) & (Z < 50) if D['id'] == 'kingsacre' else (X > 34) & (X < 57) & (Z > -25) & (Z < -5) if D['id'] == 'upper' else (Z > 14) & (Z < 34)); speck = np.abs(photo - calm).mean(-1); busy = ss(.05, .16, G(speck, 5)) * ss(1.2, 2.2, worn) * (1 - wet)
    corn = big(F['barley']); mean = G(photo, (5, 5, 0)); mix = (coarse * .55 + mean * .45); im = calm * (1 - busy[..., None] * .82) + mix * busy[..., None] * .82; im = im * (1 - corn[..., None] * .9) + mean * corn[..., None] * .9
    im = im * (1 - wet[..., None]) + brush(G(photo, (2, 2, 0)), 7) * wet[..., None]

    # ---- colour: quieter greens and flowers, paler roads, so that what is marked on the map stands out
    lab = color.rgb2lab(np.clip(im, 0, 1)); L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2]); hue = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360; green = np.exp(-((hue - 112) / 24) ** 2); lab[..., 1:] *= (1 - .22 * green)[..., None]; lab[..., 1] -= 3.5 * green; lab[..., 0] = 50 + (L - 53) * 1.10 - 5 * green
    red = np.exp(-((hue - 45) / 22) ** 2) * busy; lab[..., 1] += 5 * red; lab[..., 2] -= 17 * red; lab[..., 0] += 6 * red; road = ss(1.3, .5, worn) * (1 - wet); lab[..., 0] += 7 * road + 4 * green
    rows = np.sin((X * .16 + Z) * 2 * np.pi / 1.5 + (cloud(20, 50) - .5) * 5); lab[..., 0] += corn * (9 + 3.2 * rows); lab[..., 1] -= corn * 7; lab[..., 2] += corn * 3; im = np.clip(color.lab2rgb(lab), 0, 1)

    # ---- ink: where two things meet, drawn with a pen that presses harder on the shaded side
    def pen(f, a, b, s=1.6): return G(f, a) - G(f, a * s)
    lum = G(calm @ np.float32([.3, .59, .11]), .8); quiet = 1 - .85 * busy; line = ss(.012, .05, -pen(lum, 1.5, 0)) * quiet; edge = lambda f, at, w: np.exp(-((f - at) / w) ** 2)
    ROOF = dict(inn=(7.8, 4.4), smithy=(5.1, 4.6), hall=(5.4, 4.2), houseA=(4.2, 3.4), houseB=(4.6, 3.2), houseC=(3.6, 3.2), barn=(6, 4), cottage=(4, 3), tithebarn=(10.6, 5.2), mill=(3.5, 3.5), chapel=(4.7, 3.7), crypt=(2.1, 2.2), stintrow=(6.6, 3.4), hut=(2.6, 2.4)); under = np.zeros((H, W), np.float32)
    for p in D['props']:
        if p['k'] in ROOF: a, (u, v), s = p.get('ry', 0), ROOF[p['k']], p.get('s', 1); dx, dz = X - p['x'], Z - p['z']; under = np.maximum(under, (np.abs(dx * np.cos(a) - dz * np.sin(a)) < u * s) & (np.abs(dx * np.sin(a) + dz * np.cos(a)) < v * s))
    under = G(under, 1.5); wob = (cloud(9, 22) - .5) * .5; shore = edge(pond + wob * .4, .1, .11) * (np.abs(np.gradient(wet)[0]) + np.abs(np.gradient(wet)[1]) + G(wet, 6) > .02); way = edge(worn + wob, 1.32, .10) * (1 - G(wet, 5)) * .75 * (1 - under); press = .55 + .75 * cloud(14, 40); ink = np.clip(line * .62 + (shore * .95 + way * .8) * press, 0, .88)
    for d, k in ((.9, .5), (1.7, .3), (2.6, .18)): ink = np.maximum(ink, edge(-pond + wob * .5, d, .07) * wet * k * press)       # rings on the water, as map makers draw them
    grain = 1 + (cloud(.8, 2) - .5) * .10 + (cloud(30, 70) - .5) * .12; im = im * grain[..., None]; im = im * (1 - ink[..., None]) + np.float32([.12, .13, .17]) * ink[..., None]

# ---- the sheet ends a few steps behind the last wall, with a brushed edge
if not DEEP: b = {'kingsacre': (-62.5, 65.5, -53.4, 50.6), 'cross': (-40.4, 42.2, -39, 36.4), 'upper': (-66, 66, -56.4, 54)}[D['id']]; inside = np.minimum.reduce([X - b[0], b[1] - X, Z - b[2], b[3] - Z]); inside = inside + (cloud(22, 45) - .5) * 5 + (cloud(6, 12) - .5) * 1.5; a = ss(-.6, 1.1, inside); rim = np.exp(-((inside - 1.4) / .8) ** 2) * .22; im = im * (1 - rim[..., None])
out = Image.fromarray((np.dstack([np.clip(im, 0, 1), a]) * 255 + .5).astype(np.uint8), 'RGBA'); out.save(os.path.join(UI, NAME + '.avif'), quality=62, speed=3)

# ---- land nobody has walked yet: a blue chart with the lie of the land in fine lines. It tells nothing about roads or houses
S = 8; w, h = W * S // K, H * S // K; Q = 2; hh = nd.zoom(F['height'].astype(np.float32), (h * Q / D['h'], w * Q / D['w']), order=1); free = G(hh, 26 * Q) * 1.6 + sum(G(rng.random((h * Q, w * Q)) - .5, s * Q) * s * Q * k for s, k in ((26, 2.4), (60, 3.6))); free = (free - free.min()) / np.ptp(free)
sheet = Image.new('RGB', (w * Q, h * Q), '#11294c'); d = ImageDraw.Draw(sheet, 'RGBA')
for i in range(1, 27):
    for c in measure.find_contours(free, i / 27): c = [(q[1], q[0]) for q in c[::3]]; len(c) > 8 and d.line(c, fill=(126, 172, 224, 92 if i % 5 == 0 else 44), width=3 if i % 5 == 0 else 2, joint='curve')
step = 20 * S * Q; [d.line([(x, 0), (x, h * Q)], fill=(126, 172, 224, 30), width=2) for x in range(int((-M['x0'] % 20) * S * Q), w * Q, step)]; [d.line([(0, y), (w * Q, y)], fill=(126, 172, 224, 30), width=2) for y in range(int((-M['z0'] % 20) * S * Q), h * Q, step)]
sheet = np.asarray(sheet.resize((w, h), Image.LANCZOS), np.float32) / 255; W, H = w, h; sheet = sheet * (1 + (cloud(1, 3) - .5) * .10 + (cloud(40, 90) - .5) * .34)[..., None]; blank = Image.fromarray((np.clip(sheet, 0, 1) * 255).astype(np.uint8)); blank.save(os.path.join(UI, NAME.replace('map', 'chart') + '.avif'), quality=52, speed=3)
for n in (NAME, NAME.replace('map', 'chart')): print(n, os.path.getsize(os.path.join(UI, n + '.avif')) // 1024, 'KB')
if len(sys.argv) > 3: v = blank.resize(out.size, Image.LANCZOS); v.paste(out, (0, 0), out); v.save(sys.argv[3])
