/** One living body: decides where the feet go, how it leans, looks, recoils and falls, and plays the current move on top. */
import { hyp, clamp, damp, lerp, ss, TAU, wrap } from '../sim/math';
import { Clip, newPose, type ClipDef, type FootKey, type Key } from './clip';
import type { Cloth } from './cloth';
import type { Lash } from './lash';
import { Ragdoll } from './ragdoll';
import { CH, NCH, type Foot, type Pose, type Skeleton } from './rig';
import { add, len, mix, mul, nlerp, sub, type Q, type V } from './v3';

export type Gait = { cadence: [number, number]; stance: [number, number]; lift: number; heel: number; bob: number; sway: number; twist: number; lean: number; width: number; arm: number; drag?: number; crouch: number; /** favours the left knee, as long as nobody is chasing them */ limp?: number };
/** how somebody carries themselves when nobody is fighting */
export type Calm = { base: Key; run: Key; idle: ClipDef; stance: MoveSet['stance']; /** small things people do when they stand about */ fidgets?: Record<string, ClipDef> };
export type MoveSet = { calm?: Calm; base: Key; run: Key; idle: ClipDef; gait: Gait; stance: { L: [number, number, number]; R: [number, number, number] }; clips: Record<string, ClipDef> };
/** what the rules tell the body each frame */
export type View = { x: number; y: number; z: number; vx: number; vz: number; face: number; look: V | null; move: string | null; t: number; seq: number; frozen: boolean; fall: { push: V; height: number; spin: number; id: number } | null; phase?: number; /** 0 = ready to fight, 1 = at ease */ calm?: number; /** how fast the move's own clock runs */ rate?: number };

type FootS = Foot & { mode: 'plant' | 'step' | 'swing' | 'free'; a: V; ay: number; ap: number; u: number; dur: number; lift: number };
const D = Math.PI / 180, SIDE = { L: 1, R: -1 } as const;
export class Actor {
  pose: Pose = newPose(); private tgt = newPose(); private tmp = newPose(); private off = newPose(); private offV = newPose(); private off2 = newPose(); private prev = newPose(); private vel = newPose(); private rate = 20;
  /** the rules may turn somebody to the mouse at once; the body still has to swing round: [how far behind, how fast it catches up] */
  private lag: [number, number] = [0, 0]; private faced = 0; /** where the body stood a moment ago */ private was: [number, number] = [0, 0];
  private run: Clip; private idle: Clip; private runC: Clip | null = null; private idleC: Clip | null = null; private fid: string[] = []; private fidget: string | null = null; private fidT = 0; private still = 0; private nextFid = 5; private calm = 0; private leanV = [0, 0]; private sink = 0; private clips: Record<string, Clip> = {}; L: FootS; R: FootS; private seq = -1; private last: string | null = null; private phase = 0; private walk = 0; private lean = [0, 0]; private pv = [0, 0]; private sv = [0, 0]; private rec = [0, 0, 0]; private recV = [0, 0, 0]; private lookYaw = 0; private lookPitch = 0; private time: number;
  doll: Ragdoll | null = null; private dollId = -1; private from: { q: Q[]; p: V[]; t: Q[] } | null = null; private fromT = 0; private started = false; stepped: ((side: 'L' | 'R', p: V, speed: number) => void) | null = null; hips: V = [0, 0, 0];
  /** he has the other weapon in his hands: clips with a 2 behind their name come first */ other = false; /** it can be seen in his hand */ spear = false;
  /** how far down the skirt they have on reaches, in links (Crowd.skirt) */ set skirt(n: number) { for (const c of this.cloth) if (c.prefix === 'skirt') c.hem = n; }
  /** of a whip */ lash: Lash | null = null;
  constructor(readonly sk: Skeleton, readonly set: MoveSet, readonly cloth: Cloth[], seed = 0) {
    this.run = new Clip({ dur: 1, keys: [] }, { ...set.base, ...set.run }); this.idle = new Clip(set.idle, set.base, true); for (const [k, d] of Object.entries(set.clips)) this.clips[k] = new Clip(d, set.base); const cm = set.calm; if (cm) { this.runC = new Clip({ dur: 1, keys: [] }, { ...cm.base, ...cm.run }); this.idleC = new Clip(cm.idle, cm.base, true); for (const [k, d] of Object.entries(cm.fidgets ?? {})) { this.clips['~' + k] = new Clip(d, cm.base); this.fid.push('~' + k); } } this.time = seed * 1.37; const f = (): FootS => ({ p: [0, 0, 0], yaw: 0, pitch: 0, toe: 1, mode: 'plant', a: [0, 0, 0], ay: 0, ap: 0, u: 0, dur: 0.2, lift: 0.07 }); this.L = f(); this.R = f();
  }
  /** a blow lands: dir = where it pushes, world space */
  hit(dir: V, k: number, face: number) { const s = Math.sin(face), c = Math.cos(face), f = dir[0] * s + dir[2] * c, l = dir[0] * c - dir[2] * s; this.recV[0]! += f * k * 11; this.recV[2]! -= l * k * 9; this.recV[1]! += (l > 0 ? 1 : -1) * k * 6 + f * k * 2; }
  private spot(v: View, s: 'L' | 'R', x: number, z: number): V { const a = Math.sin(v.face), b = Math.cos(v.face); void s; return [v.x + x * b + z * a, 0, v.z - x * a + z * b]; }
  private begin(f: FootS, mode: FootS['mode'], dur: number, lift: number) { f.a = [...f.p]; f.ay = f.yaw; f.ap = f.pitch; f.u = 0; f.dur = dur; f.lift = lift; f.mode = mode; }
  private land(f: FootS, s: 'L' | 'R', speed: number) { f.mode = 'plant'; f.pitch = Math.max(0, f.pitch); this.stepped?.(s, f.p, speed); }

