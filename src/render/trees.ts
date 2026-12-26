/** A high forest seen from above. Crowns would hide the glades, so a tree that somebody can stand behind shows only its trunk, and its crown is there for the shadow alone. Everything is drawn in one go per sort of tree, and only what is near. */
import * as THREE from 'three/webgpu';
import { hyp, rng, ss } from '../sim/math';
import type { Land } from '../sim/land';
import type { Pack } from './assets';
import { SHADE } from './flora';
import { SUN_DIR, type Shade } from './shade';
import { propGeo } from './world';

/** one shape in many places. The places are sorted out again whenever the hero has moved a little */
class Row {
  mesh: THREE.InstancedMesh; n = 0;
  constructor(g: THREE.BufferGeometry, m: THREE.Material, most: number, readonly role: 'seen' | 'shadow' | 'both') { this.mesh = new THREE.InstancedMesh(g, m, most); this.mesh.instanceMatrix.setUsage(THREE.StreamDrawUsage); this.mesh.frustumCulled = false; this.mesh.castShadow = role !== 'seen'; this.mesh.receiveShadow = true; if (role === 'shadow') this.mesh.layers.set(SHADE); this.mesh.count = 0; this.mesh.visible = false; }
  put(m: Float32Array, o: number) { if (this.n >= this.mesh.instanceMatrix.count) return; (this.mesh.instanceMatrix.array as Float32Array).set(m.subarray(o, o + 16), this.n++ * 16); }
  done() { const a = this.mesh.instanceMatrix; this.mesh.count = this.n; this.mesh.visible = this.n > 0; a.clearUpdateRanges(); if (this.n) { a.addUpdateRange(0, this.n * 16); a.needsUpdate = true; } this.n = 0; }
}
type Sort = { foot: Row; limb: Row | null; crown: Row; shade: Row | null; pole: Row | null; big: boolean };
const LOW = /^(hazel|holly)/;

export class Trees {
  readonly group = new THREE.Group(); private sorts = new Map<string, Sort>(); private M: Float32Array; private at = [1e9, 1e9, 1e9, 0]; private F = new THREE.Frustum(); private pm = new THREE.Matrix4(); private s = new THREE.Sphere(); private list: NonNullable<Land['trees']>;
  constructor(sh: Shade, pack: Pack, land: Land, leaf: THREE.Material) {
    const L = (this.list = land.trees!), bark = sh.kit(false, true, false, true), wood = sh.kit(), dark = new THREE.MeshBasicNodeMaterial(), rod = new THREE.CylinderGeometry(0.34, 0.5, 9, 6, 1, true); rod.translate(0, 4.4, 0);
    for (const k of new Set(L.map((t) => t.k))) { const low = LOW.test(k), n = Math.min(L.filter((t) => t.k === k).length, low ? 90 : 70), g = (x: string) => propGeo(pack, k + x), S: Sort = { big: !low, foot: new Row(g(''), low ? wood : bark, n, low ? 'both' : 'seen'), limb: low ? null : new Row(g('_limb'), bark, n, 'seen'), crown: new Row(g('_leaf'), leaf, n, low ? 'both' : 'seen'), shade: low ? null : new Row(g('_dim_leaf'), leaf, n, 'shadow'), pole: low ? null : new Row(rod.clone().scale(k[1] === 'i' ? 0.34 : 1, 1, k[1] === 'i' ? 0.34 : 1), dark, n, 'shadow') }; this.sorts.set(k, S); for (const r of [S.foot, S.limb, S.crown, S.shade, S.pole]) if (r) this.group.add(r.mesh); }
    this.M = new Float32Array(L.length * 16); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), z = new THREE.Vector3(); L.forEach((t, i) => m.compose(p.set(t.x, land.height(t.x, t.z) - 0.03, t.z), q.setFromAxisAngle(up, t.ry), z.setScalar(t.s)).toArray(this.M, i * 16));
  }
  /** sort out what is near. `now` = whether or not anything has moved */
  update(cam: THREE.PerspectiveCamera, hx: number, hz: number, now = false) {
    const c = cam.position, a = this.at; if (!now && hyp(c.x - a[0]!, c.y - a[1]!, c.z - a[2]!) < 0.8 && Math.abs(cam.fov + cam.aspect * 10 - a[3]!) < 0.6) return; this.at = [c.x, c.y, c.z, cam.fov + cam.aspect * 10];
    this.F.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const sx = -SUN_DIR.x / Math.max(0.25, SUN_DIR.y), sz = -SUN_DIR.z / Math.max(0.25, SUN_DIR.y);
    for (let i = 0; i < this.list.length; i++) { const t = this.list[i]!, S = this.sorts.get(t.k)!, o = i * 16, y = this.M[o + 13]!, d = hyp(t.x - hx, t.z - hz); if (d > 60) continue;
      this.s.center.set(t.x, y + (S.big ? 6 : 1.4), t.z); this.s.radius = S.big ? 8 : 2.8; const seen = this.F.intersectsSphere(this.s); if (S.big) { /* does its shadow fall into the picture? */ this.s.center.set(t.x + sx * 8, y, t.z + sz * 8); this.s.radius = 7.5; if (d < 38 && this.F.intersectsSphere(this.s)) { S.shade!.put(this.M, o); S.pole!.put(this.M, o); } }
      if (!seen) continue; S.foot.put(this.M, o); if (!t.bare) { S.crown.put(this.M, o); S.limb?.put(this.M, o); }
    }
    for (const S of this.sorts.values()) { S.foot.done(); S.limb?.done(); S.crown.done(); S.shade?.done(); S.pole?.done(); }
  }
  /** only the undergrowth from now on. For the photographs the map is painted from */
  low() { for (const [k, S] of this.sorts) if (S.big) for (const r of k === 'kingoak' ? [S.shade, S.pole] : [S.foot, S.limb, S.crown, S.shade, S.pole]) r?.mesh.layers.disableAll(); }
  get count() { let n = 0; for (const S of this.sorts.values()) n += S.foot.mesh.count; return n; }
}

/** Sunlight falling through the crowns. Each is a soft band along the direction of the sun, turned towards the camera; where they stand is worked out once */
export function shafts(sh: Shade, land: Land) {
  const O = land.open!, r = rng(5), P: number[] = [], V: number[] = [], B = land.bounds; for (let i = 0; i < 9000 && P.length < 420 * 3; i++) { const x = B.x0 + r() * (B.x1 - B.x0), z = B.z0 + r() * (B.z1 - B.z0), o = O(x, z); if (o < 0.4 || r() > ss(6, 1.2, o)) continue; let ok = true; for (let k = 0; ok && k < P.length; k += 3) ok = hyp(P[k]! - x, P[k + 2]! - z) > 2.6; if (!ok) continue; P.push(x, land.height(x, z), z); V.push(0.45 + r() * 1.25, 8 + r() * 5, r(), 0.45 + r() * 0.55); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('iBand', new THREE.InstancedBufferAttribute(new Float32Array(V), 4)); g.instanceCount = P.length / 3; const m = new THREE.Mesh(g, sh.shaft()); m.frustumCulled = false; m.renderOrder = 6; return m;
}
