"""The party, two field enemies and one boss. All sculpted from SDFs in pose."""
from kit import *

STEEL, DARK, GOLD = hexc('b9c0c9'), hexc('3b3f48'), hexc('e0b04a')
ROYAL, CREAM, LEATHER, SKIN = hexc('2348a8'), hexc('efe6d2'), hexc('6b4429'), hexc('d9a382')
M_STEEL, M_GOLD, M_CLOTH, M_LEATHER = (.92, .34, 0), (.95, .28, 0), (0, .92, 0), (0, .62, 0)
V = .011


def plate(base, trim=None, edge=None):
    """steel with worn bright ridges and grime; optional gold band from edge(local)->bool"""
    def col(p, n):
        k = fbm(p * 22, 3)[:, None]; c = base * (.82 + .36 * k)
        if edge is not None: c = np.where(edge(p)[:, None], trim, c)
        return np.clip(c, 0, 1)
    return col


class Rig:
    def __init__(s, pelvis=(0, .95, 0), chest=(0, 1.3, .03), head=(0, 1.67, .06), sh=.215, hands=None, feet=None, fwd=(0, 0, 1), elbow=((-1, -.6, -.7), (1, -.6, -.7)), twist=0.):
        s.pel, s.che, s.hea = A(*pelvis), A(*chest), A(*head); s.fwd = norm(A(*fwd)); r = norm(np.cross(A(0, 1, 0), s.fwd))
        c, d = np.cos(twist), np.sin(twist); s.cf = norm(s.fwd * c + r * d); cr = norm(np.cross(A(0, 1, 0), s.cf)); s.cr = cr
        s.neck = s.che + A(0, .23, .0) + s.cf * .01
        s.sh = [s.che + A(0, .165, 0) - cr * sh, s.che + A(0, .165, 0) + cr * sh]  # 0 = right hand side, 1 = left
        s.hip = [s.pel - r * .1, s.pel + r * .1]; s.r = r
        s.elb, s.han, s.kne, s.ank = [], [], [], []
        for i in (0, 1):
            e, h = ik(s.sh[i], A(*hands[i]), .29, .27, A(*elbow[i])); s.elb.append(e); s.han.append(h)
            k, a = ik(s.hip[i], A(*feet[i][:3]) + A(0, .09, 0), .43, .43, s.fwd * 1. + A(0, .1, 0) + r * (.35 if i else -.35)); s.kne.append(k); s.ank.append(a)
        s.toe = [norm(A(np.sin(f[3]), 0, np.cos(f[3]))) for f in feet]


def limb(a, b, r1, r2, col, mat, fwd=(0, 0, 1), extra=None, vox=V, keep=.3, pad=.05):
    f = Frame(a, b, fwd); L = f.L; R = max(r1, r2) + pad
    fn = lambda p: extra(p, rcone(p, r1, r2, L), L) if extra else rcone(p, r1, r2, L)
    return sculpt(fn, (-R, -R, -R), (R, L + R, R), vox, col, mat, keep, f)


def boot(g, a, t, col, mat, armored):
    o = a - A(0, .09, 0); fr = Frame(o, o + A(0, 1, 0), t)
    def fn(p):
        q = p - A(0, .055, .07); d = ell(q, (.055, .052, .135)); d = smin(d, rcone(p - A(0, .05, 0), .058, .06, .1), .05)
        d = np.maximum(d, -p[:, 1])
        if armored: d = d + .0035 * (np.sin(p[:, 2] * 95) > .75) * (p[:, 2] > .05)
        return d
    g.append(sculpt(fn, (-.09, 0, -.09), (.09, .22, .24), .009, col, mat, .3, fr))


def legs(g, r, col, mat, armored, thigh=(.098, .072), shin=(.066, .05), under=LEATHER):
    for i in (0, 1):
        t = r.toe[i]
        g.append(limb(r.hip[i], r.kne[i], *thigh, col, mat, t))
        def ex(p, d, L):  # calf + shin ridge
            d = smin(d, ell(p - A(0, L * .3, -.022), (.055, .13, .055)), .05)
            if armored: d = smin(d, rbox(p - A(0, L * .5, .035), (.006, L * .42, .03), .005), .03)
            return d
        g.append(limb(r.kne[i], r.ank[i], *shin, col, mat, t, ex))
        if armored:
            f = Frame(r.kne[i] - A(0, .08, 0), r.kne[i] + A(0, .08, 0), t); sd = 1 if i else -1
            def kn(p):
                d = ell(p - A(0, .08, .03), (.072, .078, .066)); w = ell(p - A(sd * .062, .08, .0), (.02, .06, .052)); return smin(d, w, .02)
            g.append(sculpt(kn, (-.13, -.03, -.09), (.13, .19, .13), .009, plate(STEEL, GOLD, lambda p: np.abs(p[:, 1] - .08) > .062), M_STEEL, .35, f))
        boot(g, r.ank[i], t, col, mat, armored)


def fist(g, r, i, aim, col, mat, vox=.0075):
    """closed hand gripping along `aim`"""
    a = norm(np.asarray(aim, float)); w = norm(r.han[i] - r.elb[i]); f = Frame(r.han[i] - a * .05, r.han[i] + a * .05, w)
    def fn(p):
        q = p - A(0, .05, .012); d = rbox(q, (.036, .05, .043), .024); d = d + .004 * (np.abs(((p[:, 1] / .024) % 1) - .5) > .4) * (p[:, 2] > .02)
        d = smin(d, rcone((q - A(.03, .02, .01)) @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).T, .016, .014, .04), .012)
        return smin(d, ell(q + A(0, 0, .05), (.036, .034, .05)), .03)
    g.append(sculpt(fn, (-.08, -.04, -.11), (.1, .14, .09), vox, col, mat, .35, f))


