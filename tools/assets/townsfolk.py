"""The people of Harrow Cross. Their clothes are cut to measure on the two base bodies, so hands, necks and faces are the same ones heroes have.

python townsfolk.py <folder> [name …]          clothes, all of them or some
python townsfolk.py <folder> tools             what they hold: one model, one group of triangles per tool
python townsfolk.py <folder> faces             the five faces that only live here
FAST=1 bakes small. Afterwards pack.py, then slim.py once.
"""
import os, sys
import figure
import visage as V
from bodies import *
from hero import fabric, hide, metal, line, fur, fur_relief, GILT, CREAM
from human import quilt, mail, rings
from multiprocessing import get_context

BLACK, WHITE, STRAW, IRON = '2a2628', 'e9e1cd', 'c9a155', '6c747d'
fold = lambda f=17, a=.007, k=.45, seed=3: (lambda p: a * (noise(p * A(1, k, 1), f, 3, seed) - .5) * 2)
band = lambda x, a, b, s=.002: ss(a - s, a + s, x) * ss(b + s, b - s, x)


class Stand:
    """one body on the tailor's stand: how far everything is from the skin, once as it is and once with the muscles smoothed away"""
    def __init__(s, which, belly=0., bust=0.):
        s.sc = Sculpt(which); s.w = which; f = s.f = s.sc.f; s.J = J = s.sc.rig.J; s.lo, s.h = (0., -.02, -.30), .005; key = f'stand_{which}_{s.sc.key}'
        def make(): return dict(G=Grid(f.full, s.lo, (.76, f.neck_y + .12, .30), s.h).G)
        G = kept(key, make)['G']; s.bare_ = G; B = lambda q: nd.gaussian_filter(G, q, mode=('mirror', 'nearest', 'nearest')).astype(np.float32); s.G1, s.G2 = B(2.4), B(5.5); s.belly, s.bust = belly, bust; s.hip = J['thighL'][1]; s.waist = J['spine1'][1]; s.nk = f.neck_y; s.eye = f.Y(f.eye_y); s.skin = s.sc.weights(); s.head = V.skin_of(f)
        s.a0, s.a1, s.a2 = J['armL'], J['foreL'], J['handL']; s.L1, s.L2 = np.linalg.norm(s.a1 - s.a0), np.linalg.norm(s.a2 - s.a1); s.d1, s.d2 = norm(s.a1 - s.a0), norm(s.a2 - s.a1); s.maps = {}

    def _at(s, G, p): q = (np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]]) - A(*s.lo)) / s.h; return _tri_(G, q)
    def tight(s, p): return s._at(s.bare_, p)
    def soft(s, p, k=1):
        d = s._at(s.G1 if k == 1 else s.G2, p)
        if s.belly: d = smin(d, ell(p - A(0, s.waist + .035, .035 + .3 * s.belly), (.150 + s.belly * .5, .145, .085 + s.belly)), .07)
        return d
    def arm(s, p):
        """metres from the shoulder along the arm, and whether this is an arm at all"""
        q = np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]]); t1 = (q - s.a0) @ s.d1; t2 = (q - s.a1) @ s.d2; low = (q - s.a1) @ norm(s.d1 + s.d2) > 0; return np.where(low, s.L1 + t2, np.minimum(t1, s.L1)), q[:, 0] > s.a0[0] + .010 + .14 * np.maximum(s.a0[1] - q[:, 1], 0)
    def ring(s, y, th, loose, clear=.34):
        """how far out cloth has to hang at this height, seen from the middle, in every direction"""
        r = np.linspace(clear, .02, 65)[:, None]; P = np.stack([np.sin(th) * r, np.full((65, len(th)), y), np.cos(th) * r], -1); d = np.minimum(s.soft(P.reshape(-1, 3), 2), s.soft(P.reshape(-1, 3)) + .002).reshape(65, -1) - loose; d[np.abs(P[..., 0]) > .30] = 9; i = np.argmax(d < 0, 0); return np.where((d < 0).any(0), r[i, 0], .02)

    # ---------- cloth on the body ----------
    def around(s, p): q = p - A(0, s.nk - .062, -.030); return np.linalg.norm(q, axis=1), np.arctan2(q[:, 0], q[:, 2])
    def neckline(s, drop=0., wide=0., vee=0.):
        """f(p) - height is how far a point of the cloth is from the opening round the neck (negative = inside it, so no cloth). drop: deeper in front, square with `wide`, pointed with `vee`"""
        R = .090 if s.w == 'm' else .079
        def f(p):
            m, a = s.around(p); x = np.abs(p[:, 0]); y = p[:, 1]; c = R - m + (0 if wide or vee else drop * ss(1.2, .2, np.abs(a))); low = s.nk - (.125 if s.w == 'm' else .110) - drop
            if wide: c = np.maximum(c, np.where(p[:, 2] > 0, np.minimum(wide - x, y - low), -1))
            if vee: c = np.maximum(c, np.where(p[:, 2] > 0, (vee * (y - low) / (drop + .035) - x) * .8, -1))
            return y - np.maximum(c, y - s.nk + .012)
        return f
    def garment(s, low, reach, loose=.012, neck=None, blouse=0., seed=0., bell=0., cut=None, k=1, folds=.0035, hem=True):
        """shirt, coat or bodice: from the neck to `low`, along the arm to `reach` metres"""
        neck = neck or s.neckline(); tt = s.L1 + s.L2
        def fn(p):
            t, on = s.arm(p); a = np.arctan2(p[:, 0], p[:, 2]); L = np.full(len(p), loose)
            el = np.exp(-((t - s.L1) / .075) ** 2); wr = np.exp(-((t - min(reach, tt)) / .06) ** 2); phase = noise(p, 9, 2, 5 + int(seed)) * 6
            L = L + on * (folds * 1.5 * el * np.sin(t * 190 + phase) + folds * wr * np.sin(t * 230 + phase * 1.3) + bell * ss(reach - .16, reach, t)) + .004 * on
            up = np.clip((p[:, 1] - low) / .16, 0, 1); L = L + ~on * (blouse * np.sin(np.pi * np.clip(up * .9 + .12, 0, 1)) + folds * ss(.9, .0, up) * np.sin(a * 13 + phase))
            c = np.where(on, t - reach, low - p[:, 1]); c = np.maximum(c, (p[:, 1] - neck(p)) * .9)
            if cut is not None: c = np.maximum(c, cut(p, t, on))
            d = smax(s.soft(p, k) - L, c, .006)
            return np.minimum(d, np.hypot(s.soft(p, k) - loose - .001, (p[:, 1] - neck(p)) * .9 + .004) - .0060) if hem else d
        return fn
    def top(s, name, paint, fn, low, reach, tris=2200, vox=.0062, relief=None, **k):
        r = 1. if reach > .02 else .4; x = min(s.a0[0] + reach * .74 + .09, .70); q = Piece(name, paint, s.skin, fn, (-x, min(low, s.a1[1] - .25 * r) - .02, -.24), (x, s.nk + .02, .27), vox, tris, None, relief, **k); q.solo = True; return q
    def legs(s, name, paint, low=.10, high=None, loose=.012, tris=1700, relief=None, folds=.004, blouse=0., k=1, **o):
        high = high or s.hip + .10
        def fn(p):
            y = p[:, 1]; a = np.arctan2(p[:, 0], p[:, 2]); ph = noise(p, 8, 2, 11) * 6; kn = np.exp(-((y - s.J['shinL'][1] + .02) / .07) ** 2); an = np.exp(-((y - low - .03) / .06) ** 2); L = loose + folds * (kn + an) * np.sin(y * 170 + ph) + blouse * np.exp(-((y - low - .07) / .06) ** 2); return smax(s.soft(p, k) - L, np.maximum(np.maximum(low - y, y - high), np.abs(p[:, 0]) - .36), .006)
        return Piece(name, paint, s.skin, fn, (-.30, low - .02, -.20), (.30, high + .02, .22), .0066, tris, None, relief, **o)
    def shoes(s, name, paint, high=.13, loose=.008, tris=1500, sole='2a1d14', turn=0., heel=0., relief=None):
        """shoes or boots: smooth over the toes, on a sole, with a turned top"""
        J = s.J; c = hexc(sole); a = J['footL']; t = J['toeL']; d = norm(A(t[0] - a[0], 0, t[2] - a[2]))
        def foot(p): q = np.column_stack([np.abs(p[:, 0]) - a[0], p[:, 1], p[:, 2] - a[2]]); z = q @ d; x = q @ A(d[2], 0, -d[0]); return x, q[:, 1], z
        def fn(p):
            x, y, z = foot(p); e = smin(s.soft(p, 1) - loose, ell(np.column_stack([x - .004, y - .036, z - .155]), (.049, .040, .082)), .03); e = smax(e, y - high, .004)
            if turn: e = np.minimum(e, smax(np.abs(s.soft(p, 1) - loose - .008) - .0065, np.maximum(high - turn - y, y - high - .003), .005))
            w = np.maximum(ell(np.column_stack([x - .003, y * 0, z - .085]), (.055, 1, .155)), 0 * x); return np.minimum(smax(e, .010 - y, .003), smax(w, np.maximum(-y + .001, y - .017 - heel * ss(.03, -.02, z)), .003))
        def pt(x): r = list(paint(x)); k = ss(.018, .014, x['p'][:, 1]); r[0] = mixc(np.broadcast_to(r[0], (len(k), 3)), c * (.8 + .4 * noise(x['p'], 40, 2, 3))[:, None], k); return r
        return Piece(name, pt, s.skin, fn, (-.27, -.004, -.16), (.27, high + .02, .29), .0056, tris, None, relief)

    # ---------- cloth that hangs ----------
    def hang(s, loose, flare, y0, y1, folds, amp, seed=0., front=0.):
        """(angle, height) -> how far out. Cloth falls from its widest place and never back in"""
        key = (loose, y0, y1)
        if key not in s.maps:
            Y = np.linspace(y0, y1, 30); T = np.linspace(-np.pi, np.pi, 73); M = np.stack([s.ring(y, T, loose) for y in Y]); M = nd.gaussian_filter(M, (0, 1.6), mode='wrap')
            for i in range(1, len(Y)): M[i] = np.maximum(M[i], M[i - 1] - .10 * (Y[i - 1] - Y[i]))
            s.maps[key] = nd.gaussian_filter(M, (1.2, 0), mode='nearest')
        M = s.maps[key]
        def R(th, y):
            v = np.clip((y0 - y) / (y0 - y1), -.2, 1.2); up = np.minimum(v, 0); v = np.maximum(v, 0); t = (np.mod(th + np.pi, 2 * np.pi)) / (2 * np.pi) * 72; w = np.clip(v, 0, 1) * 29; r = nd.map_coordinates(M, [w, t], order=1, mode='nearest'); f = np.sin(th * folds + seed + .5 * np.sin(th * 2 + seed)) + .38 * np.sin(th * (2 * folds + 1) + 1.7 * seed); return r + flare * v ** .85 + amp * f * np.clip(v * 1.5, 0, 1) ** 1.1 + front * v * np.maximum(np.cos(th), 0) ** 3
        return R
    def skirt(s, name, paint, y0, y1, loose=.012, flare=.10, folds=9, amp=.014, a0=None, a1=None, lift=0., seed=0., res=(97, 18), thick=.007, relief=None, density=1., hem=None, taper=0., front=0., group=None, over=False):
        """hangs on the simulated bones. a0, a1: only between these two angles, 0 = in front. over: lies on the skirt made just before and shares its folds"""
        R = s.under if over else s.hang(loose, flare, y0, y1, folds, amp, seed, front); s.under = R; shut = a0 is None; rows = [s.J[f'skirt0_{j}'][1] for j in range(3)]
        def ay(u, v): y = y0 + (y1 - y0) * v; y = y if hem is None else y + hem(u) * v; th = u * 2 * np.pi if shut else a0 + (a1 - a0) * (.5 + (u - .5) * (1 + taper * (v - 1))); return th, y
        def fn(u, v): th, y = ay(np.asarray(u, float), np.asarray(v, float)); r = R(th, y) + lift; return np.stack([np.sin(th) * r, y, np.cos(th) * r], 1)
        names = [f'skirt{i}_{j}' for i in range(8) for j in range(3)] + ['pelvis']
        def hold(th, y):
            q = th; t = np.mod(th / (2 * np.pi), 1) * 8; i = np.floor(t).astype(int); g = t - i; g = g * g * (3 - 2 * g) * .5 + g * .5; w = np.clip((rows[0] - y) / (rows[0] - rows[1]), 0, 2); W = np.zeros((len(q), 25)); r = np.arange(len(q)); up = ss(rows[0] - .02, rows[0] + .05, y)
            for j in range(3):
                h = np.clip(1 - np.abs(w - j), 0, 1) * (1 - up); np.add.at(W, (r, (i % 8) * 3 + j), h * (1 - g)); np.add.at(W, (r, ((i + 1) % 8) * 3 + j), h * g)
            W[:, 24] = up; return names, W
        def spot(th, y, out=0.):
            """a place on the cloth and the way out, for whatever is sewn on there"""
            at = lambda a, b: (lambda r: A(np.sin(a) * r, b, np.cos(a) * r))(R(A(a), A(b))[0] + lift); n = norm(np.cross(at(th + .06, y) - at(th - .06, y), at(th, y + .01) - at(th, y - .01))); return at(th, y) + n * out, n
        # what is sewn on moves with the cloth below it: give it .cling in place of a bone
        p = Piece(name, paint, lambda q: hold(*ay(q[:, 0], q[:, 1])), sheet=fn, res=res, closed=shut, thick=thick, relief=relief, density=density, flip=True); p.cling = lambda x: hold(np.arctan2(x[:, 0], x[:, 2]), x[:, 1]); p.spot = spot; p.group = group; return p

    # ---------- small things ----------
    def belt(s, name, y, w, paint, loose=.016, bone='pelvis', th=.005, k=1, tris=700, tilt=0., base=None):
        g = base or (lambda p: s.soft(p, k) - loose); q = Piece(name, paint, s.skin if bone is None else bone, lambda p: smax(np.abs(g(p) - th * .5) - th, np.maximum(np.abs(p[:, 1] - y - tilt * p[:, 0]) - w, np.abs(p[:, 0]) - .30), .003), (-.30, y - w - .03 - abs(tilt) * .2, -.22), (.30, y + w + .03 + abs(tilt) * .2, .30), .0052, tris); q.solo = .2; return q  # a hanging arm crosses the same height
    def on(s, x, y, loose=.012, back=False, k=1, base=None):
        """the point on the clothes straight in front of (x, y), and the way out"""
        g = base or (lambda p: s.soft(p, k) - loose); z = np.linspace(.32, 0, 200) * (-1 if back else 1); P = np.column_stack([np.full(200, x), np.full(200, y), z]); d = g(P); i = np.argmax(d < 0) if (d < 0).any() else 199; o = P[i]; return o, Piece.grad(g, o[None], .004)[0]
    def cuff(s, name, paint, t, w=.016, loose=.016, r=.006, tris=600):
        """a rolled edge round both arms, t metres from the shoulder"""
        def fn(p): a, on = s.arm(p); return np.where(on, smax(np.abs(s.soft(p) - loose) - r, np.abs(a - t) - w, .005), .05)
        x = s.a0[0] + t * .72; q = Piece(name, paint, s.skin, fn, (-x - .10, s.a0[1] - t * .85 - .09, -.12), (x + .10, s.a0[1] - t * .55 + .10, .13), .0048, tris); q.solo = .2; return q
    def scarf(s, name, paint, y=None, r=.030, R=.078, drop=.035, tris=900, knot=True, seed=0., tails=0.):
        """wound round the neck"""
        y = y or s.nk - .052; c = A(0, y, -.030); th = np.linspace(-np.pi, np.pi, 41); near = []
        for t in th: g = np.linspace(.02, .16, 141); e = s.soft(c + A(0, .012 - drop * .5 * (1 + np.cos(t)), 0) + np.outer(g, A(np.sin(t), 0, np.cos(t)))); near.append(g[np.argmax(e > 0)] if (e > 0).any() else .16)
        near = np.minimum(np.asarray(near), R + .045); near = (near + np.roll(near, 1) + np.roll(near, -1)) / 3; R = near[20]   # it lies on the neck, wherever that is
        def fn(p):
            q = p - c; a = np.arctan2(q[:, 0], q[:, 2]); h = np.hypot(q[:, 0], q[:, 2]); yy = q[:, 1] + drop * .5 * (1 + np.cos(a)) - .012; d = np.hypot(h - np.interp(a, th, near) - r * .45, yy * .82) - r - .004 * np.sin(a * 9 + yy * 90 + seed) - .003 * np.sin(yy * 260 + a * 2)
            if knot: d = smin(d, ell(q - A(.012, -drop - .004, R + .030), (.024, .022, .018)), .012)
            if tails:
                for sx, L in ((-1, tails), (1, tails * .8)): d = smin(d, smax(rbox(q - A(sx * .020 + .012, -drop - L * .5 - .01, R + .030 - .10 * tails), (.020, L * .5, .004), .006), 0 * h - 1, .001) - .0025 * np.sin(q[:, 0] * 300), .010)
            return d
        return Piece(name, paint, 'chest' if tails else self_neck, fn, (-.17, y - .10 - tails, -.18), (.17, y + .07, .17), .0055, tris)
    def collar(s, name, paint, wide=.055, gap=.0, loose=.021, stand=0., tris=800, notch=None, edge=0.):
        """lies round the neck, `wide` metres of it, open in front by `gap` at the lower edge. notch(angle) lengthens it"""
        n = s.neckline()
        def fn(p):
            r, a = s.around(p); R = .090 if s.w == 'm' else .079; w = wide + (notch(a) if notch else 0); low = r - R - w; d = smax(np.abs(s.soft(p, 1) - loose) - .0042, np.maximum(low, p[:, 1] - n(p) - .006 - stand), .004)
            return smax(d, (gap * np.clip((r - R) / wide, .12, 1) - np.abs(p[:, 0])) * (p[:, 2] > 0) - 9 * (p[:, 2] <= 0), .003) if gap else d
        return Piece(name, paint, s.skin, fn, (-.22, s.nk - .30, -.24), (.22, s.nk + .05 + stand, .22), .0050, tris)
    def frill(s, name, paint, neck, loose=.017, r=.0095, tris=900):
        """the turned edge of a blouse. Thick, because a thin one comes out torn, and with its folds only in the surface"""
        fn = lambda p: np.hypot(s.soft(p, 2) - loose + .001, (p[:, 1] - neck(p)) * .9 + .002) - r
        return Piece(name, paint, s.skin, fn, (-.17, s.nk - .24, -.20), (.17, s.nk + .04, .20), .0042, tris, None, lambda p: .0016 * np.sin(np.arctan2(p[:, 0], p[:, 2] + .03) * 34 + 2 * noise(p, 14, 2, 7)), cull=False)
    def crop(s, name, colour, hi, lo_, line_, thick=(.0045, .0075), tris=1300, seed=0, grey=0., group=None):
        """short hair, or the part of it that shows under a hat. line_: (angle from the front, lowest height above the eyes)"""
        cap = V.cap_of(s.head, s.f.head, line_, [(-.08, thick[0]), (-.02, thick[0] * 1.2), (.03, thick[1]), (.10, thick[1])]); b, h, l = hexc(colour), hexc(hi), hexc(lo_)
        def fn(p): q = np.column_stack([p[:, 0], p[:, 1] - s.eye, p[:, 2]]); a = np.arctan2(q[:, 0], q[:, 2] + .012); return cap(q) - .0016 * np.sin(a * 46 + 7 * noise(p, 26, 2, seed) + q[:, 1] * 40)
        def pt(x): p, n = x['p'], x['n']; st = noise(p * A(1, .22, 1), 210, 2, 4 + seed); k = np.clip(st * 1.3 - .3, 0, 1); c = mixc(np.broadcast_to(b, (len(p), 3)), h, k * .7); c = mixc(c, l, np.clip(ss(.1, .8, x['cav']) + .4 * ss(.1, -.6, n[:, 1]), 0, 1) * .8); return c, 0, .62, 0
        p = Piece(name, pt, 'head', fn, (-.12, s.eye - .13, -.14), (.12, s.eye + .16, .12), .0036, tris, edge=.004, density=1.3); p.group = group; return p
    def hatspace(s, p, tilt=(0., 0.), up=.036): c = A(0, s.eye + up, -.012); q = p - c; a, b = np.radians(tilt); y = q[:, 1] * np.cos(a) + q[:, 2] * np.sin(a); z = q[:, 2] * np.cos(a) - q[:, 1] * np.sin(a); x = q[:, 0] * np.cos(b) - y * np.sin(b); return np.column_stack([x, y * np.cos(b) + q[:, 0] * np.sin(b), z])


