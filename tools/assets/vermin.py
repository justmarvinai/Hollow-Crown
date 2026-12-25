"""Grain weevils, and the one that laid them. Stiff parts that the game puts together and moves (src/app/bugs.ts), front towards +z, feet at height 0.   used by fields.py"""
from build import *
from wild import blade, bead

SHELL, SHELL_HI, FLOUR, HORN = hexc('4a2616'), hexc('8a4a24'), hexc('e6d6b4'), hexc('c9a368')
M_SHELL = (.12, .30, 0)
E3 = A(1., 1., 1.)


def chitin(base=SHELL, hi=SHELL_HI, dust=.55, k=9., glow=None):
    """dark, polished, lighter where it bends, flour in everything that looks up"""
    def f(p, n):
        up = np.clip(n[:, 1], 0, 1); c = base * (.72 + .5 * fbm(p * k, 3)[:, None]) + (hi - base) * (np.clip(fbm(p * k * .45 + 3, 2) * 1.5 - .5, 0, 1) * (.35 + .5 * up))[:, None]
        w = np.clip((fbm(p * k * 1.7 + 11, 3) - .50) * 5, 0, 1) * (.25 + .75 * up) * dust; return c * (1 - w[:, None]) + FLOUR * w[:, None]
    return f


def case(c, r, thick, vox, ribs, side, keep, dust=.55, cut=None, lip=.0):
    """half of what lies over the wings: ribs from front to back with a row of pits between them. The hinge (c + forward) becomes the origin. side 1 = left"""
    c, r = A(*c), A(*r); hinge = A(side * r[0] * .30, c[1] + r[1] * .62, c[2] + r[2] * .74); cut = c[1] - r[1] * .10 if cut is None else cut; m = r.min()
    ang = lambda p: np.arctan2(np.abs(p[:, 0]) / r[0], np.maximum((p[:, 1] - c[1]) / r[1], -.5) + 1e-6); rib = lambda p: np.abs(np.sin(ang(p) * ribs)) ** .8; pit = lambda p: np.clip(1 - rib(p) * 1.8, 0, 1) * np.clip(np.sin(p[:, 2] / r[2] * 30) * 1.3 - .2, 0, 1)
    def f(p):
        o = ell(p - c, r) - m * .055 * (rib(p) - .5) + m * .055 * pit(p) + m * .5 * np.maximum(0, (c[2] - p[:, 2]) / r[2] - .82) ** 2; i = ell(p - c, r - thick); d = np.maximum(o, -i); d = smax(d, cut + lip * np.clip((p[:, 2] - c[2]) / r[2], -1, 1) - p[:, 1], thick * .5); return np.maximum(d, .004 * m / .13 - side * p[:, 0]) * .8
    lo, hi = c - r * 1.08, c + r * 1.08; lo[1] = cut - .02; (lo if side > 0 else hi)[0] = 0; col = chitin(dust=dust, k=1.2 / m)
    def paint(p, n): k = col(p, n); e = np.clip(1 - rib(p) * 2.2, 0, 1)[:, None]; seam = np.clip(1 - np.abs(p[:, 0]) / (m * .16), 0, 1)[:, None]; inside = (ell(p - c, r - thick * .55) < 0)[:, None]; k = k * (1 - .45 * e) + SHELL_HI * 1.15 * seam * .35; return np.where(inside, hexc('5e3a22') * (.7 + .4 * fbm(p * 1.2 / m, 2)[:, None]), k)
    g = sculpt(f, lo, hi, vox, paint, M_SHELL, keep); g['v'] = g['v'] - hinge; return g, hinge


def limb(pts, rad, sides, col, spikes=(), mat=M_SHELL): g = [tube(pts, rad, sides, col, mat)] + [ball(pts[i], rad[i] * 1.02, col, i, mat) for i in range(1, len(pts) - 1)]; return join(g + [xf(tube([A(*a), (A(*a) + A(*b)) / 2, A(*b)], [r, r * .6, r * .08], 4, HORN * .9, (0, .5, 0))) for a, b, r in spikes])


