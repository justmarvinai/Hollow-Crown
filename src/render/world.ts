/** Builds a region from its description: ground, water, walls, sky and light. Every region is built once, the first time you go there, and kept. */
import * as THREE from 'three/webgpu';
import { pave } from './pave';
import { barley, height, land, pondD, PROPS, terrain as soil, WATER, wornD, type LandId } from '../sim/field';
import { hyp, ss } from '../sim/math';
import { attr, type Pack } from './assets';
import { Cover } from './cover';
import { Flora, SHADE } from './flora';
import { CELLAR, DEN, PAGE, ROOM, SKIES, sunAt, TITLE, type Sky } from '../content/sky';
import { LAMPS, softEdge, SUN_DIR, type Glow, type Shade } from './shade';
import { shafts, Trees } from './trees';
import { T } from './tsl';

type V3 = [number, number, number];
const DUSK = new THREE.Color('#150e0a'), NOON: V3 = [-0.74, 0.6, -0.32], EVE: V3 = [-0.86, 0.3, 0.42];
export type Quality = { density: number; /** how far away plants keep their finer shapes */ fine: number; shadow: number; samples: number; ao: boolean; bloom: boolean; dpr: number };

/** surfaces are made once and used by every region */
type Mats = { kit: THREE.Material; house: THREE.Material; /** under a roof, lit by lamps */ room: THREE.Material; /** and what stands in the way there */ vault: THREE.Material; flag: THREE.Material; leaf: THREE.Material; water: THREE.Material; ground: Map<string, THREE.Material> };

function terrain(sh: Shade, mats: Mats['ground']) {
  type R = [number, number, number, number]; const out = new THREE.Group(), W = land.pond, [fx, fz] = land.far.at, [f0, f1] = land.far.r; const wood = !!land.open, mat = (path: boolean, soil: boolean, far: boolean) => { const o = wood ? { path: true, soil: false, far, wood } : far ? { path: true, soil: true, far } : { path: path || soil, soil, far }, k = JSON.stringify(o); let m = mats.get(k); if (!m) mats.set(k, (m = sh.ground(o))); return m; };
  const grid = ([x0, x1, z0, z1]: R, step: number, tile: number, hole?: R) => {
    const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, w = nx + 2, H = new Float32Array(w * (nz + 2)); for (let j = -1; j <= nz; j++) for (let i = -1; i <= nx; i++) H[(j + 1) * w + i + 1] = soil(x0 + i * step, z0 + j * step);
    const P = new Float32Array(nx * nz * 3), G = new Float32Array(nx * nz * 4), N = new Float32Array(nx * nz * 3), tiles = new Map<number, number[]>(), inner = step < 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = x0 + i * step, z = z0 + j * step, q = (j + 1) * w + i + 1, a = H[q - 1]! - H[q + 1]!, b = H[q - w]! - H[q + w]!, l = hyp(a, 2 * step, b); const corn = land.sea ? ss(land.sea[0], land.sea[1], hyp(x - fx, z - fz)) * barley(x, z) : 0; P.set([x, H[q]! + corn * 0.8, z], k * 3); N.set([a / l, (2 * step) / l, b / l], k * 3); let worn = wornD(x, z); if (inner && W && x > W[0] - 2 && x < W[1] + 4 && z > W[2] - 3 && z < W[3] + 4) { const d = pondD(x, z); if (d < 1.4) worn = Math.min(worn, 0.35 + Math.max(0, d) * 0.9); }
      G.set([0, worn, wood ? ss(3.4, 0.4, land.open!(x, z)) : (inner || land.sea ? barley(x, z) : 0) + corn, ss(f0, f1, hyp(x - fx, (z - fz) * 1.1))], k * 4);
      if (i < nx - 1 && j < nz - 1) { const cx = x + step / 2, cz = z + step / 2; if (!hole || cx < hole[0] || cx > hole[1] || cz < hole[2] || cz > hole[3]) { const t = Math.floor((cx - x0) / tile) * 1000 + Math.floor((cz - z0) / tile); let I = tiles.get(t); if (!I) tiles.set(t, (I = [])); I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); } }
    }
    const ap = attr(P, 3), an = attr(N, 3), ag = attr(G, 4); for (const I of tiles.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', ap); g.setAttribute('normal', an); g.setAttribute('aG', ag); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); const b = new THREE.Box3(), v = new THREE.Vector3(); let worn = 99, soil = 0, away = 0; for (const i of I) { b.expandByPoint(v.fromArray(P, i * 3)); worn = Math.min(worn, G[i * 4 + 1]!); soil = Math.max(soil, G[i * 4 + 2]!); away = Math.max(away, G[i * 4 + 3]!); } g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat(worn < 3.3, soil > 0.001, away > 0.001)); m.receiveShadow = true; m.renderOrder = 2; /* after everything that stands on it, so covered ground is never worked out */ if (!inner) m.position.y = -0.02; out.add(m); }
  };
  const H: R = land.fine, snap = (v: number, o: number) => o + 8 * Math.floor((v - o) / 8); grid(H, 0.5, 21); grid([-480, 488, -484, 320], 8, 170, [H[0], snap(H[1], -480), H[2], snap(H[3], -484)]); return out;
}

