"""The interface kit: tiles, bar, crown, orbs, frames, buttons, title. Drawn with facet.py like cut and painted toys, saved to assets/ui/.

python ui.py [piece …]      no piece = everything
The rose window is carved from the numbers in src/ui/rose.ts: node ../rosedata.mjs rose.json first, then ROSE=rose.json python ui.py rose
"""
import sys
from facet import *
CLS = dict(warden=dict(deep='#0b2352', mid='#1c4fae', lit='#2f8bff', glow='#8fd0ff', gem='#2f8bff', cloth='#2458c8'), cantor=dict(deep='#07343c', mid='#0f7f80', lit='#1fd0be', glow='#a6fff0', gem='#1fd6c0', cloth='#0f8a84'), reaver=dict(deep='#431018', mid='#a3261c', lit='#ff5a34', glow='#ffc09a', gem='#ff4a2c', cloth='#b52a20'))
NAVY, NIGHT, SKY, RUBY = '#123455', '#0a1c33', '#2fb8f4', '#e8232a'
BEVEL = [(0, 0), (2.6, 3.4), (5, 3.4), (7.6, .4)]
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


def fox(T):
    """sitting, looking left. drawn in 100 by 100"""
    T.blade([(66, 92), (84, 86), (97, 68), (99, 48), (90, 28)], [7, 11, 13, 10, 1], [5, 8, 9, 7, 1], 'pewter', z=0); T.blade([(98.4, 54), (98, 44), (90, 26)], [11.5, 9, .6], [9, 7, 1], 'bone', z=.6)
    T.relief([(33, 44), (46, 30), (60, 44), (72, 60), (80, 78), (76, 97), (26, 97), (22, 92), (31, 84), (29, 62)], [(48, 48, 11), (60, 68, 13), (44, 70, 10), (38, 58, 7), (62, 86, 13), (40, 88, 7)], 'pewter', z=3); T.star([(54, 72), (68, 66), (79, 78), (76, 97), (50, 97), (48, 86)], 'pewter', 7, z=11, tip=(64, 82)); T.blade([(35, 62), (33, 80), (31, 94)], [6, 5, 5], 5, 'pewter', z=8); T.star([(24, 90), (36, 88), (38, 97), (18, 97)], 'pewter', 5, z=9)
    T.relief([(29, 48), (42, 46), (45, 60), (37, 74), (30, 64)], [(37, 57, 5)], 'bone', z=9)
    T.star([(40, 16), (50, -4), (56, 20)], 'pewter', 5, z=8); T.relief([(2, 34), (14, 24), (24, 14), (31, 12), (44, 12), (54, 22), (56, 36), (46, 48), (30, 48), (14, 42)], [(26, 24, 11), (40, 26, 14), (38, 38, 12), (16, 33, 8)], 'pewter', z=10, paint=lambda x, y: 'bone' if y > 36 + (x - 20) * .10 and x < 46 else None); T.star([(26, 15), (30, -10), (44, 12)], 'pewter', 5, z=19); T.star([(30, 10), (32, -2), (39, 10)], 'iron', 1, z=24); T.star(ngon(4, 34, 3.4, 6), 'iron', 2, z=16)
    T.star([(24, 27), (33, 23), (33, 28)], 'iron', .6, z=25)
def falcon(T):
    """one long pointed wing raised behind, looking left: flat dark cap, dark cheek stripe, hooked beak, spotted chest"""
    arm = [(52, 50), (56, 33), (60, 17), (66, 2)]                                    # shoulder to wrist: every feather starts on it and lies over the next
    F_ = [(94, 60, 7.8), (100, 48, 8.2), (104, 36, 8.4), (106, 23, 8.4), (107, 10, 8.4), (105, -3, 8), (100, -15, 7.4), (92, -25, 6.4)]
    for i, (x, y, w) in enumerate(F_): t = i / 7 * 2.99; k = int(t); u = t - k; r = (arm[k][0] * (1 - u) + arm[k + 1][0] * u, arm[k][1] * (1 - u) + arm[k + 1][1] * u); T.blade([r, (r[0] * .45 + x * .55 - 1, r[1] * .45 + y * .55 - 2), (r[0] * .14 + x * .86, r[1] * .14 + y * .86), (x, y)], [w * .8, w, w * .8, .8], [3, 4.4, 3.4, .4], 'iron' if i > 4 else 'pewter', z=3 + i * .5, side=-.3)
    for i in range(5): t = i / 4 * 2.6; k = int(t); u = t - k; r = (arm[k][0] * (1 - u) + arm[k + 1][0] * u, arm[k][1] * (1 - u) + arm[k + 1][1] * u); T.blade([(r[0] - 1, r[1]), (r[0] + 13, r[1] + 1 - i), (r[0] + 25, r[1] + 5 - i * 3)], [7.4, 8.6, 1], [3, 4, .5], 'pewter', z=8.4 + i * .3, side=-.25)
    T.relief([(43, 52), (47, 31), (54, 13), (62, -3), (68, -3), (69, 6), (66, 22), (63, 39), (64, 56), (54, 62)], [(54, 46, 6), (57, 29, 6), (62, 11, 5)], 'pewter', z=9)
    for dx, l in ((11, -2), (0, 3), (-8, 1)): T.blade([(60, 72), (72 + dx, 94), (78 + dx * 1.4, 108 + l)], [6, 6.4, 4], [2, 3, 1], 'iron', z=3)
    T.relief([(28, 34), (42, 30), (56, 40), (66, 54), (68, 72), (60, 88), (46, 92), (33, 82), (25, 64), (23, 46)], [(40, 46, 10), (52, 58, 13), (36, 64, 12), (46, 78, 11), (57, 74, 9)], 'pewter', z=11, paint=lambda x, y: 'bone' if x < 46 - (y - 60) * .05 and y > 36 else None)
    for u, v in ((32, 54), (39, 62), (31, 68), (39, 76), (46, 84)): T.star([(u - 3, v), (u, v - 2), (u + 3, v), (u, v + 5)], 'iron', 1, z=23)
    T.relief([(17, 20), (24, 11), (36, 8), (47, 13), (53, 26), (50, 42), (36, 45), (24, 38), (18, 29)], [(30, 15, 8), (41, 22, 10), (27, 27, 9), (38, 34, 8)], 'iron', z=17, paint=lambda x, y: 'bone' if y > 30 and x < 29 or y > 33 and x > 36 else None)
    T.star([(18, 21), (23, 24), (21, 31), (14, 32), (11, 40), (8, 31), (11, 24)], 'gold', 4, z=20, tip=(15, 26)); T.blade([(20, 15), (31, 17.5)], [1.4, 2.2], 1.6, 'pewter', z=25); T.star(ngon(27, 21.4, 3.1, 7), 'gold', 1, z=25); T.star(ngon(26.6, 21.4, 1.7, 6), 'iron', 1, z=26.4)
    for u in (42, 54): T.blade([(u, 88), (u - 1, 97)], 3.6, 3, 'gold', z=14); T.star([(u - 9, 99), (u - 2, 93), (u + 7, 99)], 'gold', 3, z=16)
