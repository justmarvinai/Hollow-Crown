/** Small helpers for writing key poses. */
import type { ClipDef, FootKey, Key } from '../../anim/clip';
type V3 = [number, number, number];
export function rest(k: Key): Omit<Key, 't'> { const { t: _t, ...r } = k; void _t; return r; }
/** the same pose after turning on the spot, + = to the left */
export function turned(k: Key, a: number): Omit<Key, 't'> { const v = (x?: V3): V3 | undefined => x && [x[0] + a, x[1], x[2]], o: Omit<Key, 't'> = rest(k); if (k.Pr) o.Pr = [k.Pr[0], k.Pr[1] + a, k.Pr[2]]; if (k.H) o.H = [k.H[0], k.H[1] + a, k.H[2]]; o.R = v(k.R); if (k.B) o.B = [k.B[0] + a, k.B[1]]; o.L = v(k.L); o.N = v(k.N); if (k.P) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); o.P = [k.P[0] * c + k.P[2] * s, k.P[1], k.P[2] * c - k.P[0] * s]; } return o; }
/** feet that go round with the body: a hop from t0 to t1 while turning from a0 to a1 */
export function spinFeet(t0: number, t1: number, a0: number, a1: number, lift: number, st: { L: V3; R: V3 }, n = 6): NonNullable<ClipDef['feet']> {
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = a0 + (a1 - a0) * u, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), f = ([x, z, y]: V3, ph: number): FootKey => [x * c + z * s, z * c - x * s, Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.15 + ph))) * lift, 25 * Math.sin(Math.PI * u), a + y]; return { t: t0 + (t1 - t0) * u, L: f(st.L, 0), R: f(st.R, 0.12) }; });
}
/** going round and round: one full turn every `per` seconds, feet pattering */
export function whirl(o: { per: number; turns: number; from?: number; pose: (a: number, i: number) => Omit<Key, 't'>; feet: { L: V3; R: V3 }; lift?: number }): ClipDef {
  const keys: Key[] = [], feet: NonNullable<ClipDef['feet']> = [], N = 6, a0 = o.from ?? 0; for (let i = 0; i <= o.turns * N; i++) { const a = a0 + (i / N) * 360, t = (i / N) * o.per; keys.push({ t, ...o.pose(a, i) }); const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), f = ([x, z, y]: V3, on: boolean): FootKey => [x * c + z * s, z * c - x * s, on ? (o.lift ?? 0.09) : 0, on ? 30 : 8, a + y]; feet.push({ t, L: f(o.feet.L, i % 2 === 0), R: f(o.feet.R, i % 2 === 1) }); }
  const dur = o.turns * o.per; return { dur, keys, air: [0, dur], feet };
}
