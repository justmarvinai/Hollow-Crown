"""The Harrier's first gear: the peacock. A hunting cap with the long feathers on it, a padded jack in plum, a ring of
tail feathers round the shoulders, coat tails for running, and boots that make no noise.

python harrier.py chest|helm|hands|legs|boots|quiver|longbow|poacher|muster|huntbow|javelin|javelins [out]
"""
from hero import *
from arsenal import held, wrap, haft, cap, rings, strips, RUST, OAK, WAL, BLUED, IRON, BRASS, ASH
from cantor import lit

PL, PD, EM, TQ, NV, BR = '6b3f86', '35204a', '1c8a5a', '27a7a4', '1b2560', 'b98a34'
LT, LD, CR = '6b4327', '2f1d13', 'e9dcbc'


# ---------- a tail feather ----------
def eye(x, y, R):
    """the eye of a peacock's feather, colours from outside in; y points at the tip. returns colour, how much of it there is, shine"""
    n = len(x); c = np.zeros((n, 3)); m = np.zeros(n); d = lambda dy, a, b_: np.hypot(x / a, (y - dy) / b_) / R
    for dy, a, b_, col in ((0, 1.0, 1.12, BR), (-.02 * R, .86, .96, EM), (-.08 * R, .72, .78, 'e2b64a'), (-.12 * R, .60, .64, TQ), (-.20 * R, .36, .38, NV)):
        k = ss(1.03, .97, d(dy, a, b_)); c = mixc(c, hexc(col), k); m = np.maximum(m, k)
    k = ss(1.04, .96, np.hypot(x / .13, (y + .42 * R) / (.20 * R) * .13) / R * .9) * 0; return mixc(c, hexc(NV), k), m, m


def plume(R=.026, W=.062, L=.17, base='2f7a4c'):
    """paint of a feather lying in (across, along): barbs, a pale quill, the eye near its end"""
    def f(x):
        q = x['uv']; X = (q[:, 0] - .5) * W; Y = q[:, 1] * L; n = noise(x['p'], 40, 2, 5); barb = .5 + .5 * np.sin((np.abs(X) * 1.3 - Y) / .0032 * np.pi)
        c = mixc(hexc('1f5a3c') * np.ones((len(X), 1)), hexc(BR), ss(.012, .031, np.abs(X)) * .75) * (.66 + .34 * barb + .25 * n)[:, None]; e, k, s = eye(X, Y - L + R * 1.5, R); c = mixc(c, e * (.80 + .22 * barb + .1 * n)[:, None], k)
        c = mixc(c, hexc('f0e2b8'), ss(.0015, .0009, np.abs(X)) * ss(L - R * 1.7, L - R * 2.1, Y)); c = mixc(c, c * .4, ss(.15, .9, x['cav']) * .7); return c, .30 * k, .55 - .22 * k, 0, 0
    return f


def feather(name, skin, P0, d, nor, L=.17, W=.062, R=.026, bend=.4, res=(5, 11), twist=0., density=2.2):
    """one long feather from P0 along d, lying against `nor`, its end bending away from it by `bend`"""
    d = norm(np.asarray(d, float)); nor = np.asarray(nor, float); nor = norm(nor - d * (nor @ d)); s = np.cross(d, nor); P0 = np.asarray(P0, float)
    def fn(u, v):
        x = (u - .5) * 2; w = W * .5 * (.26 + .28 * ss(0, .30, v) + .46 * ss(.52, .80, v)) * np.sqrt(np.clip(1 - np.clip((v - .80) / .205, 0, 1) ** 2, .02, 1)); a = bend * np.maximum(v, 0) ** 1.5; y = L * v
        return P0 + d * (y * np.cos(a * .6))[:, None] - nor * (y * np.sin(a * .6) + .10 * W * x * x)[:, None] + s * (x * w)[:, None] + nor * (twist * x * w)[:, None]
    sk = skin if isinstance(skin, str) else (lambda q: skin(fn(q[:, 0], q[:, 1]))); return Piece(name, plume(R, W, L), sk, sheet=fn, res=res, thick=.0036, relief=lambda q, p: .0011 * np.sin((np.abs(q[:, 0] - .5) * W * 1.3 - q[:, 1] * L) / .0032 * np.pi) + .0016 * ss(.0024, .0010, np.abs(q[:, 0] - .5) * W), density=density)


# ---------- padding ----------
def quilt(u, v, s=.052, k=1.):
    """diamonds of stuffed cloth: height 0..1 and the stitches between them"""
    a, b_ = (u + v * k) / s, (u - v * k) / s; ca, cb = np.abs(np.cos(np.pi * a)), np.abs(np.cos(np.pi * b_)); return np.minimum(ca, cb) ** .5, ss(.10, .03, np.minimum(ca, cb)), np.maximum(0, 1 - np.hypot((a - .5) - np.round(a - .5), (b_ - .5) - np.round(b_ - .5)) * s / .0062)


braid = lambda d, w=.0060: np.maximum(line(d - .010, w), line(d - .024, .0015))


