/** Turns the state of a fight into bodies, bent grass, blades and camera. Decides nothing about the rules. What happens on single events is in events.ts. */
import * as THREE from 'three/webgpu';
import type { Actor, View } from '../anim/actor';
import { hides } from '../render/cover';
import { Beast, type BeastRig } from '../anim/beast';
import { gripOf, makeActor, type Kind } from '../anim/people';
import type { Hold, Skeleton } from '../anim/rig';
import { mad, type V } from '../anim/v3';
import type { Sound } from '../audio/audio';
import { Noises } from './noises';
import { SKILL_OF, SWING, UNDER } from '../content/abilities';
import { ARMS, type ArmId } from '../content/arms';
import { TALL, type Cls } from '../content/look';
import { REEVE } from '../content/duel';
import { GONE } from '../content/poses/crew';
import { SAT } from '../content/poses/road';
import { holdFor } from '../content/poses/trades';
import { BITE, FOES, HANDS, LINE, MOMENTUM, MOVES, type FoeKind } from '../content/moves';
import { CHARGE } from '../sim/brutes';
import type { Crowd } from '../render/crowd';
import { isBug, shell, type Shell } from './bugs';
import { barley, height, land, pondD, WATER, wornD } from '../sim/field';
import type { Body, Fight, Foe } from '../sim/fight';
import { hyp, clamp, damp, lerp, ss, TAU, wrap } from '../sim/math';
import { Effects, Trail, type Col } from '../render/fx';
import type { Stage } from '../render/stage';
import { react } from './events';
import { Lively } from './lively';
import { Band } from './mates';
import type { Road } from './road';
import type { Settings } from './settings';
import { Villagers } from './villagers';
import { BARE, LOOPS, TOUCH } from './touch';

const D = Math.PI / 180, RED: Col = [1.0, 0.07, 0.025]; export const STEEL: Col = [0.86, 0.93, 1.05], GILT: Col = [1.15, 0.86, 0.42], TEAL: Col = [0.35, 0.95, 0.85], EMBER: Col = [1.25, 0.5, 0.2];
/** the light a class makes: the edge of a swing, and the brighter version for big moments */
export const LIGHT: Record<Cls, { blade: Col; high: Col }> = { warden: { blade: STEEL, high: [0.72, 0.86, 1.3] }, cantor: { blade: [1.02, 0.95, 0.7], high: GILT }, reaver: { blade: [1.02, 0.9, 0.82], high: EMBER }, harrier: { blade: [0.96, 0.97, 1], high: [1.3, 1.02, 0.5] } };
/** when the maul is fast enough to leave a trail */
const HEW: Record<string, readonly number[]> = { ...Object.fromEntries(Object.entries(REEVE.moves).filter(([, m]) => m.dmg.length && m.on !== 'none').map(([k, m]) => [k, m.hits])), mow: [0.72, 1.92], mowall: [1.45], rope: [] };
/** how far the picture runs ahead while a blow bites, and which way it was going */ export type Bite = { lead: number; x: number; z: number; vx: number; vz: number };
export const noBite = (): Bite => ({ lead: 0, x: 0, z: 0, vx: 0, vz: 0 });
/** the tip of what an animal hits with, seen from its head */
const HORNS: Partial<Record<FoeKind, V>> = { stag: [0.42, 0.62, 0.1], twelve: [0.62, 0.9, 0.12], boar: [0.12, -0.02, 0.32], gaffer: [0.2, -0.02, 0.52] };
/** animals are drawn larger than life, or from up here nobody would see their teeth */
const GROWN = { hound: 1.24, boar: 1.3, stag: 1.12, gaffer: 1.85, twelve: 1.28 };
/** what an animal is up to, for those who move it */
const HOW = { state: '' as string, look: false }, how = (f: Foe) => { HOW.state = f.state === 'dizzy' ? 'stagger' : f.state; HOW.look = f.awake; return HOW; };
export type Folk = { a: Actor; trail: Trail; flash: number; gone: number; tele: number; row: number; landed: number; body: Foe; far: boolean };
export type Label = { x: number; y: number; z: number; text: string; age: number; up?: number; vx: number; big: boolean; kind: 'hit' | 'crit' | 'back' | 'hurt' | 'heal' | 'guard' | 'ours' };
const TIP: Record<FoeKind, [number, number]> = { harvester: [1.12, 0.45], levy: [1.45, 0.45], birdscarer: [0.5, 0.3], binder: [0.4, 0.2], thresher: [1.1, 0.5], sackman: [0.8, 0.45], scarecrow: [1.4, 0.45], beadle: [1.7, 0.6], miller: [0.95, 0.5], beetle: [0, 0], queen: [0, 0], reeve: [1.62, 0.7], hound: [0, 0], boar: [0, 0], stag: [0, 0], gaffer: [0, 0], twelve: [0, 0], beater: [0.9, 0.45], poacher: [0.5, 0.3], berner: [2.6, 1.2], thrale: [0.4, 0.3], huntmaster: [1.6, 0.5] };
/** the ground feels these when they walk: how loud, and how deep it sounds */
const TREAD: Partial<Record<FoeKind, [v: number, r: number]>> = { thresher: [0.4, 1], reeve: [0.4, 0.84], beadle: [0.2, 1.2], miller: [0.4, 0.94], queen: [0.34, 0.8], boar: [0.12, 1.3], stag: [0.1, 1.4], gaffer: [0.42, 0.86], twelve: [0.3, 1.1] };

