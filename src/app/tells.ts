/** What the attacks of the newer enemies sound like and what they do to the ground: when they begin (tell), when they come down (swing). slam = how far in front of them, and how hard. mow = half the angle, and how far it cuts */
import type { FoeKind } from '../content/moves';
type Snd = [name: string, v: number, r: number];
type Tell = { tell: Snd; swing: Snd; slam?: [number, number]; mow?: [number, number] };
export const ATK: Partial<Record<FoeKind, Record<string, Tell>>> = {
  sackman: { shove: { tell: ['sack', 0.5, 0.8], swing: ['shove', 0.7, 0.8], slam: [1.2, 0.6] }, swing: { tell: ['draw', 0.4, 0.8], swing: ['heavy', 0.6, 0.85], slam: [1.6, 1.2] } },
  scarecrow: { swoop: { tell: ['sprung', 0.5, 1.2], swing: ['reap', 0.6, 0.9], mow: [80, 2.6] }, rake: { tell: ['draw', 0.5, 1.2], swing: ['reap', 0.5, 1.2], mow: [60, 2.4] } },
  beetle: { nip: { tell: ['chitter', 0.4, 1.25], swing: ['shell', 0.35, 1.5] } },
  beadle: { poke: { tell: ['draw', 0.5, 0.9], swing: ['swing', 0.8, 0.75] }, round: { tell: ['draw', 0.6, 0.7], swing: ['great', 0.8, 0.9], mow: [95, 3.2] }, bring: { tell: ['draw', 0.6, 0.65], swing: ['great', 0.7, 0.8], slam: [2.6, 1.7] }, whistle: { tell: ['draw', 0.2, 1], swing: ['alarm', 0.9, 1] }, line: { tell: ['draw', 0.2, 1], swing: ['call', 0.6, 1.25] } },
  miller: { swipe: { tell: ['stone', 0.12, 0.4], swing: ['great', 0.9, 0.75], mow: [80, 3] }, heave: { tell: ['heave', 0.7, 0.75], swing: ['great', 0.8, 0.7], slam: [2.2, 2.2] }, roll: { tell: ['heave', 0.8, 0.9], swing: ['shove', 0.4, 0.7] }, fist: { tell: ['heave', 0.5, 1.1], swing: ['shove', 0.8, 0.7], slam: [1.3, 0.8] } },
  queen: { bite: { tell: ['rattle', 0.7, 1.1], swing: ['crunch', 0.9, 0.8], slam: [2.2, 1] }, stamp: { tell: ['queen', 0.7, 1.2], swing: ['stomp', 1, 0.7], slam: [1.6, 2.4] }, charge: { tell: ['rattle', 0.8, 0.85], swing: ['shell', 0.1, 1] }, dig: { tell: ['rattle', 0.7, 1.3], swing: ['shell', 0.1, 1] }, brood: { tell: ['queen', 0.8, 1.35], swing: ['shell', 0.1, 1] } },
};
