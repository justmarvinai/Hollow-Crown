/** Who stands where in the Field. Every pack is a small question: who first, from where, with what? */
import type { LandId, PlaceId } from '../sim/land';
import { roadX } from '../sim/lands/kingsacre';
import type { FoeKind } from './moves';
export type PackDef = { id: string; /** their level on the first day */ lvl: number; place: PlaceId | null; x: number; z: number; face?: number; foes: [FoeKind, number, number, number?][]; /** joins from this many days on */ later?: [number, FoeKind, number, number][]; /** one more for everybody who comes along with you */ more?: [FoeKind, number, number][] };
const N = Math.PI;
export const PACKS: PackDef[] = [
  // press: a few people cutting grass by the road
  { id: 'road', lvl: 1, place: null, x: 3.6, z: 20, foes: [['harvester', 0, 0, 1.4], ['harvester', 0.4, 2.3, 1.5], ['harvester', 0.1, -2.2, 1.4]], later: [[1, 'harvester', 1.6, 1], [2, 'levy', -2.4, 0]], more: [['harvester', 2.2, -1.2], ['levy', 2.4, 1.8], ['harvester', -2.2, 1.9]] },
  // a row of reapers, the wall behind them
  { id: 'barley', lvl: 2, place: 'barley', x: 29.4, z: 9.6, foes: [['harvester', 0.3, -4.4, 1.5], ['harvester', 0, -2.2, 1.5], ['harvester', 0.4, 2.4, 1.6], ['harvester', 0.1, 4.6, 1.5], ['harvester', 2.2, 0.2, 1.5]], later: [[1, 'binder', 5.5, 1], [2, 'harvester', 2.6, 5]], more: [['harvester', 2.4, -2.6], ['levy', 2.6, 2.6], ['harvester', -1.9, 1.2], ['levy', -2.1, -3.2], ['harvester', 0.2, 6.6], ['levy', 4.4, 0]] },
  // spears in front, stones from behind, bees everywhere
  { id: 'orchard', lvl: 2, place: 'orchard', x: -36, z: 7.4, foes: [['levy', 1.6, -1.2, 1.5], ['levy', 1.6, 1.4, 1.5], ['birdscarer', -9.2, 0.2, 1.5]], later: [[1, 'birdscarer', -8.4, 6.4], [2, 'levy', 2.6, 0]], more: [['levy', 3, 0.2], ['harvester', 0.2, 3.2], ['birdscarer', -7.4, 3.4]] },
  // nobody left standing stays down for long
  { id: 'candles', lvl: 3, place: 'candles', x: -36.6, z: -28, foes: [['harvester', 2.6, 1.6, 2.4], ['harvester', -2.2, 2.4, 3.4], ['harvester', 3, -1.6, 1.6], ['harvester', -3, -0.6, 4.4], ['binder', 0, -2, 0]], later: [[1, 'harvester', 0.4, 3.6], [2, 'levy', 4, 0.4]], more: [['harvester', -0.6, 4.6], ['levy', 2.4, 4], ['harvester', -4.6, 1], ['levy', 4.8, 0.2], ['harvester', -3.6, 4.2], ['harvester', 1, -4.2]] },
  { id: 'gate', lvl: 3, place: 'gate', x: roadX(-37), z: -37, face: 0, foes: [['levy', -1.7, 1.6, 0], ['levy', 1.7, 1.6, 0], ['levy', 0, 0.2, 0], ['birdscarer', -3.6, -4.2, 0.2], ['levy', 3.4, -1.2, 0]], later: [[1, 'birdscarer', 4.4, -4.4], [2, 'binder', 0, -4.8]], more: [['levy', -3.4, 0.4], ['harvester', 1.9, 3.6], ['levy', -1.8, 3.8], ['harvester', -3.4, 2.8], ['levy', 3.6, 1.2], ['harvester', 0.1, 5]] },
  // two slingers across the water
  { id: 'pond', lvl: 2, place: 'pond', x: -14.4, z: 25, foes: [['harvester', 0.6, 1.6, 3.2], ['harvester', -1.8, 0.8, 3.0], ['birdscarer', -14.6, -1.4, 1.2], ['birdscarer', -8.6, -3.4, 2.4]], later: [[1, 'harvester', 1.6, -0.6], [2, 'binder', -6, -4]], more: [['harvester', 2.8, -2], ['levy', 0.4, -1.4], ['harvester', 0.4, 3.6]] },
  { id: 'scarecrow', lvl: 3, place: 'barley', x: 42.5, z: 27, foes: [['harvester', -1.6, -2, N], ['harvester', 1.4, -2.4, N], ['levy', -3, 0.6, N], ['levy', 2.8, 0.4, N], ['binder', 0, 2.8, N]], later: [[1, 'harvester', 0, -3.4], [2, 'birdscarer', 4, 4]], more: [['harvester', 0, -5], ['levy', -1.2, 3.4], ['harvester', 3.2, -4.2], ['levy', -3.6, -3.6], ['harvester', 4.8, -1.2], ['harvester', -4.8, 2.6]] },
  // Wat, still at work
  { id: 'floor', lvl: 4, place: 'floor', x: 35, z: -26, face: 0, foes: [['thresher', 0, -1.2, 0.5]], later: [[1, 'harvester', 6, 2], [1, 'harvester', -6, 1], [2, 'birdscarer', 7.4, -6]] },
];
/** Hob's straw figures and his rack of borrowed weapons, a few steps from the cart */
export const YARD = { x: 5.4, z: 40.4, r: 7.5, straw: [[4.4, 36.4], [7.0, 35.8], [9.4, 37.4]] as [number, number][], rack: [1.6, 38.4] as [number, number] };
export type HomeId = 'cart' | 'candles' | 'horse';
/** places to catch your breath. All of them fill the flasks, and you get up at the last one you used. up = where you stand then */
export const RESTS: { id: HomeId; land: LandId; x: number; z: number; r: number; up: [number, number] }[] = [{ id: 'cart', land: 'kingsacre', x: -3.2, z: 37.6, r: 2.6, up: [1.8, -1] }, { id: 'candles', land: 'kingsacre', x: -37, z: -30.7, r: 2.4, up: [0, 2.2] }, { id: 'horse', land: 'horse', x: 0, z: -4.7, r: 2.0, up: [0.6, 1.5] }];
export const HOMES = RESTS.map((r) => r.id);
