/** Directs a duel: steps its rules, runs the camera and the light, and draws what every duel has. What belongs to one officer alone is in app/acrebout.ts and app/standbout.ts. Which blow does what is decided in sim/duel.ts; the screen on top of the picture is ui/duel.ts */
import { add, cross, len, mix, mul, norm, sub, type V } from '../anim/v3';
import { DUEL, SKILL_DUEL } from '../content/duel';
import type { Tune } from '../audio/audio';
import type { Col } from '../render/fx';
import type { Beat, Duel, DuelEv, Fighter } from '../sim/duel';
import { height, type LandId } from '../sim/field';
import type { Object3D } from 'three/webgpu';
import { STEP } from '../sim/fight';
import { HIM, US } from '../sim/lands/acre';
import { hyp, clamp, damp, lerp } from '../sim/math';
import type { Folk, Shot, Show } from './show';

export const RED: Col = [1, 0.07, 0.025], CRACK: Col = [0.09, 0.065, 0.04], PALE: Col = [1, 0.95, 0.84], GOLD: Col = [1.5, 0.88, 0.22], ROPE: Col = [0.66, 0.5, 0.3];
/** the way from you to him, and the side the camera is on */
export const L0 = hyp(HIM[0] - US[0], HIM[1] - US[1]), F: V = [(HIM[0] - US[0]) / L0, 0, (HIM[1] - US[1]) / L0], S: V = [-F[2], 0, F[0]];
export type Cut = { from: () => V; at: () => V; fov: number; ease: number; /** so near that no names belong over it */ close?: boolean };

export abstract class Bout {
  /** everything the screen has to know about */ tell: (e: DuelEv) => void = () => {}; slow = 0; protected t = 0; protected punch = 0; protected scene = ''; protected sceneT = 0; protected hush = false; protected aimed: number[] = []; private rate = 1; private acc = 0; private shot!: Cut; private cam!: Shot; private cut = true; private hour = 0; private marks: number[] = []; private sway = 0;
  /** the hour on the clock in each of his phases */ protected abstract readonly hours: readonly number[]; /** where it is */ protected abstract readonly land: LandId; /** how far each layer of the music is open, by phase */ protected levels: readonly (readonly number[])[] = [[1, 0, 0], [0.92, 0.85, 0], [0.8, 0.78, 0.95]];
  constructor(readonly w: Show, readonly d: Duel) {}
  /** before the first picture */
  open(): this { const { w, d } = this; w.begin(d.g); w.st.marks.forget(this.land); w.st.marks.visit(this.land); w.extra = (dt) => { this.extra(dt); this.under(); if (this.later > 0 && (this.later -= dt) <= 0) d.g.walls = []; }; this.lay(); d.g.clock = this.hour = this.hours[0]!; this.shot = d.waits ? this.before() : this.wide(); this.cam = { from: this.shot.from(), at: this.shot.at(), fov: this.shot.fov, live: true }; w.pin = [(US[0] + HIM[0]) / 2, height(0, 0) + 0.6, (US[1] + HIM[1]) / 2]; return this; }
  end() { const w = this.w; this.tune(); w.snd.score(null, 1, 0.4); w.extra = null; w.pin = null; w.stageCam = null; this.clear(); }
  // ------------------------------------------------------------------ what each of them has to say himself
  /** what is on the ground before you come */ protected lay(): void {}
  /** nothing of it left */ protected abstract clear(): void;
  /** his own events */ protected own(_e: DuelEv, _loud: boolean): void {}
  /** a blow of his reaches somebody */ protected abstract impact(e: Extract<DuelEv, { t: 'impact' }>): void;
  /** something in his scripts that can be seen or heard */ protected abstract cue(k: string): void;
  /** he says something while nobody can do anything */ protected abstract said(k: string): void;
  /** the pictures of a scene, each with the second it begins at */ protected abstract stage(k: string): [number, () => Cut][];
  /** a picture of its own for something you do */ protected asked(_k: string, _f: Fighter): Cut | null { return null; }
  /** names and signs would only be in the way */ get close() { return !!this.shot.close; }
  /** how his turn is shown */ protected shown(_move: string, L: Fighter[]): Cut { return this.coming(L); }
  /** he goes down on one knee */ protected broke(_p: V): void {}
  /** what of him can be heard before a blow is there */ protected warned(_b: Beat, _left: number): void {}
  /** what is played: the three layers, his entrance and his end */ protected readonly song: { tune: Tune; first: string; last: string } = { tune: 'duel', first: 'duelin', last: 'duelfall' };
  /** how loud each layer is during a scene, or null for as usual */ protected quiet(_k: string): readonly number[] | null { return null; }
  /** everything that hangs on his body or on somebody's feet, once they have moved */ protected abstract extra(dt: number): void;

