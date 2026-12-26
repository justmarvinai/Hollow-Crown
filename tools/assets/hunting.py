"""Sounds of Hartwood and the Sett: hounds, boar, stag, a horn, bows, a net, logs that roll. And the music of both: for the wood by day, for the hour when you are the one being hunted, for the poachers' kitchen, and three layers for the duel with the Huntmaster. usage: python hunting.py [outdir] [only,these] [-v]
Its own dice, like acres.py. The Huntmaster's tune is a hunting song in E minor whose horn only knows G major, the way real horns only know one key; everything else in the wood is made of its first five notes."""
import json, os, sys
import numpy as np
import soundfile as sf
import sound as K
import music as Mu
import outdoors as Od
import acres as Ac
from sound import SR, T, nz, bp, lp, hp, env, hump, norm, mix, whoosh, steel, wood, thud, crack, straw, jingle, cloth, air, creak, breath, bell, modes, tone
from acres import growl, crackle, ticks, far, deep, sn

rng = np.random.default_rng(909)
for q in (K, Mu, Od, Ac): q.rng = rng
f_, midi, bow, pluck, pipe, sing, brass, shawm, boom, skin, rim, clap, many, shape = Mu.f_, Mu.midi, Mu.bow, Mu.pluck, Mu.pipe, Mu.sing, Mu.brass, Mu.shawm, Mu.boom, Mu.skin, Mu.rim, Mu.clap, Mu.many, Mu.shape
string = lambda d, f, r: norm(sum(np.sin(2 * np.pi * f * h * T(d) * (1 + .05 * np.exp(-T(d) / .02))) * np.exp(-T(d) / (r / h ** .6)) / h for h in range(1, 9)))


# ---------------------------------------------------------------- throats
def beast(d, f, fs, dirt=.4, gs=(1, .7, .3), am=0, amf=28, drive=2.6, shape_=((0, 0), (.06, 1), (.6, .8), (1, 0))):
    """f = [(when, pitch)…], fs = the shape of the mouth, am = how much it rattles"""
    u = T(d); w = np.interp(u / d, [q[0] for q in f], [q[1] for q in f]) * (1 + .015 * lp(nz(d), 30) * 12); s = np.tanh(drive * (sn(w) + .5 * sn(w * 2) + .3 * sn(w * 3))) * (1 - am * .5 + am * .5 * np.sin(2 * np.pi * amf * u)) + dirt * nz(d)
    return norm(sum(bp(s, q * .8, q * 1.22) * g for q, g in zip(fs, gs)) * np.interp(u / d, [q[0] for q in shape_], [q[1] for q in shape_]))
def hound(f0, l=.2): u = T(l); f = f0 * (1 + .55 * np.exp(-u / .035) - .3 * u / l); src = np.tanh(4 * (sn(f) + .4 * sn(2 * f))) + .7 * nz(l); return norm((bp(src, 330, 760) + .75 * bp(src, 900, 1600) + .22 * bp(src, 2200, 3200)) * np.minimum(u / .009, 1) * np.exp(-np.maximum(u - .07, 0) / .055))
def bay(f0, l=1.1): return beast(l, ((0, f0 * .8), (.14, f0 * 1.28), (.6, f0 * 1.2), (1, f0 * .82)), (560, 1050, 2300), .12, (1, .6, .15), .15, 7, 1.7, ((0, 0), (.1, 1), (.7, .8), (1, 0)))
def swine(r, l=.2): u = T(l); p = np.sin(2 * np.pi * (44 * r - 14 * u / l) * u); s = np.tanh(5 * p) + .9 * nz(l) * (p > 0); return norm((bp(s, 170, 420) + .7 * bp(s, 560, 980) + .25 * bp(s, 1700, 2600)) * np.interp(u / l, (0, .12, .6, 1), (0, 1, .7, 0)))
def said(parts, f, rough=.06, fall=.84):
    """a man who says something short, without the words"""
    d = sum(q[0] for q in parts); t = T(d); w = f * np.interp(t / d, (0, .18, .5, 1), (.94, 1.08, 1.02, fall)) * (1 + .005 * np.sin(2 * np.pi * 5.2 * t)) * (1 + rough * lp(rng.normal(size=len(t)), 48) * 9); ph = 2 * np.pi * np.cumsum(w) / SR; src = sum(np.sin(h * ph + h * .7) / h ** 1.08 for h in range(1, min(44, int(9000 / f)))) + .13 * rng.normal(size=len(t)); out = np.zeros(len(t)); at = 0
    for i, (l, v) in enumerate(parts):
        m = np.clip(np.minimum((t - at + .04) / .08 if i else 1, (at + l + .04 - t) / .08 if i < len(parts) - 1 else 1), 0, 1); out += m * (sum(bp(src, q * .87, q * 1.13) * g for q, g in zip(v, (1, .75, .4))) + lp(src, 380) * .22); at += l
    return norm(np.tanh(norm(out) * 1.4) * np.minimum(t / .016, 1) * np.clip((d - t) / .1, 0, 1) ** .8)
A, E_, I, O, U = (690, 1130, 2450), (520, 1650, 2450), (320, 2000, 2700), (470, 850, 2350), (340, 760, 2250)


def bird(seed, r=1.):
    """a song thrush: it says everything two or three times"""
    g = np.random.default_rng(seed); o = np.zeros(int(3.1 * SR)); at = .02
    while at < 2.5:
        n, l = int(g.integers(2, 5)), g.uniform(.05, .14); a, b, c = g.uniform(2100, 3900, 3) * r; tr = g.random() < .3
        for _ in range(n):
            if at > 2.7: break
            u = T(l); s = sn(np.interp(u / l, (0, .4, 1), (a, b, c)) * (1 + (.06 * np.sin(2 * np.pi * 46 * u) if tr else 0))) * np.sin(np.pi * u / l) ** .7; i = int(at * SR); o[i:i + len(s)] += s * g.uniform(.6, 1); at += l + g.uniform(.03, .07)
        at += g.uniform(.12, .34)
    return norm(o)


