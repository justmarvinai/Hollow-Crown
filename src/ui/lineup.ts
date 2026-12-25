/** Before a duel: who comes along, who stands in which row, and what can be seen of the one you are up against. The field behind it is alive, and people walk to their places in it. Words in content/text/duel.ts */
import type { Kind } from '../content/duel';
import type { MateId } from '../content/mates';
import { DUEL_TEXT as T, KIND_TEXT } from '../content/text/duel';
import { KIND_SIGN } from './duel';
import { button, h, rule, swap, toggle, voice } from './kit';
import { glyph } from './signs';

export type Who = 'you' | MateId;
/** somebody on this page. skills = their three, each with a picture, a name and what it does */
export type Person = { who: Who; name: string; mug: HTMLElement; kind: string; lvl: number; row: 0 | 1; here: boolean; /** hits from the back row as well */ far: boolean; skills: { pic: HTMLElement; name: string; cost: string; text: string }[]; news: number };
export type Against = { name: string; mug: HTMLElement; lvl: number; intro: string; weak: readonly Kind[]; note?: string; /** what you did in the fields, and what is still standing */ work?: [text: string, done: boolean][] };
export type LineHooks = { /** false = that can't be */ row: (w: Who) => boolean; bring: (w: MateId, on: boolean) => void; change: (w: Who) => void; start: () => void; away: () => void };

/** a face standing on its point, on the corner of a card */
export const lozenge = (mug: HTMLElement, cls = '') => h('div', `loz ${cls}`, mug);
/** how far a card leans, so that all of them look at the middle: -1 = far left, 1 = far right */
export const lean = (e: HTMLElement, i: number, n: number) => { e.style.setProperty('--t', String(n < 2 ? 0 : (i / (n - 1)) * 2 - 1)); return e; };

export class LineUp {
  root = h('div'); private on: LineHooks | null = null; private tip = h('p', 'say3'); private cards = h('div', 'cards3'); private list: Person[] = [];
  constructor() { this.root.id = 'lineup'; document.body.append(this.root); this.root.addEventListener('pointerover', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b && !b.contains(e.relatedTarget as Node)) voice.play('tick', 0.22); }); }
  get up() { return !!this.on; }
  open(title: string, foe: Against, people: Person[], on: LineHooks) {
    this.on = on; this.tip.textContent = ''; this.root.replaceChildren(h('div', 'dusk'), h('header', '', h('h1', '', title), rule('knot'), h('p', '', T.title)), this.cards, this.tip, h('footer', '', button(T.away, () => this.on?.away(), { key: 'Esc' }), h('i', 'grow'), button(T.start, () => this.on?.start(), { key: 'Space', cls: 'large on first' }))); this.against = foe; this.fill(people); this.root.classList.remove('bye'); this.root.classList.add('on');
  }
  private against!: Against;
  /** somebody moved, came or left */
  fill(people: Person[], still = false) {
    this.list = people; const n = people.length + 1; this.cards.classList.toggle('still', still); this.cards.replaceChildren(...people.map((p, i) => lean(this.card(p, i), i, n)), lean(this.foe(this.against), n - 1, n));
  }
  private card(p: Person, i: number): HTMLElement {
    const say = (t: string, text: string, cost = '') => { swap(this.tip, h('b', '', t), cost && h('span', 'gilt', cost), h('span', '', text)); }, three = h('div', 'three', ...p.skills.map((s) => { s.pic.onpointerenter = () => say(s.name, s.text, s.cost); s.pic.onpointerleave = () => (this.tip.textContent = ''); return s.pic; }));
    const row = toggle(p.row === 0, () => { if (!this.on?.row(p.who)) { voice.play('denied', 0.4); say(p.name, T.needFront); (row.querySelector('input') as HTMLInputElement).checked = p.row === 0; } }, T.rows), means = h('p', 'means3', p.here && (p.row ? (p.far ? T.reach : T.behind) : T.front));
    const e = h('div', `who3${p.here ? '' : ' away'}`, lozenge(p.mug), h('h2', '', p.name), h('p', 'job3', h('span', '', `${T.level(p.lvl)}. ${p.kind}`)), three, p.here ? row : h('p', 'stays', T.stays), means, h('div', 'acts3', button(T.change, () => this.on?.change(p.who), { cls: `small${p.news ? ' news3' : ''}` }), p.who !== 'you' && button(p.here ? T.stay : T.come, () => this.on?.bring(p.who as MateId, !p.here), { cls: 'small' }))); e.dataset.who = p.who; e.append(h('b', 'cap num3', String(i + 1))); return e;
  }
  private foe(f: Against): HTMLElement { return h('div', 'who3 foe3', lozenge(f.mug, 'red'), h('h2', '', f.name), h('p', 'job3', h('span', '', T.level(f.lvl))), h('p', 'intro3', f.intro), h('div', 'weak3', h('b', '', T.weakAt), ...f.weak.map((k) => h('span', k, glyph(KIND_SIGN[k]), KIND_TEXT[k]))), f.work && h('div', 'work3', ...f.work.map(([t, on]) => h('p', on ? 'on' : '', h('i', 'gem'), t))), f.note && h('p', 'intro3 gilt', f.note)); }
  /** true = that key was meant for this page */
  key(c: string): boolean {
    if (!this.on) return false; if (c === 'Escape') { voice.play('press'); this.on.away(); return true; } if (c === 'Space' || c === 'Enter') { voice.play('press'); this.on.start(); return true; } const n = /^Digit(\d)$/.exec(c), p = n && this.list[+n[1]! - 1]; if (p?.here) (this.cards.children[+n![1]! - 1]!.querySelector('.pill input') as HTMLInputElement).click(); return true;
  }
  close() { if (!this.on) return; this.on = null; this.root.classList.remove('on'); }
}
