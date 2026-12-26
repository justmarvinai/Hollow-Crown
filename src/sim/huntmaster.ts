/** The Huntmaster of Hartwood. He picks one of you out, and nearly everything he does is for that one: first with the bow, then on foot with a boar spear and up in the high seat, and at the end he counts to twenty. Numbers in content/duel.ts (HUNT), poses in content/poses/huntmaster.ts, his words in content/text/duel.ts */
import { HUNT, SKILL_DUEL, type HuntMove, type Kind } from '../content/duel';
import { hyp, ss } from './math';
import { Foe } from './bodies';
import type { Blow } from './arts';
import type { Mate } from './mate';
import { bossHp, Fighter, type Beat, harder, type Duel, type Go, type Officer, type Quality } from './duel';
import { STEP } from './fight';
import { HIM, SEAT, US } from './lands/stand';

/** where the hounds stand, and where they come from */
const PACK: [number, number][] = [[4.9, 1.0], [0.9, -4.3], [6.0, -0.9]], COVER: [number, number] = [9.5, -6.5];
/** how far from somebody his spear lands; seconds an arrow of his needs */
const REACH = 2.3, FLY = 0.2;

export class Huntmaster implements Officer {
  readonly id = 'huntmaster' as const; readonly moves = HUNT.moves; readonly at = HUNT.at; readonly marks = true;
  phase = 0; private now = -1; intent: Officer['intent'] = { move: 'shaft', at: null }; n: number; /** how many times he has picked somebody out */ private named = 0; /** he is up there */ up = false; /** metres above the ground, for the picture */ lift = 0; /** he had drawn on somebody else */ private turned = false; /** how confused he is, 0 to 3 */ lost = 0; /** what he has counted to */ counted = 0; /** he has lost count and has to begin again */ private again = false; /** the horn: he waits, once */ private waits = false; private lastId = 0;
  constructor(private d: Duel) { this.n = d.us.length; const b = d.boss.b; b.max = b.hp = bossHp(this.n, d.lvl, HUNT.hp); d.boss.speed = HUNT.speed; }
  private get size() { return Math.min(3, this.n - 1); }
  get weak(): readonly Kind[] { return HUNT.weak[this.phase]!; }
  get tally(): [number, number] | null { return this.phase === 2 ? [this.counted, this.lost] : null; }
  get floor() { return HUNT.at[this.phase] ?? 0; }
  /** up there a sword finds a ladder and not much else */
  takes(_k: Kind, o?: Blow) { return this.up && !(o?.reach) ? HUNT.high : 1; }
  weight(move?: string) { return (HUNT.weight[this.size]! * (HUNT.moves[(move || 'shaft') as HuntMove]?.weight ?? 1)) / (this.phase === 2 ? HUNT.quick : 1); }
  private dmg(k: HuntMove, i = 0) { const m = HUNT.moves[k]; return (m.dmg[i] ?? 0) * (k === 'clean' && this.turned ? HUNT.turned : 1) * harder('dmg', this.d.lvl) * HUNT.hard[this.size]! * (m.on === 'row' ? this.d.standing.length / Math.max(1, this.d.front.length) : 1); }
  /** whoever he has picked out, as long as he can see them */
  get whom() { const d = this.d; return HUNT.mark.has(this.intent.move as HuntMove) && d.mark?.up ? d.mark : this.intent.at; }
  threat(f: Fighter) { const k = this.intent.move as HuntMove, m = HUNT.moves[k]; if (!this.d.reach(m.on, this.whom).includes(f)) return 0; return m.dmg.reduce((s, _x, i) => s + this.dmg(k, i), 0) * f.soak * f.m!.soak; }

