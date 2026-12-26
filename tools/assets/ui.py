"""The carved parts of the interface: ability signs, animals, crown, pennons, logo, orbs, pins. Drawn with facet.py like cut and painted toys, saved to assets/ui/.

python ui.py [piece …]      no piece = everything
Frames, buttons, pointers and lines are not here: they are vectors in src/ui/cut.ts.
"""
import sys
from facet import *
CLS = dict(warden=dict(deep='#0b2352', mid='#1c4fae', lit='#2f8bff', glow='#8fd0ff', gem='#2f8bff', cloth='#2458c8'), cantor=dict(deep='#07343c', mid='#0f7f80', lit='#1fd0be', glow='#a6fff0', gem='#1fd6c0', cloth='#0f8a84'), reaver=dict(deep='#431018', mid='#a3261c', lit='#ff5a34', glow='#ffc09a', gem='#ff4a2c', cloth='#b52a20'), harrier=dict(deep='#25103a', mid='#5f2f8c', lit='#a65cf0', glow='#e6c8ff', gem='#a65cf0', cloth='#7a3fa8'))
NAVY, NIGHT, SKY, RUBY = '#123455', '#0a1c33', '#2fb8f4', '#e8232a'
rgb = lambda c: hx(c) if isinstance(c, str) else c


def pool(T, m, mid, deep, x, y, r, lift=1.):
    """a painted field: lighter in the middle"""
    X, Y = T.grid(); t = ss(1, 0, np.hypot(X - x, Y - y) / r)[..., None]; T.put(((rgb(deep) + (rgb(mid) - rgb(deep)) * t) * lift).astype(np.float32), m)
def lattice(T, m, x, y, r, col, a=.22, w=1.1):
    """a quiet pattern behind pictures: a barley lozenge inside a lozenge"""
    d = lambda k: diamond(x, y, r * k); T.lines([d(1.), d(.72)], w, col, a, True, m); T.lines([d(.36)], w, col, a, True, m); T.lines([[(x - r * 1.5, y), (x - r, y)], [(x + r, y), (x + r * 1.5, y)], [(x, y - r * 1.5), (x, y - r)], [(x, y + r), (x, y + r * 1.5)]], w, col, a, False, m)
def grain(T, x, y, a, z=1., up=0, mat='straw'): t = T.T; T.star([T_pt(t, x, y, u, v, a, z) for u, v in ((0, -15), (8, -4), (6.4, 8), (0, 13), (-6.4, 8), (-8, -4))], mat, 5.4 * z, z=up, tip=T_pt(t, x, y, 0, -2, a, z)); return T
def T_pt(t, x, y, u, v, a, z): c, n = math.cos(math.radians(a)) * z, math.sin(math.radians(a)) * z; return (x + u * c - v * n, y + u * n + v * c)
def ear(T, x, y, a, n=4, z=1., bend=0, awns=True, mat='straw'):
    """a fat ear of barley growing from x y towards a (0 = right, -90 = up)"""
    p = np.array([x, y], float); q = a; P = [(tuple(p), q)]
    for i in range(n): c, s = math.cos(math.radians(q)), math.sin(math.radians(q)); p = p + np.array([c, s]) * 17 * z; q += bend / n; P.append((tuple(p), q))
    T.blade([k[0] for k in P], 1.9 * z, 2 * z, 'gold')
    if awns:
        for (px, py), q in P[1:]:
            for sd in (-1, 1): b = math.radians(q + sd * 17); T.blade([(px, py), (px + math.cos(b) * 25 * z, py + math.sin(b) * 25 * z)], [1.5 * z, .2], [1.6 * z, 0], 'gold')
    for i, ((px, py), q) in enumerate(P[:-1]):
        k = z * (1 - .07 * abs(i - 1))
        for sd in (-1, 1): b = math.radians(q); grain(T, px - math.sin(b) * sd * 7.4 * k + math.cos(b) * 8 * k, py + math.cos(b) * sd * 7.4 * k + math.sin(b) * 8 * k, q + 90 + sd * 24, k * .86, 3 + i * .2, mat)
    (px, py), q = P[-1]; grain(T, px + math.cos(math.radians(q)) * 8 * z, py + math.sin(math.radians(q)) * 8 * z, q + 90, z * .9, 5, mat); return T
def stud(T, x, y, r, col, mat='gold', n=8, z=0): T.ring(x, y, n, [(r, 0), (r * .86, r * .30), (r * .70, r * .30), (r * .60, 0)], mat, a=math.pi / n, z=z); return T.gem(ngon(x, y, r * .66, n, math.pi / n), col, r * .34, .55, z=z)
def lozenge(T, x, y, r, col, mat='gold', z=0, b=None): T.cast([diamond(x, y, r, b), diamond(x, y, r * .56, (b or r) * .56)], [(0, 0), (r * .13, r * .24), (r * .2, r * .24), (r * .33, .3)], mat, z=z); return T.gem(diamond(x, y, r * .62, (b or r) * .62), col, r * .36, .5, z=z)


# ---------------------------------------------------------------- the crown and its two supporters
def crown(T, x, y, z=1.):
    """broken: one spike snapped, a crack in the band, all five settings empty. x y = middle of the band"""
    T.at(x, y, z); back = [(-54, 0), (-50, -34), (-38, -22), (-26, -40), (-13, -22), (0, -38), (13, -22), (26, -40), (38, -22), (50, -34), (54, 0)]; T.cast(back, [(0, 0), (3, 2)], 'brass'); T.lay(shadow=(0, 3, 4, .5), bright=-.16)
    P = [(-62, 16), (-70, -40), (-53, -22), (-45, -50), (-33, -20), (-17, -70), (-5, -20), (2, -30), (6, -25), (11, -36), (19, -18), (32, -60), (43, -20), (56, -48), (57, -22), (71, -38), (62, 16)]
    for i in range(1, len(P) - 2, 1): pass
    lo = lambda u: 16 + 9 * (1 - (u / 62) ** 2); base = [(u, lo(u)) for u in np.linspace(62, -62, 9)]; T.relief(P[:-1] + base, [(-56, -10, 5), (-45, -22, 7), (-34, -4, 9), (-17, -34, 9), (-17, -8, 12), (4, -8, 12), (20, -4, 12), (32, -30, 9), (34, -8, 10), (55, -24, 6), (52, -4, 7)], 'gold', jit=.05); T.lay(shadow=(0, 3, 3, .6))
    band = lambda o, a, b, m, h: T.mesh([(u, lo(u) + o + v, k + 9 * math.sqrt(max(0, 1 - (u / 68) ** 2))) for v, k in ((a, 0), (a + 2.5, h), (b - 2.5, h), (b, 0)) for u in np.linspace(-66, 66, 12)], [(j * 12 + i, j * 12 + i + 1, j * 12 + i + 13, j * 12 + i + 12) for j in range(3) for i in range(11)], m, .04, z=2)
    band(0, -7, 9, 'gold', 3.4); T.lay(shadow=(0, 2, 2, .5), inside=True)
    for u, r in ((-48, 6), (-25, 7.4), (0, 9.6), (25, 7.4), (48, 6)):
        v = lo(u) + .6; q = 1 - .3 * (abs(u) / 66) ** 2; T.ring(u, v, 8, [(r, 8), (r * .84, 12), (r * .66, 12), (r * .5, 3)], 'gold', a=math.pi / 8, z=1); T.mesh([(a, b, 9) for a, b in ngon(u, v, r * .56, 8, math.pi / 8)], [tuple(range(8))], 'navy', 0, z=1)
    T.lay(shadow=(0, 1.5, 2, .6), inside=True); f = [T._t([p])[0] for p in ((11, 9), (15, 17), (11.5, 23), (17, 34))]; T.lines([f], 1.5 * z, '#2a0d08', .9); T.lines([[(a + 1.3, b + .4) for a, b in f]], .8 * z, '#ffe9a0', .6); T.at(); return T


# ---------------------------------------------------------------- pictures on the tiles, drawn in 100 by 100
def blade_(T, x=50, y0=0, y1=62, w=7.4, z=0): T.mesh([(x, y0, 0), (x - w, y0 + 11, 0), (x, y0 + 13, 5), (x + w, y0 + 11, 0), (x - w * .92, y1, 0), (x, y1, 5), (x + w * .92, y1, 0)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3)], 'steel', z=z)
def sword(T, z=0): blade_(T, z=z); T.blade([(50, 66), (50, 86)], 3.8, 4, 'leather', z=z); T.cast(poly('M28 59 L40 62 L60 62 L72 59 L75 66 L60 71 L40 71 L25 66 Z'), [(0, 0), (3, 4)], z=z + 2); T.gem(ngon(50, 91, 7, 6), 'gold', 4, .4, z=z + 1)
SH = 'M50 4 L66 12 L88 12 L87 44 L76 70 L50 94 L24 70 L13 44 L12 12 L34 12 Z'
def shield(T, col, z=0):
    p = poly(SH); T.cast(p, [(0, 0), (3, 4.5), (7, 4.5), (9.5, 2)], z=z); q = [(50 + (u - 50) * .80, 50 + (v - 50) * .80) for u, v in p]; T.mesh([(u, v, 2.4) for u, v in q] + [(50, 44, 13)], [(i, (i + 1) % len(q), len(q)) for i in range(len(q))], col, .05, z=z); T.gem(diamond(50, 44, 11, 14), 'gold', 5, .45, z=z + 9)
def swoosh(T, col, a0=200, a1=330, x=50, y=54, r=48, w=11, z=0):
    n = 9; t = np.radians(np.linspace(a0, a1, n)); k = np.sin(np.linspace(.08, 1, n) * math.pi) ** .7 * w; T.mesh([(x + r * math.cos(q), y + r * math.sin(q), 0) for q in t] + [(x + (r - k[i]) * math.cos(q), y + (r - k[i]) * math.sin(q), 1.2) for i, q in enumerate(t)], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], col, .06, z=z)
AXH = 'M54 12 L70 6 L90 12 L98 28 L88 34 L84 46 L88 58 L70 50 L54 42 Z'
def axe(T, z=0): T.blade([(50, 2), (50, 98)], 4, 4.4, 'wood', z=z); T.cast(poly(AXH), [(0, 0), (10, 5.5)], 'steel', z=z + 1.4); T.cast(cutbox(43, 12, 59, 42, 3), [(0, 0), (3, 4)], z=z + 3.4); T.cast(cutbox(44, 86, 56, 98, 3), [(0, 0), (3, 3)], z=z + 2)
def bell(T, z=0, mouth=RUBY): T.ring(50, 8, 8, [(9, 0), (7, 3), (5, 3), (3, 0)], z=z); T.mesh([(u, v, h) for v, w, k in ((14, 9, 4), (24, 20, 8), (46, 25, 11), (68, 30, 13), (80, 42, 15)) for u, h in ((50 - w, 0), (50 - w * .36, k), (50 + w * .4, k), (50 + w, 0))], [(j * 4 + i, j * 4 + i + 1, j * 4 + i + 5, j * 4 + i + 4) for j in range(4) for i in range(3)], 'gold', .04, z=z); T.cast(cutbox(6, 76, 94, 88, 4), [(0, 0), (4, 4)], z=z + 8); T.star(ngon(50, 92, 8, 7), 'brass', 5, z=z + 4)
def note(T, col, z=0): T.cast(poly('M26 46 L74 38 L74 66 L26 74 Z'), [(0, 0), (4, 5), (6, 5), (9, 2)], z=z); T.gem([(33, 52), (67, 46.5), (67, 60), (33, 65.5)], col, 5, .55, z=z + 1)
def burst(T, col, n=8, r0=17, r1=50, z=0, a=0, thin=.42): [T.blade([(50 + r0 * .4 * math.cos(q), 50 + r0 * .4 * math.sin(q)), (50 + r0 * math.cos(q), 50 + r0 * math.sin(q)), (50 + (r1 if i % 2 == 0 else r1 * .72) * math.cos(q), 50 + (r1 if i % 2 == 0 else r1 * .72) * math.sin(q))], [r0 * thin, r0 * thin, .3], [4, 4, 0], col, z=z) for i in range(n) for q in [a + i / n * 2 * math.pi]]
def put(T, px, py, z, f, *q, a=0, flip=False, up=0, **k):
    """draw f at another place inside the current picture"""
    t = T.T; X, Y = T._t([(px, py)])[0]; T.T = (X, Y, t[2] * z, t[3] + a, t[4] ^ flip, 50, 50, t[7] + up * t[2]); f(T, *q, **k); T.T = t
