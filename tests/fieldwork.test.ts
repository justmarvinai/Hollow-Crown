/** What you do in the fields changes the Reeve, and what you leave alone pays. Going home on the map, and how strong people are */
import { afterEach, describe, expect, it } from 'vitest';
import { PACKS, RESTS } from '../src/content/packs';
import { FIELDWORK, type FieldWork } from '../src/content/town';
import { LANDS, resolve, visit, type LandId } from '../src/sim/field';
import { Fight } from '../src/sim/fight';
import type { Reeve } from '../src/sim/reeve';
import { FRESH } from '../src/sim/story';
import { FAIR, fight, meet, skilled, worn } from './duels';
import { grown } from './bots';

afterEach(() => visit('kingsacre'));
const idle = () => ({ mx: 0, mz: 0, ax: 0, az: 0, light: false, heavy: false, press: {} });
const all = (v: boolean) => Object.fromEntries(FIELDWORK.reeve.map((k) => [k, v])) as Record<FieldWork, boolean>;
const duel = (before: Partial<Record<FieldWork, boolean>>, seed = 1) => meet('warden', worn('warden', 9, seed), skilled('warden', 9), ['hob', 'maud'], { seed, before });
const seen = (before: Partial<Record<FieldWork, boolean>>) => { const d = duel(before), L = new Set<string>(); let hands = 0, straw = false, open = 0; fight(d, FAIR, 5, 1500, (q) => { hands = Math.max(hands, q.hands.length); straw ||= (q.him as Reeve).straw; if (q.boss.on.has('open')) open++; for (const e of q.ev) if (e.t === 'line') L.add(e.k); }); return { lines: L, hands, straw, open }; };

describe('before the Reeve', () => {
  it('nothing done: he has his straw and his people', () => { const s = seen(all(false)); expect(s.straw).toBe(true); expect(s.hands).toBeGreaterThan(0); expect(s.lines.has('alone')).toBe(false); });
  it('the barn is gone: no straw from the start', () => { const d = duel({ barn: true }); expect((d.him as Reeve).straw).toBe(false); expect(seen({ barn: true }).straw).toBe(false); });
  it('the mill is open: he calls and nobody comes', () => { const s = seen({ mill: true }); expect(s.hands).toBe(0); expect(s.lines.has('alone')).toBe(true); expect(s.open).toBeGreaterThan(0); });
  it('his book says what he will do', () => { const d = duel({ book: true }); let ok = 0, n = 0, said: string[] = [], was = d.him.intent.move, phase = d.him.phase; fight(d, FAIR, 5, 1500, (q) => { if (q.him.phase !== phase) { phase = q.him.phase; said = []; was = q.him.intent.move; } if (q.him.intent.move !== was || !said.length) { if (said.length && was !== q.him.intent.move) { n++; if (said[0] === q.him.intent.move) ok++; } was = q.him.intent.move; said = q.him.ahead(2); expect(said.length).toBe(2); } }); expect(n).toBeGreaterThan(4); expect(ok / n).toBeGreaterThan(0.85); });
  it('makes it easier, bit by bit', () => { const rate = (b: Record<FieldWork, boolean>) => { let won = 0, left = 0; for (let i = 1; i <= 8; i++) { const r = fight(duel(b, i), { press: 0.45, best: 0.12, plan: 0.6, parry: 0 }, i + 5); won += +r.won; left += r.turns; } return { won: won / 8, turns: left / 8 }; }; const a = rate(all(false)), b = rate(all(true)); expect(b.won).toBeGreaterThanOrEqual(a.won); expect(b.turns).toBeLessThan(a.turns); }, 30000);
  it('what you leave alone is worth an epic each, and a barn that still stands feeds the town', () => {
    const pay = (...deeds: string[]) => { const g = new Fight(5, 'warden', true, 0, undefined, undefined, { at: 'upper', told: { ...FRESH(), deeds: ['cart', 'gate', ...deeds] } }), r = g.won('reeve', 9); return { g, epics: r.items.filter((i) => i.rare === 3).length }; };
    const none = pay(), some = pay('barn'), every = pay('barn', 'mill', 'book'); expect(none.epics).toBe(every.epics + 3); expect(some.epics).toBe(every.epics + 2); expect(none.g.story.deeds.has('fed')).toBe(true); expect(some.g.story.deeds.has('fed')).toBe(false); expect(none.g.story.mealCost('beef')).toBeLessThan(some.g.story.mealCost('beef'));
  });
});

