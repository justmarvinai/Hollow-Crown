"""What stands in the Upper Fields: Sixpenny's row, the tithe barn whole and burnt, Pask's Mill, the Chapel of Ease, the way down under it, graves, a scale for sheaves.   used by fields.py"""
from build import *
from town import PL, shell, saddle, verges, lantern, sack, bench_, tub
from wild import blade, tilt
from acre import sheaves
from world import crown_mark

EAR, OLD, SOOT, CHAR = hexc('e8c466'), hexc('c6b795'), hexc('2a2522'), hexc('241c18')


def shield(at, s=1., ry=0.):
    """the Crown's sign, painted on wood"""
    sh = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .46, p[:, 1] - .5), np.hypot(np.abs(p[:, 0]) + .26, np.minimum(p[:, 1] - .05, 0)) - .74); mark = lambda p: crown_mark(p[:, 0], p[:, 1] - .06, .3)
    return xf(sculpt(lambda p: np.maximum(sh(p), np.abs(p[:, 2]) - .05 - .02 * mark(p) - .02 * (sh(p) > -.06)), (-.5, -.8, -.09), (.5, .55, .09), .022, lambda p, n: np.where((mark(p) | (sh(p) > -.065))[:, None], GOLD, ROYAL) * (.85 + .25 * fbm(p * 9, 2)[:, None]), lambda p, n: np.where((mark(p) | (sh(p) > -.065))[:, None], A(*M_GOLD), A(0, .6, 0)), .6), at, ry, s)


def sheaf(at, h=1.2, seed=0, band='8a6a34', s=1., lean=(0, 0)):
    """a bundle standing up, ears on top"""
    rg = np.random.default_rng(seed); t = hexc('e0ba62') * rg.uniform(.9, 1.06); R = lambda y: .13 + .15 * np.abs(y / h - .52) ** 1.3 * 2.2; g = [sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - R(p[:, 1]) * (1 + .06 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11)), np.abs(p[:, 1] - h * .42) - h * .42) * .85, (-.4, -.04, -.4), (.4, h * .9, .4), .045, lambda p, n: t * (.5 + .75 * fbm(np.stack([p[:, 0] * 40, p[:, 1] * 3, p[:, 2] * 40], 1), 3))[:, None], (0, .92, 0), .45)]
    for i in range(34): a, q = rg.uniform(0, 6.283), np.sqrt(rg.random()) * R(h * .84) * .95; o = A(np.sin(a) * q, h * .80, np.cos(a) * q); d = A(np.sin(a) * q * 1.5, 1, np.cos(a) * q * 1.5) * rg.uniform(.22, .34) * h; g.append(tube([o, o + d * .5, o + d - A(0, .03, 0)], [.014, .032, .004], 4, EAR * rg.uniform(.82, 1.12)))
    g.append(ring((0, h * .5, 0), R(h * .5) + .005, .026, col=hexc(band), mat=(0, .8, 0), n=12, sides=4)); return tilt(join([xf(x, s=s) for x in g]), lean[0], lean[1], at)


def sheafgate():
    """the way to the Long Acre: two round pillars, a sheaf tied upright on each, a garland of barley between them and the sign in the middle"""
    g = []
    for s in (-1, 1):
        for i in range(9):
            y = .14 + i * .30; n = 7; R = .56 - .012 * i
            for k in range(n): a = (k + .5 * (i % 2)) / n * 6.283; g.append(xf(boulder((R * .92, .285, .42), 900 + i * 13 + k + s * 50, .05, .6, 1), (s * 2.9 + np.sin(a) * (R - .16), y, np.cos(a) * (R - .16)), a))
        g += [xf(boulder((1.36, .2, 1.36), 960 + s, .06, .7, 3), (s * 2.9, 2.86, 0)), sheaf((s * 2.9, 2.94, 0), 1.5, 21 + s, '3a5aa6', 1.25)]
        for q in (-1, 1): a = q * .4; g.append(sheet(lambda u, v, q=q, s=s: np.stack([s * 2.9 + q * (.06 + v * .16) + (u - .5) * .14, 3.86 - v * .62, .30 + .05 * np.sin(v * 5)], 1), 3, 9, ROYAL * 1.25, (0, .8, 0))); g.append({**g[-1], 'n': -g[-1]['n'], 'f': g[-1]['f'][:, ::-1], 'v': g[-1]['v'] - A(0, 0, .006)})
    y0 = lambda x: 3.62 + .22 * np.cos(x / 2.4 * 1.57); g += [beam((-2.6, 3.42, 0), (0, 3.70, 0), .2, .2, 31, DARK * 1.15), beam((0, 3.70, 0), (2.6, 3.42, 0), .2, .2, 32, DARK * 1.15)]; rg = np.random.default_rng(3)
    for i in range(150):
        x = rg.uniform(-2.45, 2.45); a = rg.uniform(0, 6.283); o = A(x, y0(x) - .06 + np.sin(a) * .12, np.cos(a) * .13); d = A(rg.choice([-1, 1]) * rg.uniform(.10, .24), np.sin(a) * .16 - .05, np.cos(a) * .18); g.append(tube([o, o + d * .6, o + d * 1.25], [.012, .028, .003], 4, EAR * rg.uniform(.75, 1.12)))
    for i in range(16): x = -2.3 + i * .307; g.append(ball((x, y0(x) + .02 + rg.normal() * .05, .16), rg.uniform(.05, .075), [hexc('cf3a2c'), hexc('f3ecd8'), hexc('5877c8')][i % 3], i, (0, .7, 0), .6))
    g += [shield((0, 3.06, .10), 1.12), rod((-.3, 3.62, .08), (-.3, 3.5, .08), .02), rod((.3, 3.62, .08), (.3, 3.5, .08), .02)]; return join(g)


# ------------------------------------------------------------------ Sixpenny
def stintrow():
    """four doors under one long roof, sixpence a week each"""
    W, D, h1, top = 4.9, 2.05, 2.15, 4.95; F, R, B, L = shell(W, D, h1, h1, 0, 511)[0]; g = []; cols = ['7a3b2c', '3f6b7a', '5a6f3e', 'b98a3a']; doors = [.95, 3.55, 5.95, 8.75]; wins = [2.2, 4.75, 7.35]
    for u in doors: F.hole(u, 0, 1.2, 1.95)
    for u in wins: F.hole(u, .8, 1.1, .95)
    c = hexc(PL['cream'])
    for i, S in enumerate((F, R, B, L)): S.plaster(0, h1, c)
    F.frame(.32, h1, [.1, 1.62, 2.85, 4.12, 5.35, 6.6, 8.1, 9.7], '       '); [S.frame(.32, h1, [.1, S.L / 2, S.L - .1], '/\\') for S in (R, L)]
    for S in (F, R, L): S.rubble(0, .5, big=.38)
    for u, k in zip(doors, cols): F.door(u, .85, 1.74, k, stone_=False)
    for u, sh, bx in zip(wins, ('green', 'blue', 'ochre'), ('red', 'white', None)): F.window(u, .86, .74, .78, sh, bx, warm=.12)
    for S in (R, L): S.window(S.L / 2 + .75, .9, .6, .7, None, None)
    for s in (1, -1): G = Side((s * W, D) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D), 520 + s); gable_(G, h1, top - .42, col=c); g += G.g
    for S in (F, R, B, L): g += S.g
    g += [thatch(W + .5, D + .72, h1 - .1, top, 12, .34)] + [chimney(x, z, 3.2, top + .55 + .1 * k, .62, .6, 530 + k, 1) for k, (x, z) in enumerate(((-2.6, -.3), (.05, .1), (2.75, -.25)))]
    g += [ball((-4.0, .62, D + .5), .13, hexc('b5552c'), 5, (0, .8, 0), 1.3)]; g[-1]['v'][:, 1] -= .45      # somebody's jug by the first door
    a, b = climber(F, 7.42, 2.2, 1.0, 44, 120, ('f3c04a', 'f7dc88', 'fff3cf')); g.append(a); g = settle(join(g), W, top, .12, .012, 4); return g, b


