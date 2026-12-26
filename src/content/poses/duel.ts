/** What everybody on your side can do in a duel, whatever they carry: stand behind their weapon, fight a rope, sit down when it is over and get up again. The first three last as long as they have to, so each is a minute of the same few seconds */
import type { ClipDef, Key } from '../../anim/clip';
import type { MoveSet } from '../../anim/actor';
import { downed, getup } from './mates';
import type { MateId } from '../mates';
import type { Left } from './style';
import { both } from './tools';

type Pose = Omit<Key, 't'>; type V3 = [number, number, number];
const LONG = 60;
/** the same few poses over and over, `per` seconds each time */
const again = (from: number, per: number, L: [number, Pose][]): Key[] => { const out: Key[] = []; for (let t = from; t < LONG - per; t += per) for (const [u, k] of L) out.push({ ...k, t: t + u * per }); return out; };

/** knees bent, whatever is hard goes in front */
const FRONT: Record<Left, Pose> = {
  shield: { P: [0, -0.2, -0.03], Pr: [6, -30, 0], S: [16, 6, 0], H: [6, 6, 0], R: [-74, -30, 0.5], B: [-24, 34], Re: 0.35, L: [10, 0, 0.44], N: [6, 8, 0], Le: 0.4 },
  free: { P: [0, -0.18, -0.04], Pr: [6, -22, 0], S: [15, 6, 0], H: [6, 6, 0], R: [-18, 4, 0.46], B: [66, 40], Re: 0.5, L: [30, -8, 0.4], N: [70, 30, 0], Le: 0.35 },
  blade: both({ t: 0, P: [0, -0.2, -0.02], Pr: [8, 0, 0], S: [16, 0, 0], H: [2, 0, 0], R: [-4, 2, 0.44], B: [48, 60], Re: 0.5 }),
  shaft: { P: [0, -0.18, -0.04], Pr: [6, -18, 0], S: [14, 4, 0], H: [5, 6, 0], R: [-36, -8, 0.46], B: [78, 24], Re: 0.45, Le: 0.4, G: [1, 0.34] },
  bow: { P: [0, -0.26, -0.04], Pr: [12, -34, 0], S: [20, 4, 0], H: [-6, 10, 0], R: [-46, -34, 0.44], B: [-30, 20], Re: 0.3, L: [10, -4, 0.54], N: [-70, 60, 8], Le: 0.3 },
  darts: { P: [0, -0.24, -0.04], Pr: [10, -30, 0], S: [18, 4, 0], H: [-4, 8, 0], R: [-26, 2, 0.46], B: [70, 30], Re: 0.5, L: [32, -18, 0.46], N: [40, 40, 0], Le: 0.35 },
};
const plus = (k: Pose, dy: number, s: number): Pose => ({ ...k, P: [k.P![0], k.P![1] + dy, k.P![2]], S: [k.S![0] + s, k.S![1], k.S![2]], R: [k.R![0], k.R![1] + s * 0.7, k.R![2]] });
function guard(left: Left, gd: number): ClipDef {
  let k = { ...FRONT[left] }; delete (k as Partial<Key>).t; if (left === 'shaft') k = { ...k, G: [1, gd < 0 ? Math.min(-0.24, gd) : gd] };
  return { dur: LONG, steps: [[0.03, 0.14, 'R', -0.23, -0.32, -52, 0.04]], keys: [{ ...plus(k, -0.05, 4), t: 0.13 }, { ...k, t: 0.3 }, ...again(0.5, 2.4, [[0, k], [0.45, plus(k, -0.014, 2)]]), { ...k, t: LONG }] };
}
/** both arms against the body, and every few breaths an attempt */
function tied(left: Left): ClipDef {
  const G: Pose = left === 'shaft' ? { G: [0, -0.2] } : {}, N: Pose = left === 'bow' ? { N: [-20, 20, 0] } : { N: [20, -40, 0] }, k: Pose = { P: [0, -0.1, -0.02], Pr: [4, -6, 0], S: [16, 0, 0], H: [10, 0, 0], R: [-44, -72, 0.5], B: [-10, -30], Re: 0.02, L: [44, -72, 0.5], ...N, Le: 0.02, ...G };
  const pull = (s: number): Pose => ({ ...k, P: [0.05 * s, -0.17, -0.03], Pr: [10, 16 * s, -5 * s], S: [30, 20 * s, -9 * s], H: [16, 14 * s, 8 * s], Re: 0.2, Le: 0.2 });
  return { dur: LONG, own: [0, LONG], keys: [{ ...k, t: 0.06, P: [0, -0.06, -0.12], S: [-8, 8, 6], H: [18, -8, 6] }, { ...k, t: 0.2, P: [0, -0.16, -0.06], S: [26, 0, 0] }, ...again(0.4, 2.6, [[0, k], [0.13, pull(1)], [0.25, pull(-1)], [0.35, pull(0.8)], [0.5, { ...k, S: [22, 0, 0], H: [18, 0, 0] }], [0.75, { ...k, S: [13, 0, 0], H: [-4, 0, 0] }]]), { ...k, t: LONG }] };
}
/** both arms up and down again, twice: over here */
function lookhere(left: Left): ClipDef {
  const own: Pose = left === 'shaft' ? { G: [0, -0.2] } : left === 'bow' ? { G: [0, 0.18] } : {}, N: V3 = left === 'bow' ? [-30, 84, 0] : left === 'shield' ? [40, 30, 0] : [30, 84, 0], up = (e: number, y: number): Pose => ({ P: [0, y, 0.05], Pr: [-5, 0, 0], S: [-12, 0, 0], H: [-6, 0, 0], R: [-52, e, 0.86], B: [-30, 84], Re: 0.5, L: [52, e, 0.86], N, Le: 0.5, ...own });
  return { dur: 0.62, own: [0.02, 0.6], steps: [[0.04, 0.16, 'L', 0.24, 0.2, 14, 0.06]], keys: [{ t: 0.09, P: [0, -0.12, 0], Pr: [8, 0, 0], S: [16, 0, 0], H: [-10, 0, 0], R: [-30, -30, 0.5], B: [-10, 30], L: [30, -30, 0.5], N, ...own }, { ...up(56, 0.04), t: 0.2 }, { ...up(36, -0.02), t: 0.3 }, { ...up(58, 0.05), t: 0.4 }, { ...up(48, 0.02), t: 0.48 }] };
}
/** a horn at the mouth, one long note. Whatever was in the hands is away for as long as it takes, so it looks the same for everybody */
function hornblow(left: Left): ClipDef {
  const own: Pose = left === 'shaft' ? { G: [0, 0.4] } : left === 'bow' ? { G: [0, 0.18] } : {}, hip: Pose = { L: [52, -66, 0.42], N: [10, -60, 0], Le: 0.75 }, hand = (e: number, r: number): Pose => ({ R: [-3, e, r], B: [96, 24], Re: 0.34, ...hip, ...own }), blow = (e: number, s: number, h = -13): Pose => ({ P: [0, 0.02, -0.03], Pr: [-6, 0, 0], S: [s, 0, 0], H: [h, 0, 0], ...hand(e, 0.35) });
  return { dur: 1.5, own: [0.06, 1.4], keys: [{ t: 0.1, S: [4, -10, 0], H: [8, -10, 0], R: [-40, -62, 0.42], B: [30, -40], Re: 0.3, ...hip, ...own }, { t: 0.24, P: [0, -0.04, 0.02], S: [8, -6, 0], H: [2, 0, 0], ...hand(4, 0.46) }, { ...blow(29, -17, -17), t: 0.38 }, { ...blow(31, -7), t: 0.52 }, { ...blow(33, -10), t: 0.8 }, { ...blow(32, -5), t: 1.12 }, { t: 1.26, S: [4, 0, 0], H: [2, 0, 0], ...hand(0, 0.46) }] };
}
/** a weapon set with all of that. how = the way somebody goes down: with a hand on the knee, or on the ribs */
export function duelSet(set: MoveSet, left: Left, gd = 0.34, how: MateId = 'hob'): MoveSet { return { ...set, clips: { downed: downed(how, left), getup: getup(how, left), ...set.clips, guard: guard(left, gd), tied: tied(left), lookhere: lookhere(left), hornblow: hornblow(left) } }; }