def _tri_(G, q): return figure._tri(G, q[:, 0], q[:, 1], q[:, 2])
self_neck = lambda p: (['chest', 'neck'], (lambda w: np.column_stack([1 - w, w]))(.45 * ss(-.06, .04, p[:, 1] - p[:, 1].mean())))
def grouped(g, *P):
    for p in P: p.group = g
    return list(P)
def hat(name, paint, fn, s, R=.24, up=.24, down=.10, vox=.005, tris=1500, relief=None, group='hat', **k): p = Piece(name, paint, 'head', fn, (-R, s.eye - down, -R - .02), (R, s.eye + up, R), vox, tris, None, relief, **k); p.group = group; return p
def buckle(name, o, n, paint, w=.022, h=.019, bone='pelvis', r=.0036): f = Frame(o, o + norm(n), (0, 1, 0)); return Piece(name, paint, bone, lambda p: np.minimum(np.abs(rbox(np.column_stack([p[:, 0], p[:, 1] * 0, p[:, 2]]), (w, 9, h), .006)) * 1. + np.maximum(np.abs(p[:, 1]) - r, 0) - r, seg(p, A(-w, 0, 0), A(w * .4, .002, 0), r * .8)), (-w - .01, -.01, -h - .01), (w + .01, .014, h + .01), .0022, 260, f, cull=False)
def button(name, pts, paint, bone, r=.0065): return Piece(name, paint, bone, lambda p: np.min([sphere(p - o, r) for o in pts], axis=0), np.min(pts, 0) - r * 2, np.max(pts, 0) + r * 2, .0026, 46 * len(pts), density=1.2, cull=False)
def bag(name, o, n, size, paint, bone='pelvis', tris=520, flap=True):
    """a pouch hanging from the belt"""
    f = Frame(o, o + A(0, 1, 0), n); w, h, d = size
    def fn(p): b = rbox(p - A(0, -h, d * .7), (w * (1 + .10 * np.sin(p[:, 1] * 60)).mean(), h, d * .8), min(d, w) * .62); return np.minimum(b, smax(rbox(p - A(0, -h * .55, d * .8), (w * 1.05, h * .55, d * .82), d * .5) - .002, -p[:, 1] - h * 1.05 - .5 * w * np.cos(p[:, 0] / w * 1.4), .002)) if flap else smin(ell(p - A(0, -h, d * .7), (w, h, d)), ell(p - A(0, -h * .1, d * .5), (w * .35, h * .25, d * .4)), .02)
    return Piece(name, paint, bone, fn, (-w * 1.5, -h * 2.4, -d), (w * 1.5, h * .5, d * 2.6), .0038, tris, f, density=1.1)
def stitched(base, at, c2=None, k=.7, own=False):
    """marks along a line: at(p) -> 0..1. own: p in the frame of the piece, for small things that have one"""
    def f(x): r = list(base(x)); r[0] = mixc(np.broadcast_to(r[0], (len(x['p']), 3)), hexc(c2 or '1d1512'), np.clip(at(x['l' if own else 'p']), 0, 1) * k); return r
    return f
def spots(base, c, n, amount=.5, f=16., seed=3, where=None):
    def g(x): r = list(base(x)); p = x['p']; k = ss(.60, .70, noise(p, f, 3, seed)) * amount * (1 if where is None else where(p)); r[0] = mixc(np.broadcast_to(r[0], (len(p), 3)), hexc(c), k); return r
    return g
plain = lambda c, **k: fabric(c, dye=False, **k)
wood = lambda c='8a5f38': (lambda x: (hexc(c) * (.72 + .5 * noise(x['p'] * A(1, 1, .12), 60, 3, 2))[:, None] * (1 - .5 * ss(.1, .8, x['cav']))[:, None], 0, .62, 0))
def straw(c=STRAW, s=.0075):
    b = hexc(c)
    def f(x): p = x['p']; r = np.hypot(p[:, 0], p[:, 2]); a = np.arctan2(p[:, 0], p[:, 2]); q = np.sin(r / s * np.pi) * np.sin(a * 60) * .5 + .5; n1 = noise(p, 30, 3, 2); return b * (.60 + .34 * q + .30 * n1)[:, None] * (1 - .45 * ss(.1, .8, x['cav']))[:, None], 0, .74, 0
    return f


