/** Somebody who came along: where they stand, who they go for, when they get out of the way, and what they do that nobody else does. Numbers in content/mates.ts */
import { ARMS, type Arm, type ArmId } from '../content/arms';
import { BANNER, OATH } from '../content/abilities';
import { POWERS, TRAITS, type TraitId } from '../content/items';
import { KNACKS, DOWN, MATE, MATE_MOVES, TRICKS, type MateId, type Role, type Stance, type Trick } from '../content/mates';
import { HEROES, MOVES, type FoeAttack, type Hit, type HeroMove } from '../content/moves';
import type { ShotDef } from '../content/strike';
import { Body, Foe, type Hero, type Shot, type ShotKind } from './bodies';
import type { Fellow } from './company';
import { land } from './field';
import type { Fight } from './fight';
import { inside, victim } from './folk';
import { armOf, type Might } from './gear';
import { hyp, clamp, ss, turn, wrap } from './math';
import { setSnare } from './wood';
import { clear, route } from './path';

export const K = (id: string) => KNACKS[id]!.v, KW = (id: string) => KNACKS[id]!.w;
export const moveOf = (m: string): HeroMove | undefined => MATE_MOVES[m] ?? MOVES[m];
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => hyp(a.x - b.x, a.z - b.z), D = Math.PI / 180;
export class Mate extends Body {
  who: MateId; /** can't bring themselves to lift a hand right now */ shy = false; m!: Might; arm!: Arm; armId!: ArmId; /** standing, on the ground, on the way up */ state: 'up' | 'down' | 'rise' = 'up'; st = 0;
  /** who they are after, who you pointed at, the place you gave them */ prey: Foe | null = null; told = 0; hot = 0; post: [number, number] | null = null;
  /** seconds until each of their own moves is ready */ cd: Partial<Record<Trick | 'cart' | 'bell' | 'chorus' | 'skip' | 'ash', number>> = {}; /** arrows let go of in this move */ fired = 0; chain = 0; chainEnd = 0; rest = 0.4; done = new Set<number>(); landed = 0; cast = false; slide = 0; safe = 0; hurtT = 9; stirs = 0; /** the blow they have already made up their mind about */ seen = ''; /** quicker for a while */ brisk = 0;
  /** standing still with the apron up */ shield = 0; /** whom they are helping up, or looking after */ care = 0; /** used up until the fight is over */ knees = false; floor = false; /** seconds left in a snare or a net */ snared = 0; path: [number, number][] = []; pathT = 0; going = false; private think = 0; side = 1; /** enemies they have already hit once */ met = new Set<number>(); stuckT = 0; /** seconds left of what gear does: quicker after a kill, a harder blow after a hop, a pause for busy hands */ quick = 0; sprung = 0; busyT = 0; /** the other half of a token has been used */ spared = false;
  constructor(id: number, public own: Fellow, public n: number) { super(id); this.who = own.who; this.r = MATE.r; this.side = n % 2 ? 1 : -1; }
  get role(): Role { return this.own.as; }
  get stance(): Stance { return this.own.stance; }
  get up() { return this.state === 'up'; }
  /** barrels ask this */ get alive() { return this.state !== 'down'; }
  has(k: string) { return this.own.has(k); }
  trait(t: TraitId) { return this.m.traits.has(t); }
  /** metres a second */
  get pace() { return MATE.speed * (1 + this.m.move) * (this.brisk > 0 ? 1 + KW('salts') : 1) * (this.quick > 0 && this.trait('stride') ? 1 + TRAITS.stride.v : 1); }
  /** how often they notice a heavy blow in time. Boots that make you dash sooner help them as well */
  get wits() { return wits(this.own, this.m); }
  /** all their own moves are ready sooner */
  hasten(s: number) { for (const k of Object.keys(TRICKS) as Trick[]) if (this.cd[k]) this.cd[k] = Math.max(0, this.cd[k]! - s); }
  ready(t: Trick) { return this.role.does.includes(t) && (this.cd[t] ?? 0) <= 0; }
  dress(lvl: number, whole = false) { this.own.gear.grew = { lvl, panes: new Set() }; const m = (this.m = this.own.gear.might()), full = whole || this.hp >= this.max - 0.5; this.armId = armOf(this.own.gear.worn); this.arm = ARMS[this.armId]; this.max = m.health; this.hp = full ? this.max : Math.min(this.hp, this.max); if (this.move && !(this.move in MATE_MOVES) && !this.arm.chain.includes(this.move) && this.state === 'up') this.begin(null); }
  /** shoots, and would rather not be stood next to */
  get bow() { return !!MOVES[this.arm.chain[0]!]!.shots; }
  /** how far their weapon reaches */
  get reach() { const h = MOVES[this.arm.chain[0]!]!.hits[0]; return h ? h.range : 2.3; }
  timer(dt: number) { return (this.think -= dt) <= 0 ? ((this.think = 0.16 + ((this.id * 0.37) % 1) * 0.06), true) : false; }
  /** forget about everything that was going on */
  still() { this.prey = null; this.told = 0; this.hot = 0; this.path = []; this.chain = 0; this.shield = 0; this.care = 0; this.fall = null; this.vx = this.vz = this.kx = this.kz = 0; this.begin(null); }
}
export const wits = (o: Fellow, m: Might) => Math.min(0.95, (o.as.wits + (o.has('nimble') ? K('nimble') : 0)) * (HEROES[o.def.cls].dash.refill / m.refill));
const share = (b: Body) => b.hp / b.max;
/** the hero and everybody of yours on their feet */
export const ours = (g: Fight): (Hero | Mate)[] => [...(g.hero.dead ? [] : [g.hero]), ...g.mates.filter((m) => m.up)];
/** standing close behind an apron */
export const sheltered = (g: Fight, b: Body) => g.mates.find((m) => m.up && m.shield > 0 && far(m, b) < TRICKS.apron.r + (m.has('ward') ? K('ward') - TRICKS.apron.r : 0));

