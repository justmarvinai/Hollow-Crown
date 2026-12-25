/** Bows and javelins. With a bow, G is the right hand on the string and N says how the bow stands. */
import { bowOf } from '../../../anim/bow';
import type { ClipDef, Key } from '../../../anim/clip';
import type { Hold } from '../../../anim/rig';
import type { Style } from '../style';

const E: [number, number, number] = [-0.573, -0.819, 0];
export type Part = Omit<Key, 't'>;
/** measures of the four bows, the same numbers as in harrier.py */
export const LONG = bowOf([0.84, -0.15, 0.165, 0.15, -0.006, 0.44, -0.044])!, HUNT = bowOf([0.56, -0.092, 0.165, 0.13, -0.045, 0.34, -0.132])!;
export const bowHold = (bow: typeof LONG): Hold => ({ edge: E, tip: bow.half, butt: bow.half, shield: false, edge2: [0.573, -0.819, 0], bow });

/** arrow on the string, not pulled */
export const NOCKED: Part = { R: [-40, -24, 0.42], B: [-50, 60], Re: 0.35, Le: 0.15, G: [1, 0.18] };
export const HOME: Part = { G: [0, 0.18] };
/** everything behind the arrow: left shoulder towards the mark, the hand under the cheekbone. The feet may do as they like */
export const FULL: Part = { P: [0, -0.06, 0], Pr: [2, -24, 0], S: [2, -36, 3], H: [4, 2, -8], L: [2, 2, 0.83], N: [-82, 44, 0], Le: 0.05, R: [-126, 12, 0.34], B: [-140, 40], Re: 0.95 };
/** the hand goes over the shoulder for the next one */
export const over = (t: number, d: number, p: Part = {}): Key[] => [{ t, S: [2, -20, 3], H: [2, 0, -4], ...p, R: [-178, 46, 0.36], B: [-150, 66], Re: 1, G: [0, 0.18] }, { t: t + d * 0.34, R: [-168, 66, 0.42], B: [-130, 80], Re: 1, G: [0, 0.18] }, { t: t + d * 0.72, R: [-70, 34, 0.38], B: [-60, 70], Re: 0.7, G: [0.12, 0.17] }, { t: t + d, S: [6, -8, 0], L: [4, -20, 0.62], N: [-66, 44, 4], R: [-40, -20, 0.42], B: [-50, 60], Re: 0.4, G: [1, 0.17] }];
/** draws until `draw`, lets go at `shot`, has the next arrow on the string by `back` */
export function loose(o: { dur: number; draw: number; shot: number; back: number; far?: number; aim: Partial<Part>; after: Partial<Part>; upper?: boolean }): ClipDef {
  const far = o.far ?? 0.67, A: Part = { ...FULL, ...o.aim }, s = o.shot, reach = Math.min(0.13, (o.back - s) * 0.5);
  return { dur: o.dur, upper: o.upper ?? true, keys: [
    { t: o.draw * 0.42, ...A, S: [A.S![0] + 2, A.S![1] * 0.7, A.S![2]], R: [-40, 0, 0.4], G: [1, far * 0.42] }, { t: o.draw, ...A, G: [1, far * 0.985] }, { t: s - 0.004, ...A, G: [1, far] },
    { t: s + 0.026, ...A, R: [-100, 10, 0.2], G: [0, far], S: [A.S![0] - 4, A.S![1] - 3, A.S![2]], ...(o.after.P ? {} : { P: [A.P![0], A.P![1] + 0.015, A.P![2] - 0.03] }) }, { t: s + 0.09, ...A, Le: 0.1, N: [-52, 40, -10], L: [7, 0, 0.74], S: [A.S![0] - 1, A.S![1] + 2, A.S![2]], R: [-140, 6, 0.45], ...o.after, G: [0, 0.3] },
    ...over(s + 0.09 + reach * 0.7, o.back - s - 0.09 - reach * 0.7), ...(o.dur - o.back > 0.16 ? [{ t: o.dur - 0.05, L: [4, -25, 0.6], N: [-64, 44, 6], R: [-40, -24, 0.42], Re: 0.35, G: [1, 0.18] } as Key] : [])] };
}

