/** What only the officers' places need. For the Reeve his body in all its states, the sheaves, the wagon, and crownwort that comes up while you watch; for the Huntmaster him, his bow and his spear. Loaded when you go there, never before the title. */
import * as THREE from 'three/webgpu';
import { height } from '../sim/field';
import { Loader, type Pack } from './assets';
import { Crowd, loadModel } from './crowd';
import { Sprouts } from './flora';
import { withSling } from '../anim/people';
import { makeTint, type Shade } from './shade';
import { propGeo, type buildWorld } from './world';

/** a thing lying somewhere: middle, three axes (columns), how large */
export type Lie = { p: readonly number[]; x: readonly number[]; y: readonly number[]; z: readonly number[]; s: number };
/** the same sheaf many times over: standing, carried, on the maul, in the air */
export class Sheaves {
  static readonly MAX = 30; n = 0;
  constructor(readonly crowd: Crowd) { crowd.fx.fill(0); for (let i = 0; i < Sheaves.MAX; i++) crowd.fx[i * 4 + 3] = 1.1; }
  begin() { this.n = 0; }
  put(l: Lie, gone = 0, flash = 0) { if (this.n >= Sheaves.MAX) return; const o = this.n * 12, P = this.crowd.palette, { s } = l; for (let r = 0; r < 3; r++) { P[o + r * 4] = l.x[r]! * s; P[o + r * 4 + 1] = l.y[r]! * s; P[o + r * 4 + 2] = l.z[r]! * s; P[o + r * 4 + 3] = l.p[r]!; } this.crowd.fx[this.n * 4] = flash; this.crowd.fx[this.n * 4 + 1] = gone; this.n++; }
  /** upright, turned by a, leaning over by b towards where it is turned */
  static stand(x: number, z: number, a: number, b = 0, s = 1, up = 0): Lie { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); return { p: [x, height(x, z) + up, z], x: [ca, 0, -sa], y: [sa * sb, cb, ca * sb], z: [sa * cb, -sb, ca * cb], s }; }
  end() { this.crowd.flush(this.n); }
}
export type Officer = { body: Crowd; /** worn in the first phase, and what comes out in the last */ straw: THREE.Mesh; shard: THREE.Mesh; maul: THREE.Mesh; /** the piece of crown on the ground, once he is gone */ piece: THREE.Mesh; sheaves: Sheaves; wort: Sprouts };

export async function loadOfficer(sh: Shade, world: ReturnType<typeof buildWorld>): Promise<Officer> {
  const L = new Loader(() => {}), [wain, body, straw, shard, maul, sheaf] = await Promise.all([L.pack('world/acre.bin'), loadModel(L, 'reeve'), loadModel(L, 'reeve_straw'), loadModel(L, 'reeve_shard'), loadModel(L, 'reeve_maul'), loadModel(L, 'reeve_sheaf')]); world.more(wain);
  const C = new Crowd(sh, body.rig, 1), S = new Crowd(sh, sheaf.rig, Sheaves.MAX, [{ model: sheaf }]); C.add(body); const o: Officer = { body: C, straw: C.add(straw), shard: C.add(shard), maul: C.add(maul, 'gripR'), piece: new THREE.Mesh(propGeo(wain, 'piece'), sh.kit()), sheaves: new Sheaves(S), wort: new Sprouts(sh, world.plants) };
  o.piece.castShadow = o.piece.receiveShadow = true; o.piece.visible = false; o.piece.rotation.order = 'YXZ'; world.scene.add(...C.meshes, ...S.meshes, o.wort.group, o.piece); return o;
}

/** stick = the spear while it stands or lies somewhere, spear = the same in his hand */
export type Hunter = { body: Crowd; spear: THREE.Mesh; stick: Sheaves; piece: THREE.Mesh; wort: Sprouts };
export async function loadHunter(sh: Shade, world: ReturnType<typeof buildWorld>, wood: Pack): Promise<Hunter> {
  const L = new Loader(() => {}), [body, bow, spear] = await Promise.all([loadModel(L, 'huntmaster'), loadModel(L, 'longbow'), loadModel(L, 'boarspear')]), rig = withSling(body.rig), C = new Crowd(sh, rig, 1), S = new Crowd(sh, spear.rig, Sheaves.MAX, [{ model: spear }]); C.add(body); const t = makeTint(true, '#4a5a34', '#808080'); t.dyeTo.value.set('#3e4a30'); /* the handle has a joint of its own, so that the whole bow can hang on his back */ C.add({ ...bow, rig: { ...bow.rig, names: bow.rig.names.map((n) => (n === 'gripL' ? 'bowH' : n)) } }, undefined, t);
  const o: Hunter = { body: C, spear: C.add(spear, 'gripR'), stick: new Sheaves(S), piece: new THREE.Mesh(propGeo(wood, 'piece2'), sh.kit()), wort: new Sprouts(sh, world.plants) }; o.piece.castShadow = o.piece.receiveShadow = true; o.piece.visible = false; o.piece.rotation.order = 'YXZ'; world.scene.add(...C.meshes, ...S.meshes, o.wort.group, o.piece); return o;
}
