/** What hangs over people's heads in town: a sign when they want something, their name when you are near, and what they mutter as you pass. Drawn on the same sheet as the enemies' bars. */
import { TALK, type FolkId } from '../content/town';
import { FOLK_TEXT } from '../content/text/town';
import type { V } from '../anim/v3';
import type { Fight } from '../sim/fight';
import type { Villager } from '../sim/bodies';
import { clamp } from '../sim/math';
import { pin } from './chart';

type Said = { who: FolkId; text: string; t: number; most: number };
export class People {
  /** where a head is in the picture. Set by the game */ head: (v: Villager) => V = (v) => [v.x, 1.7, v.z]; private near = new Map<FolkId, number>(); private said: Said | null = null; private quiet = 3; private last = new Map<FolkId, number>(); private time = 0;
  draw(c: CanvasRenderingContext2D, dt: number, G: Fight, at: (x: number, y: number, z: number) => readonly [number, number], k: number, /** something is being announced in the upper middle: names there step back */ busy = false) {
    const h = G.hero; this.time += dt; this.quiet -= dt; if (this.said && ((this.said.t += dt) > this.said.most || !G.folk.some((v) => v.who === this.said!.who))) { this.said = null; this.quiet = 5 + Math.random() * 5; } const far = (v: Villager) => Math.hypot(v.x - h.x, v.z - h.z);
    // somebody says something, one at a time, and not the same thing twice in a row
    if (!this.said && this.quiet <= 0 && !G.talking) { const L = G.folk.filter((v) => FOLK_TEXT[v.who].barks && far(v) < TALK.bark && far(v) > (v.passing ? 0 : 2.6)), v = L[Math.floor(Math.random() * L.length)]; if (v) { const B = FOLK_TEXT[v.who].barks!, n = ((this.last.get(v.who) ?? Math.floor(Math.random() * B.length)) + 1) % B.length; this.last.set(v.who, n); this.said = { who: v.who, text: B[n]!, t: 0, most: 2.2 + B[n]!.length * 0.045 }; } else this.quiet = 0.5; }
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const v of G.folk) {
      const d = far(v); if (d > 26) continue; const u = clamp((this.near.get(v.who) ?? 0) + (d < 5.2 ? dt : -dt) * 5); this.near.set(v.who, u); const p = this.head(v), [x, y0] = at(p[0], p[1] + 0.42, p[2]); let y = y0; const back = busy && y < 330 * k && Math.abs(x - innerWidth / 2) < 420 * k ? 0.12 : 1, F = FOLK_TEXT[v.who], sign = G.story.sign(v.who), said = this.said?.who === v.who ? this.said : null;
      if (u > 0.02 && !v.passing) { const z = 22 * k; c.globalAlpha = u * back; c.font = `600 ${z * 0.8}px 'Grenze'`; c.strokeStyle = '#0a1428e0'; c.lineWidth = z * 0.2; c.strokeText(F.trade, x, y); c.fillStyle = '#ffdf9a'; c.fillText(F.trade, x, y); c.font = `700 ${z}px 'Grenze'`; c.lineWidth = z * 0.24; c.strokeText(F.name, x, y - z * 0.9); c.fillStyle = '#ffffff'; c.fillText(F.name, x, y - z * 0.9); c.globalAlpha = 1; y -= z * 1.95 * u; }
      if (sign && !said && back === 1) { const b = Math.sin(this.time * 3 + v.x) * 3 * k, s = 46 * k; pin(c, sign, x, y - s * 0.42 + b, s); } if (said) plate(c, said, x, y - 6 * k, k);
    }
  }
}
/** what somebody says, on a plate that points at them. It never leaves the picture */
export function plate(c: CanvasRenderingContext2D, s: { text: string; t: number; most: number }, x0: number, y0: number, k: number) {
  const z = 20 * k, a = Math.min(1, s.t * 7, (s.most - s.t) * 5), pop = 1 - 0.12 * (1 - Math.min(1, s.t * 7)) ** 2; c.save(); c.globalAlpha = Math.max(0, a); c.font = `600 ${z}px 'Grenze'`; const w = c.measureText(s.text).width / 2 + z * 0.8, h = z * 1.7, n = z * 0.32, x = clamp(x0, w + 14, innerWidth - w - 14), y = clamp(y0, h + 14, innerHeight - 40), tip = clamp(x0 - x, -w + n * 2, w - n * 2); c.translate(x, y); c.scale(pop, pop); c.beginPath(); c.moveTo(-w + n, -h); c.lineTo(w - n, -h); c.lineTo(w, -h + n); c.lineTo(w, -n); c.lineTo(w - n, 0); c.lineTo(tip + n, 0); c.lineTo(tip, z * 0.42); c.lineTo(tip - n, 0); c.lineTo(-w + n, 0); c.lineTo(-w, -n); c.lineTo(-w, -h + n); c.closePath(); c.fillStyle = '#0a1a33ee'; c.fill(); c.strokeStyle = '#c9964a'; c.lineWidth = 1.5 * k; c.stroke(); c.fillStyle = '#f3f8ff'; c.fillText(s.text, 0, -h * 0.33); c.restore();
}
