/** What moves in the Upper Fields and under the chapel, and what changes there for good: sails, the bar across the mill's doors, the barn while it burns, the wagon, millstones, the pole at the toll, the grille, torches in a cellar. The rules are in sim/happen.ts, sim/brutes.ts and sim/wild.ts. */
import { SACK, STONE } from '../content/moves';
import { height, land } from '../sim/field';
import type { Ev } from '../sim/fight';
import type { Lamp, Shut } from '../sim/land';
import { BARN, MILL } from '../sim/lands/upper';
import { clamp, damp, hyp, lerp, ss, TAU, wrap } from '../sim/math';
import { qmul, qx, qy, qz, rot, type Q, type V } from '../anim/v3';
import type { Col } from '../render/fx';
import { roadX } from '../sim/lands/kingsacre';
import { PARKED, settle } from './road';
import type { Show } from './show';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), HOT: Col = [2.6, 1.05, 0.26], EMBER: Col = [2.3, 0.9, 0.24], WAX: Col = [1.6, 0.98, 0.42], FLOUR: Col = [0.97, 0.95, 0.9], SOOT: Col = [0.2, 0.185, 0.17], WANTED: Col = [1.35, 1.22, 0.86];
/** seconds from the torch until the roof comes down, and until there is only smoke. The sound `barnfire` knows the first one as well */
const FALLS = 11, OUT = 30;
/** where the barn burns: place, height, when it gets there, how big */
const SEATS: [x: number, y: number, z: number, at: number, big: number][] = [[0, 0.2, 5.2, 0, 1], [-0.9, 1.4, 5.4, 0.8, 1.1], [0.9, 2.6, 5.5, 1.4, 1.2], [0, 4.4, 5.2, 2.2, 1.5], [-2.8, 4.2, 4.3, 3, 1.3], [2.6, 4.6, 4.1, 3.4, 1.4], [0.4, 7, 2.6, 3.8, 1.6], [-4.4, 6.2, 3.1, 4.6, 1.5], [4.8, 6.6, 2.8, 4.9, 1.5], [-1.8, 9, 0.6, 5.4, 1.7], [2.6, 9.2, 0.5, 5.8, 1.8], [-6.8, 4.4, 4.3, 6, 1.4], [7, 4.2, 4.4, 6.4, 1.4], [-6.4, 9, 0.6, 6.8, 1.7], [6.8, 9, 0.6, 7.2, 1.7], [-8.8, 6.8, 2.6, 7.6, 1.5], [9, 6.4, 3, 7.9, 1.5]];
/** where a wagon's wheels are, how big, and seen from its middle */
const WHEELS = [[1.48, 0.576], [-1.4, 0.768]] as const, SPAN = 0.92;
type Lying = { t: number; roll: number; a: number; said: number };
export class Acres {
  private sails = 0; private mill = -1; private door = 0; private pole = 0; private grille = 0; private wheel = 0; private fire = -1; private stop: (() => void) | void = undefined; private light: Lamp | null = null; private stones = new Map<number, Lying>(); private axle = 0; private cries = 3; private bare = false;
  constructor(private w: Show) {}
  reset() { const D = this.w.g.story.deeds; this.mill = D.has('mill') ? 99 : -1; this.door = D.has('mill') ? 1 : 0; const pole = land.shuts?.find((q) => q.k === 'pole'); this.pole = pole && D.has(pole.by) ? 1 : 0; this.grille = D.has('wheel') ? 1 : 0; this.fire = -1; this.stop?.(); this.stop = undefined; this.dim(); this.stones.clear(); this.axle = 0; this.cries = 3; this.bare = false; }
  private dim() { if (this.light && land.lamps) { const i = land.lamps.indexOf(this.light); if (i >= 0) land.lamps.splice(i, 1); } this.light = null; }
  private near(x: number, z: number, r = 34) { return hyp(x - this.w.heroP[0], z - this.w.heroP[2] + 3) < r; }
  private snd(n: string, x: number, z: number, v = 0.8, r = 1, vary = 0.05, reach?: number) { return this.w.snd.play(n, { x, z, v, r, vary, ...(reach ? { reach } : {}) }); }

