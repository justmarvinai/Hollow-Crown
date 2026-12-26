/** Q, E and R: what each of the abilities does. The Harrier's nine are in harrier.ts; the numbers are in content/abilities.ts, what a pane changes about them is right next to what it changes */
import { ABILITIES, BANNER, BLOOD, CHOIR, CUT, DARE, DISCORD, FEINT, FLENSE, GATE, HARVEST, HEAD, HOOK, KNELL, LAST, LOWWALL, LULLABY, OATH, PULL, REFRAIN, REQUIEM, ROUND, RUSH, SKILL_OF, SWING, TROPHY, UNDER, type AbilityId } from '../content/abilities';
import { POWERS } from '../content/items';
import { MOVES } from '../content/moves';
import { blade, bright, hook, noteHit } from './air';
import type { Foe, Hero, Input, Shot } from './bodies';
import type { Fight } from './fight';
import * as harrier from './harrier';
import { chord } from './kits';
import { hyp, clamp, ss, turn, wrap } from './math';
import { heal, raise } from './mate';
import { gather, V, W } from './panes';

export type Skill = {
  /** anything besides cooldown and Guard that has to be true */ ready?(g: Fight, h: Hero): boolean;
  /** the button went down */ go(g: Fight, h: Hero, i: Input): void;
  /** true = this move runs by itself */ own?(g: Fight, h: Hero, i: Input, dt: number): boolean;
  /** beside the normal move; true holds time still */ during?(g: Fight, h: Hero, i: Input, dt: number, moving: boolean): boolean;
  /** the moment of the shout, the throw, the stamp */ cast?(g: Fight, h: Hero, i: Input): void;
  /** its blow has just come down */ land?(g: Fight, h: Hero): void;
  /** may a dash cut it short? */ dash?(h: Hero, m: string): boolean;
};
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => hyp(a.x - b.x, a.z - b.z), S = Math.sin, C = Math.cos;
const near = (g: Fight, r: number, p: { x: number; z: number } = g.hero) => g.foes.filter((f) => f.alive && dist(f, p) < r + f.r);
const cast = (g: Fight, what: AbilityId, r = 0, p: { x: number; z: number } = g.hero) => g.ev.push({ t: 'cast', what, x: p.x, z: p.z, r });
const held = (h: Hero, i: Input) => !!i.held?.[ABILITIES[SKILL_OF[h.move!]!].key];
const simple = (go: string, more: Omit<Skill, 'go'> = {}, extra?: (g: Fight, h: Hero, i: Input) => void): Skill => ({ go(g, h, i) { g.start(go, i); extra?.(g, h, i); }, ...more });

