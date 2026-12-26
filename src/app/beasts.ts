/** The small animals of a place: hares in the grass, crows on the stubble, sheep on the hill, hens in the yard, the dog and the cat. Only to be looked at (and scratched behind the ears); the rules know nothing of them. */
import { height, land, pondD, resolve } from '../sim/field';
import { clamp, damp, hyp, lerp, ss, TAU, turn, wrap } from '../sim/math';
import { add, qmul, qx, qy, qz, rot, type Q, type V } from '../anim/v3';
import type { Show } from './show';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
/** hx, hz = where it belongs. fear runs out by itself */
type Beast = { x: number; z: number; y: number; hx: number; hz: number; a: number; v: number; t: number; s: string; fear: number; look: number; gait: number; tx: number; tz: number; tone: number };
const born = (x: number, z: number, r: number): Beast => { const a = rnd(0, TAU), q = rnd(0, r); return { x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, y: 0, hx: x, hz: z, a: rnd(0, TAU), v: 0, t: rnd(0, 6), s: 'idle', fear: 0, look: 0, gait: 0, tx: x, tz: z, tone: Math.random() }; };

export class Beasts {
  private hares: Beast[] = []; private crows: Beast[] = []; private sheep: Beast[] = []; private hens: Beast[] = []; private joy = 0; private purr = 0; private wait = 0; private cry = 0;
  constructor(private w: Show) {}
  reset() { const H = land.herds; this.hares = (H?.hares ?? []).map(([x, z]) => born(x, z, 3)); this.crows = (H?.crows ?? []).flatMap(([x, z]) => Array.from({ length: 5 }, () => born(x, z, 2.6))); this.sheep = (H?.sheep ?? []).flatMap(([x, z, n]) => Array.from({ length: n }, () => born(x, z, 5))); this.hens = (H?.hens ?? []).flatMap(([x, z, n]) => Array.from({ length: n }, () => born(x, z, 2.2))); for (const b of [...this.hares, ...this.sheep, ...this.hens]) { const p = { x: b.x, z: b.z }; resolve(p, 0.4); b.x = p.x; b.z = p.z; } this.joy = 0; }
  private near(x: number, z: number, r = 30) { return hyp(x - this.w.heroP[0], z - this.w.heroP[2] + 3) < r; }
  private hero(b: Beast) { return hyp(b.x - this.w.heroP[0], b.z - this.w.heroP[2]); }
  /** something loud happened */
  scare(x: number, z: number, r: number) { for (const b of [...this.hares, ...this.crows, ...this.sheep, ...this.hens]) if (hyp(b.x - x, b.z - z) < r) this.start(b, x, z); }
  private start(b: Beast, x: number, z: number) { if (b.fear > 0.6) return; b.fear = 1; b.a = Math.atan2(b.x - x, b.z - z) + rnd(-0.7, 0.7); }
  /** a hen comes out of the hay, and is not pleased */
  burst(x: number, z: number, dx: number, dz: number) { const b = born(x, z, 0.1); b.hx = x + dx * 5; b.hz = z + dz * 5; b.a = Math.atan2(dx, dz) + rnd(-0.8, 0.8); b.fear = 1.5; b.y = 0.9; if (this.hens.length > 12) this.hens.pop(); this.hens.push(b); this.w.snd.play('hen', { x, z, v: 0.9, r: 1.15, vary: 0.08 }); for (let i = 0; i < 12; i++) this.w.fx.bits.add({ x, y: height(x, z) + 1, z, vx: rnd(-1.4, 1.4), vy: rnd(0.8, 2.4), vz: rnd(-1.4, 1.4), size: 0.055, len: 1.8, c: [0.78, 0.46, 0.28], life: rnd(1.2, 2.6), g: 1.4, drag: 2.4, shape: 1 }); }
  pet(who: string) { this.joy = 4; if (who === 'dog') this.w.snd.play('dog', { v: 0.5, r: 1.2, vary: 0.04 }); else this.purr = 3; }
  /** walk ahead without going through anything */
  private go(b: Beast, dt: number, wet = 0.6) { if (b.v < 0.02) return; const p = { x: b.x + Math.sin(b.a) * b.v * dt, z: b.z + Math.cos(b.a) * b.v * dt }, x = p.x, z = p.z, B = land.bounds; resolve(p, 0.3); if (hyp(p.x - x, p.z - z) > b.v * dt * 0.5 || pondD(p.x, p.z) < wet || p.x < B.x0 + 1 || p.x > B.x1 - 1 || p.z < B.z0 + 1 || p.z > B.z1 - 1) { b.a += rnd(1.2, 2.4) * (Math.random() < 0.5 ? 1 : -1); return; } b.x = p.x; b.z = p.z; b.gait += b.v * dt; }
  frame(dt: number) {
    const w = this.w, L = w.st.world.loose, dark = w.st.world.dark; if (!L.full || !w.st.there || (land.inside && !land.nooks?.length)) return; this.joy = Math.max(0, this.joy - dt); this.cry -= dt; if (!land.inside) { for (const b of this.hares) this.hare(b, dt); if (dark < 0.75) for (const b of this.crows) this.crow(b, dt); for (const b of this.sheep) this.ewe(b, dt, dark); for (const b of this.hens) this.hen(b, dt, dark); } this.friends(dt);
  }