def tl(T, paths, w, col, a=1.): T.lines([T._t(q) for q in paths], w * T.T[2], col, a)
def speed(T, col, R): [T.cast([(x, y - 3), (x2 - 6, y - 4), (x2, y), (x2 - 6, y + 4), (x, y + 3), (x - 3, y)], [(0, 0), (2.4, 2)], col) for x, y, x2 in R]
C = CLS
def w_light(T): swoosh(T, '#8fd0ff', 176, 318, 52, 58, 56, 15); T.lay(); put(T, 48, 54, .92, sword, a=48, up=2)
def w_heavy(T): put(T, 50, 48, 1.08, sword, a=180); T.lay(); put(T, 50, 52, .74, shield, '#2f6be8', up=6)
def w_q(T): speed(T, '#8fd0ff', ((2, 28, 36), (-3, 50, 30), (4, 72, 38))); T.lay(); put(T, 60, 50, .86, shield, '#2f6be8', up=3)
def w_e(T):
    T.blade([(22, 2), (22, 98)], 3.6, 4, 'wood'); T.star(ngon(22, 3, 7, 6), 'gold', 5, z=3); V = [(25, 12, 0), (40, 8, 5), (58, 14, 0), (76, 9, 5), (94, 14, 1), (25, 58, 0), (40, 54, 5), (58, 60, 0), (72, 54, 5), (80, 37, 2), (94, 62, 1)]; T.mesh(V, [(0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 4, 9), (3, 9, 8), (9, 10, 8)], '#2f6be8', .03, z=1.5); T.lay(); T.gem(diamond(50, 34, 12, 16), 'gold', 5, .4, z=8); T.cast(cutbox(12, 88, 34, 99, 3), [(0, 0), (3, 4)], z=4)
def w_r(T): burst(T, '#8fd0ff', 12, 20, 60, a=.26); T.lay(); [T.cast(p, [(0, 0), (4, 5)], 'pewter') for p in ([(6, 84), (26, 72), (44, 84), (36, 98), (8, 98)], [(56, 84), (76, 74), (96, 86), (90, 98), (62, 98)])]; T.lay(); put(T, 50, 40, .96, sword, a=180, up=6)
def c_light(T): T.blade([(12, 96), (62, 40)], 4, 4.4, 'wood'); T.ring(70, 30, 10, [(27, 0), (24, 5), (19, 5), (16, 0)], z=3); T.lay(); T.gem(ngon(70, 30, 14, 6, .5), '#1fd6c0', 8, .4, z=6); speed(T, '#a6fff0', ((4, 22, 34), (-2, 42, 30)))
def c_heavy(T): T.ring(50, 50, 14, [(50, 0), (47, 4), (42, 4), (39, 0)]); T.lay(); [put(T, x, y, .62, note, c, a=a) for x, y, c, a in ((50, 26, '#ffd23a', -4), (28, 62, '#1fd6c0', -10), (72, 62, '#5fe06a', 8))]
def c_q(T): burst(T, 'gold', 12, 24, 54, a=.0); T.lay(); T.ring(50, 50, 12, [(28, 0), (25, 5), (21, 5), (18, 0)], z=4); T.gem(ngon(50, 50, 20, 8, .39), '#fff0a0', 8, .5, z=5)
def c_e(T):
    for s in (0, 180): T.at(*T.T[:2], T.T[2], T.T[3] + s, False, 50, 50); t = np.radians(np.linspace(196, 318, 7)); T.blade([(50 + 40 * math.cos(q), 50 + 40 * math.sin(q)) for q in t], [3, 5, 6, 6.4, 6.4, 6, 6], 5, 'gold'); T.star([(94, 14), (92, 44), (66, 34)], 'gold', 5, z=2)
    T.lay(); T.at(*T.T[:2], T.T[2], 0, False, 50, 50); put(T, 50, 48, .8, note, '#1fd6c0', up=3)
def c_r(T): put(T, 24, 60, .62, bell, a=8); put(T, 76, 60, .62, bell, a=-8); T.lay(); put(T, 50, 48, .92, bell, up=8)
def r_light(T): swoosh(T, '#ffb08a', 176, 318, 52, 58, 56, 15); T.lay(); put(T, 48, 54, .92, axe, a=40, up=2)
def r_heavy(T): put(T, 50, 52, .98, axe, a=38); T.lay(); put(T, 50, 52, .98, axe, a=-38, flip=True, up=8)
def r_q(T): [put(T, 50, 50, 1., swoosh, '#ffb08a', a0=200, a1=292, x=50, y=50, r=50, w=20, a=a) for a in (0, 120, 240)]; T.lay(); [put(T, 50 + 25 * math.cos(q), 50 + 25 * math.sin(q), .56, axe, a=math.degrees(q) + 90) for q in (-1.57, .52, 2.62)]; T.lay(); T.gem(ngon(50, 50, 11, 6), '#ff4a2c', 7, .4, z=14)
def r_e(T):
    T.relief(poly('M50 0 L62 22 L74 28 L72 40 L86 52 L84 76 L70 93 L50 99 L30 93 L16 76 L16 54 L28 44 L28 28 L38 34 Z'), [(50, 30, 8), (50, 56, 15), (34, 62, 9), (68, 62, 10), (50, 82, 12)], '#ff5a28', jit=.07); T.lay(); T.relief(poly('M50 36 L58 52 L68 64 L64 82 L50 92 L36 82 L32 66 L42 56 Z'), [(50, 62, 6), (50, 78, 8)], '#ffc63a', jit=.07, z=16)
def r_r(T): swoosh(T, '#ffb08a', 200, 300, 46, 60, 62, 14); T.lay(); [T.cast(p, [(0, 0), (4, 5)], 'pewter') for p in ([(2, 86), (24, 76), (42, 86), (34, 99), (4, 99)], [(54, 88), (76, 78), (98, 88), (92, 99), (58, 99)])]; T.lay(); put(T, 48, 48, 1.02, axe, a=128, up=6)
def dash(T): speed(T, '#e8f2ff', ((2, 26, 30), (-4, 48, 28), (2, 70, 32))); T.relief([(38, 8), (68, 8), (66, 48), (80, 60), (96, 68), (97, 84), (36, 84), (36, 66), (40, 40)], [(54, 24, 9), (52, 52, 11), (56, 72, 10), (80, 74, 7)], 'leather', z=3); T.cast(cutbox(33, 82, 99, 93, 3), [(0, 0), (3, 3)], 'iron', z=4); T.cast(cutbox(33, 4, 73, 20, 4), [(0, 0), (4, 5)], z=6); T.blade([(37, 58), (68, 48)], 4, 4, z=11)
def flask(T): T.relief([(40, 26), (60, 26), (62, 38), (80, 50), (87, 68), (78, 88), (62, 98), (38, 98), (22, 88), (13, 68), (20, 50), (38, 38)], [(50, 46, 9), (36, 62, 13), (62, 62, 14), (50, 82, 11), (74, 76, 6), (27, 76, 6)], 'gem:#e8232a', jit=.05); T.cast(poly('M40 24 L60 24 L62 40 L38 40 Z'), [(0, 0), (4, 4)], '#c8e4ea', z=5); T.cast(cutbox(33, 32, 67, 42, 4), [(0, 0), (4, 4)], z=8); T.cast(poly('M39 4 L61 4 L58 25 L42 25 Z'), [(0, 0), (5, 5)], 'wood', z=5)

# ---- the other twelve kinds of weapon, each standing upright in 100 by 100
def mace_(T, z=0):
    T.blade([(50, 40), (50, 98)], 4, 4.4, 'wood', z=z); T.cast(cutbox(43, 40, 57, 50, 3), [(0, 0), (3, 4)], z=z + 3)
    for u, m in ((-22, 'pewter'), (22, 'pewter'), (-11, 'steel'), (11, 'steel')): T.mesh([(50 + u * .2, 2, 3), (50 + u, 12, 2), (50 + u * 1.15, 26, 2), (50 + u * .3, 42, 3), (50 + u * .1, 22, 11)], [(0, 1, 4), (1, 2, 4), (2, 3, 4)], m, .05, z=z + 2 + (3 if abs(u) < 15 else 0))
    T.blade([(50, 0), (50, 20), (50, 42)], [2, 4.4, 3], [4, 9, 4], 'gold', z=z + 9); T.star(ngon(50, 2, 6, 6), 'gold', 5, z=z + 8); T.star(ngon(50, 96, 6, 6), 'gold', 4, z=z + 1)
def star_(T, z=0):
    T.blade([(74, 98), (52, 50)], 4, 4.4, 'wood', z=z); T.cast(ngon(51, 48, 6, 6), [(0, 0), (3, 4)], z=z + 2)
    for u, v in ((48, 40), (42, 33)): T.ring(u, v, 8, [(6, 0), (4.6, 3), (2.6, 3), (1.6, 0)], 'pewter', z=z + 3)
    for i in range(10): q = i / 10 * 6.283 + .2; T.blade([(30 + 14 * math.cos(q), 20 + 14 * math.sin(q)), (30 + 30 * math.cos(q), 20 + 30 * math.sin(q))], [4.6, .3], [4, .4], 'steel', z=z + 3)
    T.ball(30, 20, 18, 'pewter', 1, z=z + 4, jit=.06, flat=.7); [T.star(ngon(30 + u, 20 + v, 4.6, 5), 'steel', 7, z=z + 13) for u, v in ((-5, -7), (8, -2), (-3, 7))]
def ham_(T, z=0): T.blade([(50, 8), (50, 98)], 4, 4.4, 'wood', z=z); T.mesh([(24, 6, 2), (76, 6, 2), (80, 12, 8), (20, 12, 8), (80, 30, 8), (20, 30, 8), (76, 38, 1), (24, 38, 1)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7)], 'steel', .03, z=z + 3); [T.cast(cutbox(50 + sd * 22 - 6, 4, 50 + sd * 22 + 6, 40, 3), [(0, 0), (3, 4)], 'pewter', z=z + 9) for sd in (-1, 1)]; T.cast(cutbox(43, 2, 57, 44, 3), [(0, 0), (3, 4)], z=z + 9); T.cast(cutbox(44, 86, 56, 99, 3), [(0, 0), (3, 3)], z=z + 2)
def great_(T, z=0): blade_(T, y0=-14, y1=62, w=10, z=z); T.blade([(50, 66), (50, 104)], 4, 4.4, 'leather', z=z); T.cast(poly('M16 52 L36 60 L64 60 L84 52 L86 60 L64 72 L36 72 L14 60 Z'), [(0, 0), (3, 5)], z=z + 2); T.gem(diamond(50, 66, 6, 8), '#2f8bff', 4, .4, z=z + 6); T.star(ngon(50, 106, 8, 6), 'gold', 5, z=z + 1)
def pole_(T, z=0):
    T.blade([(50, 6), (50, 94)], 4.6, 5, 'wood', z=z)
    for sd in (0, 1): f = lambda v: 100 - v if sd else v; T.cast([(41, f(-6)), (59, f(-6)), (62, f(8)), (56, f(26)), (44, f(26)), (38, f(8))], [(0, 0), (4, 5)], 'steel', z=z + 1); T.cast(cutbox(43, min(f(26), f(34)), 57, max(f(26), f(34)), 2), [(0, 0), (2.4, 3)], z=z + 3)
    T.cast(cutbox(43.6, 38, 56.4, 62, 2), [(0, 0), (3, 3)], '#0f8a84', z=z + 3)