function water(mat: THREE.Material, [a0, a1, b0, b1]: [number, number, number, number]) {
  const x0 = a0 - 1, x1 = a1 + 2, z0 = b0 - 0.5, z1 = b1 + 1.5, s = 0.5, nx = (x1 - x0) / s + 1, nz = (z1 - z0) / s + 1, P = new Float32Array(nx * nz * 3), D = new Float32Array(nx * nz), I: number[] = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = x0 + i * s, z = z0 + j * s; P.set([x, WATER, z], k * 3); D[k] = WATER - soil(x, z); if (i < nx - 1 && j < nz - 1) I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const J: number[] = []; for (let i = 0; i < I.length; i += 3) if (Math.max(D[I[i]!]!, D[I[i + 1]!]!, D[I[i + 2]!]!) > -0.12) J.push(I[i]!, I[i + 1]!, I[i + 2]!); const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(Float32Array.from({ length: nx * nz * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aDepth', attr(D, 1)); g.setIndex(J); const m = new THREE.Mesh(g, mat); m.renderOrder = 1; return m;
}

// ---------- walls, trees, props ----------
export function propGeo(pack: Pack, k: string) {
  const { lo, hi } = pack.meta.props[k] as { lo: number[]; hi: number[] }, a = pack.get(k + '.pos'), b = pack.get(k + '.nor'), n = a.length / 4, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = lo[j]! + (a[i * 4 + j]! / 65535) * (hi[j]! - lo[j]!); N[i * 3 + j] = b[i * 4 + j]! / 127; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(N, 3)); g.setAttribute('aCol', attr(pack.get(k + '.col'), 4, true)); g.setAttribute('aMat', attr(pack.get(k + '.mat'), 4, true)); if (k.endsWith('_leaf')) g.setAttribute('uv', attr(pack.get(k + '.uv'), 2, true)); g.setIndex(attr(pack.get(k + '.idx'), 1)); return g;
}
/** Everything that never moves, melted together square by square: one drawing order per square and material, however many walls stand in it. */
/** what may stand between you and the camera, so it opens round the hero */
const HOUSE = /^(inn|smithy|hall|houseA|houseB|houseC|hut|towngate|townwall|mill|chapel|crypt|stintrow|tithebarn|tithebarn_burnt|vpillar|vwall\d|vpost|grille_frame|lodgehut|kennels|kennelshut|kennelopen|oratory|hermithut|highseat|kingstand|royaltent|settmouth|turfhut|clamp|woodgate|swall\d*|spost|spillar|sroot)$/;
/** what stands there until you do something about it, and what is left afterwards */
const AFTER: Record<string, string> = { tithebarn: 'tithebarn_burnt' };
function props(M: Mats, pack: Pack) {
  const out = new THREE.Group(), roofs = new Cover(), crowns = new Cover(), { flag, leaf, house } = M, kit = land.inside ? M.room : M.kit, raw = new Map<string, { P: Float32Array; N: Int8Array; C: Uint8Array; M: Uint8Array; U: Uint8Array | null; I: ArrayLike<number> }>(), by = new Map<string, { k: string; m: THREE.Matrix4 }[]>(), solid = land.inside ? M.vault : house, q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), S = 26;
  const of = (k: string) => { let g = raw.get(k); if (!g) { const { lo, hi } = pack.meta.props[k] as { lo: number[]; hi: number[] }, a = pack.get(k + '.pos'), n = a.length / 4, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = lo[j]! + (a[i * 4 + j]! / 65535) * (hi[j]! - lo[j]!); raw.set(k, (g = { P, N: pack.get(k + '.nor') as Int8Array, C: pack.get(k + '.col') as Uint8Array, M: pack.get(k + '.mat') as Uint8Array, U: k.endsWith('_leaf') ? (pack.get(k + '.uv') as Uint8Array) : null, I: pack.get(k + '.idx') })); } return g; };
  const swap: Record<string, THREE.Object3D> = {}; for (const p of PROPS) for (const k of [p.k, p.k + '_leaf', ...(AFTER[p.k] ? [AFTER[p.k]!] : [])]) if (pack.meta.props[k]) { const s = p.s ?? 1, wall = /^(wall|fence|hedge|townwall)/.test(p.k), far = /castle|windmill/.test(k), y = p.k === 'jetty' ? WATER + 0.28 : p.k === 'bridge' ? 0 : height(p.x, p.z) - (wall ? 0.05 : /barn/.test(p.k) ? 0.1 : 0.02) + (p.y ?? 0), m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, y, p.z), q.setFromAxisAngle(up, p.ry).clone(), wall ? new THREE.Vector3(s, 1, 1) : new THREE.Vector3(s, s, s)); const key = `${k === 'banner' ? 'banner' : far ? 'far' : k.endsWith('_leaf') ? 'leaf' : /^flag/.test(k) ? 'low' : HOUSE.test(k) ? 'house' : 'kit'}|${p.own ? p.own : far || AFTER[p.k] ? k : `${Math.floor(p.x / S)}|${Math.floor(p.z / S)}`}`; (by.get(key) ?? by.set(key, []).get(key)!).push({ k, m }); }
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [key, list] of by) {
    const sort = key.split('|')[0]!; if (sort === 'banner') { const im = new THREE.InstancedMesh(propGeo(pack, 'banner'), flag, list.length); list.forEach((x, i) => im.setMatrixAt(i, x.m)); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; out.add(im); continue; }
    let n = 0, t = 0; for (const x of list) { const g = of(x.k); n += g.P.length / 3; t += g.I.length; } const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), U = sort === 'leaf' ? new Uint8Array(n * 2) : null, I = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); let o = 0, c = 0;
    for (const x of list) { const g = of(x.k), k = g.P.length / 3; nm.getNormalMatrix(x.m); for (let i = 0; i < k; i++) { v.fromArray(g.P, i * 3).applyMatrix4(x.m).toArray(P, (o + i) * 3); v.set(g.N[i * 4]!, g.N[i * 4 + 1]!, g.N[i * 4 + 2]!).applyMatrix3(nm).normalize(); N[(o + i) * 4] = v.x * 127; N[(o + i) * 4 + 1] = v.y * 127; N[(o + i) * 4 + 2] = v.z * 127; } C.set(g.C, o * 4); M.set(g.M, o * 4); if (U && g.U) U.set(g.U, o * 2); for (let i = 0; i < g.I.length; i++) I[c + i] = g.I[i]! + o; o += k; c += g.I.length; }
    if (sort === 'house') roofs.add(P, I); else if (sort === 'leaf') crowns.add(P, I); const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(N, 4, true)); g.setAttribute('aCol', attr(C, 4, true)); g.setAttribute('aMat', attr(M, 4, true)); if (U) g.setAttribute('uv', attr(U, 2, true)); g.setIndex(attr(I, 1)); const m = new THREE.Mesh(g, sort === 'leaf' ? leaf : sort === 'house' ? solid : kit); m.castShadow = sort === 'kit' || sort === 'leaf' || sort === 'house'; m.receiveShadow = sort !== 'far'; m.matrixAutoUpdate = false; out.add(m); const own = key.split('|')[1]!; if (own in AFTER || Object.values(AFTER).includes(own) || PROPS.some((p) => p.own === own)) swap[own] = m;
  }
  for (const n of Object.values(AFTER)) if (swap[n]) swap[n]!.visible = false; return { swap, still: out, roofs: roofs.done(), crowns: crowns.done() };
}

