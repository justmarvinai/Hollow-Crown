/** Owns the renderer, the scene and the camera. Everything visual goes through here. */
import * as THREE from 'three/webgpu';
import { fog } from 'three/tsl';
import { height } from '../sim/field';
import { Loader } from './assets';
import { Crowd, loadModel, type Model } from './crowd';
import { Marks } from './marks';
import { makePost, type Post } from './post';
import { makeUniforms, noiseTexture, Shade } from './shade';
import { buildWorld, type Quality } from './world';

export const PRESETS: Record<'low' | 'medium' | 'high' | 'ultra', Quality> = {
  low: { density: 0.35, shadow: 1024, samples: 0, ao: false, bloom: false, dpr: 0.8 }, medium: { density: 0.6, shadow: 2048, samples: 4, ao: false, bloom: true, dpr: 1 },
  high: { density: 1, shadow: 2048, samples: 4, ao: true, bloom: true, dpr: 1 }, ultra: { density: 1.5, shadow: 4096, samples: 4, ao: true, bloom: true, dpr: 1.25 },
};
export type Kit = { warden: Model; sword: Model; shield: Model; harvester: Model; levy: Model; scythe: Model; bill: Model };

export class Stage {
  renderer!: THREE.WebGPURenderer; cam = new THREE.PerspectiveCamera(34, 1, 0.5, 1400); U = makeUniforms(); marks = new Marks(); shade!: Shade; kit!: Kit; world!: ReturnType<typeof buildWorld>; crowds!: Record<'warden' | 'harvester' | 'levy', Crowd>; post!: Post; scale = 1;
  private env: THREE.Texture | null = null;
  constructor(public canvas: HTMLCanvasElement, public q: Quality) {}

  async load(step: (f: number) => void) {
    const r = (this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, forceWebGL: true, powerPreference: 'high-performance' })); await r.init(); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMappingExposure = 0.84;
    const L = new Loader(step), g = (n: string, srgb = false) => L.tex(`ground/${n}.avif`, { srgb, repeat: true, aniso: 8 }), m = (n: string) => loadModel(L, n);
    const [turfC, turfN, pathC, pathN, soilC, soilN, leaf, clouds, flora, props, warden, sword, shield, harvester, levy, scythe, bill] = await Promise.all([g('turf_c', true), g('turf_n'), g('path_c', true), g('path_n'), g('soil_c', true), g('soil_n'), L.tex('world/leaf.png'), L.tex('world/clouds.webp', { mips: false, repeat: true }), L.pack('world/flora.bin'), L.pack('world/props.bin'), m('warden'), m('sword'), m('shield'), m('harvester'), m('levy'), m('scythe'), m('bill')]);
    this.kit = { warden, sword, shield, harvester, levy, scythe, bill }; this.U.markRect.value.copy(Marks.rect); const sh = (this.shade = new Shade(this.U, { noise: noiseTexture(), leaf, clouds, turfC, turfN, pathC, pathN, soilC, soilN }, this.marks.tex)); this.world = buildWorld(sh, { flora, props }, this.q); const S = this.world.scene;
    const [fc, fd] = sh.fog(); (S as any).fogNode = (fog as any)(fc, fd);
    this.crowds = { warden: new Crowd(sh, warden, [{ model: sword, bone: 'gripR' }, { model: shield, bone: 'gripL' }], import.meta.env.MODE === 'lab' ? 24 : 2), harvester: new Crowd(sh, harvester, [{ model: scythe, bone: 'gripR' }], 24), levy: new Crowd(sh, levy, [{ model: bill, bone: 'gripR' }], 24) }; for (const c of Object.values(this.crowds)) S.add(...c.meshes);
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), sh.sky())); const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(s, 0.02, 1, 100).texture; S.environment = this.env; S.environmentIntensity = 0.32;
    this.post = makePost(r, S, this.cam, this.q); this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * Math.min(1, this.q.dpr) * this.scale); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  render(focus: THREE.Vector3, dt: number) { this.world.follow(focus); this.world.sky.position.copy(this.cam.position); this.marks.update(dt); this.cam.updateMatrixWorld(); this.world.flora.update(this.cam); this.U.hero.value.copy(focus); this.post.render(); }
}
export const ground = (x: number, z: number) => new THREE.Vector3(x, height(x, z), z);
