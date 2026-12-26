/** Whoever came along, in the picture: their bodies and blades, what happens around them, and the same two as people of the valley before they join. The rules are in sim/mate.ts */
import * as THREE from 'three/webgpu';
import type { Actor } from '../anim/actor';
import { gripOf, makeActor, withTools } from '../anim/people';
import type { V } from '../anim/v3';
import { MATE_MOVES, MATES, TRICKS, type MateId } from '../content/mates';
import { jobOf } from '../content/poses/town';
import { BODIES, TALL, type Look } from '../content/look';
import { MOVES } from '../content/moves';
import type { Doing } from '../content/town';
import { Crowd, fitOf } from '../render/crowd';
import { Trail, type Col } from '../render/fx';
import { HeroBody } from '../render/heroes';
import { makeTint } from '../render/shade';
import type { Dressed } from '../render/townsfolk';
import { barley, height } from '../sim/field';
import type { Fellow } from '../sim/company';
import type { Ev } from '../sim/fight';
import type { Worn } from '../sim/gear';
import type { Mate } from '../sim/mate';
import { hyp, clamp, damp, TAU } from '../sim/math';

import { noBite, type Bite, type Show } from './show';
import { BARE, TOUCH, wayOf } from './touch';

const PALE: Col = [1, 0.96, 0.86], LINEN: Col = [0.86, 0.93, 1.08], SONG: Col = [0.72, 1.12, 0.86], CRACK: Col = [0.09, 0.065, 0.04];
/** the edge of a swing: old iron for him, something paler for her */
const EDGE: Record<MateId, Col> = { hob: [0.98, 0.9, 0.8], maud: [0.9, 0.96, 1.02], perrin: [0.94, 0.95, 0.9] };
/** how high they sound: when it hurts, and when it's too much */
const PITCH: Record<MateId, [number, number]> = { hob: [0.92, 0.88], maud: [1.3, 1.55], perrin: [1.12, 1.24] };
const AIR: Col = [0.85, 0.95, 1.08];
type One = { who: MateId; body: HeroBody; a: Actor | null; /** what they wear in the picture, and what they are about to */ on: string; want: string; busy: Promise<void> | null; made: string; trails: [Trail, Trail]; flash: number; bite: Bite; drawn: boolean; /** the ring on the ground under her apron */ ring: number; at: V; /** what they hold when they are at home, not in a fight */ things: THREE.Mesh[] };

