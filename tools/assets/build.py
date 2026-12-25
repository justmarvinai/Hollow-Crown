"""How houses are put together: walls with timbers, stones, windows, doors, roofs of single tiles, climbing roses.

A Side is one wall seen from outside. Everything on it is given as (metres along the wall, metres up).
"""
from world import *
from PIL import Image, ImageDraw

DARK, PLASTER = hexc('5b3f29'), hexc('efe2c4')
CLAY = [hexc(h) for h in ('b9593a', 'a84c33', 'c86c45', '96442f', 'd2804f', 'b4623f')]
SLATES = [hexc(h) for h in ('5a7898', '4a6787', '6b86a1', '435c7a', '7b91a5', '56708e')]
SHINGLE = [hexc(h) for h in ('8b6d4b', '755a3d', '9c8059', '685038', 'a38b68', '7f6446')]
IRON, M_IRON = hexc('4b4f57'), (.7, .5, 0)
PAINT = dict(green='4d7a55', blue='4f7da3', red='a8463a', ochre='c08a3a', teal='3f7f80')
UP = A(0, 1, 0)


def orient(g):
    """turn every triangle to the side its normals point to"""
    t = g['v'][g['f']]; w = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * g['n'][g['f']].mean(1)).sum(1) < 0; g['f'][w] = g['f'][w][:, ::-1]; return g


def quads(P, N, C, mat=(0, .85, 0)):
    """P (k,4,3), N (k,3) or (k,4,3), C (k,3) or (k,4,3)"""
    k = len(P); i = np.arange(k)[:, None] * 4; N = np.repeat(N[:, None], 4, 1) if N.ndim == 2 else N; C = np.repeat(C[:, None], 4, 1) if C.ndim == 2 else C
    return orient(geo(P.reshape(-1, 3), np.concatenate([i + np.array([0, 1, 2]), i + np.array([0, 2, 3])]), norm(N.reshape(-1, 3)), C.reshape(-1, 3), mat))


def beam(a, b, w=.18, h=.12, seed=0, col=DARK, up=(0, 0, 1)):
    """a timber with a grain; as few triangles as it can do with"""
    a, b = A(*a), A(*b); f = Frame(a, b, up); g = block((w, f.L, h), col, (0, .85, 0), .018, .006, 1 if f.L < 1.2 else 2, seed); k = fbm(g['v'] * A(26, 2.4, 26) + seed, 3); g['c'] = np.clip(g['c'] * (.55 + .95 * k[:, None]), 0, 1); g['v'] = f.back(g['v'] + A(0, f.L / 2, 0)); g['n'] = g['n'] @ f.R; return g


def boulder(size, seed, r=.04, moss=.5, sub=1, base=None):
    rg = np.random.default_rng(seed); g = block(size, (STONE[seed % 5] if base is None else base) * rg.uniform(.86, 1.1), (0, .92, 0), r, .016, sub, seed); k = fbm(g['v'] * 9 + seed, 3); g['c'] = np.clip(g['c'] * (.7 + .6 * k[:, None]), 0, 1); w = np.clip((g['n'][:, 1] - .3) * 1.4, 0, 1) * np.clip((fbm(g['v'] * 5 + seed * 3, 2) - .42) * 6, 0, 1) * moss; g['c'] = g['c'] * (1 - w[:, None]) + MOSS * .9 * w[:, None]; return g


_ICO = None
def ball(at, r, col, seed=0, mat=(0, .8, 0), squash=1.):
    """a small round thing of twenty faces: fruit, blossom, bread"""
    global _ICO
    if _ICO is None: t = (1 + 5 ** .5) / 2; v = norm(np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float)); _ICO = (v, np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]))
    v, f = _ICO; rg = np.random.default_rng(int(seed) + 5); a = rg.random() * 6.28; R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); v = v @ R
    return orient(geo(A(*at) + v * r * A(1, squash, 1), f.copy(), v, np.clip(col * (.8 + .28 * (v[:, 1:2] * .5 + .5)), 0, 1), mat))


