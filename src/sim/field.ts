/** The Field: the first playable place. Shape, walls and planting, shared by rules and rendering. */
import { fbm, noise, rng, ss } from './math';

export const BOUNDS = { x0: -29, x1: 33, z0: -19, z1: 19 };
export const CASTLE: [number, number] = [60, -260];
export const roadX = (z: number) => 4.2 * Math.sin(z * 0.075 + 0.5) - 1.5 + 30 * ss(-40, -230, z);
export const roadD = (x: number, z: number) => Math.abs(x - roadX(z)) / Math.sqrt(1 + (0.315 * Math.cos(z * 0.075 + 0.5)) ** 2);
/** cart track from the road to the barley */
export const trackZ = (x: number) => 3.4 + 1.3 * Math.sin(x * 0.22);
export const trackD = (x: number, z: number) => (x > roadX(3.4) - 0.5 && x < 24 ? Math.abs(z - trackZ(x)) + 3 * ss(17.5, 21.5, x) : 99);
export const wornD = (x: number, z: number) => Math.min(roadD(x, z), trackD(x, z) + 0.45);

const BE = 17.2;                      // western edge of the barley
export const barleyEdge = (z: number) => BE + 0.7 * Math.sin(z * 0.24) + (noise(z * 0.5, 3.3) - 0.5) * 1.5 + (noise(z * 1.7, 9.1) - 0.5) * 0.9;
export const barley = (x: number, z: number) => ss(barleyEdge(z) - 0.35, barleyEdge(z) + 0.75, x) * (1 - ss(58, 64, x)) * ss(-46, -43, z) * (1 - ss(36, 39, z));
/** crownwort grows where something bad happened */
export const wort = (x: number, z: number) => ss(6.4, 1.2, Math.hypot((x - 9.5) * 0.8, z + 7.5) + (noise(x * 0.5 + 5, z * 0.5) - 0.5) * 4);

export function height(x: number, z: number) {
  const r = Math.hypot(x, z), pd = wornD(x, z);
  let h = (fbm(x * 0.045 + 40, z * 0.045 + 40, 3) - 0.5) * 1.7 + (fbm(x * 0.22 + 9, z * 0.22 + 9, 2) - 0.5) * 0.24;
  h -= 0.12 * (1 - ss(0.7, 1.9, pd));
  const far = ss(55, 200, r); h += far * (fbm(x * 0.011 + 70, z * 0.011 + 20, 3) - 0.42) * 34;
  const hill = ss(100, 24, Math.hypot((x - CASTLE[0]) * 0.85, z - CASTLE[1])); return h * (1 - hill) + 30 * hill;
}

export type Solid = { x: number; z: number; r: number; x2?: number; z2?: number };   // circle, or capsule when x2/z2 are set
export type Prop = { k: string; x: number; z: number; ry: number; s?: number; y?: number };

