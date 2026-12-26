/** Hob and Maud: walking along, orders, their own moves, all their knacks, going down and getting up. */
import { afterEach, describe, expect, it } from 'vitest';
import type { Cls } from '../src/content/look';
import { TRAITS, TRAIT_IDS, WEAPONS, type StatId, type TraitId } from '../src/content/items';
import { DOWN, KNACKS, knackPoints, knacksOf, MATE_IDS, MATES, STANCES, THEIRS, TRICKS, type MateId } from '../src/content/mates';
import { BANTER, BARKS, KNACK_TEXT, ROLE_TEXT, STANCE_TEXT, TRICK_TEXT } from '../src/content/text/mates';
import { resolve, visit } from '../src/sim/field';
import { Fight, STEP, type Ev, type Foe, type Input } from '../src/sim/fight';
import { might, type Item } from '../src/sim/gear';
import { K, KW, sprung, wound, type Mate } from '../src/sim/mate';
import { LANDS } from '../src/sim/field';
import { clear, route } from '../src/sim/path';
import { armed, careful, careless, grown, none, play, TROUBLE, type Line } from './bots';

afterEach(() => visit('kingsacre'));
type Who = [MateId, 0 | 1, ...string[]][];
/** an empty meadow, you, and these people with these knacks */
function squad(cls: Cls, who: Who, line: Line = [], lvl = 1, seed = 2) {
  const g = new Fight(seed, cls, false, 0, armed(cls), grown(cls, lvl)); for (const [w, role, ...L] of who) { g.company.join(w, lvl); const f = g.company.all[w]!; f.role = role; for (const k of L) f.knacks.add(k); } g.muster(); g.hero.x = 14; g.hero.z = 22; g.hero.face = 0; g.hero.keep(); g.mates.forEach((m, i) => { m.dress(lvl, true); m.x = 12.8 + i * 2.4; m.z = 20.8; m.face = 0; m.keep(); }); const L = g.bring(line.map(([k, x, z]) => [k, 14 + x, 22 + z]), lvl); return { g, h: g.hero, L, m: g.mates[0]!, n: g.mates[1]! };
}
const run = (g: Fight, secs: number, i: Partial<Input> = {}) => { const out: Ev[] = []; play(g, secs, () => ({ ...none(), ax: g.hero.x, az: g.hero.z + 5, ...i }), (_g, ev) => { out.push(...ev); }); return out; };
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), still = (L: Foe[], hp = 9999) => { for (const f of L) { f.rest = 99; f.hp = f.max = hp; } }, down = (g: Fight, m: Mate) => { m.safe = 0; wound(g, m, 1e6, 1, 0, true, null); expect(m.state).toBe('down'); };
const THREE: Line = [['harvester', 0, 2.4], ['harvester', 1.6, 2.8], ['harvester', -1.6, 2.8]];

describe('walking along', () => {
  it('finds a way round walls', () => { visit('kingsacre'); for (const [a, b] of [[[5, 12], [38, 13]], [[-3, 30], [-30, 8]], [[-20, -20], [36, -22]], [[2, -30], [2, -36]]] as [[number, number], [number, number]][]) { const A = { x: a[0], z: a[1] }, B = { x: b[0], z: b[1] }, p = route(A, B); expect(p, `${a} to ${b}`).toBeTruthy(); let at = A; for (const [x, z] of p!) { expect(clear(at, { x, z }), `${a} to ${b} at ${x}, ${z}`).toBe(true); at = { x, z }; } } });
  it('stays with you across the whole field, and never inside anything', () => {
    const g = new Fight(3, 'reaver'); g.foes = []; g.packs = []; g.company.join('hob', 1); g.company.join('maud', 1); g.muster(); const way: [number, number][] = [[-1, 20], [10, 8.5], [32, 10], [20, -8], [30, -22], [6, -16], [-3, -30], [-20, -23], [-34, -24], [-14, 2], [-30, 9], [-17, 20], [-10, 31]]; let worst = 0, stuck = 0;
    for (const [x, z] of way) { const p = route(g.hero, { x, z }) ?? []; for (const [px, pz] of [...p, [x, z] as [number, number]]) for (let t = 0; t < 14 && Math.hypot(g.hero.x - px, g.hero.z - pz) > 0.6; t += STEP) { const l = Math.hypot(px - g.hero.x, pz - g.hero.z); g.step({ ...none(), mx: (px - g.hero.x) / l, mz: (pz - g.hero.z) / l, ax: px, az: pz }); for (const m of g.mates) { const d = far(m, g.hero); worst = Math.max(worst, d); if (d > 9) stuck++; const q = { x: m.x, z: m.z }; resolve(q, 0.3); if (Math.hypot(q.x - m.x, q.z - m.z) > 0.12) throw new Error(`${m.who} is inside something at ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`); } g.ev.length = 0; } }
    expect(worst).toBeLessThan(16); expect(stuck * STEP).toBeLessThan(6);
  });
  it('comes running when you got away', () => { const { g, h, m } = squad('warden', [['hob', 0]]); h.x = -10; h.z = -30; h.keep(); run(g, STEP * 2); expect(far(m, h)).toBeLessThan(18); run(g, 4); expect(far(m, h)).toBeLessThan(4); });
  it('stands still when you do, and does not crowd you', () => { const { g, h, m, n } = squad('warden', [['hob', 0], ['maud', 0]]); run(g, 4); const a = [m.x, n.x]; run(g, 3); expect([m.x, n.x]).toEqual(a); expect(far(m, h)).toBeGreaterThan(1); expect(far(m, n)).toBeGreaterThan(0.9); expect(far(n, h)).toBeLessThan(4.5); });
  it('comes through gates with you and sits down in the inn', () => { const g = new Fight(3, 'warden'); g.company.join('hob', 1); g.muster(); g.travel('cross'); expect(far(g.mates[0]!, g.hero)).toBeLessThan(3); run(g, 1); expect(g.mates[0]!.move).toBeNull(); g.travel('horse'); expect(g.mates.length).toBe(0); expect(g.folk.find((f) => f.who === 'hob')).toBeTruthy(); g.travel('cross'); expect(g.mates.length).toBe(1); });
});

