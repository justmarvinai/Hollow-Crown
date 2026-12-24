/** Builds The Field from its description: ground, plants, walls, sky and light. */
import * as THREE from 'three/webgpu';
import { barley, height, PROPS, wornD, wort } from '../sim/field';
import { fbm, rng, ss } from '../sim/math';
import { attr, type Pack } from './assets';
import { SUN_DIR, type Shade } from './shade';

export type Quality = { density: number; shadow: number; samples: number; ao: boolean; bloom: boolean; dpr: number };
const SOLID_FREE: [number, number, number][] = PROPS.filter((p) => /oak|shrine|cart|stook|rock|scarecrow|gate/.test(p.k)).map((p) => [p.x, p.z, (/oak/.test(p.k) ? 0.7 : /gate|cart/.test(p.k) ? 0 : 0.5) * (p.s ?? 1)]);

function terrain(sh: Shade) {
  const near = (x: number) => x; const grid = (x0: number, x1: number, z0: number, z1: number, step: number, hole?: [number, number, number, number]) => {
    const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, P = new Float32Array(nx * nz * 3), G = new Float32Array(nx * nz * 4), N = new Float32Array(nx * nz * 3), I: number[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = near(x0 + i * step), z = z0 + j * step, h = height(x, z), e = 0.35 * Math.max(1, step / 2); P.set([x, h, z], k * 3); const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = Math.hypot(a, 2 * e, b); N.set([a / l, (2 * e) / l, b / l], k * 3);
      G.set([0, wornD(x, z), barley(x, z), ss(48, 80, Math.hypot(x * 0.8, z))], k * 4);
      if (i < nx - 1 && j < nz - 1) { const cx = x + step / 2, cz = z + step / 2; if (!hole || cx < hole[0] || cx > hole[1] || cz < hole[2] || cz > hole[3]) I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(N, 3)); g.setAttribute('aG', attr(G, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); return g;
  };
  const mat = sh.ground(), out = new THREE.Group(); const H: [number, number, number, number] = [-48, 64, -48, 40]; const a = new THREE.Mesh(grid(H[0], H[1], H[2], H[3], 0.5), mat), b = new THREE.Mesh(grid(-480, 480, -480, 320, 8, H), mat); b.position.y = -0.02; a.receiveShadow = b.receiveShadow = true; out.add(a, b); return out;
}

// ---------- plants ----------
type Batch = { kind: 'grass' | 'flower' | 'barley' | 'wort'; mesh: THREE.Mesh; pos: Float32Array; vars: Float32Array; chunks: Map<number, [number, number]>; ip: THREE.InstancedBufferAttribute; iv: THREE.InstancedBufferAttribute; key: string };
const CH = 6, ORG = -60;                                // chunk size, map origin
const chunkOf = (x: number, z: number) => Math.floor((x - ORG) / CH) * 64 + Math.floor((z - ORG) / CH);

export class Flora {
  group = new THREE.Group(); private batches: Batch[] = []; private last = ''; private boxes = new Map<number, THREE.Box3>(); drawn = 0;
  constructor(private sh: Shade, private pack: Pack, private density: number) { this.plant(); }
  private plant() {
    const r = rng(7), put: Record<string, number[][]> = {}, d = this.density; const add = (k: string, x: number, z: number, w: number, h: number, dry: number, sh = 1) => (put[k] ||= []).push([x, height(x, z) - 0.01, z, r() * 6.283, w, h, dry, sh]);
    const free = (x: number, z: number, m = 0) => SOLID_FREE.every(([a, b, q]) => (x - a) ** 2 + (z - b) ** 2 > (q + m) ** 2);
    const patch = (x: number, z: number, f: number, o: number) => fbm(x * f + o, z * f + o * 1.7, 3);
    const X0 = -44, X1 = 34, Z0 = -40, Z1 = 32, inner = (x: number, z: number) => x > -33 && x < 19 && z > -23 && z < 23; const area = (X1 - X0) * (Z1 - Z0);
    const scatter = (n: number, f: (x: number, z: number) => void) => { const k = Math.round((n * area) / 1); for (let i = 0; i < k; i++) f(X0 + r() * (X1 - X0), Z0 + r() * (Z1 - Z0)); };
    scatter(24 * d, (x, z) => { // lawn, thinning toward the road
      const w = wornD(x, z), b = barley(x, z); if (b > 0.4 || (!inner(x, z) && r() < 0.35)) return; const e = ss(0.85, 2.0, w + (patch(x, z, 0.4, 3) - 0.5) * 2.2); if (r() > e * (0.55 + 0.6 * patch(x, z, 0.16, 11))) return; const p = patch(x, z, 0.09, 5), s = 0.75 + 0.55 * r();
      add(r() < 0.5 ? 'turf0' : 'turf1', x, z, s * 1.25, s * (0.6 + 0.85 * e) * (0.75 + 1.0 * p), (patch(x, z, 0.12, 31) - 0.52) * 0.9);
    });
    scatter(11 * d, (x, z) => { // long grass in drifts and against anything solid
      const w = wornD(x, z), b = barley(x, z); if (b > 0.25 || w < 1.7) return; const p = patch(x, z, 0.13, 17), near = SOLID_FREE.some(([a, c, q]) => { const m = Math.hypot(x - a, z - c); return m > q && m < q + 0.75; }) || z < -19.4 || z > 19.6 || x < -29 || (x > 15.4 && x < 17.2 && Math.abs(z + 1) > 7); if (!near && r() > ss(0.44, 0.6, p) * 0.9) return; if (!free(x, z, 0.1)) return;
      const s = 0.8 + 0.5 * r(); add(r() < 0.74 ? 'tall0' : 'tall1', x, z, s * 1.2, s * (near ? 0.95 : 0.65 + 0.55 * p), (patch(x, z, 0.12, 31) - 0.45) * 0.8);
    });
    scatter(1.1 * d, (x, z) => { if (barley(x, z) > 0.2 || wornD(x, z) < 1.1 || patch(x, z, 0.3, 41) < 0.52) return; const s = 0.8 + 0.6 * r(); add('broad0', x, z, s, s, -0.1); });
    // flowers grow in drifts, never evenly
    const drift = (k: string, n: number, f: number, o: number, lo: number, hi: number, min: number, s0 = 1, ok: (x: number, z: number) => number = () => 1) => scatter(n * Math.sqrt(d), (x, z) => { const w = wornD(x, z); if (w < min || barley(x, z) > 0.3 || wort(x, z) > 0.35) return; if (r() > ss(lo, hi, patch(x, z, f, o)) * ok(x, z) || !free(x, z, 0.15)) return; const s = s0 * (0.78 + 0.45 * r()); add(k + (r() < 0.5 ? 0 : 1), x, z, s, s, 0, 0.92 + 0.16 * r()); });
    drift('corn', 6.5, 0.1, 60, 0.47, 0.6, 1.5, 1.5, (x) => ss(12, -4, x) * 0.85 + 0.15); drift('daisy', 6, 0.13, 80, 0.5, 0.62, 1.35, 1.45); drift('butter', 3.4, 0.12, 97, 0.48, 0.64, 1.3, 1.5); drift('parsley', 1.0, 0.1, 120, 0.5, 0.66, 2.3, 1.05); drift('clary', 2.6, 0.12, 140, 0.53, 0.66, 2.0, 1.4);
    drift('poppy', 6.5, 0.15, 160, 0.42, 0.6, 1.5, 1.5, (x) => ss(3, 15, x) * 0.9 + 0.1);
    scatter(2.4 * d, (x, z) => { const w = wort(x, z); if (w < 0.2 || r() > w * 0.8 || wornD(x, z) < 0.7 || !free(x, z, 0.2)) return; const s = 1.35 * (0.8 + 0.5 * r()); add('wort' + (r() < 0.5 ? 0 : 1), x, z, s, s, 0); });
    // barley stands in drilled rows
    const step = 0.29 / Math.sqrt(Math.min(1, d)); for (let x = 14.4; x < 46; x += step) for (let z = -34; z < 32; z += step) { const px = x + (r() - 0.5) * 0.12, pz = z + (r() - 0.5) * 0.16; if (r() > barley(px, pz)) continue; if (Math.hypot(px - 23.5, pz + 5.5) < 0.5) continue; const h = (0.92 + 0.2 * patch(px, pz, 0.2, 200)) * (0.9 + 0.2 * r()); add('barley' + Math.floor(r() * 3), px, pz, 0.95 + 0.3 * r(), h, 0, 0.88 + 0.24 * r()); }
    for (const [k, list] of Object.entries(put)) this.batch(k, list);
  }
  private batch(k: string, list: number[][]) {
    const kind = /turf|tall|broad/.test(k) ? 'grass' : /barley/.test(k) ? 'barley' : /wort/.test(k) ? 'wort' : 'flower'; list.sort((a, b) => chunkOf(a[0]!, a[2]!) - chunkOf(b[0]!, b[2]!)); const n = list.length, pos = new Float32Array(n * 4), vars = new Float32Array(n * 4), chunks = new Map<number, [number, number]>();
    list.forEach((q, i) => { pos.set(q.slice(0, 4), i * 4); vars.set(q.slice(4), i * 4); const c = chunkOf(q[0]!, q[2]!), e = chunks.get(c); if (e) e[1] = i + 1; else chunks.set(c, [i, i + 1]); if (!this.boxes.has(c)) { const cx = Math.floor(c / 64) * CH + ORG, cz = (c % 64) * CH + ORG; this.boxes.set(c, new THREE.Box3(new THREE.Vector3(cx - 0.4, -2, cz - 0.4), new THREE.Vector3(cx + CH + 0.4, 3.2, cz + CH + 0.4))); } });
    const P = this.pack, g = new THREE.InstancedBufferGeometry(), nor = P.get(k + '.nor'); g.setAttribute('position', attr(P.get(k + '.pos'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: (nor.length / 4) * 3 }, (_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]! / 127), 3)); g.setAttribute('aCol', attr(P.get(k + '.col'), 4, true)); g.setIndex(attr(P.get(k + '.idx'), 1));
    const ip = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iv = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); ip.setUsage(THREE.DynamicDrawUsage); iv.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', ip); g.setAttribute('iVar', iv); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, (this.mats[kind] ||= this.sh.flora(kind))); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = kind === 'barley'; this.group.add(mesh); this.batches.push({ kind, mesh, pos, vars, chunks, ip, iv, key: '' });
  }
  private mats: Partial<Record<Batch['kind'], THREE.Material>> = {};
  private fr = new THREE.Frustum(); private pm = new THREE.Matrix4();
  /** refill instance buffers only when the set of visible chunks changes */
  update(cam: THREE.PerspectiveCamera, far = 46) {
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); const vis: number[] = []; const p = cam.position;
    for (const [c, b] of this.boxes) if (this.fr.intersectsBox(b) && b.distanceToPoint(p) < far) vis.push(c); const key = vis.join(); if (key === this.last) return; this.last = key; this.drawn = 0;
    for (const b of this.batches) {
      let n = 0; const runs: [number, number][] = []; for (const c of vis) { const e = b.chunks.get(c); if (e) runs.push(e); } const k = runs.join('|'); if (k === b.key) { this.drawn += (b.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount; continue; } b.key = k;
      for (const [s, e] of runs) { (b.ip.array as Float32Array).set(b.pos.subarray(s * 4, e * 4), n * 4); (b.iv.array as Float32Array).set(b.vars.subarray(s * 4, e * 4), n * 4); n += e - s; }
      b.ip.clearUpdateRanges(); b.iv.clearUpdateRanges(); b.ip.addUpdateRange(0, n * 4); b.iv.addUpdateRange(0, n * 4); b.ip.needsUpdate = b.iv.needsUpdate = true; (b.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n; b.mesh.visible = n > 0; this.drawn += n;
    }
  }
}

// ---------- walls, trees, props ----------
function propGeo(pack: Pack, k: string) {
  const { lo, hi } = pack.meta.props[k] as { lo: number[]; hi: number[] }, a = pack.get(k + '.pos'), b = pack.get(k + '.nor'), n = a.length / 4, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = lo[j]! + (a[i * 4 + j]! / 65535) * (hi[j]! - lo[j]!); N[i * 3 + j] = b[i * 4 + j]! / 127; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(N, 3)); g.setAttribute('aCol', attr(pack.get(k + '.col'), 4, true)); g.setAttribute('aMat', attr(pack.get(k + '.mat'), 4, true)); if (k.endsWith('_leaf')) g.setAttribute('uv', attr(pack.get(k + '.uv'), 2, true)); g.setIndex(attr(pack.get(k + '.idx'), 1)); return g;
}
function props(sh: Shade, pack: Pack) {
  const out = new THREE.Group(), kit = sh.kit(), flag = sh.kit(true), leaf = sh.leaf(), by = new Map<string, THREE.Matrix4[]>(); const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const p of PROPS) for (const k of [p.k, p.k + '_leaf']) if (pack.meta.props[k]) { const s = p.s ?? 1, wall = /wall|fence/.test(p.k); (by.get(k) ?? by.set(k, []).get(k)!).push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, height(p.x, p.z) - (wall ? 0.05 : 0.02) + (p.y ?? 0), p.z), q.setFromAxisAngle(up, p.ry).clone(), wall ? new THREE.Vector3(s, 1, 1) : new THREE.Vector3(s, s, s))); }
  for (const [k, ms] of by) {
    const g = propGeo(pack, k), isLeaf = k.endsWith('_leaf');
    const isFar = /castle|windmill|cottage/.test(k); const nearM = ms.filter((m) => Math.hypot(m.elements[12]!, m.elements[14]!) < 44), farM = ms.filter((m) => Math.hypot(m.elements[12]!, m.elements[14]!) >= 44);
    for (const [set, cast] of [[nearM, !isFar], [farM, false]] as const) if (set.length) { const im = new THREE.InstancedMesh(g, isLeaf ? leaf : k === 'banner' ? flag : kit, set.length); set.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.castShadow = cast; im.receiveShadow = !isFar; out.add(im); }
  }
  return out;
}

