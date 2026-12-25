/** The eighteen weapon types: what the left button does with each, and what the right one does. Who may carry them is decided here too. Everything is balanced for a weapon of EDGE 40 */
import type { Cls } from './look';
import { hit, lane, mv, type Hit, type HeroMove, type ShotDef } from './strike';

export type ArmId = 'shield' | 'mace' | 'star' | 'hammers' | 'great' | 'staff' | 'pole' | 'tome' | 'crossbow' | 'short' | 'knives' | 'axes' | 'greataxe' | 'spear' | 'bows' | 'longbow' | 'huntbow' | 'javelins';
/** time stops at `at` while the button is held. full = seconds to a whole load, the rest = what a whole load is worth */
export type Load = { at: number; full: number; dmg: number; knock: number; range: number; stop: number; /** you may walk meanwhile */ walk?: number };
/** keeps going for as long as the button is held, `time` seconds at most, then `end` follows */
export type Loop = { move: string; at: number; time: number; walk: number; end: string; every: number; hit?: Hit; shot?: ShotDef; /** runs straight ahead at this speed */ rush?: number; /** Momentum per second, after `free` seconds */ drain?: number; free?: number; /** what flies at you is knocked aside, and blows from the front hurt this much less */ guard?: number; /** seconds until what follows is fully loaded */ wind?: number };
export type Arm = {
  cls: Cls[]; chain: string[]; /** the blow that follows a dash */ after: number; heavy: string; load?: Load; loop?: Loop;
  /** what a Warden's raised weapon keeps out while it loads: share of the blow, degrees to each side */ block?: [number, number];
  /** seconds in which anyone can turn a blow aside with it */ parry?: number;
  /** what happens to a Cantor's notes: each swing throws one, each swing that connects leaves one with whoever was hit, each shot carries one */ note?: 'fly' | 'stay' | 'carry';
  /** Guard and Momentum per blow, compared with a sword or two axes */ gain: number;
  /** the same weapon in other hands */ tune?: Partial<Record<Cls, number>>;
  /** extra damage from behind */ back?: number; /** extra damage to people who are nearly done, and what counts as nearly */ finish?: [number, number];
  /** what it shoots hurts more the further it has flown: from here on, by this much a metre, this much at most */ far?: [number, number, number];
};
const S = (t: number, kind: ShotDef['kind'], dmg: number, speed: number, range: number, more: Partial<ShotDef> = {}): ShotDef => ({ t, kind, dmg, poise: 10, force: 'light', knock: 1.5, speed, range, ...more });
const LOAD: Load = { at: 0.24, full: 0.75, dmg: 2.3, knock: 1.5, range: 0.5, stop: 0.04 };