def rod(a, b, r=.03, sides=6, col=IRON, mat=M_IRON, r2=None): a, b = A(*a), A(*b); return tube([a, (a + b) / 2, b], [r, r, r if r2 is None else r2], sides, col, mat)
def ring(c, R, r, axis=(0, 1, 0), col=IRON, mat=M_IRON, n=18, sides=5): f = Frame(A(0, 0, 0), A(*axis)); t = np.linspace(0, 6.2832, n + 1); return tube([A(*c) + f.back(A(np.sin(q) * R, 0, np.cos(q) * R)[None])[0] for q in t], [r] * (n + 1), sides, col, mat)
def disc(c, R, col, axis=(0, 1, 0), mat=(0, .8, 0), n=16):
    f = Frame(A(0, 0, 0), A(*axis)); t = np.linspace(0, 6.2832, n, endpoint=False); v = np.concatenate([[A(0, 0, 0)], np.stack([np.sin(t) * R, t * 0, np.cos(t) * R], 1)]); F = np.array([[0, 1 + i, 1 + (i + 1) % n] for i in range(n)]); w = f.back(v) + A(*c); return orient(geo(w, F, np.tile(norm(A(*axis)), (n + 1, 1)), col(v) if callable(col) else col, mat))
def drum(c, r0, r1, h, col, mat=(0, .8, 0), sides=14, rows=4):
    """an upright round thing, r0 below, r1 above, open on top"""
    return sheet(lambda u, v: np.stack([c[0] + np.sin(u * 6.2832) * (r0 + (r1 - r0) * v), c[1] + v * h, c[2] + np.cos(u * 6.2832) * (r0 + (r1 - r0) * v)], 1), sides + 1, rows, col, mat, closed=True)


