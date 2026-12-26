"""What people have built in Hartwood: the king's lodge and its kennels, high seats, snares, logs, a charcoal burner's clearing, pits for wolves, and the King's Stand itself.   used by woods.py"""
from build import *
from kit import sculpt, smin, smax, seg, ell, rbox, rcone, cyl, torus, shell
from wild import tilt
import timber as W

OAKY, PALE, TURF, BONE, ROPE, STRAW_, EARTH = hexc('7a5836'), hexc('b8925c'), hexc('60762f'), hexc('e6d8b6'), hexc('b0905c'), hexc('d8b05a'), hexc('6f4d33')
BLUE, GILT, M_GILT = hexc('2f4f9e'), hexc('d8a13c'), (.85, .32, 0)
def pole(a, b, r=.06, seed=0, col=OAKY, sides=7, r2=None, ends=True):
    """a trunk with its bark on, not quite straight"""
    a, b = A(*a), A(*b); L = np.linalg.norm(b - a); n = 3 if L < 1.2 else 5; t = np.linspace(0, 1, n); rg = np.random.default_rng(int(seed) + 9); w = norm(np.cross(b - a, A(.3, .2, 1))); p = a + (b - a) * t[:, None] + w * (np.sin(t * 3.14) * rg.uniform(-1, 1) * L * .018)[:, None]; g = tube(list(p), list(np.interp(t, [0, 1], [r, r if r2 is None else r2])), sides, col, (0, .9, 0)); k = fbm(g['v'] * A(16, 5, 16) + seed, 3); g['c'] = np.clip(g['c'] * (.5 + 1.0 * k[:, None]), 0, 1); d = norm(b - a); q = r if r2 is None else r2
    return join([g, disc(b, q * .98, PALE * .9, d, n=sides)] + ([disc(a, r * .98, PALE * .9, -d, n=sides)] if a[1] > .02 else [])) if ends and q > .02 else g
def both(q, off=.012, back=1.):
    """cloth has two sides, a little apart, or each would darken the other"""
    return join([{**q, 'v': q['v'] + q['n'] * off}, {**q, 'f': q['f'][:, ::-1].copy(), 'n': -q['n'], 'c': q['c'] * back, 'v': q['v'] - q['n'] * off}])
def cut(p, n, r, seed=0):
    """the sawn end of a trunk, with its rings"""
    p = A(*p); g = disc(p, r, PALE, n, n=10); g['c'][0] = PALE * .82; return g
def lash(p, r=.09, axis=(0, 1, 0), n=3):
    a = norm(A(*axis)); return [ring(A(*p) + a * (i - (n - 1) / 2) * .035, r, .017, axis, ROPE, (0, .9, 0), 9, 4) for i in range(n)]
def antlers(at, s=1., ry=0., pitch=.0, tines=4, seed=0):
    """a pair on a piece of skull: every hunter's sign in this wood"""
    g = [ball((0, 0, 0), .075, BONE * .92, seed, squash=1.2)]
    for q in (-1, 1):
        beam_ = [A(q * .04, .04, 0), A(q * .22, .2, -.04), A(q * .38, .46, -.02), A(q * .40, .74, .08), A(q * .33, .96, .20)]; g.append(tube(beam_, [.034, .032, .027, .021, .008], 6, BONE, (0, .6, 0)))
        for i in range(tines): t = [.10, .34, .62, .86][i % 4] * 4; b = A(*[np.interp(t, range(5), np.array(beam_)[:, j]) for j in range(3)]); d = norm(A(q * .2, .55, .75 if i < 2 else .3)); L = [.22, .24, .22, .17][i % 4]; g.append(tube([b, b + d * L * .55 + A(0, .01, 0), b + d * L + A(0, .06, 0)], [.021, .017, .005], 5, BONE * 1.03, (0, .6, 0)))
    return tilt(xf(join(g), (0, 0, 0), 0, s), pitch, ry, at)
def rope(a, b, sag=.2, r=.014, n=7):
    a, b = A(*a), A(*b); t = np.linspace(0, 1, n); return tube(list(a + (b - a) * t[:, None] - A(0, 1, 0) * (4 * sag * t * (1 - t))[:, None]), [r] * n, 4, ROPE, (0, .9, 0))
def turf_col(p, n, base=EARTH, k=1.):
    m = np.clip((n[:, 1] - .05) * 2.2 + (fbm(p * 2.4 + 3, 3) - .5) * 2.6, 0, 1)[:, None] * k; e = base * (.55 + .85 * fbm(p * 7, 3)[:, None]); return np.clip(e * (1 - m) + TURF * (.5 + .9 * fbm(p * 13, 3)[:, None]) * m, 0, 1)


# ------------------------------------------------------------------ the oldest tree
W.KIND['kingoak'] = dict(still=True, seed=19, H=15.5, r=1.5, base=5.4, wide=6.6, limbs=8, bark='6a5641', rough=.09, roots=9, flare=1.2, cards=1300, leaf=1.55, pal=('3a6420', '8cab38'), bend=.17, up=.34)
def kingoak():
    """hollow, wide enough to stand in, with a crown cut into the bark four hundred years ago and antlers from every hunt since"""
    G = W.tall('kingoak'); old = G['']; hi = old['v'][:, 1]; f = old['f'][(hi[old['f']] > 6.0).any(1)]; use = np.unique(f); m = np.zeros(len(hi), int); m[use] = np.arange(len(use)); up = {k: (old[k][use] if k in ('v', 'n', 'c', 'm') else old[k]) for k in old}; up['f'] = m[f]; up['ao'] = old['ao'][use]; o = A(3, 7, 11); crown = np.array([[-.42, 2.55], [-.50, 3.10], [-.25, 2.84], [0, 3.22], [.25, 2.84], [.50, 3.10], [.42, 2.55]]); R0 = 1.52
    def trunk(p):
        a = np.arctan2(p[:, 0], p[:, 2]); y = p[:, 1]; d = np.hypot(p[:, 0], p[:, 2]); lob = (.5 + .5 * np.cos(a * 9 + 1.2 * np.sin(a * 2 + 1))) ** 1.5; R = R0 * (1 + 1.15 * np.exp(-np.maximum(y, 0) * 2.3) * lob + .25 * np.exp(-np.maximum(y, 0) * 1.4)) * np.interp(y, [0, 5.4, 11.2], [1, .78, .30]); return d - R - .11 * (fbm(np.stack([np.cos(a) * 5, y * .8, np.sin(a) * 5], 1) + o, 4) - .5) * 2
    def f_(p):
        d = trunk(p) * .8; a = np.arctan2(p[:, 0], p[:, 2]); h = ell(p - A(.55, .75, 1.35), (.62, 1.25, 1.5)); d = smax(d, -h, .16); u = np.stack([a * R0, p[:, 1]], 1); front = p[:, 2] > .2; e = np.full(len(p), 9.)
        for q, w in zip(crown, np.roll(crown, -1, 0)): ab = w - q; t = np.clip(((u - q + A(.30, 0)) @ ab) / (ab @ ab), 0, 1); e = np.minimum(e, np.linalg.norm(u + A(.30, 0) - q - t[:, None] * ab, axis=1))
        return np.where(front, d + .06 * np.clip(1 - e / .075, 0, 1), d)
    def c_(p, n):
        a = np.arctan2(p[:, 0], p[:, 2]); k = fbm(np.stack([np.cos(a) * 7, p[:, 1] * 1.3, np.sin(a) * 7], 1) + 19, 4)[:, None]; b = hexc('6a5641') * (.42 + .95 * k); inn = np.clip(-trunk(p) * 6 - .5, 0, 1)[:, None]; b = b * (1 - inn) + hexc('3a2a1c') * (.5 + .7 * k) * inn; u = np.stack([a * R0 + .30, p[:, 1]], 1); e = np.full(len(p), 9.)
        for q, w in zip(crown, np.roll(crown, -1, 0)): ab = w - q; t = np.clip(((u - q) @ ab) / (ab @ ab), 0, 1); e = np.minimum(e, np.linalg.norm(u - q - t[:, None] * ab, axis=1))
        s = (np.clip(1.5 - e / .06, 0, 1) * (p[:, 2] > .2))[:, None]; b = b * (1 - s) + hexc('d9b878') * s; h = np.maximum(p[:, 1], 0); mo = np.clip((fbm(p * 1.5 + 9, 3) - .42 + .32 * np.exp(-h * .9) + .2 * np.clip(n[:, 1], 0, 1)) * 5, 0, 1)[:, None] * np.clip(1.15 - h * .24, 0, 1)[:, None] * (1 - s) * (1 - inn); return np.clip(b * (1 - .85 * mo) + W.MOSSY * (.55 + .8 * fbm(p * 12, 3)[:, None]) * .85 * mo, 0, 1)
    foot = sculpt(f_, (-4.3, -.3, -4.3), (4.3, 6.6, 4.3), .085, c_, (0, .92, 0), .42); extra = []
    for i, (a, y, s) in enumerate(((-1.15, 2.7, 1.1), (-.72, 3.55, 1.0), (1.05, 2.6, 1.15), (.62, 3.75, .9), (1.75, 3.2, 1.), (-1.75, 3.3, 1.))): r = 1.5 * np.interp(y, [0, 5.4], [1, .78]) + .02; extra.append(antlers((np.sin(a) * r, y, np.cos(a) * r), s, a, .35, 4, i))
    for i in range(7): a = -.3 + i * .42; r = 1.62; extra.append(xf(block((.09, .34, .035), hexc(['b8452f', '3c5fa8', 'd8a13c'][i % 3]), (0, .9, 0), .004, .004, 1, i), (np.sin(a) * r, 1.95 + .12 * np.sin(i * 2), np.cos(a) * r), a))
    j = join([foot] + extra); j['ao'] = np.clip(.42 + np.maximum(j['v'][:, 1], 0) * .5, .42, 1); inn = trunk(j['v']) < -.2; j['ao'][inn] *= .45; G[''] = W.join_ao([j, up]); return G


