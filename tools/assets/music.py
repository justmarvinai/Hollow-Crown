"""Music for the duels, played by instruments made from arithmetic. usage: python music.py [outdir] [only,these]
The Long Acre is a jig for threshers in D dorian, 6/8. Three layers of the same length run at the same time: `duel1` from the first blow, `duel2` once he has mown everything, `duel3` when the crown comes out."""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import lfilter
from sound import SR, T, bell, bp, crack, env, hp, jingle, lp, norm, nz, steel, straw, thud, wood

rng = np.random.default_rng(1205)
E = 60 / 118 / 3                                                            # one eighth; two groups of three to the bar
BAR = 6 * E
f_ = lambda m: 440 * 2 ** ((m - 69) / 12)
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s): return NOTE[s[0]] + (1 if '#' in s else -1 if 'b' in s else 0) + 12 * (int(s[-1]) + 1)
def seq(txt):
    """'D5 2 A4 1 - 3' -> (note or None, eighths)"""
    w = txt.split(); return [(None if n == '-' else midi(n), float(l)) for n, l in zip(w[::2], w[1::2])]


# ---------------------------------------------------------------- instruments. All of them give one note, mono
def pluck(m, d, bright=.55, body=1.):
    """a gut string on a wooden box"""
    f = f_(m); n = int(d * SR); D = SR / f - .5; N = int(D); fr = D - N; s = .42; g = .9985 - .0022 * (f / 440); ex = np.zeros(n); k = N + 2; b = lp(rng.normal(size=k + 400), 900 + 6500 * bright)[400:]; b = b - np.roll(b, int(k * .17)); ex[:k] = b
    a = np.zeros(N + 3); a[0] = 1; a[N] -= g * (1 - s) * (1 - fr); a[N + 1] -= g * ((1 - s) * fr + s * (1 - fr)); a[N + 2] -= g * s * fr; y = lfilter([1], a, ex)
    y = y + body * (.8 * bp(y, 95, 190) + .5 * bp(y, 210, 420)) ; e = np.ones(n); r = int(.05 * SR); e[-r:] = np.linspace(1, 0, r); return norm(y * e)


BODY = ((285, 90, 1.), (460, 130, .9), (930, 260, .75), (1650, 500, .5), (2700, 800, .42))
def shape(h, f, peaks, floor=.12): q = h * f; return floor + sum(g * np.exp(-((q - c) / w) ** 2) for c, w, g in peaks)
def bow(m, d, a=.055, rel=.09, vib=.0045, detune=0., soft=1.15, peaks=BODY, rosin=.05, accent=.5):
    f = f_(m) * 2 ** (detune / 1200); n = int((d + rel) * SR); t = np.arange(n) / SR; rate = rng.uniform(5.1, 6.0); w = f * (1 - .012 * np.exp(-t / .022)) * (1 + vib * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6)) * np.clip((t - .12) / .25, 0, 1)); ph = 2 * np.pi * np.cumsum(w) / SR
    y = np.zeros(n); H = min(26, int(9500 / f))
    for h in range(1, H + 1): y += np.sin(h * ph + rng.uniform(0, .4)) * shape(h, f, peaks) / h ** soft
    y += rosin * bp(rng.normal(size=n), 1800, 6500) * (1 + 3 * np.exp(-t / .03)); e = np.minimum(t / a, 1) ** .8 * np.clip((d + rel - t) / rel, 0, 1) ** 1.3 * (1 + accent * np.exp(-t / .09)); return y / (np.abs(y).max() + 1e-9) * e / (1 + accent)


CELLO = ((70, 45, .9), (125, 60, 1.), (210, 80, .8), (420, 160, .55), (900, 350, .3), (2200, 700, .16))
REED = ((750, 260, .8), (1250, 330, 1.), (2550, 650, .55))
def shawm(m, d): return bow(m, d, a=.028, rel=.06, vib=.006, soft=.72, peaks=REED, rosin=.02, accent=.35)
def pipe(m, d):
    f = f_(m); n = int((d + .07) * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 - .02 * np.exp(-t / .016)) * (1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - .15) / .3, 0, 1))) / SR
    y = np.sin(ph) + .22 * np.sin(2 * ph) + .10 * np.sin(3 * ph) + .03 * np.sin(4 * ph) + .13 * bp(rng.normal(size=n), f * 1.6, f * 5) * (.35 + 1.6 * np.exp(-t / .02)); return norm(y * np.minimum(t / .022, 1) * np.clip((d + .07 - t) / .07, 0, 1) ** 1.2)
