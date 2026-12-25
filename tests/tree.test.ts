import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { read, VERSION } from '../src/app/save';
import { ABILITY_IDS } from '../src/content/abilities';
import { DEFAULT, type Cls } from '../src/content/look';
import { NODES, nodesOf } from '../src/content/nodes';
import { ABILITY_TEXT, PANE_TEXT } from '../src/content/text/skills';
import { sheetOf, tileAt } from '../src/ui/art';
import { BAND, HUB, windowOf } from '../src/ui/rose';
import { SIGNED } from '../src/ui/signs';
import { Growth } from '../src/sim/growth';
const CLS: Cls[] = ['warden', 'cantor', 'reaver', 'harrier'];

describe('the rose window', () => {
  it('has a pane for each of the 45 and a boss for each ability', () => { for (const c of CLS) { const w = windowOf(c); expect(new Set(w.panes.map((p) => p.id))).toEqual(new Set(nodesOf(c).map((n) => n.id))); expect(w.panes.length).toBe(45); expect(new Set(w.bosses.map((b) => b.id)).size).toBe(9); expect(w.panes.filter((p) => p.key).length).toBe(3); } });
  it('is the same shape for every class, because all three share one frame', () => { const s = (c: Cls) => JSON.stringify([windowOf(c).panes.map((p) => p.edge), windowOf(c).bosses.map((b) => b.at)]); expect(s('cantor')).toBe(s('warden')); expect(s('reaver')).toBe(s('warden')); });
  it('keeps glass and bosses inside the frame and off each other', () => { const { panes, bosses } = windowOf('warden'); for (const p of panes) for (const [x, y] of p.edge) { const r = Math.hypot(x, y); expect(r).toBeGreaterThan(HUB); expect(r).toBeLessThan(BAND[0]); } for (const b of bosses) for (const p of panes) for (const [x, y] of p.edge) expect(Math.hypot(x - b.at[0], y - b.at[1])).toBeGreaterThan(b.r - 5); });
  it('has a sign and words for every pane', () => { for (const id of Object.keys(NODES)) { expect(SIGNED[id], id).toBeTruthy(); expect(PANE_TEXT[id]?.[0], id).toBeTruthy(); } for (const a of ABILITY_IDS) expect(ABILITY_TEXT[a][0]).toBeTruthy(); });
});
describe('the pictures on the bar', () => {
  it('come in the order the picture script writes them', () => {
    const py = readFileSync('tools/assets/ui.py', 'utf8'), hands = /^HANDS = dict\((.*?)\);/m.exec(py)![1]!, skills = [.../^SKILL = dict\((.*)\)$/m.exec(py)![1]!.matchAll(/(\w+)=(?!\()/g)].map((m) => m[1]!);
    CLS.forEach((c, n) => { const arms = [...new RegExp(`${c}=\\[(.*?)\\]`).exec(hands)![1]!.matchAll(/'(\w+)'/g)].map((m) => m[1]!); expect(sheetOf(c)).toEqual([...arms.flatMap((a) => [`light.${a}`, `heavy.${a}`]), ...skills.slice(n * 9, n * 9 + 9), 'dash', 'flask']); const L = sheetOf(c); expect(tileAt(c, L[L.length - 1]!).rows).toBe(Math.ceil(L.length / 8)); });
  });
});
describe('saves from before levels', () => {
  it('get a level of their own and gear that fits it', () => { const f = read(JSON.stringify({ v: 3, last: 'a', list: [{ id: 'a', look: DEFAULT.warden, day: 3, home: 'cart', seen: [], secs: 60, at: 1, gear: { worn: { weapon: { id: 1, base: 'sword', rare: 0, lvl: 3, q: 50, stats: [] } }, bag: [{ id: 2, base: 'token', rare: 1, lvl: 2, q: 50, stats: [['vit', 6]] }], coins: 5 } }] })), c = f.list[0]!; expect(f.v).toBe(VERSION); expect(c.grown.lvl).toBeGreaterThanOrEqual(1); expect(c.gear.worn.weapon!.lvl).toBe(5); expect(c.gear.bag[0]!.lvl).toBe(3); expect(Object.keys(c.grown.keys)).toEqual(['q', 'e', 'r']); });
  it('cannot be talked into panes nobody could have', () => { const f = read(JSON.stringify({ v: 4, last: 'a', list: [{ id: 'a', look: DEFAULT.warden, grown: { lvl: 3, xp: 1e9, panes: [...Object.keys(NODES)], keys: { q: 'last', e: 'choir', r: 7 }, known: ['x'] } }] })), g = new Growth('warden', f.list[0]!.grown); expect(g.lvl).toBe(3); expect(g.spent).toBeLessThanOrEqual(2); expect(g.xp).toBeLessThan(g.need); expect(g.keys).toEqual(new Growth('warden').keys); });
});