/** live = blows shake it and flashes reach it, as in a duel */
export type Shot = { from: V; at: V; fov: number; live?: boolean; /** how much of what isn't `focus` metres away is out of focus */ soft?: number; focus?: number };
export class Show {
  /** the Huntmaster: how high up he stands, and what he has in his hands (standbout.ts) */ lift = 0; arms: ((a: Actor, move: string | null, t: number) => void) | null = null; private raised = (x: number, z: number) => height(x, z) + this.lift;
  /** whoever has an arrow on the string in this picture. Drawn in hart.ts */ strings: Skeleton[] = [];
  hero!: Actor; cls: Cls = 'warden'; /** the weapon type in the picture */ arm: ArmId = 'shield'; folk = new Map<number, Folk>(); fx: Effects; live: Lively; private noises: Noises; /** the people of the town */ town: Villagers; /** whoever came along */ band: Band; labels: Label[] = []; private trail = new Trail(STEEL, 1.2, 0.15); private trail2 = new Trail(STEEL, 1.2, 0.12); flash = 0; private bite = noBite(); private glint = 0; time = 0; heat = 0; private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private trauma = 0; private kick: V = [0, 0, 0]; zoomKick = 0; private zoom = 1; gust = 0; wind: V = [1.4, 0, 0.5]; heroP: V = [0, 0, 0]; slow = 0; private started = false; private stepGap = 0; /** a held blow was let go: which one was already heard */ private heard = -1; private hum: (() => void) | void = undefined; private beat = 0; private ease = 0; shock = -1; /** camera for the title and the creation page */ stageCam: Shot | null = null; /** a duel: what it draws every frame after everybody has moved, and the place the shadows are sharpest at */ extra: ((dt: number, k: number) => void) | null = null; pin: V | null = null; /** the way here: what app/road.ts draws, and how high above the ground you lie meanwhile */ ride: Road | null = null; rise = 0; private high = (x: number, z: number) => height(x, z) + this.rise; /** a close look at somebody: the camera glides there and back */ close: Shot | null = null; private there: Shot | null = null; private went = 0;
  constructor(readonly st: Stage, readonly snd: Sound, readonly set: Settings, public g: Fight) { this.fx = new Effects(st.shade); st.world.scene.add(this.fx.group); this.live = new Lively(this); this.noises = new Noises(snd); this.town = new Villagers(this); this.band = new Band(this); this.dress(); }
  /** a new hero stepped in, or the old one changed clothes */
  dress() { if (this.working) { this.working = false; this.own = null; this.put(); } const L = this.st.hero.look; this.cls = L.cls; this.arm = this.st.hero.arm; this.hero = makeActor(L.cls, this.st.hero.crowd.rig, 0, TALL[L.tall] ?? 1, this.arm, L.own); this.hero.skirt = this.st.hero.crowd.skirt; if (this.st.hero.bow) this.hero.sk.string?.set(this.st.hero.bow); this.hero.stepped = (_s, p, v) => this.footfall(p, v, true); this.trail.prev = this.trail2.prev = null; }
  /** forget everything about the last fight */
  begin(g: Fight) { this.g = g; for (const q of this.folk.values()) this.fx.drop(q.trail); this.folk.clear(); this.fx.clear(); this.labels = []; this.live.reset(); this.town.clear(); this.band.clear(); this.started = false; this.heat = 0; this.dress(); }
  ground = (x: number, z: number) => height(x, z);
  soft(x: number, z: number) { return wornD(x, z) > 1.5; }
  footfall(p: V, v: number, hero: boolean) {
    const y = height(p[0], p[2]), grass = this.soft(p[0], p[2]); this.st.marks.press(p[0], p[2], 0.17, 0.85, 0, 0, hero ? 0.04 : 0.02); if (v > 1.5 && !grass) this.fx.dust([p[0], y, p[2]], v > 4 ? 2 : 1, 0.22 + v * 0.02, 0.5, [0, 0, 0], 0.26); if (hero && v > 4 && grass && Math.random() < 0.5) this.fx.scraps([p[0], y + 0.05, p[2]], [0, 0, 0], 2, 'grass', 0.8, 1, 1.3);
    if (hero) this.snd.play('step', { v: (0.12 + Math.min(v, 6) * 0.028) * (this.cls === 'warden' ? 1 : 0.7), r: this.cls === 'warden' ? 1 : this.cls === 'cantor' ? 1.15 : 1.08, x: p[0], z: p[2], vary: 0.08 }); else if (this.stepGap <= 0) { this.stepGap = 0.035; this.snd.play('tread', { v: 0.12, x: p[0], z: p[2], vary: 0.1 }); }
  }
  view(b: Body, k: number, look: V | null): View { const x = lerp(b.px, b.x, k), z = lerp(b.pz, b.z, k); return { x, y: height(x, z), z, vx: b.vx, vz: b.vz, face: b.pf + wrap(b.face - b.pf) * k, look, move: b.move, t: b.move ? lerp(Math.min(b.pt, b.mt), b.mt, k) : 0, seq: b.seq, frozen: b.stop > 0, fall: b.fall }; }
  /** whoever is hit stands still for a moment. Whoever strikes only slows down, see BITE: the picture runs a few hundredths of a second ahead of the rules and lets them catch up */
  soften(v: View, s: Bite, dt: number) { const held = v.frozen; v.frozen = false; if (held) s.lead += dt * BITE; else { if (dt > 0) { s.vx = (v.x - s.x) / dt; s.vz = (v.z - s.z) / dt; if (hyp(s.vx, s.vz) > 14) s.vx = s.vz = 0; } s.lead = s.lead < 1e-4 ? 0 : damp(s.lead, 0, 16, dt); } s.x = v.x; s.z = v.z; if (!s.lead) return; v.x += s.vx * s.lead; v.z += s.vz * s.lead; if (v.move) v.t += s.lead; }