AH, OH = ((640, 130, 1.), (1080, 170, .55), (2650, 330, .22)), ((420, 110, 1.), (780, 140, .5), (2550, 330, .10))
def sing(m, d, vowel=AH, a=.09): return bow(m, d, a=a, rel=.28, vib=.009, detune=rng.uniform(-9, 9), soft=.95, peaks=vowel, rosin=.018, accent=.12)
def brass(m, d):
    f = f_(m); n = int((d + .12) * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 - .02 * np.exp(-t / .03))) / SR; e = np.minimum(t / .05, 1) * np.clip((d + .12 - t) / .12, 0, 1); op = e * (.75 + .4 * np.exp(-t / .12)); return norm(sum(np.sin(h * ph) / h ** .9 * np.minimum(1, op * 7 / h) ** 1.4 for h in range(1, min(18, int(7000 / f)))) * e)


def many(play, m, d, n, spread, late=.012, **k):
    """several people on the same note: (sound, where, when)"""
    return [(play(m, d, **k), .5 + spread * (i / (n - 1) - .5) if n > 1 else .5, abs(rng.normal(0, late))) for i in range(n)]


def boom(f=52, d=1.1, r=.26): t = T(d); return norm(np.sin(2 * np.pi * (f * t + 34 * .035 * (1 - np.exp(-t / .035)))) * np.exp(-t / r) + .28 * lp(nz(d), 260) * env(d, .001, .05) + .1 * bp(nz(d), 900, 3200) * env(d, .0005, .008))
def skin(f=150, d=.4, r=.07): t = T(d); return norm(sum(g * np.sin(2 * np.pi * f * q * t) * np.exp(-t / (r / q ** .6)) for q, g in ((1, 1), (1.59, .6), (2.14, .4), (2.65, .25))) + .35 * bp(nz(d), 700, 4200) * env(d, .0005, .012))
def rim(d=.16): return norm(bp(nz(d), 1100, 5200) * env(d, .0004, .014) + .6 * np.sin(2 * np.pi * 410 * T(d)) * np.exp(-T(d) / .02))
def clap(d=.2): o = np.zeros(int(d * SR)); [np.add.at(o, np.arange(len(q)) + int(a * SR), q) for a, q in ((x, bp(nz(.08), 800, 3400) * env(.08, .0006, .011)) for x in (0, .009, .017, .027))]; return norm(o)
def flail(d=.5): return norm(.8 * thud(d, 150, 62, .06) + .7 * straw(d, 200, .015, .05, 1800, 7000)[:int(d * SR)] + .55 * np.pad(wood(.3, 205), (0, int(d * SR) - int(.3 * SR))))


# ---------------------------------------------------------------- a room to play in, and a loop whose end runs into its beginning
def hall(n, d=2.0, dark=4200):
    k = min(n, int(d * 1.3 * SR)); o = np.zeros((n, 2)); t = np.arange(k) / SR
    for c in (0, 1): q = lp(hp(rng.normal(size=k), 180), dark) * np.exp(-t / (d / 6.9)); q *= np.clip(t / .012, 0, 1); q = np.concatenate([np.zeros(int(.016 * SR)), q])[:k]; o[:k, c] = q / np.sqrt((q ** 2).sum())
    return o


