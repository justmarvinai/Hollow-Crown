/** Button. She sits outside a door in the north until somebody talks to her, runs home by herself, and lies by the fire from then on. The one hound in Hartwood nobody has to fight. */
import { Beast, type BeastRig } from '../anim/beast';
import type { View } from '../anim/actor';
import type { V } from '../anim/v3';
import { height, land, resolve } from '../sim/field';
import { damp, hyp, turn } from '../sim/math';
import type { Show } from './show';

const GONE = 34, FAST = 8.6;
/** the way she runs, until nobody can see her any more */
const HOME: [number, number][] = [[24.4, -50.6], [22.4, -44], [25.6, -34], [30, -24], [36, -10], [40, 6], [46, 24]];
export class Hound {
  private a: Beast | null = null; private v: View = { x: 0, y: 0, z: 0, vx: 0, vz: 0, face: 0, look: null, move: null, t: 0, seq: 0, frozen: false, fall: null }; private s: 'sit' | 'run' | 'lie' | 'gone' = 'gone'; private n = 0; private joy = 0; private up = 0; private eye: V = [0, 0, 0];
  constructor(private w: Show) {}
  reset() { this.a = null; this.s = 'gone'; this.joy = this.up = 0; }
  /** somebody has sat down next to her and told her where to go */
  go(x: number, z: number) { this.s = 'run'; this.n = 0; this.v.x = x; this.v.z = z; this.v.vx = this.v.vz = 0; this.joy = 0.9; this.w.snd.play('bark', { x, z, v: 0.7, r: 0.86, vary: 0.04 }); }
  pet() { this.joy = 4; this.w.snd.play('bark', { v: 0.4, r: 0.9, vary: 0.04 }); }
  /** draws her as one more of the hounds: row = the first free place among them. True if she took it */
  frame(dt: number, row: number): boolean {
    const w = this.w, g = w.g, v = this.v, H = w.heroP; if (land.id !== 'wood' || !w.st.there) return false; const C = w.st.crowds.hound, R = w.st.rigs.hound; if (!C || !R || row >= C.max) return false;
    if (this.s !== 'run') { const f = g.finds.find((q) => q.what === 'button'), n = f ? null : g.wild.nooks.find((q) => q.who === 'button' && g.wild.open(q)), p = f ?? n; if (!p) { this.s = 'gone'; return false; } this.s = f ? 'sit' : 'lie'; v.x = p.x; v.z = p.z; v.face = p.ry ?? 0; v.vx = v.vz = 0; }
    const d = hyp(v.x - H[0], v.z - H[2] + 3); if (d > GONE) { if (this.s === 'run') this.s = 'gone'; this.a = null; return false; } if (!this.a) { this.a = new Beast(R as unknown as BeastRig, 'hound', 0.4, 1.16); this.a.stepped = (_s, p, q) => { if (q > 1) w.footfall(p, q * 0.5, false); }; }
    this.joy = Math.max(0, this.joy - dt); const near = hyp(v.x - H[0], v.z - H[2]), move = this.s === 'sit' || (this.s === 'run' && this.joy > 0) ? (near < 2.6 || this.joy > 0 ? 'glad' : 'sit') : this.s === 'lie' && this.up > 0 ? (this.joy > 0 ? 'glad' : 'sit') : null; this.up = this.s === 'lie' && (this.joy > 0 || near < 3.2) ? 1.6 : Math.max(0, this.up - dt); if (move !== v.move) { v.move = move; v.t = 0; v.seq++; } else v.t = move === 'glad' && v.t > 1 ? v.t - 0.9 + dt : v.t + dt;
    if (this.s === 'run' && this.joy <= 0) { const p = HOME[this.n]; if (!p) this.s = 'gone'; else { const dx = p[0] - v.x, dz = p[1] - v.z, l = hyp(dx, dz); if (l < 1.6) this.n++; v.face = turn(v.face, Math.atan2(dx, dz), 6 * dt); const k = damp(hyp(v.vx, v.vz), FAST, 3, dt); v.vx = Math.sin(v.face) * k; v.vz = Math.cos(v.face) * k; const q = { x: v.x + v.vx * dt, z: v.z + v.vz * dt }; resolve(q, 0.35); v.x = q.x; v.z = q.z; } }
    v.y = height(v.x, v.z); this.eye[0] = H[0]; this.eye[1] = H[1] + 1.4; this.eye[2] = H[2]; v.look = this.s === 'run' || near > 9 ? null : this.eye; this.a.update(dt, v, w.ground, w.wind, { state: this.s === 'lie' && !move ? 'sleep' : '', look: true }); this.a.sk.write(C.palette, row * C.bones * 12); C.fx.set([0, 0, 0, 1.3], row * 4); w.st.marks.press(v.x, v.z, 0.5, this.s === 'run' ? 0.6 : 0.9);
    return true;
  }
}
