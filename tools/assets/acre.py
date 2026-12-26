"""What stands on the Long Acre and nowhere else: the great wagon, and what is left of the Reeve.   python acre.py [out]"""
from world import *
from yard import OAK, IRON, BRASS, M_IRON, M_BRASS

BLUE = hexc('34549f')
_t = timber
def timber(*a, **k): return lighten(_t(*a, **k), .17 if np.linalg.norm(np.asarray(a[1], float) - np.asarray(a[0], float)) < 2.4 else .4)


def wheel(c, R, seed, n=12):
    """a wagon wheel in the plane of x and y, painted spokes, an iron tyre"""
    c = np.asarray(c, float); f = Frame(c, c + A(0, 0, 1), (1, 0, 0)); g = [lighten(sculpt(lambda p: rbox(np.column_stack([np.hypot(p[:, 0], p[:, 2]) - R, p[:, 1], 0 * p[:, 0]]), (.055, .050, .1), .012), (-R - .1, -.08, -R - .1), (R + .1, .08, R + .1), .026, lambda p, n: OAK * (.62 + .5 * fbm(p * 12, 3)[:, None]), (0, .8, 0), .5, f), .22),
        lighten(sculpt(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - R - .062) - .012, np.abs(p[:, 1]) - .052), (-R - .1, -.08, -R - .1), (R + .1, .08, R + .1), .022, IRON, M_IRON, .5, f), .2), sculpt(lambda p: smin(cyl(p, .115, .13), cyl(p, .070, .21), .03), (-.16, -.24, -.16), (.16, .24, .16), .034, lambda p, n: np.where((np.abs(np.abs(p[:, 1]) - .10) < .022)[:, None], IRON * 1.1, OAK * .8), (0, .7, 0), .6, f)]
    for k in range(n): a = k / n * 6.2832 + seed; e = A(np.cos(a), np.sin(a), 0); g.append(timber(c + e * .09, c + e * (R - .03), .062, .050, k + seed * 7, BLUE * (1.0 if k % 2 else 1.12), up=(0, 0, 1)))
    return g


def sheaves(rg, at, way, L=1.15, k=14):
    """a bundle lying down: stalks one way, ears the other"""
    f = Frame(np.asarray(at, float), np.asarray(at, float) + norm(np.asarray(way, float)), (0, 1, .01)); g = []; t = hexc('e2bb5c') * rg.uniform(.85, 1.08)
    strand = lambda p, n: t * (.52 + .75 * fbm(np.stack([p[:, 0] * 46, p[:, 1] * 3, p[:, 2] * 46], 1), 3))[:, None]; w = lambda y: .185 + .08 * np.abs(y - .1) ** 1.2 * 3
    g.append(lighten(sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - w(p[:, 1]) + .010 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13), np.abs(p[:, 1]) - L * .5 + .9 * (np.hypot(p[:, 0], p[:, 2]) / .30) ** 2 * .16) * .85, (-.40, -L * .55, -.40), (.40, L * .55, .40), .045, strand, (0, .92, 0), .5, f), .09)); g.append(tube(f.back(np.array([[np.sin(a) * .205, .1, np.cos(a) * .205] for a in np.linspace(0, 6.283, 9)])), [.024] * 9, 3, hexc('8a6a34')))
    for i in range(k):
        a, q = rg.uniform(0, 6.283), np.sqrt(rg.random()) * .28; h = rg.uniform(.24, .36); y0 = L * .47 - q * q * 1.6; b = f.back(np.array([[np.sin(a) * q, y0 - .04, np.cos(a) * q], [np.sin(a) * q * 1.12, y0 + h * .45, np.cos(a) * q * 1.12], [np.sin(a) * q * 1.32, y0 + h, np.cos(a) * q * 1.32 - .05]])); g.append(tube(b, [.016, .036, .004], 4, hexc('f0cf78') * rg.uniform(.8, 1.12)))
    return g