  // ------------------------------------------------------------------ what happened
  react(e: Ev) {
    const w = this.w, fx = w.fx; switch (e.t) {
      case 'deed': {
        const p = w.at(e.x, e.z, 1); if (e.id === 'mill') { this.mill = 0; this.snd('unbar', e.x, e.z, 1, 1, 0); this.secret(1.2); } else if (e.id === 'barn') { this.fire = 0; this.snd('catch', e.x, e.z, 0.9, 1, 0); this.stop = this.snd('barnfire', BARN[0], BARN[1] + 4, 1, 1, 0, 34); fx.star(p, 1.6, 1.4, HOT, 0.3); w.live.scare(e.x, e.z, 40); }
        else if (e.id === 'wheel') { this.snd('ratchet', e.x, e.z, 0.9, 1, 0, 20); this.secret(3); } else if (e.id === 'gate') { this.snd('tollpole', e.x, e.z, 1, 1, 0); this.secret(1.9); } else if (e.id === 'book') { this.snd('ledger', e.x, e.z, 0.9, 1, 0); this.secret(0.7); fx.star(p, 1.4, 1.2, WANTED, 0.3); } break;
      }
      case 'wagon': if (e.s === 'halt') { this.snd('axle', e.x, e.z, 0.6, 0.8); this.snd('thud', e.x, e.z, 0.7, 0.8); fx.dust(w.at(e.x, e.z, 0.1), 8, 0.6, 1.4); } else if (e.s === 'won') w.snd.play('found', { v: 0.7, vary: 0, delay: 0.5 }); else if (e.s === 'taken') { this.bare = true; this.snd('load', e.x, e.z, 0.9, 1, 0); const p = w.at(e.x, e.z, 2); fx.scraps(p, [0, 0.7, 0], 90, 'straw', 3.4, 1.4, 3.4); fx.scraps(p, [0, 0.6, 0], 40, 'barley', 3, 1.4, 3); fx.dust(p, 14, 1, 2, [0, 0, 0], 0.4, [0.95, 0.84, 0.55]); fx.star(p, 2, 1.3, [1.4, 1.1, 0.5], 0.3); w.shake(0.2); } else if (e.s === 'go') this.snd('axle', e.x, e.z, 0.8, 1, 0.05, 20); break;
      case 'runner': if (e.s === 'free') { this.snd('hey', e.x, e.z, 0.7, 1.1); w.snd.play('found', { v: 0.6, vary: 0, delay: 0.4 }); } else w.snd.play('finish', { v: 0.4, vary: 0 }); break;
      case 'mill': this.stone(e); break;
      case 'puff': { const p = w.at(e.x, e.z, 0.9); this.snd('flour', e.x, e.z, 1); fx.dust(p, 26, 1.1, e.r * 1.5, [0, 0.2, 0], 0.62, FLOUR); fx.scraps(p, [0, 0.6, 0], 16, 'straw', 4, 1, 2.6); w.roll(e.x, e.z, e.r * 1.1, 0.4, 0.7, [1.1, 1.08, 1]); w.st.marks.blow(e.x, e.z, e.r, 0.6, 1.2); w.shake(0.34, [0, -1, 0], 0.12); break; }
    }
  }
  private secret(delay: number) { this.w.snd.play('secret', { v: 0.7, vary: 0, delay }); }
  private stone(e: Extract<Ev, { t: 'mill' }>) {
    const w = this.w, fx = w.fx, p = w.at(e.x, e.z, 0.5), k = clamp(e.v / 10, 0.3, 1); switch (e.s) {
      case 'go': this.snd('heavy', e.x, e.z, 0.8, 0.7); this.snd('grind', e.x, e.z, 1); fx.dust(w.at(e.x, e.z, 0.1), 10, 0.7, 2.6); w.shake(0.35, [0, -1, 0], 0.2); break;
      case 'wall': this.snd('knock', e.x, e.z, 0.5 + k * 0.5, 1.1 - k * 0.2); this.snd('grind', e.x, e.z, 0.5 * k, 1.1); fx.sparks(p, [0, 0.8, 0], 14 * k, 6); fx.scraps(p, [0, 0.7, 0], 16 * k, 'stone', 4, 1, 3); fx.dust(p, 7, 0.6, 1.8); w.shake(0.42 * k, [0, -1, 0], 0.2); break;
      case 'hit': this.snd('bash', e.x, e.z, 1, 0.8); this.snd('knock', e.x, e.z, 0.7, 0.8); fx.star(p, 1.6, 1.4, [1, 0.96, 0.88], 0.16); fx.dust(p, 8, 0.7, 2.6); w.shake(0.55, [0, -1, 0], 0.3); break;
      case 'turn': this.snd('perfect', e.x, e.z, 0.7, 0.8, 0); this.snd('grind', e.x, e.z, 1, 1.12); fx.star(p, 1.8, 1.5, [0.8, 0.95, 1.3], 0.2); fx.ring(p, 2.4, 0.8, [0.8, 0.95, 1.3], 0.3); fx.sparks(p, [0, 0.8, 0], 16, 7); w.slow = Math.max(w.slow, 0.12); w.shake(0.4); break;
      case 'stop': this.snd('topple', e.x, e.z, 0.7); break;
      case 'up': this.snd('heave', e.x, e.z, 0.8, 0.8); fx.dust(w.at(e.x, e.z, 0.1), 6, 0.5, 1.4); break;
    }
  }

