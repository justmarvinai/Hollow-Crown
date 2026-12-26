/** Papers picked up in the open, the way they lie in your hand: letters and lists, and drawings of a place where somebody dug. */
import { LANDS, LAND_IDS, type LandId } from '../sim/field';
import { PAGES_TEXT, WILD_TEXT } from '../content/text/wild';
import type { Craft } from '../sim/craft';
import { picture } from './art';
import { h } from './kit';

export type PaperId = string;
/** where a letter or a drawing was found: every number is used once in the whole region */
const homeOf = (id: string): LandId => { const n = id.replace('draw', 'dig'); return LAND_IDS.find((l) => LANDS[l].nooks?.some((q) => q.id === n)) ?? 'kingsacre'; }, key = (id: string) => `${homeOf(id)}:${id}`;
const SVG = 'http://www.w3.org/2000/svg';
/** what somebody has found so far: letters first, then drawings */
export const papersOf = (C: Craft) => { const has = (id: string) => C.found.has(key(id)); return { pages: Object.keys(PAGES_TEXT).filter(has), drawings: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `draw${n}`).filter(has), dug: (id: string) => has(id.replace('draw', 'dig')) }; };
/** half a dozen lines of ink round the spot, cut out of the painted map */
function drawing(id: string) {
  const at = homeOf(id), L = LANDS[at], n = L.nooks!.find((q) => q.id === id.replace('draw', 'dig'))!, M = L.map, W = 26, H = 19, k = +id.slice(4), ox = [0.36, 0.64, 0.42, 0.6][(k - 1) % 4]!, oz = [0.6, 0.42, 0.38, 0.62][(k - 1) % 4]!, x0 = Math.min(M.x1 - W, Math.max(M.x0, n.x - W * ox)), z0 = Math.min(M.z1 - H, Math.max(M.z0, n.z - H * oz)), c = document.createElement('canvas'), art = picture(at === 'kingsacre' ? 'map' : `map_${at}`), s = art.width / (M.x1 - M.x0); c.width = 780; c.height = 570; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(art, (x0 - M.x0) * s, (z0 - M.z0) * s, W * s, H * s, 0, 0, c.width, c.height);
  const e = document.createElementNS(SVG, 'svg'), px = ((n.x - x0) / W) * 100, py = ((n.z - z0) / H) * 100; e.setAttribute('viewBox', '0 0 100 73'); e.innerHTML = `<g transform="translate(${px} ${py * 0.73}) rotate(${k * 13 - 30})"><path d="M-4.4 -3.8C-1.6 -1.7 1.4 1.2 4.3 4.1M4.1 -4.2C1.5 -1.2 -1.4 1.5 -4 3.7"/></g>`; return h('div', 'sketch', c, e as unknown as HTMLElement);
}
export function paper(id: PaperId): HTMLElement { if (id.startsWith('draw')) return h('div', 'leafy drawn', drawing(id)); const P = PAGES_TEXT[id]!; return h('div', 'leafy', h('h2', '', P.title), ...P.text.map((t) => h('p', '', t)), P.by ? h('p', 'by', P.by) : null); }
export const paperName = (id: PaperId) => (id.startsWith('draw') ? `${WILD_TEXT.drawing}` : PAGES_TEXT[id]!.title);
