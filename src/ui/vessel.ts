/** What fills the two stones beside the bar: health on the left; Guard, notes, Momentum or Aim on the right. Same cut facets as the rest of the interface. */
import type { Cls } from '../content/look';
import { picture } from './art';
type C3 = [number, number, number]; const rgb = (c: C3, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, mix = (c: C3, k: number): C3 => c.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))) as C3;
/** the four pitches of a Cantor, low to high */
export const TONES: C3[] = [[38, 224, 196], [96, 230, 110], [255, 216, 72], [255, 150, 58]];
/** where each stone sits in orbs.avif */
const STONE = { empty: 0, health: 1, guard: 2, verse: 3, fire: 4, aim: 5 } as const; const R = 58;

export class Vessel {
  private level = 1; private lag = 1; private wait = 0; private slosh = 0; private speed = 0; private t = Math.random() * 9; private glow = [0, 0, 0, 0]; private c: CanvasRenderingContext2D; private bits = Array.from({ length: 11 }, () => [Math.random(), Math.random(), Math.random()] as C3);
  constructor(readonly cv: HTMLCanvasElement) { this.c = cv.getContext('2d')!; }
  jolt(k: number) { this.speed += k; }
  private begin() { const s = this.cv.width, c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s); c.setTransform(s / 116, 0, 0, s / 116, s / 2, s / 2); c.save(); c.beginPath(); c.arc(0, 0, R, 0, 6.3); c.clip(); }
  private stone(k: keyof typeof STONE) { this.c.drawImage(picture('orbs'), STONE[k] * 256, 0, 256, 256, -64, -64, 128, 128); }
  private step(dt: number, want: number) {
    this.t += dt; const d = want - this.level; this.level += d * (1 - Math.exp(-11 * dt)); if (Math.abs(d) > 0.02) this.speed += d * 0.6; if (want < this.lag) { if ((this.wait += dt) > 0.45) this.lag = Math.max(want, this.lag - dt * 0.6); } else { this.lag = want; this.wait = 0; }
    this.speed += (-this.slosh * 46 - this.speed * 2.6) * dt; this.slosh += this.speed * dt; this.slosh = Math.max(-1, Math.min(1, this.slosh));
  }
  private top(l: number) { return R - 2 * R * l; }
  /** the surface: a few straight pieces, like everything here */
  private edge(l: number, amp: number) { const y = this.top(l), t = this.t, o: [number, number][] = []; for (let i = 0; i <= 6; i++) { const x = -60 + i * 20; o.push([x, y + Math.sin(i * 1.9 + t * 2.4) * amp + this.slosh * x * 0.24]); } return o; }
  private under(e: [number, number][], drop = 0) { const c = this.c; c.beginPath(); c.moveTo(-61, 61); for (const [x, y] of e) c.lineTo(x, y + drop); c.lineTo(61, 61); c.closePath(); }
  private band(e: [number, number][], h: number, col: string) { const c = this.c; c.beginPath(); e.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); for (let i = e.length - 1; i >= 0; i--) c.lineTo(e[i]![0], e[i]![1] + h * (i % 2 ? 1 : 0.6)); c.closePath(); c.fillStyle = col; c.fill(); }
  private mark(at: number, on: boolean) { const c = this.c, y = this.top(at), w = Math.sqrt(R * R - y * y); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w, y - 6); c.lineTo(s * (w - 13), y); c.lineTo(s * w, y + 6); c.closePath(); c.fillStyle = on ? '#fff3b0' : '#efae36'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#3a1810'; c.stroke(); } c.fillStyle = on ? 'rgba(255,243,176,.7)' : 'rgba(255,219,98,.3)'; c.fillRect(-w + 12, y - 0.8, 2 * w - 24, 1.6); }
  liquid(dt: number, want: number, kind: 'health' | 'guard', pulse = 0, notch = 0) {
    this.step(dt, want); this.begin(); const c = this.c, l = this.level, amp = l > 0.985 ? 0 : 1.2 + Math.abs(this.slosh) * 5; this.stone('empty');
    if (this.lag > l + 0.004) { c.save(); this.under(this.edge(this.lag, amp)); c.clip(); this.stone(kind); c.fillStyle = 'rgba(255,244,214,.62)'; c.fillRect(-64, -64, 128, 128); c.restore(); }
    if (l > 0.004) { const e = this.edge(l, amp); c.save(); this.under(e); c.clip(); this.stone(kind); if (pulse > 0) { c.fillStyle = `rgba(255,255,255,${0.26 * pulse})`; c.fillRect(-64, -64, 128, 128); } c.restore(); if (l < 0.985) this.band(e, 6, kind === 'health' ? 'rgba(255,176,160,.85)' : 'rgba(178,220,255,.9)'); }
    if (notch) this.mark(notch, l >= notch); c.restore();
  }
  /** a cut note: a slanted stone with a table and four sides */
  private note(x: number, y: number, s: number, C: C3, k: number) {
    const c = this.c, o: [number, number][] = [[-1.25, -0.72], [1.25, -1.08], [1.25, 0.72], [-1.25, 1.08]], at = (i: number, z: number): [number, number] => [x + o[i & 3]![0] * s * z, y + o[i & 3]![1] * s * z]; const face = (P: [number, number][], f: string) => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = f; c.fill(); };
    face([at(0, 1.3), at(1, 1.3), at(2, 1.3), at(3, 1.3)], `rgba(6,24,34,${0.55 + 0.35 * k})`); const a = 0.2 + 0.8 * k, B: C3 = k > 0.05 ? C : [120, 170, 176]; [0.55, -0.12, -0.42, 0.2].forEach((v, i) => face([at(i, 1), at(i + 1, 1), at(i + 1, 0.5), at(i, 0.5)], rgb(mix(B, v), a))); face([at(0, 0.5), at(1, 0.5), at(2, 0.5), at(3, 0.5)], rgb(mix(B, 0.24), a));
  }
  notes(dt: number, on: (number | null)[], choir: number) {
    this.t += dt; this.begin(); const c = this.c, t = this.t; this.stone('verse'); if (choir) { c.fillStyle = `rgba(120,255,230,${0.24 + 0.1 * Math.sin(t * 5)})`; c.fillRect(-64, -64, 128, 128); }
    const N = on.length, z = N > 4 ? 0.74 : 1; for (let i = 0; i < N; i++) { const lit = on[i] !== null && on[i] !== undefined; this.glow[i] ??= 0; this.glow[i]! += ((lit ? 1 : 0) - this.glow[i]!) * (1 - Math.exp(-14 * dt)); const k = this.glow[i]!, x = -31 + (i * 61.8) / (N - 1), y = 13 - (i * 39) / (N - 1) + Math.sin(t * 2.2 + i) * 1.6 * k, C = TONES[(lit ? on[i]! : i) % 4]!; if (k > 0.03) { const q = c.createRadialGradient(x, y, 1, x, y, 26); q.addColorStop(0, rgb(C, 0.6 * k)); q.addColorStop(1, rgb(C, 0)); c.fillStyle = q; c.fillRect(x - 26, y - 26, 52, 52); } this.note(x, y, 9.4 * z * (0.86 + 0.24 * k + (lit ? 0.5 * (1 - k) : 0)), C, k); }
    c.restore();
  }
  fire(dt: number, want: number, blood: number, cut: number) {
    this.step(dt, want); this.begin(); const c = this.c, l = this.level, t = this.t, hot = l > cut; this.stone('empty');
    if (l > 0.01) {
      const tongue = (h: number, sp: number, ph: number) => { const y = this.top(l), o: [number, number][] = []; for (let i = 0; i <= 12; i++) { const x = -60 + i * 10; o.push([x, y - (i % 2 ? 1 : 0) * h * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.3 + ph + t * sp))) + this.slosh * x * 0.2 + 3]); } return o; };
      this.under(tongue(10 + 30 * l, 5.2, 0)); c.fillStyle = hot ? '#ff5a1e' : '#c43416'; c.fill(); this.under(tongue(6 + 18 * l, 6.4, 2), 5); c.fillStyle = hot ? '#ffb42e' : '#f0721e'; c.fill(); c.save(); this.under(tongue(3 + 8 * l, 7.2, 4), 11); c.clip(); this.stone('fire'); c.restore();
      for (const b of this.bits) { const q = (t * (0.5 + b[1] * 0.6) + b[2]) % 1, x = (b[0] - 0.5) * 84 * (1 - q * 0.4), y = this.top(l) + 8 - q * (22 + 60 * l), s = (2 + b[1] * 2.6) * (1 - q); c.beginPath(); c.moveTo(x, y - s * 1.5); c.lineTo(x + s, y); c.lineTo(x, y + s * 1.5); c.lineTo(x - s, y); c.closePath(); c.fillStyle = b[2] > 0.5 ? '#ffe08a' : '#ff9a3c'; c.fill(); }
    }
    if (blood > 0) { const g = c.createRadialGradient(0, 0, 26, 0, 0, R); g.addColorStop(0, 'rgba(255,40,20,0)'); g.addColorStop(1, `rgba(255,50,24,${0.7 * Math.min(1, blood * 3) * (0.8 + 0.2 * Math.sin(t * 9))})`); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); } this.mark(cut, hot); c.restore();
  }
  /** the eye of a feather: it opens as Aim grows, and its middle turns to gold once there is enough for the shot on R. Four pointers close in while something is loaded */
  aim(dt: number, want: number, need: number, load: number, clean: boolean) {
    this.step(dt, want); this.begin(); const c = this.c, l = this.level, t = this.t, N = 12, a0 = 0.26 + this.slosh * 0.5, gold = need > 0 && l >= need, E = l < 0.004 ? 0 : 9 + 45 * l; this.stone('aim'); this.glow[0]! += ((gold ? 1 : 0) - this.glow[0]!) * (1 - Math.exp(-9 * dt)); const g = this.glow[0]!;
    const at = (r: number, i: number): [number, number] => [Math.cos(a0 + (i / N) * 6.2832) * r, Math.sin(a0 + (i / N) * 6.2832) * r], face = (r0: number, r1: number, C: C3, k = 0) => { for (let i = 0; i < N; i++) { const q = a0 + ((i + 0.5) / N) * 6.2832; c.beginPath(); c.moveTo(...at(r0, i)); c.lineTo(...at(r0, i + 1)); c.lineTo(...at(r1, i + 1)); c.lineTo(...at(r1, i)); c.closePath(); c.fillStyle = rgb(mix(C, k + 0.3 * Math.cos(q + 2.2) + (i % 2 ? 0.05 : -0.05))); c.fill(); } };
    if (E) { const q = c.createRadialGradient(0, 0, E * 0.7, 0, 0, E + 14); q.addColorStop(0, `rgba(214,160,255,${0.5 + 0.2 * g})`); q.addColorStop(1, 'rgba(214,160,255,0)'); c.fillStyle = q; c.fillRect(-64, -64, 128, 128); face(E, E * 0.9, [255, 206, 92]); face(E * 0.9, E * 0.64, [160, 88, 240]); face(E * 0.64, E * 0.38, [28, 186, 124]); const m: C3 = [38 + 217 * g, 108 + 96 * g, 236 - 176 * g].map(Math.round) as C3; face(E * 0.38, E * 0.16, m, 0.08); face(E * 0.16, 0, m, 0.42 + 0.12 * Math.sin(t * 4) * g); }
    if (need > 0) { const r = 9 + 45 * need; for (let i = 0; i < 4; i++) { const q = 0.785 + i * 1.5708, x = Math.cos(q), y = Math.sin(q); c.beginPath(); c.moveTo(x * (r - 3), y * (r - 3)); c.lineTo(x * (r + 5) - y * 4.5, y * (r + 5) + x * 4.5); c.lineTo(x * (r + 5) + y * 4.5, y * (r + 5) - x * 4.5); c.closePath(); c.fillStyle = l >= need ? '#fff3b0' : '#c99a4a'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = '#2a1238'; c.stroke(); } }
    if (load > 0) { const r = 56 - 40 * Math.min(1, load), w = clean ? 7 : 5; for (let i = 0; i < 4; i++) { const q = i * 1.5708, x = Math.cos(q), y = Math.sin(q); c.beginPath(); c.moveTo(x * r, y * r); c.lineTo(x * (r + 17) - y * w, y * (r + 17) + x * w); c.lineTo(x * (r + 17) + y * w, y * (r + 17) - x * w); c.closePath(); c.fillStyle = clean ? '#fff6c8' : '#efe4ff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#2a1238'; c.stroke(); } if (clean) { c.fillStyle = 'rgba(255,240,180,.28)'; c.fillRect(-64, -64, 128, 128); } }
    c.restore();
  }
  show(cls: Cls) { this.level = cls === 'cantor' ? 1 : 0; this.lag = this.level; }
}