# ------------------------------------------------------------------ logs on a slope
def lograck():
    """what holds them until somebody knocks the peg out. They roll towards +z"""
    g = [pole((-1.75, -.1, -1.2), (-1.75, .14, 1.0), .08, 1), pole((1.75, -.1, -1.2), (1.75, .14, 1.0), .08, 2)] + [pole((s * 1.3, -.4, -1.35), (s * 1.3, 1.9, -1.55), .085, 3 + s) for s in (-1, 0, 1)] + [pole((s * 1.55, -.4, .98), (s * 1.55, .62, 1.06), .07, 6 + s) for s in (-1, 1)] + [pole((-1.7, 1.5, -1.42), (1.7, 1.52, -1.42), .06, 9)] + [q for s in (-1, 0, 1) for q in lash((s * 1.3, 1.5, -1.47), .10, (1, 0, 0))]
    rg = np.random.default_rng(3)
    for i in range(16): a = rg.uniform(-1.6, 1.6); g.append(xf(block((rg.uniform(.05, .12), .018, rg.uniform(.10, .24)), hexc('a67c50') * rg.uniform(.7, 1.1), r=.004, jit=.004, sub=1), (a, .02, rg.uniform(.7, 1.9)), rg.uniform(0, 3)))
    return join(g)
def rolllog():
    """three metres of beech, along x, its middle at zero"""
    r = .33; t = np.linspace(-1.55, 1.55, 25); g = tube([A(x, .015 * np.sin(x * 3), .012 * np.sin(x * 2 + 1)) for x in t], r * (1 + .03 * np.sin(t * 4)), 18, hexc('8a7257'), (0, .9, 0)); k = np.clip((fbm(g['v'] * A(1.7, 13, 13), 4)[:, None] - .5) * 2.4 + .5, 0, 1); m = np.clip((fbm(g['v'] * 2.4 + 7, 3) - .55) * 5, 0, 1)[:, None] * .8; g['c'] = np.clip(g['c'] * (.42 + .95 * k) * (1 - m) + W.MOSSY * (.6 + .6 * k) * m, 0, 1); return join([g] + [q for s in (-1, 1) for q in (cut((s * 1.55, 0, 0), (s, 0, 0), r), cut((s * 1.553, 0, 0), (s, 0, 0), r * .55))] + [pole((-.6, r * .8, .1), (-.66, r + .22, .16), .05, 3, hexc('8a846f')), pole((.8, -.1, r * .8), (.86, -.14, r + .16), .045, 4, hexc('8a846f'))])
def logpeg(): return join([pole((0, -.3, 0), (0, .95, 0), .055, 2, PALE), rope((0, .8, 0), (0, .25, -.9), .06), *lash((0, .78, 0), .07), xf(block((.16, .24, .05), hexc('b8452f'), r=.005, sub=1), (0, .66, .06))])


# ------------------------------------------------------------------ where he sits and waits
def highseat():
    """twelve rungs up, a rail to rest a bow on, a hide against the wind"""
    H = 3.3; g = [pole((x * 1.0, -.3, z * .9), (x * .62, H + (.95 if z > 0 else 1.75), z * .58), .085, 3 + i) for i, (x, z) in enumerate(((-1, 1), (1, 1), (-1, -1), (1, -1)))]
    g += [xf(block((1.62, .06, .22), OAKY * k, r=.008, jit=.006, sub=2, seed=i), (0, H, -.62 + i * .25)) for i, k in enumerate((1, 1.15, .9, 1.1, .95, 1.05))]; g += [pole((-.8, H - .1, z), (.8, H - .1, z), .06, 20 + z) for z in (-.6, .6)] + [pole((-.72, H + .92, .62), (.72, H + .92, .62), .05, 22), pole((-.70, H + .5, .62), (.70, H + .5, .62), .04, 23)] + [pole((s * .70, H + .9, .6), (s * .66, H + .9, -.55), .045, 24 + s) for s in (-1, 1)]
    g += [pole((-.95, .2, .82), (.80, 2.4, .68), .05, 26), pole((.95, .2, -.82), (-.8, 2.4, -.68), .05, 27)]
    # the hide behind and a roof of bark
    g += [sheet(lambda u, v: np.stack([(u - .5) * 1.36, H + .12 + v * 1.5, -.60 + .08 * np.sin(u * 7) * np.sin(v * 3)], 1), 9, 6, hexc('8a6844'), (0, .95, 0))]; g[-1] = both(g[-1])
    for i in range(5): g.append(tilt(xf(block((.42, .04, 1.75), hexc('6d5a40') * (.85 + .1 * (i % 3)), r=.01, jit=.02, sub=3, seed=40 + i), (0, 0, 0)), -.28, 0, (-.72 + i * .36, H + 1.62 + .02 * (i % 2), 0)))
    # the ladder leans on the south side
    for s in (-1, 1): g.append(pole((s * .26, -.1, 1.75), (s * .22, H + .55, .72), .045, 50 + s))
    for i in range(9): t = (i + .7) / 9.4; g.append(pole((-.27, -.1 + (H + .6) * t, 1.75 - 1.03 * t), (.27, -.1 + (H + .6) * t, 1.75 - 1.03 * t), .027, 60 + i, PALE, 5))
    g += [antlers((0, H + .78, .70), .7, 0, .2), xf(block((.5, .32, .5), OAKY * .9, r=.02, sub=2), (.1, H + .2, -.2)), xf(block((.54, .06, .54), hexc('5a7a3e'), r=.02, sub=2), (.1, H + .38, -.2))]; return join(g)
def highseat_down():
    """the same after four blows with an axe"""
    g = [W.stub(.085, .5, 3), xf(W.stub(.085, .42, 5), (1.9, 0, .1)), xf(W.stub(.08, .55, 7), (.1, 0, -1.7)), xf(W.stub(.08, .4, 9), (1.8, 0, -1.8))]; up = highseat(); v = up['v'].copy(); keep = v[:, 1] > .5; f = up['f'][keep[up['f']].all(1)]; use = np.unique(f); m = np.zeros(len(v), int); m[use] = np.arange(len(use)); q = {k: up[k][use] for k in ('v', 'n', 'c', 'm')}; q = {**up, **q, 'f': m[f]}; q['v'] = q['v'] - A(0, .5, -.4); t = tilt(q, 1.42, .35, (1., .62, .9)); g = [xf(j, (-1., 0, 1.)) for j in g]; return join(g + [t] + [xf(block((.4, .03, .13), PALE, r=.004, sub=1, seed=i), (np.sin(i * 2.4) * 1.4, .03, np.cos(i * 2.4) * 1.2), i) for i in range(9)])


# ------------------------------------------------------------------ the kennels
def kennels():
    """long and low, seven metres of wattle under turf, three runs with a gate each"""
    L, D, H = 7.4, 2.5, 1.7; g = []
    for x in np.linspace(-L / 2, L / 2, 4): g += [pole((x, -.3, D / 2), (x, H, D / 2), .10, x + 5), pole((x, -.3, -D / 2), (x, H + .1, -D / 2), .10, x + 9), pole((x, H, D / 2 + .3), (x, H + 1.0, 0), .07, x + 12), pole((x, H + .05, -D / 2 - .3), (x, H + 1.0, 0), .07, x + 13)]
    def wattle(a, b, y0, y1, seed):
        a, b = A(a[0], 0, a[1]), A(b[0], 0, b[1]); d = b - a; n = max(3, int(np.linalg.norm(d) / .38)); s = norm(A(-d[2], 0, d[0])); o = [pole(a + d * (i / n) + A(0, y0 - .1, 0), a + d * (i / n) + A(0, y1, 0), .032, seed + i, PALE * .8, 5) for i in range(n + 1)]
        for j in range(int((y1 - y0) / .085)): y = y0 + .05 + j * .085; o.append(tube([a + d * (i / n) + A(0, y + .012 * np.sin(i * 3 + j), 0) + s * .045 * (1 if (i + j) % 2 else -1) for i in range(n + 1)], [.036] * (n + 1), 4, hexc('9a7a4e') * (.75 + .3 * ((j * .37) % 1)), (0, .9, 0)))
        return o
    g += wattle((-L / 2, -D / 2), (L / 2, -D / 2), 0, H, 1) + wattle((-L / 2, -D / 2), (-L / 2, D / 2), 0, H, 2) + wattle((L / 2, D / 2), (L / 2, -D / 2), 0, H, 3)
    for i in range(3): x0 = -L / 2 + i * L / 3; g += wattle((x0, D / 2), (x0 + .62, D / 2), 0, H - .1, 20 + i) + wattle((x0 + L / 3 - .62, D / 2), (x0 + L / 3, D / 2), 0, H - .1, 30 + i) + [beam((x0, H - .1, D / 2), (x0 + L / 3, H - .1, D / 2), .13, .12, i, OAKY, (0, 0, 1)), antlers((x0 + L / 6, H + .02, D / 2 + .1), .6, 0, .3, 3, i)]
    roof = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - L / 2 - .3, np.abs(p[:, 1] - (H + 1.12 - np.abs(p[:, 2]) * .78 + .08 * np.sin(p[:, 0] * .8))) - .13 - .1 * (fbm(p * 1.8, 2) - .3)), np.abs(p[:, 2]) - D / 2 - .42) * .8
    g.append(sculpt(roof, (-L / 2 - .4, H - .5, -D / 2 - .6), (L / 2 + .4, H + 1.5, D / 2 + .6), .075, lambda p, n: turf_col(p, n), (0, .95, 0), .3)); rg = np.random.default_rng(4)
    for i in range(60): x, z = rg.uniform(-L / 2, L / 2), rg.uniform(-D / 2, D / 2); y = H + 1.22 - abs(z) * .78; h = rg.uniform(.08, .2); g.append(tube([A(x, y, z), A(x + rg.normal() * .03, y + h, z + rg.normal() * .03)], [.012, .002], 3, TURF * rg.uniform(.8, 1.3)))
    g += [xf(block((L - .4, .16, D - .3), STRAW_ * .62, r=.03, jit=.03, sub=4), (0, .0, 0))]; return join(g)
