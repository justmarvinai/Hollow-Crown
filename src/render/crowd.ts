/** Many people sharing one model. Each has their own full skeleton, written into one palette texture per frame. */
import * as THREE from 'three/webgpu';
import { attr, type Loader, type Pack } from './assets';
import type { Shade } from './shade';

export type Rig = { names: string[]; parent: Int16Array; bind: Float32Array; index: Record<string, number> };
export type Look = { c: THREE.Texture; n: THREE.Texture; m: THREE.Texture };
export type Model = { pack: Pack; rig: Rig; look: Look };

export async function loadModel(L: Loader, name: string): Promise<Model> {
  const [pack, c, n, m] = await Promise.all([L.pack(`people/${name}.bin`), L.tex(`people/${name}_c.avif`, { srgb: true }), L.tex(`people/${name}_n.avif`), L.tex(`people/${name}_m.avif`)]);
  const b = pack.meta.bones as { n: string; p: number; t: number[] }[]; for (const t of [c, n, m]) t.flipY = false;
  return { pack, look: { c, n, m }, rig: { names: b.map((x) => x.n), parent: Int16Array.from(b, (x) => x.p), bind: Float32Array.from(b.flatMap((x) => x.t)), index: Object.fromEntries(b.map((x, i) => [x.n, i])) } };
}

export class Crowd {
  readonly palette: Float32Array; readonly fx: Float32Array; readonly bones: number; count = 0; meshes: THREE.Mesh[] = [];
  private tex: THREE.DataTexture; private fxA: THREE.InstancedBufferAttribute;
  constructor(sh: Shade, public body: Model, held: { model: Model; bone: string }[], readonly max: number) {
    this.bones = body.rig.names.length; this.palette = new Float32Array(this.bones * 12 * max); this.tex = new THREE.DataTexture(this.palette, this.bones * 3, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.fx = new Float32Array(max * 4); for (let i = 0; i < max; i++) this.fx[i * 4 + 3] = 1; this.fxA = new THREE.InstancedBufferAttribute(this.fx, 4); this.fxA.setUsage(THREE.DynamicDrawUsage);
    this.add(sh, body); for (const h of held) this.add(sh, h.model, h.bone);
  }
  private add(sh: Shade, m: Model, bone?: string) {
    const P = m.pack, g = new THREE.InstancedBufferGeometry(); let pos = P.get('pos') as Float32Array; const n = pos.length / 3; let si = P.get('si') as Uint8Array, sw = P.get('sw') as Uint8Array;
    if (bone) { const b = this.body.rig.index[bone]!, t = this.body.rig.bind; pos = Float32Array.from(pos, (v, i) => v + t[b * 3 + (i % 3)]!); si = new Uint8Array(n * 4).fill(b); sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 255; }
    const nor = P.get('nor'); g.setAttribute('position', attr(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]! / 127), 3)); g.setAttribute('uv', attr(P.get('uv'), 2, true)); g.setAttribute('si', attr(si, 4)); g.setAttribute('sw', attr(sw, 4, true)); g.setIndex(attr(P.get('idx'), 1)); g.setAttribute('iFx', this.fxA); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, sh.person(m.look, this.tex)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; this.meshes.push(mesh);
  }
  /** call after writing palette rows 0..n-1 */
  flush(n: number) { this.count = n; for (const m of this.meshes) { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n; m.visible = n > 0; } if (n) { this.tex.needsUpdate = true; this.fxA.needsUpdate = true; } }
}
