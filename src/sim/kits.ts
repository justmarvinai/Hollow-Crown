/** What makes the three classes play like three different games. */
import { BANNER, BLOOD, BRIGHT, CHARGE, CHOIR, CHORD, GUARD, HEAD, JUDGE, MOMENTUM, MOVES, NOTE, PULL, REFRAIN, RUSH, SPIN, type Hit, type HeroMove } from '../content/moves';
import { POWERS, type PowerId } from '../content/items';
import type { Cls } from '../content/look';
import type { Foe, Hero, Input, Key } from './bodies';
import type { Fight } from './fight';
import { resolve } from './field';
import { clamp, ss, turn } from './math';

export type Kit = {
  /** every step, before anything else */ tick(g: Fight, h: Hero, dt: number): void;
  /** start a heavy or an ability; false = not possible right now */ act(g: Fight, h: Hero, k: 'heavy' | 'q' | 'e' | 'r', i: Input): boolean;
  /** true = this move is run entirely by the class */ own(g: Fight, h: Hero, i: Input, dt: number): boolean;
  /** runs while a normal move plays; returning true holds time still */ during(g: Fight, h: Hero, d: HeroMove, i: Input, dt: number, moving: boolean): boolean;
  /** the moment a move lets go of something */ cast(g: Fight, h: Hero, m: string): void;
  /** a swing connected with n people */ dealt(g: Fight, h: Hero, m: string, n: number, dmg: number): void;
  /** may a dash cut this move short? */ canDash(h: Hero, m: string): boolean;
};
const deny = (g: Fight, key: Key) => { g.ev.push({ t: 'denied', key }); return false; };
const spend = (h: Hero, k: 'q' | 'e' | 'r', full: number) => { h.cd[k] = h.cdFull[k] = full * (1 - h.m.cool); }, has = (h: Hero, p: PowerId) => h.m.powers.has(p);

const warden: Kit = {
  tick(g, h, dt) { if (g.banner && Math.hypot(h.x - g.banner.x, h.z - g.banner.z) < BANNER.radius) h.power = Math.min(GUARD.max, h.power + GUARD.banner * dt); },
  act(g, h, k, i) {
    if (k === 'heavy') { h.charge = 0; h.braceT = 0; h.full = false; g.start('heavy', i); return true; }
    if (k === 'q') { if (h.cd.q > 0) return deny(g, 'q'); spend(h, 'q', RUSH.cooldown); g.start('rush', i); h.face = h.aim; h.rushT = 0; g.ev.push({ t: 'rush' }); return true; }
    if (k === 'e') { if (h.cd.e > 0 || h.power < BANNER.cost) return deny(g, 'e'); spend(h, 'e', BANNER.cooldown); h.power -= BANNER.cost; g.start('banner', i); return true; }
    if (h.cd.r > 0 || h.power < JUDGE.min) return deny(g, 'r'); spend(h, 'r', JUDGE.cooldown); h.charge = h.power; h.power *= has(h, 'verdict') ? POWERS.verdict.v : 0; g.start('judgement', i); h.safe = 0.6; return true;
  },
  own(g, h, i, dt) {
    if (h.move !== 'rush') return false; h.mt += dt; h.aimT = 0; h.face = turn(h.face, h.aim, (h.mt < RUSH.gather ? 20 : 2.4) * dt); if (h.mt < RUSH.gather) return true; h.rushT += dt; const v = RUSH.speed * ss(-0.03, 0.06, h.rushT), fx = Math.sin(h.face), fz = Math.cos(h.face); h.vx = fx * v; h.vz = fz * v; h.x += h.vx * dt; h.z += h.vz * dt; let wall = resolve(h, h.r);
    for (const f of g.foes) if (f.alive && f.state !== 'down') {
      const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz);
      if (l < RUSH.reach + f.r - 0.4 && dx * fx + dz * fz > -0.2) { if (!f.carried) { g.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: fx, dz: fz, force: 'medium', dmg: Math.round(12 * h.m.hit), back: false, move: 'rush', kill: false, order: 0, side: 0 }); f.hp = Math.max(1, f.hp - 12 * h.m.hit); g.wake(f, true); if (f.def.elite) { wall = true; f.poise -= 60; if (f.poise <= 0) g.stagger(f); } else { g.stagger(f); f.carried = true; } h.stop = 0.02 * g.feel; } }
      if (f.carried) { const side = (f.x - h.x) * fz - (f.z - h.z) * fx, k = clamp(side, -0.7, 0.7); const x = h.x + fx * 1.05 + fz * k, z = h.z + fz * 1.05 - fx * k; f.x += (x - f.x) * 0.3; f.z += (z - f.z) * 0.3; f.mt = Math.min(f.mt, 0.16); const c = { x: f.x, z: f.z }; if (resolve(c, f.r)) { f.x = c.x; f.z = c.z; f.carried = false; g.slam(f, fx, fz, RUSH.slam); wall = true; if (has(h, 'ram') && h.cd.q > 0.3) { h.cd.q = 0; g.ev.push({ t: 'again', key: 'q' }); } } }
    }
    for (const b of g.things) if (b.state === 'rest' && Math.hypot(b.x - h.x, b.z - h.z) < 1.1) g.kick(b, fx, fz, 13, true);
    if (h.rushT >= RUSH.time || (wall && h.rushT > 0.06) || (h.rushT > 0.12 && g.wants('light'))) { if (g.wants('light')) g.forget(); h.vx *= 0.2; h.vz *= 0.2; for (const f of g.foes) f.carried = false; g.start('rushEnd', i); } return true;
  },
  during(g, h, _d, i, dt) {
    if (h.move !== 'heavy' || h.landed) return false; if (h.mt < CHARGE.at) h.braceT += dt;
    if (h.mt + dt >= CHARGE.at && h.mt <= CHARGE.at + 1e-6 && (i.heavy || h.braceT < CHARGE.at)) { h.mt = CHARGE.at; h.braceT += dt; h.charge = Math.min(1, h.charge + dt / CHARGE.full); h.aimT = 0; h.face = turn(h.face, h.aim, 9 * dt); if (h.charge >= 1 && !h.full) { h.full = true; g.ev.push({ t: 'charged' }); } if (i.heavy) return true; } return false;
  },
  cast() {},
  dealt(_g, h, _m, n) { h.power = Math.min(GUARD.max, h.power + GUARD.dealt * n); },
  canDash(h, m) { if (m === 'judgement') return h.mt < 0.12 || h.mt > 0.8; if (m === 'heavy') return h.mt <= CHARGE.at + 1e-6 || h.mt > 0.4; return true; },
};

