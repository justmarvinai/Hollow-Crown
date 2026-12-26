/** What you have been asked to do, what you have done, and who has moved into town because of it. No words: those are in content/text/town.ts. */
import { FOLK, FOLK_IDS, JOB_GROW, JOBS, MEALS, QUEST_IDS, QUESTS, type FindId, type FolkId, type Goal, type Job, type MealId, type QuestId, type Spot } from '../content/town';
import type { FoeKind } from '../content/moves';
import { OFFICER_IDS, type OfficerId } from '../content/duel';
import { HOMES, type HomeId } from '../content/packs';
import type { StatId } from '../content/items';
import { ANY_FISH, DRAUGHT, JOB_TOP, THANKS, TOOLS } from '../content/town';
import type { MatId, ToolId } from '../content/trades';
import type { LandId, PlaceId } from './land';
import { MATES, type MateId } from '../content/mates';
import type { Company } from './company';
import { rng } from './math';
import { MET_KINDS, needs } from '../content/met';

export type Standing = { /** which goal */ g: number; /** how far with it */ n: number; /** which of several things you already have */ got: number[]; /** whoever kept it has been put down, so it lies there for the taking */ loose?: boolean };
export type Notice = { i: number; n: number; paid?: boolean };
export type Told = { at: Partial<Record<QuestId, Standing>>; done: QuestId[]; /** what you decided */ picks: Record<string, string>; /** what people have already told you */ heard: string[]; board: { day: number; list: Notice[] } | null; meal: MealId | null; /** the ones on your list, upper left and on the map, the most important first */ track: QuestId[]; /** officers who are down: how often you won, and the last day somebody bought you a drink for telling it */ beaten: Beaten; /** what you have done for good: doors opened, barns burned, people sent home. Groups you have put down at least once are in here as p:name */ deeds: string[]; /** where you have rested, so you can go back there */ rested: HomeId[]; /** which enemies you have seen, and how many of them you have put down */ met?: Met };
export type Met = Partial<Record<FoeKind, number>>;
export type Beaten = Partial<Record<OfficerId, { wins: number; told: number }>>;
/** as many as that fit on the list */
export const TRACK = 5;
/** something that happened in the field and may matter to somebody */
export type News = { k: 'pack'; id: string } | { k: 'kill'; kind: FoeKind; elite: boolean } | { k: 'chest' } | { k: 'place'; id: PlaceId } | { k: 'duel'; id: OfficerId } | { k: 'deed'; id: string };
export type Step = { id: QuestId; what: 'new' | 'count' | 'step' | 'done' } | { id: 'board'; what: 'count' | 'done'; n: number };
/** a thing to pick up for somebody */
export type Find = { quest: QuestId; what: FindId; n: number; x: number; z: number; ry: number };
export const FRESH = (): Told => ({ at: { wages: { g: 0, n: 0, got: [] } }, done: [], picks: {}, heard: [], board: null, meal: null, track: ['wages'], beaten: {}, deeds: [], rested: ['cart'], met: {} });

export class Story {
  at: Told['at']; done: Set<QuestId>; picks: Record<string, string>; heard: Set<string>; board: Told['board']; meal: MealId | null; track: QuestId[]; beaten: Beaten; deeds: Set<string>; rested: Set<HomeId>; met: Met; /** what just changed, for whoever shows it */ out: Step[] = []; /** who has joined you. People ask about them */ company: Company | null = null; /** is a group down today, how much is in your purse */ down: (pack: string) => boolean = () => false; purse: () => number = () => 0;
  constructor(from?: Told, private seed = 7) { const t = from ?? FRESH(); this.at = structuredClone(t.at); this.done = new Set(t.done); this.picks = { ...t.picks }; this.heard = new Set(t.heard); this.board = t.board ? structuredClone(t.board) : null; this.meal = t.meal; this.track = [...t.track]; this.beaten = structuredClone(t.beaten ?? {}); this.deeds = new Set(t.deeds ?? []); this.rested = new Set(t.rested ?? ['cart']); this.met = { ...t.met }; }
  /** the first on the list. Setting it puts one there */
  get follow(): QuestId | null { return this.track[0] ?? null; }
  set follow(q: QuestId | null) { if (q) this.track = [q, ...this.track.filter((o) => o !== q)].slice(0, TRACK); }
  /** onto the list or off it. False when the list is full */
  toggle(q: QuestId): boolean { if (this.track.includes(q)) { this.track = this.track.filter((o) => o !== q); return true; } if (!this.at[q] || this.track.length >= TRACK) return false; this.track.push(q); return true; }
  get told(): Told { return { at: this.at, done: [...this.done], picks: this.picks, heard: [...this.heard], board: this.board, meal: this.meal, track: [...this.track], beaten: structuredClone(this.beaten), deeds: [...this.deeds], rested: [...this.rested], met: { ...this.met } }; }
  /** the goal you are at, or null */
  goal(q: QuestId): Goal | null { const s = this.at[q]; return s ? QUESTS[q].goals[s.g] ?? null : null; }
  /** how much of the current goal there is to do */
  most(q: QuestId): number { const g = this.goal(q); return g ? howMuch(g) : 1; }
  get open(): QuestId[] { return QUEST_IDS.filter((q) => this.at[q]); }
  /** could somebody ask you for this now? */
  free(q: QuestId) { const Q = QUESTS[q]; return !this.at[q] && !this.done.has(q) && (!Q.after || [Q.after].flat().every((a) => this.done.has(a))) && (!Q.deed || this.deeds.has(Q.deed)) && (!Q.along || (this.company?.fights(Q.along[0]) ?? 0) >= Q.along[1]); }
  /** waiting for a word with this person */
  back(who: FolkId): QuestId | null { return this.open.find((q) => { const g = this.goal(q); return g?.k === 'talk' && (g.who === who || g.or === who); }) ?? null; }