def chest(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); ts = torso(b, .010, 1.0, .99); Q = lambda p: quilt(*cylc(p, R=.16), .056, .82)
    fr = lambda p: np.abs(p[:, 0] + .018) * (p[:, 2] > 0) + 9 * (p[:, 2] <= 0)
    add(Piece('jack', fabric(PL, thread=lambda x: np.maximum(np.minimum(Q(x['p'])[2] * 3, 1) * (fr(x['p']) > .034), 0), dirt=0, fade=.05), b.trunk_skin(), ts, (-.27, .84, -.21), (.27, 1.56, .21), .0080, 3200, None, lambda p: .0085 * Q(p)[0] * ss(.020, .034, fr(p)) + .0035 * np.minimum(Q(p)[2] * 2, 1) * (fr(p) > .034) + weave(*cylc(p, R=.16), .004, .0003), density=1.25))
    # the front closes left over right, under a braid, with horn toggles
    fs = lambda p: ts(p) - .010; add(Piece('fly', fabric(PD, thread=lambda x: line(np.abs(fr(x['p']) - .0225), .0034), dye=False, dirt=0, fade=0), b.trunk_skin(), lambda p: smax(shell(fs(p), .0045), np.maximum(fr(p) - .030, 1.0 - p[:, 1]), .004), (-.08, .95, .0), (.06, 1.50, .24), .0050, 1100, None, lambda p: .0016 * line(np.abs(fr(p) - .0225), .0034), density=1.35))
    t = np.linspace(.05, .28, 500); zf = lambda y, x=-.018: t[np.argmin(np.abs(fs(np.column_stack([0 * t + x, 0 * t + y, t])) - .004))]
    for i in range(5):
        y = 1.075 + .062 * i; z = zf(y); o = A(-.018, y, z + .006); add(Piece(f'toggle{i}', hide('d8c08c', dark='5a4020', rough=.4, orn=lambda l, o=o: line(l[:, 0] - o[0], .0040), ornc=GILT), b.trunk_skin(), lambda p, o=o: seg(p, o - A(.027, 0, .004), o + A(.027, 0, -.004), .0068, .0068) - .003 * np.exp(-((p[:, 0] - o[0]) / .010) ** 2), o - .045, o + .045, .0038, 300, density=1.6))
        add(Piece(f'loop{i}', hide(GILT, dark='6a4a14'), b.trunk_skin(), lambda p, o=o: np.hypot(np.hypot(p[:, 0] - o[0] - .030, (p[:, 1] - o[1]) * 1.3) - .013, p[:, 2] - o[2] + .004) - .0030, o + A(.0, -.02, -.03), o + A(.06, .02, .02), .0030, 260, density=1.4))
    # --- the ring of tail feathers and the short cape over it ---
    sk = shoulders(); r0, r1, y0, y1 = .172, .318, 1.462, 1.300; X0, OZ = 1.13, -.012; prof = lambda v: (r0 + (r1 - r0) * np.sin(np.clip(v, 0, 1.25) * np.pi / 2 * .90) ** 1.08, y0 - (y0 - y1) * (1 - np.cos(np.clip(v, 0, 1.25) * np.pi / 2)) - .010 * v)
    at = lambda th, v, lift=0.: (lambda r, y: A(np.sin(th) * (r + lift) * X0, y + .098 * np.sin(th) ** 2 * np.sin(np.clip(v, 0, 1) * 2.2), OZ + np.cos(th) * (r + lift)))(*(float(q) for q in prof(np.float64(v))))
    N = 27
    for row, (n, v0, L, W, R, lift) in enumerate(((N, .50, .172, .070, .0290, .000), (N - 3, .22, .150, .060, .0245, .012))):
        for k in range(n):
            th = (.50 + (2 * np.pi - 1.0) * (k + .5 * 0) / (n - 1)); p0, p1 = at(th, v0, lift), at(th, v0 + .45, lift + .004); d = p1 - p0; rad = norm(A(np.sin(th), .55, np.cos(th))); jit = np.sin(k * 7.3 + row) * .10; side = norm(np.cross(rad, d)); add(feather(f'eye{row}_{k}', sk, p0 + rad * (.0035 * (k % 2)), norm(d) + side * jit, rad, L * (1 + .05 * np.sin(k * 3.1)), W, R, bend=.42, density=1.9))
    # the cape itself, dagged like a row of leaves
    n = 18; hem = lambda u: .30 * np.abs(np.cos(u * n * np.pi)) ** .7; c0, c1, h0, h1 = .108, .232, 1.530, 1.430; cp = lambda v: (c0 + (c1 - c0) * np.sin(np.clip(v, 0, 1.2) * np.pi / 2 * .92), h0 - (h0 - h1) * (1 - np.cos(np.clip(v, 0, 1.2) * np.pi / 2)) - .012 * v); H_ = .165
    def cth(x): q = x['uv']; d = (1 - q[:, 1]) * H_ * (1 - hem(q[:, 0]) * .8); return np.maximum.reduce([braid(d, .0052), line(np.minimum(q[:, 0], 1 - q[:, 0]) * 1.2 - .008, .0045)])
    add(hoop('cape', fabric(PL, thread=cth, dirt=0, fade=0), sk, cp, 145, 14, ex=1.13, o=(0, OZ), thick=.010, relief=lambda q, p: .0018 * cth(dict(uv=q)) + weave(q[:, 0] * 1.2, q[:, 1] * H_, .0042, .0004) + .0025 * np.sin(q[:, 0] * n * 2 * np.pi) * q[:, 1], hem=hem, folds=6, amp=.004, density=1.45, side=.086, open_=.20))
    # --- standing collar ---
    ch = lambda u: .45 * (np.abs(u - .5) * 2) ** 4; qc = lambda q: quilt(q[:, 0] * .62, q[:, 1] * .095, .040, .9)
    add(hoop('collar', fabric(PL, thread=lambda x: np.maximum(line((1 - x['uv'][:, 1]) * .09 - .007, .0050), line(np.minimum(x['uv'][:, 0], 1 - x['uv'][:, 0]) * .6 - .007, .0045)), dirt=0, fade=0), 'chest', lambda v: (.092 + .030 * np.maximum(v, 0) ** 1.5, 1.502 + .082 * v), 73, 12, ex=1.03, o=(0, -.02), thick=.013, relief=lambda q, p: .0055 * qc(q)[0] * ss(.1, .25, q[:, 1]) * ss(.88, .76, q[:, 1]), hem=ch, open_=.48, density=1.5))
    add(hoop('shirt', fabric('f0e6cf', dye=False, dirt=0, fade=0), 'chest', lambda v: (.066 + .018 * (1 - v), 1.47 + .066 * v), 49, 8, o=(0, -.022), thick=.008, density=.9))
    # a clasp at the throat: one eye in gilt
    o = A(0, 1.468, zf(1.468, 0) + .030); f = Frame(o, o + A(0, 1, -.35), (0, .35, 1)); add(Piece('clasp', lambda x: (lambda c, k: (mixc(metal(base=GILT)(x)[0], c, k), 1 - .45 * k, .34 - .12 * k, 0, 0))(*eye(x['l'][:, 0], -x['l'][:, 1] * 1.0, .0235)[:2]), 'chest', lambda p: np.minimum(ell(p, (.034, .037, .010)), np.hypot(np.hypot(p[:, 0], p[:, 1] * .93) - .031, p[:, 2] - .004) - .0050), (-.045, -.045, -.02), (.045, .045, .02), .0032, 900, f, density=2.2))
    # --- the strap the quiver hangs on ---
    pl = lambda p: p[:, 0] * .66 + (p[:, 1] - 1.255) * .75; st = lambda p: ts(p) - .021
    add(Piece('strap', hide(LT, orn=lambda l: np.maximum(ss(.0060, .0048, np.hypot(pl(l), ((l[:, 1] / .036) - np.round(l[:, 1] / .036)) * .036)), line(np.abs(pl(l)) - .0165, .0014) * .6)), b.trunk_skin(), lambda p: smax(shell(st(p), .0055), np.maximum(np.abs(pl(p)) - .0225, 1.02 - p[:, 1]), .004), (-.27, 1.01, -.22), (.27, 1.52, .25), .0060, 1500, None, lambda p: .0014 * ss(.003, .001, np.abs(np.abs(pl(p)) - .0165)), density=1.3))
    # --- arms ---
    for c, g in SIDE.items():
        sq = lambda u, v: quilt(u, v, .046, .8); add(lit(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .070, .060, fabric(PL, dirt=0, fade=.05), b.limb_skin(['arm' + c, 'fore' + c]), (.40, .080, 0), lambda u, v: .0070 * sq(u, v)[0], 1500), .5))
        add(limb('under' + c, b, 'fore' + c, 'hand' + c, .057, .040, fabric(CR, dye=False, dirt=0, fade=0), b.limb_skin(['arm' + c, 'fore' + c]), (.35, .068, 0), lambda u, v: weave(u, v, .004, .0004) + .0045 * np.sin(v * 105 + np.sin(u * 40) * .8), 900))
        ab = limbf(b, 'arm' + c, 'fore' + c); y = ab.L * .92; add(Piece('elbow' + c, fabric(PD, thread=lambda x, y=y: line(np.abs(x['l'][:, 1] - y) - .014, .0034), dye=False, dirt=0, fade=0), 'arm' + c, lambda p, y=y: smax(shell(np.hypot(p[:, 0], p[:, 2]) - .0665, .0075), np.abs(p[:, 1] - y) - .021, .006), (-.1, y - .04, -.1), (.1, y + .04, .1), .0052, 700, ab, density=1.2))
    return P


