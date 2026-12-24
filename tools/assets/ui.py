"""The interface kit: tiles, bar, frames, stones, title. Everything is drawn here with relief.py and saved to assets/ui/.

python ui.py [piece …]      no piece = everything
"""
import sys
from relief import *
CLS = dict(warden=dict(en='#1d47a6', gem='#2f6be0', line='#7fa9f5'), cantor=dict(en='#0c6b68', gem='#1fa79c', line='#7fe0d2'), reaver=dict(en='#8f1f17', gem='#d8432c', line='#ff9a7c'))
INK = '#17574c'; GILT = '#d2a24a'; IRON = '#8d8f93'


def rays(s, m, x, y, n=36, d=5):
    """engine turning: fine waves running out from a point"""
    Y, X = np.mgrid[0:m.shape[0], 0:m.shape[1]].astype(np.float32); X = X / s.k - x; Y = Y / s.k - y; a = np.arctan2(Y, X); r = np.hypot(X, Y); return .30 * np.sin(a * n) * ss(2, 14, r) * (.6 + .4 * np.sin(r / d * math.pi)) + .22 * np.sin(r / d * 2 * math.pi)


class Icon:
    """draws in a box of 100 by 100, placed on a tile"""
    def __init__(s, art, x, y, size): s.A, s.x, s.y, s.z = art, x, y, size / 100
    def pts(s, d): return [[(s.x + (u - 50) * s.z, s.y + (v - 50) * s.z) for u, v in p] for p, _ in curve(d)]
    def lay(s, R, mat):
        a = s.A; sh = (1.1, 1.3, .62)
        if mat == 'gilt': a.metal(R, '#e9bb5e', '#5c3414', shadow=sh, rough=.03, tarnish=.6, soft=.22, steep=1.25, bright=1.12, out=False)
        elif mat == 'steel': a.metal(R, '#ccd6de', '#2c3440', shadow=sh, rough=.03, tarnish=.5, soft=.22, steep=1.25, bright=1.08, out=False)
        elif mat == 'dark': a.metal(R, '#7b4a26', '#22110a', shadow=sh, rough=.05, tarnish=.6, soft=.3, steep=1.1, out=False)
        elif mat[0] == '#':
            m = R.H > 0; a.shadow(m, *sh, out=False); col = lin(mat); q = a.box(m, 3); m = m[q]; nx, ny, nz = a.normal(R.H[q], .3, 1.2); f = np.clip(.62 - .5 * nx - .62 * ny, .1, 1.7); e = np.clip(sky(2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1) - .95, 0, 3); a.over((col * f[..., None] + e[..., None] * .22).astype(np.float32), m.astype(np.float32), q)
        return s
    def P(s, d, mat='gilt', bevel=5, H=5, dome=0, holes=None, shape='round'): R = s.A.relief(); R.poly(s.pts(d), bevel * s.z, H * s.z, shape, holes=s.pts(holes) if holes else (), dome=dome * s.z); return s.lay(R, mat)
    def L(s, d, w0, w1=None, mat='gilt', H=None, flat=False, taper=None):
        R = s.A.relief()
        for p in s.pts(d): R.stroke(p, w0 * s.z, None if w1 is None else w1 * s.z, None if H is None else H * s.z, flat=flat, taper=(lambda t: taper(t) * s.z) if taper else None)
        return s.lay(R, mat)
    def O(s, x, y, a, b, ang=0, mat='gilt', H=None): R = s.A.relief(); R.ell(s.x + (x - 50) * s.z, s.y + (y - 50) * s.z, a * s.z, b * s.z, ang, None if H is None else H * s.z); return s.lay(R, mat)
    def G(s, d, col, lit=1.15): s.A.cut(s.pts(d)[0], col, lit=lit); return s


arc = lambda t: 5.5 * math.sin(math.pi * min(1, t * 1.02)) ** .8 + .3        # a swept blade of light
SWORD = lambda i, a='M50 6 L56 14 L55 64 L45 64 L44 14 Z': i.P(a, 'steel', 5, 4, shape='flat')


def turn(d, a, cx=50, cy=50, s=1, dx=0, dy=0, flip=False):
    c, n = math.cos(math.radians(a)) * s, math.sin(math.radians(a)) * s; T = re.findall(r'[MLCQZ]|-?\d*\.?\d+', d); o = []; i = 0
    while i < len(T):
        if T[i] in 'MLCQZ': o.append(T[i]); i += 1; continue
        u, v = float(T[i]) - cx, float(T[i + 1]) - cy; u = -u if flip else u; o += [f'{cx + dx + u * c - v * n:.2f}', f'{cy + dy + u * n + v * c:.2f}']; i += 2
    return ' '.join(o)


BLADE = 'M50 -2 L56.5 8 L55.5 62 L44.5 62 L43.5 8 Z'; GUARD = 'M27 60 Q50 66 73 60 L75 67 Q50 74 25 67 Z'; HILT = 'M46.5 70 L53.5 70 L53 86 L47 86 Z'
SHIELD = 'M50 6 C62 14 76 15 86 12 C88 44 82 74 50 95 C18 74 12 44 14 12 C24 15 38 14 50 6 Z'; SHIELD_IN = 'M50 17 C61 23 70 24.5 77 23.5 C78 46 72 68 50 83 C28 68 22 46 23 23.5 C30 24.5 39 23 50 17 Z'
AXE = 'M54 14 C68 8 84 12 92 24 C84 28 80 36 81 48 C72 40 62 37 54 40 Z'; NOTE = 'M37 40 L63 36 L63 60 L37 64 Z'


