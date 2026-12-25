/** Who stands where in the Field. Every pack is a small question: who first, from where, with what? */
import type { LandId, PlaceId } from '../sim/land';
import { roadX } from '../sim/lands/kingsacre';
import { ADA, roadX as upX, SEAT } from '../sim/lands/upper';
import type { FoeKind } from './moves';
export type PackDef = { id: string; /** their level on the first day */ lvl: number; /** the West Fields if nothing is said */ land?: LandId; place: PlaceId | null; x: number; z: number; face?: number; foes: [FoeKind, number, number, number?][]; /** joins from this many days on */ later?: [number, FoeKind, number, number][]; /** one more for everybody who comes along with you */ more?: [FoeKind, number, number][] };
const N = Math.PI;
export const WEST_PACKS: PackDef[] = [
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
/** the same for the fields further up, and for the cellars under the chapel */
export const UPPER_PACKS: PackDef[] = [
  // sacks in front, and somebody quick between them
  { id: 'sixpenny', land: 'upper', lvl: 5, place: 'sixpenny', x: -21.4, z: 28, foes: [['sackman', -3.4, -0.6, 0.4], ['sackman', 2.6, 0.8, -0.6], ['harvester', -0.4, -1.8, 0.2], ['harvester', 5.4, -1.2, 0.8], ['sackman', -7.6, 1.2, 0.2]], later: [[1, 'levy', 0.4, 2.6], [2, 'binder', -1.4, 3.4]], more: [['harvester', -5.4, 2.2], ['levy', 4.2, 2.4], ['harvester', 5.6, 2.6]] },
  // him or his men first?
  { id: 'tithe', land: 'upper', lvl: 5, place: 'tithe', x: 37, z: 21.4, face: 0, foes: [['beadle', 0, 0.4, 0], ['levy', -3.0, 1.6, 0.1], ['levy', 3.0, 1.6, -0.1], ['levy', -5.4, 3.2, 0.2], ['levy', 5.4, 3.2, -0.2]], more: [['levy', -1.4, 4.4], ['sackman', 1.8, 5]] },
  // seven people on poles, four of them alive (sim/fight.ts decides which)
  { id: 'poppies', land: 'upper', lvl: 5, place: 'poppies', x: -37, z: -2, foes: [] },
  { id: 'twelve', land: 'upper', lvl: 5, place: null, x: 18.6, z: 6.4, foes: [['harvester', 0.2, -4.6, 1.5], ['harvester', 0, -2.3, 1.5], ['harvester', 0.3, 0, 1.5], ['harvester', 0.1, 2.3, 1.5], ['harvester', 0.4, 4.5, 1.5], ['birdscarer', 6.6, 1.2, 1.5]], later: [[1, 'binder', 5.6, -2.4]], more: [['levy', 2.4, -1.4], ['harvester', 2.2, 3.4], ['levy', -2, 1.2]] },
  // one big blow or many small ones?
  { id: 'marl', land: 'upper', lvl: 5, place: 'marl', x: 42, z: -9.4, foes: [['beetle', 0, 0, 2], ['beetle', 1.6, 1, 0.4], ['beetle', -1.4, 1.4, 5], ['beetle', 2.6, -1, 3], ['beetle', 0.8, 2.6, 1], ['beetle', -2.4, -0.8, 4], ['beetle', 3.6, 1.8, 2.4], ['beetle', -0.8, 3.6, 0]], later: [[1, 'beetle', 1.8, 4], [1, 'beetle', 4.2, 0.2]], more: [['beetle', -3.2, 2.6], ['beetle', 2.4, 4.8], ['beetle', -1.6, -2.2]] },
  { id: 'mill', land: 'upper', lvl: 6, place: 'mill', x: -35.5, z: -31.4, face: 0.5, foes: [['miller', 0, 0, 0.5]], later: [[1, 'sackman', -5, 3], [2, 'sackman', 3.8, -1.6]] },
  // who is tying them back up?
  { id: 'chapel', land: 'upper', lvl: 6, place: 'chapel', x: 31.6, z: -33, foes: [['binder', 0.6, -4.2, 0], ['harvester', -3.6, 0.6, 0.6], ['harvester', 3.4, 0.4, -0.4], ['harvester', -1.4, 2.6, 0.2], ['levy', 2, 2.4, 0], ['harvester', 6, -1.6, -0.8]], later: [[1, 'levy', -5.4, 2.6], [2, 'binder', 6, -4.4]], more: [['levy', 0.2, 4.2], ['harvester', -6, -1], ['levy', 4.6, 3.6]] },
  // everything at once
  { id: 'acregate', land: 'upper', lvl: 6, place: 'acregate', x: upX(-40), z: -40, face: 0, foes: [['levy', -1.8, 1.4, 0], ['levy', 1.8, 1.4, 0], ['sackman', 0, 0, 0], ['sackman', -4.2, -0.4, 0.2], ['birdscarer', 3.8, -4.4, 0], ['binder', -0.4, -4.6, 0]], later: [[1, 'levy', 4.4, 0.2], [2, 'birdscarer', -3.8, -3.2]], more: [['levy', 0.2, 3.4], ['harvester', -3.6, 2.8], ['harvester', 3.8, 2.6]] },
];
export const VAULT_PACKS: PackDef[] = [
  { id: 'cellar', land: 'vault', lvl: 6, place: 'cellar', x: -1.5, z: 8, foes: [['sackman', -2.6, 2.2, 0], ['sackman', 2.4, 2.4, 0], ['beetle', 0, -2.4, 1], ['beetle', 1.4, -3, 2], ['beetle', -1.6, -3.2, 4], ['beetle', 0.4, -4.2, 5]], more: [['beetle', -2.6, -4.4], ['beetle', 2.8, -4.2], ['levy', 0, 4.2]] },
  { id: 'bones', land: 'vault', lvl: 6, place: 'bones', x: -17.4, z: 9, foes: [['binder', -3.6, -1.8, 1.2], ['levy', 2.6, -0.8, 1.5], ['levy', 2.4, 1.6, 1.5], ['harvester', 0, 0.2, 1.4], ['harvester', -1.6, 2.2, 1.6]], later: [[1, 'levy', 0.6, -2.4]], more: [['harvester', 0.6, 3.2], ['levy', 3.4, 0.4], ['harvester', -4, 2.4]] },
  { id: 'store', land: 'vault', lvl: 6, place: 'store', x: 16.8, z: 9.4, foes: [['beetle', 0, 0, 1], ['beetle', 1.2, 0.8, 2], ['beetle', -1.1, 1, 3], ['beetle', 0.4, -1.4, 4], ['beetle', 2.6, -0.6, 5], ['beetle', -2.4, -0.4, 0], ['beetle', 1.8, 2.4, 1.6], ['beetle', -1.6, 2.6, 2.8], ['beetle', 3.4, 1.4, 4.4]], later: [[1, 'beetle', -3.4, 1.4], [1, 'beetle', 0.2, 3.6]], more: [['beetle', 4.2, 2.8], ['beetle', -3, 3.4], ['beetle', 2.6, -2.4]] },
  { id: 'queen', land: 'vault', lvl: 7, place: 'nave', x: -1.5, z: -9, face: 0, foes: [['queen', 0, -1.4, 0]] },
];
export const PACKS: PackDef[] = [...WEST_PACKS, ...UPPER_PACKS, ...VAULT_PACKS];
/** where the scarecrows hang, seen from the middle of the Red Piece */
export const POLES: [number, number, number][] = [[-6.4, -4.6, 0.6], [-1.6, -7.2, 0.1], [4.6, -4.4, -0.5], [-8.2, 2.6, 1.1], [-1.2, 0.2, 0.3], [5.6, 3.4, -0.8], [-3.6, 7, 0.4]];
/** Hob's straw figures and his rack of borrowed weapons, a few steps from the cart */
export const YARD = { x: 5.4, z: 40.4, r: 7.5, straw: [[4.4, 36.4], [7.0, 35.8], [9.4, 37.4]] as [number, number][], rack: [1.6, 38.4] as [number, number] };
export type HomeId = 'cart' | 'candles' | 'horse' | 'wayside' | 'ada' | 'hill' | 'stairs';
/** places to catch your breath. All of them fill the flasks, you get up at the last one you used, and from the map you can go back to any of them. up = where you stand then, by = only once this has been done */
/** how far in front of a bench you stand when you are about to sit down on it. The pose reaches back by the same length (poses/road.ts) */
export const PERCH = 0.5;
export const RESTS: { id: HomeId; land: LandId; x: number; z: number; r: number; up: [number, number]; by?: string; /** you sit down on it */ sit?: number }[] = [{ id: 'cart', land: 'kingsacre', x: -3.2, z: 37.6, r: 2.6, up: [1.8, -1] }, { id: 'candles', land: 'kingsacre', x: -37, z: -30.7, r: 2.4, up: [0, 2.2] }, { id: 'horse', land: 'horse', x: 0, z: -4.7, r: 2.0, up: [0.6, 1.5] }, { id: 'wayside', land: 'upper', x: upX(4) - 3.2, z: 3.4, r: 2.3, up: [1.4, 1.2] }, { id: 'ada', land: 'upper', x: ADA[0], z: ADA[1], r: 1.8, up: [1.5, 0.9], by: 'ada' }, { id: 'hill', land: 'upper', x: SEAT[0], z: SEAT[1], r: 1.7, up: [0.7, 0.9], sit: SEAT[2] }, { id: 'stairs', land: 'vault', x: -5, z: 20.6, r: 2.3, up: [1.5, 0.6] }];
export const HOMES = RESTS.map((r) => r.id);
