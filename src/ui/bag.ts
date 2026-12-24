/** What you own: the bag, the character page and Hob's cart. The hero in the middle is the real one, drawn by app/room.ts. */
import './bag.css';
import { BAG, CHARMS, KINDS, SETS, SET_IDS, SLOTS, TONE, usersOf, WEAPONS, type Kind, type Slot, type StatId } from '../content/items';
import type { Look } from '../content/look';
import { TEXT } from '../content/text';
import { BAG_TEXT as T } from '../content/text/bag';
import { ITEMS } from '../content/text/items';
import { kindOfText, nameOf, plainName } from '../content/text/names';
import { ARM_TEXT } from '../content/text/skills';
import { armourOf, BARE, edgeOf, fits, gain, grit, harm, itemKind, might, priceOf, setOf, show, slotFor, type Gear, type Item, type Might, type Order, type Worn } from '../sim/gear';
import { cell, icon, mark } from './icons';
import { RackPage, type RackOn } from './rack';
import { SkillPage, type SkillsOn } from './skills';

export type OwnPage = 'bag' | 'char' | 'skills' | 'stall' | 'rack';
export type Own = { fight: SkillsOn['fight']; borrow: RackOn['borrow']; gear: () => Gear; look: () => Look; day: () => number; seed: () => number; /** is the cart in reach */ cart: () => boolean; /** something about the hero changed for good */ changed: (what: 'weapon' | 'armour' | 'looks' | 'skills' | null) => void; /** show it on the hero without putting it on */ try: (w: Worn | null) => void; sound: (n: string, v?: number, r?: number) => void; close: () => void; to: (p: OwnPage) => void };
type Ref = { at: 'bag'; id: number } | { at: 'worn'; slot: Slot } | { at: 'goods'; n: number } | { at: 'sold'; n: number } | { at: 'sack' };
type Kid = Node | string | null | undefined | false;
const h = (tag: string, cls = '', ...kids: Kid[]) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e; };
const same = (a: Ref | null, b: Ref | null) => JSON.stringify(a) === JSON.stringify(b), LEFT: Slot[] = ['helm', 'chest', 'hands', 'weapon'], RIGHT: Slot[] = ['legs', 'boots', 'charm1', 'charm2'], ORDERS: Order[] = ['new', 'rare', 'kind', 'gain'], FILTERS = ['all', 'weapon', 'armour', 'charm'] as const;
const PIECES = KINDS.filter((k) => k !== 'weapon' && k !== 'charm'), sort = (k: Kind) => (k === 'weapon' || k === 'charm' ? k : 'armour');
/** the two numbers everything is compared by, in the size a player sees on enemies' heads */
export const power = (m: Might) => ({ harm: Math.round(harm(m) * 40), grit: Math.round(grit(m)) });
/** what changes between two sets of gear, one line each */
export function changes(a: Might, b: Might): [number, string][] {
  const d = (x: number, y: number, k = 1) => Math.round((y - x) * k), L: [number, string][] = [[d(a.health, b.health), T.hp], [d(a.armour, b.armour), ITEMS.stat.ward], [d(a.main, b.main), ''], [Math.round(((b.swing * (1 + b.rate)) / (a.swing * (1 + a.rate)) - 1) * 100), ITEMS.stat.rate]];
  for (const k of ['crit', 'critd', 'back', 'cool', 'move', 'flask', 'find'] as const) L.push([d(a[k], b[k], 100), ITEMS.stat[k]]); L.push([Math.round((a.refill / b.refill - 1) * 100), ITEMS.stat.dash], [d(a.kill, b.kill), ITEMS.stat.kill], [d(a.dash, b.dash, 100), T.cm]); return L.filter(([v]) => v);
}