def wain(drawn=False, load=True):
    """the wagon that carries a whole field home. Six metres of it, x is along, the shafts point to -x. drawn = somebody is holding them up, load = there is something on it"""
    rg = np.random.default_rng(12); g = []; W, L0, L1, F = .92, -2.75, 2.85, 1.25
    for x, R, z in ((-1.85, .72, 1.14), (1.75, .96, 1.18)):
        for s in (-1, 1): g += wheel((x, R + .06, s * z), R, s * .1 + x)
        g += [timber((x, R + .06, -z), (x, R + .06, z), .13, .13, x + 9, OAK * .7), timber((x, R + .10, -.62), (x, F - .06, -.62), .16, .12, 5 + x, OAK * .8), timber((x, R + .10, .62), (x, F - .06, .62), .16, .12, 6 + x, OAK * .8)]
    g += [timber((L0, F - .08, s * .52), (L1, F - .08, s * .52), .16, .11, 20 + s, OAK * .9) for s in (-1, 1)] + [timber((L0 + .04, F + .02, -W + .13 + i * .23), (L1 - .04, F + .02, -W + .13 + i * .23), .05, .215, 30 + i, OAK * (1 + .05 * (i % 2))) for i in range(9)]
    # the sides lean out, painted boards between ribs, a rail on top
    lean = lambda y: W + (y - F) * .36
    for s in (-1, 1):
        for i, (y0, y1) in enumerate(((F + .06, F + .34), (F + .40, F + .70))): ym = (y0 + y1) / 2; g.append(timber((L0, ym, s * lean(ym)), (L1, ym + .05, s * lean(ym)), y1 - y0, .045, 40 + i * 3 + s, BLUE * (1.05 - .1 * i)))
        for i, x in enumerate(np.linspace(L0 + .05, L1 - .05, 8)): g.append(timber((x, F - .06, s * (W - .02)), (x + .02, F + .92, s * (lean(F + .92) + .05)), .075, .065, 60 + i + s, OAK * .95)); g.append(xf(block((.055, .055, .055), BRASS, M_BRASS, .016, .001, 1), (x, F + .28, s * (lean(F + .28) + .075))))
        g.append(timber((L0 - .12, F + .92, s * (lean(F + .92) + .02)), (L1 + .12, F + .96, s * (lean(F + .92) + .02)), .095, .085, 80 + s, OAK * 1.05)); g.append(timber((L0 - .2, F + 1.22, s * 1.62), (L1 + .2, F + 1.26, s * 1.62), .07, .07, 84 + s, OAK * .95))
        for i, x in enumerate(np.linspace(L0 + .2, L1 - .2, 6)): g.append(timber((x, F + .92, s * lean(F + .92)), (x, F + 1.24, s * 1.62), .055, .05, 90 + i, OAK * .9))
        # an ear of barley in gold between the ribs
        for i, x in enumerate(np.linspace(L0 + .05, L1 - .05, 8)[:-1] + .40):
            y = F + .55; z = s * (lean(y) + .042); g.append(tube([A(x - .20, y - .06, z), A(x + .02, y, z + s * .004), A(x + .20, y + .05, z)], [.007] * 3, 4, BRASS, M_BRASS))
            for k in range(5):
                for q in (-1, 1): g.append(sculpt(lambda p: ell(p, (.017, .034, .013)), (-.03, -.05, -.02), (.03, .05, .02), .020, BRASS * 1.1, M_BRASS, .6, Frame(A(x + .0 + k * .040, y + .01 * k + q * .026, z + s * .008), A(x + .08 + k * .040, y + .01 * k + q * .075, z + s * .008), (0, 0, s))))
    # ladders at both ends, the shafts, a chain
    for x, d in ((L0, -1), (L1, 1)): g += [timber((x, F + .05, z), (x + d * .55, F + 1.95, z), .075, .06, 100 + z * 3 + d, OAK) for z in (-.72, 0, .72)] + [timber((x + d * .55 * t, F + .05 + 1.9 * t, -.86), (x + d * .55 * t, F + .05 + 1.9 * t, .86), .055, .055, 110 + t * 7 + d, OAK * 1.05) for t in (.25, .5, .75, .98)]
    g += [timber((L0 + .3, .98, s * .42), (-5.6, 1.22 if drawn else .16, s * .50), .10, .09, 120 + s, OAK * .95) for s in (-1, 1)] + [timber((-4.1, 1.1 if drawn else .52, -.50), (-4.1, 1.1 if drawn else .52, .50), .08, .07, 123, OAK)]
    if not load: return join(g)
    # the load: rows crosswise, more in the middle
    y = F + .16
    for lay in range(7):
        w = [.80, .96, 1.18, 1.30, 1.18, .92, .50][lay]; l = [2.50, 2.65, 2.95, 3.05, 2.75, 2.2, 1.35][lay]; n = int(l * 2 / .50)
        for i in range(n):
            x = -l + (i + .5) * 2 * l / n + rg.normal() * .05 + .05
            for s in (-1, 1): g += sheaves(rg, (x, y + rg.normal() * .035, s * (w - .42)), (rg.normal() * .16, .12 + rg.normal() * .08, s), 1.15, 14 if lay else 0)
        y += .34
    for i in range(6): g += sheaves(rg, (-1.0 + i * .40, y - .02, rg.normal() * .10), (1, .15, rg.normal() * .3), 1.1, 14)
    for x in (-1.5, .1, 1.7): g.append(tube([A(x, F + 1.0, -1.44), A(x, F + 1.75, -1.62), A(x, y - .15, -1.0), A(x, y + .22, 0), A(x, y - .15, 1.0), A(x, F + 1.75, 1.62), A(x, F + 1.0, 1.44)], [.032] * 7, 5, hexc('9a7437')))
    # a crown of barley on a pole, with ribbons
    g.append(tube([A(.1, y - .4, 0), A(.1, y + 1.55, 0)], [.045, .032], 7, OAK)); top = A(.1, y + 1.45, 0)
    ring = lambda p: np.minimum.reduce([np.hypot(np.hypot(p[:, 0], p[:, 2]) - .40 - .04 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 9 + i * 2.1), p[:, 1] - .04 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + i * 2.1)) - .045 for i in range(3)]); g.append(lighten(sculpt(ring, (-.55, -.12, -.55), (.55, .12, .55), .026, lambda p, n: hexc('e6bf60') * (.6 + .6 * fbm(p * 30, 3))[:, None], (0, .9, 0), .5, Frame(top, top + A(0, 1, 0))), .5))
    for i in range(40): a = i / 40 * 6.283 + rg.normal() * .05; o = top + A(np.sin(a) * .42, .03, np.cos(a) * .42); d = A(np.sin(a) * .45, 1, np.cos(a) * .45) * rg.uniform(.26, .40); g.append(tube([o, o + d * .5, o + d], [.018, .024, .004], 4, hexc('f4d583') * rg.uniform(.85, 1.1)))
    for i in range(7):
        a = i / 7 * 6.283 + .3; o = top + A(np.sin(a) * .42, -.02, np.cos(a) * .42); c = [ROYAL * 1.35, GOLD, hexc('efe2bd')][i % 3]; u0 = A(np.cos(a), 0, -np.sin(a))
        g.append(sheet(lambda u, v, o=o, u0=u0, i=i: np.stack([o[0] + (u - .5) * .09 * u0[0] + v * .35 + .08 * np.sin(v * 6 + i), o[1] - v * (.9 + .15 * (i % 3)), o[2] + (u - .5) * .09 * u0[2] + .10 * np.sin(v * 5 + i * 2) * v], 1), 3, 12, c, (0, .8, 0)))
    return join(g)


