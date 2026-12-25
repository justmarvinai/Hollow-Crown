/** The Harrier: what Aim does, the nine abilities, and everything of theirs that stays in the field for a while. Numbers are in content/abilities.ts and content/moves.ts */
import { GROUND, HAWK, LIME, NAIL, QUIVER, RAIN, STRAW, WIRE, YARD } from '../content/abilities';
import { ROLE } from '../content/arms';
import { POWERS } from '../content/items';
import { AIM } from '../content/moves';
import { arrow, noteHit } from './air';
import { Decoy, type Foe, type Hero, type Input, type Rain } from './bodies';
import type { Fight } from './fight';
import { mine } from './heavy';
import type { Kit } from './kits';
import { clamp, ss, turn } from './math';
import { gather, V, W } from './panes';
import type { Skill } from './skills';

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), S = Math.sin, C = Math.cos;
const near = (g: Fight, r: number, p: { x: number; z: number }) => g.foes.filter((f) => f.alive && dist(f, p) < r + f.r);
const cast = (g: Fight, what: 'weather' | 'nail' | 'lime' | 'ground' | 'wire' | 'strawman' | 'yard' | 'hawk' | 'quiver', r = 0, p: { x: number; z: number } = g.hero) => g.ev.push({ t: 'cast', what, x: p.x, z: p.z, r });
/** the spot under the cursor, but not further than this */
const spot = (h: Hero, i: Input, reach: number, least = 0) => { const d = clamp(Math.hypot(i.ax - h.x, i.az - h.z), least, reach); return { x: h.x + S(h.aim) * d, z: h.z + C(h.aim) * d }; };
const simple = (go: string, act: (g: Fight, h: Hero, i: Input) => void, more: Partial<Skill> = {}): Skill => ({ go(g, _h, i) { g.start(go, i); }, cast: act, ...more });
/** traps and the straw man in the hands of a gamekeeper */
const keeper = (h: Hero) => (h.has('keeper') ? V('keeper') : 1);

// ------------------------------------------------------------------ Aim
export const harrier: Kit = {
  tick(_g, h, dt) {
    h.streak += dt; if (h.streak > AIM.hold && h.quiver <= 0) h.power = Math.max(0, h.power - AIM.fall * dt);
    h.rate = h.base * (1 + (h.quiver > 0 ? QUIVER.haste : 0) + (h.has('headstart') && h.land < W('headstart') ? V('headstart') : 0));
  },
  dealt(g, h, m, n) {
    h.streak = 0; const own = mine(h, m), role = ROLE[m], f = g.last; if (!f || (own && role !== 'chain' && role !== 'last') || m === 'yard') return;
    gather(h, AIM.hit * (1 + clamp((dist(f, h) - AIM.near) / (AIM.far - AIM.near))) * Math.min(2.2, 0.6 + n * 0.4) * (own ? h.arm.gain : 0.6) * (h.has('pairs') ? W('pairs') : 1) + (h.has('cold') && (f.slow > 0 || f.held > 0) ? V('cold') : 0));
  },
};
/** what Aim and a few panes make of a shot */
export const weight = (h: Hero, m: string) => (1 + (h.power / 100) * AIM.dmg) * (h.quiver > 0 && h.has('borrowed') ? 0.85 : 1) * (h.has('moving') && Math.hypot(h.vx, h.vz) > 1.5 ? 1 + V('moving') : 1) * (h.has('onearrow') && ROLE[m] ? (ROLE[m] === 'heavy' ? 1 + V('onearrow') : ROLE[m] === 'chain' || ROLE[m] === 'last' ? 1 - W('onearrow') : 1) : 1);
/** a blow got through, and the hands are no longer quite as steady */
export function shaken(g: Fight, by: Foe | null) { const h = g.hero; if (!h.has('steadyhand')) h.power = Math.max(0, h.power - AIM.hurt); if (by?.alive && h.has('snag')) g.slow(by, V('snag'), W('snag')); }
/** boots with a dog in them: after a dash an arrow goes off at whoever is nearest */
export function dog(g: Fight) { const h = g.hero, f = g.foes.filter((q) => q.awake && dist(q, h) < 10).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (f) arrow(g, Math.atan2(f.x - h.x, f.z - h.z), { dmg: DOG * POWERS.dog.v, speed: 34, range: 11, move: 'dog', hit: noteHit(DOG, 20, 'light', 1.6, 0.02) }); }
const DOG = 26;
/** fully drawn, and still inside the moment in which letting go costs nothing */
export const inTime = (h: Hero) => h.fullT <= (h.has('patience') ? V('patience') : AIM.beat);
/** the string is let go. At the right moment it is a clean shot for nothing, later it costs Aim */
export function aimed(g: Fight, h: Hero) {
  if (h.charge < 1) return; const beat = inTime(h); if (!beat && h.power < AIM.cost && !g.power('thumb')) return; h.clean = true; if (beat) { gather(h, AIM.give + (h.has('onebreath') ? V('onebreath') : 0)); if (h.has('onebreath')) g.hasten(W('onebreath')); } else if (!g.power('thumb')) h.power -= AIM.cost; g.ev.push({ t: 'clean', beat });
}

