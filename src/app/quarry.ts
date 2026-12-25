/** What a Harrier shoots, throws, lays out and lets fly: arrows on the string, in the air and wherever they ended up, the pot of lime, the wire, the straw man and the hawk. */
import { LIME, RAIN } from '../content/abilities';
import { barley, height } from '../sim/field';
import type { Foe, Shot } from '../sim/bodies';
import { clamp, damp, lerp, ss, TAU } from '../sim/math';
import { add, conj, mad, norm, rot, sub, type V } from '../anim/v3';
import type { Col } from '../render/fx';
import type { Folk, Show } from './show';

/** how long an arrow, the heavy one and a javelin are, from tip to tail */
export const LONG = { arrow: 0.78, thick: 0.98, jav: 1.22 };
export type Stick = keyof typeof LONG;
const AIR: Col = [0.96, 0.97, 1], GOLD: Col = [1.35, 1.05, 0.5], LIMEC: Col = [0.97, 0.95, 0.9], PLUME: Col = [0.85, 0.6, 1.15], MOST = 90;
type Pin = { k: Stick; q: Folk | null; b: string; o: V; d: V; p: V; t: number; life: number; hum: number };
type Drop = { x: number; z: number; t: number; w: number; dx: number; dz: number };
type Bird = { p: V; v: V; a: number; bank: number; flap: number; dive: { id: number; t: number; from: V; at: V } | null };
type Line = { x: number; z: number; a: number; half: number; t: number; hit: number; gone: number };
export class Quarry {
  private pins: Pin[] = []; private drops: Drop[] = []; private more = 0; private birds: Bird[] = []; private wires = new Map<number, Line>(); private pots: { from: V; to: V; t: number; a: number }[] = []; private up: { p: V; v: V; t: number }[] = [];
  private straw = { x: 0, z: 0, face: 0, t: -1, gone: 0, a: 0, b: 0, va: 0, vb: 0 }; /** the hand came past the quiver and has one in it */ private took = false; /** the right hand holds a javelin */ armed = true; private bare = 0; private limes = new Map<number, number>(); private hiss = 0;
  constructor(private w: Show) {}
  reset() { this.pins = []; this.drops = []; this.birds = []; this.wires.clear(); this.pots = []; this.up = []; this.limes.clear(); this.straw.t = -1; this.straw.gone = 0; this.took = false; this.armed = true; this.bare = 0; }

  /** one of them with its tip at p, pointing along d */
  put(k: Stick, p: V, d: V, s = 1) { const u = norm(d); this.w.st.world.loose.put(k, p[0], p[1], p[2], Math.atan2(u[0], u[2]), -Math.asin(clamp(u[1], -1, 1)), 0, s); }
  /** where the tip of the arrow on the string is */
  tip(): V { const sk = this.w.hero.sk; return mad(sk.nock, sk.aim, LONG[this.kind()] * sk.size); }
  private kind(): Stick { return this.w.g.hero.move === 'yard' ? 'thick' : 'arrow'; }

  frame(dt: number) { this.hands(dt); this.stuck(dt); this.rain(dt); this.lime(dt); this.lines(dt); this.man(dt); this.hawk(dt); }

