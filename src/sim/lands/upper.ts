/** The Upper Fields: behind the Old Tollgate the road goes on north to the Long Acre. West of it a village, a fallow full of poppies and a mill on a hill, east of it the tithe barn, a marl pit and a chapel. Houses stand on the north side of everything, so you always see their fronts. */
import { hyp, fbm, noise, rng, ss } from '../math';
import { builder, lampsOf, solidsOf, trackMap, type Land, type Thing } from '../land';
import type { NodeKind, NodeSpot } from '../../content/trades';
import type { Nook, NookKind } from '../../content/wild';

const CASTLE: [number, number] = [46, -236];
export const roadX = (z: number) => 5.5 * Math.sin(z * 0.066 - 0.2) + 1.5 + 26 * ss(-60, -210, z);
const roadD = (x: number, z: number) => Math.abs(x - roadX(z)) / Math.sqrt(1 + (0.363 * Math.cos(z * 0.066 - 0.2)) ** 2);

const PLACES = {
  sixpenny: { x: -29, z: 28, r: 15 }, tithe: { x: 36, z: 24, r: 15 }, poppies: { x: -37, z: -2, r: 13 }, marl: { x: 41, z: -11, r: 12 }, mill: { x: -35, z: -31, r: 12 }, chapel: { x: 32, z: -33, r: 12 }, acregate: { x: roadX(-42), z: -41, r: 9 },
};
const HILL = { x: -35.5, z: -32 }, PIT = { x: 41, z: -11 };
/** the mill, the barn, the chapel: where they stand and how much room they take */
export const MILL: [number, number] = [-36, -41], BARN: [number, number] = [37, 11], CHAPEL: [number, number] = [30, -42.6], STAIRS: [number, number] = [41.6, -39.4];
/** the bench on the hill, and the one next to Ada's door */
export const SEAT: [number, number, number] = [-26.6, -24.4, 0.75], ADA: [number, number] = [-37.4, 23.1];
const TRACKS: [number, number][][] = [
  [[roadX(31), 31], [-1, 31.4], [-11, 28.6], [-22, 28], [-34, 28.8], [-46, 29.4]], [[roadX(21), 21], [13, 22.6], [22, 24.6], [30, 24.8], [44, 24]], [[36, 24.8], [36.8, 20], [37, 16.4]],
  [[roadX(-2), -2], [-8, -0.8], [-17, -2.6], [-25, -2.2]], [[roadX(-9), -9], [8, -8.4], [18, -8.8], [27, -9.4], [34, -10]], [[roadX(-23), -23], [-13, -24], [-21, -26.6], [-28, -28], [-33, -30.6], [-36, -36.4]],
  [[roadX(-31), -31], [7, -31.4], [16, -32.4], [24, -33], [31, -34.4]], [[31, -34.4], [37, -35.4], [STAIRS[0], -36.6]],
];
const trackD = trackMap(TRACKS, { x0: -72, z0: -60, w: 290, h: 242, s: 0.5 });
/** the yard in front of the barn is stamped hard, and so is the top of the mill hill */
const yardD = (x: number, z: number) => hyp((x - 37) / 1.35, z - 23.4) - 6.4, topD = (x: number, z: number) => hyp(x - HILL.x, z - HILL.z) - 6.2;
const wornD = (x: number, z: number) => Math.min(roadD(x, z), trackD(x, z) + 0.45, yardD(x, z) + 0.5 + noise(x * 0.4, z * 0.4) * 1.2, topD(x, z) + 0.6 + noise(x * 0.5, z * 0.5) * 1.6);
/** water at the bottom of the pit */
const WATER = -2.95, pondD = (x: number, z: number) => (hyp((x - 45.4) / 5.4, (z + 15.2) / 3.5) - 1) * 3.5 + (noise(x * 0.4 + 3, z * 0.4) - 0.5) * 1.1;