  /** k = how far between two rule steps this frame falls */
  frame(dt: number, k: number, aim: V, live: boolean) {
    const g = this.g, h = g.hero, st = this.st; this.time += dt; this.stepGap -= dt; this.gust = 0.5 + 0.5 * Math.sin(this.time * 0.57) * Math.sin(this.time * 0.31 + 1); this.wind = [0.9 + this.gust * 1.6, 0.1 * Math.sin(this.time * 3), 0.25 + this.gust * 0.6]; if (live) for (const e of g.ev) react(this, e); g.ev.length = 0;
    // the hero
    const v = this.view(h, k, h.dead || h.move === 'doze' || h.move === 'flat' || h.move === 'perch' ? null : [aim[0], aim[1] + 1.1, aim[2]]), hold = this.holding(); this.soften(v, this.bite, dt); if (hold) v.t = hold + Math.sin(this.time * 41) * 0.0025 * (h.move === 'under' ? 0.6 : h.charge); if (v.move === 'perch' && v.t > SAT.from) v.t = SAT.from + ((v.t - SAT.from) % SAT.round); if (v.move && v.move in LOOPS) v.t %= this.hero.set.clips[v.move]?.dur ?? 9; v.rate = h.rate; this.listen(dt); const fighting = g.foes.some((f) => f.awake && hyp(f.x - h.x, f.z - h.z) < 18); v.calm = fighting || h.aimT < 2.2 || h.lastHit < 3 ? 0 : 1; if (v.calm && hyp(h.vx, h.vz) > 0.5) v.look = null; this.ease = v.calm;
    this.strings.length = 0; this.heroP = [v.x, v.y, v.z]; st.world.clock(g.clock); st.world.glows(v.x, v.y, v.z); st.U.body.value.set(v.x, v.y + 1, v.z); this.busy(h.move); if (this.working) { const u = this.live.country.mind(v.move, dt); if (u !== null) v.t = u; } this.hero.sk.armed = this.working || !st.hero.bare; if (this.arm === 'star') { const m = h.move ?? ''; this.long = damp(this.long, m === 'whirl' ? (h.m.powers.has('longer') ? 4 : 2.9) : /^fling/.test(m) ? 2.6 : /^star/.test(m) ? 1.8 : 1, m ? 9 : 5, dt); for (const c of this.hero.cloth) if (c.prefix === 'flail') c.out = this.long; } if (this.rise) v.y += this.rise; this.hero.update(dt, v, this.rise ? this.high : this.ground, this.wind); const W = st.hero.crowd; W.put(this.hero.sk); this.flash = damp(this.flash, 0, 17, dt); W.fx.set([this.flash * this.set.flash, 0, 0, 1.3], 0); W.flush(1); if (st.hero.bare) st.hero.arms(false); this.bend(v.x, v.z, h.vx, h.vz, h.dead ? 0.5 : 0.3, dt); this.heroBlade(dt);
    // everyone else
    const rows = {} as Record<FoeKind, number>, seen = new Set<number>(); let near = 0; const T = 2 / (1.5 + 0.46 * FOES.harvester.run);
    for (const f of st.there ? g.foes : []) { if (f.straw) continue;
      const d = hyp(f.x - v.x, f.z - v.z - 3); let q = this.folk.get(f.id); if (d > (q && !q.far ? 31 : 28)) { if (q) q.far = true; if (!q || d > 60) continue; }
      seen.add(f.id); if (!q) { const bug = isBug(f), big = TREAD[f.kind], a = bug ? shell(f) : f.def.beast ? (new Beast(st.rigs[f.kind] as unknown as BeastRig, f.def.beast, f.id * 0.7, GROWN[f.kind as keyof typeof GROWN] * (f.named ? 1.22 : big && f.def.elite ? 1 : 0.95 + ((f.id * 0.377) % 1) * 0.1)) as unknown as Actor) : makeActor(f.kind as Kind, st.rigs[f.kind], f.id * 0.7, f.named ? 1.13 : big ? 1 : 0.96 + ((f.id * 0.377) % 1) * 0.08); if (!bug) a.skirt = st.crowds[f.kind].skirt; q = { a, trail: new Trail(big ? [1.05, 0.88, 0.6] : [0.95, 0.88, 0.74], f.kind === 'reeve' ? 0.8 : 0.5, f.kind === 'reeve' ? 0.17 : 0.13), flash: 0, gone: 0, tele: -1, row: 0, landed: 0, body: f, far: false }; const fk = q; a.stepped = (_s, p, w) => { this.footfall(p, w, false); if (big) { this.shake(big[0] * 0.12); this.snd.play('stomp', { v: big[0], r: big[1], x: p[0], z: p[2] }); } }; this.folk.set(f.id, fk); }
      if (d > 31) continue; if (f.under && !isBug(f)) { q.far = true; q.trail.prev = null; continue; } q.far = false; const w = this.view(f, k, f.state === 'work' || f.state === 'home' || f.state === 'dizzy' || f.state === 'sleep' ? null : [v.x, v.y + 1.4, v.z]); if (f.kind === 'harvester' && (f.state === 'stalk' || f.state === 'press')) w.phase = (this.time / T) % 1; if (hyp(w.vx, w.vz) < 0.05) w.vx = w.vz = 0; w.calm = (f.kind === 'sackman' && f.sack <= 0) || f.bare ? 1 : 0; if (f.def.beast) (q.a as unknown as Beast).update(dt, w, this.ground, this.wind, how(f)); else if (f.kind === 'huntmaster') { this.arms?.(q.a, w.move, w.t); w.y += this.lift; q.a.update(dt, w, this.lift ? this.raised : this.ground, this.wind); } else q.a.update(dt, w, this.ground, this.wind); if (q.a.sk.string && q.a.sk.on && f.alive) { q.a.sk.lit = f.atk?.flies === 'pitch'; this.strings.push(q.a.sk); } if (isBug(f)) { this.vermin(q, f, w, dt); if (f.awake && hyp(f.x - h.x, f.z - h.z) < 14) near += f.def.elite ? 4 : 0.6; continue; } const C = st.crowds[f.kind], r = (rows[f.kind] ??= 0); rows[f.kind]++; if (r >= C.max) continue; q.a.sk.write(C.palette, r * C.bones * 12); if (GONE[f.kind]) this.hang(C, r, f.kind === 'miller' ? !f.bare : f.sack > 0, GONE[f.kind]!); q.flash = damp(q.flash, 0, 15, dt); if (f.atkName === 'gone') q.gone = Math.min(1, q.gone + dt / 0.85);
      const angry = f.mad > 0 ? 1 : f.state === 'attack' && !f.hitDone ? 0.7 : f.state === 'work' || f.state === 'dizzy' || f.state === 'sleep' ? 0 : 0.35, binds = f.move === 'bind' ? 0.8 : 0; C.fx.set([q.flash * this.set.flash * (f.kind === 'reeve' ? 0.4 : 1), q.gone, Math.max(angry, binds), /* dark fur in the shade of a wood needs its edges */ f.def.beast ? 1.55 : 1], r * 4);
      const p = q.a.hips, big = f.def.elite ? 1.7 : 1; if (this.lift > 0.3 && f.kind === 'huntmaster') { /* up in a tree */ } else if (f.alive && f.state !== 'down') this.bend(w.x, w.z, f.vx, f.vz, 0.3 * big, dt); else if (p[1] - height(p[0], p[2]) < 0.5) { st.marks.press(p[0], p[2], 0.55 * big, 0.9, 0, 0, 0.12); if (f.fall && q.landed !== f.fall.id) { q.landed = f.fall.id; const g: V = [p[0], height(p[0], p[2]) + 0.08, p[2]]; this.snd.play('fall', { v: 0.55 * big, x: p[0], z: p[2], vary: 0.12 }); if (big > 1) this.shake(0.5); this.fx.dust(g, 5 * big, 0.5 * big, 1.7, [0, 0, 0], 0.32); if (this.soft(p[0], p[2])) this.fx.scraps(g, [0, 0.5, 0], 6, barley(p[0], p[2]) > 0.5 ? 'barley' : 'grass', 2, 1, 1.5); } } if (q.gone > 0 && q.gone < 0.9) this.unravel(q, dt); this.foeBlade(q, f, dt); this.telegraph(q, f); if (f.awake && hyp(f.x - h.x, f.z - h.z) < 14) near += f.def.elite ? 4 : 1;
    }
    for (const [id, q] of this.folk) if (!seen.has(id)) { this.fx.drop(q.trail); if (q.tele >= 0) this.fade(q); this.folk.delete(id); } if (this.live.button.frame(dt, rows.hound ?? 0)) rows.hound = (rows.hound ?? 0) + 1; for (const n in st.crowds) st.crowds[n as FoeKind].flush(rows[n as FoeKind] ?? 0); this.town.frame(dt, k, this.heroP, this.warming); this.band.frame(dt, k, this.warming); this.heat = damp(this.heat, h.dead ? 0 : clamp(near / 3), near ? 1.4 : 0.35, dt); this.live.frame(dt, k); this.extra?.(dt, k); this.fx.update(dt, this.wind[0], this.wind[2]); for (const l of this.labels) l.age += dt; this.labels = this.labels.filter((l) => l.age < 0.95); this.snd.hx = v.x; this.snd.hz = v.z; const tune = g.folk.find((q) => q.doing === 'lute'); this.snd.beds(this.heat, this.gust, pondD(v.x, v.z), land.id === 'sett' ? 'sett' : land.deep ? 'vault' : land.inside ? 'inn' : land.peace ? 'town' : land.id === 'wood' || land.id === 'stand' ? 'wood' : 'field', tune ? hyp(tune.x - v.x, tune.z - v.z) : 99, st.world.dark, !!g.hunt.chase); this.noises.frame(dt, land.id, g.clock, this.gust, this.heat, g.packs); this.camera(dt, v, aim);
    const low = h.hp / h.max < 0.28 && !h.dead; st.post.hurt.value = this.stageCam && !this.stageCam.live ? 0 : damp(st.post.hurt.value, h.dead ? 0.5 : low ? 0.2 + 0.07 * Math.sin(this.time * 5) : 0, 3.2, dt);
  }
  /** what somebody has in front of them only as long as they have it: its bone goes with the hand, or has no size at all */
  private hang(C: Crowd, r: number, full: boolean, H: { full: string; empty?: string }) { const I = C.rig.index, P = C.palette, o = r * C.bones * 12, g = o + I.gripR! * 12, put = (n: string | undefined, on: boolean) => { if (!n) return; const b = o + I[n]! * 12; if (on) P.copyWithin(b, g, g + 12); else P.fill(0, b, b + 12); }; put(H.full, full); put(H.empty, !full); }
  /** beetles and the Old Queen: what everybody else gets from the loop above. They are drawn with the loose parts, see bugs() */
  private vermin(q: Folk, f: Foe, w: View, dt: number) {
    const p = q.a.hips, Q = f.kind === 'queen', k = Q ? 2.6 : 0.6; q.flash = damp(q.flash, 0, 15, dt); if (f.atkName === 'gone') q.gone = Math.min(1, q.gone + dt / (Q ? 1.6 : 0.5)); if (!f.under) { if (f.alive) this.bend(w.x, w.z, f.vx, f.vz, 0.3 * k, dt); if (Q && !f.alive && q.landed !== f.id) { q.landed = f.id; this.snd.play('fall', { v: 1, r: 0.6, x: p[0], z: p[2] }); this.shake(0.6); this.fx.dust([p[0], height(p[0], p[2]) + 0.1, p[2]], 16, 1, 3.4, [0, 0, 0], 0.4); } } else this.heave(f, dt);
    if (q.gone > 0 && q.gone < 0.9) for (let i = 0; i < (Q ? 7 : 1); i++) { const a = Math.random() * TAU, r = k * Math.random() * 0.6; this.fx.scraps([p[0] + Math.sin(a) * r, p[1] + Math.random() * k * 0.4, p[2] + Math.cos(a) * r], [0, 0.5, 0], 1, Math.random() < 0.5 ? 'chip' : 'petal', 1.6, 1, 1.6); } this.telegraph(q, f);
    if (!Q && f.alive && hyp(f.vx, f.vz) > 1.5 && (this.crawl -= dt) < 0) { this.crawl = 0.16; this.snd.play('scuttle', { v: 0.2, x: p[0], z: p[2], vary: 0.2 }); }
  }
  private crawl = 0; private moles = 0;
  /** earth that moves by itself */
  private heave(f: Foe, dt: number) { const y = height(f.x, f.z), p: V = [f.x, y + 0.05, f.z]; if ((this.moles -= dt) > 0) return; this.moles = 0.045; this.fx.scraps(p, [0, 0.7, 0], 4, 'stone', 2.6, 1.6, 2.4); this.fx.dust(p, 2, 0.8, 1.6, [0, 0, 0], 0.4); this.st.marks.press(f.x, f.z, 1.2, 0.9); this.shake(0.07); }
  /** put the parts of every beetle in the picture. The loose parts are gathered anew every frame, so this happens while they are */
  bugs() { for (const q of this.folk.values()) if (isBug(q.body) && !q.far) { const f = q.body; if (f.under) this.st.world.loose.put('mound', f.x, height(f.x, f.z) - 0.02, f.z, f.face, 0, 0, 1.7); if (!f.under || f.mt > 4) (q.a as unknown as Shell).draw(this, q.flash * this.set.flash, q.gone, f.state === 'attack' && !f.hitDone ? 1 : 0); } }
  /** the hands have a tool in them, or nothing: the weapon is away, and they close differently */ working = false; private own: Hold | null = null;
  private busy(m: string | null) { const blow = m === 'hornblow', on = !!m && (blow || HANDS.has(m)); if (on !== this.working) { this.working = on; if (on) this.own = this.hero.sk.hold; else if (this.own) this.hero.sk.hold = this.own; this.put(); } if (on && !blow) this.hero.sk.hold = holdFor(m!); }
  private put() { this.st.hero.arms(!this.stowed && !this.working); }
  bend(x: number, z: number, vx: number, vz: number, r: number, dt: number) { void dt; const s = hyp(vx, vz); this.st.marks.press(x, z, r, 0.62 + Math.min(0.3, s * 0.05), vx * 0.16, vz * 0.16); if (s > 1.2 && barley(x, z) > 0.4 && Math.random() < 0.25) this.fx.scraps([x, height(x, z) + 0.8, z], [vx * 0.08, 0, vz * 0.08], 1, 'barley', 1.5, 1, 1); }

