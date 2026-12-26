/** What a character owns and what it does for them. Pure arithmetic: no graphics, no words. */
import { FIRST } from '../content/fit';
import { MULE } from '../content/town';
import { ARMOUR, BAG, CAP, CHARMS, CRIT, DRY, EDGE, GROW, kindOf, KINDS, LEAN, MAIN, PERCENT, POINT, POWER_IDS, POWERS, RARE, SETS, SET_IDS, SLOTS, SOAK, STALL, STATS, STAT_IDS, TRAITS, TRAIT_IDS, usersOf, WEAPONS, WEIGHT, type Home, type Kind, type PowerId, type Rarity, type SetId, type Slot, type StatId, type TraitId } from '../content/items';
import type { ArmId } from '../content/arms';
import { THEIRS } from '../content/mates';
import type { Cls } from '../content/look';
import { HEROES } from '../content/moves';
import { LEVELS, NODES } from '../content/nodes';
import { FORGE, TRADERS, type TraderId } from '../content/town';
import { AGAINST, GEMS, LINING, ORES, RAISE, TEMPER, temper, WOODS, type Against, type MatId } from '../content/trades';
import { checkPouch, type Pouch } from './craft';
import { clamp, rng, type Rng } from './math';

export type Item = { id: number; /** a weapon, a charm, or set.kind */ base: string; rare: Rarity; lvl: number; /** how well this one is made, 0 to 100 */ q: number; stats: [StatId, number][]; trait?: TraitId; power?: PowerId; /** how often Harm has worked it over */ up?: number; /** the hide Nell has sewn in, by what it keeps out */ lined?: Against; /** the one stat he may change, how often he has, and what he has on offer right now */ turn?: { n: number; times: number; offer?: [StatId, number][] }; lock?: boolean; junk?: boolean; fresh?: boolean };
export type Worn = Partial<Record<Slot, Item>>;
export const itemKind = (base: string): Kind => (base in WEAPONS ? 'weapon' : base in CHARMS ? 'charm' : (base.split('.')[1] as Kind));
export const setOf = (base: string): SetId | null => { const s = base.split('.')[0] as SetId; return base.includes('.') && s in SETS ? s : null; };
export const known = (base: unknown): base is string => typeof base === 'string' && (base in WEAPONS || base in CHARMS || (!!setOf(base) && itemKind(base) in ARMOUR));
/** may this class use it? */
export const fits = (i: Item, cls: Cls) => !(i.base in WEAPONS) || usersOf(i.base).includes(cls);
/** may this power be in that piece? It belongs to a kind of armour or to a type of weapon, whatever the piece looks like */
export const sits = (p: PowerId, base: string) => { const b = POWERS[p].base; return b in WEAPONS ? base in WEAPONS && WEAPONS[b]!.arm === WEAPONS[base]!.arm : itemKind(b) === itemKind(base); };
/** the weapon type somebody is holding */
export const armOf = (w: Worn): ArmId => WEAPONS[w.weapon?.base ?? 'sword']!.arm;
const made = (q: number) => 0.94 + (0.12 * q) / 100;
const better = (i: Item) => temper(i.up ?? 0);
/** the stats of a thing the way they count, with everything the smith did to it */
/** a step of two in a hundred must count on a small number as well, so those keep a tenth */
const fine = (v: number) => (v < 50 ? Math.round(v * 10) / 10 : Math.round(v));
export const statsOf = (i: Item): [StatId, number][] => (i.up ? i.stats.map(([s, v]) => [s, fine(v * better(i))]) : i.stats);
export const edgeOf = (i: Item) => Math.round(EDGE * WEAPONS[i.base]!.hit * RARE[i.rare].grade * (1 + GROW.edge * (i.lvl - 1)) * made(i.q) * better(i));
export const armourOf = (i: Item) => { const s = setOf(i.base), k = itemKind(i.base) as keyof typeof ARMOUR; return s ? (i.up ? fine : Math.round)(ARMOUR[k] * WEIGHT[SETS[s].weight].armour * RARE[i.rare].grade * (1 + GROW.armour * (i.lvl - 1)) * made(i.q) * better(i)) : 0; };
export const priceOf = (i: Item) => Math.max(1, Math.round(RARE[i.rare].coins * (1 + GROW.coins * (i.lvl - 1)) * (0.85 + (0.3 * i.q) / 100)));

