"""Makes packed models small to download, without changing how they look.

Positions become 16-bit steps inside their bounding box, neighbours are stored as differences, bytes are grouped by
weight, and the whole file is gzipped. The browser undoes it while loading (src/render/assets.ts). Files that are
already packed are left alone.

python pack.py [folder or file …]      default: ../../assets
"""
import sys, os, json, gzip, struct, glob
import numpy as np
from PIL import Image
DT = dict(float32=np.float32, uint32=np.uint32, uint16=np.uint16, uint8=np.uint8, int8=np.int8)


def read(path):
    b = open(path, 'rb').read()
    if b[:2] == b'\x1f\x8b': return None
    n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); return m, {k: np.frombuffer(b, DT[d['t']], d['n'], 4 + n + d['o']).copy() for k, d in m['buffers'].items()}


def group(B, k):
    """buffers that share one mesh: 'x.pos' belongs with 'x.idx'"""
    p = k.rsplit('.', 1)[0] + '.' if '.' in k else ''; return p


def tidy(B, meta):
    """neighbouring triangles next to each other, vertices in the order they are used"""
    for k in [k for k in B if k == 'idx' or k.endswith('.idx')]:
        p = group(B, k); f = B[k].reshape(-1, 3).astype(np.int64); pos = B[p + 'pos']; ps = 4 if pos.dtype == np.uint16 else 3; n = len(pos) // ps
        if len(f) == 0: continue
        c = pos.reshape(n, ps)[:, :3].astype(float)[f].mean(1); c = (c - c.min(0)) / (np.ptp(c, 0).max() + 1e-9); q = (c * 1023).astype(np.uint64); key = np.zeros(len(f), np.uint64)
        for bit in range(10):
            for a in range(3): key |= ((q[:, a] >> np.uint64(bit)) & np.uint64(1)) << np.uint64(3 * bit + a)
        if k == 'idx' and 'regions' in meta: part = np.zeros(len(f), int); [part.__setitem__(slice(a // 3, (a + c) // 3), i) for i, (a, c) in enumerate(meta['regions'].values())]; f = f[np.lexsort((key, part))]     # a body is cut into parts that can be left out
        else: f = f[np.argsort(key, kind='stable')]
        u, first = np.unique(f, return_index=True); order = u[np.argsort(first)]; new = np.full(n, -1, np.int64); new[order] = np.arange(len(order)); f = new[f]; B[k] = f.reshape(-1).astype(np.uint16 if len(order) < 65536 else np.uint32)
        for j in list(B):
            if j != k and group(B, j) == p and len(B[j]) % n == 0: s = len(B[j]) // n; B[j] = B[j].reshape(n, s)[order].reshape(-1)


def encode(a, stride):
    if a.dtype == np.int8: a = a.view(np.uint8)
    v = a.reshape(-1, stride); d = v.copy(); d[1:] -= v[:-1]; w = a.dtype.itemsize; return d.reshape(-1).view(np.uint8).reshape(-1, w).T.reshape(-1).tobytes()


def pack(path):
    r = read(path)
    if r is None: return None
    meta, B = r; was = os.path.getsize(path); tidy(B, meta); out, buf = [], {}; o = 0
    for k, a in B.items():
        t = [n for n, d in DT.items() if d == a.dtype][0]; e = dict(n=int(a.size), t=t); leaf = k.rsplit('.', 1)[-1]
        if t == 'float32' and leaf == 'pos': v = a.reshape(-1, 3); lo, hi = v.min(0), v.max(0); a = np.round((v - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype(np.uint16).reshape(-1); e['q'] = [lo.tolist(), hi.tolist()]; e['c'] = 'uint16'
        n = next((len(B[j]) // (4 if B[j].dtype == np.uint16 else 3) for j in B if j == (k.rsplit('.', 1)[0] + '.pos' if '.' in k else 'pos')), 0); s = 1 if leaf == 'idx' else max(1, a.size // n) if n and a.size % n == 0 else 1
        if a.dtype == np.float32: raw = a.tobytes()
        else: raw = encode(a, s); e['s'] = s
        e['o'] = o; buf[k] = e; out.append(raw); o += len(raw)
    meta['buffers'] = buf; c = path[:-4] + '_c.avif'
    if os.path.exists(c): meta['dyed'] = Image.open(c).mode == 'RGBA'
    j = json.dumps(meta, separators=(',', ':')).encode(); z = gzip.compress(struct.pack('<I', len(j)) + j + b''.join(out), 9, mtime=0); open(path, 'wb').write(z); return was, len(z)


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); T = [0, 0]
    for a in sys.argv[1:] or [os.path.join(here, '../../assets')]:
        for p in sorted(glob.glob(a + '/**/*.bin', recursive=True)) if os.path.isdir(a) else [a]:
            r = pack(p)
            if r: T[0] += r[0]; T[1] += r[1]; print(f'{os.path.basename(p):24} {r[0] // 1024:6} KB -> {r[1] // 1024:6} KB')
    print(f'{T[0] // 1024} KB -> {T[1] // 1024} KB')
