"""The Sett: tunnels badgers dug and people made bigger. Pieces of three metres like the Undercroft's, laid out in src/sim/lands/sett.ts. Walls towards the player are knee high.   used by woods.py"""
from build import *
from kit import sculpt, smin, smax, ell, rbox, seg
from wild import tilt
from lodge import pole, lash, rope, antlers, both, cut, EARTH, PALE, OAKY, ROPE, BONE, TURF, STRAW_, BLUE, GILT, M_GILT
import timber as W

CLAYEY, ROOTY = hexc('7d5638'), hexc('a98a5c')
def soil(p, k=1., o=0.):
    b = CLAYEY * (.46 + .85 * fbm(p * 5 + o, 4)[:, None]) * k; s = np.clip((fbm(p * 3.1 + o + 9, 2) - .62) * 14, 0, 1)[:, None]; w = np.clip((fbm(p * A(1.2, 6, 1.2) + o + 4, 2) - .60) * 8, 0, 1)[:, None] * .5; return np.clip(b * (1 - s * .7) + hexc('9a927e') * (.8 + .3 * fbm(p * 11, 2)[:, None]) * s * .7 - w * .04, 0, 1)
def root(pts, r, seed=0, col=ROOTY):
    pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, len(pts) * 3 - 2); rg = np.random.default_rng(seed); w = np.exp(-((t[:, None] - np.arange(-1, len(pts) + 1)) / .6) ** 2); K = np.vstack([pts[0] * 2 - pts[1], pts, pts[-1] * 2 - pts[-2]]); P = w @ K / w.sum(1)[:, None] + rg.normal(size=(len(t), 3)) * min(r * .3, .02); g = tube(list(P), list(np.linspace(r, r * .22, len(t))), 6, col, (0, .9, 0)); g['c'] = np.clip(g['c'] * (.5 + .9 * fbm(g['v'] * 12 + seed, 3)[:, None]), 0, 1); return g


