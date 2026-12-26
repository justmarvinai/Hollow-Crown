/** The ones with ideas of their own: sacks, poles and beetles, the Beadle and his row, the Miller and his stone, the Old Queen, and everybody with a name. Who may attack and when is in folk.ts. */
import { BEADLE, CRASH, FOES, LINE, NAMED, ONBACK, POLE, QUEEN, SACK, STONE, type FoeAttack, type FoeKind, type Habit, type Hit } from '../content/moves';
import { noteHit } from './air';
import type { Body, Foe, Stone } from './bodies';
import { land, SOLIDS } from './field';
import { harder, type Fight } from './fight';
import { clamp, hyp, turn, wrap } from './math';
import { ours, wound, type Mate } from './mate';
import { pickHunter } from './beasts';

const inArc = (dx: number, dz: number, face: number) => wrap(Math.atan2(dx, dz) - face);
/** what one of the row does to whoever stands in the way. Drawn on the ground while they get ready */
export const CHARGE: FoeAttack = { dur: 9, at: LINE.wait, lock: 0, range: LINE.len, width: 1.25, dmg: LINE.dmg, heavy: true, knock: 9, slide: 0, from: 0 };
const NO_FORCE: Record<string, number> = { light: SACK.light, medium: SACK.medium, heavy: SACK.heavy };

/** a blow is about to land. What is left of it, and what it still does to their balance */
export function guard(g: Fight, f: Foe, dmg: number, x: Hit, kx: number, kz: number): { dmg: number; x: Hit } {
  if (f.under) return { dmg: 0, x };
  if (f.def.role === 'ambush' && f.state === 'work') return { dmg: dmg * POLE.first, x: { ...x, force: 'heavy' } };
  if (f.def.role === 'swarm' && f.state === 'down') return { dmg: dmg * (1 + ONBACK.more), x };
  if (f.sack > 0 && f.state !== 'down' && f.state !== 'dizzy' && f.state !== 'sleep' && Math.abs(inArc(-kx, -kz, f.face)) < SACK.half) {
    f.sack -= NO_FORCE[x.force] ?? SACK.light; g.ev.push({ t: 'soak', id: f.id, x: f.x, z: f.z, what: 'sack' }); if (f.sack <= 0) { burst(g, f); return { dmg: dmg * 0.6, x: { ...x, force: 'medium' } }; } return { dmg: dmg * SACK.through, x: { ...x, force: 'light', poise: x.poise * 0.25, knock: x.knock * 0.3, lift: 0 } };
  }
  if (f.kind === 'beadle' && shielded(g, f)) { g.ev.push({ t: 'soak', id: f.id, x: f.x, z: f.z, what: 'men' }); return { dmg: dmg * BEADLE.shield, x: { ...x, poise: x.poise * 0.6 } }; }
  return { dmg, x };
}
/** two of his levies are enough to stand in the way of most things */
export function shielded(g: Fight, f: Foe) { let n = 0; for (const o of g.foes) if (o.kind === 'levy' && o.slot < 6 && o.pack === f.pack && o.alive && o.state !== 'down' && hyp(o.x - f.x, o.z - f.z) < BEADLE.near) n++; return n >= BEADLE.need; }
/** the sack gives. Nobody sees anything for a moment */
function burst(g: Fight, f: Foe) {
  f.sack = 0; f.open = 4; f.openBy = SACK.open; g.flour.push({ x: f.x, z: f.z, r: SACK.cloud, t: SACK.time }); g.ev.push({ t: 'puff', x: f.x, z: f.z, r: SACK.cloud });
  for (const o of g.foes) if (o !== f && o.alive && !o.def.elite && hyp(o.x - f.x, o.z - f.z) < SACK.cloud + o.r) { if (o.token && o.state === 'press') { o.token = false; o.state = 'stalk'; } o.rest = Math.max(o.rest, SACK.blind); } g.later(0, () => { if (f.alive) g.stagger(f); });
}
/** somebody with a name is one of the others, only much more so */
export function christen(f: Foe, name: string, habits: Habit[]) {
  const d = FOES[f.kind], q = habits.includes('quick') ? NAMED.quick : 1; f.named = name; f.habits = habits; f.def = { ...d, hp: d.hp * NAMED.hp, poise: habits.includes('stubborn') ? 1e6 : d.poise * NAMED.poise, elite: true, mass: NAMED.mass, r: d.r * 1.12, speed: d.speed * q, run: d.run * q, rest: [d.rest[0] / q, d.rest[1] / q], notice: 0.9, see: 7 }; f.r = f.def.r; f.poise = f.def.poise; const k = (f.def.hp / d.hp); f.hp = f.max = Math.round(f.max * k);
}

