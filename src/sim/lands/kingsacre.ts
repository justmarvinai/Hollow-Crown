/** Kingsacre: The Field. Its shape, paths, walls and planting, shared by rules, rendering and the map. */
import { hyp, fbm, noise, rng, ss } from '../math';
import { builder, lampsOf, solidsOf, trackMap, type Land, type Thing } from '../land';
import type { NodeKind, NodeSpot } from '../../content/trades';
import type { Nook, NookKind } from '../../content/wild';

const CASTLE: [number, number] = [60, -260];
export const roadX = (z: number) => 4.2 * Math.sin(z * 0.075 + 0.5) - 1.5 + 30 * ss(-60, -230, z);
export const roadD = (x: number, z: number) => Math.abs(x - roadX(z)) / Math.sqrt(1 + (0.315 * Math.cos(z * 0.075 + 0.5)) ** 2);

/** the six places. r = how close you must be for its name to appear */
const PLACES = {
  gate: { x: -3.5, z: -36, r: 10 }, floor: { x: 35, z: -26, r: 12 }, barley: { x: 38, z: 13, r: 15 }, orchard: { x: -39, z: 7.5, r: 14 }, pond: { x: -24, z: 32, r: 12.5 }, candles: { x: -37, z: -29, r: 11 },
};
const FLOOR = PLACES.floor, HILL = PLACES.candles, SCARE: [number, number] = [38.5, 12];

/** cart tracks leading off the road */
const TRACKS: [number, number][][] = [
  [[roadX(9), 9], [10, 8.2], [19, 9.8], [27, 8], [33, 10.2], SCARE], [[roadX(-14), -14], [6, -15.6], [15, -19], [24, -21.4], [30, -24]],
  [[roadX(14), 14], [-8, 13.2], [-18, 10], [-27, 9], [-33, 7.6]], [[roadX(31), 31], [-7, 31.6], [-12.5, 30.4]], [[roadX(-22), -22], [-13, -20.6], [-22, -24], [-31, -26.4]],
];
const trackD = trackMap(TRACKS, { x0: -70, z0: -58, w: 290, h: 236, s: 0.5 });
/** distance outside the stone threshing floor */
const floorD = (x: number, z: number) => hyp(x - FLOOR.x, z - FLOOR.z) - 8.2;
const wornD = (x: number, z: number) => Math.min(roadD(x, z), trackD(x, z) + 0.45, floorD(x, z) + 0.4, hyp(x - HILL.x, z - HILL.z) - 2.2);
/** below zero = water */
const pondD = (x: number, z: number) => (hyp((x + 25) / 10, (z - 32.5) / 6.4) - 1) * 6.4 + (noise(x * 0.35 + 7, z * 0.35) - 0.5) * 2.2;
const WATER = -0.95;
/** the jetty: you can walk out on it. Below zero = on its planks */
const JETTY = { x: -15.4, z: 31.2 }, deckD = (x: number, z: number) => Math.max(Math.abs(z - JETTY.z) - 0.62, Math.abs(x - JETTY.x + 0.9) - 1.7, x + 13);
/** the same as far as feet go: the jetty counts as land */
const waterD = (x: number, z: number) => Math.max(pondD(x, z), -deckD(x, z));

/** western edge of the barley */
const barleyEdge = (z: number) => 27.4 + 0.7 * Math.sin(z * 0.24) + (noise(z * 0.5, 3.3) - 0.5) * 1.5 + (noise(z * 1.7, 9.1) - 0.5) * 0.9;
const barleyTop = (x: number) => -8 + 0.8 * Math.sin(x * 0.3) + (noise(x * 0.5, 13.3) - 0.5) * 1.5;
const barley = (x: number, z: number) => x < 25 ? 0 : ss(barleyEdge(z) - 0.35, barleyEdge(z) + 0.75, x) * (1 - ss(84, 90, x)) * ss(barleyTop(x) - 0.4, barleyTop(x) + 0.7, z) * (1 - ss(62, 66, z)) * ss(0.75, 1.35, trackD(x, z)) * ss(2.6, 3.7, hyp(x - SCARE[0], z - SCARE[1]) + (noise(x, z) - 0.5));
/** crownwort grows where something bad happened */
const WORT: [number, number, number][] = [[HILL.x + 4, HILL.z + 3, 5.5], [FLOOR.x + 9.5, FLOOR.z - 5, 5], [12.5, -8.5, 4.4], [-20, 21.5, 3.6]];
const wort = (x: number, z: number) => { let m = 0; for (const [a, b, r] of WORT) { const d = hyp((x - a) * 0.85, z - b); if (d < r + 3) m = Math.max(m, ss(r, 1, d + (noise(x * 0.5 + 5, z * 0.5) - 0.5) * 4)); } return m; };