export const PROPS: Prop[] = [];
export const SOLIDS: Solid[] = [];
const put = (k: string, x: number, z: number, ry = 0, s = 1, solid = 0, y = 0) => { PROPS.push({ k, x, z, ry, s, y }); if (solid) SOLIDS.push({ x, z, r: solid }); };
const run = (kinds: string[], pts: [number, number][], step: number, r: number, collide = true) => {
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / step)), a = Math.atan2(-(bz - az), bx - ax);
    for (let j = 0; j < k; j++) { const t = (j + 0.5) / k; put(kinds[n++ % kinds.length]!, ax + (bx - ax) * t, az + (bz - az) * t, a, L / k / 3); }
    if (collide) SOLIDS.push({ x: ax, z: az, x2: bx, z2: bz, r });
  }
};
{ // north: the old toll gate and its wall
  const gx = roadX(-20); put('gate', gx, -20.4, 0.06); SOLIDS.push({ x: gx - 2.75, z: -20.4, r: 0.8 }, { x: gx + 2.75, z: -20.4, r: 0.8 }); put('banner', gx - 3.9, -18.9, 0.2); put('banner', gx + 4.0, -18.9, -0.15);
  run(['wallA', 'wallB'], [[gx - 3.6, -20.3], [-14, -20.6], [-31, -18.6]], 3, 0.34); run(['wallB', 'wallA'], [[gx + 3.6, -20.3], [17, -20.8]], 3, 0.34);
  // the wall along the barley, with two gaps the harvesters use
  run(['wallA', 'wallB'], [[17, -20.8], [16.3, -11.5]], 3, 0.34); put('wallC', 16.2, -10.2, -1.5); SOLIDS.push({ x: 16.3, z: -11.5, x2: 16.2, z2: -10.2, r: 0.34 });
  put('wallC', 16.4, 7.3, 1.62); run(['wallB', 'wallA'], [[16.4, 7.6], [17.2, 13.5], [16.6, 20.5]], 3, 0.34);
  // south fence, west hedge
  run(['fenceA', 'fenceB', 'fenceA', 'fenceC'], [[-31, 19.6], [-12, 20.6], [roadX(20.5) - 2.2, 20.5]], 3, 0.16); run(['fenceB', 'fenceA'], [[roadX(20.5) + 2.2, 20.5], [16.6, 20.5]], 3, 0.16);
  for (let i = 0; i < 15; i++) { const z = -19 + i * 2.75; put(i % 3 ? 'bushA' : 'bushB', -30.6 + Math.sin(i * 2.1) * 0.7, z, i * 1.7, 1.25 + 0.3 * Math.sin(i * 3.3)); } SOLIDS.push({ x: -30.6, z: -21, x2: -30.6, z2: 21, r: 1.1 });
  put('oakA', -17.5, -11.5, 0.4, 1.25, 0.75); put('oakB', -25, 13.5, 2, 1.15, 0.6); put('shrine', -7.6, -13.2, 0.5, 1.15, 0.6); put('cart', 10.6, 9.6, 2.5, 1.15); SOLIDS.push({ x: 9.8, z: 9.1, x2: 11.5, z2: 10.1, r: 0.85 });
  put('stook', 13.2, 12.6, 0, 1.25, 0.42); put('stook1', 14.4, 11.6, 1, 1.2, 0.42); put('stook', 13.9, 14.3, 2, 1.25, 0.42); put('stook1', 13.6, -14.4, 1, 1.25, 0.42); put('stook', 12.4, -15.8, 3, 1.2, 0.42);
  put('scarecrow', 23.5, -5.5, -0.5, 1.15, 0.2); put('rock1', -11.4, 8.6, 1, 1.5, 0.75); put('rock0', -10.0, 9.9, 0.3, 0.9, 0.4); put('rock2', -21, -3.6, 2, 1.7, 0.85); put('rock0', 5.9, -15.2, 2, 1.1, 0.5); put('bushA', -14.5, 15.8, 1, 1.1, 0.7); put('bushB', -22.6, -16.4, 2, 1.2, 0.9); put('bushA', 8.6, 17.6, 0, 1, 0.7);
  // worn flagstones, thickest where most feet have passed
  { const r = rng(12); for (let i = 0; i < 78; i++) { const z = -19.4 + i * 0.52, keep = 0.5 + 0.5 * Math.sin(z * 0.31 + 1.1), n = 1 + Math.floor(r() * 1.6 + keep * 1.2); for (let j = 0; j < n; j++) if (r() < 0.35 + 0.65 * keep) put(`flag${Math.floor(r() * 3)}`, roadX(z) + (j - (n - 1) / 2) * 0.68 + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.35, r() * 6.28, 0.62 + 0.42 * r()); } }
  // old field stones and bits of fallen wall give the open ground some shape
  put('wallC', -11.6, 2.6, 0.5, 0.8); put('rock0', -13.1, 3.6, 1, 0.8, 0.36); SOLIDS.push({ x: -12.6, z: 3.15, x2: -10.6, z2: 2.05, r: 0.34 }); put('wallC', 7.8, -3.4, -0.35, 0.75); SOLIDS.push({ x: 6.8, z: -3.8, x2: 8.8, z2: -3.05, r: 0.34 }); put('rock0', 6.1, -4.5, 2.2, 0.75, 0.32); put('rock2', -5.6, 13.6, 0.7, 0.85, 0.42); put('rock1', 11.8, 2.0, 2.6, 0.7, 0.36); put('bushA', -6.4, 6.4, 0.6, 0.62, 0.4); put('bushB', 8.6, 6.1, 1.6, 0.55, 0.42); put('rock1', -15.8, -4.6, 0.2, 0.9, 0.45);
  // beyond the walls: only to be looked at
  for (const [x, z, s] of [[-44, -30, 1.4], [-38, 12, 1.5], [-52, -8, 1.3], [-20, -38, 1.5], [8, -44, 1.2], [30, -34, 1.3], [-34, 32, 1.4], [6, 36, 1.4], [70, -10, 1.6], [66, 26, 1.4], [-70, -50, 1.8], [-10, -80, 1.7], [48, -72, 1.6], [90, -60, 1.8]] as const) put(Math.abs(x + z) % 3 < 1.5 ? 'oakA' : 'oakB', x, z, x, s);
  for (const [x, z, s] of [[-14, -30, 1], [-10.5, -31.5, 1.15], [-7.6, -33, 0.95], [12, -31, 1.1], [15.2, -33, 1], [28, -58, 1.3], [32, -60, 1.2], [-60, -90, 1.5], [-56, -93, 1.4]] as const) put('poplar', x, z, x, s);
  put('windmill', -62, -105, 0.5, 1.3); put('cottage', 27, -52, -0.4, 1.2); put('cottage', -34, -46, 0.5, 1.2); put('castle', CASTLE[0], CASTLE[1], 0, 1.5);
}

/** push a circle out of everything solid; returns true when it touched something */
export function resolve(p: { x: number; z: number }, r: number) {
  let hit = false;
  for (let it = 0; it < 2; it++) for (const s of SOLIDS) {
    let cx = s.x, cz = s.z;
    if (s.x2 !== undefined) { const dx = s.x2 - s.x, dz = s.z2! - s.z, t = Math.max(0, Math.min(1, ((p.x - s.x) * dx + (p.z - s.z) * dz) / (dx * dx + dz * dz))); cx += dx * t; cz += dz * t; }
    const dx = p.x - cx, dz = p.z - cz, m = s.r + r, d2 = dx * dx + dz * dz;
    if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-4; p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m; hit = true; }
  }
  if (p.x < BOUNDS.x0) { p.x = BOUNDS.x0; hit = true; } if (p.x > BOUNDS.x1) { p.x = BOUNDS.x1; hit = true; } if (p.z < BOUNDS.z0) { p.z = BOUNDS.z0; hit = true; } if (p.z > BOUNDS.z1) { p.z = BOUNDS.z1; hit = true; }
  return hit;
}
