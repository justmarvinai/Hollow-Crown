/** The painted map: what has been walked is shown, the rest stays a blue chart. Feeds the round map and the large one. */
import { TONE } from '../content/items';
import { LAND_IDS, LANDS, type Land, type LandId, type PlaceId } from '../sim/field';
import type { Fight } from '../sim/fight';
import { RESTS, type HomeId } from '../content/packs';
import { FOLK_IDS, SPOTS } from '../content/town';
import type { Mark } from '../app/save';
import { TEXT } from '../content/text';
import { hyp, noise, ss } from '../sim/math';
import { picture } from './art';
import { badge } from './party';
import { goodAt, type Good } from './icons';
import { TOOL } from '../content/trades';
import { Wild } from '../sim/wild';

const CELL = 4, VK = 4, /** how far you look about: in a cellar only as far as the next wall */ far = (l: Land) => (l.deep ? 9 : 22);
/** a room, not a place to look round in */
const room = (l: Land) => l.inside && !l.deep;
/** where a rest is on the maps. A bed is at the door of its house */
const REST_AT = RESTS.map((r) => { const L = LANDS[r.land], g = room(L) && LANDS[L.gates[0]!.to].gates.find((q) => q.to === r.land); return g ? { id: r.id, land: L.gates[0]!.to, x: g.x, z: g.z } : { id: r.id, land: r.land, x: r.x, z: r.z }; });
const read = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export type Pin = 'you' | 'rest' | 'folk' | 'elite' | 'quiet' | 'mark' | 'chest' | 'new' | 'back' | 'way' | 'board' | 'smith' | 'trade' | 'inn' | 'wagon' | 'trail'; export const PIN: Record<Pin, number> = { you: 0, rest: 1, folk: 2, elite: 3, quiet: 4, mark: 5, chest: 6, new: 7, back: 8, way: 9, board: 10, smith: 11, trade: 12, inn: 13, wagon: 14, trail: 15 }; export const PINS = Object.keys(PIN).length;
export function pin(c: CanvasRenderingContext2D, p: Pin, x: number, y: number, s: number, turn = 0) { const i = picture('pins'); c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.drawImage(i, PIN[p] * 88, 0, 88, 88, -s / 2, -s / 2, s, s); c.restore(); }

/** a cut golden stone with a number, the same as on the list of quests. Cut once, then only stamped: soft shadows are dear, and the map is drawn all the time */
const cut = new Map<string, HTMLCanvasElement>();
function stone(c: CanvasRenderingContext2D, n: string, x: number, y: number, s: number) { const S = s > 48 ? 128 : 64; let p = cut.get(n + S); if (!p) { p = canvas(S * 1.5, S * 1.5); carve(p.getContext('2d')!, n, S * 0.75, S * 0.75, S); if (document.fonts.check("800 20px 'Grenze'")) cut.set(n + S, p); } c.drawImage(p, x - s * 0.75, y - s * 0.75, s * 1.5, s * 1.5); }
function carve(c: CanvasRenderingContext2D, n: string, x: number, y: number, s: number) {
  const r = s / 2, d = (k: number) => { c.beginPath(); c.moveTo(x, y - r * k); c.lineTo(x + r * k, y); c.lineTo(x, y + r * k); c.lineTo(x - r * k, y); c.closePath(); }; c.save(); c.shadowColor = '#050d1ccc'; c.shadowBlur = s * 0.2; d(1.16); c.fillStyle = '#0a1428'; c.fill(); c.shadowBlur = 0; d(1); const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#fff0bd'); g.addColorStop(0.45, '#f1b63c'); g.addColorStop(1, '#a8641a'); c.fillStyle = g; c.fill(); d(0.72); c.fillStyle = '#ffd873'; c.fill();
  c.fillStyle = '#3a1c08'; c.font = `800 ${s * 0.6}px 'Grenze'`; c.textAlign = 'center'; c.fillText(n, x, y + s * 0.19); c.restore();
}