export class Bag {
  page: OwnPage = 'bag'; /** where the hero stands on this page */ view: HTMLElement | null = null; private order: Order = 'new'; private filter: (typeof FILTERS)[number] = 'all'; private pin: Ref | null = null; private hover: Ref | null = null; private hush: Ref | null = null; private cells: [Ref, HTMLElement][] = []; private sheet!: HTMLElement; private sums!: HTMLElement; private wait = 0; private root: HTMLElement | null = null;
  private tree: SkillPage; private rack: RackPage;
  constructor(private on: Own) { this.tree = new SkillPage({ fight: on.fight, cart: on.cart, sound: on.sound, pence: T.pence, changed: () => on.changed('skills') }); this.rack = new RackPage({ fight: on.fight, sound: on.sound, borrow: on.borrow, done: on.close }); }
  private get g() { return this.on.gear(); }
  private get cls() { return this.on.look().cls; }
  /** builds the whole page. fresh = it was just opened */
  open(p: OwnPage, fresh = true): HTMLElement {
    if (fresh) { if (this.page !== p) this.pin = null; this.hover = this.hush = null; } this.page = p; this.cells = []; const g = this.g; if (p === 'stall') g.open(this.on.day(), this.on.seed());
    const tab = (k: OwnPage, key: string) => { const b = h('button', 'tab' + (k === p ? ' on' : ''), T.tabs[k], key ? h('b', 'cap', key) : null) as HTMLButtonElement; b.onclick = () => { if (k !== this.page) this.on.to(k); }; return b; }, close = h('button', 'tab shut', T.close, h('b', 'cap', 'Esc')) as HTMLButtonElement; close.onclick = () => this.on.close();
    this.sums = h('div', 'sums'); this.sheet = h('div', 'panel sheet'); if (p !== 'skills') this.tree.shut(); const news = g.grew && this.on.fight().grow.points > 0, S = tab('skills', 'K'); if (news && p !== 'skills') S.classList.add('some'); const lent = p === 'rack', root = (this.root = h('div', `own ${p}`, h('div', 'tabs', ...(lent ? [tab('rack', '')] : [tab('bag', 'B'), tab('char', 'C'), S, (this.on.cart() || p === 'stall') && tab('stall', '')]), h('span', 'purse', icon('coins'), T.pence(g.coins)), close), ...(p === 'skills' ? this.tree.open() : lent ? [this.stand(), ...this.rack.open()] : [this.doll(), ...(p === 'char' ? [this.char()] : [this.sheet, this.pack()])]))); if (p !== 'skills' && !lent) this.card(); return root;
  }
  private again() { const old = this.root, at = old?.querySelector('.scroll')?.scrollTop ?? 0; if (!old) return; const n = this.open(this.page, false); n.style.zoom = old.style.zoom; old.replaceWith(n); const s = n.querySelector('.scroll'); if (s) s.scrollTop = at; }
  shut() { clearTimeout(this.wait); this.tree.shut(); this.root = this.view = null; this.pin = this.hover = null; this.g.sold = []; }

