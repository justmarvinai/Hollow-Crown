"""The animals of Hartwood: hound, boar, stag, and the two great ones. One skeleton for all of them, so the game moves them with the same code.

python beasts.py hound|boar|gaffer|stag|twelve|white [out] [size]
Then pack.py on the folder and slim.py once. Bones: pelvis, spine, chest, neck, head, jaw, ears, tail in two, front legs in three (arm fore paw), hind legs in four (thigh shin hock foot).
They look towards +z. The left side has the positive x.
"""
import sys
from people import *
from kit import rcone, ell, seg, smin, smax, shell, rbox
ss_ = ss
SIDES = (('L', 1.), ('R', -1.))


class Animal:
    """J: where the joints are, legs given for the left side"""
    def __init__(s, **J):
        s.J = {}
        for k, v in J.items():
            v = A(*v)
            if k in ('arm', 'fore', 'paw', 'toe', 'thigh', 'shin', 'hock', 'foot', 'heel', 'ear'):
                for c, g in SIDES: s.J[k + c] = v * A(g, 1, 1)
            else: s.J[k] = v
        s.B = [('pelvis', '', s.J['pelvis']), ('spine', 'pelvis', s.J['spine']), ('chest', 'spine', s.J['chest']), ('neck', 'chest', s.J['neck']), ('head', 'neck', s.J['head']), ('jaw', 'head', s.J['jaw']), ('earL', 'head', s.J['earL']), ('earR', 'head', s.J['earR']), ('tail1', 'pelvis', s.J['tail1']), ('tail2', 'tail1', s.J['tail2'])]
        for c, _ in SIDES: s.B += [('arm' + c, 'chest', s.J['arm' + c]), ('fore' + c, 'arm' + c, s.J['fore' + c]), ('paw' + c, 'fore' + c, s.J['paw' + c])]
        for c, _ in SIDES: s.B += [('thigh' + c, 'pelvis', s.J['thigh' + c]), ('shin' + c, 'thigh' + c, s.J['shin' + c]), ('hock' + c, 'shin' + c, s.J['hock' + c]), ('foot' + c, 'hock' + c, s.J['foot' + c])]
        J = s.J; s.S = {'pelvis': (J['tail1'], (J['pelvis'] + J['spine']) / 2), 'spine': ((J['pelvis'] + J['spine']) / 2, (J['spine'] + J['chest']) / 2), 'chest': ((J['spine'] + J['chest']) / 2, J['neck']), 'neck': (J['neck'], J['head']), 'head': (J['head'], J['nose']), 'tail1': (J['tail1'], J['tail2']), 'tail2': (J['tail2'], J['tailend'])}
        for c, _ in SIDES: s.S.update({'arm' + c: (J['arm' + c], J['fore' + c]), 'fore' + c: (J['fore' + c], J['paw' + c]), 'paw' + c: (J['paw' + c], J['toe' + c]), 'thigh' + c: (J['thigh' + c], J['shin' + c]), 'shin' + c: (J['shin' + c], J['hock' + c]), 'hock' + c: (J['hock' + c], J['foot' + c]), 'foot' + c: (J['foot' + c], J['heel' + c])})

    def skin(s, names, soft=.030, bias=None):
        """every point goes with the bones it is close to. bias: how thick a bone is"""
        bias = bias or {}
        def f(p):
            D = []
            for b in names:
                a, e = s.S[b]; d = e - a; L = d @ d; t = np.clip(((p - a) @ d) / L, 0, 1); q = np.linalg.norm(p - a - t[:, None] * d, axis=1) - bias.get(b, 0)
                if b[-1] in 'LR' and b[:4] != 'tail': q = q + np.maximum(0, -p[:, 0] * (1 if b[-1] == 'L' else -1) + .01) * 6
                D.append(q)
            D = np.stack(D, 1); w = np.exp(-(D - D.min(1, keepdims=True)) / soft); return names, w / w.sum(1, keepdims=True)
        return f


def fur(l, flow=(9, 34, 9), seed=0): return noise(l * A(*flow), 1, 3, seed)
def hairy(a=.004, k=(46, 46, 11), seed=3): return lambda p: a * (noise(p * A(*k), 1, 3, seed) - .5) * 2 + a * .7 * (noise(p * A(*k) * 2.3, 1, 2, seed + 5) - .5) * 2
def bothsides(f): return lambda p: f(np.abs(p) * A(1, 0, 0) + p * A(0, 1, 1))
def two(d): return np.minimum(*d)


def paint_eye(col, glow=0.):
    def f(x):
        l = x['l'] if 'l' in x else x['p']; r = np.hypot(l[:, 0], l[:, 1]); front = l[:, 2] > 0; pup = ss(.42, .30, r / .01) * front; c = mixc(np.broadcast_to(hexc(col), (len(r), 3)), hexc('0c0806'), np.maximum(pup, ss(.80, .95, r / .01))); return c, 0, .12, glow * ss(.85, .6, r / .01) * (1 - .6 * pup)
    return f


def eye(name, at, r, d, col, glow, tris=90):
    """glowing when the crown has them"""
    f = Frame(at, at + norm(A(*d)), (0, 1, 0)); M = A(1, 1, 1) * .01 / r
    pt = paint_eye(col, glow); return Piece(name, lambda x: pt(dict(p=x['l'][:, [0, 2, 1]] * M, l=x['l'][:, [0, 2, 1]] * M)), 'head', lambda p: sphere(p, r), (-r * 1.2,) * 3, (r * 1.2,) * 3, r / 5, tris, f, density=1.6, cull=False)


