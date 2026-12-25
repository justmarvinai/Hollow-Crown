/** What you see and hear of a Harrier's own events. react() in events.ts hands them over. */
import { barley, height } from '../sim/field';
import type { Ev } from '../sim/fight';
import type { Col } from '../render/fx';

import { GILT, type Show } from './show';

const PALE: Col = [1, 0.95, 0.84], AIR: Col = [0.96, 0.98, 1.05], GOLD: Col = [1.35, 1.05, 0.5], PLUME: Col = [0.85, 0.6, 1.15], JADE: Col = [0.35, 1.05, 0.7], CRACK: Col = [0.09, 0.065, 0.04], LIME: Col = [0.97, 0.95, 0.9], TAU = 6.283;
const plants = (w: Show, x: number, z: number) => (!w.soft(x, z) ? 'stone' : barley(x, z) > 0.5 ? 'barley' : 'grass');

/** true if this one was ours */
export function hunt(w: Show, e: Ev): boolean {
  const g = w.g, h = g.hero, fx = w.fx, S = w.snd, M = w.st.marks, G = w.live.game, here = w.at(h.x, h.z);
  switch (e.t) {
    case 'shot': {
      if (e.kind !== 'arrow' && e.kind !== 'javelin') return false; const L = w.live, p = w.muzzle(e.hand, e.kind), many = h.move === 'sheaf' || h.move === 'hunt5', big = h.move === 'yard'; L.aim(e.id, p, e.x, e.z);
      if (e.kind === 'javelin') { G.armed = false; S.play('spear', { v: 0.7, r: h.move === 'hurl' ? 0.78 : 0.95, vary: 0.07 }); S.play('shove', { v: 0.22, r: 1.3 }); fx.ring(p, 0.8, 0.35, AIR, 0.16); w.nudge([e.dx, -0.1, e.dz], h.move === 'hurl' ? 0.12 : 0.05); if (h.move === 'hurl') w.shake(0.16); return true; }
      const long = h.armId === 'longbow'; S.play('loose', { v: big ? 1 : many ? 0.3 : long ? 0.62 : 0.46, r: big ? 0.7 : long ? 1 : 1.28, vary: 0.06 }); fx.ring(p, big ? 2.6 : long ? 0.9 : 0.6, big ? 0.9 : 0.4, big ? GOLD : AIR, big ? 0.3 : 0.15); w.nudge([-e.dx, 0.1, -e.dz], big ? 0.22 : long ? 0.05 : 0.018); if (long && !many) w.shake(0.08); return true;
    }
    case 'stuck': {
      if (e.kind !== 'arrow' && e.kind !== 'javelin') return false; const jav = e.kind === 'javelin', o = { x: e.x, z: e.z }, p = w.at(e.x, e.z, e.foe ? 1.1 : 0.15); if (!e.foe) { S.play('stick', { ...o, v: jav ? 0.6 : 0.42, r: jav ? 0.8 : 1.05, vary: 0.1 }); fx.dust(p, jav ? 4 : 2, 0.3, 1.1, [-e.dx, 0.2, -e.dz], 0.32); fx.scraps(p, [-e.dx * 0.4, 0.7, -e.dz * 0.4], jav ? 7 : 3, plants(w, e.x, e.z), 2.4, 0.8, 1.8); M.press(e.x, e.z, jav ? 0.5 : 0.3, 0.7); }
      G.stick(jav ? 'jav' : 'arrow', e.x, e.z, e.dx, e.dz, e.foe ? w.nearest(e.x, e.z) : null, false); return true;
    }
    case 'blast': {
      if (e.what !== 'straw' && e.what !== 'javelin') return false; const p = w.at(e.x, e.z, e.what === 'straw' ? 1 : 0.2), o = { x: e.x, z: e.z };
      if (e.what === 'straw') { S.play('burst', { ...o, v: 0.75, r: 0.9 }); S.play('cloth', { ...o, v: 0.6, r: 0.7 }); fx.scraps(p, [0, 0.5, 0], 70, 'straw', 8.5, 0.9, 4.2); fx.scraps(p, [0, 0.8, 0], 22, 'chip', 6, 0.9, 4); fx.dust(w.at(e.x, e.z, 0.1), 16, 0.8, e.r * 1.6, [0, 0, 0], 0.42); fx.star(p, e.r * 0.7, 1.4, GOLD, 0.16); w.roll(e.x, e.z, e.r, 0.32, 0.95, PALE); M.blow(e.x, e.z, e.r * 1.2, 1); w.shake(0.45, [0, -1, 0], 0.22); w.live.scare(e.x, e.z, 20); for (let i = 0; i < 12; i++) fx.bits.add({ x: p[0], y: p[1], z: p[2], vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4, vz: (Math.random() - 0.5) * 7, size: 0.12 + Math.random() * 0.1, len: 1.2, c: i % 4 ? [0.4, 0.2, 0.55] : [0.9, 0.66, 0.24], a: 1, g: 2.6, drag: 2.4, life: 1.8 + Math.random(), spin: (Math.random() - 0.5) * 14 }); return true; }
      S.play('judge', { ...o, v: 0.45, r: 1.45 }); S.play('stick', { ...o, v: 0.8, r: 0.6 }); w.roll(e.x, e.z, e.r, 0.26, 0.85, PALE); fx.dust(p, 11, 0.6, e.r * 1.5, [0, 0, 0], 0.4); fx.scraps(p, [0, 0.9, 0], 18, w.soft(e.x, e.z) ? 'grass' : 'stone', 4.4, 0.8, 3.6); fx.decals.arc(e.x, e.z, 0, Math.PI, e.r * 0.55, { kind: 2, life: 5, prog: 1, alpha: 0.7, col: CRACK, id: -8 }); M.press(e.x, e.z, e.r * 0.7, 0.9); w.shake(0.35, [0, -1, 0], 0.2); return true;
    }
    case 'clean': { const p = G.tip(); S.play('clean', { v: e.beat ? 0.62 : 0.4, r: e.beat ? 1.12 : 1, vary: 0 }); fx.star(p, e.beat ? 1.7 : 1.1, 1.5, GOLD, 0.16, 0.4); if (e.beat) { fx.ring(p, 1.7, 0.8, GOLD, 0.26); w.zoomKick = 0.03; w.slow = Math.max(w.slow, 0.05); } return true; }
    case 'nock': S.play('nock', { v: 0.3, r: 1 + e.n * 0.07, vary: 0 }); fx.star(G.tip(), 0.4, 0.8, AIR, 0.09); return true;
    case 'back2': { const p = w.at(e.x, e.z, 0.1); S.play('leap', { v: 0.45, r: 1.15 }); fx.dust(p, 9, 0.55, 3, [e.dx * 0.4, 0, e.dz * 0.4], 0.42); fx.scraps(p, [-e.dx * 0.5, 0.7, -e.dz * 0.5], 10, plants(w, e.x, e.z), 3.4, 0.7, 2.4); M.press(e.x, e.z, 0.9, 0.9); w.nudge([e.dx, 0, e.dz], 0.14); return true; }
    case 'wire': { G.string(e.id, e.on, e.x, e.z, e.a, e.half); const c = Math.cos(e.a), s = Math.sin(e.a), o = { x: e.x, z: e.z }; if (!e.on) { S.play('wire', { ...o, v: 0.3, r: 0.6 }); return true; } S.play('wire', { ...o, v: 0.5, delay: 0.1 }); for (const k of [-1, 1]) { const x = e.x + c * e.half * k, z = e.z - s * e.half * k, p = w.at(x, z, 0.08); S.play('stick', { x, z, v: 0.35, r: 0.8, delay: 0.03 + (k + 1) * 0.03 }); fx.dust(p, 3, 0.3, 1.2, [0, 0, 0], 0.32); fx.scraps(p, [0, 0.8, 0], 4, plants(w, x, z), 2.2, 0.8, 2); } return true; }
    case 'trip': { G.trip(e.id); const p = w.at(e.x, e.z, 0.25), o = { x: e.x, z: e.z }; S.play('wire', { ...o, v: 0.75, r: 0.8, vary: 0.08 }); fx.star(p, 0.9, 1.2, AIR, 0.12); fx.dust(p, 6, 0.5, 2, [0, 0, 0], 0.4); fx.scraps(p, [0, 0.8, 0], 8, plants(w, e.x, e.z), 3, 0.8, 2.4); w.shake(0.14); return true; }
    case 'cloud': { const o = { x: e.x, z: e.z }, y = height(e.x, e.z); S.play('pot', { ...o, v: 0.8, vary: 0.05 }); S.play('stomp', { ...o, v: 0.3, r: 1.5 }); fx.scraps([e.x, y + 0.2, e.z], [0, 0.7, 0], 12, 'chip', 4.4, 0.8, 3.4); for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + Math.random() * 0.3, v = e.r * (1.1 + Math.random() * 2.2), x = e.x + Math.sin(a) * 0.3, z = e.z + Math.cos(a) * 0.3; fx.puffs.add({ x, y: y + 0.25 + Math.random() * 0.4, z, vx: Math.sin(a) * v, vy: 0.4 + Math.random() * 1.3, vz: Math.cos(a) * v, size: 0.55 + Math.random() * 0.5, grow: 1.1, a: 0.55, c: LIME, g: 0.35, drag: 3.6, life: 0.9 + Math.random() * 0.7 }); } w.roll(e.x, e.z, e.r, 0.3, 0.6, AIR); M.blow(e.x, e.z, e.r * 1.1, 0.7); M.press(e.x, e.z, e.r * 0.5, 0.6); w.shake(0.12); return true; }
    case 'pinned': { const p = w.at(e.x, e.z, 0.1), o = { x: e.x, z: e.z }; S.play('stick', { ...o, v: 0.7, r: 0.7 }); S.play('wire', { ...o, v: 0.2, r: 1.3 }); fx.star(w.at(e.x, e.z, 0.4), 1.1, 1.3, PLUME, 0.16); fx.ring(p, 1.8, 0.7, PLUME, 0.3); fx.dust(p, 5, 0.4, 1.4, [0, 0, 0], 0.36); return true; }
    case 'stoop': G.stoop(e.id, e.n); if (e.n === 0 && h.hawkN % 2 === 1) S.play('hawk', { v: 0.42, r: 1.1, vary: 0.08, x: e.x, z: e.z }); S.play('swing', { v: 0.24, r: 1.5, x: e.x, z: e.z, delay: 0.14 }); return true;
    case 'poke': { G.shove(6.5); const p = w.at(e.x, e.z, 1.1); S.play('thud', { v: 0.45, r: 1.25, x: e.x, z: e.z }); fx.scraps(p, [0, 0.4, 0], 9, 'straw', 3.2, 0.8, 2); return true; }
    case 'cast': {
      const rise = (n: number, c: Col, r: number, vy = 2.2) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = r * Math.sqrt(Math.random()); fx.glow([h.x + Math.sin(a) * q, here[1] - 1, h.z + Math.cos(a) * q], 0.12 + Math.random() * 0.1, 1.3, i % 3 ? c : GILT, 0.6 + Math.random() * 0.7, vy * (0.5 + Math.random())); } };
      switch (e.what) {
        case 'weather': G.loft(9); for (let i = 0; i < 3; i++) S.play('loose', { v: 0.4, r: 1 + i * 0.12, delay: i * 0.05 }); S.play('volley', { v: 0.7, delay: 0.16, x: e.x, z: e.z, vary: 0.04 }); w.nudge([0, 0.6, 0], 0.08); M.press(h.x, h.z, 0.8, 0.5); return true;
        case 'nail': fx.star(G.tip(), 0.9, 1.2, PLUME, 0.12); return true;
        case 'lime': G.toss(e.x, e.z); S.play('shove', { v: 0.4, r: 1.35 }); return true;
        case 'ground': case 'wire': return true;
        case 'strawman': { const p = w.at(e.x, e.z, 0.1); S.play('thud', { v: 0.6, r: 0.75, x: e.x, z: e.z }); S.play('cloth', { v: 0.6, r: 0.8 }); fx.dust(p, 8, 0.5, 2.2, [0, 0, 0], 0.4); fx.scraps(w.at(e.x, e.z, 0.8), [0, 0.6, 0], 20, 'straw', 3.6, 0.9, 2.6); w.roll(e.x, e.z, e.r || 6, 0.45, 0.55, AIR); return true; }
        case 'yard': { const s = Math.sin(h.face), c = Math.cos(h.face); S.play('loose', { v: 1, r: 0.62, vary: 0 }); S.play('judge', { v: 0.5, r: 1.5 }); fx.star(G.tip(), 2.6, 1.6, GOLD, 0.18, 0.4); fx.dust(w.at(h.x, h.z, 0.1), 16, 0.7, 4.6, [-s, 0, -c], 0.48); fx.scraps(w.at(h.x, h.z, 0.1), [-s * 0.7, 0.6, -c * 0.7], 16, plants(w, h.x, h.z), 4.4, 0.8, 2.6); M.blow(h.x, h.z, 3.4, 1, 1.2); M.press(h.x, h.z, 1.2, 0.8); w.shake(0.6, [-s, 0.2, -c], 0.4); w.zoomKick = -0.07; w.st.post.flash.value = 0.05 * w.set.flash; w.live.scare(h.x, h.z, 22); return true; }
        case 'hawk': S.play('whistle', { v: 0.55, vary: 0 }); S.play('hawk', { v: 0.6, delay: 0.42, vary: 0.04 }); fx.ring(w.at(h.x, h.z, 1.9), 1.6, 0.5, AIR, 0.3); w.live.scare(h.x, h.z, 24); return true;
        case 'quiver': S.play('volley', { v: 0.5, r: 1.3 }); S.play('charged', { v: 0.45, r: 1.25, vary: 0 }); rise(30, JADE, 1.5, 2.6); fx.ring(here, 3.2, 0.8, JADE, 0.35); w.roll(h.x, h.z, 3.4, 0.4, 0.8, GOLD); M.blow(h.x, h.z, 3, 0.7); w.zoomKick = 0.03; return true;
        default: return false;
      }
    }
    default: return false;
  }
}