def arms(g, r, up, fore, cu, cf, mu, mf, armored, cuff=False):
    for i in (0, 1):
        g.append(limb(r.sh[i], r.elb[i], *up, cu, mu, r.cf))
        def ex(p, d, L):
            if armored: d = smax(d, -(np.abs(p[:, 1] - L * .12) - .004), .006); d = np.minimum(d, rcone(p - A(0, L * .55, 0), fore[1] * .9, fore[1] + .03, L * .42))
            if cuff: d = np.minimum(d, np.maximum(shell(rcone(p - A(0, L * .2, 0), fore[0], .105, L * .8), .008), p[:, 1] - L * .98))
            return d
        g.append(limb(r.elb[i], r.han[i], *fore, cf, mf, r.cf, ex, pad=.1 if cuff else .06))
        if armored:
            f = Frame(r.elb[i] - A(0, .06, 0), r.elb[i] + A(0, .06, 0), -norm(r.han[i] - r.elb[i]) + norm(r.elb[i] - r.sh[i]))
            g.append(sculpt(lambda p: ell(p - A(0, .06, 0), (.062, .062, .068)), (-.08, -.03, -.1), (.08, .15, .1), .009, plate(STEEL), M_STEEL, .35, f))


def pauldron(g, r, i, R=.125, col=STEEL, trim=GOLD, lames=3, spike=0):
    out = (r.cr if i else -r.cr); up = norm(out * .75 + A(0, 1, 0)); c = r.sh[i] + A(0, .015, 0)
    f = Frame(c, c + up, r.cf)
    for k in range(lames):
        o = -.045 * k; s = R * (1 - .05 * k)
        def fn(p, o=o, s=s):
            q = p - A(0, o + .015, 0); d = shell(ell(q, (s, s * .86, s * 1.12)), .007); d = smax(d, -(p[:, 1] - o - .005 + 1.2 * p[:, 0] ** 2), .008)
            if k == 0: d = smin(d, np.maximum(rbox(p - A(0, s * .9, 0), (.004, .02, s * .85), .004), ell(q, (s + .015, s * .86 + .015, s * 1.12 + .015))), .02)
            if spike and k == 0: d = smin(d, rcone(p - A(.0, s * .7, 0), .035, .003, spike), .03)
            return d
        ed = lambda p, o=o: p[:, 1] < o + .026
        g.append(sculpt(fn, (-R * 1.3, o - .05, -R * 1.35), (R * 1.3, R * 1.1 + spike, R * 1.35), .0095, plate(col, trim, ed), M_STEEL if k or True else M_GOLD, .3, f))


def cape(g, r, col, L=1.15, wind=.55, side=.12, w0=.2, w1=.62, hem=None, seed=0., folds=4.5):
    a = r.che + A(0, .2, 0) - r.cf * .1
    def fn(u, v):
        x = (u - .5) * 2; w = w0 + (w1 - w0) * v ** .8
        fold = np.sin(u * np.pi * 2 * folds / 2 + seed + v * 1.4) * (.012 + .075 * v) + np.sin(u * 23 + seed * 3 + v * 3) * .014 * v
        back = .035 + .10 * np.sin(np.minimum(v * 3, 1) * np.pi / 2) + wind * v ** 1.6 * L * .8 + fold - .16 * (x ** 2) * (1 - v * .5)
        y = -v * L * np.sqrt(np.maximum(1 - (wind * .72 * v) ** 2, .2)) + .05 * v * np.sin(u * 9 + 2 + seed) + .04 * (1 - x ** 2) * (1 - v)
        return a + np.outer(x * w + side * v ** 1.5, r.cr) - np.outer(back, r.cf) + np.outer(y, A(0, 1, 0))
    def c(u, v, p):
        k = col * (.82 + .3 * fbm(np.stack([u * 26, v * 3, u * 0], 1), 3)[:, None])
        if hem is not None: k = np.where(((v > .93) | (u < .035) | (u > .965))[:, None], hem, k)
        return k
    g.append(sheet(fn, 72, 60, c, M_CLOTH))


def skirt(g, r, col, L=.55, r0=.15, r1=.3, n=9, amp=.03, hem=None, slit=True, y0=.05, seed=0., drift=.05):
    c = r.pel + A(0, y0, 0)
    def fn(u, v):
        th = u * 2 * np.pi; R = r0 + (r1 - r0) * v ** .8 + amp * v * np.sin(th * n + seed) + amp * .5 * v * np.sin(th * (n * 2 + 1) + 1.3)
        return c + np.outer(np.sin(th) * R, r.r) + np.outer(np.cos(th) * R * .85 - drift * v ** 2, r.fwd) + np.outer(-v * L + .02 * v * np.sin(th * 5 + seed), A(0, 1, 0))
    def cc(u, v, p):
        k = col * (.8 + .36 * fbm(np.stack([u * 40, v * 4, u * 0], 1), 3)[:, None])
        return k if hem is None else np.where((v > .92)[:, None], hem, k)
    g.append(sheet(fn, 144, 26, cc, M_CLOTH, closed=True))


def torso(g, r, col, mat, breast=True, bulk=1., vox=V):
    mid = r.pel + A(0, .06, 0); f = Frame(mid, r.che + A(0, .24, 0), r.cf); L = f.L
    def fn(p):
        d = ell(p - A(0, L * .58, .0), (.185 * bulk, .2, .135 * bulk)); d = smin(d, ell(p - A(0, L * .08, 0), (.145 * bulk, .13, .115 * bulk)), .12)
        d = smin(d, ell(p - A(0, L * .92, -.01), (.11, .06, .08)), .08)
        if breast:
            d = smin(d, ell(p - A(0, L * .56, .055), (.15 * bulk, .165, .1 * bulk)), .05); d = smin(d, rbox(p - A(0, L * .5, .125 * bulk), (.003, .17, .03), .003), .045)
            d = d + .004 * (np.abs(p[:, 1] - L * .26) < .006)
        return d
    g.append(sculpt(fn, (-.26 * bulk, -.12, -.22 * bulk), (.26 * bulk, L + .1, .24 * bulk), vox, col, mat, .3, f))


