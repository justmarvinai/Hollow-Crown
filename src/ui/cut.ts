/**
 * The interface is cut here: thin lines of gold with two lit sides, stones with facets, frames made of both.
 * Everything is a vector picture, so it is as sharp on a 4K monitor as on a laptop and weighs nothing.
 * No browser needed: these functions only write text (see tests/cut.test.ts).
 */
export type P = readonly [number, number];
type Ramp = readonly (readonly [number, string])[];
/** from the side in the dark to the side in the light */
export const GOLD: Ramp = [[-1, '#7c3d12'], [-0.6, '#b4611a'], [-0.15, '#dd8f28'], [0.3, '#f7bb3e'], [0.7, '#ffdc6e'], [1, '#fff3b4']];
export const STEEL: Ramp = [[-1, '#3c465c'], [-0.5, '#66738c'], [0, '#95a3bb'], [0.5, '#c4d0e2'], [1, '#f6faff']];
export const SKY: Ramp = [[-1, '#143a92'], [-0.4, '#2560d2'], [0.2, '#4a93f6'], [0.7, '#9accff'], [1, '#eaf6ff']];
export const RUBY: Ramp = [[-1, '#6c0d18'], [-0.3, '#b8182a'], [0.3, '#ea3c44'], [1, '#ffb0a4']];
export const LEAF: Ramp = [[-1, '#124a30'], [-0.3, '#1f8a4c'], [0.3, '#48c868'], [1, '#d2ffc8']];
export const NIGHT: Ramp = [[-1, '#0b2244'], [-0.3, '#1a3f7a'], [0.4, '#2c5cab'], [1, '#5e8fdc']];
const LIGHT: P = [-0.42, -0.908];

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function tone(r: Ramp, t: number): string { let i = 1; while (i < r.length - 1 && r[i]![0] < t) i++; const [a, x] = r[i - 1]!, [b, y] = r[i]!, k = Math.max(0, Math.min(1, (t - a) / (b - a))), p = hex(x), q = hex(y); return '#' + p.map((v, n) => Math.round(v + (q[n]! - v) * k).toString(16).padStart(2, '0')).join(''); }
const n1 = (v: number) => String(Math.round(v * 10) / 10), pt = (p: P) => `${n1(p[0])} ${n1(p[1])}`;
export const poly = (L: readonly P[], fill: string, more = '') => `<path d="M${L.map(pt).join('L')}Z" fill="${fill}"${more}/>`;
const line = (L: readonly P[], w: number, col: string, closed = false, more = '') => `<path d="M${L.map(pt).join('L')}${closed ? 'Z' : ''}" fill="none" stroke="${col}" stroke-width="${n1(w)}"${more}/>`;

