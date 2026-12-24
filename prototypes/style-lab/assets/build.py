"""python build.py <out_dir>  -> assets.bin, assets.json, leaf.png. AO bakes run one mesh per process."""
import sys, os, json, time
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import kit
FAR = {'castle', 'windmill', 'cottage'}


def job(a):
    kind, name, g = a; fd = os.dup(1); os.dup2(os.open(os.devnull, os.O_WRONLY), 1)
    if g is None: import characters; g = characters.ALL[name]()
    if 'ao' not in g: g = kit.bake_ao(g, 6. if name in FAR else .7, 24, True, .45 if name in ('stook', 'cart') else 1.)
    os.dup2(fd, 1); return name, g


if __name__ == '__main__':
    import characters, world
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); t = time.time(); W = world.build(); print('world', round(time.time() - t, 1))
    jobs = [('c', k, None) for k in characters.ALL] + [('w', k, g) for k, g in W.items()]; buf = bytearray(); man = {}
    with ProcessPoolExecutor(4) as ex: res = dict(ex.map(job, jobs))
    def put(a):
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(a.tobytes()); return o
    for k, g in res.items():
        lo, hi = g['v'].min(0), g['v'].max(0); q = np.zeros((len(g['v']), 4), np.uint16); q[:, :3] = np.round((g['v'] - lo) / (hi - lo + 1e-9) * 65535)
        n = np.zeros((len(q), 4), np.int8); n[:, :3] = np.round(np.clip(g['n'], -1, 1) * 127); c = np.zeros((len(q), 4), np.uint8); c[:, :3] = np.round(np.clip(g['c'], 0, 1) * 255); c[:, 3] = np.round(g['ao'] * 255)
        m = np.zeros((len(q), 4), np.uint8); m[:, :3] = np.round(np.clip(g['m'], 0, 1) * 255); uv = np.round(np.clip(g['uv'], 0, 1) * 65535).astype(np.uint16) if k.endswith('_leaf') else None; idx = g['f'].ravel().astype(np.uint32); idx = idx.astype(np.uint16) if len(q) < 65536 else idx
        man[k] = dict(n=len(q), i=len(idx), i16=idx.dtype == np.uint16, lo=lo.round(4).tolist(), hi=hi.round(4).tolist(), p=put(q), nr=put(n), c=put(c), m=put(m), ix=put(idx), **({'uv': put(uv)} if uv is not None else {})); print(f"{k:14s} {len(q):7d} v {len(idx) // 3:7d} t")
    open(f'{out}/assets.bin', 'wb').write(buf); json.dump(man, open(f'{out}/assets.json', 'w')); world.leaf_texture(f'{out}/leaf.png', 256); print('bytes', len(buf), 'total', round(time.time() - t, 1), 's')