export class Band {
  private all = new Map<MateId, One>(); private ball = new THREE.Sphere(); private view = new THREE.Frustum(); private m = new THREE.Matrix4();
  constructor(private w: Show) {}
  private one(who: MateId): One { let o = this.all.get(who); if (!o) { const { st } = this.w; o = { who, body: new HeroBody(st.wardrobe, st.world.scene), a: null, on: '', want: '', busy: null, made: '', trails: [new Trail(EDGE[who], 0.7, 0.13), new Trail(EDGE[who], 0.7, 0.12)], flash: 0, bite: noBite(), drawn: false, ring: -1, at: [0, 0, 0], things: [] }; this.all.set(who, o); } return o; }
  /** Their own clothes aren't dyed, and that takes a program the hero never needs. One piece like it is drawn behind the loading screen and hidden afterwards, so the picture doesn't stop when somebody joins */
  private spare: Crowd | null = null;
  async warm() { if (this.spare) return; const { st } = this.w, M = await st.wardrobe.model(`${BODIES[st.hero.look.body]!}_body`); this.spare = new Crowd(st.wardrobe.sh, withTools(M.rig), 1, [], fitOf(M)); st.world.scene.add(this.spare.add(M, undefined, makeTint(false, '#6b4a30', '#c99272'))); }
  try(on: boolean) { const C = this.spare; if (!C) return; if (on) C.put(this.w.hero.sk); C.flush(on ? 1 : 0); }
  /** the body somebody of yours is drawn with, for the pages where you look at them */
  body(who: MateId) { return this.one(who).body; }
  /** put on what they wear now. Fetches whatever is missing */
  private async put(who: MateId, look: Look, worn: Worn, key: string) { const o = this.one(who); if (o.want === key) { await o.busy; return o; } o.want = key; const work = o.body.wear(look, worn).then((ok) => { if (ok) { o.on = key; if (!o.drawn) o.body.crowd.flush(0); } }); /* whoever asks for the same thing meanwhile waits for it too */ o.busy = work.catch(() => {}); await work; return o; }
  private key(f: Fellow) { let s = f.plain ? 'own' : ''; const L = f.gear.worn; for (const k in L) { const i = L[k as keyof Worn]; s += i ? ` ${i.base}${i.rare}` : ' -'; } return s; }
  dress(f: Fellow) { return this.put(f.who, f.look, f.gear.worn, this.key(f)); }
  /** somebody has tried things on in between: look again at what they really wear */
  fresh() { for (const o of this.all.values()) o.want = o.made = ''; for (const f of this.w.g.company.beside) void this.dress(f); }
  /** everybody who comes along is there before the picture is */
  async ready() { await Promise.all(this.w.g.company.beside.map((f) => this.dress(f))); }
  /** somebody at home, doing what they do there */
  async folk(who: MateId, doing: Doing): Promise<Dressed> {
    const f = this.w.g.company.all[who], D = MATES[who], o = await (f ? this.dress(f) : this.put(who, { ...D.look, own: true }, { weapon: { id: 0, base: D.first.weapon, rare: 0, lvl: 1, q: 50, stats: [] } }, 'home')), job = jobOf(doing, D.look.body ? 'f' : 'm'), C = o.body.crowd;
    if (job.held.length && !o.things.length) { const T = await this.w.st.wardrobe.model('folk_tools'); for (const h of job.held) { const mesh = C.add(T, h.bone, null, h.at ? { ry: 0, t: h.at } : undefined, 'held'); C.parts(mesh, T, (r) => r === h.tool); mesh.visible = false; this.w.st.world.scene.add(mesh); o.things.push(mesh); } }
    return { crowd: C, job, cast: { body: D.look.body ? 'f' : 'm', clothes: '', face: '', skin: '', tall: TALL[D.look.tall], thigh: 0.1 }, rig: C.rig, home: (on) => { o.body.arms(!on); for (const m of o.things) m.visible = on; } };
  }
  /** where somebody's head is */
  /** one of their joints in the picture */
  joint(m: Mate, n: string): V | null { const o = this.all.get(m.who); return o?.drawn && o.a ? o.a.sk.at(n) : null; }
  head(m: Mate): V { const o = this.all.get(m.who); return o?.drawn && o.a ? o.a.sk.at('head') : [m.x, height(m.x, m.z) + 1.65, m.z]; }
  /** another region, or another game */
  clear() { for (const o of this.all.values()) { this.away(o); o.a = null; } }
  private away(o: One) { if (o.drawn) o.body.crowd.flush(0); o.drawn = false; o.ring = -1; for (const t of o.trails) { t.prev = null; this.w.fx.drop(t); } }