def wand_(T, z=0): T.blade([(50, 24), (50, 98)], [3.2, 4.6], [3.4, 5], 'wood', z=z); T.blade([(44, 34), (36, 20), (46, 4)], [2, 4.4, .4], 4, 'gold', z=z + 1); T.blade([(56, 34), (64, 20), (54, 4)], [2, 4.4, .4], 4, 'gold', z=z + 1); T.gem(ngon(50, 18, 10, 6), '#1fd6c0', 7, .45, z=z + 2); T.cast(cutbox(43, 58, 57, 66, 2), [(0, 0), (2.6, 3)], z=z + 3)
def tome_(T, z=0):
    T.cast([(2, 18), (50, 26), (98, 18), (98, 88), (50, 96), (2, 88)], [(0, 0), (3, 3)], '#0f8a84', z=z)
    for sd in (-1, 1): V = [(50, 24, 1), (50 + sd * 14, 14, 8), (50 + sd * 32, 12, 6), (50 + sd * 43, 16, 2), (50, 90, 1), (50 + sd * 14, 80, 8), (50 + sd * 32, 78, 6), (50 + sd * 43, 82, 2)]; T.mesh(V, [(i, i + 1, i + 5, i + 4) for i in range(3)], 'bone', .02, z=z + 3)
    T.lay(); tl(T, [[(50 + sd * a, y + (0 if a > 12 else 3)) for a in (10, 20, 38)] for sd in (-1, 1) for y in (28, 38, 48, 58, 68)], 1.8, '#7a5a48', .8); [T.gem(ngon(u, v, 4, 5), '#0f7f80', 2, .4, z=z + 10) for u, v in ((30, 34), (20, 52), (70, 44), (80, 60), (64, 64))]
def xbow_(T, z=0, col='wood'):
    T.blade([(50, 14), (50, 100)], [5, 7], [6, 8], col, z=z); T.blade([(2, 44), (14, 26), (34, 14), (50, 12), (66, 14), (86, 26), (98, 44)], [1.6, 4, 5.4, 6, 5.4, 4, 1.6], [3, 5, 6, 7, 6, 5, 3], 'steel', z=z + 2); tl(T, [[(3, 43), (50, 60), (97, 43)]], 2.2, '#f3e8d0', .95); T.blade([(50, 62), (50, 4)], 2.4, 3.4, 'bone', z=z + 8); T.star([(44, 8), (50, -8), (56, 8), (50, 12)], 'steel', 4, z=z + 9); T.cast(cutbox(40, 58, 60, 68, 3), [(0, 0), (3, 4)], z=z + 7); T.cast(cutbox(42, 90, 58, 102, 3), [(0, 0), (3, 4)], z=z + 7)
def bolt_(T, z=0, col='bone'): T.blade([(50, 14), (50, 92)], 2.6, 3, 'wood', z=z); T.star([(42, 16), (50, -8), (58, 16), (50, 22)], 'steel', 6, z=z + 1); [T.cast([(50, 72), (50 + sd * 11, 82), (50 + sd * 11, 102), (50, 92)], [(0, 0), (3, 3)], col, z=z + 1) for sd in (-1, 1)]
def short_(T, z=0): T.mesh([(50, 0, 0), (40, 15, 0), (50, 16, 5), (60, 15, 0), (43, 36, 0), (50, 36, 5), (57, 36, 0), (40, 62, 0), (50, 62, 5), (60, 62, 0)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3), (4, 7, 8, 5), (5, 8, 9, 6)], 'steel', z=z); T.blade([(50, 66), (50, 86)], 4.4, 4.6, 'leather', z=z); T.cast(cutbox(33, 60, 67, 70, 4), [(0, 0), (3, 4)], z=z + 2); T.ball(50, 92, 8, 'gold', 0, z=z + 1)
def knife_(T, z=0): T.mesh([(46, 0, 0), (38, 30, 0), (47, 28, 5), (56, 16, 0), (40, 60, 0), (50, 60, 5), (60, 60, 0), (62, 36, 0)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 7), (2, 7, 3)], 'steel', z=z); T.blade([(50, 64), (50, 88)], 4.4, 4.6, '#b52a20', z=z); T.cast(poly('M34 58 L64 58 L70 64 L60 69 L38 69 L30 64 Z'), [(0, 0), (3, 4)], z=z + 2); T.ring(50, 94, 8, [(8, 0), (6.4, 3.4), (4, 3.4), (2.8, 0)], 'pewter', z=z + 1)
def gaxe_(T, z=0): T.blade([(50, -6), (50, 104)], 4.4, 5, 'wood', z=z); T.cast(poly('M52 14 L74 0 L98 2 Q112 26 98 54 L74 52 L52 40 Z'), [(0, 0), (12, 6.5)], 'steel', z=z + 1.4); T.cast([(48, 18), (28, 12), (22, 26), (28, 40), (48, 36)], [(0, 0), (5, 5)], 'pewter', z=z + 1.4); T.cast(cutbox(42, 10, 60, 44, 3), [(0, 0), (3, 4.4)], z=z + 3.6); T.cast(cutbox(43, 92, 57, 106, 3), [(0, 0), (3, 4)], z=z + 2)
def spear_(T, z=0): T.blade([(50, 34), (50, 110)], 4, 4.4, 'wood', z=z); T.mesh([(50, -14, 0), (36, 16, 0), (50, 14, 7), (64, 16, 0), (44, 36, 0), (50, 36, 6), (56, 36, 0)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3)], 'steel', z=z); T.cast(cutbox(43, 34, 57, 44, 3), [(0, 0), (3, 4)], z=z + 3); [T.blade([(50 + sd * 3, 46), (50 + sd * 12, 58), (50 + sd * 10, 76)], [3, 6, .6], [3, 4, .4], '#d8322a', z=z + 1) for sd in (-1, 1)]

def ground(T, m='pewter'): [T.cast(p, [(0, 0), (4, 5)], m) for p in ([(4, 84), (24, 74), (44, 84), (36, 98), (6, 98)], [(56, 84), (76, 74), (98, 86), (92, 98), (62, 98)])]
def ripple(T, col, x=50, y=80, R=((46, 14), (30, 9)), w=4): [T.blade([(x + r * math.cos(q), y + k * math.sin(q)) for q in np.radians(np.linspace(0, 360, 19))], w, 3, col) for r, k in R]
def arc(T, col, w=15): swoosh(T, col, 176, 318, 52, 58, 56, w); T.lay()
# light and heavy for every kind of weapon. G = the pale colour of the class
def one(f, a=46, z=.92, w=15): return lambda T, G: (arc(T, G, w), put(T, 48, 54, z, f, a=a, up=2))
def pair(f, a=36, z=.9): return lambda T, G: (put(T, 57, 52, z, f, a=a), T.lay(), put(T, 43, 52, z, f, a=-a, flip=True, up=8))
def slam(f, z=.96, y=44, a=180): return lambda T, G: (burst(T, G, 12, 20, 60, a=.26), T.lay(), ground(T), T.lay(), put(T, 50, y, z, f, a=a, up=6))
def thrust(f, a=62, z=.94): return lambda T, G: (speed(T, G, ((0, 30, 34), (-6, 52, 30), (0, 74, 36))), T.lay(), put(T, 54, 52, z, f, a=a, up=3))
def w_star2(T, G): swoosh(T, G, 150, 460, 50, 52, 50, 13); T.lay(); put(T, 54, 50, .86, star_, a=-18, up=3)
def w_ham2(T, G): burst(T, G, 10, 20, 58, a=.3); T.lay(); [put(T, x, 46, .74, ham_, a=180 + a, up=4) for x, a in ((32, 10), (68, -10))]; T.lay(); T.cast([(8, 80), (92, 80), (84, 88), (66, 90), (66, 100), (34, 100), (34, 90), (20, 88)], [(0, 0), (4, 5)], 'iron', z=8)
def c_pole2(T, G): [put(T, 50, 50, 1., swoosh, G, a0=205, a1=330, x=50, y=50, r=52, w=16, a=a) for a in (0, 180)]; T.lay(); put(T, 50, 50, .96, pole_, a=38, up=3)
def c_tome(T, G): put(T, 44, 58, .80, tome_, a=-8); T.lay(); put(T, 60, 46, .92, wand_, a=34, up=9); T.lay(); burstlet(T, 88, 8, G)
def burstlet(T, x, y, c, r=11): [T.blade([(x, y), (x + r * math.cos(q), y + r * math.sin(q))], [3.4, .3], [3, 0], c, z=12) for q in np.radians(np.arange(0, 360, 60) + 15)]
def leaf_(T, x, y, a, z=1.): t = T.T; X, Y = T._t([(x, y)])[0]; T.T = (X, Y, t[2] * z, t[3] + a, t[4], 50, 50, t[7] + 4); T.mesh([(30, 24, 0), (50, 20, 6), (72, 26, 1), (30, 76, 1), (50, 72, 6), (72, 80, 0)], [(0, 1, 4, 3), (1, 2, 5, 4)], 'bone', .03); T.T = t
def c_tome2(T, G): burst(T, G, 10, 18, 56); T.lay(); [leaf_(T, x, y, a, .72) for x, y, a in ((26, 28, -24), (74, 24, 20), (22, 72, 16), (78, 74, -14))]; T.lay(); put(T, 50, 50, .66, wand_, a=0, up=8)
def c_bow2(T, G): burst(T, G, 8, 14, 60, a=.39); T.lay(); [put(T, 50, 50, 1.04, bolt_, a=45)]; T.lay()
def c_bow(T, G): speed(T, G, ((-4, 34, 26), (-4, 66, 26))); T.lay(); put(T, 52, 52, .90, xbow_, a=48, up=3)
def x_bow(T, G): arc(T, G); [put(T, x, 54, .68, bolt_, a=a, up=3) for x, a in ((34, -14), (66, 14))]
def r_bows(T, G): put(T, 62, 52, .70, xbow_, a=24); T.lay(); put(T, 36, 52, .70, xbow_, a=-24, up=6)
def r_bows2(T, G): burst(T, G, 12, 16, 58, a=.26); T.lay(); [put(T, 50 + 24 * math.sin(math.radians(a)), 50 - 24 * math.cos(math.radians(a)) + 12, .60, bolt_, a=a, up=3) for a in (-54, -18, 18, 54)]
def r_knife2(T, G): [T.blade([(8 + i * 22, 92), (30 + i * 20, 46), (48 + i * 22, 4)], [.6, 5.4, .4], [1, 3, 0], G) for i in range(3)]; T.lay(); put(T, 50, 52, .92, knife_, a=52, up=4)
def r_split(T, G): burst(T, G, 12, 20, 60, a=.26); T.lay(); [T.cast(p, [(0, 0), (4, 5)], 'pewter') for p in ([(4, 78), (40, 74), (48, 98), (6, 98)], [(60, 74), (96, 78), (94, 98), (54, 98)])]; T.lay(); tl(T, [[(50, 70), (46, 80), (54, 88), (50, 100)]], 4, '#ffcf4a', 1); put(T, 50, 42, .90, gaxe_, a=180, up=6)
def riposte(T, G): put(T, 50, 52, .98, short_, a=-48, up=3); T.lay(); burstlet(T, 38, 34, G, 26); T.lay(); burstlet(T, 38, 34, '#ffffff', 13)
def lance(T, G): speed(T, G, ((-6, 20, 40), (-8, 40, 34), (-8, 62, 34), (-4, 82, 42))); T.lay(); put(T, 56, 50, .98, spear_, a=90, up=3); T.lay(); burstlet(T, 100, 50, '#fff3c8', 14)
def plain(f): return lambda T, G: f(T)
# ---- what flies: bows drawn towards you with the arrow pointing up, arrows, javelins, and the nine of the Harrier
PLUM, FERN = '#9a50dc', '#18a472'
def arrow_(T, z=0, col=PLUM, y0=92, fat=1.):
    T.blade([(50, 2), (50, y0)], 2.7 * fat, 3.4, 'bone', z=z); T.star([(50 - 9 * fat, 8), (50, -16), (50 + 9 * fat, 8), (50, 3)], 'steel', 7, z=z + 1, tip=(50, -2)); T.cast(cutbox(50 - 4.4 * fat, 5, 50 + 4.4 * fat, 11, 1), [(0, 0), (2, 3)], z=z + 3)
    [T.cast([(50, y0 - 26), (50 + sd * 11 * fat, y0 - 16), (50 + sd * 11 * fat, y0 + 4), (50, y0 - 5)], [(0, 0), (3, 3)], col, z=z + 1) for sd in (-1, 1)]
