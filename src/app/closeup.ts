/** Where the camera goes when somebody talks to you: beside you, at the height of their eyes, with room for the words on the right. */
import type { V } from '../anim/v3';
import { CLOSE } from '../content/town';
import { height, resolve } from '../sim/field';
import type { Fight } from '../sim/fight';
import type { Villager } from '../sim/bodies';
import type { Shot } from './show';

const FOV = 25, HALF = Math.tan((FOV * Math.PI) / 360);
/** head = where their head is right now */
export function closeup(g: Fight, v: Villager, head: V): Shot {
  const h = g.hero, C = CLOSE[`${v.who}.${v.doing}`] ?? CLOSE[v.who] ?? {}, a = C.from ?? Math.atan2(h.x - v.x, h.z - v.z), far = C.far ?? 2.55, eye = head[1] + 0.09, at = (t: number, r: number) => ({ x: v.x + Math.sin(a + t) * r, z: v.z + Math.cos(a + t) * r });
  // from the side where nothing stands in the way. The first one lets them look towards the words
  const free = (t: number) => [far * 0.7, far * 0.85, far].every((r) => !resolve(at(t, r), 0.16)), turn = C.turn ?? [-0.6, -0.85, 0.6, 0.85, -0.3, 0.3].find(free) ?? -0.6, c = at(turn, far), s = Math.sin(a + turn), k = Math.cos(a + turn), y = Math.max(eye + (C.up ?? 0.02), height(c.x, c.z) + 0.6);
  // the person stands left of the middle, a third of the picture's height away from it
  const side = HALF * 2 * far * 0.33, drop = HALF * 2 * far * 0.17; return { from: [c.x, y, c.z], at: [v.x + k * side, eye - drop, v.z - s * side], fov: FOV };
}
