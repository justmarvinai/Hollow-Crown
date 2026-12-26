/** Hartwood: the king's hunting forest. Glades are its rooms and rides its corridors, everything between them is too thick to walk through. The way in from Harrow Cross is on the east side, the King's Stand lies in the far north-west corner. */
import { hyp, fbm, noise, rng, ss } from '../math';
import { builder, lampsOf, solidsOf, trackMap, type Land, type Thing, type Tree } from '../land';
import type { NodeSpot } from '../../content/trades';
import type { Nook } from '../../content/wild';

type P2 = [number, number];
const BOUNDS = { x0: -87, x1: 81, z0: -64, z1: 63 };
/** middle, half length, half depth */
const GLADES: Record<string, [number, number, number, number]> = {
  woodgate: [71, 8, 9, 6.5], hearth: [50, 33, 12, 9], hollow: [44, -22, 15.5, 11.5], kennels: [10, 38, 15, 11], oak: [0, 1, 14, 11.5], pits: [8, -37, 14.5, 10], wallow: [-45, 36, 14.5, 11], beech: [-44, -27, 17.5, 11.5], sett: [-73, 8, 10, 8.5], standgate: [-75, -46, 10.5, 8.5],
  /** small ones without a name on the map */ logs: [26, 4.5, 7, 4.8], ford: [-22, 3, 6, 4.6], hermit: [25, -56, 7, 5], bank: [-15, 54, 8, 6], oratory: [71, -45, 8, 6.5], lost: [-70, 53, 8, 6], stones: [-13, -33, 6, 4.5], windfall: [28, 38, 5.5, 4.6],
  /** a bite out of the edge for each of his seats, and for the logs */ seat1: [40, 1.6, 4, 4], seat2: [-35, 0.8, 4, 4], seat3: [9.4, -18.6, 4, 3.4], heap1: [-0.8, 22, 6, 3.8], heap2: [53.6, -31.4, 4.6, 3.6], heap3: [-82, -49.5, 3.6, 3.4], climb: [44, -31.6, 4.4, 3.4],
};
/** half width, and the points a ride goes through */
const RIDES: [number, P2[]][] = [
  [3.1, [[84, 8], [70, 8], [50, 6], [26, 4], [0, 2], [-22, 3], [-50, 6], [-74, 8]]],
  [2.6, [[0, 2], [4, -16], [8, -36]]], [2.2, [[8, -36], [18, -47], [25, -55]]],
  [2.6, [[0, 2], [5, 20], [10, 38]]], [1.8, [[10, 38], [-3, 48], [-15, 54]]],
  [2.4, [[50, 6], [46, -8], [44, -22]]], [2.1, [[44, -22], [26, -31], [8, -36]]], [1.6, [[44, -22], [58, -35], [71, -45]]],
  [2.3, [[51, 6], [49, 19], [50, 33]]], [2.1, [[50, 33], [28, 38], [10, 38]]],
  [2.2, [[8, -36], [-13, -32], [-44, -27]]], [2.6, [[-44, -27], [-60, -38], [-75, -46]]],
  [2.4, [[-50, 6], [-45, -9], [-44, -27]]], [2.4, [[-50, 6], [-47, 21], [-45, 36]]],
  [1.7, [[-45, 36], [-29, 48], [-15, 54]]], [1.6, [[-45, 36], [-59, 46], [-70, 53]]], [2.1, [[-64, 6], [-65.5, -4], [-76, -17], [-75, -46]]],
];
const BOX = { x0: -98, z0: -76, w: 384, h: 302, s: 0.5 };
const ways = [...new Set(RIDES.map((r) => r[0]))].map((w) => [w, trackMap(RIDES.filter((r) => r[0] === w).map((r) => r[1]), BOX)] as const);
/** metres to the middle of the nearest ride, less where it is wide */
const trail = (x: number, z: number) => { let d = 99; for (const [w, f] of ways) d = Math.min(d, f(x, z) - w * 0.16); return d; };
/** The brook comes down from the north and leaves in the south. Where a ride meets it, it runs flat over gravel and everybody walks through */
export const brookX = (z: number) => -19.5 + 4.2 * Math.sin(z * 0.062 + 0.9) + 1.3 * Math.sin(z * 0.17);
const FORDS = [-32.4, 2.9, 52.2], WATER = -0.62;
const brook = (x: number, z: number) => Math.abs(x - brookX(z)) / 1.05 - 1.7 + (noise(x * 0.4 + 3, z * 0.4) - 0.5) * 0.8, ford = (z: number) => { let k = 0; for (const f of FORDS) k = Math.max(k, ss(4.4, 2.9, Math.abs(z - f))); return k; };
const pondD = (x: number, z: number) => { const d = brook(x, z); return d + ford(z) * 3; };

