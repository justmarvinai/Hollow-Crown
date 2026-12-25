"""The Reeve of Kingsacre and everything he drags along: himself, the straw he has bound around himself, the piece of the crown in his chest, the maul and the sheaves that end up on it.

python reeve.py body|straw|shard|maul|sheaf [out] [size]
"""
import sys
from people import *
from people import scatter, nearest_skin, shirt_sdf
from folk import ringpts

H, K, LG = 1.5, 1.48, 1.13


def frame_body():
    b = Body(H, K, hunch=2.6)
    # the cloth comes first, so that everything he can wear knows the same joints
    b.sheets = [skirt('skirt', b, None, LG, .290, .52, .03, 10, .034, lambda q, p: .012 * (noise(np.stack([q[:, 0] * 26, q[:, 1] * 3, 0 * q[:, 0]], 1), 1, 3) - .5) - .010 * (np.abs((q[:, 0] + .5) % 1 - .5) * 6.283 * .4 < .05), res=(97, 22), thick=.012, squash=.84, density=1.15), cloak('cloak', b, None, 1.62, .33, .62, 1.462, -.262, 5, .06, lambda q, p: .010 * (noise(np.stack([q[:, 0] * 30, q[:, 1] * 5, 0 * q[:, 0]], 1), 1, 3) - .5), res=(61, 30), thick=.010, jag=.07, seed=3., density=1.05)]
    return b


# the trunk everything lies on
def trunk(b): h, C = H, b.J['chest']; return lambda p: smin(smin(smin(ell(p - C - A(0, .07, .012), (.345, .290, .225)), ell(p - A(0, 1.13 * h, .05), (.275, .235, .228)), .16), ell(p - A(0, 1.485 * h, -.045), (.300, .100, .135)), .13), ell(p - A(0, 1.0 * h, .02), (.282, .16, .222)), .1)


# ---------- things made of barley ----------
def ears(rng, pos, dirs, L=(.13, .19), R=.017, awn=.09, bend=.35, awns=7, fine=True):
    """ripe ears: a fat spindle of grain and long bristles. q = (0..1 along, tone, kind): kind 0 grain, 1 bristle"""
    V, F, N, Q, o = [], [], [], [], 0; S = 6 if fine else 4
    for p, d in zip(np.asarray(pos, float), norm(np.asarray(dirs, float))):
        l = rng.uniform(*L); r = R * rng.uniform(.85, 1.15); s = norm(np.cross(d, rng.normal(0, 1, 3))); w = np.cross(d, s); tone = rng.random(); down = norm(A(d[0], -.6, d[2])); T = np.array([0, .10, .32, .62, .86, 1.] if fine else [0, .22, .68, 1.]); rad = np.array([.25, .8, 1., .92, .6, .08] if fine else [.3, 1.05, .95, .08]); c = np.stack([p + d * l * t + down * bend * l * t * t for t in T]); 
        for j, (t, k) in enumerate(zip(T, rad)):
            for i in range(S): a = i / S * 6.283 + j * .52; u = np.cos(a) * s + np.sin(a) * w; V.append(c[j] + u * r * k); N.append(u); Q.append((t, tone, 0))
        for j in range(len(T) - 1):
            for i in range(S): a, e = o + j * S + i, o + j * S + (i + 1) % S; F += [[a, e, e + S], [a, e + S, a + S]]
        o += S * len(T)
        for i in range(awns): t = rng.uniform(.25, .95); q = p + d * l * t + down * bend * l * t * t; a = rng.uniform(0, 6.283); u = np.cos(a) * s + np.sin(a) * w; g = norm(d * 1.0 + u * .42 + down * .25); x = norm(np.cross(g, rng.normal(0, 1, 3))) * .0016; V += [q - x, q + x, q + g * awn * rng.uniform(.7, 1.2)]; n = norm(np.cross(x, g)); N += [n] * 3; Q += [(0, tone, 1), (0, tone, 1), (1, tone, 1)]; F += [[o, o + 1, o + 2], [o, o + 2, o + 1]]; o += 3
    return np.array(V), np.array(F), np.array(N), np.array(Q, float)


def ear_paint(x):
    t, k, b = x['uv'].T; g = np.abs(np.sin(t * 26)); c = mixc(mixc(hexc('b57f30'), hexc('f6d377'), np.clip(g * .8 + k * .35, 0, 1)), hexc('fdeeb8'), np.clip(b, 0, 1) * (.45 + .5 * t)); return c, 0, .7, 0


def stalks(p, n=22): a = np.arctan2(p[:, 0], p[:, 2]) * n + .9 * np.sin(p[:, 1] * 7 + 3 * p[:, 0]); i = np.floor(a / np.pi); return np.abs(np.sin(a)), (np.sin(i * 12.9898 + n) * 43758.5453) % 1


def straw(lo='a57a36', hi='f0d082', n=22):
    """single stalks side by side, each in a tone of its own"""
    def f(x): h, t = stalks(x['l'], n); return mixc(mixc(hexc(lo), hexc(hi), np.clip(t * .62 + h * .42 + .25 * (noise(x['p'], 24, 2) - .5), 0, 1)), hexc('5d431c'), np.clip(ss(.34, .0, h) * .55 + ss(.15, .8, x['cav']) * .45, 0, 1)), 0, .78, 0
    return f
rope = cloth('b48f4e', dirt=.1); twist = lambda k=60, y=300, a=.003: (lambda p: a * np.sin(np.arctan2(p[:, 0], p[:, 2]) * k + p[:, 1] * y))