def belt(g, r, col=LEATHER, buckle=GOLD, R=.158):
    f = Frame(r.pel + A(0, .03, 0), r.che, r.fwd)
    g.append(sculpt(lambda p: np.maximum(shell(ell(p * A(1, 0, 1) + 1e-6, (R, 1, R * .83)), .014), np.abs(p[:, 1] - .03) - .026), (-.2, -.02, -.2), (.2, .08, .2), .009, col, M_LEATHER, .4, f))
    g.append(sculpt(lambda p: np.maximum(shell(cyl((p - A(0, .03, R * .86)) @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).T, .036, .012), .007), -1), (-.06, -.03, .08), (.06, .09, .2), .006, buckle, M_GOLD, .5, f))


def head(g, r, hair=None, beard=None):
    f = Frame(r.hea - A(0, .1, 0), r.hea + A(0, .1, 0), r.cf)
    def fn(p):
        q = p - A(0, .115, 0); d = ell(q, (.076, .1, .092)); d = smin(d, ell(q - A(0, -.062, .025), (.052, .045, .06)), .04)
        d = smin(d, rcone(q - A(0, -.028, .088), .015, .009, .04), .02); d = smin(d, ell(q - A(0, .012, .076), (.058, .012, .02)), .02)
        for s in (-1, 1): d = smax(d, -ell(q - A(s * .03, -.008, .098), (.016, .011, .014)), .012); d = smin(d, ell(q - A(s * .076, -.015, -.003), (.01, .024, .016)), .01)
        return smin(d, rcone(p - A(0, -.08, -.012), .055, .05, .1), .03)
    def c(p, n):
        q = p - A(0, .115, 0); k = np.broadcast_to(SKIN, p.shape).copy(); eye = (np.abs(np.abs(q[:, 0]) - .03) < .013) & (np.abs(q[:, 1] + .008) < .009) & (q[:, 2] > .06)
        k[eye] = A(.16, .1, .08); lip = (np.abs(q[:, 1] + .058) < .006) & (np.abs(q[:, 0]) < .024) & (q[:, 2] > .06); k[lip] = A(.62, .32, .28); return k
    g.append(sculpt(fn, (-.11, -.14, -.12), (.11, .24, .13), .0062, c, (0, .55, 0), .4, f))
    if hair is not None:
        def hr(p):
            q = p - A(0, .13, -.012); d = ell(q, (.088, .1, .1)) + .006 * np.sin(p[:, 0] * 160 + p[:, 1] * 40); d = smax(d, (p - A(0, .15, .065)) @ norm(A(0, -.6, 1)), .02); return d
        g.append(sculpt(hr, (-.12, -.02, -.14), (.12, .25, .1), .0075, hair, (0, .5, 0), .4, f))
    if beard is not None:
        g.append(sculpt(lambda p: smax(ell(p - A(0, .03, .05), (.062, .07, .06)) + .004 * np.sin(p[:, 0] * 180), -(p[:, 2] - .03), .02), (-.09, -.07, -.02), (.09, .11, .13), .0075, beard, (0, .7, 0), .4, f))


def shaft(g, a, b, rad, col, mat=M_LEATHER):
    g.append(tube([a + (b - a) * t for t in np.linspace(0, 1, 14)], [rad] * 14, 10, col, mat))


def blade(g, hand, d, flat, L, w=.045, guard=.13, t=.011, col=STEEL, grip=.13):
    f = Frame(hand, hand + d, flat)
    def fn(p):
        y = p[:, 1] - .07; ww = w * (1 - .35 * np.clip(y / L, 0, 1)); tip = np.clip((y - L + .16) / .16, 0, 1); ww = ww * np.sqrt(np.maximum(1 - tip ** 2, 0))
        dd = np.abs(p[:, 0]) / np.maximum(ww, 1e-3) + np.abs(p[:, 2]) / t - 1; dd = dd * t * .9; dd = np.maximum(dd, np.abs(y - L / 2) - L / 2)
        return np.maximum(dd, -(np.hypot(p[:, 0], np.abs(p[:, 2]) - t) - .006) * (y < L * .7))
    g.append(sculpt(fn, (-w * 1.2, .05, -.03), (w * 1.2, L + .1, .03), .0065, plate(A(.86, .89, .93)), (.95, .2, 0), .4, f))
    def hilt(p):
        q = np.abs(p[:, 0]); d = rbox(p - A(0, .065, 0) - np.stack([p[:, 0] * 0, q ** 2 * 2.2, p[:, 0] * 0], 1), (guard, .014, .017), .008); return np.minimum(d, sphere(p + A(0, grip, 0), .03))
    g.append(sculpt(hilt, (-guard - .02, -grip - .05, -.05), (guard + .02, .13, .05), .0075, GOLD, M_GOLD, .4, f)); shaft(g, hand - f.R[1] * grip, hand + f.R[1] * .06, .016, hexc('3a2316'))


def crown_mark(x, y, s):
    """heraldic three-point crown, x/y in local units"""
    x, y = x / s, y / s; band = (np.abs(x) < .8) & (np.abs(y + .52) < .14); top = np.where(np.abs(x) < .8, .55 - np.abs(((x + .8) / .8 + .5) % 1 - .5) * 1.9 + .1, -9)
    body = (np.abs(x) < .8) & (y > -.3) & (y < np.maximum(.5 - 1.7 * np.minimum(np.abs(x), np.minimum(np.abs(x - .72), np.abs(x + .72))), -.25))
    pearl = np.minimum(np.hypot(x, y - .66), np.minimum(np.hypot(x - .74, y - .66), np.hypot(x + .74, y - .66))) < .14
    return band | body | pearl


