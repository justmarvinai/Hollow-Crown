/** Pictures of faces, hair and beards, and dots of colour: the creation page and Nell's shop both use them. */
import type { Look } from '../content/look';
import { TEXT } from '../content/text';
import { h } from './kit';

const T = TEXT.create;
/** pictures to choose from. The sheet is made by tools/heads.mjs: six faces, then hair, then beards */
export function heads(k: 'face' | 'hair' | 'beard', list: number[], L: Look, pick: (o: Partial<Look>) => void) {
  return h('div', 'heads', ...list.map((v) => { const none = v === 0 && k !== 'face', i = k === 'face' ? L.body * 3 + v : k === 'hair' ? 5 + v : 15 + v, b = h('button', 'head' + (L[k] === v ? ' on' : ''), none ? h('em', '', T.none) : h('span')) as HTMLButtonElement; b.type = 'button'; b.dataset.k = k + v; b.title = `${T[k]} ${k === 'face' ? v + 1 : v}`; if (!none) (b.firstChild as HTMLElement).style.backgroundPosition = `${((i % 7) / 6) * 100}% ${(Math.floor(i / 7) / 2) * 100}%`; b.onclick = () => pick({ [k]: v }); return b; }));
}
export function dots(k: 'skin' | 'hue' | 'cloth', C: string[], L: Look, pick: (o: Partial<Look>) => void) { return h('div', 'dots', ...C.map((c, i) => { const b = h('button', 'dot' + (L[k] === i ? ' on' : '')) as HTMLButtonElement; b.type = 'button'; b.dataset.k = k + i; b.title = `${T[k]} ${i + 1}`; b.style.setProperty('--c', c); b.onclick = () => pick({ [k]: i }); return b; })); }
const n = (c: number) => Array.from({ length: c }, (_, i) => i);
/** in the order they are shown: the two from the model sheets first, nothing last */
export const HAIR_ORDER = (all: number) => [9, 10, ...n(all).slice(1, 9), 0], BEARD_ORDER = (all: number) => [...n(all).slice(1), 0], FACE_ORDER = n;