def bundle(name, rng, f, skin, L, r, n=26, flare=1.5, tie=(.45,), tris=700, vox=.0085, density=.9, hang=.3):
    """a sheaf lying along the y axis of its frame: cut ends at 0, ears at the top"""
    P = []; w = lambda y: r * (1 + (flare - 1) * np.maximum(y / L - tie[0], 0) / (1 - tie[0]) + .22 * np.maximum(tie[0] - y / L, 0) / tie[0]) - r * .16 * sum(np.exp(-((y / L - t) / .05) ** 2) for t in tie)
    fn = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - w(p[:, 1]) - .035 * r * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13 + p[:, 1] * 3), np.maximum(-p[:, 1], p[:, 1] - L * .93)) * .85; R = r * flare + .03
    P.append(Piece(name, straw(), skin, fn, (-R, -.03, -R), (R, L + .03, R), vox, tris, f, lambda p: r * .045 * stalks(p)[0], density=density))
    P.append(Piece(name + 'tie', rope, skin, lambda p: np.minimum.reduce([np.hypot(np.hypot(p[:, 0], p[:, 2]) - w(p[:, 1]) - .004, p[:, 1] - t * L) - r * .10 for t in tie] + [np.hypot(np.hypot(p[:, 0], p[:, 2]) - w(p[:, 1]) - .004, p[:, 1] - t * L - r * .2) - r * .09 for t in tie]), (-R, 0, -R), (R, L, R), max(vox * .75, .005), 260 * len(tie), f, twist(), density=density))
    an = rng.uniform(0, 6.283, n); q = np.sqrt(rng.uniform(.02, 1, n)); e = np.column_stack([np.sin(an) * w(np.full(n, L * .9)) * q, L * (rng.uniform(.84, .95, n) - .10 * (q > .9)), np.cos(an) * w(np.full(n, L * .9)) * q]); d = np.column_stack([np.sin(an) * q * .75, 0 * an + 1, np.cos(an) * q * .75]); P.append(Piece(name + 'ears', ear_paint, skin, raw=ears(rng, f.back(e), d @ f.R, (r * 1.15, r * 1.7), r * .17, r * .8, hang, 4, False), density=density, cull=False, ao=.4, lit=True))
    an = rng.uniform(0, 6.283, n); e = np.column_stack([np.sin(an) * r * 1.1, 0 * an + .02, np.cos(an) * r * 1.1]); P.append(Piece(name + 'cut', straw_paint('a87f36', 'f6dc94'), skin, raw=tatters(rng, f.back(e), np.column_stack([np.sin(an) * .3, 0 * an - 1, np.cos(an) * .3]) @ f.R, (r * .3, r * .8), (r * .035, r * .06), .4, 1, .2), density=.6, cull=False, ao=.4)); return P


# ---------- gold thread: an ear of barley between two lines, along the edge of the cloth ----------
def border(u, v, w, step):
    """u along the edge in metres, v across it 0..1, w = its width in metres. Returns how much gold is here"""
    y = (v - .5) * w; line = np.maximum(ss(.05, .03, np.abs(v - .06)), ss(.05, .03, np.abs(v - .94))); x = (u / step) % 1; s = (x - .5) * step; grain = 0 * u
    for i in range(6): o = -.30 + i * .10; g = np.hypot((s - o * step) / (.075 * step), (np.abs(y) - .10 * w - .012 * w * i) / (.11 * w)); grain = np.maximum(grain, ss(1.1, .7, g))
    stem = ss(.05, .02, np.abs(y) / w) * (s < .32 * step) * (s > -.48 * step); return np.clip(np.maximum(np.maximum(line, grain * (v > .1) * (v < .9)), stem), 0, 1)


BLUE = '35509a'