// ---------------------------------------------------------------- how far you are from the undergrowth
/** Distance to the edge of the wood: above zero in the open, below zero between the trees. Worked out once, on a grid */
const EDGE = (() => {
  const { x0, z0, w, h, s } = BOX, F = new Float32Array(w * h), D = new Float32Array(w * h).fill(99), G = Object.values(GLADES);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i * s, z = z0 + j * s; let f = -99; for (const [r, d] of ways) f = Math.max(f, r - d(x, z)); for (const [gx, gz, a, b] of G) f = Math.max(f, (1 - hyp((x - gx) / a, (z - gz) / b)) * Math.min(a, b)); F[j * w + i] = f + (fbm(x * 0.16 + 9, z * 0.16 + 4, 2) - 0.5) * 2.2 - 0.1; }
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i, f = F[n]!; if ([1, -1, w, -w].some((o) => F[n + o]! > 0 !== f > 0)) D[n] = Math.min(1, Math.abs(f) / Math.max(0.35, hyp(F[n + 1]! - F[n - 1]!, F[n + w]! - F[n - w]!) / (2 * s))); }
  for (let k = 0; k < 8; k++) for (let b = 1; b < h - 1; b++) for (let a = 1; a < w - 1; a++) { const i = k & 1 ? w - 1 - a : a, j = k & 2 ? h - 1 - b : b, n = j * w + i, p = Math.min(D[n - 1]!, D[n + 1]!), q = Math.min(D[n - w]!, D[n + w]!), m = Math.abs(p - q) >= s ? Math.min(p, q) + s : (p + q + Math.sqrt(2 * s * s - (p - q) ** 2)) / 2; if (m < D[n]!) D[n] = m; }
  for (let n = 0; n < D.length; n++) if (F[n]! < 0) D[n] = -D[n]!; return D;
})();
export const open = (x: number, z: number) => { const u = (x - BOX.x0) / BOX.s, v = (z - BOX.z0) / BOX.s, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= BOX.w - 1 || j >= BOX.h - 1) return -40; const n = j * BOX.w + i, a = u - i, b = v - j; return (EDGE[n]! * (1 - a) + EDGE[n + 1]! * a) * (1 - b) + (EDGE[n + BOX.w]! * (1 - a) + EDGE[n + BOX.w + 1]! * a) * b; };

// ---------------------------------------------------------------- the ground
const near = (k: string, x: number, z: number, m = 1) => { const [a, b, r, q] = GLADES[k]!; return hyp((x - a) / (r * m), (z - b) / (q * m)); };
const mudD = (x: number, z: number) => (hyp((x + 45) / 6.4, (z - 34.5) / 4.2) - 1) * 4.2 + (noise(x * 0.5, z * 0.5) - 0.5) * 1.6, ashD = (x: number, z: number) => hyp(x - 52.5, z - 30.6) - 3.9 + (noise(x * 0.6, z * 0.6) - 0.5) * 1.2, yardD = (x: number, z: number) => hyp((x - 10) / 1.5, z - 37) - 6.2 + (noise(x * 0.5 + 4, z * 0.5) - 0.5) * 1.8;
const pitD = (x: number, z: number) => { let d = 99; for (const [a, b] of PITS) d = Math.min(d, hyp(x - a, z - b) - 1.7); return d; };
const wornD = (x: number, z: number) => Math.min(trail(x, z), mudD(x, z), ashD(x, z), yardD(x, z), pitD(x, z));
/** holes with stakes in them */
export const PITS: [number, number][] = [[2.6, -40.6], [12.6, -41.4], [15.2, -34.4], [4.6, -32.6], [8.6, -37.6]];
const terrain = (x: number, z: number) => {
  const o = open(x, z), rough = 0.34 + 0.66 * ss(0.5, -7, o); let h = (fbm(x * 0.045 + 31, z * 0.045 + 7, 3) - 0.47) * 4.4 * rough + (fbm(x * 0.21 + 5, z * 0.21 + 5, 2) - 0.5) * 0.26;
  h += -2.7 * ss(1.15, 0.12, near('hollow', x, z)) + 1.2 * ss(1.5, 0.7, near('beech', x, z)) - 0.5 * ss(1.1, 0.3, near('wallow', x, z)) + 0.7 * ss(1.4, 0.4, near('oak', x, z)); h -= 0.1 * ss(1.6, 0.2, wornD(x, z));
  for (const [a, b] of PITS) { const d = hyp(x - a, z - b); if (d < 3) h += 0.2 * ss(2.6, 1.5, d) - 1.95 * ss(1.35, 0.9, d); }
  /* roots and leaves pile up at the edge */ h += 0.34 * ss(0.8, -1.6, o) * ss(-9, -3, o); const l = brook(x, z), F = ford(z); if (l < 4.6) { const bed = WATER - (0.62 - 0.5 * F) * ss(0.4, -1.4, l) + (0.3 - 0.14 * F) * Math.max(0, l); h += (Math.min(h, bed) - h) * ss(4.6, 0.3, l); } return h;
};

