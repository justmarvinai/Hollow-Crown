/** The attack on the cart: who comes, who helps, what you are told and when, and that nobody who has just started gets stuck in it */
import { afterEach, describe, expect, it } from 'vitest';
import { appendFileSync } from 'node:fs';
import { LESSONS, MORNING, type Lesson } from '../src/content/morning';
import { CLASSES, type Cls } from '../src/content/look';
import { visit } from '../src/sim/field';
import { Fight, STEP, type Ev } from '../src/sim/fight';
import { careful, careless, none, play, type Bot } from './bots';

afterEach(() => visit('kingsacre'));
/** the groups further away can't be reached while this goes on, so they are left out: it saves a lot of time */
const fresh = (cls: Cls, seed = 3) => { const g = new Fight(seed, cls), far = new Set(g.packs.filter((p) => p.id !== 'road').map((p) => p.id)); g.foes = g.foes.filter((f) => !far.has(f.pack)); g.packs = g.packs.filter((p) => !far.has(p.id)); g.wakeUp(); return g; };
type Run = { secs: number; deaths: number; low: number; lvl: number; told: Set<Lesson>; order: string[]; over: boolean; hobLow: number };
/** plays it to the end. Whoever falls gets up again after a moment, as the player does */
function through(cls: Cls, bot: Bot, seed: number, cap = 240): Run {
  const g = fresh(cls, seed), o: Run = { secs: 0, deaths: 0, low: 1, lvl: 1, told: new Set(), order: [], over: false, hobLow: 1 }; let down = 0;
  for (; o.secs < cap && !o.over; o.secs += STEP) { g.step(bot(g, o.secs)); const q = g, ev = g.ev.splice(0), M = q.morning; if (M?.lesson) o.told.add(M.lesson); if (!q.hero.dead) o.low = Math.min(o.low, q.hero.hp / q.hero.max); const k = q.mate('hob'); if (k) o.hobLow = Math.min(o.hobLow, k.hp / k.max); for (const e of ev) { if (e.t === 'dead') o.deaths++; if (e.t === 'morning') { o.order.push(e.s); if (e.s === 'over') { o.over = true; o.lvl = q.grow.lvl; } } } if (q.hero.dead && (down += 1 / 120) > 2) { down = 0; q.restart(); } }
  return o;
}