# ---------- who they are ----------
def crewe():
    """the clerk: the Chancellor's blue, a white collar, spectacles, ink"""
    s = Stand('m'); P = []; add = lambda *x: P.extend(x); blue = '2b4f94'; W = s.waist; tt = s.L1 + s.L2; g = s.garment(W - .03, tt - .012, .017, s.neckline(.004), blouse=.012, bell=.012); ed = lambda p: ss(.012, .008, np.abs(p[:, 0])) * (p[:, 2] > 0)
    robe = spots(fabric(blue, accent=lambda x: ed(x['p']) * .55 + band(s.arm(x['p'])[0], tt - .034, tt - .020), accentc='1d2f5c', thread=lambda x: band(s.arm(x['p'])[0], tt - .043, tt - .039), dirt=.12), '16161f', 0, .9, 34, 5, lambda p: ss(tt - .06, tt - .02, s.arm(p)[0]) * (p[:, 0] < -.3)); add(s.top('robe', robe, g, W - .03, tt, 2600, relief=fold(15, .006)))
    add(s.skirt('gown', fabric(blue, accent=lambda x: band(x['uv'][:, 1], .955, .985) + ss(.012, .008, np.abs(x['p'][:, 0])) * (x['p'][:, 2] > 0) * .5, accentc='1d2f5c', dirt=.25), W + .012, .075, .020, .085, 11, .013, seed=.4, thick=.008)); add(s.belt('girdle', W + .002, .017, hide('4a2f22'), .024)); o, n = s.on(0, W + .002, .030); add(buckle('buckle', o, n, metal(base=GILT)))
    lin = plain(WHITE, dirt=0); add(s.collar('collar', lin, .060, .026, .027))
    o, n = s.on(-.085, W + .30, .024); add(Piece('badge', metal(base='dfe5ee', orn=lambda l: line(np.hypot(l[:, 0], l[:, 2]) - .012, .002)), 'chest', lambda p: np.minimum(np.maximum(np.hypot(p[:, 0], p[:, 2]) - .019, np.abs(p[:, 1]) - .004), np.hypot(np.hypot(p[:, 0], p[:, 2]) - .019, p[:, 1]) - .0036), (-.03, -.01, -.03), (.03, .012, .03), .0024, 420, Frame(o, o + n, (0, 1, 0)), cull=False))
    add(bag('case', *s.on(.125, W - .015, .030), (.026, .042, .020), hide('5a3a26'))); o, n = s.on(.125, W - .06, .055); add(Piece('inkhorn', hide('2b2220', shine=.4), 'pelvis', lambda p: smax(rcone(p, .015, .010, .055), -p[:, 1], .003), (-.03, -.02, -.03), (.03, .08, .03), .003, 240, Frame(o + A(.05, 0, -.01), o + A(.05, -.055, 0), (0, 0, 1)), cull=False))
    add(s.shoes('shoes', hide('2e2422'), .10, .008, 900)); add(s.crop('sides', '6d655e', '9b938a', '35302d', [(0, .10), (.9, .07), (1.05, .012), (1.2, -.030), (1.36, .010), (1.85, .010), (2.1, -.030), (2.5, -.066), (3.15, -.078)], (.004, .006)))
    def coif(p): q = s.hatspace(p, (-9, 0)); d = ell(q, (.0845, .100, .108)); d = np.maximum(d, -ell(q, (.079, .094, .102))); e = q[:, 1] - .026; r = np.hypot(np.hypot(q[:, 0] / .0845, q[:, 2] / .108) * .094 - .0935, q[:, 1] - .030) - .0085; return np.minimum(smax(d, -e, .003), r)
    add(hat('coif', fabric(BLACK, dye=False, dirt=0, rough=.95), coif, s, .13, .17, .04, .0038, 900, fold(40, .0016)))
    def spec(p):
        q = p - A(0, s.eye - .020, .1035); d = np.full(len(p), 9.)
        for g_ in (1, -1): h = np.hypot(q[:, 0] - g_ * .0265, q[:, 1]); zz = q[:, 2] + .55 * np.maximum(np.abs(q[:, 0]) - .016, 0); d = np.minimum(d, np.hypot(h - .0165, zz) - .0019)
        return np.minimum(d, seg(q, A(-.0105, .004, .002), A(.0105, .004, .002), .0021))
    add(Piece('spectacles', metal(base='b8894a', wear=.4), 'head', spec, (-.05, s.eye - .045, .07), (.05, s.eye + .005, .115), .0014, 700, cull=False, ao=.3, density=1.6)); return s, P


def harm():
    """the smith: rolled sleeves, a leather apron down to the knees, burn marks"""
    s = Stand('m', belly=.030); P = []; add = lambda *x: P.extend(x); W = s.waist; roll_ = s.L1 - .015; lin = 'cdbf9f'
    add(s.top('shirt', spots(fabric(lin, dirt=.2), '6b5640', 0, .35, 11), s.garment(W - .06, roll_, .020, s.neckline(.055, vee=.05), blouse=.010, folds=.0055), W - .06, roll_, 2200, relief=fold(16, .008))); add(s.cuff('rolls', fabric('bcae8f', dirt=.2), roll_ - .012, .022, .026, .011))
    add(s.legs('trousers', plain('6b5a47', dirt=.45), .16, None, .016, 1700, fold(14, .007), blouse=.014)); add(s.shoes('boots', hide('3b2a20'), .25, .012, 1700, turn=.03, heel=.006))
    lea = hide('7a4c2c', dark='21120b'); ed = lambda x: x; bibw = lambda y: .098 + .045 * ss(W + .27, W + .04, y); top_ = W + .268
    burn = lambda base: spots(spots(base, '2a1910', 0, .50, 46, 8), '96653c', 0, .30, 8, 2)
    def bib(p): return smax(np.abs(s.soft(p, 1) - .030) - .0045, np.maximum(np.maximum(np.abs(p[:, 0]) - bibw(p[:, 1]), p[:, 1] - top_), np.maximum(W - .05 - p[:, 1], .02 - p[:, 2])), .003)
    add(*grouped('apron', Piece('bib', stitched(burn(lea), lambda p: band(bibw(p[:, 1]) - np.abs(p[:, 0]), .007, .009, .0008) + band(top_ - p[:, 1], .007, .009, .0008), 'c9a878', .8), s.skin, bib, (-.17, W - .07, 0), (.17, top_ + .02, .26), .0054, 900, None, fold(12, .004))))
    def strap(p): q = np.abs(p[:, 0]); x = .086 + .014 * ss(top_, s.nk - .07, p[:, 1]) - .10 * np.maximum(-p[:, 2], 0); return smax(np.abs(s.soft(p, 1) - .027) - .0042, np.maximum(np.maximum(np.abs(q - x) - .012, p[:, 1] - s.nk + .040), np.maximum(top_ - .02 - p[:, 1] - 9 * (p[:, 2] < 0) * 1., np.where(p[:, 2] < 0, W + .02 - p[:, 1], -1))), .003)
    add(*grouped('apron', Piece('straps', hide('5b3822'), s.skin, strap, (-.13, W, -.22), (.13, s.nk, .22), .005, 800), s.belt('string', W + .012, .012, hide('4f301e'), .030, None), s.skirt('lap', stitched(burn(lea), lambda p: 0 * p[:, 0], None), W + .02, .47, .036, .085, 5, .006, -1.18, 1.18, seed=1., res=(49, 18), thick=.009, taper=-.10, relief=lambda q, p=None: .003 * noise(np.column_stack([q[:, 0] * 3, q[:, 1] * 3, 0 * q[:, 0]]), 3., 3, 2))))
    for sx in (-1, 1): o, n = s.on(sx * .075, top_ - .016, .034); add(*grouped('apron', buckle(f'ring{sx}', o, n, metal(base=IRON), .013, .012, 'chest', .003)))
    o, n = s.on(.02, W - .16, .048); add(*grouped('apron', Piece('pocket', hide('6a4026'), 'skirt0_0', lambda p: rbox(p - A(0, 0, 0), (.062, .046, .006), .006), (-.08, -.06, -.02), (.08, .06, .02), .0045, 260, Frame(o, o + A(0, 1, .12), n))))
    add(s.scarf('neckcloth', plain('8c3b26', dirt=.0), r=.020, R=.076, drop=.030, tails=.05)); t = s.L1 + s.L2 - .045
    def brace(p): a, on = s.arm(p); return np.where(on & (p[:, 0] < 0), smax(np.abs(s.soft(p) - .003) - .0045, np.abs(a - t) - .034, .003), .05)
    add(Piece('brace', hide('4a2d1d', orn=None), s.skin, brace, (-.62, 1.02, -.08), (-.42, 1.25, .10), .0042, 500)); return s, P


def nell():
    """the tailor: her own best work, a measure round the neck and pins on the wrist"""
    s = Stand('f'); P = []; add = lambda *x: P.extend(x); W = s.waist + .015; plum, gold = '6d2f4c', 'd19a35'; tt = s.L1 + s.L2
    ch = s.garment(W + .02, tt - .014, .009, s.neckline(-.004), folds=.004, bell=.004); add(s.top('chemise', plain(gold, dirt=0, accent=lambda x: band(s.arm(x['p'])[0], tt - .030, tt - .016), accentc='7c4a18'), ch, W + .02, tt, 2100, relief=fold(20, .006)))
    nl = s.neckline(.088, .075); bd = s.garment(W - .035, .085, .016, nl, folds=.0012); lace = lambda p: (np.abs(p[:, 0]) < .030) * (p[:, 2] > 0) * (p[:, 1] < s.nk - .165)
    zig = lambda p: np.maximum(ss(.0034, .0020, np.abs(np.abs(p[:, 0]) - np.abs(np.mod(p[:, 1] / .034, 1) - .5) * .044)), ss(.004, .0025, np.abs(np.abs(p[:, 0]) - .026))) * lace(p)
    add(s.top('bodice', fabric(plum, accent=lambda x: lace(x['p']) * .85, accentc='3d1a2c', thread=lambda x: np.maximum(zig(x['p']), band(nl(x['p']) - x['p'][:, 1], .006, .012) * (x['p'][:, 2] > -.03)), dirt=0), bd, W - .035, .085, 1500, relief=lambda p: .0022 * zig(p) + fold(26, .0022)(p))); add(s.cuff('capsleeve', fabric(plum, thread=lambda x: x['edge'] * 0, dirt=0), .080, .010, .020, .007))
    add(s.skirt('skirt', fabric(plum, accent=lambda x: band(x['uv'][:, 1], .90, .925) + band(x['uv'][:, 1], .945, .955), accentc=gold, dirt=.2), W, .045, .016, .155, 10, .017, seed=.8)); add(s.skirt('over', fabric('57243c', thread=lambda x: band(x['uv'][:, 1], .955, .975, .006), dirt=0, dye=True), W + .012, .62, .022, .10, 7, .012, .42, 2 * np.pi - .42, lift=.004, seed=2.1, res=(73, 14), hem=lambda u: .10 * np.cos((u - .5) * 2 * np.pi)))
    add(s.belt('waistband', W + .006, .013, hide('38211a'), .020)); add(s.shoes('shoes', hide('3f2620'), .085, .006, 1100))
    nk_ = s.neckline(-.004)
    def mark(x): p = x['p']; return ss(.0016, .0008, np.abs(np.mod(p[:, 1], .012) - .006)) * (np.abs(np.abs(p[:, 0]) - .058) < .005)
    def tp(p): q = np.abs(p[:, 0]); e = p[:, 1] - nk_(p) + .004; k = ss(-.045, .015, p[:, 2]); d = np.minimum(np.where(p[:, 2] < .0, np.maximum(np.abs(e) - .0095, q - .078), 9), np.where(p[:, 2] > -.045, np.maximum(np.abs(q - .066) - .0095, e - .0095), 9)); low = np.where(p[:, 0] > 0, W + .09, W + .15); return smax(np.abs(s.soft(p, 1) - .020) - .0032, np.maximum(d, low - p[:, 1]), .002)
    add(Piece('tape', stitched(plain('e8d28a', dirt=0), lambda p: mark(dict(p=p)), '4a2f18', .9), s.skin, tp, (-.09, W + .06, -.16), (.09, s.nk, .20), .0042, 900, cull=False)); c = s.a2 - s.d2 * .038 + norm(A(.35, .6, .5)) * .040
    add(Piece('pins', plain('b3202a', dirt=0), 'foreL', lambda p: np.minimum(ell(p - c, (.021, .019, .021)), np.min([seg(p, c + norm(d) * .014, c + norm(d) * .034, .0013, .0022) for d in (A(.2, 1, .1), A(.9, .6, .3), A(-.3, .8, .7), A(.3, .5, 1.))], axis=0)), c - .045, c + .045, .0026, 520, cull=False)); t = tt - .038
    add(Piece('pinband', hide('3a2018'), s.skin, lambda p: (lambda a, on: np.where(on & (p[:, 0] > 0), smax(np.abs(s.soft(p) - .016) - .0035, np.abs(a - t) - .009, .002), .05))(*s.arm(p)), (.38, .90, -.08), (.56, 1.12, .11), .004, 260))
    o, n = s.on(.105, W - .02, .040); add(Piece('shears', metal(base='aab3bd'), 'skirt1_0', lambda p: np.minimum(np.min([np.hypot(np.hypot(p[:, 0] - g * .013, p[:, 1] - .016) - .012, p[:, 2]) - .0032 for g in (1, -1)], axis=0), np.min([rbox((p - A(0, -.055, 0)) @ np.array([[np.cos(g * .09), -np.sin(g * .09), 0], [np.sin(g * .09), np.cos(g * .09), 0], [0, 0, 1]]).T, (.0055, .055, .0022), .002) for g in (1, -1)], axis=0)), (-.035, -.125, -.012), (.035, .035, .012), .0026, 520, Frame(o, o + A(0, 1, .10), n), cull=False)); return s, P