/** Twelve Acres: barley between the road and the pit, and the last of it behind the wall in the north */
const twelve = (x: number, z: number) => { const e = (noise(z * 0.5 + 3, 1.3) - 0.5) * 1.6 + (noise(z * 1.6, 7.1) - 0.5) * 0.8, f = (noise(x * 0.5, 5.3) - 0.5) * 1.6; return ss(10.4 + e - 0.4, 11 + e + 0.7, x) * (1 - ss(26.6 + e, 27.8 + e, x)) * ss(-5.8 + f - 0.4, -5.8 + f + 0.7, z) * (1 - ss(17.4 + f, 18.6 + f, z)); };
const acre = (x: number, z: number) => ss(-49.4, -50.6, z) * ss(-72, -66, x) * (1 - ss(70, 78, x)) * ss(1.7, 2.8, roadD(x, z)) * ss(-96, -84, z);
const barley = (x: number, z: number) => Math.max(twelve(x, z) * ss(0.9, 1.6, trackD(x, z)), acre(x, z));
const WORT: [number, number, number][] = [[45.4, 17.4, 4.6], [-42.6, -36.6, 5], [25.4, -37.6, 4.8], [roadX(-45) - 6, -44, 5.4], [roadX(-45) + 6.4, -44.6, 5], [-45.6, 23.2, 3.4]];
const wort = (x: number, z: number) => { let m = 0; for (const [a, b, r] of WORT) { const d = hyp((x - a) * 0.85, z - b); if (d < r + 3) m = Math.max(m, ss(r, 1, d + (noise(x * 0.5 + 5, z * 0.5) - 0.5) * 4)); } return m; };

const rough = (x: number, z: number) => (fbm(x * 0.045 + 140, z * 0.045 + 90, 3) - 0.5) * 1.8 + (fbm(x * 0.22 + 19, z * 0.22 + 29, 2) - 0.5) * 0.24, flatAt = (F: number, d: number, h: number) => h + (F - h) * ss(6, 0.2, d), YARD = rough(37, 20), LANE = rough(-30, 28);
/** the hill the mill stands on: a flat top, a long way up from the south-east and steep in the north */
const hill = (x: number, z: number) => { const d = hyp(x - HILL.x, (z - HILL.z) * (z < HILL.z ? 1 : 0.92)); return 5.4 * ss(23, 8.4, d + (noise(x * 0.12 + 4, z * 0.12) - 0.5) * 3); };
/** the pit: down a ramp from the west, walls of marl on the other sides. Nobody walks up those */
const rampAt = (a: number) => ss(-0.35, -0.95, Math.cos(a)), rim = (x: number, z: number, a: number) => 10.6 + 1.2 * Math.sin(a * 3 + 1) + (noise(x * 0.3, z * 0.3) - 0.5) * 1.6;
const pit = (x: number, z: number) => { const dx = x - PIT.x, dz = z - PIT.z, a = Math.atan2(dz, dx), west = rampAt(a), edge = rim(x, z, a), d = hyp(dx, dz * 1.05); return 2.7 * ss(edge + 0.9 + west * 1.2, edge - 1.5 - west * 7.4, d); };
function height(x: number, z: number) {
  const r = hyp(x, z); let h = rough(x, z); h = flatAt(YARD, hyp(Math.max(0, Math.abs(x - 37) - 11), Math.max(0, Math.abs(z - 16) - 12)), h); h = flatAt(LANE, hyp(Math.max(0, Math.abs(x + 31) - 17), Math.max(0, Math.abs(z - 24.6) - 7)), h); h -= 0.12 * (1 - ss(0.7, 1.9, wornD(x, z)));
  const H = hill(x, z); if (H > 0) h = h * (1 - 0.8 * ss(3, 5.2, H)) + H; const p = pit(x, z); if (p > 0) h -= p; if (x > 34 && x < 56 && z > -24 && z < -6) { const w = pondD(x, z); if (w < 3) h += (Math.min(h, WATER - 0.2 * Math.max(0, Math.min(3, -w)) + 0.24 * Math.max(0, w)) - h) * ss(3, 0.2, w) * ss(0.4, 1.9, p); }
  const far = ss(76, 210, r); h += far * (fbm(x * 0.011 + 30, z * 0.011 + 80, 3) - 0.42) * 34; const c = ss(100, 24, hyp((x - CASTLE[0]) * 0.85, z - CASTLE[1])); return h * (1 - c) + 32 * c;
}