  /** where a resting foot belongs right now */
  private rest(s: 'L' | 'R'): [number, number, number] { const a = this.set.stance[s], c = this.set.calm?.stance[s]; return c && this.calm > 0.01 ? [lerp(a[0], c[0], this.calm), lerp(a[1], c[1], this.calm), lerp(a[2], c[2], this.calm)] : a; }

  update(dt: number, view: View, ground: (x: number, z: number) => number, wind: V) {
    let v = view; this.calm = damp(this.calm, v.calm ?? 0, (v.calm ?? 0) > this.calm ? 2.6 : 13, dt); if (this.fid.length && !v.move && !v.fall && hyp(v.vx, v.vz) < 0.1 && this.calm > 0.95) { this.still += dt; if (this.fidget) { this.fidT += dt; if (this.fidT >= this.clips[this.fidget]!.dur) { this.fidget = null; this.still = 0; this.nextFid = 5 + 6 * ((this.time * 0.77) % 1); } } else if (this.still > this.nextFid) { this.fidget = this.fid[Math.floor(this.time * 1.31) % this.fid.length]!; this.fidT = 0; } } else { this.still = 0; this.fidget = null; } if (this.fidget) v = { ...v, move: this.fidget, t: this.fidT, seq: v.seq + 0.5 };
    { const j = wrap(v.face - this.faced), lt = v.frozen ? 0 : dt; this.faced = v.face; if (this.started && !this.doll && Math.abs(j) > 0.12 + 26 * dt) this.lag[0] = wrap(this.lag[0] - j); if (this.lag[0] || this.lag[1]) { const [o, w] = this.lag, k = 30, q = w + k * o, e = Math.exp(-k * lt); this.lag = [(o + q * lt) * e, (w - k * q * lt) * e]; if (Math.abs(this.lag[0]) < 1e-3 && Math.abs(this.lag[1]) < 1e-2) this.lag = [0, 0]; v = { ...v, face: v.face + this.lag[0] }; } }
    if (!this.started) { for (const s of ['L', 'R'] as const) { const [x, z, a] = this.rest(s); this[s].p = this.spot(v, s, x, z); this[s].yaw = v.face + a * D; } this.pv = [v.vx, v.vz]; this.was = [v.x, v.z]; }
    const root: V = [v.x, v.y, v.z];
    if (v.fall && v.fall.id !== this.dollId) { this.dollId = v.fall.id; const u: V = [v.vx * 0.2, 0, v.vz * 0.2]; if (this.doll) this.doll.kick(v.fall.push); else this.doll = new Ragdoll(this.sk, u, v.fall.push, v.fall.height, v.fall.spin); }
    if (this.doll) {
      if (v.fall) { if (!v.frozen) { this.doll.update(dt, ground, root); } this.doll.pose(); this.sk.slack(v.frozen ? 0 : dt); this.hips = this.sk.at('pelvis'); for (const c of this.cloth) c.update(dt, wind, ground(v.x, v.z)); this.lash?.update(dt, null, 0, v.x, v.z, v.face, ground(v.x, v.z)); return; }
      this.from = { q: this.sk.q.map((q) => [...q] as Q), p: this.sk.p.map((p) => [...p] as V), t: [] }; this.fromT = 0; this.doll = null; for (const s of ['L', 'R'] as const) { const [x, z, a] = this.rest(s); Object.assign(this[s], { p: this.spot(v, s, x, z), yaw: v.face + a * D, pitch: 0, mode: 'plant' }); } this.off.fill(0); this.offV.fill(0);
    }
    const ldt = v.frozen ? 0 : dt; this.time += ldt; const speed = hyp(v.vx, v.vz), clip = v.move ? (this.other ? this.clips[v.move + '2'] : undefined) ?? this.clips[v.move] : undefined, full = clip && !clip.def.upper;
    // what the body should look like now
    const T = this.tgt, moving = !full && speed > 0.45; this.walk = damp(this.walk, moving ? ss(0.2, 1.6, speed) : 0, moving ? 14 : 11, ldt); this.idle.sample(this.time % this.idle.dur, T); if (this.idleC && this.calm > 0.001) { this.idleC.sample(this.time % this.idleC.dur, this.tmp); for (let i = 0; i < NCH; i++) T[i] = lerp(T[i]!, this.tmp[i]!, this.calm); } this.breathe(T);
    if (ldt > 0) { const was = [this.L.p, this.R.p].map((p) => [...p] as V); this.sv = [damp(this.sv[0]!, v.vx, 24, ldt), damp(this.sv[1]!, v.vz, 24, ldt)]; this.gait(ldt, v, speed, moving, full ? clip : undefined); /* however suddenly a lunge ends, a foot still has to travel. Some moves carry the body along without any speed of its own, so what counts is how far it really went */ const went = hyp(v.x - this.was[0], v.z - this.was[1]), most = 10 * ldt + went * 1.7; /* a foot that stood still while the body left drags along behind it */ if (went < 3.5) for (const f of [this.L, this.R]) if (f.mode === 'plant') { const x = f.p[0] - v.x, z = f.p[2] - v.z, l = hyp(x, z); if (l > 0.98) { f.p[0] = v.x + (x / l) * 0.98; f.p[2] = v.z + (z / l) * 0.98; f.pitch = Math.max(f.pitch, 0.7); } } if (went < 3.5) [this.L, this.R].forEach((f, i) => { const d = sub(f.p, was[i]!), l = len(d); if (l > most) f.p = add(was[i]!, mul(d, most / l)); }); this.was = [v.x, v.z]; } if (this.walk > 0.001) this.runPose(T, v, speed);
    if (clip) { clip.sample(v.t, this.tmp); if (clip.def.upper) { for (let i = CH.sb; i < NCH; i++) T[i] = this.tmp[i]!; T[CH.pp]! += this.tmp[CH.pp]! * 0.4; T[CH.pw]! += this.tmp[CH.pw]! * (this.walk > 0.5 ? 0.4 : 0.8); T[CH.py]! += this.tmp[CH.py]!; } else T.set(this.tmp); }
    // move changes keep position and momentum, then ease into the new pose
    if (v.seq !== this.seq || v.move !== this.last) { if (this.started) { nearest(this.prev, T, CH.ba); if (this.sk.hold.edge2) nearest(this.prev, T, CH.na); for (const c of [CH.pw, CH.hw, CH.ra, CH.la]) this.prev[c] = T[c]! + wrap(this.prev[c]! - T[c]!); if (!this.sk.hold.edge2) this.prev[CH.na] = T[CH.na]! + wrap(this.prev[CH.na]! - T[CH.na]!); } if (this.started) for (let i = 0; i < NCH; i++) { this.off[i] = this.prev[i]! - T[i]!; this.offV[i] = clamp(this.vel[i]!, -14, 14) * (v.move ? 0.55 : 0.35); } this.rate = v.move ? 26 : 13; this.seq = v.seq; this.last = v.move; }
    if (ldt > 0) { const k = this.rate, e = Math.exp(-k * ldt); for (let i = 0; i < NCH; i++) { const o = this.off[i]!, w = this.offV[i]!, j = w + k * o; this.off[i] = (o + j * ldt) * e; this.offV[i] = (w - k * j * ldt) * e; } }
    for (let i = 0; i < NCH; i++) { const p = T[i]! + this.off[i]!; if (ldt > 0 && this.started) this.vel[i] = (p - this.prev[i]!) / ldt; this.prev[i] = p; this.pose[i] = p; }
    this.look(ldt, v, root, !!full); this.balance(ldt, v, !!full);
    // recoil keeps ringing even while the move itself is frozen by impact
    for (let i = 0; i < 3; i++) { const h = Math.min(dt, 0.034) / 3; for (let s = 0; s < 3; s++) { this.recV[i]! += (-230 * this.rec[i]! - 15 * this.recV[i]!) * h; this.rec[i]! += this.recV[i]! * h; } this.rec[i] = clamp(this.rec[i]!, -0.85, 0.85); }
    const sole = (f: FootS): Foot => ({ ...f, p: [f.p[0], ground(f.p[0], f.p[2]) + f.p[1], f.p[2]] }); let hint: V | null = null, hintL: V | null = null;
    if (clip) { clip.sample(v.t + 0.012 * (v.rate ?? 1), this.tmp); hint = this.sweep(v.face, CH.ba, CH.ra); if (this.sk.hold.edge2) hintL = this.sweep(v.face, CH.na, CH.la); }
    this.sk.solve(this.pose, root, v.face, sole(this.L), sole(this.R), Math.max(ldt, 1e-4), [this.rec[0]!, this.rec[1]!, this.rec[2]!], hint, hintL);
    if (this.from) { this.fromT += dt / 0.55; const k = ss(0, 1, this.fromT); const B = this.from; this.sk.q.forEach((q, i) => { const a = B.q[i]!, was = B.t[i] ?? a; const g = (was[0] * q[0] + was[1] * q[1] + was[2] * q[2] + was[3] * q[3] < 0 ? q.map((x) => -x) : [...q]) as Q; B.t[i] = g; const far = a[0] * g[0] + a[1] * g[1] + a[2] * g[2] + a[3] * g[3] < -0.85, r = a.map((x, j) => lerp(x, g[j]!, k)) as Q, l = Math.hypot(...r); this.sk.q[i] = far || l < 0.1 ? nlerp(a, g, k) : (r.map((x) => x / l) as Q); }); this.sk.p[0] = mix(B.p[0]!, this.sk.p[0]!, k); this.sk.chain(); if (this.fromT >= 1) this.from = null; }
    this.hips = this.sk.at('pelvis'); for (const c of this.cloth) c.update(dt, wind, v.y); this.lash?.update(ldt, v.move, v.t, v.x, v.z, v.face, ground(v.x, v.z)); this.started = true;
  }
  /** which way a weapon is about to travel, so its edge can lead. d = channel of its direction, h = channel of the hand */
  private sweep(face: number, d: number, h: number): V | null {
    const n = this.tmp, p = this.pose, da = n[d]! - p[d]! + (n[h]! - p[h]!) * 0.7, de = n[d + 1]! - p[d + 1]! + (n[h + 1]! - p[h + 1]!) * 0.7, a = p[d]!, e = p[d + 1]!, w: V = [Math.cos(a) * Math.cos(e) * da - Math.sin(a) * Math.sin(e) * de, Math.cos(e) * de, -Math.sin(a) * Math.cos(e) * da - Math.cos(a) * Math.sin(e) * de], m = Math.hypot(...w);
    if (m <= 0.03) return null; const s = Math.sin(face), c = Math.cos(face), k = Math.min(1, m / 0.12) / m; return [(w[0] * c + w[2] * s) * k, w[1] * k, (w[2] * c - w[0] * s) * k];
  }
  private breathe(T: Pose) { const t = this.time, b = Math.sin(t * 1.9); T[CH.sb]! += b * 0.018; T[CH.re]! += b * 0.012; T[CH.le]! += b * 0.014; T[CH.py]! += b * 0.0035; T[CH.hw]! += Math.sin(t * 0.61) * 0.07 * Math.max(0, Math.sin(t * 0.23)); }
  private runPose(T: Pose, v: View, speed: number) {
    const G = this.set.gait, w = this.walk, P = this.tmp, r = ss(1.2, 4.8, speed), s = lerp(G.stance[0], G.stance[1], r), ph = this.phase * TAU, m = ss(0, 3.5, speed); this.run.sample(0, P); if (this.runC && this.calm > 0.001) { this.runC.sample(0, this.off2); for (let i = 0; i < NCH; i++) P[i] = lerp(P[i]!, this.off2[i]!, this.calm); } const cs = Math.cos(ph), mid = Math.cos(2 * (ph - s * Math.PI));
    const f = this.dir(v, speed); P[CH.py] = P[CH.py]! - G.crouch * m - G.bob * mid * (0.5 + 0.5 * r); P[CH.pz]! += 0.03 * m * f[1]; P[CH.pw]! += -G.twist * cs * (0.6 + 0.4 * m) * f[1]; P[CH.pr]! += G.sway * Math.cos(ph - s * Math.PI); P[CH.st]! += G.twist * 1.75 * cs * f[1]; P[CH.ss]! -= G.sway * 0.8 * Math.cos(ph - s * Math.PI); P[CH.sb]! += 0.03 * mid; if (G.limp) { const k = G.limp * this.calm * Math.max(0, Math.cos(ph + Math.PI - s * Math.PI)); P[CH.py]! -= k * 0.05; P[CH.pr]! += k * 0.1; P[CH.ss]! += k * 0.07; P[CH.sb]! += k * 0.05; }
    const a = Math.cos(ph - 0.35), a2 = Math.cos(ph - 0.7); /* what lies on the shoulder stays there: the arm that holds it hardly swings */ const R = G.arm * (1 - 0.9 * ss(0.45, 0.65, P[CH.be]!) * ss(2.3, 2.6, Math.abs(P[CH.ba]!))); P[CH.ra]! += R * 0.5 * a; P[CH.re]! += R * 0.32 * a + R * 0.16 * mid; P[CH.rr]! += R * 0.05 * a; P[CH.be]! += R * 0.34 * a2; P[CH.ba]! += R * 0.25 * a2; P[CH.la]! += G.arm * 0.22 * a; P[CH.le]! -= G.arm * 0.2 * a + G.arm * 0.1 * mid; P[CH.ne]! += G.arm * 0.12 * a2; for (let i = 0; i < NCH; i++) T[i] = lerp(T[i]!, P[i]!, w);
  }
  /** movement direction in body space: [left, forward], unit length */
  private dir(v: View, speed: number): [number, number] { if (speed < 0.05) return [0, 1]; const s = Math.sin(v.face), c = Math.cos(v.face); return [(v.vx * c - v.vz * s) / speed, (v.vx * s + v.vz * c) / speed]; }

