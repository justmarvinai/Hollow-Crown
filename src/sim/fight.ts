/** The rules of a field fight. Fixed steps, no graphics, same input gives the same fight. */
import type { Cls } from '../content/look';
import { HEROES, BANNER, BARREL, BEES, BRACE, BRIGHT, CHARGE, CHORD, DIZZY, FOES, GUARD, HEAD, JUDGE, MOVES, NOTE, REMAINS, type FoeAttack, type FoeKind, type Hit, type HeroMove } from '../content/moves';
import { POWERS, TRAITS, type PowerId, type TraitId } from '../content/items';
import { PACKS, RESTS } from '../content/packs';
import { Foe, Hero, type Body, type Ev, type FoeState, type Input, type Key, type Note, type Pack, type Remains, type Shot, type Swarm, type Thing } from './bodies';
import { PLACES, resolve, START, THINGS, type PlaceId } from './field';
import { Gear } from './gear';
import { KITS, noteHit, type Ring } from './kits';
import { Spoils } from './loot';
import { clamp, rng, ss, turn, wrap, type Rng } from './math';
export * from './bodies';

export const STEP = 1 / 120;
/** what every new day adds to their health and to their blows */
export const HARDER = { hp: 0.16, dmg: 0.06 };
const D = Math.PI / 180;
const inArc = (dx: number, dz: number, face: number) => wrap(Math.atan2(dx, dz) - face);

export class Fight {
  hero: Hero; foes: Foe[] = []; ev: Ev[] = []; time = 0; kills = 0; banner: { x: number; z: number; t: number } | null = null; notes: Note[] = []; shots: Shot[] = []; rings: Ring[] = []; things: Thing[] = []; swarms: Swarm[] = []; remains: Remains[] = []; packs: Pack[] = []; day = 0; calm = 0; seen = new Set<PlaceId>(); place: PlaceId | null = null; home: 'cart' | 'candles' = 'cart'; last: Foe | null = null; order = 0; /** what the hero owns */ gear: Gear; spoils: Spoils;
  private rnd: Rng; private ids = 1; private buf: { k: string; t: number } | null = null; /** hit-stop strength, a player setting */ feel = 1;
  /** field = false gives an empty field, for tests and the lab */
  constructor(seed = 1, cls: Cls = 'warden', field = true, day = 0, gear?: Gear) { this.day = day; this.gear = gear ?? new Gear(cls); this.spoils = new Spoils(this, seed); this.rnd = rng(seed); this.hero = new Hero(0, cls); const h = this.hero; h.x = START[0]; h.z = START[1]; h.face = Math.PI; h.keep(); this.equip(true); if (field) this.fill(); }
  /** the hero put something on or took it off */
  equip(fresh = false) {
    const h = this.hero, m = (h.m = this.gear.might()), b = HEROES[h.cls], whole = fresh || h.hp >= h.max - 0.5; h.st = { ...b, hp: m.health, speed: b.speed * (1 + m.move), dash: { ...b.dash, dist: m.dash, refill: m.refill, charges: b.dash.charges + (m.powers.has('third') ? 1 : 0) }, flask: { ...b.flask, heal: b.flask.heal * (1 + m.flask), perKill: b.flask.perKill * (m.traits.has('crumbs') ? TRAITS.crumbs.v : 1) } };
    h.max = m.health; h.hp = whole ? h.max : Math.min(h.hp, h.max); h.dashes = fresh ? h.st.dash.charges : Math.min(h.dashes, h.st.dash.charges); h.base = h.rate = m.swing * (1 + m.rate);
  }
  private has(p: PowerId) { return this.hero.m.powers.has(p); }
  private trait(t: TraitId) { return this.hero.m.traits.has(t); }
  /** notes the Cantor can keep in the field */
  get most() { return this.has('sixth') ? POWERS.sixth.v : NOTE.max; }
  /** take seconds off every ability */
  private hasten(s: number) { const c = this.hero.cd; for (const k of ['q', 'e', 'r'] as const) c[k] = Math.max(0, c[k] - s); }

  // ------------------------------------------------------------------ who and what is in the field
  private fill() {
    this.foes = []; this.packs = []; this.remains = []; this.swarms = []; this.shots = []; this.notes = []; this.rings = []; for (const p of PACKS) { this.packs.push({ id: p.id, x: p.x, z: p.z, state: 'idle', away: 0 }); const list = [...p.foes, ...(p.later ?? []).filter((l) => l[0] <= this.day).map((l) => [l[1], l[2], l[3], p.face ?? 0] as [FoeKind, number, number, number])]; list.forEach(([k, x, z, f], i) => { const q = this.add(k, p.x + x, p.z + z, p.id, i); q.face = q.hf = f ?? p.face ?? 0; q.keep(); }); }
    this.things = THINGS.map((t) => ({ id: this.ids++, kind: t.kind, x: t.x, z: t.z, px: t.x, pz: t.z, hx: t.x, hz: t.z, vx: 0, vz: 0, face: this.rnd() * 6.28, roll: 0, state: 'rest', hits: new Set<number>(), left: BARREL.hits, mine: true }));
  }
  add(kind: FoeKind, x: number, z: number, pack = '', slot = 0): Foe { const f = new Foe(this.ids++, kind); const p = { x, z }; resolve(p, f.r); f.x = f.hx = p.x; f.z = f.hz = p.z; f.pack = pack; f.slot = slot; f.rest = 0.4 + this.rnd() * 1.4; f.wob = this.rnd() * 6; f.begin('work'); f.mt = this.rnd() * 3; f.keep(); const m = 1 + this.day * HARDER.hp; f.hp = f.max = Math.round(f.max * m); this.foes.push(f); return f; }
  thing(kind: Thing['kind'], x: number, z: number): Thing { const t: Thing = { id: this.ids++, kind, x, z, px: x, pz: z, hx: x, hz: z, vx: 0, vz: 0, face: 0, roll: 0, state: 'rest', hits: new Set(), left: BARREL.hits, mine: true }; this.things.push(t); return t; }
  /** drop people straight into a fight around the hero: tests and the lab */
  bring(list: [FoeKind, number, number][]) { return list.map(([k, x, z], i) => { const f = this.add(k, x, z, 'test', i); f.state = 'stalk'; f.begin(null); f.face = Math.atan2(this.hero.x - x, this.hero.z - z); f.keep(); return f; }); }
  packOf(f: Foe) { return this.packs.find((p) => p.id === f.pack); }

