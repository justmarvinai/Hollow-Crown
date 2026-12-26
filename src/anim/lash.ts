/** The lash of a whip. It lies about and is dragged along until somebody means it; then it unrolls along the way it was thrown, much longer than it is, and falls. */
import { clamp, lerp, ss } from '../sim/math';
import type { Skeleton } from './rig';
import type { Q, V } from './v3';

const N = 9, DT = 1 / 120;
/** when it leaves, when it cracks, how far that is, and over what arc (degrees; 0 = straight ahead) */
export type Crack = { from: number; at: number; far: number; arc: number; h: number };
export class Lash {
  private p: V[]; private o: V[]; private id: number[]; private hand: number; private acc = 0; private fresh = true; private long = 1; private rest: number; private t: V = [0, 0, 0]; private root: V; /* bones share their arrays with their parents, so these are its own */ private turn = Array.from({ length: N }, () => [0, 0, 0, 1] as Q); private spot = Array.from({ length: N }, () => [0, 0, 0] as V);
  constructor(private sk: Skeleton, private cracks: Record<string, Crack>) { const I = sk.def.index; this.hand = I.gripR!; this.id = Array.from({ length: N }, (_, i) => I[`lash${i}`]!); this.root = [...sk.bind('lash0')]; this.rest = sk.bind('lash1')[2] - sk.bind('lash0')[2]; this.p = Array.from({ length: N + 1 }, () => [0, 0, 0] as V); this.o = this.p.map(() => [0, 0, 0] as V); }
  /** where point `s` (0 to 1) of the lash is while it is thrown; false when it isn't */
  private thrown(move: string | null, t: number, x: number, z: number, face: number, floor: number, s: number): number {
    const c = move ? this.cracks[move] : undefined; if (!c || t < c.from || t > c.at + 0.16) return 0; const u = clamp((t - c.from) / (c.at - c.from)), a = this.p[0]!, T = this.t, k = ss(0, 0.25, u) * (1 - ss(c.at + 0.05, c.at + 0.16, t));
    if (c.arc) { const w = ((ss(0, 1, clamp((t - c.from - s * 0.045) / (c.at + 0.10 - c.from))) - 0.5) * c.arc * Math.PI) / 180, r = c.far * lerp(0.45, 1, ss(0.1, 0.6, u)) * s, d = face + w; T[0] = lerp(a[0], x, s) + Math.sin(d) * r; T[2] = lerp(a[2], z, s) + Math.cos(d) * r; T[1] = lerp(a[1], floor + c.h, ss(0, 0.6, s)); return k; }
    // straight ahead: a loop runs along it from the hand to the end, and what is behind the loop already lies where it will
    const ex = x + Math.sin(face) * c.far, ez = z + Math.cos(face) * c.far, front = ss(0, 1, u) * 1.02, q = s < front ? s : 2 * front - s, over = Math.max(0, s - front); T[0] = lerp(a[0], ex, q); T[2] = lerp(a[2], ez, q); T[1] = lerp(a[1], floor + c.h, Math.max(0, q)) + Math.min(1, over * 3) * 1.15 * (1 - u * 0.75) + Math.sin(Math.min(1, s) * Math.PI) * 0.16; return k;
  }
  update(dt: number, move: string | null, t: number, x: number, z: number, face: number, floor: number) {
    const sk = this.sk, p = this.p, o = this.o, c = move ? this.cracks[move] : undefined; sk.pointTo(p[0]!, this.hand, this.root); if (this.fresh) { this.fresh = false; for (let i = 1; i <= N; i++) { p[i]![0] = p[0]![0] - Math.sin(face) * i * 0.2; p[i]![1] = Math.max(floor + 0.03, p[0]![1] - i * 0.3); p[i]![2] = p[0]![2] - Math.cos(face) * i * 0.2; } for (let i = 0; i <= N; i++) { o[i]![0] = p[i]![0]; o[i]![1] = p[i]![1]; o[i]![2] = p[i]![2]; } }
    const out = c && t >= c.from && t <= c.at + 0.1; this.long = out ? Math.max(this.long, 1 + (c.far / (this.rest * N) - 1) * ss(c.from, c.at, t)) : 1 + (this.long - 1) * Math.exp(-7 * dt); this.acc = Math.min(this.acc + dt, 0.05); const steps = Math.floor(this.acc / DT), L = this.rest * this.long, drag = Math.exp(-2.6 * DT);
    for (let n = 0; n < steps; n++) {
      this.acc -= DT; for (let i = 1; i <= N; i++) { const a = p[i]!, b = o[i]!, low = a[1] < floor + 0.035, g = low ? 0.86 : drag, X = a[0] + (a[0] - b[0]) * g, Y = a[1] + (a[1] - b[1]) * drag - 13 * DT * DT, Z = a[2] + (a[2] - b[2]) * g; b[0] = a[0]; b[1] = a[1]; b[2] = a[2]; a[0] = X; a[1] = Math.max(floor + 0.03, Y); a[2] = Z; }
      for (let it = 0; it < 5; it++) for (let i = 1; i <= N; i++) { const a = p[i - 1]!, b = p[i]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-6, e = (l - L) / l, h = i === 1 ? 0 : 0.5; a[0] += dx * e * h; a[1] += dy * e * h; a[2] += dz * e * h; b[0] -= dx * e * (1 - h); b[1] -= dy * e * (1 - h); b[2] -= dz * e * (1 - h); }
    }
    for (let i = 1; i <= N; i++) { const k = this.thrown(move, t, x, z, face, floor, i / N); if (!k) break; const a = p[i]!, T = this.t; for (let j = 0; j < 3; j++) { a[j] = lerp(a[j]!, T[j]!, k); o[i]![j] = a[j]!; } a[1] = Math.max(floor + 0.03, a[1]); }
    for (let i = 0; i < N; i++) { const b = this.id[i]!, a = p[i]!, e = p[i + 1]!, dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, w = 1 + dz / l, q = this.turn[i]!, P = this.spot[i]!; sk.q[b] = q; sk.p[b] = P; P[0] = a[0]; P[1] = a[1]; P[2] = a[2]; if (w < 1e-4) { q[0] = 0; q[1] = 1; q[2] = 0; q[3] = 0; } else { const X = -dy / l, Y = dx / l, m = Math.hypot(X, Y, w); q[0] = X / m; q[1] = Y / m; q[2] = 0; q[3] = w / m; } }
  }
  /** its far end, for the crack */ tip(): V { return this.p[N]!; }
  settle() { this.fresh = true; }
}