// ------------------------------------------------------------------ what they do next
export function pick(g: Fight, f: Foe, v: Body): string {
  const p = f.hp / f.max, d = hyp(f.x - v.x, f.z - v.z), r = g.dice(); f.count++;
  if (f.named) { if (f.habits.includes('loud') && !f.calls && p < NAMED.loud) { f.calls = 1; g.ev.push({ t: 'call', id: f.id }); summon(g, f, NAMED.call, f.kind === 'scarecrow' ? 'harvester' : f.kind); } const n = Object.keys(f.def.attacks); return n[r < 0.6 ? 0 : 1]!; }
  switch (f.kind) {
    case 'beadle': if (f.calls < 2 && p < BEADLE.calls[f.calls]!) { f.calls++; return 'whistle'; } if (f.count % 4 === 3 && !g.foes.some((o) => o.march) && g.foes.filter((o) => o.pack === f.pack && o.alive).length < 9) return 'line'; return d > 4.4 ? (r < 0.6 ? 'poke' : 'bring') : r < 0.45 ? 'round' : r < 0.75 ? 'poke' : 'bring';
    case 'miller': if (f.bare) return 'fist'; if (d > 3.6 && f.count % 2 === 0) return 'roll'; if (f.count % 5 === 4) return 'roll'; return d < 3 && r < 0.45 ? 'heave' : 'swipe';
    case 'queen': if (f.calls < 2 && p < QUEEN.calls[f.calls]!) { f.calls++; return 'brood'; } if (f.count % 5 === 4) return 'dig'; if (f.count % 2 === 0) return 'charge'; return d < 2.9 || Math.abs(inArc(v.x - f.x, v.z - f.z, f.face)) > 1.3 ? 'stamp' : 'bite';
    default: return pickHunter(g, f, v);
  }
}
/** somewhere out of the way where people can come from: with room to stand, and with nothing in between that they would run against */
function entry(g: Fight, f: Foe, far: number, n: number): { x: number; z: number } {
  const B = land.bounds, q = { x: 0, z: 0 }; for (let i = 0; i < 24; i++) { const l = far * (i < 14 ? 1 : 0.7), k = i % 14, a = (k % 2 ? -1 : 1) * (0.5 + Math.floor(k / 2) * 0.42 + n * 0.35), x = clamp(f.x + Math.sin(a) * l, B.x0 + 1, B.x1 - 1), z = clamp(f.z + Math.cos(a) * l, B.z0 + 1, B.z1 - 1), d = hyp(x - f.x, z - f.z); if (d < l * 0.6) continue; let ok = true; for (let t = 0; ok && t < d - 0.8; t += 0.55) { q.x = x + ((f.x - x) * t) / d; q.z = z + ((f.z - z) * t) / d; ok = !g.solid(q, 0.45); } if (ok) return { x, z }; } return { x: f.x, z: f.z };
}
/** more of them. Beetles come out of their nests, everybody else over the edge of the picture */
export function summon(g: Fight, f: Foe, n: number, kind: FoeKind) {
  const h = g.hero, nests = kind === 'beetle' ? land.props.filter((p) => p.k === 'nest' && hyp(p.x - f.x, p.z - f.z) < 22) : [];
  for (let i = 0; i < n + g.company.out.length; i++) { const N = nests.length ? nests[i % nests.length]! : null, a = i * 2.4, p = N ? { x: N.x + Math.sin(a) * 0.7, z: N.z + Math.cos(a) * 0.7 } : entry(g, f, (f.kind === 'thresher' ? 12.6 : 9) + (i % 3) * 1.4, i), o = g.add(kind, p.x, p.z, f.pack, 3 + i, f.lvl); o.calls = -1; o.poor = true; o.state = 'stalk'; o.begin(null); o.delay = 0.3 + i * 0.3; o.face = Math.atan2(h.x - o.x, h.z - o.z); o.keep(); g.ev.push({ t: 'come', id: o.id, x: o.x, z: o.z }); }
}

