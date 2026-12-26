/** The trail of the day and the horn. A trail is four signs one after the other, and at its end stands somebody large. The horn turns it round: a pack is on your heels until you have crossed the brook or put your back to the King Oak. */
import { BEASTS, CHASE, TRAIL, TRAILS, type Quarry, type SignKind } from '../content/hunt';
import type { Nook } from '../content/wild';
import type { Foe } from './bodies';
import { christen } from './brutes';
import { land } from './field';
import type { Fight } from './fight';
import { clamp, hyp, rng } from './math';
import { brookX } from './lands/wood';
import { K } from './mate';
import { route } from './path';

export type Sign = { k: SignKind; x: number; z: number; ry: number };
/** at = how many signs have been read. n of a print: it shows as soon as that many have been */
export type Trail = { land: string; kind: Quarry; name: string; at: number; signs: Sign[]; prints: { x: number; z: number; a: number; n: number }[]; lair: [number, number]; beast: number };
/** s: horn = it sounds, run = they are coming, bay = you have turned round, over = it has ended, one way or the other. gap in metres */
export type Chase = { s: 'horn' | 'run' | 'bay' | 'over'; gap: number; t: number; wave: number; ids: number[]; wet: number; won: boolean };

export class Hunt {
  trail: Trail | null = null; chase: Chase | null = null; private due = -1; /** the sign to look at next, for whoever asks what is within reach */ nook: Nook | null = null;
  constructor(private g: Fight, private seed: number) {}
  private key(s: string) { return `${land.id}:${s}`; }
  private used(s: string) { return this.g.craft.used.has(this.key(s)); }

