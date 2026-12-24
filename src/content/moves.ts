/** What heroes do and how hard it hits. Times in seconds, matching the poses in bodies/. Angles in degrees, + is to the left. */
import type { Cls } from './look';
export type Force = 'light' | 'medium' | 'heavy';
export type Hit = { t0: number; t1: number; from: number; to: number; range: number; dmg: number; poise: number; force: Force; knock: number; lift: number; stop: number; /** also strikes this far around the point of impact */ ring?: number };
export type HeroMove = { dur: number; next: number; walk: number; lock: number; slide: [number, number, number]; assist: number; hits: Hit[]; /** when a note, bolt or shout leaves the hero */ cast?: number };
export type HeroStats = { hp: number; speed: number; accel: number; brake: number; turn: number; r: number; dash: { dist: number; time: number; safe: number; charges: number; refill: number }; flask: { charges: number; heal: number; perKill: number }; chain: string[]; /** what carries on after a dash */ dashChain: number };

const FLASK = { charges: 3, heal: 0.42, perKill: 0.1 };
export const HEROES: Record<Cls, HeroStats> = {
  warden: { hp: 310, speed: 5.3, accel: 46, brake: 40, turn: 15, r: 0.42, dash: { dist: 4.78, time: 0.22, safe: 0.2, charges: 2, refill: 1.2 }, flask: FLASK, chain: ['chain1', 'chain2', 'chain3', 'chain4'], dashChain: 2 },
  cantor: { hp: 250, speed: 5.2, accel: 44, brake: 38, turn: 14, r: 0.4, dash: { dist: 4.18, time: 0.27, safe: 0.23, charges: 2, refill: 1.25 }, flask: FLASK, chain: ['sing1', 'sing2', 'sing3', 'sing4'], dashChain: 1 },
  reaver: { hp: 252, speed: 5.7, accel: 56, brake: 50, turn: 18, r: 0.4, dash: { dist: 5.2, time: 0.23, safe: 0.2, charges: 3, refill: 1.05 }, flask: FLASK, chain: ['axe1', 'axe2', 'axe3', 'axe4', 'axe5'], dashChain: 2 },
};
const hit = (t0: number, t1: number, from: number, to: number, range: number, dmg: number, poise: number, force: Force, knock: number, lift: number, stop: number, ring?: number): Hit => ({ t0, t1, from, to, range, dmg, poise, force, knock, lift, stop, ring });
const mv = (dur: number, next: number, walk: number, lock: number, slide: [number, number, number], assist: number, hits: Hit[] = [], cast?: number): HeroMove => ({ dur, next, walk, lock, slide, assist, hits, cast });