  // ------------------------------------------------------------------ every frame
  frame(dt: number, k: number) {
    const w = this.w, L = w.st.world.loose, D = w.g.story.deeds; if (land.id === 'kingsacre') this.cart(dt); if (L.full) { const s = land.shuts?.find((q) => q.k === 'pole'); if (s) this.toll(dt, s, D.has(s.by)); } if (L.full && land.id === 'cross') for (const v of w.g.folk) if (v.doing === 'knead' && this.near(v.x, v.z)) L.put('dough', v.x + Math.sin(v.home) * 0.66, height(v.x, v.z), v.z + Math.cos(v.home) * 0.66, v.home); if (!L.fields || (land.id !== 'upper' && land.id !== 'vault')) return;
    this.rolling(k, dt); this.flour(dt); if (land.id === 'vault') { this.cellar(dt, D); return; } this.pask(dt); this.barn(dt, D.has('barn')); this.wagon(dt, k); this.hiding(dt);
  }
  /** Hob's cart. On the title it is the old one that came with the houses; as soon as you play it is the one you arrived on, with a wheel less until somebody has found a new axle */
  private cart(dt: number) {
    const w = this.w, L = w.st.world.loose, own = L.full && (!!w.ride || !w.stageCam); w.st.world.show('hobcart', !own); if (!own) return; if (w.ride) { w.ride.draw(dt); return; } const D = w.g.story, p = PARKED, y = height(p.x, p.z), whole = D.done.has('axle'), s = settle(p.a, whole ? 0 : 1), o: V = [p.x + s.o[0], y + s.o[1], p.z + s.o[2]], at = (v: V): V => { const r = rot(s.q, v); return [o[0] + r[0], o[1] + r[1], o[2] + r[2]]; }; if (this.near(p.x, p.z)) { L.hold('haycart', o, s.q); L.hold('haywheel', at([-0.76, 0.56, -0.1]), qmul(s.q, qy(Math.PI))); if (whole) L.hold('haywheel', at([0.76, 0.56, -0.1]), s.q); else { const q = qmul(qy(p.a), qz(0.3)), k = rot(qy(p.a), [1.02, 0, -0.95]); L.hold('haywheel', [p.x + k[0], height(p.x + k[0], p.z + k[2]) + 0.53, p.z + k[2]], q); } }
    if (D.deeds.has('cart') && !D.deeds.has('mule0')) { const x = roadX(22.6) + 0.5, z = 22.6; if (this.near(x, z)) { L.put('oldhat', x, height(x, z) + 0.03, z, 0.9, 0.08, 0.05); w.st.marks.press(x, z, 0.4, 0.9); } }
  }
  /** a pole across the road, and the man who had the key for it is not here any more */
  private toll(dt: number, s: Shut, up: boolean) { if (!this.near(s.x, s.z)) return; const L = this.w.st.world.loose; this.pole = damp(this.pole, up ? 1 : 0, 1.5, dt); const x = s.x - 2.35 * Math.cos(s.ry), z = s.z + 2.35 * Math.sin(s.ry), y = height(x, z), sway = Math.sin(this.w.time * 1.1) * 0.006; L.put('pole_posts', x, y, z, s.ry); L.hold('pole', [x, y + 1.02, z], qmul(qy(s.ry), qz(1.27 * this.pole + sway)), 1); }