// ---------------------------------------------------------------- the short one: held flat, drawn to the chest, never standing still
const QB: Key = { t: 0, P: [0, -0.13, 0], Pr: [9, -30, 0], S: [14, 2, 0], H: [-6, 0, 0], ...NOCKED, L: [6, -20, 0.54], N: [-80, 30, 4], G: [1, 0.16] };
const QC: Key = { t: 0, P: [0.028, -0.02, 0], Pr: [1, 8, -2.4], S: [3, -6, 3], H: [1, 0, 0], R: [-80, -58, 0.57], B: [-40, -60], Re: 0.05, L: [66, -58, 0.58], N: [-16, 18, 60], Le: 0.08, G: [0, 0.16] };
type Q = { cant: number; y?: number; x?: number; lean?: number; dip?: number };
const quick = ({ cant, y = -4, x = 4, lean = 0, dip = 0 }: Q): ClipDef => {
  const A: Part = { P: [lean * 0.004, -0.15 - dip, 0.02], Pr: [9, -14, lean * 0.3], S: [13, -20, lean], H: [-4, 2, -lean * 0.6], L: [x, y, 0.7], N: [-86, cant, 0], Le: 0.12, R: [-96, -6, 0.36], B: [-110, 30], Re: 0.75 };
  return { dur: 0.36, upper: true, keys: [{ t: 0.035, ...A, R: [-60, -8, 0.4], G: [1, 0.26] }, { t: 0.076, ...A, G: [1, 0.44] }, { t: 0.096, ...A, G: [1, 0.46] }, { t: 0.118, ...A, P: [lean * 0.004, -0.14 - dip, -0.01], S: [10, -22, lean], R: [-62, -8, 0.24], G: [0, 0.46] }, { t: 0.15, ...A, L: [x + 3, y - 3, 0.67], N: [-78, cant - 14, -8], R: [-90, 0, 0.42], G: [0, 0.2] }, { t: 0.2, S: [13, -10, lean * 0.4], L: [x + 1, y - 7, 0.62], N: [-84, cant, 0], R: [-48, -12, 0.42], G: [0.9, 0.165] }, { t: 0.31, P: [0, -0.13, 0], L: [6, -18, 0.56], N: [-81, 30, 3], G: [1, 0.16] }] };
};
const flat: Part = { P: [0, -0.24, 0.03], Pr: [14, -14, 0], S: [18, -18, 0], H: [-12, 2, 0], L: [4, -10, 0.7], N: [-90, 3, 0], Le: 0.3, R: [-100, -20, 0.36], B: [-110, 10], Re: 0.6 };
const kick: Part = { P: [0, -0.14, -0.08], Pr: [2, -18, 0], S: [2, -22, 2], H: [-2, 2, 0], L: [8, 4, 0.66], N: [-84, 20, -6], R: [-70, -4, 0.26], Re: 0.8, G: [0, 0.48] };
export const HUNTBOW: Style = {
  hold: bowHold(HUNT), left: 'bow', glow: [0.2, 0.56], base: QB, stance: { L: [0.17, 0.26, 12], R: [-0.19, -0.2, -50] },
  run: { t: 0, P: [0, -0.09, 0.05], Pr: [15, -8, 0], S: [15, 0, 0], H: [-14, 0, 0], R: [-84, -34, 0.5], B: [-60, 10], Re: 0.28, L: [34, -28, 0.52], N: [-70, 24, 20], Le: 0.25, G: [0, 0.16] },
  calm: { base: QC, run: { t: 0, P: [0, -0.05, 0.02], Pr: [9, 0, 0], S: [9, 0, 0], H: [-4, 0, 0], R: [-82, -48, 0.54], B: [-70, -20], Re: 0.15, L: [76, -48, 0.56], N: [-14, 12, 60], Le: 0.14, G: [0, 0.16] }, stance: { L: [0.16, 0.12, 18], R: [-0.14, -0.05, -26] } },
  clips: {
    hunt1: quick({ cant: 34 }), hunt2: quick({ cant: 14, y: -9, lean: -5, dip: 0.04 }), hunt3: quick({ cant: 56, y: 1, x: 2, lean: 3 }), hunt4: quick({ cant: 24, y: -6, x: 6, lean: 7, dip: 0.02 }),
    // three at once, flat, and a new handful
    hunt5: { dur: 0.64, upper: true, keys: [{ t: 0.05, ...flat, R: [-60, -16, 0.4], G: [1, 0.22] }, { t: 0.13, ...flat, G: [1, 0.47] }, { t: 0.166, ...flat, G: [1, 0.48] }, { t: 0.194, ...kick }, { t: 0.25, ...kick, R: [-118, 10, 0.46], G: [0, 0.2], N: [-70, 12, -14] }, ...over(0.33, 0.21, { S: [10, -14, 2], L: [10, -12, 0.6], N: [-78, 26, 0] })] },
    // the rules hold time at 0.22 while the hand fills up
    sheaf: { dur: 0.7, upper: true, keys: [{ t: 0.07, ...flat, R: [-70, -10, 0.42], Re: 0.6, G: [0.6, 0.2] }, { t: 0.18, ...flat, P: [0, -0.32, 0.03], Pr: [18, -14, 0], S: [20, -20, 0], G: [1, 0.44] }, { t: 0.22, ...flat, P: [0, -0.34, 0.04], Pr: [19, -14, 0], S: [21, -20, 0], L: [4, -8, 0.71], G: [1, 0.48] }, { t: 0.243, ...flat, P: [0, -0.33, 0.05], Pr: [18, -14, 0], S: [19, -20, 0], L: [4, -7, 0.71], G: [1, 0.48] }, { t: 0.272, ...kick, P: [0, -0.08, -0.1], S: [-4, -24, 3] }, { t: 0.36, ...kick, R: [-118, 10, 0.46], P: [0, -0.1, -0.08], N: [-66, 14, -16], G: [0, 0.2] }, ...over(0.42, 0.2, { S: [10, -12, 2], L: [10, -12, 0.6], N: [-78, 26, 0] })] },
  },
};