export const MOVES: Record<string, HeroMove> = {
  // ---- Warden: sword and shield
  chain1: mv(0.5, 0.205, 0.3, 0.07, [0.03, 0.14, 0.5], 1.15, [hit(0.095, 0.142, -78, 84, 2.55, 22, 13, 'light', 2.4, 0, 0.035)]),
  chain2: mv(0.5, 0.195, 0.3, 0.06, [0.03, 0.13, 0.45], 1.15, [hit(0.086, 0.132, 84, -84, 2.55, 22, 13, 'light', 2.4, 0, 0.035)]),
  chain3: mv(0.56, 0.25, 0.36, 0.1, [0.06, 0.16, 0.7], 1.3, [hit(0.132, 0.14, -42, 42, 2.1, 20, 40, 'medium', 6.5, 0, 0.055)]),
  chain4: mv(0.86, 0.45, 0.55, 0.19, [0.12, 0.25, 0.85], 1.2, [hit(0.243, 0.25, -36, 36, 2.85, 46, 70, 'heavy', 5, 2.6, 0.09, 1.15)]),
  heavy: mv(0.78, 0.55, 0.62, 0.27, [0.24, 0.34, 1.1], 1.4, [hit(0.29, 0.336, -98, 100, 3.0, 50, 80, 'heavy', 7.5, 2.9, 0.09)]),
  rushEnd: mv(0.5, 0.22, 0.32, 0, [0, 0.1, 0.5], 0, [hit(0.045, 0.05, -65, 65, 2.3, 24, 90, 'heavy', 9, 2.4, 0.07)]),
  banner: mv(0.72, 0.46, 0.5, 0.2, [0, 0, 0], 0, [hit(0.3, 0.305, -180, 180, 3.4, 14, 60, 'medium', 6, 0, 0.05)]),
  judgement: mv(1.32, 0.95, 1.05, 0.42, [0.24, 0.55, 2.6], 1.5, [hit(0.558, 0.565, -180, 180, 4.7, 60, 200, 'heavy', 9.5, 5.2, 0.13)]),
  // ---- Cantor: a staff in both hands. Every swing sends a note flying
  sing1: mv(0.58, 0.245, 0.34, 0.1, [0.04, 0.17, 0.4], 0.9, [hit(0.125, 0.18, -82, 86, 2.75, 15, 10, 'light', 2.2, 0, 0.03)], 0.155),
  sing2: mv(0.58, 0.235, 0.34, 0.09, [0.04, 0.16, 0.35], 0.9, [hit(0.115, 0.17, 86, -86, 2.75, 15, 10, 'light', 2.2, 0, 0.03)], 0.145),
  sing3: mv(0.62, 0.27, 0.38, 0.11, [0.05, 0.19, 0.4], 0.9, [hit(0.14, 0.2, -70, 70, 2.85, 17, 14, 'light', 2.6, 0, 0.035)], 0.17),
  sing4: mv(0.9, 0.47, 0.58, 0.16, [0.08, 0.27, 0.35], 0.9, [hit(0.2, 0.3, -180, 180, 2.95, 28, 44, 'medium', 5.5, 0, 0.055)], 0.3),
  chord: mv(0.74, 0.44, 0.5, 0.2, [0, 0, 0], 0, [], 0.29),
  bright: mv(0.56, 0.32, 0.38, 0.16, [0, 0, 0], 0, [], 0.2),
  refrain: mv(0.6, 0.36, 0.42, 0.1, [0, 0, 0], 0, [], 0.22),
  choir: mv(1.05, 0.72, 0.8, 0.3, [0, 0, 0], 0, [hit(0.5, 0.505, -180, 180, 3.8, 20, 80, 'medium', 7, 0, 0.06)], 0.5),
  // ---- Reaver: an axe in each hand
  axe1: mv(0.38, 0.15, 0.22, 0.05, [0.015, 0.1, 0.55], 1.4, [hit(0.068, 0.106, -78, 80, 2.3, 12, 7, 'light', 1.7, 0, 0.022)]),
  axe2: mv(0.38, 0.145, 0.22, 0.05, [0.015, 0.1, 0.5], 1.4, [hit(0.064, 0.1, 80, -78, 2.3, 12, 7, 'light', 1.7, 0, 0.022)]),
  axe3: mv(0.4, 0.165, 0.24, 0.06, [0.02, 0.11, 0.5], 1.4, [hit(0.075, 0.115, -64, 64, 2.35, 13, 8, 'light', 1.9, 0, 0.025)]),
  axe4: mv(0.46, 0.2, 0.28, 0.07, [0.03, 0.12, 0.45], 1.4, [hit(0.095, 0.105, -88, 88, 2.35, 19, 24, 'medium', 2.6, 0, 0.045)]),
  axe5: mv(0.74, 0.38, 0.46, 0.13, [0.05, 0.21, 1.9], 1.6, [hit(0.208, 0.215, -48, 48, 2.6, 36, 60, 'heavy', 4.5, 2.6, 0.08, 1.2)]),
  chop: mv(0.74, 0.46, 0.52, 0.2, [0.16, 0.34, 1.0], 1.5, [hit(0.235, 0.25, -60, 50, 2.55, 26, 44, 'medium', 3, 0, 0.05), hit(0.345, 0.36, -50, 60, 2.65, 34, 70, 'heavy', 6, 2.6, 0.08)]),
  spinEnd: mv(0.56, 0.3, 0.38, 0.05, [0.02, 0.12, 0.8], 0.6, [hit(0.085, 0.12, -110, 110, 2.6, 30, 60, 'heavy', 6.5, 2.4, 0.07)]),
  pull: mv(0.74, 0.44, 0.5, 0.1, [0, 0, 0], 0, [hit(0.32, 0.36, -180, 180, 2.7, 22, 60, 'medium', 0.5, 0, 0.05)]),
  blood: mv(0.52, 0.32, 0.36, 0.2, [0, 0, 0], 0, [], 0.24),
  headsman: mv(1.04, 0.72, 0.82, 0.12, [0, 0, 0], 0, [hit(0.452, 0.46, -180, 180, 1.9, 80, 120, 'heavy', 5, 3.2, 0.12)]),
  // ---- everyone
  drink: mv(0.9, 0.7, 0, 0.9, [0, 0, 0], 0), rest: mv(1.5, 1.3, 1.3, 0, [0, 0, 0], 0), stagger: mv(0.52, 0.4, 0.38, 0, [0, 0, 0], 0),
};

