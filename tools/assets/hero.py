"""What all heroes share: one skeleton, larger-than-life proportions, armour in separate parts, and a library of ornament.

Every part is skinned to the same bones, so any helmet, chest, gauntlets, leggings and boots can be worn together.
`cut` functions are positive where material is taken away. Side parts work in (outward, along, forward).
"""
import sys
from human import *

GILT, BLUE, CREAM, TEAL, MADDER = 'd9a441', '2b56a3', 'e6d9b8', '1f7d7a', 'a82f24'


NECK = .032                                                            # heads sit this much lower than true to life


class HeroBody(Body):
    def __init__(s):
        super().__init__(k=1.17); J = s.J
        for c, g in SIDE.items():
            J['neck'][1] = 1.50; J['head'][1] = 1.60 - NECK
            for n, x in (('thigh', .108), ('shin', .138), ('foot', .155), ('toe', .178)): J[n + c][0] = g * x
        us, vs = np.linspace(0, 1, CLOAK_U), np.linspace(0, 1, CLOAK_V)
        s.sk_cloak = s.cloth('cloak', cloak_sheet, CLOAK_U, CLOAK_V, False, 'chest'); s.sk_skirt = s.cloth('skirt', skirt_sheet, SKIRT_U, SKIRT_V, True, 'pelvis')
        s.extra += [('tail0', 'head', A(0, 1.68, -.115)), ('tail1', 'tail0', A(0, 1.57, -.18)), ('tail2', 'tail1', A(0, 1.42, -.205))]

    def tail_skin(s): return lambda p: (['head', 'tail0', 'tail1', 'tail2'], chain(p, [(s_, norm(d)) for s_, d in ((A(0, 1.68, -.115), A(0, -.7, -.7)), (A(0, 1.57, -.18), A(0, -1, -.35)), (A(0, 1.42, -.205), A(0, -1, -.1)))], .07))


def cloak_sheet(u, v, L=1.02, w0=.215, w1=.47, y0=1.5, z0=-.165):
    x = (u - .5) * 2; w = w0 + (w1 - w0) * np.abs(v) ** .75 * np.sign(v); wrap = .13 * np.abs(x) ** 2.2 * np.maximum(1 - v, 0) ** 1.5
    return np.stack([x * w, y0 - v * L - .04 * np.abs(x) ** 2 * (1 - v), z0 + wrap - .12 * np.sin(np.minimum(v * 1.7, 1) * np.pi / 2) - .03 * v], 1)


def skirt_sheet(u, v, L=.62, r0=.168, r1=.285):
    th = u * 2 * np.pi; R = r0 + (r1 - r0) * np.abs(v) ** .85 * np.sign(v); sq = 1 - .14 * (1 - v * .6); return A(0, .985, 0) + np.stack([np.sin(th) * R, -v * L, np.cos(th) * R * sq], 1)


# ---------- ornament: masks from 0 to 1, drawn in metres ----------
def line(d, w=.002, s=.001): return ss(w + s, w - s * .5, np.abs(d))
def beads(u, v, p=.013, r=.0048): d = np.hypot(u - np.round(u / p) * p, v) / r; return np.sqrt(np.clip(1 - d * d, 0, 1))
def rope(u, v, p=.013, w=.005): t = (u / p + v / w * .4) % 1; return np.sqrt(np.clip(1 - (v / w) ** 2, 0, 1)) * (.35 + .65 * np.sin(t * np.pi) ** .7)


