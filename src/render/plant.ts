/** Decides where every blade, flower and ear of barley grows, one square of the field at a time. Pure numbers, so it can run in the background. */
import { BOUNDS, barley, floorD, land, pondD, SOLIDS, terrain, wornD, wort, type LandId, type Land } from '../sim/field';
import { hyp, fbm, rng, ss } from '../sim/math';

export const CH = 6, ORG = -90;                          // square size, map origin
export const chunkOf = (x: number, z: number) => Math.floor((x - ORG) / CH) * 64 + Math.floor((z - ORG) / CH);
export const chunkMin = (c: number): [number, number] => [Math.floor(c / 64) * CH + ORG, (((c % 64) + 64) % 64) * CH + ORG];
/** name of plant -> x y z turn, width height dryness shade */
export type Planted = Record<string, Float32Array>;
const free_ = new Map<LandId, [number, number, number][]>(), clear = (L: Land): [number, number, number][] => L.props.filter((p) => /oak|shrine|cart|stook|rock|scarecrow|gate|apple$|menhir|rick|sign|barn/.test(p.k)).map((p) => [p.x, p.z, (/oak/.test(p.k) ? 0.7 : /gate|cart/.test(p.k) ? 0 : /rick/.test(p.k) ? 1.9 : /barn/.test(p.k) ? 3.2 : /apple/.test(p.k) ? 0.3 : 0.45) * (p.s ?? 1)]);
/** squares that hold any plants, nearest to a point first */
export function chunksFrom(x: number, z: number) { const out: number[] = [], B = land.grown ?? BOUNDS; for (let a = B.x0 - 16; a < B.x1 + 18; a += CH) for (let b = B.z0 - 14; b < B.z1 + 14; b += CH) out.push(chunkOf(a, b)); const d = (c: number) => { const [p, q] = chunkMin(c); return hyp(p + CH / 2 - x, q + CH / 2 - z); }; return [...new Set(out)].sort((a, b) => d(a) - d(b)); }