def sword(i, a=0, s=1, dx=0, dy=0): f = lambda d: turn(d, a, 50, 50, s, dx, dy); return i.P(f(BLADE), 'steel', 6, 5, shape='flat').P(f(HILT), 'dark', 4, 4).P(f(GUARD), 'gilt', 4, 5).P(f('M50 84 L57 90 L50 97 L43 90 Z'), 'gilt', 5, 5)
def shield(i, a=0, s=1, dx=0, dy=0, col='#2a5fd0'): f = lambda d: turn(d, a, 50, 50, s, dx, dy); return i.P(f(SHIELD), 'gilt', 7, 7).P(f(SHIELD_IN), col, 8, 3, dome=5).P(f('M50 30 C58 37 68 38 74 33 C71 47 63 51 57 52 L61 68 L50 62 L39 68 L43 52 C37 51 29 47 26 33 C32 38 42 37 50 30 Z'), 'gilt', 5, 4)
def axe(i, a=0, s=1, dx=0, dy=0, flip=False, mat='steel'): f = lambda d: turn(d, a, 50, 50, s, dx, dy, flip); return i.P(f('M46 6 L54 6 L53.5 96 L46.5 96 Z'), 'dark', 4, 4).P(f(AXE), mat, 9, 6, shape='flat').P(f('M43 12 L57 12 L57 42 L43 42 Z'), 'gilt', 4, 5).P(f('M44 88 L56 88 L55 98 L45 98 Z'), 'gilt', 4, 4)
def note(i, x, y, s=1, col=None, stem=True, a=0):
    f = lambda d: turn(d, a, 50, 50, s, x - 50, y - 50)
    if stem: i.L(f('M61 40 L61 82'), 2.4 * s, 1.6 * s)
    i.P(f(NOTE), 'gilt', 5, 5)
    if col: i.G(f('M42 44 L58 41.5 L58 56 L42 58.5 Z'), col)
    return i


TEALS, REDS = '#36cfc0', '#ff5a3a'
def w_light(i): i.L('M10 74 C14 34 44 8 84 12', 0, mat='#a9c8ff', H=3, taper=lambda t: 6.5 * math.sin(math.pi * t ** .7) + .3); sword(i, 48, .92, -4, 6)
def w_heavy(i): sword(i, 180, .86, 0, -4); shield(i, 0, .66, 0, 6)
def w_q(i): [i.L(f'M{x} {y} L{x2} {y}', 1, 3.4) for x, y, x2 in ((2, 26, 34), (-2, 50, 26), (4, 74, 36))]; shield(i, 0, .82, 14, 0)
def w_e(i): i.L('M24 4 L24 98', 3.2, 3.2, 'dark').P('M27 12 C44 4 58 20 92 10 L78 34 L92 58 C60 68 46 50 27 58 Z', '#2a5fd0', 6, 4, dome=3).P('M50 22 C53 27 60 28 66 25 C64 33 59 36 56 36.5 L58 46 L51 42 L44 47 L46 37 C42 36 37 33 36 25 C41 28 47 27 50 22 Z', 'gilt', 3, 3).O(24, 5, 6.5, 6.5).P('M12 98 L36 98 L30 88 L18 88 Z', 'gilt', 4, 4)
def w_r(i): [i.L(d, 3.4, .6) for d in ('M50 74 L26 80 L14 94', 'M50 74 L74 80 L88 92', 'M50 76 L40 90 L42 99', 'M50 76 L62 88 L60 99', 'M50 72 L22 66 L4 70', 'M50 72 L78 66 L97 71')]; sword(i, 180, .84, 0, -14)
def c_light(i): i.L('M4 92 C20 60 40 34 70 18', 0, mat='#a6fff0', H=2, taper=lambda t: 3.2 * math.sin(math.pi * t ** .6) + .2).L('M20 98 C36 78 56 66 84 64', 0, mat='#a6fff0', H=2, taper=lambda t: 3.2 * math.sin(math.pi * t ** .6) + .2); note(i, 60, 42, 1.4, TEALS, a=8)
def c_heavy(i): i.L('M50 4 C76 4 96 24 96 50 C96 76 76 96 50 96 C24 96 4 76 4 50 C4 24 24 4 50 4', 3, 3); note(i, 50, 30, .72, TEALS, False, 6); note(i, 32, 60, .72, TEALS, False, -6); note(i, 68, 62, .72, TEALS, False, 4)
def c_q(i): [i.L(f'M{50 + 24 * math.cos(a):.1f} {50 + 24 * math.sin(a):.1f} L{50 + r * math.cos(a):.1f} {50 + r * math.sin(a):.1f}', 3.4, .5) for a, r in [(k * math.pi / 6 + .26, 49 if k % 2 else 38) for k in range(12)]]; i.P('M50 24 L76 50 L50 76 L24 50 Z', 'gilt', 5, 5).G('M50 32 L68 50 L50 68 L32 50 Z', '#fff0b8', 1.5)
def c_e(i): i.L('M80 62 C72 84 44 92 24 76', 4.6, 3.4).P('M16 58 L38 70 L18 88 Z', 'gilt', 4, 4).L('M20 38 C28 16 56 8 76 24', 4.6, 3.4).P('M84 42 L62 30 L82 12 Z', 'gilt', 4, 4); note(i, 50, 50, .86, TEALS, False)
def c_r(i):
    for x, y, s in ((26, 60, .8), (74, 60, .8), (50, 52, 1)): f = lambda d: turn(d, 0, 50, 50, s, x - 50, y - 50); i.P(f('M50 2 C66 12 72 30 72 48 L78 98 L22 98 L28 48 C28 30 34 12 50 2 Z'), 'gilt', 7, 6).P(f('M50 16 C60 24 64 34 63 46 C62 58 56 64 50 64 C44 64 38 58 37 46 C36 34 40 24 50 16 Z'), '#123f3e', 4, 1).O(x, y - 2 * s, 7 * s, 8.5 * s, 0, '#8ff5e6')
