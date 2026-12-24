"""Shared skeleton, body parts and painters for every person in the game.

Space: y up, character faces +z, their left is +x. Bind pose is a relaxed A. Every bone has an unrotated rest
frame, so a bone's skin matrix is simply [rotation, position - rotation * bind position].
"""
import numpy as np
from kit import *
from forge import Piece, chain, forge, noise, preview

SIDE = {'L': 1, 'R': -1}
HEAD_UP = np.array([0, .098, .022])
UP_ARM, LO_ARM, THIGH, SHIN = .285, .265, .43, .415
CLOAK_U, CLOAK_V, SKIRT_U, SKIRT_V = 5, 5, 8, 3


class Body:
    """joint positions; k widens the frame, h scales height"""
    def __init__(s, h=1., k=1., hunch=0.):
        J = {}; s.h, s.k = h, k; y = lambda v: v * h
        J['pelvis'] = A(0, y(.955), 0); J['spine1'] = A(0, y(1.06), -.004); J['spine2'] = A(0, y(1.175), -.008 - hunch * .02); J['chest'] = A(0, y(1.30), -.012 - hunch * .035); J['neck'] = A(0, y(1.515), -.022 + hunch * .01); J['head'] = A(0, y(1.60), -.004 + hunch * .05)
        for c, g in SIDE.items():
            J['clav' + c] = A(g * .035, y(1.465), -.005); sh = A(g * .205 * k, y(1.455), -.018); J['arm' + c] = sh; d = norm(A(g * .64, -.768, .0)); e = sh + d * UP_ARM * h; J['fore' + c] = e; d2 = norm(A(g * .56, -.80, .22)); w = e + d2 * LO_ARM * h; J['hand' + c] = w; J['grip' + c] = w + d2 * .088 * h
            J['pad' + c] = sh.copy(); hp = A(g * .102 * k, y(.925), 0); J['thigh' + c] = hp; kn = A(g * .122 * k, y(.925 - THIGH), .018); J['shin' + c] = kn; an = A(g * .135 * k, y(.925 - THIGH - SHIN), -.012); J['foot' + c] = an; J['toe' + c] = A(g * .15 * k, .022, .115)
        s.J = J; s.bones = [('pelvis', None), ('spine1', 'pelvis'), ('spine2', 'spine1'), ('chest', 'spine2'), ('neck', 'chest'), ('head', 'neck')]
        for c in 'LR': s.bones += [('clav' + c, 'chest'), ('arm' + c, 'clav' + c), ('fore' + c, 'arm' + c), ('hand' + c, 'fore' + c), ('grip' + c, 'hand' + c), ('pad' + c, 'clav' + c), ('thigh' + c, 'pelvis'), ('shin' + c, 'thigh' + c), ('foot' + c, 'shin' + c), ('toe' + c, 'foot' + c)]
        s.extra = []

    def all_bones(s): return [(n, p, s.J[n]) for n, p in s.bones] + s.extra

    # --- skin helpers ---
    def limb_skin(s, names, band=.05):
        """names: bones along a limb; joints sit at each following bone's position"""
        def f(p):
            js = []
            for a, b in zip(names, names[1:]):
                o = s.J[b]; d0 = norm(o - s.J[a]); nxt = {'fore': 'hand', 'hand': 'grip', 'shin': 'foot', 'foot': 'toe'}.get(b[:-1]); d1 = norm(s.J[nxt + b[-1]] - o) if nxt else d0; js.append((o, norm(d0 + d1)))
            return names, chain(p, js, band)
        return f

    def trunk_skin(s, band=.09, top='chest'):
        names = ['pelvis', 'spine1', 'spine2', 'chest']; up = A(0, 1, 0)
        return lambda p: (names, chain(p, [(s.J['spine1'], up), (s.J['spine2'], up), (s.J['chest'], up)], band))

    def cloth(s, kind, fn, nu, nv, closed, parent):
        """adds a grid of simulated bones laid over a sheet, returns its skin function (smooth B-spline weights)"""
        us = np.linspace(0, 1, nu, endpoint=not closed); vs = np.linspace(0, 1, nv); names = [[f'{kind}{i}_{j}' for j in range(nv)] for i in range(nu)]
        for i in range(nu):
            for j in range(nv): s.extra.append((names[i][j], parent, fn(A(us[i]), A(vs[j]))[0]))
        flat = [n for r in names for n in r]
        def hat(x, n, wrap):
            W = np.zeros((len(x), n)); t = x * (n if wrap else n - 1); i = np.floor(t).astype(int); f = t - i; f = f * f * (3 - 2 * f) * .5 + f * .5
            if not wrap: i = np.clip(i, 0, n - 2); f = np.clip(t - i, 0, 1)
            r = np.arange(len(x)); np.add.at(W, (r, i % n), 1 - f); np.add.at(W, (r, (i + 1) % n), f); return W
        return lambda q: (flat, (hat(q[:, 0], nu, closed)[:, :, None] * hat(q[:, 1], nv, False)[:, None, :]).reshape(len(q), -1))