def bow_(T, z=0, wood='bone', wrap=PLUM, curl=0, arrow=PLUM):
    """curl = how far the ends turn back up"""
    L_ = [(-4, 56 - curl), (3 if curl else 1, 46), (14, 31), (32, 20), (50, 17), (68, 20), (86, 31), (97 if curl else 99, 46), (104, 56 - curl)]; tl(T, [[L_[0], (50, 78), L_[-1]]], 2.4, '#fff4dc', .95)
    T.blade(L_, [2, 4.4, 6.2, 7.2, 7, 7.2, 6.2, 4.4, 2], [3, 5, 6, 7, 7, 7, 6, 5, 3], wood, z=z + 2); [T.star(ngon(x, y, 5.4, 5), 'gold', 5, z=z + 5) for x, y in (L_[0], L_[-1])]; [T.cast(move(cutbox(-3, -8, 3, 8, 1.6), x, y, 1, a), [(0, 0), (2, 3)], z=z + 8) for x, y, a in ((25, 23.5, -31), (75, 23.5, 31))]
    T.cast(cutbox(39, 9.6, 61, 24.6, 3), [(0, 0), (3, 4)], wrap, z=z + 8); put(T, 50, 45, .92, arrow_, col=arrow, y0=90, up=z + 13)
def jav_(T, z=0):
    T.blade([(50, 14), (50, 108)], [4, 3], 4.4, 'wood', z=z); T.mesh([(50, -20, 0), (38, 10, 0), (50, 8, 7), (62, 10, 0), (33, 22, 0), (46, 20, 4), (54, 20, 4), (67, 22, 0), (50, 26, 5)], [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 6, 7, 3), (2, 5, 8, 6)], 'steel', z=z + 2); T.cast(cutbox(43, 48, 57, 70, 3), [(0, 0), (3, 4)], PLUM, z=z + 3); [T.cast(cutbox(42, y, 58, y + 5, 1.4), [(0, 0), (2, 3)], z=z + 5) for y in (44, 69)]
    [T.cast([(50, 84), (50 + sd * 11, 92), (50 + sd * 11, 110), (50, 104)], [(0, 0), (3, 3)], 'bone', z=z + 1) for sd in (-1, 1)]
def h_long(T, G): speed(T, G, ((-6, 20, 30), (-10, 44, 26))); T.lay(); put(T, 50, 54, .86, bow_, a=44, up=3)
def h_long2(T, G): burst(T, G, 12, 22, 62, a=.26); T.lay(); T.ring(50, 34, 12, [(27, 0), (24, 5), (20, 5), (17, 0)], 'gold'); T.lay(); put(T, 50, 54, 1.0, arrow_, fat=1.6, up=6)
def h_hunt(T, G): [T.blade([(x, 96), (x + 5, 70), (x + 9, 40)], [.5, 4, .4], [1, 3, 0], G) for x in (2, 20)]; T.lay(); put(T, 52, 54, .84, bow_, a=24, up=3, wood='wood', wrap=FERN, curl=18, arrow=FERN)
def h_hunt2(T, G): burst(T, G, 10, 14, 58, a=.3); T.lay(); [(put(T, 50 + 30 * math.sin(math.radians(a)), 66 - 34 * math.cos(math.radians(a)), .72, arrow_, a=a, up=3 + (a == 0) * 3, col=c), T.lay()) for a, c in ((-46, FERN), (46, FERN), (-23, PLUM), (23, PLUM), (0, FERN))]
def h_jav(T, G): thrust(jav_, 56, .92)(T, G)
def h_jav2(T, G): ripple(T, G, 50, 88, ((50, 15), (32, 9)), 4.6); T.lay(); put(T, 50, 42, .94, jav_, a=180, up=4); T.lay(); [T.cast(p, [(0, 0), (4, 5)], 'pewter', z=10) for p in ([(14, 92), (30, 80), (44, 90), (38, 102), (16, 102)], [(56, 90), (70, 80), (88, 92), (84, 102), (62, 102)])]
def a_weather(T, G): [(put(T, x, y, .62, arrow_, a=196, up=3, col=c), T.lay()) for x, y, c in ((16, 62, PLUM), (84, 60, PLUM), (39, 72, FERN), (63, 76, PLUM))]; [T.ball(x, y, r, '#8f8ab8', 1, z=6, flat=.6, jit=.05) for x, y, r in ((16, 24, 17), (84, 24, 17), (36, 12, 20), (64, 12, 21), (50, 25, 19))]
def a_nail(T, G):
    burst(T, G, 10, 20, 58, a=.3); T.lay(); T.relief([(32, 34), (62, 34), (61, 62), (76, 70), (96, 77), (98, 94), (30, 94), (29, 76), (34, 58)], [(47, 44, 8), (45, 66, 10), (54, 80, 10), (80, 83, 7)], 'leather', z=1, rim=1); T.cast([(28, 92), (99, 92), (98, 100), (28, 100)], [(0, 0), (3, 3)], 'iron', z=2); T.cast(cutbox(29, 30, 65, 41, 3), [(0, 0), (3, 4)], z=5); T.lay()
    T.blade([(86, 6), (52, 74)], 3, 3.6, 'bone', z=12); [T.cast(move([(0, 0), (sd * 12, -10), (sd * 12, -32), (0, -22)], 87, 4, .9, 26.5), [(0, 0), (3, 3)], PLUM, z=13) for sd in (-1, 1)]; T.star(ngon(53, 72, 9, 7), 'gold', 6, z=13)
def a_lime(T, G):
    [T.ball(x, y, r, '#efe9dc', 1, flat=.6, jit=.05) for x, y, r in ((14, 70, 18), (86, 66, 18), (34, 84, 20), (66, 86, 21), (50, 78, 16))]; T.lay(); t = T.T; T.at(*T._t([(52, 42)])[0], t[2] * .92, 18, False, 50, 50, t[7] + 5)
    T.relief([(38, 18), (62, 18), (60, 28), (78, 40), (84, 58), (76, 78), (62, 88), (38, 88), (24, 78), (16, 58), (22, 40), (40, 28)], [(50, 34, 8), (36, 52, 14), (62, 54, 14), (50, 74, 11), (72, 66, 7), (28, 68, 7)], '#c9643a'); T.cast(cutbox(34, 10, 66, 22, 3), [(0, 0), (3, 4)], 'bone', z=4); [T.blade([(18 + i * 11, 52 + (i % 2) * 7), (29 + i * 11, 59 - (i % 2) * 7)], 2.2, 2.4, '#fff4dc', z=15) for i in range(6)]; T.T = t
def a_ground(T, G):
    [(put(T, 50 + 25 * math.sin(math.radians(a)), 50 - 25 * math.cos(math.radians(a)), .60, arrow_, a=a, up=3, col=c, fat=1.15), T.lay()) for a, c in ((12, PLUM), (84, PLUM), (48, FERN))]
    T.cast(poly('M-6 78 L24 50 L24 64 Q50 66 68 48 Q64 92 24 94 L24 108 Z'), [(0, 0), (5, 6)], G, z=2); T.lay()
def a_wire(T, G):
    [T.cast([(x - 6, 22), (x, 12), (x + 6, 22), (x + 5, 98), (x - 5, 98)], [(0, 0), (4, 5)], 'wood') for x in (8, 92)]; T.lay(); T.blade([(8, 36), (26, 40), (40, 42)], 2.4, 3, 'straw', z=6); T.blade([(92, 36), (76, 40), (62, 42)], 2.4, 3, 'straw', z=6); T.ring(51, 64, 16, [(27, 0), (24.5, 4), (22.5, 4), (20, 0)], 'straw', z=5); T.star(ngon(51, 41, 8.4, 6), 'gold', 6, z=8); [T.ring(x, 37, 8, [(9, 0), (8, 3), (7, 3), (6, 0)], 'straw', z=6, ry=.6) for x in (8, 92)]
    T.lay(); [T.blade([(x, 102), (x + b * .4, 88), (x + b, 76)], [3, 3.4, .4], [2, 3, 0], FERN, z=9) for x, b in ((24, -7), (30, 4), (68, -4), (75, 7), (50, 2))]
def a_strawman(T, G):
    T.blade([(50, 48), (50, 106)], 4, 4.4, 'wood'); [T.blade([(50 + sd * 34, 62), (50 + sd * 56, 56 + k)], [2.6, .8], [3, 1], 'straw') for sd in (-1, 1) for k in (-8, -1, 6, 13)]; T.lay(); T.cast(poly('M50 44 L84 54 L88 70 L70 70 L78 98 L62 92 L50 100 L38 92 L22 98 L30 70 L12 70 L16 54 Z'), [(0, 0), (7, 7)], CLS['harrier']['cloth'], z=3); [T.blade([(50, 58), (x, 90)], [1, 2], [1, 3], '#c08cf0', z=8) for x in (38, 62)]; T.lay()
    T.ball(50, 36, 19, 'straw', 1, z=6, flat=.7); T.lay(); [T.cast(move(cutbox(-5, -1.4, 5, 1.4, .6), x, 36, 1, a), [(0, 0), (1, .5)], 'navy', z=20) for x in (43, 58) for a in (45, -45)]; T.lay(); T.cast(poly('M14 24 Q50 34 86 24 L82 32 Q50 42 18 32 Z'), [(0, 0), (3, 4)], PLUM, z=18); T.cast(poly('M32 26 L36 2 Q50 -8 62 2 L68 26 Q50 31 32 26 Z'), [(0, 0), (6, 7)], PLUM, z=20); T.cast(poly('M32 18 Q50 24 67 18 L68 25 Q50 31 32 25 Z'), [(0, 0), (2, 3)], z=24); T.blade([(64, 20), (82, 6), (90, -12)], [2, 6, .6], [2, 4, 0], FERN, z=25)
def a_yard(T, G): burst(T, '#ffd86a', 14, 22, 64, a=.22); T.lay(); [T.ring(74 - i * 21, 26 + i * 21, 12, [(r, 0), (r - 2.6, 4), (r - 5.4, 4), (r - 8, 0)], G, a=.3) or T.lay() for i, r in enumerate((17, 24, 31))]; put(T, 53, 47, 1.24, arrow_, a=45, fat=1.45, up=8)
def a_hawk(T, G):
    speed(T, G, ()); [T.blade([(x, -8), (x + 3, 14), (x + 2, 34)], [.5, 4, .4], [1, 3, 0], G) for x in (30, 48, 66)]; T.lay()
    for sd in (-1, 1):
        for i, (x, y, w) in enumerate(((50, -4, 8), (44, 8, 8), (36, 18, 7.4), (28, 28, 7), (20, 38, 6))): T.blade([(50 + sd * 6, 56), (50 + sd * (x * .62 + 4), 40 + y * .42), (50 + sd * x, y)], [5, w, .6], [4, 6, .5], '#8c4a26' if i % 2 else '#b9682f', z=6 - i)
        T.blade([(50 + sd * 5, 58), (50 + sd * 22, 46), (50 + sd * 34, 24)], [6, 7, 1], [6, 7, 1], '#e0a05a', z=8)
    [T.blade([(50, 42), (50 + u * .6, 22), (50 + u, 6)], [3, 5.4, .8], [3, 4, .5], '#b9682f' if u else '#8c4a26', z=1) for u in (-12, 12, 0)]
    T.relief([(50, 30), (62, 44), (64, 62), (58, 80), (50, 90), (42, 80), (36, 62), (38, 44)], [(50, 46, 9), (44, 60, 10), (56, 60, 10), (50, 74, 11)], 'bone', z=9, paint=lambda x, y: '#b9682f' if y > 70 else 'bone'); T.star([(44, 84), (50, 78), (56, 84), (50, 102)], 'gold', 6, z=17, tip=(50, 88)); [T.gem(ngon(50 + sd * 6, 76, 3, 6), '#ffc23a', 2, .5, z=20) for sd in (-1, 1)]
    [T.blade([(50 + sd * 9, 70), (50 + sd * 17, 84), (50 + sd * 12, 98)], [3, 3.4, .4], [3, 4, 1], 'gold', z=12) for sd in (-1, 1)]
def a_quiver(T, G):
    burst(T, G, 14, 20, 62, a=.22); T.lay(); [(put(T, 50 + u, 30 - (6 if u else 12) + abs(u) * .32, .56, arrow_, a=180 + u * 1.15, up=1, y0=100, col=c), T.lay()) for u, c in ((-34, PLUM), (34, PLUM), (-18, FERN), (18, FERN), (0, PLUM))]
    T.relief([(28, 42), (72, 42), (68, 98), (50, 104), (32, 98)], [(40, 60, 11), (60, 60, 11), (50, 86, 11)], 'leather', z=4, rim=2); T.cast(poly('M26 38 L74 38 L73 49 L27 49 Z'), [(0, 0), (3, 5)], z=14); T.cast(poly('M31 88 L69 88 L68 97 L32 97 Z'), [(0, 0), (3, 4)], z=14); T.gem(diamond(50, 69, 9, 12), FERN, 6, .5, z=15)

