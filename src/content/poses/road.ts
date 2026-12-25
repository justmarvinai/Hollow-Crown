/** What you do in the first half minute, and on a bench later: sleep on a load of flour, lie where the cart threw you, get up, sit down. Shared by all four classes, like the other things hands do without a weapon (trades.ts). Heights count from whatever you are lying on */
import type { ClipDef, FootKey } from '../../anim/clip';
import { poser, type At } from './town';

const K = poser('n');
type P3 = [number, number, number];
const OPEN: P3 = [10, -70, 70], FLAT: P3 = [10, 78, -60];
/** on your back, ankles crossed, one hand under your head, the other on your belly. The shoulders rest on something a little higher */
const LAID: At = { P: [0, -0.86, 0], Pr: [-61, 0, 0], S: [12, 0, 2], H: [16, 20, 12], r: [-0.02, 0.36, -0.12], B: [70, -10], Re: 0.1, l: [0.16, 0.5, -0.62], N: OPEN, Le: 0.5 }, UPTOE: { L: FootKey; R: FootKey } = { L: [0.13, 0.84, 0.09, -62, 16], R: [0.03, 0.8, 0.2, -58, -8] };
const breath = (t: number, a: number): At & { t: number } => ({ t, S: [12 + a * 2.4, 0, 2], H: [16 - a * 2, 20 + a, 12], r: [-0.02, 0.36 + a * 0.014, -0.12] });
const doze: ClipDef = { dur: 4.4, air: [0, 99], feet: [{ t: 0, ...UPTOE }, { t: 4.4, ...UPTOE }], keys: [0, 1.9, 2.5, 4.4].map((t, i) => K(breath(t, i % 3 ? 1 : 0), LAID)) };
/** flat on the ground, thrown there, one arm out. Somebody shakes you by the shoulder, and it does nothing at all */
const DOWN: At = { P: [0, -0.855, 0], Pr: [-84, 6, 0], S: [2, 4, 6], H: [2, 26, 16], r: [-0.16, 0.26, -0.16], B: [50, -10], Re: 0.1, l: [0.62, 0.07, -0.62], N: OPEN }, SPREAD: { L: FootKey; R: FootKey } = { L: [0.2, 0.84, 0.07, -66, 34], R: [-0.13, 0.6, 0.06, -10, -24] };
const shaken = (t: number): (At & { t: number })[] => [{ t, S: [5, 9, 10], H: [5, 14, 4], P: [0.012, -0.85, 0] }, { t: t + 0.13, S: [1, 1, 3], H: [0, 32, 22], P: [-0.008, -0.856, 0] }];
const flat: ClipDef = { dur: 2.6, air: [0, 99], feet: [{ t: 0, ...SPREAD }, { t: 2.6, ...SPREAD }], keys: [K({ t: 0 }, DOWN), ...[...shaken(0.3), ...shaken(0.56), ...shaken(0.82)].map((k) => K(k, DOWN)), K({ t: 1.12 }, DOWN), K({ t: 1.9, S: [4, 4, 6] }, DOWN), K({ t: 2.6 }, DOWN)] };
/** up on an elbow, a hand to the head, over one knee, and on your feet before you know what for */
const wake: ClipDef = { dur: 2.3, air: [0, 1.36], feet: [{ t: 0, ...SPREAD }, { t: 0.42, L: [0.2, 0.72, 0.04, -40, 26], R: [-0.14, 0.42, 0.02, -4, -14] }, { t: 0.86, L: [0.18, 0.34, 0, 0, 16], R: [-0.13, 0.2, 0.05, 20, -8] }, { t: 1.12, L: [0.17, 0.3, 0, 0, 14], R: [-0.13, -0.3, 0.09, 62, -4] }, { t: 1.36, L: [0.16, 0.24, 0, 0, 14], R: [-0.14, -0.26, 0.06, 58, -6] }], steps: [[1.5, 1.86, 'R', -0.14, -0.03, -16, 0.07]], keys: [
  K({ t: 0 }, DOWN), K({ t: 0.16, H: [18, 8, 4], S: [10, 2, 2] }, DOWN),
  K({ t: 0.44, P: [0, -0.84, -0.04], Pr: [-34, 0, 0], S: [24, -8, 0], H: [6, -10, 0], r: [-0.3, 0.12, -0.34], B: [0, -60], l: [0.24, 0.5, 0.2], N: FLAT, Re: 0.1, Le: 0.1 }),
  K({ t: 0.74, P: [0, -0.82, 0], Pr: [-14, 0, 0], S: [30, -4, 0], H: [22, -4, 6], r: [-0.28, 0.12, -0.22], B: [0, -60], l: [0.09, 0.86, 0.2], N: [30, 40, 0], Le: 0.35 }),
  K({ t: 0.98, P: [0, -0.7, 0.02], Pr: [10, 0, 0], S: [30, 0, 0], H: [10, 6, 0], r: [-0.26, 0.2, 0.1], B: [10, -50], l: [0.1, 0.9, 0.26], N: [30, 40, 0], Le: 0.35 }),
  K({ t: 1.2, P: [0, -0.52, 0.02], Pr: [12, 0, 0], S: [24, 4, 0], H: [-6, 16, 0], r: [-0.24, 0.5, 0.26], B: [10, -30], l: [0.2, 0.62, 0.36], N: FLAT }),
  K({ t: 1.44, P: [0, -0.4, 0.06], Pr: [14, 0, 0], S: [26, 4, 0], H: [-10, 6, 0], r: [-0.28, 0.66, 0.2], B: [0, -20], l: [0.2, 0.68, 0.38], N: FLAT }),
  K({ t: 1.82, P: [0, -0.1, 0.03], Pr: [6, 0, 0], S: [14, -4, 0], H: [-4, -16, 0], r: [-0.3, 0.86, 0.16], B: [0, -20], l: [0.28, 0.9, 0.2], N: [58, 0, 0] }),
  K({ t: 2.3, P: [0, -0.05, 0], Pr: [3, 0, 0], S: [7, 0, 0], H: [2, 0, 0], r: [-0.27, 0.92, 0.2], B: [0, -10], l: [0.27, 0.92, 0.18], N: [58, 0, 0] })] };