describe('orders', () => {
  it('sends them at whoever you point at', () => { const { g, m, L } = squad('warden', [['hob', 0]], [['harvester', 0, 3], ['harvester', 4, 6], ['harvester', -4, 5]]); still(L); const ev: Ev[] = []; g.command({ foe: L[1]!.id }); expect(m.prey).toBe(L[1]); play(g, 3, () => none(), (_g, e) => { ev.push(...e); }); const first = ev.find((e) => e.t === 'hit' && e.by === m.id) as any; expect(first.id).toBe(L[1]!.id); expect(ev.some((e) => e.t === 'order' && e.k === 'foe')).toBe(true); });
  it('an order brings out the big move at once', () => { const { g, m, L } = squad('warden', [['hob', 0]], [['harvester', 0, 5]]); still(L); m.cd.chop = 0; g.command({ foe: L[0]!.id }); expect(run(g, 2).some((e) => e.t === 'mateMove' && e.move === 'chop')).toBe(true); });
  it('keeps the place you gave them until you call', () => { const { g, h, m } = squad('warden', [['hob', 0]]); g.command({ at: [18, 26] }); run(g, 3); expect(Math.hypot(m.x - 18, m.z - 26)).toBeLessThan(0.6); h.x = 8; h.z = 18; run(g, 2); expect(Math.hypot(m.x - 18, m.z - 26)).toBeLessThan(0.6); g.command({ stance: 'with' }); run(g, 5); expect(far(m, h)).toBeLessThan(4); });
  it('two people sent to one place stand side by side', () => { const { g, m, n } = squad('warden', [['hob', 0], ['maud', 0]]); g.command({ at: [18, 27] }); run(g, 4); expect(far(m, n)).toBeGreaterThan(0.9); expect(Math.hypot(m.x - 18, m.z - 27)).toBeLessThan(1.4); });
  it('only the wild ones go for people who are working', () => { for (const s of ['with', 'wild'] as const) { const { g, m, L } = squad('warden', [['hob', 0]], [['harvester', 0, 6]]); for (const f of L) f.state = 'work'; g.hero.z = 13; g.command({ stance: s }); m.x = 14; m.z = 23; let hit = false; play(g, 4, () => none(), (_g, e) => { hit ||= e.some((q) => q.t === 'hit' && q.by === m.id); }); expect(hit, s).toBe(s === 'wild'); } });
  it('a name before the order leaves the others alone', () => { const { g, m, n } = squad('warden', [['hob', 0], ['maud', 0]]); expect(g.command({ who: 'maud', at: [20, 24] })).toEqual(['maud']); expect(n.stance).toBe('hold'); expect(m.stance).toBe('with'); });
});

