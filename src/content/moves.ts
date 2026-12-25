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
const BUSY: Record<string, HeroMove> = { mine: mv(0.98, 9, 0.16, 0, [0, 0, 0], 0), fell: mv(1.02, 9, 0.16, 0, [0, 0, 0], 0), snip: mv(0.95, 9, 0.16, 0, [0, 0, 0], 0), search: mv(1.25, 9, 0.2, 0, [0, 0, 0], 0), shake: mv(0.8, 9, 0.5, 0, [0, 0, 0], 0), stoop: mv(0.85, 9, 0.5, 0, [0, 0, 0], 0), touch: mv(0.95, 9, 0.55, 0, [0, 0, 0], 0), tug: mv(1.35, 9, 0.9, 0, [0, 0, 0], 0), sip: mv(1.35, 9, 1, 0, [0, 0, 0], 0), toss: mv(0.9, 9, 0.5, 0, [0, 0, 0], 0), pet: mv(1.9, 9, 0.7, 0, [0, 0, 0], 0), dig: mv(2.1, 9, 0.2, 0, [0, 0, 0], 0), cast: mv(1.4, 9, 0, 0, [0, 0, 0], 0), angle: mv(999, 999, 0, 0, [0, 0, 0], 0), haul: mv(999, 999, 0, 0, [0, 0, 0], 0), show: mv(1.9, 9, 0, 0, [0, 0, 0], 0), eat: mv(1.25, 1.05, 0, 0, [0, 0, 0], 0, [], { stroll: 0.55 }) };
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
export type FoeKind = 'harvester' | 'levy' | 'birdscarer' | 'binder' | 'thresher' | 'reeve';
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
  /** only ever fought in turns: what counts here is how wide he is. Everything else is in content/duel.ts */
  reeve: { role: 'elite', hp: 4000, poise: 999, speed: 1.4, run: 3.4, r: 0.85, stand: [3, 5], rest: [1, 2], notice: 1, elite: true, mass: 9, attacks: {} },
};
export const DIZZY = { whirl: 2.9, broken: 1.8, dmg: 1.45 };
/** what a binder can still use, and for how long */
export const REMAINS = { life: 16, reach: 11, hp: 0.6 };
export const BARREL = { r: 0.42, kick: 10.5, most: 15, drag: 2.6, hits: 3, dmg: 14, perSpeed: 2.6, burst: 1.9, burstDmg: 18 };
export const BEES = { time: 9, r: 2.3, speed: 3.1, reach: 10, every: 0.45, dmg: 10, hero: 7 };