def legs(b):
    J, P = b.J, []; add = lambda *x: P.extend(x); circ = 1.6
    for c, g in SIDE.items(): add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .098, .066, fabric('3c3a52', dirt=.25, dye=False, accent=lambda x, g=g: ss(-.1, .1, np.sin(np.arctan2(x['l'][:, 0], x['l'][:, 2]) * 2 + .4)) * .0, accentc=PL), b.limb_skin(['thigh' + c, 'shin' + c], .07), (.32, .104, .006), lambda u, v: .0030 * np.sin(v * 60 + np.sin(u * 30)) + weave(u, v, .004, .0003), 1000))
    # four coat tails, cut away in front, long behind, quilted like the jack; the lining shows when you run
    for i, (u0, u1, v1, cutw) in enumerate(((.045, .245, .84, 1), (.755, .955, .84, -1), (.255, .492, 1.12, -1), (.508, .745, 1.12, 1))):
        w = (u1 - u0) * circ * 1.05; H = .62 * v1; front = i < 2
        hem = (lambda u, cutw=cutw: .34 * np.clip(1 - u if cutw > 0 else u, 0, 1) ** 1.7 + .03 * np.sin(u * 6)) if front else (lambda u, cutw=cutw: .20 * np.clip(u if cutw > 0 else 1 - u, 0, 1) ** 1.6 + .02 * np.sin(u * 5))
        def parts(q, w=w, H=H, hem=hem): d = (1 - q[:, 1]) * H * (1 - hem(q[:, 0])); e = np.minimum(q[:, 0], 1 - q[:, 0]) * w; return np.minimum(d, e), d, (q[:, 0] - .5) * w
        gd = .24 if front else .30
        def paint(x, parts=parts, w=w, H=H, front=front, cutw=cutw):
            q = x['uv']; m, d, X = parts(q); a = fabric(PL, thread=lambda x_: np.maximum.reduce([braid(m, .0062), np.minimum(quilt(X, d, .058, .82)[2] * 3, 1) * (m > .036)]), dirt=.35)(x); xo = X - (.0 if not front else -cutw * .045) ; R = .040 if front else .046; c, k, s = eye(xo, -(d - (.092 if front else .100)), R); k = k * (d < .2); return mixc(a[0], c * (.72 + .5 * noise(x['p'], 60, 2, 2))[:, None], k), a[1] * (1 - k) + .22 * k, a[2] * (1 - k) + .55 * k, a[3] if len(a) > 3 else 0, a[4] * (1 - k) if len(a) > 4 else 0
        add(panel(f'tail{i}', b, paint, u0, u1, 0, v1, hem=hem, lift=.014 + .006 * (i % 2), folds=1.5, amp=.009, res=(33, 28), thick=.012, relief=lambda q, p, parts=parts: (lambda m, d, X: .0050 * quilt(X, d, .058, .82)[0] * ss(.026, .040, m) * ss(.150, .165, np.abs(d) + .06 * 0) + .0016 * braid(m, .0062))(*parts(q)), density=1.2, seed=i * 1.3))
    # a short under-skirt of linen so nobody sees the seams of the hose
    u = panel('linen', b, fabric(CR, thread=lambda x: line((1 - x['uv'][:, 1]) * .31 - .010, .0045), dye=False, dirt=.35), 0, 1, 0, .50, folds=11, amp=.010, lift=-.004, res=(121, 14), thick=.008, relief=lambda q, p: weave(q[:, 0] * circ, q[:, 1] * .36, .0045, .0004), density=.95); u.closed = True; add(u)
    # belt with an eye for a buckle, pouch, knife, three feathers
    bel = lambda p: (np.hypot(p[:, 0] / .198, (p[:, 2] - .004) / .165) - 1) * .180
    add(Piece('belt', hide(LT, orn=lambda l: np.maximum(line(np.abs(l[:, 1] - 1.018) - .029, .0022), scrolls(np.arctan2(l[:, 0], l[:, 2]) * .185, l[:, 1] - 1.018, .050, .0022))), b.trunk_skin(), lambda p: smax(shell(bel(p) + .02 * ss(1.02, 1.09, p[:, 1]), .007), np.abs(p[:, 1] - 1.018) - .038, .005), (-.24, .96, -.21), (.24, 1.08, .21), .0060, 1700, None, lambda p: .0014 * scrolls(np.arctan2(p[:, 0], p[:, 2]) * .185, p[:, 1] - 1.018, .050, .0022), density=1.25))
    o = A(0, 1.016, .178); f = Frame(o, o + A(0, 1, 0), (0, 0, 1)); add(Piece('buckle', lambda x: (lambda c, k: (mixc(metal(base=GILT)(x)[0], c, k), 1 - .45 * k, .34 - .12 * k, 0, 0))(*eye(x['l'][:, 0], -x['l'][:, 1], .034)[:2]), 'pelvis', lambda p: np.minimum(ell(p, (.046, .050, .013)), np.hypot(np.hypot(p[:, 0], p[:, 1] * .93) - .043, p[:, 2] - .005) - .0066), (-.06, -.06, -.02), (.06, .06, .03), .0036, 1300, f, density=1.9))
    tk = lambda u0: (lambda p: b.sk_skirt(np.column_stack([np.full(len(p), u0), np.clip((.965 - p[:, 1]) / .62, 0, 1)])))
    po = A(-.158, .935, .118); pf = Frame(po, po + A(0, 1, .0), (-.75, 0, .66)); add(Piece('pouch', hide(LT, orn=lambda l: np.maximum(line(l[:, 1] + .006 - 3.2 * l[:, 0] ** 2, .0030) * (l[:, 2] > .01), ss(.0085, .0072, np.hypot(l[:, 0], l[:, 1] + .016)))), tk(.86), lambda p: smin(rbox(p - A(0, -.010, .0), (.046, .042, .020), .018), ell(p - A(0, -.028, .006), (.050, .040, .026)), .02), (-.07, -.09, -.05), (.07, .05, .05), .0052, 700, pf, lambda p: .003 * line(p[:, 1] + .006 - 3.2 * p[:, 0] ** 2, .003), density=1.3))
    ko = A(.192, .975, .040); kf = Frame(ko, ko + A(.10, -1, -.18), (.9, .1, .3)); add(Piece('knife', hide(LD, orn=lambda l: np.maximum.reduce([ss(-.010, -.006, l[:, 1]) * ss(.012, .008, l[:, 1]), ss(.165, .169, l[:, 1]), line(l[:, 0], .0014) * (l[:, 1] > .02)])), tk(.21), lambda p: np.minimum(np.maximum(ell(p - A(0, .06, 0), (.021, .14, .0115)), -.004 - p[:, 1]), np.minimum(seg(p, A(0, -.004, 0), A(0, -.092, 0), .0115, .0135), rbox(p - A(0, -.004, 0), (.024, .006, .010), .004))), (-.04, -.12, -.03), (.04, .21, .03), .0044, 900, kf, density=1.4))
    for j in range(3): u0 = .155 + .030 * j; e0 = skirt_sheet(np.array([u0]), np.array([.02]))[0]; e1 = skirt_sheet(np.array([u0 + .008 * (j - 1)]), np.array([.40]))[0]; nr = norm(A(np.sin(u0 * 6.283), 0, np.cos(u0 * 6.283))); add(feather(f'hang{j}', lambda p, u0=u0: b.sk_skirt(np.column_stack([np.full(len(p), u0), np.clip((.985 - p[:, 1]) / .62, 0, 1)])), e0 + nr * (.040 + .004 * j), e1 - e0 + A(0, 0, .02 * (j - 1)), nr, L=.27 - .035 * abs(j - 1), W=.066, R=.0275, bend=.10, res=(5, 14), density=2.))
    return P