describe('their own moves', () => {
  it('everybody uses everything their role has, in a real fight', () => {
    const seen = new Set<string>(); for (const [cls, who] of [['warden', [['hob', 0], ['maud', 0], ['perrin', 0]]], ['cantor', [['hob', 1], ['maud', 1], ['perrin', 1]]]] as [Cls, Who][]) for (const line of ['the tollgate', 'a binder and four', 'Wat']) for (const bot of [careful, careless]) { const { g } = squad(cls, who, TROUBLE[line], 3, 5); play(g, 75, bot, (q, ev) => { for (const e of ev) if (e.t === 'mateMove') seen.add(e.move); if (q.hero.hp < q.hero.max * 0.3) q.hero.hp = q.hero.max * 0.5; }); expect(g.foes.some((f) => f.alive), `${cls} ${line}`).toBe(false); }
    for (const w of MATE_IDS) for (const r of MATES[w].roles) for (const t of r.does) expect(seen, `${w} ${r.id}`).toContain(t);
  }, 60000);
  it('fights with every weapon they can hold', () => { for (const w of MATE_IDS) for (const arm of MATES[w].arms) { const { g, m, L } = squad('warden', [[w, 0]], [['harvester', 0, 3]]); still(L); const base = Object.keys(WEAPONS).find((b) => WEAPONS[b]!.arm === arm)!; m.own.gear.worn.weapon = { ...m.own.gear.worn.weapon!, base }; m.dress(1); expect(m.armId, arm).toBe(arm); const ev = run(g, 9); expect(ev.filter((e) => e.t === 'hit' && e.by === m.id).length, `${w} with ${arm}`).toBeGreaterThan(2); } });
  it('the shout brings everybody to him', () => { const { g, h, m, L } = squad('reaver', [['hob', 1]], THREE); still(L); const ev = run(g, 1.5); expect(ev.some((e) => e.t === 'mateCast' && e.what === 'holler')).toBe(true); for (const f of L) { expect(f.grudge).toBe(m.id); f.rest = 0; } h.x += 7; h.keep(); const hp = h.hp; run(g, 3); expect(h.hp).toBeGreaterThan(hp - h.max * 0.12); expect(m.hurtT).toBeLessThan(3); });
  it('Maud sings to whoever needs it most', () => { const { g, h, m } = squad('warden', [['maud', 0]]); h.hp = h.max * 0.4; const ev = run(g, 1.2); expect(ev.some((e) => e.t === 'mateCast' && e.what === 'tend' && e.to === h.id)).toBe(true); expect(h.hp).toBeGreaterThan(h.max * (0.4 + TRICKS.tend.heal * 0.8)); expect(m.cd.tend).toBeGreaterThan(5); });
  it('you are hurt less behind her', () => { const lose = (on: boolean) => { const { g, h, m } = squad('cantor', [['maud', 1]]); if (on) m.shield = 5; m.x = h.x + 1; m.z = h.z; const hp = h.hp; g.hurt(40, 0, -1, false, null); return hp - h.hp; }; expect(lose(true) / lose(false)).toBeCloseTo(1 - TRICKS.apron.soft, 2); });
  it('a slap puts them to sleep', () => { const { g, m, L } = squad('cantor', [['maud', 1]], [['harvester', 0, 2.2], ['harvester', 0.9, 2.2]]); still(L); m.x = 14; m.z = 23; m.cd.apron = 99; const ev = run(g, 2); expect(ev.some((e) => e.t === 'mateMove' && e.move === 'slap')).toBe(true); expect(L.some((f) => f.state === 'sleep')).toBe(true); });
  it('crossed axes stop most of a blow', () => { const { g, m, L } = squad('reaver', [['hob', 1]], [['harvester', 0, 2]]); m.face = 0; m.begin('crossed'); const hp = m.hp; wound(g, m, 40, 0, -1, false, L[0]!); const held = hp - m.hp; m.begin(null); m.hp = hp; wound(g, m, 40, 0, -1, false, L[0]!); expect(held / (hp - m.hp)).toBeCloseTo(1 - TRICKS.crossed.soft, 2); });
});

describe('going down', () => {
  it('nobody dies: you get them up with F, and it takes about a second', () => { const { g, h, m, L } = squad('warden', [['hob', 0]], [['harvester', 0, 9]]); still(L); down(g, m); h.x = m.x + 1.2; h.z = m.z; h.keep(); expect(g.reach()).toMatchObject({ k: 'help' }); const ev = [...run(g, STEP, { press: { use: true } }), ...run(g, DOWN.help + 0.1)]; expect(ev.some((e) => e.t === 'mateUp' && e.by === 'hero')).toBe(true); expect(m.hp).toBeCloseTo(m.max * DOWN.up, 0); run(g, 1.2); expect(m.up).toBe(true); });
  it('a hard knock interrupts you', () => { const { g, h, m, L } = squad('reaver', [['hob', 0]], [['harvester', 0, 9]]); still(L); down(g, m); h.x = m.x + 1.2; h.z = m.z; h.keep(); run(g, STEP, { press: { use: true } }); run(g, 0.4); g.hurt(20, 1, 0, true, L[0]!); run(g, 1); expect(m.state).toBe('down'); });
  it('they get up alone once it is quiet', () => { const { g, m } = squad('warden', [['hob', 0]]); down(g, m); run(g, DOWN.calm + 2); expect(m.up).toBe(true); expect(m.hp).toBeGreaterThan(m.max * DOWN.self * 0.9); });
  it('Maud helps Hob up', () => { const { g, m, L } = squad('warden', [['hob', 0], ['maud', 0]], [['harvester', 8, 9]]); still(L); down(g, m); const ev = run(g, 5); expect(ev.some((e) => e.t === 'mateUp' && e.by === 'mate')).toBe(true); });
  it('they are back when you are, after a rest and in the morning', () => { const { g, m } = squad('warden', [['hob', 0]]); down(g, m); g.restart(); expect(g.mates[0]!.up).toBe(true); expect(g.mates[0]!.hp).toBe(g.mates[0]!.max); down(g, g.mates[0]!); g.newDay(); g.travel('cross'); expect(g.mates[0]!.up).toBe(true); });
  it('a wounded companion makes a rest worth it', () => { const g = new Fight(3, 'warden'); g.company.join('hob', 1); g.muster(); g.foes = []; g.hero.x = -3; g.hero.z = 36.4; expect(g.tired('cart')).toBe(false); g.mates[0]!.hp = 10; expect(g.tired('cart')).toBe(true); });
});