def scrolls(u, v, s=.05, w=.0021):
    """a running stem that throws off a spiral to alternate sides"""
    i = np.floor(u / s); f = np.where(i % 2 == 0, 1., -1.); x = u - (i + .5) * s; y = v * f; stem = line(y + .22 * s * np.cos(np.pi * x / s) - .02 * s, w)
    X, Y = x, y - .02 * s; r = np.hypot(X, Y) + 1e-9; a = np.arctan2(Y, X); m = np.zeros(len(u)); R = .36 * s
    for k in range(3): rr = R * np.exp(-.17 * (a + np.pi / 2 + 2 * np.pi * k)); m = np.maximum(m, line(r - rr, w * (.9 - .18 * k)) * (r < R * 1.35))
    m = np.maximum(m, ss(1.15, .85, r / (.075 * s))); lf = np.hypot((x - .42 * s) * .72 + (y - .16 * s) * .7, ((y - .16 * s) * .72 - (x - .42 * s) * .7) * 2.3) / (.13 * s); return np.maximum(np.maximum(stem, m), ss(1.12, .88, lf))


def feathers(u, v, W=.05, L=.06, over=2.):
    """rows of overlapping feathers hanging toward +v. returns height 0..1, outline, quill, t along the feather, row"""
    n = len(u); H = np.zeros(n); ed = np.zeros(n); qu = np.zeros(n); T = np.zeros(n); RW = np.zeros(n); done = np.zeros(n, bool)
    for k in range(int(over) + 2):                                   # upper rows lie on top
        r = np.floor(v / L) - (int(over) + 1) + k; y = v - r * L; t = y / (over * L); x = u / W - .5 * (r % 2); x = (x - np.round(x)) * 2; wd = 1.06 * np.sqrt(np.clip(1 - (np.clip(t - .55, 0, 1) / .45) ** 2, 0, 1)); d = (wd - np.abs(x)) * W * .5; d = np.minimum(d, (1 - t) * over * L * .9); ok = (d > 0) & (t > 0) & ~done
        H[ok] = (.35 + .65 * t[ok]) * ss(0, .003, d[ok]); ed[ok] = ss(.0042, .0026, d[ok]) * ss(.35, .5, t[ok]); qu[ok] = ss(.0022, .0010, np.abs(x[ok]) * W * .5) * ss(.93, .8, t[ok]); barb = np.sin((np.abs(x) * W * .9 - y * .8) / .0034 * np.pi); H[ok] += .13 * barb[ok]; T[ok] = t[ok]; RW[ok] = r[ok]; done |= ok
    return H, ed, qu, T, RW


def fan(x, y, a0, a1, n, r0, R, tip=.35):
    """a spread wing: n feathers around the origin between two angles measured from +y. returns outline, inside"""
    a = np.arctan2(x, y); r = np.hypot(x, y); t = (a - a0) / (a1 - a0) * n; i = np.clip(np.floor(t), 0, n - 1); f = (t - i - .5) * 2; Ri = R(i / max(n - 1, 1)) if callable(R) else R; wd = r * abs(a1 - a0) / n / 2
    d = np.minimum((1 - np.abs(f)) * wd, Ri - tip * wd * f * f * 1.6 - r); d = np.minimum(d, r - r0); ins = (d > 0) & (t > 0) & (t < n); return np.where(ins, np.maximum(ss(.0052, .0034, d), ss(.0020, .0010, np.abs(f) * wd) * (r < Ri * .86)), 0), np.where(ins, ss(0, .002, d), 0)


