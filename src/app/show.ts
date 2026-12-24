/** Turns the state and events of a fight into bodies, bent grass, sparks, sound and camera. Decides nothing about the rules. */
import * as THREE from 'three/webgpu';
import type { Actor, View } from '../anim/actor';
import { makeActor } from '../anim/people';
import { mad, type V } from '../anim/v3';
import type { Sound } from '../audio/audio';
import { BANNER, CHARGE, FOES, MOVES, RUSH } from '../content/moves';
import { barley, height, roadD, trackD } from '../sim/field';
import { type Body, type Ev, type Fight, type Foe } from '../sim/fight';
import { clamp, damp, lerp, ss, TAU, wrap } from '../sim/math';
import { Effects, Trail, type Col } from '../render/fx';
import { airborne } from '../render/post';
import type { Stage } from '../render/stage';
import type { Settings } from './settings';

const D = Math.PI / 180, BLUE: Col = [0.24, 0.42, 1.0], RED: Col = [1.0, 0.07, 0.025], STEEL: Col = [0.86, 0.93, 1.05];
type Folk = { a: Actor; trail: Trail; flash: number; gone: number; tele: number; row: number; landed: number; body: Foe };
export type Label = { x: number; y: number; z: number; text: string; age: number; vx: number; big: boolean; kind: 'hit' | 'back' | 'hurt' | 'heal' | 'guard' };

export class Show {
  hero: Actor; folk = new Map<number, Folk>(); fx: Effects; labels: Label[] = []; private trail = new Trail(STEEL, 1.2, 0.15); private flash = 0; private glint = 0; banner: THREE.Object3D; private bannerT = 9; private bannerRing = -1; private time = 0; heat = 0; private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private trauma = 0; private kick: V = [0, 0, 0]; private zoomKick = 0; private zoom = 1; gust = 0; private wind: V = [1.4, 0, 0.5]; private heroP: V = [0, 0, 0]; slow = 0; private started = false; private stepGap = 0;
  constructor(private st: Stage, private snd: Sound, private set: Settings, private g: Fight) {
    this.hero = makeActor('warden', st.kit.warden.rig); this.fx = new Effects(st.shade); if (st.q.ao) airborne(this.fx.group); st.world.scene.add(this.fx.group); this.hero.stepped = (_s, p, v) => this.footfall(p, v, true); this.banner = st.world.makeProp('banner'); this.banner.visible = false; st.world.scene.add(this.banner);
  }
  private ground = (x: number, z: number) => height(x, z);
  private soft(x: number, z: number) { return Math.min(roadD(x, z), trackD(x, z) + 0.3) > 1.5; }
  private footfall(p: V, v: number, hero: boolean) {
    const y = height(p[0], p[2]), grass = this.soft(p[0], p[2]); this.st.marks.press(p[0], p[2], 0.17, 0.85, 0, 0, hero ? 0.04 : 0.02); if (v > 1.5 && !grass) this.fx.dust([p[0], y, p[2]], v > 4 ? 2 : 1, 0.22 + v * 0.02, 0.5, [0, 0, 0], 0.26); if (hero && v > 4 && grass && Math.random() < 0.5) this.fx.scraps([p[0], y + 0.05, p[2]], [0, 0, 0], 2, 'grass', 0.8, 1, 1.3);
    if (hero) this.snd.play('step', { v: 0.12 + Math.min(v, 6) * 0.028, x: p[0], z: p[2], vary: 0.08 }); else if (this.stepGap <= 0) { this.stepGap = 0.035; this.snd.play('tread', { v: 0.12, x: p[0], z: p[2], vary: 0.1 }); }
  }
  private view(b: Body, k: number, look: V | null): View { const x = lerp(b.px, b.x, k), z = lerp(b.pz, b.z, k); return { x, y: height(x, z), z, vx: b.vx, vz: b.vz, face: b.pf + wrap(b.face - b.pf) * k, look, move: b.move, t: b.move ? lerp(Math.min(b.pt, b.mt), b.mt, k) : 0, seq: b.seq, frozen: b.stop > 0, fall: b.fall }; }

