/** What moves inside the two glass vessels: wine-red health on the left; Guard, notes or fire on the right. */
import type { Cls } from '../content/look';
type C3 = [number, number, number]; const rgb = (c: C3, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const RED: [C3, C3, C3] = [[255, 118, 92], [198, 30, 24], [84, 6, 12]], BLUE: [C3, C3, C3] = [[150, 200, 255], [38, 104, 226], [10, 28, 96]];
/** the four pitches of a Cantor, low to high */
export const TONES: C3[] = [[84, 240, 210], [140, 250, 160], [255, 236, 130], [255, 192, 92]];

export class Vessel {
  private level = 1; private lag = 1; private wait = 0; private slosh = 0; private speed = 0; private t = Math.random() * 9; private bub = Array.from({ length: 9 }, () => [Math.random(), Math.random(), Math.random()] as C3); private glow = [0, 0, 0, 0]; private c: CanvasRenderingContext2D;
  constructor(readonly cv: HTMLCanvasElement) { this.c = cv.getContext('2d')!; }
  jolt(k: number) { this.speed += k; }
  private begin() { const s = this.cv.width, c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s); c.setTransform(s / 116, 0, 0, s / 116, s / 2, s / 2); }
  private step(dt: number, want: number) {
    this.t += dt; const d = want - this.level; this.level += d * (1 - Math.exp(-11 * dt)); if (Math.abs(d) > 0.02) this.speed += d * 0.6; if (want < this.lag) { if ((this.wait += dt) > 0.45) this.lag = Math.max(want, this.lag - dt * 0.6); } else { this.lag = want; this.wait = 0; }
    this.speed += (-this.slosh * 46 - this.speed * 2.6) * dt; this.slosh += this.speed * dt; this.slosh = Math.max(-1, Math.min(1, this.slosh));
  }
  private top(l: number) { return 58 - 116 * l; }
  /** one body of liquid up to a height */
  private body(l: number, fill: string | CanvasGradient, amp: number) { const c = this.c, y = this.top(l), t = this.t; c.beginPath(); c.moveTo(-60, 60); for (let x = -60; x <= 60; x += 5) c.lineTo(x, y + (Math.sin(x * 0.075 + t * 2.6) * 1.3 + Math.sin(x * 0.13 - t * 3.4) * 0.8) * amp + this.slosh * x * 0.2); c.lineTo(60, 60); c.closePath(); c.fillStyle = fill; c.fill(); }
  liquid(dt: number, want: number, kind: 'health' | 'guard', pulse = 0, notch = 0) {
    this.step(dt, want); this.begin(); const c = this.c, [hi, mid, lo] = kind === 'health' ? RED : BLUE; c.save(); c.beginPath(); c.arc(0, 0, 57.4, 0, 6.3); c.clip(); const l = this.level, amp = 0.8 + Math.abs(this.slosh) * 5; if (this.lag > l + 0.004) this.body(this.lag, kind === 'health' ? 'rgba(255,226,180,.55)' : 'rgba(210,228,255,.4)', amp);
    if (l > 0.004) {
      const y = this.top(l), g = c.createLinearGradient(0, y, 0, 58); g.addColorStop(0, rgb(mid)); g.addColorStop(0.5, rgb(mid.map((v, i) => (v + lo[i]!) / 2) as C3)); g.addColorStop(1, rgb(lo)); this.body(l, g, amp); c.save(); c.globalCompositeOperation = 'lighter';
      const r = c.createRadialGradient(14, 26, 2, 14, 26, 52); r.addColorStop(0, rgb(hi, 0.42 + pulse * 0.3)); r.addColorStop(1, rgb(hi, 0)); this.body(l, r, amp); for (const b of this.bub) { const q = (this.t * (0.12 + b[1] * 0.16) + b[2]) % 1, by = 56 - q * (56 - y), bx = (b[0] - 0.5) * 80 + Math.sin(this.t * 2 + b[2] * 9) * 3; if (by > y + 3) { c.beginPath(); c.arc(bx, by, 0.9 + b[1] * 1.7, 0, 6.3); c.fillStyle = rgb(hi, 0.34 * Math.sin(q * 3.14)); c.fill(); } } c.restore();
      // the surface, seen from slightly above
      const w = Math.sqrt(Math.max(0, 57.4 ** 2 - y * y)); if (l < 0.97) { c.save(); c.translate(0, y); c.rotate(Math.atan(this.slosh * 0.2)); c.beginPath(); c.ellipse(0, 0, w, w * 0.1 + 1.4, 0, 0, 6.3); const e = c.createLinearGradient(-w, 0, w, 0); e.addColorStop(0, rgb(mid)); e.addColorStop(0.4, rgb(hi)); e.addColorStop(1, rgb(mid)); c.fillStyle = e; c.fill(); c.lineWidth = 0.8; c.strokeStyle = rgb([255, 240, 220], 0.5); c.stroke(); c.restore(); }
    }
    if (notch) { const y = this.top(notch), w = Math.sqrt(57.4 ** 2 - y * y); c.strokeStyle = l >= notch ? 'rgba(255,240,200,.85)' : 'rgba(226,184,104,.6)'; c.lineWidth = 1.3; c.setLineDash([7, 4]); c.beginPath(); c.ellipse(0, y, w, w * 0.08, 0, 0.1, 3.04); c.stroke(); c.setLineDash([]); } c.restore();
  }
  notes(dt: number, on: (number | null)[], choir: number) {
    this.t += dt; this.begin(); const c = this.c, t = this.t; c.save(); c.beginPath(); c.arc(0, 0, 57.4, 0, 6.3); c.clip(); const any = on.filter((x) => x !== null).length, g = c.createRadialGradient(0, 8, 4, 0, 8, 56); g.addColorStop(0, `rgba(60,190,176,${0.16 + any * 0.07 + choir * 0.3})`); g.addColorStop(1, 'rgba(10,50,52,.25)'); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); c.globalCompositeOperation = 'lighter';
    // a stave that sways, brighter the more notes are on it
    for (let i = 0; i < 4; i++) { c.beginPath(); for (let x = -58; x <= 58; x += 4) { const y = -21 + i * 14 + Math.sin(x * 0.05 + t * 1.4 + i * 0.3) * 3.4; if (x === -58) c.moveTo(x, y); else c.lineTo(x, y); } c.strokeStyle = `rgba(226,196,124,${0.2 + any * 0.08 + choir * 0.3})`; c.lineWidth = 1.1; c.stroke(); }
    for (let i = 0; i < 4; i++) { const lit = on[i] !== null && on[i] !== undefined; this.glow[i]! += ((lit ? 1 : 0) - this.glow[i]!) * (1 - Math.exp(-12 * dt)); const k = this.glow[i]!, x = -33 + i * 22, y = 15 - i * 12 + Math.sin(x * 0.05 + t * 1.4) * 3.4 + Math.sin(t * 2.2 + i) * 1.2 * k, s = 6.6 + k * 1.8, C = TONES[lit ? on[i]! : i]!; if (k > 0.03) { const q = c.createRadialGradient(x, y, 1, x, y, 24); q.addColorStop(0, rgb(C, 0.55 * k)); q.addColorStop(1, rgb(C, 0)); c.fillStyle = q; c.fillRect(x - 24, y - 24, 48, 48); } c.beginPath(); c.moveTo(x - s, y - s * 0.72); c.lineTo(x + s, y - s); c.lineTo(x + s, y + s * 0.72); c.lineTo(x - s, y + s); c.closePath(); c.fillStyle = rgb(C, 0.1 + 0.9 * k); c.fill(); c.strokeStyle = rgb([255, 236, 190], 0.35 + 0.6 * k); c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.moveTo(x + s, y - s); c.lineTo(x + s, y + 17); c.stroke(); }
    c.restore();
  }
  private emb = Array.from({ length: 34 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  fire(dt: number, want: number, blood: number, cut: number) {
    this.step(dt, want); this.begin(); const c = this.c, l = this.level, t = this.t; c.save(); c.beginPath(); c.arc(0, 0, 57.4, 0, 6.3); c.clip(); const hot = l > cut ? 1 : 0, b = c.createRadialGradient(0, 60, 4, 0, 60, 40 + 90 * l); b.addColorStop(0, `rgba(255,150,50,${0.5 + 0.4 * l})`); b.addColorStop(0.5, `rgba(190,40,14,${0.25 + 0.4 * l})`); b.addColorStop(1, 'rgba(60,6,2,0)'); c.fillStyle = b; c.fillRect(-60, -60, 120, 120); c.globalCompositeOperation = 'lighter';
    for (const e of this.emb) { const q = (t * (0.75 + e[1]! * 0.8) + e[2]!) % 1, rise = 20 + 100 * l, y = 58 - q * rise, x = (e[0]! - 0.5) * 92 * (1 - q * 0.62) + Math.sin(t * 3 + e[3]! * 9 + q * 5) * 5 * q, r = (4 + 17 * (0.35 + l * 0.65)) * (1 - q) * (0.55 + e[3]! * 0.6), a = Math.sin(Math.min(1, q * 5) * 1.57) * (1 - q) * (0.24 + 0.4 * l); if (r < 0.6) continue; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,${190 + hot * 50 - q * 60},${70 + hot * 110},${a})`); g.addColorStop(0.5, `rgba(255,${100 + hot * 40},24,${a * 0.6})`); g.addColorStop(1, 'rgba(200,20,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r * 1.5, r * 2, r * 3); }
    for (let i = 0; i < 6; i++) { const q = (t * 0.6 + i * 0.17) % 1, a = (1 - q) * l; c.fillStyle = `rgba(255,214,130,${a})`; c.beginPath(); c.arc(Math.sin(i * 2.4 + t) * 30 * (1 - q * 0.4), 50 - q * 104, 1.2, 0, 6.3); c.fill(); } if (blood > 0) { const g = c.createRadialGradient(0, 0, 26, 0, 0, 58); g.addColorStop(0, 'rgba(255,60,20,0)'); g.addColorStop(1, `rgba(255,70,24,${0.55 * Math.min(1, blood * 3) * (0.8 + 0.2 * Math.sin(t * 9))})`); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); }
    c.globalCompositeOperation = 'source-over'; const y = this.top(cut), w = Math.sqrt(57.4 ** 2 - y * y); c.strokeStyle = hot ? 'rgba(255,240,200,.9)' : 'rgba(226,184,104,.55)'; c.lineWidth = 1.3; c.setLineDash([7, 4]); c.beginPath(); c.ellipse(0, y, w, w * 0.12, 0, 0.1, 3.04); c.stroke(); c.setLineDash([]); c.restore();
  }
  show(cls: Cls) { this.level = cls === 'warden' || cls === 'reaver' ? 0 : 1; this.lag = this.level; }
}
