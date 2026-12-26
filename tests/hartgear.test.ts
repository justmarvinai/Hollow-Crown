/** What comes out of Hartwood: nine legendary powers, hides sewn into armour, and where which set is found */
import { describe, expect, it } from 'vitest';
import { ABILITIES, type AbilityId } from '../src/content/abilities';
import { POWERS, SETS, type PowerId } from '../src/content/items';
import type { Cls } from '../src/content/look';
import { MOVES, type FoeKind } from '../src/content/moves';
import { LINING } from '../src/content/trades';
import { visit } from '../src/sim/field';
import { Fight, type Ev } from '../src/sim/fight';
import { checkItem, Gear, make, might, setOf, slotFor, starter, type Item } from '../src/sim/gear';
import { rng } from '../src/sim/math';
import { ignite, setSnare } from '../src/sim/wood';
import { grown, none, play } from './bots';

const both = <T>(f: (on: boolean) => T): [T, T] => [f(false), f(true)];
const piece = (base: string, o: Partial<Item> = {}): Item => ({ id: 50, base, rare: 0, lvl: 9, q: 50, stats: [], ...o });
/** somebody in the same armour with and without the power in it, and people who stand still around them */
function scene(p: PowerId, cls: Cls, on: boolean, line: [FoeKind, number, number][], skill?: AbilityId) { const G = new Gear(cls), i = piece(POWERS[p].base, on ? { rare: 4, power: p } : { rare: 4 }); G.worn = starter(cls); G.worn[slotFor(cls, G.worn, i)] = i; const g = new Fight(2, cls, false, 0, G, skill ? grown(cls, 40, [], { [ABILITIES[skill].key]: skill }) : undefined); g.packs = []; g.foes = []; Object.assign(g.hero, { x: 14, z: 22, face: 0, power: 100 }); const L = g.bring(line.map(([k, x, z]) => [k, 14 + x, 22 + z])); for (const f of L) { f.rest = 999; f.hp = f.max = 9000; } return { g, h: g.hero, L }; }
const HIT = MOVES.headsman!.hits[0]!, at = { ...none(), ax: 14, az: 26 }, press = (k: string) => ({ ...at, press: { [k]: true } }), cast = (g: Fight, s: AbilityId, secs: number) => { const all: Ev[] = []; g.step(press(ABILITIES[s].key)); play(g, secs, () => at, (_g, ev) => void all.push(...ev)); return all; };

describe('nine legendary powers', () => {
  it('Room for One More: the more there are, the less each blow does, up to a limit', () => { const lose = (on: boolean, n: number) => { const { g, h, L } = scene('room', 'warden', on, Array.from({ length: n }, (_, i) => ['harvester', Math.sin(i) * 2, Math.cos(i) * 2])); for (const f of L) f.state = 'stalk'; const a = h.hp; g.hurt(40, 0, 1, false, L[0]!); return a - h.hp; }; expect(lose(true, 1) / lose(false, 1)).toBeCloseTo(0.95, 1); expect(lose(true, 4) / lose(false, 4)).toBeCloseTo(0.8, 1); expect(lose(true, 9) / lose(false, 9)).toBeCloseTo(0.7, 1); });
  it('A Bigger Fish: whoever stands next to it comes along', () => { const [a, b] = both((on) => { const { g, h, L } = scene('bigger', 'warden', on, [['harvester', 0, 7], ['harvester', 1.6, 7.3]], 'hook'); cast(g, 'hook', 1.1); return Math.hypot(L[1]!.x - h.x, L[1]!.z - h.z); }); expect(b, `${a}`).toBeLessThan(a - 2); });
  it('Gone Away: a kill gives a dash back', () => { const [a, b] = both((on) => { const { g, h, L } = scene('away', 'reaver', on, [['harvester', 0, 2]]); h.dashes = 0; g.kill(L[0]!, [0, 0, 0], false); return h.dashes; }); expect(a).toBe(0); expect(b).toBe(1); });
  it('The Long Lead: more damage for everybody who came along', () => { const [a, b] = both((on) => { const { g, L } = scene('lead', 'reaver', on, [['harvester', 0, 2]]); for (const m of ['hob', 'maud'] as const) g.company.join(m, 9); g.muster(); let s = 0; for (let i = 0; i < 60; i++) s += g.strike(L[0]!, 100, HIT, 0, 1, 'light1', 0, 0); return s; }); expect(b / a).toBeCloseTo(1 + 2 * POWERS.lead.v, 1); });
  it('Harp String: the wire outlasts more than two people', () => { const [a, b] = both((on) => { const { g } = scene('harp', 'harrier', on, [], 'wire'); cast(g, 'wire', 1.2); return g.wires[0]?.trips ?? 0; }); expect(a).toBeLessThan(10); expect(b).toBe(99); });
  it('Mind Your Heads: people around the landing fall over', () => { const [a, b] = both((on) => { const { g, L } = scene('heads', 'reaver', on, [['harvester', 0, 5], ['harvester', 3, 5]], 'headsman'); let down = false; g.step({ ...press(ABILITIES.headsman.key), az: 27 }); play(g, 2, () => ({ ...at, az: 27 }), () => { down ||= L[1]!.state === 'down'; }); return down; }); expect(a).toBe(false); expect(b).toBe(true); });
  it("Five More Minutes: the first blow doesn't wake anybody, the second does", () => { const [a, b] = both((on) => { const { g, L } = scene('minutes', 'cantor', on, [['harvester', 0, 2]]); g.doze(L[0]!, 9); const hit = () => { g.strike(L[0]!, 10, HIT, 0, 1, 'light1', 0, 0); return L[0]!.state === 'sleep'; }; return [hit(), hit()]; }); expect(a).toEqual([false, false]); expect(b).toEqual([true, false]); });
  it('On Tiptoe: wire stays open under you', () => { const [a, b] = both((on) => { visit('wood'); try { const { g, h } = scene('tiptoe', 'cantor', on, []); g.snares = []; setSnare(g, h.x, h.z, 0); play(g, 1.5, none); return h.snared > 0 || g.snares.some((s) => s.shut > 0); } finally { visit('kingsacre'); } }); expect(a).toBe(true); expect(b).toBe(false); });
  it('Do Not Pick: whoever is close when you are hit is thrown off balance, and then not for a while', () => { const { g, L } = scene('petals', 'cantor', true, [['harvester', 0, 2], ['harvester', 0, 6]]), n = () => g.ev.filter((e) => e.t === 'petals').length; g.ev.length = 0; g.hurt(20, 0, 1, false, L[0]!); expect(n()).toBe(1); expect(L[0]!.state).toBe('stagger'); expect(L[1]!.state).not.toBe('stagger'); g.hero.safe = 0; g.hurt(20, 0, 1, false, L[0]!); expect(n()).toBe(1); });
});