  /** k = how far between two rule steps this frame falls */
  frame(dt: number, k: number, aim: V, live: boolean) {
    const g = this.g, h = g.hero, st = this.st; this.time += dt; this.stepGap -= dt; this.gust = 0.5 + 0.5 * Math.sin(this.time * 0.57) * Math.sin(this.time * 0.31 + 1); this.wind = [0.9 + this.gust * 1.6, 0.1 * Math.sin(this.time * 3), 0.25 + this.gust * 0.6]; if (live) for (const e of g.ev) this.on(e); g.ev.length = 0;
    // the hero
    const v = this.view(h, k, h.dead ? null : [aim[0], aim[1] + 1.1, aim[2]]); if (h.move === 'heavy' && h.mt <= CHARGE.at + 1e-6 && h.charge > 0) { v.t = CHARGE.at + Math.sin(this.time * 41) * 0.0025 * h.charge; } this.heroP = [v.x, v.y, v.z]; this.hero.update(dt, v, this.ground, this.wind); const W = st.crowds.warden; this.hero.sk.write(W.palette, 0); this.flash = damp(this.flash, 0, 17, dt); W.fx.set([this.flash * this.set.flash, 0, 0, 1.38], 0); W.flush(1); this.bend(v.x, v.z, h.vx, h.vz, h.dead ? 0.5 : 0.3, dt); this.heroBlade(dt);
    // everyone else
    const rows = { harvester: 0, levy: 0 }, seen = new Set<number>(); let near = 0; const T = 2 / (1.5 + 0.46 * FOES.harvester.run);
    for (const f of g.foes) {
      seen.add(f.id); let q = this.folk.get(f.id); if (!q) { const a = makeActor(f.kind, st.kit[f.kind].rig, f.id * 0.7); q = { a, trail: new Trail([0.95, 0.88, 0.74], 0.5, 0.13), flash: 0, gone: 0, tele: -1, row: 0, landed: 0, body: f }; const fk = q; a.stepped = (_s, p, w) => this.footfall(p, w, false); this.folk.set(f.id, fk); }
      const w = this.view(f, k, f.state === 'work' ? null : [v.x, v.y + 1.4, v.z]); if (f.kind === 'harvester' && (f.state === 'stalk' || f.state === 'press')) w.phase = (this.time / T) % 1; if (Math.hypot(w.vx, w.vz) < 0.05) w.vx = w.vz = 0; q.a.update(dt, w, this.ground, this.wind); const C = st.crowds[f.kind], r = rows[f.kind]++; if (r >= C.max) continue; q.a.sk.write(C.palette, r * C.bones * 12); q.flash = damp(q.flash, 0, 15, dt); if (f.atkName === 'gone') q.gone = Math.min(1, q.gone + dt / 0.85); const angry = f.state === 'attack' && !f.hitDone ? 0.7 : f.state === 'work' ? 0 : 0.35; C.fx.set([q.flash * this.set.flash, q.gone, angry, 1], r * 4);
      const p = q.a.hips; if (f.alive && f.state !== 'down') this.bend(w.x, w.z, f.vx, f.vz, 0.3, dt); else if (p[1] - height(p[0], p[2]) < 0.5) { st.marks.press(p[0], p[2], 0.55, 0.9, 0, 0, 0.12); if (f.fall && q.landed !== f.fall.id) { q.landed = f.fall.id; const g: V = [p[0], height(p[0], p[2]) + 0.08, p[2]]; this.snd.play('fall', { v: 0.55, x: p[0], z: p[2], vary: 0.12 }); this.fx.dust(g, 5, 0.5, 1.7, [0, 0, 0], 0.32); if (this.soft(p[0], p[2])) this.fx.scraps(g, [0, 0.5, 0], 6, barley(p[0], p[2]) > 0.5 ? 'barley' : 'grass', 2, 1, 1.5); } } if (q.gone > 0 && q.gone < 0.9) this.unravel(q, dt); this.foeBlade(q, f, dt); this.telegraph(q, f); if (f.alive && f.state !== 'work' && Math.hypot(f.x - h.x, f.z - h.z) < 11) near++;
    }
    for (const [id, q] of this.folk) if (!seen.has(id)) { this.fx.drop(q.trail); if (q.tele >= 0) this.fade(q); this.folk.delete(id); } st.crowds.harvester.flush(rows.harvester); st.crowds.levy.flush(rows.levy); this.heat = damp(this.heat, h.dead ? 0 : clamp(near / 3), near ? 1.4 : 0.35, dt); this.standBanner(dt); this.fx.update(dt, this.wind[0], this.wind[2]); for (const l of this.labels) l.age += dt; this.labels = this.labels.filter((l) => l.age < 0.95); this.snd.hx = v.x; this.snd.hz = v.z; this.snd.beds(this.heat, this.gust); this.camera(dt, v, aim);
    st.post.hurt.value = damp(st.post.hurt.value, h.dead ? 0.5 : h.hp / h.max < 0.28 ? 0.2 + 0.07 * Math.sin(this.time * 5) : 0, 3.2, dt);
  }
  private bend(x: number, z: number, vx: number, vz: number, r: number, dt: number) { void dt; const s = Math.hypot(vx, vz); this.st.marks.press(x, z, r, 0.62 + Math.min(0.3, s * 0.05), vx * 0.16, vz * 0.16); if (s > 1.2 && barley(x, z) > 0.4 && Math.random() < 0.25) this.fx.scraps([x, height(x, z) + 0.8, z], [vx * 0.08, 0, vz * 0.08], 1, 'barley', 1.5, 1, 1); }