  start(q: QuestId, seen?: ReadonlySet<PlaceId>) { if (!this.free(q)) return false; this.at[q] = { g: 0, n: 0, got: [] }; if (this.track.length < TRACK) this.track.unshift(q); this.out.push({ id: q, what: 'new' }); const g = this.goal(q); if (g?.k === 'places' && seen) for (const p of g.of) if (seen.has(p)) this.count(q, g.of.indexOf(p)); /* already seen to before anybody asked */ this.skip(q); return true; }
  /** one more towards the current goal. which = the number of the thing, so that nothing counts twice */
  private count(q: QuestId, which?: number) { const s = this.at[q]!; if (which !== undefined) { if (s.got.includes(which)) return; s.got.push(which); } s.n++; if (s.n >= this.most(q)) this.next(q); else this.out.push({ id: q, what: 'count' }); }
  /** on to the next goal. After the last one the quest waits to be finished by `finish` */
  next(q: QuestId) { const s = this.at[q]; if (!s) return; s.g++; s.n = 0; s.got = []; delete s.loose; if (s.g >= QUESTS[q].goals.length) this.finish(q); else this.out.push({ id: q, what: 'step' }); }
  /** what has been done before anybody asked counts as well */
  private skip(q: QuestId) { for (let g = this.goal(q); g; g = this.goal(q)) { if (g.k === 'deeds') { const s = this.at[q]!, was = s.g; g.of.forEach(([id], i) => { if (this.at[q]?.g === was && this.deeds.has(id)) this.count(q, i); }); if (this.at[q]?.g === was) return; } else if ((g.k === 'deed' && this.deeds.has(g.id)) || (g.k === 'pack' && (this.down(g.id) || (g.once && this.deeds.has(`p:${g.id}`))))) this.next(q); else return; } }
  private finish(q: QuestId) { delete this.at[q]; this.done.add(q); this.track = this.track.filter((o) => o !== q); if (!this.track.length && this.open[0]) this.track = [this.open[0]]; this.out.push({ id: q, what: 'done' }); }

  /** you have looked at one of these */
  see(k: FoeKind) { this.met[k] ??= 0; }
  /** one of them is down. Says what you have just learned from it: what helps, or where it hurts */
  felled(k: FoeKind): 'helps' | 'well' | null { const n = (this.met[k] = (this.met[k] ?? 0) + 1), N = needs(k); return n === N.well ? 'well' : n === N.helps ? 'helps' : null; }
  /** do you know them well enough to hit where it counts */
  knows(k: FoeKind) { return (this.met[k] ?? 0) >= needs(k).well; }