// ------------------------------------------------------------------ getting about
function drive(m: Mate, dx: number, dz: number, v: number, dt: number, acc = 34) { const l = hyp(dx, dz) || 1, tx = (dx / l) * v, tz = (dz / l) * v, ex = tx - m.vx, ez = tz - m.vz, e = hyp(ex, ez), a = acc * dt; if (e <= a) { m.vx = tx; m.vz = tz; } else { m.vx += (ex / e) * a; m.vz += (ez / e) * a; } }
const halt = (m: Mate, dt: number) => { const k = Math.exp(-13 * dt); m.vx *= k; m.vz *= k; };
/** everybody they would rather walk round than into, set once a step */ let people: { x: number; z: number }[] = [];
/** walk there, round whatever stands in between. True = close enough */
function walk(m: Mate, x: number, z: number, v: number, dt: number, near = 0.25): boolean {
  const to = { x, z }, l = far(m, to); if (l < near) { m.path = []; halt(m, dt); return true; } m.pathT -= dt; let tx = x, tz = z; if (l > 1.2 && !clear(m, to)) { if (m.pathT <= 0) { m.pathT = 0.7; m.path = route(m, to) ?? []; } while (m.path.length && (hyp(m.path[0]![0] - m.x, m.path[0]![1] - m.z) < 0.4 || (m.path[1] && clear(m, { x: m.path[1][0], z: m.path[1][1] })))) m.path.shift(); if (m.path[0]) [tx, tz] = m.path[0]; } else m.path = [];
  let dx = tx - m.x, dz = tz - m.z; { const n = hyp(dx, dz) || 1; dx /= n; dz /= n; for (const o of people) { const ox = o.x - m.x, oz = o.z - m.z, ahead = ox * dx + oz * dz, off = ox * dz - oz * dx; if (o === m || ahead < 0 || ahead > Math.min(1.7, l) || Math.abs(off) > 0.95) continue; const s = (off > 0 || (off === 0 && m.side > 0) ? -1 : 1) * (1 - Math.abs(off) / 0.95) * 1.5; dx += dz * s; dz -= dx * s; } }
  drive(m, dx, dz, Math.min(v, Math.max(0.9, l * 3.4)), dt); return false;
}
const look = (m: Mate, a: number, dt: number, k = 11) => { m.face = turn(m.face, a, k * dt); };

// ------------------------------------------------------------------ what to do next
/** who to go for. Everybody has their own idea of who matters */
function choose(g: Fight, m: Mate): Foe | null {
  const h = g.hero, S = m.stance, told = m.told ? g.foes.find((f) => f.id === m.told && f.alive) : null; if (m.shy) return null; if (told) return told; m.told = 0; const at = S === 'hold' && m.post ? { x: m.post[0], z: m.post[1] } : S === 'wild' ? m : h, R = MATE.see[S], kind = m.role.kind; if (S !== 'hold' && far(m, h) > MATE.leash * (S === 'wild' ? 1.5 : 1)) return null; let best: Foe | null = null, bs = 1e9;
  for (const f of g.foes) { if (f.straw || !f.alive || f.mad > 0 || f.state === 'home' || (f.state === 'sleep' && kind !== 'damage')) continue; const away = far(f, at), d = far(f, m); if (f.state === 'work') { if (S !== 'wild' || d > MATE.wake) continue; } else if (away > R + (f === m.prey ? 2.5 : 0)) continue;
    const v = victim(g, f), on = v === h, busy = f.state === 'attack' || f.state === 'press'; let s = d + (f === m.prey ? -1.6 : 0) + (f.state === 'down' ? 1.6 : 0) + (f.state === 'sleep' ? 7 : 0) + (f.state === 'work' ? 5 : 0);
    if (kind === 'damage') s += (on && busy ? -3.2 : 0) + share(f) * 1.6; else if (kind === 'tank') s += on ? -2.6 : v === m ? -0.6 : -1.6; else s += far(f, h) * 0.8 + (d > 5 ? 4 : 0); if (s < bs) { bs = s; best = f; } } return best;
}
/** a blow is on its way to where they stand: who from, and how long until it lands */
function danger(g: Fight, m: Mate): { f: Foe; left: number } | null { let b: { f: Foe; left: number } | null = null; for (const f of g.foes) { if (f.state !== 'attack' || !f.atk || f.mad > 0 || f.atk.shot || f.atk.dmg <= 0) continue; const a: FoeAttack = f.atk, spin = !!a.spin && f.mt > a.at && f.mt < a.spin.t1, left = spin ? 0.05 : a.at - f.mt; if (left < 0 || left > 0.45 || (!spin && f.hitDone)) continue; if (spin ? far(f, m) > a.range + 0.8 : !inside(f, { ...a, range: a.range + 0.45 }, m)) continue; if (!b || left < b.left) b = { f, left }; } return b; }
/** out of the way, in a hop */
function hop(g: Fight, m: Mate, f: Foe) { const a = Math.atan2(m.x - f.x, m.z - f.z) + (f.atk?.spin ? 0.15 : 1.0) * m.side, rel = wrap(a - m.face); m.begin(Math.abs(rel) > 2.25 ? 'dashB' : Math.abs(rel) < 0.8 ? 'dashF' : rel > 0 ? 'dashL' : 'dashR'); m.slide = 0; m.kx = m.kz = 0; m.vx = Math.sin(a) * 9.5; m.vz = Math.cos(a) * 9.5; m.safe = 0.24; m.sprung = TRAITS.spring.w!; if (m.trait('clear')) m.hasten(TRAITS.clear.v); g.ev.push({ t: 'mateHop', id: m.id, x: m.x, z: m.z, dx: Math.sin(a), dz: Math.cos(a) }); }
/** an own move begins */
export function trick(g: Fight, m: Mate, t: Trick | 'lift', f: Foe | null = null) { m.cd[t as Trick] = t in TRICKS ? TRICKS[t as Trick].cool * (1 - m.m.cool) : 0; start(m, t, f); g.ev.push({ t: 'mateMove', id: m.id, move: t, x: m.x, z: m.z }); }
function start(m: Mate, name: string, f: Foe | null) { const d = moveOf(name)!; m.begin(name); m.done.clear(); m.landed = 0; m.cast = false; m.fired = 0; m.slide = d.slide[2]; if (f && d.hits[0]) { const l = far(f, m) - f.r + 0.4, r = d.hits[0].range; m.slide = clamp(l - r * 0.62, 0.04, d.slide[2] + d.assist * 0.75); m.face = turn(m.face, Math.atan2(f.x - m.x, f.z - m.z), 1.2); } }

