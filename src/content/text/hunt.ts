/** Everything said about hunting in Hartwood: the signs on a trail, what hangs over the fireplace, the horn, wires, logs, fire and light. */
import type { Quarry, SignKind } from '../hunt';

/** where it goes on: north is up */
export const WAYS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
export const HUNT_TEXT = {
  sign: {
    boar: { signprint: 'Two toes, and deep.', signrub: 'Mud on the bark, as high as your hip.', signtuft: 'Bristles on a thorn.', signbed: 'It slept here. The leaves are still warm.' },
    stag: { signprint: 'Narrow prints, a long way apart.', signrub: 'The bark is rubbed off, higher than you can reach.', signtuft: 'Red hair on a thorn.', signbed: 'A bed in the ferns, and still warm.' },
    hound: { signprint: 'Paws as wide as your hand.', signrub: 'Scratches on the trunk. It stood up for them.', signtuft: 'White hair on a thorn.', signbed: 'Flat leaves and half a ham.' },
  } as Record<Quarry, Record<SignKind, string>>,
  on: (say: string, way: string) => `${say} It went ${way}.`, last: (say: string, way: string) => `${say} It is close by, to the ${way}.`,
  trophy: 'Berta will want something of it for the wall.', again: 'That one had been getting on everybody\'s nerves.',
  horn: ['A horn in the wood', 'The hounds are out, and they have found your trail.'] as [string, string], bar: 'The hounds', metres: (n: number) => `${n} m`,
  run: 'They lose you if you cross the brook. At the King Oak you can put your back to something and fight.', bay: 'You stop running.', wave: (n: number, of: number) => `${n} of ${of}`, won: ['Nobody is following you', 'It stays quiet until tomorrow.'] as [string, string], lost: 'They have lost you at the water.',
  peg: 'Knock out the peg', snared: 'A dash cuts you loose.', burn: 'A dash puts the fire out.', glare: 'You can hardly see. Your blows are weaker until it passes.', logs: 'The logs roll over everybody below them.',
};