  /** Pask's Mill: the sails always turn a little, and faster once somebody mills again */
  private pask(dt: number) {
    const [x, z] = MILL, y = height(x, z) - 0.02, L = this.w.st.world.loose, w = this.w, open = this.mill >= 0; this.sails += dt * (0.34 + w.gust * 0.3 + (open ? 0.42 * clamp((this.mill - 2) / 4) : 0)); if (open) this.mill += dt; if (!this.near(x, z + 6, 46)) return; const t = this.mill;
    L.hold('mill_sails', [x, y + 9.15, z + 3.1], qz(-this.sails), 1); this.door = open ? ss(1.4, 3.1, t) : 0; const a = 1.86 * this.door; L.hold('mill_door', [x - 1.12, y, z + 3.11], qy(-a), 1); L.hold('mill_door', [x + 1.12, y, z + 3.11], qy(Math.PI + a), 1);
    // the bar is lifted out, falls, and stays where it fell
    if (!open) L.hold('mill_bar', [x, y + 1.3, z + 3.26], qy(0), 1); else { const u = clamp(t / 0.5), f = clamp((t - 0.5) / 0.42), g = height(x + 0.3, z + 4.7) + 0.14; L.hold('mill_bar', [x + 0.3 * f, lerp(y + 1.3 + 0.35 * ss(0, 1, u), g, f * f), z + 3.26 + 0.22 * u + 1.2 * f], qmul(qy(0.22 * f), qx(1.5 * f)), 1); if (t >= 0.92 && t - dt < 0.92) { w.fx.dust(w.at(x, z + 4.7, 0.1), 9, 0.6, 1.8); w.shake(0.3, [0, -1, 0], 0.15); } }
    if (this.door > 0.5 && Math.random() < dt * 1.6) w.fx.puffs.add({ x: x + rnd(-0.7, 0.7), y: y + rnd(0.3, 1.8), z: z + 3.3, vx: rnd(-0.1, 0.1), vy: rnd(0, 0.2), vz: rnd(0.2, 0.5), size: 0.5, grow: 1.4, a: 0.16, c: FLOUR, g: 0, drag: 0.4, life: 2.8 });
  }

