/** The new ones: sacks, poles, beetles, the Beadle's row, the Miller's stone, the Old Queen, and everybody with a name */
import { afterEach, describe, expect, it } from 'vitest';
import { BEADLE, FOES, LINE, ONBACK, POLE, QUEEN, SACK, type FoeKind } from '../src/content/moves';
import { RUNNERS, WAGON } from '../src/content/happen';
import { CLASSES, type Cls } from '../src/content/look';
import { christen, line, summon } from '../src/sim/brutes';
import { visit, type LandId } from '../src/sim/field';
import { Fight, STEP, type Ev } from '../src/sim/fight';
import { FRESH } from '../src/sim/story';
import { appendFileSync } from 'node:fs';
import { around, careful, careless, grown, none, play } from './bots';
import { skilled, worn } from './duels';

afterEach(() => visit('kingsacre'));
/** an empty stretch of the land with room to fight in */
const SPOT: Partial<Record<LandId, [number, number]>> = { kingsacre: [14, 22], upper: [36, 28], vault: [0, -6] };
const empty = (cls: Cls = 'warden', at: LandId = 'kingsacre') => { const g = new Fight(4, cls, false, 0, undefined, undefined, { at }); g.foes = []; g.packs = []; const [x, z] = SPOT[at]!; g.hero.x = x; g.hero.z = z; g.hero.keep(); return g; };
const put = (g: Fight, k: FoeKind, dx = 0, dz = 2, state: 'stalk' | 'work' = 'stalk') => { const f = g.add(k, g.hero.x + dx, g.hero.z + dz, 'x', g.foes.length, 1); f.state = state; f.begin(state === 'work' ? 'work' : null); f.face = Math.atan2(-dx, -dz); f.keep(); return f; };
const LIGHT = { dmg: 20, knock: 2, force: 'light', poise: 10, t0: 0, t1: 0.1, range: 3, arc: 90 } as never, HEAVY = { ...(LIGHT as object), force: 'heavy', poise: 60 } as never;
const land = (g: Fight, f: Fight['foes'][number], n: number, x: never, dx: number, dz: number) => g.land(f, n, x, dx, dz, 'chain1', 2, 0, { back: false, crit: false });
const hit = (g: Fight, f: ReturnType<typeof put>, x: never, dx: number, dz: number) => { const hp = f.hp; land(g, f, 20, x, dx, dz); return hp - f.hp; };
const run = (g: Fight, secs: number) => { const L: Ev[] = []; play(g, secs, none, (_q, ev) => void L.push(...ev)); return L; };

