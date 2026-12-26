"""Everything that stands in Hartwood, the Sett and the King's Stand.   WOOD_CACHE=<folder> python woods.py [name …]

Writes assets/world/wood.bin; then `python pack.py ../../assets/world/wood.bin`. The folder keeps finished models, so one change takes seconds. Trees and undergrowth are in timber.py, what people built in lodge.py, the tunnels in sett.py.
"""
import os, sys, pickle, time
from build import orient, bake_ao, write
import timber as W

LIST = {k: (lambda k=k: W.tall(k)) for k in W.KIND}
LIST.update(hazel=lambda: W.hazel(0), hazel2=lambda: W.hazel(1), holly=lambda: W.holly(0), holly2=lambda: W.holly(1), mrockA=lambda: W.mossy((1.9, 1.3, 1.6), 3), mrockB=lambda: W.mossy((1.2, .9, 1.1), 8, .04), mrockC=lambda: W.mossy((2.7, 1.7, 1.9), 15, .065), windfall=lambda: W.fallen(6.4, .42, 4), rotlog=lambda: W.fallen(3.2, .26, 9, '75624c', .8, False), oldstub=lambda: W.stub(.46, .55, 2), snag=lambda: W.stub(.34, 1.9, 6, '7a6a56', False))
for m in ('lodge', 'sett'):
    try: LIST.update(__import__(m).LIST)
    except ImportError: pass
try: from lodge import HUGE, SMALL
except ImportError: HUGE, SMALL = (), ()


def crown():
    from acre import piece2
    return bake_ao(piece2(), .06, 24, True, .8)
LIST['piece2'] = crown


def make(name):
    t = time.time(); fd = os.dup(1)
    try: r = LIST[name]()
    except Exception: import traceback; print(name, 'FAILED', traceback.format_exc()[-900:], flush=True); return
    os.dup2(os.open(os.devnull, os.O_WRONLY), 1); r = r if isinstance(r, dict) and '' in r else {'': r[0], '_leaf': r[1]} if isinstance(r, tuple) else {'': r}; body = orient(r['']); out = {name: body if 'ao' in body else bake_ao(body, 1.5 if name in HUGE else .3 if name in SMALL else .6, 20, name not in SMALL, .85)}
    for k, g in r.items():
        if k: out[name + k] = g if k.endswith('_leaf') else orient(g)
    os.dup2(fd, 1); os.close(fd); pickle.dump(out, open(f'{CACHE}/{name}.pkl', 'wb')); print(f'{name:16s}', {k: len(g['f']) for k, g in out.items()}, body['v'].min(0).round(2), body['v'].max(0).round(2), round(time.time() - t, 1), 's', flush=True)


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    CACHE = os.environ.get('WOOD_CACHE', '/tmp/wood'); os.makedirs(CACHE, exist_ok=True); names = [n for n in (sys.argv[1:] or list(LIST)) if n in LIST]
    with ProcessPoolExecutor(3) as ex: list(ex.map(make, names))
    res = {}; missing = [n for n in LIST if not os.path.exists(f'{CACHE}/{n}.pkl')]
    for n in LIST:
        if n not in missing: res.update(pickle.load(open(f'{CACHE}/{n}.pkl', 'rb')))
    write('../../assets/world/wood.bin', res); print('wood', os.path.getsize('../../assets/world/wood.bin') // 1024, 'KB', sum(len(g['f']) for g in res.values()), 'tris', 'missing: ' + ' '.join(missing) if missing else '')
