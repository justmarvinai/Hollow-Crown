/** A make-believe player who goes through the whole of Kingsacre, in the order most people will: one group after the other, wearing what they find, with whoever joins on the way */
import type { MateId } from '../src/content/mates';
import type { Cls } from '../src/content/look';
import { PACKS } from '../src/content/packs';
import { QUESTS, type QuestId } from '../src/content/town';
import type { OfficerId } from '../src/content/duel';
import { route } from '../src/sim/path';
import { land as here, resolve, type LandId } from '../src/sim/field';
import { Fight, STEP } from '../src/sim/fight';
import { make } from '../src/sim/gear';
import { FRESH } from '../src/sim/story';
import { rng } from '../src/sim/math';
import { around, none, type Bot } from './bots';
import { skilled, taught, worn } from './duels';

/** a group, a quest that is finished, somebody who joins */
type Stop = string | { quest: QuestId } | { joins: MateId } | { duel: OfficerId };
export const ROUTE: Stop[] = ['road', 'orchard', { quest: 'apples' }, { joins: 'hob' }, { quest: 'wages' }, 'pond', { quest: 'wax' }, 'candles', { quest: 'tags' }, { joins: 'maud' }, { quest: 'lute' }, 'barley', { quest: 'marsh' }, 'scarecrow', { quest: 'count' }, 'floor', { quest: 'hammer' }, { quest: 'map' }, 'gate', { quest: 'cloth' },
  'sixpenny', { quest: 'clock' }, 'tithe', { quest: 'barn' }, 'poppies', { quest: 'mule' }, 'twelve', 'marl', 'mill', { quest: 'mill' }, 'chapel', 'cellar', 'bones', 'store', 'queen', { quest: 'book' }, 'acregate'];
/** and on through the forest, once the Reeve is down */
export const HART: Stop[] = [{ duel: 'reeve' }, { quest: 'reeve' }, 'eastride', 'hollow', { quest: 'tree' }, { joins: 'perrin' }, { quest: 'stack' }, 'kingoak', 'kennels', { quest: 'kennels' }, { quest: 'ceps' }, 'westride', 'gaffer', { quest: 'gaffer' }, 'pits', { quest: 'button' }, 'pointer', { quest: 'seats' }, 'settmouth', 'commons', 'larder', 'run', 'thrale', { quest: 'horn' }, 'standgate'];
export type Leg = { id: string; land: LandId; lvl: number; foe: number; secs: number; tries: number; low: number; flasks: number; mates: number };
/** groups that were still alive after two and a half minutes, for whoever wants to know why */
export const stuck: string[] = [];
export type Trip = { legs: Leg[]; g: Fight; downs: number; secs: number; lvl: number };

