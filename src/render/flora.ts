/** Draws what plant.ts decides. Every plant of the field lies ready in memory; the graphics card only gets the squares that come into view, one by one. */
import { hyp } from '../sim/math';
import * as THREE from 'three/webgpu';
import { attr, type Pack } from './assets';
import type { LandId } from '../sim/field';
import { CH, chunkMin, chunksFrom, type Planted } from './plant';
import type { Shade } from './shade';

/** the layer of things that only throw a shadow */
export const SHADE = 2;
type Kind = 'grass' | 'flower' | 'barley' | 'wort';
type Square = { box: THREE.Box3; x: number; z: number; p: Planted; /** 0 near, 1 where you fight, 2 far, -1 not drawn */ lod: number; /** the pages it holds */ held: [Bed, number[]][] };
const N = 8, kindOf = (k: string): Kind => (/turf|tall|broad/.test(k) ? 'grass' : /barley/.test(k) ? 'barley' : /wort/.test(k) ? 'wort' : 'flower');
/** further away two sorts of the same plant look alike */
const same = (k: string, lod: number) => (lod === 2 ? k.replace(/\d$/, '0') : k);

/** every second stalk, a little wider: enough for a shadow nobody looks at closely */
const thin = (a: Float32Array) => { const n = Math.ceil(a.length / N / 2), o = new Float32Array(n * N); for (let i = 0; i < n; i++) { o.set(a.subarray(i * 2 * N, i * 2 * N + N), i * N); o[i * N + 4]! *= 1.35; } return o; };

/** One kind of plant at one level of detail. Its places are kept in pages, so a square of land can come and go without touching the others: the last page moves into the gap. */
class Bed {
  mesh: THREE.Mesh; private cap = 0; private data = new Float32Array(0); private buf!: THREE.InstancedInterleavedBuffer; private used = 0; private owner: [number[], number][] = []; private dirty = new Set<number>(); private size: number;
  constructor(kind: Kind, private shape: THREE.BufferGeometry, mat: THREE.Material, first: number, shade = false) { this.size = kind === 'flower' || kind === 'wort' ? 8 : 32; this.mesh = new THREE.Mesh(shape, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = shade; if (shade) this.mesh.layers.set(SHADE); this.mesh.renderOrder = 1; this.mesh.visible = false; this.grow(first); }
  private grow(pages: number) {
    this.cap = pages; const d = new Float32Array(pages * this.size * N); d.set(this.data); this.data = d; const g = new THREE.InstancedBufferGeometry(); for (const a of ['position', 'normal', 'aCol']) g.setAttribute(a, this.shape.getAttribute(a)); g.setIndex(this.shape.getIndex()); this.buf = new THREE.InstancedInterleavedBuffer(d, N); this.buf.setUsage(THREE.StreamDrawUsage);
    g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); g.setAttribute('iVar', new THREE.InterleavedBufferAttribute(this.buf, 4, 4)); const old = this.mesh.geometry; this.mesh.geometry = g; if (old !== this.shape) old.dispose(); this.dirty.clear();
  }
  /** a = eight numbers per plant */
  put(a: Float32Array): number[] {
    const w = this.size * N, n = Math.ceil(a.length / w), out: number[] = []; if (this.used + n > this.cap) this.grow(Math.ceil((this.used + n) * 1.6) + 8);
    for (let i = 0; i < n; i++) { const p = this.used++, part = a.subarray(i * w, (i + 1) * w), o = p * w; this.data.set(part, o); if (part.length < w) this.data.fill(0, o + part.length, o + w); out.push(p); this.owner[p] = [out, i]; this.dirty.add(p); } return out;
  }
  drop(pages: number[]) { const w = this.size * N; for (let i = 0; i < pages.length; i++) { const p = pages[i]!, last = --this.used; if (p === last) continue; this.data.copyWithin(p * w, last * w, (last + 1) * w); const own = this.owner[last]!; own[0][own[1]] = p; this.owner[p] = own; this.dirty.add(p); } }
  flush() {
    const g = this.mesh.geometry as THREE.InstancedBufferGeometry; g.instanceCount = this.used * this.size; this.mesh.visible = this.used > 0; if (!this.dirty.size) return; const w = this.size * N, L = [...this.dirty].filter((p) => p < this.used).sort((a, b) => a - b); this.dirty.clear(); if (!L.length) return;
    let a = L[0]!, b = a; const send = () => this.buf.addUpdateRange(a * w, (b - a + 1) * w); for (const p of L) { if (p > b + 6) { send(); a = p; } b = p; } send(); this.buf.needsUpdate = true;
  }
  get count() { return this.used * this.size; }
}