export function plant(c: number, d: number): Planted {
  const [cx, cz] = chunkMin(c), r = rng(c * 7 + 3), put: Record<string, number[]> = {}; const add = (k: string, x: number, z: number, w: number, h: number, dry: number, sh = 1) => { const y = terrain(x, z); (put[k] ||= []).push(x, y - 0.01, z, r() * 6.283, w, h, dry, sh); };
  let FREE = free_.get(land.id); if (!FREE) free_.set(land.id, (FREE = clear(land))); const free = FREE.filter(([a, b]) => a > cx - 4 && a < cx + CH + 4 && b > cz - 4 && b < cz + CH + 4), near = SOLIDS.filter((s) => { const x0 = Math.min(s.x, s.x2 ?? s.x) - 2 - s.r, x1 = Math.max(s.x, s.x2 ?? s.x) + 2 + s.r, z0 = Math.min(s.z, s.z2 ?? s.z) - 2 - s.r, z1 = Math.max(s.z, s.z2 ?? s.z) + 2 + s.r; return x1 > cx && x0 < cx + CH && z1 > cz && z0 < cz + CH; });
  const open = (x: number, z: number, m = 0) => free.every(([a, b, q]) => (x - a) ** 2 + (z - b) ** 2 > (q + m) ** 2), wall = (x: number, z: number) => near.some((s) => { let a = s.x, b = s.z; if (s.x2 !== undefined) { const dx = s.x2 - s.x, dz = s.z2! - s.z, t = Math.max(0, Math.min(1, ((x - s.x) * dx + (z - s.z) * dz) / (dx * dx + dz * dz))); a += dx * t; b += dz * t; } const m = hyp(x - a, z - b); return m > s.r * 0.8 && m < s.r + 0.75; });
  const patch = (x: number, z: number, f: number, o: number) => fbm(x * f + o, z * f + o * 1.7, 3), W = land.pond, byPond = !!W && cx > W[0] - 8 && cx < W[1] + 8 && cz > W[2] - 11 && cz < W[3] + 10, pond = (x: number, z: number) => (byPond ? pondD(x, z) : 99), wet = (x: number, z: number) => byPond && pondD(x, z) < 0.35;
  /** in a wood: 0 on open grass, 1 on the leaves under the trees */ const O = land.open, floor = (x: number, z: number) => (O ? ss(3.2, 0.2, O(x, z) + (patch(x, z, 0.22, 60) - 0.5) * 4) : 0);
  const out = (x: number, z: number) => x < BOUNDS.x0 - 4 || x > BOUNDS.x1 + 4 || z < BOUNDS.z0 - 4 || z > BOUNDS.z1 + 4;
  const scatter = (n: number, f: (x: number, z: number) => void) => { const want = n * CH * CH, k = Math.floor(want) + (r() < want % 1 ? 1 : 0); for (let i = 0; i < k; i++) f(cx + r() * CH, cz + r() * CH); };
  scatter(24 * d, (x, z) => { // lawn, thinning toward the road
    if ((out(x, z) && r() < 0.4) || wet(x, z) || (O && r() < floor(x, z) * 0.93)) return; const w = wornD(x, z); if (w < 0.2 || barley(x, z) > 0.4) return; const e = ss(0.85, 2.0, w + (patch(x, z, 0.4, 3) - 0.5) * 2.2); if (r() > e * (0.55 + 0.6 * patch(x, z, 0.16, 11))) return; const p = patch(x, z, 0.09, 5), s = 0.75 + 0.55 * r();
    add(r() < 0.5 ? 'turf0' : 'turf1', x, z, s * 1.25, s * (0.6 + 0.85 * e) * (0.75 + 1.0 * p), (patch(x, z, 0.12, 31) - 0.52) * 0.9);
  });
  scatter(11 * d, (x, z) => { // long grass in drifts, at the water and against anything solid
    if (wet(x, z) || (O && r() < floor(x, z) * 0.8)) return; const w = wornD(x, z); if (w < 1.7 && !wall(x, z)) return; if (w < 0.7 || barley(x, z) > 0.25) return; const p = patch(x, z, 0.13, 17), tuft = wall(x, z) || (byPond && pond(x, z) < 1.5 && patch(x, z, 0.35, 77) > 0.47); if (!tuft && r() > ss(0.44, 0.6, p) * 0.9) return; if (!open(x, z, 0.1)) return;
    const s = 0.8 + 0.5 * r(); add(r() < 0.74 ? 'tall0' : 'tall1', x, z, s * 1.2, s * (tuft ? 0.95 : 0.65 + 0.55 * p), (patch(x, z, 0.12, 31) - 0.45) * 0.8);
  });
  scatter(1.1 * d, (x, z) => { if (wet(x, z) || barley(x, z) > 0.2 || wornD(x, z) < 1.1 || patch(x, z, 0.3, 41) < 0.52 || (O && floor(x, z) > 0.6)) return; const s = 0.8 + 0.6 * r(); add('broad0', x, z, s, s, -0.1); });
  // flowers grow in drifts, never evenly
  const drift = (k: string, n: number, f: number, o: number, lo: number, hi: number, min: number, s0 = 1, ok: (x: number, z: number) => number = () => 1) => scatter(n * Math.sqrt(d), (x, z) => { const m = ss(lo, hi, patch(x, z, f, o)) * ok(x, z); if (r() > m || wet(x, z) || wornD(x, z) < min || barley(x, z) > 0.3 || wort(x, z) > 0.35 || !open(x, z, 0.15)) return; const s = s0 * (0.78 + 0.45 * r()); add(k + (r() < 0.5 ? 0 : 1), x, z, s, s, 0, 0.92 + 0.16 * r()); });
  for (const [k, n, f, o, lo, hi, min, s0, ok] of land.drifts) drift(k, n, f, o, lo, hi, min, s0, ok);
  scatter(2.4 * d, (x, z) => { const w = wort(x, z); if (w < 0.2 || r() > w * 0.8 || floorD(x, z) < 0.4 || wornD(x, z) < 0.7 || wet(x, z) || !open(x, z, 0.2)) return; const s = 1.35 * (0.8 + 0.5 * r()); add('wort' + (r() < 0.5 ? 0 : 1), x, z, s, s, 0); });
  // barley stands in drilled rows
  const afar = land.sea ? ss(15, 38, hyp(cx + CH / 2, cz + CH / 2)) : 0; /* the horizon needs fewer and wider ones */ const corn = land.sea || (!land.inside && !land.peace && Array.from({ length: 49 }, (_, i) => barley(cx + (CH * (i % 7)) / 6, cz + (CH * Math.floor(i / 7)) / 6)).some((v) => v > 0.02)); if (corn) { const step = 0.29 / Math.sqrt(Math.min(1, 0.45 + d * 0.55)), wide = Math.max(1, 1.45 - d * 0.45); for (let i = Math.ceil(cx / step); i * step < cx + CH; i++) for (let j = Math.ceil(cz / step); j * step < cz + CH; j++) { const px = i * step + (r() - 0.5) * 0.12, pz = j * step + (r() - 0.5) * 0.16; if (r() > barley(px, pz) * (1 - afar * 0.68) || !open(px, pz)) continue; const h = (0.92 + 0.2 * patch(px, pz, 0.2, 200)) * (0.9 + 0.2 * r()); add('barley' + Math.floor(r() * 3), px, pz, (0.95 + 0.3 * r()) * wide * (1 + afar * 0.6), h, 0, 0.88 + 0.24 * r()); } }
  const o: Planted = {}; for (const [k, v] of Object.entries(put)) o[k] = Float32Array.from(v); return o;
}