def body():
    rng = np.random.default_rng(71); b = frame_body(); J = b.J; P = []; add = lambda *x: P.extend(x); C = J['chest']; h = H
    skin = skin_paint('a9805f'); lin = cloth('cbbd98', dirt=.45, fade=.2); lt = leather('54361f', .6); iron = steel('6c7178', .5, wear=1.3, grime='3e2417'); hose = cloth('3b3530', dirt=.6); gild = lambda x: (lambda n: (mixc(hexc('7a4f16'), hexc('ffd878'), np.clip(.55 + .5 * n - ss(.1, .8, x['cav']), 0, 1)), .85, .34, 0))(noise(x['p'], 20, 2)); wood = lambda x: (mixc(hexc('5a3d24'), hexc('b08a56'), noise(x['p'] * A(1, .2, 1), 40, 3)) * (1 - .35 * ss(.15, .7, x['cav']))[:, None], 0, .62, 0)
    fold = lambda f, a=.010: (lambda p: a * (noise(p * A(1, .4, 1), f, 3, 3) - .5) * 2)
    dust = lambda x: ss(.45, .78, noise(x['p'], 3.2, 3, 7))
    def blue(gold=None):
        c0 = cloth(BLUE, dirt=0, fade=.0)
        def f(x):
            c = c0(x)[0]; p = x['p']; c = mixc(c, hexc('8f9bb5') * (.8 + .4 * noise(p, 9, 2))[:, None], .16 + dust(x) * .55); lo = ss(1.35, .35, p[:, 1] + .22 * (noise(p, 5, 2) - .5)); c = mixc(c, hexc('a08c62'), lo * .62); g = gold(x) if gold is not None else 0 * p[:, 0]
            n = noise(p, 60, 2); c = mixc(c, mixc(hexc('8a5f1f'), hexc('f7d27a'), np.clip(.5 + .7 * n - .5 * ss(.1, .8, x['cav']), 0, 1)) * (1 - .25 * lo)[:, None], g); return c, .45 * g, .9 - .42 * g, 0
        return f
    # gown: closed over the chest, slit to the belt, the shirt shows underneath
    tr = trunk(b)
    slit = lambda p: np.abs(p[:, 0]) - .030 - .085 * ss(1.02 * h, 1.47 * h, p[:, 1])
    gw = lambda p: smax(shell(tr(p) - .022, .013), np.maximum(np.where(p[:, 2] > 0, -slit(p), -99), np.maximum(.92 * h - p[:, 1], p[:, 1] - 1.545 * h)), .012)
    def edge(x): p = x['p']; s = slit(p); v = 1 - s / .075; return border(p[:, 1], v, .075, .15) * (s > .0) * (s < .075) * (p[:, 2] > 0)
    coat = Piece('gown', blue(edge), b.trunk_skin(.14), gw, (-.44, 1.33, -.33), (.44, 2.36, .38), .0110, 3600, None, lambda p: fold(9, .012)(p) + .005 * ss(.02, .0, np.abs(slit(p) - .006)) * (p[:, 2] > 0), density=1.1); add(coat)
    add(Piece('shirt', lin, b.trunk_skin(.14), lambda p: smax(tr(p) - .004, np.maximum(np.abs(p[:, 0]) - .15, -p[:, 2] + .02), .02), (-.18, 1.36, 0), (.18, 2.30, .34), .0110, 900, None, lambda p: fold(16, .010)(p) + .004 * np.sin(p[:, 0] * 130)))
    def hemgold(x): u, v = x['uv'][:, 0], x['uv'][:, 1]; f = np.abs((u + .5) % 1 - .5); R = .32 + .16 * v; w = .115; a = border(u * 6.283 * .47, (v - (1 - (w + .02) / LG)) / (w / LG), w, .1746) * (v > 1 - (w + .02) / LG) * (v < 1 - .02 / LG); s = f * 6.283 * R; d = .075; e = border(v * LG, (s - .055) / d, d, .15) * (s > .055) * (s < .055 + d); return np.maximum(a, e)
    bl = blue(hemgold); ln = lin
    def gownpaint(x): u, v = x['uv'][:, 0], x['uv'][:, 1]; s = np.abs((u + .5) % 1 - .5) * 6.283 * (.32 + .16 * v); k = (s < .052).astype(float); a, c = bl(x), ln(x); return mixc(a[0], c[0] * .82, k), a[1] * (1 - k), a[2], 0
    b.sheets[0].paint = gownpaint; add(b.sheets[0])
    p, d = ringpts(rng, 70, .500, J['pelvis'][1] - LG + .02, lift=-1., ex=1.02); cs = [n for n, *_ in b.extra if n.startswith('skirt')]; at = np.array([t for n, _, t in b.extra if n.startswith('skirt')]); near = lambda q: (lambda i: (cs, np.eye(len(cs))[i]))(np.argmin(np.linalg.norm(q[:, None] - at[None], axis=2), 1))
    add(Piece('hem', lambda x: (np.stack([hexc('4c5f97'), hexc('a08c62'), hexc('c79a43')])[np.minimum((x['uv'][:, 1] * 3).astype(int), 2)] * (.6 + .5 * x['uv'][:, 0])[:, None], 0, .92, 0), near, raw=tatters(rng, p, d, (.05, .12), (.010, .019), 1.1, 3, .25), density=.7, cull=False, ao=0))
    # the cloak of office, long, and grey with chaff at the bottom
    def cg(x): u, v = x['uv'][:, 0], x['uv'][:, 1]; L = 1.62; w = .12; a = border((u - .5) * .95, (v - (1 - w / L - .012)) / (w / L), w, .19) * (v > 1 - w / L - .012) * (v < .988); q = np.minimum(u, 1 - u) * .95; s = border(v * L, (q - .012) / .075, .075, .15) * (q > .012) * (q < .087); return np.maximum(a, s)
    b.sheets[1].paint = blue(cg); add(b.sheets[1])
    # belt, buckle, tallies on one side, the book on the other
    bel = lambda p: (np.hypot(p[:, 0] / .312, (p[:, 2] - .026) / .252) - 1) * .28; by = 1.005 * h
    add(Piece('belt', lt, 'pelvis', lambda p: smax(shell(bel(p), .012), np.abs(p[:, 1] - by) - .046, .006), (-.36, by - .07, -.28), (.36, by + .07, .33), .0095, 900)); add(Piece('buckle', gild, 'pelvis', lambda p: np.minimum(np.maximum(shell(rbox(p - A(0, by, .286), (.070, .060, .012), .012), .012), np.abs(p[:, 2] - .286) - .015), seg(p, A(-.055, by, .292), A(.055, by, .292), .009)), (-.10, by - .09, .23), (.10, by + .09, .34), .0060, 420, density=1.2))
    tl = [RZ(a) for a in (-.22, -.05, .10, .26)]; tq = lambda p, i: (p - A(.275 + .030 * (i - 1.5), by - .05, .135 + .012 * (i % 2))) @ tl[i]
    def tally(p): return np.minimum.reduce([smax(rbox(tq(p, i) + A(0, .15 + .02 * (i % 2), 0), (.012, .14 + .02 * (i % 2), .007), .003), -(np.hypot(np.abs(tq(p, i)[:, 0]) - .013, ((tq(p, i)[:, 1] + .02) / .028 % 1 - .5) * .028) - .005), .002) for i in range(4)])
    add(Piece('tallies', wood, 'thighL', tally, (.14, by - .42, .06), (.42, by + .02, .22), .0052, 1100, density=1.2)); add(Piece('tring', iron, 'pelvis', lambda p: np.hypot(np.hypot(p[:, 0] - .275, p[:, 1] - by + .05) - .050, p[:, 2] - .145) - .007, (.20, by - .13, .11), (.35, by + .03, .18), .0055, 300))
    bk = Frame(A(-.300, by - .24, .10), A(-.310, by - .02, .10), norm(A(-.5, 0, 1))); page = lambda x: (mixc(hexc('c9b78c'), hexc('f1e6c4'), noise(x['l'] * A(1, 1, 30), 30, 2)), 0, .85, 0)
    add(Piece('book', leather('4a2230', .5), 'thighR', lambda p: np.minimum.reduce([rbox(p - A(0, 0, s * .040), (.090, .118, .008), .005) for s in (-1, 1)] + [np.maximum(np.abs(np.hypot((p[:, 0] + .088) * 1., p[:, 2]) - .042) - .006, np.maximum(p[:, 0] + .086, np.abs(p[:, 1]) - .117))]), (-.15, -.14, -.06), (.11, .14, .06), .0060, 800, bk, density=1.2)); add(Piece('pages', page, 'thighR', lambda p: rbox(p, (.083, .110, .033), .003), (-.1, -.13, -.05), (.1, .13, .05), .0070, 240, bk)); add(Piece('clasp', gild, 'thighR', lambda p: np.minimum.reduce([rbox(p - A(.088, y, 0), (.008, .012, .050), .004) for y in (-.06, .06)] + [rbox(p - A(sx * .080, sy * .106, sz * .046), (.016, .018, .006), .003) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]), (-.13, -.15, -.07), (.13, .15, .07), .0055, 500, bk)); add(Piece('bchain', iron, 'pelvis', lambda p: np.minimum(seg(p, A(-.30, by - .02, .13), A(-.305, by - .13, .11), .008), seg(p, A(-.31, by - .01, .07), A(-.305, by - .13, .09), .008)), (-.36, by - .16, .03), (-.25, by + .03, .18), .0055, 260))
    # the chain of office lies on the shoulders and hangs down to the breastbone
    def chainpos(n):
        t = np.linspace(-1, 1, n); x = np.sin(t * np.pi * .5) * .212; y = 1.515 * h - .335 * (1 - np.abs(t)) ** .8; q = np.column_stack([x, y, 0 * t + .5]);
        for _ in range(60): q[:, 2] -= tr(q) - .046
        return q
    cp = chainpos(23); links_ = []; 
    for i in range(22): m = (cp[i] + cp[i + 1]) / 2; f = Frame(m, cp[i + 1], norm(A(m[0] * 1.2, .15, 1))); links_.append((f, i))
    def links(p):
        D = np.full(len(p), 9.)
        for f, i in links_: q = f.to(p); e = np.hypot(np.hypot(q[:, 0], np.maximum(np.abs(q[:, 1]) - .012, 0)) - .0155, q[:, 2]) - .0062 if i % 2 else rbox(q, (.0205, .0205, .006), .006); D = np.minimum(D, e)
        return D
    add(Piece('chain', gild, b.trunk_skin(.14), links, (-.26, 1.72, -.05), (.26, 2.32, .36), .0056, 2600, density=1.2)); md = cp[11] + A(0, -.075, .012)
    mf = Frame(md, md + A(0, 1, -.18), (0, 0, 1)); rr = lambda q: np.hypot(q[:, 0], q[:, 1])
    def medal(q): r = rr(q); a = np.arctan2(q[:, 0], q[:, 1]); d = np.maximum(r - .072 - .005 * np.cos(a * 12), np.abs(q[:, 2]) - .009); d = np.minimum(d, np.hypot(r - .064, q[:, 2] - .008) - .007); e = np.minimum.reduce([np.linalg.norm((q - A(s * (.010 + .001 * i), -.026 + i * .015, .012)) / A(.0085, .0115, .009), axis=1) - 1 for i in range(5) for s in (-1, 1)]) * .008; return np.minimum(np.minimum(d, e), seg(q, A(0, -.050, .010), A(0, .046, .010), .0036))
    add(Piece('medal', gild, 'chest', medal, (-.09, -.09, -.02), (.09, .10, .04), .0044, 1000, mf, density=1.5))
    # head: long face, deep eyes, a beard plaited like a sheaf
    hk = 1.52; hd, O = head(b, skin_paint('a17a5c', J['head'] + HEAD_UP, glow=1.5, k=hk, beard=.2), hk, 1.35, 1.05, gaunt=1.2, brow=1.55, mouth=.003, tris=3600); hd.density = 1.7; add(hd)
    hairp = lambda x: (mixc(mixc(hexc('8a7a5a'), hexc('f0e4c0'), np.clip(noise(x['p'] * A(1, .12, 1), 80, 2) * 1.35 - .15, 0, 1)), hexc('5a4a34'), ss(.15, .8, x['cav']) * .75), 0, .75, 0)
    hs = lambda p: (['head', 'neck', 'chest'], (lambda t: np.stack([1 - ss(.10, .42, t), ss(.10, .42, t) * (1 - ss(.42, .74, t)), ss(.42, .74, t)], 1))(O[1] - .10 - p[:, 1]))
    def beard(p):
        q = p - O; x = np.abs(q[:, 0]); s = np.column_stack([x, q[:, 1], q[:, 2]]); t = np.clip((-.11 - q[:, 1]) / .50, 0, 1); bz = .105 + .050 * np.sin(t * 2.2)
        d = smin(ell(s - A(.050, -.115, .055), (.060, .075, .070)), ell(s - A(0, -.175, .095), (.080, .085, .055)), .05); d = smax(d, -ell(s - A(0, -.050, .115), (.065, .050, .07)), .02); w = .050 * (1 - .40 * t) * (1 + .16 * np.abs(np.sin(t * 13)))
        for g in (-1, 1): k = t * 13 + (g > 0) * np.pi; c = np.hypot(q[:, 0] - g * .020 * np.cos(k) * (1 - .35 * t), (q[:, 2] - bz) * 1.05 - .010 * np.sin(k)) - w * .62; d = smin(d, np.maximum(c, np.maximum(q[:, 1] + .17, -.62 - q[:, 1])) * .8, .018)
        m = np.minimum.reduce([seg(s, A(.006, -.054, .142), A(.052, -.078, .118), .017, .013), seg(s, A(.052, -.078, .118), A(.074, -.150, .092), .013, .006)]); return smin(d, m, .010)
    add(Piece('beard', hairp, hs, beard, O + A(-.17, -.66, -.06), O + A(.17, .0, .24), .0072, 3000, None, lambda p: .006 * (noise(p * A(1, .10, 1), 70, 2) - .5) * 2, density=1.35)); yb = O + A(0, -.585, .122); add(Piece('btie', rope, 'chest', lambda p: np.minimum.reduce([torus(p - A(0, .012 * i, 0), .026, .0085) for i in range(-1, 2)]), (-.05, -.04, -.05), (.05, .04, .05), .0048, 380, Frame(yb, yb + A(0, 1, 0), (0, 0, 1)), twist(20))); an = rng.uniform(0, 6.283, 11); add(Piece('btuft', ear_paint, 'chest', raw=ears(rng, yb + np.column_stack([np.sin(an) * .014, 0 * an - .02, np.cos(an) * .014]), np.column_stack([np.sin(an) * .4, 0 * an - 1, np.cos(an) * .4]), (.06, .09), .011, .06, 0, 5), cull=False, density=1.2, ao=.4, lit=True))
    hair = lambda p: (lambda q: smax(smax(smin(ell(q - A(0, .030, -.036), (.134, .160, .155)), ell(q - A(0, -.17, -.105), (.150, .20, .075)), .08), -(q[:, 2] - .035 + .35 * np.maximum(-q[:, 1] - .02, 0)) * -1., .03), -ell(q - A(0, -.06, .11), (.105, .17, .12)), .02))(p - O)
    add(Piece('hair', hairp, hs, hair, O + A(-.19, -.42, -.24), O + A(.19, .22, .12), .0085, 1700, None, lambda p: .010 * (noise(p * A(1, .10, 1), 46, 2) - .5) * 2)); brw = lambda p: (lambda q: np.minimum(seg(np.column_stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]]), A(.014, .034, .128), A(.076, .052, .092), .0155, .008), 9))(p - O); add(Piece('brows', hairp, 'head', brw, O + A(-.11, .0, .06), O + A(.11, .08, .16), .0045, 420, None, lambda p: .004 * (noise(p, 60, 2) - .5) * 2, density=1.3))
    # harvest crown: three strands plaited into a ring, two rows of ears standing out of it
    hc = O + A(0, .115, -.012); cr = Frame(hc, hc + A(.05, 1, .16)); R0 = .158
    def plait(p): a = np.arctan2(p[:, 0], p[:, 2] * .94); r = np.hypot(p[:, 0], p[:, 2] * .94) - R0; return np.minimum.reduce([np.hypot(r - .017 * np.cos(a * 11 + i * 2.094), p[:, 1] - .022 * np.sin(a * 11 * 2 + i * 4.189) * .9) - .0195 for i in range(3)]) * .72
    add(Piece('plait', straw('a57a36', 'f5d684', 9), 'head', plait, (-.22, -.06, -.24), (.22, .06, .24), .0062, 2800, cr, lambda p: .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 150 + p[:, 1] * 420), density=1.25))
    for row, (n, up, out, L0, y) in enumerate(((22, 1.0, .30, .20, .012), (20, .50, .85, .13, .0))): an = np.linspace(0, 6.283, n, endpoint=False) + rng.uniform(-.07, .07, n) + row * .14; e = np.column_stack([np.sin(an) * R0, 0 * an + y, np.cos(an) * R0 / .94]); d = np.column_stack([np.sin(an) * out, up + 0 * an, np.cos(an) * out]); q = ears(rng, cr.back(e), d @ cr.R, (L0, L0 * 1.35), .0195, .14, .16, 9); add(Piece(f'crown{row}', ear_paint, 'head', raw=q, cull=False, density=1.25, ao=.25, lit=True))
    an = np.array([-.55, .35, 1.4, 2.6, -2.0]); e = np.column_stack([np.sin(an) * (R0 + .03), 0 * an + .004, np.cos(an) * (R0 + .03)]); add(Piece('wort', crownwort_paint, 'head', raw=crownwort(rng, cr.back(np.repeat(e, 3, 0) + rng.normal(0, .016, (15, 3))), np.repeat(np.column_stack([np.sin(an), 0 * an + .5, np.cos(an)]), 3, 0) @ cr.R, (.030, .048)), density=1.4, cull=False, ao=.3))
    for c, g in SIDE.items():
        sk = b.limb_skin(['arm' + c, 'fore' + c], .09); add(limb('sleeve' + c, b, 'arm' + c, 'fore' + c, .112, .110, blue(), sk, (.45, .120, 0), None, 1100, vox=.009)); P[-1].relief = lambda p: .012 * (noise(p * A(1, .6, 1), 14, 3, 1) - .5) * 2
        # wide at the elbow, the gold edge turned back
        a, e, w = J['arm' + c], J['fore' + c], J['hand' + c]; fe = Frame(e, w, (0, 0, 1)); L = fe.L; bell = lambda p: .108 + .045 * np.clip(p[:, 1] / (L * .52), 0, 1); add(Piece('bell' + c, blue(lambda x: border(np.arctan2(x['l'][:, 0], x['l'][:, 2]) * .15, (x['l'][:, 1] - L * .30) / (L * .20), L * .20, .157) * (x['l'][:, 1] > L * .30) * (x['l'][:, 1] < L * .50)), sk, lambda p: np.minimum(smax(shell(np.hypot(p[:, 0], p[:, 2]) - bell(p), .010), np.maximum(-.06 - p[:, 1], p[:, 1] - L * .50), .008), roll(np.hypot(p[:, 0], p[:, 2]) - bell(p), p[:, 1] - L * .50, .014)) * .9, (-.19, -.08, -.19), (.19, L * .56, .19), .0095, 1200, fe, lambda p: .010 * (noise(p * A(1, .5, 1), 13, 3) - .5) * 2))
        add(limb('fore' + c, b, 'fore' + c, 'hand' + c, .072, .052, skin, sk, (.28, .080, 0), None, 700)); wr = cloth('c9b78c', dirt=.5); add(limb('wrap' + c, b, 'fore' + c, 'hand' + c, .077, .059, wr, sk, (.30, .083, 0), None, 900, extra=lambda p, d, L_: np.maximum(d, L_ * .55 - p[:, 1]))); P[-1].relief = lambda p: .006 * (((p[:, 1] * 22 + np.arctan2(p[:, 0], p[:, 2]) / 6.283) % 1) ** 3); add(*fist('hand' + c, b, c, skin, None, False, 1500, 1.75))
        sk = b.limb_skin(['thigh' + c, 'shin' + c], .1); add(limb('hose' + c, b, 'thigh' + c, 'shin' + c, .135, .092, hose, sk, (.3, .138, .004), None, 500, vox=.010)); add(limb('shin' + c, b, 'shin' + c, 'foot' + c, .088, .070, wr, sk, (.3, .098, -.012), None, 800, vox=.009)); P[-1].relief = lambda p: .008 * (((p[:, 1] * 15 + np.arctan2(p[:, 0], p[:, 2]) / 6.283) % 1) ** 3); add(boot('boot' + c, b, c, lt, 1.62))
    return b, P


