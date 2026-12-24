"""A small metalworker: draws shapes as height, then lights them as gilt, steel, enamel, gems or glass.

Sizes are in CSS pixels at 1080p. Everything is worked at four times that and saved at twice.
"""
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
import os, re, math
OUT, WORK = 2, 4
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..'); UI = os.path.join(REPO, 'assets', 'ui')


def lin(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t


def curve(d, n=14):
    """M L C Q Z, absolute, into lists of points"""
    T = re.findall(r'[MLCQZ]|-?\d*\.?\d+', d); out = []; cur = []; i = 0; c = 'M'; p = (0, 0)
    def num():
        nonlocal i; v = float(T[i]); i += 1; return v
    while i < len(T):
        if T[i] in 'MLCQZ':
            c = T[i]; i += 1
            if c == 'Z': out.append((cur, True)); cur = []; continue
        if c == 'M':
            if cur: out.append((cur, False))
            p = (num(), num()); cur = [p]; c = 'L'
        elif c == 'L': p = (num(), num()); cur.append(p)
        elif c == 'Q':
            a = (num(), num()); b = (num(), num())
            for k in range(1, n + 1): t = k / n; cur.append(tuple((1 - t) ** 2 * p[j] + 2 * t * (1 - t) * a[j] + t * t * b[j] for j in (0, 1)))
            p = b
        elif c == 'C':
            a = (num(), num()); b = (num(), num()); e = (num(), num())
            for k in range(1, n + 1): t = k / n; cur.append(tuple((1 - t) ** 3 * p[j] + 3 * t * (1 - t) ** 2 * a[j] + 3 * t * t * (1 - t) * b[j] + t ** 3 * e[j] for j in (0, 1)))
            p = e
    if cur: out.append((cur, False))
    return out


def place(pts, x=0, y=0, s=1, a=0, flip=False):
    c, n = math.cos(math.radians(a)), math.sin(math.radians(a)); r = []
    for u, v in pts:
        if flip: u = -u
        r.append((x + (u * c - v * n) * s, y + (u * n + v * c) * s))
    return r


class Relief:
    """a height map in CSS pixels; zero means nothing there"""
    def __init__(s, w, h, k=WORK): s.w, s.h, s.k = w, h, k; s.H = np.zeros((int(h * k), int(w * k)), np.float32)
    def grid(s, x0=None, y0=None, x1=None, y1=None):
        k = s.k; H, W = s.H.shape
        if x0 is None: x0, y0, x1, y1 = 0, 0, s.w, s.h
        i0, i1, j0, j1 = max(0, int(x0 * k)), min(W, int(x1 * k) + 2), max(0, int(y0 * k)), min(H, int(y1 * k) + 2)
        if i1 <= i0 or j1 <= j0: return None
        X, Y = np.meshgrid((np.arange(i0, i1) + .5) / k, (np.arange(j0, j1) + .5) / k); return X.astype(np.float32), Y.astype(np.float32), (slice(j0, j1), slice(i0, i1))
    def put(s, q, h, mode='max', base=0):
        if mode == 'max': s.H[q] = np.maximum(s.H[q], np.where(h > 0, h + base, 0))
        elif mode == 'cut': s.H[q] = np.where(h > 0, 0, s.H[q])
        elif mode == 'sink': s.H[q] = np.where(s.H[q] > 0, np.maximum(.02, s.H[q] - h), 0)
        else: s.H[q] = np.where((s.H[q] > 0) | (h > 0), s.H[q] + h, 0)
    def ell(s, x, y, a, b, ang=0, H=None, mode='max', base=0, p=.5):
        r = max(a, b) + 1; g = s.grid(x - r, y - r, x + r, y + r)
        if g is None: return s
        X, Y, q = g; c, n = math.cos(math.radians(ang)), math.sin(math.radians(ang)); u, v = (X - x) * c + (Y - y) * n, -(X - x) * n + (Y - y) * c; e = 1 - (u / a) ** 2 - (v / b) ** 2; s.put(q, (H if H is not None else min(a, b)) * np.maximum(e, 0) ** p, mode, base); return s
    def stroke(s, pts, w0, w1=None, H=None, mode='max', base=0, flat=False, taper=None):
        """a tapering rod along the points. taper(t) overrides the width"""
        w1 = w0 if w1 is None else w1; pts = np.array(pts, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; T = L / max(L[-1], 1e-6); W = np.array([taper(t) for t in T]) if taper else mix(w0, w1, T); m = W.max() + 1
        g = s.grid(pts[:, 0].min() - m, pts[:, 1].min() - m, pts[:, 0].max() + m, pts[:, 1].max() + m)
        if g is None: return s
        X, Y, q = g; best = np.zeros(X.shape, np.float32)
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; d = b - a; l2 = d @ d
            if l2 < 1e-9: continue
            t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / l2, 0, 1); r = np.hypot(X - a[0] - d[0] * t, Y - a[1] - d[1] * t); w = mix(W[i], W[i + 1], t); e = 1 - (r / np.maximum(w, 1e-3)) ** 2
            best = np.maximum(best, (np.minimum(1, np.maximum(e, 0) * 2.2) if flat else np.sqrt(np.maximum(e, 0))) * (w if H is None else H * w / max(W.max(), 1e-3)))
        s.put(q, best, mode, base); return s
    def mask(s, polys, holes=()):
        k = s.k; im = Image.new('L', (s.H.shape[1], s.H.shape[0])); d = ImageDraw.Draw(im)
        for p in polys: d.polygon([(x * k, y * k) for x, y in p], fill=255)
        for p in holes: d.polygon([(x * k, y * k) for x, y in p], fill=0)
        return np.asarray(im) > 127
    def poly(s, polys, bevel=2, H=2, shape='round', mode='max', base=0, holes=(), dome=0):
        if isinstance(polys, str): polys = [p for p, _ in curve(polys)]
        m = s.mask(polys, holes); return s.plate(m, bevel, H, shape, mode, base, dome)
    def plate(s, m, bevel=2, H=2, shape='round', mode='max', base=0, dome=0):
        ys, xs = np.where(m)
        if not len(ys): return s
        b = 4; q = (slice(max(0, ys.min() - b), ys.max() + b), slice(max(0, xs.min() - b), xs.max() + b)); m = m[q]; d = nd.distance_transform_edt(m).astype(np.float32) / s.k; t = np.clip(d / bevel, 0, 1)
        h = {'round': lambda: np.sqrt(np.maximum(0, 1 - (1 - t) ** 2)), 'flat': lambda: t, 'cove': lambda: 1 - np.sqrt(np.maximum(0, 1 - t * t)) * .999, 'soft': lambda: t * t * (3 - 2 * t)}[shape]() * H
        if dome: h = h + dome * np.sqrt(np.maximum(d, 0) / max(d.max(), 1e-3)) * m
        s.put(q, np.where(m, np.maximum(h, .02), 0), mode, base); return s
    def text(s, t, x, y, size, font, bevel=2, H=2, anchor='mm', shape='round', mode='max', base=0, spread=0):
        k = s.k; im = Image.new('L', (s.H.shape[1], s.H.shape[0])); ImageDraw.Draw(im).text((x * k, y * k), t, font=ImageFont.truetype(font, int(size * k)), fill=255, anchor=anchor, stroke_width=int(spread * k)); return s.plate(np.asarray(im) > 127, bevel, H, shape, mode, base)
    # ---- our own ornaments
    def ear(s, x, y, a, L=40, n=7, size=1, bend=0, awn=1, H=1, stem=.35, mode='max', base=0):
        """an ear of barley. x y = foot of the stem, a = direction it points in degrees (0 = right, -90 = up)"""
        f = lambda t: (x + L * t * math.cos(math.radians(a + bend * t * .5)), y + L * t * math.sin(math.radians(a + bend * t * .5))); g = lambda t: a + bend * t
        s.stroke([f(t) for t in np.linspace(0, 1, 12)], 1.25 * size, .8 * size, H=1.3 * H * size, mode=mode, base=base)
        for i in range(n):
            t = stem + (1 - stem) * (i + .5) / n; px, py = f(t); q = g(t); k = size * (1.05 - .3 * abs(i / (n - 1) - .35))
            for sd in (-1, 1):
                b = q + sd * 27; c, r = math.cos(math.radians(b)), math.sin(math.radians(b)); gx, gy = px + c * 3.2 * k, py + r * 3.2 * k
                if awn: w = math.radians(q + sd * 13); s.stroke([(gx + c * 2, gy + r * 2), (gx + math.cos(w) * 13 * k * awn + c * 2, gy + math.sin(w) * 13 * k * awn + r * 2)], .55 * size, .22 * size, H=.8 * H * size, mode=mode, base=base)
                s.ell(gx, gy, 4.5 * k, 2.15 * k, b, H=2.5 * H * k, mode=mode, base=base)
        px, py = f(1); s.ell(px, py, 4.4 * size, 2 * size, g(1), H=2.5 * H * size, mode=mode, base=base); return s
    def thorn(s, pts, w, side=1, every=11, size=5, H=None, base=0):
        """a bramble rod"""
        s.stroke(pts, w, w * .55, H=H, base=base); pts = np.array(pts, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; d = every * .6; sd = side
        while d < L[-1] - every * .4:
            i = np.searchsorted(L, d) - 1; t = (d - L[i]) / max(L[i + 1] - L[i], 1e-6); p = mix(pts[i], pts[i + 1], t); v = pts[i + 1] - pts[i]; v = v / np.hypot(*v); nrm = np.array([-v[1], v[0]]) * sd; z = size * (1 - .4 * d / L[-1]); s.stroke([p, p + nrm * z * .5 + v * z * .12, p + nrm * z + v * z * .6], w * .75, .15, H=H, base=base); d += every; sd = -sd if side == 0 else sd
            if side == 0 and sd == 0: sd = 1
        return s


def edge(R, pts, closed=True):
    """signed distance to an outline (inside positive) and the way along it, for mouldings"""
    X, Y, _ = R.grid(); pts = np.array(pts, float); n = len(pts); D = np.full(X.shape, 1e9, np.float32); A = np.zeros(X.shape, np.float32); run = 0.
    for i in range(n if closed else n - 1):
        a, b = pts[i], pts[(i + 1) % n]; d = b - a; l = np.hypot(*d); t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / (l * l), 0, 1); r = np.hypot(X - a[0] - d[0] * t, Y - a[1] - d[1] * t); m = r < D; D = np.where(m, r, D); A = np.where(m, run + t * l, A); run += l
    if closed: D = np.where(R.mask([pts.tolist()]), D, -D)
    return D, A, run
def tor(D, c, w, H=None): return (H if H is not None else w) * np.sqrt(np.maximum(0, 1 - ((D - c) / w) ** 2))
def flat(D, a, b, H, bev=1.): return H * np.clip(np.minimum(D - a, b - D) / bev, 0, 1) * ((D > a) & (D < b))
def beads(D, A, run, c, r, gap=1.08, H=None): n = max(1, round(run / (2 * r * gap))); p = run / n; u = (A % p) - p / 2; return (H or r) * np.sqrt(np.maximum(0, 1 - ((D - c) ** 2 + u * u) / (r * r)))
def rope(D, A, run, c, w, pitch=7, H=None): n = max(1, round(run / pitch)); p = run / n; return tor(D, c, w, H) * (.72 + .28 * np.abs(np.sin(np.pi * (A / p + (D - c) / (w * 2.4)))) ** .7)
def cutbox(x0, y0, x1, y1, c, notch=0):
    if not notch: return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]
    o = []
    for cx, cy, sx, sy, sw in ((x0, y0, 1, 1, 0), (x1, y0, -1, 1, 1), (x1, y1, -1, -1, 0), (x0, y1, 1, -1, 1)):
        a = math.pi / 2 * np.linspace(0, 1, 9); p = [(cx + sx * c * math.sin(t), cy + sy * c * math.cos(t)) for t in a]; o += p if not sw else p[::-1]
    return o