  /** straw, old timber and one grain in ten: it goes quickly */
  private barn(dt: number, burnt: boolean) {
    const [x, z] = BARN, w = this.w, fx = w.fx, y = height(x, z), t0 = this.fire; if (t0 >= 0) this.fire += dt; const t = this.fire, burning = t0 >= 0 && t < OUT; w.st.world.ruin('tithebarn', burnt && !(t0 >= 0 && t < FALLS + 0.12)); if (!burnt) return;
    if (t0 >= 0 && t0 < FALLS && t >= FALLS) { w.shake(0.9, [0, -1, 0], 0.5); w.zoomKick = -0.06; for (let i = 0; i < 9; i++) { const q = w.at(x + rnd(-8, 8), z + rnd(-3, 5), rnd(0.3, 2.6)); fx.dust(q, 9, 2, 5, [0, 0.4, 0.2], 0.5, SOOT); fx.scraps(q, [0, 0.8, 0.3], 14, 'chip', 6, 1.2, 4.4); fx.scraps(q, [0, 0.9, 0.2], 12, 'straw', 6, 1.2, 4.4); } for (let i = 0; i < 90; i++) fx.glows.add({ x: x + rnd(-8, 8), y: y + rnd(0.5, 5), z: z + rnd(-3, 4), vx: rnd(-2.4, 2.4), vy: rnd(2, 8), vz: rnd(-1.6, 3), life: rnd(1, 2.6), size: rnd(0.05, 0.13), a: 1.3, g: -0.4, drag: 0.7, spin: 0, c: EMBER }); w.live.scare(x, z, 60); }
    if (!this.near(x, z, 52)) return; const heat = burning ? (t < FALLS ? ss(0, 7, t) : 0.62 * ss(OUT, FALLS + 1, t)) : 0, whole = t0 >= 0 && t < FALLS;
    if (burning && !this.light && land.lamps) land.lamps.push((this.light = [x, y + 4, z + 6, 26, '#ff8a3a', 0])); if (this.light) { this.light[5] = 34 * heat * (0.86 + 0.14 * Math.sin(w.time * 11) * Math.sin(w.time * 6.3)); if (!burning) this.dim(); }
    /* it starts between the doors, runs up the thatch from there and along the ridge. Every place burns like a camp fire, only as high as a house */
    const seat = SEATS[Math.floor(Math.random() * SEATS.length)]!, spot = (): V => (whole ? [x + seat[0], y + seat[1], z + seat[2]] : [x + rnd(-9, 9), y + rnd(0.1, 1.4), z + rnd(-3.6, 4)]);
    if (heat) for (const [i, [sx, sy, sz, at, big]] of SEATS.entries()) {
      const up = whole ? ss(at, at + 2.2, t) : (i % 3 ? 0.62 : 0.4) * ss(OUT, FALLS + 2 + (i % 5) * 2, t); if (up < 0.02) continue; const R = big * up, py = y + (whole ? sy : 0.15 + (i % 4) * 0.25), pz = z + (whole ? sz : (i % 5) * 1.5 - 3), px = x + sx, now = w.time;
      for (let j = 0; j < 7; j++) { const a = (now * (0.62 + 0.11 * (j % 3)) + j * 0.143 + i * 0.37) % 1, b = j * 2.4 + i + Math.sin(now * 1.6 + j) * 0.5, r = R * 0.62 * (1 - 0.6 * a) * (j ? 1 : 0), s = R * 0.78 * (1 - 0.5 * a), h = R * (1.9 - 0.7 * a); fx.glows.show({ x: px + Math.sin(b) * r * 1.5 + w.gust * a * 0.6, y: py + a * R * 1.9, z: pz + Math.cos(b) * r * 0.6, vx: 0.12 * Math.sin(now * 5 + j * 2) + w.gust * 0.14, vy: 0.9, vz: 0, size: s, len: h / s, a: 1.05 * Math.min(1, a * 5) * (1 - a) ** 0.7, c: [2.7, 1.25 - 0.75 * a, 0.27], shape: 11 }); }
      fx.glows.show({ x: px, y: py + R * 0.6, z: pz, size: R * 3, a: 0.3, c: [1.9, 0.72, 0.18] });
    }
    if (heat && Math.random() < dt * 22 * heat) { const p = spot(); fx.glows.add({ x: p[0], y: p[1] + 1, z: p[2], vx: rnd(-0.6, 0.6) + w.gust, vy: rnd(1.6, 4.4), vz: rnd(-0.4, 0.6), life: rnd(1.4, 3.4), size: rnd(0.04, 0.1), a: 1.2, g: -0.3, drag: 0.3, spin: 0, c: EMBER }); }
    const smoke = heat ? 20 * heat : 0.9; if (Math.random() < dt * smoke) { const p = spot(); fx.puffs.add({ x: p[0], y: heat ? (whole ? p[1] + 1.6 : p[1] + 1) : y + 0.6, z: p[2] - 0.6, vx: rnd(-0.2, 0.2) + w.gust * 0.6, vy: rnd(0.9, 1.9), vz: rnd(-0.2, 0.1), size: heat ? rnd(1.4, 2.8) : 0.6, grow: 2.6, a: heat ? 0.5 : 0.15, c: heat ? SOOT : [0.5, 0.49, 0.48], g: -0.12, drag: 0.25, life: heat ? rnd(2.6, 4.4) : 3.4 }); }
    if (!whole && Math.random() < dt * 3) { const a = rnd(-8, 8); fx.glows.add({ x: x + a, y: y + 0.12, z: z + rnd(-3, 4), vx: 0, vy: 0.1, vz: 0, life: 1.6, size: rnd(0.2, 0.5), a: 0.35, g: 0, spin: 0, c: [1.8, 0.5, 0.14] }); }
  }