// ---------------------------------------------------------------- trees
const { PROPS, SOLIDS, put, bar } = builder();
/** may somebody stand behind this, as the camera sees it? Then its crown only throws a shadow */
const hides = (x: number, z: number, r: number, top: number) => { for (let q = z - 1.5; q > z - top * 0.8; q -= 1.5) for (let p = x - r; p <= x + r; p += r / 2) if (open(p, q) > -0.2) return true; return false; };
const SIZE: Record<string, [reach: number, top: number]> = { roakA: [4.6, 12], roakB: [4.2, 11], roakC: [5, 12.5], beechA: [3.8, 14], beechB: [3.6, 13], birchA: [2, 9.5], birchB: [1.9, 9], hazel: [1.5, 3], holly: [1.1, 3.2] };
export const TREES: Tree[] = (() => {
  const T: Tree[] = [], r = rng(77), S = 4.7; for (let gz = BOUNDS.z0 - 17; gz < BOUNDS.z1 + 12; gz += S) for (let gx = BOUNDS.x0 - 15; gx < BOUNDS.x1 + 15; gx += S) {
    const x = gx + (r() - 0.5) * S * 0.86, z = gz + (r() - 0.5) * S * 0.86, o = open(x, z), a = r(), b = r(), c = r(); if (o > -0.75 || brook(x, z) < 1.3) continue; const wet = ss(9, 4, brook(x, z)), be = ss(2.1, 1.25, near('beech', x, z)), bi = Math.max(wet * 0.6, ss(0.56, 0.66, fbm(x * 0.05 + 80, z * 0.05, 2)) * 0.8);
    const k = a < be ? (b < 0.5 ? 'beechA' : 'beechB') : a < be + bi ? (b < 0.5 ? 'birchA' : 'birchB') : b < 0.36 ? 'roakA' : b < 0.7 ? 'roakB' : 'roakC', s = (k[0] === 'r' && o > -2.2 ? 0.82 : 0.9) + 0.24 * c, [R, H] = SIZE[k]!; T.push({ k, x, z, ry: b * 40, s, bare: hides(x, z, R * s * 1.1, H * s) });
  }
  /* the undergrowth: hazel and holly where the light gets in */ const U = 2.7; for (let gz = BOUNDS.z0 - 6; gz < BOUNDS.z1 + 8; gz += U) for (let gx = BOUNDS.x0 - 10; gx < BOUNDS.x1 + 10; gx += U) { const x = gx + (r() - 0.5) * U, z = gz + (r() - 0.5) * U, o = open(x, z), a = r(), b = r(), c = r(); if (o > -0.95 || o < -8 || brook(x, z) < 0.7 || T.some((t) => t.k[1] !== 'a' && t.k !== 'holly' && Math.abs(t.x - x) < 1 && Math.abs(t.z - z) < 1)) continue; if (a > 0.42 * ss(-8, -2, o) + 0.12) continue; const k = b < 0.66 ? 'hazel' : 'holly', s = (0.7 + 0.5 * c) * (hides(x, z, 1, 3) ? 0.62 : 1); T.push({ k, x, z, ry: b * 40, s, bare: false }); }
  return T;
})();

