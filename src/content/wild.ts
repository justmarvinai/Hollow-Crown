/** Things in the open that answer when you touch them. Where they stand is in sim/lands/, what is written on papers and signs is in text/wild.ts, the engine is sim/wild.ts. */
export type NookKind =
  /* every day again */ | 'cock' /* a heap of hay to go through */ | 'boughs' /* an apple tree full of apples */ | 'font' /* clean water: fills a flask */ | 'post' /* a candle in a box on a post */ | 'toll' /* the harvest bell */ | 'penny' /* a well to throw a penny in */ | 'camp' /* a fire to cook over */ | 'pet'
  /* once and for all */ | 'doll' /* a little figure of straw */ | 'page' /* somebody's letter */ | 'dig' /* the cross on a drawing */ | 'bramble' | 'boulder' | 'log' /* in the way until you have the tool */ | 'sunk' /* a chest under water, for a hook */;
/** gives = what the first search always turns up. r = how close you must be, if not as close as usual. wall = blocks the way until it is gone, from here to there */
export type Nook = { id: string; k: NookKind; x: number; z: number; ry?: number; s?: number; gives?: string; r?: number; wall?: [number, number, number, number, number]; /** what is behind it */ chest?: boolean; to?: [number, number]; who?: PetId };
export type PetId = 'dog' | 'cat';
/** only once */
export const FOREVER: ReadonlySet<NookKind> = new Set(['doll', 'page', 'dig', 'bramble', 'boulder', 'log', 'sunk']);
/** how close */
export const NEAR = 1.9;
/** hay: the odds of nothing, coins, a hen, a herb, a thing, somebody asleep in it */
export const HAY = { nothing: 14, coins: 34, hen: 16, mat: 16, item: 8, sleeper: 12, purse: [6, 16] as [number, number] };
/** how many apples fall, what one gives back, how long it lies there */
export const APPLE = { n: [3, 4] as [number, number], heal: 0.07, life: 45, r: 0.75 };
/** what lies in crates, pots and sacks: chance of coins, how many, chance of something for a trade */
export const LITTER = { coins: 0.4, purse: [1, 4] as [number, number], mat: 0.12 };
/** a candle on a post: how long its light goes with you and what it does, one after the other as they stand along the road */
export const CANDLE = { mins: 4, all: 5 };
export type Grace = 'move' | 'cool' | 'crit' | 'flask' | 'find';
export const GRACES: Record<Grace, number> = { move: 6, cool: 8, crit: 5, flask: 15, find: 20 };
/** a penny for the well: better finds until the evening */
export const WISH = { cost: 1, find: 5 };
/** ringing for supper brings them all: how many come each time, and how long until the next */
export const TOLL = { waves: [[['harvester', 4]], [['harvester', 3], ['levy', 2]], [['harvester', 2], ['levy', 2], ['binder', 1]]] as [('harvester' | 'levy' | 'binder' | 'birdscarer'), number][][], gap: 2.6, far: 11, most: 120 };
/** twelve in Kingsacre. After so many of them something better comes with it */
export const DOLLS = { all: 12, coins: 12, xp: 18, at: { 4: 2, 8: 3, 12: 4 } as Record<number, 2 | 3 | 4> };
/** the goose with the purse */
export const GOOSE = { speed: 5.5, turn: 5, see: 9, life: 22, coins: [55, 95] as [number, number], gem: 0.6, chance: 0.75, r: 0.55 };
export const DRAWINGS = 4, PAGES = 8;
/** what is behind brambles, boulders and trunks, and under water */
export const HIDES = ['bramble1', 'boulder1', 'log1', 'sunk1'];