const N = (k: NodeKind, ...L: [number, number, number?][]): NodeSpot[] => L.map(([x, z, s], i) => ({ id: `${k}${i + 1}`, k, x, z, ry: (x * 1.7 + z) % 6.28, s: s ?? 1 }));
const NODES: NodeSpot[] = [
  ...N('iron', [-13.4, 14.6], [-54.8, 8.4], [12.6, -20.6], [54.6, 40.4]), ...N('copper', [49.4, -4.4], [35.4, -19.4], [-52.8, -13.6], [-16.6, -38.4], [14.8, 41.4]), ...N('silver', [51.2, -10.4], [43.6, -20.6], [-55.4, -44.2], [56.8, -28.8]), ...N('star', [47.4, -8.2], [-22.6, -45]),
  ...N('ash', [-10.4, 40.6], [17.6, 34.6], [-18.6, 8.6], [-15.4, -12.6]), ...N('oak', [-52.6, 40.6], [-19.2, 15.6], [54.4, 32.4], [16.8, -16.4]), ...N('yew', [20.6, -43], [22.4, -26.4], [47, -43.4], [-54.6, -28.4]), ...N('thorn', [-53.6, -6], [55.6, -17.4], [-9.8, -44], [29.6, 42.6]),
  ...N('sorrel', [-16.4, 36.6], [11.4, 28.8], [-5.8, 5.6], [-22, -13.2]), ...N('garlic', [-12.6, 24.4], [54, 24.4], [-26.4, -20], [19.2, -37.2]), ...N('borage', [-28.8, 7.2], [-47.6, -7.8], [33, -26.4], [-50.4, 17.6], [51, 16.4]), ...N('saffron', [-45.8, -30], [38.6, -30.2], [-38.2, 6.8], [56, -41.6]),
  { id: 'pit', k: 'water', x: 39.8, z: -14.6, to: [43, -15.2], deep: true },
];
/** papers and drawings go on counting where the West Fields stop */
const AFTER: Partial<Record<NookKind, number>> = { page: 8, dig: 4 }, K = (k: NookKind, ...L: [number, number, (string | undefined)?][]): Nook[] => L.map(([x, z, gives], i) => ({ id: `${k}${i + 1 + (AFTER[k] ?? 0)}`, k, x, z, ry: (x + z * 1.3) % 6.28, ...(gives ? { gives } : {}) }));
const NOOKS: Nook[] = [
  ...K('cock', [-8.8, 12.4], [-24.4, 14.2], [9.4, -14.6, 'draw5'], [20.4, 39.6], [-46.8, 9.6], [-14.2, -32.2]), ...K('font', [-19.6, 25], [23.4, -30.2], [-26.4, -34.6]), ...K('post', [8.4, 24.6], [-7.6, 32.8], [-9, -20], [11.4, -28.8], [25.4, -13]), { id: 'camp1', k: 'camp', x: -40.4, z: 33.4, ry: 0.3 },
  ...K('doll', [-58.4, 45.4], [58.6, 45], [-58.6, -45.6], [57.4, -45.4]), ...K('page', [-37.6, 24.9], [46.6, 21], [-31.4, -36.8], [22.6, -37, 'draw6']), ...K('dig', [-20.4, 42.6], [55, 6.6], [6.4, -43.6]),
  { id: 'bramble1', k: 'bramble', x: -55.6, z: 34.6, r: 2.6, wall: [-60.4, 34.6, -52.4, 34.6, 0.75] }, { id: 'boulder1', k: 'boulder', x: 53.4, z: -14.6, r: 2.5, wall: [52.9, -14.6, 53.9, -14.6, 0.95], chest: true, gives: 'draw7' }, { id: 'sunk1', k: 'sunk', x: 41.8, z: -18.6, to: [44.6, -16.8] },
  // what changes the duel
  { id: 'bar1', k: 'bar', x: MILL[0], z: MILL[1] + 4.3, r: 1.9, need: 'mill', deed: 'mill' }, { id: 'torch1', k: 'torch', x: BARN[0], z: BARN[1] + 5.9, r: 2.2, need: 'tithe', deed: 'barn' },
];

