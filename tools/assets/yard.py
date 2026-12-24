"""Hob's practice yard: a straw figure and the rack, and the toll gate the Warden brings down. Built by loot.py"""
from world import *

OAK, IRON, BRASS, STRAWC, SACK, LEATHER = (hexc(h) for h in ('8a5c32', '5d626b', 'e8b448', 'dcb458', 'c3a878', '6d3f22')); M_IRON, M_BRASS, M_STEEL = (.85, .42, 0), (.95, .30, 0), (.95, .26, 0); STEEL = hexc('ccd5df')


def dummy():
    """a sheaf on a post with its arms out, a sack for a head and a bucket on top. Its foot is at the origin, it faces +z"""
    rg = np.random.default_rng(4); loose = []; g = [timber((0, -.3, 0), (0, 1.62, 0), .085, .085, 1, OAK), timber((-.62, 1.27, 0), (.62, 1.31, 0), .062, .062, 2, OAK)]
    strand = lambda p, k=1.: STRAWC * k * (.50 + .78 * fbm(np.stack([p[:, 0] * 70, p[:, 1] * 7, p[:, 2] * 70], 1), 3))[:, None]
    waist = lambda y: .205 + .052 * np.cos((y - .98) * 7.2) + .030 * np.exp(-((y - .60) / .07) ** 2)
    def body(p): a = np.arctan2(p[:, 0], p[:, 2]); r = np.hypot(p[:, 0], p[:, 2] * 1.16); return np.maximum(r - waist(p[:, 1]) + .010 * np.sin(a * 17 + 3 * np.sin(p[:, 1] * 5)) + .007 * np.sin(a * 41 + p[:, 1] * 9), np.abs(p[:, 1] - .98) - .42) * .8
    g.append(sculpt(body, (-.32, .53, -.30), (.32, 1.43, .30), .0165, lambda p, n: strand(p), (0, .92, 0), .5))
    for y, r in ((.79, .021), (1.19, .021)): g.append(sculpt(lambda p, y=y, r=r: np.hypot(np.hypot(p[:, 0], p[:, 2] * 1.16) - waist(y) - .004, p[:, 1] - y) - r + .004 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 34 + p[:, 1] * 90), (-.31, y - .04, -.29), (.31, y + .04, .29), .0105, lambda p, n: LEATHER * (.8 + .6 * fbm(p * 30, 2))[:, None], (0, .7, 0), .5))
    for s in (-1, 1):                                                                 # arms: short sheaves with their ears out
        f = Frame(A(s * .16, 1.275, 0), A(s * .9, 1.30, 0)); g.append(sculpt(lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .070 - .022 * np.cos(p[:, 1] * 13) + .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11), np.abs(p[:, 1] - .21) - .23), (-.12, -.04, -.12), (.12, .46, .12), .0145, lambda p, n: strand(p, .95), (0, .92, 0), .5, f)); g.append(sculpt(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .062, p[:, 1] - .30) - .014, (-.09, .27, -.09), (.09, .33, .09), .009, LEATHER * 1.1, (0, .7, 0), .5, f))
        for i in range(34): o = A(s * .57, 1.292, 0) + A(0, *rg.normal(size=2) * .030); loose.append(tube([o, o + A(s * rg.uniform(.10, .24), rg.uniform(-.09, .08), rg.uniform(-.09, .09))], [.0075, .003], 3, STRAWC * rg.uniform(.7, 1.15)))
    for i in range(80): a = rg.uniform(0, 6.283); r = rg.uniform(.10, .22); o = A(np.sin(a) * r, .60, np.cos(a) * r / 1.16); loose.append(tube([o, o + A(np.sin(a) * rg.uniform(.02, .12), -rg.uniform(.10, .24), np.cos(a) * rg.uniform(.02, .12))], [.0080, .003], 3, STRAWC * rg.uniform(.65, 1.1)))
    g = [lighten(join(g), .27)] + loose
    sack = lambda p, n: SACK * (.62 + .5 * fbm(p * 13, 3) + .10 * np.sin(p[:, 1] * 260) * np.sin(p[:, 0] * 260))[:, None]
    def head(p): d = smin(ell(p - A(0, 1.60, .01), (.125, .150, .130)), np.hypot(np.hypot(p[:, 0], p[:, 2]) - .02, 0) * 0 + ell(p - A(0, 1.425, 0), (.105, .05, .10)), .035); return d + .006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13) * np.exp(-((p[:, 1] - 1.455) / .05) ** 2) * 2
    def face(p, n):
        c = sack(p, n); x, y = p[:, 0], p[:, 1]; ink = np.zeros(len(p), bool)
        for s in (-1, 1): u, v = (x - s * .047) * .7071, (y - 1.612) * .7071; ink |= (np.minimum(np.abs(u + v), np.abs(u - v)) < .0058) & (np.maximum(np.abs(u + v), np.abs(u - v)) < .026)
        m = np.abs(y - 1.535 - .55 * x * x * 6) < .0052; ink |= m & (np.abs(x) < .058); ink |= (np.abs(np.abs(x) - .020 - .02 * (np.abs(x) > .03)) < .0035) & (np.abs(y - 1.538) < .017); return np.where((ink & (p[:, 2] > .03))[:, None], hexc('2a1f18'), c)
    g.append(sculpt(head, (-.17, 1.36, -.17), (.17, 1.77, .17), .0074, face, (0, .92, 0), .85)); g[-1] = lighten(g[-1], .6); g.append(sculpt(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 2]) - .096, p[:, 1] - 1.462) - .012, (-.12, 1.44, -.12), (.12, 1.485, .12), .0085, LEATHER, (0, .7, 0), .5))
    B = Frame(A(0, 1.655, -.005), A(.10, 2.65, -.10)); rad = lambda y: .172 - .16 * y
    def bucket(p): a = np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) * 13; q = np.abs(a - np.round(a)) * 2 * np.pi / 13 * .16; r = np.hypot(p[:, 0], p[:, 2]); return np.maximum(np.maximum(r - rad(p[:, 1]), np.abs(p[:, 1] - .10) - .10), -np.maximum(r - rad(p[:, 1]) + .018, p[:, 1] - .178)) + .006 * (q < .006)
    def staves(p, n): a = np.floor(np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) * 13 + .5); k = np.sin(a * 91.7) * 43758.5 % 1; return OAK * (.72 + .4 * k)[:, None] * (.62 + .72 * fbm(p * A(40, 5, 40) + k[:, None] * 9, 3))[:, None]
    g.append(sculpt(bucket, (-.19, -.01, -.19), (.19, .21, .19), .0105, staves, (0, .75, 0), .7, B))
    for y in (.035, .150): g.append(sculpt(lambda p, y=y: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - rad(p[:, 1]) - .003) - .006, np.abs(p[:, 1] - y) - .013), (-.19, y - .02, -.19), (.19, y + .02, .19), .0085, IRON * 1.15, M_IRON, .5, B))
    g.append(sculpt(lambda p: np.hypot(np.maximum(np.abs(np.hypot(p[:, 0], p[:, 1] - .03) - .165) - .001, 0), p[:, 2]) - .006, (-.18, -.15, -.01), (.18, .21, .01), .0075, IRON, M_IRON, .5, Frame(A(-.02, 1.72, -.19), A(-.10, 2.6, -.55))))
    # a round of planks on the chest to aim at: cream and blue, a brass boss
    T = Frame(A(0, 1.00, .236), A(0, 1.02, 1.235)); rr = lambda p: np.hypot(p[:, 0], p[:, 2])
    def rings_(p, n): r = rr(p); k = fbm(p * A(6, 6, 60) + 3, 3); w = fbm(p * 26, 3); c = np.where((r < .058)[:, None], BRASS, np.where((r < .100)[:, None], ROYAL * 1.25, np.where((r < .142)[:, None], hexc('efe2bd'), ROYAL * 1.25))) * (.72 + .45 * k)[:, None]; return np.where((w > .63)[:, None], OAK * (.6 + .6 * k)[:, None], c)
    g.append(sculpt(lambda p: np.maximum(rr(p) - .176, np.abs(p[:, 1]) - .015) + .006 * (np.abs(p[:, 0] / .088 - np.round(p[:, 0] / .088)) * .088 < .0045), (-.19, -.03, -.19), (.19, .03, .19), .0062, rings_, (0, .7, 0), .6, T)); g[-1] = lighten(g[-1], .45); g.append(sculpt(lambda p: np.maximum(ell(p, (.030, .024, .030)), -p[:, 1]), (-.035, -.002, -.035), (.035, .03, .035), .0080, BRASS, M_BRASS, .5, Frame(A(0, 1.00, .251), A(0, 1.02, 1.25))))
    return join(g)