  // ------------------------------------------------------------------ Dora, wherever she stands: at the cart, in the poppies, in front of a cart on a road
  private chew = 0;
  /** Four legs, one after the other at a walk, two and two when she runs. The hoof stays where it stands while the rest of her goes past it */
  private legs(at: (o: V) => V, q: Q, step: number, walk: number, run: number, drop: number) {
    const L = L_(this.w), long = lerp(1.35, 3.1, run), stay = lerp(0.62, 0.36, run), up = lerp(0.13, 0.34, run), reach = (long * stay) / 2, U = 0.38, D = 0.445;
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1, fore = i > 1, z = fore ? 0.41 : -0.45, beat = lerp([0, 0.5, 0.25, 0.75][i]!, [0, 0.12, 0.42, 0.56][i]!, run), p = (step / long + beat) % 1, on = p < stay, u = on ? p / stay : (p - stay) / (1 - stay), hz = walk * (on ? reach * (1 - 2 * u) : reach * (2 * ss(0, 1, u) - 1)), hy = walk * (on ? 0 : up * Math.sin(Math.PI * u)) - 0.84 - drop + 0.002, l = Math.min(hyp(hz, hy), U + D - 0.004), f = Math.atan2(hz, -hy), k = Math.acos(clamp((U * U + l * l - D * D) / (2 * U * l), -1, 1)), a = f + (fore ? k : -k), tz = Math.sin(f) * l, ty = -Math.cos(f) * l, kz = Math.sin(a) * U, ky = -Math.cos(a) * U, b = Math.atan2(tz - kz, ky - ty);
      L.hold(fore ? 'mule_fore' : 'mule_hind', at([s * 0.13, 0.84, z]), qmul(q, qx(-a)), 1); L.hold('mule_shin', at([s * 0.13, 0.84 + ky, z + kz]), qmul(q, qx(-b)), 1);
    }
  }
  /** step = metres she has walked so far. pack = she has her things on her back. run = 0 at a walk, 1 when nobody will catch her */
  dora(x: number, z: number, a: number, step = 0, pack = true, run = 0) {
    const L = L_(this.w), t = this.w.time, y = height(x, z), walk = step > 0 ? 1 : 0, beat = (step / lerp(1.35, 3.1, run)) * TAU, bob = walk * lerp(Math.abs(Math.sin(beat)) * 0.024 - 0.02, 0.05 + Math.sin(beat - 1) * 0.09, run), q = qmul(qy(a), qmul(qx(walk * run * Math.sin(beat + 0.4) * 0.13), qz(Math.sin(beat) * 0.02 * walk * (1 - run)))), at = (o: V): V => { const p = rot(q, o); return [x + p[0], y + bob + p[1], z + p[2]]; }, d = hyp(x - this.w.heroP[0], z - this.w.heroP[2]);
    /* she eats what she can reach, and looks up when you come */ const eats = !walk && Math.sin(t * 0.23) > -0.1 && d > 4.5; this.chew = damp(this.chew, eats ? 1 : 0, 2.6, 1 / 60); const side = !walk && d < 9 ? clamp(wrap(Math.atan2(this.w.heroP[0] - x, this.w.heroP[2] - z) - a), -0.8, 0.8) * (1 - this.chew) : Math.sin(t * 0.7) * 0.05, down = 1.15 * this.chew + (walk ? lerp(0.12 + Math.sin(beat * 2 + 0.6) * 0.07, -0.25 + Math.sin(beat) * 0.16, run) : 0.05) + (this.chew > 0.6 ? Math.sin(t * 8) * 0.03 : 0);
    this.legs(at, q, step, walk, run, bob); L.hold('mule', [x, y + bob, z], q, 1); L.hold('mule_head', at([0, 1.36 - 0.16 * this.chew, 0.8 + 0.12 * this.chew]), qmul(q, qmul(qy(side), qx(down))), 1); L.hold('mule_tail', at([0, 1.03, -0.62]), qmul(q, qmul(qx(run * (0.9 + 0.2 * Math.sin(beat))), qz(Math.sin(t * 2.3) * 0.16 + (Math.sin(t * 0.9) > 0.8 ? Math.sin(t * 13) * 0.3 : 0)))), 1); if (pack) L.hold('mule_pack', [x, y + bob, z], q, 1); this.w.st.marks.press(x, z, 0.7, 0.92);
  }

  // ------------------------------------------------------------------ hares sit still until you are close, then they are gone
  private hare(b: Beast, dt: number) {
    const w = this.w, d = this.hero(b); if (b.s === 'gone') { if ((b.t -= dt) < 0 && d > 26 && !this.near(b.hx, b.hz, 24)) { const n = born(b.hx, b.hz, 4), p = { x: n.x, z: n.z }; resolve(p, 0.4); Object.assign(b, n, p); } return; }
    if (d < (w.heat > 0.3 ? 9 : 5.6) && b.s === 'idle') { b.s = 'run'; b.t = 0; b.a = Math.atan2(b.x - w.heroP[0], b.z - w.heroP[2]) + rnd(-0.6, 0.6); w.snd.play('hare', { x: b.x, z: b.z, v: 0.5, vary: 0.1 }); } if (b.fear && b.s === 'idle') { b.s = 'run'; b.t = 0; } b.fear = 0; b.t += dt;
    if (b.s === 'run') { b.v = damp(b.v, 9.4, 7, dt); /* they zigzag */ b.a += Math.sin(b.t * 7.5) * 3.4 * dt; this.go(b, dt); if (Math.random() < dt * 9) w.fx.dust([b.x, height(b.x, b.z), b.z], 1, 0.26, 0.4, [0, 0, 0], 0.22); if (b.t > 4 || !this.near(b.x, b.z, 32)) { b.s = 'gone'; b.t = rnd(25, 60); return; } } else { b.v = 0; if (Math.sin(b.t * 0.37 + b.tone * 9) > 0.93) { b.a += Math.sin(b.t * 2.3) * dt * 1.6; b.v = 0.8; this.go(b, dt); } }
    if (!this.near(b.x, b.z)) return; const run = clamp(b.v / 7), ph = b.gait * 1.9, hop = run ? Math.abs(Math.sin(ph)) * 0.24 : b.v > 0.1 ? Math.abs(Math.sin(b.t * 7)) * 0.05 : 0, tilt = run ? Math.cos(ph) * Math.sign(Math.sin(ph)) * 0.45 : Math.sin(b.t * 1.3) * 0.03; w.st.marks.press(b.x, b.z, 0.26, run ? 0.6 : 0.85); L_(w).hold('hare', [b.x, height(b.x, b.z) + hop, b.z], qmul(qy(b.a), qx(-tilt)), run ? [1.25, 1.15, 1.45] : 1.3);
  }
  // ------------------------------------------------------------------ crows
  private crow(b: Beast, dt: number) {
    const w = this.w, d = this.hero(b); b.t += dt; const L = L_(w); if (b.s === 'idle' && (d < 6.5 || b.fear > 0 || (d < 12 && w.heat > 0.25))) { b.s = 'up'; b.t = -rnd(0, 0.35); b.fear = 0; const a = Math.atan2(b.x - w.heroP[0], b.z - w.heroP[2]) + rnd(-0.7, 0.7); b.a = a; if (this.cry < 0) { this.cry = 1.4; w.snd.play('crow', { x: b.x, z: b.z, v: 0.6, vary: 0.08 }); w.snd.play('flap', { x: b.x, z: b.z, v: 0.5, r: 1.3 }); } }
    if (b.s === 'up') { if (b.t > 0) { b.v = damp(b.v, 7.5, 2.4, dt); b.y += (b.y < 7 ? 3.4 : 0.4) * Math.min(1, b.t * 2) * dt; b.a += Math.sin(b.t * 0.9 + b.tone * 6) * 0.7 * dt; b.x += Math.sin(b.a) * b.v * dt; b.z += Math.cos(b.a) * b.v * dt; if (b.t > 7) { b.s = 'away'; b.t = rnd(8, 26); } } }
    else if (b.s === 'away') { if ((b.t -= 2 * dt) < 0 && !this.near(b.hx, b.hz, 9) && w.heat < 0.2) { const a = rnd(0, TAU); b.s = 'down'; b.tx = b.hx + rnd(-3, 3); b.tz = b.hz + rnd(-3, 3); b.x = b.tx + Math.sin(a) * 24; b.z = b.tz + Math.cos(a) * 24; b.y = 8; b.t = 0; } return; }
    else if (b.s === 'down') { const dx = b.tx - b.x, dz = b.tz - b.z, l = hyp(dx, dz); b.a = turn(b.a, Math.atan2(dx, dz), 3 * dt); b.v = clamp(l * 0.9, 0.8, 7); b.x += (dx / (l || 1)) * b.v * dt; b.z += (dz / (l || 1)) * b.v * dt; b.y = damp(b.y, l * 0.32, 4, dt); if (l < 0.25) { b.s = 'idle'; b.y = 0; b.v = 0; } }
    else { const q = Math.sin(b.t * 0.8 + b.tone * 20); if (q > 0.7) { b.a += Math.sin(b.t * 3 + b.tone * 5) * dt * 2.4; b.v = 0.7; this.go(b, dt); } else b.v = 0; }
    if (!this.near(b.x, b.z, 32)) return; const fly = b.s !== 'idle', y = height(b.x, b.z) + b.y, peck = !fly && Math.sin(b.t * 0.8 + b.tone * 20) < 0.2 ? Math.max(0, Math.sin(b.t * 7 + b.tone * 9)) * 0.75 : 0, hop = !fly && b.v > 0.1 ? Math.abs(Math.sin(b.t * 12)) * 0.05 : 0, s = 1.35, q = qmul(qy(b.a), qx(fly ? -0.12 : peck)), p: V = [b.x, y + hop, b.z]; L.hold('crow', p, q, s);
    if (fly && (b.s !== 'up' || b.t > -0.1)) { const glide = b.s === 'down' && b.y > 1.5 ? 0.35 : 1, f = Math.sin(b.t * (b.s === 'up' ? 24 : 15) + b.tone * 6) * 0.85 * glide + 0.2; for (const m of [1, -1]) L.hold('crow_wing', add(p, rot(q, [m * 0.04 * s, 0.165 * s, 0.0])), qmul(q, qz(m > 0 ? f : Math.PI - f)), 1.45); }
  }
  // ------------------------------------------------------------------ sheep
  private ewe(b: Beast, dt: number, dark: number) {
    const w = this.w, d = this.hero(b), night = dark > 0.6; b.t += dt; b.fear = Math.max(0, b.fear - dt * 0.4); if (d < 2.6 && b.fear < 0.3) { this.start(b, w.heroP[0], w.heroP[2]); if (this.cry < 0) { this.cry = 3; w.snd.play('sheep', { x: b.x, z: b.z, v: 0.6, r: 0.92 + b.tone * 0.16 }); } }
    if ((this.wait -= dt / Math.max(1, this.sheep.length)) < 0) { this.wait = rnd(9, 24); if (!night && this.near(b.x, b.z, 26)) w.snd.play('sheep', { x: b.x, z: b.z, v: 0.4, r: 0.92 + b.tone * 0.16, reach: 9 }); }
    const c = Math.sin(b.t * 0.21 + b.tone * 30), home = hyp(b.hx - b.x, b.hz - b.z); let v = 0; if (b.fear > 0.25) v = 2.6 * b.fear; else if (!night && c > 0.55) { v = 0.42; if (home > 6) b.a = turn(b.a, Math.atan2(b.hx - b.x, b.hz - b.z), 0.8 * dt); else b.a += Math.sin(b.t * 0.6 + b.tone * 8) * 0.5 * dt; } for (const o of this.sheep) if (o !== b) { const dx = b.x - o.x, dz = b.z - o.z, l = hyp(dx, dz); if (l < 1.05 && l > 0.01) { b.x += (dx / l) * dt * 0.7; b.z += (dz / l) * dt * 0.7; } } b.v = damp(b.v, v, 4, dt); this.go(b, dt); if (!this.near(b.x, b.z)) return;
    const looks = b.fear > 0.05 || d < 6.5 && Math.sin(b.t * 0.5 + b.tone * 7) > -0.2; b.look = damp(b.look, looks ? 1 : night ? 0.35 : 0, 4, dt); const y = height(b.x, b.z), walk = clamp(b.v / 1.5), bob = Math.abs(Math.sin(b.gait * 4.4)) * 0.05 * walk, roll = Math.sin(b.gait * 4.4) * 0.05 * walk, lie = night ? -0.2 : 0, s = 1.12, q = qmul(qy(b.a), qz(roll)), p: V = [b.x, y + bob + lie, b.z]; w.st.marks.press(b.x, b.z, 0.5, 0.9); L_(w).hold('sheep', p, q, s);
    const side = b.look > 0.4 && looks ? clamp(wrap(Math.atan2(w.heroP[0] - b.x, w.heroP[2] - b.z) - b.a), -1.1, 1.1) * b.look : 0, down = 1.02 * (1 - b.look) + (b.look < 0.3 ? Math.sin(b.t * 9) * 0.05 : 0) - 0.05; L_(w).hold('sheep_head', add(p, rot(q, [0, 0.6 * s, 0.38 * s])), qmul(q, qmul(qy(side), qx(down))), s);
  }
  // ------------------------------------------------------------------ hens
  private hen(b: Beast, dt: number, dark: number) {
    const w = this.w, d = this.hero(b); if (dark > 0.7 && b.fear <= 0) return; b.t += dt; b.fear = Math.max(0, b.fear - dt * 0.7); if (d < 1.7 && b.fear < 0.25) { this.start(b, w.heroP[0], w.heroP[2]); if (this.cry < 0) { this.cry = 1.2; w.snd.play('hen', { x: b.x, z: b.z, v: 0.6, r: 1.1, vary: 0.1 }); } if (Math.random() < 0.5) for (let i = 0; i < 3; i++) w.fx.bits.add({ x: b.x, y: height(b.x, b.z) + 0.3, z: b.z, vx: rnd(-1, 1), vy: rnd(0.8, 1.6), vz: rnd(-1, 1), size: 0.05, len: 1.7, c: [0.8, 0.48, 0.3], life: rnd(1, 2), g: 1.4, drag: 2.4, shape: 1 }); }
    const c = Math.sin(b.t * 0.47 + b.tone * 30), home = hyp(b.hx - b.x, b.hz - b.z), run = b.fear > 0.2; let v = run ? 3.6 : 0; if (!run && c > 0.35) { v = 0.75; if (home > 2.6) b.a = turn(b.a, Math.atan2(b.hx - b.x, b.hz - b.z), 2 * dt); else b.a += Math.sin(b.t * 1.1 + b.tone * 9) * 1.4 * dt; } if (run) b.a += Math.sin(b.t * 9 + b.tone * 6) * 3 * dt; b.v = damp(b.v, v, 9, dt); this.go(b, dt); b.y = Math.max(0, b.y - dt * 1.5); if (!this.near(b.x, b.z)) return;
    const y = height(b.x, b.z) + b.y, step = b.gait * 13, bob = Math.abs(Math.sin(step)) * 0.025 * clamp(b.v), peck = !run && c < 0.1 ? Math.max(0, Math.sin(b.t * 5 + b.tone * 9)) ** 2 * 0.95 : 0, q: Q = qmul(qy(b.a), qmul(qz(Math.sin(step) * 0.09 * clamp(b.v)), qx(peck * 0.8 - (run ? 0.12 : 0)))); w.st.marks.press(b.x, b.z, 0.2, 0.6); L_(w).hold('hen', [b.x, y + bob, b.z], q, 1.2 + b.tone * 0.16);
  }
  // ------------------------------------------------------------------ somebody's dog, somebody's cat
  private friends(dt: number) {
    const w = this.w, L = L_(w), t = w.time; for (const n of w.g.wild.nooks) {
      if (n.k !== 'pet' || n.who === 'button' || !this.near(n.x, n.z)) continue; const y = height(n.x, n.z), d = hyp(n.x - w.heroP[0], n.z - w.heroP[2]), glad = this.joy > 0 ? 1 : d < 4 ? 0.55 : 0.12, ry = n.ry ?? 0, to = d < 7 ? clamp(wrap(Math.atan2(w.heroP[0] - n.x, w.heroP[2] - n.z) - ry), -1.15, 1.15) : Math.sin(t * 0.3) * 0.5; this.turnTo = damp(this.turnTo, to, 4, dt);
      if (n.who === 'dog') { const s = 1.25, sway = Math.sin(t * 11) * 0.03 * (glad > 0.9 ? 1 : 0), q = qmul(qy(ry), qz(sway)), p: V = [n.x, y, n.z], pant = Math.sin(t * 9) * 0.02 * (d < 7 ? 1 : 0.3); L.hold('dog', p, q, s); L.hold('dog_head', add(p, rot(q, [0, 0.55 * s, 0.12 * s])), qmul(q, qmul(qy(this.turnTo), qmul(qz(this.joy > 0 ? Math.sin(t * 3) * 0.22 : 0.04), qx((d < 3 ? -0.35 : -0.04) + pant)))), s); L.hold('dog_tail', add(p, rot(q, [0, 0.09 * s, -0.27 * s])), qmul(q, qmul(qy(Math.sin(t * (7 + glad * 13)) * (0.25 + glad * 0.75)), qx(0.5))), s); }
      else { const s = 1.25, q = qy(ry), breathe = 1 + Math.sin(t * 1.6) * 0.012, p: V = [n.x, y, n.z], up = this.joy > 0 ? 1 : d < 2.4 ? 0.5 : 0; this.lift = damp(this.lift, up, 3, dt); L.hold('cat', p, q, [s, s * breathe, s]); L.hold('cat_head', add(p, rot(q, [0.13 * s, (0.09 + this.lift * 0.07) * s, -0.02 * s])), qmul(q, qmul(qy(-0.6 + this.lift * (this.turnTo + 0.6)), qmul(qz(this.joy > 0 ? Math.sin(t * 2.4) * 0.2 : 0.1), qx(0.35 - this.lift * 0.5)))), s); L.hold('cat_tail', add(p, rot(q, [-0.1 * s, 0, 0.12 * s])), qmul(q, qy(Math.sin(t * 1.1) * 0.12)), s); }
    }
    if (this.purr > 0) { const p = this.purr; this.purr -= dt; if (Math.floor(p * 1.1) !== Math.floor(this.purr * 1.1)) w.snd.play('hum', { v: 0.16, r: 0.42, vary: 0.02 }); }
  }
  private turnTo = 0; private lift = 0;
}
const L_ = (w: Show) => w.st.world.loose;
