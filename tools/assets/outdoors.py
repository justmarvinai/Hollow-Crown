"""Sounds of places and of work: hens, pigeons, a cart, the church bell; then everything for the trades. usage: python outdoors.py [outdir] [only,these]
Its own file and its own dice, so that nothing in sound.py changes when something is added here."""
import os, sys
import numpy as np
import soundfile as sf
import sound as K
from sound import SR, T, nz, bp, lp, hp, env, hump, norm, mix, whoosh, steel, plate, wood, thud, crack, straw, jingle, cloth, air, creak, breath, bell, voice, drops, modes, tone, horn

rng = np.random.default_rng(77); K.rng = rng
sq = lambda f: np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
sn = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def far(x, f, wet=.3, d=1.2): return air(lp(x, f), wet, d)                       # over there, behind houses


def cluck(l, f0, rise, buzz=.25): u = T(l); f = f0 + rise * np.sin(np.pi * u / l) ** 1.2; return norm((bp(sq(f) + buzz * nz(l), 620, 2100) + .6 * bp(sq(f), 1100, 1500)) * np.sin(np.pi * u / l) ** 1.3)
def hen(kind, r):
    if kind == 0: return mix(1.1, *[(cluck(.085, 520 * r, 190), g, at) for at, g in ((0, .5), (.21, .7), (.44, .55), (.60, .8))])
    if kind == 1: return mix(1.3, *[(cluck(.08, 500 * r, 170), .5, at) for at in (0, .19, .36)], (cluck(.42, 560 * r, 420, .4), 1, .52))   # an egg, and everybody has to know
    if kind == 2: return mix(1.6, *[(cluck(.26, 430 * r, 60 + 30 * i, .5) * .8, .35 + .08 * i, .02 + .38 * i) for i in range(4)])                # the long drawn complaint
    return mix(.6, (cluck(.07, 560 * r, 220), .6, 0), (cluck(.09, 540 * r, 210), .8, .13))
def coo(r): return mix(2.2, *[(norm(sn(f0 * r * (1 + .07 * np.sin(np.pi * T(l) / l)) * np.ones(len(T(l)))) * (1 + .55 * np.sin(2 * np.pi * 24 * T(l))) * np.sin(np.pi * T(l) / l) ** .8 + .10 * bp(nz(l), 300, 900) * np.sin(np.pi * T(l) / l)), g, at) for at, l, f0, g in ((0, .2, 330, .5), (.24, .52, 392, 1), (.82, .3, 350, .7), (1.2, .5, 385, .85))])
def chirps(n, base, seed):
    o = np.zeros(int(1.4 * SR)); at = 0.
    for _ in range(n):
        l = rng.uniform(.035, .075); u = T(l); f = base * rng.uniform(.85, 1.2) * (1 + rng.choice([-.28, .22, .1]) * u / l); s = sn(f) * np.sin(np.pi * u / l) ** .8 * rng.uniform(.5, 1); i = int(at * SR); o[i:i + len(s)] += s[:len(o) - i]; at += l + rng.uniform(.04, .16)
        if at > 1.2: break
    return norm(o)
def bark(f0, l=.17): u = T(l); f = f0 * (1 + .7 * np.exp(-u / .03) - .35 * u / l); src = np.tanh(4 * sn(f)) + .9 * nz(l); return norm((bp(src, 420, 900) + .8 * bp(src, 1100, 1900) + .3 * bp(src, 2400, 3400)) * np.minimum(u / .008, 1) * np.exp(-np.maximum(u - .05, 0) / .045))
def snort(): d = .75; u = T(d); return norm(bp(nz(d), 220, 1900) * (.45 + .55 * np.abs(np.sin(2 * np.pi * (26 - 12 * u / d) * u))) * np.interp(u, (0, .05, .3, d), (0, 1, .6, 0)))
def neigh():
    d = 1.5; u = T(d); f = np.interp(u, (0, .12, .5, 1.1, d), (620, 1050, 900, 560, 380)) * (1 + .07 * np.sin(2 * np.pi * 13 * u)); s = np.tanh(2.5 * sn(f)) + .35 * nz(d); return norm((bp(s, 700, 2600) + .5 * bp(s, 2600, 4200)) * np.interp(u, (0, .06, .7, d), (0, 1, .8, 0)) * (.7 + .3 * np.sin(2 * np.pi * 13 * u)))