  // ------------------------------------------------------------------ whom he is after
  private pick() { const d = this.d, U = d.standing; if (!U.length) return; const L = U.filter((f) => f.id !== this.lastId || U.length === 1), dare = U.filter((f) => f.has('dare')).pop(), pin = d.boss.has('nail') ? L.filter((f) => f.row === 0) : L, from = pin.length ? pin : L; this.look(dare ?? from[Math.floor(d.dice() * from.length)]!); if (d.turns) d.ev.push({ t: 'line', k: `field${this.named++}`, who: d.boss.id }); }
  private look(f: Fighter) { const d = this.d; d.mark = f; this.lastId = f.id; if (HUNT.mark.has(this.intent.move as HuntMove)) this.intent.at = f; d.ev.push({ t: 'mark', id: f.id }, { t: 'named', id: f.id }); }
  /** somebody else stands up and waves */
  lured(f: Fighter) { const d = this.d; if (!d.mark || d.mark === f) return; this.turned = true; this.look(f); this.muddle(); }
  met(f: Fighter, q: Quality) { const d = this.d; d.gain(HUNT.dodge, f); void q; this.muddle(); }
  /** while he counts, everything that makes him look twice costs him a number */
  private muddle() { const d = this.d; if (this.phase !== 2 || this.again || d.broken) return; this.lost++; d.ev.push({ t: 'lost', n: this.lost }); if (this.lost >= HUNT.lose) this.forget(); }
  private forget() { const d = this.d; this.again = true; this.lost = 0; this.counted = 0; d.ev.push({ t: 'count', n: 0 }, { t: 'line', k: 'lost', who: d.boss.id }); d.put(d.boss, 'open', 2, 0.25); if (!d.acting(d.boss)) this.plan(); }
  /** he leaves one lying because others come for them. On foot, with only a spear, he can't */
  bends(f: Fighter) { const d = this.d, B = d.boss; if (B.busy || d.broken || (this.phase === 1 && !this.up) || this.intent.move === 'listen') return; const m = HUNT.moves.second; d.ev.push({ t: 'act', move: 'second', on: [f.id] }); const beat = d.beat(d.clock + m.hits[0]!, false, f); B.b.face = d.toward(B, f); d.run(B, this.wait2(f, beat)); }
  private *wait2(f: Fighter, beat: Beat): Go {
    const d = this.d, B = d.boss, m = HUNT.moves.second; yield* d.play(B, 'second', [[m.hits[0]! - FLY, () => { if (!f.out) d.loose(B, 'shaft', f, FLY, () => {}, { high: this.lift }); }], [m.hits[0]!, () => d.when(beat, (q) => { if (f.out) return; d.ev.push({ t: 'impact', move: 'second', n: 0, x: f.b.x, z: f.b.z, q, last: true }); d.hurt([f], this.dmg('second'), { move: 'second', q, last: true }); })]], { end: m.dur }); B.b.begin(null);
  }
  called() { const d = this.d; this.waits = true; d.mark = null; this.lost = 0; this.counted = 0; d.ev.push({ t: 'mark', id: 0 }, { t: 'count', n: 0 }); if (this.up) this.climbDown(); this.intent = { move: 'listen', at: null }; }

  // ------------------------------------------------------------------ up and down the ladder
  /** what reaches everybody reaches him up there, and so does whatever pulls */
  feel(o: Blow) { if (!this.up || !o.skill) return; if (SKILL_DUEL[o.skill].at === 'all' || o.skill === 'hook' || o.skill === 'drawn' || o.skill === 'under') this.tumble(); }
  piped() { if (this.up) this.tumble(); }
  private tumble() { const d = this.d, B = d.boss; if (!this.up) return; this.climbDown(); d.put(B, 'open', 2, 0.25); d.bar = Math.max(1, d.bar - HUNT.fall); d.stop(0.1); if (!d.broken) { d.ev.push({ t: 'line', k: 'down', who: B.id }); d.run(B, this.land()); } }
  private climbDown() { const d = this.d, B = d.boss; this.up = false; d.take(B, 'seat'); d.ev.push({ t: 'seat', how: 'down' }); B.spot = { x: HIM[0], z: HIM[1] }; if (this.intent.move === 'above') this.plan(); }
  /** he comes down the short way */
  private *land(): Go { const d = this.d, B = d.boss, b = B.b, h0 = this.lift, x0 = b.x, z0 = b.z, a = d.toward(B, { x: US[0], z: US[1] }); b.face = a; b.begin('tumble'); for (let t = 0; t < 0.95; t += STEP) { b.mt += STEP; const u = Math.min(1, t / 0.42); this.lift = h0 * (1 - u * u); b.x = x0 + Math.sin(a) * 1.3 * u; b.z = z0 + Math.cos(a) * 1.3 * u; yield; } this.lift = 0; b.begin(null); yield* d.stand(); }

