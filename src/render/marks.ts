/** What feet, bodies and blades leave in the plants: which way they lean, how flat they are, whether they are cut. */
import * as THREE from 'three/webgpu';
import { clamp } from '../sim/math';

const X0 = -40, Z0 = -36, W = 92, H = 64, RES = 5;                // texels per metre
const NX = W * RES, NZ = H * RES;
export class Marks {
  static readonly rect = new THREE.Vector4(X0, Z0, 1 / W, 1 / H);
  private dx = new Float32Array(NX * NZ); private dz = new Float32Array(NX * NZ); private p = new Float32Array(NX * NZ); private cut = new Float32Array(NX * NZ); private floor = new Float32Array(NX * NZ); private data = new Uint8Array(NX * NZ * 4); readonly tex: THREE.DataTexture; private live = new Set<number>();
  constructor() { for (let i = 0; i < NX * NZ; i++) this.data.set([128, 128, 0, 0], i * 4); this.tex = new THREE.DataTexture(this.data, NX, NZ, THREE.RGBAFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true; }
  private each(x: number, z: number, r: number, f: (i: number, px: number, pz: number, d: number) => void) {
    const cx = (x - X0) * RES, cz = (z - Z0) * RES, R = r * RES + 1; for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(NZ - 1, cz + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(NX - 1, cx + R); i++) { const px = (i + 0.5) / RES + X0 - x, pz = (j + 0.5) / RES + Z0 - z, d = Math.hypot(px, pz); if (d < r + 0.15) f(j * NX + i, px, pz, d); }
  }
  /** something heavy passes or lands; keep = how much never stands up again */
  press(x: number, z: number, r: number, k: number, vx = 0, vz = 0, keep = 0) {
    this.each(x, z, r, (i, px, pz, d) => { const w = k * clamp(1.35 - (d / r) * 1.15); if (w <= 0) return; const l = Math.max(d, 0.05), ox = (px / l) * 0.8 + vx, oz = (pz / l) * 0.8 + vz, m = Math.max(1, Math.hypot(ox, oz)); if (w > this.p[i]! - 0.05) { this.dx[i] = this.dx[i]! * 0.5 + (ox / m) * w * 0.5; this.dz[i] = this.dz[i]! * 0.5 + (oz / m) * w * 0.5; } this.p[i] = Math.max(this.p[i]!, w); this.floor[i] = Math.max(this.floor[i]!, w * keep); this.live.add(i); });
  }
  /** a blade passes through an arc */
  slash(x: number, z: number, r0: number, r1: number, a0: number, a1: number, k = 1) {
    const mid = (a0 + a1) / 2, half = Math.abs(a1 - a0) / 2, dir = Math.sign(a1 - a0) || 1; this.each(x, z, r1, (i, px, pz, d) => { if (d < r0) return; let a = Math.atan2(px, pz) - mid; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > half) return; const e = clamp((r1 - d) * 5) * clamp((half - Math.abs(a)) * 6) * k; this.cut[i] = Math.max(this.cut[i]!, e); this.dx[i] = this.dx[i]! + (pz / d) * dir * 0.5 * e; this.dz[i] = this.dz[i]! - (px / d) * dir * 0.5 * e; this.p[i] = Math.max(this.p[i]!, 0.35 * e); this.live.add(i); });
  }
  isCut(x: number, z: number) { const i = Math.floor((x - X0) * RES), j = Math.floor((z - Z0) * RES); return i < 0 || j < 0 || i >= NX || j >= NZ ? 1 : this.cut[j * NX + i]!; }
  update(dt: number) {
    if (!this.live.size) return; const a = Math.exp(-dt / 1.7), D = this.data;
    for (const i of this.live) { const fl = this.floor[i]!, p = fl + (this.p[i]! - fl) * a, q = fl > 0.02 ? Math.max(a, 0.9995) : a; this.p[i] = p; this.dx[i] = this.dx[i]! * q; this.dz[i] = this.dz[i]! * q; const k = i * 4; D[k] = 127.5 + clamp(this.dx[i]!, -1, 1) * 127; D[k + 1] = 127.5 + clamp(this.dz[i]!, -1, 1) * 127; D[k + 2] = p * 255; D[k + 3] = this.cut[i]! * 255; if (p - fl < 0.004) { if (fl < 0.02) { D[k] = D[k + 1] = 128; this.dx[i] = this.dz[i] = 0; } this.live.delete(i); } }
    this.tex.needsUpdate = true;
  }
}
