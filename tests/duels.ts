/** Make-believe players for the duels. How well they press and how well they plan are two different things */
import { SKILL_DUEL, type Skill } from '../src/content/duel';
import type { Cls } from '../src/content/look';
import type { MateId } from '../src/content/mates';
import type { FieldWork } from '../src/content/town';
import { type OfficerId } from '../src/content/duel';
import { LAIRS } from '../src/content/town';
import type { Huntmaster } from '../src/sim/huntmaster';
import { Duel, type Cmd, type Fighter } from '../src/sim/duel';
import { Fight, STEP } from '../src/sim/fight';
import { SLOTS } from '../src/content/items';
import { Gear, make, starter } from '../src/sim/gear';
import { Growth } from '../src/sim/growth';
import type { Fellow } from '../src/sim/company';
import { knacksOf } from '../src/content/mates';
import { nodesOf } from '../src/content/nodes';
import { rng } from '../src/sim/math';

/** press = how often a press lands, best = how often it is a perfect one, plan = watches what he is about to do */
export type Hand = { press: number; best: number; plan: number; parry: number };
export const CLUMSY: Hand = { press: 0.25, best: 0.05, plan: 0, parry: 0 }, NEW: Hand = { press: 0.5, best: 0.15, plan: 0.6, parry: 0.02 }, FAIR: Hand = { press: 0.65, best: 0.25, plan: 1, parry: 0.05 }, SHARP: Hand = { press: 0.93, best: 0.6, plan: 1, parry: 0.4 };
export type Told = { won: boolean; secs: number; turns: number; phase: number; left: number; lost: string; duel: Duel; downs: number };

/** the setup: somebody of this level with these people */
export function meet(cls: Cls, gear: Gear, grow: Growth, mates: MateId[], o: { rows?: Partial<Record<'you' | MateId, 0 | 1>>; seed?: number; quick?: boolean; auto?: boolean; roles?: Partial<Record<MateId, 0 | 1>>; before?: Partial<Record<FieldWork, boolean>>; officer?: OfficerId } = {}): Duel {
  const g = new Fight(o.seed ?? 1, cls, false, 0, gear, grow, { at: LAIRS[o.officer ?? 'reeve'].to }); g.gear.worn = gear.worn; for (const w of mates) { g.company.join(w, grow.lvl); if (o.roles?.[w] !== undefined) g.company.all[w]!.role = o.roles[w]!; taught(g.company.all[w]!, grow.lvl); } g.equip(true); g.muster(); return new Duel(g, { rows: o.rows, seed: o.seed ?? 1, quick: o.quick ?? true, auto: o.auto, before: o.before, officer: o.officer });
}
/** a whole set of ordinary things for this level */
export const worn = (cls: Cls, lvl: number, seed = 3) => { const G = new Gear(cls), r = rng(seed); G.worn = starter(cls); for (const s of SLOTS) G.worn[s] = make(r, { lvl, rare: 1, party: [cls], kind: s.startsWith('charm') ? 'charm' : (s as 'helm') }); return G; };
/** somebody of this level who has spent their points: first on what makes their three abilities stronger, then on whatever is next */
export const skilled = (cls: Cls, lvl: number) => { const g = new Growth(cls), mine = new Set(Object.values(g.keys)); g.lvl = lvl; for (let n = 0; n < 60 && g.points > 0; n++) { const L = nodesOf(cls).filter((q) => g.can(q.id) === 'yes'), p = L.find((q) => q.up && mine.has(q.up)) ?? L.find((q) => q.key) ?? L[0]; if (!p) break; g.set(p.id); } return g; };
/** and a companion: the job they have first, then what always counts */
export const taught = (own: Fellow, lvl: number) => { for (let n = 0; n < 12 && own.points(lvl) > 0; n++) { const p = knacksOf(own.who).filter((k) => (k.row === own.role || k.row === 2) && own.may(k.id, lvl) === 'yes')[n % 2] ?? knacksOf(own.who).find((k) => own.may(k.id, lvl) === 'yes'); if (!p) break; own.take(p.id, lvl); } };
const use = (d: Duel, f: Fighter, id: Skill, at?: number): Cmd | null => { const c: Cmd = { k: 'skill', id, at }; return d.may(f, c) === 'yes' ? c : null; };
/** what a sensible person would do now */
export function sensible(d: Duel, f: Fighter): Cmd {
  const I = d.him.intent, m = d.him.moves[I.move]!, next = d.order(6), soon = next.findIndex((q) => q.f === d.boss), before = next.slice(1, soon < 0 ? 6 : soon).some((q) => q.f === f), low = [...d.standing].sort((a, b) => a.share - b.share)[0]!, strike: Cmd = { k: 'strike', at: d.boss.id }, away = f.last;
  const down = d.us.find((o) => o.out), threat = d.him.threat(f), big = threat > f.b.hp * 0.8 || m.sign; if (down && !(m.sign && !before)) return { k: 'help', at: down.id }; const tied = d.us.find((o) => o !== f && o.has('tied')); if (tied && d.resolve < 2) return { k: 'help', at: tied.id };
  // he has one of you picked out: somebody who can take it steps in, just before he lets go
  if (d.him.marks) {
    const H = d.him as Huntmaster, may = (c: Cmd) => d.may(f, c) === 'yes', aims = d.mark && d.mark !== f && I.at === d.mark; if (aims && !before && may({ k: 'mark' }) && (H.phase === 2 || m.sign || (d.mark!.share < 0.4 && f.share > 0.6))) return { k: 'mark' }; if (may({ k: 'horn' }) && (H.phase === 2 ? H.counted >= 10 : H.phase === 1 && low.share < 0.4)) return { k: 'horn' };
    if (H.up) for (const id of f.skills) if (SKILL_DUEL[id].at === 'all' || ['hook', 'drawn', 'under', 'pipe'].includes(id)) { const c = use(d, f, id, d.boss.id); if (c && SKILL_DUEL[id].at !== 'us') return c; }
  }
  // before something heavy
  if (!before && threat > 0 && (big || (I.move === 'rope' && I.at === f))) { for (const id of f.skills) if (['gate', 'lowwall', 'feint', 'strawman', 'crossed', 'banner', 'last', 'ground'].includes(id)) { const c = use(d, f, id); if (c && !(d.party.has('gate') || d.party.has('straw') || (id === 'banner' && d.party.has('banner')) || f.on.has(id as never))) return c; } if (I.at === f || m.sign) return { k: 'guard' }; }
  if (low.share < 0.45) { for (const id of f.skills) if (['tend', 'requiem', 'bright', 'last'].includes(id)) { const c = use(d, f, id, low.id); if (c) return c; } if (d.flasks > 0) return { k: 'flask', at: low.id }; }
  const all = f.skills.filter((id) => SKILL_DUEL[id].at === 'all' && SKILL_DUEL[id].kind).map((id) => use(d, f, id)).find(Boolean); if (d.sheaves.length >= 2 && d.him.phase !== 1) return all ?? { k: 'cut' }; if (d.sheaves.length === 1 && I.move === 'bind') return { k: 'cut' }; const hand = d.hands.find((h) => h.up); if (hand && (d.load >= 2 || d.hands.filter((h) => h.up).length > 1)) return all ?? { k: 'strike', at: hand.id };
  // otherwise: whatever he is weak to, then whatever hurts
  const L = f.skills.map((id) => ({ id, S: SKILL_DUEL[id], c: use(d, f, id, d.boss.id) })).filter((q) => q.c && q.S.power?.length).map((q) => { const p = q.S.power!.reduce((s, x) => s + x, 0) * (q.S.spend ? Math.max(q.S.spend, d.resolve) : 1); return { ...q, v: (p / Math.max(1, d.cost(f, q.id))) * (q.S.kind && d.him.weak.includes(q.S.kind) ? 1.7 : 1) * d.him.takes(q.S.kind ?? 'blunt') * (f.last === q.id && d.him.phase === 2 ? 0.3 : 1) }; }).sort((a, b) => b.v - a.v)[0]; if (L && (d.resolve >= 5 || (d.broken && d.resolve >= 3))) return L.c!;
  if (d.resolve >= 4) for (const id of f.skills) if (['blood', 'trophy', 'harvest', 'choir', 'quiver', 'hawk', 'round', 'banner', 'apron'].includes(id) && !f.on.has(id as never) && !d.boss.on.has(id as never) && !d.party.has(id as never)) { const c = use(d, f, id); if (c) return c; } if (d.him.phase === 2 && away === 'strike' && f.flowers >= 1) return hand ? { k: 'strike', at: hand.id } : { k: 'guard' }; return strike;
}
/** holds down the first button */
export const plain = (d: Duel, f: Fighter): Cmd => { const down = d.us.find((o) => o.out); if (down) return { k: 'help', at: down.id }; const id = f.skills.find((s) => SKILL_DUEL[s].power?.length); return (id && use(d, f, id, d.boss.id)) || { k: 'strike', at: d.boss.id }; };