  // ---------- things in their frames
  private find(r: Ref | null): Item | null { const g = this.g; return !r || r.at === 'sack' ? null : r.at === 'bag' ? g.get(r.id) : r.at === 'worn' ? g.worn[r.slot] ?? null : r.at === 'goods' ? g.stall?.goods[r.n] ?? null : g.sold[r.n]?.[0] ?? null; }
  private put(r: Ref, i: Item | null, cls = '') {
    const e = cell(i), g = this.g; if (cls) e.classList.add(cls); if (i && r.at !== 'worn') { if (!fits(i, this.cls)) e.classList.add('alien'); else if (gain(this.cls, g.worn, i) > 0.01) e.append(mark('up')); else if (i.fresh) e.append(mark('new')); } if (same(r, this.pin)) e.classList.add('pin'); if (i) e.setAttribute('aria-label', nameOf(i)); if (!i && r.at !== 'worn' && r.at !== 'sack') { e.setAttribute('disabled', ''); return e; }
    e.onpointerenter = () => { this.hover = r; if (i?.fresh && r.at === 'bag') { delete i.fresh; e.querySelector('.new')?.remove(); } if (i) this.on.sound('tick', 0.16, 1.2); this.card(); }; e.onpointerleave = () => { if (same(this.hover, r)) { this.hover = this.hush = null; this.card(); } }; e.onclick = () => { this.pin = same(this.pin, r) ? null : r; for (const [q, c] of this.cells) c.classList.toggle('pin', same(q, this.pin)); this.card(); };
    e.ondblclick = () => { this.pin = null; this.act(r); }; e.oncontextmenu = (v) => { v.preventDefault(); v.stopPropagation(); if (this.page === 'stall' && r.at === 'bag') this.sell(r); else this.act(r); }; this.cells.push([r, e]); return e;
  }
  /** the hero alone, for the rack */
  private stand() { const L = this.on.look(); this.view = h('div', 'view'); return h('div', 'doll', h('div', 'side'), h('div', 'mid', this.view, h('span', 'tip', T.turn), h('h2', '', L.name || TEXT.classes[L.cls].name), h('p', '', TEXT.classes[L.cls].name)), h('div', 'side')); }
  private doll() {
    const L = this.on.look(), g = this.g, one = (s: Slot) => { const e = this.put({ at: 'worn', slot: s }, g.worn[s] ?? null, 'big'); return h('div', 'slot', e, h('span', '', T.slot[s])); }; this.view = h('div', 'view'); return h('div', 'doll', h('div', 'side', ...LEFT.map(one)), h('div', 'mid', this.view, h('span', 'tip', T.turn), h('h2', '', L.name || TEXT.classes[L.cls].name), h('p', '', `${TEXT.classes[L.cls].name}. ${TEXT.day(this.on.day())}`), this.sums), h('div', 'side', ...RIGHT.map(one)));
  }
  private pack() {
    const g = this.g, stall = this.page === 'stall', list = g.bag.filter((i) => this.filter === 'all' || sort(itemKind(i.base)) === this.filter), chip = (k: (typeof FILTERS)[number]) => { const b = h('button', 'chip' + (this.filter === k ? ' on' : ''), T.filter[k]) as HTMLButtonElement; b.onclick = () => { this.filter = k; this.on.sound('tick'); this.again(); }; return b; };
    const by = h('button', 'chip', `${T.order}: ${T.sort[this.order]}`) as HTMLButtonElement; by.onclick = () => { this.order = ORDERS[(ORDERS.indexOf(this.order) + 1) % ORDERS.length]!; g.sort(this.order); this.on.sound('tick'); this.again(); };
    const grid = h('div', 'grid', ...list.map((i) => this.put({ at: 'bag', id: i.id }, i)), ...Array.from({ length: Math.max(0, BAG - (this.filter === 'all' ? g.bag.length : list.length)) }, () => cell(null, 'div'))), junk = g.bag.filter((i) => i.junk), worth = junk.reduce((s, i) => s + priceOf(i), 0);
    return h('div', 'panel pack', stall && this.stall(), h('h3', '', T.tabs.bag, h('small', g.full ? 'full' : '', `${g.bag.length} / ${BAG}`)), h('div', 'tools', ...FILTERS.map(chip), by), grid, stall ? h('div', 'under', h('div', 'back', h('span', 'soft', g.sold.length ? T.boxNote : T.clickStall), ...g.sold.slice(0, 5).map(([i], n) => this.put({ at: 'sold', n }, i, 'small'))), this.btn(T.junk(junk.length, worth), () => { const [n] = g.sellJunk(); if (n) { this.on.sound('coin', 0.6); this.on.changed(null); this.pin = null; this.again(); } }, !junk.length)) : h('div', 'own-sets', h('h3', '', T.pieces), h('div', 'six', ...this.family()), !g.bag.length && h('p', 'soft', T.empty)));
  }
  /** how much of each set you have: bright = on you, half lit = in the bag */
  private family() { const g = this.g; return SET_IDS.map((s) => { const on = (k: string) => Object.values(g.worn).some((i) => i?.base === `${s}.${k}`), has = (k: string) => g.bag.some((i) => i.base === `${s}.${k}`), n = PIECES.filter((k) => on(k) || has(k)).length; const e = h('div', n ? 'kin' : 'kin none', icon(`${s}.chest`), h('div', '', h('strong', '', ITEMS.sets[s].name), h('div', 'pips5', ...PIECES.map((k) => h('a', on(k) ? 'on' : has(k) ? 'has' : ''))))); e.title = `${ITEMS.weight[SETS[s].weight]}. ${T.two(this.two(s))}`; return e; }); }
  private stall() {
    const g = this.g, S = g.stall!, day = this.on.day(), tag = (p: number) => h('span', g.coins < p ? 'price poor' : 'price', String(p)), sack = this.put({ at: 'sack' }, null, 'big'); sack.append(icon('sack'));
    return h('div', 'stall', h('div', 'note', h('small', '', T.theNote), T.notes[day % T.notes.length]!), h('div', 'goods', ...S.goods.map((i, n) => h('div', 'good', i ? this.put({ at: 'goods', n }, i, 'big') : (() => { const e = cell(null, 'div'); e.classList.add('big'); return e; })(), i ? tag(g.cost(i)) : h('span', 'price soft', T.sold))), h('div', 'good', sack, tag(g.sackCost(day)))));
  }
  private btn(t: string, f: () => void, off = false, key = '') { const b = h('button', 'b', key ? h('b', 'cap', key) : null, t) as HTMLButtonElement; b.type = 'button'; if (off) b.disabled = true; b.onclick = f; return b; }

