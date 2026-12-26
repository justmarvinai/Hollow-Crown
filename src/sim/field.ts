/** The region you are in right now. Everything else asks here how high the ground is, what is solid and where the water starts, and gets the answer for that region. */
import { hyp } from './math';
import type { Land, LandId, PlaceId, Prop, Solid, Thing, Way } from './land';
import { ACRE } from './lands/acre';
import { CROSS } from './lands/cross';
import { HORSE } from './lands/horse';
import { KINGSACRE } from './lands/kingsacre';
import { UPPER } from './lands/upper';
import { VAULT } from './lands/vault';
import { SETT } from './lands/sett';
import { STAND } from './lands/stand';
import { WOOD } from './lands/wood';
export type { Land, LandId, PlaceId, Prop, Solid, Thing, Way };

export const LANDS: Record<LandId, Land> = { kingsacre: KINGSACRE, upper: UPPER, vault: VAULT, cross: CROSS, horse: HORSE, acre: ACRE, wood: WOOD, sett: SETT, stand: STAND };
export const LAND_IDS = Object.keys(LANDS) as LandId[];
/** every place of every region */
export const PLACE_IDS = LAND_IDS.flatMap((l) => Object.keys(LANDS[l].places)) as PlaceId[];
export const landOf = (p: PlaceId): LandId => LAND_IDS.find((l) => LANDS[l].places[p])!;

export let land: Land = KINGSACRE;
export let BOUNDS = land.bounds, MAP = land.map, PLACES = land.places, CHESTS = land.chests, THINGS = land.things, PROPS = land.props, SOLIDS = land.solids, START = land.start, WATER = land.water;
/** go there. Whoever keeps something about a region (plants, marks, the map) has to be told as well: see Stage.visit */
export function visit(id: LandId) { land = LANDS[id]; BOUNDS = land.bounds; MAP = land.map; PLACES = land.places; CHESTS = land.chests; THINGS = land.things; PROPS = land.props; SOLIDS = land.solids; START = land.start; WATER = land.water; }

export const height = (x: number, z: number) => land.height(x, z);
/** the ground without what is built over it */
export const terrain = (x: number, z: number) => (land.terrain ?? land.height)(x, z);
export const wornD = (x: number, z: number) => land.wornD(x, z);
export const floorD = (x: number, z: number) => land.stoneD(x, z);
export const barley = (x: number, z: number) => land.barley(x, z);
export const wort = (x: number, z: number) => land.wort(x, z);
export const pondD = (x: number, z: number) => land.pondD(x, z);

/** push a circle out of everything solid; returns true when it touched something */
export function resolve(p: { x: number; z: number }, r: number) {
  let hit = false; const W = land.pond; if (W && p.x > W[0] && p.x < W[1] && p.z > W[2] && p.z < W[3]) { const e = 0.2, d = pondD(p.x, p.z) - r * 0.6; if (d < 0) { const gx = pondD(p.x + e, p.z) - pondD(p.x - e, p.z), gz = pondD(p.x, p.z + e) - pondD(p.x, p.z - e), l = hyp(gx, gz) || 1; p.x -= (gx / l) * d; p.z -= (gz / l) * d; hit = true; } }
  const O = land.open; if (O) for (let k = 0; k < 2; k++) { const d = O(p.x, p.z) - r * 0.8; if (d >= 0) break; const e = 0.3, gx = O(p.x + e, p.z) - O(p.x - e, p.z), gz = O(p.x, p.z + e) - O(p.x, p.z - e), l = hyp(gx, gz) || 1; p.x -= (gx / l) * d; p.z -= (gz / l) * d; hit = true; }
  for (let it = 0; it < 2; it++) for (const s of SOLIDS) {
    let cx = s.x, cz = s.z; if (s.x2 === undefined ? Math.abs(p.x - cx) > s.r + 3 : p.x < Math.min(s.x, s.x2) - s.r - 3 || p.x > Math.max(s.x, s.x2) + s.r + 3 || p.z < Math.min(s.z, s.z2!) - s.r - 3 || p.z > Math.max(s.z, s.z2!) + s.r + 3) continue;
    if (s.x2 !== undefined) { const dx = s.x2 - s.x, dz = s.z2! - s.z, t = Math.max(0, Math.min(1, ((p.x - s.x) * dx + (p.z - s.z) * dz) / (dx * dx + dz * dz))); cx += dx * t; cz += dz * t; }
    const dx = p.x - cx, dz = p.z - cz, m = s.r + r, d2 = dx * dx + dz * dz;
    if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-4; p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m; hit = true; }
  }
  if (p.x < BOUNDS.x0) { p.x = BOUNDS.x0; hit = true; } if (p.x > BOUNDS.x1) { p.x = BOUNDS.x1; hit = true; } if (p.z < BOUNDS.z0) { p.z = BOUNDS.z0; hit = true; } if (p.z > BOUNDS.z1) { p.z = BOUNDS.z1; hit = true; }
  return hit;
}