ARM = dict(shield=(plain(w_light), plain(w_heavy)), mace=(one(mace_), slam(mace_)), star=(one(star_, 30, .92), w_star2), hammers=(pair(ham_), w_ham2), great=(one(great_, 46, .84, 19), slam(great_, .84, 40)), staff=(plain(c_light), plain(c_heavy)), pole=(one(pole_, 40, .96), c_pole2), tome=(c_tome, c_tome2), crossbow=(c_bow, c_bow2), short=(one(short_), riposte), knives=(pair(knife_), r_knife2), axes=(plain(r_light), plain(r_heavy)), greataxe=(one(gaxe_, 40, .84, 19), r_split), spear=(thrust(spear_, 58, .88), lance), bows=(r_bows, r_bows2), longbow=(h_long, h_long2), huntbow=(h_hunt, h_hunt2), javelins=(h_jav, h_jav2))

# ---- eighteen more abilities
def hook_(T, z=0): T.ring(50, 8, 10, [(10, 0), (8, 4), (5, 4), (3.4, 0)], 'pewter', z=z); T.blade([(50, 16), (50, 44), (54, 64), (46, 84), (26, 86), (14, 70), (18, 50)], [5, 6.4, 7.4, 8, 7.4, 6, .5], [5, 6, 7, 7, 6, 5, .4], 'steel', z=z + 1)
def chain_(T, P, r=8, m='pewter', z=0):
    for i, (u, v) in enumerate(P):
        if i % 2: T.blade([(u - r * .9, v + r * .9), (u + r * .9, v - r * .9)], 3, 4, m, z=z + 1)
        else: T.ring(u, v, 10, [(r, 0), (r * .8, 4), (r * .5, 4), (r * .3, 0)], m, z=z)
def a_hook(T, G): chain_(T, [(100 - i * 9.4, i * 9.4) for i in range(6)]); T.lay(); put(T, 40, 60, .84, hook_, a=42, up=4)
def a_lowwall(T, G): [T.blade([(x, y), (x + 26, y + 16)], [.6, 4], [1, 3], G) for x, y in ((2, 6), (26, -4), (52, 0), (-4, 34))]; T.lay(); put(T, 58, 58, .84, shield, '#2f6be8', up=3); T.lay(); [T.cast(cutbox(x, y, x + 28, y + 15, 2.4), [(0, 0), (3, 4)], 'pewter', z=16) for x, y in ((2, 86), (33, 86), (64, 86), (18, 70), (49, 70))]
def a_dare(T, G):
    [T.blade([(50 + r * math.cos(q) + 10, 50 + r * math.sin(q)) for q in np.radians(np.linspace(-62, 62, 7))], [1, 4, 5, 5.4, 5, 4, 1], 4, G) for r in (36, 50)]; [T.blade([(50 - r * math.cos(q) - 10, 50 + r * math.sin(q)) for q in np.radians(np.linspace(-62, 62, 7))], [1, 4, 5, 5.4, 5, 4, 1], 4, G) for r in (36, 50)]; T.lay()
    T.relief([(30, 22), (44, 8), (58, 8), (70, 24), (70, 58), (64, 82), (50, 92), (36, 82), (30, 58)], [(50, 22, 13), (40, 40, 11), (60, 40, 11), (50, 62, 13), (42, 76, 8), (58, 76, 8)], 'steel', z=2); T.lay(); T.cast([(34, 40), (47, 45), (47, 51), (34, 47)], [(0, 0), (1, .5)], 'navy', z=16); T.cast([(66, 40), (53, 45), (53, 51), (66, 47)], [(0, 0), (1, .5)], 'navy', z=16); T.cast([(42, 62), (58, 62), (56, 80), (44, 80)], [(0, 0), (1, .5)], 'navy', z=16); T.blade([(50, 2), (50, 28), (50, 56)], [6, 4, 3], [6, 6, 4], 'gold', z=14)
def a_oath(T, G):
    T.mesh([(18, 12, 0), (42, 6, 5), (76, 12, 0), (22, 84, 0), (46, 78, 5), (80, 84, 0)], [(0, 1, 4, 3), (1, 2, 5, 4)], 'bone', .02); [T.ring(x, y, 8, [(r, 0), (r * .7, 6), (0, 6)], 'bone', ry=.42, z=3) for x, y, r in ((47, 9, 34), (51, 86, 34))]; T.lay(); tl(T, [[(30, 28), (66, 26)], [(31, 40), (67, 38)], [(32, 52), (54, 51)]], 3, '#8d6c66', .9); T.cast(ngon(64, 68, 17, 10, .2), [(0, 0), (4, 5), (7, 3)], '#c8202a', z=5); T.star(diamond(64, 68, 8), '#ff6a5a', 4, z=9); T.lay(); T.blade([(92, -4), (74, 26), (46, 56)], [9, 6, .6], [5, 4, 1], G, z=9, side=.3)
def a_gate(T, G): T.cast(poly('M6 26 Q8 -6 50 -8 Q92 -6 94 26 L94 100 L80 100 L80 34 Q78 10 50 10 Q22 10 20 34 L20 100 L6 100 Z'), [(0, 0), (4, 6)], 'pewter'); T.lay(); [T.blade([(x, 12), (x, 78), (x, 98)], [4.6, 4.6, .5], [5, 5, .5], 'iron', z=1) for x in (30, 43.4, 56.8, 70)]; [T.cast(cutbox(20, y, 80, y + 8, 1.6), [(0, 0), (2.4, 3)], 'iron', z=2) for y in (30, 52, 72)]; [T.star(ngon(x, y + 4, 4, 6), 'gold', 3, z=6) for x in (30, 43.4, 56.8, 70) for y in (30, 52, 72)]
def a_last(T, G): burst(T, G, 14, 22, 62, a=.22); T.lay(); [put(T, x, 48, .62, blade_, a=a) for x, a in ((18, -30), (82, 30))]; T.lay(); put(T, 50, 52, .92, shield, '#2f6be8', up=5); T.lay(); tl(T, [[(42, 12), (48, 30), (38, 46), (46, 62), (40, 82)], [(48, 30), (62, 38)], [(46, 62), (64, 70)]], 3, '#0a1428', .95); tl(T, [[(43.6, 12), (49.6, 30), (39.8, 46), (47.6, 62)]], 1.2, '#ffffff', .8)
def a_knell(T, G): ripple(T, G); T.lay(); put(T, 50, 40, .92, bell, up=3)
def a_under(T, G): [T.cast([(20, y), (92, y - s), (104, y + 3), (92, y + 6 + s), (20, y + 6)], [(0, 0), (3, 3)], c) for y, s, c in ((28, 4, '#5fe06a'), (46, 6, '#a6fff0'), (64, 4, '#1fd6c0'))]; T.lay(); T.ring(24, 50, 12, [(32, 0), (27, 6), (19, 6), (14, 0)], z=3); T.lay(); T.gem(ngon(24, 50, 13, 8), '#a6fff0', 7, .5, z=6)
def a_lullaby(T, G): n = 11; o = [(46 + 42 * math.cos(q), 50 + 42 * math.sin(q)) for q in np.radians(np.linspace(-62, -298, n))]; i = [(64 + 34 * math.cos(q), 46 + 36 * math.sin(q)) for q in np.radians(np.linspace(-280, -82, n))]; T.cast(o + i, [(0, 0), (8, 7)], 'straw'); T.lay(); put(T, 72, 50, .56, note, '#7a8cff', a=6, up=4); T.lay(); [burstlet(T, x, y, '#dfe6ff', r) for x, y, r in ((84, 14, 12), (92, 82, 9), (58, 24, 6))]
def a_round(T, G):
    for a in (0, 120, 240): t = np.radians(np.linspace(a - 66, a + 18, 6)); T.blade([(50 + 44 * math.cos(q), 50 + 44 * math.sin(q)) for q in t], [2, 4, 5, 5.4, 5.4, 5], 4.6, 'gold'); q = math.radians(a + 20); T.star([(50 + r * math.cos(q + d), 50 + r * math.sin(q + d)) for r, d in ((56, 0), (44, .34), (32, 0))], 'gold', 5, z=1)
    T.lay(); [put(T, 50 + 25 * math.cos(q), 50 + 25 * math.sin(q), .42, note, c, up=5) for q, c in ((-1.57, '#ffd23a'), (.52, '#1fd6c0'), (2.62, '#5fe06a'))]
def a_requiem(T, G): burst(T, '#fff0a0', 14, 20, 62, a=.22); T.lay(); T.cast([(36, 48), (64, 48), (66, 92), (34, 92)], [(0, 0), (6, 7)], 'bone', z=2); T.mesh([(36, 48, 2), (42, 44, 5), (58, 44, 5), (64, 48, 2), (62, 60, 6), (56, 52, 7), (50, 66, 7), (44, 54, 7), (38, 58, 6)], [(0, 1, 7, 8), (1, 2, 5, 7), (2, 3, 4, 5), (7, 5, 6)], 'straw', .03, z=5); T.cast(poly('M20 90 L80 90 L72 102 L28 102 Z'), [(0, 0), (4, 5)], z=4); T.lay(); T.relief(poly('M50 -10 L62 12 L64 28 L56 42 L44 42 L36 28 L40 12 Z'), [(50, 16, 8), (50, 32, 10)], '#ffb42e', z=6); T.lay(); T.relief(poly('M50 14 L56 28 L50 40 L44 28 Z'), [(50, 30, 4)], '#fff3b0', z=17)
def a_discord(T, G): put(T, 26, 46, .76, note, '#c05aff', a=-24); put(T, 74, 54, .76, note, '#b6e03a', a=22, flip=True); T.lay(); T.cast([(58, -8), (34, 42), (50, 44), (36, 106), (72, 48), (54, 46), (74, -4)], [(0, 0), (5, 6)], 'gold', z=8)
def a_cut(T, G): [T.blade([(x - 26, 96), (x + 4, 46), (x + 22, 2)], [.6, 8, .4], [1, 5, 0], c) for x, c in ((26, G), (50, '#ffffff'), (74, G))]
def a_flense(T, G):
    for s in (0, 180): t = np.radians(np.linspace(196 + s, 326 + s, 8)); T.blade([(50 + 46 * math.cos(q), 50 + 46 * math.sin(q)) for q in t], [1, 4, 6, 7, 7, 6, 5, 4], 4, G); q = math.radians(330 + s); T.star([(50 + r * math.cos(q + d), 50 + r * math.sin(q + d)) for r, d in ((60, 0), (46, .4), (32, 0))], G, 4)
    T.lay(); put(T, 50, 50, .80, knife_, a=52, up=5)
def a_feint(T, G):
    H = 'M50 4 Q78 8 80 42 L92 96 L8 96 L20 42 Q22 8 50 4 Z'; [put(T, x, 50, .84, lambda T: T.cast(poly(H), [(0, 0), (8, 4)], c)) for x, c in ((78, '#6a2a28'), (64, '#8f322c'))]; T.lay(alpha=.8); put(T, 40, 50, .94, lambda T: T.cast(poly(H), [(0, 0), (12, 7)], '#c8382c'), up=5); T.lay(); put(T, 40, 50, .94, lambda T: T.cast(poly('M50 20 Q68 24 67 46 Q64 62 50 66 Q36 62 33 46 Q32 24 50 20 Z'), [(0, 0), (4, -4)], '#2a0a10', z=6), up=5); T.lay(); [T.gem(diamond(x, 44, 6, 4), '#ffd27a', 2, .4, z=14) for x in (32, 48)]
