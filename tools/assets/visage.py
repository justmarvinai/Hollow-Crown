"""Heads in the style of the model sheets: clear planes, strong brows, painted eyes. One sculpt, driven by measurements.

Local space: x to the outside (both sides are the same), y up from the line of the eyes, z forward from the ear line. Metres.
"""
from figure import *

MAN = dict(
    rows=[.100, .080, .065, .045, .022, .002, -.018, -.038, -.058, -.074, -.0847, -.0954, -.104, -.1105],
    wide=[.030, .046, .0575, .0650, .0685, .0680, .0680, .0675, .0668, .0655, .0560, .0432, .0320, .0240],
    front=[.045, .066, .0775, .0855, .0890, .0850, .0835, .0830, .0835, .0835, .0825, .0808, .0775, .0700],
    back=[-.050, -.060, -.065, -.065, -.060, -.050, -.036, -.026, -.018, -.010, .006, .026, .040, .046],
    mid=[0, 0, 0, 0, 0, .002, .004, .006, .010, .018, .036, .050, .056, .056],
    square=[2.0, 2.1, 2.3, 2.5, 2.7, 2.6, 2.5, 2.5, 2.6, 2.7, 2.8, 2.8, 2.7, 2.5],
    skull=((0, .036, -.012), (.0725, .087, .0965)), eye=(.0336, .0004, .0655), ball=.0158, open=(.0178, .0058, .0049), tilt=.02, corner=-.0010, iris=(.0074, '7d4a1c'), lash=.0016, wing=0.,
    brow=[(6.8, -24.5), (6.8, -24.5), (24.6, -25.2), (44, -30.6), (54, -26.4), (61.6, -12.0), (61.6, -12.0), (50.4, -17.3), (34.3, -17.3), (18, -13.2), (9.4, -10.8), (9.4, -10.8)], brow_bone=1.15, socket=.0135,
    nose=dict(top=.014, tip=-.0345, out=.1125, bridge=.0870, w0=.0072, w1=.0088, wing=.0108, hole=.75), lips=dict(y=-.0612, half=.0325, up=.0052, low=.0085, full=.50, colour=.26, bow=.15), cheek=.9, hollow=0,
    chin=dict(y=-.0970, z=.0765, r=(.0255, .0120, .0140)), ear=dict(c=(.0800, -.0200, -.012), r=(.0068, .0325, .0215), out=.62, lean=-.20), skin='d28e62', brows='3a2620', contour=1.)


WOMAN = dict(
    rows=[.100, .080, .065, .045, .022, .002, -.018, -.038, -.054, -.0668, -.080, -.0897, -.0994, -.1076, -.1135],
    wide=[.030, .046, .0575, .0655, .0692, .0700, .0697, .0680, .0642, .0596, .0523, .0453, .0345, .0235, .0156],
    front=[.045, .068, .0790, .0870, .0890, .0845, .0830, .0825, .0825, .0820, .0812, .0800, .0780, .0745, .0660],
    back=[-.050, -.060, -.065, -.065, -.060, -.050, -.036, -.026, -.018, -.010, .006, .022, .034, .042, .048],
    mid=[0, 0, 0, 0, 0, .002, .004, .006, .010, .018, .034, .046, .052, .054, .054],
    square=[2.0, 2.1, 2.2, 2.35, 2.5, 2.4, 2.3, 2.3, 2.3, 2.3, 2.3, 2.25, 2.2, 2.1, 2.0],
    skull=((0, .036, -.012), (.0725, .0865, .0940)), eye=(.0384, -.0004, .0640), ball=.0168, open=(.0172, .0056, .0062), tilt=.10, corner=-.0010, iris=(.0068, '7c4c22'), lash=.0022, wing=0., liner=1., fold=0,
    brow=[(14.2, -9.6), (13.6, -15.4), (23, -19.4), (33, -23.2), (41.5, -26.8), (50.5, -28.2), (58.5, -26.0), (65.0, -19.4), (65.0, -19.4), (52.5, -21.8), (45, -20.6), (37.8, -16.8), (28, -11.8), (19.5, -8.6)], brow_bone=.62, socket=.0128,
    nose=dict(top=.012, tip=-.0420, out=.1080, bridge=.0840, w0=.0060, w1=.0076, wing=.0112, hole=.62, gap=.0088, soft=.0135, under=.55), lips=dict(y=-.0720, half=.0282, up=.0100, low=.0142, full=1., colour=1., bow=.20, drop=1.), cheek=1.05, hollow=0,
    chin=dict(y=-.0985, z=.0745, r=(.0175, .0130, .0140)), ear=dict(c=(.0790, -.0195, -.012), r=(.0062, .0300, .0185), out=.55, lean=-.20), skin='dc966a', brows='33201a', contour=.12, smoke=1., sclera='f0c897')


LINER = [(-19.0, -4.4), (-15.7, .8), (-9.5, 6.4), (-3, 9.2), (3, 10.2), (9.5, 9.8), (17, 8.4), (24.6, 5.6), (24.6, 5.6), (20.0, .2), (15.2, -4.6), (9.4, -8.2), (3.5, -8.6), (3, -3), (0, 2), (-7, 1.5), (-13.5, -2.6)]                    # the painted lid of the woman's sheet, in mm from the middle of the eye


def like(base, jaw=1., cheekw=1., brow_dy=0., brow_k=1., **change):
    """another person from the same sculpt: jaw and cheeks wider or narrower, brows moved, anything else replaced"""
    f = {**base, **change}; r = np.array(f['rows']); k = 1 + (jaw - 1) * ss(-.035, -.075, r) + (cheekw - 1) * ss(-.075, -.035, r) * ss(.03, -.005, r); f['wide'] = list(np.array(f['wide']) * k); b = np.array(f['brow'], float); mid = b.mean(0); f['brow'] = [tuple(q) for q in (b - mid) * A(1, brow_k) + mid + A(0, brow_dy)]; return f


