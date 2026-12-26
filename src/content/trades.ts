/** The four trades in numbers: what can be gathered and with which tool, what it is good for, and what it costs. Names and lines are in text/trades.ts, the engine is sim/craft.ts (what you own) and sim/wild.ts (what stands in the field). */
import type { Rarity, StatId } from './items';

export type TradeId = 'mine' | 'herb' | 'fish' | 'wood';
export const TRADES: TradeId[] = ['mine', 'herb', 'fish', 'wood'];
export type ToolId = 'pick' | 'sickle' | 'rod' | 'axe';
export const TOOL: Record<TradeId, ToolId> = { mine: 'pick', herb: 'sickle', fish: 'rod', wood: 'axe' };
/** experience from each level to the next. Ten is the end */
export const TRADE_NEED = [18, 30, 45, 65, 90, 120, 150, 185, 220], TRADE_MAX = 10;
/** the level at which each of the four grades can be worked */
export const OPEN = [1, 3, 6, 9];
/** what one find teaches, by grade */
export const LEARN = [6, 10, 16, 24];
/** chance of one more, for every level you have */
export const EXTRA = 0.045;

// ------------------------------------------------------------------ what you bring home
export type OreId = 'iron' | 'copper' | 'silver' | 'star';
export type GemId = 'peridot' | 'sapphire' | 'amethyst' | 'amber';
export type WoodId = 'ash' | 'oak' | 'yew' | 'thorn';
export type HerbId = 'sorrel' | 'garlic' | 'borage' | 'saffron' | 'cep';
export type FishId = 'gudgeon' | 'perch' | 'tench' | 'eel' | 'pike' | 'miller' | 'trout';
/** what an animal leaves behind. Nobody learns a trade from it */
export type GameId = 'venison' | 'boarhide' | 'deerhide';
export type MatId = OreId | GemId | WoodId | HerbId | FishId | GameId;
export const ORES: OreId[] = ['iron', 'copper', 'silver', 'star'], GEMS: GemId[] = ['peridot', 'sapphire', 'amethyst', 'amber'], WOODS: WoodId[] = ['ash', 'oak', 'yew', 'thorn'], HERBS: HerbId[] = ['sorrel', 'garlic', 'borage', 'saffron'], FISHES: FishId[] = ['gudgeon', 'perch', 'tench', 'eel', 'pike', 'miller', 'trout'], GAME: GameId[] = ['venison', 'boarhide', 'deerhide'];
/** the order of their pictures. New ones go to the end */
export const MAT_IDS: MatId[] = [...ORES, ...GEMS, ...WOODS, ...HERBS, 'gudgeon', 'perch', 'tench', 'eel', 'pike', 'miller', 'cep', 'trout', ...GAME];
/** grade 0 to 3 (the Miller stands alone at 4), and the colour of its frame */
export const MATS: Record<MatId, { trade: TradeId | 'hunt'; grade: number; tone: Rarity }> = {
  iron: { trade: 'mine', grade: 0, tone: 0 }, copper: { trade: 'mine', grade: 1, tone: 1 }, silver: { trade: 'mine', grade: 2, tone: 2 }, star: { trade: 'mine', grade: 3, tone: 3 },
  peridot: { trade: 'mine', grade: 0, tone: 1 }, sapphire: { trade: 'mine', grade: 1, tone: 2 }, amethyst: { trade: 'mine', grade: 2, tone: 3 }, amber: { trade: 'mine', grade: 3, tone: 4 },
  ash: { trade: 'wood', grade: 0, tone: 0 }, oak: { trade: 'wood', grade: 1, tone: 1 }, yew: { trade: 'wood', grade: 2, tone: 2 }, thorn: { trade: 'wood', grade: 3, tone: 3 },
  sorrel: { trade: 'herb', grade: 0, tone: 0 }, garlic: { trade: 'herb', grade: 1, tone: 1 }, borage: { trade: 'herb', grade: 2, tone: 2 }, saffron: { trade: 'herb', grade: 3, tone: 3 },
  gudgeon: { trade: 'fish', grade: 0, tone: 0 }, perch: { trade: 'fish', grade: 0, tone: 1 }, tench: { trade: 'fish', grade: 1, tone: 1 }, eel: { trade: 'fish', grade: 1, tone: 2 }, pike: { trade: 'fish', grade: 2, tone: 3 }, miller: { trade: 'fish', grade: 3, tone: 4 },
  cep: { trade: 'herb', grade: 1, tone: 1 }, trout: { trade: 'fish', grade: 1, tone: 2 }, venison: { trade: 'hunt', grade: 0, tone: 1 }, boarhide: { trade: 'hunt', grade: 1, tone: 2 }, deerhide: { trade: 'hunt', grade: 1, tone: 2 },
};
/** the plain things of one row, from the first grade to the last. Gems are cut from smaller ones in the same way */
export const ROWS: MatId[][] = [ORES, WOODS, HERBS, GEMS];
/** so many of one make one of the next */
export const SWAP = 4;