  /** six people pull it, and it is not theirs */
  private wagon(dt: number, k: number) {
    const W = this.w.g.happen.wagon, w = this.w, L = w.st.world.loose; if (!W) return; const x = lerp(W.px, W.x, k), z = lerp(W.pz, W.z, k), a = W.pf + wrap(W.face - W.pf) * k; if (!this.near(x, z, 40)) return; const s = Math.sin(a), c = Math.cos(a), on = (ox: number, oz: number): [number, number] => [x + ox * c + oz * s, z - ox * s + oz * c], h = (o: [number, number]) => height(o[0], o[1]), f = h(on(0, 1.5)), b = h(on(0, -1.4)), l = h(on(1, 0)), r = h(on(-1, 0)), y = (f + b) / 2, go = W.state === 'go', shake = go ? Math.sin(W.roll * 9.4) * 0.012 : 0;
    const q: Q = qmul(qy(a), qmul(qx(Math.atan2(b - f, 2.9) + (go ? 0 : 0.035)), qz(Math.atan2(l - r, 2) + shake * 1.4))), put = (o: V): V => { const v = rot(q, o); return [x + v[0], y + v[1] + shake, z + v[2]]; }; L.hold(this.bare || W.state === 'taken' ? 'wagon_bare' : 'wagon', [x, y + shake, z], q, 1);
    for (const [oz, R] of WHEELS) for (const e of [-1, 1]) { L.hold('wagon_wheel', put([e * SPAN, R + 0.05, oz]), qmul(q, qx((W.roll * 0.62) / R)), R); const g = on(e * SPAN, oz); w.st.marks.press(g[0], g[1], 0.3, 0.9); if (go && Math.random() < dt * 2.4) w.fx.dust([g[0], h(g), g[1]], 1, 0.34, 0.6, [0, 0, 0], 0.28); }
    if (go && (this.axle -= dt) < 0) { this.axle = 2.3; this.snd('axle', x, z, 0.6, 1, 0.05, 16); } if (go && Math.random() < dt * 5) w.fx.scraps(put([rnd(-1, 1), rnd(2.4, 4), rnd(-2, 2)]), [0, 0.1, 0], 1, 'straw', 0.6, 1, 0.4);
    if (W.state === 'won') { const p = put([0, 2.4, 0.4]), e = 0.8 + 0.2 * Math.sin(w.time * 2.2); w.fx.glows.show({ x: p[0], y: p[1], z: p[2], size: 3.4, a: 0.2 * e, c: WANTED }); if (Math.random() < dt * 5) w.fx.star(put([rnd(-1.2, 1.2), rnd(2, 4), rnd(-2, 2)]), 0.45, 1.1, WANTED, 0.35); }
  }
  /** you hear them before you see them */
  private hiding(dt: number) { const r = this.w.g.happen.runner; if (!r) return; const p = this.w.g.packs.find((q) => q.id === 'runner'), d = hyp(r.x - this.w.heroP[0], r.z - this.w.heroP[2]); if (d > 30) return; if (p && p.state !== 'done') { if ((this.cries -= dt) < 0) { this.cries = rnd(5, 9); this.snd('hey', r.x, r.z, 0.6, 1.12, 0.06, 12); } } else if (Math.random() < dt * 1.4) this.w.fx.star(this.w.at(r.x + rnd(-0.4, 0.4), r.z + rnd(-0.3, 0.3), rnd(0.8, 1.5)), 0.4, 1, WANTED, 0.4); }

