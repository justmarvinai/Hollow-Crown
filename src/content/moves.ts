/** What moves do. Times in seconds, matching the poses in bodies.ts. Angles in degrees, + is to the left. */
export type Force = 'light' | 'medium' | 'heavy';
export type Hit = { t0: number; t1: number; from: number; to: number; range: number; dmg: number; poise: number; force: Force; knock: number; lift: number; stop: number; /** also strikes this far around the point of impact */ ring?: number };
export type HeroMove = { dur: number; next: number; walk: number; lock: number; slide: [number, number, number]; assist: number; hits: Hit[]; cut?: [number, number, number, number] };

export const HERO = { hp: 320, speed: 5.3, accel: 46, brake: 40, turn: 15, r: 0.42, dash: { dist: 4.3, time: 0.22, safe: 0.2, charges: 2, refill: 1.2 }, guard: { max: 100, blocked: 14, perfect: 28, taken: 8, dealt: 2.5, banner: 7 }, flask: { charges: 3, heal: 0.42, perKill: 0.1 }, brace: { arc: 80, perfect: 0.18, soak: 0.88, charge: 0.4 } };

export const CHAIN = ['chain1', 'chain2', 'chain3', 'chain4'] as const;
export const MOVES: Record<string, HeroMove> = {
  chain1: { dur: 0.5, next: 0.205, walk: 0.3, lock: 0.07, slide: [0.03, 0.14, 0.5], assist: 1.15, hits: [{ t0: 0.095, t1: 0.142, from: -78, to: 84, range: 2.55, dmg: 22, poise: 13, force: 'light', knock: 2.4, lift: 0, stop: 0.035 }] },
  chain2: { dur: 0.5, next: 0.195, walk: 0.3, lock: 0.06, slide: [0.03, 0.13, 0.45], assist: 1.15, hits: [{ t0: 0.086, t1: 0.132, from: 84, to: -84, range: 2.55, dmg: 22, poise: 13, force: 'light', knock: 2.4, lift: 0, stop: 0.035 }] },
  chain3: { dur: 0.56, next: 0.25, walk: 0.36, lock: 0.1, slide: [0.06, 0.16, 0.7], assist: 1.3, hits: [{ t0: 0.132, t1: 0.14, from: -42, to: 42, range: 2.1, dmg: 20, poise: 40, force: 'medium', knock: 6.5, lift: 0, stop: 0.055 }] },
  chain4: { dur: 0.86, next: 0.45, walk: 0.55, lock: 0.19, slide: [0.12, 0.25, 0.85], assist: 1.2, hits: [{ t0: 0.243, t1: 0.25, from: -36, to: 36, range: 2.85, dmg: 46, poise: 70, force: 'heavy', knock: 5, lift: 2.6, stop: 0.09, ring: 1.15 }] },
  heavy: { dur: 0.78, next: 0.55, walk: 0.62, lock: 0.27, slide: [0.24, 0.34, 1.1], assist: 1.4, hits: [{ t0: 0.29, t1: 0.336, from: -98, to: 100, range: 3.0, dmg: 50, poise: 80, force: 'heavy', knock: 7.5, lift: 2.9, stop: 0.09 }] },
  rushEnd: { dur: 0.5, next: 0.22, walk: 0.32, lock: 0, slide: [0, 0.1, 0.5], assist: 0, hits: [{ t0: 0.045, t1: 0.05, from: -65, to: 65, range: 2.3, dmg: 24, poise: 90, force: 'heavy', knock: 9, lift: 2.4, stop: 0.07 }] },
  banner: { dur: 0.72, next: 0.46, walk: 0.5, lock: 0.2, slide: [0, 0, 0], assist: 0, hits: [{ t0: 0.3, t1: 0.305, from: -180, to: 180, range: 3.4, dmg: 14, poise: 60, force: 'medium', knock: 6, lift: 0, stop: 0.05 }] },
  judgement: { dur: 1.32, next: 0.95, walk: 1.05, lock: 0.42, slide: [0.24, 0.55, 2.6], assist: 1.5, hits: [{ t0: 0.558, t1: 0.565, from: -180, to: 180, range: 4.7, dmg: 60, poise: 200, force: 'heavy', knock: 9.5, lift: 5.2, stop: 0.13 }] },
  drink: { dur: 0.9, next: 0.7, walk: 0, lock: 0.9, slide: [0, 0, 0], assist: 0, hits: [] },
};
/** heavy: time stops here while the button is held, and what a full load is worth */
export const CHARGE = { at: 0.24, full: 0.75, dmg: 2.3, knock: 1.5, range: 0.5, stop: 0.04 };
export const RUSH = { gather: 0.1, time: 0.48, speed: 12.5, reach: 1.25, slam: 34, cooldown: 7 };
export const BANNER = { cost: 35, cooldown: 16, radius: 4.8, time: 11, shield: 0.4 };
export const JUDGE = { min: 40, cooldown: 3, perGuard: 1.5 };

export type FoeAttack = { dur: number; at: number; lock: number; range: number; arc?: number; width?: number; dmg: number; heavy: boolean; knock: number; slide: number; from: number };
export type FoeDef = { hp: number; poise: number; speed: number; run: number; r: number; stand: [number, number]; rest: [number, number]; attacks: Record<string, FoeAttack>; notice: number };
export const FOES: Record<'harvester' | 'levy', FoeDef> = {
  harvester: { hp: 78, poise: 34, speed: 1.7, run: 3.7, r: 0.4, stand: [2.9, 4.4], rest: [0.35, 1.1], notice: 0.7, attacks: {
    reap: { dur: 1.25, at: 0.66, lock: 0.5, range: 2.55, arc: 150, dmg: 34, heavy: false, knock: 3, slide: 0.7, from: 2.7 }, chop: { dur: 1.5, at: 0.86, lock: 0.66, range: 2.9, width: 0.95, dmg: 52, heavy: true, knock: 5, slide: 0.8, from: 3.0 } } },
  levy: { hp: 104, poise: 46, speed: 1.6, run: 3.9, r: 0.42, stand: [3.3, 4.8], rest: [0.45, 1.3], notice: 0.6, attacks: {
    thrust: { dur: 1.1, at: 0.6, lock: 0.47, range: 3.35, width: 0.7, dmg: 38, heavy: false, knock: 4, slide: 1.0, from: 3.6 }, chop: { dur: 1.4, at: 0.8, lock: 0.62, range: 3.1, width: 1.0, dmg: 56, heavy: true, knock: 5.5, slide: 0.8, from: 3.2 } } },
};
export type Wave = { harvester: number; levy: number; from: ('barley' | 'gate' | 'south')[] };
export const WAVES: Wave[] = [
  { harvester: 5, levy: 0, from: ['barley'] }, { harvester: 0, levy: 3, from: ['gate'] }, { harvester: 5, levy: 2, from: ['barley', 'gate'] }, { harvester: 9, levy: 0, from: ['barley'] }, { harvester: 3, levy: 5, from: ['south', 'gate'] }, { harvester: 8, levy: 4, from: ['barley', 'south'] }, { harvester: 12, levy: 4, from: ['barley', 'gate', 'south'] },
];
