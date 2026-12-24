/** Characters on this computer. The format has a number; older saves are brought up to date when they are read. */
import { checkLook, type Look } from '../content/look';
import type { PlaceId } from '../sim/field';

export const VERSION = 1, SLOTS = 6;
export type Character = { id: string; look: Look; day: number; home: 'cart' | 'candles'; seen: PlaceId[]; /** squares of the map already walked */ walked: string; mark: [number, number] | null; secs: number; at: number };
export type SaveFile = { v: number; last: string | null; list: Character[] };
const KEY = 'hollow-crown.save', IDS: PlaceId[] = ['gate', 'floor', 'barley', 'orchard', 'pond', 'candles'];
/** one step per version: MOVE[n] turns a save of version n into version n + 1 */
export const MOVE: Record<number, (s: any) => any> = {
  // the very first format was a single look without a list
  0: (s) => ({ v: 1, last: s?.look ? 'first' : null, list: s?.look ? [{ id: 'first', look: s.look }] : [] }),
};
const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
export function read(raw: string | null): SaveFile {
  const none: SaveFile = { v: VERSION, last: null, list: [] }; if (!raw) return none; let s: any; try { s = JSON.parse(raw); } catch { return none; } if (!s || typeof s !== 'object') return none;
  let v = num(s.v, 0); if (v > VERSION) return none; while (v < VERSION) { s = MOVE[v]!(s); v++; }
  const list: Character[] = []; for (const c of Array.isArray(s.list) ? s.list.slice(0, SLOTS) : []) { const look = checkLook(c?.look); if (!look) continue; const m = c.mark; list.push({ id: String(c.id ?? list.length), look, day: Math.max(0, Math.floor(num(c.day, 0))), home: c.home === 'candles' ? 'candles' : 'cart', seen: (Array.isArray(c.seen) ? c.seen : []).filter((x: any) => IDS.includes(x)), walked: typeof c.walked === 'string' ? c.walked : '', mark: Array.isArray(m) && m.length === 2 && m.every((q: any) => Number.isFinite(q)) ? [m[0], m[1]] : null, secs: num(c.secs, 0), at: num(c.at, 0) }); }
  return { v: VERSION, last: list.some((c) => c.id === s.last) ? s.last : list[0]?.id ?? null, list };
}
export class Saves {
  file: SaveFile;
  constructor(private box: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage) { let raw: string | null = null; try { raw = this.box?.getItem(KEY) ?? null; } catch { /* storage switched off */ } this.file = read(raw); }
  get last() { return this.file.list.find((c) => c.id === this.file.last) ?? null; }
  get full() { return this.file.list.length >= SLOTS; }
  add(look: Look): Character { const c: Character = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), look, day: 0, home: 'cart', seen: [], walked: '', mark: null, secs: 0, at: Date.now() }; this.file.list.unshift(c); this.file.last = c.id; this.write(); return c; }
  use(id: string) { this.file.last = id; this.write(); }
  drop(id: string) { this.file.list = this.file.list.filter((c) => c.id !== id); if (this.file.last === id) this.file.last = this.file.list[0]?.id ?? null; this.write(); }
  write() { try { this.box?.setItem(KEY, JSON.stringify(this.file)); } catch { /* private window: play on without saving */ } }
}
