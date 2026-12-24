import * as THREE from 'three/webgpu';
import { height } from './sim/field';
import { PRESETS, Stage } from './render/stage';

const stage = new Stage(document.querySelector('canvas')!, PRESETS.high);
await stage.load(() => {});
const c = stage.crowds.warden, b = c.body.rig.bind, k = c.bones, y = height(0, 0);
for (let i = 0; i < k; i++) c.palette.set([1, 0, 0, 0, 0, 1, 0, y, 0, 0, 1, 0], i * 12); void b; c.flush(1);
const focus = new THREE.Vector3(0, y + 0.9, 0);
(globalThis as any).HC = { stage, THREE, shot(e = [0, 13.3, 9.3], t = [0, 0.9, -0.4], fov = 34) { stage.cam.fov = fov; stage.cam.position.set(e[0]!, e[1]! + y, e[2]!); stage.cam.lookAt(t[0]!, t[1]! + y, t[2]!); stage.cam.updateProjectionMatrix(); stage.render(focus, 0.016); } };