class Side:
    def __init__(s, a, b, seed=0):
        """standing outside and looking at the wall, a is on the left"""
        s.a, s.b, s.seed = A(a[0], 0, a[1]), A(b[0], 0, b[1]), seed; s.L = np.linalg.norm(s.b - s.a); s.d = (s.b - s.a) / s.L; s.n = A(-s.d[2], 0, s.d[0]) * 1.; s.g = []; s.holes = []; s.n = np.cross(s.d, UP); s.k = 0
    def at(s, u, y, o=0.): return s.a + s.d * u + UP * y + s.n * o
    def add(s, *g): s.g.extend(g)
    def next(s): s.k += 1; return s.seed * 97 + s.k
    def plaster(s, y0, y1, col=PLASTER, o=0., top=None):
        """top: height of the wall at each place, for gables"""
        nu, nv = max(3, int(s.L / .3)), max(3, int((y1 - y0) / .28)); T = (lambda u: u * 0 + y1) if top is None else top
        def fn(u, v): y = y0 + (T(u * s.L) - y0) * v; p = s.a + np.outer(u * s.L, s.d) + np.outer(y, UP); return p + np.outer(o + .035 * (fbm(p * 1.3 + s.seed, 3) - .5), s.n)
        def c(u, v, p): k = fbm(p * 1.1 + s.seed, 4); h = p[:, 1]; m = col * (.80 + .34 * k)[:, None]; low = np.clip(.8 - h, 0, 1) * .4 + .5 * np.clip((fbm(p * A(3.2, .45, 3.2) + 9, 3) - .60) * 4, 0, 1) * .5; return m * (1 - low[:, None]) + hexc('9d8258') * low[:, None]
        s.add(orient(sheet(fn, nu, nv, c, (0, .95, 0)))); s.g[-1]['n'] = norm(s.g[-1]['n'] * np.sign((s.g[-1]['n'] @ s.n))[:, None]); orient(s.g[-1])
    def beam(s, a, b, w=.18, t=.1, o=.03, col=DARK): s.add(beam(s.at(a[0], a[1], o), s.at(b[0], b[1], o), w, t, s.next(), col, up=s.n))
    def rubble(s, y0, y1, u0=0., u1=None, big=.42, o=.02, moss=.5, base=None, depth=.2):
        """coursed stones with mortar behind them, left out where there is a door or a window"""
        rg = np.random.default_rng(s.next()); u1 = s.L if u1 is None else u1; y = y0; M = Side((s.at(u0, 0)[0], s.at(u0, 0)[2]), (s.at(u1, 0)[0], s.at(u1, 0)[2]), s.seed + 3); M.plaster(y0, y1, hexc('9c8f78') if base is None else base * .75, o - .02); s.add(*M.g)
        while y < y1 - .05:
            h = min(rg.uniform(.6, .9) * big, y1 - y); h = y1 - y if y1 - y - h < .12 else h; x = u0 - rg.uniform(0, big * .5)
            while x < u1 - .02:
                w = rg.uniform(.7, 1.5) * big; a, b = max(x, u0 - .04), min(x + w, u1 + .04); x += w
                if b - a < .1 or any(a < hu + hw / 2 + .02 and b > hu - hw / 2 - .02 and y + h > hy and y < hy + hh for hu, hy, hw, hh in s.holes): 
                    for hu, hy, hw, hh in s.holes:      # a short stone up to the frame, so the edge stays whole
                        if y + h > hy and y < hy + hh:
                            for p, q in ((a, hu - hw / 2), (hu + hw / 2, b)):
                                if .08 < q - p < w and a < hu + hw / 2 + .02 and b > hu - hw / 2 - .02: s.stone(p, q, y, h, rg, o, moss, base, depth)
                    continue
                s.stone(a, b, y, h, rg, o, moss, base, depth)
            y += h
    def stone(s, a, b, y, h, rg, o, moss, base, depth): g = boulder(((b - a) * .97, h * .95, depth), int(rg.integers(1e6)), .035, moss, 1, base); R = np.stack([s.d, UP, s.n], 1); s.add(xf(g, s.at((a + b) / 2, y + h / 2, o - depth * .28 + rg.normal() * .012), R=R))
    def hole(s, u, y, w, h): s.holes.append((u, y, w, h))
    def window(s, u, y, w=.8, h=1.05, shut='green', box=None, warm=.0, o=.04, arch=False, stone_=False):
        """y = sill. leaded glass, a frame, shutters thrown open, a box of flowers"""
        rg = np.random.default_rng(s.next()); f = STONE[2] * .95 if stone_ else DARK * 1.08; nx, ny = max(3, round(w / .15)), max(4, round(h / .17)); P, C = [], []
        for i in range(nx):
            for j in range(ny):
                x0, y0 = u - w / 2 + i * w / nx, y + j * h / ny; q = [s.at(x0 + .008, y0 + .008, o), s.at(x0 + w / nx - .008, y0 + .008, o), s.at(x0 + w / nx - .008, y0 + h / ny - .008, o), s.at(x0 + .008, y0 + h / ny - .008, o)]; P.append(q); k = rg.random(); C.append((hexc('1f3b45') * (1 - k) + hexc('5d8f9c') * k) * .9 if rg.random() > .16 else hexc('a9c9cf') * .9)
        N = np.tile(s.n + UP * .25, (len(P), 1)) + rg.normal(size=(len(P), 3)) * .1; gl = quads(np.array(P), N, np.array(C), (0, .18, warm)); 
        if warm: gl['c'] = gl['c'] * .5 + hexc('ffc56a') * .5
        s.add(gl, quads(np.array([[s.at(u - w / 2, y, o - .015), s.at(u + w / 2, y, o - .015), s.at(u + w / 2, y + h, o - .015), s.at(u - w / 2, y + h, o - .015)]]), s.n[None], hexc('2b2a2a')[None]))
        t = .09; s.beam((u - w / 2 - t / 2, y - .04), (u - w / 2 - t / 2, y + h + .04), t, .14, o, f); s.beam((u + w / 2 + t / 2, y - .04), (u + w / 2 + t / 2, y + h + .04), t, .14, o, f); s.beam((u - w / 2 - .12, y + h + t / 2), (u + w / 2 + .12, y + h + t / 2), t * 1.25, .17, o, f); s.beam((u - w / 2 - .16, y - t / 2), (u + w / 2 + .16, y - t / 2), t, .24, o + .03, f); s.beam((u, y), (u, y + h), .05, .06, o + .02, f)
        if shut:
            col = hexc(PAINT[shut])
            for q in (-1, 1):
                sw = w * .5; c = u + q * (w / 2 + t + sw / 2 + .03)
                for k in range(3): x = c + (k - 1) * sw / 3; s.beam((x, y - .03), (x, y + h + .03), sw / 3 * .94, .035, o + .015, col * rg.uniform(.86, 1.1))
                for z in (.2, .8): s.beam((c - sw / 2, y + h * z), (c + sw / 2, y + h * z), .08, .03, o + .045, col * .8)
        if box:
            s.beam((u - w / 2 - .1, y - .24), (u + w / 2 + .1, y - .24), .2, .22, o + .16, WOOD * 1.05); s.flowers(u - w / 2 - .05, u + w / 2 + .05, y - .1, o + .17, box, rg)
    def flowers(s, u0, u1, y, o, kind, rg, n=None):
        cols = dict(red=('c8322f', 'e0584a', 'f0eee2'), white=('f4efe0', 'f6d65a', 'f4efe0'), blue=('5a74c8', '8a9ae0', 'f2ecdc'), rose=('e58aa0', 'f2b7bf', 'd2536f'), gold=('f0b53a', 'f6d268', 'e88a35'))[kind]; k = n or int((u1 - u0) / .055)
        for i in range(k): p = s.at(rg.uniform(u0, u1), y + rg.uniform(-.06, .06) - (rg.random() < .3) * .1, o + rg.uniform(-.09, .14)); s.add(ball(p, rg.uniform(.05, .085), hexc(['4c7a34', '64923e', '3f6a30'][rg.integers(3)]), i, squash=.8))
        for i in range(int(k * .95)): p = s.at(rg.uniform(u0, u1), y + rg.uniform(.02, .15) - (rg.random() < .25) * .14, o + rg.uniform(-.08, .17)); s.add(ball(p, rg.uniform(.034, .055), hexc(cols[rg.integers(3)]), i + 60, (0, .7, 0), .75))
    def door(s, u, w=1.05, h=2.1, col='6c4a30', o=.04, step=True, arch=True, stone_=True):
        rg = np.random.default_rng(s.next()); c = hexc(col); n = 5
        for i in range(n): x = u - w / 2 + (i + .5) * w / n; s.beam((x, .04), (x, h - .22 * (abs(i - 2) / 2) ** 2 * arch), w / n * .95, .07, o, c * rg.uniform(.85, 1.12))
        for y in (.45, 1.6): s.beam((u - w / 2 + .03, y), (u + w * .36, y), .07, .03, o + .05, IRON); s.g[-1]['m'][:] = M_IRON
        s.add(ring(s.at(u + w * .32, 1.02, o + .07), .055, .012, s.n)); f = STONE[2] if stone_ else DARK
        if stone_:
            y = 0
            while y < h - .12:
                k = rg.uniform(.26, .36)
                for q in (-1, 1): s.add(xf(boulder((.27, k * .96, .3), int(rg.integers(1e6)), .035, .2, 1, f), s.at(u + q * (w / 2 + .12), y + k / 2, o - .03), R=np.stack([s.d, UP, s.n], 1)))
                y += k
            for i in range(7):
                a = (i + .5) / 7 * np.pi; r = w / 2 + .12; X, Y = np.cos(a), np.sin(a); d = s.d * X + UP * Y * .62; t = norm(-s.d * np.sin(a) + UP * np.cos(a) * .62); g = boulder((.30, r * 3.14 / 7 * .93, .3), int(rg.integers(1e6)), .03, .2, 1, f); dn = norm(d); s.add(xf(g, s.at(u, y - .08, o - .03) + d * r, R=np.stack([dn, np.cross(s.n, dn), s.n], 1)))
        else:
            for q in (-1, 1): s.beam((u + q * (w / 2 + .07), 0), (u + q * (w / 2 + .07), h + .08), .14, .16, o)
            s.beam((u - w / 2 - .16, h + .1), (u + w / 2 + .16, h + .1), .16, .2, o)
        if step: s.add(xf(boulder((w + .5, .16, .6), int(rg.integers(1e6)), .05, .2, 2), s.at(u, .05, .36), R=np.stack([s.d, UP, s.n], 1)))
    def frame(s, y0, y1, us, brace='', rail=.5, w=.18, col=DARK):
        """posts at these places, a sill, a rail and a head; between them braces: / \\ X K or nothing"""
        for u in us: s.beam((u, y0), (u, y1), w, .11, .035, col)
        s.beam((us[0] - w / 2, y0 + w / 2), (us[-1] + w / 2, y0 + w / 2), w, .13, .045, col); s.beam((us[0] - w / 2, y1 - w / 2), (us[-1] + w / 2, y1 - w / 2), w, .13, .045, col); m = y0 + (y1 - y0) * rail
        for i, (a, b) in enumerate(zip(us[:-1], us[1:])):
            k = brace[i] if i < len(brace) else ' ';  lo, hi = y0 + w, y1 - w
            if k in '-/\\K': s.beam((a, m), (b, m), w * .8, .09, .03, col)
            if k == '/': s.beam((a, lo), (b, m), w * .75, .08, .028, col)
            if k == '\\': s.beam((a, m), (b, lo), w * .75, .08, .028, col)
            if k == 'X': s.beam((a, lo), (b, hi), w * .75, .08, .026, col); s.beam((a, hi), (b, lo), w * .75, .08, .034, col)
            if k == 'K': s.beam((a, lo), ((a + b) / 2, m), w * .7, .08, .028, col); s.beam((b, lo), ((a + b) / 2, m), w * .7, .08, .028, col)
            if k == 'V': s.beam((a, hi), ((a + b) / 2, lo), w * .7, .08, .028, col); s.beam((b, hi), ((a + b) / 2, lo), w * .7, .08, .028, col)
    def quoins(s, y0, y1, seed=0, ends=(0, 1)):
        rg = np.random.default_rng(s.seed + 71)
        for e in ends:
            y = y0; i = 0
            while y < y1 - .05: h = min(rg.uniform(.28, .4), y1 - y); w = .52 if i % 2 else .34; s.add(xf(boulder((w, h * .96, .3), int(rg.integers(1e6)), .04, .4, 1, STONE[2]), s.at(w / 2 - .06 if e == 0 else s.L - w / 2 + .06, y + h / 2, -.03), R=np.stack([s.d, UP, s.n], 1))); y += h; i += 1