def bird(x, y, s=1., w=.016, n=7):
    """a windhover with its wings spread, half a wingspan = s. returns outline, inside"""
    x = np.asarray(x) / s; y = np.asarray(y) / s; X = np.abs(x); O = np.zeros(len(x)); I = np.zeros(len(x))
    def put(d, l=None):                                              # d > 0 inside, later shapes lie on top
        nonlocal O, I; k = d > 0; o = ss(w * 1.35, w * .75, d); O = np.where(k, np.maximum(o, 0 if l is None else l), O); I = np.where(k, 1., I)
    def leaf(ax, ay, bx, by, wd, px=None, stem=True):
        px = X if px is None else px; dx, dy = bx - ax, by - ay; L = np.hypot(dx, dy); t = ((px - ax) * dx + (y - ay) * dy) / L / L; q = ((px - ax) * dy - (y - ay) * dx) / L; prof = np.sqrt(np.clip(1 - (np.clip(t - .5, 0, 1) / .5) ** 2, 0, 1)) * wd * np.clip(.7 + t, .7, 1); d = np.minimum(prof - np.abs(q), np.minimum(t, 1 - t) * L + (t < .1) * .05); put(np.where((t > -.02) & (t < 1), d, -1), ss(w * .7, w * .3, np.abs(q)) * (t < .84) if stem else None)
    for i in (2, 1, 0): a = i * .17; leaf(.02, -.30, .02 + np.sin(a) * .62, -.30 - np.cos(a) * .60, .088)                 # tail
    R = [(.13, .10), (.20, .22), (.28, .34), (.36, .45), (.43, .53), (.48, .57), (.52, .60)]; Q = [(.17, -.36), (.29, -.35), (.42, -.29), (.56, -.18), (.72, -.02), (.89, .16), (1.0, .40)]
    for (ax, ay), (bx, by) in zip(R[:n], Q[:n]): leaf(ax, ay, bx, by, .102)
    P = [(.06, .16), (.17, .30), (.29, .46), (.40, .60), (.55, .68)]; d = np.full(len(x), 9.)                          # the arm of the wing
    for (ax, ay), (bx, by) in zip(P[:-1], P[1:]): dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = np.minimum(d, np.hypot(X - ax - t * dx, y - ay - t * dy) - (.115 - .055 * np.clip((ax + t * dx - .06) / .5, 0, 1)))
    put(-d); O = np.maximum(O, ss(w * .7, w * .3, np.abs(d + .055)) * (d < 0))
    put((1 - np.hypot(x / (.145 - .02 * (y < -.1)), (y + .06) / .36)) * .14); sc = (np.abs(np.mod(y * 9 + (np.mod(np.floor(X * 16), 2)) * .5, 1) - .5) < .13) & (np.hypot(x / .1, (y + .06) / .28) < 1); O = np.maximum(O, sc * .55)
    put(.105 - np.hypot(x - .01, y - .37)); put(np.minimum(.092 - np.hypot(x - .095, y - .322), np.minimum(x - .085, y - .292 + .25 * (x - .09)))); O = np.maximum(O, ss(.026, .018, np.hypot(x - .04, y - .39)))
    return np.clip(O, 0, 1), I


def ear(x, y, L=.1):
    """an ear of barley standing on (0,0)"""
    m = line(x, .0016) * (y > -.02) * (y < L * .9); n = 6
    for i in range(n):
        for g in (1, -1): cy = L * (.12 + .74 * i / n); q = (x - g * .115 * L) * .82 - g * (y - cy) * .57, (y - cy) * .82 + g * (x - g * .115 * L) * .57; m = np.maximum(m, ss(1.1, .9, np.hypot(q[0] / (.058 * L), q[1] / (.135 * L))))
        for g in (1, -1): m = np.maximum(m, line(x - g * (.12 * L + .22 * (y - L * (.2 + .74 * i / n))), .0008) * (y > L * (.2 + .74 * i / n)) * (y < L * (.62 + .62 * i / n)) * .7)
    return m