  /** something is done for good. True the first time */
  did(id: string) { if (this.deeds.has(id)) return false; this.deeds.add(id); this.note({ k: 'deed', id }); return true; }
  /** something happened */
  note(e: News) {
    for (const q of this.open) { const g = this.goal(q)!; if (g.k === 'find' && e.k === 'pack' && g.from === e.id) this.at[q]!.loose = true; if ((g.k === 'pack' && e.k === 'pack' && e.id === g.id) || (g.k === 'duel' && e.k === 'duel' && e.id === g.id) || (g.k === 'deed' && e.k === 'deed' && e.id === g.id)) { this.next(q); this.skip(q); } if (g.k === 'deeds' && e.k === 'deed') { const i = g.of.findIndex(([id]) => id === e.id); if (i >= 0) { this.count(q, i); this.skip(q); } } if (g.k === 'packs' && e.k === 'pack') this.count(q); if (g.k === 'places' && e.k === 'place' && g.of.includes(e.id)) this.count(q, g.of.indexOf(e.id)); }
    this.board?.list.forEach((b, n) => { const J = JOBS[b.i]!.job, most = Story.most(J); if (b.paid || b.n >= most) return; if ((J.k === 'kind' && e.k === 'kill' && e.kind === J.kind) || (J.k === 'chests' && e.k === 'chest') || (J.k === 'pack' && e.k === 'pack' && e.id === J.id) || (J.k === 'elite' && e.k === 'kill' && e.elite)) { b.n++; this.out.push({ id: 'board', what: b.n >= most ? 'done' : 'count', n }); } });
  }
  /** what this quest sent you for has been found */
  got(q: QuestId) { return this.done.has(q) || (this.at[q]?.g ?? 0) > 0; }
  /** the way to this officer is open: you have been sent there */
  hunts(o: OfficerId) { return this.open.some((q) => { const g = this.goal(q); return g?.k === 'duel' && g.id === o; }); }
  /** somebody has told you about a duel, so its words mean something */
  get duels() { return OFFICER_IDS.some((o) => this.beaten[o] || this.hunts(o)); }
  /** what is in the pouch now, for whoever waits for some of it */
  stock(have: (m: MatId) => number) { for (const q of this.open) { const g = this.goal(q)!, s = this.at[q]!; if (g.k !== 'gather') continue; const n = g.mats.reduce((k, [m, c]) => k + Math.min(c, m === 'fish' ? ANY_FISH.reduce((a, f) => a + have(f), 0) : have(m)), 0); if (n >= howMuch(g)) this.next(q); else if (n !== s.n) { const up = n > s.n; s.n = n; if (up) this.out.push({ id: q, what: 'count' }); } } }
  /** what somebody takes off you when the goal you are at is done */
  owed(q: QuestId): [MatId | 'fish', number][] { const s = this.at[q], g = s && QUESTS[q].goals[s.g - 1]; return g?.k === 'gather' ? g.mats : []; }
  /** the tools you have been given */
  get tools(): Set<ToolId> { const T = new Set<ToolId>(); for (const t in TOOLS) { const [q, g] = TOOLS[t as ToolId]; if (this.done.has(q) || (this.at[q]?.g ?? -1) >= g) T.add(t as ToolId); } return T; }
  static most(j: Job) { return j.k === 'kind' || j.k === 'chests' ? j.n : 1; }
  /** things lying about for you. down = the groups that are down today */
  finds(land: LandId, down: (pack: string) => boolean): Find[] { const L: Find[] = []; for (const q of this.open) { const g = this.goal(q)!; if (g.k !== 'find' || (g.land ?? 'kingsacre') !== land || (g.from && !this.at[q]!.loose && !down(g.from))) continue; g.at.forEach(([x, z, ry], n) => { if (!this.at[q]!.got.includes(n)) L.push({ quest: q, what: g.what, n, x, z, ry }); }); } return L; }
  take(f: Find) { this.count(f.quest, f.n); }

  // ------------------------------------------------------------------ the board
  /** three jobs a day. Two from the same corner of the field would be dull */
  post(day: number) { if (this.board?.day === day) return this.board; const r = rng(this.seed * 131 + day * 7717 + 5), pool = JOBS.flatMap(({ deed }, i) => (deed && !this.deeds.has(deed) ? [] : [i])), list: Notice[] = []; while (list.length < 3) { const [i] = pool.splice(Math.floor(r() * pool.length), 1); const k = JOBS[i!]!.job.k; if (list.filter((n) => JOBS[n.i]!.job.k === k).length >= (k === 'kind' || k === 'pack' ? 2 : 1)) continue; list.push({ i: i!, n: 0 }); } return (this.board = { day, list }); }
  jobPay(i: number, round: number) { const j = JOBS[i]!, k = 1 + JOB_GROW * Math.min(JOB_TOP, round); return { coins: Math.round(j.coins * k), xp: Math.round(j.xp * k) }; }
  /** hand in what is finished. Returns the pay */
  collect(n: number, round = 0): { coins: number; xp: number } | null { const b = this.board?.list[n]; if (!b || b.paid || b.n < Story.most(JOBS[b.i]!.job)) return null; b.paid = true; return this.jobPay(b.i, round); }
  get due() { return this.board?.list.filter((b) => !b.paid && b.n >= Story.most(JOBS[b.i]!.job)).length ?? 0; }

  // ------------------------------------------------------------------ people
  /** where somebody is today, or null. Whoever has joined you has a table in the inn */
  spot(who: FolkId): Spot | null { return FOLK[who].spots.find((s) => (!s.after || this.done.has(s.after) || (who in MATES && !!this.company?.all[who as MateId])) && (!s.pick || this.picks[s.pick[0]] === s.pick[1]) && (!s.deed || this.deeds.has(s.deed))) ?? null; }
  here(land: LandId): [FolkId, Spot][] { return FOLK_IDS.flatMap((w) => { const s = this.spot(w); return s?.land === land ? [[w, s] as [FolkId, Spot]] : []; }); }
  /** a sign over somebody's head: they have something for you, or wait for you */
  sign(who: FolkId): 'new' | 'back' | null { return this.back(who) ? 'back' : QUEST_IDS.some((q) => QUESTS[q].who === who && this.free(q)) ? 'new' : null; }

