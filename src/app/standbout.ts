/** The duel with the Huntmaster: his lawn at dawn, arrows from the stand and from the high seat, a spear that is never where he doesn't need it, hounds, a net, and what grows out of his bow arm. What he does is decided in sim/huntmaster.ts */
import { add, mix, mul, qmul, qnorm, qx, qy, qz, rot, sub, type Q, type V } from '../anim/v3';
import { holds } from '../content/poses/huntmaster';
import type { Hunter } from '../render/officer';
import type { Foe } from '../sim/bodies';
import type { Beat, Duel, DuelEv, Fighter } from '../sim/duel';
import { height } from '../sim/field';
import type { Huntmaster } from '../sim/huntmaster';
import { HIM, SEAT, US } from '../sim/lands/stand';
import { hyp, clamp, ss, TAU } from '../sim/math';
import { Bout, F, GOLD, PALE, S, type Cut } from './bout';
import type { Show } from './show';

const STEEL: [number, number, number] = [0.8, 0.9, 1.15], rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
/** arrows he shoots. Everything else he does by hand */
const BOW = new Set(['shaft', 'volley', 'clean', 'above', 'pair', 'twenty', 'second']);
/** where the spear waits for him: beside his place, and at the foot of the ladder; how deep it stands in the ground */
const HOME: V = [HIM[0] - F[0] * 0.1 - S[0] * 1.02, 0, HIM[1] - F[2] * 0.1 - S[2] * 1.02], FOOT: V = [SEAT.x + Math.sin(SEAT.a) * 2.35 + Math.cos(SEAT.a) * 0.7, 0, SEAT.z + Math.cos(SEAT.a) * 2.35 - Math.sin(SEAT.a) * 0.7], DEEP = 0.14, BUTT = 0.97;
type Sprig = { a: number; r: number; w: number; h: number; t: number; i: number; stay: number };