/** everything that isn't about hitting somebody. True = busy with it */
function care(g: Fight, m: Mate, dt: number): boolean {
  const h = g.hero, foes = g.foes.filter((f) => f.awake && far(f, m) < 11), R = m.role;
  // somebody of ours is on the ground
  if (R.kind === 'support' || (R.kind === 'tank' && !foes.some((f) => far(f, m) < 4))) { const o = g.mates.filter((q) => q !== m && q.state === 'down' && far(q, m) < 13 && !g.mates.some((w) => w !== m && w.care === q.id)).sort((a, b) => far(a, m) - far(b, m))[0]; if (o) { m.care = o.id; const a = Math.atan2(o.x - m.x, o.z - m.z); if (far(o, m) < 1.15) { m.face = turn(m.face, a, 2); trick(g, m, 'lift'); m.care = o.id; } else { walk(m, o.x, o.z, m.pace * 1.1, dt, 1); look(m, Math.atan2(m.vx, m.vz), dt); } return true; } m.care = 0; }
  if (m.has('cart') && (m.cd.cart ?? 0) <= 0 && !h.dead && share(h) < K('cart') && foes.length && far(h, m) < 15) { if (far(h, m) > 2.4) { walk(m, h.x, h.z, m.pace * 1.35, dt, 2); look(m, Math.atan2(m.vx, m.vz), dt); return true; } m.cd.cart = KW('cart'); trick(g, m, 'holler'); return true; }
  if (m.ready('tend')) { const L = patients(g, m); if (L.length) { m.care = L[0]!.id; trick(g, m, 'tend'); m.care = L[0]!.id; return true; } }
  if (m.ready('holler')) { const all = g.foes.filter((f) => f.awake && f.alive && !f.straw && f.mad <= 0 && far(f, m) < holler(m) - 0.4), L = all.filter((f) => victim(g, f) !== m); if (all.length >= 3 || L.length >= 2 || L.some((f) => f.def.elite)) { trick(g, m, 'holler'); return true; } }
  if (m.ready('apron') && !h.dead && far(h, m) < 5.5) { const n = foes.filter((f) => far(f, h) < 5 && !f.def.shy).length; if (n >= 3 || (n && share(h) < 0.5) || foes.some((f) => f.def.elite && f.state === 'attack')) { trick(g, m, 'apron'); return true; } }
  if (m.has('ash') && (m.cd.ash ?? 0) <= 0 && share(m) < K('ash')) { const L = foes.filter((f) => far(f, m) < 2.8 && !f.def.elite && !f.straw); if (L.length) { m.cd.ash = KW('ash'); for (const f of L) g.stagger(f); g.ev.push({ t: 'mateCast', id: m.id, what: 'ash', x: m.x, z: m.z, r: 2.8 }); } }
  if (m.ready('pipe')) { const L = foes.filter((f) => !f.straw && !f.def.elite && !f.under && f.state !== 'sleep' && f.state !== 'down' && far(f, m) < whistle(m) - 0.5), beasts = L.filter((f) => f.def.beast).length; if (beasts >= 2 || L.length >= 3 || (L.length && !h.dead && share(h) < 0.45)) { trick(g, m, 'pipe'); return true; } }
  if (m.ready('loop') && m.prey && m.prey.state !== 'down' && m.prey.state !== 'sleep') { const d = far(m.prey, m), n = g.snares.filter((s) => s.by === m.id && !s.shut).length; if (d > TRICKS.loop.from && d < TRICKS.loop.to && n < (m.has('two') ? K('two') : 1)) { trick(g, m, 'loop', m.prey); return true; } }
  if (m.role.id === 'matron') { const close = foes.filter((f) => far(f, m) < 2.7 && !f.def.elite && f.state !== 'down' && f.state !== 'sleep').length; if (close >= K('bell') && m.has('bell') && (m.cd.bell ?? 0) <= 0 && (m.cd.slap ?? 0) > 0) { m.cd.bell = KW('bell'); m.cd.slap = 0; g.ev.push({ t: 'mateCast', id: m.id, what: 'bell', x: m.x, z: m.z, r: 3 }); } if (m.ready('slap') && close >= 2 && m.prey) { trick(g, m, 'slap', m.prey); return true; } }
  return false;
}
const holler = (m: Mate) => (m.has('louder') ? K('louder') : TRICKS.holler.r), whistle = (m: Mate) => (m.has('carries') ? K('carries') : TRICKS.pipe.r);
/** who needs a song most */
function patients(g: Fight, m: Mate) { return ours(g).filter((b) => far(b, m) < TRICKS.tend.r && share(b) < TRICKS.tend.below).sort((a, b) => share(a) - share(b)); }

