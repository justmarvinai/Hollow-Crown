/** Harrow Cross: a market square, an inn, a smithy, and the leat behind the gardens. The houses that matter stand along the north side, so you always see their fronts; the south stays low. */
import { hyp, fbm, noise, ss } from '../math';
import { builder, lampsOf, solidsOf, trackMap, type Land, type Thing } from '../land';
import type { NodeSpot } from '../../content/trades';
import type { Nook } from '../../content/wild';

const CASTLE: [number, number] = [34, -330];
/** what bites in the leat and grows along it, and what else answers when you touch it */
const bankAt = (id: string, x: number, side: number, deep = false): NodeSpot => ({ id, k: 'water', x, z: leatZ(x) + side * 2.7, to: [x + 0.8, leatZ(x) + side * 0.2], ...(deep ? { deep } : {}) });
const NODES = (): NodeSpot[] => [{ id: 'bridge', k: 'water', x: BRIDGE.x - 1.2, z: BRIDGE.z + 0.6, to: [BRIDGE.x - 5.4, leatZ(BRIDGE.x - 5.4)], deep: true }, bankAt('willow', -14.2, 1), bankAt('upper', -20.4, -1), bankAt('lower', 15.6, -1), ...([['garlic', -28.6, 27.6], ['sorrel', -21.6, 27.8], ['sorrel', 9.8, 29.4], ['garlic', 29.8, 28], ['borage', 32.6, 21.4]] as const).map(([k, x, z], i) => ({ id: `${k}${i + 1}`, k, x, z, ry: x }))];
const NOOKS: Nook[] = [{ id: 'penny1', k: 'penny', x: 13.6, z: 5.8, r: 2 }, { id: 'dog', k: 'pet', who: 'dog', x: 10.4, z: 9.1, ry: 2.4 }];

const { PROPS, SOLIDS, put, run, bar } = builder();
const THINGS: Thing[] = [];
/** the square is a wide oval; the lanes run off it to the four sides */
const SQ = { x: 0.5, z: 0.5, a: 19, b: 9.6 };
const squareD = (x: number, z: number) => (hyp((x - SQ.x) / SQ.a, (z - SQ.z) / SQ.b) - 1) * SQ.b * (0.85 + 0.15 * Math.min(1, Math.abs(z - SQ.z) / SQ.b));
const LANES: [number, number][][] = [[[-0.8, -46], [-0.6, -34], [0.9, -22], [0.2, -9]], [[0.6, 9], [1.8, 16], [2.2, 24], [1.4, 32], [2.4, 46]], [[-16, 2], [-25, 4.6], [-34, 3.8], [-48, 6]], [[17, 2], [26, 5.4], [35, 4.2], [48, 6.4]], [[-9, 7], [-14, 11.4], [-19.4, 13.6]], [[-13, -9.6], [-13, -7]], [[13.4, -10], [13, -6]], [[25.6, -8.6], [22, -3]]];
const laneD = trackMap(LANES, { x0: -60, z0: -56, w: 240, h: 224, s: 0.5 });
/** the leat: a mill stream along the south, crossed by one bridge */
const leatZ = (x: number) => 23.6 + 1.5 * Math.sin(x * 0.085 + 0.6) + 0.5 * Math.sin(x * 0.31), WATER = -0.72, BRIDGE = { x: 2.1, w: 1.55, z: 0 };
BRIDGE.z = leatZ(BRIDGE.x);
const pondD = (x: number, z: number) => { const d = Math.abs(z - leatZ(x)) - 1.75 + (noise(x * 0.4 + 3, z * 0.4) - 0.5) * 0.7; return Math.abs(x - BRIDGE.x) < BRIDGE.w ? Math.max(d, 1) : d; };
const leat = (x: number, z: number) => Math.abs(z - leatZ(x)) - 1.75 + (noise(x * 0.4 + 3, z * 0.4) - 0.5) * 0.7;
/** the smithy's floor is trodden bare */
const floorD = (x: number, z: number) => hyp(Math.max(0, Math.abs(x - 13.8) - 3.4), Math.max(0, Math.abs(z + 14.6) - 2.9)) - 0.6;
const wornD = (x: number, z: number) => Math.min(squareD(x, z), laneD(x, z) - 0.3, floorD(x, z));
/** how likely a cobble lies here: the square is whole, its edge frays, the lanes have gaps */
const paved = (x: number, z: number) => { const s = ss(0.5, -1.7, squareD(x, z)), l = ss(1.75, 0.7, laneD(x, z)) * (0.35 + 0.75 * noise(x * 0.45 + 7, z * 0.45)); return Math.abs(z - leatZ(x)) < 4.6 || hyp(x - 0.4, z - 0.2) < 1.8 ? 0 : Math.max(s * (0.93 + 0.1 * noise(x * 0.6, z * 0.6)), l); };
const terrain = (x: number, z: number) => {
  const r = hyp(x, z), w = wornD(x, z); let h = ((fbm(x * 0.05 + 11, z * 0.05 + 23, 3) - 0.5) * 1.5 + (fbm(x * 0.24 + 5, z * 0.24 + 5, 2) - 0.5) * 0.2) * ss(1, 16, squareD(x, z)); h -= 0.09 * (1 - ss(0.5, 1.8, w)) * ss(0, 3, squareD(x, z));
  const l = leat(x, z); if (l < 3.4) h += (Math.min(h, WATER - 0.2 * Math.max(0, Math.min(3.4, -l * 1.6)) + 0.26 * Math.max(0, l)) - h) * ss(3.4, 0.2, l);
  h += ss(56, 200, r) * (fbm(x * 0.011 + 31, z * 0.011 + 57, 3) - 0.42) * 32; const hill = ss(100, 24, hyp((x - CASTLE[0]) * 0.85, z - CASTLE[1])); return h * (1 - hill) + 32 * hill;
};
/** the bridge is a low hump of planks */
const height = (x: number, z: number) => { const g = terrain(x, z), dx = Math.abs(x - BRIDGE.x), dz = Math.abs(z - BRIDGE.z); if (dx > 2.2 || dz > 4.2) return g; const deck = 0.34 - 0.34 * (dz / 4) ** 2; return dx < 1.75 ? Math.max(g, deck) : g + (Math.max(g, deck) - g) * ss(2.2, 1.75, dx); };