const rough = (x: number, z: number) => (fbm(x * 0.045 + 40, z * 0.045 + 40, 3) - 0.5) * 1.7 + (fbm(x * 0.22 + 9, z * 0.22 + 9, 2) - 0.5) * 0.24, FH = rough(FLOOR.x, FLOOR.z) + 0.1;
function terrain(x: number, z: number) {
  const r = hyp(x, z), pd = wornD(x, z); let h = rough(x, z);
  h -= 0.12 * (1 - ss(0.7, 1.9, pd)); const c = hyp(x - HILL.x, z - HILL.z); if (c < 15) h += 1.35 * ss(15, 3, c); const f = floorD(x, z); if (f < 6) h += (FH - h) * ss(6, 0.3, f);
  if (x > -46 && x < -5 && z > 15 && z < 52) { const w = pondD(x, z); if (w < 4.4) h += (Math.min(h, WATER - 0.16 * Math.max(0, Math.min(5, -w)) + 0.2 * Math.max(0, w)) - h) * ss(4.4, 0.2, w); }
  const far = ss(72, 215, r); h += far * (fbm(x * 0.011 + 70, z * 0.011 + 20, 3) - 0.42) * 34;
  const hill = ss(100, 24, hyp((x - CASTLE[0]) * 0.85, z - CASTLE[1])); return h * (1 - hill) + 30 * hill;
}
/** where feet stand: the ground, or the planks of the jetty */
const height = (x: number, z: number) => { const g = terrain(x, z), d = deckD(x, z); return d < 0.5 ? g + (Math.max(g, WATER + 0.47) - g) * ss(0.5, -0.05, d) : g; };