export const ARMS: Record<ArmId, Arm> = {
  shield: { cls: ['warden'], chain: ['chain1', 'chain2', 'chain3', 'chain4'], after: 2, heavy: 'heavy', load: LOAD, block: [0.88, 80], gain: 1 },
  mace: { cls: ['warden', 'cantor'], chain: ['mace1', 'mace2', 'mace3'], after: 2, heavy: 'toll', load: { at: 0.26, full: 0.8, dmg: 2.2, knock: 1.3, range: 0.3, stop: 0.05 }, block: [0.7, 62], note: 'stay', gain: 1.25, tune: { cantor: 0.84 } },
  star: { cls: ['warden'], chain: ['star1', 'star2', 'star3', 'star4'], after: 2, heavy: 'fling', gain: 1, loop: { move: 'whirl', at: 0.2, time: 3.4, walk: 0.55, end: 'flingEnd', every: 0.28, wind: 1.3, guard: 0.45, hit: hit(0, 0, -180, 180, 3.05, 15, 16, 'light', 2.2, 0, 0.016) } },
  hammers: { cls: ['warden'], chain: ['ham1', 'ham2', 'ham3', 'ham4'], after: 3, heavy: 'anvil', load: { at: 0.2, full: 0.7, dmg: 2.1, knock: 1.3, range: 0.6, stop: 0.05 }, block: [0.75, 70], gain: 1 },
  great: { cls: ['warden', 'reaver'], chain: ['great1', 'great2', 'great3'], after: 1, heavy: 'cleave', load: { at: 0.3, full: 0.95, dmg: 2.8, knock: 1.4, range: 0.4, stop: 0.05 }, block: [0.72, 66], gain: 1.6, tune: { reaver: 0.86 } },
  staff: { cls: ['cantor'], chain: ['sing1', 'sing2', 'sing3', 'sing4'], after: 1, heavy: 'chord', load: { at: 0.22, full: 0.7, dmg: 1, knock: 1, range: 0, stop: 0, walk: 0.55 }, note: 'fly', gain: 1 },
  pole: { cls: ['cantor'], chain: ['pole1', 'pole2', 'pole3', 'pole4', 'pole5'], after: 3, heavy: 'vault', note: 'stay', gain: 1, loop: { move: 'twirl', at: 0.18, time: 3, walk: 0.62, end: 'vaultEnd', every: 0.2, wind: 0.9, guard: 0.6, hit: hit(0, 0, -62, 62, 2.35, 9, 12, 'light', 1.2, 0, 0.012) } },
  tome: { cls: ['cantor'], chain: ['page1', 'page2', 'page3', 'page4'], after: 3, heavy: 'chapter', load: { at: 0.2, full: 0.9, dmg: 1, knock: 1, range: 0, stop: 0, walk: 0.6 }, note: 'carry', gain: 1 },
  crossbow: { cls: ['cantor', 'harrier'], chain: ['bolt1', 'bolt2', 'bolt3'], after: 2, heavy: 'crank', load: { at: 0.22, full: 0.9, dmg: 2.9, knock: 1.6, range: 0, stop: 0.03, walk: 0.4 }, note: 'carry', gain: 1.4 },
  short: { cls: ['cantor', 'reaver'], chain: ['short1', 'short2', 'short3', 'short4'], after: 3, heavy: 'riposte', load: { at: 0.14, full: 0.55, dmg: 2, knock: 1.3, range: 0.2, stop: 0.04 }, parry: 0.26, note: 'stay', gain: 1.1, tune: { cantor: 1.15, reaver: 1.15 } },
  knives: { cls: ['reaver'], chain: ['knife1', 'knife2', 'knife3', 'knife4', 'knife5', 'knife6'], after: 4, heavy: 'slipby', gain: 0.72, back: 0.25, loop: { move: 'flurry', at: 0.17, time: 1.35, walk: 0.5, end: 'cross', every: 0.08, drain: 20, free: 0.5, hit: hit(0, 0, -44, 44, 2.0, 6.5, 6, 'light', 0.5, 0, 0.008) } },
  axes: { cls: ['reaver'], chain: ['axe1', 'axe2', 'axe3', 'axe4', 'axe5'], after: 2, heavy: 'chop', gain: 1, loop: { move: 'spin', at: 0.2, time: 1.9, walk: 0.88, end: 'spinEnd', every: 0.17, drain: 24, free: 0.55, hit: hit(0, 0, -180, 180, 2.25, 13, 13, 'light', 1.2, 0, 0.012) } },
  greataxe: { cls: ['reaver'], chain: ['fell1', 'fell2', 'fell3'], after: 1, heavy: 'split', load: { at: 0.3, full: 0.9, dmg: 2.5, knock: 1.2, range: 1.4, stop: 0.06 }, gain: 2.1, finish: [0.6, 0.35] },
  spear: { cls: ['reaver'], chain: ['spear1', 'spear2', 'spear3', 'spear4'], after: 3, heavy: 'lunge', gain: 1.35, loop: { move: 'lance', at: 0.2, time: 1.15, walk: 0, end: 'lanceEnd', every: 9, rush: 10.5, drain: 26, free: 0.3, hit: lane(0, 0, 1.5, 2.3, 26, 40, 'medium', 7, 0, 0.03) } },
  bows: { cls: ['harrier'], chain: ['shot1', 'shot2', 'shot3', 'shot4', 'shot5'], after: 4, heavy: 'barrels', gain: 0.8, loop: { move: 'spray', at: 0.18, time: 2.3, walk: 0.7, end: 'sprayEnd', every: 0.09, drain: 30, free: 0.4, shot: S(0, 'bolt', 9, 27, 9.5, { fan: 13, poise: 6, knock: 0.7 }) } },
  longbow: { cls: ['harrier'], chain: ['long1', 'long2', 'long3'], after: 1, heavy: 'fulldraw', load: { at: 0.3, full: 0.85, dmg: 2.6, knock: 1.5, range: 0, stop: 0.03, walk: 0.38 }, gain: 1.7, far: [4, 0.06, 0.5] },
  huntbow: { cls: ['harrier'], chain: ['hunt1', 'hunt2', 'hunt3', 'hunt4', 'hunt5'], after: 4, heavy: 'sheaf', load: { at: 0.22, full: 0.95, dmg: 1, knock: 1.2, range: 0, stop: 0.02, walk: 0.75 }, gain: 0.8 },
  javelins: { cls: ['harrier'], chain: ['jav1', 'jav2', 'jav3'], after: 2, heavy: 'hurl', load: { at: 0.26, full: 0.8, dmg: 2.2, knock: 1.4, range: 0, stop: 0.04, walk: 0.45 }, gain: 1.5 },
};
export const ARM_IDS = Object.keys(ARMS) as ArmId[];

