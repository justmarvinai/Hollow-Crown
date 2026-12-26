/** The Reeve of Kingsacre: what he does with his turns, when he changes and how it ends. Numbers in content/duel.ts (REEVE), poses in content/poses/reeve.ts, his words in content/text/duel.ts */
import { hyp } from './math';
import { REEVE, type Kind, type ReeveMove } from '../content/duel';
import { FOES } from '../content/moves';
import { Foe } from './bodies';
import type { Mate } from './mate';
import { bossHp, Fighter, harder, type Duel, type Go, type Officer, type Quality } from './duel';
import { STEP } from './fight';
import { HIM, US } from './lands/acre';

/** where sheaves stand after he has mown: beside the way between you and him, never on it */
const STAND: [number, number][] = [[0.9, 2.3], [-1.5, -1.9], [2.5, 1.3], [0.1, -3.1], [-0.4, 3.3], [1.9, -4.1]];
/** where the harvesters stand who come out of the corn */
const HANDS: [number, number][] = [[5.0, 1.5], [0.7, -4.5], [6.1, -0.7]];
/** how far from somebody his maul lands */
const REACH = 2.7;

export class Reeve implements Officer {
  readonly id = 'reeve' as const; readonly moves = REEVE.moves; readonly marks = false;
  phase = 0; /** how far down his list he is */ private fields = 0; private now = -1; readonly at = REEVE.at; intent: Officer['intent'] = { move: 'reap', at: null }; private lastAt = 0; /** the armour he has bound around himself */ straw = true; n: number;
  constructor(private d: Duel) { this.straw = !d.before.barn; this.n = d.us.length; const b = d.boss.b; b.max = b.hp = bossHp(this.n, d.lvl, REEVE.hp); d.boss.speed = REEVE.speed; }
  get weak(): readonly Kind[] { return REEVE.weak[this.phase]!; }
  get floor() { return REEVE.at[this.phase] ?? 0; }
  takes(k: Kind) { return this.straw && k !== 'slash' && k !== 'fire' ? REEVE.straw : 1; }
  weight(move?: string) { return (REEVE.weight[Math.min(3, this.n - 1)]! * (REEVE.moves[(move || 'reap') as ReeveMove]?.weight ?? 1)) / (this.phase === 2 ? REEVE.quick : 1); }
  /** one blow of this move, before anybody does anything about it */
  private dmg(k: ReeveMove, i = 0) { const L = this.d.load, b = REEVE.moves[k].dmg[i] ?? 0; return (k === 'load' ? b + REEVE.whole * L : b * (1 + REEVE.load * L)) * harder('dmg', this.d.lvl) * REEVE.hard[Math.min(3, this.n - 1)]! * (REEVE.moves[k].on === 'row' ? (this.d.standing.length / Math.max(1, this.d.front.length)) ** REEVE.thin : 1); }
  get whom() { return this.intent.at; }
  threat(f: Fighter) { const k = this.intent.move as ReeveMove, m = REEVE.moves[k]; if (!this.d.reach(m.on, this.intent.at).includes(f)) return 0; return m.dmg.reduce((s, _x, i) => s + this.dmg(k, i), 0) * f.soak * f.m!.soak; }
  // ------------------------------------------------------------------ what comes next
  plan() {
    const O = REEVE.order[this.phase]!; this.now = (this.now + 1) % O.length; let k = O[this.now]!; if (k === 'call' && this.d.hands.filter((h) => h.up).length >= REEVE.hands[Math.min(3, this.n - 1)]!) { this.now = (this.now + 1) % O.length; k = O[this.now]!; } this.pick(k);
  }
  /** the next ones after what he has in mind now. Works the same way as `plan`, so it comes true unless somebody changes something */
  ahead(n: number) { const O = REEVE.order[this.phase]!, full = this.d.hands.filter((h) => h.up).length >= REEVE.hands[Math.min(3, this.n - 1)]!, L: string[] = []; let i = this.now; while (L.length < n) { i = (i + 1) % O.length; if (O[i] === 'call' && (full || (this.intent.move === 'call' && !this.d.before.mill && !L.length))) i = (i + 1) % O.length; L.push(O[i]!); } return L; }
  private pick(k: ReeveMove) {
    const m = REEVE.moves[k], U = this.d.standing; let at: Fighter | null = null; if (m.on === 'one' && U.length) { const dare = U.filter((f) => f.has('dare')).pop(), L = k === 'last' ? [...U].sort((a, b) => b.tally.dealt - a.tally.dealt).slice(0, 1) : U.filter((f) => f.id !== this.lastAt || U.length === 1), pin = this.d.boss.has('nail') ? L.filter((f) => f.row === 0) : L; const from = (pin.length ? pin : L).flatMap((f) => (f.row && k !== 'last' ? Array(REEVE.over).fill(f) as Fighter[] : [f])); at = dare ?? from[Math.floor(this.d.dice() * from.length)]!; this.lastAt = at.id; }
    this.intent = { move: k, at }; if (at) this.d.ev.push({ t: 'named', id: at.id });
  }
  habit(f: Fighter, key: string) { if (this.phase === 2) { const was = f.flowers; f.flowers = key === f.last ? Math.min(REEVE.flowers, f.flowers + 1) : Math.max(0, f.flowers - 1); if (f.flowers !== was) this.d.ev.push({ t: 'flower', id: f.id, n: f.flowers }); } f.last = key; }
  // ------------------------------------------------------------------ his turn
  *act(): Go {
    const d = this.d, B = d.boss, k = this.intent.move as ReeveMove, m = REEVE.moves[k], L = d.reach(m.on, this.intent.at); while (d.us.some((f) => f.busy) || B.busy) yield; d.ev.push({ t: 'act', move: k, on: L.map((f) => f.id) }); if (this.phase < 2 && (k === 'reap' || k === 'thresh' || k === 'drop')) d.ev.push({ t: 'line', k: `field${this.fields++}`, who: B.id });
    if (k === 'bind') { yield* this.bind(); return; } if (k === 'call') { yield* d.play(B, 'call', [[m.hits[0]!, () => { d.g.ev.push({ t: 'call', id: B.id }); if (!d.before.mill) d.later(0.5, () => this.hire()); }]], { end: m.dur }); /* the mill is open: he waits for people who have gone home */ if (d.before.mill) { d.ev.push({ t: 'line', k: 'alone', who: B.id }); d.put(B, 'open', 1, 0.25); yield* d.play(B, 'bare', [], { end: 2 }); } return; }
    const mid = L.length ? { x: L.reduce((s, f) => s + f.b.x, 0) / L.length, z: L.reduce((s, f) => s + f.b.z, 0) / L.length } : { x: US[0], z: US[1] };
    if (k === 'rope') { B.b.face = d.toward(B, mid); const t = m.hits[0]!; const fly = 0.34, beat = d.beat(d.clock + t, false, L[0]!); yield* d.play(B, 'rope', [[t - fly, () => d.ev.push({ t: 'cue', k: 'rope' })], [t, () => d.when(beat, (q) => { const now = d.reach('one', this.intent.at), f = now[0]; if (!f) return; const hold = f.has('guard') || f.has('cross') || f.has('wall'), slips = hold || q === 'parry' || d.party.has('gate') || d.party.has('straw') || f.has('dodge') || f.has('feint'); d.ev.push({ t: 'impact', move: 'rope', n: 0, x: f.b.x, z: f.b.z, q, last: true }); d.hurt([f], this.dmg('rope'), { move: 'rope', q, last: true }); if (!slips && f.up) { d.put(f, 'tied', 1); d.ev.push({ t: 'tied', id: f.id, on: true }); } })]], { end: m.dur }); return; }
    if (!m.still) { const a = d.toward(mid, { x: B.spot.x, z: B.spot.z }), far = k === 'thresh' ? REACH + 0.5 : REACH; yield* d.walk(B, { x: mid.x + Math.sin(a) * far, z: mid.z + Math.cos(a) * far }, this.phase === 2 ? 4.4 : 3.7); }
    B.b.face = d.toward(B, mid); if (k === 'last') { const n = d.sheaves.length; if (n) this.gather(); }
    const beats = m.hits.map((t) => d.beat(d.clock + t, false, L[0] ?? B, !!m.sign)); let broke = false; const S = d.play(B, k, m.hits.map((t, i) => [t, () => { const x = B.b.x + Math.sin(B.b.face) * REACH, z = B.b.z + Math.cos(B.b.face) * REACH; d.when(beats[i]!, (q: Quality) => { const last = i === m.hits.length - 1; d.ev.push({ t: 'impact', move: k, n: i, x, z, q, last }); d.hurt(d.reach(m.on, this.intent.at), this.dmg(k, i), { move: k, q, sign: m.sign, n: i, last, heavy: !!m.sign || k === 'drop' }); if (k === 'wort' && last) for (const f of d.standing) if (!f.has('guard')) { f.flowers = Math.min(REEVE.flowers, f.flowers + 1); d.ev.push({ t: 'flower', id: f.id, n: f.flowers }); } }); }] as [number, () => void]), { end: m.dur });
    while (!S.next().done) { if (d.broken) { broke = true; break; } yield; } if (broke) return; if (k === 'reap') this.leave(); if (k === 'load' || k === 'last') { if (d.load) d.ev.push({ t: 'load', n: -d.load, by: B.id }); d.load = 0; } d.run(B, d.stand());
  }
  /** what he has mown stands about in sheaves */
  private leave() { const d = this.d, n = REEVE.sheaves[Math.min(3, this.n - 1)]!, free = STAND.filter(([x, z]) => !d.sheaves.some((s) => s.x === x && s.z === z)); for (const [x, z] of free.slice(0, n)) { const s = { id: d.id(), x, z, ry: d.dice() * 6 }; d.sheaves.push(s); d.ev.push({ t: 'sheaf', id: s.id, x, z, how: 'stand' }); } }
  private gather() { const d = this.d; let n = 0; for (const s of [...d.sheaves]) { d.ev.push({ t: 'sheaf', id: s.id, x: s.x, z: s.z, how: 'tied' }); n++; } d.sheaves = []; const up = Math.min(REEVE.most, d.load + n) - d.load; d.load += up; if (n) d.later(0.55, () => d.ev.push({ t: 'load', n: up, by: d.boss.id })); return n; }
  /** everything that still stands goes onto the maul. When there is nothing, he looks for it */
  private *bind(): Go { const d = this.d, B = d.boss, m = REEVE.moves.bind, any = d.sheaves.length > 0; if (any) { yield* d.play(B, 'bind', [[m.hits[0]! - 0.55, () => this.gather()]], { end: m.dur }); return; } d.ev.push({ t: 'line', k: 'bare', who: B.id }); d.put(B, 'open', 1, 0.25); yield* d.play(B, 'bare', [], { end: 2 }); d.put(B, 'open', 2, 0.25); }
  /** people out of the corn */
  private hire() { if (this.d.before.mill) return; const d = this.d, want = REEVE.hands[Math.min(3, this.n - 1)]!; d.hands = d.hands.filter((h) => h.up); for (let i = 0; d.hands.length < want && i < HANDS.length; i++) { const [x, z] = HANDS[i]!; if (d.hands.some((h) => h.spot.x === x)) continue; const f = new Foe(d.g.id(), 'harvester'), q = new Fighter(f, 'hand', null, null); f.x = x + 1.6; f.z = z - 1.2; f.state = 'stalk'; f.poor = true; f.hp = f.max = Math.round(REEVE.hand * harder('hp', d.lvl)); f.lvl = d.lvl; q.spot = { x, z }; q.speed = 92 + d.dice() * 10; q.wait = 70 + d.hands.length * 34; f.face = d.toward({ x, z }, { x: US[0], z: US[1] }); f.keep(); d.g.foes.push(f); d.hands.push(q); d.g.ev.push({ t: 'come', id: f.id, x: f.x, z: f.z }); d.ev.push({ t: 'hand', id: f.id, what: 'come' }); d.run(q, d.walk(q, q.spot, 2.2, () => f.face)); } void FOES; }
  /** one of them brings him what they have cut */
  *hand(f: Fighter): Go { const d = this.d, B = d.boss; while (f.busy) yield; d.ev.push({ t: 'hand', id: f.id, what: 'carry' }); const a = d.toward(B, f); yield* d.walk(f, { x: B.b.x + Math.sin(a) * 1.75, z: B.b.z + Math.cos(a) * 1.75 }, 3.4); f.b.face = d.toward(f, B); yield* d.play(f, 'give', [[0.34, () => { if (d.load < REEVE.most) { d.load++; d.ev.push({ t: 'load', n: 1, by: f.id }); } }]], { end: 0.6 }); f.b.begin(null); d.run(f, d.walk(f, f.spot, 2.6, () => d.toward(f.spot, { x: US[0], z: US[1] }))); }
  /** the flowers have you: you carry something over to him, like everybody else here */
  *hollow(f: Fighter): Go { const d = this.d, B = d.boss, a = d.toward(B, f); yield* d.walk(f, { x: B.b.x + Math.sin(a) * 1.9, z: B.b.z + Math.cos(a) * 1.9 }, 3.0); yield* d.play(f, f.who === 'you' ? 'help' : 'lift', [[0.5, () => { const n = Math.min(REEVE.carry, REEVE.most - d.load); if (n) { d.load += n; d.ev.push({ t: 'load', n, by: f.id }); } }]], { end: 0.85 }); d.home(f); }
  // ------------------------------------------------------------------ going down and coming up
  *drop(): Go { const d = this.d; if (d.load) { d.ev.push({ t: 'load', n: -d.load, by: 0 }); d.load = 0; } if (this.straw) { this.straw = false; d.ev.push({ t: 'cue', k: 'strawOff' }); } yield* d.pose(d.boss, 'fall', 0.75); }
  *rise(): Go { const d = this.d; d.ev.push({ t: 'line', k: 'rise', who: d.boss.id }); yield* d.pose(d.boss, 'rise', 1.0); yield* d.stand(); }
  // ------------------------------------------------------------------ scenes
  /** with his back to you, at the edge of what still stands */
  private back() { const d = this.d, b = d.boss.b; b.x = HIM[0] + 2.4; b.z = HIM[1] - 1.5; b.face = d.toward(d.boss, { x: 9, z: -9 }); b.keep(); if (b.move !== 'mow') b.begin('mow'); }
  *idle(): Go { this.back(); const b = this.d.boss.b; for (;;) { b.mt = (b.mt + STEP) % 2.4; yield; } }
  *enter(): Go {
    const d = this.d, b = d.boss.b; this.back(); d.ev.push({ t: 'scene', k: 'enter', on: true }); for (let t = 0; t < 2.5; t += STEP) { b.mt = (b.mt + STEP) % 2.4; yield; } d.ev.push({ t: 'line', k: 'enter1', who: d.boss.id }); b.begin('turn'); const a0 = b.face, a1 = d.toward(d.boss, { x: US[0], z: US[1] }); for (let t = 0; t < 1.5; t += STEP) { b.mt += STEP; const u = Math.max(0, Math.min(1, (t - 0.3) / 0.9)), k = u * u * (3 - 2 * u); b.face = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * k; yield; } b.begin(null); d.ev.push({ t: 'line', k: 'enter2', who: d.boss.id });
    yield* d.walk(d.boss, { x: HIM[0], z: HIM[1] }, 1.7); d.ev.push({ t: 'cue', k: 'plant' }); yield* d.pose(d.boss, 'plant', 1.5); d.ev.push({ t: 'scene', k: 'enter', on: false }); d.mode = 'act';
  }
  *change(): Go {
    const d = this.d, B = d.boss, b = B.b; for (const f of d.standing) if (hyp(f.b.x - f.spot.x, f.b.z - f.spot.z) > 0.3) d.home(f); if (hyp(b.x - B.spot.x, b.z - B.spot.z) > 0.3) yield* d.stand(); this.phase++; this.now = -1; b.face = d.toward(B, { x: US[0], z: US[1] });
    if (this.phase === 1) { d.ev.push({ t: 'scene', k: 'mow', on: true }, { t: 'line', k: 'mow', who: B.id }); if (this.straw) { this.straw = false; d.later(0.9, () => d.ev.push({ t: 'cue', k: 'strawOff' })); } d.sheaves.forEach((s) => d.ev.push({ t: 'sheaf', id: s.id, x: s.x, z: s.z, how: 'cut' })); d.sheaves = []; yield* d.play(B, 'mowall', [[1.45, () => { d.ev.push({ t: 'cue', k: 'mow' }); d.stop(0.1); }], [1.95, () => this.hire()]], { end: 3.3 }); d.ev.push({ t: 'phase', n: 1 }); yield* d.wait(0.5); d.ev.push({ t: 'scene', k: 'mow', on: false }); }
    else { d.ev.push({ t: 'scene', k: 'shard', on: true }, { t: 'line', k: 'shard', who: B.id }); for (const h of d.hands) if (h.up) { h.out = true; d.later(1.7, () => { (h.b as Foe).state = 'dead'; h.b.hp = 0; h.b.fall = { push: [0, 0.4, 0], height: 0.4, spin: 0, id: d.id() }; (h.b as Foe).atkName = 'gone'; d.g.ev.push({ t: 'burst', id: h.id, x: h.b.x, z: h.b.z, dx: 0, dz: 0, big: false }); d.later(1.1, () => { d.g.foes = d.g.foes.filter((q) => q !== h.b); }); }); } yield* d.play(B, 'shard', [[1.6, () => { d.ev.push({ t: 'cue', k: 'shard' }); d.stop(0.12); for (const f of d.us) f.last = ''; }]], { end: 3.9 }); d.hands = []; d.ev.push({ t: 'phase', n: 2 }); yield* d.wait(0.6); d.ev.push({ t: 'scene', k: 'shard', on: false }); }
    b.begin(null);
  }
  *fall(): Go {
    const d = this.d, B = d.boss, b = B.b; for (const h of d.hands) (h.b as Foe).atkName = 'gone'; for (const f of d.us) if (f.out) { f.out = false; f.b.hp = 1; if (f.b !== d.g.hero) (f.b as Mate).state = 'rise'; } d.ev.push({ t: 'scene', k: 'fall', on: true }); d.sheaves = []; b.begin('die'); let said = 0; for (let t = 0; t < 11.6; t += STEP) { b.mt += STEP; if (!said && t > 1.5) { said = 1; d.ev.push({ t: 'line', k: 'fall1', who: B.id }); } if (said === 1 && t > 4.1) { said = 2; d.ev.push({ t: 'line', k: 'fall2', who: d.us[0]!.id }); } if (said === 2 && t > 6.0) { said = 3; d.ev.push({ t: 'cue', k: 'sat' }); } if (said === 3 && t > 6.6) { said = 4; d.ev.push({ t: 'line', k: 'fall3', who: B.id }); } if (said === 4 && t > 7.7) { said = 5; d.ev.push({ t: 'cue', k: 'gone' }); (b as Foe).atkName = 'gone'; } yield; } d.ev.push({ t: 'scene', k: 'fall', on: false });
  }
}
