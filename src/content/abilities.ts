/** Nine abilities for every class, three for each key. One per key goes into the field. Text is in text/skills.ts, what they do in sim/skills.ts */
import type { Cls } from './look';
import { hit, mv, type HeroMove } from './strike';

export type SkillKey = 'q' | 'e' | 'r';
export const SKILL_KEYS: SkillKey[] = ['q', 'e', 'r'];
export type AbilityId =
  | 'rush' | 'hook' | 'lowwall' | 'banner' | 'dare' | 'oath' | 'judgement' | 'gate' | 'last'
  | 'bright' | 'knell' | 'under' | 'refrain' | 'lullaby' | 'round' | 'choir' | 'requiem' | 'discord'
  | 'pull' | 'cut' | 'flense' | 'blood' | 'feint' | 'trophy' | 'headsman' | 'harvest' | 'swing'
  | 'weather' | 'nail' | 'lime' | 'ground' | 'wire' | 'strawman' | 'yard' | 'hawk' | 'quiver';
/** need = Guard or Aim you must have, cost = what it takes. moves = every move that belongs to it, the first one starts it */
export type AbilityDef = { cls: Cls; key: SkillKey; lvl: number; cool: number; need?: number; cost?: number; moves: string[] };
export const ABILITIES: Record<AbilityId, AbilityDef> = {
  rush: { cls: 'warden', key: 'q', lvl: 1, cool: 7, moves: ['rush', 'rushEnd'] }, hook: { cls: 'warden', key: 'q', lvl: 4, cool: 8, moves: ['hook', 'reel'] }, lowwall: { cls: 'warden', key: 'q', lvl: 13, cool: 9, moves: ['lowwall', 'shove'] },
  banner: { cls: 'warden', key: 'e', lvl: 1, cool: 16, need: 35, cost: 35, moves: ['banner'] }, dare: { cls: 'warden', key: 'e', lvl: 7, cool: 14, moves: ['dare'] }, oath: { cls: 'warden', key: 'e', lvl: 16, cool: 22, need: 25, cost: 25, moves: ['oath'] },
  judgement: { cls: 'warden', key: 'r', lvl: 1, cool: 3, need: 40, moves: ['judgement'] }, gate: { cls: 'warden', key: 'r', lvl: 10, cool: 18, need: 30, cost: 30, moves: ['gate'] }, last: { cls: 'warden', key: 'r', lvl: 20, cool: 45, moves: ['last'] },
  bright: { cls: 'cantor', key: 'q', lvl: 1, cool: 8, moves: ['bright'] }, knell: { cls: 'cantor', key: 'q', lvl: 4, cool: 9, moves: ['knell'] }, under: { cls: 'cantor', key: 'q', lvl: 13, cool: 10, moves: ['under'] },
  refrain: { cls: 'cantor', key: 'e', lvl: 1, cool: 11, moves: ['refrain'] }, lullaby: { cls: 'cantor', key: 'e', lvl: 7, cool: 15, moves: ['lullaby'] }, round: { cls: 'cantor', key: 'e', lvl: 16, cool: 24, moves: ['round'] },
  choir: { cls: 'cantor', key: 'r', lvl: 1, cool: 34, moves: ['choir'] }, requiem: { cls: 'cantor', key: 'r', lvl: 10, cool: 40, moves: ['requiem'] }, discord: { cls: 'cantor', key: 'r', lvl: 20, cool: 38, moves: ['discord'] },
  pull: { cls: 'reaver', key: 'q', lvl: 1, cool: 8, moves: ['pull'] }, cut: { cls: 'reaver', key: 'q', lvl: 4, cool: 9, moves: ['cut1', 'cut2', 'cut3'] }, flense: { cls: 'reaver', key: 'q', lvl: 13, cool: 9, moves: ['flense'] },
  blood: { cls: 'reaver', key: 'e', lvl: 1, cool: 15, moves: ['blood'] }, feint: { cls: 'reaver', key: 'e', lvl: 7, cool: 12, moves: ['feint'] }, trophy: { cls: 'reaver', key: 'e', lvl: 16, cool: 18, moves: ['trophy'] },
  headsman: { cls: 'reaver', key: 'r', lvl: 1, cool: 12, moves: ['headsman'] }, harvest: { cls: 'reaver', key: 'r', lvl: 10, cool: 32, moves: ['harvest'] }, swing: { cls: 'reaver', key: 'r', lvl: 20, cool: 24, moves: ['swing'] },
  weather: { cls: 'harrier', key: 'q', lvl: 1, cool: 8, moves: ['weather'] }, nail: { cls: 'harrier', key: 'q', lvl: 4, cool: 7, moves: ['nail'] }, lime: { cls: 'harrier', key: 'q', lvl: 13, cool: 12, moves: ['lime'] },
  ground: { cls: 'harrier', key: 'e', lvl: 1, cool: 7, moves: ['ground'] }, wire: { cls: 'harrier', key: 'e', lvl: 7, cool: 11, moves: ['wire'] }, strawman: { cls: 'harrier', key: 'e', lvl: 16, cool: 19, moves: ['strawman'] },
  yard: { cls: 'harrier', key: 'r', lvl: 1, cool: 9, need: 30, moves: ['yard'] }, hawk: { cls: 'harrier', key: 'r', lvl: 10, cool: 30, moves: ['hawk'] }, quiver: { cls: 'harrier', key: 'r', lvl: 20, cool: 36, moves: ['quiver'] },
};
export const ABILITY_IDS = Object.keys(ABILITIES) as AbilityId[];
/** the three for one key, in the order they open */
export const choices = (cls: Cls, key: SkillKey) => ABILITY_IDS.filter((a) => ABILITIES[a].cls === cls && ABILITIES[a].key === key).sort((a, b) => ABILITIES[a].lvl - ABILITIES[b].lvl);
export const firstKeys = (cls: Cls) => ({ q: choices(cls, 'q')[0]!, e: choices(cls, 'e')[0]!, r: choices(cls, 'r')[0]! });
/** every ability move, and whose it is */
export const SKILL_OF: Record<string, AbilityId> = Object.fromEntries(ABILITY_IDS.flatMap((a) => ABILITIES[a].moves.map((m) => [m, a])));

