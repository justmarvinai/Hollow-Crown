/** Lets the things and animals of a place be heard, each from where it stands. What there is comes from content/noises.ts. */
import type { Sound } from '../audio/audio';
import { CHURCH, NOISES, type Noise } from '../content/noises';
import type { LandId } from '../sim/land';

const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);
export class Noises {
  private at: LandId | null = null; private wait: number[] = []; private later: { n: Noise; x: number; z: number; t: number }[] = []; private hour = -1;
  constructor(private snd: Sound) {}
  /** gust = how much wind there is, heat = how much of a fight: animals keep quiet then */
  frame(dt: number, land: LandId, clock: number, gust: number, heat: number, packs: readonly { id: string; state: string }[] = []) {
    const L = NOISES[land]; if (this.at !== land) { this.at = land; this.later = []; this.wait = (L ?? []).map((n) => Math.random() * n.every[1]); this.hour = Math.floor(clock); }
    const dark = clock < 5.6 || clock > 20.9; if (L) for (let i = 0; i < L.length; i++) { const n = L[i]!; if ((this.wait[i]! -= dt * (n.wind ? 0.4 + gust * 1.2 : 1)) > 0) continue; this.wait[i] = between(n.every); if ((n.when === 'day' && dark) || (n.when === 'night' && !dark) || heat > 0.4 || (n.pack && packs.some((p) => p.id === n.pack && p.state === 'done'))) continue; const [x, z] = n.at[Math.floor(Math.random() * n.at.length)]!, runs = n.runs ? Math.round(between([n.runs[0], n.runs[1]])) : 1; for (let k = 0; k < runs; k++) this.later.push({ n, x, z, t: k * (n.runs?.[2] ?? 0) * (0.94 + Math.random() * 0.12) }); }
    if (this.later.length) this.later = this.later.filter((q) => { if ((q.t -= dt) > 0) return true; this.snd.play(q.n.name, { v: q.n.v, x: q.x, z: q.z, reach: q.n.reach, vary: 0.06, bed: true }); return false; });
    const h = Math.floor(clock); if (h !== this.hour) { const strikes = CHURCH.hours[h], step = (h - this.hour + 24) % 24 === 1; this.hour = h; if (strikes && step && land === CHURCH.land) for (let k = 0; k < strikes; k++) this.snd.play('church', { v: CHURCH.v, x: CHURCH.at[0], z: CHURCH.at[1], reach: CHURCH.reach, delay: k * CHURCH.gap, vary: 0, bed: true }); }
  }
}
