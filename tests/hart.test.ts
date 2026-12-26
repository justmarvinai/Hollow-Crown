/** Hartwood: wire, logs, flowers, fire and light, the trail of the day, and what it is like to be hunted */
import { afterEach, describe, expect, it } from 'vitest';
import { BLOOM, BURN, GLARE, LOGS, SNARE, type FoeKind } from '../src/content/moves';
import { BEASTS, CHASE, TRAIL, TRAILS } from '../src/content/hunt';
import { CLASSES, type Cls } from '../src/content/look';
import { land, resolve, visit } from '../src/sim/field';
import { Fight, STEP, type Ev } from '../src/sim/fight';
import { brookX } from '../src/sim/lands/wood';
import { logAt, plant, setSnare, letGo, ignite, dazzle } from '../src/sim/wood';
import { careful, grown, none, play } from './bots';
import { skilled, worn } from './duels';

afterEach(() => visit('kingsacre'));
const wood = (cls: Cls = 'warden', full = false, x = 0, z = 6, seed = 4) => { const g = new Fight(seed, cls, full, 0, worn(cls, 10), grown(cls, 10), { at: 'wood' }); g.foes = full ? g.foes : []; g.packs = full ? g.packs : []; g.hero.x = x; g.hero.z = z; g.hero.keep(); return g; };
const put = (g: Fight, k: FoeKind, dx = 0, dz = 3) => { const f = g.add(k, g.hero.x + dx, g.hero.z + dz, 'x', g.foes.length, 10); f.state = 'stalk'; f.begin(null); f.face = Math.atan2(-dx, -dz); f.keep(); return f; };
const run = (g: Fight, secs: number, bot = none as (g: Fight, t: number) => ReturnType<typeof none>) => { const L: Ev[] = []; play(g, secs, bot, (_q, ev) => void L.push(...ev)); return L; };

