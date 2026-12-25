/** What only Hob and Maud do with their bodies. Everything else they borrow from the weapon they carry. Times belong to MATE_MOVES in content/mates.ts */
import type { Calm, MoveSet } from '../../anim/actor';
import type { ClipDef, FootKey, Key } from '../../anim/clip';
import type { MateId } from '../mates';
import type { Left } from './style';
import { both, rest } from './tools';

type Clips = Record<string, ClipDef>;
type Pose = Omit<Key, 't'>;
const at = (t: number, k: Pose, more: Pose = {}): Key => ({ ...k, ...more, t });
/** the resting pose, reached from above: a weapon that came down over the head goes on turning the same way */
const over = (b: Key): Pose => ({ ...rest(b), ...(b.B ? { B: [b.B[0] - 180, 180 - b.B[1]] as [number, number] } : {}), ...(b.N ? { N: [b.N[0] + 180, 180 - b.N[1], b.N[2]] as [number, number, number] } : {}) });

// ------------------------------------------------------------------ on the ground
/** hips this far down = sitting on the grass with the knees up */
const SAT = -0.865;
/** the legs have had enough: two short steps that lead nowhere, and down on the behind */
const DROP: ClipDef['steps'] = [[0.05, 0.19, 'L', 0.17, 0.46, 12, 0.06], [0.2, 0.37, 'R', -0.21, 0.42, -18, 0.07]];
/** a minute of sitting there, one breath after the other */
export function downed(who: MateId, left: Left): ClipDef {
  const shaft = left === 'shaft', hob = who === 'hob', arm: Pose = shaft ? { R: [-72, -62, 0.54], B: [-14, 2], Re: 0.1, G: [0, -0.2] } : { R: [-78, -66, 0.56], B: [-30, 0], Re: 0.1 }, L: Pose = left === 'shield' ? { L: [34, 2, 0.5], N: [58, 34, 0], Le: 0.3 } : left === 'bow' ? { L: [84, -52, 0.52], N: [14, 6, 60], Le: 0.12 } : hob ? (left === 'blade' ? { L: [30, -34, 0.46], N: [70, -30, 0], Le: 0.3 } : { L: [22, -36, 0.5], N: [60, -10, 0], Le: 0.25 }) : { L: [2, -36, 0.3], N: [40, -20, 0], Le: 0.12 };
  const sat: Pose = { P: [0.02, SAT, -0.16], Pr: hob ? [-16, 4, 0] : [-12, 12, -4], S: hob ? [34, -4, 0] : [30, -10, 8], H: hob ? [16, 0, 0] : [18, 6, 10], ...arm, ...L }, keys: Key[] = [
    at(0.1, { P: [0, -0.16, -0.08], Pr: [-4, 14, 6], S: [22, 10, 9], H: [24, -8, 8], R: [-70, -30, 0.5], B: [-40, 0], Re: 0.2, L: [40, -10, 0.46], N: [70, 20, 0], Le: 0.4, ...(shaft ? { G: [0, -0.2] as [number, number] } : {}) }),
    at(0.3, { P: [-0.02, -0.36, -0.12], Pr: [2, 6, 0], S: [30, 4, 6], H: [26, 0, 0], R: [-60, -56, 0.52], B: [-30, -10], ...(left === 'shield' || left === 'bow' ? L : { L: [30, -44, 0.5] as [number, number, number] }) }), at(0.54, sat, { P: [0.02, SAT - 0.02, -0.16], S: [46, -4, 0], H: [28, 0, 0] })], n = hob ? 3.4 : 3.8;
  // Hob rubs the knee and looks whether anybody is coming. Maud holds her side and swears at the grass
  for (let t = 0.95; t < 59; t += n) keys.push(at(t, sat), ...(hob
    ? [at(t + n * 0.24, sat, { S: [40, -6, 2], H: [22, 4, 0], ...(left === 'blade' || left === 'shield' || left === 'bow' ? {} : { L: [18, -40, 0.54] as [number, number, number] }) }), at(t + n * 0.5, sat, { S: [30, 0, -2], H: [-6, -26, 0] }), at(t + n * 0.74, sat, { S: [31, -2, -2], H: [-4, 22, 0] })]
    : [at(t + n * 0.28, sat, { S: [26, -8, 6], H: [2, 4, 4], P: [0.02, SAT + 0.012, -0.16] }), at(t + n * 0.52, sat, { S: [34, -12, 9], H: [24, 2, 12] }), at(t + n * 0.64, sat, { S: [33, -12, 9], H: [17, -10, 6] }), at(t + n * 0.76, sat, { S: [33, -12, 9], H: [18, 10, 8] })]));
  return { dur: 60, own: [0, 60], steps: DROP, keys: [...keys, at(60, sat)] };
}
/** one hand on the ground, one on the knee, and a noise */
export const getup = (who: MateId, left: Left): ClipDef => { const shaft = left === 'shaft', G: Pose = shaft ? { G: [0, -0.2] } : {}; return { dur: 0.8, own: [0, 0.62], steps: [[0.08, 0.25, 'R', -0.2, -0.16, -36, 0.05], [0.4, 0.58, 'L', 0.18, 0.22, 14, 0.05]], keys: [
  { t: 0, P: [0.02, SAT, -0.16], Pr: [-14, 6, 0], S: [32, -4, 0], H: [10, 0, 0], R: [-76, -64, 0.55], B: [-24, 0], Re: 0.1, ...(left === 'shield' ? { L: [34, 2, 0.5], N: [58, 34, 0] } : left === 'bow' ? { L: [84, -52, 0.52], N: [14, 6, 60] } : { L: [24, -36, 0.46], N: [60, -20, 0] }), Le: 0.2, ...G }, { t: 0.2, P: [-0.03, -0.62, 0.06], Pr: [20, 6, 0], S: [46, -6, 4], H: [-6, 0, 0], R: [-62, -70, 0.56], B: [-24, 4], L: left === 'shield' ? [30, -14, 0.5] : left === 'bow' ? [60, -30, 0.5] : [20, -44, 0.5] }, { t: 0.44, P: [0.03, -0.32, 0.1], Pr: [22, -4, -3], S: [36, 4, -4], H: [-10, 0, 0], R: [-58, -60, 0.54], B: [-20, 20], L: left === 'shield' || left === 'bow' ? [34, -26, 0.5] : [22, -52, 0.52] }, { t: 0.62, P: [0, who === 'hob' ? -0.02 : 0, 0], Pr: [-2, -4, 0], S: [-8, 0, 0], H: [-6, 0, 0], R: [-60, -44, 0.5], B: [-18, 34], ...G }] }; };