/** the apple trees stand in rows, more or less */
const appleAt = (i: number, j: number): [number, number] => [-50 + i * 6.3 + Math.sin(i * 5 + j * 3) * 0.6, -4.4 + j * 6.2 + Math.cos(i * 3 + j * 7) * 0.6];
/** what can be worked. Not all of it has something every day: see sim/wild.ts */
const N = (k: NodeKind, ...L: [number, number, number?][]): NodeSpot[] => L.map(([x, z, s], i) => ({ id: `${k}${i + 1}`, k, x, z, ry: (x * 1.7 + z) % 6.28, s: s ?? 1 }));
export const NODES: NodeSpot[] = [
  ...N('iron', [11.2, -7.9], [-23.4, -15.6], [-13.9, 5.1], [-15.2, -41.6], [13.7, 18.4], [18.1, 39.6], [-50.8, -21.6], [-15.4, 38.4]), ...N('copper', [-18.7, 21.8], [-38.4, 28.9], [57.6, -31.5], [-53.6, -41], [25.4, -41.6]), ...N('silver', [57.7, -16.8], [-54.2, 32.2], [-46.4, -41.4]), ...N('star', [58.2, 41.4], [-54.4, -13]),
  ...N('ash', [-19.6, -3.4], [-27.8, -11.2], [14.8, -13.4], [8.2, 30.2], [18.4, 33.8], [-25, -41.4], [16.6, -37.2], [9.4, 12]), ...N('oak', [-46.8, 36.8], [-42, 41.8], [16.2, -27], [-12.4, -13], [22.6, 37.4]), ...N('yew', [-34, -38.6], [-46.4, -30.6], [-22, 41.2]), ...N('thorn', [57.4, -37.4], [-54.4, 26.4], [23.6, -5.4]),
  ...N('sorrel', [20.6, 4.4], [6.4, -21.8], [-9.2, -17.8], [10.4, 5.2], [-16.4, 9], [-22.4, -4.6], [6.8, 34.6], [19.4, -21.6]), ...N('garlic', [19, -3.9], [-13.4, -7.4], [-19.9, -39.4], [15.6, 29.6], [-36.2, 40.8], [-47.8, 42], [13.8, -33.4]), ...N('borage', [-46.9, -1.4], [-40.8, 5], [-34, 17.6], [-53.4, 10.6], [24, 12.6], [-47.2, 17]), ...N('saffron', [-39.9, -35.7], [36.3, 14.4], [58.2, 10.2], [-28.2, -27.8]),
  { id: 'jetty', k: 'water', x: -17.2, z: 31.2, to: [-21.8, 32], deep: true }, { id: 'northbank', k: 'water', x: -29.6, z: 25, to: [-28.6, 28.6] }, { id: 'southbank', k: 'water', x: -25.6, z: 39.6, to: [-25.4, 35.8] }, { id: 'westbank', k: 'water', x: -35.9, z: 29.8, to: [-31.8, 31], deep: true },
];
const K = (k: NookKind, ...L: [number, number, (string | undefined)?][]): Nook[] => L.map(([x, z, gives], i) => ({ id: `${k}${i + 1}`, k, x, z, ry: (x + z * 1.3) % 6.28, ...(gives ? { gives } : {}) }));
export const NOOKS: Nook[] = [
  ...K('cock', [14.2, -17], [19.4, 13], [6.6, 14.6, 'draw1'], [-12.4, -24.8], [15.6, -42], [-9.8, 36.4], [22.4, 30.8]),
  ...[[0, 0], [0, 3], [1, 1], [1, 4], [2, 0], [2, 2], [2, 4], [3, 1], [3, 3], [3, 4]].map(([i, j], n): Nook => { const [x, z] = appleAt(i!, j!); return { id: `boughs${n + 1}`, k: 'boughs', x, z, r: 1.7 }; }),
  ...K('font', [6, -10.6], [-27.9, 21.6], [45.8, -37.6]), ...K('post', [1.4, -23.4], [-20.8, 14.4], [23, -18.8], [31.4, -3.4], [-43.6, -11.4]), { id: 'toll1', k: 'toll', x: -18.8, z: -29.4, ry: 0.4 }, { id: 'camp1', k: 'camp', x: -1.2, z: 41, ry: 0.5 }, { id: 'camp2', k: 'camp', x: -33.8, z: -28.2, ry: -0.6 },
  ...K('doll', [-55.2, -43.2], [59.2, -43], [54.6, 43.6], [-55.4, 43.8], [45.4, -42.8], [50.6, 20.4], [-45, -25.4], [-55.4, 15.2], [12.6, 42.8], [22.6, -26.6], [2.2, -43.2], [-33.2, 43.6]),
  ...K('page', [31.2, -35.2], [-13.6, 32.8], [23.2, -31.2, 'draw2'], [-44.6, -33.6], [40.2, 13.2], [-36, 4.4], [18.4, 26.4]), ...K('dig', [-45.6, 39.6], [8.4, -4.6], [-19, -11], [-33.4, -21.8]),
  { id: 'bramble1', k: 'bramble', x: 57.2, z: -11.3, r: 2.6, wall: [54.3, -11.3, 61.4, -11.3, 0.75] }, { id: 'log1', k: 'log', x: 53.7, z: -41.2, ry: 0.06, r: 2.6, wall: [53.6, -38.6, 53.9, -45, 0.6] }, { id: 'boulder1', k: 'boulder', x: -53.4, z: -31.6, r: 2.5, wall: [-53.9, -31.6, -52.9, -31.6, 0.95], chest: true, gives: 'draw3' }, { id: 'sunk1', k: 'sunk', x: -35.9, z: 35.4, to: [-32, 34.6], gives: 'draw4' },
  { id: 'page8', k: 'page', x: 58.6, z: -22.4, ry: 1 }, { id: 'lift1', k: 'lift', x: roadX(-45) + 1.9, z: -43.9, r: 1.9, need: 'gate', deed: 'gate' },
];
/** things that break. Nobody misses them */
const LITTER: ['crate' | 'pot' | 'sack', number, number][] = [
  ['crate', 30.6, -35.6], ['crate', 31.7, -36], ['sack', 30.4, -34.4], ['sack', 42, -35.2], ['pot', 28.2, -23.4], ['pot', 28.9, -22.7], ['pot', 41.2, -22.2], ['crate', 24.4, -31], ['crate', 26, -34.8], ['sack', 22.3, -33.8], ['pot', -9.2, -37.2], ['pot', -8.7, -38], ['crate', 5.6, -36.6], ['crate', 6.3, -35.4],
  ['crate', -35.2, 5.2], ['sack', -34.6, 4.6], ['pot', -47.4, 8.6], ['crate', -29.4, 6.6], ['crate', -13.2, 30], ['pot', -13.5, 29.1], ['crate', 19.2, 26.6], ['sack', 22.6, 25.2], ['sack', 21.6, 26.6], ['pot', -34.2, -32.8], ['pot', -39.8, -33.2], ['crate', -7.6, 41.2], ['sack', -7.4, 38], ['pot', 10.4, 2.4], ['pot', 11.2, 2.3],
];