def hare(T):
    """sitting up with a handbell"""
    T.blade([(48, 16), (56, -8), (60, -30)], [4, 7.4, 1], [3, 5, 1], 'pewter', z=4, side=.3); T.relief([(38, 38), (52, 32), (64, 48), (74, 66), (80, 84), (76, 97), (30, 97), (34, 84), (32, 64)], [(50, 50, 11), (60, 70, 14), (46, 70, 11), (62, 88, 12), (44, 88, 8)], 'pewter', z=3, paint=lambda x, y: 'bone' if x < 42 and y > 46 else None); T.star(ngon(83, 90, 8.5, 7), 'bone', 6, z=4); T.star([(48, 76), (62, 66), (76, 76), (78, 97), (46, 97), (42, 88)], 'pewter', 7, z=12, tip=(62, 82)); T.star([(24, 92), (44, 88), (52, 97), (20, 97)], 'pewter', 5, z=13)
    T.relief([(18, 30), (24, 18), (36, 10), (50, 14), (56, 28), (48, 40), (30, 42), (20, 38)], [(34, 20, 11), (44, 26, 13), (30, 32, 10)], 'pewter', z=10, paint=lambda x, y: 'bone' if y > 32 and x < 38 else None); T.blade([(38, 14), (36, -10), (44, -34)], [5, 8, 1], [4, 5.5, 1], 'pewter', z=12, side=.2); T.blade([(38.5, 8), (38, -10), (43, -27)], [1.6, 4, .4], [1, 1.5, .4], 'iron', z=18.4, side=.2); T.star(ngon(31, 23, 3.4, 6), 'iron', 1.5, z=24); T.star([(17, 29), (22, 28), (20, 33)], 'iron', 1.5, z=20)
    T.blade([(46, 52), (32, 60), (20, 54)], [6, 5, 4], 5, 'pewter', z=17); T.blade([(19, 50), (18, 58)], 2.6, 3, 'wood', z=22); T.mesh([(12, 58, 0), (18, 56, 7), (24, 58, 0), (27, 74, 0), (18, 74, 10), (6, 74, 0), (4, 80, 0), (17, 80, 11), (31, 80, 0)], [(0, 1, 4, 5), (1, 2, 3, 4), (5, 4, 7, 6), (4, 3, 8, 7)], 'gold', z=18); T.star(ngon(17, 83, 4, 6), 'brass', 3, z=18)
BEAST = dict(warden=falcon, cantor=hare, reaver=fox)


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
ARM = dict(shield=(plain(w_light), plain(w_heavy)), mace=(one(mace_), slam(mace_)), star=(one(star_, 30, .92), w_star2), hammers=(pair(ham_), w_ham2), great=(one(great_, 46, .84, 19), slam(great_, .84, 40)), staff=(plain(c_light), plain(c_heavy)), pole=(one(pole_, 40, .96), c_pole2), tome=(c_tome, c_tome2), crossbow=(c_bow, c_bow2), short=(one(short_), riposte), knives=(pair(knife_), r_knife2), axes=(plain(r_light), plain(r_heavy)), greataxe=(one(gaxe_, 40, .84, 19), r_split), spear=(thrust(spear_, 58, .88), lance), bows=(r_bows, r_bows2))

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
SKILL = dict(rush=base(w_q), hook=a_hook, lowwall=a_lowwall, banner=base(w_e), dare=a_dare, oath=a_oath, judgement=base(w_r), gate=a_gate, last=a_last, bright=base(c_q), knell=a_knell, under=a_under, refrain=base(c_e), lullaby=a_lullaby, round=a_round, choir=base(c_r), requiem=a_requiem, discord=a_discord, pull=base(r_q), cut=a_cut, flense=a_flense, blood=base(r_e), feint=a_feint, trophy=a_trophy, headsman=base(r_r), harvest=a_harvest, swing=a_swing)
# what is on the sheet of a class, in this order. src/ui/art.ts counts the same way
HANDS = dict(warden=['shield', 'mace', 'star', 'hammers', 'great'], cantor=['mace', 'staff', 'pole', 'tome', 'crossbow', 'short'], reaver=['great', 'short', 'knives', 'axes', 'greataxe', 'spear', 'bows']); NINE = {c: list(SKILL)[i * 9:i * 9 + 9] for i, c in enumerate(CLS)}
SHEET = {c: [(a, i) for a in HANDS[c] for i in (0, 1)] + NINE[c] + ['dash', 'flask'] for c in CLS}