def tiles(o, u, v, L, S, pal=CLAY, seed=0, w=.27, h=.23, kind='pan', cut=None, moss=.12):
    """a slope of single tiles. o = left end of the eaves, u along them, v up the slope"""
    rg = np.random.default_rng(seed); o, u, v = A(*o), norm(A(*u)), norm(A(*v)); n = norm(np.cross(u, v)); n = n if n[1] > 0 else -n; R, C = int(np.ceil(S / h)), int(np.ceil(L / w)); w, h = L / C, S / R
    r, c = np.meshgrid(np.arange(R), np.arange(C + 1), indexing='ij'); r, c = r.ravel(), c.ravel(); x = (c + (r % 2) * .5 - .5) * w; keep = (x > -w * .5) & (x < L - w * .45); r, x = r[keep], np.clip(x[keep], 0, L - w); y = r * h
    if cut is not None: q = ~cut(x + w / 2, y + h / 2); r, x, y = r[q], x[q], y[q]
    k = len(x); y = y + rg.normal(size=k) * .014 - .02; lift = .045 + rg.uniform(0, .022, k); cur = .035 if kind == 'pan' else .0; tilt = rg.normal(size=k) * .012; col = np.array(pal)[rg.integers(0, len(pal), k)] * rg.uniform(.8, 1.12, k)[:, None]; P0 = o + np.outer(x, u) + np.outer(y, v); big = fbm(P0 * .8 + seed, 3); col = col * (.82 + .36 * big)[:, None]; m = (np.clip((fbm(P0 * 1.4 + 31, 3) - .56) * 7, 0, 1) * moss * 4).clip(0, .75)[:, None]; col = col * (1 - m) + MOSS * .8 * m
    if kind == 'shake': x = x + rg.normal(size=k) * .02
    X = np.stack([x + .006, x + w / 2, x + w - .006], 1); hi = np.minimum(y + h * 1.25, S + .02); pt = lambda i, yy, off: o + np.outer(X[:, i], u) + np.outer(yy, v) + np.outer(off, n); lo = [lift + tilt, lift + cur, lift - tilt]; up = [tilt * 0, tilt * 0 + cur, tilt * 0]; G = []
    for i, sg in ((0, -1), (1, 1)):
        P = np.stack([pt(i, y, lo[i]), pt(i + 1, y, lo[i + 1]), pt(i + 1, hi, up[i + 1]), pt(i, hi, up[i])], 1); e = .55 if kind == 'pan' else 0; a, b = (-e, 0) if sg < 0 else (0, e); N = np.stack([n + u * a - v * .15, n + u * b - v * .15, n + u * b, n + u * a])[None] + rg.normal(size=(k, 1, 3)) * .05; G.append(quads(P, N, np.stack([col, col, col * .72, col * .72], 1), (0, .78 if kind == 'pan' else .62, 0)))
        P = np.stack([pt(i, y, lo[i] * 0 - .01), pt(i + 1, y, lo[i + 1] * 0 - .01), pt(i + 1, y, lo[i + 1]), pt(i, y, lo[i])], 1); G.append(quads(P, np.tile(-v + n * .3, (k, 1)), col * .55))
    return join(G)


