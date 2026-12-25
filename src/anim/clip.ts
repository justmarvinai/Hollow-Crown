/** Key poses with a separate curve for every body part. The small offsets between the curves are what make a move look alive. */
import { CH, NCH, type Pose } from './rig';

export type Key = {
  t: number;                                    // seconds
  P?: [number, number, number]; Pr?: [number, number, number]; S?: [number, number, number]; H?: [number, number, number]; // hips (m), hips / spine / head turns (degrees: forward, left, to the right)
  R?: [number, number, number]; B?: [number, number]; Re?: number;      // right hand (left, up, reach), blade direction (left, up), elbow lift
  L?: [number, number, number]; N?: [number, number, number]; Le?: number; // left hand, shield facing + roll, elbow lift
  G?: [number, number];                         // left hand on the shaft: amount, distance along it
};
/** a foot in the air: x, z, height, heel (degrees), turn (degrees) */
export type FootKey = [number, number, number, number, number?];
/** foot steps: from, to, side, x, z, turn (degrees), lift */
export type Step = [number, number, 'L' | 'R', number, number, number, number?];
export interface ClipDef { dur: number; keys: Key[]; steps?: Step[]; /** feet travel with the body between these times */ air?: [number, number]; feet?: { t: number; L: FootKey; R: FootKey }[]; /** legs keep walking underneath */ upper?: boolean; /** between these moments the left hand has something of its own to do, so it lets go of the shaft */ own?: [number, number]; /** drawn differently for somebody whose left hand is busy in another way */ with?: Partial<Record<'shield' | 'blade' | 'shaft' | 'free' | 'bow' | 'darts', Partial<ClipDef>>> }

const D = Math.PI / 180;
/** groups: first channel, scale per value, how much earlier (-) or later (+) this part moves, seconds */
const G: Record<string, [number, number[], number]> = { P: [CH.px, [1, 1, 1], -0.03], Pr: [CH.pp, [D, D, D], -0.03], S: [CH.sb, [D, D, D], -0.015], H: [CH.hp, [D, D, D], -0.035], R: [CH.ra, [D, D, 1], 0], B: [CH.ba, [D, D], 0.01], Re: [CH.rs, [1], 0], L: [CH.la, [D, D, 1], 0.008], N: [CH.na, [D, D, D], 0.012], Le: [CH.ls, [1], 0], G: [CH.grip, [1, 1], 0] };

type Curve = { ch: number; off: number; t: number[]; y: number[]; m: number[] };
export class Clip {
  private curves: Curve[] = []; readonly dur: number;
  constructor(public def: ClipDef, base: Key, loop = false) {
    this.dur = def.dur; const keys = [...def.keys]; if (!loop) { if (!keys.length || keys[0]!.t > 0) keys.unshift({ ...base, /* a windup this short is simply where the move begins. Going there by way of the resting pose would throw the arms about */ ...(keys[0] && keys[0].t < 0.056 ? keys[0] : {}), t: 0 }); if (keys[keys.length - 1]!.t < def.dur) keys.push({ ...base, t: def.dur }); }
    for (const [g, [ch, sc, off]] of Object.entries(G)) for (let i = 0; i < sc.length; i++) {
      const t: number[] = [], y: number[] = []; for (const k of keys) { const x = (k as any)[g] as number | number[] | undefined; if (x === undefined) continue; t.push(k.t); y.push((Array.isArray(x) ? x[i]! : x) * sc[i]!); }
      if (!t.length) { const x = (base as any)[g]; t.push(0); y.push(((Array.isArray(x) ? x[i] : x) ?? 0) * sc[i]!); } this.curves.push({ ch: ch + i, off, t, y, m: slopes(t, y) });
    }
  }
  sample(t: number, out: Pose) { for (const c of this.curves) out[c.ch] = evalAt(c, t - c.off * Math.min(1, t / 0.05)); }
}
/** slopes that never overshoot: extremes are held, everything between flows */
function slopes(t: number[], y: number[]) {
  const n = t.length, m = new Array<number>(n).fill(0); for (let i = 1; i < n - 1; i++) { const h0 = t[i]! - t[i - 1]!, h1 = t[i + 1]! - t[i]!, d0 = (y[i]! - y[i - 1]!) / h0, d1 = (y[i + 1]! - y[i]!) / h1; if (d0 * d1 > 0) { const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m[i] = (w1 + w2) / (w1 / d0 + w2 / d1); } } return m;
}
function evalAt(c: Curve, t: number) {
  const n = c.t.length; if (t <= c.t[0]!) return c.y[0]!; if (t >= c.t[n - 1]!) return c.y[n - 1]!; let i = 0; while (t > c.t[i + 1]!) i++; const h = c.t[i + 1]! - c.t[i]!, u = (t - c.t[i]!) / h, u2 = u * u, u3 = u2 * u;
  return c.y[i]! * (2 * u3 - 3 * u2 + 1) + c.m[i]! * h * (u3 - 2 * u2 + u) + c.y[i + 1]! * (3 * u2 - 2 * u3) + c.m[i + 1]! * h * (u3 - u2);
}
export const newPose = (): Pose => new Float64Array(NCH);
