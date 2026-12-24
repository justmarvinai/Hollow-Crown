/** Physical falls. A handful of joints with weight; the body is read back from where they end up. */
import { add, cross, dot, frame, len, mad, mul, nlerp, norm, rot, sub, type Q, type V } from './v3';
import type { Skeleton } from './rig';

const J = ['pelvis', 'chest', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'] as const;
const W = [1.6, 1.5, 1, 1.1, 0.7, 0.5, 1.1, 0.7, 0.6, 1.3, 0.9, 0.7, 1.3, 0.9, 0.7, 0.25], RAD = [0.13, 0.14, 0.12, 0.1, 0.05, 0.05, 0.1, 0.05, 0.05, 0.11, 0.07, 0.07, 0.11, 0.07, 0.07, 0.03];
const FIX: [number, number][] = [[0, 1], [1, 2], [1, 3], [1, 6], [3, 6], [3, 4], [4, 5], [6, 7], [7, 8], [0, 9], [0, 12], [9, 12], [9, 1], [12, 1], [3, 12], [6, 9], [3, 9], [6, 12], [2, 3], [2, 6], [9, 10], [10, 11], [12, 13], [13, 14], [8, 15]];
const MIN: [number, number, number][] = [[10, 13, 0.17], [11, 14, 0.2], [5, 0, 0.24], [8, 0, 0.24], [11, 9, 0.42], [14, 12, 0.42], [2, 0, 0.66], [4, 0, 0.26], [7, 0, 0.26], [10, 1, 0.42], [13, 1, 0.42], [5, 8, 0.15], [15, 1, 0.4], [15, 0, 0.45]];
const DT = 1 / 120;
export class Ragdoll {
  p: V[]; private o: V[]; private L: number[]; private acc = 0; age = 0; private tipLen: number;
  constructor(private sk: Skeleton, vel: V, push: V, height: number, spin: number) {
    this.tipLen = Math.min(0.9, sk.hold.tip * 0.7); this.p = [...J.map((n) => (n === 'chest' ? sk.point('chest', [0, 1.42, -0.01]) : n === 'head' ? sk.point('head', add(sk.bind('head'), [0, 0.08, 0.01])) : [...sk.at(n)] as V)), sk.tip(this.tipLen)];
    this.L = FIX.map(([a, b]) => len(sub(this.p[a]!, this.p[b]!))); const c = this.p[0]!; const side = norm(cross([0, 1, 0], push));
    this.o = this.p.map((p, i) => { const h = p[1] - c[1], k = 1 + (h / 0.5) * 0.55 * (height - 0.5) * 2; const u: V = add(add(vel, mul(push, Math.max(0.25, k))), mul(side, spin * ((p[0] - c[0]) * push[0] + (p[2] - c[2]) * push[2] > 0 ? 1 : -1) * 0.5)); void i; return mad(p, u, -DT); });
  }
  kick(push: V) { this.o = this.o.map((o, i) => mad(o, push, -DT * (0.7 + 0.3 * Math.sin(i * 2.4)))); }
  update(dt: number, ground: (x: number, z: number) => number, tether: V | null, grip = 1) {
    this.age += dt; this.acc = Math.min(this.acc + dt, 0.06); const P = this.p, O = this.o;
    for (; this.acc >= DT; this.acc -= DT) {
      const fw = this.front(); for (let i = 0; i < P.length; i++) { const p = P[i]!, u = mul(sub(p, O[i]!), 0.9975); O[i] = p; P[i] = add(p, [u[0], u[1] - 15.5 * DT * DT, u[2]]); }
      for (const k of [10, 13]) P[k] = mad(P[k]!, fw, 0.0007); if (tether) { const d: V = [tether[0] - P[0]![0], 0, tether[2] - P[0]![2]]; for (let i = 0; i < 15; i++) P[i] = mad(P[i]!, d, 0.018); }
      for (let it = 0; it < 7; it++) {
        FIX.forEach(([a, b], i) => { const l0 = b === 15 ? this.tipLen : this.L[i]!, d = sub(P[b]!, P[a]!), l = len(d) || 1e-5, e = (l - l0) / l, wa = 1 / W[a]!, wb = 1 / W[b]!, s = 1 / (wa + wb); P[a] = mad(P[a]!, d, e * wa * s); P[b] = mad(P[b]!, d, -e * wb * s); });
        for (const [a, b, m] of MIN) { const d = sub(P[b]!, P[a]!), l = len(d) || 1e-5; if (l < m) { const e = ((l - m) / l) * 0.5; P[a] = mad(P[a]!, d, e); P[b] = mad(P[b]!, d, -e); } }
        for (let i = 0; i < P.length; i++) { const p = P[i]!, g = ground(p[0], p[2]) + RAD[i]!; if (p[1] < g) { const o = O[i]!; p[1] = g; const f = 0.34 * grip; O[i] = [o[0] + (p[0] - o[0]) * f, g + (o[1] - g) * 0.0 , o[2] + (p[2] - o[2]) * f]; } }
      }
    }
  }
  private front(): V { const P = this.p; return norm(cross(sub(P[9]!, P[12]!), sub(P[1]!, P[0]!))); }
  speed() { return len(sub(this.p[0]!, this.o[0]!)) / DT; }
  pose() {
    const sk = this.sk, P = this.p, I = sk.def.index, set = (n: string, q: Q, p?: V) => { const i = I[n]!; sk.q[i] = q; if (p) sk.p[i] = p; }; const kid = (n: string, par: string, q?: Q) => { const i = I[n]!, j = I[par]!; sk.p[i] = add(sk.p[j]!, rot(sk.q[j]!, sub(sk.bind(n), sk.bind(par)))); sk.q[i] = q ?? sk.q[j]!; };
    const up = norm(sub(P[1]!, P[0]!)), pl = norm(sub(P[9]!, P[12]!)), cl = norm(sub(P[3]!, P[6]!)); const Y: V = [0, 1, 0], X: V = [1, 0, 0]; const pq = frame(Y, X, up, pl), cq = frame(Y, X, up, cl), hq = frame(Y, X, norm(sub(P[2]!, P[1]!)), cl);
    set('pelvis', pq, P[0]!); kid('spine1', 'pelvis', nlerp(pq, cq, 0.33)); kid('spine2', 'spine1', nlerp(pq, cq, 0.66)); kid('chest', 'spine2', cq); kid('neck', 'chest', nlerp(cq, hq, 0.5)); kid('head', 'neck', hq);
    for (const [s, a, sg] of [['L', 3, 1], ['R', 6, -1]] as const) {
      kid('clav' + s, 'chest'); const b = (n: string) => sk.bind(n + s), u0 = norm(sub(b('fore'), b('arm'))), f0 = norm(sub(b('hand'), b('fore'))), h0 = norm(cross(u0, [0, 0, 1])), u = norm(sub(P[a + 1]!, P[a]!)), f = norm(sub(P[a + 2]!, P[a + 1]!)); const x = cross(u, f), h = len(x) > 0.06 ? norm(x) : norm(cross(u, rot(cq, [0, 0, 1])), [0, 0, 1]);
      const aq = frame(u0, h0, u, h), fq = frame(f0, h0, f, h); set('arm' + s, aq, P[a]!); set('fore' + s, fq, P[a + 1]!); if (I['pad' + s] !== undefined) set('pad' + s, nlerp(cq, aq, 0.45), P[a]!);
      if (s === 'R') { const bl = norm(sub(P[15]!, P[8]!)); set('handR', frame([0, 0, 1], sk.hold.edge, bl, [0, -1, 0.01]), P[8]!); } else set('handL', fq, P[5]!); kid('grip' + s, 'hand' + s);
      const l = s === 'L' ? 9 : 12, t0 = norm(sub(b('shin'), b('thigh'))), s0 = norm(sub(b('foot'), b('shin'))), t = norm(sub(P[l + 1]!, P[l]!)), w = norm(sub(P[l + 2]!, P[l + 1]!)); let k = cross(w, t); const px = rot(pq, X); k = len(k) > 0.08 && dot(k, px) > 0 ? norm(k) : px; const sq = frame(s0, X, w, k); set('thigh' + s, frame(t0, X, t, k), P[l]!); set('shin' + s, sq, P[l + 1]!); set('foot' + s, sq, P[l + 2]!); kid('toe' + s, 'foot' + s); void sg;
    }
    sk.want = [1, 0.3]; sk.hands(DT);
  }
}
