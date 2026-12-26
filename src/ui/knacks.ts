/** What somebody who came along has learned, and what they are there for. It stands where your own window stands on your page */
import { hyp } from '../sim/math';
import { KNACK_DUEL } from '../content/duel';
import { DUEL_TEXT, giftText } from '../content/text/duel';
import { KNACKS, knackPoints, knacksOf, type MateId, type Trick } from '../content/mates';
import { COMPANY_TEXT as T, KNACK_TEXT, ROLE_TEXT, TRICK_TEXT } from '../content/text/mates';
import type { Fellow } from '../sim/company';
import type { Fight } from '../sim/fight';
import { h, heading, rule, swap, inDuel } from './kit';
import { glyph, type Sign } from './signs';

export type KnacksOn = { fight: () => Fight; sound: (n: string, v?: number, r?: number) => void; changed: (w: MateId) => void };
const SIGN: Record<string, Sign> = {
  wide: 'ripple', minds: 'eye', another: 'skull', chorus: 'target', louder: 'horn', grudge: 'back', swallow: 'shield', cart: 'cart', pockets: 'coin', knees: 'up', debts: 'scroll', mule: 'weight',
  dose: 'drop', second: 'folk', salts: 'wind', floor: 'plus', starch: 'feather', lights: 'moon', ward: 'wall', bell: 'bell', bottle: 'mug', quick: 'up', linen: 'sun', dregs: 'glass',
  through: 'arrow', farther: 'far', telling: 'eye', next: 'pair', two: 'snare', barbs: 'thorn', carries: 'cloud', ash: 'flame', nimble: 'wind', skins: 'bag', hushed: 'moon', locks: 'keys',
};
export const TRICK_SIGN: Record<Trick, Sign> = { chop: 'axe', holler: 'horn', crossed: 'cross', tend: 'heart', apron: 'shield', slap: 'fist', drawn: 'arrow', loop: 'snare', pipe: 'whistle' };
export class KnackPage {
  private m!: Fellow; private left!: HTMLElement; private right!: HTMLElement; private card!: HTMLElement; private hot: string | null = null; private lit = ''; private cells = new Map<string, HTMLElement>();
  constructor(private on: KnacksOn) {}
  private get lvl() { return this.on.fight().grow.lvl; }
  /** nobody relearns anything while somebody is after you */
  private get busy() { const g = this.on.fight(), h = g.hero; return g.foes.some((f) => f.awake && hyp(f.x - h.x, f.z - h.z) < 30); }
  open(m: Fellow): [HTMLElement, HTMLElement] { this.m = m; this.hot = null; this.left = h('div', 'panel knacks tiltl'); this.right = h('div', 'panel calling tiltr'); this.fill(); return [this.left, this.right]; }
  private fill() {
    const m = this.m, n = m.points(this.lvl), all = knacksOf(m.who), next = Math.floor(this.lvl / 2) * 2 + 2, heads = [...m.def.roles.map((r) => ROLE_TEXT[r.id][0]), T.always]; this.cells.clear();
    this.left.replaceChildren(h('div', 'lvl', h('h1', '', T.knacks), h('span', `pts${n ? ' some' : ''}`, n ? T.points(n) : T.spent)), h('p', 'soft', knackPoints(this.lvl) >= 12 ? T.most : T.next(next)), h('div', 'rows3', ...[0, 1, 2].map((row) => h('div', `line3${row === 2 || row === m.role ? ' live' : ''}`, h('h3', '', h('span', '', heads[row])), ...all.filter((k) => k.row === row).map((k) => this.cell(k.id))))));
    const roles = m.def.roles.map((r, i) => { const [a, b, c] = ROLE_TEXT[r.id], e = h('button', `role${m.role === i ? ' on' : ''}`, h('span', 'badge2', glyph(TRICK_SIGN[r.does[0]!])), h('span', '', h('strong', '', a, h('em', '', b)), h('small', '', c))) as HTMLButtonElement; e.type = 'button'; e.onclick = () => this.become(i as 0 | 1); return e; });
    this.card = h('div', 'tells'); this.right.replaceChildren(h('h1', '', T.role), rule('vee'), h('div', 'roles', ...roles), this.card); this.tell();
  }
  private cell(id: string) {
    const m = this.m, why = m.may(id, this.lvl), k = KNACKS[id]!, e = h('button', `knack ${why}${this.lit === id ? ' lit' : ''}`, h('span', 'tile' + (why === 'have' ? ' ready' : ''), glyph(SIGN[id] ?? 'star')), h('span', '', KNACK_TEXT[id]![0])) as HTMLButtonElement; e.type = 'button'; e.dataset.at = String(k.at); this.cells.set(id, e);
    e.onpointerenter = () => { this.hot = id; this.on.sound('tick', 0.16, 1.2); this.tell(); }; e.onpointerleave = () => { if (this.hot === id) { this.hot = null; this.tell(); } }; e.onfocus = () => { this.hot = id; this.tell(); }; e.onclick = () => { this.hot = id; this.act(); }; return e;
  }
  /** below the roles: the knack under the pointer, or the moves that belong to this role */
  private tell() {
    const m = this.m, id = this.hot, line = (t: string, c = '') => h('p', c, t); if (!id) { swap(this.card, heading(T.trick), ...m.as.does.map((t) => h('div', 'trick', h('span', 'badge2', glyph(TRICK_SIGN[t])), h('div', '', h('strong', '', TRICK_TEXT[t][0]), h('p', '', TRICK_TEXT[t][1])))), h('div', 'grow'), line(T.calm, 'soft')); return; }
    const [n, d] = KNACK_TEXT[id]!, k = KNACKS[id]!, why = m.may(id, this.lvl), more = knacksOf(m.who).some((o) => o.row === k.row && o.at > k.at && m.knacks.has(o.id)); swap(this.card, h('h2', '', n), line(k.row === 2 ? T.always : ROLE_TEXT[m.def.roles[k.row]!.id][0], 'soft kind'), line(d, 'says'), inDuel(DUEL_TEXT.inDuel, giftText(KNACK_DUEL[id] ?? {})), h('div', 'grow'), k.row !== 2 && k.row !== m.role && line(T.idleRow, 'soft'), why === 'have' ? line(this.busy ? T.busy : more ? T.forgetMore : T.forget, 'set on') : line(why === 'before' ? T.before : why === 'points' ? T.no : T.learn, why === 'yes' ? 'do' : 'lose'));
  }
  private become(i: 0 | 1) { const m = this.m; if (m.role === i) return; if (this.busy) { this.on.sound('denied', 0.4); return; } m.role = i; this.on.sound('press', 0.5); this.on.sound('charged', 0.35); this.on.changed(m.who); this.fill(); }
  act() {
    const id = this.hot, m = this.m; if (!id) return; if (m.knacks.has(id)) { if (this.busy) { this.on.sound('denied', 0.4); return; } m.drop(id); this.on.sound('unpane', 0.5, 1.1); this.lit = ''; } else { if (!m.take(id, this.lvl)) { this.on.sound('denied', 0.4); return; } this.on.sound('pane', 0.8, 0.94 + 0.07 * KNACKS[id]!.at); this.lit = id; } this.on.changed(m.who); this.fill(); this.lit = '';
  }
  private go(dx: number, dy: number) { const L = knacksOf(this.m.who), c = this.hot ? KNACKS[this.hot]! : null, row = c ? (c.row + dx + 3) % 3 : 0, at = c ? (c.at + dy + 4) % 4 : 0; this.hot = L.find((k) => k.row === row && k.at === at)!.id; for (const [id, e] of this.cells) e.classList.toggle('at', id === this.hot); this.on.sound('tick', 0.2); this.tell(); }
  key(c: string): boolean { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[c]; if (d) { this.go(...d); return true; } if (c === 'KeyF') { this.act(); return true; } return false; }
}
