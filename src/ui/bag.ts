/** What you own: the bag, the character page, the traders, the box in the inn. The forge, the journal and Nell's shop have files of their own and use the same frame. The hero in the middle is the real one, drawn by app/room.ts. */
import { POWER_DUEL, TRAIT_DUEL } from '../content/duel';
import { DUEL_TEXT, giftText } from '../content/text/duel';
import { BOX, CHARMS, KINDS, MAIN, SETS, SET_IDS, SLOTS, TONE, usersOf, WEAPONS, type Kind, type Slot, type StatId } from '../content/items';
import type { Look } from '../content/look';
import { TEXT } from '../content/text';
import { BAG_TEXT as T } from '../content/text/bag';
import { ITEMS } from '../content/text/items';
import { kindOfText, nameOf, plainName } from '../content/text/names';
import { ARM_TEXT } from '../content/text/skills';
import { armourOf, BARE, edgeOf, grit, harm, itemKind, priceOf, setOf, show, slotFor, statsOf, type Gear, type Item, type Might, type Order, type Worn } from '../sim/gear';
import { DYE, TRADERS, type TraderId } from '../content/town';
import { FOLK_TEXT, TOWN_TEXT } from '../content/text/town';
import { sky } from './art';
import { DyePage } from './dye';
import { ForgePage, type ForgeOn } from './forge';
import { cell, good, icon, mark } from './icons';
import { THEIRS, type MateId } from '../content/mates';
import { wits } from '../sim/mate';
import { COMPANY_TEXT as CO, MATE_NAME, ROLE_TEXT } from '../content/text/mates';
import type { Fellow } from '../sim/company';
import { KnackPage } from './knacks';
import { face } from './party';
import { JournalPage } from './journal';
import { beside, button, h, heading, rule, swap, tabs, toggle, type Kid, inDuel } from './kit';
import { glyph, type Sign } from './signs';
import { RackPage, type RackOn } from './rack';
import { SkillPage, type SkillsOn } from './skills';
import { TradesPage } from './trades';
import { FORGE_TEXT, TRADES_TEXT } from '../content/text/trades';
import { LINING } from '../content/trades';

export type OwnPage = 'bag' | 'char' | 'skills' | 'trades' | 'journal' | 'stall' | 'forge' | 'sew' | 'stash' | 'dye' | 'rack';
/** pages that belong to a place: a trader, the smith, the box, the tailor */
export type Place = 'stall' | 'forge' | 'sew' | 'stash' | 'dye';
export type Own = { fight: SkillsOn['fight']; borrow: RackOn['borrow']; /** yours. What companions wear is in fight().company */ gear: () => Gear; look: () => Look; /** somebody else stands in the middle now */ stand: () => void; day: () => number; seed: () => number; /** the page of the place you are at, next to your own */ place: () => Place | null; trader: () => TraderId; /** the glazier is standing by */ glazier: () => boolean; /** the box in the inn, the same for all characters */ box: () => Item[]; /** the hero with other hair or cloth, only to look at */ guise: (l: Look | null) => void; /** something about the hero changed for good */ changed: (what: 'weapon' | 'armour' | 'looks' | 'skills' | null) => void; /** show it on the hero without putting it on */ try: (w: Worn | null) => void; sound: (n: string, v?: number, r?: number) => void; close: () => void; to: (p: OwnPage) => void };
type Ref = { at: 'bag'; id: number } | { at: 'worn'; slot: Slot } | { at: 'goods'; n: number } | { at: 'sold'; n: number } | { at: 'sack' } | { at: 'box'; n: number };
const same = (a: Ref | null, b: Ref | null) => JSON.stringify(a) === JSON.stringify(b), LEFT: Slot[] = ['helm', 'chest', 'hands', 'weapon'], RIGHT: Slot[] = ['legs', 'boots', 'charm1', 'charm2'], ORDERS: Order[] = ['new', 'rare', 'kind', 'gain'], FILTERS = ['all', 'weapon', 'armour', 'charm'] as const;
const PIECES = KINDS.filter((k) => k !== 'weapon' && k !== 'charm'), sort = (k: Kind) => (k === 'weapon' || k === 'charm' ? k : 'armour');
/** the two numbers everything is compared by, in the size a player sees on enemies' heads */
export const power = (m: Might, as?: { dmg: number; soak: number }) => ({ harm: Math.round(harm(m) * 40 * (as?.dmg ?? 1)), grit: Math.round(grit(m) / (as?.soak ?? 1)) });
/** what changes between two sets of gear, one line each */
export function changes(a: Might, b: Might): [number, string][] {
  const d = (x: number, y: number, k = 1) => Math.round((y - x) * k), L: [number, string][] = [[d(a.health, b.health), T.hp], [d(a.armour, b.armour), ITEMS.stat.ward], [d(a.main, b.main), ''], [Math.round(((b.swing * (1 + b.rate)) / (a.swing * (1 + a.rate)) - 1) * 100), ITEMS.stat.rate]];
  for (const k of ['crit', 'critd', 'back', 'cool', 'move', 'flask', 'find'] as const) L.push([d(a[k], b[k], 100), ITEMS.stat[k]]); L.push([Math.round((a.refill / b.refill - 1) * 100), ITEMS.stat.dash], [d(a.kill, b.kill), ITEMS.stat.kill], [d(a.dash, b.dash, 100), T.cm]); return L.filter(([v]) => v);
}