def kennelshut():
    """three gates, closed, the middle one gnawed"""
    g = []
    for i in range(3):
        x = -3.7 + (i + .5) * 7.4 / 3; g += [beam((x - .52 + j * .148, .06, 1.30), (x - .52 + j * .148, 1.44 - (.3 if i == 1 and j == 3 else 0), 1.30), .10, .045, i * 9 + j, OAKY * 1.1) for j in range(8)] + [beam((x - .6, y, 1.35), (x + .6, y, 1.35), .10, .05, 5 + i, OAKY) for y in (.32, 1.18)] + [xf(block((.16, .10, .05), IRON, M_IRON, .01, 0, 1), (x + .42, .8, 1.40))]
    return join(g)
def kennelopen():
    g = []
    for i in range(3): x = -3.7 + (i + .5) * 7.4 / 3 - .56; h = join([beam((.05 + j * .148, .06, 0), (.05 + j * .148, 1.44, 0), .10, .045, i * 9 + j, OAKY * 1.1) for j in range(8)] + [beam((0, y, .05), (1.14, y, .05), .10, .05, 5 + i, OAKY) for y in (.32, 1.18)]); g.append(xf(h, (x, 0, 1.32), -2.0 - .15 * i))
    return join(g)
def lodgehut():
    """the Berner's own: logs laid crosswise, moss in the joints, shingles, more antlers than wall"""
    X, Z, H = 2.3, 1.9, 2.1; r = .13; g = []; rows = int(H / .235)
    for i in range(rows):
        y = .16 + i * .235
        for s in (-1, 1):
            z = s * Z; doorway = s > 0 and i < 7; segs = [(-X - .25, -.55), (.55, X + .25)] if doorway else [(-X - .25, X + .25)]
            for a, b in segs: g += [pole((a, y, z), (b, y, z), r, i * 7 + s, hexc('8a6a44')), cut((a, y, z), (-1, 0, 0), r), cut((b, y, z), (1, 0, 0), r)]
            if i < rows - 1: g += [pole((s * X, y + .118, -Z - .25), (s * X, y + .118, Z + .25), r, i * 5 + s + 40, hexc('84643f')), cut((s * X, y + .118, Z + .25), (0, 0, 1), r)]
    for s in (-1, 1):
        for i in range(5): y = H + .15 + i * .24; w = Z * (1 - (i + .5) / 5.6); g += [pole((s * X, y, -w), (s * X, y, w), r, 80 + i + s, hexc('84643f'))]
    g += [beam((-.6, 0, Z + .02), (-.6, 1.78, Z + .02), .14, .3, 1, OAKY), beam((.6, 0, Z + .02), (.6, 1.78, Z + .02), .14, .3, 2, OAKY), beam((-.72, 1.8, Z + .02), (.72, 1.8, Z + .02), .16, .34, 3, OAKY)] + [beam((-.42 + j * .21, .05, Z - .02), (-.42 + j * .21, 1.7, Z - .02), .19, .06, j, hexc('5e7a48') * (.9 + .1 * (j % 2))) for j in range(5)]
    tp = H + 1.35
    for s in (-1, 1): u = A(1, 0, 0) * (1 if s > 0 else -1); g.append(tiles(A(-(X + .55) * u[0], H - .12, s * (Z + .55)), u, norm(A(0, tp - H + .12, -s * (Z + .55))), 2 * X + 1.1, float(np.hypot(tp - H + .12, Z + .55)), SHINGLE, 3 + s, .24, .26, 'wood', None, .5))
    g += [ridge((-X - .55, tp + .02, 0), (X + .55, tp + .02, 0), .09, SHINGLE, 4)] + [antlers((x, y, Z + .62 if y > 2.2 else Z + .15), s, 0, .25, 4, i) for i, (x, y, s) in enumerate(((0, 2.02, 1.0), (-1.55, 1.5, .8), (1.55, 1.5, .8), (-1.5, .85, .6), (1.6, .8, .62)))] + [antlers((s * (X + .5), tp - .1, 0), .9, 1.57 * s, .1) for s in (-1, 1)]
    g += [xf(boulder((1.4, .18, .6), 4, .05, .4, 2), (0, .04, Z + .45)), *[xf(boulder((.5, .3, .5), 20 + i, .06, .6, 1), (sx * X, .02, sz * Z)) for i, (sx, sz) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1)))]]; return join(g)
def hides():
    """a frame with a stag's hide stretched on it, inside out"""
    g = [pole((-1.0, -.2, 0), (-.82, 2.1, 0), .055, 1), pole((1.0, -.2, 0), (.82, 2.1, 0), .055, 2), pole((-1.05, 1.95, 0), (1.05, 1.98, 0), .045, 3), pole((-1.1, .32, 0), (1.1, .3, 0), .045, 4)]; P = [(-.28, 1.78), (-.62, 1.62), (-.70, 1.30), (-.42, 1.18), (-.48, .92), (-.74, .72), (-.60, .48), (-.22, .62), (0, .50), (.22, .62), (.60, .48), (.74, .72), (.48, .92), (.42, 1.18), (.70, 1.30), (.62, 1.62), (.28, 1.78), (0, 1.70)]
    P = np.array(P); c = A(0, 1.12, .0); v = np.vstack([[c], np.stack([P[:, 0], P[:, 1], P[:, 0] * 0], 1) * A(1, 1, 1)]); mid = np.vstack([v, (v[1:] + c) / 2 + A(0, 0, .03)]); n = len(P); F = []
    for i in range(n): j = (i + 1) % n; F += [[0, n + 1 + i, n + 1 + j], [n + 1 + i, 1 + i, 1 + j], [n + 1 + i, 1 + j, n + 1 + j]]
    for s in (-1, 1): col = np.tile(hexc('c79a68') if s > 0 else hexc('8a5a34'), (len(mid), 1)); col = col * (.75 + .4 * fbm(mid * 5, 2)[:, None]); g.append(orient(geo(mid + A(0, 0, s * .008), np.array(F), np.tile(A(0, 0, s), (len(mid), 1)), col, (0, .9, 0))))
    for q in P[::1]:
        e = A(q[0], q[1], 0); t = [A(q[0], 1.96, 0), A(q[0], .31, 0), A(np.sign(q[0] + 1e-6) * (.98 - .08 * q[1]), q[1], 0)]; b = min(t, key=lambda x: np.linalg.norm(x - e)); g.append(rod(e, b, .008, 4, ROPE, (0, .9, 0)))
    return join(g)
def antlerheap():
    g = [antlers((np.sin(i * 2.4) * r, .06 + .05 * (i % 3), np.cos(i * 2.4) * r), .8 + .1 * (i % 3), i * 1.7, 1.2 + .3 * np.sin(i), 4, i) for i, r in enumerate(np.linspace(.05, .6, 9))]; return join(g)
def toils():
    """a net across a ride, for driving deer into. Three metres, along x"""
    g = [pole((x, -.3, 0), (x, 2.05, 0), .055, x + 3) for x in (-1.5, 1.5)]; N, M_ = 15, 9; f = lambda u, v: A(-1.5 + 3 * u, .12 + 1.8 * v - .22 * (4 * u * (1 - u)) * v, .06 * np.sin(u * 9 + v * 4) + .1 * (1 - v))
    for i in range(N + M_):
        for d in (-1, 1):
            p = [f(*q) for q in [((i - M_ * (d > 0) + d * j) / N, j / M_) for j in range(M_ + 1)] if -1e-6 <= q[0] <= 1 + 1e-6]
            if len(p) > 1: g.append(tube(p, [.0085] * len(p), 3, ROPE * .95, (0, .9, 0)))
    g += [tube([f(u, 1) for u in np.linspace(0, 1, 9)], [.018] * 9, 5, ROPE, (0, .9, 0)), tube([f(u, 0) for u in np.linspace(0, 1, 9)], [.016] * 9, 5, ROPE, (0, .9, 0))] + [xf(block((.14, .2, .03), hexc(['b8452f', '3c5fa8'][i % 2]), r=.003, sub=1), f(.12 + i * .19, .93) + A(0, 0, .05)) for i in range(5)]; return join(g)
def woodstack():
    """a cord of birch, split and dry"""
    g = []; rg = np.random.default_rng(6)
    for r in range(5):
        for i in range(9 - r % 2):
            x = -1.0 + i * .245 + (r % 2) * .12; y = .13 + r * .205; R = rg.uniform(.095, .125); c = hexc('d9d2c0') if rg.random() < .6 else hexc('8a6a48'); g += [pole((x, y, -.42 + rg.normal() * .02), (x, y, .42), R, rg.integers(99), c, 7), cut((x, y, .42), (0, 0, 1), R)]
    return join(g + [pole((s * 1.22, -.3, 0), (s * 1.18, 1.25, 0), .05, 3 + s) for s in (-1, 1)])
def chopblock():
    g = [W.stub(.36, .5, 12), tilt(join([rod((0, 0, 0), (0, .85, 0), .02, 6, PALE, (0, .7, 0)), xf(block((.2, .13, .035), IRON * 1.2, M_IRON, .008, 0, 2), (.06, .02, 0))]), -.5, .8, (.05, .53, 0))]; rg = np.random.default_rng(2); return join(g + [tilt(pole((0, 0, -.2), (0, 0, .2), .07, i, hexc('d9d2c0')), 0, rg.uniform(0, 3), (np.sin(i * 1.9) * rg.uniform(.6, 1.1), .07, np.cos(i * 1.9) * rg.uniform(.6, 1.1))) for i in range(8)])


