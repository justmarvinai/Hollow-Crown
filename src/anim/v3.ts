/** Small vector and rotation maths. Quaternions are [x, y, z, w]. y up, characters face +z, their left is +x.
 * This runs tens of thousands of times per picture. `Math.hypot` and `const [x, y] = q` each leave rubbish behind for the browser to sweep up, so neither is used in here. */
export type V = [number, number, number];
export type Q = [number, number, number, number];
export const v = (x = 0, y = 0, z = 0): V => [x, y, z];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const mad = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const norm = (a: V, f: V = [0, 1, 0]): V => { const l = len(a); return l > 1e-7 ? [a[0] / l, a[1] / l, a[2] / l] : [f[0], f[1], f[2]]; };
export const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** part of a that is perpendicular to unit n, normalised */
export const perp = (a: V, n: V, f: V = [0, 1, 0]): V => { const p = mad(a, n, -dot(a, n)); if (len(p) > 1e-4) return norm(p); const q = mad(f, n, -dot(f, n)); return norm(len(q) > 1e-4 ? q : cross(n, [0.3, 0.8, 0.5])); };
/** unit vector from azimuth (0 = forward, + = left) and elevation */
export const sph = (az: number, el: number): V => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];

export const qmul = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const rot = (q: Q, p: V): V => { const x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * p[2] - z * p[1]), ty = 2 * (z * p[0] - x * p[2]), tz = 2 * (x * p[1] - y * p[0]); return [p[0] + w * tx + y * tz - z * ty, p[1] + w * ty + z * tx - x * tz, p[2] + w * tz + x * ty - y * tx]; };
export const conj = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
export const qx = (a: number): Q => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
export const qy = (a: number): Q => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
export const qz = (a: number): Q => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
/** yaw, then pitch (+ = forward), then roll (+ = to their right) */
export const euler = (pitch: number, yaw: number, roll: number): Q => qmul(qy(yaw), qmul(qx(pitch), qz(roll)));
export const qnorm = (q: Q): Q => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const nlerp = (a: Q, b: Q, t: number): Q => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, k = 1 - t; return qnorm([a[0] * k + b[0] * s, a[1] * k + b[1] * s, a[2] * k + b[2] * s, a[3] * k + b[3] * s]); };
export const between = (a: V, b: V): Q => { const d = dot(a, b); if (d < -0.9999) { const x = perp([1, 0, 0], a, [0, 0, 1]); return [x[0], x[1], x[2], 0]; } const c = cross(a, b); return qnorm([c[0], c[1], c[2], 1 + d]); };
/** rotation taking bind frame (a, b) to new frame (c, d): a goes exactly to c, b as close as possible to d. All unit vectors. */
export function frame(a: V, b: V, c: V, d: V): Q {
  const b1 = perp(b, a), d1 = perp(d, c), q = between(a, c), r = rot(q, b1), k = dot(r, d1), s = dot(cross(r, d1), c); const h = Math.atan2(s, k) / 2, sn = Math.sin(h); return qnorm(qmul([c[0] * sn, c[1] * sn, c[2] * sn, Math.cos(h)], q));
}
/** two-bone reach: returns the middle joint, bending toward pole */
export function reach(o: V, t: V, l1: number, l2: number, pole: V): { mid: V; end: V; dir: V; side: V } {
  let d = sub(t, o), L = len(d); const dir = norm(d, [0, -1, 0]), max = (l1 + l2) * 0.999, min = Math.abs(l1 - l2) * 1.02 + 0.02; L = Math.min(max, Math.max(min, L)); const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = perp(pole, dir, [0, 0, 1]);
  return { mid: mad(mad(o, dir, a), p, h), end: mad(o, dir, L), dir, side: p };
}
/** the same as `frame`, for cloth: written into q, with a and b1 (b made perpendicular to a) known beforehand. No new arrays */
export function frameInto(q: Q, a: V, b1: V, cx: number, cy: number, cz: number, d: V) {
  const k0 = d[0] * cx + d[1] * cy + d[2] * cz; let dx = d[0] - cx * k0, dy = d[1] - cy * k0, dz = d[2] - cz * k0, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > 1e-4) { dx /= l; dy /= l; dz /= l; } else { const e = perp(d, [cx, cy, cz]); dx = e[0]; dy = e[1]; dz = e[2]; }
  let x: number, y: number, z: number, w: number; const w0 = a[0] * cx + a[1] * cy + a[2] * cz; if (w0 < -0.9999) { const e = perp([1, 0, 0], a, [0, 0, 1]); x = e[0]; y = e[1]; z = e[2]; w = 0; } else { x = a[1] * cz - a[2] * cy; y = a[2] * cx - a[0] * cz; z = a[0] * cy - a[1] * cx; w = 1 + w0; l = Math.sqrt(x * x + y * y + z * z + w * w) || 1; x /= l; y /= l; z /= l; w /= l; }
  const tx = 2 * (y * b1[2] - z * b1[1]), ty = 2 * (z * b1[0] - x * b1[2]), tz = 2 * (x * b1[1] - y * b1[0]), rx = b1[0] + w * tx + y * tz - z * ty, ry = b1[1] + w * ty + z * tx - x * tz, rz = b1[2] + w * tz + x * ty - y * tx;
  const h = Math.atan2((ry * dz - rz * dy) * cx + (rz * dx - rx * dz) * cy + (rx * dy - ry * dx) * cz, rx * dx + ry * dy + rz * dz) / 2, n = Math.sin(h), c = Math.cos(h), X = cx * n, Y = cy * n, Z = cz * n;
  const A = c * x + X * w + Y * z - Z * y, B = c * y - X * z + Y * w + Z * x, C = c * z + X * y - Y * x + Z * w, D = c * w - X * x - Y * y - Z * z; l = Math.sqrt(A * A + B * B + C * C + D * D) || 1; q[0] = A / l; q[1] = B / l; q[2] = C / l; q[3] = D / l;
}