  /** the sun came up while you were out here. Whatever is being fought right now stays */
  dawn() { const g = this.g; if (this.chase || g.packs.some((p) => p.id === 'trail' && p.state === 'fight')) return; for (const f of g.foes) if (f.pack === 'trail') f.gone = true; g.packs = g.packs.filter((p) => p.id !== 'trail'); this.fresh(); }
  /** the sun came up over the wood, or you came in */
  fresh() {
    const g = this.g; this.chase = null; this.due = -1; this.trail = null; this.nook = null; if (land.id !== TRAIL.land) return;
    const r = rng((this.seed * 71 + g.day * 4513) >>> 0); for (let i = 0; i < 3; i++) r(); const T = TRAILS[Math.floor(r() * TRAILS.length)]!, names = BEASTS[T.kind], name = names[Math.floor(r() * names.length)]!.id;
    if (!this.used('trail')) { const signs = T.signs.map(([k, x, z], i) => { const p = { x, z }; g.solid(p, 0.5); const q = T.signs[i + 1] ?? [k, ...T.lair]; return { k, x: p.x, z: p.z, ry: Math.atan2(q[1] - p.x, q[2] - p.z) }; }); this.trail = { land: land.id, kind: T.kind, name, at: 0, signs, prints: [], lair: T.lair, beast: 0 }; let n = 0; while (this.used(`sign${n}`)) n++; this.trail.at = n; for (let i = 0; i < Math.min(n, signs.length); i++) this.steps(i); if (n >= signs.length) this.stand(); }
    if (!this.used('horn')) this.due = CHASE.after[0] + r() * (CHASE.after[1] - CHASE.after[0]); this.next();
  }
  /** its feet, from this sign to the next */
  private steps(i: number) {
    const T = this.trail!, step = TRAIL.step[T.kind]; const S: { x: number; z: number }[] = [...T.signs, { x: T.lair[0], z: T.lair[1] }]; {
      const a = S[i]!, b = S[i + 1]!, way: [number, number][] = [[a.x, a.z], ...(route(a, b, 60000) ?? []), [b.x, b.z]]; let left = 0, side = 1; for (let j = 1; j < way.length; j++) { const [x0, z0] = way[j - 1]!, [x1, z1] = way[j]!, l = hyp(x1 - x0, z1 - z0) || 1, dx = (x1 - x0) / l, dz = (z1 - z0) / l; for (let u = step - left; u < l; u += step) { side = -side; const wob = Math.sin((T.prints.length + 1) * 0.37) * 0.3; T.prints.push({ x: x0 + dx * u + dz * (side * 0.13 + wob), z: z0 + dz * u - dx * (side * 0.13 + wob), a: Math.atan2(dx, dz) + side * 0.12, n: i + 1 }); left = 0; } left = (left + l) % step; }
    }
  }
  private next() { const T = this.trail, s = T && T.land === land.id ? T.signs[T.at] : undefined; this.nook = s ? { id: `sign${T!.at}`, k: 'sign', x: s.x, z: s.z, ry: s.ry, r: TRAIL.r } : null; this.g.wild.list(); }
  /** you have knelt down and looked at it */
  read() { const g = this.g, T = this.trail; if (!T) return; g.craft.used.add(this.key(`sign${T.at}`)); T.at++; this.steps(T.at - 1); g.study(TRAIL.xp); const last = T.at >= T.signs.length, s = T.signs[T.at - 1]!; if (last) this.stand(); g.ev.push({ t: 'sign', k: s.k, n: T.at, of: T.signs.length, kind: T.kind, x: s.x, z: s.z, name: T.name }); this.next(); }
  /** it stands where the trail ends, and has not heard you yet */
  private stand() {
    const g = this.g, T = this.trail!, [x, z] = T.lair; if (T.beast && g.foes.some((f) => f.id === T.beast && f.alive)) return; g.packs.push({ id: 'trail', x, z, state: 'idle', away: 0, extra: true }); const f = g.add(T.kind, x, z, 'trail', 0, g.levelOf(TRAIL.lvl)); christen(f, T.name, BEASTS[T.kind].find((b) => b.id === T.name)!.habits); f.face = f.hf = 1; f.def = { ...f.def, stand: [f.def.stand[0] + 0.4, f.def.stand[1] + 0.6] }; f.keep(); T.beast = f.id;
  }
  /** the animal of the day is down: meat, a hide, and something to hang over the fireplace */
  fell(f: Foe) {
    const T = this.trail, g = this.g, skins = g.mates.some((m) => m.has('skins')) ? K('skins') : 0; if (!f.poor && f.id !== T?.beast && (f.kind === 'boar' || f.kind === 'stag') && g.dice() < TRAIL.others) g.wild.gain(f.kind === 'boar' ? 'boarhide' : 'deerhide', 1 + skins, f.x, f.z, 5); if (this.chase && f.named === CHASE.whip.id) this.g.spoils.toss(f.x, f.z, g.spoils.roll(2.2, 3), 0, f.face); if (!T || f.id !== T.beast) return; g.craft.used.add(this.key('trail')); const [a, b] = TRAIL.meat; if (T.kind !== 'hound') g.wild.gain('venison', a + Math.floor(g.dice() * (b - a + 1)), f.x, f.z, 12); if (T.kind === 'boar') g.wild.gain('boarhide', 2 + skins, f.x, f.z, 8); if (T.kind === 'stag') g.wild.gain('deerhide', 2 + skins, f.x, f.z, 8); const first = g.story.did(`trophy:${T.kind}`); g.ev.push({ t: 'trophy', kind: T.kind, first, x: f.x, z: f.z }); this.trail = null; this.nook = null; g.wild.list();
  }

