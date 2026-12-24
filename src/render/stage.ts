/** Owns the renderer, the scene and the camera. Everything visual goes through here. */
import * as THREE from 'three/webgpu';
import { fog } from 'three/tsl';
import type { FoeKind } from '../content/moves';
import { height, START } from '../sim/field';
import { Loader } from './assets';
import { DEFAULT, type Look } from '../content/look';
import { Crowd, loadModel, type Model } from './crowd';
import { HeroBody, Wardrobe } from './heroes';
import { Marks } from './marks';
import { makePost, type Post } from './post';
import { makeUniforms, noiseTexture, Shade } from './shade';
import { buildWorld, type Quality } from './world';

export const PRESETS: Record<'low' | 'medium' | 'high' | 'ultra', Quality> = {
  low: { density: 0.35, shadow: 1024, samples: 0, ao: false, bloom: false, dpr: 0.8 }, medium: { density: 0.6, shadow: 2048, samples: 4, ao: false, bloom: true, dpr: 1 },
  high: { density: 1, shadow: 2048, samples: 4, ao: true, bloom: true, dpr: 1 }, ultra: { density: 1.5, shadow: 4096, samples: 4, ao: true, bloom: true, dpr: 1 },
};
const FOLK: Record<FoeKind, [string, number]> = { harvester: ['scythe', 24], levy: ['bill', 24], birdscarer: ['sling', 8], binder: ['hook', 6], thresher: ['flail', 2] };

export class Stage {
  renderer!: THREE.WebGPURenderer; cam = new THREE.PerspectiveCamera(34, 1, 0.5, 1400); U = makeUniforms(); marks = new Marks(); shade!: Shade; rigs = {} as Record<FoeKind, Model['rig']>; wardrobe!: Wardrobe; hero!: HeroBody; world!: ReturnType<typeof buildWorld>; crowds = {} as Record<FoeKind, Crowd>; post!: Post; scale = 1;
  private env: THREE.Texture | null = null;
  constructor(public canvas: HTMLCanvasElement, public q: Quality) {}

  async load(step: (f: number) => void, look: Look = DEFAULT.warden) {
    const r = (this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, forceWebGL: true, powerPreference: 'high-performance' })); await r.init(); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMappingExposure = 0.84;
    const L = new Loader(step), g = (n: string, srgb = false) => L.tex(`ground/${n}.avif`, { srgb, repeat: true, aniso: 8 }), m = (n: string) => loadModel(L, n);
    const FOLK_K = Object.keys(FOLK) as FoeKind[], folk = FOLK_K.map((k) => Promise.all([m(k), m(FOLK[k][0])]));
    const [turfC, turfN, pathC, pathN, soilC, soilN, leaf, clouds, flora, props] = await Promise.all([g('turf_c', true), g('turf_n'), g('path_c', true), g('path_n'), g('soil_c', true), g('soil_n'), L.tex('world/leaf.png'), L.tex('world/clouds.webp', { mips: false, repeat: true }), L.pack('world/flora.bin'), L.pack('world/props.bin')]);
    this.U.markRect.value.copy(Marks.rect); const sh = (this.shade = new Shade(this.U, { noise: noiseTexture(), leaf, clouds, turfC, turfN, pathC, pathN, soilC, soilN }, this.marks.tex)); this.world = buildWorld(sh, { flora, props }, this.q, START); const S = this.world.scene;
    const [fc, fd] = sh.fog(); (S as any).fogNode = (fog as any)(fc, fd);
    this.wardrobe = new Wardrobe(sh, L); this.hero = new HeroBody(this.wardrobe, S, import.meta.env.MODE === 'lab' ? 24 : 1); await Promise.all([this.hero.wear(look), ...folk.map(async (p, i) => { const k = FOLK_K[i]!, [body, tool] = await p; this.rigs[k] = body.rig; const c = (this.crowds[k] = new Crowd(sh, body.rig, import.meta.env.MODE === 'lab' ? 24 : FOLK[k][1], [{ model: body }, { model: tool, bone: k === 'thresher' ? undefined : 'gripR' }])); S.add(...c.meshes); })]);
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), sh.sky())); const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(s, 0.02, 1, 100).texture; S.environment = this.env; S.environmentIntensity = 0.32;
    this.post = makePost(r, S, this.cam, this.q); this.resize(); await this.world.flora.ready(START[0], START[1]);
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * Math.min(1, this.q.dpr) * this.scale); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  render(focus: THREE.Vector3, dt: number) { this.world.follow(focus); this.world.sky.position.copy(this.cam.position); this.marks.update(dt); this.cam.updateMatrixWorld(); this.world.flora.update(this.cam); this.U.hero.value.copy(focus); this.post.render(); }
}
export const ground = (x: number, z: number) => new THREE.Vector3(x, height(x, z), z);
