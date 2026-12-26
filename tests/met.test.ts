/** The page of everybody you have met: counting, what you learn from it, and what is kept. */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { read, VERSION } from '../src/app/save';
import { DEFAULT } from '../src/content/look';
import { KNOWN, MET_FOLK, MET_KINDS, needs } from '../src/content/met';
import { FOES, type FoeKind } from '../src/content/moves';
import { FOE_MET, FOLK_MET } from '../src/content/text/met';
import { FOLK_IDS } from '../src/content/town';
import { Fight } from '../src/sim/fight';
import { checkTold, FRESH, Story } from '../src/sim/story';

const put = (g: Fight, kind: FoeKind) => { g.foes = []; const f = g.add(kind, g.hero.x, g.hero.z + 2); f.hp = f.max = 1e6; return f; };
describe('everybody you have met', () => {
  it('has a place and words for every enemy and every person', () => { expect([...MET_KINDS].sort()).toEqual(Object.keys(FOES).sort()); expect([...MET_FOLK].sort()).toEqual([...FOLK_IDS].sort()); for (const k of MET_KINDS) for (const t of Object.values(FOE_MET[k])) expect(t.length).toBeGreaterThan(2); for (const w of MET_FOLK) expect(FOLK_MET[w].length).toBeGreaterThan(10); expect(existsSync('assets/ui/met.avif')).toBe(true); });
  it('counts, and says once what helps and once that you know them', () => { const s = new Story(); expect(s.met.harvester).toBeUndefined(); s.see('harvester'); expect(s.met.harvester).toBe(0); const said = Array.from({ length: 40 }, () => s.felled('harvester')); expect(said.filter(Boolean)).toEqual(['helps', 'well']); expect(said[KNOWN.helps - 1]).toBe('helps'); expect(said[KNOWN.well - 1]).toBe('well'); expect(s.met.harvester).toBe(40); expect([1, 2, 3].map(() => s.felled('thresher'))).toEqual([null, null, 'well']); });
  it('hits harder once you know them', () => { const dealt = (n: number) => { const g = new Fight(5); g.story.met.levy = n; const f = put(g, 'levy'); let sum = 0; for (let i = 0; i < 400; i++) sum += g.strike(f, 10, { stop: 0, poise: 0, lift: 0, force: 'light', knock: 0 } as never, 0, 1, 'x', 0, 0); return sum; }; expect(dealt(needs('levy').well) / dealt(needs('levy').well - 1)).toBeCloseTo(1 + KNOWN.more, 3); });
  it('is kept, without rubbish', () => { const s = new Story(); s.see('hound'); s.felled('levy'); expect(new Story(checkTold(JSON.parse(JSON.stringify(s.told)))).met).toEqual({ hound: 0, levy: 1 }); expect(checkTold({ ...FRESH(), met: { levy: -3, dragon: 5, boar: 'two', stag: 2 } }).met).toEqual({ stag: 2 }); });
  it('opens the west gate for whoever stopped the Reeve before there was a Hartwood', () => {
    const old = (told: object) => read(JSON.stringify({ v: 10, last: 'w', box: [], list: [{ id: 'w', look: { ...DEFAULT.warden, name: 'Wyn' }, day: 2, home: 'cart', told: { ...FRESH(), met: undefined, ...told } }] }));
    const a = old({ beaten: { reeve: { wins: 1, told: 2 } }, deeds: ['cart', 'p:floor', 'p:orchard'] }), b = old({ deeds: ['cart'] }); expect(a.v).toBe(VERSION); expect(a.list[0]!.told.deeds).toContain('west'); expect(a.list[0]!.told.met).toMatchObject({ thresher: 1, levy: 2, birdscarer: 1 }); expect(b.list[0]!.told.deeds).not.toContain('west'); expect(b.list[0]!.told.met).toEqual({});
  });
});
