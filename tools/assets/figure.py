"""What both base bodies are made of: outlines measured on a model sheet, and muscles laid on as shapes of their own.

A figure is described in sheet pixels, exactly as it stands in the A-pose: `dx` to the outside from the middle, `y` down.
Volumes are lofts: rows with an outline seen from the front and a depth seen from the side. Muscles are closed curves with
a height. They are drawn into two relief maps, one for the front and one for the back, which push the surface out.
"""
import numba as nb
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from hero import *

RES = 4                                                                # relief cells per sheet pixel


@nb.njit(parallel=True, fastmath=True, cache=True)
def _spline(M, u, v):
    """smooth sampling (cubic B-spline). u: column, v: row"""
    H, W = M.shape; o = np.empty(len(u), np.float32)
    for n in nb.prange(len(u)):
        x, y = u[n], v[n]; i, j = int(np.floor(x)), int(np.floor(y)); a, b = x - i, y - j; s = 0.
        wx = ((1 - a) ** 3 / 6, (3 * a ** 3 - 6 * a * a + 4) / 6, (-3 * a ** 3 + 3 * a * a + 3 * a + 1) / 6, a ** 3 / 6); wy = ((1 - b) ** 3 / 6, (3 * b ** 3 - 6 * b * b + 4) / 6, (-3 * b ** 3 + 3 * b * b + 3 * b + 1) / 6, b ** 3 / 6)
        for q in range(4):
            r = min(max(j + q - 1, 0), H - 1)
            for p in range(4): s += wy[q] * wx[p] * M[r, min(max(i + p - 1, 0), W - 1)]
        o[n] = s
    return o


def curve(P, n=14, closed=True):
    """a smooth line through points. A point given twice stays a corner"""
    P = np.asarray(P, float); k = len(P); out = []
    for i in range(k if closed else k - 1):
        g = (lambda j: P[j % k]) if closed else (lambda j: P[min(max(j, 0), k - 1)]); a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        if np.allclose(b, c): continue
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; m0 = (c - a) * .5; m1 = (d - b) * .5; m0 = 0 * m0 if np.allclose(a, b) else m0; m1 = 0 * m1 if np.allclose(c, d) else m1
        out.append((2 * t ** 3 - 3 * t * t + 1) * b + (t ** 3 - 2 * t * t + t) * m0 + (-2 * t ** 3 + 3 * t * t) * c + (t ** 3 - t * t) * m1)
    if not closed: out.append(P[-1:])
    return np.concatenate(out)


