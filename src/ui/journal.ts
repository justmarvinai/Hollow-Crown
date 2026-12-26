/** The journal: what you have been asked to do, what hangs on the board for you today, what is behind you, and everybody you have met. */
import { FIELDWORK, JOBS, prepared, QUEST_IDS, QUESTS, type FolkId, type QuestId } from '../content/town';
import { OFFICER_IDS, type OfficerId } from '../content/duel';
import { TEXT } from '../content/text';
import { FOLK_TEXT, PICK_END, QUEST_TEXT, TOWN_TEXT } from '../content/text/town';
import { duelOnly, KNOWN, MET_FOLK, MET_KINDS, MET_WEST, MET_WOOD, needs } from '../content/met';
import { MATE_IDS } from '../content/mates';
import type { FoeKind } from '../content/moves';
import { FOE_MET, FOLK_MET, MET_TEXT } from '../content/text/met';
import type { Fight } from '../sim/fight';
import type { LandId } from '../sim/land';
import { Story, TRACK } from '../sim/story';
import { WILD_TEXT } from '../content/text/wild';
import { portrait } from './icons';
import { button, h, heading, rule, swap, tabs, type Kid } from './kit';
import { paper, paperName, papersOf } from './papers';
import { glyph } from './signs';
import { gauge, jobSign, jobText, pays } from './town';