def tile(c, n, lit):
    """96 square, frame 84. The picture may stick out over the frame a little, like a thing lying in a box"""
    T = Toy(96, 96, 2, 3, seed=n * 3 + 1); P = CLS[c]; p = cutbox(6, 6, 90, 90, 13); m = T.mask(cutbox(9, 9, 87, 87, 12)); w = SHEET[c][n]; quiet = w == 'flask'; pale = dict(warden='#8fd0ff', cantor='#a6fff0', reaver='#ffb08a')[c]
    if lit: X, Y = T.grid(); T.put(hx(P['glow']), nd.gaussian_filter(T.mask(p), 3.2 * T.S) * .9)
    pool(T, m, P['lit'] if lit else ('#1f6a58' if quiet else P['mid']), P['mid'] if lit else ('#0a2a26' if quiet else P['deep']), 48, 50, 48); lattice(T, m, 48, 48, 33, P['glow'] if not quiet else '#8fe0c0', .45 if lit else .20); T.put(np.zeros(3, np.float32), np.clip(T.mask(p) - nd.gaussian_filter(T.mask(cutbox(16, 20, 80, 80, 10)), 3 * T.S), 0, 1) * (.18 if lit else .42))
    T.cast([hewn(p, T.rng, 26, .35, 2, 2.2), cutbox(13.6, 13.6, 82.4, 82.4, 10)], BEVEL, 'gold'); T.lay(shadow=(0, 3, 3.4, .6), bright=.06 if lit else 0); T.at(48, 48, .70, 0, False, 50, 50, 5)
    if w in ('dash', 'flask'): globals()[w](T)
    else: (ARM[w[0]][w[1]] if isinstance(w, tuple) else SKILL[w])(T, pale)
    T.lay(shadow=(1.2, 3, 3, .7), bright=.03); return T.image()
