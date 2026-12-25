"""What the Harrier leaves lying about: arrows and javelins, the straw man, the hawk, the trip wire and the pot of lime. Built by loot.py

Arrows, bolts and javelins point along +z with the tip at the origin. The hawk faces +z; its wings are their own pieces and turn at the origin.
"""
from world import *

ASH, STEEL, LEATHER, STRAWC, PLUM, PLUMD, CREAMF, EMER, BRASS, CLAY = (hexc(h) for h in ('b98a55', 'd3dae2', '6b4327', 'dcb458', '7a4a98', '442a5e', 'efe6cd', '1c8a5a', 'e8b448', 'b5693f')); M_STEEL, M_BRASS = (.95, .26, 0), (.95, .30, 0)


def _along(pts): return [A(0, 0, z) for z in pts]
def _leafhead(L, w, t, z=0., c=STEEL):
    """a flat steel head with a ridge down the middle, four sides, tip at z"""
    v = [(0, 0, z), (w, 0, z - L * .72), (0, t, z - L * .6), (-w, 0, z - L * .72), (0, -t, z - L * .6), (0, 0, z - L)]; f = [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)]
    V = A(*[p for t_ in f for p in [v[i] for i in t_]]).reshape(-1, 3); n = np.cross(V[1::3] - V[0::3], V[2::3] - V[0::3]); m = V.reshape(-1, 3, 3).mean(1) - A(0, 0, z - L * .6); s = np.sign((n * m).sum(1)); n = norm(n * s[:, None]); F = np.arange(len(V)).reshape(-1, 3); F[s < 0] = F[s < 0][:, ::-1]
    return geo(V, F, np.repeat(n, 3, 0), c * (.9 + .12 * (V[:, 1:2] > 0)), M_STEEL)
def _vane(a, z0, z1, h, r, c):
    """one feather, seen from both sides"""
    d = A(np.sin(a), np.cos(a), 0); n = A(np.cos(a), -np.sin(a), 0); P = [d * r + A(0, 0, z1), d * (r + h * .75) + A(0, 0, z1 - (z1 - z0) * .38), d * (r + h) + A(0, 0, z0 + .012), d * (r + h * .55) + A(0, 0, z0 - .008), d * r + A(0, 0, z0 + .012)]; g = []
    for s in (1, -1): V = A(*P).reshape(-1, 3) + n * s * .0012; F = A((0, 1, 2), (0, 2, 3), (0, 3, 4)).reshape(-1, 3).astype(int); F = F if s > 0 else F[:, ::-1]; g.append(geo(V, F, np.repeat(n[None] * s, 5, 0), np.stack([c * k for k in (.8, 1.05, 1.12, .95, .7)]), (0, .85, 0)))
    return join(g)


def shaft(L=.78, r=.0085, head=(.085, .020, .009), vanes=((PLUM, CREAMF, CREAMF)), vh=.030, vl=.15):
    g = [tube(_along((-L, -L + .02, -L * .5, -.06)), [r * 1.1, r, r, r * .9], 6, ASH, (0, .6, 0)), _leafhead(*head), tube(_along((-.085, -.055)), [r * 1.35, r * 1.2], 6, LEATHER * 1.1, (0, .7, 0)), tube(_along((-L + vl + .035, -L + vl + .055)), [r * 1.3, r * 1.3], 6, PLUMD * 1.4, (0, .7, 0))]
    for i, c in enumerate(vanes): g.append(_vane(i * 2.094 + .5, -L + .03, -L + vl + .03, vh, r, c))
    return join(g)
def arrow(): return shaft()
def thick():
    """the one you draw for a whole breath: longer, heavier, four barbs"""
    g = [shaft(.98, .0125, (.15, .036, .014), (PLUM, EMER, PLUM, EMER)[:3], .046, .21)]; g += [xf(_leafhead(.06, .010, .006, 0, STEEL * .9), (s * .024, 0, -.105)) for s in (-1, 1)]; return join(g)