const SIGN: Record<(typeof FILTERS)[number], Sign> = { all: 'all', weapon: 'sword', armour: 'mail', charm: 'charm' };
/** pages on which you can look at somebody else */
const SHARED: OwnPage[] = ['bag', 'char', 'skills', 'stall', 'forge', 'sew', 'stash'];
const EMPTY: Record<Slot, Sign> = { weapon: 'sword', helm: 'hood', chest: 'mail', hands: 'fist', legs: 'man', boots: 'boot', charm1: 'charm', charm2: 'charm' };
const STAT_SIGN: Record<StatId, Sign> = { def: 'shield', int: 'book', str: 'fist', vit: 'heart', ward: 'mail', crit: 'target', critd: 'star', back: 'back', cool: 'glass', move: 'far', rate: 'gauge', flask: 'drop', kill: 'skull', find: 'coin', dash: 'boot' };
export class Bag {
  page: OwnPage = 'bag'; /** where the hero stands on this page */ view: HTMLElement | null = null; private order: Order = 'new'; private filter: (typeof FILTERS)[number] = 'all'; private pin: Ref | null = null; /** what came out of a sack: its card gives way as soon as you point at anything else */ private soft = false; private hover: Ref | null = null; private hush: Ref | null = null; private cells: [Ref, HTMLElement][] = []; private sheet = h('div', 'panel sheet'); private sums = h('div', 'core'); private wait = 0; private root: HTMLElement | null = null; private shown = '';
  /** whose things these are. null = yours */ person: MateId | null = null; private knacks: KnackPage; private tree: SkillPage; private rack: RackPage; private forge: ForgePage; private sew: ForgePage; private journal: JournalPage; private trades: TradesPage; private dye: DyePage;
  constructor(private on: Own) { this.knacks = new KnackPage({ fight: on.fight, sound: on.sound, changed: () => on.changed('skills') }); const tools: ForgeOn = { gear: () => this.g, rng: () => () => on.fight().dice(), sound: on.sound, sign: (s) => STAT_SIGN[s], stones: () => on.fight().story.done.has('stone'), swap: (m) => !!on.fight().craft.swap(m), again: () => this.again(), changed: (worn) => on.changed(worn ? 'armour' : null) }; this.forge = new ForgePage(tools); this.sew = new ForgePage(tools, true); this.journal = new JournalPage({ fight: on.fight, sound: on.sound, changed: () => on.changed(null) }); this.trades = new TradesPage({ fight: on.fight, sound: on.sound, changed: () => on.changed(null) }); this.dye = new DyePage({ look: on.look, show: on.guise, sound: on.sound, coins: () => this.g.coins, pay: (l) => { this.g.coins -= DYE; Object.assign(on.look(), l); on.sound('coin', 0.6); on.sound('wear', 0.5); on.changed('looks'); this.again(); } });
    this.tree = new SkillPage({ fight: on.fight, glazier: on.glazier, sound: on.sound, pence: T.pence, changed: () => on.changed('skills') }); this.rack = new RackPage({ fight: on.fight, sound: on.sound, borrow: on.borrow, done: on.close }); }
  /** the companion these pages are about at the moment */
  get mate(): Fellow | null { return (this.person && SHARED.includes(this.page) && this.on.fight().company.all[this.person]) || null; }
  private get g() { return this.mate?.gear ?? this.on.gear(); }
  private get cls() { return this.mate?.def.cls ?? this.on.look().cls; }
  private get blocks() { return !!this.mate?.as.does.includes('crossed'); }
  /** does this do anything for whoever these pages are about? */
  private idle(i: Item) { return !!this.mate && (i.power ? !THEIRS.powers.includes(i.power) : !!i.trait && !THEIRS.traits.includes(i.trait)); }
  private power(m: Might) { return power(m, this.mate?.as); }
  /** you, and whoever has joined: a portrait each over the head of whoever stands there */
  private whos() {
    const f = this.on.fight(), L = f.company.met; if (!L.length || !SHARED.includes(this.page)) return null; const one = (w: MateId | null, pic: HTMLElement, news: boolean) => { const b = h('button', `who1${w === (this.mate?.who ?? null) ? ' on' : ''}${news ? ' news' : ''}${w && !f.company.is(w) ? ' away' : ''}`, h('span', 'pic1', pic), h('span', '', w ? MATE_NAME[w] : CO.you)) as HTMLButtonElement; b.type = 'button'; b.onclick = () => this.turnTo(w); return b; };
    const me = h('i', 'face1 me'); me.style.backgroundImage = sky(`crest_${this.on.look().cls}`); return h('div', 'whos', h('b', 'cap', 'Tab'), one(null, me, this.page === 'skills' && f.grow.points > 0), ...L.map((m) => one(m.who, face(m.who), m.points(f.grow.lvl) > 0)));
  }
  private turnTo(w: MateId | null) { if (w === (this.mate?.who ?? null)) return; this.tree.shut(); this.person = w; this.pin = this.hover = null; this.on.sound('press', 0.3); this.on.stand(); this.again(); }
  private get pages(): { id: OwnPage; t: string; key?: string; news?: boolean }[] { if (this.page === 'rack') return [{ id: 'rack', t: T.tabs.rack }]; const f = this.on.fight(), at = this.on.place(); return [{ id: 'bag', t: T.tabs.bag, key: 'B' }, { id: 'char', t: T.tabs.char, key: 'C' }, { id: 'skills', t: T.tabs.skills, key: 'K', news: (f.grow.points > 0 || f.company.with.some((m) => m.points(f.grow.lvl) > 0)) && this.page !== 'skills' }, { id: 'trades', t: TRADES_TEXT.tab, key: 'T' }, { id: 'journal', t: TOWN_TEXT.journal.tab, key: 'J' }, ...(at ? [{ id: at, t: { stall: this.on.trader() === 'hob' ? T.tabs.stall : TOWN_TEXT.trade.tab, forge: TOWN_TEXT.smith.tab, sew: FORGE_TEXT.line.tab, stash: TOWN_TEXT.stash.tab, dye: TOWN_TEXT.dye.tab }[at] }] : [])]; }
  /** builds the whole page. fresh = it was just opened */
  open(p: OwnPage, fresh = true): HTMLElement {
    if (fresh) { if (this.page !== p) this.pin = null; this.hover = this.hush = null; } this.page = p; this.cells = []; const g = this.g, m = this.mate; if (m) m.gear.grew = { lvl: this.on.fight().grow.lvl, panes: new Set() }; if (p === 'stall') g.open(this.on.day(), this.on.seed(), this.on.fight().round * 2 + 1, this.on.trader()); if (p !== 'skills') this.tree.shut(); if (this.dyed && p !== 'dye') { this.dyed = false; this.dye.shut(); } this.view = null; this.shown = '';
    const top = h('div', 'over', h('span', 'purse', icon('coins'), h('b', '', g.coins.toLocaleString('en-GB'))), tabs(this.pages, p, (k) => this.on.to(k), { step: p !== 'rack' }), button(T.close, () => this.on.close(), { key: 'Esc', cls: 'shut' })); this.sheet = h('div', 'panel sheet off');
    const cols = p === 'skills' && m ? (([a, b]) => [a, this.stand(), b])(this.knacks.open(m)) : p === 'skills' ? [...this.tree.open(), this.whos()] : p === 'rack' ? this.rack.open(this.stand()) : p === 'journal' ? this.journal.open() : p === 'trades' ? this.trades.open() : p === 'dye' ? this.dye.open(this.stand()) : this.bench ? [this.pack(), this.doll(), this.bench.open()] : p === 'stash' ? [this.pack(), this.doll(), this.chest()] : [p === 'char' ? this.facts() : this.pack(), this.doll(), p === 'stall' ? this.stall() : p === 'char' ? (m ? this.about1(m) : this.sets()) : this.stats()]; this.root = h('div', `own ${p}${m ? ' theirs' : ''}`, top, ...cols, this.carded && this.sheet); if (p === 'dye') this.dyed = true; if (this.carded) this.card(); this.root.addEventListener('pointerdown', (e) => { if (this.pin && !(e.target as HTMLElement).closest('.cell, .ware, .sheet')) { this.loose(); this.card(); } }); /* the page is built again under the mouse after every change. A quick hand is gone before the new frame has noticed it, and its card would stay over the box */ this.root.addEventListener('pointermove', (e) => { if (this.hover && !(e.target as HTMLElement).closest('.cell, .ware')) { this.hover = this.hush = null; this.card(); } }); return this.root;
  }
  private dyed = false;
  /** the table you stand at, if somebody works on your things here */
  private get bench(): ForgePage | null { return this.page === 'forge' ? this.forge : this.page === 'sew' ? this.sew : null; }
  /** pages where pointing at a thing shows its card */
  private get carded() { return this.page === 'bag' || this.page === 'char' || this.page === 'stall' || this.page === 'stash'; }
  /** lets go of the thing whose card stays open */
  private loose() { this.pin = null; this.soft = false; for (const [, d] of this.cells) d.classList.remove('pin'); }
  private again() { const old = this.root, at = old?.querySelector('.scroll')?.scrollTop ?? 0; if (!old) return; const n = this.open(this.page, false); n.style.zoom = old.style.zoom; n.classList.add('still'); old.replaceWith(n); const s = n.querySelector('.scroll'); if (s) s.scrollTop = at; }
  shut() { clearTimeout(this.wait); this.person = null; this.tree.shut(); if (this.dyed) { this.dyed = false; this.dye.shut(); } this.root = this.view = null; this.pin = this.hover = null; this.g.sold = []; }