def r_light(i): i.L('M6 60 C14 24 46 6 86 20', 0, mat='#ffc9a8', H=3, taper=lambda t: 6.5 * math.sin(math.pi * t ** .7) + .3); axe(i, 40, .9, -2, 8)
def r_heavy(i): i.L('M18 22 C36 2 70 2 86 24', 0, mat='#ffc9a8', H=3, taper=arc).L('M82 78 C64 98 30 98 14 76', 0, mat='#ffc9a8', H=3, taper=arc); axe(i, 90, .62, 20, -14); axe(i, -90, .62, -20, 14)
def r_q(i): [i.L(turn('M50 0 C82 6 92 40 64 50', a), 0, mat='#ffc9a8', H=3, taper=lambda t: 7 * math.sin(math.pi * t ** .8) + .3).P(turn('M72 42 L56 60 L54 40 Z', a), 'gilt', 4, 4) for a in (0, 120, 240)]; i.G('M50 38 L62 50 L50 62 L38 50 Z', REDS)
def r_e(i): i.P('M52 2 C56 22 84 34 82 64 C81 84 66 97 50 97 C33 97 18 85 18 66 C18 50 28 44 32 28 C38 34 41 39 41 46 C49 36 54 20 52 2 Z', '#e2502a', 11, 9).P('M52 42 C55 54 67 58 66 74 C65 86 58 92 50 92 C41 92 34 85 34 75 C34 66 40 63 42 55 C45 58 47 60 47 64 C50 58 52 50 52 42 Z', '#ffcf6a', 8, 6)
def r_r(i): [i.L(d, 3.4, .6) for d in ('M52 86 L22 84 L4 92', 'M54 86 L80 82 L98 90', 'M50 88 L38 99', 'M54 88 L66 99')]; i.L('M22 4 C10 24 12 48 24 66', 0, mat='#ffc9a8', H=3, taper=arc); axe(i, 128, 1.0, 6, -6)
def dash(i): [i.L(f'M{x} {y} L{x2} {y}', .8, 3) for x, y, x2 in ((0, 24, 26), (-4, 46, 24), (2, 68, 28))]; i.P('M36 6 L68 6 L67 50 C78 58 92 62 96 72 L96 84 L34 84 L34 74 C38 60 37 34 36 6 Z', '#8a5328', 9, 7).P('M32 82 L98 82 L98 92 L32 92 Z', 'dark', 4, 4).P('M32 4 L72 4 L71 18 L33 18 Z', 'gilt', 5, 5).P('M36 48 L68 44 L68 52 L36 57 Z', 'gilt', 3, 4)
def flask(i): i.P('M40 22 L60 22 L60 34 C80 42 88 58 84 76 C80 92 66 97 50 97 C34 97 20 92 16 76 C12 58 20 42 40 34 Z', '#c4e0d8', 8, 4).P('M22 60 C34 54 44 66 56 60 C66 55 74 57 79 60 C82 72 80 80 76 85 C70 91 60 92 50 92 C40 92 30 91 24 85 C19 78 19 68 22 60 Z', '#d3261c', 12, 10).P('M35 14 L65 14 L64 26 L36 26 Z', 'gilt', 4, 4).P('M41 2 L59 2 L61 14 L39 14 Z', 'dark', 4, 4).L('M27 72 C26 58 32 49 42 43', 0, mat='#ffffff', H=1, taper=lambda t: 2.6 * math.sin(math.pi * t) + .2)
ICONS = dict(warden=[w_light, w_heavy, w_q, w_e, w_r], cantor=[c_light, c_heavy, c_q, c_e, c_r], reaver=[r_light, r_heavy, r_q, r_e, r_r])


def tile(A, x, y, size, col, icon, k=1):
    """a cut-corner enamel tile in a gilt rim, centred on x y"""
    h = size / 2; pts = cutbox(x - h, y - h, x + h, y + h, size * .155); R = A.relief(); D, run_a, run = edge(R, pts); R.H = np.maximum.reduce([flat(D, 0, 1.4, 1.5, .8), tor(D, 3.1, 1.95, 3.0), beads(D, run_a, run, 5.9, .9, 1.15, 1.2) + flat(D, 4.8, 7, .4, .4)]).astype(np.float32); m = D > 6.4; A.shadow(D > 0, 3, 2.4, .8)
    A.enamel(m, col, rays(A, m, x, y + size * .1), glow=.75); A.metal(R, shadow=(1.6, 1.4, .75), rough=.05, out=False)
    for sx in (-1, 1):
        for sy in (-1, 1): R = A.relief(); R.ell(x + sx * (h - size * .1), y + sy * (h - size * .1), 2.7, 2.7, 0, 2.6); A.metal(R, shadow=(.8, .7, .7), out=False)
    icon(Icon(A, x, y, size * .7)); return A


def tileset(c):
    L = ICONS[c] + [dash, flask]; W = Image.new('RGBA', (160 * len(L), 160))
    for n, f in enumerate(L): A = Art(80, 80); tile(A, 40, 39, 72, {6: '#2a4a3c'}.get(n, CLS[c]['en']), f); W.paste(A.image(), (160 * n, 0))
    keep(W, 'tiles_' + c, 84)
