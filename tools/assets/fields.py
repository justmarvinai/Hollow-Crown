"""Everything that belongs to the Upper Fields and the cellar under them.   FIELDS_CACHE=<folder> python fields.py [name …]

Writes assets/world/fields.bin; then `python pack.py ../../assets/world/fields.bin`. The folder keeps finished models, so one change takes seconds. Houses are in crofts.py, the cellar in cellar.py, the beetles in vermin.py, wagon, mule and clock in haul.py.
"""
import os, sys, pickle, time
from build import orient, bake_ao, write
from crofts import CROFTS, HUGE
from vermin import BUGS
try: from cellar import CELLAR
except ImportError: CELLAR = {}
try: from haul import HAUL
except ImportError: HAUL = {}

if os.environ.get('ROADSIDE'): from haul import ROADSIDE; HAUL = {**HAUL, **ROADSIDE}      # to look at them
LIST = {**CROFTS, **CELLAR, **BUGS, **HAUL}


def make(name):
    t = time.time(); fd = os.dup(1)
    try: r = LIST[name]()
    except Exception: import traceback; print(name, 'FAILED', traceback.format_exc()[-900:], flush=True); return
    os.dup2(os.open(os.devnull, os.O_WRONLY), 1); body, leaf = r if isinstance(r, tuple) else (r, None); body = orient(body); loose = name in BUGS or name in HAUL or name in ('mill_sails', 'mill_door', 'mill_bar', 'grille', 'wheel', 'ledger'); out = {name: bake_ao(body, 1.5 if name in HUGE else .6 if not loose else .3, 20, not loose, .85)}
    if leaf is not None: out[name + '_leaf'] = leaf
    os.dup2(fd, 1); os.close(fd); pickle.dump(out, open(f'{CACHE}/{name}.pkl', 'wb')); print(f'{name:16s}', {k: len(g['f']) for k, g in out.items()}, body['v'].min(0).round(2), body['v'].max(0).round(2), round(time.time() - t, 1), 's', flush=True)


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    CACHE = os.environ.get('FIELDS_CACHE', '/tmp/fields'); os.makedirs(CACHE, exist_ok=True); names = [n for n in (sys.argv[1:] or list(LIST)) if n in LIST]
    with ProcessPoolExecutor(3) as ex: list(ex.map(make, names))
    res = {}; missing = [n for n in LIST if not os.path.exists(f'{CACHE}/{n}.pkl')]
    for n in LIST:
        if n not in missing: res.update(pickle.load(open(f'{CACHE}/{n}.pkl', 'rb')))
    write('../../assets/world/fields.bin', res); print('fields', os.path.getsize('../../assets/world/fields.bin') // 1024, 'KB', sum(len(g['f']) for g in res.values()), 'tris', 'missing: ' + ' '.join(missing) if missing else '')
