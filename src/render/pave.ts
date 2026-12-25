/** Cobbles: a crooked honeycomb of stones, some of them two cells large, each a little pillow. Laid wherever the region says so. */
import * as THREE from 'three/webgpu';
import { height, land } from '../sim/field';
import { noise } from '../sim/math';

const TONE = [[0.74, 0.69, 0.60], [0.68, 0.64, 0.57], [0.79, 0.73, 0.62], [0.64, 0.62, 0.58], [0.73, 0.66, 0.55], [0.70, 0.62, 0.56]] as const;
const hash = (a: number, b: number, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
export function pave(mat: THREE.Material): THREE.Group {
  const out = new THREE.Group(), much = land.paved; if (!much) return out;
  const p = 0.6, dz = p * 0.866, r = p / Math.sqrt(3), B = land.bounds, S = 26, tiles = new Map<string, { P: number[]; N: number[]; C: number[]; I: number[] }>(), rows = Math.ceil((B.z1 - B.z0 + 8) / dz), cols = Math.ceil((B.x1 - B.x0 + 8) / p);
  const corner = (x: number, z: number): [number, number] => { const a = Math.round(x * 40), b = Math.round(z * 40); return [x + (hash(a, b) - 0.5) * 0.23, z + (hash(a, b, 3) - 0.5) * 0.23]; };
  const hex = (x: number, z: number): [number, number][] => [[x, z + r], [x + p / 2, z + r / 2], [x + p / 2, z - r / 2], [x, z - r], [x - p / 2, z - r / 2], [x - p / 2, z + r / 2]];
  for (let j = 0; j < rows; j++) for (let i = 0, joined = false; i < cols; i++) {
    if (joined) { joined = false; continue; } const x = B.x0 - 4 + (i + (j % 2) / 2) * p, z = B.z0 - 4 + j * dz, k = much(x, z); if (hash(i, j, 1) > k) continue;
    joined = hash(i, j, 2) < 0.3 && much(x + p, z) > 0.4; let ring = hex(x, z); if (joined) { const q = hex(x + p, z); ring = [ring[0]!, ring[1]!, q[0]!, q[1]!, q[2]!, q[3]!, ring[2]!, ring[3]!, ring[4]!, ring[5]!]; ring.splice(1, 1); ring.splice(5, 1); }
    const pts = ring.map((c) => corner(...c)), n = pts.length, cx = pts.reduce((a, c) => a + c[0], 0) / n, cz = pts.reduce((a, c) => a + c[1], 0) / n, key = `${Math.floor(cx / S)}|${Math.floor(cz / S)}`, T = tiles.get(key) ?? { P: [], N: [], C: [], I: [] }; tiles.set(key, T);
    const t = TONE[Math.floor(hash(i, j, 4) * TONE.length)]!, v = (0.84 + 0.26 * hash(i, j, 5)) * (0.84 + 0.32 * noise(cx * 0.5, cz * 0.5)), moss = Math.max(0, 0.85 - k) * 0.3, tx = (hash(i, j, 6) - 0.5) * 0.09, tz = (hash(i, j, 7) - 0.5) * 0.09, up = 0.035 + 0.03 * hash(i, j, 8), o = T.P.length / 3;
    const put = (px: number, pz: number, y: number, nx: number, ny: number, nz: number, ao: number, l: number) => { T.P.push(px, height(px, pz) + y + (px - cx) * tx + (pz - cz) * tz, pz); const h = Math.hypot(nx, ny, nz); T.N.push((nx / h) * 127, (ny / h) * 127, (nz / h) * 127, 0); const g = (a: number, b: number) => 255 * Math.min(1, (a * v * l) * (1 - moss) + b * moss * l); T.C.push(g(t[0], 0.5), g(t[1], 0.52), g(t[2], 0.3), 255 * ao); };
    put(cx, cz, up, -tx, 1, -tz, 1, 1); for (const [a, b] of pts) { const dx = a - cx, dw = b - cz, l = Math.hypot(dx, dw), s = (l - 0.078) / l; put(cx + dx * s, cz + dw * s, up - 0.006, (dx / l) * 0.32, 1, (dw / l) * 0.32, 0.96, 0.98); } for (const [a, b] of pts) { const dx = a - cx, dw = b - cz, l = Math.hypot(dx, dw), s = (l - 0.024) / l; put(cx + dx * s, cz + dw * s, -0.035, (dx / l) * 1.2, 0.5, (dw / l) * 1.2, 0.42, 0.62); }
    for (let q = 0; q < n; q++) { const a = o + 1 + q, b = o + 1 + ((q + 1) % n); T.I.push(o, b, a, a, b, b + n, a, b + n, a + n); }
  }
  for (const T of tiles.values()) { // which way round the triangles go depends on the ring; the first one tells
    const [a, b, c] = T.I as [number, number, number], ax = T.P[b * 3]! - T.P[a * 3]!, az = T.P[b * 3 + 2]! - T.P[a * 3 + 2]!, bx = T.P[c * 3]! - T.P[a * 3]!, bz = T.P[c * 3 + 2]! - T.P[a * 3 + 2]!; if (az * bx - ax * bz < 0) for (let i = 0; i < T.I.length; i += 3) { const q = T.I[i + 1]!; T.I[i + 1] = T.I[i + 2]!; T.I[i + 2] = q; }
    const g = new THREE.BufferGeometry(), M = new Uint8Array((T.P.length / 3) * 4); for (let i = 1; i < M.length; i += 4) M[i] = 215; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(T.N), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(T.C), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true)); g.setIndex(T.P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(T.I), 1) : new THREE.BufferAttribute(new Uint16Array(T.I), 1)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; out.add(m);
  }
  return out;
}