def shield(g, r, face):
    c = r.han[1] + norm(A(*face)) * .07; f = Frame(c - A(0, .34, 0), c + A(0, .36, 0) + norm(A(*face)) * -.05, face)
    def out(p):
        y = p[:, 1] - .34; w = np.where(y > 0, .275, .275 * np.sqrt(np.maximum(1 - (y / -.4) ** 2 * .98, 0)) ** 1.05); return np.maximum(np.abs(p[:, 0]) - w, y - .3 + .05 * np.cos(p[:, 0] * 11))
    def fn(p):
        z = p[:, 2] + 1.3 * p[:, 0] ** 2; d = smax(np.abs(z) - .012, out(p), .01); rim = smax(np.abs(z) - .022, np.abs(out(p) + .012) - .014, .008); boss = ell(np.stack([p[:, 0], p[:, 1] - .36, z], 1), (.0, .0, .0)) if False else 9
        return np.minimum(np.minimum(d, rim), boss)
    def col(p, n):
        o = out(p); base = np.where((p[:, 0] * (1) > 0)[:, None], ROYAL * 1.05, CREAM); mk = crown_mark(p[:, 0], p[:, 1] - .38, .15); base = np.where(mk[:, None], GOLD, base)
        k = fbm(p * A(20, 7, 20), 4); base = base * (.86 + .26 * k[:, None]); base = np.where((k > .66)[:, None], base * .5 + .22, base); base = np.where((n[:, 2] < 0)[:, None], LEATHER, base); return np.where((o > -.03)[:, None], GOLD * .95, np.clip(base, 0, 1))
    def mt(p, n):
        o = out(p); m = np.zeros((len(p), 3)); m[:, 1] = .55; e = (o > -.03) | (crown_mark(p[:, 0], p[:, 1] - .38, .15) & (n[:, 2] > 0)); m[e] = M_GOLD; return m
    g.append(sculpt(fn, (-.31, -.09, -.16), (.31, .7, .05), .0062, col, mt, .55, f))


def warden():
    r = Rig(pelvis=(0, .9, 0), chest=(.02, 1.27, .06), head=(.03, 1.63, .12), hands=((-.62, 1.12, .12), (.34, 1.14, .42)), feet=((-.26, 0, -.24, -.5), (.2, 0, .3, .2)), twist=.12, elbow=((-.6, -.7, -.6), (1, -.7, -.2)))
    g = []; legs(g, r, plate(STEEL * .92), M_STEEL, True); torso(g, r, plate(STEEL, GOLD, lambda p: np.abs(p[:, 1] - .33) < -1), M_STEEL)
    skirt(g, r, ROYAL, .5, .185, .34, 8, .03, GOLD, seed=.6); belt(g, r, R=.172)
    # tassets
    for s in (-1, 1):
        o = r.pel + r.r * s * .13 + r.fwd * .09 + A(0, .03, 0); f = Frame(o, o - A(0, .26, 0) + r.r * s * .06 + r.fwd * .06, r.fwd + r.r * s * .5)
        g.append(sculpt(lambda p: np.maximum(shell(ell(p - A(0, .1, -.06), (.1, .19, .085)), .007) + .003 * (np.sin(p[:, 1] * 85) > .8), -p[:, 2] + .0), (-.12, -.12, -.01), (.12, .31, .06), .009, plate(STEEL, GOLD, lambda p: p[:, 1] > .235), M_STEEL, .4, f))
    arms(g, r, (.07, .058), (.052, .042), plate(STEEL * .85), plate(STEEL), M_STEEL, M_STEEL, True)
    for i in (0, 1): pauldron(g, r, i, .148 if i else .138)
    sw = norm(A(-.72, .16, .62)); fist(g, r, 0, sw, plate(STEEL * .9), M_STEEL); fist(g, r, 1, (0, 1, 0), plate(STEEL * .9), M_STEEL)
    blade(g, r.han[0], sw, (0, 1, .2), .92, .05); shield(g, r, (.45, .04, 1)); cape(g, r, ROYAL, 1.18, .62, -.05, .2, .66, GOLD, .4)
    # great helm, slightly pointed, with gold brow band and plume
    f = Frame(r.hea - A(0, .1, 0), r.hea + A(-.01, .1, .01), r.cf)
    def hm(p):
        q = p - A(0, .11, 0); d = ell(q, (.108, .15, .126)); d = smax(d, -(p[:, 1] + .03), .012); d = smin(d, rcone(p - A(0, .02, .052), .06, .045, .11), .05); d = smin(d, rbox(q - A(0, .0, .118), (.003, .14, .022), .003), .03)
        slit = rbox(q - A(0, .022, .13), (.085, .0085, .07), .004); holes = np.min([sphere(q - A(s * x, y, .12), .0068) for s in (-1, 1) for x, y in ((.028, -.045), (.045, -.045), (.028, -.066), (.045, -.066), (.036, -.087))], 0)
        band = np.maximum(ell(q, (.114, .156, .132)), np.maximum(np.abs(q[:, 1] - .048) - .011, -1)); d = np.minimum(d, band); return smax(smax(d, -slit, .004), -holes, .003)
    def hc(p, n):
        q = p - A(0, .11, 0); c = plate(STEEL * 1.04)(p, n); c = np.where((np.abs(q[:, 1] - .048) < .012)[:, None], GOLD, c); return np.where(((np.abs(q[:, 1] - .022) < .011) & (q[:, 2] > .06) & (np.abs(q[:, 0]) < .083) & (n[:, 1] ** 2 > .2))[:, None], A(.02, .02, .03), c)
    g.append(sculpt(hm, (-.15, -.06, -.16), (.15, .29, .18), .0062, hc, M_STEEL, .4, f)); g.append(sculpt(lambda p: shell(torus(p - A(0, -.012, 0), .085, .03), .01), (-.13, -.06, -.13), (.13, .03, .13), .009, plate(STEEL), M_STEEL, .4, f))
    for k in range(9):  # plume
        t = np.linspace(0, 1, 12); s = (k - 4) / 4; b = f.back(A([0, .255, -.02]))[0]; pts = b + np.outer(np.sin(t * 1.9) * .1 * (1 - .3 * abs(s)), A(0, 1, 0)) - np.outer(t ** 1.3 * (.42 - .08 * abs(s)), r.cf) + np.outer(s * .05 * t + .06 * t ** 2, r.cr)
        g.append(tube(pts, .021 * np.sin(np.clip(t * .9 + .08, 0, 1) * np.pi) ** .6 + .002, 7, lambda v: CREAM * (.86 + .2 * fbm(v * 40, 2)[:, None])))
    return join(g)