def plan():
    """which three metre squares are open, read from the plan the game uses"""
    import re, os; t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/sim/lands/sett.ts')).read(); return [r for r in re.findall(r"^  '([#.]+)',$", t, re.M)]
def sfloor():
    """trodden earth, one piece for the whole sett: lighter where people walk, wet and dark along the walls. No tiles, so nothing shows where one ends"""
    P = plan(); X0, Z0, C, n = -30., -28.5, 3., 10; q = C / n; ok = np.array([[ch == '.' for ch in r] for r in P]); H_, W_ = ok.shape; fine = np.kron(ok, np.ones((n, n), bool)); big = fine.copy()
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): big |= np.roll(fine, d, (0, 1))
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    wall = distance_transform_edt(fine) * q; vz, vx = np.mgrid[0:H_ * n + 1, 0:W_ * n + 1]; use = np.zeros(vx.shape, bool); J, I = np.nonzero(big)
    for a, b in ((0, 0), (0, 1), (1, 0), (1, 1)): use[J + a, I + b] = True
    idx = np.full(use.shape, -1); idx[use] = np.arange(use.sum()); x = X0 + vx[use] * q; z = Z0 + vz[use] * q; pad = np.pad(wall, 1, mode='edge'); w4 = (pad[:-1, :-1] + pad[1:, :-1] + pad[:-1, 1:] + pad[1:, 1:]) / 4; far = w4[use]; p = np.stack([x, x * 0, z], 1)
    y = .05 * (fbm(p * .8, 3) - .5) + .035 * (fbm(p * 2.6 + 7, 2) - .5) + .10 * np.clip(1 - far / .7, 0, 1) ** 2 - .012; v = np.stack([x, y, z], 1)
    walk = np.clip(far / 1.5, 0, 1); mott = fbm(p * .55 + 31, 4); fine_ = fbm(p * 2.3 + 11, 3); wet = np.clip((fbm(p * .9 + 77, 3) - .66) * 7, 0, 1) * np.clip(far / .8, 0, 1)
    # large strong noise looks like sun through leaves, and there is no sun down here
    c = hexc('4d3b2a') * (.70 + .56 * fine_)[:, None]; dry = hexc('6f573e') * (.76 + .46 * fine_)[:, None]; k = np.clip(walk * .72 + (mott - .5) * .9, 0, 1)[:, None]; c = c * (1 - k) + dry * k; c = c * (1 - .20 * wet)[:, None]; c = c * (.66 + .34 * np.clip(far / .9, 0, 1))[:, None]
    f = np.concatenate([np.stack([idx[J, I], idx[J + 1, I], idx[J + 1, I + 1]], 1), np.stack([idx[J, I], idx[J + 1, I + 1], idx[J, I + 1]], 1)]); nrm = smooth_normals(v, f); m = np.zeros((len(v), 3)); m[:, 1] = .95 - .4 * wet; g = dict(v=v, n=nrm, c=np.clip(c, 0, 1), m=m, f=f); g['ao'] = .70 + .30 * np.clip(far / 1.1, 0, 1) ** .8; return g  # its own shade: baking lays a plane at height 0 and takes every dip for a hole
def splanks():
    """boards over a wet place"""
    rg = np.random.default_rng(21); return join([xf(block((1.5 + rg.uniform(-.12, .12), .045, .25), OAKY * k, r=.012, jit=.012, sub=3, seed=i), (rg.uniform(-.08, .08), .055, -1.35 + i * .3), rg.uniform(-.06, .06)) for i, k in enumerate((.72, .95, .8, 1., .7, .9, .78, 1., .85, .7)) if i != 6] + [xf(block((.13, .05, 3.1), OAKY * .6, r=.01, sub=2), (x, .02, 0)) for x in (-.55, .55)])
def sstones(kind=0):
    rg = np.random.default_rng(40 + kind); return join([xf(boulder((rg.uniform(.07, .2), .07, rg.uniform(.07, .17)), int(rg.integers(99)), .02, .2, 1, hexc('8c826f') * rg.uniform(.8, 1.1)), (rg.normal() * .5, .012, rg.normal() * .5), rg.uniform(0, 3)) for i in range(7)])
def sroots():
    """the oaks above reach all the way down here"""
    return join([root([(-1.5, .0, -.9), (-.6, .06, -.4), (.3, .05, -.5), (1.5, -.04, .3)], .06, 1), root([(-.6, .05, -.4), (-.2, .05, .5), (-.4, -.03, 1.4)], .045, 2), root([(.3, .05, -.5), (.7, .03, -1.4)], .04, 3)])
H = 2.9
def swall(kind):
    """earth held back by props and boards, roots of the oaks above hanging out of it. 1 = a hollow with somebody's things, 2 = more root than earth"""
    o = 31. * kind + 3; hol = lambda p: ell(p - A(-.1, 1.15, .05), (.72, .52, .52)); base = lambda p: -(p[:, 2] + .12 - .20 * (fbm(np.stack([p[:, 0] * 1.1, p[:, 1] * 1.1, p[:, 0] * 0 + o], 1), 3) - .5) * np.clip(1.5 - np.abs(p[:, 0]), .15, 1) - .05 * (fbm(p * 5 + o, 2) - .5) + .16 * np.clip(p[:, 1] - 2.0, 0, 1))
    f = lambda p: np.maximum(np.maximum(-base(p) * .85 if kind != 1 else smax(-base(p), -hol(p), .08) * .85, np.abs(p[:, 0]) - 1.53), np.maximum(p[:, 1] - H - .1, -p[:, 1] - .06)); g = [sculpt(f, (-1.56, -.08, -.62), (1.56, H + .14, .22), .075, lambda p, n: soil(p, .62 + .16 * np.clip(p[:, 1:2], 0, 3), o) * (1 - .55 * (hol(p) < .06)[:, None] * (kind == 1)), (0, .95, 0), .30)]; g[0]['v'] = g[0]['v'][:]; rg = np.random.default_rng(70 + kind)
    if kind == 0: g += [pole((s * 1.18, -.1, .12), (s * 1.08, 2.7, .06), .105, 3 + s) for s in (-1, 1)] + [pole((-1.42, 2.72, .08), (1.42, 2.78, .08), .11, 9)] + [xf(block((2.3, .24, .05), OAKY * k, r=.012, jit=.012, sub=3, seed=i), (0, 1.6 + i * .3, .0), 0) for i, k in enumerate((.8, 1., .7))]
    if kind == 1: g += [pole((-1.25, -.1, .14), (-1.18, 2.8, .06), .10, 5), pole((-1.4, 2.66, .08), (1.2, 2.82, .08), .10, 6), xf(block((1.2, .05, .4), OAKY, r=.01, sub=2), (-.1, .72, -.06)), xf(ball((0, 0, 0), .11, hexc('9a5a3a'), 1, squash=1.2), (-.42, .86, -.06)), xf(ball((0, 0, 0), .085, hexc('c9b48a'), 2, squash=.9), (-.18, .83, -.02)), *[tube([A(.16 + i * .1, .75, -.05), A(.16 + i * .1, .75 + h, -.05)], [.035, .032], 7, hexc('f0e2bf'), (0, .5, 0)) for i, h in enumerate((.14, .22, .09))]] + [ball((.16 + i * .1, .77 + h, -.05), .018, hexc('ffc25a'), i, (0, .5, 1), 1.8) for i, h in enumerate((.14, .22, .09))]
    n = [4, 3, 8][kind]
    for i in range(n): x = rg.uniform(-1.3, 1.3); y = rg.uniform(2.1, 2.85); L = rg.uniform(.5, 1.0) if kind < 2 else rg.uniform(.9, 2.3); g.append(root([(x, y + .2, -.2), (x + rg.normal() * .1, y - L * .1, .10), (x + rg.normal() * .25, y - L * .5, .16), (x + rg.normal() * .3, y - L, .08)], rg.uniform(.03, .055) * (1.5 if kind == 2 else 1), int(rg.integers(99))))
    if kind == 2: g += [root([(-1.5, 1.9, -.05), (-.5, 1.5, .16), (.5, 1.75, .14), (1.5, 1.2, -.02)], .13, 4), root([(-.3, 3.0, -.1), (-.5, 2.1, .16), (-.2, 1.2, .18), (-.7, .0, .12)], .15, 5), root([(1.5, .5, -.05), (.7, .7, .14), (.2, .2, .14), (.0, -.1, .2)], .10, 6)]
    for i in range(5): x = rg.uniform(-1.4, 1.4); g.append(xf(boulder((rg.uniform(.16, .4), rg.uniform(.12, .3), .2), int(rg.integers(99)), .04, .1, 2, hexc('8c826f')), (x, rg.uniform(.05, .9) if rg.random() < .7 else rg.uniform(1, 2.4), .02), rg.uniform(-.3, .3)))
    # the turf above shows as a pale lip
    v = g[0]['v']; l = np.clip((v[:, 1] - H + .1) * 7, 0, 1)[:, None]; g[0]['c'] = g[0]['c'] * (1 - l) + TURF * .7 * l; return join(g)
def slow():
    """the near side: a bank of earth as high as a knee, so that you can see over it. Looks towards -z"""
    f = lambda p: np.maximum(np.maximum(-(p[:, 2] - .02 - .10 * (fbm(p * 1.6, 2) - .5)), p[:, 1] - .46 - .20 * (fbm(np.stack([p[:, 0] * 1.4, p[:, 2] * 1.4, p[:, 0] * 0], 1), 3) - .5)), np.maximum(np.abs(p[:, 0]) - 1.53, np.maximum(p[:, 2] - 1.55, -p[:, 1] - .06))) * .85; g = [sculpt(f, (-1.56, -.08, -.12), (1.56, .72, 1.58), .085, lambda p, n: soil(p, .55, 7) * (1 - .82 * np.clip((p[:, 2:3] - .25) / .8, 0, 1)), (0, .95, 0), .28)]; rg = np.random.default_rng(9)
    for i in range(5): g.append(xf(boulder((rg.uniform(.2, .45), rg.uniform(.16, .3), .24), 40 + i, .04, .3, 2, hexc('8c826f')), (-1.3 + i * .62 + rg.uniform(-.1, .1), rg.uniform(.08, .3), .04), rg.uniform(-.3, .3)))
    return join(g + [root([(-1.4, .5, .3), (-.7, .52, .06), (-.6, .2, -.02), (-.9, -.02, -.12)], .05, 3)])
def spost(): return join([pole((0, -.1, 0), (0, 2.8, 0), .17, 4, OAKY, 9), pole((-.5, 2.76, 0), (.5, 2.80, 0), .12, 5), *lash((0, 2.6, 0), .19), xf(boulder((.5, .16, .5), 4, .05, .2, 2, hexc('8c826f')), (0, .03, 0))])
def spillar():
    """the foot of an oak seen from below: roots come down through the roof and into the floor"""
    g = []; rg = np.random.default_rng(11)
    for i in range(7): a = i * .898 + .2; g.append(root([(np.sin(a) * .95, 3.1, np.cos(a) * .95), (np.sin(a + .4) * .42, 2.3, np.cos(a + .4) * .42), (np.sin(a + .9) * .24, 1.4, np.cos(a + .9) * .24), (np.sin(a + 1.3) * .36, .5, np.cos(a + 1.3) * .36), (np.sin(a + 1.5) * .92, -.08, np.cos(a + 1.5) * .92)], rg.uniform(.13, .20), i, hexc('8f7148')))
    core = lambda p: smax(np.hypot(p[:, 0], p[:, 2]) - .30 - .28 * np.clip(p[:, 1] - 2.1, 0, 1) - .22 * np.clip(.6 - p[:, 1], 0, 1) - .1 * (fbm(p * 3, 3) - .5), np.maximum(-p[:, 1] - .05, p[:, 1] - 3.05), .05) * .8; return join([sculpt(core, (-.95, -.06, -.95), (.95, 3.1, .95), .07, lambda p, n: soil(p, .75, 3), (0, .95, 0), .3)] + g)
def sramp():
    """up to the wood, daylight at the top"""
    g = [xf(block((2.7 - .05 * i, .13, .30), OAKY * (.8 + .08 * (i % 3)), r=.02, jit=.015, sub=3, seed=i), (0, .06 + i * .20, -.5 + i * .46)) for i in range(7)] + [xf(boulder((2.9, .30 + .2 * i, .5), 50 + i, .06, .1, 3, CLAYEY * .8), (0, -.04 + i * .10, -.3 + i * .46)) for i in range(7)]
    for s in (-1, 1): g += [pole((s * 1.45, -.1, -.5), (s * 1.38, 2.7, -.5), .13, 5 + s)]
    return join(g + [pole((-1.7, 2.7, -.5), (1.7, 2.75, -.5), .14, 9), antlers((0, 2.72, -.36), .9, 0, .2)] + [xf(boulder((.6, 1.0 + .24 * i, .7), 70 + i + s * 9, .1, .2, 2, CLAYEY * .8), (s * 1.7, .4 + i * .12, -.1 + i * .62)) for s in (-1, 1) for i in range(5)])
def settmouth():
    """an oak went over and took the roof of the hill with it. They put a door frame in the hole. Faces +z"""
    hill = lambda p: smax(ell(p - A(0, -.5, -1.2), (4.6, 3.1, 3.4)) - .30 * (fbm(p * .8 + 3, 3) - .5) - .08 * (fbm(p * 3, 2) - .5), -p[:, 1] - .1, .1); door = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - 1.02, p[:, 1] - 2.02 + .25 * p[:, 0] ** 2), .2 - p[:, 2]); f = lambda p: smax(hill(p), -door(p), .10) * .85
    def c(p, n): k = np.clip((n[:, 1] - .30) * 2.6 + (fbm(p * 1.5 + 3, 3) - .5) * 2.4, 0, 1)[:, None]; b = soil(p, .85, 1) * (1 - k) + TURF * (.45 + .9 * fbm(p * 11, 3)[:, None]) * k; d = np.clip(.35 - door(p), 0, 1)[:, None] * 2.4; return np.clip(b * np.clip(1 - d * .75, .06, 1), 0, 1)
    g = [sculpt(f, (-4.9, -.12, -4.8), (4.9, 3.0, 2.6), .13, c, (0, .95, 0), .4)]; g += [pole((s * 1.12, -.2, 1.55), (s * 1.0, 2.15, 1.25), .15, 4 + s, OAKY, 9) for s in (-1, 1)] + [pole((-1.55, 2.18, 1.28), (1.55, 2.24, 1.28), .17, 8, OAKY, 9), antlers((.1, 2.4, 1.36), 1.2, 0, .15)]
    for i in range(12): a = -1.3 + i * .24; x = a * 1.35; g.append(root([(x, 2.7 + .25 * np.cos(a), .6), (x * 1.05, 2.5, 1.25), (x * 1.1 + .1 * np.sin(i * 3), 1.95 - .4 * abs(np.sin(i * 2)), 1.5), (x * 1.12, 1.35 - .5 * abs(np.sin(i * 1.7)), 1.45)], .07 + .03 * np.sin(i * 5) ** 2, i))
    g += [xf(W.fallen(5.6, .46, 12), (2.2, 2.05, -1.0), 2.75)]; g += [xf(boulder((rg_, .4, .5), 60 + i, .08, .7, 2), (s * (1.6 + .5 * i), .08, 1.7 - .35 * i), i) for s in (-1, 1) for i, rg_ in enumerate((.6, .8, .5))]; return join(g)
