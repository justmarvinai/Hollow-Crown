/** A conversation, line by line. It knows what somebody says next and what your answer does; the page that shows it is ui/talk.ts. */
import { FOLK_TEXT, type Act, type Ask, type Line, type Service, type Talk } from '../content/text/town';
import type { FolkId } from '../content/town';
import type { Story } from './story';

/** something you can say. old = you have asked that before */
export type Reply = { t: string; k: 'answer' | 'ask' | 'service' | 'bye'; n: number; old?: boolean };
export class Talking {
  /** lines still to come */ private left: Line[] = []; line: Line | null = null; /** what to do once the last line is read */ private then: Act[] = []; private talk: Talk; private answering = false; private over = false;
  constructor(private story: Story, public who: FolkId, private deed: (a: Act) => void, turn = 0) {
    const T = FOLK_TEXT[who].talk; this.talk = T.find((t) => !t.when || t.when(story)) ?? { id: `${who}-`, say: [] }; const s = this.talk.say, L = (Array.isArray(s[0]?.[0]) ? (s as Line[][])[turn % s.length] : s) as Line[]; story.heard.add(this.talk.id); this.answering = !!this.talk.ask; this.say(L ?? [], this.talk.acts);
  }
  private say(L: Line[], acts: Act[] = []) { this.left = L.slice(); this.then = acts.slice(); this.next(); }
  /** the next line. False when there is nothing more to hear and it is your turn */
  next(): boolean { const l = this.left.shift(); if (l) { this.line = l; if (!this.left.length) this.carry(); return true; } this.carry(); return false; }
  /** the last line is on the page, so what it promises happens now */
  private carry() { for (const a of this.then.splice(0)) this.deed(a); }
  get more() { return this.left.length > 0; }
  /** nothing left to say: a page with only a goodbye on it would be a waste of a click */
  get done() { return this.over; }
  private get asks(): Ask[] { return (FOLK_TEXT[this.who].asks ?? []).filter((a) => !a.when || a.when(this.story)); }
  private get services(): Service[] { return (FOLK_TEXT[this.who].services ?? []).filter((a) => !a.when || a.when(this.story)); }
  private key(a: Ask) { return `${this.who}:${a.t}`; }
  /** what a service does, for its sign */
  act(r: Reply): Act | null { return r.k === 'service' ? this.services[r.n]?.act ?? null : null; }
  /** what you can say now. An open question has to be answered first */
  get replies(): Reply[] { if (this.more) return []; if (this.answering) return this.talk.ask!.flatMap((a, n): Reply[] => (!a.when || a.when(this.story) ? [{ t: a.t, k: 'answer', n }] : [])); return [...this.services.map((a, n): Reply => ({ t: a.t, k: 'service', n })), ...this.asks.map((a, n): Reply => ({ t: a.t, k: 'ask', n, ...(this.story.heard.has(this.key(a)) ? { old: true } : {}) })), { t: '', k: 'bye', n: 0 }]; }
  choose(r: Reply) {
    if (r.k === 'bye') { this.over = true; return; } if (r.k === 'service') { this.over = true; this.deed(this.services[r.n]!.act); return; } if (r.k === 'ask') { const a = this.asks[r.n]!; this.story.heard.add(this.key(a)); this.say(a.say); return; }
    const a = this.talk.ask![r.n]!; this.answering = false; if (a.say?.length) this.say(a.say, a.acts); else { for (const x of a.acts ?? []) this.deed(x); if (!this.asks.length && !this.services.length) this.over = true; }
  }
}
