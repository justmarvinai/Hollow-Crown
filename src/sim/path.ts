/** Finding a way round things. A grid over the region, filled in only where somebody asks, and a search across it. Enemies feel their way along walls first and ask here when that hasn't got them anywhere. */
import { hyp } from './math';
import { BOUNDS, land, resolve, type Land } from './field';

const CELL = 0.7, R = 0.44;
type Grid = { w: number; h: number; x0: number; z0: number; /** 0 = nobody has looked yet, 1 = free, 2 = something stands there */ is: Uint8Array };
const grids = new Map<Land, Grid>();
function grid(): Grid { let g = grids.get(land); if (!g) { const w = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CELL) + 1, h = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CELL) + 1; g = { w, h, x0: BOUNDS.x0, z0: BOUNDS.z0, is: new Uint8Array(w * h) }; grids.set(land, g); } return g; }
const free = (g: Grid, i: number, j: number) => { if (i < 0 || j < 0 || i >= g.w || j >= g.h) return false; const n = j * g.w + i; if (!g.is[n]) { const x = g.x0 + i * CELL, z = g.z0 + j * CELL, p = { x, z }; resolve(p, R); g.is[n] = hyp(p.x - x, p.z - z) > 0.22 ? 2 : 1; } return g.is[n] === 1; };
type P = { x: number; z: number };
/** can somebody walk straight from a to b? */
export function clear(a: P, b: P): boolean { const g = grid(), l = hyp(b.x - a.x, b.z - a.z), n = Math.ceil(l / 0.35); for (let k = 1; k < n; k++) { const u = k / n; if (!free(g, Math.round((a.x + (b.x - a.x) * u - g.x0) / CELL), Math.round((a.z + (b.z - a.z) * u - g.z0) / CELL))) return false; } return true; }
const NEAR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]] as const;
/** the nearest free square to a point */
function snap(g: Grid, p: P): [number, number] | null { const i = Math.round((p.x - g.x0) / CELL), j = Math.round((p.z - g.z0) / CELL); for (let r = 0; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && free(g, i + a, j + b)) return [i + a, j + b]; return null; }
/** corners to walk past on the way from a to b. Empty = straight there, null = no way within reach */
export function route(a: P, b: P, most = 5000): [number, number][] | null {
  if (clear(a, b)) return []; const g = grid(), s = snap(g, a), e = snap(g, b); if (!s || !e) return null; const start = s[1] * g.w + s[0], end = e[1] * g.w + e[0], cost = new Map<number, number>([[start, 0]]), from = new Map<number, number>(), heap: [number, number][] = [], shut = new Set<number>();
  const guess = (n: number) => { const dx = Math.abs((n % g.w) - e[0]), dz = Math.abs(Math.floor(n / g.w) - e[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const push = (n: number, f: number) => { let i = heap.push([f, n]) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; } }, pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l; if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; } } return top[1]; };
  push(start, guess(start)); let best = start, bg = guess(start); for (let k = 0; heap.length && k < most; k++) { const n = pop(); if (shut.has(n)) continue; shut.add(n); if (n === end) { best = n; break; } const h = guess(n); if (h < bg) { bg = h; best = n; } const i = n % g.w, j = Math.floor(n / g.w), c = cost.get(n)!; for (const [x, z, d] of NEAR) { if (!free(g, i + x, j + z) || (x && z && (!free(g, i + x, j) || !free(g, i, j + z)))) continue; const q = (j + z) * g.w + i + x, w = c + d; if (w < (cost.get(q) ?? 1e9)) { cost.set(q, w); from.set(q, n); push(q, w + guess(q)); } } }
  if (best === start) return null; const back: [number, number][] = []; for (let n: number | undefined = best; n !== undefined && n !== start; n = from.get(n)) back.push([g.x0 + (n % g.w) * CELL, g.z0 + Math.floor(n / g.w) * CELL]); back.reverse();
  // leave out every corner you can see past
  const out: [number, number][] = []; let at: P = a; for (let i = 0; i < back.length; ) { let j = back.length - 1; while (j > i && !clear(at, { x: back[j]![0], z: back[j]![1] })) j--; out.push(back[j]!); at = { x: back[j]![0], z: back[j]![1] }; i = j + 1; } return out;
}
