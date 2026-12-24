"""Beards for the new heads: carved locks on a solid base, in the manner of the two hairstyles from the sheets.

python beards.py 1|2|3 [out]        they are made to fit over all of the man's faces and are moved onto the woman's skull in the game
"""
import visage as V
from visage import *
from bodies import *


class Beard(V.Hair):
    """locks in millimetres on the head: x to the outside, y up from the line of the eyes, z forward"""
    def __init__(s, sc, skin): super().__init__(sc.f.head, dict(px=1, eye_y=0), skin, k=.0022, steps=22, strands=7., ridge=.0007, gap=.10); s.off = A(0, sc.f.head.y, 0)
    def add(s, P, w, h, both=True, on=(.001, .003, .003, .001), free=1.):
        """follows the skin at the heights `on`; after `free` it hangs and only keeps clear of the skin"""
        c = curve(np.array(P, float) / 1000, 24, False); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; g = np.linspace(0, 1, s.n); c = np.column_stack([np.interp(g * L[-1], L, c[:, i]) for i in range(3)]); f = lambda v: PchipInterpolator(np.linspace(0, 1, len(v)), np.array(v, float))(g); want = f(on); n = None
        for _ in range(10): n = Piece.grad(s.skin, c + s.off, .003); d = want - s.skin(c + s.off); c = c + n * np.where(g < free, d, np.maximum(d, 0))[:, None] * .8
        n = norm(nd.gaussian_filter1d(n, 2., axis=0, mode='nearest')); W, H_ = np.maximum(f(w) / 1000, .0007), np.maximum(f(h) / 1000, .0007)
        for sg in ((1, -1) if both else (1,)): s.C.append(c * A(sg, 1, 1)); s.N.append(n * A(sg, 1, 1)); s.W.append(W); s.H.append(H_)


def cheeks(skin, off, top, thick, back=1.40, low=-.112):
    """solid short beard. top: (angle from the front, upper edge)"""
    a_, l_ = np.array(top).T
    def cap(q):
        a = np.arctan2(np.abs(q[:, 0]), q[:, 2] + .012); y = q[:, 1]; e = np.interp(a, a_, l_) - y; e = np.minimum(e, (back + .28 * ss(-.045, -.075, y) - a) * .07); e = np.minimum(e, y - low); e = np.minimum(e, (q[:, 2] - .020 - .9 * np.maximum(-.088 - y, 0)) + .05 * ss(-.090, -.070, y))
        m = np.hypot(np.maximum(np.abs(q[:, 0]) - .016, 0) / .0115, (y + .0640) / .0072); e = np.minimum(e, (m - 1) * .0075 + 1. * (q[:, 2] < .05))       # room for the mouth
        th = thick * (.25 + .75 * ss(0, .011, e)) * (1 + .7 * ss(.45, .1, a) * ss(-.080, -.095, y)); return smax(skin(q + off) - th, -e * .8, .0022)
    return cap