def jav():
    """one of the five javelins, as it flies"""
    L = 1.22; g = [tube(_along((-L, -L + .05, -.62, -.3, -.14)), [.008, .0125, .0165, .0150, .0125], 8, ASH * .95, (0, .55, 0)), _leafhead(.20, .032, .015), tube(_along((-.215, -.13)), [.0195, .0150], 8, STEEL * .85, M_STEEL), tube(_along((-.71, -.57)), [.0195, .0195], 8, PLUM * .9, (0, .85, 0))]
    for z in (-.72, -.56): g.append(tube(_along((z - .006, z + .006)), [.0225, .0225], 8, BRASS, M_BRASS))
    for i, c in enumerate((PLUM, CREAMF, PLUM)): g.append(_vane(i * 2.094, -L + .02, -L + .165, .032, .012, c))
    return join(g)


def strawman():
    """dressed in a hurry to look like you: a sheaf on a stick, your old cloak, a hood with a feather in it. Its foot is at the origin, it faces +z"""
    rg = np.random.default_rng(11); strand = lambda p, k=1.: STRAWC * k * (.50 + .78 * fbm(np.stack([p[:, 0] * 70, p[:, 1] * 7, p[:, 2] * 70], 1), 3))[:, None]; loose = []
    g = [timber((0, -.3, 0), (0, 1.5, 0), .06, .06, 1, ASH * .8), timber((-.52, 1.24, .02), (.56, 1.32, 0), .045, .045, 2, ASH * .8)]
    def body(p): a = np.arctan2(p[:, 0], p[:, 2]); return np.maximum(np.hypot(p[:, 0], p[:, 2] * 1.2) - .165 - .05 * np.cos((p[:, 1] - .95) * 6) + .010 * np.sin(a * 15 + 3 * np.sin(p[:, 1] * 6)), np.abs(p[:, 1] - .93) - .40) * .8
    g.append(lighten(sculpt(body, (-.28, .5, -.26), (.28, 1.36, .26), .018, lambda p, n: strand(p), (0, .92, 0), .5), .35))
    cloth = lambda c, k=1.: (lambda u, v, p: c * k * (.72 + .48 * fbm(p * 8, 3) + .10 * np.sin(u * 60))[:, None])
    # the cloak: shoulders to knee, open in front, torn at the hem
    hem = lambda u: .06 * np.sin(u * 23) + .045 * np.sin(u * 51 + 1)
    def cloak(u, v): a = .50 + u * (2 * np.pi - 1.0); r = .12 + .17 * np.sqrt(np.maximum(v, 0)) + .10 * v + .024 * np.sin(u * 34) * v; return np.stack([np.sin(a) * r * 1.18, 1.44 - .05 * v - v * (.92 + hem(u)), np.cos(a) * r * .95 - .01], 1)
    for s in (0, 1): g.append(sheet(lambda u, v, s=s: cloak(u, v) * A(1 - .03 * s, 1, 1 - .03 * s), 46, 11, cloth(PLUM if not s else PLUMD), flip=not s))
    g.append(sheet(lambda u, v: cloak(u, .93 + v * .075) * A(1.012, 1, 1.012), 46, 2, cloth(BRASS, .9), flip=True))
    for s in (-1, 1):
        for q in (0, 1): g.append(sheet(lambda u, v, s=s, q=q: np.stack([s * (.12 + v * .36), 1.35 - .05 * v + np.cos(u * 6.2832) * (.075 + .035 * v + .008 * np.sin(u * 31.416) - .004 * q) + (.04 if s > 0 else -.04) * v, .01 + np.sin(u * 6.2832) * (.075 + .03 * v - .004 * q)], 1), 18, 7, cloth(PLUMD if q else PLUM, .9), closed=True, flip=(s < 0) != bool(q)))
    sack = lambda p, n: hexc('c3a878') * (.62 + .5 * fbm(p * 13, 3) + .10 * np.sin(p[:, 1] * 260) * np.sin(p[:, 0] * 260))[:, None]
    def face(p, n):
        c = sack(p, n); x, y = p[:, 0], p[:, 1]; ink = np.zeros(len(p), bool)
        for s in (-1, 1): ink |= np.hypot(x - s * .040, y - 1.585) < .014
        ink |= (np.abs(y - 1.525 + .9 * x * x * 6) < .005) & (np.abs(x) < .045); return np.where((ink & (p[:, 2] > .03))[:, None], hexc('2a1f18'), c)
    g.append(sculpt(lambda p: smin(ell(p - A(0, 1.565, .015), (.105, .135, .115)), ell(p - A(0, 1.42, 0), (.09, .05, .09)), .035), (-.15, 1.34, -.15), (.15, 1.72, .15), .0085, face, (0, .92, 0), .7)); g[-1] = lighten(g[-1], .4)
    # the hood, pulled up, with a point at the back
    H = A(0, 1.575, -.012); hood = lambda p: np.maximum(np.maximum(smin(ell(p - H, (.155, .180, .165)), seg(p, H + A(0, .10, -.09), H + A(.02, .12, -.27), .085, .012), .07), -ell(p - H - A(0, -.015, .012), (.128, .152, .142))), -np.maximum(np.maximum(np.abs(p[:, 0]) - .098, .055 - p[:, 2]), np.abs(p[:, 1] - 1.545) - .125))
    g.append(lighten(sculpt(hood, (-.18, 1.38, -.32), (.18, 1.78, .18), .0105, lambda p, n: np.where((p[:, 2] > .055)[:, None], BRASS * .85, PLUM * (.75 + .4 * fbm(p * 9, 3))[:, None]), (0, .92, 0), .6), .28))
    g.append(sculpt(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2] * 1.05) - .115, p[:, 1] - 1.425) - .020 + .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 20), (-.15, 1.39, -.15), (.15, 1.46, .15), .010, lambda p, n: LEATHER * (.8 + .5 * fbm(p * 30, 2))[:, None], (0, .8, 0), .5)); g[-1] = lighten(g[-1], .4)
    o = A(.115, 1.66, -.02); g.append(tube([o, o + A(.05, .16, -.08), o + A(.05, .32, -.20)], [.004, .004, .002], 4, CREAMF)); g += [_feather(o + A(.012, .05, -.02), o + A(.055, .36, -.24), .040, EMER, BRASS)]
    for s in (-1, 1):
        for i in range(26): q = A(s * (.46 if s < 0 else .50), 1.255 if s < 0 else 1.335, .01) + A(0, *rg.normal(size=2) * .035); loose.append(tube([q, q + A(s * rg.uniform(.08, .20), rg.uniform(-.09, .05), rg.uniform(-.07, .07))], [.0080, .003], 3, STRAWC * rg.uniform(.7, 1.15)))
    for i in range(70): a = rg.uniform(0, 6.283); r = rg.uniform(.05, .2); q = A(np.sin(a) * r, .56, np.cos(a) * r / 1.2); loose.append(tube([q, q + A(np.sin(a) * rg.uniform(.02, .10), -rg.uniform(.10, .26), np.cos(a) * rg.uniform(.02, .10))], [.0085, .003], 3, STRAWC * rg.uniform(.65, 1.1)))
    return join(g + loose)