  // ---------- things in their frames
  private find(r: Ref | null): Item | null { const g = this.g; return !r || r.at === 'sack' ? null : r.at === 'bag' ? g.get(r.id) : r.at === 'worn' ? g.worn[r.slot] ?? null : r.at === 'goods' ? g.stall?.goods[r.n] ?? null : r.at === 'box' ? this.on.box()[r.n] ?? null : g.sold[r.n]?.[0] ?? null; }
  /** a thing that can be pointed at. host = the whole line it sits in, if it has one */
  private put(r: Ref, i: Item | null, cls = '', line?: (c: HTMLElement) => HTMLElement) {
    const e = cell(i), g = this.g, c = line ? line(e) : e; if (cls) e.classList.add(...cls.split(' ')); if (i && r.at !== 'worn') { const up = g.can(i) && g.gain(i) > 0.01, s = !up && !this.mate ? this.on.fight().company.suits(i) : null; if (!g.can(i)) e.classList.add(s ? 'given' : 'alien'); if (up) e.append(mark('up')); else if (s) e.append(face(s.who, 'suits')); else if (i.fresh && g.can(i)) e.append(mark('new')); } if (same(r, this.pin) || (this.bench && i && i.id === this.bench.id)) c.classList.add('pin'); if (i) e.setAttribute('aria-label', nameOf(i)); if (!i && r.at !== 'worn' && r.at !== 'sack') { e.setAttribute('disabled', ''); return c; }
    c.onpointerenter = () => { if (this.soft) this.loose(); this.hover = r; if (i?.fresh && r.at === 'bag') { delete i.fresh; e.querySelector('.new')?.remove(); } if (i) this.on.sound('tick', 0.16, 1.2); this.card(); }; c.onpointerleave = () => { if (same(this.hover, r)) { this.hover = this.hush = null; this.card(); } }; c.onclick = () => { if (this.bench) { this.smith(r); return; } this.soft = false; this.pin = same(this.pin, r) ? null : r; for (const [q, d] of this.cells) d.classList.toggle('pin', same(q, this.pin)); this.card(); };
    c.ondblclick = () => { if (this.bench) return; this.pin = null; if (this.page === 'stash' && r.at === 'bag') this.store(r); else this.act(r); }; c.oncontextmenu = (v) => { v.preventDefault(); v.stopPropagation(); if (this.bench) this.smith(r); else if (this.page === 'stall' && r.at === 'bag') this.sell(r); else if (this.page === 'stash' && r.at === 'bag') this.store(r); else this.act(r); }; this.cells.push([r, c]); return c;
  }
  /** the hero alone, for the rack */
  private stand() { this.view = h('div', 'view'); return h('div', 'doll', h('div', 'side'), h('div', 'mid', this.view, this.whos(), h('span', 'tip', T.turn)), h('div', 'side')); }
  private doll() { const g = this.g, one = (s: Slot) => { const i = g.worn[s] ?? null, e = this.put({ at: 'worn', slot: s }, i, s === 'weapon' ? 'worn huge' : 'worn big'); if (!i) e.append(glyph(EMPTY[s], 'ghost')); e.title = T.slot[s]; return e; }; const d = this.stand(); d.children[0]!.append(...LEFT.map(one)); d.children[2]!.append(...RIGHT.map(one)); return d; }
  private pack() {
    const g = this.g, list = g.bag.filter((i) => this.filter === 'all' || sort(itemKind(i.base)) === this.filter), cats = tabs(FILTERS.map((k) => ({ id: k, t: T.filter[k], sign: SIGN[k] })), this.filter, (k) => { this.filter = k; this.again(); }, { cls: 'icons', step: false });
    const by = button(T.sort[this.order], () => { this.order = ORDERS[(ORDERS.indexOf(this.order) + 1) % ORDERS.length]!; g.sort(this.order); this.again(); }, { sign: 'up', cls: 'small' }), grid = h('div', 'grid', ...list.map((i) => this.put({ at: 'bag', id: i.id }, i)), ...Array.from({ length: Math.max(0, g.room - (this.filter === 'all' ? g.bag.length : list.length)) }, () => cell(null, 'div')));
    return h('div', 'panel pack tiltl', cats, grid, h('div', 'foot', h('span', g.full ? 'count full' : 'count', glyph('bag'), `${g.bag.length} / ${g.room}`), h('span', 'soft', this.page === 'stall' ? T.clickStall : this.page === 'stash' ? TOWN_TEXT.stash.click : this.bench ? (this.page === 'sew' ? FORGE_TEXT.line.pick : TOWN_TEXT.smith.pick) : T.click), by));
  }
  /** how much of each set you have: bright = on you, half lit = in the bag */
  private family() { const g = this.g; return SET_IDS.map((s) => { const on = (k: string) => Object.values(g.worn).some((i) => i?.base === `${s}.${k}`), has = (k: string) => g.bag.some((i) => i.base === `${s}.${k}`), n = PIECES.filter((k) => on(k) || has(k)).length, live = PIECES.filter(on).length > 1; return h('div', `kin${n ? '' : ' none'}${live ? ' live' : ''}`, icon(`${s}.chest`), h('div', '', h('strong', '', ITEMS.sets[s].name), h('small', '', this.two(s))), h('div', 'pips5', ...PIECES.map((k) => h('a', on(k) ? 'on' : has(k) ? 'has' : '')))); }); }
  /** the box in the inn */
  private chest() { const B = this.on.box(), X = TOWN_TEXT.stash; return h('div', 'panel pack chest tiltr', h('h1', '', X.title), h('p', 'mid soft', X.line), h('div', 'grid', ...B.map((i, n) => this.put({ at: 'box', n }, i)), ...Array.from({ length: Math.max(0, BOX - B.length) }, () => cell(null, 'div'))), h('div', 'foot', h('span', B.length >= BOX ? 'count full' : 'count', glyph('bag'), `${B.length} / ${BOX}`), h('span', 'soft', B.length >= BOX ? X.full : X.click))); }
  private store(r: Ref) { const g = this.g, B = this.on.box(), i = this.find(r); if (r.at !== 'bag' || !i || B.length >= BOX) { this.on.sound('denied', 0.4); return; } const { fresh: _, junk: __, ...keep } = i; g.bag.splice(g.bag.indexOf(i), 1); B.push(keep); this.on.sound('take', 0.5); this.moved(r); }
  /** something went from one side to the other: the one that takes its place is not pointed at yet */
  private moved(r: Ref) { const at = this.spot(r); this.pin = null; this.on.changed(null); this.again(); const [q] = this.cells[at] ?? []; this.hush = this.hover = q && this.hover ? q : null; this.card(); }
  private smith(r: Ref) { const i = this.find(r); if (!i) return; this.on.sound('press', 0.3); this.bench!.pick(i.id); for (const [q, d] of this.cells) d.classList.toggle('pin', this.find(q)?.id === i.id); }
  private stall() {
    const hob = this.on.trader() === 'hob', g = this.g, S = g.stall!, day = this.on.day(), junk = g.bag.filter((i) => i.junk), worth = junk.reduce((s, i) => s + priceOf(i), 0), tag = (p: number) => h('span', g.coins < p ? 'price poor' : 'price', String(p)), row = (name: string, kind: string, tone: string, price: HTMLElement) => (c: HTMLElement) => { const e = h('div', 'ware', c, h('div', '', h('strong', '', name), h('span', 'soft', kind)), price); (e.querySelector('strong') as HTMLElement).style.color = tone; return e; };
    const sack = TRADERS[this.on.trader()].sacks && this.put({ at: 'sack' }, null, '', row(T.sack, T.sackShort, '#ffffff', tag(g.sackCost(this.on.fight().round)))); if (sack) sack.querySelector('.cell')!.append(icon('sack')); const sell = button(T.junk(junk.length, worth), () => { const [n] = g.sellJunk(); if (n) { this.on.sound('coin', 0.6); this.on.changed(null); this.pin = null; this.again(); } }, { off: !junk.length, quiet: true, sign: 'bin' });
    return h('div', 'panel stall tiltr', h('h1', '', hob ? T.tabs.stall : TOWN_TEXT.trade.tab), hob ? h('div', 'note', h('small', '', T.theNote), ((L) => L[day % L.length]!)(this.on.fight().company.all.hob ? T.notesWith : T.notes)) : h('p', 'mid soft', TOWN_TEXT.trade.line), !hob && rule('vee'), h('div', 'goods', ...S.goods.map((i, n) => (i ? this.put({ at: 'goods', n }, i, '', row(nameOf(i), kindOfText(i), TONE[i.rare], tag(g.cost(i)))) : row(T.sold, T.tomorrow, 'inherit', h('span'))(cell(null, 'div')))), sack), rule('vee'), h('div', 'back', h('span', 'soft', g.sold.length ? T.boxNote : T.noneSold), h('div', '', ...g.sold.slice(0, 6).map(([i], n) => this.put({ at: 'sold', n }, i)))), h('div', 'grow'), sell);
  }
  private btn(t: string, f: () => void, off = false, key = '') { return button(t, f, { off, key, quiet: true }); }