describe('the attack on the cart', () => {
  it('comes in three groups, Hob helps with two of them and then goes to look for Dunstan', () => {
    const g = fresh('warden'), seen: Ev[] = []; expect(g.mate('hob')).toBeTruthy(); expect(g.company.all.hob).toBeUndefined(); expect(g.folk.some((v) => v.who === 'hob')).toBe(false); let hob = 0; play(g, 200, careful, (q, ev) => { seen.push(...ev); if (q.mates.length) hob = q.morning?.n ?? hob; }); const L = seen.filter((e) => e.t === 'morning').map((e) => (e as { s: string }).s).filter((s) => s !== 'edge');
    expect(L).toEqual(['wave', 'won', 'wave', 'won', 'leaves', ...(L.indexOf('gone') < L.lastIndexOf('wave') ? ['gone', 'wave', 'won'] : ['wave', 'gone', 'won']), 'over']); expect(hob).toBe(2); expect(g.mates.length).toBe(0); expect(g.company.kept.out).toEqual([]); expect(g.story.deeds.has('cart')).toBe(true); expect(g.folk.some((v) => v.who === 'hob')).toBe(true); expect(g.packs.filter((p) => p.id.startsWith('cart')).every((p) => p.state === 'done')).toBe(true);
  });
  it.each(CLASSES)('is won by everybody, however they play: %s', (cls) => {
    const T: string[] = []; for (const [name, bot, n] of [['well', careful, 6], ['badly', careless, 6] ] as [string, Bot, number][]) { const R = Array.from({ length: n }, (_, i) => through(cls, bot, i + 2)), avg = (f: (r: Run) => number) => R.reduce((a, r) => a + f(r), 0) / n; T.push(`${cls} ${name}: ${avg((r) => r.secs).toFixed(0)} s, falls ${avg((r) => r.deaths).toFixed(2)}, low ${avg((r) => r.low).toFixed(2)}, hob ${avg((r) => r.hobLow).toFixed(2)}, lvl ${avg((r) => r.lvl).toFixed(1)}, told ${[...new Set(R.flatMap((r) => [...r.told]))].join(' ')}`); expect(R.every((r) => r.over), `${cls} ${name}`).toBe(true); if (bot === careful) expect(avg((r) => r.deaths)).toBeLessThan(0.2); expect(avg((r) => r.deaths)).toBeLessThan(1.2); expect(avg((r) => r.secs)).toBeLessThan(150); }
    if (process.env.OUT) appendFileSync(process.env.OUT, `${T.join('\n')}\n`);
  }, 120000);
  it('tells somebody who does nothing about one key at a time, and stops as soon as they have used it', () => {
    const g = fresh('reaver'); let t = 0; const L: (Lesson | null)[] = []; play(g, 12, none, (q) => { if (L[L.length - 1] !== (q.morning?.lesson ?? null)) L.push(q.morning?.lesson ?? null); t++; }); expect(L).toContain('move'); expect(L).toContain('strike'); expect(L).toContain('dash');
    const h = fresh('reaver'); play(h, 3, (q) => ({ ...none(), mx: 1, ax: q.hero.x + 4, az: q.hero.z })); expect(h.morning!.did.has('move')).toBe(true); expect(h.morning!.lesson).not.toBe('move');
  });
  it('waits for you the first time a blow comes down, but not for ever', () => {
    const g = fresh('warden'); let slow = 0, real = 0; play(g, 14, none, (q) => { const p = q.morning?.pace ?? 1; if (p < 1) { slow++; real += 1 / 120 / p; } }); expect(slow).toBeGreaterThan(10); expect(real).toBeLessThan(MORNING.most + 0.3);
  });
  it('says nothing to somebody who knows it all already', () => { const R = Array.from({ length: 4 }, (_, i) => through('warden', (g, t) => (t < 1.4 ? { ...none(), mx: Math.sin(t * 5), mz: Math.cos(t * 5), ax: g.hero.x, az: g.hero.z - 4 } : careful(g, t)), i + 20)); for (const r of R) { expect(r.told.has('move')).toBe(false); expect(r.told.has('strike')).toBe(false); } });
  it('leaves Will Harker to you, because Hob has known him all his life', () => { const g = fresh('warden'); let hit = 0; play(g, 14, none, (_q, ev) => { hit += ev.filter((e) => e.t === 'hit' && (e as { by?: string }).by === 'hob').length; }); const w = g.foes.find((f) => f.pack === 'cart1')!; expect(w.hp).toBe(w.max); expect(hit).toBe(0); });
  it('keeps you near the cart until it is over, and lets you go afterwards', () => {
    const g = fresh('cantor'); let edge = 0; play(g, 6, (q) => ({ ...none(), mx: -1, ax: q.hero.x - 4, az: q.hero.z }), (_q, ev) => { edge += ev.filter((e) => e.t === 'morning' && e.s === 'edge').length; }); expect(g.hero.x).toBeGreaterThanOrEqual(MORNING.near.x - MORNING.near.w - 0.01); expect(edge).toBe(1); let way = false; play(g, 5, (q) => ({ ...none(), mx: Math.sign(-1 - q.hero.x), mz: 1, ax: q.hero.x, az: q.hero.z + 4 }), (_q, ev) => { way ||= ev.some((e) => e.t === 'way'); }); expect(way).toBe(false);
  });
  it('leaves a coat behind that you can put on, and says so', () => {
    const g = fresh('harrier'); let over = 0; const told = new Set<Lesson>(); play(g, 220, (q, t) => { if (!q.morning || q.morning.on) return careful(q, t); over = t; /* the group down the road would come for somebody who just stands there */ q.foes = q.foes.filter((f) => f.pack !== 'road'); const d = q.spoils.lying.find((o) => o.item?.base === 'carter.chest'), i = none(); if (d) { const l = Math.hypot(d.x - q.hero.x, d.z - q.hero.z); if (l > 1) { i.mx = (d.x - q.hero.x) / l; i.mz = (d.z - q.hero.z) / l; } else i.press.use = true; } return i; }, (q) => { if (q.morning?.lesson) told.add(q.morning.lesson); }); expect(over).toBeGreaterThan(0); expect(g.gear.bag.some((i) => i.base === 'carter.chest')).toBe(true); expect(told.has('bag')).toBe(true); expect(g.morning).toBeNull();
  });
  it('sends one less every time they get you', () => { const g = fresh('cantor'); let most = 0, falls = 0, last = 99; play(g, 160, none, (q, ev) => { for (const e of ev) { if (e.t === 'dead') falls++; if (e.t === 'morning' && e.s === 'wave') last = q.foes.filter((f) => f.pack === `cart${e.n + 1}` && f.alive).length; } most = Math.max(most, falls); if (q.hero.dead && q.hero.deadT > 2) q.restart(); if (q.morning?.n === 0 && q.foes.some((f) => f.pack === 'cart1' && f.alive) && falls > 0) for (const f of q.foes) if (f.pack === 'cart1') f.hp = 0.5; }); expect(falls).toBeGreaterThan(0); expect(last).toBeGreaterThan(0); });
  it('knows a word for every key', () => { expect(Object.keys(MORNING.after).sort()).toEqual([...LESSONS].sort()); });
});