# ---------- painters that know about dye (fifth value) and skin (glow channel of heroes) ----------
def metal(base='98a5b6', rough=.34, orn=None, rim=None, trimc=GILT, field=None, fieldc=BLUE, wear=1., deep='1d222c', grad=.16):
    """plate with gilt ornament and an optional enamelled field that takes the player's colour"""
    b, t_, dk, fc = hexc(base), hexc(trimc), hexc(deep), hexc(fieldc)
    def f(x):
        p, l = x['p'], x.get('l', x['p']); n1 = noise(p, 13, 3, 5); n2 = noise(p, 60, 3, 9); scr = noise(p * A(1, .2, 1), 130, 2, 3); c = b * (.78 + .36 * n1)[:, None] * (1 - grad + grad * 2 * np.clip(p[:, 1] / 1.8, 0, 1))[:, None]; m = np.ones(len(p)); r = rough + .2 * (n1 - .45) + .1 * (n2 - .5); d = np.zeros(len(p)); g = np.zeros(len(p))
        if field is not None: k = field(l); c = mixc(c, fc * (.8 + .4 * n1)[:, None], k); m = m * (1 - .9 * k); r = r * (1 - k) + k * (.3 + .1 * n2); d = d + k
        if orn is not None: g = np.maximum(g, orn(l))
        if rim is not None: g = np.maximum(g, rim(l))
        c = mixc(c, t_ * (.74 + .5 * n1)[:, None], g); m = np.maximum(m, g); d = d * (1 - g); r = r * (1 - g) + g * (.27 + .16 * n2)
        k = ss(.1, .62, x['cav'] + (n2 - .5) * .3) * .88; c = mixc(c, dk + g[:, None] * A(.12, .06, 0), k); r = r + .4 * k; m = m - .75 * k; e = ss(.08, .55, x['edge'] * (.75 + .6 * n2)) * wear; c = mixc(c, np.minimum(c * 1.4 + .1, 1), e); r = r - .1 * e; s = ss(.7, .8, scr) * wear * .45 * (1 - d); c = c * (1 + .2 * s)[:, None]; return c, m, np.clip(r, .2, 1), 0, d * (1 - k)
    return f


def fabric(base, accent=None, accentc=CREAM, thread=None, threadc=GILT, dye=True, rough=.9, dirt=.3, sheen=.0, fade=.12, grime='5b4630'):
    """woven cloth: accent = second colour, thread = metal embroidery"""
    b, ac, th = hexc(base), hexc(accentc), hexc(threadc)
    def f(x):
        p = x['p']; n1 = noise(p, 5, 3, 1); n2 = noise(p * A(1, .3, 1), 70, 2, 4); k0 = (.8 + .34 * n1 + .12 * (n2 - .5))[:, None]; c = b * k0; d = np.full(len(p), 1. if dye else 0.); m = np.zeros(len(p)); r = rough + .1 * (n2 - .5)
        if accent is not None: k = accent(x); c = mixc(c, ac * k0, k); d = d * (1 - k)
        if thread is not None: k = thread(x); st = .75 + .5 * np.abs(np.sin(p[:, 0] * 900 + p[:, 1] * 700)); c = mixc(c, th * st[:, None], k); d = d * (1 - k); m = .85 * k; r = r * (1 - k) + .42 * k
        c = c * (1 - .5 * ss(.08, .8, x['cav']))[:, None]; c = mixc(c, np.minimum(c * 1.3 + .03, 1), np.clip(x['edge'], 0, 1) * .6); c = c * height_fade(p, .1, 1.7, fade); q = ss(.5, .08, p[:, 1] + .22 * (n1 - .5)) * dirt; c = mixc(c, hexc(grime), q); d = d * (1 - q)
        if x.get('back') is not None: c = c * np.where(x['back'], .8, 1)[:, None]
        return c, m, np.clip(r, 0, 1), 0, d
    return f


def hide(base='6a4128', dark='23140d', rough=.52, orn=None, ornc=GILT, met=1., shine=.0):
    b, dk, oc = hexc(base), hexc(dark), hexc(ornc)
    def f(x):
        p, l = x['p'], x.get('l', x['p']); n1 = noise(p, 10, 3, 2); n2 = noise(p, 75, 2, 6); n3 = noise(p, 200, 1, 8); c = b * (.62 + .66 * n1 + .1 * (n3 - .5))[:, None]; c = mixc(c, dk, ss(.12, .7, x['cav']) * .85); e = ss(.1, .55, x['edge'] * (.7 + .6 * n2)); c = mixc(c, b * 1.6 + .05, e * .8); r = rough + .25 * (n2 - .5) - .12 * e; m = np.zeros(len(p))
        if orn is not None: k = orn(l); c = mixc(c, oc * (.75 + .5 * n1)[:, None], k); m = k * met; r = r * (1 - k) + k * .32
        return c, m, np.clip(r, .24, 1), 0
    return f