def a_trophy(T, G):
    for sd in (-1, 1): x = lambda u: 50 + sd * u; T.blade([(x(8), 58), (x(26), 44), (x(38), 22), (x(32), -6)], [5, 5.4, 4.6, .4], [5, 6, 5, .4], 'bone'); [T.blade([(x(a), b), (x(c), d)], [3.8, .4], [4, .3], 'bone') for a, b, c, d in ((22, 47, 48, 46), (34, 32, 54, 20), (37, 18, 18, 4))]
    T.lay(); T.relief([(36, 50), (50, 44), (64, 50), (62, 70), (57, 96), (43, 96), (38, 70)], [(50, 58, 9), (50, 80, 10)], 'bone', z=3); [T.star([(50 + sd * 6, 62), (50 + sd * 13, 58), (50 + sd * 12, 68)], 'iron', -2, z=13) for sd in (-1, 1)]; T.lay(); T.gem(diamond(50, 50, 7), '#ff4a2c', 4, .4, z=14)
def a_harvest(T, G): [ear(T, 50 + u * .3, 98, -90 + u, 4, .86, u * .4, False, '#ff5a34') for u in (-34, 0, 34)]; T.lay(); T.blade([(16, 92), (30, 74)], 5, 5, 'wood', z=8); T.blade([(30, 74), (50, 84), (78, 72), (90, 44), (78, 14)], [5, 8, 9.4, 8, .5], [5, 5, 5, 4, .4], 'steel', z=10, side=-.4)
def a_swing(T, G): swoosh(T, G, 120, 440, 50, 50, 54, 17); T.lay(); swoosh(T, '#ffcf4a', 150, 420, 50, 50, 38, 7); T.lay(); put(T, 50, 50, .72, axe, a=62, up=5)
def base(f): return lambda T, G: f(T)
SKILL = dict(rush=base(w_q), hook=a_hook, lowwall=a_lowwall, banner=base(w_e), dare=a_dare, oath=a_oath, judgement=base(w_r), gate=a_gate, last=a_last, bright=base(c_q), knell=a_knell, under=a_under, refrain=base(c_e), lullaby=a_lullaby, round=a_round, choir=base(c_r), requiem=a_requiem, discord=a_discord, pull=base(r_q), cut=a_cut, flense=a_flense, blood=base(r_e), feint=a_feint, trophy=a_trophy, headsman=base(r_r), harvest=a_harvest, swing=a_swing, weather=a_weather, nail=a_nail, lime=a_lime, ground=a_ground, wire=a_wire, strawman=a_strawman, yard=a_yard, hawk=a_hawk, quiver=a_quiver)
# what is on the sheet of a class, in this order. src/ui/art.ts counts the same way
HANDS = dict(warden=['shield', 'mace', 'star', 'hammers', 'great'], cantor=['mace', 'staff', 'pole', 'tome', 'crossbow', 'short'], reaver=['great', 'short', 'knives', 'axes', 'greataxe', 'spear'], harrier=['crossbow', 'bows', 'longbow', 'huntbow', 'javelins']); NINE = {c: list(SKILL)[i * 9:i * 9 + 9] for i, c in enumerate(CLS)}
SHEET = {c: [(a, i) for a in HANDS[c] for i in (0, 1)] + NINE[c] + ['dash', 'flask'] for c in CLS}


def tile(c, n):
    """96 square, only the thing itself. The frame and the light behind it come from src/ui/cut.ts and style.css"""
    T = Toy(96, 96, 2, 3, seed=n * 3 + 1); w = SHEET[c][n]; pale = dict(warden='#8fd0ff', cantor='#a6fff0', reaver='#ffb08a', harrier='#e2c2ff')[c]; T.at(48, 48, .74, 0, False, 50, 50, 5)
    if w in ('dash', 'flask'): globals()[w](T)
    else: (ARM[w[0]][w[1]] if isinstance(w, tuple) else SKILL[w])(T, pale)
    T.lay(shadow=(0, 2.4, 3, .6), bright=.05); return T.image()