// ------------------------------------------------------------------ one step
export function stepMate(g: Fight, m: Mate, dt: number) {
  const h = g.hero, R = m.role; m.st += dt; m.safe -= dt; m.hurtT += dt; m.brisk -= dt; m.quick -= dt; m.sprung -= dt; m.busyT -= dt; if (m.trait('mending') && m.up && m.hurtT > TRAITS.mending.w!) m.hp = Math.min(m.max, m.hp + m.max * TRAITS.mending.v * dt); if (m.hot > 0) m.hot -= dt; for (const k of Object.keys(m.cd) as (keyof typeof m.cd)[]) m.cd[k] = Math.max(0, m.cd[k]! - dt);
  if (m.stop > 0) { m.stop -= dt; return; } if (m.shield > 0) m.shield -= dt; g.knock(m, dt);
  const quiet = !g.foes.some((f) => f.awake && far(f, m) < 19); m.stirs = quiet ? m.stirs + dt : 0; if (m.stirs > 3) { m.knees = m.floor = false; m.met.clear(); } if (quiet && m.up && m.stirs > 1.5) m.hp = Math.min(m.max, m.hp + m.max * MATE.mend * dt);
  if (m.state === 'down') { m.mt += dt; halt(m, dt); if (m.stirs > DOWN.calm) raise(g, m, DOWN.self, 'self'); else if (m.has('knees') && !m.knees && m.st > K('knees')) { m.knees = true; raise(g, m, DOWN.self, 'self'); } done(g, m, dt); return; }
  if (m.state === 'rise') { m.mt += dt; halt(m, dt); if (m.mt >= MATE_MOVES.getup!.dur) { m.state = 'up'; m.st = 0; m.begin(null); } done(g, m, dt); return; }
  if (far(m, h) > MATE.far && !h.dead) { catchUp(g, m); return; }
  if (m.move) { const d = moveOf(m.move); if (d && !m.move.startsWith('dash')) { play(g, m, d, dt); done(g, m, dt); return; } m.mt += dt; const k = Math.exp(-3.2 * dt); m.vx *= k; m.vz *= k; if (m.move === 'stagger' ? m.mt > 0.5 : m.mt > 0.26) { m.vx *= 0.4; m.vz *= 0.4; m.begin(null); } done(g, m, dt); return; }
  // a blow on its way? They notice each one once
  if (!g.peace) { const w = danger(g, m); if (w) { const key = `${w.f.id}.${w.f.seq}.${w.f.spins}`; if (key !== m.seen) { m.seen = key; if (R.does.includes('crossed') ? g.dice() < m.wits : (w.f.atk!.heavy || g.dice() < 0.4) && g.dice() < m.wits) { if (R.does.includes('crossed')) { m.face = Math.atan2(w.f.x - m.x, w.f.z - m.z); trick(g, m, 'crossed'); } else hop(g, m, w.f); done(g, m, dt); return; } } } }
  if (m.timer(dt)) m.prey = g.peace || h.dead ? null : choose(g, m); if (m.prey && !m.prey.alive) m.prey = null; m.rest -= dt * (m.brisk > 0 ? 1.25 : 1) * (1 + m.m.rate);
  if (!g.peace && !h.dead && care(g, m, dt)) { done(g, m, dt); return; }
  if (m.prey) fight(g, m, m.prey, dt); else follow(g, m, dt); done(g, m, dt);
}
/** the end of a step: weight, walls, other people */
function done(g: Fight, m: Mate, dt: number) { if (m.snared > 0) { m.snared -= dt; m.vx = m.vz = 0; } m.x += m.vx * dt; m.z += m.vz * dt; g.solid(m, m.r); }
/** how near and how far they like to stand from whoever they shoot at */
const ROOM: Partial<Record<ArmId, [number, number]>> = { longbow: [6.8, 11.5], huntbow: [5, 8.2] };
/** with a bow: never close, never far, and never with a wall in between */
function stalk(g: Fight, m: Mate, f: Foe, dt: number) {
  const d = far(f, m), a = Math.atan2(f.x - m.x, f.z - m.z), v = m.pace, [near, most] = ROOM[m.armId] ?? [5, 9], see = clear(m, f), T = TRICKS.drawn, C = m.arm.chain; let tight: Foe | null = null, td = 2.3; for (const q of g.foes) if (q.awake && q.state !== 'down' && q.state !== 'sleep' && q.held <= 0) { const l = far(q, m) - q.r; if (l < td) { td = l; tight = q; } }
  if (tight && (m.cd.skip ?? 0) <= 0) { m.cd.skip = 3.4; hop(g, m, tight); return; }
  if (m.ready('drawn') && see && d > T.near && d < T.far && (m.hot > 0 || m.rest <= 0)) { m.hot = 0; trick(g, m, 'drawn', f); return; }
  if (m.rest <= 0 && see && d < most + 2.5) { m.chain = 0; m.chainEnd = Math.max(1, Math.min(C.length, 1 + Math.floor(g.dice() * C.length + (m.role.kind === 'damage' ? 1.2 : 0.4)))); strikeWith(g, m, C[0]!, f); return; }
  if (d > most || !see) { walk(m, f.x, f.z, v, dt, near); look(m, hyp(m.vx, m.vz) > 2.5 && !see ? Math.atan2(m.vx, m.vz) : a, dt); return; }
  // backwards while they come closer, sideways when they don't
  const w = a + Math.PI + m.side * (d < near ? 0.5 : 1.35), p = { x: m.x + Math.sin(w) * 2.4, z: m.z + Math.cos(w) * 2.4 }; if (!clear(m, p)) m.side = -m.side; walk(m, p.x, p.z, v * (d < near ? 0.78 : 0.34), dt, 0.3); look(m, a, dt);
}
function fight(g: Fight, m: Mate, f: Foe, dt: number) {
  if (m.bow) { stalk(g, m, f, dt); return; } if (m.ready('drawn') && far(f, m) > TRICKS.drawn.near && far(f, m) < 11 && clear(m, f) && (m.hot > 0 || m.rest <= 0)) { m.hot = 0; trick(g, m, 'drawn', f); return; }
  const d = far(f, m) - f.r + 0.4, a = Math.atan2(f.x - m.x, f.z - m.z), kind = m.role.kind, want = m.reach * 0.86, v = m.pace;
  if (m.ready('chop') && (f.state !== 'down' || m.hot > 0) && d < TRICKS.chop.reach[1] && d > (m.hot > 0 ? 0 : TRICKS.chop.reach[0]) && clear(m, f)) { m.hot = 0; trick(g, m, 'chop', f); return; } if (m.hot > 0 && d < want && m.ready('slap')) { m.hot = 0; trick(g, m, 'slap', f); return; }
  if (m.rest <= 0 && d < want + 0.35) { const C = m.arm.chain, n = kind === 'damage' ? C.length : Math.min(C.length, 3); m.chain = 0; m.chainEnd = Math.max(1, Math.min(n, 1 + Math.floor(g.dice() * n + (kind === 'damage' ? 1.2 : 0.4)))); strikeWith(g, m, C[0]!, f); return; }
  if (m.rest <= 0 || d > want + 2.6) { walk(m, f.x, f.z, v, dt, want * 0.8); look(m, hyp(m.vx, m.vz) > 2.5 && d > 4 ? Math.atan2(m.vx, m.vz) : a, dt); return; }
  // between chains: a step back, round to their side, or between them and you
  const back = a + Math.PI, h = g.hero, to = kind === 'support' ? Math.atan2(h.x - f.x, h.z - f.z) + 0.5 * m.side : back + 0.5 * m.side, r = want + (kind === 'tank' ? 0.1 : 0.9); walk(m, f.x + Math.sin(to) * r, f.z + Math.cos(to) * r, v * 0.5, dt, 0.3); look(m, a, dt);
}
function strikeWith(g: Fight, m: Mate, name: string, f: Foe | null) { start(m, name, f); g.ev.push({ t: 'mateMove', id: m.id, move: name, x: m.x, z: m.z }); }
/** where they walk when nothing is going on: behind you to either side, or at the place you gave them */
function follow(g: Fight, m: Mate, dt: number) {
  const h = g.hero, hold = m.stance === 'hold' && m.post && !g.peace, n = m.n, a = hyp(h.vx, h.vz) > 1 ? Math.atan2(h.vx, h.vz) : h.face; m.chain = 0; let x: number, z: number, near = 0.4;
  if (hold) [x, z] = m.post!; else { const w = a + Math.PI + [0.62, -0.62, 0][n]!, r = [2.3, 2.5, 3.6][n]!; x = h.x + Math.sin(w) * r; z = h.z + Math.cos(w) * r; const d = far(m, h); if (!m.going) { const p = { x, z }; if (d < 3.6 && !(hyp(h.vx, h.vz) > 1.2 && far(m, p) > 1.7) && d > 1.15) { halt(m, dt); if (h.dead || m.st % 9 < 5) look(m, Math.atan2(h.x - m.x, h.z - m.z), dt, 1.2); return; } m.going = true; } if (!clear(h, { x, z })) { x = h.x; z = h.z; near = 1.5; } }
  const l = hyp(x - m.x, z - m.z), v = hold ? m.pace : l > 5 ? h.st.speed * 1.22 : Math.max(2.1, hyp(h.vx, h.vz) * 1.03 + l * 0.35); if (walk(m, x, z, v, dt, near)) m.going = false; if (hyp(m.vx, m.vz) > 0.5) look(m, Math.atan2(m.vx, m.vz), dt, 9); else if (hold) { const f = g.foes.filter((q) => q.awake && far(q, m) < 16).sort((p, q) => far(p, m) - far(q, m))[0]; if (f) look(m, Math.atan2(f.x - m.x, f.z - m.z), dt, 4); }
}
/** left behind by a long way: they come running from where you came */
export function catchUp(g: Fight, m: Mate) { const h = g.hero, a = Math.atan2(m.x - h.x, m.z - h.z); for (const r of [17, 12, 8, 4, 2]) { const p = { x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r }, q = { ...p }; g.solid(p, m.r); if (far(p, q) < 0.6 || r === 2) { m.x = p.x; m.z = p.z; break; } } m.still(); m.post = null; if (m.own.stance === 'hold') m.own.stance = 'with'; m.face = Math.atan2(h.x - m.x, h.z - m.z); m.keep(); }