def cantor():
    W, G2 = hexc('f0e7d6'), hexc('c9a24a'); TEAL = hexc('1f7a72'); r = Rig(pelvis=(0, .93, 0), chest=(0, 1.29, .02), head=(0, 1.62, .06), sh=.18, hands=((-.36, 1.2, .34), (.36, 1.34, .3)), feet=((-.12, 0, .1, -.2), (.13, 0, -.08, .3)))
    g = []
    for i in (0, 1): boot(g, r.ank[i], r.toe[i], LEATHER, M_LEATHER, False)
    torso(g, r, W, M_CLOTH, False, .92); skirt(g, r, W, .92, .135, .36, 9, .045, G2, y0=.06, drift=.12, seed=2.); belt(g, r, hexc('8a5a2c'), GOLD, .142)
    # stole: two hanging bands
    for s in (-1, 1):
        def st(u, v, s=s):
            y = 1.47 - v * 1.02; z = np.interp(v, [0, .2, .45, .6, 1], [.08, .15, .135, .16, .33]); return np.stack([s * (.075 + .03 * v) + (u - .5) * .09, y, z + .015 * np.sin(v * 9 + s)], 1)
        g.append(sheet(st, 14, 40, lambda u, v, p: np.where(((np.abs(u - .5) > .38) | ((v * 9 % 1 < .16)))[:, None], G2, TEAL), M_CLOTH, flip=True))
    arms(g, r, (.062, .062), (.058, .05), W * .97, W, M_CLOTH, M_CLOTH, False, True)
    # mantle over shoulders
    def mt(u, v):
        th = u * 2 * np.pi; R = .085 + .19 * v ** .75 + .012 * v * np.sin(th * 14); return r.che + A(0, .255, 0) + np.outer(np.sin(th) * R * 1.05, r.cr) + np.outer(np.cos(th) * R * .86, r.cf) + np.outer(-.235 * v ** 1.5, A(0, 1, 0))
    g.append(sheet(mt, 120, 22, lambda u, v, p: np.where((v > .86)[:, None], G2, TEAL * (.85 + .25 * fbm(np.stack([u * 40, v * 5, u * 0], 1), 3)[:, None])), M_CLOTH, closed=True))
    head(g, r, hexc('6d3b1f'))
    f = Frame(r.hea - A(0, .1, 0), r.hea + A(0, .1, 0), r.cf); g.append(sculpt(lambda p: np.minimum(torus(p - A(0, .175, -.005), .094, .009), rcone(p - A(0, .175, .09), .01, .004, .045)), (-.12, .15, -.12), (.12, .24, .12), .006, GOLD, M_GOLD, .5, f))
    g.append(sculpt(lambda p: ell(p - A(0, .02, -.105), (.05, .13, .045)) + .005 * np.sin(p[:, 1] * 90), (-.07, -.13, -.17), (.07, .17, -.04), .0085, hexc('6d3b1f'), (0, .5, 0), .4, f))
    fist(g, r, 0, (0, 1, 0), SKIN, (0, .55, 0)); d = norm(A(.02, 1, .06)); b = r.han[0] - d * 1.1; t = r.han[0] + d * .78; shaft(g, b, t, .017, hexc('7a5230'))
    h = Frame(t, t + d, (0, 0, 1))  # staff head: ring with a bell in it
    g.append(sculpt(lambda p: np.minimum(torus((p - A(0, .13, 0)) @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).T, .13, .0145), np.min([rcone(p - A(s * .0, .25 + 0 * s, 0), .016, .004, .1) for s in (0,)] + [rcone((p - A(s * .12, .16, 0)) @ np.array([[.7, -.7 * s, 0], [.7 * s, .7, 0], [0, 0, 1]]).T, .012, .003, .09) for s in (-1, 1)], 0)), (-.23, -.03, -.03), (.23, .37, .03), .0068, GOLD, M_GOLD, .45, h))
    g.append(sculpt(lambda p: ell(p - A(0, .125, 0), (.052, .062, .052)), (-.07, .05, -.07), (.07, .2, .07), .008, hexc('ffe9a8'), (0, .3, 1.), .5, h)); fist(g, r, 1, (.4, .4, 1), SKIN, (0, .55, 0))
    return join(g)


def axe(g, hand, d, face, L=.52, s=1.):
    f = Frame(hand - d * .14, hand + d, face); shaft(g, hand - d * .16, hand + d * (L - .02), .0155 * s, hexc('5a3a22'))
    def fn(p):
        q = p - A(0, L + .05, 0); y = q[:, 1]; x = q[:, 0]; edge = .19 * s; w = np.interp(x, [-.05, .02 * s, edge], [.03, .035, .135]) * s; d1 = np.maximum(np.abs(y + .02 * x) - w, x - edge + 1.6 * y ** 2 / s); d1 = np.maximum(d1, -x - .05 * s)
        th = np.interp(x, [0, edge], [.017, .0025]) * s; return smax(d1, np.abs(q[:, 2]) - th, .004)
    g.append(sculpt(fn, (-.07 * s, L - .12 * s, -.03), (.21 * s, L + .22 * s, .03), .0062, plate(STEEL, A(.95, .97, 1.), lambda p: p[:, 0] > .145 * s), (.9, .28, 0), .4, f))