# ------------------------------------------------------------------ burners, wolves, saints
def clamp_():
    """a stack of wood under turf that smoulders for three weeks and must never burn"""
    def sods(p):
        """turf is cut with a spade and laid like tiles: which piece, and how far from its edge"""
        r = np.linalg.norm(p[:, ::2], axis=1); up = np.arctan2(p[:, 1] / 1.75, r / 2.15) / (np.pi / 2) * 6.2 + .16 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 5); j = np.floor(up); n = np.maximum(4, np.round(19 * np.cos(np.clip((j + .5) / 6.2, 0, 1) * np.pi / 2))); u = (np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) + .5) * n + (j % 2) * .5 + j * .13; i = np.floor(u) % n
        k = np.mod(np.sin(i * 127.1 + j * 311.7) * 43758.5453, 1); e = np.minimum(np.minimum(u - np.floor(u), 1 - u + np.floor(u)) * 13 / np.maximum(n, 4) * np.maximum(r, .3) * .5, np.minimum(up - j, 1 - up + j) * .42); return k, e
    def f(p): k, e = sods(p); return smax(ell(p - A(0, 0, 0), (2.15, 1.75, 2.15)) - .05 * (fbm(p * 2.2, 3) - .4) - (.05 + .05 * k) * np.clip(e / .07, 0, 1) ** .5, -p[:, 1] - .06, .05)
    holes = [(np.sin(a) * 1.72, .62, np.cos(a) * 1.72) for a in np.linspace(.3, 6.0, 8)]
    def f2(p): d = f(p); return np.maximum(d, -np.minimum.reduce([np.linalg.norm(p - A(*h), axis=1) - .10 for h in holes] + [np.linalg.norm(p - A(0, 1.8, 0), axis=1) - .24]))
    def c(p, n): q, e = sods(p); k = turf_col(p, n, hexc('4a382a'), .75) * (.72 + .62 * q)[:, None]; k = k * (1 - .35 * (q > .74))[:, None] + hexc('8a7a42') * (.35 * (q > .74))[:, None]; o = np.clip(1.15 - e / .05, 0, 1)[:, None]; k = k * (1 - o) + hexc('33261c') * o; s = np.clip(1.2 - np.linalg.norm(p - A(0, 1.8, 0), axis=1) / .9, 0, 1)[:, None]; k = k * (1 - s) + hexc('2a2422') * s; h = np.min([np.linalg.norm(p - A(*q), axis=1) for q in holes], axis=0); w = np.clip(1.6 - h / .13, 0, 1)[:, None]; return k * (1 - w) + hexc('1d1815') * w
    g = [sculpt(f2, (-2.4, -.1, -2.4), (2.4, 2.1, 2.4), .045, c, (0, .95, 0), .16)]
    for s in (-1, 1): g.append(pole((2.05 + s * .17, -.05, 2.05 - s * .17), (.62 + s * .15, 1.98, .62 - s * .15), .035, s + 4, PALE))
    for i in range(6): t = (i + .6) / 6.4; p, q = A(2.22, -.05, 1.88) * (1 - t) + A(.77, 1.98, .47) * t, A(1.88, -.05, 2.22) * (1 - t) + A(.47, 1.98, .77) * t; g.append(pole(p, q, .022, i, PALE, 5))
    for i in range(26): a = i * .2417 + .1; g.append(pole((np.sin(a) * 2.13, -.02, np.cos(a) * 2.13), (np.sin(a) * 2.02, .32 + .06 * np.sin(i * 5), np.cos(a) * 2.02), .062, i, hexc('6a5642'), 5))
    return join(g)
def turfhut():
    """a cone of poles and turf with a door of sacking. Two people sleep in it, one at a time"""
    f = lambda p: smax(np.hypot(p[:, 0], p[:, 2]) - 1.5 * (1 - p[:, 1] / 2.75) - .06 - .10 * (fbm(p * 2.6, 3) - .5), np.maximum(-p[:, 1] - .05, p[:, 1] - 2.35), .06) * .85; door = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .42 + .14 * p[:, 1], p[:, 1] - 1.45), .5 - p[:, 2])
    g = [sculpt(lambda p: np.maximum(f(p), -door(p)), (-1.8, -.08, -1.8), (1.8, 2.5, 1.8), .07, lambda p, n: np.where((door(p) < .03)[:, None], hexc('2a2018') * np.ones((len(p), 3)), turf_col(p, n, hexc('5a4230'), .9)), (0, .95, 0), .4)]; g += [pole((np.sin(a) * .42, 2.0, np.cos(a) * .42), (-np.sin(a) * .22, 3.05 + .1 * np.sin(i * 3), -np.cos(a) * .22), .045, i, OAKY) for i, a in enumerate(np.linspace(0, 5.5, 7))]
    q = sheet(lambda u, v: np.stack([-.36 + u * .5 + .05 * v, .05 + v * 1.25, 1.36 - .55 * v + .05 * np.sin(u * 12)], 1), 9, 6, hexc('a58d62'), (0, .95, 0)); g += [both(q), pole((-.44, 0, 1.52), (-.30, 1.5, .78), .05, 30), pole((.44, 0, 1.52), (.30, 1.5, .78), .05, 31)]; return join(g)
def pitstakes():
    """stands in a hole in the ground: stakes, and what is left of the lid"""
    rg = np.random.default_rng(8); g = []
    for i in range(9): a = i * 2.4; r = .12 + .09 * i; h = rg.uniform(.9, 1.25); p = A(np.sin(a) * r, -1.75, np.cos(a) * r); g.append(pole(p, p + A(rg.normal() * .08, h, rg.normal() * .08), .055, i, PALE, 6, .006))
    for i in range(7): x = -1.5 + i * .3; g.append(tilt(pole((-1.5, 0, 0), (rg.uniform(-.7, .1), 0, 0), .03, 20 + i, hexc('8a6a48'), 5), 0, 0, (0, .06 + .02 * (i % 2), x)))
    for i in range(4): g.append(pole((-1.35 + i * .22, .10, -1.45), (-1.28 + i * .22, .08, 1.35), .028, 30 + i, hexc('94724c'), 5))
    for i in range(18): a = rg.uniform(1.9, 4.4); r = rg.uniform(.7, 1.4); g.append(ball((np.sin(a) * r, .12, np.cos(a) * r), rg.uniform(.05, .10), TURF * rg.uniform(.7, 1.2), i, squash=.4))
    return join(g)
def ridepost():
    """where two rides meet: a post, antlers, a painted crown, arrows nobody has renewed"""
    g = [beam((0, -.4, 0), (0, 2.5, 0), .2, .2, 3, OAKY), antlers((0, 2.56, .02), 1.05, 0, .1), xf(block((.26, .2, .26), OAKY * .8, r=.03, sub=1), (0, .02, 0))]
    for i, (y, a, s, w) in enumerate(((1.98, .12, 1, .95), (1.62, 2.0, -1, .8), (1.28, -.9, 1, .7))): b = join([xf(block((w, .19, .045), hexc('c4a26c') * (.9 + .1 * i), r=.008, sub=2, seed=i), (s * w * .36, 0, .12)), xf(block((.135, .135, .044), hexc('c4a26c') * (.9 + .1 * i), r=.006, sub=1), (s * w * .86, 0, .12), R=np.array([[.7071, -.7071, 0], [.7071, .7071, 0], [0, 0, 1.]])), xf(block((w * .55, .03, .01), hexc('5a4028'), r=.002, sub=1), (s * w * .36, 0, .148))]); g.append(xf(b, (0, y, 0), a))
    return join(g)
def saltlick(): return join([W.stub(.26, .55, 21), xf(boulder((.34, .24, .30), 5, .07, 0, 3, hexc('f0e4dc')), (0, .68, 0), .4), xf(boulder((.18, .12, .16), 8, .04, 0, 2, hexc('f3e9e2')), (.4, .05, .25), 1.)])
def henge(k):
    """stones from before there were kings"""
    H, X_, Z_ = [(2.6, .62, .42), (2.1, .78, .40), (1.5, .60, .5)][k]; o = A(3 + k * 7, 1, 5)
    f = lambda p: (rbox((p - A(0, H / 2 - .2, 0)) * np.stack([1 + .22 * np.clip(p[:, 1], 0, 9) / H, 1 + 0 * p[:, 1], 1 + .15 * np.clip(p[:, 1], 0, 9) / H], 1), (X_, H / 2 - .12 * k * (p[:, 0].min() < 0), Z_), .16) + .25 * np.clip(p[:, 1] - H * .72 + .35 * p[:, 0] * (1 if k != 1 else -1), 0, 1) + .22 * (fbm(p * 1.3 + o, 3) - .5) + .06 * (fbm(p * 5 + o, 2) - .5)) * .8
    def c(p, n): k_ = fbm(p * 4 + o, 4)[:, None]; b = hexc('8b8f86') * (.6 + .7 * k_); l = np.clip((fbm(p * 8 + o, 2) - .60) * 10, 0, 1)[:, None] * .7; b = b * (1 - l) + hexc('c8b860') * l; m = np.clip((n[:, 1] - .1) * 1.4 + (fbm(p * 2.2, 3) - .5) * 3 - p[:, 1] * .35 + .3, 0, 1)[:, None] * .85; return np.clip(b * (1 - m) + W.MOSSY * (.5 + .85 * fbm(p * 15, 3)[:, None]) * m, 0, 1)
    return sculpt(f, (-1.1, -.3, -.85), (1.1, H + .35, .85), .06, c, (0, .93, 0), .4)