export const SKILLS: Record<AbilityId, Skill> = {
  get weather() { return harrier.HARRIER.weather; }, get nail() { return harrier.HARRIER.nail; }, get lime() { return harrier.HARRIER.lime; }, get ground() { return harrier.HARRIER.ground; }, get wire() { return harrier.HARRIER.wire; }, get strawman() { return harrier.HARRIER.strawman; }, get yard() { return harrier.HARRIER.yard; }, get hawk() { return harrier.HARRIER.hawk; }, get quiver() { return harrier.HARRIER.quiver; },
  // ------------------------------------------------------------------ Warden
  rush: {
    go(g, h, i) { g.start('rush', i); h.face = h.aim; h.ownT = 0; g.ev.push({ t: 'rush' }); },
    own(g, h, i, dt) {
      if (h.move !== 'rush') return false; h.mt += dt; h.aimT = 0; h.face = turn(h.face, h.aim, (h.mt < RUSH.gather ? 20 : 2.4) * dt); if (h.mt < RUSH.gather) return true; h.ownT += dt; const v = RUSH.speed * ss(-0.03, 0.06, h.ownT), fx = S(h.face), fz = C(h.face), time = RUSH.time * (h.has('downhill') ? V('downhill') : 1); h.vx = fx * v; h.vz = fz * v; h.x += h.vx * dt; h.z += h.vz * dt; let wall = g.solid(h, h.r);
      for (const f of g.foes) if (f.alive && f.state !== 'down') {
        const dx = f.x - h.x, dz = f.z - h.z, l = hyp(dx, dz);
        if (l < RUSH.reach + f.r - 0.4 && dx * fx + dz * fz > -0.2) { if (!f.carried) { g.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: fx, dz: fz, force: 'medium', dmg: Math.round(12 * h.m.hit), back: false, move: 'rush', kill: false, order: 0, side: 0 }); f.hp = Math.max(1, f.hp - 12 * h.m.hit); g.wake(f, true); if (h.has('downhill')) gather(h, W('downhill')); if (f.def.elite || f.straw) { wall = true; f.poise -= 60; if (f.poise <= 0) g.stagger(f); } else { g.stagger(f); f.carried = true; } h.stop = 0.02 * g.feel; } }
        if (f.carried) { const side = (f.x - h.x) * fz - (f.z - h.z) * fx, k = clamp(side, -0.7, 0.7); const x = h.x + fx * 1.05 + fz * k, z = h.z + fz * 1.05 - fx * k; f.x += (x - f.x) * 0.3; f.z += (z - f.z) * 0.3; f.mt = Math.min(f.mt, 0.16); const c = { x: f.x, z: f.z }; if (g.solid(c, f.r)) { f.x = c.x; f.z = c.z; f.carried = false; g.slam(f, fx, fz, RUSH.slam); wall = true; if (g.power('ram') && h.cd.q > 0.3) { h.cd.q = 0; g.ev.push({ t: 'again', key: 'q' }); } } }
      }
      for (const b of g.things) if (b.state === 'rest' && hyp(b.x - h.x, b.z - h.z) < 1.1) g.kick(b, fx, fz, 13, true);
      if (h.ownT >= time || (wall && h.ownT > 0.06) || (h.ownT > 0.12 && g.wants('light'))) { if (g.wants('light')) g.forget(); h.vx *= 0.2; h.vz *= 0.2; for (const f of g.foes) f.carried = false; g.start('rushEnd', i); } return true;
    },
    land(g, h) { if (h.has('doorstep')) { g.ev.push({ t: 'shock', x: h.x, z: h.z, r: 2.3 * V('doorstep') }); h.done.clear(); g.sweep({ ...MOVES.rushEnd!.hits[0]!, from: -180, to: 180, range: 2.3 * V('doorstep') }, 'rushEnd'); } },
  },
  hook: {
    go(g, h, i) { g.start('hook', i); h.face = h.aim; },
    cast(g, h) { const n = h.has('three') ? V('three') : 1, p = g.pick(HOOK.reach, 0.35), a = p ? Math.atan2(p.x - h.x, p.z - h.z) : h.aim; h.face = a; for (let k = 0; k < n; k++) hook(g, a + (k - (n - 1) / 2) * 0.32); cast(g, 'hook'); },
    own(g, h, i, dt) { if (h.move !== 'reel') return false; const f = g.foes.find((q) => q.id === h.goalId && q.alive); h.mt += dt; h.aimT = 0; h.safe = Math.max(h.safe, 0.05); const d = f ? dist(f, h) - f.r : 0; if (!f || d < 1.25 || h.mt > 0.62) { h.vx *= 0.2; h.vz *= 0.2; g.start('rushEnd', i); return true; } h.face = Math.atan2(f.x - h.x, f.z - h.z); h.vx = S(h.face) * HOOK.leap; h.vz = C(h.face) * HOOK.leap; h.x += h.vx * dt; h.z += h.vz * dt; g.solid(h, h.r); return true; },
  },
  lowwall: {
    go(g, h, i) { g.start('lowwall', i); h.face = h.aim; h.ownT = 0; h.ownHit = 0; cast(g, 'lowwall'); },
    own(g, h, i, dt) {
      if (h.move !== 'lowwall') return false; h.mt += dt; h.ownT += dt; h.aimT = 0; h.face = turn(h.face, h.aim, 5 * dt); g.walk(i, dt, LOWWALL.speed / h.st.speed); const fx = S(h.face), fz = C(h.face), beat = (h.ownHit -= dt) <= 0; if (beat) h.ownHit = LOWWALL.every; g.order = 0;
      for (const f of near(g, LOWWALL.reach)) { const dx = f.x - h.x, dz = f.z - h.z, l = hyp(dx, dz) || 1; if (Math.abs(wrap(Math.atan2(dx, dz) - h.face)) > 1.2 || f.state === 'down') continue; const p = LOWWALL.reach + f.r - l; if (p > 0 && !f.def.elite && !f.straw) { f.x += fx * p * 0.5; f.z += fz * p * 0.5; g.solid(f, f.r); } if (beat) { g.strike(f, LOWWALL.dmg, noteHit(LOWWALL.dmg, 26, 'light', 2), fx, fz, 'lowwall', 2, 0); gather(h, 2); } } for (const b of g.things) if (b.state === 'rest' && hyp(b.x - h.x, b.z - h.z) < 1.3) g.kick(b, fx, fz, 8, true);
      const most = LOWWALL.time + (h.has('longwall') ? V('longwall') : 0); if (h.ownT > most || (h.ownT > 0.45 && !held(h, i)) || (h.ownT > 0.2 && g.wants('light'))) { if (g.wants('light')) g.forget(); g.start('shove', i); } return true;
    },
    land(g, h) { if (h.has('longwall')) { h.done.clear(); g.sweep({ ...MOVES.shove!.hits[0]!, force: 'heavy', lift: 2.4, dmg: 20 }, 'shove'); } },
  },
  banner: simple('banner', { land(g, h) { const x = h.x + S(h.face + 0.3) * 0.75, z = h.z + C(h.face + 0.3) * 0.75; g.banner = { x, z, t: BANNER.time }; g.ev.push({ t: 'banner', x, z }); } }),
  dare: simple('dare', { cast(g, h) { const r = DARE.radius + (h.has('loud') ? V('loud') : 0); h.dare = DARE.time; cast(g, 'dare', r); for (const f of near(g, r)) { if (f.straw) continue; g.wake(f, true); f.dared = DARE.time; f.mad = 0; f.rest = 0; f.flee = 0; if (h.has('loud') && !f.def.elite) g.stagger(f); } } }),
  oath: simple('oath', { cast(g, h) { h.oath = OATH.time; h.owed = 0; cast(g, 'oath'); } }),
  judgement: {
    go(g, h, i) { h.charge = h.power; h.power *= g.power('verdict') ? POWERS.verdict.v : 0; g.start('judgement', i); h.safe = 0.6; },
    land(g, h) { if (h.has('crack')) g.crack(V('crack'), 2, W('crack'), 2.2); if (h.has('mercy') && h.done.size) g.mend(h.max * V('mercy') * Math.min(8, h.done.size)); },
    dash: (h) => h.mt < 0.12 || h.mt > 0.8,
  },
  gate: simple('gate', { cast(g, h) {
    const a = h.face, x = h.x + S(a) * GATE.ahead, z = h.z + C(a) * GATE.ahead, w = { x, z, a, w: GATE.width / 2, d: GATE.depth / 2, t: 0, max: GATE.time + (h.has('toll') ? V('toll') : 0) }; g.order = 0;
    for (const f of near(g, 3.4, w)) { const dx = f.x - x, dz = f.z - z, fw = dx * S(a) + dz * C(a), sd = dx * C(a) - dz * S(a); if (Math.abs(sd) > w.w + f.r || Math.abs(fw) > w.d + f.r + 0.5) continue; const s = fw < -0.2 ? -1 : 1; g.strike(f, GATE.dmg, noteHit(GATE.dmg, 120, 'heavy', 6), S(a) * s, C(a) * s, 'gate', 6, 0); } g.walls.push(w); g.ev.push({ t: 'gate', on: true, x, z, a });
  } }),
  last: simple('last', { cast(g, h) { h.last = LAST.time; h.lastSum = 0; h.hp = Math.max(1, h.hp); cast(g, 'last', 3.6); } }),
  // ------------------------------------------------------------------ Cantor
  bright: simple('bright', { cast(g, h) { bright(g); if (h.round > 0) h.rest.encoreQ = ROUND.wait; } }),
  knell: simple('knell', { cast(g, h) { const w = (wait: number) => g.waves.push({ x: h.x, z: h.z, r: KNELL.r, t: 0, time: KNELL.time, wait, hits: new Set() }); w(1e-6); if (h.has('second')) w(V('second')); if (h.round > 0) w(ROUND.wait); } }),
  under: {
    go(g, h, i) { g.start('under', i); h.ownT = 0; h.ownHit = 0; h.rest.under = 0; },
    during(g, h, i, dt, moving) {
      if (h.mt + dt * h.rate < UNDER.at) return false; if (h.ownT === 0) cast(g, 'under'); h.mt = UNDER.at; h.ownT += dt; h.aimT = 0; h.face = turn(h.face, h.aim, UNDER.turn * dt); if (moving) g.walk(i, dt, UNDER.walk); else g.settle(dt); const fx = S(h.face), fz = C(h.face), len = beam(g, h), wide = UNDER.width * (h.has('wide') ? V('wide') : 1);
      if ((h.ownHit -= dt) <= 0) { h.ownHit = UNDER.every; g.order = 0; for (const f of g.foes) if (f.alive) { const dx = f.x - h.x, dz = f.z - h.z, fw = dx * fx + dz * fz; if (fw < 0 || fw > len + f.r || Math.abs(dx * fz - dz * fx) > wide / 2 + f.r) continue; g.strike(f, UNDER.dmg, noteHit(UNDER.dmg, 9, 'light', h.has('wide') ? 1.6 : 0.4, 0), fx, fz, 'under', h.has('wide') ? 1.6 : 0.4, 0); g.last = f; } }
      if (h.has('undersong') && (h.rest.under ?? 0) <= 0 && h.ownT > 0.2) { h.rest.under = V('undersong'); const k = len * (0.45 + 0.5 * g.dice()); g.leave(h.x + fx * k, h.z + fz * k); }
      if (h.ownT > UNDER.time || (h.ownT > 0.5 && !held(h, i))) { g.ev.push({ t: 'over', what: 'under' }); h.begin(null); } return true;
    },
  },
  refrain: { ready: (_g, h) => h.lastChord > 0, go(g, _h, i) { g.start('refrain', i); }, cast(g, h) { const L = g.foes.filter((f) => f.alive && f.state !== 'work' && dist(f, h) < REFRAIN.reach).sort((a, b) => dist(a, h) - dist(b, h)), n = h.has('heart') ? Math.max(V('heart'), h.lastChord) : h.lastChord; g.play(Array.from({ length: n }, (_, k) => { const f = L[k % Math.max(1, L.length)], a = k * 1.6; return f ? { x: f.x, z: f.z } : { x: h.x + S(a) * 2, z: h.z + C(a) * 2 }; }), 0.35, g.power('encore') ? [[POWERS.encore.v, 0.6]] : [], h.has('sweet') ? V('sweet') : 0); } },
  lullaby: simple('lullaby', { cast(g, h, i) {
    const d = Math.min(LULLABY.reach, hyp(i.ax - h.x, i.az - h.z)), p = { x: h.x + S(h.aim) * d, z: h.z + C(h.aim) * d }; g.naps.push({ x: p.x, z: p.z, t: h.has('verse2') ? V('verse2') : 0.15, r: LULLABY.r }); cast(g, 'lullaby', LULLABY.r, p);
  } }),
  round: simple('round', { cast(g, h) { h.round = h.has('whole') ? W('whole') : ROUND.time; cast(g, 'round'); } }),
  choir: { go(g, h, i) { g.start('choir', i); h.safe = 0.55; }, cast(g, h) { h.choir = CHOIR.time; g.ev.push({ t: 'choir', on: true }); }, dash: (h) => h.mt > 0.6 },
  requiem: { go(g, h, i) { g.start('requiem', i); h.safe = 0.6; }, cast(g, h) { const k = h.has('restthem') ? V('restthem') : 1; h.vow = h.has('candle') ? V('candle') : REQUIEM.vow; for (const m of g.mates) if (dist(m, h) < 14) { if (m.state === 'down') raise(g, m, REQUIEM.heal, 'hero'); else heal(g, m, m.max * REQUIEM.heal); } const n = g.mend(h.max * REQUIEM.heal); g.ev.push({ t: 'heal', n: Math.round(n) }); cast(g, 'requiem', REQUIEM.r); g.order = 0; for (const f of near(g, REQUIEM.r)) { const l = dist(f, h) || 1; g.strike(f, REQUIEM.dmg * k, noteHit(REQUIEM.dmg, 90, 'heavy', 6), (f.x - h.x) / l, (f.z - h.z) / l, 'requiem', 6, 0); } if (g.notes.length) chord(g, h, false); }, dash: (h) => h.mt > 0.62 },
  discord: { go(g, h, i) { g.start('discord', i); h.safe = 0.4; }, cast(g) { cast(g, 'discord', DISCORD.r); for (const f of near(g, DISCORD.r)) { if (f.straw) continue; g.wake(f, true); if (f.def.elite) { g.daze(f, DISCORD.dizzy, false); continue; } if (f.state === 'down' || f.state === 'rise') f.mad = DISCORD.time; else { g.free_(f); f.state = 'stalk'; f.st = 0; f.begin(null); f.mad = DISCORD.time; f.rest = g.dice() * 0.3; } g.ev.push({ t: 'mad', id: f.id }); } } },
  // ------------------------------------------------------------------ Reaver
  pull: {
    go(g, h, i) { const r = h.has('arms2') ? V('arms2') : PULL.radius; g.start('pull', i); for (const f of g.foes) f.pulled = f.alive && dist(f, h) < r && !f.def.elite && !f.straw; g.ev.push({ t: 'pull' }); },
    during(g, h) { if (h.mt > PULL.t0 && h.mt < PULL.t1) for (const f of g.foes) if (f.pulled && f.alive) { const dx = h.x - f.x, dz = h.z - f.z, d = hyp(dx, dz) || 1; if (f.state !== 'stagger' && f.state !== 'down') { g.wake(f, true); g.stagger(f); f.pulled = true; } f.mt = Math.min(f.mt, 0.12); f.st = Math.min(f.st, 0.1); const v = Math.max(0, d - PULL.to - f.r) * Math.min(1, g.dt * 15); f.x += (dx / d) * v; f.z += (dz / d) * v; g.solid(f, f.r); } return false; },
    land(g, h) { if (h.has('twice2')) g.later(0.16, () => { h.done.clear(); g.order = 0; const x = MOVES.pull!.hits[0]!; g.sweep({ ...x, dmg: x.dmg * V('twice2') }, 'pull'); g.ev.push({ t: 'swing', move: 'pull2', charge: 0 }); }); },
  },
  cut: {
    go(g, h, i) { const n = CUT.n + (h.has('fourth') ? V('fourth') : 0); if (h.cuts <= 0) h.cuts = n; h.cuts--; h.cutT = CUT.again; const k = n - h.cuts, wish = hyp(i.mx, i.mz) > 0.1 && hyp(i.ax - h.x, i.az - h.z) < 0.6 ? Math.atan2(i.mx, i.mz) : h.aim; g.start(k % 2 ? (h.cuts ? 'cut1' : 'cut3') : h.cuts ? 'cut2' : 'cut3', i); h.face = wish; h.dir = [S(wish), C(wish)]; h.safe = Math.max(h.safe, CUT.time + 0.06); h.sprung = CUT.time + 0.8; g.ev.push({ t: 'cutdash', x: h.x, z: h.z, tx: h.x + h.dir[0] * CUT.dist, tz: h.z + h.dir[1] * CUT.dist, n: k }); },
    during(g, h, _i, dt) { if (h.mt > CUT.time) return false; const u = (q: number) => 1 - (1 - clamp(q / CUT.time)) ** 1.8, a = (u(h.mt + dt) - u(h.mt)) * CUT.dist; h.x += h.dir[0] * a; h.z += h.dir[1] * a; g.solid(h, h.r); const last = h.cuts === 0 && h.has('clean') ? V('clean') : 1; for (const f of g.foes) if (f.alive && !h.done.has(f.id) && dist(f, h) < CUT.wide + f.r) { h.done.add(f.id); g.last = f; const d = g.strike(f, CUT.dmg * last, noteHit(CUT.dmg, 40, last > 1 ? 'heavy' : 'medium', 2, 0.04), h.dir[0], h.dir[1], 'cut', 2, h.move === 'cut2' ? -0.6 : 0.6); g.dealt('cut', 1, d); h.stop = Math.max(h.stop, 0.03 * g.feel); } return false; },
    dash: (h) => h.mt > CUT.time,
  },
  flense: simple('flense', { cast(g, h) { const n = h.has('both') ? V('both') : 1; for (let k = 0; k < n; k++) blade(g, h.aim + (n > 1 ? (k - 0.5) * 0.42 : 0), FLENSE.dmg, FLENSE.reach, true, FLENSE.wide, h.has('hang') ? V('hang') : 0); cast(g, 'flense'); } }),
  blood: { ready: (_g, h) => h.hp > h.max * ((h.has('cheap') ? V('cheap') : BLOOD.cost) + 0.04), go(g, _h, i) { g.start('blood', i); }, cast(g, h) { h.hp = Math.max(1, h.hp - h.max * (h.has('cheap') ? V('cheap') : BLOOD.cost)); h.blood = BLOOD.time * (g.power('redder') ? POWERS.redder.v : 1); h.power = Math.max(h.power, 50); h.streak = 0; g.ev.push({ t: 'blood', on: true }); } },
  feint: simple('feint', { cast(g, h) { h.feint = FEINT.time; cast(g, 'feint'); } }),
  trophy: { ready: (g) => !!g.pick(TROPHY.reach, 1.2), go(g, h, i) { const p = g.pick(TROPHY.reach, 0.5) ?? g.pick(TROPHY.reach, 1.2)!; h.goalId = p.id; g.start('trophy', i); }, cast(g, h) { const f = g.foes.find((q) => q.id === h.goalId && q.alive); if (f) mark(g, f); } },
  headsman: {
    go(g, h, i) { const R = h.has('sun') ? V('sun') : HEAD.reach, p = g.pick(R, 0.8), d = p ? dist(p, h) : 0; h.aimT = 0; g.start('headsman', i); if (p) { const k = Math.max(0, d - 1.15 - (p.r - 0.4)) / (d || 1); h.goal = [h.x + (p.x - h.x) * k, h.z + (p.z - h.z) * k]; h.aim = h.face = Math.atan2(p.x - h.x, p.z - h.z); } else { const l = Math.min(4.5, hyp(i.ax - h.x, i.az - h.z)); h.goal = [h.x + S(h.aim) * l, h.z + C(h.aim) * l]; h.face = h.aim; } h.from = [h.x, h.z]; h.safe = HEAD.t1 + 0.1; g.ev.push({ t: 'leap', x: h.x, z: h.z, tx: h.goal[0], tz: h.goal[1] }); },
    during(_g, h, _i, dt) { const u = (t: number) => ss(-0.12, 1, clamp((t - HEAD.t0) / (HEAD.t1 - HEAD.t0))), a = u(h.mt), b = u(h.mt + dt); if (h.mt < HEAD.t1 && h.mt + dt > HEAD.t0) { h.x += ((h.goal[0] - h.x) * (b - a)) / Math.max(1e-4, 1 - a); h.z += ((h.goal[1] - h.z) * (b - a)) / Math.max(1e-4, 1 - a); } return false; },
    land(g, h) { if (h.has('sun')) { g.sweep({ ...MOVES.headsman!.hits[0]!, range: W('sun'), dmg: 40 }, 'headsman'); } if (g.power('heads')) { g.ev.push({ t: 'shock', x: h.x, z: h.z, r: POWERS.heads.v }); for (const f of g.foes) if (f.alive && !f.def.elite && !f.straw && f.state !== 'down' && dist(f, h) < POWERS.heads.v + f.r) { const l = dist(f, h) || 1; g.wake(f, true); g.drop(f, [((f.x - h.x) / l) * 2.6, 1.7, ((f.z - h.z) / l) * 2.6]); } } if (g.power('twice')) h.second = 0.34; },
    dash: (h) => h.mt > 0.62,
  },
  harvest: simple('harvest', { cast(g, h) { h.harvest = h.harvestSum = HARVEST.time; h.power = h.limit; cast(g, 'harvest', 3.2); } }),
  swing: {
    go(g, h, i) { h.charge = 0; h.full = false; g.start('swing', i); h.released = false; },
    during(g, h, i, dt, moving) { if (h.landed || h.released) return false; if (!held(h, i) && h.mt > 0.05) h.released = true; if (h.released || h.mt + dt * h.rate < SWING.at) return false; h.mt = SWING.at; h.charge = Math.min(1, h.charge + dt / SWING.full); h.aimT = 0; h.face = turn(h.face, h.aim, 9 * dt); if (moving) g.walk(i, dt, 0.35); else g.settle(dt); if (h.charge >= 1 && !h.full) { h.full = true; g.ev.push({ t: 'charged' }); } return true; },
    land(g, h) { const q = h.charge; if (h.has('go')) { g.ev.push({ t: 'cast', what: 'swing', x: h.x, z: h.z, r: 0 }); blade(g, h.face, W('go') * (1 + q), V('go'), false, 1.5, 0, 'swing'); } if (h.has('roundagain')) g.later(0.26, () => { h.done.clear(); g.order = 0; const x = MOVES.swing!.hits[0]!; h.charge = q; g.sweep({ ...x, dmg: x.dmg * V('roundagain') }, 'swing'); g.ev.push({ t: 'swing', move: 'swing2', charge: q }); }); },
  },
};
/** how far the held note reaches before something solid stops it */
export function beam(g: Fight, h: Hero) { for (let l = 1; l < UNDER.reach; l += 0.5) if (g.field({ x: h.x + S(h.face) * l, z: h.z + C(h.face) * l }, 0.05)) return l; return UNDER.reach; }
/** the chain caught somebody */
export function hooked(g: Fight, f: Foe, s: Shot) {
  const h = g.hero, l = dist(f, h) || 1, dx = (f.x - h.x) / l, dz = (f.z - h.z) / l, big = !!f.def.elite || f.straw; g.ev.push({ t: 'hooked', id: f.id, x: f.x, z: f.z, big }); g.strike(f, s.dmg, { ...s.hit!, force: big ? 'light' : 'medium' }, -dx, -dz, 'hook', 0, 0); if (h.has('sethook') && f.alive) { f.open = W('sethook'); f.openBy = V('sethook'); }
  if (g.power('bigger')) for (const o of g.foes) if (o !== f && o.alive && !o.def.elite && !o.straw && o.state !== 'down' && dist(o, f) < POWERS.bigger.v + o.r) { g.order = 0; g.ev.push({ t: 'hooked', id: o.id, x: o.x, z: o.z, big: false }); g.strike(o, s.dmg * 0.5, { ...s.hit!, force: 'medium' }, -dx, -dz, 'hook', 0, 0); if (o.alive) { if (o.state !== 'stagger') g.stagger(o); o.tow = 0.55; } }
  if (big) { if (h.dead || (h.move && h.move !== 'hook')) return; h.goalId = f.id; g.start('reel', null); return; } if (f.alive) { if (f.state !== 'stagger') g.stagger(f); f.tow = 0.55; }
}
export function mark(g: Fight, f: Foe) { const h = g.hero; h.mark = f.id; h.markT = TROPHY.time; h.markHp = f.hp / f.max; g.ev.push({ t: 'marked', id: f.id }); }
/** what a trophy is good for */
function refill(g: Fight) { const h = g.hero; for (const k of ['q', 'e', 'r'] as const) if (h.keys[k] !== 'trophy') h.cd[k] = 0; h.dashes = h.st.dash.charges; h.power = h.limit; h.streak = 0; g.ev.push({ t: 'again', key: 'r' }); }