  // ------------------------------------------------------------------ one picture
  tick(dt: number) {
    const { d, w } = this; this.rate = this.slow > 0 ? 0.3 : 1; this.slow = Math.max(0, this.slow - dt); const e = dt * this.rate; this.acc += e; let n = 0; while (this.acc >= STEP && n++ < 14) { d.step(); this.acc -= STEP; } if (n >= 14) this.acc = 0;
    for (const q of d.ev.splice(0)) { this.on(q); this.tell(q); } const want = this.hours[Math.min(2, d.him.phase)]!; this.hour = damp(this.hour, want, 0.55, e); d.g.clock = this.hour; this.t += e; this.sceneT += e; this.before2(e); if (this.scene && this.shots.length && this.sceneT >= this.shots[0]![0]) this.next(); this.ahead(); this.score(); this.film(e); w.stageCam = this.cam; const h = this.head(); w.frame(e, clamp(this.acc / STEP), [h[0], h[1] - 1.1, h[2]], true);
  }
  /** right before the picture is drawn */ protected before2(_dt: number): void {}
  /** straight to the end of whatever is being shown */
  skip() { const { d } = this; if (d.mode !== 'scene' || this.d.won) return false; this.tune(); this.hush = true; for (let i = 0; i < 1800 && d.mode === 'scene'; i++) { d.step(); for (const q of d.ev.splice(0)) { this.on(q); if (q.t !== 'line') this.tell(q); } } d.g.ev.length = 0; this.hush = false; this.cut = true; this.shot = this.wide(); return true; }

  // ------------------------------------------------------------------ where everybody is
  protected get him(): Folk | undefined { return this.w.folk.get(this.d.boss.id); }
  /** his head, whatever he is doing */
  head(): V { const q = this.him; if (q) return q.a.sk.at('head'); const b = this.d.boss.b; return [b.x, height(b.x, b.z) + 2.3, b.z]; }
  /** somebody's place in the picture, this high above the ground */
  spot(f: Fighter, y = 1.1): V { return [f.b.x, height(f.b.x, f.b.z) + y, f.b.z]; }
  /** over somebody's head */
  crown(f: Fighter): V { if (f === this.d.boss) { const h = this.head(); return [h[0], h[1] + 0.5, h[2]]; } if (f.who === 'you') { const h = this.w.hero.sk.at('head'); return [h[0], h[1] + 0.32, h[2]]; } const m = this.d.g.mates.find((q) => q.id === f.id); if (m) { const h = this.w.band.head(m); return [h[0], h[1] + 0.32, h[2]]; } return this.spot(f, 2); }
  protected mid(L: Fighter[], y = 1.1): V { if (!L.length) return [US[0], height(US[0], US[1]) + y, US[1]]; return mul(L.map((f) => this.spot(f, y)).reduce(add), 1 / L.length); }

