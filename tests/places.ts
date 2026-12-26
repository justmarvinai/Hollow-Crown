/** Where can you walk to from where you come in? On a grid of half a metre, with every door open. */
import { BOUNDS, LANDS, resolve, visit, type LandId } from '../src/sim/field';
export const EVERY: LandId[] = ['kingsacre', 'upper', 'vault', 'wood', 'sett'];
export function inner(id: LandId): Set<string> {
  visit(id); const [sx, sz] = LANDS[id].start, key = (a: number, b: number) => `${a},${b}`, open = (a: number, b: number) => { const p = { x: a / 2, z: b / 2 }; resolve(p, 0.42); return Math.hypot(p.x - a / 2, p.z - b / 2) < 0.2; }, s: [number, number] = [Math.round(sx * 2), Math.round(sz * 2)], seen = new Set([key(...s)]), q = [s];
  while (q.length) { const [x, z] = q.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + a, Z = z + b, k = key(X, Z); if (!seen.has(k) && X / 2 >= BOUNDS.x0 && X / 2 <= BOUNDS.x1 && Z / 2 >= BOUNDS.z0 && Z / 2 <= BOUNDS.z1 && open(X, Z)) { seen.add(k); q.push([X, Z]); } } } return seen;
}
