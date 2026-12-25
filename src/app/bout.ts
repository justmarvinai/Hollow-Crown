/** Directs a duel: steps its rules, runs the camera and the light, and draws what belongs to the Reeve and his field. Which blow does what is decided in sim/duel.ts and sim/reeve.ts; the screen on top of the picture is ui/duel.ts */
import { add, between, cross, len, mix, mul, nlerp, norm, qmul, qnorm, qx, qy, qz, rot, sub, type Q, type V } from '../anim/v3';
import { DUEL, REEVE, SKILL_DUEL, type ReeveMove } from '../content/duel';
import type { Col } from '../render/fx';
import type { Lie, Officer } from '../render/officer';
import type { Sprouts } from '../render/flora';
import type { Duel, DuelEv, Fighter } from '../sim/duel';
import { height } from '../sim/field';
import { STEP } from '../sim/fight';
import { CLEAR, HIM, US } from '../sim/lands/acre';
import { clamp, damp, lerp, ss, TAU } from '../sim/math';
import type { Folk, Shot, Show } from './show';

const RED: Col = [1, 0.07, 0.025], CRACK: Col = [0.09, 0.065, 0.04], PALE: Col = [1, 0.95, 0.84], GOLD: Col = [1.5, 0.88, 0.22], ROPE: Col = [0.66, 0.5, 0.3];
/** the hour on the clock in each of his phases. The last one is played in the evening */
const HOUR = [17.1, 18.35, 19.75];
/** the way from you to him, and the side the camera is on */
const L0 = Math.hypot(HIM[0] - US[0], HIM[1] - US[1]), F: V = [(HIM[0] - US[0]) / L0, 0, (HIM[1] - US[1]) / L0], S: V = [-F[2], 0, F[0]];
type Bale = { id: number; st: 'up' | 'fly' | 'maul' | 'fall' | 'hand'; t: number; p: V; q: Q; p0: V; q0: Q; v: V; w: V; slot: number; who: number; s: number };
type Sprig = { x: number; z: number; ry: number; w: number; h: number; t: number; /** seconds until it goes again, or never */ stay: number; i: number };
type Cut = { from: () => V; at: () => V; fov: number; ease: number };