export class StandBout extends Bout {
  protected readonly land = 'stand' as const; /** he has been at it all night. The sun comes up behind him */ protected readonly hours = [5.85, 6.6, 7.9]; private readonly off: Hunter; private wort: Sprig[] = []; private bloom = 0; private gone = 0; private down = 0; private cast: { p: V; q: Q; v: V; w: V; t: number } | null = null; private steps = 0; private warm = 0; /** a leaf, point up */ protected override readonly stuck = [-0.6, Math.PI, 0.16] as const;
  /** a hunting song in place of the threshers' jig */ protected override readonly song = { tune: 'hunt', first: 'huntin', last: 'huntfall' } as const;
  constructor(w: Show, d: Duel) { super(w, d); this.off = w.st.hunter!; }
  private get he() { return this.d.him as Huntmaster; }
  protected clear() { const O = this.off; O.stick.begin(); O.stick.end(); O.wort.begin(); O.wort.end(); O.piece.visible = false; this.w.lift = 0; this.w.st.marks.forget('stand'); }
  /** the run that deer were driven down, and where he walks up and down */
  protected lay() { const M = this.w.st.marks, W = this.w.st.world; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.4 + ((i * 0.618) % 1) * 1.9; M.press(HIM[0] + Math.sin(a) * r, HIM[1] + Math.cos(a) * r, 0.42, 0.55, 0, 0, 0.3); } for (let i = 0; i < 16; i++) { const u = i / 15; M.press(HIM[0] + (FOOT[0] - HIM[0]) * u, HIM[1] + (FOOT[2] - HIM[1]) * u, 0.34, 0.5, 0, 0, 0.3); } W.show('hisseat', !this.d.before.seats); W.show('hisseatdown', this.d.before.seats); }

  // ------------------------------------------------------------------ before each picture
  protected before2(dt: number) {
    const d = this.d, b = d.boss.b as Foe, H = this.he, foot = H.phase === 1 && !H.up; this.w.lift = H.lift; b.bare = foot; this.w.arms = (a, m, t) => holds(a, m, t, +foot); if (H.phase === 2 && this.scene !== 'count' && !this.bloom) this.bloom = 1; void dt;
  }
  /** where his spear is when it isn't in his hands */
  private spear(dt: number) {
    const O = this.off.stick, q = this.him, H = this.he, b = this.d.boss.b, m = b.move, t = b.mt; O.begin(); if (!q || q.a.spear) { this.cast = null; O.end(); return; }
    if (H.phase === 2) { if (!this.cast) { const g = q.a.sk.at('gripR'), a = b.face - 1.5; this.cast = this.scene === 'count' && m === 'wortarm' && t < 1 && !this.hush ? { p: g, q: q.a.sk.rotOf('gripR'), v: [Math.sin(a) * 4.6, 2.2, Math.cos(a) * 4.6], w: [0.4, 2.6, -1.2], t: 0 } : { p: [b.x + Math.sin(a) * 2.6, height(b.x + Math.sin(a) * 2.6, b.z + Math.cos(a) * 2.6) + 0.07, b.z + Math.cos(a) * 2.6], q: qy(b.face - 0.6), v: [0, 0, 0], w: [0, 0, 0], t: 9 }; } this.fly(dt); O.end(); return; }
    // upright, and when a hand is on its way there it leans towards it
    const foot = H.phase === 1 && m !== 'tospear', P = foot ? FOOT : HOME, y = height(P[0], P[2]), lean = foot ? 0.09 : 0.06, up = qmul(qy(foot ? SEAT.a + 0.5 : 0.7), qx(-Math.PI / 2 + lean)); let p: V = [P[0], y + BUTT - DEEP, P[2]], r = up; const k = m === 'tospear' ? ss(1.0, 1.32, t) : m === 'tumble' ? ss(0.5, 0.72, t) : 0; if (k) { const g = q.a.sk.at('gripR'), h = q.a.sk.rotOf('gripR'); p = mix(p, g, k); r = qnorm([r[0] + (h[0] - r[0]) * k, r[1] + (h[1] - r[1]) * k, r[2] + (h[2] - r[2]) * k, r[3] + (h[3] - r[3]) * k] as Q); }
    O.put({ p, x: rot(r, [1, 0, 0]), y: rot(r, [0, 1, 0]), z: rot(r, [0, 0, 1]), s: 1 }); O.end();
  }
  /** thrown aside */
  private fly(dt: number) { const c = this.cast!; if (c.t < 5) { c.t += dt; c.v[1] -= 9.8 * dt; c.p = add(c.p, mul(c.v, dt)); c.q = qnorm(qmul(qmul(qmul(qx(c.w[0] * dt), qy(c.w[1] * dt)), qz(c.w[2] * dt)), c.q)); const y = height(c.p[0], c.p[2]) + 0.07; if (c.p[1] < y) { const hard = c.v[1] < -2; if (hard) { this.w.snd.play('stick', { v: 0.7, r: 0.7, x: c.p[0], z: c.p[2] }); this.w.fx.dust([c.p[0], y, c.p[2]], 5, 0.5, 1.4, [0, 0, 0], 0.3); this.w.fx.scraps([c.p[0], y, c.p[2]], [0, 0.6, 0], 9, 'grass', 2.2, 1, 1.6); } c.p[1] = y; c.v = [c.v[0] * 0.45, hard ? 0.9 : 0, c.v[2] * 0.45]; const z = rot(c.q, [0, 0, 1]), a = Math.atan2(z[0], z[2]), f = qy(a), k = hard ? 0.55 : 1 - Math.exp(-14 * dt); c.q = qnorm([c.q[0] + (f[0] - c.q[0]) * k, c.q[1] + (f[1] - c.q[1]) * k, c.q[2] + (f[2] - c.q[2]) * k, c.q[3] + (f[3] - c.q[3]) * k] as Q); c.w = [0, c.w[1] * 0.4, 0]; if (!hard && Math.abs(c.w[1]) < 0.05) c.t = 9; } } this.off.stick.put({ p: c.p, x: rot(c.q, [1, 0, 0]), y: rot(c.q, [0, 1, 0]), z: rot(c.q, [0, 0, 1]), s: 1 }); }

  // ------------------------------------------------------------------ what happens
  protected own(e: DuelEv, loud: boolean) {
    const { w, d } = this, fx = w.fx, snd = w.snd, B = d.boss;
    switch (e.t) {
      case 'mark': { const f = e.id ? d.by(e.id) : null; if (!f || !loud) break; const p = this.crown(f); snd.play('mark', { v: 1, vary: 0 }); fx.star(p, 1.5, 1.4, [1.3, 0.5, 0.28], 0.28); fx.ring(this.spot(f, 0.9), 1.6, 0.4, [1.2, 0.5, 0.3], 0.4); break; }
      case 'loose': { if (!loud || e.kind === 'net') break; const p = this.him?.a.sk.at('gripL') ?? this.spot(B, 1.6), heavy = B.b.move === 'clean' || B.b.move === 'twenty' || B.b.move === 'above'; snd.play('twang', { v: heavy ? 1 : 0.75, r: heavy ? 0.86 : 1.05, x: p[0], z: p[2], vary: 0.05 }); if (heavy) { this.punch = 0.06; fx.ring(p, 1.8, 0.5, PALE, 0.22); w.shake(0.25); } break; }
      case 'count': if (loud && e.n) for (let i = 0; i < 3; i++) snd.play('tally', { v: 0.5, r: 0.9 + e.n * 0.012, delay: i * 0.2, vary: 0 }); break;
      case 'lost': if (loud) { const h = this.head(); snd.play('muddle', { v: 0.7, r: 1 - e.n * 0.06, vary: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.26 + this.t; fx.glow([h[0] + Math.sin(a) * 0.4, h[1] + 0.25, h[2] + Math.cos(a) * 0.4], 0.12, 1.2, PALE, 0.6, 0.6); } } break;
      case 'seat': if (loud && e.how === 'down' && this.he.lift > 1) { const p = this.spot(B, this.he.lift + 0.6); snd.play('rustle', { v: 0.9, x: p[0], z: p[2] }); fx.scraps(p, [0, 0.4, 0], 26, 'grass', 3, 1, 2.6); fx.scraps(p, [0, 0.4, 0], 8, 'chip', 3, 1, 2.6); this.down = 1; } break;
      case 'horn': { const f = d.by(e.id); if (!f || !loud) break; const a = f.b.face, p = add(this.crown(f), [Math.sin(a) * 0.4, -0.3, Math.cos(a) * 0.4]); snd.play('hunthorn', { v: 0.8, vary: 0 }); for (const [r, k] of [[2.5, 0.4], [5, 0.65], [9, 0.95]] as const) fx.ring(p, r, 0.5, STEEL, k); w.live.scare(f.b.x, f.b.z, 40); break; }
      case 'hand': { const f = d.by(e.id); if (!f || !loud) break; if (e.what === 'come') { const p = this.spot(f, 0.4); snd.play('growl', { v: 0.8, x: p[0], z: p[2] }); snd.play('rustle', { v: 0.8, x: p[0], z: p[2] }); fx.scraps(p, [-0.6, 0.6, 0.4], 26, 'grass', 3.4, 1.2, 2.6); } break; }
      case 'tied': if (!e.on) { const f = d.by(e.id); if (f && loud) { snd.play('net', { v: 0.5, r: 1.2, x: f.b.x, z: f.b.z }); } } break;
      case 'scene': if (!e.on && e.k === 'count') this.bloom = 1; break;
      default: break;
    }
  }
  /** a little further to the right than usual, or he stands behind what you can do */
  protected choose(f: Fighter): Cut { const c = super.choose(f), left = (f.spot.x - US[0]) * S[0] + (f.spot.z - US[1]) * S[2] < -0.5, k = (left ? 0.1 : 0.85) * (1 - clamp((2.35 - this.w.st.cam.aspect) / 0.57) * 0.55); return { ...c, at: () => add(c.at(), mul(S, k)) }; }
  protected shown(move: string, L: Fighter[]): Cut {
    const B = this.d.boss; this.steps = 0; if (move === 'volley') return this.wide(); if (move === 'slip') return { ...this.set([2.8, 0.35, 1.42], () => add(this.spot(B, 1.72), mul(S, -0.3)), 33, [-0.12, 0.14, 0]), close: true };
    if (move === 'climb') { const p: V = [SEAT.x, height(SEAT.x, SEAT.z), SEAT.z]; return { from: () => add(p, add(add(mul(F, -7.2), mul(S, -1.6)), [0, 1.2, 0])), at: () => { const h = this.head(); return mix([p[0], p[1] + 1.9, p[2]], [h[0], h[1] - 0.4, h[2]], 0.6); }, fov: 36, ease: 2.8 }; }
    if (move === 'above') return this.from(L[0]!); if (move === 'clean' || move === 'twenty') { this.steps = 1; const t0 = this.t, s = this.he.phase === 2 ? -0.85 : 0.95; /* once his bow arm is in flower it hides his face from that side */ return { from: () => { const h = this.head(), u = this.t - t0; return add(add(h, mul(F, -2.5 + u * 0.16)), add(mul(S, s), [0, -0.12, 0])); }, at: () => { const h = this.head(); return add(h, [-S[0] * 0.02, -0.14, -S[2] * 0.02]); }, fov: 30, ease: 5, close: true }; }
    return super.shown(move, L);
  }
  /** the second horn, on its way to a mouth and back. It hangs on the hand, and while it is blown on the lips */
  private horns() {
    const { w, d } = this, L = w.st.world.loose; if (!L.hart) return; for (const f of d.us) { if (f.b.move !== 'hornblow') continue; const t = f.b.mt; if (t < 0.1 || t > 1.4) continue; const m = f.who === 'you' ? null : d.g.mates.find((q) => q.id === f.id), g = m ? w.band.joint(m, 'gripR') : w.hero.sk.at('gripR'), h = m ? w.band.joint(m, 'head') : w.hero.sk.at('head'); if (!g || !h) continue;
      const a = f.b.face, on = ss(0.24, 0.37, t) * (1 - ss(1.13, 1.26, t)), q = qmul(qy(a + Math.PI / 2), qz(-0.25 + on * 0.42)), z = 0.56, grip = rot(q, [0.0825 * z, 0.047 * z, 0.1 * z]), tip = rot(q, [0.219 * z, 0.209 * z, 0.1 * z]), lips: V = [h[0] + Math.sin(a) * 0.14, h[1] + 0.05, h[2] + Math.cos(a) * 0.14]; L.hold('shorn', mix(sub(g, grip), sub(lips, tip), on), q, z * Math.min(ss(0.1, 0.17, t), 1 - ss(1.32, 1.4, t)) + 1e-3); }
  }
  /** a picture of its own: past him at whoever is waving, or the horn from close by */
  protected asked(k: string, f: Fighter): Cut | null {
    if (k === 'horn') { const B = this.d.boss.b, a = Math.atan2(B.x - f.b.x, B.z - f.b.z), from = (s: number): V => add(this.spot(f, 0), [Math.sin(a + s * 0.95) * 2.9, 1.5, Math.cos(a + s * 0.95) * 2.9]), s = this.side(from, [this.spot(f, 1.5)], [f]); return { from: () => from(s), at: () => this.spot(f, 1.56), fov: 32, ease: 5, close: true }; }
    if (k !== 'mark') return null; const B = this.d.boss, from = (s: number): V => { const p = this.spot(B, this.he.lift); return add(add(p, mul(F, 2.1)), add(mul(S, s * 1.05), [0, 2.05, 0])); }, s = this.side(from, [this.spot(f)], [f, B]); return { from: () => from(s), at: () => add(this.spot(f, 1.15), mul(S, 0.3)), fov: clamp(260 / hyp(f.b.x - B.b.x, f.b.z - B.b.z), 16, 34), ease: 4 };
  }
  /** from beside whoever he means up into the tree */
  private from(f: Fighter): Cut { const from = (s: number): V => add(this.spot(f, 0), add(add(mul(F, -3.1), mul(S, 2.1 * s)), [0, 1.35, 0])), s = this.side(from, [this.head(), this.spot(f)], [f, this.d.boss]); return { from: () => from(s), at: () => mix(this.spot(f, 1.25), this.head(), 0.5), fov: 40, ease: 4 }; }
  protected warned(b: Beat, left: number) { const { d, w } = this, B = d.boss.b, x = B.x, z = B.z, m = B.move ?? ''; if (d.hands.some((h) => h.b.move === 'bite')) { w.snd.play('snarl', { v: 0.6, x, z, delay: Math.max(0, left - 0.3) }); return; } if (BOW.has(m)) w.snd.play('bowcreak', { v: b.sign ? 1 : 0.6, r: b.sign ? 0.86 : 1.1, x, z }); else if (m === 'thrust' || m === 'sweep') { w.snd.play('swung', { v: 0.7, r: m === 'thrust' ? 1.35 : 1.1, x, z, delay: Math.max(0, left - 0.4) }); w.snd.play('huntsman', { v: 0.26, r: 1.1, x, z, delay: Math.max(0, left - 0.25) }); } }
  protected impact(e: Extract<DuelEv, { t: 'impact' }>) {
    const { w, d } = this, fx = w.fx, snd = w.snd, k = e.move, at = { x: e.x, z: e.z }, f = d.boss.b.face, p = w.at(e.x, e.z, 1.1), dir: V = [Math.sin(f), 0, Math.cos(f)], heavy = k === 'clean' || k === 'above' || k === 'twenty'; if (k === 'twenty') this.slow = Math.max(this.slow, 0.18);
    if (BOW.has(k)) { snd.play('thwack', { ...at, v: heavy ? 1 : 0.7, r: heavy ? 0.8 : 1.05 }); if (heavy) { this.punch = 0.1; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.13 * w.set.flash); snd.play('boom', { v: 0.45, r: 1.1 }); fx.star(p, 2.6, 1.6, PALE, 0.18); fx.ring(p, 2.4, 0.8, PALE, 0.3); w.shake(0.7, dir, 0.4); } else { fx.star(p, 1.3, 1.2, PALE, 0.14); w.shake(0.28, dir, 0.3); } fx.dust(w.at(e.x, e.z, 0.1), heavy ? 9 : 4, 0.6, 2, [dir[0] * 0.6, 0.2, dir[2] * 0.6], 0.32); w.st.marks.blow(e.x, e.z, heavy ? 4 : 2, 0.4, 0); return; }
    if (k === 'net') { snd.play('net', { ...at, v: 0.9 }); fx.scraps(w.at(e.x, e.z, 0.2), [0, 0.6, 0], 10, 'grass', 2.2, 1, 1.6); w.shake(0.25); return; } if (k === 'bite') { snd.play('jaws', { ...at, v: 0.8 }); w.shake(0.24, [0, -1, 0], 0.1); return; }
    if (k === 'sweep') { const b = d.boss.b; w.mow(b.x, b.z, b.face, 80, -80, 3.4, 0); snd.play('wide', { ...at, v: 0.8, r: 0.8 }); fx.dust(w.at(e.x, e.z, 0.1), 10, 0.7, 4, [Math.cos(f), 0, -Math.sin(f)], 0.36); w.shake(0.4, [Math.cos(f), 0, -Math.sin(f)], 0.3); this.punch = 0.04; return; }
    snd.play('thwack', { ...at, v: 0.85, r: 0.9 }); fx.star(p, 1.7, 1.3, STEEL, 0.15); fx.sparks(p, [dir[0], 0.4, dir[2]], 14, 6); fx.dust(w.at(e.x, e.z, 0.1), 7, 0.6, 2.6, [dir[0], 0.2, dir[2]], 0.36); w.shake(e.last ? 0.5 : 0.32, dir, 0.4); this.punch = e.last ? 0.06 : 0.03;
  }
  protected said(k: string) { this.w.snd.play(k === 'fall2' ? 'talk' : 'huntsman', { v: k === 'fall2' ? 0.5 : 0.6, r: k.startsWith('fall') ? 0.92 : 1, vary: 0.03 }); if (this.scene === 'enter' && k === 'enter2' && this.d.mode === 'scene') this.go(this.wide()); }
  protected cue(k: string) {
    const { w, d } = this, fx = w.fx, snd = w.snd, B = d.boss, loud = !this.hush, o = { x: B.b.x, z: B.b.z };
    if (k === 'look') { const f = d.actor; if (f?.us && loud) { const p = this.crown(f); snd.play('ready', { v: 0.8 }); fx.ring(p, 2.4, 0.5, PALE, 0.32); fx.star(p, 1.3, 1.3, PALE, 0.2); } return; } if (!loud) { if (k === 'wort') this.grow(true); if (k === 'gone') this.gone = 1e-3; return; }
    if (k === 'whistle') { const h = this.head(); snd.play('whistle', { ...o, v: 1, r: 0.9, vary: 0 }); for (const [r, t] of [[1.6, 0.3], [4, 0.55]] as const) fx.ring([h[0] - F[0] * 0.3, h[1] - 0.05, h[2] - F[2] * 0.3], r, 0.16, PALE, t); }
    else if (k === 'volley') { const p = this.him?.a.sk.at('gripL') ?? this.spot(B, 2); snd.play('twang', { ...o, v: 0.7, r: 1.2, delay: 0.03 }); snd.play('twang', { ...o, v: 0.7, r: 1.34, delay: 0.07 }); fx.star(p, 1.4, 1.2, PALE, 0.16); }
    else if (k === 'ladder') for (let i = 0; i < 5; i++) snd.play('stick', { ...o, v: 0.4, r: 0.8 + i * 0.05, delay: 0.08 + i * 0.16, vary: 0.04 });
    else if (k === 'spear') { const p = this.him?.a.sk.at('gripR') ?? this.spot(B, 1), g = w.at(p[0], p[2], 0.05); snd.play('draw', { ...o, v: 0.7, r: 0.7 }); fx.dust(g, 5, 0.4, 1.2, [0, 0.4, 0], 0.3); fx.scraps(g, [0, 1, 0], 14, 'stone', 2.4, 0.6, 1.8); fx.scraps(g, [0, 1, 0], 8, 'grass', 2.4, 0.6, 1.8); }
    else if (k === 'butt') { const p = this.him?.a.sk.at('gripR') ?? this.spot(B, 1), g = w.at(p[0], p[2], 0.06); snd.play('thud', { ...o, v: 1, r: 0.8 }); snd.play('stomp', { ...o, v: 0.6 }); fx.dust(g, 12, 0.7, 3.2, [0, 0, 0], 0.4); w.roll(g[0], g[2], 5.4, 0.5, 0.6, PALE); w.shake(0.42, [0, -1, 0], 0.16); w.live.scare(g[0], g[2], 30); }
    else if (k === 'drop') snd.play('fling', { ...o, v: 0.7, r: 0.8 });
    else if (k === 'wort') { this.grow(false); const p = this.arm(0.5); this.punch = 0.12; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.14 * w.set.flash); snd.play('shatter', { v: 0.7, r: 0.9, vary: 0 }); snd.play('bloom', { v: 1, delay: 0.08, vary: 0 }); fx.star(p, 1.5, 1.1, GOLD, 0.3); fx.ring(p, 1.7, 0.45, GOLD, 0.45); fx.scraps(p, [0, 0.5, 0], 50, 'petal', 4.4, 1, 3.4); fx.scraps(p, [0, 0.5, 0], 14, 'grass', 3, 1, 2.4); fx.sparks(p, [0, 0.5, 0], 30, 7, GOLD); w.roll(p[0], p[2], 7, 0.8, 0.8, [1.2, 0.8, 0.3]); w.shake(0.6); w.live.scare(p[0], p[2], 40); }
    else if (k === 'sat') { const g = this.spot(B, 0.1); snd.play('fall', { ...o, v: 0.6, r: 0.9 }); fx.dust(g, 8, 0.7, 2, [0, 0, 0], 0.32); fx.scraps(g, [0, 0.6, 0], 12, 'petal', 2, 1, 1.8); }
    else if (k === 'gone') { this.gone = 1e-3; for (const s of this.wort) s.stay = s.t + Math.random() * 1.4; snd.play('burst', { v: 0.5, r: 0.8 }); snd.play('bloom', { v: 0.8, r: 0.75, vary: 0 }); }
  }
  /** flowers out of his arm, and then out of the ground around him */
  private grow(at: boolean) { if (this.bloom) return; this.bloom = 1e-3; if (at) this.bloom = 1; for (let i = 0; i < 74; i++) { const a = i * 2.39996, r = 0.5 + Math.sqrt(i / 74) * 3.1; this.wort.push({ a, r: r + rnd(-0.2, 0.2), w: rnd(1.2, 2), h: rnd(1.1, 1.9), t: at ? 9 : -0.25 - r * 0.24 - Math.random() * 0.2, i, stay: 1e9 }); } }
  /** a place on his bow arm: 0 = elbow, 1 = hand */
  private arm(u: number): V { const q = this.him; if (!q) return this.spot(this.d.boss, 1.6); return mix(q.a.sk.at('foreL'), q.a.sk.at('handL'), u); }

  // ------------------------------------------------------------------ what hangs on people
  protected extra(dt: number) {
    const { w, d } = this, O = this.off, q = this.him, L = w.st.world.loose, H = this.he; O.spear.visible = !!q?.a.spear; this.spear(dt); this.horns(); this.flowers(dt); /* a net over whoever he has caught */ for (const f of d.us) if (f.has('tied') && L.hart) { const m = f.who === 'you' ? null : d.g.mates.find((o) => o.id === f.id), p = m ? w.band.joint(m, 'head') : w.hero.sk.at('head'), s = Math.sin(this.t * 11) * Math.max(0, Math.sin(this.t * 1.7)); if (p) L.put('netover', p[0], p[1] + 0.17, p[2], f.b.face + 0.1 * s, 0.03 * s, 0.04 * s, 1); }
    if (this.down && H.lift <= 0) { this.down = 0; const p = this.spot(d.boss, 0.08); if (!this.hush) { w.snd.play('fall', { v: 0.9, r: 0.8, x: p[0], z: p[2] }); w.fx.dust(p, 14, 0.8, 3, [0, 0, 0], 0.4); w.fx.scraps(p, [0, 0.6, 0], 18, 'grass', 3, 1, 2); w.roll(p[0], p[2], 4, 0.4, 0.6, PALE); w.shake(0.45, [0, -1, 0], 0.15); } }
    // the picture goes from his face to whoever he means before the ring gets small
    if (this.steps === 1) { const b = d.boss.b, m = d.him.moves[b.move ?? '']; if (!m || b.mt > m.hits[0]! - 0.98) { this.steps = 0; const L2 = this.meant(); if (m && L2.length) this.go(this.over2(L2[0]!), true); } } if (this.gone > 0) { this.leave(dt, O.piece, this.gone, 'foreL', GOLD); this.gone += dt; }
    if (this.warm < 3) { this.warm++; O.piece.visible = true; if (this.warm === 1) O.piece.position.set(US[0], height(US[0], US[1]) - 3, US[1]); if (this.warm === 3) O.piece.visible = false; }
  }
  /** past whoever stands at the other end of the arrow */
  private over2(f: Fighter): Cut { const from = (s: number): V => add(add(this.spot(f, 0), mul(F, -2.9)), add(mul(S, 1.5 * s), [0, 1.6, 0])), s = this.side(from, [this.spot(this.d.boss, 1.5), this.spot(f)], [f, this.d.boss]); return { from: () => from(s), at: () => mix(this.spot(f, 1.25), this.spot(this.d.boss, 1.7), 0.55), fov: 34, ease: 5 }; }
  private flowers(dt: number) {
    const G = this.off.wort, w = this.w, B = this.d.boss.b, L = w.st.world.loose, q = this.him; G.begin(); if (this.t < 0.2) for (const i of [0, 1]) G.put(i, 0, -90, 0, 0, 1, 1); if (this.bloom && this.bloom < 1) this.bloom = Math.min(1, this.bloom + dt * 2.2);
    if (this.bloom && !this.wort.length && this.gone <= 0) { const b = this.bloom; this.bloom = 0; this.grow(true); this.bloom = b; } if (this.wort.length) { const rise = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 13)); for (const s of this.wort) { s.t += dt; if (s.t <= 0 || s.t > s.stay + 0.5) continue; const x = HIM[0] + Math.sin(s.a) * s.r, z = HIM[1] + Math.cos(s.a) * s.r, near = hyp(x - B.x, z - B.z) < 0.5 ? 0.6 : 1; G.put(s.i, x, height(x, z), z, s.a * 7, s.w, s.h * near * rise(s.t) * (s.t > s.stay ? 1 - (s.t - s.stay) / 0.5 : 1)); } } G.end();
    if (!this.bloom || !q || this.gone > 0.5) return; const sk = q.a.sk, k = this.bloom * (1 - ss(0, 0.5, this.gone)), r = sk.rotOf('foreL'), up = sk.rotOf('armL'), P = this.off.piece; /* tufts all along the arm, small ones at the hand */ if (L.hart) for (let i = 0; i < 9; i++) { const on = i < 6, u = on ? 0.02 + i * 0.15 : 0.45 + (i - 6) * 0.22, a = i * 2.4, p = on ? this.arm(u) : mix(sk.at('armL'), sk.at('foreL'), u), o = rot(on ? r : up, [Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05]); L.hold('wortclump', add(p, o), qmul(on ? r : up, qmul(qz(-Math.sin(a) * 1.3), qx(Math.cos(a) * 1.3))), k * (on ? 0.34 - 0.03 * i : 0.3)); }
    if (this.gone <= 0) { P.visible = true; const p = this.arm(0.36), z = rot(r, [0.0, 0.05, 0.075]); P.position.set(p[0] + z[0], p[1] + z[1], p[2] + z[2]); const o = qmul(r, qmul(qz(-Math.PI * 0.32), qy(Math.PI / 2))); P.quaternion.set(o[0], o[1], o[2], o[3]); }
    const c = this.arm(0.4); w.fx.glows.show({ x: c[0], y: c[1], z: c[2], size: 1.3, a: (0.34 + 0.08 * Math.sin(this.t * 3)) * k, c: GOLD }); if (Math.random() < dt * 12) w.fx.glow([c[0] + rnd(-0.2, 0.2), c[1] + rnd(-0.1, 0.2), c[2] + rnd(-0.2, 0.2)], 0.07, 0.9, GOLD, 1.4, 0.5); if (Math.random() < dt * 5) { const a = Math.random() * TAU, d = Math.random() * 3.2, x = HIM[0] + Math.sin(a) * d, z = HIM[1] + Math.cos(a) * d; w.fx.glow([x, height(x, z) + 0.3, z], 0.07, 0.9, GOLD, 2, 0.5); }
  }

  // ------------------------------------------------------------------ scenes
  protected stage(k: string): [number, () => Cut][] {
    const B = this.d.boss, h = () => this.head(), you = this.d.us[0]!, low = height(HIM[0], HIM[1]); void low; void clamp;
    return k === 'enter' ? [[0, () => { const a = B.b.face - 0.42, p = this.spot(B, 0), t0 = this.t; return { from: () => add(p, mul([Math.sin(a), 0.2, Math.cos(a)], 3.1 - (this.t - t0) * 0.14)), at: () => add(p, [Math.sin(a + 0.6) * 0.16, 0.92, Math.cos(a + 0.6) * 0.16]), fov: 34, ease: 5 }; }], [2.6, () => this.set([2.6, 1.3, 1.35], () => add(h(), [0, -0.35, 0]), 33, [0.02, -0.1, 0.03])]]
      : k === 'foot' ? [[0, () => this.set([3.3, 0.9, 1.5], () => add(h(), [0, -0.5, 0]), 35, [-0.1, 0, -0.04])], [1.12, () => this.set([2.5, -2.3, 0.75], () => add(this.spot(B, 1.35), [0, 0, 0]), 38, [0.05, 0.15, 0])], [2.05, () => this.set([3.5, 0.7, 0.55], () => add(this.spot(B, 1.3), [0, 0, 0]), 38, [-0.12, 0, 0.02])]]
      : k === 'count' ? [[0, () => this.set([3.7, 1.2, 1.4], () => this.spot(B, 1.45), 36, [-0.15, 0, 0])], [1.25, () => { const a0 = this.arm(0.45); return { from: () => add(add(a0, mul(F, -1.55)), add(mul(S, 0.75), [0, 0.12, 0])), at: () => mix(this.arm(0.45), h(), 0.22), fov: 35, ease: 6 }; }], [2.62, () => this.set([2.3, 0.55, 1.72], () => add(h(), [0, -0.1, 0]), 28, [-0.05, 0.03, 0.01])]]
      : [[0, () => this.set([3.4, 1.4, 1.4], () => add(h(), [0, -0.45, 0]), 33, [-0.15, 0, 0])], [3.9, () => { const p = this.spot(you, 0), q = add(add(p, mul(F, 2.0)), mul(S, 0.85)); return { from: () => add(q, [0, 1.62, 0]), at: () => { const e = this.w.hero.sk.at('head'); return [e[0], e[1] - 0.06, e[2]]; }, fov: 27, ease: 5 }; }], [5.1, () => this.set([3.3, 1.9, 0.8], () => add(this.spot(B, 0.72), [0, 0, 0]), 34, [0.08, 0.05, 0.08])], [8.95, () => { const p = this.fell?.p ?? this.spot(B, 0.1), q = add(add(p, mul(F, -1.25)), mul(S, 0.7)); return { from: () => add(q, [0, 0.62 - Math.min(0.12, (this.sceneT - 8.95) * 0.05), 0]), at: () => add(this.fell?.p ?? p, [0, 0.02, 0]), fov: 27, ease: 4 }; }]];
  }
}