def grete():
    """the herb woman: everything has pockets and everything is stained"""
    s = Stand('f', belly=.012); P = []; add = lambda *x: P.extend(x); W = s.waist + .02; sage, lin = '64764a', 'ddd1b2'; tt = s.L1 + s.L2; r = s.L1 + .10
    add(s.top('dress', fabric(sage, accent=lambda x: ss(.005, .003, np.abs(x['p'][:, 0])) * (x['p'][:, 2] > 0) * .7, accentc='38432a', dirt=.1), s.garment(W - .03, r, .018, s.neckline(.03, vee=.05), blouse=.008, folds=.005), W - .03, r, 2300, relief=fold(16, .007))); add(s.cuff('rolls', fabric('7a8c5c', dirt=.1), r - .010, .020, .024, .009))
    add(s.skirt('skirt', fabric(sage, accent=lambda x: band(x['uv'][:, 1], .955, .985), accentc='38432a', dirt=.45), W, .055, .020, .14, 9, .018, seed=1.3)); st = lambda b: spots(spots(b, '8f9a5a', 0, .40, 10, 4), 'a8707c', 0, .28, 14, 9)
    add(*grouped('apron', s.skirt('lap', st(plain(lin, accent=lambda x: band(x['uv'][:, 1], .93, .95, .006), accentc='b8a67e', dirt=.3)), W + .012, .30, a0=-1.15, a1=1.15, lift=.010, res=(57, 18), taper=-.08, over=True), s.belt('string', W + .010, .012, plain('cdbf9c', dirt=0), .028)))
    top_ = W + .20; w = lambda y: .088 + .02 * ss(top_, W, y); add(*grouped('apron', Piece('bib', st(plain(lin, dirt=0)), s.skin, lambda p: smax(np.abs(s.soft(p) - .026) - .0036, np.maximum(np.maximum(np.abs(p[:, 0]) - w(p[:, 1]), p[:, 1] - top_), np.maximum(W - .02 - p[:, 1], .02 - p[:, 2])), .003), (-.13, W - .04, 0), (.13, top_ + .02, .24), .005, 700, None, fold(18, .004))))
    for sx in (-1, 1):                                                                                                       # two pockets full of leaves
        o, n = s.on(sx * .085, W - .15, .050); o = o + n * .012; add(*grouped('apron', Piece(f'pocket{sx}', st(plain('cfc19c', dirt=0)), f'skirt{0 if sx > 0 else 0}_0', lambda p: rbox(p, (.044, .048, .010), .010), (-.06, -.065, -.02), (.06, .065, .025), .0045, 260, Frame(o, o + A(0, 1, .10), n)))); g = np.random.default_rng(5 + sx); tips = [(A(g.uniform(-.034, .034), .035, 0), A(g.uniform(-.05, .05), g.uniform(.075, .105), g.uniform(-.004, .030))) for _ in range(9)]
        add(*grouped('apron', Piece(f'leaves{sx}', plain('4f7a35' if sx > 0 else '7f9a4e', dirt=0), 'skirt0_0', lambda p, tips=tips: np.min([seg(p, a, b, .0022, .0060) for a, b in tips], axis=0), (-.07, .02, -.02), (.07, .125, .045), .0040, 700, Frame(o, o + A(0, 1, .10), n), cull=False)))
    add(Piece('shawl', plain('8b5a3c', accent=lambda x: ss(.45, .55, np.sin(x['p'][:, 0] * 120) * .5 + .5) * .35 + ss(.45, .55, np.sin(x['p'][:, 1] * 120) * .5 + .5) * .35, accentc='c59a5f', dirt=0), s.skin, lambda p: smax(np.abs(s.soft(p, 1) - .026 - .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11 + p[:, 1] * 30)) - .005, np.maximum(p[:, 1] - s.neckline(-.002)(p), np.maximum(s.nk - .27 + .55 * np.maximum(p[:, 2] + .02, 0) * 0 - p[:, 1] + .10 * ss(.0, .10, np.abs(p[:, 0])) * (p[:, 2] < 0) + .02, np.where(p[:, 2] > .02, .040 + .9 * np.maximum(s.nk - .12 - p[:, 1], 0) * 0 - np.abs(p[:, 0]) - 1.2 * np.maximum(p[:, 1] - s.nk + .13, 0), -1))), .004), (-.30, s.nk - .29, -.20), (.30, s.nk + .02, .20), .0058, 1500, None, fold(24, .004)))
    add(s.shoes('clogs', wood('7d5a3a'), .075, .008, 1100, heel=.006)); hl = [(0, .060), (.5, .054), (.9, .030), (1.1, .000), (1.25, -.022), (1.5, -.03), (1.9, .05), (3.15, .05)]
    add(s.crop('locks', 'a9a49b', 'dad5cb', '5f5a55', hl, (.006, .010), 900)); cap = V.cap_of(s.head, s.f.head, [(0, .073), (.5, .066), (.9, .046), (1.15, .020), (1.4, -.010), (1.8, -.045), (2.3, -.075), (3.15, -.090)], [(-.10, .012), (0, .016), (.05, .019), (.10, .017)])
    def ker(p): q = np.column_stack([p[:, 0], p[:, 1] - s.eye, p[:, 2]]); a = np.arctan2(q[:, 0], q[:, 2] + .012); d = cap(q) - .0018 * np.sin(q[:, 1] * 150 + 3 * np.abs(a)) * ss(.6, 1.6, np.abs(a)); d = smin(d, ell(q - A(0, -.052, -.098), (.022, .018, .016)), .012); return np.minimum(d, np.min([rbox((q - A(g * .026, -.092, -.100)) @ np.array([[np.cos(g * .4), np.sin(g * .4), 0], [-np.sin(g * .4), np.cos(g * .4), 0], [0, 0, 1]]), (.017, .040, .003), .004) for g in (1, -1)], axis=0))
    add(hat('kerchief', plain('d9c9a3', accent=lambda x: ss(.80, .88, noise(x['p'], 70, 1, 3)) * .8, accentc='9c4a3a', dirt=0), ker, s, .13, .17, .16, .0044, 1500, fold(30, .0024)))
    g = np.random.default_rng(3); o, n = s.on(-.13, W - .01, .045)
    for i, c in enumerate(('6d8a3c', 'a97fb0', 'd9c25a')):                                                                    # bunches hanging head down from the belt
        q = o + A(-.035 * (i - 1) - .02, 0, .012 * (1 - abs(i - 1))); T = [(A(0, .0, 0), A(g.uniform(-.026, .026), -g.uniform(.085, .125), g.uniform(-.012, .022))) for _ in range(8)]
        add(Piece(f'bunch{i}', stitched(plain('7a7f45', dirt=0), lambda p, y=q[1], c=c: ss(y - .062, y - .085, p[:, 1]), c, .9), 'skirt7_0', lambda p, T=T: np.minimum(np.min([seg(p, a, b, .0018, .0062) for a, b in T], axis=0), ell(p - A(0, -.022, 0), (.0085, .007, .0085))), q - A(.045, .14, .03), q + A(.045, .02, .04), .0040, 520, Frame(q, q + A(0, 1, 0), (0, 0, 1)), cull=False)); P[-1].lo, P[-1].hi = A(-.045, -.145, -.03), A(.045, .02, .04)
    return s, P


def jost():
    """maps: a coat for all weathers, worn by somebody who stays in"""
    s = Stand('m'); P = []; add = lambda *x: P.extend(x); W = s.waist; tt = s.L1 + s.L2; ochre = 'b07a2c'
    add(s.top('shirt', plain('ddd0b0', dirt=0), s.garment(W - .04, .06, .010, s.neckline(.05, vee=.05)), W - .04, .06, 700, relief=fold(16, .005))); gap = lambda p: .026 + .060 * ss(W + .10, s.nk - .13, p[:, 1])
    cut = lambda p, t, on: np.where(p[:, 2] > .02, gap(p) - np.abs(p[:, 0]), -1); edge = lambda p: band(np.abs(p[:, 0]) - gap(p), .010, .013, .001) * (p[:, 2] > .02) * (np.abs(p[:, 0]) < .13); coat = lambda dye=True: fabric(ochre, accent=lambda x: edge(x['p']) * .8 + ss(tt - .075, tt - .071, s.arm(x['p'])[0]) * .75, accentc='6a4318', dirt=.15, dye=dye)
    add(s.top('coat', coat(), s.garment(W - .02, tt - .016, .021, s.neckline(.0), blouse=.004, folds=.0045, bell=.010, cut=cut), W - .02, tt, 2600, relief=fold(15, .007)))
    add(s.skirt('tails', fabric(ochre, accent=lambda x: np.maximum(band(x['uv'][:, 0], .012, .020, .003), band(x['uv'][:, 0], .980, .988, .003)) * .8 + band(x['uv'][:, 1], .955, .968, .004) * .8, accentc='6a4318', dirt=.35), W + .010, .47, .027, .085, 7, .014, .26, 2 * np.pi - .26, seed=2.2, res=(89, 16), thick=.009))
    add(s.legs('breeches', plain('74624c', dirt=.35), .40, None, .014, 1100, fold(14, .006))); add(s.shoes('boots', hide('5a3a24'), .44, .012, 1800, turn=.055, heel=.010)); add(s.belt('belt', W + .004, .015, hide('5a3420'), .030)); o, n = s.on(.012, W + .004, .037); add(buckle('buckle', o, n, metal(base='b98a3c')))
    add(s.collar('lapels', fabric('8a5c1f', dirt=0), .050, .044, .028, notch=lambda a: .030 * np.exp(-((np.abs(a) - .55) / .4) ** 2))); add(s.scarf('scarf', plain('a8322a', accent=lambda x: band(np.mod(x['p'][:, 1] * 30, 1), .0, .16, .05) * (x['p'][:, 1] < s.nk - .12), accentc='e0c070', dirt=0), r=.024, R=.074, drop=.026, tails=.15))
    # the maps: four rolls in a carrier across the back
    c = A(.02, W + .20, -.235); ax = norm(A(-.52, .85, 0)); f = Frame(c, c + ax, (0, 0, 1)); rolls = [(-.036, .010, .33, 'e6d6ae'), (.012, -.012, .40, 'd7c08a'), (.040, .022, .27, 'efe3c4'), (-.006, .034, .31, 'cdb27c')]
    for i, (x, z, L, c_) in enumerate(rolls):
        def pap(x_, c_=c_, L=L, x=x, z=z): l = x_['l']; r = np.hypot(l[:, 0] - x, l[:, 2] - z); sp = np.abs(np.mod(r / .006 + np.arctan2(l[:, 0] - x, l[:, 2] - z) / 6.283, 1) - .5) * 2; top = ss(L - .004, L - .001, l[:, 1]); b = hexc(c_) * (.85 + .2 * noise(l, 40, 2, 1))[:, None]; return mixc(b, hexc('6e5528'), np.clip(top * ss(.45, .7, sp), 0, 1) * .8), 0, .85, 0
        add(*grouped('extra', Piece(f'roll{i}', pap, 'chest', lambda p, x=x, z=z, L=L: smax(np.hypot(p[:, 0] - x, p[:, 2] - z) - .021, np.maximum(-.12 - p[:, 1], p[:, 1] - L), .003), (x - .03, -.13, z - .03), (x + .03, L + .01, z + .03), .0055, 260, f, density=.9)))
    add(*grouped('extra', Piece('carrier', hide('6b4327'), 'chest', lambda p: np.minimum(smax(np.hypot(p[:, 0] - .002, (p[:, 2] - .010) * 1.15) - .066, np.maximum(-.20 - p[:, 1], p[:, 1] - .13), .010), np.min([np.hypot(np.hypot(p[:, 0] - .002, (p[:, 2] - .010) * 1.15) - .067, p[:, 1] - y) - .006 for y in (.12, -.14)], axis=0)), (-.08, -.22, -.06), (.08, .15, .08), .0062, 620, f)))
    d_ = norm(A(.62, .78, 0)); add(*grouped('extra', Piece('sling', hide('4a2c1a'), s.skin, lambda p: smax(np.abs(s.soft(p, 1) - .032) - .0042, np.maximum(np.abs((p[:, 0] * d_[1] - (p[:, 1] - W - .245) * d_[0]) * np.where(p[:, 2] > 0, 1, 1)) - .015, W + .02 - p[:, 1]), .003), (-.24, W, -.20), (.24, s.nk, .22), .0052, 800)))
    add(bag('satchel', *s.on(-.16, W - .03, .045), (.052, .062, .022), hide('7a5230'))); add(s.crop('hair', '6b4a30', '96704a', '35241a', [(0, .066), (.5, .06), (.9, .03), (1.05, .0), (1.2, -.034), (1.36, .008), (1.85, .006), (2.1, -.040), (2.5, -.082), (3.15, -.095)], (.006, .007), group='hat'))
    def hat_(p):
        q = s.hatspace(p, (-6, 5)); a = np.arctan2(q[:, 0], q[:, 2]); r = np.hypot(q[:, 0], q[:, 2]); up_ = .085 * ss(.10, .20, r) * np.exp(-((a - 1.35) / .75) ** 2) + .010 * np.sin(a * 2 + .4) * r / .2 - .02 * ss(.10, .2, r); crown = smax(ell(q - A(0, .004, 0), (.091, .128, .113)) + .010 * np.exp(-(q[:, 0] / .022) ** 2) * ss(.06, .12, q[:, 1]), .030 - q[:, 1], .006); return smin(crown, smax(np.abs(q[:, 1] - .034 - up_) - .0052, r - .190 - .012 * np.sin(a + 2), .004), .012)
    bnd = lambda p: (lambda q: ss(.004, .002, np.abs(q[:, 1] - .051) - .010) * (np.hypot(q[:, 0], q[:, 2]) < .118))(s.hatspace(p, (-6, 5))); add(hat('hat', spots(stitched(plain('5c4630', dirt=0, rough=.96), bnd, '8f2f28', .9), '3f2f20', 0, .3, 9), hat_, s, .22, .19, .05, .0052, 1500, fold(20, .003)))
    g = [(A(.085 + .010 * k, .055 + .012 * k, -.02 - .012 * k), A(.115 + .012 * k, .155 + .012 * k, -.10 - .035 * k)) for k in range(3)]; hs = A(0, s.eye + .036, -.012); add(hat('feather', plain('d8d2c0', accent=lambda x: ss(s.eye + .16, s.eye + .19, x['p'][:, 1]), accentc='39404a', dirt=0), lambda p: np.min([seg(p - hs, a, b, .003, .0095) for a, b in g], axis=0), s, .17, .24, -.05, .0044, 300, cull=False)); return s, P