def _feather(a, b, w, c, tip=None):
    """a flat feather from a to b, both sides"""
    a, b = A(*a), A(*b); d = b - a; L = np.linalg.norm(d); d /= L; x = norm(np.cross(d, A(0, .3, 1.)))[0] if norm(np.cross(d, A(0, .3, 1.))).ndim > 1 else norm(np.cross(d, A(0, .3, 1.))); g = []
    wide = lambda v: w * np.sin(np.pi * np.clip(.06 + v * .94, 0, 1) ** .75) ** .8
    for s in (1, -1): g.append(sheet(lambda u, v, s=s: a + d * (v * L)[:, None] + x * ((u - .5) * 2 * wide(v))[:, None] + np.cross(x, d) * (s * .001 + .004 * np.cos((u - .5) * 3))[:, None], 5, 9, lambda u, v, p: np.where(((v > .72) if tip is not None else v > 9)[:, None], c if tip is None else tip, c) * (.75 + .3 * np.abs(np.sin(v * 40 + np.abs(u - .5) * 12)) + .2 * (np.abs(u - .5) < .1))[:, None], (0, .8, 0), flip=s < 0))
    return join(g)


BROWN, BARS, BUFF = hexc('8a5a34'), hexc('4a2f1c'), hexc('f0dfb8')
def hawk():
    """body, head and spread tail, 45 cm from beak to tail"""
    body = lambda p: smin(ell(p - A(0, 0, .02), (.058, .055, .135)), smin(ell(p - A(0, .020, .165), (.036, .035, .042)), ell(p - A(0, -.004, -.10), (.040, .028, .08)), .04), .05); beak = lambda p: smin(ell(p - A(0, .014, .206), (.011, .012, .018)), ell(p - A(0, .004, .218), (.006, .010, .007)), .008)
    def col(p, n):
        up = np.clip(n[:, 1] * 1.4 + .35, 0, 1)[:, None]; b = np.sin(p[:, 2] * 170 + np.abs(p[:, 0]) * 60) > .35; c = BROWN * (.75 + .4 * fbm(p * 30, 2))[:, None] * up + np.where(b[:, None], BARS * 1.3, BUFF) * (1 - up); k = beak(p) < .004; c[k] = np.where((p[k][:, 2] > .206)[:, None], hexc('2a2622'), hexc('eab83a'))
        e = np.hypot(np.hypot(np.abs(p[:, 0]) - .030, p[:, 1] - .028), p[:, 2] - .180); c[e < .012] = hexc('f0c030'); c[e < .0075] = hexc('120e0a'); return c
    g = [sculpt(lambda p: smin(body(p), beak(p), .006), (-.08, -.07, -.2), (.08, .08, .24), .0075, col, (0, .75, 0), .7)]
    for i in range(7): t = (i - 3) / 3; g.append(_tail(t))
    for s in (-1, 1): g.append(tube([A(s * .02, -.045, -.02), A(s * .022, -.075, -.06), A(s * .024, -.07, -.10)], [.007, .006, .008], 5, hexc('eab83a')))
    return join(g)