def keep(im, name, q=82): p = os.path.join(UI, name + '.avif'); os.makedirs(UI, exist_ok=True); im.save(p, quality=q, speed=4); print(name, im.size, os.path.getsize(p) // 1024, 'KB', flush=True)


def tiles():
    for c in CLS: tileset(c)


def crown(A, x, y, w):
    """the broken crown with its five empty settings. x y = middle of the band"""
    s = w / 150; f = lambda d: [[(x + (u - 75) * s, y + (v - 82) * s) for u, v in p] for p, _ in curve(d)]
    R = A.relief(); R.poly(f('M20 78 L14 44 L26 52 L36 30 L46 52 L60 34 L70 54 L82 36 L94 52 L106 32 L118 52 L132 44 L130 78 Z'), 4 * s, 3 * s); A.metal(R, '#8a6426', '#2c180a', shadow=(2, 1.5, .7), bright=.8)
    R = A.relief(); R.poly(f('M12 78 L4 26 L15 38 L22 20 L31 42 L38 6 L47 36 L50 30 L52 40 L57 34 L62 50 L68 46 L70 58 L75 40 L79 54 L88 -4 L98 40 L107 22 L117 44 L128 18 L135 38 L146 26 L138 78 C108 90 42 90 12 78 Z'), 4.5 * s, 3.4 * s); X, Y, _ = R.grid(); u = np.clip((X - x) / (w * .5), -1, 1); R.H = np.where(R.H > 0, R.H + w * .30 * np.sqrt(np.maximum(.02, 1 - u * u * .92)) + 1.1 * s * np.maximum(0, np.sin((X - x) / s * .42) * np.sin((Y - y) / s * .42 + (X - x) / s * .0)) ** 3, 0).astype(np.float32); A.metal(R, '#dba84c', '#4a2a12', shadow=(3, 2, .8), bright=1.15)
    R = A.relief(); [R.stroke(p, 1.5 * s, H=1.6 * s) for p in f('M13 73 C44 84 106 84 137 73 M12 87 C42 99 108 99 138 87')]; R.poly(f('M10 72 C42 84 108 84 140 72 L139 90 C108 102 42 102 11 90 Z'), 3 * s, 2.4 * s, 'flat', 'add'); [R.ell(x + (a - 75) * s, y + (b - 82) * s, 3.6 * s, 3.6 * s, 0, 4 * s) for a, b in ((4, 26), (38, 5), (88, -5), (146, 26), (22, 19), (128, 17))]; A.metal(R, shadow=(1.4, 1.2, .8), out=False)
    for a, b, r in ((26, 84, 6.4), (49, 88.5, 7.4), (75, 89, 10), (101, 88.5, 7.4), (124, 84, 6.4)):
        R = A.relief(); X, Y, _ = R.grid(); d = np.hypot(X - (x + (a - 75) * s), Y - (y + (b - 82) * s)) / s; R.H = (np.maximum(tor(d, r, 1.7), tor(d, r - 2.4, .8, .7)) * s).astype(np.float32); A.metal(R, shadow=(1, .8, .7), out=False); m = d < r - 1; A.over(np.array([.012, .008, .006], np.float32), np.clip((r - .8 - d) * 2, 0, 1)); g = np.exp(-((d - (r - 2.4)) / 1.1) ** 2) * (Y > y + (b - 82) * s) * .16; A.over(lin('#e9c06a').astype(np.float32), (g * m).astype(np.float32))
    R = A.relief(); [R.stroke(p, .9 * s, .3 * s, H=.6 * s) for p in f('M59 50 L64 62 L60 70 L66 82')]; m = R.H > 0; A.over(np.array([.02, .012, .008], np.float32), m * .85); return A


OR = 58                                                   # radius of a vessel
def cup(A, x, y, side, front):
    """what holds a vessel: a gilt foot, a ring and three thorny arms"""
    if not front:
        R = A.relief(); X, Y, _ = R.grid(); d = np.hypot(X - x, Y - y); a = np.arctan2(Y - y, X - x); D = OR + 9 - d; R.H = np.maximum.reduce([flat(D, 0, 1.6, 1.4, .8), tor(D, 4.2, 2.7, 3.6), rope(D, a * OR, 2 * math.pi * OR, 8, 1.6, 6.5, 1.7)]).astype(np.float32); A.shadow(d < OR + 9, 5, 3, .75); A.metal(R, shadow=None, out=False); return
    R = A.relief()
    for t0, sg in ((62, 1), (118, -1)):
        p = [(x + math.cos(math.radians(t0 + sg * -q)) * (OR + 6 - q * .02), y + math.sin(math.radians(t0 + sg * -q)) * (OR + 6 - q * .02)) for q in np.linspace(0, 74, 16)]; R.thorn(p, 4.2, side=-sg, every=17, size=9, H=4.5)
    A.metal(R, shadow=(2, 1.6, .75)); R = A.relief()
    R.ear(x - 3, y + OR + 6, 188, 46, 7, 1.0, 34, 1, 1.1); R.ear(x + 3, y + OR + 6, -8, 46, 7, 1.0, -34, 1, 1.1); A.metal(R, '#dfae50', shadow=(1.6, 1.4, .8)); R = A.relief(); R.poly([cutbox(x - 13, y + OR - 2, x + 13, y + OR + 15, 6)], 3.5, 3.6); A.metal(R, shadow=(1.6, 1.4, .8))


BW, BH, TX = 830, 214, (171.5, 228.5, 302, 415 - 32.5 + 0, 0)
def slots():
    """centre and size of every tile on the bar, left to right"""
    o = []; x = 415 - (4 * 58 + 3 * 78 + 6 * 6) / 2
    for k, z in (('flask', 58), ('dash', 58), ('q', 78), ('e', 78), ('r', 78), ('light', 58), ('heavy', 58)): o.append((k, x + z / 2, 150 if z == 78 else 157, z)); x += z + 6
    return o
def bar(c):
    A = Art(BW, BH); en = CLS[c]['en']; X, Y, _ = A.relief().grid(); L, Rr = 78, BW - 78; y0, y1 = 112, 200
    pts = [(L, y0 + 8), (190, y0 + 8), (206, y0 - 8), (344, y0 - 8), (356, y0 - 20), (474, y0 - 20), (486, y0 - 8), (624, y0 - 8), (640, y0 + 8), (Rr, y0 + 8), (Rr, y1 - 8), (700, y1 - 4), (684, y1 + 4), (146, y1 + 4), (130, y1 - 4), (L, y1 - 8)]
    R = A.relief(); D, a, run = edge(R, pts); R.H = np.maximum.reduce([flat(D, 0, 1.8, 1.6, .8), tor(D, 4.4, 2.8, 3.7), beads(D, a, run, 8.6, 1.25, 1.1, 1.5) + flat(D, 7, 10.2, .5, .5)]).astype(np.float32); A.shadow(D > 0, 6, 4, .75); A.enamel(D > 9.4, INK, barleycorn(X, Y), glow=.4); A.metal(R, shadow=(2.4, 2, .8), out=False)
    R = A.relief(); q = flat(D, 11.2, 12.6, .7, .4); R.H = q.astype(np.float32); A.metal(R, CLS[c]['line'], CLS[c]['en'], shadow=None, out=False, tarnish=.2)
    for sd in (-1, 1):                                    # barley running out along the top from the crown
        R = A.relief(); R.ear(415 + sd * 46, 92, -90 + sd * 66, 112, 12, 1.16, sd * 40, 1, 1.15, stem=.24); A.metal(R, '#dfae50', shadow=(2, 1.8, .8))
    crown(A, 415, 78, 118)
    for sd, x in ((-1, L), (1, Rr)): cup(A, x, 118, sd, False); d = np.hypot(X - x, Y - 118); A.over(mix(np.array([.010, .009, .012], np.float32), lin('#2c2a30') * .8, (ss(OR, 0, np.hypot(X - x, Y - 150)) * .8)[..., None]).astype(np.float32), np.clip((OR + .5 - d) * 2, 0, 1))
    A.save('bar_' + c, 82); return A
def barleycorn(X, Y, s=15): u, v = X / s, Y / s; return .32 * np.sin(2 * math.pi * (u + .18 * np.sin(v * 2 * math.pi))) * np.sin(2 * math.pi * v * .5) + .2 * np.sin(2 * math.pi * (u + v)) * np.sin(2 * math.pi * (u - v))
def orb():
    """what lies over the liquid: glass, shine, and the arms in front"""
    n = 170; A = Art(n, n); x = n / 2; y = 76; X, Y, _ = A.relief().grid(); u, v = (X - x) / OR, (Y - y) / OR; r = np.hypot(u, v); m = np.clip((1 - r) * OR * 2 + .5, 0, 1); A.over(np.zeros(3, np.float32), m * (ss(.62, 1.02, r) ** 1.6 * .8)); hl = np.exp(-(((u + .30 + .25 * v) / .34) ** 2 + ((v + .56 + .12 * u) / .15) ** 2) ** 1.8) * .62 + .5 * np.exp(-(((u - .46) / .10) ** 2 + ((v + .42) / .05) ** 2)) * 0 + .34 * np.exp(-((r - .9) / .045) ** 2) * ss(-.1, .9, u * .55 + v * .8) + .20 * np.exp(-((r - .93) / .03) ** 2) * ss(.2, .9, -u * .6 - v * .7); A.over(lin('#f3f8ff').astype(np.float32), (hl * m).astype(np.float32)); cup(A, x, y, 1, True); A.save('orb', 84); return A


def line(D, X, Y, c, r, p, H=None):                      # beads on straight edges that repeat every p, so frames can grow
    ax = np.abs(X - WCX) > np.abs(Y - WCY); q = np.where(ax, Y, X); u = (q % p) - p / 2; return (H or r) * np.sqrt(np.maximum(0, 1 - ((D - c) ** 2 + u * u) / (r * r)))
WCX = WCY = 100


def panel():
    """200 square, corners of 80, sides repeat every 40"""
    A = Art(200, 200); R = A.relief(); X, Y, _ = R.grid(); D, a, run = edge(R, cutbox(8, 8, 192, 192, 15)); R.H = np.maximum.reduce([flat(D, 0, 2, 1.8, .8), tor(D, 5.2, 3.4, 4.4), flat(D, 9, 13.4, .6, .5) + line(D, X, Y, 11.2, 1.5, 4, 1.8), flat(D, 15, 16.4, .9, .5)]).astype(np.float32); A.shadow(D > 0, 4, 2, .6); m = D > 13; A.enamel(m, INK, barleycorn(X, Y, 20) * .8, glow=.0, gloss=0, edge_dark=.9); A.metal(R, shadow=(2.6, 2, .8), out=False)
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        x, y = 100 - sx * 86, 100 - sy * 86; R = A.relief(); q = lambda t: math.degrees(math.atan2(sy * math.sin(t), sx * math.cos(t)))
        R.ear(x + sx * 2, y + sy * 1, q(-.10), 60, 8, .95, 7 * sx * sy, 1, 1.15, stem=.24); R.ear(x + sx * 1, y + sy * 2, q(math.pi / 2 + .10), 60, 8, .95, -7 * sx * sy, 1, 1.15, stem=.24); A.metal(R, '#e2b052', shadow=(1.8, 1.5, .85)); R = A.relief(); R.poly([[(x + 13, y), (x, y + 13), (x - 13, y), (x, y - 13)]], 4, 4.4); A.metal(R, shadow=(2, 1.5, .85)); A.cut([(x + 7.4, y), (x, y + 7.4), (x - 7.4, y), (x, y - 7.4)], '#b01d18', lit=.95)
    A.save('panel', 80)
def sheet():
    """the enamel inside panels, repeats every 160"""
    n = 160; A = Art(n, n); X, Y, _ = A.relief().grid(); P = barleycorn(X, Y, 20) * .8; k = A.k; gy, gx = np.gradient(np.pad(P, 1, 'wrap') * k * .55); f = 1 + np.clip(-(gx * .5 + gy * .85), -.55, .9)[1:-1, 1:-1]; A.over((lin(INK) * (.42 * (1 + (f - 1) * 1.9))[..., None]).astype(np.float32), np.ones(P.shape, np.float32)); A.save('sheet', 70)
def finial():
    A = Art(240, 46); R = A.relief()
    for sd in (-1, 1): R.ear(120 + sd * 10, 25, -90 + sd * 86, 96, 11, 1.05, sd * 12, 1, 1.1, stem=.16)
    A.metal(R, '#e2b052', shadow=(2, 1.6, .85)); R = A.relief(); f = [(120 + 24, 24), (120, 24 + 18), (120 - 24, 24), (120, 24 - 18)]; R.poly([f], 5, 5); A.metal(R, shadow=(2, 1.6, .85)); A.cut([(120 + 15, 24), (120, 24 + 11), (120 - 15, 24), (120, 24 - 11)], '#b01d18', lit=1.); A.save('finial', 82)
def button(on):
    W, H = 140, 56; A = Art(W, H); R = A.relief(); X, Y, _ = R.grid(); p = [(20, 6), (W - 20, 6), (W - 5, H / 2 - 1), (W - 20, H - 8), (20, H - 8), (5, H / 2 - 1)]; D, a, run = edge(R, p); R.H = np.maximum.reduce([flat(D, 0, 1.4, 1.4, .8), tor(D, 3.6, 2.4, 3.2), flat(D, 7, 8.2, .8, .5)]).astype(np.float32); A.shadow(D > 0, 2.6, 2.4, .7); A.enamel(D > 5.4, '#1f8573' if on == 'on' else '#17574c', None, glow=.5 if on == 'on' else .2, gloss=1.5 if on == 'on' else 1.); A.metal(R, '#f0c566' if on == 'on' else '#c79642', shadow=(1.6, 1.4, .75), out=False, bright=1.15 if on == 'on' else .95)
    for x in (20, W - 20): R = A.relief(); y = H / 2 - 1; R.poly([[(x + 7.5, y), (x, y + 7.5), (x - 7.5, y), (x, y - 7.5)]], 2.6, 2.6); A.metal(R, shadow=(1.2, 1, .8), out=False); A.cut([(x + 4.6, y), (x, y + 4.6), (x - 4.6, y), (x, y - 4.6)], '#ff4a36' if on == 'on' else '#8f1f17', lit=1.7 if on == 'on' else .9)
    A.save('button_' + on, 82)
def chip(on):
    """frame for pictures and choices, 80 square, corners of 24"""
    A = Art(80, 80); R = A.relief(); X, Y, _ = R.grid(); D, a, run = edge(R, cutbox(6, 6, 74, 74, 9)); lit = on == 'on'
    if lit: A.over(lin('#ffdf95').astype(np.float32), (np.exp(-(np.maximum(0, -D) / 3.2) ** 1.5) * .7 * (D < 2)).astype(np.float32))
    A.shadow(D > 0, 2, 1.6, .55); A.enamel(D > 3, '#12463d', None, glow=.35, gloss=.8); R.H = np.maximum.reduce([flat(D, 0, 1.2, 1.2, .7), tor(D, 3.2, 2.1 if lit else 1.7, 2.8)]).astype(np.float32); A.metal(R, '#ffd670' if lit else '#a97f3a', shadow=(1.4, 1.2, .7), out=False, bright=1.25 if lit else .85); A.save('chip_' + on, 82)
def ring(on):
    A = Art(52, 52); X, Y, _ = A.relief().grid(); d = np.hypot(X - 26, Y - 26); lit = on == 'on'; R = A.relief()
    if lit: A.over(lin('#ffdf95').astype(np.float32), (np.exp(-(np.maximum(0, d - 21) / 2.4) ** 1.5) * .8 * (d > 17)).astype(np.float32))
    R.H = np.maximum(tor(d, 19, 2.6 if lit else 2, 3), 0).astype(np.float32); A.metal(R, '#ffd670' if lit else '#a97f3a', shadow=(1.4, 1.2, .6), bright=1.2 if lit else .85); hl = np.exp(-(((X - 21) / 8) ** 2 + ((Y - 15.5) / 3.4) ** 2) ** 1.5) * .42 * (d < 17); A.over(np.ones(3, np.float32), hl.astype(np.float32)); A.save('ring_' + on, 82)
def elite():
    W, H = 700, 84; A = Art(W, H); cx = W / 2; R = A.relief(); X, Y, _ = R.grid(); p = [(46, 38), (206, 38), (222, 6), (W - 222, 6), (W - 206, 38), (W - 46, 38), (W - 30, 52), (W - 46, 66), (cx + 130, 66), (cx + 118, 76), (cx - 118, 76), (cx - 130, 66), (46, 66), (30, 52)]; D, a, run = edge(R, p); in1 = np.maximum(np.maximum(56 - X, X - (W - 56)), np.maximum(43 - Y, Y - 60)); in2 = np.maximum(np.abs(X - cx) - 110, np.abs(Y - 68.5) - 2.2); h = np.maximum(flat(D, 0, 1.5, 1.5, .8), tor(D, 3.4, 2.1, 3)); h = np.where(in1 < 0, 0, np.maximum(h, tor(in1, 1.6, 1.5, 2.2))); h = np.where(in2 < 0, 0, np.maximum(h, tor(in2, 1.1, 1, 1.5))); R.H = np.maximum(h, 0).astype(np.float32); m = D > 2; A.shadow(D > 0, 4, 3, .7); A.enamel(m, '#5a1712', barleycorn(X, Y, 14) * .5, glow=.3, gloss=.7); dark = np.array([.012, .008, .008], np.float32); A.over(dark, np.clip(-in1 * 2, 0, 1)); A.over(dark, np.clip(-in2 * 2, 0, 1)); A.metal(R, '#c9983f', shadow=(1.6, 1.4, .75), out=False)
    for sd in (-1, 1): R = A.relief(); x = cx + sd * (cx - 38); R.thorn([(x + sd * 8, 52), (x - sd * 2, 40), (x - sd * 30, 30), (x - sd * 70, 27), (x - sd * 128, 29)], 3.2, side=sd, every=20, size=11, H=3.6); R.thorn([(x + sd * 8, 52), (x - sd * 2, 64), (x - sd * 28, 73), (x - sd * 64, 75), (x - sd * 110, 74)], 2.8, side=-sd, every=20, size=9, H=3.2); A.metal(R, '#a9a39a', '#28211c', shadow=(2, 1.6, .85)); R = A.relief(); R.poly([[(x + 14, 52), (x, 66), (x - 14, 52), (x, 38)]], 4, 4.4); A.metal(R, shadow=(2, 1.6, .85)); A.cut([(x + 8, 52), (x, 60), (x - 8, 52), (x, 44)], '#e0321f', lit=1.2)
    A.save('elite', 82)
MR = 92
def brass():
    """the map frame, cast like a horse brass"""
    W, H = 292, 312; A = Art(W, H); cx, cy = 146, 158; R = A.relief(); X, Y, _ = R.grid(); d = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx); D = d - MR
    for sd in (-1, 1):
        q = np.hypot(X - (cx + sd * (MR + 25)), (Y - cy) * .82); R.H = np.maximum(R.H, tor(q, 10, 3.2, 3.6))
    R.H = np.maximum(R.H, np.maximum.reduce([tor(D, 2.2, 2.6, 3.6), flat(D, 4.4, 19.6, 1.8, 1.2), rope(D, a * MR, 2 * math.pi * MR, 21.6, 2.8, 8, 3.8), flat(D, 24.2, 25.6, 1.6, .7)])).astype(np.float32)
    for i in range(24):                                   # pierced hearts and drops, like the brasses on Hob's horse
        t = i / 24 * 2 * math.pi + math.pi / 24; c, n = math.cos(t), math.sin(t); r0 = MR + 11.6
        if i % 2: [R.ell(cx + c * (r0 + 1.4) - n * o, cy + n * (r0 + 1.4) + c * o, 2.7, 2.7, 0, 1, 'cut') for o in (-2.1, 2.1)]; R.poly([[(cx + c * (r0 + 1.6) - n * o, cy + n * (r0 + 1.6) + c * o) for o in (-4.6, 4.6)] + [(cx + c * (r0 - 5), cy + n * (r0 - 5))]], 1, 1, mode='cut')
        else: R.ell(cx + c * r0, cy + n * r0, 4.6, 1.9, math.degrees(t), 1, 'cut')
    hole = (D > 4) & (D < 20); A.shadow((D > 0) & (D < 26), 5, 3, .75); A.over((lin(INK) * .30).astype(np.float32), hole.astype(np.float32)); A.metal(R, shadow=(1.8, 1.4, .7), rough=.1)
    R = A.relief()
    for t, L in ((-90, 40), (-116, 34), (-64, 34)): R.ear(cx + math.cos(math.radians(t)) * (MR + 8), cy + math.sin(math.radians(t)) * (MR + 8) + 4, t, L, 6, .92, (t + 90) * .4, 1, 1.2, stem=.2)
    A.metal(R, '#e2b052', shadow=(2, 1.6, .85)); R = A.relief(); y = cy - MR - 12; R.poly([[(cx + 13, y), (cx, y + 13), (cx - 13, y), (cx, y - 13)]], 4, 4.4); A.metal(R, shadow=(2, 1.6, .85)); A.cut([(cx + 7.6, y), (cx, y + 7.6), (cx - 7.6, y), (cx, y - 7.6)], '#b01d18', lit=1.)
    R = A.relief(); q = [(cx - 92, cy + 124), (cx - 78, cy + 108), (cx + 78, cy + 108), (cx + 92, cy + 124), (cx + 78, cy + 140), (cx - 78, cy + 140)]; D2, a2, run = edge(R, q); R.H = np.maximum(flat(D2, 0, 1.4, 1.4, .8), tor(D2, 3.4, 2.1, 3)).astype(np.float32); A.shadow(D2 > 0, 3, 2.2, .75); A.enamel(D2 > 4.6, INK, None, glow=.25, gloss=.8); A.metal(R, shadow=(1.6, 1.4, .75), out=False)
    g = ss(.80, 1.02, d / MR) * .72 * (D < 1.5); A.over(np.zeros(3, np.float32), g.astype(np.float32)); u, v = (X - cx) / MR, (Y - cy) / MR; hl = np.exp(-(((u + .28 + .3 * v) / .42) ** 2 + ((v + .70 + .1 * u) / .13) ** 2) ** 1.6) * .17 * (D < 0); A.over(np.ones(3, np.float32), hl.astype(np.float32)); A.save('brass', 82)