# ------------------------------------------------------------------ the tithe barn
def opened(S, u, w, h, y0=-1.):
    """takes the wall away where people are meant to walk through"""
    for g in S.g:
        if len(g['f']) < 60: continue
        m = g['v'][g['f']].mean(1) - S.a; a, y = m @ S.d, m[:, 1]; g['f'] = g['f'][~((np.abs(a - u) < w / 2) & (y < h) & (y > y0))]
def great_doors(half, h, z, open_=2.05):
    g = []
    for s in (-1, 1):
        o = A(s * half, 0, z); d = A(-s * np.cos(open_), 0, np.sin(open_)); up = np.cross(d, UP)
        for i in range(7): q = o + d * ((i + .5) * half / 7); g.append(beam(q + A(0, .08, 0), q + A(0, h - .05 - .03 * (i % 2), 0), half / 7 * .95, .07, 700 + i + s, WOOD * (.95 + .07 * (i % 3)), up=up))
        for y in (.5, h * .52, h - .5): g.append(beam(o + up * .05 * s + A(0, y, 0), o + d * half + up * .05 * s + A(0, y, 0), .17, .06, 720 + y, DARK * 1.2, up=up))
        g.append(beam(o + up * .055 * s + A(0, .55, 0), o + d * half * .96 + up * .055 * s + A(0, h * .5, 0), .14, .05, 730 + s, DARK * 1.2, up=up))
        for y in (.5, h - .5): g.append(beam(o + up * .09 * s + A(0, y, 0), o + d * half * .7 + up * .09 * s + A(0, y, 0), .08, .03, 735, IRON, up=up)); g[-1]['m'][:] = M_IRON
    return g
def tithe_walls(F, R, B, L, H, burnt=False):
    base = hexc('c2b390') * (.62 if burnt else 1.); m = F.L / 2
    F.hole(m, 0, 4.1, 4.1); [F.hole(u, 1.5, .55, 1.6) for u in (2.3, 4.9, F.L - 4.9, F.L - 2.3)]
    for S in (F, R, L): S.rubble(0, H, big=.66, moss=0 if burnt else .5, base=base); S.quoins(0, H)
    opened(F, m, 3.9, 4.2); B.plaster(0, H, base * .8)
    for u in (2.3, 4.9, F.L - 4.9, F.L - 2.3): F.add(quads(np.array([[F.at(u - .2, 1.55, .02), F.at(u + .2, 1.55, .02), F.at(u + .2, 3.0, .02), F.at(u - .2, 3.0, .02)]]), F.n[None], hexc('15110f')[None]))
    for S, us in ((F, (.6, 3.6, 6.2, F.L - 6.2, F.L - 3.6, F.L - .6)), (R, (2.3, R.L - 2.3)), (L, (2.3, L.L - 2.3))):      # buttresses: two steps
        for u in us:
            if S is F and abs(u - m) < 2.6: continue
            for y0, y1, d in ((0, 1.7, .72), (1.7, 3.0, .44)): S.add(xf(boulder((.62, y1 - y0, d), int(u * 10) + 40, .05, .1 if burnt else .5, 3, base * 1.04), S.at(u, (y0 + y1) / 2, d / 2), R=np.stack([S.d, UP, S.n], 1)))
            S.add(xf(boulder((.7, .14, .8), int(u * 10) + 41, .05, .7, 1, base * 1.08), S.at(u, 1.74, .36), R=np.stack([S.d, UP, S.n], 1)), xf(boulder((.7, .14, .52), int(u * 10) + 42, .05, .7, 1, base * 1.08), S.at(u, 3.04, .22), R=np.stack([S.d, UP, S.n], 1)))
