/** What happens by itself in the open country: the wagon with the tithe, somebody who is still hiding, and one of those with a name. All of it can be left alone. */
import { ROAM, ROAM_FROM, RUN_CHANCE, RUNNER_IDS, RUNNERS, WAGON, type RunnerId } from '../content/happen';
import { LARDER } from '../content/trades';
import type { FoeKind } from '../content/moves';
import type { Foe, Pack, Wagon } from './bodies';
import { christen, dress } from './brutes';
import { land } from './field';
import type { Fight } from './fight';
import { make } from './gear';
import { hyp, rng, turn } from './math';

export class Happen {
  wagon: Wagon | null = null; /** seconds until it sets out */ private due = -1; /** somebody hiding here today, and where */ runner: { who: RunnerId; x: number; z: number; face: number } | null = null; private way: [number, number][] = []; private len: number[] = [];
  constructor(private g: Fight, private seed: number) {}
  private key(s: string) { return `${land.id}:${s}`; }
  private used(s: string) { return this.g.craft.used.has(this.key(s)); }
  private use(s: string) { this.g.craft.used.add(this.key(s)); }

  /** the field fills up, or you come in: who is about today? again = the people are already here */
  fresh(again = false) {
    const g = this.g, r = rng((this.seed * 53 + g.day * 6151 + land.id.length * 977) >>> 0); for (let i = 0; i < 3; i++) r(); this.wagon = null; this.due = -1; this.runner = null; if (land.peace || land.deep) return;
    // somebody hiding. Which of them depends on the day, and nobody hides twice
    const L = RUNNER_IDS.filter((w) => RUNNERS[w].land === land.id && !g.story.deeds.has(`r:${w}`)), roll = r(), n = Math.floor(r() * 97), spot = Math.floor(r() * 97); if (L.length && g.story.deeds.has('cart') && (roll < RUN_CHANCE || g.packs.some((p) => p.id === 'runner'))) {
      const who = L[n % L.length]!, R = RUNNERS[who], [x, z, face] = R.at[spot % R.at.length]!; this.runner = { who, x, z, face }; if (!again) { this.pack('runner', x, z + 1.5); R.foes.forEach(([k, fx, fz], i) => this.put(k, x + fx, z + fz, 'runner', i, R.lvl, Math.atan2(-fx, -fz))); } }
    // one with a name
    const O = ROAM[land.id], a = Math.floor(r() * 97), b = Math.floor(r() * 97); if (O && !again && !this.used('named') && (land.id !== 'kingsacre' || g.grow.lvl >= ROAM_FROM)) { const w = O.who[a % O.who.length]!, W = O.ways[b % O.ways.length]!, f = this.put(w.kind, W[0]![0], W[0]![1], 'named', 0, O.lvl, 0); this.pack('named', f.x, f.z); christen(f, w.id, w.habits); f.beat = W.map(([x, z]) => { const p = { x, z }; g.solid(p, f.r); return [p.x, p.z] as [number, number]; }); }
    if (land.id === WAGON.land && !this.used('wagon')) this.due = WAGON.after[0] + r() * (WAGON.after[1] - WAGON.after[0]);
  }
  private pack(id: string, x: number, z: number) { const p: Pack = { id, x, z, state: 'idle', away: 0, extra: true }; this.g.packs.push(p); return p; }
  private put(k: FoeKind, x: number, z: number, pack: string, slot: number, lvl: number, face: number): Foe { const g = this.g, f = g.add(k, x, z, pack, slot, g.levelOf(lvl)); f.face = f.hf = face; f.keep(); dress(f); return f; }