// ------------------------------------------------------------------ a hand for somebody
/** crouch, take them under the arm, pull. up = the moment they are on their feet, by = which hand has time for it */
function lift(dur: number, up: number, left: Left, gd = -0.2): ClipDef {
  const other = left === 'bow', N = (n: [number, number, number]): Pose => (left === 'blade' ? { N: [n[0] + 40, 40, 0] } : left === 'shield' ? { N: [96, 6, 0] } : { N: n }), free = (l: [number, number, number], n: [number, number, number], e: number): Pose => (other ? { R: [-l[0], l[1], l[2]], B: [-40, 20], Re: e, L: [58, -34, 0.5], N: [40, 40, 20], Le: 0.1 } : { L: l, ...N(n), Le: e, R: [-74, -36, 0.5], B: [-60, 24], Re: 0.15 }), G: Pose = left === 'shaft' ? { G: [0, gd] } : {};
  const deep: Pose = { P: [0, -0.4, 0.14], Pr: [26, other ? 14 : -14, 0], S: [38, other ? 10 : -10, 0], H: [-6, 0, 0], ...free([12, -40, 0.7], [70, -30, 0], 0.15), ...G };
  return { dur, own: [0.02, up + 0.14], steps: [[0.06, 0.2, 'L', 0.2, 0.42, 14, 0.06], [0.14, 0.3, 'R', -0.22, -0.2, -40, 0.04], [up - 0.2, up - 0.06, 'L', 0.18, 0.16, 14, 0.04]], keys: [
    at(0.3, deep), at(up - 0.34, deep, { P: [0, -0.43, 0.15], S: [41, other ? 12 : -12, 0], ...free([10, -43, 0.72], [70, -34, 0], 0.15) }), at(up - 0.2, deep, { P: [0, -0.38, 0.06], Pr: [14, 0, 0], S: [26, 0, 0], H: [-8, 0, 0], ...free([9, -32, 0.66], [70, -20, 0], 0.15) }), at(up, { P: [0, -0.05, -0.08], Pr: [-6, other ? -8 : 8, 0], S: [-10, other ? -8 : 8, 0], H: [2, 0, 0], ...free([12, -10, 0.52], [70, 0, 0], 0.3), ...G }),
    // and one on the shoulder, so they know it's done
    ...(dur - up > 0.2 ? [at(up + 0.09, { P: [0, -0.05, -0.02], S: [0, 0, 0], H: [4, 0, 0], ...free([10, 4, 0.64], [60, -30, 0], 0.4), ...G })] : [])] };
}
/** the hero does it too, with whatever they are carrying */
export const help = (left: Left, gd?: number): ClipDef => lift(1.35, 1.05, left, gd);

