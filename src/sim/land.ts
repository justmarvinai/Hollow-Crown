import { hyp } from './math';
import type { NodeKind, NodeSpot } from '../content/trades';
import type { Nook, NookKind } from '../content/wild';
/** What a region is made of, and the tools to lay one out. The regions themselves are in lands/, the one you are in right now is in field.ts. */
export type LandId = 'kingsacre' | 'upper' | 'vault' | 'cross' | 'horse' | 'acre' | 'wood' | 'sett' | 'stand';
/** everywhere that has a name of its own */
export type PlaceId = 'gate' | 'floor' | 'barley' | 'orchard' | 'pond' | 'candles' | 'square' | 'leat' | 'garden' | 'northgate' | 'sixpenny' | 'tithe' | 'poppies' | 'marl' | 'mill' | 'chapel' | 'acregate' | 'cellar' | 'bones' | 'store' | 'nave' | 'desk' | 'woodgate' | 'hearth' | 'hollow' | 'kennels' | 'kingoak' | 'pits' | 'wallow' | 'beechhall' | 'settmouth' | 'standgate' | 'lostcamp' | 'oratory' | 'commons' | 'larder' | 'run' | 'round' | 'bolthole';
export type Solid = { x: number; z: number; r: number; x2?: number; z2?: number };   // circle, or capsule when x2/z2 are set
export type Prop = { k: string; x: number; z: number; ry: number; s?: number; y?: number; /** a mesh of its own, so that it can be hidden */ own?: string };
/** one tree of a wood. bare = somebody can stand behind it, so its crown is never drawn and only throws its shadow */
export type Tree = { k: string; x: number; z: number; ry: number; s: number; bare: boolean };
export type ThingKind = 'barrel' | 'hive' | 'crate' | 'pot' | 'sack';
export type Thing = { kind: ThingKind; x: number; z: number };
/** walk into the circle heading outwards and you are on your way to another region. spawn = where you stand when you come in through here */
export type Way = { id: string; to: LandId; at: string; x: number; z: number; r: number; out: [number, number]; spawn: [number, number, number] };
/** in the way until something has been done: by = the deed. k = what it looks like, wall = where it blocks */
export type Shut = { id: string; k: string; x: number; z: number; ry: number; wall: [number, number, number, number, number]; by: string };
/** flowers in drifts: which, how many per square metre, how large the drifts are, where in the noise they start, how sharp their edge is, how far from worn ground they keep, their size, and where they like it */
export type Drift = [k: string, n: number, f: number, o: number, lo: number, hi: number, min: number, s?: number, ok?: (x: number, z: number) => number];
export type Lamp = [x: number, y: number, z: number, reach: number, colour: string, strength: number];
export type Land = {
  id: LandId; /** nobody fights here */ peace: boolean; /** only there for a duel: nobody walks about in it and it has no map */ duel?: boolean; /** under a roof: no sky, no plants, its own light */ inside: boolean; /** under a roof and dangerous: friends come along, and it has a map */ deep?: boolean; /** how strong the people here are on the first day, and how strong they can get */ levels?: [number, number]; /** how much more they can take and how much harder they hit than anywhere else, at the same level */ stern?: [number, number]; /** what is in the way until something has been done */ shuts?: Shut[];
  /** how far you can walk */ bounds: { x0: number; x1: number; z0: number; z1: number }; /** where plants are grown, if further than a few steps beyond that */ grown?: { x0: number; x1: number; z0: number; z1: number }; /** corn up to the horizon: from the first to the second of these distances the ground itself takes over its colour and height */ sea?: [number, number]; /** what the drawn map covers */ map: { x0: number; x1: number; z0: number; z1: number }; /** x, z and where you look */ start: [number, number, number];
  /** the part of the ground that is modelled finely, and where it fades into open country */ fine: [number, number, number, number]; far: { at: [number, number]; r: [number, number] }; castle: [number, number] | null;
  places: Partial<Record<PlaceId, { x: number; z: number; r: number }>>; chests: { id: PlaceId; x: number; z: number; ry: number }[]; things: Thing[]; /** wire on the ground, every morning again */ traps?: [number, number][]; /** logs on a slope: where, and which way they roll */ piles?: [number, number, number][]; props: Prop[]; solids: Solid[]; gates: Way[];
  /** where feet stand */ height: (x: number, z: number) => number; /** the ground itself, where something is built over it */ terrain?: (x: number, z: number) => number;
  /** distance to the nearest worn ground */ wornD: (x: number, z: number) => number; /** the same for laid stone */ stoneD: (x: number, z: number) => number; /** what gives light: x, y, z, reach, colour, strength. In a room always, and the fire comes first; outside after dark */ lamps?: Lamp[]; /** how steeply the camera looks down, in degrees, if not as steeply as in a fight */ view?: number; /** where the noon sun stands, if not where it usually does */ sun?: [number, number, number]; /** how likely a cobble lies here, 0 to 1 */ paved?: (x: number, z: number) => number; barley: (x: number, z: number) => number; /** crownwort, 0 to 1 */ wort: (x: number, z: number) => number;
  /** below zero = water */ pondD: (x: number, z: number) => number; water: number; /** the box all water lies in */ pond: [number, number, number, number] | null; drifts: Drift[]; /** ore, wood, herbs and fishing places, and everything that answers when you touch it */ nodes?: NodeSpot[]; nooks?: Nook[]; /** in a wood: how far it is to the undergrowth, below zero inside it. Nobody gets through */ open?: (x: number, z: number) => number; trees?: Tree[]; /** where small animals are at home, and how many */ herds?: { hares?: [number, number][]; crows?: [number, number][]; sheep?: [number, number, number][]; hens?: [number, number, number][] };
};

