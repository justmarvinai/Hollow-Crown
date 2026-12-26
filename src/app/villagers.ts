/** The people of the town in motion: at their work, looking up when you come close, talking with one hand. The rules (sim/fight.ts) only know where they stand. */
import * as THREE from 'three/webgpu';
import { makeFolk } from '../anim/people';
import type { Actor } from '../anim/actor';
import type { V } from '../anim/v3';
import type { TownId } from '../content/cast';
import { MATES, type MateId } from '../content/mates';
import { SAYS } from '../content/poses/town';
import { FOLK, type Doing, type FolkId } from '../content/town';
import { ahead } from '../render/assets';
import { pathsOf, Townsfolk, type Dressed } from '../render/townsfolk';
import { height, land, type LandId } from '../sim/field';
import type { Villager } from '../sim/bodies';
import { hyp, lerp, wrap } from '../sim/math';
import type { Show } from './show';

type Person = { d: Dressed; a: Actor; /** the clock of their work */ t: number; /** what they are doing with their hands while they speak */ say: { n: string; t: number } | null; seq: number; last: string; resting: boolean; next: number; drawn: boolean; body: Villager | null };
export class Villagers {
  readonly wear: Townsfolk; private people = new Map<string, Person>(); private asked = new Set<string>(); private ball = new THREE.Sphere(); private view = new THREE.Frustum(); private m = new THREE.Matrix4();
  constructor(private w: Show) { this.wear = new Townsfolk(w.st.wardrobe, w.st.world.scene); }
  /** everybody who can stand in this region, dressed for whatever they may be doing there */
  async fetch(at: LandId) { const all = (Object.entries(FOLK) as [FolkId, (typeof FOLK)[FolkId]][]).flatMap(([who, f]) => [...new Set(f.spots.filter((s) => s.land === at).map((s) => s.doing))].map((d) => [who, this.get(who, d)] as const)); for (const [, p] of all) p.catch(() => {}); /* in the open they stand a long way from the gate, so nobody has to wait for them */ await Promise.all(all.filter(([who]) => at === 'horse' || !(who in MATES)).map(([, p]) => p)); }
  /** the same files, fetched while you are still in the fields */
  ahead(at: LandId) { const who = (Object.keys(FOLK) as TownId[]).filter((w) => !(w in MATES) && FOLK[w].spots.some((s) => s.land === at)); return ahead(['world/town.bin', ...pathsOf(Townsfolk.files(who))]); }
  private async get(who: FolkId, doing: Doing) { const id = `${who}.${doing}`; if (this.people.has(id)) return; const d = await (who in MATES ? this.w.band.folk(who as MateId, doing) : this.wear.dress(who as TownId, doing)); if (!this.people.has(id)) this.people.set(id, { d, a: this.actor(d, id), t: (id.length * 1.7) % 5, say: null, seq: 1, last: '', resting: false, next: id.length, drawn: false, body: null }); }
  private actor(d: Dressed, id: string) { const a = makeFolk(d.rig, d.job.set, d.job.hold, id.length, d.cast.tall ?? 1, d.cast.hair?.[0] === 'hair4', d.cast.thigh); a.skirt = d.crowd.skirt; return a; }
  /** a new line is on the page: the hands have something to say as well. nod = the last one */
  speak(who: FolkId, nod = false) { for (const p of this.people.values()) if (p.body?.who === who) { p.say = { n: nod ? 'nod' : SAYS[(p.next = (p.next * 5 + 2) % 7) % SAYS.length]!, t: 0 }; p.seq++; } }
  /** where somebody's head is, for the sign over it and the camera */
  head(v: Villager): V { const p = this.people.get(`${v.who}.${v.doing}`); return p?.drawn ? p.a.sk.at('head') : [v.x, height(v.x, v.z) + v.up + 1.6, v.z]; }
  /** another region, or another game: nobody is in the picture until they are asked for again */
  clear() { for (const p of this.people.values()) { if (p.drawn) p.d.crowd.flush(0); p.drawn = false; p.body = null; } }