export const ABILITY_MOVES: Record<string, HeroMove> = {
  // ---- Warden
  rushEnd: mv(0.5, 0.22, 0.32, 0, [0, 0.1, 0.5], 0, [hit(0.045, 0.05, -65, 65, 2.3, 24, 90, 'heavy', 9, 2.4, 0.07)]),
  hook: mv(0.72, 0.5, 0.56, 0.14, [0, 0, 0], 0, [], { cast: 0.17 }),
  reel: mv(0.5, 0.4, 0.44, 0, [0, 0, 0], 0),
  shove: mv(0.56, 0.28, 0.36, 0.03, [0.02, 0.12, 0.9], 0, [hit(0.075, 0.08, -70, 70, 2.6, 30, 80, 'medium', 9, 0, 0.07)]),
  banner: mv(0.72, 0.46, 0.5, 0.2, [0, 0, 0], 0, [hit(0.3, 0.305, -180, 180, 3.4, 14, 60, 'medium', 6, 0, 0.05)]),
  dare: mv(0.8, 0.46, 0.54, 0.12, [0, 0, 0], 0, [], { cast: 0.24, firm: [0, 0.6] }),
  oath: mv(0.74, 0.44, 0.52, 0.1, [0, 0, 0], 0, [], { cast: 0.3, firm: [0, 0.5] }),
  judgement: mv(1.32, 0.95, 1.05, 0.42, [0.24, 0.55, 2.6], 1.5, [hit(0.558, 0.565, -180, 180, 4.7, 60, 200, 'heavy', 9.5, 5.2, 0.13)]),
  gate: mv(0.86, 0.54, 0.62, 0.26, [0, 0, 0], 0, [], { cast: 0.34, firm: [0, 0.5] }),
  last: mv(0.95, 0.6, 0.7, 0.1, [0, 0, 0], 0, [hit(0.42, 0.425, -180, 180, 3.6, 18, 90, 'medium', 7, 0, 0.07)], { cast: 0.4, firm: [0, 0.95] }),
  // ---- Cantor
  bright: mv(0.56, 0.32, 0.38, 0.16, [0, 0, 0], 0, [], { cast: 0.2 }),
  knell: mv(0.66, 0.38, 0.46, 0.1, [0, 0, 0], 0, [], { cast: 0.26 }),
  under: mv(2.4, 2.1, 2.1, 0.12, [0, 0, 0], 0),
  refrain: mv(0.6, 0.36, 0.42, 0.1, [0, 0, 0], 0, [], { cast: 0.22 }),
  lullaby: mv(0.76, 0.48, 0.54, 0.24, [0, 0, 0], 0, [], { cast: 0.32 }),
  round: mv(0.7, 0.42, 0.5, 0.1, [0, 0, 0], 0, [], { cast: 0.3 }),
  choir: mv(1.05, 0.72, 0.8, 0.3, [0, 0, 0], 0, [hit(0.5, 0.505, -180, 180, 3.8, 20, 80, 'medium', 7, 0, 0.06)], { cast: 0.5 }),
  requiem: mv(1.1, 0.78, 0.86, 0.2, [0, 0, 0], 0, [], { cast: 0.52, firm: [0, 1.1] }),
  discord: mv(0.9, 0.58, 0.66, 0.2, [0, 0, 0], 0, [], { cast: 0.38, firm: [0, 0.6] }),
  // ---- Harrier
  weather: mv(0.86, 0.54, 0.6, 0.12, [0, 0, 0], 0, [], { cast: 0.34 }),
  nail: mv(0.72, 0.44, 0.5, 0.2, [0, 0, 0], 0, [], { cast: 0.24 }),
  lime: mv(0.66, 0.4, 0.46, 0.18, [0, 0, 0], 0, [], { cast: 0.24 }),
  ground: mv(0.78, 0.5, 0.56, 0.05, [0, 0, 0], 0, [], { cast: 0.2 }),
  wire: mv(0.62, 0.38, 0.44, 0.1, [0, 0, 0], 0, [], { cast: 0.24 }),
  strawman: mv(0.7, 0.42, 0.48, 0.1, [0.3, 0.5, -1.8], 0, [], { cast: 0.24 }),
  yard: mv(1.16, 0.84, 0.92, 0.46, [0, 0, 0], 0, [], { cast: 0.56, firm: [0, 0.6] }),
  hawk: mv(0.8, 0.46, 0.54, 0.1, [0, 0, 0], 0, [], { cast: 0.36 }),
  quiver: mv(0.7, 0.4, 0.46, 0.1, [0, 0, 0], 0, [], { cast: 0.26, firm: [0, 0.4] }),
  // ---- Reaver
  pull: mv(0.74, 0.44, 0.5, 0.1, [0, 0, 0], 0, [hit(0.32, 0.36, -180, 180, 2.7, 22, 60, 'medium', 0.5, 0, 0.05)]),
  cut1: mv(0.46, 0.21, 0.26, 0, [0, 0, 0], 0), cut2: mv(0.46, 0.21, 0.26, 0, [0, 0, 0], 0), cut3: mv(0.58, 0.32, 0.4, 0, [0, 0, 0], 0),
  flense: mv(0.62, 0.36, 0.44, 0.15, [0.08, 0.2, 0.5], 0, [], { cast: 0.19 }),
  blood: mv(0.52, 0.32, 0.36, 0.2, [0, 0, 0], 0, [], { cast: 0.24 }),
  feint: mv(0.5, 0.3, 0.34, 0.1, [0.02, 0.2, -1.2], 0, [], { cast: 0.06 }),
  trophy: mv(0.5, 0.3, 0.36, 0.2, [0, 0, 0], 0, [], { cast: 0.16 }),
  headsman: mv(1.04, 0.72, 0.82, 0.12, [0, 0, 0], 0, [hit(0.452, 0.46, -180, 180, 1.9, 80, 120, 'heavy', 5, 3.2, 0.12)]),
  harvest: mv(0.76, 0.46, 0.54, 0.1, [0, 0, 0], 0, [hit(0.3, 0.305, -180, 180, 3.2, 16, 60, 'medium', 5, 0, 0.05)], { cast: 0.3, firm: [0, 0.6] }),
  swing: mv(1.1, 0.76, 0.84, 0.36, [0.34, 0.5, 0.8], 0, [hit(0.42, 0.54, -180, 180, 4.6, 66, 140, 'heavy', 7.5, 3.4, 0.12)], { firm: [0, 0.6] }),
};