  // ---------- the card of one thing. It lies over the other half of the page, so it never covers what you point at, nor the hero
  private card() {
    const g = this.g, r = this.hover ?? this.pin, i = this.find(r), now = g.might(), slot = i ? (r!.at === 'worn' ? r!.slot : slotFor(this.cls, g.worn, i)) : null, can = !!i && g.can(i), next = i && r!.at !== 'worn' && can ? g.might({ ...g.worn, [slot!]: i }) : null; if (!this.carded) return; if (this.page === 'bag') this.total(now, next); clearTimeout(this.wait);
    const w = next && !same(r, this.hush) ? { ...g.worn, [slot!]: i! } : null; this.wait = window.setTimeout(() => this.on.try(w), w ? 90 : 160); const s = this.sheet, left = !!r && ((this.soft && !this.hover) || r.at === 'goods' || r.at === 'sold' || r.at === 'sack' || r.at === 'box' || (r.at === 'worn' && RIGHT.includes(r.slot))), key = r && (i || r.at === 'sack') ? JSON.stringify([r, i?.id, i?.lock, i?.junk, i?.base]) : ''; if (key === this.shown) return; const was = this.shown; this.shown = key; s.classList.toggle('off', !key); if (!key) return; s.className = `panel sheet ${left ? 'l tiltl' : 'r tiltr'}`; if (i) s.dataset.r = String(i.rare); else delete s.dataset.r; const put = (...k: Kid[]) => (was ? swap(s, ...k) : s.replaceChildren(...(k.filter(Boolean) as Node[])));
    if (r!.at === 'sack') { const p = g.sackCost(this.on.fight().round); put(h('div', 'top2', h('div', 'cell huge', h('u'), icon('sack')), h('div', '', h('h2', '', T.sack), h('p', 'kind', T.tabs.stall))), rule('vee'), h('p', 'says', T.sackLine), h('div', 'grow'), h('p', '', T.price2(p)), h('div', 'acts', this.btn(g.coins < p ? T.poor : g.full ? T.full : T.act.buy, () => this.act(r!), g.coins < p || g.full, 'F'))); return; } put(...this.about(i!, r!, slot!, now, next));
  }
  /** six numbers that sum up a character. b = what they would be with the thing you point at */
  private total(a: Might, b: Might | null) {
    const p = this.power(a), q = b ? this.power(b) : p, z = b ?? a, one = (k: keyof typeof T.core, sign: Sign, x: number, y: number, show: (v: number) => string = String, name = T.core[k]) => { const d = Math.round((y - x) * 1000) / 1000; return h('div', d > 0 ? 'up' : d < 0 ? 'down' : '', h('i', `face ${k}`, glyph(sign)), h('strong', '', show(y)), h('span', '', name), d !== 0 && mark(d > 0 ? 'up' : 'down')); }, pc = (v: number) => `${Math.round(v * 100)}%`;
    this.sums.replaceChildren(one('health', 'heart', a.health, z.health), one('harm', 'sword', p.harm, q.harm), one('grit', 'shield', p.grit, q.grit), one('crit', 'target', a.crit, z.crit, pc), one('rate', 'gauge', a.swing * (1 + a.rate), z.swing * (1 + z.rate), pc), this.mate ? one('dash', 'boot', wits(this.mate, a), wits(this.mate, z), pc, CO.rows.dodge(0, this.blocks)[0]) : one('dash', 'boot', a.dash, z.dash, (v) => `${v.toFixed(1)} m`));
  }
  private title() { const m = this.mate; if (m) return [h('h1', '', FOLK_TEXT[m.who].name), h('p', 'gilt mid', CO.who(ROLE_TEXT[m.as.id][0], this.on.fight().grow.lvl)), rule('vee')]; const L = this.on.look(), C = TEXT.classes[L.cls].name; return [h('h1', '', L.name || C), h('p', 'gilt mid', T.who(C, this.on.fight().grow.lvl)), rule('vee')]; }
  /** nothing pointed at: who this is and the rules that are on right now */
  private stats() { const m = this.g.might(); this.total(m, null); return h('div', 'panel stats tiltr', ...this.title(), this.sums, h('div', 'scroll', ...this.ruleLines(), ...this.setLines(m, 2)), h('p', 'soft', T.use)); }
  private setLines(m: Might, least = 1) { return [heading(T.sets), ...m.sets.filter(([, n]) => n >= least).map(([s, n]) => h('p', n >= 2 ? 'set on' : 'set', h('strong', '', `${ITEMS.sets[s].name}, ${n}`), h('span', '', this.two(s)))), m.sets.every(([, n]) => n < 2) && h('p', 'soft', T.setNote)]; }
  private two(s: keyof typeof SETS) { const [k, v] = SETS[s].two; return `${show(k, v)} ${ITEMS.stat[k]}`; }
  private ruleLines() { const L = SLOTS.flatMap((s) => { const i = this.g.worn[s]; return i && (i.trait || i.power) ? [h('div', 'ruled', (() => { const e = cell(i, 'div'); return e; })(), h('p', this.idle(i) ? 'dim' : '', i.power ? ITEMS.power[i.power].does : ITEMS.trait[i.trait!], this.idle(i) && h('b', '', ` ${CO.only(MATE_NAME[this.mate!.who])}`)))] : []; }); return [heading(this.mate ? CO.gear : T.rules), ...(L.length ? L : [h('p', 'soft', this.mate ? CO.noGear : T.noRules)])]; }
  private about(i: Item, r: Ref, slot: Slot, now: Might, next: Might | null): Kid[] {
    const g = this.g, A = T.act, k = itemKind(i.base), set = setOf(i.base), old = r.at === 'worn' ? null : g.worn[slot] ?? null, big = k === 'weapon' ? [T.damage, edgeOf(i), old ? edgeOf(old) : 0] as const : set ? [T.armour, armourOf(i), old ? armourOf(old) : 0] as const : null, line = i.power ? ITEMS.power[i.power].line : ITEMS.base[i.base]?.[1], tone = TONE[i.rare], stall = this.page === 'stall', box = this.page === 'stash';
    const pic = cell(i, 'div'), W = k === 'weapon' ? WEAPONS[i.base]! : null, own: [StatId, number][] = i.base in CHARMS ? [CHARMS[i.base]!, ...statsOf(i)] : statsOf(i), out: Kid[] = []; pic.classList.add('huge');
    const plate = h('div', 'plate', r.at === 'worn' ? T.wearing : ITEMS.rarity[i.rare]!), kind = h('p', 'kind', `${ITEMS.rarity[i.rare]}. ${kindOfText(i)}`); plate.style.color = kind.style.color = tone;
    out.push(plate, h('div', 'top2', pic, h('div', '', h('h2', nameOf(i).length > 20 ? 'long' : '', nameOf(i)), kind, h('p', 'soft', [i.power && plainName(i.base), T.level(i.lvl)].filter(Boolean).join('. ')))));
    if (big) out.push(h('p', 'main', glyph(k === 'weapon' ? 'sword' : 'shield'), h('strong', '', String(big[1])), ` ${big[0]}`, old && big[1] !== big[2] && h('em', big[1] > big[2] ? 'up' : 'down', `${big[1] > big[2] ? '+' : ''}${big[1] - big[2]}`), h('small', '', W ? (W.swing === 1 ? '' : T.pace[W.swing < 1 ? 0 : 1]!) : this.mate ? '' : T.weightNote[SETS[set!].weight])));
    if (own.length || i.lined) out.push(h('div', 'inset stats', ...(i.lined ? [h('p', 'lined', good(LINING.of[i.lined]), FORGE_TEXT.line.does[i.lined])] : []), ...own.map(([s, v]) => h('p', '', glyph(STAT_SIGN[s]), h('b', '', show(s, v)), ` ${ITEMS.stat[s]}`)))); if (W) { const X = ARM_TEXT[W.arm]; out.push(h('p', 'how', h('b', '', T.clicks[0]), X.light), !this.mate && h('p', 'how', h('b', '', T.clicks[1]), `${X.heavy[0]}. ${X.heavy[1]}`)); }
    if (i.power) out.push(h('p', 'does gold', ITEMS.power[i.power].does)); if (i.trait) out.push(h('p', 'does', ITEMS.trait[i.trait])); { const d = inDuel(DUEL_TEXT.inDuel, giftText({ ...(i.power ? POWER_DUEL[i.power] : {}), ...(i.trait ? TRAIT_DUEL[i.trait] : {}) })); if (d) out.push(d); } if (this.idle(i)) out.push(h('p', 'lose', CO.only(MATE_NAME[this.mate!.who]))); if (set) { const n = (now.sets.find(([s]) => s === set)?.[1] ?? 0); out.push(h('p', n >= 2 ? 'set on' : 'set', h('strong', '', T.setOf(ITEMS.sets[set].name, n)), h('span', '', T.two(this.two(set))))); } if (line) out.push(h('p', 'says', line)); out.push(h('div', 'grow'));
    if (r.at === 'worn') out.push(!BARE.has(slot) && h('p', 'soft', T.stays)); else if (!next) { const L = this.on.fight().company.met.filter((q) => q !== this.mate && q.gear.can(i)); out.push(h('p', 'alien', this.mate ? CO.other(MATE_NAME[this.mate.who]) : T.other(usersOf(i.base).map((c) => TEXT.classes[c].name))), L.length > 0 && h('p', 'suit', ...L.map((q) => face(q.who, 'tiny')), h('span', '', CO.can(L.map((q) => MATE_NAME[q.who]))))); }
    else {
      const a = this.power(now), b = this.power(next), pc = (x: number, y: number) => Math.round((y / x - 1) * 100), one = (n: 'harm' | 'grit') => { const d = pc(a[n], b[n]); return h('div', d > 0 ? 'up' : d < 0 ? 'down' : '', h('span', '', T.more[n][0]), h('strong', '', d ? `${d > 0 ? '+' : ''}${d}%` : '0%'), d !== 0 && mark(d > 0 ? 'up' : 'down')); }, D = changes(now, next).filter(([, t]) => !this.mate || t !== T.cm), main = ITEMS.stat[MAIN[this.cls]], lost = old ? (old.power && old.power !== i.power ? ITEMS.power[old.power].does : old.trait && old.trait !== i.trait ? ITEMS.trait[old.trait] : '') : '';
      out.push(rule('vee'), h('p', 'soft', old ? T.instead(nameOf(old)) : T.extra), h('div', 'versus', one('harm'), one('grit')), D.length ? h('div', 'diff', ...D.map(([v, t]) => h('span', v > 0 ? 'up' : 'down', `${v > 0 ? '+' : ''}${v}${t && t !== T.hp && t !== T.cm && t !== ITEMS.stat.kill && t !== ITEMS.stat.ward ? '%' : ''} ${t || main}`))) : h('p', 'soft', T.same), lost && h('p', 'lose', h('strong', '', T.lose), ` ${lost}`));
    }
    const act = (t: string, off = false) => this.btn(t, () => this.act(r), off, 'F'); if (r.at === 'goods') out.push(h('div', 'acts', act(g.coins < g.cost(i) ? T.poor : g.full ? T.full : `${A.buy}, ${T.pence(g.cost(i))}`, g.coins < g.cost(i) || g.full))); else if (r.at === 'sold') out.push(h('div', 'acts', act(`${A.buy}, ${T.pence(g.sold[r.n]![1])}`, g.full || g.coins < g.sold[r.n]![1]))); else if (r.at === 'worn') { if (BARE.has(slot)) out.push(h('div', 'acts', act(g.full ? T.full : A.off, g.full))); }
    else if (r.at === 'box') out.push(h('div', 'acts', act(g.full ? T.full : TOWN_TEXT.stash.take, g.full))); else out.push(h('p', 'worth', i.lock ? glyph('shield') : icon('coins'), i.lock ? T.locked : T.price(priceOf(i))), h('div', 'acts', act(A.wear, !next), stall && this.btn(A.sell, () => this.sell(r), !!i.lock, 'S'), box && this.btn(this.on.box().length >= BOX ? TOWN_TEXT.stash.full : TOWN_TEXT.stash.put, () => this.store(r), this.on.box().length >= BOX, 'S'), this.btn(i.lock ? A.unlock : A.lock, () => this.flag(r, 'lock'), false, 'L'), !stall && !box && this.btn(i.junk ? A.keep : A.junk, () => this.flag(r, 'junk'), !!i.lock, 'X'))); return out;
  }