def slamp():
    """a tin lantern on an iron hook"""
    g = [rod((0, .62, -.28), (0, .66, .02), .016), rod((0, .66, .02), (0, .50, .04), .01), ring((0, .46, .04), .04, .01, (0, 0, 1)), xf(block((.18, .03, .18), IRON, M_IRON, .01, 0, 1), (0, .06, .04)), xf(block((.18, .04, .18), IRON, M_IRON, .01, 0, 1), (0, .34, .04)), xf(block((.10, .06, .10), IRON, M_IRON, .01, 0, 1), (0, .39, .04)), xf(block((.115, .20, .115), hexc('ffc56a'), (0, .4, 1.), .02, 0, 1), (0, .20, .04))]; return join(g + [rod((sx * .078, .06, .04 + sz * .078), (sx * .078, .34, .04 + sz * .078), .010, 4) for sx in (-1, 1) for sz in (-1, 1)])
def bunks():
    """two beds, one over the other, out of poles and sacking"""
    g = [pole((x, -.1, z), (x, 1.75, z), .055, 3 + x + z) for x in (-.95, .95) for z in (-.42, .42)]
    for y in (.34, 1.16): g += [pole((-1.0, y, z), (1.0, y, z), .045, 9 + y + z) for z in (-.42, .42)] + [both(sheet(lambda u, v, y=y: np.stack([-.92 + u * 1.84, y + .02 - .10 * np.sin(v * 3.14) * np.sin(u * 3.14) ** .5, -.40 + v * .8], 1), 9, 6, hexc('a58d62'), (0, .95, 0))), xf(block((.42, .12, .6), hexc('cbb98c'), r=.05, sub=3), (-.66, y + .04, 0)), xf(block((1.0, .10, .78), hexc('5f7a46') if y < 1 else hexc('8a4a34'), r=.04, jit=.025, sub=4), (.32, y + .02, .02))]
    return join(g)
