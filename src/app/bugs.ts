/** Beetles and the Old Queen. Six legs don't fit the skeleton everybody else has, so they are put together from stiff parts here: a body, two wing cases on hinges, a head, legs that take real steps. To the rest of the picture they look like everybody else (`Shell` answers what an `Actor` answers). */
import type { Actor, View } from '../anim/actor';
import { add, frame, mix, norm, qmul, qx, qy, qz, reach, rot, sub, type Q, type V } from '../anim/v3';
import type { Foe } from '../sim/bodies';
import { clamp, damp, hyp, lerp, ss, TAU } from '../sim/math';
import type { LooseKind } from '../render/world';
import type { Show } from './show';

/** how a body is held at one moment: up, ahead (metres), nose down, roll, turn, the head's nod and turn, jaws, wing cases, how far the front legs are off the ground, how wide the feet stand, legs drawn in */
type Pose = [y: number, z: number, pitch: number, roll: number, yaw: number, nod: number, look: number, jaw: number, open: number, rear: number, wide: number, curl: number];
const P = (o: Partial<Record<'y' | 'z' | 'pitch' | 'roll' | 'yaw' | 'nod' | 'look' | 'jaw' | 'open' | 'rear' | 'wide' | 'curl', number>> = {}): Pose => [o.y ?? 0, o.z ?? 0, o.pitch ?? 0, o.roll ?? 0, o.yaw ?? 0, o.nod ?? 0, o.look ?? 0, o.jaw ?? 0.08, o.open ?? 0.03, o.rear ?? 0, o.wide ?? 1, o.curl ?? 0];
type Line = [number, Pose][];
const REST = P();
/** the moves of the small ones. A nip is a crouch, a jump and a look back at what it got */
const SMALL: Record<string, Line> = {
  nip: [[0, REST], [0.3, P({ z: -0.2, y: -0.03, pitch: -0.42, open: 0.5, rear: 0.6 })], [0.38, P({ z: -0.24, y: -0.04, pitch: -0.5, open: 0.62, rear: 0.8 })], [0.45, P({ z: 0.34, y: 0.16, pitch: 0.24, open: 0.2, nod: 0.3 })], [0.54, P({ z: 0.24, pitch: 0.12, nod: 0.4, y: -0.02 })], [0.85, REST]],
  notice: [[0, REST], [0.1, P({ y: 0.05, pitch: -0.5, open: 0.85, rear: 0.9 })], [0.24, P({ pitch: -0.42, open: 0.7, rear: 0.7 })], [0.4, REST]], stagger: [[0, P({ pitch: -0.4, z: -0.12, open: 0.55, roll: 0.25, rear: 0.5 })], [0.18, P({ pitch: 0.1, roll: -0.12, y: -0.03 })], [0.4, REST]],
};
/** and hers. The rules say when a blow lands, see FOES.queen in content/moves.ts */
const LARGE: Record<string, Line> = {
  bite: [[0, REST], [0.34, P({ z: -0.5, y: -0.08, pitch: -0.12, nod: -0.4, jaw: 0.8, open: 0.18, rear: 0.12 })], [0.62, P({ z: -0.62, y: -0.12, pitch: -0.16, nod: -0.5, jaw: 1.0, open: 0.22, rear: 0.16 })], [0.72, P({ z: 0.62, y: -0.04, pitch: 0.16, nod: 0.22, jaw: 0.45, open: 0.08 })], [0.79, P({ z: 0.6, y: -0.08, pitch: 0.18, nod: 0.34, jaw: -0.06 })], [1.0, P({ z: 0.34, pitch: 0.1, nod: 0.3, look: 0.3, jaw: 0 })], [1.35, REST]],
  stamp: [[0, REST], [0.3, P({ y: -0.16, pitch: 0.1, wide: 1.08 })], [0.74, P({ y: 0.42, z: -0.2, pitch: -0.62, nod: 0.35, jaw: 0.7, open: 0.4, rear: 1 })], [0.9, P({ y: 0.48, z: -0.18, pitch: -0.68, nod: 0.4, jaw: 0.85, open: 0.5, rear: 1 })], [1.0, P({ y: -0.24, z: 0.16, pitch: 0.16, nod: 0.1, jaw: 0.2, open: 0.26, wide: 1.16 })], [1.1, P({ y: -0.2, z: 0.12, pitch: 0.12, nod: 0.2, open: 0.14, wide: 1.16 })], [1.4, P({ y: -0.05, pitch: 0.03, wide: 1.05 })], [1.8, REST]],
  charge: [[0, REST], [0.4, P({ y: -0.2, z: -0.5, pitch: 0.12, nod: 0.18, open: 0.3, wide: 1.06 })], [0.95, P({ y: -0.26, z: -0.72, pitch: 0.16, nod: 0.24, open: 0.5, jaw: 0.6, wide: 1.1 })], [1.08, P({ y: -0.06, z: 0.2, pitch: 0.1, nod: 0.1, open: 0.16, jaw: 0.4 })], [2.1, P({ y: -0.1, z: 0.2, pitch: 0.14, nod: 0.12, open: 0.1, jaw: 0.4 })], [2.4, P({ y: -0.1, z: -0.24, pitch: -0.16, nod: -0.2, open: 0.3, wide: 1.12 })], [2.8, P({ pitch: 0.04, look: 0.4 })], [3.2, REST]],
  dig: [[0, REST], [0.26, P({ y: 0.12, pitch: -0.2, nod: -0.3, jaw: 0.6, rear: 0.4, open: 0.2 })], [0.55, P({ y: -0.5, z: 0.3, pitch: 0.62, nod: 0.4, jaw: 0.3, wide: 1.1 })], [0.9, P({ y: -2.5, z: 0.7, pitch: 0.9, nod: 0.4 })], [4.0, P({ y: -2.6, z: 0, pitch: -0.7 })], [4.1, P({ y: -1.2, pitch: -0.9, nod: -0.3, jaw: 0.9, rear: 0.6 })], [4.22, P({ y: 0.75, z: 0.1, pitch: -0.55, nod: -0.3, jaw: 1, open: 0.9, rear: 1 })], [4.5, P({ y: -0.2, pitch: 0.12, nod: 0.1, open: 0.3, wide: 1.14 })], [4.75, P({ y: -0.03, pitch: 0, open: 0.1 })], [5.2, REST]],
  brood: [[0, REST], [0.5, P({ y: -0.12, pitch: 0.08, nod: 0.3, open: 0.2 })], [0.9, P({ y: 0.22, pitch: -0.36, nod: -0.5, jaw: 1, open: 1.15, rear: 0.3 })], [1.5, P({ y: 0.2, pitch: -0.34, nod: -0.55, jaw: 0.9, open: 1.2, rear: 0.3 })], [1.9, REST]],
  notice: [[0, REST], [0.35, P({ y: 0.08, pitch: -0.2, nod: -0.4, jaw: 0.3, open: 0.4 })], [0.7, P({ y: 0.16, pitch: -0.32, nod: -0.5, jaw: 1, open: 0.95, rear: 0.5 })], [1.0, P({ y: -0.06, pitch: 0.06, nod: 0.1, jaw: 0.3, open: 0.4 })], [1.2, REST]], stagger: [[0, P({ z: -0.2, pitch: -0.24, roll: 0.14, open: 0.35, nod: -0.3 })], [0.25, P({ y: -0.12, pitch: 0.06, roll: -0.08 })], [0.6, REST]],
};
const STUNNED = P({ y: -0.36, pitch: 0.05, nod: 0.42, jaw: 0.5, open: 1.25, wide: 1.24 }), ASLEEP = P({ y: -0.34, nod: 0.3, wide: 1.1 }), GONE = P({ y: -0.42, pitch: 0.06, roll: 0.24, nod: 0.5, jaw: 0.6, open: 0.95, wide: 0.86, curl: 0.4 });
const along = (L: Line, t: number, out: Pose) => { let i = 1; while (i < L.length - 1 && L[i]![0] < t) i++; const [a, A] = L[i - 1]!, [b, B] = L[i]!, u = clamp((t - a) / (b - a)), k = u * u * (3 - 2 * u); for (let j = 0; j < 12; j++) out[j] = A[j]! + (B[j]! - A[j]!) * k; };

