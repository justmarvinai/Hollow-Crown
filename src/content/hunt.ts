/** Hunting in Hartwood, both ways round: the trail somebody large has left this morning, and the horn that means the trail is yours. The rules are in sim/hunt.ts, the words in text/hunt.ts. */
import type { FoeKind, Habit } from './moves';
import type { LandId } from '../sim/land';

export type SignKind = 'signprint' | 'signrub' | 'signtuft' | 'signbed';
export type Quarry = 'boar' | 'stag' | 'hound';
/** signs = what they left and where, in this order. Prints lead from each to the next, the last ones to lair */
export const TRAILS: { kind: Quarry; signs: [SignKind, number, number][]; lair: [number, number] }[] = [
  { kind: 'boar', signs: [['signprint', 3.6, 9.6], ['signrub', 7.4, 23.6], ['signtuft', -0.4, 46.2], ['signbed', -8.2, 51.6]], lair: [-16.4, 54.4] },
  { kind: 'stag', signs: [['signprint', 2.6, -10.6], ['signtuft', 5.6, -24.2], ['signrub', 25.2, -30.2], ['signbed', 57.4, -33.4]], lair: [69.6, -42.6] },
  { kind: 'hound', signs: [['signprint', -8.2, 3.6], ['signtuft', -26.4, 4.6], ['signrub', -48.4, 15.4], ['signbed', -58.8, 44.8]], lair: [-69.4, 52.4] },
  { kind: 'boar', signs: [['signprint', -8.6, 1.2], ['signrub', -33.6, 5.6], ['signtuft', -46.6, -6.4], ['signbed', -26.4, -28.8]], lair: [-13.6, -32.4] },
  { kind: 'stag', signs: [['signprint', 8.4, 3.4], ['signtuft', 33.4, 5.6], ['signrub', 47.4, 13.6], ['signbed', 39.4, 35.4]], lair: [28.6, 39.2] },
];
/** the ones with a name. A different one each time, and all of them are larger than they should be */
export const BEASTS: Record<Quarry, { id: string; habits: Habit[] }[]> = { boar: [{ id: 'cobbler', habits: ['stubborn'] }, { id: 'thursday', habits: ['quick'] }], stag: [{ id: 'sexton', habits: ['quick'] }, { id: 'longmeg', habits: ['stubborn'] }], hound: [{ id: 'mercy', habits: ['loud', 'quick'] }, { id: 'dibber', habits: ['loud'] }] };
export const TRAIL = { land: 'wood' as LandId, lvl: 11, /** metres between two prints */ step: { boar: 0.8, stag: 1.15, hound: 0.72 } as Record<Quarry, number>, /** how close to kneel down */ r: 1.7, xp: 12, /** what the animal leaves besides its hide */ meat: [2, 3] as [number, number], /** how often any other boar or stag leaves a hide */ others: 0.35, size: 1.26 };

/** Being hunted. gap = metres between them and you when the horn sounds, speed = how fast they are, lost = seconds in the brook until they have lost you, oak = how close to the King Oak you turn round and stand */
export const CHASE = {
  land: 'wood' as LandId, lvl: 10, after: [70, 150] as [number, number], horn: 3.4, gap: 58, speed: 6.5, lost: 0.35, oak: 9.5, far: 13, pause: 2.4, xp: 45,
  waves: [[['hound', 3]], [['hound', 3], ['beater', 1]], [['whip', 1], ['hound', 2], ['boar', 1]]] as ['hound' | 'beater' | 'boar' | 'whip', number][][], /** the one at the end */ whip: { id: 'whipperin', kind: 'beater' as FoeKind, habits: ['quick'] as Habit[] },
};