def _tail(t):
    a = A(t * .014, .004 - abs(t) * .003, -.13); d = A(np.sin(t * .42), .02, -np.cos(t * .42)); L = .20 - .015 * abs(t); w = .021; g = []
    for s in (1, -1): g.append(sheet(lambda u, v, s=s: a + d * (v * L)[:, None] + A(np.cos(t * .42), 0, np.sin(t * .42)) * ((u - .5) * 2 * w * (.45 + .6 * v ** .5 * (1 - .4 * np.maximum(v - .8, 0) * 5)))[:, None] + A(0, 1, 0) * (s * .0012), 4, 8, lambda u, v, p: np.where((np.sin(v * 25) > .2)[:, None], BARS * 1.2, BROWN * 1.25 if s > 0 else BUFF * .9) * np.where(v > .95, 1.6, 1)[:, None], (0, .8, 0), flip=s < 0))
    return join(g)
def wing(s):
    """half a metre, five fingers at the end; turns at the origin"""
    g = []; P = [(.0, .055, -.075), (.12, .075, -.12), (.24, .070, -.15), (.33, .035, -.165)]
    lead = lambda x: np.interp(x, [0, .12, .24, .33, .40], [.055, .085, .075, .030, -.02]); back = lambda x: np.interp(x, [0, .12, .24, .33, .40], [-.085, -.125, -.135, -.125, -.10])
    for k in (1, -1):
        def f(u, v, k=k): x = u * .36; z = lead(x) + (back(x) - lead(x)) * v; return np.stack([s * x, .010 * k * np.sin(np.pi * np.clip(v, 0, 1)) ** .5 * (1 - u * .7) + .028 * np.sin(np.clip(u, 0, 1) * 2.2), z], 1)
        def c(u, v, p, k=k): b = np.sin(v * 21 + np.sin(u * 60) * .3) > .3; top = np.where((v < .30)[:, None], BROWN * 1.15, np.where((v < .55)[:, None], BROWN * .85, np.where(b[:, None], BARS * 1.15, BROWN * 1.05))); under = np.where(b[:, None], BARS * 1.6, BUFF); return (top if k > 0 else under) * (.78 + .34 * np.abs(np.sin(u * 44)))[:, None]
        g.append(sheet(f, 16, 9, c, (0, .8, 0), flip=(k * s) < 0))
    for i in range(7):                                                                # the long feathers at the tip
        a = 1.30 - i * .27; o = A(.315 - i * .012, .026, .022 - i * .024); L = .25 - .014 * abs(i - 2); d = A(np.sin(a), .02, np.cos(a) - .25); d /= np.linalg.norm(d); x = np.cross(d, A(0, 1, 0)); x /= np.linalg.norm(x); w = .026
        for k in (1, -1): q = sheet(lambda u, v, k=k: (o + d * (v * L)[:, None] + x * ((u - .5) * 2 * w * (1 - .55 * v ** 3) * (.6 + .4 * np.minimum(v * 4, 1)))[:, None] + A(0, 1, 0) * (k * .001 - i * .0006)) * A(s, 1, 1), 3, 8, lambda u, v, p: np.where((np.sin(v * 24) > .35)[:, None], BARS, BROWN if k > 0 else BUFF * .9) * np.where(v > .85, .55, 1)[:, None], (0, .8, 0), flip=(k * s) < 0); g.append(q)
    return join(g)