// ------------------------------------------------------------------ the row
/** six spears next to each other, and one of them is missing */
export function line(g: Fight, f: Foe, v: Body, n: number) {
  const a = Math.atan2(v.x - f.x, v.z - f.z), s = Math.sin(a), c = Math.cos(a), away = Math.max(6.5, hyp(v.x - f.x, v.z - f.z) + 1), gap = 1 + Math.floor(g.dice() * (n - 2)), ids: number[] = [];
  for (let i = 0; i < n; i++) { if (i === gap) continue; const o = (i - (n - 1) / 2) * LINE.gap, x = v.x - s * away + c * o, z = v.z - c * away - s * o, p = { x: x - s * LINE.back + c * o * 0.4, z: z - c * LINE.back - s * o * 0.4 }; const w = { x, z }; g.solid(w, 0.42); g.solid(p, 0.42); const q = g.add('levy', p.x, p.z, f.pack, 6 + i, f.lvl); q.calls = -1; q.poor = true; q.state = 'march'; q.begin(null); q.march = { x: w.x, z: w.z, a, wait: -1.15, gone: 0, hits: new Set() }; q.face = a; q.hp = Math.round(q.max * LINE.hp); q.keep(); ids.push(q.id); }
  g.ev.push({ t: 'row', ids, go: false, x: v.x - s * away, z: v.z - c * away, a });
}
/** first they run to their place, then they show their spears, then they come. Whoever falls leaves another gap */
export function march(g: Fight, f: Foe, dt: number) {
  const m = f.march!; m.wait += dt; f.st += dt; const s = Math.sin(m.a), c = Math.cos(m.a);
  if (m.wait < 0) { const dx = m.x - f.x, dz = m.z - f.z, l = hyp(dx, dz), v = Math.min(9, l / Math.max(0.05, -m.wait)); f.vx = l > 0.02 ? (dx / l) * v : 0; f.vz = l > 0.02 ? (dz / l) * v : 0; f.x += f.vx * dt; f.z += f.vz * dt; f.face = turn(f.face, m.a, 12 * dt); if (m.wait + dt >= 0) { f.begin('level'); f.atk = CHARGE; f.hitDone = false; } return; }
  if (m.wait < LINE.wait) { f.mt += dt; f.vx *= 0.8; f.vz *= 0.8; f.face = m.a; if (m.wait + dt >= LINE.wait && !m.gone) g.ev.push({ t: 'row', ids: [f.id], go: true, x: f.x, z: f.z, a: m.a }); return; }
  f.mt += dt; f.hitDone = true; const v = LINE.speed * Math.min(1, (m.wait - LINE.wait) * 5); f.vx = s * v; f.vz = c * v; f.x += f.vx * dt; f.z += f.vz * dt; m.gone += v * dt;
  for (const o of [g.hero, ...g.mates] as Body[]) { if (m.hits.has(o.id)) continue; const dx = o.x - f.x, dz = o.z - f.z, fw = dx * s + dz * c, sd = Math.abs(dx * c - dz * s); if (fw > -0.2 && fw < LINE.range && sd < 0.62 + o.r * 0.5) { m.hits.add(o.id); g.ev.push({ t: 'foeSwing', id: f.id, attack: 'thrust', x: f.x, z: f.z, hit: true }); if (o === g.hero) g.hurt(LINE.dmg, s, c, true, f); else if ((o as Mate).up) wound(g, o as Mate, LINE.dmg * harder('dmg', f.lvl), s, c, true, f); if ((f.state as string) !== 'march') { f.march = null; return; } } }
  if (m.gone >= LINE.len || f.stuck > 0.6) { f.march = null; f.atk = null; f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = 0.8 + g.dice(); }
}