def ridge(a, b, r=.13, pal=CLAY, seed=0, step=.36):
    a, b = A(*a), A(*b); L = np.linalg.norm(b - a); d = (b - a) / L; s = norm(np.cross(d, UP)); rg = np.random.default_rng(seed); g = []
    for i in range(int(np.ceil(L / step))):
        p, q = a + d * i * step, a + d * min(L, (i + 1.12) * step); t = np.linspace(-1.35, 1.35, 7); c = pal[rg.integers(len(pal))] * rg.uniform(.85, 1.1); ro, ri = r * rg.uniform(1.08, 1.16), r; W = lambda o, R: np.stack([o + s * np.sin(k) * R + UP * (np.cos(k) * R - .05) for k in t]); A0, A1 = W(p, ro), W(q, ri); N = np.stack([s * np.sin(k) + UP * np.cos(k) for k in t]); P = np.stack([A0[:-1], A0[1:], A1[1:], A1[:-1]], 1); g.append(quads(P, np.stack([N[:-1], N[1:], N[1:], N[:-1]], 1), np.tile(c, (6, 1))))
    return join(g)


def thatch(X, eav, y0, top, seed=0, thick=.34, cap=True, col=THATCH):
    """a thick straw roof along x: half length X, eaves at z = eav, height y0"""
    g = []; face = lambda q, d: (q.__setitem__('n', norm(q['n'] * np.where(q['n'] @ norm(A(*d)) < 0, -1, 1)[:, None])), q)[1]      # normals point out of the straw
    for s in (-1, 1):
        def roof(u, v, s=s): x = (u - .5) * 2 * (X + .02 * v); sag = .07 * np.sin(u * 3.14) + .05 * np.sin(u * 17 + v * 2 + seed) * v; return np.stack([x, top - (top - y0) * v - sag + .24 * np.sin(v * 3.14), s * (.03 + v * eav + .16 * np.sin(v * 3.14))], 1)
        c = lambda u, v, p: col * (.42 + .95 * fbm(np.stack([u * X * 26, v * 8, u * 0 + seed], 1), 3)[:, None]) * (.82 + .3 * fbm(p * .7, 3))[:, None]; g.append(sheet(roof, int(X * 24), 26, c, (0, 1, 0), flip=s < 0)); face(g[-1], (0, 1, s))
        def lip(u, v, s=s): p = roof(u, u * 0 + 1.); p[:, 1] -= v * thick; p[:, 2] -= s * v * .2; return p
        g.append(sheet(lip, int(X * 10), 5, lambda u, v, p: col * .62 * (.6 + .7 * fbm(np.stack([u * X * 36, v * 3, u * 0], 1), 2)[:, None]), (0, 1, 0), flip=s < 0)); face(g[-1], (0, -.2, s))
        for e in (-1, 1):
            def verge(u, v, s=s, e=e): p = roof(u * 0 + (.5 + .5 * e), u); p[:, 1] -= v * thick * .9; p[:, 0] -= e * v * .12; return p
            t = sheet(verge, 14, 3, lambda u, v, p: col * .6 * (.6 + .7 * fbm(p * A(9, 9, 9), 2)[:, None]), (0, 1, 0)); t['n'] = norm(t['n'] * np.sign(t['n'][:, :1] * e + 1e-6)); g.append(orient(t))
        if cap:
            def rd(u, v, s=s): x = (u - .5) * 2 * (X + .03); w = v * (.55 + .16 * np.abs(((u * X * 4.2) % 1) - .5) * 2); return np.stack([x, top + .12 - w * .72 - .07 * np.sin(u * 3.14), s * (w * .95 + .02)], 1)
            g.append(sheet(rd, int(X * 24), 6, lambda u, v, p: hexc('b8904c') * (.62 + .6 * fbm(np.stack([u * X * 22, v * 5, u * 0 + seed], 1), 3))[:, None], (0, 1, 0), flip=s < 0)); face(g[-1], (0, 1, s)); n = max(2, int(X * 2.6))      # hazel rods hold the ridge down, crossed
            on = lambda x, w, s=s: A(x, top + .15 - w * .72 - .07 * np.sin((x / X + 1) * 1.57), s * (w * .95 + .035))
            for i in range(n): a, b = -X + 2 * X * i / n, -X + 2 * X * (i + 1) / n; g += [rod(on(a, .1), on(b, .46), .014, 4, WOOD * .9, (0, .8, 0)), rod(on(a, .46), on(b, .1), .014, 4, WOOD * .9, (0, .8, 0)), rod(on(a, .46), on(b, .46), .014, 4, WOOD * .9, (0, .8, 0)), rod(on(a, .1), on(b, .1), .014, 4, WOOD * .9, (0, .8, 0))]
    return orient(join(g))