// ---------------------------------------------------------------- Warden
export const GUARD = { max: 100, blocked: 14, perfect: 28, taken: 8, dealt: 2.5, banner: 7 };
export const BRACE = { arc: 80, perfect: 0.18, soak: 0.88, charge: 0.4 };
/** heavy: time stops here while the button is held, and what a full load is worth */
export const CHARGE = { at: 0.24, full: 0.75, dmg: 2.3, knock: 1.5, range: 0.5, stop: 0.04 };
export const RUSH = { gather: 0.1, time: 0.48, speed: 12.5, reach: 1.25, slam: 34, cooldown: 7 };
export const BANNER = { cost: 35, cooldown: 16, radius: 4.8, time: 11, shield: 0.4 };
export const JUDGE = { min: 40, cooldown: 3, perGuard: 1.5 };
// ---------------------------------------------------------------- Cantor
export const NOTE = { max: 4, speed: 17, range: 7, dmg: 13, life: 10 };
export const CHORD = { at: 0.22, full: 0.7, r: 2.1, more: 1.25, dmg: 25, wide: 1.45, gap: 0.075, heal: 0.09, bare: 14 };
export const BRIGHT = { cooldown: 8, speed: 21, dmg: 34, bounces: 5, reach: 7.5, heal: 0.05 };
export const REFRAIN = { cooldown: 11, reach: 9 };
export const CHOIR = { cooldown: 34, time: 6.5, r: 2.0, dmg: 17 };
// ---------------------------------------------------------------- Reaver
export const MOMENTUM = { max: 100, hit: 7, heavy: 13, hold: 1.6, fall: 42, dmg: 0.5, speed: 0.24, cut: 88 };
export const SPIN = { at: 0.2, time: 1.9, speed: 5.0, every: 0.17, range: 2.25, dmg: 13, drain: 24, free: 0.55 };
export const PULL = { cooldown: 8, radius: 6.4, to: 1.45, t0: 0.12, t1: 0.33 };
export const BLOOD = { cooldown: 15, cost: 0.18, time: 7.5, leech: 0.13, speed: 0.15, haste: 0.18 };
export const HEAD = { cooldown: 12, reach: 8.5, t0: 0.14, t1: 0.44, perMomentum: 0.9 };

export const COOLDOWN: Record<Cls, { q: number; e: number; r: number }> = { warden: { q: RUSH.cooldown, e: BANNER.cooldown, r: JUDGE.cooldown }, cantor: { q: BRIGHT.cooldown, e: REFRAIN.cooldown, r: CHOIR.cooldown }, reaver: { q: PULL.cooldown, e: BLOOD.cooldown, r: HEAD.cooldown } };