/** the drawing of one region and how much of it you have seen */
class Sheet {
  /** pixels for a metre: a room is small and needs more */ readonly sk: number; readonly w: number; readonly h: number; readonly nx: number; readonly nz: number; readonly cells = new Set<number>(); readonly veil: HTMLCanvasElement; readonly shown: HTMLCanvasElement; private bit: HTMLCanvasElement; /** how well each spot has been seen, before the edge is torn */ private raw: HTMLCanvasElement; version = 0;
  constructor(readonly land: Land, walked: string) {
    const M = land.map, SK = (this.sk = land.deep ? 16 : land.inside ? 32 : 8), SEE = far(land); this.bit = canvas(SEE * 2 * SK + 8, SEE * 2 * SK + 8); this.w = M.x1 - M.x0; this.h = M.z1 - M.z0; this.nx = Math.ceil(this.w / CELL); this.nz = Math.ceil(this.h / CELL); this.veil = canvas(this.w * VK, this.h * VK); this.raw = canvas(this.w * VK, this.h * VK); this.shown = canvas(this.w * SK, this.h * SK); let b = ''; try { b = atob(walked); } catch { /* an old or broken save: start with a blank map */ }
    const v = this.veil.getContext('2d')!, s = this.shown.getContext('2d')!, r = read(this.raw); if (this.open) v.fillRect(0, 0, this.veil.width, this.veil.height); for (let i = 0; i < this.nx * this.nz; i++) if (((b.charCodeAt(i >> 3) || 0) >> (i & 7)) & 1) { this.cells.add(i); if (!this.open) this.stamp(r, i); } if (!this.open && this.cells.size) this.tear(0, 0, this.raw.width, this.raw.height); s.drawImage(this.art, 0, 0, this.shown.width, this.shown.height); s.globalCompositeOperation = 'destination-in'; s.imageSmoothingQuality = 'high'; s.drawImage(this.veil, 0, 0, this.shown.width, this.shown.height); s.globalCompositeOperation = 'source-over';
  }
  /** in town you can ask the way, so nothing is hidden there */
  get open() { return !!(room(this.land) || this.land.peace); }
  get art() { return picture(this.land.id === 'kingsacre' ? 'map' : `map_${this.land.id}`); }
  /** squares walked, as text for the save */
  get walked() { const b = new Uint8Array(Math.ceil((this.nx * this.nz) / 8)); for (const c of this.cells) b[c >> 3]! |= 1 << (c & 7); return btoa(String.fromCharCode(...b)); }
  private stamp(v: CanvasRenderingContext2D, i: number) { const x = ((i % this.nx) + 0.5) * CELL * VK, y = (Math.floor(i / this.nx) + 0.5) * CELL * VK, r = far(this.land) * VK, g = v.createRadialGradient(x, y, r * 0.45, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#000a'); g.addColorStop(1, '#0000'); v.fillStyle = g; v.fillRect(x - r, y - r, r * 2, r * 2); }
  /** paint does not end in a clean line: the edge of what you know runs in and out */
  private tear(x: number, y: number, w: number, h: number) { x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); w = Math.min(this.raw.width - x, Math.ceil(w)); h = Math.min(this.raw.height - y, Math.ceil(h)); if (w <= 0 || h <= 0) return; const d = read(this.raw).getImageData(x, y, w, h), a = d.data; for (let j = 0, p = 3; j < h; j++) for (let i = 0; i < w; i++, p += 4) { const q = a[p]! / 255; if (q <= 0.02 || q >= 0.98) continue; const u = (x + i) / VK, v = (y + j) / VK; a[p] = 255 * ss(0.36, 0.56, q + (noise(u * 0.34, v * 0.34) - 0.5) * 0.5 + (noise(u * 1.3 + 9, v * 1.3) - 0.5) * 0.22); } this.veil.getContext('2d')!.putImageData(d, x, y); }
  cell(x: number, z: number) { return Math.floor((z - this.land.map.z0) / CELL) * this.nx + Math.floor((x - this.land.map.x0) / CELL); }
  walk(x: number, z: number) {
    const M = this.land.map, a = Math.floor((x - M.x0) / CELL), b = Math.floor((z - M.z0) / CELL); if (room(this.land) || a < 0 || b < 0 || a >= this.nx || b >= this.nz) return; const i = b * this.nx + a; if (this.cells.has(i)) return; this.cells.add(i); if (this.open) return; this.version++; this.stamp(read(this.raw), i); const q = far(this.land) * VK; this.tear((a + 0.5) * CELL * VK - q, (b + 0.5) * CELL * VK - q, q * 2, q * 2);
    // redo only the square that changed
    const SK = this.sk, art = this.art, px = Math.round((a + 0.5) * CELL * SK - this.bit.width / 2), py = Math.round((b + 0.5) * CELL * SK - this.bit.height / 2), n = this.bit.width, c = this.bit.getContext('2d')!, k = art.width / this.w / SK; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, n, n); c.drawImage(art, px * k, py * k, n * k, n * k, 0, 0, n, n); c.globalCompositeOperation = 'destination-in'; c.drawImage(this.veil, (px / SK) * VK, (py / SK) * VK, (n / SK) * VK, (n / SK) * VK, 0, 0, n, n); const s = this.shown.getContext('2d')!; s.clearRect(px, py, n, n); s.drawImage(this.bit, px, py);
  }
  known(x: number, z: number) { return this.open || this.cells.has(this.cell(x, z)) || [[8, 0], [-8, 0], [0, 8], [0, -8]].some(([a, b]) => this.cells.has(this.cell(x + a!, z + b!))); }
}