def gerrit():
    """second-hand arms: wears the best of the stock all at once"""
    s = Stand('m', belly=.040); P = []; add = lambda *x: P.extend(x); W = s.waist; tt = s.L1 + s.L2; wine, cream = '7d2433', 'e2cf9e'
    slash = lambda p: (lambda t, on: on * ss(.35, .6, np.sin(np.arctan2(p[:, 2] + .012, p[:, 1] - 1.2 + .8 * (np.abs(p[:, 0]) - .3)) * 6)) * band(np.mod(t, .150), .030, .118, .012) * (t < s.L1 + .16) * (t > .02))(*s.arm(p)); q_ = lambda p: quilt(np.arctan2(p[:, 0], p[:, 2]) * .17, p[:, 1], .052, .0045)
    add(s.top('doublet', fabric(wine, accent=lambda x: slash(x['p']) + band(s.arm(x['p'])[0], tt - .034, tt - .018), accentc=cream, thread=lambda x: ss(.0024, .0012, np.abs(x['p'][:, 0])) * (x['p'][:, 2] > 0), dirt=.05), s.garment(W - .04, tt - .014, .019, s.neckline(.0), blouse=.004, folds=.003, bell=.004), W - .04, tt, 2600, relief=lambda p: q_(p) * (1 - s.arm(p)[1]) + .004 * slash(p) + fold(20, .003)(p)))
    pts = [s.on(0, y, .022)[0] for y in np.linspace(W + .05, s.nk - .15, 7)]; add(button('buttons', pts, metal(base=GILT), 'chest', .0085)); add(s.skirt('peplum', fabric(wine, accent=lambda x: band(x['uv'][:, 1], .86, .95, .01), accentc=cream, dirt=.1), W + .006, .80, .024, .055, 12, .009, .10, 2 * np.pi - .10, seed=.2, res=(97, 9), thick=.010))
    legc = lambda x: ss(-.2, .2, np.sin(np.arctan2(np.abs(x['p'][:, 0]) - .118, x['p'][:, 2]) * 7)); add(s.legs('hose', fabric('8f3a40', accent=legc, accentc=cream, dye=False, dirt=.25), .09, None, .007, 1500, fold(22, .003), .002)); add(s.shoes('shoes', hide('3a2018', orn=None), .125, .008, 1300, turn=.028))
    add(Piece('fur', fur('6a4a2e', 'c9a878', f=36.), s.skin, lambda p: (lambda r, a: smax(np.abs(s.soft(p, 1) - .030) - .016 - .006 * (noise(p, 60, 2, 3) - .5), np.maximum(r - .150 - .015 * np.cos(a), p[:, 1] - s.neckline()(p) - .014), .012))(*s.around(p)), (-.20, s.nk - .24, -.24), (.20, s.nk + .05, .20), .0062, 1300, None, lambda p: fur_relief(p, 34, .006)))
    add(s.belt('belt', W - .010, .021, hide('4a2a1a', orn=lambda l: ss(.004, .002, np.hypot(np.mod(np.arctan2(l[:, 0], l[:, 2]) * .17, .034) - .017, l[:, 1] - W + .010))), .030)); o, n = s.on(0, W - .010, .037); add(buckle('buckle', o, n, metal(base=GILT), .030, .026))
    for i, x in enumerate((-.135, -.105)):                                                                                   # two knives he would like to sell
        o, n = s.on(x, W - .015, .044); f = Frame(o, o + A(-.10, 1, .06), n); add(Piece(f'sheath{i}', hide('2d3a3a' if i else '5b2a1c'), 'skirt7_0', lambda p, L=.17 - .03 * i: smax(rbox(p - A(0, -L / 2, 0), (.013, L / 2, .005), .005) - .002 * ss(-L * .75, -L, p[:, 1]), -9 + 0 * p[:, 0], .001), (-.025, -.20, -.015), (.025, .01, .015), .0036, 220, f, cull=False), Piece(f'handle{i}', metal(base='c9a24a' if i else 'cfd4da'), 'skirt7_0', lambda p: np.minimum(seg(p, A(0, 0, 0), A(0, .062, 0), .0068, .0078), np.minimum(rbox(p - A(0, .002, 0), (.022, .0045, .006), .003), sphere(p - A(0, .070, 0), .0105))), (-.03, -.012, -.014), (.03, .085, .014), .0032, 260, f, cull=False))
    add(bag('purse', *s.on(.12, W - .020, .042), (.034, .040, .024), hide('8a5a2c'), flap=False)); add(s.crop('hair', '5a3a22', '8b6038', '2a1a10', [(0, .066), (.5, .06), (.9, .03), (1.05, .0), (1.2, -.030), (1.36, .008), (1.85, .006), (2.1, -.030), (2.5, -.070), (3.15, -.080)], (.006, .007), group='hat'))
    def cap(p): q = s.hatspace(p, (-8, 12)); a = np.arctan2(q[:, 0], q[:, 2]); r = np.hypot(q[:, 0], q[:, 2] * .92); d = ell(q - A(.012, .062, -.006), (.126, .044, .134)) - .0045 * np.sin(a * 11) * ss(.05, .11, r); d = smin(d, smax(np.abs(np.hypot(q[:, 0] / .0885, q[:, 2] / .112) - 1) * .098 - .008, np.abs(q[:, 1] - .046) - .016, .004), .012); return np.maximum(d, -ell(q, (.076, .070, .100)))
    add(hat('cap', plain('2e4a52', dirt=0, rough=.97), cap, s, .19, .17, .02, .0052, 1100, fold(24, .003))); hs = A(0, s.eye + .036, -.012); F = [(A(.092, .060, .02), A(.150, .115, -.03), .006, .014), (A(.150, .115, -.03), A(.165, .145, -.115), .014, .010), (A(.165, .145, -.115), A(.150, .130, -.165), .010, .003)]; add(hat('plume', plain('e0b04a', accent=lambda x: ss(.4, .8, np.sin(x['p'][:, 2] * 260 + x['p'][:, 1] * 160) * .5 + .5) * .4, accentc='9a5a1c', dirt=0), lambda p: np.min([seg(p - hs, a, b, r0, r1) for a, b, r0, r1 in F], axis=0), s, .19, .22, .0, .0048, 420, cull=False)); return s, P


def alys():
    """from the barley farm: her good blue dress, and an apron because there is always something"""
    s = Stand('f'); P = []; add = lambda *x: P.extend(x); W = s.waist + .02; blue, lin = '6f93b4', 'e4d9bd'; r = s.L1 + .135
    add(s.top('chemise', plain(lin, dirt=.05), s.garment(W, r, .013, s.neckline(.012), folds=.005), W, r, 1900, relief=fold(18, .006))); add(s.cuff('rolls', plain('d8ccab', dirt=0), r - .008, .014, .019, .009)); add(s.frill('frill', plain('efe5ca', dirt=0), s.neckline(.012), .013)); nl = s.neckline(.075, .062); lac = lambda p: (p[:, 2] > 0) * np.maximum(ss(.0024, .0012, np.abs(np.abs(p[:, 0]) - .012 + .012 * np.abs(np.mod(p[:, 1] / .026, 1) - .5) * 2)), 0) * (np.abs(p[:, 0]) < .014)
    add(s.top('bodice', fabric(blue, accent=lambda x: np.maximum(lac(x['p']), band(nl(x['p']) - x['p'][:, 1], .006, .014) * (x['p'][:, 2] > -.05)), accentc='f0e6cf', dirt=0), s.garment(W - .03, .020, .018, nl, folds=.0015), W - .03, .02, 1300, relief=lambda p: .002 * lac(p) + fold(24, .0026)(p)))
    fl = lambda uv: ss(.0060, .0035, np.hypot((np.mod(uv[:, 0] * 46 + .5 * np.mod(np.floor(uv[:, 1] * 30), 2), 1) - .5) * .034, (np.mod(uv[:, 1] * 30, 1) - .5) * .030)); add(s.skirt('skirt', fabric(blue, accent=lambda x: fl(x['uv']) * .55 + band(x['uv'][:, 1], .955, .985), accentc='e9efe9', dirt=.35), W, .055, .016, .150, 10, .017, seed=2.6))
    add(*grouped('apron', s.skirt('lap', plain(lin, accent=lambda x: np.maximum(band(x['uv'][:, 1], .90, .915, .004), band(x['uv'][:, 1], .935, .95, .004)), accentc='a8443a', dirt=.25), W + .012, .26, a0=-.92, a1=.92, lift=.010, res=(49, 18), taper=-.10, over=True), s.belt('string', W + .010, .013, plain('ded2b2', dirt=0), .025)))
    o, n = s.on(0, W + .01, .03, True); add(*grouped('apron', Piece('bow', plain('ded2b2', dirt=0), 'pelvis', lambda p: np.min([smax(np.abs(ell(p - A(g * .034, .006, .006), (.034, .021, .014))) - .003, -1 + 0 * p[:, 0], .001) for g in (1, -1)] + [ell(p - A(0, 0, .008), (.012, .012, .010))] + [seg(p, A(0, 0, .006), A(g * .030, -.16, .020), .0055, .010) for g in (1, -1)], axis=0), (-.08, -.19, -.02), (.08, .04, .04), .0044, 520, Frame(o, o + A(0, 1, 0), n), cull=False)))
    add(Piece('shawl', plain('c9b48c', accent=lambda x: ss(.5, .7, np.sin(x['p'][:, 1] * 170) * .5 + .5) * .30, accentc='8f7347', dirt=0), s.skin, lambda p: smax(np.abs(s.soft(p, 1) - .027 - .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13 + p[:, 1] * 26)) - .005, np.maximum(p[:, 1] - s.neckline(-.004)(p) - .004, np.maximum(s.nk - .24 - .06 * ss(.0, .10, np.abs(p[:, 0])) * (p[:, 2] < 0) * -1 - p[:, 1], np.where(p[:, 2] > .02, .030 + .55 * np.maximum(p[:, 1] - s.nk + .24, 0) * .4 - np.abs(p[:, 0]), -1))), .004), (-.30, s.nk - .27, -.20), (.30, s.nk + .02, .20), .0058, 1500, None, fold(24, .004))); o, n = s.on(.0, s.nk - .175, .030)
    add(Piece('knot', plain('bfa97e', dirt=0), 'chest', lambda p: np.minimum(ell(p, (.030, .020, .016)), np.min([seg(p, A(0, 0, .004), A(g * .032, -.085, .010), .010, .014) for g in (1, -1)], axis=0)), (-.06, -.11, -.03), (.06, .03, .04), .0050, 420, Frame(o, o + A(0, 1, 0), n), cull=False)); add(s.shoes('shoes', hide('6a4a30'), .085, .006, 1000)); return s, P