# ------------------------------------------------------------------ the small ones: as long as a sheepdog
def bug():
    f = lambda p: smin(smin(ell(p - A(0, .175, -.13), (.165, .125, .255)), ell(p - A(0, .19, .155), (.128, .122, .125)), .05), np.minimum.reduce([ell(p - A(s * .095, .115, z), (.05, .042, .046)) for s in (-1, 1) for z in (.17, .02, -.14)]), .03)
    pits = lambda p: .006 * np.clip(np.sin(p[:, 0] * 95) * np.sin(p[:, 2] * 95 + p[:, 1] * 40) * 1.4 - .4, 0, 1) * (p[:, 2] > .07); c = chitin(k=8); return sculpt(lambda p: f(p) + pits(p), (-.2, .03, -.42), (.2, .34, .32), .0125, lambda p, n: c(p, n) * np.where((p[:, 2] < .05) & (p[:, 1] > .2), .62, 1.)[:, None], M_SHELL, .45)
def bug_case(side): return case((0, .17, -.13), (.19, .185, .29), .030, .0125, 5, side, .45)[0]
def bug_head():
    """origin at the neck. A long nose that bends down, elbows in the feelers"""
    S = [A(0, .005, .05), A(0, -.012, .14), A(0, -.075, .225)]; f = lambda p: smin(smin(ell(p - A(0, .01, .03), (.066, .066, .072)), np.minimum(seg(p, S[0], S[1], .042, .026), seg(p, S[1], S[2], .026, .021)), .03), ell(p - S[2] - A(0, -.004, .008), (.027, .023, .027)), .012)
    g = [sculpt(f, (-.09, -.13, -.06), (.09, .1, .28), .0098, chitin(k=13, dust=.35), M_SHELL, .5)] + [xf(bead((0, 0, 0), .017, hexc('0d0a0c'), (.1, .08, 0)), (s * .056, .03, .052)) for s in (-1, 1)]
    for s in (-1, 1): g += [tube([A(s * .02, -.005, .12), A(s * .085, .055, .145), A(s * .105, .04, .20), A(s * .115, -.005, .255)], [.008, .008, .009, .017], 5, SHELL_HI, M_SHELL), ball((s * .116, -.012, .262), .019, SHELL_HI, 4, M_SHELL), tube([A(s * .012, -.085, .235), A(s * .026, -.10, .258), A(s * .006, -.108, .285)], [.012, .010, .002], 5, HORN, (0, .4, 0))]
    return join(g)
def bug_leg():
    """from the hip outwards along +x. The same from the front and from behind, so one does for all six"""
    return limb([A(0, 0, 0), A(.075, .055, 0), A(.155, .082, 0), A(.205, -.005, 0), A(.245, -.108, 0), A(.285, -.112, 0)], [.022, .036, .024, .017, .012, .004], 6, SHELL * 1.35, [((.16, .08, 0), (.185, .13, 0), .009), ((.215, -.03, 0), (.25, -.02, 0), .007)])


# ------------------------------------------------------------------ the Old Queen: three metres of her
def queen():
    """belly and breast without head, legs and cases. Under the cases she is pale and full, with something golden showing through"""
    B, T_ = A(0, .80, -.55), A(0, .78, .62); belly = lambda p: ell(p - B, (.80, .60, 1.02)) - .035 * np.sin((p[:, 2] + .12 * p[:, 1]) * 17); f = lambda p: smin(smin(belly(p), ell(p - T_, (.60, .54, .50)), .14), np.minimum.reduce([ell(p - A(s * .47, .50, z), (.20, .18, .20)) for s in (-1, 1) for z in (.76, .20, -.42)]), .10)
    crest = [(A(np.sin(a) * .36, 1.12 + .13 * np.cos(a * .5), .60 + np.cos(a) * .24), A(np.sin(a) * .56, 1.48 + .16 * np.cos(a), .66 + np.cos(a) * .42)) for a in (-1.75, -.95, 0, .95, 1.75)]; h = lambda p: np.minimum.reduce([seg(p, a, b, .105, .022) for a, b in crest])
    pits = lambda p: .022 * np.clip(np.sin(p[:, 0] * 24) * np.sin(p[:, 2] * 24 + p[:, 1] * 10) * 1.4 - .3, 0, 1) * (p[:, 2] > .28); c = chitin(k=2.4, dust=.6)
    def col(p, n):
        k = c(p, n); soft = np.clip((p[:, 1] - .72) * 5, 0, 1) * np.clip((.12 - p[:, 2]) * 7, 0, 1); ring = .5 + .5 * np.sin((p[:, 2] + .12 * p[:, 1]) * 17); pale = (hexc('d9a866') * (1 - ring[:, None] * .6) + hexc('8a4f28') * ring[:, None] * .6) * (.75 + .4 * fbm(p * 3, 3))[:, None]; k = k * (1 - soft[:, None]) + pale * soft[:, None]; w = np.clip(1 - h(p) * 24, 0, 1)[:, None]; hh = np.clip((p[:, 1] - 1.12) / .45, 0, 1)[:, None]; return k * (1 - w) + (HORN * (.7 + .45 * hh) * (.8 + .35 * fbm(p * 8, 3)[:, None])) * w
    def mat(p, n): soft = np.clip((p[:, 1] - .72) * 5, 0, 1) * np.clip((.12 - p[:, 2]) * 7, 0, 1); m = np.tile(A(*M_SHELL), (len(p), 1)); m[:, 2] = soft * .16 * (.5 - .5 * np.sin((p[:, 2] + .12 * p[:, 1]) * 17)); m[:, 1] += .25 * soft; return m
    return sculpt(lambda p: smin(f(p) + pits(p), h(p), .06), (-.95, .12, -1.68), (.95, 1.85, 1.35), .050, col, mat, .6)