export class Flora {
  group = new THREE.Group(); done = false; private squares = new Map<number, Square>(); private beds = new Map<string, Bed>(); private static mats: Partial<Record<Kind, THREE.Material>> = {}; private static shapes = new Map<string, THREE.BufferGeometry>(); private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private worker: Worker; private waiting: { near: Set<number>; ok: () => void } | null = null; private seen = ''; private soon: THREE.Box3 = new THREE.Box3();
  /** fine = how far away the finer shapes are kept, 1 = as planned for the high setting */
  constructor(private sh: Shade, private pack: Pack, id: LandId, density: number, x: number, z: number, private fine = 1) {
    this.worker = new Worker(new URL('./plant.worker.ts', import.meta.url), { type: 'module' }); this.worker.onmessage = (e) => { const { c, p } = e.data as { c: number; p: Planted }; if (c < 0) { this.done = true; this.worker.terminate(); this.waiting?.ok(); return; } const [a, b] = chunkMin(c); this.squares.set(c, { p, x: a + CH / 2, z: b + CH / 2, lod: -1, held: [], box: new THREE.Box3(new THREE.Vector3(a - 0.4, -2.5, b - 0.4), new THREE.Vector3(a + CH + 0.4, 5, b + CH + 0.4)) }); this.seen = ''; const w = this.waiting; if (w) { w.near.delete(c); if (!w.near.size) { w.ok(); this.waiting = null; } } }; this.worker.postMessage({ id, x, z, density });
  }
  /** resolves once everything within r metres of a point is grown */
  ready(x: number, z: number, r = 40): Promise<void> { const near = new Set(chunksFrom(x, z).filter((c) => { const [a, b] = chunkMin(c); return !this.squares.has(c) && hyp(a + CH / 2 - x, b + CH / 2 - z) < r; })); if (!near.size || this.done) return Promise.resolve(); return new Promise((ok) => { this.waiting = { near, ok }; }); }
  static stuff(sh: Shade, kind: Kind) { return (Flora.mats[kind] ||= sh.flora(kind)); }
  static shape(P: Pack, id: string) { let g = Flora.shapes.get(id);
    if (!g) { const nor = P.get(id + '.nor'); g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P.get(id + '.pos'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: (nor.length / 4) * 3 }, (_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]! / 127), 3)); g.setAttribute('aCol', attr(P.get(id + '.col'), 4, true)); g.setIndex(attr(P.get(id + '.idx'), 1)); Flora.shapes.set(id, g); } return g; }
  private bed(k: string, lod: number, shade = false): Bed {
    const id = `${same(k, lod)}@${lod}`, name = shade ? 'shade' : id; let b = this.beds.get(name); if (b) return b; const kind = kindOf(k), g = Flora.shape(this.pack, id);
    b = new Bed(kind, g, Flora.stuff(this.sh, kind), kind === 'grass' ? 200 : kind === 'barley' ? 60 : 40, shade); this.beds.set(name, b); this.group.add(b.mesh); return b;
  }
  private show(s: Square, lod: number) { for (const [b, l] of s.held) b.drop(l); s.held = []; s.lod = lod; if (lod < 0) return; for (const k in s.p) { const b = this.bed(k, lod); s.held.push([b, b.put(s.p[k]!)]); if (/barley/.test(k) && lod < 2) { const t = this.bed('barley0', 2, true); s.held.push([t, t.put(thin(s.p[k]!))]); } } }
  update(cam: THREE.PerspectiveCamera, far = 46) {
    const p = cam.position, key = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)},${cam.quaternion.x.toFixed(2)},${cam.quaternion.y.toFixed(2)},${cam.fov.toFixed(1)},${cam.aspect.toFixed(2)}`; if (key === this.seen) return; this.seen = key; this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); let any = false; const a = 9 * this.fine, b = 18.5 * this.fine, y = p.y;
    for (const s of this.squares.values()) {
      const d = hyp(s.x - p.x, y, s.z - p.z), on = s.lod >= 0; let want = -1; if (d < far + (on ? 6 : 4) && this.fr.intersectsBox(on ? this.soon.copy(s.box).expandByScalar(1.5) : s.box)) { const q = s.lod, slack = 1.2; want = d < a + (q === 0 ? slack : 0) ? 0 : d < b + (q === 0 || q === 1 ? slack : 0) ? 1 : 2; }
      if (want !== s.lod) { this.show(s, want); any = true; }
    }
    if (any) for (const b of this.beds.values()) b.flush();
  }
  /** plants on the graphics card right now */
  get drawn() { let n = 0; for (const b of this.beds.values()) n += b.count; return n; }
  /** one of every kind far below the ground, and away with it again */
  private spare: [Bed, number[]][] = [];
  warm(on: boolean) { for (const [b, l] of this.spare) b.drop(l); this.spare = []; if (on) { for (const k of ['turf0', 'corn0', 'wort0', 'barley0']) { const b = this.bed(k, 1); this.spare.push([b, b.put(new Float32Array([0, -90, 0, 0, 1, 1, 0, 1]))]); } const t = this.bed('barley0', 2, true); this.spare.push([t, t.put(new Float32Array([0, -90, 0, 0, 1, 1, 0, 1]))]); } for (const b of this.beds.values()) b.flush(); }
}

/** Plants that come up while somebody is watching. Written anew every frame, as many as there are. Uses the same shapes and the same surface as the ones that were always there */
export class Sprouts {
  static readonly MAX = 150; group = new THREE.Group(); private sets: { mesh: THREE.Mesh; data: Float32Array; buf: THREE.InstancedInterleavedBuffer; n: number }[] = [];
  constructor(sh: Shade, pack: Pack) { const own = sh.flora('wort', true); for (const k of ['wort0', 'wort1']) { const g = new THREE.InstancedBufferGeometry(), s = Flora.shape(pack, `${k}@0`), data = new Float32Array(Sprouts.MAX * N), buf = new THREE.InstancedInterleavedBuffer(data, N); buf.setUsage(THREE.StreamDrawUsage); for (const a of ['position', 'normal', 'aCol']) g.setAttribute(a, s.getAttribute(a)); g.setIndex(s.getIndex()); g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iVar', new THREE.InterleavedBufferAttribute(buf, 4, 4)); const mesh = new THREE.Mesh(g, own); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false; this.group.add(mesh); this.sets.push({ mesh, data, buf, n: 0 }); } }
  begin() { for (const s of this.sets) s.n = 0; }
  put(i: number, x: number, y: number, z: number, turn: number, wide: number, high: number) { const s = this.sets[i % 2]!; if (s.n < Sprouts.MAX) s.data.set([x, y, z, turn, wide, high, 0, 1], s.n++ * N); }
  end() { for (const s of this.sets) { (s.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = s.n; s.mesh.visible = s.n > 0; if (s.n) { s.buf.clearUpdateRanges(); s.buf.addUpdateRange(0, s.n * N); s.buf.needsUpdate = true; } } }
}
