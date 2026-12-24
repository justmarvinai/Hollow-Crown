"""Re-encodes finished textures at the quality the camera distance needs. Run once after baking; files already slim are left alone.
python slim.py [folder …]      default: ../../assets/people ../../assets/ground"""
import glob, io, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
Q = dict(c=66, n=68, m=62)                                           # colour, surface direction, material


def one(f):
    k = f[:-5].rsplit('_', 1)[-1]; size = os.path.getsize(f)
    if k not in Q or size < 60000: return size, size, 99.
    im = Image.open(f); im.load(); big = im.size[0]
    if big > 1024 and k != 'c': im = Image.merge(im.mode, [c.resize((big * 3 // 4,) * 2 if k == 'n' else (big // 2,) * 2, Image.LANCZOS) for c in im.split()])  # channel by channel, or an empty alpha wipes the rest.
    # the largest sheets hold more than the camera ever sees
    b = io.BytesIO(); im.save(b, 'AVIF', quality=Q[k], subsampling='4:4:4' if k != 'c' or im.mode == 'RGBA' else '4:2:0', speed=6); n = len(b.getvalue())
    if n > size * .86: return size, size, 99.
    back = Image.open(io.BytesIO(b.getvalue())); a, c = np.asarray(im, float), np.asarray(back.convert(im.mode), float); open(f, 'wb').write(b.getvalue()); return size, n, 10 * np.log10(255 ** 2 / max(1e-9, ((a - c) ** 2).mean()))


if __name__ == '__main__':
    fs = [f for d in (sys.argv[1:] or ['../../assets/people', '../../assets/ground']) for f in (sorted(glob.glob(d + '/*.avif')) if os.path.isdir(d) else [d])]
    with ThreadPoolExecutor(3) as ex: R = list(ex.map(one, fs))
    for f, (a, b, p) in zip(fs, R):
        if b < a and a > 500000: print(f'{os.path.basename(f):28s}{a // 1024:6d} -> {b // 1024:5d} KB  {p:.1f} dB')
    print(f'{sum(r[0] for r in R) / 1e6:.1f} -> {sum(r[1] for r in R) / 1e6:.1f} MB, worst {min(r[2] for r in R):.1f} dB')