const { PROPS, SOLIDS, put, run, bar } = builder();
const CHESTS: Land['chests'] = [{ id: 'sixpenny', x: -53.6, z: 37.6, ry: 1.2 }, { id: 'tithe', x: 51.6, z: 20.4, ry: -1.2 }, { id: 'poppies', x: -52.4, z: -3.2, ry: 1.4 }, { id: 'marl', x: 46.2, z: -6.6, ry: 2.6 }, { id: 'mill', x: -44.4, z: -36.4, ry: 0.7 }, { id: 'chapel', x: 21.8, z: -40, ry: 0.5 }];
const THINGS: Thing[] = [];
const W = ['wallA', 'wallB'], F = ['fenceA', 'fenceB', 'fenceA', 'fenceC'];
{ // ---- the edges: wall in the south and north, hedge in the west, fence in the east
  const gx = roadX(48); put('gate', gx, 49.2, Math.PI); SOLIDS.push({ x: gx - 2.75, z: 49.2, r: 0.8 }, { x: gx + 2.75, z: 49.2, r: 0.8 }); run(W, [[gx - 3.6, 49.2], [-24, 49.8], [-62, 49.4]], 3, 0.34); run(W, [[gx + 3.6, 49.2], [30, 49.8], [62, 49.4]], 3, 0.34); put('banner', gx - 4.4, 47, 0.3); put('banner', gx + 4.6, 47, -0.2);
  for (let i = 0; i < 36; i++) { const z = -48 + i * 2.75; put(i % 3 ? 'bushA' : 'bushB', -61.6 + Math.sin(i * 2.3) * 0.7, z, i * 1.7, 1.25 + 0.3 * Math.sin(i * 3.7)); } run(F, [[61.6, -49.4], [61.8, 0], [61.6, 49.4]], 3, 0.16);
  const nx = roadX(-48); put('sheafgate', nx, -48.8, 0.02); SOLIDS.push({ x: nx - 2.9, z: -48.8, r: 0.75 }, { x: nx + 2.9, z: -48.8, r: 0.75 }); run(W, [[nx - 3.7, -48.9], [-24, -49.4], [-62, -49]], 3, 0.34); run(W, [[nx + 3.7, -48.9], [24, -49.4], [62, -49]], 3, 0.34); for (const [x, z, r] of [[-6, -45.4, 0], [6.4, -46.2, 1], [7.4, -44.8, 2.2], [-7.4, -44, 1.2], [-5.4, -43.2, 2.8]] as const) put(r % 2 ? 'stook1' : 'stook', nx + x, z, r, 1.25, 0.42); put('banner', nx - 4.6, -46.6, 0.3); put('banner', nx + 4.4, -47, -0.3);
  // ---- Sixpenny: four doors on the north side of the lane, and one that looks at them
  put('cottage', -13.6, 21.2, 0.06, 1); bar(-15.4, 21.2, -11.8, 21.1, 2.3); put('hut', -23.4, 20.6, -0.05, 1.05); bar(-24.4, 20.6, -22.4, 20.6, 2); put('stintrow', -34.6, 19.8, 0.03); bar(-39.4, 19.8, -29.8, 19.7, 2.7); put('houseC', -47.6, 20.4, 0.16, 0.98); bar(-49, 20.6, -46.2, 20.2, 2.75); put('cottage', -52.6, 30.4, 1.5, 1); bar(-52.6, 28.6, -52.6, 32.2, 2.3);
  run(W, [[-9.4, 33.6], [-20.6, 32.4], [-28, 32.8]], 3, 0.34); run(['wallC', 'wallB'], [[-32, 33.2], [-37.4, 34.8]], 3, 0.34); run(F, [[-43.4, 34], [-47.2, 36.8]], 3, 0.16); put('well', -25.6, 30.9, 0.3, 1, 1.05); put('handcart', -31, 25.6, 2.5, 1, 0.75); put('table', -29.4, 23.9, 0.3, 1, 0.7); put('stool', -28.2, 24.4, 0, 1, 0.24); put('crates', -18.6, 23.8, 0.5, 1, 0.7); put('washing', -20.8, 35.6, 0.15); SOLIDS.push({ x: -22.6, z: 35.8, r: 0.12 }, { x: -19, z: 35.3, r: 0.12 }); put('bedA', -44, 24.4, 0.1); bar(-44.9, 24.4, -43.1, 24.4, 0.5); put('bench', -42.6, 32.4, 2.4, 1); bar(-43.1, 32, -42.1, 32.8, 0.26); put('barrels', -17.2, 20, 0.3, 0.95, 0.72); put('oakA', -7.2, 26.2, 1.4, 1.1, 0.68); put('apple', -47, 41.4, 1, 1, 0.34); put('apple', -40.6, 41, 2, 0.95, 0.34); put('apple', -33.8, 40.6, 3, 1.02, 0.34); put('lamp', -9.6, 30.4, 2.6, 1, 0.14); put('lamp', -40.6, 27, 1.5, 1, 0.14);
  // ---- the tithe barn: the doors face the yard, one sheaf in ten goes through them
  put('tithebarn', BARN[0], BARN[1], 0); bar(BARN[0] - 5.4, BARN[1], BARN[0] + 5.4, BARN[1], 4.9); put('rick', 24.6, 15.2, 0.6, 1.05, 2.15); put('rick', 50.4, 13, 1.7, 0.95, 2); put('rick', 25.6, 34, 2.2, 0.9, 1.9); run(W, [[21, 37.6], [33.6, 38.4]], 3, 0.34); run(W, [[39.4, 38.4], [54, 37.4]], 3, 0.34); run(W, [[54, 37.4], [54.6, 26]], 3, 0.34); run(F, [[20.6, 20.4], [20.4, 12]], 3, 0.16); put('scale', 47, 27.6, -0.7, 1, 0.7); put('sacks', 48.8, 28.8, 0.5, 1, 0.55); put('desk', 44.6, 30, 3.4, 1); bar(43.9, 30, 45.3, 30.2, 0.45); put('brazier', 31.2, 18.6, 0, 1, 0.36); put('brazier', 42.8, 18.6, 0, 1, 0.36); put('heap', 28, 20.4, 0.4, 1, 1.35); for (const [x, z, r] of [[27.6, 29.4, 0], [28.9, 30.2, 1], [48.6, 34, 2], [47.2, 34.6, 0.6], [22.4, 27.6, 2.4]] as const) put(r % 2 ? 'stook1' : 'stook', x, z, r, 1.25, 0.42); put('banner', 30, 16.6, 0.2); put('banner', 44, 16.6, -0.2);
  // ---- the Red Piece: poppies, and people on poles
  run(['wallC', 'wallB'], [[-20.6, 4.6], [-20.2, 0.6]], 3, 0.34); run(['wallA', 'wallC'], [[-20.4, -5.4], [-21.2, -11.2]], 3, 0.34); run(F, [[-26, 11], [-44, 11.6]], 3, 0.16); run(W, [[-30, -14.4], [-45, -14]], 3, 0.34); put('rock1', -30.2, -10.2, 0.6, 1.3, 0.62); put('rock0', -44.8, 4.4, 1.4, 1.1, 0.5); put('oakB', -52.4, 8.8, 1, 1.2, 0.62);
  // ---- the marl pit: white walls, a ladder, a barrow somebody left
  { const L: [number, number][] = []; for (let a = -2.42; a <= 2.42; a += 0.22) { let d = 10.4; for (let n = 0; n < 5; n++) d = rim(PIT.x + Math.cos(a) * d, PIT.z + Math.sin(a) * d / 1.05, a) - 0.3; L.push([PIT.x + Math.cos(a) * d, PIT.z + Math.sin(a) * d / 1.05]); } for (let i = 1; i < L.length; i++) SOLIDS.push({ x: L[i - 1]![0], z: L[i - 1]![1], x2: L[i]![0], z2: L[i]![1], r: 0.85 }); }
  for (const [k, x, z, ry, s, r] of [['rock1', 49.8, -17.8, 0.3, 1.9, 0.95], ['rock2', 51.8, -14, 1.2, 1.9, 0.95], ['rock1', 46.2, -21.4, 2.2, 1.8, 0.9], ['rock0', 40.2, -21.4, 0.6, 1.8, 0.85], ['rock2', 52.4, -6.6, 2, 1.7, 0.85], ['rock0', 36.2, -20, 1.8, 1.4, 0.65], ['rock1', 47, 0.2, 0.4, 1.5, 0.75], ['rock2', 40.6, 0.4, 1.4, 1.4, 0.7]] as const) put(k, x, z, ry, s, r); put('hoist', 34, -3.6, 0.7, 1, 0.8); put('handcart', 38.6, -8.2, 2.1, 1, 0.75); put('ladder', 44.8, -0.9, Math.PI, 1.15); put('crates', 36.4, -14.6, 1.1, 0.95, 0.68);
  // ---- Pask's Mill: a ring of low wall round the top. What rolls comes back
  put('mill', MILL[0], MILL[1], 0); SOLIDS.push({ x: MILL[0], z: MILL[1], r: 3.7 }); for (let i = 0; i < 9; i++) { const a = -2.55 + i * 0.62; if (i === 2) continue; const x = HILL.x + Math.sin(a) * 10.4, z = HILL.z + Math.cos(a) * 9.6, x2 = HILL.x + Math.sin(a + 0.58) * 10.4, z2 = HILL.z + Math.cos(a + 0.58) * 9.6; run(i % 2 ? ['wallA', 'wallC'] : ['wallB', 'wallA'], [[x, z], [x2, z2]], 3, 0.34); } put('millstones', -43.6, -29.4, 0.4, 1, 0.7); put('sacks', -32, -38, 0.7, 1, 0.55); put('cart', -28.6, -36.6, 2.7, 1.15, 0.9); put('woodpile', -41.4, -38.6, -0.5, 1, 0.75); put('lamp', -32.2, -36.6, 1.4, 1, 0.14);
  // ---- the Chapel of Ease and the stairs under it
  put('chapel', CHAPEL[0], CHAPEL[1], 0); bar(CHAPEL[0] - 4, CHAPEL[1], CHAPEL[0] + 4.4, CHAPEL[1], 3.5); put('crypt', STAIRS[0], STAIRS[1], 0); SOLIDS.push({ x: STAIRS[0] - 1.75, z: STAIRS[1] - 2, x2: STAIRS[0] - 1.75, z2: STAIRS[1] + 0.9, r: 0.4 }, { x: STAIRS[0] + 1.75, z: STAIRS[1] - 2, x2: STAIRS[0] + 1.75, z2: STAIRS[1] + 0.9, r: 0.4 }, { x: STAIRS[0] - 1.4, z: STAIRS[1] - 2.2, x2: STAIRS[0] + 1.4, z2: STAIRS[1] - 2.2, r: 0.5 });
  run(W, [[19, -29], [27.6, -26.8]], 3, 0.34); run(W, [[31.4, -26.4], [44, -27.4], [48.6, -31]], 3, 0.34); run(['wallC', 'wallA'], [[48.6, -31], [49.4, -39.6]], 3, 0.34); run(['wallB', 'wallC'], [[18.4, -36], [18.8, -42.6]], 3, 0.34);
  for (const [k, x, z, a] of [['grave0', 23.8, -34.8, 0.05], ['grave1', 26, -35, -0.1], ['grave2', 28.4, -36.4, 0.08], ['grave0', 34.2, -36.6, 0.2], ['grave2', 36.6, -32.4, -0.12], ['grave1', 39.2, -32, 0.1], ['grave0', 41.6, -31.6, -0.06], ['grave1', 28.8, -30.2, 0.12], ['grave2', 25.8, -30.6, -0.05], ['grave0', 34.4, -29.4, 0.04], ['grave1', 45.4, -34.8, 0.2], ['grave2', 44.8, -31, -0.2]] as const) put(k, x, z, a, 1.05, 0.34); put('lamp', 36.4, -38, 1.5, 1, 0.14); put('brazier', 24.8, -32.4, 0, 1, 0.36); put('oakB', 47, -38.2, 1.8, 1.1, 0.62);
  // ---- the last stretch
  put('brazier', roadX(-42) - 3.6, -41.6, 0, 1, 0.36); put('brazier', roadX(-42) + 3.6, -41.6, 0, 1, 0.36); put('cart', 9.4, -37.4, 0.8, 1.15, 0.9); put('sign', roadX(-29) + 2.6, -29.6, -0.5, 1, 0.18); put('sign', roadX(23) + 2.6, 23.6, 0.3, 1, 0.18); put('sign', roadX(33) - 2.7, 33.4, -0.4, 1, 0.18); put('shrine', roadX(4) - 3.4, 3.2, 0.5, 1, 0.55); put('hillbench', SEAT[0], SEAT[1], SEAT[2], 1); bar(SEAT[0] - 0.55, SEAT[1] - 0.4, SEAT[0] + 0.55, SEAT[1] - 0.3, 0.28); put('porchbench', ADA[0], ADA[1], 0.03, 1); bar(ADA[0] - 0.8, ADA[1], ADA[0] + 0.8, ADA[1], 0.35);
  for (const [k, x, z, ry, s, r] of [['oakA', 13.4, 36, 0.4, 1.25, 0.75], ['oakB', -15.6, -7.8, 2, 1.15, 0.6], ['oakA', -8.4, -36.4, 2.6, 1.15, 0.7], ['rock2', -9.6, 18, 0.7, 1.3, 0.65], ['rock1', 10, 13.2, 1, 1.4, 0.7], ['rock0', -12, -17.4, 0.3, 1.1, 0.5], ['rock1', 17.6, -23.8, 0.2, 1.3, 0.62], ['bushA', 9.6, 38.8, 1, 1, 0.7], ['bushB', -17.4, 12.6, 2, 1, 0.75], ['bushA', -23.4, -40.6, 0, 1.1, 0.75], ['bushB', 14.6, -40.6, 2, 1.1, 0.85], ['bushA', 30, 4.6, 0, 1, 0.7], ['bushA', -7.8, -30.4, 0.6, 0.9, 0.6], ['bushB', 53.4, -34.4, 1, 1.2, 0.9], ['oakA', 54.4, -36.8, 1.2, 1.2, 0.72]] as const) put(k, x, z, ry, s, r);
  for (const [x, z] of [[30.4, 30.8], [43.8, 33.6], [31.2, 35.4], [-40.8, -26.4], [-31.4, -25.4], [-29.6, 26.4], [-15.6, 25.2], [35.2, -8.4], [12.8, 26.4], [5.2, -38.6], [-1.6, -38], [26.6, -33.6]] as const) THINGS.push({ kind: 'barrel', x, z }); for (const [x, z] of [[-31.6, 41.6], [-49.8, 24.6], [52.6, 30.6]] as const) THINGS.push({ kind: 'hive', x, z });
  for (const [k, x, z] of [['crate', -27.6, 24.2], ['pot', -26.6, 23.6], ['pot', -39.4, 23.4], ['sack', -32.6, 23.2], ['sack', -33.4, 23.8], ['crate', -45.4, 25.8], ['pot', -48.6, 26.8], ['crate', 50.6, 26.2], ['crate', 51.6, 25], ['sack', 24, 22.4], ['sack', 25, 21.6], ['sack', 23.2, 21], ['pot', 37.4, -16.8], ['crate', 33.8, -16.8], ['sack', -40.2, -36.8], ['sack', -39, -36.2], ['sack', -30, -34.2], ['pot', 38.8, -38.8], ['pot', 20.8, -34.6], ['crate', 10.4, -34.6], ['crate', 11, -33.2], ['pot', -5.6, -41], ['sack', 8.6, -41.8]] as const) THINGS.push({ kind: k, x, z });
  for (const c of CHESTS) SOLIDS.push({ x: c.x, z: c.z, r: 0.5 }); SOLIDS.push(...solidsOf(NODES, NOOKS));
  { const r = rng(31); for (let i = 0; i < 186; i++) { const z = -48.4 + i * 0.52, keep = 0.5 + 0.5 * Math.sin(z * 0.27 + 2.1), n = 1 + Math.floor(r() * 1.6 + keep * 1.2); for (let j = 0; j < n; j++) if (r() < 0.18 + 0.55 * keep) put(`flag${Math.floor(r() * 3)}`, roadX(z) + (j - (n - 1) / 2) * 0.68 + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.35, r() * 6.28, 0.62 + 0.42 * r()); }
    for (let i = 0; i < 90; i++) { const x = 28 + r() * 18, z = 17 + r() * 9; if (yardD(x, z) < -0.6 && r() < 0.62) put(`flag${Math.floor(r() * 3)}`, x, z, r() * 6.28, 0.7 + 0.4 * r()); } }
  // ---- beyond the edges: only to be looked at
  for (const [x, z, s] of [[-72, -30, 1.4], [-70, 14, 1.5], [-80, -6, 1.3], [-40, 60, 1.5], [20, 62, 1.3], [48, 58, 1.4], [74, 36, 1.4], [78, 4, 1.5], [74, -32, 1.4], [-66, 56, 1.4], [92, -20, 1.6], [-92, 30, 1.7], [-12, 58, 1.3]] as const) put(Math.abs(x + z) % 3 < 1.5 ? 'oakA' : 'oakB', x, z, x, s); for (const [x, z, s] of [[66, 24, 1.1], [68.4, 22, 1], [71, 20, 1.15], [-68, -46, 1.2], [-71, -48, 1.1], [64, -58, 1.3], [68, -60, 1.2]] as const) put('poplar', x, z, x, s);
  put('cottage', 82, -20, -1.2, 1.2); put('windmill', 96, -96, -0.4, 1.3); put('castle', CASTLE[0], CASTLE[1], 0, 1.55);
}