def hound():
    """a running hound of the king's pack: black saddle, tan legs, white chest and feet, a collar of blue leather"""
    a = Animal(pelvis=(0, .665, -.34), spine=(0, .70, -.07), chest=(0, .685, .20), neck=(0, .755, .345), head=(0, .945, .505), jaw=(0, .915, .565), nose=(0, .905, .80), ear=(.070, 1.005, .535), tail1=(0, .705, -.465), tail2=(0, .655, -.68), tailend=(0, .74, -.90),
               arm=(.092, .60, .285), fore=(.100, .405, .225), paw=(.092, .135, .245), toe=(.092, .02, .315), thigh=(.086, .625, -.35), shin=(.104, .405, -.245), hock=(.094, .215, -.455), foot=(.094, .055, -.425), heel=(.094, .02, -.36)); J = a.J; P = []
    black, tan, white, dark = hexc('2b2624'), hexc('b0713a'), hexc('f1e8d8'), hexc('120e0c')
    def coat(x):
        p = x['p']; n = noise(p, 9, 3); q = noise(p, 4.2, 2, 11); y = p[:, 1] + .10 * (n - .5); z = p[:, 2]; ax = np.abs(p[:, 0]); hd = z > .50 - .5 * np.maximum(0, .86 - y); c = np.broadcast_to(tan, (len(p), 3)).copy()
        saddle = ss(.61, .66, y + .10 * (q - .5)) * ss(.36, .30, z + .12 * (q - .5)) * ss(-.52, -.46, z + .05 * (n - .5)); c = mixc(c, black, saddle); belly = np.maximum(ss(.555, .50, y) * (z > -.34) * (ax < .13), 0); c = mixc(c, white, np.clip(belly + ss(.27, .21, y) + ss(.40, .46, z + .05 * (q - .5)) * ss(.93, .86, y) * ss(.52, .46, z - .2 * np.maximum(0, .82 - y)), 0, 1))
        blaze = ss(.030, .018, ax + .012 * (n - .5)) * ss(.56, .62, z) * (y > .9) + ss(.72, .76, z + .02 * (n - .5)) * hd; c = mixc(c, white, np.clip(blaze, 0, 1)); c = mixc(c, black * 1.15, ss(.62, .55, z) * ss(1.0, 1.03, y) * hd * .55); fl = ss(.62, .66, noise(p, 60, 2, 9)) * ss(.27, .21, y) * .5; c = mixc(c, tan, fl); c = c * (.76 + .42 * noise(p * A(40, 40, 10), 1, 3, 2))[:, None]; c = mixc(c, hexc('5c4a34'), ss(.10, .0, p[:, 1]) * .5 * n); return c, 0, .74, 0
    torso = bothsides(lambda p: smin(smin(smin(ell(p - A(0, .622, .17), (.150, .205, .240)), ell(p - A(0, .665, -.11), (.112, .122, .255)), .10), ell(p - A(0, .640, -.33), (.126, .130, .155)), .09), smin(ell(p - A(.092, .565, .265), (.058, .130, .092)), ell(p - A(.090, .535, -.315), (.064, .155, .116)), .001), .045))
    neck = lambda p: smin(seg(p, A(0, .70, .28), A(0, .945, .49), .122, .080), seg(p, A(0, .66, .33), A(0, .87, .50), .080, .054), .05)
    skull = bothsides(lambda p: smin(smin(smin(ell(p - A(0, .968, .555), (.078, .064, .092)), smax(seg(p, A(0, .936, .62), A(0, .925, .785), .054, .043), np.abs(p[:, 0]) - .046, .02), .045), ell(p - A(.038, .988, .606), (.025, .018, .034)), .022), ell(p - A(.029, .896, .730), (.024, .036, .062)), .022))
    body = lambda p: smin(smin(torso(p), neck(p), .075), skull(p), .035)
    muscle = lambda p: hairy()(p) + .006 * np.clip(noise(p * A(9, 6, 14), 1, 2, 4) - .5, -.3, .3)
    P.append(Piece('body', coat, a.skin(['pelvis', 'spine', 'chest', 'neck', 'head', 'thighL', 'thighR', 'armL', 'armR'], .034, dict(pelvis=.10, spine=.11, chest=.15, neck=.07, head=.06, thighL=.035, thighR=.035, armL=.02, armR=.02)), body, (-.17, .40, -.52), (.17, 1.06, .86), .0105, 1500, None, muscle, density=1.0))
    P.append(Piece('jaw', coat, 'jaw', bothsides(lambda p: smin(seg(p, A(0, .905, .585), A(0, .878, .755), .038, .026), ell(p - A(.017, .883, .66), (.019, .018, .07)), .02)), (-.05, .84, .53), (.05, .95, .79), .0062, 200, None, hairy(.002)))
    P.append(Piece('nose', lambda x: (hexc('1d1614') * (.8 + .5 * noise(x['p'], 300, 2))[:, None], 0, .28, 0), 'head', lambda p: ell(p - A(0, .938, .818), (.021, .017, .016)), (-.03, .91, .795), (.03, .96, .84), .0052, 80))
    P.append(Piece('teeth', lambda x: (np.broadcast_to(hexc('efe6cf'), (len(x['p']), 3)), 0, .35, 0), 'head', bothsides(lambda p: np.minimum(seg(p, A(.021, .898, .775), A(.022, .872, .782), .0062, .0014), np.minimum.reduce([seg(p, A(.026, .894, .66 + .024 * i), A(.026, .880, .662 + .024 * i), .005, .0014) for i in range(4)]))), (-.035, .86, .64), (.035, .905, .80), .0034, 130, cull=False))
    P.append(Piece('lower', lambda x: (np.broadcast_to(hexc('efe6cf'), (len(x['p']), 3)), 0, .35, 0), 'jaw', bothsides(lambda p: seg(p, A(.016, .888, .752), A(.018, .916, .760), .0056, .0014)), (-.03, .88, .74), (.03, .92, .77), .0034, 60, cull=False)); P.append(Piece('tongue', lambda x: (hexc('c8606a') * (.85 + .3 * noise(x['p'], 50, 2))[:, None], 0, .3, 0), 'jaw', lambda p: ell(p - A(0, .902, .675), (.019, .0065, .072)), (-.025, .89, .59), (.025, .915, .75), .0055, 90))
    for c, g in SIDES:
        def ear(u, v, g=g): t = v; w = .046 * np.maximum(np.sin(np.clip(.16 + t * .84, 0, 1) * np.pi), 1e-4) ** .55 + .010; s_ = (u - .5) * 2; return np.stack([g * (.058 + .028 * np.sin(np.minimum(t * 2.6, 1.57)) + .010 * t + .012 * s_ * s_), 1.008 + .016 * np.sin(np.minimum(t * 3, 3.14)) - .155 * t ** 1.25, .535 + .012 * t + s_ * w], 1)
        P.append(Piece('ear' + c, lambda x: ((mixc(tan * .82, black, .45 * ss(.4, .7, noise(x['p'], 14, 2))[:, None][:, 0]) if True else 0) * (.78 + .4 * noise(x['p'] * A(40, 14, 40), 1, 3))[:, None], 0, .72, 0), 'ear' + c, sheet=ear, res=(6, 7), thick=.007, relief=lambda q, p: .0012 * (noise(np.stack([q[:, 0] * 30, q[:, 1] * 8, 0 * q[:, 0]], 1), 1, 2) - .5), flip=g > 0, cull=False))
        P.append(eye('eye' + c, A(g * .0475, .984, .636), .0128, (g * .62, .22, .75), 'e8a02c', 2.2))
        L = lambda k, c=c: J[k + c]; leg = lambda p, L=L: smin(smin(smin(seg(p, L('arm') - A(0, .03, 0), L('fore'), .058, .040), seg(p, L('fore') + A(0, .0, -.004), L('paw'), .039, .0265), .03), seg(p, L('paw'), L('toe') + A(0, .024, -.045), .025, .021), .02), foot(p - L('toe') - A(0, .004, -.024)), .02)
        def foot(q): x_ = q[:, 0]; return np.minimum(smin(ell(q, (.031, .024, .042)), np.minimum.reduce([ell(q - A(o, -.002, .030 - 14 * o * o), (.0105, .017, .020)) for o in (-.021, -.0072, .0072, .021)]), .008), np.minimum.reduce([seg(q, A(o, -.006, .046 - 14 * o * o), A(o, -.012, .060 - 14 * o * o), .0045, .0015) for o in (-.021, -.0072, .0072, .021)])) + 0 * x_
        P.append(Piece('front' + c, coat, a.skin(['arm' + c, 'fore' + c, 'paw' + c], .016), leg, np.minimum(L('arm'), L('toe')) - A(.07, .025, .10), np.maximum(L('arm'), L('toe')) + A(.07, .0, .09), .0082, 430, None, hairy(.003, (46, 14, 46))))
        back = lambda p, L=L: smin(smin(smin(smin(seg(p, L('thigh') - A(0, .05, -.01), L('shin'), .068, .046), seg(p, L('shin'), L('hock'), .044, .024), .035), seg(p, L('hock') + A(0, .012, -.008), L('foot'), .025, .021), .018), seg(p, L('hock') + A(0, .02, -.012), L('hock') + A(0, .10, .03), .014, .010), .02), foot(p - L('heel') - A(0, .004, -.022)), .02)
        P.append(Piece('hind' + c, coat, a.skin(['thigh' + c, 'shin' + c, 'hock' + c, 'foot' + c], .016, {'thigh' + c: .02}), back, np.minimum(L('heel'), L('hock')) - A(.08, .025, .06), np.maximum(L('thigh'), L('shin')) + A(.07, -.0, .06), .0085, 520, None, hairy(.003, (46, 14, 46))))
    tl = lambda p: smin(seg(p, J['tail1'] + A(0, .0, .05), J['tail2'], .030, .021), seg(p, J['tail2'], J['tailend'], .021, .009), .015); P.append(Piece('tail', lambda x: (lambda o: (mixc(o[0], white, ss(-.80, -.86, x['p'][:, 2])), 0, .74, 0))((mixc(tan, black, ss(-.62, -.52, x['p'][:, 2])) * (.76 + .42 * noise(x['p'] * A(40, 40, 10), 1, 3, 2))[:, None],)), a.skin(['pelvis', 'tail1', 'tail2'], .03), tl, (-.05, .60, -.93), (.05, .76, -.40), .0078, 260, None, hairy(.004)))
    # collar: blue leather with studs, a ring, and under it something yellow has taken root
    fr = Frame(A(0, .795, .405), A(0, .945, .53), (0, 0, 1)); col = lambda p: np.hypot(p[:, 0] / .090, p[:, 2] / .096) - 1
    P.append(Piece('collar', lambda x: (lambda st: (mixc(hexc('2f5296') * (.6 + .7 * noise(x['p'], 30, 3))[:, None], hexc('d3a24a'), st), st * .9, .55 - .2 * st, 0))(ss(.0085, .0065, np.hypot(((np.arctan2(x['l'][:, 0], x['l'][:, 2]) / 6.28318 * 12) % 1 - .5) * .047, x['l'][:, 1])) + ss(.0205, .0225, np.abs(x['l'][:, 1])) * .0), 'neck', lambda p: np.maximum(np.abs(col(p) * .092 - .003) - .006, np.abs(p[:, 1]) - .025), (-.12, -.04, -.12), (.12, .04, .12), .0072, 520, fr, lambda p: .004 * ss(.0085, .004, np.hypot(((np.arctan2(p[:, 0], p[:, 2]) / 6.28318 * 12) % 1 - .5) * .047, p[:, 1])), cull=False))
    return a, P


