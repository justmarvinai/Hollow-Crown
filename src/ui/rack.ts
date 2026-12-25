/** Hob's rack in the practice yard: every kind of weapon your class can use, and all nine abilities, to try on straw */
import { ABILITIES, choices, SKILL_KEYS, type AbilityId } from '../content/abilities';
import { ARM_IDS, ARMS, type ArmId } from '../content/arms';
import { WEAPONS } from '../content/items';
import { TEXT } from '../content/text';
import { ABILITY_TEXT, ARM_TEXT, HEAVY_TOO, LIGHT_TOO, YARD_TEXT as T } from '../content/text/skills';
import type { Fight } from '../sim/fight';
import { tile } from './art';
import { cell, icon } from './icons';
import { button, cap, h, heading, rule, swap } from './kit';

export type RackOn = { fight: () => Fight; borrow: (o: { base?: string; keys?: Partial<Record<'q' | 'e' | 'r', AbilityId>> } | null) => void; sound: (n: string, v?: number, r?: number) => void; done: () => void };
/** the plainest one of each kind hangs here */
const PLAIN = (a: ArmId) => Object.keys(WEAPONS).find((b) => WEAPONS[b]!.arm === a)!;

export class RackPage {
  private tells = h('div', 'tells'); private list = h('div', 'hooks'); private nine = h('div', 'nine'); private back = h('div', 'rowb');
  constructor(private on: RackOn) {}
  open(hero: HTMLElement): HTMLElement[] { this.fill(); this.arm(this.on.fight().hero.armId); return [h('div', 'panel hung tiltl', h('h1', '', T.title), h('p', 'gilt mid', T.line), rule('vee'), heading(T.weapons), this.list, heading(T.skills), h('p', 'soft', T.skillsLine), this.nine), hero, h('div', 'panel hung tiltr', this.tells, this.back)]; }
  private fill() {
    const f = this.on.fight(), H = f.hero, own = WEAPONS[f.gear.worn.weapon!.base]!.arm; const many = ARM_IDS.filter((a) => ARMS[a].cls.includes(H.cls)).length; this.list.style.setProperty('--n', String(many)); this.list.classList.toggle('many', many > 6); this.list.replaceChildren(...ARM_IDS.filter((a) => ARMS[a].cls.includes(H.cls)).map((a) => { const base = a === own ? f.gear.worn.weapon!.base : PLAIN(a), e = cell(null) as HTMLButtonElement; e.append(icon(base)); if (a === H.armId) e.classList.add('pin'); e.onpointerenter = () => { this.on.sound('tick', 0.16, 1.2); this.arm(a); }; e.onpointerleave = () => this.arm(this.on.fight().hero.armId); e.onclick = () => { if (a === this.on.fight().hero.armId) return; this.on.sound('wear', 0.6); this.on.borrow({ base }); this.fill(); this.arm(a); }; return h('div', 'peg' + (a === H.armId ? ' on' : ''), e, h('span', '', ARM_TEXT[a].name), a === own && h('small', '', T.own)); }));
    this.nine.replaceChildren(...SKILL_KEYS.map((k) => h('div', 'krow', cap(TEXT.keys[k]), ...choices(H.cls, k).map((a) => { const on = H.keys[k] === a, b = h('button', 'pick' + (on ? ' on' : ''), h('span', 'tile' + (on ? ' ready' : ''), h('i'), h('u')), h('span', '', ABILITY_TEXT[a][0])) as HTMLButtonElement; b.type = 'button'; b.querySelector('u')!.setAttribute('style', tile(H.cls, a)); b.onpointerenter = () => { this.on.sound('tick', 0.16, 1.2); this.skill(a); }; b.onpointerleave = () => this.arm(this.on.fight().hero.armId); b.onclick = () => { if (on) return; this.on.sound('press', 0.5); this.on.borrow({ keys: { [k]: a } }); this.fill(); }; return b; }))));
    this.back.replaceChildren(button(T.done, () => this.on.done(), { cls: 'on first', quiet: true }), button(T.yours, () => { this.on.sound('wear', 0.45, 0.85); this.on.borrow(null); this.fill(); this.arm(this.on.fight().hero.armId); }, { off: !f.loan, quiet: true }));
  }
  private line(t: string, name: string, what: string, more = '') { const e = h('div', 'skill', h('div', 'tile', h('i'), h('u')), h('div', '', h('strong', '', name), h('p', '', what), more && h('p', 'soft', more))); e.querySelector('u')!.setAttribute('style', t); return e; }
  private arm(a: ArmId) { const c = this.on.fight().hero.cls, X = ARM_TEXT[a]; swap(this.tells, h('h2', '', X.name), rule('vee'), this.line(tile(c, `light.${a}`), TEXT.controls[2]![0], X.light, LIGHT_TOO[c](a)), this.line(tile(c, `heavy.${a}`), X.heavy[0], X.heavy[1], HEAVY_TOO[c](a)), h('div', 'grow'), h('p', 'soft', T.note)); }
  private skill(a: AbilityId) { const c = ABILITIES[a].cls, X = ABILITY_TEXT[a]; swap(this.tells, h('h2', '', X[0]), rule('vee'), this.line(tile(c, a), TEXT.keys[ABILITIES[a].key], X[1]), h('div', 'grow'), h('p', 'soft', T.note)); }
}
