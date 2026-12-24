/** Draws what plant.ts decides: one instanced mesh per kind of plant, refilled when the visible squares change. */
import * as THREE from 'three/webgpu';
import { attr, type Pack } from './assets';
import { CH, chunkMin, chunksFrom, type Planted } from './plant';
import type { Shade } from './shade';

type Kind = 'grass' | 'flower' | 'barley' | 'wort';
type Batch = { kind: Kind; mesh: THREE.Mesh; base: THREE.InstancedBufferGeometry; cap: number; key: string };
type Square = { box: THREE.Box3; p: Planted };
export class Flora {
  group = new THREE.Group(); drawn = 0; done = false; private squares = new Map<number, Square>(); private batches = new Map<string, Batch>(); private last = ''; private mats: Partial<Record<Kind, THREE.Material>> = {}; private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private worker: Worker; private waiting: { near: Set<number>; ok: () => void } | null = null;
  constructor(private sh: Shade, private pack: Pack, density: number, x: number, z: number) {
    this.worker = new Worker(new URL('./plant.worker.ts', import.meta.url), { type: 'module' }); this.worker.onmessage = (e) => { const { c, p } = e.data as { c: number; p: Planted }; if (c < 0) { this.done = true; this.worker.terminate(); this.waiting?.ok(); return; } const [a, b] = chunkMin(c); this.squares.set(c, { p, box: new THREE.Box3(new THREE.Vector3(a - 0.4, -2.5, b - 0.4), new THREE.Vector3(a + CH + 0.4, 5, b + CH + 0.4)) }); this.last = ''; const w = this.waiting; if (w) { w.near.delete(c); if (!w.near.size) { w.ok(); this.waiting = null; } } }; this.worker.postMessage({ x, z, density });
  }
  /** resolves once everything within r metres of a point is grown */
  ready(x: number, z: number, r = 40): Promise<void> { const near = new Set(chunksFrom(x, z).filter((c) => { const [a, b] = chunkMin(c); return !this.squares.has(c) && Math.hypot(a + CH / 2 - x, b + CH / 2 - z) < r; })); if (!near.size || this.done) return Promise.resolve(); return new Promise((ok) => { this.waiting = { near, ok }; }); }
  private batch(k: string, n: number): Batch {
    let b = this.batches.get(k); if (b && b.cap >= n) return b; const cap = Math.ceil(n * 1.5) + 256;
    if (!b) { const kind: Kind = /turf|tall|broad/.test(k) ? 'grass' : /barley/.test(k) ? 'barley' : /wort/.test(k) ? 'wort' : 'flower', P = this.pack, g = new THREE.InstancedBufferGeometry(), nor = P.get(k + '.nor'); g.setAttribute('position', attr(P.get(k + '.pos'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: (nor.length / 4) * 3 }, (_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]! / 127), 3)); g.setAttribute('aCol', attr(P.get(k + '.col'), 4, true)); g.setIndex(attr(P.get(k + '.idx'), 1)); const mesh = new THREE.Mesh(g, (this.mats[kind] ||= this.sh.flora(kind))); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = kind === 'barley'; this.group.add(mesh); b = { kind, mesh, base: g, cap: 0, key: '' }; this.batches.set(k, b); }
    // a fuller view than ever before: swap in a geometry with room for it
    const g = new THREE.InstancedBufferGeometry(); for (const a of ['position', 'normal', 'aCol']) g.setAttribute(a, b.base.getAttribute(a)); g.setIndex(b.base.getIndex()); for (const a of ['iPos', 'iVar']) { const q = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, q); } b.mesh.geometry = g; b.cap = cap; b.key = ''; return b;
  }
  update(cam: THREE.PerspectiveCamera, far = 46) {
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); const vis: number[] = []; const p = cam.position; for (const [c, s] of this.squares) if (s.box.distanceToPoint(p) < far && this.fr.intersectsBox(s.box)) vis.push(c); const key = vis.join(); if (key === this.last) return; this.last = key; this.drawn = 0;
    const by = new Map<string, Float32Array[]>(); for (const c of vis) for (const [k, a] of Object.entries(this.squares.get(c)!.p)) { const l = by.get(k); if (l) l.push(a); else by.set(k, [a]); }
    for (const b of this.batches.values()) b.mesh.visible = false;
    for (const [k, list] of by) {
      let n = 0; for (const a of list) n += a.length / 8; const b = this.batch(k, n), g = b.mesh.geometry as THREE.InstancedBufferGeometry; b.mesh.visible = n > 0; this.drawn += n; const ip = g.getAttribute('iPos') as THREE.InstancedBufferAttribute, iv = g.getAttribute('iVar') as THREE.InstancedBufferAttribute, A = ip.array as Float32Array, B = iv.array as Float32Array; let o = 0;
      for (const a of list) for (let i = 0; i < a.length; i += 8, o += 4) { A[o] = a[i]!; A[o + 1] = a[i + 1]!; A[o + 2] = a[i + 2]!; A[o + 3] = a[i + 3]!; B[o] = a[i + 4]!; B[o + 1] = a[i + 5]!; B[o + 2] = a[i + 6]!; B[o + 3] = a[i + 7]!; }
      ip.clearUpdateRanges(); iv.clearUpdateRanges(); ip.addUpdateRange(0, n * 4); iv.addUpdateRange(0, n * 4); ip.needsUpdate = iv.needsUpdate = true; g.instanceCount = n;
    }
  }
}