  // ------------------------------------------------------------------ a runner stone as heavy as three people
  private rolling(k: number, dt: number) {
    const w = this.w, L = w.st.world.loose, fx = w.fx, T = 0.62; const G = w.g.stones; if (!G.length) { if (this.stones.size) this.stones.clear(); return; }
    for (const s of G) {
      let q = this.stones.get(s.id); if (!q) this.stones.set(s.id, (q = { t: 0, roll: 0, a: Math.atan2(s.vx, s.vz), said: 0 })); const x = lerp(s.px, s.x, k), z = lerp(s.pz, s.z, k), v = hyp(s.vx, s.vz), y = height(x, z); if (!s.still) { q.t = 0; if (v > 0.2) q.a += wrap(Math.atan2(s.vx, s.vz) - q.a) * (1 - Math.exp(-22 * dt)); q.roll += (v * dt) / STONE.r; } else q.t += dt;
      // when it has no way left it leans, falls and rings out like a coin
      const u = clamp(q.t / T), after = q.t - T, lie = u * u * 1.47 + (after > 0 ? -0.2 * Math.exp(-after * 7) * Math.abs(Math.sin(after * 14)) : 0), low = lerp(STONE.r, 0.16, Math.sin(clamp(lie / 1.47) * Math.PI * 0.5) ** 2); L.hold('millwheel', [x, y + low, z], qmul(qy(q.a + (after > 0 ? Math.exp(-after * 5) * Math.sin(after * 9) * 0.3 : 0)), qmul(qz(lie), qx(q.roll))), 1); w.st.marks.press(x, z, 0.7, 1, s.vx * 0.05, s.vz * 0.05, 0.12);
      if (v > 1) { if (Math.random() < dt * v * 5) fx.dust([x - (s.vx / v) * 0.5, y + 0.05, z - (s.vz / v) * 0.5], 1, 0.5, 1.2, [-s.vx / v, 0.1, -s.vz / v], 0.42); if (Math.random() < dt * v * 2.4) fx.scraps([x, y + 0.1, z], [0, 0.6, 0], 2, w.soft(x, z) ? 'grass' : 'stone', 2.4, 1, 2); if ((q.said -= dt * v) < 0) { q.said = 15; this.snd('grind', x, z, clamp(v / 9) * 0.8, 0.9 + v * 0.02); } w.shake(clamp(v / 40) * 0.09); if (s.mine) fx.glows.show({ x, y: y + 0.7, z, size: 2.1, a: 0.4, c: [0.75, 0.92, 1.3] }); }
    }
  }
  private flour(dt: number) { const w = this.w; for (const q of w.g.flour) { const k = clamp(q.t / 1.2) * clamp((SACK.time - q.t) / 0.2), n = dt * 26 * k; for (let i = 0; i < n || (i < 1 && Math.random() < n); i++) { const a = rnd(0, TAU), r = q.r * Math.sqrt(Math.random()) * 0.95, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; w.fx.puffs.add({ x, y: height(x, z) + rnd(0.1, 1.5), z, vx: rnd(-0.3, 0.3), vy: rnd(-0.1, 0.25), vz: rnd(-0.3, 0.3), size: rnd(0.8, 1.5), grow: 0.8, a: 0.34 * k, c: FLOUR, g: 0, drag: 0.5, life: rnd(0.9, 1.6) }); } } }

