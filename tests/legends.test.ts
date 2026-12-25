import { describe, expect, it } from 'vitest';
import { ARM_IDS } from '../src/content/arms';
import { POWER_IDS, POWERS, usersOf, WEAPONS, type PowerId } from '../src/content/items';
import type { Cls } from '../src/content/look';
import type { FoeKind } from '../src/content/moves';
import { Fight, type Ev } from '../src/sim/fight';
import { Gear, starter } from '../src/sim/gear';
import { none, play } from './bots';

type Line = [FoeKind, number, number][];
/** the same scene with the plain weapon and with the legendary one made from it. Everybody stands still and can't die unless a test says so */
function scene(p: PowerId, cls: Cls, on: boolean, line: Line = [['harvester', 0, 2]]) { const gear = new Gear(cls), w = starter(cls); w.weapon = { ...w.weapon!, base: POWERS[p].base, ...(on ? { rare: 4 as const, power: p } : {}) }; gear.worn = w; const g = new Fight(2, cls, false, 0, gear); g.packs = []; g.foes = []; g.hero.x = 14; g.hero.z = 22; g.hero.face = 0; const L = g.bring(line.map(([k, x, z]) => [k, 14 + x, 22 + z])); for (const f of L) { f.rest = 999; f.hp = f.max = 9000; } g.hero.power = 60; return { g, h: g.hero, L }; }
const at = { ...none(), ax: 14, az: 24 }, press = (k: string) => ({ ...at, press: { [k]: true } }), hold = { ...at, heavy: true, press: { heavy: true } };
const both = <T>(f: (on: boolean) => T): [T, T] => [f(false), f(true)], count = (t: Ev['t']) => { let n = 0; return { see: (_g: Fight, ev: Ev[]) => { n += ev.filter((e) => e.t === t).length; }, get n() { return n; } }; };

describe('legendary weapons', () => {
  it('every weapon type has one, and only people who can use it find it', () => { for (const a of ARM_IDS) expect(POWER_IDS.some((p) => WEAPONS[POWERS[p].base]?.arm === a), a).toBe(true); for (const p of POWER_IDS) { const { base, cls } = POWERS[p]; if (cls && base in WEAPONS) expect(usersOf(base), p).toContain(cls); } });
  it('Tenor Bell strikes twice', () => { for (const c of ['warden', 'cantor'] as const) { const [a, b] = both((on) => { const { g, L } = scene('tenor', c, on); g.step(press('heavy')); play(g, 2, () => at); return 9000 - L[0]!.hp; }); expect(b, c).toBeGreaterThan(a * 1.25); } });
  it('the ball whirls wider', () => { const [a, b] = both((on) => { const { g, L } = scene('longer', 'warden', on, [['harvester', 3.9, 0]]); g.step(hold); play(g, 1, () => ({ ...at, heavy: true }), () => { L[0]!.x = 17.9; L[0]!.z = 22; }); return 9000 - L[0]!.hp; }); expect(a).toBe(0); expect(b).toBeGreaterThan(20); });
  it('the last hammer blow shakes everybody', () => { const [a, b] = both((on) => { const { g } = scene('boy', 'warden', on), n = count('shock'); play(g, 4, () => ({ ...at, light: true }), n.see); return n.n; }); expect(a).toBe(0); expect(b).toBeGreaterThan(0); });
  it('a kill loads the next heavy', () => { const [a, b] = both((on) => { const { g, L } = scene('closing', 'reaver', on, [['harvester', 0, 2], ['levy', 0.4, 2.3]]); g.kill(L[1]!, [0, 0, 0], false); g.step(press('heavy')); play(g, 1.5, () => at); return 9000 - L[0]!.hp; }); expect(b).toBeGreaterThan(a * 2); });
  it('stones go home', () => { const [a, b] = both((on) => { const { g, L } = scene('manners', 'cantor', on, [['birdscarer', 0, 8]]), n = count('return'); L[0]!.rest = 0; g.step(hold); play(g, 5, (_q, t) => ({ ...at, heavy: true, press: t % 3.6 < 0.01 ? { heavy: true } : {} }), n.see); return n.n; }); expect(a).toBe(0); expect(b).toBeGreaterThan(0); });
  it('more pages', () => { const [a, b] = both((on) => { const { g } = scene('forty', 'cantor', on); let most = 0; g.step(press('heavy')); play(g, 1.2, () => at, (q) => { most = Math.max(most, q.shots.filter((s) => s.kind === 'page').length); }); return most; }); expect(b).toBe(a + POWERS.forty.v); });
  it('bolts go through, and still leave their note', () => { const [a, b] = both((on) => { const { g, L } = scene('rabbits', 'cantor', on, [['harvester', 0, 3], ['harvester', 0, 5]]); g.step(press('light')); play(g, 0.8, () => at); return [9000 - L[1]!.hp, g.notes.length]; }); expect(a[0]).toBe(0); expect(b[0]).toBeGreaterThan(5); expect(b[1]).toBeGreaterThan(0); });
  it('a blow turned aside buys a second', () => { const [a, b] = both((on) => { const { g, h, L } = scene('after', 'reaver', on); g.step(hold); play(g, 0.05, () => ({ ...at, heavy: true })); g.hurt(40, 0, -1, false, L[0]!); play(g, 0.5, () => at); g.hurt(40, 0, 1, false, L[0]!); return h.max - h.hp; }); expect(a).toBeGreaterThan(5); expect(b).toBe(0); });
  it('nobody there', () => { const [a, b] = both((on) => { const { g } = scene('nobody', 'reaver', on); let crits = 0, hits = 0; g.step(press('heavy')); play(g, 0.8, () => ({ ...at, light: true }), (_g, ev) => { for (const e of ev) if (e.t === 'hit') { hits++; if (e.crit) crits++; } }); return crits / Math.max(1, hits); }); expect(a).toBeLessThan(0.6); expect(b).toBe(1); });
  it('timber', () => { const [a, b] = both((on) => { const { g, L } = scene('timber', 'reaver', on); L[0]!.max = 1000; L[0]!.hp = 240; play(g, 0.8, (_g, t) => (t < 0.01 ? press('light') : at)); return L[0]!.alive; }); expect(a).toBe(true); expect(b).toBe(false); });
  it('the charge is free', () => { const [a, b] = both((on) => { const { g, h } = scene('straight', 'reaver', on, []); g.step(hold); play(g, 1.1, () => ({ ...at, az: 60, heavy: true })); return h.power; }); expect(b).toBeGreaterThan(a + 10); });
  it('one bolt, two people', () => { const [a, b] = both((on) => { const { g, L } = scene('birds', 'harrier', on, [['harvester', 0, 4], ['harvester', 3.5, 5]]); play(g, 1.2, () => ({ ...at, light: true })); return 9000 - L[1]!.hp; }); expect(a).toBe(0); expect(b).toBeGreaterThan(10); });
});