def tileset(c):
    """eight in a row, 144 each"""
    L_ = SHEET[c]; R = -(-len(L_) // 8); W = Image.new('RGBA', (144 * 8, 144 * R)); [W.paste(tile(c, n).resize((144, 144), Image.LANCZOS), (144 * (n % 8), 144 * (n // 8))) for n in range(len(L_))]; keep(W, 'tiles_' + c, 76)
def crownlet():
    """the broken crown on the bar"""
    T = Toy(170, 120, 2, 3, seed=8); crown(T, 85, 82, 1.02); T.save('crown', 84)
def stones():
    """one stone for each setting of the crown on the bar, side by side, put there when an officer is down"""
    T = Toy(40 * 5, 40, 2, 4, seed=3)
    for i, c in enumerate(['#3f9dff', '#49b04c', '#e0342f', '#ffb52e', '#a46cf0']): T.gem(ngon(20 + 40 * i, 20, 15, 8, math.pi / 8), c, 9, .5)
    T.lay(shadow=(0, 1, 1.5, .5), bright=.12); T.save('stones', 84)
def shard():
    """the piece out of the Reeve's chest: one point of the crown with its stone, broken roots under it"""
    T = Toy(150, 150, 2, 3, seed=5); T.at(75, 96, 1.05)
    for x, l, k in ((-34, 25, -5), (-20, 34, 3), (-4, 27, -2), (12, 38, 4), (27, 24, 1), (38, 17, 5)): T.blade([(x, 6), (x + k * .4, 6 + l * .5), (x + k * 1.5, 6 + l)], 3.6, 3.4, 'brass')
    T.lay(shadow=(0, 3, 3, .55), bright=-.08); T.relief([(-45, 13), (-48, -10), (-40, -15), (-33, -43), (-20, -20), (-13, -40), (0, -90), (13, -40), (20, -20), (33, -43), (40, -15), (47, -7), (43, 15), (22, 18), (0, 19), (-23, 18)], [(-34, -20, 8), (34, -20, 8), (0, -52, 11), (0, -24, 14), (-14, -8, 11), (14, -8, 11), (-32, 2, 9), (32, 2, 9)], 'gold', jit=.05); T.lay(shadow=(0, 3, 3, .6))
    T.cast([(-47, -9), (-22, -5), (0, -4), (22, -5), (47, -7), (43, 14), (22, 18), (0, 19), (-23, 18), (-45, 13)], [(0, 0), (3, 4), (6, 4)], 'gold', z=6); T.lay(shadow=(0, 2, 2, .5), inside=True); q = [(0, -24), (13, -13), (15, 3), (0, 18), (-15, 3), (-13, -13)]; T.cast([(x * 1.3, y * 1.24 + 1) for x, y in q], [(0, 0), (3, 4), (5, 3)], 'gold', z=10); T.gem(q, '#3f9dff', 9, .5, z=12); T.lay(shadow=(0, 2, 2.4, .6), bright=.06); T.at(); T.save('shard', 84)
def shard2():
    """the piece out of the Huntmaster's arm: a leaf with a round green stone"""
    T = Toy(150, 150, 2, 3, seed=9); T.at(75, 101, .97)
    for x, l, k in ((-33, 21, -3), (-17, 35, -4), (0, 25, 3), (15, 33, 2), (33, 22, 5)): T.blade([(x, 6), (x + k * .4, 6 + l * .5), (x + k * 1.5, 6 + l)], 3.6, 3.4, 'brass')
    T.lay(shadow=(0, 3, 3, .55), bright=-.08); T.relief([(-46, 13), (-48, -8), (-30, -12), (-17, -18), (-36, -22), (-47, -36), (-44, -52), (-29, -52), (-16, -43), (-19, -60), (-14, -78), (0, -93), (14, -78), (19, -60), (16, -43), (29, -52), (44, -52), (47, -36), (36, -22), (17, -18), (30, -12), (48, -8), (44, 15), (22, 18), (0, 19), (-23, 18)], [(0, -76, 12), (0, -48, 14), (-33, -39, 11), (33, -39, 11), (-13, -28, 12), (13, -28, 12), (0, -10, 13), (-34, 3, 9), (34, 3, 9)], 'gold', jit=.05); T.lay(shadow=(0, 3, 3, .6))
    T.cast([(-47, -9), (-22, -5), (0, -4), (22, -5), (47, -7), (43, 14), (22, 18), (0, 19), (-23, 18), (-45, 13)], [(0, 0), (3, 4), (6, 4)], 'gold', z=6); T.lay(shadow=(0, 2, 2, .5), inside=True); q = ngon(0, -3, 19, 9, .2); T.cast([(x * 1.24, (y + 3) * 1.24 - 3) for x, y in q], [(0, 0), (3, 4), (5, 3)], 'gold', z=10); T.gem(q, '#49b04c', 9, .5, z=12); T.lay(shadow=(0, 2, 2.4, .6), bright=.06); T.at(); T.save('shard2', 84)
# ---------------------------------------------------------------- the bar
OR = 58
def orbs():
    """the stones themselves, 128 square: empty, health, Guard, Verse, Momentum, Aim"""
    W = Image.new('RGBA', (256 * 6, 256))
    for i, (m, b) in enumerate((('gem:#39465e', -.17), ('gem:#e5202a', .0), ('gem:#2f86f0', .0), ('gem:#0f6f72', -.12), ('gem:#ff7a1c', .02), ('gem:#4a2470', -.08))):
        T = Toy(128, 128, 2, 3, seed=9); T.ball(64, 64, OR + 7, m, 1, jit=.035, flat=.8); T.lay(shadow=None, line=.55, bright=b, ao=0, grade=.16); m2 = T.mask([(52, 26), (66, 52), (50, 60), (36, 46)]); T.put(np.ones(3, np.float32), m2 * (.10 if i in (0, 3, 5) else .34)); m3 = T.mask([(52, 26), (66, 52), (72, 32)]); T.put(np.ones(3, np.float32), m3 * (.05 if i in (0, 3, 5) else .16)); W.paste(T.image(), (256 * i, 0))
    keep(W, 'orbs', 80)


# ---------------------------------------------------------------- frames
# ---------------------------------------------------------------- title, crests, small parts
def font(pkg, w):
    """our fonts come as web fonts; the outlines are read straight from them"""
    from fontTools.ttLib import TTFont
    return TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../node_modules/@fontsource', pkg, 'files', f'{pkg}-latin-{w}-normal.woff2'))
def letters(text, F, size, x, y, track=0, n=3):
    """every letter as a list of polygons, few points each, so its bevel falls into facets. x = middle, y = foot"""
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    G, cm, U = F.getGlyphSet(), F.getBestCmap(), F['head'].unitsPerEm; k = size / U; out, at = [], 0
    for ch in text:
        g = G[cm[ord(ch)]]; pen = DecomposingRecordingPen(G); g.draw(pen); P, p = [], []
        for op, a in pen.value:
            if op == 'moveTo': p = [a[0]]
            elif op == 'lineTo': p.append(a[0])
            elif op == 'qCurveTo':
                q = list(a); c = p[-1]
                for i in range(len(q) - 1):
                    e = q[-1] if i == len(q) - 2 else ((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); m = q[i]; p += [((1 - t) ** 2 * c[0] + 2 * (1 - t) * t * m[0] + t * t * e[0], (1 - t) ** 2 * c[1] + 2 * (1 - t) * t * m[1] + t * t * e[1]) for t in np.linspace(0, 1, n)[1:]]; c = e
            elif op == 'curveTo': c = p[-1]; p += [tuple((1 - t) ** 3 * c[j] + 3 * (1 - t) ** 2 * t * a[0][j] + 3 * (1 - t) * t * t * a[1][j] + t ** 3 * a[2][j] for j in (0, 1)) for t in np.linspace(0, 1, n + 1)[1:]]
            elif p: P.append([(at + u * k, -v * k) for u, v in (p[:-1] if p[0] == p[-1] else p)]); p = []
        if P: out.append(P)
        at += g.width * k + track
    return [[[(x - (at - track) / 2 + u, y + v) for u, v in p] for p in P] for P in out]
def grow(T, shapes, r): return nd.binary_dilation(np.maximum.reduce([T.mask(P[0]) for P in shapes]) > .5, structure=None, iterations=1) if r <= 0 else nd.distance_transform_edt(np.maximum.reduce([T.mask(P[0]) for P in shapes]) < .5) < r * T.S
def logo():
    W, H = 960, 300; T = Toy(W, H, 2, 2, seed=21); cx = W / 2
    for sd in (-1, 1): ear(T, cx + sd * 74, 86, -90 + sd * 78, 7, 1.5, sd * 30); T.lay(shadow=(0, 5, 5, .7))
    B = letters('Hollow Crown', font('grenze', 800), 146, cx, 250, 2); m = grow(T, B, 9.6).astype(np.float32); Y = T.grid()[1]; T.put(np.float32([.01, .02, .05]), nd.gaussian_filter(shift(m, 9 * T.S, 0, 0), 5 * T.S) * .75); e = grow(T, B, 7.2)
    for i in range(7, 0, -1): T.put(hx('#4b1c12') * (1 + .05 * i), shift(m, i * T.S, 0, 0))
    t = np.clip((Y - 150) / 130, 0, 1)[..., None]; T.put((hx('#e9a636') * (1 - t) + hx('#a2561c') * t).astype(np.float32), m); T.put((hx('#1d4f86') * (1 - t) + hx('#0a1d3a') * t).astype(np.float32), e.astype(np.float32)); up = nd.binary_erosion(m > 0, iterations=int(.8 * T.S)); T.put(hx('#fff0a8'), (m - shift(up.astype(np.float32), int(1.2 * T.S), int(.7 * T.S), 0)).clip(0, 1) * (Y < 232) * .8)
    for P in B: T.cast(P, [(0, 0), (4.6, 7), (30, 9)], 'gold', jit=.03)
    T.lay(shadow=(0, 3, 2, .8), grade=.22, line=1.2, bright=.05); crown(T, cx, 92, 1.28); T.save('logo', 82)
def plume(T):
    """one feather of a peacock with its eye"""
    T.blade([(50, 104), (50, 50)], [2, 3], 3, 'gold'); [T.blade([(50, 90 - i * 11), (50 + sd * (12 + i * 1.6), 76 - i * 12), (50 + sd * (17 + i * 2.6), 60 - i * 12)], [1, 4, .5], [2, 3, 0], '#4f9a3e' if i % 2 else '#2f7d4c', z=1) for i in range(5) for sd in (-1, 1)]; T.cast(poly('M50 -14 Q80 4 74 32 Q66 54 50 60 Q34 54 26 32 Q20 4 50 -14 Z'), [(0, 0), (5, 5)], 'gold', z=3); T.cast(poly('M50 -2 Q70 10 66 30 Q60 46 50 51 Q40 46 34 30 Q30 10 50 -2 Z'), [(0, 0), (4, 4)], '#18a472', z=7); T.gem(ngon(50, 28, 13, 8, .39), '#2a6cf0', 7, .5, z=11)
def crest(c):
    """a pennon in the colour of the class: gilt rod, folded cloth, emblem"""
    T = Toy(120, 132, 2, 3, seed=3); col = CLS[c]['cloth']; xs = [20, 34, 47, 60, 73, 86, 100]; hs = [0, 5, 1, 5, 1, 5, 0]; lo = [100, 108, 114, 124, 114, 108, 100]; V = [(x, 18, h) for x, h in zip(xs, hs)] + [(x, l, h) for x, h, l in zip(xs, hs, lo)]; n = 7; T.mesh(V, [(i, i + 1, n + i + 1, n + i) for i in range(6)], col, .02); T.lay(shadow=(0, 4, 4, .65))
    for sd in (-1, 1): T.blade([(60 + sd * 40, 20), (60 + sd * 40, 99)], 3, 3)
    [T.blade([(xs[i], lo[i] - 1), (xs[i + 1], lo[i + 1] - 1)], 3, 3) for i in range(6)]; T.cast(cutbox(10, 10, 110, 22, 5), [(0, 0), (4, 5)], z=3); [T.star(ngon(60 + sd * 52, 16, 8, 6), 'gold', 6, z=4) for sd in (-1, 1)]; T.lay(shadow=(0, 3, 3, .6)); T.at(60, 63, .60, 0, False, 50, 50, 8)
    if c == 'warden':
        for sd in (0, 1):
            for i, (a, l) in enumerate(((-34, 56), (-16, 58), (4, 52), (26, 42))): T.at(60, 63, .62, 0, bool(sd), 50, 50, 8); q = math.radians(a); T.blade([(52, 46), (52 + math.cos(q) * l * .55, 46 + math.sin(q) * l * .55), (52 + math.cos(q) * l, 46 + math.sin(q) * l)], [5, 8, .6], [4, 6, 1], z=4 - i)
        T.star([(50, 18), (60, 40), (56, 66), (50, 92), (44, 66), (40, 40)], 'gold', 9, z=5, tip=(50, 44)); T.star(ngon(50, 26, 9, 7), 'gold', 6, z=9)
    elif c == 'cantor': put(T, 50, 48, .98, bell)
    elif c == 'harrier':
        for a, k in ((-44, .8), (44, .8), (0, 1.06)): T.at(60, 84, .58 * k, a, False, 50, 84, 6 + (k > 1) * 4); plume(T); T.lay(shadow=(0, 3, 3, .7))
    else: put(T, 50, 50, .98, axe, a=38); T.lay(shadow=(0, 3, 3, .7)); T.at(60, 63, .60, 0, False, 50, 50, 8); put(T, 50, 50, .98, axe, a=-38, flip=True, up=8)
    T.lay(shadow=(0, 3, 3, .7)); T.save('crest_' + c, 82)
def larder():
    """the three meals of The Spare Horse and a heap of scrap iron, 140 each, four across"""
    W = Image.new('RGBA', (280 * 4, 280))
    def plate(T, col='pewter', y=88, r=60, ry=.44): T.ring(70, y, 20, [(r, 0), (r * .97, 5), (r * .72, 1.5), (0, 1.5)], col, ry=ry, z=0); T.lay(shadow=(0, 4, 5, .6), line=1.1)
    for k in range(4):
        T = Toy(140, 140, 2, 4, seed=k + 21)
        if k == 0:                                                                                                # a wooden bowl of green soup with an ear of bread and a spoon
            T.relief([(16, 66), (124, 66), (119, 88), (104, 108), (84, 118), (56, 118), (36, 108), (21, 88)], [(40, 78, 12), (70, 84, 17), (100, 78, 10), (56, 102, 12), (86, 102, 9)], 'wood', jit=.05); T.cast(cutbox(50, 113, 90, 122, 3), [(0, 0), (3, 4)], 'wood', z=2); T.lay(shadow=(0, 4, 5, .6), line=1.1)
            T.ring(70, 66, 18, [(56, 2), (55, 7), (49, 7), (47, 1)], 'wood', ry=.40, z=8); T.lay(shadow=None); T.ring(70, 67, 16, [(47.5, 0), (32, 1.4), (15, .6), (0, 1.8)], '#7fae3a', ry=.38, z=6, jit=.07, wob=1.4)
            for x, y, u in ((52, 64, 5), (62, 73, 4.4), (84, 70, 5), (92, 62, 4), (74, 60, 4), (44, 70, 4)): T.ball(x, y, u, '#a9d24a', z=9, flat=.8)
            T.lay(shadow=None); T.blade([(88, 68), (104, 44), (120, 16)], [2.6, 2.8, 4], 3.4, 'wood', z=16); T.at(33, 56, .92, -26, False, 50, 50); T.relief([(22, 30), (50, 20), (78, 28), (86, 50), (76, 74), (48, 82), (22, 72), (14, 50)], [(36, 40, 11), (62, 38, 12), (48, 60, 14), (68, 60, 9), (30, 58, 9)], '#d08a3c', z=16, jit=.08, paint=lambda x, y: '#f3d69a' if y > 62 else None); T.at(); T.lay(shadow=(0, 2, 3, .5))
        if k == 1:                                                                                                # cold beef in slices on pewter, a knife across, pickled onions
            plate(T, y=86, r=64)
            T.at(48, 68, 1.12, -12, False, 50, 50); T.relief([(12, 44), (30, 22), (62, 16), (86, 30), (92, 56), (76, 78), (44, 84), (18, 70)], [(34, 42, 17), (58, 34, 19), (74, 54, 14), (48, 62, 19), (30, 62, 12)], '#8a4226', z=5, jit=.07); T.at(); T.lay(shadow=(0, 3, 4, .6))
            for i, (x, y) in enumerate(((74, 72), (86, 76), (98, 81))): e = [(x + 17 * math.cos(a) * (1.02 if a < 3 else .94), y + 23 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 12)[:-1]]; T.cast(e, [(0, 0), (1.6, 3), (3, 3)], '#f3d9b4', z=9 + i * 5); q = [(x + .5 + (u - x) * .80, y + (v - y) * .84) for u, v in e]; T.star(q, '#b8433a', 1.6, z=12 + i * 5, tip=(x - 3, y - 5), jit=.05); T.blade([(x - 6, y - 8), (x + 2, y - 2), (x + 5, y + 9)], [.6, 1.4, .5], 1, '#f3d9b4', z=13.4 + i * 5); T.lay(shadow=(-1, 1, 2, .5))
            for x, y, u in ((38, 104, 8), (54, 109, 7), (28, 96, 6)): T.ball(x, y, u, '#f2ecd8', z=6); T.blade([(x, y - u * .7), (x + 1, y - u * 1.6)], [1.6, .4], 1, 'straw', z=11)
            T.at(72, 100, 1, 0); T.lay(shadow=(0, 2, 2, .5)); T.at(); T.mesh([(64, 112, 0), (120, 96, 0), (131, 98, 1), (122, 106, 0), (68, 121, 0), (90, 110, 4)], [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 4, 5), (4, 0, 5)], 'steel', z=14); T.blade([(66, 116), (44, 122), (30, 127)], [4, 5, 4], 4.6, 'leather', z=14); T.lay(shadow=(0, 2, 2, .6))
        if k == 2:                                                                                                # a plum tart with a lattice, one piece gone
            plate(T, 'bone', y=90, r=62)
            out = [(56 * math.cos(a), 56 * math.sin(a) * .5) for a in np.linspace(.62, 2 * math.pi + .06, 26)]; top = [(70 + x, 70 + y) for x, y in out] + [(70, 70)]; low = [(x, y + 15) for x, y in top]
            T.mesh([(x, y, 0) for x, y in low] + [(x, y, 6) for x, y in top], [(i, i + 1, 27 + i + 1, 27 + i) for i in range(26)] + [(26, 0, 27, 53)], ['#d9a04c'] * 25 + ['#7a2a5a'] * 2, .09, z=4); T.lay(shadow=(0, 3, 4, .6)); s = lambda k_: [(70 + (x - 70) * k_, 70 + (y - 70) * k_) for x, y in top]
            T.cast(top, [(0, 0), (2.5, 4.6), (5.5, 4.6), (7.5, 1.6)], '#e6b45c', z=8, top='gem:#8a2f6c'); T.lay(shadow=None); c = T.mask(s(.86))
            for x, y in ((38, 66), (52, 58), (70, 52), (90, 56), (54, 76), (70, 64), (86, 70), (68, 84), (50, 88), (102, 66), (34, 76)):
                if inside(s(.84), x, y): T.at(x, y, 1, 0); T.star([(9 * math.cos(a), 5.4 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 8)[:-1]], 'gem:#a83a7c', 3.4, tip=(-1.5, -1.6)); T.at()
            T.lay(shadow=(0, .8, .8, .5))
            for a, b in (((22, 62), (76, 94)), ((42, 48), (92, 78)), ((66, 42), (112, 68)), ((28, 80), (88, 44)), ((50, 92), (112, 56))):
                n = 9; P = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, n)]; P = [p for p in P if inside(s(.9), *p)]
                if len(P) > 1: T.blade(P, 2.7, 2.6, '#f0c877'); T.lay(shadow=(0, 1.4, 1, .55))
        if k == 3:                                                                                                # what is left of a bad helmet: a plate, a ring, a hinge, nails
            T.at(52, 80, .9, 14, False, 50, 50); T.relief([(8, 40), (38, 14), (84, 20), (98, 52), (72, 88), (30, 84)], [(42, 38, 12), (70, 46, 14), (48, 66, 10)], 'iron', jit=.07); [T.ball(x, y, 4, 'pewter', z=8) for x, y in ((26, 44), (48, 24), (82, 34), (80, 66), (40, 78))]; T.at(); T.lay(shadow=(0, 4, 5, .6), line=1.2, bright=.06)
            T.ring(92, 76, 12, [(28, 0), (25, 6), (19, 6), (16, 0)], 'steel', a=.2, ry=.86, z=6); T.lay(shadow=(0, 3, 3, .6)); T.at(86, 104, .95, -18, False, 50, 50); T.cast([[(12, 36), (88, 36), (94, 50), (88, 64), (12, 64), (6, 50)], ngon(28, 50, 6, 7), ngon(72, 50, 6, 7)], [(0, 0), (4, 5)], 'brass', z=10); T.at(); T.lay(shadow=(0, 3, 3, .6))
            for x, y, a in ((30, 98, 58), (58, 34, -72), (112, 46, 38)): T.at(x, y, .56, a, False, 50, 50); T.blade([(50, 14), (50, 96)], [5.4, .8], [6, 1], 'pewter', z=16); T.star(ngon(50, 10, 13, 6), 'steel', 7, z=20)
            T.at(); T.lay(shadow=(0, 2, 2, .6), bright=.04)
        W.paste(T.image(), (280 * k, 0))
    keep(W, 'larder', 84)