class Relief:
    """one side of the body: height in metres, dark creases 0..1, and any number of named masks"""
    def __init__(s, y0, y1, w, x0=-6):
        s.x0, s.y0 = x0, y0; s.shape = (int((y1 - y0) * RES), int((w - x0) * RES)); s.h = np.zeros(s.shape, np.float32); s.dark = np.zeros(s.shape, np.float32); s.lit = np.zeros(s.shape, np.float32); s.masks = {}
        s.X, s.Y = np.meshgrid(np.arange(s.shape[1]) / RES + x0, np.arange(s.shape[0]) / RES + y0)

    def span(s, y0, y1, r):
        """cloth stretched across the middle: the sharp valley between two mirrored halves becomes a round one, r wide"""
        for j, y in enumerate(s.Y[:, 0]):
            k = r * float(ss(y0 - 4, y0 + 4, y) * ss(y1 + 4, y1 - 4, y))
            if k > .05: s.h[j] = np.interp(np.hypot(s.X[j], k), s.X[j], s.h[j])

    def inside(s, P, n=14):
        """signed distance to a closed curve in sheet pixels, positive inside"""
        from PIL import Image, ImageDraw
        c = (curve(P, n) - (s.x0, s.y0)) * RES; k = 2; im = Image.new('L', (s.shape[1] * k, s.shape[0] * k)); ImageDraw.Draw(im).polygon([tuple(q * k + .5) for q in c], fill=255); m = np.asarray(im) > 127
        pad = int(26 * RES * k); lo = np.maximum((c.min(0) * k).astype(int) - pad, 0); hi = (c.max(0) * k).astype(int) + pad; q = m[lo[1]:hi[1], lo[0]:hi[0]]; d = np.full(m.shape, -26., np.float32); d[lo[1]:hi[1], lo[0]:hi[0]] = (nd.distance_transform_edt(q) - nd.distance_transform_edt(~q)) / (RES * k); return d[::k, ::k]

    def inflate(s, P, r):
        """0 at the outline, close to 1 inside, smooth everywhere: a skin blown up over the curve"""
        from scipy.sparse import coo_matrix; from scipy.sparse.linalg import spsolve
        q = 2; e = s.inside(P); m = e[::q, ::q] > 0; k = -np.ones(m.shape, int); k[m] = np.arange(m.sum()); L = (r * .42 * RES / q) ** 2; I, J, V = [k[m]], [k[m]], [np.full(m.sum(), 1 + 4 * L)]; m[0] = m[-1] = m[:, 0] = m[:, -1] = False
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): n = np.roll(k, (-dy, -dx), (0, 1)); g = (k >= 0) & (n >= 0); I.append(k[g]); J.append(n[g]); V.append(np.full(g.sum(), -L))
        u = np.zeros(m.shape); K = k.max() + 1; u[k >= 0] = spsolve(coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(K, K)).tocsc(), np.ones(K)); y, x = np.meshgrid(np.arange(s.shape[0]) / q, np.arange(s.shape[1]) / q, indexing='ij'); return np.where(e > 0, np.clip(nd.map_coordinates(u, [y, x], order=1), 0, 1), 0), e

    def muscle(s, P, h, r=9., dark=.6, edge=1.3, over=False, power=.9):
        """a cushion h metres high with rounded sides r pixels wide. over: covers what lies below instead of merging"""
        t, e = s.inflate(P, r * 1.35); d = h * t ** power; s.h = np.where(e > 0, np.maximum(d, s.h * (.35 if over else 1)), s.h)
        line_ = dark * np.exp(-(np.where(e > 0, e, -e * 1.4) / edge) ** 2); s.dark = np.maximum(np.where(e > 1, s.dark * (.3 if over else 1), s.dark), line_); s.lit = np.where(e > 0, np.maximum(s.lit, ss(.15, 1, t)), s.lit); return s

    def groove(s, P, depth, w=1.6, dark=.6, closed=False):
        """a line pressed into the surface. A negative depth raises a cord"""
        c = curve(P, 10, closed); from scipy.spatial import cKDTree
        lo, hi = c.min(0) - 5 * w - 2, c.max(0) + 5 * w + 2; k = (s.X > lo[0]) & (s.X < hi[0]) & (s.Y > lo[1]) & (s.Y < hi[1]); den = np.concatenate([a + (b - a) * np.linspace(0, 1, 8, endpoint=False)[:, None] for a, b in zip(c, c[1:])]); D, i = cKDTree(den).query(np.column_stack([s.X[k], s.Y[k]])); end = np.minimum(i, len(den) - 1 - i) / len(den); f = np.exp(-(D / w) ** 2) * (1 if closed else ss(-.02, .34, end)); s.h[k] -= depth * f; s.dark[k] = np.maximum(s.dark[k], dark * f) if dark > 0 else s.dark[k]; return s

    def bump(s, c, r, h, turn=0., dark=0., power=1.):
        x, y = s.X - c[0], s.Y - c[1]; a = np.radians(turn); u, v = (x * np.cos(a) + y * np.sin(a)) / r[0], (-x * np.sin(a) + y * np.cos(a)) / r[1]; f = np.clip(1 - u * u - v * v, 0, 1) ** power; s.h += h * f; s.dark = np.maximum(s.dark, dark * np.exp(-((np.hypot(u, v) - 1) / .22) ** 2)); return s

    def shade(s, P, k, soft=2.):
        """only darker, no change of shape"""
        s.dark = np.maximum(s.dark, k * ss(-soft, soft, s.inside(P))); return s

    def done(s, blur=1.):
        s.h = nd.gaussian_filter(s.h, blur * RES).astype(np.float32); s.dark = nd.gaussian_filter(s.dark, .45 * RES).astype(np.float32); s.lit = nd.gaussian_filter(s.lit, 1.2 * RES).astype(np.float32); return s

    def at(s, M, dx, y): return _spline(M, ((dx - s.x0) * RES).astype(np.float64), ((y - s.y0) * RES).astype(np.float64))


class Loft:
    """rows along one direction. a, b: outline to both sides; f, k: depth to front and back; c, z: where the middle runs"""
    def __init__(s, t, a, b, f, k, c=0., z=0., n=2.3, caps=(None, None), step=.0008, soft=0):
        t = np.asarray(t, float); s.t0, s.dt = t[0], step; g = np.arange(t[0], t[-1] + step, step); fit = lambda v: (np.full(len(g), float(v)) if np.isscalar(v) else PchipInterpolator(t, np.asarray(v, float))(np.clip(g, t[0], t[-1]))); s.g = g; s.T = [nd.gaussian_filter1d(fit(v), soft / step, mode='nearest') if soft else fit(v) for v in (a, b, f, k, c, z, n)]; s.caps = caps

    def __call__(s, t, u, z):
        """t along, u across, z forward, all in metres here. returns distance and how far to the front (-1..1)"""
        i = np.clip((t - s.t0) / s.dt, 0, len(s.g) - 1.001); j = i.astype(int); w = i - j; a, b, f, k, c, zc, n = (v[j] * (1 - w) + v[j + 1] * w for v in s.T); du, dz = u - c, z - zc; A_, D = np.where(du > 0, a, b), np.where(dz > 0, f, k); X, Z = np.abs(du) / A_ + 1e-6, np.abs(dz) / D + 1e-6; q = (X ** n + Z ** n) ** (1 / n); g = q ** (1 - n) * np.hypot(X ** (n - 1) / A_, Z ** (n - 1) / D); e0 = e1 = 0
        if s.caps[0]: o, r = s.caps[0]; e0 = np.minimum(t - o, 0) / r
        if s.caps[1]: o, r = s.caps[1]; e1 = np.maximum(t - o, 0) / r
        if s.caps[0] or s.caps[1]: L = e0 + e1; Q = np.sqrt(q * q + L * L); g = np.hypot(q / Q * g, np.abs(L) / Q / np.where(L < 0, (s.caps[0] or s.caps[1])[1], (s.caps[1] or s.caps[0])[1])); q = Q
        else: pass
        d = (q - 1) / np.maximum(g, 1e-6); d = np.maximum(d, np.maximum(s.t0 - t, t - s.g[-1])) if not (s.caps[0] or s.caps[1]) else d; return d, np.clip(dz / D, -1.2, 1.2)