QC, QR = (0, .80, -.52), (.90, .80, 1.14)
def queen_case(side):
    """crownwort has taken root on it"""
    g, h = case(QC, QR, .11, .044, 6, side, .6, .7, cut=.66); rg = np.random.default_rng(5 + side); L = [g]; v, n = g['v'] + h, g['n']; ok = np.where((n[:, 1] > .55) & (np.abs(v[:, 0]) > .1) & (np.abs(v[:, 0]) < .62) & (v[:, 2] < .1) & (v[:, 2] > -1.3) & (ell(v - A(*QC), A(*QR) - .05) > 0))[0]; pick = []
    for i in rg.permutation(ok):
        if all(np.linalg.norm(v[i] - v[j]) > .23 for j in pick): pick.append(i)
        if len(pick) == 9: break
    for j, i in enumerate(pick): L += wort(g['v'][i] - n[i] * .02, norm(n[i] + A(0, .5, 0)), rg, rg.uniform(.75, 1.3))
    return join(L)
def wort(o, d, rg, s=1.):
    """crownwort, large: a rosette of dull leaves, five golden petals that light up by themselves"""
    g = []; f = Frame(A(0, 0, 0), d); at = lambda x, y, z: o + f.back(A(x, y, z)[None] * s)[0]; a0 = rg.uniform(0, 6.28)
    for k in range(5): a = a0 + k * 1.257; q = blade(at(0, .01, 0), at(np.sin(a) * .20, .035, np.cos(a) * .20), .085 * s, hexc('6d7a3a') * rg.uniform(.75, 1.1), .02 * s, 4, 3); g.append(q)
    h = rg.uniform(.07, .16); c = at(0, h, 0); g.append(tube([o, at(.01, h * .5, 0), c], [.018 * s, .014 * s, .016 * s], 4, hexc('7d8a45')))
    for k in range(5): a = a0 + .5 + k * 1.257; g.append(blade(c, at(np.sin(a) * .135, h + .075, np.cos(a) * .135), .105 * s, lambda u, v, p: hexc('ffb52e') * (.75 + .45 * v)[:, None], .03 * s, 4, 4))
    for q in g[-5:]: q['m'][:] = A(0, .6, .42)
    g.append(ball(c + f.back(A(0, .02, 0)[None] * s)[0], .035 * s, hexc('fff0b0'), 3, (0, .5, .8))); return g