  // ---------- blades ----------
  private heroBlade(dt: number) {
    const h = this.g.hero, m = h.move, d = m ? MOVES[m] : undefined; let on = false; if (d) for (const x of d.hits) if (m !== 'chain3' && m !== 'rushEnd' && m !== 'banner' && h.mt > x.t0 - (m === 'judgement' ? 0.07 : 0.022) && h.mt < x.t1 + (m === 'judgement' || m === 'chain4' ? 0 : 0.035)) on = true; const sk = this.hero.sk, q = m === 'heavy' ? h.charge : m === 'judgement' ? 0.8 : 0; this.trail.power = 1.15 + q * 0.9; this.trail.life = 0.14 + q * 0.07; this.trail.col = q > 0.95 ? [0.72, 0.86, 1.3] : STEEL; if (!h.dead) this.fx.track(this.trail, sk.point('chest', [0, 1.42, 0]), sk.tip(0.22), sk.tip(1.02 + q * 0.12), on, dt);
    if (m === 'heavy' && h.charge > 0 && h.mt <= CHARGE.at + 1e-6) { this.glint -= dt; if (this.glint < 0) { this.glint = 0.07; const p = sk.tip(0.25 + Math.random() * 0.75); this.fx.star(p, 0.12 + h.charge * 0.3, 0.5 + h.charge, [0.75, 0.88, 1.2], 0.12); } }
  }
  private foeBlade(q: Folk, f: Foe, dt: number) { const a = f.atk, on = f.state === 'attack' && !!a && f.mt > a.at - 0.09 && f.mt < a.at + 0.07, tip = f.kind === 'harvester' ? 1.12 : 1.45; const sk = q.a.sk; if (!f.alive || f.state === 'down') { q.trail.prev = null; return; } this.fx.track(q.trail, sk.point('chest', [0, 1.42, 0]), sk.tip(tip - 0.45), sk.tip(tip), on, dt); }
  /** red on the ground always and only means: leave */
  private telegraph(q: Folk, f: Foe) {
    const a = f.atk, L = this.fx.decals.list; if (f.state === 'attack' && a && !f.hitDone) { if (q.tele >= 0 && L[q.tele]?.id === f.id) L[q.tele] = null; const p = clamp(f.mt / a.at), o = { kind: 0, life: 0.2, prog: p, alpha: Math.min(1, f.mt / 0.1) * (0.55 + 0.35 * p), col: RED, id: f.id }, fw = a.slide * 0.75 * (f.mt < a.at - 0.14 ? 1 : (a.at - f.mt) / 0.14), x = f.x + Math.sin(f.face) * fw * 0, z = f.z + Math.cos(f.face) * fw * 0; q.tele = a.arc ? this.fx.decals.arc(x, z, f.face, (a.arc / 2) * D, a.range + fw, o) : this.fx.decals.box(x, z, f.face, a.width!, a.range + fw, o); }
    else if (q.tele >= 0) this.fade(q);
  }
  private fade(q: Folk) { const d = this.fx.decals.list[q.tele]; if (d && d.id === q.body.id) { d.alpha *= q.body.hitDone ? 1 : 0.5; d.life = d.age + 0.09; } q.tele = -1; }
  private unravel(q: Folk, dt: number) { const n = dt * 95; for (let i = 0; i < n; i++) { const b = ['chest', 'spine1', 'pelvis', 'head', 'thighL', 'thighR', 'armL', 'armR', 'shinL', 'shinR'][Math.floor(Math.random() * 10)]!, p = q.a.sk.at(b); this.fx.scraps(p, [this.wind[0] * 0.3, 0.35, this.wind[2] * 0.3], 1, Math.random() < 0.42 ? 'petal' : 'straw', 1.4, 0.9, 1.5); } }