def boots(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fk = limbf(b, 'shin' + c, 'foot' + c); lg = lambda p: smin(rcone(p - A(0, .02, 0), .071, .053, .38), ell(p - A(0, .13, -.020), (.066, .12, .069)), .03); sd = lambda p, g=g: out(p, -g)[:, 0]
        lace = lambda p, g=g: (lambda q: np.minimum(np.abs(q % 1 - .5), 1) )(p[:, 1] / .034)
        add(Piece('leg' + c, hide(LT, dark='2a180e'), b.limb_skin(['thigh' + c, 'shin' + c, 'foot' + c]), lambda p: smax(lg(p), .030 - p[:, 1], .006), (-.1, .0, -.12), (.1, .45, .1), .0062, 1300, fk, lambda p: .0035 * np.sin(p[:, 1] * 62 + np.sin(p[:, 0] * 50) * 1.2) * ss(.25, .35, p[:, 1]), density=1.1))
        # turned down at the knee: the plum lining shows, with a braid along its edge
        ct = lambda q: (.102 + .012 * np.cos((q - .5 * (g < 0)) * 2 * np.pi)); hem = lambda u: .16 * (.5 + .5 * np.cos(u * 2 * np.pi)); cth = lambda x, hem=hem: braid((1 - x['uv'][:, 1]) * .125 * (1 - hem(x['uv'][:, 0])), .0050)
        add(sleeve('cuff' + c, b, c, 'shin' + c, fabric(PL, thread=cth, dirt=.2, fade=0), 'shin' + c, 'foot' + c, .076, .092, .018, .142, nu=57, nv=10, thick=.009, relief=lambda q, p, cth=cth: .0016 * cth(dict(uv=q)) + weave(q[:, 0] * .5, q[:, 1] * .12, .0042, .0004), hem=hem, folds=3, amp=.003, density=1.4)); add(Piece('lip' + c, fabric(PL, dirt=.1, fade=0), 'shin' + c, lambda p: torus(p - A(0, .020, 0), .073, .0095), (-.1, -.0, -.1), (.1, .04, .1), .0055, 600, fk, density=1.1))
        # a thong wound round ankle and calf
        crs = lambda p: np.minimum(np.abs(((np.arctan2(p[:, 0], p[:, 2]) * .060 + (p[:, 1] - .20) * .7) / .094 + .5) % 1 - .5), np.abs(((np.arctan2(p[:, 0], p[:, 2]) * .060 - (p[:, 1] - .20) * .7) / .094 + .5) % 1 - .5)) * .094
        add(Piece('thong' + c, hide(LD, orn=lambda l: 0 * l[:, 0]), 'shin' + c, lambda p: smax(shell(lg(p) - .005, .0050), np.maximum((crs(p) - .0075) * .7, np.maximum(.165 - p[:, 1], p[:, 1] - .365)), .003), (-.1, .14, -.12), (.1, .39, .1), .0048, 1700, fk, density=1.2))
        an = lambda p: smax(shell(lg(p) - .006, .0065), np.abs(p[:, 1] - .372) - .013, .004); add(Piece('ankle' + c, hide(LD, orn=lambda l: line(np.abs(l[:, 1] - .372) - .009, .0016)), 'shin' + c, an, (-.1, .34, -.12), (.1, .40, .1), .0052, 500, fk, density=1.2)); e = A(out(A(.062, 0, 0)[None], -g)[0][0], .372, .018); fe = Frame(fk.back(e[None])[0], fk.back((e + A(0, -.1, 0))[None])[0], A(-g * -1, 0, .3) @ fk.R); add(Piece('stud' + c, metal(base=GILT), 'shin' + c, lambda p, e=e: ell(p - e, (.013, .015, .015)), e - .03, e + .03, .0040, 260, fk, density=1.4))
        k = 1.15; add(boot('boot' + c, b, c, hide(LT, dark='2a180e', orn=lambda l, k=k: np.maximum(line(l[:, 0], .0014) * (l[:, 2] / k > .05) * (l[:, 1] > .05), line(l[:, 1] / k - .034, .0016))), k, False, tris=1600))
    return P


def hands(b):
    J, P = b.J, []; add = lambda *x: P.extend(x)
    for c, g in SIDE.items():
        fe = limbf(b, 'fore' + c, 'hand' + c); L = fe.L; bow = c == 'L'; y0 = .040 if bow else .115; va = lambda p: rcone(p - A(0, .040, 0), .068, .048, L - .055); vc = lambda p, y0=y0: np.maximum(y0 + (.030 * np.cos(np.arctan2(p[:, 0], p[:, 2])) if bow else 0) - p[:, 1], p[:, 1] - L + .006); G2 = lambda p: np.arctan2(p[:, 0], p[:, 2]) * .058
        lac = lambda l, g=g: np.minimum(np.abs(G2(l) - np.sign(g) * -.0), 9)
        add(Piece('bracer' + c, hide(LT, orn=lambda l, vc=vc: np.maximum.reduce([line(vc(l) + .013, .0038), scrolls(l[:, 1] - .05, np.abs(out(l, g)[:, 2]) * 0 + G2(out(l, g)) + .0, .052, .0022) * (np.abs(G2(out(l, g))) < .035) * (vc(l) < -.02) * bow])), 'fore' + c, lambda p, vc=vc: np.minimum(smax(va(p), vc(p), .004), np.minimum(roll(va(p), vc(p), .0080), 9 + 0 * p[:, 0])), (-.095, .0, -.095), (.095, L + .03, .095), .0052, 1500, fe, lambda p, vc=vc: .0014 * line(vc(p) + .013, .0038), density=1.35))
        for j in range(4 if bow else 2): y = (.085 + .040 * j) if bow else (.150 + .040 * j); add(Piece(f'band{j}{c}', hide(PD, orn=lambda l: 0 * l[:, 0]), 'fore' + c, lambda p, y=y: smax(shell(va(p) - .0045, .0042), np.abs(p[:, 1] - y - .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 2)) - .0062, .003), (-.095, y - .02, -.095), (.095, y + .02, .095), .0046, 340, fe, density=1.1)) if y < L - .02 else None
        if bow:      # the shield on the inside of the bow arm: one big eye
            e = A(0, .140, .066); add(Piece('shieldL', lambda x: (lambda c_, k: (mixc(metal(base=GILT)(x)[0], c_, k), 1 - .45 * k, .34 - .12 * k, 0, 0))(*eye(x['l'][:, 0], x['l'][:, 1] - .138, .036)[:2]), 'foreL', lambda p: smax(shell(va(p) - .010, .0055), (np.hypot(p[:, 0] / .040, (p[:, 1] - .140) / .058) - 1) * .042, .004), (-.06, .06, .02), (.06, .22, .10), .0040, 1100, fe, density=1.9))
        o = A(g * .629, 1.030, .042); fs = Frame(o, o + A(g * .41, .87, -.26), (0, 0, 1)); add(Piece('stud' + c, metal(base=GILT, field=lambda l: ss(.0125, .0115, np.hypot(l[:, 0], l[:, 2])), fieldc=TQ), 'hand' + c, lambda p: np.minimum(ell(p, (.020, .0075, .020)), ell(p - A(0, .003, 0), (.0125, .0095, .0125))), A(-.03, -.02, -.03), A(.03, .02, .03), .0034, 320, fs, density=1.5))
    return P