@nb.njit(parallel=True, cache=True)
def _tri(G, u, v, w):
    A_, B_, C_ = G.shape; o = np.empty(len(u), np.float32)
    for n in nb.prange(len(u)):
        x = min(max(u[n], 0.), A_ - 1.001); y = min(max(v[n], 0.), B_ - 1.001); z = min(max(w[n], 0.), C_ - 1.001); i, j, k = int(x), int(y), int(z); a, b, c = x - i, y - j, z - k
        o[n] = ((G[i, j, k] * (1 - c) + G[i, j, k + 1] * c) * (1 - b) + (G[i, j + 1, k] * (1 - c) + G[i, j + 1, k + 1] * c) * b) * (1 - a) + ((G[i + 1, j, k] * (1 - c) + G[i + 1, j, k + 1] * c) * (1 - b) + (G[i + 1, j + 1, k] * (1 - c) + G[i + 1, j + 1, k + 1] * c) * b) * a
    return o


class Grid:
    """a slow distance function, sampled once"""
    def __init__(s, fn, lo, hi, h=.003):
        g = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; P = np.stack(np.meshgrid(*g, indexing='ij'), -1).reshape(-1, 3); s.lo, s.h = A(*lo), h; s.G = np.concatenate([fn(P[i:i + 400000]) for i in range(0, len(P), 400000)]).reshape([len(v) for v in g]).astype(np.float32)
    def __call__(s, p): q = (p - s.lo) / s.h; return _tri(s.G, q[:, 0], q[:, 1], q[:, 2])


# ---------- looking at a sculpt exactly like the sheet does ----------
def rays(parts, xs, ys, side='front', near=.32, steps=90):
    """parts: (distance function, painter). returns colour, normal, depth, hit for a straight-on view"""
    X, Y = np.meshgrid(xs, ys); n = X.size; s = 1 if side == 'front' else -1; x, y = X.ravel(), Y.ravel(); best = np.full(n, -9.); col = np.zeros((n, 3)); nor = np.zeros((n, 3)); hit = np.zeros(n, bool)
    for fn, paint, (lo, hi) in parts:
        w = np.where((x > lo[0]) & (x < hi[0]) & (y > lo[1]) & (y < hi[1]))[0]
        if not len(w): continue
        mk = (lambda q, d: np.column_stack([q[:, 0], q[:, 1], s * (near - d)])) if side in ('front', 'back') else (lambda q, d: np.column_stack([near * 2.4 - d, q[:, 1], q[:, 0]])); D = np.zeros(len(w)); P = np.column_stack([x[w] * (1 if side != 'back' else -1), y[w]]); live = np.ones(len(w), bool); ok = np.zeros(len(w), bool); far = near * (2 if side in ('front', 'back') else 4.8)
        for _ in range(steps):
            i = np.where(live)[0]
            if not len(i): break
            d = fn(mk(P[i], D[i])); D[i] += np.maximum(d * .8, .0004); h = d < .0006; ok[i[h]] = True; live[i[h]] = False; live[i[D[i] > far]] = False
        i = np.where(ok)[0]; D_ = -D[i]; k = D_ > best[w[i]]; i = i[k]; j = w[i]; best[j] = -D[i]; q = mk(P[i], D[i]); N = Piece.grad(fn, q, .0009); e = .006; ctx = dict(p=q, l=q, n=N, edge=np.clip((fn(q - N * e) + e) / e, 0, 1), cav=np.clip((e - fn(q + N * e)) / e, 0, 1), h=np.zeros(len(q))); col[j] = np.clip(np.broadcast_to(paint(ctx)[0], (len(q), 3)), 0, 1); nor[j] = N; hit[j] = True
    sh = X.shape; return col.reshape(*sh, 3), nor.reshape(*sh, 3), best.reshape(sh), hit.reshape(sh)


def studio(col, nor, hit, side='front', bg=(.83, .82, .81), light=(-.10, .72, .68), amb=.58, key=.56):
    """soft light from above and in front, like the sheets"""
    s = 1 if side == 'front' else -1; view = A(0, 0, s) if side in ('front', 'back') else A(1, 0, 0); L = norm(A(light[0] * s, light[1], light[2] * s)) if side in ('front', 'back') else norm(A(.68, .72, .1)); d = np.clip((nor * L).sum(-1) * .62 + .38, 0, 1) ** 1.25; f = np.clip((nor * view).sum(-1), 0, 1); k = amb * (.62 + .38 * f ** .5) + key * d; c = np.clip(lin(col) * k[..., None] ** 1.5 * 1.0, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); return np.where(hit[..., None], c, bg)


from forge import lin