// ------------------------------------------------------------------ Hob
const leap: { t: number; L: FootKey; R: FootKey }[] = [{ t: 0.1, L: [0.18, 0.3, 0.02, 40], R: [-0.2, -0.3, 0.02, 65] }, { t: 0.2, L: [0.18, 0.02, 0.5, 60], R: [-0.2, -0.28, 0.44, 80] }, { t: 0.27, L: [0.19, 0.14, 0.42, 30], R: [-0.21, -0.36, 0.4, 75] }, { t: 0.33, L: [0.21, 0.5, 0, 0], R: [-0.24, -0.34, 0, 42] }];
function hob(left: Left, base: Key): Clips {
  const two = left === 'blade', B = (t: number, k: Pose): Key => (two ? both({ ...k, t }) : { ...k, t }), G = (g: number): Pose => (two ? {} : { G: [1, g] });
  return {
    // up off both feet and down on somebody's hat. Then the knee has its say
    chop: { dur: 0.92, air: [0.1, 0.33], feet: leap, steps: [[0.5, 0.66, 'R', -0.22, -0.1, -44, 0.05]], keys: [
      B(0.095, { P: [0, -0.32, -0.03], Pr: [22, 0, 0], S: [28, 0, 0], H: [-18, 0, 0], ...(two ? { R: [-98, -30, 0.55], B: [-160, 0], Re: 0.3 } : { R: [-84, 2, 0.48], B: [-172, 30], Re: 0.5 }), ...G(-0.3) }), B(0.205, { P: [0, 0.34, 0.05], Pr: [-14, 0, 0], S: [-30, 0, 0], H: [16, 0, 0], ...(two ? { R: [-27, 74, 0.6], B: [-180, -4], Re: 0.85 } : { R: [-22, 76, 0.54], B: [-181, -22], Re: 0.95, Le: 0.85 }), ...G(-0.27) }),
      B(0.265, { P: [0, 0.3, 0.12], Pr: [-6, 0, 0], S: [-20, 0, 0], ...(two ? { R: [-21, 66, 0.65], B: [-180, 44] } : { R: [-18, 62, 0.62], B: [-180, 40] }), ...G(-0.33) }), B(0.3, two ? { R: [-16, 34, 0.7], B: [-180, 112] } : { R: [-13, 28, 0.68], B: [-180, 112] }), B(0.33, { P: [0, -0.3, 0.31], Pr: [30, 0, 0], S: [38, 0, 0], H: [-10, 0, 0], ...(two ? { R: [-10, -14, 0.7], B: [-180, 178] } : { R: [-8, -14, 0.68], B: [-180, 174], Le: 0.2 }), Re: 0.2, ...G(-0.42) }),
      B(0.37, { P: [0, -0.45, 0.31], Pr: [34, 0, 0], S: [47, 0, 0], ...(two ? { R: [-10, -48, 0.62], B: [-180, 209] } : { R: [-2, -47, 0.6], B: [-180, 206] }) }), B(0.5, { P: [0.01, -0.43, 0.29], Pr: [32, 0, 0], S: [44, 0, 0], H: [-16, 0, 0], ...(two ? { R: [-10, -47, 0.62], B: [-180, 208] } : { R: [0, -50, 0.58], B: [-180, 206] }) }),
      at(0.68, { P: [0.06, -0.3, 0.12], Pr: [22, 6, -5], S: [32, 6, -7], H: [6, -6, 6] }), at(0.92, over(base))] },
    // everything he has got, from the soles up
    holler: { dur: 1.0, own: [0.1, 0.8], steps: [[0.14, 0.29, 'L', 0.24, 0.34, 20, 0.07], [0.22, 0.34, 'R', -0.26, -0.16, -48, 0.05]], keys: [
      { t: 0.2, P: [0, 0.01, -0.07], Pr: [-8, 0, 0], S: [-24, 0, 0], H: [-16, 0, 0], ...(two ? { R: [-50, -24, 0.46], B: [-10, 70], L: [50, -24, 0.46], N: [10, 70, 0], Le: 0.4 } : { R: [-54, -22, 0.46], B: [-30, 74], L: [52, -10, 0.44], N: [60, 30, 0], Le: 0.4, G: [0, -0.3] }), Re: 0.4 },
      ...[0.32, 0.42, 0.5, 0.58, 0.68].map((t, i): Key => { const s = i % 2 ? 1 : -1; return { t, P: [0, -0.2 + s * 0.012, 0.1], Pr: [14, 0, 0], S: [18 + s * 3, s * 5, 0], H: [-34, -s * 5, 0], R: [-104 - s * 3, -4 + s * 5, 0.72], B: [-120, 40 + s * 8], Re: 0.2, L: [104 + s * 3, -4 - s * 5, 0.72], N: two ? [120, 40 - s * 8, 0] : [100, -30, 0], Le: 0.2, ...(two ? {} : { G: [0, -0.3] as [number, number] }) }; })] },
    // both up in front of his face, and one eye open between them
    crossed: { dur: 0.75, steps: [[0.02, 0.1, 'R', -0.24, -0.3, -50, 0.04]], keys: [0.07, 0.3, 0.55].map((t, i): Key => ({ t, P: [0, -0.24 - (i === 1 ? 0.015 : 0), 0.03], Pr: [12, 0, 0], S: [16, 0, 0], H: [0, 0, 0], ...(two ? { R: [2, 6, 0.44], B: [52, 58], Re: 0.5, L: [-2, 10, 0.4], N: [-52, 58, 0], Le: 0.5 } : { R: [-34, 4, 0.48], B: [80, 26], Re: 0.5, Le: 0.45, G: [1, -0.34] }) })) },
  };
}

