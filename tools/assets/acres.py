"""Sounds of the Upper Fields and the Undercroft: beetles, a millstone, a sack that bursts, a barn that burns down, and what it sounds like under a chapel. usage: python acres.py [outdir] [only,these]
Its own dice, like outdoors.py. The music for the Undercroft (`below`) is here as well, with the instruments from music.py."""
import json, os, sys
import numpy as np
import soundfile as sf
import sound as K
import music as Mu
from sound import SR, T, nz, bp, lp, hp, env, hump, norm, mix, whoosh, steel, plate, wood, thud, crack, straw, jingle, cloth, air, creak, breath, bell, drops, modes, tone, horn

rng = np.random.default_rng(412); K.rng = rng; Mu.rng = rng
sn = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def far(x, f, wet=.3, d=1.2): return air(lp(x, f), wet, d)
def deep(x, wet=.5, d=2.4): return air(x, wet, d)                          # a cellar answers for a long time
def shell(d=.25, f=900): r = np.array([1, 1.42, 1.93, 2.7, 3.6]); return norm(modes(d, f * r, .018 * r ** -.5, np.array([1, .8, .7, .5, .35]), .05) + .8 * bp(nz(d), 900, 5200) * env(d, .0005, .012))
def ticks(d, n, lo, hi, l=.006):
    o = np.zeros(int(d * SR))
    for at in np.sort(rng.uniform(0, d - .03, n)): i = int(at * SR); k = int(.02 * SR); u = np.arange(k) / SR; o[i:i + k] += (np.sin(2 * np.pi * rng.uniform(lo, hi) * u) + .6 * rng.normal(size=k)) * np.exp(-u / l) * rng.uniform(.3, 1)
    return norm(bp(o, 500, 9000))
def rasp(d, f0, f1, rate): u = T(d); p = (np.diff(np.floor(np.cumsum(np.linspace(rate, rate * 1.5, len(u))) / SR), prepend=0) > 0).astype(float); q = np.convolve(p, np.exp(-np.arange(int(.004 * SR)) / (.0012 * SR)))[:len(u)] * rng.normal(size=len(u)); return norm((bp(q, f0, f0 * 1.8) + .7 * bp(q, f1, f1 * 1.5)) * np.sin(np.pi * u / d) ** .6)
def growl(d, f0, f1, dirt=.5): u = T(d); w = np.interp(u, (0, d * .3, d), (f0, f1, f0 * .7)) * (1 + .04 * np.sin(2 * np.pi * 31 * u)); s = np.tanh(3.4 * sn(w)) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 47 * u))) + dirt * nz(d); return norm((bp(s, 170, 520) + .8 * bp(s, 700, 1500) + .45 * bp(s, 2300, 4200)) * np.interp(u, (0, .05, d * .6, d), (0, 1, .8, 0)))
def crackle(d, n, g=None):
    o = np.zeros(int(d * SR)); at = rng.random(n) if g is None else rng.choice(len(g), n, p=g / g.sum()) / len(g)
    for a in at: i = int(a * (d - .05) * SR); k = int(rng.uniform(.001, .011) * SR); o[i:i + k] += rng.normal(size=k) * np.exp(-np.arange(k) / (k * .3)) * rng.uniform(.1, 1) ** 2.2
    return norm(bp(o, 380, 7600))


