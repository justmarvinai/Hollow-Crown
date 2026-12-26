/** Turn-based duels against the officers. No graphics, fixed steps, same input gives the same duel. Everything that happens is a script (a generator that is asked once per step) moving the same bodies the field uses, so moves, blades, sounds and effects are the same as out there.
 *  Here: turns, Resolve, commands, timed presses, damage, effects. What each ability does is in arts.ts, what the officers do in reeve.ts and huntmaster.ts, all numbers in content/duel.ts */
import { prepared, type FieldWork } from '../content/town';
import { ABILITIES, type AbilityId } from '../content/abilities';
import type { ArmId } from '../content/arms';
import { ARM_DUEL, DUEL, EFFECTS, HUNT, KNACK_DUEL, OFFICER_LVL, PANE_DUEL, POWER_DUEL, SKILL_DUEL, THREE, TRAIT_DUEL, type BossMove, type Effect, type Gift, type Gifts, type Kind, type OfficerId, type Skill } from '../content/duel';
import { MATE_IDS, MATES, type MateId } from '../content/mates';
import { FOES, MOVES, type Force, type HeroMove, type Hit } from '../content/moves';
import { NODES } from '../content/nodes';
import type { Body, Shot, ShotKind } from './bodies';
import { Foe } from './bodies';
import { harder, STEP, type Fight } from './fight';
import type { Might } from './gear';
import { HIM, US } from './lands/acre';
import { hyp, clamp, rng, ss, turn, wrap, type Rng } from './math';
import { moveOf, type Mate } from './mate';
import { arts, strike, type Blow } from './arts';
import { Reeve } from './reeve';
import { Huntmaster } from './huntmaster';

export type Go = Generator<void, void, void>;
/** what somebody can do with their turn. at = whom it is for */
export type Cmd = { k: 'strike'; at: number } | { k: 'cut' } | { k: 'skill'; id: Skill; at?: number } | { k: 'guard' } | { k: 'flask'; at: number } | { k: 'row' } | { k: 'help'; at: number } | { /** he looks at you instead of whoever he has picked out */ k: 'mark' } | { /** the second horn, once */ k: 'horn' };
export type Quality = 'perfect' | 'good' | 'plain' | 'held' | 'parry';
/** the moment a blow lands. shown for a short time before, answered at most once */
export type Beat = { id: number; at: number; ours: boolean; /** can't be parried */ sign: boolean; /** whose ring it is */ on: number; pressed: number | null; how: 'hit' | 'guard' | 'parry' | null; q: Quality | null; /** too early */ spoilt: boolean };
export type DuelEv =
  | { t: 'turn'; id: number } | { t: 'cmd'; id: number; cmd: Cmd } | { t: 'beat'; id: number } | { t: 'press'; beat: Beat; q: Quality } | { t: 'early'; beat: Beat } | { t: 'resolve'; n: number; by: number }
  | { t: 'act'; move: string; on: number[] } | { t: 'impact'; move: string; n: number; x: number; z: number; q: Quality; last: boolean } | { t: 'saved'; id: number; why: 'dodge' | 'straw' | 'gate' | 'standin' } | { t: 'broken' } | { t: 'risen' } | { t: 'phase'; n: number } | { t: 'scene'; k: string; on: boolean }
  | { t: 'load'; n: number; by: number } | { t: 'sheaf'; id: number; x: number; z: number; how: 'stand' | 'cut' | 'tied' } | { t: 'named'; id: number } | { t: 'flower'; id: number; n: number } | { t: 'hollow'; id: number } | { t: 'tied'; id: number; on: boolean } | { t: 'effect'; id: number; e: Effect; on: boolean } | { t: 'heal'; id: number; n: number } | { t: 'down'; id: number } | { t: 'up'; id: number; by: number } | { t: 'hand'; id: number; what: 'come' | 'carry' | 'gone' } | { t: 'shake'; id: number }
  | { /** whom he has picked out. 0 = nobody */ t: 'mark'; id: number } | { t: 'count'; n: number } | { /** he is a bit more confused than before */ t: 'lost'; n: number } | { t: 'seat'; how: 'up' | 'shot' | 'down' } | { t: 'horn'; id: number }
  | { /** something of his is in the air */ t: 'loose'; id: number; shot: number; kind: ShotKind; x: number; z: number; dx: number; dz: number }
  | { t: 'cue'; k: string } | { t: 'line'; k: string; who: number } | { t: 'over'; won: boolean };
export type Tally = { dealt: number; taken: number; healed: number; perfect: number; parried: number; helped: number; turns: number };
export type Sheaf = { id: number; x: number; z: number; ry: number };

/** somebody in a duel, on either side */
export class Fighter {
  id: number; wait = 0; /** 0 = front, 1 = back */ row: 0 | 1 = 0; spot = { x: 0, z: 0 }; on = new Map<Effect, { n: number; v: number }>(); flowers = 0; /** how often they have been helped up */ risen = 0; /** the last command, to know a habit when there is one */ last = ''; speed = 100; dmg = 1; soak = 1; gifts: Partial<Record<Gift, number>> = {}; cheap = new Set<Skill>(); more = new Map<Skill, number>(); skills: Skill[] = []; out = false; struck = false; saved = false; busy: Go | null = null; tally: Tally = { dealt: 0, taken: 0, healed: 0, perfect: 0, parried: 0, helped: 0, turns: 0 };
  constructor(public b: Body, public who: 'you' | MateId | 'boss' | 'hand', public m: Might | null, public arm: ArmId | null) { this.id = b.id; }
  get us() { return this.who !== 'boss' && this.who !== 'hand'; }
  get up() { return !this.out; }
  get share() { return this.b.hp / this.b.max; }
  has(e: Effect) { return this.on.has(e); }
  v(e: Effect) { return this.on.get(e)?.v ?? 0; }
  gift(g: Gift) { return this.gifts[g] ?? 0; }
}
/** what an officer has to be able to do */
export interface Officer {
  id: OfficerId; moves: Record<string, BossMove>; /** the shares of health at which a phase ends */ at: readonly number[]; /** he has somebody picked out, and his eye can be drawn to somebody else */ marks: boolean;
  /** something of yours reaches him: what, before it is worked out how much it does */ feel?(o: Blow): void; /** somebody makes him look at them */ lured?(f: Fighter): void; /** a blow of his was met in time */ met?(f: Fighter, q: Quality): void; /** somebody bends down to one who is out of it */ bends?(f: Fighter): void; /** the horn */ called?(): void; /** the sound that makes dogs lie down */ piped?(): void;
  /** what comes next, whom it is for, how hard */ intent: { move: string; at: Fighter | null }; /** whom it really goes for, right now */ whom: Fighter | null; phase: number; /** what he has counted to, and how often he has been put off it */ tally?: [n: number, lost: number] | null; weak: readonly Kind[]; /** he won't fall below this share of his health before the phase is over */ floor: number;
  /** what he does while you are still deciding who comes along */ idle(): Go; enter(): Go; act(): Go; change(): Go; fall(): Go; rise(): Go; /** he goes down on one knee */ drop(): Go;
  /** what his own state does to a blow */ takes(k: Kind, o?: Blow): number; /** how hard his move would hit this person right now, before anything they do about it */ threat(f: Fighter): number; weight(move?: string): number; /** somebody else's turn on his side */ hand(f: Fighter): Go; plan(): void; /** what he will do after that, if nothing changes. Only for somebody who has read his book */ ahead(n: number): string[]; /** a new command of yours */ habit(f: Fighter, key: string): void; hollow(f: Fighter): Go;
}
type Fly = { s: Shot; x0: number; z0: number; x1: number; z1: number; t: number; dur: number; done: () => void; bend: number; /** from how far up, and how high it goes on the way */ high: number; arc: number };
export type Plan = { /** the Reeve, if nothing is said */ officer?: OfficerId; /** who stands where: 0 = front */ rows?: Partial<Record<'you' | MateId, 0 | 1>>; seed?: number; auto?: boolean; lvl?: number; /** no entrance */ quick?: boolean; /** he hasn't noticed you: nothing begins before `go` */ wait?: boolean; /** what was done outside beforehand. What isn't said comes from the story */ before?: Partial<Record<FieldWork, boolean>> };