def tufts(name, pts, rng, K, L, w, cols, skin, lean=(0, 0, -.6), spread=.02, side=1., seg_=2):
    """single tufts of hair standing on a line: what breaks up the outline of a back"""
    pts = np.asarray(pts, float); u = np.sort(rng.random(K)); t = u * (len(pts) - 1); at = np.stack([np.interp(t, range(len(pts)), pts[:, i]) for i in range(3)], 1); V, F, N, Q = [], [], [], []; L = np.interp(u, np.linspace(0, 1, len(L)), L)
    for i in range(K):
        x0 = rng.normal(0, spread); o = at[i] + A(x0, -.012, 0); d = norm(A(x0 * 9 * side + rng.normal(0, .16), 1, 0) + A(*lean) * rng.uniform(.7, 1.3)); h = L[i] * rng.uniform(.65, 1.15); a = rng.uniform(-.7, .7); s_ = A(np.sin(a) * .8, 0, np.cos(a)); n = norm(np.cross(s_, d)); k = len(V)
        for j in range(seg_ + 1): r = j / seg_; m = o + d * h * r + A(*lean) * h * .30 * r * r; ww = w * (1 - r) ** .7 + .0008; V += [m - s_ * ww, m + s_ * ww]; N += [n, n]; Q += [[r, u[i], i / K]] * 2
        for j in range(seg_): q = k + j * 2; F += [[q, q + 1, q + 3], [q, q + 3, q + 2]]
    c0, c1 = hexc(cols[0]), hexc(cols[1])
    def paint(x): r = x['uv'][:, 0]; j = (np.sin(x['uv'][:, 2] * 913.7) * .5 + .5); return mixc(np.broadcast_to(c0, (len(r), 3)), c1, r * .8 + .2 * j) * (.72 + .5 * j)[:, None], 0, .8, 0
    return Piece(name, paint, skin, raw=(np.array(V), np.array(F), np.array(N), np.array(Q)), cull=False)


