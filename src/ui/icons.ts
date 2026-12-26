/** Pictures of things. The sheet is made by tools/assets/icons.py, eight in a row, in this order. */
import { CHARMS, KINDS, WEAPONS, type Rarity, type SetId } from '../content/items';
import { DISH_IDS, MAT_IDS, MATS, type DishId, type MatId, type ToolId } from '../content/trades';
import { MET_FOLK, MET_KINDS } from '../content/met';
import type { Item } from '../sim/gear';
import { sky } from './art';

const SETS: SetId[] = ['warden', 'cantor', 'reaver', 'harrier', 'tithe', 'carter', 'gleaner', 'verderer', 'beater', 'bluebell'], PIECES = KINDS.filter((k) => k !== 'weapon' && k !== 'charm');
const ORDER = [...SETS.flatMap((s) => PIECES.map((p) => `${s}.${p}`)), ...Object.keys(WEAPONS), ...Object.keys(CHARMS), 'sack', 'coins'], AT = new Map(ORDER.map((n, i) => [n, i])), ROWS = Math.ceil(ORDER.length / 8);
export const icon = (base: string) => { const i = AT.get(base) ?? 0, e = document.createElement('i'); e.className = 'icon'; e.style.cssText = `background-image:${sky('items')};background-size:800% ${ROWS * 100}%;background-position:${((i % 8) / 7) * 100}% ${(Math.floor(i / 8) / (ROWS - 1)) * 100}%`; return e; };
/** what is gathered and cooked, the four tools, a paper and a straw doll: tools/assets/goods.py, in this order */
const GOODS = [...MAT_IDS, ...DISH_IDS.map((d) => `dish.${d}`), 'pick', 'axe', 'sickle', 'rod', 'paper', 'doll'], GOOD_AT = new Map<string, number>(GOODS.map((n, i) => [n, i])), GOOD_ROWS = Math.ceil(GOODS.length / 8);
export type Good = MatId | `dish.${DishId}` | ToolId | 'paper' | 'doll';
/** column and row on the sheet, for whoever draws it on a canvas */
export const goodAt = (n: Good): [number, number] => { const i = GOOD_AT.get(n) ?? 0; return [i % 8, Math.floor(i / 8)]; };
export const good = (n: Good) => { const [x, y] = goodAt(n), e = document.createElement('i'); e.className = 'icon'; e.style.cssText = `background-image:${sky('goods')};background-size:800% ${GOOD_ROWS * 100}%;background-position:${(x / 7) * 100}% ${(y / (GOOD_ROWS - 1)) * 100}%`; return e; };
/** the same in a frame, with how many there are */
export const goodCell = (n: Good, rare: Rarity, many?: number, tag: 'button' | 'div' = 'div') => { const e = document.createElement(tag); e.className = `cell${many === 0 ? ' gone' : ''}`; if (tag === 'button') (e as HTMLButtonElement).type = 'button'; e.dataset.r = String(rare); e.append(document.createElement('u'), good(n), document.createElement('q')); if (many) { const b = document.createElement('b'); b.className = 'many'; b.textContent = String(many); e.append(b); } return e; };
export const matCell = (m: MatId, many?: number) => goodCell(m, MATS[m].tone, many);
/** portraits of everybody in the journal: tools/met.mjs, then tools/assets/thumbs.py, seven in a row, in this order */
const MET = [...MET_KINDS, ...MET_FOLK] as string[], MET_ROWS = Math.ceil(MET.length / 7);
export const portrait = (who: string) => { const i = Math.max(0, MET.indexOf(who)), e = document.createElement('i'); e.className = 'face1'; e.style.cssText = `background-image:${sky('met')};background-size:700% ${MET_ROWS * 100}%;background-position:${((i % 7) / 6) * 100}% ${(Math.floor(i / 7) / (MET_ROWS - 1)) * 100}%`; return e; };
export type Mark = 'up' | 'down' | 'lock' | 'junk' | 'new';
const MARK: Record<Mark, number> = { up: 0, down: 1, lock: 2, junk: 3, new: 4 };
export const mark = (m: Mark, cls = '') => { const e = document.createElement('s'); e.className = `mark ${m} ${cls}`; e.style.cssText = `background-image:${sky('marks')};background-position-x:${(MARK[m] / 4) * 100}%`; return e; };
/** how far it has been tempered, on a small plate. From ten on it shines */
export const plus = (n: number) => { const u = document.createElement('em'); u.className = `ups${n >= 20 ? ' full' : n >= 10 ? ' far' : ''}`; u.textContent = `+${n}`; return u; };
/** a thing in its frame, or an empty one */
export function cell(i: Item | null | undefined, tag: 'button' | 'div' = 'button'): HTMLElement { const e = document.createElement(tag); e.className = 'cell'; if (tag === 'button') (e as HTMLButtonElement).type = 'button'; e.append(document.createElement('u')); if (i) { e.dataset.r = String(i.rare); e.append(icon(i.base), document.createElement('q')); if (i.up) e.append(plus(i.up)); if (i.lock) e.append(mark('lock')); if (i.junk) { e.classList.add('junk'); e.append(mark('junk')); } } return e; }
/** the sign of a rarity, so that nobody has to tell them apart by colour: a dash, a square, a diamond, a cross of diamonds, a crown */
export function sign(c: CanvasRenderingContext2D, r: Rarity, x: number, y: number, s: number) {
  const poly = (P: number[][]) => { P.forEach(([a, b], i) => (i ? c.lineTo(x + a! * s, y + b! * s) : c.moveTo(x + a! * s, y + b! * s))); c.closePath(); }; c.beginPath();
  if (r === 0) poly([[-0.42, -0.14], [0.42, -0.14], [0.42, 0.14], [-0.42, 0.14]]); else if (r === 1) poly([[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]]); else if (r === 2) poly([[0, -0.52], [0.52, 0], [0, 0.52], [-0.52, 0]]);
  else if (r === 3) poly([[0, -0.6], [0.17, -0.17], [0.6, 0], [0.17, 0.17], [0, 0.6], [-0.17, 0.17], [-0.6, 0], [-0.17, -0.17]]); else poly([[-0.6, 0.44], [-0.62, -0.34], [-0.3, 0], [0, -0.56], [0.3, 0], [0.62, -0.34], [0.6, 0.44]]); c.fill();
}