def chimney(x, z, y0, y1, w=.8, d=.7, seed=0, pots=2, base=None):
    rg = np.random.default_rng(seed); g = [xf(block((w * .86, y1 - y0, d * .86), hexc('7d715f'), r=.02, sub=1), (x, (y0 + y1) / 2, z))]; y = y0; i = 0
    while y < y1:
        h = rg.uniform(.2, .3); n = 2 + i % 2
        for k in range(n): ww = w / n; g.append(xf(boulder((ww * .97, h * .95, .24), int(rg.integers(1e6)), .035, .4, 1, base), (x - w / 2 + (k + .5) * ww, y + h / 2, z + d / 2 - .1)))
        for s in (-1, 1): g.append(xf(boulder((d * .98, h * .95, .22), int(rg.integers(1e6)), .035, .4, 1, base), (x + s * (w / 2 - .09), y + h / 2, z), 1.571))
        y += h; i += 1
    g.append(xf(boulder((w + .22, .16, d + .22), 5 + seed, .04, .6, 1, base), (x, y1 + .06, z)))
    for i in range(pots): px = x + (i - (pots - 1) / 2) * .34; g.append(drum((px, y1 + .13, z), .13, .11, .36, lambda u, v, p: CLAY[i % 3] * (.75 + .4 * fbm(p * 9, 2)[:, None]))); g.append(disc((px, y1 + .44, z), .105, hexc('1d1714')))
    return join(g)


