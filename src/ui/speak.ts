/** Talking to somebody: their name, what they say, what you can answer. sim/talk.ts has the words, app/closeup.ts the camera. */
import type { Reply, Talking } from '../sim/talk';
import { FOLK_TEXT, TOWN_TEXT as T, type Act } from '../content/text/town';
import { cap, glide, h, voice } from './kit';
import { glyph, type Sign } from './signs';

export type SpeakOn = { /** a new line is on the page. mine = you say it, last = nothing comes after it */ line: (mine: boolean, last: boolean) => void; /** the conversation is over */ end: () => void };
/** what kind of business an answer leads to */
const SIGNS: Partial<Record<string, Sign>> = { smith: 'anvil', gerrit: 'coin', dye: 'dye', window: 'sun', table: 'bread', sleep: 'moon' };
const PACE = 0.032;
export class SpeakPage {
  private t: Talking | null = null; private who = h('div', 'who'); private said = h('p', 'said'); private list = h('div', 'says'); private foot = h('div', 'onward'); private rows: [Reply, HTMLElement][] = []; private at = 0; private ready = 0;
  constructor(private on: SpeakOn) {}
  open(t: Talking): HTMLElement[] {
    this.t = t; const words = h('div', 'words', this.who, h('div', 'speech', this.said, h('div', 'rule vee', h('i'))), this.list, this.foot), leaf = [h('i', 'dusk'), words]; words.onclick = (e) => { if (!(e.target as HTMLElement).closest('.say')) this.go(); }; (leaf[0] as HTMLElement).onclick = () => this.go(); this.show(); return leaf;
  }
  private show() {
    const t = this.t!, F = FOLK_TEXT[t.who], l = t.line, mine = l?.[0] === 'you'; if (l) { const W = l[1].split(' '); this.said.replaceChildren(...W.flatMap((w, i) => { const s = h('span', '', w); s.style.animationDelay = `${(i * PACE).toFixed(3)}s`; return i ? [' ', s] : [s]; })); this.said.className = mine ? 'said mine' : 'said'; this.ready = performance.now() + W.length * PACE * 1000 + 120; this.on.line(mine, !t.more); }
    this.who.replaceChildren(h('strong', '', mine ? T.you : F.name), mine ? '' : h('span', '', F.trade)); this.who.className = `who${mine ? ' mine' : ''}`; this.answers();
  }
  private answers() {
    const t = this.t!, R = t.replies; this.rows = R.map((r, i) => { const s = this.sign(r), b = h('button', `say ${r.k}${r.old ? ' old' : ''}`, cap(r.k === 'bye' ? 'Esc' : String(i + 1)), h('span', '', r.k === 'bye' ? T.bye : r.t), s && glyph(s)) as HTMLButtonElement; b.type = 'button'; b.style.animationDelay = `${(0.05 + i * 0.045).toFixed(3)}s`; b.onclick = () => this.pick(i); b.onpointerenter = () => { this.at = i; }; return [r, b]; });
    this.at = 0; this.list.replaceChildren(...this.rows.map(([, b]) => b)); if (this.rows.length) glide(this.list, '.say'); this.foot.replaceChildren(...(R.length ? [] : [cap('F'), h('span', '', T.more)])); this.foot.classList.toggle('on', !R.length);
  }
  private sign(r: Reply): Sign | null { if (r.k !== 'service') return null; const a = this.t!.act(r) as Act | null; return (a && (SIGNS[a[0] === 'open' ? a[1] : a[0]] ?? 'coin')) || null; }
  private pick(i: number) { const r = this.rows[i]?.[0], t = this.t; if (!r || !t) return; voice.play('press', 0.32); t.choose(r); if (t.done) this.end(); else this.show(); }
  /** everything on the page at once first, then the next line */
  private go() { const t = this.t; if (!t) return; if (performance.now() < this.ready) { this.ready = 0; this.said.classList.add('all'); return; } if (t.more) { voice.play('tick', 0.3); t.next(); this.show(); } }
  private end() { this.t = null; this.on.end(); }
  /** Esc: past everything that is only said, then away */
  private away() { const t = this.t; if (!t) return; if (t.more) { while (t.next()); this.show(); this.said.classList.add('all'); this.ready = 0; return; } this.end(); }
  private step(d: number) { const n = this.rows.length; if (!n) return; this.at = (this.at + d + n) % n; this.rows[this.at]![1].focus({ preventScroll: true }); voice.play('tick', 0.2); }
  key(c: string): boolean {
    if (!this.t) return false; if (c === 'Escape') { this.away(); return true; } const n = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (n) { const i = +n[1]! - 1; if (this.rows[i] && this.rows[i]![0].k !== 'bye') this.pick(i); return true; }
    if (c === 'ArrowUp' || c === 'KeyW') { this.step(-1); return true; } if (c === 'ArrowDown' || c === 'KeyS') { this.step(1); return true; } if (c === 'KeyF' || c === 'KeyE' || c === 'Space' || c === 'Enter') { if (performance.now() < this.ready || this.t.more) this.go(); else this.pick(this.at); return true; } return true;
  }
}
