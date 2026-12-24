/** The rules of a field fight. Fixed steps, no graphics, same input gives the same fight. */
import { BANNER, CHAIN, CHARGE, FOES, HERO, JUDGE, MOVES, RUSH, WAVES, type FoeAttack, type FoeDef, type Force, type Hit, type HeroMove } from '../content/moves';
import { resolve, roadX } from './field';
import { clamp, rng, ss, turn, wrap, type Rng } from './math';

export const STEP = 1 / 120;
const D = Math.PI / 180;
export type Input = { mx: number; mz: number; ax: number; az: number; light: boolean; heavy: boolean; press: Partial<Record<'light' | 'heavy' | 'dash' | 'q' | 'e' | 'r' | 'flask', boolean>> };
export type Fall = { push: [number, number, number]; height: number; spin: number; id: number };
export type Ev =
  | { t: 'swing'; move: string; charge: number } | { t: 'hit'; id: number; x: number; z: number; dx: number; dz: number; force: Force; dmg: number; back: boolean; move: string; kill: boolean; order: number; side: number } | { t: 'land'; move: string; x: number; z: number; charge: number }
  | { t: 'hurt'; dmg: number; dx: number; dz: number; heavy: boolean } | { t: 'block'; dx: number; dz: number; perfect: boolean; x: number; z: number } | { t: 'dash'; x: number; z: number; dx: number; dz: number } | { t: 'slam'; id: number; x: number; z: number } | { t: 'tele'; id: number; attack: string; kind: Foe['kind'] } | { t: 'foeSwing'; id: number; attack: string; x: number; z: number; hit: boolean }
  | { t: 'notice'; id: number; first: boolean } | { t: 'charged' } | { t: 'dead' } | { t: 'rise' } | { t: 'burst'; id: number; x: number; z: number; dx: number; dz: number; big: boolean } | { t: 'ko'; id: number; x: number; z: number } | { t: 'wave'; n: number } | { t: 'cleared'; n: number } | { t: 'denied'; key: 'q' | 'e' | 'r' | 'flask' | 'dash' } | { t: 'heal' } | { t: 'rush' } | { t: 'banner'; x: number; z: number };

export class Body {
  x = 0; z = 0; vx = 0; vz = 0; kx = 0; kz = 0; face = 0; hp = 1; max = 1; move: string | null = null; mt = 0; seq = 0; stop = 0; r = 0.4; fall: Fall | null = null; px = 0; pz = 0; pf = 0; pt = 0;
  constructor(public id: number) {}
  begin(m: string | null) { this.move = m; this.mt = 0; this.pt = 0; this.seq++; }
  keep() { this.px = this.x; this.pz = this.z; this.pf = this.face; this.pt = this.mt; }
}
export class Hero extends Body {
  guard = 0; dashes = HERO.dash.charges; refill = 0; safe = 0; charge = 0; braceT = 0; flasks = HERO.flask.charges; flaskPart = 0; heal = 0; cd = { q: 0, e: 0, r: 0 }; chain = 0; chainT = 9; aimT = 9; aim = 0; slide = 0; dir: [number, number] = [0, 1]; done = new Set<number>(); landed = false; dead = false; deadT = 0; rushT = 0; full = false; lastHit = 9;
}
export type FoeState = 'work' | 'notice' | 'stalk' | 'press' | 'attack' | 'stagger' | 'down' | 'rise' | 'dead';
export class Foe extends Body {
  state: FoeState = 'work'; st = 0; poise = 0; poiseT = 0; token = false; rest = 0; slot = 0; atk: FoeAttack | null = null; atkName = ''; hitDone = false; tx = 0; tz = 0; def: FoeDef; delay = 0; carried = false; gone = false; big = false; hx = 0; hz = 0; wob = 0;
  constructor(id: number, public kind: 'harvester' | 'levy') { super(id); this.def = FOES[kind]; this.hp = this.max = this.def.hp; this.poise = this.def.poise; this.r = this.def.r; }
  get alive() { return this.state !== 'dead'; }
}
const inArc = (dx: number, dz: number, face: number) => wrap(Math.atan2(dx, dz) - face);

export class Fight {
  hero = new Hero(0); foes: Foe[] = []; ev: Ev[] = []; time = 0; wave = 0; calm = 0; kills = 0; banner: { x: number; z: number; t: number } | null = null; private rnd: Rng; private ids = 1; private buf: { k: string; t: number } | null = null; private order = 0; private onward = false; auto = true; /** hit-stop strength, a player setting */ feel = 1;
  constructor(seed = 1) { this.rnd = rng(seed); const h = this.hero; h.hp = h.max = HERO.hp; h.r = HERO.r; h.x = -1.5; h.z = 4; h.face = Math.PI * 0.8; h.keep(); this.spawn(0, true); }