def oratory():
    """where the kings prayed for a clean shot. Three walls, half a roof, a stag in the stone"""
    rg = np.random.default_rng(12); g = []; ST = hexc('a9a391')
    def wall(a, b, tops, th=.42):
        a, b = A(a[0], 0, a[1]), A(b[0], 0, b[1]); d = norm(b - a); n_ = np.cross(d, UP); L = np.linalg.norm(b - a); y = 0; R = np.stack([d, UP, n_], 1)
        while y < 3.4:
            h = rg.uniform(.28, .40); x = -rg.uniform(0, .25)
            while x < L - .03:
                l = rg.uniform(.4, .8); p, q = max(0, x), min(L, x + l); x += l; m = (p + q) / 2
                if q - p < .08 or y + h * .5 > tops(m / L): continue
                g.append(xf(boulder((q - p - .015, h - .012, th), int(rg.integers(1e6)), .035, .75, 1, ST * rg.uniform(.85, 1.1)), a + d * m + A(0, y + h / 2, 0), R=R))
            y += h
    wall((-2.1, -1.7), (2.1, -1.7), lambda u: 2.4 + 1.5 * (1 - abs(u * 2 - 1))); wall((-2.1, 1.5), (-2.1, -1.7), lambda u: .9 + 1.7 * u); wall((2.1, -1.7), (2.1, 1.5), lambda u: 2.4 - 1.9 * u ** .7)
    # the stag: a plate let into the wall, its picture raised
    rel = picture(1.5, 1.5, lambda d, S: [d.polygon([(S * x, S * y) for x, y in ((.26, .52), (.36, .46), (.60, .46), (.70, .36), (.75, .22), (.80, .18), (.90, .24), (.88, .29), (.80, .32), (.78, .46), (.74, .58), (.75, .88), (.70, .88), (.68, .64), (.60, .60), (.44, .60), (.40, .66), (.40, .88), (.35, .88), (.33, .66), (.28, .62))], fill=255)] + [d.line([(S * a, S * b), (S * c, S * e)], fill=255, width=int(S * .025)) for a, b, c, e in ((.77, .2, .70, .02), (.79, .2, .90, .03), (.72, .10, .62, .06), (.73, .12, .66, .14), (.86, .10, .95, .10), (.84, .13, .93, .17))] and None, 256)
    plate = lambda p: np.maximum(rbox(p - A(0, 1.75, -1.42), (.8, .8, .10), .02) - .05 * rel(p[:, 0], p[:, 1] - 1.75) * (p[:, 2] > -1.4), 0 * p[:, 0] - 9); g.append(sculpt(plate, (-.9, .85, -1.6), (.9, 2.65, -1.2), .028, lambda p, n: hexc('cfc7b0') * (.62 + .5 * fbm(p * 6, 3)[:, None]) * (1 - .35 * (1 - rel(p[:, 0], p[:, 1] - 1.75)) * (p[:, 2] > -1.35))[:, None], (0, .9, 0), .35))
    g += [xf(boulder((1.7, .5, .7), 3, .05, .5, 3, ST), (0, .25, -1.05)), xf(boulder((1.95, .16, .85), 4, .04, .4, 3, ST * 1.1), (0, .57, -1.05))] + [xf(boulder((.8 + .2 * (i % 3), .10, .7), 60 + i, .03, .8, 2, ST * .9), (-1.4 + (i % 4) * .92, .02, -.2 + (i // 4) * .75), .1 * np.sin(i)) for i in range(8)]
    g += [beam((s * 2.0, 2.35 - .2 * (s > 0), -1.5), (s * .1, 3.75, -1.5), .16, .14, 7 + s, OAKY * .8) for s in (-1, 1)] + [beam((-2.0, 2.3, 0), (-.1, 3.7, -.05), .15, .14, 9, OAKY * .8), beam((0, 3.72, -1.7), (0, 3.66, .3), .15, .14, 10, OAKY * .8)]
    g += [antlers((0, .70, -1.05), .7, .2, .1)] + [xf(join([tube([A(0, 0, 0), A(0, h, 0)], [.03, .028], 7, hexc('f0e2bf'), (0, .5, 0)), ball((0, h + .03, 0), .016, hexc('ffc25a'), i, (0, .5, 1), 1.8)]), (-.62 + i * .3, .65, -.85 + .06 * np.sin(i * 3))) for i, h in enumerate((.18, .10, .22, .07, .14))]; return join(g)
def hermithut():
    """bent hazel, bark and moss, a window with a real pane in it"""
    f = lambda p: np.maximum(np.maximum(shell(ell(p - A(0, 0, 0), (1.75, 2.15, 1.5)), .09) - .07 * (fbm(p * 2.6 + 4, 3) - .5), -p[:, 1] - .05), -np.maximum(np.maximum(np.abs(p[:, 0]) - .44, p[:, 1] - 1.5 + p[:, 0] ** 2), .3 - p[:, 2])) * .85
    def c(p, n): s = np.sin(p[:, 0] * 9 + np.sin(p[:, 1] * 4)) * .5 + .5; b = hexc('8a6f4c') * (.5 + .7 * fbm(p * A(9, 2, 9), 3)[:, None]) * (.85 + .2 * s[:, None]); m = np.clip((p[:, 1] - .9) * 1.0 + (fbm(p * 2.4 + 8, 3) - .5) * 4, 0, 1)[:, None] * .9; inn = (ell(p, (1.70, 2.08, 1.45)) < 0)[:, None]; return np.where(inn, hexc('3a2b1e') * (.7 + .5 * fbm(p * 6, 2)[:, None]), np.clip(b * (1 - m) + W.MOSSY * (.5 + .85 * fbm(p * 14, 3)[:, None]) * m, 0, 1))
    g = [sculpt(f, (-2, -.08, -1.8), (2, 2.4, 1.8), .07, c, (0, .95, 0), .45)]; g += [pole((s * .46, -.1, 1.52), (s * .28, 1.6, 1.0), .05, s + 3) for s in (-1, 1)] + [pole((-.5, 1.52, 1.12), (.5, 1.52, 1.12), .05, 9), xf(block((.5, .42, .06), OAKY, r=.01, sub=1), (1.02, 1.05, 1.02), .55), xf(block((.40, .32, .02), hexc('f0c878'), (0, .3, .9), .004, 0, 1), (1.04, 1.05, 1.06), .55), pole((-.9, 1.4, -.5), (-.92, 2.75, -.5), .12, 5, hexc('5a5048'), 8)]
    return join(g + [xf(block((.9, .08, .3), PALE * .8, r=.02, sub=2), (-1.5, .42, 1.35), .3), pole((-1.85, 0, 1.45), (-1.85, .4, 1.45), .05, 1), pole((-1.15, 0, 1.25), (-1.15, .4, 1.25), .05, 2)])


# ------------------------------------------------------------------ the way in, and the horn
def palisade():
    """three metres of split oak, pointed"""
    rg = np.random.default_rng(5); g = []
    for i in range(12): x = -1.5 + (i + .5) * .25; h = 2.35 + rg.uniform(-.12, .14); r = rg.uniform(.115, .135); g += [pole((x, -.3, 0), (x, h, rg.normal() * .02), r, i, hexc('86663f'), 7), tube([A(x, h, 0), A(x, h + .26, 0)], [r, .01], 7, PALE, (0, .9, 0))]
    return join(g + [pole((-1.5, y, -.13), (1.5, y, -.13), .055, 40 + y) for y in (.6, 1.75)])
def woodgate():
    """two oaks grown together over the road, and the king's board"""
    g = []
    for s in (-1, 1): t = np.linspace(0, 5, 22); K = np.array([(s * 2.75, -.3, 0), (s * 2.7, 1.4, 0), (s * 2.3, 2.95, .05), (s * 1.3, 3.95, 0), (s * .0, 4.3, -.05 * s), (-s * .9, 4.1, .1 * s)], float); w = np.exp(-((t[:, None] - np.arange(-1, 7)) / .62) ** 2); K = np.vstack([K[0] * 2 - K[1], K, K[-1] * 2 - K[-2]]); P = w @ K / w.sum(1)[:, None] + A(0, .05, .06) * np.sin(t * 2.3 + s)[:, None]; g.append(W.bole(P, np.interp(t, range(6), [.36, .29, .24, .19, .13, .05]), 14, W.bark_of(W.KIND['roakA'], 'roakA'), .08, 5, 1.1, 7 + s, .9))
    g = [W.join_ao(g)]; g[0].pop('ao'); g += [beam((-1.15, 3.12, .16), (1.15, 3.12, .16), .10, .05, 1, OAKY, (0, 0, 1))] + [xf(block((2.1, .23, .05), hexc('c8a872') * k, r=.01, sub=3, seed=i), (0, 2.88 - i * .24, .18)) for i, k in enumerate((1, .92, 1.05))] + [rope((s * .9, 3.0, .16), (s * .95, 4.0, 0), -.02, .02) for s in (-1, 1)] + [antlers((0, 3.32, .2), 1.25, 0, .05, 4, 3)]
    # a crown painted over the arrow that was there before
    P = np.array([[-.36, -.16], [-.42, .18], [-.2, .02], [0, .24], [.2, .02], [.42, .18], [.36, -.16]]); g += [rod(A(p[0], 2.64 + p[1], .215), A(q[0], 2.64 + q[1], .215), .024, 5, BLUE, (0, .6, 0)) for p, q in zip(P, np.roll(P, -1, 0))]; return join(g)
def hornpost():
    """a horn on a post, for whoever wants to be hunted"""
    g = [pole((0, -.4, 0), (0, 2.15, 0), .11, 4, OAKY, 8), pole((-.05, 1.95, 0), (.75, 2.02, .1), .055, 5), pole((.02, 1.45, 0), (.5, 1.98, .06), .04, 6), antlers((0, 2.2, 0), .8, .2, .1), *lash((.02, 1.95, 0), .13, (0, 1, 0))]
    h = [A(.62, 1.62, .1) + A(np.sin(a) * .30 * k, -np.cos(a) * .30 * k + .02, 0) for a, k in zip(np.linspace(-1.5, 2.4, 12), np.linspace(1.15, .8, 12))]; g += [tube(h, np.linspace(.085, .018, 12), 9, hexc('e2cfa0'), (0, .4, 0)), ring(h[0], .088, .014, h[1] - h[0], GILT, M_GILT, 12), ring(h[6], .062, .012, h[7] - h[6], GILT, M_GILT, 12), rope((.62, 1.98, .1), h[2], -.02, .01), rope((.66, 1.99, .1), h[9], -.02, .01), disc(h[0] + (h[0] - h[1]) * .02, .075, hexc('3a2c1c'), h[0] - h[1])]; return join(g)
def snare():
    """a loop of wire over a bent rod, pegged down"""
    q = np.linspace(0, 6.283, 17); g = [tube([A(np.sin(a) * .27, .055 + .02 * np.sin(a * 2), np.cos(a) * .27) for a in q], [.011] * 17, 4, hexc('b8bcc6'), (.8, .35, 0)), pole((.42, -.1, 0), (.42, .22, 0), .03, 2, PALE, 5), tube([A(.42, .19, 0), A(.33, .10, 0), A(.27, .06, 0)], [.009] * 3, 4, hexc('b8bcc6'), (.8, .35, 0)), tube([A(.42, .2, 0), A(.62, .55, -.05), A(.6, .95, -.12), A(.34, 1.16, -.14)], [.022, .019, .014, .006], 5, hexc('7a8a42'), (0, .8, 0)), rod((.34, 1.16, -.14), (.27, .07, 0), .005, 3, ROPE, (0, .9, 0))]
    return join(g + [xf(block((.16, .03, .05), TURF * (.8 + .1 * i), r=.003, sub=1), (np.sin(i * 1.7) * .2, .03, np.cos(i * 1.7) * .22), i) for i in range(5)])
def snare_shut(): return join([tube([A(np.sin(a) * .09, .12 + .1 * np.cos(a) * .4, np.cos(a) * .09) for a in np.linspace(0, 6.283, 11)], [.012] * 11, 4, hexc('b8bcc6'), (.8, .35, 0)), pole((.42, -.1, 0), (.42, .22, 0), .03, 2, PALE, 5), rod((.42, .2, 0), (.09, .13, 0), .009, 4, hexc('b8bcc6'), (.8, .35, 0)), tube([A(.42, .2, 0), A(.47, .7, 0), A(.44, 1.15, 0), A(.36, 1.5, .02)], [.022, .019, .014, .006], 5, hexc('7a8a42'), (0, .8, 0))])
def wortclump():
    """crownwort, seven of them out of one root, as they stand when the ground opens"""
    rg = np.random.default_rng(6); g = []
    for i in range(9):
        a = i * 2.4; r = .10 * np.sqrt(i) + .02; h = .62 - .05 * i + rg.uniform(-.04, .06); b = A(np.sin(a) * r, -.05, np.cos(a) * r); t = b + A(np.sin(a) * r * .9, h, np.cos(a) * r * .9); g.append(tube([b, (b + t) / 2 + A(np.sin(a) * .03, 0, 0), t], [.02, .016, .012], 5, hexc('5f7a2c'), (0, .8, 0))); d = norm(t - b)
        for k in range(6): q = k / 6 * 6.283 + i; s = norm(np.cross(d, A(.3, .1, 1))); u = s * np.cos(q) + np.cross(d, s) * np.sin(q); w = np.cross(d, u); L = .15; V = np.array([t, t + u * L * .55 + w * .045 + d * .05, t + u * L * .55 - w * .045 + d * .05, t + u * L * .62 + d * (L * 1.05)]); g.append(orient(geo(V, np.array([[0, 1, 2], [1, 3, 2]]), np.tile(norm(u * .5 + d), (4, 1)), np.array([hexc('d9640a'), hexc('f08a18'), hexc('f08a18'), hexc('ffd050')]), np.array([[0, .6, .5], [0, .6, .9], [0, .6, .9], [0, .5, 1.]])))); g[-1] = both(g[-1], .005)
        g.append(ball(t + d * .04, .04, hexc('fff0a0'), i, (0, .4, 1)))
    for i in range(7): a = i * .9; p = A(np.sin(a) * .24, 0, np.cos(a) * .24); g.append(tube([p * .3, p * .8 + A(0, .16, 0), p * 1.3 + A(0, .10, 0)], [.03, .024, .004], 4, hexc('5a7a30'), (0, .8, 0)))
    for i in range(12): a = i * 2.4; g.append(xf(boulder((.12, .07, .10), 30 + i, .02, 0, 1, EARTH), (np.sin(a) * (.22 + .02 * i), .02, np.cos(a) * (.22 + .02 * i)), a))
    return join(g)
def thrownet():
    """the Berner's net, open, two metres across, weights at the rim"""
    g = []; R = 1.05; f = lambda r, a: A(np.sin(a) * r * R, .22 * (1 - r ** 2), np.cos(a) * r * R)
    for i in range(12): g.append(tube([f(r, i * .5236) for r in (0, .33, .66, 1)], [.011] * 4, 3, ROPE, (0, .9, 0)))
    for r in (.25, .5, .75, 1): g.append(tube([f(r, a) for a in np.linspace(0, 6.283, 13)], [.011 + .006 * (r == 1)] * 13, 3, ROPE, (0, .9, 0)))
    return join(g + [ball(f(1, i * .5236), .04, IRON, i, M_IRON) for i in range(12)])


def netover():
    """the same net over somebody. It begins at the top of the head and hangs from there"""
    H, W = (0, .05, .13, .26, .38, .62, .95, 1.3, 1.62), (.05, .125, .165, .215, .37, .43, .46, .52, .63); rg = np.random.default_rng(5); ph = rg.uniform(0, 6.28, 4); g = []
    def f(a, v): r = np.interp(v, H, W) * (1 + .07 * np.sin(3 * a + ph[0]) + .05 * np.sin(5 * a + ph[1] + v * 3)); return A(np.sin(a) * r * 1.12, .06 - v - .05 * np.sin(4 * a + ph[2]) * max(0, v - 1.1), np.cos(a) * r * .92)
    for s in (-1, 1):
        for i in range(11): g.append(tube([f(i * 6.2832 / 11 + s * v * 1.25, v) for v in H], [.0085] * len(H), 3, ROPE, (0, .9, 0)))
    g.append(tube([f(a, 1.62) for a in np.linspace(0, 6.2832, 23)], [.016] * 23, 4, ROPE * .8, (0, .9, 0))); g.append(tube([f(a, .38) for a in np.linspace(0, 6.2832, 17)], [.0085] * 17, 3, ROPE, (0, .9, 0)))
    return join(g + [ball(f(i * .6283 + .2, 1.64), .04, IRON, i, M_IRON) for i in range(10)])


# ------------------------------------------------------------------ the King's Stand
def kingstand():
    """a gallery three metres up, from which kings shot deer that were driven past them. Faces +z"""
    X, Z, H = 4.6, 1.7, 2.7; g = []
    for x in np.linspace(-X, X, 5): g += [beam((x, -.4, Z), (x, H + 2.5, Z), .26, .26, x + 5, OAKY), beam((x, -.4, -Z), (x, H + 2.9, -Z), .26, .26, x + 9, OAKY), beam((x, H - .12, -Z - .1), (x, H - .12, Z + .5), .22, .24, x + 12, OAKY, (0, 1, 0))]
    for x in np.linspace(-X, X, 5)[:-1]: w = 2 * X / 4; g += [beam((x + .1, H - .95, Z), (x + .75, H - .2, Z), .15, .14, x, OAKY), beam((x + w - .1, H - .95, Z), (x + w - .75, H - .2, Z), .15, .14, x + 1, OAKY)]
    g += [xf(block((2 * X + .3, .07, .30), PALE * (.72 + .1 * (i % 3)), r=.01, jit=.006, sub=4, seed=i), (0, H + .03, -Z + .1 + i * .33)) for i in range(12)]
    g += [beam((-X, H + 1.02, Z + .06), (X, H + 1.02, Z + .06), .14, .16, 3, PALE * .8, (0, 0, 1))] + [beam((x, H, Z + .06), (x, H + 1.0, Z + .06), .09, .07, i, OAKY * 1.1) for i, x in enumerate(np.linspace(-X + .3, X - .3, 27))]
    # hangings over the rail, blue with gold crowns, three winters old
    for i in range(3):
        x = -3.0 + i * 3.0; q = sheet(lambda u, v, x=x: np.stack([x - .95 + u * 1.9, H + 1.08 - v * (1.25 + .12 * np.cos((u - .5) * 6.28)), Z + .20 + .05 * np.sin(u * 11 + i) * v], 1), 21, 12, lambda a_, b_, v_, x=x, i=i: np.where(((np.abs(v_[:, 0] - x) > .82) | (v_[:, 1] < H + .0))[:, None], GILT, BLUE * (.75 + .5 * fbm(v_ * A(5, 1, 5), 2)[:, None])), (0, .85, 0)); g += [both(q)]; P = np.array([[-.36, -.2], [-.44, .2], [-.2, .02], [0, .28], [.2, .02], [.44, .2], [.36, -.2]]); g += [rod(A(x + p[0], H + .55 + p[1], Z + .27), A(x + r[0], H + .55 + r[1], Z + .27), .028, 5, GILT, M_GILT) for p, r in zip(P, np.roll(P, -1, 0))]
    top = H + 3.7
    for s in (-1, 1): u = A(1, 0, 0) * (1 if s > 0 else -1); e = A(0, H + 2.35, s * (Z + .75)); r_ = A(0, top, 0); g.append(tiles(A(-(X + .6) * u[0], e[1], e[2]), u, norm(r_ - e), 2 * X + 1.2, float(np.linalg.norm(r_ - e)), SHINGLE, 3 + s, .26, .28, 'wood', None, .45))
    g += [ridge((-X - .6, top + .02, 0), (X + .6, top + .02, 0), .11, SHINGLE, 4)] + [antlers((x, H + 2.62, Z + .3), 1.15, 0, .15, 4, int(x * 3) + 20) for x in np.linspace(-X, X, 5)] + [barge(A(s * (X + .6), H + 2.35, q * (Z + .75)), A(s * (X + .6), top, 0), 3, .24, OAKY) for s in (-1, 1) for q in (-1, 1)]
    # his chair, still up there, and the stairs on the left
    g += [xf(block((.9, .12, .7), BLUE * .9, r=.03, sub=2), (0, H + .62, -.7)), xf(block((.9, 1.3, .12), OAKY, r=.03, sub=2), (0, H + 1.0, -1.05))] + [beam((sx * .4, H, sz), (sx * .4, H + .6, sz), .1, .1, 1, OAKY) for sx in (-1, 1) for sz in (-.45, -1.0)]
    for i in range(10): t = i / 9.; g.append(xf(block((.34, .08, 1.1), PALE * .75, r=.01, sub=2, seed=i), (-X - 2.7 + 2.5 * t, .22 + (H - .22) * t, .6)))
    return join(g + [beam((-X - 2.95, .05, .6 + s * .55), (-X - .05, H, .6 + s * .55), .2, .09, s, OAKY, (0, 0, 1)) for s in (-1, 1)])
def butt():
    """a straw boss on three legs with a painted hart; two arrows, both in the heart"""
    r = .72; g = [xf(drum((0, 0, 0), r, r, .3, STRAW_ * .85, sides=20, rows=2), R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]]))]; g[0] = join([sheet(lambda u, v: np.stack([np.sin(u * 6.283) * r, 1.15 + np.cos(u * 6.283) * r, -.15 + v * .3], 1), 21, 3, STRAW_ * .8, (0, .95, 0), closed=True)]); face = lambda v: (STRAW_ * (.7 + .4 * np.sin(np.hypot(v[:, 0], v[:, 1] - 1.15) * 60)[:, None] * .3 + .1))
    k = 5; F = [disc((0, 1.15, .15), r, STRAW_, (0, 0, 1), n=20), disc((0, 1.15, .156), r * .62, hexc('f0e6cc'), (0, 0, 1), n=20), disc((0, 1.15, .162), r * .36, hexc('b8452f'), (0, 0, 1), n=18), disc((0, 1.15, .168), r * .13, GILT, (0, 0, 1), n=12)]; del k, face
    g += F + [ring((0, 1.15, z), r + .01, .035, (0, 0, 1), ROPE, (0, .9, 0), 20) for z in (-.12, .12)] + [pole((s * .62, -.2, .12), (s * .3, 1.9, -.02), .05, 4 + s) for s in (-1, 1)] + [pole((0, -.2, -.95), (0, 1.8, -.1), .05, 7)] + [rod((x, y, .1), (x + .02, y + .02, .82), .011, 5, PALE, (0, .7, 0)) for x, y in ((.02, 1.17), (-.05, 1.12))] + [xf(block((.10, .014, .14), hexc('f0ede2'), r=.001, sub=1), (x + .02, y + .02, .76), R=R_) for x, y in ((.02, 1.17), (-.05, 1.12)) for R_ in (np.eye(3), np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]))]; return join(g)
