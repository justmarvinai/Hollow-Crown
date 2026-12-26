/** Everything you can find, wear and carry, as numbers. Names and lines are in text/items.ts, the arithmetic is in sim/gear.ts. */
import { ARMS, type ArmId } from './arms';
import type { Cls } from './look';

export type Kind = 'weapon' | 'helm' | 'chest' | 'hands' | 'legs' | 'boots' | 'charm';
export type Slot = Exclude<Kind, 'charm'> | 'charm1' | 'charm2';
export const SLOTS: Slot[] = ['weapon', 'helm', 'chest', 'hands', 'legs', 'boots', 'charm1', 'charm2'];
export const KINDS: Kind[] = ['weapon', 'helm', 'chest', 'hands', 'legs', 'boots', 'charm'];
export const kindOf = (s: Slot): Kind => (s === 'charm1' || s === 'charm2' ? 'charm' : s);

/** 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary. Mythical items come from officers and arrive with them */
export type Rarity = 0 | 1 | 2 | 3 | 4;
export const RARITIES: Rarity[] = [0, 1, 2, 3, 4];
/** the colour of each rarity: ribbons, names, frames */
export const TONE: Record<Rarity, string> = { 0: '#e6e0d2', 1: '#86d66e', 2: '#5cabff', 3: '#c58bff', 4: '#ffb43c' };

// ------------------------------------------------------------------ armour
export type SetId = 'warden' | 'cantor' | 'reaver' | 'harrier' | 'tithe' | 'carter' | 'gleaner' | 'verderer' | 'beater' | 'bluebell';
/** where a set is worn: in Kingsacre, in Hartwood. The four of your classes turn up anywhere */
export type Home = 'fields' | 'wood';
export type Weight = 'heavy' | 'medium' | 'light';
/** cloth = the colour the cloth has before a player picks their own */
export const SETS: Record<SetId, { weight: Weight; cloth: string; two: [StatId, number]; /** a closed helmet hides a beard too */ closed?: boolean; from?: Home }> = {
  warden: { weight: 'heavy', cloth: '#2b56a3', two: ['dash', 12] }, tithe: { weight: 'heavy', cloth: '#2f6242', two: ['ward', 10], closed: true, from: 'fields' }, verderer: { weight: 'heavy', cloth: '#8c8a34', two: ['vit', 14], closed: true, from: 'wood' },
  reaver: { weight: 'medium', cloth: '#a82f24', two: ['crit', 5] }, carter: { weight: 'medium', cloth: '#3f6a94', two: ['flask', 15], from: 'fields' }, beater: { weight: 'medium', cloth: '#c8963c', two: ['rate', 5], from: 'wood' },
  harrier: { weight: 'light', cloth: '#6b3f86', two: ['critd', 15] }, cantor: { weight: 'light', cloth: '#1f7d7a', two: ['cool', 6] }, gleaner: { weight: 'light', cloth: '#cf3f26', two: ['find', 15], from: 'fields' }, bluebell: { weight: 'light', cloth: '#5f55c4', two: ['move', 6], from: 'wood' },
};
export const SET_IDS = Object.keys(SETS) as SetId[];
/** armour at level 1 for a medium piece, and what weight does to it. Every heavy piece shortens the dash, every light one lengthens it */
export const ARMOUR: Record<'helm' | 'chest' | 'hands' | 'legs' | 'boots', number> = { helm: 8, chest: 14, hands: 6, legs: 10, boots: 6 };
export const WEIGHT: Record<Weight, { armour: number; dash: number }> = { heavy: { armour: 1.3, dash: -0.02 }, medium: { armour: 1, dash: 0 }, light: { armour: 0.7, dash: 0.02 } };
/** you take SOAK / (SOAK + armour) of a blow */
export const SOAK = 300;