describe('hides', () => {
  it('two of them and some money line one piece, and five pieces are a quarter', () => {
    const G = new Gear('warden'), W = G.worn, c = G.linedCost(W.helm!, 'fire'); expect(G.line(W.helm!.id, 'fire')).toBe(false); expect(G.line(W.weapon!.id, 'fire')).toBe(false);
    G.coins = 9999; Object.assign(G.pouch, { boarhide: 9, deerhide: 9 }); for (const s of ['helm', 'chest', 'hands', 'legs'] as const) expect(G.line(W[s]!.id, 'fire'), s).toBe(true); expect(G.pouch.boarhide).toBe(1); expect(G.coins).toBeLessThanOrEqual(9999 - c.coins); expect(G.line(W.helm!.id, 'fire'), 'twice the same').toBe(false); expect(G.line(W.boots!.id, 'fire'), 'one hide is not enough').toBe(false); expect(G.line(W.boots!.id, 'light')).toBe(true);
    const m = might('warden', W); expect(m.fire).toBeCloseTo(4 * LINING.share); expect(m.light).toBeCloseTo(LINING.share);
  });
  it('fire does less, and is out sooner', () => { const burn = (n: number) => { const G = new Gear('warden'); (['helm', 'chest', 'hands', 'legs', 'boots'] as const).slice(0, n).forEach((s) => (G.worn[s]!.lined = 'fire')); const g = new Fight(2, 'warden', false, 0, G); g.foes = []; g.packs = []; const a = g.hero.hp; ignite(g, g.hero); let t = 0; play(g, 5, none, () => { if (g.hero.burn > 0) t++; }); return [a - g.hero.hp, t] as const; }, a = burn(0), b = burn(5); expect(b[0]).toBeLessThan(a[0] * 0.8); expect(b[1]).toBeLessThan(a[1]); });
  it('a lining survives saving, nonsense does not', () => { const i = piece('verderer.helm', { lined: 'light' }); expect(checkItem(JSON.parse(JSON.stringify(i)))?.lined).toBe('light'); expect(checkItem({ ...i, lined: 'jam' })?.lined).toBeUndefined(); });
});

describe('where things come from', () => {
  const count = (home: 'fields' | 'wood', lvl: number) => { const r = rng(6), n = { fields: 0, wood: 0, own: 0 }, P = { fields: 0, wood: 0 }; for (let i = 0; i < 4000; i++) { const q = make(r, { lvl, rare: i % 5 as 0, party: ['warden'], home }), s = setOf(q.base); if (s) n[SETS[s].from ?? 'own']++; if (q.power) P[SETS[setOf(POWERS[q.power].base)!]?.from === 'wood' ? 'wood' : 'fields']++; } return { n, P }; };
  it('Hartwood gives what is worn in Hartwood, the fields never do', () => { const F = count('fields', 6), W = count('wood', 11); expect(F.n.wood).toBe(0); expect(F.P.wood).toBe(0); expect(W.n.wood).toBeGreaterThan(W.n.fields * 1.8); expect(W.n.fields).toBeGreaterThan(0); expect(W.P.wood).toBeGreaterThan(20); });
});
