/** Names over things on the ground: which ones, where, and never on top of each other. */
import { hyp } from '../sim/math';
import { TONE } from '../content/items';
import { nameOf } from '../content/text/names';
import { height } from '../sim/field';
import type { Fight } from '../sim/fight';
import type { Item } from '../sim/gear';
import { FLIGHT } from '../sim/loot';
import { sign } from './icons';

const CLOSE = 5, FAR = 24, GOLD = 40;
export class Names {
  /** how much better a thing is than what you wear, worked out once for every change of clothes */ private better = new WeakMap<Item, boolean>(); private worn = ''; private ups = new Map<number, number>();
  up(G: Fight, i: Item) { const w = Object.values(G.gear.worn).map((q) => q?.id ?? 0).join() + G.grow.lvl; if (w !== this.worn) { this.worn = w; this.better = new WeakMap(); } let b = this.better.get(i); if (b === undefined) this.better.set(i, (b = G.gear.gain(i) > 0.01)); return b; }
  /** every plate is painted once and then only moved about */ private tags = new Map<string, HTMLCanvasElement>(); private long = new Map<string, number>(); private size = 0;
  private tag(n: { i: Item; w: number; t: string; on: boolean; up: boolean }, s: number, tall: number, k: number) {
    const id = `${n.t}|${n.i.rare}|${n.on}|${n.up}`, was = this.tags.get(id); if (was) return was; const p = document.createElement('canvas'), m = Math.ceil(4 * k); p.width = Math.ceil(n.w) + m * 2; p.height = Math.ceil(tall) + m * 2; const c = p.getContext('2d')!; c.font = `700 ${s}px 'Grenze'`; c.textAlign = 'left'; c.lineJoin = 'round';
    const cy = p.height / 2, x0 = m, e = tall * 0.18, tone = TONE[n.i.rare], x1 = x0 + n.w, y0 = cy - tall / 2, y1 = cy + tall / 2, shape = (o: number) => { c.beginPath(); c.moveTo(x0 + e - o, y0 - o); c.lineTo(x1 - e + o, y0 - o); c.lineTo(x1 + o, y0 + e - o); c.lineTo(x1 + o, y1 - e + o); c.lineTo(x1 - e + o, y1 + o); c.lineTo(x0 + e - o, y1 + o); c.lineTo(x0 - o, y1 - e + o); c.lineTo(x0 - o, y0 + e - o); c.closePath(); };
    shape(0); c.fillStyle = n.on ? '#1467a8f0' : '#07142ad4'; c.fill(); shape(-2.2 * k); c.lineWidth = 1.3 * k; c.strokeStyle = n.on ? '#ffe9a0' : tone; c.globalAlpha = n.on ? 1 : 0.62; c.stroke(); c.globalAlpha = 1;
    c.fillStyle = tone; sign(c, n.i.rare, x0 + tall * 0.56, cy, s * 0.54); c.textBaseline = 'middle'; c.fillStyle = n.on ? '#ffffff' : tone; c.fillText(n.t, x0 + tall, cy + s * 0.06);
    if (n.up) { const q = s * 0.5, ax = x0 + n.w - tall * 0.6; c.beginPath(); c.moveTo(ax, cy - q * 0.8); c.lineTo(ax + q * 0.72, cy + q * 0.05); c.lineTo(ax + q * 0.3, cy + q * 0.05); c.lineTo(ax + q * 0.3, cy + q * 0.75); c.lineTo(ax - q * 0.3, cy + q * 0.75); c.lineTo(ax - q * 0.3, cy + q * 0.05); c.lineTo(ax - q * 0.72, cy + q * 0.05); c.closePath(); c.fillStyle = '#6fe04a'; c.fill(); }
    if (this.tags.size > 120) this.tags.clear(); this.tags.set(id, p); return p;
  }
  draw(c: CanvasRenderingContext2D, dt: number, G: Fight, at: (x: number, y: number, z: number) => readonly [number, number], k: number, all: boolean) {
    if (k !== this.size) { this.size = k; this.tags.clear(); this.long.clear(); }
    const h = G.hero, hand = G.spoils.hand(), L: { id: number; i: Item; x: number; y: number; w: number; t: string; a: number; on: boolean; up: boolean }[] = [], s = 21 * k, tall = 30 * k; c.font = `700 ${s}px 'Grenze'`; c.textAlign = 'left'; c.lineJoin = 'round';
    for (const d of G.spoils.lying) {
      if (!d.item || d.t < FLIGHT) continue; const far = hyp(d.x - h.x, d.z - h.z), r = d.item.rare; if (!(far < CLOSE || (all && far < FAR) || (r >= 2 && far < FAR) || (r === 4 && far < GOLD))) continue; const [x, y] = at(d.x, height(d.x, d.z) + 0.75, d.z), t = nameOf(d.item), up = this.up(G, d.item); let wide = this.long.get(t); if (wide === undefined) this.long.set(t, (wide = c.measureText(t).width)); L.push({ id: d.id, i: d.item, x, y, t, w: wide + tall * (up ? 2.1 : 1.45), a: Math.min(1, (d.t - FLIGHT) * 5), on: hand === d, up });
    }
    if (!L.length) { this.ups.clear(); return; } L.sort((a, b) => b.y - a.y || a.id - b.id); const put: { x: number; y: number; w: number }[] = [];
    for (const n of L) {
      let y = n.y; for (let g = 0; g < 12; g++) { const hit = put.find((p) => Math.abs(p.x - n.x) < (p.w + n.w) / 2 + 3 * k && Math.abs(p.y - y) < tall + 4 * k); if (!hit) break; y = hit.y - tall - 4 * k; } put.push({ x: n.x, y, w: n.w }); const want = n.y - y, was = this.ups.get(n.id), u = was === undefined ? want : was + (want - was) * Math.min(1, dt * 14); this.ups.set(n.id, u);
      const p = this.tag(n, s, tall, k); c.globalAlpha = n.a; c.drawImage(p, Math.round(n.x - p.width / 2), Math.round(n.y - u - p.height / 2));
    } c.globalAlpha = 1; if (this.ups.size > 80) this.ups.clear();
  }
}
