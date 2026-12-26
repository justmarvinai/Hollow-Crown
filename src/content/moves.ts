/** The four heroes, what they are made of, and everybody they meet. Weapon moves are in arms.ts, abilities in abilities.ts */
import type { Cls } from './look';
import { ABILITY_MOVES } from './abilities';
import { ARM_MOVES } from './arms';
import { mv, type HeroMove } from './strike';
export type { Force, Hit, HeroMove, ShotDef } from './strike';
export type HeroStats = { hp: number; speed: number; accel: number; brake: number; turn: number; r: number; dash: { dist: number; time: number; safe: number; charges: number; refill: number }; flask: { charges: number; heal: number; perKill: number } };

const FLASK = { charges: 3, heal: 0.42, perKill: 0.1 };
export const HEROES: Record<Cls, HeroStats> = {
  warden: { hp: 310, speed: 5.3, accel: 46, brake: 40, turn: 15, r: 0.42, dash: { dist: 4.78, time: 0.22, safe: 0.2, charges: 2, refill: 1.8 }, flask: FLASK },
  cantor: { hp: 250, speed: 5.2, accel: 44, brake: 38, turn: 14, r: 0.4, dash: { dist: 4.18, time: 0.27, safe: 0.23, charges: 2, refill: 1.85 }, flask: FLASK },
  harrier: { hp: 225, speed: 5.6, accel: 54, brake: 48, turn: 18, r: 0.4, dash: { dist: 4.9, time: 0.22, safe: 0.2, charges: 2, refill: 1.8 }, flask: FLASK },
  reaver: { hp: 220, speed: 5.7, accel: 56, brake: 50, turn: 18, r: 0.4, dash: { dist: 5.2, time: 0.23, safe: 0.2, charges: 3, refill: 1.6 }, flask: FLASK },
};

/** what hands do when they aren't fighting. Nothing but a dash or a step gets you out of it (sim/wild.ts) */
const BUSY: Record<string, HeroMove> = { mine: mv(0.98, 9, 0.16, 0, [0, 0, 0], 0), fell: mv(1.02, 9, 0.16, 0, [0, 0, 0], 0), snip: mv(0.95, 9, 0.16, 0, [0, 0, 0], 0), search: mv(1.25, 9, 0.2, 0, [0, 0, 0], 0), shake: mv(0.8, 9, 0.5, 0, [0, 0, 0], 0), stoop: mv(0.85, 9, 0.5, 0, [0, 0, 0], 0), touch: mv(0.95, 9, 0.55, 0, [0, 0, 0], 0), tug: mv(1.35, 9, 0.9, 0, [0, 0, 0], 0), sip: mv(1.35, 9, 1, 0, [0, 0, 0], 0), toss: mv(0.9, 9, 0.5, 0, [0, 0, 0], 0), pet: mv(1.9, 9, 0.7, 0, [0, 0, 0], 0), dig: mv(2.1, 9, 0.2, 0, [0, 0, 0], 0), hoist: mv(1.75, 9, 1.0, 0, [0, 0, 0], 0), winch: mv(2.5, 9, 0.6, 0, [0, 0, 0], 0), cast: mv(1.4, 9, 0, 0, [0, 0, 0], 0), angle: mv(999, 999, 0, 0, [0, 0, 0], 0), haul: mv(999, 999, 0, 0, [0, 0, 0], 0), show: mv(1.9, 9, 0, 0, [0, 0, 0], 0), eat: mv(1.25, 1.05, 0, 0, [0, 0, 0], 0, [], { stroll: 0.55 }), /* on the bench, until a key is pressed */ perch: mv(999, 999, 0, 0, [0, 0, 0], 0), arise: mv(0.72, 0.42, 0.4, 0, [0, 0, 0], 0), /* the first half minute, see app/road.ts */ doze: mv(999, 999, 0, 0, [0, 0, 0], 0), flat: mv(999, 999, 0, 0, [0, 0, 0], 0), wake: mv(2.3, 1.9, 1.5, 0, [0, 0, 0], 0) };
/** always takes the same time, however quick somebody is with a sword: or the throw would be over before the float has landed */
export const HANDS = new Set(Object.keys(BUSY));
/** everything a hero can be busy with */
export const MOVES: Record<string, HeroMove> = { ...ARM_MOVES, ...ABILITY_MOVES, drink: mv(0.9, 0.7, 0, 0.9, [0, 0, 0], 0), rest: mv(1.5, 1.3, 1.3, 0, [0, 0, 0], 0), /** getting somebody up */ help: mv(1.35, 1.1, 1.15, 0, [0, 0, 0], 0), stagger: mv(0.52, 0.4, 0.38, 0, [0, 0, 0], 0), ...BUSY };