/** things that move, open or get picked up. The ribbons of finds (…_tie) take a colour of their own */
const LOOSE = { barrel: 32, hive: 12, goose: 6, chest: 6, chest_lid: 6, bundle: 40, bundle_tie: 40, parcel: 24, parcel_tie: 24, pouch: 24, pouch_tie: 24, coins: 30, dummy: 4, rack: 1, gate: 4, waybill: 1, hammer: 1, comb: 3, bogbean: 3, bale: 1, lute: 1, hat: 1, tag: 3, arrow: 230, thick: 4, jav: 60, strawman: 1, hawk: 2, hawk_l: 2, hawk_r: 2, wire: 5, limepot: 3 };
/** what belongs to the trades and to the livelier country. It comes in a file of its own, behind the title (Loose.join) */
const WILD = {
  vein_iron: 5, vein_copper: 4, vein_silver: 3, vein_star: 2, vein_rest: 6, tree_ash: 4, tree_ash_leaf: 4, stump_ash: 6, tree_oak: 3, tree_oak_leaf: 3, stump_oak: 5, tree_yew: 3, tree_yew_leaf: 3, stump_yew: 3, tree_thorn: 3, tree_thorn_leaf: 3, stump_thorn: 3, sorrel: 8, garlic: 8, borage: 6, saffron: 5, cutherb: 10,
  bramble: 1, bramble_leaf: 1, boulder: 1, rubble: 2, log: 1, log_rest: 1, cock: 5, cock_rest: 5, font: 2, post: 3, toll: 1, toll_bell: 1, dolly: 2, camp: 2, paper: 3, mound: 2, hole: 2, crate: 14, pot: 14, sack: 10, dog: 1, dog_head: 1, dog_tail: 1, cat: 1, cat_head: 1, cat_tail: 1, hare: 6, sheep: 9, sheep_head: 9, hen: 16, crow: 10, crow_wing: 20, goose_wing: 4, purse: 2,
  haycart: 1, haywheel: 2, oldhat: 1, pole: 1, dough: 1, pole_posts: 1, mule: 1, mule_fore: 2, mule_hind: 2, mule_shin: 4, mule_head: 1, mule_tail: 1, mule_pack: 1,
  pick: 1, axe: 1, sickle: 1, rod: 1, cane: 10, pasty: 1, bob: 1, pail: 4, pan: 1, find_pick: 1, find_sickle: 1, find_rod: 1, fish_gudgeon: 3, fish_perch: 3, fish_tench: 1, fish_eel: 1, fish_pike: 1, fish_miller: 1, fruit_tie: 60, sprig_tie: 16, billet_tie: 24, lump_tie: 48, jewel_tie: 12,
};
export type WildKind = keyof typeof WILD;
/** what moves in the Upper Fields and in the Undercroft, from their own file. Beetles are put together from parts (app/bugs.ts) */
const FIELDS = {
  mill_sails: 1, mill_door: 2, mill_bar: 1, grille: 1, wheel: 1, ledger: 1, wagon: 1, wagon_bare: 1, wagon_wheel: 4, millwheel: 4, clock: 1,
  bug: 22, bug_head: 22, bug_case_l: 22, bug_case_r: 22, bug_leg: 132, queen: 1, queen_head: 1, queen_case_l: 1, queen_case_r: 1, queen_jaw_l: 1, queen_jaw_r: 1, queen_thigh: 6, queen_shin: 6,
};
/** wire, logs, flowers and footprints in Hartwood, from the file its trees are in */
const WOODS = { cep: 8, fish_trout: 3, snare: 40, snare_shut: 10, rolllog: 36, logpeg: 6, wortclump: 48, thrownet: 4, netover: 4, shorn: 1, signprint: 1, signrub: 1, signbed: 1, signtuft: 1, slot: 60, paw: 60 };
export type LooseKind = keyof typeof LOOSE | WildKind | keyof typeof FIELDS | keyof typeof WOODS;
/** what takes a colour of its own: ribbons, and beetles for the moment they are hit */
const TONED = /_tie$|^bug|^queen/;
export class Loose {
  readonly group = new THREE.Group(); private sets = new Map<string, THREE.InstancedMesh>(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private q2 = new THREE.Quaternion(); private e2 = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  private mat: THREE.Material; private silk: THREE.Material; /** the second file has come */ full = false;
  constructor(sh: Shade, props: Pack, loot: Pack, private leaf: THREE.Material) { this.mat = sh.kit(); this.silk = sh.kit(); for (const [k, n] of Object.entries(LOOSE)) this.add(k, k in loot.meta.props ? loot : props, n); }
  join(p: Pack) { if (this.full) return; for (const [k, n] of Object.entries(WILD)) this.add(k, p, n); this.full = true; }
  /** the third file has come */ fields = false;
  joinFields(p: Pack) { if (this.fields) return; for (const [k, n] of Object.entries(FIELDS)) this.add(k, p, n); this.fields = true; }
  /** and the fourth */ hart = false;
  joinWoods(p: Pack) { if (this.hart) return; for (const [k, n] of Object.entries(WOODS)) this.add(k, p, n); this.hart = true; }
  private add(k: string, from: Pack, n: number) { const tie = TONED.test(k), name = k.endsWith('_tie') && !(k in from.meta.props) ? k.slice(0, -4) : k, im = new THREE.InstancedMesh(propGeo(from, name), k.endsWith('_leaf') ? this.leaf : tie ? this.silk : this.mat, n); if (tie) for (let i = 0; i < n; i++) im.setColorAt(i, this.c.set('#ffffff')); im.instanceMatrix.setUsage(THREE.StreamDrawUsage); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.count = 0; this.sets.set(k, im); this.group.add(im); }
  begin() { for (const s of this.sets.values()) s.count = 0; }
  put(k: LooseKind, x: number, y: number, z: number, ry: number, rx = 0, rz = 0, s = 1, tone?: string, /** leaning over from its foot, towards +z and +x */ lean?: [number, number]) { const im = this.sets.get(k); if (!im || im.count >= im.instanceMatrix.count) return; if (tone && im.instanceColor) { im.setColorAt(im.count, this.c.set(tone)); im.instanceColor.needsUpdate = true; } im.setMatrixAt(im.count++, this.m.compose(this.p.set(x, y, z), lean ? this.q.setFromEuler(this.e2.set(lean[0], 0, lean[1])).multiply(this.q2.setFromEuler(this.e.set(rx, ry, rz))) : this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.setScalar(s))); }
  /** the same with a turn that somebody else has worked out: things in a hand, things that fall */
  hold(k: LooseKind, p: ArrayLike<number>, q: ArrayLike<number>, s: number | [number, number, number] = 1, /** a colour, or how bright */ tone?: string | number) { const im = this.sets.get(k); if (!im || im.count >= im.instanceMatrix.count) return; if (tone && im.instanceColor) { im.setColorAt(im.count, typeof tone === 'number' ? this.c.setRGB(tone, tone, tone) : this.c.set(tone)); im.instanceColor.needsUpdate = true; } im.setMatrixAt(im.count++, this.m.compose(this.p.set(p[0]!, p[1]!, p[2]!), this.q.set(q[0]!, q[1]!, q[2]!, q[3]!), typeof s === 'number' ? this.s.setScalar(s) : this.s.set(s[0], s[1], s[2]))); }
  end() { this.fresh = true; for (const s of this.sets.values()) { s.visible = s.count > 0; s.instanceMatrix.needsUpdate = true; } }
  private view = new THREE.Frustum(); /** for pictures from a camera of one's own: leave everything in */ whole = false; private fresh = false;
  /** Takes out what stands outside the picture. Right before drawing, when the camera has its final place, or things would be missing for a moment after a cut. A few metres are left on, because shadows reach in from the side */
  trim(cam: THREE.PerspectiveCamera) {
    if (this.whole || !this.fresh) return; this.fresh = false; const F = this.view.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
    for (const [k, s] of this.sets) { if (!s.count) continue; const M = s.instanceMatrix.array as Float32Array, C = s.instanceColor?.array as Float32Array | undefined, r = k.startsWith('tree') ? 14 : 5; let n = 0;
      for (let i = 0; i < s.count; i++) { const o = i * 16; let on = true; for (let j = 0; on && j < 4; j++) { const q = F[j]!, d = q.normal; on = d.x * M[o + 12]! + d.y * M[o + 13]! + d.z * M[o + 14]! + q.constant > -r; } if (!on) continue; if (n !== i) { M.copyWithin(n * 16, o, o + 16); if (C) { C.copyWithin(n * 3, i * 3, i * 3 + 3); s.instanceColor!.needsUpdate = true; } } n++; }
      s.count = n; s.visible = n > 0; }
  }
  static readonly kinds = [...Object.keys(LOOSE), ...Object.keys(WILD), ...Object.keys(FIELDS), ...Object.keys(WOODS)] as LooseKind[];
}

/** The sun's shadow map is made here and not by the renderer, so that plants can look things up in it too. */
function shadowFor(sh: Shade, sun: THREE.DirectionalLight, size: number) {
  const depth = new THREE.DepthTexture(size, size), map = new THREE.RenderTarget(size, size); depth.name = 'SunShadow'; depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter; map.depthTexture = depth;
  const node = new (THREE as any).ShadowNode(sun, sun.shadow); node.setupRenderTarget = () => ({ shadowMap: map, depthTexture: depth }); (sun.shadow as any).shadowNode = node; const { float, lightShadowMatrix, texture, vec2, vec4 } = T;
  sh.shadowAt = (p) => { const c = lightShadowMatrix(sun).mul(vec4(p.add(sh.U.sunDir.mul(0.06)), 1)).xyz.toVar(), uv = vec2(c.x, c.y.oneMinus()).toVar(), z = c.z.sub(0.0004), q = 0.9 / size, at = (x: number, y: number) => texture(depth, uv.add(vec2(x, y))).compare(z); return uv.x.min(uv.y).min(uv.x.oneMinus()).min(uv.y.oneMinus()).lessThan(0).select(float(1), at(-q, -q).add(at(q, -q)).add(at(-q, q)).add(at(q, q)).mul(0.25)); };
}

type Built = { id: LandId; group: THREE.Group; flora: Flora | null; /** a high forest, and the light that falls through it */ trees: Trees | null; beams: THREE.Mesh | null; still: THREE.Group; /** what may be swapped for its ruin */ swap: Record<string, THREE.Object3D>; /** how high the houses are, and the trees */ roofs: Cover; crowns: Cover; land: THREE.Group | null; pond: THREE.Mesh | null; fresh: boolean };
/** out and inside follow the clock, the other two never change */
export type Mood = 'out' | 'inside' | 'noon' | 'evening';
export function buildWorld(sh: Shade, P: { flora: Pack; props: Pack; loot: Pack }, q: Quality) {
  /** every prop there is, whichever file it came in */
  const all: Pack = { meta: { props: { ...P.props.meta.props } }, get: (k) => (from[k.slice(0, k.lastIndexOf('.'))] ?? P.props).get(k) }, from: Record<string, Pack> = {}, more = (p: Pack) => { for (const k of Object.keys(p.meta.props)) { all.meta.props[k] = p.meta.props[k]; from[k] = p; } };
  /** what grows in a wood comes in a file of its own */ let extra: Pack | null = null; const plants = (p: Pack) => { extra = p; }, herbs = (): Pack => { const x = extra; return x ? { meta: { plants: [...P.flora.meta.plants, ...x.meta.plants] }, get: (k) => (x.meta.plants.includes(k.slice(0, k.lastIndexOf('.'))) ? x : P.flora).get(k) } : P.flora; };
  const scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#ffd49a', 5.2), hemi = new THREE.HemisphereLight('#a9cbff', '#8f8c4e', 1.15), fill = new THREE.DirectionalLight('#dfe8ff', 0.95); fill.position.set(3, 14, 12);
  /* lamps by the road are the same as in town, but the town's file comes later */ for (const k of ['lamp', 'brazier']) { all.meta.props[k] = P.loot.meta.props[k]; from[k] = P.loot; }
  sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 110; c.layers.enable(SHADE); /* what only throws a shadow and is never seen itself */ sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.2; (sun.shadow as any).filterNode = softEdge(q.shadow); shadowFor(sh, sun, q.shadow); scene.add(sun, sun.target, hemi, fill);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), sh.sky()); sky.frustumCulled = false; sky.renderOrder = 3; /* last: from above you hardly ever see it */ const mats: Mats = { kit: sh.kit(), house: sh.kit(false, true), room: sh.kit(false, false, true), vault: sh.kit(false, true, true), flag: sh.kit(true), leaf: sh.leaf(), water: sh.water(), ground: new Map() }, lands = new Map<LandId, Built>(), loose = new Loose(sh, P.props, P.loot, mats.leaf); let now!: Built; scene.add(sky, loose.group);
  /** show the region the rules are in. The first time it is built, which takes a moment: do it behind a dark screen */
  const visit = (x: number, z: number) => { sh.U.green.value = land.open ? 1 : 0;
    let b = lands.get(land.id); if (!b) { const group = new THREE.Group(), out = land.inside, trees = land.trees ? new Trees(sh, all, land, mats.leaf) : null, beams = land.open ? shafts(sh, land) : null, flora = out ? null : new Flora(sh, land.open ? herbs() : P.flora, land.id, q.density, x, z, q.fine), { still, roofs, crowns, swap } = props(mats, all), ground = out ? null : terrain(sh, mats.ground), pond = land.pond ? water(mats.water, land.pond) : null; for (const o of [ground, pond, flora?.group, still, trees?.group, beams]) if (o) group.add(o); for (const o of [...pave(mats.kit).children]) still.add(o); scene.add(group); lands.set(land.id, (b = { id: land.id, group, flora, trees, beams, still, swap, roofs, crowns, land: ground, pond, fresh: true })); }
    for (const o of lands.values()) o.group.visible = o === b; now = b; sky.visible = !land.inside; scene.background = land.inside ? DUSK : null; sh.setLamps(land.inside && !land.deep ? land.lamps ?? [] : []); return b;
  };
  const R = new THREE.Vector3(), Up = new THREE.Vector3(), t = new THREE.Vector3(); const axes = () => { R.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(); Up.crossVectors(SUN_DIR, R).normalize(); }; axes(); const tex = 52 / q.shadow;
  /** tell the plants about the lamps. `up` stands in for the painted sky on open ground */
  const lamps = () => { const L = sh.U.lamp, put = (u: { value: THREE.Vector3 }, c: THREE.Color, k: number) => u.value.set(c.r, c.g, c.b).multiplyScalar(k); put(L.sun as any, sun.color, sun.intensity); put(L.fill as any, fill.color, fill.intensity); (L.fillDir.value as THREE.Vector3).copy(fill.position).normalize(); put(L.sky as any, hemi.color, hemi.intensity); put(L.earth as any, hemi.groundColor, hemi.intensity); }; lamps();
  /** the light between two rows of the sky's table, or all of one */
  const ca = new THREE.Color(), cb = new THREE.Color(), blend = (out: THREE.Color, a: string, b: string, t: number) => out.copy(ca.set(a)).lerp(cb.set(b), t);
  const light = (a: Sky, b: Sky, t: number, dir: V3) => {
    const U = sh.U, n = (k: 'sunK' | 'skyK' | 'fillK' | 'discK' | 'env' | 'cloud' | 'night') => a[k] + (b[k] - a[k]) * t, v = (u: { value: unknown }, k: 'hor' | 'mid' | 'top' | 'dim') => (u.value as THREE.Vector3).set(a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t, a[k][2] + (b[k][2] - a[k][2]) * t);
    SUN_DIR.set(...dir).normalize(); U.sunDir.value.copy(SUN_DIR); axes(); blend(sun.color, a.sun, b.sun, t); sun.intensity = n('sunK'); blend(hemi.color, a.sky, b.sky, t); hemi.intensity = n('skyK'); blend(hemi.groundColor, a.earth, b.earth, t); blend(fill.color, a.fill, b.fill, t); fill.intensity = n('fillK');
    blend(U.fogC.value as THREE.Color, a.fog, b.fog, t); blend(U.fogS.value as THREE.Color, a.glow, b.glow, t); blend(U.sun.value as THREE.Color, a.disc, b.disc, t).multiplyScalar(n('discK')); v(U.hor, 'hor'); v(U.mid, 'mid'); v(U.top, 'top'); v(U.dim, 'dim'); U.cloud.value = n('cloud'); U.night.value = n('night'); scene.environmentIntensity = n('env'); (U.up.value as THREE.Vector3).set(0.1, 0.11, 0.13).multiply(U.dim.value as THREE.Vector3); lamps();
  };
  /** something is gone for good: show what is left of it */
  const ruin = (k: string, on: boolean) => { const a = now.swap[k], b = now.swap[AFTER[k]!]; if (a && b) { a.visible = !on; b.visible = on; } };
  /** one single thing, by its own name */
  const show = (k: string, on: boolean) => { const a = now.swap[k]; if (a) a.visible = on; };
  let feel: Mood = 'noon', hour = 13; const NIGHTS: Glow[] = [], much: number[] = [];
  /** what the clock says. Outside the sun moves, in a room the windows go dark and the lamps take over */
  const clock = (h: number) => {
    hour = h; const i = Math.max(1, SKIES.findIndex(([q]) => q >= h)), [h0, a] = SKIES[i - 1]!, [h1, b] = SKIES[i]!, t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0))), s = t * t * (3 - 2 * t);
    if (feel === 'inside' && land.deep) { const D = land.id === 'sett' ? DEN : CELLAR; light(D, D, 0, [0.3, 0.9, 0.42]); sh.U.burn.value = 1; } else if (feel === 'inside') { light(ROOM[0], ROOM[1], a.night + (b.night - a.night) * s, [0.34, 0.86, 0.52]); sh.U.burn.value = 1 + 0.25 * sh.U.night.value; } else if (feel === 'out') { light(a, b, s, sunAt(h, land.sun?.[2] ?? NOON[2])); sh.U.burn.value = sh.U.night.value; }
  };
  /** how the light is meant. The title and making a character live in the evening, pages at noon */
  const mood = (m: Mood) => { feel = m; if (m === 'noon') light(PAGE, PAGE, 0, land.sun ?? NOON); else if (m === 'evening') light(TITLE, TITLE, 0, EVE); else { clock(hour); return; } sh.U.burn.value = 0; };
  /** After dark: a small warm light goes with the hero, and the nearest lamps shine on what is around them. Each fades before another takes its place */
  const glows = (x: number, y: number, z: number) => {
    if ((feel !== 'out' && !(feel === 'inside' && land.deep)) || sh.U.burn.value < 0.004) return; const all = (land.lamps ?? []).map((l) => [l, hyp(l[0] - x, l[2] - z)] as const).sort((p, q) => p[1] - q[1]), n = LAMPS - 1, last = all[n]?.[1] ?? 1e9; NIGHTS.length = much.length = 0; NIGHTS.push(land.deep ? [x, y + 2.4, z + 0.4, 8.5, '#ffcf98', 6.5] : [x, y + 2.2, z, 10, '#ffc384', 7]); much.push(1); for (const [l, d] of all.slice(0, n)) { NIGHTS.push(l); much.push(Math.min(1, Math.max(0, (last - d) / 3))); } sh.setLamps(NIGHTS, much);
  };
  /** keep the shadow window on the action, snapped to whole texels so edges never crawl */
  const follow = (p: THREE.Vector3) => { t.copy(p); const a = Math.round(t.dot(R) / tex) * tex, b = Math.round(t.dot(Up) / tex) * tex, d = t.dot(SUN_DIR); t.set(0, 0, 0).addScaledVector(R, a).addScaledVector(Up, b).addScaledVector(SUN_DIR, d); sun.target.position.copy(t); sun.position.copy(t).addScaledVector(SUN_DIR, 55); };
  const evening = (on: boolean) => mood(on ? 'evening' : 'noon');
  const makeProp = (k: string) => { const m = new THREE.Mesh(propGeo(P.props, k), sh.kit(k === 'banner')); m.castShadow = m.receiveShadow = true; return m; };
  /** draw one of every surface, wherever it is, so that nothing has to be set up later in the middle of a fight */
  const warm = (on: boolean) => { const seen = new Set<string>(); for (const g of [now.land, now.still]) for (const m of (g?.children ?? []) as THREE.Mesh[]) { /* the same surface makes another program when it stands alone, or takes no shadows */ const k = `${(m.material as THREE.Material).id} ${m.receiveShadow} ${(m as any).isInstancedMesh ?? false} ${Object.keys(m.geometry.attributes)}`; if (!on) m.frustumCulled = true; else if (!seen.has(k)) { seen.add(k); m.frustumCulled = false; } } now.flora?.warm(on); now.fresh = false; };
  return { scene, /** the shapes of everything that grows */ plants: P.flora, sun, sky, loose, follow, makeProp, evening, mood, clock, glows, ruin, show, plantsToo: plants, /** 0 by day, 1 at night */ get dark() { return sh.U.night.value; }, get feel() { return feel; }, warm, visit, more, get now() { return now; }, get flora() { return now.flora; }, /** for photographs from above: no tall trees, no shafts of light */ clear() { now.trees?.low(); if (now.beams) now.beams.visible = false; } };
}