class Song:
    def __init__(s, L, loop=True): s.L, s.loop, s.n = L, loop, int(round(L * SR)); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def lay(s, x, at, pan=.5, g=1., far=.3):
        i = int(round(at * SR)); k = np.arange(len(x)) + i
        if s.loop: k %= s.n
        else: k = k[k < s.n]; x = x[:len(k)]
        for c, p in enumerate((np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2))): np.add.at(s.dry[:, c], k, x * g * p * 1.2); np.add.at(s.wet[:, c], k, x * g * far * (.6 + .8 * p))
    def tune(s, txt, at, play, pan=.5, g=1., far=.3, up=0, n=1, spread=.3, legato=.96, swing=0., **k):
        for m, l in seq(txt):
            if m is not None:
                strong = 1.12 if abs((at / E) % 3) < .2 else .92
                for x, p, late in many(play, m + up, max(.09, l * E * legato), n, spread, **k): s.lay(x, max(0, at + late + rng.normal(0, .003)), pan + p - .5, g * strong * rng.uniform(.92, 1.05) / n ** .6, far)
            at += l * E
        return at
    def end(s, d=2.0, dark=4200, room=.5, air=1.1):
        """air = how much brighter it gets above the voices"""
        for c in (0, 1): s.dry[:, c] = hp(s.dry[:, c], 34) + air * hp(s.dry[:, c], 2300)
        H = hall(s.n if s.loop else s.n + int(d * SR), d, dark); o = np.zeros((len(H), 2)); o[:s.n] = s.dry
        for c in (0, 1):                                                    # a circle: whatever still sounds at the end is heard at the start
            o[:, c] += room * np.fft.irfft(np.fft.rfft(np.pad(s.wet[:, c], (0, len(H) - s.n))) * np.fft.rfft(H[:, c]), len(H))
        return o


# ---------------------------------------------------------------- the jig
A1 = 'D5 2 A4 1 D5 2 E5 1  F5 2 E5 1 D5 3  E5 2 C5 1 E5 2 F5 1  G5 2 E5 1 C5 3  D5 2 A4 1 D5 2 E5 1  F5 2 G5 1 A5 3  G5 1 F5 1 E5 1 C5 1 D5 1 E5 1  D5 3 D5 2 - 1'
A2 = 'D5 2 A4 1 D5 2 E5 1  F5 1 G5 1 F5 1 D5 3  E5 2 C5 1 E5 2 F5 1  G5 1 A5 1 G5 1 E5 3  D5 2 A4 1 D5 2 E5 1  F5 2 G5 1 A5 2 C6 1  B5 1 A5 1 G5 1 E5 1 F5 1 E5 1  D5 3 D5 2 - 1'
B1 = 'A5 2 A5 1 C6 2 A5 1  F5 2 G5 1 A5 3  G5 2 G5 1 C6 2 G5 1  E5 2 F5 1 G5 3  F5 2 E5 1 D5 2 F5 1  E5 2 D5 1 C5 2 E5 1  D5 1 E5 1 F5 1 G5 1 E5 1 C5 1  D5 5 - 1'
C1 = 'F5 5 - 1  G5 5 - 1  A5 5 - 1  A5 2 G5 1 D5 3  F5 5 - 1  G5 3 C6 3  A5 6  A5 2 - 4'
D1 = 'B4 3 D5 3  G5 5 - 1  F5 3 D5 3  A5 5 - 1  E5 3 G5 3  C6 5 - 1  C#6 3 E5 3  A5 6'
CH = dict(Dm=('D2', 'A3 D4 F4'), C=('C2', 'G3 C4 E4'), F=('F2', 'A3 C4 F4'), G=('G2', 'G3 B3 D4'), Am=('A2', 'A3 C4 E4'), Bb=('A#1', 'A#3 D4 F4'), A=('A1', 'A3 C#4 E4'))
HA, HB, HC, HD = 'Dm Dm C C Dm F C Dm', 'F F C C Dm Am C Dm', 'Bb C Dm Dm Bb C Dm Dm', 'G G Dm Dm C C A A'
FORM = [('A', A1, HA), ('A', A2, HA), ('B', B1, HB), ('A', A2, HA), ('C', C1, HC), ('C', C1, HC), ('B', B1, HB), ('D', D1, HD)]
LONG = 8 * 8 * BAR


def bars():
    for i, (k, tune, h) in enumerate(FORM):
        for j, c in enumerate(h.split()): yield i, k, j, c, (i * 8 + j) * BAR


