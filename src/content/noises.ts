/** What can be heard in a place besides wind and birds, and from where. Every noise belongs to a thing or an animal that stands there. */
import type { LandId } from '../sim/land';

/** name = the sound (assets/sound), at = where it may come from, every = seconds between two of them, v = how loud, when = only by day or by night, runs = several in a row with that many seconds between, reach = metres at which it is still quite clear, wind = more often when it blows */
export type Noise = { name: string; at: readonly (readonly [number, number])[]; every: readonly [number, number]; v: number; when?: 'day' | 'night'; runs?: readonly [number, number, number]; reach?: number; wind?: boolean };
const HENS = [[-27.5, 17], [-19, 18.4], [-31, -8.6], [29, 9.4]] as const, ROOFS = [[5.4, -24.6], [-9, -27.6], [-15, -15.4], [26.8, -14.6], [-26, 0.4]] as const, HEDGES = [[-24.4, -17.4], [-7.6, -13.4], [32.8, -13.6], [21.6, 14], [-36, -10], [13.4, 20.4]] as const;
export const NOISES: Partial<Record<LandId, readonly Noise[]>> = {
  cross: [
    { name: 'hen', at: HENS, every: [5, 13], v: 0.5, when: 'day', reach: 9 }, { name: 'pigeon', at: ROOFS, every: [10, 24], v: 0.4, when: 'day', reach: 13 }, { name: 'sparrow', at: HEDGES, every: [3.5, 9], v: 0.26, when: 'day', reach: 11 },
    { name: 'laundry', at: [[-20.6, -3.4], [-20.9, -1.2], [24.8, 11.4]], every: [4, 10], v: 0.3, reach: 6, wind: true }, { name: 'swinging', at: [[-7.2, -10.6]], every: [7, 16], v: 0.24, reach: 6, wind: true }, { name: 'horse', at: [[-22.5, -12.6]], every: [16, 38], v: 0.5, reach: 9 },
    { name: 'winch', at: [[13.6, 5.8]], every: [18, 36], v: 0.42, when: 'day', reach: 8 }, { name: 'chop', at: [[20.4, -18.6]], every: [22, 48], v: 0.5, when: 'day', runs: [3, 6, 1.25], reach: 14 }, { name: 'cart', at: [[-34, 5], [36, 5], [1.6, 31]], every: [34, 75], v: 0.55, when: 'day', reach: 16 },
    { name: 'dog', at: [[34, -22], [-34, 24], [40, 14]], every: [40, 95], v: 0.42, reach: 20 }, { name: 'owl', at: [[-19, -23.4], [31, -24], [-9.6, 28.6]], every: [18, 44], v: 0.42, when: 'night', reach: 20 }, { name: 'frog', at: [[-24, 24], [20, 23], [34, 25]], every: [5, 14], v: 0.24, when: 'night', reach: 8 },
  ],
  kingsacre: [
    { name: 'crow', at: [[36, 8], [44, 18], [20, -8], [-8, 10]], every: [18, 46], v: 0.34, when: 'day', reach: 18 }, { name: 'cuckoo', at: [[-48, -8], [-50, 22], [10, 40]], every: [45, 110], v: 0.36, when: 'day', reach: 26 }, { name: 'pecker', at: [[-44, 14], [-30, 0], [14, 38]], every: [30, 80], v: 0.3, when: 'day', reach: 20 },
    { name: 'frog', at: [[-31, 34], [-20, 36], [-27, 27]], every: [4, 11], v: 0.3, reach: 7 }, { name: 'owl', at: [[-44, 10], [-46, -26], [14, 36]], every: [22, 55], v: 0.42, when: 'night', reach: 22 },
  ],
  upper: [
    { name: 'sails', at: [[-36, -39]], every: [4.4, 4.7], v: 0.42, reach: 12 }, { name: 'crow', at: [[-52, 8], [22, 12], [50, 30], [-30, -44]], every: [16, 40], v: 0.36, when: 'day', reach: 18 }, { name: 'sparrow', at: [[-22, 34], [-40, 34], [24, -28]], every: [5, 13], v: 0.24, when: 'day', reach: 11 },
    { name: 'cuckoo', at: [[-58, 44], [58, -30]], every: [50, 120], v: 0.34, when: 'day', reach: 26 }, { name: 'laundry', at: [[-20.8, 35.6]], every: [5, 12], v: 0.3, reach: 6, wind: true }, { name: 'owl', at: [[24, -40], [-52, 40]], every: [22, 55], v: 0.42, when: 'night', reach: 22 }, { name: 'frog', at: [[44, -15]], every: [5, 13], v: 0.28, reach: 7 },
  ],
  vault: [
    { name: 'drip', at: [[-9, -14], [4, -4], [-22, 14], [20, 14], [2, 20], [-3, -22]], every: [2.4, 7], v: 0.3, reach: 13 }, { name: 'settle', at: [[-13, -9], [10, -9], [-18, 22], [18, 4]], every: [14, 40], v: 0.34, reach: 18 }, { name: 'chitter', at: [[17.2, 9.4], [-13.4, -14.6], [10.6, -14]], every: [11, 30], v: 0.2, reach: 10 },
  ],
};
/** the bell on the counting house strikes at these hours: how often, and where it hangs */
export const CHURCH = { land: 'cross' as LandId, at: [26.8, -14.6] as const, hours: { 6: 3, 12: 6, 18: 3, 21: 2 } as Record<number, number>, gap: 2.1, v: 0.5, reach: 30 };
