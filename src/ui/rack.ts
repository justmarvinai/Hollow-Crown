/** Hob's rack in the practice yard: every kind of weapon your class can use, and all nine abilities, to try on straw */
import { ABILITIES, choices, SKILL_KEYS, type AbilityId } from '../content/abilities';
import { ARM_IDS, ARMS, type ArmId } from '../content/arms';
import { WEAPONS } from '../content/items';
import { TEXT } from '../content/text';
import { ABILITY_TEXT, ARM_TEXT, HEAVY_TOO, LIGHT_TOO, YARD_TEXT as T } from '../content/text/skills';
import type { Fight } from '../sim/fight';
import { tile } from './art';
import { cell, icon } from './icons';

export type RackOn = { fight: () => Fight; borrow: (o: { base?: string; keys?: Partial<Record<'q' | 'e' | 'r', AbilityId>> } | null) => void; sound: (n: string, v?: number, r?: number) => void; done: () => void };
type Kid = Node | string | null | undefined | false;
const h = (tag: string, cls = '', ...kids: Kid[]) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e; };
/** the plainest one of each kind hangs here */
const PLAIN = (a: ArmId) => Object.keys(WEAPONS).find((b) => WEAPONS[b]!.arm === a)!;

export class RackPage {
  private tells = h('div', 'tells'); private list = h('div', 'hooks'); private nine = h('div', 'nine'); private back = h('div', 'rowb');
  constructor(private on: RackOn) {}
  open(): HTMLElement[] { this.fill(); this.arm(this.on.fight().hero.armId); return [h('div', 'panel hung', h('h2', '', T.title), h('p', 'soft mid', T.line), h('div', 'rule'), h('h3', '', T.weapons), this.list, h('h3', '', T.skills), h('p', 'soft', T.skillsLine), this.nine, h('div', 'grow'), this.back), h('div', 'panel hung', this.tells)]; }
  private fill() {
    const f = this.on.fight(), H = f.hero, own = WEAPONS[f.gear.worn.weapon!.base]!.arm; this.list.style.setProperty('--n', String(ARM_IDS.filter((a) => ARMS[a].cls.includes(H.cls)).length)); this.list.replaceChildren(...ARM_IDS.filter((a) => ARMS[a].cls.includes(H.cls)).map((a) => { const base = a === own ? f.gear.worn.weapon!.base : PLAIN(a), e = cell(null) as HTMLButtonElement; e.append(icon(base)); if (a === H.armId) e.classList.add('pin'); e.onpointerenter = () => { this.on.sound('tick', 0.16, 1.2); this.arm(a); }; e.onpointerleave = () => this.arm(this.on.fight().hero.armId); e.onclick = () => { if (a === this.on.fight().hero.armId) return; this.on.sound('wear', 0.6); this.on.borrow({ base }); this.fill(); this.arm(a); }; return h('div', 'peg' + (a === H.armId ? ' on' : ''), e, h('span', '', ARM_TEXT[a].name), a === own && h('small', '', T.own)); }));
    this.nine.replaceChildren(...SKILL_KEYS.map((k) => h('div', 'krow', h('b', 'cap', TEXT.keys[k]), ...choices(H.cls, k).map((a) => { const on = H.keys[k] === a, b = h('button', 'pick' + (on ? ' on' : ''), h('span', 'tile' + (on ? ' ready' : ''), h('u')), h('span', '', ABILITY_TEXT[a][0])) as HTMLButtonElement; b.type = 'button'; b.querySelector('u')!.setAttribute('style', tile(H.cls, a)); b.onpointerenter = () => { this.on.sound('tick', 0.16, 1.2); this.skill(a); }; b.onpointerleave = () => this.arm(this.on.fight().hero.armId); b.onclick = () => { if (on) return; this.on.sound('press', 0.5); this.on.borrow({ keys: { [k]: a } }); this.fill(); }; return b; }))));
    const go = h('button', 'b first', T.done) as HTMLButtonElement, no = h('button', 'b', T.yours) as HTMLButtonElement; go.onclick = () => this.on.done(); no.disabled = !f.loan; no.onclick = () => { this.on.sound('wear', 0.45, 0.85); this.on.borrow(null); this.fill(); this.arm(this.on.fight().hero.armId); }; this.back.replaceChildren(go, no);
  }
  private line(t: string, name: string, what: string, more = '') { const e = h('div', 'skill', h('div', 'tile', h('u')), h('div', '', h('strong', '', name), h('p', '', what), more && h('p', 'soft', more))); e.querySelector('u')!.setAttribute('style', t); return e; }
  private arm(a: ArmId) { const c = this.on.fight().hero.cls, X = ARM_TEXT[a]; this.tells.replaceChildren(h('h2', '', X.name), h('div', 'rule'), this.line(tile(c, `light.${a}`), TEXT.controls[2]![0], X.light, LIGHT_TOO[c](a)), this.line(tile(c, `heavy.${a}`), X.heavy[0], X.heavy[1], HEAVY_TOO[c](a)), h('div', 'grow'), h('p', 'soft', T.note)); }
  private skill(a: AbilityId) { const c = ABILITIES[a].cls, X = ABILITY_TEXT[a]; this.tells.replaceChildren(h('h2', '', X[0]), h('div', 'rule'), this.line(tile(c, a), TEXT.keys[ABILITIES[a].key], X[1]), h('div', 'grow'), h('p', 'soft', T.note)); }
}
