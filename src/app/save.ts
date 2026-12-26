/** Characters on this computer. The format has a number; older saves are brought up to date when they are read. */
import { checkLook, type Look } from '../content/look';
import { HOMES, PACKS, type HomeId } from '../content/packs';
import { BOX } from '../content/items';
import { LAND_IDS, PLACE_IDS, type LandId, type PlaceId } from '../sim/field';
import { checkItem, checkOwned, type Item, type Owned } from '../sim/gear';
import { checkKept, type Kept } from '../sim/company';
import { checkCraft, FRESH_CRAFT, type Crafted } from '../sim/craft';
import { checkGrown, type Grown } from '../sim/growth';
import { checkTold, FRESH, TRACK, type Told } from '../sim/story';
import { TIME } from '../content/time';

export const VERSION = 11, SLOTS = 6;
export type Character = { id: string; look: Look; /** mornings since the start, how often the field has started over, and the hour */ day: number; round: number; clock: number; home: HomeId; seen: PlaceId[]; /** squares of the map already walked, one line for each region */ walked: Partial<Record<LandId, string>>; mark: Mark | null; /** what they have been asked to do and what they did */ told: Told; /** what they wear and carry */ gear: Owned; /** level, experience, panes and which ability sits on which key */ grown: Grown; /** who has joined, what they wear and know, and who of them comes along */ company: Kept; /** the four trades, what they have cooked, found and used up today */ craft: Crafted; /** chests already opened today */ opened: PlaceId[]; secs: number; at: number };
/** a pin on the map */
export type Mark = { land: LandId; at: [number, number] };
export type SaveFile = { v: number; last: string | null; list: Character[]; /** the box in the inn. It belongs to everybody */ box: Item[] };
const KEY = 'hollow-crown.save';
/** one step per version: MOVE[n] turns a save of version n into version n + 1 */
export const MOVE: Record<number, (s: any) => any> = {
  // the very first format was a single look without a list
  0: (s) => ({ v: 1, last: s?.look ? 'first' : null, list: s?.look ? [{ id: 'first', look: s.look }] : [] }),
  // before loot: nobody owned anything. The missing gear becomes the class's own set when the list is read
  1: (s) => ({ ...s, v: 2 }),
  // before the two bodies: six faces in one row, his and hers by turns. Now each body has three of its own
  2: (s) => ({ ...s, v: 3, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { const f = c?.look?.face; return Number.isInteger(f) && f >= 0 && f < 6 ? { ...c, look: { ...c.look, body: f % 2, face: f >> 1 } } : c; }) }),
  // before levels: things counted 1, 2, 3 …; now they carry the level of whoever dropped them, two steps apart. The missing growth starts at level 1 when the list is read
  3: (s) => { const up = (i: any) => (i && typeof i === 'object' && Number.isFinite(i.lvl) ? { ...i, lvl: i.lvl * 2 - 1 } : i); return { ...s, v: 4, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => (c?.gear && typeof c.gear === 'object' ? { ...c, gear: { ...c.gear, bag: Array.isArray(c.gear.bag) ? c.gear.bag.map(up) : c.gear.bag, worn: c.gear.worn && typeof c.gear.worn === 'object' ? Object.fromEntries(Object.entries(c.gear.worn).map(([k, i]) => [k, up(i)])) : c.gear.worn } } : c)) }; },
  // before Harrow Cross: one region, one trader, nobody to talk to. The map and the pin belong to Kingsacre, and the wages are still owing
  4: (s) => ({ ...s, v: 5, box: [], list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { if (!c || typeof c !== 'object') return c; const { stall, ...gear } = c.gear && typeof c.gear === 'object' ? c.gear : ({} as any); return { ...c, walked: typeof c.walked === 'string' ? { kingsacre: c.walked } : {}, mark: Array.isArray(c.mark) ? { land: 'kingsacre', at: c.mark } : null, ...(c.gear ? { gear: { ...gear, scrap: 0, stalls: stall ? { hob: stall } : {} } } : {}) }; }) }),
  // before the sun moved: days were only counted when the field started over, and one quest at a time was followed. Now up to five are on the list
  5: (s) => ({ ...s, v: 6, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { if (!c || typeof c !== 'object') return c; const t = c.told && typeof c.told === 'object' ? c.told : null, open = Object.keys(t?.at ?? {}); return { ...c, round: c.day, clock: TIME.first, ...(t ? { told: { ...t, track: [...new Set([...(t.follow ? [t.follow] : []), ...open])].slice(0, TRACK) } } : {}) }; }) }),
  // before the companions and the Harrier: nobody had joined yet, and Reavers could shoot. The twin crossbows go into the bag, the axes back into the hands
  6: (s) => ({ ...s, v: 7, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { if (!c || typeof c !== 'object') return c; const g = c.gear, w = g?.worn?.weapon, off = c.look?.cls === 'reaver' && w?.base === 'bows'; return { ...c, company: { own: {}, out: [] }, ...(off ? { gear: { ...g, worn: { ...g.worn, weapon: { id: 1, base: 'axes', rare: 0, lvl: 1, q: 50, stats: [] } }, bag: [...(Array.isArray(g.bag) ? g.bag : []), w] } } : {}) }; }) }),
  // before the first officer could be fought: nobody had won a duel
  7: (s) => ({ ...s, v: 8, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => (c?.told && typeof c.told === 'object' ? { ...c, told: { ...c.told, beaten: {} } } : c)) }),
  // before the trades: a piece could be worked over five times. Now it goes to twenty in smaller steps, so the old ones count double
  8: (s) => { const up = (i: any) => (i && typeof i === 'object' && i.up > 0 ? { ...i, up: Math.min(10, i.up * 2) } : i), all = (L: any) => (Array.isArray(L) ? L.map(up) : L), worn = (w: any) => (w && typeof w === 'object' ? Object.fromEntries(Object.entries(w).map(([k, i]) => [k, up(i)])) : w); return { ...s, v: 9, box: all(s.box), list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { if (!c || typeof c !== 'object') return c; const own = c.company?.own; return { ...c, craft: null, ...(c.gear && typeof c.gear === 'object' ? { gear: { ...c.gear, bag: all(c.gear.bag), worn: worn(c.gear.worn), pouch: {} } } : {}), ...(own && typeof own === 'object' ? { company: { ...c.company, own: Object.fromEntries(Object.entries(own).map(([k, m]: [string, any]) => [k, m && typeof m === 'object' && m.worn ? { ...m, worn: worn(m.worn) } : m])) } } : {}) }; }) }; },
  // before the Upper Fields: the Reeve stood right behind the tollgate. Whoever was sent to him has the way open, and hears about the barn, the mill and the book as well. Nobody has to ride on the cart again
  9: (s) => ({ ...s, v: 10, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { if (!c || typeof c !== 'object') return c; const t = c.told && typeof c.told === 'object' ? c.told : FRESH(), sent = !!t.at?.reeve || (Array.isArray(t.done) && t.done.includes('reeve')) || !!t.beaten?.reeve, fresh = { g: 0, got: [], n: 0 }; return { ...c, told: { ...t, deeds: ['cart', ...(sent ? ['gate', 'p:gate'] : [])], rested: ['cart', ...(c.home && c.home !== 'cart' ? [c.home] : [])], ...(sent ? { at: { ...t.at, barn: fresh, mill: fresh, book: fresh } } : {}) } }; }) }),
  // before Hartwood: whoever has stopped the Reeve finds the west gate open. Nobody had counted what they put down either, but whoever stood in a group that is gone has been met
  10: (s) => ({ ...s, v: 11, list: (Array.isArray(s.list) ? s.list : []).map((c: any) => { const t = c?.told; if (!t || typeof t !== 'object') return c; const D: string[] = Array.isArray(t.deeds) ? t.deeds : [], met: Record<string, number> = {}; for (const p of PACKS) if (D.includes(`p:${p.id}`)) for (const [k] of p.foes) met[k] = (met[k] ?? 0) + 1; return { ...c, told: { ...t, met, deeds: t.beaten?.reeve && !D.includes('west') ? [...D, 'west'] : D } }; }) }),
};
const places = (x: unknown): PlaceId[] => (Array.isArray(x) ? x : []).filter((p) => PLACE_IDS.includes(p));
const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
export function read(raw: string | null): SaveFile {
  const none: SaveFile = { v: VERSION, last: null, list: [], box: [] }; if (!raw) return none; let s: any; try { s = JSON.parse(raw); } catch { return none; } if (!s || typeof s !== 'object') return none;
  let v = num(s.v, 0); if (v > VERSION) return none; while (v < VERSION) { s = MOVE[v]!(s); v++; }
  const list: Character[] = []; for (const c of Array.isArray(s.list) ? s.list.slice(0, SLOTS) : []) { const look = checkLook(c?.look); if (!look) continue; const m = c.mark, grown = checkGrown(look.cls, c.grown); list.push({ id: String(c.id ?? list.length), look, day: Math.max(0, Math.floor(num(c.day, 0))), round: Math.max(0, Math.floor(num(c.round, 0))), clock: Math.max(0, Math.min(23.99, num(c.clock, TIME.first))), home: HOMES.includes(c.home) ? c.home : 'cart', seen: places(c.seen), walked: Object.fromEntries(LAND_IDS.flatMap((l) => (typeof c.walked?.[l] === 'string' ? [[l, c.walked[l]]] : []))), mark: LAND_IDS.includes(m?.land) && Array.isArray(m.at) && m.at.length === 2 && m.at.every((q: any) => Number.isFinite(q)) ? { land: m.land, at: [m.at[0], m.at[1]] } : null, told: checkTold(c.told), gear: checkOwned(look.cls, c.gear), grown, craft: checkCraft(c.craft), company: checkKept(c.company, look.cls, grown.lvl), opened: places(c.opened), secs: num(c.secs, 0), at: num(c.at, 0) }); }
  return { v: VERSION, last: list.some((c) => c.id === s.last) ? s.last : list[0]?.id ?? null, list, box: (Array.isArray(s.box) ? s.box : []).slice(0, BOX).map(checkItem).filter((i: Item | null): i is Item => !!i).map((i: Item, n: number) => ({ ...i, id: n + 1 })) };
}
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
/** one character as a file of its own, to keep somewhere safe or to take to another computer */
export const pack = (c: Character) => JSON.stringify({ game: 'hollow-crown', v: VERSION, last: c.id, list: [c], box: [] });
export const unpack = (raw: string): Character | null => read(raw).list[0] ?? null;
export class Saves {
  file: SaveFile;
  constructor(private box: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage) { let raw: string | null = null; try { raw = this.box?.getItem(KEY) ?? null; } catch { /* storage switched off */ } this.file = read(raw); }
  get last() { return this.file.list.find((c) => c.id === this.file.last) ?? null; }
  get full() { return this.file.list.length >= SLOTS; }
  add(look: Look): Character { const c: Character = { id: newId(), look, day: 0, round: 0, clock: TIME.first, home: 'cart', seen: [], walked: {}, mark: null, told: FRESH(), gear: checkOwned(look.cls, null), grown: checkGrown(look.cls, null), company: { own: {}, out: [] }, craft: FRESH_CRAFT(), opened: [], secs: 0, at: Date.now() }; this.file.list.unshift(c); this.file.last = c.id; this.write(); return c; }
  /** a character from a file. It moves in next to the others, even if it once came from here */
  take(c: Character): Character | null { if (this.full) return null; const n = { ...c, id: newId(), at: Date.now() }; this.file.list.unshift(n); this.file.last = n.id; this.write(); return n; }
  use(id: string) { this.file.last = id; this.write(); }
  drop(id: string) { this.file.list = this.file.list.filter((c) => c.id !== id); if (this.file.last === id) this.file.last = this.file.list[0]?.id ?? null; this.write(); }
  private soon = 0;
  /** write it down in a quiet moment instead of in the middle of a fight */
  later() { if (this.soon) return; if (typeof requestIdleCallback !== 'function') { this.write(); return; } this.soon = requestIdleCallback(() => this.write(), { timeout: 2000 }); }
  write() { if (this.soon) { cancelIdleCallback(this.soon); this.soon = 0; } try { this.box?.setItem(KEY, JSON.stringify(this.file)); } catch { /* private window: play on without saving */ } }
}
