/** What hangs on the board on the square, and what there is to eat at The Spare Horse: three cards each. */
import { JOBS, MEALS, type Job, type MealId } from '../content/town';
import { TEXT } from '../content/text';
import { ITEMS } from '../content/text/items';
import { TOWN_TEXT as T } from '../content/text/town';
import type { Fight } from '../sim/fight';
import { show } from '../sim/gear';
import type { PlaceId } from '../sim/field';
import { Story } from '../sim/story';
import { sky } from './art';
import { icon } from './icons';
import { button, h, rule, type Kid } from './kit';
import { glyph, type Sign } from './signs';

export type TownOn = { fight: () => Fight; sound: (n: string, v?: number, r?: number) => void; close: () => void; /** money or progress changed: write it down */ changed: () => void };
const N = T.notices, place = (p: string) => TEXT.place[p as PlaceId][0], kind = (k: string) => N.kind[k]![0];
/** [headline, a line from the clerk, what to do] */
export const jobText = (j: Job): [string, string, string] => [...(j.k === 'kind' ? N.kind[j.kind]! : j.k === 'chests' ? N.chests : j.k === 'elite' ? N.elite : [place(j.place), N.packs[j.id] ?? N.pack(place(j.place))[1]]), N.what(j, place, kind)] as [string, string, string];
export const jobSign = (j: Job): Sign => (j.k === 'chests' ? 'chain' : j.k === 'elite' ? 'skull' : j.k === 'pack' ? 'gate' : j.kind === 'harvester' ? 'ear' : j.kind === 'birdscarer' ? 'target' : 'shield');
/** a filled bar with a number under it */
export const gauge = (n: number, most: number, line = N.left(n, most)) => { const e = h('div', 'tally', h('div', 'xpb', h('i')), h('span', '', line)); (e.querySelector('i') as HTMLElement).style.width = `${(n / most) * 100}%`; return e; };
/** money and experience as two small plates */
export const pays = (coins: number, xp: number) => h('div', 'pays', coins > 0 && h('span', 'chip', icon('coins'), h('b', '', String(coins))), xp > 0 && h('span', 'chip', glyph('star'), h('b', '', T.quest.xp(xp))));
/** one of the pictures made for the town: three meals and a heap of scrap */
export const larder = (n: MealId | 'scrap') => { const e = h('i', 'icon larder'), i = ['soup', 'beef', 'tart', 'scrap'].indexOf(n); e.style.cssText = `background-image:${sky('larder')};background-size:400% 100%;background-position-x:${(i / 3) * 100}%`; return e; };

export class TownPage {
  private root: HTMLElement | null = null; private what: 'board' | 'table' = 'board'; private acts: (() => void)[] = [];
  constructor(private on: TownOn) {}
  open(what: 'board' | 'table'): HTMLElement[] { this.what = what; this.root = h('div', what === 'table' ? 'trio meals' : 'trio jobs'); this.fill(); return [this.root]; }
  private fill() { const b = this.what === 'board'; this.acts = []; this.root!.replaceChildren(h('header', '', h('h1', '', b ? N.title : T.table.title), rule('knot'), h('p', 'soft', b ? N.line : T.table.line)), h('div', 'three', ...(b ? this.jobs() : this.meals())), h('footer', '', button(N.close, this.on.close, { key: 'Esc', cls: 'first' }))); }
  private card(cls: string, act: () => void, ...kids: Kid[]) { const e = h('div', `panel ${cls}`, ...kids); this.acts.push(act); return e; }
  private jobs() {
    const G = this.on.fight(), B = G.story.board!; return B.list.map((b, i) => {
      const J = JOBS[b.i]!.job, most = Story.most(J), [name, line, what] = jobText(J), pay = G.story.jobPay(b.i, G.round), ready = b.n >= most && !b.paid, take = () => { if (!ready || !G.collect(i)) { this.on.sound('denied', 0.4); return; } this.on.sound('coin', 0.7); this.on.sound('finish', 0.35, 1.2); this.on.changed(); this.fill(); };
      return this.card(`notice${ready ? ' ready' : b.paid ? ' paid' : ''}`, take, h('span', 'badge', glyph(jobSign(J))), h('h2', '', name), rule('vee'), h('p', 'quote', line), h('div', 'grow'), h('p', 'task', what), gauge(Math.min(b.n, most), most), pays(pay.coins, pay.xp), b.paid ? h('p', 'done', glyph('star'), N.taken) : button(N.take, take, { cls: ready ? 'on' : '', off: !ready, quiet: true, key: String(i + 1) }));
    });
  }
  private meals() {
    const G = this.on.fight(), S = G.story, X = T.table; return (Object.keys(MEALS) as MealId[]).map((m, i) => {
      const [stat, a, per] = MEALS[m].gives, cost = S.mealCost(m), had = S.meal === m, poor = G.gear.coins < cost, eat = () => { if (had || poor) { this.on.sound('denied', 0.4); return; } G.deed(['eat', m]); this.on.sound('eat', 0.7); if (cost) this.on.sound('coin', 0.5); this.on.changed(); this.fill(); };
      return this.card(`meal${had ? ' had' : ''}`, eat, larder(m), h('h2', '', X[m][0]), rule('vee'), h('p', 'big up', `${show(stat, Math.round(a + per * (G.grow.lvl - 1)))} ${ITEMS.stat[stat]}`), h('p', 'quote', X[m][1]), h('div', 'grow'), had ? h('p', 'done', glyph('star'), X.eaten) : button(cost ? T.quest.coins(cost) : X.free, eat, { cls: poor ? '' : 'on', off: poor, quiet: true, key: String(i + 1) }), poor && !had && h('p', 'warn', T.poor));
    });
  }
  key(c: string): boolean { const n = /^(?:Digit|Numpad)([1-3])$/.exec(c); if (n) { this.acts[+n[1]! - 1]?.(); return true; } if (c === 'KeyF' && this.what === 'board') { const L = this.on.fight().story.board!.list, i = L.findIndex((b) => !b.paid && b.n >= Story.most(JOBS[b.i]!.job)); if (i >= 0) this.acts[i]!(); return true; } return false; }
}