def ansel():
    """the gate: the town pays for the helmet, the rest is his"""
    s = Stand('m'); P = []; add = lambda *x: P.extend(x); W = s.waist; tt = s.L1 + s.L2; red, cream = 'a8352c', 'e4d6b2'; col_ = lambda p: np.mod(np.arctan2(p[:, 0], p[:, 2]) * 17 / np.pi, 1); q_ = lambda p: (lambda t, on: np.where(on, np.abs(np.sin(np.arctan2(p[:, 2] + .012, p[:, 1] - 1.2 + .8 * (np.abs(p[:, 0]) - .3)) * 5)), np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13))) ** .5 * .0060)(*s.arm(p))
    add(s.top('gambeson', plain('b9a67c', dirt=.2), s.garment(W - .04, tt - .010, .022, s.neckline(-.004), blouse=.003, folds=.003), W - .04, tt, 2100, relief=lambda p: q_(p) + fold(18, .003)(p))); sk = s.skirt('skirts', plain('b9a67c', accent=lambda x: ss(.32, .12, np.abs(np.mod(x['uv'][:, 0] * 26, 1) - .5)) * 0, dirt=.35), W + .006, .66, .026, .045, 13, .006, .06, 2 * np.pi - .06, seed=.5, res=(97, 10), thick=.012, relief=lambda q, p=None: .006 * np.abs(np.sin(q[:, 0] * 26 * np.pi)) ** .5); sk.cull = False; add(sk)  # the tabard over it moves, so nothing may be missing underneath
    half = lambda x: ss(-.002, .002, x['p'][:, 0]); ring_ = lambda l: line(np.hypot(l[:, 0], l[:, 1] - W - .235) - .046, .006, .002) * (l[:, 2] > 0); post = lambda l: (np.abs(l[:, 0]) < .0075) * (np.abs(l[:, 1] - W - .235) < .085) * (l[:, 2] > 0) + (np.abs(l[:, 1] - W - .275) < .0065) * (np.abs(l[:, 0]) < .062) * (l[:, 2] > 0); dev = lambda x: np.clip(ring_(x['p']) + post(x['p']), 0, 1)
    def tab(x): r = list(fabric(red, dirt=.05)(x)); k = half(x); c = r[0]; lin_ = hexc(cream) * (.86 + .2 * noise(x['p'], 5, 3, 1))[:, None] * (1 - .45 * ss(.08, .8, x['cav']))[:, None]; c = mixc(c, lin_, k); d = dev(x); c = mixc(c, np.where((k > .5)[:, None], hexc(red), hexc(cream)) * .95, d); r[0] = c; r[4] = np.asarray(r[4]) * (1 - k) * (1 - d) + 0 * k; return r
    add(s.top('tabard', tab, s.garment(W - .03, .010, .031, s.neckline(.012), folds=.003, cut=lambda p, t, on: np.abs(p[:, 0]) - .168 - .02 * ss(W + .1, W + .3, p[:, 1])), W - .03, .010, 1300, relief=fold(15, .005)))
    def tabs(x): r = list(fabric(red, dirt=.3)(x)); k = half(x); lin_ = hexc(cream) * (.86 + .2 * noise(x['p'], 5, 3, 1))[:, None]; h_ = band(x['uv'][:, 1], .90, .95, .006); r[0] = mixc(mixc(r[0], lin_, k), np.where((k > .5)[:, None], hexc(red), hexc(cream)), h_); r[4] = np.asarray(r[4]) * (1 - k) * (1 - h_); return r
    add(s.skirt('front', tabs, W + .008, .53, .036, .060, 5, .010, -.80, .80, seed=.9, res=(41, 14), thick=.007), s.skirt('rear', tabs, W + .008, .53, .036, .060, 5, .010, np.pi - .80, np.pi + .80, seed=2.9, res=(41, 14), thick=.007)); add(s.belt('belt', W + .004, .019, hide('3b2418'), .042)); o, n = s.on(0, W + .004, .049); add(buckle('buckle', o, n, metal(base=IRON), .026, .024))
    add(s.legs('hose', plain('5a5146', dirt=.45), .30, None, .010, 1000, fold(18, .004))); add(s.shoes('boots', hide('43291a'), .37, .012, 1700, turn=.040, heel=.010))
    def coif(p):                                                                                                              # mail over head and shoulders
        q = np.column_stack([p[:, 0], p[:, 1] - s.eye, p[:, 2]]); a = np.arctan2(np.abs(q[:, 0]), q[:, 2] + .012); face = np.hypot(q[:, 0] / .058, (q[:, 1] + .030) / .088); d = np.minimum(s.soft(p, 1), s.head(p) + .001) - .012; d = smin(d, s.soft(p, 1) - .040, .02); r = np.hypot(p[:, 0], p[:, 2] + .03); return smax(smax(d, r - .155 - .35 * np.maximum(s.nk - p[:, 1], 0) * 0, .006), np.where(q[:, 2] > .0, (1 - face) * .06, -1), .004)
    add(Piece('coif', mail('8b929b'), s.skin, lambda p: np.maximum(np.maximum(coif(p), p[:, 1] - s.eye - .075), s.nk - .125 - .35 * np.abs(p[:, 2]) * 0 - p[:, 1]), (-.19, s.nk - .15, -.21), (.19, s.eye + .09, .16), .0056, 2000, None, lambda p: rings(np.arctan2(p[:, 0], p[:, 2] + .03) * .11, p[:, 1], .0115)))
    def ket(p): q = s.hatspace(p, (-5, 0)); r = np.hypot(q[:, 0] / .96, q[:, 2]); crown = smax(ell(q - A(0, .012, 0), (.099, .118, .119)) - .003 * np.exp(-(q[:, 0] / .005) ** 2), .030 - q[:, 1], .004); br = smax(np.abs(q[:, 1] - .034 + .42 * np.maximum(r - .100, 0)) - .0036, r - .180, .003); return np.minimum(np.minimum(smin(crown, br, .008), np.hypot(r - .180, q[:, 1] - .034 + .42 * .080) - .0052), np.hypot(np.hypot(q[:, 0] / .099, q[:, 2] / .119) * .11 - .1105, q[:, 1] - .046) - .0045)
    add(hat('kettle', metal(base='97a1ad', rough=.36, orn=lambda l: 0 * l[:, 0]), ket, s, .20, .17, .02, .0050, 1600)); add(bag('pouch', *s.on(.14, W - .015, .050), (.030, .036, .018), hide('6a4630'))); return s, P


def berta():
    """the landlady: sleeves up, a towel on the shoulder, the keys to everything"""
    s = Stand('f', belly=.030); P = []; add = lambda *x: P.extend(x); W = s.waist + .02; rust, lin = '9c4a2c', 'e8ddc3'; r = s.L1 - .010
    add(s.top('chemise', plain(lin, dirt=0), s.garment(W, r, .017, s.neckline(.006), folds=.006, bell=.010), W, r, 1800, relief=fold(18, .007))); add(s.cuff('rolls', plain('dccfae', dirt=0), r - .010, .020, .028, .012)); add(s.frill('frill', plain('f0e6cc', dirt=0), s.neckline(.006), .018)); nl = s.neckline(.080, .070); lac = lambda p: (p[:, 2] > 0) * ss(.0030, .0016, np.abs(np.abs(p[:, 0]) - np.abs(np.mod(p[:, 1] / .036, 1) - .5) * .036)) * (np.abs(p[:, 0]) < .021) * (p[:, 1] > W + .06)
    add(s.top('bodice', fabric(rust, accent=lambda x: np.maximum(lac(x['p']), band(nl(x['p']) - x['p'][:, 1], .006, .013) * (x['p'][:, 2] > -.05)), accentc='e9c983', dirt=0), s.garment(W - .03, .030, .024, nl, folds=.0018), W - .03, .03, 1400, relief=lambda p: .0024 * lac(p) + fold(22, .003)(p)))
    add(s.skirt('skirt', fabric(rust, accent=lambda x: band(x['uv'][:, 1], .92, .945), accentc='5c2517', dirt=.25), W, .060, .022, .150, 10, .018, seed=.6)); add(*grouped('apron', s.skirt('lap', spots(plain(lin, dirt=.15), 'c0906a', 0, .30, 9, 4), W + .012, .20, a0=-1.25, a1=1.25, lift=.011, res=(61, 18), taper=-.06, over=True), s.belt('string', W + .012, .014, plain('dccfae', dirt=0), .033)))
    top_ = W + .19; w = lambda y: .100 + .02 * ss(top_, W, y); add(*grouped('apron', Piece('bib', spots(plain(lin, dirt=0), 'c0906a', 0, .25, 12, 4), s.skin, lambda p: smax(np.abs(s.soft(p) - .034) - .0036, np.maximum(np.maximum(np.abs(p[:, 0]) - w(p[:, 1]), p[:, 1] - top_), np.maximum(W - .02 - p[:, 1], .02 - p[:, 2])), .003), (-.14, W - .04, 0), (.14, top_ + .02, .26), .005, 700, None, fold(18, .004))))
    def towel(p): x = p[:, 0] + .118; return smax(np.abs(s.soft(p, 1) - .046 - .0018 * np.sin(x * 210)) - .0060, np.maximum(np.maximum(np.abs(x) - .036, np.where(p[:, 2] > -.02, s.nk - .32, s.nk - .28) - p[:, 1]), p[:, 1] - s.nk + .02), .003)
    ow = grouped('extra', Piece('towel', plain('f0ead8', accent=lambda x: (lambda e: band(e, .022, .034) + band(e, .042, .048))(x['p'][:, 1] - np.where(x['p'][:, 2] > -.02, s.nk - .32, s.nk - .28)), accentc='4a6f9a', dirt=0), s.skin, towel, (-.17, s.nk - .35, -.22), (-.06, s.nk, .24), .0050, 700, cull=False)); ow[0].ghost = True; add(*ow)
    o, n = s.on(.150, W - .02, .040); ky = grouped('extra', Piece('keys', metal(base='b9a06a'), 'skirt1_0', lambda p: np.minimum(np.hypot(np.hypot(p[:, 0], p[:, 1] + .022) - .022, p[:, 2]) - .0026, np.min([np.minimum(np.minimum(seg(p, A(x * .5, -.045, z), A(x, -.115, z), .0036), np.hypot(np.hypot(p[:, 0] - x * .45, p[:, 1] + .040) - .0105, p[:, 2] - z) - .0030), rbox(p - A(x + .008, -.105, z), (.010, .010, .0022), .001)) for x, z in ((-.022, .003), (0, .010), (.022, .004))], axis=0)), (-.045, -.13, -.012), (.05, .012, .022), .0028, 620, Frame(o, o + A(0, 1, 0), n), cull=False)); ky[0].ghost = True; add(*ky); add(s.shoes('shoes', hide('3f2a1e'), .085, .007, 1000))
    add(s.crop('hair', '8a4a26', 'c07a44', '4a2412', [(0, .058), (.5, .052), (.9, .028), (1.1, -.010), (1.3, -.030), (1.5, .0), (1.9, -.01), (2.2, -.06), (3.15, -.07)], (.008, .012), 1100)); cp = V.cap_of(s.head, s.f.head, [(0, .078), (.5, .072), (.9, .052), (1.15, .026), (1.4, .004), (1.8, -.020), (2.3, -.045), (3.15, -.055)], [(-.08, .012), (0, .018), (.05, .025), (.10, .024)])
    def ruff(p): q = np.column_stack([p[:, 0], p[:, 1] - s.eye, p[:, 2]]); a = np.arctan2(np.abs(q[:, 0]), q[:, 2] + .012); e = np.interp(a, [0, .5, .9, 1.15, 1.4, 1.8, 2.3, 3.15], [.078, .072, .052, .026, .004, -.020, -.045, -.055]); sk = s.head(p); return np.minimum(cp(q), np.hypot(sk - .020 - .0035 * np.sin(a * 24), (q[:, 1] - e + .004) * .8) - .0088)
    add(hat('cap', plain('efe6d0', dirt=0), ruff, s, .14, .17, .09, .0040, 1900, fold(34, .003))); return s, P