// ------------------------------------------------------------------ the stone
export function release(g: Fight, f: Foe, v: Body, speed: number) {
  f.bare = true; const s = Math.sin(f.face), c = Math.cos(f.face), x = f.x + s * 1.1, z = f.z + c * 1.1; g.stones.push({ id: g.id(), x, z, px: x, pz: z, vx: s * speed, vz: c * speed, roll: 0, t: 0, left: STONE.bounces, by: f.id, mine: false, hits: new Set(), still: false }); g.ev.push({ t: 'mill', id: f.id, s: 'go', x, z, v: speed }); void v;
}
export const stoneOf = (g: Fight, f: Foe): Stone | undefined => g.stones.find((s) => s.by === f.id);
/** you hit the stone. It goes where you hit it, and from now on it is yours */
export function shove(g: Fight, s: Stone, dx: number, dz: number, v: number) { const l = hyp(dx, dz) || 1; s.vx = (dx / l) * v; s.vz = (dz / l) * v; s.mine = true; s.still = false; s.t = 0; s.hits.clear(); s.left = Math.max(s.left, 3); g.ev.push({ t: 'mill', id: s.by, s: 'turn', x: s.x, z: s.z, v }); }
export function stepStones(g: Fight, dt: number) {
  for (const s of g.stones) {
    s.px = s.x; s.pz = s.z; s.t += dt; const v = hyp(s.vx, s.vz), who = g.foes.find((f) => f.id === s.by && f.alive); if (s.still) continue; const k = Math.max(0, v - STONE.drag * dt) / (v || 1); s.vx *= k; s.vz *= k; s.x += s.vx * dt; s.z += s.vz * dt; s.roll += (v * dt) / STONE.r;
    const p = { x: s.x, z: s.z }; if (g.solid(p, STONE.r)) { const nx = p.x - s.x, nz = p.z - s.z, l = hyp(nx, nz) || 1, into = -(s.vx * nx + s.vz * nz) / l; s.x = p.x; s.z = p.z; if (into > 0.3) { s.vx += (nx / l) * into * 1.86; s.vz += (nz / l) * into * 1.86; s.hits.clear(); s.left--; if (into > 1.5) g.ev.push({ t: 'mill', id: s.by, s: 'wall', x: s.x, z: s.z, v: into }); /* it comes round a little towards somebody, so that standing in a corner is no answer */ const h = g.hero, a = Math.atan2(s.vx, s.vz), w = Math.atan2(h.x - s.x, h.z - s.z), n = a + clamp(wrap(w - a), -0.35, 0.35) * (s.mine ? 0 : 1), q = hyp(s.vx, s.vz); s.vx = Math.sin(n) * q; s.vz = Math.cos(n) * q; } }
    if (v < STONE.stop || s.left < 0) { s.still = true; s.vx = s.vz = 0; g.ev.push({ t: 'mill', id: s.by, s: 'stop', x: s.x, z: s.z, v: 0 }); continue; }
    const dx = s.vx / (v || 1), dz = s.vz / (v || 1), lvl = who?.lvl ?? g.tough;
    if (!s.mine) for (const o of ours(g) as Body[]) if (!s.hits.has(o.id) && hyp(o.x - s.x, o.z - s.z) < STONE.r + o.r + 0.06) { s.hits.add(o.id); const dmg = FOES.miller.attacks.roll!.dmg; if (o === g.hero) { if (g.hero.safe <= 0 || g.hero.dead) g.ev.push({ t: 'mill', id: s.by, s: 'hit', x: s.x, z: s.z, v }); g.hurt((dmg * harder('dmg', lvl)) / harder('dmg', g.tough), dx, dz, true, null); } else wound(g, o as Mate, dmg * harder('dmg', lvl), dx, dz, true, who ?? null); }
    for (const o of g.foes) if (o.alive && o.id !== s.by && !o.mock && o.state !== 'down' && !s.hits.has(o.id) && hyp(o.x - s.x, o.z - s.z) < STONE.r + o.r) { s.hits.add(o.id); g.order = 0; g.strike(o, STONE.dmg, noteHit(STONE.dmg, 90, 'heavy', v * 0.6, 0.05), dx, dz, 'barrel', v * 0.6, 0, s); }
    if (who && s.t > (s.mine ? 0 : 0.7) && who.state !== 'dizzy' && hyp(who.x - s.x, who.z - s.z) < STONE.r + who.r + 0.05) { g.ev.push({ t: 'mill', id: s.by, s: 'hit', x: s.x, z: s.z, v }); g.order = 0; g.strike(who, STONE.dmg * STONE.own * (s.mine ? 1.5 : 1), noteHit(STONE.dmg, 40, 'medium', 4, 0.09), dx, dz, 'barrel', 4, 0, s); if (who.alive) g.daze(who, STONE.down, true); s.vx *= -0.25; s.vz *= -0.25; }
  }
  if (g.stones.length) g.stones = g.stones.filter((s) => g.foes.some((f) => f.id === s.by) || s.t < 12);
}
/** he goes and picks it up again */
export function fetch(g: Fight, f: Foe, dt: number, go: (x: number, z: number, v: number, a?: number) => void) {
  const s = stoneOf(g, f); if (!s) { f.bare = false; f.state = 'stalk'; f.begin(null); return; } const d = hyp(s.x - f.x, s.z - f.z);
  if (f.move === 'lift') { f.mt += dt; f.vx *= 0.8; f.vz *= 0.8; if (f.mt >= 0.45 && f.bare) { f.bare = false; g.stones.splice(g.stones.indexOf(s), 1); g.ev.push({ t: 'mill', id: f.id, s: 'up', x: f.x, z: f.z, v: 0 }); } if (f.mt >= 0.9) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = 0.3; } return; }
  if (!s.still) { f.state = 'stalk'; f.st = 0; return; } if (d < 1.35 + f.r * 0.3 || f.st > 8) { f.begin('lift'); f.face = Math.atan2(s.x - f.x, s.z - f.z); return; } go(s.x, s.z, f.def.run * 1.15, 20); f.x += f.vx * dt; f.z += f.vz * dt; f.face = turn(f.face, Math.atan2(f.vx, f.vz), 8 * dt);
}