def pins():
    """signs for the map: hero, rest, people, elite, done, mark, chest, somebody with news, somebody waiting for you, way out, board, smith, trader, inn, wagon, trail. 44 each"""
    W = Image.new('RGBA', (88 * 16, 88))
    for k in range(16):
        T = Toy(44, 44, 2, 5, seed=k + 1); x = 22
        if k == 0: p = [(22, 3), (37, 39), (22, 31), (7, 39)]; T.put(hx('#0a1c33'), (nd.distance_transform_edt(T.mask(p) < .5) < 2.4 * T.S).astype(np.float32)); T.mesh([(22, 3, 0), (37, 39, 0), (22, 31, 6), (7, 39, 0)], [(0, 1, 2), (0, 2, 3)], 'steel', 0, z=1); T.lay(shadow=None, bright=.12); W.paste(T.image(), (0, 0)); continue
        col = {1: '#1f86e8', 2: '#d8242a', 3: '#d8242a', 4: '#5a6a80', 5: '#ffc22e', 6: '#8a2348', 7: '#ffb81e', 8: '#ffb81e', 9: '#1b9a6e', 10: '#7a4a2a', 11: '#3f4d66', 12: '#2f8f4c', 13: '#1f5fd0', 14: '#a86a1e', 15: '#6a3f9c'}[k]; r = 19 if k in (1, 3, 7, 8) else 15.5
        if k == 5: lozenge(T, x, 22, 18, '#ffc22e', b=20); T.lay(shadow=(0, 2, 2, .7)); W.paste(T.image(), (88 * k, 0)); continue
        n = 8; p = ngon(x, 22, r, n, math.pi / 8) if k not in (3, 7, 8) else diamond(x, 22, 21); T.put(hx('#0a1c33'), (nd.distance_transform_edt(T.mask(p) < .5) < 1.6 * T.S).astype(np.float32)); T.cast(p, [(0, 0), (2.4, 3)], 'pewter' if k == 4 else 'gold'); T.lay(shadow=(0, 1.6, 1.6, .6)); q = [(x + (u - x) * .74, 22 + (v - 22) * .74) for u, v in p]; T.gem(q, col, 3, .72); T.lay(shadow=None); T.at(22, 22, r / 78 if k not in (3, 7, 8) else .2, 0, False, 50, 50)
        w = '#ffffff'; F = lambda P: T.cast(P, [(0, 0), (9, 4)], 'bone')
        if k == 1: F(poly('M50 -4 L66 24 L70 44 L60 58 L40 58 L30 44 L36 28 Z')); F([(36, 66), (64, 66), (64, 104), (36, 104)])
        if k == 2: [T.blade([(50 - s * 42, 92), (50 + s * 20, 26), (50 + s * 6, 4), (50 - s * 26, 4)], [6, 6, 8, 1], 3, 'bone') for s in (-1, 1)]
        if k == 3: [T.blade([(50 + s * 10, 60), (50 + s * 40, 50), (50 + s * 46, 14)], [12, 11, 1], 5, 'bone') for s in (-1, 1)]; F(poly('M30 48 L70 48 L74 74 L60 82 L58 100 L42 100 L40 82 L26 74 Z'))
        if k == 4: T.blade([(14, 52), (40, 80), (88, 20)], [7, 9, 7], 4, 'bone')
        if k == 7: F([(34, -2), (66, -2), (59, 62), (41, 62)]); F(ngon(50, 87, 14, 8, .39))                                                    # news
        if k == 8: T.cast(poly('M18 22 L34 2 L66 2 L82 18 L82 38 L62 54 L62 66 L38 66 L38 46 L58 32 L58 24 L42 24 L38 32 Z'), [(0, 0), (7, 4)], 'bone'); F(ngon(50, 89, 13, 8, .39))
        if k == 9: F([(50, 2), (90, 44), (68, 44), (68, 94), (32, 94), (32, 44), (10, 44)])
        if k == 10: F(cutbox(14, 10, 86, 74, 4)); [T.cast(cutbox(a, b, a + 24, b + 24, 2), [(0, 0), (4, 3)], '#b8743a', z=5) for a, b in ((22, 18), (54, 18), (22, 48))]; F([(24, 76), (36, 76), (36, 100), (24, 100)]); F([(64, 76), (76, 76), (76, 100), (64, 100)])
        if k == 11: F([(4, 22), (26, 22), (26, 14), (96, 14), (96, 34), (74, 44), (68, 58), (68, 70), (84, 74), (84, 90), (24, 90), (24, 74), (42, 70), (42, 58), (34, 48), (14, 42)])
        if k == 12: F([(44, 0), (56, 0), (56, 94), (44, 94)]); F([(4, 14), (96, 14), (96, 25), (4, 25)]); [F([(u - 22, 56), (u + 22, 56), (u + 13, 72), (u - 13, 72)]) for u in (18, 82)]; [T.blade([(u, 24), (u + s * 17, 56)], 2.6, 2, 'bone') for u in (18, 82) for s in (-1, 1)]; F([(28, 92), (72, 92), (72, 102), (28, 102)])
        if k == 13: F([(16, 16), (68, 16), (68, 96), (16, 96)]); T.cast([(68, 34), (92, 34), (96, 42), (96, 72), (90, 80), (68, 80), (68, 68), (82, 66), (82, 48), (68, 46)], [(0, 0), (4, 4)], 'bone'); [T.cast([(u, 30), (u + 8, 30), (u + 8, 84), (u, 84)], [(0, 0), (2, 2)], '#1f5fd0', z=5) for u in (26, 38, 50)]
        if k == 14: T.ring(50, 50, 44, [(48, 0), (45, 7), (36, 7), (33, 0)], 'bone'); [T.cast([(50 + math.cos(a) * 32 + math.sin(a) * 4.5, 50 + math.sin(a) * 32 - math.cos(a) * 4.5), (50 + math.cos(a) * 32 - math.sin(a) * 4.5, 50 + math.sin(a) * 32 + math.cos(a) * 4.5), (50 - math.cos(a) * 32 - math.sin(a) * 4.5, 50 - math.sin(a) * 32 + math.cos(a) * 4.5), (50 - math.cos(a) * 32 + math.sin(a) * 4.5, 50 - math.sin(a) * 32 - math.cos(a) * 4.5)], [(0, 0), (4, 4)], 'bone') for a in (0, math.pi / 3, math.pi * 2 / 3)]; F(ngon(50, 50, 13, 8, .39))
        if k == 15: F(poly('M50 46 L68 56 L80 76 L74 92 L60 94 L50 88 L40 94 L26 92 L20 76 L32 56 Z')); [F(ngon(a, b, r2, 7, .2)) for a, b, r2 in ((14, 46, 11), (34, 22, 12.5), (66, 22, 12.5), (86, 46, 11))]
        if k == 6: F(poly('M8 44 L14 20 L86 20 L92 44 Z')); F([(10, 52), (40, 52), (40, 66), (60, 66), (60, 52), (90, 52), (90, 92), (10, 92)])
        T.lay(shadow=(0, 1.2, 1.2, .6)); W.paste(T.image(), (88 * k, 0))
    keep(W, 'pins', 86)
def cursors():
    for name, k in (('cursor', 1), ('cursor2', 2)):
        T = Toy(36, 36, 2, 4); p = [(4, 3), (30, 17), (18.4, 19.6), (13, 31)]; T.put(hx('#0a1428'), (nd.distance_transform_edt(T.mask(p) < .5) < 2 * T.S).astype(np.float32)); T.mesh([(4, 3, 0), (30, 17, 0), (18.4, 19.6, 0), (13, 31, 0), (14.4, 15.2, 6)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'gold', 0); T.lay(shadow=None, bright=.08); T.image(k).save(os.path.join(UI, name + '.png'), optimize=True)
    for name, k in (('aim', 1), ('aim2', 2)):
        T = Toy(44, 44, 2, 4); T.ring(22, 22, 12, [(14.4, 0), (13, 2), (11.4, 0)])
        for q in range(4): c, n = math.cos(q * math.pi / 2), math.sin(q * math.pi / 2); T.blade([(22 + c * 20, 22 + n * 20), (22 + c * 15, 22 + n * 15), (22 + c * 7, 22 + n * 7)], [.6, 3, .3], [1, 3, 0], z=1)
        T.gem(ngon(22, 22, 2.4, 6), 'gold', 1.4); m = (T.I >= 0); T.put(hx('#0a1428'), nd.gaussian_filter((nd.distance_transform_edt(~m) < 1.5 * T.S).astype(np.float32), .3 * T.S)); T.lay(shadow=None, bright=.12); T.image(k).save(os.path.join(UI, name + '.png'), optimize=True)
    print('cursors')
# ---------------------------------------------------------------- the rose window
# ---------------------------------------------------------------- places for things: the better the thing, the more the frame has going on
def marks():
    """small signs on a thing: better, worse, locked, junk, new"""
    W = Image.new('RGBA', (64 * 5, 64))
    for k in range(5):
        T = Toy(32, 32, 2, 5, seed=k)
        if k < 2: q = [(16, 4), (28, 17), (21, 17), (21, 27), (11, 27), (11, 17), (4, 17)]; q = q if k == 0 else [(x, 31 - y) for x, y in q][::-1]; T.cast(q, [(0, 0), (3, 3.6), (4.6, 3.6)], '#6fe04a' if k == 0 else '#f0503c')
        if k == 2: T.ring(16, 11.5, 12, [(8, 0), (6.8, 3), (5.2, 3), (4, 0)], 'steel', a=.26); T.cast(cutbox(8, 11, 12, 18, .5), [(0, 0), (1.2, 3)], 'steel'); T.cast(cutbox(20, 11, 24, 18, .5), [(0, 0), (1.2, 3)], 'steel'); T.lay(shadow=(0, 1.4, 1.4, .6)); T.cast(cutbox(6, 14, 26, 28, 3), [(0, 0), (2.4, 3.4), (4, 3.4)]); T.gem(ngon(16, 20, 2.6, 6), '#3a1a0a', 1.4, z=4)
        if k == 3: T.ring(16, 16, 12, [(12, 0), (10.4, 3), (8.6, 3), (7.4, 1), (0, 1.4)], a=.2); T.lay(shadow=(0, 1.4, 1.4, .6)); T.ring(16, 16, 4, [(5, 0), (2.4, 2.4), (0, 2.4)], 'straw', a=.0, z=2)
        if k == 4: T.gem(diamond(16, 16, 9), SKY, 5, .4)
        m = T.I >= 0; T.put(hx('#0a1428'), nd.gaussian_filter((nd.distance_transform_edt(~m) < 1.4 * T.S).astype(np.float32), .3 * T.S)); T.lay(shadow=None, bright=.10); W.paste(T.image(), (64 * k, 0))
    keep(W, 'marks', 86)


def job(a): globals()[a[0]](*a[1:])
JOBS = [('tileset', c) for c in CLS] + [('crest', c) for c in CLS] + [('crownlet',), ('stones',), ('shard',), ('shard2',), ('logo',), ('orbs',), ('larder',), ('pins',), ('cursors',), ('marks',)]
if __name__ == '__main__':
    from multiprocessing import Pool
    want = sys.argv[1:]; L_ = [j for j in JOBS if not want or j[0] in want or '_'.join(map(str, j)) in want]
    with Pool(min(4, len(L_))) as p: p.map(job, L_, 1)