// ------------------------------------------------------------------ Q, E and R
export const HARRIER: Record<'weather' | 'nail' | 'lime' | 'ground' | 'wire' | 'strawman' | 'yard' | 'hawk' | 'quiver', Skill> = {
  weather: simple('weather', (g, h, i) => {
    const p = spot(h, i, RAIN.reach), time = RAIN.time * (h.has('setin') ? V('setin') : 1), fall = (wait: number): Rain => ({ id: g.id(), ...p, t: 0, wait, r: RAIN.r, time, next: 0 }); g.rains.push(fall(RAIN.wait)); if (g.power('april')) g.rains.push(fall(RAIN.wait + time + POWERS.april.v)); cast(g, 'weather', RAIN.r, p);
  }),
  nail: simple('nail', (g, h) => { const p = g.pick(NAIL.range, 0.4), a = p ? Math.atan2(p.x - h.x, p.z - h.z) : h.aim; h.face = a; arrow(g, a, { dmg: NAIL.dmg, speed: NAIL.speed, range: NAIL.range, move: 'nail', pierce: h.has('onastring'), pin: NAIL.secs * (h.has('tent') ? V('tent') : 1), hit: noteHit(NAIL.dmg, 20, 'light', 0.6, 0.05) }); cast(g, 'nail'); }),
  lime: simple('lime', (g, h, i) => {
    const p = spot(h, i, LIME.reach), r = LIME.r * (h.has('dust') ? V('dust') : 1); g.field(p, 0.2); cast(g, 'lime', r, p); g.later(LIME.fly, () => { const c = { id: g.id(), x: p.x, z: p.z, t: 0, r, time: LIME.time, next: 0 }; g.clouds.push(c); g.ev.push({ t: 'cloud', id: c.id, x: c.x, z: c.z, r, time: c.time }); });
  }),
  ground: {
    go(g, h, i) {
      const wish = Math.hypot(i.mx, i.mz) > 0.1, a = wish ? Math.atan2(i.mx, i.mz) : h.aim + Math.PI; g.start('ground', i); h.dir = [S(a), C(a)]; h.face = h.aim; h.safe = Math.max(h.safe, GROUND.t1); h.vx = h.vz = 0; if (h.has('parting')) wire(g, h.x, h.z, h.aim, true); g.ev.push({ t: 'back2', x: h.x, z: h.z, dx: h.dir[0], dz: h.dir[1] });
      if (h.has('twosteps')) { if (h.stepT > 0) h.stepT = 0; else { h.stepT = V('twosteps'); h.cd.e = 0; } }
    },
    during(g, h, _i, dt) { const u = (t: number) => 1 - (1 - clamp((t - GROUND.t0) / (GROUND.t1 - GROUND.t0))) ** 1.7, a = (u(h.mt + dt) - u(h.mt)) * GROUND.dist; if (a > 0) { h.x += h.dir[0] * a; h.z += h.dir[1] * a; g.solid(h, h.r); } h.face = turn(h.face, h.aim, 16 * dt); return false; },
    cast(g, h) { const p = g.pick(10, 0.5), a = p ? Math.atan2(p.x - h.x, p.z - h.z) : h.aim; for (let k = 0; k < GROUND.n; k++) arrow(g, a + ((k / (GROUND.n - 1) - 0.5) * GROUND.fan * Math.PI) / 180, { dmg: GROUND.dmg, speed: 34, range: 10, move: 'ground', hit: noteHit(GROUND.dmg, 40, 'medium', 4.5, 0.03) }); cast(g, 'ground'); },
    dash: (h) => h.mt > GROUND.t1,
  },
  wire: simple('wire', (g, h, i) => { const p = spot(h, i, WIRE.reach, 1.4); wire(g, p.x, p.z, h.aim); cast(g, 'wire', WIRE.half, p); }),
  strawman: simple('strawman', (g, h) => {
    const d = new Decoy(g.id(), STRAW.time + (h.has('stuffing') ? V('stuffing') : 0)); d.x = h.x + S(h.face) * 0.9; d.z = h.z + C(h.face) * 0.9; g.field(d, d.r); d.face = h.face; d.keep(); if (g.decoy) burst(g); g.decoy = d; h.safe = Math.max(h.safe, 0.35); cast(g, 'strawman', STRAW.r, d); for (const f of near(g, STRAW.r, d)) if (!f.straw) { g.wake(f, true); fool(f, d.time); if (f.state === 'attack' && f.mt < f.atk!.lock) { g.free_(f); f.state = 'stalk'; f.begin(null); f.rest = 0.1; } }
  }),
  yard: {
    go(g, _h, i) { g.start('yard', i); g.ev.push({ t: 'charged' }); },
    cast(g, h) { const p = g.pick(YARD.range, 0.12), a = p ? Math.atan2(p.x - h.x, p.z - h.z) : h.aim, dmg = YARD.dmg + h.power * YARD.perAim; h.face = a; h.charge = h.power / 100; h.power *= h.has('keep2') ? V('keep2') : 0; arrow(g, a, { dmg, speed: YARD.speed, range: YARD.range, move: 'yard', pierce: true, wide: YARD.wide + (h.has('barn') ? W('barn') : 0), hit: noteHit(dmg, 130, 'heavy', 7, 0.08) }); cast(g, 'yard'); },
    during(_g, h, _i, dt) { if (h.mt < 0.5) h.face = turn(h.face, h.aim, 12 * dt); return false; },
  },
  hawk: simple('hawk', (g, h) => { h.hawk = HAWK.time; h.hawkT = 0.5; h.hawkN = 0; cast(g, 'hawk'); }),
  quiver: simple('quiver', (g, h) => { h.quiver = QUIVER.time; h.streak = 0; cast(g, 'quiver'); }),
};