# ---------- painters: ctx -> colour, metal, roughness, glow ----------
def mixc(a, b, t): return np.asarray(a) * (1 - t[:, None]) + np.asarray(b) * t[:, None]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
height_fade = lambda p, lo=.0, hi=1.8, k=.2: (1 - k + k * np.clip((p[:, 1] - lo) / (hi - lo), 0, 1))[:, None]


def steel(base='a9b2bd', rough=.38, wear=1., trim=None, trimc='c99a45', grime='3a2f2a'):
    b = hexc(base); t_ = hexc(trimc); gr = hexc(grime)
    def f(x):
        p = x['p']; n1 = noise(p, 14, 3, 5); n2 = noise(p, 55, 3, 9); scr = noise(p * A(1, .22, 1), 120, 2, 3)
        c = b * (.84 + .3 * n1)[:, None]; m = np.full(len(p), 1.); r = rough + .22 * (n1 - .45) + .1 * (n2 - .5)
        if trim is not None: k = trim(x); c = mixc(c, t_ * (.8 + .36 * n1)[:, None], k); r = r - .03 * k
        k = ss(.12, .7, x['cav'] + (n2 - .5) * .35) * .85; c = mixc(c, gr, k); r = r + .35 * k; m = m - .8 * k                      # grime in creases
        e = ss(.1, .6, x['edge'] * (.75 + .6 * n2)) * wear; c = mixc(c, np.minimum(c * 1.35 + .1, 1), e); r = r - .12 * e             # bright worn edges
        s = ss(.7, .8, scr) * wear * .5; c = c * (1 + .18 * s)[:, None]; r = r + .06 * s
        return c, m, np.clip(r, .24, 1), 0
    return f


def leather(base='6a4128', rough=.58, dark='2c1a12'):
    b, d = hexc(base), hexc(dark)
    def f(x):
        p = x['p']; n1 = noise(p, 9, 3, 2); n2 = noise(p, 70, 2, 6); c = b * (.72 + .5 * n1)[:, None]; c = mixc(c, d, ss(.15, .75, x['cav']) * .8); e = ss(.12, .6, x['edge'] * (.7 + .6 * n2)); c = mixc(c, b * 1.55 + .05, e * .75); return c, 0, np.clip(rough + .25 * (n2 - .5) - .1 * e, .3, 1), 0
    return f