export function fight(d: Duel, hand: Hand, seed = 5, most = 1500, each?: (d: Duel) => void): Told {
  const r = rng(seed), mind = new Map<number, { how: 'hit' | 'guard' | 'parry'; at: number }>(); let t = 0, wait = 0, downs = 0, choose = 0;
  for (; t < most && d.mode !== 'over'; t += STEP) {
    if (d.ready) { if (choose++ > 60) { choose = 0; const c = (r() < hand.plan ? sensible : plain)(d, d.actor!); if (!d.give(c)) if (!d.give({ k: 'strike', at: d.boss.id })) throw new Error(`stuck: ${JSON.stringify(c)}`); } } wait = 0;
    for (const b of d.beats) if (!b.q && b.pressed === null && !b.spoilt) { let q = mind.get(b.id); if (!q) { const hits = r() < hand.press, late = hits ? (b.ours ? (r() < hand.best ? (r() - 0.5) * 0.08 : -0.06 - r() * 0.065) : -0.03 - r() * 0.05) : r() < 0.5 ? -0.4 : 1; q = { how: b.ours ? 'hit' : r() < hand.parry && !b.sign ? 'parry' : 'guard', at: b.at + late }; mind.set(b.id, q); } if (d.clock >= q.at) d.press(q.how); }
    d.step(); each?.(d); for (const e of d.ev) if (e.t === 'down') downs++; d.ev.length = 0; d.g.ev.length = 0;
  } void wait; return { won: d.won, secs: d.time, turns: d.turns, phase: d.him.phase, left: d.boss.share, lost: d.fatal?.move ?? '', duel: d, downs };
}