def sounds():
    S = {}
    # ---- hounds
    for i in range(2): S[f'growl{i}'] = air(growl(.95 + .15 * i, 62 + 7 * i, 84 + 8 * i, .42), .14); S[f'snarl{i}'] = air(mix(.75, (growl(.6, 96 + 10 * i, 158, .8), 1, 0), (norm(bp(nz(.4), 1500, 4800) * hump(.4, .12, .09)), .3, 0)), .16)
    for i in range(3): S[f'bark{i}'] = air(mix(.9, *[(hound(f, l), g, at) for at, f, l, g in (((0, 172, .2, 1), (.27, 164, .19, .9)), ((0, 158, .23, 1),), ((0, 181, .17, .85), (.21, 176, .17, 1), (.43, 168, .2, .9)))[i]]), .24, .8)
    for i in range(2): S[f'yelp{i}'] = air(mix(.6, (beast(.2, ((0, 640), (.25, 1220 + 90 * i), (1, 620)), (900, 1750, 3000), .18, (1, .8, .3), drive=1.5), 1, 0), (beast(.15, ((0, 800), (.3, 1010), (1, 560)), (900, 1700, 2900), .15, (1, .7, .2), drive=1.4), .5, .24)), .22)
    for i in range(2): S[f'jaws{i}'] = mix(.3, (wood(.12, 520 + 60 * i), 1, 0), (crack(.04, 1500, 8200, .004), 1, 0), (wood(.1, 690), .5, .016), (thud(.16, 190, 84, .03), .6, 0), (norm(bp(nz(.12), 700, 3000) * hump(.12, .03, .02)), .25, 0))
    for i in range(2): S[f'bay{i}'] = far(mix(4.2, *[(bay(f, l), g, at) for at, f, l, g in (((0, 330, 1.2, 1), (1.35, 318, 1.0, .8), (2.0, 262, 1.3, .55)), ((.2, 300, 1.3, .9), (.7, 372, .9, .6), (1.9, 336, 1.4, 1)))[i]]), 1500, .6, 1.9)
    # ---- a boar, and what is left of a very old one
    for i in range(2): S[f'swine{i}'] = air(mix(.7, *[(swine((1, .9)[i] * q, l), g, at) for at, q, l, g in ((0, 1, .17, .9), (.2, .86, .24, 1))[: 2 - (i == 1 and 0)]], (norm(bp(nz(.5), 300, 1100) * hump(.5, .3, .09)), .2, 0)), .16)
    for i in range(2): S[f'squeal{i}'] = air(mix(1.1, (beast(.78, ((0, 520), (.12, 1180 + 120 * i), (.4, 1390 + 80 * i), (.75, 1050), (1, 560)), (1250, 2350, 3500), .5, (1, .8, .4), .55, 33, 3.2), 1, 0), (swine(1.1, .2), .5, .74)), .2)
    S['hoofs'] = mix(1.35, *[(thud(.24, 128 + 9 * (k % 2), 50, .05), (.95, .7, .85, .6)[k % 4] * (1 - .022 * k), .25 * (k // 4) + (0, .055, .118, .165)[k % 4]) for k in range(20)], (norm(bp(nz(1.3), 240, 1500) * np.interp(T(1.3), (0, .12, 1.3), (0, 1, .35))), .26, 0), (straw(1.2, 240, .4, .5, 900, 5200), .22, 0))
    # ---- a stag
    S['snort0'] = air(mix(.6, (norm(bp(nz(.4), 380, 2600) * np.interp(T(.4), (0, .02, .14, .4), (0, 1, .55, 0))), 1, 0), (norm(lp(nz(.4), 260) * hump(.4, .06, .05)), .5, 0)), .16); S['snort1'] = air(mix(.8, (norm(bp(nz(.24), 420, 2800) * np.interp(T(.24), (0, .02, .1, .24), (0, 1, .5, 0))), .8, 0), (norm(bp(nz(.4), 340, 2300) * np.interp(T(.4), (0, .03, .16, .4), (0, 1, .5, 0))), 1, .25)), .16)
    S['bellow'] = air(mix(3.0, (beast(2.1, ((0, 78), (.12, 118), (.4, 146), (.7, 128), (1, 70)), (390, 760, 1650), .3, (1, .85, .3), .3, 21, 2.8, ((0, 0), (.08, .8), (.35, 1), (.75, .7), (1, 0))), 1, 0), (beast(.45, ((0, 96), (1, 70)), (380, 720, 1500), .35, (1, .7, .2), .4, 24), .6, 2.2)), .5, 1.8)
    # ---- people who drive, and one with a whip
    for i in range(2): S[f'clapper{i}'] = air(mix(1.1, *[(mix(.1, (wood(.09, (470, 610)[k % 2] * (1 + .06 * i)), 1, 0), (crack(.03, 1500, 8000, .004), .7, 0)), (.95, .7)[k % 2] * (1 - .3 * abs(k / 15 - .5)), .058 * k + rng.uniform(0, .009)) for k in range(15 + 2 * i)]), .22)
    for i in range(2): S[f'whip{i}'] = air(mix(.9, (whoosh(.4, .16, .06, 420, 2600 + 300 * i, 5200, 1.7, .2), .55, 0), (crack(.05, 900, 13000, .0035), 1.7, .2), (norm(bp(nz(.12), 1800, 9000) * env(.12, .0006, .014)), .8, .2), (thud(.2, 220, 90, .02), .4, .2)), .34, .9)
    for i in range(3): S[f'huntsman{i}'] = air(mix(1.3, *[(said(p, f, .055, fl), g, at) for at, p, f, fl, g in (((0, ((.12, U), (.16, E_)), 116, .9, .9), (.34, ((.13, A), (.2, U)), 108, .8, 1)), ((0, ((.18, O),), 112, .92, 1), (.27, ((.11, I), (.13, A)), 121, .95, .8), (.55, ((.26, U),), 104, .78, .9)), ((0, ((.14, E_), (.12, U), (.22, A)), 119, .74, 1),))[i]]), .3, .9)
    # ---- bows, arrows, things that catch you
    def fibres(d, f0, f1):
        o = np.zeros(int(d * SR)); at = .02
        while at < d - .08: u = at / d; k = int(.034 * SR); i = int(at * SR); q = np.arange(k) / SR; f = f0 + (f1 - f0) * u + rng.uniform(-60, 60); o[i:i + k] += (np.sin(2 * np.pi * f * q) + .6 * np.sin(2 * np.pi * f * 2.31 * q + 1) + .3 * np.sin(2 * np.pi * f * 4.1 * q)) * np.exp(-q / .007) * rng.uniform(.25, 1) * (.25 + .75 * u); at += rng.uniform(.6, 1.4) / (22 + 46 * u ** 1.5)
        return norm(o + .16 * bp(nz(d), 240, 1200) * np.linspace(.1, 1, len(o)) ** 1.4 * np.abs(o).max())
    S['bowcreak'] = air(fibres(1.05, 300, 700), .16)
    for i in range(2): S[f'twang{i}'] = air(mix(.8, (crack(.05, 900, 7800, .006), .9, 0), (string(.7, 78 + 8 * i, .14), 1, .001), (string(.4, 159 + 14 * i, .06), .45, .001), (wood(.26, 196 + 20 * i), .6, 0), (whoosh(.4, .05, .045, 2300, 4600 + 300 * i, 1200, 1.8, 0), .5, .008)), .2)
    for i in range(2): S[f'thwack{i}'] = air(mix(.5, (crack(.05, 700, 6800, .007), 1, 0), (thud(.3, 180, 62, .05), 1, 0), (wood(.3, 160 + 30 * i), .5, 0), *[(wood(.08, 330), .3 * .8 ** k, .03 + .034 * k) for k in range(6)]), .16)
    S['snare'] = air(mix(1.1, (crack(.05, 1200, 9000, .005), .8, 0), (string(.5, 148, .1), .7, .001), (whoosh(.4, .09, .05, 500, 2600, 700, 1.6, .4), .8, .01), (cloth(.3, .06, .04), .6, .06), (straw(.7, 200, .12, .16, 1200, 6400), .45, .03), (creak(.4, 190, 320, 44), .4, .2), (thud(.3, 120, 60, .05), .5, .13)), .18)
    S['net'] = air(mix(.9, (whoosh(.5, .15, .08, 260, 1100, 340, 1.1, .7), .8, 0), (cloth(.5, .2, .1), .9, 0), *[(thud(.12, rng.uniform(150, 240), 90, .018), rng.uniform(.2, .5), .24 + rng.uniform(0, .16)) for _ in range(8)], *[(string(.12, rng.uniform(180, 320), .02), .16, .2 + rng.uniform(0, .2)) for _ in range(7)]), .14)
    S['logs'] = air(mix(3.9, (norm(lp(nz(3.4), 150) * (1 + .6 * np.sin(2 * np.pi * 5.2 * T(3.4)) + .4 * np.sin(2 * np.pi * 7.7 * T(3.4))) * np.interp(T(3.4), (0, .2, 2.1, 3.4), (0, 1, .75, 0))), 1.1, .1), *[(mix(.5, (thud(.4, rng.uniform(105, 145), 44, .08), 1, 0), (wood(.35, rng.uniform(95, 190)), .8, 0)), g * rng.uniform(.6, 1), t + rng.uniform(-.03, .03)) for t, g in zip(np.cumsum(np.linspace(.085, .2, 24)), np.interp(np.arange(24), (0, 4, 23), (.7, 1, .3)))], (straw(2.4, 380, .6, .6, 1100, 5600), .3, .2)), .2)
    S['hop'] = mix(.42, (thud(.24, 118, 58, .045), .8, .03), (straw(.4, 150, .05, .06, 1500, 7000), .7, 0), (cloth(.2, .04, .03), .3, 0))
    # ---- what grows, burns and blinds
    S['sprout'] = air(mix(1.0, (creak(.5, 420, 960, 38), .5, 0), (straw(.8, 170, .22, .2, 1900, 8600), .7, 0), *[(tone(.5, 440 * 2 ** (q / 12), .12), .09, .2 + .07 * k) for k, q in enumerate((3, 10, 15))]), .22)
    S['fire'] = air(mix(1.7, (whoosh(1.0, .16, .11, 170, 1500, 240, 1.1, .9), 1, 0), (norm(lp(nz(1.5), 300) * np.interp(T(1.5), (0, .1, .5, 1.5), (0, 1, .6, 0))), .6, 0), (crackle(1.6, 190), .6, .04)), .14)
    S['hiss'] = air(mix(1.1, (norm(hp(nz(1.), 2600) * env(1., .02, .3)), .7, 0), (norm(bp(nz(.7), 900, 2600) * env(.7, .01, .13)), .5, 0), (crackle(.9, 40), .2, .05)), .14)
    S['glare'] = air(mix(1.9, *[(tone(1.7, f, .55) * np.minimum(T(1.7) / .1, 1), g, .02 * k) for k, (f, g) in enumerate(((1318.5, .4), (1397, .3), (1975.5, .3), (2637, .2)))], (norm(bp(nz(1.1), 3200, 9000) * np.interp(T(1.1), (0, .14, 1.1), (0, 1, 0))), .35, 0), (thud(.5, 170, 60, .09), .4, 0)), .4, 1.4)
    # ---- his hunt
    S['mark'] = air(mix(1.3, (thud(.7, 116, 44, .13), 1, 0), (bow(40, .5, a=.02, soft=.85, peaks=Mu.CELLO, rosin=.12, accent=1.2), .6, .01), (bow(41, .5, a=.02, soft=.85, peaks=Mu.CELLO, rosin=.12, accent=1.2), .45, .02), (thud(.5, 116, 44, .1), .6, .2)), .3, 1.1)
    S['tally'] = mix(.2, (wood(.1, 640), .8, .012), (norm(bp(nz(.09), 1700, 6800) * hump(.09, .03, .016)), .8, 0))
    S['muddle'] = air(mix(1.2, *[(pluck(m, .6, .7), .5, .09 * k + rng.uniform(0, .03)) for k, m in enumerate((71, 66, 69, 61, 64, 57))]), .3, 1.)
    def blow(notes): return mix(sum(l for _, l in notes) + .6, *[(brass(m, l * .97), .6, sum(q for _, q in notes[:i])) for i, (m, l) in enumerate(notes)], *[(brass(m, l * .97) * np.linspace(.6, 1, int((l * .97 + .12) * SR))[:len(brass(m, l * .97))], .3, .012 + sum(q for _, q in notes[:i])) for i, (m, l) in enumerate(notes)])
    G3, D4, G4, B4, D5 = 55, 62, 67, 71, 74
    S['hunthorn'] = air(blow([(D4, .16), (G4, .16), (B4, .16), (D5, .62), (B4, .16), (D5, 1.0)]), .6, 2.)
    S['farhorn'] = far(blow([(G3, .5), (D4, 1.1), (G4, .2), (G4, .2), (D4, 1.6)]), 1300, .8, 2.6)
    # ---- the wood when nobody does anything
    for i in range(3): S[f'thrush{i}'] = far(bird(20 + i, (1, .94, 1.06)[i]), 5200, .42, 1.4)
    for i in range(2): S[f'bough{i}'] = far(mix(1.9, (creak(1.1 + .3 * i, 150 + 30 * i, 230 + 30 * i, 17), .9, 0), (creak(.5, 260, 200, 20), .4, 1.1)), 2300, .4, 1.3)
    S['leaves'] = air(mix(2.6, (norm(bp(nz(2.5), 1100, 6400) * np.interp(T(2.5), (0, .7, 1.3, 2.5), (0, 1, .7, 0)) * (1 + .5 * lp(nz(2.5), 9) * 30)), .8, 0), (straw(2.4, 160, 1., .5, 2000, 8000), .3, 0)), .2)
    return S


# ---------------------------------------------------------------- places. Loops whose end runs into their beginning
def bed(L, tail, make):
    n = int((L + tail) * SR); t = np.arange(n) / SR; q = np.sqrt(np.clip(t / tail, 0, 1) * np.clip((L + tail - t) / tail, 0, 1))[:, None]; B = np.zeros((n, 2)); make(B, n, t); return B * q, L
def canopy():
    """a roof of leaves: it moves from one side to the other, and somewhere up there somebody is singing"""
    def make(B, n, t):
        for c in (0, 1):
            sw = .55 + .45 * np.sin(2 * np.pi * t / 11 + 1.7 * c) * np.sin(2 * np.pi * t / 7.33 + c); B[:, c] += .34 * norm(bp(rng.normal(size=n), 700, 5200) * sw * (1 + .4 * lp(rng.normal(size=n), 5) * 40)) + .2 * norm(lp(rng.normal(size=n), 420) * sw) + .05 * norm(bp(rng.normal(size=n), 5200, 11000) * (1.4 - sw))
        for k in range(15):
            at, pan, g = rng.uniform(0, 21), rng.uniform(.1, .9), rng.uniform(.03, .10); x = far(bird(100 + k, rng.uniform(.9, 1.35)), rng.uniform(3000, 6500), .6, 1.6) if k % 3 == 0 else far(Od.chirps(int(rng.integers(3, 9)), rng.uniform(3300, 6200), k), 6500, .5, 1.4); i = int(at * SR); x = x[:n - i]; B[i:i + len(x), 0] += x * g * np.cos(pan * 1.57); B[i:i + len(x), 1] += x * g * np.sin(pan * 1.57)
    return bed(22., 3., make)
def den():
    """a room that badgers dug and people moved into: earth all round, a fire at the far end, roots that give a little"""
    def make(B, n, t):
        fire = crackle(n / SR + .1, 420)[:n]
        for c in (0, 1): B[:, c] += .42 * norm(lp(rng.normal(size=n), 105) * (.7 + .3 * np.sin(2 * np.pi * t / 11 + c))) + .07 * norm(bp(rng.normal(size=n), 200, 560) * (.6 + .4 * np.sin(2 * np.pi * t / 5.5 + 2 * c))) + .10 * fire * (.8, .5)[c]
        for k in range(5): at = rng.uniform(0, 20); x = lp(creak(.9, 120, 190, 15), 900) * .06; i = int(at * SR); x = x[:n - i]; B[i:i + len(x)] += x[:, None] * np.array([rng.uniform(.4, 1), rng.uniform(.4, 1)])
    return bed(22., 3., make)


# ---------------------------------------------------------------- music
CH = dict(Em=('E2', 'B3 E4 G4'), G=('G2', 'B3 D4 G4'), D=('D2', 'A3 D4 F#4'), C=('C2', 'G3 C4 E4'), Am=('A2', 'A3 C4 E4'), B=('B1', 'B3 D#4 F#4'), Bm=('B1', 'B3 D4 F#4'))


def green():
    """the wood by day. 3/4, a small harp that takes its time and one pipe that has nowhere to be"""
    b = 60 / 76; BARS = 32; L = BARS * 3 * b; S = Mu.Song(L); Mu.E = b
    prog = 'Em Em G G D D Em Em  C C G G Am Am B B  Em Em G G C D Em Em  Am Am Em Em C D Em Em'.split()
    for i, c in enumerate(prog):
        lo, up = CH[c]; tri = [midi(q) for q in up.split()]; at = i * 3 * b; m = midi(lo) + (12 if midi(lo) < 40 else 0)
        S.lay(pluck(m, 3.4, .3, 1.2), at, .45, .34, .7)
        for k, q in enumerate(((0, 1, 2, 1, 2), (1, 2, 0, 2, 1), (0, 2, 1, 2, 3))[i % 3]): S.lay(pluck((tri + [tri[0] + 12])[q] + (12 if k == 4 and i % 4 == 3 else 0), 2.2, .5), at + (k + 1) * b / 2 + rng.normal(0, .012), .3 + .08 * k, .17 + .03 * (k == 2), .8)
        if i % 2 == 0:
            for v, q in enumerate(tri): [S.lay(x, at + late, .2 + .3 * v + (p - .5) * .2, .042, 1.1) for x, p, late in many(bow, q - (12 if v == 2 else 0), 5.7 * b, 2, .5, late=.05, a=.9, rel=.8, vib=.003, soft=1.3, rosin=.03, accent=0.)]
    T1 = 'B4 2 G4 1  F#4 1 E4 2  D5 2 B4 1  A4 1 G4 2  F#4 1 G4 1 A4 1  D4 3  E4 3  - 3'; T2 = 'E5 2 D5 1  C5 1 B4 2  D5 2 B4 1  G4 3  A4 1 B4 1 C5 1  E5 2 C5 1  B4 3  D#5 2 - 1'; T3 = 'B4 2 G4 1  F#4 1 E4 2  D5 2 E5 1  B4 3  C5 1 B4 1 G4 1  A4 1 G4 1 F#4 1  E4 3  - 3'; T4 = 'E5 1 D5 1 C5 1  E5 3  D5 1 B4 1 G4 1  B4 3  C5 1 B4 1 A4 1  F#4 2 D4 1  E4 5 - 1'
    S.tune(T1, 0, pipe, .62, .26, 1.); S.tune(T2, 24 * b, bow, .38, .17, 1., up=-12, a=.12, rel=.2, soft=1.2, accent=.2); S.tune(T3, 48 * b, pipe, .62, .27, 1.); S.tune(T3, 48 * b, bow, .36, .12, 1., up=-12, a=.12, rel=.2, accent=.2); S.tune(T4, 72 * b, pipe, .6, .25, 1.1)
    for at, m in ((21, 62), (22.5, 67), (45, 67), (46, 62), (93, 55), (94.5, 62)): S.lay(lp(brass(m, 1.3 * b), 1100), at * b, .8, .07, 2.4)   # far off, somebody has not given up
    return S.end(2.8, 3800, .7), L


def chased():
    """for the hour when the horn means you. 6/8, everything runs; the horn is behind you, then it is beside you"""
    e = Mu.E = 60 / 150 / 3; bar = 6 * e; prog = ('Em Em D D Em Em C D  ' + 'Em Em D D C D B B  ' * 3).split(); L = len(prog) * bar; S = Mu.Song(L); bm = [boom(46 + 3 * i, 1.0, .22) for i in range(2)]; sk = [skin(150 + 12 * i, .3, .05) for i in range(4)]; tk = [rim() for _ in range(4)]
    for i, c in enumerate(prog):
        lo, up = CH[c]; tri = [midi(q) for q in up.split()]; at = i * bar; m = midi(lo) + (12 if midi(lo) < 34 else 0); hot = i >= 16
        for q, g in ((0, .5), (3, .42)): S.lay(bm[(q > 0) * 1], at + q * e, .5, g, .3)
        for q, g in ((0, .2), (2, .26), (3, .18), (5, .28)): S.lay(sk[rng.integers(4)], at + q * e + rng.normal(0, .003), .42, g * (1.2 if i % 8 == 7 else 1), .3)
        for q in range(6): S.lay(tk[q % 4], at + q * e, .66, .05 + .05 * (q % 3 == 2), .2)
        for q in range(6): S.lay(bow(m + (12 if q in (2, 5) else 7 if q == 4 else 0), .8 * e, a=.01, rel=.05, vib=0, soft=.9, peaks=Mu.CELLO, rosin=.12, accent=1.2), at + q * e + rng.normal(0, .002), .46, .27 if q % 3 == 0 else .17, .25)
        if hot: [S.lay(bow(tri[(0, 1, 2, 1, 2, 0)[q]] + 12, .8 * e, a=.01, rel=.04, vib=0, soft=.95, accent=1.1), at + q * e, .72, .10, .5) for q in range(6)]
        else: S.lay(pluck(tri[i % 3] + 12, .8, .8), at + 2 * e, .7, .12, .4)
    call = 'D4 2 G4 1 B4 3  D5 5 - 1  B4 2 D5 1 G5 3  D5 5 - 1'; run = 'E5 1 F#5 1 G5 1 E5 2 B4 1  G5 2 F#5 1 E5 3  F#5 1 G5 1 A5 1 F#5 2 D5 1  A5 2 G5 1 F#5 3  E5 1 F#5 1 G5 1 C6 2 G5 1  F#5 2 A5 1 D6 3  B5 2 A5 1 F#5 2 D#5 1  F#5 3 B4 3'
    S.tune(call, 4 * bar, brass, .8, .13, 1.6); S.tune(run, 8 * bar, bow, .36, .18, .5, up=-12, n=2, spread=.2); S.tune(run, 16 * bar, bow, .38, .2, .5, up=-12, n=3, spread=.3); S.tune(call, 16 * bar, brass, .24, .15, 1., n=2, spread=.2); S.tune(run, 24 * bar, shawm, .6, .1, .5); S.tune(run, 24 * bar, bow, .4, .16, .5, n=2)
    return S.end(1.8, 4400, .5), L


def mutton():
    """the poachers' kitchen: they tiptoe, they stir, and one of them plays on the spoons. A minor, two to the bar"""
    b = 60 / 104; e = Mu.E = b / 2; bar = 4 * e; prog = 'Am Am D Am  Am Am B Em  C G Am Em  Am B Em Em'.split() * 2; L = len(prog) * bar; S = Mu.Song(L); sp = [mix(.1, (wood(.08, 900 + 130 * i), 1, 0), (steel(.08, 2500, .7, .012), .3, 0)) for i in range(3)]
    for i, c in enumerate(prog):
        lo, up = CH[c]; tri = [midi(q) for q in up.split()]; at = i * bar; m = midi(lo) + (12 if midi(lo) < 38 else 0)
        S.lay(pluck(m, .5, .35, 1.4), at, .44, .4, .3); S.lay(pluck(m + 7, .4, .35, 1.2), at + 2 * e, .44, .28, .3)
        for q in (1, 3): [S.lay(pluck(n, .3, .7, .4), at + q * e + .012 * v, .58 + .06 * v, .12, .35) for v, n in enumerate(tri)]
        for q, g in ((0, .07), (1, .12), (1.5, .08), (2, .06), (3, .13), (3.5, .07 * (i % 2))): S.lay(sp[rng.integers(3)], at + q * e + rng.normal(0, .004), .76, g, .4)
        if i % 4 == 3: S.lay(thud(.3, 110, 60, .05), at + 3 * e, .3, .2, .4)
    M1 = 'A3 1 - 1 C4 1 E4 1  D#4 1 E4 1 C4 1 A3 1  D4 1 - 1 F#4 1 A4 1  G#4 1 A4 1 E4 2  A3 1 - 1 C4 1 E4 1  A4 1 G4 1 E4 1 C4 1  B3 1 D#4 1 F#4 1 A4 1  G4 1 F#4 1 E4 2'; M2 = 'G4 2 E4 1 G4 1  D4 2 B3 1 D4 1  C4 1 B3 1 C4 1 E4 1  B3 3 - 1  A4 1 G#4 1 A4 1 C5 1  B4 1 A4 1 F#4 1 D#4 1  E4 2 B3 1 G3 1  E3 3 - 1'
    low = lambda m, d: bow(m, d, a=.02, rel=.05, vib=.004, soft=.8, peaks=((440, 150, 1.), (1120, 300, .7), (2300, 600, .3)), rosin=.02, accent=.5)
    S.tune(M1, 0, low, .4, .3, .5, legato=.62); S.tune(M2, 8 * bar, low, .4, .3, .5, legato=.7); S.tune(M1, 16 * bar, low, .4, .28, .5, legato=.62); S.tune(M1, 16 * bar, pipe, .66, .12, .7, up=12, legato=.5); S.tune(M2, 24 * bar, bow, .6, .16, .6, legato=.8); S.tune(M2, 24 * bar, low, .4, .24, .5, legato=.7)
    return S.end(1.5, 3000, .6), L


# ---------------------------------------------------------------- the Huntmaster. Three layers of the same length, like the Reeve's: he waits, he counts, he runs
A1 = 'E4 2 B4 1 B4 3  A4 2 B4 1 G4 3  F#4 2 A4 1 A4 3  G4 2 F#4 1 D4 3  E4 2 B4 1 B4 2 D5 1  B4 2 A4 1 G4 3  F#4 2 G4 1 F#4 1 E4 1 D4 1  E4 5 - 1'
A2 = 'E4 2 B4 1 B4 2 C#5 1  D5 2 B4 1 G4 3  F#4 2 A4 1 A4 2 B4 1  A4 1 G4 1 F#4 1 D4 3  E4 2 B4 1 B4 2 D5 1  E5 2 D5 1 B4 3  A4 1 B4 1 A4 1 G4 1 F#4 1 D4 1  E4 5 - 1'
B1 = 'D5 2 D5 1 G5 2 D5 1  B4 2 D5 1 G5 3  F#5 2 D5 1 A4 2 D5 1  F#5 5 - 1  E5 2 E5 1 G5 2 E5 1  D5 2 B4 1 G4 3  A4 2 B4 1 A4 1 G4 1 F#4 1  E4 5 - 1'
C1 = 'E5 5 - 1  F#5 5 - 1  G5 5 - 1  G5 2 F#5 1 E5 3  A5 5 - 1  B5 2 A5 1 G5 3  F#5 6  D#5 2 - 4'
D1 = 'A4 1 B4 1 C5 1 E5 2 C5 1  A4 1 C5 1 E5 1 A5 3  G5 2 E5 1 B4 2 E5 1  G5 1 F#5 1 E5 1 B4 3  C5 1 D5 1 E5 1 G5 2 E5 1  D5 1 E5 1 F#5 1 A5 3  B5 3 F#5 3  D#5 3 B4 2 - 1'
HA, HB, HC, HD = 'Em Em D D Em G D Em', 'G G D D C G D Em', 'Em Em C C Am Am B B', 'Am Am Em Em C D B B'
FORM = [('A', A1, HA), ('A', A2, HA), ('B', B1, HB), ('A', A2, HA), ('C', C1, HC), ('D', D1, HD), ('B', B1, HB), ('C', C1, HC)]
QE = 60 / 126 / 3; QB = 6 * QE; LONG = 64 * QB


def bars():
    for i, (k, tune, h) in enumerate(FORM):
        for j, c in enumerate(h.split()): yield i, k, j, c, (i * 8 + j) * QB
def drone(S, g):
    t = np.arange(S.n) / SR; o = np.zeros(S.n)
    for m, a in ((40, 1.), (47, .6), (52, .35)):
        f = round(f_(m) * S.L) / S.L
        for h in range(1, 13): o += a * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6)) * shape(h, f, Mu.CELLO, .1) / h ** 1.1
    S.lay(norm(o * (1 + .2 * np.sin(2 * np.pi * t * round(S.L / 5) / S.L))), 0, .5, g, .5)


def hunt1():
    """he stands and waits: strings plucked in twos, a knife that marks every beat, one low fiddle, and the horn when it is his turn"""
    e = Mu.E = QE; S = Mu.Song(LONG); hb = [boom(48 + 2 * i, 1., .2) for i in range(2)]; nick = [mix(.12, (wood(.09, 610 + 40 * i), .9, .008), (norm(bp(nz(.05), 1800, 7000) * hump(.05, .015, .008)), .5, 0)) for i in range(3)]
    for i, k, j, c, at in bars():
        lo, up = CH[c]; tri = [midi(q) for q in up.split()]; m = midi(lo) + (12 if midi(lo) < 34 else 0)
        S.lay(hb[0], at, .5, .34, .3); S.lay(hb[1], at + 2 * e, .5, .16, .3)                                        # a heart: one, and the little one after it
        for q in (0, 3): S.lay(nick[rng.integers(3)], at + q * e, .74, .11, .5)
        for q, g in ((0, .46), (2, .22), (3, .34), (5, .24)): S.lay(pluck(m + (12 if q in (2, 5) else 0), .7, .5, 1.3), at + q * e + rng.normal(0, .003), .44, g, .25)
        for q, n in ((1, 0), (2, 1), (4, 1), (5, 2)): S.lay(pluck(tri[n], .5, .75, .5), at + q * e + rng.normal(0, .004), .3 + .1 * n, .13, .35)
        if j % 8 == 7: [S.lay(skin(150 + 8 * q, .3, .05), at + q * e, .4 + .03 * q, .08 + .035 * q, .3) for q in range(6)]
    drone(S, .10)
    for i, (k, tune, h) in enumerate(FORM):
        at = i * 8 * QB
        if k == 'A': S.tune(tune, at, bow, .40, .29, .5, up=-12, a=.04, peaks=Mu.CELLO, rosin=.08); i and S.tune(tune, at, pipe, .62, .15, .7)
        elif k == 'B': S.tune(tune, at, brass, .72, .19, 1.1, up=-12); S.tune(tune, at, pipe, .58, .14, .7)
        elif k == 'C': S.tune(tune, at, bow, .42, .22, .7, up=-12, a=.1, n=2, spread=.2)
        else: S.tune(tune, at, bow, .40, .24, .5, up=-12, a=.02, accent=.9)
    return S.end(2.0, 4000), LONG


def hunt2():
    """he counts: people run, sticks beat on trunks, and the fiddles go in front"""
    e = Mu.E = QE; S = Mu.Song(LONG); bm = [boom(44 + 2 * i, 1.2, .28) for i in range(2)]; st = [mix(.2, (wood(.2, 330 + 50 * i), 1, 0), (crack(.03, 1300, 7000, .004), .5, 0)) for i in range(4)]; sk = [skin(140 + 10 * i) for i in range(4)]
    for i, k, j, c, at in bars():
        tri = [midi(q) for q in CH[c][1].split()]
        for q, g in ((0, .30), (3, .2)): S.lay(bm[(q > 0) * 1], at + q * e, .5, g, .3)
        for q, g in ((0, .2), (2, .16), (3, .2), (5, .17)): S.lay(sk[rng.integers(4)], at + q * e + rng.normal(0, .003), .42, g, .3)
        for q in ((2, 5) if j % 2 else (2, 4, 5)): S.lay(st[rng.integers(4)], at + q * e + rng.normal(0, .005), .2 + .6 * rng.random(), .12, .5)
        for q in range(6): S.lay(bow(tri[(0, 2, 1, 2, 1, 2)[q]], .8 * e, a=.012, rel=.05, vib=0, soft=1., accent=1.1), at + q * e + rng.normal(0, .003), .7, .13 if q % 3 == 0 else .08, .4)
        if k in 'CB': [S.lay(x, at + late, .25 + .22 * v + (p - .5) * .2, .075, .7) for v, m in enumerate(tri) for x, p, late in many(bow, m - 12 * (v == 2), 5.6 * e, 2, .5, a=.09, soft=1.05)]
    for i, (k, tune, h) in enumerate(FORM):
        at = i * 8 * QB
        if k in 'AD': S.tune(tune, at, bow, .36, .2, .5, n=3, spread=.4, a=.025, accent=.8); S.tune(tune, at, shawm, .64, .08, .5)
        elif k == 'B': S.tune(tune, at, brass, .5, .2, .8, up=-12, n=3, spread=.5); S.tune(tune, at, bow, .4, .14, .5, n=2)
        else: S.tune(tune, at, bow, .45, .2, .7, n=4, spread=.6, a=.09)
    return S.end(2.1), LONG


def hunt3():
    """what grows out of his arm: the wood itself joins in. Voices, low drums, everything twice as fast underneath"""
    e = Mu.E = QE; S = Mu.Song(LONG); bm = [boom(37 + 2 * i, 1.6, .42) for i in range(2)]; tk = [skin(205 + 14 * i, .25, .035) for i in range(4)]
    for i, k, j, c, at in bars():
        tri = [midi(q) for q in CH[c][1].split()]; S.lay(bm[0], at, .5, .32, .4)
        if j % 2: S.lay(bm[1], at + 4.5 * e, .5, .22, .4)
        for q in range(12): S.lay(tk[rng.integers(4)], at + q * e / 2, .3 + .4 * (q % 2), (.19 if q % 6 == 0 else .08 + .04 * (q % 3 == 0)) * (1 + .5 * (j == 7) * q / 12), .3)
        for v, m in enumerate(tri): [S.lay(x, at + late, .2 + .3 * v + (p - .5) * .25, .10, .9) for x, p, late in many(sing, m - (12 if v == 2 else 0), 5.7 * e, 3, .6, late=.02, vowel=Mu.OH if k in 'AC' else Mu.AH)]
        if j % 4 == 0: S.lay(bell(3.2, f_(tri[0] + 12), 1.5), at, .7, .10, .8); S.lay(pluck(midi(CH[c][0]) + 12, 1.6, .9, 1.4), at, .4, .2, .5)
    for i, (k, tune, h) in enumerate(FORM):
        at = i * 8 * QB; S.tune(tune, at, sing, .5, .16, .9, up=0 if k == 'A' else -12, n=5, spread=.7, late=.018, vowel=Mu.AH)
        if k in 'BCD': S.tune(tune, at, brass, .4, .15, .7, up=-12, n=3, spread=.4)
        if k in 'AD': S.tune(tune, at, bow, .62, .12, .6, up=12 if k == 'A' else 0, n=3, spread=.4)
    return S.end(2.6, 5200, .6), LONG


def huntin():
    """before the sun is up: birds stop, a horn a long way off, his boots in wet grass, and then the horn close by"""
    L = 8.2; S = Mu.Song(L, False); t = np.arange(S.n) / SR; o = sum(a * np.sin(2 * np.pi * f_(m) * h * t + h) * shape(h, f_(m), Mu.CELLO, .1) / h for m, a in ((40, 1.), (47, .6)) for h in range(1, 13)); S.lay(norm(o * np.clip(t / 2.5, 0, 1) * np.clip((L - t) / .5, 0, 1)), 0, .5, .2, .5)
    for m, a, d in ((55, .5, .6), (62, 1.1, 1.4)): S.lay(lp(brass(m, d), 900), a, .85, .16, 3.)
    for a, g in ((2.9, .3), (3.75, .34), (4.6, .42), (5.3, .5), (5.9, .58), (6.4, .62), (6.8, .66), (7.1, .7), (7.36, .74), (7.6, .78), (7.8, .85)): S.lay(boom(47, 1.3, .28), a, .5, g, .5)
    at = 3.0
    for m, d in (('E4', .85), ('B4', .4), ('B4', .9), ('A4', .4), ('G4', 1.0)): [S.lay(x, at + l, p, .12, .8) for x, p, l in many(bow, midi(m) - 12, d, 3, .5, a=.1, peaks=Mu.CELLO)]; at += d
    for m, a, d in (('D4', 6.5, .2), ('G4', 6.7, .2), ('B4', 6.9, .2), ('D5', 7.1, 1.0)): [S.lay(x, a + l, p, .17, .7) for x, p, l in many(brass, midi(m), d, 2, .5)]
    return S.end(2.2)


def huntfall():
    """he puts it down. The horn's call once more, played by a fiddle, and nobody answers"""
    L = 12.; S = Mu.Song(L, False); t = np.arange(S.n) / SR; o = sum(a * np.sin(2 * np.pi * f_(m) * h * t + h) * shape(h, f_(m), Mu.CELLO, .1) / h for m, a in ((43, 1.), (50, .6), (55, .35)) for h in range(1, 12)); S.lay(norm(o * np.clip(t / 1.2, 0, 1) * np.clip((L - t) / 3, 0, 1)), 0, .5, .13, .5); at = .7
    for m, d in (('D4', .55), ('G4', .55), ('B4', .55), ('D5', 1.6), ('B4', .55), ('D5', 1.5), ('E5', .6), ('D5', .5), ('B4', .5), ('A4', .6), ('G4', 2.6)): S.lay(bow(midi(m), d * .98, a=.1, rel=.24, vib=.004), at, .45, .30, .6); at += d
    for m, a in (('G3', 7.4), ('B3', 7.52), ('D4', 7.64), ('G4', 7.76), ('B4', 7.9)): S.lay(pluck(midi(m), 2.8, .4), a, .35, .22, .8)
    for m, a, d in (('G3', 9.4, .5), ('D4', 9.9, 1.4)): S.lay(lp(brass(midi(m), d), 800), a, .85, .1, 3.)
    return S.end(2.8)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '-v']; out = args[0] if args else '../../assets/sound'; only = args[1].split(',') if len(args) > 1 else None; os.makedirs(out, exist_ok=True); tot = 0; n = 0
    write = lambda k, s, q: (sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=q), os.path.getsize(f'{out}/{k}.mp3'))[1]
    music = dict(canopy=canopy, den=den, green=green, chased=chased, mutton=mutton, hunt1=hunt1, hunt2=hunt2, hunt3=hunt3, huntin=huntin, huntfall=huntfall)
    if not only or any(o not in music for o in only):
        for k, s in sounds().items():
            if only and k not in only and k.rstrip('0123456789') not in only: continue
            s = np.tanh(s / max(1e-9, np.abs(s).max()) * 1.15) * .86; e = np.where(np.abs(s) > .0015)[0]; s = s[:e[-1] + 200]; s[-200:] *= np.linspace(1, 0, 200); b = write(k, s, .55); tot += b; n += 1
            if '-v' in sys.argv: print(k, round(len(s) / SR, 2), b // 1024, 'KB', 'peak at', round(float(np.abs(s).argmax()) / SR, 2), 'centre', int((np.fft.rfftfreq(len(s), 1 / SR) * np.abs(np.fft.rfft(s))).sum() / np.abs(np.fft.rfft(s)).sum()), 'Hz')
    info = {}
    for k, make in music.items():
        if only and k not in only: continue
        r = make(); s, L = r if isinstance(r, tuple) else (r, 0); s = np.tanh(s / np.abs(s).max() * 1.45) / np.tanh(1.45) * (.5 if k in ('canopy', 'den') else .8 if k in ('green', 'mutton') else .86)
        if L: info[k] = round(L, 5)
        if L and k not in ('canopy', 'den'): m = int(.06 * SR); s = np.concatenate([s, s[:m] * np.linspace(1, 0, m)[:, None]])
        b = write(k, s, .7 if k in ('canopy', 'den', 'green', 'mutton') else .64); tot += b; print(k, round(len(s) / SR, 2), 's', b // 1024, 'KB', 'rms', round(float(np.sqrt((s ** 2).mean())), 3))
    if info: p = f'{out}/loops.json'; q = json.load(open(p)) if os.path.exists(p) else {}; q.update(info); json.dump(q, open(p, 'w'))
    print(n, 'files', tot // 1024, 'KB')