  // ---------- the card in the middle
  private card() {
    const g = this.g, r = this.hover ?? this.pin, i = this.find(r), now = g.might(), slot = i ? (r!.at === 'worn' ? r!.slot : slotFor(this.cls, g.worn, i)) : null, can = !!i && fits(i, this.cls), next = i && r!.at !== 'worn' && can ? might(this.cls, { ...g.worn, [slot!]: i }) : null; this.total(now, next); clearTimeout(this.wait);
    const w = next && !same(r, this.hush) ? { ...g.worn, [slot!]: i! } : null; this.wait = window.setTimeout(() => this.on.try(w), w ? 90 : 160); if (this.page === 'char') return; const s = this.sheet; if (r?.at === 'sack') { const p = g.sackCost(this.on.day()); s.replaceChildren(h('div', 'top2', h('div', 'cell huge', ...cell(null, 'div').childNodes, icon('sack')), h('div', '', h('h2', '', T.sack), h('p', 'soft', T.tabs.stall))), h('p', 'says', T.sackLine), h('div', 'grow'), h('p', '', T.price2(p)), h('div', 'acts', this.btn(g.coins < p ? T.poor : g.full ? T.full : T.act.buy, () => this.act(r), g.coins < p || g.full, 'E'))); return; }
    if (!i) { s.replaceChildren(...(this.whole(now) as Node[])); return; } s.replaceChildren(...(this.about(i, r!, slot!, now, next).filter(Boolean) as Node[]));
  }
  private total(a: Might, b: Might | null) {
    const p = power(a), q = b ? power(b) : p, one = (name: string, x: number, y: number) => h('div', y > x ? 'up' : y < x ? 'down' : '', h('span', '', name), h('strong', '', String(y)), y !== x && mark(y > x ? 'up' : 'down')); this.sums.replaceChildren(one(T.more.harm[0], p.harm, q.harm), one(T.more.grit[0], p.grit, q.grit), one(T.health, a.health, b?.health ?? a.health));
  }
  /** nothing pointed at: the sets and rules that are on right now */
  private whole(m: Might): Kid[] { return [h('h2', '', T.sum), h('div', 'rule'), ...this.setLines(m), ...this.ruleLines(), h('div', 'grow'), h('p', 'soft', `${T.click} ${T.use}`)].filter(Boolean) as Node[]; }
  private setLines(m: Might) { return [h('h3', '', T.sets), ...m.sets.map(([s, n]) => h('p', n >= 2 ? 'set on' : 'set', h('strong', '', `${ITEMS.sets[s].name}, ${n}`), h('span', '', this.two(s)))), m.sets.every(([, n]) => n < 2) && h('p', 'soft', T.setNote)]; }
  private two(s: keyof typeof SETS) { const [k, v] = SETS[s].two; return `${show(k, v)} ${ITEMS.stat[k]}`; }
  private ruleLines() { const L = SLOTS.flatMap((s) => { const i = this.g.worn[s]; return i && (i.trait || i.power) ? [h('div', 'ruled', (() => { const e = cell(i, 'div'); return e; })(), h('p', '', i.power ? ITEMS.power[i.power].does : ITEMS.trait[i.trait!]))] : []; }); return [h('h3', '', T.rules), ...(L.length ? L : [h('p', 'soft', T.noRules)])]; }
  private about(i: Item, r: Ref, slot: Slot, now: Might, next: Might | null): Kid[] {
    const g = this.g, k = itemKind(i.base), set = setOf(i.base), old = r.at === 'worn' ? null : g.worn[slot] ?? null, big = k === 'weapon' ? [T.damage, edgeOf(i), old ? edgeOf(old) : 0] as const : set ? [T.armour, armourOf(i), old ? armourOf(old) : 0] as const : null, line = i.power ? ITEMS.power[i.power].line : ITEMS.base[i.base]?.[1], tone = TONE[i.rare];
    const head = h('div', 'top2', (() => { const e = cell(i, 'div'); e.classList.add('huge'); return e; })(), h('div', '', h('h2', i.power || nameOf(i).length > 22 ? 'long' : '', nameOf(i)), h('p', 'kind', h('b', '', ITEMS.rarity[i.rare]!), `. ${kindOfText(i)}. ${T.level(i.lvl)}`), i.power && h('p', 'soft', plainName(i.base)))); (head.querySelector('h2') as HTMLElement).style.color = tone; (head.querySelector('.kind b') as HTMLElement).style.color = tone;
    const own: [StatId, number][] = i.base in CHARMS ? [CHARMS[i.base]!, ...i.stats] : i.stats, stats = h('div', 'stats', ...own.map(([s, v]) => h('p', '', h('b', '', show(s, v)), ` ${ITEMS.stat[s]}`))), W = k === 'weapon' ? WEAPONS[i.base]! : null, out: Kid[] = [head, h('div', 'rule')];
    if (big) out.push(h('p', 'main', h('strong', '', String(big[1])), ` ${big[0]}`, old && big[1] !== big[2] && h('em', big[1] > big[2] ? 'up' : 'down', `${big[1] > big[2] ? '+' : ''}${big[1] - big[2]}`), h('small', '', W ? (W.swing === 1 ? '' : T.pace[W.swing < 1 ? 0 : 1]!) : T.weightNote[SETS[set!].weight]))); if (own.length) out.push(stats); if (W) { const X = ARM_TEXT[W.arm]; out.push(h('p', 'how', h('b', '', T.clicks[0]), X.light), h('p', 'how', h('b', '', T.clicks[1]), `${X.heavy[0]}. ${X.heavy[1]}`)); }
    if (i.power) out.push(h('p', 'does gold', ITEMS.power[i.power].does)); if (i.trait) out.push(h('p', 'does', ITEMS.trait[i.trait])); if (set) { const n = (now.sets.find(([s]) => s === set)?.[1] ?? 0); out.push(h('p', n >= 2 ? 'set on' : 'set', h('strong', '', T.setOf(ITEMS.sets[set].name, n)), h('span', '', T.two(this.two(set))))); } if (line) out.push(h('p', 'says', line)); out.push(h('div', 'grow'));
    if (r.at === 'worn') out.push(h('h3', '', T.worn), !BARE.has(slot) && h('p', 'soft', T.stays)); else if (!next) { out.push(h('p', 'alien', T.other(usersOf(i.base).map((c) => TEXT.classes[c].name)))); }
    else {
      const a = power(now), b = power(next), pc = (x: number, y: number) => Math.round((y / x - 1) * 100), one = (n: 'harm' | 'grit') => { const d = pc(a[n], b[n]); return h('div', d > 0 ? 'up' : d < 0 ? 'down' : '', h('span', '', T.more[n][0]), h('strong', '', d ? `${d > 0 ? '+' : ''}${d}%` : '0%'), d !== 0 && mark(d > 0 ? 'up' : 'down')); }, D = changes(now, next), main = ITEMS.stat[({ warden: 'def', cantor: 'int', reaver: 'str' } as const)[this.cls]], lost = old ? (old.power && old.power !== i.power ? ITEMS.power[old.power].does : old.trait && old.trait !== i.trait ? ITEMS.trait[old.trait] : '') : '';
      out.push(h('h3', '', T.extra), old && h('p', 'soft', T.instead(nameOf(old))), h('div', 'versus', one('harm'), one('grit')), D.length ? h('div', 'diff', ...D.map(([v, t]) => h('span', v > 0 ? 'up' : 'down', `${v > 0 ? '+' : ''}${v}${t && t !== T.hp && t !== T.cm && t !== ITEMS.stat.kill && t !== ITEMS.stat.ward ? '%' : ''} ${t || main}`))) : h('p', 'soft', T.same), lost && h('p', 'lose', h('strong', '', T.lose), ` ${lost}`));
    }
    const A = T.act, stall = this.page === 'stall'; if (r.at === 'goods') out.push(h('div', 'acts', this.btn(g.coins < g.cost(i) ? T.poor : g.full ? T.full : `${A.buy}, ${T.pence(g.cost(i))}`, () => this.act(r), g.coins < g.cost(i) || g.full, 'E'))); else if (r.at === 'sold') out.push(h('div', 'acts', this.btn(`${A.buy}, ${T.pence(g.sold[r.n]![1])}`, () => this.act(r), g.full || g.coins < g.sold[r.n]![1], 'E'))); else if (r.at === 'worn') { if (BARE.has(slot)) out.push(h('div', 'acts', this.btn(g.full ? T.full : A.off, () => this.act(r), g.full, 'E'))); }
    else out.push(h('p', 'soft', i.lock ? T.locked : T.price(priceOf(i))), h('div', 'acts', this.btn(A.wear, () => this.act(r), !next, 'E'), stall && this.btn(A.sell, () => this.sell(r), !!i.lock, 'S'), this.btn(i.lock ? A.unlock : A.lock, () => this.flag(r, 'lock'), false, 'L'), !stall && this.btn(i.junk ? A.keep : A.junk, () => this.flag(r, 'junk'), !!i.lock, 'X'))); return out;
  }