def standrail():
    """three metres of paling along the run"""
    return join([pole((x, -.3, 0), (x, 1.25, 0), .075, x + 4) for x in (-1.5, 0, 1.5)] + [pole((-1.6, y, .06), (1.6, y + .02, .06), .05, 8 + y) for y in (.45, .95)])
def royaltent():
    """round, blue and gold, a crown on the pole. His now"""
    g = []; n = 12; R, H = 2.2, 2.1; col = lambda a_, b_, v: np.where((np.floor((np.arctan2(v[:, 0], v[:, 2]) / 6.2832 * n) % n).astype(int) % 2 == 0)[:, None], BLUE, hexc('e8d9b0')) * (.78 + .4 * fbm(v * A(3, 1, 3), 2)[:, None])
    g += [sheet(lambda u, v: np.stack([np.sin(.42 + u * 5.44) * R * (1 + .02 * np.sin(u * 75)), v * H, np.cos(.42 + u * 5.44) * R * (1 + .02 * np.sin(u * 75))], 1), 73, 4, col, (0, .85, 0)), sheet(lambda u, v: np.stack([np.sin(u * 6.2832) * (R + .35) * (1 - v) ** 1.25, H - .05 + v * 1.9, np.cos(u * 6.2832) * (R + .35) * (1 - v) ** 1.25], 1), 49, 9, col, (0, .85, 0), closed=True)]
    for q in list(g): g.append({**q, 'f': q['f'][:, ::-1].copy(), 'n': -q['n'], 'c': q['c'] * .5, 'v': q['v'] * A(.985, .995, .985)})
    for i in range(24): a = i / 24 * 6.283; t = .24; g.append(sheet(lambda u, v, a=a, i=i: np.stack([np.sin(a + (u - .5) * .26) * (R + .36), H - .05 - v * t * (1 - (2 * u - 1) ** 2 * .9), np.cos(a + (u - .5) * .26) * (R + .36)], 1), 5, 3, GILT if i % 2 else BLUE, (0, .85, 0)))
    g += [pole((0, 0, 0), (0, H + 2.5, 0), .06, 2)] + [ring((0, H + 2.15, 0), .16, .03, (0, 1, 0), GILT, M_GILT, 14)] + [rod((np.sin(a) * .16, H + 2.15, np.cos(a) * .16), (np.sin(a) * .19, H + 2.42, np.cos(a) * .19), .02, 5, GILT, M_GILT, .004) for a in np.linspace(0, 5.2, 6)] + [rope((np.sin(a) * (R + .3), H, np.cos(a) * (R + .3)), (np.sin(a) * (R + 1.5), 0, np.cos(a) * (R + 1.5)), .03, .014) for a in np.linspace(.5, 5.8, 8)] + [xf(block((.8, .1, 1.9), hexc('8a5a34'), r=.03, sub=2), (-.9, .35, -.4)), xf(block((.86, .14, 2.0), hexc('b89a70'), r=.05, sub=3), (-.9, .46, -.4))]; return join(g)