def _haft(L, r=.016, c='8a5a30'): return tube([A(0, 0, 0), A(0, L / 2, 0), A(0, L, 0)], [r, r * 1.05, r], 8, hexc(c))
def _part(fn, lo, hi, c, m, vox=.0095): q = sculpt(fn, lo, hi, vox, c, m, .5); return lighten(q, .6) if len(q['f']) > 900 else q


def rack():
    """two trestles, two rails, and one of everything leaning in it. 2.1 wide, faces +z"""
    g = []
    for s in (-1, 1): g += [timber((s * .98, -.1, .30), (s * .98, 1.24, -.07), .085, .075, 3 + s, OAK), timber((s * .98, -.1, -.34), (s * .98, 1.18, -.01), .075, .070, 6 + s, OAK * .9), timber((s * .98, .36, .20), (s * .98, .36, -.22), .055, .055, 8 + s, OAK), xf(block((.10, .10, .10), BRASS, M_BRASS, .02, .002, 3), (s * .98, 1.26, -.06), .3)]
    g += [timber((-1.06, 1.10, -.02), (1.06, 1.10, -.02), .075, .065, 11, OAK * 1.08), timber((-1.02, .42, .20), (1.02, .42, .20), .070, .060, 12, OAK * 1.08), timber((-1.02, .06, .28), (1.02, .06, .28), .12, .05, 13, OAK)]
    for i in range(7): x = -.78 + i * .26; g.append(xf(block((.030, .035, .10), OAK * 1.2, (0, .75, 0), .008, .001, 2), (x, 1.12, .045)))
    lean = lambda q, x, y=.09, z=.30, a=-.22, r=0.: tilt_(q, a, r, (x, y, z)); col = lambda c, k=.4: (lambda p, n: c * (1 - k / 2 + k * fbm(p * 24, 3))[:, None])
    # sword and greatsword, point down
    def blade(L, w, t=.012):                                                          # a flat lozenge, hard edges, drawn face by face
        S_ = [(0, .55), (.10, 1), (L * .55, .90), (L * .90, .78), (L, .02)]; v, f, n, c = [], [], [], []
        for (y0, k0), (y1, k1) in zip(S_[:-1], S_[1:]):
            for sx in (-1, 1):
                for sz in (-1, 1):
                    q = [A(sx * w * k0, y0, 0), A(0, y0, sz * t * k0), A(0, y1, sz * t * k1), A(sx * w * k1, y1, 0)]; q = q if sx * sz < 0 else q[::-1]; m = norm(np.cross(q[1] - q[0], q[2] - q[0])[None])[0]; m = m if m[2] * sz > 0 else -m; i = len(v); v += q; f += [(i, i + 1, i + 2), (i, i + 2, i + 3)]; n += [m] * 4; c += [STEEL * (1.05 if sx > 0 else .82)] * 4
        f = np.array(f); v = np.array(v); n = np.array(n); back = (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * n[f[:, 0]]).sum(1) < 0; f[back] = f[back][:, ::-1]; o = block((.01, .01, .01), STEEL, M_STEEL, .002, .0, 1); k = len(v); return {q: (v if q == 'v' else f if q == 'f' else n if q == 'n' else np.clip(np.array(c), 0, 1) if q == 'c' else np.tile(np.asarray(o[q])[:1], (k,) + (1,) * (np.asarray(o[q]).ndim - 1))) for q in o}
    def hilt(L, H, W): return [xf(_part(lambda p: np.hypot(np.maximum(np.abs(p[:, 0]) - W, 0), np.hypot(p[:, 1] - .5 * p[:, 0] ** 2 / W, p[:, 2])) - .014, (-W - .02, -.02, -.02), (W + .02, .05, .02), BRASS, M_BRASS), (0, L, 0)), xf(_part(lambda p: np.hypot(p[:, 0], p[:, 2]) - .0145 + .0028 * np.sin(p[:, 1] * 190), (-.02, 0, -.02), (.02, H, .02), LEATHER * 1.2, (0, .7, 0)), (0, L, 0)), xf(_part(lambda p: ell(p, (.026, .026, .022)), (-.03,) * 3, (.03,) * 3, BRASS, M_BRASS), (0, L + H + .015, 0))]
    g.append(lean(join([blade(.80, .028)] + hilt(.80, .12, .085)), -.78, .10)); g.append(lean(join([blade(1.02, .044, .015)] + hilt(1.02, .24, .13)), -.50, .10, r=.03))
    axe = join([_haft(1.12)] + [_part(lambda p: np.maximum(np.abs(p[:, 2]) - .013 * np.clip((.21 - np.abs(p[:, 0])) / .14, .12, 1), np.maximum(np.abs(np.abs(p[:, 1] - 1.0) + 0) - .055 - np.maximum(np.abs(p[:, 0]) - .05, 0) * .75, np.hypot(p[:, 0], (p[:, 1] - 1.0) * .8) - .19)), (-.21, .82, -.02), (.21, 1.18, .02), col(STEEL, .3), M_STEEL, .0075), _part(lambda p: np.hypot(p[:, 0], p[:, 2]) - .026, (-.03, .93, -.03), (.03, 1.07, .03), BRASS, M_BRASS)]); g.append(lean(axe, -.20, r=-.02))
    spear = join([_haft(1.72, .0145, 'a67a45'), _part(lambda p: np.maximum(np.abs(p[:, 0]) * .30 + np.abs(p[:, 2]) - .010, np.abs(p[:, 0]) - .045 * np.sin(np.clip((p[:, 1] - 1.70) / .30, 0, 1) ** .55 * np.pi)), (-.05, 1.70, -.015), (.05, 2.0, .015), col(STEEL, .15), M_STEEL, .0055), _part(lambda p: np.hypot(p[:, 0], p[:, 2]) - .021 + .003 * np.sin(p[:, 1] * 130), (-.03, 1.60, -.03), (.03, 1.72, .03), ROYAL * 1.2, (0, .8, 0))]); g.append(lean(spear, .06, r=.015))
    ham = join([_haft(.98, .018), _part(lambda p: np.maximum(rbox(p - A(0, .92, 0), (.125, .062, .058), .012), (np.abs(p[:, 0]) + np.abs(p[:, 1] - .92) * .8 - .155)), (-.14, .83, -.07), (.14, 1.01, .07), col(IRON * 1.2, .4), M_IRON)] + [xf(block((.020, .134, .126), BRASS, M_BRASS, .004, .001, 3), (s * .075, .92, 0)) for s in (-1, 1)]); g.append(lean(ham, .30))
    staff = join([tube([A(0, 0, 0), A(.006, .6, 0), A(0, 1.2, .004), A(.01, 1.62, 0)], [.017, .018, .019, .023], 8, hexc('6b4426')), _part(lambda p: np.hypot(np.hypot(p[:, 0], p[:, 1] - 1.74) - .098, p[:, 2]) - .016, (-.13, 1.61, -.02), (.13, 1.86, .02), BRASS, M_BRASS), _part(lambda p: np.maximum(np.maximum(rcone(p - A(0, 1.685, 0), .056, .022, .075), 1.685 - p[:, 1]), -ell(p - A(0, 1.68, 0), (.044, .05, .044))), (-.07, 1.67, -.07), (.07, 1.80, .07), BRASS * 1.02, M_BRASS)]); g.append(lean(staff, .54, r=-.02))
    bow = join([_part(lambda p: rbox(p - A(0, .33, 0), (.026, .33, .030), .008), (-.03, -.01, -.04), (.03, .67, .04), col(OAK * .85), (0, .65, 0)), _part(lambda p: np.maximum(np.abs(p[:, 1] - .60 + 1.25 * p[:, 0] ** 2 / .5) - .017 + .02 * np.abs(p[:, 0]), np.maximum(np.abs(p[:, 0]) - .30, np.abs(p[:, 2] - .034) - .011)), (-.31, .34, .018), (.31, .63, .052), col(STEEL, .3), M_STEEL, .0075), tube([A(-.295, .39, .034), A(0, .30, .036), A(.295, .39, .034)], [.0035] * 3, 4, hexc('e8dfc6'))]); g.append(tilt_(bow, -.22, .0, (.78, .44, .275)))
    return join(g)