def wire():
    """two pegs, a cord at shin height and rags on it, so that you see it yourself. 3.8 m wide along x, foot at the origin"""
    H = 1.9; rg = np.random.default_rng(5); sag = lambda x: .40 - .045 * (1 - (x / H) ** 2); g = [tube([A(x, sag(x), .006 * np.sin(x * 9)) for x in np.linspace(-H, H, 27)], [.013] * 27, 5, hexc('efe0b0'), (0, .9, 0))]
    for s in (-1, 1):
        g.append(tube([A(s * (H + .13), -.16, 0), A(s * (H + .04), .18, 0), A(s * (H - .02), .50, 0)], [.024, .036, .034], 7, ASH * .9, (0, .85, 0))); g.append(xf(sculpt(lambda p: ell(p, (.046, .022, .046)), (-.05, -.03, -.05), (.05, .03, .05), .011, ASH * 1.25, (0, .85, 0), .6), (s * (H - .02), .505, 0)))
        g.append(tube([A(s * (H - .005) + .034 * np.sin(t), .395 + .008 * (t / 6.28 - 1), .034 * np.cos(t)) for t in np.linspace(0, 12.56, 17)], [.0085] * 17, 4, hexc('d8c48f')))
    for i in range(11):
        x = -H + .30 + i * .32 + rg.uniform(-.04, .04); y = sag(x); c = (PLUM, CREAMF, EMER, BRASS)[i % 4]; w = rg.uniform(.038, .052); L = rg.uniform(.20, .28); q = rg.uniform(-.5, .5)
        for k in (1, -1): g.append(sheet(lambda u, v, k=k: np.stack([x + (u - .5) * 2 * w * (1 + .3 * v) + .02 * np.sin(v * 3 + q) * v, y + .008 - v * L * (1 - .18 * (np.abs(u - .5) < .2)), .012 * np.sin(v * 5 + q) + k * .0014 + .010 * k * (v < .1)], 1), 5, 5, lambda u, v, p: c * (.8 + .35 * fbm(p * 30, 2))[:, None], flip=k > 0))
        g.append(sculpt(lambda p: ell(p, (.018, .016, .016)), (-.02, -.02, -.02), (.02, .02, .02), .0085, c * .85, (0, .9, 0), .6)); g[-1] = xf(g[-1], (x, y, 0))
    return join(g)


def limepot():
    """a clay pot with a rag tied over it, dusted white. Its middle is at the origin"""
    r = lambda p: np.hypot(p[:, 0], p[:, 2]); white = lambda p: (fbm(p * 22, 3) + .9 * np.clip(p[:, 1] * 6, -.3, .5) > .62)[:, None]
    g = [sculpt(lambda p: smin(ell(p, (.095, .085, .095)), np.maximum(r(p) - .052, np.abs(p[:, 1] - .075) - .022), .025), (-.11, -.1, -.11), (.11, .11, .11), .0095, lambda p, n: np.where(white(p), hexc('f4efe4'), CLAY * (.75 + .4 * fbm(p * 14, 3))[:, None]), (0, .75, 0), .6)]; g[0] = lighten(g[0], .3)
    g.append(sculpt(lambda p: np.minimum(np.maximum(ell(p - A(0, .092, 0), (.064, .026, .064)), -p[:, 1] + .08), np.maximum(np.abs(p[:, 1] - .072 + .16 * (r(p) - .055)) - .005, r(p) - .078 - .008 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9))), (-.1, .04, -.1), (.1, .13, .1), .0075, lambda p, n: hexc('f2ead6') * (.8 + .3 * fbm(p * 20, 2))[:, None], (0, .95, 0), .6)); g.append(sculpt(lambda p: np.hypot(r(p) - .058, p[:, 1] - .080) - .008, (-.07, .07, -.07), (.07, .09, .07), .006, LEATHER, (0, .8, 0), .5))
    return join(g)


def tricks(): return dict(arrow=arrow(), thick=thick(), jav=jav(), strawman=strawman(), hawk=hawk(), hawk_l=wing(1), hawk_r=wing(-1), wire=wire(), limepot=limepot())
