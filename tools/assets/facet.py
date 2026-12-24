"""Toy-like art for the interface: everything is built from flat facets, lit from the upper left, with bright cut edges.

A Toy is a sheet. Put pieces on it with cast() (a bevelled plate), mesh() and its helpers (blade, relief, ring, gem, ball), then lay() to paint
them. Units are interface pixels at 1080p; pictures are saved at twice that. x runs right, y runs down, z towards you.
"""
import math, os, re
import numpy as np
from numba import njit
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import Delaunay
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ui')
L = np.array([-.44, -.72, .54]); L = L / np.linalg.norm(L)
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
mixc = lambda a, b, t: a + (b - a) * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- materials: six stops from shadow to light
STOPS = np.array([0, .24, .44, .61, .80, 1.])
RAMP = {k: np.stack([hx(c) for c in v.split()]) for k, v in dict(
    gold='#4b1c12 #8f4119 #cf7c20 #efae36 #ffdb62 #fff6bd', brass='#33140f #6a3318 #a4662a #cf9640 #edc86e #fbeab4', steel='#1b2440 #44587f #7e95b8 #b3c5dc #dfeaf6 #ffffff',
    pewter='#171b2c #343d58 #56617f #7a86a3 #a6b1c8 #dbe3f0', iron='#0d101c #20273a #37415a #525e7a #7d8aa6 #b8c3d8', wood='#2a1210 #55281b #854626 #b06a38 #d29355 #f0c68c', bone='#4a3040 #8d6c66 #c9ab8f #ecd9b8 #fbf0d6 #ffffff',
    straw='#5a2a12 #a05d1e #d69636 #f3c558 #ffe48c #fff8cf', leather='#23100f #46211a #6f3a25 #96573a #bd7f55 #e2b189', navy='#040a18 #081428 #0e2340 #16345a #2b557f #5d8fb8').items()}
def ramp(m):
    if m in RAMP: return RAMP[m]
    kind, c = m.split(':') if ':' in m else ('paint', m); c = hx(c); w = np.ones(3, np.float32); d = np.array([.05, .03, .14], np.float32); cold = lambda k, a: mixc(c * k, d, a)
    if kind == 'gem': r = [cold(.34, .25), cold(.62, .1), c * .86, np.clip(c * 1.12, 0, 1), mixc(c, w, .52), w]
    else: r = [cold(.26, .35), cold(.5, .2), cold(.78, .06), c, mixc(c, w, .22), mixc(c, w, .55)]
    RAMP[m] = np.stack(r).astype(np.float32); return RAMP[m]


# ---------------------------------------------------------------- shapes as lists of points
def curve(d, n=5):
    """a path like 'M0 0 L4 4 Q.. C..' as polygons; n = pieces per bend, few on purpose"""
    T = re.findall(r'[MLCQZ]|-?\d*\.?\d+', d); out, p, i = [], [], 0; c = 'M'
    while i < len(T):
        if T[i] in 'MLCQZ':
            c = T[i]; i += 1
            if c == 'Z': out.append((p, True)); p = []
            continue
        q = [float(v) for v in T[i:i + {'M': 2, 'L': 2, 'Q': 4, 'C': 6}[c]]]; i += len(q); a = p[-1] if p else None
        if c in 'ML':
            if c == 'M' and p: out.append((p, False)); p = []
            p.append((q[0], q[1])); c = 'L'
        else: P = [a] + [(q[j], q[j + 1]) for j in range(0, len(q), 2)]; k = len(P) - 1; p += [tuple(sum(math.comb(k, j) * (1 - t) ** (k - j) * t ** j * P[j][x] for j in range(k + 1)) for x in (0, 1)) for t in np.linspace(0, 1, n + 1)[1:]]
    if p: out.append((p, False))
    return out