/** puts on whatever makes them stronger, companions as well, and spends every point */
function dress(g: Fight) {
  for (let n = 0; n < 40; n++) { const best = g.gear.bag.map((i) => ({ i, by: g.gear.gain(i) })).sort((a, b) => b.by - a.by)[0]; if (!best || best.by < 0.01 || !g.gear.wear(best.i.id)) break; }
  for (const f of g.company.with) { for (let n = 0; n < 20; n++) { const best = g.gear.bag.map((i) => ({ i, by: f.gear.gain(i) })).sort((a, b) => b.by - a.by)[0]; if (!best || best.by < 0.01 || !f.gear.wear(best.i.id)) break; } taught(f, g.grow.lvl); }
  g.gear.bag.length = 0; const s = skilled(g.hero.cls, g.grow.lvl); g.grow.panes.clear(); for (const p of s.panes) g.grow.panes.add(p); g.equip();
}
/** in a wood and under the ground you come along the path: a place about ten metres of walking away */
function enter(at: { x: number; z: number }, D: { x: number; z: number }, land: LandId) { const [sx, sz] = here.start, P = [[sx, sz], ...(route({ x: sx, z: sz }, D, 90000) ?? []), [D.x, D.z]] as [number, number][]; let left = land === 'sett' ? 8.5 : 10.5; for (let i = P.length - 1; i > 0; i--) { const [x1, z1] = P[i]!, [x0, z0] = P[i - 1]!, l = Math.hypot(x1 - x0, z1 - z0); if (l >= left) { const k = left / l; at.x = x1 + (x0 - x1) * k; at.z = z1 + (z0 - z1) * k; return; } left -= l; } at.x = sx; at.z = sz; }
export function trip(cls: Cls, seed: number, bot: Bot, o: { alone?: boolean; route?: Stop[]; tries?: number; /** starts here, dressed and with their friends */ lvl?: number } = {}): Trip {
  const g = new Fight(seed, cls, true, 0, undefined, undefined, { at: 'kingsacre', seed, clock: 9, told: { ...FRESH(), deeds: ['cart', 'gate', 'wheel'] } }), r = rng(seed * 77), legs: Leg[] = []; g.grow.lvl = o.lvl ?? 2; if (o.lvl) { for (const i of Object.values(worn(cls, o.lvl, seed + 2).worn)) if (i) g.gear.add(i); if (!o.alone) for (const w of ['hob', 'maud'] as const) { g.company.join(w, o.lvl); g.company.come(w); } g.muster(); } dress(g); let downs = 0, secs = 0;
  for (const s of o.route ?? ROUTE) {
    if (typeof s !== 'string') { if ('joins' in s) { if (o.alone) continue; g.company.join(s.joins, g.grow.lvl); g.company.come(s.joins); g.muster(); dress(g); continue; } if ('duel' in s) { g.won(s.duel, g.grow.lvl); dress(g); continue; } const P = QUESTS[s.quest].pay; g.study(P.xp); if (P.item) g.gear.add(make(r, { lvl: g.tough, rare: P.item.rare, party: [cls], kind: P.item.kind })); dress(g); continue; }
    const D = PACKS.find((p) => p.id === s)!, land = D.land ?? 'kingsacre', leg: Leg = { id: s, land, lvl: g.grow.lvl, foe: 0, secs: 0, tries: 0, low: 1, flasks: 0, mates: g.mates.length }; if (g.at !== land) g.travel(land); const h = g.hero;
    for (; leg.tries < (o.tries ?? 4); ) {
      leg.tries++; if (h.dead) { g.restart(); if (g.at !== land) g.travel(land); } const p = g.packs.find((q) => q.id === s)!; if ((p.state as string) === 'done') break;
      // come from the side of the road, or from the door
      const from = D.x < 0 ? 0 : D.x, a = land === 'vault' ? (s === 'bones' ? 1.6 : s === 'store' ? -1.6 : 0) : Math.atan2(from - D.x, 60 - D.z), away = land === 'vault' ? 8 : 10, at = { x: D.x + Math.sin(a) * away, z: D.z + Math.cos(a) * away }; if (land === 'wood' || land === 'sett') enter(at, D, land); resolve(at, 0.5); h.x = at.x; h.z = at.z; h.vx = h.vz = 0; h.hp = h.max; h.heal = 0; h.flasks = h.st.flask.charges; h.dashes = h.st.dash.charges; h.keep(); for (const m of g.mates) { m.x = h.x + 1; m.z = h.z + 1; m.hp = m.max; m.keep(); }
      const go = around(bot, (f) => f.pack === s), mine = g.foes.filter((f) => f.pack === s && !f.mock); leg.foe = Math.max(...mine.map((f) => f.lvl)); let t = 0; for (; t < 150 && (p.state as string) !== 'done' && !h.dead; t += STEP) { g.step(go(g, t)); leg.low = Math.min(leg.low, h.hp / h.max); for (const d of g.spoils.lying.slice()) if (d.item) { g.gear.add(d.item); g.spoils.lying.splice(g.spoils.lying.indexOf(d), 1); } g.ev.length = 0; }
      leg.secs += t; if (t >= 150 - STEP * 2) stuck.push(`${cls} ${s} hero ${h.x.toFixed(1)},${h.z.toFixed(1)}: ${g.foes.filter((f) => f.alive && (f.pack === s || f.awake)).map((f) => `${f.pack === s ? '' : f.pack + ' '}${f.kind} ${f.state} ${f.x.toFixed(1)},${f.z.toFixed(1)} hp ${(f.hp / f.max).toFixed(2)}`).join('; ')}`); if (h.dead) { downs++; leg.low = 0; continue; } leg.flasks = h.st.flask.charges - h.flasks; break;
    }
    // the walk to the next group
    for (let t = 0; t < 14 && !h.dead; t += STEP) { g.step(none()); g.ev.length = 0; } secs += leg.secs; legs.push(leg); dress(g);
  }
  return { legs, g, downs, secs, lvl: g.grow.lvl };
}