// ------------------------------------------------------------------ what stays in the field
/** a wire between two pegs, across the way you look */
export function wire(g: Fight, x: number, z: number, a: number, free = false) {
  const h = g.hero, most = h.has('knots') ? V('knots') : WIRE.most, p = { x, z }; g.field(p, 0.3); while (g.wires.length >= most) { const o = g.wires.shift()!; g.ev.push({ t: 'wire', id: o.id, on: false, x: o.x, z: o.z, a: o.a, half: o.half }); }
  const w = { id: g.id(), x: p.x, z: p.z, a, half: WIRE.half, t: 0, time: WIRE.time * (h.has('knots') ? W('knots') : 1), trips: free ? 2 : WIRE.trips, hits: new Set<number>() }; g.wires.push(w); g.ev.push({ t: 'wire', id: w.id, on: true, x: w.x, z: w.z, a, half: w.half });
}
export function fool(f: Foe, secs: number) { f.fooled = Math.max(f.fooled, f.def.elite ? secs * STRAW.big : secs); }
/** the straw man has had enough */
function burst(g: Fight) { const d = g.decoy!, k = keeper(g.hero); g.decoy = null; for (const f of g.foes) f.fooled = 0; const dmg = STRAW.dmg * k; g.blast('straw', d.x, d.z, STRAW.burst, noteHit(dmg, 80, 'medium', 5, 0.04)); }
/** somebody has hit the straw man */
export function pricked(g: Fight, d: Decoy, by: Foe) { d.shaken = 1; g.ev.push({ t: 'poke', x: d.x, z: d.z }); if (!g.hero.has('pins') || !by.alive) return; const l = dist(by, d) || 1, n = V('pins') * keeper(g.hero); g.order = 0; g.strike(by, n, noteHit(n, 24, 'light', 1.2), (by.x - d.x) / l, (by.z - d.z) / l, 'pins', 1.2, 0, d); }
/** an arrow has gone through somebody's coat and into the ground */
export function pinned(g: Fight, f: Foe, secs: number) { const h = g.hero; if (!f.alive || f.straw) return; if (f.def.elite) g.slow(f, NAIL.big / 0.45, secs); else { f.held = Math.max(f.held, secs); f.vx = f.vz = 0; if (f.state === 'press') { f.token = false; f.state = 'stalk'; f.rest = 0.3; } } if (h.has('tent')) { f.open = Math.max(f.open, secs); f.openBy = W('tent'); } g.ev.push({ t: 'pinned', id: f.id, x: f.x, z: f.z, secs }); }

