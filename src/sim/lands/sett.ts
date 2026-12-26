/** The Sett: badgers dug it, poachers have been making it bigger for forty years. The plan is drawn below, three metres to a letter, north at the top. Walls towards you are only knee high. Roots hold the ceiling up, and wire lies everywhere. */
import { builder, solidsOf, type Lamp, type Land, type Prop, type Solid, type Thing } from '../land';
import type { Nook } from '../../content/wild';

const PLAN = [
  '####################',
  '######....##########',
  '######....##########',
  '########.###########',
  '#####........#######',
  '####..........######',
  '####..........######',
  '####..........######',
  '#####........#######',
  '#######.####.#######',
  '#....##.####....####',
  '#....##.###......###',
  '#.......###......###',
  '#....##..##......###',
  '##.####..........###',
  '##.###.......#######',
  '##.###.......##...##',
  '#...##............##',
  '#...###....####...##',
  '####################',
];
export const CELL = 3; const X0 = -30, Z0 = -28.5, open = (c: number, r: number) => PLAN[r]?.[c] === '.';
/** the middle of a letter */
const at = (c: number, r: number): [number, number] => [X0 + (c + 0.5) * CELL, Z0 + (r + 0.5) * CELL];
/** inside the walls */
export const roomy = (x: number, z: number) => open(Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL));