def piece():
    """the piece of the crown, once nobody wears it any more: the same point and stone as in reeve.py `shard`, roots broken off short. Lying on its back, the point along z"""
    f = Frame(A(0, .035, -.14), A(0, .05, 1), (0, 1, 0)); g = lambda p: np.where(p[:, 0] < 0, -1, 1)
    def spike(p):
        p = p / 1.35; y = p[:, 1]; w = .058 * (1 - np.clip(y / .30, 0, 1)) ** .75 + .003; s = np.maximum(np.abs(p[:, 0]) * .92 + np.abs(p[:, 2]) * 1.25 - w, np.maximum(-.02 - y, y - .30)); base = np.maximum(np.maximum(np.abs(p[:, 0]) - .098 - .012 * np.sin(y * 90), np.abs(y - .02) - .040), np.abs(p[:, 2] + 2.2 * p[:, 0] ** 2) - .020)
        sd = np.minimum.reduce([np.maximum(np.abs(p[:, 0] - q * .078) * .9 + np.abs(p[:, 2]) * 1.2 - .030 * (1 - np.clip((y - .03) / .12, 0, 1)), np.maximum(-y, y - .15)) for q in (-1, 1)]); roots = np.minimum.reduce([seg(p, A(x, -.02, -.01), A(x * 1.25 + .01, -.075 - .03 * np.sin(x * 70), -.02), .012, .004) for x in (-.085, -.05, -.012, .03, .06, .09)]); return smin(np.minimum(np.minimum(s, base), sd), roots, .012) * 1.05
    gild = lambda p, n: hexc('ffcf5a') * (.62 + .30 * np.clip(n[:, 1], 0, 1) + .22 * fbm(p * 30, 2))[:, None]
    return join([sculpt(spike, (-.18, -.16, -.10), (.18, .44, .10), .0085, gild, (.95, .26, 0), .5, f), sculpt(lambda p: ell(p - A(0, .034, .052), (.037, .048, .030)), (-.05, -.03, .01), (.05, .10, .10), .005, lambda p, n: hexc('4fa4ff') * (.75 + .5 * np.clip(n[:, 1:2], 0, 1)), (.2, .10, 0), .5, f)])