def bowrack():
    """nine longbows and room for ten"""
    g = [pole((s * 1.2, -.1, 0), (s * 1.15, 1.9, -.1), .055, 3 + s) for s in (-1, 1)] + [pole((-1.3, y, z), (1.3, y, z), .04, 6 + y) for y, z in ((.35, .10), (1.35, .0))]
    for i in range(9): x = -1.02 + i * .23 + (.12 if i > 5 else 0); t = np.linspace(-1, 1, 7); g += [tube([A(x + .02 * np.sin(i), .95 + .86 * q, .16 - .06 * q - .12 * q * q) for q in t], .021 * (1.1 - .75 * np.abs(t)), 5, hexc(['c89a58', 'a8763c', 'd8b070'][i % 3]), (0, .5, 0)), rod((x, .09, .10), (x, 1.81, -.02), .004, 3, hexc('e8dcc0'), (0, .9, 0))]
    return join(g + [xf(drum((0, 0, 0), .13, .16, .42, hexc('7a4e2c')), (1.62, 0, .15))] + [rod((1.62 + .07 * np.sin(i * 2.4), .1, .15 + .07 * np.cos(i * 2.4)), (1.62 + .10 * np.sin(i * 2.4), .78, .15 + .10 * np.cos(i * 2.4)), .008, 4, PALE, (0, .7, 0)) for i in range(8)] + [xf(block((.05, .12, .012), hexc('d8d2c0'), r=.002, sub=1), (1.62 + .095 * np.sin(i * 2.4), .72, .15 + .095 * np.cos(i * 2.4)), i) for i in range(8)])
