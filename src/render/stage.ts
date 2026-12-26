/** Owns the renderer, the scene and the camera. Everything visual goes through here. */
import * as THREE from 'three/webgpu';
import { fog } from 'three/tsl';
import type { FoeKind } from '../content/moves';
import { height, START, visit, type LandId } from '../sim/field';
import { withBow, type FourLegs } from '../anim/people';
import { Loader, type Pack } from './assets';
import { DEFAULT, type Look } from '../content/look';
import type { Worn } from '../sim/gear';
import { Crowd, loadModel, type Model } from './crowd';
import { HeroBody, Wardrobe } from './heroes';
import { Marks } from './marks';
import { loadHunter, loadOfficer, type Hunter, type Officer } from './officer';
import { makePost, type Post } from './post';
import { makeUniforms, noiseTexture, Shade } from './shade';
import { CardTimer } from './timer';
import { link } from './upload';
import { buildWorld, type Quality } from './world';

export const PRESETS: Record<'low' | 'medium' | 'high' | 'ultra', Quality> = {
  low: { fine: 0.5, density: 0.35, shadow: 1024, samples: 0, ao: false, bloom: false, dpr: 0.8 }, medium: { fine: 0.75, density: 0.6, shadow: 2048, samples: 4, ao: false, bloom: true, dpr: 1 },
  high: { fine: 1, density: 1, shadow: 2048, samples: 4, ao: true, bloom: true, dpr: 1 }, ultra: { fine: 1.5, density: 1.5, shadow: 4096, samples: 4, ao: true, bloom: true, dpr: 1 },
};
/** the people of the field. Officers come with their own arena */
type Cast = [tool: string, most: number, ...hung: [model: string, bone: string][]];
const FOLK: Partial<Record<FoeKind, Cast>> = { harvester: ['scythe', 24], levy: ['bill', 24], birdscarer: ['sling', 8], binder: ['hook', 6], thresher: ['flail', 2],
  sackman: ['', 10, ['floursack', 'sack'], ['sackrag', 'rag']], scarecrow: ['perch', 10], beadle: ['verge', 1], miller: ['axle', 1, ['runner', 'stone']] };

/** the people of Hartwood, and those with four legs. They come with the wood */
const HART: Record<Exclude<FourLegs, never> | 'beater' | 'poacher' | 'berner' | 'thrale', [model: string, ...Cast]> = { hound: ['hound', '', 14], boar: ['boar', '', 6], stag: ['stag', '', 5], gaffer: ['gaffer', '', 1], twelve: ['twelve', '', 1], beater: ['beater', 'stick', 8, ['clapboard', 'gripL']], poacher: ['stalker', 'poacher', 8], berner: ['berner', 'whip', 1], thrale: ['thrale', 'poacher', 1] };

/** the engine only allows shadow lookups per pixel; the graphics card allows them per corner just as well */
function vertexShadows(r: THREE.WebGPURenderer) { const P = Object.getPrototypeOf((r.backend as any).createNodeBuilder(new THREE.Mesh(), r)), old = P.generateTextureCompare; P.generateTextureCompare = function (t: unknown, name: string, uv: string, c: string, d: string, o: string) { return old.call(this, t, name, uv, c, d, o, 'fragment'); }; }

export class Stage {
  renderer!: THREE.WebGPURenderer; cam = new THREE.PerspectiveCamera(34, 1, 0.5, 1400); U = makeUniforms(); marks = new Marks(); shade!: Shade; rigs = {} as Record<FoeKind, Model['rig']>; wardrobe!: Wardrobe; hero!: HeroBody; world!: ReturnType<typeof buildWorld>; crowds = {} as Record<FoeKind, Crowd>; post!: Post; loot!: Pack; /** how large the picture is worked out, share of the full width */ scale = 1; timer!: CardTimer; private grown = true; /** the people in the field arrive while the title is up */ folk: Promise<void> = Promise.resolve(); there = false; /** the houses of the town come in a file of their own, after the title */ private town: Promise<void> | null = null; /** the Reeve and what belongs to him */ officer: Officer | null = null; /** and the Huntmaster */ hunter: Hunter | null = null; private stand: Promise<void> | null = null; private timber: Pack | null = null; private acre: Promise<void> | null = null;
  private env: THREE.Texture | null = null;
  constructor(public canvas: HTMLCanvasElement, public q: Quality) {}