def logo():
    W, H = 860, 290; A = Art(W, H); F = font('grenze-gotisch', 700); t = 'Hollow Crown'; y = 200; z = 138; R = A.relief()
    for sd in (-1, 1): R.ear(W / 2 + sd * 52, 88, -90 + sd * 74, 190, 17, 1.7, sd * 20, 1, 1.15, stem=.12)
    A.metal(R, '#dfae50', shadow=(4, 3, .8)); B = A.relief(); B.text(t, W / 2, y, z, F, 2, 2, spread=6.5); A.shadow(B.H > 0, 9, 6, .9); A.metal(B, '#7a4f1c', '#1d0f06', shadow=None, bright=.9); C = A.relief(); C.text(t, W / 2, y, z, F, 1, 1, spread=4.2); A.enamel(C.H > 0, '#0f3f37', None, glow=.1, gloss=.4); R = A.relief(); R.text(t, W / 2, y, z, F, 6, 6.5, shape='soft'); R.H = np.where(R.H > 0, R.H + .6, 0); A.metal(R, '#f0c264', '#6b3a12', shadow=(1.6, 1.6, .85), rough=.05, out=False, bright=1.2, soft=.5, tarnish=.5); crown(A, W / 2, 84, 132); A.save('logo', 86)
def crest(c):
    A = Art(120, 132); x, y = 60, 62; f = lambda k: [[(x + (u - 50) * k, y + (v - 48) * k) for u, v in p] for p, _ in curve(SHIELD)]; R = A.relief(); D, a, run = edge(R, f(1.12)[0]); R.H = np.maximum.reduce([flat(D, 0, 1.6, 1.6, .8), tor(D, 4, 2.6, 3.6), beads(D, a, run, 7.6, 1.2, 1.1, 1.5)]).astype(np.float32); A.shadow(D > 0, 4, 3, .8); A.enamel(D > 7, CLS[c]['en'], rays(A, D > 7, x, y), glow=.8); A.metal(R, shadow=(1.8, 1.5, .8), out=False); i = Icon(A, x, y - 3, 66)
    if c == 'warden': i.P('M50 18 C58 30 76 34 96 22 C92 48 74 58 60 58 L68 86 L50 74 L32 86 L40 58 C26 58 8 48 4 22 C24 34 42 30 50 18 Z', 'gilt', 8, 6)
    elif c == 'cantor': note(i, 50, 34, .95, TEALS, False); note(i, 27, 62, .8, TEALS, False, -8); note(i, 73, 62, .8, TEALS, False, 8)
    else: axe(i, 40, .84, -4, 4); axe(i, -40, .84, 4, 4, flip=True)
    A.save('crest_' + c, 84)
