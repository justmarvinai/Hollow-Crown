export const TAU = Math.PI * 2;
/** length. Math.hypot is several times slower and leaves rubbish behind for the browser to clear away */
export const hyp = (a: number, b: number, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** smoothstep that is well defined for reversed edges */
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
/** frame-rate independent approach */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(b, a, Math.exp(-rate * dt));
export const turn = (a: number, b: number, max: number) => { const d = wrap(b - a); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; };

export type Rng = () => number;
export function rng(seed: number): Rng {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const P = new Float32Array(65536); { const r = rng(99); for (let i = 0; i < 65536; i++) P[i] = r(); }
const lat = (x: number, y: number, m: number) => P[(((x % m) + m) % m) + (((y % m) + m) % m) * 256]!;
export function noise(x: number, y: number, m = 256) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = lat(ix, iy, m), b = lat(ix + 1, iy, m), c = lat(ix, iy + 1, m), d = lat(ix + 1, iy + 1, m);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x: number, y: number, o = 4, m = 256) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x + i * 17, y + i * 31, m); t += a; a *= 0.5; x *= 2; y *= 2; m = Math.min(256, m * 2); } return s / t; }