  // ---------- the character page
  private char() {
    const L = this.on.look(), m = this.g.might(), R = T.rows, row = ([a, b, c]: [string, string, string]) => h('div', 'fact', h('strong', '', a), h('b', '', b), h('span', '', c)), p = power(m), top = (a: string, b: string, c: string) => h('div', 'large', h('span', '', a), h('strong', '', b), h('small', '', c)), tick = (t: string, on: boolean, f: (v: boolean) => void) => { const i = h('input') as HTMLInputElement; i.type = 'checkbox'; i.checked = on; i.onchange = () => { f(i.checked); this.on.sound('tick'); this.on.changed('looks'); }; return h('label', 'row', h('span', '', t), i); };
    return h('div', 'panel facts', h('div', 'trio', top(T.more.harm[0], String(p.harm), T.about.harm), top(T.more.grit[0], String(p.grit), T.about.grit), top(T.health, String(m.health), T.soak(m.soak))), h('div', 'two', h('div', '', row(R.main(this.cls, m.main)), row(R.vit(m.vit)), row(R.crit(m.crit, m.critd)), row(R.rate(m.swing * (1 + m.rate))), row(R.dash(m.dash, m.refill)), m.back > 0 && row(R.back(m.back)), m.cool > 0 && row(R.cool(m.cool)), m.move > 0 && row(R.move(m.move)), m.flask > 0 && row(R.flask(m.flask)), m.kill > 0 && row(R.kill(m.kill)), m.find > 0 && row(R.find(m.find))),
      h('div', '', ...this.setLines(m), ...this.ruleLines(), h('h3', '', T.looks), tick(T.helm, L.helm, (v) => (L.helm = v)), tick(T.dye, !!L.dye, (v) => { if (v) L.dye = true; else delete L.dye; }))));
  }