const { PROPS, SOLIDS, put, run } = builder();
/** one chest near every place, opened once a day. ry = where it looks */
const CHESTS: Land['chests'] = [{ id: 'gate', x: 7.4, z: -36.4, ry: -1.3 }, { id: 'floor', x: 43.6, z: -36.4, ry: -0.3 }, { id: 'barley', x: 54.4, z: 6.2, ry: -1.4 }, { id: 'orchard', x: -53.2, z: 19.4, ry: 1.9 }, { id: 'pond', x: -30.6, z: 41.8, ry: 3.0 }, { id: 'candles', x: -31.4, z: -35.6, ry: -0.5 }];
/** things you can hit: they are part of the fight, so the rules place them */
const THINGS: Thing[] = [];
const W = ['wallA', 'wallB'], F = ['fenceA', 'fenceB', 'fenceA', 'fenceC'];
{ // ---- the edges: wall in the north, fences south and east, hedge in the west
  const gx = roadX(-45); put('gate', gx, -45.4, 0.03); SOLIDS.push({ x: gx - 2.75, z: -45.4, r: 0.8 }, { x: gx + 2.75, z: -45.4, r: 0.8 }); put('banner', gx - 3.9, -43.9, 0.2); put('banner', gx + 4.0, -43.9, -0.15);
  run(W, [[gx - 3.6, -45.3], [-24, -46], [-42, -45], [-59, -46]], 3, 0.34); run(W, [[gx + 3.6, -45.3], [14, -46], [30, -45.4], [62, -46]], 3, 0.34);
  run(F, [[-58, 45.6], [-30, 46], [roadX(45) - 2.2, 45.6]], 3, 0.16); run(F, [[roadX(45) + 2.2, 45.6], [27, 45.8], [61.5, 45.6]], 3, 0.16); run(F, [[61.6, -46], [61.8, 0], [61.6, 45.6]], 3, 0.16);
  for (let i = 0; i < 34; i++) { const z = -45 + i * 2.75; put(i % 3 ? 'bushA' : 'bushB', -57.8 + Math.sin(i * 2.1) * 0.7, z, i * 1.7, 1.25 + 0.3 * Math.sin(i * 3.3)); }
  // ---- the old tollgate
  put('cottage', gx + 11.5, -51.5, 0.06, 0.95); put('sign', roadX(-29) - 2.7, -28.6, 0.5, 1, 0.18); put('stook', 4.6, -40.8, 0, 1.2, 0.42); put('rock1', -13, -40, 1, 1.3, 0.65); put('oakB', -17.5, -37.5, 2, 1.1, 0.6); put('bushA', 9.5, -39, 0, 1.1, 0.7);
  run(W, [[-10.6, -31.6], [-9.4, -36.4]], 3, 0.34); run(['wallC'], [[4.6, -31.4], [3.2, -33.6]], 3, 0.34);
  // ---- the threshing floor, its barn and what lies around it
  put('barn', 37, -41, 0.04, 1); SOLIDS.push({ x: 32.6, z: -41, x2: 41.4, z2: -41, r: 3.4 }); put('cart', 25.2, -33.6, 0.5, 1.15); SOLIDS.push({ x: 24.4, z: -33.2, x2: 26.0, z2: -34.0, r: 0.85 });
  put('rick', 48.5, -30.5, 0.4, 1, 2.1); put('rick', 51.5, -25, 1.4, 0.85, 1.8); for (const [x, z, r] of [[27.4, -14.6, 0], [28.9, -15.4, 1], [44.6, -16.4, 2], [46, -17.4, 0.4], [24, -27.6, 2.2]] as const) put(r % 2 ? 'stook1' : 'stook', x, z, r, 1.25, 0.42);
  run(W, [[21.5, -45], [20.4, -37.4]], 3, 0.34); run(F, [[53.6, -38], [54.4, -20], [54, -11.5]], 3, 0.16); put('oakA', 55.5, -41.5, 1.2, 1.2, 0.72);
  // ---- Marsh's barley and the wall along it
  run(W, [[26.4, -9.6], [26.2, -1.5], [26.8, 4.6]], 3, 0.34); put('wallC', 26.7, 12.4, 1.62); run(W, [[27, 12.7], [27.4, 23]], 3, 0.34); run(['wallB', 'wallA'], [[27.2, 29], [26.8, 38], [27.2, 45.6]], 3, 0.34); put('scarecrow', SCARE[0], SCARE[1], -0.5, 1.15, 0.2);
  put('stook', 23.8, 20, 0, 1.25, 0.42); put('stook1', 25, 21.4, 1, 1.2, 0.42); put('stook', 24, 27.4, 2, 1.25, 0.42); put('stook1', 24.4, 1.4, 1, 1.25, 0.42); put('stook', 23.2, -0.2, 3, 1.2, 0.42); put('cart', 20.4, 24.6, 2.5, 1.15); SOLIDS.push({ x: 19.6, z: 24.1, x2: 21.3, z2: 25.1, r: 0.85 });
  // ---- Penny Orchard
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const [x, z] = appleAt(i, j); if ((i === 3 && j === 2) || (i === 1 && j === 3)) continue; put('apple', x, z, i * 1.3 + j * 2.1, 0.92 + 0.16 * Math.abs(Math.sin(i * 7 + j)), 0.34); }
  run(F, [[-25.4, -7.6], [-25.2, 4.8]], 3, 0.16); run(F, [[-25.4, 13.4], [-26, 23.6]], 3, 0.16); run(F, [[-55, -9], [-41, -9.4]], 3, 0.16); run(F, [[-35.2, -9.2], [-25.4, -7.6]], 3, 0.16); put('ladder', -36.2, 3.2, 0.7, 1);
  for (const [x, z] of [[-33.6, 1.4], [-33.9, 13.2], [-46.8, 1.2], [-40.6, 10.8], [-46.6, 14.4]] as const) THINGS.push({ kind: 'hive', x, z });
  // ---- the pond
  put('oakB', -38, 38.5, 1, 1.2, 0.62); put('rock2', -13.6, 36.4, 2, 1.3, 0.65); put('rock0', -12.4, 35, 1, 0.9, 0.4); put('jetty', JETTY.x, JETTY.z, Math.PI / 2, 1); put('bushB', -33.6, 24.8, 2, 1.1, 0.8); put('bushA', -14, 41.4, 0, 1.1, 0.7); put('rock1', -36.4, 30.8, 2, 1, 0.5);
  // ---- Three Candles
  put('shrine', -37, -32.4, 0, 1.3, 0.75); put('oakA', -42.4, -35.4, 0.4, 1.35, 0.8); for (let i = 0; i < 6; i++) { const a = -2.2 + i * 0.86 + (i > 2 ? 0.5 : 0); put('menhir' + (i % 2), -37 + Math.sin(a) * 7, -29 + Math.cos(a) * 6.4, a + 0.4, 0.9 + 0.2 * Math.sin(i * 4), 0.42); } put('rock1', -48.5, -24, 0.2, 1.4, 0.7); put('bushB', -50, -38, 2, 1.2, 0.9); put('bushA', -29, -38, 1, 1.1, 0.7);
  // ---- along the road and in the open
  for (const [x, z, a] of [[2.6, 41.6, 2.2], [roadX(-31) + 3.4, -31, 2.9], [29.6, -33.4, 0.6], [roadX(8) + 3.1, 8, 3]] as const) put('lamp', x, z, a, 1, 0.14); put('brazier', -7.4, -38.6, 0, 1, 0.36);
  put('cart', -4.8, 39.4, 0.9, 1.15); PROPS[PROPS.length - 1]!.own = 'hobcart'; SOLIDS.push({ x: -5.4, z: 38.9, x2: -4.2, z2: 40, r: 0.85 }); put('sign', roadX(11.6) - 2.6, 11.4, -0.3, 1, 0.18);
  for (const [k, x, z, ry, s, r] of [['oakA', -15.5, -9.5, 0.4, 1.25, 0.75], ['oakB', 13.5, 31.5, 2, 1.15, 0.6], ['oakB', 12, -31.5, 1, 1.05, 0.6], ['oakA', 17, -5.6, 2.6, 1.05, 0.65], ['oakB', -50, 40, 3, 1.2, 0.62], ['rock1', -11.4, 2.6, 1, 1.5, 0.75], ['rock0', -10, 3.9, 0.3, 0.9, 0.4], ['rock2', -21, -13.6, 2, 1.7, 0.85], ['rock0', 8.9, -9.2, 2, 1.1, 0.5], ['rock2', 11.6, 16.6, 0.7, 1.2, 0.6], ['rock1', 15.8, 38, 0.2, 1.2, 0.58], ['rock0', -16.6, 20.2, 1, 1, 0.45], ['bushA', -8.6, 21, 1, 1, 0.7], ['bushB', 10.2, 23.6, 2, 0.95, 0.75], ['bushA', 21, -12, 0, 1, 0.7], ['bushB', -22.6, -36.6, 2, 1.2, 0.9], ['bushA', 18.6, 15.6, 0, 0.8, 0.55], ['bushA', -12.6, -29, 0.6, 0.9, 0.6]] as const) put(k, x, z, ry, s, r);
  put('wallC', -9.6, -4.4, 0.5, 0.8); SOLIDS.push({ x: -10.6, z: -3.85, x2: -8.6, z2: -4.95, r: 0.34 }); run(['wallA', 'wallC'], [[7.4, 1.6], [12.8, 0.2]], 3, 0.34); run(['wallC', 'wallB'], [[-12.4, 26.4], [-7.6, 24.8]], 3, 0.34); run(['wallB'], [[8, -24.6], [10.8, -26]], 3, 0.34);
  for (const [x, z] of [[-27.6, 13.4], [-28.8, 14.6], [-26.9, 15], [26.2, -30.2], [27.6, -31], [42.6, -19.4], [6.6, -3.2], [7.8, -3.9], [2.6, -37.2], [3.6, -38.2], [21.4, 6.4], [-9.6, 17.6], [-31, -21.4]] as const) THINGS.push({ kind: 'barrel', x, z });
  for (const [k, x, z] of LITTER) THINGS.push({ kind: k, x, z });
  for (const c of CHESTS) SOLIDS.push({ x: c.x, z: c.z, r: 0.5 }); SOLIDS.push(...solidsOf(NODES, NOOKS));
  // worn flagstones, thickest where most feet have passed, and the threshing floor laid in rings
  { const r = rng(12); for (let i = 0; i < 172; i++) { const z = -44.4 + i * 0.52, keep = 0.5 + 0.5 * Math.sin(z * 0.31 + 1.1), n = 1 + Math.floor(r() * 1.6 + keep * 1.2); for (let j = 0; j < n; j++) if (r() < 0.25 + 0.6 * keep) put(`flag${Math.floor(r() * 3)}`, roadX(z) + (j - (n - 1) / 2) * 0.68 + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.35, r() * 6.28, 0.62 + 0.42 * r()); }
    for (let k = 0; k < 9; k++) { const R = 0.35 + k * 0.93, n = Math.max(1, Math.round((R * 6.283) / 1.02)); for (let j = 0; j < n; j++) if (r() < 1.12 - k * 0.055) { const a = (j / n) * 6.283 + k * 0.7; put(`flag${Math.floor(r() * 3)}`, FLOOR.x + Math.sin(a) * R, FLOOR.z + Math.cos(a) * R, a + r() * 0.5, 0.95 + 0.16 * r()); } } }
  // ---- beyond the edges: only to be looked at
  for (const [x, z, s] of [[-68, -34, 1.4], [-66, 12, 1.5], [-78, -8, 1.3], [-24, -62, 1.5], [16, -66, 1.2], [44, -58, 1.3], [-62, 58, 1.4], [6, 60, 1.4], [96, -10, 1.6], [92, 26, 1.4], [-90, -50, 1.8], [-10, -98, 1.7], [58, -92, 1.6], [100, -60, 1.8], [-34, 56, 1.3], [34, 62, 1.4]] as const) put(Math.abs(x + z) % 3 < 1.5 ? 'oakA' : 'oakB', x, z, x, s);
  for (const [x, z, s] of [[-14, -54, 1], [-10.5, -55.5, 1.15], [-7.6, -57, 0.95], [19, -55, 1.1], [22.2, -57, 1], [48, -78, 1.3], [52, -80, 1.2], [-70, -100, 1.5], [-66, -103, 1.4]] as const) put('poplar', x, z, x, s);
  put('windmill', -58, -125, 0.5, 1.3); put('cottage', 36, -74, -0.4, 1.2); put('cottage', -38, -70, 0.5, 1.2); put('castle', CASTLE[0], CASTLE[1], 0, 1.5);
}

