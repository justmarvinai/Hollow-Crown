/** The Long Acre: the last field that has not been brought in. He stands in the middle of it. Nobody walks about here, so everything is laid out for one camera: low down behind your left shoulder, looking north-east past you at him. */
import { fbm, noise, ss } from '../math';
import { builder, lampsOf, type Land } from '../land';

const CASTLE: [number, number] = [139, -199];
/** where you stand and where he stands. The duel is drawn along the line between them */
export const US: [number, number] = [-2.75, 1.55], HIM: [number, number] = [3.05, -1.7];
/** how far he has cut before you come */
export const CLEAR = 7.6;
const road = (x: number, z: number) => Math.abs(x + 13.5 - 1.6 * Math.sin(z * 0.09));
const barley = (x: number, z: number) => ss(1.5, 2.6, road(x, z) + (noise(x * 0.7, z * 0.7) - 0.5) * 0.8) * (1 - ss(60, 66, Math.hypot(x, z * 0.9))) * (1 - ss(0.4, 0, Math.hypot(x - 12.4, z + 4.4) - 3.6));
const rough = (x: number, z: number) => (fbm(x * 0.045 + 11, z * 0.045 + 70, 3) - 0.5) * 1.9 + (fbm(x * 0.22 + 9, z * 0.22 + 9, 2) - 0.5) * 0.2;
function height(x: number, z: number) {
  const r = Math.hypot(x, z), flat = ss(20, 9, r); let h = rough(x, z) * (1 - flat) + (fbm(x * 0.4 + 3, z * 0.4, 2) - 0.5) * 0.09 * flat; h -= 0.1 * (1 - ss(0.6, 1.7, road(x, z)));
  h += ss(24, 70, -z) * 2.2 * (0.6 + 0.4 * Math.sin(x * 0.05)); const far = ss(72, 200, r); h += far * (fbm(x * 0.011 + 40, z * 0.011 + 90, 3) - 0.42) * 34;
  const hill = ss(100, 24, Math.hypot((x - CASTLE[0]) * 0.85, z - CASTLE[1])); return h * (1 - hill) + 34 * hill;
}
/** crownwort: a few plants round him from the start, all over the place at the end (the picture adds those) */
const wort = (x: number, z: number) => ss(4.2, 1.2, Math.hypot(x - 5.4, (z + 4.6) * 1.2) + (noise(x, z) - 0.5) * 2);

const { PROPS, SOLIDS, put } = builder();
put('wain', 12.4, -4.4, 0.9, 1); put('rick', 9.5, -18.5, 0.8, 1.15); put('rick', 15.5, -17, 2.1, 0.95); put('cart', 11.8, 6.4, -2.3, 1.15);
for (const [x, z, r, s] of [[6.6, -10.4, 0, 1.3], [7.9, -9.6, 1, 1.2], [6.9, -8.8, 2.4, 1.25], [0.6, -10.4, 1, 1.25], [2, -11, 2, 1.3], [-10.8, -4.4, 0.5, 1.25], [-10.2, -5.7, 2, 1.2], [-9.4, 4.6, 1.2, 1.2], [6.2, 6.6, 2.2, 1.25], [7.4, 7.2, 0.4, 1.2]] as const) put(r % 2 ? 'stook1' : 'stook', x, z, r, s);
for (const [x, z, s] of [[-21, -26, 1.5], [31, -21, 1.4], [-34, -10, 1.6], [36, -16, 1.5], [-46, -50, 1.7], [70, -34, 1.8], [30, 16, 1.4], [-28, 14, 1.4], [27, -60, 1.6]] as const) put(Math.abs(x + z) % 3 < 1.5 ? 'oakA' : 'oakB', x, z, x, s);
for (const [x, z, s] of [[5.5, -46, 1.1], [8.4, -47.5, 1.2], [11.5, -48.4, 1], [94, -84, 1.5], [99, -86, 1.4], [-70, -100, 1.5], [-65, -102, 1.4]] as const) put('poplar', x, z, x, s);
put('windmill', 80, -58, -0.5, 1.4); put('cottage', 36, -80, -0.4, 1.2); put('barn', 58, -50, 0.5, 1.1); put('castle', CASTLE[0], CASTLE[1], 0, 1.5); put('scarecrow', 17.5, -9.5, -0.9, 1.15); put('banner', 4.2, -8.6, -0.5); put('banner', 9.4, 1.2, -1.1);
for (const [k, x, z, r, s] of [['rock1', -12.2, 2.4, 1, 0.8], ['bushA', -18, -9, 0, 1.1], ['bushB', 20, -6, 2, 1.1], ['bushA', 16, 9, 0, 1]] as const) put(k, x, z, r, s);

export const ACRE: Land = {
  id: 'acre', peace: false, duel: true, inside: false, bounds: { x0: -12, x1: 12, z0: -9, z1: 9 }, grown: { x0: -26, x1: 28, z0: -32, z1: 20 }, sea: [31, 40], map: { x0: -20, x1: 20, z0: -20, z1: 20 }, start: [US[0], US[1], 2.1], lamps: lampsOf(PROPS, height), fine: [-46, 46, -46, 40], far: { at: [0, 0], r: [62, 96] }, castle: CASTLE,
  places: {}, chests: [], things: [], props: PROPS, solids: SOLIDS, height, wornD: road, stoneD: () => 99, barley, wort, pondD: () => 99, water: -9, pond: null, gates: [],
  drifts: [['poppy', 5, 0.15, 160, 0.42, 0.6, 1.4, 1.5], ['corn', 4, 0.12, 60, 0.47, 0.6, 1.5, 1.4], ['daisy', 4, 0.13, 80, 0.5, 0.62, 1.3, 1.35], ['parsley', 0.8, 0.1, 120, 0.5, 0.66, 2.3, 1.0]],
};
