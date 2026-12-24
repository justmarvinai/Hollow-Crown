/** Builds The Field from its description: ground, water, walls, sky and light. */
import * as THREE from 'three/webgpu';
import { barley, BOUNDS, height, pondD, PROPS, WATER, wornD } from '../sim/field';
import { ss } from '../sim/math';
import { attr, type Pack } from './assets';
import { Flora } from './flora';
import { airborne } from './post';
import { softEdge, SUN_DIR, type Shade } from './shade';

const NOON: [number, number, number] = [-0.74, 0.6, -0.32], EVE: [number, number, number] = [-0.86, 0.3, 0.42];
export type Quality = { density: number; shadow: number; samples: number; ao: boolean; bloom: boolean; dpr: number };

function terrain(sh: Shade) {
  type R = [number, number, number, number]; const mat = sh.ground(), out = new THREE.Group();
  const grid = ([x0, x1, z0, z1]: R, step: number, tile: number, hole?: R) => {
    const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, w = nx + 2, H = new Float32Array(w * (nz + 2)); for (let j = -1; j <= nz; j++) for (let i = -1; i <= nx; i++) H[(j + 1) * w + i + 1] = height(x0 + i * step, z0 + j * step);
    const P = new Float32Array(nx * nz * 3), G = new Float32Array(nx * nz * 4), N = new Float32Array(nx * nz * 3), tiles = new Map<number, number[]>(), inner = step < 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = x0 + i * step, z = z0 + j * step, q = (j + 1) * w + i + 1, a = H[q - 1]! - H[q + 1]!, b = H[q - w]! - H[q + w]!, l = Math.hypot(a, 2 * step, b); P.set([x, H[q]!, z], k * 3); N.set([a / l, (2 * step) / l, b / l], k * 3); let worn = wornD(x, z); if (inner && x > -40 && x < -8 && z > 20 && z < 46) { const d = pondD(x, z); if (d < 1.4) worn = Math.min(worn, 0.35 + Math.max(0, d) * 0.9); }
      G.set([0, worn, inner ? barley(x, z) : 0, ss(66, 100, Math.hypot(x - 2, z * 1.1))], k * 4);
      if (i < nx - 1 && j < nz - 1) { const cx = x + step / 2, cz = z + step / 2; if (!hole || cx < hole[0] || cx > hole[1] || cz < hole[2] || cz > hole[3]) { const t = Math.floor((cx - x0) / tile) * 1000 + Math.floor((cz - z0) / tile); let I = tiles.get(t); if (!I) tiles.set(t, (I = [])); I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); } }
    }
    const ap = attr(P, 3), an = attr(N, 3), ag = attr(G, 4); for (const I of tiles.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', ap); g.setAttribute('normal', an); g.setAttribute('aG', ag); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); const b = new THREE.Box3(), v = new THREE.Vector3(); for (const i of I) b.expandByPoint(v.fromArray(P, i * 3)); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; if (!inner) m.position.y = -0.02; out.add(m); }
  };
  const H: R = [-80, 84, -68, 64]; grid(H, 0.5, 21); grid([-480, 488, -484, 320], 8, 170, [-80, 84, -68, 60]); return out;
}

