/** Nell's shop: other hair, another beard, other cloth. Nothing is paid for until you say so. */
import { BEARDS, CLOTHS, HAIRS, HUES, type Look } from '../content/look';
import { DYE } from '../content/town';
import { TEXT } from '../content/text';
import { TOWN_TEXT } from '../content/text/town';
import { button, h, heading, rule, tabs, type Kid } from './kit';
import { BEARD_ORDER, dots, HAIR_ORDER, heads } from './looks';

const T = TEXT.create, D = TOWN_TEXT.dye;
export type DyeOn = { look: () => Look; /** how it would look. null = as you are */ show: (l: Look | null) => void; coins: () => number; sound: (n: string, v?: number, r?: number) => void; pay: (l: Look) => void };
export class DyePage {
  private L!: Look; private left!: HTMLElement; private right!: HTMLElement; private part: 'hair' | 'beard' = 'hair';
  constructor(private on: DyeOn) {}
  open(stand: HTMLElement): HTMLElement[] { this.L = { ...this.on.look(), helm: false }; this.left = h('div', 'panel tiltl looks'); this.right = h('div', 'panel tiltr looks'); this.fill(); this.on.show(this.L); return [this.left, stand, this.right]; }
  private get same() { const a = this.L, b = this.on.look(); return a.hair === b.hair && a.beard === b.beard && a.hue === b.hue && a.cloth === b.cloth; }
  private fill() {
    const L = this.L, pick = (o: Partial<Look>) => { Object.assign(L, o); this.on.sound('tick', 0.35); this.on.show(L); this.fill(); }, poor = this.on.coins() < DYE, k: Kid[] = [tabs([{ id: 'hair', t: T.hair, sign: 'hair' }, { id: 'beard', t: T.beard, sign: 'beard' }] as const, this.part, (p) => { this.part = p; this.fill(); }, { cls: 'icons', step: false }), this.part === 'hair' ? heads('hair', HAIR_ORDER(HAIRS), L, pick) : heads('beard', BEARD_ORDER(BEARDS), L, pick)];
    this.left.replaceChildren(...(k as Node[])); this.right.replaceChildren(h('h1', '', D.title), h('p', 'mid soft', D.line), rule('vee'), heading(T.hue), dots('hue', HUES, L, pick), heading(T.cloth), dots('cloth', CLOTHS, L, pick), h('div', 'grow'), button(poor ? TOWN_TEXT.poor : D.done(DYE), () => this.pay(), { cls: poor || this.same ? '' : 'on', off: poor || this.same, key: TEXT.keys.use, quiet: true }));
  }
  private pay() { if (this.same || this.on.coins() < DYE) { this.on.sound('denied', 0.4); return; } const { hair, beard, hue, cloth } = this.L; this.on.pay({ ...this.on.look(), hair, beard, hue, cloth }); this.fill(); }
  shut() { this.on.show(null); }
  key(c: string): boolean { if (c === 'KeyF') { this.pay(); return true; } return false; }
}