const LANTERN = '#ffbe72', EMBER = '#ff9648';
/** where things give light, seen from their own foot: lanterns, coals, and the light that falls out of a window */
const LIT: Record<string, Lamp[]> = {
  camp: [[0, 0.75, 0, 7.5, EMBER, 9]], lamp: [[0.48, 2.05, 0, 9.5, LANTERN, 9]], brazier: [[0, 1.25, 0, 9, EMBER, 10]], smithy: [[0, 1.7, -1.6, 11, EMBER, 15]], hall: [[-1.35, 2.2, 3.7, 7.5, LANTERN, 6], [1.35, 2.2, 3.7, 7.5, LANTERN, 6]],
  inn: [[3.65, 1.95, 3.85, 8, LANTERN, 8], [-3.9, 1.5, 4.9, 8, LANTERN, 8]], houseA: [[0.9, 1.4, 4.1, 6, LANTERN, 5]], houseB: [[-2.7, 1.3, 3.5, 6, LANTERN, 5]], houseC: [[-1.4, 1.3, 3.4, 6, LANTERN, 4]], hut: [[1, 1.2, 2.5, 5, LANTERN, 4.5]], cottage: [[0, 1.5, 4, 8, LANTERN, 6]], shrine: [[0, 1.5, 0.95, 9, LANTERN, 8]],
};
/** every light of a region, taken from what stands in it */
export const lampsOf = (props: Prop[], height: (x: number, z: number) => number): Lamp[] => props.flatMap((p) => (LIT[p.k] ?? []).map(([x, y, z, r, c, k]): Lamp => { const s = p.s ?? 1, C = Math.cos(p.ry), Q = Math.sin(p.ry), X = p.x + (x * C + z * Q) * s, Z = p.z + (z * C - x * Q) * s; return [X, height(p.x, p.z) + (p.y ?? 0) + y * s, Z, r, c, k]; }));

/** how much room they take */
const WIDE: Partial<Record<NodeKind | NookKind, number>> = { iron: 0.66, copper: 0.66, silver: 0.66, star: 0.78, ash: 0.26, oak: 0.34, yew: 0.36, thorn: 0.3, cock: 0.86, camp: 0.62, font: 0.52, post: 0.17, toll: 0.3 };
export const solidsOf = (nodes: NodeSpot[], nooks: Nook[]): Solid[] => [...nodes, ...nooks].flatMap((n) => (WIDE[n.k] ? [{ x: n.x, z: n.z, r: WIDE[n.k]! * (n.s ?? 1) }] : []));
/** collects what stands in a region */
export function builder() {
  const PROPS: Prop[] = [], SOLIDS: Solid[] = [];
  const put = (k: string, x: number, z: number, ry = 0, s = 1, solid = 0, y = 0) => { PROPS.push({ k, x, z, ry, s, y }); if (solid) SOLIDS.push({ x, z, r: solid }); };
  /** a row of pieces three metres long, along a line */
  const run = (kinds: string[], pts: [number, number][], step: number, r: number, collide = true) => {
    let n = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, L = hyp(bx - ax, bz - az), k = Math.max(1, Math.round(L / step)), a = Math.atan2(-(bz - az), bx - ax);
      for (let j = 0; j < k; j++) { const t = (j + 0.5) / k; put(kinds[n++ % kinds.length]!, ax + (bx - ax) * t, az + (bz - az) * t, a, L / k / 3); }
      if (collide) SOLIDS.push({ x: ax, z: az, x2: bx, z2: bz, r });
    }
  };
  /** something long: a capsule */
  const bar = (x: number, z: number, x2: number, z2: number, r: number) => { SOLIDS.push({ x, z, x2, z2, r }); };
  return { PROPS, SOLIDS, put, run, bar };
}

const bend = (p: [number, number][]) => { const o: [number, number][] = []; const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]!; for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } o.push(at(p.length - 1)); return o; };
/** distance to the nearest of these bent lines, looked up from a grid */
export function trackMap(lines: [number, number][][], TG: { x0: number; z0: number; w: number; h: number; s: number }) {
  const TD = new Float32Array(TG.w * TG.h).fill(99);
  for (const t of lines.map(bend)) for (let i = 0; i + 1 < t.length; i++) { const [ax, az] = t[i]!, [bx, bz] = t[i + 1]!, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, m = 6, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m - TG.x0) / TG.s)), i1 = Math.min(TG.w - 1, Math.ceil((Math.max(ax, bx) + m - TG.x0) / TG.s)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - m - TG.z0) / TG.s)), j1 = Math.min(TG.h - 1, Math.ceil((Math.max(az, bz) + m - TG.z0) / TG.s)); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = TG.x0 + k * TG.s - ax, z = TG.z0 + j * TG.s - az, q = Math.max(0, Math.min(1, (x * dx + z * dz) / L)), d = hyp(x - dx * q, z - dz * q), n = j * TG.w + k; if (d < TD[n]!) TD[n] = d; } }
  return (x: number, z: number) => { const u = (x - TG.x0) / TG.s, v = (z - TG.z0) / TG.s, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= TG.w - 1 || j >= TG.h - 1) return 99; const n = j * TG.w + i, a = u - i, b = v - j; return Math.min(12, (TD[n]! * (1 - a) + TD[n + 1]! * a) * (1 - b) + (TD[n + TG.w]! * (1 - a) + TD[n + TG.w + 1]! * a) * b); };
}