# ------------------------------------------------------------------ on the wall of the inn
def plaque(kind):
    """what hangs over the fireplace once you have earned it"""
    P = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .30 + .14 * np.clip(-p[:, 1] - .05, 0, 1) * 2.2, np.abs(p[:, 1]) - .36), np.abs(p[:, 2]) - .035) - .02; g = [sculpt(P, (-.4, -.45, -.08), (.4, .45, .08), .03, lambda p, n: hexc('6a4426') * (.6 + .7 * fbm(p * A(4, 16, 4), 3)[:, None]), (0, .55, 0), .3), xf(block((.26, .07, .02), GILT, M_GILT, .006, 0, 1), (0, -.27, .06))]
    if kind == 'boar': g += [tube([A(s * .05, -.05, .07), A(s * .17, .0, .13), A(s * .2, .14, .12), A(s * .14, .24, .08)], [.03, .027, .018, .004], 7, BONE * 1.05, (0, .35, 0)) for s in (-1, 1)] + [ring((0, -.04, .08), .055, .02, (1, 0, 0), GILT, M_GILT, 12)]
    elif kind == 'stag': g += [antlers((0, .02, .08), .92, 0, .25, 4, 2)]
    else: g += [ring((0, .02, .08), .15, .032, (0, .2, 1), hexc('7a3a26'), (0, .7, 0), 20, 7)] + [tube([A(np.sin(a) * .16, .02 + np.cos(a) * .16, .09), A(np.sin(a) * .225, .02 + np.cos(a) * .225, .10)], [.018, .002], 5, IRON * 1.4, M_IRON) for a in np.linspace(0, 5.7, 11)] + [disc((0, -.13, .125), .045, GILT, (0, 0, 1), M_GILT, 12)]
    return join(g)


def cep():
    """three brown caps, thick stalks, and one that somebody nibbled at"""
    g = []; rg = np.random.default_rng(5)
    for x, z, h, r in ((0, 0, .17, .115), (.15, .06, .11, .08), (-.10, .12, .08, .062)):
        cap = lambda p, h=h, r=r: smin(np.maximum(ell(p - A(0, h, 0), (r, r * .62, r)), h - .012 - p[:, 1]), ell(p - A(0, h - .004, 0), (r * .9, r * .2, r * .9)), .02); stalk = lambda p, h=h, r=r: ell(p - A(0, h * .38, 0), (r * .52, h * .66, r * .52)); f = lambda p: np.minimum(cap(p), stalk(p))
        g.append(xf(sculpt(f, (-r * 1.2, -.02, -r * 1.2), (r * 1.2, h + r * .8, r * 1.2), .018, lambda p, n, h=h, r=r: np.where((cap(p) < stalk(p))[:, None], np.where((n[:, 1] < -.2)[:, None], hexc('d8cf8c'), hexc('8a4f26') * (.7 + .7 * fbm(p * 12, 2))[:, None] + .10 * np.clip(1 - np.hypot(p[:, 0], p[:, 2]) / r, 0, 1)[:, None]), hexc('e6d5b0') * (.8 + .3 * fbm(p * 40, 2))[:, None]), (0, .42, 0), .6), (x, 0, z), rg.uniform(0, 6)))
    return join(g + [blade_(A(np.sin(i * 2.1) * .13, .0, np.cos(i * 2.1) * .13), A(np.sin(i * 2.1) * .27, .05, np.cos(i * 2.1) * .27), .055) for i in range(6)])
Y = A(0, 1, 0)
def blade_(a, b, w): d = norm(b - a); s = norm(np.cross(d, Y)) * w / 2; return both(sheet(lambda u, v: a + (b - a) * u[:, None] + s * ((v - .5) * 2 * np.sin(np.pi * (u * .86 + .10)))[:, None] + Y * (.03 * np.sin(u * 3.14))[:, None], 5, 3, hexc('9a6a34'), (0, .8, 0)), .002)
def dent(shape, r, d=.055, col='7c5d3f'):
    """something heavy stood here: a print in earth that is pushed up a little and runs out flat at the edge. All of it lies above the ground, or the ground would show through"""
    top = lambda p: .012 + d * np.clip((1 - np.hypot(p[:, 0], p[:, 2]) / r) * 2.6, 0, 1) ** .7 + .016 * np.exp(-(np.clip(shape(p), 0, 9) / .05) ** 2) - (d + .004) * np.clip(-shape(p) / .03, 0, 1) - .04 * np.clip((np.hypot(p[:, 0], p[:, 2]) / r - .93) * 14, 0, 1)
    rim = lambda p: r * (.80 + .20 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 3 + 1) * .6 + .12 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 7))
    return sculpt(lambda p: np.maximum(np.maximum(p[:, 1] - top(p), -p[:, 1] - .06), np.hypot(p[:, 0], p[:, 2]) - rim(p)), (-r, -.06, -r), (r, d + .06, r), .02 * max(1, r / .3), lambda p, n: hexc(col) * (.7 + .55 * fbm(p * 20, 3))[:, None] * (1 - .55 * np.clip(-shape(p) / .03, 0, 1))[:, None], (0, .6, 0), .5)