// ---------------------------------------------------------------- javelins: one over the shoulder, the others in the left hand
const JB: Key = { t: 0, P: [0, -0.09, 0], Pr: [5, -44, 0], S: [6, -6, 0], H: [2, 2, 0], R: [-122, 12, 0.46], B: [4, 10], Re: 0.5, L: [34, -28, 0.56], N: [16, -16, 0], Le: 0.15, G: [0, 0] };
const JC: Key = { t: 0, P: [0.028, -0.014, 0], Pr: [-1, 8, -2.2], S: [1, -8, 3], H: [1, 0, 0], R: [-60, -30, 0.46], B: [-60, 84], Re: 0.05, L: [66, -61, 0.58], N: [12, -34, 0], Le: 0.06, G: [0, 0] };
/** the arm is empty: it goes for the next one in the left hand and brings it up */
export const fetch = (t: number, d: number, p: Part = {}): Key[] => [{ t, S: [14, 10, -2], H: [6, 4, 0], ...p, R: [26, -28, 0.46], B: [18, -14], Re: 0.2, L: [32, -26, 0.5], N: [16, -16, 0], Le: 0.2 }, { t: t + d * 0.45, S: [8, -4, 0], R: [-52, -6, 0.42], B: [10, 24], Re: 0.45, L: [34, -26, 0.55], N: [16, -18, 0] }, { t: t + d, ...rest0(JB) }];
function rest0(k: Key): Part { const { t: _t, ...r } = k; void _t; return r; }
/** wind up, whip, let go. All of the body behind it */
const cocked: Part = { P: [-0.02, -0.12, -0.12], Pr: [-6, -64, 5], S: [-12, -24, 9], H: [4, 4, -5], R: [-154, 18, 0.62], B: [3, 14], Re: 0.5, L: [4, 6, 0.72], N: [6, 8, 0], Le: 0.1 };
const whip: Part = { P: [0.02, -0.15, 0.1], Pr: [6, -20, 2], S: [0, -4, 4], H: [2, 2, 0], R: [-96, 38, 0.56], B: [1, 8], Re: 1, L: [44, -16, 0.6], N: [30, -6, 0] };
const gone: Part = { P: [0.03, -0.18, 0.2], Pr: [15, 6, 0], S: [18, 14, -5], H: [-8, -2, 0], R: [-12, 22, 0.72], B: [0, -4], Re: 0.4, L: [78, -28, 0.5], N: [70, -10, 0], Le: 0.3 };
const spent: Part = { P: [0.04, -0.22, 0.21], Pr: [18, 24, -3], S: [27, 24, -8], H: [-12, -14, 0], R: [34, -44, 0.58], B: [30, -50], Re: 0.1, L: [92, -30, 0.5], N: [96, -10, 0] };
export const JAVELINS: Style = {
  hold: { edge: E, tip: 0.68, butt: 0.62, shield: false, edge2: [0.573, -0.819, 0] }, left: 'darts', glow: [0.3, 0.68], base: JB, stance: { L: [0.15, 0.27, 8], R: [-0.18, -0.24, -58] },
  run: { t: 0, P: [0, -0.06, 0.04], Pr: [12, -14, 0], S: [10, -4, 0], H: [-6, 0, 0], R: [-108, 6, 0.48], B: [-4, 16], Re: 0.45, L: [58, -40, 0.56], N: [10, -12, 0], Le: 0.2, G: [0, 0] },
  calm: { base: JC, run: { t: 0, P: [0, -0.04, 0.01], Pr: [7, 0, 0], S: [6, 0, 0], H: [-1, 0, 0], R: [-82, -52, 0.55], B: [-12, 6], Re: 0.1, L: [74, -52, 0.55], N: [10, 4, 0], Le: 0.1, G: [0, 0] }, stance: { L: [0.13, 0.1, 16], R: [-0.13, -0.05, -24] } },
  clips: {
    jav1: { dur: 0.72, steps: [[0.05, 0.17, 'L', 0.17, 0.6, 4, 0.08], [0.26, 0.42, 'R', -0.18, 0, -44, 0.05]], keys: [{ t: 0.09, ...cocked }, { t: 0.165, ...whip }, { t: 0.2, ...gone }, { t: 0.232, R: [12, -8, 0.7], B: [12, -32] }, { t: 0.3, ...spent }, ...fetch(0.42, 0.26)] },
    // the other foot goes first and the arm comes round from the side
    jav2: { dur: 0.72, steps: [[0.01, 0.09, 'R', -0.1, 0.34, -40, 0.07], [0.09, 0.18, 'L', 0.2, 0.58, 10, 0.08], [0.28, 0.44, 'R', -0.2, -0.06, -48, 0.04]], keys: [{ t: 0.09, ...cocked, P: [-0.04, -0.17, -0.06], Pr: [0, -72, -4], S: [0, -30, -8], H: [2, 6, 6], R: [-150, -10, 0.68], B: [6, 6], L: [8, 0, 0.7] }, { t: 0.165, ...whip, P: [0, -0.2, 0.1], S: [10, -8, -8], R: [-84, 2, 0.68], B: [-4, 6], Re: 0.6 }, { t: 0.2, ...gone, P: [0.03, -0.23, 0.2], S: [18, 12, -6], R: [-16, 4, 0.74], B: [-2, 0] }, { t: 0.232, R: [18, -8, 0.7], B: [26, -14] }, { t: 0.3, ...spent, R: [58, -26, 0.54], B: [70, -20], S: [22, 32, -6] }, ...fetch(0.42, 0.26)] },
    // a run-up of one stride, both feet off the ground, everything into the last one
    jav3: { dur: 1.0, air: [0.12, 0.315], feet: [{ t: 0.12, L: [0.12, 0.24, 0.03, 30], R: [-0.14, -0.2, 0.03, 60] }, { t: 0.21, L: [0.12, 0.5, 0.46, -10], R: [-0.14, -0.36, 0.34, 80] }, { t: 0.315, L: [0.17, 0.6, 0, 0], R: [-0.18, -0.42, 0.02, 55] }], steps: [[0.44, 0.6, 'R', -0.19, -0.04, -44, 0.07]], keys: [
      { t: 0.11, P: [0, -0.24, 0.02], Pr: [12, -46, 0], S: [12, -14, 0], H: [-4, 2, 0], R: [-140, -10, 0.58], B: [6, 6], Re: 0.4, L: [20, -16, 0.6], N: [14, 0, 0] }, { t: 0.22, P: [0, 0.26, 0], Pr: [-14, -62, 6], S: [-24, -20, 10], H: [14, 2, -6], R: [-156, 34, 0.66], B: [2, 24], Re: 0.7, L: [4, 20, 0.74], N: [6, 26, 0], Le: 0.2 }, { t: 0.3, ...whip, P: [0.01, 0.02, 0.1], S: [-6, -6, 6], R: [-110, 60, 0.6], B: [0, 4] },
      { t: 0.34, ...gone, P: [0.03, -0.24, 0.24], Pr: [22, 8, 0], S: [28, 14, -5], R: [-8, 12, 0.76], B: [0, -14] }, { t: 0.375, R: [14, -24, 0.7], B: [14, -46] }, { t: 0.45, ...spent, P: [0.04, -0.32, 0.25], Pr: [24, 26, -3], S: [36, 24, -8], R: [36, -56, 0.6], B: [34, -64] }, { t: 0.55, ...spent, P: [0.03, -0.26, 0.2], R: [38, -50, 0.56], B: [40, -50] }, ...fetch(0.66, 0.29)] },
    // the rules hold time at 0.26, bent back like a branch
    hurl: { dur: 0.94, steps: [[0.03, 0.16, 'R', -0.2, -0.42, -66, 0.05], [0.27, 0.36, 'L', 0.18, 0.7, 2, 0.12], [0.4, 0.52, 'R', -0.12, 0.44, -20, 0.14], [0.64, 0.8, 'L', 0.16, 0.34, 8, 0.05]], keys: [
      { t: 0.16, ...cocked, P: [-0.03, -0.18, -0.16], S: [-14, -26, 10], R: [-156, 8, 0.66], B: [2, 16] }, { t: 0.26, ...cocked, P: [-0.04, -0.23, -0.2], Pr: [-9, -70, 7], S: [-18, -28, 12], R: [-158, 2, 0.7], B: [2, 20], L: [2, 14, 0.76], N: [4, 18, 0] }, { t: 0.325, ...whip, P: [0.01, -0.14, 0.08], R: [-104, 44, 0.6], B: [0, 10] }, { t: 0.36, ...gone, P: [0.03, -0.2, 0.26], Pr: [20, 10, 0], S: [24, 16, -5], R: [-10, 18, 0.77], B: [0, -4] }, { t: 0.395, R: [14, -14, 0.72], B: [14, -36] }, { t: 0.5, ...spent, P: [0.02, -0.2, 0.26], Pr: [24, 34, -4], S: [32, 30, -9], R: [48, -46, 0.58], B: [48, -50] }, ...fetch(0.64, 0.25)] },
  },
};