  private gait(dt: number, v: View, speed: number, moving: boolean, full?: Clip) {
    const G = this.set.gait, r = ss(1.2, 4.8, speed), T = 2 / (G.cadence[0] + G.cadence[1] * speed), s = lerp(G.stance[0], G.stance[1], r); const F = { L: this.L, R: this.R };
    if (full) {
      const d = full.def, t = v.t; if (d.air && t >= d.air[0] && t < d.air[1] && d.feet) { for (const k of ['L', 'R'] as const) { const f = F[k]; if (f.mode !== 'free') this.begin(f, 'free', 0.07, 0); f.u = Math.min(1, f.u + dt / f.dur); const q = feetAt(d.feet, t, k), g = this.spot(v, k, q[0], q[1]); g[1] = q[2]; const e = ss(0, 1, f.u); f.p = mix(f.a, g, e); f.yaw = v.face + (q[4] === undefined ? (k === 'L' ? 0.15 : -0.25) : q[4] * D); f.pitch = lerp(f.ap, q[3] * D, e); f.toe = 0; } return; }
      for (const k of ['L', 'R'] as const) if (F[k].mode === 'free' || F[k].mode === 'swing') { const st = d.steps?.some((q) => q[2] === k && t >= q[0] - 0.02 && t < q[1]); if (!st) { if (F[k].mode === 'free' || F[k].p[1] > 0.01) { this.begin(F[k], 'step', 0.09, 0); (F[k] as any).to = undefined; } else this.land(F[k], k, 2); } }
      for (const f of [this.L, this.R] as any[]) if (f.key && !d.steps?.includes(f.key)) f.key = undefined; // a step the last move never finished
      for (const q of d.steps ?? []) { const f = F[q[2]]; if (t >= q[0] && t < q[1] && !(f as any).key) { this.begin(f, 'step', q[1] - q[0], q[6] ?? 0.09); (f as any).key = q; } if (t >= q[1] && (f as any).key === q) (f as any).key = undefined; }
    } else { (this.L as any).key = (this.R as any).key = undefined; }
    if (moving) {
      if (F.L.mode !== 'swing' && F.R.mode !== 'swing' && this.walk < 0.2) { const d = this.dir(v, speed), along = (f: FootS) => { const q = sub(f.p, [v.x, 0, v.z]), a = Math.sin(v.face), c = Math.cos(v.face); return (q[0] * c - q[2] * a) * d[0] + (q[0] * a + q[2] * c) * d[1]; }; this.phase = along(F.L) < along(F.R) ? s : (s + 0.5) % 1; if (v.phase !== undefined) this.phase = v.phase; }
      this.phase = (this.phase + dt / T) % 1; if (v.phase !== undefined) { const e = ((v.phase - this.phase + 1.5) % 1) - 0.5; this.phase = (this.phase + e * Math.min(1, dt * 3) + 1) % 1; }
      const d = this.dir(v, speed), half = speed * T * s * 0.5, turn = clamp(Math.atan2(d[0], Math.abs(d[1]) + 0.25) * Math.sign(d[1] + 0.3), -0.8, 0.8);
      for (const k of ['L', 'R'] as const) {
        const f = F[k], p = (this.phase + (k === 'R' ? 0.5 : 0)) % 1, yaw = v.face + turn + SIDE[k] * 0.1; f.toe = 1;
        if (p < s) { const q = p / s; if (f.mode !== 'plant') this.land(f, k, speed); f.p[1] = damp(f.p[1], 0, 40, dt); f.pitch = q < 0.25 ? lerp(-0.2 * r, 0, q / 0.25) : ss(0.5, 1, q) * lerp(0.45, 0.95, r) * G.heel; }
        else {
          if (f.mode !== 'swing') this.begin(f, 'swing', 1, 0); const u = (p - s) / (1 - s), left = (1 - p) * T; const w = SIDE[k] * G.width, to = this.spot(v, k, d[0] * half + w, d[1] * half); to[0] += this.sv[0]! * left; to[2] += this.sv[1]! * left; const drag = G.drag && k === 'R' ? 0.35 : 1, e = lerp(u, ss(0, 1, u), 0.65);
          f.p = [lerp(f.a[0], to[0], e), G.lift * lerp(0.35, 1, r) * drag * Math.sin(Math.PI * Math.pow(u, 0.85)) + f.a[1] * (1 - u), lerp(f.a[2], to[2], e)]; f.yaw = f.ay + wrap(yaw - f.ay) * ss(0, 0.7, u); const hi = lerp(0.45, 1.25, r) * G.heel; f.pitch = u < 0.3 ? lerp(f.ap, hi, u / 0.3) : u < 0.8 ? lerp(hi, 0, ss(0.3, 0.8, u)) : lerp(0, -0.2 * r, (u - 0.8) / 0.2); f.toe = 0.4;
        }
      } return;
    }
    // standing, turning, being shoved: step only when a foot is in the wrong place, one foot at a time
    const lost = (k: 'L' | 'R') => { const [x, z, a] = this.rest(k), q = this.spot(v, k, x, z), f = F[k]; return hyp(q[0] - f.p[0], q[2] - f.p[2]) + Math.abs(wrap(v.face + a * D - f.yaw)) * 0.3; };
    const busy = F.L.mode === 'step' || F.R.mode === 'step'; if (F.L.mode === 'swing' || F.R.mode === 'swing') for (const k of ['L', 'R'] as const) if (F[k].mode === 'swing') { this.begin(F[k], 'step', 0.13, 0.02); }
    if (!busy) { const a = lost('L'), b = lost('R'), k = a > b ? 'L' : 'R', m = Math.max(a, b), lim = full ? 0.62 : 0.2; if (m > lim) this.begin(F[k], 'step', clamp(0.24 - m * 0.13, 0.11, 0.22), clamp(0.05 + m * 0.08, 0.05, 0.13)); }
    for (const k of ['L', 'R'] as const) {
      const f = F[k]; if (f.mode === 'plant') { f.pitch = damp(f.pitch, 0, 22, dt); f.p[1] = damp(f.p[1], 0, 30, dt); f.toe = 1; continue; } const key = (f as any).key as [number, number, string, number, number, number] | undefined, [x, z, a] = key ? [key[3], key[4], key[5]] : this.rest(k);
      f.u = Math.min(1, f.u + dt / f.dur); const left = (1 - f.u) * f.dur, to = this.spot(v, k, x, z); to[0] += this.sv[0]! * left; to[2] += this.sv[1]! * left; const e = ss(0, 1, f.u); f.p = [lerp(f.a[0], to[0], e), f.lift * Math.sin(Math.PI * f.u) + f.a[1] * (1 - e), lerp(f.a[2], to[2], e)]; f.yaw = f.ay + wrap(v.face + a * D - f.ay) * e; f.pitch = lerp(f.ap, 0, e) + 0.4 * Math.sin(Math.PI * f.u) * (1 - f.u); f.toe = 0.5; if (f.u >= 1) this.land(f, k, len(sub(f.p, f.a)) / f.dur * 0.6);
    }
  }
  private look(dt: number, v: View, root: V, full: boolean) {
    let y = 0, p = 0; if (v.look) { const d = sub(v.look, add(root, [0, 1.6, 0])); y = clamp(wrap(Math.atan2(d[0], d[2]) - v.face), -1.25, 1.25); p = clamp(-Math.atan2(d[1], hyp(d[0], d[2])), -0.5, 0.6); if (Math.abs(wrap(Math.atan2(d[0], d[2]) - v.face)) > 2.2) y *= 0.3; } const k = full ? 0.25 : 1; this.lookYaw = damp(this.lookYaw, y * k, 11, dt); this.lookPitch = damp(this.lookPitch, p * k, 9, dt);
    this.pose[CH.hw]! += this.lookYaw * 0.8; this.pose[CH.hp]! += this.lookPitch * 0.7; this.pose[CH.st]! += this.lookYaw * 0.32;
  }
  private balance(dt: number, v: View, full: boolean) {
    if (dt > 0) { const ax = clamp((v.vx - this.pv[0]!) / dt, -40, 40), az = clamp((v.vz - this.pv[1]!) / dt, -40, 40); this.pv = [v.vx, v.vz]; const k = full ? 0.35 : 1, G = this.set.gait; const to = [(v.vx * G.lean + ax * 0.0095) * k, (v.vz * G.lean + az * 0.0095) * k]; /* a loose spring: the body arrives a moment after the feet and settles */ for (let i = 0; i < 2; i++) for (let n = 0; n < 2; n++) { this.leanV[i]! += ((to[i]! - this.lean[i]!) * 165 - this.leanV[i]! * 17) * dt * 0.5; this.lean[i]! += this.leanV[i]! * dt * 0.5; } this.sink = damp(this.sink, full ? 0 : clamp(-(ax * v.vx + az * v.vz) / 160, 0, 1) * 0.09, 12, dt); }
    const s = Math.sin(v.face), c = Math.cos(v.face), f = clamp(this.lean[0]! * s + this.lean[1]! * c, -0.4, 0.5), l = clamp(this.lean[0]! * c - this.lean[1]! * s, -0.4, 0.4); this.pose[CH.py]! -= this.sink; this.pose[CH.pp]! += f * 0.6; this.pose[CH.sb]! += f * 0.5; this.pose[CH.pr]! -= l * 0.55; this.pose[CH.ss]! -= l * 0.4; this.pose[CH.hp]! += f * 0.25; this.pose[CH.hr]! -= l * 0.45;
  }
}
function feetAt(k: NonNullable<ClipDef['feet']>, t: number, s: 'L' | 'R') { let i = 0; while (i < k.length - 2 && t > k[i + 1]!.t) i++; const a = k[i]!, b = k[Math.min(i + 1, k.length - 1)]!, u = b === a ? 0 : ss(a.t, b.t, t); return [0, 1, 2, 3, 4].map((j) => lerp(a[s][j] ?? 0, b[s][j] ?? 0, u)) as FootKey; }
/** a blade direction can be written several ways (over the top or round the side); pick the one closest to where it goes next */
function nearest(p: Pose, t: Pose, c: number) {
  const a = p[c]!, e = p[c + 1]!, A = t[c]!, E = t[c + 1]!; let best = 1e9, x = a, y = e; for (const [u, w] of [[a, e], [a + Math.PI, Math.PI - e]] as const) { const q = A + wrap(u - A), r = E + wrap(w - E), d = Math.abs(q - A) + Math.abs(r - E); if (d < best) { best = d; x = q; y = r; } } p[c] = x; p[c + 1] = y;
}
