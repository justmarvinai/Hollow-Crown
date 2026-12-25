/** How a weapon is carried, and how a move that was drawn for one weapon is danced with another. */
import type { ClipDef, Key } from '../../anim/clip';
import type { MoveSet } from '../../anim/actor';
import type { Hold } from '../../anim/rig';
import type { Cls } from '../look';

/** what the left hand is busy with: something with a front, a second weapon, the same shaft, nothing, a bow, or a bundle of spare javelins */
export type Left = 'shield' | 'blade' | 'shaft' | 'free' | 'bow' | 'darts';
export type Stand = MoveSet['stance'];
export type Style = {
  hold: Hold; left: Left; /** where along the shaft the second hand sits */ gd?: number; /** from where to where on the weapon a swing glows; ends = the other end glows too */ glow: [number, number]; ends?: [number, number];
  base: Key; run: Key; stance: Stand; calm: { base: Key; run: Key; stance: Stand };
  /** what the owner's class changes about the way it stands */ tone?: Partial<Record<Cls, Partial<Key>>>;
  clips: Record<string, ClipDef>;
};
type V3 = [number, number, number];
const add3 = (a: V3 | undefined, b: V3): V3 => { const q = a ?? [0, 0, 0]; return [q[0] + b[0], q[1] + b[1], q[2] + b[2]]; };
const add2 = (a: [number, number] | undefined, b: [number, number]): [number, number] => { const q = a ?? [0, 0]; return [q[0] + b[0], q[1] + b[1]]; };
/** a quiet loop round one pose: weight from foot to foot, a breath, the hands drift. k = how restless */
export function sway(b: Key, dur: number, k = 1): ClipDef {
  const at = (t: number, s: number, up: number): Key => ({ t, P: add3(b.P, [0.03 * s * k, up * k, 0]), Pr: add3(b.Pr, [0, -3 * s * k, 1.8 * s * k]), S: add3(b.S, [up * 40 * k, 2.5 * s * k, -2.2 * s * k]), H: add3(b.H, [0, 1.5 * s * k, -0.8 * s * k]), R: add3(b.R, [1.4 * s * k, -2 * s * k, 0]), B: add2(b.B, [3 * s * k, -3 * s * k]), ...(b.L ? { L: add3(b.L, [1 * s * k, 1.6 * s * k, 0]) } : {}), ...(b.N ? { N: add3(b.N, [-2 * s * k, 3 * s * k, 0]) } : {}) });
  return { dur, keys: [{ ...b, t: 0 }, at(dur * 0.27, 1, -0.012), at(dur * 0.5, 0.1, 0.004), at(dur * 0.76, -1, -0.01), { ...b, t: dur }] };
}
/** a move drawn for the class's own weapon, in the hands of somebody who carries something else */
export function adapt(d: ClipDef, from: Left, to: Style): ClipDef {
  if (d.with?.[to.left]) return { ...d, ...d.with[to.left] }; if (from === to.left && !(from === 'shaft' && to.hold.level)) return d; const own = d.own, gd = to.gd ?? -0.2;
  let keys = d.keys.map((k): Key => { const q: Key = { ...k };
    if (to.left === 'shaft') { if (!own) { delete q.L; delete q.N; delete q.Le; } if (from !== 'shaft') delete q.G; else if (q.G) q.G = [q.G[0], q.G[1] < 0 ? Math.min(gd, -0.15) : gd]; }
    else { delete q.G; if (to.left === 'blade' && from === 'shield' && q.N) q.N = q.L && q.L[1] < -40 ? [q.N[0] - 45, -46, 0] : [q.N[0] * 0.5 - 34, 48 + q.N[1] * 0.5, 0]; if (to.left === 'shield' && from === 'shaft') { delete q.N; if (!own) { delete q.L; delete q.Le; } } }
    return q; });
  if (to.left === 'shaft' && own) { const [a, b] = own, on = (t: number, g: number): Key => ({ t, G: [g, gd] }); keys = [...keys, ...(a > 0.06 ? [on(0, 1), on(a - 0.05, 1)] : []), on(a, 0), ...(b < d.dur - 0.05 ? [on(b, 0), on(Math.min(d.dur, b + 0.14), 1)] : [on(d.dur, 0)])].sort((x, y) => x.t - y.t); const out: Key[] = []; for (const k of keys) { const l = out[out.length - 1]; if (l && Math.abs(l.t - k.t) < 1e-6) Object.assign(l, k); else out.push({ ...k }); } keys = out; }
  return { ...d, keys };
}