def poly(d, n=5): return curve(d, n)[0][0]
def cutbox(x0, y0, x1, y1, c): return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]
def ngon(x, y, r, n, a=0, ry=None): return [(x + r * math.cos(a + i / n * 2 * math.pi), y + (ry or r) * math.sin(a + i / n * 2 * math.pi)) for i in range(n)]
def diamond(x, y, a, b=None): return [(x, y - (b or a)), (x + a, y), (x, y + (b or a)), (x - a, y)]
def move(p, x=0, y=0, s=1, a=0, flip=False, cx=0, cy=0): c, n = math.cos(math.radians(a)) * s, math.sin(math.radians(a)) * s; return [(x + (-1 if flip else 1) * (u - cx) * c - (v - cy) * n, y + (-1 if flip else 1) * (u - cx) * n + (v - cy) * c) for u, v in p]
def area(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
def hewn(p, rng, step=30, amp=.5, nicks=0, deep=2.6):
    """edges cut by hand: a little uneven, with a few dents"""
    s = 1 if area(p) > 0 else -1; o = []
    for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]):
        l = math.hypot(x1 - x0, y1 - y0); o.append((x0, y0)); n = int(l / step); nx, ny = -(y1 - y0) / max(l, 1e-6) * s, (x1 - x0) / max(l, 1e-6) * s
        for i in range(1, n): t = (i + rng.uniform(-.28, .28)) / n; q = rng.uniform(-amp, amp); o.append((x0 + (x1 - x0) * t + nx * q, y0 + (y1 - y0) * t + ny * q))
    for _ in range(nicks):
        for _ in range(20):
            i = rng.integers(len(o)); (x0, y0), (x1, y1) = o[i], o[(i + 1) % len(o)]; l = math.hypot(x1 - x0, y1 - y0)
            if l > 11: break
        else: break
        t = rng.uniform(.3, .7); w = rng.uniform(1.8, 3.6) / l; d = deep * rng.uniform(.6, 1.1); nx, ny = -(y1 - y0) / l * s, (x1 - x0) / l * s; f = lambda a, b: (x0 + (x1 - x0) * a + nx * b, y0 + (y1 - y0) * a + ny * b); o[i + 1:i + 1] = [f(t - w, 0), f(t + w * .25, d), f(t + w, .15)]
    return o


# ---------------------------------------------------------------- rasterising
@njit(cache=True)
def _tris(P, F, Z, I):
    H, W = Z.shape
    for t in range(len(P)):
        a, b, c = P[t]; x0, x1 = max(0, int(min(a[0], b[0], c[0]))), min(W - 1, int(max(a[0], b[0], c[0])) + 1); y0, y1 = max(0, int(min(a[1], b[1], c[1]))), min(H - 1, int(max(a[1], b[1], c[1])) + 1); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                X, Y = x + .5, y + .5; u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; w = 1 - u - v
                if u < -1e-5 or v < -1e-5 or w < -1e-5: continue
                z = u * a[2] + v * b[2] + w * c[2]
                if z > Z[y, x]: Z[y, x] = z; I[y, x] = F[t]


@njit(cache=True)
def _cast(E, prof, z0, fid, Z, I, x0, y0, x1, y1):
    n = len(E); J = len(prof) - 1
    for y in range(y0, y1):
        for x in range(x0, x1):
            X, Y = x + .5, y + .5; ins = False; best = 1e18; bp = -1.; bi = 0
            for i in range(n):
                ax, ay, bx, by, nx, ny = E[i]
                if (ay > Y) != (by > Y) and X < (bx - ax) * (Y - ay) / (by - ay) + ax: ins = not ins
                ux, uy = bx - ax, by - ay; l = ux * ux + uy * uy; t = 0. if l < 1e-12 else min(1., max(0., ((X - ax) * ux + (Y - ay) * uy) / l)); dx, dy = X - ax - ux * t, Y - ay - uy * t; q = dx * dx + dy * dy; p = abs((X - ax) * nx + (Y - ay) * ny)
                if q < best - 1e-6 or (q < best + 1e-6 and p > bp): best = min(q, best); bp = p; bi = i
            if not ins: continue
            d = math.sqrt(best); j = 0
            while j < J and d > prof[j + 1, 0]: j += 1
            if j >= J: h = prof[J, 1]; f = fid + n * J
            else: s = (d - prof[j, 0]) / max(1e-9, prof[j + 1, 0] - prof[j, 0]); h = prof[j, 1] + (prof[j + 1, 1] - prof[j, 1]) * s; f = fid + bi * J + j
            if z0 + h > Z[y, x]: Z[y, x] = z0 + h; I[y, x] = f


