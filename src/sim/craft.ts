/** What somebody has learned in the four trades, what they carry for it and what they have found. Pure arithmetic: no graphics, no words. What stands in the field is in wild.ts */
import { DISH_IDS, DISHES, FISH, FISHES, LARDER, MAT_IDS, OPEN, ROWS, SWAP, TRADE_MAX, TRADE_NEED, TRADES, type DishId, type FishId, type MatId, type TradeId } from '../content/trades';
import { MAIN, type StatId } from '../content/items';
import type { Cls } from '../content/look';
import { GRACES, WISH, type Grace } from '../content/wild';

export type Pouch = Partial<Record<MatId, number>>;
export type Crafted = { /** everything learned so far in each trade */ xp: Record<TradeId, number>; /** cooked and ready, how many portions */ food: Partial<Record<DishId, number>>; /** what is in your stomach, and seconds left */ dish: { id: DishId; secs: number } | null; /** a candle's light that goes with you */ grace: { id: Grace; secs: number } | null; /** a penny is in the well */ wish: boolean; /** what the eating key gives you */ quick: DishId | null; /** the longest of each, in millimetres */ fish: Partial<Record<FishId, number>>; /** everything ever gathered or cooked */ known: string[]; /** the day `used` belongs to */ day: number; /** what has been worked or searched today */ used: string[]; /** what has been found for good: dollies, papers, drawings, hidden chests */ found: string[] };
export const FRESH_CRAFT = (): Crafted => ({ xp: { mine: 0, herb: 0, fish: 0, wood: 0 }, food: {}, dish: null, grace: null, wish: false, quick: null, fish: {}, known: [], day: 0, used: [], found: [] });

/** level, and how far into it */
export function rank(xp: number): { lvl: number; in: number; need: number } { let lvl = 1, x = xp; while (lvl < TRADE_MAX && x >= TRADE_NEED[lvl - 1]!) x -= TRADE_NEED[lvl++ - 1]!; return { lvl, in: lvl >= TRADE_MAX ? 0 : x, need: TRADE_NEED[lvl - 1] ?? 0 }; }

export class Craft {
  xp: Crafted['xp']; food: Crafted['food']; dish: Crafted['dish']; grace: Crafted['grace']; wish: boolean; quick: DishId | null; fish: Crafted['fish']; known: Set<string>; day: number; used: Set<string>; found: Set<string>;
  /** pouch = what everybody shares, kept with the purse */
  constructor(private pouch: () => Pouch, from?: Partial<Crafted>) { const f = { ...FRESH_CRAFT(), ...structuredClone(from ?? {}) }; this.xp = f.xp; this.food = f.food; this.dish = f.dish; this.grace = f.grace; this.wish = f.wish; this.quick = f.quick; this.fish = f.fish; this.known = new Set(f.known); this.day = f.day; this.used = new Set(f.used); this.found = new Set(f.found); }
  get kept(): Crafted { return { xp: { ...this.xp }, food: { ...this.food }, dish: this.dish && { ...this.dish }, grace: this.grace && { ...this.grace }, wish: this.wish, quick: this.quick, fish: { ...this.fish }, known: [...this.known], day: this.day, used: [...this.used], found: [...this.found] }; }
  lvl(t: TradeId) { return rank(this.xp[t]).lvl; }
  /** may this grade be worked yet? */
  can(t: TradeId, grade: number) { return this.lvl(t) >= OPEN[grade]!; }
  /** returns how many levels that made */
  learn(t: TradeId, n: number) { const was = this.lvl(t); this.xp[t] += n; return this.lvl(t) - was; }
  count(m: MatId) { return this.pouch()[m] ?? 0; }
  /** into the pouch. True the very first time */
  give(m: MatId, n: number) { const p = this.pouch(), first = !this.known.has(m); p[m] = (p[m] ?? 0) + n; this.known.add(m); return first; }
  has(L: readonly (readonly [MatId, number])[]) { return L.every(([m, n]) => this.count(m) >= n); }
  pay(L: readonly (readonly [MatId, number])[]) { if (!this.has(L)) return false; const p = this.pouch(); for (const [m, n] of L) { p[m] = p[m]! - n; if (!p[m]) delete p[m]; } return true; }
  /** the next better thing of the same kind */
  static above(m: MatId): MatId | null { const R = ROWS.find((r) => r.includes(m)); return R?.[R.indexOf(m) + 1] ?? null; }
  /** a few of one for one of the next */
  swap(m: MatId) { const up = Craft.above(m); if (!up || !this.pay([[m, SWAP]])) return null; this.give(up, 1); return up; }