def queen_head():
    """origin at the neck"""
    S = [A(0, .02, .22), A(0, -.02, .52), A(0, -.22, .86)]; f = lambda p: smin(smin(ell(p - A(0, .03, .10), (.31, .30, .32)), np.minimum(seg(p, S[0], S[1], .20, .125), seg(p, S[1], S[2], .125, .10)), .12), ell(p - S[2] - A(0, -.02, .02), (.145, .115, .13)), .05); brow = lambda p: np.minimum.reduce([seg(p, A(s * .10, .26, .20), A(s * .26, .17, .24), .07, .05) for s in (-1, 1)]); c = chitin(k=3.2, dust=.4)
    g = [sculpt(lambda p: smin(f(p), brow(p), .04) + .012 * np.clip(np.sin(p[:, 0] * 40) * np.sin(p[:, 2] * 40) * 1.4 - .4, 0, 1), (-.42, -.42, -.28), (.42, .42, 1.06), .036, c, M_SHELL, .6)] + [xf(sculpt(lambda p: ell(p, (.075, .085, .085)), (-.09,) * 3, (.09,) * 3, .022, hexc('140b08'), (.1, .07, 0), .8), (s * .255, .08, .225)) for s in (-1, 1)] + [xf(bead((0, 0, 0), .030, hexc('ffb02e'), (0, .3, .55)), (s * .318, .10, .262)) for s in (-1, 1)]
    for s in (-1, 1): g.append(limb([A(s * .09, .02, .44), A(s * .34, .26, .54), A(s * .44, .22, .78), A(s * .48, .02, 1.02)], [.032, .034, .036, .075], 7, SHELL_HI)); g.append(xf(ball((0, 0, 0), .080, SHELL_HI, 4, M_SHELL), (s * .482, -.005, 1.045)))
    return join(g)
def queen_jaw(side):
    """origin where it turns, at the end of the nose"""
    s = side; P = [A(0, 0, 0), A(s * .15, -.03, .14), A(s * .13, -.08, .34), A(-s * .01, -.12, .47)]; f = lambda p: smin(smin(seg(p, P[0], P[1], .072, .072), seg(p, P[1], P[2], .072, .046), .03), seg(p, P[2], P[3], .046, .008), .03); teeth = lambda p: np.minimum.reduce([seg(p, a, a + A(-s * .085, -.01, .02), .030, .006) for a in (A(s * .12, -.05, .20), A(s * .10, -.075, .31))]); return sculpt(lambda p: smin(f(p), teeth(p), .02), (-.25, -.2, -.1), (.25, .1, .52), .019, lambda p, n: (HORN * np.clip(1.25 - p[:, 2] * 1.6, .35, 1.1)[:, None]) * (.75 + .4 * fbm(p * 12, 3))[:, None], (.05, .32, 0), .6)
def queen_thigh():
    """0.64 long, along +y"""
    f = lambda p: smin(ell(p - A(0, .30, 0), (.115, .30, .125)), np.minimum(seg(p, A(0, 0, 0), A(0, .2, 0), .085, .09), seg(p, A(0, .45, 0), A(0, .64, 0), .08, .075)), .05); return join([sculpt(f, (-.15, -.1, -.15), (.15, .74, .15), .027, chitin(k=5, dust=.4), M_SHELL, .5)] + [tube([A(.09, y, 0), A(.17, y + .05, 0), A(.23, y + .13, 0)], [.036, .024, .003], 5, HORN, (0, .45, 0)) for y in (.30, .46)])
def queen_shin():
    """0.84 long, along +y, claws at the end"""
    f = lambda p: seg(p, A(0, 0, 0), A(0, .74, 0), .078, .042); return join([sculpt(lambda p: smin(f(p), ell(p - A(0, .74, 0), (.05, .06, .05)), .02), (-.1, -.1, -.1), (.1, .84, .1), .024, chitin(k=5, dust=.4), M_SHELL, .5)] + [tube([A(.05, y, 0), A(.12, y + .06, 0), A(.16, y + .14, 0)], [.028, .018, .002], 5, HORN, (0, .45, 0)) for y in (.16, .34, .52)] + [tube([A(0, .74, 0), A(.04, .82, s * .07), A(.02, .86, s * .15)], [.030, .022, .003], 5, HORN * .8, (0, .45, 0)) for s in (-1, 1)])


BUGS = dict(bug=bug, bug_case_l=lambda: bug_case(1), bug_case_r=lambda: bug_case(-1), bug_head=bug_head, bug_leg=bug_leg, queen=queen, queen_case_l=lambda: queen_case(1), queen_case_r=lambda: queen_case(-1), queen_head=queen_head, queen_jaw_l=lambda: queen_jaw(1), queen_jaw_r=lambda: queen_jaw(-1), queen_thigh=queen_thigh, queen_shin=queen_shin)