def fur(base, tip, under='2a1a12', stripe=None, stripec=None, f=46.):
    b, t, u = hexc(base), hexc(tip), hexc(under)
    def fn(x):
        p = x['p']; n = noise(p * A(1, .20, 1), f * 2.1, 3, 3); n1 = noise(p, 6, 2, 6); k = np.clip(.12 + n * .75 + .30 * (n1 - .5) + .18 * x['edge'] - .30 * x['cav'], 0, 1); c = mixc(mixc(u * .5 + b * .5, b, ss(.05, .45, k)), t, ss(.42, .95, k) * .72)
        if stripe is not None: c = mixc(c, hexc(stripec) * (.6 + .6 * n)[:, None], stripe(x))
        return c, 0, .85, 0
    return fn


def fur_relief(p, f=46., h=.006, along=(1, .42, 1)): return h * (noise(p * A(along[0], along[1] * .5, along[2]), f * 1.6, 3, 3) - .45) * 1.7


# ---------- builders ----------
def out(p, g): return np.column_stack([-g * p[:, 0], p[:, 1], p[:, 2]])     # limb frames: x becomes "away from the body"
def mir(p): return np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]])
def add_h(*r): return lambda p: sum(f(p) for f in r)


def plate(name, skin, surf, cut, lo, hi, th=.0045, rim=.0072, k=.004, vox=.006, tris=1500, frame=None, orn=None, raise_=.0022, bump=None, solid=False, field=None, gilt=True, density=1.2, width=.004, extra=None, **pk):
    """a plate cut from a surface with a rolled, gilded edge, chased ornament and enamel"""
    pc = {q: pk.pop(q) for q in list(pk) if q in ('cull', 'edge', 'swell', 'ao')}
    def fn(p):
        d, c = surf(p), cut(p); D = smax(d if solid else shell(d, th), c, k)
        if rim: D = np.minimum(D, roll(d, c, rim))
        return extra(p, D) if extra else D
    rm = (lambda l: ss(rim + width + .001, rim + width - .001, np.abs(cut(l)))) if rim and gilt else None
    fd = None if field is None else (lambda l: field(l) * ss(rim + width + .0015, rim + width + .003, -cut(l)))
    rel = None
    if orn or bump or fd: rel = lambda p: (raise_ * orn(p) if orn else 0) + (bump(p) if bump else 0) - (.0012 * fd(p) if fd else 0)
    return Piece(name, metal(orn=orn, rim=rm, field=fd, **pk), skin, fn, lo, hi, vox, tris, frame, rel, density=density, **pc)


def panel(name, b, paint, u0, u1, v0, v1, kind='skirt', lift=.0, hem=None, folds=0, amp=.0, res=(33, 22), thick=.009, relief=None, density=1., taper=0., seed=0.):
    """a piece of cloth hanging on the simulated grid. hem(x) in 0..1 shortens the lower edge"""
    base = skirt_sheet if kind == 'skirt' else cloak_sheet; e = 1e-3
    def uv(u, v): x = (u - .5) * (1 + taper * (v - 1)); vv = v0 + (v1 - v0) * v * (1 if hem is None else 1 - hem(u)); return u0 + (u1 - u0) * (x + .5), vv
    def fn(u, v):
        U, W = uv(u, v); p = base(U, W); n = norm(np.cross(base(U + e, W) - base(U - e, W), base(U, W + e) - base(U, W - e))); n = n if kind == 'skirt' else -n; s = np.sign((n * (p * A(1, 0, 1) - A(0, 0, 0 if kind == 'skirt' else 0))).sum(1)); n = n * np.where(s == 0, 1, s)[:, None]
        f = lift + amp * np.minimum(v * 1.4, 1) * (np.sin(u * folds * 2 * np.pi + seed) + .35 * np.sin(u * (2 * folds + 1) * 2 * np.pi + 1 + seed)); return p + n * f[:, None] if hasattr(f, '__len__') else p + n * f
    sk0 = b.sk_skirt if kind == 'skirt' else b.sk_cloak
    def skin(q): U, W = uv(q[:, 0], q[:, 1]); return sk0(np.column_stack([U, W]))
    return Piece(name, paint, skin, sheet=fn, res=res, thick=thick, relief=relief, density=density, flip=kind == 'skirt')