function water(sh: Shade) {
  const x0 = -39, x1 = -10, z0 = 22.5, z1 = 43.5, s = 0.5, nx = (x1 - x0) / s + 1, nz = (z1 - z0) / s + 1, P = new Float32Array(nx * nz * 3), D = new Float32Array(nx * nz), I: number[] = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = x0 + i * s, z = z0 + j * s; P.set([x, WATER, z], k * 3); D[k] = WATER - height(x, z); if (i < nx - 1 && j < nz - 1) I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const J: number[] = []; for (let i = 0; i < I.length; i += 3) if (Math.max(D[I[i]!]!, D[I[i + 1]!]!, D[I[i + 2]!]!) > -0.12) J.push(I[i]!, I[i + 1]!, I[i + 2]!); const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(Float32Array.from({ length: nx * nz * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aDepth', attr(D, 1)); g.setIndex(J); const m = new THREE.Mesh(g, sh.water()); m.renderOrder = 1; return m;
}

// ---------- walls, trees, props ----------
export function propGeo(pack: Pack, k: string) {
  const { lo, hi } = pack.meta.props[k] as { lo: number[]; hi: number[] }, a = pack.get(k + '.pos'), b = pack.get(k + '.nor'), n = a.length / 4, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = lo[j]! + (a[i * 4 + j]! / 65535) * (hi[j]! - lo[j]!); N[i * 3 + j] = b[i * 4 + j]! / 127; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(N, 3)); g.setAttribute('aCol', attr(pack.get(k + '.col'), 4, true)); g.setAttribute('aMat', attr(pack.get(k + '.mat'), 4, true)); if (k.endsWith('_leaf')) g.setAttribute('uv', attr(pack.get(k + '.uv'), 2, true)); g.setIndex(attr(pack.get(k + '.idx'), 1)); return g;
}
function props(sh: Shade, pack: Pack) {
  const out = new THREE.Group(), kit = sh.kit(), flag = sh.kit(true), leaf = sh.leaf(), by = new Map<string, THREE.Matrix4[]>(), geo = new Map<string, THREE.BufferGeometry>(); const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const p of PROPS) for (const k of [p.k, p.k + '_leaf']) if (pack.meta.props[k]) { const s = p.s ?? 1, wall = /wall|fence/.test(p.k), y = p.k === 'jetty' ? WATER + 0.28 : height(p.x, p.z) - (wall ? 0.05 : /barn/.test(p.k) ? 0.1 : 0.02) + (p.y ?? 0), key = `${k}|${Math.floor(p.x / 26)}|${Math.floor(p.z / 26)}`; (by.get(key) ?? by.set(key, []).get(key)!).push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, y, p.z), q.setFromAxisAngle(up, p.ry).clone(), wall ? new THREE.Vector3(s, 1, 1) : new THREE.Vector3(s, s, s))); }
  for (const [key, ms] of by) { // grouped by area, so what is off screen costs nothing
    const k = key.split('|')[0]!, isLeaf = k.endsWith('_leaf'), far = /castle|windmill/.test(k); let g = geo.get(k); if (!g) geo.set(k, (g = propGeo(pack, k))); const im = new THREE.InstancedMesh(g, isLeaf ? leaf : k === 'banner' ? flag : kit, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.castShadow = !far && !/flag/.test(k); im.receiveShadow = !far; out.add(im);
  }
  return out;
}