def cloth(base, fade=.18, dirt=.35, hem=0., rough=.92, accent=None, accentc=None, glow=None):
    b = hexc(base); ac = None if accentc is None else hexc(accentc)
    def f(x):
        p = x['p']; n1 = noise(p, 6, 3, 1); n2 = noise(p * A(1, .35, 1), 60, 2, 4); c = b * (.82 + .32 * n1 + .1 * (n2 - .5))[:, None]
        if accent is not None: k = accent(x); c = mixc(c, ac * (.82 + .32 * n1 + .1 * (n2 - .5))[:, None], k)
        hi = np.clip(x['edge'] * 1.2, 0, 1); c = mixc(c, np.minimum(c * 1.3 + .04, 1), hi * .6); c = c * (1 - .45 * ss(.1, .8, x['cav']))[:, None]; c = c * height_fade(p, .1, 1.7, fade)
        d = ss(.55, .05, p[:, 1] + .25 * (n1 - .5)) * dirt; c = mixc(c, hexc('5b4630'), d)
        if x.get('back') is not None: c = c * np.where(x['back'], .72, 1)[:, None]
        return c, 0, np.clip(rough + .1 * (n2 - .5), 0, 1), 0
    return f


def mail(base='8d949c'):
    b = hexc(base)
    def f(x): k = ss(-.0004, .0019, x['h']); n1 = noise(x['p'], 12, 3, 4); c = mixc(hexc('17151a'), b * (.8 + .4 * n1)[:, None], k); return c, .15 + .8 * k, .62 - .22 * k, 0
    return f


# ---------- relief: height in metres ----------
def rings(u, v, pitch=.0125):
    """4-in-1 mail drawn a little larger than real; u, v in metres"""
    u, v = u / pitch, v / (pitch * .78); h = np.zeros(len(u))
    for r in (-1, 0, 1):
        row = np.floor(v + .5) + r; off = (row % 2) * .5; dv = v - row; lean = np.where(row % 2 == 0, 1, -1)
        for c in (-1, 0, 1): du = u - off - np.floor(u - off + .5) - c * 0; d = np.hypot(du + c, dv * .8); h = np.maximum(h, np.sqrt(np.maximum(.22 ** 2 - (d - .52) ** 2, 0)) * (1 + .5 * lean * (du + c)))
    return h * pitch * .55


def quilt(u, v, s=.05, depth=.005, kind='diamond'):
    """u, v in metres"""
    if kind == 'diamond': a, b = (u + v) / s, (u - v) / s; d = np.minimum(np.abs(a - np.round(a)), np.abs(b - np.round(b))) * 2
    else: a = u / s; d = np.abs(a - np.round(a)) * 2
    puff = 1 - (1 - np.minimum(d * 1.15, 1)) ** 2.4; return puff * depth


def weave(u, v, s=.0032, amp=.00035): return amp * (np.sin(u / s * np.pi) * np.sin(v / s * np.pi))
def roll(d, c, r): return np.hypot(d, c) - r                       # rolled edge where a surface d is cut by c


def cylc(p, o=(0, 0, 0), R=.15): q = p - np.asarray(o); return np.arctan2(q[:, 0], q[:, 2]) * R, q[:, 1]


# ---------- body parts ----------
def limb(name, b, a, c, r1, r2, paint, skin, mid=None, relief=None, tris=900, vox=.007, fwd=(0, 0, 1), pad=.03, extra=None, **k):
    """tapered limb between joints a and c with optional bulge mid=(t, radius, z shift)"""
    f = Frame(b.J[a] if isinstance(a, str) else a, b.J[c] if isinstance(c, str) else c, fwd); L = f.L; R = max(r1, r2, mid[1] if mid else 0) + pad
    def fn(p):
        d = rcone(p, r1, r2, L)
        if mid: d = smin(d, ell(p - A(0, L * mid[0], mid[2]), (mid[1], L * .3, mid[1])), .04)
        return extra(p, d, L) if extra else d
    rel = None if relief is None else (lambda p: relief(np.arctan2(p[:, 0], p[:, 2]) * (r1 + r2) / 2, p[:, 1]))
    return Piece(name, paint, skin, fn, (-R, -R, -R), (R, L + R, R), vox, tris, f, rel, **k)