  // ------------------------------------------------------------------ the wagon
  private road() { const W = this.g.story.deeds.has('barn') ? WAGON.north : WAGON.barn; this.way = W; this.len = [0]; for (let i = 1; i < W.length; i++) this.len.push(this.len[i - 1]! + hyp(W[i]![0] - W[i - 1]![0], W[i]![1] - W[i - 1]![1])); }
  private spot(at: number): [number, number, number] { const L = this.len, W = this.way; let i = 1; while (i < L.length - 1 && L[i]! < at) i++; const a = W[i - 1]!, b = W[i]!, k = Math.min(1, Math.max(0, (at - L[i - 1]!) / (L[i]! - L[i - 1]!))); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
  /** out of the gate they come. Also for tests and the lab */
  send(at = 1) {
    const g = this.g; this.due = -1; this.road(); const [x, z, a] = this.spot(at); this.wagon = { x, z, px: x, pz: z, face: a, pf: a, roll: 0, at, state: 'go', t: 0 }; this.pack('wagon', x, z);
    [...WAGON.pull, ...WAGON.guard].forEach(([sx, sz], i) => { const s = Math.sin(a), c = Math.cos(a), f = this.put(i < WAGON.pull.length ? 'harvester' : 'levy', x + sx * c + sz * s, z - sx * s + sz * c, 'wagon', i, WAGON.lvl, a); f.wagon = true; }); g.ev.push({ t: 'wagon', s: 'go', x, z });
  }
  private stepWagon(dt: number) {
    const g = this.g, h = g.hero; if (this.due > 0 && (this.due -= dt) <= 0) { const [x, z] = WAGON.barn[0]!; if (hyp(h.x - x, h.z - z) < 24 || g.packs.some((p) => p.state === 'fight')) this.due = 4; else this.send(); }
    const w = this.wagon; if (!w) return; w.px = w.x; w.pz = w.z; w.pf = w.face; w.t += dt; const p = g.packs.find((q) => q.id === 'wagon'), L = g.foes.filter((f) => f.pack === 'wagon' && f.wagon && f.alive);
    if (w.state === 'go' && p?.state === 'fight') { w.state = 'halt'; g.ev.push({ t: 'wagon', s: 'halt', x: w.x, z: w.z }); for (const f of L) { f.vx = f.vz = 0; } }
    if ((w.state === 'go' || w.state === 'halt') && p?.state === 'done') { w.state = 'won'; g.ev.push({ t: 'wagon', s: 'won', x: w.x, z: w.z }); }
    if (w.state === 'halt' && p?.state === 'idle' && L.every((f) => f.state === 'work')) w.state = 'go';
    if (w.state !== 'go') return; const go = WAGON.speed * Math.min(1, w.t * 0.7); w.at += go * dt; w.roll += (go * dt) / 0.62; const [x, z] = this.spot(w.at), [, , a] = this.spot(w.at + 1.6), s = Math.sin(w.face), c = Math.cos(w.face); w.x = x; w.z = z; w.face = turn(w.face, a, 0.9 * dt); if (p) { p.x = x; p.z = z; }
    for (const f of L) { if (f.state !== 'work') continue; const q = f.slot < WAGON.pull.length ? WAGON.pull[f.slot]! : WAGON.guard[f.slot - WAGON.pull.length]!, tx = x + q[0] * c + q[1] * s, tz = z - q[0] * s + q[1] * c, k = 1 - Math.exp(-6 * dt); f.vx = (tx - f.x) * 6; f.vz = (tz - f.z) * 6; const v = hyp(f.vx, f.vz), m = v > 2 ? 2 / v : 1; f.vx *= m; f.vz *= m; f.x += (tx - f.x) * k; f.z += (tz - f.z) * k; f.face = turn(f.face, w.face, 3 * dt); f.hx = f.x; f.hz = f.z; f.hf = f.face; }
    if (w.at >= this.len[this.len.length - 1]!) { this.use('wagon'); w.state = 'in'; g.ev.push({ t: 'wagon', s: 'in', x: w.x, z: w.z }); g.foes = g.foes.filter((f) => !f.wagon); g.packs = g.packs.filter((q) => q.id !== 'wagon'); this.wagon = null; }
  }
  /** the load is yours */
  get load() { const w = this.wagon, h = this.g.hero; return w?.state === 'won' && hyp(h.x - w.x, h.z - w.z) < WAGON.r ? w : null; }
  take() {
    const g = this.g, w = this.load; if (!w) return false; w.state = 'taken'; this.use('wagon'); const L = WAGON.load, d = g.dice(), aim = Math.atan2(g.hero.x - w.x, g.hero.z - w.z); g.spoils.toss(w.x, w.z, null, Math.round(L.coins[0] + d * (L.coins[1] - L.coins[0])), aim); for (let i = 0; i < L.items; i++) g.spoils.toss(w.x, w.z, g.spoils.roll(1.2, i ? 0 : 2, g.tough), 0, aim); for (const [m, n] of L.mats) g.wild.gain(m, n, w.x, w.z); g.ev.push({ t: 'wagon', s: 'taken', x: w.x, z: w.z }); return true;
  }

  // ------------------------------------------------------------------ somebody still running
  /** they have said what they had to say. They give you what they have on them, and go to town */
  free(who: RunnerId) {
    const g = this.g, h = g.hero, G = RUNNERS[who].gives, r = this.runner; if (g.story.deeds.has(`r:${who}`)) return; g.story.did(`r:${who}`); if (G.coins) { g.gear.coins += G.coins; g.ev.push({ t: 'took', id: 0, x: h.x, z: h.z, item: null, coins: G.coins }); } if (G.item) { const i = make(() => g.dice(), { lvl: Math.max(2, g.grow.lvl), rare: G.item, party: [h.cls] }); g.spoils.toss(r?.x ?? h.x, r?.z ?? h.z, i, 0, h.face + Math.PI); } for (const [m, n] of G.mats ?? []) g.wild.gain(m, n, h.x, h.z);
    if (G.food) { const [d, n] = G.food; g.craft.food[d] = Math.min(LARDER, (g.craft.food[d] ?? 0) + n); } g.study(60); this.runner = null; if (r) g.ev.push({ t: 'runner', who, s: 'go', x: r.x, z: r.z });
  }
  /** whoever goes by a name is down. Not again before tomorrow */
  fell(f: Foe) { if (f.named) this.use('named'); }
  /** those with a name walk up and down until they see you */
  stroll(f: Foe, dt: number) {
    const B = f.beat[f.step % f.beat.length]!, dx = B[0] - f.x, dz = B[1] - f.z, l = hyp(dx, dz); if (f.st < 0) { f.vx *= 0.9; f.vz *= 0.9; if (f.move === null) f.begin('work'); return; } if (l < 0.4 || f.st > 26) { f.step++; f.st = -5 - this.g.dice() * 4; f.begin('work'); return; } if (f.move !== null) f.begin(null);
    const v = 1.15; f.vx += ((dx / l) * v - f.vx) * Math.min(1, 6 * dt); f.vz += ((dz / l) * v - f.vz) * Math.min(1, 6 * dt); f.x += f.vx * dt; f.z += f.vz * dt; this.g.solid(f, f.r); f.face = turn(f.face, Math.atan2(f.vx, f.vz), 3 * dt); f.hx = f.x; f.hz = f.z; f.hf = f.face; const p = this.g.packOf(f); if (p) { p.x = f.x; p.z = f.z; }
  }
  step(dt: number) { this.stepWagon(dt); }
}
