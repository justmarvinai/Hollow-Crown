/** The pan: what can be cooked, what goes in, and the moment to take it off the fire. The rules are in sim/craft.ts. */
import { TONE } from '../content/items';
import { DISH_IDS, DISHES, PAN, type DishId } from '../content/trades';
import { TEXT } from '../content/text';
import { ITEMS } from '../content/text/items';
import { DISH_TEXT, KITCHEN_TEXT as K, MAT_TEXT, TRADES_TEXT } from '../content/text/trades';
import { Craft } from '../sim/craft';
import type { Fight } from '../sim/fight';
import { show } from '../sim/gear';
import { good, goodCell } from './icons';
import { button, h, rule, swap, type Kid } from './kit';

/** what a dish does for whoever plays, one line each */
export const effects = (d: DishId, G: Fight) => Craft.gives(d, G.hero.cls, G.grow.lvl).map(([s, v]) => `${show(s, v)} ${ITEMS.stat[s]}`);
export type KitchenOn = { fight: () => Fight; sound: (n: string, v?: number, r?: number) => void; close: () => void; changed: () => void };
export class KitchenPage {
  private at: DishId = 'gudgeons'; private list!: HTMLElement; private side!: HTMLElement; private needle: HTMLElement | null = null; /** seconds on the fire, below 0 when nothing is */ private t = -1; private last = 0; private said: [string, string] | null = null; private live = 0;
  constructor(private on: KitchenOn) {}
  private get C() { return this.on.fight().craft; }
  private can(d: DishId) { return this.C.portions(d) > 0 && this.C.room(d) > 0; }
  open(): HTMLElement[] {
    this.t = -1; this.said = null; if (!this.can(this.at)) this.at = DISH_IDS.find((d) => this.can(d)) ?? this.at; this.list = h('div', 'panel dishes tiltl'); this.side = h('div', 'panel stove tiltr'); this.rows(); this.fill(false); const id = ++this.live, beat = () => { if (id !== this.live || !this.side.isConnected) { this.live++; return; } this.tick(); requestAnimationFrame(beat); }; this.last = performance.now(); setTimeout(() => requestAnimationFrame(beat));
    return [h('div', 'galley', this.list, this.side), h('footer', '', button(TEXT.chart.close, this.on.close, { key: 'Esc', cls: 'first' }))];
  }
  private rows() {
    const C = this.C; this.list.replaceChildren(h('h1', '', K.tab), rule('vee'), ...DISH_IDS.map((d) => {
      const D = DISHES[d], n = C.portions(d), b = h('button', `entry dish${d === this.at ? ' on' : ''}${n ? '' : ' far'}`, goodCell(`dish.${d}`, D.rare, C.food[d] ?? undefined), h('span', '', h('strong', '', DISH_TEXT[d][0]), h('small', '', effects(d, this.on.fight()).join(', '))), n > 0 && h('em', '', K.makes(n))) as HTMLButtonElement; b.type = 'button'; b.dataset.d = d; b.onclick = () => this.pick(d); return b;
    }));
  }
  private pick(d: DishId) { if (this.t >= 0 || d === this.at) return; this.at = d; this.said = null; this.on.sound('tick', 0.3); for (const b of this.list.querySelectorAll<HTMLElement>('.dish')) b.classList.toggle('on', b.dataset.d === d); this.fill(true); }
  private fill(fresh: boolean) {
    const C = this.C, d = this.at, D = DISHES[d], G = this.on.fight(), on = this.t >= 0, full = C.room(d) < 1, can = this.can(d), [a, b] = PAN.right, pic = h('div', `skillet${on ? ' hot' : ''}`, h('i', 'glowing'), good(`dish.${d}`), ...Array.from({ length: 5 }, (_, i) => { const e = h('i', 'steam'); e.style.setProperty('--n', String(i)); return e; })), kind = h('p', 'kind mid', `${ITEMS.rarity[D.rare]}. ${TRADES_TEXT.mins(D.mins)}`); kind.style.color = TONE[D.rare];
    this.needle = h('i', 'needle'); const zone = h('i', 'zone'), bar = h('div', 'heat', zone, this.needle); zone.style.left = `${(a / PAN.time) * 100}%`; zone.style.width = `${((b - a) / PAN.time) * 100}%`;
    const kids: Kid[] = [pic, h('h1', '', DISH_TEXT[d][0]), kind, h('p', 'quote mid', DISH_TEXT[d][1]), h('div', 'gives', ...effects(d, G).map((t) => h('p', '', t))), rule('vee'), h('div', 'needs two', ...D.needs.map(([m, n]) => h('div', C.count(m) < n ? 'need short' : 'need', good(m), h('span', '', MAT_TEXT[m][0]), h('b', '', `${C.count(m)} / ${n}`)))), h('div', 'grow'), this.said ? h('p', `mid said1 ${this.said[1]}`, this.said[0]) : h('p', 'mid soft', full ? K.full : D.needs.every(([m]) => C.known.has(m)) ? K.hint : K.unknown), bar, button(on ? K.stop : K.act, () => this.act(), { cls: on || can ? 'on' : '', off: !on && !can, key: 'F', quiet: true })];
    if (fresh) swap(this.side, ...kids); else this.side.replaceChildren(...(kids.filter(Boolean) as Node[]));
  }
  private tick() { const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (this.t < 0) return; this.t += dt; if (this.needle) this.needle.style.transform = `translateX(${Math.min(1, this.t / PAN.time) * 100}%)`; if (this.t >= PAN.time) this.off(); }
  /** into the pan, or out of it */
  act() { if (this.t >= 0) { if (this.t > 0.15) this.off(); return; } if (!this.can(this.at)) { this.on.sound('denied', 0.4); return; } this.t = 0; this.last = performance.now(); this.said = null; this.on.sound('sizzle', 0.7); this.fill(false); }
  private off() {
    const [a, b] = PAN.right, t = this.t, right = t >= a && t <= b; this.t = -1; const n = this.C.cook(this.at, right); if (!n) { this.fill(false); return; } this.said = [t > b ? K.burnt : n > 1 ? K.good : K.plain, t > b ? 'down' : n > 1 ? 'up' : '']; this.on.sound('served', n > 1 ? 0.9 : 0.5, n > 1 ? 1 : 0.84); this.on.changed(); this.rows(); this.fill(false); this.side.querySelector('.skillet')?.classList.add(right ? 'well' : 'out');
  }
  key(c: string, again: boolean): boolean { if (c === 'KeyF' || c === 'Space') { if (!again) this.act(); return true; } const d = c === 'ArrowDown' || c === 'KeyE' ? 1 : c === 'ArrowUp' || c === 'KeyQ' ? -1 : 0; if (d) { this.pick(DISH_IDS[(DISH_IDS.indexOf(this.at) + d + DISH_IDS.length) % DISH_IDS.length]!); return true; } return false; }
}