describe('a sack', () => {
  it('stops most of it from the front, nothing from behind, and bursts under heavy blows', () => {
    const g = empty(), a = put(g, 'sackman'), b = put(g, 'sackman', 3); const front = hit(g, a, LIGHT, 0, 1), back = hit(g, b, LIGHT, 0, -1); expect(front).toBeCloseTo(back * SACK.through, 0); let n = 0; while (a.sack > 0 && n++ < 9) hit(g, a, HEAVY, 0, 1); expect(n).toBeLessThanOrEqual(3); expect(g.flour.length).toBe(1); expect(a.open).toBeGreaterThan(2); expect(hit(g, a, LIGHT, 0, 1)).toBeCloseTo(back, 0); run(g, SACK.time + 0.1); expect(g.flour.length).toBe(0);
  });
});
describe('somebody on a pole', () => {
  it('hangs there until you are close, and takes twice as much if you are first', () => { const g = empty(), f = put(g, 'scarecrow', 0, 7, 'work'); run(g, 2); expect(f.state).toBe('work'); const a = put(g, 'scarecrow', 8, 7, 'stalk'), one = hit(g, a, LIGHT, 0, 1); expect(hit(g, f, LIGHT, 0, 1)).toBeCloseTo(one * POLE.first, 0); });
  it('comes down when you walk past', () => { const g = empty(), f = put(g, 'scarecrow', 0, 2, 'work'); g.packs.push({ id: 'x', x: f.x, z: f.z, state: 'idle', away: 0 }); let up = false; play(g, 3, none, () => { up ||= f.awake; }); expect(up).toBe(true); });
  it('four of the seven in the Red Piece are people, other ones on other days, and the group counts only them', () => {
    const g = new Fight(3, 'warden', true, 0, undefined, undefined, { at: 'upper' }), L = g.foes.filter((f) => f.pack === 'poppies'); expect(L.length).toBe(POLE.spots); expect(L.filter((f) => !f.mock).length).toBe(POLE.real); const was = L.map((f) => +f.mock).join(''); const seen = new Set([was]); for (let i = 0; i < 6; i++) { g.newDay(); seen.add(g.foes.filter((f) => f.pack === 'poppies').sort((a, b) => a.slot - b.slot).map((f) => +f.mock).join('')); } expect(seen.size).toBeGreaterThan(2);
    for (const f of g.foes.filter((q) => q.pack === 'poppies' && !q.mock)) land(g, f, 1e6, HEAVY, 0, 1); run(g, 0.3); expect(g.packs.find((p) => p.id === 'poppies')!.state).toBe('done'); expect(g.story.deeds.has('p:poppies')).toBe(true);
  });
});
describe('beetles', () => { it('end up on their backs under a heavy blow and take more there', () => { const g = empty(), f = put(g, 'beetle'), b = put(g, 'beetle', 3); f.hp = f.max = b.hp = b.max = 1000; const one = hit(g, b, LIGHT, 0, 1); hit(g, f, HEAVY, 0, 1); run(g, 0.4); expect(f.state).toBe('down'); expect(hit(g, f, LIGHT, 0, 1)).toBeCloseTo(one * (1 + ONBACK.more), 0); }); });
describe('the Beadle', () => {
  it('takes less while two of his levies stand', () => { const g = empty('warden', 'upper'), f = put(g, 'beadle'), a = put(g, 'levy', 2, 3); const alone = hit(g, f, LIGHT, 0, 1); const b = put(g, 'levy', -2, 3); expect(hit(g, f, LIGHT, 0, 1)).toBeCloseTo(alone * BEADLE.shield, 0); a.hp = 0; a.state = 'dead'; void b; expect(hit(g, f, LIGHT, 0, 1)).toBeCloseTo(alone, 0); });
  it('sends a row with a gap in it: whoever stands in the gap is not hit', () => {
    const go = (dodge: boolean) => { const g = empty('warden', 'upper'), f = put(g, 'beadle', 0, 9); f.rest = 99; line(g, f, g.hero, 6); const L = g.foes.filter((q) => q.march); expect(L.length).toBe(5); const xs = L.map((q) => (q.march!.x - g.hero.x) * Math.cos(q.march!.a) - (q.march!.z - g.hero.z) * Math.sin(q.march!.a)).sort((a, b) => a - b); let gap = 0; for (let i = 1; i < xs.length; i++) if (xs[i]! - xs[i - 1]! > LINE.gap * 1.5) gap = (xs[i]! + xs[i - 1]!) / 2; const a = L[0]!.march!.a; if (dodge) { g.hero.x += Math.cos(a) * gap; g.hero.z -= Math.sin(a) * gap; g.hero.keep(); } else { const o = xs.sort((p, q) => Math.abs(p) - Math.abs(q))[0]!; g.hero.x += Math.cos(a) * o; g.hero.z -= Math.sin(a) * o; g.hero.keep(); } const hp = g.hero.hp; run(g, 5); return hp - g.hero.hp; };
    expect(go(true)).toBe(0); expect(go(false)).toBeGreaterThan(0);
  });
});
describe('the Miller', () => { it('is knocked over by his own stone', () => { const g = empty('warden', 'upper'), f = put(g, 'miller', 0, 4); f.rest = 99; f.bare = true; const s = { id: g.id(), x: f.x, z: f.z + 3, px: f.x, pz: f.z + 3, vx: 0, vz: -9, roll: 0, t: 1, left: 5, by: f.id, mine: false, hits: new Set<number>(), still: false }; g.stones.push(s); let down = false; play(g, 3, none, () => { down ||= f.state === 'dizzy' || f.state === 'down'; }); expect(down).toBe(true); }); });
describe('those with a name', () => {
  it('have more of everything, and the loud ones call', () => { const g = empty(), a = put(g, 'harvester', 5), f = put(g, 'harvester', 0, 3); christen(f, 'nan', ['quick', 'loud']); expect(f.max).toBeGreaterThan(a.max * 2.5); expect(f.def.run).toBeGreaterThan(a.def.run); f.hp = f.max * 0.4; g.packs.push({ id: 'x', x: f.x, z: f.z, state: 'fight', away: 0 }); a.state = 'dead'; a.hp = 0; g.hero.max = g.hero.hp = 1e6; run(g, 14); expect(g.foes.filter((o) => o.calls < 0).length).toBe(2); });
  it('one walks about each day once you know your way, and leaves something rare', () => { const g = new Fight(5, 'warden', true, 0, undefined, grown('warden', 4), { at: 'upper', told: told() }); const f = g.foes.find((q) => q.named)!; expect(f).toBeTruthy(); const x = f.x, z = f.z; run(g, 12); expect(Math.hypot(f.x - x, f.z - z)).toBeGreaterThan(1); land(g, f, 1e7, HEAVY, 0, 1); run(g, 0.2); expect(g.spoils.lying.some((d) => (d.item?.rare ?? 0) >= 2)).toBe(true); expect(g.kills).toBe(1); });
});
const told = (...deeds: string[]) => ({ ...FRESH(), deeds: ['cart', 'gate', ...deeds] });
describe('the tithe wagon', () => {
  it('gets to the barn if nobody stops it', () => { const g = new Fight(5, 'warden', true, 0, undefined, undefined, { at: 'upper', told: told() }); g.hero.x = -55; g.hero.z = 45; g.happen.send(); let end = ''; for (let t = 0; t < 130 && !end; t += STEP) { g.happen.step(STEP); for (const e of g.ev) if (e.t === 'wagon' && e.s === 'in') end = `${e.x.toFixed(0)},${e.z.toFixed(0)}`; g.ev.length = 0; } expect(end).toBe('37,15'); expect(g.foes.some((f) => f.wagon)).toBe(false); });
  it('stops when you attack, and gives up its load once', () => { const g = new Fight(5, 'warden', true, 0, undefined, undefined, { at: 'upper', told: told() }); g.happen.send(20); const w = g.happen.wagon!, L = g.foes.filter((f) => f.wagon); expect(L.length).toBe(WAGON.pull.length + WAGON.guard.length); g.hero.x = w.x + 3.4; g.hero.z = w.z; g.hero.keep(); run(g, 1.2); expect(w.state).toBe('halt'); for (const f of L) land(g, f, 1e6, HEAVY, 0, 1); run(g, 0.2); expect(w.state).toBe('won'); g.hero.x = w.x + 1.8; g.hero.z = w.z; g.hero.begin(null); g.hero.keep(); expect(g.reach()).toMatchObject({ k: 'load' }); const n = g.spoils.lying.length; g.step({ ...none(), press: { use: true } }); expect(g.spoils.lying.length).toBeGreaterThan(n + 2); expect(g.happen.take()).toBe(false); });
});
describe('somebody still running', () => {
  it('talks once nobody stands over them, gives what they have and goes to town for good', () => { let g!: Fight; for (let s = 1; s < 12; s++) { g = new Fight(s, 'warden', true, 0, undefined, undefined, { at: 'kingsacre', told: told() }); if (g.happen.runner) break; } const r = g.happen.runner!; expect(r).toBeTruthy(); expect(g.folk.some((v) => v.who === r.who)).toBe(true); const L = g.foes.filter((f) => f.pack === 'runner'); expect(L.length).toBeGreaterThanOrEqual(RUNNERS[r.who].foes.length); for (const f of L) land(g, f, 1e6, HEAVY, 0, 1); run(g, 0.3); g.happen.free(r.who); expect(g.story.deeds.has(`r:${r.who}`)).toBe(true); expect(g.story.here('cross').some(([w]) => w === r.who)).toBe(true); for (let i = 0; i < 5; i++) { g.newDay(); expect(g.happen.runner?.who).not.toBe(r.who); } });
});
describe('the new ones as opponents', () => {
  const T: [string, LandId, [FoeKind, number, number][], number][] = [['three sacks and a reaper', 'upper', [['sackman', 0, 6], ['sackman', 2.6, 6.6], ['harvester', -2.6, 6.2]], 5], ['four from the poles', 'upper', [['scarecrow', 0, 5], ['scarecrow', 3, 6], ['scarecrow', -3, 6], ['scarecrow', 0, 9]], 5], ['eight beetles', 'upper', Array.from({ length: 8 }, (_, i) => ['beetle', Math.sin(i) * 3, 6 + Math.cos(i) * 2] as [FoeKind, number, number]), 5], ['the Beadle and three', 'upper', [['beadle', 0, 7], ['levy', 2.4, 6], ['levy', -2.4, 6], ['levy', 0, 5]], 5], ['the Miller', 'upper', [['miller', 0, 7]], 6], ['the Old Queen', 'vault', [['queen', 0, -7]], 7]];
  const bout = (cls: Cls, at: LandId, list: [FoeKind, number, number][], lvl: number, bot: typeof careful) => { let won = 0, lost = 0, time = 0; const N = 4; for (let s = 1; s <= N; s++) { const g = new Fight(s, cls, false, 0, worn(cls, lvl, s), skilled(cls, lvl), { at }); g.foes = []; g.packs = []; const [x, z] = SPOT[at]!; g.hero.x = x; g.hero.z = z; g.hero.max = g.hero.hp = g.hero.max; g.packs.push({ id: 'x', x, z: z + 6, state: 'fight', away: 0 }); list.forEach(([k, a, b], i) => { const f = g.add(k, x + a, z + b, 'x', i, lvl); f.state = 'stalk'; f.begin(null); f.keep(); }); let t = 0; const go = around(bot, () => true); for (; t < 120 && !g.hero.dead && g.foes.some((f) => f.alive && !f.mock); t += STEP) { g.step(go(g, t)); g.ev.length = 0; } if (!g.hero.dead && t < 120) won++; lost += 1 - g.hero.hp / g.hero.max; time += t; } return { won: won / N, lost: lost / N, time: time / N }; };
  it.each(T)('%s: can be beaten by somebody who watches', (n, at, list, lvl) => { const rows: string[] = []; for (const cls of CLASSES) { const a = bout(cls, at, list, lvl, careless), b = bout(cls, at, list, lvl, careful); rows.push(`${n} ${cls} careless ${a.won} ${a.lost.toFixed(2)} ${a.time.toFixed(0)}s careful ${b.won} ${b.lost.toFixed(2)} ${b.time.toFixed(0)}s`); } if (process.env.SHOW) appendFileSync(process.env.SHOW, rows.join('\n') + '\n'); else for (const r of rows) expect(Number(/careful ([\d.]+)/.exec(r.split('careless')[1]!)![1]), r).toBeGreaterThanOrEqual(0.5); }, 60000);
  it('every blow of theirs can be seen coming', () => { for (const k of ['sackman', 'scarecrow', 'beetle', 'beadle', 'miller', 'queen'] as const) for (const [n, a] of Object.entries(FOES[k].attacks)) expect(a.at, `${k} ${n}`).toBeGreaterThanOrEqual(k === 'beetle' ? 0.4 : 0.45); void QUEEN; void summon; });
});