def duel1():
    S = Song(LONG); hits = [boom(50 + i) for i in range(3)]; sk = [skin(148 + 9 * i) for i in range(4)]; rm = [rim() for _ in range(4)]; jg = [jingle(.2, 10, 3600) for _ in range(3)]
    for i, k, j, c, at in bars():
        bass, up = CH[c]; m = midi(bass); tri = [midi(x) for x in up.split()]; last = j == 7
        S.lay(hits[j % 3], at, .5, .34, .3); S.lay(hits[(j + 1) % 3], at + 3 * E, .5, .21, .3)
        if last: [S.lay(sk[q % 4], at + q * E, .42 + .03 * q, .20 + .05 * q, .3) for q in range(6)]
        else:
            for q, g in ((0, .22), (2, .15), (3, .24), (4, .09), (5, .16)): S.lay(sk[rng.integers(4)], at + q * E + rng.normal(0, .003), .38, g, .3)
        for q, g in ((1, .08), (2, .12), (4, .08), (5, .12)): S.lay(rm[rng.integers(4)], at + q * E, .66, g, .25)
        if k in 'BD': [S.lay(jg[q % 3], at + q * 3 * E, .7, .15, .3) for q in range(2)]
        for q, g in ((0, .50), (3, .36), (5, .22)): S.lay(bow(m + (12 if m < 34 else 0) + (7 if q == 5 else 0), (2.6 if q == 0 else 1.7) * E, a=.025, soft=1.0, peaks=CELLO, rosin=.09, detune=rng.uniform(-3, 3)), at + q * E, .5, g * .95, .2)  # a bass viol
        pat = (0, 1, 2, 1, 2, 1) if k != 'C' else (0, 2, 1, 2, 1, 2)
        for q in range(6): S.lay(pluck(tri[pat[q]] + (12 if q in (2, 4) and k != 'A' else 0), .9, .85, .6), at + q * E + rng.normal(0, .004), .28 if q % 2 else .34, (.30 if q % 3 == 0 else .19), .3)
    S_drone(S, .055)
    for i, (k, tune, h) in enumerate(FORM):                                 # the tune, played by one pipe; the second time a fiddle joins in
        at = i * 8 * BAR
        if k in 'AB': S.tune(tune, at, pipe, .60, .27, .55)
        if i in (1, 2, 3, 6): S.tune(tune, at, bow, .40, .22, .5, up=-12)
        if k in 'CD': S.tune(tune, at, bow, .42, .22, .6, up=-12, n=2, spread=.2)
    return S.end(1.9), LONG


def S_drone(S, g):
    """a wheel turning on two strings under everything"""
    n = S.n; t = np.arange(n) / SR; o = np.zeros(n)
    for m, a in ((38, 1.), (45, .7), (50, .4)):
        f = round(f_(m) * S.L) / S.L                                        # a whole number of waves, so the loop has no seam
        for h in range(1, 14): o += a * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6)) * shape(h, f, BODY, .2) / h
    o *= 1 + .22 * np.cos(2 * np.pi * t / (3 * E)) ** 5; S.lay(o / np.abs(o).max(), 0, .5, g * 2.2, .4)


def duel2():
    S = Song(LONG); fl = [flail() for _ in range(4)]; bm = [boom(44 + i, 1.3, .3) for i in range(2)]; cl = [clap() for _ in range(3)]
    for i, k, j, c, at in bars():
        tri = [midi(x) for x in CH[c][1].split()]
        for q in ((0, 2, 3, 5) if k in 'AB' else (0, 1.5, 3, 4.5)): S.lay(fl[rng.integers(4)], at + q * E + rng.normal(0, .004), .36 + .28 * (q % 2 > .5), .26 if q in (0, 3) else .17, .3)   # four people threshing
        S.lay(bm[j % 2], at, .5, .22, .3)
        if j % 2: S.lay(cl[j % 3], at + 3 * E, .6, .20, .4)
        d = (5.6 if k in 'CD' else 2.7) * E
        for q in ((0,) if k in 'CD' else (0, 3)):
            for v, m in enumerate(tri): [S.lay(x, at + q * E + late, .25 + .22 * v + (p - .5) * .2, .085, .6) for x, p, late in many(bow, m, d, 3, .5, a=.07, soft=1.05)]
    for i, (k, tune, h) in enumerate(FORM):
        at = i * 8 * BAR
        if k in 'AB': S.tune(tune, at, shawm, .62, .135, .45, n=2, spread=.12); S.tune(tune, at, bow, .36, .15, .5, n=3, spread=.3)
        elif k == 'C': S.tune(tune, at, brass, .5, .17, .6, up=-12, n=2, spread=.3); S.tune(tune, at, brass, .5, .09, .6, up=-19 + 0, n=1)
        else: S.tune(tune, at, bow, .5, .22, .6, n=4, spread=.6); S.tune(tune, at, shawm, .62, .08, .5)
    return S.end(2.1), LONG