{ // ---- what stands in the open: trunks to run into, stones, everything people have built
  for (const [k, x, z, s] of [['kingoak', 0, -4.2, 1], ['roakA', 44, -30.4, 0.95], ['roakB', 11, -5.6, 0.9], ['roakA', -11.4, 8, 0.86], ['beechA', -52, -30, 1], ['beechB', -46.6, -22.4, 1], ['beechA', -38.6, -30.8, 1.05], ['beechB', -34.6, -23.4, 0.95], ['roakC', -52.6, 41, 0.86], ['roakA', -38.4, 40.6, 0.9], ['roakB', -36.6, 31.8, 0.82], ['roakC', -54, 31.4, 0.84], ['roakB', 36.4, -25.8, 0.9], ['birchA', 52.6, -17, 1]] as const) { TREES.push({ k, x, z, ry: x, s, bare: true }); SOLIDS.push({ x, z, r: (k[0] === 'k' ? 2.15 : k[0] === 'r' ? 0.86 : k[1] === 'e' ? 0.7 : 0.3) * s }); }
}
/** where he sits: x, z, which way */
/** the charcoal burners' mound */
export const CLAMP = [54.4, 29.8] as const;
export const SEATS: [number, number, number][] = [[40, 1.4, 0.2], [-35, 0.4, -0.15], [9.6, -19.4, 0.5]];
/** logs, and which way they roll */
const PILES: [number, number, number][] = [[26, 0.8, 0.05], [-3.6, 21.6, 1.35], [53, -31.6, -0.6], [-45.4, 27.4, 0.05], [-82.6, -50.4, 0.95], [10.4, -45.5, -0.08]];
{ // ---- the way in
  put('woodgate', 76, 8, 0.95, 1.05); bar(74.1, 10.6, 74.4, 10.4, 0.42); bar(77.7, 5.5, 77.9, 5.2, 0.42); for (const [x, z, a] of [[73.4, 13, 1.2], [78.4, 2.6, 1.4]] as const) { put('palisade', x, z, a); bar(x - Math.cos(a) * 1.4, z + Math.sin(a) * 1.4, x + Math.cos(a) * 1.4, z - Math.sin(a) * 1.4, 0.2); } put('ridepost', 64, 3.4, 0.4, 1, 0.24);
  // ---- the burners: one stack that smoulders, two huts, and everything that will be burnt next
  put('clamp', CLAMP[0], CLAMP[1], 0.6, 1, 2.35); put('turfhut', 45.2, 27.2, 0.5, 1, 1.5); put('turfhut', 41.8, 32.6, 1.15, 0.94, 1.42); put('woodstack', 49.4, 26, 0.06, 1); bar(48.4, 26, 50.4, 26, 0.45); put('woodstack', 59, 34, 1.2, 1); bar(58.7, 33.2, 59.3, 34.9, 0.45); put('chopblock', 56.2, 36.8, 0, 1, 0.42); put('lamp', 43.6, 36.8, 0.3);
  // ---- where Perrin sits
  put('ridepost', 47.8, -11.4, 2.2, 1, 0.24);
  // ---- the kennels, and the house of the man who keeps them
  put('kennels', 11.4, 30.6, 0); bar(7.8, 30.4, 15, 30.4, 1.3); for (const own of ['kennelshut', 'kennelopen']) PROPS.push({ k: own, x: 11.4, z: 30.6, ry: 0, s: 1, y: 0, own }); put('lodgehut', 1.4, 33.4, 0.42); bar(0.2, 33.9, 2.6, 32.9, 2.25); put('hides', 19.6, 32.6, -0.5); bar(18.7, 32.1, 20.5, 33.1, 0.2); put('hides', 21.6, 36, -0.9); bar(21, 35.2, 22.2, 36.8, 0.2); put('antlerheap', 5.2, 32.2, 0.4, 0.9, 0.55); put('chopblock', 17, 42.6, 0.4, 1, 0.42); put('lamp', 5, 36.8, 1.2); put('ridepost', 8.4, 24.4, 1.3, 1, 0.24);
  // ---- under the oldest tree
  put('hornpost', -5.6, -4.6, 0.3, 1.1, 0.24); put('ridepost', 6.6, 6.2, 0.9, 1, 0.24); put('ridepost', -7.4, -1.6, -0.6, 1, 0.24); put('saltlick', 7.4, -8.4, 0.4, 1.1, 0.4);
  // ---- pits, nets, and whoever dug them
  for (const [i, [x, z]] of PITS.entries()) { put('pitstakes', x, z, i * 1.9, 1); SOLIDS.push({ x, z, r: 1.32 }); } for (const [x, z, a] of [[-2.8, -43.4, 0.5], [0, -44.8, 0.35], [19.6, -39.4, -1.1], [20.4, -36.4, -1.5]] as const) { put('toils', x, z, a); bar(x - Math.cos(a) * 1.4, z + Math.sin(a) * 1.4, x + Math.cos(a) * 1.4, z - Math.sin(a) * 1.4, 0.12); }
  // ---- mud
  put('windfall', -54.6, 36.8, 1.1, 0.9); bar(-55.9, 39.2, -53.4, 34.6, 0.5); put('rotlog', -37.6, 44, 0.5); bar(-38.8, 44.6, -36.4, 43.3, 0.3); put('snag', -50.8, 27.6, 0.3, 0.9, 0.4); put('oldstub', -40.8, 35.2, 1, 1, 0.55); put('oldstub', -47.4, 43.6, 2, 0.9, 0.5); put('saltlick', -42.6, 28.6, 1, 1, 0.4);
  // ---- the hall of beeches
  put('mrockB', -56.6, -21, 1, 1.1, 0.7); put('mrockA', -31.6, -33.4, 2, 1, 1); put('rotlog', -49.6, -35, 0.2, 1.1); bar(-51.2, -34.7, -48, -35.3, 0.3);
  // ---- where the badgers were first
  put('settmouth', -77.6, 2.4, 0.42, 1.05); bar(-81.4, 3.4, -78.9, 4.3, 1.1); bar(-75.5, 3.2, -73.4, 1.4, 1.2); bar(-80, 0.4, -75.4, -0.4, 2.2); put('smokerack', -69.4, 3.2, 0.3); bar(-70.3, 3.5, -68.5, 2.9, 0.45); put('hides', -67.6, 12, 2.5, 0.95); bar(-68.3, 11.4, -66.9, 12.6, 0.2); put('lamp', -73.4, 5.6, -0.6); put('mrockC', -80.4, 13, 0.6, 0.8, 1.05);
  // ---- the last gate
  put('woodgate', -76.4, -52.4, 0.1, 1.1); bar(-79.4, -52.2, -79.2, -52.2, 0.42); bar(-73.6, -52.6, -73.4, -52.6, 0.42); for (const [x, z, a] of [[-81.2, -51.8, 0.2], [-71.4, -53.2, -0.2]] as const) { put('palisade', x, z, a); bar(x - 1.4, z, x + 1.4, z, 0.2); } put('butt', -68.4, -51, -0.4, 1); bar(-69, -51.2, -67.8, -50.8, 0.5); put('butt', -66.2, -48.6, -0.8, 0.95, 0.6); put('brazier', -79, -48.6, 0, 1, 0.36); put('brazier', -73.2, -48.9, 0.8, 1, 0.36);
  // ---- small places without a name
  for (const [x, z, a] of SEATS) { const n = SEATS.findIndex((s) => s[0] === x) + 1; for (const down of [0, 1]) PROPS.push({ k: down ? 'highseat_down' : 'highseat', x, z, ry: a + (down ? Math.PI : 0), s: 1, y: 0, own: down ? `seatdown${n}` : `seat${n}` }); SOLIDS.push({ x, z, r: 1.05 }); }
  /* somebody has been up there since yesterday, see FOLK.perrin */ put('perchlimb', 44, -30.4, 0, 1);
  for (const [x, z, a] of PILES) { put('lograck', x, z, a, 1); bar(x - Math.cos(a) * 1.5, z + Math.sin(a) * 1.5, x + Math.cos(a) * 1.5, z - Math.sin(a) * 1.5, 0.95); }
  put('hermithut', 26, -58.2, -0.15, 1); SOLIDS.push({ x: 26, z: -58.2, r: 1.75 }); put('chopblock', 30, -55.4, 1, 0.9, 0.4); put('oratory', 72, -48.6, -0.15, 1.05); bar(69.9, -50.2, 74, -50.8, 0.35); bar(69.8, -50, 69.6, -47.4, 0.35); bar(74.2, -50.6, 74.4, -48, 0.35); bar(71.2, -49.6, 72.6, -49.8, 0.5);
  for (const [k, x, z, a, s] of [['henge0', -13.4, -36.2, 0.1, 1], ['henge1', -10, -34.6, -0.7, 0.95], ['henge2', -9.4, -31.2, -1.3, 1], ['henge1', -16.8, -34.4, 0.8, 0.9], ['henge2', -17.4, -30.6, 1.5, 1.05]] as const) put(k, x, z, a, s, 0.72 * s); put('windfall', 28.4, 35.4, -0.12, 1); bar(25.4, 35.1, 31, 35.8, 0.5);
  put('mrockA', -8.6, 56.6, 0.4, 0.9, 0.9); put('mrockB', -66.4, 57, 1.4, 1, 0.65); put('mrockC', 60.4, -17.4, 2, 0.8, 1.05); put('mrockB', 36.4, -14.6, 0.2, 1, 0.65); put('turfhut', -72.4, 49.4, 0.9, 0.95, 1.4); put('woodstack', -66.6, 49, -0.3, 0.9); bar(-67.4, 48.8, -65.8, 49.2, 0.4); put('snag', 34.8, 41.2, 1, 0.8, 0.36); put('mrockB', -28.6, 0.2, 0.7, 0.9, 0.6); put('mrockA', -16.4, 6.6, 1.7, 0.75, 0.75);
}
const THINGS: Thing[] = [{ kind: 'barrel', x: 46.4, z: 37 }, { kind: 'barrel', x: 3.4, z: 37.4 }, { kind: 'barrel', x: 17.6, z: 34.2 }, { kind: 'barrel', x: -69.6, z: 6.4 }, { kind: 'barrel', x: -81, z: -46.2 }, { kind: 'barrel', x: 20.4, z: -41.6 }, { kind: 'hive', x: -38.4, z: -18.8 }, { kind: 'hive', x: 57.6, z: -20 },
  { kind: 'sack', x: 47.4, z: 25.4 }, { kind: 'sack', x: 46.8, z: 26 }, { kind: 'crate', x: 60.2, z: 31.6 }, { kind: 'pot', x: 5.8, z: 34.6 }, { kind: 'crate', x: 16.6, z: 31.2 }, { kind: 'sack', x: 18, z: 31.4 }, { kind: 'crate', x: -71.4, z: 12.6 }, { kind: 'crate', x: -72.4, z: 13.2 }, { kind: 'pot', x: -67.8, z: 5 }, { kind: 'crate', x: 22.2, z: -57.2 }, { kind: 'pot', x: 23.2, z: -57.8 }, { kind: 'sack', x: -74.8, z: 50.6 }, { kind: 'crate', x: -64.6, z: 50.4 }, { kind: 'crate', x: -2.4, z: -41 }, { kind: 'pot', x: -1.6, z: -40.4 }];
