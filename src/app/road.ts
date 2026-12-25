/** The first half minute of a new character: a cart on its way to Harrow Cross, a man who says good morning, and what comes of it. The rules stand still meanwhile; everybody in the picture is moved from here. Afterwards sim/morning.ts takes over. */
import { add, mad, mix, norm, qmul, qx, qy, qz, rot, sub, cross, type Q, type V } from '../anim/v3';
import type { Actor, View } from '../anim/actor';
import { makeFolk } from '../anim/people';
import { DUNSTAN } from '../content/cast';
import { MORNING } from '../content/morning';
import type { RoadLine } from '../content/text/road';
import { ahead } from '../render/assets';
import { files, pathsOf, type Dressed } from '../render/townsfolk';
import { height } from '../sim/field';
import type { Foe } from '../sim/fight';
import { roadX } from '../sim/lands/kingsacre';
import { clamp, damp, hyp, lerp, ss, TAU, wrap } from '../sim/math';
import type { Shot, Show } from './show';

/** where the cart ends up, and which way it points then */
export const PARKED = { x: -4.8, z: 39.4, a: 0.9 };
/** wheels: how big, how far out, how far behind the middle. The mule walks between the shafts */
const R = 0.56, OUT = 0.76, AXLE = -0.1, MULE = 2.3, WAGE: [number, number, number] = MORNING.up, ROPE = [0.52, 0.4, 0.25] as [number, number, number];
/** seconds a scythe takes for one stroke, and when it is heard */
const STROKE = 2.2, SWISH = 0.62;
const bearing = (z: number) => Math.atan2(roadX(z + 0.5) - roadX(z - 0.5), 1), rnd = (a: number, b: number) => a + Math.random() * (b - a);

type Take = { secs: number; go?: () => void; each?: (t: number, dt: number) => void; cam: (t: number) => Shot; says?: [at: number, line: RoadLine | null][]; marks?: [at: number, run: () => void][] };
type Actr = { d: Dressed; a: Actor; x: number; z: number; y: number; face: number; v: number; move: string | null; t: number; seq: number; on: boolean };
type Was = { f: Foe; x: number; z: number; face: number; mt: number; move: string | null; state: Foe['state'] };