def gable_(S, y0, ridge_y, plan=None, col=PLASTER, timber_=True, win=None, collar=.55):
    """the pointed top of a wall, with a king post and struts"""
    m = S.L / 2; top = lambda u: y0 + (ridge_y - y0) * (1 - np.abs(u - m) / m) + .01; S.plaster(y0, ridge_y, col, 0., top); H = ridge_y - y0
    if timber_:
        S.beam((m, y0), (m, ridge_y - .1), .17, .1, .03); c = y0 + H * collar * .8; k = m * (1 - collar * .8); S.beam((m - k, c), (m + k, c), .16, .1, .04)
        for s in (-1, 1): S.beam((m + s * m * .62, y0 + .05), (m + s * .1, c), .13, .08, .025); S.beam((m + s * m * .5, y0), (m + s * m * .5, y0 + H * .5), .15, .09, .03)


def barge(p, q, seed=0, w=.26, col=DARK, n=(1, 0, 0)): return beam(p, q, .07, w, seed, col, up=np.cross(norm(A(*q) - A(*p)), A(*n)))


def climber(S, u, y, spread=1.6, seed=0, k=260, rose=('d8536e', 'f0a0ae', 'f6d9d4')):
    """a rose up the wall: a crooked stem, leaf cards, blossoms. Gives the woody part and the leaves"""
    rg = np.random.default_rng(seed); st = []; P = []
    for i in range(4):
        e = S.at(u + (i - 1.5) * spread * .42 + rg.normal() * .1, y * rg.uniform(.72, 1.0), .1); m = S.at(u + (i - 1.5) * .18, y * .4, .12); b = S.at(u + (i - 1.5) * .06, -.05, .16); pts = [b, (b + m) / 2 + rg.normal(size=3) * .04, m, (m + e) / 2 + rg.normal(size=3) * .06, e]; st.append(tube(pts, [.045, .04, .032, .022, .01], 5, hexc('6a5340')))
        for j in range(k // 4): t = rg.uniform(.22, 1) ** .7; a = pts[2] * (1 - t) + pts[4] * t if t > .4 else pts[1] * (1 - t) + pts[2] * t; P.append(a + S.d * rg.normal() * spread * .2 + UP * rg.normal() * .22 + S.n * rg.uniform(.02, .2))
    P = np.array(P); P = P[P[:, 1] > .12]; N = norm(np.tile(S.n * 1. + UP * .3, (len(P), 1)) + rg.normal(size=(len(P), 3)) * .3); lf = canopy(P, N, .3, rg, ('3c6a2c', '86ab45'), S.at(u, y * .55), y * 1.2); lf['ao'] = np.repeat(rg.uniform(.6, 1, len(P)), 4)
    for i in range(int(len(P) * .34)): q = P[rg.integers(len(P))] + S.n * rg.uniform(.08, .16) + rg.normal(size=3) * .05; st.append(ball(q, rg.uniform(.045, .075), hexc(rose[rg.integers(3)]), i, (0, .7, 0), .8))
    return join(st), lf


def leaves(gs):
    """several bunches of leaf cards as one, keeping how dark they are"""
    o = join(gs); o['ao'] = np.concatenate([g['ao'] for g in gs]); return o


def settle(g, W, top, sag=.1, lean=.012, seed=0):
    """old houses are never straight: the ridge hangs through, the walls lean a little"""
    v = g['v']; t = np.clip(v[:, 1] / top, 0, 1); v[:, 1] -= sag * t ** 1.6 * np.cos(np.clip(v[:, 0] / W, -1, 1) * 1.57); v[:, 0] += lean * v[:, 1] * np.sin(seed * 2.1 + 1) + .02 * np.sin(v[:, 1] * 1.3 + seed) * t; v[:, 2] += .015 * np.sin(v[:, 0] * .9 + seed) * t; return g


def picture(w, h, draw, S=256):
    """a painted mask: draw(ImageDraw, S) in white, looked up in metres from the middle"""
    im = Image.new('L', (S, int(S * h / w)), 0); draw(ImageDraw.Draw(im), S); a = np.asarray(im, float) / 255; return lambda x, y: a[np.clip(((.5 - y / h) * a.shape[0]).astype(int), 0, a.shape[0] - 1), np.clip(((x / w + .5) * a.shape[1]).astype(int), 0, a.shape[1] - 1)]