  // ---------- the character page
  private facts() {
    const m = this.g.might(), R = T.rows, them = !!this.mate, p = this.power(m), row = ([a, b, c]: [string, string, string]) => h('div', 'fact', h('strong', '', a), h('b', '', b), h('span', '', c));
    return h('div', 'panel facts tiltl', ...this.title(), h('div', 'scroll', row([T.health, String(m.health), them ? CO.rows.soak(m.soak * this.mate!.as.soak) : T.soak(m.soak)]), row([T.more.harm[0], String(p.harm), T.about.harm]), row([T.more.grit[0], String(p.grit), them ? CO.rows.grit : T.about.grit]), row(them ? CO.rows.main(R.main(this.cls, m.main)[0], m.main) : R.main(this.cls, m.main)), row(R.vit(m.vit)), row(R.crit(m.crit, m.critd)), row(R.rate(m.swing * (1 + m.rate))), row(them ? CO.rows.dodge(wits(this.mate!, m), this.blocks) : R.dash(m.dash, m.refill)), m.back > 0 && row(R.back(m.back)), m.cool > 0 && row((them ? CO.rows : R).cool(m.cool)), m.move > 0 && row((them ? CO.rows : R).move(m.move)), m.flask > 0 && row((them ? CO.rows : R).flask(m.flask)), m.kill > 0 && row(R.kill(m.kill)), m.find > 0 && row((them ? CO.rows : R).find(m.find)), m.fire > 0 && row(R.fire(m.fire)), m.light > 0 && !them && row(R.light(m.light))));
  }
  private sets() {
    const L = this.on.look(), tick = (t: string, on: boolean, f: (v: boolean) => void) => h('div', 'row', h('span', '', t), toggle(on, (v) => { f(v); this.on.changed('looks'); }, TEXT.set.on));
    return h('div', 'panel kinds tiltr', h('h1', '', T.sets), h('p', 'gilt mid', T.setNote), rule('vee'), h('div', 'six', ...this.family()), ...this.ruleLines(), h('div', 'grow'), heading(T.looks), tick(T.helm, L.helm, (v) => (L.helm = v)), tick(T.dye, !!L.dye, (v) => { if (v) L.dye = true; else delete L.dye; }));
  }