describe('the bench on Mill Hill', () => {
  const sit = () => { const g = new Fight(5, 'warden', true, 0, undefined, undefined, { at: 'upper' }), b = RESTS.find((r) => r.id === 'hill')!; g.foes = []; g.packs = []; g.hero.x = b.x + 1; g.hero.z = b.z + 1; g.hero.hp = 20; g.hero.keep(); g.step({ ...idle(), press: { use: true } }); return { g, b }; };
  const run = (g: Fight, secs: number, more = {}) => { for (let t = 0; t < secs; t += 1 / 120) g.step({ ...idle(), ...more }); };
  it('you sit for as long as you like, and it counts as a rest', () => { const { g, b } = sit(); expect(g.hero.move).toBe('perch'); run(g, 40); expect(g.hero.move).toBe('perch'); expect(g.home).toBe('hill'); expect(g.hero.hp).toBe(g.hero.max); expect(Math.hypot(g.hero.x - b.x, g.hero.z - b.z)).toBeLessThan(0.72); });
  it('any key gets you up, and then you can walk', () => { for (const k of [{ mx: 1 }, { light: true }, { press: { use: true } }]) { const { g } = sit(); run(g, 2); g.step({ ...idle(), ...k }); expect(g.hero.move).toBe('arise'); const x = g.hero.x; run(g, 1.4, { mx: 1 }); expect(g.hero.move).toBeNull(); expect(g.hero.x).toBeGreaterThan(x + 1); } });
});

describe('where to get things', () => {
  it('looks around where you are first', () => { const g = new Fight(5, 'warden', true, 0, undefined, undefined, { at: 'upper' }), S = g.story; S.at.ore = { g: 1, n: 0, got: [] } as any; S.follow = 'ore'; const p = g.goalIn('upper')!; expect(LANDS.upper.nodes!.some((n) => n.k === 'iron' && n.x === p.x && n.z === p.z)).toBe(true); g.travel('kingsacre'); const q = g.goalIn('kingsacre')!; expect(LANDS.kingsacre.nodes!.some((n) => n.k === 'iron' && n.x === q.x && n.z === q.z)).toBe(true); });
});

describe('how strong people are', () => {
  it('they keep up with you, until the land has nothing more to give', () => { for (const at of ['kingsacre', 'upper', 'vault'] as LandId[]) for (const lvl of [1, 3, 7, 20]) { const g = new Fight(3, 'warden', true, 0, undefined, grown('warden', lvl), { at }), top = LANDS[at].levels![1]; for (const p of PACKS) if ((p.land ?? 'kingsacre') === at) for (const f of g.foes.filter((q) => q.pack === p.id && !q.named)) { expect(f.lvl, p.id).toBe(Math.max(p.lvl, Math.min(top, lvl))); } } });
  it('whoever you haven\'t met yet notices when you get better, also behind the gate', () => { const g = new Fight(3, 'warden', true, 0, undefined, grown('warden', 5), { at: 'upper' }), f = g.foes.find((q) => q.pack === 'acregate')!, hp = f.max; expect(f.lvl).toBe(6); g.travel('kingsacre'); g.grow.lvl = 7; g.study(9999); expect(g.grow.lvl).toBeGreaterThan(7); g.travel('upper'); expect(f.lvl).toBe(8); expect(f.max).toBeGreaterThan(hp); expect(f.hp).toBe(f.max); });
});

describe('going home on the map', () => {
  it('only to where you have rested, only when nobody is after you, and always somewhere free', () => {
    const g = new Fight(5, 'warden', true, 0, undefined, grown('warden', 5), { at: 'upper', told: { ...FRESH(), deeds: ['cart', 'gate'] } }); expect(g.mayGo('horse')).toBe(false); expect(g.goHome('horse')).toBe(false); for (const r of RESTS) g.story.rested.add(r.id); g.company.join('hob', 5); g.muster();
    expect(g.mayGo('candles')).toBe(false); g.travel('kingsacre'); for (const f of g.foes) if (f.pack === 'candles') { f.poor = true; g.kill(f, [0, 1, 0], false); } for (let i = 0; i < 9; i++) g.step(idle()); for (const p of ['wood', 'upper'] as const) { g.travel(p); for (const f of g.foes) if (f.pack === 'kingoak') { f.poor = true; g.kill(f, [0, 1, 0], false); } for (let i = 0; i < 9; i++) g.step(idle()); }
    for (const r of RESTS) { expect(g.goHome(r.id), r.id).toBe(true); expect(g.at).toBe(r.land); expect(Math.hypot(g.hero.x - r.x, g.hero.z - r.z)).toBeLessThan(r.r); expect(resolve({ x: g.hero.x, z: g.hero.z }, 0.42), r.id).toBe(false); for (let i = 0; i < 40; i++) g.step(idle()); if (!r.by) expect(g.camp()?.id, r.id).toBe(r.id); for (const m of g.mates) expect(Math.hypot(m.x - g.hero.x, m.z - g.hero.z)).toBeLessThan(5); }
    g.goHome('wayside'); const f = g.foes.find((o) => o.alive && !o.mock)!; g.hero.x = f.x + 2; g.hero.z = f.z; g.wake(f, true); for (let i = 0; i < 60; i++) g.step(idle()); expect(g.mayGo('cart')).toBe(false);
  });
});