/** what all your gear together makes of you */
export type Might = {
  health: number; armour: number; /** share of a blow that reaches you */ soak: number; edge: number; swing: number; /** everything you do is multiplied by this */ hit: number; main: number; vit: number; crit: number; critd: number; back: number; cool: number; move: number; rate: number; flask: number; kill: number; find: number; /** metres */ dash: number; refill: number; /** what the lining keeps out, 0 to 0.25 */ fire: number; frost: number; light: number;
  traits: Set<TraitId>; powers: Set<PowerId>; sets: [SetId, number][]; panes: ReadonlySet<string>;
};
/** what levels and panes add to what you wear */
export type Grew = { lvl: number; panes: ReadonlySet<string>; /** a meal, somebody's draught */ extra?: readonly [StatId, number][] };
const NONE: Grew = { lvl: 1, panes: new Set() };
/** theirs = for somebody who came along: only the traits and powers that do something for them count */
export function might(cls: Cls, worn: Worn, grew: Grew = NONE, theirs = false): Might {
  const st = HEROES[cls], sum = Object.fromEntries(STAT_IDS.map((s) => [s, 0])) as Record<StatId, number>, traits = new Set<TraitId>(), powers = new Set<PowerId>(), sets = new Map<SetId, number>(), out = { fire: 0, light: 0 }; let armour = 0, far = 1;
  for (const s of SLOTS) { const i = worn[s]; if (!i) continue; for (const [k, v] of statsOf(i)) sum[k] += v; if (i.trait && (!theirs || THEIRS.traits.includes(i.trait))) traits.add(i.trait); if (i.power && (!theirs || THEIRS.powers.includes(i.power))) powers.add(i.power); if (i.base in CHARMS) { const [k, v] = CHARMS[i.base]!; sum[k] += v; } const q = setOf(i.base); if (i.lined) out[i.lined] += LINING.share; if (q) { armour += armourOf(i); far += WEIGHT[SETS[q].weight].dash; sets.set(q, (sets.get(q) ?? 0) + 1); } }
  if (grew.extra) for (const [k, v] of grew.extra) sum[k] += v; for (const [q, n] of sets) if (n >= 2) { const [k, v] = SETS[q].two; sum[k] += v; } sum[MAIN[cls]] += LEVELS.main * (grew.lvl - 1); sum.vit += LEVELS.vit * (grew.lvl - 1); for (const k of STAT_IDS) sum[k] = Math.min(Math.round(sum[k] * 10) / 10, CAP[k] ?? 1e9);
  const w = worn.weapon, edge = w ? edgeOf(w) : 20, main = sum[MAIN[cls]], a = Math.round(armour * (1 + sum.ward / 100));
  return { health: Math.round((st.hp + sum.vit * POINT.vit) * (grew.panes.has('nothing2') ? NODES.nothing2!.w : 1)), armour: a, soak: SOAK / (SOAK + a), edge, swing: w ? WEAPONS[w.base]!.swing : 1, hit: (edge / EDGE) * (1 + main * POINT.main), main, vit: sum.vit, crit: (CRIT.base + sum.crit) / 100, critd: (CRIT.dmg + sum.critd) / 100, back: sum.back / 100, cool: sum.cool / 100, move: sum.move / 100, rate: sum.rate / 100, flask: sum.flask / 100, kill: sum.kill, find: sum.find / 100, dash: st.dash.dist * far, refill: st.dash.refill / (1 + sum.dash / 100), fire: out.fire, frost: 0, light: out.light, traits, powers, sets: [...sets].sort((x, y) => y[1] - x[1]), panes: grew.panes };
}
/** one number for "how much harm" and one for "how much can I take", to compare things with */
export const harm = (m: Might) => m.hit * m.swing * (1 + m.rate) * (1 + m.crit * m.critd) * (1 + 0.35 * m.back) * (1 + 0.35 * m.cool);
export const grit = (m: Might) => (m.health / m.soak) * (1 + 0.25 * m.flask) + m.kill * 9;
const worth = (m: Might) => Math.sqrt(harm(m) * grit(m)) * (1 + 0.25 * m.move + 0.06 * (HEROES.warden.dash.refill / m.refill - 1) + 0.12 * m.find) * (1 + 0.05 * m.traits.size + 0.09 * m.powers.size);
/** the slot a thing would go into: an empty one first, otherwise the weaker of the two */
export function slotFor(cls: Cls, worn: Worn, i: Item, grew: Grew = NONE, theirs = false): Slot { const k = itemKind(i.base); if (k !== 'charm') return k; if (!worn.charm1) return 'charm1'; if (!worn.charm2) return 'charm2'; return worth(might(cls, { ...worn, charm1: i }, grew, theirs)) >= worth(might(cls, { ...worn, charm2: i }, grew, theirs)) ? 'charm1' : 'charm2'; }
/** how much better (above 0) or worse this would make you, as a share */
export function gain(cls: Cls, worn: Worn, i: Item, grew: Grew = NONE, can = fits(i, cls), theirs = false): number { if (!can) return -1; const now = worth(might(cls, worn, grew, theirs)); return worth(might(cls, { ...worn, [slotFor(cls, worn, i, grew, theirs)]: i }, grew, theirs)) / now - 1; }

