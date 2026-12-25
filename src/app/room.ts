/** Where you look at your hero while the fight waits: a stone stand far above the field, with the same sun and nobody else around. */
import * as THREE from 'three/webgpu';
import { makeActor } from '../anim/people';
import { MATES, type MateId } from '../content/mates';
import type { HeroBody } from '../render/heroes';
import type { Actor } from '../anim/actor';
import type { V } from '../anim/v3';
import { ARMS, type ArmId } from '../content/arms';
import { MOVES } from '../content/moves';
import { TALL, type Look } from '../content/look';
import { SUN_DIR } from '../render/shade';
import type { Stage } from '../render/stage';
import { T, sst, type Node } from '../render/tsl';
import { propGeo, type Mood } from '../render/world';
import type { Worn } from '../sim/gear';
import { clamp, damp } from '../sim/math';
import { rosette, sceneSvg } from '../ui/veil';

const HIGH = 420, { cos, length, max, min, screenUV, sin, texture, time, uniform, vec2, vec3 } = T;
/** a drawing as a picture for the card. Empty until it is ready */
function drawn(svg: string, w: number, h: number): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c), i = new Image(); t.colorSpace = THREE.SRGBColorSpace; i.onload = () => { c.getContext('2d')!.drawImage(i, 0, 0, w, h); t.needsUpdate = true; }; i.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); return t; }
export class Room {
  on = false; turn = 0; near = 0; private zoom = 0; private g = new THREE.Group(); private a: Actor | null = null; private x = 0; private z = 0; private t = 0; private move: string | null = null; private mt = 0; private seq = 1; private flash = 0; private mid = uniform(new THREE.Vector2(0.5, 0.5)); private wide = uniform(1.78); private want = ''; private arm: ArmId = 'shield'; private sun = 5.2; private feel: Mood = 'noon'; private stand: THREE.Mesh; /** who stands here: you, or somebody who came along */ private h: HeroBody; private mate: MateId | undefined;
  constructor(private st: Stage) { this.h = st.hero;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false }), p: Node = screenUV.sub(this.mid).mul(vec2(this.wide, 1)), d = length(p), k = vec2(min(this.wide.div(16 / 9), 1), min(T.float(16 / 9).div(this.wide), 1)), uv = screenUV.sub(0.5).mul(k).add(0.5), a = time.mul(0.018), q = vec2(p.x.mul(cos(a)).sub(p.y.mul(sin(a))), p.x.mul(sin(a)).add(p.y.mul(cos(a)))).div(0.98).add(0.5), inside = sst(0.5, 0.485, max(q.x.sub(0.5).abs(), q.y.sub(0.5).abs()));
    const scene = texture(drawn(sceneSvg(), 1920, 1080), vec2(uv.x, uv.y.oneMinus())).rgb, rose = texture(drawn(rosette('#ffffff'), 1200, 1200), q).a.mul(inside); const lit = scene.mul(1.25).add(vec3(0.03, 0.15, 0.24).mul(sst(0.75, 0, d)).mul(0.55)).add(vec3(0.06, 0.32, 0.5).mul(rose).mul(0.13)); /* the picture's own grading makes blue bluer. This takes it back, so that these pages look like the others */ m.colorNode = lit.mul(0.66).add(lit.dot(vec3(0.25, 0.5, 0.25)).mul(0.4)).mul(vec3(0.95, 1.05, 0.9)); const back = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 20), m); back.frustumCulled = false;
    const stand = this.stand = new THREE.Mesh(propGeo(st.loot, 'stand'), st.shade.kit()); stand.scale.setScalar(0.84); stand.receiveShadow = stand.castShadow = true; this.g.add(back, stand); this.g.visible = false; st.world.scene.add(this.g);
  }
  enter(x: number, z: number) { this.on = true; this.x = x; this.z = z; this.g.position.set(x, HIGH, z); this.g.visible = true; this.feel = this.st.world.feel; if (this.feel === 'inside' || this.feel === 'out') this.st.world.mood('noon'); this.sun = this.st.world.sun.intensity; this.st.world.sun.intensity = this.sun * 0.62; this.st.renderer.toneMappingExposure = 0.8; this.turn = 0.32; this.near = this.zoom = 0; this.move = null; this.a = null; this.want = ''; }
  /** somebody else steps onto the stone */
  private who(b: HeroBody, m?: MateId) { if (b === this.h) return; this.h.crowd.flush(0); this.h = b; this.mate = m; this.a = null; this.want = ''; this.move = null; }
  leave() { this.who(this.st.hero); this.on = false; this.g.visible = false; this.a = null; this.st.cam.clearViewOffset(); this.st.renderer.toneMappingExposure = 0.84; this.st.world.sun.intensity = this.sun; if (this.feel === 'inside' || this.feel === 'out') this.st.world.mood(this.feel); }
  /** put something on the hero, for good or only to look at. Fetches what is missing first */
  async dress(look: Look, worn: Worn, show: 'weapon' | 'armour' | null = null, body: HeroBody = this.st.hero, mate?: MateId) {
    this.who(body, mate); const k = JSON.stringify([look, Object.values(worn).map((i) => i && [i.base, i.rare]), Object.keys(worn)]); if (k === this.want && !show) return; this.want = k; if (!(await body.wear({ ...look }, worn)) || !this.on || this.h !== body) return; this.fits(); if (show === 'armour') this.flash = 0.55; if (show === 'weapon') { this.move = ARMS[body.arm].chain[0]!; this.mt = 0; this.seq++; this.flash = 0.3; }
  }
  /** the bow that is really in the hand, and every javelin where it belongs */
  private fits() { const b = this.h.bow; if (b) this.a?.sk.string?.set(b); this.h.part('held0', true); }
  /** an arrow, while the string is pulled */
  private nocked() { const s = this.a!.sk, L = this.st.world.loose; if (!s.string) return; L.begin(); if (s.on) { const d = s.aim, n = 0.78 * s.size; L.put('arrow', s.nock[0] + d[0] * n, s.nock[1] + d[1] * n, s.nock[2] + d[2] * n, Math.atan2(d[0], d[2]), -Math.asin(clamp(d[1], -1, 1)), 0, s.size); } L.end(); }
  /** box = where on the page the hero stands. Without one there is only the light */
  frame(dt: number, box: { x: number; y: number; w: number; h: number } | null) {
    const st = this.st, L = this.h.look, W = this.h.crowd, y = HIGH, H = innerHeight; this.stand.visible = !!box; if (!box) { W.flush(0); const c = st.cam; c.fov = 22; c.position.set(this.x, y + 1, this.z + 6); c.lookAt(this.x, y + 1, this.z); c.setViewOffset(innerWidth, H, 0, 0, innerWidth, H); this.mid.value.set(0.36, 0.5); this.wide.value = innerWidth / H; st.post.hurt.value = st.post.flash.value = 0; st.render(new THREE.Vector3(this.x, y + 0.9, this.z), 0); return; } const at = Math.atan2(SUN_DIR.x, SUN_DIR.z) + 0.72; this.t += dt; if (this.a?.sk.def !== W.rig || this.arm !== this.h.arm) { this.arm = this.h.arm; this.a = this.mate ? makeActor(MATES[this.mate].body, W.rig, 0, TALL[L.tall] ?? 1, this.arm, L.own, this.mate) : makeActor(L.cls, W.rig, 0, TALL[L.tall] ?? 1, this.arm); this.fits(); for (let i = 0; i < 24; i++) this.pose(1 / 60, at); } if (this.move && (this.mt += dt) > MOVES[this.move]!.dur * 0.98) this.move = null;
    this.a.skirt = W.skirt; this.pose(dt, at); this.nocked(); W.put(this.a.sk); this.flash = damp(this.flash, 0, 9, dt); W.fx.set([this.flash, 0, 0, this.mate ? 1 : 0.84], 0); W.flush(1); if (this.mate && this.h.bare) this.h.arms(true); this.zoom = damp(this.zoom, this.near, 7, dt);
    const k = this.zoom, tall = 2.62 + (0.85 - 2.62) * k, up = 0.83 + ((1.62 * (TALL[L.tall] ?? 1)) - 0.83) * k, fov = 22, D = (tall * (H / box.h)) / (2 * Math.tan((fov * Math.PI) / 360)), c = st.cam, e = 0.10 * (1 - k); c.fov = fov; c.position.set(this.x + Math.sin(at) * D * Math.cos(e), y + up + Math.sin(e) * D, this.z + Math.cos(at) * D * Math.cos(e)); c.lookAt(this.x, y + up, this.z); c.setViewOffset(innerWidth, H, innerWidth / 2 - (box.x + box.w / 2), H / 2 - (box.y + box.h / 2), innerWidth, H);
    this.mid.value.set((box.x + box.w / 2) / innerWidth, (box.y + box.h * 0.45) / H); this.wide.value = innerWidth / H; st.post.hurt.value = st.post.flash.value = 0; st.render(new THREE.Vector3(this.x, y + 0.9, this.z), 0);
  }
  /** only the face, cut out of a picture nobody sees. Whoever is meant has to stand here already */
  bust(size = 200): string {
    const k = this.near, H = innerHeight, S = Math.min(H, innerWidth); this.near = this.zoom = 1; this.turn = 0.3; this.frame(1 / 60, { x: innerWidth / 2 - S / 2, y: 0, w: S, h: H }); this.near = this.zoom = k;
    try { const from = this.st.canvas, q = from.width / innerWidth, c = document.createElement('canvas'), w = H * 0.5; c.width = c.height = size; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(from, (innerWidth / 2 - w / 2) * q, (H * 0.44 - w / 2) * q, w * q, w * q, 0, 0, size, size); return c.toDataURL('image/webp', 0.9); } catch { return ''; }
  }
  private pose(dt: number, at: number) { const y = HIGH, eye: V = [this.x + Math.sin(at + clamp(this.turn, -0.9, 0.9) * 0.4) * 5, y + 1.5 + Math.sin(this.t * 0.4) * 0.1, this.z + Math.cos(at) * 5]; this.a!.update(dt, { x: this.x, y, z: this.z, vx: 0, vz: 0, face: at + this.turn, look: Math.abs(this.turn) < 1.5 ? eye : null, move: this.move, t: this.mt, seq: this.seq, frozen: false, fall: null, calm: this.move ? 0 : 1 }, () => y, [0.5, 0, 0.15]); }
}
