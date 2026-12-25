"""Every sound in the game, made from arithmetic. usage: python sound.py [outdir] [only,these]"""
import os, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
rng = np.random.default_rng(5)
T = lambda d: np.arange(int(d * SR)) / SR
nz = lambda d: rng.normal(size=int(d * SR))


def bp(x, lo, hi, o=2): return sosfilt(butter(o, [max(lo, 15) / (SR / 2), min(hi, 20000) / (SR / 2)], 'band', output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, 20000) / (SR / 2), output='sos'), x)
def lp2(x, f): return np.stack([lp(x[:, c], f) for c in (0, 1)], 1)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def env(d, a, r, p=1.6): t = T(d); return np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-np.maximum(t - a, 0) / r) ** p
def hump(d, c, w): t = T(d); return np.exp(-((t - c) / w) ** 2)
def norm(x, g=.9): return x / (np.abs(x).max() + 1e-9) * g


def mix(d, *parts):
    """parts: (signal, gain, start)"""
    o = np.zeros(int(d * SR))
    for s, g, at in parts: i = int(at * SR); k = min(len(s), len(o) - i); r = min(k, int(.03 * SR)); w = np.ones(k); w[k - r:] = np.linspace(1, 0, r) ** 1.5; o[i:i + k] += s[:k] * g * w                    # every part fades out, or it clicks
    return o


def sweep(x, f0, f1, q=1.4, curve=1.):
    """band-pass whose centre glides, for air moving past an edge"""
    n = len(x); u = np.linspace(0, 1, n) ** curve; f = f0 * (f1 / f0) ** u; g = np.tan(np.pi * np.clip(f, 20, 18000) / SR); k = 1 / q; a = b = 0.; o = np.empty(n)
    for i in range(n): d = 1 / (1 + g[i] * (g[i] + k)); v3 = x[i] - b; v1 = d * (a + g[i] * v3); v2 = b + g[i] * v1; a = 2 * v1 - a; b = 2 * v2 - b; o[i] = v1 * k
    return o


def whoosh(d, c, w, f0, fp, f1, q=1.6, body=.4):
    n = nz(d); k = int(c * SR); a = np.concatenate([sweep(n[:k], f0, fp, q, 1.6), sweep(n[k:], fp, f1, q, .6)]); t = T(d); e = np.where(t < c, np.exp(-((t - c) / w) ** 2), np.exp(-((t - c) / (w * 1.7)) ** 2)); return norm((a + lp(n, 420) * body) * e)