def settle(fn, pts, d):
    """move points along d until they touch the body"""
    p = np.asarray(pts, float).copy(); d = norm(A(*d))
    for _ in range(40): p += d * fn(p)[:, None] * .7
    return p


def horn(pts, r0, r1, k=3.2):
    """a chain of round cones: antlers and tusks"""
    pts = [A(*p) for p in pts]; n = len(pts) - 1; r = [r0 + (r1 - r0) * (i / n) ** .9 for i in range(n + 1)]
    def f(p):
        d = seg(p, pts[0], pts[1], r[0], r[1])
        for i in range(1, n): d = smin(d, seg(p, pts[i], pts[i + 1], r[i], r[i + 1]), .006)
        return d
    return f


def hoof(q, w=.034, h=.052):
    """cloven: two halves with a gap"""
    return np.maximum(smin(ell(q - A(-w * .52, 0, .006), (w * .56, h, w * 1.35)), ell(q - A(w * .52, 0, .006), (w * .56, h, w * 1.35)), .003), -q[:, 1] - .020)


def boar(old=False):
    """all shoulder: a wedge of bristle and temper. old: Old Gaffer, with one good tusk and what other people left in his back"""
    a = Animal(pelvis=(0, .66, -.40), spine=(0, .77, -.08), chest=(0, .74, .22), neck=(0, .75, .44), head=(0, .70, .60), jaw=(0, .585, .70), nose=(0, .50, 1.03), ear=(.105, .855, .60), tail1=(0, .71, -.585), tail2=(0, .60, -.665), tailend=(0, .44, -.69),
               arm=(.135, .55, .33), fore=(.150, .37, .27), paw=(.140, .14, .30), toe=(.140, .02, .345), thigh=(.125, .58, -.40), shin=(.155, .39, -.315), hock=(.140, .215, -.51), foot=(.135, .065, -.47), heel=(.135, .02, -.44)); J = a.J; P = []; rng = np.random.default_rng(8)
    base, pale, dark = (hexc('54483d'), hexc('a89a84'), hexc('251e1a')) if old else (hexc('46362a'), hexc('8f7759'), hexc('1f1814'))
    def coat(x):
        p = x['p']; n = noise(p, 7, 3); y = p[:, 1]; z = p[:, 2]; st = noise(p * A(60, 60, 9), 1, 3, 2); c = mixc(np.broadcast_to(base, (len(p), 3)), pale, ss(.55, .82, st) * .55 * ss(.3, .6, y)); c = mixc(c, dark, np.clip(ss(.74, .92, y + .08 * (n - .5)) * .75 + ss(.32, .20, y) + ss(.78, .98, z) * .55, 0, 1)); c = mixc(c, pale, ss(.52, .64, z) * ss(.70, .58, y) * .35)
        mud = ss(.46, .30, y + .16 * (n - .5)) * .7 + ss(.62, .74, n) * .45 * ss(.9, .6, y); c = mixc(c, hexc('7a6346') * (.8 + .4 * noise(p, 40, 2))[:, None], np.clip(mud, 0, .85) * (.8 if old else .55))
        if old:
            for q0, q1 in ((A(.19, .80, .30), A(.21, .58, .05)), (A(.17, .74, -.20), A(.17, .56, -.38)), (A(-.20, .82, .05), A(-.21, .60, .24)), (A(.10, .72, .72), A(.09, .60, .86))): c = mixc(c, hexc('b98d80'), ss(.013, .006, seg(p, q0, q1, .001, .001) + .006 * (noise(p, 60, 2) - .5)) * .9)
            c = mixc(c, hexc('7d8f3a') * (.7 + .5 * n)[:, None], ss(.80, .90, y) * ss(.55, .70, noise(p, 11, 2, 5)) * .7)
        return c * (.70 + .55 * st)[:, None], 0, .86 - .25 * np.clip(mud, 0, 1) * 0, 0
    torso = bothsides(lambda p: smin(smin(smin(smin(ell(p - A(0, .650, .20), (.215, .285, .290)), ell(p - A(0, .845, .16), (.115, .165, .300)), .12), ell(p - A(0, .595, -.12), (.200, .205, .310)), .12), ell(p - A(0, .610, -.38), (.175, .200, .205)), .10), smin(ell(p - A(.150, .53, .31), (.075, .165, .115)), ell(p - A(.125, .505, -.36), (.080, .175, .135)), .001), .06))
    headf = bothsides(lambda p: smin(smin(smin(smax(seg(p, A(0, .715, .52), A(0, .535, .965), .165, .060), np.abs(p[:, 0]) - .118 + .13 * ss(.62, .95, p[:, 2]) * .4, .05), ell(p - A(.085, .615, .66), (.060, .085, .105)), .05), ell(p - A(.062, .748, .700), (.034, .026, .050)), .03), seg(p, A(0, .700, .76), A(0, .580, .96), .030, .034), .04))
    snout = Frame(A(0, .520, .965), A(0, .487, 1.045), (0, 1, 0)); disc_ = lambda p: smax(np.hypot(p[:, 0], p[:, 2] * 1.12) - .062, np.abs(p[:, 1] - .035) - .030, .014)
    body = lambda p: smin(torso(p), headf(p), .10); rel = lambda p: hairy(.008, (40, 40, 9))(p) + .012 * (noise(p * A(5, 5, 8), 1, 2, 4) - .5) - (.010 * np.clip(noise(p, 13, 3, 7) - .55, 0, 1) if old else 0)
    P.append(Piece('body', coat, a.skin(['pelvis', 'spine', 'chest', 'neck', 'head', 'thighL', 'thighR', 'armL', 'armR'], .04, dict(pelvis=.16, spine=.18, chest=.21, neck=.17, head=.11, thighL=.05, thighR=.05, armL=.04, armR=.04)), body, (-.26, .34, -.62), (.26, 1.05, 1.02), .0135, 1500, None, rel))
    P.append(Piece('snout', lambda x: (mixc(hexc('6a4a40'), hexc('1c1210'), np.minimum(ss(.017, .010, np.hypot(np.abs(x['l'][:, 0]) - .024, x['l'][:, 2] * .8)) * ss(.05, .06, x['l'][:, 1]), 1)) * (.8 + .4 * noise(x['p'], 90, 2))[:, None], 0, .36, 0), 'head', disc_, (-.07, -.01, -.07), (.07, .075, .07), .0085, 170, snout, lambda p: -.010 * ss(.017, .010, np.hypot(np.abs(p[:, 0]) - .024, p[:, 2] * .8)) * (p[:, 1] > .04)))
    P.append(Piece('jaw', coat, 'jaw', bothsides(lambda p: smin(seg(p, A(0, .575, .66), A(0, .478, .945), .070, .032), ell(p - A(.040, .545, .72), (.036, .042, .10)), .03)), (-.10, .42, .55), (.10, .66, .99), .0095, 260, None, hairy(.005)))
    ivory = lambda x: (mixc(hexc('efe2c2'), hexc('8a6a42'), ss(.10, .0, x['l'][:, 1] - .52 if 'l' in x else x['p'][:, 1]) * .5 + .4 * ss(.55, .8, noise(x['p'] * A(60, 12, 60), 1, 2))), 0, .30, 0)
    for c, g in SIDES:
        k = .62 if old and g < 0 else 1.; P.append(Piece('tusk' + c, ivory, 'jaw', horn([(g * .050, .520, .885), (g * .085, .545, .905), (g * .112, .590 + .012 * k, .905), (g * .116, .575 + .120 * k, .880)], .021, .014 if k < 1 else .004), (min(g * .02, g * .15), .49, .84), (max(g * .02, g * .15), .73, .95), .0056, 150, cull=False))
        P.append(Piece('whet' + c, ivory, 'head', horn([(g * .058, .560, .875), (g * .090, .585, .885), (g * .098, .622, .872)], .013, .005), (min(g * .03, g * .13), .53, .84), (max(g * .03, g * .13), .65, .91), .0055, 70, cull=False))
        def ear(u, v, g=g): w = .050 * np.maximum(np.sin(np.clip(.22 + v * .78, 0, 1) * np.pi), 1e-4) ** .8 + .004; s_ = (u - .5) * 2; return np.stack([g * (.088 + .045 * v + .018 * (1 - s_ * s_)), .820 + .125 * v, .590 - .035 * v + s_ * w * .8], 1)
        P.append(Piece('ear' + c, coat, 'ear' + c, sheet=ear, res=(6, 6), thick=.010, flip=g > 0, cull=False)); P.append(eye('eye' + c, A(g * .093, .722, .742), .0135, (g * .80, .25, .52), 'f0a030', 2.4))
        L = lambda k, c=c: J[k + c]
        leg = lambda p, L=L: smin(smin(smin(seg(p, L('arm') - A(0, .02, 0), L('fore'), .075, .052), seg(p, L('fore'), L('paw'), .050, .031), .04), seg(p, L('paw'), L('toe') + A(0, .03, -.02), .032, .030), .02), hoof(p - L('toe'), .036, .050), .012); hp = lambda x: (lambda o: (mixc(o[0], hexc('1b1613'), ss(.052, .042, x['p'][:, 1])), 0, np.where(x['p'][:, 1] < .05, .42, .86), 0))(coat(x))
        P.append(Piece('front' + c, hp, a.skin(['arm' + c, 'fore' + c, 'paw' + c], .022), leg, np.minimum(L('arm'), L('toe')) - A(.09, .03, .11), np.maximum(L('arm'), L('toe')) + A(.08, .02, .09), .0098, 420, None, hairy(.004, (46, 14, 46))))
        back = lambda p, L=L: smin(smin(smin(smin(seg(p, L('thigh') - A(0, .06, 0), L('shin'), .095, .066), seg(p, L('shin'), L('hock'), .062, .034), .05), seg(p, L('hock'), L('foot'), .034, .030), .02), seg(p, L('hock') + A(0, .02, -.016), L('hock') + A(0, .10, .02), .018, .012), .02), hoof(p - L('heel'), .036, .050), .012)
        P.append(Piece('hind' + c, hp, a.skin(['thigh' + c, 'shin' + c, 'hock' + c, 'foot' + c], .022, {'thigh' + c: .03}), back, np.minimum(L('heel'), L('hock')) - A(.10, .03, .08), np.maximum(L('thigh'), L('shin')) + A(.09, .02, .10), .0105, 460, None, hairy(.004, (46, 14, 46))))
    tl = lambda p: smin(seg(p, J['tail1'] + A(0, 0, .04), J['tail2'], .022, .014), seg(p, J['tail2'], J['tailend'] + A(0, .05, 0), .013, .009), .01); P.append(Piece('tail', coat, a.skin(['pelvis', 'tail1', 'tail2'], .02), tl, (-.04, .46, -.72), (.04, .75, -.50), .0082, 130, None, hairy(.003)))
    ridge = [(0, .800, .70), (0, .885, .56), (0, .955, .40), (0, .990, .22), (0, .985, .04), (0, .925, -.12), (0, .855, -.28), (0, .795, -.44)]; sp = a.skin(['pelvis', 'spine', 'chest', 'neck', 'head'], .05, dict(pelvis=.1, spine=.12, chest=.2, neck=.15, head=.1)); ridge = settle(body, [(0, y + .2, z) for _, y, z in ridge], (0, -1, 0)); P.append(tufts('mane', ridge, rng, 130, [.05, .11, .15, .16, .14, .10, .07, .04], .013, ('231b16', 'b7a288' if old else 'a08660'), sp, (0, 0, -.75), .026)); P.append(tufts('tuft', [J['tail2'] - A(0, .06, .01), J['tailend'] + A(0, .04, 0)], rng, 12, [.05, .07], .012, ('1f1814', '6b5844'), 'tail2', (0, -2.6, -.2), .008))
    if old:
        for i, (o, d, L_) in enumerate((((.10, .90, .10), (.35, .9, -.45), .34), ((-.09, .86, -.14), (-.45, .85, .15), .22), ((.05, .84, -.30), (.1, .9, -.7), .16))): o, d = A(*o), norm(A(*d)); P.append(Piece(f'shaft{i}', lambda x: (hexc('a58a62') * (.7 + .5 * noise(x['p'] * 40, 1, 2))[:, None], 0, .7, 0), a.skin(['pelvis', 'spine', 'chest'], .03), (lambda p, o=o, d=d, L_=L_: np.maximum(seg(p, o - d * .05, o + d * L_, .0095, .0090), (p - o) @ d - L_ + .02 * np.sin(p[:, 0] * 400))), np.minimum(o, o + d * L_) - .03, np.maximum(o, o + d * L_) + .03, .0062, 90, cull=False))
    return a, P