def tilt_(g, rx, rz, t): cx, sx, cz, sz = np.cos(rx), np.sin(rx), np.cos(rz), np.sin(rz); return xf(g, t, R=np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]))


def tollgate():
    """an oak grille with iron on every crossing and points along the bottom. 5.2 wide, 2.1 high, the points stand in the ground"""
    g = []; W, H = 5.2, 2.1; n = 13; col = lambda c, k=.4: (lambda p, m: c * (1 - k / 2 + k * fbm(p * 20, 3))[:, None])
    for i in range(n):
        x = -W / 2 + .13 + i * (W - .26) / (n - 1); big = i in (0, n - 1); g.append(timber((x, .02, 0), (x, H + (.18 if big else .06 * (i % 2)), 0), .15 if big else .105, .13 if big else .085, 20 + i, OAK * (1.0 + .10 * (i % 3))))
        g.append(sculpt(lambda p, b=big: np.maximum(np.abs(p[:, 0]) + np.abs(p[:, 2]) * 1.1 - (.075 if b else .062) * np.clip((p[:, 1] + .30) / .28, 0, 1), np.maximum(-.30 - p[:, 1], p[:, 1] - .10)), (-.09, -.31, -.08), (.09, .11, .08), .0125, col(IRON), M_IRON, .5)); g[-1] = xf(g[-1], (x, .0, 0))
        g.append(xf(block((.17 if big else .11, .055, .15 if big else .10), BRASS if big else IRON, M_BRASS if big else M_IRON, .012, .002, 2), (x, H + (.20 if big else .06 * (i % 2) + .01), 0)))
    for j, y in enumerate((.42, .98, 1.54, 2.0)):
        g.append(timber((-W / 2 + .05, y, .062), (W / 2 - .05, y, .062), .105 if j else .12, .050, 40 + j, OAK * 1.12)); g.append(timber((-W / 2 + .05, y, -.062), (W / 2 - .05, y, -.062), .105, .050, 50 + j, OAK * .95))
        for i in range(n):
            x = -W / 2 + .13 + i * (W - .26) / (n - 1)
            for s in (-1, 1): g.append(xf(block((.045, .045, .030), IRON * 1.15, M_IRON, .012, .001, 2), (x, y, s * .095), .785))
    cap = lambda p: np.maximum(np.where(crown_mark(p[:, 0], p[:, 1], .24), np.abs(p[:, 2]) - .050, np.abs(p[:, 2]) - .026), np.maximum(np.abs(p[:, 0]) - .36, np.maximum(p[:, 1] - .30, -p[:, 1] - .20 - .28 * np.clip(1 - np.abs(p[:, 0]) / .36, 0, 1))))
    for s in (1, -1): b = sculpt(cap, (-.38, -.50, -.06), (.38, .32, .06), .0085, lambda p, n: np.where(((p[:, 2] > .032) | (np.abs(p[:, 0]) > .32) | (p[:, 1] > .26))[:, None], GOLD * 1.15, ROYAL * (.8 + .5 * fbm(p * 9, 3))[:, None]), (.4, .45, 0), .6); b = lighten(b, .5); g.append(xf(b, (0, 1.30, s * .125), 0 if s > 0 else np.pi))
    return join([lighten(q, .42) if 150 < len(q['f']) < 1500 else q for q in g])


def yard(only=None): return {k: f() for k, f in dict(dummy=dummy, rack=rack, gate=tollgate).items() if not only or k in only}


if __name__ == '__main__':
    import sys; from concurrent.futures import ProcessPoolExecutor
    out = sys.argv[1]; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    with ProcessPoolExecutor(2) as ex: res = dict(ex.map(job, yard(only).items()))
    write(f'{out}/yard.bin', res); print(os.path.getsize(f'{out}/yard.bin') // 1024, 'KB', {k: len(g['f']) for k, g in res.items()})