def rolf():
    """music: every colour he could get on one tunic"""
    s = Stand('m'); P = []; add = lambda *x: P.extend(x); W = s.waist; tt = s.L1 + s.L2; green, gold = '4b7a3a', 'd9a23a'; lr = lambda p: ss(-.002, .002, p[:, 0])
    def pied(base_dirt=.1, sheet_=False):
        def f(x): r = list(fabric(green, dirt=base_dirt)(x)); k = lr(x['p']); g = list(fabric(gold, dirt=base_dirt, dye=False)(x)); r[0] = mixc(r[0], g[0], k); r[4] = np.asarray(r[4]) * (1 - k); return r
        return f
    add(s.top('tunic', pied(0), s.garment(W - .02, tt - .012, .015, s.neckline(), blouse=.010, folds=.004), W - .02, tt, 2300, relief=fold(17, .006))); dag = lambda n: (lambda u: -.075 * (np.abs(np.mod(u * n, 1) - .5) * 2) ** .8); add(s.skirt('skirts', pied(.2), W + .008, .72, .020, .075, 8, .012, seed=1.1, res=(145, 11), thick=.008, hem=dag(12)))
    add(s.belt('belt', W + .004, .013, hide('5b2f1c', orn=lambda l: ss(.004, .002, np.hypot(np.mod(np.arctan2(l[:, 0], l[:, 2]) * .16, .040) - .020, l[:, 1] - W - .004))), .026)); o, n = s.on(0, W + .004, .033); add(buckle('buckle', o, n, metal(base=GILT), .018, .017)); add(bag('purse', *s.on(-.12, W - .01, .034), (.030, .034, .020), hide('a0522d'), flap=False))
    def hose(x): r = list(fabric(gold, dye=False, dirt=.3)(x)); k = lr(x['p']); g = fabric('7d2f3a', dye=False, dirt=.3)(x); r[0] = mixc(r[0], g[0], k); return r
    add(s.legs('hose', hose, .08, None, .006, 1500, fold(22, .003), .002, cull=False)); add(s.shoes('shoes', hide('5a2a1c'), .105, .007, 1200, turn=.022))
    dg = lambda a: -.030 * np.abs(np.sin(a * 6)) ** .7; add(s.collar('capelet', fabric('7d2f3a', dye=False, accent=lambda x: 0 * x['p'][:, 0], dirt=0), .165, 0, .026, tris=1700, notch=dg))
    def hood(p): c = A(0, s.nk - .050, -.085); q = p - c; a = np.arctan2(q[:, 0], q[:, 2]); d = np.hypot(np.hypot(q[:, 0], q[:, 2] - .055) - .088, (q[:, 1] + .030 * np.cos(a)) * .75) - .021 - .004 * np.sin(a * 7 + q[:, 1] * 80); d = smin(d, ell(q - A(0, -.050, -.045), (.075, .070, .034)), .03); T = [(A(0, -.10, -.075), A(.01, -.22, -.085)), (A(.01, -.22, -.085), A(-.01, -.36, -.078))]; return np.minimum(d, np.min([seg(q, a_, b_, r0, r1) for (a_, b_), r0, r1 in zip(T, (.026, .017), (.017, .010))], axis=0))
    add(Piece('hood', plain('6b2631', dirt=0), 'chest', hood, (-.16, s.nk - .45, -.23), (.16, s.nk + .02, .11), .0062, 1500, None, fold(22, .005))); add(button('bells', [A(np.sin(a) * .215, s.nk - .205 + .02 * np.cos(a), np.cos(a) * .115 + .015) for a in (-.75, -.25, .25, .75)], metal(base=GILT), 'chest', .0105)); return s, P


def peck():
    """the glazier: a leather apron full of coloured glass and strips of lead"""
    s = Stand('f'); P = []; add = lambda *x: P.extend(x); W = s.waist + .01; r = s.L1 + .02; grey = '7f8f98'
    add(s.top('shirt', fabric(grey, dirt=.1), s.garment(W - .05, r, .018, s.neckline(.045, vee=.05), blouse=.002, folds=.0045), W - .05, r, 2200, relief=fold(16, .007))); add(s.cuff('rolls', fabric('93a2aa', dirt=0), r - .010, .022, .025, .010)); vn = s.neckline(.11, vee=.075); cut = lambda p, t, on: np.where(p[:, 2] > .02, .010 + .02 * ss(W + .12, W - .02, p[:, 1]) - np.abs(p[:, 0]), -1)
    vst = hide('5b3a26'); sm = lambda p: band(vn(p) - p[:, 1], .008, .010, .001) * (np.abs(p[:, 0]) < .12); add(s.top('vest', stitched(vst, sm, 'b89468', .7), s.garment(W - .055, .012, .030, vn, folds=.002, cut=cut), W - .055, .012, 1500, relief=fold(20, .003)))
    add(s.legs('trousers', plain('63605a', dirt=.35), .13, None, .017, 1600, fold(15, .007), blouse=.012)); add(s.shoes('boots', hide('4a3022'), .20, .010, 1500, turn=.028, heel=.008)); add(*grouped('apron', s.skirt('lap', stitched(spots(hide('7c5a3a'), 'b9b6ae', 0, .35, 22, 6), lambda p: 0 * p[:, 0]), W + .012, .50, .030, .055, 4, .006, -1.05, 1.05, seed=1.4, res=(45, 14), thick=.009, taper=-.06), s.belt('strap', W + .010, .017, hide('3f2618'), .036)))
    o, n = s.on(0, W + .010, .043); add(*grouped('apron', buckle('buckle', o, n, metal(base=IRON), .020, .021)))
    for i, (x, cs) in enumerate(((-.085, ('2f7fb8', 'd8a02c', '3f9a5a')), (.085, ('b8303a', '6a4fa0', '3aa0a8')))):
        o, n = s.on(x, W - .10, .052); f = Frame(o, o + A(0, 1, .06), n); add(*grouped('apron', Piece(f'pocket{i}', hide('6a482c'), 'skirt0_0', lambda p: rbox(p - A(0, 0, .004), (.046, .052, .010), .009), (-.06, -.07, -.02), (.06, .065, .03), .0045, 260, f)))
        for k, c in enumerate(cs): a = (k - 1) * .30 + .1 * i; add(*grouped('apron', Piece(f'glass{i}{k}', (lambda c: (lambda x_: (hexc(c) * (.8 + .5 * noise(x_['p'], 40, 2, 1))[:, None], 0, .16, .10)))(c), 'skirt0_0', lambda p, a=a, k=k: (lambda q: np.maximum(np.maximum(np.abs(q[:, 0]) - .017 + .25 * (q[:, 1] - .07), np.abs(q[:, 1] - .055) - .034), np.abs(q[:, 2] - .004 * k + .002) - .0026))(np.column_stack([(p[:, 0] - (k - 1) * .024) * np.cos(a) + p[:, 1] * np.sin(a), p[:, 1] * np.cos(a) - (p[:, 0] - (k - 1) * .024) * np.sin(a), p[:, 2]])), (-.075, .010, -.012), (.075, .105, .016), .0030, 90, f, cull=False)))
    o, n = s.on(-.150, W - .01, .046); add(Piece('lead', metal(base='8d9298', rough=.55, wear=.4), 'skirt7_0', lambda p: np.min([np.hypot(np.hypot(p[:, 0], (p[:, 1] + .055) * .8) - .040 - .0055 * k, p[:, 2] - .006 * (k % 2)) - .0036 for k in range(3)], axis=0), (-.07, -.13, -.012), (.07, .02, .018), .0034, 620, Frame(o, o + A(0, 1, 0), n), cull=False)); add(s.scarf('neckcloth', plain('2f6f7a', accent=lambda x: ss(.004, .002, np.hypot(np.mod(x['p'][:, 0], .022) - .011, np.mod(x['p'][:, 1], .022) - .011)), accentc='e6e0cc', dirt=0), y=s.nk - .036, r=.023, R=.068, drop=.034, tails=.05)); return s, P


