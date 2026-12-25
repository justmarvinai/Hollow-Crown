/** The parts every page is put together from. How they look is in style.css, what they are cut from in cut.ts */
import { glyph, type Sign } from './signs';

export type Kid = Node | string | null | undefined | false;
export const h = (tag: string, cls = '', ...kids: Kid[]): HTMLElement => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e; };
/** every sound of the interface goes through here */
export const voice = { play: (_: string, _v = 0.35, _r = 1) => {} };
export const cap = (t: string, cls = '') => h('b', `cap ${cls}`, t);
export function button(t: string, f: () => void, o: { cls?: string; key?: string; sign?: Sign; off?: boolean; quiet?: boolean } = {}): HTMLButtonElement { const b = h('button', `b ${o.cls ?? ''}`, o.key && cap(o.key), o.sign && glyph(o.sign), h('span', '', t)) as HTMLButtonElement; b.type = 'button'; if (o.off) b.disabled = true; b.onclick = () => { if (!o.quiet) voice.play('press'); f(); }; return b; }
/** dividing lines: a V, a knot for headings, a plain bead */
export const rule = (k: 'vee' | 'knot' | 'bead' = 'vee') => h('div', `rule ${k}`, h('i'));
export const heading = (t: string, more?: Kid) => h('h3', '', h('span', '', t), more);
/** a line of light that leads from tab to tab */
export function tabs<T extends string>(list: readonly { id: T; t: string; sign?: Sign; key?: string; news?: boolean }[], on: T, pick: (id: T) => void, o: { cls?: string; step?: boolean } = {}): HTMLElement {
  const n = h('nav', `tabs ${o.cls ?? ''}`, o.step !== false && cap('Q', 'flag'), ...list.map((l) => { const b = h('button', `tab${l.id === on ? ' on' : ''}${l.news ? ' news' : ''}`, l.sign && glyph(l.sign), h('span', '', l.t), l.key && h('small', '', l.key)) as HTMLButtonElement; b.type = 'button'; b.dataset.id = l.id; b.onclick = () => { if (l.id !== on) { voice.play('press', 0.3); pick(l.id); } }; return b; }), o.step !== false && cap('E', 'flag'));
  const caps = n.querySelectorAll<HTMLElement>('.flag'); caps.forEach((c, i) => (c.onclick = () => { const at = list.findIndex((l) => l.id === on), to = list[(at + (i ? 1 : -1) + list.length) % list.length]!; voice.play('press', 0.3); pick(to.id); })); return n;
}
/** the neighbour of a tab, for Q and E */
export const beside = <T extends string>(list: readonly { id: T }[], on: T, d: number): T => list[(list.findIndex((l) => l.id === on) + d + list.length) % list.length]!.id;
export function slider(v: number, lo: number, hi: number, set: (v: number) => void, show = (x: number) => String(Math.round(x * 100)), step = 0.05): HTMLElement {
  const i = h('input') as HTMLInputElement, o = h('output'), e = h('span', 'slide', h('i', 'l'), h('span', 'way', h('i', 'full'), h('span', 'grip', o)), h('i', 'r'), i); i.type = 'range'; i.min = String(lo); i.max = String(hi); i.step = String(step); i.value = String(v); const put = () => { e.style.setProperty('--v', String((+i.value - lo) / (hi - lo))); o.textContent = show(+i.value); }; put(); i.oninput = () => { put(); set(+i.value); };
  for (const [c, d] of [['.l', -step], ['.r', step]] as const) (e.querySelector(c) as HTMLElement).onclick = (q) => { q.preventDefault(); i.value = String(+i.value + d); i.oninput!(null as never); voice.play('tick'); }; return e;
}
/** two halves, one lit */
export function toggle(on: boolean, set: (v: boolean) => void, words: readonly [string, string]): HTMLElement {
  const i = h('input') as HTMLInputElement, e = h('span', 'pill', i, h('i', 'lit'), h('span', '', words[0]), h('span', '', words[1])); i.type = 'checkbox'; i.checked = on; i.onchange = () => { voice.play('tick'); set(i.checked); }; return e;
}
/** one of a few, with an arrow on either side */
export function choice(list: readonly string[], at: number, set: (i: number) => void): HTMLElement {
  let n = at; const t = h('span', 'word', list[at] ?? ''), step = (d: number) => { const m = n + d; if (m < 0 || m >= list.length) { voice.play('denied', 0.25); return; } n = m; t.textContent = list[n]!; t.classList.remove('l', 'r'); void t.offsetWidth; t.classList.add(d > 0 ? 'r' : 'l'); mark(); voice.play('tick'); set(n); }; const l = h('button', 'step l') as HTMLButtonElement, r = h('button', 'step r') as HTMLButtonElement, mark = () => { l.classList.toggle('end', n === 0); r.classList.toggle('end', n === list.length - 1); }; l.type = r.type = 'button'; l.onclick = () => step(-1); r.onclick = () => step(1); mark(); return h('span', 'choice', l, h('span', 'field', t), r);
}
/** the stone that slides along a list to the line you point at */
export function glide(list: HTMLElement, rows: string): HTMLElement {
  const g = h('i', 'glide'); list.append(g); const to = (r: HTMLElement | null, now = false) => { if (!r) return; if (now) g.style.transition = 'none'; g.style.transform = `translateY(${r.offsetTop + r.offsetHeight / 2}px)`; g.classList.add('on'); for (const q of list.querySelectorAll(rows)) q.classList.toggle('at', q === r); if (now) requestAnimationFrame(() => (g.style.transition = '')); };
  list.addEventListener('pointerover', (e) => to((e.target as HTMLElement).closest<HTMLElement>(rows))); list.addEventListener('focusin', (e) => to((e.target as HTMLElement).closest<HTMLElement>(rows))); requestAnimationFrame(() => to(list.querySelector<HTMLElement>(`${rows}.first`) ?? list.querySelector<HTMLElement>(rows), true)); return list;
}
/** fills a box with something new: the old goes, the new comes, without a jump */
export function swap(box: HTMLElement, ...kids: Kid[]) { box.replaceChildren(...(kids.filter(Boolean) as Node[])); box.classList.remove('fresh'); void box.offsetWidth; box.classList.add('fresh'); }
/** what something is worth in a duel. The style sheet hides it until somebody has sent you to one (`duels` on the body) */
export const inDuel = (word: string, t: string) => (t ? h('p', 'indu', h('b', '', word), ` ${t}`) : null);