class Toy:
    def __init__(s, w, h, k=2, over=3, seed=3):
        s.w, s.h, s.k, s.o = w, h, k, over; s.S = k * over; s.W, s.H = int(w * s.S), int(h * s.S); s.rgb = np.zeros((s.H, s.W, 3), np.float32); s.a = np.zeros((s.H, s.W), np.float32); s.rng = np.random.default_rng(seed); s.at(); s._new()
    def at(s, x=0, y=0, z=1, a=0, flip=False, cx=0, cy=0, up=0):
        """everything after this is moved to x y, scaled by z, turned by a degrees; cx cy = the point of the drawing that lands there"""
        s.T = (x, y, z, a, flip, cx, cy, up); return s
    def _t(s, p): x, y, z, a, f, cx, cy, _ = s.T; return move(p, x, y, z, a, f, cx, cy)
    def _new(s): s.Z = np.full((s.H, s.W), -1e9, np.float64); s.I = np.full((s.H, s.W), -1, np.int64); s.N, s.M, s.J, s.G, s.mats = [], [], [], [], []
    def _add(s, n, mat, jit=.05, g=(0, 1)):
        if mat not in s.mats: s.mats.append(mat)
        s.N.append(n); s.M.append(s.mats.index(mat)); s.J.append(s.rng.uniform(-jit, jit)); s.G.append(g); return len(s.N) - 1

    # ---- pieces
    def cast(s, shapes, prof, mat='gold', z=0, jit=.045, top=None):
        """a plate with a bevelled edge. prof = [(distance from the edge, height) …]; shapes = one polygon or several, inner ones cut holes"""
        shapes = [shapes] if np.isscalar(shapes[0][0]) else shapes; E = []; k = s.S; shapes = [s._t(p) for p in shapes]; prof = [(d * s.T[2], h * s.T[2]) for d, h in prof]; z = z * s.T[2] + s.T[7]
        for q, p in enumerate(shapes):
            sg = 1 if area(p) > 0 else -1; out = -1 if q == 0 else 1
            for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]):
                l = math.hypot(x1 - x0, y1 - y0)
                if l > 1e-6: E.append((x0 * k, y0 * k, x1 * k, y1 * k, out * sg * -(y1 - y0) / l, out * sg * (x1 - x0) / l))
        E = np.array(E, np.float64); P = np.array(prof, np.float64); ys = [v for p in shapes for _, v in p]; g = (min(ys), max(ys)); f0 = len(s.N)
        for e in E:
            for j in range(len(P) - 1): sl = (P[j + 1, 1] - P[j, 1]) / max(1e-9, P[j + 1, 0] - P[j, 0]); n = np.array([sl * e[4], sl * e[5], 1.]); s._add(n / np.linalg.norm(n), mat, jit, g)
        s._add(np.array([0, 0, 1.]), top or mat, .0, g); P = P * k; b = E[:, :4]; _cast(E, P, z * k, f0, s.Z, s.I, max(0, int(b[:, ::2].min())), max(0, int(b[:, 1::2].min())), min(s.W, int(b[:, ::2].max()) + 2), min(s.H, int(b[:, 1::2].max()) + 2)); return s
    def mesh(s, V, F, mat='gold', jit=.05, z=0):
        """facets: each entry of F is three or four points and stays one flat colour. mat may be a list, one per facet"""
        V = np.array(V, np.float64) + (0, 0, z); V[:, 2] = V[:, 2] * s.T[2] + s.T[7]; V[:, :2] = s._t([tuple(v) for v in V[:, :2]]); g = (V[:, 1].min(), V[:, 1].max()); T, I = [], []
        for i, f in enumerate(F):
            q = V[list(f)]; n = np.zeros(3)
            for a, b in zip(q, np.roll(q, -1, 0)): n += np.cross(a, b)
            n = n / (np.linalg.norm(n) + 1e-12); n = n if n[2] > 0 else -n; fid = s._add(n, mat[i] if isinstance(mat, list) else mat, jit, g)
            for j in range(1, len(f) - 1): T.append((q[0], q[j], q[j + 1])); I.append(fid)
        _tris(np.array(T) * s.S, np.array(I), s.Z, s.I); return s
    def blade(s, pts, wide, high, mat='gold', z=0, side=0, jit=.05, end=None):
        """a ridge that follows points: feathers, leaves, horns, arms. wide, high = numbers or one per point; side moves the ridge off the middle (-1 … 1)"""
        p = np.array(pts, float); n = len(p); w = np.full(n, wide, float) if np.isscalar(wide) else np.array(wide, float); h = np.full(n, high, float) if np.isscalar(high) else np.array(high, float); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; q = np.c_[-d[:, 1], d[:, 0]]; V, F = [], []
        for i in range(n): V += [(*(p[i] - q[i] * w[i]), 0), (*(p[i] + q[i] * w[i] * side), h[i]), (*(p[i] + q[i] * w[i]), 0)]
        for i in range(n - 1): a, b = i * 3, i * 3 + 3; F += [(a, a + 1, b + 1, b), (a + 1, a + 2, b + 2, b + 1)]
        return s.mesh(V, F, mat, jit, z)
    def relief(s, edge, inner, mat='pewter', z=0, jit=.06, paint=None, rim=0):
        """a low figure: its outline at height rim, and inner points (x, y, height) in between. paint(x, y) may give another material"""
        V = [(x, y, rim) for x, y in edge] + [tuple(q) for q in inner]; A = np.array(V, float); tri = Delaunay(A[:, :2]).simplices; F, M = [], []
        for t in tri:
            c = A[t, :2].mean(0)
            if inside(edge, *c): F.append(tuple(t)); M.append((paint(*c) if paint else None) or mat)
        return s.mesh(V, F, M, jit, z)
    def ring(s, x, y, n, prof, mat='gold', z=0, jit=.05, wob=.0, a=0, ry=1., skip=()):
        """a wheel of n flat pieces. prof = [(radius, height) …] from outside in"""
        V, F = [], []; r = s.rng.uniform(-wob, wob, (len(prof), n))
        for j, (R, h) in enumerate(prof): V += [(x + (R + r[j, i]) * math.cos(a + i / n * 2 * math.pi), y + ry * (R + r[j, i]) * math.sin(a + i / n * 2 * math.pi), h) for i in range(n)]
        for j in range(len(prof) - 1):
            for i in range(n):
                if i not in skip: F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
        return s.mesh(V, F, mat, jit, z)
    def gem(s, p, col, high=5, table=.5, z=0, jit=.10, off=(0, 0)):
        """a cut stone: one facet per side and a flat top"""
        c = np.mean(p, 0); n = len(p); V = [(u, v, 0) for u, v in p] + [(c[0] + off[0] + (u - c[0]) * table, c[1] + off[1] + (v - c[1]) * table, high) for u, v in p]; F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))]; return s.mesh(V, F, 'gem:' + col if col[0] == '#' else col, jit, z)
    def star(s, p, mat, high=4, z=0, jit=.06, tip=None):
        """facets that all meet in one point"""
        c = tip or np.mean(p, 0); n = len(p); return s.mesh([(u, v, 0) for u, v in p] + [(c[0], c[1], high)], [(i, (i + 1) % n, n) for i in range(n)], mat, jit, z)
    def ball(s, x, y, r, mat, detail=1, z=0, jit=.04, flat=1., turn=.3):
        V, F = ico(detail); c, n = math.cos(turn), math.sin(turn); V = V @ np.array([[c, 0, n], [0, 1, 0], [-n, 0, c]]) @ np.array([[1, 0, 0], [0, math.cos(.35), -math.sin(.35)], [0, math.sin(.35), math.cos(.35)]]); Q = V * (r, r, r * flat) + (x, y, 0); return s.mesh(Q, [f for f in F if V[list(f), 2].mean() > -.1], mat, jit, z)

    # ---- paint
    def lay(s, shadow=(0, 3, 3, .55), line=1., ao=1., grade=.10, bright=0., glow=None, alpha=1., inside=False):
        """light everything placed since the last call and put it on the sheet"""
        m = s.I >= 0
        if not m.any(): s._new(); return s
        k = s.S; y0, y1 = np.where(m.any(1))[0][[0, -1]]; x0, x1 = np.where(m.any(0))[0][[0, -1]]; pad = int(14 * k); q = np.s_[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad]; m = m[q]; I = np.where(m, s.I[q], 0); Z = np.where(m, s.Z[q], 0).astype(np.float32); N = np.array(s.N, np.float32)[I]; N[~m] = (0, 0, 1); M = np.array(s.M)[I]
        t = .335 + .5 * (N @ L.astype(np.float32)) + np.array(s.J, np.float32)[I] + bright; g = np.array(s.G, np.float32)[I]; Y = (np.arange(m.shape[0])[:, None] + max(0, y0 - pad)) / k; u = np.clip((Y - g[..., 0]) / np.maximum(1, g[..., 1] - g[..., 0]), 0, 1); t += grade * (.5 - u)
        # light caught by cut edges, dark in the folds
        e = max(1, round(.30 * k)); dz = np.maximum(np.abs(nd.sobel(Z, 0)), np.abs(nd.sobel(Z, 1))) / 8; ok = (nd.uniform_filter((dz > 1.6).astype(np.float32), 2 * e + 1) < .02) & nd.binary_erosion(m, iterations=e + 1); cv = (np.roll(N[..., 0], -e, 1) - np.roll(N[..., 0], e, 1)) + (np.roll(N[..., 1], -e, 0) - np.roll(N[..., 1], e, 0)); cv = nd.gaussian_filter(cv * ok, .16 * k); up = np.clip(.35 + (N @ L.astype(np.float32)), 0, 1); t += line * (np.clip(cv, 0, 1.2) * .42 * up - np.clip(-cv, 0, 1) * .16)
        # height throws shade
        o = s.o; z = Z[::o, ::o]; mm = m[::o, ::o]; lo = np.zeros_like(z); c = s.k
        for i in range(1, 15): d = i * .8 * c; a, b = int(round(L[1] / math.hypot(L[0], L[1]) * d)), int(round(L[0] / math.hypot(L[0], L[1]) * d)); sh = shift(z, -a, -b, 0); lo = np.maximum(lo, np.clip((sh - z - d * o * .62 - .3 * k) / (1.6 * k), 0, 1))
        for r in (2., 5.): lo += np.clip((nd.gaussian_filter(z, r * c) - z) / (r * k * 1.1), 0, .8) * .5 * ao
        lo = nd.gaussian_filter(np.clip(lo, 0, 1.1), .5 * c) * mm; t -= np.repeat(np.repeat(lo, o, 0), o, 1)[:m.shape[0], :m.shape[1]] * .27; t = np.clip(t, 0, 1); C = np.zeros((*m.shape, 3), np.float32)
        for i, n in enumerate(s.mats):
            w = (M == i) & m; R = ramp(n)
            for j in range(3): C[..., j][w] = np.interp(t[w], STOPS, R[:, j])
        A = m.astype(np.float32) * alpha
        if shadow: dx, dy, bl, al = shadow; S = nd.gaussian_filter(shift(A, int(dy * k), int(dx * k), 0), bl * k / 2) * al; S = S * (s.a[q] if inside else 1); s.put(np.float32([.012, .02, .05]), S, q)
        if glow: col, r, al = glow; s.put(hx(col), np.clip(nd.gaussian_filter(A, r * k / 2) * 1.5, 0, 1) * al, q)
        s.put(C, A, q); s._new(); return s
    def put(s, col, a, q=np.s_[:, :]): a = np.clip(a, 0, 1); s.rgb[q] = s.rgb[q] * (1 - a[..., None]) + col * a[..., None]; s.a[q] = s.a[q] + a * (1 - s.a[q]); return s
    def grid(s): return np.meshgrid((np.arange(s.W) + .5) / s.S, (np.arange(s.H) + .5) / s.S)
    def fill(s, shapes, col, a=1., soft=0):
        """flat colour inside polygons; col = hex or a picture"""
        m = s.mask(shapes); m = nd.gaussian_filter(m, soft * s.S / 2) if soft else m; return s.put(hx(col) if isinstance(col, str) else col, m * a)
    def mask(s, shapes):
        from PIL import ImageDraw
        shapes = [shapes] if np.isscalar(shapes[0][0]) else shapes; im = Image.new('L', (s.W, s.H)); d = ImageDraw.Draw(im); [d.polygon([(u * s.S, v * s.S) for u, v in p], fill=0 if i else 255) for i, p in enumerate(shapes)]; return np.asarray(im, np.float32) / 255
    def lines(s, paths, w, col, a=1., close=False, clip=None):
        from PIL import ImageDraw
        im = Image.new('L', (s.W, s.H)); d = ImageDraw.Draw(im)
        for p in paths: p = list(p) + ([p[0]] if close else []); d.line([(u * s.S, v * s.S) for u, v in p], fill=255, width=max(1, round(w * s.S)), joint='curve')
        m = np.asarray(im, np.float32) / 255; return s.put(hx(col), m * a * (1 if clip is None else clip))
    def image(s, k=None):
        a = np.dstack([s.rgb, s.a[..., None]]); k = k or s.k; f = s.S // k; h, w = s.H // f, s.W // f; a = a[:h * f, :w * f].reshape(h, f, w, f, 4).mean((1, 3)); out = np.zeros_like(a); out[..., 3] = a[..., 3]; out[..., :3] = np.where(a[..., 3:] > 1e-4, a[..., :3] / np.maximum(a[..., 3:], 1e-4), 0); return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    def save(s, name, q=80): keep(s.image(), name, q); return s