def modes(d, fs, ds, gs, jit=.004): t = T(d); return sum(g * np.sin(2 * np.pi * f * (1 + rng.uniform(-jit, jit)) * t + rng.uniform(0, 6)) * np.exp(-t / r) for f, r, g in zip(fs, ds, gs))
def steel(d=.9, f=1150, bright=1., ring=.22): r = np.array([1, 1.52, 2.03, 2.74, 3.41, 4.17, 5.33, 6.62, 8.1]); return norm(modes(d, f * r, ring * r ** -.55, bright ** np.arange(9) * np.array([1, .8, .55, .7, .4, .45, .3, .25, .15])))
def plate(d=.35, f=640): r = np.array([1, 1.34, 1.9, 2.31, 3.05, 3.9, 5.2]); return norm(modes(d, f * r, .05 * r ** -.4, np.array([1, .9, .7, .6, .5, .35, .3]), .03) + .5 * bp(nz(d), 1500, 6000) * env(d, .0005, .012))
def wood(d=.35, f=190): r = np.array([1, 1.71, 2.63, 3.4, 5.1]); return norm(modes(d, f * r, .055 * r ** -.7, np.array([1, .7, .5, .35, .2]), .02) + .6 * bp(nz(d), 300, 2600) * env(d, .0006, .012))
def thud(d=.4, f0=130, f1=48, r=.09): t = T(d); return norm(np.sin(2 * np.pi * (f1 * t + (f0 - f1) * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / r) + .35 * lp(nz(d), 500) * env(d, .001, .03))
def crack(d=.06, lo=1200, hi=9000, r=.006): return norm(bp(nz(d), lo, hi) * env(d, .0004, r))


def straw(d=.4, n=260, c=.03, spread=.09, lo=2200, hi=9500):
    """many dry stalks snapping"""
    o = np.zeros(int(d * SR))
    for _ in range(n):
        at = abs(rng.normal(0, 1)) * spread + c * rng.random(); i = int(at * SR); k = int(rng.uniform(.0015, .009) * SR)
        if i + k < len(o): f = np.exp(rng.uniform(np.log(lo), np.log(hi))); u = np.arange(k) / SR; o[i:i + k] += np.sin(2 * np.pi * f * u + rng.uniform(0, 6)) * np.exp(-u / rng.uniform(.0006, .0022)) * rng.uniform(.15, 1) * np.exp(-at / spread * .7)
    return norm(o)


def jingle(d=.22, n=14, f=3400):
    o = np.zeros(int(d * SR))
    for _ in range(n): at = rng.random() ** 1.6 * d * .7; i = int(at * SR); u = T(d)[:len(o) - i]; o[i:] += np.sin(2 * np.pi * f * rng.uniform(.6, 1.9) * u) * np.exp(-u / rng.uniform(.006, .02)) * rng.uniform(.2, 1) * (1 - at / d)
    return norm(o)


def cloth(d=.3, c=.08, w=.05): return norm(bp(nz(d), 260, 1900) * hump(d, c, w) * (1 + .6 * lp(nz(d), 60) * 8))
def air(x, wet=.16, d=.5):
    """a little open-air space"""
    n = int(d * SR); ir = rng.normal(size=n) * np.exp(-np.arange(n) / SR / (d * .22)); ir = lp(hp(ir, 220), 4200); ir[0] = 0
    for t, g in ((.019, .5), (.034, .35), (.061, .25)): ir[int(t * SR)] += g * 6
    y = np.concatenate([x, np.zeros(n)]); return y + wet * fftconvolve(y, ir / np.sqrt((ir ** 2).sum()))[:len(y)]


def creak(d, f0, f1, rate=60):
    t = T(d); ph = np.cumsum(rate * (1 + .5 * np.sin(2 * np.pi * 2.1 * t) + .25 * lp(nz(d), 9) * 30)) / SR; pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * (1 + .5 * nz(d).clip(-1, 1)); f = np.linspace(f0, f1, 4); return norm(sum(lfilter([1], [1, -2 * .994 * np.cos(2 * np.pi * q / SR), .994 ** 2], pulses) for q in f))


def breath(d, f=(620, 1150, 2600), inhale=True): e = np.sin(np.pi * T(d) / d) ** (1.4 if inhale else .8); n = nz(d); return norm(sum(bp(n, q * .86, q * 1.14) * g for q, g in zip(f, (1, .7, .35))) * e)


def bell(d, f, dec=2.2): r = np.array([.5, 1, 1.19, 1.5, 2.0, 2.52, 3.01, 4.1]); return norm(modes(d, f * r, dec * r ** -.9, np.array([.6, 1, .55, .35, .6, .3, .2, .12]), .0008) + .2 * mix(d, (crack(.05, 800, 5000), 1, 0)))


def voice(d, f, vowel=(720, 1180, 2700), vib=.007, a=.05, r=.5, bend=0., rough=0.):
    """someone singing: a throat's pulse train through three mouth shapes"""
    t = T(d); w = f * (1 + bend * np.exp(-t / .07)) * (1 + vib * np.sin(2 * np.pi * 5.3 * t) * np.clip(t / .3, 0, 1)) * (1 + rough * lp(rng.normal(size=len(t)), 45) * 9); ph = 2 * np.pi * np.cumsum(w) / SR; src = sum(np.sin(h * ph + h * .7) / h ** 1.15 for h in range(1, min(28, int(9000 / f)))) + .05 * rng.normal(size=len(t))
    return norm((sum(bp(src, q * .88, q * 1.12) * g for q, g in zip(vowel, (1, .62, .3))) + lp(src, 420) * .25) * np.minimum(t / a, 1) * np.exp(-np.maximum(t - d + r, 0) / (r * .3)))


def tone(d, f, dec): return bell(d, f, dec) * .55 + norm(np.sin(2 * np.pi * f * T(d)) * np.exp(-T(d) / dec) * np.clip(T(d) / .004, 0, 1)) * .5
def horn(d, f, bend=.0): t = T(d); w = f * (1 - bend * np.exp(-t / .06)) * (1 + .004 * np.sin(2 * np.pi * 5 * t)); ph = 2 * np.pi * np.cumsum(w) / SR; e = np.clip(t / .07, 0, 1) * np.clip((d - t) / .22, 0, 1); return norm(sum(np.sin(h * ph) / h * np.minimum(1, e * 9 / h) for h in range(1, 14)) * e)
def drops(d, n, lo, hi, size=.02):
    o = np.zeros(int(d * SR))
    for _ in range(n): i = int(rng.random() * (len(o) - .1 * SR)); u = T(.09); f = np.exp(rng.uniform(np.log(lo), np.log(hi))); o[i:i + len(u)] += np.sin(2 * np.pi * f * (u + 2.2 * u * u)) * np.exp(-u / rng.uniform(size * .4, size)) * rng.uniform(.1, 1) ** 2
    return o


# ---------------------------------------------------------------- the list
def sounds():
    S = {}
    for i in range(3): S[f'swing{i}'] = mix(.36, (whoosh(.34, .1 + .008 * i, .034, 700, 2500 + 350 * i, 900, 1.9, .3), .9, 0), (steel(.3, 2900 + 260 * i, .7, .05) * hump(.3, .1, .04), .06, 0))
    for i in range(2): S[f'heavy{i}'] = mix(.55, (whoosh(.52, .17, .06, 260, 1250 + 200 * i, 330, 1.5, .9), 1, 0), (whoosh(.4, .16, .04, 900, 2400, 800, 2.4, 0), .35, .01))
    S['shove'] = mix(.32, (whoosh(.3, .09, .04, 200, 700, 240, 1.2, 1.), .9, 0), (jingle(.2, 10), .16, .03))
    for i in range(4): S[f'cut{i}'] = air(mix(.45, (crack(.05, 1500 + 200 * i, 9500, .005), .8, 0), (thud(.25, 190 - 12 * i, 78, .045), .95, .001), (straw(.4, 230, .02, .06), .75, .004), (bp(nz(.2), 500, 2400) * env(.2, .001, .03), .16, .002), (steel(.35, 2300 + 190 * i, .75, .06), .13, 0)), .12)
    for i in range(2): S[f'crush{i}'] = air(mix(.75, (thud(.6, 150, 38 + 4 * i, .15), 1.25, 0), (crack(.08, 700, 8000, .011), .9, 0), (straw(.6, 420, .03, .12), .7, .006), (wood(.3, 150 + 20 * i), .55, .004), (steel(.6, 1050 + 120 * i, .85, .14), .2, 0)), .2)
    for i in range(2): S[f'bash{i}'] = air(mix(.6, (wood(.4, 168 + 22 * i), 1, 0), (thud(.4, 160, 55, .08), .9, 0), (plate(.35, 560 + 60 * i), .42, .001), (straw(.4, 160, .02, .06), .4, .01)), .16)
    for i in range(3): S[f'block{i}'] = air(mix(.8, (wood(.35, 210 + 20 * i), .7, 0), (steel(.75, 1320 + 170 * i, .9, .13), .6, 0), (plate(.3, 760 + 70 * i), .55, 0), (thud(.25, 150, 70, .05), .5, 0)), .18)
    S['perfect'] = air(mix(1.5, (bell(1.4, 1046, .55), .55, 0), (steel(1.2, 1570, .95, .4), .45, 0), (plate(.3, 820), .6, 0), (thud(.4, 170, 50, .1), .8, 0), (whoosh(.5, .03, .05, 3000, 6500, 1500, 1, 0), .2, .01)), .25)
    for i in range(2): S[f'hurt{i}'] = air(mix(.5, (plate(.3, 430 + 70 * i), .8, 0), (thud(.35, 130, 52, .07), 1, 0), (jingle(.25, 12), .22, .02), (breath(.22, (520, 980, 2300), False), .28, .03)), .1)
    for i in range(4): S[f'step{i}'] = mix(.24, (thud(.14, 105 - 6 * i, 62, .022), .7, 0), (bp(nz(.16), 700, 3600) * env(.16, .006, .022), .22, .004), (straw(.15, 26, .02, .03, 1800, 6000), .2, .004), (jingle(.18, 7, 3100 + 200 * i), .16, .012))
    for i in range(3): S[f'tread{i}'] = mix(.22, (thud(.13, 90, 58, .02), .5, 0), (bp(nz(.18), 500, 2600) * env(.18, .012, .03), .25, .004), (straw(.18, 34, .03, .04, 1600, 5200), .28, .006))
    for i in range(2): S[f'dash{i}'] = mix(.45, (whoosh(.42, .07, .05, 240, 1050 + 160 * i, 280, 1.1, 1.), .9, 0), (cloth(.35, .1, .06), .5, .01), (jingle(.25, 16), .3, .01), (thud(.15, 95, 55, .03), .5, 0))
    S['rush'] = mix(.8, (whoosh(.78, .3, .22, 160, 620, 200, .9, 1.4), .9, 0), *[(thud(.12, 100, 56, .025), .8, .08 + .085 * k) for k in range(7)], *[(jingle(.12, 8), .3, .09 + .085 * k) for k in range(7)], (cloth(.7, .3, .25), .35, 0))
    S['banner'] = air(mix(.95, (thud(.6, 140, 42, .14), 1.2, .0), (wood(.4, 120), .7, 0), (straw(.4, 120, .02, .08, 900, 4200), .4, .01), *[(cloth(.22, .06, .035), .6 / (k + 1) ** .5, .05 + .13 * k) for k in range(5)]), .22)
    S['leap'] = mix(.6, (whoosh(.58, .2, .14, 180, 900, 1500, 1.2, .8), .8, 0), (jingle(.3, 22), .35, 0), (cloth(.4, .16, .1), .5, .04), (thud(.15, 110, 60, .03), .6, 0))
    S['judge'] = air(mix(2.1, (thud(1.4, 120, 27, .42), 1.6, 0), (thud(.5, 210, 55, .1), 1, 0), (crack(.12, 400, 7000, .02), 1.1, 0), (lp(nz(1.6), 210) * env(1.6, .005, .35), 1.0, .01), (steel(1.4, 720, .9, .5), .32, 0), *[(crack(.05, 700, 3600, .006) * rng.uniform(.3, 1), .35, .08 + rng.random() ** 1.7 * 1.1) for _ in range(46)]), .3, .9)
    t = T(.8); S['charge'] = mix(.85, (norm(sum(np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * (t / .8) ** 2)) / SR) * g for f, g in ((220, 1), (331, .6), (443, .5), (886, .25))) * (t / .8) ** 1.6 * (1 + .25 * np.sin(2 * np.pi * 27 * t))), .3, 0), (sweep(nz(.8), 500, 3400, 5) * (t / .8) ** 2, .5, 0)); S['charged'] = mix(.8, (steel(.8, 2090, .85, .28), .6, 0), (bell(.8, 1396, .3), .35, 0))
    for i in range(3): S[f'burst{i}'] = air(mix(1.0, (straw(.9, 620, .05, .2, 1500, 9000), 1, 0), (cloth(.4, .06, .04), .6, 0), (whoosh(.6, .06, .08, 500, 1900, 600, .9, .5), .5, 0), (thud(.2, 120, 60, .04), .5, 0)), .15)
    for i in range(2): S[f'fall{i}'] = mix(.5, (thud(.3, 95 - 10 * i, 46, .06), 1, 0), (bp(nz(.3), 250, 1700) * env(.3, .008, .05), .35, 0), (straw(.35, 110, .04, .08, 1500, 6000), .4, .01), (wood(.25, 260), .25, .06))
    S['wall'] = air(mix(.8, (thud(.5, 150, 40, .12), 1.1, 0), (crack(.09, 500, 5200, .014), .9, 0), *[(crack(.04, 900, 4200, .005) * rng.uniform(.3, 1), .5, .03 + rng.random() * .35) for _ in range(14)], (straw(.4, 200, .02, .08), .5, .01)), .22)
    S['draw0'] = mix(.62, (creak(.5, 420, 980, 46), .4, 0), (breath(.55), .5, .04)); S['draw1'] = mix(.62, (creak(.5, 330, 760, 38), .42, 0), (breath(.55, (480, 900, 2200)), .5, .04)); S['warn'] = mix(.7, (creak(.6, 260, 620, 70), .5, 0), (steel(.6, 1960, .8, .16), .16, .02), (breath(.6, (560, 1000, 2400)), .7, .05))
    for i in range(2): S[f'reap{i}'] = mix(.5, (whoosh(.48, .13, .055, 420, 1700 + 200 * i, 520, 1.7, .6), .9, 0), (steel(.45, 1780 + 150 * i, .8, .09) * hump(.45, .13, .07), .16, 0))
    S['notice'] = air(mix(.9, (breath(.45, (700, 1300, 2900)), .75, 0), (creak(.3, 700, 1500, 90), .4, .08), (straw(.4, 60, .1, .12), .3, .05)), .25); S['stir'] = air(mix(.5, (straw(.4, 70, .1, .1, 1800, 7000), .5, 0), (cloth(.3, .1, .06), .4, 0)), .2)
    S['heal'] = air(mix(1.3, *[(norm(np.sin(2 * np.pi * (150 - 50 * T(.09) / .09) * T(.09)) * env(.09, .01, .03)), .5, .02 + .14 * k) for k in range(3)], (bell(1.0, 523, .5), .14, .34), (bell(1., 784, .45), .12, .42)), .2)
    S['denied'] = mix(.16, (wood(.14, 240), .6, 0), (wood(.1, 200), .4, .05)); S['tick'] = mix(.08, (wood(.07, 520), .5, 0)); S['press'] = mix(.2, (wood(.16, 300), .7, 0), (steel(.18, 2400, .6, .03), .12, .004))
    S['down'] = air(mix(1.9, (thud(.9, 100, 30, .3), 1.2, 0), (plate(.4, 380), .6, .05), (jingle(.5, 26), .35, .12), (plate(.3, 520), .4, .32), (bell(1.7, 110, 1.), .4, .1)), .3, .9)
    S['bell'] = air(mix(4.2, (bell(3.4, 392, 1.5), .8, 0), (bell(3.2, 392, 1.5), .62, .95)), .5, 1.2); S['done'] = air(mix(2.6, (bell(2.2, 294, 1.1), .35, 0), (bell(2., 440, 1.), .28, .16), (bell(2., 587, .9), .22, .32)), .4, 1.)
    # ---- the Cantor
    for i in range(2): S[f'staff{i}'] = mix(.42, (whoosh(.4, .12, .045, 480, 1500 + 200 * i, 520, 1.5, .5), .8, 0), (tone(.3, 1568 + 180 * i, .07) * hump(.3, .12, .07), .22, 0), (cloth(.3, .12, .06), .35, 0))
    S['note'] = air(mix(1.1, (voice(.8, 392, a=.025, r=.5), .5, 0), (tone(1., 392, .32), .5, 0), (tone(.8, 784, .16), .16, .002)), .26)
    S['chord'] = air(mix(1.9, *[(voice(1.5, 392 * q, (640, 1080, 2650), a=.03, r=1., bend=-.03), g, .004 * k) for k, (q, g) in enumerate(((.5, .7), (1, .6), (1.25, .5), (1.5, .5)))], *[(tone(1.6, 392 * q, .6), .26, .01 * k) for k, q in enumerate((1, 1.25, 1.5, 2))], (thud(.3, 140, 60, .06), .4, 0)), .34, .9)
    S['boom'] = air(mix(1.3, (thud(.9, 170, 44, .2), 1.1, 0), (tone(1.2, 196, .45), .5, 0), (whoosh(.6, .03, .06, 2600, 5200, 700, .9, .4), .4, 0), (straw(.5, 200, .03, .12), .3, .01)), .26)
    S['choir'] = air(mix(3.2, *[(voice(2.6, 196 * q * (1 + rng.uniform(-.004, .004)), (560, 950, 2550), a=.16, r=1.5), .42, .05 * k) for k, q in enumerate((1, 1.5, 2, 2.5, 3, 4))], (tone(2.6, 392, 1.1), .3, .4), (thud(.8, 120, 36, .22), .8, .46)), .42, 1.3)
    # ---- the Reaver
    for i in range(3): S[f'axe{i}'] = mix(.42, (whoosh(.4, .105, .036, 380, 1750 + 260 * i, 480, 1.6, .7), 1, 0), (steel(.35, 1720 + 210 * i, .75, .06) * hump(.35, .11, .05), .14, 0), (cloth(.3, .1, .05), .25, 0))
    S['whirl'] = mix(.62, (whoosh(.6, .22, .13, 260, 1200, 340, 1.3, .9), 1, 0), (steel(.5, 1500, .8, .1) * hump(.5, .2, .1), .12, 0)); S['pull'] = air(mix(.75, (whoosh(.7, .38, .2, 2400, 900, 260, 1.4, .8)[::-1].copy(), .8, 0), (whoosh(.6, .3, .1, 220, 1300, 360, 1.4, .9), .8, .05), (thud(.3, 130, 52, .07), .7, .34)), .16)
    S['roar'] = air(mix(1.5, (voice(1.15, 132, (640, 1080, 2500), .012, .04, .7, .22, .16), .9, 0), (voice(1.1, 99, (520, 980, 2300), .012, .05, .7, .25, .22), .6, .01), (bp(nz(1.1), 700, 3400) * hump(1.1, .22, .24), .16, 0), (thud(.7, 110, 34, .2), .8, .02)), .3)
    # ---- the hollowed
    for i in range(2): S[f'cloth{i}'] = cloth(.32, .09 + .02 * i, .05)
    S['sling'] = mix(.95, *[(whoosh(.3, .1, .05, 300, 900 + 130 * k, 320, 1.9, .3), .35 + .14 * k, .02 + .19 * k) for k in range(4)]); S['release'] = mix(.4, (whoosh(.34, .05, .035, 700, 3300, 900, 1.7, .2), .9, 0), (crack(.04, 1400, 7000, .004), .4, .045))
    S['bind'] = mix(1.3, *[(creak(.4, 340 + 60 * k, 900 + 80 * k, 30 + 9 * k), .3, .08 + .26 * k) for k in range(4)], (straw(1.2, 260, .5, .5, 1800, 7000), .35, .02), (breath(1.2, (480, 900, 2300)), .35, 0)); S['bound'] = air(mix(1.3, (straw(.9, 420, .05, .22), .8, 0), (whoosh(.7, .22, .16, 240, 1300, 500, 1.1, .7), .6, 0), (tone(1.1, 233, .5), .3, .06), (tone(1., 247, .4), .24, .1)), .3)
    rattle = lambda d, n, f: norm(sum(mix(d, (steel(.16, f * rng.uniform(.7, 1.5), .7, .025), rng.uniform(.3, 1), rng.random() ** 1.3 * d * .75)) for _ in range(n)))
    S['chain'] = mix(.9, (rattle(.8, 26, 1500), .55, 0), (breath(.7, (420, 820, 2000)), .5, .05)); 
    for i in range(2): S[f'flail{i}'] = mix(.75, (whoosh(.72, .2, .08, 170, 820 + 90 * i, 210, 1.3, 1.2), 1.1, 0), (rattle(.5, 14, 1300), .28, .05), (whoosh(.4, .18, .05, 700, 1800, 600, 2., 0), .3, .02))
    S['call'] = air(mix(1.9, (horn(1.3, 146.8, .06), .75, 0), (horn(1.25, 220.4, .05), .4, .02), (voice(1.1, 146, (420, 900, 2300), .01, .06, .6, .1, .1), .5, .02)), .42, 1.2); S['dizzy'] = air(mix(1.3, (thud(.5, 120, 40, .12), 1, 0), (wood(.4, 140), .5, 0), *[(tone(.4, 1320 * q, .12), .16, .2 + .17 * k) for k, q in enumerate((1, .84, 1, .79, .94))]), .2)
    # ---- things in the field
    for i in range(2): S[f'thunk{i}'] = air(mix(.5, (wood(.4, 128 + 22 * i), 1, 0), (thud(.3, 130, 58, .05), .8, 0)), .14); S[f'thud{i}'] = mix(.35, (thud(.3, 175 - 20 * i, 66, .055), 1, 0), (crack(.05, 700, 4200, .006), .4, 0), (straw(.25, 90, .02, .05), .4, .003)); S[f'crack{i}'] = air(mix(.4, (crack(.07, 900, 7500, .009), 1, 0), (wood(.25, 420 + 60 * i), .4, 0), *[(crack(.03, 1800, 7000, .003) * rng.uniform(.3, 1), .4, .02 + rng.random() * .2) for _ in range(8)]), .16)
    S['smash'] = air(mix(1.0, (wood(.5, 118), 1, 0), (thud(.5, 140, 42, .1), 1.1, 0), (crack(.09, 500, 6000, .014), .9, 0), *[(wood(.2, rng.uniform(220, 620)) * rng.uniform(.2, .8), .5, .03 + rng.random() ** 1.5 * .6) for _ in range(16)], (steel(.5, 900, .7, .09), .16, .02)), .22)
    S['roll'] = mix(.55, *[(wood(.2, 105 + 12 * k), .5 + .2 * (k % 2), .02 + .12 * k) for k in range(4)], (lp(nz(.55), 260) * hump(.55, .25, .16), .7, 0)); t = T(2.4); bz = sum(np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f * (1 + .06 * np.sin(2 * np.pi * q * t) + .03 * lp(rng.normal(size=len(t)), 12) * 30)) / SR)) for f, q in ((212, 1.3), (236, 1.9), (198, .9), (251, 2.6))); S['buzz'] = norm(bp(bz, 160, 3200)) * np.clip(t / .15, 0, 1) * np.clip((2.4 - t) / 1.2, 0, 1)
    for i in range(3): u = T(.26); f = 410 - 30 * i + 150 * np.sin(np.pi * u / .26); S[f'honk{i}'] = air(mix(.4, (norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + .3 * nz(.26), 700, 2500) + .4 * bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 1000, 1500)) * np.sin(np.pi * u / .26) ** .5, .8, 0)), .18)
    for i in range(2): S[f'stomp{i}'] = mix(.4, (thud(.35, 100, 40, .08), 1, 0), (bp(nz(.25), 300, 1800) * env(.25, .006, .04), .3, .004), (rattle(.25, 4, 1700), .08, .02))
    S['place'] = air(mix(2.2, (tone(1.8, 293.7, .8), .5, 0), (tone(1.7, 440, .7), .4, .13), (tone(1.6, 587.3, .7), .35, .26), (voice(1.5, 293.7, (520, 920, 2500), a=.2, r=.9), .14, .1)), .36, 1.); S['rest'] = air(mix(2.6, (tone(2.2, 220, 1.), .5, 0), (tone(2., 277.2, .9), .36, .16), (tone(2., 329.6, .9), .36, .32), (tone(1.8, 440, .8), .3, .5), (cloth(.4, .15, .1), .3, 0)), .34, 1.)
    # ---- finds: the better the thing, the longer it rings. Nobody should need to look to know what fell
    soft = lambda f: mix(.4, (thud(.25, f, 62, .045), .8, 0), (cloth(.3, .05, .04), .5, .004), (straw(.25, 40, .02, .04), .2, .01)); harp = lambda d, f, r: tone(d, f, r) * .7 + norm(modes(d, f * np.array([1, 2, 3, 4.02, 5.05]), r * np.array([1, .6, .4, .25, .2]), np.array([1, .5, .3, .16, .1]))) * .4
    S['dropa'] = soft(150); S['dropb'] = air(mix(.6, (soft(160), .8, 0), (wood(.3, 523), .32, .02), (tone(.4, 784, .12), .12, .03)), .14)
    S['dropc'] = air(mix(1.3, (soft(150), .7, 0), (harp(1.1, 880, .38), .4, .03), (harp(1., 1318.5, .3), .22, .10)), .28, .8)
    S['dropd'] = air(mix(2.3, (thud(.4, 140, 50, .08), .9, 0), *[(harp(1.7, f, .62), g, .03 + .10 * k) for k, (f, g) in enumerate(((587.3, .42), (880, .38), (1174.7, .34)))], (whoosh(.7, .10, .12, 2400, 6200, 2600, 1.2, 0), .12, 0)), .36, 1.1)
    S['drope'] = air(mix(4.6, (thud(1.1, 120, 32, .30), 1.3, 0), (bell(4.2, 146.8, 1.9), .85, 0), (bell(3.8, 293.7, 1.6), .5, .02), *[(harp(2.6, f, 1.), g, .16 + .13 * k) for k, (f, g) in enumerate(((587.3, .34), (740, .32), (880, .32), (1174.7, .34)))], (voice(2.4, 293.7, (560, 950, 2550), a=.25, r=1.2), .20, .2), (whoosh(1.3, .3, .3, 1800, 6800, 2400, 1., 0), .12, .1)), .46, 1.4)
    for i in range(2): S[f'coin{i}'] = air(mix(.55, *[(steel(.4, rng.uniform(3100, 4700), 1., .07), rng.uniform(.3, .7), .012 + .055 * k + rng.uniform(0, .02)) for k in range(5 + i)], (cloth(.2, .05, .03), .2, 0)), .1)
    S['take'] = mix(.42, (cloth(.34, .07, .05), .8, 0), (creak(.18, 300, 520, 50), .14, .05), (steel(.2, 2600, .7, .04), .10, .11)); S['wear'] = mix(.62, (cloth(.4, .08, .06), .7, 0), (creak(.22, 240, 460, 44), .22, .06), (plate(.3, 620), .55, .19), (jingle(.25, 9), .3, .20)); S['bag'] = mix(.42, (cloth(.34, .09, .06), .8, 0), (creak(.2, 260, 420, 38), .18, .02), (wood(.14, 340), .25, .14))
    S['lid'] = air(mix(1.7, (steel(.3, 1900, .8, .05), .4, 0), (plate(.25, 900), .4, .01), (creak(.75, 190, 430, 26), .55, .10), (creak(.6, 130, 260, 19), .3, .16), (wood(.4, 120), .9, .78), (thud(.3, 120, 50, .06), .6, .78), *[(steel(.3, rng.uniform(3000, 4600), 1., .06), .13, .84 + .05 * k) for k in range(4)]), .2)
    S['crit0'] = mix(.4, (crack(.05, 2600, 12000, .004), .8, 0), (steel(.38, 3300, 1., .08), .4, 0), (thud(.2, 220, 80, .035), .6, 0)); S['crit1'] = mix(.4, (crack(.05, 2400, 11000, .005), .8, 0), (steel(.38, 2900, 1., .08), .4, 0), (thud(.2, 200, 74, .035), .6, 0))
    # ---- twelve more kinds of weapon. Each one has to be known by ear alone
    ratchet = lambda d, n, f, sp=1.: norm(sum(mix(d, (wood(.05, f * rng.uniform(.92, 1.1)), 1, .01 + (k / n) ** sp * d * .8), (steel(.06, f * 5.2, .7, .012), .4, .01 + (k / n) ** sp * d * .8)) for k in range(n)))
    string = lambda d, f, r: norm(sum(np.sin(2 * np.pi * f * h * T(d) * (1 + .05 * np.exp(-T(d) / .02))) * np.exp(-T(d) / (r / h ** .6)) / h for h in range(1, 9)))
    for i in range(2): S[f'great{i}'] = mix(.8, (whoosh(.78, .24, .085, 150, 760 + 110 * i, 190, 1.3, 1.3), 1.1, 0), (whoosh(.6, .23, .05, 700, 2100, 640, 2.2, 0), .32, .01), (steel(.7, 760 + 60 * i, .85, .16) * hump(.7, .26, .12), .16, 0), (cloth(.4, .2, .09), .3, 0))
    for i in range(3): S[f'knife{i}'] = mix(.2, (whoosh(.18, .05, .017, 1300, 4300 + 500 * i, 1700, 1.9, .1), .9, 0), (steel(.16, 3600 + 420 * i, .7, .03) * hump(.16, .05, .025), .12, 0), (cloth(.14, .05, .02), .25, 0))
    for i in range(2): S[f'spear{i}'] = mix(.36, (whoosh(.34, .09, .028, 520, 2300 + 250 * i, 600, 2.1, .3), .9, 0), (string(.3, 92 + 9 * i, .07), .2, .07), (cloth(.25, .08, .04), .35, 0)); S[f'pole{i}'] = mix(.36, (whoosh(.34, .095, .036, 330, 1250 + 160 * i, 360, 1.7, .7), 1, 0), (string(.3, 128 + 16 * i, .05), .16, .06))
    for i in range(2): S[f'clang{i}'] = air(mix(.9, (steel(.8, 620 + 90 * i, .95, .17), .75, 0), (thud(.45, 170, 48, .1), 1.15, 0), (crack(.06, 900, 7000, .007), .8, 0), (straw(.4, 170, .02, .07), .5, .005)), .2); S[f'clack{i}'] = air(mix(.32, (wood(.28, 310 + 44 * i), 1, 0), (thud(.2, 170, 80, .035), .7, 0), (straw(.22, 80, .02, .04), .4, .004)), .12); S[f'stab{i}'] = mix(.3, (crack(.04, 2200, 9800, .004), .8, 0), (thud(.16, 210, 92, .03), .8, 0), (straw(.26, 120, .015, .035), .7, .003), (steel(.2, 3200 + 300 * i, .7, .03), .09, 0))
    S['anvil'] = air(mix(1.7, (steel(1.5, 540, .97, .42), .8, 0), (steel(1.3, 811, .95, .3), .35, .004), (thud(.8, 150, 34, .2), 1.3, 0), (crack(.09, 600, 7000, .013), 1, 0), *[(crack(.04, 900, 4200, .005) * rng.uniform(.3, 1), .4, .05 + rng.random() * .5) for _ in range(16)]), .28, .9)
    S['bolt'] = air(mix(.6, (crack(.05, 900, 7000, .007), .9, 0), (string(.5, 86, .09), .75, .002), (wood(.3, 170), .8, 0), (whoosh(.4, .05, .05, 2600, 4200, 1100, 1.8, 0), .35, .01), (steel(.3, 1500, .8, .05), .14, .003)), .18)
    for i in range(3): S[f'bow{i}'] = mix(.3, (crack(.03, 1500, 9000, .004), .7, 0), (string(.26, 176 + 22 * i, .04), .7, .001), (wood(.18, 300 + 30 * i), .6, 0), (whoosh(.2, .03, .025, 3200, 5200, 1700, 1.8, 0), .3, .006))
    S['crank'] = mix(.95, (ratchet(.9, 13, 410, .86), .7, 0), (creak(.85, 240, 640, 34) * np.linspace(.3, 1, int(.85 * SR)), .3, .02)); S['nock'] = mix(.3, (wood(.12, 520), .5, .02), (ratchet(.24, 3, 620), .5, .06))
    for i in range(2): S[f'stick{i}'] = mix(.3, (wood(.26, 250 + 50 * i), .9, 0), (crack(.04, 1400, 8000, .004), .7, 0), (string(.25, 210 + 40 * i, .05), .3, .004))
    paper = lambda d, c, w: norm(bp(nz(d), 1500, 7800) * hump(d, c, w) * (1 + 1.2 * np.abs(lp(nz(d), 130)) * 9))
    for i in range(3): S[f'rune{i}'] = air(mix(.55, (whoosh(.4, .06, .035, 1500, 3700 + 400 * i, 1500, 1.4, .1), .5, 0), (tone(.5, (587.3, 659.3, 784)[i], .1), .5, .005), (paper(.25, .05, .03), .28, 0)), .22); S[f'page{i}'] = mix(.38, (paper(.34, .07 + .015 * i, .045), 1, 0), (cloth(.3, .08, .05), .3, 0))
    S['runeburst'] = air(mix(.9, (thud(.4, 190, 66, .07), .8, 0), (tone(.8, 392, .2), .5, 0), (tone(.6, 587.3, .14), .3, .012), (whoosh(.5, .03, .07, 2600, 5200, 900, .9, .2), .5, 0), (paper(.4, .1, .1), .3, .01)), .26)
    # ---- eighteen more abilities
    # ---- the Harrier: a bow being drawn, the string, wire, pot, whistle and hawk
    def fibres(d=1.25):
        """fibres that slip one after another, faster and tighter towards the end"""
        o = np.zeros(int(d * SR)); at = .02
        while at < d - .08:
            u = at / d; k = int(.030 * SR); i = int(at * SR); q = np.arange(k) / SR; f = 420 + 620 * u + rng.uniform(-90, 90); o[i:i + k] += (np.sin(2 * np.pi * f * q) + .6 * np.sin(2 * np.pi * f * 2.31 * q + 1) + .35 * np.sin(2 * np.pi * f * 4.1 * q)) * np.exp(-q / .0055) * rng.uniform(.25, 1) * (.25 + .75 * u) * (1 if rng.random() < .8 else 1.9); at += rng.uniform(.6, 1.4) / (24 + 62 * u ** 1.5)
        return norm(o + .16 * bp(nz(d), 300, 1500) * np.linspace(.1, 1, len(o)) ** 1.4 * np.abs(o).max())
    S['creak'] = air(fibres(), .14)
    for i in range(2): S[f'loose{i}'] = air(mix(.62, (crack(.05, 1100, 8200, .0055), .8, 0), (string(.55, 104 + 11 * i, .10), .85, .001), (string(.3, 211 + 17 * i, .045), .4, .001), (wood(.24, 235 + 24 * i), .5, 0), (whoosh(.34, .045, .04, 2700, 5000 + 300 * i, 1500, 1.9, 0), .42, .008)), .15)
    S['clean'] = air(mix(.7, (crack(.03, 2500, 11000, .003), .5, 0), (modes(.6, (1568, 2349, 3136, 4710), (.20, .15, .10, .05), (1, .6, .4, .2), .001), .5, .002), (whoosh(.2, .03, .03, 4200, 7200, 3000, 1.8, 0), .3, 0)), .24)
    S['wire'] = air(mix(.8, (crack(.03, 1800, 9000, .004), .5, 0), (string(.7, 318, .16), .8, .001), (string(.5, 479, .08), .4, .003), (jingle(.3, 9, 2600), .16, .02)), .2)
    S['pot'] = air(mix(.7, (crack(.05, 900, 9000, .007), .8, 0), (modes(.3, (870, 1390, 2210, 3480, 5100), (.035, .03, .022, .016, .01), (1, .9, .7, .5, .3), .05), .8, 0), (jingle(.32, 16, 2700), .5, .015), (jingle(.25, 9, 1900), .4, .09), (lp(nz(.55), 900) * env(.55, .02, .16), .16, .01)), .16)
    S['volley'] = mix(.75, *[(whoosh(.42, .10 + .012 * (i % 3), .06, 1500 + 190 * i, 3600 + 330 * ((i * 5) % 7), 1900, 2., 0), .34, .024 * i + .01 * rng.random()) for i in range(9)])
    def pipe(f, d, a=.012, breath=.07, vib=0.): t = T(d); n = len(t); g = np.interp(t / d, np.linspace(0, 1, len(f)), f) * (1 + vib * np.sin(2 * np.pi * 31 * t)); p = 2 * np.pi * np.cumsum(g) / SR; return np.sin(p) * np.clip(t / a, 0, 1) * np.clip((d - t) / .05, 0, 1), p, n
    a, _, _ = pipe((1500, 2350, 2500, 2450), .17); b, _, _ = pipe((2050, 2900, 2820, 1900), .30); S['whistle'] = air(mix(.75, (a + .10 * bp(nz(.17), 1800, 4200), .7, 0), (b + .10 * bp(nz(.30), 2000, 4600), .8, .20)), .3)
    c, p, n = pipe((2500, 3250, 3080, 2850, 2500, 2050), .62, .02, vib=.012); rough = 1 + .5 * np.sin(p * .5) + .3 * np.sin(p * .333); S['hawk'] = air(mix(1.1, (norm(np.tanh(1.7 * (c * rough + .35 * np.sin(2 * p) * np.abs(c)))) * np.linspace(1, .45, n) + .06 * bp(nz(n / SR), 2000, 7000)[:n], .75, 0)), .38)
    S['hook'] = mix(.7, (whoosh(.4, .08, .05, 380, 1700, 480, 1.5, .8), .8, 0), (rattle(.6, 30, 1900), .55, .03)); S['hooked'] = air(mix(.7, (crack(.05, 1200, 8000, .006), .8, 0), (steel(.5, 1240, .85, .1), .45, 0), (thud(.3, 150, 58, .06), .9, 0), (rattle(.55, 26, 1700), .5, .03)), .16)
    S['gate'] = air(mix(2.0, (rattle(.3, 16, 1100), .4, 0), (thud(1.1, 130, 30, .34), 1.5, .05), (steel(1.5, 310, .93, .5), .55, .05), (steel(1.2, 466, .9, .34), .3, .06), (plate(.4, 340), .7, .05), (crack(.1, 500, 6000, .016), .9, .05), *[(steel(.4, rng.uniform(700, 1500), .8, .08), .16, .1 + rng.random() * .5) for _ in range(7)]), .3, 1.)
    S['dare'] = air(mix(1.3, (wood(.3, 190), .8, .05), (steel(.5, 1300, .85, .09), .4, .05), (wood(.3, 180), 1, .165), (steel(.6, 1240, .88, .12), .5, .165), (thud(.5, 140, 46, .12), 1, .235), (voice(.85, 116, (620, 1040, 2450), .012, .03, .5, .25, .14), .95, .235), (bp(nz(.8), 700, 3200) * hump(.8, .15, .16), .14, .235)), .3)
    S['oath'] = air(mix(2.4, (steel(1.7, 1174.7, .9, .55), .4, 0), (bell(2.1, 293.7, 1.), .55, 0), (voice(1.7, 146.8, (460, 860, 2400), a=.12, r=1.), .4, .02), (voice(1.7, 220.2, (460, 860, 2400), a=.14, r=1.), .3, .03), (thud(.5, 110, 40, .13), .8, 0)), .36, 1.1)
    S['last'] = air(mix(2.0, (thud(1.0, 120, 30, .3), 1.4, 0), (thud(.4, 80, 40, .1), .9, .42), (thud(.4, 76, 38, .1), .7, .6), (horn(1.4, 98, .08), .6, .02), (horn(1.4, 147, .06), .4, .03), (steel(1.2, 880, .9, .4), .25, 0), (whoosh(.8, .06, .12, 300, 1500, 260, 1., 1.), .5, 0)), .34, 1.)
    S['knell'] = air(mix(4.6, (bell(4.2, 164.8, 2.4), 1.1, 0), (bell(3.6, 329.6, 1.6), .4, .004), (thud(.7, 120, 34, .2), 1, 0), (crack(.07, 600, 5200, .01), .5, 0)), .5, 1.4)
    t = T(2.3); S['under'] = air(mix(2.5, *[(voice(2.3, 130.8 * q * (1 + rng.uniform(-.003, .003)), (420, 780, 2400), a=.12, r=.7), g, .02 * k) for k, (q, g) in enumerate(((1, .7), (1.5, .5), (2, .4), (.5, .5)))], (norm(np.sin(2 * np.pi * 65.4 * t) * np.minimum(t / .15, 1) * np.clip((2.3 - t) / .5, 0, 1)), .5, 0)), .3, 1.)
    S['lullaby'] = air(mix(3.0, *[(voice(1.1, f, (380, 820, 2300), a=.12, r=.8), .42, .30 * k) for k, f in enumerate((392, 329.6, 293.7, 261.6))], *[(tone(1.4, f * 2, .5), .14, .30 * k) for k, f in enumerate((392, 329.6, 293.7, 261.6))]), .42, 1.3); S['round'] = air(mix(2.6, *[(voice(1.5 - .2 * k, 293.7 * q, (600, 1000, 2600), a=.05, r=.9), .42, .16 * k) for k, q in enumerate((1, 1.25, 1.5, 2))], *[(tone(1.6, 587.3 * q, .5), .16, .16 * k) for k, q in enumerate((1, 1.25, 1.5, 2))]), .4, 1.2)
    S['requiem'] = air(mix(3.8, *[(voice(3.0, f * (1 + rng.uniform(-.004, .004)), (500, 880, 2450), a=.1, r=1.8), .42, .03 * k) for k, f in enumerate((110, 164.8, 220, 261.6, 329.6, 440))], (bell(3.2, 220, 1.8), .5, 0), (thud(.9, 110, 32, .26), 1, 0)), .46, 1.4)
    # Hob and Maud. A shout slides from one vowel into the next; her song is four notes with the mouth nearly closed
    def said(parts, f, rough=.1, fall=.86):
        d = sum(q[0] for q in parts); t = T(d); w = f * np.interp(t / d, (0, .18, .5, 1), (.9, 1.12, 1.04, fall)) * (1 + .006 * np.sin(2 * np.pi * 5.6 * t)) * (1 + rough * lp(rng.normal(size=len(t)), 48) * 9); ph = 2 * np.pi * np.cumsum(w) / SR; src = sum(np.sin(h * ph + h * .7) / h ** 1.02 for h in range(1, min(40, int(9000 / f)))) + .10 * rng.normal(size=len(t)); out = np.zeros(len(t)); at = 0
        for i, (l, v) in enumerate(parts):
            m = np.clip(np.minimum((t - at + .045) / .09 if i else 1, (at + l + .045 - t) / .09 if i < len(parts) - 1 else 1), 0, 1); out += m * (sum(bp(src, q * .87, q * 1.13) * g for q, g in zip(v, (1, .75, .4))) + lp(src, 380) * .22); at += l
        return norm(np.tanh(norm(out) * 1.5) * np.minimum(t / .014, 1) * np.clip((d - t) / .11, 0, 1) ** .8)
    A, E, I, O, U = (740, 1180, 2550), (540, 1750, 2500), (320, 2150, 2850), (480, 860, 2400), (340, 760, 2300)
    S['hey0'] = air(mix(1.1, (said(((.16, O), (.30, I)), 152, .035), 1, 0), (nz(.05) * env(.05, .004, .02), .05, 0)), .3, .8); S['hey1'] = air(mix(1.1, (bp(nz(.06), 900, 5200) * env(.06, .02, .03), .25, 0), (said(((.20, E), (.24, I)), 164, .04), 1, .035)), .3, .8); S['hey2'] = air(mix(1.3, (said(((.14, O), (.14, I)), 158, .035), .95, 0), (said(((.13, O), (.24, I)), 170, .045, .8), 1, .30)), .3, .8)
    def hums(notes, step): return mix(step * len(notes) + 1.3, *[(voice(step + (.55 if k == len(notes) - 1 else .12), f, (360, 900, 2450), .008, .035, .5 if k == len(notes) - 1 else .16, -.03), .5, step * k) for k, f in enumerate(notes)], *[(tone(.9, f * 2, .28), .09, step * k) for k, f in enumerate(notes)])
    S['hum0'] = air(hums((293.7, 370, 440, 392), .25), .34, 1.1); S['hum1'] = air(hums((392, 370, 329.6, 293.7), .25), .34, 1.1); S['hum2'] = air(hums((293.7, 329.6, 370, 440), .25), .34, 1.1)
    S['cuff'] = air(mix(.4, (crack(.05, 700, 6500, .007), 1.1, 0), (norm(bp(nz(.09), 900, 3200) * env(.09, .0008, .018)), .8, 0), (thud(.2, 210, 90, .035), .7, 0), (cloth(.25, .05, .03), .3, .02)), .22, .4)
    S['flap'] = air(mix(.9, (whoosh(.32, .10, .05, 260, 1300, 420, 1.2, .9), .8, 0), (crack(.05, 300, 3800, .012), .9, .13), (cloth(.4, .06, .05), .9, .12), (cloth(.35, .05, .04), .5, .27), (thud(.25, 130, 60, .05), .6, .13)), .2)
    S['grunt0'] = air(mix(.5, (said(((.10, U), (.12, O)), 118, .07, .72), 1, 0), (breath(.2, inhale=False), .15, .02)), .18, .4); S['grunt1'] = air(mix(.5, (said(((.09, E), (.12, U)), 126, .07, .7), 1, 0), (breath(.2, inhale=False), .15, .02)), .18, .4)
    S['discord'] = air(mix(2.2, *[(voice(1.5, 220 * q, (700, 1250, 2800), .02, .02, .8, .3 * (-1) ** k, .05), .42, .008 * k) for k, q in enumerate((1, 1.06, 1.414, 1.89, 2.12))], (steel(1.4, 933, .95, .4), .3, 0), (sweep(nz(.7), 5200, 420, 3) * np.exp(-T(.7) / .2), .7, 0), (thud(.6, 160, 38, .16), 1, 0)), .34, 1.)
    for i in range(2): S[f'flit{i}'] = mix(.42, (whoosh(.4, .085, .04, 900, 3600 + 500 * i, 700, 1.4, .3), 1, 0), (steel(.4, 2300 + 240 * i, .9, .1) * hump(.4, .11, .08), .22, 0), (cloth(.3, .09, .05), .4, 0))
    S['flense'] = mix(1.0, *[(whoosh(.2, .07, .035, 700, 2300 - 130 * k, 760, 2.2, .3), .9 - .1 * k, .10 * k) for k in range(8)], (steel(.9, 1870, .9, .3), .14, 0)); S['feint'] = mix(.34, (whoosh(.32, .06, .035, 420, 1500, 2600, 1.2, .5), .7, 0), (cloth(.28, .07, .045), .7, 0))
    S['trophy'] = air(mix(1.3, (steel(1.1, 1760, .97, .4), .55, 0), (thud(.5, 110, 40, .14), 1.1, .01), (whoosh(.3, .04, .03, 2200, 5200, 1800, 1.4, 0), .3, 0)), .26); S['harvest'] = air(mix(1.9, (voice(1.4, 123, (680, 1120, 2550), .012, .04, .9, .2, .15), .95, 0), (voice(1.3, 92, (540, 980, 2300), .012, .05, .9, .24, .2), .6, .01), (voice(1.2, 185, (680, 1120, 2550), .012, .06, .9, .15, .1), .3, .02), (thud(.8, 110, 32, .24), 1, 0), (straw(.9, 420, .06, .24, 1500, 8000), .5, .02)), .34, .9)
    S['wide'] = air(mix(1.1, (whoosh(1.0, .3, .15, 120, 620, 130, 1.1, 1.6), 1.3, 0), (whoosh(.9, .3, .11, 500, 1700, 420, 1.8, 0), .4, 0), (steel(.9, 520, .9, .2) * hump(.9, .32, .16), .2, 0)), .2)
    # ---- getting better at it
    glass = lambda d, f, r: norm(modes(d, f * np.array([1, 2.32, 4.25, 6.63]), r * np.array([1, .5, .3, .18]), np.array([1, .5, .3, .2]), .001)); S['level'] = air(mix(4.2, (thud(.8, 120, 36, .22), 1, 0), (bell(3.4, 293.7, 1.6), .6, 0), *[(horn(.9 if k < 3 else 1.7, f, .04), .42, .16 * k) for k, f in enumerate((293.7, 370, 440, 587.3))], *[(harp(1.8, f, .8), .28, .5 + .07 * k) for k, f in enumerate((587.3, 740, 880, 1174.7, 1480))], (voice(1.9, 293.7, (600, 1000, 2600), a=.15, r=1.2), .22, .48)), .42, 1.3)
    S['pane'] = air(mix(1.5, (glass(1.3, 1174.7, .32), .6, 0), (glass(1.1, 1760, .24), .3, .05), (tone(1.1, 587.3, .4), .3, .01), (crack(.02, 3000, 12000, .002), .3, 0)), .3); S['unpane'] = air(mix(.8, (glass(.6, 880, .14), .5, 0), (glass(.5, 660, .12), .35, .06)), .2); S['yawn'] = mix(.9, (breath(.85, (480, 860, 2300), False), .8, 0))
    # ---- Harrow Cross
    for i in range(2): S[f'sweep{i}'] = mix(.62, (norm(bp(nz(.6), 1500, 5600) * hump(.6, .24, .11) * (1 + .7 * lp(nz(.6), 70) * 9)), .7, 0), (norm(bp(nz(.6), 420, 1300) * hump(.6, .22, .10)), .35, 0), (straw(.5, 110, .16, .10, 2600, 9000), .3, .05))
    for i in range(2): S[f'slap{i}'] = air(mix(.5, (norm(bp(nz(.2), 320, 2600 + 300 * i) * env(.2, .001, .022)), 1, 0), (thud(.2, 210 - 20 * i, 90, .035), .7, 0), (drops(.4, 26, 700, 2600), .32, .02)), .14)
    for i in range(2): S[f'pestle{i}'] = mix(.5, (steel(.3, 1480 + 120 * i, .7, .05), .22, .02), (norm(bp(nz(.5), 900, 3400) * hump(.5, .2, .1) * (1 + .5 * np.sin(2 * np.pi * 31 * T(.5)))), .5, 0), (wood(.2, 330), .35, .02))
    S['talk'] = mix(.16, (wood(.12, 410), .45, 0), (paper(.14, .05, .025), .3, .01))
    S['quest'] = air(mix(1.9, (paper(.5, .12, .07), .5, 0), (paper(.3, .08, .04), .35, .16), (harp(1.4, 440, .5), .4, .12), (harp(1.3, 587.3, .5), .42, .26), (harp(1.3, 880, .55), .34, .40)), .3, .9)
    S['onward'] = air(mix(1.3, (paper(.3, .07, .04), .4, 0), (harp(1.1, 659.3, .36), .36, .06), (harp(1., 880, .32), .3, .17)), .28, .8)
    S['finish'] = air(mix(3.9, (thud(.7, 130, 40, .16), .9, 0), *[(harp(2.4, f, .8), g, .02 + .125 * k) for k, (f, g) in enumerate(((293.7, .4), (440, .4), (587.3, .42), (740, .4), (880, .42), (1174.7, .4)))], (horn(1.5, 293.7, .05), .24, .5), (horn(1.5, 440, .04), .2, .5), (horn(1.4, 587.3, .03), .17, .52), (bell(3., 587.3, 1.3), .3, .5), (bell(2.6, 1174.7, .9), .12, .52)), .38, 1.2)
    S['door'] = air(mix(1.25, (steel(.2, 1250, .8, .04), .5, 0), (wood(.2, 260), .5, .015), (creak(.62, 170, 390, 24), .55, .10), (thud(.35, 120, 52, .07), 1, .78), (wood(.4, 130), .9, .78), (steel(.2, 1050, .8, .04), .35, .82)), .2)
    blow = lambda q: mix(.8, (steel(.7, 910 * q, .97, .2), .7, 0), (steel(.7, 1365 * q, .95, .13), .3, .002), (thud(.25, 190, 70, .04), .8, 0), (crack(.05, 1200, 9000, .006), .7, 0))
    S['forge'] = air(mix(2.6, (blow(1), .8, 0), (blow(1.03), .55, .21), (blow(1), 1, .42), (norm(hp(nz(1.4), 2400) * env(1.4, .05, .42)), .4, .78), (harp(1.2, 880, .4), .22, .84), (harp(1.2, 1318.5, .4), .2, .94)), .26)
    S['apart'] = air(mix(1.0, (creak(.3, 300, 620, 60), .5, 0), (cloth(.35, .1, .05), .7, .02), (plate(.3, 610), .7, .2), (rattle(.6, 18, 1900), .55, .22), (wood(.3, 210), .5, .24)), .16)
    S['eat'] = air(mix(1.1, (wood(.2, 430), .5, 0), (steel(.2, 2100, .6, .03), .16, .01), (norm(sum(np.sin(2 * np.pi * np.cumsum(170 + 220 * hump(1., c, .035)) / SR) * hump(1., c, .035) for c in (.2, .42, .66))), .5, 0), (wood(.3, 250), .8, .82), (thud(.2, 150, 70, .04), .5, .82)), .1)
    def cock(d=1.7):                                                     # up, down a little, and long
        t = T(d); f = np.interp(t, (0, .14, .2, .34, .42, .62, .8, 1.3, d), (520, 760, 610, 820, 700, 1040, 980, 820, 520)) * (1 + .012 * np.sin(2 * np.pi * 26 * t)); a = np.interp(t, (0, .03, .15, .19, .33, .38, .5, 1.25, d), (0, .8, .8, .1, .8, .15, 1, .7, 0)); ph = 2 * np.pi * np.cumsum(f) / SR
        return norm(bp(np.tanh(3 * (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph))) * (1 + .3 * lp(nz(d), 90) * 8), 700, 4200) * a)
    S['morning'] = air(mix(4.4, *[(harp(2.2, f, .9), .26, .24 * k) for k, f in enumerate((587.3, 440, 370, 293.7))], (cock(), .55, 1.7), (cock() * .8, .2, 2.6)), .5, 1.6)
    # ---- the duel with the Reeve
    def low(d, f, vowel, **k): return lp(voice(d, f, vowel, **k), 2300)
    for i in range(2): S[f'swung{i}'] = mix(1.1, (whoosh(1.05, .5, .15, 90, 420 + 60 * i, 110, 1.2, 1.3), 1, 0), (whoosh(.8, .42, .1, 300, 1100, 280, 1.6, .2), .4, .08), (creak(.5, 210, 330, 42), .10, 0), (straw(.7, 180, .3, .2), .16, .2))
    for i in range(3): S[f'maul{i}'] = air(mix(1.6, (thud(1.3, 118, 31 + 3 * i, .34), 1.35, 0), (wood(.5, 92 + 9 * i), 1.0, .001), (crack(.1, 500, 6500, .016), .7, 0), (straw(1.1, 620, .04, .2), .5, .01), (lp(nz(1.2), 210) * env(1.2, .004, .26), .9, .01), (plate(.4, 300), .22, .004)), .3, .8)
    for i in range(2): S[f'bundle{i}'] = mix(.5, (straw(.45, 330, .03, .09), .9, 0), (thud(.3, 140, 66, .05), .6, .008), (creak(.24, 320, 460, 70), .13, .05))
    S['mown'] = air(mix(2.6, (whoosh(1.5, .55, .2, 120, 900, 150, 1.2, 1.2), 1.1, 0), (whoosh(1.1, .45, .1, 1400, 5200, 900, 1.6, 0), .4, .1), (steel(1.1, 760, .85, .5), .16, .42), (straw(1.9, 1500, .1, .42), .8, .42), (thud(1.2, 100, 33, .3), .9, .5)), .3, .9)
    S['lash'] = air(mix(.8, (whoosh(.42, .3, .07, 420, 3600, 900, 1.8, .1), .8, 0), (crack(.05, 1400, 9000, .004), 1, .335), (cloth(.4, .06, .05), .35, .35), (creak(.3, 260, 420, 80), .2, .42)), .2)
    for i in range(4): f0 = (88, 79, 96, 84)[i]; S[f'reeve{i}'] = air(mix(1.5, *[(low(d, f0 * q, w, bend=.10, rough=.10, a=.03, r=.12), g, at) for at, d, q, w, g in ((0, .26, 1.0, (520, 900, 2300), .8), (.25, .2, 1.12, (430, 1400, 2400), .7), (.46, .34, .96, (600, 1000, 2400), .85), (.80, .42, .84, (410, 820, 2200), .7))[: 4 if i % 2 == 0 else 3]]), .32, .8)
    for i in range(2): S[f'heave{i}'] = air(mix(.8, (low(.55, 104 - 12 * i, (640, 1060, 2400), bend=.35, rough=.3, a=.02, r=.3), 1, 0), (breath(.4, (480, 900, 2200), False), .3, .02)), .25)
    S['shatter'] = air(mix(2.4, (thud(1.2, 190, 40, .3), 1.3, 0), (crack(.14, 600, 8000, .02), 1, 0), (wood(.5, 130), .8, .004), (plate(.6, 380), .5, .002), (bell(2.2, 196, 1.0), .34, 0), (bell(2.0, 294, .9), .22, .03), (straw(1.2, 700, .03, .22), .5, .02)), .32, 1.)
    S['bloom'] = air(mix(2.2, *[(tone(.9, 440 * 2 ** (q / 12), .34), .09 + .04 * (k % 3 == 0), .02 + .075 * k) for k, q in enumerate((5, 8, 12, 15, 17, 20, 24, 27, 29, 32))], (straw(1.5, 240, .5, .4, 3000, 11000), .16, 0), (whoosh(1.6, .7, .3, 500, 2600, 1500, 1.1, .1), .2, 0)), .34, 1.1)
    S['soon'] = mix(.68, (sweep(nz(.66), 380, 3400, 2.4, 2.2) * np.linspace(0, 1, int(.66 * SR)) ** 2.4 * .5, .5, 0), (np.sin(2 * np.pi * np.cumsum(294 * (1 + np.linspace(0, 1, int(.66 * SR)) ** 2)) / SR) * np.linspace(0, 1, int(.66 * SR)) ** 3, .26, 0))
    S['good'] = air(mix(.5, (wood(.2, 620), .5, 0), (tone(.45, 880, .16), .5, 0), (tone(.45, 1319, .13), .3, .012)), .16)
    S['early'] = mix(.2, (wood(.18, 260), .8, 0), (lp(nz(.12), 900) * env(.12, .001, .02), .4, 0))
    S['yours'] = air(mix(1.0, (tone(.8, 587, .28), .5, 0), (tone(.8, 880, .32), .5, .085), (wood(.14, 900), .16, 0)), .2)
    S['resolve'] = air(mix(.6, (tone(.5, 1175, .15), .5, 0), (tone(.5, 1760, .13), .22, .03)), .16)
    S['ready'] = air(mix(.8, (cloth(.3, .05, .04), .5, 0), (jingle(.2, 9), .2, .03), (wood(.2, 330), .5, .02)), .14)
    return S