NOISE = None
def noise(h, w, f, seed=3):
    r = np.random.default_rng(seed); n = r.random((int(h / f) + 3, int(w / f) + 3)).astype(np.float32); z = nd.zoom(n, f, order=1)[:h, :w]; return nd.gaussian_filter(z, f * .35) if f > 2 else z


def sky(rx, ry, rz):
    """the room the metal reflects: a bright window up left, warm floor, dark walls"""
    up = -ry; e = .10 + .55 * ss(-.1, .95, up) + .30 * ss(.2, -.9, up) * .55 - .10 * np.exp(-((up + .12) / .16) ** 2); lx, ly, lz = -.46, -.66, .59; d = np.clip(rx * lx + ry * ly + rz * lz, -1, 1); e = e + .40 * ss(.45, 1, rz) + 1.35 * np.exp((d - 1) * 9) + 2.4 * np.exp((d - 1) * 70); lx, ly, lz = .62, .5, .6; d = rx * lx + ry * ly + rz * lz; return np.maximum(.03, e + .32 * np.exp((d - 1) * 14))


class Art:
    def __init__(s, w, h, k=WORK): s.w, s.h, s.k = w, h, k; s.c = np.zeros((int(h * k), int(w * k), 3), np.float32); s.a = np.zeros((int(h * k), int(w * k)), np.float32)
    def relief(s): return Relief(s.w, s.h, s.k)
    def over(s, rgb, a, q=(slice(None), slice(None))): a = np.clip(a, 0, 1); s.c[q] = s.c[q] * (1 - a[..., None]) + rgb * a[..., None]; s.a[q] = s.a[q] + a - s.a[q] * a; return s
    def box(s, m, pad):
        ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; p = int(pad * s.k) + 2
        if not len(ys): return (slice(0, 1), slice(0, 1))
        return (slice(max(0, ys[0] - p), ys[-1] + p + 1), slice(max(0, xs[0] - p), xs[-1] + p + 1))
    def shadow(s, m, blur=3, dy=2, dark=.7, out=True):
        k = s.k; q = s.box(m, blur * 3.2 + abs(dy)); b = nd.shift(nd.gaussian_filter(m[q].astype(np.float32), blur * k), (dy * k, 0), order=0); b = np.clip(b * 1.35, 0, 1) * dark
        if out: return s.over(np.zeros(3, np.float32), b, q)
        s.c[q] *= (1 - b * (s.a[q] > .01))[..., None]; return s
    def normal(s, H, soft=.35, steep=1.): h = nd.gaussian_filter(H, soft * s.k) * s.k * steep; gy, gx = np.gradient(h); n = np.sqrt(gx * gx + gy * gy + 1); return -gx / n, -gy / n, 1 / n
    def metal(s, R, col='#d2a24a', deep='#4a2a12', shadow=(3, 2, .75), rough=.07, soft=.35, steep=1., tarnish=.75, seed=1, mask=None, out=True, bright=1.):
        """dull gilt by default"""
        H = R.H if isinstance(R, Relief) else R; m = H > 0 if mask is None else mask
        if shadow: s.shadow(m, *shadow, out=out)
        q = s.box(m, 5); H, m = H[q], m[q]; h, w = H.shape
        t = (noise(h, w, 3 * s.k // 2, seed) - .5) * .35 + (noise(h, w, 9 * s.k // 2, seed + 1) - .5) * .9; nx, ny, nz = s.normal(H + t * rough * 1.6, soft, steep); rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1; e = sky(rx, ry, rz) * bright
        cav = np.clip((nd.gaussian_filter(H, 2.2 * s.k) - H) * .34, 0, 1) + np.clip((nd.gaussian_filter(H, .8 * s.k) - H) * .7, 0, 1); hi = np.clip((H - nd.gaussian_filter(H, 1.2 * s.k)) * .5, 0, .5); col, deep = lin(col), lin(deep); wear = np.clip(noise(h, w, 14 * s.k // 2, seed + 5) * 1.5 - .45, 0, 1)
        k = np.clip(cav * 1.5 * tarnish + wear * .16 * tarnish, 0, 1)[..., None]; base = mix(np.broadcast_to(col, (h, w, 3)), np.broadcast_to(deep, (h, w, 3)), k); white = np.clip((e - 1.1) * .55, 0, 1)[..., None]; rgb = base * e[..., None] * (1.12 + hi[..., None]) * (1 - .55 * np.clip(cav, 0, 1))[..., None]; rgb = mix(rgb, np.minimum(rgb * 1.3 + .12, 1.6) * lin('#fff0cf'), white * .85); return s.over(rgb / (1 + .18 * rgb), m.astype(np.float32), q)
    def steel(s, R, **k): return s.metal(R, **{**dict(col='#b9c0c6', deep='#2a2d33', tarnish=.6), **k})
    def enamel(s, m, col, pattern=None, glow=.55, gloss=1., edge_dark=.65, seed=9, shine=None):
        """glass over engraved metal. pattern: height of the engraving, about -1 to 1"""
        q = s.box(m, 1); m = m[q]; pattern = None if pattern is None else pattern[q]; h, w = m.shape; col = lin(col); d = nd.distance_transform_edt(m).astype(np.float32) / s.k; dm = max(d.max(), 1); body = .45 + glow * ss(0, dm, d) - edge_dark * .5 * np.exp(-d / 2.2); v = (noise(h, w, 22 * s.k // 2, seed) - .5) * .22; f = body + v
        if pattern is not None: gy, gx = np.gradient(pattern * s.k * .55); f = f * (1 + np.clip(-(gx * .5 + gy * .85), -.55, .9))
        rgb = col * np.maximum(f, .05)[..., None]; ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); u, z = (X - x0) / max(x1 - x0, 1), (Y - y0) / max(y1 - y0, 1); sh = ss(.55, .0, z + .5 * (u - .5) ** 2 * 4 + .08 * (u - .3)) * ss(0, 6, d) if shine is None else shine; rgb = rgb + (sh * .085 * gloss)[..., None] * lin('#dff0ff') + (np.exp(-((d - 1.6) / .7) ** 2) * .10 * gloss * ss(.62, .1, (Y - y0) / max(y1 - y0, 1)))[..., None]; return s.over(rgb.astype(np.float32), m.astype(np.float32), q)
    def cab(s, x, y, a, b=None, col='#1c4fb0', lit=1.):
        """a polished round stone"""
        b = b or a; k = s.k; Y, X = np.mgrid[0:s.a.shape[0], 0:s.a.shape[1]].astype(np.float32); u, v = ((X + .5) / k - x) / a, ((Y + .5) / k - y) / b; r2 = u * u + v * v; m = np.clip((1 - np.sqrt(r2)) * min(a, b) * k + .5, 0, 1); z = np.sqrt(np.maximum(0, 1 - r2)); col = lin(col); deep = .16 + .5 * ss(-.7, .9, u * .5 + v * .8) * (1 + .5 * z) + .25 * np.exp(-((u - .28) ** 2 + (v - .42) ** 2) * 6); rgb = col * (deep * lit * 1.8)[..., None]; hl = np.exp(-(((u + .32) / .26) ** 2 + ((v + .42) / .17) ** 2) ** 1.6) * .85 + .22 * np.exp(-((np.sqrt(r2) - .86) / .06) ** 2) * (v < 0); return s.over((rgb + (hl * .8)[..., None]).astype(np.float32), m)
    def cut(s, pts, col='#1c4fb0', table=.5, lit=1.):
        """a cut stone with flat faces. pts = outline"""
        pts = np.array(pts, float); c = pts.mean(0); R = s.relief(); X, Y, _ = R.grid(); n = len(pts); h = np.full(X.shape, 1e9, np.float32); idx = np.zeros(X.shape, int); inr = 1e9
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]; d = b - a; q = np.array([-d[1], d[0]]) / np.hypot(*d)
            if (c - a) @ q < 0: q = -q
            inr = min(inr, (c - a) @ q); e = (X - a[0]) * q[0] + (Y - a[1]) * q[1]; idx = np.where(e < h, i, idx); h = np.minimum(h, e)
        m = np.clip(h * s.k + .5, 0, 1); T = h > inr * (1 - table); g = np.zeros(X.shape, np.float32)
        for i in range(n): a, b = pts[i], pts[(i + 1) % n]; q = (a + b) / 2 - c; q = q / np.hypot(*q); g = np.where(idx == i, .34 + .55 * max(0, q @ np.array([.45, .85])) + .62 * max(0, q @ np.array([-.55, -.83])) ** 2, g)
        u, v = (X - c[0]) / inr, (Y - c[1]) / inr; inner = .30 + .42 * ss(-1, 1, u * .5 + v) + .22 * (np.abs(np.sin(u * 3.1 + v * 2.2) * np.sin(u * 2.3 - v * 3.7)) > .55); g = np.where(T, inner, g); rgb = lin(col) * (g * lit * 1.9)[..., None]; hl = T * np.exp(-(((u + .16) / .3) ** 2 + ((v + .22) / .1) ** 2)) * .5 + np.exp(-((h - inr * (1 - table)) / .35) ** 2) * .22 + np.exp(-((h - .35) / .3) ** 2) * .15; return s.over((rgb + hl[..., None] * .8).astype(np.float32), m)
    def tint(s, f): s.c = f(s.c); return s
    def image(s, out=OUT):
        k = s.k // out; H, W = s.a.shape[0] // k * k, s.a.shape[1] // k * k; c = (s.c[:H, :W]).reshape(H // k, k, W // k, k, 3).mean((1, 3)); a = s.a[:H, :W].reshape(H // k, k, W // k, k).mean((1, 3)); rgb = srgb(c / np.maximum(a, 1e-4)[..., None]); return Image.fromarray((np.dstack([rgb, np.clip(a, 0, 1)]) * 255 + .5).astype(np.uint8), 'RGBA')
    def save(s, name, q=82, out=OUT): os.makedirs(UI, exist_ok=True); im = s.image(out); im.save(os.path.join(UI, name + '.avif'), quality=q, speed=4); print(name, im.size, os.path.getsize(os.path.join(UI, name + '.avif')) // 1024, 'KB', flush=True); return im


def font(pkg, w):
    """our fonts come as web fonts; Pillow wants plain ones"""
    p = f'/tmp/hc-{pkg}-{w}.ttf'
    if not os.path.exists(p):
        from fontTools.ttLib import TTFont
        f = TTFont(os.path.join(REPO, 'node_modules', '@fontsource', pkg, 'files', f'{pkg}-latin-{w}-normal.woff2')); f.flavor = None; f.save(p)
    return p