def reaver():
    RED, FUR = hexc('8f2a22'), hexc('8d7a62'); r = Rig(pelvis=(0, .82, 0), chest=(0, 1.16, .13), head=(0, 1.5, .25), sh=.205, hands=((-.52, 1.32, .3), (.52, .92, .1)), feet=((-.24, 0, .34, -.1), (.24, 0, -.36, .5)), twist=-.3, elbow=((-1, -.2, -.6), (1, .1, -1)))
    g = []; legs(g, r, hexc('4a3527'), M_LEATHER, False, (.095, .07), (.068, .05)); torso(g, r, lambda p, n: hexc('5b3b26') * (.75 + .5 * fbm(p * 18, 3)[:, None]), M_LEATHER, True, .98)
    skirt(g, r, RED, .4, .18, .34, 7, .04, hexc('5a1814'), seed=1.); belt(g, r, hexc('33241a'), STEEL, .166); arms(g, r, (.066, .055), (.052, .044), SKIN, hexc('4a3527'), (0, .5, 0), M_LEATHER, False)
    f = Frame(r.sh[0] + A(0, .02, 0), r.sh[0] + A(0, .02, 0) + norm(-r.cr * .7 + A(0, 1, 0)), r.cf); pauldron(g, r, 0, .135, DARK * 1.6, STEEL, 3, .07)
    a = r.che + A(0, .2, 0)  # fur collar + short cape
    g.append(sculpt(lambda p: ell(p, (.23, .075, .16)) + .022 * np.sin(p[:, 0] * 90 + p[:, 2] * 60) * np.sin(p[:, 1] * 80 + p[:, 2] * 40) + (fbm(p * 45, 2) - .5) * .04, (-.27, -.12, -.2), (.27, .12, .2), .0095, lambda p, n: FUR * (.6 + .8 * fbm(p * 50, 2)[:, None]), (0, 1, 0), .4, Frame(a, a + A(0, 1, 0), r.cf)))
    cape(g, r, RED, .8, .75, .1, .2, .42, None, 2.2, 3.5); head(g, r, None, hexc('a8602c'))
    fh = Frame(r.hea - A(0, .1, 0), r.hea + A(0, .1, 0), r.cf)  # hood
    def hd(p):
        q = p - A(0, .125, -.02); d = shell(ell(q, (.118, .145, .135)), .009); d = smin(d, shell(rcone(p - A(0, .2, -.1), .07, .015, .09), .008), .05); return smax(d, -ell(p - A(0, .1, .13), (.082, .115, .13)), .012)
    g.append(sculpt(hd, (-.15, -.05, -.24), (.15, .33, .15), .0085, lambda p, n: RED * (.75 + .4 * fbm(p * 25, 3)[:, None]), M_CLOTH, .4, fh))
    d0 = norm(A(-.1, .85, .55)); d1 = norm(A(.35, -.25, .9)); fist(g, r, 0, d0, LEATHER, M_LEATHER); fist(g, r, 1, d1, LEATHER, M_LEATHER); axe(g, r.han[0], d0, r.cr, .5, 1.1); axe(g, r.han[1], d1, r.cr + A(0, .4, 0), .5, 1.1)
    return join(g)


def bloom(g, c, d, s=.07, col=hexc('ffc83d'), seed=0):
    """crownwort: the gold flower that grows on the hollowed"""
    f = Frame(c, c + norm(np.asarray(d, float)), (.3, .2, 1)); k = 6
    for j in range(2):
        for i in range(k):
            a = (i + j * .5) / k * 2 * np.pi + seed; rr = s * (1 - .3 * j); up = .35 + .5 * j
            def pt(u, v, a=a, rr=rr, up=up):
                x = (u - .5) * rr * .8 * np.sin(np.clip(v, .03, .97) * np.pi) ** .7; y = v * rr; q = np.stack([np.cos(a) * y - np.sin(a) * x, up * y + .12 * rr * np.sin(v * 3), np.sin(a) * y + np.cos(a) * x], 1); return f.back(q)
            g.append(sheet(pt, 4, 5, lambda u, v, p: np.clip(col * (.75 + .5 * v[:, None]), 0, 1), (0, .6, .75)))
    g.append(sculpt(lambda p: sphere(p - A(0, s * .12, 0), s * .2), (-s * .3,) * 3, (s * .3, s * .5, s * .3), s * .1, hexc('fff0b0'), (0, .6, 1.), .8, f))


def harvester():
    LIN, STR = hexc('a08a66'), hexc('d3ad5c'); r = Rig(pelvis=(0, .86, 0), chest=(.03, 1.16, .16), head=(.09, 1.42, .32), sh=.18, hands=((-.3, 1.12, .5), (.24, .86, .42)), feet=((-.2, 0, -.2, -.3), (.16, 0, .26, .2)), twist=-.25)
    pale = hexc('b9b08f'); g = []; legs(g, r, lambda p, n: hexc('6a5a45') * (.7 + .5 * fbm(p * 14, 3)[:, None]), M_CLOTH, False, (.082, .064), (.056, .042)); torso(g, r, lambda p, n: LIN * (.65 + .6 * fbm(p * 12, 4)[:, None]), M_CLOTH, False, .88)
    skirt(g, r, LIN * .95, .42, .16, .32, 7, .05, hexc('6b5535'), seed=.4); belt(g, r, hexc('4a3a28'), hexc('8a7a5a'), .148); arms(g, r, (.056, .05), (.044, .034), LIN, pale, M_CLOTH, (0, .7, 0), False); head(g, r)
    g[-1]['c'] = np.clip(g[-1]['c'] * A(.78, .86, .74), 0, 1); f = Frame(r.hea - A(0, .1, 0), r.hea + A(0, .1, 0) + r.cf * .05, r.cf)
    g.append(sculpt(lambda p: np.minimum(shell(ell(p - A(0, .165, 0), (.095, .1, .1)), .009), np.maximum(np.abs(p[:, 1] - .165 + .9 * np.maximum(np.hypot(p[:, 0], p[:, 2]) - .1, 0) ** 1.3 - .014 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 5)) - .008, np.maximum(np.hypot(p[:, 0], p[:, 2]) - .25, .075 - np.hypot(p[:, 0], p[:, 2])))), (-.27, -.02, -.27), (.27, .29, .27), .0098, lambda p, n: STR * (.62 + .3 * (np.sin(np.hypot(p[:, 0], p[:, 2]) * 260) * .5 + .5)[:, None] + .3 * fbm(p * 30, 2)[:, None]), M_CLOTH, .4, f))
    e = [f.back(A([s * .03, .105, .098]))[0] for s in (-1, 1)]
    for q in e: g.append(sculpt(lambda p: sphere(p, .0125), (-.02,) * 3, (.02,) * 3, .005, hexc('ffd454'), (0, .5, 1.), 1, Frame(q, q + A(0, 1, 0))))
    for i in (0, 1): fist(g, r, i, r.han[0] - r.han[1], pale, (0, .7, 0))
    d = norm(r.han[0] - r.han[1]); a = r.han[1] - d * .45; b = r.han[0] + d * .72; shaft(g, a, b, .0165, hexc('75573a')); h = Frame(b, b + d, (0, .2, 1))
    def bl(p):
        x = p[:, 0]; t = np.clip(x / .72, 0, 1); yc = -.34 * t ** 1.9 + .03; w = .042 * (1 - t) ** .6 + .003; q = np.maximum(np.abs(p[:, 1] - yc) - w, np.maximum(-x - .02, x - .72)); return np.maximum(q, np.abs(p[:, 2]) - .007)
    g.append(sculpt(bl, (-.03, -.4, -.02), (.74, .1, .02), .0075, lambda p, n: hexc('8c8f90') * (.5 + .8 * fbm(p * 20, 4)[:, None]), (.8, .45, 0), .5, h))
    for i, (c, dr, s) in enumerate([(r.sh[1] + A(.03, .06, -.02), (.5, 1, 0), .085), (r.sh[1] + A(-.05, .08, -.08), (0, 1, -.5), .06), (r.sh[1] + A(.07, -.02, .04), (1, .4, .3), .055), (r.che + A(.03, .03, -.12), (0, .4, -1), .075), (r.hip[1] + A(.07, .02, .05), (1, .2, .4), .05)]): bloom(g, c, dr, s, seed=i)
    return join(g)


