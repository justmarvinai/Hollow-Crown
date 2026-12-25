/** Loads the packed models and textures built by tools/assets. Vite gives every file a content hash. */
import * as THREE from 'three/webgpu';

const urls = import.meta.glob('/assets/**/*.{bin,avif,png,webp}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const url = (p: string) => { const u = urls[`/assets/${p}`]; if (!u) throw new Error(`missing asset ${p}`); return u; };

/** files that will be wanted later, one after the other and behind everything else, so that they come out of the browser's own store when the time comes */
export async function ahead(list: string[]) { for (const p of list) try { await (await fetch(url(p), { priority: 'low' })).arrayBuffer(); } catch { return; } }

type Buf = { o: number; n: number; s: number; t: string };
type Arr = Float32Array | Uint32Array | Uint16Array | Uint8Array | Int8Array;
const CT: Record<string, new (b: ArrayBuffer, o: number, n: number) => Arr> = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array };
export type Pack = { meta: any; get: (k: string) => Arr };

/** undo tools/assets/pack.py: bytes grouped by weight, values stored as differences from the vertex before */
function unpack(b: ArrayBuffer): Pack {
  const n = new DataView(b).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n, seen = new Map<string, Arr>();
  const read = (k: string): Arr => {
    const d = meta.buffers[k] as Buf & { s?: number; c?: string; q?: [number[], number[]] }; if (!d) throw new Error(`no buffer ${k}`); if (d.s === undefined) return new CT[d.t]!(b.slice(base + d.o, base + d.o + d.n * CT[d.t]!.prototype.BYTES_PER_ELEMENT) as ArrayBuffer, 0, d.n);
    const C = CT[d.c ?? d.t]!, w = C.prototype.BYTES_PER_ELEMENT as number, raw = new Uint8Array(b, base + d.o, d.n * w), out = new Uint8Array(d.n * w); for (let j = 0; j < w; j++) for (let i = 0, o = j * d.n; i < d.n; i++) out[i * w + j] = raw[o + i]!;
    const a = new C(out.buffer, 0, d.n); for (let i = d.s; i < d.n; i++) a[i] = a[i]! + a[i - d.s]!; if (!d.q) return a; const [lo, hi] = d.q, f = new Float32Array(d.n); for (let i = 0; i < d.n; i++) { const j = i % 3; f[i] = lo[j]! + (a[i]! / 65535) * (hi[j]! - lo[j]!); } return f;
  };
  return { meta, get: (k) => { let a = seen.get(k); if (!a) seen.set(k, (a = read(k))); return a; } };
}
async function inflate(r: Response): Promise<ArrayBuffer> { const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }

export class Loader {
  done = 0; total = 0;
  constructor(private step: (f: number) => void) {}
  private track<X>(p: Promise<X>) { this.total++; return p.then((x) => { this.done++; this.step(this.done / this.total); return x; }); }
  pack(p: string): Promise<Pack> { return this.track(fetch(url(p)).then(async (r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return unpack(await inflate(r)); })); }
  /** a picture for a model that may turn up in the middle of a fight: it is unpacked beside the game instead of in it. Once it is on the card, the copy in memory goes */
  pic(p: string, srgb = false): Promise<THREE.Texture> {
    return this.track(fetch(url(p)).then(async (r) => {
      if (!r.ok) throw new Error(`${p}: ${r.status}`); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b as unknown as HTMLImageElement);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.source.data = { width: b.width, height: b.height } as HTMLImageElement; b.close(); }; return t;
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