def tileset(c):
    """eight in a row, 144 each; the lit ones in the lower half"""
    L_ = SHEET[c]; R = -(-len(L_) // 8); W = Image.new('RGBA', (144 * 8, 144 * R * 2)); [W.paste(tile(c, n, l).resize((144, 144), Image.LANCZOS), (144 * (n % 8), 144 * (n // 8 + l * R))) for n in range(len(L_)) for l in (0, 1)]; keep(W, 'tiles_' + c, 74)
# ---------------------------------------------------------------- the bar
BW, BH, OX, OY, OR = 880, 236, 86, 142, 58
def slots():
    o, x = [], 440 - (4 * 64 + 3 * 84 + 6 * 8) / 2
    for k, z in (('flask', 64), ('dash', 64), ('q', 84), ('e', 84), ('r', 84), ('light', 64), ('heavy', 64)): o.append((k, x + z / 2, 158 if z == 84 else 165, z)); x += z + 8
    return o
def bar(c):
    T = Toy(BW, BH, 2, 2, seed=11); P = CLS[c]; r = T.rng
    pts = [(96, 128), (300, 128), (312, 116), (568, 116), (580, 128), (784, 128), (800, 164), (784, 200), (690, 200), (676, 208), (204, 208), (190, 200), (96, 200), (80, 164)]; m = T.mask(pts); pool(T, m, NAVY, NIGHT, 440, 150, 340)
    T.cast([hewn(pts, r, 46, .4, 7, 3), [(98, 137), (303, 137), (315, 125), (565, 125), (577, 137), (782, 137), (794, 164), (782, 191), (686, 191), (672, 199), (208, 199), (194, 191), (98, 191), (86, 164)]], [(0, 0), (3, 4), (6, 4), (9, .4)]); T.lay(shadow=(0, 5, 7, .7))
    for sd in (-1, 1): ear(T, 440 + sd * 58, 98, -90 + sd * 72, 5, .92, sd * 26); T.lay(shadow=(0, 3, 3, .6))
    for sd in (-1, 1): T.at(440 + sd * 176, 82, .92, 0, sd > 0, 50, 50); T.at(440 + sd * 186, 80, .98, 0, sd > 0, 50, 50); BEAST[c](T); T.lay(shadow=(0, 3, 4, .7), line=1.1); T.at()
    crown(T, 440, 82, 1.0)
    for x in (OX, BW - OX): T.put(hx('#081222'), T.mask(ngon(x, OY, OR + 5, 40)))
    T.save('bar_' + c, 80)
def orb():
    """what holds the ball: a hewn ring, four claws, a gem at the foot"""
    T = Toy(172, 176, 2, 3, seed=5); x, y = 86, 84; X, Y = T.grid(); d = np.hypot(X - x, Y - y); T.put(np.float32([.01, .02, .05]), ss(OR - 12, OR + 3, d) * (d < OR + 4) * .62)
    T.ring(x, y, 14, [(OR + 16, 0), (OR + 12, 5), (OR + 5, 6), (OR - 1, .5)], a=math.pi / 14, wob=.7); T.lay(shadow=(0, 4, 5, .7))
    for a in (-135, -45, 45, 135):
        t = math.radians(a); c, n = math.cos(t), math.sin(t); T.blade([(x + c * (OR + 25), y + n * (OR + 25)), (x + c * (OR + 9), y + n * (OR + 9)), (x + c * (OR - 9), y + n * (OR - 9))], [.4, 9, .4], [3, 9, 5], z=3)
    lozenge(T, x, y + OR + 12, 17, RUBY, z=8, b=20); T.lay(shadow=(0, 2.4, 2.4, .6)); T.save('orb', 82)
def orbs():
    """the stones themselves, 128 square: empty, health, Guard, Verse, Momentum"""
    W = Image.new('RGBA', (256 * 5, 256))
    for i, (m, b) in enumerate((('gem:#39465e', -.17), ('gem:#e5202a', .0), ('gem:#2f86f0', .0), ('gem:#0f6f72', -.12), ('gem:#ff7a1c', .02))):
        T = Toy(128, 128, 2, 3, seed=9); T.ball(64, 64, OR + 7, m, 1, jit=.035, flat=.8); T.lay(shadow=None, line=.55, bright=b, ao=0, grade=.16); m2 = T.mask([(52, 26), (66, 52), (50, 60), (36, 46)]); T.put(np.ones(3, np.float32), m2 * (.10 if i in (0, 3) else .34)); m3 = T.mask([(52, 26), (66, 52), (72, 32)]); T.put(np.ones(3, np.float32), m3 * (.05 if i in (0, 3) else .16)); W.paste(T.image(), (256 * i, 0))
    keep(W, 'orbs', 80)


# ---------------------------------------------------------------- frames
def panel():
    """200 square, corners of 80, straight sides in between"""
    T = Toy(200, 200, 2, 3, seed=2); o = cutbox(8, 8, 192, 192, 24); T.cast([o, cutbox(17, 17, 183, 183, 20)], [(0, 0), (3, 4.4), (6, 4.4), (9, .4)]); T.cast([cutbox(22, 22, 178, 178, 18), cutbox(25, 25, 175, 175, 17)], [(0, 0), (1.5, 1.6), (3, 0)], 'brass'); T.lay(shadow=(0, 4, 5, .6))
    for sx in (0, 1):
        for sy in (0, 1):
            f = lambda p: [(200 - u if sx else u, 200 - v if sy else v) for u, v in p]; T.cast(f([(0, 26), (10, 20), (20, 10), (26, 0), (44, 6), (76, 6), (80, 12), (76, 19), (46, 19), (19, 46), (19, 76), (12, 80), (6, 76), (6, 44)]), [(0, 0), (3.2, 5), (6, 5)], z=1); T.lay(shadow=(0, 3, 3, .6)); lozenge(T, *f([(23, 23)])[0], 13, SKY, z=6)
    T.lay(shadow=(0, 2, 2, .6)); T.save('panel', 80)
def finial():
    """over a panel: a stone between two ears"""
    T = Toy(320, 76, 2, 3); y = 46
    for sd in (-1, 1): T.blade([(160 + sd * 20, y), (160 + sd * 90, y + 4), (160 + sd * 154, y + 1)], [6, 5, .4], [5, 4, .4]); ear(T, 160 + sd * 26, y - 6, -90 + sd * 74, 4, .86, sd * 18)
    T.lay(); lozenge(T, 160, y - 4, 30, SKY, z=8, b=34); T.lay(); T.save('finial', 82)
def rule():
    """a line under a title"""
    T = Toy(420, 26, 2, 3)
    for sd in (-1, 1): T.blade([(210 + sd * 12, 13), (210 + sd * 120, 13), (210 + sd * 206, 13)], [2.8, 2, .3], [2.6, 2, .2]); T.gem(diamond(210 + sd * 60, 13, 6, 5), 'gold', 3, .3, z=2)
    lozenge(T, 210, 13, 12, SKY, z=3, b=11); T.lay(shadow=(0, 2, 2, .6)); T.save('rule', 84)
def button(on):
    """160 by 60, ends of 56"""
    W, H = 160, 60; T = Toy(W, H, 2, 3, seed=4); lit = on == 'on'; p = [(24, 7), (W - 24, 7), (W - 6, H / 2 - 1), (W - 24, H - 9), (24, H - 9), (6, H / 2 - 1)]; q = [(26.5, 14), (W - 26.5, 14), (W - 14, H / 2 - 1), (W - 26.5, H - 16), (26.5, H - 16), (14, H / 2 - 1)]
    if lit: T.put(hx('#6fd4ff'), nd.gaussian_filter(T.mask(p), 3 * T.S) * .95)
    m = T.mask(p); X, Y = T.grid(); t = np.clip((Y - 8) / (H - 18), 0, 1)[..., None]; T.put((hx('#38c4fa') * (1 - t) + hx('#1668c4') * t if lit else hx('#1d4a72') * (1 - t) + hx('#0c213c') * t).astype(np.float32), m); T.fill([(24, 14), (W - 24, 14), (W - 33, 28), (33, 28)], '#ffffff', .22 if lit else .07); T.cast([p, q], [(0, 0), (2.6, 3.6), (4.6, 3.6), (7, .4)]); T.lay(shadow=(0, 3, 3, .65), bright=.07 if lit else 0)
    for x in (22, W - 22): lozenge(T, x, H / 2 - 1, 12, SKY if lit else '#2a62b8', z=5, b=13)
    T.lay(shadow=(0, 2, 2, .6), bright=.05 if lit else 0); T.save('button_' + on, 84)
def chip(on, rim=False):
    """80 square, corners of 26. rim = the frame alone, to lay over a picture"""
    T = Toy(80, 80, 2, 3, seed=6); lit = on == 'on'; p = cutbox(6, 6, 74, 74, 12); X, Y = T.grid(); t = np.clip((Y - 8) / 64, 0, 1)[..., None]
    if lit: T.put(hx('#6fd4ff'), nd.gaussian_filter(T.mask(p), 2.4 * T.S) * .95 * (1 - T.mask(cutbox(9, 9, 71, 71, 11)) * rim))
    T.put((hx('#2fa9ee') * (1 - t) + hx('#1558ae') * t if lit else hx('#173f63') * (1 - t) + hx('#0b2039') * t).astype(np.float32), T.mask(p) * (not rim)); T.cast([p, cutbox(12, 12, 68, 68, 9.6)], [(0, 0), (2.2, 3), (3.8, 3), (6, .4)], 'gold' if lit else 'brass'); T.lay(shadow=(0, 2.4, 2.4, .6), bright=.05 if lit else -.04); T.save(('rim_' if rim else 'chip_') + on, 84)
def ring(on):
    T = Toy(56, 56, 2, 3, seed=8); lit = on == 'on'
    if lit: T.put(hx('#8fe0ff'), nd.gaussian_filter(T.mask(ngon(28, 28, 22, 24)), 2 * T.S) * .95 * (np.hypot(T.grid()[0] - 28, T.grid()[1] - 28) > 19))
    # a clear cut stone: only its light and shade, the colour comes from the page
    B = Toy(56, 56, 2, 3, seed=8); B.gem(ngon(28, 28, 19, 10), '#808080', 7, .56); B.lay(shadow=None, grade=.16); g = B.rgb.mean(-1); base = .55; w = np.clip((g - base) / (1 - base), 0, 1) * .75 * B.a; b = np.clip((base - g) / base, 0, 1) * .8 * B.a; T.put(np.ones(3, np.float32), w); T.put(np.float32([.03, .02, .08]), b)
    T.ring(28, 28, 10, [(23.5 if lit else 22.5, 0), (21.6, 3.4), (19.4, 3.4), (17, .4)], 'gold' if lit else 'brass'); T.lay(shadow=(0, 2, 2, .6), bright=.05 if lit else 0); T.save('ring_' + on, 84)
def elite():
    """720 by 104: a steel bar between two hooked blades, a plate for the name"""
    W, H = 720, 104; T = Toy(W, H, 2, 2, seed=7); cx = W / 2; r = T.rng
    for sd in (-1, 1):
        x = lambda u: cx + sd * u
        T.blade([(x(306), 66), (x(336), 50), (x(348), 24), (x(322), 6), (x(280), 14)], [8, 11, 10, 7, .4], [5, 7, 6, 4, 0], 'steel', side=.35 * sd); T.blade([(x(306), 68), (x(334), 82), (x(328), 94), (x(302), 97)], [6, 7, 5, .4], [4, 5, 4, 0], 'pewter')
    T.lay(shadow=(0, 4, 4, .7)); p = [(cx - 156, 8), (cx + 156, 8), (cx + 172, 24), (cx + 156, 42), (cx - 156, 42), (cx - 172, 24)]; pool(T, T.mask(p), '#5a1420', '#2a0a14', cx, 24, 170); T.cast([hewn(p, r, 40, .4, 3), [(cx - 153, 15), (cx + 153, 15), (cx + 163, 24.6), (cx + 153, 35), (cx - 153, 35), (cx - 163, 24.6)]], [(0, 0), (2.6, 3.6), (4.6, 3.6), (7, .4)], 'pewter'); T.lay(shadow=(0, 4, 4, .7))
    q = [(56, 44), (W - 56, 44), (W - 30, 62), (W - 56, 80), (56, 80), (30, 62)]; hole = [(60, 52), (W - 60, 52), (W - 46, 62), (W - 60, 72), (60, 72), (46, 62)]; T.cast([hewn(q, r, 52, .4, 8, 2.8), hole], [(0, 0), (3, 4.4), (5.4, 4.4), (8, .4)], 'steel'); w = [(cx - 128, 78), (cx + 128, 78), (cx + 118, 93), (cx - 118, 93)]; T.cast([w, [(cx - 118, 81), (cx + 118, 81), (cx + 112, 88), (cx - 112, 88)]], [(0, 0), (2, 3), (3, 3), (5, .4)], 'pewter', z=1); T.lay(shadow=(0, 4, 5, .7))
    for sd in (-1, 1): lozenge(T, cx + sd * 318, 62, 24, RUBY, 'steel', z=6, b=26)
    lozenge(T, cx, 44, 15, RUBY, 'steel', z=7, b=14); T.lay(shadow=(0, 3, 3, .6)); T.save('elite', 80)
MR = 94
def brass():
    """the map frame: a hewn gold wheel, three grains on top, a name plate below"""
    W, H = 300, 336; T = Toy(W, H, 2, 2, seed=13); cx, cy = 150, 162; X, Y = T.grid(); d = np.hypot(X - cx, Y - cy); T.put(np.float32([.01, .03, .07]), ss(MR - 18, MR + 2, d) * (d < MR + 4) * .6)
    for a in (-90, -122, -58): t = math.radians(a); grain(T, cx + math.cos(t) * (MR + 33), cy + math.sin(t) * (MR + 33), a + 90, 1.7 if a == -90 else 1.35, 3)
    for sd in (-1, 1): T.blade([(cx + sd * (MR + 14), cy + 6), (cx + sd * (MR + 34), cy + 26), (cx + sd * (MR + 34), cy + 62), (cx + sd * (MR + 8), cy + 96), (cx + sd * 76, cy + 122)], [2, 7, 9, 8, 6], [3, 5, 6, 5, 4], side=.2 * sd)
    T.lay(shadow=(0, 4, 5, .7)); T.ring(cx, cy, 18, [(MR + 25, 0), (MR + 19, 7), (MR + 9, 8), (MR + 4, 3), (MR - 1, .4)], a=math.pi / 18, wob=.9, jit=.06); T.lay(shadow=(0, 5, 6, .7))
    for a in (0, 180): t = math.radians(a); stud(T, cx + math.cos(t) * (MR + 13), cy + math.sin(t) * (MR + 13), 14, SKY, z=7)
    T.lay(); lozenge(T, cx, cy - MR - 14, 19, RUBY, z=9, b=22); T.lay(shadow=(0, 3, 3, .6))
    for sd in (-1, 1): T.mesh([(cx + sd * 78, cy + 124, 0), (cx + sd * 124, cy + 112, 3), (cx + sd * 112, cy + 128, 1), (cx + sd * 124, cy + 146, 3), (cx + sd * 78, cy + 154, 0)], [(0, 1, 2, 4), (2, 3, 4)], '#1d56a8', .05)
    T.lay(shadow=(0, 3, 3, .6)); p = [(cx - 88, cy + 112), (cx + 88, cy + 112), (cx + 102, cy + 131), (cx + 88, cy + 150), (cx - 88, cy + 150), (cx - 102, cy + 131)]; pool(T, T.mask(p), '#1d4a72', '#0c213c', cx, cy + 128, 110); T.cast([hewn(p, T.rng, 40, .4, 3), [(cx - 85, cy + 119), (cx + 85, cy + 119), (cx + 93, cy + 131), (cx + 85, cy + 143), (cx - 85, cy + 143), (cx - 93, cy + 131)]], [(0, 0), (2.6, 3.6), (4.6, 3.6), (7, .4)]); T.lay(shadow=(0, 4, 4, .7)); T.save('brass', 80)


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
    else: put(T, 50, 50, .98, axe, a=38); T.lay(shadow=(0, 3, 3, .7)); T.at(60, 63, .60, 0, False, 50, 50, 8); put(T, 50, 50, .98, axe, a=-38, flip=True, up=8)
    T.lay(shadow=(0, 3, 3, .7)); T.save('crest_' + c, 82)
def pins():
    """signs for the map: hero, rest, people, elite, done, mark, chest. 44 each"""
    W = Image.new('RGBA', (88 * 7, 88))
    for k in range(7):
        T = Toy(44, 44, 2, 5, seed=k + 1); x = 22
        if k == 0: p = [(22, 3), (37, 39), (22, 31), (7, 39)]; T.put(hx('#0a1c33'), (nd.distance_transform_edt(T.mask(p) < .5) < 2.4 * T.S).astype(np.float32)); T.mesh([(22, 3, 0), (37, 39, 0), (22, 31, 6), (7, 39, 0)], [(0, 1, 2), (0, 2, 3)], 'steel', 0, z=1); T.lay(shadow=None, bright=.12); W.paste(T.image(), (0, 0)); continue
        col = {1: '#1f86e8', 2: '#d8242a', 3: '#d8242a', 4: '#5a6a80', 5: '#ffc22e', 6: '#8a2348'}[k]; r = 19 if k in (1, 3) else 15.5
        if k == 5: lozenge(T, x, 22, 18, '#ffc22e', b=20); T.lay(shadow=(0, 2, 2, .7)); W.paste(T.image(), (88 * k, 0)); continue
        n = 8; p = ngon(x, 22, r, n, math.pi / 8) if k != 3 else diamond(x, 22, 21); T.put(hx('#0a1c33'), (nd.distance_transform_edt(T.mask(p) < .5) < 1.6 * T.S).astype(np.float32)); T.cast(p, [(0, 0), (2.4, 3)], 'pewter' if k == 4 else 'gold'); T.lay(shadow=(0, 1.6, 1.6, .6)); q = [(x + (u - x) * .74, 22 + (v - 22) * .74) for u, v in p]; T.gem(q, col, 3, .72); T.lay(shadow=None); T.at(22, 22, r / 78 if k != 3 else .2, 0, False, 50, 50)
        w = '#ffffff'; F = lambda P: T.cast(P, [(0, 0), (9, 4)], 'bone')
        if k == 1: F(poly('M50 -4 L66 24 L70 44 L60 58 L40 58 L30 44 L36 28 Z')); F([(36, 66), (64, 66), (64, 104), (36, 104)])
        if k == 2: [T.blade([(50 - s * 42, 92), (50 + s * 20, 26), (50 + s * 6, 4), (50 - s * 26, 4)], [6, 6, 8, 1], 3, 'bone') for s in (-1, 1)]
        if k == 3: [T.blade([(50 + s * 10, 60), (50 + s * 40, 50), (50 + s * 46, 14)], [12, 11, 1], 5, 'bone') for s in (-1, 1)]; F(poly('M30 48 L70 48 L74 74 L60 82 L58 100 L42 100 L40 82 L26 74 Z'))
        if k == 4: T.blade([(14, 52), (40, 80), (88, 20)], [7, 9, 7], 4, 'bone')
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
def bits():
    """slider knob, tick box off and on; key plate"""
    W = Image.new('RGBA', (64 * 3, 64))
    for k in range(3):
        T = Toy(32, 32, 2, 5)
        if k == 0: lozenge(T, 16, 15, 14, SKY)
        else:
            p = cutbox(3, 2, 29, 28, 6); T.fill(p, '#0b2039' if k == 1 else '#1a6fc8'); T.cast([p, cutbox(8, 7, 24, 23, 4)], [(0, 0), (1.8, 2.6), (3, 2.6), (5, .3)], 'brass' if k == 1 else 'gold')
            if k == 2: T.lay(shadow=(0, 1.6, 1.6, .6)); T.gem(diamond(16, 15, 8), SKY, 4, .4)
        T.lay(shadow=(0, 1.6, 1.6, .6)); W.paste(T.image(), (64 * k, 0))
    keep(W, 'bits', 86); T = Toy(64, 28, 2, 4, seed=5); p = [(3, 5), (12, 2), (38, 3), (60, 2), (62, 14), (60, 24), (40, 23), (20, 25), (4, 23), (2, 12)]; T.fill(p, '#0a1c33', .96); T.cast(p, [(0, 0), (2, 1.4)], '#24548a'); T.lay(shadow=(0, 1.6, 1.6, .6)); T.save('cap', 84)

# ---------------------------------------------------------------- the rose window
def rose():
    """stone tracery with a gilt rim. The glass shows through and is drawn by the page"""
    import json
    R = json.load(open(os.environ['ROSE'])); W = R['side']; c = W / 2; T = Toy(W, W, 2, 2, seed=31); P = lambda p: [(c + u, c + v) for u, v in p]; ci = lambda r, n, a=0: ngon(c, c, r, n, a); (b0, b1), rim = R['band'], R['rim']
    band = T.mask([ci(b1 + 1, 90), ci(b0 - 1, 90)]); pool(T, band, NAVY, NIGHT, c, c, 460)
    # the stone: one plate with a hole for every pane
    T.cast([ci(b0 - 4, 72)] + [P(p['edge']) for p in R['panes']] + [ngon(c + b['at'][0], c + b['at'][1], b['r'] - 5, 14) for b in R['bosses']] + [ci(R['hub'] - 6, 24)], [(0, 0), (1.6, 3.2), (3.4, 4.4)], 'pewter', jit=.05); T.lay(shadow=(0, 3, 4, .6), bright=.04)
    # gold on the edges that matter: rim, hub, the three ribs, the last panes
    T.cast([hewn(ci(rim, 60), T.rng, 60, .4, 6, 2.4), ci(b1, 60)], [(0, 0), (4, 6), (9, 6), (13, .6)]); T.cast([ci(b0, 60), ci(b0 - 8, 60)], [(0, 0), (2.6, 4), (5, 4), (8, .4)], z=2); T.cast([ci(R['hub'] + 8, 24), ci(R['hub'] - 6, 24)], [(0, 0), (4, 6), (8, 6), (13, .5)], z=2); T.lay(shadow=(0, 3, 4, .65))
    for a in R['lights']:
        q = a + math.pi / 3; e = lambda r, w=0: (c + r * math.cos(q) - w * math.sin(q), c + r * math.sin(q) + w * math.cos(q)); T.blade([e(R['hub'] + 6), e(200), e(b0 - 4)], [4.6, 5, 5.6], [6, 6.6, 7], z=3); T.lay(shadow=(0, 2, 3, .6))
        for r in (139, 209, 279, 347): lozenge(T, *e(r), 8.6, SKY, z=8)
        lozenge(T, *e((b0 + b1) / 2 + 1), 22, RUBY, z=9, b=20); T.lay(shadow=(0, 2.4, 3, .6))
    for b in R['bosses']: T.ring(c + b['at'][0], c + b['at'][1], 14, [(b['r'] + 4, 0), (b['r'] + 1, 5), (b['r'] - 3, 5), (b['r'] - 6.4, .5)], a=math.pi / 14, z=4)
    for p in R['panes']:
        if p['key']:
            o = np.array(P(p['edge'])); d = np.roll(o, -1, 0) - o; n = np.stack([d[:, 1], -d[:, 0]], 1) / (np.linalg.norm(d, axis=1)[:, None] + 1e-9); n = n * (1 if area([tuple(q) for q in o]) > 0 else -1); m = n + np.roll(n, 1, 0); m /= np.linalg.norm(m, axis=1)[:, None]; T.cast([[tuple(q) for q in o + m * 5.4], [tuple(q) for q in o - m * 1.2]], [(0, 0), (2.4, 4.4), (4.6, 4.4), (6.6, 1)], z=4)
    T.lay(shadow=(0, 2.4, 3, .6)); T.save('rose', 66)
def xp():
    """the strip under the bar: a channel with ten marks, a plate for the level in the middle"""
    W, H = 660, 40; T = Toy(W, H, 2, 3, seed=17); y = 20; o = [(26, y - 9), (W - 26, y - 9), (W - 14, y), (W - 26, y + 9), (26, y + 9), (14, y)]; i = [(27, y - 4.6), (W - 27, y - 4.6), (W - 21, y), (W - 27, y + 4.6), (27, y + 4.6), (21, y)]; T.cast([o, i], [(0, 0), (1.8, 2.8), (3, 2.8), (4.6, .3)]); T.lay(shadow=(0, 2, 2.4, .65))
    for k in range(1, 10):
        if k != 5: x = 27 + (W - 54) * k / 10; T.cast([(x - 1.3, y - 5), (x + 1.3, y - 5), (x + 1.3, y + 5), (x - 1.3, y + 5)], [(0, 0), (1, 1)], 'brass')
    T.lay(shadow=None); p = [(W / 2 - 24, y - 15), (W / 2 + 24, y - 15), (W / 2 + 38, y), (W / 2 + 24, y + 15), (W / 2 - 24, y + 15), (W / 2 - 38, y)]; pool(T, T.mask(p), '#1d4a72', '#0c213c', W / 2, y, 44); T.cast([p, [(W / 2 - 22, y - 10.6), (W / 2 + 22, y - 10.6), (W / 2 + 31.6, y), (W / 2 + 22, y + 10.6), (W / 2 - 22, y + 10.6), (W / 2 - 31.6, y)]], [(0, 0), (2, 3), (3.4, 3), (5.4, .4)]); T.lay(shadow=(0, 2, 2.6, .6)); T.save('xp', 82)


# ---------------------------------------------------------------- places for things: the better the thing, the more the frame has going on
TIER = [('pewter', '#5c6a80', '#1c2536', '#aebdd2'), ('brass', '#4fa83c', '#0f3320', '#a4ee84'), ('steel', '#2f86e8', '#0b2450', '#9fd4ff'), ('gold', '#9a55e8', '#2a1050', '#dcb4ff'), ('gold', '#ff9c1e', '#5a2006', '#ffe08a')]
def cell(k):
    """108 square, the window is 84. k: 0 empty, 1 to 5 the rarities, 6 the thing you point at"""
    T = Toy(108, 108, 2, 3, seed=20 + k); c = 54; W = lambda r, cut: cutbox(c - r, c - r, c + r, c + r, cut)
    if k == 6: m = T.mask(W(46, 13)); T.put(hx('#6fd4ff'), nd.gaussian_filter(m, 3.4 * T.S) * 1. * (1 - T.mask(W(40, 11)))); T.cast([W(47, 14), W(41, 11.5)], [(0, 0), (2, 3.4), (3.6, 3.4), (6, .4)], SKY); T.lay(shadow=None, bright=.12); return T.image()
    if k == 0: m = T.mask(W(41, 11)); pool(T, m, '#12304c', '#081626', c, c, 46); T.put(np.zeros(3, np.float32), np.clip(m - nd.gaussian_filter(T.mask(W(37, 9)), 3 * T.S), 0, 1) * .5); T.cast([W(42, 12), W(38, 10)], [(0, 0), (1.4, 1.8), (2.4, 1.8), (4, .3)], 'navy'); T.lay(shadow=(0, 1.6, 1.6, .4), bright=.10); return T.image()
    r = k - 1; metal, mid, deep, hot = TIER[r]; cut = (9, 11, 15, 12, 14)[r]
    if r == 4:
        [T.blade([(c + 38 * math.cos(q), c + 38 * math.sin(q)), (c + (52.5 if i % 2 else 49) * math.cos(q), c + (52.5 if i % 2 else 49) * math.sin(q))], [4.4, .3], [4, .2], 'gold') for i, q in enumerate(np.linspace(0, 2 * math.pi, 24, endpoint=False) + math.pi / 24)]; T.lay(shadow=(0, 2, 3, .6), glow=('#ffb43c', 3, .8))
    p = W(43, cut); m = T.mask(p); pool(T, m, mid, deep, c, c - 4, 50); lattice(T, m, c, c, 34, hot, .10 + .05 * r); T.put(np.zeros(3, np.float32), np.clip(m - nd.gaussian_filter(T.mask(W(37, cut)), 3 * T.S), 0, 1) * .34)
    w = (3.2, 3.8, 4.4, 5., 5.6)[r]; T.cast([hewn(p, T.rng, 30, .3, 2 if r < 3 else 0, 2), W(43 - w - 2.6, cut - 2)], [(0, 0), (w * .5, 3.4), (w * .8, 3.4), (w + 1.6, .4)], metal); T.lay(shadow=(0, 2.6, 2.8, .6), bright=.05 if r > 2 else 0)
    if r == 1: [stud(T, c + sd * 42, c, 6.2, hot, 'brass', 6, z=4) for sd in (-1, 1)]
    if r == 2: [lozenge(T, c, c + sd * 42, 9.6, hot, 'steel', z=4, b=8) for sd in (-1, 1)]
    if r == 3:
        for sx in (-1, 1):
            for sy in (-1, 1): T.blade([(c + sx * 22, c + sy * 44), (c + sx * 38, c + sy * 40), (c + sx * 44, c + sy * 22)], [.4, 4.6, .4], [.4, 4.6, .4], 'gold', z=3); lozenge(T, c + sx * 39, c + sy * 39, 8.4, hot, z=6)
    if r == 4:
        for sx in (-1, 1): lozenge(T, c + sx * 38, c + 38, 8.4, hot, z=6); T.blade([(c + sx * 7, c - 43), (c + sx * 24, c - 46), (c + sx * 40, c - 40), (c + sx * 45, c - 24)], [4, 4.4, 5, .4], [4, 4.6, 5, .3], 'gold', z=4)
        for x, h in ((-9, 5), (0, 8), (9, 5)): T.blade([(c + x, c - 40), (c + x * 1.25, c - 44 - h)], [4.6, .4], [5, 1], 'gold', z=6)
        lozenge(T, c, c - 41, 7.6, RUBY, z=9)
    T.lay(shadow=(0, 1.8, 2, .6), bright=.05); return T.image()
def cells():
    W = Image.new('RGBA', (216 * 7, 216)); [W.paste(cell(k), (216 * k, 0)) for k in range(7)]; keep(W, 'cells', 82)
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
JOBS = [('tileset', c) for c in CLS] + [('bar', c) for c in CLS] + [('logo',), ('orbs',), ('orb',), ('panel',), ('finial',), ('rule',), ('button', 'off'), ('button', 'on'), ('chip', 'off'), ('chip', 'on'), ('chip', 'off', True), ('chip', 'on', True), ('ring', 'off'), ('ring', 'on'), ('elite',), ('brass',)] + [('crest', c) for c in CLS] + [('pins',), ('cursors',), ('bits',), ('cells',), ('marks',), ('xp',)] + [('rose',)] * ('ROSE' in os.environ)
if __name__ == '__main__':
    from multiprocessing import Pool
    want = sys.argv[1:]; L_ = [j for j in JOBS if not want or j[0] in want or '_'.join(map(str, j)) in want]
    with Pool(min(4, len(L_))) as p: p.map(job, L_, 1)