  /** the same page for somebody who came along: what they are there for, what they can do, and whose clothes they wear */
  private about1(m: Fellow) {
    const [a, b, c] = ROLE_TEXT[m.as.id]; return h('div', 'panel kinds tiltr', h('h1', '', a), h('p', 'gilt mid', `${b}. ${CO.fights(m.fights)}.`), rule('vee'), h('p', 'lead', c), ...this.setLines(m.gear.might()), ...this.ruleLines(), h('div', 'grow'), h('p', 'soft', this.on.fight().company.is(m.who) ? CO.about : `${CO.far}. ${CO.about}`), heading(T.looks), h('div', 'row', h('span', '', CO.own), toggle(m.plain, (v) => { m.plain = v; this.on.changed('looks'); }, TEXT.set.on)), h('p', 'soft', CO.ownNote));
  }

  // ---------- doing things
  private spot(r: Ref) { return this.cells.findIndex(([q]) => same(q, r)); }
  /** F, a double click or the right mouse button */
  private act(r: Ref) {
    const g = this.g, i = this.find(r), at = this.spot(r), done = (what: 'weapon' | 'armour' | null) => { this.pin = null; this.on.changed(what); this.again(); const [q] = this.cells[at] ?? []; this.hush = this.hover = q && this.hover ? q : null; this.card(); }, nope = () => this.on.sound('denied', 0.4);
    if (r.at === 'sack') { const n = g.sack(this.on.day(), this.on.seed(), this.on.fight().round); if (!n) return nope(); this.on.sound('coin', 0.5); this.on.sound(`drop${'abcde'[n.rare]}`, [0.4, 0.45, 0.6, 0.8, 1][n.rare]); this.on.changed(null); this.hover = null; this.pin = { at: 'bag', id: n.id }; this.soft = true; this.filter = 'all'; this.again(); return; } if (!i) return;
    if (r.at === 'bag') { const w = itemKind(i.base) === 'weapon', helm = itemKind(i.base) === 'helm'; if (!g.wear(r.id)) return nope(); if (this.mate) { if (!w && itemKind(i.base) !== 'charm' && !helm) this.mate.plain = false; } else if (helm) this.on.look().helm = true; this.on.sound('wear', 0.6); done(w ? 'weapon' : 'armour'); } else if (r.at === 'worn') { if (!g.off(r.slot)) return nope(); this.on.sound('wear', 0.45, 0.85); done('armour'); }
    else if (r.at === 'goods') { if (!g.buy(r.n)) return nope(); this.on.sound('coin', 0.6); this.on.sound('take', 0.5); done(null); } else if (r.at === 'box') { if (g.full) return nope(); this.on.box().splice(r.n, 1); g.add(i); delete g.bag[g.bag.length - 1]!.fresh; this.on.sound('take', 0.5); this.moved(r); } else { if (!g.back(r.n)) return nope(); this.on.sound('coin', 0.5); done(null); }
  }
  private sell(r: Ref) { if (r.at !== 'bag') return; const at = this.spot(r); if (!this.g.sell(r.id)) { this.on.sound('denied', 0.4); return; } this.on.sound('coin', 0.6); this.pin = null; this.on.changed(null); this.again(); const [q] = this.cells[at] ?? []; this.hush = this.hover = q && this.hover ? q : null; this.card(); }
  private flag(r: Ref, f: 'lock' | 'junk') { if (r.at !== 'bag') return; this.g[f](r.id); this.on.sound(f === 'lock' ? 'press' : 'tick'); this.on.changed(null); this.again(); }
  private step(dx: number, dy: number) {
    const L = this.cells.filter(([r]) => r.at !== 'worn'); if (!L.length) return; const cur = L.find(([r]) => same(r, this.hover ?? this.pin)); if (!cur) this.pin = L[0]![0]; else { const a = cur[1].getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best = 1e9, to: Ref | null = null; for (const [r, e] of L) { if (e === cur[1]) continue; const b = e.getBoundingClientRect(), x = b.x + b.width / 2 - ax, y = b.y + b.height / 2 - ay, f = x * dx + y * dy, s = Math.abs(x * dy) + Math.abs(y * dx); if (f < 4 || s > f * 1.5) continue; const q = f + s * 2.2; if (q < best) { best = q; to = r; } } if (!to) return; this.pin = to; }
    this.hover = null; for (const [q, c] of this.cells) c.classList.toggle('pin', same(q, this.pin)); this.on.sound('tick', 0.2); this.card();
  }
  /** true when the key meant something here */
  key(c: string): boolean {
    if (c === 'Escape') { this.on.close(); return true; } if (this.page === 'rack') return false; if (c === 'KeyQ' || c === 'KeyE') { this.on.to(beside(this.pages, this.page, c === 'KeyQ' ? -1 : 1)); return true; } if (c === 'KeyB' || c === 'KeyC' || c === 'KeyK' || c === 'KeyJ' || c === 'KeyT') { const to = ({ KeyB: 'bag', KeyC: 'char', KeyK: 'skills', KeyJ: 'journal', KeyT: 'trades' } as const)[c]; if (this.page === to) this.on.close(); else this.on.to(to); return true; } if (c === 'Tab' && SHARED.includes(this.page)) { const L = [null, ...this.on.fight().company.met.map((m) => m.who)]; if (L.length > 1) this.turnTo(L[(L.indexOf(this.mate?.who ?? null) + 1) % L.length]!); return true; } if (this.page === 'skills') return this.mate ? this.knacks.key(c) : this.tree.key(c); if (this.page === 'journal') return this.journal.key(c); if (this.page === 'trades') return this.trades.key(c); if (this.page === 'forge') return this.forge.key(c); if (this.page === 'dye') return this.dye.key(c); const r = this.hover ?? this.pin, dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[c]; if (dir && this.page !== 'char') { this.step(...dir); return true; }
    if (!r) return false; if (c === 'KeyF') this.act(r); else if (c === 'KeyS' && this.page === 'stall') this.sell(r); else if (c === 'KeyS' && this.page === 'stash') this.store(r); else if (c === 'KeyL') this.flag(r, 'lock'); else if (c === 'KeyX') this.flag(r, 'junk'); else return false; return true;
  }
}
