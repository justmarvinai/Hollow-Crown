/** The right half of the page at Harm's forge, and of the one at Nell's where hides are sewn into armour: temper a piece, set stones in it, change one stat, take it apart, or swap materials. sim/gear.ts has the rules. */
import { CHARMS, TONE, type PowerId, type Rarity, type StatId, type TraitId } from '../content/items';
import { AGAINST, LINING, ROWS, SWAP, TEMPER, type Against, type MatId } from '../content/trades';
import { BAG_TEXT as B } from '../content/text/bag';
import { ITEMS } from '../content/text/items';
import { kindOfText, nameOf } from '../content/text/names';
import { TOWN_TEXT } from '../content/text/town';
import { FORGE_TEXT as F, MAT_TEXT, TRADES_TEXT } from '../content/text/trades';
import { Craft } from '../sim/craft';
import { armourOf, edgeOf, itemKind, setOf, show, statsOf, type Gear, type Item } from '../sim/gear';
import type { Rng } from '../sim/math';
import { cell, good, icon, matCell } from './icons';
import { button, h, heading, rule, swap, tabs, type Kid } from './kit';
import { glyph, type Sign } from './signs';
import { larder } from './town';

const T = TOWN_TEXT.smith; type Way = 'better' | 'raise' | 'turn' | 'apart' | 'swap' | 'hide'; const WAYS: { id: Way; sign: Sign; t: string; line: string }[] = [{ id: 'better', sign: 'hammer', t: F.temper.name, line: F.temper.line }, { id: 'raise', sign: 'crown', t: F.raise.name, line: F.raise.line }, { id: 'turn', sign: 'dice', t: T.ways.turn, line: T.turn.line }, { id: 'apart', sign: 'crack', t: T.ways.apart, line: T.apart.line }, { id: 'swap', sign: 'scales', t: TRADES_TEXT.swapTitle, line: TRADES_TEXT.swapLine }];
type Bill = { coins: number; scrap?: number; mats: [MatId, number][] };
export type ForgeOn = { gear: () => Gear; rng: () => Rng; sound: (n: string, v?: number, r?: number) => void; /** something changed. worn = on the hero as well */ changed: (worn: boolean) => void; /** the grid has to be drawn again */ again: () => void; /** money at the top of the page */ sign: (s: StatId) => Sign; /** has somebody shown you how stones are set? */ stones: () => boolean; /** four of one for one of the next */ swap: (m: MatId) => boolean };
export class ForgePage {
  private way: Way = 'better'; private box!: HTMLElement; private line = -1; /** what an epic or legendary piece shall be able to do */ private gift: TraitId | PowerId | null = null; id = 0; private lit = false;
  /** sews = this is Nell's table and not Harm's anvil */
  constructor(private on: ForgeOn, private sews = false) { if (sews) this.way = 'hide'; } private against: Against = 'fire';
  private get g() { return this.on.gear(); }
  private get item(): Item | null { return this.g.any(this.id); }
  private get worn() { return Object.values(this.g.worn).some((i) => i?.id === this.id); }
  open(): HTMLElement { this.box = h('div', 'panel forge tiltr'); this.fill(false); return this.box; }
  pick(id: number) { this.id = id; this.line = -1; this.gift = null; this.lit = false; if (this.way === 'swap') this.way = 'better'; this.fill(true); }
  private toWay(w: Way) { this.way = w; this.line = -1; this.gift = null; this.lit = false; this.fill(true); }
  private fill(fresh: boolean) {
    if (this.sews) { const i = this.item, X = F.line, kids: Kid[] = [h('h1', '', X.title), h('p', 'mid lead', X.line), rule('vee'), ...(!i ? [h('p', 'mid soft pickone', X.pick), h('div', 'grow')] : [...this.about(i), ...this.hide(i)])]; if (fresh) swap(this.box, ...kids); else this.box.replaceChildren(...(kids.filter(Boolean) as Node[])); return; }
    const g = this.g, i = this.item, W = WAYS.find((w) => w.id === this.way)!, kids: Kid[] = [h('div', 'heap', larder('scrap'), h('b', '', String(g.scrap)), h('span', '', T.scrap)), tabs(WAYS, this.way, (w) => this.toWay(w), { cls: 'icons', step: false }), h('p', 'mid lead', W.line), rule('vee')];
    if (this.way === 'swap') kids.push(...this.swap()); else if (i) kids.push(...this.about(i), ...this[this.way as Exclude<Way, 'hide' | 'swap'>](i)); else kids.push(h('p', 'mid soft pickone', T.pick), h('div', 'grow')); if (this.way === 'apart') { const L = g.bag.filter((q) => q.junk), n = L.reduce((s, q) => s + g.scrapOf(q), 0); kids.push(button(T.apart.junk(L.length, n), () => this.junk(), { off: !L.length, quiet: true, sign: 'bin' })); } if (fresh) swap(this.box, ...kids); else this.box.replaceChildren(...(kids.filter(Boolean) as Node[]));
  }
  private about(i: Item): Kid[] { const k = cell(i, 'div'), n = h('h2', nameOf(i).length > 20 ? 'long' : '', nameOf(i)); k.classList.add('huge'); if (this.lit) k.classList.add('lit'); const kind = h('p', 'kind', `${ITEMS.rarity[i.rare]}. ${kindOfText(i)}`); kind.style.color = TONE[i.rare]; return [h('div', 'top2', k, h('div', '', n, kind, h('p', 'soft', B.level(i.lvl))))]; }
  /** what it takes, like a list of ingredients: what you have, what it needs */
  private costs(b: Bill) { const g = this.g, row = (pic: HTMLElement, name: string, have: number, need: number) => h('div', have < need ? 'need short' : 'need', pic, h('span', '', name), h('b', '', `${have} / ${need}`)), L = [...b.mats.map(([m, n]) => row(good(m), MAT_TEXT[m][0], g.count(m), n)), ...(b.scrap ? [row(larder('scrap'), T.scrap, g.scrap, b.scrap)] : []), row(icon('coins'), T.money, g.coins, b.coins)]; return h('div', `needs${L.length > 2 ? ' two' : ''}`, ...L); }
  private poor(b: Bill) { return this.g.scrap < (b.scrap ?? 0) || this.g.coins < b.coins || b.mats.some(([m, n]) => this.g.count(m) < n); }
  private lines(i: Item): [StatId, number][] { return i.base in CHARMS ? [CHARMS[i.base]!, ...statsOf(i)] : statsOf(i); }