export class Road {
  on = false; /** somebody says something, or has stopped saying it */ says: (l: RoadLine | null) => void = () => {}; /** the picture goes dark or comes back */ dark: (on: boolean) => void = () => {}; private done: () => void = () => {};
  private n = 0; private t = 0; private takes: Take[] = []; private hob: Actr | null = null; private dun: Actr | null = null; private z = 0; private step = 0; private turn = 0; private a = 0; private x = 0; private v = 0; private slew = 0; private shook = 0; private wheel: { p: V; v: V; roll: number; tip: number; a: number } | null = null; private hat: { p: V; v: V; a: number; r: number } | null = null; private free = { on: false, x: 0, z: 0, a: 0, step: 0 }; private mow = 0; private quiet = false; private foes: Was[] = []; private will: Foe | null = null; private mates: Show['g']['folk'] = []; private q: Q = [0, 0, 0, 1]; private o: V = [0, 0, 0]; private hoof = 0; private creak = 0; private cam: Shot = { from: [0, 2, 0], at: [0, 1, 1], fov: 34, live: true };
  constructor(private w: Show) {}
  /** while somebody chooses a face, the two on the cart are fetched, so that the ride begins at once */
  static ahead() { return ahead(pathsOf(['folk_tools', 'mate_hob_own', 'mate_hob', 'm_face6', ...files(DUNSTAN())])); }
  /** the two of them, before the picture opens */
  async ready() {
    const w = this.w, [h, d] = await Promise.all([w.band.folk('hob', 'drive'), w.town.wear.guest('dunstan', DUNSTAN(), 'lead')]), make = (q: Dressed, seed: number): Actr => { const a = makeFolk(q.rig, q.job.set, q.job.hold, seed, q.cast.tall ?? 1, false, q.cast.thigh); a.skirt = q.crowd.skirt; return { d: q, a, x: 0, z: 0, y: 0, face: 0, v: 0, move: 'work', t: 0, seq: 1, on: true }; };
    this.hob = make(h, 2); this.dun = make(d, 5); const r = await w.band.folk('hob', 'rouse'); this.rouse = make(r, 3);
  }
  private rouse: Actr | null = null; private away = false;
  start(done: () => void) {
    const w = this.w, g = w.g; this.on = true; this.done = done; this.takes = this.script(); this.n = -1; this.t = 0; this.quiet = false; this.wheel = this.hat = null; this.free.on = this.away = false; this.v = this.slew = this.shook = 0; this.mates = g.folk; g.folk = []; w.ride = this;
    const z = 25.6; this.will = g.add('harvester', roadX(z) + 0.3, z, 'ride', 0, 1); this.will.face = this.will.pf = 0.5; for (const f of g.foes) if (hyp(f.x, f.z - 20) < 34) { this.foes.push({ f, x: f.x, z: f.z, face: f.face, mt: f.mt, move: f.move, state: f.state }); if (f.kind === 'harvester') { f.state = 'work'; f.begin('work'); } }
    g.hero.begin('doze'); this.place(-3); this.next();
  }
  /** straight to the moment you wake up */
  skip() { if (!this.on) return; this.end(); }
  private end() {
    const w = this.w, g = w.g; this.on = false; w.ride = null; w.rise = 0; w.pin = null; if (w.stageCam && this.n >= this.takes.length) w.glide(this.cam, 1.15); else w.snapCamera(); w.stageCam = null; for (const o of this.foes) if (o.f === this.will) { /* he keeps coming: the first fight begins with him */ if (this.n < this.takes.length) { o.f.x = roadX(23); o.f.z = 23; } o.f.state = 'stalk'; o.f.begin(null); o.f.vx = o.f.vz = 0; o.f.keep(); } else { Object.assign(o.f, { x: o.x, z: o.z, face: o.face, state: o.state }); o.f.begin(o.move); o.f.mt = o.mt; o.f.keep(); } this.foes = []; this.will = null; g.folk = this.mates; g.hero.begin(null); for (const p of [this.hob, this.dun, this.rouse]) if (p) { p.d.crowd.flush(0); p.d.home?.(false); } this.says(null); this.done();
  }
  private next() { this.n++; this.t = 0; const T = this.takes[this.n]; if (!T) { this.end(); return; } this.cam = { ...T.cam(0), live: true }; T.go?.(); }

  // ------------------------------------------------------------------ one picture
  tick(dt: number) {
    const w = this.w, g = w.g, T = this.takes[this.n]; if (!T) return; const was = this.t; this.t += dt; for (const [at, l] of T.says ?? []) if (was <= at && this.t > at) this.says(l); for (const [at, run] of T.marks ?? []) if (was <= at && this.t > at) run();
    // the people in the field, one stroke like the other
    const m0 = this.mow; this.mow = (this.mow + dt) % STROKE; if (!this.quiet) for (const o of this.foes) if (o.f.move === 'work') { o.f.pt = m0 <= this.mow ? m0 : 0; o.f.mt = this.mow; } if (!this.quiet && m0 <= SWISH && this.mow > SWISH) { const f = this.will; if (f) w.snd.play('reap', { x: f.x, z: f.z, v: 0.5, r: 0.86, vary: 0.02, reach: 14 }); w.snd.play('reap', { x: 6, z: 19, v: 0.3, r: 0.78, vary: 0.02, delay: 0.04, reach: 14 }); }
    T.each?.(this.t, dt); this.roll(dt); const h = g.hero; if (h.move) { h.pt = h.mt; h.mt += dt; const dur = h.move === 'doze' ? 4.4 : h.move === 'flat' ? 2.6 : 99; if (h.mt >= dur) h.mt = h.pt = h.mt - dur; }
    for (const p of [this.hob, this.dun, this.rouse]) if (p) { p.t += dt; const D = p.move ? p.a.set.clips[p.move]?.dur ?? 9 : 9; if (p.t > D) { if (p.move === 'hat' || p.move === 'stand') p.t = D - 1e-3; else if (p.move === 'work' || p.move === 'whoa') p.t -= D; else this.act(p, 'work'); } }
    const N = T.cam(this.t); this.cam.from = N.from; this.cam.at = N.at; this.cam.fov = N.fov; this.cam.soft = N.soft; this.cam.focus = N.focus; w.stageCam = this.cam; w.pin = [lerp(this.cam.from[0], this.cam.at[0], 0.62), this.cam.at[1], lerp(this.cam.from[2], this.cam.at[2], 0.62)]; w.frame(dt, 1, [h.x, 0, h.z - 4], true); if (this.t >= T.secs) this.next();
  }
  private act(p: Actr | null, move: string | null) { if (!p || p.move === move) return; p.move = move; p.t = 0; p.seq++; }