describe('knacks', () => {
  it('are twelve each, in order, and can be taken back', () => {
    for (const w of MATE_IDS) expect(knacksOf(w).length).toBe(12); const { g } = squad('warden', [['hob', 0]], [], 8), f = g.company.all.hob!; expect(knackPoints(1)).toBe(1); expect(knackPoints(8)).toBe(5); expect(f.may('minds', 8)).toBe('before'); expect(f.take('wide', 8)).toBe(true); expect(f.take('minds', 8)).toBe(true); expect(f.points(8)).toBe(3); expect(f.has('wide')).toBe(true); f.role = 1; expect(f.has('wide')).toBe(false); expect(f.take('pockets', 8)).toBe(true); expect(f.has('pockets')).toBe(true); f.role = 0; f.drop('wide'); expect([...f.knacks]).toEqual(['pockets']); f.take('wide', 1); expect(f.has('wide')).toBe(false);
  });
  /** what each one changes, measured with and without it */
  const role = (id: string) => (KNACKS[id]!.row === 1 ? 1 : 0), W = (id: string, on: boolean): Who => [[KNACKS[id]!.who, role(id), ...(on ? [id] : [])]];
  const CASE: Record<string, (on: boolean) => number> = {
    wide: (on) => { const { g, m, L } = squad('warden', W('wide', on), [['harvester', 0, 3], ['harvester', 2.4, 2.4], ['harvester', -2.4, 2.4]]); still(L); m.x = 14; m.z = 22.6; g.command({ foe: L[0]!.id }); const s = new Set<number>(); for (const e of run(g, 1)) if (e.t === 'hit' && e.move === 'chop') s.add(e.id); return s.size; },
    minds: (on) => { let sum = 0; for (let s = 0; s < 6; s++) { const { g, m, L } = squad('warden', W('minds', on), [['harvester', 0, 1.8]], 1, s + 1); still(L); const f = L[0]!; f.rest = 0; m.cd.chop = 99; play(g, 3, () => none(), (_g, ev) => { g.hero.hp = g.hero.max; m.hp = m.max; f.sore = 0; for (const e of ev) if (e.t === 'hit' && e.by) sum += e.dmg; }); } return sum; },
    another: (on) => { const { g, m, L } = squad('warden', W('another', on), [['harvester', 0, 3.4], ['harvester', 3, 5]]); still(L); L[0]!.hp = 5; g.command({ foe: L[0]!.id }); return run(g, 4).filter((e) => e.t === 'mateMove' && e.move === 'chop').length + 0 * m.id; },
    chorus: (on) => { const { g, m, L } = squad('warden', W('chorus', on), [['harvester', 0, 2.2]]); still(L); m.cd.chop = 99; let n = 0; play(g, 3, () => ({ ...none(), ax: 14, az: 26, light: true }), (_g, ev) => { n += ev.filter((e) => e.t === 'mateMove' && e.move === 'chop').length; }); return n; },
    louder: (on) => { const { g, L } = squad('reaver', W('louder', on), [['harvester', 0, 2.4], ['harvester', 1.6, 2.8], ['harvester', 1, 3.4], ['harvester', 7.6, 3]]); still(L); run(g, 1); return L.filter((f) => f.grudgeT > 0).length + L.filter((f) => f.weak > 0).length; },
    grudge: (on) => { const { g, m, L } = squad('reaver', W('grudge', on), [['harvester', 0, 2]]); wound(g, m, 20, 0, -1, false, L[0]!); return L[0]!.max - L[0]!.hp; },
    swallow: (on) => { const { g, m, L } = squad('reaver', W('swallow', on), [['harvester', 0, 2]]); m.hp = m.max * 0.5; m.face = 0; m.begin('crossed'); wound(g, m, 20, 0, -1, false, L[0]!); return m.hp; },
    cart: (on) => { const { g, h, m, L } = squad('reaver', W('cart', on), [['harvester', 0, 3], ['harvester', 1, 9]]); still(L); m.x = 14; m.z = 12; m.cd.holler = 99; h.hp = h.max * 0.3; return run(g, 3).filter((e) => e.t === 'mateCast' && e.what === 'holler').length; },
    pockets: (on) => { const { g, m } = squad('warden', W('pockets', on)), c = g.gear.coins; g.spoils.lying.push({ id: 900, x: m.x + 2, z: m.z - 4, fx: m.x, fz: m.z, t: 2, item: null, coins: 40 } as any); run(g, 0.5); return g.gear.coins - c; },
    knees: (on) => { const { g, m, L } = squad('warden', W('knees', on), [['harvester', 0, 9]]); still(L); down(g, m); run(g, K('knees') + 1.2); return m.up ? 1 : 0; },
    debts: (on) => { const { g, m, L } = squad('warden', W('debts', on), [['harvester', 0, 2]]); still(L); m.cd.chop = 99; m.m.crit = 0; const e = run(g, 3).find((q) => q.t === 'hit' && q.by === m.id) as any; return e.dmg; },
    mule: (on) => { const { g, m } = squad('warden', W('mule', on)); m.hp = m.max * 0.3; wound(g, m, 10, 1, 0, false, null); return m.hp; },
    dose: (on) => { const { g, h } = squad('warden', W('dose', on)); h.hp = h.max * 0.4; run(g, 1.2); return h.hp; },
    second: (on) => { const { g, h, n } = squad('warden', [...W('second', on), ['hob', 0]]); h.hp = h.max * 0.4; n.hp = n.max * 0.5; return run(g, 1.2).filter((e) => e.t === 'mateCast' && e.what === 'tend').length; },
    salts: (on) => { const { g, h } = squad('warden', W('salts', on)); h.hp = h.max * 0.4; run(g, 1.2); return h.brisk; },
    floor: (on) => { const { g, h } = squad('warden', W('floor', on)); g.hurt(1e5, 1, 0, true, null); return h.hp; },
    starch: (on) => { const { g, h, m } = squad('cantor', W('starch', on)); h.hp = h.max * 0.5; wound(g, m, 10, 1, 0, false, null); return h.hp; },
    lights: (on) => { const { g, m, L } = squad('cantor', W('lights', on), [['harvester', 0, 2.2], ['harvester', 0.9, 2.2]]); still(L); m.x = 14; m.z = 23; m.cd.apron = 99; run(g, 1.4); return Math.max(...L.map((f) => (f.state === 'sleep' ? -f.st : 0))); },
    ward: (on) => { const { g, h, m } = squad('cantor', W('ward', on)); h.hp = h.max * 0.5; m.shield = 6; m.x = h.x + 1; m.z = h.z; run(g, 2); return h.hp; },
    bell: (on) => { const { g, m, L } = squad('cantor', W('bell', on), THREE); still(L); m.x = 14; m.z = 23; m.cd.slap = m.cd.apron = 99; return run(g, 1).filter((e) => e.t === 'mateMove' && e.move === 'slap').length; },
    bottle: (on) => { const { g, h, m } = squad('warden', W('bottle', on)); m.hp = m.max * 0.3; h.hp = h.max * 0.9; m.cd.tend = 99; m.stirs = -9; run(g, 1.2, { press: { flask: true } }); return m.hp; },
    quick: (on) => { const { g, n, L } = squad('warden', [...W('quick', on), ['hob', 0]], [['harvester', 8, 9]]); still(L); down(g, n); run(g, 5); return n.hp / n.max; },
    linen: (on) => { const { g, h, m, L } = squad('warden', W('linen', on), [['harvester', 0, 17]]); still(L); h.hp = h.max * 0.8; m.cd.tend = 99; h.lastHit = 9; run(g, 3); return h.hp; },
    dregs: (on) => { const { g, h } = squad('warden', W('dregs', on)); g.equip(); return h.st.flask.heal; },
    // ---- Perrin
    through: (on) => { const { g, m, L } = squad('warden', W('through', on), [['harvester', 0, 5], ['harvester', 0, 7]]); still(L); m.x = 14; m.z = 21; m.cd.drawn = 0; g.command({ foe: L[0]!.id }); const s = new Set<number>(); play(g, 1.4, () => { L.forEach((f, i) => { f.x = 14; f.z = 27 + 2 * i; }); return none(); }, (_g, ev) => { for (const e of ev) if (e.t === 'hit' && e.move === 'drawn') s.add(e.id); }); return s.size; },
    farther: (on) => { const { g, m, L } = squad('warden', W('farther', on), [['harvester', 0, 9]]); still(L); m.x = 14; m.z = 21; m.cd.drawn = 0; m.m.crit = 0; g.command({ foe: L[0]!.id }); const e = run(g, 2).find((q) => q.t === 'hit' && q.by === m.id) as any; return e.dmg; },
    telling: (on) => { const { g, m, L } = squad('warden', W('telling', on), [['harvester', 0, 7]]); still(L); m.x = 14; m.z = 21; m.cd.drawn = 0; g.command({ foe: L[0]!.id }); let n = 0; play(g, 2, () => none(), () => { n = Math.max(n, L[0]!.openBy); }); return n; },
    next: (on) => { const { g, m, L } = squad('warden', W('next', on), [['harvester', 0, 7], ['harvester', 3, 9]]); still(L); L[0]!.hp = 5; m.x = 14; m.z = 21; m.cd.drawn = 0; g.command({ foe: L[0]!.id }); return run(g, 5).filter((e) => e.t === 'mateMove' && e.move === 'drawn').length; },
    two: (on) => { const { g, m, L } = squad('warden', W('two', on), [['harvester', 0, 5]]); still(L); let n = 0; play(g, 5, () => { m.cd.loop = 0; if (L[0]!.alive) { L[0]!.x = m.x; L[0]!.z = m.z + 5; } return none(); }, () => { n = Math.max(n, g.snares.filter((s) => s.by === m.id && !s.shut).length); }); return n; },
    barbs: (on) => { const { g, m, L } = squad('warden', W('barbs', on), [['harvester', 0, 4]]); still(L); const hp = L[0]!.hp; sprung(g, m.id, L[0]!); return hp - L[0]!.hp + 0 * m.n; },
    carries: (on) => { const { g, m, L } = squad('warden', W('carries', on), [['harvester', 0, 2.4], ['harvester', 0, 10]]); still(L); m.x = 14; m.z = 22; m.begin('pipe'); run(g, 0.5); return L.filter((f) => f.state === 'stagger').length; },
    ash: (on) => { const { g, m, L } = squad('warden', W('ash', on), [['harvester', 0, 1.6]]); still(L); m.x = 14; m.z = 22; m.hp = m.max * 0.2; m.cd.pipe = m.cd.loop = 99; return run(g, 0.5).filter((e) => e.t === 'mateCast' && e.what === 'ash').length; },
    nimble: (on) => { const { m } = squad('warden', W('nimble', on)); return m.wits; },
    skins: (on) => { let got = 0; const { g, L } = squad('warden', W('skins', on), [['boar', 0, 12]]); g.dice = () => 0; g.wild.gain = (_m: string, n: number) => { got += n; }; g.kill(L[0]!, [0, 1, 0], true); run(g, 0.1); return got; },
    hushed: (on) => { const { g } = squad('warden', W('hushed', on)); run(g, STEP * 2); return 1 - g.hush; },
    locks: (on) => { let n = 0; for (let s = 0; s < 30; s++) { const { g } = squad('warden', W('locks', on), [], 6, s + 1), c = LANDS.kingsacre.chests[0]!; g.hero.x = c.x; g.hero.z = c.z + 1; g.spoils.open(); for (const d of g.spoils.lying) n += d.coins; } return n; },
  };
  it('has a case for every one', () => { expect(Object.keys(CASE).sort()).toEqual(Object.keys(KNACKS).sort()); });
  for (const id of Object.keys(CASE)) it(`${id} does something`, () => { const a = CASE[id]!(true), b = CASE[id]!(false); expect(a, `${id}: ${a} with, ${b} without`).toBeGreaterThan(b); });
  it('saves you only once in a fight', () => { const { g, h, L } = squad('warden', [['maud', 0, 'floor']], [['harvester', 0, 9]]); still(L); g.hurt(1e5, 1, 0, true, null); expect(h.dead).toBe(false); expect(h.hp).toBeCloseTo(h.max * K('floor'), 0); run(g, 2); g.hurt(1e5, 1, 0, true, null); expect(h.dead).toBe(true); expect(KW('cart')).toBe(25); });
});