def sounds():
    S = {}
    # ---- beetles
    for i in range(3): S[f'scuttle{i}'] = mix(.42, (ticks(.4, 26 + 5 * i, 1300, 3800), .8, 0), (straw(.3, 40, .02, .12, 1500, 6000), .2, 0))
    for i in range(2): S[f'chitter{i}'] = air(mix(.6, (rasp(.42, 1500 + 200 * i, 3600, 46), .9, 0), (ticks(.3, 9, 2000, 4400), .3, .1)), .16)
    for i in range(3): S[f'shell{i}'] = mix(.4, (shell(.3, 820 + 130 * i), 1, 0), (thud(.2, 170, 80, .03), .6, 0), (ticks(.2, 6, 1500, 4200), .25, .05))
    for i in range(2): S[f'crunch{i}'] = air(mix(.8, *[(shell(.2, f), g, t) for t, f, g in ((0, 640, 1), (.05, 900, .7), (.11, 520, .8), (.19, 1100, .4))], (thud(.4, 120, 50, .07), .8, 0), (ticks(.5, 22, 1500, 4600), .4, .1)), .2)
    S['queen'] = deep(mix(2.1, (growl(1.5, 150, 235, .6), 1, 0), (rasp(1.3, 1100, 2900, 34), .55, .06), (whoosh(1.4, .4, .3, 200, 900, 240, 1.2, .8), .35, 0)), .4, 1.8)
    S['rattle'] = deep(mix(1.2, (rasp(.9, 900, 2400, 26), .9, 0), *[(shell(.16, 560), .4, .1 * k) for k in range(8)]), .3, 1.4)
    S['burrow'] = deep(mix(2.8, (norm(lp(nz(2.6), 130) * (1 + .6 * lp(nz(2.6), 6) * 60) * np.interp(T(2.6), (0, .2, 2.1, 2.6), (0, 1, .9, 0))), 1.1, 0), (norm(bp(nz(2.5), 300, 1500) * np.interp(T(2.5), (0, .1, .5, 2.5), (0, 1, .35, 0))), .5, 0), *[(thud(.3, 120, 60, .05), rng.uniform(.2, .5), t) for t in np.arange(.2, 2.3, .17)], *[(crack(.05, 300, 3000, .01), rng.uniform(.1, .4), rng.uniform(.1, 2.3)) for _ in range(24)]), .3, 1.6)
    S['erupt'] = deep(mix(2.0, (thud(1.2, 150, 34, .26), 1.5, 0), (crack(.15, 300, 5200, .03), 1, 0), (norm(bp(nz(1.4), 180, 2600) * env(1.4, .01, .24)), .9, .01), *[(wood(.15, rng.uniform(120, 340)), rng.uniform(.2, .6), .15 + abs(rng.normal(0, .3))) for _ in range(16)], (growl(1., 170, 260), .5, .1)), .4, 2.)
    S['gallop'] = mix(1.3, *[(thud(.24, 135 + 10 * (k % 3), 52, .05), .9 - .03 * k, .072 * k + .01 * (k % 2)) for k in range(16)], (norm(bp(nz(1.2), 260, 1700) * np.interp(T(1.2), (0, .2, 1.2), (0, 1, .5))), .25, 0))
    # ---- flour, straw and people in a row
    S['flour'] = air(mix(1.3, (thud(.5, 120, 46, .1), 1, 0), (norm(bp(nz(1.1), 260, 3400) * env(1.1, .02, .22)), .9, 0), (cloth(.4, .07, .05), .8, 0), (norm(hp(nz(1.), 4200) * env(1., .08, .3)), .25, .03)), .16)
    for i in range(2): S[f'sack{i}'] = mix(.5, (thud(.4, 105 + 8 * i, 44, .08), 1, 0), (cloth(.3, .03, .03), .7, 0), (norm(bp(nz(.3), 300, 1800) * env(.3, .004, .05)), .4, 0))
    S['alarm'] = air(mix(1.7, *[(norm((sn(np.interp(T(l), (0, .06, l), (1750, 2350, 2280)) * (1 + .02 * np.sin(2 * np.pi * 27 * T(l)))) + .25 * bp(nz(l), 1800, 3600)) * np.interp(T(l), (0, .015, l - .05, l), (0, 1, .9, 0))), g, at) for at, l, g in ((0, .16, .7), (.24, .16, .7), (.5, .75, 1))]), .35, 1.3)
    for i in range(2): S[f'rank{i}'] = mix(.6, *[(thud(.3, 125, 52, .05), .8, t + rng.uniform(0, .02)) for t in (0, .012, .02, .035)], *[(wood(.2, 210 + 30 * k), .3, .01 + .012 * k) for k in range(3)], (jingle(.3, 10, 2600), .2, .02))
    S['sprung'] = mix(.9, (creak(.4, 300, 640, 60), .7, 0), (whoosh(.5, .3, .08, 260, 1900, 500, 1.7), .7, .1), (straw(.5, 260, .2, .1), .6, .1))
    # ---- the millstone
    S['grind'] = air(mix(2.3, (norm(lp(nz(2.2), 190) * (1 + .7 * np.sin(2 * np.pi * 5.6 * T(2.2))) * np.interp(T(2.2), (0, .1, 1.6, 2.2), (0, 1, .7, 0))), 1, 0), (norm(bp(nz(2.2), 420, 2100) * (1 + .8 * np.sin(2 * np.pi * 5.6 * T(2.2) + 1)) * np.interp(T(2.2), (0, .08, 1.5, 2.2), (0, 1, .6, 0))), .45, 0), *[(thud(.16, 120, 62, .025), .35, t) for t in np.arange(.06, 1.9, .178)]), .14)
    for i in range(2): S[f'knock{i}'] = air(mix(1., (thud(.7, 140, 40, .13), 1.2, 0), (crack(.09, 500, 6800, .014), 1, 0), (modes(.5, np.array([410, 640, 980, 1490]) * (1 + .08 * i), (.05, .04, .03, .02), (1, .8, .6, .4)), .5, 0), *[(crack(.03, 900, 5200, .005), rng.uniform(.2, .5), rng.uniform(.05, .5)) for _ in range(12)]), .24)
    S['topple'] = air(mix(1.6, (norm(bp(nz(.7), 240, 1700) * np.interp(T(.7), (0, .1, .7), (.3, 1, .3))), .5, 0), *[(thud(.4, 130, 46, .09), g, t) for t, g in ((.55, 1), (.78, .7), (.94, .5), (1.05, .35), (1.13, .25))]), .2)
    # ---- things in the fields that move
    S['unbar'] = air(mix(4.2, (creak(.5, 170, 240, 30), .6, 0), (whoosh(.5, .3, .1, 150, 700, 200, 1.2, .8), .4, .3), (wood(.5, 104), 1, .92), (thud(.5, 120, 50, .09), 1, .92), (wood(.3, 150), .5, 1.12), (creak(1.5, 150, 215, 26), .8, 1.5), (creak(1.3, 190, 260, 31), .6, 1.7), (thud(.5, 90, 42, .1), .8, 3.05), (wood(.3, 120), .5, 3.1)), .3, 1.1)
    S['sails'] = far(mix(4.4, *[(norm(bp(nz(1.), 160, 900) * hump(1., .5, .2)), .6, t) for t in (0, 1.1, 2.2, 3.3)], *[(creak(.6, 210, 290, 22), .3, t) for t in (.4, 2.6)], *[(wood(.2, 92), .4, t) for t in (.85, 1.95, 3.05)]), 1900, .3, 1.)
    S['tollpole'] = air(mix(2.6, *[(wood(.1, 330), .4, .11 * k) for k in range(9)], *[(steel(.12, 1500, .6, .02), .2, .11 * k) for k in range(9)], (creak(1.5, 160, 250, 32), .8, .1), (thud(.5, 110, 48, .09), .9, 1.75), (wood(.5, 118), .8, 1.75), (jingle(.5, 16, 2400), .3, 1.78)), .24)
    S['ratchet'] = deep(mix(3.6, *[(steel(.16, 900 + 14 * k, .6, .03), .4, .2 * k) for k in range(14)], *[(wood(.14, 240), .5, .2 * k) for k in range(14)], (norm(bp(nz(3.), 200, 1300) * (1 + .7 * np.sin(2 * np.pi * 5 * T(3.))) * np.interp(T(3.), (0, .2, 2.7, 3.), (0, 1, 1, 0))), .3, 0), (steel(.9, 420, .8, .22), .7, 2.95), (thud(.6, 120, 44, .12), 1, 2.95)), .4, 2.)
    S['axle'] = air(mix(2.4, (creak(.9, 250, 330, 20), .6, 0), (creak(.8, 300, 240, 22), .5, 1.2), (norm(lp(nz(2.3), 260) * (1 + .4 * np.sin(2 * np.pi * 1.7 * T(2.3))) * np.sin(np.pi * T(2.3) / 2.3) ** .5), .7, 0), *[(wood(.2, rng.uniform(90, 150)), rng.uniform(.2, .5), rng.uniform(0, 2.)) for _ in range(9)]), .16)
    S['load'] = air(mix(1.7, (straw(1.2, 700, .3, .2), .8, 0), (thud(.5, 110, 46, .1), .9, .05), (wood(.3, 130), .5, .06), (cloth(.5, .2, .1), .5, .1), (jingle(.4, 20, 2900), .5, .5)), .16)
    # the barn: it catches, it burns, at eleven seconds the roof comes down
    D = 17.; u = T(D); up = np.interp(u, (0, .8, 3, 8, 11, 12, 17), (0, .3, .7, 1, 1, .5, 0)); roar = norm(lp(nz(D), 320) * (1 + .5 * lp(nz(D), 4) * 80)) * up + .5 * norm(bp(nz(D), 380, 1500) * (1 + .6 * lp(nz(D), 7) * 60)) * up ** 1.5
    S['barnfire'] = air(mix(D, (norm(roar), .85, 0), (whoosh(1.2, .4, .2, 160, 900, 200, 1.1, 1.), .9, .1), (crackle(D - .2, 900, np.maximum(up, 0)), .8, 0), *[(crack(.12, 260, 4200, .02), rng.uniform(.4, .9), t) for t in (3.2, 4.9, 6.4, 7.7, 8.8, 9.6, 10.2, 10.6, 10.8)], *[(wood(.4, rng.uniform(70, 120)), .8, t) for t in (6.4, 8.8, 10.2, 10.8)], (creak(1.4, 90, 170, 26), .9, 9.7), (thud(1.6, 110, 28, .4), 1.9, 11.), (crack(.4, 160, 3600, .09), 1.2, 11.), *[(wood(.5, rng.uniform(60, 180)), rng.uniform(.4, 1), 11. + abs(rng.normal(0, .5))) for _ in range(22)], (thud(1.2, 100, 30, .3), 1.2, 11.55)), .2, 1.2)
    S['catch'] = air(mix(1.6, (whoosh(1.2, .3, .16, 180, 1300, 260, 1.1, .9), 1, 0), (crackle(1.5, 160), .5, .1), (straw(.8, 240, .1, .3, 900, 5200), .3, .1)), .16)
    # ---- under the chapel
    for i in range(3): S[f'drip{i}'] = deep(mix(.5, (norm(sn(np.interp(T(.07), (0, .07), (700 + 160 * i, 1500 + 210 * i))) * env(.07, .002, .014)), .8, 0), (norm(sn(np.interp(T(.05), (0, .05), (1300, 2300))) * env(.05, .001, .008)), .3, .09)), .9, 2.6)
    for i in range(2): S[f'settle{i}'] = deep(mix(1.6, *[(crack(.04, 300, 2600, .008), rng.uniform(.2, .8), t) for t in np.sort(rng.uniform(0, .9, 8))], (thud(.5, 90, 46, .1), .5, .1), (norm(bp(nz(1.), 500, 3000) * env(1., .1, .24)), .2, .2)), .7, 2.4)
    S['ledger'] = deep(mix(1.6, (thud(.4, 130, 60, .06), .8, 0), (cloth(.4, .1, .06), .5, 0), *[(norm(bp(nz(.3), 1300, 7200) * hump(.3, .1, .05)), .7, t) for t in (.35, .6, .82)]), .4, 1.6)
    S['found'] = air(mix(1.9, (cloth(.4, .1, .07), .5, 0), *[(tone(1.3, 440 * 2 ** (q / 12), .4), .24, .2 + .1 * k) for k, q in enumerate((3, 7, 10))]), .3, 1.)
    # ---- the cart on its way, before anything has happened
    S['asleep'] = air(mix(6.2, *[(thud(.2, 145, 78, .03), .7, t) for t in np.arange(.1, 5.8, .36)], *[(creak(.5, 280, 380, 24), .3, t) for t in (.3, 1.9, 3.4, 4.9)], (norm(lp(nz(6.), 240) * (1 + .4 * np.sin(2 * np.pi * 1.4 * T(6.)))), .5, 0), *[(jingle(.2, 6, 3000), .14, t) for t in np.arange(.2, 5.7, .72)]), .14)
    return S