def tubeskin(b, names, band=.05): return b.limb_skin(names, band)


def torso(b, grow=0., waist=1., chest=1.):
    def fn(p):
        d = ell(p - A(0, 1.345, -.004), (.188 * chest + grow, .175 + grow, .128 * chest + grow)); d = smin(d, ell(p - A(0, 1.11, .0), (.132 * waist + grow, .15, .1 * waist + grow)), .1); d = smin(d, ell(p - A(0, .945, -.004), (.158 + grow, .105, .124 + grow)), .07); return smin(d, ell(p - A(0, 1.47, -.02), (.165 + grow, .05 + grow, .07 + grow)), .07)
    return fn


def hand(name, b, c, paint, k=1.3, relief=None, tris=1700): return fist(name, b, c, paint, None, False, tris, k, relief)[0]


SKIN = 'c99272'
def bare(base=SKIN, tone=.2):
    """bare skin on a body part: the fourth value marks it for the chosen skin colour"""
    b = hexc(base)
    def f(x):
        p = x['p']; n1 = noise(p, 14, 3, 7); n2 = noise(p, 160, 2, 1); c = b * (.88 + tone * n1 + .06 * (n2 - .5))[:, None]; c = mixc(c, b * A(.60, .38, .34), ss(.08, .8, x['cav']) * .8); c = mixc(c, np.minimum(c * 1.18 + .02, 1), ss(.1, .7, x['edge']) * .5); return c, 0, .52 + .14 * (n2 - .5), 1., 0.
    return f


def hoop(name, paint, skin, prof, nu=97, nv=14, ex=1., o=(0, 0), thick=.008, relief=None, hem=None, folds=0, amp=0., density=1., open_=None, seed=0., side=0.):
    """cloth or hide running round the trunk. prof(v) -> radius, height; open_ = half-angle left open at the front"""
    def fn(u, v):
        th = u * 2 * np.pi if open_ is None else open_ + u * (2 * np.pi - 2 * open_); vv = v * (1 if hem is None else 1 - hem(u)); r, y = prof(vv); r = r + amp * np.minimum(vv * 1.3, 1) * (np.sin(u * folds * 2 * np.pi + seed) + .35 * np.sin(u * (2 * folds + 1) * 2 * np.pi + 1.)); return np.stack([o[0] + np.sin(th) * r * ex, y + side * np.sin(th) ** 2 * np.sin(np.clip(vv, 0, 1) * 2.2), o[1] + np.cos(th) * r], 1)
    sk = skin if isinstance(skin, str) else (lambda q: skin(fn(q[:, 0], q[:, 1]))); return Piece(name, paint, sk, sheet=fn, res=(nu, nv), closed=open_ is None, thick=thick, relief=relief, density=density, flip=True)


def shoulders(lo=.13, hi=.25, k=.75):
    """weights for anything lying across both shoulders: the outer part follows the arms a little"""
    def f(p): w = ss(lo, hi, np.abs(p[:, 0])) * k; l = p[:, 0] > 0; return ['chest', 'padL', 'padR'], np.stack([1 - w, w * l, w * ~l], 1)
    return f