def murmur(d, n, f0, seed, lo=.5):
    """people talking on the other side of a square: syllables without words"""
    r = np.random.default_rng(seed); o = np.zeros((int(d * SR), 2))
    for k in range(n):
        at, f, pan = r.uniform(0, 3), f0 * r.uniform(.75, 1.7), r.uniform(.15, .85)
        while at < d - 2:
            for _ in range(int(r.integers(4, 13))):
                l = r.uniform(.09, .24); t = T(l); w = f * r.uniform(.88, 1.2) * (1 - .12 * t / l); ph = np.cumsum(w) / SR; src = lp((ph % 1) * 2 - 1, 2600); v = ((730, 1090), (530, 1840), (390, 1990), (570, 840), (440, 1020), (640, 1190))[int(r.integers(6))]; s = (bp(src, v[0] * .85, v[0] * 1.15) + .5 * bp(src, v[1] * .88, v[1] * 1.12)) * np.sin(np.pi * t / l) ** .7 * r.uniform(lo, 1)
                i = int(at * SR); e = min(len(s), len(o) - i)
                if e > 0: o[i:i + e, 0] += s[:e] * (1 - pan); o[i:i + e, 1] += s[:e] * pan
                at += l * r.uniform(.85, 1.3)
                if at > d - 1: break
            at += r.uniform(.5, 3.4)
    return o / np.abs(o).max()