def helm(b):
    """a hunting cap: long beak in front, brim turned up behind, worn over a hood, with the best three feathers of the bird"""
    P = []; add = lambda *x: P.extend(x); H = A(0, 1.712, -.012)
    hs = lambda p: smin(smin(ell(p - H, (.105, .128, .133)), ell(p - A(0, 1.60, -.030), (.097, .088, .099)), .06), ell(p - A(0, 1.700, -.090), (.070, .080, .062)), .05); op = lambda p: (np.hypot(p[:, 0] / .076, (p[:, 1] - 1.668) / .100) - 1) * .078; cut = lambda p: np.maximum(np.minimum(-op(p), p[:, 2] - .010), 1.553 - p[:, 1])
    fold = lambda p: .005 * np.sin(np.arctan2(p[:, 1] - 1.62, -p[:, 2] + .06) * 11 + np.abs(p[:, 0]) * 30) * ss(.03, -.06, p[:, 2]) + .003 * (noise(p, 18, 2, 3) - .5)
    add(Piece('hood', fabric(PD, thread=lambda x: line(op(x['p']) - .011, .0050) * (x['p'][:, 2] > .0), dye=False, dirt=0, fade=0), 'head', lambda p: np.minimum(smax(shell(hs(p), .0060), cut(p), .005), roll(hs(p), cut(p), .0085)), (-.15, 1.53, -.20), (.15, 1.86, .16), .0056, 3200, None, lambda p: fold(p) + weave(p[:, 0] + p[:, 2], p[:, 1], .0042, .0004), density=1.2, cull=False))
    # the cap sits a little to the left ear, beak down
    tilt = norm(A(.10, 1, .10)); fw = norm(A(0, 0, 1) - tilt * tilt[2]); O = A(0, 1.752, -.010); fc = Frame(O, O + tilt, fw); hz = lambda p: p[:, 1]
    crown = lambda p: smin(ell(p - A(0, .012, -.004), (.119, .094, .146)), ell(p - A(0, .085, .010), (.052, .060, .090)), .05) + .012 * np.exp(-(p[:, 0] / .018) ** 2) * ss(.05, .11, p[:, 1])
    add(Piece('crown', fabric(PL, thread=lambda x: 0 * x['p'][:, 0], dirt=0, fade=.05, rough=.95), 'head', lambda p: smax(crown(p), -.012 - p[:, 1], .006), (-.15, -.04, -.18), (.15, .16, .17), .0062, 2200, fc, lambda p: .0020 * (noise(p, 40, 3, 4) - .5), density=1.5))
    ob = lambda p: np.abs(p[:, 1] - .016 - .03 * 0) - .015; add(Piece('bandh', fabric(PD, thread=lambda x: np.maximum(line(np.abs(x['l'][:, 1] - .016) - .011, .0026), beads(np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .13, x['l'][:, 1] - .016, .022, .0058)), dye=False, dirt=0, fade=0), 'head', lambda p: smax(shell(crown(p) - .003, .0055), ob(p), .004), (-.15, -.02, -.18), (.15, .05, .18), .0048, 2000, fc, lambda p: .0028 * beads(np.arctan2(p[:, 0], p[:, 2]) * .13, p[:, 1] - .016, .022, .0058), density=1.7))
    # brim: u runs round the head, v outward. In front it reaches out to a point, behind it stands up against the crown
    def brim(u, v, k=0.):
        v = np.maximum(v, 0); th = u * 2 * np.pi; c_, s_ = np.cos(th), np.sin(th); r0 = 1 / np.sqrt((s_ / .117) ** 2 + (c_ / .144) ** 2); beak = np.exp(-np.maximum(1 - c_, 0) / .085); front = ss(.10, .95, c_); back = ss(.45, -.50, c_)
        w = .050 + .160 * beak + .030 * back; up = (.070 * (1 - front) + .045 * back) * v ** 1.2 - .014 * beak * v ** 1.7 + .010 * front * (1 - beak) * v; lay = w * v * (1 - .80 * (1 - front) * v ** .8); r = r0 + lay
        return fc.back(np.stack([s_ * r, -.004 + up, c_ * r], 1))
    bth = lambda x: (lambda q: braid((1 - q[:, 1]) * .075 + .004, .0050))(x['uv'])
    bm = Piece('brim', fabric(PL, thread=bth, dirt=0, fade=0, rough=.95), 'head', sheet=brim, res=(97, 12), closed=True, thick=.0085, relief=lambda q, p: .0015 * bth(dict(uv=q)) + .0016 * (noise(brim(q[:, 0], q[:, 1]), 40, 3, 4) - .5), density=1.8, flip=True); add(bm)
    # feathers from a gilt eye at the left side, sweeping back over the shoulder
    s0 = fc.back(A(.118, .030, .034)[None])[0]; fe = Frame(s0, s0 + tilt, A(1, .1, .25)); add(Piece('brooch', lambda x: (lambda c, k: (mixc(metal(base=GILT)(x)[0], c, k), 1 - .45 * k, .34 - .12 * k, 0, 0))(*eye(x['l'][:, 0], -x['l'][:, 1], .0195)[:2]), 'head', lambda p: np.minimum(ell(p, (.026, .028, .010)), np.hypot(np.hypot(p[:, 0], p[:, 1] * .93) - .0245, p[:, 2] - .004) - .0042), (-.035, -.035, -.02), (.035, .035, .02), .0030, 800, fe, density=2.2))
    for j, (d, L, W, R, bend, nor) in enumerate(((A(.26, .52, -1.), .44, .092, .0385, .95, A(.55, .9, .3)), (A(.42, .30, -1.), .39, .086, .0360, .85, A(.75, .7, .3)), (A(.18, .80, -1.), .36, .082, .0340, .95, A(.35, 1, .4)))): add(feather(f'plume{j}', 'head', s0 + A(-.004 - .003 * j, .004 * j, -.010), d, nor, L, W, R, bend=bend, res=(7, 20), density=2.4))
    return swelled(P)


# ------------------------------------------------------------------ what hangs on the back
def quiver(b):
    """a leather tube slung across the back, mouth over the right shoulder; hangs on the chest, whatever that is dressed in"""
    T0, T1 = A(.120, 1.060, -.262), A(-.150, 1.560, -.238); f = Frame(T0, T1, (0, 0, -1)); L = f.L; R = lambda y: .050 + .016 * ss(0, L, y); el = lambda p: np.hypot(p[:, 0], p[:, 2] * 1.18)
    S = [Piece('tube', hide(LT, orn=lambda l: np.maximum.reduce([line(np.abs(l[:, 1] - L + .030) - .018, .0026), line(np.abs(l[:, 1] - .045) - .016, .0026), scrolls(l[:, 1] - .09, np.arctan2(l[:, 0], l[:, 2]) * .058, .072, .0028) * (l[:, 1] > .085) * (l[:, 1] < L - .07) * (np.abs(np.arctan2(l[:, 0], l[:, 2])) < .75)])), 'chest', lambda p: smax(np.maximum(el(p) - R(p[:, 1]), -(el(p) - R(p[:, 1]) + .009) * (p[:, 1] > .1) - 9 * (p[:, 1] <= .1)), np.maximum(-p[:, 1], p[:, 1] - L), .006), (-.08, -.02, -.08), (.08, L + .02, .08), .0052, 2600, f, lambda p: .0012 * (noise(p, 30, 3, 4) - .5), density=1.4),
         Piece('lip', metal(base=GILT, orn=lambda l: rope(np.arctan2(l[:, 0], l[:, 2]) * .066, l[:, 1] - L, .014, .010), trimc='f2cf78'), 'chest', lambda p: np.hypot(el(p) - R(L), p[:, 1] - L) - .0078, (-.09, L - .02, -.09), (.09, L + .02, .09), .0044, 900, f, density=1.5), Piece('foot', metal(base=GILT), 'chest', lambda p: smax(ell(p - A(0, .012, 0), (.055, .030, .048)), p[:, 1] - .014, .004), (-.07, -.03, -.07), (.07, .03, .07), .0050, 500, f, density=1.3)]
    band_ = lambda y: Piece(f'band{y}', fabric(PL, thread=lambda x, y=y: line(np.abs(x['l'][:, 1] - y) - .018, .0036), dirt=0, fade=0), 'chest', lambda p: smax(shell(el(p) - R(p[:, 1]) - .002, .0065), np.abs(p[:, 1] - y) - .026, .005), (-.09, y - .04, -.09), (.09, y + .04, .09), .0050, 800, f, density=1.3); S += [band_(L * .33), band_(L * .72)]
    rng = np.random.default_rng(4); n = 9                                 # arrows: nocks and vanes over the lip
    for k in range(n):
        a = k * 2.4; r = .040 * np.sqrt((k + .4) / n); x, z = np.cos(a) * r, np.sin(a) * r / 1.18; h = L + .150 + .045 * rng.random(); tx, tz = x * 1.9, z * 1.9; o0, o1 = A(x, L - .05, z), A(tx, h, tz); fa = Frame(f.back(o0[None])[0], f.back(o1[None])[0], (0, 0, -1)); Lh = fa.L
        S.append(Piece(f'shaft{k}', hide('d8b478', dark='6a4a22', rough=.6, orn=lambda l, Lh=Lh: ss(Lh - .014, Lh - .010, l[:, 1]), ornc=(MADDER, 'e9dcbc', GILT)[k % 3], met=0), 'chest', lambda p, Lh=Lh: seg(p, A(0, 0, 0), A(0, Lh, 0), .0050, .0056), (-.012, -.01, -.012), (.012, Lh + .012, .012), .0032, 260, fa, density=1.2))
        for i in range(3):
            t = i * 2 * np.pi / 3 + k; col = (PL, '1c8a5a', PL)[i] if k % 3 else 'e9dcbc'
            def fn(u, v, t=t, Lh=Lh, fa=fa): w = .024 * np.sin(np.clip(v * .92 + .06, 0, 1) * np.pi) ** .55; rr = .004 + u * w; return fa.back(np.stack([np.sin(t) * rr, Lh - .118 + .098 * v - .012 * u, np.cos(t) * rr], 1))
            S.append(Piece(f'vane{k}_{i}', fabric(col, dye=col == PL, dirt=0, fade=0, thread=lambda x: ss(.86, .92, x['uv'][:, 0]) * .8), 'chest', sheet=fn, res=(3, 7), thick=.0026, density=1.6))
    forge('quiver', S, [('chest', None, b.J['chest'])], OUT[0], 768, dict(dyed=1), origin=b.J['chest'])