// ------------------------------------------------------------------ weapons
/** arm = the weapon type, which decides the moves and who can use it. held = models and the bones they hang on. swing = how fast, hit = how hard, compared with the first weapon of its type. cloth = its paint, if it has any */
export type WeaponBase = { arm: ArmId; held: [string, string][]; swing: number; hit: number; cloth?: string };
const R = 'gripR', L = 'gripL', BACK = 'chest';
export const WEAPONS: Record<string, WeaponBase> = {
  sword: { arm: 'shield', held: [['sword', R], ['shield', L]], swing: 1, hit: 1, cloth: '#2b56a3' },
  share: { arm: 'shield', held: [['share', R], ['lid', L]], swing: 0.94, hit: 1.09, cloth: '#2f6242' },
  leaf: { arm: 'shield', held: [['leaf', R], ['fan', L]], swing: 1.07, hit: 0.94, cloth: '#cf3f26' },
  staff: { arm: 'staff', held: [['staff', R]], swing: 1, hit: 1, cloth: '#1f7d7a' },
  crook: { arm: 'staff', held: [['crook', R]], swing: 1.07, hit: 0.94 },
  lantern: { arm: 'staff', held: [['lantern', R]], swing: 0.94, hit: 1.09 },
  axes: { arm: 'axes', held: [['axe', R], ['axe2', L]], swing: 1, hit: 1, cloth: '#a82f24' },
  hooks: { arm: 'axes', held: [['hookR', R], ['hookL', L]], swing: 1.07, hit: 0.94 },
  mauls: { arm: 'axes', held: [['maulR', R], ['maulL', L]], swing: 0.94, hit: 1.09 },
  mace: { arm: 'mace', held: [['mace', R]], swing: 1, hit: 1 },
  star: { arm: 'star', held: [['star', R]], swing: 1, hit: 1 },
  hammers: { arm: 'hammers', held: [['hamR', R], ['hamL', L]], swing: 1, hit: 1 },
  great: { arm: 'great', held: [['great', R]], swing: 1, hit: 1 },
  pole: { arm: 'pole', held: [['pole', R]], swing: 1, hit: 1 },
  tome: { arm: 'tome', held: [['wand', R], ['tome', L]], swing: 1, hit: 1 },
  crossbow: { arm: 'crossbow', held: [['crossbow', R]], swing: 1, hit: 1 },
  short: { arm: 'short', held: [['short', R]], swing: 1, hit: 1 },
  knives: { arm: 'knives', held: [['dagR', R], ['dagL', L]], swing: 1, hit: 1 },
  greataxe: { arm: 'greataxe', held: [['greataxe', R]], swing: 1, hit: 1 },
  spear: { arm: 'spear', held: [['spear', R]], swing: 1, hit: 1 },
  bows: { arm: 'bows', held: [['bowR', R], ['bowL', L]], swing: 1, hit: 1 },
  longbow: { arm: 'longbow', held: [['longbow', L], ['quiver', BACK]], swing: 1, hit: 1, cloth: '#6b3f86' },
  poacher: { arm: 'longbow', held: [['poacher', L], ['quiver', BACK]], swing: 1.07, hit: 0.94 },
  muster: { arm: 'longbow', held: [['muster', L], ['quiver', BACK]], swing: 0.94, hit: 1.09 },
  huntbow: { arm: 'huntbow', held: [['huntbow', L], ['quiver', BACK]], swing: 1, hit: 1 },
  javelins: { arm: 'javelins', held: [['javelin', R], ['javelins', L]], swing: 1, hit: 1 },
};
/** who can use it */
export const usersOf = (base: string): Cls[] => ARMS[WEAPONS[base]!.arm].cls;
/** damage at level 1. Moves are balanced for exactly this */
export const EDGE = 40;

// ------------------------------------------------------------------ charms: small things tied to the belt, each good for one thing
export const CHARMS: Record<string, [StatId, number]> = { feather: ['move', 2], dolly: ['vit', 8], brass: ['ward', 4], holed: ['crit', 3], key: ['find', 6], whistle: ['cool', 3], bell: ['flask', 8], token: ['back', 6] };

// ------------------------------------------------------------------ stats
export type StatId = 'def' | 'int' | 'str' | 'vit' | 'ward' | 'crit' | 'critd' | 'back' | 'cool' | 'move' | 'rate' | 'flask' | 'kill' | 'find' | 'dash';
export const MAIN: Record<Cls, StatId> = { warden: 'def', cantor: 'int', reaver: 'str', harrier: 'str' };
/** what a good roll is worth at level 1, what each level adds, and where it can appear */
export const STATS: Record<StatId, { base: number; per: number; on: Kind[] }> = {
  def: { base: 9, per: 1.5, on: KINDS }, int: { base: 9, per: 1.5, on: KINDS }, str: { base: 9, per: 1.5, on: KINDS }, vit: { base: 8, per: 1.5, on: KINDS },
  ward: { base: 7, per: 0.25, on: ['helm', 'chest', 'hands', 'legs', 'boots'] }, crit: { base: 4, per: 0.125, on: ['weapon', 'helm', 'hands', 'charm'] }, critd: { base: 14, per: 0.5, on: ['weapon', 'hands', 'charm'] }, back: { base: 9, per: 0.35, on: ['weapon', 'hands', 'charm'] },
  cool: { base: 5, per: 0.15, on: ['helm', 'charm'] }, move: { base: 5, per: 0.1, on: ['boots'] }, rate: { base: 5, per: 0.125, on: ['weapon', 'hands'] }, flask: { base: 9, per: 0.3, on: ['chest', 'legs', 'charm'] }, kill: { base: 3, per: 0.5, on: ['weapon', 'chest', 'legs', 'charm'] }, find: { base: 7, per: 0.25, on: ['helm', 'boots', 'charm'] }, dash: { base: 9, per: 0.3, on: ['legs', 'boots'] },
};
export const STAT_IDS = Object.keys(STATS) as StatId[];
/** shown with a percent sign */
export const PERCENT = new Set<StatId>(['ward', 'crit', 'critd', 'back', 'cool', 'move', 'rate', 'flask', 'find', 'dash']);
/** one point of your class's own stat = half a percent of damage. One point of Vitality = two health */
export const POINT = { main: 0.005, vit: 2 };
/** nobody gets more than this out of all their gear together */
export const CAP: Partial<Record<StatId, number>> = { crit: 50, cool: 40, move: 25, rate: 30, dash: 60, ward: 60 };
export const CRIT = { base: 5, dmg: 50 };