// ------------------------------------------------------------------ Maud
function maud(left: Left): Clips {
  const shaft = left === 'shaft', side: Pose = shaft ? { R: [-56, -30, 0.48], B: [-40, 84], Re: 0.08, G: [0, 0.4] } : { R: [-72, -48, 0.52], B: [-40, 10], Re: 0.1 }, UP: [number, number, number] = [10, -70, 80];
  return {
    // four bars of what her mother sang when she gutted fish: a hand on the chest, a breath, and out with it
    tend: { dur: 1.35, own: [0.04, 1.12], steps: [[0.08, 0.24, 'R', -0.15, -0.08, -26, 0.03], [0.5, 0.64, 'L', 0.17, 0.3, 12, 0.04]], keys: [
      { t: 0.2, P: [-0.01, -0.03, -0.02], Pr: [0, 6, 2], S: [4, 6, -2], H: [14, 0, 0], ...side, L: [2, -14, 0.31], N: [30, 10, 0], Le: 0.3 }, { t: 0.46, P: [0, 0.015, -0.03], Pr: [-6, 8, 0], S: [-14, 8, -2], H: [-10, 0, 4], ...side, L: [4, -10, 0.31], N: [30, 10, 0], Le: 0.4 }, { t: 0.64, P: [0.02, -0.05, 0.08], Pr: [4, -8, -2], S: [0, -8, -3], H: [-16, 0, -4], ...side, L: [26, 22, 0.68], N: UP, Le: 0.2 },
      { t: 0.86, P: [0.035, -0.045, 0.08], Pr: [3, -10, -3], S: [-3, -10, -5], H: [-20, 2, 6], ...side, L: [36, 36, 0.7], N: UP }, { t: 1.08, P: [-0.005, -0.04, 0.05], Pr: [2, -4, 2], S: [0, -4, 3], H: [-10, 0, -5], ...side, L: [52, 6, 0.64], N: [40, -50, 40] }] },
    // open hand, whole shoulder, and it goes right through to the next one
    slap: { dur: 0.86, own: [0.02, 0.7], steps: [[0.04, 0.15, 'R', -0.2, 0.06, -20, 0.05], [0.13, 0.26, 'L', 0.2, 0.5, -6, 0.07], [0.44, 0.6, 'R', -0.2, -0.16, -40, 0.04]], keys: [
      { t: 0.15, P: [0.06, -0.12, -0.08], Pr: [2, 44, -5], S: [-2, 34, -9], H: [2, -30, 4], ...side, L: [128, 14, 0.68], N: [196, 10, 0], Le: 0.4 }, { t: 0.245, P: [0.03, -0.14, 0.06], Pr: [6, 24, -2], S: [4, 20, -4], L: [96, 6, 0.74], N: [170, 0, 0] }, { t: 0.3, P: [-0.02, -0.18, 0.18], Pr: [12, -8, 2], S: [14, -10, 3], H: [2, 6, 0], ...side, L: [14, 2, 0.76], N: [96, 0, 0], Le: 0.2 }, { t: 0.345, P: [-0.05, -0.18, 0.19], Pr: [12, -34, 4], S: [16, -32, 7], L: [-56, 0, 0.62], N: [20, 0, 0] }, { t: 0.42, P: [-0.06, -0.17, 0.18], Pr: [10, -42, 5], S: [15, -38, 8], H: [2, 22, 0], L: [-76, 4, 0.54], N: [0, 6, 0], ...side },
      // that hurt her as well
      { t: 0.54, P: [-0.01, -0.1, 0.06], Pr: [6, -24, 0], S: [10, -8, 0], H: [12, 0, 0], L: [30, -24, 0.46], N: [70, 10, 0], ...side }, { t: 0.59, L: [38, -18, 0.46], N: [84, -20, 40] }, { t: 0.64, L: [28, -24, 0.46], N: [66, 10, -30] }, { t: 0.69, L: [38, -20, 0.46], N: [84, -20, 30] }] },
    // feet apart, one arm out: everybody behind me
    apron: { dur: 1.0, own: [0.04, 0.8], steps: [[0.08, 0.2, 'L', 0.27, 0.24, 24, 0.09], [0.2, 0.32, 'R', -0.29, -0.06, -42, 0.1]], keys: [
      { t: 0.17, P: [0.03, -0.03, -0.03], Pr: [-2, 8, -3], S: [-8, 10, -4], H: [-4, 0, 0], L: [18, -8, 0.4], N: [30, 30, 0], Le: 0.5, ...(shaft ? { R: [-40, 0, 0.5], B: [-30, 80], G: [0, 0.4] } : { R: [-60, 10, 0.5], B: [-60, 70] }), Re: 0.5 },
      { t: 0.34, P: [0, -0.24, 0.05], Pr: [12, 0, 0], S: [10, -4, 0], H: [-10, 0, 0], L: [112, -20, 0.72], N: [120, -60, 0], Le: 0.15, ...(shaft ? { R: [-44, -22, 0.6], B: [-20, 88], G: [0, 0.4] } : { R: [-64, -2, 0.66], B: [-20, 34] }), Re: 0.2 }, { t: 0.42, P: [0, -0.27, 0.05], S: [13, -4, 0] }, { t: 0.76, P: [0, -0.25, 0.05], Pr: [12, 0, 0], S: [11, -4, 0], H: [-10, 0, 0], L: [114, -22, 0.71], N: [122, -60, 0], ...(shaft ? { R: [-44, -23, 0.6], B: [-20, 88], G: [0, 0.4] } : { R: [-64, -4, 0.66], B: [-20, 33] }) }] },
  };
}

