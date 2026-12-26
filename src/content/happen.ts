/** Things that happen by themselves: the tithe on its way up the road, somebody who is still hiding, and the ones with a name who walk about. The rules are in sim/happen.ts, the words in text/happen.ts. */
import type { FoeKind, Habit } from './moves';
import type { DishId, MatId } from './trades';
import type { LandId } from '../sim/land';
import { roadX } from '../sim/lands/upper';

/** the wagon: how fast, when it sets out after you have come (seconds), where the pullers and their guards walk, seen from its middle. barn = where it goes, north = where it goes once there is no barn any more */
export const WAGON = {
  land: 'upper' as LandId, speed: 0.92, after: [35, 80] as [number, number], pull: [[-0.55, 3.0], [0.55, 3.05], [-0.6, 4.2], [0.6, 4.15], [-0.5, 5.4], [0.55, 5.35]] as [number, number][], guard: [[-2.1, 1.6], [2.1, 1.2], [0.2, -3.2]] as [number, number][], lvl: 5,
  barn: [...Array.from({ length: 13 }, (_, i) => [roadX(46 - i * 1.95), 46 - i * 1.95] as [number, number]), [roadX(21.4) + 3.4, 21.4], [13, 22.6], [22, 24.6], [30, 25.2], [35.4, 24.2], [37, 21.4], [37, 14.8]] as [number, number][],
  north: Array.from({ length: 32 }, (_, i) => [roadX(46 - i * 3), 46 - i * 3] as [number, number]),
  /** what is on it */ load: { coins: [38, 62] as [number, number], mats: [['sorrel', 3], ['ash', 3], ['iron', 3]] as [MatId, number][], items: 2 }, r: 2.3,
};
/** people who are still hiding. where = behind what, foes = who stands round it. Each of them only once, then they live in town */
export type RunnerId = 'bette' | 'joss' | 'hanne' | 'orrin';
export const RUNNERS: Record<RunnerId, { land: LandId; lvl: number; at: [number, number, number][]; foes: [FoeKind, number, number][]; gives: { coins?: number; item?: 2 | 3; food?: [DishId, number]; mats?: [MatId, number][] } }> = {
  bette: { land: 'kingsacre', lvl: 2, at: [[-27.6, 14.2, 0.6], [15.4, 29.6, -0.4]], foes: [['harvester', 2.4, 2.6], ['harvester', -2.6, 2.2], ['levy', 0.2, 3.8]], gives: { coins: 26 } },
  joss: { land: 'kingsacre', lvl: 3, at: [[16.8, -30.4, 0.2], [-12.4, -20.8, 0.9]], foes: [['harvester', 2.6, 2], ['levy', -2.4, 2.4], ['harvester', 0.4, 3.6], ['birdscarer', 5.4, 4.8]], gives: { item: 2 } },
  hanne: { land: 'upper', lvl: 5, at: [[-10.8, 14.6, 0.4], [14.2, -21.4, -0.2]], foes: [['sackman', 0.4, 3.4], ['harvester', -2.8, 2], ['harvester', 2.8, 2.2], ['levy', 2, 4.6]], gives: { mats: [['copper', 4], ['garlic', 3]] } },
  orrin: { land: 'upper', lvl: 6, at: [[-18.6, -36.4, 0.5], [52.4, -31.6, -0.6]], foes: [['levy', 2.4, 2.4], ['levy', -2.6, 2.2], ['sackman', 0, 3.8], ['birdscarer', -4.8, 5.2]], gives: { item: 3 } },
};
export const RUNNER_IDS = Object.keys(RUNNERS) as RunnerId[];
export const RUN_CHANCE = 0.75;
/** somebody with a name walks between these places. A new one every day */
export const ROAM: Partial<Record<LandId, { lvl: number; who: { id: string; kind: FoeKind; habits: Habit[] }[]; ways: [number, number][][] }>> = {
  kingsacre: { lvl: 4, who: [{ id: 'nan', kind: 'harvester', habits: ['quick'] }, { id: 'ebbe', kind: 'levy', habits: ['stubborn'] }, { id: 'tilde', kind: 'harvester', habits: ['bees'] }, { id: 'corporal', kind: 'levy', habits: ['loud'] }], ways: [[[-14, -4], [-10, 6], [-20, 12]], [[14, -8], [22, -14], [16, -22]], [[-24, -16], [-14, -26], [-6, -20]], [[14, 34], [26, 36], [20, 28]]] },
  upper: { lvl: 6, who: [{ id: 'piet', kind: 'sackman', habits: ['quick'] }, { id: 'griet', kind: 'harvester', habits: ['bees', 'quick'] }, { id: 'sergeant', kind: 'levy', habits: ['loud', 'stubborn'] }, { id: 'magpie', kind: 'scarecrow', habits: ['quick', 'loud'] }], ways: [[[-12, 12], [-20, 14], [-14, 4]], [[8, -16], [16, -20], [10, -26]], [[-16, -16], [-10, -30], [-20, -22]], [[14, 38], [24, 42], [30, 44]]] },
  wood: { lvl: 10, who: [{ id: 'clapper', kind: 'beater', habits: ['loud', 'quick'] }, { id: 'kersten', kind: 'poacher', habits: ['quick'] }, { id: 'widow', kind: 'poacher', habits: ['stubborn'] }, { id: 'treiber', kind: 'beater', habits: ['stubborn', 'loud'] }], ways: [[[22, 7], [14, 6], [6, 9]], [[0, 14], [-1, 24], [4, 30]], [[-22, 6], [-34, 5], [-40, 4]], [[2, -12], [4, -22], [6, -28]]] },
};
/** fields where nobody with a name has been seen before you know your way about */
export const ROAM_FROM = 3;