RZ = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1.]])


def straw_():
    """what he wears until you break it off him: bundles roped round the chest, more on the shoulders and the hips"""
    rng = np.random.default_rng(72); b = frame_body(); J = b.J; P = []; C = J['chest']; h = H; sk = b.trunk_skin(.14)
    for i, a in enumerate(np.linspace(-1.95, 1.95, 11)):
        if abs(a) < .1: continue
        r = A(.365, .268); x, z = np.sin(a) * r[0], np.cos(a) * r[1] + .035; lo = A(x * .95, 1.055 * h + .02 * (i % 2), z * .96); hi = A(x * 1.04, 1.385 * h + .03 * np.cos(a) + .02 * (i % 2), z * 1.06); f = Frame(lo, hi, norm(A(np.sin(a), 0, np.cos(a)))); P += bundle(f'rib{i}', rng, f, sk, f.L, .050, 9, 1.35, (.40,), 420, .0100, .8, .5)
    # a big one across the breast, slung like a sash
    f = Frame(A(-.29, 1.10 * h, .22), A(.25, 1.44 * h, .19), (0, 0, 1)); P += bundle('sash', rng, f, sk, f.L, .070, 24, 1.5, (.30, .62), 900, .0095, 1., .35)
    ring = lambda y, w: (lambda p: np.hypot((np.hypot(p[:, 0] / .432, (p[:, 2] - .035) / .335) - 1) * .36, p[:, 1] - y - .012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 3)) - w); P.append(Piece('ropes', rope, sk, lambda p: np.minimum.reduce([ring(1.135 * h, .017)(p), ring(1.150 * h + .02, .016)(p), ring(1.30 * h, .017)(p), ring(1.32 * h + .01, .015)(p)]) * .85, (-.49, 1.60, -.36), (.49, 2.06, .44), .0095, 1900, None, twist(60, 260, .004)))
    for c, g in SIDE.items():
        ar = J['arm' + c]; fo = J['fore' + c]
        for k, (r, up, out, L, tilt) in enumerate(((.125, .10, .02, .46, .25), (.105, .02, .11, .42, -.05), (.085, -.09, .155, .36, -.35))): o = ar + A(g * (out - .10), up + .02, -.02); f = Frame(o, o + A(g * 1, tilt - .15, .04 * k), (0, 0, 1)); P += bundle(f'pad{c}{k}', rng, f, 'pad' + c, L, r, 22 - 4 * k, 1.55, (.42,), 800 - 140 * k, .0100, .95, .5)
    for i in range(8):
        a = i / 8 * 6.283 + .39; cs = [(f'skirt{j % 8}_{m}') for j in (i, i + 1) for m in (0, 1)]; o = A(np.sin(a) * .335, .985 * h, np.cos(a) * .285); f = Frame(o + A(np.sin(a) * .06, -.40 + .05 * (i % 2), np.cos(a) * .06), o, norm(A(np.sin(a), 0, np.cos(a)))); g = Frame(o, o + A(np.sin(a) * .08, -.44 + .06 * (i % 2), np.cos(a) * .08), norm(A(np.sin(a), 0, np.cos(a)))); P += bundle(f'hip{i}', rng, g, (lambda cs: lambda p: (cs, np.tile(A(.30, .20, .30, .20), (len(p), 1))))(cs), g.L, .062, 14, 1.6, (.28,), 460, .0100, .85, .1)
    return b, P