def tools(out):
    """everything held in a hand, each at its own grip with the shaft along z. The group's name is the tool's"""
    P = []; add = lambda g, *x: P.extend(grouped(g, *x)); O = A(0, 0, 0); pc = lambda n, paint, fn, lo, hi, vox=.004, tris=400, **k: Piece(n, paint, 'grip', fn, lo, hi, vox, tris, cull=False, **k); feather = lambda p: np.maximum(np.maximum(np.abs(p[:, 0] - .12 * np.maximum(p[:, 2] - .02, 0) ** 1.2) - .013 * np.clip(np.sin(np.clip((p[:, 2] - .03) / .19, 0, 1) * np.pi) ** .5, 0, 1), np.abs(p[:, 1]) - .0022), np.maximum(.03 - p[:, 2], p[:, 2] - .22))
    add('quill', pc('quill', plain('efe8d6', accent=lambda x: ss(.0022, .0010, np.abs(x['p'][:, 0] - .12 * np.maximum(x['p'][:, 2] - .02, 0) ** 1.2)) * .6, accentc='8a7a5a', dirt=0), lambda p: np.minimum(seg(p, A(0, 0, -.085), A(.002, 0, .06), .0015, .0026), feather(p)), (-.03, -.01, -.095), (.05, .01, .23), .0026, 360))
    add('hammer', pc('haft', wood('8a5f38'), lambda p: seg(p, A(0, 0, -.11), A(0, 0, .20), .0145, .0120), (-.02, -.02, -.13), (.02, .02, .22), .005, 160), pc('head', metal(base='6d747c', rough=.45), lambda p: np.minimum(rbox(p - A(0, 0, .215), (.026, .040, .028), .006), np.minimum(np.maximum(np.hypot(p[:, 0], p[:, 2] - .215) - .031, np.abs(p[:, 1] + .052) - .016), np.maximum(np.maximum(np.abs(p[:, 0]) - .024, np.abs(p[:, 2] - .215) - .026 + .30 * np.maximum(p[:, 1] - .04, 0)), np.abs(p[:, 1] - .062) - .026))), (-.04, -.075, .17), (.04, .095, .26), .0048, 420))
    g = np.random.default_rng(2); B = [(A(g.normal(0, .012), g.normal(0, .010), -.74), A(g.normal(0, .055), g.normal(0, .032), -1.02 + g.uniform(-.03, .03))) for _ in range(34)]; add('broom', pc('stick', wood('9a7248'), lambda p: seg(p, A(0, 0, -.80), A(0, 0, .46), .0145, .0125), (-.02, -.02, -.83), (.02, .02, .49), .006, 200), pc('twigs', wood('8a6a3c'), lambda p: np.min([seg(p, a, b, .007, .0045) for a, b in B], axis=0), (-.19, -.12, -1.08), (.19, .12, -.71), .0070, 1100), pc('tie', plain('b8a06a', dirt=0), lambda p: np.min([np.hypot(np.hypot(p[:, 0], p[:, 1] * 1.1) - .029, p[:, 2] + .775 + .02 * k) - .0060 for k in (0, 1)], axis=0), (-.045, -.045, -.82), (.045, .045, -.75), .0045, 260))
    add('bat', pc('bat', wood('b08a5a'), lambda p: smin(seg(p, A(0, 0, -.09), A(0, 0, .14), .0140, .0125), rbox(p - A(0, 0, .27), (.052, .011, .125), .010), .03), (-.07, -.03, -.11), (.07, .03, .41), .0055, 420)); add('linen', pc('linen', plain('dfe6ea', accent=lambda x: ss(.5, .7, np.sin(x['p'][:, 2] * 90) * .5 + .5) * .35, accentc='7fa0bd', dirt=0), lambda p: np.min([seg(p, a, b, r0, r1) - .008 * np.sin(p[:, 0] * 70 + p[:, 2] * 40) for a, b, r0, r1 in ((A(.02, -.04, -.06), A(.02, -.05, .07), .040, .046), (A(.02, -.05, .07), A(.06, -.20, .10), .036, .024), (A(.02, -.04, -.06), A(.05, -.17, -.12), .034, .020))], axis=0), (-.07, -.27, -.17), (.13, .03, .18), .0068, 900))
    def pail(p): y = p[:, 1] + .40; r = np.hypot(p[:, 0], p[:, 2]); R = .108 + .10 * (y - .12) * .55; return np.maximum(np.maximum(np.abs(r - R) - .0085 - .002 * np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7)) ** 8 * -1, np.abs(y - .12) - .125), -9) if False else np.minimum(np.maximum(np.abs(r - R) - .0085, np.abs(y - .12) - .125), np.maximum(r - R, np.abs(y - .012) - .010))
    def pailp(x): p = x['p']; y = p[:, 1] + .40; a = np.arctan2(p[:, 0], p[:, 2]); b = wood('a07a4a')(x)[0] * (1 - .55 * ss(.10, .03, np.abs(np.mod(a * 14 / (2 * np.pi), 1) - .5)))[:, None]; h = np.maximum(band(y, .035, .058), band(y, .185, .208)); return mixc(b, hexc('5b6068'), h), h * .8, .6 - .15 * h, 0
    add('bucket', pc('pail', pailp, pail, (-.15, -.41, -.15), (.15, -.14, .15), .0078, 900), pc('water', lambda x: (np.broadcast_to(hexc('5b93ad'), (len(x['p']), 3)) * (.8 + .4 * noise(x['p'], 30, 2, 1))[:, None], 0, .12, 0), lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .108, np.abs(p[:, 1] + .215) - .006), (-.12, -.23, -.12), (.12, -.20, .12), .0060, 160), pc('bail', metal(base='6a7078'), lambda p: np.minimum(np.where(p[:, 1] > -.165, np.hypot(np.hypot(p[:, 2] / .72, (p[:, 1] + .165)) - .165, p[:, 0]) - .0052, 9), seg(p, A(0, 0, -.045), A(0, 0, .045), .0125)), (-.02, -.18, -.14), (.02, .02, .14), .0048, 420))
    mg = A(.082, 0, .0); add('mug', pc('mug', (lambda x: (lambda p, b, h: (mixc(b, hexc('6a7078'), h), h * .8, .55, 0))(x['p'], wood('8a5a32')(x)[0] * (1 - .5 * ss(.10, .03, np.abs(np.mod(np.arctan2(x['p'][:, 0] - .082, x['p'][:, 1]) * 9 / (2 * np.pi), 1) - .5)))[:, None], np.maximum(band(x['p'][:, 2], -.055, -.038), band(x['p'][:, 2], .045, .060)))), lambda p: (lambda r: np.minimum(np.minimum(np.maximum(np.abs(r - .044 + .06 * (p[:, 2]) * .4) - .0055, np.abs(p[:, 2]) - .072), np.maximum(r - .046, np.abs(p[:, 2] + .064) - .008)), np.where(p[:, 0] < .045, np.hypot(np.hypot((p[:, 0] - .040) * .95, p[:, 2]) - .040, p[:, 1]) - .0075, 9)))(np.hypot(p[:, 0] - .082, p[:, 1])), (-.02, -.06, -.085), (.14, .06, .085), .0045, 900), pc('ale', lambda x: (mixc(np.broadcast_to(hexc('f0e3c0'), (len(x['p']), 3)), hexc('d9a24a'), noise(x['p'], 90, 2, 1)), 0, .6, 0), lambda p: np.maximum(np.hypot(p[:, 0] - .082, p[:, 1]) - .040, np.abs(p[:, 2] - .058 - .004 * noise(p, 60, 2, 3)) - .006), (.035, -.05, .045), (.13, .05, .075), .0045, 160))
    add('rag', pc('rag', plain('e6dcc4', accent=lambda x: band(np.mod(x['p'][:, 2], .06), .0, .012), accentc='6f8fae', dirt=0), lambda p: smin(ell(p - A(.022, -.035, 0), (.030, .055, .075)) + .006 * np.sin(p[:, 2] * 110 + p[:, 1] * 60), ell(p - A(.020, -.085, .02), (.022, .050, .060)) + .005 * np.sin(p[:, 2] * 140), .02), (-.04, -.16, -.10), (.08, .04, .11), .0055, 600))
    add('spear', pc('shaft', wood('7a5533'), lambda p: seg(p, A(0, 0, -1.10), A(0, 0, 1.00), .0150, .0135), (-.02, -.02, -1.13), (.02, .02, 1.02), .007, 260), pc('point', metal(base='b4bec9', rim=None), lambda p: np.minimum(np.maximum(np.maximum(np.abs(p[:, 0]) / 1. - .036 * np.clip((1.30 - p[:, 2]) / .22, 0, 1) ** .8 * ss(1.00, 1.07, p[:, 2]), np.abs(p[:, 1]) - .010 * (1 - np.clip(np.abs(p[:, 0]) / .036, 0, 1)) - .0022), np.maximum(1.0 - p[:, 2], p[:, 2] - 1.30)), rcone(np.column_stack([p[:, 0], p[:, 2] - .90, p[:, 1]]), .021, .014, .14)), (-.05, -.03, .87), (.05, .03, 1.31), .0042, 460), pc('ferrule', metal(base='6d747c'), lambda p: seg(p, A(0, 0, -1.12), A(0, 0, -1.00), .013, .0185), (-.03, -.03, -1.15), (.03, .03, -.97), .005, 120), pc('pennon', fabric('a8352c', dye=False, dirt=0), lambda p: np.maximum(np.maximum(np.abs(p[:, 1] - .012 * np.sin(p[:, 0] * 34)) - .0032, np.abs(p[:, 2] - .83) - .055 * (1 - .75 * np.clip(p[:, 0] / .27, 0, 1))), np.maximum(.010 - p[:, 0], p[:, 0] - .27)), (0, -.03, .75), (.29, .03, .91), .0046, 360))
    add('pestle', pc('pestle', lambda x: (np.broadcast_to(hexc('b9b4a6'), (len(x['p']), 3)) * (.75 + .4 * noise(x['p'], 30, 3, 1))[:, None], 0, .7, 0), lambda p: smin(seg(p, A(0, 0, -.115), A(0, 0, .06), .0165, .0120), sphere(p - A(0, 0, -.125), .024), .012), (-.04, -.04, -.16), (.04, .04, .085), .0050, 300))
    def cup(p): r = np.hypot(p[:, 0] + .080, p[:, 1]); z = p[:, 2]; o = .046 + .10 * np.clip(z + .05, 0, .11) - .012 * ss(-.045, -.06, z) + .006 * ss(-.062, -.072, z); return np.maximum(np.maximum(r - o, np.abs(z) - .070), -np.maximum(r - o + .013, -.040 - z)) + .0012 * noise(p, 60, 2, 3)
    add('mortar', pc('mortar', lambda x: (np.broadcast_to(hexc('a9a598'), (len(x['p']), 3)) * (.7 + .5 * noise(x['p'], 26, 3, 1))[:, None], 0, .75, 0), cup, (-.16, -.08, -.08), (.0, .08, .08), .0045, 620), pc('leaves', lambda x: (np.broadcast_to(hexc('5f7a3c'), (len(x['p']), 3)) * (.6 + .8 * noise(x['p'], 70, 2, 5))[:, None], 0, .8, 0), lambda p: np.maximum(np.hypot(p[:, 0] + .080, p[:, 1]) - .042, np.abs(p[:, 2] + .004 - .010 * noise(p, 60, 2, 2)) - .010), (-.13, -.05, -.03), (-.03, .05, .02), .0045, 140))
    add('chart', pc('chart', lambda x: (mixc(hexc('ead9ae') * (.85 + .25 * noise(x['p'], 20, 3, 1))[:, None], hexc('6d4b2a'), ss(.60, .68, noise(x['p'] * A(1, 1, .5), 60, 3, 4)) * .5), 0, .85, 0), lambda p: np.maximum(np.hypot(p[:, 0], p[:, 1]) - .0175, np.abs(p[:, 2] - .06) - .20), (-.03, -.03, -.15), (.03, .03, .27), .0050, 260)); add('ledger', pc('ledger', lambda x: (np.where((np.abs(x['p'][:, 0] - .035) < .0135)[:, None] & (np.abs(x['p'][:, 1] + .06) < .092)[:, None], hexc('e6d8b4'), hexc('5b2f22')) * (.8 + .3 * noise(x['p'], 40, 2, 1))[:, None], 0, .7, 0), lambda p: np.minimum(rbox(p - A(.035, -.060, .0), (.013, .092, .128), .002), np.min([rbox(p - A(.035 + s_ * .0165, -.060, .0), (.0030, .100, .136), .002) for s_ in (1, -1)], axis=0)), (0, -.17, -.15), (.07, .05, .15), .0052, 420))
    add('cloth', pc('cloth', plain('35589c', accent=lambda x: band(x['p'][:, 1], -.40, -.385), accentc='d9c080', dirt=0), lambda p: np.maximum(np.abs(p[:, 0] - .018 * np.sin(p[:, 2] * 38 + 1) * ss(.02, -.20, p[:, 1]) - .004) - .0055, np.maximum(np.abs(p[:, 2]) - .17 - .03 * np.sin(p[:, 1] * 12), np.maximum(-.42 - p[:, 1], p[:, 1] - .015))), (-.04, -.44, -.22), (.04, .03, .22), .0072, 1100)); add('needle', pc('needle', metal(base='d8dde4'), lambda p: seg(p, A(0, 0, .0), A(0, 0, .085), .0022, .0016), (-.006, -.006, -.01), (.006, .006, .095), .0020, 60))
    from loot import lute, smithhammer; G = lute(); Rm = np.stack([norm(A(0, 0, 1)), norm(np.cross(norm(A(1, .30, .10)), A(0, 0, 1))), norm(A(1, .30, .10))]); L_ = norm(A(.93, .34, .10)); up_ = norm(A(.05, .10, 1) - L_ * (A(.05, .10, 1) @ L_)); M = np.stack([np.cross(up_, L_), up_, L_], 1); v = (G['v'] * .92 - A(0, .14, 0)) @ M.T + A(-.13, -.10, .21); lp = Piece('lute', lambda x: (x['uv'][:, :3], 0, .42, 0), 'lap', raw=(v, G['f'], norm(G['n'] @ M.T), G['c']), lit=True, density=.8); add('lute', lp)
    LP = [A(0, -.010 - .004 * np.sin(z * 60), z) for z in np.linspace(-.165, .045, 8)]; add('cord', pc('cord', plain('dcc99a', accent=lambda x: ss(.2, .8, np.sin((x['p'][:, 2] + x['p'][:, 1]) * 900)) * .5, accentc='8a7448', dirt=0), lambda p: np.min([seg(p, a, b, .0036, .0036) for a, b in zip(LP[:-1], LP[1:])] + [np.hypot(np.hypot(p[:, 1] + .062, (p[:, 2] + .064) * 1.12) - .048, p[:, 0] - .010 * np.sin(p[:, 1] * 40)) - .0034, seg(p, LP[-1], A(.006, -.085, .060), .0034, .0030), seg(p, A(.006, -.085, .060), A(.002, -.150, .050), .0030, .0026), ell(p - A(0, -.012, -.064), (.0080, .0100, .0130))], axis=0), (-.03, -.17, -.19), (.03, .02, .08), .0030, 900))
    s = Sculpt('m'); names = ['grip', 'lap']; P.sort(key=lambda p: 0); forge('folk_tools', P, [('grip', None, O), ('lap', None, O)], out, 1024, None, apart=True)


def hand():
    """anybody who carries, sweeps or waits: a plain smock with the sleeves up. Worn by more than one, each in another colour"""
    s = Stand('m'); P = []; add = lambda *x: P.extend(x); W = s.waist; r = s.L1 + .03; smock = '7d8a5a'
    vn = s.neckline(.05, vee=.045); sm = lambda p: band(vn(p) - p[:, 1], .009, .011, .001) * (p[:, 2] > 0)
    add(s.top('smock', stitched(fabric(smock, dirt=.12), sm, 'e2d6b4', .8), s.garment(W - .02, r, .017, vn, blouse=.012, folds=.0055), W - .02, r, 2100, relief=fold(17, .006))); add(s.cuff('rolls', fabric('8f9b6c', dirt=0), r - .010, .021, .026, .010))
    add(s.skirt('skirts', fabric(smock, accent=lambda x: band(x['uv'][:, 1], .90, .925), accentc='e2d6b4', dirt=.35), W + .008, .66, .019, .070, 9, .014, seed=2.3, res=(89, 12), thick=.008)); add(s.belt('belt', W + .004, .014, hide('5a3a22'), .027))
    o, n = s.on(.02, W + .004, .034); add(buckle('buckle', o, n, metal(base=IRON), .018, .017)); add(bag('pouch', *s.on(-.13, W - .015, .036), (.034, .038, .020), hide('7a5230')))
    add(s.legs('hose', plain('6e6455', dirt=.4), .12, None, .010, 1500, fold(18, .005), .004)); add(s.shoes('shoes', hide('4a3222'), .15, .009, 1300, turn=.024)); add(s.scarf('neckcloth', plain('a8452f', dirt=0), r=.019, R=.070, drop=.026, tails=.04)); return s, P


ALL = dict(hand=hand, crewe=crewe, harm=harm, nell=nell, grete=grete, jost=jost, gerrit=gerrit, alys=alys, ansel=ansel, berta=berta, rolf=rolf, peck=peck)


def measure_(w):
    """the slow part once, before the work is shared out. (Blender must not be loaded in the process that starts the others.)"""
    s = Stand(w); s.sc.body_mesh(8900); s.sc.head_mesh(3250)


def make(job):
    try: return cut_and_sew(*job)
    except Exception: import traceback; print('FAILED', job[1], traceback.format_exc()[-1500:], flush=True)


def cut_and_sew(out, n):
    if n == 'tools': return tools(out)
    if n[:4] == 'face': w, i = n[4], int(n[5]); return Sculpt(w, i).face(out)
    s, P = ALL[n](); P.sort(key=lambda p: ('main', 'apron', 'hat', 'extra').index(getattr(p, 'group', None) or 'main')); v, t = s.sc.body_mesh(8900); hv, ht = s.sc.head_mesh(3250); occ = (np.concatenate([v, hv]), np.concatenate([t, ht + len(v)])); forge(f'folk_{n}', P, s.sc.rig.bones, out, 1024, dict(body=s.w), occluder=occ); s.sc.finish(f'{out}/folk_{n}.bin')


if __name__ == '__main__':
    out = sys.argv[1]; want = sys.argv[2:] or [*ALL, 'tools', 'faces']; os.makedirs(out, exist_ok=True)
    if 'faces' in want: want.remove('faces'); want += [f'face{w}{i}' for w in 'mf' for i in range(3, len(V.FACES[w]))]
    if len(want) == 1: make((out, want[0]))
    else:
        with get_context('spawn').Pool(3) as pool: pool.map(measure_, 'mf'); list(pool.imap_unordered(make, [(out, n) for n in want], 1))