def duel3():
    S = Song(LONG); bm = [boom(38 + 2 * i, 1.6, .42) for i in range(2)]; tk = [skin(210 + 14 * i, .25, .035) for i in range(4)]
    for i, k, j, c, at in bars():
        tri = [midi(x) for x in CH[c][1].split()]
        S.lay(bm[0], at, .5, .30, .4)
        if j % 2: S.lay(bm[1], at + 4.5 * E, .5, .22, .4)
        for q in range(12): S.lay(tk[rng.integers(4)], at + q * E / 2, .3 + .4 * (q % 2), (.20 if q % 6 == 0 else .09 + .03 * (q % 3 == 0)) * (1 + .5 * (j == 7) * q / 12), .3)
        arp = [tri[0] + 12, tri[1] + 12, tri[2] + 12, tri[1] + 12, tri[2] + 12, tri[0] + 24]
        for q in range(6): S.lay(bow(arp[q], .82 * E, a=.012, rel=.04, vib=0, soft=.95, accent=1.1), at + q * E + rng.normal(0, .003), .74, .10 if q % 3 else .15, .5)
        for v, m in enumerate(tri): [S.lay(x, at + late, .2 + .3 * v + (p - .5) * .25, .10, .8) for x, p, late in many(sing, m + (12 if k == 'D' else 0), 5.7 * E, 3, .6, late=.02, vowel=AH if k in 'BD' else OH)]
        if j % 4 == 0: S.lay(bell(3.2, f_(midi(CH[c][1].split()[0]) + 12), 1.5), at, .7, .11, .8)
    for i, (k, tune, h) in enumerate(FORM):
        at = i * 8 * BAR; S.tune(tune, at, sing, .5, .17, .8, n=5, spread=.7, late=.018, vowel=AH)
        if k in 'BCD': S.tune(tune, at, brass, .42, .13, .6, up=-12, n=2, spread=.2)
    return S.end(2.6, 5200, .6), LONG


# ---------------------------------------------------------------- the pieces around it
def duelin():
    """he is still mowing and has not turned round: a drone, a scythe's beat, and the first bars of the tune, slow and low"""
    L = 8.2; S = Song(L, False); n = S.n; t = np.arange(n) / SR; o = sum(a * np.sin(2 * np.pi * f_(m) * h * t + h) * shape(h, f_(m), BODY, .2) / h for m, a in ((38, 1.), (45, .7)) for h in range(1, 14)); S.lay(norm(o * np.clip(t / 2.5, 0, 1) * np.clip((L - t) / .5, 0, 1)), 0, .5, .2, .5)
    for at, g in ((.2, .3), (2.6, .35), (4.4, .45), (5.6, .55), (6.5, .62), (7.05, .5), (7.35, .55), (7.6, .62), (7.8, .7)): S.lay(boom(46, 1.4, .34), at, .5, g, .5)
    at = 2.5
    for m, d in (('D4', .9), ('A3', .45), ('D4', .9), ('E4', .45), ('F4', 1.1), ('E4', .5), ('D4', 1.0)): [S.lay(x, at + l, p, .11, .7) for x, p, l in many(bow, midi(m), d, 3, .5, a=.12)]; at += d
    for m in ('D3', 'A3', 'D4'): [S.lay(x * np.linspace(.2, 1, len(x)) ** 1.5, 5.9 + l, p, .16, .6) for x, p, l in many(brass, midi(m), 2.0, 2, .5)]
    return S.end(2.2)