  // ------------------------------------------------------------------ camera
  protected go(s: Cut, hard = false) { this.shot = s; if (hard) this.cut = true; }
  /** the side of the camera from which nobody stands in the way */
  protected side(from: (s: number) => V, to: V[], mine: Fighter[]): number { const bad = (s: number) => { const a = from(s); let n = s < 0 ? 0.6 : 0; for (const b of to) for (const f of this.d.everybody) { if (mine.includes(f) || (f.out && !f.us)) continue; const u = sub(b, a), l = hyp(u[0], u[2]) || 1, x = f.b.x - a[0], z = f.b.z - a[2], k = (x * u[0] + z * u[2]) / l; if (k < -0.6 || k > l) continue; const off = Math.abs(x * u[2] - z * u[0]) / l; if (off < 0.75) n += (0.75 - off) * 3 * (k < 1.6 ? 3 : 1); } return n; }; return [1, 1.6, 0.5, 2.2, -1, -1.6].reduce((a, b) => (bad(b) < bad(a) - 0.05 ? b : a)); }
  /** everybody, from behind your own */
  /** while you decide who comes along: all of you on one side, him at his work on the other. The page over it covers the lower half, so the picture is lifted (duels.ts) */
  protected before(): Cut { const P = () => this.mid(this.d.us, 0), B = () => this.spot(this.d.boss, 0), n = clamp((2.35 - this.w.st.cam.aspect) / 0.57); return { from: () => add(add(mix(P(), B(), 0.3 - n * 0.05), mul(F, -4.6)), add(mul(S, 9.4 + n * 1.6), [0, 2.7 + n * 0.3, 0])), at: () => add(mix(P(), B(), 0.46 - n * 0.1), [0, 1.0, 0]), fov: 33 + n * 2, ease: 2.6 }; }
  protected wide(): Cut { const P = () => this.mid(this.d.us, 0); return { from: () => add(add(P(), mul(F, -5.6)), add(mul(S, 4.6), [0, 2.9, 0])), at: () => { const b = this.spot(this.d.boss, 1.45), p = P(); return mix([p[0], p[1] + 1.1, p[2]], b, 0.56); }, fov: 33, ease: 2.6 }; }
  /** past your own at him, a little closer to whoever has to decide */
  protected choose(f: Fighter): Cut { const U = this.d.us, P = U.reduce((s, q): V => add(s, [q.spot.x, 0, q.spot.z]), [0, 0, 0] as V).map((v) => v / U.length) as V, y = height(P[0], P[2]), wide = Math.max(...U.map((q) => (q.spot.x - P[0]) * S[0] + (q.spot.z - P[2]) * S[2])), own: V = [f.spot.x - P[0], 0, f.spot.z - P[2]], /* on a narrower screen a step back and a little to the left, or whoever stands outside is cut off */ n = clamp((2.35 - this.w.st.cam.aspect) / 0.57), from = add(add([P[0], y, P[2]], mul(own, 0.3)), add(mul(F, -3.7 - n * 0.7), add(mul(S, wide + 2.1), [0, 1.95, 0]))); return { from: () => from, at: () => mix(add([P[0], y + 1.1, P[2]], mul(own, 0.25 + n * 0.1)), this.spot(this.d.boss, 1.55), 0.52 - n * 0.09), fov: 34 + n * 2, ease: 3.4 }; }
  /** somebody and whoever they go for, from beside them */
  protected clash(f: Fighter, t: Fighter): Cut { const from = (s: number): V => { const a = this.spot(f, 0), b = this.spot(t, 0), l = hyp(a[0] - b[0], a[2] - b[2]); return add(add(mix(a, b, 0.45), mul(F, -1.7 - l * 0.12)), add(mul(S, s * (3.4 + l * 0.42)), [0, 1.65, 0])); }, s = this.side(from, [this.spot(t, 1.5)], [f, t]) > 0 ? 1 : -1; return { from: () => from(s), at: () => add(mix(this.spot(f, 1.05), this.spot(t, 1.45), 0.52), [0, 0, 0]), fov: 37, ease: 4.6 }; }
  /** him and whoever he has in mind, from beside them, so that nobody hides his arms */
  protected coming(L: Fighter[]): Cut { const n = clamp((2.35 - this.w.st.cam.aspect) / 0.57), T = () => this.mid(L, 0), l = () => { const a = T(), b = this.d.boss.b; return hyp(a[0] - b.x, a[2] - b.z); }, from = (s: number): V => add(add(mix(T(), this.spot(this.d.boss, 0), 0.4), mul(F, -1.5 - L.length * 0.25)), add(mul(S, 3.3 + s * 0.4 + l() * (0.52 + n * 0.16) + L.length * 0.3 + n * 0.7), [0, 1.75 + n * 0.15, 0])), s = this.side(from, [this.head(), this.spot(this.d.boss, 1)], [this.d.boss]); return { from: () => from(s), at: () => add(mix(T(), this.spot(this.d.boss, 0), 0.53 - n * 0.05), [0, 1.5, 0]), fov: 38, ease: 3.2 }; }
  /** your own from the front: shouting, guarding, helping somebody up */
  protected faces(L: Fighter[]): Cut { const T = () => this.mid(L, 0), from = (s: number): V => add(add(T(), mul(F, 3.1 + L.length * 0.5)), add(mul(S, s * 2.5), [0, 1.45, 0])), s = this.side(from, [this.spot(L[0]!)], [...L, this.d.boss]); return { from: () => from(s), at: () => add(T(), [0, 1.08, 0]), fov: 36, ease: 3.6 }; }
  /** a fixed picture for a scene, measured from him: along the way to you, to the side, up */
  protected set(a: V, at: (() => V) | V, fov: number, drift: V = [0, 0, 0], base?: V): Cut { const b = base ?? this.spot(this.d.boss, 0), t0 = this.t, k = (v: V): V => add(add(b, mul(F, -v[0])), add(mul(S, v[1]), [0, v[2], 0])); return { from: () => { const u = (this.t - t0) * 1; return k([a[0] + drift[0] * u, a[1] + drift[1] * u, a[2] + drift[2] * u]); }, at: () => (typeof at === 'function' ? at() : k(at)), fov, ease: 5 }; }
  private film(dt: number) {
    const s = this.shot, c = this.cam, from = s.from(), at = s.at(), k = this.cut ? 1 : 1 - Math.exp(-s.ease * dt); this.cut = false; this.sway += dt; this.punch = damp(this.punch, 0, 7, dt); for (let i = 0; i < 3; i++) { c.from[i] = lerp(c.from[i]!, from[i]!, k); c.at[i] = lerp(c.at[i]!, at[i]!, k); } this.base = lerp(this.base || s.fov, s.fov, k); const wide = clamp((1.78 - this.w.st.cam.aspect) / 0.45); c.fov = this.base * (1 - this.punch) * (1 + wide * 0.16); const y = height(c.from[0], c.from[2]) + 0.45; if (c.from[1] < y) c.from[1] = y; const t = this.sway; c.from = [c.from[0], c.from[1], c.from[2]]; this.cam = { ...c, from: add(c.from, [Math.sin(t * 0.7) * 0.0006, Math.sin(t * 0.93) * 0.0005, 0]) };
  }
  private base = 0;