  // ---------- the standard ----------
  private standBanner(dt: number) {
    const b = this.g.banner, o = this.banner, L = this.fx.decals.list; if (b) { this.bannerT += dt; const e = ss(0, 0.09, this.bannerT); o.visible = true; const y = height(b.x, b.z); o.position.set(b.x, y - 0.25 + (1 - e) * 1.1, b.z); o.rotation.set(0, 0.35, Math.sin(this.bannerT * 26) * 0.09 * Math.exp(-this.bannerT * 7)); const d = L[this.bannerRing]; if (d && d.id === -7) { d.age = 0.01; d.alpha = Math.min(1, this.bannerT * 3) * clamp(b.t * 1.5) * (0.55 + 0.08 * Math.sin(this.time * 2.4)); } if (Math.random() < dt * 9) { const a = Math.random() * TAU, r = BANNER.radius * Math.sqrt(Math.random()), x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r; this.fx.glow([x, height(x, z) + 0.15, z], 0.1, 0.8, BLUE, 1.5, 0.7); } }
    else if (o.visible) { this.bannerT = Math.max(this.bannerT, 100) + dt; const e = this.bannerT - 100; o.position.y -= dt * 2.6 * e; if (e > 1.1) o.visible = false; const d = L[this.bannerRing]; if (d?.id === -7) d.life = 0; }
  }