const D = Math.PI / 180;
/** poses that last, and where their clock stops */
const HOLD: Record<string, number> = { downed: 59, kneel: 59, tied: 59, guard: 59, lowwall: 0.6, crossed: 0.36 };
export const DASH = 0.24;
export class Duel {
  us: Fighter[] = []; boss: Fighter; hands: Fighter[] = []; him: Officer; ev: DuelEv[] = []; resolve: number = DUEL.resolve.first; clock = 0; /** real seconds of fighting */ time = 0; mode: 'scene' | 'choose' | 'act' | 'over' = 'scene'; actor: Fighter | null = null; won = false; bar: number = DUEL.brk.bar; broken = false; load = 0; sheaves: Sheaf[] = []; /** whom he has picked out */ mark: Fighter | null = null; /** the horn has been blown */ blown = false; party = new Map<Effect, { n: number; v: number }>(); beats: Beat[] = []; auto: boolean; lvl: number; /** the last ability anybody used */ echo: { id: Skill; by: number } | null = null; flasks: number = DUEL.flasks; /** what finished somebody off last, and what was on the maul */ fatal: { move: string; load: number; id: number; guarded: boolean } | null = null; /** the best single thing anybody did */ best: { id: number; what: string; dmg: number } | null = null; turns = 0; /** people from the village who are out of it */ felled = 0; /** what was done out there before you came */ before: Record<FieldWork, boolean>;
  /** nothing chosen by accident right after a press */ private lock = 0; private halt = 0; private main: Go | null = null; private flies: Fly[] = []; private due: { b: Beat; f: (q: Quality) => void }[] = []; private soon: { t: number; f: () => void }[] = []; private rnd: Rng; private ids = 1; private pause = 0; private ended = false;
  constructor(public g: Fight, o: Plan = {}) {
    const h = g.hero, F = (g.foes = [] as Foe[]); this.rnd = rng((o.seed ?? 1) * 7 + 3); this.auto = !!o.auto; const who = o.officer ?? 'reeve'; this.lvl = Math.max(OFFICER_LVL[who], o.lvl ?? g.grow.lvl); g.notes = []; g.shots = []; g.things = []; g.packs = [];
    const S = g.story.deeds; const out = (w: FieldWork) => prepared(S, w); this.before = { barn: out('barn'), mill: out('mill'), book: out('book'), kennels: out('kennels'), horn: out('horn'), seats: out('seats'), ...o.before }; const boss = new Foe(g.id(), who); boss.lvl = this.lvl; boss.state = 'stalk'; F.push(boss); this.boss = new Fighter(boss, 'boss', null, null); [boss.x, boss.z] = HIM; this.boss.spot = { x: HIM[0], z: HIM[1] };
    this.us.push(this.join(new Fighter(h, 'you', h.m, h.armId), o)); for (const m of g.mates) this.us.push(this.join(new Fighter(m, m.who, m.m, m.armId), o));
    h.dead = false; h.fall = null; h.hp = h.max; h.calm(); h.begin(null); for (const m of g.mates) { m.still(); m.state = 'up'; m.hp = m.max; m.prey = boss; m.post = null; }
    if (this.us.every((f) => f.row === 1)) this.us[0]!.row = 0; this.array(true); boss.face = this.toward(this.boss, this.us[0]!); for (const f of this.us) { f.b.face = this.toward(f, this.boss); f.b.keep(); } boss.keep();
    this.resolve = Math.min(DUEL.resolve.most, DUEL.resolve.first + this.us.reduce((s, f) => s + f.gift('start'), 0)); this.us.forEach((f, n) => { f.wait = (100 / f.speed) * (30 + n * 9 + this.rnd() * 6); }); this.him = who === 'huntmaster' ? new Huntmaster(this) : new Reeve(this); this.boss.wait = 74; this.him.plan(); this.waits = !!o.wait; this.main = o.quick || o.wait ? null : this.him.enter(); if (o.quick) this.mode = 'act'; if (o.wait) this.run(this.boss, this.him.idle());
  }
  /** you are still deciding who stands where */ waits = false;
  /** and now it begins */
  go() { if (!this.waits) return; this.waits = false; this.boss.busy = null; this.main = this.him.enter(); }
  /** somebody goes to the other row before it begins. False when nobody would be left at the front */
  shift(f: Fighter): boolean { if (!this.waits || (f.row === 0 && !this.us.some((o) => o !== f && o.row === 0))) return false; f.row = f.row ? 0 : 1; this.array(); for (const o of this.us) this.home(o); return true; }
  /** what somebody's gear, panes and knacks are worth here */
  private join(f: Fighter, o: Plan): Fighter {
    const g = this.g, h = g.hero, L: Gifts[] = []; /* whoever shoots or looks after others begins at the back */ f.row = o.rows?.[f.who as MateId] ?? (ARM_DUEL[f.arm!].far || (f.who !== 'you' && (f.b as Mate).own.as.kind === 'support') ? 1 : 0); for (const p of f.m!.powers) L.push(POWER_DUEL[p]); for (const t of f.m!.traits) L.push(TRAIT_DUEL[t]);
    if (f.who === 'you') { f.speed = DUEL.speed[h.cls]; [f.dmg, f.soak] = DUEL.hero[h.cls]; f.skills = [h.keys.q, h.keys.e, h.keys.r]; let other = 0; for (const p of f.m!.panes) { const n = NODES[p]; if (!n) continue; if (n.key) for (const a of new Set(Object.values(NODES).flatMap((q) => (q.cls === n.cls && q.light === n.light && q.up ? [q.up] : [])))) f.cheap.add(a); if (n.up) f.more.set(n.up, (f.more.get(n.up) ?? 0) + PANE_DUEL.up); else other++; } L.push({ hit: other * PANE_DUEL.hit, art: other * PANE_DUEL.hit, less: other * PANE_DUEL.less }); }
    else { const m = f.b as Mate, own = m.own, n = own.role, k = DUEL.mate[own.as.kind]; f.speed = DUEL.mates[m.who][n]!; f.dmg = k[0]; f.soak = k[1]; f.skills = [...THREE[m.who]]; for (const t of own.as.does) f.cheap.add(t); for (const id of own.knacks) if (own.has(id)) L.push(KNACK_DUEL[id] ?? {}); }
    for (const q of L) for (const [k, v] of Object.entries(q)) { if (k === 'cheap') f.cheap.add(v as Skill); else if (k === 'more') { const [s, n] = v as [Skill, number]; f.more.set(s, (f.more.get(s) ?? 0) + n); } else f.gifts[k as Gift] = (f.gifts[k as Gift] ?? 0) + (v as number); } f.speed *= 1 + f.gift('quick'); return f;
  }
  // ------------------------------------------------------------------ who and where
  get everybody() { return [...this.us, this.boss, ...this.hands]; }
  by(id: number) { return this.everybody.find((f) => f.id === id) ?? null; }
  get standing() { return this.us.filter((f) => f.up); }
  /** whoever a blow at the front row finds */
  get front() { const L = this.standing, F = L.filter((f) => f.row === 0); return F.length ? F : L; }
  /** really behind somebody, not only on paper */
  behind(f: Fighter) { return f.row === 1 && this.standing.some((o) => o.row === 0); }
  get foes() { return [this.boss, ...this.hands.filter((f) => f.up)]; }
  toward(a: Fighter | { x: number; z: number }, b: Fighter | { x: number; z: number }) { const p = a instanceof Fighter ? a.b : a, q = b instanceof Fighter ? b.b : b; return Math.atan2(q.x - p.x, q.z - p.z); }
  far(a: Fighter, b: Fighter) { return hyp(a.b.x - b.b.x, a.b.z - b.b.z); }
  dice() { return this.rnd(); }
  id() { return ++this.ids; }
  /** everybody's place, by row. now = they are already there */
  array(now = false) {
    const ux = HIM[0] - US[0], uz = HIM[1] - US[1], l = hyp(ux, uz), u = [ux / l, uz / l] as const, c = [-u[1], u[0]] as const; for (const r of [0, 1] as const) { const L = this.us.filter((f) => f.row === r), other = this.us.length - L.length; L.forEach((f, i) => { const s = (i - (L.length - 1) / 2) * (L.length > 3 ? 1.45 : 1.75) + (r && other && L.length === other ? 0.8 : r && other === 1 && L.length === 1 ? 0.95 : 0), back = r * 1.75 + Math.abs(s) * 0.16; f.spot = { x: US[0] + c[0] * s - u[0] * back, z: US[1] + c[1] * s - u[1] * back }; if (now) { f.b.x = f.spot.x; f.b.z = f.spot.z; } }); }
  }
  // ------------------------------------------------------------------ turns
  /** the next n turns, as things stand. With a command: as they would stand after it */
  order(n: number, cmd?: Cmd | null): { f: Fighter; soon: boolean }[] {
    const L = this.everybody.filter((f) => f.up).map((f) => ({ f, w: f.wait })), out: { f: Fighter; soon: boolean }[] = [], a = this.actor && this.mode === 'choose' ? L.find((q) => q.f === this.actor) : null;
    if (a) { out.push({ f: a.f, soon: false }); a.w = (this.weight(a.f, cmd ?? { k: 'strike', at: this.boss.id }) * 100) / this.pace(a.f); if (cmd) { const p = this.pushes(a.f, cmd), q = L.find((x) => x.f === this.boss); if (q && p) q.w += p; } }
    for (let i = 0; out.length < n && i < 40; i++) { const q = L.reduce((x, y) => (y.w < x.w ? y : x)); out.push({ f: q.f, soon: q === a }); const w = q.w; for (const x of L) x.w -= w; q.w = q.f === this.boss ? this.him.weight('') : ((q.f.who === 'hand' ? 170 : 100) * 100) / this.pace(q.f); } return out;
  }
  pace(f: Fighter) { return f.speed * (f.has('blood') ? 1 + f.v('blood') : 1) * (f.has('quiver') ? 1 / 0.5 : 1); }
  /** how far a command pushes its owner back */
  weight(f: Fighter, c: Cmd): number { const W = DUEL.weight, A = f.arm ? ARM_DUEL[f.arm] : null; switch (c.k) { case 'strike': return A?.weight ?? W.strike; case 'cut': return (A?.weight ?? W.strike) * 0.8; case 'guard': return W.guard; case 'flask': return W.flask; case 'row': return W.row; case 'help': return W.help; case 'mark': return W.mark; case 'horn': return W.horn; case 'skill': return SKILL_DUEL[c.id].weight ?? 100; } }
  /** and how far he is pushed by it */
  pushes(f: Fighter, c: Cmd): number { return c.k === 'skill' ? (SKILL_DUEL[c.id].at === 'us' ? 0 : SKILL_DUEL[c.id].push ?? 0) : c.k === 'strike' && c.at === this.boss.id ? f.gift('push') : 0; }
  cost(f: Fighter, id: Skill) { const s = SKILL_DUEL[id]; return s.spend ? Math.max(s.spend, this.resolve) : Math.max(0, s.cost - (f.cheap.has(id) ? 1 : 0)); }
  /** why a command isn't possible right now */
  may(f: Fighter, c: Cmd): 'yes' | 'resolve' | 'nobody' | 'flask' | 'whole' | 'alone' {
    switch (c.k) {
      case 'strike': { const t = this.by(c.at); return t && !t.us && t.up ? 'yes' : 'nobody'; } case 'cut': return this.sheaves.length ? 'yes' : 'nobody'; case 'guard': return 'yes'; case 'mark': return this.mark && this.mark !== f && !f.has('tied') ? 'yes' : 'nobody'; case 'horn': return this.him.called && this.before.horn && !this.blown ? 'yes' : 'nobody'; case 'row': return this.us.length > 1 ? 'yes' : 'alone';
      case 'flask': { const t = this.by(c.at); return this.flasks <= 0 ? 'flask' : !t?.us || t.out ? 'nobody' : t.b.hp >= t.b.max - 0.5 ? 'whole' : 'yes'; } case 'help': { const t = this.by(c.at); return t && t.us && t !== f && (t.out || t.has('tied')) ? 'yes' : 'nobody'; }
      case 'skill': { if (!f.skills.includes(c.id)) return 'nobody'; const s = SKILL_DUEL[c.id], need = s.spend ?? this.cost(f, c.id); if (this.resolve < need) return 'resolve'; if (c.id === 'refrain' && !this.echo) return 'nobody'; if (s.at === 'foe') { const t = this.by(c.at ?? this.boss.id); return t && !t.us && t.up ? 'yes' : 'nobody'; } if (s.at === 'friend') { const t = this.by(c.at ?? f.id); return t?.us && t.up ? 'yes' : 'nobody'; } return 'yes'; }
    }
  }
  /** the player has decided */
  give(c: Cmd): boolean { const f = this.actor; if (this.mode !== 'choose' || !f || this.clock < this.lock || this.may(f, c) !== 'yes') return false; this.mode = 'act'; this.ev.push({ t: 'cmd', id: f.id, cmd: c }); this.main = this.turn(f, c); return true; }
  get ready() { return this.mode === 'choose' && this.clock >= this.lock; }
  private *turn(f: Fighter, c: Cmd): Go {
    while (f.busy) yield; f.tally.turns++; this.turns++; const w = (this.weight(f, c) * 100) / this.pace(f), key = c.k === 'skill' ? c.id : c.k; this.him.habit(f, key);
    if (c.k === 'skill') { const s = SKILL_DUEL[c.id], pay = this.cost(f, c.id), twice = f.has('round') ? f.v('round') : 0; this.gain(-pay, f); yield* arts[c.id](this, f, { at: this.by(c.at ?? 0) ?? (s.at === 'friend' ? f : this.boss), k: 1, spent: pay }); if (c.id !== 'refrain') this.echo = { id: c.id, by: f.id }; if (twice && c.id !== 'round' && f.up && this.boss.b.hp > 0) { this.use(f, 'round'); yield* this.wait(0.12); yield* arts[c.id](this, f, { at: this.by(c.at ?? 0)?.up ? this.by(c.at!)! : s.at === 'friend' ? f : this.boss, k: twice, spent: Math.ceil(pay * 0.6), again: true }); } }
    else if (c.k === 'strike') { yield* strike(this, f, this.by(c.at)!); this.gain(1 + (f.has('harvest') ? 1 : 0), f); if (f.has('quiver')) f.on.get('quiver')!.n = Math.max(1, f.on.get('quiver')!.n); } else if (c.k === 'cut') { yield* this.cut(f); this.gain(1, f); }
    else if (c.k === 'guard') { this.gain(1, f); this.put(f, 'guard', 1, DUEL.guard * (1 - f.gift('guard'))); if (f.has('tied')) { this.free(f); } this.g.ev.push(f.who === 'you' ? { t: 'swing', move: 'guard', charge: 0 } : { t: 'mateMove', id: f.id, move: 'crossed', x: f.b.x, z: f.b.z }); f.b.begin('guard'); for (let t = 0; t < 0.36; t += STEP) { f.b.mt += STEP; yield; } }
    else if (c.k === 'flask') { this.flasks--; const t = this.by(c.at)!; yield* this.drink(f, t); } else if (c.k === 'row') { f.row = f.row ? 0 : 1; this.array(); for (const o of this.us) if (o !== f && o.up) this.home(o); yield* this.back(f); }
    else if (c.k === 'help') yield* this.help(f, this.by(c.at)!); else if (c.k === 'mark') yield* this.look(f); else if (c.k === 'horn') yield* this.horn(f);
    f.wait += w;
  }
  /** two steps forward, both arms up: here I am */
  private *look(f: Fighter): Go { const a = this.toward(f, this.boss); yield* this.dash(f, { x: f.b.x + Math.sin(a) * 1.1, z: f.b.z + Math.cos(a) * 1.1 }, 0.2); f.b.face = this.toward(f, this.boss); yield* this.play(f, 'lookhere', [[0.22, () => { this.ev.push({ t: 'cue', k: 'look' }); this.him.lured?.(f); }]], { end: 0.62 }); this.home(f); }
  /** one long note, the way it is blown when everybody may go home */
  private *horn(f: Fighter): Go { this.blown = true; f.b.face = this.toward(f, this.boss); yield* this.play(f, 'hornblow', [[0.4, () => { this.ev.push({ t: 'horn', id: f.id }); }], [1.0, () => this.him.called?.()]], { end: 1.5 }); this.home(f); }
  gain(n: number, f: Fighter) { const was = this.resolve; this.resolve = clamp(this.resolve + n, 0, DUEL.resolve.most); if (this.resolve !== was) this.ev.push({ t: 'resolve', n: this.resolve - was, by: f.id }); }
  private *advance(): Go {
    if (this.pause > 0) { yield* this.wait(this.pause); this.pause = 0; } if (this.ends) { this.won = this.boss.b.hp <= 0; this.mode = 'scene'; yield* this.last(); return; } const B = this.boss.b as Foe;
    if (this.turning) { this.mode = 'scene'; while (this.us.some((f) => f.busy)) yield; if (this.broken) { this.broken = false; } for (const e of ['trophy', 'rain', 'lime', 'open', 'nail', 'hawk', 'jar', 'drowsy', 'weak'] as const) this.take(this.boss, e); yield* this.him.change(); this.bar = DUEL.brk.bar; this.mode = 'act'; for (const f of this.standing) f.wait = Math.min(f.wait, 60); this.him.plan(); return; }
    const L = this.everybody.filter((f) => f.up), f = L.reduce((a, b) => (b.wait < a.wait ? b : a)), w = f.wait; for (const o of L) o.wait -= w; this.actor = f; this.ev.push({ t: 'turn', id: f.id });
    if (f === this.boss) { this.mode = 'act'; while (f.busy) yield; if (this.broken) { yield* this.him.rise(); this.broken = false; this.bar = DUEL.brk.bar; this.ev.push({ t: 'risen' }); this.boss.wait += 58; this.tick(); return; } yield* this.suffer(); if (B.hp <= 0 || this.broken || this.turning) return; const k = this.him.weight(this.him.intent.move); yield* this.him.act(); this.boss.wait += k; this.tick(); if (!this.broken) this.him.plan(); return; }
    if (f.who === 'hand') { this.mode = 'act'; yield* this.him.hand(f); f.wait += 170 / (f.speed / 100); return; }
    // one of yours
    for (const [e, q] of f.on) if (EFFECTS[e][0] === 'own' && --q.n <= 0) this.take(f, e); if (f.gift('own')) this.heal(f, f.b.max * f.gift('own'), f, true);
    if (f.has('tied')) { this.mode = 'act'; while (f.busy) yield; this.ev.push({ t: 'shake', id: f.id }); yield* this.pose(f, 'stagger', 0.5); this.free(f); f.wait += 80; return; } if (f.flowers >= 3) { this.mode = 'act'; while (f.busy) yield; this.ev.push({ t: 'hollow', id: f.id }); yield* this.him.hollow(f); f.flowers = 0; this.ev.push({ t: 'flower', id: f.id, n: 0 }); f.wait += DUEL.weight.hollow; return; }
    this.lock = this.clock + 0.22; this.mode = 'choose';
  }
  /** everybody down, or him */
  private get ends() { return this.boss.b.hp <= 0 || !this.standing.length; }
  /** he has lost all he can lose before he changes */
  private get turning() { return this.him.floor > 0 && this.boss.b.hp <= Math.ceil(this.boss.b.max * this.him.floor); }
  private *last(): Go { while (this.us.some((f) => f.busy)) yield; if (this.won) yield* this.him.fall(); else { yield* this.wait(1.6); } this.mode = 'over'; this.ended = true; this.ev.push({ t: 'over', won: this.won }); }
  /** what he has on him hurts him before he does anything */
  private *suffer(): Go { const B = this.boss; for (const [e, kind, what] of [['rain', 'pierce', 'weather'], ['lime', 'fire', 'lime']] as const) if (B.has(e)) { this.chip(B, B.v(e), kind, what); yield* this.wait(0.28); if (B.b.hp <= 0) return; } }
  /** he has had his turn: everything that lasts for his turns is a turn older. Whoever put a hawk up sees it come down */
  private tick() {
    const B = this.boss; if (B.has('hawk') && B.b.hp > 0) { this.g.ev.push({ t: 'stoop', id: B.id, x: B.b.x, z: B.b.z, a: this.g.hero.face, n: 1 }); this.later(0.3, () => this.chip(B, B.v('hawk'), 'slash', 'hawk')); }
    for (const f of this.us) for (const [e, q] of f.on) if (EFFECTS[e][0] === 'his' && --q.n <= 0) { if (e === 'oath') this.settle(f); this.take(f, e); } for (const [e, q] of this.party) if (EFFECTS[e][0] === 'his' && --q.n <= 0) this.lift(e); for (const [e, q] of B.on) if (EFFECTS[e][0] === 'his' && --q.n <= 0) this.take(B, e);
  }
  // ------------------------------------------------------------------ effects
  put(f: Fighter, e: Effect, n: number, v = 0) { f.on.set(e, { n, v }); this.ev.push({ t: 'effect', id: f.id, e, on: true }); if (e === 'dare') this.him.lured?.(f); }
  take(f: Fighter, e: Effect) { if (f.on.delete(e)) this.ev.push({ t: 'effect', id: f.id, e, on: false }); }
  /** something that is good for one use. Returns what it was worth */
  use(f: Fighter, e: Effect) { const q = f.on.get(e); if (!q) return 0; if (--q.n <= 0) this.take(f, e); return q.v; }
  raise(e: Effect, n: number, v = 0) { this.party.set(e, { n, v }); this.ev.push({ t: 'effect', id: -1, e, on: true }); }
  lift(e: Effect) { if (this.party.delete(e)) this.ev.push({ t: 'effect', id: -1, e, on: false }); }
  free(f: Fighter) { this.take(f, 'tied'); this.ev.push({ t: 'tied', id: f.id, on: false }); }
  /** health put off by an oath comes due, less what you have already worked off */
  private settle(f: Fighter) { const owed = f.v('oath') - 1; if (owed >= 1 && f.up) { const n = Math.min(f.b.hp - 1, owed); f.b.hp -= n; this.g.ev.push(f.who === 'you' ? { t: 'over', what: 'oath' } : { t: 'heal', n: 0 }); } }
  heal(f: Fighter, n: number, by: Fighter, quiet = false) { if (f.out) return 0; n *= 1 + (by === f && quiet ? 0 : by.gift('heal')); const a = Math.round(Math.min(f.b.max - f.b.hp, n)); if (a <= 0) return 0; f.b.hp += a; by.tally.healed += a; this.ev.push({ t: 'heal', id: f.id, n: a }); return a; }
  // ------------------------------------------------------------------ your blows
  /** one blow of yours reaches somebody. Returns what it did */
  blow(f: Fighter, t: Fighter, o: Blow): number {
    if (t.out || t.b.hp <= 0) return 0; const B = this.boss, boss = t === B; if (boss) this.him.feel?.(o); const S = DUEL, d = this.toward(f, t), crit0 = o.sure || (boss && B.has('drowsy')) || f.has('sure'), A = f.arm ? ARM_DUEL[f.arm] : null; if (boss && B.has('drowsy')) this.take(B, 'drowsy');
    const Q = o.q ?? 'plain', timed = Q === 'perfect' ? 1 + S.press.ours[1] : Q === 'good' ? 1 + S.press.ours[0] : 1, crit = !!crit0 || (!o.dull && this.rnd() < f.m!.crit + f.gift('crit') / 100); let n = S.unit * o.power * f.m!.hit * f.dmg * timed * (0.97 + 0.06 * this.rnd());
    n *= 1 + (o.strike ? f.gift('hit') : f.gift('art')) + (o.skill ? f.more.get(o.skill) ?? 0 : 0); if (this.behind(f)) n *= (o.reach || A?.far || A?.long ? 1 : S.back.dealt) * (1 + f.gift('back')); if (crit) n *= Math.max(S.crit, 1 + f.m!.critd * 0.75);
    if (boss) { const s = B.share; n *= (this.broken ? S.broken : 1) * (1 + B.v('trophy')) * (1 + B.v('open')) * (1 + B.v('jar')) * this.him.takes(o.kind, o) * (s < 0.34 ? 1 + f.gift('low') : 1) * (s > 0.67 ? 1 + f.gift('high') : 1); if (B.has('jar')) this.take(B, 'jar'); if (o.strike && !f.struck && f.gift('open')) n *= 1 + f.gift('open'); }
    if (o.strike) f.struck = true; n = Math.max(1, Math.round(n)); return this.wound(f, t, n, { ...o, crit, d }, (o.power / 100) * (Q === 'perfect' ? 1.25 : 1) * (o.brk ?? 1) * (1 + f.gift('brk')));
  }
  /** damage from something that is on somebody: arrows, lime, a hawk */
  chip(t: Fighter, power: number, kind: Kind, what: string) { if (t.out || t.b.hp <= 0) return; const f = this.us[0]!, n = Math.max(1, Math.round(DUEL.unit * power * f.m!.hit * (t === this.boss ? this.him.takes(kind) * (this.broken ? DUEL.broken : 1) : 1))); this.wound(f, t, n, { power, kind, move: what, order: 0, crit: false, d: this.toward(f, t), force: 'light', stop: 0 }, power / 100); }
  private wound(f: Fighter, t: Fighter, n: number, o: Omit<Blow, 'kind'> & { kind: Kind; crit: boolean; d: number }, power: number): number {
    const boss = t === this.boss, b = t.b as Foe, floor = boss ? Math.ceil(b.max * this.him.floor) : 0, real = Math.min(n, Math.max(0, b.hp - floor)); b.hp -= real; f.tally.dealt += n; if (o.main !== false && (!this.best || n > this.best.dmg)) this.best = { id: f.id, what: o.skill ?? 'strike', dmg: n }; const s = Math.sin(o.d + (o.side ?? 0)), c = Math.cos(o.d + (o.side ?? 0)), kill = b.hp <= 0, force: Force = o.force ?? o.x?.force ?? 'medium'; b.hitDone = true;
    this.g.ev.push({ t: 'hit', id: t.id, x: b.x, z: b.z, dx: s, dz: c, force, dmg: n, back: false, crit: o.crit, move: o.move, kill: kill && !boss, order: o.order, side: o.side ?? 0, ...(f.who === 'you' ? {} : { by: f.id }) });
    if (f.has('oath')) f.on.get('oath')!.v = Math.max(1, f.v('oath') - n * 0.5); if (f.has('blood')) this.heal(f, n * 0.09, f, true);
    if (boss) { const weak = this.him.weak.includes(o.kind); if (!this.broken && b.hp > floor) { this.bar -= power * (weak ? DUEL.brk.weak : DUEL.brk.other); if (this.bar <= 0) { this.bar = 0; this.broken = true; this.ev.push({ t: 'broken' }); if (this.boss.has('trophy')) this.gain(3, f); this.stop(0.16); this.run(this.boss, this.him.drop()); } } if (!this.broken && !this.acting(this.boss) && force !== 'light' && !this.boss.busy) this.run(this.boss, this.flinch(this.boss, force === 'heavy' ? 'reel' : 'flinch', force === 'heavy' ? 0.5 : 0.3)); }
    else if (kill) { this.felled++; t.out = true; b.state = 'dead'; b.st = 0; b.begin(null); const l = force === 'heavy' ? 3.4 : 2; b.fall = { push: [s * l, 1.6, c * l], height: 0.6 + this.rnd() * 0.3, spin: (this.rnd() - 0.5) * 6, id: this.id() }; this.ev.push({ t: 'hand', id: t.id, what: 'gone' }); this.later(0.85, () => { b.atkName = 'gone'; this.g.ev.push({ t: 'burst', id: b.id, x: b.x, z: b.z, dx: 0, dz: 0, big: false }); }); this.later(1.9, () => { this.g.foes = this.g.foes.filter((q) => q !== b); }); if (f.has('harvest')) this.gain(1, f); }
    else this.run(t, this.flinch(t, 'stagger', 0.5));
    return n;
  }
  /** strikes at the sheaves */
  fell(n: number, by: Fighter | null) { const L = [...this.sheaves].sort((a, b) => (by ? hyp(a.x - by.b.x, a.z - by.b.z) - hyp(b.x - by.b.x, b.z - by.b.z) : 0)).slice(0, n); for (const s of L) { this.sheaves.splice(this.sheaves.indexOf(s), 1); this.ev.push({ t: 'sheaf', id: s.id, x: s.x, z: s.z, how: 'cut' }); } return L.length; }
  private *cut(f: Fighter): Go {
    const s = [...this.sheaves].sort((a, b) => hyp(a.x - f.b.x, a.z - f.b.z) - hyp(b.x - f.b.x, b.z - f.b.z))[0]!, a = this.toward(f, s), A = ARM_DUEL[f.arm!], m = A.moves[0]!, d = moveOf(m)!, t0 = d.hits[0]?.t0 ?? d.shots?.[0]?.t ?? d.cast ?? 0.2; if (A.far) { f.b.face = a; const q = this.beat(this.clock + 0.1 + t0 + 0.2, true, f); void q; yield* this.wait(0.1); this.when(q, () => { this.fell(2, f); this.stop(0.05); }); yield* this.play(f, m, [[t0, () => this.loose(f, 'arrow', s, 0.2, () => {})]]); }
    else { const q = this.beat(this.clock + DASH + t0, true, f); yield* this.dash(f, { x: s.x - Math.sin(a) * 1.5, z: s.z - Math.cos(a) * 1.5 }); f.b.face = a; this.when(q, () => { this.fell(2, f); this.stop(0.06); }); yield* this.play(f, m, [[t0, () => this.landed(f, m, 0)]]); } this.home(f);
  }
  // ------------------------------------------------------------------ his blows
  /** who a move of his really reaches, once everybody has stood where they want to stand */
  reach(on: 'one' | 'row' | 'all' | 'none', at: Fighter | null): Fighter[] {
    const U = this.standing, wall = U.find((f) => f.has('wall')), cross = U.find((f) => f.has('cross')); if (on === 'none' || !U.length) return []; if (wall) return [wall]; if (on === 'all') return U; if (on === 'one') { const dare = U.filter((f) => f.has('dare')).pop(); return [cross ?? dare ?? (at?.up ? at : null) ?? this.front[0]!]; } const F = this.front; return cross && !F.includes(cross) ? [cross, ...F.slice(1)] : F;
  }
  /** one blow of his lands. big = nothing but standing there counts against it */
  hurt(L: Fighter[], dmg: number, o: { move: string; q: Quality; sign?: boolean; n?: number; last?: boolean; heavy?: boolean }): number {
    const P = DUEL.press, B = this.boss.b, W = this.party; let sum = 0, first = true; if (this.boss.has('weak')) dmg *= 1 - this.use(this.boss, 'weak');
    const straw = W.has('straw'); if (straw) { const v = W.get('straw')!.v; this.lift('straw'); this.ev.push({ t: 'saved', id: L[0]!.id, why: 'straw' }); this.blast(v, 'fire', 'strawman'); this.g.decoy = null; return 0; }
    const gate = W.has('gate') ? W.get('gate')!.v : 0; if (gate) { this.lift('gate'); this.ev.push({ t: 'saved', id: L[0]!.id, why: 'gate' }); dmg *= 1 - gate; }
    for (const f of L) {
      const a = this.toward(this.boss, f), dx = Math.sin(a), dz = Math.cos(a), m = f.b; if (f.out) continue; const slip = f.has('dodge') || f.has('feint'); if (slip && o.sign) { this.take(f, 'dodge'); this.take(f, 'feint'); } else if (slip) { const e = f.has('dodge') ? 'dodge' : 'feint'; this.take(f, e); if (e === 'feint') this.put(f, 'sure', 1); this.ev.push({ t: 'saved', id: f.id, why: 'dodge' }); if (f.who === 'you') this.g.ev.push({ t: 'aside', x: m.x, z: m.z, dx, dz }); this.run(f, this.sidestep(f)); continue; }
      let n = dmg * f.soak * f.m!.soak * (1 - f.gift('less')) * (1 - Math.max(0, ...this.standing.map((q) => q.gift('all')))) * (0.97 + 0.06 * this.rnd()); if (this.behind(f) && !o.sign) n *= DUEL.back.taken; for (const e of ['banner', 'apron'] as const) if (W.has(e)) n *= 1 - W.get(e)!.v; if (f.has('dare')) n *= 1 - f.v('dare'); const held = f.has('wall') ? f.v('wall') : f.has('cross') ? f.v('cross') : f.has('guard') ? (f === this.mark ? 1 - (1 - f.v('guard')) * HUNT.guard : f.v('guard')) : 1; n *= held; if (f === this.mark && (this.auto ? this.rnd() < 0.5 : o.q === 'held' || o.q === 'parry')) this.him.met?.(f, o.q); if (slip) n *= 0.5;
      if (o.q === 'parry') { if (first) this.riposte(f); first = false; this.g.ev.push(f.who === 'you' ? { t: 'block', dx, dz, perfect: true, x: m.x + dx * -0.5, z: m.z + dz * -0.5 } : { t: 'mateHurt', id: f.id, x: m.x, z: m.z, dx, dz, heavy: false, held: true, dmg: 0 }); continue; }
      if (this.auto) n *= o.sign ? (1 + P.sign) / 2 : P.auto[1]; else if (o.q === 'held') n *= o.sign ? P.sign : P.half; if (f.has('oath')) { const q = f.on.get('oath')!; q.v += n * 0.5; n *= 0.5; } n = Math.max(1, Math.round(n)); const heavy = !!o.heavy || n > m.max * 0.22, soft = held < 1 || o.q === 'held';
      if (n >= m.hp) { if (f.has('last')) n = Math.max(0, m.hp - 1); else if (f.has('vow')) { this.take(f, 'vow'); n = Math.max(0, m.hp - 1); this.later(0.5, () => this.heal(f, m.max * 0.3, f, true)); } else if (f.gift('save') && !f.saved) { f.saved = true; n = Math.max(0, m.hp - 1); this.g.ev.push({ t: 'notyet', x: m.x, z: m.z }); } } n = Math.min(n, m.hp); m.hp -= n; sum += n; f.tally.taken += n;
      if (f.who === 'you') { if (soft) this.g.ev.push({ t: 'block', dx, dz, perfect: false, x: m.x - dx * 0.4, z: m.z - dz * 0.4 }); this.g.ev.push({ t: 'hurt', dmg: n, dx, dz, heavy: heavy && !soft }); } else this.g.ev.push({ t: 'mateHurt', id: f.id, x: m.x, z: m.z, dx, dz, heavy: heavy && !soft, held: soft, dmg: n });
      if (f.has('wall')) { this.take(f, 'wall'); this.later(0.12, () => this.shove(f)); } if (f.has('cross')) this.take(f, 'cross'); if (m.hp <= 0) this.fallen(f, o.move, held < 1); else if (!soft || heavy) this.run(f, this.knocked(f, dx, dz, heavy ? 1.3 : 0.55, soft)); else { m.kx += dx * (heavy ? 5 : 2.4); m.kz += dz * (heavy ? 5 : 2.4); }
    }
    if (L.some((f) => f.has('dare')) && o.last !== false) for (const f of L) this.use(f, 'dare'); this.stop(o.heavy ? 0.12 : 0.06); void B; if (W.has('wire') && o.last !== false && !this.broken) { const q = W.get('wire')!; this.lift('wire'); this.g.wires = []; this.later(0.16, () => { this.g.ev.push({ t: 'trip', id: this.boss.id, x: B.x, z: B.z }); this.chip(this.boss, q.v, 'blunt', 'wire'); this.put(this.boss, 'jar', 1, 0.3); }); } if (W.has('loop') && o.last !== false && !this.broken) { const q = W.get('loop')!; this.lift('loop'); this.g.snares = []; this.later(0.16, () => { this.g.ev.push({ t: 'trip', id: this.boss.id, x: B.x, z: B.z }); this.chip(this.boss, q.v, 'blunt', 'loop'); this.boss.wait += SKILL_DUEL.loop.w!; }); } return sum;
  }
  /** everything around takes some of it */
  private blast(v: number, kind: Kind, what: string) { this.g.ev.push({ t: 'blast', what: 'straw', x: this.g.decoy?.x ?? this.boss.b.x, z: this.g.decoy?.z ?? this.boss.b.z, r: 3 }); for (const f of this.foes) this.chip(f, v, kind, what); }
  private fallen(f: Fighter, move: string, guarded: boolean) { f.out = true; f.on.clear(); f.flowers = 0; this.fatal = { move, load: this.load, id: f.id, guarded }; this.ev.push({ t: 'down', id: f.id }); if (f.who === 'you') { this.g.ev.push({ t: 'mateDown', id: f.id, who: 'hob', x: f.b.x, z: f.b.z }); } else this.g.ev.push({ t: 'mateDown', id: f.id, who: f.who as MateId, x: f.b.x, z: f.b.z }); if (f.b !== this.g.hero) (f.b as Mate).state = 'down'; f.busy = null; f.b.kx = f.b.kz = 0; if (this.mark === f) { this.mark = null; this.ev.push({ t: 'mark', id: 0 }); } if (this.him.intent.at === f) this.him.plan(); }
  /** a parry turns into a blow of your own, right where you stand */
  private riposte(f: Fighter) { f.tally.parried++; this.gain(1, f); this.boss.wait += DUEL.parry.push; const A = ARM_DUEL[f.arm!]; this.later(0.05, () => { if (f.up) this.run(f, this.answer(f, A.kind)); }); }
  private *answer(f: Fighter, kind: Kind): Go { const A = ARM_DUEL[f.arm!], m = A.moves[0]!, d = moveOf(m)!, x = d.hits[0], t0 = x?.t0 ?? d.shots?.[0]?.t ?? d.cast ?? 0.12; f.b.face = this.toward(f, this.boss); yield* this.play(f, m, [[t0, () => { this.landed(f, m, 0); this.blow(f, this.boss, { power: DUEL.parry.power * (1 + f.gift('parry')), kind, x, move: m, order: 0, strike: true, main: false, reach: true }); this.stop(0.07); }]]); this.home(f); }
  /** the share of their health somebody gets back when they are helped up now */
  rising(f: Fighter) { return DUEL.up * DUEL.again ** f.risen; }
  private shove(f: Fighter) { this.run(f, this.push(f)); }
  private *push(f: Fighter): Go { const m = f.who === 'you' ? 'shove' : ARM_DUEL[f.arm!].moves[0]!, x = moveOf(m)!.hits[0]; f.b.face = this.toward(f, this.boss); yield* this.play(f, m, [[x?.t0 ?? 0.1, () => { this.landed(f, m, 0); this.blow(f, this.boss, { power: SKILL_DUEL.lowwall.w!, kind: 'blunt', x, move: m, order: 0, skill: 'lowwall', reach: true, main: false }); this.boss.wait += 12; this.stop(0.07); }]]); this.home(f); }
  // ------------------------------------------------------------------ presses
  beat(at: number, ours: boolean, on: Fighter, sign = false): Beat { const b: Beat = { id: this.id(), at, ours, sign, on: on.id, pressed: null, how: null, q: null, spoilt: false }; this.beats.push(b); return b; }
  /** what happens when the blow lands, once it is clear how well it was timed */
  when(b: Beat, f: (q: Quality) => void) { this.due.push({ b, f }); }
  press(how: 'hit' | 'guard' | 'parry') {
    if (this.auto) return; const P = DUEL.press, b = this.beats.filter((q) => !q.q && !q.spoilt && q.pressed === null && this.clock > q.at - P.shown && (how === 'hit') === q.ours).sort((a, c) => a.at - c.at)[0]; if (!b) return; const d = this.clock - b.at, early = b.ours ? P.good : how === 'parry' ? P.parry : P.held; b.how = how; if (d < -early) { b.spoilt = true; this.ev.push({ t: 'early', beat: b }); return; } b.pressed = d;
  }
  private judge(b: Beat): Quality { const P = DUEL.press, d = b.pressed; if (d === null || b.spoilt) return 'plain'; if (b.ours) return Math.abs(d) <= P.perfect ? 'perfect' : 'good'; return b.how === 'parry' && !b.sign ? 'parry' : 'held'; }
  // ------------------------------------------------------------------ one step
  step() {
    const g = this.g; g.time += STEP; this.time += STEP; for (const f of this.everybody) f.b.keep(); for (const s of g.shots) { s.px = s.x; s.pz = s.z; } if (this.halt > 0) { this.halt -= STEP; return; }
    this.clock += STEP; for (const f of this.everybody) { const b = f.b; b.vx = b.vz = 0; if (Math.abs(b.kx) + Math.abs(b.kz) > 0.02) { const k = Math.exp(-11 * STEP); b.x += b.kx * STEP; b.z += b.kz * STEP; b.kx *= k; b.kz *= k; } if (f.who === 'hand' || f === this.boss) (b as Foe).st += STEP; else if (f.b !== g.hero) (b as Mate).st += STEP; }
    for (const q of this.soon) q.t -= STEP; if (this.soon.length) for (const q of this.soon.filter((x) => x.t <= 0)) { this.soon.splice(this.soon.indexOf(q), 1); q.f(); } this.air();
    for (const f of this.everybody) if (f.busy) { if (f.busy.next().done) f.busy = null; } for (const f of this.everybody) this.hold(f); if (!this.main && !this.ended && !this.waits && this.mode !== 'choose') this.main = this.advance(); if (this.main && this.main.next().done) this.main = null;
    for (const q of [...this.due]) { const b = q.b; if (this.clock < b.at) continue; if (b.pressed === null && !b.spoilt && !this.auto && this.clock < b.at + DUEL.press.late) continue; this.due.splice(this.due.indexOf(q), 1); b.q = this.judge(b); const f = this.by(b.on); if (f && b.q !== 'plain') { if (b.q === 'perfect') f.tally.perfect++; this.ev.push({ t: 'press', beat: b, q: b.q }); } q.f(b.q); } this.beats = this.beats.filter((b) => this.clock < b.at + 0.4);
    const h = g.hero; h.lastHit = 0; if (this.mode === 'choose' && this.actor && !this.actor.busy) this.rest(this.actor);
  }
  /** what somebody does with their body as long as something is on them */
  private held(f: Fighter): string | null { return f.out ? (f.us ? 'downed' : null) : f === this.boss ? (this.broken ? 'kneel' : null) : f.has('tied') ? 'tied' : f.has('wall') ? 'lowwall' : f.has('cross') ? 'crossed' : f.has('guard') ? 'guard' : null; }
  private hold(f: Fighter) { if (f.busy || (this.actor === f && this.mode === 'act' && !f.out) || this.mode === 'over') return; const b = f.b, m = this.held(f); if (m) { if (b.move !== m) b.begin(m); b.mt = Math.min(HOLD[m]!, b.mt + STEP); } else if (b.move && b.move in HOLD) b.begin(null); }
  /** nobody stands with their back to him */
  private rest(f: Fighter) { f.b.face = turn(f.b.face, this.toward(f, this.boss), 6 * STEP); }
  stop(t: number) { this.halt = Math.max(this.halt, t * this.g.feel); }
  later(t: number, f: () => void) { this.soon.push({ t, f }); }
  /** something somebody does by themselves, while others have their turn. It replaces what they were doing */
  run(f: Fighter, s: Go) { f.busy = s; }
  /** is it his script that is running, and is he in the middle of a move? */
  acting(f: Fighter) { return this.actor === f && this.mode === 'act'; }
  private air() { const g = this.g; for (const q of [...this.flies]) { q.t += STEP; const u = clamp(q.t / q.dur), s = q.s, dx = q.x1 - q.x0, dz = q.z1 - q.z0, k = Math.sin(u * Math.PI) * q.bend; s.t = q.t; s.x = q.x0 + dx * u + dz * k; s.z = q.z0 + dz * u - dx * k; s.flown = hyp(dx, dz) * u; if (q.high || q.arc) { s.up = q.high * (1 - u) + q.arc * 4 * u * (1 - u); s.rise = (q.arc * 4 * (1 - 2 * u) - q.high) / q.dur; } if (u < 1) continue; this.flies.splice(this.flies.indexOf(q), 1); g.shots.splice(g.shots.indexOf(s), 1); q.done(); } }
  /** something flies from somebody to a place and is there after `dur` seconds */
  loose(f: Fighter, kind: ShotKind, to: Fighter | { x: number; z: number }, dur: number, done: () => void, o: { hand?: 'L' | 'R'; bend?: number; from?: { x: number; z: number }; pitch?: number; wide?: number; off?: number; high?: number; arc?: number } = {}): Shot {
    const g = this.g, p = to instanceof Fighter ? to.b : to, a = Math.atan2(p.x - f.b.x, p.z - f.b.z), side = o.off ?? 0, from = o.from ?? { x: f.b.x + Math.sin(a) * 0.75, z: f.b.z + Math.cos(a) * 0.75 }, x1 = p.x + Math.cos(a) * side - Math.sin(a) * 0.45, z1 = p.z - Math.sin(a) * side - Math.cos(a) * 0.45, l = hyp(x1 - from.x, z1 - from.z) || 1, v = l / dur;
    const s: Shot = { id: g.id(), kind, x: from.x, z: from.z, px: from.x, pz: from.z, vx: ((x1 - from.x) / l) * v, vz: ((z1 - from.z) / l) * v, t: 0, life: dur + 1, mine: f.us, by: f.who === 'you' ? 0 : f.id, dmg: 0, hits: new Set(), left: 1, aim: to instanceof Fighter ? to.id : 0, pitch: o.pitch ?? 0, flown: 0, wide: o.wide, move: f.b.move ?? undefined }; g.shots.push(s); if (kind === 'note') g.ev.push({ t: 'note', id: s.id, x: s.x, z: s.z, dx: Math.sin(a), dz: Math.cos(a), pitch: s.pitch }); else if (f.us && f.who !== 'you') g.ev.push({ t: 'mateShot', id: f.id, shot: s.id, kind, move: f.b.move ?? '', x: s.x, z: s.z, dx: Math.sin(a), dz: Math.cos(a) }); else if (!f.us) this.ev.push({ t: 'loose', id: f.id, shot: s.id, kind, x: s.x, z: s.z, dx: Math.sin(a), dz: Math.cos(a) }); else if (kind !== 'hook' && kind !== 'bright') g.ev.push({ t: 'shot', id: s.id, kind, x: s.x, z: s.z, dx: Math.sin(a), dz: Math.cos(a), hand: o.hand ?? 'R' }); this.flies.push({ s, x0: from.x, z0: from.z, x1, z1, t: 0, dur, done, bend: o.bend ?? 0, high: o.high ?? 0, arc: o.arc ?? 0 }); if (o.high) s.up = o.high; return s;
  }
  // ------------------------------------------------------------------ bodies
  *wait(t: number): Go { for (; t > 0; t -= STEP) yield; }
  /** the picture of somebody in a move, once around: at certain moments something happens. Ends when the move is over, or at `end` */
  *play(f: Fighter, m: string, at: [number, () => void][] = [], o: { rate?: number; end?: number; slide?: [number, number, number] } = {}): Go {
    const b = f.b, d = moveOf(m), rate = o.rate ?? 1, end = o.end ?? d?.next ?? 0.5, s = o.slide; if (b.move !== m || b.mt > 0) b.begin(m); if (f.who === 'you') { this.g.hero.rate = this.g.hero.base = rate; this.g.ev.push({ t: 'swing', move: m, charge: 0 }); } else if (f.us) this.g.ev.push({ t: 'mateMove', id: f.id, move: m, x: b.x, z: b.z }); const L = [...at]; for (let t = 0; t < end; ) { const n = t + STEP * rate; if (s && n > s[0] && t < s[1]) { const u = (q: number) => ss(-0.25, 1, (q - s[0]) / (s[1] - s[0])), k = ((u(Math.min(s[1], n)) - u(Math.max(s[0], t))) * s[2]) / (1 - u(s[0])); b.x += Math.sin(b.face) * k; b.z += Math.cos(b.face) * k; } t = b.mt = n; while (L.length && L[0]![0] <= t) L.shift()![1](); yield; }
  }
  /** a move that is only a picture: raising a shield, being shaken */
  *pose(f: Fighter, m: string, secs: number): Go { f.b.begin(m); for (let t = 0; t < secs; t += STEP) { f.b.mt += STEP; yield; } f.b.begin(null); }
  /** in one leap to somewhere else, face forwards or backwards */
  *dash(f: Fighter, to: { x: number; z: number }, secs = DASH, look?: number): Go {
    const b = f.b, x0 = b.x, z0 = b.z, dx = to.x - x0, dz = to.z - z0, l = hyp(dx, dz); if (l < 0.25) return; const a = Math.atan2(dx, dz), face = look ?? a, rel = wrap(a - face), m = Math.abs(rel) > 2.25 ? 'dashB' : Math.abs(rel) < 0.8 ? 'dashF' : rel > 0 ? 'dashL' : 'dashR'; b.face = face; b.begin(m); if (f.who === 'you') this.g.ev.push({ t: 'dash', x: x0, z: z0, dx: dx / l, dz: dz / l, cut: false }); else if (f.us) this.g.ev.push({ t: 'mateHop', id: f.id, x: x0, z: z0, dx: dx / l, dz: dz / l });
    for (let t = 0; t < secs; ) { t += STEP; const u = clamp(t / secs), k = 1 - (1 - u) ** 1.6; b.x = x0 + dx * k; b.z = z0 + dz * k; b.vx = (dx / secs) * 1.2 * (1 - u); b.vz = (dz / secs) * 1.2 * (1 - u); b.mt = Math.min(0.26, t * (0.24 / secs)); yield; } b.begin(null);
  }
  /** on foot, at so many metres a second */
  *walk(f: Fighter, to: { x: number; z: number }, v: number, look?: () => number): Go { const b = f.b; for (let s = 0; s < 6; s += STEP) { const dx = to.x - b.x, dz = to.z - b.z, l = hyp(dx, dz); if (l < 0.04) break; const q = Math.min(v * clamp(s / 0.18 + 0.2), Math.max(0.5, l * 5)), k = Math.min(1, (q * STEP) / l); b.vx = (dx / l) * q; b.vz = (dz / l) * q; b.x += dx * k; b.z += dz * k; b.face = turn(b.face, look ? look() : Math.atan2(dx, dz), 7 * STEP); yield; } b.vx = b.vz = 0; }
  /** back to your own place, facing him. Goes on by itself while the next one has their turn */
  home(f: Fighter) { if (f.up) this.run(f, this.back(f)); }
  *back(f: Fighter): Go {
    const b = f.b, d = hyp(f.spot.x - b.x, f.spot.z - b.z), a = Math.atan2(HIM[0] - f.spot.x, HIM[1] - f.spot.z); if (b.move && !b.move.startsWith('dash')) { const m = moveOf(b.move); if (m && b.mt < m.next + 0.02 && d > 0.6) while (b.mt < Math.min(m.dur, m.next)) { b.mt += STEP; yield; } } if (d > 1.1) yield* this.dash(f, f.spot, 0.2 + d * 0.022, a); else if (d > 0.12) { if (b.move) { const m = moveOf(b.move); while (m && b.mt < m.dur) { b.mt += STEP; b.x += (f.spot.x - b.x) * 5 * STEP; b.z += (f.spot.z - b.z) * 5 * STEP; yield; } } if (b.move) b.begin(null); yield* this.walk(f, f.spot, 2.6, () => a); } else if (b.move) { const m = moveOf(b.move); while (m && b.mt < m.dur) { b.mt += STEP; yield; } } if (b.move) b.begin(null); for (let t = 0; t < 0.3 && Math.abs(wrap(b.face - a)) > 0.02; t += STEP) { b.face = turn(b.face, a, 9 * STEP); yield; }
  }
  private *flinch(f: Fighter, m: string, secs: number): Go { const b = f.b; b.begin(m); for (let t = 0; t < secs; t += STEP) { b.mt += STEP; yield; } if (b.move === m) b.begin(null); if (f === this.boss) { yield* this.stand(); } }
  /** he goes back to where he belongs, a step at a time */
  *stand(): Go { const B = this.boss; if (hyp(B.b.x - B.spot.x, B.b.z - B.spot.z) > 0.25) yield* this.walk(B, B.spot, 3.1, () => this.toward(B.spot, { x: US[0], z: US[1] })); }
  private *knocked(f: Fighter, dx: number, dz: number, far: number, soft: boolean): Go { const b = f.b, x0 = b.x, z0 = b.z; b.face = Math.atan2(-dx, -dz); b.begin('stagger'); const T = soft ? 0.34 : 0.5; for (let t = 0; t < T; ) { t += STEP; const k = 1 - (1 - clamp(t / 0.3)) ** 2; b.x = x0 + dx * far * k; b.z = z0 + dz * far * k; b.mt = t; yield; } b.begin(null); yield* this.back(f); }
  private *sidestep(f: Fighter): Go { const a = this.toward(this.boss, f) + Math.PI / 2; yield* this.dash(f, { x: f.b.x + Math.sin(a) * 1.5, z: f.b.z + Math.cos(a) * 1.5 }, 0.2, this.toward(f, this.boss)); yield* this.wait(0.1); yield* this.back(f); }
  /** a blow of yours comes down, for whoever draws and plays it */
  landed(f: Fighter, m: string, part: number, charge = 1) { const b = f.b; if (f.who === 'you') this.g.ev.push({ t: 'land', move: m, x: b.x, z: b.z, charge, part }); else if (f.us) this.g.ev.push({ t: 'mateLand', id: f.id, move: m, x: b.x, z: b.z, face: b.face }); }
  private *drink(f: Fighter, t: Fighter): Go { if (t !== f) { const a = this.toward(t, f); yield* this.dash(f, { x: t.b.x + Math.sin(a) * 1.1, z: t.b.z + Math.cos(a) * 1.1 }); f.b.face = this.toward(f, t); } const n = t.b.max * (this.g.hero.st.flask.heal * (1 + f.gift('flask')) + 0.12); if (f.who === 'you' && t === f) yield* this.play(f, 'drink', [[0.45, () => { this.heal(t, n, f); this.g.ev.push({ t: 'heal', n: Math.round(n) }); }]]); else yield* this.play(f, f.who === 'you' ? 'help' : 'lift', [[0.62, () => { this.heal(t, n, f); this.g.ev.push({ t: 'mateCast', id: f.id, what: 'tend', x: f.b.x, z: f.b.z, r: 0, to: t.id, tx: t.b.x, tz: t.b.z }); }]], { end: 0.95 }); this.home(f); }
  private *help(f: Fighter, t: Fighter): Go {
    const a = this.toward(t, f); yield* this.dash(f, { x: t.b.x + Math.sin(a) * 1.0, z: t.b.z + Math.cos(a) * 1.0 }); f.b.face = this.toward(f, t); f.tally.helped++;
    if (t.out) { this.him.bends?.(f); yield* this.play(f, f.who === 'you' ? 'help' : 'lift', [[f.who === 'you' ? 0.72 : 0.6, () => { t.out = false; t.b.hp = Math.round(t.b.max * (this.rising(t) + f.gift('rise'))); t.risen++; t.wait = Math.max(30, this.boss.wait * 0.5); t.last = ''; if (t.b !== this.g.hero) (t.b as Mate).state = 'rise'; this.g.ev.push({ t: 'mateUp', id: t.id, who: (t.who === 'you' ? 'hob' : t.who) as MateId, by: 'hero', x: t.b.x, z: t.b.z }); this.ev.push({ t: 'up', id: t.id, by: f.id }); this.run(t, this.getup(t)); }]], { end: 1.05 }); while (this.boss.busy && !f.out) yield; } else { const m = ARM_DUEL[f.arm!].moves[0]!; yield* this.play(f, m, [[moveOf(m)!.hits[0]?.t0 ?? 0.12, () => this.free(t)]]); } this.home(f);
  }
  private *getup(t: Fighter): Go { yield* this.pose(t, 'getup', 0.8); if (t.b !== this.g.hero) (t.b as Mate).state = 'up'; yield* this.back(t); }
  /** the whole party is back to how they came: for the picture after it is over */
  leave() { const h = this.g.hero; for (const f of this.us) { f.on.clear(); f.busy = null; } h.dead = false; h.fall = null; h.calm(); h.rate = h.base = 1; h.begin(null); this.g.banner = null; this.g.walls = []; this.g.wires = []; this.g.snares = []; this.g.decoy = null; this.g.rains = []; this.g.clouds = []; this.g.shots = []; for (const m of this.g.mates) { m.state = 'up'; m.still(); m.hp = m.max; } h.hp = h.max; }
}
/** when a move's blows land, one after another, from the moment the first move starts. Both kinds count: those that strike and those that fly */
export type Timed = { move: string; at: number; d: HeroMove; hits: { t: number; x?: Hit; shot?: { kind: ShotKind; speed: number; n: number; hand?: 'L' | 'R'; fan: number } }[] };
export function timing(moves: string[], rate = 1): { list: Timed[]; last: number; slide: number } {
  let at = 0, last = 0, slide = 0; const list = moves.map((move): Timed => { const d = moveOf(move)!, hits: Timed['hits'] = d.shots ? d.shots.map((s) => ({ t: s.t, shot: { kind: s.kind, speed: s.speed, n: s.n ?? 1, hand: s.hand, fan: s.fan ?? 0 } })) : d.cast !== undefined && !SKILLS.has(move) ? [{ t: d.cast, shot: { kind: 'note', speed: 17, n: 1, fan: 0 } }] : d.hits.map((x) => ({ t: x.t0 + (x.t1 - x.t0) * 0.45, x })), o = { move, at, d, hits }; for (const x of hits) last = at + x.t / rate; slide += d.slide[2]; at += d.next / rate; return o; }); return { list, last, slide };
}
const SKILLS = new Set<string>([...(Object.keys(ABILITIES) as AbilityId[]).flatMap((a) => ABILITIES[a].moves), 'vault', 'vaultEnd']);
export const bossHp = (n: number, lvl: number, hp: readonly number[]) => Math.round(hp[Math.min(3, n - 1)]! * harder('hp', lvl));
export { harder, D, MOVES, FOES, MATES, MATE_IDS };
