/** Who comes along, in numbers: roles, weapons, their own moves and their twelve knacks each. The words are in text/mates.ts, how they think is in sim/mate.ts */
import type { ArmId } from './arms';
import type { PowerId, Slot, TraitId } from './items';
import type { Cls, Look } from './look';
import { hit, mv, type HeroMove } from './strike';

export type MateId = 'hob' | 'maud' | 'perrin';
export const MATE_IDS: MateId[] = ['hob', 'maud', 'perrin'];
/** how many can come along at once */
export const COMPANY = 3;
/** with = stays close and helps where you fight, hold = keeps a place, wild = goes for anything in sight */
export type Stance = 'with' | 'hold' | 'wild';
export const STANCES: Stance[] = ['with', 'hold', 'wild'];
export type RoleKind = 'damage' | 'tank' | 'support';
/** dmg = share of what the same blow would do in your hands, soak = share of a blow that reaches them, draw = how far away they seem to an enemy choosing somebody (less = more attention), wits = how often they get out of the way of a blow, rest = pause between chains */
export type Role = { id: 'fighter' | 'loud' | 'nurse' | 'matron' | 'archer' | 'poacher'; kind: RoleKind; dmg: number; soak: number; draw: number; wits: number; rest: [number, number]; /** what they do by themselves, most important first */ does: Trick[] };
export type Trick = 'chop' | 'holler' | 'crossed' | 'tend' | 'slap' | 'apron' | 'drawn' | 'loop' | 'pipe';
export type MateDef = { /** whose main stat and health count for them */ cls: Cls; /** whose moves theirs are drawn from */ body: Cls; arms: ArmId[]; roles: [Role, Role]; look: Look; /** what they bring */ first: Record<Exclude<Slot, 'charm1' | 'charm2'>, string>; /** which role suits you best when they join */ suits: Record<Cls, 0 | 1> };
export const MATES: Record<MateId, MateDef> = {
  hob: {
    cls: 'warden', body: 'reaver', arms: ['axes', 'hammers', 'greataxe'], suits: { warden: 0, cantor: 0, reaver: 1, harrier: 1 },
    roles: [{ id: 'fighter', kind: 'damage', dmg: 0.54, soak: 1.6, draw: 1, wits: 0.35, rest: [0.35, 0.8], does: ['chop'] }, { id: 'loud', kind: 'tank', dmg: 0.36, soak: 0.8, draw: 0.45, wits: 0.65, rest: [0.6, 1.1], does: ['holler', 'crossed'] }],
    look: { cls: 'reaver', name: 'Hob', mate: 'hob', body: 0, build: 2, tall: 1, face: 6, hair: 0, beard: 0, skin: 2, hue: 2, cloth: 5, helm: false }, first: { weapon: 'axes', helm: 'carter.helm', chest: 'carter.chest', hands: 'carter.hands', legs: 'carter.legs', boots: 'carter.boots' },
  },
  maud: {
    cls: 'cantor', body: 'cantor', arms: ['mace', 'staff', 'pole'], suits: { warden: 0, cantor: 1, reaver: 0, harrier: 0 },
    roles: [{ id: 'nurse', kind: 'support', dmg: 0.3, soak: 1.5, draw: 1.35, wits: 0.45, rest: [0.8, 1.5], does: ['tend'] }, { id: 'matron', kind: 'tank', dmg: 0.34, soak: 0.85, draw: 0.45, wits: 0.4, rest: [0.6, 1.1], does: ['apron', 'slap'] }],
    look: { cls: 'cantor', name: 'Maud', mate: 'maud', body: 1, build: 2, tall: 1, face: 5, hair: 0, beard: 0, skin: 1, hue: 6, cloth: 6, helm: false }, first: { weapon: 'mace', helm: 'gleaner.helm', chest: 'gleaner.chest', hands: 'gleaner.hands', legs: 'gleaner.legs', boots: 'gleaner.boots' },
  },
  perrin: {
    cls: 'harrier', body: 'harrier', arms: ['longbow', 'huntbow', 'knives'], suits: { warden: 0, cantor: 0, reaver: 1, harrier: 1 },
    roles: [{ id: 'archer', kind: 'damage', dmg: 0.62, soak: 1.75, draw: 1.45, wits: 0.6, rest: [0.3, 0.7], does: ['drawn'] }, { id: 'poacher', kind: 'support', dmg: 0.42, soak: 1.5, draw: 1.35, wits: 0.75, rest: [0.5, 1.0], does: ['loop', 'pipe'] }],
    look: { cls: 'harrier', name: 'Perrin', mate: 'perrin', body: 1, build: 0, tall: 1, face: 6, hair: 0, beard: 0, skin: 1, hue: 1, cloth: 3, helm: false }, first: { weapon: 'longbow', helm: 'carter.helm', chest: 'carter.chest', hands: 'carter.hands', legs: 'carter.legs', boots: 'carter.boots' },
  },
};
/** their own moves: seconds until the next, metres, seconds, shares */
export const TRICKS = {
  /** in with both hands at once. Whoever is hit takes more from everybody for a while */ chop: { cool: 9, reach: [1.4, 5.2], open: 0.25, secs: 3 },
  /** everybody who hears it comes to him */ holler: { cool: 12, r: 6.5, secs: 5 },
  /** both weapons up in front of his face */ crossed: { cool: 0, soft: 0.68, secs: 0.75 },
  /** four bars of something, and it hurts less. below = the share of health at which she begins */ tend: { cool: 7.5, heal: 0.2, r: 9.5, below: 0.72 },
  /** one across the ear. They lie down and stay there */ slap: { cool: 9, sleep: 3.2 },
  /** whoever stands behind her is hurt less */ apron: { cool: 17, r: 2.7, soft: 0.3, secs: 6 },
  /** one arrow with the string at the ear. near, far = metres it is good for */ drawn: { cool: 8, near: 3.2, far: 17 },
  /** a wire on the ground for whoever comes next. from, to = how far away that may be, elite = how long one of the big ones stands there */ loop: { cool: 9, secs: 24, from: 2.2, to: 7.5, elite: 1.1 },
  /** two fingers and one note. Animals lie down for so long, people look the wrong way */ pipe: { cool: 16, r: 8.5, secs: 4.5 },
} as const;
/** what an epic or legendary piece also does on somebody who came along. The rest needs a dash, a flask or an ability of yours, and the card says so */
export const THEIRS: { traits: readonly TraitId[]; powers: readonly PowerId[] } = { traits: ['opener', 'finisher', 'steady', 'clear', 'padded', 'mending', 'busy', 'grip', 'rooted', 'stride', 'spring'], powers: ['notyet'] };
/** help = how long it takes to get somebody up, up = the health they have then, reach = how close you have to be */
export const DOWN = { help: 0.72, up: 0.4, self: 0.3, reach: 1.9, /** seconds of quiet before they get up alone */ calm: 2.2, /** safe after getting up */ safe: 1.4 };
export const MATE = { r: 0.4, speed: 5.15, /** metres you can be apart before they stop what they are doing */ leash: 13, far: 34, /** health back per second when nobody is fighting */ mend: 0.07, see: { with: 9.5, hold: 5.5, wild: 17 }, wake: 8 };

