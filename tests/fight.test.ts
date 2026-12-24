import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FOES, HERO, MOVES } from '../src/content/moves';
import { BOUNDS, height, SOLIDS } from '../src/sim/field';
import { Fight, STEP, type Ev, type Input } from '../src/sim/fight';
import { wrap } from '../src/sim/math';

const none = (): Input => ({ mx: 0, mz: 0, ax: 0, az: 0, light: false, heavy: false, press: {} });
type Bot = (g: Fight, t: number) => Input;
function play(g: Fight, secs: number, bot: Bot, each: (g: Fight, ev: Ev[]) => void = () => {}) { for (let t = 0; t < secs; t += STEP) { g.step(bot(g, t)); each(g, g.ev); g.ev.length = 0; } return g; }
const nearest = (g: Fight) => g.foes.filter((f) => f.alive).sort((a, b) => Math.hypot(a.x - g.hero.x, a.z - g.hero.z) - Math.hypot(b.x - g.hero.x, b.z - g.hero.z))[0];

/** walks at people and holds the left button */
const careless: Bot = (g) => { const h = g.hero, f = nearest(g), i = none(); if (!f) return i; const d = Math.hypot(f.x - h.x, f.z - h.z); i.ax = f.x; i.az = f.z; if (d > 2.4) { i.mx = (f.x - h.x) / d; i.mz = (f.z - h.z) / d; } else i.light = true; return i; };
/** watches for attacks about to land: braces against one, dashes away from several, uses abilities */
const careful: Bot = (g) => {
  const h = g.hero, i = careless(g, 0), near = g.foes.filter((f) => f.state === 'attack' && f.atk && !f.hitDone && g.inside(f, { ...f.atk, range: f.atk.range + 0.8 })).map((f) => ({ f, left: f.atk!.at - f.mt })).sort((a, b) => a.left - b.left), n = near[0];
  const crowd = g.foes.filter((f) => f.alive && Math.hypot(f.x - h.x, f.z - h.z) < 4).length; if (h.guard >= 60 && crowd >= 3) i.press.r = true; else if (h.guard < 60 && h.guard > 40 && crowd >= 4) i.press.e = true; if (h.hp < h.max * 0.4) i.press.flask = true;
  if (n && n.left < 0.3) { i.light = false; i.ax = n.f.x; i.az = n.f.z; const many = near.filter((x) => x.left < 0.45).length > 1; if (many || h.move === 'chain4') { if (n.left < 0.12) i.press.dash = true; const a = Math.atan2(h.x - n.f.x, h.z - n.f.z) + 1.1; i.mx = Math.sin(a); i.mz = Math.cos(a); } else { i.heavy = true; i.mx = i.mz = 0; if (h.move !== 'heavy' && n.left < 0.2) i.press.heavy = true; } } return i;
};

describe('fair fights', () => {
  it('shows every enemy attack for at least 0.45 s', () => { for (const f of Object.values(FOES)) for (const a of Object.values(f.attacks)) { expect(a.at).toBeGreaterThanOrEqual(0.45); expect(a.lock).toBeLessThan(a.at); } });
  it('never lets one blow kill from full health', () => { for (const f of Object.values(FOES)) for (const a of Object.values(f.attacks)) expect(a.dmg * 1.1).toBeLessThan(HERO.hp / 3); });
  it('never has more than four attackers', () => { const g = new Fight(5); g.foes = []; g.spawn(6); let most = 0; play(g, 40, careless, (q) => { most = Math.max(most, q.foes.filter((f) => f.state === 'attack' || f.state === 'press').length); }); expect(most).toBeGreaterThan(1); expect(most).toBeLessThanOrEqual(4); });
  it('dash passes through a blow', () => { const g = new Fight(1); const f = g.foes[0]!; const i = none(); i.press.dash = true; i.mx = 1; g.step(i); for (let n = 0; n < 10; n++) g.step(none()); expect(g.hurt(50, 1, 0, true, f)).toBe(false); expect(g.hero.hp).toBe(HERO.hp); });
});