sub = lambda f, k, **c: {**f[k], **c}
FACES = dict(
    m=[MAN,
       like(MAN, jaw=1.06, cheekw=1.03, brow_dy=1.2, brow_k=.92, tilt=-.03, iris=(.0072, '5e6b52'), open=(.0172, .0054, .0048), brow_bone=1.4, cheek=1.12, nose=sub(MAN, 'nose', tip=-.0360, out=.1150, w0=.0080, w1=.0108, wing=.0128, bridge=.0890), lips=sub(MAN, 'lips', y=-.0632, half=.0340, full=.42), chin=sub(MAN, 'chin', y=-.0985, r=(.0290, .0125, .0145)), lines=1.),
       like(MAN, jaw=.93, cheekw=.985, brow_dy=-1.6, brow_k=.78, tilt=.05, iris=(.0076, '4c7186'), open=(.0182, .0066, .0054), brow_bone=.8, cheek=1.1, nose=sub(MAN, 'nose', tip=-.0350, out=.1105, w0=.0064, w1=.0078, wing=.0098, bridge=.0862), lips=sub(MAN, 'lips', half=.0300, full=.62, up=.0060, low=.0095, colour=.34), chin=sub(MAN, 'chin', r=(.0205, .0118, .0140)), contour=.7),
       # three men of Harrow Cross: a broad old one, a long thin one, a round one
       like(MAN, jaw=1.10, cheekw=1.05, brow_dy=-.6, brow_k=1.18, tilt=-.10, iris=(.0070, '5a4632'), open=(.0168, .0048, .0046), brow_bone=1.6, cheek=1.0, nose=sub(MAN, 'nose', tip=-.0385, out=.1165, w0=.0086, w1=.0122, wing=.0142, bridge=.0895), lips=sub(MAN, 'lips', y=-.0650, half=.0330, full=.36), chin=sub(MAN, 'chin', y=-.0985, r=(.0300, .0130, .0150)), lines=1.5, age=1.),
       like(MAN, jaw=.88, cheekw=.95, brow_dy=-2.6, brow_k=.70, tilt=-.02, iris=(.0072, '6b7a6e'), open=(.0170, .0058, .0050), brow_bone=.9, cheek=1.35, nose=sub(MAN, 'nose', tip=-.0415, out=.1185, w0=.0062, w1=.0074, wing=.0100, bridge=.0900), lips=sub(MAN, 'lips', y=-.0655, half=.0290, full=.40), chin=sub(MAN, 'chin', y=-.0995, r=(.0185, .0120, .0145)), lines=1.3, age=.8),
       like(MAN, jaw=1.09, cheekw=1.07, brow_dy=-1.2, brow_k=.95, tilt=.02, iris=(.0074, '4a6a55'), open=(.0168, .0060, .0050), brow_bone=.8, cheek=.75, nose=sub(MAN, 'nose', tip=-.0330, out=.1120, w0=.0078, w1=.0110, wing=.0130, bridge=.0860), lips=sub(MAN, 'lips', half=.0330, full=.60, up=.0060, low=.0095, colour=.36), chin=sub(MAN, 'chin', r=(.0260, .0125, .0140)), lines=.8, age=.35),
       # Hob: a wide face that expects bad news, ears that heard it already, three days without a razor
       like(MAN, jaw=1.07, cheekw=1.04, brow_dy=-2.4, brow_k=.88, tilt=-.07, iris=(.0074, '6f5a2c'), open=(.0172, .0064, .0052), brow_bone=1.15, cheek=1.0, nose=sub(MAN, 'nose', tip=-.0370, out=.1180, w0=.0092, w1=.0112, wing=.0136, bridge=.0885), lips=sub(MAN, 'lips', y=-.0640, half=.0335, full=.48), chin=sub(MAN, 'chin', y=-.0975, r=(.0270, .0125, .0140)), ear=dict(c=(.0815, -.0185, -.012), r=(.0070, .0355, .0240), out=.80, lean=-.20), lines=1.25, age=.7, stubble=.75)],
    f=[WOMAN,
       like(WOMAN, jaw=1.05, cheekw=1.035, brow_dy=-1.8, brow_k=.86, tilt=.04, iris=(.0070, '5c7a4a'), open=(.0168, .0074, .0062), nose=sub(WOMAN, 'nose', tip=-.0398, out=.1065, w0=.0066, w1=.0088, wing=.0122, bridge=.0828), lips=sub(WOMAN, 'lips', y=-.0705, half=.0270), cheek=1.2, chin=sub(WOMAN, 'chin', r=(.0195, .0125, .0140)), smoke=.35, lash=.0022, liner=.45, freckle=1.),
       like(WOMAN, jaw=.94, cheekw=.98, brow_dy=-.6, brow_k=.80, tilt=.16, iris=(.0068, '3f5d74'), open=(.0170, .0062, .0056), nose=sub(WOMAN, 'nose', tip=-.0438, out=.1100, w0=.0056, w1=.0066, wing=.0100, bridge=.0855), lips=sub(WOMAN, 'lips', y=-.0735, half=.0288, up=.0074, low=.0122), cheek=1.15, chin=sub(WOMAN, 'chin', y=-.1000, r=(.0160, .0130, .0145)), smoke=.7, lash=.0022, liner=.75),
       # two women of Harrow Cross: an old one and a broad one
       like(WOMAN, jaw=1.04, cheekw=1.0, brow_dy=-.8, brow_k=.78, tilt=-.02, iris=(.0068, '6d7f8a'), open=(.0162, .0050, .0052), nose=sub(WOMAN, 'nose', tip=-.0445, out=.1125, w0=.0066, w1=.0088, wing=.0118, bridge=.0860, under=.8), lips=sub(WOMAN, 'lips', y=-.0730, half=.0268, up=.0050, low=.0082), cheek=1.35, chin=sub(WOMAN, 'chin', y=-.0995, r=(.0195, .0130, .0150)), smoke=.0, lash=.0012, liner=.15, contour=.35, lines=1.6, age=1.),
       like(WOMAN, jaw=1.09, cheekw=1.06, brow_dy=-1.0, brow_k=.92, tilt=.02, iris=(.0070, '6a4a2a'), open=(.0168, .0064, .0058), nose=sub(WOMAN, 'nose', tip=-.0390, out=.1070, w0=.0070, w1=.0096, wing=.0128, bridge=.0830), lips=sub(WOMAN, 'lips', y=-.0712, half=.0286), cheek=.9, chin=sub(WOMAN, 'chin', r=(.0215, .0130, .0145)), smoke=.2, lash=.0017, liner=.3, freckle=.6, lines=.8, age=.4),
       # Maud: strong bones, tired eyes that miss nothing
       like(WOMAN, jaw=1.075, cheekw=1.03, brow_dy=.5, brow_k=.98, tilt=-.03, iris=(.0070, '5f7365'), open=(.0168, .0058, .0056), brow_bone=.85, nose=sub(WOMAN, 'nose', tip=-.0428, out=.1125, w0=.0072, w1=.0094, wing=.0124, bridge=.0862), lips=sub(WOMAN, 'lips', y=-.0722, half=.0292, up=.0070, low=.0108), cheek=1.28, chin=sub(WOMAN, 'chin', y=-.0990, r=(.0215, .0132, .0150)), smoke=.12, lash=.0015, liner=.25, contour=.3, lines=1.25, age=.75),
       # Perrin: long bones, straight brows, freckles, and a look that has already found the way out
       like(WOMAN, jaw=1.02, cheekw=1.0, brow_dy=-1.6, brow_k=.60, tilt=.02, iris=(.0072, '8a7a34'), open=(.0168, .0056, .0054), brow_bone=.95, nose=sub(WOMAN, 'nose', tip=-.0405, out=.1130, w0=.0064, w1=.0080, wing=.0114, bridge=.0866), lips=sub(WOMAN, 'lips', y=-.0705, half=.0290, up=.0066, low=.0098, full=.8, colour=.5), cheek=1.22, hollow=.4, chin=sub(WOMAN, 'chin', y=-.0990, r=(.0200, .0130, .0150)), smoke=.05, lash=.0012, liner=.12, contour=.45, freckle=.9, lines=.45, age=.2, ear=dict(c=(.0805, -.0190, -.012), r=(.0064, .0325, .0215), out=.70, lean=-.20))])


