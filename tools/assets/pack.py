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


def unpack(path):
    """a packed file back into numbers, to change something and pack it again"""
    b = gzip.decompress(open(path, 'rb').read()); n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); B = {}
    for k, e in m['buffers'].items():
        d = DT[e.get('c', e['t'])]; size = np.dtype(d).itemsize; raw = np.frombuffer(b, np.uint8, e['n'] * size, 4 + n + e['o'])
        if 's' in e: u = np.uint8 if d == np.int8 else d; a = np.cumsum(raw.reshape(size, -1).T.reshape(-1).copy().view(u).reshape(-1, e['s']), 0, dtype=u).reshape(-1); a = a.view(np.int8) if d == np.int8 else a
        else: a = raw.copy().view(d)
        if 'q' in e: lo, hi = map(np.array, e['q']); a = (a.reshape(-1, 3) / 65535 * (hi - lo) + lo).reshape(-1).astype(np.float32)
        B[k] = a
    return m, B


def calm(m, B, most=.33):
    """a corner of a coat that hangs on the arm while everything around it hangs on the chest gets pulled out into a spike as soon as the arm moves. It does what its neighbours do"""
    P = B['pos'].reshape(-1, 3); nb = len(m['bones']); W = np.zeros((len(P), nb)); np.add.at(W, (np.repeat(np.arange(len(P)), 4), B['si'].astype(int)), B['sw'] / 255.)
    ix = np.unique(np.round(P * 5000).astype(int), axis=0, return_inverse=True)[1].reshape(-1); n = ix.max() + 1; Q = np.zeros((n, nb)); np.add.at(Q, ix, W); Q /= np.bincount(ix)[:, None]
    I = ix[B['idx'].astype(int).reshape(-1, 3)]; E = np.unique(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]], I[:, [1, 0]], I[:, [2, 1]], I[:, [0, 2]]]), axis=0); E = E[E[:, 0] != E[:, 1]]; d = np.bincount(E[:, 0], minlength=n)
    M = np.zeros((n, nb)); np.add.at(M, E[:, 0], Q[E[:, 1]]); M /= np.maximum(d, 1)[:, None]; arm = [i for i, b in enumerate(m['bones']) if b['n'][:3] in ('arm', 'for', 'han')]; bad = (np.abs((Q - M)[:, arm].sum(1)) > most) & (d > 2); at = np.where(bad[ix])[0]
    for i in at: q = M[ix[i]]; o = np.argsort(-q)[:4]; w = q[o] / q[o].sum() * 255; w = np.floor(w).astype(int); w[0] += 255 - w.sum(); B['si'][i * 4:i * 4 + 4] = o; B['sw'][i * 4:i * 4 + 4] = w
    return sorted({tuple(P[i].round(2).tolist()) for i in at})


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
    return store(path, *r)


def store(path, meta, B):
    was = os.path.getsize(path); tidy(B, meta); out, buf = [], {}; o = 0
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
    if sys.argv[1:2] == ['calm']:                                      # python pack.py calm file …: only for models where somebody saw a spike
        for f in sys.argv[2:]: m, B = unpack(f); print(os.path.basename(f), calm(m, B), store(f, m, B))
        sys.exit()
    for a in sys.argv[1:] or [os.path.join(here, '../../assets')]:
        for p in sorted(glob.glob(a + '/**/*.bin', recursive=True)) if os.path.isdir(a) else [a]:
            r = pack(p)
            if r: T[0] += r[0]; T[1] += r[1]; print(f'{os.path.basename(p):24} {r[0] // 1024:6} KB -> {r[1] // 1024:6} KB')
    print(f'{T[0] // 1024} KB -> {T[1] // 1024} KB')