/** poppies own the fallow and the edges of the corn, daisies the churchyard and the gardens, clary the hill, marigolds the rest */
const red = (x: number, z: number) => ss(17, 11, hyp((x + 36) * 0.9, z + 1.5)), yard = (x: number, z: number) => ss(14, 8, hyp(x - 32, z + 34)), garden = (x: number, z: number) => ss(20, 12, hyp((x + 31) * 0.8, (z - 37) * 1.6)), top = (x: number, z: number) => ss(1.2, 4, hill(x, z)), chalk = (x: number, z: number) => 1 - ss(0.4, 1.4, pit(x, z));
const DRIFTS: Land['drifts'] = [
  ['poppy', 15, 0.2, 260, 0.2, 0.42, 1.0, 1.55, red], ['poppy', 6, 0.15, 160, 0.44, 0.6, 1.5, 1.5, (x, z) => 0.12 + 0.75 * ss(6, 1, Math.abs(x - 9.4) + Math.max(0, Math.abs(z - 5) - 13))], ['corn', 6, 0.1, 60, 0.45, 0.6, 1.5, 1.5, (x, z) => (1 - 0.8 * red(x, z)) * chalk(x, z) * 0.9], ['daisy', 6, 0.13, 80, 0.5, 0.62, 1.35, 1.45, chalk], ['daisy', 8, 0.2, 380, 0.36, 0.52, 1.1, 1.4, yard], ['daisy', 7, 0.2, 480, 0.38, 0.54, 1.1, 1.4, garden],
  ['butter', 3.4, 0.12, 97, 0.48, 0.64, 1.3, 1.5, chalk], ['parsley', 1.2, 0.1, 120, 0.5, 0.66, 2.3, 1.05, chalk], ['clary', 6.5, 0.15, 340, 0.36, 0.54, 1.6, 1.4, top], ['clary', 2.4, 0.12, 140, 0.53, 0.66, 2.0, 1.4, chalk],
];
export const UPPER: Land = {
  id: 'upper', peace: false, inside: false, levels: [4, 8], stern: [1.35, 1.4], bounds: { x0: -60, x1: 60, z0: -48, z1: 48 }, map: { x0: -68, x1: 68, z0: -58, z1: 58 }, start: [roadX(45), 45.4, Math.PI], lamps: lampsOf([...PROPS, ...NOOKS.filter((n) => n.k === 'camp').map((n) => ({ k: 'camp', x: n.x, z: n.z, ry: 0 }))], height), fine: [-84, 84, -76, 72], far: { at: [0, 0], r: [70, 106] }, castle: CASTLE,
  places: PLACES, chests: CHESTS, things: THINGS, props: PROPS, solids: SOLIDS, height, wornD, stoneD: () => 99, barley, wort, pondD, water: WATER, pond: [38, 53, -21, -9], drifts: DRIFTS, nodes: NODES, nooks: NOOKS,
  herds: { hares: [[-12, -4], [10, 34], [-46, -20], [54, -24]], crows: [[-34, 4], [18, 21], [6, -26], [30, -30]], sheep: [[-20, -34, 4], [-52, -36, 3]], hens: [[-30, 30.5, 5], [-17, 27, 2], [46, 31, 3]] },
  gates: [{ id: 'south', to: 'kingsacre', at: 'north', x: roadX(48), z: 48, r: 2.1, out: [0, 1], spawn: [roadX(45.4), 45.4, Math.PI] }, { id: 'crypt', to: 'vault', at: 'stairs', x: STAIRS[0], z: STAIRS[1] + 0.4, r: 0.95, out: [0, -1], spawn: [STAIRS[0], STAIRS[1] + 3.2, 0] }],
};