  // ---------- blades ----------
  /** the moment a held blow is standing still at, or 0 */
  private holding() { const h = this.g.hero, m = h.move, at = !m ? 0 : m === h.arm.heavy ? h.arm.load?.at ?? 0 : m === 'under' ? UNDER.at : m === 'swing' ? SWING.at : 0; return at && Math.abs(h.mt - at) < 1e-6 && (h.charge > 0 || m === 'under') ? at : 0; }
  /** sounds that depend on how long something is held: the whoosh when it is let go, one more round of a spin */
  private listen(dt: number) {
    const h = this.g.hero, m = h.move, T = TOUCH[h.armId], at = !m ? 0 : m === h.arm.heavy ? h.arm.load?.at ?? 0 : m === 'swing' ? SWING.at : 0, o = { x: this.heroP[0], z: this.heroP[2] }; if (at && this.heard !== h.seq && h.mt > at + 1e-5) { this.heard = h.seq; const q = h.charge, x = MOVES[m!]?.hits[0]; if (m === 'swing') this.snd.play('wide', { ...o, v: 0.7 + q * 0.4, r: 1.7 - q * 0.3 }); else if (x) this.snd.play(T.swing[0], { ...o, v: T.swing[1] * (1.15 + q * 0.5), r: T.swing[2] * (0.94 - q * 0.12) * h.rate, delay: Math.max(0, (x.t0 - at) / h.rate - T.peak) }); }
    const L = m ? LOOPS[m] : undefined; if (!L) { this.beat = 0; return; } if ((this.beat -= dt * h.rate) <= 0) { this.beat += L.every; if (this.beat < 0) this.beat = L.every; this.snd.play(L.snd[0], { ...o, v: L.snd[1], r: L.snd[2] * h.rate, vary: 0.07 }); }
  }
  /** a sound that has to stop when its reason does */
  hold(n: string, o: { v?: number; r?: number; delay?: number } | null) { if (this.hum) this.hum(); this.hum = o ? this.snd.play(n, { ...o, vary: 0 }) : undefined; }
  /** the Morning Star lets its chain out while it swings: 1 = as it hangs */
  long = 1;
  private heroBlade(dt: number) {
    const h = this.g.hero, m = h.move, d = m ? MOVES[m] : undefined, sk = this.hero.sk, C = LIGHT[this.cls], G = gripOf(this.arm), A = ARMS[this.arm], piv = sk.point('chest', [0, 1.42 * sk.size, 0]); if (h.dead) { this.trail.prev = this.trail2.prev = null; return; }
    // the trail only shows where a blade is really fast, so it is enough to say roughly when
    let on = false; const looped = !!m && m in LOOPS; if (looped) on = m !== 'spray'; else if (m && d && !BARE.test(m)) { for (const x of d.hits) if (h.mt > x.t0 - 0.075 && h.mt < x.t1 + (Math.abs(x.to - x.from) > 100 ? 0.04 : 0.012)) on = true; if (!on && (m in SKILL_OF || this.arm === 'tome')) { const c = d.cast ?? d.shots?.[0]?.t; if (c !== undefined && h.mt > c - 0.12 && h.mt < c + 0.08) on = true; if (/^cut/.test(m)) on = h.mt < 0.3; if (m === 'pull') on = h.mt > 0.05 && h.mt < 0.44; } }
    const loaded = !!m && (m === A.heavy || m === A.loop?.end || m === 'swing'), q = loaded || (looped && !!A.loop?.wind) ? h.charge : m === 'judgement' ? 0.8 : h.harvest > 0 || h.blood > 0 ? 1 : this.cls === 'reaver' ? ss(40, 100, h.power) * 0.8 : h.choir > 0 || h.round > 0 ? 1 : h.oath > 0 ? 0.7 : 0, big = TOUCH[this.arm].weight;
    for (const t of [this.trail, this.trail2]) { t.power = (0.75 + 0.4 * Math.min(1.5, big)) * (1 + q * 0.6) * (this.arm === 'tome' ? 1.4 : 1); t.life = (looped ? 0.17 : 0.1 + 0.035 * big) + q * 0.06; t.col = [lerp(C.blade[0], C.high[0], q), lerp(C.blade[1], C.high[1], q), lerp(C.blade[2], C.high[2], q)]; }
    const ball = this.arm === 'star' ? sk.at('flail2') : null, [g0, g1] = G.glow; if (ball) this.fx.track(this.trail, piv, sk.tip(0.5), ball, on, dt); else this.fx.track(this.trail, piv, sk.tip(g0), sk.tip(g1 + q * 0.08), on, dt); if (G.two) this.fx.track(this.trail2, piv, sk.tipL(g0), sk.tipL(g1 + q * 0.08), on, dt); else if (G.ends) this.fx.track(this.trail2, piv, sk.tip(G.ends[0]), sk.tip(G.ends[1] - q * 0.08), on, dt);
    // light gathers on whatever is being held back
    const spot = (): V => { const k = lerp(g0, g1, 0.2 + Math.random() * 0.8); if (sk.string) return mad(sk.nock, sk.aim, 0.5 + Math.random() * 0.35); return ball && Math.random() < 0.7 ? ball : G.two && Math.random() < 0.5 ? sk.tipL(k) : G.ends && Math.random() < 0.5 ? sk.tip(-k) : sk.tip(k); };
    if (h.charge > 0 && (this.holding() || (looped && !!A.loop?.wind)) && (this.glint -= dt) < 0) { this.glint = 0.07; this.fx.star(spot(), 0.12 + h.charge * 0.3, 0.5 + h.charge, C.high, 0.12); }
    if (this.cls === 'reaver' && (h.power >= MOMENTUM.cut || h.blood > 0 || h.harvest > 0) && (this.glint -= dt) < 0) { this.glint = 0.05; this.fx.glow(spot(), 0.09, 0.9, EMBER, 0.3, 0.6); }
  }
  private foeBlade(q: Folk, f: Foe, dt: number) { if (isBug(f)) return; if (f.def.beast) { this.horns(q, f, dt); return; } const a = f.atk, whirl = !!a?.spin && f.mt > a.at - 0.1 && f.mt < a.spin.t1, on = whirl || (f.kind === 'reeve' && !!f.move && !!HEW[f.move]?.some((t) => f.mt > t - 0.2 && f.mt < t + 0.05)) || (f.state === 'attack' && !!a && !a.shot && !a.bind && f.mt > a.at - 0.09 && f.mt < a.at + 0.07), [tip, w] = TIP[f.kind], sk = q.a.sk; if (!f.alive || f.state === 'down') { q.trail.prev = null; return; } const flail = sk.def.index.flail2 !== undefined ? sk.at('flail2') : null; this.fx.track(q.trail, sk.point('chest', [0, 1.42, 0]), flail ? sk.tip(0.7) : sk.tip(tip - w), flail ?? sk.tip(tip), on, dt); }
  /** antlers and tusks leave a trail as blades do */
  private horns(q: Folk, f: Foe, dt: number) { const a = f.atk, H = HORNS[f.kind]; if (!H) return; const on = f.state === 'attack' && !!a && !a.leap && !a.charge && !a.back && a.dmg > 0 && f.mt > a.at - 0.13 && f.mt < a.at + 0.06, sk = q.a.sk, s = f.face, d = wrap(Math.atan2(f.x - this.heroP[0], f.z - this.heroP[2]) - s) > 0 ? 1 : -1; this.fx.track(q.trail, sk.at('chest'), sk.point('head', [H[0] * d * 0.5, H[1] * 0.5, H[2] * 0.6]), sk.point('head', [H[0] * d, H[1], H[2]]), on && f.alive, dt); }
  /** red on the ground always and only means: leave */
  private telegraph(q: Folk, f: Foe) {
    const m = f.march, row = !!m && m.wait >= 0 && m.wait < LINE.wait, a = row ? CHARGE : f.atk, D0 = a?.dig, L = this.fx.decals.list, whirl = !!a?.spin && f.mt >= a.at, show = (row || (f.state === 'attack' && a!.dmg > 0 && (!D0 || (f.mt >= D0.t1 && f.mt < D0.up)) && !(a?.charge && f.mt > a.at + 0.1))) && a && !f.hitDone && (a.arc || a.width); if (show) {
      if (q.tele >= 0 && L[q.tele]?.id === f.id) L[q.tele] = null; const p = whirl ? 1 : row ? m!.wait / LINE.wait : D0 ? (f.mt - D0.t1) / (D0.up - D0.t1) : clamp(f.mt / a.at), o = { kind: 0, life: 0.2, prog: p, alpha: Math.min(1, (D0 ? f.mt - D0.t1 : f.mt) / 0.1) * (0.55 + 0.35 * p), col: RED, id: f.id }, fw = a.slide * 0.75 * (f.mt < a.at - 0.14 ? 1 : (a.at - f.mt) / 0.14);
      let x = f.x, z = f.z, len = a.range + fw, face = f.face + (a.back ? Math.PI : 0); if (a.leap) { /* where it will come down */ if (f.mt >= a.lock) { x = f.lx; z = f.lz; } else { const h = this.g.hero, l = clamp(hyp(h.x - x, h.z - z), 1, a.leap.far); x += Math.sin(f.face) * l; z += Math.cos(f.face) * l; } } if (a.shot) { x += Math.sin(f.face) * 0.7; z += Math.cos(f.face) * 0.7; const h = this.g.hero; len = Math.min(a.range, hyp(h.x - x, h.z - z) + 2.2); } q.tele = a.arc ? this.fx.decals.arc(x, z, face, a.arc > 350 ? Math.PI : (a.arc / 2) * D, len, o) : a.fan ? this.fx.decals.arc(x, z, face, (a.fan[1] / 2 + 2.5) * D, len, o) : this.fx.decals.box(x, z, face, a.width!, len, o);
    } else if (q.tele >= 0) this.fade(q);
  }
  private fade(q: Folk) { const d = this.fx.decals.list[q.tele]; if (d && d.id === q.body.id) { d.alpha *= q.body.hitDone ? 1 : 0.5; d.life = d.age + 0.09; } q.tele = -1; }
  private unravel(q: Folk, dt: number) { const n = dt * (q.body.def.elite ? 240 : 95); for (let i = 0; i < n; i++) { const b = ['chest', 'spine1', 'pelvis', 'head', 'thighL', 'thighR', 'armL', 'armR', 'shinL', 'shinR'][Math.floor(Math.random() * 10)]!, p = q.a.sk.at(b); this.fx.scraps(p, [this.wind[0] * 0.3, 0.35, this.wind[2] * 0.3], 1, Math.random() < 0.42 ? 'petal' : 'straw', 1.4, 0.9, 1.5); } }