/** everything that lasts longer than its own move */
export function tick(g: Fight, h: Hero, dt: number) {
  if (h.cls === 'harrier') harrier.tick(g, h, dt);
  if (h.cutT > 0 && (h.cutT -= dt) <= 0) h.cuts = 0; if (h.sure > 0) h.sure -= dt; if (h.dare > 0 && (h.dare -= dt) <= 0) g.over('dare'); if (h.feint > 0 && (h.feint -= dt) <= 0) g.over('feint'); if (h.round > 0 && (h.round -= dt) <= 0) g.over('round'); if (h.vow > 0 && (h.vow -= dt) <= 0) g.over('requiem');
  if (h.oath > 0 && (h.oath -= dt) <= 0) { const n = h.owed * (h.has('small') ? 1 - V('small') : 1); h.owed = 0; h.oath = 0; h.hp = Math.max(1, h.hp - n); g.over('oath'); }
  if (h.last > 0 && (h.last -= dt) <= 0) { h.last = 0; const n = g.mend(Math.min(h.max * LAST.most, (h.lastSum / Math.sqrt(h.m.hit)) * LAST.heal)); if (n > 0) g.ev.push({ t: 'heal', n: Math.round(n) }); g.over('last'); }
  if ((h.rest.encoreQ ?? 0) > 0 && h.rest.encoreQ! <= dt * 1.5) { h.rest.encoreQ = 0; bright(g, h.has('whole') ? 1 : ROUND.k); }
  if (h.mark) { const f = g.foes.find((q) => q.id === h.mark); if (!f || (h.markT -= dt) <= 0) { h.mark = 0; g.over('trophy'); } else if (!f.alive) { h.mark = 0; refill(g); if (h.has('next')) { const o = g.foes.filter((q) => q.awake && dist(q, f) < V('next')).sort((a, b) => dist(a, f) - dist(b, f))[0]; if (o) mark(g, o); } } else if (h.has('price') && f.hp / f.max < h.markHp - V('price')) { h.markHp -= V('price'); refill(g); } }
}
/** patches of sleep, walls on their last second, slow and mad people */
export function field(g: Fight, dt: number) {
  if (g.hero.cls === 'harrier') harrier.field(g, dt);
  const h = g.hero; for (const n of g.naps) { n.t -= dt; for (const f of g.foes) if (f.alive && dist(f, n) < n.r && !f.straw && f.state !== 'sleep' && f.state !== 'down' && f.state !== 'rise' && !g.drowsy.has(f.id)) { g.drowsy.add(f.id); if (f.def.elite) g.daze(f, LULLABY.wake, false); else { g.wake(f, true); g.doze(f, LULLABY.secs); } } } if (g.naps.length) { g.naps = g.naps.filter((n) => n.t > 0); if (!g.naps.length) g.drowsy.clear(); }
  for (const w of g.walls.slice()) { w.t += dt; if (w.t >= w.max) { g.walls.splice(g.walls.indexOf(w), 1); g.ev.push({ t: 'gate', on: false, x: w.x, z: w.z, a: w.a }); if (h.has('topple')) { const r = W('topple'), x = w.x + S(w.a) * r * 0.5, z = w.z + C(w.a) * r * 0.5; g.ev.push({ t: 'blast', what: 'topple', x, z, r }); g.order = 0; for (const f of near(g, 5, w)) { const dx = f.x - w.x, dz = f.z - w.z, fw = dx * S(w.a) + dz * C(w.a), sd = dx * C(w.a) - dz * S(w.a); if (fw > -0.6 && fw < r + f.r && Math.abs(sd) < w.w + f.r) g.strike(f, V('topple'), noteHit(V('topple'), 120, 'heavy', 4), S(w.a), C(w.a), 'topple', 4, 0, w); } } } }
  for (const f of g.foes) { if (f.slow > 0) f.slow -= dt; if (f.open > 0) f.open -= dt; if (f.held > 0) f.held -= dt; if (f.dared > 0) f.dared -= dt; if (f.flung > 0) f.flung -= dt; if (f.mad > 0 && f.alive && (f.mad -= dt) <= 0) { f.token = false; if (f.state === 'press' || f.state === 'attack') { g.free_(f); f.state = 'stalk'; f.begin(null); f.rest = 0.6; } if (h.has('lastarg')) { g.order = 0; g.strike(f, V('lastarg'), noteHit(V('lastarg'), 90, 'medium', 1), 0, 1, 'discord', 1, 0); } }
    if (f.state === 'sleep' && h.has('dreams')) { f.hp -= f.max * V('dreams') * dt; if (f.hp <= 0) g.kill(f, [0, 0.8, 0], false, 'dreams'); }
    if (f.tow > 0 && f.alive) { f.tow -= dt; const dx = h.x - f.x, dz = h.z - f.z, d = hyp(dx, dz) || 1; f.st = Math.min(f.st, 0.12); f.mt = Math.min(f.mt, 0.14); if (d < HOOK.to + f.r) f.tow = 0; else { const v = Math.min(HOOK.tow * dt, d - HOOK.to); f.x += (dx / d) * v; f.z += (dz / d) * v; if (g.solid(f, f.r)) f.tow = Math.min(f.tow, 0.1); } }
    if (f.flung > 0 && f.state === 'down') for (const o of g.foes) if (o !== f && o.awake && o.state !== 'down' && !o.def.elite && dist(o, f) < 0.95 && hyp(f.kx, f.kz) > 1.6) { const v = hyp(f.kx, f.kz); f.flung = 0; g.order = 0; g.strike(o, V('skittles'), noteHit(V('skittles'), 90, 'heavy', v * 0.7), f.kx / v, f.kz / v, 'skittles', v * 0.7, 0, f); break; }
  }
  if (h.has('mud') && g.banner) for (const f of near(g, BANNER.radius, g.banner)) g.slow(f, V('mud'), 0.2);
}