def shard():
    """a point of the crown, grown into him, with roots of gold under the cloth and flowers all round"""
    rng = np.random.default_rng(73); b = frame_body(); J = b.J; h = H; C = J['chest']; P = []
    tr = trunk(b)
    def on(q, e=.03): q = np.array(q, float); [q.__setitem__((slice(None), 2), q[:, 2] - (tr(q) - e)) for _ in range(60)]; return q
    gild = lambda x: (lambda n: (mixc(hexc('b06a10'), hexc('ffe9a0'), np.clip(.55 + .6 * n - ss(.1, .8, x['cav']) + .3 * x['edge'], 0, 1)), .55, .26, .30 + .35 * n))(noise(x['p'], 16, 2)); c = on([[.125, 1.350 * h, .4]])[0]; f = Frame(c + A(0, -.06, -.03), c + A(.07, .20, .13), (0, 0, 1)); BIG = 1.55
    def spike(p): y = p[:, 1]; w = .058 * (1 - np.clip(y / .30, 0, 1)) ** .75 + .003; s = np.maximum(np.abs(p[:, 0]) * .92 + np.abs(p[:, 2]) * 1.25 - w, np.maximum(-.02 - y, y - .30)); base = np.maximum(np.maximum(np.abs(p[:, 0]) - .098 - .012 * np.sin(y * 90), np.abs(y - .02) - .040), np.abs(p[:, 2] + .22 * p[:, 0] ** 2 * 10) - .020); sd = np.minimum.reduce([np.maximum(np.abs(p[:, 0] - g * .078) * .9 + np.abs(p[:, 2]) * 1.2 - .030 * (1 - np.clip((y - .03) / .12, 0, 1)), np.maximum(.0 - y, y - .15)) for g in (-1, 1)]); return np.minimum(np.minimum(s, base), sd) * .8
    P.append(Piece('shard', gild, 'chest', lambda p: spike(p / BIG) * BIG, (-.20, -.08, -.09), (.20, .50, .09), .0062, 1600, f, density=1.9)); P.append(Piece('gem', lambda x: (np.tile(hexc('6fb4ff'), (len(x['p']), 1)), .1, .12, .9), 'chest', lambda p: ell(p - A(0, .036, .036), (.033, .040, .022)), (-.045, -.02, 0), (.045, .09, .07), .004, 220, f, density=1.6))
    # roots
    S = []
    for i in range(13):
        a = i / 13 * 6.283 + rng.uniform(-.2, .2); q = c.copy(); d = A(np.sin(a), np.cos(a), 0); pts = [q.copy()]; L = rng.uniform(.24, .44)
        for j in range(7): d = norm(d + rng.normal(0, .28, 3) * A(1, 1, 0)); q = q + d * L / 7; q[0] = np.clip(q[0], -.25, .27); q[1] = np.clip(q[1], 1.12 * h, 1.46 * h); q = on([q], .034)[0]; pts.append(q.copy())
        S.append((np.array(pts), .016 * rng.uniform(.8, 1.2)))
    def roots(p):
        D = np.full(len(p), 9.)
        for pts, r in S:
            for j in range(len(pts) - 1):
                if np.linalg.norm(pts[j + 1] - pts[j]) > .006: D = np.minimum(D, seg(p, pts[j], pts[j + 1], r * (1 - j / 8), r * (1 - (j + 1) / 8)))
        return D
    P.append(Piece('roots', lambda x: (mixc(hexc('8a4a08'), hexc('ffc23a'), np.clip(noise(x['p'], 30, 2) + .3, 0, 1)), .3, .45, .35 + .4 * noise(x['p'], 9, 2)), b.trunk_skin(.14), roots, c + A(-.45, -.45, -.40), c + A(.40, .40, .12), .0058, 2600, density=1.1)); tip = np.array([p[-1] for p, _ in S] + [p[5] for p, _ in S[::2]]); n = norm(tip - C - A(0, .05, -.05)); q = np.repeat(tip, 3, 0) + rng.normal(0, .020, (len(tip) * 3, 3)); q = on(q, .040); P.append(Piece('blossom', crownwort_paint, b.trunk_skin(.14), raw=crownwort(rng, q, np.repeat(n, 3, 0) + rng.normal(0, .2, (len(q), 3)), (.022, .044)), density=1.5, cull=False, ao=.3)); return b, P