  // ---------- helpers for events ----------
  /** the business end of the weapon, where it is in the picture right now */
  tipNow(): V { const sk = this.hero.sk, G = gripOf(this.arm); if (sk.string) return this.live.game.tip(); return this.arm === 'star' ? sk.at('flail2') : sk.tip(G.glow[1]); }
  /** where a shot leaves the weapon */
  muzzle(hand: 'L' | 'R', kind: string): V { const sk = this.hero.sk, k = gripOf(this.arm).glow[1]; if (sk.string && kind === 'arrow') return this.live.game.tip(); return kind === 'page' ? sk.at('handL') : hand === 'L' ? sk.tipL(k) : sk.tip(k); }
  /** whoever stands there */
  nearest(x: number, z: number): Folk | null { let b: Folk | null = null, bd = 1; for (const q of this.folk.values()) if (!q.far && q.body.alive) { const d = hyp(q.body.x - x, q.body.z - z); if (d < bd) { bd = d; b = q; } } return b; }
  at(x: number, z: number, y = 1.1): V { return [x, (pondD(x, z) < 0 ? WATER : height(x, z)) + y, z]; }
  /** mow barley and grass along a swing */
  mow(x: number, z: number, face: number, from: number, to: number, r: number, deep: number) {
    const m = this.st.marks; for (let i = 0; i < 9; i++) { const a = face + lerp(from, to, i / 8) * D, q = r * (0.55 + 0.4 * ((i * 0.37) % 1)), px = x + Math.sin(a) * q, pz = z + Math.cos(a) * q, dir: V = [Math.cos(a) * Math.sign(to - from), 0.2, -Math.sin(a) * Math.sign(to - from)]; if (barley(px, pz) > 0.5 && m.isCut(px, pz) < 0.4) this.fx.scraps(this.at(px, pz, 0.6), dir, 7, 'barley', 3.4, 0.7, 2); else if (this.soft(px, pz) && i % 2) this.fx.scraps(this.at(px, pz, 0.2), dir, 2, 'grass', 2.2, 0.6, 1.4); }
    m.slash(x, z, 0.35, r, face + from * D, face + to * D, deep);
  }
  shake(k: number, dir: V = [0, 0, 0], push = 0) { this.trauma = Math.min(1, Math.max(this.trauma, k * this.set.shake) + k * 0.15 * this.set.shake); this.kick = mad(this.kick, dir, push * this.set.shake); }
  nudge(dir: V, k: number) { this.kick = mad(this.kick, dir, k * this.set.shake); }
  say(l: Omit<Label, 'age' | 'vx'>) { if (this.set.numbers || l.kind === 'guard') { if (this.labels.length > 40) this.labels.shift(); this.labels.push({ ...l, age: 0, vx: (Math.random() - 0.5) * 0.9 }); } }
  /** a ring of light rolling outwards on the ground */
  roll(x: number, z: number, r: number, life: number, alpha: number, col: Col) { this.shock = this.fx.decals.arc(x, z, 0, Math.PI, r, { kind: 1, life, prog: 0, alpha, col, id: -9 }); }

