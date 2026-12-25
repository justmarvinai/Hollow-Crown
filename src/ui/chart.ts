/** The drawn map: what has been walked is shown, the rest stays night blue. Feeds the round map and the large one. */
import { TONE } from '../content/items';
import { LAND_IDS, LANDS, type Land, type LandId, type PlaceId } from '../sim/field';
import type { Fight } from '../sim/fight';
import { RESTS } from '../content/packs';
import { FOLK_IDS, SPOTS } from '../content/town';
import type { Mark } from '../app/save';
import { TEXT } from '../content/text';
import { picture } from './art';

const CELL = 4, SEE = 22, VK = 2, SK = 8;
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export type Pin = 'you' | 'rest' | 'folk' | 'elite' | 'quiet' | 'mark' | 'chest' | 'new' | 'back' | 'way' | 'board' | 'smith' | 'trade' | 'inn'; export const PIN: Record<Pin, number> = { you: 0, rest: 1, folk: 2, elite: 3, quiet: 4, mark: 5, chest: 6, new: 7, back: 8, way: 9, board: 10, smith: 11, trade: 12, inn: 13 }; export const PINS = Object.keys(PIN).length;
export function pin(c: CanvasRenderingContext2D, p: Pin, x: number, y: number, s: number, turn = 0) { const i = picture('pins'); c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.drawImage(i, PIN[p] * 88, 0, 88, 88, -s / 2, -s / 2, s, s); c.restore(); }

