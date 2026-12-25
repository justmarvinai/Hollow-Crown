/** The bench on Mill Hill. As long as somebody sits on it, the camera comes down to them and goes round slowly: the mill and the castle behind them, then both fields in front of them. */
import { height } from '../sim/field';
import { clamp, lerp, ss, TAU } from '../sim/math';
import type { Show, Shot } from './show';

/** seconds until the camera has come down, seconds for once there and back, seconds back up */
const DOWN = 2.8, ROUND = 64, UP = 0.95;
/** where it starts and where it turns round, seen from whoever sits there: 0 is right in front of them, more is towards their right hand */
const FRONT = 0.42, BACK = 2.1;
export class Bench {
  private t = 0; on = false; private cam: Shot = { from: [0, 0, 0], at: [0, 0, 0], fov: 40 }; private a: Shot = { from: [0, 0, 0], at: [0, 0, 0], fov: 34 };
  constructor(private w: Show) {}
  /** right before the picture is put together. True while somebody sits here */
  frame(dt: number) {
    const w = this.w, h = w.g.hero, sits = h.move === 'perch' && h.mt > 0.35; if (!sits) { if (this.on) { this.on = false; w.stageCam = null; w.glide(this.cam, UP); } return false; }
    if (!this.on) { this.on = true; this.t = 0; this.a = w.now(); } this.t += dt; const u = 0.5 - 0.5 * Math.cos((TAU * Math.max(0, this.t - DOWN * 0.6)) / ROUND), q = lerp(FRONT, BACK, u), k = ss(0, 1, clamp(this.t / DOWN)), s = Math.sin(h.face), c = Math.cos(h.face), y = height(h.x, h.z), C = this.cam;
    const r = lerp(3.9, 3.4, u), f = Math.cos(q) * r - 0.4, e = Math.sin(q) * r, x = h.x + s * f - c * e, z = h.z + c * f + s * e, far = ss(0.35, 1, u), to = [h.x + s * (far * 9 - 0.4) - c * lerp(0.1, -1.1, far), y + lerp(1.05, 0.95, far), h.z + c * (far * 9 - 0.4) + s * lerp(0.1, -1.1, far)] as const, eye = Math.max(y + lerp(1.0, 1.75, u), height(x, z) + 0.6);
    C.from = [lerp(this.a.from[0], x, k), lerp(this.a.from[1], eye, k), lerp(this.a.from[2], z, k)]; C.at = [lerp(this.a.at[0], to[0], k), lerp(this.a.at[1], to[1], k), lerp(this.a.at[2], to[2], k)]; C.fov = lerp(this.a.fov, 42, k); w.stageCam = C; w.st.U.open.value.set(0, 0); return true;
  }
  reset() { this.on = false; }
}