  // ------------------------------------------------------------------ the cart
  /** puts the cart with its middle at this place on the road */
  private place(z: number) { this.z = z; this.x = roadX(z); this.a = bearing(z); }
  /** wheels turn, boards creak, and it never rides quite level */
  private roll(dt: number) {
    const w = this.w, d = this.v * dt, k = clamp(this.v / 7); if (this.wheel === null || this.v > 0) this.turn += d / R; this.step += d; this.shook = damp(this.shook, k, 6, dt); const s = this.step, b = lerp(0.35, 1.5, this.shook), run = this.slew; this.q = qmul(qy(this.a), qmul(qx(Math.sin(s * 3.3) * 0.012 * b), qz(Math.sin(s * 2.1 + 1) * 0.015 * b + Math.sin(s * 5.7) * 0.008 * b)));
    this.o = [this.x, height(this.x, this.z) + Math.abs(Math.sin(s * 4.3)) * 0.012 * b * (1 + this.shook * 2.5), this.z]; if (run > 0) { const q = settle(this.a, 1); this.q = slerp(this.q, q.q, run); this.o = mix(this.o, add([this.x, height(this.x, this.z), this.z], q.o), run); }
    if (this.v > 0.2 && (this.creak -= dt * (0.5 + this.v * 0.4)) < 0) { this.creak = 1.9; w.snd.play('axle', { x: this.x, z: this.z, v: 0.3 + 0.4 * k, r: 1.25 + 0.3 * k, vary: 0.08, reach: 9 }); }
    if (this.v > 0.2 && (this.hoof += d) > lerp(0.62, 1.5, k)) { this.hoof = 0; const m = this.at([rnd(-0.2, 0.2), 0, MULE + 0.4]); w.snd.play('tread', { x: m[0], z: m[2], v: 0.24 + 0.5 * k, r: 1.2, vary: 0.12, reach: 8 }); if (k > 0.5) w.fx.dust([m[0], height(m[0], m[2]) + 0.05, m[2]], 2, 0.4, 1.1, [0, 0, 0], 0.34); } if (k > 0.5) for (const s1 of [1, -1]) if (Math.random() < dt * 26) { const p = this.at([s1 * OUT, 0, AXLE]); w.fx.dust([p[0], height(p[0], p[2]) + 0.05, p[2]], 1, 0.5, 0.9, [0, 0.2, 0], 0.4); }
  }
  /** a point of the cart in the world */
  private at(p: V): V { return add(this.o, rot(this.q, p)); }

