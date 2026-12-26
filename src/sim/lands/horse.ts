/** Inside The Spare Horse: one big room. The south wall is left out, that is where you look in from. */
import { builder, type Land } from '../land';

const { PROPS, SOLIDS, put, bar } = builder();
/** half the width and half the depth of the room */
export const ROOM = { x: 8.2, z: 5.6 };
put('tavern', 0, 0); 
// the bar, with its shelves and barrels behind it, in the north-east corner
bar(3.1, -2.9, 6.9, -2.9, 0.42); bar(3.1, -2.9, 3.1, -4.4, 0.36); put('mugs', 4.2, -2.86, 0.4, 1, 0, 1.08); put('mugs', 6.1, -2.95, 2, 1, 0, 1.08);
// the fire in the middle of the north wall, and a settle beside it
bar(-1.5, -5.4, 1.5, -5.4, 0.55); put('settle', -2.7, -3.9, 0.9, 1); bar(-3.1, -3.4, -2.3, -4.4, 0.34);
// the stairs up to the rooms
bar(7.6, -0.6, 7.6, 2.6, 0.75);
for (const [x, z, r] of [[-4.9, 1.2, 0.2], [0.4, 0.2, -0.3], [4.6, 1.9, 0.5], [-1.6, 3.5, 0.1]] as const) { put('table', x, z, r, 1, 0.78); for (let i = 0; i < 4; i++) { const a = r + i * 1.571 + 0.5; put('stool', x + Math.sin(a) * 1.12, z + Math.cos(a) * 1.12, a, 1, 0.24); } }
put('mugs', -4.9, 1.2, 1, 1, 0, 0.78); put('bowl', 4.6, 1.9, 0, 1, 0, 0.78); put('candle', 0.4, 0.2, 0, 1, 0, 0.78); put('candle', -1.6, 3.5, 0, 1, 0, 0.78); put('mugs', -1.7, 3.3, 2.2, 1, 0, 0.78);
put('stashbox', -7.1, 3.4, Math.PI / 2, 1); bar(-7.1, 2.9, -7.1, 3.9, 0.42); put('sacks', -7.3, -4.7, 0.4, 0.8, 0.5); put('barrels', 7.2, -4.9, 0.2, 0.9, 0.7);
// Berta's father had a bear over the fire. What hangs there now, and beside it, depends on what you have brought home
export const WALL = { oldgaffer: 'gaffer', boarplaque: 'trophy:boar', stagplaque: 'trophy:stag', houndplaque: 'trophy:hound' } as const;
PROPS.push({ k: 'oldgaffer', own: 'oldgaffer', x: 0, z: -4.93, y: 2.5, ry: 0, s: 1 }, { k: 'stagplaque', own: 'stagplaque', x: -2.06, z: -5.5, y: 2.0, ry: 0, s: 1 }, { k: 'boarplaque', own: 'boarplaque', x: -2.95, z: -5.54, y: 1.92, ry: 0, s: 1 }, { k: 'houndplaque', own: 'houndplaque', x: 1.75, z: -5.54, y: 2.1, ry: 0, s: 1 });
export const HORSE: Land = {
  id: 'horse', peace: true, inside: true, bounds: { x0: -ROOM.x + 0.35, x1: ROOM.x - 0.35, z0: -ROOM.z + 0.4, z1: ROOM.z - 0.1 }, map: { x0: -9.5, x1: 9.5, z0: -7.2, z1: 7.2 }, start: [-5.6, 4.6, Math.PI], fine: [-10, 10, -8, 8], far: { at: [0, 0], r: [50, 90] }, castle: null,
  places: {}, chests: [], things: [], props: PROPS, solids: SOLIDS, height: () => 0, wornD: () => 0, stoneD: () => 0, barley: () => 0, wort: () => 0, pondD: () => 99, water: -9, pond: null, drifts: [], nooks: [{ id: 'cat', k: 'pet', who: 'cat', x: 1.05, z: -4.05, ry: 2.9, r: 1.0 }], view: 47, lamps: [[0, 0.8, -4.5, 10, '#ff8a3c', 26], [4.9, 2.5, -3.2, 7, '#ffbe72', 11], [0.4, 1.3, 0.2, 4.5, '#ffb866', 5], [-1.6, 1.3, 3.5, 4.5, '#ffb866', 5], [-7, 2.4, 1.6, 6, '#ffbe72', 8]],
  gates: [{ id: 'door', to: 'cross', at: 'inn', x: -5.6, z: 5.6, r: 0.8, out: [0, 1], spawn: [-5.6, 4.2, Math.PI] }],
};
