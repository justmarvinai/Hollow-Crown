/** The whole of Kingsacre, one group after the other. Too many quests once made everybody level 13 where their enemies were 6, and no other test said so */
import { afterEach, describe, expect, it } from 'vitest';
import type { Cls } from '../src/content/look';
import { PACKS } from '../src/content/packs';
import { visit } from '../src/sim/field';
import { HART, trip, ROUTE, type Trip } from './arc';
import { careful, careless } from './bots';

afterEach(() => visit('kingsacre'));
const CLASSES: Cls[] = ['warden', 'cantor', 'reaver', 'harrier'], tell = (t: Trip) => t.legs.map((l) => `${l.id} ${l.lvl}v${l.foe} ${l.secs.toFixed(0)}s x${l.tries} ${l.low.toFixed(2)}`).join(', ');
it('the way through visits every group there is', () => { expect([...ROUTE, ...HART].filter((r) => typeof r === 'string').sort()).toEqual(PACKS.map((p) => p.id).sort()); });
describe('from the cart to the Long Acre', () => {
  it.each(CLASSES)('%s: somebody who watches gets there, at the level the Reeve is made for', (cls) => {
    const t = trip(cls, 1, careful), up = t.legs.filter((l) => l.land !== 'kingsacre' && l.foe); expect(t.lvl, tell(t)).toBeGreaterThanOrEqual(8); expect(t.lvl, tell(t)).toBeLessThanOrEqual(10); expect(t.downs, tell(t)).toBeLessThanOrEqual(2);
    for (const l of up) expect(l.lvl - l.foe, `${l.id}: ${tell(t)}`).toBeLessThanOrEqual(1); expect(t.legs.every((l) => l.tries < 4), tell(t)).toBe(true);
  }, 60000);
  it.each(CLASSES)('%s: holding the button is not enough everywhere', (cls) => { const t = trip(cls, 1, careless); expect(t.legs.filter((l) => l.low < 0.45).length, tell(t)).toBeGreaterThanOrEqual(1); expect(t.legs.filter((l) => l.tries > 1).length, tell(t)).toBeLessThanOrEqual(5); }, 60000);
});
