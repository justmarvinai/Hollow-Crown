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
/** the forest: everything on four legs, and the people who set it on you */
export const HART_PACKS: PackDef[] = [
  // the first ones, on the ride, where you can see them coming
  { id: 'eastride', land: 'wood', lvl: 9, place: null, x: 30, z: 9, foes: [['hound', -1.6, -1.8, 1.6], ['hound', 0.4, -3.4, 1.4], ['hound', -3.4, -3.6, 1.7]], later: [[1, 'beater', -5.6, -2.6]], more: [['hound', 2.4, -2.4], ['beater', -5.8, -4]] },
  // somebody sits in the tree they are looking at
  { id: 'hollow', land: 'wood', lvl: 9, place: 'hollow', x: 44, z: -26, foes: [['hound', -2.2, 0.4, 2.7], ['hound', 0.2, 1.4, 3.1], ['hound', 2.3, 0.3, 3.6], ['beater', 5.4, 3.4, -2.2]], later: [[1, 'hound', -3.8, 2.8]], more: [['hound', 3.8, 2.4], ['beater', -5.6, 3.8]] },
  // him, or what he lets go?
  { id: 'kennels', land: 'wood', lvl: 10, place: 'kennels', x: 11, z: 38, face: 0, foes: [['berner', 0, -1.4, 0], ['hound', -2.8, 0.6, 0.2], ['hound', 2.8, 0.6, -0.2]], more: [['hound', 0.2, 2.2], ['beater', -4.8, -0.4]] },
  // from which side? From all of them
  { id: 'kingoak', land: 'wood', lvl: 10, place: 'kingoak', x: 0, z: 3, face: 0, foes: [['stag', -4.4, 0.8, 0.8], ['beater', 4.6, -1.4, -0.6], ['hound', 2.4, 2.6, -0.4], ['hound', 5.4, 2.4, -1], ['beater', -5.4, -2, 0.8]], later: [[1, 'boar', 0.4, 5]], more: [['hound', 0.2, 4.2], ['hound', -2.4, 4.4], ['stag', 1.4, 7]] },
  // three bows, and wire between you and them
  { id: 'pits', land: 'wood', lvl: 10, place: 'pits', x: 8, z: -37, foes: [['poacher', -4.6, -7.4, 0.5], ['poacher', 7.4, -3.4, -0.4], ['poacher', 9.6, -5.6, -0.8], ['hound', 0.2, 3.6, 0.4], ['hound', 4.4, 3.4, -0.2]], later: [[1, 'poacher', -8, -1.4]], more: [['hound', 6, 5.6], ['poacher', 10.4, 1.4]] },
  // which tree is he going to hit?
  { id: 'gaffer', land: 'wood', lvl: 11, place: 'wallow', x: -45, z: 36, face: 0.4, foes: [['gaffer', 0, 0, 0.5]], later: [[1, 'boar', 5.4, 2.6], [2, 'boar', -5, 3.6]] },
  { id: 'westride', land: 'wood', lvl: 11, place: null, x: -46.4, z: 5.4, foes: [['boar', -1.8, -1.2, 1.7], ['boar', -2.2, 2.2, 1.4], ['beater', -6.4, 0.6, 1.5]], later: [[1, 'beater', -7, 3]], more: [['boar', 1, 0.6], ['hound', 0.4, -1.6], ['hound', 0.9, 2.4]] },
  // he shines, and so does the ground in front of him
  { id: 'pointer', land: 'wood', lvl: 11, place: 'beechhall', x: -44.4, z: -27.6, face: 0.6, foes: [['twelve', 0, 0, 0.6]], later: [[1, 'stag', 5.2, 4.4], [2, 'stag', -4.6, 4.8]] },
  // the way down, with somebody on guard
  { id: 'settmouth', land: 'wood', lvl: 11, place: 'settmouth', x: -73, z: 8, foes: [['poacher', -2.6, -1.2, 1.2], ['poacher', 1.4, 5.2, 1.8], ['hound', 2, 0.4, 1.4], ['hound', 1.6, 2.6, 1.6]], later: [[1, 'poacher', -4.2, 3.4]], more: [['hound', 3.6, 1.4], ['poacher', -1.8, 6]] },
  // everything at once
  { id: 'standgate', land: 'wood', lvl: 12, place: 'standgate', x: -75.4, z: -45, face: 0, foes: [['stag', 0, 0.4, 0], ['beater', -3.6, -2.4, 0.2], ['beater', 3.4, -2.6, -0.2], ['poacher', -1.6, -4.4, 0], ['hound', -2.6, 2.6, 0.2], ['hound', 2.6, 2.6, -0.2]], later: [[1, 'boar', 0.2, 3.8]], more: [['hound', 0, 4.4], ['poacher', 2, -4.6], ['stag', -5, 0.6]] },
];
export const SETT_PACKS: PackDef[] = [
  { id: 'commons', land: 'sett', lvl: 11, place: 'commons', x: -3, z: 15, foes: [['poacher', -3.2, 2.4, 0.6], ['poacher', 4.6, 0.2, -0.4], ['hound', -1.6, 0.2, 0], ['hound', 0.8, 0.6, 0]], later: [[1, 'poacher', 9.4, 0.8]], more: [['hound', -0.4, 1.6], ['poacher', 7.6, 1.2]] },
  // it was locked in to be fattened, and now it isn't locked in any more
  { id: 'larder', land: 'sett', lvl: 11, place: 'larder', x: -21, z: 7.4, foes: [['boar', -1.2, -0.6, 1.4], ['poacher', 2.4, -1.6, 1.6], ['hound', 1, 1.6, 1.5]], later: [[1, 'hound', -2.6, 2.2]], more: [['hound', 2.6, 0.6], ['boar', -3, 1.4]] },
  // four of them practise, and here you come
  { id: 'run', land: 'sett', lvl: 12, place: 'run', x: 13, z: 8, foes: [['poacher', -2.8, -2.2, 0.2], ['poacher', 0.4, -2.6, 0], ['poacher', 3.6, -2, -0.2], ['poacher', 5, 1.8, -0.9]], later: [[1, 'hound', 0.6, 2.6]], more: [['hound', -1.4, 0.6], ['hound', 2.2, 1.2], ['poacher', -4.6, 1.4]] },
  { id: 'thrale', land: 'sett', lvl: 12, place: 'round', x: -2, z: -9, face: 0, foes: [['thrale', 0, -1.6, 0]], later: [[1, 'hound', -4, 2], [2, 'hound', 4, 2]] },
];
export const PACKS: PackDef[] = [...WEST_PACKS, ...UPPER_PACKS, ...VAULT_PACKS, ...HART_PACKS, ...SETT_PACKS];
/** where the scarecrows hang, seen from the middle of the Red Piece */
export const POLES: [number, number, number][] = [[-6.4, -4.6, 0.6], [-1.6, -7.2, 0.1], [4.6, -4.4, -0.5], [-8.2, 2.6, 1.1], [-1.2, 0.2, 0.3], [5.6, 3.4, -0.8], [-3.6, 7, 0.4]];
/** Hob's straw figures and his rack of borrowed weapons, a few steps from the cart */
export const YARD = { x: 5.4, z: 40.4, r: 7.5, straw: [[4.4, 36.4], [7.0, 35.8], [9.4, 37.4]] as [number, number][], rack: [1.6, 38.4] as [number, number] };
export type HomeId = 'cart' | 'candles' | 'horse' | 'wayside' | 'ada' | 'hill' | 'stairs' | 'hearth' | 'kingoak' | 'bunks';
/** places to catch your breath. All of them fill the flasks, you get up at the last one you used, and from the map you can go back to any of them. up = where you stand then, by = only once this has been done */
/** how far in front of a bench you stand when you are about to sit down on it. The pose reaches back by the same length (poses/road.ts) */
export const PERCH = 0.5;
export const RESTS: { id: HomeId; land: LandId; x: number; z: number; r: number; up: [number, number]; by?: string; /** you sit down on it */ sit?: number }[] = [{ id: 'cart', land: 'kingsacre', x: -3.2, z: 37.6, r: 2.6, up: [1.8, -1] }, { id: 'candles', land: 'kingsacre', x: -37, z: -30.7, r: 2.4, up: [0, 2.2] }, { id: 'horse', land: 'horse', x: 0, z: -4.7, r: 2.0, up: [0.6, 1.5] }, { id: 'wayside', land: 'upper', x: upX(4) - 3.2, z: 3.4, r: 2.3, up: [1.4, 1.2] }, { id: 'ada', land: 'upper', x: ADA[0], z: ADA[1], r: 1.8, up: [1.5, 0.9], by: 'ada' }, { id: 'hill', land: 'upper', x: SEAT[0], z: SEAT[1], r: 1.7, up: [0.7, 0.9], sit: SEAT[2] }, { id: 'stairs', land: 'vault', x: -5, z: 20.6, r: 2.3, up: [1.5, 0.6] },
  { id: 'hearth', land: 'wood', x: 46.6, z: 32.4, r: 2.3, up: [1.3, 0.9] }, { id: 'kingoak', land: 'wood', x: 0, z: -2, r: 1.7, up: [0, 1.4] }, { id: 'bunks', land: 'sett', x: 0.7, z: 26.3, r: 1.9, up: [-0.9, -0.7] }];
export const HOMES = RESTS.map((r) => r.id);