def fist(name, b, c, paint, cuff=None, plate=False, tris=1400, k=1., relief=None):
    """closed hand; the grip runs along +z in the bind pose so tools point forward"""
    g = -SIDE[c]; w, G = b.J['hand' + c], b.J['grip' + c]; d = norm(G - w); f = Frame(w, w + d, (0, 0, 1)); gx = f.to(G[None])[0]   # x points at the body on the left, away from it on the right
    def fn(p):
        q = (p - gx) / k; inner = -g * q[:, 0]                      # +inner points at the body
        palm = rbox(q - A(g * .012, -.032, 0), (.021, .042, .043), .016); D = palm
        for i in range(4):                                            # fingers wrap round the grip
            z = .033 - i * .0215; r = .0125 - .0008 * abs(i - 1.2); s0, s1, s2 = A(g * .022, .012, z), A(g * .004, .034, z * .98), A(-g * .021, .012, z * .95); D = smin(D, seg(q, s0, s1, r + .001, r), .006); D = np.minimum(D, seg(q, s1, s2, r, r * .92))
        th = np.minimum(seg(q, A(-g * .004, -.05, .036), A(-g * .024, -.01, .046), .0155, .0135), seg(q, A(-g * .024, -.01, .046), A(-g * .014, .02, .032), .0135, .011)); D = smin(D, th, .009)
        D = smin(D, seg(q, A(0, -.095, 0), A(0, -.05, 0), .03, .031), .018)
        if plate:
            back = rbox(q - A(g * .034, -.028, .0), (.007, .043, .047), .006); D = np.minimum(D, back)
            for i in range(4): z = .033 - i * .0215; D = np.minimum(D, ell(q - A(g * .031, .019, z), (.012, .015, .0115)))
        return D * k
    lo = gx + A(-.09, -.12, -.08) * k; hi = gx + A(.09, .07, .09) * k; hand = Piece(name, paint, 'hand' + c, fn, lo, hi, .0042, tris, f, relief, density=1.15); out = [hand]
    if cuff: r0, r1, l0, l1, cp = cuff; fc = f; cf = lambda p: smax(shell(rcone(p - A(0, l0, 0), r0, r1, l1 - l0), .0035), np.maximum(l0 - p[:, 1], p[:, 1] - l1), .003); cf2 = lambda p: np.minimum(cf(p), roll(rcone(p - A(0, l0, 0), r0, r1, l1 - l0), l0 - p[:, 1], .006)); out.append(Piece(name + '_cuff', cp, 'hand' + c, cf2, (-.12, l0 - .02, -.12), (.12, l1 + .02, .12), .0045, 900, f))
    return out


def boot(name, b, c, paint, k=1., plate=False, sole=True, tris=1300):
    a, t = b.J['foot' + c], b.J['toe' + c]; d = norm(A(t[0] - a[0], 0, t[2] - a[2])); fr = Frame(A(a[0], 0, a[2]), A(a[0], 1, a[2]), d)
    def fn(p):
        q = p / k; D = ell(q - A(0, .038, .125), (.05, .043, .075)); D = smin(D, ell(q - A(0, .05, .045), (.043, .052, .085)), .05); D = smin(D, ell(q - A(0, .04, -.03), (.042, .05, .048)), .04); D = smin(D, rcone(q - A(0, .06, -.008), .05, .056, .1), .035); D = np.maximum(D, -q[:, 1] + .004)
        if sole: D = np.minimum(D, np.maximum(ell(q - A(0, .012, .06), (.054, .04, .148)), np.abs(q[:, 1] - .009) - .009))
        if plate:
            for i in range(4): z = .06 + i * .034; D = np.minimum(D, smax(shell(ell(q - A(0, .028 + .002 * (3 - i), .1), (.058, .062 - .003 * i, .102)), .003), np.maximum(z - q[:, 2], q[:, 2] - z - .036), .002))
        return D * k
    j = A(0, 0, .098 * k); skin = lambda p: (['foot' + c, 'toe' + c], chain((p - A(a[0], 0, a[2])) @ np.stack([np.cross(A(0, 1, 0), d), A(0, 1, 0), d]).T, [(j, A(0, 0, 1))], .05)); return Piece(name, paint, skin, fn, (-.075 * k, -.005, -.1 * k), (.075 * k, .2 * k, .22 * k), .0055, tris, fr, density=.85)