// ------------------------------------------------------------------ blows
function play(g: Fight, m: Mate, d: HeroMove, real: number) {
  const f = m.prey, dt = real * (m.move! in MATE_MOVES ? 1 : m.m.swing * (1 + m.m.rate) * 0.94) * (m.brisk > 0 ? 1 + KW('salts') : 1), t = m.mt, name = m.move!; if (f && f.alive && t < d.lock && (d.hits.length || d.shots)) look(m, Math.atan2(f.x - m.x, f.z - m.z), real, 16); halt(m, real); if (name === 'apron') { const L = g.foes.filter((q) => q.awake && far(q, m) < 7); if (L.length) look(m, Math.atan2(L.reduce((s, q) => s + q.x, 0) / L.length - m.x, L.reduce((s, q) => s + q.z, 0) / L.length - m.z), real, 8); } if (name === 'lift') { const o = g.mates.find((q) => q.id === m.care); if (!o || o.state !== 'down') { m.begin(null); return; } m.mt += m.has('quick') ? real / K('quick') - real : 0; }
  const [s0, s1] = d.slide; if (s1 > s0 && t >= s0 && t < s1) { const u = (q: number) => ss(-0.25, 1, (q - s0) / (s1 - s0)), a = ((u(Math.min(s1, t + dt)) - u(t)) * m.slide) / (1 - u(s0)); g.advance(m, Math.sin(m.face) * a, Math.cos(m.face) * a); }
  m.mt += dt; d.hits.forEach((x, n) => { const at = (x.t0 + x.t1) / 2; if (t < at && m.mt >= at) { if (n) m.done.clear(); swing(g, m, x, name); g.ev.push({ t: 'mateLand', id: m.id, move: name, x: m.x, z: m.z, face: m.face }); } }); if (d.cast !== undefined && !m.cast && m.mt >= d.cast) { m.cast = true; if (name in MATE_MOVES) release(g, m, name); }
  if (d.shots) while (m.fired < d.shots.length && m.mt >= d.shots[m.fired]!.t) loose(g, m, d.shots[m.fired++]!, name, f);
  const chaining = m.arm.chain[m.chain] === name; if (chaining && m.mt >= d.next && m.chain + 1 < m.chainEnd && f && f.alive && (d.shots ? far(f, m) > 1.8 && clear(m, f) : far(f, m) < m.reach + 1.6)) { m.chain++; strikeWith(g, m, m.arm.chain[m.chain]!, f); return; }
  if (m.mt >= d.dur || (d.walk > 0 && m.mt >= d.walk && !d.hits.length && name !== 'crossed')) { const [a, b] = m.role.rest; if (d.hits.length || d.shots) m.rest = a + g.dice() * (b - a); m.begin(null); m.care = 0; if (name === 'loop' && f && f.alive) hop(g, m, f); }
}
/** everybody in the way of a swing */
function swing(g: Fight, m: Mate, x: Hit, name: string) {
  const whole = Math.abs(x.to - x.from) >= 359, dir = Math.sign(x.to - x.from), quick = x.t1 - x.t0 < 0.02 || !!x.width, s = Math.sin(m.face), c = Math.cos(m.face), wide = name === 'chop' && m.has('wide') ? K('wide') : 0, range = x.range + (name === 'slap' && m.has('lights') ? KW('lights') - x.range : 0); let hits = 0; g.order = 0;
  for (const f of g.foes) {
    if (!f.alive || m.done.has(f.id) || (f.straw && f !== m.prey)) continue; const dx = f.x - m.x, dz = f.z - m.z, l = hyp(dx, dz), fw = dx * s + dz * c, sd = dx * c - dz * s; let ok = l < range + f.r; if (x.width) ok = fw > -0.35 && fw < range + f.r && Math.abs(sd) < x.width / 2 + f.r; else if (ok && !whole) { const a = Math.atan2(sd, fw), pad = Math.atan2(f.r, Math.max(l, 0.5)) + 0.06; ok = (a > Math.min(x.from, x.to) * D - pad && a < Math.max(x.from, x.to) * D + pad) || (l < 0.4 + f.r && Math.abs(a) < 2.2); } if (!ok && (x.ring || wide)) ok = hyp(f.x - m.x - s * (range - 0.9), f.z - m.z - c * (range - 0.9)) < Math.max(x.ring ?? 0, wide) + f.r; if (!ok || (f.state === 'work' && m.stance !== 'wild' && f !== m.prey)) continue;
    m.done.add(f.id); hits++; const a = Math.atan2(dx, dz) + (whole || quick ? 0 : dir * 0.5); blow(g, m, f, x.dmg, x, Math.sin(a), Math.cos(a), name, x.knock, whole || quick ? 0 : dir * 0.5);
    if (name === 'chop' && f.alive) { f.open = Math.max(f.open, TRICKS.chop.secs); f.openBy = Math.max(f.openBy, TRICKS.chop.open); } if (name === 'slap' && f.alive && !f.def.elite) g.doze(f, TRICKS.slap.sleep + (m.has('lights') ? K('lights') : 0));
  } if (hits) m.stop = Math.max(m.stop, x.stop * 0.7); if (hits >= TRAITS.busy.w! && m.busyT <= 0 && m.trait('busy')) { m.busyT = 2; m.hasten(TRAITS.busy.v); }
}
/** an arrow of theirs leaves. They aim where somebody will be, not where they are */
function loose(g: Fight, m: Mate, s: ShotDef, name: string, f: Foe | null) {
  const d = f ? far(f, m) : 8, T = (d / s.speed) * 0.85, still = !f || f.held > 0 || f.state === 'attack', a = f?.alive ? Math.atan2(f.x + (still ? 0 : f.vx * T) - m.x, f.z + (still ? 0 : f.vz * T) - m.z) : m.face, n = s.n ?? 1; if (Math.abs(wrap(a - m.face)) < 0.6) m.face = a;
  for (let i = 0; i < n; i++) {
    const w = m.face + (n > 1 ? (i / (n - 1) - 0.5) * (s.fan ?? 0) * D : 0), x = m.x + Math.sin(w) * 0.7, z = m.z + Math.cos(w) * 0.7, kind = m.armId === 'knives' ? 'bolt' as const : s.kind as ShotKind, q: Shot = { id: g.id(), kind, x, z, px: x, pz: z, vx: Math.sin(w) * s.speed, vz: Math.cos(w) * s.speed, t: 0, life: s.range / s.speed, mine: true, by: m.id, dmg: s.dmg, hits: new Set(), left: 1, aim: 0, pitch: 0, flown: 0, move: name, pierce: s.pierce || (name === 'drawn' && m.has('through')), hit: { t0: 0, t1: 0, from: 0, to: 0, range: 0, dmg: s.dmg, poise: s.poise, force: s.force, knock: s.knock, lift: 0, stop: 0.03 } };
    g.shots.push(q); g.ev.push({ t: 'mateShot', id: m.id, shot: q.id, kind, move: name, x, z, dx: Math.sin(w), dz: Math.cos(w) });
  }
}
/** and finds somebody. False = it goes past them */
export function arrowed(g: Fight, m: Mate, f: Foe, s: Shot, dx: number, dz: number): boolean {
  if (f.state === 'work' && f !== m.prey && m.stance !== 'wild') return false; const own = s.move === 'drawn'; g.order = 0; blow(g, m, f, s.dmg * (1 + (m.has('farther') ? Math.min(KW('farther'), s.flown * K('farther')) : 0)), s.hit!, dx, dz, s.move!, s.hit!.knock, 0); if (own && f.alive && m.has('telling')) { f.open = Math.max(f.open, KW('telling')); f.openBy = Math.max(f.openBy, K('telling')); } if (own && !f.alive && m.has('next')) m.cd.drawn = 0; return true;
}
/** somebody has walked into a wire of theirs */
export function sprung(g: Fight, by: number, f: Foe) { const m = g.mates.find((q) => q.id === by); if (!m || !m.has('barbs') || !f.alive) return; f.open = Math.max(f.open, 3); f.openBy = Math.max(f.openBy, KW('barbs')); blow(g, m, f, K('barbs'), { t0: 0, t1: 0, from: 0, to: 0, range: 0, dmg: K('barbs'), poise: 0, force: 'light', knock: 0, lift: 0, stop: 0 }, 0, 1, 'loop', 0, 0); }
/** one blow of theirs against one person */
export function blow(g: Fight, m: Mate, f: Foe, dmg: number, x: Hit, kx: number, kz: number, name: string, knock: number, side: number) {
  const h = g.hero, back = Math.abs(wrap(Math.atan2(m.x - f.x, m.z - f.z) - f.face)) > 1.9 && f.state !== 'work', crit = g.dice() < m.m.crit; dmg *= m.m.hit * m.role.dmg * (0.92 + g.dice() * 0.16); if (back) dmg *= 1.25 + m.m.back; if (crit) dmg *= 1 + m.m.critd; if (f.open > 0) dmg *= 1 + f.openBy; if (f.state === 'down') dmg *= 0.75; if (f.hp >= f.max && m.trait('opener')) dmg *= 1 + TRAITS.opener.v; if (f.hp < f.max * TRAITS.finisher.w! && m.trait('finisher')) dmg *= 1 + TRAITS.finisher.v; if (name in MATE_MOVES && m.trait('grip')) dmg *= 1 + TRAITS.grip.v; if (m.sprung > 0 && m.trait('spring')) { dmg *= 1 + TRAITS.spring.v; m.sprung = Math.min(m.sprung, 0.12); } if (m.has('debts') && !m.met.has(f.id)) dmg *= 1 + K('debts'); m.met.add(f.id); if (m.has('minds') && victim(g, f) === h && (f.state === 'attack' || f.state === 'press')) dmg *= 1 + K('minds');
  f.sore = m.id; f.soreT = 2.5; const was = f.alive; g.land(f, dmg, x, kx, kz, name, knock, side, { back, crit, by: m }); if (was && !f.alive) { if (m.up && m.m.kill) heal(g, m, m.m.kill); m.quick = 2; m.prey = m.prey === f ? null : m.prey; if (m.has('another')) m.cd.chop = 0; }
}
/** the moment something of theirs happens that isn't a blow */
function release(g: Fight, m: Mate, name: string) {
  const h = g.hero; if (name === 'holler') { const r = holler(m); g.ev.push({ t: 'mateCast', id: m.id, what: 'holler', x: m.x, z: m.z, r }); for (const f of g.foes) if (f.awake && !f.straw && f.mad <= 0 && far(f, m) < r + f.r) { f.grudge = m.id; f.grudgeT = TRICKS.holler.secs * (f.def.elite ? 0.6 : 1); if (m.has('louder')) { f.weak = f.grudgeT; f.weakBy = KW('louder'); } } }
  else if (name === 'apron') { m.shield = TRICKS.apron.secs; g.ev.push({ t: 'mateCast', id: m.id, what: 'apron', x: m.x, z: m.z, r: m.has('ward') ? K('ward') : TRICKS.apron.r }); }
  else if (name === 'tend') { const L = patients(g, m), one = [...ours(g)].find((b) => b.id === m.care && share(b) < 1) ?? L[0]; for (const b of [one, m.has('second') ? L.find((q) => q !== one) : undefined]) if (b) { const n = b.max * TRICKS.tend.heal * (1 + (m.has('dose') ? K('dose') : 0)); heal(g, b, n); g.ev.push({ t: 'mateCast', id: m.id, what: 'tend', x: m.x, z: m.z, r: 0, to: b.id, tx: b.x, tz: b.z }); if (m.has('salts')) { if (b === h) h.brisk = K('salts'); else (b as Mate).brisk = K('salts'); } } }
  else if (name === 'loop') { const L = g.snares.filter((s) => s.by === m.id && !s.shut), most = m.has('two') ? K('two') : 1; for (const s of L.slice(0, Math.max(0, L.length + 1 - most))) s.t = s.life; setSnare(g, m.x + Math.sin(m.face) * 0.55, m.z + Math.cos(m.face) * 0.55, m.id, TRICKS.loop.secs, true); }
  else if (name === 'pipe') { const r = whistle(m), secs = TRICKS.pipe.secs + (m.has('carries') ? KW('carries') : 0); g.ev.push({ t: 'mateCast', id: m.id, what: 'pipe', x: m.x, z: m.z, r }); for (const f of g.foes) if (f.awake && !f.straw && !f.def.elite && !f.under && f.mad <= 0 && f.state !== 'down' && far(f, m) < r + f.r) { if (f.def.beast) g.doze(f, secs); else { const v = victim(g, f); g.stagger(f); f.face = Math.atan2(f.x - v.x, f.z - v.z); } } }
  else if (name === 'lift') { const o = g.mates.find((q) => q.id === m.care); if (o?.state === 'down') raise(g, o, m.has('quick') ? KW('quick') : DOWN.up, 'mate'); }
}
/** health for anybody of ours. The hero has rules of their own */
export function heal(g: Fight, b: Body, n: number) { if (b === g.hero) { const a = g.mend(n); if (a > 0.5) g.ev.push({ t: 'heal', n: Math.round(a) }); return a; } const a = Math.min(n * (1 + (b as Mate).m.flask), b.max - b.hp); if ((b as Mate).state === 'down') return 0; b.hp += a; return a; }
/** back on their feet */
export function raise(g: Fight, m: Mate, up: number, by: 'hero' | 'mate' | 'self') { if (m.state !== 'down') return; m.state = 'rise'; m.st = 0; m.fall = null; m.hp = Math.max(m.hp, m.max * up); m.safe = DOWN.safe; m.begin('getup'); g.ev.push({ t: 'mateUp', id: m.id, who: m.who, by, x: m.x, z: m.z }); }
/** something of theirs hits one of ours. Returns whether it touched them */
export function wound(g: Fight, m: Mate, dmg: number, dx: number, dz: number, heavy: boolean, by: Foe | null): boolean {
  if (!m.up || m.safe > 0) return false; const R = m.role, whole = dmg; dmg *= m.m.soak * R.soak * (land.stern?.[1] ?? 1); if (by && by.weak > 0) dmg *= 1 - by.weakBy; if (g.banner && far(m, g.banner) < BANNER.radius) dmg *= 1 - BANNER.shield; if (g.hero.oath > 0 && far(m, g.hero) < 7) dmg *= 1 - OATH.share; if (sheltered(g, m)) dmg *= 1 - TRICKS.apron.soft; if (m.has('mule') && share(m) < K('mule')) dmg *= 1 - KW('mule'); if (m.trait('steady') && share(m) < TRAITS.steady.w!) dmg *= 1 - TRAITS.steady.v; if (m.trait('padded') && m.hurtT > TRAITS.padded.w!) dmg *= 1 - TRAITS.padded.v;
  const held = m.move === 'crossed' && Math.abs(wrap(Math.atan2(-dx, -dz) - m.face)) < 1.4; if (held) { dmg *= 1 - TRICKS.crossed.soft; if (m.has('swallow')) heal(g, m, m.max * K('swallow')); } const k = held ? 0.8 : R.kind === 'tank' ? 1.2 : heavy ? 4.4 : 2.4; m.kx += dx * k; m.kz += dz * k; m.hp -= dmg; m.hurtT = 0; m.stop = Math.max(m.stop, held ? 0.05 : 0.03); if (by) by.stop = Math.max(by.stop, held ? 0.05 : 0.02);
  g.ev.push({ t: 'mateHurt', id: m.id, x: m.x, z: m.z, dx, dz, heavy, held, dmg: Math.round(dmg) }); if (by && by.alive && m.has('grudge')) { by.hp = Math.max(1, by.hp - whole * K('grudge')); g.ev.push({ t: 'spark', x: by.x, z: by.z }); } if (m.has('starch')) { const b = ours(g).filter((q) => q !== m && far(q, m) < 12).sort((a, c) => share(a) - share(c))[0]; if (b && share(b) < 1) heal(g, b, b.max * K('starch')); }
  if (m.hp <= 0 && !m.spared && m.m.powers.has('notyet')) { m.spared = true; m.hp = 1; m.safe = 1; }
  if (m.hp <= 0) { m.hp = 0; m.state = 'down'; m.st = 0; m.stirs = 0; m.still(); m.begin('downed'); m.vx = dx * 1.5; m.vz = dz * 1.5; m.face = Math.atan2(-dx, -dz); g.ev.push({ t: 'mateDown', id: m.id, who: m.who, x: m.x, z: m.z }); } else if (heavy && !held && !m.trait('rooted') && R.kind !== 'tank' && !['chop', 'lift'].includes(m.move ?? '')) { m.begin('stagger'); m.care = 0; m.rest = 0.3; } return true;
}
/** once a step, for everybody who is with you: air, apron, coins in deep pockets */
export function company(g: Fight, dt: number) {
  const h = g.hero; g.hush = g.mates.some((m) => m.up && m.has('hushed')) ? 1 - K('hushed') : 1; if (g.power('tiptoe')) g.hush *= POWERS.tiptoe.v; people = [h, ...g.mates.filter((m) => m.state !== 'down'), ...g.folk]; for (const m of g.mates) { m.keep(); stepMate(g, m, dt); } if (h.brisk > 0) h.brisk -= dt; if (h.dead) return;
  for (const m of g.mates) if (m.up) { if (m.has('linen')) for (const b of ours(g)) if (far(b, m) < KW('linen') && b.hp < b.max && (b === h ? h.lastHit : (b as Mate).hurtT) > 3) b.hp = Math.min(b.max, b.hp + b.max * K('linen') * dt); if (m.shield > 0 && m.has('ward')) for (const b of ours(g)) if (far(b, m) < K('ward') && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * KW('ward') * dt); if (m.has('pockets')) for (const d of g.spoils.lying) if (!d.item && d.t > 0.6 && hyp(d.x - m.x, d.z - m.z) < K('pockets')) g.spoils.pocket(d, 1 + KW('pockets')); }
  // nobody stands in anybody's boots
  for (let i = 0; i < g.mates.length; i++) { const m = g.mates[i]!; const out = (x: number, z: number, r: number, k: number) => { const dx = m.x - x, dz = m.z - z, d = hyp(dx, dz); if (d < r && d > 1e-4) { const p = Math.min(r - d, 0.07) * k; m.x += (dx / d) * p; m.z += (dz / d) * p; } }; if (!h.move?.startsWith('dash') && m.state !== 'down') out(h.x, h.z, h.r + m.r + 0.12, 1); for (let j = 0; j < g.mates.length; j++) if (j !== i) out(g.mates[j]!.x, g.mates[j]!.z, m.r * 2 + 0.2, 0.6); if (m.state !== 'down') for (const f of g.foes) if (f.alive && f.state !== 'down' && !f.carried) { const dx = f.x - m.x, dz = f.z - m.z, r = f.r + m.r, d = hyp(dx, dz); if (d < r && d > 1e-4) { const p = Math.min(r - d, 0.07), w = f.straw || f.state === 'work' ? 0 : f.def.elite ? 0.1 : 0.5; f.x += (dx / d) * p * w; f.z += (dz / d) * p * w; m.x -= (dx / d) * p * (1 - w); m.z -= (dz / d) * p * (1 - w); } } for (const v of g.folk) out(v.x, v.z, 0.8, 1); }
}
