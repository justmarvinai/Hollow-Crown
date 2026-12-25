import { hyp } from '../sim/math';
/** Knows how high roofs and crowns are, so that a building only opens when it really stands between you and the camera. */
const CELL = 0.25;
/** the highest point over every quarter of a metre. Seen from above, a house is solid from its roof down */
export class Cover {
  private x0 = 1e9; private z0 = 1e9; private w = 0; private h = 0; private top = new Float32Array(0); private low = new Float32Array(0); private parts: { P: Float32Array; I: ArrayLike<number> }[] = [];
  add(P: Float32Array, I: ArrayLike<number>) { this.parts.push({ P, I }); }
  /** measure everything that was added. Each triangle is walked in steps smaller than a cell */
  done() {
    let x1 = -1e9, z1 = -1e9; for (const { P } of this.parts) for (let i = 0; i < P.length; i += 3) { this.x0 = Math.min(this.x0, P[i]!); x1 = Math.max(x1, P[i]!); this.z0 = Math.min(this.z0, P[i + 2]!); z1 = Math.max(z1, P[i + 2]!); } if (!this.parts.length) return this;
    this.w = Math.ceil((x1 - this.x0) / CELL) + 1; this.h = Math.ceil((z1 - this.z0) / CELL) + 1; this.top = new Float32Array(this.w * this.h).fill(-99); this.low = new Float32Array(this.w * this.h).fill(99);
    for (const { P, I } of this.parts) for (let t = 0; t < I.length; t += 3) {
      const a = I[t]! * 3, b = I[t + 1]! * 3, c = I[t + 2]! * 3, ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!, n = Math.max(1, Math.ceil(Math.max(Math.abs(ux), Math.abs(uz), Math.abs(vx), Math.abs(vz), Math.abs(ux - vx), Math.abs(uz - vz)) / (CELL * 0.8)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, k = Math.floor((P[a + 2]! + uz * u + vz * v - this.z0) / CELL) * this.w + Math.floor((P[a]! + ux * u + vx * v - this.x0) / CELL), y = P[a + 1]! + uy * u + vy * v; if (y > this.top[k]!) this.top[k] = y; if (y < this.low[k]!) this.low[k] = y; }
    } this.parts = []; return this;
  }
  private cell(x: number, z: number) { const i = Math.floor((x - this.x0) / CELL), j = Math.floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  /** is there anything on the way from here to there? Either the line runs into a wall, or it comes out through a roof. Passing below the eaves does not count */
  between(x: number, y: number, z: number, ex: number, ey: number, ez: number) {
    if (!this.w) return false; const dx = ex - x, dy = ey - y, dz = ez - z, n = Math.ceil(hyp(dx, dz) / (CELL * 0.8)); let under = false;
    for (let i = 2; i < n; i++) { const t = i / n, h = y + dy * t; if (h > 14) return false; const k = this.cell(x + dx * t, z + dz * t), top = k < 0 ? -99 : this.top[k]!; if (top > h && this.low[k]! < h) return true; if (under && top <= h && top > h - 0.7) return true; under = top > h; } return false;
  }
}
/** the points of a person that should be seen: head, chest, both shoulders, knees */
const POINTS: [number, number][] = [[0, 1.75], [0, 1.1], [-0.42, 1.35], [0.42, 1.35], [0, 0.45]];
export const hides = (c: Cover, [x, y, z]: [number, number, number], e: { x: number; y: number; z: number }) => { let n = 0; for (const [a, b] of POINTS) if (c.between(x + a, y + b, z, e.x, e.y, e.z)) n++; return n; };