def skirt(name, b, paint, L=.45, r0=.165, r1=.26, y0=.02, folds=9, amp=.02, relief=None, res=(97, 16), thick=.008, front=0., squash=.86, tag='skirt', density=.9, seed=0.):
    """closed skirt hung from the hips, driven by simulated bones"""
    o = b.J['pelvis'] + A(0, y0, 0)
    def fn(u, v):
        th = u * 2 * np.pi; f = (np.sin(th * folds + seed) + .4 * np.sin(th * (folds * 2 + 1) + 1.3 + seed)) * amp * np.maximum(v, 0) ** 1.2; R = r0 + (r1 - r0) * np.maximum(v, 0) ** .85 + f; x = np.sin(th); z = np.cos(th); sq = 1 - (1 - squash) * (1 - v * .6)
        return o + np.stack([x * R, -v * L + front * v * np.maximum(z, 0) ** 3, z * R * sq], 1)
    sk = b.cloth(tag, fn, SKIRT_U, SKIRT_V, True, 'pelvis'); return Piece(name, paint, sk, sheet=fn, res=res, closed=True, thick=thick, relief=relief, density=density, flip=True)


def cloak(name, b, paint, L=.95, w0=.2, w1=.42, y0=1.475, z0=-.185, folds=4, amp=.045, relief=None, res=(65, 34), thick=.006, density=.9, jag=0., seed=0.):
    def fn(u, v):
        x = (u - .5) * 2; w = w0 + (w1 - w0) * np.maximum(v, 0) ** .7; f = np.sin(u * np.pi * folds * 2 + seed) * amp * np.maximum(v, 0) ** .8 + np.sin(u * 31 + seed * 2) * amp * .22 * v; wrap = .12 * np.abs(x) ** 2.2 * np.maximum(1 - v, 0) ** 1.5; e = jag * (noise(np.stack([u * 14 + seed, 0 * u, 0 * u], 1), 1, 2) - .5) * np.maximum(v - .7, 0) / .3
        return np.stack([x * w, y0 * b.h - (v + e) * L - .035 * np.abs(x) ** 2 * (1 - v), z0 + wrap - .11 * np.sin(np.minimum(v * 1.7, 1) * np.pi / 2) - .02 * v - f], 1)
    sk = b.cloth('cloak', fn, CLOAK_U, CLOAK_V, False, 'chest'); return Piece(name, paint, sk, sheet=fn, res=res, thick=thick, relief=relief, density=density)


