/** The drawn map: what has been walked is shown, the rest stays night blue. Feeds the round map and the large one. */
import { TONE } from '../content/items';
import { CHESTS, MAP, PLACES, type PlaceId } from '../sim/field';
import type { Fight } from '../sim/fight';
import { RESTS } from '../content/packs';
import { TEXT } from '../content/text';
import { picture } from './art';

const CELL = 4, NX = Math.ceil((MAP.x1 - MAP.x0) / CELL), NZ = Math.ceil((MAP.z1 - MAP.z0) / CELL), SEE = 22, VK = 2, SK = 8, W = MAP.x1 - MAP.x0, H = MAP.z1 - MAP.z0;
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export type Pin = 'you' | 'rest' | 'folk' | 'elite' | 'quiet' | 'mark' | 'chest'; const PIN: Record<Pin, number> = { you: 0, rest: 1, folk: 2, elite: 3, quiet: 4, mark: 5, chest: 6 }; export const PINS = Object.keys(PIN).length;
export function pin(c: CanvasRenderingContext2D, p: Pin, x: number, y: number, s: number, turn = 0) { const i = picture('pins'); c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.drawImage(i, PIN[p] * 88, 0, 88, 88, -s / 2, -s / 2, s, s); c.restore(); }

export class Chart {
  private cells = new Set<number>(); private veil = canvas(W * VK, H * VK); private shown = canvas(W * SK, H * SK); private bit = canvas(SEE * 2 * SK + 8, SEE * 2 * SK + 8); private skin: CanvasPattern | null = null; mark: [number, number] | null = null; version = 0;
  /** squares walked, as text for the save */
  get walked() { const b = new Uint8Array(Math.ceil((NX * NZ) / 8)); for (const c of this.cells) b[c >> 3]! |= 1 << (c & 7); return btoa(String.fromCharCode(...b)); }
  load(walked: string, mark: [number, number] | null) {
    this.cells.clear(); this.mark = mark; this.version++; for (const c of [this.veil, this.shown]) c.getContext('2d')!.clearRect(0, 0, c.width, c.height); let b = ''; try { b = atob(walked); } catch { /* an old or broken save: start with a blank map */ }
    const v = this.veil.getContext('2d')!; for (let i = 0; i < NX * NZ; i++) if (((b.charCodeAt(i >> 3) || 0) >> (i & 7)) & 1) { this.cells.add(i); this.stamp(v, i); } const s = this.shown.getContext('2d')!; s.drawImage(picture('map'), 0, 0, this.shown.width, this.shown.height); s.globalCompositeOperation = 'destination-in'; s.imageSmoothingQuality = 'high'; s.drawImage(this.veil, 0, 0, this.shown.width, this.shown.height); s.globalCompositeOperation = 'source-over';
  }
  private stamp(v: CanvasRenderingContext2D, i: number) { const x = ((i % NX) + 0.5) * CELL * VK, y = (Math.floor(i / NX) + 0.5) * CELL * VK, r = SEE * VK, g = v.createRadialGradient(x, y, r * 0.45, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#000a'); g.addColorStop(1, '#0000'); v.fillStyle = g; v.fillRect(x - r, y - r, r * 2, r * 2); }
  walk(x: number, z: number) {
    const a = Math.floor((x - MAP.x0) / CELL), b = Math.floor((z - MAP.z0) / CELL); if (a < 0 || b < 0 || a >= NX || b >= NZ) return; const i = b * NX + a; if (this.cells.has(i)) return; this.cells.add(i); this.version++; this.stamp(this.veil.getContext('2d')!, i);
    // redo only the square that changed
    const px = Math.round((a + 0.5) * CELL * SK - this.bit.width / 2), py = Math.round((b + 0.5) * CELL * SK - this.bit.height / 2), n = this.bit.width, c = this.bit.getContext('2d')!, k = picture('map').width / W / SK; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, n, n); c.drawImage(picture('map'), px * k, py * k, n * k, n * k, 0, 0, n, n); c.globalCompositeOperation = 'destination-in'; c.drawImage(this.veil, (px / SK) * VK, (py / SK) * VK, (n / SK) * VK, (n / SK) * VK, 0, 0, n, n); const s = this.shown.getContext('2d')!; s.clearRect(px, py, n, n); s.drawImage(this.bit, px, py);
  }
  known(x: number, z: number) { return this.cells.has(Math.floor((z - MAP.z0) / CELL) * NX + Math.floor((x - MAP.x0) / CELL)) || [[8, 0], [-8, 0], [0, 8], [0, -8]].some(([a, b]) => this.cells.has(Math.floor((z + b! - MAP.z0) / CELL) * NX + Math.floor((x + a! - MAP.x0) / CELL))); }
  private unseen(c: CanvasRenderingContext2D) { return (this.skin ??= c.createPattern(picture('unseen'), 'repeat')); }
  private pins(c: CanvasRenderingContext2D, G: Fight, at: (x: number, z: number) => [number, number], s: number, all: boolean) {
    for (const r of RESTS) if (all ? this.known(r.x, r.z) : true) pin(c, 'rest', ...at(r.x, r.z), s * 0.9); for (const p of G.packs) { if (!this.known(p.x, p.z)) continue; const e = G.foes.some((f) => f.pack === p.id && f.def.elite && f.alive); pin(c, p.state === 'done' ? 'quiet' : e ? 'elite' : 'folk', ...at(p.x, p.z), s * (e ? 1 : 0.86)); }
    // chests you have walked past and not opened today, and the things worth going back for
    for (const b of CHESTS) if (!G.spoils.opened.has(b.id) && this.cells.has(Math.floor((b.z - MAP.z0) / CELL) * NX + Math.floor((b.x - MAP.x0) / CELL))) pin(c, 'chest', ...at(b.x, b.z), s * 0.86);
    for (const d of G.spoils.lying) if (d.item && d.item.rare >= 3) { const [x, y] = at(d.x, d.z), r = s * (d.item.rare === 4 ? 0.34 : 0.26); c.beginPath(); c.moveTo(x, y - r * 1.25); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r, y); c.closePath(); c.lineWidth = r * 0.5; c.strokeStyle = '#0a1428'; c.stroke(); c.fillStyle = TONE[d.item.rare]; c.fill(); }
  }
  /** the round map: the hero stays in the middle. span = metres from the middle to the rim */
  round(c: CanvasRenderingContext2D, size: number, G: Fight, x: number, z: number, face: number, span: number, time: number) {
    const k = size / 2 / span, at = (a: number, b: number): [number, number] => [size / 2 + (a - x) * k, size / 2 + (b - z) * k]; c.save(); c.clearRect(0, 0, size, size); c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, 6.3); c.clip(); const [ox, oy] = at(MAP.x0, MAP.z0); c.save(); c.translate(((ox % 512) + 512) % 512 - 512, ((oy % 512) + 512) % 512 - 512); c.fillStyle = this.unseen(c)!; c.fillRect(0, 0, size + 1024, size + 1024); c.restore();
    c.imageSmoothingQuality = 'medium'; const sx = (x - span - MAP.x0) * SK, sy = (z - span - MAP.z0) * SK, sw = span * 2 * SK; c.drawImage(this.shown, sx, sy, sw, sw, 0, 0, size, size); const u = size / 188; this.pins(c, G, at, 22 * u, false);
    for (const f of G.foes) { if (!f.alive || Math.hypot(f.x - x, f.z - z) > span || (!f.awake && Math.hypot(f.x - x, f.z - z) > 19)) continue; const [a, b] = at(f.x, f.z), r = (f.def.elite ? 4.6 : 2.9) * u; c.beginPath(); c.arc(a, b, r + 1.1 * u, 0, 6.3); c.fillStyle = '#0a1428'; c.fill(); c.beginPath(); c.arc(a, b, r, 0, 6.3); c.fillStyle = f.awake ? '#ff3a34' : '#ffc24a'; c.fill(); }
    if (G.banner) { const [a, b] = at(G.banner.x, G.banner.z); c.beginPath(); c.arc(a, b, 4.8 * k, 0, 6.3); c.strokeStyle = '#2f6be0'; c.lineWidth = 1.8 * u; c.stroke(); }
    if (this.mark) { let [a, b] = at(...this.mark); const d = Math.hypot(a - size / 2, b - size / 2), m = size / 2 - 11 * u; if (d > m) { a = size / 2 + ((a - size / 2) / d) * m; b = size / 2 + ((b - size / 2) / d) * m; } pin(c, 'mark', a, b, (21 + Math.sin(time * 4) * 1.5) * u); }
    pin(c, 'you', size / 2, size / 2, 25 * u, Math.PI - face); c.restore();
  }
  /** the large map, filling the canvas */
  large(cv: HTMLCanvasElement, G: Fight, seen: Set<PlaceId>, time: number) {
    const c = cv.getContext('2d')!, k = cv.width / W, at = (x: number, z: number): [number, number] => [(x - MAP.x0) * k, (z - MAP.z0) * k], u = cv.height / 900, h = G.hero; c.fillStyle = this.unseen(c)!; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high';
    const o = this.big ??= canvas(cv.width, cv.height); if (o.width !== cv.width || o.height !== cv.height || this.bigV !== this.version) { o.width = cv.width; o.height = cv.height; const q = o.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(picture('map'), 0, 0, o.width, o.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(this.veil, 0, 0, o.width, o.height); this.bigV = this.version; } c.drawImage(o, 0, 0); this.pins(c, G, at, 40 * u, true);
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const [id, p] of Object.entries(PLACES) as [PlaceId, { x: number; z: number }][]) { if (!seen.has(id)) continue; const [x, y] = at(p.x, p.z + 8.4), s = 34 * u; c.font = `700 ${s}px 'Grenze'`; c.strokeStyle = '#0a1c33'; c.lineWidth = s * 0.26; c.strokeText(TEXT.place[id][0], x, y); c.fillStyle = '#ffffff'; c.fillText(TEXT.place[id][0], x, y); }
    if (this.mark) pin(c, 'mark', ...at(...this.mark), (42 + Math.sin(time * 4) * 3) * u); pin(c, 'you', ...at(h.x, h.z), 46 * u, Math.PI - h.face); 
  }
  private big: HTMLCanvasElement | null = null; private bigV = -1;
  /** a click on the large map, 0 to 1 in both directions */
  click(u: number, v: number) { const x = MAP.x0 + u * W, z = MAP.z0 + v * H; this.mark = this.mark && Math.hypot(this.mark[0] - x, this.mark[1] - z) < 4 ? null : [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; }
}
export const MAP_ASPECT = W / H;