  // ------------------------------------------------------------------ one step
  step(i: Input) {
    const dt = STEP; this.time += dt; this.hero.keep(); for (const f of this.foes) f.keep(); for (const s of this.shots) { s.px = s.x; s.pz = s.z; } for (const t of this.things) { t.px = t.x; t.pz = t.z; } for (const s of this.swarms) { s.px = s.x; s.pz = s.z; }
    for (const k of ['flask', 'light', 'heavy', 'q', 'e', 'r', 'dash'] as const) if (i.press[k]) this.buf = { k, t: 0.15 }; if (this.buf && (this.buf.t -= dt) <= 0) this.buf = null; if (i.press.use) this.use(i);
    this.stepHero(i, dt); this.direct(dt); for (const f of this.foes) this.stepFoe(f, dt); this.crowd(); this.stepNotes(dt); this.stepShots(dt); this.stepThings(dt); this.foes = this.foes.filter((f) => !f.gone); if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null; for (const r of this.remains) r.t += dt; if (this.remains.length) this.remains = this.remains.filter((r) => r.t < REMAINS.life && !this.packs.some((p) => p.id === r.pack && p.state === 'done')); this.spoils.step(dt); this.watch(dt);
  }
  /** packs, places, days */
  private watch(dt: number) {
    const h = this.hero; let at: PlaceId | null = null; for (const [k, p] of Object.entries(PLACES)) if (Math.hypot(h.x - p.x, h.z - p.z) < p.r) at = k as PlaceId; if (at && at !== this.place) { const first = !this.seen.has(at); this.seen.add(at); this.ev.push({ t: 'place', id: at, first }); } if (at || !this.place || Math.hypot(h.x - PLACES[this.place].x, h.z - PLACES[this.place].z) > PLACES[this.place].r + 4) this.place = at;
    for (const p of this.packs) { if (p.state === 'done') continue; const L = this.foes.filter((f) => f.pack === p.id && f.alive); if (!L.length) { p.state = 'done'; this.ev.push({ t: 'pack', id: p.id, state: 'done' }); continue; } const on = L.some((f) => f.awake); if (on && p.state === 'idle') { p.state = 'fight'; p.away = 0; this.ev.push({ t: 'pack', id: p.id, state: 'fight' }); if (L.some((f) => f.def.elite)) this.ev.push({ t: 'elite', id: L.find((f) => f.def.elite)!.id, on: true }); }
      if (p.state === 'fight') { const far = L.every((f) => Math.hypot(f.x - h.x, f.z - h.z) > 17) && Math.hypot(p.x - h.x, p.z - h.z) > 24; p.away = far || h.dead ? p.away + dt : 0; if (p.away > (h.dead ? 2.5 : 3)) { p.state = 'idle'; this.ev.push({ t: 'pack', id: p.id, state: 'home' }); for (const f of L) { this.free_(f); if (f.def.elite) this.ev.push({ t: 'elite', id: f.id, on: false }); f.state = 'home'; f.st = 0; f.fall = null; f.begin(null); } } } }
    if (this.packs.length && this.packs.every((p) => p.state === 'done') && !h.dead) { if (this.calm === 0) { this.calm = 9; this.ev.push({ t: 'cleared', day: this.day }); } else if ((this.calm -= dt) <= 0) { this.calm = 0; this.day++; const s = this.seen; this.fill(); this.seen = s; this.spoils.dawn(); this.ev.push({ t: 'day', n: this.day }); } }
  }
  /** back on your feet at the last place you rested */
  restart() { const h = this.hero, r = RESTS.find((q) => q.id === this.home)!; h.dead = false; h.fall = null; h.hp = h.max; h.power = 0; h.spared = false; h.flasks = h.st.flask.charges; h.begin(null); h.chain = 0; h.x = r.x + (r.id === 'cart' ? 1.8 : 0); h.z = r.z + (r.id === 'cart' ? -1 : 2.2); h.vx = h.vz = h.kx = h.kz = 0; h.face = Math.PI; h.choir = h.blood = 0; h.keep(); this.notes = []; this.shots = []; this.rings = []; this.banner = null; for (const p of this.packs) if (p.state === 'fight') { p.state = 'idle'; for (const f of this.foes) if (f.pack === p.id && f.alive) { this.free_(f); f.x = f.hx; f.z = f.hz; f.face = f.hf; f.hp = f.max; f.fall = null; f.state = 'work'; f.delay = 0; f.begin('work'); f.keep(); } } this.ev.push({ t: 'rise' }); }
  /** the rest place within reach, if resting would do anything */
  camp() { const h = this.hero; return h.dead || this.packs.some((p) => p.state === 'fight') ? null : RESTS.find((r) => Math.hypot(r.x - h.x, r.z - h.z) < r.r) ?? null; }
  /** what F would do right now */
  reach() { const d = this.spoils.hand(); if (d) return { k: 'loot' as const, d }; const b = this.spoils.chest(); if (b) return { k: 'chest' as const, b }; const c = this.camp(); return c ? { k: 'rest' as const, c } : null; }
  /** is there anything a rest would do for you */
  tired(at: 'cart' | 'candles') { const h = this.hero; return h.hp < h.max || h.flasks < h.st.flask.charges || this.home !== at || h.spared; }
  private use(i: Input) { if (this.hero.dead || this.spoils.take() || this.spoils.open()) return; const h = this.hero, c = this.camp(); if (!c || h.move) return; if (!this.tired(c.id)) { if (c.id === 'cart') this.ev.push({ t: 'shop' }); return; } h.spared = false; this.home = c.id; h.flasks = h.st.flask.charges; h.flaskPart = 0; h.heal = h.max; this.start('rest', i); h.aim = h.face = Math.atan2(c.x - h.x, c.z - h.z); this.ev.push({ t: 'camp', id: c.id }); }