  // ---------- the kitchen
  /** how often there is enough for it */
  portions(d: DishId) { return Math.min(...DISHES[d].needs.map(([m, n]) => Math.floor(this.count(m) / n))); }
  room(d: DishId) { return LARDER - (this.food[d] ?? 0); }
  /** good = taken off the fire at the right moment. Returns the number of portions */
  cook(d: DishId, good: boolean) { if (this.room(d) < 1 || !this.pay(DISHES[d].needs)) return 0; const n = Math.min(this.room(d), good ? 2 : 1); this.food[d] = (this.food[d] ?? 0) + n; this.known.add(d); if (!this.quick || !this.food[this.quick]) this.quick = d; return n; }
  get meals(): DishId[] { return DISH_IDS.filter((d) => this.food[d]); }
  /** what the key gives you: the one you picked, or whatever is left */
  get next(): DishId | null { return this.quick && this.food[this.quick] ? this.quick : this.meals[this.meals.length - 1] ?? null; }
  /** one portion fewer, and its effect in place of the last one */
  eat(d: DishId) { const n = this.food[d]; if (!n) return false; if (n > 1) this.food[d] = n - 1; else delete this.food[d]; this.dish = { id: d, secs: DISHES[d].mins * 60 }; if (!this.food[d] && this.quick === d) this.quick = this.next; return true; }
  /** what a dish does for somebody of this class and level */
  static gives(d: DishId, cls: Cls, lvl: number): [StatId, number][] { return DISHES[d].gives.map(([s, a, b]) => [s === 'main' ? MAIN[cls] : s, Math.round(a + b * (lvl - 1))]); }
  /** everything that lasts for a while */
  extra(cls: Cls, lvl: number): [StatId, number][] { return [...(this.dish ? Craft.gives(this.dish.id, cls, lvl) : []), ...(this.grace ? [[this.grace.id, GRACES[this.grace.id]] as [StatId, number]] : []), ...(this.wish ? [['find', WISH.find] as [StatId, number]] : [])]; }
  /** time goes by. True when something has worn off */
  tick(dt: number) { let over = false; if (this.dish && (this.dish.secs -= dt) <= 0) { this.dish = null; over = true; } if (this.grace && (this.grace.secs -= dt) <= 0) { this.grace = null; over = true; } return over; }
  /** a fish on land. Returns whether nobody has seen a longer one from you */
  landed(f: FishId, mm: number) { const best = mm > (this.fish[f] ?? 0); if (best) this.fish[f] = mm; return best; }
  dawn(day: number) { this.day = day; this.used.clear(); this.wish = false; }
  /** how many of something with a number at the end have been found */
  tally(k: string) { let n = 0; for (const f of this.found) if (f.startsWith(k) && /^\d+$/.test(f.slice(k.length))) n++; return n; }
}
const num = (x: unknown, a: number, b: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d), words = (x: unknown, most: number) => [...new Set((Array.isArray(x) ? x : []).filter((s): s is string => typeof s === 'string' && s.length < 24))].slice(0, most);
export function checkPouch(x: any): Pouch { const p: Pouch = {}; for (const m of MAT_IDS) { const n = Math.floor(num(x?.[m], 0, 9999, 0)); if (n) p[m] = n; } return p; }
/** makes sense of what a file says */
export function checkCraft(x: any): Crafted {
  const f = FRESH_CRAFT(); if (!x || typeof x !== 'object') return f; for (const t of TRADES) f.xp[t] = Math.floor(num(x.xp?.[t], 0, 1e6, 0)); for (const d of DISH_IDS) { const n = Math.floor(num(x.food?.[d], 0, LARDER, 0)); if (n) f.food[d] = n; }
  if (x.dish?.id in DISHES) { const s = num(x.dish.secs, 0, DISHES[x.dish.id as DishId].mins * 60, 0); if (s > 0) f.dish = { id: x.dish.id, secs: s }; } if (x.grace?.id in GRACES) { const s = num(x.grace.secs, 0, 1200, 0); if (s > 0) f.grace = { id: x.grace.id, secs: s }; }
  f.wish = x.wish === true; if (x.quick in DISHES) f.quick = x.quick; for (const k of FISHES) { const n = Math.round(num(x.fish?.[k], 0, FISH[k].cm[1] * 11, 0)); if (n) f.fish[k] = n; } f.known = words(x.known, 80); f.day = Math.floor(num(x.day, 0, 1e6, 0)); f.used = words(x.used, 400); f.found = words(x.found, 400); return f;
}
