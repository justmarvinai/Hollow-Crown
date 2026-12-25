/** What the panes of the rose window do. Each one is a line or two here, called from the few places in a fight where something can change. Numbers are in content/nodes.ts */
import { ROLE } from '../content/arms';
import { DARE, GATE, TROPHY } from '../content/abilities';
import { BRACE, type Hit } from '../content/moves';
import { NODES } from '../content/nodes';
import type { Foe, Hero } from './bodies';
import type { Fight } from './fight';
import { noteHit } from './air';
import { raised } from './heavy';
import { clamp } from './math';

export const V = (id: string) => NODES[id]!.v, W = (id: string) => NODES[id]!.w;
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const gone = (h: Hero, id: string) => (h.rest[id] ?? 0) <= 0;
/** people standing close to the hero */
export const crowd = (g: Fight, r: number) => g.foes.filter((f) => f.alive && f.state !== 'work' && far(f, g.hero) < r + f.r).length;
export const besideGate = (g: Fight, p: { x: number; z: number }) => g.walls.some((w) => far(w, p) < GATE.width * 0.5 + 1.6);

/** how much harder this one blow is */
export function deal(g: Fight, f: Foe, m: string): number {
  const h = g.hero, P = h.m.panes, low = f.state === 'stagger' || f.state === 'dizzy' || f.state === 'down'; let k = (f.open > 0 ? 1 + f.openBy : 1) * (f.id === h.mark ? 1 + TROPHY.dmg : 1); if (!P.size) return k; const b = (id: string, on: boolean, by = V(id)) => { if (on && P.has(id)) k *= 1 + by; };
  b('redface', h.last > 0); b('comeon', f.dared > 0); if (P.has('interest')) k *= 1 + V('interest') * clamp(h.owed / (h.max * 0.4)); if (P.has('firstin')) k *= 1 + V('firstin') * (1 - h.hp / h.max); b('nothing', h.power >= W('nothing')); b('short', low); if (P.has('rude') && f.state === 'down') k *= V('rude') / 0.75; b('toll', !!g.walls.length && besideGate(g, h), W('toll'));
  b('mouths', f.slow > 0); b('row', far(f, h) > W('row')); b('unhurried', h.hp > h.max * W('unhurried')); if (P.has('merrier')) k *= 1 + V('merrier') * Math.min(W('merrier'), crowd(g, 4)); b('alone', P.has('alone') && !g.foes.some((o) => o !== f && o.alive && o.state !== 'work' && far(o, f) < W('alone'))); b('ripe', f.hp < f.max * W('ripe')); b('excuses', f.state === 'attack' && !f.hitDone); if (P.has('place') && h.sameId === f.id) k *= 1 + V('place') * h.same; b('necks', m === 'headsman' && f.hp < f.max * W('necks'));
  b('sitting', low || f.held > 0); b('elbowroom', P.has('elbowroom') && !crowd(g, W('elbowroom'))); b('cornered', P.has('cornered') && crowd(g, 3) > 1); b('barn', m === 'yard');
  return k;
}
/** some blows can't help being critical */
export const certain = (h: Hero, f: Foe, back: boolean) => h.sure > 0 || h.sharp || f.state === 'sleep' || (back && h.has('behind')) || (h.has('nothing2') && h.hp < h.max * V('nothing2'));
/** share of a blow that is left after everything that softens it */
export function take(g: Fight, by: Foe | null): number {
  const h = g.hero; let k = by && by.dared > 0 ? 1 - DARE.soft : 1; if (!h.m.panes.size) return k; if (h.has('shoulder')) k *= 1 - V('shoulder') * Math.min(W('shoulder'), crowd(g, 3)); if (h.has('iron')) k *= 1 - V('iron') * h.iron; if (h.has('quilted') && raised(h)) k *= 1 - V('quilted'); if (h.has('mist') && h.land < W('mist')) k *= V('mist'); if (h.has('pace') && h.power >= W('pace')) k *= 1 - V('pace'); if (by && by.slow > 0 && h.has('quiet')) k *= 1 - V('quiet'); return k;
}
/** a blow of yours landed */
export function landed(g: Fight, f: Foe, m: string, x: Hit, crit: boolean, dmg: number) {
  const h = g.hero; if (h.oath > 0) h.owed = Math.max(0, h.owed - dmg * g.pay); if (h.last > 0) h.lastSum += dmg; if (!h.m.panes.size) return;
  if (h.has('place')) { if (h.sameId === f.id) h.same = Math.min(W('place'), h.same + 1); else { h.sameId = f.id; h.same = 0; } } if (crit && h.has('eye')) gather(h, V('eye')); if (crit && h.has('fingers')) h.refill += V('fingers'); if (crit && h.has('nettles') && f.alive) g.slow(f, V('nettles'), W('nettles')); if (crit && h.has('tidy')) g.hasten(V('tidy'));
  if (h.quiver > 0 && h.has('hedgehog') && f.alive && !f.straw && m in ROLE && ++f.quills >= V('hedgehog')) { f.quills = 0; if (f.def.elite) f.poise -= 45; else if (f.state !== 'down') g.stagger(f); }
  if (h.has('skittles') && f.alive && f.state === 'down' && x.force === 'heavy') f.flung = 0.5; if (h.has('quiet') && ROLE[m] === 'last') g.slow(f, 0.3, 2); if (m === 'chord' && h.has('heavyair')) g.slow(f, V('heavyair'), W('heavyair'));
}
/** Guard, Momentum or Aim */
export const gather = (h: Hero, n: number) => { h.power = Math.min(h.limit, h.power + n); };
/** somebody of theirs went down */
export function killed(g: Fight, f: Foe, m: string) {
  const h = g.hero; if (h.dead) return; if (h.last > 0 && h.has('overtime')) h.last += V('overtime'); if (h.choir > 0 && h.has('mass')) h.choir += V('mass'); if (h.has('paid') && h.power >= h.limit * 0.95) g.mend(h.max * V('paid')); if (h.has('down')) gather(h, V('down')); if (h.hawk > 0 && h.has('glove')) h.hawk += V('glove'); if (h.has('thoughts')) g.hasten(V('thoughts')); if (h.has('wastenot')) g.mend(h.max * V('wastenot')); if (h.has('appetite') && h.power >= 90) g.mend(h.max * V('appetite')); if (m === 'chord' && h.has('lastword')) g.leave(f.x, f.z); if (h.has('chaff')) g.blast('chaff', f.x, f.z, W('chaff'), noteHit(V('chaff'), 24, 'light', 2.5), f);
}
/** you turned a blow aside, wholly or mostly */
export function stopped(g: Fight, by: Foe | null, shot: boolean) { const h = g.hero; if (h.has('iron')) { h.iron = Math.min(W('iron'), h.iron + 1); h.ironT = 4; } if (h.has('breakfast')) g.mend(h.max * V('breakfast')); if (h.has('splinters') && by && !shot) { const d = far(by, h) || 1; g.order = 0; g.strike(by, V('splinters'), noteHit(V('splinters'), 16, 'light', 1), (by.x - h.x) / d, (by.z - h.z) / d, 'splinters', 1, 0); } }
/** a blow went through you while you dashed */
export function slipped(g: Fight, by: Foe | null) { const h = g.hero; if (h.has('light')) gather(h, V('light')); if (h.has('nobodyhome')) gather(h, V('nobodyhome')); if (h.has('fresh')) g.mend(h.max * V('fresh')); if (h.has('change') && h.keys.e === 'feint') h.sure = Math.max(h.sure, V('change')); if (h.has('wasp') && by) { const d = far(by, h) || 1; g.order = 0; g.strike(by, V('wasp'), noteHit(V('wasp'), 30, 'light', 1.5), (by.x - h.x) / d, (by.z - h.z) / d, 'wasp', 1.5, 0); g.ev.push({ t: 'spark', x: by.x, z: by.z }); } }
/** you were hurt */
export function stung(g: Fight) { const h = g.hero; if (h.has('arms') && gone(h, 'arms')) { h.rest.arms = W('arms'); g.ev.push({ t: 'shock', x: h.x, z: h.z, r: V('arms') }); for (const f of g.foes) if (f.alive && !f.def.elite && f.state !== 'down' && far(f, h) < V('arms') + f.r) { const d = far(f, h) || 1; f.kx += ((f.x - h.x) / d) * 9; f.kz += ((f.z - h.z) / d) * 9; g.wake(f, true); g.stagger(f); } } if (h.has('wind') && h.hp > 0 && h.hp < h.max * 0.3 && gone(h, 'wind')) { h.rest.wind = W('wind'); gather(h, V('wind')); g.ev.push({ t: 'charged' }); } }
/** seconds in which raising a weapon turns a blow aside completely */
export const early = (h: Hero) => (h.has('early') ? V('early') : BRACE.perfect);
/** does the third light of the window let this heavy crack the ground as well? */
export function through(g: Fight, m: string) { const h = g.hero; if (!h.has('through') || h.charge < 0.98 || m !== h.arm.heavy) return; g.crack(V('through'), 1.6, W('through')); }

