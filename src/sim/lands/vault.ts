/** The Undercroft: the cellars under the chapel, where the tithe went before there was a barn. The plan is drawn below, three metres to a letter, north at the top. Walls towards you are only knee high, or nobody would see a thing. */
import { builder, solidsOf, type Lamp, type Land, type Prop, type Solid, type Thing } from '../land';
import type { Nook } from '../../content/wild';

const PLAN = [
  '##################',
  '#######....#######',
  '#######....#######',
  '########.#########',
  '####..........####',
  '####..........####',
  '####..........####',
  '####..........####',
  '####..........####',
  '########.#########',
  '#.....#....#.....#',
  '#.....#....#.....#',
  '#................#',
  '#.....#....#.....#',
  '#.....#....#.....#',
  '##.#####.#########',
  '#...###...########',
  '#...###...########',
  '##################',
];
export const CELL = 3; const X0 = -27, Z0 = -28.5, open = (c: number, r: number) => PLAN[r]?.[c] === '.';
/** the middle of a letter */
const at = (c: number, r: number): [number, number] => [X0 + (c + 0.5) * CELL, Z0 + (r + 0.5) * CELL];
/** how far inside the walls: below zero = solid rock */
export const roomy = (x: number, z: number) => open(Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL));

const { PROPS, SOLIDS, put, bar } = builder(); const TH = 0.42;
{ // ---- the walls, from the plan: whole ones in the north and at the sides, knee high in the south
  const edges: Record<'n' | 's' | 'w' | 'e', Map<number, number[]>> = { n: new Map(), s: new Map(), w: new Map(), e: new Map() }, note = (k: keyof typeof edges, line: number, i: number) => { (edges[k].get(line) ?? edges[k].set(line, []).get(line)!).push(i); };
  PLAN.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') return; const [x, z] = at(c, r); put(`vfloor${(c * 7 + r * 3) % 3}`, x, z, ((c + r * 5) % 4) * (Math.PI / 2)); if (!open(c, r - 1)) { note('n', r, c); put(`vwall${(c * 5 + r) % 3}`, x, z - 1.5, 0); } if (!open(c, r + 1)) { note('s', r, c); put('vlow', x, z + 1.5, 0); } if (!open(c - 1, r)) { note('w', c, r); put(`vwall${(c + r * 5) % 3}`, x - 1.5, z, Math.PI / 2); } if (!open(c + 1, r)) { note('e', c, r); put(`vwall${(c + r * 3 + 1) % 3}`, x + 1.5, z, -Math.PI / 2); }
    /* corners that stick out into a room */ for (const [a, b] of [[-1, -1], [1, -1]] as const) if (open(c + a, r) && open(c, r + b) && !open(c + a, r + b)) put('vpost', x + a * 1.5, z + b * 1.5, 0); }));
  const lines = (m: Map<number, number[]>, f: (line: number, i0: number, i1: number) => void) => m.forEach((L, line) => { L.sort((a, b) => a - b); let s = L[0]!, p = s; for (const i of [...L.slice(1), 1e9]) { if (i !== p + 1) { f(line, s, p); s = i; } p = i; } });
  const X = (c: number) => X0 + c * CELL, Z = (r: number) => Z0 + r * CELL;
  lines(edges.n, (r, a, b) => bar(X(a) + TH, Z(r) - TH + 0.12, X(b + 1) - TH, Z(r) - TH + 0.12, TH)); lines(edges.s, (r, a, b) => bar(X(a) + TH, Z(r + 1) + TH - 0.12, X(b + 1) - TH, Z(r + 1) + TH - 0.12, TH)); lines(edges.w, (c, a, b) => bar(X(c) - TH + 0.12, Z(a) + TH, X(c) - TH + 0.12, Z(b + 1) - TH, TH)); lines(edges.e, (c, a, b) => bar(X(c + 1) + TH - 0.12, Z(a) + TH, X(c + 1) + TH - 0.12, Z(b + 1) - TH, TH));
}
export const PILLARS: [number, number][] = [[-9.6, -12.6], [-1.5, -12.6], [6.6, -12.6], [-9.6, -5.4], [-1.5, -5.4], [6.6, -5.4]];
const THINGS: Thing[] = [];
{ for (const [x, z] of PILLARS) put('vpillar', x, z, 0, 1.05, 0.72); for (const [x, z] of [[-4.4, 5.6], [1.4, 5.6], [-4.4, 12.6], [1.4, 12.6]] as const) put('vpillar', x, z, 0, 0.92, 0.62);
  // ---- the foot of the stairs
  put('vstairs', -1.5, 24.6, 0); bar(-3.2, 23.4, -3.2, 25.4, 0.3); bar(0.2, 23.4, 0.2, 25.4, 0.3); put('brazier', -5, 20.6, 0, 1, 0.36); put('vcask', 1.8, 20.7, 0.4, 1, 0.75);
  // ---- west: where the chapel's people lie
  for (const [x, z, a] of [[-21.4, 4.4, 0], [-17.4, 4.4, 0], [-13.4, 4.4, 0], [-21.4, 13.6, 0], [-13.4, 13.6, 0]] as const) { put('vtomb', x, z, a, 1); bar(x, z - 0.75, x, z + 0.75, 0.62); } put('vcandles', -17.4, 2.5, 0, 1, 0.4); put('vshelf', -23.55, 9, Math.PI / 2, 1); bar(-23.4, 7.8, -23.4, 10.2, 0.35);
  // ---- the middle: casks, and the tables they were counted on
  put('vcask', 0.9, 2.6, 0, 1, 0.75); put('vcask', 2.1, 2.7, 0.2, 1, 0.75); put('vcask', -5.2, 2.6, -0.2, 1, 0.75); put('table', -1.5, 9.2, 0.3, 1, 0.78); put('candle', -1.4, 9.1, 0, 1, 0, 0.78); put('sacks', -5, 15.4, 0.6, 1, 0.55); put('crates', 2, 15.2, 2.2, 1, 0.7);
  // ---- east: corn from before the barn was built, and what lives in it
  put('vgrain', 19.4, 4.6, 0.2, 1.15, 1.7); put('vgrain', 21.4, 13.8, 1.6, 1, 1.5); put('vgrain', 12.2, 14.8, 2.6, 0.8, 1.15); put('vrack', 14, 2.3, 0, 1); bar(12.6, 2.2, 15.4, 2.2, 0.4); put('sacks', 10.6, 4, 1.4, 1, 0.55); put('nest', 17.2, 9.4, 0.4, 1, 0);
  // ---- under the nave: hers now
  put('nest', -13.4, -14.6, 1.2, 1.1); put('nest', 10.6, -14, 2.4, 1.2); put('nest', 9.8, -3.4, 0.3, 0.9); put('vgrain', -13.6, -3.2, 0.7, 0.85, 1.2); put('vtomb', 11.4, -8.8, Math.PI / 2, 1); bar(10.7, -8.8, 12.1, -8.8, 0.62);
  // ---- his desk
  put('vdesk', -0.2, -23.2, 0, 1); bar(-1.2, -23.2, 0.8, -23.2, 0.5); put('vshelf', -4.4, -24.95, 0, 1); bar(-5.4, -24.9, -3.4, -24.9, 0.4); put('vshelf', 3.4, -24.95, 0, 1); bar(2.4, -24.9, 4.4, -24.9, 0.4); put('vcandles', 4.9, -20.6, 0, 1, 0.4); put('chestbox', -5, -20.6, 1.2, 1, 0.4);
  // ---- behind the fallen stones
  put('vtomb', -19.4, 21.6, Math.PI / 2, 1); bar(-20.2, 21.6, -18.6, 21.6, 0.62); put('vcandles', -23.2, 24.2, 0, 1, 0.4);
  for (const [x, z] of [[-4.8, 9], [2.2, 10.4], [20.6, 9.2], [-12.4, 9.8], [-20.6, 9.6]] as const) THINGS.push({ kind: 'barrel', x, z }); for (const [k, x, z] of [['pot', -4.4, 23.2], ['pot', -3.9, 22.4], ['crate', 2, 14], ['sack', 11.4, 7], ['sack', 12.2, 6.4], ['sack', 22.4, 10.4], ['pot', -23, 6.2], ['pot', -22.4, 5.4], ['pot', -12, 6.4], ['crate', 22.6, 3], ['pot', 4.6, -22], ['pot', -5.2, -22.6], ['crate', -14, -8]] as const) THINGS.push({ kind: k, x, z });
}
const NOOKS: Nook[] = [
  { id: 'wheel1', k: 'wheel', x: 22.9, z: 7.4, ry: -Math.PI / 2, r: 1.7, need: 'store', deed: 'wheel' }, { id: 'book1', k: 'book', x: -0.2, z: -22.2, r: 1.5, need: 'queen', deed: 'book' },
  { id: 'boulder1', k: 'boulder', x: -19.5, z: 17.6, r: 2.2, wall: [-20.4, 18, -18.6, 18, 0.9] }, { id: 'page13', k: 'page', x: -22.4, z: 11.4, ry: 0.4 }, { id: 'page14', k: 'page', x: 3.4, z: 3.6, ry: 1.2 }, { id: 'doll1', k: 'doll', x: -13, z: 11.6, ry: 2 }, { id: 'doll2', k: 'doll', x: 10.6, z: 11.4, ry: 1 }, { id: 'font1', k: 'font', x: -5.4, z: 4.4, ry: 0 },
];
SOLIDS.push(...solidsOf([], NOOKS), { x: -23.4, z: 20.6, r: 0.5 }, { x: 4.6, z: -23.6, r: 0.5 });
const FLAME = '#ff9a4a', WAX = '#ffc27a';
const LAMPS: Lamp[] = [[-5, 1.25, 20.6, 9, FLAME, 13], [-1.5, 1.25, 9.1, 7, WAX, 9], [-17.4, 1.5, 2.7, 9, WAX, 11], [-22.6, 1.8, 9, 6, WAX, 7], [22.6, 2.0, 7.2, 8, FLAME, 10], [12.4, 2, 2.6, 6.5, WAX, 7], [-7.4, 2.3, 2.6, 5, FLAME, 6], [4.6, 2.3, 2.6, 5, FLAME, 6], [-13.9, 2.3, -15.4, 9, FLAME, 12], [10.9, 2.3, -15.4, 9, FLAME, 12], [-5.5, 2.3, -15.4, 8, FLAME, 9], [2.5, 2.3, -15.4, 8, FLAME, 9], [-0.4, 1.3, -23.2, 7, WAX, 11], [4.9, 1.5, -20.6, 6, WAX, 8], [-6.2, 1.25, -9, 10, FLAME, 13], [3.4, 1.25, -9, 10, FLAME, 13], [12.6, 1.25, 11.6, 9, FLAME, 11], [-17.4, 1.5, 15, 8, WAX, 9], [-23.2, 1.5, 24.2, 6, WAX, 8]];
put('grille_frame', -1.5, 0, 0); put('brazier', -6.2, -9, 0, 1, 0.36); put('brazier', 3.4, -9, 0.6, 1, 0.36); put('brazier', 12.6, 11.6, 0.3, 1, 0.36); put('vcandles', -17.4, 14.8, 0, 1, 0.4);
for (const [x, y, z] of LAMPS) if (y === 2.3) put('vtorch', x, z - 0.32, 0, 1, 0, y - 0.55);
export const VAULT: Land = {
  id: 'vault', peace: false, inside: true, deep: true, levels: [6, 8], stern: [1.45, 1.5], bounds: { x0: -24, x1: 24, z0: -25.5, z1: 25.5 }, map: { x0: -28, x1: 28, z0: -29, z1: 29 }, start: [-1.5, 21.6, Math.PI], fine: [-30, 30, -30, 30], far: { at: [0, 0], r: [80, 120] }, castle: null, view: 54,
  places: { cellar: { x: -1.5, z: 9, r: 7.5 }, bones: { x: -17.5, z: 9, r: 7.6 }, store: { x: 17, z: 9, r: 7.6 }, nave: { x: -1.5, z: -9, r: 13 }, desk: { x: 0, z: -22.5, r: 5 } }, chests: [{ id: 'bones', x: -23.4, z: 20.6, ry: 1.2 }, { id: 'desk', x: 4.6, z: -23.6, ry: -0.8 }],
  things: THINGS, props: PROPS as Prop[], solids: SOLIDS as Solid[], height: () => 0, wornD: () => 0, stoneD: () => -9, barley: () => 0, wort: () => 0, pondD: () => 99, water: -9, pond: null, drifts: [], nooks: NOOKS, lamps: LAMPS, shuts: [{ id: 'grille', k: 'grille', x: -1.5, z: 0, ry: 0, wall: [-3, 0, 0, 0, 0.3], by: 'wheel' }],
  gates: [{ id: 'stairs', to: 'upper', at: 'crypt', x: -1.5, z: 24, r: 0.9, out: [0, 1], spawn: [-1.5, 21.6, Math.PI] }],
};