def maptable():
    """a door on two barrels, a map of the wood cut into it, pins for everybody who comes through"""
    g = [xf(block((2.0, .09, 1.05), OAKY * 1.1, r=.02, jit=.01, sub=4), (0, .82, 0)), beam((-.85, .77, -.48), (-.85, .77, .48), .12, .06, 1, OAKY * .8, (0, 1, 0)), beam((.85, .77, -.48), (.85, .77, .48), .12, .06, 2, OAKY * .8, (0, 1, 0))]
    for s in (-1, 1): g += [join([sheet(lambda u, v, s=s: np.stack([s * .62 + np.sin(u * 6.283) * (.27 + .06 * np.sin(v * 3.14)), v * .74, np.cos(u * 6.283) * (.27 + .06 * np.sin(v * 3.14))], 1), 15, 7, hexc('7a5434'), (0, .85, 0), closed=True)] + [ring((s * .62, y, 0), .315, .018) for y in (.16, .58)])]
    rg = np.random.default_rng(7); W_ = [(-.8, .3), (-.4, .1), (-.1, .16), (.3, -.08), (.8, -.2)]; g += [rod((a[0], .872, a[1]), (b[0], .872, b[1]), .012, 4, hexc('4a3220'), (0, .9, 0)) for a, b in zip(W_, W_[1:])] + [rod((-.1, .872, .16), (-.2, .872, .45), .010, 4, hexc('4a3220'), (0, .9, 0)), rod((.3, .872, -.08), (.42, .872, .4), .010, 4, hexc('4a3220'), (0, .9, 0)), rod((-.4, .872, .1), (-.5, .872, -.42), .010, 4, hexc('4a3220'), (0, .9, 0))]
    for i in range(11): x, z = rg.uniform(-.85, .85), rg.uniform(-.42, .42); g += [rod((x, .86, z), (x + .01, 1.0, z), .008, 4, IRON), ball((x + .01, 1.01, z), .022, hexc(['b8452f', '3c5fa8', 'd8a13c'][i % 3]), i)]
    return join(g + [xf(tilt(rod((0, 0, 0), (0, .3, 0), .012, 5, IRON), 0, .1, (0, 0, 0)), (.5, .86, .2)), tube([A(-.7, .87, -.3), A(-.7, 1.02, -.3)], [.04, .036], 7, hexc('f0e2bf'), (0, .5, 0)), ball((-.7, 1.05, -.3), .02, hexc('ffc25a'), 1, (0, .5, 1), 1.8)])