  // ------------------------------------------------------------------ what comes next
  plan() {
    const d = this.d, O = HUNT.order[this.phase]!; if (this.waits) { this.waits = false; this.intent = { move: 'listen', at: null }; return; } if (this.again) { this.again = false; this.now = -1; }
    this.now = (this.now + 1) % O.length; let k = O[this.now]!; if (k === 'slip' && d.hands.filter((h) => h.up).length >= HUNT.hounds[this.size]!) { this.now++; k = O[this.now]!; } if (k === 'above' && !this.up) { this.now = (this.now + 1) % O.length; k = O[this.now]!; }
    if (k === 'clean' || k === 'above') this.turned = false; this.intent = { move: k, at: null }; if ((this.now === 0 || !d.mark?.up) && HUNT.mark.has(k)) this.pick(); if (k === 'net') { const L = d.standing.filter((f) => f !== d.mark), from = L.length ? L : d.standing; this.intent.at = from[Math.floor(d.dice() * from.length)] ?? null; if (this.intent.at) d.ev.push({ t: 'named', id: this.intent.at.id }); } else if (HUNT.mark.has(k)) this.intent.at = d.mark;
  }
  ahead(n: number) { const O = HUNT.order[this.phase]!, L: string[] = [], full = this.d.hands.filter((h) => h.up).length >= HUNT.hounds[this.size]!; let i = this.intent.move === 'listen' ? this.now : this.now; while (L.length < n) { i = (i + 1) % O.length; const k = O[i]!; if ((k === 'slip' && full) || (k === 'above' && !this.up && (this.intent.move !== 'climb' || this.d.before.seats) && L[L.length - 1] !== 'climb')) continue; L.push(k); } return L; }
  habit(f: Fighter, key: string) { f.last = key; }