  spawn(n: number, working = false) {
    this.wave = n; const w = WAVES[Math.min(n, WAVES.length - 1)]!, extra = Math.max(0, n - WAVES.length + 1); const list = [...Array<'harvester'>(w.harvester + extra).fill('harvester'), ...Array<'levy'>(w.levy + (extra >> 1)).fill('levy')].slice(0, 20);
    list.forEach((k, i) => {
      const f = new Foe(this.ids++, k); if (working) { f.x = 11.6 + (i % 2) * 0.5; f.z = -4.4 + i * 2.05; f.face = Math.PI * 0.5; } else {
        const g = k === 'harvester' && w.from.includes('barley') ? 'barley' : w.from[i % w.from.length]!; if (g === 'barley') { f.x = 21.5 + this.rnd() * 3; f.z = -8.5 + ((i * 1.9) % 14); f.face = -Math.PI / 2; } else if (g === 'gate') { f.x = roadX(-18) + ((i % 3) - 1) * 1.1; f.z = -18.3 - Math.floor(i / 3) * 0.2 + (i % 2) * 0.9; } else { f.x = roadX(18) + ((i % 3) - 1) * 1.2; f.z = 18.6 - (i % 2) * 0.9; f.face = Math.PI; }
        f.state = 'stalk'; f.delay = this.rnd() * 0.5; } f.slot = i; f.hx = f.x; f.hz = f.z; f.rest = 0.4 + this.rnd() * 1.4; f.wob = this.rnd() * 6; if (f.state === 'work') { f.begin('work'); } f.keep(); this.foes.push(f);
    }); this.ev.push({ t: 'wave', n });
  }

  step(i: Input) {
    const dt = STEP; this.time += dt; this.hero.keep(); for (const f of this.foes) f.keep(); for (const k of ['flask', 'light', 'heavy', 'q', 'e', 'r', 'dash'] as const) if (i.press[k]) this.buf = { k, t: 0.15 }; if (this.buf && (this.buf.t -= dt) <= 0) this.buf = null;
    this.stepHero(i, dt); this.direct(dt); for (const f of this.foes) this.stepFoe(f, dt); this.crowd(); this.foes = this.foes.filter((f) => !f.gone); if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    if (this.auto && !this.hero.dead && !this.foes.some((f) => f.alive)) { if (!this.onward) { this.onward = true; this.calm = 4.2; this.ev.push({ t: 'cleared', n: this.wave }); } else if ((this.calm -= dt) <= 0) { this.onward = false; this.spawn(this.wave + 1); } }
  }
  restart() { const h = this.hero; h.dead = false; h.fall = null; h.hp = h.max; h.guard = 0; h.flasks = HERO.flask.charges; h.begin(null); h.chain = 0; this.foes = []; this.onward = false; this.spawn(this.wave); this.ev.push({ t: 'rise' }); }