def pins():
    """studs for the map: hero, rest, people, elite, done, place. 44 each"""
    n = 6; W = Image.new('RGBA', (88 * n, 88))
    for k in range(n):
        A = Art(44, 44); i = Icon(A, 22, 22, 30)
        if k == 0: R = A.relief(); R.poly([[(22, 3), (35, 38), (22, 30), (9, 38)]], 6, 6, 'flat'); m = R.H > 0; A.shadow(m, 2, 1.4, .9); A.shadow(nd.binary_dilation(m, iterations=5), .3, 0, 1); A.metal(R, '#ffd670', shadow=None, bright=1.35, tarnish=.3); W.paste(A.image(), (0, 0)); continue
        X, Y, _ = A.relief().grid(); d = np.hypot(X - 22, Y - 22); r = 17 if k in (1, 3) else 14; R = A.relief(); R.H = np.maximum(tor(d, r - 2, 2.3, 3), 0).astype(np.float32); A.shadow(d < r, 2, 1.4, .8); A.enamel(d < r - 2, {1: '#17786a', 2: '#a3271c', 3: '#a3271c', 4: '#4a5a50', 5: '#17574c'}[k], None, glow=.7); A.metal(R, '#8d8f86' if k == 4 else GILT, shadow=(1, .8, .7)); i = Icon(A, 22, 22, 24 if k in (1, 3) else 19)
        if k == 1: i.P('M50 4 C62 24 72 34 66 50 C62 60 38 60 34 50 C30 36 46 26 50 4 Z', '#ffd77a', 8, 7).P('M36 62 L64 62 L64 98 L36 98 Z', '#f3ead2', 7, 6)
        if k == 2: [i.L(d, 5.5, 3, 'steel') for d in ('M14 88 L70 28', 'M86 88 L30 28')]; i.L('M70 30 C84 18 74 4 56 6', 6, 1.5, 'steel').L('M30 30 C16 18 26 4 44 6', 6, 1.5, 'steel')
        if k == 3: i.L('M20 96 L46 34', 5.5, 5.5, 'dark').L('M46 34 C54 20 62 18 68 28', 3, 3, 'steel').P(turn('M62 26 L80 26 L82 74 L60 74 Z', -14), 'gilt', 7, 6)
        if k == 4: i.L('M20 54 L42 76 L82 26', 7, 6, 'steel')
        if k == 5: i.G('M50 12 L88 50 L50 88 L12 50 Z', '#e7c06a', 1.2)
        W.paste(A.image(), (88 * k, 0))
    keep(W, 'pins', 86)