def keep(im, name, q=80):
    """transparent pixels take the colour of their neighbours, so edges don't fringe when the picture is scaled"""
    a = np.asarray(im).copy(); m = a[..., 3] > 0
    if not m.all(): i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(i)]
    p = os.path.join(UI, name + '.avif'); Image.fromarray(a, 'RGBA').save(p, quality=q, speed=4); print(name, im.size, os.path.getsize(p) // 1024, 'KB', flush=True)
def shift(a, dy, dx, fill):
    o = np.full_like(a, fill); H, W = a.shape; y0, y1, x0, x1 = max(0, dy), min(H, H + dy), max(0, dx), min(W, W + dx)
    if y1 > y0 and x1 > x0: o[y0:y1, x0:x1] = a[y0 - dy:y1 - dy, x0 - dx:x1 - dx]
    return o
def inside(p, x, y):
    c = False
    for (a, b), (d, e) in zip(p, p[1:] + p[:1]):
        if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a: c = not c
    return c
def ico(n):
    g = (1 + 5 ** .5) / 2; V = [(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)]; F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; V = [np.array(v) / np.linalg.norm(v) for v in V]
    for _ in range(n):
        C, G = {}, []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in C: v = V[a] + V[b]; V.append(v / np.linalg.norm(v)); C[k] = len(V) - 1
            return C[k]
        for a, b, c in F: ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); G += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        F = G
    return np.array(V), F