// ---------------------------------------------------------------- Warden
export const RUSH = { gather: 0.1, time: 0.48, speed: 12.5, reach: 1.25, slam: 34 };
export const HOOK = { reach: 9.5, speed: 30, dmg: 20, to: 1.55, tow: 21, leap: 17 };
export const LOWWALL = { time: 1.9, speed: 3.5, arc: 80, reach: 1.45, dmg: 9, every: 0.34, guard: 10 };
export const BANNER = { radius: 4.8, time: 11, shield: 0.4 };
export const DARE = { radius: 8.5, time: 5, soft: 0.35, guard: 2 };
export const OATH = { time: 8, share: 0.5, pay: 0.4 };
export const JUDGE = { perGuard: 1.5 };
export const GATE = { time: 6, width: 5.2, depth: 0.9, ahead: 2.3, dmg: 26, hop: 1.6 };
export const LAST = { time: 6, heal: 0.16, most: 0.6 };
// ---------------------------------------------------------------- Cantor
export const BRIGHT = { speed: 21, dmg: 34, bounces: 5, reach: 7.5, heal: 0.05 };
export const KNELL = { r: 7.6, time: 0.75, slow: 0.5, secs: 3, dmg: 20 };
/** time stops at `at` while Q is held */
export const UNDER = { at: 0.22, time: 1.7, reach: 9.5, width: 1.3, every: 0.1, dmg: 9.5, walk: 0.3, turn: 2.4 };
export const REFRAIN = { reach: 9 };
export const LULLABY = { r: 3.4, reach: 10, secs: 4.5, wake: 1.6 };
export const ROUND = { time: 8, k: 0.5, wait: 0.5 };
export const CHOIR = { time: 6.5, r: 2.0, dmg: 17 };
export const REQUIEM = { r: 6.2, heal: 0.35, dmg: 48, vow: 10, up: 0.5 };
export const DISCORD = { r: 8.5, time: 6, hurt: 1.5, dizzy: 1.8 };
// ---------------------------------------------------------------- Reaver
export const PULL = { radius: 6.4, to: 1.45, t0: 0.12, t1: 0.33 };
export const CUT = { n: 3, dist: 5.4, time: 0.19, again: 1.3, dmg: 28, wide: 1.05 };
export const FLENSE = { reach: 8.5, speed: 20, dmg: 27, wide: 0.75 };
export const BLOOD = { cost: 0.18, time: 7.5, leech: 0.13, speed: 0.15, haste: 0.18 };
export const FEINT = { time: 1.7, sure: 3 };
export const TROPHY = { reach: 15, time: 14, dmg: 0.3 };
export const HEAD = { reach: 8.5, t0: 0.14, t1: 0.44, perMomentum: 0.9 };
export const HARVEST = { time: 5, kill: 1, most: 12 };
export const SWING = { at: 0.32, full: 1.0, dmg: 2.2, range: 1.2, per: 0.12, most: 0.72 };
// ---------------------------------------------------------------- Harrier
/** arrows from above: wait until the first one lands, then one lot after another */
export const RAIN = { reach: 12, r: 2.7, wait: 0.42, time: 1.6, every: 0.16, dmg: 10, slow: 0.25 };
export const NAIL = { dmg: 40, speed: 44, range: 14, secs: 2.5, big: 0.4 };
export const LIME = { reach: 9.5, fly: 0.42, r: 2.9, time: 6, every: 0.5, dmg: 9, slow: 0.3 };
export const GROUND = { dist: 4.8, t0: 0.06, t1: 0.42, n: 3, fan: 24, dmg: 17 };
/** half = metres to each side. trips = how many people fall over it before it is worn out */
export const WIRE = { reach: 6, half: 1.9, time: 14, trips: 4, dmg: 18, open: 0.25, secs: 3, most: 2 };
export const STRAW = { time: 5, r: 9, dmg: 50, burst: 3, /** share of that time in which a leader falls for it */ big: 0.4 };
export const YARD = { dmg: 60, perAim: 0.8, per: 0.06, most: 0.9, speed: 54, range: 22, wide: 0.7 };
export const HAWK = { time: 10, every: 1.15, dmg: 34, reach: 14 };
export const QUIVER = { time: 6, haste: 0.35, n: 2, fan: 9, dmg: 0.45 };