describe('the Warden', () => {
  const duel = () => { const g = new Fight(2); g.auto = false; g.foes = g.foes.slice(0, 1); const f = g.foes[0]!; f.state = 'stalk'; f.rest = 99; f.move = null; g.hero.x = 0; g.hero.z = 4; f.x = 0; f.z = 6; f.face = Math.PI; return { g, f }; };
  it('connects within the promised time', () => { for (const [m, max] of [['chain1', 140], ['chain2', 140], ['chain3', 175], ['heavy', 380]] as const) expect(MOVES[m]!.hits[0]!.t0 * 1000).toBeLessThanOrEqual(max); });
  it('chains four different blows while the button is held', () => { const { g, f } = duel(); f.hp = f.max = 9999; const seen: string[] = []; play(g, 2.2, () => ({ ...none(), az: 6, light: true }), (_q, ev) => { f.state = 'stalk'; f.fall = null; f.x = 0; for (const e of ev) if (e.t === 'swing') seen.push(e.move); }); expect(seen.slice(0, 5)).toEqual(['chain1', 'chain2', 'chain3', 'chain4', 'chain1']); });
  it('remembers a press made slightly too early', () => { const { g } = duel(); const p = none(); p.az = 6; p.press.light = true; g.step(p); let second = false; play(g, 0.4, (_q, t) => { const i = none(); i.az = 6; if (Math.abs(t - 0.1) < STEP / 2) i.press.light = true; return i; }, (_q, ev) => { if (ev.some((e) => e.t === 'swing' && e.move === 'chain2')) second = true; }); expect(second).toBe(true); });
  it('turns a perfectly timed block into a full charge', () => { const { g, f } = duel(); const i = none(); i.az = 6; i.heavy = true; i.press.heavy = true; g.step(i); for (let n = 0; n < 6; n++) g.step({ ...none(), az: 6, heavy: true }); g.hurt(40, 0, -1, true, f); expect(g.hero.hp).toBe(HERO.hp); expect(g.hero.charge).toBe(1); expect(f.state).toBe('stagger'); });
  it('raises the shield as soon as it can when the button is already held', () => { const { g } = duel(); const a = none(); a.az = 6; a.press.light = true; g.step(a); play(g, 0.5, () => ({ ...none(), az: 6, heavy: true })); expect(g.hero.move).toBe('heavy'); });
  it('does not block what comes from behind', () => { const { g, f } = duel(); const i = none(); i.az = 6; i.heavy = true; i.press.heavy = true; g.step(i); for (let n = 0; n < 60; n++) g.step({ ...none(), az: 6, heavy: true }); g.hurt(40, 0, 1, false, f); expect(g.hero.hp).toBeLessThan(HERO.hp - 30); });
  it('gets health back from a flask', () => { const { g } = duel(); g.hero.hp = 100; const p = none(); p.press.flask = true; g.step(p); play(g, 2.5, none); expect(g.hero.hp).toBeCloseTo(100 + HERO.hp * HERO.flask.heal, 0); expect(g.hero.flasks).toBe(HERO.flask.charges - 1); });
  it('needs Guard for Judgement', () => { const { g } = duel(); const p = none(); p.press.r = true; g.step(p); expect(g.hero.move).toBeNull(); g.hero.guard = 80; const q = none(); q.press.r = true; g.step(q); expect(g.hero.move).toBe('judgement'); });
});

describe('the world', () => {
  it('has no steps in the ground to trip over', () => { let worst = [0, 0, 0]; for (let z = -22; z < 22; z += 0.4) for (let x = -30; x < 40; x += 0.05) for (const [a, b] of [[0.05, 0], [0, 0.05]] as const) { const d = Math.abs(height(x + a, z + b) - height(x, z)); if (d > worst[0]!) worst = [d, x, z]; } expect(worst[0], `at ${worst[1]!.toFixed(1)}, ${worst[2]!.toFixed(1)}`).toBeLessThan(0.025); });
  it('gives the same fight for the same input', () => { const a = play(new Fight(9), 25, careful), b = play(new Fight(9), 25, careful); expect([a.hero.x, a.hero.hp, a.kills, a.foes.map((f) => f.x)]).toEqual([b.hero.x, b.hero.hp, b.kills, b.foes.map((f) => f.x)]); });
  it('keeps everyone in the field and out of walls', () => { play(new Fight(4), 60, careful, (g) => { for (const b of [g.hero, ...g.foes]) { expect(Number.isFinite(b.x + b.z + b.face)).toBe(true); expect(b.x).toBeGreaterThanOrEqual(BOUNDS.x0 - 0.01); expect(b.x).toBeLessThanOrEqual(BOUNDS.x1 + 0.01); expect(Math.abs(wrap(b.face))).toBeLessThanOrEqual(Math.PI + 1e-6); } }); expect(SOLIDS.length).toBeGreaterThan(10); });
  it('punishes button mashing and rewards watching', () => {
    const run = (bot: Bot, wave: number) => { let lost = 0, wins = 0; for (let s = 1; s <= 12; s++) { const g = new Fight(s); g.auto = false; g.foes = []; g.spawn(wave); let t = 0; for (; t < 90 && g.foes.some((f) => f.alive) && !g.hero.dead; t += STEP) { g.step(bot(g, t)); g.ev.length = 0; } lost += 1 - g.hero.hp / g.hero.max; if (!g.hero.dead) wins++; } return { lost: +(lost / 12).toFixed(2), wins }; };
    const table = [0, 1, 2, 3, 4, 5, 6].map((w) => ({ wave: w + 1, careless: run(careless, w), careful: run(careful, w) })); if (process.env.SHOW) console.log(table.map((r) => `${r.wave}: careless lost ${r.careless.lost} won ${r.careless.wins}/12 | careful lost ${r.careful.lost} won ${r.careful.wins}/12`).join('\n'));
    expect(table[0]!.careless.lost).toBeGreaterThan(0.12); expect(table[0]!.careless.lost).toBeLessThan(0.45); expect(table[0]!.careful.lost).toBeLessThan(table[0]!.careless.lost); expect(table[2]!.careful.wins).toBeGreaterThanOrEqual(11); expect(table[6]!.careless.wins).toBeLessThanOrEqual(6);
  }, 60000);
  it('keeps the rules free of graphics', () => { for (const f of readdirSync('src/sim')) expect(readFileSync(`src/sim/${f}`, 'utf8')).not.toMatch(/from '(three|\.\.\/(render|ui|app|audio))|document\.|window\./); });
});