/** flowers keep to their own corners: corn marigolds in the west, poppies in the east, daisies under the apple trees, clary on the hill */
const orch = (x: number, z: number) => ss(17, 9, hyp(x + 40, z - 7.5)), east = (x: number) => ss(6, 22, x);
const DRIFTS: Land['drifts'] = [
  ['corn', 6.5, 0.1, 60, 0.47, 0.6, 1.5, 1.5, (x) => 0.12 + 0.88 * (1 - east(x))], ['daisy', 6, 0.13, 80, 0.5, 0.62, 1.35, 1.45], ['daisy', 7, 0.2, 380, 0.4, 0.55, 1.35, 1.35, orch], ['butter', 3.4, 0.12, 97, 0.48, 0.64, 1.3, 1.5], ['butter', 5, 0.16, 297, 0.4, 0.55, 1.3, 1.5, (x, z) => (x > -46 && x < 2 && z > 12 && z < 58 ? ss(6, 1, pondD(x, z)) : 0)], ['parsley', 1.0, 0.1, 120, 0.5, 0.66, 2.3, 1.05],
  ['parsley', 1.6, 0.14, 420, 0.4, 0.6, 2.3, 1.05, orch], ['clary', 2.6, 0.12, 140, 0.53, 0.66, 2.0, 1.4], ['clary', 5, 0.15, 340, 0.42, 0.58, 2.0, 1.4, (x, z) => ss(16, 8, hyp(x + 37, z + 29))], ['poppy', 6.5, 0.15, 160, 0.42, 0.6, 1.5, 1.5, (x) => east(x) * 0.95 + 0.05],
];
export const KINGSACRE: Land = {
  id: 'kingsacre', peace: false, inside: false, levels: [1, 5], stern: [1.05, 1.1], bounds: { x0: -56, x1: 60, z0: -44, z1: 44.6 }, map: { x0: -66, x1: 70, z0: -56, z1: 54 }, start: [-1.2, 36.5, Math.PI], lamps: lampsOf([...PROPS, ...NOOKS.filter((n) => n.k === 'camp').map((n) => ({ k: 'camp', x: n.x, z: n.z, ry: 0 }))], height), fine: [-80, 84, -68, 64], far: { at: [2, 0], r: [66, 100] }, castle: CASTLE,
  places: PLACES, chests: CHESTS, things: THINGS, props: PROPS, solids: SOLIDS, height, terrain, wornD, stoneD: floorD, barley, wort, pondD: waterD, water: WATER, pond: [-38, -12, 23, 42], drifts: DRIFTS, nodes: NODES, nooks: NOOKS,
  herds: { hares: [[12, -26], [-14, -31], [-14, 24], [48, 2], [-49, -20], [14, 25]], crows: [[36, 8], [24, -12], [-9, 9]], sheep: [[-46, -20, 5], [-12, -20, 3]], hens: [[29.5, -35.6, 3], [20.4, 28.6, 3]] },
  gates: [{ id: 'south', to: 'cross', at: 'north', x: roadX(44), z: 44.6, r: 2.1, out: [0, 1], spawn: [roadX(41.6), 41.6, Math.PI] }, { id: 'north', to: 'upper', at: 'south', x: roadX(-44), z: -44, r: 2.1, out: [0, -1], spawn: [roadX(-41.4), -41.4, 0] }],
  shuts: [{ id: 'pole', k: 'pole', x: roadX(-45), z: -44.7, ry: 0, wall: [roadX(-45) - 2.2, -44.7, roadX(-45) + 2.2, -44.7, 0.22], by: 'gate' }],
};