const cantor: Kit = {
  tick(g, h, dt) { h.choirT -= dt; if (h.choir > 0 && (h.choir -= dt) <= 0) { h.choir = 0; g.ev.push({ t: 'choir', on: false }); } },
  act(g, h, k, i) {
    if (k === 'heavy') { h.charge = 0; h.full = false; g.start('chord', i); return true; }
    if (k === 'q') { if (h.cd.q > 0) return deny(g, 'q'); spend(h, 'q', BRIGHT.cooldown); g.start('bright', i); return true; }
    if (k === 'e') { if (h.cd.e > 0 || !h.lastChord) return deny(g, 'e'); spend(h, 'e', REFRAIN.cooldown); g.start('refrain', i); return true; }
    if (h.cd.r > 0) return deny(g, 'r'); spend(h, 'r', CHOIR.cooldown); g.start('choir', i); h.safe = 0.55; return true;
  },
  own() { return false; },
  during(g, h, _d, i, dt, moving) {
    if (h.move !== 'chord' || h.cast) return false; if (h.mt + dt >= CHORD.at && h.mt <= CHORD.at + 1e-6 && i.heavy) { h.mt = CHORD.at; h.charge = Math.min(1, h.charge + dt / CHORD.full); h.aimT = 0; h.face = turn(h.face, h.aim, 9 * dt); if (h.charge >= 1 && !h.full) { h.full = true; g.ev.push({ t: 'charged' }); } if (moving) g.walk(i, dt, 0.55); return true; } return false;
  },
  cast(g, h, m) {
    if (m.startsWith('sing')) { g.sing(h.x + Math.sin(h.face) * 0.9, h.z + Math.cos(h.face) * 0.9, Math.sin(h.face), Math.cos(h.face)); return; }
    if (m === 'bright') { g.bright(); return; }
    if (m === 'choir') { h.choir = CHOIR.time; g.ev.push({ t: 'choir', on: true }); return; }
    if (m === 'refrain') { const near = g.foes.filter((f) => f.alive && f.state !== 'work' && Math.hypot(f.x - h.x, f.z - h.z) < REFRAIN.reach).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)); g.play(Array.from({ length: h.lastChord }, (_, n) => { const f = near[n % Math.max(1, near.length)], a = n * 1.6; return f ? { x: f.x, z: f.z } : { x: h.x + Math.sin(a) * 2, z: h.z + Math.cos(a) * 2 }; }), 0.35, has(h, 'encore') ? POWERS.encore.v : 0); return; }
    const all = g.notes.slice(); if (!all.length) { g.rings.push({ x: h.x + Math.sin(h.face) * 0.7, z: h.z + Math.cos(h.face) * 0.7, r: CHORD.r + h.charge * CHORD.more, dmg: CHORD.bare * (1 + h.charge * 0.6), wait: 0, pitch: 0, full: false, of: 1, wide: h.charge }); return; }
    if (h.choir <= 0) g.notes.length = 0; h.lastChord = all.length; g.play(all, h.charge);
  },
  dealt(g, h, m, n) { if (h.choir > 0 && h.choirT <= 0 && n && (m.startsWith('sing') || m === 'note')) { h.choirT = 0.14; const f = g.last; if (f) g.rings.push({ x: f.x, z: f.z, r: CHOIR.r, dmg: CHOIR.dmg, wait: 0.03, pitch: h.pitch++ % 4, full: false, of: 1, wide: 0 }); } },
  canDash(h, m) { return m === 'choir' ? h.mt > 0.6 : true; },
};