  // ------------------------------------------------------------------ the horn
  /** it sounds, now. Also for tests and the lab */
  sound() { const g = this.g, h = g.hero; this.due = -1; g.craft.used.add(this.key('horn')); this.chase = { s: 'horn', gap: CHASE.gap, t: 0, wave: 0, ids: [], wet: 0, won: false }; g.ev.push({ t: 'horn', s: 'horn', x: h.x, z: h.z }); }
  /** you have turned round, or they have caught up */
  private bay() { const C = this.chase!, h = this.g.hero; C.s = 'bay'; C.t = CHASE.pause - 0.8; C.gap = 0; this.g.ev.push({ t: 'horn', s: 'bay', x: h.x, z: h.z }); }
  private over(won: boolean) { const C = this.chase!, g = this.g, h = g.hero; C.s = 'over'; C.t = 0; C.won = won; g.ev.push({ t: 'horn', s: won ? 'won' : 'lost', x: h.x, z: h.z }); if (won || !h.dead) g.study(won ? CHASE.xp * 2 : CHASE.xp); }
  private wave() {
    const g = this.g, h = g.hero, C = this.chase!, W = CHASE.waves[C.wave]!, more = g.company.out.length, a0 = g.dice() * 6.28; let n = 0, all = 0; for (const [k, m] of W) all += m + (k === 'hound' ? more : 0); if (!g.packs.some((p) => p.id === 'chase')) g.packs.push({ id: 'chase', x: h.x, z: h.z, state: 'fight', away: 0, extra: true });
    for (const [k, m] of W) for (let i = 0; i < m + (k === 'hound' ? more : 0); i++) { const p = { x: h.x, z: h.z }; let ok = false; for (let t = 0; t < 16 && !ok; t++) { const a = a0 + (n / all) * 2.2 + t * 0.9 * (t % 2 ? 1 : -1), l = CHASE.far - (t > 8 ? 4 : 0); p.x = h.x + Math.sin(a) * l; p.z = h.z + Math.cos(a) * l; g.solid(p, 0.5); ok = !!land.open && land.open(p.x, p.z) > 0.4 && hyp(p.x - h.x, p.z - h.z) > 5.5 && route(p, h, 900) !== null; } const whip = k === 'whip', f = g.add(whip ? CHASE.whip.kind : k, p.x, p.z, 'chase', n, g.levelOf(CHASE.lvl + (whip ? 1 : 0))); if (whip) christen(f, CHASE.whip.id, CHASE.whip.habits); else f.poor = n > 2; f.state = 'stalk'; f.begin(null); f.delay = 0.2 + n * 0.22; f.face = Math.atan2(h.x - f.x, h.z - f.z); f.keep(); C.ids.push(f.id); n++; }
    g.ev.push({ t: 'horn', s: 'wave', x: h.x, z: h.z });
  }
  step(dt: number) {
    const g = this.g, h = g.hero; if (land.id !== CHASE.land) return; if (this.due > 0 && !g.talking && !h.dead) { this.due -= dt; if (this.due <= 0) { let busy = g.wild.busy || !!g.wild.toll; for (const p of g.packs) if (p.state === 'fight') busy = true; if (busy || hyp(h.x, h.z) < 22 || h.x > 64) this.due = 6; else this.sound(); } }
    const C = this.chase; if (!C) return; C.t += dt; if (C.s === 'over') { if (C.t > 4) this.chase = null; return; } if (h.dead) { for (const f of g.foes) if (f.pack === 'chase') f.gone = true; this.chase = null; return; }
    if (C.s === 'horn') { if (C.t > CHASE.horn) { C.s = 'run'; C.t = 0; g.ev.push({ t: 'horn', s: 'run', x: h.x, z: h.z }); } return; }
    if (C.s === 'run') { C.gap = clamp(C.gap + (hyp(h.vx, h.vz) - CHASE.speed) * dt, 0, 90); if (Math.abs(h.x - brookX(h.z)) < 1.35) C.wet += dt; if (C.wet > CHASE.lost) { this.over(false); return; } if (C.gap <= 0 || hyp(h.x, h.z - 1) < CHASE.oak) this.bay(); return; }
    let left = 0; for (const f of g.foes) if (f.alive && f.pack === 'chase') left++; if (left) { C.t = 0; return; } if (C.t < CHASE.pause) return; if (C.wave >= CHASE.waves.length) { this.over(true); return; } this.wave(); C.wave++; C.t = 0;
  }
}