def caw(r): d = .36; u = T(d); f = 560 * r * (1 - .18 * u / d); s = np.tanh(3 * sn(f)) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 74 * u))) + .5 * nz(d); return norm((bp(s, 900, 1700) + .6 * bp(s, 1900, 3000)) * np.interp(u, (0, .03, .22, d), (0, 1, .8, 0)))
def croak(r, n=9): d = .55; u = T(d); p = (np.diff(np.floor(u * 26 * r), prepend=0) > 0).astype(float); p[int(.40 * SR):] = 0; from scipy.signal import fftconvolve; k = T(.05); return norm(fftconvolve(p, (np.sin(2 * np.pi * 620 * r * k) + .5 * np.sin(2 * np.pi * 1450 * r * k)) * np.exp(-k / .011))[:len(u)])
def baa(f0, d=1.0): t = T(d); w = f0 * (1 + .05 * np.sin(2 * np.pi * 8.5 * t)) * np.interp(t, (0, .12, d), (.9, 1.04, .9)); src = sum(np.sin(h * 2 * np.pi * np.cumsum(w) / SR + h) / h ** .8 for h in range(1, 18)) + .3 * nz(d); return norm((bp(src, 560, 900) + .8 * bp(src, 1500, 2200) + .3 * bp(src, 2600, 3300)) * (.65 + .35 * np.sin(2 * np.pi * 8.5 * t + .6)) * np.interp(t, (0, .06, d * .7, d), (0, 1, .8, 0)))
def splash(d=.8, big=1.): return norm(bp(nz(d), 500, 5200) * env(d, .008, .11 * big) + .9 * lp(nz(d), 420) * env(d, .004, .07 * big) + .5 * drops(d, int(70 * big), 500, 2600))
def leaves(d, n, spread, c=.05): return straw(d, n, c, spread, 1600, 7600)