def levy():
    RUST, GAM = hexc('8b7f73'), hexc('8e3a2c'); r = Rig(pelvis=(0, .9, 0), chest=(0, 1.23, .08), head=(.02, 1.55, .17), sh=.2, hands=((-.24, 1.0, .42), (.2, 1.16, .66)), feet=((-.2, 0, -.3, -.5), (.16, 0, .28, .1)), twist=-.35)
    g = []; legs(g, r, lambda p, n: hexc('574a3c') * (.7 + .5 * fbm(p * 14, 3)[:, None]), M_CLOTH, False); torso(g, r, lambda p, n: GAM * (.72 + .4 * fbm(p * 12, 4)[:, None]) * (1 - .45 * ((np.abs(np.sin(p[:, 0] * 34 + p[:, 1] * 34)) < .13) | (np.abs(np.sin(p[:, 0] * 34 - p[:, 1] * 34)) < .13)))[:, None], M_CLOTH, False, 1.)
    skirt(g, r, hexc('7d3226'), .46, .175, .33, 8, .04, hexc('5c4322'), seed=1.4); belt(g, r, hexc('3e2d1e'), RUST, .162); arms(g, r, (.066, .058), (.054, .045), GAM * .9, plate(RUST), M_CLOTH, (.7, .6, 0), False); pauldron(g, r, 1, .118, RUST, hexc('6a5a4a'), 2); head(g, r)
    g[-1]['c'] = np.clip(g[-1]['c'] * A(.78, .86, .74), 0, 1); f = Frame(r.hea - A(0, .1, 0), r.hea + A(0, .1, 0), r.cf)
    g.append(sculpt(lambda p: np.minimum(smax(shell(ell(p - A(0, .15, 0), (.105, .125, .115)), .008), -(p[:, 1] - .13), .01), np.maximum(np.abs(p[:, 1] - .15 + .55 * (np.hypot(p[:, 0], p[:, 2]) - .1)) - .008, np.maximum(np.hypot(p[:, 0], p[:, 2]) - .185, .09 - np.hypot(p[:, 0], p[:, 2])))), (-.2, .05, -.2), (.2, .3, .2), .0085, plate(RUST * 1.1), (.8, .5, 0), .4, f))
    for s in (-1, 1): q = f.back(A([s * .03, .105, .098]))[0]; g.append(sculpt(lambda p: sphere(p, .0125), (-.02,) * 3, (.02,) * 3, .005, hexc('ffd454'), (0, .5, 1.), 1, Frame(q, q + A(0, 1, 0))))
    d = norm(r.han[1] - r.han[0] + A(0, .02, 0))
    for i in (0, 1): fist(g, r, i, d, LEATHER, M_LEATHER)
    a = r.han[0] - d * .75; b = r.han[1] + d * .7; shaft(g, a, b, .0165, hexc('6b4a2e')); h = Frame(b, b + d, (0, 1, 0))
    g.append(sculpt(lambda p: smin((np.abs(p[:, 0]) / np.maximum(np.interp(p[:, 1], [0, .07, .32], [.018, .046, .002]), 1e-3) + np.abs(p[:, 2]) / .013 - 1) * .011, cyl(p, .022, .05), .01), (-.06, -.06, -.03), (.06, .33, .03), .006, plate(RUST * 1.25), (.85, .4, 0), .5, h))
    for i, (c, dr, s) in enumerate([(r.sh[0] + A(-.02, .07, -.02), (-.5, 1, 0), .075), (r.che + A(-.06, .1, -.13), (0, .6, -1), .08), (r.che + A(.08, -.02, -.12), (.3, .1, -1), .055)]): bloom(g, c, dr, s, seed=i)
    return join(g)