// ------------------------------------------------------------------ making things
const pick = <T>(r: Rng, L: readonly T[], w: (x: T) => number): T => { let s = 0; for (const x of L) s += w(x); let t = r() * s; for (const x of L) if ((t -= w(x)) <= 0) return x; return L[L.length - 1]!; };
export type Luck = { /** things found since the last epic, and since the last legendary */ dry: number; gold: number };
/** the odds for each rarity right now, adding up to 1 */
export function odds(boost = 1, find = 0, luck: Luck = { dry: 0, gold: 0 }): Record<Rarity, number> {
  const f = boost * (1 + find), e = f * (1 + Math.max(0, luck.dry - DRY.after) * DRY.step), g = f * (1 + Math.max(0, luck.gold - DRY.gold) * DRY.goldStep), w = [RARE[0].weight / Math.sqrt(f), RARE[1].weight, RARE[2].weight * Math.sqrt(f), RARE[3].weight * e, RARE[4].weight * g], s = w.reduce((a, b) => a + b, 0); return Object.fromEntries(w.map((x, i) => [i, x / s])) as Record<Rarity, number>;
}
export const rarity = (r: Rng, boost = 1, find = 0, luck?: Luck): Rarity => { const o = odds(boost, find, luck); return Number(pick(r, Object.keys(o), (k) => o[Number(k) as Rarity])) as Rarity; };
const amount = (r: Rng, s: StatId, lvl: number, rare: Rarity, kind: Kind) => Math.max(1, Math.round((STATS[s].base + STATS[s].per * (lvl - 1)) * RARE[rare].roll * (0.72 + 0.34 * r()) * (kind === 'chest' || kind === 'weapon' ? 1.15 : 1)));
/** weapon types somebody in the company can use, and whose main stat belongs on them */
export type Hands = Partial<Record<ArmId, Cls>>;
type Want = { lvl: number; rare: Rarity; party: Cls[]; /** whose things people wear there. Without it: what fits the level */ home?: Home; /** weapon types the company can use. Without it: whatever these classes can */ hands?: Hands; kind?: Kind; base?: string; power?: PowerId; own?: ReadonlySet<PowerId> };
/** from this level on people carry what is worn in Hartwood */
const WOODS_FROM = 9;
/** one new thing. It has no number yet: Gear.add gives it one */
export function make(r: Rng, o: Want): Item {
  const L = o.lvl, R = RARE[o.rare], home = o.home ?? (L >= WOODS_FROM ? 'wood' : 'fields'), near = (s: SetId) => { const f = SETS[s]?.from; return !f ? (home === 'wood' ? 0.6 : 1) : f === home ? (home === 'wood' ? 3.6 : 2.6) : f === 'wood' ? 0 : 0.7; }, use = (w: string) => (o.hands ? WEAPONS[w]!.arm in o.hands : usersOf(w).some((c) => o.party.includes(c))); let base = o.base, power = o.power; if (o.rare === 4 && !power) power = pick(r, POWER_IDS.filter((p) => { const q = POWERS[p]; return near(q.base.split('.')[0] as SetId) > 0 && (!q.cls || o.party.includes(q.cls)) && (!(q.base in WEAPONS) || use(q.base)) && (!o.kind || itemKind(q.base) === o.kind); }), (p) => (o.own?.has(p) ? 0.2 : 1) * (SETS[POWERS[p].base.split('.')[0] as SetId]?.from === 'wood' ? 2.2 : 1)); if (o.rare === 4) base = POWERS[power!].base;
  if (!base) { const k = o.kind ?? pick(r, KINDS, (x) => (x === 'charm' ? 1.5 : x === 'weapon' ? 1.25 : 1)); base = k === 'weapon' ? pick(r, Object.keys(WEAPONS).filter(use), /* every type equally often, however many looks it has */ (w) => (/* yours come twice as often as theirs */ usersOf(w).includes(o.party[0]!) ? 1 : 0.5) / Object.values(WEAPONS).filter((q) => q.arm === WEAPONS[w]!.arm).length) : k === 'charm' ? pick(r, Object.keys(CHARMS), () => 1) : `${pick(r, SET_IDS, near)}.${k}`; }
  const kind = itemKind(base), n = R.stats[0] + (r() < 0.5 ? R.stats[1] - R.stats[0] : 0), pool = STAT_IDS.filter((s) => STATS[s].on.includes(kind) && s !== 'def' && s !== 'int' && s !== 'str'), mains = ['def', 'int', 'str'] as StatId[], ours = o.party.map((c) => MAIN[c]), hands = kind === 'weapon' ? (o.hands?.[WEAPONS[base]!.arm] ? [o.hands[WEAPONS[base]!.arm]!] : usersOf(base).filter((c) => o.party.includes(c)).concat(usersOf(base))) : [], stats: [StatId, number][] = [];
  const roll = (s: StatId) => amount(r, s, L, o.rare, kind);
  let own = kind !== 'charm' || r() < 0.6; for (let i = 0; i < n; i++) { if (own && r() < (i === 0 ? 0.55 : 0.4)) { own = false; const s = kind === 'weapon' ? MAIN[hands[0]!] : r() < LEAN ? pick(r, ours, () => 1) : pick(r, mains.filter((m) => !ours.includes(m)).concat(mains.every((m) => ours.includes(m)) ? ours : []), () => 1); stats.push([s, roll(s)]); continue; } const s = pick(r, pool, (x) => (x === 'vit' ? 1.8 : 1)); pool.splice(pool.indexOf(s), 1); stats.push([s, roll(s)]); }
  stats.sort((a, b) => STAT_IDS.indexOf(a[0]) - STAT_IDS.indexOf(b[0])); const i: Item = { id: 0, base, rare: o.rare, lvl: L, q: Math.round(r() * 100), stats }; if (o.rare === 3) i.trait = pick(r, TRAIT_IDS.filter((t) => TRAITS[t].on === kind), () => 1); if (power) i.power = power; return i;
}
/** what everybody starts with: their own set, plain */
export function starter(cls: Cls): Worn { let id = 0; const plain = (base: string): Item => ({ id: ++id, base, rare: 0, lvl: 1, q: 50, stats: [] }); return { weapon: plain(FIRST[cls]), helm: plain(`${cls}.helm`), chest: plain(`${cls}.chest`), hands: plain(`${cls}.hands`), legs: plain(`${cls}.legs`), boots: plain(`${cls}.boots`) }; }