  /** what the hero has on the string or in the hand */
  private hands(dt: number) {
    const w = this.w, h = w.g.hero, sk = w.hero.sk; if (h.dead || !sk.armed) return;
    if (w.arm === 'javelins') { const body = w.st.hero, m = h.move, empty = !!m && /^(lime|wire|strawman|hawk|quiver|drink|rest)$/.test(m); if (empty) { this.armed = false; this.bare = 0; } else if (!this.armed) { this.bare += dt; const a = sk.at('gripR'), b = sk.at('gripL'); if (this.bare > 0.12 && (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.3 || this.bare > (m ? 0.62 : 0.3))) this.armed = true; } body.part('held0', this.armed); return; }
    if (h.quiver > 0) { const p = sk.point('chest', QUIVER); if (Math.random() < dt * 26) w.fx.glow([p[0] + (Math.random() - 0.5) * 0.2, p[1], p[2] + (Math.random() - 0.5) * 0.2], 0.1, 1.1, Math.random() < 0.5 ? GOLD : [0.35, 1.05, 0.7], 0.6, 1.4); if (Math.random() < dt * 7) w.fx.bits.add({ x: p[0], y: p[1], z: p[2], vx: (Math.random() - 0.5) * 1.6, vy: 1.6, vz: (Math.random() - 0.5) * 1.6, size: 0.1, len: 1.8, c: Math.random() < 0.5 ? [0.42, 0.22, 0.58] : [0.2, 0.62, 0.42], a: 1, g: 1.2, drag: 2, life: 1.3, spin: (Math.random() - 0.5) * 9 }); } if (!sk.string) return; const S = sk.size, hand = sk.at('gripR'), mouth = sk.point('chest', QUIVER); if (sk.on) { this.took = false; const kind = this.kind(), n = h.move === 'sheaf' ? Math.max(1, h.nocked) : h.move === 'hunt5' ? 3 : 1, side = norm([sk.aim[2], 0, -sk.aim[0]]); for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, d: V = [sk.aim[0] + side[0] * o * 0.055, sk.aim[1], sk.aim[2] + side[2] * o * 0.055], from: V = [sk.nock[0] + side[0] * o * 0.012, sk.nock[1], sk.nock[2] + side[2] * o * 0.012]; this.put(kind, mad(from, d, LONG[kind] * S), d, S); } if (h.move === h.arm.heavy && h.full && h.charge >= 1) { const p = this.tip(), t = w.time; w.fx.glows.show({ x: p[0], y: p[1], z: p[2], size: 0.42 + 0.06 * Math.sin(t * 21), a: 1.1, c: GOLD, shape: 1, ang: t * 2 }); } return; }
    if (Math.hypot(hand[0] - mouth[0], hand[1] - mouth[1], hand[2] - mouth[2]) < 0.24) this.took = true; if (this.took) { const d = norm(sub(sk.tip(1), sk.tip(0))); this.put('arrow', mad(hand, d, 0.6 * S), d, S); }
  }

  /** in the air. Returns the point it is drawn at */
  fly(s: Shot, p: V, d: V, off: number) {
    const w = this.w, fx = w.fx, jav = s.kind === 'javelin', big = s.move === 'yard', clean = !!s.sure || (s.hit?.force === 'heavy' && !!s.pierce), k: Stick = jav ? 'jav' : big ? 'thick' : 'arrow', v = Math.hypot(s.vx, s.vz) || 1, dir: V = [d[0], jav ? 0.05 - off * 0.1 - s.flown * 0.012 : -off * 0.1, d[2]], tip = mad(p, d, 0.35); this.put(k, tip, dir, jav ? 1.06 : 1.08); const q = LONG[k], c = clean || big ? GOLD : AIR;
    fx.glows.show({ x: p[0] - d[0] * q * 0.7, y: p[1], z: p[2] - d[2] * q * 0.7, vx: d[0] * v, vy: 0.01, vz: d[2] * v, size: big ? 0.13 : jav ? 0.07 : 0.036, len: big ? 26 : jav ? 16 : 22, a: big ? 1.4 : clean ? 1.2 : jav ? 0.55 : 0.6, c, shape: 10 });
    if (big) { fx.glows.show({ x: tip[0], y: tip[1], z: tip[2], size: 1.3, a: 0.75, c: GOLD }); if (Math.random() < 0.35) fx.glows.add({ x: tip[0], y: tip[1], z: tip[2], vx: 0, vy: 0.01, vz: 0, size: 0.5, a: 0.3, c: [1.1, 0.95, 0.75], g: 0, spin: 0, life: 0.22, shape: 2, grow: 4 }); for (const s of [-1, 1]) fx.glows.show({ x: p[0] - d[0] * 1.1 + d[2] * s * 0.14, y: p[1], z: p[2] - d[2] * 1.1 - d[0] * s * 0.14, vx: d[0] * v, vy: 0.01, vz: d[2] * v, size: 0.05, len: 40, a: 0.8, c: AIR, shape: 10 }); w.st.marks.blow(p[0], p[2], 1.5, 0.5); w.st.marks.press(p[0], p[2], 0.7, 0.8, d[0] * 0.8, d[2] * 0.8); if (w.soft(p[0], p[2])) fx.scraps([p[0], height(p[0], p[2]) + 0.2, p[2]], [d[0] * 0.3, 0.6, d[2] * 0.3], 2, barley(p[0], p[2]) > 0.5 ? 'barley' : 'grass', 4, 0.8, 2.2); if (Math.random() < 0.5) fx.dust([p[0], height(p[0], p[2]) + 0.05, p[2]], 1, 0.5, 1.6, [0, 0, 0], 0.4); }
    else { if (clean) { fx.glows.show({ x: tip[0], y: tip[1], z: tip[2], size: 0.5, a: 0.9, c: GOLD }); if (Math.random() < 0.6) fx.glow([p[0], p[1], p[2]], 0.09, 0.9, GOLD, 0.3, 0.1); } if (jav || clean) w.st.marks.press(p[0], p[2], 0.4, 0.3, d[0] * 0.5, d[2] * 0.5); }
  }
  /** it went in here */
  stick(k: Stick, x: number, z: number, dx: number, dz: number, q: Folk | null, low = false) {
    if (this.pins.length > MOST) this.pins.shift(); const jav = k === 'jav'; if (!q) { const a = (Math.random() - 0.5) * 0.3, d: V = low ? [dx * 0.6, -1, dz * 0.6] : [dx + dz * a, -0.45 - Math.random() * 0.25, dz - dx * a], y = height(x, z); const p: V = [x + dx * 0.15, y - 0.09, z + dz * 0.15]; this.pins.push({ k, q: null, b: '', o: p, d, p, t: 0, life: jav ? 9 : 6, hum: 1 }); return; }
    const sk = q.a.sk, b = jav ? ['chest', 'spine2'][Math.floor(Math.random() * 2)]! : ['chest', 'chest', 'spine2', 'spine1', 'pelvis'][Math.floor(Math.random() * 5)]!, i = sk.def.index[b]!, at = sk.at(b), turn = conj(sk.q[i]!), side = (Math.random() - 0.5) * 0.24, p: V = [at[0] + dx * (jav ? 0.16 : 0.07) - dz * side, at[1] + (Math.random() - 0.3) * 0.2, at[2] + dz * (jav ? 0.16 : 0.07) + dx * side]; this.pins.push({ k, q, b, o: rot(turn, sub(p, at)), d: rot(turn, [dx, -0.1 + (Math.random() - 0.5) * 0.35, dz + (Math.random() - 0.5) * 0.2]), p, t: 0, life: 30, hum: 1 });
  }
  /** they shiver when they strike, and sink away when nobody looks any more */
  private stuck(dt: number) {
    for (const n of this.pins) { n.t += dt; let p = n.p, d = n.d; if (n.q) { if (n.q.far || this.w.folk.get(n.q.body.id) !== n.q || n.q.gone > 0.4) { n.t = 99; continue; } const sk = n.q.a.sk, i = sk.def.index[n.b]!; p = add(sk.at(n.b), rot(sk.q[i]!, n.o)); d = rot(sk.q[i]!, n.d); } const s = Math.exp(-n.t * 7) * Math.sin(n.t * 90) * 0.09, last = n.q ? 0 : ss(n.life - 0.6, n.life, n.t); this.put(n.k, [p[0], p[1] - last * 0.5, p[2]], [d[0] + s, d[1], d[2] - s]); }
    this.pins = this.pins.filter((n) => n.t < n.life);
  }

  // ---------------------------------------------------------------- arrows from above
  /** up they go. They leave the picture and come down somewhere else */
  loft(n: number) { const w = this.w, sk = w.hero.sk, from = w.arm === 'javelins' ? sk.at('gripR') : sk.string ? sk.nock : sk.tip(0.5), f = w.g.hero.face; for (let i = 0; i < n; i++) { const a = f + (Math.random() - 0.5) * 0.5, s = 0.4 + Math.random() * 0.2; this.up.push({ p: [from[0], from[1], from[2]], v: [Math.sin(a) * s * 30, 30, Math.cos(a) * s * 30], t: -i * 0.022 }); } }
  private rain(dt: number) {
    const w = this.w, fx = w.fx, g = w.g; for (const o of this.up) { o.t += dt; if (o.t < 0) continue; o.p = mad(o.p, o.v, dt); this.put(w.arm === 'javelins' ? 'jav' : 'arrow', o.p, o.v, 1.1); fx.glows.show({ x: o.p[0], y: o.p[1] - 0.8, z: o.p[2], vx: o.v[0], vy: o.v[1], vz: o.v[2], size: 0.045, len: 26, a: 0.8, c: AIR, shape: 10 }); } this.up = this.up.filter((o) => o.t < 0.5);
    const FALL = 0.2, V = 40; for (const r of g.rains) { // the first ones have to arrive when the rules begin to hurt
      const left = RAIN.time - r.t; if (r.wait > 0) { const y = height(r.x, r.z), u = clamp(1 - r.wait / RAIN.wait); for (let i = 0; i < 14; i++) { const a = (i * TAU) / 14 + w.time * 1.4; fx.glows.show({ x: r.x + Math.sin(a) * r.r, y: height(r.x + Math.sin(a) * r.r, r.z + Math.cos(a) * r.r) + 0.1, z: r.z + Math.cos(a) * r.r, size: 0.24, a: 0.8 * u, c: AIR }); } fx.glows.show({ x: r.x, y: y + 0.1, z: r.z, size: 1.2, a: 0.25 * u, c: AIR }); }
      if (r.wait > FALL || left < FALL * 0.5) continue; this.more += dt * 52; while (this.more > 1) { this.more--; const a = Math.random() * TAU, q = r.r * Math.sqrt(Math.random()), wx = -0.16 + (Math.random() - 0.5) * 0.12, wz = -0.2 + (Math.random() - 0.5) * 0.12; this.drops.push({ x: r.x + Math.sin(a) * q, z: r.z + Math.cos(a) * q, t: FALL, w: 0, dx: wx, dz: wz }); }
      if ((this.hiss -= dt) < 0) { this.hiss = 0.11; w.snd.play('stick', { v: 0.16, x: r.x, z: r.z, r: 1.1 + Math.random() * 0.5, vary: 0.2 }); } }
    if (!g.rains.length) this.more = 0; for (const o of this.drops) { o.t -= dt; const y = height(o.x, o.z), l = Math.max(0, o.t) * V, p: V = [o.x - o.dx * l, y + l, o.z - o.dz * l]; if (o.t > 0) { this.put('arrow', p, [o.dx, -1, o.dz], 1.1); fx.glows.show({ x: p[0], y: p[1] + 0.9, z: p[2], vx: o.dx * V, vy: -V, vz: o.dz * V, size: 0.034, len: 26, a: 0.75, c: AIR, shape: 10 }); } else { if (this.pins.length > MOST) this.pins.shift(); const at: V = [o.x, y - 0.1, o.z]; this.pins.push({ k: 'arrow', q: null, b: '', o: at, d: [o.dx, -1, o.dz], p: at, t: 0, life: 2.6 + Math.random() * 1.2, hum: 1 }); if (Math.random() < 0.5) fx.dust([o.x, y + 0.04, o.z], 1, 0.22, 0.8, [0, 0, 0], 0.24); if (w.soft(o.x, o.z) && Math.random() < 0.5) fx.scraps([o.x, y + 0.08, o.z], [0, 0.7, 0], 2, barley(o.x, o.z) > 0.5 ? 'barley' : 'grass', 2, 0.8, 2); w.st.marks.press(o.x, o.z, 0.22, 0.6); } } this.drops = this.drops.filter((o) => o.t > 0);
  }

  // ---------------------------------------------------------------- lime
  /** a pot on its way */
  toss(x: number, z: number) { const w = this.w; this.pots.push({ from: w.hero.sk.at('handR'), to: [x, height(x, z), z], t: 0, a: Math.random() * 3 }); }
  private lime(dt: number) {
    const w = this.w, fx = w.fx; for (const p of this.pots) { p.t += dt; const u = clamp(p.t / LIME.fly), x = lerp(p.from[0], p.to[0], u), z = lerp(p.from[2], p.to[2], u), y = lerp(p.from[1], p.to[1], u) + Math.sin(u * Math.PI) * 1.5; w.st.world.loose.put('limepot', x, y, z, p.a + p.t * 5, p.t * 14, 0, 1.35); if (Math.random() < dt * 40) fx.puffs.add({ x, y, z, vx: 0, vy: 0.2, vz: 0, size: 0.1, grow: 1.6, a: 0.5, c: LIMEC, g: 0.3, drag: 2, life: 0.4 }); } this.pots = this.pots.filter((p) => p.t < LIME.fly);
    const seen = new Set<number>(); for (const c of w.g.clouds) { seen.add(c.id); const last = clamp((c.time - c.t) / 1.1), n = dt * 44 * last * (c.r / LIME.r) ** 2; if (Math.random() < n) { const a = Math.random() * TAU, q = (c.r - 0.45) * Math.sqrt(Math.random()), x = c.x + Math.sin(a) * q, z = c.z + Math.cos(a) * q; fx.puffs.add({ x, y: height(x, z) + 0.18 + Math.random() * 0.5, z, vx: w.wind[0] * 0.05 + Math.cos(a) * 0.25, vy: 0.12 + Math.random() * 0.2, vz: -Math.sin(a) * 0.25, size: 0.95 + Math.random() * 0.6, grow: 0.6, a: 0.5, c: LIMEC, g: -0.02, drag: 0.6, life: 1.4 + Math.random() * 0.7 }); }
      if (Math.random() < dt * 14 * last) { const a = Math.random() * TAU, x = c.x + Math.sin(a) * c.r * 0.96, z = c.z + Math.cos(a) * c.r * 0.96; fx.puffs.add({ x, y: height(x, z) + 0.1, z, vx: Math.cos(a) * 0.5, vy: 0.05, vz: -Math.sin(a) * 0.5, size: 0.4, grow: 0.8, a: 0.3, c: LIMEC, g: 0, drag: 0.8, life: 1 }); } if (Math.random() < dt * 9 * last) fx.glow([c.x + (Math.random() - 0.5) * c.r * 1.4, height(c.x, c.z) + 0.3 + Math.random() * 0.8, c.z + (Math.random() - 0.5) * c.r * 1.4], 0.06, 0.8, AIR, 0.8, 0.4);
      const id = this.limes.get(c.id), D = fx.decals.list, d = id === undefined ? null : D[id]; if (!d || d.id !== -20) this.limes.set(c.id, fx.decals.arc(c.x, c.z, 0, Math.PI, c.r, { kind: 3, life: 1, prog: 1, alpha: 0.01, col: [0.92, 0.92, 0.9], id: -20 })); else { d.age = 0.01; d.alpha = 0.62 * last * clamp(c.t * 5); } }
    for (const id of this.limes.keys()) if (!seen.has(id)) this.limes.delete(id);
  }

  // ---------------------------------------------------------------- the wire
  string(id: number, on: boolean, x: number, z: number, a: number, half: number) { const o = this.wires.get(id); if (on) this.wires.set(id, { x, z, a, half, t: 0, hit: 9, gone: 0 }); else if (o) o.gone = 1e-6; }
  trip(id: number) { const o = this.wires.get(id); if (o) o.hit = 0; }
  private lines(dt: number) { for (const [id, o] of this.wires) { o.t += dt; o.hit += dt; if (o.gone) { o.gone += dt; if (o.gone > 0.45) { this.wires.delete(id); continue; } } const c = Math.cos(o.a), s = Math.sin(o.a), l = o.half, yr = height(o.x + c * l, o.z - s * l), yl = height(o.x - c * l, o.z + s * l), e = ss(0, 0.14, o.t), j = Math.exp(-o.hit * 6) * Math.sin(o.hit * 70), q = o.gone / 0.45; /* the grass lies flat along it, or nobody would see where it is */ if (!o.gone) for (let i = -4; i <= 4; i++) this.w.st.marks.press(o.x + c * l * i * 0.25, o.z - s * l * i * 0.25, 0.42, 0.9, s * 0.2, c * 0.2, 0.05); this.w.st.world.loose.put('wire', o.x, (yr + yl) / 2 - 0.02 - (1 - e) * 0.34 - q * 0.4 + j * 0.05, o.z, o.a, j * 0.3 + q * 1.2, Math.atan2(yr - yl, 2 * l) + j * 0.03, l / 1.9); } }

  // ---------------------------------------------------------------- the straw man
  shove(k: number) { const a = Math.random() * TAU; this.straw.va += Math.sin(a) * k; this.straw.vb += Math.cos(a) * k; }
  private man(dt: number) {
    const w = this.w, d = w.g.decoy, s = this.straw; if (d) { if (s.t < 0) { s.t = 0; s.a = s.b = 0; s.va = 5; s.vb = 2; s.face = w.g.hero.face; } s.x = d.x; s.z = d.z; s.t += dt; } else { s.t = -1; return; } for (let i = 0; i < 4; i++) { const h = Math.min(dt, 0.034) / 4; s.va += (-190 * s.a - 6.5 * s.va) * h; s.vb += (-190 * s.b - 6.5 * s.vb) * h; s.a = clamp(s.a + s.va * h, -0.6, 0.6); s.b = clamp(s.b + s.vb * h, -0.6, 0.6); }
    const e = ss(0, 0.13, s.t), y = height(s.x, s.z), last = clamp((d.time - s.t) / 0.7); w.st.world.loose.put('strawman', s.x, y - 0.2 - (1 - e) * 1.2, s.z, s.face, 0, 0, 0.98, undefined, [s.a + Math.sin(w.time * 1.7) * 0.02 + (last < 1 ? Math.sin(w.time * 60) * 0.03 * (1 - last) : 0), s.b]); w.st.marks.press(s.x, s.z, 0.45, 0.7);
  }

  // ---------------------------------------------------------------- the hawk
  stoop(id: number, n: number) { const b = this.birds[n]; if (b) b.dive = { id, t: 0, from: [...b.p] as V, at: [0, 0, 0] }; }
  private hawk(dt: number) {
    const w = this.w, h = w.g.hero, on = h.hawk > 0 && !h.dead, n = on ? (h.has('twohawks') ? 2 : 1) : 0, H = w.heroP, t = w.time, L = w.st.world.loose;
    while (this.birds.length < n) { const a = h.face + 2.4 + this.birds.length * 2; this.birds.push({ p: [H[0] + Math.sin(a) * 13, H[1] + 8.5, H[2] + Math.cos(a) * 13], v: [-Math.sin(a) * 12, -2, -Math.cos(a) * 12], a: a + Math.PI, bank: 0, flap: 0, dive: null }); }
    this.birds = this.birds.filter((b, i) => {
      let to: V, speed = 9, turn = 4.5; const q = t * 1.15 + i * Math.PI, dv = b.dive; if (!on || i >= n) { to = [b.p[0] + b.v[0], H[1] + 14, b.p[2] + b.v[2]]; speed = 13; if (b.p[1] > H[1] + 9.5) return false; }
      else to = [H[0] + Math.sin(q) * 2.7, H[1] + 4.1 + Math.sin(t * 0.9 + i * 2) * 0.25, H[2] + Math.cos(q) * 2.7 - 0.8]; let tuck = 0;
      if (dv) { dv.t += dt; const f = w.g.foes.find((o) => o.id === dv.id), at = 0.36 + i * 0.14; if (f && dv.t < at) dv.at = [f.x, height(f.x, f.z) + 1.35, f.z]; if (dv.at[0] === 0 && dv.at[2] === 0) { b.dive = null; } else if (dv.t < at) { const u = clamp(dv.t / at) ** 1.7, was = b.p; b.p = [lerp(dv.from[0], dv.at[0], u), lerp(dv.from[1], dv.at[1], u) + Math.sin(u * Math.PI) * 0.5, lerp(dv.from[2], dv.at[2], u)]; b.v = [(b.p[0] - was[0]) / Math.max(dt, 1e-3), (b.p[1] - was[1]) / Math.max(dt, 1e-3), (b.p[2] - was[2]) / Math.max(dt, 1e-3)]; tuck = ss(0, 0.3, dv.t / at) * (1 - ss(0.85, 1, dv.t / at)); w.fx.glows.show({ x: b.p[0], y: b.p[1], z: b.p[2], vx: b.v[0], vy: b.v[1], vz: b.v[2], size: 0.09, len: 14, a: 0.6 * tuck, c: AIR, shape: 10 }); this.draw(L, b, tuck, dt, true); return true; } else { if (dv.t - dt < at) { w.fx.scraps(dv.at, [0, 0.6, 0], 7, 'petal', 3, 1, 2); const s = Math.hypot(b.v[0], b.v[2]) || 1; b.v = [(b.v[0] / s) * 9, 4.5, (b.v[2] / s) * 9]; b.flap = 0; } if (dv.t > at + 0.55) b.dive = null; to = [to[0], to[1] + 1, to[2]]; speed = 11; turn = 3; } }
      const d = sub(to, b.p), l = Math.hypot(...d) || 1, want: V = [(d[0] / l) * Math.min(speed, l * 3.2 + 3.1), (d[1] / l) * Math.min(speed, l * 3), (d[2] / l) * Math.min(speed, l * 3.2 + 3.1)], was = Math.atan2(b.v[0], b.v[2]); b.v = [damp(b.v[0], want[0], turn, dt), damp(b.v[1], want[1], turn, dt), damp(b.v[2], want[2], turn, dt)]; b.p = mad(b.p, b.v, dt); const now = Math.atan2(b.v[0], b.v[2]); let r = now - was; r -= Math.round(r / TAU) * TAU; b.bank = damp(b.bank, clamp(-r / Math.max(dt, 1e-3) / 3.2, -0.9, 0.9), 5, dt); this.draw(L, b, 0, dt, l > 4 || b.v[1] > 1); return true;
    });
  }
  /** wings beat when it climbs or hurries, and are held out flat when it circles */
  private draw(L: Show['st']['world']['loose'], b: Bird, tuck: number, dt: number, busy: boolean) {
    b.flap += dt * (busy ? 21 : 3.1); const S = 1.55, a = Math.atan2(b.v[0], b.v[2]), up = Math.atan2(b.v[1], Math.hypot(b.v[0], b.v[2])), pitch = -clamp(up, -1.35, 0.7), beat = (busy ? 0.75 * Math.sin(b.flap) + 0.12 : 0.13 + 0.05 * Math.sin(b.flap)) * (1 - tuck) + tuck * 1.02, [x, y, z] = b.p, c = Math.cos(a), s = Math.sin(a), cb = Math.cos(b.bank); L.put('hawk', x, y, z, a, pitch, b.bank, S);
    for (const [k, n] of [[1, 'hawk_l'], [-1, 'hawk_r']] as const) { const o = 0.045 * S * k; L.put(n, x + c * o * cb, y + 0.02 * S + Math.sin(b.bank) * o, z - s * o * cb, a, pitch, b.bank + beat * k, S); }
  }
  /** somebody is nailed down: one arrow through the hem, straight into the ground */
  nailed(f: Foe) { if (!f.held) return; const y = height(f.x, f.z), t = this.w.time; for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + f.id; this.w.fx.glows.show({ x: f.x + Math.sin(a) * 0.45, y: y + 0.1, z: f.z + Math.cos(a) * 0.45, size: 0.2 + 0.04 * Math.sin(t * 6 + i), a: 0.7, c: PLUME }); } this.put('arrow', [f.x + 0.12, y - 0.08, f.z + 0.16], [-0.25, -1, -0.35], 1.1); }
}
/** the open end of the quiver, on the back of a body standing in its bind pose */
export const QUIVER: V = [-0.15, 1.56, -0.238];
