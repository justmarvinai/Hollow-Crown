/** Pictures of things. The sheet is made by tools/assets/icons.py, eight in a row, in this order. */
import { CHARMS, KINDS, WEAPONS, type Rarity, type SetId } from '../content/items';
import type { Item } from '../sim/gear';
import { sky } from './art';

const SETS: SetId[] = ['warden', 'cantor', 'reaver', 'tithe', 'carter', 'gleaner'], PIECES = KINDS.filter((k) => k !== 'weapon' && k !== 'charm');
const ORDER = [...SETS.flatMap((s) => PIECES.map((p) => `${s}.${p}`)), ...Object.keys(WEAPONS), ...Object.keys(CHARMS), 'sack', 'coins'], AT = new Map(ORDER.map((n, i) => [n, i])), ROWS = Math.ceil(ORDER.length / 8);
export const icon = (base: string) => { const i = AT.get(base) ?? 0, e = document.createElement('i'); e.className = 'icon'; e.style.cssText = `background-image:${sky('items')};background-size:800% ${ROWS * 100}%;background-position:${((i % 8) / 7) * 100}% ${(Math.floor(i / 8) / (ROWS - 1)) * 100}%`; return e; };
/** the frame round a thing: 0 empty, 1 to 5 the rarities, 6 the one you point at */
export const frame = (n: number) => { const e = document.createElement('u'); e.style.cssText = `background-image:${sky('cells')};background-position-x:${(n / 6) * 100}%`; return e; };
export type Mark = 'up' | 'down' | 'lock' | 'junk' | 'new';
const MARK: Record<Mark, number> = { up: 0, down: 1, lock: 2, junk: 3, new: 4 };
export const mark = (m: Mark, cls = '') => { const e = document.createElement('s'); e.className = `mark ${m} ${cls}`; e.style.cssText = `background-image:${sky('marks')};background-position-x:${(MARK[m] / 4) * 100}%`; return e; };
/** a thing in its frame, or an empty one */
export function cell(i: Item | null | undefined, tag: 'button' | 'div' = 'button'): HTMLElement { const e = document.createElement(tag); e.className = 'cell'; if (tag === 'button') (e as HTMLButtonElement).type = 'button'; e.append(frame(i ? i.rare + 1 : 0)); if (i) { e.dataset.r = String(i.rare); e.append(icon(i.base)); if (i.lock) e.append(mark('lock')); if (i.junk) { e.classList.add('junk'); e.append(mark('junk')); } } return e; }
/** the sign of a rarity, so that nobody has to tell them apart by colour: a dash, a square, a diamond, a cross of diamonds, a crown */
export function sign(c: CanvasRenderingContext2D, r: Rarity, x: number, y: number, s: number) {
  const poly = (P: number[][]) => { P.forEach(([a, b], i) => (i ? c.lineTo(x + a! * s, y + b! * s) : c.moveTo(x + a! * s, y + b! * s))); c.closePath(); }; c.beginPath();
  if (r === 0) poly([[-0.42, -0.14], [0.42, -0.14], [0.42, 0.14], [-0.42, 0.14]]); else if (r === 1) poly([[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]]); else if (r === 2) poly([[0, -0.52], [0.52, 0], [0, 0.52], [-0.52, 0]]);
  else if (r === 3) poly([[0, -0.6], [0.17, -0.17], [0.6, 0], [0.17, 0.17], [0, 0.6], [-0.17, 0.17], [-0.6, 0], [-0.17, -0.17]]); else poly([[-0.6, 0.44], [-0.62, -0.34], [-0.3, 0], [0, -0.56], [0.3, 0], [0.62, -0.34], [0.6, 0.44]]); c.fill();
}