def reeve():
    """Boss: the Reeve of Kingsacre. Built at human scale, placed at ~2.4x."""
    IRON, OLDG = hexc('8b867c'), hexc('d9a742'); r = Rig(pelvis=(0, .93, 0), chest=(0, 1.32, .09), head=(0, 1.66, .24), sh=.29, hands=((-.6, 1.05, .32), (.55, .98, .42)), feet=((-.3, 0, -.12, -.5), (.28, 0, .22, .4)), twist=.1, elbow=((-1, -.3, -.7), (1, -.3, -.7)))
    pc = plate(IRON, OLDG, lambda p: np.zeros(len(p), bool)); g = []; legs(g, r, pc, (.85, .5, 0), True, (.125, .098), (.095, .078)); torso(g, r, pc, (.85, .5, 0), True, 1.5)
    skirt(g, r, hexc('7a5a22'), .72, .22, .36, 9, .055, hexc('3f2d12'), seed=.3); belt(g, r, hexc('2e2118'), OLDG, .235); arms(g, r, (.1, .085), (.08, .072), pc, pc, (.85, .5, 0), (.85, .5, 0), True)
    for i in (0, 1): pauldron(g, r, i, .225, IRON, OLDG, 4, .0)
    cape(g, r, hexc('6d4a1c'), 1.25, .35, .1, .3, .62, None, 1.1, 6); f = Frame(r.hea - A(0, .1, 0), r.hea + A(0, .1, 0), r.cf)
    def hm(p):
        q = p - A(0, .1, 0); d = ell(q, (.115, .165, .14)); d = smax(d, -(p[:, 1] + .06), .012); d = smin(d, rbox(q - A(0, -.03, .125), (.004, .13, .03), .004), .04); s = np.min([rbox((q - A(s * .042, .025, .13)) @ np.array([[.93, .36 * s, 0], [-.36 * s, .93, 0], [0, 0, 1]]).T, (.034, .01, .06), .004) for s in (-1, 1)], 0); v = np.min([rbox(q - A(x, -.075, .13), (.0045, .04, .05), .002) for x in (-.045, -.022, .022, .045)], 0); return smax(smax(d, -s, .005), -v, .003)
    g.append(sculpt(hm, (-.15, -.09, -.17), (.15, .29, .19), .007, pc, (.85, .45, 0), .45, f))
    g.append(sculpt(lambda p: ell(p - A(0, .115, .04), (.085, .05, .07)), (-.1, .05, -.05), (.1, .18, .12), .012, hexc('ffbe33'), (0, .5, 1.), .6, f))
    def cr(p):  # broken crown grown into the helm
        a = np.arctan2(p[:, 0], p[:, 2]); R = np.hypot(p[:, 0], p[:, 2]); k = 7; t = np.abs(((a / (2 * np.pi) * k) % 1) - .5) * 2; idx = np.floor(a / (2 * np.pi) * k) % k; H = np.choose(idx.astype(int), [.16, .1, .19, .03, .17, .13, .2]); y = p[:, 1] - .2; return np.maximum(np.abs(R - .135 - .22 * np.maximum(y, 0)) - .008, np.maximum(-y - .02, (y - .03 - H * (1 - t) ** .8) * .55))
    g.append(sculpt(cr, (-.23, .16, -.23), (.23, .46, .23), .0085, OLDG, (.95, .3, .12), .45, f))
    d = norm(A(.92, .1, .12))
    d = norm(r.han[1] - r.han[0]); 
    for i in (0, 1): fist(g, r, i, d, pc, (.85, .5, 0))
    d = norm(A(-.45, .85, .25)); a = r.han[0] - d * .75; b = r.han[0] + d * .95; shaft(g, a, b, .026, hexc('4d3420')); h = Frame(b, b + d, (0, .1, 1))
    def fl(p): # threshing maul bound in iron
        q = p - A(0, .1, 0); c = rbox(q, (.27, .115, .115), .03); c = smin(c, np.min([rcone((q - A(s * .27, y, z)) @ np.array([[0, -s, 0], [s, 0, 0], [0, 0, 1]]), .03, .003, .09) for s in (-1, 1) for y in (-.06, .06) for z in (-.06, .06)], 0), .015); return np.minimum(c, np.min([rbox(q - A(x, 0, 0), (.022, .13, .13), .01) for x in (-.18, 0, .18)], 0))
    g.append(sculpt(fl, (-.4, -.05, -.15), (.4, .26, .15), .0095, lambda p, n: np.where((np.min([np.abs(p[:, 0] - x) for x in (-.18, 0, .18)], 0) < .024)[:, None], OLDG * .9, hexc('6f4d2d') * (.6 + .7 * fbm(p * A(6, 30, 30), 3)[:, None])), (.3, .6, 0), .4, h))
    rg = np.random.default_rng(5)
    for i in range(26):  # crownwort bursting out of the joints
        s = i % 2; b0 = [r.sh[s] + A(0, .16, -.05), r.che + A(0, .22, -.17), r.elb[s] + A(0, .05, 0), r.hip[s] + A(.1 * (s * 2 - 1), .03, 0), r.kne[s] + A(0, .03, -.04)][i % 5]; dv = rg.normal(size=3) * A(1, .6, 1) + A(0, .8, -.2); bloom(g, b0 + rg.normal(size=3) * .06, dv, rg.uniform(.05, .1), seed=i)
    for i in range(46):  # barley bristling off the back and shoulders
        s = rg.uniform(-1, 1); b0 = r.che + r.cr * s * .32 + A(0, .19 - .06 * abs(s), -.13 - .05 * rg.random()); dv = norm(A(s * .55 + rg.normal() * .15, 1, -.6 + rg.normal() * .15)); L = rg.uniform(.28, .5); t = np.linspace(0, 1, 7); pts = b0 + np.outer(t * L, dv) + np.outer(t ** 2 * .14, A(s, -.5, -.6)); g.append(tube(pts, [.005] * 7, 4, hexc('c9a043'))); e = pts[-1]; g.append(tube([e + norm(pts[-1] - pts[-2]) * x for x in np.linspace(0, .11, 6)], [.006, .015, .017, .015, .01, .002], 6, hexc('e8bd55'), (0, .7, .12)))
    return join(g)


ALL = dict(warden=warden, cantor=cantor, reaver=reaver, harvester=harvester, levy=levy, reeve=reeve)