// ---------------------------------------------------------------- the same abilities with other things in the hands
/** throws a javelin (or the whole bundle) so that it leaves at `shot`, `up` degrees above the ground */
export function darts(o: { cock: number; shot: number; up: number; low: number; next: number; dur: number; hop?: number }): Key[] {
  const u = o.up, h = (k: Part, y: number): Part => ({ ...k, P: [k.P![0], k.P![1] - o.low * y, k.P![2]] }), s = u * 0.3, land: Key[] = o.hop ? [{ t: o.hop, ...spent, P: [0.02, -0.28, 0], Pr: [14, -20, 0], S: [20, 6, 0], R: [20, -40, 0.54], B: [20, -40] }] : [];
  return [{ t: o.cock, ...h(cocked, 1), S: [cocked.S![0] - s, -26, 10], H: [4 - s * 1.4, 4, -5], B: [3, 14 + u], L: [4, 6 + u * 0.8, 0.72], N: [6, 8 + u, 0] }, { t: o.shot - 0.034, ...h(whip, 0.6), S: [-s, -4, 4], R: [-96, 42, 0.58], B: [1, 8 + u] }, { t: o.shot, ...h(gone, 0.4), S: [18 - s * 1.2, 14, -5], H: [-6 - s, 0, 0], R: [-12, 22 + u * 0.7, 0.74], B: [0, u] }, { t: o.shot + 0.034, R: [10, u * 0.5 - 6, 0.7], B: [10, u - 34] }, ...land, ...(o.hop ? [] : [{ t: o.shot + 0.11, ...h(spent, 0.4), S: [24 - s, 24, -8] as [number, number, number] }]), ...fetch(o.next, Math.min(0.24, o.dur - o.next - 0.03))];
}
/** the crossbow's string is drawn by the left hand */
export const cranked = (t: number): Key[] => [{ t, P: [0, -0.1, 0], Pr: [6, -34, 0], S: [10, 6, 0], H: [6, 2, 0], R: [-30, -20, 0.44], B: [8, 4], Re: 0.25, G: [0.3, 0.26], L: [4, -12, 0.46], N: [40, 0, 0], Le: 0.2 }, { t: t + 0.09, G: [0, 0.26], L: [-12, -26, 0.3], N: [40, 0, 0], S: [8, -4, 0], R: [-28, -26, 0.48], B: [10, 0] }];
/** one small crossbow in each hand, both doing the same */
export const bothHands = (k: Key[]): Key[] => k.map((q) => ({ ...q, ...(q.R ? { L: [-q.R[0], q.R[1], q.R[2]] as [number, number, number] } : {}), ...(q.B ? { N: [-q.B[0], q.B[1], 0] as [number, number, number] } : {}), ...(q.Re !== undefined ? { Le: q.Re } : {}) }));