// ---------------------------------------------------------------- what each class makes of any weapon
/** Warden */
export const GUARD = { max: 100, blocked: 14, perfect: 28, taken: 8, dealt: 2.5, banner: 7 };
/** a blow turned aside within `perfect` seconds costs nothing and loads the weapon at once */
export const BRACE = { perfect: 0.18, charge: 0.4 };
/** Cantor */
export const NOTE = { max: 4, speed: 17, range: 7, dmg: 13, life: 10 };
export const CHORD = { r: 2.1, more: 1.25, dmg: 25, wide: 1.45, gap: 0.075, heal: 0.09, bare: 14 };
/** a wand's heavy: every note tears off as a page */
export const PAGE = { dmg: 23, speed: 15, burst: 1.3, more: 3, extra: 12 };
/** Reaver */
export const MOMENTUM = { max: 100, hit: 7, heavy: 13, hold: 1.6, fall: 42, dmg: 0.5, speed: 0.24, cut: 88, cutDmg: 30 };
/** Harrier. hit = what a shot from close by gives, twice that from `far` metres on. A whole load let go within `beat` seconds is a clean shot: through everybody, always critical, `sharp` stronger. Later than that it costs Aim */
export const AIM = { max: 100, hit: 5, near: 2, far: 8, hurt: 25, hold: 6, fall: 12, dmg: 0.3, crit: 0.2, beat: 0.24, cost: 35, give: 12, sharp: 1.3 };
/** what follows a held heavy that was wound up completely is worth this much */
/** When a blow lands, the rules hold whoever strikes for a moment. In the picture they only slow down to this share of their speed: a full stop, several times in a row, looked like a game that stutters */
export const BITE = 0.2;
export const WIND = { dmg: 1.9, knock: 1.25, range: 0.4, stop: 0.03 };
/** the shortsword's riposte and the knives' step behind somebody */
export const SLIP = { reach: 4.6, bare: 2.6, t0: 0.03, t1: 0.17, safe: 0.24 };