  // ---------- camera ----------
  private camera(dt: number, v: View, aim: V) {
    for (const s of this.fx.decals.list) if (s && (s.id === -9 || s.id === -13)) s.prog = 1 - (1 - clamp(s.age / s.life)) ** (s.id === -9 ? 2.2 : 1.6); const st = this.st, h = this.g.hero, S = this.stageCam; if (S) { st.post.soft.value = S.soft ?? 0; if (S.focus) st.post.focus.value = S.focus; st.cam.fov = S.fov; if (S.live) { const [k, n, q] = this.quake(dt); st.cam.position.set(S.from[0] + k[0] + n(0) * q * 0.22, S.from[1] + k[1] + n(1) * q * 0.2, S.from[2] + k[2] + n(2) * q * 0.22); st.cam.lookAt(S.at[0] + k[0] * 0.8, S.at[1] + k[1] * 0.5, S.at[2] + k[2] * 0.8); st.cam.rotateZ(n(3) * q * 0.03); st.post.flash.value = damp(st.post.flash.value, 0, 14, dt); st.U.open.value.set(0, 0); } else { st.cam.position.set(...S.from); st.cam.lookAt(...S.at); } st.cam.updateProjectionMatrix(); this.started = false; return; } if (st.cam.fov !== 34 && !this.there) { st.cam.fov = 34; st.cam.updateProjectionMatrix(); }
    const elite = this.g.foes.find((f) => f.def.elite && f.awake && hyp(f.x - v.x, f.z - v.z) < 14), calm = this.ease, ax = clamp((aim[0] - v.x) * 0.16, -1.7, 1.7) + (elite ? clamp((elite.x - v.x) * 0.18, -1.6, 1.6) : 0), az = clamp((aim[2] - v.z) * 0.16, -1.5, 1.5) + (elite ? clamp((elite.z - v.z) * 0.18, -1.6, 1.6) : 0), lead = 0.16 + calm * 0.1; const to = new THREE.Vector3(v.x + ax + h.vx * lead, damp(this.look.y, v.y + 0.85, 5, dt), v.z + az + h.vz * lead); if (!this.started) { this.look.copy(to); this.look.y = v.y + 0.85; this.started = true; } const e = 1 - Math.exp(-6.5 * dt); this.look.x += (to.x - this.look.x) * e; this.look.z += (to.z - this.look.z) * e; this.look.y = to.y;
    const [, n, q] = this.quake(dt); this.zoomKick *= Math.exp(-5 * dt); const load = this.holding() ? h.charge * 0.05 : 0; this.zoom = damp(this.zoom, this.set.zoom * (1 - load) * (elite ? 1.12 : 1) * (1 - 0.07 * calm), elite || calm ? 2 : 7, dt); const k = this.zoom * (1 - this.zoomKick) * 15.4, up = (land.view ? land.view + (this.set.tilt - 52) * 0.4 : this.set.tilt) * D; const off = new THREE.Vector3(0, Math.sin(up) * k, Math.cos(up) * k); this.pos.copy(this.look).add(off); st.cam.position.set(this.pos.x + this.kick[0] + n(0) * q * 0.3, this.pos.y + this.kick[1] + n(1) * q * 0.26, this.pos.z + this.kick[2] + n(2) * q * 0.26); st.cam.lookAt(this.look.x + this.kick[0] * 0.8, this.look.y + this.kick[1] * 0.5, this.look.z + this.kick[2] * 0.8); st.cam.rotateZ(n(3) * q * 0.02); this.lean(dt); this.uncover(dt); st.post.flash.value = damp(st.post.flash.value, 0, 14, dt);
  }
  /** blows fade: how far it is pushed, a restless number for each direction, and how much of that */
  private quake(dt: number): [V, (i: number) => number, number] { this.trauma = Math.max(0, this.trauma - dt * 2.1); const e = Math.exp(-9 * dt), t = this.time * 31; this.kick = [this.kick[0] * e, this.kick[1] * e, this.kick[2] * e]; return [this.kick, (i) => Math.sin(t * (1 + i * 0.17) + i * 2.1) * 0.6 + Math.sin(t * 1.9 + i * 5.3) * 0.4, this.trauma ** 2]; }
  /** a roof or a crown between the camera and the hero opens; one that only stands near stays whole */
  private uncover(dt: number) { const { roofs, crowns, trees } = this.st.world.now, o = this.st.U.open.value as THREE.Vector2, e = this.st.cam.position, far = this.went > 0; if (trees) { o.x = o.y = damp(o.x, far ? 0 : 1, 9, dt); return; } o.x = damp(o.x, !far && hides(roofs, this.heroP, e) > 0 ? 1 : 0, 9, dt); o.y = damp(o.y, !far && (hides(crowns, this.heroP, e) > 0 || this.live.country.hides(this.heroP, e)) ? 1 : 0, 9, dt); }
  /** in to somebody's face and out again. It leaves at once, lands softly, and the focus comes last */
  private lean(dt: number) {
    /* nobody holds a staff in front of the face of somebody who talks to them */ const put = !!this.close && this.went > 0.12; if (put !== this.stowed) { this.stowed = put; this.put(); } if (this.close) this.there = this.close; this.went = clamp(this.went + (this.close ? dt / 0.85 : -dt / this.home)); if (this.went <= 0) this.home = 0.6; const st = this.st, N = this.there, soft = ss(0.45, 1, this.went) * (N?.soft ?? 1); st.post.soft.value = soft; if (!N || this.went <= 0) { if (N) { this.there = null; st.cam.fov = 34; st.cam.updateProjectionMatrix(); } return; }
    const u = 1 - (1 - this.went) ** (this.close ? 1.7 : 1), k = u * u * (3 - 2 * u), p = st.cam.position, t = new THREE.Vector3(0, 0, -1).applyQuaternion(st.cam.quaternion).multiplyScalar(this.pos.distanceTo(this.look)).add(p), sway = Math.sin(this.time * 0.6) * 0.012; p.set(lerp(p.x, N.from[0] + sway, k), lerp(p.y, N.from[1] + Math.sin(this.time * 0.83) * 0.006, k), lerp(p.z, N.from[2], k)); st.cam.up.set(0, 1, 0); st.cam.lookAt(lerp(t.x, N.at[0], k), lerp(t.y, N.at[1], k), lerp(t.z, N.at[2], k)); st.cam.fov = lerp(34, N.fov, k); st.cam.updateProjectionMatrix(); st.post.focus.value = hyp(N.from[0] - N.at[0], N.from[2] - N.at[2]);
  }
  /** draw every kind of thing once behind the loading screen, so nothing stutters the first time it appears in a fight */
  private warming = false;
  async warm() {
    this.warming = this.st.world.loose.whole = true; await this.band.warm();
    const h = this.g.hero, p = this.at(h.x, h.z), o = { life: 9, prog: 0.5, alpha: 0.5, col: STEEL, id: -99 }, size = this.st.scale; this.st.world.warm(true); for (let n = 0; n < 3; n++) {
      this.st.scale = n === 1 ? 0.87 : size; // the way it is drawn when it has to be fast needs setting up as well

      this.frame(1 / 60, 1, [h.x + 2, 0, h.z + 2], false); (Object.keys(this.st.crowds) as Exclude<FoeKind, 'beetle' | 'queen'>[]).forEach((k, i) => { const L = this.st.crowds[k], sort = FOES[k].beast, a = sort ? new Beast(this.st.rigs[k] as unknown as BeastRig, sort, 1) : makeActor(k as Kind, this.st.rigs[k], 1); a.update(1 / 60, { x: h.x - 3 + i * 1.5, y: p[1] - 1, z: h.z - 2, vx: 0, vz: 0, face: 0, look: null, move: null, t: 0, seq: 0, frozen: false, fall: null }, this.ground, this.wind); a.sk.write(L.palette, 0); if (GONE[k]) this.hang(L, 0, true, GONE[k]!); L.flush(1); }); this.band.try(true); this.live.warm(h.x, h.z);
      this.fx.scraps(p, [0, 1, 0], 3, 'straw', 1); this.fx.dust(p, 2, 0.5, 1); this.fx.sparks(p, [0, 1, 0], 3, 4); this.fx.star(p, 1, 1, STEEL, 0.2); this.fx.ring(p, 1, 1, STEEL, 0.2); for (let k = 0; k < 4; k++) this.fx.decals.arc(h.x, h.z, 0, 1, 2, { ...o, kind: k }); this.trail.prev = null; for (let i = 0; i < 4; i++) this.fx.track(this.trail, p, [p[0] + Math.sin(i), p[1], p[2] + Math.cos(i)], [p[0] + 2 * Math.sin(i), p[1], p[2] + 2 * Math.cos(i)], true, 1 / 60); this.fx.update(1 / 60, 0, 0);
      this.st.render(this.focus(), 1 / 60); await new Promise((r) => requestAnimationFrame(r));
    } this.warming = this.st.world.loose.whole = false; this.st.scale = size; this.st.world.warm(false); this.band.try(false); this.live.reset(); this.fx.clear(); this.trail.pts.length = 0; this.trail.prev = null;
  }
  /** your weapons are out of the way while somebody talks to you */ private stowed = false;
  snapCamera() { this.started = false; this.close = null; this.went = 0; }
  /** where the camera is at this moment */
  now(): Shot { const p = this.st.cam.position, l = this.look; return { from: [p.x, p.y, p.z], at: [l.x, l.y, l.z], fov: this.st.cam.fov }; }
  /** the picture you see now, and from here back to the hero */
  glide(from: Shot, secs: number) { this.started = false; this.close = null; this.there = { ...from }; this.went = 1; this.home = secs; }
  private home = 0.6;
  focus() { return this.pin ? new THREE.Vector3(...this.pin) : new THREE.Vector3(this.heroP[0], this.heroP[1] + 0.9, this.heroP[2] - 1.5); }
}
void TAU;