type Ridge = { /** joined at the ends */ closed?: boolean; ramp?: Ramp; /** how long the ends taper to a point */ taper?: number; /** dark line round it */ edge?: number; dim?: number };
/** a bar with a crest along the middle: one side catches the light, the other doesn't. w = width */
export function ridge(L0: readonly P[], w: number, o: Ridge = {}): string {
  const ramp = o.ramp ?? GOLD, L: P[] = [...L0], W = L.map(() => w / 2);
  if (o.taper && !o.closed) for (const end of [0, 1]) { const a = end ? L.length - 1 : 0, b = end ? a - 1 : 1, [x, y] = L[a]!, [u, v] = L[b]!, d = Math.hypot(u - x, v - y), k = Math.min(0.45, o.taper / d); L.splice(end ? a : 1, 0, [x + (u - x) * k, y + (v - y) * k]); W.splice(end ? a : 1, 0, w / 2); W[end ? W.length - 1 : 0] = 0; }
  const n = L.length, seg = o.closed ? n : n - 1, N: P[] = []; for (let i = 0; i < seg; i++) { const a = L[i]!, b = L[(i + 1) % n]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([(b[1] - a[1]) / d, -(b[0] - a[0]) / d]); }
  const out = (i: number, s: number): P => { const p = L[i]!, a = N[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)]!, b = N[Math.min(seg - 1, i)] ?? a, k = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]), r = (W[i]! * s) / k; return [p[0] + (a[0] + b[0]) * r, p[1] + (a[1] + b[1]) * r]; };
  let s = o.edge === 0 ? '' : line(L, w + 2 * (o.edge ?? 1), '#050d1c', o.closed, ' stroke-opacity=".62" stroke-linejoin="miter"'); if (!o.taper) s += line(L, w * 0.8, tone(ramp, 0), o.closed); const dim = o.dim ?? 0;
  for (let i = 0; i < seg; i++) { const j = (i + 1) % n, a = L[i]!, b = L[j]!, m = N[i]!, t = m[0] * LIGHT[0] + m[1] * LIGHT[1]; s += poly([out(i, 1), out(j, 1), b, a], tone(ramp, t - dim)) + poly([a, b, out(j, -1), out(i, -1)], tone(ramp, -t - dim)); }
  return s;
}
const area = (L: readonly P[]) => L.reduce((s, a, i) => { const b = L[(i + 1) % L.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
/** a stone with one point: a facet for every side. table = how much of the middle is flat */
export function gem(L: readonly P[], ramp: Ramp = GOLD, o: { at?: P; table?: number; edge?: number } = {}): string {
  const c: P = o.at ?? [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length], f = area(L) > 0 ? 1 : -1, k = o.table ?? 0, inn = L.map((p): P => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); let s = o.edge === 0 ? '' : line(L, 2 * (o.edge ?? 1.1), '#050d1c', true, ' stroke-opacity=".7"'); s += poly(L, tone(ramp, -0.1));
  L.forEach((a, i) => { const j = (i + 1) % L.length, b = L[j]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = f * (((b[1] - a[1]) / d) * LIGHT[0] - ((b[0] - a[0]) / d) * LIGHT[1]); s += poly(k ? [a, b, inn[j]!, inn[i]!] : [a, b, c], tone(ramp, t)); }); if (k) s += poly(inn, tone(ramp, 0.42)); return s;
}
export const ngon = (x: number, y: number, r: number, n: number, a = 0): P[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a + (i / n) * 2 * Math.PI), y + r * Math.sin(a + (i / n) * 2 * Math.PI)] as P);
export const diamond = (x: number, y: number, a: number, b = a): P[] => [[x, y - b], [x + a, y], [x, y + b], [x - a, y]];
/** a box with cut corners. The cuts go top left, top right, bottom right, bottom left */
export const box = (x: number, y: number, u: number, v: number, c: number | readonly [number, number, number, number]): P[] => { const [a, b, d, e] = typeof c === 'number' ? [c, c, c, c] : c, o: P[] = [[x + a, y], [u - b, y], [u, y + b], [u, v - d], [u - d, v], [x + e, v], [x, v - e], [x, y + a]]; return o.filter((p, i) => { const q = o[(i + 1) % o.length]!; return p[0] !== q[0] || p[1] !== q[1]; }); };
export const flipX = (L: readonly P[], w: number): P[] => L.map(([x, y]) => [w - x, y]), flipY = (L: readonly P[], h: number): P[] => L.map(([x, y]) => [x, h - y]);
/** a narrow leaf or grain with a crease, from a to b */
export const leaf = (a: P, b: P, w: number, ramp: Ramp = GOLD): string => { const m: P = [a[0] + (b[0] - a[0]) * 0.42, a[1] + (b[1] - a[1]) * 0.42], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P = [(-(b[1] - a[1]) / d) * w, ((b[0] - a[0]) / d) * w]; return gem([a, [m[0] + n[0], m[1] + n[1]], b, [m[0] - n[0], m[1] - n[1]]], ramp, { at: m, edge: 0.8 }); };
export const svg = (w: number, h: number, body: string, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
const down = (id: string, ...c: string[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((q, i) => `<stop offset="${n1((i / (c.length - 1)) * 100)}%" stop-color="${q.slice(0, 7)}"${q.length > 7 ? ` stop-opacity="${(parseInt(q.slice(7), 16) / 255).toFixed(2)}"` : ''}/>`).join('')}</linearGradient>`;

// ---------- frames that stretch. The cut widths belong to style.css
/** the big one: a gold line, blue wedges with a grain of gold on the corners, a finer line inside */
function panel(blue = true) {
  const S = 220; let b = ridge([[9.5, 9.5], [S - 9.5, 9.5], [S - 9.5, S - 9.5], [9.5, S - 9.5]], 2.8, { closed: true }) + ridge(box(21, 21, S - 21, S - 21, 15), 1.4, { closed: true, dim: 0.35, edge: 0 });
  for (const fx of [0, 1]) for (const fy of [0, 1]) { const f = (L: P[]) => { let q: P[] = L; if (fx) q = flipX(q, S); if (fy) q = flipY(q, S); return fx !== fy ? [...q].reverse() : q; }, w = f([[3, 3], [82, 3], [66, 17], [32, 17], [17, 32], [17, 66], [3, 82]]); b += poly(w, blue ? 'url(#w)' : '#0c2342') + ridge(w, 2.4, { closed: true }); const [g] = f([[13.5, 13.5]]), [a1, a2, c1, c2] = [f([[25, 10]])[0]!, f([[62, 10]])[0]!, f([[10, 25]])[0]!, f([[10, 62]])[0]!]; b += leaf(a1, a2, 2.6) + leaf(c1, c2, 2.6) + gem(diamond(g![0], g![1], 6.4)); }
  return svg(S, S, b, down('w', '#3a68c4', '#1c3f8a'));
}
/** list rows and pictures: cut corners, two lines */
function plate(on: boolean) {
  const S = 160, b = poly(box(5, 5, S - 5, S - 5, 20), `url(#f)`) + ridge(box(5, 5, S - 5, S - 5, 20), 3.2, { closed: true }) + ridge(box(14, 14, S - 14, S - 14, 16.5), 1.7, { closed: true, dim: on ? 0 : 0.2, edge: 0.6 }) + [[S - 3, 3, -1, 1], [S - 3, S - 3, -1, -1]].map(([x, y, u, v]) => gem([[x!, y!], [x! + 15 * u!, y!], [x!, y! + 15 * v!]], GOLD)).join('');
  return svg(S, S, b, on ? down('f', '#1c78b8', '#0f4d86') : down('f', '#0b1f3ae0', '#0a182ce6'));
}
/** a plain box: one thin line, small nicks at the corners */
function thin(on: boolean) { const S = 96, o = box(4, 4, S - 4, S - 4, 7); return svg(S, S, poly(o, 'url(#f)') + ridge(o, 2.2, { closed: true, dim: on ? 0 : 0.25 }) + ridge(box(9, 9, S - 9, S - 9, 5), 0.9, { closed: true, dim: 0.5, edge: 0 }), on ? down('f', '#1a80c2', '#0f5590') : down('f', '#0a1c34d8', '#081428e0')); }
/** small notes: dark, with a bracket at every corner */
function note() { const S = 72, f = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => { let q: P[] = [[4, 20], [4, 4], [24, 4]]; if (x) q = flipX(q, S); if (y) q = flipY(q, S); return ridge(q, 1.6, { taper: 6, dim: 0.1 }); }).join(''); return svg(S, S, poly(box(3, 3, S - 3, S - 3, 4), '#07142ad0') + f); }
/** a button: cut ends with two chevrons that cross */
function button(on: boolean) {
  const W = 200, H = 60, o = box(7, 6, W - 7, H - 6, 14); let b = poly(o, 'url(#f)') + poly(box(11, 10, W - 11, 28, [10, 10, 0, 0]), on ? '#ffffff22' : '#ffffff0c'); b += ridge(o, 2.8, { closed: true });
  for (const s of [0, 1]) { const f = (L: P[]) => (s ? [...flipX(L, W)].reverse() : L); b += ridge(f([[27, 17], [15, 30], [27, 43]]), 2.1, { taper: 4 }) + ridge(f([[20, 17.5], [32, 30], [20, 42.5]]), 2.1, { taper: 4 }) + gem(f(diamond(23.5, 30, 3.4)), on ? SKY : GOLD, { edge: 0.6 }); }
  return svg(W, H, b, on ? down('f', '#2fb2f2', '#1679c6', '#0d4f94') : down('f', '#12365c', '#0a2140'));
}
/** a tab that is open: blue light between two lines with a point in the middle of each */
function tab() { const W = 160, H = 56; return svg(W, H, poly(box(14, 11, W - 14, H - 11, 6), 'url(#f)') + ridge([[3, 11], [20, 6], [W - 20, 6], [W - 3, 11]], 2.2, { taper: 8 }) + ridge([[3, H - 11], [20, H - 6], [W - 20, H - 6], [W - 3, H - 11]], 2.2, { taper: 8 }), `<linearGradient id="f"><stop offset="0" stop-color="#1583c8" stop-opacity=".25"/><stop offset=".5" stop-color="#1c93dc"/><stop offset="1" stop-color="#1583c8" stop-opacity=".25"/></linearGradient>`); }
/** on and off */
function pill() { const W = 200, H = 44, o = box(4, 4, W - 4, H - 4, 9); return svg(W, H, poly(o, '#081428') + ridge(o, 2.2, { closed: true })); }
/** rows of names: two lines between hooked ends */
function banner(ramp: Ramp) {
  const W = 320, H = 100; let b = poly(box(26, 15, W - 26, H - 15, 0), 'url(#f)'); for (const y of [0, 1]) { const f = (L: P[]) => (y ? [...flipY(L, H)].reverse() : L); b += ridge(f([[44, 15], [W - 44, 15]]), 3, { taper: 5, ramp }); }
  for (const s of [0, 1]) { const f = (L: P[]) => (s ? flipX(L, W) : L), g = (L: P[]) => f(flipY(L, H)); b += ridge(f([[60, 9], [40, 9], [22, 26], [6, 26], [16, 38], [28, 38]]), 3.4, { taper: 9, ramp }) + ridge(g([[60, 9], [40, 9], [22, 26], [6, 26], [16, 38], [28, 38]]), 3.4, { taper: 9, ramp }) + ridge(f([[44, 24], [20, 50], [44, 76]]), 2.4, { taper: 6, ramp }) + ridge(f([[30, 24], [54, 50], [30, 76]]), 2.4, { taper: 6, ramp }) + gem(f(diamond(37, 50, 6)), SKY); }
  return svg(W, H, b, `<linearGradient id="f"><stop offset="0" stop-color="#0a1d3a" stop-opacity="0"/><stop offset=".22" stop-color="#0c2a55" stop-opacity=".94"/><stop offset=".78" stop-color="#0c2a55" stop-opacity=".94"/><stop offset="1" stop-color="#0a1d3a" stop-opacity="0"/></linearGradient>`);
}
/** a thin bar with pointed ends, empty inside */
function gauge(ramp: Ramp) { const W = 120, H = 30; return svg(W, H, poly([[12, 8], [W - 12, 8], [W - 5, 15], [W - 12, 22], [12, 22], [5, 15]], '#07142acc') + ridge([[13, 7], [W - 13, 7], [W - 5, 15], [W - 13, 23], [13, 23], [5, 15]], 2.2, { closed: true, ramp }) + gem([[0, 15], [7, 11], [9, 15], [7, 19]], ramp, { edge: 0.6 }) + gem([[W, 15], [W - 7, 11], [W - 9, 15], [W - 7, 19]], ramp, { edge: 0.6 })); }

// ---------- pieces with a size of their own
/** a place for a thing you wear */
function slot(on: boolean) { const S = 104; let b = ridge(box(8, 8, S - 8, S - 8, 7), 2.6, { closed: true }) + ridge(box(13, 13, S - 13, S - 13, 5), 1.1, { closed: true, dim: 0.35, edge: 0 }); for (const s of [0, 1]) { const f = (L: P[]) => (s ? [...flipX(L, S)].reverse() : L); b += gem(f(diamond(8, S / 2, 5.4, 7)), on ? SKY : GOLD); } return svg(S, S, b); }
/** the frame round the thing you point at: bright, with corners that stand off */
function aim() { const S = 104; let b = ridge(box(7, 7, S - 7, S - 7, 5), 2.4, { closed: true, dim: -0.2 }); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { let q: P[] = [[2, 26], [2, 2], [26, 2]]; if (x) q = flipX(q, S); if (y) q = flipY(q, S); b += ridge(q, 3, { taper: 7, dim: -0.15 }) + gem(diamond(x ? S - 7 : 7, y ? S - 7 : 7, 5), SKY); } return svg(S, S, b); }
/** a skill on the bar: ten thin sides */
function key(on: boolean) { const S = 104, c = S / 2, o = box(5, 5, S - 5, S - 5, 21); return svg(S, S, ridge(o, on ? 4 : 3.4, { closed: true, dim: on ? -0.25 : 0 }) + ridge(box(10.5, 10.5, S - 10.5, S - 10.5, 18.5), 1, { closed: true, dim: 0.4, edge: 0 }) + [[c, 4], [c, S - 4]].map(([x, y]) => gem(diamond(x!, y!, 6, 4), on ? SKY : GOLD, { edge: 0.8 })).join('')); }
/** what holds the two stones beside the bar */
function orb() { const S = 164, c = S / 2; let b = ''; for (const a of [-135, -45, 45, 135]) { const q = (a * Math.PI) / 180, u = Math.cos(q), v = Math.sin(q), at = (r: number, s: number): P => [c + u * r - v * s, c + v * r + u * s]; b += gem([at(80, 0), at(63, 9), at(55, 0), at(63, -9)], GOLD, { at: at(64, 0) }); } return svg(S, S, b + ridge([...ngon(c, c, 63.4, 14, Math.PI / 14), ngon(c, c, 63.4, 14, Math.PI / 14)[0]!].slice(0, 14), 8, { closed: true }) + ridge(ngon(c, c, 58, 14, Math.PI / 14), 1.2, { closed: true, dim: 0.5, edge: 0 })); }
/** round the small map */
function wheel() {
  const S = 236, c = S / 2, R = 98; let b = ridge(ngon(c, c, R, 24, Math.PI / 24), 5.4, { closed: true }) + ridge(ngon(c, c, R + 7.5, 24, Math.PI / 24), 1.3, { closed: true, dim: 0.3 }); const at = (a: number, r: number): P => [c + Math.cos(a) * r, c + Math.sin(a) * r];
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 - Math.PI / 2; if (i === 0) continue; b += gem([at(a, R + 15), at(a + 0.075, R + 3), at(a, R - 7), at(a - 0.075, R + 3)], i === 2 ? RUBY : SKY); }
  for (const s of [-1, 1]) { const f = (a: number, r: number) => at(-Math.PI / 2 + s * a, r); b += leaf(f(0.1, R + 1), f(0.2, R + 17), 3.4) + leaf(f(0.2, R + 1), f(0.36, R + 13), 3); } return svg(S, S, b + leaf([c, c - R + 2], [c, c - R - 20], 5) + gem(diamond(c, c - R + 1, 8, 9), SKY));
}
/** the level: eight points, a blue table */
function star() { const S = 96, c = S / 2; let b = ''; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI + Math.PI / 8, at = (r: number, d: number): P => [c + Math.cos(a + d) * r, c + Math.sin(a + d) * r]; b += gem([at(43, 0), at(28, 0.34), at(24, 0), at(28, -0.34)], GOLD, { at: at(30, 0) }); } return svg(S, S, b + poly(diamond(c, c, 34), 'url(#f)') + ridge(diamond(c, c, 34), 5, { closed: true }) + ridge(diamond(c, c, 26), 1.1, { closed: true, ramp: SKY, edge: 0 }), down('f', '#3a86f0', '#1a48a6')); }
/** what points at the row you are on */
function pointer() { const W = 74, H = 48, y = H / 2; return svg(W, H, ridge([[44, 5], [26, y], [44, H - 5]], 2.4, { taper: 6 }) + ridge([[56, 12], [70, y], [56, H - 12]], 2, { taper: 5 }) + ridge(diamond(24, y, 18), 3, { closed: true }) + gem(diamond(24, y, 13), SKY, { table: 0.42, edge: 0 })); }
const arrow = (ramp: Ramp = GOLD) => svg(30, 30, gem([[3, 15], [17, 6], [14, 15], [17, 24]], ramp, { at: [10, 15] }) + ridge([[19, 3], [28, 15], [19, 27]], 2, { taper: 4, ramp }));
/** the middle of a dividing line: a V, or a knot of diamonds for headings */
const vee = () => svg(64, 24, ridge([[0, 4], [14, 4], [32, 19], [50, 4], [64, 4]], 2.4) + gem([[20, 3], [44, 3], [32, 12]], GOLD));
const knot = () => svg(120, 28, ridge([[0, 14], [28, 14]], 2) + ridge([[92, 14], [120, 14]], 2) + leaf([44, 14], [22, 5], 2.8) + leaf([44, 14], [22, 23], 2.8) + leaf([76, 14], [98, 5], 2.8) + leaf([76, 14], [98, 23], 2.8) + ridge(diamond(50, 14, 9), 1.8, { closed: true }) + ridge(diamond(70, 14, 9), 1.8, { closed: true }) + gem(diamond(60, 14, 7, 9), SKY));
const bead = () => svg(28, 28, ridge(diamond(14, 14, 11), 2, { closed: true }) + gem(diamond(14, 14, 5.4), GOLD, { edge: 0 }));
/** the handle of a slider: a cut plate for the number */
const grip = () => { const W = 92, H = 40, o: P[] = [[14, 5], [W - 14, 5], [W - 4, 20], [W - 14, 35], [14, 35], [4, 20]]; let b = poly(o, 'url(#f)') + ridge(o, 2.3, { closed: true }); for (const s of [0, 1]) { const f = (L: P[]) => (s ? [...flipX(L, W)].reverse() : L); b += ridge(f([[21, 11], [13, 20], [21, 29]]), 1.7, { taper: 3 }) + ridge(f([[13, 12], [21, 20], [13, 28]]), 1.7, { taper: 3 }); } return svg(W, H, b, down('f', '#15324f', '#0a1a30')); };
const rail = () => svg(60, 20, ridge([[0, 5], [60, 5]], 2) + ridge([[0, 15], [60, 15]], 2));
/** a heater shield for signs that stand for a whole page */
function badge(on: boolean) { const W = 112, H = 128, o: P[] = [[56, 4], [76, 14], [104, 14], [102, 62], [88, 94], [56, 124], [24, 94], [10, 62], [8, 14], [36, 14]], i = o.map(([x, y]): P => [56 + (x - 56) * 0.8, 58 + (y - 58) * 0.8]); let b = poly(o, '#050d1c', ' stroke="#050d1c" stroke-width="3" stroke-opacity=".6"'); o.forEach((a, k) => { const j = (k + 1) % o.length, q = o[j]!, d = Math.hypot(q[0] - a[0], q[1] - a[1]), t = ((q[1] - a[1]) / d) * LIGHT[0] - ((q[0] - a[0]) / d) * LIGHT[1]; b += poly([a, q, i[j]!, i[k]!], tone(GOLD, t)); }); return svg(W, H, b + poly(i, 'url(#f)') + ridge(i, 1.6, { closed: true, dim: 0.2, edge: 0 }) + [[56, 6], [8, 52], [104, 52], [56, 122]].map(([x, y]) => gem(diamond(x!, y!, 6, 9), STEEL)).join(''), on ? down('f', '#35b9ff', '#1467b4') : down('f', '#173a63', '#0a1d38')); }
/** round stand for keys and small pictures */
const disc = (on: boolean) => { const S = 64, c = 32; return svg(S, S, poly(ngon(c, c, 25, 12, Math.PI / 12), 'url(#f)') + ridge(ngon(c, c, 26, 12, Math.PI / 12), 3.6, { closed: true }), on ? down('f', '#2fb2f2', '#0f5ea8') : down('f', '#15365a', '#091b34')); };
/** round a face */
function medal() { const S = 200, c = 100; let b = ridge(ngon(c, c, 88, 20, Math.PI / 20), 5, { closed: true }) + ridge(ngon(c, c, 80, 20, Math.PI / 20), 1.3, { closed: true, dim: 0.3, edge: 0 }); for (const s of [-1, 1]) for (const a of [0.55, 0.8, 1.05]) { const q = Math.PI / 2 + s * a, at = (r: number, d = 0): P => [c + Math.cos(q + d) * r, c + Math.sin(q + d) * r]; b += leaf(at(84), at(99, s * 0.1), 4); } return svg(S, S, b + gem(diamond(c, 190, 8, 9), SKY)); }
/** a hanging tag for keys */
const cloth = () => /* as wide as the word on it */ svg(40, 36, poly([[3, 0], [37, 0], [36, 30], [29, 27], [20, 34], [11, 28], [4, 31]], '#0b1e40e6') + poly([[3, 0], [37, 0], [36.8, 5], [3.2, 5]], '#1d3f78')).replace('<svg ', '<svg preserveAspectRatio="none" ');
/** the elite's bar carries this in the middle: steel hooks round a red stone */
const hooks = () => svg(120, 56, [0, 1].map((s) => { const f = (L: P[]) => (s ? flipX(L, 120) : L); return ridge(f([[4, 34], [30, 40], [48, 30], [50, 12], [40, 4]]), 5, { taper: 12, ramp: STEEL }) + ridge(f([[24, 48], [44, 44], [54, 36]]), 3.4, { taper: 7, ramp: STEEL }); }).join('') + ridge(diamond(60, 30, 15, 17), 3.2, { closed: true, ramp: STEEL }) + gem(diamond(60, 30, 10.5, 12), RUBY, { table: 0.4, edge: 0 }));