class Head:
    def __init__(s, f, eye_y): s.f, s.y = f, eye_y; r = np.array(f['rows'][::-1]); g = lambda k: np.array(f[k][::-1]); s.loft = Loft(r, g('wide'), g('wide'), g('front') - g('mid'), g('mid') - g('back'), 0, g('mid'), g('square'), caps=((f['rows'][-1] + .0065, .0065), (.070, .035))); s.eye = A(*f['eye']); s.brow = A(*f['brow']) * A(.001, -.001)
    def local(s, p): return np.column_stack([np.abs(p[:, 0]), p[:, 1] - s.y, p[:, 2]])

    def opening(s, q):
        """positive between the lids"""
        f = s.f; c = s.eye; w, up, lo = f['open']; x = (q[:, 0] - c[0]) / w; y = q[:, 1] - c[1] - f['tilt'] * (q[:, 0] - c[0]) - f['corner'] * -x; out_ = np.maximum(np.abs(x) - 1, 0) * w; k = np.clip(1 - np.abs(x) ** 2.1, 0, 1); a = np.clip(1 - np.abs((x + .12) / 1.12) ** 2.4, 0, 1); return np.minimum(up * np.minimum(k, a) ** .62 - y, y + lo * k ** .85) - out_ * .9

    def brow_at(s, q):
        """signed distance to the eyebrow as seen from the front, positive inside"""
        if not hasattr(s, 'bm'):
            c = curve(s.brow, 10); c = np.column_stack([nd.gaussian_filter1d(c[:, i], 2.5, mode='wrap') for i in (0, 1)]); from skimage.measure import points_in_poly
            g = np.arange(-.004, .080, .0004); h = np.arange(-.004, .045, .0004); X, Y = np.meshgrid(g, h); m = points_in_poly(np.column_stack([X.ravel(), Y.ravel()]), c).reshape(X.shape); s.bm = ((nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * .0004).astype(np.float32)
        return np.where(q[:, 2] > .02, _bilin(s.bm, (q[:, 0] + .004) / .0004, (q[:, 1] + .004) / .0004), -.02)

    def liner_at(s, e):
        """signed distance to the painted lid, positive inside. e: from the middle of the eye"""
        if not hasattr(s, 'lm'):
            c = curve(LINER, 10) * .001; from skimage.measure import points_in_poly
            X, Y = np.meshgrid(np.arange(-.030, .036, .0002), np.arange(-.020, .020, .0002)); m = points_in_poly(np.column_stack([X.ravel(), Y.ravel()]), c).reshape(X.shape); s.lm = ((nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * .0002).astype(np.float32)
        return _bilin(s.lm, (e[:, 0] + .030) / .0002, (e[:, 1] - (s.f['tilt'] - .10) * e[:, 0] + .020) / .0002)

    def __call__(s, p):
        f = s.f; q = s.local(p); x, y, z = q.T; E = lambda c, r: ell(q - A(*c), r); d, _ = s.loft(y, x, z); sk = E(*f['skull']); d = smin(d, sk, .022)
        c = f['chin']; d = smin(d, E((0, c['y'], c['z']), c['r']), .016)
        d = smin(d, E((.0475, -.0200, .0560), (.0220, .0210, .0165 * f['cheek'])), .032)                                     # cheekbone
        if f['hollow']: d = smax(d, -E((.0560, -.0500, .0800), (.0170, .0230, .0200)) - .012 * (1 - f['hollow']), .020)
        d = smax(d, -E((s.eye[0], .0035, .1000), (.0235, f['socket'], .0215)), .012)                                              # eye socket
        b = f['brow_bone']; d = smin(d, seg(q, A(.010, .0190, .0835), A(.046, .0215, .0690), .0060 * b, .0058 * b), .012)
        n = f['nose']; tip = A(0, n['tip'], n['out']); t = np.clip((n['top'] - y) / (n['top'] - n['tip']), -.3, 1.05); zz = n['bridge'] + (n['out'] - n['bridge']) * t; w = n['w0'] + (n['w1'] - n['w0']) * np.clip(t, 0, 1) ** 1.4
        r = np.sqrt((np.abs(x) / w) ** 2.6 + (np.maximum(z - zz + .016, 0) / .016) ** 2.6 + 1e-9) ** (2 / 2.6); wd = (r - 1) * w * .85; wd = smax(wd, .055 - z, .004); wd = smax(wd, np.maximum(y - n['top'] - .012, (n['tip'] - .0030 - .50 * np.maximum(n['out'] - z, 0) - y) * .9), .004); d = smin(d, wd, n.get('soft', .0095))
        d = smin(d, ell(q - tip + A(0, .0006, .0085), (.0096, .0070, .0098)), .006); wg = n['wing']; d = smin(d, E((wg, n['tip'] - .0050, n['out'] - .0200), (.0056, .0062, .0100)), .0070); 
        L = f['lips']; ly = L['y']; ln = ly + .0022 * (x / L['half']) ** 2 * (1 if L['full'] > .8 else -.2); d = smin(d, E((0, ly, .0720), (.034, .022, .0155)), .016); fu = L['full']
        qb = np.column_stack([x, y, z + 6.5 * x * x]); B_ = lambda c, r: ell(qb - A(*c), r); up = B_((.0085, ly + .0030 + .0012 * fu, .0850), (.0190 * L['half'] / .0325, .0034 + .0026 * fu, .0062)); dr = L.get('drop', 0.); lo = B_((0, ly - .0058 - .0016 * fu - .0012 * dr, .0835), (.0205 * L['half'] / .0325, .0042 + .0036 * fu + .0008 * dr, .0078)); d = smin(d, np.minimum(up, lo), .0045)
        cr = np.hypot(y - ln, np.maximum(x - L['half'], 0)) - .0004; d = smax(d, -(cr + .0016 * dr + .0040 * ss(.55, 1.05, np.abs(x) / L['half']) + 9 * (z < .055)), .0030); d = smax(d, -E((0, ly + .0150, .0945), (.0032, .0070, .0036)), .004); d = smax(d, -E((0, ly - .0200, .0990), (.020, .0052, .0110)), .010)
        o = s.opening(q); e = q - s.eye; R = f['ball']; ed = np.linalg.norm(e, axis=1) - R; lid = smax(np.abs(ed - .0016) - .0013, o, .0010); fold = smax(np.abs(ed - .0022) - .0016, np.abs(o + .0042) - .0016, .0014); up_ = e[:, 1] > 0
        d = smin(d, lid, .0045); d = np.where(up_, smin(d, fold, .003), d) if f.get('fold', 1) else d; d = np.minimum(smax(d, np.minimum(-(ed - .011), o), .0008), ed)
        a = f['ear']; v = q - A(*a['c']); ca, sa = np.cos(a['out']), np.sin(a['out']); u = np.column_stack([v[:, 0] * ca + v[:, 2] * sa, v[:, 1], -v[:, 0] * sa + v[:, 2] * ca]); cl, sl = np.cos(a['lean']), np.sin(a['lean']); u = np.column_stack([u[:, 0], u[:, 1] * cl - u[:, 2] * sl, u[:, 1] * sl + u[:, 2] * cl]); r = A(*a['r']); wz = 1 - .32 * np.clip(-u[:, 1] / r[1], 0, 1)
        k = np.hypot(u[:, 1] / r[1], u[:, 2] / (r[2] * wz)); outer = smax((k - 1) * r[2] * .8, np.abs(u[:, 0] + .002) - .0052, .004); bowl = smax((k - .74) * r[2], -(u[:, 0] - .0006), .002); ear = smax(outer, -bowl, .0025); anti = smax(np.abs(k - .52) * r[2] - .0022, np.abs(u[:, 0]) - .0030, .002); anti = smax(anti, -.004 - u[:, 1], .004); ear = smin(ear, anti, .003); return smin(d, ear, .005)

    def paint(s, extra=None):
        """skin, eyes, brows and mouth. The brows take the colour of the hair"""
        f = s.f; b = hexc(f['skin']); hc = hexc(f['brows'])
        def g(x):
            p, n = x['p'], x['n']; q = s.local(p); X, y, z = q.T; n1 = noise(p, 16, 3, 7); n2 = noise(p, 150, 2, 1); G = lambda c, w: np.exp(-(((q - A(*c)) / A(*w)) ** 2).sum(1)); front = z > .035
            c = b * (1.05 + .05 * n1 + .03 * (n2 - .5))[:, None]; low = ss(.10, -.75, n[:, 1]); c = mixc(c, b * A(.60, .43, .36), low * (.30 + .36 * f['contour'])); side = ss(.42, .95, np.abs(n[:, 0])) * ss(-.06, .02, z); kc = f['contour']; c = mixc(c, b * A(.74, .60, .54), side * .68 * (.25 + .75 * kc))
            c = c * (.97 + .07 * ss(.1, .7, n[:, 1]))[:, None]; red = .30 * G((.043, -.026, .070), (.018, .014, .03)) + .22 * G((0, s.f['nose']['tip'], .110), (.012, .010, .018)) + .5 * G((.085, -.02, -.012), (.014, .03, .03)); c = mixc(c, c * A(1.06, .80, .72), np.clip(red, 0, 1)); c = mixc(c, b * A(.56, .40, .36), np.clip(.62 * (.3 + .7 * kc) * ss(.12, .85, x['cav']), 0, 1))
            c = mixc(c, b * A(.60, .44, .40), .62 * (.4 + .6 * kc) * G((s.eye[0], .0105, .083), (.021, .0060, .022)) + .32 * G((s.eye[0], -.0095, .080), (.017, .0042, .02)))                # shade under the brow and below the eye
            N_ = f['nose']; c = mixc(c, b * A(.52, .33, .27), np.clip(N_.get('under', .95) * np.exp(-(X / (N_['wing'] + .0042)) ** 4 - ((y - N_['tip'] + .0085) / .0048) ** 2) * ss(.35, -.35, n[:, 1]), 0, 1) * front * (z > .080)); c = mixc(c, np.minimum(b * 1.22, 1), .5 * np.exp(-(X / .0052) ** 4) * ss(-.036, -.028, y) * ss(.012, .0, y) * front)
            c = mixc(c, b * A(.20, .09, .07), N_['hole'] * np.exp(-((X - N_.get('gap', .0062)) / .0034) ** 2 - ((y - N_['tip'] + .0085 + .10 * (X - .006)) / .0021) ** 2) * ss(.2, -.3, n[:, 1]) * front)
            ea = f['ear']; v = q - A(*ea['c']); er_ = np.hypot(v[:, 1] / ea['r'][1], v[:, 2] / ea['r'][2]); isear = ss(1.10, .92, er_) * ss(.066, .073, X); c = mixc(c, b * A(.58, .34, .26), isear * ss(.80, .45, er_) * .85); c = mixc(c, b * A(.98, .82, .72), isear * ss(.7, .9, er_) * .6)
            if f.get('smoke'): c = mixc(c, b * A(.42, .26, .23), f['smoke'] * np.clip(1.25 * G((s.eye[0] + .003, .0085, .082), (.0190, .0052, .03)), 0, 1))
            L = f['lips']; ly = L['y']; h = L['half']; lx = np.clip(X / h, 0, 1); ln = ly + .0022 * (X / h) ** 2 * (1 if L['full'] > .8 else -.2); top = ln + L['up'] * (1 - lx ** (1.25 if L['full'] > .8 else 1.7)) * (1 - L['bow'] * 1.6 * np.exp(-(X / .0040) ** 2)); bot = ln - (L['low'] * np.clip(1 - (lx / .67) ** 3.2, 0, 1) ** .65 if L['full'] > .8 else L['low'] * np.clip(1 - (lx / .82) ** 2, 0, 1) ** .6); m = ss(-.0007, .0009, np.minimum(top - y, y - bot)) if L['full'] < .8 else ss(-.0014, .0022, np.minimum(top - y, y - bot)) * front * (X < h); lc = np.where((y > ln)[:, None], b * (A(.64, .37, .37) if L['full'] > .8 else A(.72, .40, .36)), b * A(.84, .60, .64) if L['full'] > .8 else b * A(.82, .56, .50)); c = mixc(c, lc, m * L['colour'] * 1.4 if L['full'] < .8 else m * .84); rough = .50 + .10 * (n2 - .5) - .12 * m
            if L['full'] > .8: c = mixc(c, b * A(.64, .40, .42), m * (y < ln) * ss(.0056, .0010, y - ln + L['low']) * .75); c = mixc(c, np.minimum(lc * 1.12 + .02, 1), .7 * np.exp(-((X / .011) ** 2 + ((y - ln + L['low'] * .32) / .0024) ** 2)) * front)
            c = mixc(c, b * A(.42, .22, .18), line(y - ln, .0010, .0008) * ss(h * 1.04, h * .92, X) * front * (.92 if L['full'] < .8 else .62))
            skin = np.ones(len(p)); hair = np.zeros(len(p)); bd = s.brow_at(q); st = .80 + .5 * noise(np.column_stack([X * .8 - y * 1.8, y * .25 + X * .1, 0 * X]), 380, 2, 3); br = ss(-.0006, .0005, bd); c = mixc(c, hc * .80 * np.clip(st, .7, 1.2)[:, None], br); hair = br; skin = skin * (1 - br)
            if f.get('freckle'): c = mixc(c, b * A(.76, .56, .46), f['freckle'] * .55 * ss(.66, .74, noise(q * A(1, 1, .4), 620, 1, 9)) * np.exp(-((y + .019) / .011) ** 2) * ss(.058, .036, X) * front)
            if f.get('stubble'): e_ = np.minimum(np.interp(X, [0, .030, .050, .064, .075], [-.0465, -.047, -.044, -.030, -.012]) - y, .012); c = mixc(c, b * A(.50, .43, .41), f['stubble'] * ss(-.004, .010, e_) * (1 - m) * (.38 + .42 * noise(q, 900, 1, 21)) * ss(-.02, .03, z))
            if f.get('lines'):                                          # a life outdoors: soft folds beside the nose and small ones beside the eyes
                at = .0225 + .19 * (-.040 - y) + 6.5 * (y + .040) ** 2; fold_ = np.exp(-((X - at) / .0022) ** 2) * ss(-.040, -.047, y) * ss(-.066, -.056, y); crow = np.exp(-(np.abs(np.abs(y - .0015) - .16 * (X - .054)) / .0009) ** 2) * ss(.054, .057, X) * ss(.066, .059, X); c = mixc(c, b * A(.70, .52, .46), np.clip(f['lines'] * (.42 * fold_ + .32 * crow), 0, 1) * front)
            if f.get('age'):                                            # three lines across the forehead, one between the brows, tired skin below the eyes
                wav = .0011 * np.sin(X * 120) + .0010 * np.sin(q[:, 0] * 60 + 1); fh = sum(np.exp(-((y - y0 - wav * k_ - .06 * X) / .0008) ** 2) * ss(w_, w_ - .012, X) for y0, k_, w_ in ((.0415, 1, .040), (.0500, -1, .044), (.0580, .7, .034))); fr_ = np.exp(-((X - .0045 - .05 * np.maximum(y - .016, 0)) / .0009) ** 2) * ss(.012, .016, y) * ss(.030, .024, y); ex_, ey_ = X - s.eye[0], y - s.eye[1]; bag_ = np.exp(-((np.hypot(ex_ / .0185, np.minimum(ey_, 0) / .0135) - 1) / .075) ** 2) * ss(-.002, -.006, ey_); c = mixc(c, b * A(.68, .50, .44), np.clip(f['age'] * (.40 * fh + .50 * fr_ + .42 * bag_), 0, 1) * front)
            if extra: c, skin, hair, rough = extra(s, q, x, c, skin, hair, rough)
            o = s.opening(q); e = q - s.eye; ed = np.linalg.norm(e, axis=1) - f['ball']; on = (np.abs(ed) < .0011) & (o > -.0006); near = front & (ed < .0085); w = f['open'][0]; ex = e[:, 0] / w; la = f['lash'] * ((.55 + .75 * ss(-1, .9, ex)) if not f['wing'] else (.28 + .95 * ss(-.7, .9, ex))) * ss(1.12 if f['wing'] else 1.30, .92, ex); up_ = e[:, 1] > f['tilt'] * e[:, 0] - .0006
            lash = ss(la + .0005, la - .0003, np.abs(o + la * .55)) * up_ * near * (ex > -1.05) * (ex < 1.3)
            if f['wing']: wx = np.clip((ex - .62) / .62, 0, 1); lash = np.maximum(lash, ss(.0005, -.0003, np.abs(e[:, 1] - f['tilt'] * e[:, 0] - (.0014 + .0056 * wx ** 1.2 * f['wing'])) - .0030 * (1 - wx) ** .8) * (ex > .60) * (ex < 1.24) * front * (o < .0002))
            if f.get('liner'): lash = np.maximum(lash, ss(-.0007, .0008, s.liner_at(e) - .0030 * (1 - f['liner'])) * ss(.0006, -.0002, o) * (.30 + .70 * ss(-.0085, -.0020, e[:, 1])) * front)
            c = mixc(c, hexc('1b100c'), np.clip(lash, 0, 1) * .95); skin = skin * (1 - lash); lowl = ss(.0013, .0002, np.abs(o + .0004)) * ~up_ * near; c = mixc(c, b * A(.45, .28, .25), lowl * .75); crease = ss(.0011, .0002, np.abs(o + .0050)) * up_ * near * (np.abs(ex) < .95); c = mixc(c, b * A(.50, .33, .29), crease * .7 * f.get('fold', 1))
            R, ic = f['iris']; ic = hexc(ic); ix, iy = e[:, 0] + .0002, e[:, 1] - .0004; er = np.hypot(ix, iy); sc = hexc(f.get('sclera', 'fff0d8')) * (1 - .55 * ss(.0040, .0, o) * up_ - .22 * ss(.003, .0, o) * ~up_)[:, None]; sc = mixc(sc, hexc('5a3424'), ss(.46, .98, np.abs(ex)) * .85); a = np.arctan2(iy, ix); glow = np.clip(.35 - iy / R, 0, 1.3); ir = ic * (.55 + .95 * glow + .25 * (noise(np.column_stack([np.cos(a) * 3, np.sin(a) * 3, er * 60]), 3, 2) - .5))[:, None]; ir = mixc(ir, ic * .18, ss(R * .74, R * .98, er)); ec = mixc(sc, ir, ss(R + .0003, R - .0003, er)); ec = mixc(ec, A(.015, .010, .010), ss(R * .50, R * .42, er)); ec = mixc(ec, A(.03, .018, .015), ss(.0024, .0, o) * up_ * .85); ec = mixc(ec, A(1, .98, .94), ss(.0013, .0008, np.hypot(np.where(p[:, 0] > 0, ix, -ix) + .0020, iy - .0024)))
            if f.get('liner'): ec = mixc(ec, hexc('24140f'), ss(.66, .92, np.abs(ex)) * (.9 * f['liner'] + .1))
            c = np.where(on[:, None], ec, c); skin = np.where(on, 0, skin); hair = np.where(on, 0, hair); rough = np.where(on, .24, rough); return c, 0, np.clip(rough, .2, 1), skin, hair
        return g


@nb.njit(parallel=True, cache=True)
def _bilin(M, u, v):
    H, W = M.shape; o = np.empty(len(u), np.float32)
    for n in nb.prange(len(u)):
        x = min(max(u[n], 0.), W - 1.001); y = min(max(v[n], 0.), H - 1.001); i, j = int(x), int(y); a, b = x - i, y - j; o[n] = (M[j, i] * (1 - a) + M[j, i + 1] * a) * (1 - b) + (M[j + 1, i] * (1 - a) + M[j + 1, i + 1] * a) * b
    return o


# ---------- hair: a few big carved locks instead of many thin ones ----------
@nb.njit(parallel=True, cache=True)
def _locks(P, C, N, W, H, K):
    """distance to flat, pointed locks. C: centre lines, N: which way is out, W, H: half width and thickness"""
    n, m, k = len(P), C.shape[0], C.shape[1]; D = np.empty(n, np.float32); I = np.empty(n, np.int32); T = np.empty(n, np.float32); U = np.empty(n, np.float32)
    for a in nb.prange(n):
        px, py, pz = P[a, 0], P[a, 1], P[a, 2]; best = 9.; acc = 9.; bi = 0; bt = 0.; bu = 0.
        for i in range(m):
            q = 9.; qt = 0.; qj = 0
            for j in range(k - 1):
                ax, ay, az = C[i, j, 0], C[i, j, 1], C[i, j, 2]; dx, dy, dz = C[i, j + 1, 0] - ax, C[i, j + 1, 1] - ay, C[i, j + 1, 2] - az; L = dx * dx + dy * dy + dz * dz + 1e-12; t = min(max(((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / L, 0.), 1.); ex, ey, ez = px - ax - t * dx, py - ay - t * dy, pz - az - t * dz; e = ex * ex + ey * ey + ez * ez
                if e < q: q = e; qt = t; qj = j
            if q > .0036: continue
            j = qj; t = qt; cx = C[i, j, 0] * (1 - t) + C[i, j + 1, 0] * t; cy = C[i, j, 1] * (1 - t) + C[i, j + 1, 1] * t; cz = C[i, j, 2] * (1 - t) + C[i, j + 1, 2] * t; tx, ty, tz = C[i, j + 1, 0] - C[i, j, 0], C[i, j + 1, 1] - C[i, j, 1], C[i, j + 1, 2] - C[i, j, 2]; l = np.sqrt(tx * tx + ty * ty + tz * tz) + 1e-9; tx /= l; ty /= l; tz /= l
            nx = N[i, j, 0] * (1 - t) + N[i, j + 1, 0] * t; ny = N[i, j, 1] * (1 - t) + N[i, j + 1, 1] * t; nz = N[i, j, 2] * (1 - t) + N[i, j + 1, 2] * t; g = nx * tx + ny * ty + nz * tz; nx -= g * tx; ny -= g * ty; nz -= g * tz; l = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; nx /= l; ny /= l; nz /= l
            bx, by, bz = ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx; vx, vy, vz = px - cx, py - cy, pz - cz; u = vx * bx + vy * by + vz * bz; v = vx * nx + vy * ny + vz * nz; s = vx * tx + vy * ty + vz * tz; s = s if (j == 0 and t <= 0.) or (j == k - 2 and t >= 1.) else 0.; w = W[i, j] * (1 - t) + W[i, j + 1] * t; h = H[i, j] * (1 - t) + H[i, j + 1] * t
            r = (abs(u / w) ** 2.4 + abs(v / h) ** 2.0) ** .5; d = (r - 1) * min(w, h) * .9; d = np.sqrt(max(d, 0.) ** 2 + s * s) if d > 0 else d + abs(s) * .5
            if d < best: bi = i; bt = (j + t) / (k - 1); bu = u / w
            c = max(K - abs(acc - d), 0.) / K; acc = min(acc, d) - c * c * c * K / 6; best = min(best, d)
        D[a] = acc; I[a] = bi; T[a] = bt; U[a] = bu
    return D, I, T, U


class Hair:
    """locks: list of (points as (dx, y, z mm) on the sheet, widths px, thickness px). mirrored ones are given once with both=True"""
    def __init__(s, head, f, skin, k=.003, steps=13, base='3b2621', hi='6a473a', lo='190d0b', strands=9., ridge=.0010, gap=.16):
        s.gap = gap; s.skin = skin; s.ridge = ridge; s.h, s.C, s.N, s.W, s.H, s.f, s.k, s.n, s.col, s.strands = head, [], [], [], [], f, k, steps, (base, hi, lo), strands
    def lock(s, P, w, h, both=False, out=None, on=None):
        m = s.f['px']; ey = s.f['eye_y']; P = np.array(P, float); q = np.column_stack([P[:, 0] * m, (ey - P[:, 1]) * m, P[:, 2] / 1000]); c = curve(q, 24, False); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; t = np.linspace(0, L[-1], s.n); c = np.column_stack([np.interp(t, L, c[:, i]) for i in range(3)]); x = np.linspace(0, 1, len(w)); g = np.linspace(0, 1, s.n); W = PchipInterpolator(x, np.array(w, float))(g) * m; H = PchipInterpolator(np.linspace(0, 1, len(h)), np.array(h, float))(g) * m
        for sg in ((1, -1) if both else (1,)):
            C = c * A(sg, 1, 1)
            if on is not None:                                                                                               # lie on the head at this height instead
                want = np.interp(g, np.linspace(0, 1, len(on)), on)
                for _ in range(8): o = norm((C - A(0, .030, -.012)) / A(.0725, .087, .0965) ** 2); C = C + o * (want - s.skin(C + A(0, s.h.y, 0)))[:, None]
            o = norm((C - A(0, .030, -.012)) / A(.0725, .087, .0965) ** 2) if out is None else norm(np.broadcast_to(A(*out) * A(sg, 1, 1), C.shape)); s.C.append(C); s.N.append(o); s.W.append(np.maximum(W, .0008)); s.H.append(np.maximum(H, .0008))
        return s
    def done(s, cap): s.C, s.N, s.W, s.H = (np.array(v) for v in (s.C, s.N, s.W, s.H)); s.cap = cap; return s
    def q(s, p): return np.column_stack([p[:, 0], p[:, 1] - s.h.y, p[:, 2]])
    twist = None
    def field(s, p):
        q = s.q(p); d, i, t, u = _locks(q, s.C, s.N, s.W, s.H, s.k)
        if s.twist: e = s.twist(q); k = e[0] < d; d, i, t, u = (np.where(k, a, b) for a, b in zip(e, (d, i, t, u)))
        return d, i, t, u
    def fn(s, p):
        d, i, t, u = s.field(p); d = d - s.grain(p, i, t, u); return smin(d, s.cap(s.q(p)), .004)
    def grain(s, p, i, t, u): return s.ridge * np.sin(u * s.strands * .55 + i * 2.1 + 2.2 * t) * ss(1.05, .7, np.abs(u)) * ss(1., .75, t) * ss(0, .12, t)
    def paint(s, x):
        p, n = x['p'], x['n']; d, i, t, u = s.field(p); b, hi, lo = (hexc(c) for c in s.col); near = ss(.0030, .0, d); st = noise(np.column_stack([u * 5 + i * 3.7, t * .8 + i, 0 * u]), 2.2, 3, 4); fine = noise(np.column_stack([u * 17 + i * 5.3, t * 1.6, 0 * u]), 2.2, 2, 6); sheen = ss(-.1, .85, n[:, 1]) * ss(0, .25, t) * ss(1., .55, t); k = np.clip(.28 * st + .22 * fine + .55 * sheen * (.6 + .6 * st) - .12, 0, 1) * near
        c = mixc(np.broadcast_to(b, (len(p), 3)), hi, k); e = ss(.68, 1.02, np.abs(u)) * .42 + ss(.16, .0, t) * .30; c = mixc(c, lo, np.clip(e * near + .85 * ss(.10, .75, x['cav']) + .30 * ss(.2, -.6, n[:, 1]) + s.gap * (1 - near), 0, 1)); return c, 0, .58 - .12 * k, 0, 1.


def cap_of(skin, head, line, thick):
    """short hair that follows the head. line: (angle from the front, lowest height), thick: (height, thickness)"""
    a_, l_ = np.array(line).T; h_, t_ = np.array(thick).T
    def cap(q):
        a = np.arctan2(np.abs(q[:, 0]), q[:, 2] + .012); lim = np.interp(a, a_, l_); th = np.interp(q[:, 1], h_, t_) * (.35 + .65 * ss(0, .022, q[:, 1] - lim)); d = skin(np.column_stack([q[:, 0], q[:, 1] + head.y, q[:, 2]])); return smax(d - th, (lim - q[:, 1]) * .8, .0025)
    return cap


def skin_of(f): return Grid(f.full, (-.15, f.Y(f.eye_y) - .15, -.17), (.15, f.Y(f.eye_y) + .20, .13))


def man_hair(f):
    h = f.head; skin = skin_of(f); H = Hair(h, dict(px=f.s, eye_y=f.eye_y), skin, steps=26); L = H.lock
    # thrown up from the brow and over to one side
    L([(2.5, 638, 86), (4.5, 627, 93), (1, 618.5, 74), (-8, 614.8, 46), (-18, 613, 26)], (4.2, 6.4, 6.6, 4.4, .2), (2.2, 3.4, 3.4, 2.6, .3)); L([(9, 635.5, 86), (14.5, 626.5, 86), (14, 618.6, 62), (9.6, 614.2, 38), (5.2, 611.8, 22)], (4.5, 5.4, 5.0, 3.0, .2), (2.2, 3.4, 3.2, 2.2, .3))
    L([(-1.5, 637, 88), (-6.5, 628, 91), (-14, 624, 70), (-22, 622.6, 46), (-30, 621.8, 26)], (2.8, 5.0, 5.4, 4.2, .2), (2.0, 3.0, 3.0, 2.4, .3)); L([(-4.5, 636, 87), (-12.5, 631.6, 82), (-20.5, 631.6, 56), (-27, 633, 34), (-34, 636.2, 18)], (2.2, 3.8, 4.6, 4.2, .2), (1.8, 2.8, 2.8, 2.4, .3))
    L([(-15.5, 636.5, 73), (-21, 637, 54), (-26, 639, 34), (-32.4, 642, 14)], (2.6, 4.2, 4.0, .2), (1.6, 2.6, 2.4, .3))
    L([(13.5, 634.5, 82), (19.5, 631, 64), (22.6, 628, 46), (25.8, 623.8, 30)], (3.0, 4.2, 3.6, .2), (2.0, 2.8, 2.4, .3)); L([(16, 636.5, 75), (22, 634.5, 56), (26.5, 634, 36), (31, 636.8, 16)], (3.2, 4.8, 4.4, .2), (2.0, 2.8, 2.6, .3)); L([(18.5, 641, 62), (23.5, 641, 40), (26.6, 645, 16), (24.8, 652, -4)], (3.2, 5.0, 4.6, .3), (1.8, 2.4, 2.2, .3)); L([(-18.5, 641.5, 62), (-23.5, 642.5, 40), (-25.8, 646, 16), (-24.4, 652.5, -4)], (3.0, 4.6, 4.4, .3), (1.8, 2.4, 2.2, .3))
    # over the crown, then shorter leaves down the back, crossing in the middle
    up = (.003, .0085, .0100, .0095, .005)
    L([(5, 619.6, 54), (3, 616, 24), (1, 617, -10), (-1, 622, -42), (-3, 630, -74)], (3.6, 6.2, 7.4, 6, .3), (2, 3, 3.2, 3, .3), on=up); L([(-6, 620.6, 50), (-11, 620, 18), (-14, 624, -14), (-14, 631, -46), (-11, 640, -76)], (3.6, 6, 7, 5.6, .3), (2, 3, 3.2, 2.8, .3), on=up); L([(12, 621, 48), (14, 620.6, 16), (15.5, 625, -14), (15, 633, -48), (11, 643, -78)], (3.6, 6, 7, 5.6, .3), (2, 3, 3.2, 2.8, .3), on=up)
    lo = (.004, .0095, .0105, .009, .004); L([(1, 620, -30), (.5, 627, -66), (0, 635, -90), (0, 644.5, -104)], (4.5, 8.2, 7.4, .3), (2, 3.2, 3.2, .3), on=(.006, .0125, .0130, .0070)); L([(9, 625, -40), (13.5, 632, -62), (11.5, 645, -88), (1.2, 661.5, -104)], (3, 7.0, 6.4, .3), (1.8, 3, 2.8, .3), both=True, on=lo[1:]); L([(6, 622, -36), (8.8, 632, -70), (6.8, 643, -94), (.6, 655, -105)], (3, 6.8, 6.0, .3), (1.8, 3, 2.8, .3), both=True, on=(.009, .0112, .0104, .004))
    L([(17, 630, 38), (20, 630, 8), (21.5, 635, -20), (20, 643, -46)], (3.4, 5.4, 6, .3), (1.8, 2.6, 2.8, .3), on=lo[:4]); L([(-17, 629, 38), (-20, 629, 8), (-21.5, 634, -20), (-20, 642, -46)], (3.4, 5.4, 6, .3), (1.8, 2.6, 2.8, .3), on=lo[:4]); L([(19, 632, -30), (20, 641, -50), (16, 651, -72), (8.5, 660, -90)], (3, 6, 5.4, .3), (1.6, 2.6, 2.4, .3), both=True, on=lo[1:])
    L([(22.5, 636, 16), (24, 640, -10), (22.5, 648, -36), (19, 656, -56)], (3.4, 5.2, 4.6, .3), (1.6, 2.4, 2.2, .3), both=True, on=(.006, .011, .010, .004))
    return H.done(cap_of(skin, h, [(0, .0566), (.35, .0690), (.62, .054), (.78, .034), (.98, .012), (1.06, -.004), (1.14, -.030), (1.24, -.031), (1.36, .010), (1.85, .012), (2.02, -.004), (2.2, -.034), (2.46, -.070), (3.15, -.082)], [(-.08, .0035), (-.03, .0060), (.01, .0080), (.05, .0120), (.09, .0125)]))


def woman_hair(f):
    """swept back into a coiled bun"""
    h = f.head; skin = skin_of(f); H = Hair(h, dict(px=f.s, eye_y=f.eye_y), skin, steps=26, base='3b231d', hi='7a4a3c', lo='180b08', strands=11., ridge=.0005); L = H.lock
    # front and sides: from the hairline back to the bun
    L([(1.6, 666.2, 87), (3.4, 656, 84), (3.2, 648.4, 58), (2.2, 647, 10), (0, 651, -44)], (2.8, 6.2, 7.2, 6.4, 3), (1.6, 3, 3.2, 3, 2)); L([(-2.6, 666.0, 87), (-6.6, 656.4, 82), (-8, 650, 54), (-6.6, 648.4, 6), (-3, 652, -44)], (2.2, 4.8, 5.8, 5.4, 3), (1.6, 3, 3.2, 3, 2))
    for a, P1, P2, P3, P4, P5 in ((-1, (-13, 658, 74), (-17.4, 654.4, 46), (-15.6, 654, 0), (-23.4, 661.6, 38), (-27.4, 669.4, 28)), (1, (12.6, 656.6, 75), (17, 652.6, 48), (15.6, 652.6, 0), (24, 660.6, 38), (28, 669.6, 28))):
        L([(a * 5.6, 664.8, 85), P1, P2, P3, (a * 7, 656, -48)], (2.2, 4.8, 5.8, 5.6, 3), (1.6, 3, 3.2, 3, 2)); L([(a * 9.4, 664.0, 83), (a * 18, 662.6, 65), P4, (a * 23, 660.6, -4), (a * 11, 661, -54)], (2, 4.4, 5.6, 5.6, 3), (1.4, 2.8, 3.2, 3, 2))
        L([(a * 14.2, 666, 77), (a * 22, 668, 56), P5, (a * 26.6, 668, -12), (a * 13, 666, -62)], (1.8, 4.2, 5.4, 5.4, 3), (1.4, 2.8, 3.2, 3, 2)); L([(a * 18.6, 671.2, 66), (a * 24.4, 676.4, 44), (a * 27.8, 678.4, 18), (a * 26, 677, -18), (a * 14, 671, -68)], (1.8, 4.2, 5.2, 5.2, 3), (1.4, 2.6, 3.2, 3, 2))
        # up from the nape
        for P, w in (([(3.6, 673, -96), (5.0, 688, -96), (4.6, 700, -84), (3.6, 709.5, -72)], (3.6, 6.4, 5.6, 1.0)), ([(8, 672, -92), (14.6, 688, -84), (13.4, 700, -72), (10.4, 709, -62)], (3.6, 6.8, 5.8, 1.0)), ([(12, 669, -84), (22.8, 684, -56), (18.4, 703, -46)], (3, 5.6, 3.4))): L([(a * x, y, z) for x, y, z in P], w, (1.8, 2.8, 1.0), on=(.012, .0105, .0065))
    # the bun: one thick twist of hair, six folds running round and into the eye of the swirl
    cy, cz = 652., -81.; C = A(.0005, (f.eye_y - cy) * f.s, cz / 1000); r = A(18.4 * f.s, 17.0 * f.s, .0450); eye = norm(A(-.10, .16, -1)); e1 = norm(np.cross(A(0, 1, 0), eye)); e2 = np.cross(eye, e1)
    def twist(q):
        v = (q - C) / r; l = np.linalg.norm(v, axis=1) + 1e-9; w = v / l[:, None]; th = np.arccos(np.clip(w @ eye, -1, 1)); a = np.arctan2(w @ e1, w @ e2); a = a + .82 * np.sin(a + .75); ph = 6 * a / (2 * np.pi) + 1.35 * np.exp(-th / .60) + .35 * th; i = np.floor(ph); t = ph - i; fold_ = np.sin(np.pi * np.clip(t, 0, 1)) ** .55 * (1 - .25 * t)
        near = ss(.03, .42, th); d = (l - 1) * r.min() - .0062 * (fold_ - .62) * near * ss(2.9, 2.2, th) + .0105 * np.exp(-(th / .17) ** 2); return d * .72, 40 + np.mod(i, 6), np.clip(.30 + .35 * th / np.pi, 0, 1), 2 * t - 1
    H.twist = twist
    head = cap_of(skin, h, [(0, .0660), (.28, .0745), (.5, .068), (.72, .053), (.90, .034), (1.05, .011), (1.16, -.012), (1.26, -.028), (1.36, -.020), (1.42, .010), (1.85, .010), (2.02, -.008), (2.2, -.038), (2.42, -.060), (2.6, -.062), (3.15, -.062)], [(-.07, .0070), (-.02, .0100), (.02, .0130), (.06, .0135), (.10, .0120)])
    return H.done(head)


HAIR = dict(m=man_hair, f=woman_hair)