def duelfall():
    """he sits down. One fiddle over the wheel, the end of the tune at half the pace"""
    L = 11.5; S = Song(L, False); t = np.arange(S.n) / SR; o = sum(a * np.sin(2 * np.pi * f_(m) * h * t + h) * shape(h, f_(m), BODY, .2) / h for m, a in ((38, 1.), (45, .7), (50, .4)) for h in range(1, 12)); S.lay(norm(o * np.clip(t / 1.2, 0, 1) * np.clip((L - t) / 3, 0, 1)), 0, .5, .13, .5); at = .7
    for m, d in (('D5', .8), ('A4', .4), ('D5', .8), ('E5', .4), ('F5', .8), ('G5', .4), ('A5', 1.5), ('G5', .45), ('F5', .45), ('E5', .45), ('C5', .6), ('D5', .5), ('E5', .5), ('D5', 2.6)): S.lay(bow(midi(m), d * .98, a=.09, rel=.2, vib=.004), at, .45, .30, .5); at += d
    for m, a in (('A3', 8.3), ('D4', 8.42), ('F#4', 8.54), ('A4', 8.66), ('D5', 8.8)): S.lay(pluck(midi(m), 2.6, .4), a, .35, .24, .7)
    return S.end(2.8)


def duelwon():
    L = 5.2; S = Song(L, False)
    for at, tri, d in ((0, 'D3 A3 D4 F4', .42), (.44, 'C3 G3 C4 E4', .42), (.88, 'F3 A3 C4 F4', .42), (1.32, 'G3 B3 D4 G4', .42), (1.76, 'D3 A3 D4 F#4 A4 D5', 2.6)):
        for v, m in enumerate(tri.split()): [S.lay(x, at + l, .2 + .12 * v, .15, .5) for x, p, l in many(brass, midi(m), d, 2, .3)]; S.lay(pluck(midi(m) + 12, 1.6), at + .02 * v, .7 - .06 * v, .12, .5)
        S.lay(boom(50, 1.2, .3), at, .5, .5 if d < 1 else .8, .4)
    for k in range(5): S.lay(skin(150 + 8 * k), 1.4 + .072 * k, .4 + .05 * k, .2 + .05 * k, .4)
    [S.lay(x, 1.78 + l, p, .13, .8) for m in ('D4', 'F#4', 'A4', 'D5') for x, p, l in many(sing, midi(m), 2.4, 3, .7, late=.02)]
    for k, m in enumerate(('D5', 'A5', 'D6')): S.lay(bell(3, f_(midi(m)), 1.4), 1.78 + .09 * k, .6, .12, .7)
    return S.end(2.6, 5200)


def duellost():
    L = 4.6; S = Song(L, False)
    for at, tri, d in ((0, 'D3 A3 D4', .9), (1.0, 'C3 G3 C4', .9), (2.0, 'A#2 F3 A#3 D4', 1.9)):
        for v, m in enumerate(tri.split()): [S.lay(x, at + l, .25 + .15 * v, .14, .7) for x, p, l in many(bow, midi(m), d, 3, .4, a=.14)]
        S.lay(boom(42, 1.6, .42), at, .5, .55, .5)
    for m, a, d in (('A4', 0, .55), ('F4', .55, .4), ('G4', 1.0, .55), ('E4', 1.55, .4), ('F4', 2.0, 1.8)): S.lay(bow(midi(m), d, a=.1, rel=.2, vib=.007), a, .45, .26, .7)
    return S.end(2.6, 3400)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/sound'; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; os.makedirs(out, exist_ok=True); info = json.load(open(f'{out}/loops.json')) if os.path.exists(f'{out}/loops.json') else {}
    for k, make in dict(duel1=duel1, duel2=duel2, duel3=duel3, duelin=duelin, duelfall=duelfall, duelwon=duelwon, duellost=duellost).items():
        if only and k not in only: continue
        r = make(); s, L = r if isinstance(r, tuple) else (r, 0); s = np.tanh(s / np.abs(s).max() * 1.5) / np.tanh(1.5) * .86
        if L: info[k] = round(L, 5); m = int(.06 * SR); s = np.concatenate([s, s[:m] * np.linspace(1, 0, m)[:, None]])                                                         # a little of the beginning, so that nothing is missing while the next round starts
        sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.62); print(k, round(len(s) / SR, 2), 's', os.path.getsize(f'{out}/{k}.mp3') // 1024, 'KB', 'rms', round(float(np.sqrt((s ** 2).mean())), 3))
    json.dump(info, open(f'{out}/loops.json', 'w'))