  // ------------------------------------------------------------------ under the chapel
  private cellar(dt: number, D: ReadonlySet<string>) {
    const w = this.w, L = w.st.world.loose, fx = w.fx, t = w.time;
    for (const s of land.shuts ?? []) if (s.k === 'grille' && this.near(s.x, s.z)) { const up = D.has(s.by), was = this.grille; this.grille = up ? Math.min(1, was + dt / 2.95) : 0; const y = 2.5 * ss(0, 1, this.grille); L.hold('grille', [s.x, y, s.z], qy(s.ry), 1); if (up && was < 1) { this.wheel += dt * 2.6; if (Math.random() < dt * 14) fx.dust([s.x + rnd(-1.3, 1.3), 2.7, s.z + 0.2], 1, 0.24, 0.3, [0, -0.6, 0], 0.4); if (this.grille >= 1) { w.shake(0.3, [0, -1, 0], 0.15); fx.dust([s.x, 2.6, s.z + 0.3], 8, 0.5, 1.6, [0, -0.4, 0], 0.4); } } }
    for (const n of w.g.wild.nooks) { if (n.k === 'wheel' && this.near(n.x, n.z)) L.hold('wheel', [n.x + 0.74, 1.35, n.z], qmul(qy(n.ry ?? 0), qz(this.wheel)), 1); if (n.k === 'book' && !w.g.wild.done(n) && this.near(n.x, n.z)) { L.put('ledger', n.x, 0.82, n.z - 1, 0.08, 0.12, 0, 1); if (w.g.wild.open(n)) { fx.glows.show({ x: n.x, y: 1.1, z: n.z - 1, size: 1.1, a: 0.22, c: WANTED }); if (Math.random() < dt * 1.6) fx.star([n.x + rnd(-0.3, 0.3), 1 + rnd(0, 0.2), n.z - 1 + rnd(-0.2, 0.2)], 0.36, 1.1, WANTED, 0.35); } } }
    for (const [i, [x, y, z, , c]] of (land.lamps ?? []).entries()) {
      if (!this.near(x, z, 24)) continue; const flame = c === '#ff9a4a', wall = y > 2.1, f = 0.88 + 0.12 * Math.sin(t * 11 + i * 3) * Math.sin(t * 6.7 + i); if (!flame) { for (let j = 0; j < 3; j++) { const a = j * 2.1 + i, r = y > 1.4 ? 0.26 : 0.02, g = 0.86 + 0.14 * Math.sin(t * 13 + j * 4 + i) * Math.sin(t * 7.3 + j); if (r < 0.1 && j) break; fx.glows.show({ x: x + Math.sin(a) * r, y: y - 0.12 + (j % 2) * 0.09, z: z - (y > 1.4 ? 0.2 : 0) + Math.cos(a) * r, vx: 0, vy: 0.01, vz: 0, size: 0.075 * g, len: 2.2, a: 1.5, c: WAX, shape: 11 }); } fx.glows.show({ x, y: y - 0.1, z, size: 1.3 * f, a: 0.2, c: WAX }); continue; }
      const n = wall ? 4 : 7, px = x, py = wall ? y - 0.2 : 0.86, pz = wall ? z + 0.01 : z; for (let j = 0; j < n; j++) { const a = (t * (1.05 + 0.17 * (j % 3)) + j * 0.143 + i * 0.3) % 1, r = (wall ? 0.05 : 0.17) * (1 - 0.7 * a) * (j ? 1 : 0), b = j * 2.4 + Math.sin(t * 2 + j) * 0.4, s = (wall ? 0.13 : 0.24) * (1 - 0.55 * a), h = (wall ? 0.34 : 0.56) - 0.2 * a; fx.glows.show({ x: px + Math.sin(b) * r, y: py + a * (wall ? 0.34 : 0.6), z: pz + Math.cos(b) * r, vx: 0.1 * Math.sin(t * 9 + j * 2), vy: 0.9, vz: 0, size: s, len: h / s, a: 1.35 * Math.min(1, a * 5) * (1 - a) ** 0.7, c: [2.7, 1.2 - 0.7 * a, 0.28], shape: 11 }); } fx.glows.show({ x: px, y: py + 0.25, z: pz, size: (wall ? 1.3 : 2) * f, a: 0.26, c: [1.7, 0.72, 0.22] }); if (Math.random() < dt * 1.5) fx.glows.add({ x: px + rnd(-0.08, 0.08), y: py + 0.3, z: pz, vx: rnd(-0.1, 0.1), vy: rnd(0.6, 1.2), vz: 0.06, life: 0.8, size: 0.03, a: 1, g: 0, spin: 0, c: [2.4, 1.1, 0.3] });
    }
    /* dust that hangs in the light of whoever comes */ if (Math.random() < dt * 5) { const a = rnd(0, TAU), r = rnd(1, 7); fx.glows.add({ x: w.heroP[0] + Math.sin(a) * r, y: rnd(0.4, 2.6), z: w.heroP[2] + Math.cos(a) * r, vx: rnd(-0.08, 0.08), vy: rnd(-0.05, 0.05), vz: rnd(-0.08, 0.08), life: rnd(2, 4), size: 0.022, a: 0.5, g: 0, drag: 0, spin: 0, c: [1, 0.82, 0.56] }); }
  }
}