def sleeve(name, b, c, bone, paint, a, z, r0, r1, l0, l1, droop=0., nu=41, nv=10, thick=.006, relief=None, hem=None, folds=0, amp=0., density=1.):
    """an open cuff or sleeve round a limb, between two joints"""
    f = Frame(b.J[a], b.J[z], (0, 0, 1))
    def fn(u, v):
        th = u * 2 * np.pi; vv = v * (1 if hem is None else 1 - hem(u)); r = r0 + (r1 - r0) * np.maximum(vv, 0) ** 1.5 + amp * vv * np.sin(u * folds * 2 * np.pi); y = l0 + (l1 - l0) * vv; q = np.stack([np.sin(th) * r, y, np.cos(th) * r], 1); w = f.back(q); return w + A(0, -1, 0) * (droop * vv ** 2 * np.clip(.5 - .5 * np.sign(1) * 0, 0, 1))[:, None]
    sk = bone if isinstance(bone, str) else (lambda q: bone(fn(q[:, 0], q[:, 1]))); return Piece(name, paint, sk, sheet=fn, res=(nu, nv), closed=True, thick=thick, relief=relief, density=density, flip=True)


def bell(name, skin, o, r=.02, paint=None, up=(0, 1, 0), tris=420, density=1.4):
    """one small bell hanging from its crown at o. The smallest are solid: their walls would be thinner than the sculpting grid"""
    f = Frame(np.asarray(o, float), np.asarray(o, float) - np.asarray(up, float), (0, 0, 1))
    def fn(p):
        q = p / r; h = np.hypot(q[:, 0], q[:, 2]); y = q[:, 1]; R = .42 + .30 * ss(.25, .9, y) + .42 * ss(1.1, 2.05, y); d = smax((h - R) * .85, np.maximum(.18 - y, y - 2.0), .12); d = smax(d, -np.maximum((h - R + .16) * .85, .5 - y), .05) if r > .04 else d; d = np.minimum(d, np.hypot(h - .84, (y - 1.92)) - .10); d = np.minimum(d, sphere(q - A(0, 1.95, 0), .24)); return np.minimum(d, np.hypot(np.hypot(q[:, 0], q[:, 1] - .06) - .20, q[:, 2]) - .09) * r
    return Piece(name, paint or metal(base=GILT, trimc='8a5a1c', orn=lambda l: np.maximum(line(l[:, 1] - .8 * r, .05 * r, .03 * r), line(l[:, 1] - 1.5 * r, .05 * r, .03 * r))), skin, fn, A(-1.25, -.4, -1.25) * r, A(1.25, 2.4, 1.25) * r, max(.16 * r, .0024), tris, f, density=density)


def RY(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def cylx(p, r, h): return cyl(p[:, [1, 0, 2]], r, h, .002)
def cylz(p, r, h): return cyl(p[:, [0, 2, 1]], r, h, .002)


def limbf(b, a, c, fwd=(0, 0, 1)): return Frame(b.J[a], b.J[c], fwd)
def ang(p, R): return np.arctan2(p[:, 2], p[:, 0]) * R


HELM_O = A(0, 1.57, -.01); HELM_K = 1.10                              # helmets and heads are a little larger than life
def swelled(P, o=HELM_O, k=HELM_K):
    for p in P: p.swell = (o, k); p.shift = A(0, -NECK, 0)
    return P


def save(name, P, b, size, origin=None, bone=None, meta=None):
    only = os.environ.get('ONLY'); P = [p for p in P if not only or any(p.name.startswith(o) for o in only.split(','))]
    if not P: return
    o = np.asarray(origin if origin is not None else (0, 0, 0), float)
    if bone: o = b.J[bone]
    for p in P:
        if bone: p.skin = bone
    forge(name, P, [(bone, None, b.J[bone])] if bone else b.all_bones(), OUT[0], size, meta or {}, origin=o if bone else None)


import os
OUT = ['../../assets/people']
