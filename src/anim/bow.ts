/** A bow that bends: the string never gets longer, so pulling it back brings the ends of the bow along. */
import { hyp } from '../sim/math';
import { add, between, cross, dot, len, mix, mul, norm, qmul, rot, sub, type Q, type V } from './v3';

/** measures in metres, seen from the side: half its length, where the nock lies, how far behind the hand the string rests, and the two joints of a limb (along, forward) */
export type Bow = { half: number; nock: number; rest: number; h0: [number, number]; h1: [number, number] };
export const bowOf = (m?: number[]): Bow | null => (m ? { half: m[0]!, nock: m[1]!, rest: m[2]!, h0: [m[3]!, m[4]!], h1: [m[5]!, m[6]!] } : null);
/** joints a hero carries for whoever holds a bow: two for each limb and one for each half of the string. All of them are bound at the hand */
export const BOW_BONES = ['bowU0', 'bowU1', 'bowUs', 'bowD0', 'bowD1', 'bowDs'] as const;

type P2 = [number, number];
const turn = (p: P2, o: P2, a: number): P2 => { const c = Math.cos(a), s = Math.sin(a), y = p[0] - o[0], z = p[1] - o[1]; return [o[0] + y * c + z * s, o[1] - y * s + z * c]; };
/** where the tip goes when both joints give by `a` */
const tipAt = (b: Bow, a: number): { h1: P2; tip: P2 } => { const h1 = turn(b.h1, b.h0, a), t = turn([b.half, b.nock], b.h0, a); return { h1, tip: turn(t, h1, a) }; };

export class Bowstring {
  /** how far the string is pulled, behind the hand */ back: number; private v = 0; private held = false; /** the middle of the string, seen from the hand: across, along, forward */ at: V;
  constructor(public bow: Bow) { this.back = bow.rest; this.at = [0, 0, -bow.rest]; }
  set(b: Bow) { if (b === this.bow) return; this.bow = b; this.back = b.rest; this.v = 0; this.at = [0, 0, -b.rest]; }
  /** hand = where the fingers are in the bow's own space, or null when they let go */
  step(dt: number, hand: V | null) {
    const b = this.bow, most = b.half * 0.9; if (hand) { this.held = true; this.v = 0; const z = Math.max(b.rest * 0.9, Math.min(most, -hand[2])); this.at = [Math.max(-0.12, Math.min(0.12, hand[0])), Math.max(-0.2, Math.min(0.2, hand[1])), -z]; this.back = z; return; }
    if (this.held) { this.held = false; this.v = 0; } // it jumps home and hums a little
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = Math.min(dt, 0.05) / n; for (let i = 0; i < n; i++) { this.v += (-(this.back - b.rest) * 26000 - this.v * 62) * h; this.back += this.v * h; if (this.back < b.rest - 0.035) { this.back = b.rest - 0.035; this.v *= -0.4; } } this.at = [this.at[0] * Math.exp(-90 * dt), this.at[1] * Math.exp(-90 * dt), -this.back];
  }
  /** how much each limb gives until its half of the string reaches the fingers */
  private give(s: 1 | -1): number { const b = this.bow, L = hyp(b.half, b.nock + b.rest), y = this.at[1] * s, z = this.at[2], miss = (a: number) => { const { tip } = tipAt(b, a); return hyp(this.at[0], tip[0] - y, tip[1] - z) - L; }; let lo = -0.12, hi = 0.75; if (miss(hi) > 0) return hi; if (miss(lo) < 0) return lo; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (miss(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2; }
  /** writes the six joints. p, q = the hand; X, Y, Z = the bow's axes in the bind pose, bind = the hand's place there */
  write(set: (i: number, p: V, q: Q) => void, p: V, q: Q, X: V, Y: V, Z: V, size: number) {
    const b = this.bow, loc = (x: number, y: number, z: number): V => mul(add(add(mul(X, x), mul(Y, y)), mul(Z, z)), size), N = loc(...this.at);
    ([1, -1] as const).forEach((s, k) => {
      const a = this.give(s), spin = (u: number): Q => { const h = (-u * s) / 2; return [X[0] * Math.sin(h), X[1] * Math.sin(h), X[2] * Math.sin(h), Math.cos(h)]; }, { h1, tip } = tipAt(b, a), q0 = spin(a), q1 = spin(2 * a), W = (o: V) => add(p, rot(q, o));
      const put = (i: number, from: V, to: V, r: Q) => set(k * 3 + i, W(sub(to, rot(r, from))), qmul(q, r)); put(0, loc(0, b.h0[0] * s, b.h0[1]), loc(0, b.h0[0] * s, b.h0[1]), q0); put(1, loc(0, b.h1[0] * s, b.h1[1]), loc(0, h1[0] * s, h1[1]), q1);
      const t0 = loc(0, b.half * s, b.nock), t1 = loc(0, tip[0] * s, tip[1]), d0 = norm(sub(loc(0, 0, -b.rest), t0)), d1 = norm(sub(N, t1)); put(2, t0, t1, between(d0, d1));
    });
  }
}
/** a direction from one unit vector to another, going round instead of through */
export const swing = (a: V, b: V, t: number): V => { const w = mix(a, b, t); return len(w) > 0.2 ? norm(w) : norm(add(w, mul(cross(a, dot(a, [0, 1, 0]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), 0.5))); };