def maul():
    """a beam's end on a pole, bound in iron, with an old scythe blade let into the back"""
    f = Frame(A(0, 0, 0), A(0, 0, 1), (0, 1, 0)); wood = lambda x: (lambda n, m: (mixc(mixc(hexc('4e341d'), hexc('a77c4a'), n), hexc('2f2013'), ss(.15, .7, x['cav']) * .6), 0, .62, 0))(noise(x['l'] * A(30, 2.4, 30), 1, 3), 0); end = lambda x: (lambda q: (mixc(hexc('5a3d22'), hexc('c79a62'), np.clip(.5 + .5 * np.sin(np.hypot(q[:, 0], q[:, 1] - 1.12) * 190 + 3 * noise(q, 8, 2)), 0, 1)) * (.7 + .4 * noise(q, 30, 2))[:, None], 0, .7, 0))(x['l']); iron = steel('727880', .46, wear=1.5, grime='41271a'); lt = leather('5e3b22', .6); gild = lambda x: (mixc(hexc('7a4f16'), hexc('ffd878'), np.clip(.6 + .5 * noise(x['p'], 20, 2) - ss(.1, .8, x['cav']), 0, 1)), .85, .34, 0)
    Y = 1.12; drum = lambda p: (np.hypot(p[:, 0], p[:, 1] - Y) - .158 - .010 * np.cos(p[:, 2] * 5)); D = lambda p: smax(drum(p), np.abs(p[:, 2]) - .29, .012); cut = lambda x: (lambda k: tuple(mixc(a_, b_, k) if i == 0 else a_ * (1 - k) + b_ * k for i, (a_, b_) in enumerate(zip(wood(x), end(x)))))(ss(.278, .286, np.abs(x['l'][:, 2])))
    bands = lambda p: np.minimum.reduce([np.maximum(drum(p) - .015, np.abs(p[:, 2] - z) - .030) for z in (-.235, 0, .235)]); studs = lambda p: np.minimum.reduce([ell(p - A(np.sin(a) * .176, Y + np.cos(a) * .176, z), (.016, .016, .016)) for z in (-.235, .235) for a in np.arange(8) * .7854 + .39])
    def blade(p): x = p[:, 0]; c = A(0, Y + .02, .20); y, z = p[:, 1] - Y - .34, p[:, 2] - .10; r = np.hypot(y * .82, z); a = np.arctan2(z, -y); w = .085 * np.clip(1.15 - np.abs(a - 1.15) / 1.75, 0, 1); return np.maximum(np.maximum(np.abs(r - .36) - w, np.abs(x) - .010 * np.clip((.36 + w - r) / .06, .12, 1)), np.maximum(-.62 - a, a - 2.95)) * .8
    S = [Piece('pole', wood, 'gripR', lambda p: seg(p, A(0, -.82, 0), A(0, 1.10, 0), .033, .030) - .003 * np.sin(p[:, 1] * 8), (-.05, -.88, -.05), (.05, 1.12, .05), .0070, 800, f), Piece('grip', lt, 'gripR', lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .038, np.abs(np.abs(p[:, 1] + .20) - .28) - .13), (-.05, -.66, -.05), (.05, .28, .05), .0060, 700, f, lambda p: .005 * np.abs(np.sin(p[:, 1] * 70 + np.arctan2(p[:, 0], p[:, 2])))), Piece('foot', iron, 'gripR', lambda p: seg(p, A(0, -.92, 0), A(0, -.80, 0), .020, .041), (-.05, -.97, -.05), (.05, -.75, .05), .0060, 300, f),
         Piece('drum', cut, 'gripR', D, (-.19, Y - .19, -.32), (.19, Y + .19, .32), .0085, 1800, f, lambda p: .007 * (noise(p * A(1, 1, .15), 26, 3) - .5) * 2, density=1.2), Piece('bands', iron, 'gripR', bands, (-.2, Y - .2, -.28), (.2, Y + .2, .28), .0065, 1700, f, lambda p: .003 * (noise(p, 40, 2) - .5), density=1.2), Piece('studs', gild, 'gripR', studs, (-.21, Y - .21, -.27), (.21, Y + .21, .27), .0055, 900, f, density=1.2), Piece('socket', iron, 'gripR', lambda p: np.minimum(np.maximum(np.hypot(p[:, 0], p[:, 2]) - .050, np.abs(p[:, 1] - .92) - .055), np.maximum(rbox(p - A(0, Y + .185, 0), (.055, .030, .075), .01), -9)), (-.09, .84, -.1), (.09, Y + .24, .1), .0065, 700, f), Piece('blade', lambda x: (lambda s, k: (mixc(s[0], hexc('dfe6ee'), k), s[1], s[2] * (1 - .4 * k), 0))(iron(x), ss(.405, .425, np.hypot((x['l'][:, 1] - Y - .34) * .82, x['l'][:, 2] - .10))), 'gripR', blade, (-.03, Y - .30, -.40), (.03, Y + .98, .62), .0062, 1700, f, density=1.25)]
    return [('gripR', None, A(0, 0, 0))], S


def sheaf():
    """one that stands on the ground, or is carried"""
    rng = np.random.default_rng(75); f = Frame(A(0, 0, 0), A(0, 1, 0), (0, 0, 1)); P = bundle('sheaf', rng, f, 'gripR', 1.02, 0.135, 54, 1.55, (.52,), 1200, .0095, 1., .30); return [('gripR', None, A(0, 0, 0))], P


if __name__ == '__main__':
    what = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else '../../assets/people'; size = int(sys.argv[3]) if len(sys.argv) > 3 else dict(body=2048, straw=1024, shard=512, maul=1024, sheaf=512)[what]; name = dict(body='reeve').get(what, 'reeve_' + what)
    got = globals()['straw_' if what == 'straw' else what](); b, P = got; bones = b.all_bones() if hasattr(b, 'all_bones') else b; forge(name, P, bones, OUT, size, dict(height=1.8 * H))