def slots(p, s=1.): q = lambda x, z: np.hypot((np.abs(p[:, 0] - x) - .042 * s) / .036, (p[:, 2] - z) / (.085 + .02 * np.sign(p[:, 2] - z)) + .25 * (np.abs(p[:, 0] - x) / .08)) * .036 * s - .036 * s; return q(0, 0)
def paws(p): m = np.hypot(p[:, 0] / 1.2, p[:, 2] + .03) - .045; return np.minimum.reduce([m] + [np.hypot(p[:, 0] - x, p[:, 2] - z) - .022 for x, z in ((-.062, .035), (-.023, .072), (.023, .072), (.062, .035))])
def slot(): return dent(lambda p: slots(p), .19, .035)
def paw(): return dent(lambda p: paws(p), .16, .03)
def signprint():
    """wet ground with the first good prints in it, and a stick somebody measured them with"""
    f = lambda p: np.minimum.reduce([slots(np.stack([(p[:, 0] - x) / 1.9, p[:, 1], (p[:, 2] - z) / 1.9], 1)) * 1.9 for x, z in ((-.26, -.30), (.22, .02), (-.20, .40))]); return join([dent(f, .85, .05, '8d6c4a'), pole((.52, .05, -.4), (.62, .08, .45), .014, 3, PALE), xf(boulder((.2, .12, .16), 3, .02, .2), (-.62, .03, .35))] + [ball((.60, .10, .1 + .1 * i), .010, hexc('d2452c'), i) for i in range(3)])
def signrub():
    """a young tree with its bark in ribbons, up to where the antlers reached"""
    t = tube([A(0, -.1, 0), A(.03, .8, .02), A(-.02, 1.7, .0), A(.05, 2.7, .04), A(.02, 3.5, .1)], [.085, .075, .065, .05, .03], 9, lambda p, n=None: 0) if False else pole((0, -.1, 0), (.06, 3.3, .05), .075, 4, hexc('7d8a62'), 9); c = t['c']; y = t['v'][:, 1]; raw = np.clip((np.sin(np.clip((y - .45) / 1.25, 0, 1) * np.pi) - .25) * 6, 0, 1)[:, None] * np.clip((t['v'][:, 2:3] - .02) * 40, 0, 1); t['c'] = c * (1 - raw) + hexc('f0cf96') * (.75 + .4 * fbm(t['v'] * A(30, 5, 30), 2)[:, None]) * raw; g = [t]
    for i in range(7): a = -.9 + i * .3; y = .6 + .13 * i; o = A(np.sin(a) * .075, y, np.cos(a) * .075); g.append(tube([o + A(0, .16, 0), o + A(np.sin(a) * .06, .02, np.cos(a) * .06), o + A(np.sin(a) * .09, -.20 - .05 * (i % 3), np.cos(a) * .10)], [.012, .010, .004], 4, hexc('8a7350'), (0, .9, 0)))
    for i in range(11): a = i * 2.4; g.append(blade_(A(np.sin(a) * .04, 2.2 + .1 * i, np.cos(a) * .04), A(np.sin(a) * .55, 2.45 + .12 * i, np.cos(a) * .55), .20)); g[-1]['c'] = g[-1]['c'] * 0 + hexc('6f9a3c') * (.8 + .05 * i)
    return join(g)
def signbed():
    """grass pressed flat in the shape of something that slept here, still warm"""
    g = []; rg = np.random.default_rng(8)
    for i in range(110): a = i * 2.39996; r = .18 + .066 * i ** .5 * 1.25; k = np.clip((r - .62) / .3, 0, 1); b = A(np.sin(a) * r * 1.25, .0, np.cos(a) * r * .8); w = a + 1.5 + rg.normal() * .25; q = blade_(b, b + A(np.sin(w) * .34, .02 + .24 * k + rg.uniform(0, .03), np.cos(w) * .34), .060); q['c'] = q['c'] * 0 + hexc('9aa258' if i % 3 else 'b8ab66') * rg.uniform(.75, 1.1); g.append(q)
    return join(g)
def signtuft():
    """a stump somebody large scratched themselves on, with hair left in the cracks"""
    f = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .26 - .12 * np.clip(.3 - p[:, 1], 0, .4) - .05 * (fbm(p * 5, 3) - .5), np.maximum(-p[:, 1] - .05, p[:, 1] - .62 - .22 * (fbm(p * 3 + 4, 2) - .5))); g = [sculpt(f, (-.5, -.05, -.5), (.5, .85, .5), .04, lambda p, n: hexc('7a5b3c') * (.5 + .9 * fbm(p * A(12, 3, 12), 3))[:, None] + hexc('5f8a3a') * .3 * np.clip(n[:, 1], 0, 1)[:, None], (0, .92, 0), .5)]; rg = np.random.default_rng(4)
    for i in range(34): a = rg.normal() * .5; y = rg.uniform(.28, .58); o = A(np.sin(a) * .27, y, np.cos(a) * .27); g.append(tube([o, o + A(np.sin(a) * .05, -.02, np.cos(a) * .05), o + A(np.sin(a) * .06 + rg.normal() * .02, -.10 - rg.uniform(0, .05), np.cos(a) * .06)], [.004, .004, .001], 3, hexc('3a2c22' if i % 3 else '8a7a62'), (0, .9, 0)))
    return join(g)
def fish_trout(): from wild import fish; return fish('trout')
HUGE = {'kingoak', 'kennels', 'lodgehut', 'kingstand', 'royaltent', 'oratory', 'clamp', 'hermithut', 'woodgate', 'highseat', 'highseat_down', 'turfhut', 'settmouth'}
SMALL = {'cep', 'slot', 'paw', 'signprint', 'signrub', 'signbed', 'signtuft', 'fish_trout', 'snare', 'snare_shut', 'wortclump', 'thrownet', 'netover', 'logpeg', 'saltlick', 'plaque_boar', 'plaque_stag', 'plaque_hound', 'antlerheap'}
def perchlimb():
    """the low branch somebody has been sitting on since yesterday. It belongs to the oak in the hollow: origin = the foot of the tree"""
    K = W.KIND['roakA']; bark = W.bark_of(K, 'roakA'); rg = np.random.default_rng(4); P = np.array([(.12, 2.70, .10), (-.12, 2.94, .52), (-.46, 3.04, .90), (-.95, 3.045, 1.07), (-1.5, 3.10, 1.16), (-2.05, 3.34, 1.18), (-2.5, 3.66, 1.08), (-2.8, 3.98, 1.0)]); R = np.array([.27, .205, .165, .15, .125, .095, .06, .03])
    t = np.linspace(0, 7, 22); Q = np.stack([np.interp(t, range(8), P[:, j]) for j in range(3)], 1); Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4; m = tube(list(Q), list(np.interp(t, range(8), R) * (1 + .10 * np.sin(t * 5.1) * (t > 1))), 10, lambda v: bark(v) * (1 - .6 * k_(v)) + hexc('60762f') * (.5 + .9 * fbm(v * 13, 3)[:, None]) * .6 * k_(v)); parts, tips = [m], [P[-2], P[-1], P[-1] + A(-.2, .2, 0)]
    for o, d, L in ((P[4], A(-.2, .5, .9), .8), (P[5], A(-.5, .1, .85), .9), (P[5], A(-.3, .8, -.6), .8), (P[2], A(.1, -.15, .9), .45), (P[6], A(-.7, .5, .5), .6)): d = norm(d); q = [o, o + d * L * .5 + A(0, .05, 0), o + d * L + A(0, .16, 0)]; parts.append(tube(q, [.045, .03, .010], 5, lambda v: bark(v))); tips += [q[1], q[2], q[2] + d * .15] if L > .5 else []
    parts.append(tube([P[3] + A(.12, .16, -.02), P[3] + A(.12, .02, .17), P[3] + A(.12, -.16, .02), P[3] + A(.12, -.02, -.17), P[3] + A(.12, .16, -.02)], [.013] * 5, 5, ROPE, (0, .9, 0))); parts.append(tube([P[3] + A(.12, -.1, .15), P[3] + A(.13, -.5, .19), P[3] + A(.10, -.86, .18)], [.011] * 3, 4, ROPE, (0, .9, 0)))
    T = np.array(tips); n = 95; b = T[rg.integers(0, len(T), n)]; d = norm(rg.normal(size=(n, 3)) + A(0, .25, 0)); C = b + d * rg.uniform(.1, 1, (n, 1)) * .42; c = A(-2.4, 3.6, 1.1); g = W.canopy(C, norm((C - c) + d * .5), .62, rg, K['pal'], c, 2.); g['ao'] = np.repeat(np.clip(.45 + .5 * np.linalg.norm(C - c, axis=1), .4, 1), 4); return {'': W.join_ao(parts), '_leaf': g}
def k_(v): return np.clip((fbm(v * 2.4 + 5, 3)[:, None] - .42) * 5, 0, 1)

LIST = dict(perchlimb=perchlimb, cep=cep, slot=slot, paw=paw, signprint=signprint, signrub=signrub, signbed=signbed, signtuft=signtuft, fish_trout=fish_trout, kingoak=kingoak, lograck=lograck, rolllog=rolllog, logpeg=logpeg, highseat=highseat, highseat_down=highseat_down, kennels=kennels, kennelshut=kennelshut, kennelopen=kennelopen, lodgehut=lodgehut, hides=hides, antlerheap=antlerheap, toils=toils, woodstack=woodstack, chopblock=chopblock, clamp=clamp_, turfhut=turfhut, pitstakes=pitstakes, ridepost=ridepost, saltlick=saltlick, henge0=lambda: henge(0), henge1=lambda: henge(1), henge2=lambda: henge(2), oratory=oratory, hermithut=hermithut, palisade=palisade, woodgate=woodgate, hornpost=hornpost, snare=snare, snare_shut=snare_shut, wortclump=wortclump, thrownet=thrownet, netover=netover, kingstand=kingstand, butt=butt, standrail=standrail, royaltent=royaltent, plaque_boar=lambda: plaque('boar'), plaque_stag=lambda: plaque('stag'), plaque_hound=lambda: plaque('hound'))