const NODES: NodeSpot[] = [
  { id: 'v1', k: 'iron', x: -24.2, z: -26.8, ry: 0.6 }, { id: 'v2', k: 'iron', x: -10.4, z: 49.6, ry: 2.2 }, { id: 'v3', k: 'silver', x: -27.8, z: -32.2, ry: 1.4 }, { id: 'v4', k: 'silver', x: 62.6, z: -37.8, ry: 0.4 }, { id: 'v5', k: 'silver', x: -64.4, z: 55.6, ry: 2.6 }, { id: 'v6', k: 'star', x: 77, z: -44.6, ry: 5 }, { id: 'v7', k: 'star', x: -72.6, z: -9.4, ry: 1.2 }, { id: 'v8', k: 'copper', x: 63.6, z: 11.8, ry: 3 },
  { id: 't1', k: 'oak', x: 33.4, z: -17.6, ry: 1, s: 0.9 }, { id: 't2', k: 'oak', x: 21, z: 43.8, ry: 4, s: 0.9 }, { id: 't3', k: 'yew', x: 77.4, z: -40.2, ry: 0.4 }, { id: 't4', k: 'yew', x: 20.6, z: -55.6, ry: 2 }, { id: 't5', k: 'yew', x: -57.6, z: -35.4, ry: 5 }, { id: 't6', k: 'thorn', x: -32, z: 44.8, ry: 1.7 }, { id: 't7', k: 'thorn', x: -68, z: -39.6, ry: 3.2 }, { id: 't8', k: 'ash', x: 59.4, z: 29.4, ry: 0.8, s: 0.9 },
  { id: 'h1', k: 'garlic', x: 33.6, z: -21.4 }, { id: 'h2', k: 'garlic', x: 56.4, z: -24.6 }, { id: 'h3', k: 'garlic', x: -14.6, z: -0.6 }, { id: 'h4', k: 'borage', x: -58.6, z: -28.2 }, { id: 'h5', k: 'borage', x: 66.4, z: -40.6 }, { id: 'h6', k: 'borage', x: -20.4, z: 56.6 }, { id: 'h7', k: 'cep', x: 21.6, z: -51.6 }, { id: 'h8', k: 'cep', x: -37.8, z: -34.6 }, { id: 'h9', k: 'cep', x: -73, z: 55.6 }, { id: 'h10', k: 'cep', x: 37.6, z: 34.6 }, { id: 'h11', k: 'cep', x: -77.4, z: -22.4 },
  { id: 'w1', k: 'water', x: brookX(8.6) + 4.6, z: 7.4, to: [brookX(9.4), 9.4] }, { id: 'w2', k: 'water', x: brookX(48) + 4.6, z: 49, to: [brookX(47), 47] }, { id: 'w3', k: 'water', x: brookX(-28) - 4, z: -28, to: [brookX(-27), -27], deep: true },
];
/** the gate in front of the hound runs */
export const KENNEL: [number, number] = [11.4, 32.6];
export const HERMIT: [number, number] = [27.6, -55.4];
const NOOKS: Nook[] = [
  { id: 'camp1', k: 'camp', x: 49.4, z: 34.2 }, { id: 'button', k: 'pet', who: 'button', quest: 'button', x: 47.2, z: 35.5, ry: 1.5 }, { id: 'font1', k: 'font', x: 68.2, z: -46.2, ry: 0.4 }, { id: 'post1', k: 'post', x: 60, z: 10.6, ry: 0.2 }, { id: 'post2', k: 'post', x: 15.6, z: 6.2, ry: 0.1 }, { id: 'post3', k: 'post', x: -30.4, z: 8, ry: -0.2 }, { id: 'post4', k: 'post', x: -61.2, z: 3.6, ry: 0.3 }, { id: 'post5', k: 'post', x: -74.6, z: -34.2, ry: 0.5 },
  { id: 'seat1', k: 'seat', x: SEATS[0]![0], z: SEATS[0]![1], r: 2.5, deed: 'seat1' }, { id: 'seat2', k: 'seat', x: SEATS[1]![0], z: SEATS[1]![1], r: 2.5, deed: 'seat2' }, { id: 'seat3', k: 'seat', x: SEATS[2]![0], z: SEATS[2]![1], r: 2.5, deed: 'seat3' }, { id: 'gates1', k: 'gates', x: KENNEL[0], z: KENNEL[1], r: 3.2, need: 'kennels', deed: 'kennels' },
  { id: 'doll1', k: 'doll', x: 57.6, z: 26.2, ry: 5.6 }, { id: 'doll2', k: 'doll', x: -11.4, z: -29.6, ry: 0.4 }, { id: 'doll3', k: 'doll', x: 75.6, z: -47.2, ry: 5.4 }, { id: 'doll4', k: 'doll', x: -81.6, z: 7.4, ry: 1 }, { id: 'doll5', k: 'doll', x: -11, z: 59.4, ry: 3 }, { id: 'page15', k: 'page', x: -60, z: -20.8, ry: 0.6 }, { id: 'page16', k: 'page', x: 23.6, z: -54, ry: 2 }, { id: 'page17', k: 'page', x: 2.8, z: 37.2, ry: 1.1 },
  { id: 'dig8', k: 'dig', x: -13.4, z: -32.6 }, { id: 'dig9', k: 'dig', x: 34.2, z: 36.4 }, { id: 'bramble1', k: 'bramble', x: -61.6, z: 47.8, ry: 0.9, r: 2.2, wall: [-62.6, 46.6, -60.6, 49, 1] }, { id: 'log1', k: 'log', x: 60.6, z: -37.4, ry: 0.9, r: 2.2, wall: [59.6, -38.6, 61.6, -36.2, 1], gives: 'draw8' }, { id: 'sunk1', k: 'sunk', x: brookX(57) + 4.4, z: 56, to: [brookX(58), 58], r: 2.4, gives: 'draw9' },
];