  frame(dt: number, k: number, hero: V, all = false) {
    const g = this.w.g, cam = this.w.st.cam; cam.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const seen = new Set<string>(); if (!all) for (const p of this.people.values()) if (!p.d.crowd.prime()) break;
    for (const v of g.folk) {
      const id = `${v.who}.${v.doing}`, p = this.people.get(id); if (!p) { /* somebody who is only here today */ if (!this.asked.has(id)) { this.asked.add(id); void this.get(v.who, v.doing).catch(() => this.asked.delete(id)); } continue; } seen.add(id); const y = height(v.x, v.z) + lerp(v.pup, v.up, k), hop = v.hop; this.ball.center.set(v.x, y + 1, v.z); this.ball.radius = 2.6; const near = all || (hyp(v.x - hero[0], v.z - hero[2]) < 34 && this.view.intersectsSphere(this.ball));
      if (p.body !== v || (near && !p.drawn && p.t > 0 && !p.body)) { p.t = 0; p.body = v; p.a = this.actor(p.d, id); p.say = null; }
      const J = p.d.job, on = g.talking === v.who, face = v.pf + wrap(v.face - v.pf) * k, heed = lerp(v.ph, v.heed, k); if (p.say && (p.say.t += dt) >= (J.set.clips[p.say.n]?.dur ?? 1)) p.say = null;
      const rest = on || !!p.say || Math.abs(wrap(v.face - v.home)) > 0.03, was = p.t; if (rest !== p.resting) { p.resting = rest; p.t = 0; } if (!rest) p.t += dt; const work = J.set.clips.work!; if (p.t >= work.dur) p.t -= work.dur;
      const move = hop ? 'hop' : p.say ? p.say.n : rest ? null : 'work'; if ((move ?? '') !== p.last) { p.last = move ?? ''; if (!p.say) p.seq++; }
      if (!rest && J.beats && !all) for (const b of J.beats) if (was < b && p.t >= b) this.beat(v, p); if (!near) { if (p.drawn) { p.d.crowd.flush(0); p.drawn = false; } continue; }
      p.a.update(dt, { x: lerp(v.px, v.x, k), y, z: lerp(v.pz, v.z, k), vx: 0, vz: 0, face, look: heed > 0.35 ? [hero[0], hero[1] + 1.5, hero[2]] : null, move, t: hop ? hop.t : p.say ? p.say.t : p.t, seq: p.seq, frozen: false, fall: null, calm: 0 }, v.up || hop ? () => y : this.w.ground, land.inside ? [0.05, 0, 0.05] : this.w.wind);
      const C = p.d.crowd; C.put(p.a.sk); C.fx.set([0, 0, 0, 1], 0); C.flush(1); p.d.home?.(true); p.drawn = true; if (!land.inside && !v.up) this.w.st.marks.press(v.x, v.z, 0.34, 0.8, 0, 0);
    }
    for (const [id, p] of this.people) if (!seen.has(id) && (p.drawn || p.body)) { p.d.crowd.flush(0); p.drawn = false; p.body = null; }
  }
  /** the sound of somebody at work, and what flies off it */
  private beat(v: Villager, p: Person) {
    const { fx, snd } = this.w, o = { x: v.x, z: v.z, vary: 0.05 }, sk = p.a.sk; if (hyp(v.x - this.w.heroP[0], v.z - this.w.heroP[2]) > 26) return;
    if (v.doing === 'hammer') { const s = p.drawn ? sk.point('gripR', [0, 0, 0]) : null; snd.play('anvil', { ...o, v: 0.55 }); if (s) { const q: V = [v.x + Math.sin(v.face) * 0.86, height(v.x, v.z) + 0.84, v.z + Math.cos(v.face) * 0.86]; fx.sparks(q, [Math.sin(v.face), 1.1, Math.cos(v.face)], 9, 3.4); fx.star(q, 0.25, 1.1, [1.4, 0.8, 0.35], 0.09); } }
    if (v.doing === 'sweep') { snd.play('sweep', { ...o, v: 0.3 }); if (p.drawn) fx.dust([v.x + Math.sin(v.face + 0.5) * 0.7, height(v.x, v.z) + 0.05, v.z + Math.cos(v.face + 0.5) * 0.7], 1, 0.22, 0.6, [0.3, 0.1, 0], 0.16); }
    if (v.doing === 'wash') { snd.play('slap', { ...o, v: 0.4 }); if (p.drawn) fx.dust([v.x + Math.sin(v.face) * 0.62, height(v.x, v.z) + 0.42, v.z + Math.cos(v.face) * 0.62], 4, 0.1, 1.3, [0, 1.2, 0], 0.5, [0.86, 0.94, 1]); }
    if (v.doing === 'grind') snd.play('pestle', { ...o, v: 0.22 }); if (v.doing === 'wipe') snd.play('cloth', { ...o, v: 0.16 });
  }
}