  // ------------------------------------------------------------------ his turn
  *act(): Go {
    const d = this.d, B = d.boss, k = this.intent.move as HuntMove, m = HUNT.moves[k], L = d.reach(m.on, this.whom); while (d.us.some((f) => f.busy) || B.busy) yield; d.ev.push({ t: 'act', move: k, on: L.map((f) => f.id) });
    if (k === 'listen') { d.ev.push({ t: 'line', k: 'listen', who: B.id }); d.put(B, 'open', 2, 0.25); yield* d.play(B, 'listen', [], { end: m.dur }); return; }
    if (k === 'slip') { yield* this.slip(); return; } if (k === 'climb') { yield* this.climb(); return; }
    if (this.phase === 2) { const at = HUNT.order[2]!.indexOf(k); this.counted = HUNT.count * (at + 1); d.ev.push({ t: 'count', n: this.counted }, { t: 'line', k: `count${this.counted}`, who: B.id }); if (at === 0) this.lost = 0; yield* d.wait(0.35); }
    const mid = L.length ? { x: L.reduce((s, f) => s + f.b.x, 0) / L.length, z: L.reduce((s, f) => s + f.b.z, 0) / L.length } : { x: US[0], z: US[1] };
    if (!m.still) { const a = d.toward(mid, { x: B.spot.x, z: B.spot.z }); yield* d.walk(B, { x: mid.x + Math.sin(a) * REACH, z: mid.z + Math.cos(a) * REACH }, 5.2); } B.b.face = d.toward(B, mid);
    const bow = k !== 'net' && k !== 'thrust' && k !== 'sweep', beats = m.hits.map((t) => d.beat(d.clock + t, false, L[0] ?? B, !!m.sign)), at: [number, () => void][] = []; let broke = false;
    m.hits.forEach((t, i) => {
      if (bow) at.push([t - (k === 'volley' ? 0.62 : FLY), () => { const now = d.reach(m.on, this.whom); if (k === 'volley') { d.ev.push({ t: 'cue', k: 'volley' }); for (const f of now) d.loose(B, 'shaft', f, 0.62, () => {}, { arc: 3.4 }); } else { const f = now[0]; if (f) { B.b.face = d.toward(B, f); d.loose(B, 'shaft', f, FLY, () => {}, { wide: m.sign ? 1 : undefined, high: this.lift }); } } }]);
      if (k === 'net') at.push([t - 0.3, () => { const f = d.reach('one', this.intent.at)[0]; if (f) d.loose(B, 'net', f, 0.3, () => {}); }]);
      at.push([t, () => d.when(beats[i]!, (q: Quality) => this.lands(k, i, q))]);
    });
    at.sort((a, b) => a[0] - b[0]); const S = d.play(B, k, at, { end: m.dur }); while (!S.next().done) { if (d.broken) { broke = true; break; } if (bow && B.b.mt < m.hits[0]! - FLY) { const f = d.reach(m.on, this.whom)[0]; if (f && m.on === 'one') B.b.face = d.toward(B, f); } yield; } if (broke) return;
    if (k === 'above') { d.ev.push({ t: 'seat', how: 'down' }); this.up = false; d.take(B, 'seat'); B.spot = { x: HIM[0], z: HIM[1] }; d.run(B, this.land()); return; } if (k === 'twenty') { this.counted = 0; d.ev.push({ t: 'count', n: 0 }); } d.run(B, d.stand());
  }
  /** one of his blows is there */
  private lands(k: HuntMove, i: number, q: Quality) {
    const d = this.d, B = d.boss, m = HUNT.moves[k], L = d.reach(m.on, this.whom), f = L[0]; if (!f) return; const last = i === m.hits.length - 1; d.ev.push({ t: 'impact', move: k, n: i, x: k === 'sweep' ? B.b.x + Math.sin(B.b.face) * REACH : f.b.x, z: k === 'sweep' ? B.b.z + Math.cos(B.b.face) * REACH : f.b.z, q, last });
    if (k === 'net') { const hold = f.has('guard') || f.has('cross') || f.has('wall'), slips = hold || q === 'parry' || d.party.has('gate') || d.party.has('straw') || f.has('dodge') || f.has('feint'); d.hurt([f], this.dmg('net'), { move: 'net', q, last: true }); if (!slips && f.up) { d.put(f, 'tied', 1); d.ev.push({ t: 'tied', id: f.id, on: true }); } return; }
    d.hurt(L, this.dmg(k, i), { move: k, q, sign: m.sign, n: i, last, heavy: !!m.sign });
  }
  /** he whistles, and they come out of the bracken. Or they don't */
  private *slip(): Go { const d = this.d, B = d.boss, m = HUNT.moves.slip; yield* d.play(B, 'slip', [[m.hits[0]!, () => { d.ev.push({ t: 'cue', k: 'whistle' }); if (!d.before.kennels) d.later(0.35, () => this.loose()); }]], { end: m.dur }); if (d.before.kennels) { d.ev.push({ t: 'line', k: 'alone', who: B.id }); d.put(B, 'open', 2, 0.25); yield* d.play(B, 'listen', [], { end: 1.8 }); } }
  private loose() {
    const d = this.d, want = HUNT.hounds[this.size]!; d.hands = d.hands.filter((h) => h.up); for (let i = 0; d.hands.length < want && i < PACK.length; i++) { const [x, z] = PACK[i]!; if (d.hands.some((h) => h.spot.x === x)) continue; const f = new Foe(d.g.id(), 'hound'), q = new Fighter(f, 'hand', null, null); f.x = COVER[0] + i * 0.8; f.z = COVER[1] + i * 1.1; f.state = 'stalk'; f.poor = true; f.hp = f.max = Math.round(HUNT.hound * harder('hp', d.lvl)); f.lvl = d.lvl; q.spot = { x, z }; q.speed = 100 + d.dice() * 10; q.wait = 58 + d.hands.length * 38; f.face = d.toward({ x, z }, { x: US[0], z: US[1] }); f.keep(); d.g.foes.push(f); d.hands.push(q); d.g.ev.push({ t: 'come', id: f.id, x: f.x, z: f.z }); d.ev.push({ t: 'hand', id: f.id, what: 'come' }); d.run(q, d.walk(q, q.spot, 6.4, undefined)); }
  }
  /** a hound goes for whoever he has picked out */
  *hand(f: Fighter): Go {
    const d = this.d, t = d.reach('one', d.mark?.up ? d.mark : null)[0]; while (f.busy) yield; if (!t) return; const b = f.b as Foe, a = d.toward(t, f), to = { x: t.b.x + Math.sin(a) * 1.5, z: t.b.z + Math.cos(a) * 1.5 }; yield* d.walk(f, to, 7.2); b.face = d.toward(f, t); const beat = d.beat(d.clock + 0.34, false, t);
    yield* d.play(f, 'bite', [[0.34, () => d.when(beat, (q) => { const u = d.reach('one', d.mark?.up ? d.mark : t)[0]; if (!u || f.out) return; d.ev.push({ t: 'impact', move: 'bite', n: 0, x: u.b.x, z: u.b.z, q, last: true }); d.hurt([u], HUNT.bite * harder('dmg', d.lvl), { move: 'bite', q, last: false }); })]], { end: 0.72 }); b.begin(null); d.run(f, d.walk(f, f.spot, 5.2, undefined));
  }
  /** up into the seat, if it still stands */
  private *climb(): Go {
    const d = this.d, B = d.boss, b = B.b, sn = Math.sin(SEAT.a), cs = Math.cos(SEAT.a), foot = { x: SEAT.x + sn * SEAT.foot, z: SEAT.z + cs * SEAT.foot }; yield* d.walk(B, foot, 5.4); b.face = d.toward(B, SEAT);
    if (d.before.seats) { d.ev.push({ t: 'line', k: 'seat', who: B.id }); d.put(B, 'open', 2, 0.25); yield* d.play(B, 'listen', [], { end: 1.9 }); d.run(B, d.stand()); return; }
    b.begin('ladder'); d.ev.push({ t: 'cue', k: 'ladder' }); for (let t = 0; t < 1.0; t += STEP) { b.mt += STEP; /* along the ladder, over the rail, and round */ this.lift = SEAT.up * ss(0.03, 0.85, t); const far = SEAT.foot - 1.0 * (this.lift / SEAT.up) - 0.85 * ss(0.72, 1, t); b.x = SEAT.x + sn * far; b.z = SEAT.z + cs * far; if (t > 0.8) b.face = SEAT.a + Math.PI * (1 - ss(0.8, 1, t)); yield; } this.lift = SEAT.up; this.up = true; B.spot = { x: SEAT.x, z: SEAT.z }; b.face = d.toward(B, { x: US[0], z: US[1] }); b.begin(null); d.put(B, 'seat', 1); d.ev.push({ t: 'seat', how: 'up' }); yield* d.wait(0.5);
  }
  *hollow(): Go { /* nobody here grows flowers but him */ }