def smokerack():
    """haunches of the king's deer over a cold fire. The whole village eats off this"""
    g = [pole((s * 1.0, -.1, z), (s * .86, 2.0, z * .3), .055, 3 + s + z) for s in (-1, 1) for z in (-.5, .5)] + [pole((-1.1, 1.92, 0), (1.1, 1.95, 0), .05, 9), pole((-.98, 1.3, 0), (.98, 1.32, 0), .04, 10)]
    for i in range(6): x = -.72 + i * .29; y = 1.90 if i % 2 else 1.29; m = lambda p: smin(ell(p - A(0, -.42, 0), (.115, .17, .09)), seg(p, A(0, -.30, 0), A(.01, -.10, 0), .05, .03), .06); g += [rod((x, y, 0), (x, y - .12, 0), .006, 3, ROPE, (0, .9, 0)), xf(sculpt(m, (-.16, -.64, -.13), (.16, -.04, .13), .03, lambda p, n: hexc('7a3a24') * (.7 + .6 * fbm(p * 9, 2)[:, None]), (0, .6, 0), .5), (x, y - .02, 0), i * 1.1)]
    return join(g + [xf(boulder((.26, .18, .24), 20 + i, .05, .1, 1), (np.sin(i * .9) * .5, .05, np.cos(i * .9) * .42), i) for i in range(7)] + [ball((np.sin(i * 2.4) * .06 * i ** .5 * 2, .05, np.cos(i * 2.4) * .06 * i ** .5 * 2), .06, hexc('2f2926'), i) for i in range(9)])