const { PROPS, SOLIDS, put, bar } = builder(); const TH = 0.42; put('sfloor', 0, 0, 0); for (const [x, z, a] of [[-3, 20.6, 0.05], [-4.4, 10.6, 0.1], [-6, 1.6, 0], [-13.4, 12.2, 1.5], [-16, 12.4, 1.62], [7.6, 9.4, 1.4], [-4.4, -17.4, 0.05], [-22.4, 13.6, 0.1], [14.4, 17.6, 0.1]] as const) put('splanks', x, z, a);
{ // ---- the walls, from the plan: whole ones in the north and at the sides, knee high in the south
  const edges: Record<'n' | 's' | 'w' | 'e', Map<number, number[]>> = { n: new Map(), s: new Map(), w: new Map(), e: new Map() }, note = (k: keyof typeof edges, line: number, i: number) => { (edges[k].get(line) ?? edges[k].set(line, []).get(line)!).push(i); };
  PLAN.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') return; const [x, z] = at(c, r); const n = (c * 31 + r * 17 + c * r * 7) % 11; if (n < 3) put('sstones', x + ((n * 5 + c) % 3) - 1, z + ((n + r) % 3) - 1, n * 2 + c); else if (n === 5) put('sroots', x, z, c * 1.3 + r); if (!open(c, r - 1)) { note('n', r, c); put(`swall${(c * 5 + r) % 3}`, x, z - 1.5, 0); } if (!open(c, r + 1)) { note('s', r, c); put('slow', x, z + 1.5, 0); } if (!open(c - 1, r)) { note('w', c, r); put(`swall${(c + r * 2) % 3}`, x - 1.5, z, Math.PI / 2); } if (!open(c + 1, r)) { note('e', c, r); put(`swall${(c + r * 2 + 1) % 3}`, x + 1.5, z, -Math.PI / 2); }
    /* corners that stick out into a room */ for (const [a, b] of [[-1, -1], [1, -1]] as const) if (open(c + a, r) && open(c, r + b) && !open(c + a, r + b)) put('spost', x + a * 1.5, z + b * 1.5, 0); }));
  const lines = (m: Map<number, number[]>, f: (line: number, i0: number, i1: number) => void) => m.forEach((L, line) => { L.sort((a, b) => a - b); let s = L[0]!, p = s; for (const i of [...L.slice(1), 1e9]) { if (i !== p + 1) { f(line, s, p); s = i; } p = i; } });
  const X = (c: number) => X0 + c * CELL, Z = (r: number) => Z0 + r * CELL;
  lines(edges.n, (r, a, b) => bar(X(a) + TH, Z(r) - TH + 0.16, X(b + 1) - TH, Z(r) - TH + 0.16, TH)); lines(edges.s, (r, a, b) => bar(X(a) + TH, Z(r + 1) + TH - 0.12, X(b + 1) - TH, Z(r + 1) + TH - 0.12, TH)); lines(edges.w, (c, a, b) => bar(X(c) - TH + 0.16, Z(a) + TH, X(c) - TH + 0.16, Z(b + 1) - TH, TH)); lines(edges.e, (c, a, b) => bar(X(c + 1) + TH - 0.16, Z(a) + TH, X(c + 1) + TH - 0.16, Z(b + 1) - TH, TH));
}
const THINGS: Thing[] = [];
{ // ---- roots that hold the roof
  for (const [x, z, s] of [[-7.5, -10.6, 1.05], [2.6, -10.6, 1.05], [-11.4, -4.4, 1], [6.2, -4.2, 1.05], [-2.6, -2.6, 0.95], [13.6, 9.2, 0.9], [-6.2, 18.6, 0.9], [2.8, 21.4, 0.85]] as const) put('spillar', x, z, x * 2.3, s, 0.62 * s);
  // ---- where they lived: beds, the table with the wood on it, bows
  put('sramp', -3, 26.6, 0); bar(-4.7, 26.2, -4.7, 28, 0.3); bar(-1.3, 26.2, -1.3, 28, 0.3); put('bunks', -10.4, 15.9, 0.04); bar(-11.2, 15.9, -9.6, 15.9, 0.5); put('bunks', -7, 15.9, -0.03); bar(-7.8, 15.9, -6.2, 15.9, 0.5); put('bunks', 1.5, 26.9, -Math.PI / 2, 0.9); bar(1.5, 26.4, 1.5, 27.6, 0.4); put('bunks', 7.8, 19.6, Math.PI / 2); bar(7.8, 18.8, 7.8, 20.4, 0.5); put('maptable', -2.2, 18.8, 0.25); bar(-2.9, 19, -1.5, 18.6, 0.6); put('bowrack', 3.6, 15.4, 0); bar(2.6, 15.3, 5.2, 15.3, 0.3); put('brazier', -9.4, 22.8, 0.4, 1, 0.36);
  // ---- what they ate
  put('smokerack', -24.6, 4, 0.1); bar(-25.6, 4.1, -23.6, 3.9, 0.45); put('smokerack', -19.4, 3.4, -0.2); bar(-20.3, 3.2, -18.5, 3.6, 0.45); put('hides', -26.2, 8.8, Math.PI / 2 - 0.2, 0.95); bar(-26, 8, -26.4, 9.6, 0.2); put('crates', -17, 11.6, 0.6, 1, 0.7); put('brazier', -21.8, 7.6, 0, 1, 0.36); put('hides', -16.6, 4.6, -0.9, 0.9); bar(-17, 4, -16.2, 5.2, 0.2);
  // ---- where they practised
  put('butt', 9.6, 3.6, 0.05, 0.95); bar(9, 3.4, 10.2, 3.4, 0.5); put('butt', 13.4, 3, -0.1, 0.95); bar(12.8, 2.8, 14, 2.8, 0.5); put('toils', 18.8, 6.4, -1.3); bar(18.4, 5, 19.2, 7.8, 0.12); put('bowrack', 19.6, 11.2, -Math.PI / 2, 0.9); bar(19.7, 10.1, 19.7, 12.3, 0.3); put('crates', 8.4, 12.2, 1.4, 1, 0.7);
  // ---- hers
  put('bunks', -16.4, -10.6, Math.PI / 2 - 0.1); bar(-16.4, -11.4, -16.4, -9.8, 0.5); put('hides', 8.6, -15.4, -0.3); bar(7.7, -15.7, 9.5, -15.1, 0.2); put('antlerheap', 10.8, -8.4, 1, 1, 0.55); put('bowrack', -10.4, -15.7, 0.05, 1); bar(-11.4, -15.8, -9, -15.8, 0.3); put('brazier', -4.4, -15, 0, 1, 0.36); put('brazier', 9.4, -5.6, 0.4, 1, 0.36); put('brazier', -14, -5, 0.8, 1, 0.36);
  // ---- the way out nobody else knows
  put('chestbox', -2.6, -24.2, -0.4, 1, 0.45); put('bunks', -9.6, -24.6, 0.05); bar(-10.4, -24.6, -8.8, -24.6, 0.5);
  // ---- behind the roots, behind the stone
  put('badger', 18.6, 25, 0.4, 1, 0.5); put('badger', 20.4, 23.6, 2.2, 0.8, 0.4); put('antlerheap', -26.8, 24.2, 0.4, 0.9, 0.5);
  for (const [x, z] of [[-1.4, 23], [-15, 7.2], [17, 11.6], [-13.8, -8.2], [4.6, -14.6]] as const) THINGS.push({ kind: 'barrel', x, z });
  for (const [k, x, z] of [['sack', -11, 20.4], ['pot', -10.8, 19.4], ['crate', 6.6, 24], ['pot', 0.4, 15.4], ['sack', -26.4, 11.8], ['sack', -25.6, 12.2], ['pot', -17.4, 9.6], ['crate', -16.8, 3], ['crate', 17.6, 3.2], ['sack', 6.8, 9.4], ['pot', 11.6, 3], ['crate', -8.6, -21.6], ['pot', -4.8, -25], ['pot', -9.8, 25.2]] as const) THINGS.push({ kind: k, x, z });
}
const NOOKS: Nook[] = [
  { id: 'horn1', k: 'horn', x: -5.6, z: -24.9, ry: 0, r: 1.8, need: 'thrale', deed: 'horn' }, { id: 'boulder1', k: 'boulder', x: -22.5, z: 16.2, r: 2.2, wall: [-23.4, 16.6, -21.6, 16.6, 0.9] }, { id: 'bramble1', k: 'bramble', x: 11.4, z: 24, ry: 1.57, r: 2.2, wall: [11.4, 23, 11.4, 25, 0.9] },
  { id: 'page18', k: 'page', x: -26.4, z: 6, ry: 0.4 }, { id: 'page19', k: 'page', x: 7, z: 21.8, ry: 1.2 }, { id: 'doll6', k: 'doll', x: -11.2, z: -13.6, ry: 2 }, { id: 'camp2', k: 'camp', x: 3.2, z: 24.2 },
];
SOLIDS.push(...solidsOf([], NOOKS), { x: -25.4, z: 26.4, r: 0.5 }, { x: 22.4, z: 26.2, r: 0.5 });
const FLAME = '#ff9a4a', TIN = '#ffc27a', DAY = '#cfe6b4';
const LAMPS: Lamp[] = [[-9.4, 1.25, 22.8, 9, FLAME, 12], [-2.2, 1.6, 18.8, 6.5, TIN, 8], [-3, 2.6, 26, 10, DAY, 16], [-21.8, 1.25, 7.6, 10, FLAME, 13], [-4.4, 1.25, -15, 10, FLAME, 13], [9.4, 1.25, -5.6, 9, FLAME, 11], [-14, 1.25, -5, 9, FLAME, 11], [3.2, 0.9, 24.2, 7, FLAME, 9],
  /* holes with the wood above them */ [-1.6, 3.2, -7.4, 11, DAY, 20], [13.4, 3.2, 7, 9, DAY, 14], [-7.4, 3, 5.4, 6, DAY, 8], [-22.6, 3, 24, 7, DAY, 11], [19.4, 3, 24.6, 7, DAY, 11], [-5.4, 3, -23.4, 8, DAY, 12],
  /* lanterns on the walls */ [-0.6, 1.9, 14.2, 6.5, TIN, 8], [9, 1.9, 2.4, 6.5, TIN, 8], [16.4, 1.9, 5.2, 6, TIN, 7], [-25.4, 1.9, 2.4, 6, TIN, 7], [-10.4, 1.9, -15.4, 6, TIN, 7], [4.6, 1.9, -15.4, 6, TIN, 7], [15.4, 1.9, 14.6, 6, TIN, 7]];