def tithebarn():
    """nine sheaves in ten end up here as well by now"""
    W, D, H, top = 9.7, 4.25, 3.55, 9.7; F, R, B, L = shell(W, D, H, H, 0, 601)[0]; g = []; tithe_walls(F, R, B, L, H)
    for s in (1, -1):      # the ends: boards up to the ridge, with a hatch for the hoist
        for i in range(23): z = -D + .1 + i * (2 * D - .2) / 22; h = max(.15, (D + .1 - abs(z)) * (top - .5 - H) / D); g.append(beam((s * (W - .06 + .03 * (i % 2)), H - .05, z), (s * (W - .06 + .03 * (i % 2)), H + h, z), .40, .06, 620 + i, WOOD * (.86 + .07 * (i % 4)), up=(1, 0, 0)))
        g += [beam((s * (W + .05), H, -D), (s * (W + .05), H, D), .26, .16, 645, DARK, up=(1, 0, 0)), xf(block((.08, 1.3, 1.1), hexc('1c1511'), r=.01, sub=1), (s * (W + .02), H + 2.4, 0)), beam((s * (W - .3), H + 3.6, 0), (s * (W + 1.1), H + 3.6, 0), .16, .16, 646, DARK, up=(0, 0, 1))]
    for S in (F, R, B, L): g += S.g
    # the porch: a gable over the doors, high enough for a full load
    P, Z = 2.55, D + .95
    for s in (-1, 1):
        for i, (y0, y1) in enumerate(((0, .8), (.8, 1.7), (1.7, 2.6), (2.6, 3.5), (3.5, 4.3))): g.append(xf(boulder((.62, (y1 - y0) * .98, 1.15), 660 + i * 3 + s, .06, .5, 2, hexc('c2b390')), (s * (P - .1), (y0 + y1) / 2, D + .42)))
        g.append(beam((s * (P - .5), 3.2, Z - .1), (s * .9, 4.3, Z - .1), .2, .18, 670 + s, DARK))
    g += [beam((-P - .25, 4.36, Z - .1), (P + .25, 4.36, Z - .1), .32, .26, 675, DARK), beam((0, 4.4, Z - .1), (0, 6.5, Z - .1), .2, .16, 676, DARK)] + [beam((s * (P - .2), 4.4, Z - .1), (0, 6.6, Z - .1), .2, .16, 677 + s, DARK) for s in (-1, 1)] + [beam((x, 4.4, Z - .2), (x, 4.4 + max(.1, (P - .2 - abs(x)) * .88), Z - .2), .3, .05, 680 + x * 3, WOOD * .95) for x in np.arange(-2.1, 2.2, .3)]
    # inside: dark, sheaves stacked to both sides of the threshing floor
    g += [xf(block((4.6, 4.3, .1), hexc('17110d'), r=.01, sub=1), (0, 2.15, D - 2.3)), xf(block((4.3, .08, 3.0), hexc('a8854e'), r=.01, sub=6), (0, .06, D - .8))] + [xf(block((.1, 4.2, 2.2), hexc('231a13'), r=.01, sub=1), (s * 2.2, 2.1, D - 1.2)) for s in (-1, 1)]; rg = np.random.default_rng(8)
    for s in (-1, 1):
        for i in range(9): g.append(lighten(join(sheaves(rg, (s * (1.62 - .1 * (i // 3)), .3 + (i // 3) * .42, D - .45 - (i % 3) * .5), (s * .1, .06, 1), 1.0, 8)), .5))
    g += great_doors(2.0, 4.0, D + .1)
    # straw everywhere: the roof as well
    g.append(thatch(W + .55, D + .85, H - .15, top, 15, .46))
    for s in (-1, 1):      # the porch's own roof
        def rf(u, v, s=s): x = s * (P + .75) * v; y = 7.0 - (7.0 - 4.05) * v + .16 * np.sin(v * 3.14); z = Z + .35 - u * 3.6; return np.stack([x, y, z], 1)
        q = sheet(rf, 60, 22, lambda u, v, p: THATCH * (.42 + .95 * fbm(np.stack([u * 60, v * 8, u * 0], 1), 3)[:, None]) * (.82 + .3 * fbm(p * .7, 3))[:, None], (0, 1, 0)); q['n'] = norm(q['n'] * np.sign(q['n'][:, 1:2])); g.append(orient(q)); e = sheet(lambda u, v, s=s: rf(u * 0, u, s) - np.outer(v, A(0, .40, .10)), 22, 4, lambda u, v, p: THATCH * .6 * (.6 + .7 * fbm(p * 9, 2)[:, None]), (0, 1, 0)); e['n'] = norm(e['n'] * np.sign(e['n'][:, 2:3])); g.append(orient(e)); e = sheet(lambda u, v, s=s: rf(u, u * 0 + 1, s) - np.outer(v, A(s * .12, .42, 0)), 40, 4, lambda u, v, p: THATCH * .6 * (.6 + .7 * fbm(p * 9, 2)[:, None]), (0, 1, 0)); e['n'] = norm(e['n'] * np.sign(e['n'][:, 0:1]) * s); g.append(orient(e))
    g += [shield((0, 5.15, Z + .06), 1.15)] + [sheaf((s * 1.5, 0, D + 1.5), 1.2, 70 + s, s=1.1, lean=(-.1, -s * .16)) for s in (-1, 1)] + [sheaf((s * 2.05, 0, D + 1.9), 1.1, 73 + s, s=1., lean=(-.05, -s * .3)) for s in (-1, 1)]
    return settle(join(g), W, top, .16, .003, 3)
def tithebarn_burnt():
    """what is left the morning after: walls, black rafters, ash"""
    W, D, H, top = 9.7, 4.25, 3.55, 8.9; F, R, B, L = shell(W, D, H, H, 0, 601)[0]; g = []; tithe_walls(F, R, B, L, H, True)
    for S in (F, R, B, L): g += S.g
    g = [join(g)]; v = g[0]['v']; edge = 2.3 + 1.7 * fbm(np.stack([v[:, 0] * .45, v[:, 2] * .45, v[:, 0] * 0 + 3], 1), 3); v[:, 1] = np.where(v[:, 1] > edge, edge + (v[:, 1] - edge) * .10, v[:, 1]); k = np.clip((v[:, 1] - edge + 1.7 + 1.2 * (fbm(v * 1.4, 3) - .5)) / 1.5, 0, 1)[:, None] * .82 + .12; g[0]['c'] = g[0]['c'] * (1 - k) + SOOT * k; rg = np.random.default_rng(6); C = lambda: CHAR * rg.uniform(.8, 1.5)
    for i, x in enumerate(np.linspace(-W + .6, W - .6, 9)):      # trusses: the ones in the middle came down
        for s in (-1, 1):
            t = 1. if i in (0, 1, 7, 8) else rg.uniform(.35, .8); y0 = min(H - .1, 2.3 + 1.7 * fbm(A(x * .45, s * D * .45, 3)[None], 3)[0]) - .25; a, b = A(x, y0, s * (D - .1)), A(x + rg.normal() * .1, H + (top - H) * t, s * (D - .1) * (1 - t)); g.append(beam(a, b, .24, .2, 800 + i * 2 + s, C(), up=(1, 0, 0)))
        if i in (0, 1, 7, 8): g.append(beam((x, H + 1.7, -D * .62), (x, H + 1.7, D * .62), .2, .18, 830 + i, C(), up=(1, 0, 0)))
    g += [beam((-W + .4, top - .1, 0), (-W * .52, top - .5, .1), .22, .2, 840, C()), beam((W * .6, top - .4, 0), (W - .3, top - .05, 0), .22, .2, 841, C())]
    for i in range(17): a = rg.uniform(-W + 1, W - 1); z = rg.uniform(-2.9, 2.6); q = rg.uniform(0, 3.14); l = rg.uniform(1.2, 2.6); g.append(beam((a - np.cos(q) * l, rg.uniform(.1, .4), z - np.sin(q) * l * .5), (a + np.cos(q) * l, rg.uniform(.3, 1.9), z + np.sin(q) * l * .5), .24, .2, 850 + i, C()))
    for s in (-1, 1): g += [beam((s * 2.0, 0, D + .1), (s * 2.0, 2.6 + s * .5, D + .1), .3, .26, 870 + s, C())]
    g.append(beam((-2.1, 2.2, D + .3), (1.7, .5, D + 1.1), .3, .26, 873, C()))
    heap_ = lambda c, r, h, s: sculpt(lambda p: np.maximum(np.hypot(p[:, 0] / r[0], p[:, 2] / r[1]) - np.sqrt(np.clip(1 - p[:, 1] / h, 0, 1)) * (.8 + .5 * fbm(p * 1.1 + s, 3)), -p[:, 1] - .05) * .5, (-r[0] * 1.2, -.05, -r[1] * 1.2), (r[0] * 1.2, h, r[1] * 1.2), .13, lambda p, n: hexc('4a4440') * (.5 + .9 * fbm(p * 5, 3)[:, None]) + hexc('9d958c') * (np.clip(fbm(p * 2.2 + 5, 2) * 2 - .8, 0, 1) * .5)[:, None], (0, 1, 0), .5, Frame(A(*c), A(*c) + UP))
    g += [heap_((-4.6, 0, -.4), (4.4, 3.2), 1.15, 1), heap_((4.4, 0, -.6), (4.6, 3.1), .95, 2), heap_((0, 0, 1.6), (2.4, 2.6), .5, 3)]; fl = sheet(lambda u, v: np.stack([(u - .5) * 19.2, .05 + 0 * u, (.5 - v) * 8.4], 1), 24, 12, lambda u, v, p: hexc('3a3430') * (.6 + .8 * fbm(p * 1.4, 3)[:, None]), (0, 1, 0)); fl['n'] *= np.sign(fl['n'][:, 1:2]); return join(g + [orient(fl)])


def scale():
    """for sheaves: one side holds a stone nobody has ever weighed"""
    g = [beam((0, -.1, 0), (0, 2.45, 0), .16, .16, 1, OAK_), beam((-.42, .06, 0), (.42, .06, 0), .16, .14, 2, OAK_), beam((0, .06, -.42), (0, .06, .42), .16, .14, 3, OAK_, up=(1, 0, 0))] + [beam((s * .36, .1, 0), (s * .05, .7, 0), .08, .08, 4 + s, OAK_) for s in (-1, 1)]; t = .16; e = [A(s * .92 * np.cos(t), 2.28 + s * .92 * np.sin(t), 0) for s in (-1, 1)]; g += [beam(e[0], e[1], .11, .09, 7, OAK_ * 1.1), ring((0, 2.28, .07), .06, .016, (0, 0, 1), GOLD, M_GOLD, 12), rod((0, 2.28, -.12), (0, 2.28, .12), .03, 6, GOLD, M_GOLD)]
    for i, p in enumerate(e):
        y = p[1] - 1.12; g += [rod(p, A(p[0] + np.sin(a) * .34, y + .06, np.cos(a) * .34), .011, 4) for a in (0, 2.09, 4.19)] + [sheet(lambda u, v, p=p, y=y: np.stack([p[0] + np.sin(u * 6.283) * .38 * v, y + .08 * v ** 2, np.cos(u * 6.283) * .38 * v], 1), 19, 5, hexc('9a7437'), (.7, .4, 0), closed=True)]; q = g[-1]; q['n'] = q['n'] * np.sign(q['n'][:, 1:2] + 1e-9); g.append(orient({**q, 'n': -q['n'], 'f': q['f'][:, ::-1].copy(), 'v': q['v'] - A(0, .012, 0)}))
    g += [xf(boulder((.42, .34, .36), 77, .07, .1, 3, hexc('8f8a84')), (e[0][0], e[0][1] - .93, 0), .3), ring((e[0][0], e[0][1] - .72, 0), .07, .016, (0, 0, 1))] + sheaves(np.random.default_rng(4), (e[1][0], e[1][1] - .88, 0), (.25, .1, 1), .95, 12); return join(g)
OAK_ = hexc('8a6238')


def heap():
    """corn that does not fit into the barn any more, and a shovel"""
    f = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - 1.42 * np.clip(1 - p[:, 1] / .92, 0, 1) ** .85 * (1 + .1 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 3 + 1)) - .06 * fbm(p * 5, 2), -p[:, 1] - .05) * .6; rg = np.random.default_rng(2)
    g = [sculpt(f, (-1.7, -.05, -1.7), (1.7, .98, 1.7), .06, lambda p, n: hexc('dba94c') * (.55 + .7 * vnoise(p * 26)[:, None]) * (.85 + .3 * fbm(p * 3, 2)[:, None]), (0, .85, 0), .8)] + [ball((np.sin(a) * r, .03, np.cos(a) * r), rg.uniform(.02, .035), hexc('dba94c') * rg.uniform(.7, 1.1), i, squash=.6) for i, (a, r) in enumerate(zip(rg.uniform(0, 6.28, 60), rg.uniform(1.2, 1.75, 60)))]
    g += [tilt(join([rod((0, 0, 0), (0, 1.3, 0), .022, 6, OAK_, (0, .7, 0)), xf(block((.3, .4, .03), OAK_ * 1.1, r=.01, sub=2), (0, -.18, 0)), beam((-.1, 1.3, 0), (.1, 1.3, 0), .04, .04, 3, OAK_)]), -.45, .3, (.35, .72, .3))]; return join(g)


def hoist():
    """three poles over the edge of the pit, a wheel, a bucket of white earth"""
    T_ = A(0, 2.75, 0); g = [beam((np.sin(a) * 1.05, -.2, np.cos(a) * 1.05), T_ + A(np.sin(a) * -.08, .25, np.cos(a) * -.08), .13, .13, 10 + a, OAK_) for a in (.5, 2.6, 4.7)] + [ring(T_ - A(0, .02, 0), .13, .03, (0, 1, 0), hexc('9a7f52'), (0, .9, 0), 12), ring(T_ - A(0, .32, 0), .17, .035, (1, 0, .3), OAK_, (0, .7, 0), 16), rod(T_ - A(0, .32, 0) - A(.1, 0, .03), T_ - A(0, .32, 0) + A(.1, 0, .03), .02), rod(T_, T_ - A(0, .2, 0), .012)]
    g += [rod(T_ - A(0, .32, -.17), (0, .98, .17), .014, 5, hexc('b59a68'), (0, .9, 0)), tub((0, .42, .17), .23, .42, 'e9e4d4', 5), ring((0, .9, .17), .17, .014, (1, 0, 0)), rod(T_ - A(0, .32, .17), (np.sin(.5) * 1.0, .6, np.cos(.5) * -.9), .014, 5, hexc('b59a68'), (0, .9, 0))]; rg = np.random.default_rng(4)
    for i in range(16): a = rg.uniform(0, 6.28); r = rg.uniform(0, .17); g.append(ball((np.sin(a) * r, .82 + rg.uniform(-.02, .07), .17 + np.cos(a) * r), rg.uniform(.05, .09), hexc('e9e4d4'), i, (0, .95, 0)))
    for i in range(12): a = rg.uniform(0, 6.28); r = rg.uniform(.4, 1.); g.append(ball((np.sin(a) * r, .03, np.cos(a) * r), rg.uniform(.05, .12), hexc('ded8c6'), i, (0, .95, 0), .7))
    return join(g)


# ------------------------------------------------------------------ Pask's Mill
MILL_R = lambda y: 3.35 - .115 * np.minimum(y, 8.6)
def mill():
    """a round tower of field stone, a hat of shingles, the wheel shaft where the sails turn (they are a model of their own), and doors that are too (mill_door)"""
    g = []; rg = np.random.default_rng(12); y = 0.; holes = [(0, 0, 1.15, 2.75), (.0, 4.35, .55, 1.25), (1.45, 2.4, .5, 1.1), (-1.5, 3.4, .5, 1.1), (1.2, 6.2, .5, .95), (-1.15, 6.5, .45, .9)]      # angle, sill, half width, height
    def mortar(y0, y1, gap): return sheet(lambda u, v: np.stack([np.sin(gap + u * (6.283 - gap * 2)) * (MILL_R(y0 + v * (y1 - y0)) - .1), y0 + v * (y1 - y0), np.cos(gap + u * (6.283 - gap * 2)) * (MILL_R(y0 + v * (y1 - y0)) - .1)], 1), 41, 7, hexc('b9ab90') * .9, (0, .95, 0), closed=not gap)
    g += [mortar(0, 3.0, .37), mortar(3.0, 8.6, 0)]      # the doorway is open: what is behind it follows below
    while y < 8.55:
        h = min(rg.uniform(.34, .5), 8.6 - y); R = MILL_R(y); n = int(6.283 * R / rg.uniform(.58, .74)); o = rg.uniform(0, 1)
        for k in range(n):
            a = ((k + o) / n * 6.283 + np.pi) % 6.283 - np.pi; w = 6.283 * R / n
            if np.cos(a) < -.55 or any(abs((a - ha + np.pi) % 6.283 - np.pi) * R < hw + w * .30 and y + h > hy and y < hy + hh for ha, hy, hw, hh in holes): continue
            lime = np.clip(fbm(A(a * 2, y * .5, 1)[None], 2)[0] * 2.4 - .8, 0, 1); b = boulder((w * .97, h * .95, .3), int(rg.integers(1e6)), .05, .6 if y < 2 else .15, 1); b['c'] = b['c'] * (1 - lime * .6) + hexc('ece2cb') * lime * .6; g.append(xf(b, (np.sin(a) * (R - .08 + rg.normal() * .015), y + h / 2, np.cos(a) * (R - .08)), a))
        y += h
    for ha, hy, hw, hh in holes[1:]:
        R = MILL_R(hy + hh / 2); q = Side((-hw, 0), (hw, 0), int(hy * 9)); q.window(hw, 0.05, hw * 1.7, hh * .95, None, 'gold' if hy == 4.35 else None, stone_=True, warm=.1); g.append(xf(join(q.g), (np.sin(ha) * (R - .02), hy, np.cos(ha) * (R - .02)), ha))
    # the doorway: dressed stone, dark behind, sacks in the dark
    R = MILL_R(1.2); q = Side((-1.15, 0), (1.15, 0), 33); jamb = hexc('cdbf9f')
    for s in (-1, 1): 
        for i in range(6): g.append(xf(boulder((.36 if i % 2 else .5, .42, .5), 1200 + i + s * 9, .04, .2, 1, jamb), (s * 1.28, .22 + i * .42, R - .22)))
    for i in range(9): a = (i + .5) / 9 * np.pi; g.append(xf(boulder((.40, .46, .5), 1230 + i, .04, .2, 1, jamb), (np.cos(a) * 1.28, 2.5 + np.sin(a) * .55, R - .22), R=np.stack([norm(A(np.cos(a), np.sin(a) * .8, 0)), norm(A(-np.sin(a), np.cos(a) * .8, 0)), A(0, 0, 1)], 1)))
    BACK = hexc('4a3a2c'); g += [beam((-1.2 + (i + .5) * .27, .05, R - 2.1), (-1.2 + (i + .5) * .27, 3.1, R - 2.1), .26, .08, 60 + i, BACK * (.8 + .1 * (i % 3))) for i in range(9)] + [xf(block((.1, 3.1, 2.0), BACK * .8, r=.01, sub=2), (s * 1.24, 1.55, R - 1.15)) for s in (-1, 1)] + [xf(block((2.5, .12, 2.0), BACK * .6, r=.01, sub=2), (0, 3.08, R - 1.15)), xf(block((2.5, .1, 2.3), hexc('c9b895'), r=.01, sub=3), (0, .03, R - 1.0))]
    g += [xf(stone_(.6, .2, 5), (.42, .62, R - 1.45)), xf(stone_(.56, .18, 6, 'a9a294'), (.42, .84, R - 1.45), .6), rod((.42, 1.0, R - 1.45), (.42, 2.9, R - 1.45), .06, 8, OAK_)] + [beam((.42 + x, 0, R - 1.45 + z), (.42 + x, .64, R - 1.45 + z), .12, .12, 70 + i, OAK_) for i, (x, z) in enumerate(((-.42, -.42), (.42, -.42), (-.42, .42), (.42, .42)))]
    g += [sack((-.75, .05, R - .75), .84, .32, 5, 'dcc79c'), sack((-.3, .05, R - 1.25), .78, .3, 6, 'cdb27f', .1), sack((-.84, .05, R - 1.5), .8, .3, 7, 'd8c294'), sack((.86, .05, R - .62), .6, .28, 8, 'dcc79c', -.1)]
    g += [xf(boulder((3.0, .18, 1.1), 1250, .06, .3, 3), (0, .02, R + .35))]
    # the hat: rings of shingles, a finial, the block the shaft sits in
    g += [ring((0, 8.62, 0), MILL_R(8.6) + .12, .14, col=DARK, mat=(0, .85, 0), n=28, sides=5)]
    for i in range(11):
        t0, t1 = i / 11, (i + 1.35) / 11; prof = lambda t: (MILL_R(8.6) + .38) * (1 - min(t, 1)) ** .72; hh = lambda t: 8.5 + 3.0 * min(t, 1); n = max(8, int(prof(t0) * 6.283 / .34)); P, N, C = [], [], []
        for k in range(n): a, b = (k + .5 * (i % 2)) / n * 6.283, (k + .5 * (i % 2) + .94) / n * 6.283; r0, r1 = prof(t0) + .05, prof(t1) + .01; m = (a + b) / 2; P.append([(np.sin(a) * r0, hh(t0), np.cos(a) * r0), (np.sin(b) * r0, hh(t0), np.cos(b) * r0), (np.sin(b) * r1, hh(t1), np.cos(b) * r1), (np.sin(a) * r1, hh(t1), np.cos(a) * r1)]); N.append((np.sin(m), .8, np.cos(m))); C.append(SHINGLE[int(rg.integers(6))] * rg.uniform(.85, 1.15))
        g.append(quads(np.array(P), norm(np.array(N, float)), np.array(C)))
    g += [ball((0, 11.5, 0), .2, GOLD, 1, M_GOLD), rod((0, 11.4, 0), (0, 12.3, 0), .035, 6, GOLD, M_GOLD, .015), xf(block((1.0, .9, 1.5), DARK * 1.1, r=.04, sub=2), (0, 9.15, 1.9)), tube([A(0, 9.15, 1.8), A(0, 9.15, 3.05)], [.2, .19], 10, OAK_)]
    b = climber(Side((-3.2, 2.35), (3.2, 2.35), 9), 5.35, 3.2, 1.0, 41, 110, ('d8536e', 'f0a0ae', 'f6d9d4')); g.append(b[0]); return join(g), b[1]
def mill_sails():
    """four of them, the shaft in the middle, turning about z"""
    g = [tube([A(0, 0, -.35), A(0, 0, .22)], [.26, .24], 10, DARK), ball((0, 0, .26), .2, IRON, 2, M_IRON, 1.)]
    for k in range(4):
        a = k * np.pi / 2; e = A(np.cos(a), np.sin(a), 0); s = A(-e[1], e[0], 0); g.append(beam(e * .1, e * 5.3, .2, .17, k, OAK_ * .95))
        for i in range(11): q = e * (1.15 + i * .4); w = 1.25; tw = .30 - .018 * i; d = s * np.cos(tw) + A(0, 0, 1) * np.sin(tw); g.append(beam(q, q + d * w, .055, .045, i, OAK_ * 1.05))
        for w in (.62, 1.22): g.append(beam(e * 1.1 + s * w + A(0, 0, w * .28), e * 5.2 + s * w + A(0, 0, w * .10), .055, .045, 9, OAK_ * 1.05))
        full = .98 if k != 2 else .55      # one sail has torn
        def cl(u, v, e=e, s=s, full=full): r = 1.2 + u * 3.95 * full; t = .30 - .018 * (r - 1.15) / .4; return np.outer(r, e) + np.outer(.06 + v * 1.14, s) * np.cos(t)[:, None] + np.outer(.05 + (.06 + v * 1.14) * np.sin(t) + .09 * np.sin(v * 3.14) * np.sin(u * 3.14), A(0, 0, 1))
        c = sheet(cl, 16, 7, lambda u, v, p, k=k: hexc('efe4c8' if k % 2 else 'e6d3ac') * (.78 + .3 * fbm(p * 2.4 + k, 3)[:, None]) * np.where((np.abs(v - .5) < .07) & (k % 2 == 0), .82, 1.)[:, None], (0, .95, 0)); c['n'] = norm(c['n'] * np.sign(c['n'][:, 2:3])); c = orient(c); g += [c, orient({**c, 'n': -c['n'], 'v': c['v'] - A(0, 0, .03), 'f': c['f'].copy()})]
    return join(g)
def mill_door():
    """one of two leaves: the hinge is at the origin, it goes along +x. Both sides are the same, so turned round it is the other one"""
    return join([beam(((i + .5) * .188, .06, 0), ((i + .5) * .188, 2.45 + .32 * np.sin((i + .5) / 6 * 1.5), 0), .18, .07, 40 + i, hexc('6f8f9a') * (.85 + .08 * (i % 3))) for i in range(6)] + [beam((.03, y, s * .05), (1.1, y, s * .05), .13, .04, 50 + y, IRON) for y in (.5, 1.9) for s in (-1, 1)] + [ring((1.0, 1.15, s * .07), .06, .013, (0, 0, 1)) for s in (-1, 1)])
def mill_bar():
    """the beam across the doors, with the Crown's seal hanging from it. Lies along x"""
    return join([beam((-1.55, 0, 0), (1.55, 0, 0), .2, .17, 3, OAK_)] + [xf(block((.12, .24, .21), IRON, M_IRON, .01, .002, 1), (s * .95, 0, 0)) for s in (-1, 1)] + [rod((.0, -.1, .09), (0, -.32, .1), .012, 4, ROYAL * 1.3, (0, .8, 0)), xf(drum((0, 0, 0), .1, .1, .03, hexc('b03426'), (0, .4, 0), 12, 2), (0, -.4, .1), R=[[1, 0, 0], [0, 0, 1], [0, -1, 0]]), xf(disc((0, 0, 0), .1, hexc('b03426'), (0, 0, 1), (0, .4, 0)), (0, -.4, .13))])
def stone_(r, h, seed=0, c='b9b1a0'):
    """a millstone lying down: furrows on top, a hole"""
    f = lambda p: np.maximum(np.maximum(np.hypot(p[:, 0], p[:, 2]) - r, np.abs(p[:, 1] - h / 2) - h / 2), .11 * r / .7 - np.hypot(p[:, 0], p[:, 2])) ; an = lambda p: np.arctan2(p[:, 0], p[:, 2]); fur = lambda p: np.clip(1 - np.abs(((an(p) / 6.283 * 14 + np.hypot(p[:, 0], p[:, 2]) * .9 / r) % 1) - .5) * 9, 0, 1) * (np.hypot(p[:, 0], p[:, 2]) > .22 * r / .7)
    return sculpt(lambda p: f(p) + .018 * fur(p) * (np.abs(p[:, 1] - h / 2) > h * .35) + .02 * (fbm(p * 8 + seed, 3) - .5), (-r, -.02, -r), (r, h + .02, r), .035, lambda p, n: hexc(c) * (.7 + .45 * fbm(p * 7, 3)[:, None]) * (1 - .3 * fur(p) * (np.abs(n[:, 1]) > .6))[:, None], (0, .95, 0), .5)
def millstones(): return join([stone_(.68, .2, 1), xf(stone_(.62, .18, 2, 'a9a294'), (.1, .22, -.06), .4), tilt(stone_(.66, .19, 3, 'c4bba6'), 1.22, .1, (.62, .60, .60)), beam((-.55, .06, .75), (.5, .06, .95), .12, .12, 6, OAK_)])


# ------------------------------------------------------------------ the Chapel of Ease
def lancet(S, u, y, w, h, tint=('3d6f8c', 'c9a24a', '7a3f52', '5b8f6a')):
    """a pointed window: coloured panes in lead, dressed stone round it"""
    rg = np.random.default_rng(S.next()); nx, ny = 4, max(6, int(h / .15)); P, C = [], []; W_ = lambda t: w / 2 * (1 if t < .62 else max(.02, (1 - ((t - .62) / .38) ** 1.7)))
    for j in range(ny):
        t0, t1 = j / ny, (j + 1) / ny
        for i in range(nx): a0, a1 = -1 + 2 * i / nx, -1 + 2 * (i + 1) / nx; P.append([S.at(u + a0 * W_(t0) + .006, y + t0 * h + .006, .02), S.at(u + a1 * W_(t0) - .006, y + t0 * h + .006, .02), S.at(u + a1 * W_(t1) - .006, y + t1 * h - .006, .02), S.at(u + a0 * W_(t1) + .006, y + t1 * h - .006, .02)]); C.append(hexc(tint[(i + j) % 4 if rg.random() > .25 else 0]) * rg.uniform(.7, 1.15))
    S.add(quads(np.array(P), np.tile(S.n + UP * .2, (len(P), 1)) + rg.normal(size=(len(P), 3)) * .08, np.array(C), (0, .2, .06)), quads(np.array([[S.at(u - w / 2, y, .005), S.at(u + w / 2, y, .005), S.at(u + w / 2, y + h * .7, .005), S.at(u - w / 2, y + h * .7, .005)]]), S.n[None], hexc('1d1b1c')[None])); n = max(6, int(h / .24)); R = np.stack([S.d, UP, S.n], 1)
    for q in (-1, 1):
        for j in range(n): t0, t1 = j / n, (j + 1) / n; a, b = S.at(u + q * (W_(t0) + .09), y + t0 * h, .02), S.at(u + q * (W_(t1) + .09), y + t1 * h, .02); f = Frame(a, b, S.n); S.add(xf(boulder((.2, f.L * .97, .24), int(rg.integers(1e6)), .03, .2, 1, STONE[2]), (a + b) / 2, R=np.stack([f.R[0], f.R[1], f.R[2]], 1) if hasattr(f, 'R') else R))
    S.add(xf(boulder((w + .5, .15, .34), int(rg.integers(1e6)), .04, .4, 1, STONE[2]), S.at(u, y - .1, .05), R=R))
def chapel():
    """small, old, well kept until this spring. The bell hangs in the west gable, the door is on the side you come from"""
    W, D, H, top = 4.3, 2.75, 3.3, 7.3; F, R, B, L = shell(W, D, H, H, 0, 901)[0]; g = []; base = hexc('c9bfa6'); F.hole(2.05, 0, 1.75, 2.7); wins = (4.15, 5.85, 7.5)
    for u in wins: F.hole(u, 1.0, .82, 1.95)
    for S in (F, R, L): S.hole(S.L / 2, 1.3, 1.0, 2.4) if S is not F else 0; S.rubble(0, H, big=.46, moss=.6, base=base); S.quoins(0, H)
    B.plaster(0, H, base * .85)
    for u in wins: lancet(F, u, 1.02, .66, 1.85)
    for S in (R, L): lancet(S, S.L / 2, 1.35, .85, 2.3)
    for S, us in ((F, (3.3, 5.0, 6.7, 8.35)),):
        for u in us:
            for y0, y1, d in ((0, 1.5, .55), (1.5, 2.7, .32)): S.add(xf(boulder((.42, y1 - y0, d), int(u * 9), .05, .7, 2, base * 1.03), S.at(u, (y0 + y1) / 2, d / 2), R=np.stack([S.d, UP, S.n], 1)))
            S.add(xf(boulder((.5, .1, .62), int(u * 9) + 1, .04, .8, 1, base), S.at(u, 1.52, .28), R=np.stack([S.d, UP, S.n], 1)), xf(boulder((.5, .1, .4), int(u * 9) + 2, .04, .8, 1, base), S.at(u, 2.72, .16), R=np.stack([S.d, UP, S.n], 1)))
    for s in (1, -1): G = Side((s * W, D) if s > 0 else (s * W, -D), (s * W, -D) if s > 0 else (s * W, D), 910 + s); m = G.L / 2; G.plaster(H, top + .15, base * .8, -.02, lambda u: H + (top + .1 - H) * (1 - np.abs(u - m) / m) + .01); g += G.g; ys = H
    for s in (1, -1):      # gables in stone, row by row
        rg = np.random.default_rng(40 + s); y = H
        while y < top - .2:
            h = rg.uniform(.28, .4); half = D * (1 - (y + h * .5 - H) / (top - H)); z = -half
            while z < half - .06: w = min(rg.uniform(.35, .6), half - z); g.append(xf(boulder((.3, h * .95, w * .96), int(rg.integers(1e6)), .04, .3, 1, base), (s * (W - .05), y + h / 2, z + w / 2))); z += w
            y += h
        g += [xf(boulder((.44, .2, np.hypot(D + .3, top - H) / 5 * 1.02), 930 + i + q * 7 + s * 40, .04, .6, 1, base * 1.06), A(s * (W - .02), H + (top - H + .12) * (i + .5) / 5 - .02, q * (D + .28) * (1 - (i + .5) / 5)), R=np.stack([A(1, 0, 0), norm(A(0, D, q * (top - H))), norm(A(0, (top - H), -q * D)) * q], 1)) for i in range(5) for q in (-1, 1)]
    for S in (F, R, B, L): g += S.g
    g.append(saddle(W - .18, D + .42, -D - .42, H - .16, top, SLATES, 'flat', 22, .3, .24))
    # the porch
    Q = Side((-3.15, D + 1.15), (-1.35, D + 1.15), 950)
    for s in (-1, 1):
        x = -2.25 + s * .95
        for i in range(5): g.append(xf(boulder((.34, .44, 1.2), 955 + i + s * 7, .05, .5, 2, base), (x, .22 + i * .44, D + .6)))
    F.g = []; F.door(2.05, 1.15, 2.35, '5a3a26'); g += F.g; g += [beam((-3.45, 2.3, D + 1.2), (-1.05, 2.3, D + 1.2), .2, .18, 970, DARK), beam((-2.25, 2.3, D + 1.2), (-2.25, 3.5, D + 1.2), .14, .12, 971, DARK)]
    for s in (-1, 1): o = A(-2.25 + s * 1.5, 2.12, D + 1.5 if s < 0 else D - .1); v = A(-s * 1.5, 1.6, 0); g += [tiles(o, (0, 0, -1) if s < 0 else (0, 0, 1), v, 1.6, np.linalg.norm(v), SLATES, 980 + s, .28, .23, 'flat')]; q = np.array([[A(-2.25 + s * 1.5, 2.12, D - .1), A(-2.25 + s * 1.5, 2.12, D + 1.5), A(-2.25, 3.72, D + 1.5), A(-2.25, 3.72, D - .1)]]); n = norm(A(s * 1.6, 1.5, 0)); g += [quads(q - n * .03, n[None], SLATES[3][None] * .6), quads(q - n * .07, -n[None], DARK[None] * .7), barge((-2.25 + s * 1.5, 2.06, D + 1.48), (-2.25, 3.66, D + 1.48), 990 + s, .2, DARK * 1.1, (0, 0, 1))]
    # the bell cote on the west end
    x = -W + .1
    for s in (-1, 1): g += [xf(boulder((.5, .5, .34), 1000 + i + s * 6, .05, .3, 1, base), (x, top - .15 + i * .5, s * .52)) for i in range(4)]
    g += [xf(boulder((.6, .22, 1.5), 1015, .05, .5, 2, base), (x, top + 1.72, 0)), xf(boulder((.52, .34, .8), 1016, .08, .5, 2, base), (x, top + 1.98, 0)), rod((x, top + 1.5, -.4), (x, top + 1.5, .4), .035), sheet(lambda u, v: np.stack([x + np.sin(u * 6.2832) * np.interp(v, [0, .3, .75, 1], [.07, .19, .25, .34]), top + 1.45 - v * .6, np.cos(u * 6.2832) * np.interp(v, [0, .3, .75, 1], [.07, .19, .25, .34])], 1), 17, 8, hexc('b98a3c'), (.85, .35, 0), closed=True), rod((x, top + 2.1, 0), (x, top + 2.75, 0), .03, 5), rod((x, top + 2.5, -.16), (x, top + 2.5, .16), .03, 5)]
    g += [xf(boulder((1.9 - .3 * i, .14, 1.4 - .4 * i), 1020 + i, .05, .4, 2), (-2.25, .02 + .1 * i, D + 1.6 - .3 * i)) for i in range(2)]; a = climber(R, 1.35, 3.0, 1.5, 61, 130, ('f4efe0', 'f7e6a0', 'fffaf0')); g.append(a[0]); return settle(join(g), W, top, .05, .004, 7), a[1]


def crypt():
    """a stone hood over steps that go down. Faces +z"""
    g = []; base = hexc('b8ae98')
    for s in (-1, 1):
        for i in range(5):
            for k in range(4): z = -2.05 + k * .78; h = .46; y = .23 + i * h; top = 2.05 + (.75 - z) * .10; g.append(xf(boulder((.62, h * .97, .76), 1300 + i * 7 + k + s * 60, .05, .7, 1, base), (s * 1.62, y, z + .1 * (i % 2)))) if y < top + .3 else 0
        g.append(xf(boulder((.8, .24, 3.3), 1390 + s, .06, .8, 4, base * 1.05), (s * 1.62, 2.42, -.86)))
    for i in range(5): g.append(xf(boulder((2.7, .47, .5), 1400 + i, .05, .6, 3, base), (0, .23 + i * .46, -2.15)))
    # the roof: long slabs, leaning together, the front open like a mouth
    for s in (-1, 1):
        for k in range(4): z = -2.1 + k * .74; g.append(xf(boulder((2.15, .2, .72), 1420 + k + s * 9, .05, .9, 3, base * .96), (s * .92, 2.98, z), R=np.array([[np.cos(-s * .55), -np.sin(-s * .55), 0], [np.sin(-s * .55), np.cos(-s * .55), 0], [0, 0, 1]])))
    arch = [(np.cos(a) * 1.42, 1.55 + np.sin(a) * 1.28, a) for a in (np.arange(9) + .5) / 9 * np.pi]
    for i, (x, y, a) in enumerate(arch): g.append(xf(boulder((.44, .52, .56), 1450 + i, .05, .5, 1, base * 1.1), (x, y, .62), R=np.stack([A(np.cos(a), np.sin(a), 0), A(-np.sin(a), np.cos(a), 0), A(0, 0, 1)], 1)))
    for s in (-1, 1):
        for i in range(4): g.append(xf(boulder((.44, .4, .56), 1470 + i + s * 5, .05, .4, 1, base * 1.1), (s * 1.42, .2 + i * .4, .62)))
    g += [ball((0, 2.98, .92), .001, base), xf(block((2.6, 2.6, .1), hexc('0d0b0c'), r=.01, sub=1), (0, 1.3, -1.82))]
    # the first steps rise to the sill, then they go down into the dark
    for i, (z, y) in enumerate(((1.35, .10), (.98, .24), (.6, .38))): g.append(xf(boulder((2.7 - .2 * i, .2, .46), 1490 + i, .05, .3, 3, base), (0, y, z)))
    for i in range(5): z = .28 - i * .36; k = max(.10, .85 - i * .2); b = boulder((2.5, .16, .4), 1500 + i, .04, .0, 2, base * k); g.append(xf(b, (0, .26 - i * .055, z)))
    for s in (-1, 1): g += [xf(block((.05, 2.3, 2.0), hexc('1a1614'), r=.01, sub=1), (s * 1.3, 1.2, -.85))]
    mark = lambda p: crown_mark(p[:, 0], p[:, 1], .2); rg = np.random.default_rng(5); g.append(xf(sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 1]) - .3, np.abs(p[:, 2]) - .06 + .02 * mark(p)), (-.32, -.32, -.1), (.32, .32, .1), .024, lambda p, n: base * np.where(mark(p), .6, 1.05)[:, None] * (.8 + .3 * fbm(p * 9, 2)[:, None]), (0, .95, 0), .5), (0, 3.32, .72)))
    b = climber(Side((-1.95, .75), (-1.95, -2.1), 4), 1.3, 2.6, 1.6, 77, 150, ('8a7cc8', 'b7a9e0', 'e8e2f4')); g.append(b[0]); return join(g), b[1]


def grave(kind):
    rg = np.random.default_rng(1600 + kind); c = [hexc('b3aa98'), hexc('a49c90'), hexc('bdb39a')][kind]; col = lambda p, n: (c * (.62 + .55 * fbm(p * 8 + kind, 3)[:, None])) * (1 - .75 * np.clip((fbm(p * 4 + 7, 2) - .5) * 5, 0, 1)[:, None] * (p[:, 1] < .5)[:, None]) + hexc('7f8a46') * .75 * (np.clip((fbm(p * 4 + 7, 2) - .5) * 5, 0, 1) * (p[:, 1] < .5))[:, None]
    lines = lambda p: (np.abs(p[:, 0]) < .19 - .03 * np.sin(p[:, 1] * 40)) & (np.abs(((p[:, 1] - .3) / .095) % 1 - .5) < .17) & (p[:, 1] > .32) & (p[:, 1] < .72)
    if kind == 0: f = lambda p: np.maximum(np.where(p[:, 1] > .75, np.hypot(p[:, 0], p[:, 1] - .75) - .33, np.abs(p[:, 0]) - .33), np.abs(p[:, 2]) - .075 + .014 * lines(p) * (p[:, 2] > 0))
    elif kind == 1: arm = lambda p: np.minimum(np.maximum(np.abs(p[:, 0]) - .095 - .03 * np.abs(p[:, 1] - .85), np.abs(p[:, 1] - .6) - .62), np.maximum(np.abs(p[:, 1] - .86) - .09 - .05 * np.abs(p[:, 0]), np.abs(p[:, 0]) - .33)); f = lambda p: np.minimum(np.maximum(np.minimum(arm(p), np.abs(np.hypot(p[:, 0], p[:, 1] - .86) - .235) - .035), np.abs(p[:, 2]) - .075), rbox(p - A(0, .1, 0), (.3, .13, .17), .03))
    else: f = lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - .36, p[:, 1] - .82 - .12 * np.abs(np.sin(p[:, 0] * 9)) + .3 * (p[:, 0] > .12) * (p[:, 0] - .12)), np.abs(p[:, 2]) - .09 + .014 * lines(p) * (p[:, 2] > 0))
    g = [sculpt(lambda p: np.maximum(f(p), -.25 - p[:, 1]) + .016 * (fbm(p * 11, 3) - .5), (-.42, -.1, -.24), (.42, 1.26, .24), .017, lambda p, n: col(p, n) * np.where(lines(p) & (n[:, 2] > .3), .62, 1.)[:, None], (0, .95, 0), .42)]
    mound = lambda p: ell(p - A(0, -.05, .75), (.42, .24, .85)) + .05 * (fbm(p * 5, 2) - .5); g.append(sculpt(mound, (-.55, -.02, -.2), (.55, .3, 1.7), .07, lambda p, n: (hexc('7a8a3e') if kind != 2 else hexc('8b6a45')) * (.6 + .7 * fbm(p * 7, 3)[:, None]), (0, 1, 0), .5))
    for i in range(20 if kind != 2 else 11): a, q = rg.uniform(-.34, .34), rg.uniform(.15, 1.45); y = .17 - .5 * a * a; k = [('f4efe0', 'e8b83a'), ('8a7cc8', 'f4efe0'), ('d8536e', 'f0a0ae')][kind]; g += [ball((a, y + .03, q), .045, hexc('5c7a34'), i, squash=.6), ball((a, y + .065, q), rg.uniform(.02, .034), hexc(k[i % 2]), i + 9, (0, .7, 0), .7)]
    return tilt(g[0], [-.06, .03, .1][kind], [.05, -.04, .08][kind], (0, 0, 0)) if False else join([tilt(g[0], [-.06, .03, .1][kind], [.05, -.04, .08][kind], (0, 0, 0))] + g[1:])