def cursors():
    for name, k in (('cursor', 1), ('cursor2', 2)):
        A = Art(36, 36, 8); R = A.relief(); R.poly([[(4, 3), (29, 16.5), (17.6, 19), (12.4, 30)]], 3.2, 3.4, 'flat'); m = R.H > 0; A.over(np.array([.02, .012, .008], np.float32), nd.gaussian_filter(nd.binary_dilation(m, iterations=11).astype(np.float32), 2)); A.metal(R, '#f3c768', shadow=None, bright=1.3, tarnish=.3); A.cut([(9, 8), (17.5, 13.2), (13.2, 14.4), (11.2, 18.4)], '#d8301f', lit=1.4); im = A.image(8 // k * 1); im.save(os.path.join(UI, name + '.png'), optimize=True)
    for name, k in (('aim', 1), ('aim2', 2)):
        A = Art(44, 44, 8); X, Y, _ = A.relief().grid(); R = A.relief(); d = np.hypot(X - 22, Y - 22); R.H = tor(d, 12.5, 1.15, 1.6).astype(np.float32)
        for q in range(4): c, n = math.cos(q * math.pi / 2), math.sin(q * math.pi / 2); R.stroke([(22 + c * 18.5, 22 + n * 18.5), (22 + c * 7, 22 + n * 7)], 2.0, .4, H=2)
        R.ell(22, 22, 1.5, 1.5); m = R.H > 0; A.over(np.array([.02, .012, .008], np.float32), nd.gaussian_filter(nd.binary_dilation(m, iterations=9).astype(np.float32), 2) * .9); A.metal(R, '#ffd87c', shadow=None, bright=1.5, tarnish=.2); A.image(8 // k).save(os.path.join(UI, name + '.png'), optimize=True)
    print('cursors')
def bits():
    """small parts: slider knob, tick box off/on, key cap, ribbon ends"""
    W = Image.new('RGBA', (64 * 3, 64))
    for k in range(3):
        A = Art(32, 32); R = A.relief()
        if k == 0: R.poly([[(29, 16), (16, 29), (3, 16), (16, 3)]], 4, 4.4); A.metal(R, shadow=(1.6, 1.4, .8)); A.cut([(23.5, 16), (16, 23.5), (8.5, 16), (16, 8.5)], '#d8301f', lit=1.4)
        else:
            D, a, run = edge(R, cutbox(3, 3, 29, 29, 5)); R.H = np.maximum(tor(D, 2.2, 2, 2.6), 0).astype(np.float32); A.shadow(D > 0, 1.6, 1.2, .7); A.enamel(D > 2.4, '#0c332c', None, glow=.2, gloss=.6); A.metal(R, shadow=(1, .8, .7), out=False)
            if k == 2: A.cut([(23, 16), (16, 23), (9, 16), (16, 9)], '#ff4a36', lit=1.6)
        W.paste(A.image(), (64 * k, 0))
    keep(W, 'bits', 86); A = Art(64, 26); R = A.relief(); D, a, run = edge(R, cutbox(2, 2, 62, 23, 5)); R.H = np.maximum(tor(D, 1.8, 1.6, 2), 0).astype(np.float32); A.shadow(D > 0, 1.4, 1.2, .7); A.enamel(D > 2, '#0b2b26', None, glow=.15, gloss=.5); A.metal(R, '#b98b3c', shadow=(1, .8, .6), out=False, bright=.95); A.save('cap', 84)


def job(a): globals()[a[0]](*a[1:])
JOBS = [('tileset', c) for c in CLS] + [('bar', c) for c in CLS] + [('orb',), ('panel',), ('sheet',), ('finial',), ('button', 'off'), ('button', 'on'), ('chip', 'off'), ('chip', 'on'), ('ring', 'off'), ('ring', 'on'), ('elite',), ('brass',), ('logo',)] + [('crest', c) for c in CLS] + [('pins',), ('cursors',), ('bits',)]
if __name__ == '__main__':
    from multiprocessing import Pool
    want = sys.argv[1:]; L = [j for j in JOBS if not want or j[0] in want or '_'.join(j) in want]
    with Pool(min(4, len(L))) as p: p.map(job, L, 1)