for (const [x, y, z] of LAMPS) if (y === 1.9) put('slamp', x, z - 0.14, 0, 1.2, 0, y - 0.3);
const TRAPS: [number, number][] = [[-1.4, 21.2], [-5.4, 21.6], [2, 17.8], [-7.4, 11.2], [-13.6, 9.2], [-20.4, 10.4], [-24.4, 7.4], [8.6, 14.6], [11, 7.8], [15.8, 9.6], [12.6, 12], [17.4, 6.4], [-7.6, 1.4], [7.4, 0.8], [-10.4, -7.6], [-5, -9.8], [0.4, -5.4], [4.4, -8.6], [8.6, -11.2], [-14.4, -8.8], [-0.4, -13.4], [-22.6, 20.4]];
export const SETT: Land = {
  id: 'sett', peace: false, inside: true, deep: true, levels: [11, 13], stern: [2.3, 2.5], bounds: { x0: -27, x1: 24, z0: -25.5, z1: 28 }, map: { x0: -31, x1: 31, z0: -29.5, z1: 32.5 }, start: [-3, 23.4, Math.PI], fine: [-34, 34, -32, 34], far: { at: [0, 0], r: [80, 120] }, castle: null, view: 54,
  places: { commons: { x: -2, z: 20, r: 8 }, larder: { x: -21, z: 7.5, r: 6.6 }, run: { x: 12.4, z: 8, r: 7 }, round: { x: -3, z: -8, r: 12.5 }, bolthole: { x: -6, z: -23, r: 5 } }, chests: [{ id: 'larder', x: -25.4, z: 26.4, ry: 2.6 }, { id: 'run', x: 22.4, z: 26.2, ry: -2.4 }, { id: 'bolthole', x: -2.6, z: -21.4, ry: -1.2 }],
  things: THINGS, traps: TRAPS, props: PROPS as Prop[], solids: SOLIDS as Solid[], height: () => 0, wornD: () => 0, stoneD: () => 9, barley: () => 0, wort: () => 0, pondD: () => 99, water: -9, pond: null, drifts: [], nooks: NOOKS, lamps: LAMPS,
  gates: [{ id: 'mouth', to: 'wood', at: 'sett', x: -3, z: 26.4, r: 0.9, out: [0, 1], spawn: [-3, 23.4, Math.PI] }],
};