def hillbench():
    """half a trunk with a back made of whatever was left. Somebody has cut two letters into it"""
    g = [sculpt(lambda p: np.maximum(np.hypot((p[:, 1] - .46) * .9, p[:, 2]) - .24 - .02 * np.sin(p[:, 0] * 5), p[:, 1] - .47) + .012 * (fbm(p * A(3, 14, 14), 2) - .5), (-.95, .2, -.28), (.95, .5, .28), .032, lambda p, n: np.where((n[:, 1] > .7)[:, None], hexc('b98f5a') * (.75 + .4 * fbm(np.stack([p[:, 0] * 3, p[:, 1], p[:, 2] * 24], 1), 3)[:, None]), hexc('6d5138') * (.6 + .7 * fbm(p * A(4, 16, 16), 3)[:, None])), (0, .9, 0), .5)]
    return join(g + [beam((s * .6, -.1, .02), (s * .55, .36, 0), .16, .2, 5 + s, WOOD * .8) for s in (-1, 1)] + [beam((s * .7, .3, -.2), (s * .74, 1.0, -.34), .1, .08, 8 + s, WOOD) for s in (-1, 1)] + [beam((-.92, .72, -.27), (.95, .74, -.26), .14, .05, 11, WOOD * 1.15), beam((-.9, .94, -.32), (.9, .91, -.31), .13, .05, 12, WOOD * 1.05)])


CROFTS = dict(sheafgate=sheafgate, stintrow=stintrow, tithebarn=tithebarn, tithebarn_burnt=tithebarn_burnt, scale=scale, heap=heap, hoist=hoist, mill=mill, mill_sails=mill_sails, mill_door=mill_door, mill_bar=mill_bar, millstones=millstones, chapel=chapel, crypt=crypt, grave0=lambda: grave(0), grave1=lambda: grave(1), grave2=lambda: grave(2), hillbench=hillbench)
HUGE = {'sheafgate', 'stintrow', 'tithebarn', 'tithebarn_burnt', 'mill', 'chapel', 'crypt'}
