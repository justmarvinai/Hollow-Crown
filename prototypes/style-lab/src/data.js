// Loads the packed Blender/SDF kit and holds the ground-shape functions shared by every placement.
import * as THREE from 'three/webgpu';

async function bin(url, total, onStep) {
  const r = await fetch(url), rd = r.body.getReader(), out = new Uint8Array(total); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) return out.buffer; out.set(value, n); n += value.length; onStep('Loading models', n / total); }
}
export async function loadKit(base, onStep = () => {}) {
  const man = await fetch(base + 'assets.json').then((r) => r.json());
  const total = Math.max(...Object.values(man).map((a) => a.ix + a.i * (a.i16 ? 2 : 4)), ...Object.values(man).map((a) => (a.uv ?? 0) + a.n * 4));
  const [buf, leaf, clouds] = await Promise.all([
    bin(base + 'assets.bin', Math.ceil(total / 4) * 4, onStep),
    new THREE.TextureLoader().loadAsync(base + 'leaf.png'),
    new THREE.TextureLoader().loadAsync(base + 'clouds.webp'),
  ]);
  leaf.colorSpace = THREE.NoColorSpace; leaf.anisotropy = 4;
  const geos = {};
  for (const [k, a] of Object.entries(man)) {
    const q = new Uint16Array(buf, a.p, a.n * 4), nq = new Int8Array(buf, a.nr, a.n * 4);
    const p = new Float32Array(a.n * 3), n = new Float32Array(a.n * 3);
    for (let i = 0; i < a.n; i++) for (let j = 0; j < 3; j++) {
      p[i * 3 + j] = a.lo[j] + (q[i * 4 + j] / 65535) * (a.hi[j] - a.lo[j]); n[i * 3 + j] = nq[i * 4 + j] / 127;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(buf, a.c, a.n * 4), 4, true));
    g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(buf, a.m, a.n * 4), 4, true));
    if (a.uv !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, a.uv, a.n * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(a.i16 ? new Uint16Array(buf, a.ix, a.i) : new Uint32Array(buf, a.ix, a.i), 1));
    geos[k] = g;
  }
  clouds.colorSpace = THREE.NoColorSpace; clouds.wrapS = THREE.RepeatWrapping; clouds.premultiplyAlpha = false; clouds.generateMipmaps = false; clouds.minFilter = THREE.LinearFilter;
  return { geos, leaf, clouds };
}

export function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const P = new Float32Array(65536); { const r = rng(99); for (let i = 0; i < 65536; i++) P[i] = r(); }
const lat = (x, y, m) => P[(((x % m) + m) % m) + (((y % m) + m) % m) * 256];
export function noise(x, y, m = 256) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = lat(ix, iy, m), b = lat(ix + 1, iy, m), c = lat(ix, iy + 1, m), d = lat(ix + 1, iy + 1, m);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, o = 4, m = 256) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x + i * 17, y + i * 31, m); t += a; a *= 0.5; x *= 2; y *= 2; m = Math.min(256, m * 2); } return s / t; }
export const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// tileable detail noise: r soft, g fine, b very fine, a large patches
export function noiseTexture() {
  const S = 256, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, u = x / S, v = y / S, n = (f, o) => fbm(u * f, v * f, o, f);
    const st = (q) => Math.min(255, Math.max(0, ((q - 0.5) * 1.35 + 0.5) * 255)); d[i] = st(n(8, 4)); d[i + 1] = st(n(32, 3)); d[i + 2] = st(n(64, 2)); d[i + 3] = st(n(4, 4));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const pathX = (z) => -5 * Math.sin(z * 0.05) + 26 * ss(-40, -230, z);
export const pathD = (x, z) => Math.abs(x - pathX(z)) / Math.sqrt(1 + (0.25 * Math.cos(z * 0.05)) ** 2);
export const CASTLE = [24, -255];
export function height(x, z) {
  const r = Math.hypot(x, z), pd = pathD(x, z);
  let h = (fbm(x * 0.05 + 40, z * 0.05 + 40, 3) - 0.5) * 2.2 * ss(3, 26, r) + (fbm(x * 0.22 + 9, z * 0.22 + 9, 2) - 0.5) * 0.32;
  h -= 0.13 * (1 - ss(0.9, 2.1, pd)); // worn track
  const far = ss(45, 190, r); h += far * (fbm(x * 0.011 + 70, z * 0.011 + 20, 3) - 0.42) * 34;
  const cd = Math.hypot((x - CASTLE[0]) * 0.85, z - CASTLE[1]); const hill = ss(95, 24, cd); h = h * (1 - hill) + 27 * hill;
  return h;
}
export const barley = (x, z) => ss(8.8, 9.6, x + 0.6 * Math.sin(z * 0.3)) * (1 - ss(42, 46, x)) * ss(-38, -36, z) * (1 - ss(26, 28, z));
