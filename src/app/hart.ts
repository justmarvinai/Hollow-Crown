/** Everything in Hartwood that isn't a person, a tree or an animal: wire on the ground, logs that roll, flowers that burst, fire, nets, arrows in the air, and what somebody large has left behind on their way. */
import type { Col } from '../render/fx';
import { LOGS, SNARE } from '../content/moves';
import { CHASE } from '../content/hunt';
import { HOP } from '../content/town';
import { height, land } from '../sim/field';
import type { Ev, Shot } from '../sim/fight';
import { clamp, hyp, lerp, ss, TAU } from '../sim/math';
import { CLAMP } from '../sim/lands/wood';
import { logAt } from '../sim/wood';
import { qmul, qx, qy, type V } from '../anim/v3';
import type { Show, Shot as Shot3 } from './show';

const REEK: Col = [0.6, 0.7, 0.88];
const RED: Col = [1.0, 0.13, 0.06], FIRE: Col = [2.4, 1.0, 0.25], EMBER: Col = [2.2, 0.75, 0.2], GOLD: Col = [1.7, 1.05, 0.3], PALE: Col = [1.1, 1.05, 0.9], STEEL: Col = [0.75, 0.85, 1.05], rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export class Hart {
  private rolls = new Map<number, Float32Array>(); private ring = new Map<number, number>(); private rumble = 0; private flame = 0; /** whoever hangs in a net, and since when */ private net = { t: -1, x: 0, z: 0 }; private white = 0; private lost: { x: number; z: number; t: number }[] = [];
  constructor(private w: Show) {}
  reset() { this.rolls.clear(); this.ring.clear(); this.net.t = -1; this.lost = []; this.white = 0; this.up = null; }
  private snd(n: string, x: number, z: number, v = 1, r = 1, vary = 0.08) { this.w.snd.play(n, { v, r, x, z, vary }); }
  private near(x: number, z: number, r = 30) { return hyp(x - this.w.heroP[0], z - this.w.heroP[2]) < r; }
  react(e: Ev): boolean {
    const w = this.w, fx = w.fx, who = (id: number) => w.g.foes.find((f) => f.id === id);
    switch (e.t) {
      case 'snare': { if (e.s === 'set') { this.snd('wire', e.x, e.z, 0.5); fx.scraps(w.at(e.x, e.z, 0.05), [0, 0.5, 0], 6, 'grass', 1.2, 0.8, 1); return true; } const p = w.at(e.x, e.z, 0.2); this.snd('snare', e.x, e.z, e.who === -1 ? 0.55 : 0.95); fx.star(p, 0.9, 1.3, STEEL, 0.16); fx.scraps(p, [0, 1, 0], 12, 'grass', 2.4, 1, 2.2); fx.dust(p, 3, 0.4, 1.2, [0, 0.3, 0], 0.35); if (e.who === w.g.hero.id) w.shake(0.35, [0, -1, 0], 0.15); return true; }
      case 'caught': { const f = who(e.id); if (f?.def.beast) this.snd(f.def.beast === 'hound' ? 'yelp' : 'squeal', e.x, e.z, 0.7, f.def.elite ? 0.7 : 1); fx.ring(w.at(e.x, e.z, 0.3), 1.6, 0.6, STEEL, 0.28); return true; }
      case 'netted': this.net = { t: 0, x: e.x, z: e.z }; this.snd('net', e.x, e.z, 0.9); w.shake(0.3); return true;
      case 'free': this.net.t = -1; return false;
      case 'hopping': { const y = height(e.x, e.z); if (w.close || w.stageCam) return true; this.up = { t: 0, y, h: e.up, shot: { from: [e.x + 1.7, y + e.up * 0.75, e.z + 7.2], at: [e.x, y + e.up + 0.55, e.z], fov: 36, soft: 0.35 } }; w.close = this.up.shot; this.snd('rustle', e.x, e.z, 0.5, 1.1); return true; }
      case 'logs': { if (e.s === 'go') { this.snd('unbar', e.x, e.z, 0.9, 1.2); this.snd('logs', e.x, e.z, 1); this.snd('timber', e.x, e.z, 0.5, 1.2); fx.scraps(w.at(e.x + Math.sin(e.a), e.z + Math.cos(e.a), 0.5), [Math.sin(e.a), 0.8, Math.cos(e.a)], 16, 'chip', 4, 0.9, 2.6); w.shake(0.5); w.live.scare(e.x, e.z, 26); } else this.snd('settle', e.x + Math.sin(e.a) * 14, e.z + Math.cos(e.a) * 14, 0.5); return true; }
      case 'bloom': { const p = w.at(e.x, e.z, 0.1); if (e.s === 'grow') { this.ring.set(e.id, fx.decals.arc(e.x, e.z, 0, Math.PI, e.r, { kind: 0, life: e.wait + 0.12, prog: 0, alpha: 0.35, col: RED, id: -9 })); this.snd('sprout', e.x, e.z, 0.4, 1, 0.15); fx.scraps(p, [0, 0.8, 0], 7, 'stone', 1.6, 1.2, 1.8); } else { this.ring.delete(e.id); this.snd('bloom', e.x, e.z, 0.75, 1, 0.12); fx.ring(p, e.r * 1.25, 0.9, GOLD, 0.34); fx.star(w.at(e.x, e.z, 0.7), 2.2, 1.7, GOLD, 0.24); fx.scraps(w.at(e.x, e.z, 0.5), [0, 0.8, 0], 34, 'petal', 5, 1, 3.4); w.roll(e.x, e.z, e.r * 1.3, 0.35, 0.8, GOLD); if (this.near(e.x, e.z, 5)) w.shake(0.3, [0, 1, 0], 0.1); w.st.marks.press(e.x, e.z, e.r, 0.7, 0, 0, 0.2); } return true; }
      case 'burn': { const [x, , z] = w.heroP; if (e.on) { this.snd('fire', x, z, 0.8, 1.3); this.flame = 0; } else { this.snd('hiss', x, z, 0.6); fx.dust([x, w.heroP[1] + 0.9, z], 6, 0.5, 0.9, [0, 0.6, 0], 0.4, [0.75, 0.75, 0.78]); } return true; }
      case 'glare': if (e.on) { this.white = 1; w.snd.play('glare', { v: 0.5, vary: 0 }); } return true;
      case 'horn': {
        const S = w.snd; if (e.s === 'horn') { S.play('farhorn', { v: 1, vary: 0 }); S.play('bay', { v: 0.35, delay: 1.9, vary: 0.05 }); w.live.scare(e.x, e.z, 60); this.cry = 1.2; } else if (e.s === 'bay') for (let i = 0; i < 3; i++) S.play('bark', { v: 0.8, delay: i * 0.34, vary: 0.12 });
        else if (e.s === 'wave') { S.play('hunthorn', { v: 0.55, vary: 0 }); S.play('bark', { v: 0.6, delay: 1.1, vary: 0.1 }); } else if (e.s === 'won') { S.play('farhorn', { v: 0.45, r: 0.94, vary: 0, delay: 0.6 }); S.play('onward', { v: 0.7, vary: 0, delay: 0.2 }); } else S.play('farhorn', { v: 0.35, r: 0.9, vary: 0 }); return true;
      }
      case 'clap': { this.snd('clapper', e.x, e.z, 0.9, 1, 0.05); fx.ring(w.at(e.x, e.z, 1.35), 3.4, 0.5, PALE, 0.3); return true; }
      case 'bellow': { this.snd('bellow', e.x, e.z, 1, 1, 0.03); const p = w.at(e.x, e.z, 1.9); for (const r of [3, 5.5, 8]) fx.ring(p, r, 0.55, GOLD, 0.45); w.shake(0.7); w.live.scare(e.x, e.z, 40); return true; }
      case 'hide': { const p = w.at(e.x, e.z, 0.8); this.snd('rustle', e.x, e.z, 0.9, e.s === 'in' ? 1.1 : 0.9); for (let i = 0; i < 3; i++) fx.scraps(p, [Math.sin(i * 2.1), 0.7, Math.cos(i * 2.1)], 16, 'grass', 3.4, 1.4, 2.6); fx.dust(w.at(e.x, e.z, 0.2), 6, 0.7, 1.6, [0, 0.2, 0], 0.3); return true; }
      default: return false;
    }
  }
  /** you look up, because somebody up there is about to come down */
  private up: { t: number; y: number; h: number; shot: Shot3 } | null = null;
  private follow(dt: number) { const U = this.up, w = this.w; if (!U) return; if (w.close !== U.shot) { this.up = null; return; } U.t += dt; const v = w.g.folk.find((q) => q.hop), k = 1 - Math.exp(-7 * dt), to = v ? v.up : U.t < HOP.wait + 0.1 ? U.h : 0; U.shot.at[1] += (U.y + to + 0.55 + (to ? 0 : 0.35) - U.shot.at[1]) * k; if (U.t > HOP.wait + HOP.dur + 0.35) { w.close = null; this.up = null; } }
  /** arrows out of longbows, burning ones, and a net with stones in its corners */
  fly(s: Shot, p: V, d: V, dt: number) {
    const w = this.w, fx = w.fx, L = w.st.world.loose; if (s.kind === 'net') { if (L.hart) L.hold('thrownet', p, /* it leans towards whoever looks, or all you see is its edge */ qmul(qx(0.8 + 0.18 * Math.sin(w.time * 11)), qy(w.time * 9)), 0.72 + 0.4 * clamp(s.t * 2)); return; }
    const fire = s.kind === 'pitch'; L.put('arrow', p[0], p[1], p[2], Math.atan2(d[0], d[2]), -Math.asin(clamp(d[1], -1, 1)), 0, 1.12); const v = hyp(s.vx, s.vz); fx.glows.show({ x: p[0] - d[0] * 0.4, y: p[1] - d[1] * 0.4, z: p[2] - d[2] * 0.4, vx: d[0] * v, vy: d[1] * v || 0.01, vz: d[2] * v, size: 0.06, len: 20, a: fire ? 0.5 : 0.8, c: fire ? EMBER : [1, 0.86, 0.66], shape: 10 });
    if (fire) { const x = p[0] + d[0] * 0.42, z = p[2] + d[2] * 0.42; fx.glows.show({ x, y: p[1], z, size: 0.55 + 0.1 * Math.sin(w.time * 40), a: 1.5, c: FIRE }); fx.glows.show({ x, y: p[1], z, size: 1.5, a: 0.35, c: EMBER }); for (let i = 0; i < 2; i++) { const u = Math.random() * dt * v; fx.glows.add({ x: x - d[0] * u, y: p[1] + rnd(-0.05, 0.05), z: z - d[2] * u, vx: rnd(-0.4, 0.4), vy: rnd(0.3, 1), vz: rnd(-0.4, 0.4), size: rnd(0.12, 0.26), a: 1, c: EMBER, g: -0.6, spin: 0, life: rnd(0.2, 0.42), shape: 0 }); } if (Math.random() < dt * 40) fx.dust([x, p[1], z], 1, 0.35, 0.4, [0, 0.4, 0], 0.4, [0.24, 0.21, 0.2]); }
  }
  private cry = 0;
  frame(dt: number) {
    const w = this.w, g = w.g, fx = w.fx, L = w.st.world.loose, H = w.heroP, t = w.time, D = g.story.deeds; this.hurts(dt); this.follow(dt);
    // ---- they give tongue all the way: the nearer they are, the louder and the more often
    const C = g.hunt.chase; if (C?.s === 'run' && (this.cry -= dt) < 0) { const near = clamp(1 - C.gap / CHASE.gap); this.cry = lerp(2.6, 0.8, near) * rnd(0.8, 1.25); w.snd.play(near > 0.6 && Math.random() < 0.6 ? 'bark' : 'bay', { v: 0.28 + 0.55 * near, r: 1 + near * 0.06, vary: 0.08 }); }
    // ---- arrows that are still on a string
    for (const s of w.strings) { const d = s.aim, n = 0.78 * s.size; L.put('arrow', s.nock[0] + d[0] * n, s.nock[1] + d[1] * n, s.nock[2] + d[2] * n, Math.atan2(d[0], d[2]), -Math.asin(clamp(d[1], -1, 1)), 0, s.size); if (!s.lit) continue; const x = s.nock[0] + d[0] * n * 1.52, y = s.nock[1] + d[1] * n * 1.52, z = s.nock[2] + d[2] * n * 1.52; fx.glows.show({ x, y, z, size: 0.5 + 0.1 * Math.sin(t * 37), a: 1.4, c: FIRE }); fx.glows.show({ x, y, z, size: 1.3, a: 0.3, c: EMBER }); if (Math.random() < dt * 40) fx.glows.add({ x, y, z, vx: rnd(-0.2, 0.2), vy: rnd(0.8, 1.6), vz: rnd(-0.2, 0.2), size: rnd(0.12, 0.24), a: 1, c: EMBER, g: -0.6, spin: 0, life: rnd(0.2, 0.4), shape: 0 }); } if (!L.hart) return;
    if (land.id === 'wood') { const W = w.st.world; W.show('kennelshut', !D.has('kennels')); W.show('kennelopen', D.has('kennels')); for (let n = 1; n <= 3; n++) { const down = D.has(`seat${n}`); W.show(`seat${n}`, !down); W.show(`seatdown${n}`, down); } }
    // ---- wire. It glints, and only if you come close
    for (const s of g.snares) { const d = hyp(s.x - H[0], s.z - H[2]); if (d > 26) continue; const y = height(s.x, s.z); if (s.shut) { const e = clamp(s.shut / 0.07); L.put('snare_shut', s.x, y - 0.02 + (e < 1 ? 0.05 : 0), s.z, s.ry, 0, 0, s.shut > 1.1 ? 1 - (s.shut - 1.1) * 1.8 : 1); continue; } const up = clamp(s.t / 0.35); L.put('snare', s.x, y - 0.02, s.z, s.ry, 0, 0, up); if (d < 9 && s.t > SNARE.wait) { const k = (t * 0.7 + s.id * 0.37) % 1, a = k * TAU; if (k < 0.55) fx.glows.show({ x: s.x + Math.sin(a) * 0.24, y: y + 0.09, z: s.z + Math.cos(a) * 0.24, size: 0.2, a: 0.95 * Math.sin((k / 0.55) * Math.PI) * ss(9, 5, d), c: PALE, shape: 1, ang: t * 2 }); } }
    // ---- logs: stacked until somebody hits the peg, then over everything
    for (const p of g.piles) {
      if (!this.near(p.x, p.z, 42)) continue; const s = Math.sin(p.a), c = Math.cos(p.a), y0 = height(p.x, p.z), Q = this.rolls.get(p.id) ?? this.rolls.set(p.id, new Float32Array(LOGS.n)).get(p.id)!; if (p.t < 0) L.put('logpeg', p.x + s * 0.98, y0, p.z + c * 0.98, p.a); let any = false;
      for (let n = 0; n < LOGS.n; n++) { const row = n < 3 ? 0 : n < 5 ? 1 : 2, i = row === 0 ? n - 1 : row === 1 ? n - 3.5 : 0, /* nobody stacks them to the inch */ o0 = Math.sin(n * 7.3 + p.id) * 0.24, bx = p.x + s * (0.12 - i * 0.62) + c * o0, bz = p.z + c * (0.12 - i * 0.62) - s * o0, by = y0 + 0.42 + row * 0.54, q = logAt(p, n), u = p.t < 0 ? 0 : clamp((p.t - n * LOGS.gap) / 0.45); if (q.v > 0) { Q[n]! += (q.v * dt) / LOGS.r; any = true; } const x = lerp(bx, q.x, u), z = lerp(bz, q.z, u), gy = height(x, z) + LOGS.r * 0.94, hop = q.v > 2 ? Math.abs(Math.sin(q.far * 1.1 + n * 2)) * 0.09 : 0; L.hold('rolllog', [x, u < 1 ? lerp(by, gy, u * u) : gy + hop, z], qmul(qy(p.a + (n % 2 ? 0.05 : -0.04) * u + Math.sin(n * 4.1) * 0.035), qx(Q[n]! + n * 2.3)), 0.92 + 0.1 * Math.abs(Math.sin(n * 2.9))); if (q.v > 2 && u > 0.6) { w.st.marks.press(x, z, 0.8, 0.95, s * 0.4, c * 0.4, 0.14); if (Math.random() < dt * 26) { const o = rnd(-1.4, 1.4); fx.dust([x + c * o, gy - 0.3, z - s * o], 1, 0.6, 1.5, [-s * 0.4, 0.2, -c * 0.4], 0.4); fx.scraps([x + c * o, gy - 0.2, z - s * o], [s * 0.3, 0.8, c * 0.3], 2, 'grass', 3, 0.8, 1.8); } } }
      if (any && (this.rumble -= dt) < 0) { this.rumble = 0.18; const q = logAt(p, 1); w.shake(0.12 * ss(16, 4, hyp(q.x - H[0], q.z - H[2]))); }
    }
    // ---- flowers on their way up
    for (const b of g.blooms) { const u = clamp(b.t / b.wait), y = height(b.x, b.z), after = b.t - b.wait, n = this.ring.get(b.id), D = n !== undefined ? fx.decals.list[n] : null; if (D?.id === -9) { D.prog = u; D.alpha = 0.35 + 0.45 * u; } const k = after > 0 ? Math.max(0, 1 - after * 3) : 0.15 + 0.95 * u * u; for (let i = 0; i < 3; i++) { const a = b.id + i * 2.1, r = b.r * 0.42; L.put('wortclump', b.x + Math.sin(a) * r, y - 0.35 * (1 - u), b.z + Math.cos(a) * r, a, 0, 0, k * (0.8 + 0.16 * i)); } if (after < 0) fx.glows.show({ x: b.x, y: y + 0.3, z: b.z, size: b.r * 1.3 * u, a: 0.2 + 0.5 * u, c: GOLD }); }
    this.trail(dt); this.fume(dt);
  }
  /** three weeks of blue smoke from the top of the burners' mound, and a little from the holes round it */
  private fume(dt: number) {
    if (land.id !== 'wood' || !this.near(CLAMP[0], CLAMP[1], 32)) return; const w = this.w, y = height(CLAMP[0], CLAMP[1]), r = (a: number, b: number) => a + Math.random() * (b - a);
    if (Math.random() < dt * 9) w.fx.puffs.add({ x: CLAMP[0] + r(-0.12, 0.12), y: y + 1.85, z: CLAMP[1] + r(-0.12, 0.12), vx: r(-0.08, 0.08) + w.gust * 0.3, vy: r(0.7, 1.15), vz: r(-0.1, 0.06), size: 0.3, grow: 0.62, a: 0.3, c: REEK, g: 0, drag: 0.12, spin: r(-0.4, 0.4), life: r(2.6, 4) });
    if (Math.random() < dt * 5) { const a = 0.9 + Math.floor(r(0, 8)) * 0.814; w.fx.puffs.add({ x: CLAMP[0] + Math.sin(a) * 1.8, y: y + 0.66, z: CLAMP[1] + Math.cos(a) * 1.8, vx: Math.sin(a) * 0.2, vy: r(0.3, 0.55), vz: Math.cos(a) * 0.2, size: 0.12, grow: 0.42, a: 0.24, c: REEK, g: 0, drag: 0.3, spin: r(-0.5, 0.5), life: r(1, 1.8) }); }
  }
  /** what somebody large left behind. Prints go from one sign to the next, the next one glows a little */
  private trail(dt: number) {
    const w = this.w, T = w.g.hunt.trail, L = w.st.world.loose; if (!T || T.land !== land.id) return; for (let i = 0; i <= Math.min(T.at, T.signs.length - 1); i++) { const s = T.signs[i]!; if (!this.near(s.x, s.z)) continue; const y = height(s.x, s.z); L.put(s.k, s.x, y, s.z, s.ry); if (i === T.at && Math.random() < dt * 7) w.fx.glow([s.x + rnd(-0.5, 0.5), y + 0.15 + Math.random() * 0.5, s.z + rnd(-0.5, 0.5)], 0.09, 0.9, PALE, 1.1, 0.45); }
    for (const p of T.prints) if (p.n <= T.at && this.near(p.x, p.z, 24)) L.put(T.kind === 'hound' ? 'paw' : 'slot', p.x, height(p.x, p.z), p.z, p.a, 0, 0, T.kind === 'hound' ? 1.3 : 1.45);
  }
  /** fire on your clothes, light in your eyes, a net over your head */
  private hurts(dt: number) {
    const w = this.w, h = w.g.hero, fx = w.fx, H = w.heroP; if (h.burn > 0 && !h.dead) { this.flame += dt; for (let i = 0; i < 2; i++) { const b = w.hero.sk.at(['chest', 'pelvis', 'armL', 'armR', 'spine2'][Math.floor(Math.random() * 5)]!); fx.glows.add({ x: b[0] + rnd(-0.16, 0.16), y: b[1] + rnd(-0.1, 0.2), z: b[2] + rnd(-0.16, 0.16), vx: rnd(-0.3, 0.3), vy: rnd(0.9, 2.1), vz: rnd(-0.3, 0.3), size: rnd(0.16, 0.36), a: 0.9, c: Math.random() < 0.4 ? FIRE : EMBER, g: -0.8, spin: 0, life: rnd(0.22, 0.45), shape: 0 }); } if (Math.random() < dt * 12) fx.dust([H[0], H[1] + 1.6, H[2]], 1, 0.4, 0.5, [0, 0.8, 0], 0.4, [0.22, 0.2, 0.2]); }
    this.white = h.glare > 0 ? Math.max(0.3 * clamp(h.glare), this.white - dt * 1.3) : Math.max(0, this.white - dt * 2); w.st.post.glare.value = this.white; if (h.glare > 0 && Math.random() < dt * 16) { const p = w.hero.sk.at('head'); fx.glow([p[0] + rnd(-0.3, 0.3), p[1] + rnd(0, 0.35), p[2] + rnd(-0.3, 0.3)], 0.12, 1.1, GOLD, 0.6, 0.4); }
    if (this.net.t >= 0) { this.net.t += dt; const L = w.st.world.loose; if (h.snared <= 0 || h.dead) { this.net.t = -1; this.lost.push({ x: H[0], z: H[2], t: 0 }); } else if (L.hart) { const p = w.hero.sk.at('head'), u = this.net.t; L.put('netover', p[0], p[1] + 0.17 + 0.5 * clamp(1 - u * 7), p[2], h.face + Math.sin(u * 26) * 0.1, Math.sin(u * 19) * 0.05, Math.sin(u * 23) * 0.05, 1); } }
    for (const q of this.lost) { q.t += dt; if (w.st.world.loose.hart) w.st.world.loose.put('thrownet', q.x, height(q.x, q.z) + 0.10, q.z, 1, 0, 0, clamp(3 - q.t)); } if (this.lost.length) this.lost = this.lost.filter((q) => q.t < 3);
  }
}