const M = mv;
/** what only they do. The poses are in poses/mates.ts */
export const MATE_MOVES: Record<string, HeroMove> = {
  chop: M(0.92, 0.56, 0.6, 0.24, [0.1, 0.33, 2.6], 2.6, [hit(0.325, 0.335, -55, 55, 2.45, 58, 100, 'heavy', 3.4, 2.2, 0.07, 1.4)]),
  holler: M(1.0, 0.8, 0.8, 0.2, [0, 0, 0], 0, [], { cast: 0.32 }), crossed: M(0.75, 0.6, 0.75, 0.75, [0, 0, 0], 0),
  tend: M(1.35, 1.1, 1.1, 0.3, [0, 0, 0], 0, [], { cast: 0.62 }), slap: M(0.86, 0.54, 0.6, 0.22, [0.1, 0.3, 0.9], 1.4, [hit(0.27, 0.36, 105, -100, 2.6, 26, 60, 'medium', 2.4, 0, 0.06)]), apron: M(1.0, 0.7, 0.8, 0.3, [0, 0, 0], 0, [], { cast: 0.34 }),
  drawn: M(1.3, 0.95, 1.05, 0.5, [0, 0, 0], 0, [], { shots: [{ t: 0.56, kind: 'arrow', dmg: 120, poise: 150, force: 'heavy', knock: 5, speed: 48, range: 20 }] }), loop: M(1.0, 0.8, 0.86, 0.2, [0, 0, 0], 0, [], { cast: 0.52 }), pipe: M(0.95, 0.75, 0.8, 0.2, [0, 0, 0], 0, [], { cast: 0.36 }),
  /** getting somebody up, being down, getting up */ lift: M(1.1, 1.05, 1.1, 0.1, [0, 0, 0], 0, [], { cast: 0.62 }), downed: M(60, 60, 60, 0, [0, 0, 0], 0), getup: M(0.8, 0.7, 0.8, 0, [0, 0, 0], 0),
};

// ------------------------------------------------------------------ knacks: four they always have, four for each role
type K = [string, v?: number, w?: number];
export type KnackDef = { id: string; who: MateId; /** 0 and 1 belong to a role, 2 counts in both */ row: 0 | 1 | 2; at: 0 | 1 | 2 | 3; v: number; w: number };
const LIST: Record<MateId, [K[], K[], K[]]> = {
  hob: [
    [['wide', 2.6], ['minds', 0.35], ['another'], ['chorus', 3.5, 6]],
    [['louder', 9, 0.2], ['grudge', 0.8], ['swallow', 0.05], ['cart', 0.35, 25]],
    [['pockets', 5.5, 0.15], ['knees', 3.5], ['debts', 0.8], ['mule', 0.35, 0.4]],
  ],
  maud: [
    [['dose', 0.5], ['second'], ['salts', 5, 0.14], ['floor', 0.25]],
    [['starch', 0.025], ['lights', 2.2, 3.4], ['ward', 4, 0.012], ['bell', 3, 9]],
    [['bottle', 0.4], ['quick', 0.45, 0.75], ['linen', 0.009, 8], ['dregs', 0.2]],
  ],
  perrin: [
    [['through'], ['farther', 0.03, 0.36], ['telling', 0.2, 5], ['next']],
    [['two', 2], ['barbs', 60, 0.2], ['carries', 12, 2], ['ash', 0.35, 20]],
    [['nimble', 0.15], ['skins', 1], ['hushed', 0.35], ['locks', 0.5]],
  ],
};
export const KNACKS: Record<string, KnackDef> = {};
for (const who of MATE_IDS) LIST[who].forEach((L, row) => L.forEach(([id, v = 0, w = 0], at) => { KNACKS[id] = { id, who, row: row as 0, at: at as 0, v, w }; }));
export const knacksOf = (who: MateId) => Object.values(KNACKS).filter((k) => k.who === who);
/** one when they join, then one every second level of yours */
export const knackPoints = (lvl: number) => Math.min(12, 1 + Math.floor(lvl / 2));