def make(n, sc):
    y = sc.f.head.y; lo, hi = (-.12, y - .24, -.10), (.12, y + .06, .15); skin = Grid(lambda p: np.zeros(len(p)), lo, hi, .003)
    def outer():                                                       # the space outside all three faces, so that one beard fits them all
        G = []
        for x in V.FACES['m']: sc.f.head = V.Head(x, y); G.append(Grid(sc.f.full, lo, hi, .003).G)
        return dict(G=np.minimum.reduce(G))
    skin.G = kept(f'jaws_{sc.key}', outer)['G']; B = Beard(sc, skin); a = B.add
    line_ = [(0, -.0445), (.22, -.0460), (.42, -.0520), (.62, -.0500), (.85, -.0400), (1.05, -.0250), (1.20, -.0050), (1.30, .0060), (3.2, .0060)]
    tache = lambda up=0., ln=1.: (a([(2.5, -48, 97), (12, -50.5, 93), (22, -55, 86), (30 * ln, -64 + up * .4, 80), (35 * ln, -76 + up, 73)], (3.2, 4.9, 5.0, 4.0, .3), (2.0, 3.0, 3.2, 2.6, .3), on=(.0015, .0030, .0032, .0026, .0010)), a([(4, -46.5, 95), (15, -47.5, 90), (26, -51.5, 82), (34, -58, 75)], (2.2, 3.6, 3.4, .3), (1.6, 2.4, 2.4, .3), on=(.001, .0020, .0022, .0008)))
    if n == 1:      # short and square, close to the jaw
        for P, w in (([(68, 2, 8), (69, -18, 10), (67, -36, 12), (65, -54, 16)], (3.6, 6.2, 6.0, .4)), ([(66, -16, 22), (65, -36, 24), (62, -56, 28), (56, -76, 36)], (3.4, 6.2, 6.4, .4)), ([(62, -30, 38), (58, -48, 44), (51, -70, 52), (42, -90, 56)], (3.2, 6.2, 6.6, .4)), ([(53, -41, 54), (48, -58, 60), (39, -80, 66), (27, -99, 68)], (3.2, 6.2, 6.6, .4)), ([(42, -49, 67), (37, -65, 72), (28, -86, 76), (15, -105, 76)], (3.0, 5.8, 6.4, .4)), ([(31, -62, 77), (26, -76, 80), (17, -92, 83), (5, -109, 81)], (2.6, 5.4, 6.0, .4)), ([(66, -40, 9), (63, -62, 14), (54, -84, 28), (40, -101, 42)], (3.4, 6.2, 6.4, .4))): a(P, w, (1.6, 2.6, 2.8, .4))
        a([(0, -74, 88), (0, -84, 89), (0, -97, 88), (0, -112, 82)], (3.0, 5.6, 6.4, .4), (1.6, 2.6, 3.2, .4), both=False); tache(6); cap = cheeks(skin, B.off, line_, .0036)
    elif n == 2:    # full and long, in two layers that run to a point
        on = (.002, .0060, .0080, .006, .003)
        for P, w in (([(68, 2, 8), (70, -26, 10), (69, -56, 14), (60, -88, 26), (50, -112, 38)], (3.6, 7.0, 7.6, 6, .4)), ([(65, -18, 24), (65, -44, 28), (61, -74, 36), (50, -104, 46), (37, -132, 54)], (3.4, 7.0, 7.8, 6.4, .4)), ([(58, -34, 44), (56, -58, 50), (49, -88, 58), (37, -120, 64), (24, -150, 66)], (3.2, 7.0, 8.0, 6.6, .4)), ([(46, -46, 63), (42, -68, 69), (35, -98, 75), (24, -132, 76), (12, -162, 73)], (3.0, 6.6, 7.8, 6.6, .4))): a(P, w, (1.8, 3.6, 4.2, 3.6, .5), on=on, free=.42)
        for P, w in (([(64, -52, 6), (58, -80, 20), (48, -106, 34), (38, -126, 44)], (4, 7, 6.6, .4)), ([(46, -82, 44), (38, -106, 54), (27, -132, 60), (17, -152, 62)], (4, 7.4, 6.8, .4))): a(P, w, (2.4, 4, 3.6, .5), on=(.002, .005, .005, .003), free=.35)
        a([(31, -64, 78), (28, -82, 84), (21, -110, 87), (13, -142, 83), (4, -172, 75)], (2.8, 6.2, 7.6, 6.4, .4), (1.8, 3.6, 4.4, 3.6, .5), on=on, free=.40); a([(9, -76, 89), (10, -94, 93), (8, -124, 92), (2, -156, 84)], (2.8, 5.8, 6.0, .4), (1.8, 3.4, 3.8, .5), on=on[:4], free=.38); a([(0, -74, 88), (0, -92, 94), (0, -122, 93), (0, -164, 82)], (2.6, 5.6, 6.0, .4), (1.8, 3.4, 3.8, .5), both=False, on=on[:4], free=.36); tache(-6, 1.06); cap = cheeks(skin, B.off, line_, .0060)
    else:           # chin and lip only
        on = (.0015, .0045, .0060, .003); a([(24, -72, 80), (22, -88, 83), (15, -108, 82), (6, -128, 76)], (2.6, 5.8, 5.8, .4), (1.6, 3.0, 3.2, .4), on=on, free=.5); a([(13, -80, 88), (12, -94, 90), (7, -116, 87), (1, -140, 78)], (2.6, 5.6, 5.6, .4), (1.8, 3.2, 3.4, .4), on=on, free=.45); a([(0, -73, 88), (0, -88, 92), (0, -108, 91), (0, -130, 82)], (2.6, 5.2, 5.4, .4), (1.6, 3.2, 3.4, .4), both=False, on=on, free=.45)
        a([(33, -70, 74), (30, -84, 76), (22, -100, 78), (12, -114, 78)], (2.0, 4.4, 4.6, .4), (1.4, 2.4, 2.6, .4), on=on, free=.6); tache(-14, 1.02); cap = cheeks(skin, B.off, [(0, -.0445), (.22, -.0460), (.36, -.0520), (.44, -.0640), (.50, -.0800), (.58, -.12), (3.2, -.13)], .0032)
    return B.done(cap)


if __name__ == '__main__':
    n = int(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else '../../assets/people'; sc = Sculpt('m'); h = make(n, sc); y = sc.f.head.y
    g = Piece('beard', h.paint, 'head', h.fn, (-.10, y - .19, -.05), (.10, y + .03, .13), .0014, (2000, 2600, 1300)[n - 1], edge=.005, cull=False); g.solo = True; forge(f'beard{n}', [g], sc.rig.bones, out, 512, dict(hair=h.col[0], dyed=1, body='m', seat=sc.rig.seat)); sc.finish(f'{out}/beard{n}.bin')