export class Chart {
  private sheets = new Map<LandId, Sheet>(); private from: Partial<Record<LandId, string>> = {}; mark: Mark | null = null; /** the region you stand in, and the one the large map shows */ at: LandId = 'kingsacre'; view: LandId = 'kingsacre';
  /** every region you have walked in, as text for the save */
  get walked(): Partial<Record<LandId, string>> { const o = { ...this.from }; for (const [k, s] of this.sheets) if (s.cells.size) o[k] = s.walked; return o; }
  load(walked: Partial<Record<LandId, string>>, mark: Mark | null) { this.sheets.clear(); this.from = { ...walked }; this.mark = mark; this.bigV = ''; }
  visit(id: LandId) { this.at = this.view = id; }
  private sheet(id: LandId) { let s = this.sheets.get(id); if (!s) this.sheets.set(id, (s = new Sheet(LANDS[id], this.from[id] ?? ''))); return s; }
  /** have you been in this region? */
  been(id: LandId) { return id === this.at || !!this.from[id] || !!this.sheets.get(id)?.cells.size; }
  /** regions with a map of their own */
  get lands(): LandId[] { return LAND_IDS.filter((l) => !room(LANDS[l]) && !LANDS[l].duel); }
  get aspect() { const s = this.sheet(this.view); return s.w / s.h; }
  walk(x: number, z: number) { this.sheet(this.at).walk(x, z); }
  known(x: number, z: number) { return this.sheet(this.at).known(x, z); }
  /** the blue chart under everything, over the whole canvas. The numbers say which part of the region it shows, in metres */
  private under(c: CanvasRenderingContext2D, S: Sheet, x: number, z: number, w: number, h: number) { c.fillStyle = '#10274a'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); if (room(S.land)) return; const p = picture(S.land.id === 'kingsacre' ? 'chart' : `chart_${S.land.id}`), k = p.width / S.w; if (k > 0) c.drawImage(p, x * k, z * k, w * k, h * k, 0, 0, c.canvas.width, c.canvas.height); }
  /** everything worth marking in one region. The people and groups of a region you are not in are not known to anybody */
  private pins(c: CanvasRenderingContext2D, G: Fight, S: Sheet, at: (x: number, z: number) => [number, number], s: number, all: boolean) {
    const L = S.land, here = L.id === G.at, sure = G.story.done.has('map'); if (here) this.goods(c, G, S, at, s * (all ? 0.7 : 0.72)); for (const g of L.gates) if (S.known(g.x, g.z)) pin(c, room(LANDS[g.to]) ? 'inn' : 'way', ...at(g.x, g.z), s * 0.86, room(LANDS[g.to]) ? 0 : Math.atan2(g.out[0], -g.out[1])); for (const r of RESTS) if (r.land === L.id && (all ? S.known(r.x, r.z) : true)) pin(c, 'rest', ...at(r.x, r.z), s * 0.9); for (const q of SPOTS) if (q.land === L.id && q.id === 'board' && S.known(q.x, q.z)) pin(c, G.story.due ? 'back' : 'board', ...at(q.x, q.z), s * 0.86);
    if (here) for (const p of G.packs) { if (!S.known(p.x, p.z)) continue; const e = G.foes.some((f) => f.pack === p.id && f.def.elite && f.alive); pin(c, p.state === 'done' ? 'quiet' : e ? 'elite' : 'folk', ...at(p.x, p.z), s * (e ? 1 : 0.86)); }
    // chests you have walked past and not opened today (all of them once Jost has been told), and the things worth going back for
    for (const b of L.chests) if (!G.spoils.opened.has(b.id) && (sure || S.cells.has(S.cell(b.x, b.z)))) pin(c, 'chest', ...at(b.x, b.z), s * 0.86);
    for (const w of FOLK_IDS) { const p = G.story.spot(w); if (p?.land !== L.id || !S.known(p.x, p.z)) continue; const g = G.story.sign(w), k: Pin | null = g ?? (w === 'harm' && G.story.done.has('hammer') ? 'smith' : w === 'gerrit' ? 'trade' : null); if (k) pin(c, k, ...at(p.x, p.z), s * (g ? 1 : 0.86)); }
    /* the wagon can be heard from far away. Where a trail begins is only known once Button lives by the fire, and from then on it moves along with what you have read */ if (here) { const w = G.happen.wagon, n = G.hunt.nook, T = G.hunt.trail; if (w && w.state !== 'taken') pin(c, 'wagon', ...at(w.x, w.z), s); if (T && T.land === L.id && (T.at > 0 || G.story.done.has('button'))) { const p = n ?? { x: T.lair[0], z: T.lair[1] }; pin(c, 'trail', ...at(p.x, p.z), s); } }
    if (here) for (const d of G.spoils.lying) if (d.item && d.item.rare >= 3) { const [x, y] = at(d.x, d.z), r = s * (d.item.rare === 4 ? 0.34 : 0.26); c.beginPath(); c.moveTo(x, y - r * 1.25); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r, y); c.closePath(); c.lineWidth = r * 0.5; c.strokeStyle = '#0a1428'; c.stroke(); c.fillStyle = TONE[d.item.rare]; c.fill(); }
  }
  /** ore, herbs, trees and water you have the tool for, as long as there is something left today */
  private goods(c: CanvasRenderingContext2D, G: Fight, S: Sheet, at: (x: number, z: number) => [number, number], s: number) {
    const T = G.story.tools, W = c.canvas.width, H = c.canvas.height, i = picture('goods'), z = i.width / 8; if (!T.size || !z) return; for (const n of G.wild.nodes) { const t = Wild.trade(n); if (!T.has(TOOL[t]) || !G.wild.ready(n) || !S.known(n.x, n.z)) continue; const [x, y] = at(n.x, n.z); if (x < -s || y < -s || x > W + s || y > H + s) continue; const [a, b] = goodAt(n.k === 'water' ? 'gudgeon' : (n.k as Good)); c.beginPath(); c.arc(x, y, s * 0.5, 0, 6.3); c.fillStyle = '#0a1c33'; c.fill(); c.beginPath(); c.arc(x, y, s * 0.44, 0, 6.3); c.fillStyle = '#2f6fa8'; c.fill(); c.drawImage(i, a * z, b * z, z, z, x - s * 0.46, y - s * 0.46, s * 0.92, s * 0.92); }
  }
  /** where the quests on your list go on, each with its number from the list. Those that lead to the same place stand side by side */
  private goals(L: { n: number; x: number; z: number }[], at: (x: number, z: number) => [number, number], c: CanvasRenderingContext2D, s: number, rim = 0) {
    const taken: [number, number][] = []; for (const g of L) { let [a, b] = at(g.x, g.z); if (!rim) b -= s * 0.75; const full = () => taken.some(([x, y]) => hyp(x - a, y - b) < s * 0.8); if (rim && full()) { const m = rim / 2, d = hyp(a - m, b - m); if (d > m * 0.6) { const w = Math.atan2(b - m, a - m); for (let i = 1; i < 12 && full(); i++) { const q = w + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((s * 0.9) / d); a = m + Math.cos(q) * d; b = m + Math.sin(q) * d; } } } while (full()) a += s * 0.86; taken.push([a, b]); stone(c, String(g.n), a, b, s); }
  }
  /** the round map: the hero stays in the middle. span = metres from the middle to the rim */
  round(c: CanvasRenderingContext2D, size: number, G: Fight, x: number, z: number, face: number, span: number, time: number) {
    const S = this.sheet(this.at), M = S.land.map; if (S.land.inside) span = Math.min(span, S.land.deep ? 17 : 12); const k = size / 2 / span, at = (a: number, b: number): [number, number] => [size / 2 + (a - x) * k, size / 2 + (b - z) * k]; c.save(); c.clearRect(0, 0, size, size); c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, 6.3); c.clip(); c.imageSmoothingQuality = 'medium'; this.under(c, S, x - span - M.x0, z - span - M.z0, span * 2, span * 2);
    const SK = S.sk, sx = (x - span - M.x0) * SK, sy = (z - span - M.z0) * SK, sw = span * 2 * SK; c.drawImage(S.shown, sx, sy, sw, sw, 0, 0, size, size); const u = size / 188; this.pins(c, G, S, at, 22 * u, false);
    for (const f of G.foes) { if (!f.alive || hyp(f.x - x, f.z - z) > span || (!f.awake && hyp(f.x - x, f.z - z) > 19)) continue; const [a, b] = at(f.x, f.z), r = (f.def.elite ? 4.6 : 2.9) * u; c.beginPath(); c.arc(a, b, r + 1.1 * u, 0, 6.3); c.fillStyle = '#0a1428'; c.fill(); c.beginPath(); c.arc(a, b, r, 0, 6.3); c.fillStyle = f.awake ? '#ff3a34' : '#ffc24a'; c.fill(); }
    if (G.banner) { const [a, b] = at(G.banner.x, G.banner.z); c.beginPath(); c.arc(a, b, 4.8 * k, 0, 6.3); c.strokeStyle = '#2f6be0'; c.lineWidth = 1.8 * u; c.stroke(); }
    // what you follow and your own mark stay on the rim when they are further away
    const edge = (p: Pin, x1: number, z1: number, s: number, m = 11) => { let [a, b] = at(x1, z1); const d = hyp(a - size / 2, b - size / 2), r = size / 2 - m * u; if (d > r) { a = size / 2 + ((a - size / 2) / d) * r; b = size / 2 + ((b - size / 2) / d) * r; } pin(c, p, a, b, s * u); }, beat = Math.sin(time * 4) * 1.5; if (this.mark?.land === this.at) edge('mark', ...this.mark.at, 21 + beat); this.goals(G.goalsIn(this.at), (x1, z1) => { let [a, b] = at(x1, z1); const d = hyp(a - size / 2, b - size / 2), r = size / 2 - 12 * u; if (d > r) { a = size / 2 + ((a - size / 2) / d) * r; b = size / 2 + ((b - size / 2) / d) * r; } return [a, b]; }, c, (21 + beat * 0.6) * u, size);
    for (const m of G.mates) { const [a, b] = at(m.x, m.z); if (hyp(a - size / 2, b - size / 2) < size / 2 - 6 * u) badge(c, m.who, a, b, 12.5 * u, m.state === 'down'); } pin(c, 'you', size / 2, size / 2, 25 * u, Math.PI - face); c.restore();
  }
  /** the large map, filling the canvas */
  large(cv: HTMLCanvasElement, G: Fight, seen: Set<PlaceId>, time: number) {
    const S = this.sheet(this.view), M = S.land.map, c = cv.getContext('2d')!, k = cv.width / S.w, at = (x: number, z: number): [number, number] => [(x - M.x0) * k, (z - M.z0) * k], u = cv.height / 900, h = G.hero; c.imageSmoothingQuality = 'high'; this.under(c, S, 0, 0, S.w, S.h);
    const o = this.big ??= canvas(cv.width, cv.height), key = `${this.view}${S.version}`; if (o.width !== cv.width || o.height !== cv.height || this.bigV !== key) { o.width = cv.width; o.height = cv.height; const q = o.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(S.art, 0, 0, o.width, o.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(S.veil, 0, 0, o.width, o.height); this.bigV = key; } c.drawImage(o, 0, 0); this.pins(c, G, S, at, 40 * u, true);
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const [id, p] of Object.entries(S.land.places) as [PlaceId, { x: number; z: number; r: number }][]) { if (!seen.has(id)) continue; const [x, y] = at(p.x, p.z + Math.min(8.4, p.r)), s = 34 * u; c.font = `700 ${s}px 'Grenze'`; c.strokeStyle = '#0a1c33'; c.lineWidth = s * 0.26; c.strokeText(TEXT.place[id][0], x, y); c.fillStyle = '#ffffff'; c.fillText(TEXT.place[id][0], x, y); }
    this.rests(c, G, at, u, time); if (this.mark?.land === this.view) pin(c, 'mark', ...at(...this.mark.at), (42 + Math.sin(time * 4) * 3) * u); this.goals(G.goalsIn(this.view), at, c, (40 + Math.sin(time * 4) * 2) * u); if (this.view === this.at) for (const m of G.mates) badge(c, m.who, ...at(m.x, m.z), 27 * u, m.state === 'down'); if (this.view === this.at) pin(c, 'you', ...at(h.x, h.z), 46 * u, Math.PI - h.face); else { /* under a roof you are at its door */ const d = LANDS[this.at].inside && S.land.gates.find((g) => g.to === this.at); if (d) pin(c, 'you', ...at(d.x, d.z + 3), 46 * u); }
  }
  /** the resting place under the pointer that you know, 0 to 1 in both directions */
  rest(u: number, v: number, G: Fight): HomeId | null { const S = this.sheet(this.view), M = S.land.map, x = M.x0 + u * S.w, z = M.z0 + v * S.h, d = (r: { x: number; z: number }) => hyp(r.x - x, r.z - z); return REST_AT.filter((r) => r.land === this.view && G.story.rested.has(r.id) && d(r) < S.h * 0.034).sort((a, b) => d(a) - d(b))[0]?.id ?? null; }
  /** the one the pointer is on */ over: HomeId | null = null;
  /** where you can go back to glows a little, and says its name when you point at it */
  private rests(c: CanvasRenderingContext2D, G: Fight, at: (x: number, z: number) => [number, number], u: number, time: number) {
    for (const r of REST_AT) { if (r.land !== this.view || !G.story.rested.has(r.id)) continue; const [x, y] = at(r.x, r.z), on = this.over === r.id, q = (on ? 34 : 27 + Math.sin(time * 2.4) * 2.5) * u; c.beginPath(); c.arc(x, y, q, 0, 6.3); c.strokeStyle = '#0a1c33'; c.lineWidth = 7 * u; c.stroke(); c.strokeStyle = on ? '#fff3c8' : '#f1b63c'; c.lineWidth = 3.4 * u; c.stroke(); if (!on) continue; pin(c, 'rest', x, y, 52 * u); const go = G.mayGo(r.id), t = go ? TEXT.goTo(TEXT.home[r.id]) : G.held(r.id) ? TEXT.goHeld : TEXT.goBusy, s = 30 * u; c.font = `700 ${s}px 'Grenze'`; c.textAlign = 'center'; const w = c.measureText(t).width / 2 + s * 0.6, X = Math.min(c.canvas.width - w - 4 * u, Math.max(w + 4 * u, x)), Y = y - 62 * u < s * 1.2 ? y + 74 * u : y - 50 * u; c.fillStyle = '#0f2747f2'; c.beginPath(); c.roundRect(X - w, Y - s * 1.02, w * 2, s * 1.46, s * 0.24); c.fill(); c.strokeStyle = '#d99a2b'; c.lineWidth = 2.4 * u; c.stroke(); c.fillStyle = go ? '#ffe39a' : '#ff9d86'; c.fillText(t, X, Y); }
  }
  private big: HTMLCanvasElement | null = null; private bigV = '';
  /** a click on the large map, 0 to 1 in both directions */
  click(u: number, v: number) { const S = this.sheet(this.view), M = S.land.map, x = M.x0 + u * S.w, z = M.z0 + v * S.h, m = this.mark; this.mark = m && m.land === this.view && hyp(m.at[0] - x, m.at[1] - z) < 4 ? null : { land: this.view, at: [Math.round(x * 10) / 10, Math.round(z * 10) / 10] }; }
}