// ---------- duels (duel.css)
const AMBER: Ramp = [[-1, '#7a4a08'], [-0.3, '#c98a14'], [0.3, '#ffcf3c'], [1, '#fff4b8']];
/** a command: a dark blue label, notched where the key sits, pointed at the other end */
function cmd(on: boolean) {
  const W = 240, H = 64, o: P[] = [[12, 7], [W - 30, 7], [W - 6, 32], [W - 30, 57], [12, 57], [28, 32]]; let b = poly(o, 'url(#f)') + poly([[22, 11], [W - 32, 11], [W - 14, 29], [30, 29]], on ? '#ffffff26' : '#ffffff0d') + ridge(o, 2.8, { closed: true });
  b += ridge([[W - 38, 13], [W - 20, 32], [W - 38, 51]], 1.5, { taper: 4, dim: 0.2 }) + gem([[W - 34, 21], [W - 17, 32], [W - 34, 43], [W - 28, 32]], on ? SKY : GOLD, { edge: 0.6 }); return svg(W, H, b, on ? down('f', '#2fb2f2', '#1679c6', '#0d4f94') : down('f', '#14406e', '#0b2648', '#081c38'));
}
/** what its key sits in: a round stone in an eye of gold */
function bezel(r: Ramp) {
  const W = 100, H = 76, cx = 50, cy = 38, e: P[] = [[2, 38], [26, 12], [50, 5], [74, 12], [98, 38], [74, 64], [50, 71], [26, 64]]; let b = poly(e, '#07142ae8') + ridge(e, 3.4, { closed: true }) + ridge([[14, 38], [31, 19], [50, 13], [69, 19], [86, 38], [69, 57], [50, 63], [31, 57]], 1.3, { closed: true, dim: 0.35, edge: 0 });
  b += poly(ngon(cx, cy, 23, 24), '#050d1c') + gem(ngon(cx, cy, 21, 16, Math.PI / 16), r, { table: 0.74, edge: 0.8 }); for (const s of [-1, 1]) b += gem([[cx + s * 46, cy], [cx + s * 33, cy - 7], [cx + s * 29, cy], [cx + s * 33, cy + 7]], GOLD, { edge: 0.5 }); return svg(W, H, b);
}
/** left and right of who acts next: two long blades and a blue stone */
function brace() { const W = 92, H = 92, c: P = [30, 46]; return svg(W, H, leaf([86, 4], [38, 48], 4.6) + leaf([86, 88], [38, 44], 4.6) + leaf([70, 22], [14, 46], 3) + leaf([70, 70], [14, 46], 3) + ridge(diamond(c[0], c[1], 19), 3.2, { closed: true }) + gem(diamond(c[0], c[1], 13), SKY, { table: 0.42, edge: 0 })); }
/** under whoever has the turn */
function drop1() { const W = 60, H = 52; return svg(W, H, ridge([[4, 6], [30, 47], [56, 6]], 3.4, { taper: 8 }) + ridge(diamond(30, 20, 15, 17), 2.6, { closed: true }) + gem(diamond(30, 20, 10, 12), SKY, { table: 0.4, edge: 0 })); }
/** a face in the order of turns: a plain steel frame, or a white one for whoever it is */
function frame(on: boolean) { const S = 96, r: Ramp = on ? [[-1, '#c6d2e4'], [0, '#ffffff'], [1, '#ffffff']] : STEEL; return svg(S, S, ridge(box(5, 5, S - 5, S - 5, 5), on ? 5 : 3.6, { closed: true, ramp: r }) + (on ? '' : ridge(box(10, 10, S - 10, S - 10, 3), 1, { closed: true, dim: 0.5, edge: 0, ramp: STEEL }))); }
/** round a face in the party: gold, square, with a grain in each corner */
function face1() { const S = 108; return svg(S, S, ridge(box(6, 6, S - 6, S - 6, 4), 4, { closed: true }) + ridge(box(12.5, 12.5, S - 12.5, S - 12.5, 2), 1.2, { closed: true, dim: 0.35, edge: 0 }) + [[6, 6], [S - 6, 6], [6, S - 6], [S - 6, S - 6]].map(([x, y]) => gem(diamond(x!, y!, 5), GOLD, { edge: 0.6 })).join('')); }
/** a face standing on its point */
function lozenge(on: boolean) { const S = 160, c = 80; return svg(S, S, ridge(diamond(c, c, 72), 6, { closed: true }) + ridge(diamond(c, c, 62), 1.6, { closed: true, dim: 0.3, edge: 0 }) + [[c, 8], [S - 8, c], [c, S - 8], [8, c]].map(([x, y]) => gem(diamond(x!, y!, 7), on ? SKY : GOLD, { edge: 0.7 })).join('')); }
/** a red band with folded ends */
function ribbon() { const W = 260, H = 56, f = (L: P[], s: number) => (s ? [...flipX(L, W)].reverse() : L); let b = ''; for (const s of [0, 1]) b += poly(f([[2, 14], [44, 14], [44, 53], [2, 53], [16, 33]], s), '#7c230c') + ridge(f([[44, 53], [2, 53], [16, 33], [2, 14], [40, 14]], s), 2, { dim: 0.1 }) + poly(f([[30, 46], [44, 46], [44, 53]], s), '#3d0f05'); const o: P[] = [[30, 4], [W - 30, 4], [W - 30, 46], [30, 46]]; b += poly(o, 'url(#f)') + ridge(o, 2.6, { closed: true }); for (const s of [0, 1]) b += ridge(f([[39, 11], [49, 25], [39, 39]], s), 1.8, { taper: 3 }) + ridge(f([[47, 11], [57, 25], [47, 39]], s), 1.4, { taper: 3, dim: 0.3 }); return svg(W, H, b, down('f', '#d8501a', '#a93208', '#8a2606')); }
/** the point over whoever you are after */
const chevron = () => svg(64, 52, poly([[6, 6], [20, 6], [32, 18], [44, 6], [58, 6], [32, 32]], '#ffffff', ' stroke="#0a1428" stroke-width="3" stroke-opacity=".55" paint-order="stroke"') + poly([[14, 25], [22, 25], [32, 35], [42, 25], [50, 25], [32, 45]], '#dfeaff', ' stroke="#0a1428" stroke-width="3" stroke-opacity=".55" paint-order="stroke"'));
/** what holds the party together: a post with two stones, and a curled line at the top and the bottom. h = how tall, in the same measure as its width of 230 */
export function stall(h: number): string {
  const W = 230, x = 22; let b = poly(box(x - 5, 26, x + 5, h - 26, 0), 'url(#f)') + ridge([[x - 6, 14], [x - 6, h - 14]], 2) + ridge([[x + 6, 14], [x + 6, h - 14]], 2);
  for (const s of [0, 1]) { const f = (L: P[]) => (s ? [...flipY(L, h)].reverse() : L); b += ridge(f([[x - 6, 30], [x - 6, 6], [W - 34, 6], [W - 14, 12], [W - 6, 9], [W - 8, 3], [W - 14, 4]]), 2.4, { taper: 10 }) + ridge(f([[x + 6, 34], [x + 6, 13], [W - 60, 13], [W - 44, 17]]), 1.5, { taper: 8, dim: 0.2 }); }
  for (const y of h > 260 ? [h * 0.31, h * 0.69] : [h / 2]) b += gem([[x, y - 26], [x + 7, y - 13], [x, y - 8], [x - 7, y - 13]], GOLD) + gem([[x, y + 26], [x - 7, y + 13], [x, y + 8], [x + 7, y + 13]], GOLD) + ridge(diamond(x, y, 17), 3, { closed: true }) + gem(diamond(x, y, 11.5), SKY, { table: 0.42, edge: 0 });
  return svg(W, h, b, down('f', '#c0803a', '#8a5320', '#c0803a'));
}