def sounds():
    S = {}
    # ---- the square, by day and by night
    for i in range(5): S[f'hen{i}'] = air(hen((0, 1, 3, 2, 0)[i], (1, .94, 1.08, 1, 1.12)[i]), .14)
    for i in range(3): S[f'pigeon{i}'] = air(coo((1, .93, 1.06)[i]), .3, .9)
    for i in range(4): S[f'sparrow{i}'] = air(chirps((5, 8, 3, 10)[i], (3900, 4300, 3500, 4600)[i], i), .2)
    for i in range(2): S[f'dog{i}'] = far(mix(1.5, *[(bark(f), g, at) for at, f, g in (((0, 250, 1), (.34, 235, .9)), ((0, 262, .8), (.26, 250, 1), (.86, 240, .9)))[i]]), 2600, .42, 1.3)
    S['horse0'] = air(snort(), .2); S['horse1'] = air(mix(1.1, (thud(.2, 150, 80, .03), .9, 0), (wood(.12, 240), .5, 0), (thud(.2, 140, 76, .03), .7, .34), (wood(.12, 220), .4, .34), (straw(.5, 120, .1, .14), .22, .3)), .16); S['horse2'] = far(neigh(), 3800, .4, 1.3)
    def cart(d=5.6): u = T(d); p = [(wood(.14, rng.uniform(95, 170)), rng.uniform(.2, .7), t + rng.uniform(-.02, .02)) for t in np.arange(.05, d - .3, .135)]; return mix(d, *p, (lp(nz(d), 240) * 2.2 * (1 + .4 * np.sin(2 * np.pi * 2.2 * u)), .30, 0), *[(creak(.4, 330, 470, 46), .13, t) for t in np.arange(.3, d - .6, .92)], *[(thud(.12, 170, 90, .02), .4, t + q) for t in np.arange(.1, d - .6, .62) for q in (0, .19)]) * np.interp(u, (0, 1.6, 3.4, d), (0, 1, .9, 0))
    S['cart'] = far(cart(), 2100, .3, 1.)
    S['winch'] = air(mix(2.9, *[(creak(.22, 250 + 14 * i, 330 + 12 * i, 38), .42, .28 * i) for i in range(6)], (wood(.3, 140), .8, 1.74), (splash(.8, .8), .4, 1.9), (drops(1., 34, 700, 2300), .3, 1.85)), .24)
    for i in range(3): S[f'laundry{i}'] = mix(.7, (norm(bp(nz(.6), 140, 1500) * (hump(.6, .1, .05) + .7 * hump(.6, .27 + .04 * i, .045) + .4 * hump(.6, .42, .05))), .8, 0), (thud(.2, 120, 70, .03), .3, .09))
    S['swinging'] = air(mix(1.5, (creak(.55, 520, 700, 30), .5, 0), (creak(.6, 680, 500, 28), .4, .7)), .2)
    for i in range(2): S[f'chop{i}'] = far(mix(.7, (wood(.3, 150 + 20 * i), 1, 0), (crack(.06, 600, 5200, .008), .7, 0), (thud(.3, 140, 60, .05), .7, .003), (wood(.2, 420), .25, .12), (wood(.2, 520), .2, .2)), 3200, .34)
    S['church'] = air(mix(6.5, (lp(bell(6.4, 233, 3.4), 2400), 1, 0), (lp(bell(5., 349, 2.), 2000), .25, .01)), .5, 1.8)
    for i in range(2): S[f'owl{i}'] = far(mix(2.6, *[(norm(sn(np.full(int(l * SR), f * (1, .94)[i]) * np.interp(np.linspace(0, 1, int(l * SR)), (0, .2, 1), (.94, 1, .96))) * np.sin(np.pi * T(l)[:int(l * SR)] / l) ** .7 + .06 * bp(nz(l), 300, 800)[:int(l * SR)]), g, at) for at, l, f, g in ((0, .42, 372, .9), (.78, .16, 360, .5), (1.0, .72, 378, 1))]), 1500, .5, 1.6)
    # ---- the country
    for i in range(3): S[f'crow{i}'] = far(mix(1.6, *[(caw((1, .9, 1.08)[i]), g, .46 * k) for k, g in enumerate(((1, .9), (.8, 1, .7), (1,))[i])]), 4200, .32)
    for i in range(2): S[f'frog{i}'] = air(mix(1.5, (croak(1 + .16 * i), .9, 0), (croak(.94 + .16 * i), .7, .72)), .12)
    S['cuckoo'] = far(mix(3.4, *[(norm(sn(np.full(int(.24 * SR), f)) * np.sin(np.pi * T(.24)[:int(.24 * SR)] / .24) ** .6), .8, at) for k in range(3) for at, f in ((1.05 * k, 659), (1.05 * k + .34, 523))]), 1500, .5, 1.6)
    S['pecker'] = far(mix(1.2, *[(wood(.07, 620), .5 + .5 * np.sin(np.pi * k / 17), .042 * k) for k in range(17)]), 3000, .4, 1.2)
    for i in range(3): S[f'sheep{i}'] = air(baa((235, 270, 205)[i], (.9, .75, 1.1)[i]), .2)
    S['hare'] = mix(.9, *[(thud(.09, 130, 80, .016), .6, t) for t in (0, .1, .28, .37, .53, .61)], (straw(.8, 170, .2, .22), .3, 0))
    # ---- things you find
    S['rustle'] = mix(1.1, (straw(1., 620, .3, .3), .9, 0), (cloth(.5, .2, .12), .3, .1)); S['shake'] = air(mix(1.3, (leaves(1.2, 700, .35, .2), .9, 0), (wood(.3, 170), .4, .02), (creak(.4, 210, 300, 40), .2, .1)), .12)
    for i in range(3): S[f'apple{i}'] = mix(.3, (thud(.16, 190 - 14 * i, 100, .02), .8, 0), (straw(.2, 40, .02, .04), .3, .01))
    S['munch'] = mix(.55, *[(norm(bp(nz(.1), 800, 4600) * env(.1, .004, .018)), g, at) for at, g in ((0, 1), (.17, .5), (.3, .4))])
    S['paper'] = mix(.6, (norm(bp(nz(.5), 1400, 7600) * (hump(.5, .1, .05) + .8 * hump(.5, .29, .06)) * (1 + .7 * lp(nz(.5), 90) * 7)), .8, 0))
    S['candle'] = air(mix(1.7, (norm(hp(nz(.5), 2600) * env(.5, .05, .12)), .4, 0), (tone(1.5, 587.3, .5), .34, .12), (tone(1.4, 880, .5), .26, .26)), .35, 1.1)
    S['dig'] = mix(.62, (norm(bp(nz(.4), 260, 2600) * hump(.4, .12, .07)), .8, 0), (steel(.2, 900, .7, .03), .12, .05), (thud(.3, 130, 60, .05), .6, .32), (straw(.3, 60, .02, .06, 900, 3600), .4, .33))
    S['doll'] = air(mix(1.6, (straw(.3, 60, .02, .06), .5, 0), *[(tone(1.2, 440 * 2 ** (q / 12), .32), .3, .06 + .1 * k) for k, q in enumerate((3, 7, 12))]), .3, .9)
    S['secret'] = air(mix(2.6, *[(tone(1.8, 440 * 2 ** (q / 12), .5), .28, .11 * k) for k, q in enumerate((-2, 3, 7, 10, 15))], (horn(1.2, 233, .03), .16, .5), (horn(1.2, 349, .03), .13, .52)), .38, 1.2)
    S['harvestbell'] = air(mix(3.6, (bell(3.4, 392, 1.6), 1, 0), (wood(.2, 260), .3, 0), (bell(3., 392, 1.4), .8, .62), (bell(2.4, 392, 1.2), .6, 1.2)), .42, 1.4)
    for i in range(2): S[f'purse{i}'] = mix(.5, (jingle(.4, 20, 2900 + 300 * i), .9, 0), (cloth(.2, .04, .03), .3, 0))
    # ---- the trades. Stone
    for i in range(3): S[f'pick{i}'] = air(mix(.6, (steel(.5, 1720 + 160 * i, .72, .07), .5, 0), (crack(.08, 900, 8000, .01), 1, 0), (thud(.25, 210, 90, .035), .8, 0), (norm(bp(nz(.4), 1200, 5200) * env(.4, .01, .07)), .25, .02)), .18)
    S['rubble'] = air(mix(1.4, (thud(.6, 170, 50, .1), 1, 0), (crack(.12, 500, 7000, .02), .9, 0), *[(norm(bp(nz(.09), 700, 4200) * env(.09, .001, .014)), rng.uniform(.2, .6), .04 + abs(rng.normal(0, .22))) for _ in range(20)]), .2)
    S['stone'] = air(mix(2.2, *[(tone(1.6, 1046.5 * 2 ** (q / 12), .42), .26, .02 + .07 * k) for k, q in enumerate((0, 4, 7, 12, 16))], (jingle(.3, 12, 5200), .2, 0)), .36, 1.2)
    # wood
    for i in range(3): S[f'hew{i}'] = air(mix(.7, (wood(.4, 138 + 14 * i), 1, 0), (crack(.07, 500, 5200, .012), .9, 0), (thud(.3, 150, 62, .05), .8, .002), (norm(bp(nz(.3), 900, 4200) * env(.3, .01, .05)), .3, .03)), .22)
    S['timber'] = air(mix(3.4, (creak(1.5, 120, 260, 34), .7, 0), *[(crack(.09, 400, 4600, .012), rng.uniform(.4, .9), t) for t in (.42, .7, .95, 1.1, 1.22, 1.3)], (leaves(1.6, 900, .5, .5), .6, .8), (whoosh(1.1, .75, .22, 120, 700, 140, 1.1, 1.), .6, .75), (thud(1.1, 110, 32, .24), 1.5, 1.82), (wood(.6, 92), .9, 1.82), (leaves(1.3, 900, .24, .02), .8, 1.84)), .3, 1.)
    # herbs
    for i in range(3): S[f'snip{i}'] = mix(.42, (whoosh(.26, .1, .035, 900, 4600 + 300 * i, 1500, 1.9, .05), .6, 0), (steel(.3, 2300 + 120 * i, .8, .05), .14, .1), (leaves(.3, 90, .05, .1), .7, .08))
    # the pond
    S['fling'] = mix(1.0, (whoosh(.5, .22, .06, 420, 3000, 700, 2., .05), .8, 0), (norm(bp(nz(.7), 1800, 5200) * (.4 + .6 * (np.sin(2 * np.pi * 62 * T(.7)) > 0)) * np.interp(T(.7), (0, .1, .7), (0, 1, 0))), .25, .2))
    S['plop'] = air(mix(.6, (norm(sn(np.interp(T(.16), (0, .16), (260, 820))) * env(.16, .004, .04)), .8, 0), (splash(.4, .4), .3, .01)), .16); S['nibble'] = air(mix(.35, (norm(sn(np.interp(T(.09), (0, .09), (420, 900))) * env(.09, .003, .022)), .7, 0), (drops(.3, 8, 900, 2400), .3, .02)), .14)
    S['bite'] = air(mix(.8, (norm(sn(np.interp(T(.2), (0, .2), (190, 620))) * env(.2, .004, .05)), 1, 0), (splash(.7, .9), .8, .02), (tone(.5, 1318.5, .1), .22, 0)), .16)
    for i in range(2): S[f'reel{i}'] = mix(.3, *[(steel(.05, 2600 + 200 * i, .5, .008), .5, .045 * k) for k in range(6)], *[(wood(.04, 700), .4, .045 * k) for k in range(6)])
    for i in range(3): S[f'splash{i}'] = air(splash(.9, .9 + .4 * i), .16)
    S['landed'] = air(mix(1.7, (splash(.9, 1.5), .9, 0), *[(norm(bp(nz(.09), 300, 2400) * env(.09, .002, .018)), .6, .55 + t) for t in (0, .11, .25, .33)], *[(tone(1., 440 * 2 ** (q / 12), .3), .26, .3 + .09 * k) for k, q in enumerate((3, 7, 10, 15))]), .22, .9)
    S['snap'] = air(mix(.7, (crack(.05, 1400, 8000, .005), 1, 0), (norm(sn(np.interp(T(.4), (0, .4), (900, 260))) * env(.4, .002, .08)), .4, 0), (splash(.5, .6), .3, .1)), .16)
    # the pan
    S['sizzle'] = mix(2.6, (norm(hp(nz(2.5), 3000) * np.interp(T(2.5), (0, .06, .5, 2., 2.5), (0, 1, .6, .4, 0)) * (.7 + .3 * lp(nz(2.5), 40) * 9)), .6, 0), *[(crack(.02, 2000, 8000, .002), rng.uniform(.2, .8), rng.uniform(.1, 2.2)) for _ in range(46)], (steel(.3, 640, .6, .05), .2, .02))
    S['served'] = air(mix(1.6, (steel(.3, 1500, .7, .06), .22, 0), (wood(.2, 360), .5, 0), *[(tone(1.2, 440 * 2 ** (q / 12), .34), .3, .1 + .09 * k) for k, q in enumerate((0, 4, 7, 12))]), .3, .9)
    # a trade gets better, a tool is yours, a piece is done
    S['craft'] = air(mix(2.6, (steel(.9, 990, .9, .2), .3, 0), *[(horn(.9 if k < 2 else 1.7, f, .04), .3, .13 * k) for k, f in enumerate((349.2, 440, 523.3))], (bell(2.2, 698.5, .9), .3, .26)), .34, 1.1)
    S['set'] = air(mix(2.8, (steel(.3, 2400, .7, .05), .4, 0), (steel(.3, 2500, .7, .05), .4, .16), *[(tone(2., 523.3 * 2 ** (q / 12), .6), .28, .36 + .08 * k) for k, q in enumerate((0, 7, 12, 16, 19, 24))]), .4, 1.3)
    S['give'] = air(mix(2.4, *[(steel(.5, 860 * r, .95, .14), .6, t) for t, r in ((0, 1), (.3, 1.05), (.6, 1.1))], (norm(hp(nz(1.), 2400) * env(1., .05, .3)), .35, .9), (tone(1.4, 659, .5), .3, .95), (tone(1.4, 988, .5), .24, 1.05)), .28)
    return S


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/sound'; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; os.makedirs(out, exist_ok=True); tot = 0; n = 0
    for k, s in sounds().items():
        if only and k not in only and k.rstrip('0123456789') not in only: continue
        s = np.tanh(s / max(1e-9, np.abs(s).max()) * 1.15) * .86; e = np.where(np.abs(s) > .0015)[0]; s = s[:e[-1] + 200]; s[-200:] *= np.linspace(1, 0, 200); sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.5); tot += os.path.getsize(f'{out}/{k}.mp3'); n += 1
        if '-v' in sys.argv: print(k, round(len(s) / SR, 2))
    print(n, 'files', tot // 1024, 'KB')
