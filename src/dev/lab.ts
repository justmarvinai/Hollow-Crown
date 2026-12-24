/** Developer tool, left out of the real game: film strips, stills and slow motion for judging movement. */
import * as THREE from 'three/webgpu';
import type { View } from '../anim/actor';
import { makeActor, type Kind } from '../anim/people';
import { height } from '../sim/field';
import type { Stage } from '../render/stage';

const DT = 1 / 120;
type Act = { t: number; view: (t: number) => Partial<View> };
export function lab(stage: Stage) {
  const flat = (x: number, z: number) => height(x, z), focus = new THREE.Vector3(0, height(0, 0) + 0.9, 0); let clear: (() => void) | null = null;
  const actorAt = (kind: Kind, x: number, z: number, t: number, f: Act['view'], face = 0) => {
    const a = makeActor(kind, stage.kit[kind].rig, x); const at = (s: number): View => { const v = { x, y: 0, z, vx: 0, vz: 0, face, look: null, move: null, t: 0, seq: 0, frozen: false, fall: null, ...f(s) } as View; v.y = flat(v.x, v.z); return v; };
    let p = at(-0.8); for (let s = -0.8; s <= t; s += DT) { const v = at(s); v.vx = (v.x - p.x) / DT; v.vz = (v.z - p.z) / DT; p = v; a.update(DT, v, flat, [1.4, 0, 0.5]); } return a;
  };
  /** the same move, later and later from left to right */
  function strip(kind: Kind, times: number[], f: Act['view'], o: { gap?: number; az?: number; dist?: number; h?: number; fov?: number; face?: number; root?: (t: number) => number } = {}) {
    clear?.(); const gap = o.gap ?? 1.9, n = times.length, c = stage.crowds[kind], z0 = 0; times.forEach((t, i) => { const a = actorAt(kind, (i - (n - 1) / 2) * gap, z0, t, (s) => { const q = f(s); return { ...q, x: (i - (n - 1) / 2) * gap + (q.x ?? 0), z: z0 + (q.z ?? 0) }; }, o.face ?? 0); a.sk.write(c.palette, i * a.sk.n * 12); if (kind !== 'warden') c.fx[i * 4 + 2] = 0.6; });
    for (const k of Object.values(stage.crowds)) k.flush(k === c ? n : 0); stage.world.flora.group.visible = false; clear = () => { stage.world.flora.group.visible = true; }; const W = n * gap, d = o.dist ?? 14, az = o.az ?? 0, h = o.h ?? 1.6, y = height(0, 0); stage.cam.fov = o.fov ?? (2 * Math.atan(W / 2 / d / stage.cam.aspect) * 180) / Math.PI; stage.cam.position.set(Math.sin(az) * d, y + h, Math.cos(az) * d); stage.cam.lookAt(0, y + 0.95, 0); stage.cam.updateProjectionMatrix(); stage.render(focus, 0.016);
  }
  const move = (name: string, z: (t: number) => number = () => 0) => (t: number) => ({ move: t >= 0 ? name : null, t: Math.max(0, t), seq: t >= 0 ? 1 : 0, z: z(t) });
  const run = (v: number, dir = 0) => (t: number) => ({ x: Math.sin(dir) * v * t, z: Math.cos(dir) * v * t });
  function shot(e = [0, 13.3, 9.3], t = [0, 0.9, -0.4], fov = 34) { const y = height(0, 0); stage.cam.fov = fov; stage.cam.position.set(e[0]!, e[1]! + y, e[2]!); stage.cam.lookAt(t[0]!, t[1]! + y, t[2]!); stage.cam.updateProjectionMatrix(); stage.render(focus, 0.016); }
  return { stage, THREE, strip, move, run, shot, actorAt, height };
}