/** the drawing of one region and how much of it you have seen */
class Sheet {
  readonly w: number; readonly h: number; readonly nx: number; readonly nz: number; readonly cells = new Set<number>(); readonly veil: HTMLCanvasElement; readonly shown: HTMLCanvasElement; private bit = canvas(SEE * 2 * SK + 8, SEE * 2 * SK + 8); version = 0;
  constructor(readonly land: Land, walked: string) {
    const M = land.map; this.w = M.x1 - M.x0; this.h = M.z1 - M.z0; this.nx = Math.ceil(this.w / CELL); this.nz = Math.ceil(this.h / CELL); this.veil = canvas(this.w * VK, this.h * VK); this.shown = canvas(this.w * SK, this.h * SK); let b = ''; try { b = atob(walked); } catch { /* an old or broken save: start with a blank map */ }
    const v = this.veil.getContext('2d')!, s = this.shown.getContext('2d')!; if (land.inside) { v.fillRect(0, 0, this.veil.width, this.veil.height); this.plan(s); return; } if (this.open) v.fillRect(0, 0, this.veil.width, this.veil.height); for (let i = 0; i < this.nx * this.nz; i++) if (((b.charCodeAt(i >> 3) || 0) >> (i & 7)) & 1) { this.cells.add(i); if (!this.open) this.stamp(v, i); } s.drawImage(this.art, 0, 0, this.shown.width, this.shown.height); s.globalCompositeOperation = 'destination-in'; s.imageSmoothingQuality = 'high'; s.drawImage(this.veil, 0, 0, this.shown.width, this.shown.height); s.globalCompositeOperation = 'source-over';
  }
  /** in town you can ask the way, so nothing is hidden there */
  get open() { return !!(this.land.inside || this.land.peace); }
  get art() { return picture(this.land.id === 'kingsacre' ? 'map' : `map_${this.land.id}`); }
  /** squares walked, as text for the save */
  get walked() { const b = new Uint8Array(Math.ceil((this.nx * this.nz) / 8)); for (const c of this.cells) b[c >> 3]! |= 1 << (c & 7); return btoa(String.fromCharCode(...b)); }
  /** a house needs no surveyor: floor, walls, and what stands about */
  private plan(s: CanvasRenderingContext2D) {
    const L = this.land, M = L.map, B = L.bounds, x = (v: number) => (v - M.x0) * SK, z = (v: number) => (v - M.z0) * SK, W = this.shown.width, H = this.shown.height; s.fillStyle = '#142b52'; s.fillRect(0, 0, W, H); s.fillStyle = '#3a2517'; s.fillRect(x(B.x0) - 7, z(B.z0) - 9, x(B.x1) - x(B.x0) + 14, z(B.z1) - z(B.z0) + 14); s.fillStyle = '#d9a765'; s.fillRect(x(B.x0) - 2, z(B.z0) - 3, x(B.x1) - x(B.x0) + 4, z(B.z1) - z(B.z0) + 4); s.strokeStyle = '#b9854a'; s.lineWidth = 1; for (let i = z(B.z0); i < z(B.z1); i += 5) { s.beginPath(); s.moveTo(x(B.x0) - 2, i); s.lineTo(x(B.x1) + 2, i); s.stroke(); }
    s.lineCap = 'round'; for (const q of L.solids) for (const [c, k] of [['#3a2517', 3], ['#8a5630', 0]] as const) { s.strokeStyle = s.fillStyle = c; s.lineWidth = q.r * 2 * SK + k; s.beginPath(); s.moveTo(x(q.x), z(q.z)); s.lineTo(x(q.x2 ?? q.x) + 0.01, z(q.z2 ?? q.z)); s.stroke(); }
  }
  private stamp(v: CanvasRenderingContext2D, i: number) { const x = ((i % this.nx) + 0.5) * CELL * VK, y = (Math.floor(i / this.nx) + 0.5) * CELL * VK, r = SEE * VK, g = v.createRadialGradient(x, y, r * 0.45, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#000a'); g.addColorStop(1, '#0000'); v.fillStyle = g; v.fillRect(x - r, y - r, r * 2, r * 2); }
  cell(x: number, z: number) { return Math.floor((z - this.land.map.z0) / CELL) * this.nx + Math.floor((x - this.land.map.x0) / CELL); }
  walk(x: number, z: number) {
    const M = this.land.map, a = Math.floor((x - M.x0) / CELL), b = Math.floor((z - M.z0) / CELL); if (this.land.inside || a < 0 || b < 0 || a >= this.nx || b >= this.nz) return; const i = b * this.nx + a; if (this.cells.has(i)) return; this.cells.add(i); if (this.open) return; this.version++; this.stamp(this.veil.getContext('2d')!, i);
    // redo only the square that changed
    const art = this.art, px = Math.round((a + 0.5) * CELL * SK - this.bit.width / 2), py = Math.round((b + 0.5) * CELL * SK - this.bit.height / 2), n = this.bit.width, c = this.bit.getContext('2d')!, k = art.width / this.w / SK; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, n, n); c.drawImage(art, px * k, py * k, n * k, n * k, 0, 0, n, n); c.globalCompositeOperation = 'destination-in'; c.drawImage(this.veil, (px / SK) * VK, (py / SK) * VK, (n / SK) * VK, (n / SK) * VK, 0, 0, n, n); const s = this.shown.getContext('2d')!; s.clearRect(px, py, n, n); s.drawImage(this.bit, px, py);
  }
  known(x: number, z: number) { return this.open || this.cells.has(this.cell(x, z)) || [[8, 0], [-8, 0], [0, 8], [0, -8]].some(([a, b]) => this.cells.has(this.cell(x + a!, z + b!))); }
}

export class Chart {
  private sheets = new Map<LandId, Sheet>(); private from: Partial<Record<LandId, string>> = {}; private skin: CanvasPattern | null = null; mark: Mark | null = null; /** the region you stand in, and the one the large map shows */ at: LandId = 'kingsacre'; view: LandId = 'kingsacre';
  /** every region you have walked in, as text for the save */
  get walked(): Partial<Record<LandId, string>> { const o = { ...this.from }; for (const [k, s] of this.sheets) if (s.cells.size) o[k] = s.walked; return o; }
  load(walked: Partial<Record<LandId, string>>, mark: Mark | null) { this.sheets.clear(); this.from = { ...walked }; this.mark = mark; this.bigV = ''; }
  visit(id: LandId) { this.at = this.view = id; }
  private sheet(id: LandId) { let s = this.sheets.get(id); if (!s) this.sheets.set(id, (s = new Sheet(LANDS[id], this.from[id] ?? ''))); return s; }
  /** have you been in this region? */
  been(id: LandId) { return id === this.at || !!this.from[id] || !!this.sheets.get(id)?.cells.size; }
  /** regions with a map of their own */
  get lands(): LandId[] { return LAND_IDS.filter((l) => !LANDS[l].inside); }
  get aspect() { const s = this.sheet(this.view); return s.w / s.h; }
  walk(x: number, z: number) { this.sheet(this.at).walk(x, z); }
  known(x: number, z: number) { return this.sheet(this.at).known(x, z); }
  private unseen(c: CanvasRenderingContext2D) { return (this.skin ??= c.createPattern(picture('unseen'), 'repeat')); }
  /** everything worth marking in one region. The people and groups of a region you are not in are not known to anybody */
  private pins(c: CanvasRenderingContext2D, G: Fight, S: Sheet, at: (x: number, z: number) => [number, number], s: number, all: boolean) {
    const L = S.land, here = L.id === G.at, sure = G.story.done.has('map'); for (const g of L.gates) if (S.known(g.x, g.z)) pin(c, LANDS[g.to].inside ? 'inn' : 'way', ...at(g.x, g.z), s * 0.86, LANDS[g.to].inside ? 0 : Math.atan2(g.out[0], -g.out[1])); for (const r of RESTS) if (r.land === L.id && (all ? S.known(r.x, r.z) : true)) pin(c, 'rest', ...at(r.x, r.z), s * 0.9); for (const q of SPOTS) if (q.land === L.id && q.id === 'board' && S.known(q.x, q.z)) pin(c, G.story.due ? 'back' : 'board', ...at(q.x, q.z), s * 0.86);
    if (here) for (const p of G.packs) { if (!S.known(p.x, p.z)) continue; const e = G.foes.some((f) => f.pack === p.id && f.def.elite && f.alive); pin(c, p.state === 'done' ? 'quiet' : e ? 'elite' : 'folk', ...at(p.x, p.z), s * (e ? 1 : 0.86)); }
    // chests you have walked past and not opened today (all of them once Jost has been told), and the things worth going back for
    for (const b of L.chests) if (!G.spoils.opened.has(b.id) && (sure || S.cells.has(S.cell(b.x, b.z)))) pin(c, 'chest', ...at(b.x, b.z), s * 0.86);
    for (const w of FOLK_IDS) { const p = G.story.spot(w); if (p?.land !== L.id || !S.known(p.x, p.z)) continue; const g = G.story.sign(w), k: Pin | null = g ?? (w === 'harm' && G.story.done.has('hammer') ? 'smith' : w === 'gerrit' ? 'trade' : null); if (k) pin(c, k, ...at(p.x, p.z), s * (g ? 1 : 0.86)); }
    if (here) for (const d of G.spoils.lying) if (d.item && d.item.rare >= 3) { const [x, y] = at(d.x, d.z), r = s * (d.item.rare === 4 ? 0.34 : 0.26); c.beginPath(); c.moveTo(x, y - r * 1.25); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r, y); c.closePath(); c.lineWidth = r * 0.5; c.strokeStyle = '#0a1428'; c.stroke(); c.fillStyle = TONE[d.item.rare]; c.fill(); }
  }
  /** the round map: the hero stays in the middle. span = metres from the middle to the rim */
  round(c: CanvasRenderingContext2D, size: number, G: Fight, x: number, z: number, face: number, span: number, time: number) {
    const S = this.sheet(this.at), M = S.land.map; if (S.land.inside) span = Math.min(span, 12); const k = size / 2 / span, at = (a: number, b: number): [number, number] => [size / 2 + (a - x) * k, size / 2 + (b - z) * k]; c.save(); c.clearRect(0, 0, size, size); c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, 6.3); c.clip(); const [ox, oy] = at(M.x0, M.z0); c.save(); c.translate(((ox % 512) + 512) % 512 - 512, ((oy % 512) + 512) % 512 - 512); c.fillStyle = this.unseen(c)!; c.fillRect(0, 0, size + 1024, size + 1024); c.restore();
    c.imageSmoothingQuality = 'medium'; const sx = (x - span - M.x0) * SK, sy = (z - span - M.z0) * SK, sw = span * 2 * SK; c.drawImage(S.shown, sx, sy, sw, sw, 0, 0, size, size); const u = size / 188; this.pins(c, G, S, at, 22 * u, false);
    for (const f of G.foes) { if (!f.alive || Math.hypot(f.x - x, f.z - z) > span || (!f.awake && Math.hypot(f.x - x, f.z - z) > 19)) continue; const [a, b] = at(f.x, f.z), r = (f.def.elite ? 4.6 : 2.9) * u; c.beginPath(); c.arc(a, b, r + 1.1 * u, 0, 6.3); c.fillStyle = '#0a1428'; c.fill(); c.beginPath(); c.arc(a, b, r, 0, 6.3); c.fillStyle = f.awake ? '#ff3a34' : '#ffc24a'; c.fill(); }
    if (G.banner) { const [a, b] = at(G.banner.x, G.banner.z); c.beginPath(); c.arc(a, b, 4.8 * k, 0, 6.3); c.strokeStyle = '#2f6be0'; c.lineWidth = 1.8 * u; c.stroke(); }
    // what you follow and your own mark stay on the rim when they are further away
    const edge = (p: Pin, x1: number, z1: number, s: number, m = 11) => { let [a, b] = at(x1, z1); const d = Math.hypot(a - size / 2, b - size / 2), r = size / 2 - m * u; if (d > r) { a = size / 2 + ((a - size / 2) / d) * r; b = size / 2 + ((b - size / 2) / d) * r; } pin(c, p, a, b, s * u); }, beat = Math.sin(time * 4) * 1.5; if (this.mark?.land === this.at) edge('mark', ...this.mark.at, 21 + beat); const go = G.goal; if (go) edge('back', go.x, go.z, 23 + beat);
    pin(c, 'you', size / 2, size / 2, 25 * u, Math.PI - face); c.restore();
  }
  /** the large map, filling the canvas */
  large(cv: HTMLCanvasElement, G: Fight, seen: Set<PlaceId>, time: number) {
    const S = this.sheet(this.view), M = S.land.map, c = cv.getContext('2d')!, k = cv.width / S.w, at = (x: number, z: number): [number, number] => [(x - M.x0) * k, (z - M.z0) * k], u = cv.height / 900, h = G.hero; c.fillStyle = this.unseen(c)!; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high';
    const o = this.big ??= canvas(cv.width, cv.height), key = `${this.view}${S.version}`; if (o.width !== cv.width || o.height !== cv.height || this.bigV !== key) { o.width = cv.width; o.height = cv.height; const q = o.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(S.art, 0, 0, o.width, o.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(S.veil, 0, 0, o.width, o.height); this.bigV = key; } c.drawImage(o, 0, 0); this.pins(c, G, S, at, 40 * u, true);
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const [id, p] of Object.entries(S.land.places) as [PlaceId, { x: number; z: number; r: number }][]) { if (!seen.has(id)) continue; const [x, y] = at(p.x, p.z + Math.min(8.4, p.r)), s = 34 * u; c.font = `700 ${s}px 'Grenze'`; c.strokeStyle = '#0a1c33'; c.lineWidth = s * 0.26; c.strokeText(TEXT.place[id][0], x, y); c.fillStyle = '#ffffff'; c.fillText(TEXT.place[id][0], x, y); }
    if (this.mark?.land === this.view) pin(c, 'mark', ...at(...this.mark.at), (42 + Math.sin(time * 4) * 3) * u); const go = G.goalIn(this.view); if (go) pin(c, 'back', ...at(go.x, go.z), (44 + Math.sin(time * 4) * 3) * u); if (this.view === this.at) pin(c, 'you', ...at(h.x, h.z), 46 * u, Math.PI - h.face); else { /* under a roof you are at its door */ const d = LANDS[this.at].inside && S.land.gates.find((g) => g.to === this.at); if (d) pin(c, 'you', ...at(d.x, d.z + 3), 46 * u); }
  }
  private big: HTMLCanvasElement | null = null; private bigV = '';
  /** a click on the large map, 0 to 1 in both directions */
  click(u: number, v: number) { const S = this.sheet(this.view), M = S.land.map, x = M.x0 + u * S.w, z = M.z0 + v * S.h, m = this.mark; this.mark = m && m.land === this.view && Math.hypot(m.at[0] - x, m.at[1] - z) < 4 ? null : { land: this.view, at: [Math.round(x * 10) / 10, Math.round(z * 10) / 10] }; }
}