  // ------------------------------------------------------------------ hero
  wants(k: string) { return this.buf?.k === k; }
  forget() { this.buf = null; }
  private take(...k: string[]) { if (this.buf && k.includes(this.buf.k)) { const r = this.buf.k; this.buf = null; return r; } return null; }
  private stepHero(i: Input, dt: number) {
    const h = this.hero, kit = KITS[h.cls]; if (h.stop > 0) { h.stop -= dt; return; } if (h.dead) { h.deadT += dt; this.knock(h, dt); return; }
    h.aim = Math.atan2(i.ax - h.x, i.az - h.z); if (h.move === 'headsman' || h.move === 'rest') h.aim = h.face; h.safe -= dt; h.aimT += dt; h.chainT += dt; h.lastHit += dt; h.quick -= dt; h.busyT -= dt; h.sprung -= dt; if (h.second > 0 && (h.second -= dt) <= 0) this.echo(); if (this.trait('mending') && h.lastHit > TRAITS.mending.w! && h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * TRAITS.mending.v * dt); for (const k of ['q', 'e', 'r'] as const) h.cd[k] = Math.max(0, h.cd[k] - dt); if (h.dashes < h.st.dash.charges && (h.refill += dt) >= h.st.dash.refill) { h.refill = 0; h.dashes++; }
    if (h.heal > 0) { const k = Math.min(h.heal, dt * h.max * h.st.flask.heal * 1.6); h.heal -= k; h.hp = Math.min(h.max, h.hp + k); if (h.hp >= h.max) h.heal = 0; } kit.tick(this, h, dt);
    const wish = Math.hypot(i.mx, i.mz), m = h.move, def = m ? MOVES[m] : undefined, moving = wish > 0.1;
    if ((!m || (m.startsWith('dash') ? h.mt > h.st.dash.time * 0.9 : m === 'rest' ? h.mt > 0.5 : kit.canDash(h, m))) && this.take('dash')) { if (h.dashes > 0) { this.dash(i, moving); return; } this.ev.push({ t: 'denied', key: 'dash' }); }
    if (m?.startsWith('dash')) this.stepDash(dt); else if (m && kit.own(this, h, i, dt)) { /* the class did everything */ } else if (def) this.stepMove(def, i, dt * (m?.startsWith('dash') || m === 'drink' || m === 'stagger' ? 1 : h.rate), dt, moving); else this.free(i, dt, moving);
    this.knock(h, dt); resolve(h, h.r);
  }
  walk(i: Input, dt: number, k: number) { const h = this.hero, S = h.st, v = S.speed * (h.blood > 0 ? 1.15 : 1) * (h.quick > 0 ? 1 + TRAITS.stride.v : 1) * k, w = Math.hypot(i.mx, i.mz) || 1, tx = (i.mx / Math.max(1, w)) * v, tz = (i.mz / Math.max(1, w)) * v, dx = tx - h.vx, dz = tz - h.vz, l = Math.hypot(dx, dz), a = (Math.hypot(tx, tz) > 0.1 ? S.accel : S.brake) * dt; if (l <= a) { h.vx = tx; h.vz = tz; } else { h.vx += (dx / l) * a; h.vz += (dz / l) * a; } h.x += h.vx * dt; h.z += h.vz * dt; }
  private free(i: Input, dt: number, moving: boolean) {
    const h = this.hero; if (this.act(i)) return; this.walk(i, dt, 1); h.mt += dt; if (h.aimT < 0.55) h.face = turn(h.face, h.aim, 13 * dt); else if (moving) h.face = turn(h.face, Math.atan2(i.mx, i.mz), h.st.turn * dt); else if (Math.abs(wrap(h.aim - h.face)) > 0.75) h.face = turn(h.face, h.aim, 9 * dt);
  }
  /** start whatever was asked for; returns true if something began */
  private act(i: Input): boolean {
    const h = this.hero; /* a button that is still held counts, whatever the hero was busy with when it went down */ if (!this.buf && (i.heavy || i.light)) this.buf = { k: i.heavy ? 'heavy' : 'light', t: STEP * 2 }; const k = this.take('light', 'heavy', 'q', 'e', 'r', 'flask'); if (!k) return false;
    if (k === 'light') { const C = h.st.chain, step = h.chainT < 0.42 ? h.chain : 0; this.start(C[step]!, i); h.chain = (step + 1) % C.length; return true; }
    if (k === 'flask') { if (h.flasks < 1 || h.hp >= h.max || h.heal > 0) { this.ev.push({ t: 'denied', key: 'flask' }); return false; } h.flasks--; this.start('drink', i); return true; }
    return KITS[h.cls].act(this, h, k as 'heavy' | 'q' | 'e' | 'r', i);
  }
  /** who the hero most likely means: close to the line of sight and near */
  pick(reach: number, wide = 0.75): Foe | null { const h = this.hero; let best: Foe | null = null, bs = 1e9; for (const f of this.foes) if (f.alive) { const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz) - f.r + 0.4, a = Math.abs(inArc(dx, dz, h.aim)); if (l < reach && a < wide) { const s = l + a * 2.2; if (s < bs) { bs = s; best = f; } } } return best; }
  start(m: string, i: Input | null) {
    const h = this.hero; h.begin(m); h.done.clear(); h.landed = 0; h.cast = false; h.aimT = 0; h.slide = 0; const d = MOVES[m]; this.order = 0; void i; if (!d) return; const want = d.slide[2]; h.slide = want;
    if (d.assist > 0) { const r = d.hits[0]!.range, best = this.pick(r + d.assist); if (best) { const l = Math.hypot(best.x - h.x, best.z - h.z) - best.r + 0.4; h.slide = clamp(l - r * 0.62, 0.04, want + d.assist * 0.75); } }
    this.ev.push({ t: 'swing', move: m, charge: 0 });
  }
  /** dt = time inside the move (faster for a Reaver in full swing), real = time outside */
  private stepMove(d: HeroMove, i: Input, dt: number, real: number, moving: boolean) {
    const h = this.hero, m = h.move!, kit = KITS[h.cls]; if (kit.during(this, h, d, i, dt, moving)) return; const t = h.mt; if (t < d.lock) h.face = turn(h.face, h.aim, 24 * real);
    if (m === 'drink') { this.walk(i, real, 0.55); if (moving) h.face = turn(h.face, Math.atan2(i.mx, i.mz), 10 * real); if (t < 0.45 && t + dt >= 0.45) { if (this.trait('dregs')) { h.dashes = h.st.dash.charges; h.refill = 0; } h.heal = h.max * h.st.flask.heal; this.ev.push({ t: 'heal', n: Math.round(h.heal) }); } } else { const f = Math.exp(-16 * real); h.vx *= f; h.vz *= f; h.x += h.vx * real; h.z += h.vz * real; }
    const [s0, s1] = d.slide; if (s1 > s0 && t >= s0 && t < s1) { const u = (q: number) => ss(-0.25, 1, (q - s0) / (s1 - s0)), a = (u(Math.min(s1, t + dt)) - u(t)) * h.slide / (1 - u(s0)); this.advance(h, Math.sin(h.face) * a, Math.cos(h.face) * a, m === 'judgement'); }
    h.mt += dt; d.hits.forEach((x, n) => { if (n && n === h.landed && h.mt >= x.t0) h.done.clear(); if (h.mt >= x.t0 && t < x.t1 + dt) this.sweep(x, m); if (n === h.landed && h.mt >= x.t0) { h.landed++; if (m === 'banner') { const bx = h.x + Math.sin(h.face + 0.3) * 0.75, bz = h.z + Math.cos(h.face + 0.3) * 0.75; this.banner = { x: bx, z: bz, t: BANNER.time }; this.ev.push({ t: 'banner', x: bx, z: bz }); } if (m === 'headsman' && this.has('twice')) h.second = 0.34; this.ev.push({ t: 'land', move: m, x: h.x, z: h.z, charge: m === 'heavy' ? h.charge : m === 'judgement' || m === 'headsman' ? (m === 'headsman' ? h.power : h.charge) / 100 : 0, part: n }); } });
    if (d.cast !== undefined && !h.cast && h.mt >= d.cast) { h.cast = true; kit.cast(this, h, m); }
    h.aimT = 0; if (h.mt >= d.next && h.move === m) { h.chainT = 0; if (this.act(i)) return; } if (h.move !== m) return; if (d.walk > 0 && h.mt >= d.walk && moving) { h.begin(null); return; } if (h.mt >= d.dur) h.begin(null);
  }
  /** move without walking through people or walls */
  private advance(b: Body, dx: number, dz: number, over = false) { b.x += dx; b.z += dz; resolve(b, b.r); if (over) return; for (const f of this.foes) if (f.alive && f.state !== 'down' && f !== b) { const x = b.x - f.x, z = b.z - f.z, l = Math.hypot(x, z), m = b.r + f.r + 0.12; if (l < m && l > 1e-4) { b.x = f.x + (x / l) * m; b.z = f.z + (z / l) * m; } } }
  sweep(x: Hit, m: string) {
    const h = this.hero, q = m === 'heavy' ? h.charge : 0, range = x.range + q * CHARGE.range, u = clamp((h.mt - x.t0) / Math.max(1e-6, x.t1 - x.t0)), cur = (x.from + (x.to - x.from) * u) * D, dir = Math.sign(x.to - x.from), whole = Math.abs(x.to - x.from) >= 359, quick = x.t1 - x.t0 < 0.02; let hit = 0, sum = 0;
    const inside = (bx: number, bz: number, r: number) => { const dx = bx - h.x, dz = bz - h.z, l = Math.hypot(dx, dz); let ok = l < range + r; if (ok && !whole) { const a = inArc(dx, dz, h.face), pad = Math.atan2(r, Math.max(l, 0.5)) + 0.06, lo = Math.min(x.from, x.to) * D - pad, hi = Math.max(x.from, x.to) * D + pad; ok = a > lo && a < hi && (quick || (a - cur) * dir < pad); if (l < 0.35 + r && Math.abs(a) < 2.4) ok = true; } if (!ok && x.ring) { const cx = h.x + Math.sin(h.face) * (x.range - 0.9), cz = h.z + Math.cos(h.face) * (x.range - 0.9); ok = Math.hypot(bx - cx, bz - cz) < x.ring + r; } return ok; };
    const side = whole || quick ? 0 : dir * 0.5, mul = (h.cls === 'reaver' ? 1 + (h.power / 100) * 0.5 : 1) * (this.trait('grip') && (m === 'heavy' || m === 'chop' || m === 'spin') ? 1 + TRAITS.grip.v : 1);
    for (const f of this.foes) {
      if (!f.alive || h.done.has(f.id) || !inside(f.x, f.z, f.r)) continue; h.done.add(f.id); const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz); let dmg = x.dmg * mul * (1 + q * (CHARGE.dmg - 1)); if (m === 'judgement') dmg += h.charge * JUDGE.perGuard; if (m === 'headsman') dmg += h.power * HEAD.perMomentum;
      const away = Math.atan2(dx, dz), kx = Math.sin(away + side), kz = Math.cos(away + side); sum += this.strike(f, dmg, x, kx, kz, m, x.knock * (1 + q * (CHARGE.knock - 1)) * (whole ? clamp(1.25 - l / (range * 1.6), 0.6, 1.2) : 1), side); hit++; this.last = f;
    }
    for (const b of this.things) if (b.state === 'rest' && !h.done.has(b.id) && inside(b.x, b.z, BARREL.r)) { h.done.add(b.id); const a = Math.atan2(b.x - h.x, b.z - h.z); this.kick(b, Math.sin(whole ? a : a * 0.4 + (h.face + wrap(a - h.face)) * 0.6), Math.cos(whole ? a : a * 0.4 + (h.face + wrap(a - h.face)) * 0.6), BARREL.kick + x.knock * 0.75 * (1 + q * 0.4), true); h.stop = Math.max(h.stop, 0.03 * this.feel); }
    if (hit) { h.stop = Math.max(h.stop, (x.stop + q * CHARGE.stop) * this.feel); KITS[h.cls].dealt(this, h, m, hit, sum); if (hit >= TRAITS.busy.w! && h.busyT <= 0 && this.trait('busy')) { h.busyT = 2; this.hasten(TRAITS.busy.v); } }
  }
  /** the Headsman comes down a second time */
  private echo() { const h = this.hero, x = MOVES.headsman!.hits[0]!; h.done.clear(); this.order = 0; this.sweep({ ...x, from: -180, to: 180, dmg: (x.dmg + h.power * HEAD.perMomentum) * POWERS.twice.v }, 'twice'); this.ev.push({ t: 'land', move: 'headsman', x: h.x, z: h.z, charge: h.power / 100, part: 1 }); }
  strike(f: Foe, dmg: number, x: Hit, kx: number, kz: number, m: string, knock: number, side: number, from: { x: number; z: number } = this.hero): number {
    const h = this.hero, elite = !!f.def.elite, back = m !== 'chord' && m !== 'barrel' && Math.abs(inArc(from.x - f.x, from.z - f.z, f.face)) > 1.9 && f.state !== 'work'; if (back) dmg *= 1.25 + h.m.back; const crit = this.rnd() < h.m.crit; dmg *= h.m.hit; if (crit) dmg *= 1 + h.m.critd; if (f.hp >= f.max && this.trait('opener')) dmg *= 1 + TRAITS.opener.v; if (f.hp < f.max * TRAITS.finisher.w! && this.trait('finisher')) dmg *= 1 + TRAITS.finisher.v; if (h.sprung > 0 && this.trait('spring')) { dmg *= 1 + TRAITS.spring.v; h.sprung = Math.min(h.sprung, 0.12); } if (this.banner && this.has('standard') && Math.hypot(h.x - this.banner.x, h.z - this.banner.z) < BANNER.radius) dmg *= 1 + POWERS.standard.v; if (f.state === 'down') dmg *= 0.75; if (f.state === 'dizzy') dmg *= DIZZY.dmg; if (f.state === 'home') dmg *= 0.5; dmg *= 0.92 + this.rnd() * 0.16; f.hp -= dmg; f.stop = x.stop * this.feel * (elite ? 0.5 : 1) + this.order * 0.008; const kill = f.hp <= 0; this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: kx, dz: kz, force: x.force, dmg: Math.round(dmg), back, crit, move: m, kill, order: this.order++, side });
    this.wake(f, true); f.kx += (kx * knock) / f.def.mass; f.kz += (kz * knock) / f.def.mass; const push: [number, number, number] = [kx * knock * 0.75, x.lift + (kill ? 0.9 : 0), kz * knock * 0.75]; const set = f.state === 'attack' && !!f.atk && f.mt > f.atk.lock - 0.12; f.poise -= x.poise * (set ? 0.45 : 1); f.poiseT = elite ? 4 : 1.6; // someone already swinging is hard to stop
    if (kill) { this.kill(f, push, (x.force === 'heavy' && f.hp < -f.max * 0.3) || elite); if (m === 'headsman' || m === 'twice') { h.cd.r = 0; this.ev.push({ t: 'again', key: 'r' }); } return dmg; } if (f.state === 'down') { f.st = Math.min(f.st, 0.35); f.fall = { push, height: 0.5, spin: 2, id: ++this.ids }; return dmg; }
    if (elite) { if (f.poise <= 0 && f.state !== 'dizzy') this.daze(f, DIZZY.broken, true); return dmg; }
    if (x.force === 'heavy' || f.poise < -f.def.poise * 2) this.drop(f, push); else if (x.force === 'medium' || f.poise <= 0) this.stagger(f); return dmg;
  }
  private free_(f: Foe) { f.token = false; f.atk = null; f.carried = false; f.pulled = false; f.flee = 0; }
  stagger(f: Foe) { if (f.def.elite) { this.daze(f, DIZZY.broken, true); return; } this.free_(f); f.state = 'stagger'; f.st = 0; f.poise = f.def.poise; f.begin('stagger'); f.vx = f.vz = 0; }
  private daze(f: Foe, secs: number, broken: boolean) { this.free_(f); f.state = 'dizzy'; f.st = -secs; f.poise = f.def.poise; f.begin('dizzy'); f.vx = f.vz = 0; this.ev.push({ t: 'dizzy', id: f.id, broken }); }
  private drop(f: Foe, push: [number, number, number]) { this.free_(f); f.state = 'down'; f.st = 0; f.poise = f.def.poise; f.begin(null); f.vx = f.vz = 0; f.fall = { push, height: 0.62 + this.rnd() * 0.25, spin: (this.rnd() - 0.5) * 7, id: ++this.ids }; }
  private kill(f: Foe, push: [number, number, number], big: boolean) {
    this.free_(f); f.state = 'dead'; f.st = 0; f.big = big; f.begin(null); f.fall = { push: big && !f.def.elite ? [push[0] * 1.25, push[1] + 1.2, push[2] * 1.25] : push, height: 0.55 + this.rnd() * 0.35, spin: (this.rnd() - 0.5) * 8, id: ++this.ids }; this.kills++; const h = this.hero; if (!h.dead) { h.hp = Math.min(h.max, h.hp + h.m.kill); if (this.trait('stride')) h.quick = 2; } this.spoils.fall(f); if (h.flasks < h.st.flask.charges && (h.flaskPart += f.def.elite ? 1 : h.st.flask.perKill) >= 1) { h.flaskPart = 0; h.flasks++; }
    if (f.def.elite) { this.ev.push({ t: 'elite', id: f.id, on: false }); for (const o of this.foes) if (o.pack === f.pack && o.calls < 0 && o.alive) o.rest += 1.5; } if (!big && f.kind !== 'binder' && this.foes.some((o) => o.kind === 'binder' && o.alive && o.pack === f.pack)) this.remains.push({ x: f.x + push[0] * 0.12, z: f.z + push[2] * 0.12, t: 0, kind: f.kind, pack: f.pack, id: f.id, hx: f.hx, hz: f.hz, hf: f.hf });
  }
  slam(f: Foe, dx: number, dz: number, dmg: number) { dmg = Math.round(dmg * this.hero.m.hit); f.hp -= dmg; this.ev.push({ t: 'slam', id: f.id, x: f.x, z: f.z }); this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: -dx, dz: -dz, force: 'medium', dmg, back: false, move: 'slam', kill: f.hp <= 0, order: 0, side: 0 }); f.kx = -dx * 1.5; f.kz = -dz * 1.5; const push: [number, number, number] = [-dx * 1.6, 1.4, -dz * 1.6]; if (f.hp <= 0) this.kill(f, push, false); else if (!f.def.elite) this.drop(f, push); }
  private knock(b: Body, dt: number) { const k = Math.exp(-6.5 * dt); b.x += b.kx * dt; b.z += b.kz * dt; b.kx *= k; b.kz *= k; }

  private dash(i: Input, moving: boolean) {
    const h = this.hero, S = h.st.dash, a = moving ? Math.atan2(i.mx, i.mz) : h.aim, rel = wrap(a - h.face), fighting = h.aimT < 0.9; if (h.move === 'spin') this.ev.push({ t: 'spin', on: false }); h.dashes--; if (h.dashes === S.charges - 1) h.refill = 0; h.dir = [Math.sin(a), Math.cos(a)]; h.safe = S.safe; h.slipped = false; h.sprung = S.time + TRAITS.spring.w!; h.vx = h.vz = h.kx = h.kz = 0; h.charge = 0; h.done.clear(); h.cut = h.cls === 'reaver' && (h.power >= 88 || h.blood > 0);
    let m = 'dashF'; if (fighting && Math.abs(rel) > 2.25) m = 'dashB'; else if (fighting && Math.abs(rel) > 0.8) m = rel > 0 ? 'dashL' : 'dashR'; else h.face = a; h.begin(m); this.ev.push({ t: 'dash', x: h.x, z: h.z, dx: h.dir[0], dz: h.dir[1], cut: h.cut }); if (h.cls === 'cantor') this.leave(h.x, h.z);
  }
  private stepDash(dt: number) {
    const h = this.hero, S = h.st.dash, T = S.time, u = (q: number) => 1 - (1 - clamp(q / T)) ** 1.7, a = (u(h.mt + dt) - u(h.mt)) * S.dist; h.x += h.dir[0] * a; h.z += h.dir[1] * a; h.mt += dt; h.vx = h.dir[0] * (a / dt) * 0.6; h.vz = h.dir[1] * (a / dt) * 0.6;
    if (h.cut) for (const f of this.foes) if (f.alive && !h.done.has(f.id) && Math.hypot(f.x - h.x, f.z - h.z) < 0.95 + f.r) { h.done.add(f.id); this.order = 0; this.strike(f, 30, noteHit(30, 34, 'medium', 2, 0.03), h.dir[0], h.dir[1], 'cut', 2, 0.5); KITS.reaver.dealt(this, h, 'cut', 1, 30); }
    if (h.mt < T) return; if (this.buf?.k === 'light') { this.buf = null; h.chain = (h.st.dashChain + 1) % h.st.chain.length; this.start(h.st.chain[h.st.dashChain]!, null); return; }
    h.vx = h.dir[0] * h.st.speed * 0.8; h.vz = h.dir[1] * h.st.speed * 0.8; const p = this.buf; h.aimT = Math.min(h.aimT, 5); h.begin(null); this.buf = p;
  }

  hurt(dmg: number, dx: number, dz: number, heavy: boolean, by: Foe | null, shot: Shot | null = null) {
    const h = this.hero; if (h.dead) return false; if (h.safe > 0) { if (!h.slipped && h.move?.startsWith('dash')) { h.slipped = true; this.ev.push({ t: 'dodge', x: h.x, z: h.z }); if (this.trait('clear')) this.hasten(TRAITS.clear.v); if (this.trait('slip')) h.dashes = Math.min(h.st.dash.charges, h.dashes + 1); } return false; } dmg *= (1 + HARDER.dmg * this.day) * h.m.soak; if (this.trait('steady') && h.hp < h.max * TRAITS.steady.w!) dmg *= 1 - TRAITS.steady.v; if (this.trait('padded') && h.lastHit > TRAITS.padded.w!) dmg *= 1 - TRAITS.padded.v; const front = Math.abs(inArc(-dx, -dz, h.face)) < BRACE.arc * D, brace = h.move === 'heavy' && h.mt <= CHARGE.at + 1e-6, halt = (s: number) => { h.stop = s * this.feel; if (by && !shot) by.stop = s * this.feel; };
    if (brace && front) {
      const perfect = h.braceT < BRACE.perfect; this.ev.push({ t: 'block', dx, dz, perfect, x: h.x - dx * 0.55, z: h.z - dz * 0.55 }); h.power = Math.min(100, h.power + (perfect ? GUARD.perfect : GUARD.blocked)); h.charge = perfect ? 1 : Math.min(1, h.charge + BRACE.charge); halt(perfect ? 0.1 : 0.045); h.kx += dx * (perfect ? 0.6 : 2.4); h.kz += dz * (perfect ? 0.6 : 2.4);
      if (perfect && this.has('ringing')) { this.ev.push({ t: 'toll', x: h.x, z: h.z, r: POWERS.ringing.v }); for (const f of this.foes) if (f.alive && f !== by && !f.def.elite && f.state !== 'down' && Math.hypot(f.x - h.x, f.z - h.z) < POWERS.ringing.v + f.r) { this.wake(f, true); this.stagger(f); } }
      if (perfect) { if (shot && by) { const l = Math.hypot(by.x - h.x, by.z - h.z) || 1; this.shots.push({ ...shot, id: ++this.ids, x: h.x - dx * 0.7, z: h.z - dz * 0.7, px: h.x - dx * 0.7, pz: h.z - dz * 0.7, vx: ((by.x - h.x) / l) * 24, vz: ((by.z - h.z) / l) * 24, t: 0, life: 1.2, mine: true, dmg: 80, hits: new Set(), aim: by.id }); this.ev.push({ t: 'return', x: h.x, z: h.z }); } else if (by) { by.kx -= (dx * 5) / by.def.mass; by.kz -= (dz * 5) / by.def.mass; if (by.def.elite) { by.poise -= 90; if (by.poise <= 0) this.daze(by, DIZZY.broken, true); } else { this.stagger(by); by.st = -0.5; } } return true; } h.hp -= dmg * (1 - BRACE.soak);
    } else {
      if (this.banner && Math.hypot(h.x - this.banner.x, h.z - this.banner.z) < BANNER.radius) dmg *= 1 - BANNER.shield; if (h.move === 'rush' || h.move === 'judgement') dmg *= 0.4; if (h.move === 'spin') dmg *= 0.75; h.hp -= dmg; if (h.cls === 'warden') h.power = Math.min(100, h.power + GUARD.taken); h.lastHit = 0; halt(heavy ? 0.075 : 0.04); h.kx += dx * (heavy ? 5 : 2.6); h.kz += dz * (heavy ? 5 : 2.6); this.ev.push({ t: 'hurt', dmg: Math.round(dmg), dx, dz, heavy });
      if (heavy && this.trait('rooted')) { h.kx *= TRAITS.rooted.v; h.kz *= TRAITS.rooted.v; } else if (heavy && !['judgement', 'rush', 'spin', 'choir', 'headsman'].includes(h.move ?? '')) h.begin('stagger');
    }
    if (h.hp <= 0 && this.has('notyet') && !h.spared) { h.hp = 1; h.spared = true; h.safe = 1.6; this.ev.push({ t: 'notyet', x: h.x, z: h.z }); for (const f of this.foes) if (f.awake && !f.def.elite && Math.hypot(f.x - h.x, f.z - h.z) < 4) this.stagger(f); }
    if (h.hp <= 0) { h.hp = 0; h.dead = true; h.deadT = 0; h.vx = h.vz = 0; if (h.move === 'spin') this.ev.push({ t: 'spin', on: false }); h.begin(null); h.fall = { push: [dx * 3.4, 1.6, dz * 3.4], height: 0.7, spin: 2, id: ++this.ids }; this.ev.push({ t: 'dead' }); } return true;
  }

  // ------------------------------------------------------------------ notes, bolts, stones
  /** a note leaves the staff. It rings where it lands until a chord plays it */
  sing(x: number, z: number, dx: number, dz: number) { const h = this.hero, best = this.pick(NOTE.range + 1.5, 0.5); let a = Math.atan2(dx, dz); if (best) a = Math.atan2(best.x - x, best.z - z); const s: Shot = { id: ++this.ids, kind: 'note', x, z, px: x, pz: z, vx: Math.sin(a) * NOTE.speed, vz: Math.cos(a) * NOTE.speed, t: 0, life: NOTE.range / NOTE.speed, mine: true, by: 0, dmg: NOTE.dmg, hits: new Set(), left: 1, aim: 0, pitch: h.pitch++ % 4 }; this.shots.push(s); this.ev.push({ t: 'note', id: s.id, x, z, dx: Math.sin(a), dz: Math.cos(a), pitch: s.pitch }); }
  /** leave a note ringing here */
  leave(x: number, z: number, pitch = this.hero.pitch++ % 4) { while (this.notes.length >= this.most) { const o = this.notes.shift()!; this.ev.push({ t: 'fade', x: o.x, z: o.z }); } const n: Note = { id: ++this.ids, x, z, t: 0, pitch }; this.notes.push(n); this.ev.push({ t: 'rest', id: n.id, x, z, pitch }); }
  /** play notes one after another, as a chord */
  play(at: { x: number; z: number }[], charge: number, again = 0) { const n = at.length, full = n >= NOTE.max; for (const [k, late] of again ? [[1, 0], [again, 0.6]] as const : [[1, 0]] as const) at.forEach((p, i) => this.rings.push({ x: p.x, z: p.z, r: CHORD.r + charge * CHORD.more, dmg: CHORD.dmg * k * (1 + charge * (CHORD.wide - 1)), wait: late + i * CHORD.gap, pitch: i, full, of: n, wide: charge })); }
  bright() { const h = this.hero, best = this.pick(13, 0.9), a = best ? Math.atan2(best.x - h.x, best.z - h.z) : h.face; this.shots.push({ id: ++this.ids, kind: 'bright', x: h.x + Math.sin(a) * 0.8, z: h.z + Math.cos(a) * 0.8, px: h.x, pz: h.z, vx: Math.sin(a) * BRIGHT.speed, vz: Math.cos(a) * BRIGHT.speed, t: 0, life: 0.62, mine: true, by: 0, dmg: BRIGHT.dmg, hits: new Set(), left: BRIGHT.bounces + (this.has('skipping') ? POWERS.skipping.v : 0), aim: best?.id ?? 0, pitch: 0 }); }
  private stepNotes(dt: number) {
    const h = this.hero; for (const n of this.notes) n.t += dt; while (this.notes.length && this.notes[0]!.t > NOTE.life) { const o = this.notes.shift()!; this.ev.push({ t: 'fade', x: o.x, z: o.z }); } if (!this.rings.length) return;
    const go = this.rings.filter((r) => (r.wait -= dt) <= 0); this.rings = this.rings.filter((r) => r.wait > 0); for (const r of go) {
      this.ev.push({ t: 'ring', x: r.x, z: r.z, r: r.r, pitch: r.pitch, full: r.full, of: r.of, wide: r.wide }); let n = 0, sum = 0; this.order = 0; for (const f of this.foes) if (f.alive && f.state !== 'dead') { const dx = f.x - r.x, dz = f.z - r.z, l = Math.hypot(dx, dz); if (l < r.r + f.r) { const a = l > 0.1 ? Math.atan2(dx, dz) : h.face; sum += this.strike(f, r.dmg, noteHit(r.dmg, r.full ? 40 : 20, r.full ? 'medium' : 'light', 2.4), Math.sin(a), Math.cos(a), 'chord', r.full ? 3.2 : 1.8, 0); n++; } }
      for (const b of this.things) if (b.state === 'rest' && Math.hypot(b.x - r.x, b.z - r.z) < r.r) this.kick(b, (b.x - r.x) || 0.1, (b.z - r.z) || 0.1, 9, true); if (n && r.full && h.cls === 'cantor' && !h.dead) { const a = Math.min(h.max - h.hp, ((h.max * CHORD.heal) / 4) * Math.min(2, n) * (this.has('descant') ? POWERS.descant.v : 1)); if (a > 0.5) { h.hp += a; if (r.pitch === r.of - 1) this.ev.push({ t: 'heal', n: Math.round(a * 4) }); } } void sum;
    }
  }
  private stepShots(dt: number) {
    const h = this.hero; if (!this.shots.length) return; for (const s of this.shots.slice()) {
      s.t += dt; if (s.kind === 'bright' || (s.kind === 'stone' && s.mine)) { const f = this.foes.find((q) => q.id === s.aim && q.alive); if (f) { const v = Math.hypot(s.vx, s.vz), a = Math.atan2(f.x - s.x, f.z - s.z); s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; } }
      s.x += s.vx * dt; s.z += s.vz * dt; const v = Math.hypot(s.vx, s.vz) || 1, dx = s.vx / v, dz = s.vz / v; let over = s.t >= s.life;
      if (s.mine) for (const f of this.foes) if (f.alive && !s.hits.has(f.id) && Math.hypot(f.x - s.x, f.z - s.z) < f.r + 0.38) {
        s.hits.add(f.id); this.order = 0; this.last = f; if (s.kind === 'note') { this.strike(f, s.dmg, noteHit(s.dmg, 8, 'light', 1), dx, dz, 'note', 1, 0, s); KITS.cantor.dealt(this, h, 'note', 1, s.dmg); s.x = f.x; s.z = f.z; over = true; break; }
        if (s.kind === 'stone') { this.strike(f, s.dmg, noteHit(s.dmg, 90, 'heavy', 6, 0.05), dx, dz, 'stone', 6, 0, s); this.ev.push({ t: 'crack', x: s.x, z: s.z, dx, dz }); over = true; s.kind = 'stone'; break; }
        this.strike(f, s.dmg, noteHit(s.dmg, 34, 'medium', 2.2, 0.025), dx, dz, 'bright', 2.2, 0, s); this.ev.push({ t: 'bounce', x: f.x, z: f.z, n: BRIGHT.bounces + (this.has('skipping') ? POWERS.skipping.v : 0) - s.left }); if (h.hp < h.max && !h.dead) h.hp = Math.min(h.max, h.hp + h.max * BRIGHT.heal); let next: Foe | null = null, bd = BRIGHT.reach; for (const o of this.foes) if (o.alive && !s.hits.has(o.id)) { const l = Math.hypot(o.x - f.x, o.z - f.z); if (l < bd) { bd = l; next = o; } } if (--s.left <= 0 || !next) { over = true; break; } s.aim = next.id; s.t = 0; s.life = 0.7; break;
      }
      if (!s.mine && !h.dead && Math.hypot(h.x - s.x, h.z - s.z) < h.r + 0.2) { const by = this.foes.find((q) => q.id === s.by) ?? null; if (this.hurt(s.dmg, dx, dz, false, by, s)) { this.ev.push({ t: 'crack', x: s.x, z: s.z, dx, dz }); over = true; } }
      if (!over && s.kind !== 'note' && s.kind !== 'bright') { const c = { x: s.x, z: s.z }; if (resolve(c, 0.08)) { this.ev.push({ t: 'crack', x: s.x, z: s.z, dx, dz }); over = true; } } if (!over || s.kind === 'note') for (const b of this.things) if (b.state === 'rest' && b.kind === 'hive' && s.kind !== 'note' && Math.hypot(b.x - s.x, b.z - s.z) < 0.55) { this.kick(b, dx, dz, 1, s.mine); over = true; }
      if (over) { this.shots.splice(this.shots.indexOf(s), 1); if (s.kind === 'note') { const c = { x: s.x, z: s.z }; resolve(c, 0.3); this.leave(c.x, c.z, s.pitch); } }
    }
  }

  // ------------------------------------------------------------------ barrels and bees
  kick(b: Thing, dx: number, dz: number, v: number, mine: boolean) {
    if (b.kind === 'hive') { b.state = 'gone'; this.swarms.push({ id: b.id, x: b.x, z: b.z, px: b.x, pz: b.z, t: 0, next: 0.35 }); this.ev.push({ t: 'hive', id: b.id, x: b.x, z: b.z }); return; }
    const l = Math.hypot(dx, dz) || 1, s = Math.min(BARREL.most, v); b.vx = (dx / l) * s; b.vz = (dz / l) * s; b.mine = mine; b.hits.clear(); this.ev.push({ t: 'kick', id: b.id, x: b.x, z: b.z, v: s });
  }
  private smash(b: Thing) { const big = this.has('cooper') ? POWERS.cooper.v : 1; b.state = 'gone'; this.ev.push({ t: 'smash', id: b.id, x: b.x, z: b.z }); this.order = 0; for (const f of this.foes) if (f.alive) { const dx = f.x - b.x, dz = f.z - b.z, l = Math.hypot(dx, dz) || 1; if (l < BARREL.burst * (big > 1 ? 1.25 : 1) + f.r) this.strike(f, BARREL.burstDmg * big, noteHit(BARREL.burstDmg, 40, 'medium', 4), dx / l, dz / l, 'barrel', 4, 0, b); } }
  private stepThings(dt: number) {
    const h = this.hero; for (const b of this.things) if (b.state === 'rest' && b.kind === 'barrel') {
      const v = Math.hypot(b.vx, b.vz); if (v > 0.02) {
        const k = Math.max(0, v - BARREL.drag * dt) / v; b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.roll += (v * dt) / BARREL.r; b.face = turn(b.face, Math.atan2(b.vx, b.vz), 14 * dt); const c = { x: b.x, z: b.z }; if (resolve(c, BARREL.r)) { const nx = c.x - b.x, nz = c.z - b.z, l = Math.hypot(nx, nz) || 1, into = -(b.vx * nx + b.vz * nz) / l; b.x = c.x; b.z = c.z; if (into > 5.5) { this.smash(b); continue; } b.vx += ((nx / l) * into) * 1.4; b.vz += ((nz / l) * into) * 1.4; }
        if (v > 2.6) { for (const f of this.foes) if (f.alive && f.state !== 'down' && !b.hits.has(f.id) && Math.hypot(f.x - b.x, f.z - b.z) < BARREL.r + f.r + 0.12) { b.hits.add(f.id); this.order = 0; const d = BARREL.dmg + v * BARREL.perSpeed; this.strike(f, d, noteHit(d, 90, 'heavy', v * 0.55, 0.05), b.vx / v, b.vz / v, 'barrel', v * 0.55, 0, b); b.vx *= f.def.elite ? 0.1 : 0.78; b.vz *= f.def.elite ? 0.1 : 0.78; if (--b.left <= 0 || f.def.elite) { this.smash(b); break; } }
          if (b.state === 'rest' && !b.mine && !h.dead && !b.hits.has(-1) && Math.hypot(h.x - b.x, h.z - b.z) < BARREL.r + h.r + 0.05) { b.hits.add(-1); if (this.hurt(30, b.vx / v, b.vz / v, true, null)) this.smash(b); } }
      } else { b.vx = b.vz = 0; } if (b.state !== 'rest') continue;
      for (const o of [h, ...this.foes] as Body[]) { if (o !== h && !(o as Foe).alive) continue; const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz), m = BARREL.r + o.r; if (d < m && d > 1e-4 && v < 2.6 && !(o as Hero).move?.startsWith('dash')) { const p = m - d; b.x += (dx / d) * p * 0.7; b.z += (dz / d) * p * 0.7; o.x -= (dx / d) * p * 0.3; o.z -= (dz / d) * p * 0.3; b.vx += (dx / d) * p * 6; b.vz += (dz / d) * p * 6; } }
    } else if (b.state === 'rest') for (const o of [h, ...this.foes] as Body[]) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz), m = 0.42 + o.r; if (d < m && d > 1e-4) { o.x = b.x + (dx / d) * m; o.z = b.z + (dz / d) * m; } }
    for (const s of this.swarms) {
      s.t += dt; let best: Body | null = null, bd: number = BEES.reach; for (const o of [h, ...this.foes] as Body[]) { if (o === h ? h.dead || this.has('bees') : !(o as Foe).alive) continue; const d = Math.hypot(o.x - s.x, o.z - s.z); if (d < bd) { bd = d; best = o; } } if (best && bd > 0.4) { const v = BEES.speed * ss(0, 0.8, s.t); s.x += ((best.x - s.x) / bd) * v * dt; s.z += ((best.z - s.z) / bd) * v * dt; }
      if ((s.next -= dt) <= 0) { s.next = BEES.every; this.order = 0; for (const f of this.foes) if (f.alive && Math.hypot(f.x - s.x, f.z - s.z) < BEES.r + f.r * 0.5) { f.hp -= BEES.dmg * h.m.hit * (this.has('bees') ? POWERS.bees.v : 1); this.wake(f, true); this.ev.push({ t: 'sting', x: f.x, z: f.z }); if (f.hp <= 0) this.kill(f, [0, 1, 0], false); else if (!f.def.elite && f.state !== 'down' && f.state !== 'rise' && f.state !== 'stagger') this.stagger(f); } if (!h.dead && h.safe <= 0 && !this.has('bees') && Math.hypot(h.x - s.x, h.z - s.z) < BEES.r * 0.8) { h.hp = Math.max(1, h.hp - BEES.hero); this.ev.push({ t: 'sting', x: h.x, z: h.z }); } }
    } if (this.swarms.length) this.swarms = this.swarms.filter((s) => s.t < BEES.time);
  }

  // ------------------------------------------------------------------ foes
  wake(f: Foe, now = false) { if (f.state === 'home') { f.state = 'stalk'; f.st = 0; f.begin(null); } if (f.state !== 'work') return; f.state = 'notice'; f.st = now ? 0.3 : 0; f.delay = 0; f.begin('notice'); this.ev.push({ t: 'notice', id: f.id, first: now }); for (const o of this.foes) if (o.state === 'work' && !o.delay && (o.pack === f.pack || Math.hypot(o.x - f.x, o.z - f.z) < 6)) o.delay = 0.12 + Math.hypot(o.x - f.x, o.z - f.z) * 0.07; }
  /** hands out permission to attack, so a crowd presses without becoming a coin flip */
  private direct(dt: number) {
    const live = this.foes.filter((f) => f.awake && f.state !== 'notice'), h = this.hero; if (h.dead) { for (const f of live) if (f.state === 'press') { f.token = false; f.state = 'stalk'; } return; } for (const f of live) f.rest -= dt;
    const near = live.filter((f) => f.def.role !== 'harass' && f.def.role !== 'swell'), boss = live.some((f) => f.def.elite); let used = near.filter((f) => f.token).length; const max = clamp(Math.ceil(near.length * 0.6), 1, boss ? 2 : 4); if (used < max) { const c = near.filter((f) => !f.token && f.state === 'stalk' && f.rest <= 0 && Math.hypot(f.x - h.x, f.z - h.z) < 8.5).sort((a, b) => (b.def.elite ? 9 : 0) - (a.def.elite ? 9 : 0) + Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)); for (const f of c) { if (used >= max) break; f.token = true; f.state = 'press'; f.st = 0; used++; f.atkName = this.choose(f); } }
    // one stone in the air at a time is a question, three are a lottery
    let slings = live.filter((f) => f.def.role === 'harass' && f.token).length; for (const f of live) if (f.def.role === 'harass' && !f.token && f.state === 'stalk' && f.rest <= 0 && f.flee <= 0 && slings < (this.day > 1 ? 2 : 1)) { const d = Math.hypot(f.x - h.x, f.z - h.z); if (d < 12.5 && d > 3.4) { f.token = true; f.state = 'press'; f.st = 0; f.atkName = 'sling'; slings++; } }
    for (const f of live) if (f.def.role === 'swell' && !f.token && f.state === 'stalk' && f.rest <= 0) { const d = Math.hypot(f.x - h.x, f.z - h.z), r = this.nearestRemains(f); if (d < 2.9) { f.token = true; f.state = 'press'; f.st = 0; f.atkName = 'needle'; } else if (r) { f.token = true; f.state = 'press'; f.st = 0; f.atkName = 'bind'; f.target = r.id; } }
  }
  private nearestRemains(f: Foe) { let b: Remains | null = null, d: number = REMAINS.reach; for (const r of this.remains) if (r.pack === f.pack && r.t > 0.9 && !this.foes.some((o) => o !== f && o.state === 'attack' && o.target === r.id)) { const l = Math.hypot(r.x - f.x, r.z - f.z); if (l < d) { d = l; b = r; } } return b; }
  private choose(f: Foe): string {
    if (!f.def.elite) { const n = Object.keys(f.def.attacks); return n[this.rnd() < 0.68 ? 0 : 1]!; } const p = f.hp / f.max; if (f.calls === 0 && p < 0.66) { f.calls = 1; return 'call'; } if (f.calls === 1 && p < 0.33) { f.calls = 2; return 'call'; }
    f.count++; if (f.count % 3 === 0) return 'whirl'; return Math.hypot(f.x - this.hero.x, f.z - this.hero.z) > 4.4 || this.rnd() < 0.5 ? 'slam' : 'sweep';
  }
  private stepFoe(f: Foe, dt: number) {
    const h = this.hero; if (f.stop > 0) { f.stop -= dt; return; } f.st += dt; if ((f.poiseT -= dt) <= 0) f.poise = Math.min(f.def.poise, f.poise + 30 * dt); const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz) || 1, to = Math.atan2(dx, dz);
    if (f.state === 'work') { f.mt += dt; const k = Math.exp(-10 * dt); f.vx *= k; f.vz *= k; if (f.delay > 0 && (f.delay -= dt) <= 0) { f.delay = 0; this.wake(f); return; } if (!h.dead && d < (f.def.elite ? 7.5 : f.def.role === 'harass' ? 8.5 : 6.4)) this.wake(f); return; }
    if (!f.carried) { const sp = Math.hypot(f.kx, f.kz); this.knock(f, dt); const ox = f.x, oz = f.z, c = resolve(f, f.r); f.stuck = c && f.state !== 'attack' ? Math.min(1, f.stuck + dt * 4) : Math.max(0, f.stuck - dt * 0.8); if (c && !f.veer) { const t = Math.atan2(f.vx, f.vz), n = Math.atan2(f.x - ox, f.z - oz); f.veer = wrap(t - n) > 0 ? 1 : -1; } if (f.stuck <= 0) f.veer = 0; if (c && sp > 5.2 && f.alive && f.state !== 'down' && !f.def.elite) { this.slam(f, f.kx / sp, f.kz / sp, 14); return; } }
    /** walk toward a point; people who bump into something feel their way along it */
    const go = (tx: number, tz: number, v: number, acc = 14) => { let x = tx - f.x, z = tz - f.z; const l = Math.hypot(x, z), s = Math.min(v, l * 4); if (f.stuck > 0.12 && l > 0.6) { const a = Math.atan2(x, z) + f.veer * 1.15 * Math.min(1, f.stuck * 2); x = Math.sin(a) * l; z = Math.cos(a) * l; } const wx = l > 0.05 ? (x / l) * s : 0, wz = l > 0.05 ? (z / l) * s : 0; const a = Math.min(1, acc * dt / Math.max(0.01, Math.hypot(wx - f.vx, wz - f.vz))); f.vx += (wx - f.vx) * a; f.vz += (wz - f.vz) * a; }, halt = () => { const k = Math.exp(-10 * dt); f.vx *= k; f.vz *= k; }, move = () => { f.x += f.vx * dt; f.z += f.vz * dt; };
    switch (f.state) {
      case 'notice': f.mt += dt; halt(); f.face = turn(f.face, to, 4.5 * dt); if (f.st >= f.def.notice) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = this.rnd() * 0.45; if (f.def.elite) f.rest = 0.2; } break;
      case 'stalk': { f.delay -= dt; if (f.delay > 0) { halt(); break; } this.stalk(f, d, to, dt, go); move(); break; }
      case 'press': { const at = f.def.attacks[f.atkName]!; if (d <= at.from) { f.state = 'attack'; f.st = 0; f.atk = at; f.hitDone = false; f.spins = 0; f.begin(f.atkName); if (at.bind) { const r = this.remains.find((q) => q.id === f.target); if (!r) { f.token = false; f.atk = null; f.state = 'stalk'; f.begin(null); f.rest = 0.6; break; } this.ev.push({ t: 'bind', id: f.id, x: r.x, z: r.z }); } this.ev.push({ t: 'tele', id: f.id, attack: f.atkName, kind: f.kind }); break; } go(h.x, h.z, f.def.run, 20); f.face = turn(f.face, to, 8 * dt); move(); if (f.st > 5) { f.token = false; f.state = 'stalk'; f.rest = 0.5; } break; }
      case 'attack': this.stepAttack(f, dt, d, to, go, halt); break;
      case 'stagger': f.mt += f.carried ? 0 : dt; halt(); if (f.st >= 0.55) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = Math.max(f.rest, 0.1 + this.rnd() * 0.4); f.flee = f.def.shy ? 1.2 : 0; } break;
      case 'dizzy': f.mt += dt; halt(); if (f.st >= 0) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = 0.35; } break;
      case 'down': if (f.st > 1.25) { f.state = 'rise'; f.st = 0; f.fall = null; f.face = to; f.begin('rise'); } break;
      case 'rise': f.mt += dt; f.face = turn(f.face, to, 4 * dt); if (f.st >= 0.72) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = 0.3 + this.rnd() * 0.7; } break;
      case 'home': { go(f.hx, f.hz, f.def.run * 0.8); f.face = turn(f.face, Math.atan2(f.vx, f.vz), 6 * dt); move(); f.hp = Math.min(f.max, f.hp + f.max * 0.25 * dt); if (Math.hypot(f.x - f.hx, f.z - f.hz) < 0.35 || f.st > 25) { if (f.st > 25) { f.x = f.hx; f.z = f.hz; } f.state = 'work'; f.hp = f.max; f.calls = 0; f.count = 0; f.delay = 0; f.face = f.hf; f.begin('work'); } break; }
      case 'dead': if (!f.hitDone || f.atkName !== 'gone') { if (f.st >= (f.big ? (f.def.elite ? 1.5 : 0.46) : 0.95)) { f.atkName = 'gone'; f.hitDone = true; this.ev.push({ t: 'burst', id: f.id, x: f.x, z: f.z, dx: f.kx, dz: f.kz, big: f.big }); } } if (f.st > (f.big ? (f.def.elite ? 1.5 : 0.46) : 0.95) + 0.95) f.gone = true; break;
    }
  }
  /** where each kind of person wants to be when it isn't their turn */
  private stalk(f: Foe, d: number, to: number, dt: number, go: (x: number, z: number, v: number, a?: number) => void) {
    const h = this.hero, [a, b] = f.def.stand, n = this.foes.filter((o) => o.awake).length, want = a + ((f.slot * 0.37) % 1) * (b - a), away = to + Math.PI;
    if (f.def.shy) { // keep away; run if someone comes close, but not for ever
      if (d < f.def.shy && f.tired <= 0 && !h.dead) f.flee = Math.max(f.flee, 0.9); f.tired = f.flee > 0 ? f.tired : f.tired - dt; if (f.flee > 0) { f.flee -= dt; f.count += dt; const s = Math.sin(f.wob * 5) > 0 ? 0.5 : -0.5; go(f.x + Math.sin(away + s) * 5, f.z + Math.cos(away + s) * 5, f.def.run, 26); f.face = turn(f.face, Math.atan2(f.vx, f.vz), 10 * dt); if (f.count > 2.1) { f.count = 0; f.flee = 0; f.tired = 2.4; f.rest = Math.min(f.rest, 0.1); } return; }
      f.count = Math.max(0, f.count - dt * 0.5); let ang = away; if (f.def.role === 'harass') { let cx = 0, cz = 0, k = 0; for (const o of this.foes) if (o.awake && o.pack === f.pack && !o.def.shy) { cx += o.x - h.x; cz += o.z - h.z; k++; } if (k) { const back = Math.atan2(cx, cz) + Math.PI + Math.sin(f.wob) * 0.7; ang = away + clamp(wrap(back - away), -0.55, 0.55); } } else ang += Math.sin(this.time * 0.2 + f.wob) * 0.4;
      const w = d > b + 3 ? f.def.run : f.def.speed; go(h.x + Math.sin(ang) * want, h.z + Math.cos(ang) * want, h.dead ? 0 : w); f.face = turn(f.face, w > f.def.speed ? Math.atan2(f.vx, f.vz) : to, 6 * dt); return; }
    // spears stand between you and whoever is worth protecting
    let ang = away + Math.sin(this.time * 0.23 + f.wob) * 0.5 + (((f.slot * 2.4) % 6.283) - Math.PI) * 0.22 * Math.min(1, n / 6); if (f.def.role === 'reach') { const w = this.foes.find((o) => o.awake && o.pack === f.pack && o.def.role === 'swell'); if (w) { const line = Math.atan2(w.x - h.x, w.z - h.z); ang = away + clamp(wrap(line + ((f.slot % 3) - 1) * 0.42 - away), -0.7, 0.7); } }
    if (d > want + 2.5) go(h.x + Math.sin(ang) * want, h.z + Math.cos(ang) * want, f.def.run); else { const s = Math.sin(this.time * 0.4 + f.wob) > 0 ? 1 : -1, r = away + s * 0.35; go(h.x + Math.sin(r) * want, h.z + Math.cos(r) * want, h.dead ? 0 : f.def.speed); } f.face = turn(f.face, d > want + 2.5 ? Math.atan2(f.vx, f.vz) : to, 6 * dt);
  }
  private stepAttack(f: Foe, dt: number, d: number, to: number, go: (x: number, z: number, v: number, a?: number) => void, halt: () => void) {
    const h = this.hero, a = f.atk!, t0 = f.mt; f.mt += dt; const whirling = a.spin && f.mt >= a.at && f.mt < a.spin.t1; if (whirling) go(h.x, h.z, a.spin!.speed * (d < 1.4 ? 0.2 : 1), 9); else halt(); f.x += f.vx * dt; f.z += f.vz * dt; if (f.mt < a.lock && !whirling) f.face = turn(f.face, a.bind ? Math.atan2((this.remains.find((r) => r.id === f.target)?.x ?? h.x) - f.x, (this.remains.find((r) => r.id === f.target)?.z ?? h.z) - f.z) : to, 5 * dt);
    const s0 = a.at - 0.14; if (a.slide && f.mt >= s0 && t0 < a.at) { const k = Math.min(a.slide, Math.max(0, d - 1.15 - (f.r - 0.4))) * (dt / 0.14); this.slideFoe(f, Math.sin(f.face) * k, Math.cos(f.face) * k); }
    if (a.spin) { while (f.mt >= a.at + f.spins * a.spin.every && f.mt < a.spin.t1) { f.spins++; const hit = d < a.range + h.r * 0.5 && this.hurt(a.dmg * (0.94 + this.rnd() * 0.12), Math.sin(to), Math.cos(to), a.heavy, f); this.ev.push({ t: 'foeSwing', id: f.id, attack: f.atkName, x: f.x, z: f.z, hit }); for (const b of this.things) if (b.state === 'rest' && Math.hypot(b.x - f.x, b.z - f.z) < a.range) this.kick(b, b.x - f.x, b.z - f.z, 9.5, false); if ((f.state as FoeState) !== 'attack') return; } if (f.mt >= a.spin.t1) f.hitDone = true; }
    else if (!f.hitDone && f.mt >= a.at) {
      f.hitDone = true; if (a.shot) { const l = d || 1, sp = a.shot; this.shots.push({ id: ++this.ids, kind: 'stone', x: f.x + Math.sin(f.face) * 0.5, z: f.z + Math.cos(f.face) * 0.5, px: f.x, pz: f.z, vx: Math.sin(f.face) * sp, vz: Math.cos(f.face) * sp, t: 0, life: (a.range + 1) / sp, mine: false, by: f.id, dmg: a.dmg, hits: new Set(), left: 1, aim: 0, pitch: 0 }); this.ev.push({ t: 'throw', id: f.id, x: f.x, z: f.z }); void l; }
      else if (a.bind) { const k = this.remains.findIndex((r) => r.id === f.target); if (k >= 0) { const r = this.remains.splice(k, 1)[0]!, n = this.add(r.kind, r.x, r.z, r.pack, this.foes.length); n.poor = true; n.hp = Math.round(n.max * REMAINS.hp); n.hx = r.hx; n.hz = r.hz; n.hf = r.hf; n.state = 'rise'; n.st = -0.25; n.face = Math.atan2(h.x - n.x, h.z - n.z); n.begin('rise'); n.keep(); this.ev.push({ t: 'bound', id: n.id, x: n.x, z: n.z }); } }
      else if (a.call) { this.ev.push({ t: 'call', id: f.id }); for (let i = 0; i < a.call; i++) { const side = i % 2 ? 1 : -1, p = { x: clamp(f.x + side * (9 + i), -55, 59), z: f.z + 9 + i * 1.2 }, n = this.add('harvester', p.x, p.z, f.pack, 3 + i); n.calls = -1; n.poor = true; n.state = 'stalk'; n.begin(null); n.delay = 0.3 + i * 0.35; n.face = Math.atan2(h.x - n.x, h.z - n.z); n.keep(); this.ev.push({ t: 'come', id: n.id, x: n.x, z: n.z }); } }
      else { const hit = this.inside(f, a) && this.hurt(a.dmg * (0.94 + this.rnd() * 0.12), Math.sin(to), Math.cos(to), a.heavy, f); this.ev.push({ t: 'foeSwing', id: f.id, attack: f.atkName, x: f.x, z: f.z, hit }); if (f.def.elite) for (const b of this.things) if (b.state === 'rest') { const x = b.x - f.x, z = b.z - f.z, l = Math.hypot(x, z); if (l < a.range + 0.3 && Math.abs(inArc(x, z, f.face)) < (a.arc ? (a.arc / 2) * D : 0.35)) this.kick(b, x, z, 12, false); } if ((f.state as FoeState) !== 'attack') return; }
    }
    if (f.mt >= a.dur) { f.token = false; f.atk = null; f.target = 0; f.rest = f.def.rest[0] + this.rnd() * (f.def.rest[1] - f.def.rest[0]); if (a.spin) { this.daze(f, DIZZY.whirl, false); return; } f.state = 'stalk'; f.st = 0; f.begin(null); }
  }
  private slideFoe(f: Foe, dx: number, dz: number) { f.x += dx; f.z += dz; const h = this.hero, x = f.x - h.x, z = f.z - h.z, l = Math.hypot(x, z), m = f.r + h.r + 0.1; if (l < m && l > 1e-4) { f.x = h.x + (x / l) * m; f.z = h.z + (z / l) * m; } resolve(f, f.r); }
  /** is the hero inside this attack right now */
  inside(f: Foe, a: FoeAttack) { const h = this.hero, dx = h.x - f.x, dz = h.z - f.z, s = Math.sin(f.face), c = Math.cos(f.face), fw = dx * s + dz * c, sd = dx * c - dz * s; if (a.arc) return Math.hypot(dx, dz) < a.range + h.r * 0.5 && Math.abs(Math.atan2(sd, fw)) < (a.arc / 2) * D + 0.1; return fw > -0.2 && fw < a.range + h.r * 0.5 && Math.abs(sd) < a.width! / 2 + h.r * 0.6; }
  /** nobody stands inside anybody else */
  private crowd() {
    const F = this.foes, h = this.hero; for (let i = 0; i < F.length; i++) { const a = F[i]!; if (!a.alive || a.state === 'down' || a.carried || a.state === 'work') continue; for (let j = 0; j < F.length; j++) { if (j === i) continue; const b = F[j]!; if (!b.alive || b.state === 'down' || b.carried || (j < i && b.state !== 'work')) continue; const dx = b.x - a.x, dz = b.z - a.z, m = a.r + b.r + 0.32, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2), p = (m - d) * 0.06; a.x -= (dx / d) * p; a.z -= (dz / d) * p; if (b.state !== 'work') { b.x += (dx / d) * p; b.z += (dz / d) * p; } } }
      if (!h.dead && !h.move?.startsWith('dash') && h.move !== 'judgement' && h.move !== 'rush' && h.move !== 'headsman') { const dx = a.x - h.x, dz = a.z - h.z, m = a.r + h.r, d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { const p = m - d, w = a.def.elite ? 0.1 : 0.6; a.x += (dx / d) * p * w; a.z += (dz / d) * p * w; h.x -= (dx / d) * p * (1 - w); h.z -= (dz / d) * p * (1 - w); } } }
  }
}
export { FOES, type Key };