// ---------------------------------------------------------------- the hollowed
export type FoeKind = 'harvester' | 'levy' | 'birdscarer' | 'binder' | 'sackman' | 'scarecrow' | 'beetle' | 'thresher' | 'beadle' | 'miller' | 'queen' | 'reeve' | 'hound' | 'boar' | 'stag' | 'beater' | 'poacher' | 'berner' | 'gaffer' | 'twelve' | 'thrale' | 'huntmaster';
export type FoeAttack = { dur: number; at: number; lock: number; range: number; arc?: number; width?: number; dmg: number; heavy: boolean; knock: number; slide: number; from: number; /** lets go of a stone */ shot?: number; /** ties a fallen friend back together */ bind?: boolean; /** keeps whirling from the first blow until t1, following you */ spin?: { t1: number; every: number; speed: number }; /** calls for help */ call?: number; /** runs straight ahead from `at` on, this fast and for this long */ charge?: { speed: number; t1: number }; /** goes under the ground at `at` and comes up where you stand */ dig?: { t1: number; speed: number; up: number }; /** brings a row of levies with spears down */ row?: number; /** lets go of the millstone, this fast */ roll?: number; /** through the air from `t0` until the blow, this far at most. The blow counts from where it comes down */ leap?: { t0: number; far: number }; /** meant for whoever stands behind */ back?: boolean; /** what flies, if it isn't a stone. A pitch arrow sets fire to people, a net holds them */ flies?: 'shaft' | 'pitch' | 'net'; /** this many of them side by side, and how far apart in degrees */ fan?: [number, number]; /** puts down so many snares */ snare?: number; /** crownwort bursts out of the ground where you stand */ bloom?: number; /** noise that makes animals quicker */ clap?: number; /** gone at `at`, back somewhere else at this time */ hide?: number };
export type FoeDef = { role: 'press' | 'reach' | 'harass' | 'swell' | 'hold' | 'ambush' | 'swarm' | 'pack' | 'ram' | 'herd' | 'elite'; hp: number; poise: number; speed: number; run: number; r: number; stand: [number, number]; rest: [number, number]; attacks: Record<string, FoeAttack>; notice: number; elite?: boolean; /** backs off when you come this close */ shy?: number; mass: number; /** how close you have to be before they notice */ see?: number; /** not a person: six legs, and an own way of drawing it */ bug?: boolean; /** four legs: which skeleton, how it moves, how large (anim/beast.ts) */ beast?: 'hound' | 'boar' | 'stag' };
export const FOES: Record<FoeKind, FoeDef> = {
  harvester: { role: 'press', hp: 96, poise: 36, speed: 1.7, run: 3.7, r: 0.4, stand: [2.9, 4.4], rest: [0.2, 0.65], notice: 0.65, mass: 1, attacks: {
    reap: { dur: 1.25, at: 0.66, lock: 0.5, range: 2.55, arc: 150, dmg: 49, heavy: false, knock: 3, slide: 0.7, from: 2.7 }, chop: { dur: 1.5, at: 0.86, lock: 0.66, range: 2.9, width: 0.95, dmg: 60, heavy: true, knock: 5, slide: 0.8, from: 3.0 } } },
  levy: { role: 'reach', hp: 140, poise: 54, speed: 1.6, run: 3.9, r: 0.42, stand: [3.3, 4.8], rest: [0.25, 0.75], notice: 0.6, mass: 1.1, attacks: {
    thrust: { dur: 1.1, at: 0.6, lock: 0.47, range: 3.35, width: 0.7, dmg: 51, heavy: false, knock: 4, slide: 1.0, from: 3.6 }, chop: { dur: 1.4, at: 0.8, lock: 0.62, range: 3.1, width: 1.0, dmg: 64, heavy: true, knock: 5.5, slide: 0.8, from: 3.2 } } },
  birdscarer: { role: 'harass', hp: 72, poise: 18, speed: 2.4, run: 4.5, r: 0.38, stand: [7.5, 10], rest: [0.7, 1.7], notice: 0.5, shy: 4.8, mass: 0.85, attacks: {
    sling: { dur: 1.45, at: 0.95, lock: 0.7, range: 14, width: 0.55, dmg: 37, heavy: false, knock: 3, slide: 0, from: 13, shot: 17 } } },
  binder: { role: 'swell', hp: 150, poise: 30, speed: 1.5, run: 2.7, r: 0.42, stand: [7, 9.5], rest: [1.4, 2.6], notice: 0.9, shy: 4.2, mass: 1, attacks: {
    needle: { dur: 1.2, at: 0.62, lock: 0.48, range: 2.7, width: 0.8, dmg: 39, heavy: false, knock: 3, slide: 0.6, from: 2.7 }, bind: { dur: 2.5, at: 2.0, lock: 0, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, bind: true } } },
  sackman: { role: 'hold', hp: 180, poise: 70, speed: 1.5, run: 3.1, r: 0.5, stand: [2.3, 3.4], rest: [0.35, 0.95], notice: 0.7, mass: 1.7, attacks: {
    shove: { dur: 1.25, at: 0.62, lock: 0.46, range: 2.5, width: 1.5, dmg: 46, heavy: true, knock: 9, slide: 1.3, from: 3.0 }, swing: { dur: 1.75, at: 0.95, lock: 0.72, range: 2.8, arc: 140, dmg: 60, heavy: true, knock: 7, slide: 0.6, from: 2.9 } } },
  scarecrow: { role: 'ambush', hp: 130, poise: 46, speed: 2.0, run: 4.6, r: 0.4, stand: [2.4, 3.6], rest: [0.2, 0.6], notice: 0.36, mass: 0.8, see: 3.3, attacks: {
    swoop: { dur: 1.2, at: 0.6, lock: 0.46, range: 2.9, arc: 170, dmg: 52, heavy: false, knock: 4, slide: 2.4, from: 4.4 }, rake: { dur: 1.35, at: 0.74, lock: 0.58, range: 3.1, width: 1.2, dmg: 62, heavy: true, knock: 5, slide: 1.2, from: 3.6 } } },
  beetle: { role: 'swarm', hp: 30, poise: 14, speed: 2.4, run: 4.7, r: 0.36, stand: [1.8, 3.2], rest: [0.5, 1.5], notice: 0.3, mass: 0.45, see: 6, bug: true, attacks: {
    nip: { dur: 0.85, at: 0.44, lock: 0.34, range: 1.45, width: 0.85, dmg: 24, heavy: false, knock: 1.5, slide: 1.0, from: 1.9 } } },
  thresher: { role: 'elite', hp: 2300, poise: 330, speed: 1.9, run: 3.5, r: 0.72, stand: [3.0, 4.2], rest: [0.3, 0.75], notice: 1.1, elite: true, mass: 3.5, attacks: {
    sweep: { dur: 1.7, at: 0.88, lock: 0.66, range: 4.0, arc: 190, dmg: 53, heavy: false, knock: 5, slide: 0.6, from: 3.9 }, slam: { dur: 1.9, at: 1.05, lock: 0.8, range: 4.6, width: 1.9, dmg: 76, heavy: true, knock: 6, slide: 0.9, from: 4.6 },
    whirl: { dur: 4.1, at: 1.05, lock: 9, range: 3.4, arc: 360, dmg: 39, heavy: true, knock: 6.5, slide: 0, from: 7.5, spin: { t1: 3.9, every: 0.46, speed: 4.1 } }, call: { dur: 1.9, at: 0.9, lock: 0.9, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, call: 3 } } },
  beadle: { role: 'elite', hp: 2050, poise: 300, speed: 1.9, run: 3.7, r: 0.6, stand: [3.4, 4.8], rest: [0.35, 0.8], notice: 1.0, elite: true, mass: 3, attacks: {
    poke: { dur: 1.25, at: 0.66, lock: 0.5, range: 4.7, width: 0.85, dmg: 48, heavy: false, knock: 4, slide: 1.0, from: 4.9 }, round: { dur: 1.75, at: 0.92, lock: 0.7, range: 3.9, arc: 220, dmg: 52, heavy: false, knock: 5, slide: 0.5, from: 3.8 }, bring: { dur: 1.95, at: 1.08, lock: 0.84, range: 5.0, width: 1.3, dmg: 74, heavy: true, knock: 6, slide: 0.7, from: 4.8 },
    whistle: { dur: 1.7, at: 0.75, lock: 0.75, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, call: 2 }, line: { dur: 2.3, at: 0.8, lock: 0.8, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, row: 6 } } },
  miller: { role: 'elite', hp: 2500, poise: 360, speed: 1.7, run: 3.3, r: 0.78, stand: [2.8, 4.0], rest: [0.3, 0.75], notice: 1.1, elite: true, mass: 4, attacks: {
    swipe: { dur: 1.75, at: 0.92, lock: 0.68, range: 3.7, arc: 180, dmg: 54, heavy: false, knock: 6, slide: 0.6, from: 3.6 }, heave: { dur: 2.05, at: 1.15, lock: 0.9, range: 3.3, arc: 360, dmg: 70, heavy: true, knock: 7, slide: 0.8, from: 3.0 }, roll: { dur: 1.9, at: 1.05, lock: 0.86, range: 13, width: 1.7, dmg: 66, heavy: true, knock: 8, slide: 0, from: 12, roll: 8.6 },
    fist: { dur: 1.05, at: 0.52, lock: 0.38, range: 2.5, arc: 110, dmg: 36, heavy: false, knock: 5, slide: 0.9, from: 2.7 } } },
  queen: { role: 'elite', hp: 2500, poise: 400, speed: 2.0, run: 3.9, r: 1.15, stand: [3.2, 4.6], rest: [0.3, 0.8], notice: 1.2, elite: true, mass: 7, see: 9, bug: true, attacks: {
    bite: { dur: 1.35, at: 0.72, lock: 0.54, range: 3.6, arc: 110, dmg: 56, heavy: false, knock: 5, slide: 1.1, from: 3.9 }, stamp: { dur: 1.8, at: 1.0, lock: 1.0, range: 3.7, arc: 360, dmg: 50, heavy: true, knock: 7, slide: 0, from: 3.2 }, charge: { dur: 3.2, at: 1.05, lock: 0.86, range: 15, width: 2.3, dmg: 78, heavy: true, knock: 9, slide: 0, from: 14, charge: { speed: 13.5, t1: 2.3 } },
    dig: { dur: 5.2, at: 0.9, lock: 9, range: 2.7, arc: 360, dmg: 62, heavy: true, knock: 8, slide: 0, from: 99, dig: { t1: 3.3, speed: 5.4, up: 4.1 } }, brood: { dur: 1.9, at: 0.95, lock: 0.95, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, call: 5 } } },
  // Hartwood
  hound: { role: 'pack', hp: 66, poise: 24, speed: 3.3, run: 6.6, r: 0.46, stand: [4.4, 6.3], rest: [0.9, 2.2], notice: 0.65, mass: 0.7, see: 8, beast: 'hound', attacks: {
    leap: { dur: 1.35, at: 0.8, lock: 0.5, range: 1.35, arc: 360, dmg: 44, heavy: false, knock: 5, slide: 0, from: 5.4, leap: { t0: 0.54, far: 4.6 } }, snap: { dur: 0.86, at: 0.43, lock: 0.32, range: 1.75, width: 0.9, dmg: 32, heavy: false, knock: 2, slide: 0.9, from: 2.2 } } },
  boar: { role: 'ram', hp: 230, poise: 95, speed: 1.9, run: 4.9, r: 0.74, stand: [5.4, 8.2], rest: [0.8, 1.7], notice: 0.75, mass: 2.6, see: 7.5, beast: 'boar', attacks: {
    charge: { dur: 2.8, at: 0.95, lock: 0.8, range: 13, width: 1.7, dmg: 56, heavy: true, knock: 9, slide: 0, from: 12, charge: { speed: 11.8, t1: 2.1 } }, hook: { dur: 1.2, at: 0.56, lock: 0.42, range: 2.3, arc: 130, dmg: 40, heavy: false, knock: 6, slide: 0.6, from: 2.5 } } },
  stag: { role: 'reach', hp: 320, poise: 110, speed: 1.8, run: 5.6, r: 0.68, stand: [3.6, 5.2], rest: [0.5, 1.2], notice: 0.95, mass: 2.4, see: 8.5, beast: 'stag', attacks: {
    sweep: { dur: 1.4, at: 0.68, lock: 0.5, range: 3.3, arc: 170, dmg: 52, heavy: false, knock: 6, slide: 0.7, from: 3.4 }, leap: { dur: 1.7, at: 1.12, lock: 0.6, range: 2.2, arc: 360, dmg: 58, heavy: true, knock: 6, slide: 0, from: 7.5, leap: { t0: 0.66, far: 6.8 } }, kick: { dur: 1.2, at: 0.52, lock: 0.3, range: 2.6, width: 1.5, dmg: 60, heavy: true, knock: 9, slide: 0, from: 99, back: true } } },
  beater: { role: 'herd', hp: 128, poise: 34, speed: 2.0, run: 4.3, r: 0.4, stand: [7.4, 9.6], rest: [2.2, 3.6], notice: 0.8, shy: 3.4, mass: 1, attacks: {
    clap: { dur: 1.9, at: 0.7, lock: 0, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, clap: 6 }, stick: { dur: 1.15, at: 0.6, lock: 0.46, range: 2.6, arc: 130, dmg: 46, heavy: false, knock: 4, slide: 0.7, from: 2.7 }, drive: { dur: 2.1, at: 1.0, lock: 0, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, call: 1 } } },
  poacher: { role: 'harass', hp: 118, poise: 26, speed: 2.5, run: 4.8, r: 0.38, stand: [8.5, 11.5], rest: [0.8, 1.9], notice: 0.5, shy: 4.4, mass: 0.9, see: 9.5, attacks: {
    loose: { dur: 1.55, at: 1.05, lock: 0.84, range: 16, width: 0.5, dmg: 47, heavy: false, knock: 4, slide: 0, from: 14, shot: 26, flies: 'shaft' }, pitch: { dur: 1.85, at: 1.3, lock: 1.05, range: 15, width: 0.6, dmg: 34, heavy: false, knock: 3, slide: 0, from: 13.5, shot: 21, flies: 'pitch' }, lay: { dur: 0.8, at: 0.45, lock: 0.2, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, snare: 1 } } },
  berner: { role: 'elite', hp: 2500, poise: 330, speed: 2.0, run: 3.9, r: 0.6, stand: [4.6, 6.2], rest: [0.35, 0.8], notice: 1.0, elite: true, mass: 3, see: 8.5, attacks: {
    lash: { dur: 1.45, at: 0.78, lock: 0.6, range: 6.4, width: 0.8, dmg: 48, heavy: false, knock: 3, slide: 0, from: 6.2 }, round: { dur: 1.8, at: 0.98, lock: 0.74, range: 4.6, arc: 230, dmg: 48, heavy: false, knock: 5, slide: 0.4, from: 4.4 }, net: { dur: 1.7, at: 1.0, lock: 0.8, range: 10, width: 1.3, dmg: 14, heavy: false, knock: 1, slide: 0, from: 10, shot: 12.5, flies: 'net' },
    loose: { dur: 1.9, at: 0.95, lock: 0.95, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, call: 2 } } },
  gaffer: { role: 'elite', hp: 3300, poise: 420, speed: 1.9, run: 5.0, r: 1.5, stand: [5.3, 7.1], rest: [0.35, 0.8], notice: 1.0, elite: true, mass: 8, see: 10, beast: 'boar', attacks: {
    charge: { dur: 2.8, at: 0.95, lock: 0.8, range: 15, width: 2.8, dmg: 68, heavy: true, knock: 10, slide: 0, from: 14, charge: { speed: 12.8, t1: 2.15 } }, hook: { dur: 1.2, at: 0.56, lock: 0.42, range: 4.3, arc: 140, dmg: 50, heavy: false, knock: 7, slide: 0.8, from: 4.3 }, toss: { dur: 1.6, at: 0.84, lock: 0.64, range: 4.7, width: 2.6, dmg: 64, heavy: true, knock: 9, slide: 1.0, from: 4.6 }, stamp: { dur: 1.7, at: 1.0, lock: 1.0, range: 4.6, arc: 360, dmg: 52, heavy: true, knock: 8, slide: 0, from: 3.9 } } },
  twelve: { role: 'elite', hp: 3000, poise: 380, speed: 1.9, run: 5.8, r: 1.0, stand: [4.3, 6.1], rest: [0.3, 0.75], notice: 1.2, elite: true, mass: 5, see: 10, beast: 'stag', attacks: {
    sweep: { dur: 1.4, at: 0.68, lock: 0.5, range: 4.9, arc: 180, dmg: 48, heavy: false, knock: 7, slide: 0.9, from: 4.5 }, leap: { dur: 1.7, at: 1.12, lock: 0.6, range: 3.0, arc: 360, dmg: 56, heavy: true, knock: 7, slide: 0, from: 9.5, leap: { t0: 0.66, far: 8.6 } }, kick: { dur: 1.2, at: 0.52, lock: 0.3, range: 3.4, width: 1.9, dmg: 58, heavy: true, knock: 10, slide: 0, from: 99, back: true }, bellow: { dur: 2.1, at: 0.8, lock: 0.8, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, bloom: 7 } } },
  thrale: { role: 'elite', hp: 1950, poise: 300, speed: 2.6, run: 5.0, r: 0.46, stand: [7.5, 10], rest: [0.3, 0.7], notice: 0.8, elite: true, mass: 2, see: 10, attacks: {
    three: { dur: 1.7, at: 1.08, lock: 0.86, range: 15, width: 0.55, dmg: 40, heavy: false, knock: 3, slide: 0, from: 14, shot: 25, flies: 'shaft', fan: [3, 15] }, pitch: { dur: 1.85, at: 1.3, lock: 1.05, range: 15, width: 0.6, dmg: 40, heavy: false, knock: 3, slide: 0, from: 13.5, shot: 21, flies: 'pitch' }, stab: { dur: 1.0, at: 0.48, lock: 0.36, range: 2.5, width: 0.8, dmg: 52, heavy: false, knock: 3, slide: 1.2, from: 3.0 },
    lay: { dur: 1.1, at: 0.6, lock: 0.3, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, snare: 3 }, hide: { dur: 2.9, at: 0.5, lock: 0.3, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, hide: 2.3 } } },
  huntmaster: { role: 'elite', hp: 4000, poise: 999, speed: 1.8, run: 4.2, r: 0.6, stand: [3, 5], rest: [1, 2], notice: 1, elite: true, mass: 6, attacks: {} },
  /** only ever fought in turns: what counts here is how wide he is. Everything else is in content/duel.ts */
  reeve: { role: 'elite', hp: 4000, poise: 999, speed: 1.4, run: 3.4, r: 0.85, stand: [3, 5], rest: [1, 2], notice: 1, elite: true, mass: 9, attacks: {} },
};
/** firm: how long somebody big stands like a tree after they have been off balance, whoever hits them. Without it four people keep an elite dizzy from beginning to end. share = how much less each companion's help counts for that */
export const DIZZY = { whirl: 2.9, broken: 1.8, dmg: 1.45, firm: 4.5, share: 0.3 };
/** the sack in front of a sackman: what gets through it, how much it takes until it bursts, how much each kind of blow tears, and the cloud of flour that is left */
export const SACK = { through: 0.25, holds: 100, light: 9, medium: 17, heavy: 48, half: 1.15, cloud: 3.0, time: 3.4, blind: 1.5, open: 0.35 };
/** hit somebody who is still hanging on their pole */
export const POLE = { first: 2, spots: 7, real: 4 };
/** beetles on their backs: how long, and how much more they take */
export const ONBACK = { secs: 2.6, more: 0.6 };
/** the Beadle: what is left of a blow while two of his levies stand, and how close they must be */
export const BEADLE = { shield: 0.4, need: 2, near: 15, calls: [0.72, 0.4] };
/** levies with their spears down: how far apart, how long they show it, how fast and how far they run, what is left of them afterwards */
export const LINE = { gap: 1.75, wait: 1.15, speed: 8.2, len: 17, dmg: 56, range: 1.5, hp: 0.32, back: 8 };
/** the millstone on its own: how wide, how often it comes back, what it does to its owner, how much faster it gets when you hit it */
export const STONE = { r: 0.72, bounces: 6, drag: 0.42, stop: 2.4, down: 4, dmg: 90, push: 10.5, own: 0.75 };
/** the Old Queen: how long she is stuck in a pillar or against a wall, and when she calls the others */
export const QUEEN = { pillar: 4.4, wall: 1.7, calls: [0.68, 0.36], grow: 1.15 };
/** somebody with a name: how much stronger, how much larger, and what their habits do */
export const NAMED = { hp: 6.4, poise: 4.6, dmg: 1.12, size: 1.2, mass: 2.4, quick: 1.32, bees: 11, loud: 0.5, call: 2 };
export type Habit = 'quick' | 'stubborn' | 'bees' | 'loud';
export const HABITS: Habit[] = ['quick', 'stubborn', 'bees', 'loud'];
/** what a binder can still use, and for how long */
export const REMAINS = { life: 16, reach: 11, hp: 0.6 };
/** a snare: how close, how long it holds you, them and the heavy ones, and how long it stays open. Dashing cuts you loose */
export const SNARE = { r: 0.5, hero: 1.1, foe: 3, big: 0.9, elite: 2.2, dmg: 9, life: 40, wait: 0.7 };
/** six logs on a slope: how fast, how far, how long each of them is, one after the other, and what they do */
export const LOGS = { n: 6, speed: 9.5, far: 17, half: 1.55, r: 0.36, gap: 0.17, dmg: 120, hero: 40, near: 1.5 };
/** crownwort that bursts out of the ground: how long you have, how far it reaches */
export const BLOOM = { wait: 0.95, r: 1.7, dmg: 26, more: 0.55, /** seconds before a second one can hurt the same person */ again: 0.8 };
/** what fire and light do to somebody: seconds, share of a blow every second, and how much weaker you strike while everything is white */
export const BURN = { secs: 3, dps: 8, line: 0.25 }, GLARE = { secs: 4, weak: 0.2 };
/** hounds: how far round you they run, how fast the ring turns, how much braver behind your back, and how long they run off after a bite */
export const PACK = { turn: 0.55, back: 1.6, front: 0.45, off: 0.75 };
/** a clapper: how much quicker animals are, how often somebody drives one more out of the bushes */
export const SPUR = { k: 1.25, r: 18, drives: 2 };
/** what a tree does to something that runs into it: a thick one, anything else */
export const CRASH: Partial<Record<FoeKind, [number, number]>> = { boar: [2.8, 2.0], gaffer: [4.2, 1.3], queen: [QUEEN.pillar, QUEEN.wall] };
/** how often each of the large ones does something special, by how much is left of them */
export const BERNER = { calls: [0.99, 0.72, 0.44], runs: 3 }, TWELVE = { calls: [0.8, 0.55, 0.3] }, THRALE = { snares: 7 };
export const BARREL = { r: 0.42, kick: 10.5, most: 15, drag: 2.6, hits: 3, dmg: 14, perSpeed: 2.6, burst: 1.9, burstDmg: 18 };
export const BEES = { time: 9, r: 2.3, speed: 3.1, reach: 10, every: 0.45, dmg: 10, hero: 7 };
