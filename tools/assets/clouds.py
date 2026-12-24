"""Sculpted cumulus panorama (tiles horizontally). R = sun light, G = height/ambient, A = coverage."""
import sys
import numpy as np
from PIL import Image
from kit import fbm, norm

W, H = 2048, 768


def build(path, seed=4):
    rg = np.random.default_rng(seed); z = np.full((H, W), -1e3); N = np.zeros((H, W, 3)); top = np.zeros((H, W)); cov = np.zeros((H, W)); light = np.zeros((H, W)); amb = np.zeros((H, W))
    yy, xx = np.mgrid[0:H, 0:W].astype(float); q = np.stack([xx.ravel() / 40, yy.ravel() / 40, xx.ravel() * 0], 1)
    ang = xx / W * 2 * np.pi; cyl = np.stack([np.cos(ang).ravel() * 9, yy.ravel() / 36, np.sin(ang).ravel() * 9], 1)
    f1 = fbm(cyl, 5).reshape(H, W) - .5; f2 = fbm(cyl * 3.1 + 5, 4).reshape(H, W) - .5
    sx, sy = xx + f1 * 74 + f2 * 26, yy + f2 * 30 + f1 * 40
    sun = norm(np.array([-.66, .6, .45])); clouds = []
    for row, (base, n, s) in enumerate([(110, 13, .4), (205, 6, .74), (400, 3, 1.0)]):
        for i in range(n): clouds.append((base + rg.normal() * 14 * s, (i + rg.uniform(-.3, .3)) / n * W, s * rg.uniform(.65, 1.25), row))
    for base, cx, s, row in clouds:
        z = np.full((H, W), -1e3); nm = np.zeros((H, W, 3)); w = 230 * s; puffs = []
        for k in range(46):
            u = rg.normal() * .42; hmax = np.exp(-(u * 1.5) ** 2) * (150 + 60 * rg.random()) * s; v = rg.random() ** 1.3 * hmax; r = (58 - 26 * v / (hmax + 1)) * s * rg.uniform(.6, 1.15); puffs.append((cx + u * w, base + v, r, rg.uniform(-25, 25) * s))
        for px, py, r, pz in puffs:
            for o in (-W, 0, W):
                if px + o + r * 1.3 < 0 or px + o - r * 1.3 > W: continue
                x0, x1 = max(0, int(px + o - r * 1.6)), min(W, int(px + o + r * 1.6)); y0, y1 = max(0, int(py - r * 1.6)), min(H, int(py + r * 1.6))
                if x1 <= x0 or y1 <= y0: continue
                S = np.s_[y0:y1, x0:x1]; dx, dy = (sx[S] - px - o) / r, (sy[S] - py) / r; d2 = dx * dx + dy * dy; hz = pz + r * np.sqrt(np.maximum(1 - d2, 0)); m = (d2 < 1) & (hz > z[S]); z[S] = np.where(m, hz, z[S])
                for c, a in enumerate((dx, dy, np.sqrt(np.maximum(1 - d2, 0)))): nm[S][..., c][m] = a[m]
        a = (z > -900).astype(float); a *= np.clip((yy - base + 26 * s + f1 * 60) / (34 * s), 0, 1)
        from scipy.ndimage import gaussian_filter as G
        a = G(a, 2.2 * s + .8, mode=('nearest', 'wrap')); n = np.stack([G(nm[..., c], 3.2 * s, mode=('nearest', 'wrap')) for c in range(3)], -1); hgt = np.clip((yy - base) / (190 * s), 0, 1)
        l = np.clip(n @ sun * .8 + .3 + f2 * .55 + f1 * .3, 0, 1) * (.42 + .58 * hgt ** .55); ab = np.clip(.3 + .7 * hgt + f1 * .4, 0, 1)
        light = light * (1 - a) + l * a; amb = amb * (1 - a) + ab * a; cov = cov * (1 - a) + a
    im = np.stack([light, amb, cov * 0, cov], -1)[::-1]; Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8), 'RGBA').save(path, quality=84, exact=True)


if __name__ == '__main__': build(sys.argv[1])