export function buildWorld(sh: Shade, P: { flora: Pack; props: Pack }, q: Quality) {
  const scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#ffd49a', 5.2), hemi = new THREE.HemisphereLight('#a9cbff', '#8f8c4e', 1.15), fill = new THREE.DirectionalLight('#dfe8ff', 0.95); fill.position.set(3, 14, 12);
  sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 110; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.2; scene.add(sun, sun.target, hemi, fill);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), sh.sky()); sky.frustumCulled = false; sky.renderOrder = -1; const flora = new Flora(sh, P.flora, q.density); scene.add(sky, terrain(sh), flora.group, props(sh, P.props));
  const R = new THREE.Vector3(), Up = new THREE.Vector3(), t = new THREE.Vector3(); R.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(); Up.crossVectors(SUN_DIR, R).normalize(); const tex = 52 / q.shadow;
  /** keep the shadow window on the action, snapped to whole texels so edges never crawl */
  const follow = (p: THREE.Vector3) => { t.copy(p); const a = Math.round(t.dot(R) / tex) * tex, b = Math.round(t.dot(Up) / tex) * tex, d = t.dot(SUN_DIR); t.set(0, 0, 0).addScaledVector(R, a).addScaledVector(Up, b).addScaledVector(SUN_DIR, d); sun.target.position.copy(t); sun.position.copy(t).addScaledVector(SUN_DIR, 55); };
  const makeProp = (k: string) => { const m = new THREE.Mesh(propGeo(P.props, k), sh.kit(k === 'banner')); m.castShadow = m.receiveShadow = true; return m; };
  return { scene, sun, sky, flora, follow, makeProp };
}