/** everything style.css can ask for as var(--c-…) */
export const CUT: Record<string, () => string> = {
  panel, plate: () => plate(false), plate1: () => plate(true), thin: () => thin(false), thin1: () => thin(true), note, button: () => button(false), button1: () => button(true), tab, pill, banner: () => banner(GOLD), banner2: () => banner(STEEL), gauge: () => gauge(GOLD), gauge2: () => gauge(STEEL),
  slot: () => slot(false), slot1: () => slot(true), aim, key: () => key(false), key1: () => key(true), orb, wheel, star, pointer, arrow, vee, knot, bead, grip, rail, badge: () => badge(false), badge1: () => badge(true), cmd: () => cmd(false), cmd1: () => cmd(true), stone0: () => bezel(LEAF), stone1: () => bezel(SKY), stone2: () => bezel(RUBY), stone3: () => bezel(AMBER), stone4: () => bezel(NIGHT), brace, drop1, frame: () => frame(false), frame1: () => frame(true), face1, lozenge: () => lozenge(false), lozenge1: () => lozenge(true), ribbon, chevron, disc: () => disc(false), disc1: () => disc(true), medal, cloth, hooks,
};
export const dataUrl = (s: string) => `url("data:image/svg+xml,${s.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
/** hands all pieces to the style sheet */
export function lay(root: { setProperty(k: string, v: string): void }) { for (const [k, f] of Object.entries(CUT)) root.setProperty(`--c-${k}`, dataUrl(f())); }