# ---------- head ----------
def head(b, paint, k=1., nose=1., jaw=1., gaunt=0., brow=1., tris=3000, ears=True, mouth=0.):
    """stylised but believable head; the face looks along +z"""
    O = b.J['head'] + HEAD_UP
    def fn(p):
        q = (p - O) / k; x = np.abs(q[:, 0]); s = np.column_stack([x, q[:, 1], q[:, 2]])
        d = ell(s - A(0, .028, -.022), (.078, .098, .098)); d = smin(d, ell(s - A(0, -.045, .022), (.058 * jaw, .075, .066)), .05)      # cranium, face
        d = smin(d, ell(s - A(0, -.098, .052), (.028 * jaw, .019, .022)), .032); d = smin(d, ell(s - A(.046 * jaw, -.078, .008), (.02, .026, .04)), .04)    # chin, jaw corner
        d = smin(d, ell(s - A(.044, -.018, .052), (.022, .014, .022)), .025 - .008 * gaunt); d = smin(d, ell(s - A(.026, .024, .073), (.026, .0085 * brow, .012)), .016)  # cheekbone, brow
        d = smax(d, -ell(s - A(.031, .003, .088), (.0195, .0135, .02)), .014); d = smax(d, -ell(s - A(.052, -.05, .055), (.016, .03, .02)), .035 + .0 * gaunt) if gaunt else d      # eye socket, hollow cheek
        d = smin(d, seg(s, A(0, .016, .078), A(0, -.026, .1 + .008 * nose), .0075, .0105 * nose), .012); d = smin(d, ell(s - A(.0095, -.03, .087), (.0085, .0075, .01)), .006)     # nose
        lip = np.minimum(ell(s - A(0, -.0545, .076), (.021, .0062, .0105)), ell(s - A(0, -.0665, .074), (.0185, .0072, .0105))); d = smin(d, lip, .007); d = np.maximum(d, -ell(s - A(0, -.0603, .086), (.02, .0016 + mouth, .012)))
        d = np.minimum(d, sphere(s - A(.0305, .003, .067), .0128)); lid = np.maximum(shell(sphere(s - A(.0305, .003, .067), .0146), .0012), .004 - (s[:, 1] - .003) - .1 * (s[:, 2] - .067)); d = smin(d, lid, .003)     # eyes, lids
        if ears: e = smax(ell(s - A(.079, -.004, -.012), (.009, .027, .017)), -ell(s - A(.086, -.004, -.008), (.006, .017, .010)), .004); d = smin(d, e, .006)
        return smin(d, seg(q, A(0, -.19, -.035), A(0, -.05, -.03), .064, .054), .03) * k
    return Piece('head', paint, lambda p: (['head', 'neck'], np.stack([ss(-.16, -.09, p[:, 1] - O[1]), 1 - ss(-.16, -.09, p[:, 1] - O[1])], 1)), fn, O + A(-.11, -.22, -.14) * k, O + A(.11, .14, .13) * k, .0045, tris, density=1.5, edge=.004), O


def skin_paint(base='c98f6c', O=None, eye='e8e2d4', iris=None, glow=0., k=1., lips=.25, beard=0.):
    b = hexc(base)
    def f(x):
        p = x['p']; n1 = noise(p, 18, 3, 7); n2 = noise(p, 160, 2, 1); c = b * (.88 + .2 * n1 + .06 * (n2 - .5))[:, None]; r = .56 + .12 * (n2 - .5); g = np.zeros(len(p)); c = mixc(c, b * A(.62, .42, .4), ss(.1, .8, x['cav']) * .75); c = mixc(c, np.minimum(b * 1.22, 1), ss(.1, .7, x['edge']) * .5)
        if O is not None:
            q = (p - O) / k; ax = np.abs(q[:, 0]); red = np.maximum(ss(.035, .012, np.hypot(ax - .04, q[:, 1] + .03)) * .3, ss(.018, .008, np.linalg.norm(q - A(0, -.026, .1), axis=1)) * .4) * (q[:, 2] > .03); c = mixc(c, c * A(1.12, .74, .68), red)
            lm = ss(.013, .008, np.hypot(ax * .55, q[:, 1] + .0605)) * (q[:, 2] > .06); c = mixc(c, b * A(.86, .52, .48), lm * lips * 2)
            if beard: bm = ss(-.025, -.055, q[:, 1] + .02 * noise(p, 60, 2)) * (q[:, 2] > -.02) * (q[:, 1] > -.13) * (1 - lm) * beard; c = mixc(c, hexc('5a4636') * (.7 + .5 * n2)[:, None], bm * .8)
            e = np.linalg.norm(np.column_stack([ax, q[:, 1], q[:, 2]]) - A(.0305, .003, .067), axis=1) < .0136; er = np.hypot(ax - .0305, q[:, 1] - .003); ir = ss(.0066, .0058, er); c[e] = hexc(eye); r = np.where(e, .18, r)
            if iris: c[e] = mixc(hexc(eye) * np.ones((e.sum(), 1)), hexc(iris), ir[e]); c[e] = mixc(c[e], A(.02, .02, .02), ss(.0032, .0027, er)[e])
            if glow: c[e] = hexc('ffc23a'); g[e] = glow
        return c, 0, r, g
    return f


