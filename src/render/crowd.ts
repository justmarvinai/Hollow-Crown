/** Many people sharing one model. Each has their own full skeleton, written into one palette texture per frame. */
import { hyp } from '../sim/math';
import * as THREE from 'three/webgpu';
import { attr, type Loader, type Pack } from './assets';
import type { Shade, Tint } from './shade';
import { patch } from './upload';

export type Rig = { names: string[]; parent: Int16Array; bind: Float32Array; index: Record<string, number>; /** toes, heels, nose and tail of whoever has four legs */ ends?: Record<'toe' | 'heel' | 'nose' | 'tail', [number, number, number]> };
export type Look = { c: THREE.Texture; n: THREE.Texture; m: THREE.Texture };
export type Model = { pack: Pack; rig: Rig; look: Look };

export async function loadModel(L: Loader, name: string): Promise<Model> {
  const [pack, c, n, m] = await Promise.all([L.pack(`people/${name}.bin`), L.pic(`people/${name}_c.avif`, true), L.pic(`people/${name}_n.avif`), L.pic(`people/${name}_m.avif`)]);
  const b = pack.meta.bones as { n: string; p: number; t: number[] }[];
  return { pack, look: { c, n, m }, rig: { names: b.map((x) => x.n), parent: Int16Array.from(b, (x) => x.p), bind: Float32Array.from(b.flatMap((x) => x.t)), index: Object.fromEntries(b.map((x, i) => [x.n, i])), ends: pack.meta.ends } };
}