  private better(i: Item): Kid[] {
    const g = this.g, n = i.up ?? 0, most = TEMPER.most, steps = h('div', 'steps', ...Array.from({ length: most / 5 }, (_, q) => h('div', '', ...Array.from({ length: 5 }, (_, k) => { const at = q * 5 + k; return h('i', `${at < n ? 'on' : at === n ? 'next' : ''}${k === 4 ? ' fifth' : ''}`); })))), head = h('div', 'temper', h('b', '', `+${n}`), steps);
    if (n >= most) return [head, ...this.compare(i, i), h('div', 'grow'), h('p', 'done', glyph('star'), F.temper.most)]; const give = this.hand(i); if (n >= g.most) return [head, ...this.compare(i, i), h('div', 'grow'), give, h('p', 'done', F.temper.early)];
    const c = g.betterCost(i), poor = this.poor(c); return [head, ...this.compare(i, { ...i, up: n + 1 }), h('div', 'grow'), give, this.costs(c), button(poor ? T.poor : F.temper.act(n + 1), () => this.act(), { cls: poor ? '' : 'on', off: poor, key: 'F', quiet: true })];
  }
  /** another piece of the same kind that is further along can hand it all over */
  private hand(i: Item): Kid { const o = this.g.donors(i).sort((a, b) => (b.up ?? 0) - (a.up ?? 0))[0]; if (!o) return null; const c = this.g.carryCost(i, o), off = this.g.coins < c; return h('div', 'hand', cell(o, 'div'), h('p', '', F.temper.carryLine(o.up!, nameOf(o))), button(`${F.temper.carryAct}, ${B.pence(c)}`, () => { if (!this.g.carry(i.id, o.id)) { this.on.sound('denied', 0.4); return; } this.on.sound('forge', 0.7, 1.1); this.done(true); }, { cls: 'small', off, quiet: true })); }
  /** stones lift it to the next rarity */
  private raise(i: Item): Kid[] {
    const R = F.raise; if (!this.on.stones()) return [h('div', 'grow'), h('p', 'done', R.locked), h('div', 'grow')]; if (i.rare > 3) return [h('div', 'grow'), h('p', 'done', glyph('star'), R.most), h('div', 'grow')]; const g = this.g, to = (i.rare + 1) as Rarity, c = g.raiseCost(i), poor = this.poor(c), L = g.futures(i); if (this.gift && !L.includes(this.gift)) this.gift = null;
    const row = (x: TraitId | PowerId) => { const p = x in ITEMS.power ? ITEMS.power[x as PowerId] : null, b = h('button', `offer tall${x === this.gift ? ' on' : ''}`, h('span', '', p ? h('strong', '', p.name) : null, p ? ` ${p.does}` : ITEMS.trait[x as TraitId])) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { this.gift = x; this.on.sound('tick', 0.3); const at = this.box.querySelector('.scroll')?.scrollTop ?? 0; this.fill(false); const s = this.box.querySelector('.scroll'); if (s) s.scrollTop = at; }; return b; };
    const step = h('div', 'lift1', ...[i.rare, to].flatMap((r, k) => { const e = h('b', '', ITEMS.rarity[r]!); e.style.color = TONE[r]; return k ? [glyph('up', 'to'), e] : [e]; })), wait = L.length > 0 && !this.gift, off = poor || wait;
    return [step, L.length ? heading(i.rare === 2 ? R.trait : R.power) : h('p', 'mid', R.gains), L.length > 0 && h('div', 'scroll offers', ...L.map(row)), h('div', 'grow'), this.costs(c), button(poor ? T.poor : wait ? R.pick : R.act(ITEMS.rarity[to]!.toLowerCase()), () => this.act(), { cls: off ? '' : 'on', off, key: 'F', quiet: true })];
  }
  /** four of one kind for one of the next */
  private swap(): Kid[] {
    const g = this.g, X = TRADES_TEXT; return [h('div', 'swaps scroll', ...ROWS.flatMap((R) => R.slice(0, -1).map((m) => { const to = Craft.above(m)!, n = g.count(m), b = h('button', `swap${n < SWAP ? ' short' : ''}`, matCell(m, n), h('span', '', X.swap(SWAP, MAT_TEXT[m][1], MAT_TEXT[to][0].toLowerCase())), glyph('up', 'to'), matCell(to, g.count(to))) as HTMLButtonElement; b.type = 'button'; b.disabled = n < SWAP; b.onclick = () => { if (!this.on.swap(m)) { this.on.sound('denied', 0.4); return; } this.on.sound('coin', 0.5); this.on.sound('set', 0.4); this.on.changed(false); const at = this.box.querySelector('.scroll')?.scrollTop ?? 0; this.fill(false); this.box.querySelector('.scroll')!.scrollTop = at; }; return b; })))];
  }
  /** one of two hides goes in under it */
  private hide(i: Item): Kid[] {
    const X = F.line; if (!setOf(i.base)) return [h('div', 'grow'), h('p', 'done', X.only), h('div', 'grow')]; if (i.lined === this.against) this.against = AGAINST.find((k) => k !== i.lined)!; const c = this.g.linedCost(i, this.against), poor = this.poor(c), row = (k: Against) => { const has = i.lined === k, b = h('button', `offer hide${k === this.against ? ' on' : ''}${has ? ' has' : ''}`, good(LINING.of[k]), h('span', '', h('strong', '', X.name[k]), X.does[k]), has && h('small', '', X.has)) as HTMLButtonElement; b.type = 'button'; b.disabled = has; b.onclick = () => { this.against = k; this.on.sound('tick', 0.3); this.fill(false); }; return b; };
    return [h('div', 'offers', ...AGAINST.map(row)), i.lined && h('p', 'soft mid', X.again), h('div', 'grow'), this.costs(c), button(poor ? T.poor : X.act, () => this.act(), { cls: poor ? '' : 'on', off: poor, key: 'F', quiet: true })];
  }
  private compare(a: Item, b: Item): Kid[] {
    const big = itemKind(a.base) === 'weapon' ? [B.damage, edgeOf(a), edgeOf(b), 'sword'] as const : setOf(a.base) ? [B.armour, armourOf(a), armourOf(b), 'shield'] as const : null, row = (sign: Sign, name: string, x: string, y: string) => h('div', x === y ? 'gain' : 'gain more', glyph(sign), h('span', '', name), h('b', '', x), x !== y && glyph('up', 'to'), x !== y && h('b', 'up', y)), L = this.lines(a), M = this.lines(b); return [h('div', 'gains', big && row(big[3], big[0], String(big[1]), String(big[2])), ...L.map(([s, v], k) => row(this.on.sign(s), ITEMS.stat[s], show(s, v), show(s, M[k]![1]))))];
  }
  private turn(i: Item): Kid[] {
    if (!i.stats.length) return [h('p', 'mid soft', T.turn.none), h('div', 'grow')]; const o = i.turn, [scrap, coins] = this.g.turnCost(i), bill: Bill = { scrap, coins, mats: [] }, poor = this.poor(bill), all = statsOf(i); if (this.line < 0) this.line = o?.n ?? 0;
    if (o?.offer) { const alt = (q: [StatId, number]) => statsOf({ ...i, stats: i.stats.map((x, k) => (k === o.n ? q : x)) })[o.n]!, one = ([st, v]: [StatId, number], k: number, old = false) => { const b = h('button', `offer${old ? ' old' : ''}`, h('b', 'cap', String(k + 1)), glyph(this.on.sign(st)), h('strong', '', show(st, v)), h('span', '', ITEMS.stat[st]), old && h('small', '', T.turn.keep)) as HTMLButtonElement; b.type = 'button'; b.onclick = () => this.choose(old ? -1 : k); return b; }; return [h('p', 'gilt mid', T.turn.choose), h('div', 'offers', ...o.offer.map((q, k) => one(alt(q), k)), one(all[o.n]!, o.offer.length, true)), h('div', 'grow')]; }
    const row = ([st, v]: [StatId, number], k: number) => { const shut = !!o && o.n !== k, b = h('button', `offer${k === this.line ? ' on' : ''}${shut ? ' shut' : ''}`, glyph(this.on.sign(st)), h('strong', '', show(st, v)), h('span', '', ITEMS.stat[st])) as HTMLButtonElement; b.type = 'button'; b.disabled = shut; b.onclick = () => { this.line = k; this.on.sound('tick', 0.3); this.fill(false); }; return b; };
    return [h('div', 'offers', ...all.map(row)), o && h('p', 'soft mid', T.turn.only), h('div', 'grow'), this.costs(bill), button(poor ? T.poor : T.turn.act, () => this.act(), { cls: poor ? '' : 'on', off: poor, key: 'F', quiet: true })];
  }
  private apart(i: Item): Kid[] { const n = this.g.scrapOf(i), no = this.worn ? T.apart.worn : i.lock ? T.apart.locked : ''; return [h('div', 'needs', h('div', 'need', larder('scrap'), h('span', '', T.apart.gives(n))), ...this.g.yieldOf(i).map(([m, k]) => h('div', 'need', good(m), h('span', '', `${k} ${MAT_TEXT[m][k > 1 ? 1 : 0].toLowerCase()}`)))), h('div', 'grow'), no ? h('p', 'warn mid', no) : button(T.apart.act, () => this.act(), { cls: 'x', key: 'F', quiet: true })]; }
  private choose(k: number) { const i = this.item; if (!i || !this.g.choose(i.id, k)) return; this.on.sound('press', 0.4); if (k >= 0) this.on.sound('forge', 0.6, 1.15); this.done(k >= 0); }
  private junk() { const [n] = this.g.apartJunk(); if (!n) return; this.on.sound('apart', 0.8); if (!this.item) this.id = 0; this.done(false); }
  private done(lit: boolean) { this.lit = lit; this.on.changed(this.worn); this.on.again(); }
  /** F, or the button */
  act() {
    const i = this.item, g = this.g, no = () => this.on.sound('denied', 0.4); if (!i) return; if (this.way === 'hide') { if (!g.line(i.id, this.against)) return no(); this.on.sound('wear', 0.8, 0.9); this.on.sound('set', 0.4, 0.8); this.done(true); } else if (this.way === 'better') { if (!g.better(i.id)) return no(); this.on.sound('forge', 0.8); this.done(true); } else if (this.way === 'raise') { if (!this.on.stones() || !g.raise(i.id, this.on.rng(), this.gift ?? undefined)) return no(); this.gift = null; this.on.sound('set', 0.9); this.on.sound(`drop${'abcde'[i.rare]}`, 0.6); this.done(true); } else if (this.way === 'swap') return; else if (this.way === 'turn') { if (!g.turn(i.id, Math.max(0, this.line), this.on.rng())) return no(); this.on.sound('forge', 0.6, 0.9); this.done(false); } else { if (this.worn || !g.apart(i.id)) return no(); this.on.sound('apart', 0.8); this.id = 0; this.done(false); }
  }
  key(c: string): boolean { if (c === 'KeyF') { this.act(); return true; } const n = /^(?:Digit|Numpad)([1-5])$/.exec(c), i = this.item, o = i?.turn?.offer; if (n && +n[1]! <= 3 && this.way === 'turn' && o) { const k = +n[1]! - 1; this.choose(k < o.length ? k : -1); return true; } if (n && this.sews) return false; if (n) { this.toWay(WAYS[+n[1]! - 1]!.id); return true; } return false; }
}