  // ------------------------------------------------------------------ what happens
  private on(e: DuelEv) {
    const { w, d } = this, fx = w.fx, snd = w.snd, B = d.boss, loud = !this.hush;
    switch (e.t) {
      case 'turn': { const f = d.by(e.id); if (!f) break; this.aimed = []; if (f.us) { this.go(this.choose(f)); if (loud) snd.play('yours', { v: 0.22, vary: 0 }); } else if (f.who === 'hand') this.go(this.clash(f, B)); break; }
      case 'cmd': { const f = d.by(e.id), c = e.cmd; if (!f) break; if (loud && (c.k === 'guard' || c.k === 'row')) snd.play('ready', { v: 0.6 }); const own = this.asked(c.k, f); if (own) { this.go(own, true); break; } const at = c.k === 'skill' ? SKILL_DUEL[c.id].at : null, t = 'at' in c && c.at ? d.by(c.at) : null; if (c.k === 'strike' || at === 'foe' || at === 'all') this.go(this.clash(f, t && !t.us ? t : B)); else if (c.k === 'cut') this.go(this.wide()); else if (c.k === 'flask' || c.k === 'help' || at === 'friend') this.go(this.faces(t && t !== f ? [f, t] : [f])); else if (at === 'us') this.go(this.faces(d.standing)); else this.go(this.faces([f])); break; }
      case 'act': { const L = e.on.map((i) => d.by(i)!).filter(Boolean); this.aimed = e.on; this.go(this.shown(e.move, L)); break; }
      case 'impact': if (loud) this.impact(e); break;
      case 'press': if (!loud) break; if (e.beat.ours) { snd.play('good', { v: e.q === 'perfect' ? 0.75 : 0.4, r: e.q === 'perfect' ? 1.26 : 1, vary: 0 }); if (e.q === 'perfect') { this.punch = 0.07; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.05 * w.set.flash); } } else if (e.q === 'parry') { this.slow = Math.max(this.slow, 0.12); this.punch = 0.09; w.st.post.flash.value = Math.max(w.st.post.flash.value, 0.12 * w.set.flash); } break;
      case 'early': if (loud) snd.play('early', { v: 0.6 }); break;
      case 'resolve': if (loud && e.n > 0) snd.play('resolve', { v: 0.16, r: 1 + d.resolve * 0.045, vary: 0 }); break;
      case 'broken': { this.slow = Math.max(this.slow, 0.32); this.punch = 0.12; if (!loud) break; const p = this.spot(B, 1.2); snd.play('shatter', { v: 1, vary: 0 }); fx.ring(p, 5, 1, [0.8, 0.9, 1.25], 0.45); fx.star(p, 3.2, 1.5, PALE, 0.22); w.roll(p[0], p[2], 6, 0.5, 0.9, PALE); w.shake(0.7, [0, -1, 0], 0.25); this.broke(p); this.go(this.clash(d.actor?.us ? d.actor : d.standing[0] ?? B, B)); break; }
      case 'risen': if (loud) { const p = this.spot(B, 0.1); snd.play('heave', { v: 0.9, r: 0.8, x: p[0], z: p[2] }); fx.dust(p, 10, 0.8, 3, [0, 0, 0], 0.4); w.shake(0.3); } break;
      case 'scene': this.scene = e.on ? e.k : ''; this.sceneT = 0; if (e.on) { this.shots = this.stage(e.k); this.next(); if (loud && e.k === 'enter') this.tune = snd.piece(this.song.first, 0.95); if (e.k === 'fall') { this.tune(); this.tune = snd.piece(this.song.last, 1, 0.8); } } else { this.go(this.wide(), e.k === 'enter' || e.k === 'fall' || this.hush); } this.own(e, loud); break;
      case 'line': if (loud && this.scene) this.said(e.k); break;
      case 'cue': this.cue(e.k); this.own(e, loud); break;
      case 'saved': { const f = d.by(e.id); if (!loud || !f) break; if (e.why === 'gate') { const p = add(this.spot(f, 1.2), mul(F, 1.6)); snd.play('clang', { v: 0.9, x: p[0], z: p[2] }); fx.sparks(p, [-F[0], 0.5, -F[2]], 40, 9); fx.ring(p, 3.4, 0.9, [0.7, 0.85, 1.25], 0.35); w.shake(0.5, F, 0.3); this.later = 0.35; } else if (e.why === 'straw') snd.play('burst', { v: 0.8 }); break; }
      case 'effect': if (e.id === -1 && !e.on) this.over(e.e); break;
      case 'tied': { const f = d.by(e.id); if (!f || !loud) break; const p = this.spot(f, 1); if (e.on) { snd.play('bind', { v: 0.9, x: p[0], z: p[2] }); fx.dust(p, 4, 0.4, 1.4, [0, 0, 0], 0.3); } else { snd.play('unpane', { v: 0.4, r: 0.8, x: p[0], z: p[2] }); fx.scraps(p, [0, 0.4, 0], 10, 'straw', 2.4, 1, 1.4); } break; }
      case 'up': { const f = d.by(e.id), o = d.by(e.by); if (f && o) this.go(this.faces([o, f])); break; }
      case 'down': this.slow = Math.max(this.slow, 0.22); if (loud) w.shake(0.4); break;
      default: this.own(e, loud); break;
    }
  }
  /** seconds until a gate that has caught a blow is taken away */
  protected later = 0;
  /** something of yours that everybody shared is over: take it out of the picture */
  private over(k: string) { const g = this.d.g; if (k === 'banner') { g.banner = null; } else if (k === 'gate') { this.later = Math.max(this.later, 0.05); } else if (k === 'choir') { g.hero.choir = 0; g.ev.push({ t: 'choir', on: false }); } else if (k === 'wire') g.wires = []; else if (k === 'straw') g.decoy = null; }
  /** ends whatever single piece of music is playing */ protected tune: () => void = () => {};
  /** what can be heard before a blow is there: his arms, his breath, and a rising sound that ends with it */
  private ahead() { const { d, w } = this; for (const b of d.beats) { const left = b.at - d.clock; if (this.heard.has(b.id) || left > DUEL.press.shown || left < 0.2) continue; this.heard.add(b.id); w.snd.play('soon', { v: b.ours ? 0.16 : b.sign ? 0.5 : 0.32, vary: 0 }); if (!b.ours) this.warned(b, left); } }
  private heard = new Set<number>();
  /** the music follows his phases, and steps back while you think */
  private score() { const { d, w } = this, s = this.scene, i = Math.min(2, d.him.phase); if (s === 'fall' || d.mode === 'over') { w.snd.score(null, 1, 0.5); return; } if (s === 'enter' && this.sceneT < 6.4) return; const L = this.quiet(s) ?? this.levels[i]!; w.snd.score(L, d.mode === 'choose' ? 0.42 : 1, s ? 0.18 : 0.5, this.song.tune); }

  /** red under whoever he means, filling up until the blow is there */
  /** whom the blow that is on its way would reach, if it came now */ protected meant(): Fighter[] { const d = this.d; return d.reach(d.him.moves[d.him.intent.move]?.on ?? 'none', d.him.whom); }
  private under() {
    const { d, w } = this, L = w.fx.decals.list; for (const n of this.marks) { const q = L[n]; if (q && q.id <= -40 && q.id > -60) L[n] = null; } this.marks = []; const next = d.beats.filter((b) => !b.ours && !b.q).sort((a, b) => a.at - b.at)[0]; if (!next || !this.aimed.length) return; const last = d.beats.filter((b) => !b.ours && b.q).sort((a, b) => b.at - a.at)[0], from = last ? last.at : Math.max(this.t - this.t, next.at - 1.1), p = clamp((d.clock - from) / Math.max(0.1, next.at - from)); let i = 0;
    for (const f of this.meant()) this.marks.push(w.fx.decals.arc(f.b.x, f.b.z, 0, Math.PI, next.sign ? 1.05 : 0.8, { kind: 0, life: 0.2, prog: p, alpha: 0.5 + 0.4 * p, col: RED, id: -40 - i++ }));
  }
  protected cord(a: V, b: V, sag: number, n = 30, thick = 0.075) { const G = this.w.fx.bits, P = (u: number): V => { const m = mix(a, b, u); return [m[0], m[1] - Math.sin(u * Math.PI) * sag, m[2]]; }; for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n), d = sub(P((i + 1) / n), P(i / n)), l = len(d), u = norm(d), ax = cross([0, 1, 0], u), s = Math.hypot(...ax); G.show({ x: p[0], y: p[1], z: p[2], size: thick, len: (l * 1.25) / thick, c: ROPE, a: 1, ax: s > 1e-4 ? ax[0] / s : 1, ay: s > 1e-4 ? ax[1] / s : 0, az: s > 1e-4 ? ax[2] / s : 0, ang: Math.atan2(s, u[1]), shape: 0 }); } }

  /** the piece of crown comes loose from what is left of him, turns over in the air and stays stuck in the ground, its stone towards you. gone = seconds since he began to go, bone = where he wore it */
  /** how it stands there: tipped forward by, turned by, how high */ protected readonly stuck: readonly [number, number, number] = [0.98, 0, 0.2];
  protected fell: { p: V; v: V; turn: number; tip: number; down: number } | null = null;
  protected leave(dt: number, m: Object3D, gone: number, bone: string, glow: Col) {
    if (gone < 0.42) { m.visible = false; return; } const you = add(mul(F, -1.25), mul(S, 0.55)), [TIP, round, high] = this.stuck; if (!this.fell) { const c = this.him?.a.sk.at(bone) ?? this.spot(this.d.boss, 0.9); this.fell = { p: c, v: add(mul(F, -0.55), [0, 2.1, 0]), turn: Math.atan2(you[0], you[2]) - 0.7 + round, tip: TIP - 6.6, down: -1 }; }
    const f = this.fell; if (f.down < 0) { f.v[1] -= 9.8 * dt; f.p = add(f.p, mul(f.v, dt)); f.tip = Math.min(f.tip + dt * 9.4, TIP + 0.25); f.turn += dt * 0.9; const y = height(f.p[0], f.p[2]) + high; if (f.p[1] < y) { f.p = [f.p[0], y, f.p[2]]; f.down = 0; if (!this.hush) { this.w.snd.play('dropd', { v: 0.8, x: f.p[0], z: f.p[2] }); this.w.snd.play('thud', { v: 0.35, r: 1.5, x: f.p[0], z: f.p[2] }); this.w.fx.dust([f.p[0], y - 0.14, f.p[2]], 5, 0.35, 1, [0, 0, 0], 0.25); this.w.fx.sparks(add(f.p, [0, 0.1, 0]), [0, 0.6, 0], 9, 2.4, GOLD); } } } else { f.down += dt; f.tip = damp(f.tip, TIP, 14, dt); f.turn = damp(f.turn, Math.atan2(you[0], you[2]), 9, dt); }
    m.visible = true; m.position.set(...f.p); m.rotation.set(f.tip + (f.down < 0 ? 0 : 0.12 * Math.exp(-f.down * 6) * Math.sin(f.down * 34)), f.turn, 0); this.w.fx.glows.show({ x: f.p[0], y: f.p[1] + 0.1, z: f.p[2], size: 0.9, a: 0.1 + 0.03 * Math.sin(this.t * 2.2), c: glow });
  }

  // ------------------------------------------------------------------ scenes
  private shots: [number, () => Cut][] = [];
  private next() { this.go(this.shots.shift()![1](), true); }
}