  // ---------- events ----------
  private at(x: number, z: number, y = 1.1): V { return [x, height(x, z) + y, z]; }
  /** mow barley and grass along a swing */
  private mow(x: number, z: number, face: number, from: number, to: number, r: number, deep: number) {
    const m = this.st.marks; for (let i = 0; i < 9; i++) { const a = face + lerp(from, to, i / 8) * D, q = r * (0.55 + 0.4 * ((i * 0.37) % 1)), px = x + Math.sin(a) * q, pz = z + Math.cos(a) * q, dir: V = [Math.cos(a) * Math.sign(to - from), 0.2, -Math.sin(a) * Math.sign(to - from)]; if (barley(px, pz) > 0.5 && m.isCut(px, pz) < 0.4) this.fx.scraps(this.at(px, pz, 0.6), dir, 7, 'barley', 3.4, 0.7, 2); else if (this.soft(px, pz) && i % 2) this.fx.scraps(this.at(px, pz, 0.2), dir, 2, 'grass', 2.2, 0.6, 1.4); }
    m.slash(x, z, 0.35, r, face + from * D, face + to * D, deep);
  }
  private shake(k: number, dir: V = [0, 0, 0], push = 0) { this.trauma = Math.min(1, Math.max(this.trauma, k * this.set.shake) + k * 0.15 * this.set.shake); this.kick = mad(this.kick, dir, push * this.set.shake); }
  private say(l: Omit<Label, 'age' | 'vx'>) { if (this.set.numbers || l.kind === 'guard') this.labels.push({ ...l, age: 0, vx: (Math.random() - 0.5) * 0.9 }); }
  private on(e: Ev) {
    const g = this.g, h = g.hero, fx = this.fx, S = this.snd;
    switch (e.t) {
      case 'swing': if (e.move === 'chain3' || e.move === 'rushEnd') S.play('shove', { v: 0.6 }); else if (e.move === 'chain4') { S.play('heavy', { v: 0.55, delay: 0.07, r: 1.12 }); } else if (e.move.startsWith('chain')) S.play('swing', { v: 0.5, r: e.move === 'chain2' ? 1.08 : 1 }); else if (e.move === 'heavy') { S.play('charge', { v: 0.22, delay: 0.16, r: 0.8 / CHARGE.full, vary: 0 }); S.play('shove', { v: 0.25 }); } else if (e.move === 'judgement') { S.play('leap', { v: 0.8, delay: 0.12 }); this.zoomKick = 0.05; } else if (e.move === 'banner') S.play('shove', { v: 0.5, r: 0.8 }); break;
      case 'charged': { const p = this.hero.sk.tip(0.8); fx.star(p, 1.1, 2, [0.75, 0.88, 1.25], 0.2, 0.4); fx.ring(p, 0.7, 0.8, [0.6, 0.78, 1.2], 0.25); S.play('charged', { v: 0.5, vary: 0 }); break; }
      case 'land': {
        const s = Math.sin(h.face), c = Math.cos(h.face); if (e.move === 'chain1') this.mow(e.x, e.z, h.face, -78, 84, 2.2, 0.62); else if (e.move === 'chain2') this.mow(e.x, e.z, h.face, 84, -84, 2.2, 0.62); else if (e.move === 'heavy') { this.mow(e.x, e.z, h.face, -98, 100, 2.7 + e.charge * 0.5, 1); this.st.marks.press(e.x + s, e.z + c, 1.5, 0.7, s, c); S.play('heavy', { v: 0.7 + e.charge * 0.3, r: 1.05 - e.charge * 0.15 }); this.shake(0.12 + e.charge * 0.16, [s, 0, c], 0.1 + e.charge * 0.2); if (e.charge > 0.95) fx.dust(this.at(e.x + s, e.z + c, 0.1), 10, 0.6, 3.5, [s, 0, c], 0.4); }
        else if (e.move === 'chain4') { const x = e.x + s * 1.9, z = e.z + c * 1.9, p = this.at(x, z, 0.08); this.st.marks.press(x, z, 1.0, 1, s * 0.4, c * 0.4, 0.1); this.st.marks.slash(e.x, e.z, 0.6, 2.7, h.face - 0.22, h.face + 0.22, 1); fx.dust(p, 9, 0.55, 2.6, [s * 0.4, 0, c * 0.4], 0.42); fx.scraps(p, [s * 0.3, 0.6, c * 0.3], 14, this.soft(x, z) ? 'grass' : 'stone', 3.4, 0.9, 2.6); S.play('wall', { v: 0.4, r: 1.25, x, z }); this.shake(0.3, [s, -0.4, c], 0.18); }
        else if (e.move === 'judgement') { const x = e.x + s * 0.9, z = e.z + c * 0.9, p = this.at(x, z, 0.1), k = 0.7 + e.charge * 0.5; this.st.marks.press(x, z, 4.6, 1, 0, 0, 0.35); this.st.marks.slash(x, z, 0, 4.2, -3.14, 3.14, 0.9); fx.decals.arc(x, z, 0, Math.PI, 3.3 * k, { kind: 2, life: 9, prog: 1, alpha: 0.85, col: [0.09, 0.065, 0.04], id: -8 }); this.shock = fx.decals.arc(x, z, 0, Math.PI, 5.6, { kind: 1, life: 0.42, prog: 0, alpha: 1, col: [1, 0.95, 0.82], id: -9 }); fx.dust(p, 34, 1.1, 7.5, [0, 0, 0], 0.55); fx.scraps(p, [0, 0.8, 0], 36, 'stone', 5.5, 1.1, 5.5); fx.scraps(p, [0, 0.7, 0], 40, this.soft(x, z) ? 'grass' : 'chip', 6, 1.2, 5); if (barley(x, z) > 0.4) fx.scraps(p, [0, 0.7, 0], 60, 'barley', 6, 1.2, 5); fx.star(this.at(x, z, 0.5), 2.6, 1.3, [1, 0.93, 0.78], 0.16, 0.2); fx.sparks(p, [0, 1, 0], 26, 9); S.play('judge', { v: 1.15, vary: 0.02 }); this.shake(0.95, [0, -1, 0], 0.5); this.zoomKick = -0.09; this.st.post.flash.value = 0.09 * this.set.flash; }
        else if (e.move === 'rushEnd') { const p = this.at(e.x + s * 0.9, e.z + c * 0.9, 1.05); fx.dust(this.at(e.x + s, e.z + c, 0.1), 7, 0.5, 2.6, [s, 0, c], 0.4); fx.ring(p, 1.4, 0.5, [1, 0.96, 0.88], 0.2); this.shake(0.2, [s, 0, c], 0.2); } break; }
      case 'hit': {
        const heavy = e.force === 'heavy', d: V = [e.dx, 0.25, e.dz], y = heavy ? 1.15 : 1.2, p = this.at(e.x - e.dx * 0.18, e.z - e.dz * 0.18, y), q = this.folk.get(e.id), wait = e.order * 0.022; if (q) { q.flash = heavy ? 0.85 : 0.55; q.a.hit([e.dx, 0, e.dz], heavy ? 1.5 : e.force === 'medium' ? 1.25 : 0.85, q.body.face); } if (e.move === 'slam') { S.play('wall', { v: 0.9, x: e.x, z: e.z }); fx.dust(p, 9, 0.6, 2.4, d, 0.45); fx.scraps(p, d, 10, 'stone', 3, 1, 2); this.shake(0.4); }
        const n = heavy ? 26 : e.force === 'medium' ? 16 : 13; fx.scraps(p, d, n, 'straw', heavy ? 5.2 : 3.6, 0.7, heavy ? 3 : 2); fx.scraps(p, d, heavy ? 9 : 4, 'petal', heavy ? 3.6 : 2.6, 0.9, 2.2); if (e.kill) fx.scraps(p, d, 12, 'petal', 4, 1, 3); fx.star(p, e.move === 'judgement' ? 0.7 : heavy ? 1.15 : 0.66, heavy ? 1.3 : 0.95, [1, 0.95, 0.84], heavy ? 0.13 : 0.09); fx.sparks(p, d, heavy ? 12 : 5, heavy ? 8 : 5.5); if (heavy) fx.ring(p, 1.5, 0.55, [1, 0.95, 0.85], 0.22);
        const o = { x: e.x, z: e.z, delay: wait }; if (e.move === 'chain3' || e.move === 'rush' || e.move === 'rushEnd') S.play('bash', { ...o, v: 0.85 }); else if (heavy) S.play('crush', { ...o, v: e.move === 'judgement' ? 0.5 : 0.95 }); else if (e.move !== 'slam') S.play('cut', { ...o, v: 0.72 }); if (e.kill) S.play('stir', { ...o, v: 0.6, delay: wait + 0.1 });
        this.shake(heavy ? 0.3 : e.force === 'medium' ? 0.2 : 0.11, [e.dx, 0, e.dz], heavy ? 0.16 : 0.07); this.say({ x: e.x, y: height(e.x, e.z) + 1.95, z: e.z, text: String(e.dmg), big: heavy || e.kill, kind: e.back ? 'back' : 'hit' }); break; }
      case 'hurt': this.flash = 0.35; this.hero.hit([e.dx, 0, e.dz], e.heavy ? 1.5 : 0.9, h.face); S.play('hurt', { v: e.heavy ? 1 : 0.8 }); this.shake(e.heavy ? 0.55 : 0.34, [e.dx, 0, e.dz], e.heavy ? 0.4 : 0.22); this.st.post.hurt.value = Math.min(0.5, 0.18 + e.dmg / 190); fx.sparks(this.at(h.x - e.dx * 0.3, h.z - e.dz * 0.3, 1.2), [-e.dx, 0.3, -e.dz], e.heavy ? 14 : 8, 5); this.say({ x: h.x, y: height(h.x, h.z) + 2.1, z: h.z, text: String(e.dmg), big: e.heavy, kind: 'hurt' }); break;
      case 'block': { const p = this.at(e.x, e.z, 1.2), d: V = [-e.dx, 0.35, -e.dz]; this.hero.hit([e.dx, 0, e.dz], e.perfect ? 0.45 : 0.8, h.face); S.play(e.perfect ? 'perfect' : 'block', { v: e.perfect ? 0.85 : 0.8, vary: e.perfect ? 0 : 0.05 }); fx.sparks(p, d, e.perfect ? 34 : 14, e.perfect ? 10 : 6.5); fx.star(p, e.perfect ? 2.1 : 1, e.perfect ? 1.6 : 1.2, [1, 0.97, 0.88], e.perfect ? 0.2 : 0.1); if (e.perfect) { fx.ring(p, 3, 0.9, [0.75, 0.87, 1.25], 0.34); this.zoomKick = 0.045; } this.shake(e.perfect ? 0.4 : 0.26, [e.dx, 0, e.dz], 0.16); break; }
      case 'dash': { const p = this.at(e.x, e.z, 0.1); S.play('dash', { v: 0.6 }); fx.dust(p, 8, 0.5, 2.4, [-e.dx, 0, -e.dz], 0.42); if (this.soft(e.x, e.z)) fx.scraps(p, [-e.dx * 0.6, 0.5, -e.dz * 0.6], 8, 'grass', 3, 0.6, 2); this.kick = mad(this.kick, [e.dx, 0, e.dz], 0.12); break; }
      case 'rush': S.play('rush', { v: 0.85, r: 0.55 / RUSH.time }); this.zoomKick = 0.035; break;
      case 'banner': { this.bannerT = 0; const p = this.at(e.x, e.z, 0.1); this.bannerRing = fx.decals.arc(e.x, e.z, 0, Math.PI, BANNER.radius, { kind: 3, life: 1, prog: 1, alpha: 0, col: [0.16, 0.34, 1.0], id: -7 }); this.shock = fx.decals.arc(e.x, e.z, 0, Math.PI, 5, { kind: 1, life: 0.42, prog: 0, alpha: 0.9, col: [0.6, 0.75, 1.2], id: -9 }); fx.dust(p, 14, 0.7, 4.2, [0, 0, 0], 0.45); fx.scraps(p, [0, 0.6, 0], 14, 'grass', 4, 1, 3); this.st.marks.press(e.x, e.z, 2.6, 0.9); S.play('banner', { v: 1 }); this.shake(0.42, [0, -1, 0], 0.2); break; }
      case 'tele': { const heavy = FOES[e.kind].attacks[e.attack]!.heavy, f = g.foes.find((q) => q.id === e.id); if (f) S.play(heavy ? 'warn' : 'draw', { v: heavy ? 0.7 : 0.45, x: f.x, z: f.z, r: e.kind === 'levy' ? 0.92 : 1.05 }); break; }
      case 'foeSwing': { const f = g.foes.find((q) => q.id === e.id); S.play('reap', { v: 0.5, x: e.x, z: e.z, r: e.attack === 'thrust' ? 1.3 : 1 }); if (f && e.attack === 'reap') this.mow(e.x, e.z, f.face, -70, 74, 2.3, 0.7); if (f && e.attack === 'chop') { const x = e.x + Math.sin(f.face) * 1.7, z = e.z + Math.cos(f.face) * 1.7; fx.dust(this.at(x, z, 0.08), 6, 0.45, 1.9, [0, 0, 0], 0.4); fx.scraps(this.at(x, z, 0.08), [0, 0.5, 0], 7, this.soft(x, z) ? 'grass' : 'stone', 2.6, 1, 2); S.play('wall', { v: 0.35, r: 1.4, x, z }); if (!e.hit) this.shake(0.12); } break; }
      case 'notice': { const f = g.foes.find((q) => q.id === e.id); if (f) S.play('notice', { v: 0.55, x: f.x, z: f.z, vary: 0.16 }); break; }
      case 'burst': { const q = this.folk.get(e.id), p = q ? q.a.hips : this.at(e.x, e.z, 0.4); fx.scraps(p, [0, 0.5, 0], e.big ? 80 : 26, 'straw', e.big ? 6 : 2.4, 1, e.big ? 4 : 1.8); fx.scraps(p, [0, 0.6, 0], e.big ? 46 : 20, 'petal', e.big ? 5 : 2.2, 1.1, e.big ? 4.4 : 2.4); fx.dust(p, e.big ? 9 : 4, 0.7, 1.6, [0, 0, 0], 0.3, [0.95, 0.8, 0.5]); S.play('burst', { v: e.big ? 0.85 : 0.5, x: p[0], z: p[2] }); if (e.big && q) q.gone = 0.55; break; }
      case 'heal': fx.ring(this.at(h.x, h.z, 1), 1.6, 0.4, [0.7, 1, 0.75], 0.5); S.play('heal', { v: 0.7, vary: 0 }); this.say({ x: h.x, y: height(h.x, h.z) + 2.1, z: h.z, text: '', big: false, kind: 'heal' }); break;
      case 'denied': S.play('denied', { v: 0.4 }); break; case 'dead': S.play('down', { v: 1, vary: 0 }); this.slow = 0.9; this.shake(0.6); break; case 'wave': if (e.n > 0) S.play('bell', { v: 0.5, vary: 0 }); break; case 'cleared': S.play('done', { v: 0.6, vary: 0 }); break; case 'slam': case 'rise': case 'ko': break;
    }
  }
  private shock = -1;
  // ---------- camera ----------
  private camera(dt: number, v: View, aim: V) {
    const s = this.fx.decals.list[this.shock]; if (s && s.id === -9) s.prog = 1 - (1 - clamp(s.age / s.life)) ** 2.2; const st = this.st, h = this.g.hero, ax = clamp((aim[0] - v.x) * 0.16, -1.7, 1.7), az = clamp((aim[2] - v.z) * 0.16, -1.5, 1.5), lead = 0.16; const to = new THREE.Vector3(v.x + ax + h.vx * lead, damp(this.look.y, v.y + 0.85, 5, dt), v.z + az + h.vz * lead); if (!this.started) { this.look.copy(to); this.look.y = v.y + 0.85; this.started = true; } const e = 1 - Math.exp(-6.5 * dt); this.look.x += (to.x - this.look.x) * e; this.look.z += (to.z - this.look.z) * e; this.look.y = to.y;
    this.trauma = Math.max(0, this.trauma - dt * 2.1); const decay = Math.exp(-9 * dt); this.kick = [this.kick[0] * decay, this.kick[1] * decay, this.kick[2] * decay]; this.zoomKick *= Math.exp(-5 * dt); this.zoom = damp(this.zoom, this.set.zoom * (1 - h.charge * (h.move === 'heavy' ? 0.05 : 0)), 7, dt); const q = this.trauma ** 2, t = this.time * 31, n = (i: number) => Math.sin(t * (1 + i * 0.17) + i * 2.1) * 0.6 + Math.sin(t * 1.9 + i * 5.3) * 0.4; const k = this.zoom * (1 - this.zoomKick) * 15.4, up = 52.5 * D; const off = new THREE.Vector3(0, Math.sin(up) * k, Math.cos(up) * k); this.pos.copy(this.look).add(off); st.cam.position.set(this.pos.x + this.kick[0] + n(0) * q * 0.3, this.pos.y + this.kick[1] + n(1) * q * 0.26, this.pos.z + this.kick[2] + n(2) * q * 0.26); st.cam.lookAt(this.look.x + this.kick[0] * 0.8, this.look.y + this.kick[1] * 0.5, this.look.z + this.kick[2] * 0.8); st.cam.rotateZ(n(3) * q * 0.02); st.post.flash.value = damp(st.post.flash.value, 0, 14, dt);
  }
  /** draw every kind of thing once behind the loading screen, so nothing stutters the first time it appears in a fight */
  async warm() {
    const h = this.g.hero, p = this.at(h.x, h.z), o = { life: 9, prog: 0.5, alpha: 0.5, col: BLUE, id: -99 }; for (let n = 0; n < 3; n++) {
      this.frame(1 / 60, 1, [h.x + 2, 0, h.z + 2], false); const L = this.st.crowds.levy, a = makeActor('levy', this.st.kit.levy.rig, 1); a.update(1 / 60, { x: h.x + 2, y: p[1] - 1, z: h.z, vx: 0, vz: 0, face: 0, look: null, move: null, t: 0, seq: 0, frozen: false, fall: null }, this.ground, this.wind); a.sk.write(L.palette, 0); L.flush(1);
      this.banner.visible = true; this.banner.position.set(h.x - 2, p[1] - 1, h.z); this.fx.scraps(p, [0, 1, 0], 3, 'straw', 1); this.fx.dust(p, 2, 0.5, 1); this.fx.sparks(p, [0, 1, 0], 3, 4); this.fx.star(p, 1, 1, STEEL, 0.2); this.fx.ring(p, 1, 1, STEEL, 0.2); for (let k = 0; k < 4; k++) this.fx.decals.arc(h.x, h.z, 0, 1, 2, { ...o, kind: k }); this.trail.prev = null; for (let i = 0; i < 4; i++) this.fx.track(this.trail, p, [p[0] + Math.sin(i), p[1], p[2] + Math.cos(i)], [p[0] + 2 * Math.sin(i), p[1], p[2] + 2 * Math.cos(i)], true, 1 / 60); this.fx.update(1 / 60, 0, 0);
      this.st.render(this.focus(), 1 / 60); await new Promise((r) => requestAnimationFrame(r));
    } this.banner.visible = false; this.fx.clear(); this.trail.pts.length = 0; this.trail.prev = null;
  }
  snapCamera() { this.started = false; }
  focus() { return new THREE.Vector3(this.heroP[0], this.heroP[1] + 0.9, this.heroP[2] - 1.5); }
}