// ------------------------------------------------------------------ where it comes from
/** what stands in the field. Water has its own list of fish */
export type NodeKind = OreId | WoodId | HerbId | 'water';
/** a place where something grows, stands or bites. to = where the float lands */
export type NodeSpot = { id: string; k: NodeKind; x: number; z: number; ry?: number; s?: number; to?: [number, number]; /** deep water: the big ones are here */ deep?: boolean };
export const NODES_UP = { /** share of the places that have something on any one day */ mine: 0.6, wood: 0.65, herb: 0.62 }, SHOALS = 4;
/** work at a node. dur, at = one stroke and when it lands. strokes = how many it takes. beat = how close to the blow you have to press for a clean stroke, which counts twice */
export const WORK: Record<Exclude<TradeId, 'fish'>, { move: string; dur: number; at: number; strokes: number; yield: [number, number] }> = { mine: { move: 'mine', dur: 0.98, at: 0.54, strokes: 4, yield: [2, 3] }, wood: { move: 'fell', dur: 1.02, at: 0.56, strokes: 5, yield: [2, 3] }, herb: { move: 'snip', dur: 0.95, at: 0.5, strokes: 1, yield: [2, 3] } };
export const BEAT = 0.13;
/** the chance of a gem in a vein of each grade, and of one from the grade below */
export const GLINT = [0.24, 0.2, 0.17, 0.14];
/** gems out of chests and off big people: how often, and which */
export const GEM_CHEST = 0.45, /** the first time an elite goes down always, afterwards this often */ GEM_ELITE = 0.6, GEM_ODDS = [0.52, 0.28, 0.14, 0.06];

// ------------------------------------------------------------------ fish
/** cm = how long they get, from the usual to the largest anybody has pulled out. pull = how hard they fight. odds = how often one bites, shallow and deep. night = only then */
export const FISH: Record<FishId, { cm: [number, number]; pull: number; odds: [number, number]; lvl: number; night?: boolean; learn: number; /** only in running water, or never there. Everything else bites anywhere */ brook?: boolean }> = {
  gudgeon: { cm: [9, 17], pull: 0.35, odds: [60, 26], lvl: 1, learn: 6 }, perch: { cm: [18, 42], pull: 0.6, odds: [34, 34], lvl: 1, learn: 9 }, tench: { cm: [28, 56], pull: 0.8, odds: [10, 26], lvl: 3, learn: 13, brook: false },
  eel: { cm: [45, 96], pull: 0.95, odds: [26, 30], lvl: 3, night: true, learn: 15 }, pike: { cm: [55, 118], pull: 1.2, odds: [1.5, 11], lvl: 6, learn: 24, brook: false }, miller: { cm: [92, 104], pull: 1.5, odds: [0, 2.6], lvl: 8, learn: 70, brook: false },
  trout: { cm: [22, 61], pull: 1.05, odds: [38, 52], lvl: 3, learn: 16, brook: true },
};
/** the line. bite = seconds you have, green = where the pull is right, haul = how fast it comes in, slack = how long it may hang, snap = how long it may be too much */
export const ANGLE = { cast: 1.3, land: 0.98, wait: [2.2, 6.5], nibble: 0.55, bite: 0.8, green: [0.36, 0.8] as [number, number], haul: 0.27, lose: 0.09, up: 0.78, down: 0.86, run: 0.95, slack: 1.1, snap: 0.32, show: 1.7 };