def tatters(rng, pos, dirs, L=(.06, .16), W=(.0022, .0042), droop=1.2, seg_=3, spread=.5):
    """loose straw: pos (K,3) roots, dirs (K,3)"""
    K = len(pos); d = norm(dirs + rng.normal(0, spread, (K, 3))); s = norm(np.cross(d, rng.normal(0, 1, (K, 3)))); l = rng.uniform(*L, K)[:, None]; w = rng.uniform(*W, K)[:, None]; V, Q, Nn = [], [], []; p = np.asarray(pos, float).copy(); tone = rng.random(K)
    for j in range(seg_ + 1):
        t = j / seg_; n = norm(np.cross(s, d)); ww = w * (1 - .55 * t); V += [p - s * ww, p + s * ww]; Nn += [n, n]; Q += [np.column_stack([np.full(K, t), tone, np.zeros(K)])] * 2; p = p + d * l / seg_; d = norm(d + A(0, -1, 0) * droop / seg_ * rng.uniform(.2, 1, (K, 1)) + rng.normal(0, .1, (K, 3)))
    M = 2 * (seg_ + 1); v = np.stack(V, 1).reshape(-1, 3); q = np.stack(Q, 1).reshape(-1, 3); n = np.stack(Nn, 1).reshape(-1, 3); f = np.concatenate([[[j * 2, j * 2 + 1, j * 2 + 3], [j * 2, j * 2 + 3, j * 2 + 2]] for j in range(seg_)]); return v, (f[None] + np.arange(K)[:, None, None] * M).reshape(-1, 3), n, q


def straw_paint(a='c09c52', b='f4dd98'): return lambda x: (mixc(hexc(a), hexc(b), np.clip(x['uv'][:, 0] * .5 + x['uv'][:, 1] * .6, 0, 1)), 0, .75, 0)


def crownwort(rng, pos, nor, size=(.02, .034)):
    """gold flowers, five cupped petals and a bright heart; q = (radius, tone, kind)"""
    V, F, N, Q, o = [], [], [], [], 0
    for p, n in zip(np.asarray(pos, float), norm(np.asarray(nor, float))):
        r = rng.uniform(*size); x = norm(np.cross(n, rng.normal(0, 1, 3))); y = np.cross(n, x); a0 = rng.uniform(0, 6.28); tone = rng.random(); m = 5 if rng.random() < .8 else 6; up = rng.uniform(.25, .7)
        for i in range(m):
            a = a0 + i * 2 * np.pi / m; d = np.cos(a) * x + np.sin(a) * y; s = np.cross(n, d); pts = [(0, 0, 0), (.55, -.3, .22), (.55, .3, .22), (1., -.2, .3 + up * .5), (1., .2, .3 + up * .5), (1.12, 0, .3 + up * .62)]
            V += [p + n * .004 + r * (d * u + s * w + n * h) for u, w, h in pts]; N += [norm(n * .8 - d * .45 + s * w) for u, w, h in pts]; Q += [(u, tone, 0) for u, w, h in pts]; F += [[o, o + 1, o + 2], [o + 1, o + 3, o + 2], [o + 2, o + 3, o + 4], [o + 3, o + 5, o + 4]]; o += 6
        k = 5; V += [p + n * (.004 + r * .32)] + [p + n * (.004 + r * .16) + r * .24 * (np.cos(j * 6.283 / k) * x + np.sin(j * 6.283 / k) * y) for j in range(k)]; N += [n] * (k + 1); Q += [(0, tone, 1)] * (k + 1); F += [[o, o + 1 + j, o + 1 + (j + 1) % k] for j in range(k)]; o += k + 1
    return np.array(V), np.array(F), np.array(N), np.array(Q, float)


def crownwort_paint(x):
    r, t, k = x['uv'].T; c = mixc(hexc('f08a0a'), hexc('ffd34a'), np.clip(r * .9 + t * .2, 0, 1)); c = np.where(k[:, None] > .5, hexc('fff0a8'), c); return c, 0, .5, np.where(k > .5, 1., .42 + .25 * r)
