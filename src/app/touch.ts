/** What every weapon and every ability sounds like, and what a blow leaves behind. Numbers for the ears and eyes only; the rules never look in here. */
import { ARM_OF, ARMS, type ArmId } from '../content/arms';
import { MOVES, type Hit } from '../content/moves';

type Snd = [name: string, volume: number, pitch: number];
export type Touch = {
  /** through the air */ swing: Snd; /** where in that sound the blade is fastest, seconds */ peak: number;
  /** what it meets people with, and that for the big blows */ hit: Snd; big: Snd;
  /** how deep it cuts plants: 1 = to the ground, 0 = only pushes them over */ sharp: number; /** how hard the picture shakes */ weight: number; /** straw flying, sparks flying */ straw: number; sparks: number;
};
const t = (swing: Snd, peak: number, hit: Snd, big: Snd, sharp: number, weight: number, straw = 1, sparks = 1): Touch => ({ swing, peak, hit, big, sharp, weight, straw, sparks });
export const TOUCH: Record<ArmId, Touch> = {
  shield: t(['swing', 0.5, 1], 0.1, ['cut', 0.72, 1], ['crush', 0.95, 1], 0.62, 1),
  mace: t(['heavy', 0.5, 1.16], 0.15, ['clang', 0.7, 1.08], ['clang', 0.95, 0.84], 0.12, 1.35, 1.2, 1.5),
  star: t(['flail', 0.62, 1.05], 0.19, ['clang', 0.7, 1.22], ['clang', 0.95, 0.92], 0.35, 1.4, 1.4, 1.3),
  hammers: t(['pole', 0.55, 0.84], 0.11, ['clang', 0.6, 1.24], ['clang', 0.95, 1], 0.1, 1.25, 1.1, 1.8),
  great: t(['great', 0.75, 1], 0.24, ['cut', 0.85, 0.78], ['crush', 1, 0.82], 0.95, 1.5, 1.6, 1.2),
  staff: t(['staff', 0.5, 1], 0.12, ['thud', 0.75, 1.1], ['clack', 0.9, 0.85], 0.3, 0.85, 0.8, 0.6),
  pole: t(['pole', 0.5, 1.06], 0.09, ['clack', 0.72, 1.06], ['clack', 1, 0.8], 0.22, 1, 0.9, 0.6),
  tome: t(['page', 0.4, 1], 0.07, ['thud', 0.5, 1.2], ['thud', 0.7, 1], 0, 0.7, 0.8, 0.5),
  crossbow: t(['nock', 0.34, 1], 0.1, ['stick', 0.85, 0.92], ['stick', 1, 0.7], 0, 1, 0.9, 0.8),
  short: t(['swing', 0.42, 1.24], 0.08, ['cut', 0.62, 1.2], ['crush', 0.85, 1.2], 0.45, 0.85, 0.8, 1),
  knives: t(['knife', 0.42, 1], 0.05, ['stab', 0.6, 1], ['cut', 0.85, 1.15], 0.2, 0.6, 0.55, 0.8),
  axes: t(['axe', 0.44, 1.05], 0.105, ['cut', 0.7, 1.12], ['crush', 0.9, 1.12], 0.65, 1, 1, 1),
  greataxe: t(['great', 0.8, 0.88], 0.26, ['cut', 0.9, 0.7], ['crush', 1, 0.72], 1, 1.65, 1.8, 1.1),
  spear: t(['spear', 0.5, 1], 0.09, ['stab', 0.8, 0.84], ['crush', 0.85, 1.25], 0.7, 1, 0.8, 1),
  bows: t(['cloth', 0.12, 1.4], 0.09, ['stick', 0.6, 1.2], ['stick', 0.85, 1], 0, 0.8, 0.55, 0.6),
  longbow: t(['creak', 0.22, 1.9], 0.14, ['stick', 0.8, 1.05], ['stick', 1, 0.8], 0, 1, 0.8, 0.5),
  huntbow: t(['cloth', 0.12, 1.3], 0.07, ['stick', 0.55, 1.35], ['stick', 0.8, 1.1], 0, 0.6, 0.5, 0.4),
  javelins: t(['cloth', 0.2, 0.9], 0.09, ['stab', 0.85, 0.8], ['crush', 0.9, 1.1], 0, 1.2, 1, 0.8),
};
/** moves that keep going. what = sound of one round, every = seconds between two of them */
export const LOOPS: Record<string, { snd: Snd; every: number }> = { spin: { snd: ['whirl', 0.7, 1], every: 9 }, whirl: { snd: ['flail', 0.62, 0.95], every: 0.46 }, twirl: { snd: ['pole', 0.5, 1.2], every: 0.21 }, flurry: { snd: ['knife', 0.4, 1.12], every: 0.085 }, lance: { snd: ['rush', 0.8, 1.15], every: 9 }, spray: { snd: ['cloth', 0.1, 1.6], every: 9 } };
/** what an ability sounds like when it begins; the big moments have events of their own. Last number = wait */
export const BEGIN: Record<string, [...Snd, number?]> = {
  rushEnd: ['shove', 0.6, 1], hook: ['shove', 0.35, 1.15], reel: ['dash', 0.6, 1.1], lowwall: ['shove', 0.5, 0.78], shove: ['heavy', 0.5, 1.2], banner: ['shove', 0.5, 0.8], dare: ['dare', 0.85, 1], oath: ['cloth', 0.5, 0.9], judgement: ['leap', 0.8, 1, 0.12], gate: ['chain', 0.5, 1.15], last: ['leap', 0.4, 0.8],
  bright: ['staff', 0.4, 1.3, 0.08], knell: ['staff', 0.5, 0.72, 0.08], under: ['staff', 0.3, 0.85], refrain: ['staff', 0.5, 1.2], lullaby: ['cloth', 0.4, 0.9], round: ['staff', 0.45, 1.1, 0.06], choir: ['leap', 0.5, 1.25, 0.1], requiem: ['leap', 0.4, 0.9, 0.05], discord: ['leap', 0.35, 1.4],
  pull: ['pull', 0.8, 1], flense: ['axe', 0.5, 0.85, 0.05], blood: ['shove', 0.4, 0.9], feint: ['cloth', 0.35, 1.2], headsman: ['leap', 0.9, 0.95, 0.08], harvest: ['shove', 0.4, 0.8], swing: ['shove', 0.4, 0.72],
  weather: ['creak', 0.4, 1.9], nail: ['creak', 0.36, 2.2], lime: ['cloth', 0.4, 1], ground: ['dash', 0.5, 1.1], wire: ['cloth', 0.4, 1.2], strawman: ['cloth', 0.5, 0.85], yard: ['creak', 0.7, 1.5], hawk: ['cloth', 0.3, 1.1], quiver: ['cloth', 0.5, 1.1], rest: ['cloth', 0.4, 1], help: ['cloth', 0.45, 0.85],
};
export const touchOf = (m: string, arm: ArmId) => TOUCH[ARM_OF[m] ?? arm];
/** abilities that strike with whatever is in your hands */
export const ARMED = /^(judgement|headsman|twice|swing|pull|harvest|cut|dashcut|banner|nail|ground|yard|weather)$/;
/** blows with a shoulder, a boot, a voice or a flagpole: no blade passes through the air */
export const BARE = /^(chain3|rushEnd|banner|shove|dare|oath|gate|last|choir|requiem|discord|harvest|lullaby|round|hook|reel|knell|blood|feint|trophy|weather|nail|lime|ground|wire|strawman|yard|hawk|quiver|drink|rest|help)$/;
/** how each swing goes: a wide arc through the plants, straight down into the ground, or a thrust */
export type Way = 'arc' | 'down' | 'lane';
export function wayOf(x: Hit): Way { if (x.ring || x.shock) return 'down'; if (x.width) return 'lane'; return x.t1 - x.t0 < 0.02 && Math.abs(x.to - x.from) <= 100 ? 'down' : 'arc'; }
/** when a held blow is let go, and when it lands */
export const loadAt = (m: string | null, arm: ArmId) => { const a = ARMS[arm]; return m === a.heavy && a.load ? a.load : null; };
export const strikes = (m: string) => MOVES[m]?.hits ?? [];