def piece2():
    """the piece out of the Huntmaster's arm: one of the leaves that stand between the points, with a round green stone, bent a little from being worn under a sleeve"""
    f = Frame(A(0, .035, -.14), A(0, .05, 1), (0, 1, 0))
    def leaf(p):
        p = p / 1.35; y = p[:, 1]; x = np.abs(p[:, 0]); z = p[:, 2] + 1.1 * p[:, 0] ** 2 - .10 * np.clip(y, 0, 1) ** 2
        lobe = lambda cx, cy, rx, ry, tilt: (np.hypot(((x - cx) * np.cos(tilt) + (y - cy) * np.sin(tilt)) / rx, (-(x - cx) * np.sin(tilt) + (y - cy) * np.cos(tilt)) / ry) - 1) * min(rx, ry)
        flat = np.minimum.reduce([lobe(0, .205, .042, .085, 0), lobe(.060, .115, .036, .068, .75), np.maximum(x - .026, np.maximum(-.02 - y, y - .2))]); vein = .008 * np.exp(-(x / .009) ** 2) + .005 * np.exp(-((np.abs(y - .10 - x * .9)) / .008) ** 2) * (x > .02)
        body = np.maximum(flat, np.abs(z) - .017 + .10 * np.maximum(flat + .03, 0) - vein); base = np.maximum(np.maximum(x - .098 - .012 * np.sin(y * 90), np.abs(y - .02) - .040), np.abs(z) - .021)
        roots = np.minimum.reduce([seg(p, A(q, -.02, -.01), A(q * 1.2 - .012, -.07 - .035 * np.sin(q * 50 + 1), -.02), .012, .004) for q in (-.08, -.045, .0, .035, .075)]); return smin(np.minimum(body, base), roots, .012)
    gild = lambda p, n: hexc('ffcf5a') * (.62 + .30 * np.clip(n[:, 1], 0, 1) + .22 * fbm(p * 30, 2))[:, None]
    return join([sculpt(leaf, (-.2, -.16, -.10), (.2, .44, .16), .0085, gild, (.95, .26, 0), .5, f), sculpt(lambda p: ell(p - A(0, .034, .052), (.043, .043, .030)), (-.06, -.03, .01), (.06, .10, .10), .005, lambda p, n: hexc('58d07a') * (.72 + .5 * np.clip(n[:, 1:2], 0, 1)), (.2, .10, 0), .5, f)])


if __name__ == '__main__':
    import os, sys
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/world'; L = dict(piece=bake_ao(piece(), .06, 24, True, .8)); print('piece', len(L['piece']['f']), 'tris', L['piece']['v'].min(0).round(2), L['piece']['v'].max(0).round(2), flush=True)
    if os.environ.get('ONLY') != 'piece': g = wain(); print('wain', len(g['f']), 'tris', flush=True); L['wain'] = bake_ao(g, .9, 24, True, .8); print(L['wain']['v'].min(0).round(2), L['wain']['v'].max(0).round(2))
    write(f'{out}/acre.bin', L); print(os.path.getsize(f'{out}/acre.bin') // 1024, 'KB')