export function tick(g: Fight, h: Hero, dt: number) {
  if (h.quiver > 0 && (h.quiver -= dt) <= 0) { h.quiver = 0; g.over('quiver'); } if (h.stepT > 0 && (h.stepT -= dt) <= 0) h.cd.e = Math.max(h.cd.e, h.cdFull.e - V('twosteps'));
  if (h.has('trip') && (h.rest.trip ?? 0) <= 0) { const f = g.foes.find((q) => q.awake && !q.def.elite && q.state !== 'down' && q.state !== 'rise' && dist(q, h) < W('trip') + q.r); if (f) { h.rest.trip = V('trip'); const l = dist(f, h) || 1; g.order = 0; g.strike(f, 10, { ...noteHit(10, 60, 'heavy', 2.4, 0.03), lift: 0.8 }, (f.x - h.x) / l, (f.z - h.z) / l, 'trip', 2.4, 0); g.ev.push({ t: 'trip', id: 0, x: f.x, z: f.z }); } }
  if (h.hawk > 0) {
    if ((h.hawk -= dt) <= 0) { h.hawk = 0; g.over('hawk'); } else if ((h.hawkT -= dt) <= 0) {
      const L = g.foes.filter((f) => f.awake && dist(f, h) < HAWK.reach).sort((a, b) => dist(a, h) - dist(b, h)), first = g.last && L.includes(g.last) ? g.last : L[0]; if (!first) { h.hawkT = 0.25; return; } h.hawkT = HAWK.every;
      const n = h.has('twohawks') ? V('twohawks') : 1; for (let k = 0; k < n; k++) { const f = k ? L.find((o) => o !== first) ?? first : first, id = f.id, a = (h.hawkN += 1) * 2.3 + k; g.ev.push({ t: 'stoop', id, x: f.x, z: f.z, a, n: k }); g.later(0.36 + k * 0.14, () => { const o = g.foes.find((q) => q.id === id && q.alive); if (!o) return; g.order = 0; g.strike(o, HAWK.dmg, noteHit(HAWK.dmg, 36, 'medium', 1.6, 0.03), S(a), C(a), 'hawk', 1.6, 0, { x: o.x - S(a), z: o.z - C(a) }); g.dealt('hawk', 1, HAWK.dmg); }); }
    }
  }
}
/** rain, lime, wires and straw */
export function field(g: Fight, dt: number) {
  const h = g.hero;
  for (const r of g.rains) {
    if (r.wait > 0) { r.wait -= dt; continue; } r.t += dt; if (h.has('follows')) { let b: Foe | null = null, bd = 7; for (const f of g.foes) if (f.awake) { const d = dist(f, r); if (d < bd) { bd = d; b = f; } } if (b && bd > 0.3) { const v = Math.min(bd, V('follows') * dt) / bd; r.x += (b.x - r.x) * v; r.z += (b.z - r.z) * v; } }
    if ((r.next -= dt) > 0) continue; r.next += RAIN.every; g.order = 0; for (const f of near(g, r.r, r)) { const l = dist(f, r) || 1; g.strike(f, RAIN.dmg, noteHit(RAIN.dmg, 7, 'light', 0.2, 0), (f.x - r.x) / l, (f.z - r.z) / l, 'weather', 0.2, 0); if (f.alive) g.slow(f, RAIN.slow, 0.5); g.last = f; }
  }
  if (g.rains.length) g.rains = g.rains.filter((r) => r.wait > 0 || r.t < r.time);
  for (const c of g.clouds) {
    c.t += dt; const beat = (c.next -= dt) <= 0; if (beat) c.next += LIME.every; g.order = 0; for (const f of near(g, c.r - 0.2, c)) { if (f.straw && !beat) continue; if (beat) { g.strike(f, LIME.dmg * keeper(h), noteHit(LIME.dmg, 5, 'light', 0, 0), 0, 1, 'lime', 0, 0, c); if (!f.alive) continue; g.slow(f, LIME.slow, 0.7); }
      if (f.def.elite || f.straw) continue; if (h.has('cantsee')) { if (f.mad <= 0 && (f.state === 'stalk' || f.state === 'press')) { g.free_(f); f.state = 'stalk'; f.begin(null); f.rest = 0.15; g.ev.push({ t: 'mad', id: f.id }); } f.mad = V('cantsee'); } else if (f.state === 'stalk') f.rest = Math.max(f.rest, 0.3); else if (f.state === 'press') { f.token = false; f.state = 'stalk'; f.rest = 0.3; } }
  }
  if (g.clouds.length) g.clouds = g.clouds.filter((c) => c.t < c.time);
  for (const w of g.wires.slice()) {
    w.t += dt; const s = S(w.a), c = C(w.a); for (const f of g.foes) if (f.awake && !w.hits.has(f.id) && f.state !== 'down' && f.state !== 'rise' && w.trips > 0) { const dx = f.x - w.x, dz = f.z - w.z; if (Math.abs(dx * s + dz * c) > 0.3 || Math.abs(dx * c - dz * s) > w.half + 0.15) continue; const v = Math.hypot(f.vx, f.vz), kx = v > 0.2 ? f.vx / v : -s, kz = v > 0.2 ? f.vz / v : -c, dmg = (WIRE.dmg + (h.has('barbs') ? V('barbs') : 0)) * keeper(h);
      w.hits.add(f.id); w.trips--; g.order = 0; f.tripped = 3; g.strike(f, dmg, { ...noteHit(dmg, 60, 'heavy', 1.8, 0.03), lift: 0.7 }, kx, kz, 'wire', 1.8, 0, w); f.open = Math.max(f.open, WIRE.secs); f.openBy = Math.max(f.openBy, WIRE.open); if (f.def.elite) g.slow(f, 0.8, 2); g.ev.push({ t: 'trip', id: w.id, x: f.x, z: f.z }); }
    if (w.trips <= 0 || w.t > w.time) { g.wires.splice(g.wires.indexOf(w), 1); g.ev.push({ t: 'wire', id: w.id, on: false, x: w.x, z: w.z, a: w.a, half: w.half }); }
  }
  const d = g.decoy; if (d) { d.keep(); d.mt += dt; d.shaken = Math.max(0, d.shaken - dt * 3); for (const f of near(g, STRAW.r * 0.7, d)) if (f.awake && !f.def.elite && f.fooled <= 0) fool(f, d.time - d.mt); if (d.mt >= d.time) burst(g); }
  for (const f of g.foes) { if (f.fooled > 0) f.fooled -= dt; if (f.tripped > 0) f.tripped -= dt; }
}
/** how far along the leap back is, 0 to 1, for whoever draws it */
export const leapt = (t: number) => ss(GROUND.t0, GROUND.t1, t);