export class Bout {
  /** everything the screen has to know about */ tell: (e: DuelEv) => void = () => {}; slow = 0; private rate = 1; private acc = 0; private t = 0; private shot: Cut; private cam: Shot; private cut = true; private punch = 0; private bales: Bale[] = []; private wort: Sprig[] = []; private feet = new Map<number, number>(); private hour = HOUR[0]!; private scene = ''; private sceneT = 0; private mown: number | null = null; private hush = false; private rope: { t: number; id: number } | null = null; private marks: number[] = []; private aimed: number[] = []; private sway = 0; private mowT = 0; private gone = 0; private flowers = 0; private readonly off: Officer;
  constructor(readonly w: Show, readonly d: Duel) {
    this.off = w.st.officer!; w.begin(d.g); w.st.marks.forget('acre'); w.st.marks.visit('acre'); w.extra = (dt, k) => this.extra(dt, k); this.clearing(); d.g.clock = this.hour; this.shot = d.waits ? this.before() : this.wide(); this.cam = { from: this.shot.from(), at: this.shot.at(), fov: this.shot.fov, live: true }; w.pin = [(US[0] + HIM[0]) / 2, height(0, 0) + 0.6, (US[1] + HIM[1]) / 2];
  }
  end() { const w = this.w; this.tune(); w.snd.score(null, 1, 0.4); w.extra = null; w.pin = null; w.stageCam = null; this.off.sheaves.begin(); this.off.sheaves.end(); this.off.wort.begin(); this.off.wort.end(); this.off.piece.visible = false; }
  // ------------------------------------------------------------------ what he has cut before you came
  private clearing() { const M = this.w.st.marks; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; M.slash(0, 0, 0, CLEAR + Math.sin(i * 2.3) * 0.32 + Math.sin(i * 0.9) * 0.25, a - 0.4, a + 0.4, 1); } for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.5 + ((i * 0.618) % 1) * 5.6; M.press(Math.sin(a) * r, Math.cos(a) * r, 0.5, 0.5, 0, 0, 0.3); } }

  // ------------------------------------------------------------------ one picture
  tick(dt: number) {
    const { d, w } = this; this.rate = this.slow > 0 ? 0.3 : 1; this.slow = Math.max(0, this.slow - dt); const e = dt * this.rate; this.acc += e; let n = 0; while (this.acc >= STEP && n++ < 14) { d.step(); this.acc -= STEP; } if (n >= 14) this.acc = 0;
    for (const q of d.ev.splice(0)) { this.on(q); this.tell(q); } const want = HOUR[Math.min(2, d.him.phase)]!; this.hour = damp(this.hour, want, 0.55, e); d.g.clock = this.hour; this.t += e; this.sceneT += e; if (this.scene && this.shots.length && this.sceneT >= this.shots[0]![0]) this.next(); this.ahead(); this.score(); this.film(e); w.stageCam = this.cam; const h = this.head(); w.frame(e, clamp(this.acc / STEP), [h[0], h[1] - 1.1, h[2]], true);
  }
  /** straight to the end of whatever is being shown */
  skip() { const { d } = this; if (d.mode !== 'scene' || this.d.won) return false; this.tune(); this.hush = true; for (let i = 0; i < 1800 && d.mode === 'scene'; i++) { d.step(); for (const q of d.ev.splice(0)) { this.on(q); if (q.t !== 'line') this.tell(q); } } d.g.ev.length = 0; this.hush = false; this.cut = true; this.shot = this.wide(); return true; }

  // ------------------------------------------------------------------ where everybody is
  private get him(): Folk | undefined { return this.w.folk.get(this.d.boss.id); }
  /** his head, whatever he is doing */
  head(): V { const q = this.him; if (q) return q.a.sk.at('head'); const b = this.d.boss.b; return [b.x, height(b.x, b.z) + 2.3, b.z]; }
  /** somebody's place in the picture, this high above the ground */
  spot(f: Fighter, y = 1.1): V { return [f.b.x, height(f.b.x, f.b.z) + y, f.b.z]; }
  /** over somebody's head */
  crown(f: Fighter): V { if (f === this.d.boss) { const h = this.head(); return [h[0], h[1] + 0.5, h[2]]; } if (f.who === 'you') { const h = this.w.hero.sk.at('head'); return [h[0], h[1] + 0.32, h[2]]; } const m = this.d.g.mates.find((q) => q.id === f.id); if (m) { const h = this.w.band.head(m); return [h[0], h[1] + 0.32, h[2]]; } return this.spot(f, 2); }
  private mid(L: Fighter[], y = 1.1): V { if (!L.length) return [US[0], height(US[0], US[1]) + y, US[1]]; return mul(L.map((f) => this.spot(f, y)).reduce(add), 1 / L.length); }

  // ------------------------------------------------------------------ camera
  private go(s: Cut, hard = false) { this.shot = s; if (hard) this.cut = true; }
  /** the side of the camera from which nobody stands in the way */
  private side(from: (s: number) => V, to: V[], mine: Fighter[]): number { const bad = (s: number) => { const a = from(s); let n = s < 0 ? 0.6 : 0; for (const b of to) for (const f of this.d.everybody) { if (mine.includes(f) || (f.out && !f.us)) continue; const u = sub(b, a), l = Math.hypot(u[0], u[2]) || 1, x = f.b.x - a[0], z = f.b.z - a[2], k = (x * u[0] + z * u[2]) / l; if (k < -0.6 || k > l) continue; const off = Math.abs(x * u[2] - z * u[0]) / l; if (off < 0.75) n += (0.75 - off) * 3 * (k < 1.6 ? 3 : 1); } return n; }; return [1, 1.6, 0.5, 2.2, -1, -1.6].reduce((a, b) => (bad(b) < bad(a) - 0.05 ? b : a)); }
  /** everybody, from behind your own */
  /** while you decide who comes along: all of you on one side, him at his work on the other. The page over it covers the lower half, so the picture is lifted (duels.ts) */
  private before(): Cut { const P = () => this.mid(this.d.us, 0), B = () => this.spot(this.d.boss, 0), n = clamp((2.35 - this.w.st.cam.aspect) / 0.57); return { from: () => add(add(mix(P(), B(), 0.3 - n * 0.05), mul(F, -4.6)), add(mul(S, 9.4 + n * 1.6), [0, 2.7 + n * 0.3, 0])), at: () => add(mix(P(), B(), 0.46 - n * 0.1), [0, 1.0, 0]), fov: 33 + n * 2, ease: 2.6 }; }
  private wide(): Cut { const P = () => this.mid(this.d.us, 0); return { from: () => add(add(P(), mul(F, -5.6)), add(mul(S, 4.6), [0, 2.9, 0])), at: () => { const b = this.spot(this.d.boss, 1.45), p = P(); return mix([p[0], p[1] + 1.1, p[2]], b, 0.56); }, fov: 33, ease: 2.6 }; }
  /** past your own at him, a little closer to whoever has to decide */
  private choose(f: Fighter): Cut { const U = this.d.us, P = U.reduce((s, q): V => add(s, [q.spot.x, 0, q.spot.z]), [0, 0, 0] as V).map((v) => v / U.length) as V, y = height(P[0], P[2]), wide = Math.max(...U.map((q) => (q.spot.x - P[0]) * S[0] + (q.spot.z - P[2]) * S[2])), own: V = [f.spot.x - P[0], 0, f.spot.z - P[2]], /* on a narrower screen a step back and a little to the left, or whoever stands outside is cut off */ n = clamp((2.35 - this.w.st.cam.aspect) / 0.57), from = add(add([P[0], y, P[2]], mul(own, 0.3)), add(mul(F, -3.7 - n * 0.7), add(mul(S, wide + 2.1), [0, 1.95, 0]))); return { from: () => from, at: () => mix(add([P[0], y + 1.1, P[2]], mul(own, 0.25 + n * 0.1)), this.spot(this.d.boss, 1.55), 0.52 - n * 0.09), fov: 34 + n * 2, ease: 3.4 }; }
  /** somebody and whoever they go for, from beside them */
  private clash(f: Fighter, t: Fighter): Cut { const from = (s: number): V => { const a = this.spot(f, 0), b = this.spot(t, 0), l = Math.hypot(a[0] - b[0], a[2] - b[2]); return add(add(mix(a, b, 0.45), mul(F, -1.7 - l * 0.12)), add(mul(S, s * (3.4 + l * 0.42)), [0, 1.65, 0])); }, s = this.side(from, [this.spot(t, 1.5)], [f, t]) > 0 ? 1 : -1; return { from: () => from(s), at: () => add(mix(this.spot(f, 1.05), this.spot(t, 1.45), 0.52), [0, 0, 0]), fov: 37, ease: 4.6 }; }
  /** him and whoever he has in mind, from beside them, so that nobody hides his arms */
  private coming(L: Fighter[]): Cut { const T = () => this.mid(L, 0), l = () => { const a = T(), b = this.d.boss.b; return Math.hypot(a[0] - b.x, a[2] - b.z); }, from = (s: number): V => add(add(mix(T(), this.spot(this.d.boss, 0), 0.4), mul(F, -1.5 - L.length * 0.25)), add(mul(S, 3.3 + s * 0.4 + l() * 0.52 + L.length * 0.3), [0, 1.75, 0])), s = this.side(from, [this.head(), this.spot(this.d.boss, 1)], [this.d.boss]); return { from: () => from(s), at: () => add(mix(T(), this.spot(this.d.boss, 0), 0.53), [0, 1.5, 0]), fov: 38, ease: 3.2 }; }
  /** your own from the front: shouting, guarding, helping somebody up */
  private faces(L: Fighter[]): Cut { const T = () => this.mid(L, 0), from = (s: number): V => add(add(T(), mul(F, 3.1 + L.length * 0.5)), add(mul(S, s * 2.5), [0, 1.45, 0])), s = this.side(from, [this.spot(L[0]!)], [...L, this.d.boss]); return { from: () => from(s), at: () => add(T(), [0, 1.08, 0]), fov: 36, ease: 3.6 }; }
  /** a fixed picture for a scene, measured from him: along the way to you, to the side, up */
  private set(a: V, at: (() => V) | V, fov: number, drift: V = [0, 0, 0], base?: V): Cut { const b = base ?? this.spot(this.d.boss, 0), t0 = this.t, k = (v: V): V => add(add(b, mul(F, -v[0])), add(mul(S, v[1]), [0, v[2], 0])); return { from: () => { const u = (this.t - t0) * 1; return k([a[0] + drift[0] * u, a[1] + drift[1] * u, a[2] + drift[2] * u]); }, at: () => (typeof at === 'function' ? at() : k(at)), fov, ease: 5 }; }
  private film(dt: number) {
    const s = this.shot, c = this.cam, from = s.from(), at = s.at(), k = this.cut ? 1 : 1 - Math.exp(-s.ease * dt); this.cut = false; this.sway += dt; this.punch = damp(this.punch, 0, 7, dt); for (let i = 0; i < 3; i++) { c.from[i] = lerp(c.from[i]!, from[i]!, k); c.at[i] = lerp(c.at[i]!, at[i]!, k); } this.base = lerp(this.base || s.fov, s.fov, k); const wide = clamp((1.78 - this.w.st.cam.aspect) / 0.45); c.fov = this.base * (1 - this.punch) * (1 + wide * 0.16); const y = height(c.from[0], c.from[2]) + 0.45; if (c.from[1] < y) c.from[1] = y; const t = this.sway; c.from = [c.from[0], c.from[1], c.from[2]]; this.cam = { ...c, from: add(c.from, [Math.sin(t * 0.7) * 0.0006, Math.sin(t * 0.93) * 0.0005, 0]) };
  }
  private base = 0;

  // ------------------------------------------------------------------ what happens
  private on(e: DuelEv) {
    const { w, d } = this, fx = w.fx, snd = w.snd, B = d.boss, loud = !this.hush;
    switch (e.t) {
      case 'turn': { const f = d.by(e.id); if (!f) break; this.aimed = []; if (f.us) { this.go(this.choose(f)); if (loud) snd.play('yours', { v: 0.22, vary: 0 }); } else if (f.who === 'hand') this.go(this.clash(f, B)); break; }
      case 'cmd': { const f = d.by(e.id), c = e.cmd; if (!f) break; if (loud && (c.k === 'guard' || c.k === 'row')) snd.play('ready', { v: 0.6 }); const at = c.k === 'skill' ? SKILL_DUEL[c.id].at : null, t = 'at' in c && c.at ? d.by(c.at) : null; if (c.k === 'strike' || at === 'foe' || at === 'all') this.go(this.clash(f, t && !t.us ? t : B)); else if (c.k === 'cut') this.go(this.wide()); else if (c.k === 'flask' || c.k === 'help' || at === 'friend') this.go(this.faces(t && t !== f ? [f, t] : [f])); else if (at === 'us') this.go(this.faces(d.standing)); else this.go(this.faces([f])); break; }
      case 'act': { const L = e.on.map((i) => d.by(i)!).filter(Boolean); this.aimed = e.on; if (e.move === 'bind' || e.move === 'call') this.go(this.set([4.2, 5.2, 1.9], () => add(this.spot(B, 1.25), mul(F, -1.1)), 38, [0, -0.2, 0])); else this.go(this.coming(L)); break; }
      case 'impact': if (loud) this.impact(e.move as ReeveMove, e.n, e.x, e.z, e.last); break;
      case 'press': if (!loud) break; if (e.beat.ours) { snd.play('good', { v: e.q === 'perfect' ? 0.75 : 0.4, r: e.q === 'perfect' ? 1.26 : 1, vary: 0 }); if (e.q === 'perfect') { this.punch = 0.07; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.05 * w.set.flash); } } else if (e.q === 'parry') { this.slow = Math.max(this.slow, 0.12); this.punch = 0.09; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.12 * w.set.flash); } break;
      case 'early': if (loud) snd.play('early', { v: 0.6 }); break;
      case 'resolve': if (loud && e.n > 0) snd.play('resolve', { v: 0.16, r: 1 + d.resolve * 0.045, vary: 0 }); break;
      case 'broken': { this.slow = Math.max(this.slow, 0.32); this.punch = 0.12; if (!loud) break; const p = this.spot(B, 1.2); snd.play('shatter', { v: 1, vary: 0 }); fx.ring(p, 5, 1, [0.8, 0.9, 1.25], 0.45); fx.star(p, 3.2, 1.5, PALE, 0.22); w.roll(p[0], p[2], 6, 0.5, 0.9, PALE); w.shake(0.7, [0, -1, 0], 0.25); this.scatter(p, 26, 5); this.go(this.clash(d.actor?.us ? d.actor : d.standing[0] ?? B, B)); break; }
      case 'risen': if (loud) { const p = this.spot(B, 0.1); snd.play('heave', { v: 0.9, r: 0.8, x: p[0], z: p[2] }); fx.dust(p, 10, 0.8, 3, [0, 0, 0], 0.4); w.shake(0.3); } break;
      case 'scene': this.scene = e.on ? e.k : ''; this.sceneT = 0; if (e.on) { this.stage(e.k); if (loud && e.k === 'mow') snd.play('mown', { v: 1, delay: 0.88, vary: 0 }); if (loud && e.k === 'enter') this.tune = snd.piece('duelin', 0.95); if (e.k === 'fall') { this.tune(); this.tune = snd.piece('duelfall', 1, 0.8); } } else { this.go(this.wide(), e.k !== 'mow'); this.mown ??= null; } break;
      case 'line': if (loud && this.scene) this.said(e.k); break;
      case 'cue': this.cue(e.k); break;
      case 'sheaf': this.sheaf(e); break;
      case 'load': this.load(e.n, e.by); break;
      case 'hand': { const f = d.by(e.id); if (e.what === 'carry') this.bales.push(this.bale({ st: 'hand', who: e.id, s: 0.72 })); else if (e.what === 'gone') this.lose((b) => b.st === 'hand' && b.who === e.id, 2); else if (loud && f) { const p = this.spot(f, 0.6); fx.scraps(p, [0, 0.6, 0], 20, 'barley', 3, 1, 2.4); snd.play('stir', { v: 0.7, x: p[0], z: p[2] }); } break; }
      case 'hollow': { const f = d.by(e.id); this.bales.push(this.bale({ st: 'hand', who: e.id, s: 0.72 })); if (f) this.go(this.clash(f, B)); if (loud) snd.play('knell', { v: 0.4, r: 0.8, vary: 0 }); break; }
      case 'flower': { const f = d.by(e.id), was = this.feet.get(e.id) ?? 0; this.feet.set(e.id, e.n); if (f && loud && e.n > was) { const p = this.spot(f, 0.15); snd.play('note', { v: 0.4, r: 0.7 + e.n * 0.14, x: p[0], z: p[2], vary: 0 }); for (let i = 0; i < 10; i++) fx.glow([p[0] + (Math.random() - 0.5) * 0.8, p[1] + Math.random() * 0.5, p[2] + (Math.random() - 0.5) * 0.8], 0.11, 1.1, GOLD, 0.7, 0.8); } break; }
      case 'saved': { const f = d.by(e.id); if (!loud || !f) break; if (e.why === 'gate') { const p = add(this.spot(f, 1.2), mul(F, 1.6)); snd.play('clang', { v: 0.9, x: p[0], z: p[2] }); fx.sparks(p, [-F[0], 0.5, -F[2]], 40, 9); fx.ring(p, 3.4, 0.9, [0.7, 0.85, 1.25], 0.35); w.shake(0.5, F, 0.3); this.later = 0.35; } else if (e.why === 'straw') snd.play('burst', { v: 0.8 }); break; }
      case 'effect': if (e.id === -1 && !e.on) this.over(e.e); break;
      case 'tied': { const f = d.by(e.id); if (!f || !loud) break; const p = this.spot(f, 1); if (e.on) { snd.play('bind', { v: 0.9, x: p[0], z: p[2] }); fx.dust(p, 4, 0.4, 1.4, [0, 0, 0], 0.3); } else { snd.play('unpane', { v: 0.4, r: 0.8, x: p[0], z: p[2] }); fx.scraps(p, [0, 0.4, 0], 10, 'straw', 2.4, 1, 1.4); } break; }
      case 'up': { const f = d.by(e.id), o = d.by(e.by); if (f && o) this.go(this.faces([o, f])); break; }
      case 'down': this.slow = Math.max(this.slow, 0.22); if (loud) w.shake(0.4); break;
      case 'phase': this.flowers = e.n === 2 ? 1 : 0; break;
      default: break;
    }
  }
  /** seconds until a gate that has caught a blow is taken away */
  private later = 0;
  /** something of yours that everybody shared is over: take it out of the picture */
  private over(k: string) { const g = this.d.g; if (k === 'banner') { g.banner = null; } else if (k === 'gate') { this.later = Math.max(this.later, 0.05); } else if (k === 'choir') { g.hero.choir = 0; g.ev.push({ t: 'choir', on: false }); } else if (k === 'wire') g.wires = []; else if (k === 'straw') g.decoy = null; }
  private said(k: string) { this.w.snd.play(k === 'fall2' ? 'talk' : 'reeve', { v: k === 'fall2' ? 0.5 : 0.85, r: k.startsWith('fall') ? 0.9 : 1, vary: 0.03 }); }
  /** ends whatever single piece of music is playing */ private tune: () => void = () => {};
  /** what can be heard before a blow is there: his arms, his breath, and a rising sound that ends with it */
  private ahead() { const { d, w } = this; for (const b of d.beats) { const left = b.at - d.clock; if (this.heard.has(b.id) || left > DUEL.press.shown || left < 0.2) continue; this.heard.add(b.id); w.snd.play('soon', { v: b.ours ? 0.16 : b.sign ? 0.5 : 0.32, vary: 0 }); if (!b.ours) { const k = d.boss.b.move ?? '', x = d.boss.b.x, z = d.boss.b.z; if (k !== 'rope' && k !== 'wort') w.snd.play('swung', { v: b.sign ? 1 : 0.7, r: k === 'thresh' ? 1.3 : b.sign ? 0.85 : 1, x, z, delay: Math.max(0, left - 0.52) }); if (b.sign || k === 'drop') w.snd.play('heave', { v: 0.8, x, z, delay: Math.max(0, left - 0.2) }); } } }
  private heard = new Set<number>();
  /** the music follows his phases, and steps back while you think */
  private score() { const { d, w } = this, s = this.scene, i = Math.min(2, d.him.phase); if (s === 'fall' || d.mode === 'over') { w.snd.score(null, 1, 0.5); return; } if (s === 'enter' && this.sceneT < 6.4) return; const L = s === 'shard' && !this.flowersOut() ? [0.12, 0, 0] : s === 'mow' && this.mown === null && this.sceneT < 2 ? [0.5, 0, 0] : [[1, 0, 0], [0.92, 0.85, 0], [0.8, 0.78, 0.95]][i]!; w.snd.score(L, d.mode === 'choose' ? 0.42 : 1, s ? 0.18 : 0.5); }

  /** a blow of his reaches the ground */
  private impact(k: ReeveMove, n: number, x: number, z: number, last: boolean) {
    const { w, d } = this, fx = w.fx, S0 = w.snd, M = w.st.marks, p = w.at(x, z, 0.08), f = d.boss.b.face, load = d.load, at = { x, z };
    if (k === 'rope') { S0.play('bind', { ...at, v: 0.5 }); w.shake(0.12); return; }
    if (k === 'reap' || k === 'twice') { const s = k === 'twice' && n ? -1 : 1; w.mow(d.boss.b.x, d.boss.b.z, f, -75 * s, 80 * s, 4.1, 0); S0.play('maul', { ...at, v: 0.75, r: 1.1 }); S0.play('harvest', { ...at, v: 0.6, r: 0.8 }); fx.dust(p, 14, 0.8, 5, [Math.cos(f) * s, 0, -Math.sin(f) * s], 0.4); fx.scraps(p, [Math.cos(f) * s, 0.4, -Math.sin(f) * s], 26, 'straw', 6, 0.7, 2.2); w.shake(0.42 + load * 0.04, [Math.cos(f) * s, 0, -Math.sin(f) * s], 0.32); this.punch = 0.05; return; }
    if (k === 'wort') { S0.play('thud', { ...at, v: 0.7, r: 0.8 }); S0.play('bloom', { v: 0.7, r: 1.15, vary: 0 }); w.shake(0.35); for (const q of d.standing) { this.seed(q.b.x, q.b.z, 0.95, 9, 1.3); const c = this.spot(q, 0.2); for (let i = 0; i < 14; i++) fx.glow([c[0] + (Math.random() - 0.5) * 1.4, c[1] + Math.random() * 0.4, c[2] + (Math.random() - 0.5) * 1.4], 0.15, 1.3, GOLD, 0.7, 1.4); fx.scraps(c, [0, 1, 0], 9, 'petal', 2.6, 0.8, 3); } M.blow(x, z, 7, 0.6); return; }
    const huge = k === 'load' || k === 'last', big = huge ? 1.7 + load * 0.09 : k === 'thresh' ? (last ? 0.95 : 0.55) : 1.15; if (huge) { this.punch = 0.1; this.slow = Math.max(this.slow, 0.16); w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.16 * w.set.flash); S0.play('boom', { v: 0.8, r: 0.72 }); S0.play('maul', { v: 1, r: 0.74 }); this.lose((b) => b.st === 'maul', 7); }
    S0.play('maul', { ...at, v: 0.6 + 0.4 * Math.min(1, big), r: k === 'thresh' ? 1.2 + n * 0.03 : 0.95 }); S0.play('wall', { ...at, v: 0.35 * big, r: 0.72 }); w.shake(0.3 + big * 0.32, [0, -1, 0], 0.12 + big * 0.12); fx.dust(p, 12 * big, 0.62 * big, 3.4 * big, [0, 0, 0], 0.42); fx.scraps(p, [0, 0.7, 0], 16 * big, 'grass', 4.4 * big, 1, 3.2 * big); fx.scraps(p, [0, 0.7, 0], 7 * big, 'stone', 3.8 * big, 1, 3.4 * big); fx.scraps(p, [0, 0.7, 0], 14 * big, 'straw', 4.6 * big, 1, 3 * big);
    fx.decals.arc(x, z, f, Math.PI, 1.25 * big, { kind: 2, life: 9, prog: 1, alpha: 0.8, col: CRACK, id: -8 }); w.roll(x, z, 3 * big, 0.36, 0.75, PALE); M.press(x, z, 1.25 * big, 1, 0, 0, 0.35); M.blow(x, z, 4.6 * big, 0.7, 1);
  }
  /** straw flies off him */
  private scatter(p: V, n: number, v: number) { this.w.fx.scraps(p, [0, 0.4, 0], n, 'straw', v, 1, 2.6); this.w.fx.scraps(p, [0, 0.4, 0], n * 0.4, 'barley', v, 1, 3); }
  private cue(k: string) {
    const { w, d } = this, fx = w.fx, snd = w.snd, B = d.boss, loud = !this.hush, p = this.spot(B, 1.7);
    if (k === 'rope') { const t = d.him.intent.at ?? d.front[0]; if (t) this.rope = { t: 0, id: t.id }; if (loud) snd.play('lash', { v: 0.9, vary: 0 }); }
    else if (k === 'strawOff') { if (loud) { this.scatter(p, 90, 6); fx.dust(p, 12, 0.9, 3, [0, 0, 0], 0.35, [0.95, 0.8, 0.5]); snd.play('burst', { v: 1, r: 0.72 }); w.shake(0.4); } }
    else if (k === 'plant') { if (loud) { const q = this.spot(B, 0.1); snd.play('thud', { v: 0.9, r: 0.72 }); fx.dust(q, 12, 0.8, 3.2, [0, 0, 0], 0.4); w.roll(q[0], q[2], 5, 0.5, 0.6, PALE); w.shake(0.32, [0, -1, 0], 0.1); } }
    else if (k === 'mow') { this.mown = CLEAR - 1; if (loud) { snd.play('boom', { v: 0.7, r: 1.1 }); w.shake(0.6); this.punch = 0.06; } else { w.st.marks.slash(0, 0, 0, 17, -3.3, 3.3, 1); this.mown = null; } }
    else if (k === 'shard') { this.off.shard.visible = true; for (let i = 0; i < 150; i++) { const a = i * 2.39996, r = 0.9 + Math.sqrt(i / 150) * 9.6, x = B.b.x + Math.sin(a) * r + (Math.random() - 0.5) * 0.5, z = B.b.z + Math.cos(a) * r + (Math.random() - 0.5) * 0.5; if (d.us.some((f) => Math.hypot(f.spot.x - x, f.spot.z - z) < 0.75)) continue; this.wort.push({ x, z, ry: a * 7, w: 1.5 + Math.random() * 0.9, h: 1.5 + Math.random() * 1.1, t: loud ? -r * 0.11 - Math.random() * 0.2 : -0.01, stay: 1e9, i }); } if (loud) { this.punch = 0.14; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.3 * w.set.flash); snd.play('shatter', { v: 0.9, r: 0.8, vary: 0 }); snd.play('bloom', { v: 1, delay: 0.12, vary: 0 }); fx.star(p, 4.5, 1.9, GOLD, 0.35); fx.ring(p, 6, 1, GOLD, 0.5); w.roll(p[0], p[2], 11, 1.1, 0.9, [1.2, 0.8, 0.3]); fx.scraps(p, [0, 0.4, 0], 60, 'petal', 5, 1, 3.4); fx.sparks(p, [0, 0.4, 0], 40, 8, GOLD); w.shake(0.75); } }
    else if (k === 'sat') { if (loud) { const q = this.spot(B, 0.1); snd.play('fall', { v: 0.9, r: 0.7 }); fx.dust(q, 12, 0.8, 2.4, [0, 0, 0], 0.36); this.scatter(this.spot(B, 0.7), 20, 2); w.shake(0.25); } }
    else if (k === 'gone') { this.gone = 1e-3; for (const s of this.wort) s.stay = Math.random() * 1.6; if (loud) { snd.play('burst', { v: 0.6, r: 0.66 }); snd.play('bloom', { v: 0.8, r: 0.75, vary: 0 }); } }
  }

  // ------------------------------------------------------------------ sheaves
  private bale(o: Partial<Bale>): Bale { return { id: 0, st: 'up', t: 0, p: [0, 0, 0], q: [0, 0, 0, 1], p0: [0, 0, 0], q0: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], slot: 0, who: 0, s: 1, ...o }; }
  private free() { const used = new Set(this.bales.filter((b) => b.st === 'maul' || b.st === 'fly').map((b) => b.slot)); let n = 0; while (used.has(n)) n++; return n; }
  private sheaf(e: Extract<DuelEv, { t: 'sheaf' }>) {
    const { w, d } = this; if (e.how === 'stand') { const s = d.sheaves.find((q) => q.id === e.id), ry = s?.ry ?? 0; this.bales.push(this.bale({ id: e.id, p: [e.x, height(e.x, e.z), e.z], q: qy(ry), t: this.hush ? 9 : -Math.random() * 0.18 })); return; }
    const b = this.bales.find((q) => q.id === e.id && q.st === 'up'); if (!b) return; if (e.how === 'tied') { b.st = 'fly'; b.t = this.hush ? 9 : -Math.random() * 0.1; b.p0 = b.p; b.q0 = b.q; b.slot = this.free(); if (!this.hush) w.snd.play('stir', { v: 0.6, x: e.x, z: e.z }); return; }
    this.bales.splice(this.bales.indexOf(b), 1); if (this.hush) return; const p: V = [e.x, height(e.x, e.z) + 0.6, e.z]; this.scatter(p, 34, 4.4); w.fx.dust(p, 5, 0.6, 1.8, [0, 0, 0], 0.3, [0.95, 0.8, 0.5]); w.snd.play('cut', { v: 0.6, x: e.x, z: e.z }); w.snd.play('harvest', { v: 0.45, r: 1.2, x: e.x, z: e.z });
  }
  private load(n: number, by: number) {
    if (n > 0) { const own = this.bales.filter((b) => b.st === 'hand' && b.who === by); for (const b of own) { b.st = 'fly'; b.t = 0.32; b.p0 = b.p; b.q0 = b.q; b.slot = this.free(); } let have = this.bales.filter((b) => b.st === 'maul' || b.st === 'fly').length; while (have++ < this.d.load) this.bales.push(this.bale({ st: 'fly', t: 0.3, p0: own[0]?.p ?? this.spot(this.d.boss, 1), slot: this.free() })); if (!this.hush) { this.w.snd.play('bind', { v: 0.6, r: 0.8 }); } return; }
    this.lose((b) => b.st === 'maul', 3.4, by === this.d.boss.id ? 9 : -n);
  }
  /** sheaves come off whatever held them */
  private lose(which: (b: Bale) => boolean, v: number, most = 9) { let n = 0; for (const b of [...this.bales].reverse()) { if (!which(b) || n >= most) continue; n++; if (this.hush) { this.bales.splice(this.bales.indexOf(b), 1); continue; } const a = Math.random() * TAU; b.st = 'fall'; b.t = 0; b.v = [Math.sin(a) * v * (0.4 + Math.random() * 0.6), 1.5 + Math.random() * v * 0.6, Math.cos(a) * v * (0.4 + Math.random() * 0.6)]; b.w = [(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 9]; this.scatter(b.p, 16, 3.5); } }
  /** where a sheaf sits on the maul: six around the pole, ears towards the end */
  private seat(slot: number): { p: V; q: Q } | null { const f = this.him; if (!f) return null; const sk = f.a.sk, q = sk.rotOf('gripR'), o = sk.at('gripR'), a = [1.57, 4.71, 0.35, 3.49, 2.79, 5.93][slot % 6]!, r = 0.27; const loc = qmul(qz(a), qmul(qx(Math.PI / 2 - 0.16), qy(slot * 1.7))); return { p: add(o, rot(q, [Math.sin(-a) * -r * -1, Math.cos(a) * r, 1.02 - (slot % 2) * 0.1])), q: qnorm(qmul(q, loc)) }; }
  private bundles(dt: number) {
    const { w, d } = this, O = this.off.sheaves; O.begin(); const lie = (b: Bale, s: number, gone = 0) => { const l: Lie = { p: b.p, x: rot(b.q, [1, 0, 0]), y: rot(b.q, [0, 1, 0]), z: rot(b.q, [0, 0, 1]), s }; O.put(l, gone); };
    for (const b of [...this.bales]) {
      b.t += dt; if (b.st === 'up') { const u = clamp(b.t / 0.4), k = u <= 0 ? 0 : 1 + Math.sin(u * Math.PI) * 0.12 * (1 - u); if (u <= 0) continue; const lean = (1 - ss(0, 1, u)) * 0.9 + Math.sin(this.t * 1.7 + b.id) * 0.012, q = b.q; b.q = qmul(q, qx(lean)); lie(b, k * ss(0, 0.7, u + 0.1)); b.q = q; continue; }
      if (b.st === 'hand') { const f = d.by(b.who); if (!f) { this.lose((x) => x === b, 1); continue; } const s = Math.sin(f.b.face), c = Math.cos(f.b.face); b.p = add(this.spot(f, 0.86), [s * 0.4, 0, c * 0.4]); b.q = qmul(qy(f.b.face), qz(1.15)); b.p = add(b.p, rot(b.q, [0, -0.36, 0])); lie(b, 0.72 * clamp(b.t * 5)); continue; }
      if (b.st === 'fall') { b.v[1] -= 9.8 * dt; b.p = add(b.p, mul(b.v, dt)); const y = height(b.p[0], b.p[2]) + 0.2; if (b.p[1] < y) { if (b.v[1] < -2) { w.fx.dust([b.p[0], y, b.p[2]], 3, 0.4, 1, [0, 0, 0], 0.25); this.scatter(b.p, 5, 1.6); } b.p = [b.p[0], y, b.p[2]]; b.v = [b.v[0] * 0.5, b.v[1] < -2 ? -b.v[1] * 0.2 : 0, b.v[2] * 0.5]; const up = rot(b.q, [0, 1, 0]), flat = norm([up[0], 0, up[2]], [1, 0, 0]); b.q = nlerp(b.q, qnorm(qmul(between(up, flat), b.q)), 1 - Math.exp(-8 * dt)); b.w = mul(b.w, Math.exp(-9 * dt)); } b.q = qnorm(qmul(qmul(qmul(qx(b.w[0] * dt), qy(b.w[1] * dt)), qz(b.w[2] * dt)), b.q)); const g = clamp((b.t - 2.2) / 0.9); if (g >= 1) { this.bales.splice(this.bales.indexOf(b), 1); continue; } lie(b, b.s, g); continue; }
      const to = this.seat(b.slot); if (!to) continue; if (b.st === 'fly') { const u = clamp(b.t / 0.55); if (u < 1) { const k = u * u * (3 - 2 * u); b.p = add(mix(b.p0, to.p, k), [0, Math.sin(u * Math.PI) * 1.1, 0]); b.q = qmul(nlerp(b.q0, to.q, k), qy(u * 6)); lie(b, lerp(b.s, 0.86, k)); if (Math.random() < dt * 40) w.fx.scraps(add(b.p, rot(b.q, [0, 0.6, 0])), [0, 0, 0], 1, 'straw', 1); continue; } b.st = 'maul'; b.s = 0.86; b.t = 0; w.fx.scraps(to.p, [0, 0.2, 0], 8, 'straw', 2.6); w.snd.play('bundle', { v: 0.4, x: to.p[0], z: to.p[2] }); } b.p = to.p; b.q = to.q; lie(b, 0.86);
    } O.end();
    // the picture never says anything else than the rules
    const on = this.bales.filter((b) => b.st === 'maul'); if (on.length > d.load) this.lose((b) => b === on[on.length - 1], 2.5);
  }

  // ------------------------------------------------------------------ flowers, rope, marks
  private seed(x: number, z: number, r: number, n: number, stay = 1e9) { for (let i = 0; i < n; i++) { const a = i * 2.4 + Math.random(), q = r * Math.sqrt((i + 0.4) / n); this.wort.push({ x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, ry: a * 5, w: 1.2 + Math.random() * 0.7, h: 1.1 + Math.random() * 0.8, t: -Math.random() * 0.12, stay, i }); } }
  private growth(dt: number, G: Sprouts) {
    G.begin(); /* one far under the ground to begin with, so that the graphics card knows them when they come up */ if (this.t < 0.2) for (const i of [0, 1]) G.put(i, 0, -90, 0, 0, 1, 1); const rise = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 13)); for (const s of [...this.wort]) { s.t += dt; if (s.t <= 0) continue; if (s.t > s.stay + 0.5) { this.wort.splice(this.wort.indexOf(s), 1); continue; } const k = rise(s.t) * (s.t > s.stay ? 1 - (s.t - s.stay) / 0.5 : 1); G.put(s.i, s.x, height(s.x, s.z), s.z, s.ry, s.w, s.h * k); }
    let n = 0; for (const [id, c] of this.feet) { const f = this.d.by(id); if (!f || !c) continue; for (let i = 0; i < c * 3; i++) { const a = i * 2.1 + id, r = 0.28 + (i % 3) * 0.09, x = f.b.x + Math.sin(a) * r, z = f.b.z + Math.cos(a) * r; G.put(i, x, height(x, z), z, a * 3, 0.55, 0.42 + 0.1 * Math.sin(this.t * 2 + i)); } if (n++ < 4) this.w.fx.glows.show({ x: f.b.x, y: height(f.b.x, f.b.z) + 0.25, z: f.b.z, size: 1.1 + c * 0.25, a: 0.12 * c, c: GOLD }); } G.end();
    if (this.flowers && this.gone <= 0) { const q = this.him; if (q) { const c = q.a.sk.at('chest'), a = 0.42 + 0.08 * Math.sin(this.t * 3); this.w.fx.glows.show({ x: c[0], y: c[1], z: c[2], size: 1.9, a, c: GOLD }); } if (Math.random() < dt * 14) { const a = Math.random() * TAU, r = Math.random() * 7, x = Math.sin(a) * r, z = Math.cos(a) * r; this.w.fx.glow([x, height(x, z) + 0.3, z], 0.06 + Math.random() * 0.05, 0.9, GOLD, 2.2, 0.5); } }
  }
  private cord(a: V, b: V, sag: number, n = 30, thick = 0.075) { const G = this.w.fx.bits, P = (u: number): V => { const m = mix(a, b, u); return [m[0], m[1] - Math.sin(u * Math.PI) * sag, m[2]]; }; for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n), d = sub(P((i + 1) / n), P(i / n)), l = len(d), u = norm(d), ax = cross([0, 1, 0], u), s = Math.hypot(...ax); G.show({ x: p[0], y: p[1], z: p[2], size: thick, len: (l * 1.25) / thick, c: ROPE, a: 1, ax: s > 1e-4 ? ax[0] / s : 1, ay: s > 1e-4 ? ax[1] / s : 0, az: s > 1e-4 ? ax[2] / s : 0, ang: Math.atan2(s, u[1]), shape: 0 }); } }
  private ropes(dt: number) {
    const { d } = this, R = this.rope, him = this.him; if (R && him) { R.t += dt; const f = d.by(R.id); if (!f || R.t > 0.75) this.rope = null; else { const a = him.a.sk.at('handL'), b = this.spot(f, 1.05), u = ss(0, 0.34, R.t), back = ss(0.5, 0.75, R.t); this.cord(mix(a, b, back * 0.8), mix(a, b, u), 0.5 * (1 - Math.abs(u - 0.5)) * (1 - back)); } }
    for (const f of d.us) if (f.has('tied')) for (let i = 0; i < 3; i++) { const y = 0.92 + i * 0.15, c = this.spot(f, y), n = 10, r = 0.27 - i * 0.012; for (let j = 0; j < n; j++) { const a = (j / n) * TAU, b = ((j + 1) / n) * TAU, tilt = 0.05 * Math.sin(a * 1 + i); this.cord([c[0] + Math.sin(a) * r, c[1] + tilt, c[2] + Math.cos(a) * r * 0.8], [c[0] + Math.sin(b) * r, c[1] + 0.05 * Math.sin(b + i), c[2] + Math.cos(b) * r * 0.8], 0, 1, 0.055); } }
  }
  /** red under whoever he means, filling up until the blow is there */
  private under() {
    const { d, w } = this, L = w.fx.decals.list; for (const n of this.marks) { const q = L[n]; if (q && q.id <= -40 && q.id > -60) L[n] = null; } this.marks = []; const next = d.beats.filter((b) => !b.ours && !b.q).sort((a, b) => a.at - b.at)[0]; if (!next || !this.aimed.length) return; const last = d.beats.filter((b) => !b.ours && b.q).sort((a, b) => b.at - a.at)[0], from = last ? last.at : Math.max(this.t - this.t, next.at - 1.1), p = clamp((d.clock - from) / Math.max(0.1, next.at - from)); let i = 0;
    for (const f of d.reach(REEVE.moves[d.him.intent.move as ReeveMove]?.on ?? 'none', d.him.intent.at)) this.marks.push(w.fx.decals.arc(f.b.x, f.b.z, 0, Math.PI, next.sign ? 1.05 : 0.8, { kind: 0, life: 0.2, prog: p, alpha: 0.5 + 0.4 * p, col: RED, id: -40 - i++ }));
  }
  /** everything that hangs on his body or on somebody's feet, once they have moved */
  private extra(dt: number, _k: number) {
    const { w, d } = this, O = this.off, q = this.him; O.straw.visible = O.straw.visible && (d.him as { straw?: boolean }).straw === true; O.shard.visible = O.shard.visible && this.flowersOut(); this.bundles(dt); this.growth(dt, O.wort); this.ropes(dt); this.under(); if (this.later > 0 && (this.later -= dt) <= 0) { d.g.walls = []; }
    if (this.mown !== null) { const r0 = this.mown, r1 = Math.min(17, r0 + dt * 13); this.mown = r1 >= 17 ? null : r1; w.st.marks.slash(0, 0, Math.max(0, r0 - 0.6), r1, -3.3, 3.3, 1); for (let i = 0; i < 9; i++) { const a = Math.random() * TAU, x = Math.sin(a) * r1, z = Math.cos(a) * r1; w.fx.scraps(w.at(x, z, 0.6), [Math.sin(a), 0.4, Math.cos(a)], 4, 'barley', 4, 0.7, 2.6); } w.st.marks.blow(0, 0, r1 + 1.5, 0.5, r1 - 1); }
    if (this.gone > 0) this.left(dt); const b = d.boss.b; if (this.scene === 'enter' && b.move === 'mow') { const p = b.mt % 1.2; if (p > 0.6 && this.mowT <= 0) { this.mowT = 0.8; const s = b.mt > 1.2 ? -1 : 1; w.mow(b.x, b.z, b.face, -75 * s, 75 * s, 4.4, 1); w.snd.play('reap', { v: 0.8, r: 0.7, x: b.x, z: b.z }); } } this.mowT -= dt; if (this.gone > 0 && q) this.gone += dt;
  }
  /** the piece of crown comes loose from what is left of him, turns over in the air and stays stuck in the ground, its stone towards you */
  private fell: { p: V; v: V; turn: number; tip: number; down: number } | null = null;
  private left(dt: number) {
    const m = this.off.piece; if (this.gone < 0.42) { m.visible = false; return; } const you = add(mul(F, -1.25), mul(S, 0.55)), TIP = 0.98; if (!this.fell) { const c = this.him?.a.sk.at('chest') ?? this.spot(this.d.boss, 0.9); this.fell = { p: c, v: add(mul(F, -0.55), [0, 2.1, 0]), turn: Math.atan2(you[0], you[2]) - 0.7, tip: TIP - 6.6, down: -1 }; this.off.shard.visible = false; }
    const f = this.fell; if (f.down < 0) { f.v[1] -= 9.8 * dt; f.p = add(f.p, mul(f.v, dt)); f.tip = Math.min(f.tip + dt * 9.4, TIP + 0.25); f.turn += dt * 0.9; const y = height(f.p[0], f.p[2]) + 0.2; if (f.p[1] < y) { f.p = [f.p[0], y, f.p[2]]; f.down = 0; if (!this.hush) { this.w.snd.play('dropd', { v: 0.8, x: f.p[0], z: f.p[2] }); this.w.snd.play('thud', { v: 0.35, r: 1.5, x: f.p[0], z: f.p[2] }); this.w.fx.dust([f.p[0], y - 0.14, f.p[2]], 5, 0.35, 1, [0, 0, 0], 0.25); this.w.fx.sparks(add(f.p, [0, 0.1, 0]), [0, 0.6, 0], 9, 2.4, GOLD); } } } else { f.down += dt; f.tip = damp(f.tip, TIP, 14, dt); f.turn = damp(f.turn, Math.atan2(you[0], you[2]), 9, dt); }
    m.visible = true; m.position.set(...f.p); m.rotation.set(f.tip + (f.down < 0 ? 0 : 0.12 * Math.exp(-f.down * 6) * Math.sin(f.down * 34)), f.turn, 0); this.w.fx.glows.show({ x: f.p[0], y: f.p[1] + 0.1, z: f.p[2], size: 0.9, a: 0.1 + 0.03 * Math.sin(this.t * 2.2), c: GOLD });
  }
  private flowersOut() { return this.d.him.phase === 2 && (this.scene !== 'shard' || this.sceneT > 1.6); }

  // ------------------------------------------------------------------ scenes
  private stage(k: string) {
    const B = this.d.boss, h = () => this.head(), you = this.d.us[0]!; this.shots = k === 'enter' ? [[0, () => this.set([2.9, 1.5, 0.75], () => add(this.spot(B, 1.35), [0, 0, 0]), 34, [-0.12, -0.12, 0.03])], [2.45, () => this.set([2.7, 0.75, 2.0], () => add(h(), [0, -0.12, 0]), 27, [-0.05, 0, 0.02])], [4.55, () => { const p = this.spot(you, 0); return { from: () => add(add(p, mul(F, -2.7)), add(mul(S, 1.25), [0, 1.35 + this.sceneT * 0.02, 0])), at: () => mix(this.spot(you, 1.3), this.spot(B, 1.7), 0.7), fov: 36, ease: 5 }; }]]
      : k === 'mow' ? [[0, () => this.set([3.4, 1.4, 1.05], () => this.spot(B, 1.6), 36, [-0.2, 0, 0])], [1.3, () => ({ from: () => add(add([0, height(0, 0), 0], mul(F, -5.5)), add(mul(S, 11), [0, 6.2 + this.sceneT * 0.25, 0])), at: () => [0.6, height(0, 0) + 0.9, -1], fov: 40, ease: 5 })]]
      : k === 'shard' ? [[0, () => this.set([3.5, 0.9, 1.2], () => { const q = this.him; const c = q ? q.a.sk.at('chest') : this.spot(B, 1.8), e = h(); return [(c[0] + e[0]) / 2, (c[1] + e[1]) / 2 - 0.05, (c[2] + e[2]) / 2]; }, 34, [-0.3, -0.1, -0.05])], [1.62, () => this.set([5.2, 2.8, 2.2], () => this.spot(B, 1.4), 40, [0.35, 0.15, 0.22])]]
      : [[0, () => this.set([4.2, 1.7, 1.25], () => add(h(), [0, -0.5, 0]), 34, [-0.18, 0, 0])], [3.9, () => { const p = this.spot(you, 0), q = add(add(p, mul(F, 2.0)), mul(S, 0.85)); return { from: () => add(q, [0, 1.62, 0]), at: () => { const e = this.w.hero.sk.at('head'); return [e[0], e[1] - 0.06, e[2]]; }, fov: 27, ease: 5 }; }], [5.6, () => this.set([3.6, 2.3, 0.85], () => add(this.spot(B, 0.85), [0, 0, 0]), 36, [0.12, 0.05, 0.11])], [8.95, () => { const p = this.fell?.p ?? this.spot(B, 0.1), q = add(add(p, mul(F, -1.25)), mul(S, 0.7)); return { from: () => add(q, [0, 0.62 - Math.min(0.12, (this.sceneT - 8.95) * 0.05), 0]), at: () => add(this.fell?.p ?? p, [0, 0.02, 0]), fov: 27, ease: 4 }; }]]; this.next();
  }
  private shots: [number, () => Cut][] = [];
  private next() { this.go(this.shots.shift()![1](), true); }
}
