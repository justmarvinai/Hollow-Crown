/** The right button. Three shapes for all eighteen weapon types: load and let go, keep going while it is held, or one blow with a trick in it */
import { ARM_OF, ROLE, type Arm } from '../content/arms';
import { MOVES, PAGE, SLIP, WIND } from '../content/moves';
import { POWERS } from '../content/items';
import { aimed } from './harrier';
import { chord } from './kits';
import type { Hero, Input } from './bodies';
import type { Fight } from './fight';
import { page, loose } from './air';
import { ss, turn } from './math';
import { V } from './panes';

const holdAt = (a: Arm) => a.load?.at ?? a.loop?.at ?? 0;
export function press(g: Fight, h: Hero, i: Input) { h.charge = 0; h.full = false; h.braceT = 0; h.fullT = 0; h.clean = false; h.nocked = 0; h.released = false; h.loopT = 0; if (h.arm.heavy === 'slipby') round(g, h, i); else g.start(h.arm.heavy, i); if (h.primed && h.arm.load) { h.charge = 1; h.full = true; h.primed = false; g.ev.push({ t: 'charged' }); } }
/** the weapon is up and nothing has left it yet */
export const raised = (h: Hero) => h.move === h.arm.heavy && !h.landed && !h.fired && !h.cast && h.mt <= holdAt(h.arm) + 1e-6;
export const looping = (h: Hero) => !!h.arm.loop && h.move === h.arm.loop.move;
/** runs while the heavy itself plays; true holds time still */
export function during(g: Fight, h: Hero, i: Input, dt: number, moving: boolean): boolean {
  const a = h.arm; if (h.move !== a.heavy || h.landed || h.cast || h.fired) return false; const at = holdAt(a); if (h.mt < at) h.braceT += dt; if (!i.heavy && !h.released) { h.released = true; if (h.cls === 'harrier' && a.load) aimed(g, h); }
  if (a.loop) { if (!h.released && h.mt < at && h.mt + dt * h.rate >= at) { h.begin(a.loop.move); h.loopT = 0; h.loopHit = 0.04; h.done.clear(); h.fired = 0; g.order = 0; g.ev.push({ t: 'loop', move: a.loop.move, on: true }); return true; } return false; }
  const L = a.load; if (!L || h.released || h.mt > at + 1e-6 || h.mt + dt * h.rate < at) return false;
  h.mt = at; h.braceT += dt; h.charge = Math.min(1, h.charge + (dt * h.rate) / (L.full * (h.has('back') ? V('back') : h.has('breathin') ? V('breathin') : 1))); h.aimT = 0; h.face = turn(h.face, h.aim, 9 * dt); if (h.full) h.fullT += dt; if (h.charge >= 1 && !h.full) { h.full = true; g.ev.push({ t: 'charged' }); } const more = MOVES[a.heavy]!.shots?.[0]?.more ?? 0; if (more && Math.floor(h.charge * more + 1e-6) > h.nocked) g.ev.push({ t: 'nock', n: ++h.nocked }); if (moving && L.walk) g.walk(i, dt, L.walk * (h.has('onfoot') ? V('onfoot') : 1)); else g.settle(dt); return true;
}
/** true = the held heavy runs this step by itself */
export function loop(g: Fight, h: Hero, i: Input, dt: number): boolean {
  const a = h.arm, L = a.loop; if (!L || h.move !== L.move) return false; const wish = Math.hypot(i.mx, i.mz), round = !!L.hit && Math.abs(L.hit.to - L.hit.from) >= 359; h.loopT += dt; h.mt += dt * h.rate; h.aimT = 0; h.charge = L.wind ? Math.min(1, h.loopT / L.wind) : 1;
  if (L.wind && h.charge >= 1 && !h.full) { h.full = true; g.ev.push({ t: 'charged' }); }
  let tx = 0, tz = 0; if (L.rush) { h.face = turn(h.face, h.aim, 2.8 * dt); const v = L.rush * ss(-0.04, 0.1, h.loopT); tx = Math.sin(h.face) * v; tz = Math.cos(h.face) * v; } else { const always = a.loop!.move === 'spin', dir = wish > 0.1 ? Math.atan2(i.mx, i.mz) : h.aim, v = wish > 0.1 || always ? h.st.speed * L.walk * ss(0, 0.12, h.loopT) * h.rate : 0; tx = Math.sin(dir) * v; tz = Math.cos(dir) * v; if (!round) h.face = turn(h.face, h.aim, 14 * dt); }
  const k = Math.min(1, (L.rush ? 14 : 9) * dt); h.vx += (tx - h.vx) * k; h.vz += (tz - h.vz) * k; h.x += h.vx * dt; h.z += h.vz * dt; const wall = g.solid(h, h.r);
  if ((h.loopHit -= dt * h.rate) <= 0) { h.loopHit += L.every; if (h.loopHit < 0) h.loopHit = L.every; g.order = 0; if (L.hit && !L.rush) { h.done.clear(); g.sweep(L.move === 'spin' && g.power('undertow') ? { ...L.hit, knock: 0 } : L.hit, L.move); } if (L.shot) { loose(g, { ...L.shot, hand: h.fired++ % 2 ? 'L' : 'R' }, L.move); } } if (L.rush && L.hit) { g.order = 0; g.sweep(L.hit, L.move); }
  if (L.move === 'spin' && g.power('undertow')) for (const f of g.foes) if (f.alive && !f.def.elite && f.state !== 'down' && f.state !== 'work') { const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz) || 1; if (d < POWERS.undertow.v && d > 1.3) { const v = (3.4 * dt) / d; f.x += dx * v; f.z += dz * v; g.solid(f, f.r); } }
  const spent = h.loopT > (L.free ?? 0), drain = (h.cls === 'reaver' || h.cls === 'harrier') && !(L.rush && g.power('straight')) ? (L.drain ?? 0) * (h.has('lungs') ? V('lungs') : 1) : 0; if (L.rush) h.streak = 0; if (spent && drain && h.blood <= 0 && h.harvest <= 0 && h.quiver <= 0) { h.power = Math.max(0, h.power - drain * dt); h.streak = 0; }
  const least = L.rush ? 0.2 : 0.28, dry = spent && drain > 0 && h.power <= 0 && h.blood <= 0 && h.quiver <= 0; if (h.loopT > L.time || (h.loopT > least && (!i.heavy || dry || (!!L.rush && wall)))) { const q = h.charge; h.vx *= L.rush ? 0.5 : 0.3; h.vz *= L.rush ? 0.5 : 0.3; if (round) h.face = h.aim; g.ev.push({ t: 'loop', move: L.move, on: false }); g.start(L.end, i); h.charge = q; } return true;
}
/** how a load, or the wind-up of a held heavy, changes the blow that follows */
export function loaded(h: Hero, m: string): { q: number; dmg: number; knock: number; range: number; stop: number } { const a = h.arm, L = m === a.heavy ? a.load : m === a.loop?.end && a.loop.wind ? WIND : undefined; return L ? { q: h.charge, dmg: L.dmg, knock: L.knock, range: L.range, stop: L.stop } : { q: 0, dmg: 1, knock: 1, range: 0, stop: 0 }; }
/** is this a move of the weapon in hand, and is it the heavy kind? */
export const mine = (h: Hero, m: string) => m in ARM_OF && ARM_OF[m] === h.armId;
export const heavyish = (m: string) => ROLE[m] === 'heavy' || ROLE[m] === 'loop' || ROLE[m] === 'end';
/** what a Cantor's heavy lets out besides its own blow */
export function release(g: Fight, h: Hero, m: string) { if (h.cls !== 'cantor' || h.rung || (m !== h.arm.heavy && m !== h.arm.loop?.end)) return; h.rung = true; if (m === 'chapter') pages(g, h); else chord(g, h, m === 'chord'); }
function pages(g: Fight, h: Hero) { const N = g.notes.slice(), extra = 2 + Math.round(h.charge * PAGE.more) + (g.power('forty') ? POWERS.forty.v : 0), k = 1 + h.charge * 0.5; N.forEach((n, i) => { g.ev.push({ t: 'fade', x: n.x, z: n.z }); page(g, n.x, n.z, PAGE.dmg * k, PAGE.speed, PAGE.burst, i, false); }); for (let i = 0; i < extra; i++) page(g, h.x + Math.sin(h.face) * 0.6, h.z + Math.cos(h.face) * 0.6, PAGE.extra * k, PAGE.speed, PAGE.burst, i, false); if (h.choir <= 0) g.notes.length = 0; if (N.length) { h.lastChord = N.length; if (N.length >= 4) g.mend(h.max * 0.06); } }
/** two knives: you are suddenly behind them */
function round(g: Fight, h: Hero, i: Input) { const p = g.pick(SLIP.reach, 0.8); h.from = [h.x, h.z]; if (p) { const a = Math.atan2(p.x - h.x, p.z - h.z), r = p.r + 0.95; h.goal = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r]; h.aim = a; } else h.goal = [h.x + Math.sin(h.aim) * SLIP.bare, h.z + Math.cos(h.aim) * SLIP.bare]; const c = { x: h.goal[0], z: h.goal[1] }; g.solid(c, h.r); h.goal = [c.x, c.z]; g.start('slipby', i); h.face = p ? Math.atan2(p.x - h.x, p.z - h.z) : h.aim; h.goalId = p?.id ?? 0; if (p && g.power('nobody')) h.sure = Math.max(h.sure, SLIP.t1 + POWERS.nobody.v); h.safe = Math.max(h.safe, SLIP.safe); g.ev.push({ t: 'slip', x: h.x, z: h.z, tx: h.goal[0], tz: h.goal[1] }); }
/** the way there, and turning round once you arrive */
export function slipping(g: Fight, h: Hero, dt: number) { const u = (t: number) => ss(SLIP.t0, SLIP.t1, t), a = u(h.mt), b = u(h.mt + dt); if (b > a) { const k = (b - a) / Math.max(1e-4, 1 - a); h.x += (h.goal[0] - h.x) * k; h.z += (h.goal[1] - h.z) * k; } if (h.mt > SLIP.t0) { const p = g.foes.find((f) => f.id === h.goalId && f.alive); if (p && h.mt > (SLIP.t0 + SLIP.t1) / 2 && h.mt < 0.22) { h.aim = Math.atan2(p.x - h.x, p.z - h.z); h.face = turn(h.face, h.aim, 40 * dt); } } }