export function tick(g: Fight, h: Hero, dt: number, moving: boolean) {
  for (const k in h.rest) h.rest[k]! -= dt; h.land += dt; h.still = moving || h.move ? 0 : h.still + dt; if ((h.ironT -= dt) <= 0) h.iron = 0; if (h.skin > 0) h.skin = Math.max(0, h.skin - h.max * 0.02 * dt); if (!h.m.panes.size) return;
  if (h.has('orders') && h.still > W('orders') && g.foes.some((f) => f.awake)) gather(h, V('orders') * dt); if (h.has('kitchen') && g.banner && far(g.banner, h) < 4.8) g.mend(h.max * V('kitchen') * dt); if (h.has('home') && h.still > 0.35 && h.harvest <= 0) h.power = 0;
  // notes that walk towards people, threads that cut, notes that hold
  if (g.notes.length) { if (h.has('drift')) for (const n of g.notes) { let b: Foe | null = null, bd = W('drift'); for (const f of g.foes) if (f.awake) { const d = far(f, n); if (d < bd) { bd = d; b = f; } } if (b && bd > 0.5) { const p = { x: n.x + ((b.x - n.x) / bd) * V('drift') * dt, z: n.z + ((b.z - n.z) / bd) * V('drift') * dt }; if (!g.solid(p, 0.2)) { n.x = p.x; n.z = p.z; } } }
    if (h.has('hangs')) for (const f of g.foes) if (f.awake && g.notes.some((n) => far(n, f) < W('hangs'))) g.slow(f, V('hangs'), 0.2);
    if (h.has('threads') && g.notes.length > 1 && gone(h, 'threads')) { h.rest.threads = 0.5; g.order = 0; const N = g.notes, /* once each, however many lines meet there */ met = new Set<number>(); N.forEach((a, i) => { const b = N[(i + 1) % N.length]!; if (N.length === 2 && i) return; const lx = b.x - a.x, lz = b.z - a.z, l2 = lx * lx + lz * lz || 1, l = Math.sqrt(l2); for (const f of g.foes) if (f.awake && !met.has(f.id)) { const u = clamp(((f.x - a.x) * lx + (f.z - a.z) * lz) / l2); if (Math.hypot(f.x - a.x - lx * u, f.z - a.z - lz * u) < f.r + 0.25) { met.add(f.id); g.strike(f, V('threads'), noteHit(V('threads'), 8, 'light', 0.3), lx / l, lz / l, 'thread', 0.3, 0); g.ev.push({ t: 'spark', x: f.x, z: f.z }); } } }); } }
}