const T = TOWN_TEXT.journal, X = WILD_TEXT.papers, M = MET_TEXT;
export type JournalOn = { fight: () => Fight; sound: (n: string, v?: number, r?: number) => void; changed: () => void };
type Pick = { q: QuestId } | { job: number } | { /** somebody who has something to ask */ ask: QuestId } | { /** something you picked up and kept */ paper: string } | { /** what you can do in the fields before you meet him */ work: OfficerId } | { /** an enemy */ foe: FoeKind } | { /** a person */ who: FolkId }; const same = (a: Pick | null, b: Pick) => JSON.stringify(a) === JSON.stringify(b);
type Side = 'open' | 'done' | 'papers' | 'met';
export class JournalPage {
  private at: Pick | null = null; /** which half of the left page is open */ private side: Side = 'open'; private box: HTMLElement | null = null; private tale!: HTMLElement; private rows: [Pick, HTMLElement][] = [];
  constructor(private on: JournalOn) {}
  private get s(): Story { return this.on.fight().story; }
  open(): HTMLElement[] {
    const s = this.s, B = s.board?.day === this.on.fight().day ? s.board.list : []; this.rows = []; this.tale = h('div', 'panel tale tiltr'); if (this.side === 'papers') return this.papers(); if (this.side === 'met') return this.met(); if (this.at && 'q' in this.at) this.side = s.done.has(this.at.q) ? 'done' : 'open'; if ((!this.at && this.side === 'open') || (this.at && 'job' in this.at && !B[this.at.job]) || (this.at && 'ask' in this.at && !s.free(this.at.ask))) this.at = s.follow ? { q: s.follow } : s.open[0] ? { q: s.open[0] } : null;
    const gone = [...s.done].reverse(), ask = this.asking(), all = QUEST_IDS.length, due = B.filter((b) => b.n >= Story.most(JOBS[b.i]!.job) && !b.paid).length, paid = B.filter((b) => b.paid).length;
    const list = h('div', 'scroll', heading(T.running, h('b', 'many', String(s.open.length))), ...s.open.map((q) => { const G = s.goal(q)!, m = s.most(q), back = s.at[q]!.g > 0 && G.k === 'talk'; return this.row({ q }, QUEST_TEXT[q].name, QUEST_TEXT[q].goals[s.at[q]!.g]![0], `${s.track.includes(q) ? 'follow' : ''}${back ? ' ready' : ''}`, m > 1 ? T.of(s.at[q]!.n, m) : back ? T.back : ''); }), !s.open.length && h('p', 'soft', T.none),
      ...this.ahead.flatMap((id) => { const n = this.work(id); return [heading(T.work.title[id], h('b', 'many', T.of(n, 3))), this.row({ work: id }, T.work.row, T.work.of(n), n === 3 ? 'ready' : 'asks')]; }),
      ask.length > 0 && heading(T.asking, h('b', 'many', String(ask.length))), ...ask.map(([q, land]) => this.row({ ask: q }, FOLK_TEXT[QUESTS[q].who].name, T.asks(TOWN_TEXT.land[land][0]), 'asks')),
      heading(T.board, B.length > 0 && h('b', `many${due ? ' due' : ''}`, T.of(paid, B.length))), ...B.map((b, i) => { const J = JOBS[b.i]!.job, m = Story.most(J); return this.row({ job: i }, jobText(J)[0], jobText(J)[2], b.paid ? 'done' : b.n >= m ? 'ready' : '', b.paid ? '' : b.n >= m ? T.back : m > 1 ? T.of(b.n, m) : ''); }), !B.length && h('p', 'soft', T.noneBoard));
    const past = h('div', 'scroll', !gone.length && h('p', 'soft', T.noneDone), ...gone.map((q) => this.row({ q }, QUEST_TEXT[q].name, '', 'done', FOLK_TEXT[QUESTS[q].who].name)));
    const sum = h('div', 'sum', h('span', '', T.sum(s.done.size, all)), h('div', 'xpb', h('i'))); (sum.querySelector('i') as HTMLElement).style.width = `${(s.done.size / all) * 100}%`;
    this.rows = this.rows.filter(([p]) => ('q' in p && s.done.has(p.q)) === (this.side === 'done')); this.tell(); this.box = h('div', 'panel quests tiltl', h('h1', '', T.tab), sum, this.halves(), this.side === 'open' ? list : past); return [this.box, this.tale];
  }
  /** how much of the work in the fields is done */
  private work(id: OfficerId) { return FIELDWORK[id].filter((w) => prepared(this.s.deeds, w)).length; }
  /** whoever is still waiting for you, and you know what they bring with them */
  private get ahead() { const s = this.s; return OFFICER_IDS.filter((id) => !s.beaten[id] && (id === 'reeve' ? s.deeds.has('gate') : s.deeds.has('perrin'))); }
  private halves() { const s = this.s, B = s.board?.day === this.on.fight().day ? s.board.list : [], P = papersOf(this.on.fight().craft); return tabs([{ id: 'open', t: `${T.open} ${s.open.length + B.filter((b) => !b.paid).length}` }, { id: 'done', t: `${T.closed} ${s.done.size}` }, { id: 'papers', t: `${X.tab} ${P.pages.length + P.drawings.length}` }, { id: 'met', t: `${M.tab} ${this.foes.length + this.people.length}` }] as const, this.side, (id) => this.turn(id), { cls: 'halves', step: false }); }
  /** letters and drawings from out there */
  private papers(): HTMLElement[] {
    const P = papersOf(this.on.fight().craft), all = [...P.drawings, ...P.pages]; if (!this.at || !('paper' in this.at) || !all.includes(this.at.paper)) this.at = all[0] ? { paper: all[0] } : null; const list = h('div', 'scroll', P.drawings.length > 0 && heading(X.drawings, h('b', 'many', String(P.drawings.length))), ...P.drawings.map((d) => this.row({ paper: d }, paperName(d), '', P.dug(d) ? 'done' : '', P.dug(d) ? X.dug : '')), P.pages.length > 0 && heading(X.title, h('b', 'many', String(P.pages.length))), ...P.pages.map((d) => this.row({ paper: d }, paperName(d), '', '')), !all.length && h('p', 'soft', X.none)); this.tell(); this.box = h('div', 'panel quests tiltl', h('h1', '', T.tab), this.halves(), list); return [this.box, this.tale];
  }
  /** the enemies you have seen, and the people you have spoken to */
  private get foes() { const s = this.s; return MET_KINDS.filter((k) => s.met[k] !== undefined || (duelOnly(k) && !!s.beaten[k as OfficerId])); }
  private get people() { const H = this.s.heard; return MET_FOLK.filter((w) => H.has(`${w}-`) || FOLK_TEXT[w].talk.some((t) => H.has(t.id))); }
  /** everybody, one picture each */
  private met(): HTMLElement[] {
    const F = this.foes, P = this.people, wood = this.s.deeds.has('west') || MET_WOOD.some((k) => F.includes(k)); if (!this.at || !('foe' in this.at || 'who' in this.at)) this.at = F[0] ? { foe: F[0] } : P[0] ? { who: P[0] } : null;
    const some = (t: string, L: FoeKind[]) => [heading(t, h('b', 'many', M.of(L.filter((k) => F.includes(k)).length, L.length))), h('div', 'faces', ...L.map((k) => this.tile({ foe: k }, k, FOE_MET[k].name, F.includes(k), this.s.knows(k))))];
    const list = h('div', 'scroll', ...some(M.west, MET_WEST), ...(wood ? some(M.wood, MET_WOOD) : []), P.length > 0 && heading(M.folk, h('b', 'many', String(P.length))), P.length > 0 && h('div', 'faces', ...P.map((w) => this.tile({ who: w }, w, FOLK_TEXT[w].name, true)))); this.tell(); this.box = h('div', 'panel quests tiltl', h('h1', '', T.tab), this.halves(), list); return [this.box, this.tale];
  }
  private tile(p: Pick, pic: string, name: string, known: boolean, star = false) { const b = h('button', `met1${'who' in p ? ' ours' : ''}${known ? '' : ' unk'}${same(this.at, p) ? ' on' : ''}`, portrait(pic), star && glyph('star')) as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-label', known ? name : M.unknown); if (!known) { b.disabled = true; return b; } b.onclick = () => { this.on.sound('press', 0.3); this.go(p); }; this.rows.push([p, b]); return b; }
  /** to another part of the page */
  private turn(id: Side) { const s = this.s; this.side = id; this.at = id === 'papers' || id === 'met' ? null : id === 'done' ? ([...s.done].at(-1) ? { q: [...s.done].at(-1)! } : null) : s.follow ? { q: s.follow } : s.open[0] ? { q: s.open[0] } : null; const old = [this.box!, this.tale], now = this.open(); old.forEach((o, i) => o.replaceWith(now[i]!)); }
  /** who is waiting with something to ask, one line for each of them, and where they are */
  private asking(): [QuestId, LandId][] { const s = this.s, seen = new Set<string>(), L: [QuestId, LandId][] = []; for (const q of QUEST_IDS) { const who = QUESTS[q].who, at = s.free(q) && !seen.has(who) ? s.spot(who) : null; if (at) { seen.add(who); L.push([q, at.land]); } } return L; }
  private row(p: Pick, name: string, line: string, state: string, tail = '') { const n = 'q' in p ? this.s.track.indexOf(p.q) : -1, over = state === 'done', b = h('button', `entry ${state}${same(this.at, p) ? ' on' : ''}`, over ? h('i', 'tick') : 'paper' in p ? glyph('scroll') : 'ask' in p ? h('i', 'gem call', '!') : 'work' in p ? glyph('sheaf') : h('i', 'gem', n >= 0 ? String(n + 1) : ''), h('span', '', h('strong', '', name), line && h('small', '', line)), tail && h('em', '', tail), 'q' in p && QUESTS[p.q].main && glyph('crown')) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { this.on.sound('press', 0.3); this.go(p); }; b.ondblclick = () => this.follow(); this.rows.push([p, b]); return b; }
  private go(p: Pick) { this.at = p; for (const [q, b] of this.rows) b.classList.toggle('on', same(p, q)); this.tell(); }
  private tell() {
    const s = this.s, p = this.at, N = WILD_TEXT.papers; if (!p) { swap(this.tale, h('p', 'soft', this.side === 'papers' ? N.none : this.side === 'met' ? M.none : T.none)); return; } if ('foe' in p) { this.foe(p.foe); return; } if ('who' in p) { this.who(p.who); return; } if ('paper' in p) { swap(this.tale, h('div', 'grow'), paper(p.paper), p.paper.startsWith('draw') && h('p', 'gilt mid', N.drawingLine), h('div', 'grow')); return; }
    if ('job' in p) { const b = s.board!.list[p.job]!, J = JOBS[b.i]!.job, m = Story.most(J), [a, l, w] = jobText(J), pay = s.jobPay(b.i, this.on.fight().round); swap(this.tale, h('span', 'badge', glyph(jobSign(J))), h('h1', '', a), h('p', 'gilt mid', T.board), rule('vee'), h('p', 'story', l), h('div', 'goal now', h('i', 'gem'), h('div', '', h('strong', '', w), gauge(Math.min(m, b.n), m))), h('div', 'grow'), this.pay(pay.coins, pay.xp), b.paid ? h('p', 'done', glyph('star'), TOWN_TEXT.notices.taken) : b.n >= m && h('p', 'done', TOWN_TEXT.quest.jobDone)); return; }
    if ('work' in p) { const W = T.work, id = p.work; swap(this.tale, h('span', 'badge', glyph('crown')), h('h1', '', W.title[id]), h('p', 'gilt mid', W.of(this.work(id))), rule('vee'), ...FIELDWORK[id].map((w) => { const done = prepared(s.deeds, w), [a, no, yes] = W[w] as [string, string, string]; return h('div', `goal ${done ? 'done' : 'now'}`, h('i', 'gem'), h('div', '', h('strong', '', a), h('p', '', done ? yes : no))); }), h('div', 'grow'), h('p', 'story', W.epic), W.fed[id] && h('p', 'story', W.fed[id])); return; }
    if ('ask' in p) { const w = QUESTS[p.ask].who, at = s.spot(w), X = FOLK_TEXT[w]; swap(this.tale, h('span', 'badge', glyph('folk')), h('h1', '', X.name), h('p', 'gilt mid', X.trade), rule('vee'), h('p', 'story', T.wants(X.name, at ? TOWN_TEXT.land[at.land][0] : '')), h('div', 'grow')); return; }
    const q = p.q, Q = QUESTS[q], X = QUEST_TEXT[q], at = s.at[q], most = at ? s.most(q) : 0, P = Q.pay, over = s.done.has(q), G: Kid[] = X.goals.slice(0, over ? X.goals.length : at!.g + 1).map(([a, w], i) => { const now = !over && i === at!.g; return h('div', `goal ${now ? 'now' : 'done'}`, h('i', 'gem'), h('div', '', h('strong', '', a), now && h('p', '', w), now && most > 1 && gauge(at!.n, most, TOWN_TEXT.quest.count(at!.n, most)))); });
    swap(this.tale, h('span', 'badge', glyph(Q.main ? 'crown' : 'scroll')), h('h1', '', X.name), h('p', 'gilt mid', T.from(FOLK_TEXT[Q.who].name)), rule('vee'), ...G, over && h('p', 'story', PICK_END[`${q}.${s.picks[q]}`] ?? X.end), h('div', 'grow'), !over && this.pay(P.coins ?? 0, P.xp, !!P.item), !over && (s.track.includes(q) ? h('div', 'listed', h('p', 'done', glyph('star'), T.listed(s.track.indexOf(q) + 1)), button(T.drop, () => this.follow(), { key: TEXT.keys.use, quiet: true })) : s.track.length >= TRACK ? h('p', 'done', T.full) : button(T.follow, () => this.follow(), { cls: 'on', key: TEXT.keys.use, quiet: true })));
  }
  private head(pic: string, name: string, line: string, ours = false) { return h('div', 'metop', h('span', `met1 big${ours ? ' ours' : ''}`, portrait(pic)), h('div', '', h('h1', '', name), line && h('p', 'gilt', line))); }
  /** what you know about an enemy, and how much is missing */
  private foe(k: FoeKind) {
    const s = this.s, X = FOE_MET[k], n = s.met[k] ?? 0, N = needs(k), duel = duelOnly(k), won = s.beaten[k as OfficerId]?.wins ?? 0, helps = duel || n >= N.helps, well = s.knows(k), tick = (on: boolean, a: string, b: string) => h('div', `goal ${on ? 'now' : 'shut'}`, h('i', 'gem'), h('div', '', h('strong', '', a), h('p', '', b)));
    swap(this.tale, this.head(k, X.name, duel ? (won ? M.won(won) : M.not) : ''), rule('vee'), h('p', 'story', X.was), tick(true, M.does, X.does), tick(helps, M.helps, helps ? X.helps : M.more(N.helps - n)), !duel && tick(well, M.well, well ? M.bonus(Math.round(KNOWN.more * 100)) : M.more(N.well - n)), h('div', 'grow'), !duel && gauge(Math.min(n, N.well), N.well, M.count(n, N.well)));
  }
  private who(w: FolkId) { const s = this.s, X = FOLK_TEXT[w], with_ = (MATE_IDS as string[]).includes(w) && !!this.on.fight().company.with.find((m) => m.who === w), at = with_ ? null : s.spot(w); swap(this.tale, this.head(w, X.name, X.trade, true), rule('vee'), h('p', 'story', FOLK_MET[w]), ...QUEST_IDS.filter((q) => QUESTS[q].who === w && (s.done.has(q) || s.at[q])).slice(-4).map((q) => { const over = s.done.has(q); return h('div', `goal ${over ? 'done' : 'now'}`, h('i', 'gem'), h('div', '', h('strong', '', QUEST_TEXT[q].name), h('p', '', over ? PICK_END[`${q}.${s.picks[q]}`] ?? QUEST_TEXT[q].end : QUEST_TEXT[q].goals[s.at[q]!.g]![0]))); }), h('div', 'grow'), h('p', 'soft', with_ ? M.along : at ? M.at(TOWN_TEXT.land[at.land][0]) : '')); }
  private pay(c: number, x: number, item = false) { return h('div', 'reward', h('span', 'soft', T.pay), pays(c, x), item && h('span', 'chip', glyph('bag'), h('b', '', T.item))); }
  /** onto the list in the upper left, or off it. Five fit */
  private follow() { const p = this.at, s = this.s; if (!p || !('q' in p) || !s.at[p.q]) return; if (!s.toggle(p.q)) { this.on.sound('denied', 0.4); return; } this.on.sound(s.track.includes(p.q) ? 'onward' : 'press', 0.5); this.on.changed(); for (const [q, b] of this.rows) if ('q' in q) { const n = s.track.indexOf(q.q); b.classList.toggle('follow', n >= 0); b.querySelector('.gem')!.textContent = n >= 0 ? String(n + 1) : ''; } this.tell(); }
  key(c: string): boolean { if (c === 'KeyF') { this.follow(); return true; } const wide = this.side === 'met' ? 6 : 1, d = c === 'ArrowDown' ? wide : c === 'ArrowUp' ? -wide : wide > 1 && c === 'ArrowRight' ? 1 : wide > 1 && c === 'ArrowLeft' ? -1 : 0; if (!d || !this.rows.length) return false; const i = this.rows.findIndex(([q]) => same(this.at, q)), n = this.rows[(i + d + this.rows.length * 6) % this.rows.length]!; this.on.sound('tick', 0.25); this.go(n[0]); n[1].scrollIntoView({ block: 'nearest' }); return true; }
}