def loops():
    """long stereo beds. Each has a tail beyond its loop length, so copies overlap cleanly."""
    L, tail = 22., 3.; n = int((L + tail) * SR); t = np.arange(n) / SR; fade = np.clip(t / tail, 0, 1) * np.clip((L + tail - t) / tail, 0, 1); O = {}
    def gust(per, ph): return .5 + .5 * np.sin(2 * np.pi * t / per + ph)
    W = []
    for c in (0, 1): a = rng.normal(size=n); W.append((bp(a, 180, 620) * (.25 + .5 * gust(11, .4 + c * .5) * gust(7.3, 1)) + bp(a, 2400, 7800) * .2 * (gust(11, .1 + c * .5) ** 2) * (.6 + .4 * lp(rng.normal(size=n), 7) * 30)) * .9)
    O['wind'] = (np.sqrt(fade) * np.stack(W)).T, L
    B = np.zeros((n, 2))
    def bird(at, dur, base, pan, g):                                  # skylark: endless quick bubbling
        i = int(at * SR); u = T(dur); f = np.zeros(len(u)); a = np.zeros(len(u)); p = 0
        while p < len(u) - 3000:
            k = int(rng.uniform(.045, .11) * SR); v = np.linspace(0, 1, k); f0 = base * rng.uniform(.8, 1.35); kind = rng.integers(0, 3); m = [f0 * (1 + .25 * v), f0 * (1.2 - .3 * v), f0 * (1 + .12 * np.sin(v * rng.uniform(12, 40)))][kind]; e = min(k, len(u) - p); f[p:p + e] = m[:e]; a[p:p + e] = np.sin(np.pi * v[:e]) ** .7 * rng.uniform(.4, 1); p += k + int(rng.uniform(.004, .05) * SR)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * a * np.minimum(np.minimum(u / 1.2, 1), (dur - u) / 1.2).clip(0, 1) * g; e = min(len(s), n - i); B[i:i + e, 0] += s[:e] * (1 - pan); B[i:i + e, 1] += s[:e] * pan
    bird(1.5, 7, 4100, .7, .05); bird(12.5, 7.5, 3700, .25, .04)
    for at in (9.6, 10.2, 20.3): bird(at, .32, 2900, .85, .05)
    for q in range(3): c = rng.normal(size=n); ch = bp(c, 5200 + 500 * q, 5600 + 500 * q) * (np.sin(2 * np.pi * (19 + 2.3 * q) * t) > .2) * (.5 + .5 * np.sin(2 * np.pi * t / (5.5 + q) + q)); B[:, q % 2] += lp(ch, 9000) * .05; B[:, (q + 1) % 2] += lp(ch, 7000) * .02
    bee = np.sin(2 * np.pi * np.cumsum(205 + 14 * np.sin(2 * np.pi * .7 * t) + 5 * np.sin(2 * np.pi * 5.1 * t)) / SR); bee = np.tanh(bee * 2.5) * np.exp(-((t - 16) / 1.8) ** 2) * .022; B[:, 0] += bee * np.clip((t - 14) / 4, 0, 1); B[:, 1] += bee * np.clip((18 - t) / 4, 0, 1)
    O['meadow'] = B * np.sqrt(fade)[:, None], L
    bpm = 104; beat = 60 / bpm; bars = 8; L2 = bars * 4 * beat; m = int((L2 + 2) * SR); D = np.zeros((m, 2)); lo = lambda g: thud(.7, 112, 58, .16) * g; hi = lambda g: mix(.3, (wood(.25, 330), .5, 0), (bp(nz(.2), 900, 3600) * env(.2, .001, .03), .4, 0)) * g
    def put(s, at, pan): i = int((at + rng.normal(0, .004)) % L2 * SR); e = min(len(s), m - i); D[i:i + e, 0] += s[:e] * (1 - pan) * 1.4; D[i:i + e, 1] += s[:e] * pan * 1.4
    for b in range(bars):
        o = b * 4 * beat
        for q, g in ((0, 1), (1.5, .62), (2, .8), (3.5 if b % 2 else 3, .55)): put(lo(g), o + q * beat, .45)
        for q, g in ((1, .5), (1.75, .22), (2.5, .3), (3, .5), (3.25, .2), (3.75, .28)): put(hi(g * rng.uniform(.8, 1.1)), o + q * beat, .64)
        if b % 4 == 3:
            for k in range(6): put(hi(.16 + .05 * k), o + (3 + k / 6) * beat, .3)
    u = np.arange(m) / SR; dr = np.zeros(m)
    for f, g in ((73.42, 1), (110, .7), (146.83, .35)): dr += g * sum(np.sin(2 * np.pi * f * h * u * (1 + .0006 * np.sin(2 * np.pi * .19 * h * u)) + h) / h ** 1.25 for h in range(1, 12))
    dr = lp(dr, 760) * (.75 + .25 * np.sin(2 * np.pi * u * 4 / L2)) ; dr *= np.clip(u / .8, 0, 1) * np.clip((L2 + 1 - u) / 1, 0, 1); wet = np.stack([air(D[:, c], .22, .8)[:m] for c in (0, 1)], 1); O['drums'] = wet * .5 + (dr / np.abs(dr).max() * .16)[:, None], L2
    w = []                                                               # the pond lapping at its bank, frogs left out on purpose
    for c in (0, 1): lap = sum(hump(L + tail, at, .5) for at in np.cumsum(rng.uniform(1.1, 2.3, 16))); w.append(norm(bp(rng.normal(size=n), 260, 1300) * (.18 + .5 * lap)) * .5 + norm(drops(L + tail, 210, 500, 1900)) * .42)
    O['water'] = (np.sqrt(fade) * np.stack(w)).T * .5, L
    q = np.sqrt(fade)[:, None]; wet = lambda x, g, d: np.stack([air(x[:, c], g, d)[:len(x)] for c in (0, 1)], 1)
    def lay(B, s, at, pan, g): i = int(at * SR); e = min(len(s), len(B) - i); B[i:i + e, 0] += s[:e] * (1 - pan) * 1.4 * g; B[i:i + e, 1] += s[:e] * pan * 1.4 * g
    # the square: people, hens, somebody's cart, a hammer two streets away
    B = lp2(murmur(L + tail, 7, 125, 3), 1700) * .5
    for at, pan in ((2.1, .25), (2.5, .28), (3.2, .24), (8.8, .8), (9.1, .82), (14.4, .3), (14.7, .3), (15.3, .28), (19.6, .75)):
        u = T(.16); f = 620 + 330 * np.sin(np.pi * u / .16); lay(B, norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + .2 * nz(.16), 600, 2300) * np.sin(np.pi * u / .16) ** 1.5), at + rng.uniform(-.05, .05), pan, .055)
    for at in (5.2, 5.75, 6.3, 6.85, 12.6, 13.15, 13.7): lay(B, lp(steel(.5, 980, .9, .1), 2600), at, .72, .05)
    for k in range(9): lay(B, lp(wood(.2, 96 + 9 * (k % 3)), 900), 16.4 + k * .31 + rng.uniform(-.03, .03), .2 + .06 * k, .10 * np.sin(np.pi * (k + 1) / 10))
    lay(B, bell(3., 523, 1.3), 10.4, .4, .045); O['town'] = wet(B, .3, 1.) * q, L
    # the inn: a fire, mugs, the same people but closer
    B = lp2(murmur(L + tail, 6, 118, 9), 2300) * .55; c = np.zeros(n)
    for _ in range(330): i = int(rng.random() * (n - 3000)); k = int(rng.uniform(.001, .008) * SR); c[i:i + k] += rng.normal(size=k) * np.exp(-np.arange(k) / (k * .3)) * rng.uniform(.1, 1) ** 2
    fire = norm(bp(c, 500, 6500)) * .34 + norm(lp(rng.normal(size=n), 210) * (.8 + .4 * lp(rng.normal(size=n), 3) * 60)) * .16; B[:, 0] += fire * .5; B[:, 1] += fire * .95
    for at, pan in ((3.4, .3), (3.52, .32), (7.9, .7), (13.3, .6), (17.8, .35), (18.3, .36)): lay(B, mix(.3, (wood(.25, 380 + 60 * rng.random()), .8, 0), (steel(.2, 2300, .6, .03), .1, 0)), at, pan, .16)
    O['inn'] = wet(B, .22, .5) * q, L
    # Rolf's lute, when he has it back
    H = {k: 440 * 2 ** (v / 12) for k, v in dict(A2=-24, C3=-21, D3=-19, F3=-16, G3=-14, A3=-12, B3=-10, C4=-9, D4=-7, E4=-5, F4=-4, G4=-2, A4=0, B4=2, C5=3, X5=4, D5=5, E5=7, F5=8).items()}; beat = 60 / 100; L3 = 12 * 3 * beat; m = int((L3 + 2.5) * SR); B = np.zeros((m, 2))
    pluck = lambda f, d: norm(sum(np.sin(2 * np.pi * f * h * (1 + .00016 * h * h) * T(d)) * np.exp(-T(d) * (1.5 + h * .85) * (f / 330) ** .4) * abs(np.sin(np.pi * h * .17)) / h ** .85 for h in range(1, 14)) + .10 * bp(nz(d), 1200, 5000) * env(d, .0008, .008))
    tune = ['A4 1 D5 1 C5 1', 'B4 1.5 A4 .5 G4 1', 'A4 1 F4 1 E4 .5 F4 .5', 'D4 3', 'D5 1.5 E5 .5 F5 1', 'E5 1 D5 .5 C5 .5 B4 1', 'C5 1 A4 1 B4 .5 X5 .5', 'D5 3', 'F5 1 E5 1 D5 1', 'E5 1.5 D5 .5 C5 1', 'A4 1 B4 .5 A4 .5 G4 .5 E4 .5', 'D4 3']
    under = ['D3 A3 D4', 'G3 B3 D4', 'D3 A3 D4', 'D3 F3 A3', 'D3 A3 D4', 'C3 G3 C4', 'F3 A3 C4', 'D3 A3 D4', 'D3 A3 D4', 'C3 G3 C4', 'A2 E4 G3', 'D3 A3 D4']
    for b in range(12):
        at = b * 3 * beat; w = tune[b].split(); o = 0
        for nm, l in zip(w[::2], w[1::2]): lay(B, pluck(H[nm], min(2.4, float(l) * beat + .9)), at + o * beat + rng.normal(0, .008) + .02, .55, .5 * rng.uniform(.85, 1)); o += float(l)
        for k, nm in enumerate(under[b].split()): lay(B, pluck(H[nm], 1.7), at + k * beat + rng.normal(0, .008) + .02, .42, (.42, .2, .22)[k])
    O['lute'] = wet(B, .3, .8), L3
    # night in the meadow: crickets near and far, never quite together, and an owl who asks twice in twenty seconds
    rg = np.random.default_rng(77); B = np.zeros((n, 2))
    for f, per, k, pan, g, off in ((4350, .74, 3, .22, .050, .0), (4620, .83, 3, .78, .042, .31), (3980, 1.02, 4, .58, .030, .52), (4820, .61, 2, .06, .018, .2), (4130, .92, 3, .94, .018, .7)):
        at = off; rest = 0
        while at < L + tail - .5:
            if rg.random() < .07: at += rg.uniform(1.2, 2.6)
            for q in range(k):
                d = .034; u = T(d); lay(B, np.sin(2 * np.pi * (f - 210 * u / d) * u + 1.2 * np.sin(2 * np.pi * 62 * u)) * np.sin(np.pi * u / d) ** 1.3, min(at + q * .047, L + tail - .2), pan, g * rg.uniform(.8, 1.1))
            at += per * rg.uniform(.94, 1.07)
    for c in (0, 1): B[:, c] += bp(rg.normal(size=n), 3700, 5200) * .010 * (.6 + .4 * np.sin(2 * np.pi * t / 7.3 + c)) + bp(rg.normal(size=n), 200, 700) * .035 * (.5 + .5 * np.sin(2 * np.pi * t / 11 + c * .6))
    def owl(at, notes, pan, g):
        for o, d, f in notes: u = T(d); w = f * (1 + .05 * np.sin(np.pi * u / d) - .05 * u / d); lay(B, lp(np.sin(2 * np.pi * np.cumsum(w) / SR) * np.sin(np.pi * np.clip(u / d, 0, 1)) ** .8 * (1 + .16 * np.sin(2 * np.pi * 13 * u) * (d > .6)), 1400), at + o, pan, g)
    owl(6.2, ((0, .42, 392), (1.0, .16, 370), (1.24, .95, 388)), .82, .075); owl(17.4, ((0, .45, 398), (1.05, .15, 372), (1.28, 1.0, 392)), .84, .05)
    O['night'] = wet(B, .24, .9) * np.sqrt(fade)[:, None], L
    return O


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/sound'; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; os.makedirs(out, exist_ok=True); tot = 0; import json; info = {}
    for k, s in sounds().items():
        if only and k not in only: continue
        s = np.tanh(s / max(1e-9, np.abs(s).max()) * 1.15) * .86; e = np.where(np.abs(s) > .0015)[0]; s = s[:e[-1] + 200]; s[-200:] *= np.linspace(1, 0, 200); sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.45); tot += os.path.getsize(f'{out}/{k}.mp3')
    LOOP = {'wind', 'meadow', 'drums', 'water', 'town', 'inn', 'lute', 'night'}
    if not only or LOOP & set(only):
        if only: info = json.load(open(f'{out}/loops.json'))
        for k, (s, L) in loops().items():
            if only and k not in only: continue
            s = s / max(.9, np.abs(s).max()) * .9; sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.5); info[k] = round(L, 5); tot += os.path.getsize(f'{out}/{k}.mp3')
        json.dump(info, open(f'{out}/loops.json', 'w'))
    print(len(os.listdir(out)), 'files', tot // 1024, 'KB', info)
