/** The page of everybody you have met: in what order, and what it takes to know somebody. The words are in content/text/met.ts. */
import type { FoeKind } from './moves';
import { FOES } from './moves';
import type { FolkId } from './town';

export const MET_WEST: FoeKind[] = ['harvester', 'levy', 'birdscarer', 'binder', 'sackman', 'scarecrow', 'beetle', 'thresher', 'beadle', 'miller', 'queen', 'reeve'];
export const MET_WOOD: FoeKind[] = ['hound', 'boar', 'stag', 'beater', 'poacher', 'berner', 'gaffer', 'twelve', 'thrale', 'huntmaster'];
export const MET_KINDS: FoeKind[] = [...MET_WEST, ...MET_WOOD];
/** the order on the page, and on the sheet of portraits right after the enemies */
export const MET_FOLK: FolkId[] = ['crewe', 'harm', 'nell', 'grete', 'jost', 'gerrit', 'alys', 'ansel', 'berta', 'rolf', 'peck', 'clem', 'sib', 'edda', 'tam', 'ada', 'lene', 'ilse', 'bram', 'bette', 'joss', 'hanne', 'orrin', 'hob', 'maud', 'perrin'];
/** how many of a kind you put down until you know what helps, and until you know them well enough to hit them where it counts. Big ones are watched from the first moment, and three times is enough. more = how much harder you hit then */
export const KNOWN = { helps: 5, well: 25, big: { helps: 0, well: 3 }, more: 0.05 } as const;
/** those who are only fought in turns have nothing to count */
export const duelOnly = (k: FoeKind) => k === 'reeve' || k === 'huntmaster';
export const needs = (k: FoeKind) => (FOES[k].elite ? KNOWN.big : KNOWN);