# ------------------------------------------------------------------ bows. y runs up the bow, z looks at the target, the string lies at -z
BONES = ('gripL', 'bowU0', 'bowU1', 'bowUs', 'bowD0', 'bowD1', 'bowDs')      # riser, two joints per limb, half the string on each
def bow(name, half, curve_, thick, wide, wood, S_, brace, cloth, hinge=(.15, .44), size=768, tipn=None, tris=2600, string='d9c79c'):
    """curve_(t) = how far back the limb lies, t = 0 at the hand and 1 at the nock. All joints are bound at the hand; the game bends the limbs and puts the string where the fingers are"""
    f = held('L'); h0, h1 = hinge; mid = lambda y: curve_(np.clip(np.abs(y) / half, 0, 1.2)); w1 = lambda y: ss(h0 - .06, h0 + .08, y); w2 = lambda y: ss(h1 - .10, h1 + .10, y)
    def skin(p): y = f.to(p)[:, 1]; u, d = np.maximum(y, 0), np.maximum(-y, 0); a, b_, c, e = w1(u), w2(u), w1(d), w2(d); return list(BONES), np.stack([1 - a - c, a - b_, b_, 0 * a, c - e, e, 0 * a], 1)
    def tip(s): return lambda p: (['bowU1' if s > 0 else 'bowD1'], np.ones((len(p), 1)))
    tz = lambda y: thick(np.clip(np.abs(y) / half, 0, 1.1)); tx = lambda y: wide(np.clip(np.abs(y) / half, 0, 1.1)); L = half + .02
    stave = lambda p: (lambda y, z: smax(np.hypot(p[:, 0] / tx(y), z / tz(y)) * np.minimum(tx(y), tz(y)) - np.minimum(tx(y), tz(y)), np.abs(y) - L, .006))(p[:, 1], p[:, 2] - mid(p[:, 1])) * .85; zt = float(curve_(np.float64(1.)))
    P = [Piece('stave', wood(lambda l: l[:, 2] - mid(l[:, 1]), tz, lambda l: l[:, 1] / half), skin, stave, (-.05, -L - .02, min(zt, 0) - .06), (.05, L + .02, .06), .0050, tris, f, lambda p: .0010 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.5)]
    for s, bn in ((1, 'bowUs'), (-1, 'bowDs')):
        a, c = A(0, s * half, zt), A(0, 0, -brace); P.append(Piece(f'string{s}', hide(string, dark='5a4626', rough=.7), bn, lambda p, a=a, c=c: seg(p, a, c, .0034, .0034) - .0016 * ss(.085, .06, np.abs(p[:, 1])), A(-.01, min(0, s * half) - .01, min(zt, -brace) - .012), A(.01, max(0, s * half) + .01, max(zt, -brace) + .012), .0030, 420, f, density=1.))
    P += S_(f, skin, tip, mid, half, zt); forge(name, P, [('gripL', None, A(0, 0, 0))] + [(n, 'gripL', A(0, 0, 0)) for n in BONES[1:]], OUT[0], size, dict(tip=half, dyed=1, bow=[half, zt, brace, h0, float(curve_(np.float64(h0 / half))), h1, float(curve_(np.float64(h1 / half)))]))


def yewwood(heart, sap, orn=None):
    """two woods in one stave: pale sapwood towards the target, red heart towards the archer"""
    def make(z, tz, t):
        H, S_ = hide(heart, dark='2a120a', rough=.36, orn=(lambda l: orn(l, t(l))) if orn else None), hide(sap, dark='7a5a2a', rough=.40, orn=(lambda l: orn(l, t(l))) if orn else None)
        def f(x): a, b_ = H(x), S_(x); k = ss(-.12, .12, z(x['l']) / tz(x['l'][:, 1]) - .10 + .25 * (noise(x['l'] * A(30, 3, 30), 1, 2, 3) - .5)); return (mixc(a[0], b_[0], k), *[a[i] * (1 - k) + b_[i] * k if hasattr(a[i], '__len__') else a[i] for i in range(1, len(a))])
        return f
    return make


def horns(tip, half, zt, mid, col='2a211c', curl=.055, base=GILT, r=.0135):
    """horn on both ends, with the groove the string sits in"""
    out_ = []; z0 = float(mid(np.array([half - .045]))[0]) - zt
    for s in (1, -1):
        o = A(0, s * half, zt); q = lambda p, s=s: (p - o_(s)) * A(1, s, 1); o_ = lambda s: A(0, s * half, zt)
        out_ += [Piece(f'nock{s}', hide(col, dark='0e0a08', rough=.28, orn=lambda l, q=q: np.exp(-((q(l)[:, 1] + .034) / .0055) ** 2), ornc=base), tip(s), lambda p, q=q: smin(seg(q(p), A(0, -.045, z0), A(0, .012, 0), r, r * .92), seg(q(p), A(0, .012, 0), A(0, .012 + curl, curl * .75), r * .92, .0030), .006) + .003 * np.exp(-((q(p)[:, 1]) / .005) ** 2), A(-.03, min(s * half - s * .06, s * half + s * (curl + .03)), zt - .03), A(.03, max(s * half - s * .06, s * half + s * (curl + .03)), zt + curl + .03), .0036, 700, None, density=1.8)]
    return out_


def onto(f, P):
    for p in P: p.frame = f
    return P


def tassel(f, skin, o, L, col, n=2, dye=True, seed=0):
    out_ = []
    for i in range(n):
        g = (1, -1)[i % 2]; l_ = L * (1, .78)[i % 2]
        def fn(u, v, g=g, l_=l_, i=i): x = (u - .5) * .026 * (1 + .5 * v); return f.back(np.stack([g * (.006 + .012 * v) + x * .3, o[1] - l_ * v * .9, o[2] + x + .010 * np.sin(v * 4 + i)], 1))
        out_.append(Piece(f'tassel{seed}{i}', fabric(col, dye=dye, dirt=0, fade=0, thread=lambda x: line((1 - x['uv'][:, 1]) * .1 - .008, .0035)), skin if isinstance(skin, str) else (lambda q, fn=fn: skin(fn(q[:, 0], q[:, 1]))), sheet=fn, res=(4, 8), thick=.004, density=1.3))
    return out_


