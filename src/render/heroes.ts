/** Puts a hero together from separate parts, fetched only when somebody actually wears them. */
import * as THREE from 'three/webgpu';
import { BUILDS, CLOTHS, HOME, HUES, SKINS, type Cls, type Look } from '../content/look';
import { Loader } from './assets';
import { Crowd, loadModel, type Model } from './crowd';
import { makeTint, type Shade, type Tint } from './shade';

export const GEAR: Record<Cls, { parts: string[]; held: [string, string][] }> = {
  warden: { parts: ['chest', 'hands', 'legs', 'boots'], held: [['sword', 'gripR'], ['shield', 'gripL']] },
  cantor: { parts: ['chest', 'hands', 'legs', 'boots'], held: [['staff', 'gripR']] },
  reaver: { parts: ['chest', 'hands', 'legs', 'boots'], held: [['axe', 'gripR'], ['axe2', 'gripL']] },
};
type Worn = { mesh: THREE.Mesh; tint: Tint; kind: 'gear' | 'head' | 'hair' };

export class Wardrobe {
  private models = new Map<string, Promise<Model>>();
  constructor(readonly sh: Shade, private L: Loader = new Loader(() => {})) {}
  model(n: string) { let m = this.models.get(n); if (!m) this.models.set(n, (m = loadModel(this.L, n))); return m; }
  /** fetch everything a look needs, in parallel */
  async fetch(k: Look) { const g = GEAR[k.cls]; await Promise.all([...g.parts.map((p) => this.model(`${k.cls}_${p}`)), k.helm ? this.model(`${k.cls}_helm`) : null, ...g.held.map(([n]) => this.model(n)), this.model(`face${k.face}`), k.hair ? this.model(`hair${k.hair}`) : null, k.beard ? this.model(`beard${k.beard}`) : null]); }
}

/** One hero in the world: a crowd of one (or more, in the lab) whose parts can be swapped while it stands there. */
export class HeroBody {
  crowd!: Crowd; private worn = new Map<string, Worn>(); private wanted = 0; look!: Look;
  constructor(private w: Wardrobe, private scene: THREE.Object3D, private max = 1) {}
  /** returns false when a newer request overtook this one */
  async wear(k: Look): Promise<boolean> {
    const n = ++this.wanted; await this.w.fetch(k); if (n !== this.wanted) return false; const g = GEAR[k.cls]; const base = await this.w.model(`${k.cls}_chest`);
    if (!this.crowd) this.crowd = new Crowd(this.w.sh, base.rig, this.max);
    // long hair that would come through a helmet is tucked away under it; only the plait hangs out
    const want: [string, string | undefined, Worn['kind']][] = [...g.parts.map((p) => [`${k.cls}_${p}`, undefined, 'gear'] as [string, undefined, 'gear']), ...g.held.map(([m, b]) => [m, b, 'gear'] as [string, string, 'gear']), [`face${k.face}`, 'head', 'head']];
    if (k.helm) want.push([`${k.cls}_helm`, 'head', 'gear']); if (k.hair && !k.helm) want.push([`hair${k.hair}`, k.hair === 4 ? undefined : 'head', 'hair']); if (k.beard) want.push([`beard${k.beard}`, 'head', 'hair']);
    const names = new Set(want.map((x) => x[0])); const add: [string, string | undefined, Worn['kind'], Model][] = []; for (const [m, b, kind] of want) if (!this.worn.has(m)) add.push([m, b, kind, await this.w.model(m)]); if (n !== this.wanted) return false;
    for (const [m, x] of this.worn) if (!names.has(m)) { this.crowd.remove(x.mesh); this.worn.delete(m); }
    for (const [m, b, kind, model] of add) { const meta = model.pack.meta, tint = makeTint(!!meta.dyed || kind === 'hair', kind === 'gear' ? HOME[k.cls].cloth : `#${meta.hair ?? '6b4a30'}`, `#${meta.skin ?? 'c99272'}`); const mesh = this.crowd.add(model, b, tint); this.worn.set(m, { mesh, tint, kind }); this.scene.add(mesh); }
    this.look = { ...k }; this.colour(k); return true;
  }
  /** colours and build change at once, without fetching anything */
  /** puts the weapons away while the camera is on the face */
  arms(on: boolean) { const L = this.look && GEAR[this.look.cls].held; if (L) for (const [m] of L) { const x = this.worn.get(m); if (x) x.mesh.visible = on; } }
  colour(k: Look) { this.look = { ...this.look, ...k }; for (const x of this.worn.values()) { x.tint.dyeTo.value.set(x.kind === 'gear' ? CLOTHS[k.cloth]! : HUES[k.hue]!); x.tint.skinTo.value.set(SKINS[k.skin]!); x.tint.girth.value = x.kind === 'gear' ? BUILDS[k.build]! : 0; } }
  get meshes() { return this.crowd.meshes; }
}