describe('wire', () => {
  it('holds you for a moment, them for longer, and a dash gets you out', () => {
    const g = wood(); g.snares = []; setSnare(g, g.hero.x, g.hero.z, 0); run(g, SNARE.wait + 0.05); expect(g.hero.snared).toBeGreaterThan(0.5); const x = g.hero.x; run(g, 0.4, () => ({ ...none(), mx: 1 })); expect(Math.abs(g.hero.x - x)).toBeLessThan(0.1); let first = true; run(g, 0.4, () => { const i = { ...none(), mx: 1 }; if (first) { i.press.dash = true; first = false; } return i; }); expect(g.hero.x - x).toBeGreaterThan(1.5); expect(g.hero.snared).toBe(0);
    const f = put(g, 'hound', 0, 6), at = [f.x, f.z] as const; setSnare(g, f.x, f.z, 0); const L: Ev[] = []; play(g, SNARE.wait + 0.1, none, (_q, ev) => { L.push(...ev); if (!f.held) { f.x = at[0]; f.z = at[1]; } }); expect(L.some((e) => e.t === 'caught' && e.id === f.id)).toBe(true); expect(f.held).toBeGreaterThan(SNARE.foe - 0.4);
  });
  it('is there again every morning', () => { const g = wood('warden', true); expect(g.snares.length).toBe(land.traps!.length); g.snares.length = 3; g.newDay(); expect(g.snares.length).toBe(land.traps!.length); });
});
describe('a pile of logs', () => {
  it('rolls over whoever stands below, once each, and you as well', () => {
    const g = wood('warden', true); g.foes = []; g.packs = []; const p = g.piles[0]!, s = Math.sin(p.a), c = Math.cos(p.a), a = g.add('boar', p.x + s * 5, p.z + c * 5, 'x', 0, 10), b = g.add('hound', p.x - s * 3, p.z - c * 3, 'x', 1, 10); for (const f of [a, b]) { f.state = 'stalk'; f.rest = 99; f.keep(); } g.hero.x = p.x - s * 8; g.hero.z = p.z - c * 8; g.hero.keep(); const hp = [a.hp, b.hp]; letGo(g, p); run(g, 3.4); expect(a.hp).toBeLessThan(hp[0]! - LOGS.dmg * 0.5); expect(b.hp).toBe(hp[1]); expect(p.t).toBeGreaterThan(9); expect(logAt(p, 0).on).toBe(false);
    const q = g.piles[1]!; g.hero.x = q.x + Math.sin(q.a) * 4; g.hero.z = q.z + Math.cos(q.a) * 4; g.hero.keep(); g.foes = []; g.hero.hp = g.hero.max; letGo(g, q); run(g, 2.4); expect(g.hero.hp).toBeLessThan(g.hero.max);
  });
  it('stands where its logs have room to roll', () => { visit('wood'); for (const [x, z, a] of land.piles!) for (let d = 2; d < 8; d += 1) expect(land.open!(x + Math.sin(a) * d, z + Math.cos(a) * d), `${x}, ${z} after ${d} m`).toBeGreaterThan(-0.4); });
});
describe('fire, light and flowers', () => {
  it('burning goes on for three seconds, or until you dash', () => { const g = wood(); ignite(g, g.hero); const hp = g.hero.hp; run(g, BURN.secs + 0.2); const all = hp - g.hero.hp; expect(all).toBeGreaterThan(0); expect(g.hero.burn).toBeLessThanOrEqual(0); g.hero.hp = hp; ignite(g, g.hero); let t = 0; run(g, 1, () => { const i = { ...none(), mx: 1 }; if (++t === 30) i.press.dash = true; return i; }); expect(hp - g.hero.hp).toBeLessThan(all * 0.5); });
  it('glare makes your blows weaker', () => { const g = wood(), f = put(g, 'boar', 0, 1.6); f.rest = 99; f.max = f.hp = 1e6; const swing = () => { const a = f.hp; g.hero.x = f.x; g.hero.z = f.z - 1.6; run(g, 1.2, (_q, t) => ({ ...none(), light: t < 0.4, ax: f.x, az: f.z })); return a - f.hp; }; const one = swing(); g.hero.power = 0; dazzle(g, g.hero); expect(g.hero.glare).toBeCloseTo(GLARE.secs, 1); expect(swing()).toBeLessThan(one * 0.95); });
  it('a flower bursts where you stood, not where you are', () => { const g = wood(); plant(g, g.hero.x, g.hero.z, BLOOM.wait, null); const hp = g.hero.hp; run(g, BLOOM.wait + 0.2, () => ({ ...none(), mx: 1 })); expect(g.hero.hp).toBe(hp); plant(g, g.hero.x, g.hero.z, BLOOM.wait, null); run(g, BLOOM.wait + 0.2); expect(g.hero.hp).toBeLessThan(hp); });
});
describe('the trail', () => {
  it('leads from sign to sign to an animal with a name, and it is gone until tomorrow once you have it', () => {
    const g = wood('warden', true); g.foes = []; g.packs = []; const T = g.hunt.trail!; expect(T.at).toBe(0); expect(T.signs.length).toBe(4); for (let i = 0; i < 4; i++) { const n = g.hunt.nook!; g.hero.x = n.x; g.hero.z = n.z + 1; g.hero.keep(); expect((g.reach() as { n?: { id: string } } | null)?.n?.id, `sign ${i}`).toBe(`sign${i}`); g.hunt.read(); } expect(g.hunt.nook).toBeNull(); expect(T.prints.length).toBeGreaterThan(12); const f = g.foes.find((q) => q.id === T.beast)!; expect(f.named).toBe(T.name);
    g.hero.x = f.x + 1; g.hero.z = f.z; const meat = g.craft.count('venison'); g.kill(f, [0, 1, 0], false); const L = run(g, 1.5); expect(L.some((e) => e.t === 'trophy' && e.first)).toBe(true); if (T.kind !== 'hound') expect(g.craft.count('venison') + g.spoils.lying.length).toBeGreaterThan(meat); expect(g.story.deeds.has(`trophy:${T.kind}`)).toBe(true); g.hunt.fresh(); expect(g.hunt.trail).toBeNull();
  });
  it('can be followed on every one of its routes, and each kind of animal has names', () => { visit('wood'); const p = { x: 0, z: 0 }; for (const T of TRAILS) { expect(BEASTS[T.kind].length).toBeGreaterThan(1); expect(T.signs.length).toBe(4); for (const [x, z] of [...T.signs.map((s) => [s[1], s[2]]), T.lair] as [number, number][]) { p.x = x; p.z = z; resolve(p, 0.5); expect(Math.hypot(p.x - x, p.z - z), `${T.kind} ${x}, ${z}`).toBeLessThan(1.4); } } expect(TRAIL.meat[0]).toBeGreaterThan(0); });
});
describe('being hunted', () => {
  it('starts by itself, once a day, and never in the middle of a fight', () => { const g = wood('warden', true, 40, 5); g.foes = []; g.packs = []; g.hero.hp = g.hero.max = 1e6; let n = 0; play(g, CHASE.after[1] + 20, none, (_q, ev) => { for (const e of ev) if (e.t === 'horn' && e.s === 'horn') n++; }); expect(n).toBe(1); g.hunt.fresh(); expect((g.hunt as unknown as { due: number }).due).toBe(-1); });
  it('the brook takes your scent away', () => { const g = wood('warden', true, brookX(3) + 0.2, 3); g.foes = []; g.packs = []; g.hunt.sound(); const L = run(g, CHASE.horn + CHASE.lost + 0.4); expect(L.some((e) => e.t === 'horn' && e.s === 'lost')).toBe(true); expect(g.foes.length).toBe(0); });
  it('if you stand they are with you, in three waves, and the last one carries something', () => {
    const g = wood('warden', true, 40, 5); g.foes = []; g.packs = []; g.hero.hp = g.hero.max = 1e6; g.hunt.sound(); const seen: string[] = []; let whip = 0; play(g, 70, none, (q, ev) => { for (const e of ev) if (e.t === 'horn') seen.push(e.s); for (const f of q.foes) if (f.awake && f.pack === 'chase') { if (f.named === CHASE.whip.id) whip++; q.kill(f, [0, 1, 0], false); } }); expect(seen.filter((s) => s === 'wave').length).toBe(CHASE.waves.length); expect(seen.at(-1)).toBe('won'); expect(whip).toBe(1); expect(g.spoils.lying.some((d) => d.item && d.item.rare >= 2) || g.gear.bag.some((i) => i.rare >= 2)).toBe(true);
  });
  it('running keeps them away, and walking does not', () => { const g = wood('warden', true, 60, 8); g.foes = []; g.packs = []; g.hunt.sound(); run(g, CHASE.horn + 0.1); const a = g.hunt.chase!.gap; run(g, 2); expect(g.hunt.chase!.gap).toBeLessThan(a - CHASE.speed * 1.5); });
});
describe('four legs against you', () => {
  it.each(CLASSES)('%s: a careful player gets three hounds down, and a boar', (cls) => { for (const L of [['hound', 'hound', 'hound'], ['boar', 'beater'], ['stag', 'hound'], ['poacher', 'poacher']] as FoeKind[][]) { const g = new Fight(6, cls, false, 0, worn(cls, 10), skilled(cls, 10), { at: 'wood' }); g.foes = []; g.packs = []; g.hero.x = 0; g.hero.z = 6; g.hero.keep(); L.forEach((k, i) => { const f = put(g, k, -3 + i * 3, 5); f.pack = 'x'; }); g.packs.push({ id: 'x', x: 0, z: 10, state: 'fight', away: 0 }); let t = 0; for (; t < 60 && g.foes.some((f) => f.alive) && !g.hero.dead; t += STEP) { g.step(careful(g, t)); g.ev.length = 0; } expect(g.hero.dead, L.join()).toBe(false); expect(g.foes.some((f) => f.alive), L.join()).toBe(false); } }, 30000);
});