/** on a bench: back onto it, hands on your knees, and then for as long as you like. From `SAT` on it goes round and round */
const SEAT: P3 = [0, -0.43, -0.52], SITS: { L: FootKey; R: FootKey } = { L: [0.17, 0.0, 0, 0, 14], R: [-0.16, -0.08, 0, 0, -12] }, REST: At = { P: SEAT, Pr: [-4, 0, 0], S: [7, 0, 0], H: [0, 0, 0], r: [-0.19, 0.64, -0.2], B: [40, 6], l: [0.19, 0.64, -0.2], N: [0, 78, -80], Re: 0.1, Le: 0.1 };
export const SAT = { from: 1.1, round: 15 };
const bench = (t: number, more: Partial<At> = {}): ReturnType<typeof K> => K({ t, ...more } as At & { t: number }, REST);
const perch: ClipDef = { dur: SAT.from + SAT.round, air: [0, 99], feet: [{ t: 0, L: [0.13, 0.06, 0, 0, 14], R: [-0.13, -0.03, 0, 0, -16] }, { t: 0.26, L: [0.17, 0.02, 0.04, 6, 14], R: [-0.14, -0.05, 0, 0, -14] }, { t: 0.42, ...SITS }, { t: 99, ...SITS }], keys: [
  K({ t: 0, r: [-0.3, 0.9, 0.12], B: [0, -10], l: [0.3, 0.9, 0.12], N: [58, 0, 0] }), K({ t: 0.3, P: [0, -0.16, -0.24], Pr: [16, 0, 0], S: [26, 0, 0], H: [4, 0, 0], r: [-0.22, 0.74, 0.12], B: [20, 0], l: [0.22, 0.74, 0.12], N: [30, 40, -40] }), K({ t: 0.6, P: [0, -0.42, -0.5], Pr: [8, 0, 0], S: [20, 0, 0], H: [8, 0, 0], r: [-0.19, 0.65, -0.14], B: [40, 6], l: [0.19, 0.65, -0.14], N: [0, 78, -80] }), bench(0.86, { S: [3, 0, 0], H: [-4, 0, 0] }), bench(SAT.from),
  bench(SAT.from + 2.2, { S: [9, 3, 0], H: [2, 24, 3] }), bench(SAT.from + 4.1, { S: [6, 4, 0], H: [-2, 30, 4] }), bench(SAT.from + 5.4, { S: [1, 0, 0], H: [-10, 2, 0], Pr: [-8, 0, 0] }), bench(SAT.from + 6.7, { S: [2, -2, 0], H: [-8, -10, -3], Pr: [-8, 0, 0] }), bench(SAT.from + 8.6, { S: [6, -5, 0], H: [0, -30, -4] }),
  bench(SAT.from + 10.2, { S: [22, 0, 0], H: [12, -6, 0], r: [-0.11, 0.66, -0.1], l: [0.11, 0.66, -0.1] }), bench(SAT.from + 12.6, { S: [24, 0, 0], H: [6, 8, 2], r: [-0.11, 0.66, -0.1], l: [0.11, 0.66, -0.1] }), bench(SAT.from + 14, { S: [10, 0, 0], H: [2, 2, 0] }), bench(SAT.from + SAT.round)] };
/** hands on your knees, and up */
const arise: ClipDef = { dur: 0.72, air: [0, 0.6], feet: [{ t: 0, ...SITS }, { t: 0.6, L: [0.15, 0.0, 0, 0, 14], R: [-0.14, -0.06, 0, 0, -14] }], keys: [bench(0), bench(0.14, { S: [30, 0, 0], H: [-8, 0, 0], Pr: [8, 0, 0], r: [-0.17, 0.62, -0.1], l: [0.17, 0.62, -0.1] }), K({ t: 0.34, P: [0, -0.22, -0.26], Pr: [18, 0, 0], S: [26, 0, 0], H: [-10, 0, 0], r: [-0.22, 0.72, 0.06], B: [20, 0], l: [0.22, 0.72, 0.06], N: [30, 40, -40] }), K({ t: 0.56, P: [0, -0.05, -0.02], Pr: [4, 0, 0], S: [8, 0, 0], H: [-2, 0, 0], r: [-0.28, 0.88, 0.14], B: [0, -10], l: [0.28, 0.88, 0.14], N: [58, 0, 0] }), K({ t: 0.72, r: [-0.28, 0.91, 0.16], B: [0, -10], l: [0.28, 0.91, 0.16], N: [58, 0, 0] })] };
export const ROAD_CLIPS: Record<string, ClipDef> = { doze, flat, wake, perch, arise };