const reaver: Kit = {
  tick(g, h, dt) { h.streak += dt; if (h.blood > 0) { if ((h.blood -= dt) <= 0) { h.blood = 0; g.ev.push({ t: 'blood', on: false }); } } else if (h.streak > (has(h, 'banked') ? POWERS.banked.v : MOMENTUM.hold)) h.power = Math.max(0, h.power - MOMENTUM.fall * dt); h.rate = h.base * (1 + (h.power / 100) * MOMENTUM.speed + (h.blood > 0 ? BLOOD.haste : 0)); },
  act(g, h, k, i) {
    if (k === 'heavy') { h.released = false; g.start('chop', i); return true; }
    if (k === 'q') { if (h.cd.q > 0) return deny(g, 'q'); spend(h, 'q', PULL.cooldown); g.start('pull', i); for (const f of g.foes) f.pulled = f.alive && Math.hypot(f.x - h.x, f.z - h.z) < PULL.radius && !f.def.elite; g.ev.push({ t: 'pull' }); return true; }
    if (k === 'e') { if (h.cd.e > 0 || h.hp <= h.max * (BLOOD.cost + 0.04)) return deny(g, 'e'); spend(h, 'e', BLOOD.cooldown); g.start('blood', i); return true; }
    if (h.cd.r > 0) return deny(g, 'r'); spend(h, 'r', HEAD.cooldown); const p = g.pick(HEAD.reach, 0.8), d = p ? Math.hypot(p.x - h.x, p.z - h.z) : 0; h.aimT = 0; g.start('headsman', i); if (p) { const k2 = Math.max(0, d - 1.15 - (p.r - 0.4)) / (d || 1); h.goal = [h.x + (p.x - h.x) * k2, h.z + (p.z - h.z) * k2]; h.aim = h.face = Math.atan2(p.x - h.x, p.z - h.z); } else { const l = Math.min(4.5, Math.hypot(i.ax - h.x, i.az - h.z)); h.goal = [h.x + Math.sin(h.aim) * l, h.z + Math.cos(h.aim) * l]; h.face = h.aim; } h.from = [h.x, h.z]; h.safe = HEAD.t1 + 0.1; g.ev.push({ t: 'leap', x: h.x, z: h.z, tx: h.goal[0], tz: h.goal[1] }); return true;
  },
  own(g, h, i, dt) {
    if (h.move !== 'spin') return false; const wish = Math.hypot(i.mx, i.mz), a = wish > 0.1 ? Math.atan2(i.mx, i.mz) : h.aim, sp = SPIN.speed * ss(0, 0.12, h.spinT) * h.rate, to = [Math.sin(a) * sp, Math.cos(a) * sp], k = Math.min(1, 9 * dt); h.vx += (to[0]! - h.vx) * k; h.vz += (to[1]! - h.vz) * k; h.x += h.vx * dt; h.z += h.vz * dt; h.mt += dt * h.rate; h.spinT += dt; h.aimT = 0; resolve(h, h.r);
    if ((h.spinHit -= dt * h.rate) <= 0) { h.spinHit = SPIN.every; h.done.clear(); g.order = 0; const x: Hit = { t0: 0, t1: 0, from: -180, to: 180, range: SPIN.range, dmg: SPIN.dmg, poise: 13, force: 'light', knock: has(h, 'undertow') ? 0 : 1.2, lift: 0, stop: 0.012 }; g.sweep(x, 'spin'); }
    if (has(h, 'undertow')) for (const f of g.foes) if (f.alive && !f.def.elite && f.state !== 'down' && f.state !== 'work') { const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz) || 1; if (d < POWERS.undertow.v && d > 1.3) { const v = (3.4 * dt) / d; f.x += dx * v; f.z += dz * v; resolve(f, f.r); } }
    const spent = h.spinT > SPIN.free; if (spent && h.blood <= 0) { h.power = Math.max(0, h.power - SPIN.drain * dt); h.streak = 0; } if (h.spinT > SPIN.time || (h.spinT > 0.28 && (!i.heavy || (spent && h.power <= 0 && h.blood <= 0)))) { h.vx *= 0.3; h.vz *= 0.3; h.face = h.aim; g.ev.push({ t: 'spin', on: false }); g.start('spinEnd', i); } return true;
  },
  during(g, h, _d, i, dt) {
    const m = h.move!; if (m === 'chop' && !h.landed) { if (!i.heavy) h.released = true; if (!h.released && h.mt < SPIN.at && h.mt + dt >= SPIN.at) { h.begin('spin'); h.spinT = 0; h.spinHit = 0.04; g.ev.push({ t: 'spin', on: true }); return true; } }
    if (m === 'pull' && h.mt > PULL.t0 && h.mt < PULL.t1) for (const f of g.foes) if (f.pulled && f.alive) { const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz) || 1; if (f.state !== 'stagger' && f.state !== 'down') { g.wake(f, true); g.stagger(f); f.pulled = true; } f.mt = Math.min(f.mt, 0.12); f.st = Math.min(f.st, 0.1); const v = Math.max(0, d - PULL.to - f.r) * Math.min(1, dt * 15); f.x += (dx / d) * v; f.z += (dz / d) * v; resolve(f, f.r); }
    if (m === 'headsman') { const u = (t: number) => ss(-0.12, 1, clamp((t - HEAD.t0) / (HEAD.t1 - HEAD.t0))), a = u(h.mt), b = u(h.mt + dt); if (h.mt < HEAD.t1 && h.mt + dt > HEAD.t0) { h.x += ((h.goal[0] - h.x) * (b - a)) / Math.max(1e-4, 1 - a); h.z += ((h.goal[1] - h.z) * (b - a)) / Math.max(1e-4, 1 - a); } }
    return false;
  },
  cast(g, h, m) { if (m === 'blood') { h.hp = Math.max(1, h.hp - h.max * BLOOD.cost); h.blood = BLOOD.time * (has(h, 'redder') ? POWERS.redder.v : 1); h.power = Math.max(h.power, 50); h.streak = 0; g.ev.push({ t: 'blood', on: true }); } },
  dealt(g, h, m, n, dmg) { h.streak = 0; if (m !== 'spin' || h.spinT < SPIN.free) h.power = Math.min(MOMENTUM.max, h.power + Math.min(2.2, 0.6 + n * 0.4) * (MOVES[m]?.hits[0]?.force === 'heavy' ? MOMENTUM.heavy : MOMENTUM.hit)); if (h.blood > 0) { const a = Math.min(h.max - h.hp, (dmg * BLOOD.leech) / Math.sqrt(h.m.hit)); if (a > 0) { h.hp += a; } } void g; },
  canDash(h, m) { if (m === 'headsman') return h.mt > 0.62; if (m === 'spin') return true; return true; },
};
export const KITS: Record<Cls, Kit> = { warden, cantor, reaver };
export type Ring = { x: number; z: number; r: number; dmg: number; wait: number; pitch: number; full: boolean; of: number; wide: number };
export const noteHit = (dmg: number, poise: number, force: Hit['force'], knock: number, stop = 0.02): Hit => ({ t0: 0, t1: 0, from: -180, to: 180, range: 1, dmg, poise, force, knock, lift: 0, stop });
export type { Foe }; export { NOTE };