/** where the legs grow, how they stand, and in which of the two groups of three they step */
const SIX = [0, 1, 2, 3, 4, 5].map((i) => ({ s: i % 2 ? -1 : 1, row: i >> 1, trio: ((i >> 1) + (i % 2)) % 2 }));
type Leg = { at: V; from: V; to: V; t: number; dur: number };
const HIPS = { x: 0.52, y: 0.52, z: [0.76, 0.2, -0.42], turn: [-0.7, 0.05, 0.7], out: 0.86, thigh: 0.64, shin: 0.84 };
const MID: Record<string, number> = { chest: 0, spine2: 0, spine1: 0, pelvis: 0, head: 1 };

export class Shell {
  hips: V = [0, 0, 0]; size: number; readonly queen: boolean; /** a foot came down here */ stepped: ((s: string, p: V, v: number) => void) | null = null; /** where the body and the head are, for whatever sticks in them */ private q: Q = [0, 0, 0, 1]; private hq: Q = [0, 0, 0, 1]; private at: V = [0, 0, 0]; private head: V = [0, 0, 0]; private o: V = [0, 0, 0];
  readonly sk = { def: { index: new Proxy(MID, { get: (t, k) => (k === 'flail2' ? undefined : t[k as string] ?? 0) }) as Record<string, number> }, q: [this.q, this.hq] as Q[], at: (b: string): V => (b === 'head' ? this.head : this.at), point: (_b: string, p: V): V => add(this.at, p), tip: (_k: number): V => add(this.head, rot(this.hq, [0, -0.2 * this.size, 1.0 * this.size])) };
  private p: Pose = [...REST]; private goal: Pose = [...REST]; private seen = -1; private gait = 0; private turned = 0; private wob = { a: 0, b: 0, va: 0, vb: 0 }; private legs: Leg[] = []; private t = 0; private yaw = 0;
  constructor(private f: Foe) { this.queen = f.kind === 'queen'; this.size = this.queen ? 1 : 1.12 + ((f.id * 0.377) % 1) * 0.22; this.t = f.id * 1.7; }
  /** a blow from this side */
  hit(d: V, k: number, face: number) { const s = Math.sin(face), c = Math.cos(face), fw = d[0] * s + d[2] * c, sd = d[0] * c - d[2] * s, m = this.queen ? 1.6 : 7; this.wob.va += fw * k * m; this.wob.vb -= sd * k * m; }
  update(dt: number, w: View, ground: (x: number, z: number) => number) {
    const f = this.f, Q = this.queen, S = this.size, v = hyp(w.vx, w.vz), g = this.goal, dead = !f.alive, back = !Q && (f.state === 'down' || dead); this.t += dt; const t = this.t, L = (Q ? LARGE : SMALL)[f.state === 'attack' ? f.atkName : f.state === 'notice' ? 'notice' : f.state === 'stagger' ? 'stagger' : ''], still = f.state === 'work' || f.state === 'home';
    if (dead && Q) for (let i = 0; i < 12; i++) g[i] = GONE[i]!; else if (f.state === 'dizzy' && Q) for (let i = 0; i < 12; i++) g[i] = STUNNED[i]!; else if (f.state === 'sleep') for (let i = 0; i < 12; i++) g[i] = ASLEEP[i]! * (Q ? 1 : i === 0 ? 0.12 : 1); else if (L) along(L, w.t || f.st, g); else for (let i = 0; i < 12; i++) g[i] = REST[i]!;
    // what it does while nothing happens: breathe, chew, look about
    if (!dead && f.state !== 'sleep') { const b = Math.sin(t * (Q ? 1.7 : 5)); g[8] += (Q ? 0.03 : 0.04) * (1 + b); if (still) { g[5] += 0.3 + Math.sin(t * (Q ? 3.1 : 9)) * 0.16; g[7] += 0.16 * Math.abs(Math.sin(t * (Q ? 3.1 : 9))); g[6] += Math.sin(t * 0.7 + f.id) * 0.4; } else if (f.state === 'dizzy') { g[6] += Math.sin(t * 2.4) * 0.5; g[3] += Math.sin(t * 1.9) * 0.05; } else if (w.look && f.state !== 'attack') { const a = Math.atan2(w.look[0] - w.x, w.look[2] - w.z) - w.face; g[6] += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.6, 0.6); } if (Q && f.state === 'attack' && f.atkName === 'charge' && w.t < 1.05) { g[3] += Math.sin(t * 38) * 0.02; g[8] += Math.sin(t * 60) * 0.07; } }
    // moves are followed closely, everything else is eased into
    const fresh = this.seen !== w.seq; if (fresh) this.seen = w.seq; const k = L ? 1 - Math.exp(-(Q ? 26 : 38) * dt) : 1 - Math.exp(-(Q ? 5 : 12) * dt); for (let i = 0; i < 12; i++) this.p[i]! += (g[i]! - this.p[i]!) * k; const p = this.p;
    const W = this.wob, K = Q ? [90, 9] : [260, 15], n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { W.va += (-W.a * K[0]! - W.va * K[1]!) * h; W.vb += (-W.b * K[0]! - W.vb * K[1]!) * h; W.a = clamp(W.a + W.va * h, -0.5, 0.5); W.b = clamp(W.b + W.vb * h, -0.5, 0.5); }
    // over on the back, and round again. A small one spins a little while it lies there
    this.turned = damp(this.turned, back ? 1 : 0, back ? 9 : 11, dt); const over = this.turned, air = this.queen ? 0 : Math.sin(clamp(over) * Math.PI) * 0.42; if (back && !dead) this.yaw += dt * Math.sin(t * 2.2) * 2.6; else this.yaw = damp(this.yaw, 0, 8, dt);
    this.gait += (v * dt) / (Q ? 1.9 : 0.62); const amp = clamp(v / (Q ? 2 : 1.2)), bob = Math.sin(this.gait * TAU * 2) * amp * (Q ? 0.03 : 0.012), sway = Math.sin(this.gait * TAU) * amp * (Q ? 0.035 : 0.07);
    const c = Q ? 0.8 : 0.17, y0 = ground(w.x, w.z), s = Math.sin(w.face), o = Math.cos(w.face), tilt = Q ? 0 : (ground(w.x - s * 0.3, w.z - o * 0.3) - ground(w.x + s * 0.3, w.z + o * 0.3)) / 0.6, low = Q ? 0 : over * (0.16 - c); this.hips = [w.x + s * p[1] * S, y0 + (c + p[0] + bob + low) * S + air, w.z + o * p[1] * S];
    const q = qmul(qy(w.face + p[4] + this.yaw), qmul(qx(p[2] + W.a * (Q ? 0.3 : 1) + tilt * (1 - over)), qz(p[3] + sway + W.b * (Q ? 0.3 : 1) + over * Math.PI))); for (let i = 0; i < 4; i++) this.q[i] = q[i]!; this.o = sub(this.hips, rot(q, [0, c * S, 0])); this.at = this.hips;
    const hp: V = Q ? [0, 0.74, 1.02] : [0, 0.195, 0.265]; this.head = add(this.o, rot(q, [hp[0] * S, hp[1] * S, hp[2] * S])); const hq = qmul(q, qmul(qy(p[6]), qx(p[5]))); for (let i = 0; i < 4; i++) this.hq[i] = hq[i]!; if (Q) this.walk(dt, w, v, ground, dead);
  }
  /** every foot stays where it is until the body has left it behind. Three at a time, never both groups */
  private walk(dt: number, w: View, v: number, ground: (x: number, z: number) => number, dead: boolean) {
    const p = this.p, s = Math.sin(w.face), c = Math.cos(w.face), wide = p[10], up = p[9], home = (i: number): V => { const L = SIX[i]!, a = HIPS.turn[L.row]!, x = L.s * (HIPS.x + Math.cos(a) * HIPS.out * wide), z = HIPS.z[L.row]! - Math.sin(a) * HIPS.out * wide * (dead ? 0.6 : 1); const X = w.x + x * c + z * s, Z = w.z - x * s + z * c; return [X, ground(X, Z) + 0.04, Z]; };
    if (!this.legs.length || hyp(this.legs[0]!.at[0] - w.x, this.legs[0]!.at[2] - w.z) > 4) this.legs = SIX.map((_, i) => { const at = home(i); return { at, from: at, to: at, t: 1, dur: 0.2 }; });
    const busy = [0, 0]; for (let i = 0; i < 6; i++) if (this.legs[i]!.t < 1) busy[SIX[i]!.trio]!++; const dur = clamp(0.62 / Math.max(1, v), 0.055, 0.24), far = clamp(0.22 + v * 0.05, 0.22, 0.55); let go = -1, most = far; for (let i = 0; i < 6; i++) { const L = this.legs[i]!, H = home(i), d = hyp(H[0] - L.at[0], H[2] - L.at[2]); if (L.t >= 1 && d > most && !busy[1 - SIX[i]!.trio]) { most = d; go = SIX[i]!.trio; } }
    for (let i = 0; i < 6; i++) {
      const L = this.legs[i]!, I = SIX[i]!, H = home(i), lift = I.row === 0 ? up : I.row === 1 ? up * 0.35 : 0; if (go === I.trio && L.t >= 1 && hyp(H[0] - L.at[0], H[2] - L.at[2]) > far * 0.35) { L.from = L.at; L.t = 0; L.dur = dur; }
      if (L.t < 1) { L.t = Math.min(1, L.t + dt / L.dur); const lead = dur * 0.9; L.to = [H[0] + w.vx * lead, H[1], H[2] + w.vz * lead]; const u = L.t * L.t * (3 - 2 * L.t), q = mix(L.from, L.to, u); q[1] = lerp(L.from[1], ground(q[0], q[2]) + 0.04, u) + Math.sin(L.t * Math.PI) * 0.34; L.at = q; if (L.t >= 1) this.stepped?.(I.s > 0 ? 'L' : 'R', q, Math.max(2, v)); }
      if (lift > 0.02) { const a: V = [0, lift * (I.row ? 0.5 : 1.15), 0]; this.up[i] = [a[1], lift * (I.row ? 0.1 : 0.45)]; } else this.up[i] = [0, 0];
    }
  }
  private up: [number, number][] = SIX.map(() => [0, 0]);
  /** draw it. lit = how bright a hit makes it, gone = 0 whole, 1 nothing left */
  draw(w: Show, lit: number, gone: number, angry: number) {
    const L = w.st.world.loose, S = this.size, q = this.q, o = this.o, p = this.p, k = gone > 0 ? S * (1 - ss(0.25, 0.95, gone)) : S, tone = 1 + lit * 5 + angry * 0.25, Q = this.queen, at = (x: V): V => add(o, rot(q, [x[0] * S, x[1] * S, x[2] * S])); if (k < 0.02) return; const N = (n: string) => ((Q ? 'queen' : 'bug') + n) as LooseKind;
    const dy = gone > 0 && !Q ? (1 - k / S) * -0.05 : 0; L.hold(N(''), [o[0], o[1] + dy, o[2]], q, k, tone); L.hold(N('_head'), this.head, this.hq, k, tone); const C: V = Q ? [0, 0.8, -0.52] : [0, 0.17, -0.13], R: V = Q ? [0.9, 0.8, 1.14] : [0.19, 0.185, 0.29], buzz = p[8] > 0.6 && !Q ? Math.sin(this.t * 90) * 0.12 : 0;
    for (const s of [1, -1]) L.hold(N(s > 0 ? '_case_l' : '_case_r'), at([s * R[0] * 0.3, C[1] + R[1] * 0.62, C[2] + R[2] * 0.74]), qmul(q, qmul(qy(s * p[8] * 0.7), qmul(qx(-p[8] + buzz), qz(s * p[8] * 0.3)))), k, tone);
    if (Q) {
      for (const s of [1, -1]) L.hold(N(s > 0 ? '_jaw_l' : '_jaw_r'), add(this.head, rot(this.hq, [s * 0.08, -0.24, 0.9])), qmul(this.hq, qy(s * (0.1 + p[7] * 0.75))), k, tone);
      for (let i = 0; i < 6; i++) { const I = SIX[i]!, l = this.legs[i]; if (!l) break; const a = HIPS.turn[I.row]!, hip = at([I.s * HIPS.x, HIPS.y, HIPS.z[I.row]!]), out = rot(q, [I.s * Math.cos(a), 0, -Math.sin(a)]), fw = rot(q, [0, 0, 1]), [uy, uz] = this.up[i]!, wave = uy > 0.3 ? Math.sin(this.t * 11 + i * 2) * 0.1 : 0; let foot: V = [l.at[0] + fw[0] * uz, l.at[1] + uy + wave, l.at[2] + fw[2] * uz]; if (p[11] > 0.02) foot = mix(foot, add(hip, rot(q, [I.s * 0.35, -0.35, 0])), p[11]); const pole = norm(add([0, 1.3, 0], out)), r = reach(hip, foot, HIPS.thigh, HIPS.shin, pole), d1 = norm(sub(r.mid, hip)), d2 = norm(sub(r.end, r.mid)); L.hold('queen_thigh', hip, frame([0, 1, 0], [1, 0, 0], d1, pole), k, tone); L.hold('queen_shin', r.mid, frame([0, 1, 0], [1, 0, 0], d2, pole), k, tone); }
      return;
    }
    const over = this.turned, dead = !this.f.alive, kick = over > 0.3 && !dead ? 1 : 0, amp = clamp(hyp(this.f.vx, this.f.vz) / 1.2); for (let i = 0; i < 6; i++) { const I = SIX[i]!, ph = (this.gait + I.trio * 0.5) * TAU, sw = kick ? Math.sin(this.t * 21 + i * 2.1) * 0.55 : Math.sin(ph) * 0.52 * amp, up = kick ? 0.35 + Math.cos(this.t * 21 + i * 1.3) * 0.4 : dead ? -1.15 * over : Math.max(0, Math.cos(ph)) * 0.42 * amp + (I.row === 0 ? p[9] * 0.9 : 0), a = [-0.7, 0.1, 0.75][I.row]!, y = I.s > 0 ? a - sw : Math.PI - a + sw; L.hold('bug_leg', at([I.s * 0.1, 0.112, [0.17, 0.02, -0.14][I.row]!]), qmul(q, qmul(qy(y), qz(up))), k, tone); }
  }
}
export const isBug = (f: Foe) => !!f.def.bug;
/** for the list of everybody in the picture */
export const shell = (f: Foe) => new Shell(f) as unknown as Actor;