  async load(step: (f: number) => void, look: Look = DEFAULT.warden, worn?: Worn) {
    const r = (this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, forceWebGL: true, powerPreference: 'high-performance' })); await r.init(); vertexShadows(r); this.timer = new CardTimer(r); link(r); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMappingExposure = 0.84;
    const L = new Loader(step), g = (n: string, srgb = false) => L.tex(`ground/${n}.avif`, { srgb, repeat: true, aniso: 8 });
    const [turfC, turfN, pathC, pathN, soilC, soilN, leaf, clouds, flora, props, loot] = await Promise.all([g('turf_c', true), g('turf_n'), g('path_c', true), g('path_n'), g('soil_c', true), g('soil_n'), L.tex('world/leaf.png'), L.tex('world/clouds.webp', { mips: false, repeat: true }), L.pack('world/flora.bin'), L.pack('world/props.bin'), L.pack('world/loot.bin')]);
    const sh = (this.shade = new Shade(this.U, { noise: noiseTexture(), leaf, clouds, turfC, turfN, pathC, pathN, soilC, soilN }, this.marks.tex)); this.loot = loot; this.world = buildWorld(sh, { flora, props, loot }, this.q); this.visit('kingsacre'); const S = this.world.scene;
    const [fc, fd] = sh.fog(); (S as any).fogNode = (fog as any)(fc, fd);
    this.wardrobe = new Wardrobe(sh, L, r); this.hero = new HeroBody(this.wardrobe, S, import.meta.env.MODE === 'lab' ? 24 : 1); await this.hero.wear(look, worn);
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), sh.sky())); const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(s, 0.02, 1, 100).texture; S.environment = this.env; S.environmentIntensity = 0.32;
    this.U.shades.value = this.q.samples || 1; this.post = makePost(r, S, this.cam, this.q, this.U.night as any); this.resize(); await this.world.flora!.ready(START[0], START[1]);
  }
  /** everything a region needs before you can go there */
  /** what belongs to the trades and the livelier country */ private wild: Promise<void> | null = null; country() { return (this.wild ??= new Loader(() => {}).pack('world/wild.bin').then((p) => this.world.loose.join(p), (e) => { this.wild = null; throw e; })); }
  async fetch(id: LandId) { if (id !== 'acre') await this.country(); if (id === 'kingsacre') return; if (id === 'acre') { await (this.acre ??= loadOfficer(this.shade, this.world).then((o) => { this.officer = o; this.rigs.reeve = o.body.rig; this.crowds.reeve = o.body; }, (e) => { this.acre = null; throw e; })); return; } await (this.town ??= new Loader(() => {}).pack('world/town.bin').then((p) => this.world.more(p), (e) => { this.town = null; throw e; })); if (id === 'upper' || id === 'vault') await this.uplands(); if (id === 'wood' || id === 'sett' || id === 'stand') await this.forest(); if (id === 'stand') await (this.stand ??= loadHunter(this.shade, this.world, this.timber!).then((o) => { this.hunter = o; this.rigs.huntmaster = o.body.rig; this.crowds.huntmaster = o.body; }, (e) => { this.stand = null; throw e; })); }
  /** trees, undergrowth, houses and the floor of Hartwood */ private hart: Promise<void> | null = null; forest() { const L = new Loader(() => {}), g = (n: string, srgb = false) => L.tex(`ground/${n}.avif`, { srgb, repeat: true, aniso: 8 }); return (this.hart ??= Promise.all([L.pack('world/wood.bin'), L.pack('world/woodflora.bin'), g('litter_c', true), g('litter_n'), ...(Object.keys(HART) as (keyof typeof HART)[]).map((k) => { const [m, ...c] = HART[k]; return this.join(L, k, m, c); })]).then(([w, f, c, n]) => { this.timber = w; this.world.more(w); this.world.loose.joinWoods(w); this.world.plantsToo(f); this.shade.tx.litC = c; this.shade.tx.litN = n; }, (e) => { this.hart = null; throw e; })); }
  /** houses, cellars and beetles of the Upper Fields and the Undercroft */ private far: Promise<void> | null = null; uplands() { return (this.far ??= new Loader(() => {}).pack('world/fields.bin').then((p) => { this.world.more(p); this.world.loose.joinFields(p); }, (e) => { this.far = null; throw e; })); }
  /** go to a region: the ground, what grows on it, what lies in the grass */
  visit(id: LandId, x?: number, z?: number) { visit(id); this.marks.visit(id); this.U.markRect.value.copy(this.marks.rect); this.world.visit(x ?? START[0], z ?? START[1]); }
  /** everyone you can fight. Not needed for the title, so nobody waits for them there */
  people() {
    const L = new Loader(() => {}), sh = this.shade; void sh; return (this.folk = Promise.all((Object.keys(FOLK) as FoeKind[]).map((k) => this.join(L, k, k, FOLK[k]!))).then(() => { this.there = true; }));
  }
  /** one kind of them: body, what is in their hands, what hangs on them */
  private async join(L: Loader, k: FoeKind, name: string, [tn, most, ...hung]: Cast) {
    const sh = this.shade, [body, tool, ...more] = await Promise.all([loadModel(L, name), tn ? loadModel(L, tn) : null, ...hung.map(([n]) => loadModel(L, n))]); /* what bends has joints of its own */ const own = (m: Model | null) => !!m && m.rig.names.length > 2, rig = tool && tool.rig.names[0] === 'gripL' ? withBow(body.rig) : body.rig; this.rigs[k] = rig; const c = (this.crowds[k] = new Crowd(sh, rig, import.meta.env.MODE === 'lab' && most > 4 ? 24 : most, [{ model: body }, ...(tool ? [{ model: tool, bone: own(tool) ? undefined : 'gripR' }] : []), ...more.map((model, i) => ({ model, bone: hung[i]![1] }))])); this.world.scene.add(...c.meshes);
  }
  /** the window has a new size. The canvas follows right before the next picture: changing it wipes it, and whoever sees it in between sees black */
  resize() { this.grown = true; this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  render(focus: THREE.Vector3, dt: number) {
    if (this.grown) { this.grown = false; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * Math.min(1, this.q.dpr)); this.renderer.setSize(innerWidth, innerHeight, false); }
    this.timer.begin(); this.world.follow(focus); this.world.sky.position.copy(this.cam.position); this.marks.update(dt); this.cam.updateMatrixWorld(); this.world.loose.trim(this.cam); this.world.flora?.update(this.cam); this.world.now.trees?.update(this.cam, focus.x, focus.z); this.U.hero.value.copy(focus); this.post.render(this.scale); this.timer.end();
  }
}
export const ground = (x: number, z: number) => new THREE.Vector3(x, height(x, z), z);