  frame(dt: number, k: number, all = false) {
    const w = this.w, g = w.g, st = w.st, h = g.hero, on = new Set<MateId>(); if (!g.mates.length) { for (const o of this.all.values()) if (o.drawn) this.away(o); return; } const cam = st.cam; this.view.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const m of g.mates) {
      const o = this.one(m.who), key = this.key(m.own); if (key !== o.want) void this.dress(m.own); if (!o.on) continue; on.add(m.who); const id = `${m.armId} ${o.body.look.own} ${m.id}`; if (o.body.arm !== m.armId) continue; if (id !== o.made || !o.a) { o.made = id; o.a = makeActor(MATES[m.who].body, o.body.crowd.rig, m.n * 3.1 + 1.7, TALL[o.body.look.tall] ?? 1, m.armId, o.body.look.own, m.who); o.a.stepped = (_s, p, v) => w.footfall(p, v, false); for (const t of o.trails) t.prev = null; }
      const fighting = g.foes.some((f) => f.awake && hyp(f.x - m.x, f.z - m.z) < 15), idle = m.up && !m.move && !fighting, eye: V = [w.heroP[0], w.heroP[1] + 1.5, w.heroP[2]], v = w.view(m, k, !m.up || m.move === 'lift' ? null : m.prey ? [m.prey.x, height(m.prey.x, m.prey.z) + 1.3, m.prey.z] : idle && (m.st % 9 < 5 || g.talking) && hyp(h.x - m.x, h.z - m.z) < 5 && hyp(m.vx, m.vz) < 0.3 ? eye : null); w.soften(v, o.bite, dt); v.calm = fighting || m.move || m.hurtT < 2.5 ? 0 : 1; if (v.move === 'downed') v.t = Math.min(v.t, 59); if (hyp(v.vx, v.vz) < 0.05) v.vx = v.vz = 0; o.at = [v.x, v.y, v.z];
      this.ball.center.set(v.x, v.y + 1, v.z); this.ball.radius = 2.6; if (!all && !o.drawn && !o.body.crowd.prime()) continue; if (!all && !this.view.intersectsSphere(this.ball)) { if (o.drawn) this.away(o); continue; }
      const C = o.body.crowd; o.a.skirt = C.skirt; o.a.update(dt, v, w.ground, w.wind); C.put(o.a.sk); o.flash = damp(o.flash, 0, 17, dt); C.fx.set([o.flash * w.set.flash, 0, 0, 1.3], 0); C.flush(1); const free = m.move === 'hornblow'; if (o.body.bare || free) o.body.arms(!free); for (const t of o.things) t.visible = false; o.drawn = true; if (m.state === 'down') st.marks.press(v.x, v.z, 0.5, 0.85, 0, 0, 0.06); else w.bend(v.x, v.z, m.vx, m.vz, 0.3, dt); this.blade(o, m, dt); this.shelter(o, m); if (o.a.sk.string && o.a.sk.on && m.up) w.strings.push(o.a.sk);
    }
    for (const o of this.all.values()) if (!on.has(o.who) && o.drawn) this.away(o);
  }
  private blade(o: One, m: Mate, dt: number) {
    const sk = o.a!.sk, G = gripOf(m.armId), d = m.move && m.up && !BARE.test(m.move) && m.move !== 'slap' ? MATE_MOVES[m.move] ?? MOVES[m.move] : undefined, on = !!d && d.hits.some((x) => m.mt > x.t0 - 0.075 && m.mt < x.t1 + (Math.abs(x.to - x.from) > 100 ? 0.04 : 0.012)), piv = sk.point('chest', [0, 1.42 * sk.size, 0]), [a, b] = o.trails, [g0, g1] = G.glow, big = TOUCH[m.armId].weight * (m.move === 'chop' ? 1.5 : 1); if (!m.up) { a.prev = b.prev = null; return; }
    for (const t of o.trails) { t.power = 0.5 + 0.28 * Math.min(1.6, big); t.life = 0.09 + 0.03 * big; } this.w.fx.track(a, piv, sk.tip(g0), sk.tip(g1), on, dt); if (G.two) this.w.fx.track(b, piv, sk.tipL(g0), sk.tipL(g1), on, dt); else if (G.ends) this.w.fx.track(b, piv, sk.tip(G.ends[0]), sk.tip(G.ends[1]), on, dt);
  }
  /** as long as she holds the apron up, everybody can see where it is safe */
  private shelter(o: One, m: Mate) {
    const L = this.w.fx.decals.list, id = -30 - m.n; if (o.ring >= 0 && L[o.ring]?.id === id) L[o.ring] = null; o.ring = -1; if (m.shield <= 0) return; const r = m.has('ward') ? 4 : TRICKS.apron.r, since = TRICKS.apron.secs - m.shield, a = clamp(since * 4) * clamp(m.shield * 1.6) * (0.46 + 0.06 * Math.sin(this.w.time * 2.6)); o.ring = this.w.fx.decals.arc(o.at[0], o.at[2], 0, Math.PI, r * (1 - 0.25 * Math.exp(-since * 9)), { kind: 3, life: 0.2, prog: 1, alpha: a, col: LINEN, id });
    if (Math.random() < 0.12) { const q = Math.random() * TAU, d = r * Math.sqrt(Math.random()), x = o.at[0] + Math.sin(q) * d, z = o.at[2] + Math.cos(q) * d; this.w.fx.glow([x, height(x, z) + 0.15, z], 0.09, 0.7, LINEN, 1.2, 0.7); }
  }

  // ------------------------------------------------------------------ what happens around them
  private of(id: number) { const m = this.w.g.mates.find((q) => q.id === id); return m ? { m, o: this.one(m.who) } : null; }
  /** the weapon type somebody of yours strikes with */
  arm(id: number) { return this.of(id)?.m.armId ?? 'axes'; }
  /** true if this was theirs */
  react(e: Ev): boolean {
    const w = this.w, fx = w.fx, S = w.snd, M = w.st.marks;
    switch (e.t) {
      case 'mateMove': {
        const q = this.of(e.id); if (!q) return true; const { m } = q, o = { x: e.x, z: e.z }, hob = m.who === 'hob', T = TOUCH[m.armId];
        if (e.move === 'chop') { S.play('leap', { ...o, v: 0.4, r: 1.05 }); S.play('grunt', { ...o, v: 0.34, r: 1, delay: 0.1 }); S.play(T.swing[0], { ...o, v: T.swing[1] * 0.8, r: T.swing[2] * 0.9, delay: Math.max(0, 0.32 - T.peak) }); } else if (e.move === 'holler') { S.play('hey', { ...o, v: 0.8, vary: 0.03, delay: 0.24 }); S.play('cloth', { ...o, v: 0.3 }); } else if (e.move === 'crossed') { S.play('clack', { ...o, v: 0.22, r: 1.5 }); S.play('cloth', { ...o, v: 0.25 }); }
        else if (e.move === 'tend') S.play('hum', { ...o, v: 0.6, vary: 0, delay: 0.1 }); else if (e.move === 'slap') S.play('cloth', { ...o, v: 0.4, r: 1.2, delay: 0.1 }); else if (e.move === 'apron') S.play('flap', { ...o, v: 0.7, delay: 0.18 }); else if (e.move === 'lift') S.play('cloth', { ...o, v: 0.35, r: 0.85 });
        else if (e.move === 'drawn') { S.play('draw', { ...o, v: 0.5, r: 0.82, vary: 0.02, delay: 0.1 }); S.play('cloth', { ...o, v: 0.25 }); } else if (e.move === 'loop') { S.play('cloth', { ...o, v: 0.3, r: 1.1 }); S.play('rustle', { ...o, v: 0.3, r: 1.2, delay: 0.24 }); } else if (e.move === 'pipe') S.play('cloth', { ...o, v: 0.2, r: 1.2 });
        else if (m.bow) S.play('draw', { ...o, v: 0.2, r: 1.1 });
        else { const hits = MOVES[e.move]?.hits ?? [], rate = Math.max(0.4, m.m.swing * 0.94), heavy = hits[0]?.force === 'heavy'; for (const x of hits) S.play(T.swing[0], { ...o, v: T.swing[1] * (heavy ? 0.6 : 0.5), r: T.swing[2] * (hob ? 0.96 : 1.04), delay: Math.max(0, x.t0 / rate - T.peak) }); } return true;
      }
      case 'mateLand': {
        const q = this.of(e.id); if (!q) return true; const { m } = q, s = Math.sin(e.face), c = Math.cos(e.face), d = MATE_MOVES[e.move] ?? MOVES[e.move], x = d?.hits.reduce((a, b) => (Math.abs((b.t0 + b.t1) / 2 - m.mt) < Math.abs((a.t0 + a.t1) / 2 - m.mt) ? b : a), d.hits[0]!); if (!x) return true; const T = TOUCH[m.armId];
        if (e.move === 'chop') { const px = e.x + s * 1.35, pz = e.z + c * 1.35, p = w.at(px, pz, 0.08), soft = w.soft(px, pz); M.press(px, pz, 1.3, 1, s * 0.3, c * 0.3, 0.2); M.slash(e.x, e.z, 0.5, 2.3, e.face - 0.5, e.face + 0.5, 1); fx.dust(p, 12, 0.7, 3.2, [s * 0.4, 0, c * 0.4], 0.42); fx.scraps(p, [s * 0.4, 0.7, c * 0.4], 16, soft ? 'grass' : 'stone', 4, 0.9, 3.2); if (barley(px, pz) > 0.4) fx.scraps(p, [0, 0.7, 0], 18, 'barley', 4, 1.1, 3.4); fx.decals.arc(px, pz, 0, Math.PI, 1, { kind: 2, life: 4, prog: 1, alpha: 0.6, col: CRACK, id: -8 }); w.roll(px, pz, 2.4, 0.28, 0.6, PALE); S.play('wall', { x: px, z: pz, v: 0.5, r: 1.05 }); S.play('crush', { x: px, z: pz, v: 0.35, r: 0.9 }); w.shake(0.22, [0, -1, 0], 0.1); return true; }
        if (e.move === 'slap') { w.mow(e.x, e.z, e.face, x.from, x.to, 1.4, 0); return true; } const way = wayOf(x); if (way === 'arc') w.mow(e.x, e.z, e.face, Math.max(-180, x.from), Math.min(180, x.to), x.range * 0.84, T.sharp); else if (way === 'lane') M.slash(e.x, e.z, 0.7, x.range * 0.9, e.face - 0.09, e.face + 0.09, T.sharp); else { const r = Math.max(0.9, x.range - 0.9), p = w.at(e.x + s * r, e.z + c * r, 0.08); M.press(p[0], p[2], 0.8, 0.9); fx.dust(p, 6, 0.5, 2.4, [s * 0.3, 0, c * 0.3], 0.36); fx.scraps(p, [s * 0.3, 0.6, c * 0.3], 7, w.soft(p[0], p[2]) ? 'grass' : 'stone', 3, 0.9, 2.4); S.play('wall', { x: p[0], z: p[2], v: 0.22, r: 1.35 }); w.shake(0.06, [0, -1, 0]); } return true;
      }
      case 'mateShot': {
        const q = this.of(e.id); if (!q) return true; const { m, o } = q, own = e.move === 'drawn', sk = o.a && o.drawn ? o.a.sk : null, tip: V = !sk ? w.at(e.x, e.z, 1.35) : sk.string ? [sk.nock[0] + sk.aim[0] * 0.8, sk.nock[1] + sk.aim[1] * 0.8, sk.nock[2] + sk.aim[2] * 0.8] : sk.tip(0.2); w.live.aim(e.shot, tip, e.x, e.z); if (!m.bow) { S.play(own ? 'fling' : TOUCH[m.armId].swing[0], { x: e.x, z: e.z, v: own ? 0.6 : 0.35, r: 1.1 }); return true; }
        S.play('loose', { x: e.x, z: e.z, v: own ? 0.9 : 0.4, r: own ? 0.8 : m.armId === 'longbow' ? 1.04 : 1.3, vary: 0.05 }); fx.ring(tip, own ? 1.7 : 0.6, own ? 0.8 : 0.4, own ? PALE : AIR, own ? 0.26 : 0.14); if (own) { fx.star(tip, 1.5, 1.4, PALE, 0.14, 0.4); fx.dust(w.at(e.x, e.z, 0.1), 7, 0.5, 2.4, [-e.dx, 0, -e.dz], 0.36); w.shake(0.09); } return true;
      }
      case 'mateHop': { const p = w.at(e.x, e.z, 0.1); S.play('dash', { v: 0.28, r: 1.15, x: e.x, z: e.z }); fx.dust(p, 5, 0.4, 2, [-e.dx, 0, -e.dz], 0.34); if (w.soft(e.x, e.z)) fx.scraps(p, [-e.dx * 0.6, 0.5, -e.dz * 0.6], 5, barley(e.x, e.z) > 0.5 ? 'barley' : 'grass', 2.6, 0.6, 1.8); return true; }
      case 'mateHurt': {
        const q = this.of(e.id); if (!q) return true; const { m, o } = q, at = { x: e.x, z: e.z }; o.a?.hit([e.dx, 0, e.dz], e.held ? 0.55 : e.heavy ? 1.4 : 0.85, m.face); const p = w.at(e.x - e.dx * 0.35, e.z - e.dz * 0.35, 1.2);
        if (e.held) { S.play('block', { ...at, v: 0.55, r: 1.12 }); fx.sparks(p, [-e.dx, 0.35, -e.dz], 12, 6); fx.star(p, 0.9, 1.1, [1, 0.97, 0.88], 0.1); w.shake(0.06); return true; } o.flash = 0.32; S.play('hurt', { ...at, v: e.heavy ? 0.6 : 0.42, r: PITCH[m.who][0] }); fx.sparks(p, [-e.dx, 0.3, -e.dz], e.heavy ? 8 : 4, 4.5); if (e.heavy) fx.dust(w.at(e.x, e.z, 0.1), 4, 0.4, 1.6, [e.dx, 0, e.dz], 0.3); return true;
      }
      case 'mateCast': {
        const q = this.of(e.id), at = { x: e.x, z: e.z }, mouth: V = q?.o.drawn && q.o.a ? q.o.a.sk.at('head') : w.at(e.x, e.z, 1.6);
        if (e.what === 'holler') { for (let i = 0; i < 3; i++) fx.ring(mouth, 1.1 + i * 0.9, 0.6 - i * 0.14, PALE, 0.2 + i * 0.08); w.roll(e.x, e.z, e.r * 1.08, 0.46, 0.85, PALE); M.blow(e.x, e.z, e.r, 0.75); fx.dust(w.at(e.x, e.z, 0.1), 8, 0.5, e.r * 0.8, [0, 0, 0], 0.3); w.shake(0.16); w.live.scare(e.x, e.z, 14); }
        else if (e.what === 'apron') { w.roll(e.x, e.z, e.r * 1.1, 0.4, 0.8, LINEN); M.blow(e.x, e.z, e.r, 0.6, 1.4); fx.ring(w.at(e.x, e.z, 1), 2.4, 0.5, LINEN, 0.3); }
        else if (e.what === 'pipe') { S.play('whistle', { ...at, v: 0.75, r: 1.22, vary: 0 }); for (let i = 0; i < 3; i++) fx.ring(mouth, 0.8 + i * 1.3, 0.5 - i * 0.1, AIR, 0.16 + i * 0.12); w.roll(e.x, e.z, e.r * 1.05, 0.55, 0.5, AIR); M.blow(e.x, e.z, e.r, 0.35); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, v = e.r * 1.5; fx.glows.add({ x: mouth[0], y: mouth[1], z: mouth[2], vx: Math.sin(a) * v, vy: 0.01, vz: Math.cos(a) * v, size: 0.05, a: 0.7, c: AIR, g: 0, drag: 1.5, spin: 0, life: 0.4, shape: 10 }); } w.live.scare(e.x, e.z, 16); }
        else if (e.what === 'ash') { const p = w.at(e.x, e.z, 0.8); S.play('flour', { ...at, v: 0.7, r: 1.1 }); S.play('cloth', { ...at, v: 0.4 }); fx.dust(p, 16, 0.9, e.r * 1.6, [0, 0.4, 0], 0.7, [0.66, 0.64, 0.6]); w.roll(e.x, e.z, e.r, 0.3, 0.5, PALE); }
        else if (e.what === 'bell') { S.play('bell', { ...at, v: 0.5, r: 1.6, vary: 0 }); w.roll(e.x, e.z, e.r, 0.35, 0.7, LINEN); fx.ring(mouth, 1.6, 0.6, LINEN, 0.25); }
        else if (e.tx !== undefined && e.tz !== undefined) { // four bars, and they arrive
          const p = w.at(e.tx, e.tz, 1), far = hyp(e.tx - mouth[0], e.tz - mouth[2]), T = 0.18 + far * 0.03; if (e.what === 'floor') S.play('hum', { ...at, v: 0.7, r: 0.84, vary: 0 }); if (far > 0.8) for (let i = 0; i < 12; i++) { const u = T * (0.8 + Math.random() * 0.45), y = Math.random() * 0.6 - 0.2; fx.glows.add({ x: mouth[0], y: mouth[1] - 0.05, z: mouth[2], vx: (p[0] - mouth[0] + (Math.random() - 0.5) * 0.6) / u, vy: (p[1] + y - mouth[1]) / u + 0.9, vz: (p[2] - mouth[2] + (Math.random() - 0.5) * 0.6) / u, size: 0.1 + Math.random() * 0.06, a: 1.3, c: i % 3 ? SONG : PALE, g: 1.8 / u, drag: 0, spin: 0, life: u, shape: 0 }); }
          fx.ring(p, 1.7, 0.45, SONG, 0.5); for (let i = 0; i < 9; i++) fx.glow([p[0] + (Math.random() - 0.5) * 0.7, p[1] - 0.8 + Math.random() * 0.8, p[2] + (Math.random() - 0.5) * 0.7], 0.12, 1.1, i % 3 ? SONG : PALE, 0.55 + Math.random() * 0.4, 1 + Math.random() * 0.8); if (e.to) S.play('heal', { x: e.tx, z: e.tz, v: 0.35, r: 1.12, vary: 0 });
        } return true;
      }
      case 'mateDown': { const p = w.at(e.x, e.z, 0.1); S.play('grunt', { x: e.x, z: e.z, v: 0.6, r: PITCH[e.who][1] }); S.play('fall', { x: e.x, z: e.z, v: 0.7, delay: 0.38 }); S.play('knell', { v: 0.16, r: 1.5, vary: 0 }); fx.dust(p, 7, 0.5, 1.8, [0, 0, 0], 0.34); w.slow = Math.max(w.slow, 0.12); w.shake(0.2); return true; }
      case 'mateUp': { const p = w.at(e.x, e.z, 0.9), own = e.by === 'self'; S.play('cloth', { x: e.x, z: e.z, v: 0.5, r: 0.9 }); S.play('heal', { x: e.x, z: e.z, v: own ? 0.3 : 0.6, r: 0.94, vary: 0 }); fx.ring(p, own ? 1.4 : 2.2, own ? 0.35 : 0.7, SONG, 0.4); if (!own) { w.roll(e.x, e.z, 1.9, 0.4, 0.7, SONG); fx.star(p, 1.1, 0.9, PALE, 0.16); for (let i = 0; i < 14; i++) fx.glow([p[0] + (Math.random() - 0.5) * 0.9, p[1] - 0.8 + Math.random(), p[2] + (Math.random() - 0.5) * 0.9], 0.13, 1.2, i % 3 ? SONG : PALE, 0.8, 1.3); } return true; }
      case 'joined': case 'company': S.play('finish', { v: 0.5, vary: 0 }); return true; case 'order': S.play('whistle', { v: 0.3, r: 0.8, vary: 0 }); return true; case 'say': return true;
    }
    return false;
  }
}
