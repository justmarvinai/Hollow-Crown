/** Puts a hero together from separate parts, fetched only when somebody actually wears them. */
import * as THREE from 'three/webgpu';
import { withTools } from '../anim/people';
import { bowOf, type Bow } from '../anim/bow';
import type { ArmId } from '../content/arms';
import { FIRST, fit, type Region, type Shown } from '../content/fit';
import { WEAPONS, type Rarity } from '../content/items';
import { BODIES, BUILDS, CLOTHS, faceFile, hairFile, HUES, SKINS, type Look } from '../content/look';
import type { Worn } from '../sim/gear';
import { Loader } from './assets';
import { Crowd, fitOf, loadModel, type How, type Model } from './crowd';
import { makeTint, type Shade, type Tint } from './shade';

type Part = { mesh: THREE.Mesh; tint: Tint; kind: 'gear' | 'body' | 'glove' | 'head' | 'hair'; m: string; is?: Shown; /** the colour of a glove */ col?: string };
/** the metal of the gilded edges: colour, how much of it, roughness, light of its own */
export const TRIM: Record<Rarity | -1, [string, number, number, number]> = { [-1]: ['#d2a044', 0, 1, 0], 0: ['#8a6a44', 0.8, 1.5, 0], 1: ['#d2a044', 0, 1, 0], 2: ['#dfe8f5', 1, 0.8, 0], 3: ['#ffc24a', 0.75, 0.62, 0.3], 4: ['#ff9d2e', 0.85, 0.6, 0.9] };

export class Wardrobe {
  private models = new Map<string, Promise<Model>>();
  constructor(readonly sh: Shade, private L: Loader = new Loader(() => {}), private card: { initTexture(t: THREE.Texture): void } | null = null) {}
  /** pictures on their way to the card, a few milliseconds' worth per frame. All at once they would hold the game up when somebody new appears */
  private queue: [THREE.Texture, () => void][] = []; private busy = false;
  private send(t: THREE.Texture) { return new Promise<void>((done) => { this.queue.push([t, done]); if (!this.busy) { this.busy = true; this.next(); } }); }
  private next() { const t0 = performance.now(); let q; while ((q = this.queue.shift())) { try { this.card!.initTexture(q[0]); } catch { /* then it goes up when it is drawn */ } q[1](); if (performance.now() - t0 > 4) break; } if (!this.queue.length) { this.busy = false; return; } let gone = false; const go = () => { if (!gone) { gone = true; this.next(); } }; requestAnimationFrame(go); setTimeout(go, 60); /* a hidden window gets no frames */ }
  model(n: string) { let m = this.models.get(n); if (!m) { m = loadModel(this.L, n).then(async (x) => { if (this.card) await Promise.all([x.look.c, x.look.n, x.look.m].map((t) => this.send(t))); return x; }); m.catch(() => this.models.delete(n)); this.models.set(n, m); } return m; }
}
const heads = (k: Look, f: ReturnType<typeof fit>): [string, string, string | undefined, Part['kind']][] => {
  const out: [string, string, string | undefined, Part['kind']][] = [['body', `${BODIES[k.body]!}_body`, undefined, 'body'], ['face', faceFile(k), undefined, 'head']]; if (f.glove) out.push(['glove', `${BODIES[k.body]!}_body`, undefined, 'glove']);
  // hair and beards that would come through a helmet are tucked away under it
  if (k.hair && !f.helm) out.push(['hair', hairFile(k.hair), k.hair === 4 || k.hair > 8 ? undefined : 'head', 'hair']); if (k.beard && !f.closed) out.push(['beard', `beard${k.beard}`, undefined, 'hair']); return out;
};