describe('what they wear', () => {
  const base = (t: TraitId) => { const k = TRAITS[t].on; return k === 'weapon' ? 'axes' : k === 'charm' ? 'token' : `gleaner.${k}`; }, slot = (t: TraitId) => { const k = TRAITS[t].on; return k === 'charm' ? 'charm1' : k; };
  /** Hob with one piece on, and that piece with or without the thing it does */
  const hob = (t: TraitId, on: boolean, line: Line = [], role: 0 | 1 = 0, seed = 2, ...knacks: string[]) => { const q = squad('warden', [['hob', role, ...knacks]], line, 1, seed), i: Item = { id: 990, base: base(t), rare: 2, lvl: 1, q: 60, stats: [], ...(on ? { trait: t } : {}) }; q.g.company.all.hob!.gear.worn[slot(t)] = i; q.m.dress(1, true); q.m.m.crit = 0; still(q.L); return q; };
  const first = (g: Fight, m: Mate, secs = 3) => (run(g, secs).find((q) => q.t === 'hit' && q.by === m.id) as any)?.dmg ?? 0;
  const CASE: Partial<Record<TraitId, (on: boolean) => number>> = {
    opener: (on) => { const { g, m } = hob('opener', on, [['harvester', 0, 2]]); m.cd.chop = 99; return first(g, m); },
    finisher: (on) => { const { g, m, L } = hob('finisher', on, [['harvester', 0, 2]]); m.cd.chop = 99; L[0]!.hp = L[0]!.max * 0.2; return first(g, m); },
    steady: (on) => { const { g, m } = hob('steady', on); m.hp = m.max * 0.28; wound(g, m, 10, 1, 0, false, null); return m.hp; },
    clear: (on) => { let sum = 0; for (let s = 1; s <= 6; s++) { const { g, m, L } = hob('clear', on, [['harvester', 0, 1.8], ['harvester', 1, 2.2]], 0, s); for (const f of L) f.rest = 0; m.cd.chop = 60; play(g, 6, () => none(), (q) => { q.hero.hp = q.hero.max; m.hp = m.max; }); sum -= m.cd.chop!; } return sum; },
    padded: (on) => { const { g, m } = hob('padded', on); m.hurtT = 20; wound(g, m, 10, 1, 0, false, null); return m.hp; },
    mending: (on) => { const { g, m } = hob('mending', on, [['harvester', 0, 14]]); m.hurtT = 20; m.hp = m.max * 0.5; run(g, 3); return m.hp; },
    busy: (on) => { const { g, m, L } = hob('busy', on, THREE, 0, 2, 'wide'); m.x = 14; m.z = 22.6; g.command({ foe: L[0]!.id }); run(g, 1.2); return -m.cd.chop!; },
    grip: (on) => { const { g, m, L } = hob('grip', on, [['harvester', 0, 2]]); g.command({ foe: L[0]!.id }); return (run(g, 1.5).find((q) => q.t === 'hit' && q.by === m.id && q.move === 'chop') as any).dmg; },
    rooted: (on) => { const { g, m } = hob('rooted', on); wound(g, m, 5, 1, 0, true, null); return m.move === 'stagger' ? 0 : 1; },
    stride: (on) => { const { m } = hob('stride', on); m.quick = 1; return m.pace; },
    spring: (on) => { const { g, m } = hob('spring', on, [['harvester', 0, 1.8]]); m.cd.chop = 99; m.sprung = 3; return first(g, m); },
  };
  it('has a case for everything that counts on them, and the rest does nothing', () => { expect(Object.keys(CASE).sort()).toEqual([...THEIRS.traits].sort()); for (const t of TRAIT_IDS) { const w = { [slot(t)]: { id: 1, base: base(t), rare: 2, lvl: 1, q: 60, stats: [], trait: t } } as any; expect(might('reaver', w, undefined, true).traits.has(t), t).toBe(THEIRS.traits.includes(t)); expect(might('reaver', w).traits.has(t), t).toBe(true); } });
  for (const id of Object.keys(CASE) as TraitId[]) it(`${id} counts`, () => { const a = CASE[id]!(true), b = CASE[id]!(false); expect(a, `${id}: ${a} with, ${b} without`).toBeGreaterThan(b); });
  it('the numbers on it count as well', () => {
    const go = (s: StatId, n: number) => { const q = squad('warden', [['hob', 0]], [['harvester', 0, 2]]); still(q.L); q.g.company.all.hob!.gear.worn.charm1 = { id: 991, base: 'token', rare: 2, lvl: 1, q: 60, stats: [[s, n]] }; q.m.dress(1, true); q.m.m.crit = 0; return q; }, two = (s: StatId, n: number, f: (q: ReturnType<typeof go>) => number) => [f(go(s, n)), f(go(s, 0))] as const;
    { const [a, b] = two('vit', 30, (q) => q.m.max); expect(a).toBeGreaterThan(b); } { const [a, b] = two('move', 15, (q) => q.m.pace); expect(a).toBeGreaterThan(b); } { const [a, b] = two('rate', 25, ({ g, m }) => { m.cd.chop = 99; return run(g, 8).filter((e) => e.t === 'hit' && e.by === m.id).length; }); expect(a).toBeGreaterThan(b); }
    { const [a, b] = two('cool', 25, ({ g, m, L }) => { g.command({ foe: L[0]!.id }); run(g, 1.2); return -m.cd.chop!; }); expect(a).toBeGreaterThan(b); } { const [a, b] = two('kill', 20, ({ g, m, L }) => { m.cd.chop = 99; m.hp = m.max * 0.4; L[0]!.hp = 1; run(g, 2); return m.hp; }); expect(a).toBeGreaterThan(b); } { const [a, b] = two('dash', 20, (q) => q.m.wits); expect(a).toBeGreaterThan(b); }
  });
  it('the token keeps them on their feet once in a fight', () => { const { g, m, L } = squad('warden', [['hob', 0]], [['harvester', 0, 12]]); still(L); g.company.all.hob!.gear.worn.charm1 = { id: 992, base: 'token', rare: 4, lvl: 1, q: 60, stats: [], power: 'notyet' }; m.dress(1, true); m.safe = 0; wound(g, m, 1e6, 1, 0, true, null); expect(m.up).toBe(true); expect(m.hp).toBe(1); down(g, m); });
  it('a better nose on one of them finds better things', () => { const go = (n: number) => { const { g, m } = squad('warden', [['hob', 0]]); m.m.find = n; let sum = 0; for (let i = 0; i < 600; i++) sum += g.spoils.roll(1).rare; return sum; }; expect(go(1)).toBeGreaterThan(go(0) * 1.05); });
});