def longbow(b):
    """yew, taller than most of the people who own one, with a gilt eye above the hand"""
    orn = lambda l, t: np.maximum.reduce([scrolls(np.abs(l[:, 1]) - .17, l[:, 0], .058, .0022) * (np.abs(l[:, 1]) > .165) * (np.abs(l[:, 1]) < .40), line(np.abs(np.abs(t) - .55), .004), line(np.abs(np.abs(t) - .575), .0020), line(np.abs(np.abs(t) - .78), .004)])
    def S(f, skin, tip, mid, half, zt):
        P = [wrap('wrap', 'gripL', f, .0285, -.075, .075, PL, 210)]; P += onto(f, horns(tip, half, zt, mid)); P += rings(f, 'gripL', (-.092, .092), .0262, .0068)
        for s in (1, -1): y = s * .128; e = A(0, y, float(mid(np.array([y]))[0]) + .020); fe = Frame(f.back(e[None])[0], f.back((e + A(0, 1, 0))[None])[0], A(0, 0, 1) @ f.R); P.append(Piece(f'eye{s}', lambda x: (lambda c, k: (mixc(metal(base=GILT)(x)[0], c, k), 1 - .45 * k, .34 - .12 * k, 0, 0))(*eye(x['l'][:, 0], -s * x['l'][:, 1], .0150)[:2]), 'gripL', lambda p: np.minimum(ell(p, (.0205, .0225, .0085)), np.hypot(np.hypot(p[:, 0], p[:, 1] * .93) - .0190, p[:, 2] - .003) - .0036), (-.03, -.03, -.015), (.03, .03, .015), .0028, 620, fe, density=2.2))
        o = A(0, half - .070, zt); P += tassel(f, tip(1), o, .16, PL, 2); P.append(feather('plume', tip(1), f.back((o + A(0, 0, .006))[None])[0], A(0, -1, .28) @ f.R, A(1, 0, .2) @ f.R, .185, .052, .0215, bend=.25, res=(5, 12), density=2.2)); return P
    bow('longbow', .84, lambda t: -.150 * np.abs(t) ** 1.9, lambda t: .0245 - .0105 * t ** 1.4, lambda t: .0225 - .0095 * t ** 1.4, yewwood('a5562c', 'e6c78a', orn), S, .165, PL)


def poacher(b):
    """a stick with the bark still on in places, painted with soot and tar, bound where it split"""
    orn = lambda l, t: 0 * t
    def wood(z, tz, t):
        a = hide('2b2a33', dark='0e0d12', rough=.62); b_ = hide('8a5a30', dark='2a160a', rough=.6)
        def f(x): k = ss(.55, .72, noise(x['l'] * A(26, 7, 26), 1, 3, 8)) * .85; A_, B_ = a(x), b_(x); return (mixc(A_[0], B_[0], k), *A_[1:])
        return f
    def S(f, skin, tip, mid, half, zt):
        P = [wrap('wrap', 'gripL', f, .0245, -.080, .070, '6a5a44', 150)]; P += onto(f, horns(tip, half, zt, mid, '8a7a5c', .030, '3a3a42', .0120)); rng = np.random.default_rng(3)
        for i, y in enumerate((.215, .245, -.30, -.325, .52, -.56)): z = float(mid(np.array([y]))[0]); P.append(Piece(f'bind{i}', hide('b7a37a', dark='4a3a1e'), skin, lambda p, y=y, z=z: torus((p - A(0, y, z)), .0205 - .008 * abs(y) / half, .0062) - .0008 * np.sin(np.arctan2(p[:, 0], p[:, 2] - z) * 9), A(-.04, y - .02, z - .04), A(.04, y + .02, z + .04), .0040, 320, f, density=1.2))
        for i, (y, a, l_) in enumerate(((.36, .6, .045), (-.42, 2.6, .038), (.64, -.7, .034))): z = float(mid(np.array([y]))[0]); d = norm(A(np.sin(a), .8 * np.sign(y), .8 * np.cos(a))); P.append(Piece(f'twig{i}', hide('2b2a33', dark='0e0d12'), skin, lambda p, y=y, z=z, d=d, l_=l_: seg(p, A(0, y, z), A(0, y, z) + d * l_, .0088, .0052), A(-.06, y - .06, z - .06), A(.06, y + .06, z + .06), .0040, 260, f, density=1.2))
        # a rabbit's foot for luck; the rabbit had none
        o = A(0, -.105, -.012); ft = Frame(f.back(o[None])[0], f.back((o + A(.0, -1, .25))[None])[0], (0, 1, 0)); P.append(Piece('foot', fur('b79a72', 'efe0c4'), 'gripL', lambda p: smin(ell(p - A(0, .055, 0), (.013, .030, .014)), ell(p - A(0, .082, .006), (.013, .016, .018)), .012), (-.03, .015, -.03), (.03, .11, .04), .0036, 520, ft, lambda p: fur_relief(p, 90, .003), density=1.6, edge=.004)); P.append(Piece('fcap', metal(base='8b97a8'), 'gripL', lambda p: np.minimum(cyl(p - A(0, .030, 0), .0125, .007, .002), seg(p, A(0, 0, 0), A(0, .03, 0), .0026, .0026)), (-.02, -.005, -.02), (.02, .045, .02), .0030, 260, ft, density=1.3)); return P
    bow('poacher', .76, lambda t: -.135 * np.abs(t) ** 1.7 + .020 * np.sin(t * 9) * t, lambda t: .0200 - .0095 * t ** 1.2 + .0012 * np.sin(t * 40), lambda t: .0190 - .0085 * t ** 1.2, wood, S, .160, PD, string='8a7a58')


def muster(b):
    """a war bow from the village chest: as thick as a wrist, hooped like a barrel, with the number of the parish burnt in"""
    orn = lambda l, t: np.maximum(line(np.abs(l[:, 0]) - .009, .0016) * (np.abs(t) > .24) * (np.abs(t) < .88) * .7, 0)
    def S(f, skin, tip, mid, half, zt):
        P = [wrap('wrap', 'gripL', f, .0295, -.085, .085, '3a2a20', 170)]; P += onto(f, horns(tip, half, zt, mid, 'cfc0a0', .038, IRON, .0170))
        for i, y in enumerate((.115, -.115, .27, -.27, .47, -.47, .66, -.66)):
            z = float(mid(np.array([y]))[0]); r = (.0285 - .0105 * (abs(y) / half) ** 1.4) + .0025; h = .024 if i < 2 else .0125; add_ = metal(base='7b8593', trimc=BRASS, orn=lambda l, y=y, h=h: line(np.abs(l[:, 1] - y) - h + .004, .0022), wear=1.4); P.append(Piece(f'hoop{i}', add_, skin, lambda p, y=y, z=z, r=r, h=h: smax(np.hypot(p[:, 0], (p[:, 2] - z) * .93) - r - .0030, np.abs(p[:, 1] - y) - h, .004), A(-.045, y - .035, z - .045), A(.045, y + .035, z + .045), .0042, 420, f, density=1.4))
        for s in (1, -1): y = s * .195; z = float(mid(np.array([y]))[0]); P.append(Piece(f'blue{s}', fabric('2b56a3', dye=False, thread=lambda x, y=y: line(np.abs(x['l'][:, 1] - y) - .026, .0030), dirt=0, fade=.1), skin, lambda p, y=y, z=z: smax(np.hypot(p[:, 0], (p[:, 2] - z) * .93) - .0300, np.abs(p[:, 1] - y) - .033, .004) + .0012 * np.sin(p[:, 1] * 420 + p[:, 0] * 60), A(-.045, y - .045, z - .045), A(.045, y + .045, z + .045), .0044, 420, f, density=1.3))
        o = A(0, .195, .030); P += tassel(f, skin, o, .15, '2b56a3', 2, False, 3); return P
    bow('muster', .88, lambda t: -.145 * np.abs(t) ** 2.1, lambda t: .0285 - .0125 * t ** 1.4, lambda t: .0265 - .0110 * t ** 1.4, yewwood('7a3a1c', 'c99a58', orn), S, .165, PL)