// ------------------------------------------------------------------ habits
/** what they do when you stop to look at the map. Hob has a knee, Maud has an opinion about the state of her sleeves */
function habits(who: MateId, left: Left, c: Key): NonNullable<Calm['fidgets']> {
  const r = rest(c), R: Pose = { R: c.R, B: c.B, Re: c.Re, ...(c.G ? { G: c.G } : {}) };
  if (who === 'hob') return {
    knee: { dur: 3.4, keys: [{ t: 0.6, P: [0.05, -0.12, -0.05], Pr: [26, -6, -4], S: [34, -8, -4], H: [4, 0, 0], ...(left === 'blade' ? {} : { L: [6, -66, 0.6], N: [40, -40, 0], Le: 0.1 }) }, { t: 1.0, P: [0.05, -0.14, -0.05], S: [37, -6, -4], H: [8, 2, 0] }, { t: 1.4, P: [0.05, -0.12, -0.05], S: [34, -9, -4], H: [4, -2, 0] }, { t: 1.8, P: [0.05, -0.14, -0.05], Pr: [26, -6, -4], S: [37, -6, -4], H: [8, 0, 0], ...(left === 'blade' ? {} : { L: [6, -66, 0.6], N: [40, -40, 0] }) }, { t: 2.5, P: [0, 0, 0], Pr: [-5, 0, 0], S: [-12, 0, 0], H: [-10, 0, 0] }, { t: 3.4, ...r }] },
    // is that somebody he owes money to?
    owe: { dur: 3.6, keys: [{ t: 0.35, S: [6, 24, 0], H: [2, 44, 0], P: [0, -0.04, 0] }, { t: 1.0, S: [6, 26, 0], H: [4, 48, 0] }, { t: 1.35, P: [0, -0.07, 0], S: [14, -16, 0], H: [6, -40, 0] }, { t: 2.2, P: [0, -0.07, 0], S: [15, -18, 0], H: [6, -46, 0] }, { t: 2.8, P: [0, 0, 0], S: [-2, 0, 0], H: [-4, 0, 0] }, { t: 3.6, ...r }] } };
  return {
    // wipes her hand on her apron, both sides
    wipe: { dur: 2.6, keys: [{ t: 0.5, S: [10, -4, 0], H: [24, 6, 0], L: [14, -58, 0.5], N: [20, -30, 0], Le: 0.12, ...R }, { t: 0.72, L: [12, -70, 0.56] }, { t: 0.94, L: [14, -58, 0.5], N: [20, -30, 0] }, { t: 1.2, L: [12, -70, 0.56], N: [20, -30, 160], S: [11, -4, 0], H: [26, 6, 0] }, { t: 1.44, L: [14, -58, 0.5], N: [20, -30, 160] }, { t: 1.9, L: [30, -20, 0.44], N: [10, 10, 80], S: [4, 0, 0], H: [22, 4, 0] }, { t: 2.6, ...r }] },
    // counts you all, to be sure
    count: { dur: 3, keys: [{ t: 0.5, S: [2, 14, 0], H: [0, 18, 0], L: [40, -6, 0.52], N: [80, 20, 0], Le: 0.2, ...R }, { t: 0.75, L: [30, -10, 0.58], H: [6, 14, 0] }, { t: 1.05, L: [18, -4, 0.52], H: [0, 0, 0], S: [2, 4, 0] }, { t: 1.3, L: [8, -10, 0.58], H: [6, -4, 0] }, { t: 1.6, L: [-4, -4, 0.5], H: [0, -18, 0], S: [2, -8, 0] }, { t: 1.85, L: [-12, -10, 0.56], H: [6, -20, 0] }, { t: 2.3, H: [10, 0, 0], S: [2, 0, 0], L: [40, -40, 0.5], N: [84, -20, 0] }, { t: 3, ...r }] } };
}

/** somebody's whole set: the weapon's moves, their own on top, and what they do with nothing to do */
export function mateSet(who: MateId, set: MoveSet, left: Left, gd?: number): MoveSet {
  const own: Clips = { ...(who === 'hob' ? hob(left, set.base) : maud(left)), lift: lift(1.1, 0.86, left, gd), downed: downed(who, left), getup: getup(who, left) }, c = set.calm!;
  return { ...set, clips: { ...set.clips, ...own }, calm: { ...c, fidgets: habits(who, left, c.base) }, gait: who === 'hob' ? { ...set.gait, limp: 1 } : set.gait };
}