  // ------------------------------------------------------------------ hero
  private take(...k: string[]) { if (this.buf && k.includes(this.buf.k)) { const r = this.buf.k; this.buf = null; return r; } return null; }
  private stepHero(i: Input, dt: number) {
    const h = this.hero; if (h.stop > 0) { h.stop -= dt; return; } if (h.dead) { h.deadT += dt; this.knock(h, dt); return; }
    h.aim = Math.atan2(i.ax - h.x, i.az - h.z); h.safe -= dt; h.aimT += dt; h.chainT += dt; h.lastHit += dt; for (const k of ['q', 'e', 'r'] as const) h.cd[k] = Math.max(0, h.cd[k] - dt); if (h.dashes < HERO.dash.charges && (h.refill += dt) >= HERO.dash.refill) { h.refill = 0; h.dashes++; }
    if (h.heal > 0) { const k = Math.min(h.heal, dt * h.max * HERO.flask.heal * 1.6); h.heal -= k; h.hp = Math.min(h.max, h.hp + k); } if (this.banner && Math.hypot(h.x - this.banner.x, h.z - this.banner.z) < BANNER.radius) h.guard = Math.min(HERO.guard.max, h.guard + HERO.guard.banner * dt);
    const wish = Math.hypot(i.mx, i.mz), m = h.move, def = m ? MOVES[m] : undefined, moving = wish > 0.1;
    if (this.canDash(h, m) && this.take('dash')) { if (h.dashes > 0) { this.dash(i, moving); return; } this.ev.push({ t: 'denied', key: 'dash' }); }
    if (m?.startsWith('dash')) this.stepDash(dt); else if (m === 'rush') this.stepRush(i, dt); else if (def) this.stepMove(def, i, dt, moving); else this.free(i, dt, moving);
    this.knock(h, dt); resolve(h, h.r);
  }
  private canDash(h: Hero, m: string | null) { if (m?.startsWith('dash')) return h.mt > HERO.dash.time * 0.9; if (m === 'judgement') return h.mt < 0.12 || h.mt > 0.8; if (m === 'heavy') return h.mt <= CHARGE.at + 1e-6 || h.mt > 0.4; return true; }
  private walk(i: Input, dt: number, k: number) { const h = this.hero, w = Math.hypot(i.mx, i.mz) || 1, tx = (i.mx / Math.max(1, w)) * HERO.speed * k, tz = (i.mz / Math.max(1, w)) * HERO.speed * k, dx = tx - h.vx, dz = tz - h.vz, l = Math.hypot(dx, dz), a = (Math.hypot(tx, tz) > 0.1 ? HERO.accel : HERO.brake) * dt; if (l <= a) { h.vx = tx; h.vz = tz; } else { h.vx += (dx / l) * a; h.vz += (dz / l) * a; } h.x += h.vx * dt; h.z += h.vz * dt; }
  private free(i: Input, dt: number, moving: boolean) {
    const h = this.hero; if (this.act(i)) return; this.walk(i, dt, 1); h.mt += dt; if (h.aimT < 0.55) h.face = turn(h.face, h.aim, 13 * dt); else if (moving) h.face = turn(h.face, Math.atan2(i.mx, i.mz), HERO.turn * dt); else if (Math.abs(wrap(h.aim - h.face)) > 0.75) h.face = turn(h.face, h.aim, 9 * dt);
  }
  /** start whatever was asked for; returns true if something began */
  private act(i: Input): boolean {
    const h = this.hero; /* a button that is still held counts, whatever the hero was busy with when it went down */ if (!this.buf && (i.heavy || i.light)) this.buf = { k: i.heavy ? 'heavy' : 'light', t: STEP * 2 }; const k = this.take('light', 'heavy', 'q', 'e', 'r', 'flask'); if (!k) return false; const deny = (key: 'q' | 'e' | 'r' | 'flask') => { this.ev.push({ t: 'denied', key }); return false; };
    if (k === 'light') { const step = h.chainT < 0.42 ? h.chain : 0; this.start(CHAIN[step]!, i); h.chain = (step + 1) % 4; return true; } if (k === 'heavy') { h.charge = 0; h.braceT = 0; h.full = false; this.start('heavy', i); return true; }
    if (k === 'q') { if (h.cd.q > 0) return deny('q'); h.cd.q = RUSH.cooldown; this.start('rush', i); h.face = h.aim; h.rushT = 0; this.ev.push({ t: 'rush' }); return true; } if (k === 'e') { if (h.cd.e > 0 || h.guard < BANNER.cost) return deny('e'); h.cd.e = BANNER.cooldown; h.guard -= BANNER.cost; this.start('banner', i); return true; }
    if (k === 'r') { if (h.cd.r > 0 || h.guard < JUDGE.min) return deny('r'); h.cd.r = JUDGE.cooldown; h.charge = h.guard; h.guard = 0; this.start('judgement', i); h.safe = 0.6; return true; } if (h.flasks < 1 || h.hp >= h.max || h.heal > 0) return deny('flask'); h.flasks--; this.start('drink', i); return true;
  }
  private start(m: string, i: Input) {
    const h = this.hero; h.begin(m); h.done.clear(); h.landed = false; h.aimT = 0; h.slide = 0; const d = MOVES[m]; this.order = 0; void i; if (!d) return; const want = d.slide[2]; h.slide = want;
    if (d.assist > 0) { const r = d.hits[0]!.range; let best: Foe | null = null, bs = 1e9; for (const f of this.foes) if (f.alive) { const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz), a = Math.abs(inArc(dx, dz, h.aim)); if (l < r + d.assist && a < 0.75) { const s = l + a * 2.2; if (s < bs) { bs = s; best = f; } } } if (best) { const l = Math.hypot(best.x - h.x, best.z - h.z); h.slide = clamp(l - r * 0.62, 0.04, want + d.assist * 0.75); h.aim = Math.atan2(best.x - h.x, best.z - h.z) * 0.0 + h.aim; } }
    this.ev.push({ t: 'swing', move: m, charge: 0 });
  }
  private stepMove(d: HeroMove, i: Input, dt: number, moving: boolean) {
    const h = this.hero, m = h.move!; let k = dt;
    if (m === 'heavy' && !h.landed) { if (h.mt < CHARGE.at) h.braceT += dt; if (h.mt + dt >= CHARGE.at && h.mt <= CHARGE.at + 1e-6 && (i.heavy || h.braceT < CHARGE.at)) { h.mt = CHARGE.at; h.braceT += dt; h.charge = Math.min(1, h.charge + dt / CHARGE.full); h.aimT = 0; h.face = turn(h.face, h.aim, 9 * dt); if (h.charge >= 1 && !h.full) { h.full = true; this.ev.push({ t: 'charged' }); } if (i.heavy) return; } }
    const t = h.mt; if (t < d.lock) h.face = turn(h.face, h.aim, 24 * dt); if (m === 'drink') { this.walk(i, dt, 0.55); if (moving) h.face = turn(h.face, Math.atan2(i.mx, i.mz), 10 * dt); if (t < 0.45 && t + dt >= 0.45) { h.heal = h.max * HERO.flask.heal; this.ev.push({ t: 'heal' }); } } else { const f = Math.exp(-16 * dt); h.vx *= f; h.vz *= f; h.x += h.vx * dt; h.z += h.vz * dt; }
    const [s0, s1] = d.slide; if (s1 > s0 && t >= s0 && t < s1) { const u = (q: number) => ss(-0.25, 1, (q - s0) / (s1 - s0)), a = (u(Math.min(s1, t + dt)) - u(t)) * h.slide / (1 - u(s0)); this.advance(h, Math.sin(h.face) * a, Math.cos(h.face) * a, m === 'judgement'); }
    h.mt += k; for (const x of d.hits) if (h.mt >= x.t0 && t < x.t1 + dt) this.sweep(d, x, m); if (!h.landed && d.hits[0] && h.mt >= d.hits[0].t0) { h.landed = true; const q = m === 'heavy' ? h.charge : m === 'judgement' ? h.charge / 100 : 0; if (m === 'banner') { const bx = h.x + Math.sin(h.face + 0.3) * 0.75, bz = h.z + Math.cos(h.face + 0.3) * 0.75; this.banner = { x: bx, z: bz, t: BANNER.time }; this.ev.push({ t: 'banner', x: bx, z: bz }); } this.ev.push({ t: 'land', move: m, x: h.x, z: h.z, charge: q }); }
    h.aimT = 0; if (h.mt >= d.next) { h.chainT = 0; if (this.act(i)) return; } if (d.walk > 0 && h.mt >= d.walk && moving) { h.begin(null); return; } if (h.mt >= d.dur) h.begin(null); void k;
  }
  /** move without walking through people or walls */
  private advance(b: Body, dx: number, dz: number, over = false) { b.x += dx; b.z += dz; resolve(b, b.r); if (over) return; for (const f of this.foes) if (f.alive && f.state !== 'down' && f !== b) { const x = b.x - f.x, z = b.z - f.z, l = Math.hypot(x, z), m = b.r + f.r + 0.12; if (l < m && l > 1e-4) { b.x = f.x + (x / l) * m; b.z = f.z + (z / l) * m; } } }
  private sweep(_d: HeroMove, x: Hit, m: string) {
    const h = this.hero, q = m === 'heavy' ? h.charge : 0, range = x.range + q * CHARGE.range, u = clamp((h.mt - x.t0) / Math.max(1e-6, x.t1 - x.t0)), cur = (x.from + (x.to - x.from) * u) * D, dir = Math.sign(x.to - x.from), whole = Math.abs(x.to - x.from) >= 359; let hit = 0;
    for (const f of this.foes) {
      if (!f.alive || h.done.has(f.id)) continue; const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz); let ok = l < range + f.r; if (ok && !whole) { const a = inArc(dx, dz, h.face), pad = Math.atan2(f.r, Math.max(l, 0.5)) + 0.06, lo = Math.min(x.from, x.to) * D - pad, hi = Math.max(x.from, x.to) * D + pad; ok = a > lo && a < hi && (x.t1 - x.t0 < 0.02 || (a - cur) * dir < pad); if (l < 0.75 && Math.abs(a) < 2.4) ok = true; }
      if (!ok && x.ring) { const cx = h.x + Math.sin(h.face) * (x.range - 0.9), cz = h.z + Math.cos(h.face) * (x.range - 0.9); ok = Math.hypot(f.x - cx, f.z - cz) < x.ring + f.r; } if (!ok) continue;
      h.done.add(f.id); let dmg = x.dmg * (1 + q * (CHARGE.dmg - 1)); if (m === 'judgement') dmg += h.charge * JUDGE.perGuard; const away = Math.atan2(dx, dz), side = whole || x.t1 - x.t0 < 0.02 ? 0 : dir * 0.5; const kx = Math.sin(away + side), kz = Math.cos(away + side); this.strike(f, dmg, x, kx, kz, m, (x.knock * (1 + q * (CHARGE.knock - 1))) * (whole ? clamp(1.25 - l / (range * 1.6), 0.6, 1.2) : 1), side); hit++;
    }
    if (hit) { const s = x.stop + q * CHARGE.stop; h.stop = Math.max(h.stop, s * this.feel); h.guard = Math.min(HERO.guard.max, h.guard + HERO.guard.dealt * hit); }
  }
  private strike(f: Foe, dmg: number, x: Hit, kx: number, kz: number, m: string, knock: number, side: number) {
    const h = this.hero, back = Math.abs(inArc(h.x - f.x, h.z - f.z, f.face)) > 1.9 && f.state !== 'work'; if (back) dmg *= 1.25; if (f.state === 'down') dmg *= 0.75; dmg *= 0.92 + this.rnd() * 0.16; f.hp -= dmg; f.stop = x.stop * this.feel + this.order * 0.008; const kill = f.hp <= 0; this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: kx, dz: kz, force: x.force, dmg: Math.round(dmg), back, move: m, kill, order: this.order++, side });
    this.wake(f, true); f.kx += kx * knock; f.kz += kz * knock; const push: [number, number, number] = [kx * knock * 0.75, x.lift + (kill ? 0.9 : 0), kz * knock * 0.75]; const set = f.state === 'attack' && f.mt > f.atk!.lock - 0.12; f.poise -= x.poise * (set ? 0.45 : 1); f.poiseT = 1.6; // someone already swinging is hard to stop
    if (kill) { this.kill(f, push, x.force === 'heavy' && f.hp < -f.max * 0.3); return; } if (f.state === 'down') { f.st = Math.min(f.st, 0.35); f.fall = { push, height: 0.5, spin: 2, id: ++this.ids }; return; }
    if (x.force === 'heavy' || f.poise < -f.def.poise * 2) this.drop(f, push); else if (x.force === 'medium' || f.poise <= 0) this.stagger(f);
  }
  private free_(f: Foe) { f.token = false; f.atk = null; f.carried = false; }
  private stagger(f: Foe) { this.free_(f); f.state = 'stagger'; f.st = 0; f.poise = f.def.poise; f.begin('stagger'); f.vx = f.vz = 0; }
  private drop(f: Foe, push: [number, number, number]) { this.free_(f); f.state = 'down'; f.st = 0; f.poise = f.def.poise; f.begin(null); f.vx = f.vz = 0; f.fall = { push, height: 0.62 + this.rnd() * 0.25, spin: (this.rnd() - 0.5) * 7, id: ++this.ids }; }
  private kill(f: Foe, push: [number, number, number], big: boolean) {
    this.free_(f); f.state = 'dead'; f.st = 0; f.big = big; f.begin(null); f.fall = { push: big ? [push[0] * 1.25, push[1] + 1.2, push[2] * 1.25] : push, height: 0.55 + this.rnd() * 0.35, spin: (this.rnd() - 0.5) * 8, id: ++this.ids }; this.kills++; const h = this.hero; if (h.flasks < HERO.flask.charges && (h.flaskPart += HERO.flask.perKill) >= 1) { h.flaskPart = 0; h.flasks++; }
  }
  private dash(i: Input, moving: boolean) {
    const h = this.hero, a = moving ? Math.atan2(i.mx, i.mz) : h.aim, rel = wrap(a - h.face), fighting = h.aimT < 0.9; h.dashes--; if (h.dashes === HERO.dash.charges - 1) h.refill = 0; h.dir = [Math.sin(a), Math.cos(a)]; h.safe = HERO.dash.safe; h.vx = h.vz = h.kx = h.kz = 0; h.charge = 0;
    let m = 'dashF'; if (fighting && Math.abs(rel) > 2.25) m = 'dashB'; else if (fighting && Math.abs(rel) > 0.8) m = rel > 0 ? 'dashL' : 'dashR'; else h.face = a; h.begin(m); this.ev.push({ t: 'dash', x: h.x, z: h.z, dx: h.dir[0], dz: h.dir[1] });
  }
  private stepDash(dt: number) {
    const h = this.hero, T = HERO.dash.time, u = (q: number) => 1 - (1 - clamp(q / T)) ** 1.7, a = (u(h.mt + dt) - u(h.mt)) * HERO.dash.dist; h.x += h.dir[0] * a; h.z += h.dir[1] * a; h.mt += dt; h.vx = h.dir[0] * (a / dt) * 0.6; h.vz = h.dir[1] * (a / dt) * 0.6; if (h.mt < T) return; if (this.buf?.k === 'light') { this.buf = null; h.chain = 3; this.start('chain3', null as any); return; }
    h.vx = h.dir[0] * HERO.speed * 0.8; h.vz = h.dir[1] * HERO.speed * 0.8; const p = this.buf; h.aimT = Math.min(h.aimT, 5); h.begin(null); this.buf = p;
  }
  private stepRush(i: Input, dt: number) {
    const h = this.hero; h.mt += dt; h.aimT = 0; h.face = turn(h.face, h.aim, (h.mt < RUSH.gather ? 20 : 2.4) * dt); if (h.mt < RUSH.gather) return; h.rushT += dt; const v = RUSH.speed * ss(-0.03, 0.06, h.rushT), fx = Math.sin(h.face), fz = Math.cos(h.face); h.vx = fx * v; h.vz = fz * v; h.x += h.vx * dt; h.z += h.vz * dt; let wall = resolve(h, h.r);
    for (const f of this.foes) if (f.alive && f.state !== 'down') { const dx = f.x - h.x, dz = f.z - h.z, l = Math.hypot(dx, dz); if (l < RUSH.reach && dx * fx + dz * fz > -0.2) { if (!f.carried) { f.carried = true; this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: fx, dz: fz, force: 'medium', dmg: 12, back: false, move: 'rush', kill: false, order: 0, side: 0 }); f.hp = Math.max(1, f.hp - 12); this.wake(f, true); this.stagger(f); f.carried = true; h.stop = 0.02 * this.feel; } } if (f.carried) { const side = (f.x - h.x) * fz - (f.z - h.z) * fx, k = clamp(side, -0.7, 0.7); const x = h.x + fx * 1.05 + fz * k, z = h.z + fz * 1.05 - fx * k; f.x += (x - f.x) * 0.3; f.z += (z - f.z) * 0.3; f.mt = Math.min(f.mt, 0.16); const c = { x: f.x, z: f.z }; if (resolve(c, f.r)) { f.x = c.x; f.z = c.z; f.carried = false; this.slam(f, fx, fz, RUSH.slam); wall = true; } } }
    if (h.rushT >= RUSH.time || (wall && h.rushT > 0.06) || (h.rushT > 0.12 && this.buf?.k === 'light')) { if (this.buf?.k === 'light') this.buf = null; h.vx *= 0.2; h.vz *= 0.2; for (const f of this.foes) f.carried = false; this.start('rushEnd', i); }
  }
  private slam(f: Foe, dx: number, dz: number, dmg: number) { f.hp -= dmg; this.ev.push({ t: 'slam', id: f.id, x: f.x, z: f.z }); this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: -dx, dz: -dz, force: 'medium', dmg, back: false, move: 'slam', kill: f.hp <= 0, order: 0, side: 0 }); f.kx = -dx * 1.5; f.kz = -dz * 1.5; const push: [number, number, number] = [-dx * 1.6, 1.4, -dz * 1.6]; if (f.hp <= 0) this.kill(f, push, false); else this.drop(f, push); }
  private knock(b: Body, dt: number) { const k = Math.exp(-6.5 * dt); b.x += b.kx * dt; b.z += b.kz * dt; b.kx *= k; b.kz *= k; }

  hurt(dmg: number, dx: number, dz: number, heavy: boolean, by: Foe) {
    const h = this.hero; if (h.dead || h.safe > 0) return false; const front = Math.abs(inArc(-dx, -dz, h.face)) < HERO.brace.arc * D, brace = h.move === 'heavy' && h.mt <= CHARGE.at + 1e-6;
    if (brace && front) { const perfect = h.braceT < HERO.brace.perfect; this.ev.push({ t: 'block', dx, dz, perfect, x: h.x - dx * 0.55, z: h.z - dz * 0.55 }); h.guard = Math.min(100, h.guard + (perfect ? HERO.guard.perfect : HERO.guard.blocked)); h.charge = perfect ? 1 : Math.min(1, h.charge + HERO.brace.charge); h.stop = by.stop = (perfect ? 0.1 : 0.045) * this.feel; h.kx += dx * (perfect ? 0.6 : 2.4); h.kz += dz * (perfect ? 0.6 : 2.4); if (perfect) { by.kx -= dx * 5; by.kz -= dz * 5; this.stagger(by); by.st = -0.5; return true; } h.hp -= dmg * (1 - HERO.brace.soak); }
    else { if (this.banner && Math.hypot(h.x - this.banner.x, h.z - this.banner.z) < BANNER.radius) dmg *= 1 - BANNER.shield; if (h.move === 'rush' || h.move === 'judgement') dmg *= 0.4; h.hp -= dmg; h.guard = Math.min(100, h.guard + HERO.guard.taken); h.lastHit = 0; h.stop = by.stop = (heavy ? 0.075 : 0.04) * this.feel; h.kx += dx * (heavy ? 5 : 2.6); h.kz += dz * (heavy ? 5 : 2.6); this.ev.push({ t: 'hurt', dmg: Math.round(dmg), dx, dz, heavy }); if (heavy && h.move !== 'judgement' && h.move !== 'rush') { h.begin('stagger'); MOVES.stagger ??= { dur: 0.52, next: 0.4, walk: 0.38, lock: 0, slide: [0, 0, 0], assist: 0, hits: [] }; } }
    if (h.hp <= 0) { h.hp = 0; h.dead = true; h.deadT = 0; h.vx = h.vz = 0; h.begin(null); h.fall = { push: [dx * 3.4, 1.6, dz * 3.4], height: 0.7, spin: 2, id: ++this.ids }; this.ev.push({ t: 'dead' }); } return true;
  }

  // ------------------------------------------------------------------ foes
  wake(f: Foe, now = false) { if (f.state !== 'work') return; f.state = 'notice'; f.st = now ? 0.3 : 0; f.delay = 0; f.begin('notice'); this.ev.push({ t: 'notice', id: f.id, first: now }); for (const o of this.foes) if (o.state === 'work' && !o.delay) o.delay = 0.12 + Math.hypot(o.x - f.x, o.z - f.z) * 0.07; }
  /** hands out permission to attack, so a crowd presses without becoming a coin flip */
  private direct(dt: number) {
    const live = this.foes.filter((f) => f.alive && f.state !== 'work' && f.state !== 'notice'); let used = live.filter((f) => f.token).length; const max = clamp(Math.ceil(live.length / 2), 1, 4), h = this.hero; if (h.dead) { for (const f of live) if (f.state === 'press') { f.token = false; f.state = 'stalk'; } return; }
    for (const f of live) f.rest -= dt; if (used < max) { const c = live.filter((f) => !f.token && f.state === 'stalk' && f.rest <= 0 && Math.hypot(f.x - h.x, f.z - h.z) < 8.5).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)); for (const f of c) { if (used >= max) break; f.token = true; f.state = 'press'; f.st = 0; used++; const names = Object.keys(f.def.attacks); f.atkName = names[this.rnd() < 0.68 ? 0 : 1]!; } }
  }
  private stepFoe(f: Foe, dt: number) {
    const h = this.hero; if (f.stop > 0) { f.stop -= dt; return; } f.st += dt; if ((f.poiseT -= dt) <= 0) f.poise = Math.min(f.def.poise, f.poise + 30 * dt); const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz) || 1, to = Math.atan2(dx, dz); if (!f.carried) { const sp = Math.hypot(f.kx, f.kz), ox = f.x, oz = f.z; this.knock(f, dt); void ox; void oz; const c = resolve(f, f.r); if (c && sp > 5.2 && f.alive && f.state !== 'down') { this.slam(f, f.kx / sp, f.kz / sp, 14); return; } }
    const go = (tx: number, tz: number, v: number, acc = 14) => { const x = tx - f.x, z = tz - f.z, l = Math.hypot(x, z), s = Math.min(v, l * 4); const wx = l > 0.05 ? (x / l) * s : 0, wz = l > 0.05 ? (z / l) * s : 0; const a = Math.min(1, acc * dt / Math.max(0.01, Math.hypot(wx - f.vx, wz - f.vz))); f.vx += (wx - f.vx) * a; f.vz += (wz - f.vz) * a; }, halt = () => { const k = Math.exp(-10 * dt); f.vx *= k; f.vz *= k; };
    switch (f.state) {
      case 'work': f.mt = this.time % 2.2; halt(); if (f.delay > 0 && (f.delay -= dt) <= 0) { this.wake(f); break; } if (!h.dead && d < 6.4) this.wake(f); return;
      case 'notice': f.mt += dt; halt(); f.face = turn(f.face, to, 4.5 * dt); if (f.st >= f.def.notice) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = this.rnd() * 0.45; } break;
      case 'stalk': { f.delay -= dt; if (f.delay > 0) { halt(); break; } const [a, b] = f.def.stand, n = this.foes.length, ang = to + Math.PI + Math.sin(this.time * 0.23 + f.wob) * 0.5 + ((f.slot * 2.4) % 6.283 - Math.PI) * 0.22 * Math.min(1, n / 6), want = a + ((f.slot * 0.37) % 1) * (b - a); if (d > want + 2.5) go(h.x + Math.sin(ang) * want, h.z + Math.cos(ang) * want, f.def.run); else { const s = Math.sin(this.time * 0.4 + f.wob) > 0 ? 1 : -1, r = Math.atan2(-dx, -dz) + s * 0.35; go(h.x + Math.sin(r) * want, h.z + Math.cos(r) * want, h.dead ? 0 : f.def.speed); } f.face = turn(f.face, d > want + 2.5 ? Math.atan2(f.vx, f.vz) : to, 6 * dt); f.x += f.vx * dt; f.z += f.vz * dt; break; }
      case 'press': { const at = f.def.attacks[f.atkName]!; if (d <= at.from) { f.state = 'attack'; f.st = 0; f.atk = at; f.hitDone = false; f.begin(f.atkName); this.ev.push({ t: 'tele', id: f.id, attack: f.atkName, kind: f.kind }); break; } go(h.x, h.z, f.def.run, 20); f.face = turn(f.face, to, 8 * dt); f.x += f.vx * dt; f.z += f.vz * dt; if (f.st > 5) { f.token = false; f.state = 'stalk'; f.rest = 0.5; } break; }
      case 'attack': { const a = f.atk!; const t0 = f.mt; f.mt += dt; halt(); f.x += f.vx * dt; f.z += f.vz * dt; if (f.mt < a.lock) f.face = turn(f.face, to, 5 * dt); const s0 = a.at - 0.14; if (f.mt >= s0 && t0 < a.at) { const k = Math.min(a.slide, Math.max(0, d - 1.15)) * (dt / 0.14); this.slideFoe(f, Math.sin(f.face) * k, Math.cos(f.face) * k); }
        if (!f.hitDone && f.mt >= a.at) { f.hitDone = true; const hit = this.inside(f, a) && this.hurt(a.dmg * (0.94 + this.rnd() * 0.12), Math.sin(to), Math.cos(to), a.heavy, f); this.ev.push({ t: 'foeSwing', id: f.id, attack: f.atkName, x: f.x, z: f.z, hit }); if ((f.state as FoeState) !== 'attack') break; } if (f.mt >= a.dur) { f.token = false; f.atk = null; f.state = 'stalk'; f.st = 0; f.rest = f.def.rest[0] + this.rnd() * (f.def.rest[1] - f.def.rest[0]); f.begin(null); } break; }
      case 'stagger': f.mt += f.carried ? 0 : dt; halt(); if (f.st >= 0.55) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = Math.max(f.rest, 0.1 + this.rnd() * 0.4); } break;
      case 'down': if (f.st > 1.25) { f.state = 'rise'; f.st = 0; f.fall = null; f.face = to; f.begin('rise'); } break;
      case 'rise': f.mt += dt; f.face = turn(f.face, to, 4 * dt); if (f.st >= 0.72) { f.state = 'stalk'; f.st = 0; f.begin(null); f.rest = 0.3 + this.rnd() * 0.7; } break;
      case 'dead': if (!f.hitDone || f.atkName !== 'gone') { if (f.st >= (f.big ? 0.46 : 0.95)) { f.atkName = 'gone'; f.hitDone = true; this.ev.push({ t: 'burst', id: f.id, x: f.x, z: f.z, dx: f.kx, dz: f.kz, big: f.big }); } } if (f.st > (f.big ? 0.46 : 0.95) + 0.95) f.gone = true; break;
    }
  }
  private slideFoe(f: Foe, dx: number, dz: number) { f.x += dx; f.z += dz; const h = this.hero, x = f.x - h.x, z = f.z - h.z, l = Math.hypot(x, z), m = f.r + h.r + 0.1; if (l < m && l > 1e-4) { f.x = h.x + (x / l) * m; f.z = h.z + (z / l) * m; } resolve(f, f.r); }
  /** is the hero inside this attack right now */
  inside(f: Foe, a: FoeAttack) { const h = this.hero, dx = h.x - f.x, dz = h.z - f.z, s = Math.sin(f.face), c = Math.cos(f.face), fw = dx * s + dz * c, sd = dx * c - dz * s; if (a.arc) return Math.hypot(dx, dz) < a.range + h.r * 0.5 && Math.abs(Math.atan2(sd, fw)) < (a.arc / 2) * D + 0.1; return fw > -0.2 && fw < a.range + h.r * 0.5 && Math.abs(sd) < a.width! / 2 + h.r * 0.6; }
  /** nobody stands inside anybody else */
  private crowd() {
    const F = this.foes, h = this.hero; for (let i = 0; i < F.length; i++) { const a = F[i]!; if (!a.alive || a.state === 'down' || a.carried) continue; for (let j = i + 1; j < F.length; j++) { const b = F[j]!; if (!b.alive || b.state === 'down' || b.carried) continue; const dx = b.x - a.x, dz = b.z - a.z, m = a.r + b.r + 0.32, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2), p = (m - d) * 0.06; a.x -= (dx / d) * p; a.z -= (dz / d) * p; b.x += (dx / d) * p; b.z += (dz / d) * p; } }
      if (!h.dead && !h.move?.startsWith('dash') && h.move !== 'judgement' && h.move !== 'rush') { const dx = a.x - h.x, dz = a.z - h.z, m = a.r + h.r, d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { const p = m - d; a.x += (dx / d) * p * 0.6; a.z += (dz / d) * p * 0.6; h.x -= (dx / d) * p * 0.4; h.z -= (dz / d) * p * 0.4; } } }
  }
}