  // ---------- doing things
  private spot(r: Ref) { return this.cells.findIndex(([q]) => same(q, r)); }
  /** E, a double click or the right mouse button */
  private act(r: Ref) {
    const g = this.g, i = this.find(r), at = this.spot(r), done = (what: 'weapon' | 'armour' | null) => { this.pin = null; this.on.changed(what); this.again(); const [q] = this.cells[at] ?? []; this.hush = this.hover = q && this.hover ? q : null; this.card(); }, nope = () => this.on.sound('denied', 0.4);
    if (r.at === 'sack') { const n = g.sack(this.on.day(), this.on.seed()); if (!n) return nope(); this.on.sound('coin', 0.5); this.on.sound(`drop${'abcde'[n.rare]}`, [0.4, 0.45, 0.6, 0.8, 1][n.rare]); this.on.changed(null); this.hover = null; this.pin = { at: 'bag', id: n.id }; this.filter = 'all'; this.again(); return; } if (!i) return;
    if (r.at === 'bag') { const w = itemKind(i.base) === 'weapon', helm = itemKind(i.base) === 'helm'; if (!g.wear(r.id)) return nope(); if (helm) this.on.look().helm = true; this.on.sound('wear', 0.6); done(w ? 'weapon' : 'armour'); } else if (r.at === 'worn') { if (!g.off(r.slot)) return nope(); this.on.sound('wear', 0.45, 0.85); done('armour'); }
    else if (r.at === 'goods') { if (!g.buy(r.n)) return nope(); this.on.sound('coin', 0.6); this.on.sound('take', 0.5); done(null); } else { if (!g.back(r.n)) return nope(); this.on.sound('coin', 0.5); done(null); }
  }
  private sell(r: Ref) { if (r.at !== 'bag') return; const at = this.spot(r); if (!this.g.sell(r.id)) { this.on.sound('denied', 0.4); return; } this.on.sound('coin', 0.6); this.pin = null; this.on.changed(null); this.again(); const [q] = this.cells[at] ?? []; this.hush = this.hover = q && this.hover ? q : null; this.card(); }
  private flag(r: Ref, f: 'lock' | 'junk') { if (r.at !== 'bag') return; this.g[f](r.id); this.on.sound(f === 'lock' ? 'press' : 'tick'); this.on.changed(null); this.again(); }
  private step(dx: number, dy: number) {
    const L = this.cells.filter(([r]) => r.at !== 'worn'); if (!L.length) return; const cur = L.find(([r]) => same(r, this.hover ?? this.pin)); if (!cur) this.pin = L[0]![0]; else { const a = cur[1].getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best = 1e9, to: Ref | null = null; for (const [r, e] of L) { if (e === cur[1]) continue; const b = e.getBoundingClientRect(), x = b.x + b.width / 2 - ax, y = b.y + b.height / 2 - ay, f = x * dx + y * dy, s = Math.abs(x * dy) + Math.abs(y * dx); if (f < 4 || s > f * 1.5) continue; const q = f + s * 2.2; if (q < best) { best = q; to = r; } } if (!to) return; this.pin = to; }
    this.hover = null; for (const [q, c] of this.cells) c.classList.toggle('pin', same(q, this.pin)); this.on.sound('tick', 0.2); this.card();
  }
  /** true when the key meant something here */
  key(c: string): boolean {
    if (c === 'Escape') { this.on.close(); return true; } if (this.page === 'rack') return false; if (c === 'KeyB' || c === 'KeyC' || c === 'KeyK') { const to = ({ KeyB: 'bag', KeyC: 'char', KeyK: 'skills' } as const)[c]; if (this.page === to) this.on.close(); else this.on.to(to); return true; } if (this.page === 'skills') return this.tree.key(c); const r = this.hover ?? this.pin, dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[c]; if (dir && this.page !== 'char') { this.step(...dir); return true; }
    if (!r) return false; if (c === 'KeyE') this.act(r); else if (c === 'KeyS' && this.page === 'stall') this.sell(r); else if (c === 'KeyL') this.flag(r, 'lock'); else if (c === 'KeyX') this.flag(r, 'junk'); else return false; return true;
  }
}
