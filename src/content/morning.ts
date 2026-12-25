/** The first few minutes: a cart, a good morning that goes wrong, and three small fights that teach you your own hands. Who comes from where, and when somebody tells you a key. */
import type { FoeKind } from './moves';
import { roadX } from '../sim/lands/kingsacre';

/** what you can be told, the most urgent first */
export const LESSONS = ['flask', 'dash', 'skill', 'heavy', 'strike', 'move', 'take', 'bag'] as const;
export type Lesson = (typeof LESSONS)[number];
export const MORNING = {
  /** where you get up, and which way you look */ up: [-1.6, 35.4, Math.PI] as [number, number, number],
  /** where Hob stands then, and where he steps back to */ hob: [-0.62, 35.4] as [number, number], back: [0.9, 35.9] as [number, number],
  /** three groups, one after the other: who, and where they come from. The first one is Will Harker, and he is yours alone */
  waves: [[['harvester', roadX(25.6) + 0.3, 25.6]], [['harvester', 8.6, 31.4], ['harvester', 9.8, 34.2], ['harvester', 10.6, 29.4]], [['levy', -10.6, 29.8], ['levy', -11.8, 31.8], ['harvester', roadX(24.8), 24.8], ['harvester', 8.8, 30.6]]] as [FoeKind, number, number][][],
  /** seconds of peace before each of them */ calm: [1.6, 3.2, 3.6],
  /** as long as this goes on you stay near the cart: middle, half the width, half the length */ near: { x: -1.6, z: 34.2, w: 13, l: 8.6 },
  /** when the first blow comes down on you the world waits, so that you can find the key: how slow, and how many real seconds at most */ slow: 0.12, most: 2.6,
  /** Hob goes back for the man who walked in front. Where to, and where he is out of sight */ goes: [roadX(13) - 0.6, 13] as [number, number], gone: 17.5,
  /** seconds without the key before somebody tells you about it */ after: { flask: 0.6, dash: 0, skill: 1.6, heavy: 1.8, strike: 0.6, move: 0.9, take: 1.2, bag: 0.8 } satisfies Record<Lesson, number>,
  /** you drink below this share of your health */ thirsty: 0.55, /** the bag is only worth a word for so long */ patience: 18,
};
