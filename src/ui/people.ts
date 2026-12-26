/** What hangs over people's heads in town: a sign when they want something, their name when you are near, and what they mutter as you pass. Drawn on the same sheet as the enemies' bars. */
import { TALK, type FolkId } from '../content/town';
import { FOLK_TEXT } from '../content/text/town';
import type { V } from '../anim/v3';
import type { Fight } from '../sim/fight';
import type { Villager } from '../sim/bodies';
import { hyp, clamp } from '../sim/math';
import { pin } from './chart';

type Said = { who: FolkId; text: string; t: number; most: number };
export class People {
  /** where a head is in the picture. Set by the game */ head: (v: Villager) => V = (v) => [v.x, 1.7, v.z]; private near = new Map<FolkId, number>(); private said: Said | null = null; private quiet = 3; private last = new Map<FolkId, number>(); private time = 0;
  draw(c: CanvasRenderingContext2D, dt: number, G: Fight, at: (x: number, y: number, z: number) => readonly [number, number], k: number, /** something is being announced in the upper middle: names there step back */ busy = false) {
    const h = G.hero; this.time += dt; this.quiet -= dt; if (this.said && ((this.said.t += dt) > this.said.most || !G.folk.some((v) => v.who === this.said!.who))) { this.said = null; this.quiet = 5 + Math.random() * 5; } const far = (v: Villager) => hyp(v.x - h.x, v.z - h.z);
    // somebody says something, one at a time, and not the same thing twice in a row
    if (!this.said && this.quiet <= 0 && !G.talking) { const L = G.folk.filter((v) => FOLK_TEXT[v.who].barks && (!FOLK_TEXT[v.who].high || (v.up > 0 && !v.due && !v.hop)) && far(v) < (v.up ? 16 : TALK.bark) && far(v) > (v.passing ? 0 : 2.6)), v = L[Math.floor(Math.random() * L.length)]; if (v) { if (v.passing) G.story.heard.add(`${v.who}-`); const B = FOLK_TEXT[v.who].there?.[G.at] ?? FOLK_TEXT[v.who].barks!, n = ((this.last.get(v.who) ?? Math.floor(Math.random() * B.length)) + 1) % B.length; this.last.set(v.who, n); this.said = { who: v.who, text: B[n]!, t: 0, most: 2.2 + B[n]!.length * 0.045 }; } else this.quiet = 0.5; }
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const v of G.folk) {
      const d = far(v); if (d > 26) continue; const u = clamp((this.near.get(v.who) ?? 0) + (d < 5.2 ? dt : -dt) * 5); this.near.set(v.who, u); const p = this.head(v), [x, y0] = at(p[0], p[1] + 0.42, p[2]); let y = y0; const back = busy && y < 330 * k && Math.abs(x - innerWidth / 2) < 420 * k ? 0.12 : 1, F = FOLK_TEXT[v.who], sign = G.story.sign(v.who), said = this.said?.who === v.who ? this.said : null;
      if (u > 0.02 && !v.passing) { const z = 22 * k; c.globalAlpha = u * back; c.font = `600 ${z * 0.8}px 'Grenze'`; c.strokeStyle = '#0a1428e0'; c.lineWidth = z * 0.2; c.strokeText(F.trade, x, y); c.fillStyle = '#ffdf9a'; c.fillText(F.trade, x, y); c.font = `700 ${z}px 'Grenze'`; c.lineWidth = z * 0.24; c.strokeText(F.name, x, y - z * 0.9); c.fillStyle = '#ffffff'; c.fillText(F.name, x, y - z * 0.9); c.globalAlpha = 1; y -= z * 1.95 * u; }
      if (sign && !said && back === 1) { const b = Math.sin(this.time * 3 + v.x) * 3 * k, s = 46 * k; pin(c, sign, x, y - s * 0.42 + b, s); } if (said) plate(c, said, x, y - 6 * k, k);
    }
  }
}
/** what somebody says, on a plate that points at them. It never leaves the picture. Written once and then only moved: letters that grow a little in every picture would be drawn anew every time */
type Words = { text: string; t: number; most: number }; const written = new WeakMap<Words, { tip: number; k: number; w: number; p: HTMLCanvasElement }>();
export function plate(c: CanvasRenderingContext2D, s: Words, x0: number, y0: number, k: number) {
  const z = 20 * k, h = z * 1.7, n = z * 0.32, m = Math.ceil(3 * k), a = Math.min(1, s.t * 7, (s.most - s.t) * 5), pop = 1 - 0.12 * (1 - Math.min(1, s.t * 7)) ** 2; let S = written.get(s); if (!S || S.k !== k) { c.save(); c.font = `600 ${z}px 'Grenze'`; S = { tip: NaN, k, w: c.measureText(s.text).width / 2 + z * 0.8, p: document.createElement('canvas') }; c.restore(); written.set(s, S); }
  const w = S.w, x = clamp(x0, w + 14, innerWidth - w - 14), y = clamp(y0, h + 14, innerHeight - 40), tip = clamp(x0 - x, -w + n * 2, w - n * 2); if (!(Math.abs(tip - S.tip) < 1.5)) { S.tip = tip; const p = S.p; p.width = Math.ceil(w * 2) + m * 2; p.height = Math.ceil(h + z * 0.42) + m * 2; const d = p.getContext('2d')!; d.translate(p.width / 2, h + m); d.lineJoin = 'round'; d.textAlign = 'center'; d.font = `600 ${z}px 'Grenze'`; d.beginPath(); d.moveTo(-w + n, -h); d.lineTo(w - n, -h); d.lineTo(w, -h + n); d.lineTo(w, -n); d.lineTo(w - n, 0); d.lineTo(tip + n, 0); d.lineTo(tip, z * 0.42); d.lineTo(tip - n, 0); d.lineTo(-w + n, 0); d.lineTo(-w, -n); d.lineTo(-w, -h + n); d.closePath(); d.fillStyle = '#0a1a33ee'; d.fill(); d.strokeStyle = '#c9964a'; d.lineWidth = 1.5 * k; d.stroke(); d.fillStyle = '#f3f8ff'; d.fillText(s.text, 0, -h * 0.33); }
  c.save(); c.globalAlpha = Math.max(0, a); c.translate(pop === 1 ? Math.round(x) : x, pop === 1 ? Math.round(y) : y); c.scale(pop, pop); c.drawImage(S.p, -S.p.width / 2, -h - m); c.restore();
}