// ------------------------------------------------------------------ rarity
export const RARE: Record<Rarity, { stats: [number, number]; /** how much better the piece itself is */ grade: number; /** how good its stats are */ roll: number; weight: number; coins: number }> = {
  0: { stats: [0, 1], grade: 1, roll: 0.85, weight: 44, coins: 2 }, 1: { stats: [2, 2], grade: 1.05, roll: 0.92, weight: 30, coins: 5 }, 2: { stats: [3, 3], grade: 1.1, roll: 1, weight: 17.5, coins: 12 }, 3: { stats: [4, 4], grade: 1.16, roll: 1.08, weight: 6.5, coins: 30 }, 4: { stats: [4, 4], grade: 1.22, roll: 1.16, weight: 2, coins: 90 },
};
/** each level makes the piece itself this much better */
export const GROW = { edge: 0.055, armour: 0.065, coins: 0.12 };

// ------------------------------------------------------------------ traits: one on every epic piece
export type TraitId = 'opener' | 'finisher' | 'steady' | 'clear' | 'padded' | 'mending' | 'busy' | 'grip' | 'rooted' | 'stride' | 'spring' | 'slip' | 'dregs' | 'crumbs';
export const TRAITS: Record<TraitId, { on: Kind; v: number; w?: number }> = {
  opener: { on: 'weapon', v: 0.35 }, finisher: { on: 'weapon', v: 0.3, w: 0.25 }, steady: { on: 'helm', v: 0.25, w: 0.3 }, clear: { on: 'helm', v: 0.5 }, padded: { on: 'chest', v: 0.5, w: 8 }, mending: { on: 'chest', v: 0.012, w: 5 }, busy: { on: 'hands', v: 1, w: 3 }, grip: { on: 'hands', v: 0.15 },
  rooted: { on: 'legs', v: 0.5 }, stride: { on: 'legs', v: 0.15 }, spring: { on: 'boots', v: 0.3, w: 1.5 }, slip: { on: 'boots', v: 4 }, dregs: { on: 'charm', v: 2 }, crumbs: { on: 'charm', v: 2 },
};
export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];

// ------------------------------------------------------------------ legendary pieces: each has its own name and changes a rule
export type PowerId = 'ringing' | 'ram' | 'standard' | 'verdict' | 'sixth' | 'encore' | 'skipping' | 'descant' | 'banked' | 'undertow' | 'twice' | 'redder' | 'bees' | 'cooper' | 'third' | 'notyet'
  | 'tenor' | 'longer' | 'boy' | 'closing' | 'manners' | 'forty' | 'rabbits' | 'after' | 'nobody' | 'timber' | 'straight' | 'birds'
  | 'mile' | 'pocketful' | 'posts' | 'thumb' | 'april' | 'dog' | 'stile' | 'room' | 'bigger' | 'away' | 'lead' | 'harp' | 'heads' | 'minutes' | 'tiptoe' | 'petals';
