/** Many people sharing one model. Each has their own full skeleton, written into one palette texture per frame. */
import * as THREE from 'three/webgpu';
import { attr, type Loader, type Pack } from './assets';
import type { Shade, Tint } from './shade';

export type Rig = { names: string[]; parent: Int16Array; bind: Float32Array; index: Record<string, number> };
export type Look = { c: THREE.Texture; n: THREE.Texture; m: THREE.Texture };
export type Model = { pack: Pack; rig: Rig; look: Look };

export async function loadModel(L: Loader, name: string): Promise<Model> {
  const [pack, c, n, m] = await Promise.all([L.pack(`people/${name}.bin`), L.tex(`people/${name}_c.avif`, { srgb: true }), L.tex(`people/${name}_n.avif`), L.tex(`people/${name}_m.avif`)]);
  const b = pack.meta.bones as { n: string; p: number; t: number[] }[]; for (const t of [c, n, m]) t.flipY = false;
  return { pack, look: { c, n, m }, rig: { names: b.map((x) => x.n), parent: Int16Array.from(b, (x) => x.p), bind: Float32Array.from(b.flatMap((x) => x.t)), index: Object.fromEntries(b.map((x, i) => [x.n, i])) } };
}

export type Part = { mesh: THREE.Mesh; tint: Tint | null };
export class Crowd {
  readonly palette: Float32Array; readonly fx: Float32Array; readonly bones: number; count = 0; meshes: THREE.Mesh[] = [];
  private tex: THREE.DataTexture; private fxA: THREE.InstancedBufferAttribute;
  constructor(private sh: Shade, public rig: Rig, readonly max: number, parts: { model: Model; bone?: string }[] = []) {
    this.bones = rig.names.length; this.palette = new Float32Array(this.bones * 12 * max); this.tex = new THREE.DataTexture(this.palette, this.bones * 3, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.fx = new Float32Array(max * 4); for (let i = 0; i < max; i++) this.fx[i * 4 + 3] = 1; this.fxA = new THREE.InstancedBufferAttribute(this.fx, 4); this.fxA.setUsage(THREE.DynamicDrawUsage);
    for (const h of parts) this.add(h.model, h.bone);
  }
  /** bone = hang the whole model on one bone; otherwise it brings its own weights for this rig */
  add(m: Model, bone?: string, tint: Tint | null = null, /** hang it turned by this much, and this far away from the bone */ at?: { ry: number; t: [number, number, number] }): THREE.Mesh {
    const P = m.pack, g = new THREE.InstancedBufferGeometry(); let pos = P.get('pos') as Float32Array; const n = pos.length / 3; let si = P.get('si') as Uint8Array, sw = P.get('sw') as Uint8Array;
    if (bone) { const b = this.rig.index[bone]!, t = this.rig.bind; pos = Float32Array.from(pos, (v, i) => v + t[b * 3 + (i % 3)]!); si = new Uint8Array(n * 4).fill(b); sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 255; }
    else if ((m.rig.names.length) < this.bones) { // a tool with joints of its own: find them in this rig, hang it where its first joint is
      const map = m.rig.names.map((x) => this.rig.index[x]!), t = this.rig.bind, b = map[0]!; si = Uint8Array.from(si, (v) => map[v]!); pos = Float32Array.from(pos, (v, i) => v + t[b * 3 + (i % 3)]!); }
    let nor = P.get('nor') as Int8Array; if (at) { const c = Math.cos(at.ry), d = Math.sin(at.ry), t = this.rig.bind, b = this.rig.index[bone!]!, o = m.pack.get('pos') as Float32Array, N = Int8Array.from(nor); for (let i = 0; i < n; i++) { const x = o[i * 3]!, z = o[i * 3 + 2]!, u = nor[i * 4]!, v = nor[i * 4 + 2]!; pos[i * 3] = t[b * 3]! + at.t[0] + c * x + d * z; pos[i * 3 + 1] = t[b * 3 + 1]! + at.t[1] + o[i * 3 + 1]!; pos[i * 3 + 2] = t[b * 3 + 2]! + at.t[2] - d * x + c * z; N[i * 4] = Math.round(c * u + d * v); N[i * 4 + 2] = Math.round(-d * u + c * v); } nor = N; }
    g.setAttribute('position', attr(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]! / 127), 3)); g.setAttribute('uv', attr(P.get('uv'), 2, true)); g.setAttribute('si', attr(si, 4)); g.setAttribute('sw', attr(sw, 4, true)); g.setIndex(attr(P.get('idx'), 1)); g.setAttribute('iFx', this.fxA); g.instanceCount = this.count;
    const mesh = new THREE.Mesh(g, this.sh.person(m.look, this.tex, tint, at?.ry)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = this.count > 0; this.meshes.push(mesh); return mesh;
  }
  remove(mesh: THREE.Mesh) { this.meshes = this.meshes.filter((m) => m !== mesh); mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
  /** call after writing palette rows 0..n-1 */
  flush(n: number) { this.count = n; for (const m of this.meshes) { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n; m.visible = n > 0; } if (n) { this.tex.needsUpdate = true; this.fxA.needsUpdate = true; } }
}