/** things that move, open or get picked up. The ribbons of finds (…_tie) take a colour of their own */
const LOOSE = { barrel: 32, hive: 12, goose: 6, chest: 6, chest_lid: 6, bundle: 40, bundle_tie: 40, parcel: 24, parcel_tie: 24, pouch: 24, pouch_tie: 24, coins: 30, dummy: 4, rack: 1, gate: 4 };
export type LooseKind = keyof typeof LOOSE;
export class Loose {
  readonly group = new THREE.Group(); private sets = new Map<string, THREE.InstancedMesh>(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private q2 = new THREE.Quaternion(); private e2 = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  constructor(sh: Shade, props: Pack, loot: Pack) { const mat = sh.kit(), silk = sh.kit(); for (const [k, n] of Object.entries(LOOSE)) { const tie = k.endsWith('_tie'), im = new THREE.InstancedMesh(propGeo(k in loot.meta.props ? loot : props, k), tie ? silk : mat, n); if (tie) for (let i = 0; i < n; i++) im.setColorAt(i, this.c.set('#ffffff')); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.count = 0; this.sets.set(k, im); this.group.add(im); } }
  begin() { for (const s of this.sets.values()) s.count = 0; }
  put(k: LooseKind, x: number, y: number, z: number, ry: number, rx = 0, rz = 0, s = 1, tone?: string, /** leaning over from its foot, towards +z and +x */ lean?: [number, number]) { const im = this.sets.get(k)!; if (im.count >= im.instanceMatrix.count) return; if (tone && im.instanceColor) { im.setColorAt(im.count, this.c.set(tone)); im.instanceColor.needsUpdate = true; } im.setMatrixAt(im.count++, this.m.compose(this.p.set(x, y, z), lean ? this.q.setFromEuler(this.e2.set(lean[0], 0, lean[1])).multiply(this.q2.setFromEuler(this.e.set(rx, ry, rz))) : this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.setScalar(s))); }
  end() { for (const s of this.sets.values()) { s.visible = s.count > 0; s.instanceMatrix.needsUpdate = true; } }
  static readonly kinds = Object.keys(LOOSE) as LooseKind[];
}

export function buildWorld(sh: Shade, P: { flora: Pack; props: Pack; loot: Pack }, q: Quality, at: [number, number]) {
  const scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#ffd49a', 5.2), hemi = new THREE.HemisphereLight('#a9cbff', '#8f8c4e', 1.15), fill = new THREE.DirectionalLight('#dfe8ff', 0.95); fill.position.set(3, 14, 12);
  sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 110; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.2; (sun.shadow as any).filterNode = softEdge(q.shadow); scene.add(sun, sun.target, hemi, fill);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), sh.sky()); sky.frustumCulled = false; sky.renderOrder = -1; const flora = new Flora(sh, P.flora, q.density, at[0], at[1]), loose = new Loose(sh, P.props, P.loot), pond = water(sh), still = props(sh, P.props); if (q.ao) airborne(pond); scene.add(sky, terrain(sh), pond, flora.group, still, loose.group);
  const R = new THREE.Vector3(), Up = new THREE.Vector3(), t = new THREE.Vector3(); const axes = () => { R.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(); Up.crossVectors(SUN_DIR, R).normalize(); }; axes(); const tex = 52 / q.shadow;
  /** noon for playing, a low warm sun for the title and for making a character */
  const evening = (on: boolean) => { const U = sh.U; SUN_DIR.set(...(on ? EVE : NOON)).normalize(); U.sunDir.value.copy(SUN_DIR); axes(); U.eve.value = on ? 1 : 0; (U.sun.value as THREE.Color).set(on ? '#ffb469' : '#ffd8a2'); (U.fogC.value as THREE.Color).set(on ? '#d9b3a4' : '#b4cdea'); (U.fogS.value as THREE.Color).set(on ? '#ffbe7a' : '#ffe2b4'); sun.color.set(on ? '#ffae62' : '#ffd49a'); sun.intensity = on ? 5.6 : 5.2; hemi.color.set(on ? '#c3b2d8' : '#a9cbff'); hemi.intensity = on ? 1.05 : 1.15; fill.color.set(on ? '#ffd9b8' : '#dfe8ff'); fill.intensity = on ? 1.1 : 0.95; };
  /** keep the shadow window on the action, snapped to whole texels so edges never crawl */
  const follow = (p: THREE.Vector3) => { t.copy(p); const a = Math.round(t.dot(R) / tex) * tex, b = Math.round(t.dot(Up) / tex) * tex, d = t.dot(SUN_DIR); t.set(0, 0, 0).addScaledVector(R, a).addScaledVector(Up, b).addScaledVector(SUN_DIR, d); sun.target.position.copy(t); sun.position.copy(t).addScaledVector(SUN_DIR, 55); };
  const makeProp = (k: string) => { const m = new THREE.Mesh(propGeo(P.props, k), sh.kit(k === 'banner')); m.castShadow = m.receiveShadow = true; return m; };
  return { scene, sun, sky, flora, loose, still, pond, follow, makeProp, evening };
}
void BOUNDS;