// ------------------------------------------------------------------ the forge
/** how often a piece can be tempered. Every step makes it and its stats this much better, every fifth step twice as much. Each five steps need the next ore, and weapons need wood as well */
export const TEMPER = { most: 20, step: 0.02, fifth: 0.04, ore: [1, 1, 2, 2, 3], armour: [1, 1, 1, 2, 2], wood: [1, 1, 1, 2, 2], scrap: [2, 2, 3, 3, 5], coins: 0.45, grow: 0.2, /** before Harm has his own iron he only goes this far, with scrap alone */ early: 5, /** share of the usual price for moving it all from one piece to another */ carry: 0.3 };
export const temper = (up: number) => 1 + TEMPER.step * up + (TEMPER.fifth - TEMPER.step) * Math.floor(up / 5);
/** setting stones: how many, and coins as a share of what the piece is worth afterwards */
export const RAISE = { gems: [2, 2, 2, 1], coins: [1.2, 1.4, 1.6, 2] };
/** hides sewn in under a piece of armour: what they keep out, how much of it one lined piece keeps out, how many it takes and what Nell wants for the needlework */
export type Against = 'fire' | 'light';
export const LINING = { share: 0.05, need: 2, coins: 0.6, of: { fire: 'boarhide', light: 'deerhide' } as Record<Against, GameId> }, AGAINST = Object.keys(LINING.of) as Against[];

// ------------------------------------------------------------------ the kitchen
export type DishId = 'gudgeons' | 'broth' | 'perch' | 'crust' | 'tench' | 'jelly' | 'trout' | 'stew' | 'smoked' | 'roast' | 'stuffed' | 'supper';
/** 'main' = the main stat of whoever eats it. gives = at level 1 and for each level more */
export type Dish = { rare: Rarity; mins: number; needs: [MatId, number][]; gives: [StatId | 'main', number, number][] };
export const DISHES: Record<DishId, Dish> = {
  gudgeons: { rare: 0, mins: 3, needs: [['gudgeon', 2], ['sorrel', 1]], gives: [['vit', 12, 1.6]] },
  broth: { rare: 0, mins: 3, needs: [['garlic', 1], ['sorrel', 2]], gives: [['kill', 4, 0.6]] },
  perch: { rare: 1, mins: 6, needs: [['perch', 1], ['sorrel', 2]], gives: [['flask', 20, 0.4]] },
  crust: { rare: 1, mins: 6, needs: [['perch', 1], ['garlic', 2]], gives: [['crit', 6, 0.1]] },
  tench: { rare: 2, mins: 10, needs: [['tench', 1], ['garlic', 1], ['borage', 1]], gives: [['vit', 18, 2.2], ['ward', 8, 0.2]] },
  jelly: { rare: 2, mins: 10, needs: [['eel', 1], ['borage', 2]], gives: [['move', 6, 0.05], ['dash', 14, 0.3]] },
  trout: { rare: 2, mins: 11, needs: [['trout', 1], ['cep', 1], ['sorrel', 2]], gives: [['rate', 5, 0.08], ['vit', 14, 1.6]] },
  stew: { rare: 2, mins: 12, needs: [['venison', 1], ['cep', 2], ['garlic', 1]], gives: [['vit', 26, 2.8], ['kill', 6, 0.7]] },
  smoked: { rare: 3, mins: 14, needs: [['eel', 2], ['borage', 2], ['ash', 1]], gives: [['crit', 7, 0.1], ['critd', 24, 0.5]] },
  roast: { rare: 3, mins: 15, needs: [['venison', 2], ['borage', 1], ['oak', 1]], gives: [['main', 18, 2.6], ['ward', 10, 0.25]] },
  stuffed: { rare: 3, mins: 15, needs: [['pike', 1], ['saffron', 1], ['garlic', 2]], gives: [['main', 22, 2.4], ['vit', 16, 2]] },
  supper: { rare: 4, mins: 20, needs: [['miller', 1], ['saffron', 2], ['borage', 2]], gives: [['main', 30, 3], ['vit', 24, 2.8], ['crit', 8, 0.1], ['cool', 8, 0.1]] },
};
export const DISH_IDS = Object.keys(DISHES) as DishId[];
/** cooking: the pan is hot after this many seconds, and right for this long. Taken off in that moment it makes one portion more */
export const PAN = { time: 3.4, right: [2.35, 2.8] as [number, number], burnt: 3.4 };
/** seconds it takes to eat, and most portions of one dish you carry */
export const EAT = 1.25, LARDER = 9;