  // ------------------------------------------------------------------ going down and coming up
  *drop(): Go { const d = this.d, B = d.boss; if (this.up) { this.climbDown(); yield* this.land(); } this.lift = 0; if (this.phase === 2) { this.lost = 0; this.counted = 0; this.again = true; d.ev.push({ t: 'count', n: 0 }); } yield* d.pose(B, 'fall', 0.75); }
  *rise(): Go { const d = this.d; d.ev.push({ t: 'line', k: 'rise', who: d.boss.id }); yield* d.pose(d.boss, 'rise', 1.0); yield* d.stand(); }

  // ------------------------------------------------------------------ scenes
  /** on one knee with a hand in the grass, reading where you have been */
  private kneel() { const d = this.d, b = d.boss.b; b.x = HIM[0] + 1.6; b.z = HIM[1] - 1.9; b.face = d.toward(d.boss, { x: 9, z: -8 }); b.keep(); if (b.move !== 'track') b.begin('track'); }
  *idle(): Go { this.kneel(); const b = this.d.boss.b; for (;;) { b.mt = (b.mt + STEP) % 4; yield; } }
  *enter(): Go {
    const d = this.d, B = d.boss, b = B.b; this.kneel(); d.ev.push({ t: 'scene', k: 'enter', on: true }); for (let t = 0; t < 2.6; t += STEP) { b.mt = (b.mt + STEP) % 4; yield; } d.ev.push({ t: 'line', k: 'enter1', who: B.id }); b.begin('getoff'); const a0 = b.face, a1 = d.toward(B, { x: US[0], z: US[1] }); for (let t = 0; t < 1.7; t += STEP) { b.mt += STEP; const k = ss(0.5, 1.4, t); b.face = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * k; yield; } b.begin(null);
    const old = d.us.find((f) => f.who === 'perrin'); if (old) { d.ev.push({ t: 'line', k: 'perrin', who: B.id }); yield* d.wait(1.5); } d.ev.push({ t: 'line', k: 'enter2', who: B.id }); yield* d.walk(B, { x: HIM[0], z: HIM[1] }, 1.7); d.ev.push({ t: 'cue', k: 'string' }); yield* d.pose(B, 'string', 1.4); d.ev.push({ t: 'scene', k: 'enter', on: false }); d.mode = 'act';
  }
  private send() { const d = this.d; for (const h of d.hands) if (h.up) { h.out = true; const b = h.b as Foe; d.g.ev.push({ t: 'asleep', id: h.id }); d.later(0.5, () => { b.hp = 0; b.state = 'dead'; b.fall = { push: [0, 0.4, 0], height: 0.4, spin: 0, id: d.id() }; b.atkName = 'gone'; d.g.ev.push({ t: 'burst', id: h.id, x: b.x, z: b.z, dx: 0, dz: 0, big: false }); d.later(1.1, () => { d.g.foes = d.g.foes.filter((q) => q !== b); }); }); } d.hands = []; }
  *change(): Go {
    const d = this.d, B = d.boss, b = B.b; for (const f of d.standing) if (hyp(f.b.x - f.spot.x, f.b.z - f.spot.z) > 0.3) d.home(f); if (this.up) { this.climbDown(); yield* this.land(); } this.lift = 0; if (hyp(b.x - B.spot.x, b.z - B.spot.z) > 0.3) yield* d.stand(); this.phase++; this.now = -1; this.again = false; this.waits = false; this.lost = 0; d.mark = null; d.ev.push({ t: 'mark', id: 0 }); b.face = d.toward(B, { x: US[0], z: US[1] });
    if (this.phase === 1) { d.ev.push({ t: 'scene', k: 'foot', on: true }, { t: 'line', k: 'foot', who: B.id }); yield* d.play(B, 'tospear', [[1.35, () => { d.ev.push({ t: 'cue', k: 'spear' }); }], [2.3, () => { d.ev.push({ t: 'cue', k: 'butt' }); d.stop(0.08); }]], { end: 3.3 }); d.ev.push({ t: 'phase', n: 1 }); yield* d.wait(0.3); d.ev.push({ t: 'scene', k: 'foot', on: false }); }
    else { d.ev.push({ t: 'scene', k: 'count', on: true }); this.send(); yield* d.play(B, 'wortarm', [[0.5, () => d.ev.push({ t: 'cue', k: 'drop' })], [1.7, () => { d.ev.push({ t: 'cue', k: 'wort' }); d.stop(0.12); }], [2.7, () => d.ev.push({ t: 'line', k: 'count', who: B.id })]], { end: 4.5 }); d.ev.push({ t: 'phase', n: 2 }); yield* d.wait(0.5); d.ev.push({ t: 'scene', k: 'count', on: false }); }
    b.begin(null);
  }
  *fall(): Go {
    const d = this.d, B = d.boss, b = B.b; this.lift = 0; this.send(); d.mark = null; d.ev.push({ t: 'mark', id: 0 }, { t: 'count', n: 0 }); for (const f of d.us) if (f.out) { f.out = false; f.b.hp = 1; if (f.b !== d.g.hero) (f.b as Mate).state = 'rise'; } d.ev.push({ t: 'scene', k: 'fall', on: true }); b.begin('die'); let said = 0; for (let t = 0; t < 12; t += STEP) { b.mt += STEP; if (!said && t > 1.7) { said = 1; d.ev.push({ t: 'line', k: 'fall1', who: B.id }); } if (said === 1 && t > 4.2) { said = 2; d.ev.push({ t: 'line', k: 'fall2', who: d.us[0]!.id }); } if (said === 2 && t > 6.0) { said = 3; d.ev.push({ t: 'cue', k: 'sat' }); } if (said === 3 && t > 6.4) { said = 4; d.ev.push({ t: 'line', k: 'fall3', who: B.id }); } if (said === 4 && t > 8.2) { said = 5; d.ev.push({ t: 'cue', k: 'gone' }); (b as Foe).atkName = 'gone'; } yield; } d.ev.push({ t: 'scene', k: 'fall', on: false });
  }
}