  // ------------------------------------------------------------------ everything that is drawn by hand, while the loose parts are gathered
  draw(dt: number) {
    const w = this.w, L = w.st.world.loose, h = w.g.hero; this.fly(dt); L.hold('haycart', this.o, this.q); for (const s of [1, -1]) if (s < 0 || !this.wheel) L.hold('haywheel', this.at([s * OUT, R, AXLE]), qmul(this.q, qmul(s < 0 ? qy(Math.PI) : [0, 0, 0, 1], qx(s < 0 ? -this.turn : this.turn)))); if (this.wheel) { const W = this.wheel; L.hold('haywheel', W.p, qmul(qy(W.a), qmul(qz(W.tip), qx(W.roll)))); }
    const F = this.free, k = clamp((this.v - 1.6) / 4), m = F.on ? [F.x, 0, F.z] as V : this.at([0, 0, MULE]); if (F.on) w.live.beasts.dora(F.x, F.z, F.a, F.step, true, 1); else if (!this.away) w.live.beasts.dora(m[0], m[2], this.a, this.v > 0.05 ? this.step + 0.01 : 0, true, k);
    if (this.hob?.on) { const p = this.at([0, 0.61, 1.05]), H = this.hob; H.x = p[0]; H.y = p[1]; H.z = p[2]; H.face = this.a; this.body(H, dt, p[1] - height(p[0], p[2])); } if (this.dun?.on) this.body(this.dun, dt, 0); if (this.rouse?.on) this.body(this.rouse, dt, 0);
    for (const p of [this.hob, this.dun, this.rouse]) if (p && !p.on && !(p === this.rouse && this.hob?.on) && !(p === this.hob && this.rouse?.on)) { p.d.crowd.flush(0); p.d.home?.(false); }
    // the hat on his head, in his hand, or where it fell
    const D = this.dun; if (this.hat) { const q = this.hat; L.hold('oldhat', q.p, qmul(qy(q.a), qmul(qx(0.1), qz(q.r)))); } else if (D?.on) { const sk = D.a.sk, hq = sk.rotOf('head'), top = add(sk.at('head'), rot(hq, [0, 0.135, 0.012])), off = D.move === 'hat' ? ss(0.42, 0.62, D.t) : 0, g = add(sk.at('gripL'), rot(qy(D.face), [-0.12, -0.02, -0.12])), hq2 = qmul(qy(D.face), qmul(qx(0.5), qz(-0.3))); L.hold('oldhat', mix(top, g, off), slerp(qmul(hq, qx(-0.06)), hq2, off)); }
    // reins to Hob's hands, a halter rope to Dunstan's
    const nose = (s: number): V => { const a = F.on ? F.a : this.a, q = qy(a), p = F.on ? [F.x, height(F.x, F.z), F.z] as V : m; return add([p[0], F.on ? p[1] : height(p[0], p[2]), p[2]], rot(q, [s * 0.1, 1.27, 1.06])); }; if (this.hob?.on && !F.on && !this.away) for (const s of [1, -1]) this.cord(this.hob.a.sk.at(s > 0 ? 'gripL' : 'gripR'), nose(s), 0.34, 14); if (D?.on && D.v > 0.2 && D.move !== 'hat' && !this.loosed) this.cord(D.a.sk.at('gripR'), nose(0), 0.16, 9); void h;
  }
  private loosed = false;
  private body(p: Actr, dt: number, up: number) {
    const w = this.w, y = height(p.x, p.z) + up, v: View = { x: p.x, y, z: p.z, vx: Math.sin(p.face) * p.v, vz: Math.cos(p.face) * p.v, face: p.face, look: null, move: p.v > 0.2 && p.move === 'work' ? null : p.move, t: p.t, seq: p.seq, frozen: false, fall: null, calm: 0 }; if (p.v > 0.2 && p.move === 'work') p.t = 0;
    this.up = up; p.a.update(dt, v, up ? this.floor : w.ground, w.wind); const C = p.d.crowd; C.put(p.a.sk); C.fx.set([0, 0, 0, 1], 0); C.flush(1); p.d.home?.(true); if (!up) w.st.marks.press(p.x, p.z, 0.32, 0.8, 0, 0);
  }
  private up = 0; private floor = (x: number, z: number) => height(x, z) + this.up;
  private cord(a: V, b: V, sag: number, n: number) { const G = this.w.fx.bits, P = (u: number): V => { const m = mix(a, b, u); return [m[0], m[1] - Math.sin(u * Math.PI) * sag, m[2]]; }, thick = 0.034; for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n), d = sub(P((i + 1) / n), P(i / n)), u = norm(d), ax = cross([0, 1, 0], u), s = Math.hypot(...ax); G.show({ x: p[0], y: p[1], z: p[2], size: thick, len: (Math.hypot(...d) * 1.3) / thick, c: ROPE, a: 1, ax: s > 1e-4 ? ax[0] / s : 1, ay: s > 1e-4 ? ax[1] / s : 0, az: s > 1e-4 ? ax[2] / s : 0, ang: Math.atan2(s, u[1]), shape: 0 }); } }
  /** things that came loose: the wheel, the hat, and Dora */
  private fly(dt: number) {
    const W = this.wheel, H = this.hat, F = this.free; if (W) { const y = height(W.p[0], W.p[2]), flat = Math.abs(W.tip), s = hyp(W.v[0], W.v[2]); W.v[1] -= 12 * dt; W.p = mad(W.p, W.v, dt); const low = y + lerp(R, 0.07, ss(0, Math.PI / 2, flat)); if (W.p[1] < low) { W.p[1] = low; if (W.v[1] < -1.5) this.w.snd.play('knock', { x: W.p[0], z: W.p[2], v: 0.5, r: 1.2, reach: 9 }); W.v[1] = W.v[1] < -1 ? -W.v[1] * 0.35 : 0; } W.v[0] *= Math.exp(-0.75 * dt); W.v[2] *= Math.exp(-0.75 * dt); W.roll += (s * dt) / R; W.a += dt * 0.5; if (s < 2.6) W.tip = Math.min(Math.PI / 2, W.tip + dt * (0.35 + W.tip * 4.5)); }
    if (H) { const y = height(H.p[0], H.p[2]) + 0.02; H.v[1] -= 9 * dt; H.p = mad(H.p, H.v, dt); if (H.p[1] < y) { H.p[1] = y; H.v[1] = H.v[1] < -1 ? -H.v[1] * 0.25 : 0; H.v[0] *= Math.exp(-5 * dt); H.v[2] *= Math.exp(-5 * dt); H.r = damp(H.r, 0, 8, dt); } H.a += dt * (Math.abs(H.v[0]) + Math.abs(H.v[2])) * 1.6; }
    /* she turns round and goes home */ if (F.on) { const v = 7.6 * dt; F.a = damp(F.a, 3.05, 4.2, dt); F.x += Math.sin(F.a) * v; F.z += Math.cos(F.a) * v; F.step += v; }
  }

  // ------------------------------------------------------------------ the shots
  private script(): Take[] {
    const w = this.w, g = w.g, h = g.hero, E = Math.PI, C = (p: V): V => this.at(p), P = (z: number, dx: number, y: number): V => [roadX(z) + dx, height(roadX(z) + dx, z) + y, z], hob = () => this.hob!, dun = () => this.dun!, S = w.snd;
    /** the cart rolls on, you on the sacks, Dunstan in front of the mule */
    const ride = (v: number, lead = MULE + 2.55) => (_t: number, dt: number) => { this.v = damp(this.v, v, 3, dt); this.place(this.z + this.v * dt * Math.cos(this.a)); const D = dun(); D.v = this.v; const z = this.z + lead; D.z = z; D.x = roadX(z) - 0.12; D.face = bearing(z); this.lay(); };
    return [
      // from the front, close to the ground: who they are, and where they come from
      { secs: 9.2, go: () => { this.place(-4.5); this.v = 1.12; hob().on = dun().on = true; this.rouse!.on = false; this.loosed = false; this.act(hob(), 'work'); this.act(dun(), 'work'); }, each: ride(1.12), cam: (t) => { const z = lerp(8.2, 12.6, ss(-1, 10, t)); return { from: P(z, 2.5, lerp(0.62, 0.95, ss(0, 9, t))), at: C([0.1, 1.15, 2.2]), fov: 30 }; }, says: [[1.6, 'toll0'], [5.2, 'toll1'], [8.3, null]], marks: [[4.6, () => this.act(hob(), 'back')]] },
      // over the tailboard: the one who is paid for this
      { secs: 6, go: () => { this.place(7.4); this.act(hob(), 'work'); }, each: ride(1.12), cam: (t) => ({ from: C([lerp(0.98, 0.84, t / 6), lerp(1.98, 1.9, t / 6), lerp(-1.18, -1.0, t / 6)]), at: C([-0.02, 1.5, 0.72]), fov: 40, soft: 0.5, focus: 1.75 }), says: [[0.7, 'pay0'], [3.2, 'pay1'], [5.6, null]], marks: [[0.15, () => this.act(hob(), 'back')]] },
      // past all of them down the road: somebody is mowing
      { secs: 3.6, go: () => { this.place(12.2); this.act(hob(), 'work'); }, each: ride(1.12), cam: (t) => ({ from: C([lerp(-1.5, -1.3, t / 3.6), 2.55, -2.3]), at: C([0.2, 1.25, 5]), fov: 36 }), says: [[0.6, 'will0'], [3.4, null]], marks: [[0.25, () => this.act(dun(), 'sees')]] },
      // the scythe in front, the cart behind it
      { secs: 3.3, go: () => { this.place(13.4); this.act(dun(), 'work'); }, each: ride(0.95), cam: (t) => { const f = this.will!; return { from: [f.x - 1.7 + t * 0.05, height(f.x, f.z + 3.1) + 0.55, f.z + 3.1], at: [f.x - 0.55, height(f.x, f.z) + 1.02, f.z - 3], fov: 38, soft: 0.5, focus: 3.6 }; }, says: [[0.5, 'will1'], [2.9, null]] },
      // over his shoulder. All of them stop at once
      { secs: 5.6, go: () => { this.place(14.6); this.v = 0; this.loosed = true; const D = dun(), f = this.will!; D.x = roadX(20.2) + 0.1; D.z = 20.2; D.v = 1.1; this.act(D, 'work'); void f; }, each: (t, dt) => { this.lay(); const D = dun(), f = this.will!; D.face = Math.atan2(f.x - D.x, f.z - D.z); D.v = t < 2.3 ? 1.12 : damp(D.v, 0, 12, dt); if (D.v < 0.21) D.v = 0; D.x += Math.sin(D.face) * D.v * dt; D.z += Math.cos(D.face) * D.v * dt; if (this.quiet) for (const o of this.foes) { const q = o.f; q.face = q.pf = q.face + clamp(wrap(Math.atan2(D.x - q.x, D.z - q.z) - q.face), -1.7 * dt, 1.7 * dt) * ss(3.5, 3.9, t); if (q.move) { q.pt = q.mt; q.mt += dt; } } }, cam: (t) => { const D = dun(), a = D.face, s = Math.sin(a), c = Math.cos(a), k = ss(2.4, 5.6, t), b = lerp(1.75, 1.45, k); return { from: [D.x - s * b - c * -0.52, height(D.x, D.z) + 1.66, D.z - c * b + s * -0.52], at: [this.will!.x, height(this.will!.x, this.will!.z) + lerp(1.2, 1.4, k), this.will!.z], fov: lerp(34, 27, k), soft: 0.45 * k, focus: 3.9 }; }, says: [[1.7, 'will2'], [3.3, null]], marks: [[1.55, () => this.act(dun(), 'hat')], [3.1, () => { this.quiet = true; for (const o of this.foes) if (o.f.kind === 'harvester' && o.f.move === 'work') { o.f.state = 'notice'; o.f.begin(o.f === this.will ? 'notice' : null); } S.play('notice', { v: 0.55, r: 0.7, vary: 0 }); }], [4.75, () => { const f = this.will!; f.state = 'attack'; f.begin('chop'); S.play('draw', { x: f.x, z: f.z, v: 0.9, r: 0.8, reach: 9 }); }]] },
      // nobody has to see it. Dora does
      { secs: 1.7, go: () => { dun().on = false; const z = 21.4; this.hat = { p: P(z, -0.9, 1.5), v: [1.15, 0.6, -0.5], a: 0.6, r: 0.9 }; S.play('reap', { v: 1, r: 0.72, vary: 0 }); S.play('hurt', { v: 0.35, r: 0.8 }); w.shake(0.5); this.place(14.6); this.v = 0; }, each: (t, dt) => { this.lay(); this.v = t > 0.75 ? damp(this.v, 6, 3.4, dt) : 0; this.place(this.z + this.v * dt); }, cam: (t) => ({ from: P(23.4, 0.45, 0.3), at: add(this.hat ? mix(P(21.4, 0, 0.4), this.hat.p, 0.5) : P(21, 0, 0.3), [0, 0.32 + t * 0.12, -1.4]), fov: 34, soft: 0.35, focus: 2.2 }), marks: [[0.3, () => S.play('horse', { x: this.x, z: this.z + 2, v: 1, r: 1.2, reach: 20 })], [0.72, () => { S.play('gallop', { x: this.x, z: this.z, v: 0.9, reach: 20 }); this.act(hob(), 'whoa'); }]] },
      // twenty-five metres in three seconds
      { secs: 2.9, go: () => { this.place(18.6); this.v = 7.4; this.act(hob(), 'whoa'); }, each: (t, dt) => { const z = this.z + this.v * dt, k = ss(30, 39.4, z); this.v = damp(this.v, 7.6, 2, dt); this.z = z; const x0 = this.x; this.x = lerp(roadX(z), PARKED.x, k); this.a = damp(this.a, Math.atan2(this.x - x0, this.v * dt), 10, dt); this.lay(); w.shake(0.16 + t * 0.03); }, cam: (t) => { const p = C([0, 1.2, 0.9]); return { from: P(30.6, 5.4, 0.85), at: mix(p, P(30.6, 0, 1.2), 0.12), fov: lerp(38, 31, ss(0, 1.6, t) * (1 - ss(1.8, 2.9, t))) }; }, says: [[0.15, 'whoa'], [2.6, null]] },
      // and the wheel goes its own way
      { secs: 2.5, go: () => { this.z = 36.4; this.x = lerp(roadX(36.4), PARKED.x, ss(30, 39.4, 36.4)); this.a = -0.42; this.v = 7; }, each: (t, dt) => { if (t < 0.3) { this.z += this.v * dt; this.x = damp(this.x, PARKED.x, 6, dt); } else { this.v = damp(this.v, 0, 7, dt); this.x = damp(this.x, PARKED.x, 5, dt); this.z = damp(this.z, PARKED.z, 5, dt); this.a = damp(this.a, PARKED.a, 5.5, dt); this.slew = ss(0.3, 0.62, t); } this.lay(t > 0.36 ? t - 0.36 : 0); }, cam: (t) => ({ from: [3.1 - t * 0.12, height(3.1, 35) + 0.72, 35], at: mix([-3.4, height(-3.4, 38) + 0.8, 38.2], [PARKED.x, height(PARKED.x, PARKED.z) + 0.7, PARKED.z], ss(0, 0.9, t)), fov: 38 }), marks: [[0.3, () => {
        const p = C([OUT, 0.6, AXLE]); this.wheel = { p, v: [4.4, 2.1, -1.1], roll: this.turn, tip: 0, a: 1.75 }; S.play('smash', { v: 1, r: 0.8, vary: 0 }); S.play('snap', { v: 1, r: 0.8, vary: 0 }); w.shake(1, [0, -1, 0], 0.5); w.fx.scraps(C([0.6, 0.5, 0]), [0.3, 0.8, 0], 40, 'chip', 5, 1.2, 4); w.fx.dust(C([0.5, 0.1, 0.4]), 22, 1.1, 3.6, [0, 0, 0], 0.5); w.st.marks.blow(p[0], p[2], 1.6, 0.8, 1.4); this.free = { on: true, x: C([0, 0, MULE])[0], z: C([0, 0, MULE])[2], a: 0.95, step: this.step }; w.live.scare(p[0], p[2], 30);
      }], [0.42, () => S.play('flour', { v: 0.8, r: 0.9 })], [0.5, () => w.fx.dust(C([0, 1, 0]), 24, 1.1, 2.6, [0, 0.4, 0], 0.5, [0.97, 0.95, 0.9])], [1.0, () => S.play('gallop', { x: 9, z: 33, v: 0.6, reach: 14 })], [2.05, () => this.dark(true)]] },
      // somebody has you by the shoulder
      { secs: 6.4, go: () => { this.free.on = false; this.away = true; this.v = 0; this.x = PARKED.x; this.z = PARKED.z; this.a = PARKED.a; this.slew = 1; this.wheel = null; const [x, z, a] = WAGE; h.x = x; h.z = z; h.face = h.aim = a; h.begin('flat'); h.keep(); w.rise = 0; const Q = this.rouse!; Q.on = true; const s = Math.sin(a), c = Math.cos(a); Q.x = x - 0.98 * c + 0.04 * s; Q.z = z + 0.98 * s + 0.04 * c; Q.face = a + E / 2; const f = this.will!; f.x = roadX(19.4); f.z = 19.4; f.state = 'stalk'; f.begin(null); f.keep(); Q.v = 0; this.act(Q, null); this.act(Q, 'work'); hob().on = false; this.dark(false); }, each: (t, dt) => { const Q = this.rouse!, f = this.will!, v = t > 1.2 ? 1.15 : 0; f.keep(); f.face = f.pf = Math.atan2(h.x - f.x, h.z - f.z); f.vx = Math.sin(f.face) * v; f.vz = Math.cos(f.face) * v; f.x += f.vx * dt; f.z += f.vz * dt; if (t > 3.9 && h.move === 'flat') { h.begin('wake'); this.act(Q, 'stand'); } }, cam: (t) => { const k = ss(0, 6, t); const u = ss(3.9, 6, t), y = height(WAGE[0], WAGE[1]); return { from: [WAGE[0] + lerp(-2.5, -2.0, k), y + lerp(0.62, 1.15, k), WAGE[1] + lerp(2.35, 2.9, k)], at: [WAGE[0] + 0.25, y + lerp(0.5, 1.0, u), WAGE[1] - 0.1], fov: 36, soft: 0.3 * (1 - u), focus: 3.3 }; }, says: [[0.6, 'up0'], [2.0, 'up1'], [4.6, null]] },
    ];
  }
  /** where you lie: on the sacks, head forward, whatever the cart does. off = seconds since it threw you */
  private lay(off = 0) { const h = this.w.g.hero, p = this.at([0, 1.05, 0.13]); h.x = p[0]; h.z = p[2]; h.face = h.aim = this.a + Math.PI; h.keep(); this.w.rise = p[1] - height(p[0], p[2]); if (off > 0) { h.x += off * 3.2; h.z -= off * 2.6; h.keep(); this.w.rise = Math.max(0, this.w.rise + off * 2.2 - off * off * 11); } }
}
/** how a cart lies with one wheel gone: on the end of its axle, and the shafts on the ground. k = 0 with both wheels */
export function settle(a: number, k: number): { q: Q; o: V } { const q = qmul(qy(a), qmul(qx(0.17), qz(-0.33 * k))), c = rot(q, [0, R, AXLE]), y = R - 0.25 * k; return { q, o: sub(add(rot(qy(a), [0, 0, AXLE]), [0, y, 0]), c) }; }
const slerp = (a: Q, b: Q, t: number): Q => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, k = 1 - t, r: Q = [a[0] * k + b[0] * s, a[1] * k + b[1] * s, a[2] * k + b[2] * s, a[3] * k + b[3] * s], l = Math.hypot(...r) || 1; return [r[0] / l, r[1] / l, r[2] / l, r[3] / l]; };
void TAU;