// ---------------------------------------------------------------- the hollowed
export type FoeKind = 'harvester' | 'levy' | 'birdscarer' | 'binder' | 'thresher';
export type FoeAttack = { dur: number; at: number; lock: number; range: number; arc?: number; width?: number; dmg: number; heavy: boolean; knock: number; slide: number; from: number; /** lets go of a stone */ shot?: number; /** ties a fallen friend back together */ bind?: boolean; /** keeps whirling from the first blow until t1, following you */ spin?: { t1: number; every: number; speed: number }; /** calls for help */ call?: number };
export type FoeDef = { role: 'press' | 'reach' | 'harass' | 'swell' | 'elite'; hp: number; poise: number; speed: number; run: number; r: number; stand: [number, number]; rest: [number, number]; attacks: Record<string, FoeAttack>; notice: number; elite?: boolean; /** backs off when you come this close */ shy?: number; mass: number };
export const FOES: Record<FoeKind, FoeDef> = {
  harvester: { role: 'press', hp: 96, poise: 36, speed: 1.7, run: 3.7, r: 0.4, stand: [2.9, 4.4], rest: [0.2, 0.65], notice: 0.65, mass: 1, attacks: {
    reap: { dur: 1.25, at: 0.66, lock: 0.5, range: 2.55, arc: 150, dmg: 49, heavy: false, knock: 3, slide: 0.7, from: 2.7 }, chop: { dur: 1.5, at: 0.86, lock: 0.66, range: 2.9, width: 0.95, dmg: 60, heavy: true, knock: 5, slide: 0.8, from: 3.0 } } },
  levy: { role: 'reach', hp: 140, poise: 54, speed: 1.6, run: 3.9, r: 0.42, stand: [3.3, 4.8], rest: [0.25, 0.75], notice: 0.6, mass: 1.1, attacks: {
    thrust: { dur: 1.1, at: 0.6, lock: 0.47, range: 3.35, width: 0.7, dmg: 51, heavy: false, knock: 4, slide: 1.0, from: 3.6 }, chop: { dur: 1.4, at: 0.8, lock: 0.62, range: 3.1, width: 1.0, dmg: 64, heavy: true, knock: 5.5, slide: 0.8, from: 3.2 } } },
  birdscarer: { role: 'harass', hp: 72, poise: 18, speed: 2.4, run: 4.5, r: 0.38, stand: [7.5, 10], rest: [0.7, 1.7], notice: 0.5, shy: 4.8, mass: 0.85, attacks: {
    sling: { dur: 1.45, at: 0.95, lock: 0.7, range: 14, width: 0.55, dmg: 37, heavy: false, knock: 3, slide: 0, from: 13, shot: 17 } } },
  binder: { role: 'swell', hp: 150, poise: 30, speed: 1.5, run: 2.7, r: 0.42, stand: [7, 9.5], rest: [1.4, 2.6], notice: 0.9, shy: 4.2, mass: 1, attacks: {
    needle: { dur: 1.2, at: 0.62, lock: 0.48, range: 2.7, width: 0.8, dmg: 39, heavy: false, knock: 3, slide: 0.6, from: 2.7 }, bind: { dur: 2.5, at: 2.0, lock: 0, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, bind: true } } },
  thresher: { role: 'elite', hp: 2300, poise: 330, speed: 1.9, run: 3.5, r: 0.72, stand: [3.0, 4.2], rest: [0.3, 0.75], notice: 1.1, elite: true, mass: 3.5, attacks: {
    sweep: { dur: 1.7, at: 0.88, lock: 0.66, range: 4.0, arc: 190, dmg: 53, heavy: false, knock: 5, slide: 0.6, from: 3.9 }, slam: { dur: 1.9, at: 1.05, lock: 0.8, range: 4.6, width: 1.9, dmg: 76, heavy: true, knock: 6, slide: 0.9, from: 4.6 },
    whirl: { dur: 4.1, at: 1.05, lock: 9, range: 3.4, arc: 360, dmg: 39, heavy: true, knock: 6.5, slide: 0, from: 7.5, spin: { t1: 3.9, every: 0.46, speed: 4.1 } }, call: { dur: 1.9, at: 0.9, lock: 0.9, range: 0, width: 0, dmg: 0, heavy: false, knock: 0, slide: 0, from: 99, call: 3 } } },
};
export const DIZZY = { whirl: 2.9, broken: 1.8, dmg: 1.45 };
/** what a binder can still use, and for how long */
export const REMAINS = { life: 16, reach: 11, hp: 0.6 };
export const BARREL = { r: 0.42, kick: 10.5, most: 15, drag: 2.6, hits: 3, dmg: 14, perSpeed: 2.6, burst: 1.9, burstDmg: 18 };
export const BEES = { time: 9, r: 2.3, speed: 3.1, reach: 10, every: 0.45, dmg: 10, hero: 7 };