describe('words', () => {
  it('there are some for everything they can do, know and say', () => {
    expect(Object.keys(KNACK_TEXT).sort()).toEqual(Object.keys(KNACKS).sort()); expect(Object.keys(TRICK_TEXT).sort()).toEqual(Object.keys(TRICKS).sort()); expect(Object.keys(STANCE_TEXT).sort()).toEqual([...STANCES].sort());
    for (const w of MATE_IDS) { for (const r of MATES[w].roles) expect(ROLE_TEXT[r.id].every((x) => x.length > 2), r.id).toBe(true); for (const [k, L] of Object.entries(BARKS[w])) { expect(L.length, `${w} ${k}`).toBeGreaterThan(1); for (const s of L) expect(s.length, s).toBeLessThan(72); } expect(Object.keys(BARKS[w]).sort()).toEqual(Object.keys(BARKS.hob).sort()); expect(BANTER.some((b) => b.who.includes(w) && b.who.length === 1), w).toBe(true); }
  });
});

describe('together', () => {
  it('your abilities work for them as well', () => { const { g, m } = squad('warden', [['hob', 0]]); const take = () => { const hp = m.hp; wound(g, m, 10, 1, 0, false, null); const d = hp - m.hp; m.hp = m.max; return d; }, a = take(); g.banner = { x: m.x, z: m.z, t: 9 } as any; expect(take()).toBeLessThan(a * 0.7); g.banner = null; g.hero.oath = 5; expect(take()).toBeLessThan(a); });
  it('brings more people into the field, and they last longer', () => { const a = new Fight(3, 'warden'), b = new Fight(3, 'warden', true, 0, undefined, undefined, { company: (() => { a.company.join('hob', 1); a.company.join('maud', 1); return a.company.kept; })() }), c = new Fight(3, 'warden'), n = (g: Fight, p: string) => g.foes.filter((f) => f.pack === p); expect(n(b, 'road').length).toBe(n(c, 'road').length + 2); expect(n(b, 'gate').length).toBe(n(c, 'gate').length + 4); expect(n(b, 'gate').filter((f) => f.poor).length).toBe(2); expect(n(c, 'gate').some((f) => f.poor)).toBe(false); expect(n(b, 'floor')[0]!.max).toBeGreaterThan(n(c, 'floor')[0]!.max * 1.5); expect(b.mates.length).toBe(2); });
  it('makes a hard fight winnable for somebody who only holds the button', () => { let alone = 0, along = 0; for (let s = 1; s <= 6; s++) for (const c of [false, true]) { const { g } = squad('cantor', c ? [['hob', 0], ['maud', 1]] : [], [...TROUBLE['the tollgate']!, ...(c ? ([['harvester', -3.4, 8], ['levy', 3.6, 8]] as Line) : [])], 1, s); play(g, 60, careless, (q) => { void q; }); if (!g.hero.dead) c ? along++ : alone++; } expect(along).toBeGreaterThanOrEqual(5); expect(along).toBeGreaterThan(alone); });
  it('never decides a fight for you', () => { const { g, L } = squad('warden', [['hob', 0], ['maud', 0]], TROUBLE['the tollgate'], 3); let t = 0; for (; t < 25 && L.some((f) => f.alive); t += STEP) { g.step(none()); g.ev.length = 0; g.hero.hp = g.hero.max; } expect(L.filter((f) => f.alive).length).toBeGreaterThan(0); });
  it('gives the same fight for the same input, companions included', () => { const go = () => { const { g } = squad('reaver', [['hob', 1], ['maud', 0]], TROUBLE['a binder and four'], 3, 9); play(g, 9, careful); return JSON.stringify([g.hero.x, g.hero.hp, ...g.mates.map((m) => [m.x, m.z, m.hp]), ...g.foes.map((f) => [f.x, f.hp])]); }; expect(go()).toBe(go()); });
  it('what lies in the field now and then suits them', () => { const { g } = squad('warden', [['hob', 0], ['maud', 0]]); let mine = 0, theirs = 0, both = 0; const r = g.gear; for (let i = 0; i < 300; i++) { const it = g.spoils.roll?.(1, 0) as any; void it; } for (const a of r.all.party) a === 'warden' ? mine++ : theirs++; both = Object.keys(r.all.hands ?? {}).length; expect(mine).toBeGreaterThan(1); expect(theirs).toBeGreaterThan(0); expect(both).toBeGreaterThan(5); });
});