/** base = what it is made from: set.kind, a weapon or a charm. cls = only drops for this class. v = the number in its sentence, w = the other one */
export const POWERS: Record<PowerId, { base: string; cls?: Cls; v: number; w?: number }> = {
  ringing: { base: 'share', cls: 'warden', v: 4 }, ram: { base: 'tithe.chest', cls: 'warden', v: 1 }, standard: { base: 'warden.helm', cls: 'warden', v: 0.2 }, verdict: { base: 'tithe.hands', cls: 'warden', v: 0.5 },
  sixth: { base: 'lantern', cls: 'cantor', v: 6 }, encore: { base: 'cantor.helm', cls: 'cantor', v: 0.55 }, skipping: { base: 'holed', cls: 'cantor', v: 4 }, descant: { base: 'gleaner.chest', cls: 'cantor', v: 2 },
  banked: { base: 'reaver.chest', cls: 'reaver', v: 8 }, undertow: { base: 'reaver.legs', cls: 'reaver', v: 4.2 }, twice: { base: 'mauls', cls: 'reaver', v: 0.6 }, redder: { base: 'reaver.hands', cls: 'reaver', v: 1.5 },
  /* one for each of the other weapon types */ tenor: { base: 'mace', v: 0.5 }, longer: { base: 'star', cls: 'warden', v: 1 }, boy: { base: 'hammers', cls: 'warden', v: 3 }, closing: { base: 'great', v: 1 }, manners: { base: 'pole', cls: 'cantor', v: 60 }, forty: { base: 'tome', cls: 'cantor', v: 3 }, rabbits: { base: 'crossbow', v: 1 },
  after: { base: 'short', v: 1 }, nobody: { base: 'knives', cls: 'reaver', v: 1 }, timber: { base: 'greataxe', cls: 'reaver', v: 0.2 }, straight: { base: 'spear', cls: 'reaver', v: 0 }, birds: { base: 'bows', cls: 'harrier', v: 6 },
  mile: { base: 'muster', cls: 'harrier', v: 2 }, pocketful: { base: 'huntbow', cls: 'harrier', v: 3 }, posts: { base: 'javelins', cls: 'harrier', v: 2.4 }, thumb: { base: 'harrier.hands', cls: 'harrier', v: 0 }, april: { base: 'harrier.chest', cls: 'harrier', v: 1 }, dog: { base: 'harrier.boots', cls: 'harrier', v: 1 },
  bees: { base: 'gleaner.helm', v: 2 }, cooper: { base: 'carter.hands', v: 2 }, third: { base: 'carter.boots', v: 3 }, stile: { base: 'carter.legs', v: 0.95 }, notyet: { base: 'token', v: 1 },
  /* out of Hartwood */ room: { base: 'verderer.chest', v: 0.05, w: 0.3 }, bigger: { base: 'verderer.hands', cls: 'warden', v: 2.4 }, away: { base: 'beater.helm', v: 1 }, lead: { base: 'beater.chest', v: 0.07 }, harp: { base: 'beater.hands', cls: 'harrier', v: 1 }, heads: { base: 'beater.boots', cls: 'reaver', v: 4 },
  minutes: { base: 'bluebell.helm', cls: 'cantor', v: 1 }, tiptoe: { base: 'bluebell.boots', v: 0.5 }, petals: { base: 'bluebell.chest', v: 6, w: 3 },
};
export const POWER_IDS = Object.keys(POWERS) as PowerId[];

// ------------------------------------------------------------------ where it all comes from
/** chance that someone leaves something behind, how many things, and pence. Rare on purpose: about one thing for every fifteen people, so that each one is worth a look */
export const DROPS = { harvester: { p: 0.05, n: 1, coins: [2, 4] }, levy: { p: 0.08, n: 1, coins: [2, 5] }, birdscarer: { p: 0.07, n: 1, coins: [2, 5] }, binder: { p: 0.18, n: 1, coins: [4, 9] }, sackman: { p: 0.12, n: 1, coins: [3, 8] }, scarecrow: { p: 0.1, n: 1, coins: [3, 7] }, beetle: { p: 0.012, n: 1, coins: [0, 2] }, beadle: { p: 1, n: 2, coins: [40, 62] }, miller: { p: 1, n: 2, coins: [44, 68] }, queen: { p: 1, n: 3, coins: [52, 80] }, thresher: { p: 1, n: 2, coins: [28, 46] },
  hound: { p: 0.02, n: 1, coins: [0, 0] }, boar: { p: 0.06, n: 1, coins: [0, 0] }, stag: { p: 0.09, n: 1, coins: [0, 0] }, beater: { p: 0.1, n: 1, coins: [5, 11] }, poacher: { p: 0.13, n: 1, coins: [7, 15] }, berner: { p: 1, n: 2, coins: [60, 90] }, gaffer: { p: 1, n: 2, coins: [0, 0] }, twelve: { p: 1, n: 3, coins: [0, 0] }, thrale: { p: 1, n: 3, coins: [80, 120] }, huntmaster: { p: 1, n: 1, coins: [0, 0] } } as const;
/** odds: what people carry, what lies in chests, what Wat has */
export const POCKET = 1.3, CHEST = { n: [1, 2], coins: [12, 24], boost: 2.1 }, ELITE = { boost: 2.8 };
/** after this many things without an epic the odds start to climb, by this much for each one more */
export const DRY = { after: 6, step: 0.18, gold: 18, goldStep: 0.2 };
/** share of drops that help somebody in your company */
export const LEAN = 0.7;
export const BAG = 42;
/** Hob charges this many times what he pays. A sealed sack holds one thing, and he won't say what */
/** places in the box at the inn */
export const BOX = 48;
export const STALL = { price: 5, sack: 25, sackGrow: 0.25, boost: 1.35 };
export const HAND = 2.3;                                              // metres: how far you reach for things on the ground
