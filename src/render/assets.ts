/** Loads the packed models and textures built by tools/assets. Vite gives every file a content hash. */
import * as THREE from 'three/webgpu';

const urls = import.meta.glob('/assets/**/*.{bin,avif,png,webp}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const url = (p: string) => { const u = urls[`/assets/${p}`]; if (!u) throw new Error(`missing asset ${p}`); return u; };

type Buf = { o: number; n: number; s: number; t: string };
type Arr = Float32Array | Uint32Array | Uint16Array | Uint8Array | Int8Array;
const CT: Record<string, new (b: ArrayBuffer, o: number, n: number) => Arr> = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array };
export type Pack = { meta: any; get: (k: string) => Arr };

export class Loader {
  done = 0; total = 0;
  constructor(private step: (f: number) => void) {}
  private track<X>(p: Promise<X>) { this.total++; return p.then((x) => { this.done++; this.step(this.done / this.total); return x; }); }
  pack(p: string): Promise<Pack> {
    return this.track(fetch(url(p)).then(async (r) => {
      if (!r.ok) throw new Error(`${p}: ${r.status}`);
      const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n;
      return { meta, get: (k: string) => { const d = meta.buffers[k] as Buf; return new CT[d.t]!(b, base + d.o, d.n); } };
    }));
  }
  tex(p: string, o: { srgb?: boolean; repeat?: boolean; mips?: boolean; aniso?: number } = {}): Promise<THREE.Texture> {
    return this.track(new THREE.TextureLoader().loadAsync(url(p)).then((t) => {
      t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.premultiplyAlpha = false; t.anisotropy = o.aniso ?? 4;
      if (o.mips === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t;
    }));
  }
}
export const attr = (a: Arr, s: number, norm = false) => new THREE.BufferAttribute(a, s, norm);