// ------------------------------------------------------------------ the Old Queen
/** what is it that somebody just ran into? A pillar holds her, a wall only stops her */
function against(x: number, z: number, r: number) { let b = 9, k: 'pillar' | 'wall' = 'wall'; for (const s of SOLIDS) { const x2 = s.x2 ?? s.x, z2 = s.z2 ?? s.z, dx = x2 - s.x, dz = z2 - s.z, l = dx * dx + dz * dz, t = l ? clamp(((x - s.x) * dx + (z - s.z) * dz) / l) : 0, d = hyp(x - s.x - dx * t, z - s.z - dz * t) - s.r - r; if (d < b) { b = d; k = !l && s.r > 0.55 ? 'pillar' : 'wall'; } } return k; }
export function charge(g: Fight, f: Foe, a: FoeAttack, dt: number, hit: (o: Body, to: number) => boolean) {
  const C = a.charge!, t0 = f.mt - dt; if (f.mt < a.at) return; if (t0 < a.at) { f.bites.clear(); g.ev.push({ t: 'charge', id: f.id, s: 'go', x: f.x, z: f.z }); } if (f.mt >= C.t1) { if (t0 < C.t1) { f.hitDone = true; g.ev.push({ t: 'charge', id: f.id, s: 'end', x: f.x, z: f.z }); } return; }
  const s = Math.sin(f.face), c = Math.cos(f.face), v = C.speed * Math.min(1, (f.mt - a.at) * 6) * (f.mt > C.t1 - 0.25 ? (C.t1 - f.mt) * 4 : 1); f.vx = s * v; f.vz = c * v; f.x += f.vx * dt; f.z += f.vz * dt; const p = { x: f.x, z: f.z };
  if (g.solid(p, f.r * 0.8)) { const nx = p.x - f.x, nz = p.z - f.z, l = hyp(nx, nz) || 1, head = -(nx * s + nz * c) / l; f.x = p.x; f.z = p.z; if (head > 0.55) { const k = against(f.x, f.z, f.r * 0.8); g.ev.push({ t: 'charge', id: f.id, s: k, x: f.x + s * f.r, z: f.z + c * f.r }); f.vx = f.vz = 0; const [thick, thin] = CRASH[f.kind] ?? CRASH.queen!; g.daze(f, k === 'pillar' ? thick : thin, k === 'pillar'); return; } }
  for (const o of ours(g) as Body[]) if (!f.bites.has(o.id) && hyp(o.x - f.x - s * 0.5, o.z - f.z - c * 0.5) < a.width! / 2 + o.r * 0.6) { f.bites.add(o.id); hit(o, Math.atan2(o.x - f.x, o.z - f.z)); if ((f.state as string) !== 'attack') return; } for (const b of g.things) if (b.state === 'rest' && hyp(b.x - f.x, b.z - f.z) < 1.8) g.kick(b, b.x - f.x, b.z - f.z, 11, false);
}
/** down she goes. A heap of earth follows you, then it stops, then she is back */
export function dig(g: Fight, f: Foe, a: FoeAttack, dt: number, v: Body, hit: (o: Body, to: number) => boolean) {
  const D = a.dig!, t0 = f.mt - dt, past = (t: number) => t0 < t && f.mt >= t; if (past(a.at)) { f.under = true; g.ev.push({ t: 'dig', id: f.id, s: 'in', x: f.x, z: f.z }); } if (!f.under) return;
  if (f.mt < D.t1) { const dx = v.x - f.x, dz = v.z - f.z, l = hyp(dx, dz), s = Math.min(D.speed, l * 3); if (l > 0.1) { f.x += (dx / l) * s * dt; f.z += (dz / l) * s * dt; } f.face = Math.atan2(dx, dz); g.solid(f, f.r * 0.8); } else if (past(D.t1)) g.ev.push({ t: 'dig', id: f.id, s: 'up', x: f.x, z: f.z });
  if (past(D.up)) { f.under = false; f.hitDone = true; g.ev.push({ t: 'dig', id: f.id, s: 'out', x: f.x, z: f.z }); for (const o of ours(g) as Body[]) if (hyp(o.x - f.x, o.z - f.z) < a.range + o.r * 0.5) { hit(o, Math.atan2(o.x - f.x, o.z - f.z)); if ((f.state as string) !== 'attack') return; } for (const o of g.foes) if (o !== f && o.alive && !o.def.elite && hyp(o.x - f.x, o.z - f.z) < a.range) g.stagger(o); }
}
/** what each of them carries into the fight, set once when they are made */
export function dress(f: Foe) { if (f.kind === 'sackman') f.sack = SACK.holds; }
/** bees round somebody who likes them */
export function buzz(g: Fight, f: Foe, dt: number) { if (!f.habits.includes('bees') || !f.awake) return; if ((f.tired -= dt) > 0) return; f.tired = NAMED.bees; g.swarms.push({ ...g.bees(f.x, f.z), foe: f.id }); g.ev.push({ t: 'hive', id: f.id, x: f.x, z: f.z }); }
