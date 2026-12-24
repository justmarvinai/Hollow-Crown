/** Names over things on the ground: which ones, where, and never on top of each other. */
import { TONE } from '../content/items';
import { nameOf } from '../content/text/names';
import { height } from '../sim/field';
import type { Fight } from '../sim/fight';
import { gain, type Item } from '../sim/gear';
import { FLIGHT } from '../sim/loot';
import { sign } from './icons';

const CLOSE = 5, FAR = 24, GOLD = 40;
export class Names {
  /** how much better a thing is than what you wear, worked out once for every change of clothes */ private better = new WeakMap<Item, boolean>(); private worn = ''; private ups = new Map<number, number>();
  up(G: Fight, i: Item) { const w = Object.values(G.gear.worn).map((q) => q?.id ?? 0).join(); if (w !== this.worn) { this.worn = w; this.better = new WeakMap(); } let b = this.better.get(i); if (b === undefined) this.better.set(i, (b = gain(G.hero.cls, G.gear.worn, i) > 0.01)); return b; }
  draw(c: CanvasRenderingContext2D, dt: number, G: Fight, at: (x: number, y: number, z: number) => readonly [number, number], k: number, all: boolean) {
    const h = G.hero, hand = G.spoils.hand(), L: { id: number; i: Item; x: number; y: number; w: number; t: string; a: number; on: boolean; up: boolean }[] = [], s = 21 * k, tall = 30 * k; c.font = `700 ${s}px 'Grenze'`; c.textAlign = 'left'; c.lineJoin = 'round';
    for (const d of G.spoils.lying) {
      if (!d.item || d.t < FLIGHT) continue; const far = Math.hypot(d.x - h.x, d.z - h.z), r = d.item.rare; if (!(far < CLOSE || (all && far < FAR) || (r >= 2 && far < FAR) || (r === 4 && far < GOLD))) continue; const [x, y] = at(d.x, height(d.x, d.z) + 0.75, d.z), t = nameOf(d.item), up = this.up(G, d.item); L.push({ id: d.id, i: d.item, x, y, t, w: c.measureText(t).width + tall * (up ? 2.1 : 1.45), a: Math.min(1, (d.t - FLIGHT) * 5), on: hand === d, up });
    }
    if (!L.length) { this.ups.clear(); return; } L.sort((a, b) => b.y - a.y || a.id - b.id); const put: { x: number; y: number; w: number }[] = [];
    for (const n of L) {
      let y = n.y; for (let g = 0; g < 12; g++) { const hit = put.find((p) => Math.abs(p.x - n.x) < (p.w + n.w) / 2 + 3 * k && Math.abs(p.y - y) < tall + 4 * k); if (!hit) break; y = hit.y - tall - 4 * k; } put.push({ x: n.x, y, w: n.w }); const want = n.y - y, was = this.ups.get(n.id), u = was === undefined ? want : was + (want - was) * Math.min(1, dt * 14); this.ups.set(n.id, u);
      const cy = n.y - u, x0 = n.x - n.w / 2, e = tall * 0.32, tone = TONE[n.i.rare], shape = (o: number) => { c.beginPath(); c.moveTo(x0 - o, cy); c.lineTo(x0 + e - o * 0.6, cy - tall / 2 - o); c.lineTo(x0 + n.w - e + o * 0.6, cy - tall / 2 - o); c.lineTo(x0 + n.w + o, cy); c.lineTo(x0 + n.w - e + o * 0.6, cy + tall / 2 + o); c.lineTo(x0 + e - o * 0.6, cy + tall / 2 + o); c.closePath(); };
      c.globalAlpha = n.a; shape(n.on ? 4.4 * k : 2.6 * k); c.fillStyle = '#06101f'; c.fill(); shape(n.on ? 2.6 * k : 1.2 * k); c.fillStyle = n.on ? '#ffffff' : tone; c.fill(); shape(0); c.fillStyle = n.on ? '#1c4c78' : '#0d2440'; c.fill();
      c.fillStyle = tone; sign(c, n.i.rare, x0 + tall * 0.62, cy, s * 0.62); c.textBaseline = 'middle'; c.strokeStyle = '#06101f'; c.lineWidth = s * 0.2; const tx = x0 + tall * 1.06; c.strokeText(n.t, tx, cy + s * 0.06); c.fillStyle = tone; c.fillText(n.t, tx, cy + s * 0.06); c.textBaseline = 'alphabetic';
      if (n.up) { const q = s * 0.5, ax = x0 + n.w - tall * 0.6; c.beginPath(); c.moveTo(ax, cy - q * 0.8); c.lineTo(ax + q * 0.72, cy + q * 0.05); c.lineTo(ax + q * 0.3, cy + q * 0.05); c.lineTo(ax + q * 0.3, cy + q * 0.75); c.lineTo(ax - q * 0.3, cy + q * 0.75); c.lineTo(ax - q * 0.3, cy + q * 0.05); c.lineTo(ax - q * 0.72, cy + q * 0.05); c.closePath(); c.fillStyle = '#6fe04a'; c.fill(); }
    } c.globalAlpha = 1; if (this.ups.size > 80) this.ups.clear();
  }
}
