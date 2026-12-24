"""python pv.py <model>[,attachment...] <png> [az,el ...] [span=2.25] [y=.95]   quick Cycles look at a forged model"""
import sys
from forge import preview
kv = dict(a.split('=') for a in sys.argv[3:] if '=' in a); v = [tuple(float(x) for x in a.split(',')) for a in sys.argv[3:] if '=' not in a] or [(25, 10), (200, 10), (0, 52)]
m, *ex = sys.argv[1].split(','); preview(m, sys.argv[2], v, extra=ex, span=float(kv.get('span', 2.25)), target=(0, float(kv.get('y', .95)), 0))