  // ------------------------------------------------------------------ what it does for you
  /** what a meal and Grete's draught add to your stats */
  extra(lvl: number): [StatId, number][] { const L: [StatId, number][] = []; if (this.meal) { const [s, a, b] = MEALS[this.meal].gives; L.push([s, Math.round(a + b * (lvl - 1))]); } if (this.done.has('wax')) L.push(['flask', DRAUGHT]); if (this.done.has('slate') && this.picks.slate === 'paid') L.push(['find', THANKS.paid]); if (this.done.has('ledger') && this.picks.ledger === 'ill') L.push(['flask', THANKS.ill]); return L; }
  /** if the barn was still full when he fell, the whole town eats from it */
  mealCost(m: MealId) { return this.picks.lute === 'berta' ? 0 : Math.ceil(MEALS[m].cost * (this.done.has('slate') && this.picks.slate === 'dishes' ? 0.5 : 1) * (this.deeds.has('fed') ? 0.5 : 1)); }
  dawn() { this.meal = null; }
}

const howMuch = (g: Goal) => (g.k === 'talk' || g.k === 'pack' || g.k === 'duel' || g.k === 'deed' ? 1 : g.k === 'find' ? g.at.length : g.k === 'packs' ? g.n : g.k === 'gather' ? g.mats.reduce((n, m) => n + m[1], 0) : g.of.length);
const list = <T extends string>(x: unknown, ok: readonly T[]): T[] => [...new Set((Array.isArray(x) ? x : []).filter((q): q is T => ok.includes(q as T)))];
/** makes sense of what a file says. Anything unknown is left out, and the first quest is always there or done */
export function checkTold(x: any): Told {
  const f = FRESH(); if (!x || typeof x !== 'object') return f; const done = list(x.done, QUEST_IDS), at: Told['at'] = {};
  for (const q of QUEST_IDS) { const s = x.at?.[q], G = QUESTS[q].goals; if (done.includes(q) || !s || !Number.isInteger(s.g) || s.g < 0 || s.g >= G.length) continue; const g = G[s.g]!, most = howMuch(g), got = (Array.isArray(s.got) ? s.got : []).filter((n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < most) as number[]; at[q] = { g: s.g, n: g.k === 'find' || g.k === 'places' || g.k === 'deeds' ? new Set(got).size : Math.max(0, Math.min(most - 1, Math.round(Number(s.n) || 0))), got: [...new Set(got)], ...(s.loose === true && g.k === 'find' ? { loose: true } : {}) }; }
  if (!done.includes('wages') && !at.wages) at.wages = f.at.wages; const picks: Record<string, string> = {}; for (const [k, v] of Object.entries(x.picks ?? {})) if ((QUEST_IDS as string[]).includes(k) && typeof v === 'string') picks[k] = v; const b = x.board;
  const beaten: Beaten = {}; for (const o of OFFICER_IDS) { const b = x.beaten?.[o]; if (b && Number.isInteger(b.wins) && b.wins > 0) beaten[o] = { wins: b.wins, told: Number.isInteger(b.told) ? b.told : -1 }; }
  return { at, done, picks, heard: (Array.isArray(x.heard) ? x.heard : []).filter((h: unknown): h is string => typeof h === 'string').slice(0, 400), board: b && Number.isInteger(b.day) && Array.isArray(b.list) ? { day: b.day, list: b.list.filter((n: any) => Number.isInteger(n?.i) && JOBS[n.i]).slice(0, 3).map((n: any) => ({ i: n.i, n: Math.max(0, Math.min(Story.most(JOBS[n.i]!.job), Math.round(Number(n.n) || 0))), ...(n.paid === true ? { paid: true } : {}) })) } : null, meal: x.meal in MEALS ? x.meal : null, track: list(x.track, QUEST_IDS).filter((q) => at[q]).slice(0, TRACK), beaten, deeds: [...new Set((Array.isArray(x.deeds) ? x.deeds : []).filter((d: unknown): d is string => typeof d === 'string' && d.length < 24))].slice(0, 200) as string[], rested: [...new Set<HomeId>(['cart', ...list(x.rested, HOMES)])], met: Object.fromEntries(MET_KINDS.filter((k) => Number.isInteger(x.met?.[k]) && x.met[k] >= 0).map((k) => [k, Math.min(99999, x.met[k])])) };
}