/** One hero in the world: a crowd of one (or more, in the lab) whose parts can be swapped while it stands there. */
export class HeroBody {
  crowd!: Crowd; private parts = new Map<string, Part>(); private wanted = 0; look!: Look; private body = ''; /** the weapons are put away */ bare = false; /** measures of the bow in the left hand */ bow: Bow | null = null; /** the weapon type in these hands */ arm: ArmId = 'shield';
  constructor(private w: Wardrobe, private scene: THREE.Object3D, private max = 1) {}
  /** without `worn` it shows the class's own set as painted. Returns false when a newer request overtook this one */
  async wear(k: Look, worn?: Worn): Promise<boolean> {
    const n = ++this.wanted, f = fit(k, worn), H = heads(k, f), want: [string, string, string | undefined, Part['kind'], Shown?][] = [...f.shown.map((s) => [s.key, s.m, s.bone, 'gear', s] as [string, string, string | undefined, 'gear', Shown]), ...H];
    const M = await Promise.all(want.map((x) => this.w.model(x[1]))); if (n !== this.wanted) return false; const bi = want.findIndex((x) => x[0] === 'body'), base = M[bi]!, bm = want[bi]![1];
    if (bm !== this.body) { this.crowd?.dispose(); this.parts.clear(); this.body = bm; this.crowd = new Crowd(this.w.sh, withTools(base.rig), this.max, [], fitOf(base)); } /* another body has other bones, so everything is fitted anew */ const names = new Map(want.map((x) => [x[0], x[1]]));
    for (const [key, p] of this.parts) if (names.get(key) !== p.m) { this.crowd.remove(p.mesh); this.parts.delete(key); }
    want.forEach(([key, m, bone, kind, is], i) => { const old = this.parts.get(key); if (old) { old.is = is; return; } const model = M[i]!, meta = model.pack.meta, tint = makeTint(!!meta.dyed || kind === 'hair', kind === 'gear' ? is!.cloth : `#${meta.hair ?? '6b4a30'}`, `#${meta.skin ?? 'c99272'}`), how: How = kind === 'hair' ? 'hair' : is?.held && bone !== 'chest' /* a quiver was made on the mannequin's back */ ? 'held' : 'gear'; tint.soft = kind === 'body'; tint.hem = kind === 'glove'; if (key === 'face') tint.most.value = 1.5; const mesh = this.crowd.add(model, bone, tint, is?.at, how); if (tint.hem) this.crowd.hem(mesh, model); this.parts.set(key, { mesh, tint, kind, m, is }); this.scene.add(mesh); });
    const own = this.parts.get('own'); if (own) this.crowd.parts(own.mesh, M[want.findIndex((x) => x[0] === 'own')]!, (r) => r !== own.is!.leave); this.crowd.parts(this.parts.get('body')!.mesh, base, (r) => !f.under.has(r as Region)); const gl = this.parts.get('glove'); if (gl) { this.crowd.parts(gl.mesh, base, (r) => r === 'wrist' || (!f.under.has('palm') && (r === 'palm' || r === 'finger'))); gl.col = f.glove; gl.tint.wrap.value = f.wrapped ? 1 : 0; } this.parts.get('body')!.tint.tuck.value = names.has('chest') && !names.has('legs') ? 0.013 : 0; this.look = { ...k }; this.arm = WEAPONS[worn?.weapon?.base ?? FIRST[k.cls]]!.arm; this.bow = bowOf(M[want.findIndex((x) => x[0] === 'held0')]?.pack.meta.bow); this.colour(k); this.arms(!this.bare); return true;
  }
  /** puts the weapons away while the camera is on the face */
  arms(on: boolean) { this.bare = !on; for (const p of this.parts.values()) if (p.is?.held) p.mesh.visible = on; }
  /** colours and build change at once, without fetching anything */
  colour(k: Look) {
    this.look = { ...this.look, ...k };
    for (const p of this.parts.values()) { const t = p.tint, s = p.is; if (p.kind === 'gear') t.dyeTo.value.set(s!.mine ? CLOTHS[k.cloth]! : s!.cloth); else t.dyeTo.value.set(HUES[k.hue]!); t.skinTo.value.set(p.col ?? SKINS[k.skin]!); t.girth.value = p.kind === 'body' || (p.kind === 'gear' && !s!.held && !s!.at) ? BUILDS[k.build]! : p.kind === 'glove' ? 0.0028 : 0; const [c, a, r, g] = TRIM[s?.rare ?? -1]; t.trim.value.set(c); t.trimV.value.set(a, r, g); }
  }
  get meshes() { return this.crowd.meshes; }
  /** one held thing out of sight, or back again */
  part(key: string, on: boolean) { const p = this.parts.get(key); if (p) p.mesh.visible = on && !this.bare; }
}