const W = ['wallA', 'wallB'], F = ['fenceA', 'fenceB', 'fenceA', 'fenceC'], H = ['hedgeA', 'hedgeB'];
{ // ---- the north side: inn, smithy, counting house
  put('inn', -15.2, -15.6, 0.03); bar(-20.4, -15.4, -10, -15.6, 3.75); put('horsesign', -7.2, -10.6, 0.1); put('porchbench', -17.6, -10.9, 0.03, 1, 0); bar(-18.6, -10.9, -16.6, -10.9, 0.35); put('table', -10.4, -8.9, 0.3, 1, 0.75); put('stool', -11.5, -8.4, 0, 1, 0.26); put('stool', -9.3, -9.4, 1, 1, 0.26); put('mugs', -10.4, -8.9, 0.3, 1, 0, 0.78);
  put('smithy', 13.8, -15.6, -0.04); bar(11, -17.6, 16.6, -17.7, 2.2); bar(9.6, -18, 9.6, -13, 0.5); bar(18.1, -18, 18, -13, 0.5); put('anvil', 13.6, -12.4, 0.35, 1, 0.42); put('trough', 16.4, -11.6, 0.1, 1); bar(15.7, -11.7, 17.1, -11.5, 0.36); put('grind', 10.5, -11.6, 0.7, 1, 0.5); put('wheels', 19.6, -13.4, -0.2, 1, 0.5); put('woodpile', 20.2, -16.6, 1.5, 1, 0.8);
  put('hall', 26.8, -14.6, -0.10); bar(24, -14.4, 29.6, -15, 3.7); put('banner', 22.4, -10.2, 0.1, 0.9); put('banner', 31.2, -11, -0.1, 0.9); put('desk', 24.4, -8.2, Math.PI - 0.12, 1); bar(23.7, -8.1, 25.1, -8.3, 0.45); put('chestbox', 26.6, -8.8, 0.3, 1, 0.4); put('sacks', 28.2, -9.2, 1, 1, 0.55);
  put('houseA', -29.6, -13.4, 0.2, 1); bar(-31.6, -13, -27.6, -13.8, 2.9); put('houseB', 37.6, -12, -0.24, 1); bar(35.4, -12.6, 39.8, -11.4, 2.8); put('houseC', 5.4, -24.6, -0.08, 0.95); bar(4, -24.6, 7.4, -24.8, 2.7); put('houseA', -9, -27.6, 0.12, 0.92); bar(-10.8, -27.4, -7.2, -27.9, 2.6);
  run(H, [[-26.2, -16.4], [-22.6, -18.4]], 3, 0.5); run(W, [[-3.6, -13], [-5.6, -16.6]], 3, 0.34); run(H, [[-6.2, -13.6], [-9.2, -13.2]], 3, 0.5); run(W, [[4.6, -13.6], [9.6, -14]], 3, 0.34); run(W, [[18.8, -17.6], [22.8, -17.4]], 3, 0.34); run(H, [[31.2, -14], [34.4, -13.2]], 3, 0.5);
  put('board', 5.4, -8.6, -0.18, 1); bar(4.6, -8.5, 6.2, -8.7, 0.24);
  // ---- the north gate and the wall
  put('towngate', -0.7, -35.4, 0.02); SOLIDS.push({ x: -3.6, z: -35.4, r: 1.15 }, { x: 2.2, z: -35.4, r: 1.15 }); run(['townwall'], [[-4.6, -35.4], [-16.6, -36], [-28.6, -34.4], [-40.6, -30]], 6, 0.8); run(['townwall'], [[3.2, -35.4], [15.2, -36], [27.2, -34.8], [40.2, -31]], 6, 0.8); put('lamp', -3.4, -31.6, 0, 1, 0.14); put('brazier', 3.1, -31.6, 0, 1, 0.36);
  put('sacks', -5.4, -31.6, 0.4, 1, 0.55); put('chestbox', -4.82, -30.04, 0.7, 0.9); put('crates', 6.4, -32, 0.2, 1, 0.75); put('cart', 9.6, -30.4, 2.7, 1.15); bar(8.9, -30.1, 10.4, -30.8, 0.85);
  // ---- west: Nell Tabb's cloth, then Grete's garden
  put('houseB', -26.2, 0.4, Math.PI / 2 - 0.05, 1); bar(-26.2, -2, -26.2, 2.6, 2.9); put('dyeline', -20.6, -3.4, 0.24, 1); SOLIDS.push({ x: -22.4, z: -3, r: 0.14 }, { x: -18.8, z: -3.9, r: 0.14 }); put('dyeline', -20.9, -1.2, 0.1, 1); SOLIDS.push({ x: -22.7, z: -1, r: 0.14 }, { x: -19.1, z: -1.4, r: 0.14 }); put('vats', -22.4, 3.2, 0.3, 1); bar(-23, 3.2, -21.8, 3.4, 0.55); put('bolts', -18.8, 1.8, 1.4, 1); bar(-18.8, 1.2, -18.8, 2.4, 0.4);
  put('hut', -26.6, 12.4, 0.5, 1); bar(-27.6, 11.8, -25.8, 13, 1.75); run(F, [[-29.6, 9], [-22.2, 8.6]], 3, 0.16); run(F, [[-29.6, 9], [-30.2, 19]], 3, 0.16); run(F, [[-30.2, 19.4], [-14.4, 19.6]], 3, 0.16); run(F, [[-14, 12.8], [-14, 19.4]], 3, 0.16); for (const [x, z, k] of [[-23.4, 15.4, 'bedA'], [-23.4, 17.6, 'bedB'], [-19.6, 16.8, 'bedA'], [-16.4, 16.2, 'bedB']] as const) { put(k, x, z, 0.04, 1); bar(x - 0.85, z, x + 0.85, z, 0.5); } put('herbtable', -21.6, 11.6, 0.35, 1); bar(-22.2, 11.4, -21, 11.9, 0.4); THINGS.length = 0; put('hive', -28.4, 16.6, 0.8, 1, 0.45); put('hive', -28.2, 18, 1.1, 1, 0.45);
  // ---- east: a house to let, and somebody's washing
  put('houseA', 31.6, 3.2, -Math.PI / 2 + 0.06, 1); bar(31.6, 1, 31.6, 5.4, 2.9); put('washing', 24.8, 11.4, 0.2, 1); SOLIDS.push({ x: 23, z: 11.8, r: 0.12 }, { x: 26.6, z: 11, r: 0.12 }); put('houseC', 32.8, 13.6, -1.1, 0.95); bar(32.2, 12, 33.4, 15.2, 2.5); run(H, [[19.6, 9.4], [22, 14.8], [21.4, 19]], 3, 0.5); put('apple', 27.4, 15.6, 1, 1, 0.34); put('apple', 23.6, 17.6, 2.4, 0.9, 0.34); run(F, [[22, 19.6], [36, 19.4]], 3, 0.16);
  // ---- the middle: the cross, the stalls, the well
  put('cross', 0.4, 0.2, 0, 1, 2.15); put('stallA', -8.4, -1.4, 0.2, 1); bar(-9.7, -1.1, -7.1, -1.7, 0.62); put('stallB', 9.2, -1.2, -0.16, 1); bar(7.9, -1.4, 10.5, -1, 0.62); put('stallC', -10.6, 6.2, 0.7, 1); bar(-11.5, 7, -9.7, 5.4, 0.62); put('well', 13.6, 5.8, 0.4, 1, 1.05); /* nobody has sold a mushroom here since April. That changes with the Huntmaster */ for (const own of ['stallwood', 'stallshut']) PROPS.push({ k: own, own, x: 21.9, z: -0.2, ry: -0.24 }); bar(20.6, -0.5, 23.2, 0.1, 0.62); put('maptable', 7.2, 6.4, -0.3, 1); bar(6.6, 6.2, 7.8, 6.6, 0.42);
  for (const [x, z] of [[-13.6, -5.4], [15.6, -5.8], [-15.2, 8], [17.4, 8.2], [-3.8, 12.8]] as const) put('lamp', x, z, x, 1, 0.14); for (const [x, z, a] of [[-19.8, 5.6, 0.4], [-18.2, 11.4, 2.6], [22.2, -7.6, 0.6], [27.8, 7.2, 2.8]] as const) put('lamp', x, z, a, 1, 0.14); put('bunting', -4.2, -4.6, 0.5, 1); put('bunting', 5, -4.4, -0.45, 1); put('bench', -3.9, 5.4, 0.9, 1); bar(-4.5, 6.1, -3.3, 4.7, 0.26); put('bench', 4.6, 5, -0.7, 1); bar(4, 4.5, 5.2, 5.5, 0.26);
  put('crates', -6.2, -3.4, 0.4, 1, 0.7); put('baskets', -11.4, -0.4, 0.2, 1, 0.5); put('baskets', 11.9, -1.6, 2, 1, 0.5); put('sacks', 6.6, -2.6, 2.2, 0.9, 0.5); put('crates', -12.6, 4.6, 1.2, 0.9, 0.62); put('baskets', -8.4, 7.8, 1.2, 1, 0.45); put('handcart', 17.6, -0.6, 2.3, 1, 0.8); put('barrels', -21.6, -8.6, 0, 1, 0.75); put('barrels', 8.2, -10.4, 1, 0.95, 0.72); put('flowers', -14.8, -11.6, 0.03, 1); put('flowers', -11.4, -11.5, 0.03, 1); put('flowers', 24.2, -11, -0.1, 1);
  // ---- south: the leat, its bridge, the lane out
  put('bridge', BRIDGE.x, BRIDGE.z, 0, 1); for (const s of [-1, 1]) bar(BRIDGE.x + s * 1.8, BRIDGE.z - 3.4, BRIDGE.x + s * 1.8, BRIDGE.z + 3.4, 0.16); put('washstones', -7.4, leatZ(-7.4) - 2.3, 0.1, 1); put('oakB', 10.4, 18.6, 1, 1.1, 0.6); put('oakA', -9.6, 28.6, 2, 1.15, 0.7); put('bushA', 13.4, 20.4, 0, 1, 0.7); put('bushB', -3.4, 19.2, 2, 0.9, 0.7); put('oakB', 18.4, 29.4, 2.6, 1.2, 0.62); put('willow', -16.8, 27.6, 0.4, 1, 0.5); put('willow', 26, 27.4, 2, 1.1, 0.5);
  put('sign', 4.4, 28.4, 0.4, 1, 0.18); put('tollbar', 1.9, 32.4, 0, 1); bar(-0.6, 32.4, 4.6, 32.4, 0.3); put('lamp', -1.4, 30.6, 0, 1, 0.14); run(F, [[-30, 32.6], [-1.6, 32.4]], 3, 0.16); run(F, [[5.4, 32.4], [36, 32.6]], 3, 0.16);
  run(H, [[-35.6, -28], [-36, -16], [-36, -1.6]], 3, 0.5); run(H, [[-36, 10], [-35.4, 32]], 3, 0.5); run(H, [[38.4, -7.4], [38.6, -0.6]], 3, 0.5); run(H, [[38.4, 10], [38, 32]], 3, 0.5); bar(-35.6, -1.4, -35.6, 1.9, 0.4); bar(-35.6, 6.5, -35.6, 9.8, 0.4); put('sign', -32.6, 7.4, 1.2, 1, 0.18); put('tollbar', 37.6, 4.6, Math.PI / 2, 1); bar(37.8, -0.6, 37.8, 10, 0.4);
  // ---- beyond the wall and the hedges: only to be looked at
  for (const [x, z, s] of [[-24, -42, 1.3], [-6, -47, 1.4], [18, -43, 1.25], [34, -40, 1.4], [-46, -18, 1.4], [-45, 14, 1.3], [48, -6, 1.4], [47, 20, 1.3], [-22, 40, 1.4], [12, 41, 1.3], [32, 40, 1.4], [-60, -40, 1.6], [60, -46, 1.7], [-34, -22, 1.05], [20, -25, 1.1], [-19, -23.4, 1], [31, -24, 1.15]] as const) put(Math.abs(x + z) % 3 < 1.5 ? 'oakA' : 'oakB', x, z, x, s);
  for (const [x, z, s] of [[-17.4, -26.2, 0.95], [12.4, -27.4, 1], [14.8, -28.4, 1.1], [-42, -4, 1.1], [-43.6, -1.4, 1.2], [44, 9, 1.1], [45.6, 12, 1], [-30, -26, 1]] as const) put('poplar', x, z, x, s);
  put('cottage', -56, 4, 1.4, 1.1); put('cottage', 58, 8, -1.3, 1.1); put('windmill', -64, -96, 0.4, 1.3); put('rick', 50, 30, 0.4, 1); put('castle', CASTLE[0], CASTLE[1], 0, 1.6);
}
/** the green behind the houses, the banks of the leat, and lavender-blue along Grete's fence */
const bank = (x: number, z: number) => ss(7, 1.2, Math.abs(z - leatZ(x)) - 1.75), herb = (x: number, z: number) => ss(12, 6, hyp(x + 22, z - 15));
const DRIFTS: Land['drifts'] = [['daisy', 7, 0.13, 80, 0.44, 0.6, 1.2, 1.4], ['butter', 5, 0.16, 97, 0.44, 0.6, 1.2, 1.45], ['butter', 7, 0.2, 297, 0.38, 0.52, 1.0, 1.5, bank], ['parsley', 1.5, 0.12, 120, 0.46, 0.62, 2.0, 1.0], ['corn', 5, 0.12, 60, 0.5, 0.62, 1.4, 1.4, (x) => ss(-8, 14, x)], ['clary', 6, 0.18, 340, 0.36, 0.5, 1.3, 1.35, herb], ['clary', 2.2, 0.12, 140, 0.54, 0.66, 1.8, 1.35], ['poppy', 4, 0.16, 160, 0.5, 0.62, 1.5, 1.4, (x, z) => ss(20, 34, hyp(x, z))]];
SOLIDS.push(...solidsOf(NODES(), NOOKS));
export const CROSS: Land = {
  id: 'cross', peace: true, inside: false, bounds: { x0: -38, x1: 37.4, z0: -34.6, z1: 32 }, map: { x0: -42, x1: 44, z0: -40.5, z1: 38 }, start: [-0.6, -31.6, 0], fine: [-64, 66, -60, 56], far: { at: [0, 0], r: [52, 84] }, castle: CASTLE,
  places: { square: { x: 0.5, z: 0, r: 15 }, northgate: { x: -0.7, z: -32, r: 6 }, garden: { x: -21, z: 15, r: 7 }, leat: { x: 2, z: 26, r: 7 } }, chests: [], things: THINGS, props: PROPS, solids: SOLIDS, height, terrain, wornD, stoneD: squareD, paved, lamps: lampsOf(PROPS, height), sun: [-0.52, 0.8, 0.42], view: 42, barley: () => 0, wort: () => 0, pondD, water: WATER, pond: [-40, 42, 17, 31], drifts: DRIFTS, nodes: NODES(), nooks: NOOKS, herds: { hens: [[-27.5, 17, 4], [-19, 18.4, 3], [-31, -8.6, 2], [29, 9.4, 3]] },
  gates: [{ id: 'north', to: 'kingsacre', at: 'south', x: -0.7, z: -34.6, r: 1.7, out: [0, -1], spawn: [-0.6, -31.4, 0] }, { id: 'inn', to: 'horse', at: 'door', x: -13, z: -11.4, r: 0.85, out: [0, -1], spawn: [-13, -9.4, 0] }, { id: 'west', to: 'wood', at: 'town', x: -37.6, z: 4.2, r: 1.7, out: [-1, 0], spawn: [-33.4, 4.2, Math.PI / 2] }],
  /* nobody needed to tell anybody that the forest is closed */ shuts: [{ id: 'pole', k: 'pole', x: -35.4, z: 4.2, ry: Math.PI / 2, wall: [-35.4, 2, -35.4, 6.4, 0.22], by: 'west' }],
};