/** what a base body adds to its skeleton: how armour from the mannequin gets onto it, the same for hair, where the mannequin's joints were, and where its skull is (middle, half size) */
export type Fit = { gear: Float32Array; hair: number[]; old: number[]; seat: [number[], number[]] };
export const fitOf = (m: Model): Fit | null => (m.pack.meta.fit ? { gear: Float32Array.from(m.pack.meta.fit.flat()), hair: m.pack.meta.crown, old: m.pack.meta.old, seat: m.pack.meta.seat } : null);
/** gear = made on the mannequin, held = in the hand, hair = made for some other skull */
export type How = 'gear' | 'held' | 'hair';
/** parts of a body that grow and shrink with its build */
const SOFT: [RegExp, number][] = [[/^(spine|chest|pelvis|thigh|arm|clav)/, 1], [/^(shin|fore)/, 0.6]];
export type Part = { mesh: THREE.Mesh; tint: Tint | null };
/** which separate piece of a model every point belongs to: points that share a triangle, or a place, hang together */
function pieces(pos: ArrayLike<number>, idx: ArrayLike<number>): Int32Array {
  const n = pos.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), at = new Map<string, number>(), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; };
  for (let i = 0; i < n; i++) { const k = `${Math.round(pos[i * 3]! * 2e4)},${Math.round(pos[i * 3 + 1]! * 2e4)},${Math.round(pos[i * 3 + 2]! * 2e4)}`, o = at.get(k); if (o === undefined) at.set(k, i); else up[root(i)] = root(o); }
  for (let i = 0; i < idx.length; i += 3) { const a = root(idx[i]!); up[root(idx[i + 1]!)] = a; up[root(idx[i + 2]!)] = a; }
  return Int32Array.from(up, (_, i) => root(i));
}
/** how far down a skirt reaches, in links of the chains it hangs on. 0 = no skirt */
const LONG = new WeakMap<Pack, number>();
function reach(m: Model, pos: ArrayLike<number>, si: Uint8Array, rig: Rig, at: (b: number) => [number, number, number]) {
  let l = LONG.get(m.pack); if (l !== undefined) return l; l = 0; const a = rig.index.skirt0_0, b = rig.index.skirt0_1, cloth = rig.names.map((n) => n.startsWith('skirt')); if (a !== undefined && b !== undefined) { const Y = Float32Array.from({ length: si.length / 4 }, (_, v) => (cloth[si[v * 4]!] ? pos[v * 3 + 1]! : 9)).sort(), n = Y.findIndex((y) => y > 8), top = at(a)[1]; if (n) l = Math.max(0, Math.min(3, (top - Y[Math.floor((n < 0 ? Y.length : n) * 0.02)]!) / (top - at(b)[1]))); }
  LONG.set(m.pack, l); return l;
}
export class Crowd {
  /** pieces that were never drawn. The first time costs a few milliseconds each */ private raw = new Set<THREE.Mesh>(); private last: THREE.Mesh | null = null;
  readonly palette: Float32Array; readonly fx: Float32Array; readonly bones: number; count = 0; meshes: THREE.Mesh[] = [];
  private hems = new Map<THREE.Mesh, number>(); /** of the longest skirt they have on, in links; without one it doesn't matter */ get skirt() { return Math.max(0, ...this.hems.values()) || 3; }
  private tex: THREE.DataTexture; private fxA: THREE.InstancedBufferAttribute;
  constructor(private sh: Shade, public rig: Rig, readonly max: number, parts: { model: Model; bone?: string }[] = [], private fit: Fit | null = null) {
    const rows = max * (fit ? 2 : 1); this.bones = rig.names.length; this.palette = new Float32Array(this.bones * 12 * rows); this.tex = new THREE.DataTexture(this.palette, this.bones * 3, rows, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.fx = new Float32Array(max * 4); for (let i = 0; i < max; i++) this.fx[i * 4 + 3] = 1; this.fxA = new THREE.InstancedBufferAttribute(this.fx, 4); this.fxA.setUsage(THREE.StreamDrawUsage);
    for (const h of parts) this.add(h.model, h.bone);
  }
  /** bone = hang the whole model on one bone; otherwise it brings its own weights for this rig */
  add(m: Model, bone?: string, tint: Tint | null = null, /** hang it turned by this much, and this far away from the bone */ at?: { ry: number; t: [number, number, number] }, how: How = 'gear'): THREE.Mesh {
    const P = m.pack, g = new THREE.InstancedBufferGeometry(); let pos = P.get('pos') as Float32Array; const n = pos.length / 3; let si = P.get('si') as Uint8Array, sw = P.get('sw') as Uint8Array; if (si.length === n) { /* a thing with one joint keeps one number per point */ const wide = (q: Uint8Array) => { const o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) o[i * 4] = q[i]!; return o; }; si = wide(si); sw = wide(sw); }
    // on a base body: its own parts and whatever is held stay as they are, everything else was made on the mannequin and reads the second set of rows
    const own = !this.fit || !!P.meta.body || how !== 'gear', bind = (b: number): [number, number, number] => { const t = this.fit && how !== 'held' ? this.fit.old : this.rig.bind; return [t[b * 3]!, t[b * 3 + 1]!, t[b * 3 + 2]!]; };
    if (P.meta.body) { const map = m.rig.names.map((x) => this.rig.index[x]!); si = Uint8Array.from(si, (v) => map[v]!); }
    else if (bone && (how !== 'held' || m.rig.names.length < 3)) { const b = this.rig.index[bone]!, t = bind(b); pos = Float32Array.from(pos, (v, i) => v + t[i % 3]!); si = new Uint8Array(n * 4).fill(b); sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 255; }
    else if (m.rig.names.length < this.bones && m.rig.names[0] !== 'pelvis') { // a tool with joints of its own: find them in this rig, hang it where its first joint is
      const map = m.rig.names.map((x) => this.rig.index[x]!), t = bind(map[0]!); si = Uint8Array.from(si, (v) => map[v]!); pos = Float32Array.from(pos, (v, i) => v + t[i % 3]!); }
    if (!own && !bone) { // what sits above the wrist belongs to the forearm, or a cuff swings away beside the arm when the hand bends. Sleeves stop short of the glove
      si = Uint8Array.from(si); sw = Uint8Array.from(sw); const give = (v: number, from: number, to: number, share: number) => { // hand over part of a point from one bone to another
        for (let i = v * 4; i < v * 4 + 4; i++) if (si[i] === from && sw[i]) { const g = Math.round(sw[i]! * share); if (!g) continue; let t = -1; for (let j = v * 4; j < v * 4 + 4; j++) if (si[j] === to && sw[j]) t = j; if (t < 0) for (let j = v * 4; j < v * 4 + 4; j++) if (!sw[j]) { t = j; si[j] = to; break; } if (t < 0) continue; sw[i] = sw[i]! - g; sw[t] = sw[t]! + g; } }, soft = (t: number) => { const q = Math.min(1, Math.max(0, t)); return q * q * (3 - 2 * q); };
      const glove = si.includes(this.rig.index.handL!), piece = glove ? pieces(pos, P.get('idx') as Uint16Array) : null; if (!glove) pos = Float32Array.from(pos);
      for (const s of ['L', 'R']) { const h = this.rig.index['hand' + s]!, f = this.rig.index['fore' + s]!, a = bind(f), w = bind(h), d = [0, 1, 2].map((k) => w[k]! - a[k]!), l = Math.hypot(...d), past = (v: number) => [0, 1, 2].reduce((t, k) => t + ((pos[v * 3 + k]! - w[k]!) * d[k]!) / l, 0);
        if (piece) { // cuffs go over as a whole, a leather glove bends softly, and the stiff plate on the back of a hand stays with the hand
          const sum = new Map<number, [number, number]>(); for (let v = 0; v < n; v++) if (si[v * 4] === h) { const q = sum.get(piece[v]!) ?? [0, 0]; q[0] += past(v); q[1]++; sum.set(piece[v]!, q); }
          for (let v = 0; v < n; v++) { const q = sum.get(piece[v]!); if (q) give(v, h, f, q[0] / q[1] < 0 ? 1 : q[1] > 700 ? soft((0.018 - past(v)) / 0.036) : 0); }
        } else for (let v = 0; v < n; v++) if (si[v * 4] === f) { const t = past(v), r = Math.hypot(...[0, 1, 2].map((k) => pos[v * 3 + k]! - w[k]! - (d[k]! / l) * t)); if (t > -0.035 && r < 0.062) for (let k = 0; k < 3; k++) pos[v * 3 + k] = pos[v * 3 + k]! - (d[k]! / l) * (t + 0.035); }
        // boots are made in layers, some follow the shin and some the foot. Above the ankle both follow the shin, or the fitting pushes one through the other
        const foot = this.rig.index['foot' + s]!, shin = this.rig.index['shin' + s]!; for (let v = 0; v < n; v++) give(v, foot, shin, soft((pos[v * 3 + 1]! - 0.095) / 0.05)); }
    }
    let nor = P.get('nor') as Int8Array;
    if (how === 'hair' && this.fit) { // onto this skull: from the mannequin's, or from the other body's
      const S = P.meta.seat as [number[], number[]] | undefined, F = this.fit, H = F.hair, k = [0, 1, 2].map((j) => (S ? F.seat[1][j]! / S[1][j]! : H[j * 5]!)), o = [0, 1, 2].map((j) => (S ? F.seat[0][j]! - k[j]! * S[0][j]! : H[j * 4 + 3]!)); pos = Float32Array.from(pos, (v, i) => v * k[i % 3]! + o[i % 3]!);
      nor = Int8Array.from(nor); for (let i = 0; i < n; i++) { const x = nor[i * 4]! / k[0]!, y = nor[i * 4 + 1]! / k[1]!, z = nor[i * 4 + 2]! / k[2]!, l = 127 / (hyp(x, y, z) || 1); nor[i * 4] = x * l; nor[i * 4 + 1] = y * l; nor[i * 4 + 2] = z * l; }
    }
    if (at) { const c = Math.cos(at.ry), d = Math.sin(at.ry), t = bind(this.rig.index[bone!]!), o = m.pack.get('pos') as Float32Array, N = Int8Array.from(nor); for (let i = 0; i < n; i++) { const x = o[i * 3]!, z = o[i * 3 + 2]!, u = nor[i * 4]!, v = nor[i * 4 + 2]!; pos[i * 3] = t[0] + at.t[0] + c * x + d * z; pos[i * 3 + 1] = t[1] + at.t[1] + o[i * 3 + 1]!; pos[i * 3 + 2] = t[2] + at.t[2] - d * x + c * z; N[i * 4] = Math.round(c * u + d * v); N[i * 4 + 2] = Math.round(-d * u + c * v); } nor = N; }
    g.setAttribute('position', attr(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]! / 127), 3)); g.setAttribute('uv', attr(P.get('uv'), 2, true)); g.setAttribute('si', attr(si, 4)); g.setAttribute('sw', attr(sw, 4, true)); g.setIndex(attr(P.get('idx'), 1)); g.setAttribute('iFx', this.fxA); g.instanceCount = this.count;
    if (tint?.soft) { const f = this.rig.names.map((x) => SOFT.find(([r]) => r.test(x))?.[1] ?? 0), h = this.rig.names.map((x) => (/^(pelvis|spine1|thigh)/.test(x) ? 1 : 0)); g.setAttribute('gw', attr(Float32Array.from({ length: n * 2 }, (_, i) => [0, 1, 2, 3].reduce((a, j) => a + ((i & 1 ? h : f)[si[(i >> 1) * 4 + j]!]! * sw[(i >> 1) * 4 + j]!) / 255, 0)), 2)); }
    const mesh = new THREE.Mesh(g, this.sh.person(m.look, this.tex, tint, at?.ry, own ? 0 : this.max)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = this.count > 0; this.meshes.push(mesh); this.raw.add(mesh); if (how === 'gear' && !bone) this.hems.set(mesh, reach(m, pos, si, this.rig, own ? (b) => [this.rig.bind[b * 3]!, this.rig.bind[b * 3 + 1]!, this.rig.bind[b * 3 + 2]!] : bind)); return mesh;
  }
  /** Before somebody appears: draws one more of their pieces per call, shrunk to nothing. True when all of them are ready */
  prime(): boolean {
    if (this.count) return true; const show = (m: THREE.Mesh, n: number) => { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n; m.visible = n > 0; }; if (this.last) { show(this.last, 0); this.last = null; }
    const [m] = this.raw; if (!m) return true; this.raw.delete(m); show(m, 1); this.last = m; return false;
  }
  /** one person's skeleton into the palette, and once more the way armour needs it */
  put(sk: { write(out: Float32Array, o: number, fit?: Float32Array | null): void }, i = 0) { const w = this.bones * 12; sk.write(this.palette, i * w); if (this.fit) sk.write(this.palette, (this.max + i) * w, this.fit.gear); }
  /** draw only these parts of a body; the rest is under something */
  parts(mesh: THREE.Mesh, m: Model, seen: (region: string) => boolean) {
    const all = m.pack.get('idx') as Uint16Array, R = Object.entries(m.pack.meta.regions as Record<string, [number, number]>).filter(([k]) => seen(k)); const idx = new Uint16Array(R.reduce((a, [, [, c]]) => a + c, 0)); let o = 0; for (const [, [s, c]] of R) { idx.set(all.subarray(s, s + c), o); o += c; }
    mesh.geometry.setIndex(attr(idx, 1));
  }
  /** turns the hands of a body into fingerless gloves: every point learns how far (mm) it is inside the hem, which runs past the knuckles, round the thumb and above the wrist */
  hem(mesh: THREE.Mesh, m: Model) {
    const P = m.pack.get('pos') as Float32Array, b = (n: string) => this.rig.bind.slice(this.rig.index[n]! * 3, this.rig.index[n]! * 3 + 3), dot3 = (p: ArrayLike<number>, o: ArrayLike<number>, d: number[]) => (p[0]! - o[0]!) * d[0]! + (p[1]! - o[1]!) * d[1]! + (p[2]! - o[2]!) * d[2]!, dir = (a: ArrayLike<number>, c: ArrayLike<number>) => { const d = [0, 1, 2].map((k) => c[k]! - a[k]!), l = Math.hypot(...d); return d.map((x) => x / l); };
    const S = ['R', 'L'].map((s) => ({ hand: b('hand' + s), arm: dir(b('fore' + s), b('hand' + s)), along: dir(b('hand' + s), b('middle0' + s)), rods: ([['thumb', 1, 0.004], ['index', 0, 0.026], ['middle', 0, 0.026], ['ring', 0, 0.025], ['little', 0, 0.022]] as const).map(([f, k, cut]) => ({ o: b(f + k + s), d: dir(b(f + k + s), b(f + (k + 1) + s)), cut })) }));
    const out = new Float32Array((P.length / 3) * 2); for (let i = 0; i < P.length / 3; i++) {
      const p = P.subarray(i * 3, i * 3 + 3), h = S[p[0]! > 0 ? 1 : 0]!; let near = 9, v = 0; for (const r of h.rods) { const t = dot3(p, r.o, r.d), c = Math.max(-0.03, Math.min(0.09, t)), e = hyp(p[0]! - r.o[0]! - r.d[0]! * c, p[1]! - r.o[1]! - r.d[1]! * c, p[2]! - r.o[2]! - r.d[2]! * c); if (e < near) { near = e; v = r.cut - t; } }
      out[i * 2] = Math.min(v, dot3(p, h.hand, h.arm) + 0.04) * 1000; out[i * 2 + 1] = dot3(p, h.hand, h.along) * 1000 + p[2]! * 260; }
    mesh.geometry.setAttribute('hem', attr(out, 2));
  }
  remove(mesh: THREE.Mesh) { this.raw.delete(mesh); this.hems.delete(mesh); if (this.last === mesh) this.last = null; this.meshes = this.meshes.filter((m) => m !== mesh); mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
  dispose() { for (const m of [...this.meshes]) this.remove(m); this.tex.dispose(); }
  /** call after writing palette rows 0..n-1 */
  flush(n: number) { this.count = n; this.last = null; if (n) this.raw.clear(); for (const m of this.meshes) { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n; m.visible = n > 0; } if (n) { patch(this.tex, 0, 0, this.bones * 3, n); if (this.fit) patch(this.tex, 0, this.max, this.bones * 3, n); this.fxA.needsUpdate = true; } }
}