/** flowers: which, how many, where */
const shade = (x: number, z: number) => ss(1.4, -1, open(x, z)), edge = (x: number, z: number) => { const o = open(x, z); return ss(-5, -1, o) * ss(3, 0.8, o); }, dry = (x: number, z: number) => ss(0.2, 1, brook(x, z));
const DRIFTS: Land['drifts'] = [
  ['bell', 13, 0.09, 210, 0.36, 0.5, 0.9, 1.1, (x, z) => Math.max(ss(1.35, 0.85, near('hollow', x, z)), 0.5 * shade(x, z) * ss(-9, -5, open(x, z))) * dry(x, z)], ['fern', 2.1, 0.14, 45, 0.36, 0.5, 1.4, 1.15, (x, z) => ss(0.9, -0.6, open(x, z)) * ss(-10, -7, open(x, z)) * dry(x, z)], ['anem', 5, 0.17, 130, 0.5, 0.6, 1, 1.2, (x, z) => edge(x, z) * dry(x, z)], ['fox', 0.5, 0.2, 20, 0.46, 0.56, 1.3, 1.2, (x, z) => edge(x, z) * dry(x, z)],
  ['brake', 1.1, 0.12, 71, 0.4, 0.52, 1.6, 1.1, (x, z) => ss(0.6, -1, open(x, z)) * ss(-12, -8, open(x, z)) * dry(x, z)], ['butter', 2.4, 0.16, 97, 0.52, 0.62, 1.2, 1.3, (x, z) => ss(1.5, 4, open(x, z))], ['daisy', 2.2, 0.13, 80, 0.54, 0.64, 1.2, 1.3, (x, z) => ss(2, 5, open(x, z))], ['parsley', 1.2, 0.12, 120, 0.5, 0.62, 1.5, 1, edge],
];
const CHESTS: Land['chests'] = [{ id: 'lostcamp', x: -74, z: 56.8, ry: 0.7 }, { id: 'oratory', x: 76.6, z: -46.6, ry: -0.7 }, { id: 'kennels', x: -1.8, z: 37, ry: 0.8 }]; for (const c of CHESTS) SOLIDS.push({ x: c.x, z: c.z, r: 0.5 });
SOLIDS.push(...solidsOf(NODES, NOOKS));
/** wire on the ground */
const TRAPS: [number, number][] = [[6, -36.2], [10.4, -34], [11.6, -38], [5.8, -41.2], [0.2, -37], [17.2, -37.4], [9.6, -42.8], [1.4, -33.6], [20.6, -48.6], [55, -31.4], [-58.4, 9], [-62.8, 5.2], [-66.4, 8.8], [-78.6, -9.4], [-77, -20], [-29.6, 45.4], [-55, 44.6], [-47.2, 15.4], [33.6, -29.2], [-70, 7.4]];
export const WOOD: Land = {
  id: 'wood', peace: false, inside: false, levels: [9, 12], stern: [2.0, 1.95], bounds: BOUNDS, map: { x0: -92, x1: 86, z0: -69, z1: 68 }, start: [71.5, 8, -Math.PI / 2], fine: [-100, 96, -82, 78], far: { at: [0, 0], r: [120, 160] }, castle: null, view: undefined,
  places: { woodgate: { x: 71, z: 8, r: 8 }, hearth: { x: 50, z: 33, r: 10 }, hollow: { x: 44, z: -22, r: 13 }, kennels: { x: 10, z: 38, r: 13 }, kingoak: { x: 0, z: 1, r: 12 }, pits: { x: 8, z: -37, r: 12 }, wallow: { x: -45, z: 36, r: 13 }, beechhall: { x: -44, z: -27, r: 14 }, settmouth: { x: -73, z: 8, r: 9 }, standgate: { x: -75, z: -46, r: 9 } },
  chests: CHESTS, traps: TRAPS, piles: PILES, things: THINGS, props: PROPS, solids: SOLIDS, height: terrain, wornD, stoneD: () => 99, lamps: lampsOf(PROPS, terrain), sun: [-0.62, 0.62, -0.42], barley: () => 0, wort: () => 0, pondD, water: WATER, pond: [-30, -8, -76, 75], drifts: DRIFTS, nodes: NODES, nooks: NOOKS,
  open, trees: TREES, gates: [{ id: 'town', to: 'cross', at: 'west', x: 80, z: 8, r: 2, out: [1, 0], spawn: [71.5, 8, -Math.PI / 2] }, { id: 'sett', to: 'sett', at: 'mouth', x: -76.4, z: 4.7, r: 0.9, out: [-0.42, -0.9], spawn: [-73.8, 8.2, 1.1] }],
};