def shorn():
    """the keepers' own horn, the second one. Whoever blows this calls everybody off"""
    h = [A(np.sin(a) * .30 * k, .30 - np.cos(a) * .28 * k, .1) for a, k in zip(np.linspace(-1.2, 1.15, 12), np.linspace(1.2, .8, 12))]; return join([tube(h, np.linspace(.09, .018, 12), 9, hexc('4a3a34'), (0, .3, 0)), ring(h[0], .093, .016, h[1] - h[0], hexc('c8ccd4'), (.9, .25, 0), 12), ring(h[4], .075, .013, h[5] - h[4], hexc('c8ccd4'), (.9, .25, 0), 12), ring(h[8], .05, .012, h[9] - h[8], hexc('c8ccd4'), (.9, .25, 0), 12), disc(h[0] + (h[0] - h[1]) * .02, .08, hexc('1c1614'), h[0] - h[1])])
def badger():
    """asleep on straw, nose on its paws, and the only one in here with a right to be"""
    body = lambda p: smin(ell(p - A(-.05, .15, 0), (.33, .17, .21)), ell(p - A(.18, .13, .03), (.17, .13, .15)), .10); head = lambda p: smin(ell(p - A(.38, .105, .08), (.13, .085, .092)), seg(p, A(.45, .08, .10), A(.60, .05, .125), .052, .03), .05)
    paws_ = lambda p: np.minimum(seg(p, A(.22, .04, .17), A(.44, .035, .22), .04, .035), seg(p, A(.24, .04, -.06), A(.46, .035, -.02), .04, .035)); f = lambda p: smin(smin(body(p), head(p), .05), smin(paws_(p), seg(p, A(-.34, .12, -.02), A(-.50, .06, -.07), .05, .03), .03), .03)
    def c(p, n):
        fur = hexc('8f8b82') * (.45 + .95 * fbm(p * A(7, 26, 26), 3)[:, None]) * np.clip(.55 + p[:, 1:2] * 2.2, .5, 1.1); h = np.clip((p[:, 0] - .27) * 14, 0, 1)[:, None]; mid = np.abs(p[:, 2] - .08 - .17 * (p[:, 0] - .38)); s = ((mid < .024) | (mid > .066))[:, None] & (p[:, 1:2] > .02); black = hexc('17151a'); g = fur * (1 - h) + np.where(s, hexc('f2eee2'), black) * h; q = ((paws_(p) < .008) & (p[:, 0] < .47))[:, None]; g = np.where(q & (h < .6), black * 1.3, g); return np.where((p[:, 0:1] > .60), black * .6, g)
    return join([sculpt(f, (-.6, -.02, -.3), (.7, .36, .36), .014, c, (0, .95, 0), .24)] + [ball((.33, .185, .08 + s * .075), .024, hexc('f2eee2'), 1) for s in (-1, 1)] + [ball((.335, .185, .08 + s * .075), .014, hexc('17151a'), 1) for s in (-1, 1)] + [xf(block((rl, .012, .02), STRAW_ * k, r=.003, sub=1), (x, .012 + i * .0006, z), a) for i, (x, z, a, rl, k) in enumerate([(np.sin(i * 2.4) * .5 * (i % 7) / 7 + .05, np.cos(i * 2.4) * .42 * (i % 7) / 7 + .03, i * 1.9, .3 + .16 * (i % 3), .5 + .12 * (i % 5)) for i in range(64)])])
LIST = dict(sfloor=sfloor, splanks=splanks, sstones=sstones, sroots=sroots, swall0=lambda: swall(0), swall1=lambda: swall(1), swall2=lambda: swall(2), slow=slow, spost=spost, spillar=spillar, sramp=sramp, settmouth=settmouth, slamp=slamp, bunks=bunks, bowrack=bowrack, maptable=maptable, smokerack=smokerack, shorn=shorn, badger=badger)