def gaffer(): return boar(True)


def stag(kind='stag'):
    """a red deer with eight points; the Twelve-Pointer carries twelve and something that flowers; the White Hart is nobody's quarry"""
    a = Animal(pelvis=(0, 1.15, -.50), spine=(0, 1.21, -.10), chest=(0, 1.17, .30), neck=(0, 1.28, .50), head=(0, 1.72, .76), jaw=(0, 1.665, .84), nose=(0, 1.60, 1.12), ear=(.075, 1.80, .735), tail1=(0, 1.21, -.67), tail2=(0, 1.12, -.735), tailend=(0, 1.02, -.75),
               arm=(.120, 1.02, .41), fore=(.130, .80, .31), paw=(.115, .445, .36), toe=(.115, .02, .39), thigh=(.115, 1.05, -.48), shin=(.145, .77, -.36), hock=(.120, .50, -.61), foot=(.115, .115, -.55), heel=(.115, .02, -.52)); J = a.J; P = []; rng = np.random.default_rng(5); W = kind == 'white'
    base, mane, pale, dark = (hexc('efe8dc'), hexc('d9cfbf'), hexc('fffaf0'), hexc('8f8578')) if W else (hexc('8f5a3a'), hexc('4f3626'), hexc('d9c39c'), hexc('2f2019')) if kind == 'twelve' else (hexc('a8653a'), hexc('5f3c28'), hexc('e6cfa0'), hexc('3a271d'))
    def coat(x):
        p = x['p']; n = noise(p, 6, 3); y = p[:, 1]; z = p[:, 2]; st = noise(p * A(50, 50, 10), 1, 3, 2); c = np.broadcast_to(base, (len(p), 3)).copy(); c = mixc(c, mane, ss(.36, .50, z + .10 * (n - .5)) * ss(1.76, 1.62, y - .15 * (z - .7)) * ss(.98, 1.10, y) * .9); c = mixc(c, dark, ss(1.27, 1.33, y + .03 * n) * ss(.4, .2, z) * ss(-.66, -.5, z) * .5 + ss(.70, .40, y) * .55 * (1 - W)); c = mixc(c, pale, np.clip(ss(-.585, -.64, z + .03 * (n - .5)) * ss(.92, 1.0, y), 0, 1)); c = mixc(c, pale * .92, ss(.98, .90, y + .05 * (n - .5)) * (np.abs(p[:, 0]) < .11) * (z > -.52) * (z < .42) * .7)
        hd = z > .80; c = mixc(c, dark, ss(.035, .02, np.abs(p[:, 0])) * hd * ss(1.70, 1.76, y) * .35); c = mixc(c, pale, ss(1.05, 1.10, z) * .55 + hd * ss(1.665, 1.63, y) * .6 * (z < 1.1)); return c * (.74 + .46 * st)[:, None], 0, .76, 0
    torso = bothsides(lambda p: smin(smin(smin(ell(p - A(0, 1.060, .28), (.180, .255, .280)), ell(p - A(0, 1.080, -.10), (.155, .185, .350)), .12), ell(p - A(0, 1.095, -.46), (.155, .180, .200)), .10), smin(ell(p - A(.105, .99, .37), (.065, .180, .110)), ell(p - A(.095, .95, -.44), (.072, .220, .150)), .001), .055))
    neck = lambda p: smin(seg(p, A(0, 1.17, .40), A(0, 1.70, .74), .165, .094), seg(p, A(0, 1.10, .50), A(0, 1.55, .74), .090, .060), .07); skull = bothsides(lambda p: smin(smin(smin(ell(p - A(0, 1.750, .815), (.070, .066, .100)), smax(seg(p, A(0, 1.715, .88), A(0, 1.640, 1.085), .054, .036), np.abs(p[:, 0]) - .043, .02), .05), ell(p - A(.042, 1.770, .870), (.022, .018, .034)), .02), ell(p - A(.030, 1.668, .88), (.026, .040, .060)), .03))
    P.append(Piece('body', coat, a.skin(['pelvis', 'spine', 'chest', 'neck', 'head', 'thighL', 'thighR', 'armL', 'armR'], .042, dict(pelvis=.15, spine=.17, chest=.20, neck=.11, head=.07, thighL=.05, thighR=.05, armL=.03, armR=.03)), lambda p: smin(smin(torso(p), neck(p), .10), skull(p), .05), (-.22, .76, -.70), (.22, 1.86, 1.16), .0145, 1500, None, lambda p: hairy(.004, (44, 44, 10))(p) + .012 * ss(.36, .5, p[:, 2]) * ss(1.7, 1.55, p[:, 1]) * (noise(p * A(40, 9, 40), 1, 3, 6) - .5)))
    P.append(Piece('jaw', coat, 'jaw', lambda p: smin(seg(p, A(0, 1.665, .83), A(0, 1.608, 1.065), .036, .022), ell(p - A(0, 1.64, .94), (.026, .022, .09)), .02), (-.05, 1.57, .78), (.05, 1.71, 1.10), .0078, 160, None, hairy(.002))); P.append(Piece('nose', lambda x: (hexc('c9a08c' if W else '221a18') * (.8 + .5 * noise(x['p'], 200, 2))[:, None], 0, .26, 0), 'head', lambda p: ell(p - A(0, 1.652, 1.112), (.028, .021, .020)), (-.04, 1.62, 1.08), (.04, 1.69, 1.14), .0066, 80))
    P.append(tufts('ruff', settle(lambda p: smin(smin(torso(p), neck(p), .10), skull(p), .05), [(0, 1.00, .95), (0, 1.12, .95), (0, 1.24, 1.0), (0, 1.36, 1.0), (0, 1.48, 1.05)], (0, 0, -1)), rng, 110, [.10, .15, .15, .13, .08], .019, ('%02x%02x%02x' % tuple((mane * 200).astype(int)), '%02x%02x%02x' % tuple((np.clip(mane * 1.5, 0, 1) * 255).astype(int))), a.skin(['chest', 'neck', 'head'], .05, dict(chest=.1)), (0, -2.6, .22), .050, .6))
    twelve = kind != 'stag'; hornc = (hexc('e9dcc0'), hexc('fff6e2')) if W else (hexc('6e5238'), hexc('e4d3b0')); bud = lambda p: np.zeros(len(p))
    for c, g in SIDES:
        G = lambda *q, g=g: (g * q[0], q[1], q[2])
        beam = [G(.042, 1.81, .775), G(.075, 1.90, .735), G(.165, 2.05, .640), G(.275, 2.22, .585), G(.345, 2.41, .605), G(.345, 2.56, .665)]; T = [[beam[1], G(.105, 1.915, .86), G(.125, 1.97, .985), G(.115, 2.08, 1.055)], [beam[3], G(.330, 2.25, .705), G(.350, 2.34, .815)]]
        if twelve: T += [[G(.115, 1.965, .695), G(.175, 1.99, .80), G(.205, 2.07, .895)], [beam[4], G(.420, 2.51, .575), G(.450, 2.63, .570)], [beam[5], G(.300, 2.66, .735), G(.265, 2.75, .765)], [beam[5], G(.375, 2.67, .640), G(.385, 2.78, .625)]]
        else: T += [[beam[5], G(.310, 2.65, .73), G(.275, 2.72, .755)], [beam[5], G(.385, 2.65, .635), G(.405, 2.73, .620)]]
        fs = [horn(beam, .031, .019)] + [horn(t, .020, .005) for t in T]; rack = lambda p, fs=fs: (lambda d: d)(__import__('functools').reduce(lambda x, y: smin(x, y, .014), [f(p) for f in fs])); burr = lambda p, b=A(*beam[0]): ell(p - b - A(0, .020, -.006), (.043, .016, .043))
        P.append(Piece('antler' + c, lambda x: (mixc(hornc[0], hornc[1], np.clip(ss(1.95, 2.75, x['p'][:, 1]) * .7 + .8 * ss(.9, 1.08, x['p'][:, 2]) + .3 * x['edge'], 0, 1)) * (.68 + .55 * noise(x['p'] * A(50, 12, 50), 1, 3))[:, None], 0, .52, .35 * W), 'head', lambda p, rack=rack, burr=burr: smin(rack(p), burr(p), .010), (min(g * .0, g * .50), 1.77, .50), (max(g * .0, g * .50), 2.82, 1.10), .0118, 980, None, lambda p: .0035 * (noise(p * A(70, 14, 70), 1, 3, 8) - .5) * 2, density=1.1, cull=False)); P[-1].group = 'antlers'
        def ear(u, v, g=g): w = .044 * np.maximum(np.sin(np.clip(.16 + v * .84, 0, 1) * np.pi), 1e-4) ** .7 + .004; s_ = (u - .5) * 2; return np.stack([g * (.058 + .165 * v), 1.800 + .045 * v + s_ * w * .75, .745 - .035 * v - .020 * (1 - s_ * s_) + s_ * w * .35], 1)
        P.append(Piece('ear' + c, coat, 'ear' + c, sheet=ear, res=(6, 7), thick=.008, flip=g < 0, cull=False)); P.append(eye('eye' + c, A(g * .0565, 1.765, .895), .0165, (g * .86, .18, .42), '3a2a20' if W else 'f0a030', 0 if W else 2.4))
        L = lambda k, c=c: J[k + c]; hp = lambda x: (lambda o: (mixc(o[0], hexc('1b1613'), ss(.058, .048, x['p'][:, 1])), 0, np.where(x['p'][:, 1] < .055, .40, .76), 0))(coat(x))
        leg = lambda p, L=L: smin(smin(smin(smin(seg(p, L('arm'), L('fore'), .075, .052), seg(p, L('fore'), L('paw'), .050, .031), .04), ell(p - L('paw'), (.031, .040, .035)), .015), seg(p, L('paw'), L('toe') + A(0, .10, -.018), .024, .023), .015), smin(seg(p, L('toe') + A(0, .10, -.018), L('toe') + A(0, .03, -.005), .026, .024), hoof(p - L('toe'), .032, .056), .012), .015)
        P.append(Piece('front' + c, hp, a.skin(['arm' + c, 'fore' + c, 'paw' + c], .022), leg, np.minimum(L('arm'), L('toe')) - A(.09, .03, .16), np.maximum(L('arm'), L('toe')) + A(.08, .02, .09), .0108, 430, None, hairy(.003, (46, 14, 46))))
        back = lambda p, L=L: smin(smin(smin(smin(seg(p, L('thigh') - A(0, .08, 0), L('shin'), .098, .064), seg(p, L('shin'), L('hock'), .060, .032), .05), seg(p, L('hock') + A(0, .02, -.012), L('foot'), .031, .023), .02), seg(p, L('hock') + A(0, .04, -.02), L('hock') + A(0, .17, .05), .017, .012), .02), smin(seg(p, L('foot'), L('heel') + A(0, .03, 0), .026, .024), hoof(p - L('heel'), .032, .056), .012), .015)
        P.append(Piece('hind' + c, hp, a.skin(['thigh' + c, 'shin' + c, 'hock' + c, 'foot' + c], .022, {'thigh' + c: .03}), back, np.minimum(L('heel'), L('hock')) - A(.10, .03, .08), np.maximum(L('thigh'), L('shin')) + A(.09, .02, .10), .0118, 480, None, hairy(.003, (46, 14, 46))))
    P.append(Piece('tail', coat, a.skin(['pelvis', 'tail1', 'tail2'], .02), lambda p: smin(seg(p, J['tail1'] + A(0, 0, .03), J['tail2'], .034, .026), seg(p, J['tail2'], J['tailend'] + A(0, .03, 0), .026, .012), .01), (-.05, 1.00, -.79), (.05, 1.26, -.60), .0098, 120, None, hairy(.004)))
    if kind == 'twelve':                                                # crownwort in the antlers
        V, F, N, Q = [], [], [], []
        for i in range(17):
            g = (-1, 1)[i % 2]; t = rng.uniform(.05, .95) * 4; b = np.array([(.042, 1.81, .775), (.075, 1.90, .735), (.165, 2.05, .640), (.275, 2.22, .585), (.345, 2.41, .605), (.345, 2.56, .665)]); o = np.array([np.interp(t, range(6), b[:, j]) for j in range(3)]) * A(g, 1, 1); n = norm(A(rng.normal(), .7 + rng.random(), rng.normal())); o = o + n * .030; x = norm(np.cross(n, A(.3, .2, 1))); y = np.cross(n, x); R = rng.uniform(.048, .070)
            for ring, (cnt, sc, up) in enumerate(((6, 1., .25), (5, .68, .75))):
                for k in range(cnt):
                    h = (k + ring * .5) * 6.2832 / cnt; d = np.cos(h) * x + np.sin(h) * y; s_ = np.cross(n, d); m = len(V); V += [o + n * .004, o + d * R * sc * .6 + s_ * R * .30 * sc + n * R * up * .4, o + d * R * sc * .6 - s_ * R * .30 * sc + n * R * up * .4, o + d * R * sc + n * R * up * .6]; N += [norm(n + d * .3)] * 4; Q += [[0, 0, 0], [.6, .3, 0], [.6, .7, 0], [1, .5, 0]]; F += [[m, m + 1, m + 2], [m + 1, m + 3, m + 2]]
        P.append(Piece('wort', lambda x: (mixc(hexc('d9640a'), hexc('ffc038'), x['uv'][:, 0]), 0, .6, .7 + .8 * x['uv'][:, 0]), 'head', raw=(np.array(V), np.array(F), np.array(N), np.array(Q)), cull=False, ao=.3)); P[-1].group = 'antlers'
    return a, P


def twelve(): return stag('twelve')
def white(): return stag('white')


if __name__ == '__main__':
    what = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else '../../assets/people'; size = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
    a, P = globals()[what](); forge(what, P, a.B, OUT, size, dict(height=round(float(a.J['neck'][1]), 3), ends={k: [round(float(x), 4) for x in a.J[j]] for k, j in dict(toe='toeL', heel='heelL', nose='nose', tail='tailend').items()}))
