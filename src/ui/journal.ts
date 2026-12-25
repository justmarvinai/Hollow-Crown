/** The journal: what you have been asked to do, what hangs on the board for you today, and what is behind you. */
import { JOBS, QUESTS, type QuestId } from '../content/town';
import { TEXT } from '../content/text';
import { FOLK_TEXT, PICK_END, QUEST_TEXT, TOWN_TEXT } from '../content/text/town';
import type { Fight } from '../sim/fight';
import { Story, TRACK } from '../sim/story';
import { button, h, heading, rule, swap, type Kid } from './kit';
import { glyph } from './signs';
import { gauge, jobSign, jobText, pays } from './town';

const T = TOWN_TEXT.journal;
export type JournalOn = { fight: () => Fight; sound: (n: string, v?: number, r?: number) => void; changed: () => void };
type Pick = { q: QuestId } | { job: number }; const same = (a: Pick | null, b: Pick) => JSON.stringify(a) === JSON.stringify(b);
export class JournalPage {
  private at: Pick | null = null; private tale!: HTMLElement; private rows: [Pick, HTMLElement][] = [];
  constructor(private on: JournalOn) {}
  private get s(): Story { return this.on.fight().story; }
  open(): HTMLElement[] {
    const s = this.s, B = s.board?.day === this.on.fight().day ? s.board.list : []; this.rows = []; this.tale = h('div', 'panel tale tiltr'); if (!this.at || ('job' in this.at && !B[this.at.job])) this.at = s.follow ? { q: s.follow } : s.open[0] ? { q: s.open[0] } : [...s.done].at(-1) ? { q: [...s.done].at(-1)! } : null;
    const list = h('div', 'scroll', heading(T.open), ...s.open.map((q) => this.row({ q }, QUEST_TEXT[q].name, QUEST_TEXT[q].goals[s.at[q]!.g]![0], s.track.includes(q) ? 'follow' : '')), !s.open.length && h('p', 'soft', T.none), heading(T.board), ...B.map((b, i) => { const J = JOBS[b.i]!.job, m = Story.most(J); return this.row({ job: i }, jobText(J)[0], jobText(J)[2], b.paid ? 'done' : b.n >= m ? 'ready' : ''); }), !B.length && h('p', 'soft', T.noneBoard), s.done.size > 0 && heading(T.closed), ...[...s.done].reverse().map((q) => this.row({ q }, QUEST_TEXT[q].name, '', 'done')));
    this.tell(); return [h('div', 'panel quests tiltl', h('h1', '', T.tab), rule('knot'), list), this.tale];
  }
  private row(p: Pick, name: string, line: string, state: string) { const b = h('button', `entry ${state}${same(this.at, p) ? ' on' : ''}`, h('i', 'gem', 'q' in p && this.s.track.includes(p.q) ? String(this.s.track.indexOf(p.q) + 1) : ''), h('span', '', h('strong', '', name), line && h('small', '', line)), 'q' in p && QUESTS[p.q].main && glyph('crown')) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { this.on.sound('press', 0.3); this.go(p); }; b.ondblclick = () => this.follow(); this.rows.push([p, b]); return b; }
  private go(p: Pick) { this.at = p; for (const [q, b] of this.rows) b.classList.toggle('on', same(p, q)); this.tell(); }
  private tell() {
    const s = this.s, p = this.at; if (!p) { swap(this.tale, h('p', 'soft', T.none)); return; }
    if ('job' in p) { const b = s.board!.list[p.job]!, J = JOBS[b.i]!.job, m = Story.most(J), [a, l, w] = jobText(J), pay = s.jobPay(b.i, this.on.fight().round); swap(this.tale, h('span', 'badge', glyph(jobSign(J))), h('h1', '', a), h('p', 'gilt mid', T.board), rule('vee'), h('p', 'story', l), h('div', 'goal now', h('i', 'gem'), h('div', '', h('strong', '', w), gauge(Math.min(m, b.n), m))), h('div', 'grow'), this.pay(pay.coins, pay.xp), b.paid ? h('p', 'done', glyph('star'), TOWN_TEXT.notices.taken) : b.n >= m && h('p', 'done', TOWN_TEXT.quest.jobDone)); return; }
    const q = p.q, Q = QUESTS[q], X = QUEST_TEXT[q], at = s.at[q], most = at ? s.most(q) : 0, P = Q.pay, over = s.done.has(q), G: Kid[] = X.goals.slice(0, over ? X.goals.length : at!.g + 1).map(([a, w], i) => { const now = !over && i === at!.g; return h('div', `goal ${now ? 'now' : 'done'}`, h('i', 'gem'), h('div', '', h('strong', '', a), now && h('p', '', w), now && most > 1 && gauge(at!.n, most, TOWN_TEXT.quest.count(at!.n, most)))); });
    swap(this.tale, h('span', 'badge', glyph(Q.main ? 'crown' : 'scroll')), h('h1', '', X.name), h('p', 'gilt mid', T.from(FOLK_TEXT[Q.who].name)), rule('vee'), ...G, over && h('p', 'story', PICK_END[`${q}.${s.picks[q]}`] ?? X.end), h('div', 'grow'), !over && this.pay(P.coins ?? 0, P.xp, !!P.item), !over && (s.track.includes(q) ? h('div', 'listed', h('p', 'done', glyph('star'), T.listed(s.track.indexOf(q) + 1)), button(T.drop, () => this.follow(), { key: TEXT.keys.use, quiet: true })) : s.track.length >= TRACK ? h('p', 'done', T.full) : button(T.follow, () => this.follow(), { cls: 'on', key: TEXT.keys.use, quiet: true })));
  }
  private pay(c: number, x: number, item = false) { return h('div', 'reward', h('span', 'soft', T.pay), pays(c, x), item && h('span', 'chip', glyph('bag'), h('b', '', T.item))); }
  /** onto the list in the upper left, or off it. Five fit */
  private follow() { const p = this.at, s = this.s; if (!p || !('q' in p) || !s.at[p.q]) return; if (!s.toggle(p.q)) { this.on.sound('denied', 0.4); return; } this.on.sound(s.track.includes(p.q) ? 'onward' : 'press', 0.5); this.on.changed(); for (const [q, b] of this.rows) if ('q' in q) { const n = s.track.indexOf(q.q); b.classList.toggle('follow', n >= 0); b.querySelector('.gem')!.textContent = n >= 0 ? String(n + 1) : ''; } this.tell(); }
  key(c: string): boolean { if (c === 'KeyF') { this.follow(); return true; } const d = c === 'ArrowDown' ? 1 : c === 'ArrowUp' ? -1 : 0; if (!d || !this.rows.length) return false; const i = this.rows.findIndex(([q]) => same(this.at, q)), n = this.rows[(i + d + this.rows.length) % this.rows.length]!; this.on.sound('tick', 0.25); this.go(n[0]); n[1].scrollIntoView({ block: 'nearest' }); return true; }
}