def vault():
    """the cellar itself: air that moves a little, water a long way off"""
    L, tail = 22., 3.; n = int((L + tail) * SR); t = np.arange(n) / SR; q = np.sqrt(np.clip(t / tail, 0, 1) * np.clip((L + tail - t) / tail, 0, 1))[:, None]; B = np.zeros((n, 2))
    for c in (0, 1): B[:, c] = .5 * norm(lp(rng.normal(size=n), 120) * (.7 + .3 * np.sin(2 * np.pi * t / 11 + c))) + .10 * norm(bp(rng.normal(size=n), 260, 700) * (.5 + .5 * np.sin(2 * np.pi * t / 7.33 + 1 + c)))
    for f, g in ((92, .05), (138.6, .028), (184, .02)): B += (np.sin(2 * np.pi * f * t) * g * (.6 + .4 * np.sin(2 * np.pi * t / 5.5 + f)))[:, None]
    return B * q, L


def below():
    """what plays in the Undercroft: a bass viol with a lot of time, a little bell, and three voices who don't get any further than one chord. D minor, slow"""
    B = 2.6; L = 24 * B; S = Mu.Song(L); f_, midi = Mu.f_, Mu.midi; t = np.arange(S.n) / SR; o = np.zeros(S.n)
    for m, a in ((26, 1.), (38, .5), (33, .4)):
        f = round(f_(m) * L) / L
        for h in range(1, 12): o += a * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6)) * Mu.shape(h, f, Mu.CELLO, .1) / h ** 1.2 * (1 + .3 * np.sin(2 * np.pi * t * round(L / (7 + h)) / L + h))
    S.lay(norm(o), 0, .5, .17, .5)
    line = 'D3 3 F3 1 E3 2 A2 2  Bb2 3 D3 1 C3 4  D3 2 F3 1 G3 1 A3 3 F3 1  E3 2 C#3 2 D3 4'; at = 0.
    for r in range(3):
        for s, l in zip(line.split()[::2], line.split()[1::2]):
            d = float(l) * B / 4
            if r != 1 or rng.random() < .7: S.lay(Mu.bow(midi(s) - (0 if r != 2 else 12), d * .98, a=.22, rel=.5, vib=.003, soft=1.15, peaks=Mu.CELLO, rosin=.07, accent=.15), at, .42, .36, .9)
            at += d
    for k, (b, chord) in enumerate(((2, 'D3 A3 F4'), (6, 'A#2 F3 D4'), (10, 'A2 E3 C#4'), (14, 'D3 A3 F4'), (18, 'G2 D3 A#3'), (21, 'A2 E3 A3'))):
        for v, m in enumerate(chord.split()): [S.lay(x, b * B + late, .2 + .3 * v + (p - .5) * .2, .105, 1.1) for x, p, late in Mu.many(Mu.sing, midi(m), 2.4 * B, 3, .5, late=.05, vowel=Mu.OH, a=.9)]
    for b, m in ((0, 'D5'), (3.5, 'A4'), (8, 'F5'), (12, 'E5'), (12.75, 'D5'), (16, 'A5'), (19.5, 'F5'), (22.5, 'C#5')): S.lay(bell(4.4, f_(midi(m)), 1.5), b * B, .7, .085, 1.4)
    for b, m in ((1, 'A3'), (1.5, 'D4'), (5, 'F4'), (5.25, 'E4'), (9, 'C4'), (9.5, 'A3'), (13, 'D4'), (13.25, 'F4'), (13.5, 'A4'), (17, 'A#3'), (20, 'C#4'), (20.5, 'E4')): S.lay(Mu.pluck(midi(m), 2.8, .35, .9), b * B, .3, .17, 1.1)
    for b in (0, 8, 16): S.lay(Mu.boom(38, 2.2, .6), b * B, .5, .32, .9)
    return S.end(3.4, 3000, .8), L


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../assets/sound'; only = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != '-v' else None; os.makedirs(out, exist_ok=True); tot = 0; n = 0
    for k, s in sounds().items():
        if only and k not in only and k.rstrip('0123456789') not in only: continue
        s = np.tanh(s / max(1e-9, np.abs(s).max()) * 1.15) * .86; e = np.where(np.abs(s) > .0015)[0]; s = s[:e[-1] + 200]; s[-200:] *= np.linspace(1, 0, 200); sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.55); tot += os.path.getsize(f'{out}/{k}.mp3'); n += 1
        if '-v' in sys.argv: print(k, round(len(s) / SR, 2), os.path.getsize(f'{out}/{k}.mp3') // 1024, 'KB', 'peak at', round(float(np.abs(s).argmax()) / SR, 2))
    info = json.load(open(f'{out}/loops.json')) if os.path.exists(f'{out}/loops.json') else {}
    for k, make in dict(vault=vault, below=below).items():
        if only and k not in only: continue
        s, L = make(); s = np.tanh(s / np.abs(s).max() * 1.3) / np.tanh(1.3) * (.8 if k == 'below' else .5); info[k] = round(L, 5)
        if k == 'below': m = int(.06 * SR); s = np.concatenate([s, s[:m] * np.linspace(1, 0, m)[:, None]])
        sf.write(f'{out}/{k}.mp3', s, SR, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.7); print(k, round(len(s) / SR, 2), 's', os.path.getsize(f'{out}/{k}.mp3') // 1024, 'KB', 'rms', round(float(np.sqrt((s ** 2).mean())), 3)); tot += os.path.getsize(f'{out}/{k}.mp3')
    json.dump(info, open(f'{out}/loops.json', 'w')); print(n, 'files', tot // 1024, 'KB')