def huntbow(b):
    """short and bent forward at the ends, hazel backed with horn and laced in green"""
    cv = lambda t: -.150 * np.sin(np.clip(t, 0, 1) * np.pi * .60) ** 1.4 + .175 * np.clip(t - .62, 0, 1) ** 1.35
    orn = lambda l, t: np.maximum.reduce([line(np.abs(np.abs(t) - .30), .012), line(np.abs(np.abs(t) - .345), .005), scrolls(np.abs(l[:, 1]) - .20, l[:, 0], .044, .0020) * (np.abs(t) > .38) * (np.abs(t) < .72)])
    def S(f, skin, tip, mid, half, zt):
        P = [wrap('wrap', 'gripL', f, .0250, -.065, .065, '27553a', 210)]; P += onto(f, horns(tip, half, zt, mid, 'e3d3ae', .058, GILT, .0140)); P += rings(f, 'gripL', (-.082, .082), .0235, .0058)
        for i, y in enumerate((.150, .175, .200, -.150, -.175, -.200, .40, -.40)): z = float(mid(np.array([y]))[0]); P.append(Piece(f'lace{i}', hide('2f6a48', dark='12301e'), skin, lambda p, y=y, z=z: smax(np.hypot(p[:, 0] / 1.15, p[:, 2] - z) - .0225 + .006 * abs(y) / half, np.abs(p[:, 1] - y - .10 * p[:, 0]) - .0068, .004), A(-.04, y - .02, z - .04), A(.04, y + .02, z + .04), .0042, 300, f, density=1.2))
        rng = np.random.default_rng(8); o = A(0, -half + .055, zt)                     # two drake's feathers
        for j in range(2):
            d = norm(A((.3, -.35)[j], -.9, .10)); L_, W_ = (.13, .11)[j], .034
            def pt(x, j=j): q = x['uv']; X = (q[:, 0] - .5); c = mixc(hexc(('1f7a5a', 'd9cdb4')[j]) * np.ones((len(X), 1)), hexc('f0ead8'), ss(.72, .78, q[:, 1]) * ss(.90, .86, q[:, 1]) if j == 0 else 0 * X); c = c * (.7 + .3 * np.sin((np.abs(X) * W_ * 1.3 - q[:, 1] * L_) / .003 * np.pi) + .3 * noise(x['p'], 50, 2))[:, None]; return mixc(c, hexc('efe2c0'), ss(.05, .02, np.abs(X))), 0, .6, 0, 0
            q_ = feather(f'drake{j}', tip(-1), f.back((o + A(0, 0, .004 * j))[None])[0], d @ f.R, A(0, .1, 1) @ f.R, L_, W_, .012, bend=.3, res=(5, 9), density=2.); q_.paint = pt; P.append(q_)
        return P
    bow('huntbow', .56, cv, lambda t: .0185 - .0075 * t ** 1.3, lambda t: .0235 - .0110 * t ** 1.2, yewwood('8a4a26', 'd9c08a', orn), S, .165, '2f6a48', hinge=(.13, .34), size=640)


# ------------------------------------------------------------------ javelins
def one(f, bone, name, y0, y1, B0, T, head=True, tris=1100):
    W = lambda y: (.012 + .027 * np.sin(np.clip((y - B0) / (T - B0), 0, 1) ** .55 * np.pi) ** 1.1) * (y > B0 - .03) * np.sqrt(np.clip((T - y) / .05, 0, 1)) + .0004
    def blade(p): y = p[:, 1]; e = np.abs(p[:, 2]); w = W(y); th = np.minimum(.0100, .0034 + .28 * np.maximum(w - e, 0)) + .0040 * np.clip(1 - e / .007, 0, 1) * (y < T - .05); barb = np.minimum.reduce([seg(np.column_stack([p[:, 0], y, e]), A(0, B0 + .045, .022), A(0, B0 - .010, .043), .0078, .0036)]); return np.minimum(np.maximum(np.maximum(np.maximum(e - w, B0 - .02 - y), y - T) * .85, (np.abs(p[:, 0]) - th) * .92), barb)
    orn = lambda l: line(np.abs(l[:, 2]) - W(l[:, 1]) + .009, .0014) * (l[:, 1] > B0 + .035)
    S = [Piece(name + 'pole', hide(ASH, dark='2f1c10', rough=.45, orn=lambda l: np.maximum(line(np.abs(l[:, 1] - B0 + .16) - .012, .0040), line(l[:, 1] - y0 - .22, .005)), ornc=MADDER, met=0), bone, lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .0128 + .0035 * ss(.0, y0, p[:, 1]), np.maximum(y0 - p[:, 1], p[:, 1] - B0)) * .9, (-.02, y0 - .02, -.02), (.02, B0 + .02, .02), .0044, tris, f, lambda p: .0010 * (noise(p * A(40, 3, 40), 1, 3) - .5), density=1.2),
         Piece(name + 'blade', metal(base='bcc7d4', rough=.24, orn=orn, trimc=BRASS, wear=1.2, grad=0), bone, blade, (-.02, B0 - .04, -.06), (.02, T + .02, .06), .0036, 1100, f, lambda p: .0008 * orn(p), density=1.6, edge=.003),
         Piece(name + 'sock', metal(base=IRON, trimc=BRASS, orn=lambda l: line(l[:, 1] - B0 + .055, .004), wear=1.3), bone, lambda p: smin(rcone(p - A(0, B0 - .070, 0), .0190, .0105, .12), torus(p - A(0, B0 - .066, 0), .0180, .0055), .004), (-.035, B0 - .09, -.035), (.035, B0 + .07, .035), .0042, 600, f, density=1.4)]
    for i in range(3):                                                  # short vanes, so it flies straight
        t = i * 2 * np.pi / 3
        def fn(u, v, t=t): rr = .009 + u * .030 * np.sin(np.clip(v * .9 + .08, 0, 1) * np.pi) ** .6; return f.back(np.stack([np.sin(t) * rr, y0 + .018 + .135 * v - .014 * u, np.cos(t) * rr], 1))
        S.append(Piece(f'{name}vane{i}', fabric((PL, CR, PL)[i], dye=i != 1, dirt=0, fade=0, thread=lambda x: ss(.86, .92, x['uv'][:, 0]) * .8), bone, sheet=fn, res=(3, 8), thick=.0030, density=1.5))
    return S


def javelin(b):
    f = held(); S = one(f, 'gripR', 'j', -.56, .5, .46, .68); S += [wrap('wrap', 'gripR', f, .0165, -.070, .070, PL, 230)] + rings(f, 'gripR', (-.085, .085), .0150, .0048); forge('javelin', S, [('gripR', None, A(0, 0, 0))], OUT[0], 512, dict(tip=.68, dyed=1))


def javelins(b):
    """three spare ones in the left hand, strapped together at the middle"""
    f = held('L'); S = []
    for i, (dx, dz, ax, az, dy) in enumerate(((.0, .018, .0, .055, .04), (.017, -.012, .05, -.03, -.03), (-.017, -.012, -.05, -.03, .0))):
        o = f.back(A(dx, dy, dz)[None])[0]; g = Frame(o, f.back(A(dx + ax, 1 + dy, dz + az)[None])[0], A(0, 0, 1) @ f.R); S += one(g, 'gripL', f'j{i}', -.56, .5, .46, .68, tris=700)
    S += [Piece('strap', hide(LT, orn=lambda l: line(np.abs(l[:, 1]) - .044, .003)), 'gripL', lambda p: smax(np.hypot(p[:, 0], p[:, 2]) - .0370, np.abs(p[:, 1]) - .055, .004), (-.05, -.07, -.05), (.05, .07, .05), .0052, 700, f, lambda p: .0016 * np.sin(p[:, 1] * 230 + np.arctan2(p[:, 0], p[:, 2])), density=1.2)]
    forge('javelins', S, [('gripL', None, A(0, 0, 0))], OUT[0], 640, dict(tip=.70, dyed=1), apart=False)


TOOLS = ('quiver', 'longbow', 'poacher', 'muster', 'huntbow', 'javelin', 'javelins')
if __name__ == '__main__':
    what = sys.argv[1]; OUT[0] = sys.argv[2] if len(sys.argv) > 2 else OUT[0]; b = HeroBody()
    if what in TOOLS: globals()[what](b)
    else: save('harrier_' + what, globals()[what](b), b, dict(chest=2048, helm=1024, hands=1024, legs=1536, boots=1024)[what], bone='head' if what == 'helm' else None, meta=dict(skin=SKIN))
