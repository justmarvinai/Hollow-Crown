/** The shape of the rose window: where every pane and every boss sits. In units of a square 920 wide, middle at 0. tools/rosedata.mjs hands the same shapes to the script that carves the frame */
import type { AbilityId } from '../content/abilities';
import type { Cls } from '../content/look';
import { nodesOf } from '../content/nodes';

export type Pt = [number, number];
export type Pane = { id: string; light: number; ring: number; edge: Pt[]; at: Pt; /** how big its sign may be */ size: number; key?: boolean };
export type Boss = { id: AbilityId; light: number; at: Pt; r: number };
export const SIDE = 920, HUB = 66, BAND: Pt = [413, 443], RIM = 458, BOSS = 32;
/** from where to where each ring of glass goes */
const RINGS: Pt[] = [[78, 134], [144, 204], [214, 274], [284, 342], [352, 403]], RIB = 9, BAR = 7;
const polar = (r: number, a: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
/** a piece of a ring with its corners cut */
function piece(r0: number, r1: number, a0: number, a1: number): Pt[] {
  const cut = 7, n = Math.max(2, Math.round(((a1 - a0) * r1) / 34)), o: Pt[] = [polar(r0 + cut, a0), polar(r1 - cut, a0)]; for (let i = 0; i <= n; i++) o.push(polar(r1, a0 + cut / r1 + ((a1 - a0 - (2 * cut) / r1) * i) / n)); o.push(polar(r1 - cut, a1), polar(r0 + cut, a1)); const m = Math.max(1, Math.round(((a1 - a0) * r0) / 34)); for (let i = 0; i <= m; i++) o.push(polar(r0, a1 - cut / r0 - ((a1 - a0 - (2 * cut) / r0) * i) / m)); return o;
}
/** straight up, lower right, lower left */
export const LIGHT_AT = [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6];
export function windowOf(cls: Cls): { panes: Pane[]; bosses: Boss[] } {
  const N = nodesOf(cls), panes: Pane[] = [], bosses: Boss[] = []; for (let light = 0; light < 3; light++) RINGS.forEach(([r0, r1], i) => {
    const ring = i + 1, L = N.filter((n) => n.light === light && n.ring === ring).sort((a, b) => a.at - b.at), rm = (r0 + r1) / 2, start = LIGHT_AT[light]! - Math.PI / 3 + RIB / 2 / rm + 0.004, whole = (Math.PI * 2) / 3 - RIB / rm - 0.008, bar = BAR / rm; let a = start; const put = (id: string, w: number) => { const n = N.find((q) => q.id === id)!; panes.push({ id, light, ring, edge: piece(r0, r1, a, a + w), at: polar(rm, a + w / 2), size: Math.min(r1 - r0, w * rm) * (n.key ? 0.74 : 0.6), key: n.key }); a += w + bar; };
    if (ring === 1) for (const n of L) put(n.id, (whole - 2 * bar) / 3); else if (ring === 5) { const k = L.find((n) => n.key)!, [x, y] = L.filter((n) => !n.key), w = whole - 2 * bar; put(x!.id, w * 0.31); put(k.id, w * 0.38); put(y!.id, w * 0.31); }
    else { // a pair has its ability between its two halves; the third pane stands alone, on alternating sides
      const [p, q, s] = L, ab = p!.up!, b = (BOSS * 2 + 3) / rm, rest = whole - b - 3 * bar, side = rest * 0.3, half = (rest - side) / 2, pair = () => { put(p!.id, half); bosses.push({ id: ab, light, at: polar(rm, a + b / 2), r: BOSS }); a += b + bar; put(q!.id, half); }; if (ring === 3) { pair(); put(s!.id, side); } else { put(s!.id, side); pair(); }
    }
  }); return { panes, bosses };
}
