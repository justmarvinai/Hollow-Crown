/** What a class makes of whatever weapon it holds: Guard, notes, Momentum. Aim is in harrier.ts */
import { hyp } from './math';
import { BLOOD, CHOIR } from '../content/abilities';
import { ROLE } from '../content/arms';
import { POWERS } from '../content/items';
import type { Cls } from '../content/look';
import { BANNER } from '../content/abilities';
import { CHORD, GUARD, MOMENTUM, MOVES } from '../content/moves';
import type { Hero } from './bodies';
import type { Fight } from './fight';
import { harrier } from './harrier';
import { mine } from './heavy';
import { gather, V } from './panes';

export type Kit = { /** every step, before anything else */ tick(g: Fight, h: Hero, dt: number): void; /** a swing or a shot connected with n people */ dealt(g: Fight, h: Hero, m: string, n: number, dmg: number): void };
const warden: Kit = {
  tick(g, h, dt) { if (g.banner && hyp(h.x - g.banner.x, h.z - g.banner.z) < BANNER.radius) gather(h, GUARD.banner * dt); },
  dealt(_g, h, m, n) { gather(h, GUARD.dealt * n * (mine(h, m) ? h.arm.gain : 1) + (ROLE[m] === 'last' && h.has('count') ? V('count') * n : 0)); },
};
const cantor: Kit = {
  tick(g, h, dt) { h.choirT -= dt; if (h.choir > 0 && (h.choir -= dt) <= 0) { h.choir = 0; g.ev.push({ t: 'choir', on: false }); } },
  dealt(g, h, m, n) {
    const own = mine(h, m), role = ROLE[m]; if (own && n && h.arm.note === 'stay' && (role === 'chain' || role === 'last') && !h.rung) { h.rung = true; const f = g.last; if (f) g.leave(f.x + (h.x - f.x) * 0.25, f.z + (h.z - f.z) * 0.25); } if (role === 'loop' && own && n && (h.rest.twirl ?? 0) <= 0) { h.rest.twirl = 0.55; const f = g.last; if (f) g.leave(f.x, f.z); }
    if (h.choir > 0 && h.choirT <= 0 && n && (own || m === 'note')) { h.choirT = 0.14; const f = g.last; if (f) g.rings.push({ x: f.x, z: f.z, r: CHOIR.r * (h.has('voices') ? V('voices') : 1), dmg: CHOIR.dmg, wait: 0.03, pitch: h.pitch++ % 4, full: false, of: 1, wide: 0, heal: h.has('voices') ? 0.008 : 0 }); }
  },
};
const reaver: Kit = {
  tick(g, h, dt) {
    h.streak += dt; if (h.blood > 0 && (h.blood -= dt) <= 0) { h.blood = 0; g.over('blood'); } if (h.harvest > 0) { h.power = h.limit; if ((h.harvest -= dt) <= 0) { h.harvest = 0; g.over('harvest'); } } else if (h.blood <= 0 && h.streak > (g.power('banked') ? POWERS.banked.v : MOMENTUM.hold)) h.power = Math.max(0, h.power - MOMENTUM.fall * (h.has('steady') ? V('steady') : 1) * dt);
    h.rate = h.base * (1 + (h.power / 100) * MOMENTUM.speed * (h.has('home') ? 1.5 : 1) + (h.blood > 0 ? BLOOD.haste : 0));
  },
  dealt(g, h, m, n, dmg) {
    h.streak = 0; const own = mine(h, m), loop = ROLE[m] === 'loop'; if (!loop || h.loopT < (h.arm.loop?.free ?? 0)) gather(h, Math.min(2.2, 0.6 + n * 0.4) * ((MOVES[m]?.hits[0] ?? MOVES[m]?.shots?.[0])?.force === 'heavy' ? MOMENTUM.heavy : MOMENTUM.hit) * (own ? h.arm.gain : 1) * (loop ? 0.6 : 1));
    if (h.blood > 0) g.mend((dmg * BLOOD.leech) / Math.sqrt(h.m.hit), true); if (h.harvest > 0 && h.has('bread')) g.mend(h.max * V('bread'), true);
  },
};
export const KITS: Record<Cls, Kit> = { warden, cantor, reaver, get harrier() { return harrier; } };
/** all the notes in the field at once. bare = something still rings without any */
export function chord(g: Fight, h: Hero, bare: boolean) {
  const all = g.notes.slice(); if (!all.length) { if (bare) g.rings.push({ x: h.x + Math.sin(h.face) * 0.7, z: h.z + Math.cos(h.face) * 0.7, r: CHORD.r + h.charge * CHORD.more, dmg: CHORD.bare * (1 + h.charge * 0.6), wait: 0, pitch: 0, full: false, of: 1, wide: h.charge }); return; }
  if (h.choir <= 0) g.notes.length = 0; h.lastChord = Math.min(all.length, 6); g.play(all, h.charge);
}
