/** The four trades: how far you are, what is in your pouch, and what you have cooked. The rules are in sim/craft.ts. */
import { TONE } from '../content/items';
import { DISHES, FISH, GEMS, MATS, OPEN, TOOL, TRADE_MAX, TRADES, MAT_IDS, type DishId, type FishId, type MatId, type TradeId } from '../content/trades';
import { TEXT } from '../content/text';
import { MEALS } from '../content/town';
import { TOWN_TEXT } from '../content/text/town';
import { DISH_TEXT, KITCHEN_TEXT, MAT_TEXT, TRADE_TEXT, TRADES_TEXT as T, WORK_TEXT } from '../content/text/trades';
import { WILD_TEXT } from '../content/text/wild';
import type { Fight } from '../sim/fight';
import { rank } from '../sim/craft';
import { good, goodCell, matCell } from './icons';
import { button, h, heading, rule, type Kid } from './kit';
import { effects } from './kitchen';
import { glyph, type Sign } from './signs';
import { larder } from './town';

/** 3:07 */
export const clock = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
export type TradesOn = { fight: () => Fight; sound: (n: string, v?: number, r?: number) => void; changed: () => void };
export class TradesPage {
  private at: TradeId = 'mine'; private box!: HTMLElement; private bag!: HTMLElement; private pot!: HTMLElement;
  constructor(private on: TradesOn) {}
  private get C() { return this.on.fight().craft; }
  open(): HTMLElement[] { this.box = h('div', 'panel four1 tiltl'); this.bag = h('div', 'panel pouch'); this.pot = h('div', 'panel ready1 tiltr'); this.left(); this.mid(); this.right(); return [this.box, this.bag, this.pot]; }
  private left() {
    const C = this.C, tools = this.on.fight().story.tools; this.box.replaceChildren(h('h1', '', T.title), rule('vee'), ...TRADES.map((t) => {
      const R = rank(C.xp[t]), X = TRADE_TEXT[t], has = tools.has(TOOL[t]), bar = h('div', 'xpb', h('i')), b = h('button', `trade1${t === this.at ? ' on' : ''}${has ? '' : ' far'}`, goodCell(TOOL[t], 0), h('div', '', h('strong', '', X.name, h('em', '', T.lvl(R.lvl))), bar, h('small', '', has ? (R.lvl >= TRADE_MAX ? T.top : T.left(R.need - R.in)) : T.none))) as HTMLButtonElement; (bar.firstElementChild as HTMLElement).style.width = `${R.lvl >= TRADE_MAX ? 100 : (R.in / R.need) * 100}%`; b.type = 'button'; b.onclick = () => this.pick(t); return b;
    }), h('div', 'grow'), h('p', 'inset', tools.has(TOOL[this.at]) ? TRADE_TEXT[this.at].how : TRADE_TEXT[this.at].from));
  }
  private pick(t: TradeId) { if (t === this.at) return; this.at = t; this.on.sound('press', 0.3); this.left(); this.mid(); }
  private mid() {
    const C = this.C, G = GEMS as MatId[], L = MAT_IDS.filter((m) => MATS[m].trade === this.at), row = (m: MatId) => {
      const M = MATS[m], fish = m in FISH ? FISH[m as FishId] : null, known = C.known.has(m), lvl = fish ? fish.lvl : G.includes(m) ? 1 : OPEN[M.grade]!, open = C.lvl(this.at) >= lvl, best = fish && C.fish[m as FishId], name = h('strong', '', known ? MAT_TEXT[m][0] : T.unknown); if (known) name.style.color = TONE[M.tone];
      const line = !open ? T.opens(lvl) : fish ? (best ? T.record(WORK_TEXT.cm(best)) : fish.night ? T.night : m === 'pike' || m === 'miller' ? T.deep : T.noRecord) : known ? MAT_TEXT[m][2] ?? '' : ''; return h('div', `stuff${known ? '' : ' dim'}${open ? '' : ' shut'}`, matCell(m), h('div', '', name, h('small', '', line)), h('b', '', String(C.count(m))));
    }, use = (t: string) => h('p', 'soft mid', t), U = T.uses, kids: Kid[] = this.at === 'mine' ? [...L.filter((m) => !G.includes(m)).map(row), use(`${T.used}: ${U.ore.toLowerCase()}`), rule('vee'), ...G.map(row), use(`${T.used}: ${U.gem.toLowerCase()}`)] : [...L.map(row), use(`${T.used}: ${(this.at === 'wood' ? U.wood : U.food).toLowerCase()}`)];
    this.bag.replaceChildren(h('h2', 'mid', T.pouch), rule('vee'), ...(kids.filter(Boolean) as Node[]));
  }
  private right() {
    const G = this.on.fight(), C = this.C, now: Kid[] = [], line = (pic: Node, a: string, b: string, t: string) => h('div', 'now1', pic, h('div', '', h('strong', '', a), h('small', '', b)), h('b', '', t)), sign = (s: Sign) => h('i', 'lit1', glyph(s));
    if (C.dish) now.push(line(good(`dish.${C.dish.id}`), DISH_TEXT[C.dish.id][0], effects(C.dish.id, G).join(', '), clock(C.dish.secs))); if (G.story.meal && MEALS[G.story.meal]) now.push(line(larder(G.story.meal), TOWN_TEXT.table[G.story.meal][0], TOWN_TEXT.table[G.story.meal][1], '')); if (C.grace) now.push(line(sign('candle'), WILD_TEXT.candle[C.grace.id], '', clock(C.grace.secs))); if (C.wish) now.push(line(sign('coin'), WILD_TEXT.wish, '', ''));
    const key = TEXT.keys.eat, row = (d: DishId) => { const D = DISHES[d], q = C.next === d, n = h('strong', '', DISH_TEXT[d][0]); n.style.color = TONE[D.rare]; return h('div', 'meal1', goodCell(`dish.${d}`, D.rare, C.food[d]), h('div', '', n, h('small', '', effects(d, G).join(', ')), h('small', 'soft', T.mins(D.mins))), h('div', 'do1', button(T.eat, () => this.eat(d), { cls: 'small', quiet: true }), q ? h('p', 'done', glyph('star'), T.quick(key)) : button(T.setQuick(key), () => { C.quick = d; this.on.sound('press', 0.3); this.on.changed(); this.right(); }, { cls: 'small flat', quiet: true }))); };
    this.pot.replaceChildren(h('h2', 'mid', T.food), rule('vee'), ...(C.meals.length ? [h('div', 'scroll', ...[...C.meals].reverse().map(row))] : [h('p', 'soft mid pickone', G.story.done.has('pan') ? T.noFood : T.noPan)]), h('div', 'grow'), ...(now.length ? [heading(T.active), ...(now as Node[])] : []), h('p', 'soft mid', KITCHEN_TEXT.line));
  }
  private eat(d: DishId) { if (!this.on.fight().dine(d)) { this.on.sound('denied', 0.4); return; } this.on.sound('eat', 0.7); this.on.changed(); this.right(); }
  key(c: string): boolean { const d = c === 'ArrowDown' ? 1 : c === 'ArrowUp' ? -1 : 0; if (d) { this.pick(TRADES[(TRADES.indexOf(this.at) + d + 4) % 4]!); return true; } if (c === 'KeyF' || c === 'Digit2') { const n = this.C.next; if (n) this.eat(n); return true; } return false; }
}