export const ARM_MOVES: Record<string, HeroMove> = {
  // ---- sword and shield
  chain1: mv(0.5, 0.205, 0.3, 0.07, [0.03, 0.14, 0.5], 1.15, [hit(0.095, 0.142, -78, 84, 2.55, 22, 13, 'light', 2.4, 0, 0.035)]),
  chain2: mv(0.5, 0.195, 0.3, 0.06, [0.03, 0.13, 0.45], 1.15, [hit(0.086, 0.132, 84, -84, 2.55, 22, 13, 'light', 2.4, 0, 0.035)]),
  chain3: mv(0.56, 0.25, 0.36, 0.1, [0.06, 0.16, 0.7], 1.3, [hit(0.132, 0.14, -42, 42, 2.1, 20, 40, 'medium', 6.5, 0, 0.055)]),
  chain4: mv(0.86, 0.45, 0.55, 0.19, [0.12, 0.25, 0.85], 1.2, [hit(0.243, 0.25, -36, 36, 2.85, 46, 70, 'heavy', 5, 2.6, 0.09, 1.15)]),
  heavy: mv(0.78, 0.55, 0.62, 0.27, [0.24, 0.34, 1.1], 1.4, [hit(0.29, 0.336, -98, 100, 3.0, 50, 80, 'heavy', 7.5, 2.9, 0.09)]),
  // ---- mace: every blow lands like a door
  mace1: mv(0.62, 0.285, 0.4, 0.12, [0.06, 0.2, 0.55], 1.15, [hit(0.165, 0.205, -66, 74, 2.4, 28, 27, 'light', 3.2, 0, 0.05)]),
  mace2: mv(0.62, 0.28, 0.4, 0.11, [0.05, 0.19, 0.5], 1.15, [hit(0.155, 0.195, 74, -72, 2.4, 28, 27, 'light', 3.2, 0, 0.05)]),
  mace3: mv(0.92, 0.48, 0.6, 0.22, [0.13, 0.29, 0.8], 1.2, [hit(0.285, 0.295, -40, 40, 2.6, 56, 90, 'heavy', 4.6, 2.5, 0.1, 1.3)]),
  toll: mv(0.94, 0.62, 0.72, 0.3, [0.26, 0.38, 0.8], 1.3, [{ ...hit(0.375, 0.385, -44, 44, 2.6, 52, 100, 'heavy', 5, 3.0, 0.1, 1.4), shock: 4.4 }]),
  // ---- morning star: slow, wide, and nobody comes close
  star1: mv(0.78, 0.37, 0.5, 0.14, [0.07, 0.24, 0.4], 0.9, [hit(0.19, 0.275, -112, 112, 3.3, 30, 22, 'light', 4.2, 0, 0.04)]),
  star2: mv(0.78, 0.36, 0.5, 0.13, [0.06, 0.23, 0.4], 0.9, [hit(0.18, 0.265, 112, -112, 3.3, 30, 22, 'light', 4.2, 0, 0.04)]),
  star3: mv(0.92, 0.46, 0.6, 0.12, [0.06, 0.28, 0.6], 0.9, [hit(0.2, 0.34, -180, 180, 3.4, 36, 40, 'medium', 5.2, 0, 0.05)]),
  star4: mv(1.04, 0.6, 0.72, 0.28, [0.16, 0.36, 0.5], 1.0, [{ ...hit(0.375, 0.385, -18, 18, 4.0, 62, 90, 'heavy', 4.5, 3.0, 0.11, 1.3), width: 1.0 }]),
  fling: mv(0.74, 0.44, 0.54, 0.18, [0.05, 0.2, 0.3], 0.9, [{ ...hit(0.25, 0.26, -14, 14, 4.6, 40, 60, 'heavy', 6, 2.2, 0.08, 1.0), width: 1.1 }]),
  flingEnd: mv(0.78, 0.46, 0.56, 0.14, [0.02, 0.16, 0.4], 0.9, [{ ...hit(0.2, 0.21, -14, 14, 5.4, 44, 80, 'heavy', 7.5, 3.2, 0.11, 1.3), width: 1.3 }]),
  // ---- two hammers: left, right, both
  ham1: mv(0.46, 0.2, 0.28, 0.08, [0.03, 0.14, 0.5], 1.2, [hit(0.1, 0.135, -66, 70, 2.2, 20, 21, 'light', 2.6, 0, 0.042)]),
  ham2: mv(0.46, 0.195, 0.28, 0.07, [0.03, 0.13, 0.5], 1.2, [hit(0.095, 0.13, 70, -66, 2.2, 20, 21, 'light', 2.6, 0, 0.042)]),
  ham3: mv(0.56, 0.27, 0.36, 0.11, [0.05, 0.17, 0.55], 1.2, [hit(0.155, 0.165, -46, 46, 2.15, 30, 46, 'medium', 3.6, 0, 0.065)]),
  ham4: mv(0.9, 0.46, 0.58, 0.2, [0.1, 0.27, 0.95], 1.3, [hit(0.265, 0.275, -40, 40, 2.4, 46, 90, 'heavy', 4.6, 2.8, 0.1, 1.2)]),
  anvil: mv(0.98, 0.7, 0.78, 0.26, [0.21, 0.44, 2.7], 1.5, [{ ...hit(0.445, 0.455, -180, 180, 2.7, 46, 110, 'heavy', 6, 3.2, 0.11), shock: 3.6 }], { firm: [0.2, 0.5] }),
  // ---- greatsword: three swings, each one a decision
  great1: mv(0.94, 0.43, 0.6, 0.18, [0.1, 0.29, 0.7], 1.2, [hit(0.235, 0.315, -104, 106, 3.5, 38, 28, 'light', 4.2, 0, 0.065)], { firm: [0.12, 0.34] }),
  great2: mv(0.94, 0.42, 0.6, 0.17, [0.09, 0.28, 0.6], 1.2, [hit(0.225, 0.305, 106, -104, 3.5, 38, 28, 'light', 4.2, 0, 0.065)], { firm: [0.12, 0.33] }),
  great3: mv(1.14, 0.64, 0.76, 0.16, [0.1, 0.36, 0.9], 1.2, [hit(0.27, 0.43, -180, 180, 3.6, 58, 80, 'heavy', 6.5, 2.4, 0.1)], { firm: [0.12, 0.46] }),
  cleave: mv(1.06, 0.7, 0.8, 0.36, [0.32, 0.45, 1.3], 1.4, [hit(0.41, 0.475, -100, 102, 3.7, 56, 100, 'heavy', 8, 3.2, 0.11)], { firm: [0.1, 0.5] }),
  // ---- staff: every swing sends a note flying
  sing1: mv(0.58, 0.245, 0.34, 0.1, [0.04, 0.17, 0.4], 0.9, [hit(0.125, 0.18, -82, 86, 2.75, 15, 10, 'light', 2.2, 0, 0.03)], { cast: 0.155 }),
  sing2: mv(0.58, 0.235, 0.34, 0.09, [0.04, 0.16, 0.35], 0.9, [hit(0.115, 0.17, 86, -86, 2.75, 15, 10, 'light', 2.2, 0, 0.03)], { cast: 0.145 }),
  sing3: mv(0.62, 0.27, 0.38, 0.11, [0.05, 0.19, 0.4], 0.9, [hit(0.14, 0.2, -70, 70, 2.85, 17, 14, 'light', 2.6, 0, 0.035)], { cast: 0.17 }),
  sing4: mv(0.9, 0.47, 0.58, 0.16, [0.08, 0.27, 0.35], 0.9, [hit(0.2, 0.3, -180, 180, 2.95, 28, 44, 'medium', 5.5, 0, 0.055)], { cast: 0.3 }),
  chord: mv(0.74, 0.44, 0.5, 0.2, [0, 0, 0], 0, [], { cast: 0.29 }),
  // ---- combat staff: both ends hit
  pole1: mv(0.44, 0.2, 0.28, 0.07, [0.03, 0.13, 0.55], 1.0, [lane(0.1, 0.125, 0.75, 2.95, 16, 12, 'light', 2.8, 0, 0.03)]),
  pole2: mv(0.46, 0.2, 0.28, 0.07, [0.03, 0.13, 0.4], 1.0, [hit(0.095, 0.145, 76, -80, 2.5, 16, 12, 'light', 2.2, 0, 0.03)]),
  pole3: mv(0.58, 0.29, 0.38, 0.07, [0.02, 0.2, 0.7], 1.0, [hit(0.085, 0.145, -110, 110, 2.5, 11, 10, 'light', 1.4, 0, 0.022), hit(0.185, 0.245, -110, 110, 2.5, 12, 12, 'light', 2, 0, 0.026)]),
  pole4: mv(0.56, 0.26, 0.36, 0.1, [0.04, 0.16, 0.3], 1.0, [hit(0.125, 0.205, -150, 150, 2.7, 18, 44, 'medium', 2, 0, 0.04)]),
  pole5: mv(0.9, 0.46, 0.58, 0.18, [0.07, 0.28, 1.7], 1.4, [hit(0.285, 0.295, -32, 32, 2.9, 42, 80, 'heavy', 4.6, 2.6, 0.09, 1.35)]),
  vault: mv(0.8, 0.5, 0.6, 0.1, [0.1, 0.36, 2.8], 1.4, [hit(0.33, 0.36, -56, 56, 2.5, 38, 80, 'heavy', 6.5, 2.4, 0.08)], { firm: [0.1, 0.38], cast: 0.38 }),
  vaultEnd: mv(0.8, 0.48, 0.58, 0.08, [0.06, 0.32, 3.4], 1.4, [hit(0.29, 0.32, -56, 56, 2.5, 42, 90, 'heavy', 7, 2.6, 0.09)], { firm: [0.04, 0.34], cast: 0.34 }),
  // ---- wand and tome: writes on the air, never stands still
  page1: mv(0.46, 0.27, 0.3, 0.12, [0, 0, 0], 0, [], { stroll: 0.62, shots: [S(0.1, 'rune', 17, 20, 9)] }),
  page2: mv(0.46, 0.265, 0.3, 0.12, [0, 0, 0], 0, [], { stroll: 0.62, shots: [S(0.095, 'rune', 17, 20, 9)] }),
  page3: mv(0.46, 0.28, 0.32, 0.12, [0, 0, 0], 0, [], { stroll: 0.62, shots: [S(0.105, 'rune', 17, 20, 9)] }),
  page4: mv(0.7, 0.44, 0.5, 0.2, [0, 0, 0], 0, [], { stroll: 0.4, shots: [S(0.2, 'rune', 28, 16, 9, { burst: 1.9, poise: 44, force: 'medium', knock: 3.4 })] }),
  chapter: mv(0.7, 0.46, 0.52, 0.22, [0, 0, 0], 0, [], { stroll: 0.3, cast: 0.27 }),
  // ---- crossbow: slow words, said once
  bolt1: mv(0.66, 0.43, 0.48, 0.14, [0, 0, 0], 0, [], { stroll: 0.34, shots: [S(0.12, 'bolt', 31, 30, 13, { poise: 37, knock: 3.8 })] }),
  bolt2: mv(0.66, 0.43, 0.48, 0.14, [0, 0, 0], 0, [], { stroll: 0.34, shots: [S(0.12, 'bolt', 31, 30, 13, { poise: 37, knock: 3.8 })] }),
  bolt3: mv(0.92, 0.62, 0.68, 0.18, [0, 0, 0], 0, [], { stroll: 0.2, shots: [S(0.16, 'bolt', 22, 30, 12, { n: 3, fan: 20, poise: 40, force: 'medium', knock: 4.2 })] }),
  crank: mv(0.86, 0.6, 0.66, 0.24, [0, 0, 0], 0, [], { stroll: 0.2, cast: 0.27, shots: [S(0.27, 'bolt', 38, 38, 16, { pierce: true, poise: 60, force: 'medium', knock: 5 })] }),
  // ---- shortsword: two questions and an answer
  short1: mv(0.4, 0.165, 0.24, 0.06, [0.02, 0.11, 0.5], 1.3, [hit(0.072, 0.11, -76, 78, 2.35, 13, 9, 'light', 1.8, 0, 0.025)]),
  short2: mv(0.4, 0.16, 0.24, 0.05, [0.02, 0.1, 0.45], 1.3, [hit(0.066, 0.104, 78, -76, 2.35, 13, 9, 'light', 1.8, 0, 0.025)]),
  short3: mv(0.44, 0.2, 0.28, 0.08, [0.03, 0.12, 0.6], 1.3, [lane(0.1, 0.125, 0.8, 2.85, 18, 15, 'light', 2.4, 0, 0.035)]),
  short4: mv(0.7, 0.35, 0.44, 0.13, [0.06, 0.19, 1.7], 1.6, [lane(0.185, 0.2, 1.1, 2.9, 33, 60, 'heavy', 4, 1.9, 0.08)]),
  riposte: mv(0.78, 0.46, 0.54, 0.16, [0.14, 0.27, 3.2], 1.6, [lane(0.23, 0.275, 1.2, 2.7, 40, 80, 'heavy', 4.5, 2.2, 0.09)]),
  // ---- two knives: too close to be hit
  knife1: mv(0.28, 0.105, 0.17, 0.04, [0.01, 0.07, 0.4], 1.6, [hit(0.05, 0.076, -62, 62, 1.95, 8, 5, 'light', 0.9, 0, 0.014)]),
  knife2: mv(0.28, 0.105, 0.17, 0.04, [0.01, 0.07, 0.35], 1.6, [hit(0.05, 0.076, 62, -62, 1.95, 8, 5, 'light', 0.9, 0, 0.014)]),
  knife3: mv(0.3, 0.115, 0.18, 0.04, [0.01, 0.08, 0.4], 1.6, [lane(0.055, 0.072, 0.8, 2.15, 9, 6, 'light', 1, 0, 0.018)]),
  knife4: mv(0.3, 0.115, 0.18, 0.04, [0.01, 0.08, 0.35], 1.6, [lane(0.055, 0.072, 0.8, 2.15, 10, 6, 'light', 1, 0, 0.018)]),
  knife5: mv(0.4, 0.17, 0.25, 0.04, [0.01, 0.13, 0.7], 1.6, [hit(0.05, 0.09, -180, 180, 2.0, 8, 7, 'light', 0.8, 0, 0.012), hit(0.105, 0.145, -180, 180, 2.0, 8, 7, 'light', 1, 0, 0.016)]),
  knife6: mv(0.56, 0.27, 0.35, 0.09, [0.03, 0.15, 1.2], 1.7, [hit(0.145, 0.155, -52, 52, 2.2, 22, 46, 'medium', 3, 0, 0.055)]),
  slipby: mv(0.6, 0.34, 0.42, 0, [0, 0, 0], 0, [lane(0.215, 0.23, 1.0, 2.3, 34, 60, 'medium', 2, 0, 0.07)]),
  cross: mv(0.54, 0.29, 0.37, 0.05, [0.02, 0.12, 0.8], 1.0, [hit(0.105, 0.115, -64, 64, 2.35, 30, 70, 'heavy', 4.5, 2, 0.07)]),
  // ---- an axe in each hand
  axe1: mv(0.38, 0.15, 0.22, 0.05, [0.015, 0.1, 0.55], 1.4, [hit(0.068, 0.106, -78, 80, 2.3, 12, 7, 'light', 1.7, 0, 0.022)]),
  axe2: mv(0.38, 0.145, 0.22, 0.05, [0.015, 0.1, 0.5], 1.4, [hit(0.064, 0.1, 80, -78, 2.3, 12, 7, 'light', 1.7, 0, 0.022)]),
  axe3: mv(0.4, 0.165, 0.24, 0.06, [0.02, 0.11, 0.5], 1.4, [hit(0.075, 0.115, -64, 64, 2.35, 13, 8, 'light', 1.9, 0, 0.025)]),
  axe4: mv(0.46, 0.2, 0.28, 0.07, [0.03, 0.12, 0.45], 1.4, [hit(0.095, 0.105, -88, 88, 2.35, 19, 24, 'medium', 2.6, 0, 0.045)]),
  axe5: mv(0.74, 0.38, 0.46, 0.13, [0.05, 0.21, 1.9], 1.6, [hit(0.208, 0.215, -48, 48, 2.6, 36, 60, 'heavy', 4.5, 2.6, 0.08, 1.2)]),
  chop: mv(0.74, 0.46, 0.52, 0.2, [0.16, 0.34, 1.0], 1.5, [hit(0.235, 0.25, -60, 50, 2.55, 26, 44, 'medium', 3, 0, 0.05), hit(0.345, 0.36, -50, 60, 2.65, 34, 70, 'heavy', 6, 2.6, 0.08)]),
  spinEnd: mv(0.56, 0.3, 0.38, 0.05, [0.02, 0.12, 0.8], 0.6, [hit(0.085, 0.12, -110, 110, 2.6, 30, 60, 'heavy', 6.5, 2.4, 0.07)]),
  // ---- great axe: takes a moment to get going, then does not want to stop
  fell1: mv(1.0, 0.5, 0.64, 0.22, [0.12, 0.34, 0.8], 1.3, [hit(0.29, 0.37, -102, 104, 3.2, 36, 30, 'light', 4.4, 0, 0.07)], { firm: [0.15, 0.4] }),
  fell2: mv(0.86, 0.38, 0.54, 0.14, [0.07, 0.25, 0.7], 1.3, [hit(0.2, 0.27, 104, -102, 3.2, 36, 30, 'light', 4.4, 0, 0.07)], { firm: [0.08, 0.3] }),
  fell3: mv(1.02, 0.52, 0.66, 0.12, [0.06, 0.3, 1.2], 1.3, [hit(0.2, 0.32, -180, 180, 3.3, 50, 80, 'heavy', 6.5, 2.6, 0.1)], { firm: [0.06, 0.36] }),
  split: mv(1.1, 0.74, 0.84, 0.34, [0.3, 0.43, 0.9], 1.0, [{ ...lane(0.44, 0.45, 1.5, 4.6, 54, 120, 'heavy', 5, 3.4, 0.12), ring: 1.2 }], { firm: [0.1, 0.5] }),
  // ---- spear: nobody gets past the point
  spear1: mv(0.46, 0.21, 0.29, 0.08, [0.04, 0.14, 0.45], 0.9, [lane(0.11, 0.135, 0.85, 3.9, 15, 11, 'light', 2.4, 0, 0.03)]),
  spear2: mv(0.46, 0.2, 0.28, 0.07, [0.03, 0.13, 0.4], 0.9, [lane(0.1, 0.125, 0.85, 3.9, 15, 11, 'light', 2.4, 0, 0.03)]),
  spear3: mv(0.62, 0.31, 0.4, 0.11, [0.05, 0.2, 0.3], 0.9, [hit(0.15, 0.225, 100, -98, 3.4, 20, 28, 'light', 4.4, 0, 0.04)]),
  spear4: mv(0.82, 0.42, 0.52, 0.16, [0.07, 0.24, 2.2], 1.7, [lane(0.235, 0.255, 1.1, 3.9, 44, 80, 'heavy', 5, 2.2, 0.09)]),
  lunge: mv(0.76, 0.45, 0.54, 0.17, [0.12, 0.25, 2.6], 1.6, [lane(0.235, 0.265, 1.0, 3.9, 48, 80, 'heavy', 6, 2, 0.09)]),
  lanceEnd: mv(0.68, 0.36, 0.44, 0.04, [0, 0.12, 0.9], 0.8, [lane(0.095, 0.12, 1.4, 3.9, 44, 90, 'heavy', 8, 3, 0.1)]),
  // ---- two crossbows: left, right, left, right
  shot1: mv(0.34, 0.17, 0.2, 0.08, [0, 0, 0], 0, [], { stroll: 0.66, shots: [S(0.055, 'bolt', 13, 27, 10, { poise: 9 })] }),
  shot2: mv(0.34, 0.165, 0.2, 0.08, [0, 0, 0], 0, [], { stroll: 0.66, shots: [S(0.055, 'bolt', 13, 27, 10, { poise: 9, hand: 'L' })] }),
  shot3: mv(0.34, 0.165, 0.2, 0.08, [0, 0, 0], 0, [], { stroll: 0.66, shots: [S(0.055, 'bolt', 13, 27, 10, { poise: 9 })] }),
  shot4: mv(0.34, 0.17, 0.2, 0.08, [0, 0, 0], 0, [], { stroll: 0.66, shots: [S(0.055, 'bolt', 13, 27, 10, { poise: 9, hand: 'L' })] }),
  shot5: mv(0.6, 0.36, 0.42, 0.13, [0, 0, 0], 0, [], { stroll: 0.3, shots: [S(0.12, 'bolt', 18, 29, 10, { poise: 40, force: 'medium', knock: 4 }), S(0.12, 'bolt', 18, 29, 10, { poise: 40, force: 'medium', knock: 4, hand: 'L' })] }),
  barrels: mv(0.66, 0.42, 0.5, 0.17, [0.2, 0.36, -2.4], 0, [], { shots: [S(0.19, 'bolt', 13, 30, 5.2, { n: 6, fan: 46, poise: 60, force: 'medium', knock: 6 })] }),
  sprayEnd: mv(0.48, 0.26, 0.34, 0.06, [0.05, 0.2, -1.6], 0, [], { shots: [S(0.07, 'bolt', 15, 30, 10, { n: 2, fan: 6, poise: 40, force: 'medium', knock: 4 })] }),
  // ---- longbow: a long pull and one arrow. The third goes through whoever is there
  long1: mv(0.74, 0.5, 0.54, 0.2, [0, 0, 0], 0, [], { stroll: 0.42, shots: [S(0.24, 'arrow', 33, 36, 15, { poise: 20, knock: 2.4 })] }),
  long2: mv(0.74, 0.5, 0.54, 0.2, [0, 0, 0], 0, [], { stroll: 0.42, shots: [S(0.24, 'arrow', 33, 36, 15, { poise: 20, knock: 2.4 })] }),
  long3: mv(1.0, 0.68, 0.74, 0.28, [0, 0, 0], 0, [], { stroll: 0.24, shots: [S(0.34, 'arrow', 56, 42, 16, { pierce: true, poise: 60, force: 'medium', knock: 4.5 })] }),
  fulldraw: mv(0.84, 0.52, 0.6, 0.3, [0, 0, 0], 0, [], { stroll: 0.24, shots: [S(0.325, 'arrow', 44, 46, 18, { poise: 70, force: 'medium', knock: 5 })] }),
  // ---- hunting bow: quick, on the move, then a handful at once
  hunt1: mv(0.36, 0.2, 0.23, 0.08, [0, 0, 0], 0, [], { stroll: 0.82, shots: [S(0.1, 'arrow', 14, 32, 11, { poise: 8, knock: 1.2 })] }),
  hunt2: mv(0.36, 0.2, 0.23, 0.08, [0, 0, 0], 0, [], { stroll: 0.82, shots: [S(0.1, 'arrow', 14, 32, 11, { poise: 8, knock: 1.2 })] }),
  hunt3: mv(0.36, 0.2, 0.23, 0.08, [0, 0, 0], 0, [], { stroll: 0.82, shots: [S(0.1, 'arrow', 14, 32, 11, { poise: 8, knock: 1.2 })] }),
  hunt4: mv(0.36, 0.2, 0.23, 0.08, [0, 0, 0], 0, [], { stroll: 0.82, shots: [S(0.1, 'arrow', 14, 32, 11, { poise: 8, knock: 1.2 })] }),
  hunt5: mv(0.64, 0.38, 0.44, 0.12, [0, 0, 0], 0, [], { stroll: 0.5, shots: [S(0.17, 'arrow', 14, 32, 10, { n: 3, fan: 18, poise: 24, force: 'medium', knock: 3 })] }),
  sheaf: mv(0.7, 0.42, 0.5, 0.24, [0, 0, 0], 0, [], { stroll: 0.4, shots: [S(0.245, 'arrow', 22, 34, 12, { n: 2, more: 5, fan: 9, poise: 30, force: 'medium', knock: 3 })] }),
  // ---- javelins: a step, a throw, and somebody sits down
  jav1: mv(0.72, 0.44, 0.5, 0.18, [0.05, 0.2, 0.5], 0, [], { shots: [S(0.2, 'javelin', 31, 25, 9.5, { poise: 36, knock: 3.6 })] }),
  jav2: mv(0.72, 0.44, 0.5, 0.18, [0.05, 0.2, 0.5], 0, [], { shots: [S(0.2, 'javelin', 31, 25, 9.5, { poise: 36, knock: 3.6 })] }),
  jav3: mv(1.0, 0.62, 0.72, 0.3, [0.06, 0.32, 1.5], 0, [], { shots: [S(0.34, 'javelin', 56, 28, 10, { poise: 90, force: 'heavy', knock: 5.5, burst: 1.5 })] }),
  hurl: mv(0.94, 0.58, 0.68, 0.28, [0.27, 0.42, 1.3], 0, [], { shots: [S(0.36, 'javelin', 46, 30, 13, { poise: 110, force: 'heavy', knock: 5, burst: 1.9 })] }),
};
/** every weapon move, and whose it is */
export const ARM_OF: Record<string, ArmId> = Object.fromEntries(ARM_IDS.flatMap((id) => { const a = ARMS[id]; return [...a.chain, a.heavy, ...(a.loop ? [a.loop.move, a.loop.end] : [])].map((m) => [m, id]); })) as Record<string, ArmId>;
/** which part of its chain or heavy a move is */
export const ROLE: Record<string, 'chain' | 'last' | 'heavy' | 'loop' | 'end'> = Object.fromEntries(ARM_IDS.flatMap((id) => { const a = ARMS[id]; return [...a.chain.map((m, i) => [m, i === a.chain.length - 1 ? 'last' : 'chain']), [a.heavy, 'heavy'], ...(a.loop ? [[a.loop.move, 'loop'], [a.loop.end, 'end']] : [])]; })) as Record<string, 'chain' | 'last' | 'heavy' | 'loop' | 'end'>;
