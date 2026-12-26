/** After a duel: what you got out of it, or why it went wrong and how to go again at once. Words in content/text/duel.ts */
import { DUEL_TEXT as T } from '../content/text/duel';
import { button, h, rule, voice, type Kid } from './kit';
import { lean, lozenge } from './lineup';
import { glyph } from './signs';
import { veil } from './veil';

/** somebody who was there. from, to = how full their level was before and after, up = levels gained */
export type Hero3 = { name: string; mug: HTMLElement; lvl: number; from: number; to: number; up: number; xp: string; line: string; most: boolean };
export type Won = { party: Hero3[]; results: [string, string][]; treasure: { pic: HTMLElement; name: string; tone?: string; big?: string }[]; kills: HTMLElement[]; points: string; /** why there is nothing in it for you */ none: string };
export type Lost = { mug: HTMLElement; name: string; left: number; move: string; why: string; results: [string, string][] };

export class After {
  root = h('div'); private key1: Record<string, () => void> = {}; private timers: number[] = [];
  constructor() { this.root.id = 'after'; document.body.append(this.root); }
  get up() { return this.root.classList.contains('on'); }
  private show(cls: string, keys: Record<string, () => void>, ...kids: Kid[]) { this.key1 = keys; this.root.className = ''; this.root.replaceChildren(veil(), ...(kids.filter(Boolean) as Node[])); this.root.querySelector('.veil')!.classList.add('on'); void this.root.offsetWidth; this.root.className = `on ${cls}`; }
  private table(L: [string, string][]) { return h('dl', '', ...L.flatMap(([a, b]) => [h('dt', '', a), h('dd', '', b)])); }
  won(o: Won, next: () => void) {
    const n = o.party.length, cards = o.party.map((p, i) => {
      const bar = h('div', 'lvl3', h('small', '', T.levelWord), h('b', '', String(p.lvl - p.up)), h('div', 'gauge', h('i'))), e = lean(h('div', `who3${p.up ? ' risen' : ''}`, lozenge(p.mug, p.up ? 'lit' : ''), h('h2', '', p.name), bar, h('p', 'xp3', p.xp), h('p', 'job3', h('span', '', p.line)), p.most && h('span', 'most3', T.most), p.up > 0 && h('div', 'ribbon3', h('span', '', T.up))), i, n); const fill = bar.querySelector('i') as HTMLElement; fill.style.setProperty('--v', String(p.from));
      // the bar fills, and goes round once for every level
      let at = 900 + i * 130, left = p.up; const later = (ms: number, f: () => void) => this.timers.push(window.setTimeout(f, ms)); while (left-- > 0) { const k = p.up - left; later(at, () => fill.style.setProperty('--v', '1')); at += 620; later(at, () => { fill.style.transition = 'none'; fill.style.setProperty('--v', '0'); void fill.offsetWidth; fill.style.transition = ''; bar.querySelector('b')!.textContent = String(p.lvl - p.up + k); e.classList.add('pop3'); if (!i) voice.play('level', 0.5); }); at += 60; } later(at, () => fill.style.setProperty('--v', String(p.to))); return e;
    });
    this.show('won', { Space: next, Enter: next, Escape: next }, h('h1', '', T.victory), h('div', 'cards3', ...cards), h('div', 'sums3', h('div', '', h('h2', '', T.results), this.table(o.results)), h('div', '', h('h2', '', T.treasure), h('div', o.treasure.length > 6 ? 'loot3 many' : 'loot3', o.none && h('p', 'soft', o.none), ...o.treasure.map((t) => { const e = h('div', t.big ? 'big3' : '', t.pic, h('span', '', h('b', '', t.name), t.big && h('small', '', t.big))); if (t.tone) (e.querySelector('b') as HTMLElement).style.color = t.tone; return e; })))), h('div', 'kills3', h('h2', '', T.kills), h('div', '', ...o.kills.map((k) => h('span', '', k, glyph('cross'))))), h('footer', '', o.points && h('p', 'gilt', o.points), h('i', 'grow'), button(T.next1, next, { key: 'Space', cls: 'large on' })));
  }
  lost(o: Lost, on: { again: () => void; change: () => void; leave: () => void }) {
    const bar = h('div', 'gauge', h('i')); (bar.firstChild as HTMLElement).style.setProperty('--v', String(o.left / 100));
    this.show('lost', { Space: on.again, Enter: on.again, KeyC: on.change, Escape: on.leave }, h('h1', '', T.defeat), h('div', 'foe4', lozenge(o.mug, 'red'), h('div', '', h('h2', '', o.name), bar, h('p', '', T.left(o.left)))), h('div', 'why4', h('small', '', T.why), h('h2', '', o.move), rule('vee'), h('p', '', o.why)), h('div', 'sums3', h('div', '', this.table(o.results))), h('footer', '', button(T.leave, on.leave, { key: 'Esc' }), h('i', 'grow'), button(T.other, on.change, { key: 'C' }), button(T.again, on.again, { key: 'Space', cls: 'large on' })));
  }
  key(c: string): boolean { if (!this.up) return false; const f = this.key1[c]; if (f) { voice.play('press'); f(); } return true; }
  close() { for (const t of this.timers.splice(0)) clearTimeout(t); this.root.classList.remove('on'); this.key1 = {}; }
}
