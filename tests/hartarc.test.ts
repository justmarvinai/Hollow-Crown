/** All of Hartwood, one group after the other, with everybody who joins and everything people ask for on the way: where somebody ends up who came from Kingsacre at level 9 */
import { afterEach, describe, expect, it } from 'vitest';
import type { Cls } from '../src/content/look';
import { visit } from '../src/sim/field';
import { HART, stuck, trip, type Trip } from './arc';
import { careful, careless } from './bots';

afterEach(() => visit('kingsacre'));
const CLASSES: Cls[] = ['warden', 'cantor', 'reaver', 'harrier'], tell = (t: Trip) => t.legs.map((l) => `${l.id} ${l.lvl}v${l.foe} ${l.secs.toFixed(0)}s x${l.tries} ${l.low.toFixed(2)}`).join(', '), BIG = ['kennels', 'gaffer', 'pointer', 'thrale'];
describe('from the wood gate to the Stand', () => {
  it.each(CLASSES)('%s: somebody who watches gets there, at the level the Huntmaster is made for', (cls) => {
    const t = trip(cls, 1, careful, { route: HART, lvl: 9 }); expect(t.lvl, tell(t)).toBeGreaterThanOrEqual(12); expect(t.lvl, tell(t)).toBeLessThanOrEqual(14); expect(t.downs, tell(t)).toBeLessThanOrEqual(2); expect(t.legs.every((l) => l.tries < 4), tell(t)).toBe(true); for (const l of t.legs) if (l.foe) expect(l.lvl - l.foe, `${l.id}: ${tell(t)}`).toBeLessThanOrEqual(1); expect(stuck).toEqual([]);
    // the big ones get to do what they can
    for (const l of t.legs) if (BIG.includes(l.id)) { expect(l.secs, `${l.id}: ${tell(t)}`).toBeGreaterThan(20); expect(l.secs, `${l.id}: ${tell(t)}`).toBeLessThan(145); }
  }, 60000);
  it.each(CLASSES)('%s: holding the button beats the small groups and not all of the big ones', (cls) => { /* two journeys: one of them can be plain luck */ const T = [1, 2].map((s) => trip(cls, s, careless, { route: HART, lvl: 9 })), all = T.map(tell).join(' | '); for (const t of T) expect(t.legs.filter((l) => !BIG.includes(l.id) && l.tries > 1).length, all).toBeLessThanOrEqual(3); expect(T.flatMap((t) => t.legs.filter((l) => l.low < 0.45)).length, all).toBeGreaterThanOrEqual(2); }, 90000);
});