/** what you can go without. Nobody fights in their shirt: everything else is only swapped for something better */
export const BARE = new Set<Slot>(['helm', 'charm1', 'charm2']);
export type Order = 'new' | 'rare' | 'kind' | 'gain';
/** what all of you share: one bag, one purse */
export class Shared {
  bag: Item[] = []; coins = 0; /** what is left of things Harm took apart */ scrap = 0; /** ore, wood, herbs, fish and stones */ pouch: Pouch = {}; luck: Luck = { dry: 0, gold: 0 }; next = 100; /** what every trader has today */ stalls: Partial<Record<TraderId, Stall>> = {}; /** the one you are at */ at: TraderId = 'hob'; /** the first time you beat Wat is always worth it */ firsts: string[] = []; /** what you sold on this visit to the cart, newest first. Hob gives it back for the same money */ sold: [Item, number][] = [];
  /** who things are made for: you twice, everybody who comes along once, and the weapon types all of you can use */ party: Cls[] = []; hands: Hands | undefined = undefined; /** Harm has iron to work with: from here on pieces can be tempered all the way */ iron = false;
}
/** what one person wears, and the bag it comes out of. Yours and those of your companions share the same one */
export class Gear {
  worn: Worn; /** level and panes, kept in growth.ts */ grew: Grew = NONE;
  /** arms = the weapon types a companion uses. Without it: those of the class */
  constructor(public cls: Cls, from?: Partial<Owned>, readonly all = new Shared(), readonly arms?: readonly ArmId[]) { this.worn = from?.worn ?? starter(cls); const a = this.all; if (!arms && !a.party.length) a.party = [cls]; if (from && !arms) { a.bag = from.bag ?? []; a.coins = from.coins ?? 0; a.luck = from.luck ?? a.luck; a.next = from.next ?? 100; a.scrap = from.scrap ?? 0; a.stalls = from.stalls ?? {}; a.firsts = from.firsts ?? []; a.pouch = from.pouch ?? {}; } }
  get bag() { return this.all.bag; } set bag(v) { this.all.bag = v; }
  get coins() { return this.all.coins; } set coins(v) { this.all.coins = v; }
  get scrap() { return this.all.scrap; } set scrap(v) { this.all.scrap = v; }
  get pouch() { return this.all.pouch; }
  count(m: MatId) { return this.all.pouch[m] ?? 0; }
  get luck() { return this.all.luck; } set luck(v) { this.all.luck = v; }
  get next() { return this.all.next; } set next(v) { this.all.next = v; }
  get stalls() { return this.all.stalls; }
  get at() { return this.all.at; } set at(v) { this.all.at = v; }
  get firsts() { return this.all.firsts; }
  get sold() { return this.all.sold; } set sold(v) { this.all.sold = v; }
  /** may this person use it? */
  can(i: Item) { return this.arms ? !(i.base in WEAPONS) || this.arms.includes(WEAPONS[i.base]!.arm) : fits(i, this.cls); }
  private get want() { return { party: this.all.party, hands: this.all.hands }; }
  get stall(): Stall | null { return this.stalls[this.at] ?? null; }
  might(worn = this.worn) { return might(this.cls, worn, this.grew, !!this.arms); }
  gain(i: Item) { return gain(this.cls, this.worn, i, this.grew, this.can(i), !!this.arms); }
  /** everything there is to write down */
  get owned(): Owned { return { worn: this.worn, bag: this.bag, coins: this.coins, luck: this.luck, next: this.next, scrap: this.scrap, stalls: this.stalls, firsts: this.firsts, pouch: this.pouch }; }
  /** the mule carries some of it */ more = 0;
  get room() { return BAG + this.more; }
  get full() { return this.bag.length >= this.room; }
  get powers() { return new Set([...this.bag, ...Object.values(this.worn)].flatMap((i) => (i?.power ? [i.power] : []))); }
  /** counts towards luck. Call once for everything that drops */
  found(i: Item) { this.luck.dry = i.rare >= 3 ? 0 : this.luck.dry + 1; this.luck.gold = i.rare === 4 ? 0 : this.luck.gold + 1; }
  add(i: Item): boolean { if (this.full) return false; this.bag.push({ ...i, id: this.next++, fresh: true }); return true; }
  get(id: number) { return this.bag.find((i) => i.id === id) ?? null; }
  /** put something on. What was there goes into the same place in the bag */
  wear(id: number, slot?: Slot): boolean { const n = this.bag.findIndex((i) => i.id === id), i = this.bag[n]; if (!i || !this.can(i)) return false; const s = slot && kindOf(slot) === itemKind(i.base) ? slot : slotFor(this.cls, this.worn, i, this.grew), old = this.worn[s]; delete i.fresh; delete i.junk; this.worn[s] = i; if (old) this.bag[n] = old; else this.bag.splice(n, 1); return true; }
  off(slot: Slot): boolean { const i = this.worn[slot]; if (!i || this.full || !BARE.has(slot)) return false; delete this.worn[slot]; this.bag.unshift(i); return true; }
  lock(id: number) { const i = this.get(id); if (!i) return; if (i.lock) delete i.lock; else { i.lock = true; delete i.junk; } }
  junk(id: number) { const i = this.get(id); if (!i || i.lock) return; if (i.junk) delete i.junk; else i.junk = true; }
  /** pence for one thing, 0 if it is locked or not there */
  sell(id: number): number { const n = this.bag.findIndex((i) => i.id === id), i = this.bag[n]; if (!i || i.lock) return 0; const p = priceOf(i); this.bag.splice(n, 1); this.coins += p; this.sold.unshift([i, p]); return p; }
  /** changed your mind */
  back(n: number): Item | null { const s = this.sold[n]; if (!s || this.full || this.coins < s[1]) return null; this.sold.splice(n, 1); this.coins -= s[1]; const i = { ...s[0] }; delete i.junk; this.add(i); return this.bag[this.bag.length - 1]!; }
  sellJunk(): [number, number] { let n = 0, p = 0; for (const i of this.bag.filter((q) => q.junk)) { p += this.sell(i.id); n++; } return [n, p]; }
  /** every trader has something else each day */
  open(day: number, seed: number, lvl = 1, who: TraderId = 'hob') { this.at = who; const was = this.stalls[who]; if (was?.day === day) return was; const r = rng((seed + (who === 'hob' ? 0 : 5077)) * 7919 + day * 104729 + 13), kinds = KINDS.slice().sort(() => r() - 0.5); return (this.stalls[who] = { day, sacks: 0, goods: Array.from({ length: TRADERS[who].goods }, (_, n) => ({ ...make(r, { lvl, rare: n === 0 ? (r() < 0.3 ? 3 : 2) : r() < 0.4 ? 2 : 1, ...this.want, kind: kinds[n]! }), id: -1 - n })) }); }
  cost(i: Item) { return priceOf(i) * STALL.price; }
  sackCost(round: number) { return Math.round(STALL.sack * (1 + STALL.sackGrow * round)); }
  buy(n: number): Item | null { const i = this.stall?.goods[n]; if (!i || this.full || this.coins < this.cost(i)) return null; this.coins -= this.cost(i); this.stall!.goods[n] = null; this.add(i); return this.bag[this.bag.length - 1]!; }
  /** a sealed sack: one thing, picked by luck */
  sack(day: number, seed: number, round = 0, lvl = round * 2 + 1): Item | null { const p = this.sackCost(round); if (this.full || this.coins < p || !this.stall) return null; this.coins -= p; const r = rng(seed * 31 + day * 977 + ++this.stall.sacks * 65537), i = make(r, { lvl, rare: rarity(r, STALL.boost, 0, this.luck), ...this.want, own: this.powers }); this.found(i); this.add(i); return this.bag[this.bag.length - 1]!; }
  // ---------- Harm's forge. A thing can be in the bag or on you
  any(id: number) { return this.get(id) ?? Object.values(this.worn).find((i) => i?.id === id) ?? null; }
  /** what one more step costs. early = before Harm has iron of his own: scrap does it, but only for the first five */
  betterCost(i: Item): { scrap: number; coins: number; mats: [MatId, number][] } { const n = i.up ?? 0, t = Math.min(3, Math.floor(n / 5)), s = n % 5, w = itemKind(i.base) === 'weapon', open = this.all.iron; return { scrap: Math.round(TEMPER.scrap[s]! * (1 + 0.5 * t) * (open ? 1 : 2)), coins: Math.max(2, Math.round(priceOf(i) * TEMPER.coins * (1 + TEMPER.grow * n))), mats: open ? [[ORES[t]!, (w ? TEMPER.ore : TEMPER.armour)[s]!], ...(w ? [[WOODS[t]!, TEMPER.wood[s]!] as [MatId, number]] : [])] : [] }; }
  /** as far as it goes for now */
  get most() { return this.all.iron ? TEMPER.most : TEMPER.early; }
  private pays(c: { scrap?: number; coins: number; mats: [MatId, number][] }) { const p = this.pouch; if (this.scrap < (c.scrap ?? 0) || this.coins < c.coins || c.mats.some(([m, n]) => (p[m] ?? 0) < n)) return false; this.scrap -= c.scrap ?? 0; this.coins -= c.coins; for (const [m, n] of c.mats) if (!(p[m]! -= n)) delete p[m]; return true; }
  /** one pass: the whole piece gets a little better */
  better(id: number): boolean { const i = this.any(id); if (!i || (i.up ?? 0) >= this.most || !this.pays(this.betterCost(i))) return false; i.up = (i.up ?? 0) + 1; return true; }
  /** other pieces of the same kind that have been worked over more often */
  donors(i: Item): Item[] { const k = itemKind(i.base); return [...Object.values(this.worn), ...this.bag].filter((o): o is Item => !!o && o.id !== i.id && !o.lock && itemKind(o.base) === k && (o.up ?? 0) > (i.up ?? 0)); }
  carryCost(to: Item, from: Item) { return Math.max(3, Math.round(priceOf(to) * TEMPER.carry * (from.up ?? 0))); }
  /** everything that was done to one piece goes over to another */
  carry(id: number, from: number): boolean { const i = this.any(id), o = i && this.donors(i).find((q) => q.id === from); if (!i || !o || !this.pays({ coins: this.carryCost(i, o), mats: [] })) return false; i.up = o.up!; delete o.up; return true; }
  // ---------- hides sewn in at Nell's
  /** what one lining costs */
  linedCost(i: Item, k: Against): { coins: number; mats: [MatId, number][] } { return { coins: Math.max(6, Math.round(priceOf(i) * LINING.coins)), mats: [[LINING.of[k], LINING.need]] }; }
  /** a hide goes in. Whatever was there before comes out and is no good any more */
  line(id: number, k: Against): boolean { const i = this.any(id); if (!i || !setOf(i.base) || i.lined === k || !this.pays(this.linedCost(i, k))) return false; i.lined = k; return true; }
  // ---------- stones set into it: one rarity higher
  raiseCost(i: Item): { coins: number; mats: [MatId, number][] } { const r = Math.min(3, i.rare); return { coins: Math.round(priceOf({ ...i, rare: (r + 1) as Rarity }) * RAISE.coins[r]!), mats: [[GEMS[r]!, RAISE.gems[r]!]] }; }
  /** what it can become: a trait for an epic piece, a power for a legendary one, and the player chooses. Empty = nothing to choose */
  futures(i: Item): (TraitId | PowerId)[] { const k = itemKind(i.base); return i.rare === 2 ? TRAIT_IDS.filter((t) => TRAITS[t].on === k) : i.rare === 3 ? POWER_IDS.filter((p) => sits(p, i.base) && (!POWERS[p].cls || POWERS[p].cls === this.cls || (k === 'weapon' && !fits(i, this.cls)))) : []; }
  raise(id: number, r: Rng, pick?: TraitId | PowerId): boolean {
    const i = this.any(id); if (!i || i.rare > 3) return false; const F = this.futures(i); if (i.rare >= 2 && (!pick || !F.includes(pick))) return false; if (!this.pays(this.raiseCost(i))) return false;
    const was = RARE[i.rare], next = (i.rare + 1) as Rarity, now = RARE[next], kind = itemKind(i.base), mine = MAIN[this.cls], has = new Set(i.stats.map((q) => q[0])); i.stats = i.stats.map(([s, v]) => [s, Math.max(v, Math.round((v * now.roll) / was.roll))]);
    const pool = STAT_IDS.filter((q) => STATS[q].on.includes(kind) && !has.has(q) && (!['def', 'int', 'str'].includes(q) || q === mine)); while (i.stats.length < now.stats[1] && pool.length) { const q = this.pickStat(r, pool, mine); pool.splice(pool.indexOf(q), 1); i.stats.push([q, amount(r, q, i.lvl, next, kind)]); }
    const T = i.turn ? i.stats[i.turn.n] : null; if (i.turn) delete i.turn.offer; i.stats.sort((a, b) => STAT_IDS.indexOf(a[0]) - STAT_IDS.indexOf(b[0])); if (i.turn && T) i.turn.n = i.stats.indexOf(T); i.rare = next; if (next === 3) i.trait = pick as TraitId; if (next === 4) { i.power = pick as PowerId; delete i.trait; } return true;
  }
  private pickStat(r: Rng, pool: StatId[], mine: StatId) { return pick(r, pool, (x) => (x === 'vit' || x === mine ? 1.6 : 1)); }
  turnCost(i: Item): [number, number] { const k = 1 + FORGE.turnGrow * (i.turn?.times ?? 0); return [Math.round(FORGE.turnScrap * k), Math.max(3, Math.round(priceOf(i) * FORGE.turnCoins * k))]; }
  /** two other stats for the n-th one. They stay on offer until you have chosen, so leaving doesn't get you new ones */
  turn(id: number, n: number, r: Rng): boolean {
    const i = this.any(id); if (!i || !i.stats[n] || i.turn?.offer || (i.turn && i.turn.n !== n)) return false; const [s, c] = this.turnCost(i); if (this.scrap < s || this.coins < c) return false; this.scrap -= s; this.coins -= c;
    const kind = itemKind(i.base), mine = MAIN[this.cls], has = new Set(i.stats.filter((_, k) => k !== n).map((q) => q[0])), pool = STAT_IDS.filter((q) => STATS[q].on.includes(kind) && !has.has(q) && (!['def', 'int', 'str'].includes(q) || q === mine)), offer: [StatId, number][] = [];
    while (offer.length < FORGE.turns && pool.length) { const q = this.pickStat(r, pool, mine); pool.splice(pool.indexOf(q), 1); offer.push([q, amount(r, q, i.lvl, i.rare, kind)]); } i.turn = { n, times: (i.turn?.times ?? 0) + 1, offer }; return true;
  }
  /** k = which offer, -1 keeps the old one */
  choose(id: number, k: number): boolean { const i = this.any(id), t = i?.turn; if (!i || !t?.offer) return false; const o = t.offer[k]; if (o) i.stats[t.n] = o; else if (k !== -1) return false; delete t.offer; return true; }
  /** what a thing leaves behind, a part of what went into it included */
  scrapOf(i: Item) { let n = FORGE.scrap[i.rare]!; for (let k = 0; k < (i.up ?? 0); k++) n += TEMPER.scrap[k % 5]! / 2; return Math.floor(n); }
  /** and half of the ore and wood in it */
  yieldOf(i: Item): [MatId, number][] { const w = itemKind(i.base) === 'weapon', o = new Map<MatId, number>(), add = (m: MatId, n: number) => o.set(m, (o.get(m) ?? 0) + n / 2); if (this.all.iron) for (let k = 0; k < (i.up ?? 0); k++) { const t = Math.floor(k / 5); add(ORES[t]!, (w ? TEMPER.ore : TEMPER.armour)[k % 5]!); if (w) add(WOODS[t]!, TEMPER.wood[k % 5]!); } if (i.lined) add(LINING.of[i.lined], LINING.need); return [...o].map(([m, n]) => [m, Math.floor(n)] as [MatId, number]).filter(([, n]) => n > 0); }
  apart(id: number): number { const n = this.bag.findIndex((i) => i.id === id), i = this.bag[n]; if (!i || i.lock) return 0; const s = this.scrapOf(i); for (const [m, k] of this.yieldOf(i)) this.pouch[m] = (this.pouch[m] ?? 0) + k; this.bag.splice(n, 1); this.scrap += s; return s; }
  apartJunk(): [number, number] { let n = 0, s = 0; for (const i of this.bag.filter((q) => q.junk)) { s += this.apart(i.id); n++; } return [n, s]; }
  sort(by: Order) { const k = (i: Item) => KINDS.indexOf(itemKind(i.base)), G = by === 'gain' ? new Map(this.bag.map((i) => [i, this.gain(i)])) : null; this.bag.sort((a, b) => (a.junk ? 1 : 0) - (b.junk ? 1 : 0) || (by === 'new' ? b.id - a.id : by === 'kind' ? k(a) - k(b) || b.rare - a.rare || b.id - a.id : by === 'gain' ? G!.get(b)! - G!.get(a)! : b.rare - a.rare || k(a) - k(b) || b.id - a.id)); }
}
export const show = (s: StatId, v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}${PERCENT.has(s) ? '%' : ''}`;
export { clamp };

// ------------------------------------------------------------------ keeping it
export type Stall = { day: number; goods: (Item | null)[]; sacks: number };
export type Owned = { worn: Worn; bag: Item[]; coins: number; scrap: number; luck: Luck; next: number; stalls: Partial<Record<TraderId, Stall>>; firsts: string[]; /** ore, wood, herbs, fish and stones. They take no room in the bag */ pouch: Pouch };
const whole = (x: unknown, a: number, b: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? clamp(Math.round(x), a, b) : d);
/** makes sense of one item from a file, or refuses it */
export function checkItem(x: any): Item | null {
  if (!x || !known(x.base)) return null; const kind = itemKind(x.base), stats: [StatId, number][] = []; for (const s of Array.isArray(x.stats) ? x.stats.slice(0, 5) : []) if (Array.isArray(s) && s[0] in STATS && Number.isFinite(s[1])) stats.push([s[0], whole(s[1], 0, 9999, 0)]);
  const i: Item = { id: whole(x.id, -9, 1e9, 0), base: x.base, rare: whole(x.rare, 0, 4, 0) as Rarity, lvl: whole(x.lvl, 1, 60, 1), q: whole(x.q, 0, 100, 50), stats }; if (x.trait in TRAITS && TRAITS[x.trait as TraitId].on === kind) i.trait = x.trait; if (x.power in POWERS && sits(x.power, i.base)) i.power = x.power; if (i.rare === 4 && !i.power) i.rare = 3;
  if (x.up > 0) i.up = whole(x.up, 1, TEMPER.most, 1); if (setOf(i.base) && AGAINST.includes(x.lined)) i.lined = x.lined; const t = x.turn; if (t && stats[t.n]) { i.turn = { n: t.n, times: whole(t.times, 0, 99, 0) }; const o = (Array.isArray(t.offer) ? t.offer : []).filter((q: any) => Array.isArray(q) && q[0] in STATS && Number.isFinite(q[1])).slice(0, FORGE.turns).map((q: any) => [q[0], whole(q[1], 1, 9999, 1)]); if (o.length) i.turn.offer = o; }
  if (x.lock === true) i.lock = true; else if (x.junk === true) i.junk = true; if (x.fresh === true) i.fresh = true; return i;
}
/** whatever is missing or wrong is replaced by what everybody starts with */
export function checkOwned(cls: Cls, x: any): Owned {
  const worn = starter(cls); for (const s of SLOTS) { const had = x?.worn && typeof x.worn === 'object', i = had ? checkItem(x.worn[s]) : null; if (i && itemKind(i.base) === kindOf(s) && fits(i, cls)) worn[s] = i; else if (had && BARE.has(s)) delete worn[s]; }
  const bag = (Array.isArray(x?.bag) ? x.bag : []).map(checkItem).filter((i: Item | null): i is Item => !!i).slice(0, BAG + MULE); let next = whole(x?.next, 100, 1e9, 100); const ids = new Set<number>(Object.values(worn).map((i) => i!.id)); for (const i of bag) { if (ids.has(i.id) || i.id <= 0) i.id = next++; ids.add(i.id); next = Math.max(next, i.id + 1); }
  const stalls: Owned['stalls'] = {}; for (const w of Object.keys(TRADERS) as TraderId[]) { const t = x?.stalls?.[w]; if (Array.isArray(t?.goods)) stalls[w] = { day: whole(t.day, 0, 1e6, 0), goods: t.goods.slice(0, TRADERS[w].goods).map(checkItem), sacks: whole(t.sacks, 0, 999, 0) }; }
  return { worn, bag, coins: whole(x?.coins, 0, 1e9, 0), luck: { dry: whole(x?.luck?.dry, 0, 999, 0), gold: whole(x?.luck?.gold, 0, 999, 0) }, next, scrap: whole(x?.scrap, 0, 1e6, 0), stalls, firsts: (Array.isArray(x?.firsts) ? x.firsts : []).filter((f: unknown) => typeof f === 'string').slice(0, 40), pouch: checkPouch(x?.pouch) };
}
