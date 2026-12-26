/** Everything in a region that answers when you touch it: veins, trees and herbs, fishing, hay, bells, wells, hiding places, and the goose with the purse. What you own of it is in craft.ts, where it stands in lands/. */
import { ANGLE, BEAT, EXTRA, FISH, FISHES, GEM_ODDS, GEMS, GLINT, LEARN, MATS, NODES_UP, OPEN, SHOALS, TOOL, WORK, type FishId, type GemId, type HerbId, type MatId, type NodeSpot, type OreId, type ToolId, type TradeId, type WoodId } from '../content/trades';
import { APPLE, CANDLE, DOLLS, FOREVER, GOOSE, GRACES, HAY, LITTER, NEAR, TOLL, SECRETS, stretch, WISH, type Grace, type Nook, type NookKind } from '../content/wild';
import { CHEST } from '../content/items';
import { MOVES } from '../content/moves';
import { dark } from '../content/time';
import type { Input, Thing } from './bodies';
import { land, resolve, type LandId } from './field';
import type { Fight } from './fight';
import { clamp, hyp, rng, turn, wrap, type Rng } from './math';

/** something half done: a vein with three strokes left in it */
export type Job = { key: string; k: Exclude<TradeId, 'fish'>; what: NodeSpot | Nook; left: number; of: number; /** this stroke has already been timed: well or badly */ hit: 0 | 1 | -1 };
/** a line in the water. pull = how hard it is stretched, near = how close the fish is, both 0 to 1 */
export type Line = { spot: string; x: number; z: number; s: 'cast' | 'wait' | 'nibble' | 'bite' | 'fight' | 'show'; t: number; wait: number; n: number; fish: FishId | 'chest'; mm: number; pull: number; near: number; run: number; calm: number; over: number; slack: number; best: boolean; /** where the fish has got to, sideways */ side: number };
export type Apple = { id: number; x: number; z: number; fx: number; fz: number; t: number };
export type Goose = { x: number; z: number; px: number; pz: number; face: number; t: number; s: 'idle' | 'run' | 'gone'; veer: number };
export type Can = 'yes' | 'tool' | 'level' | 'watched' | 'empty';
const REACH: Partial<Record<Exclude<TradeId, 'fish'>, number>> = { mine: 1.32, wood: 1.18, herb: 0.85 };
/** what clears it away, and how many strokes that takes */
export const CLEARS: Partial<Record<NookKind, [Exclude<TradeId, 'fish'>, number]>> = { bramble: ['herb', 3], boulder: ['mine', 6], log: ['wood', 6], seat: ['wood', 5] };
const WITH: Partial<Record<NookKind, [move: string, at: number]>> = { cock: ['search', 0.95], boughs: ['shake', 0.42], font: ['sip', 0.9], post: ['touch', 0.5], toll: ['tug', 0.45], penny: ['toss', 0.42], pet: ['pet', 0.6], doll: ['stoop', 0.42], page: ['stoop', 0.42], dig: ['dig', 1.7], bar: ['hoist', 0.95], lift: ['hoist', 0.95], torch: ['touch', 0.5], wheel: ['winch', 1.75], book: ['stoop', 0.42], gates: ['hoist', 0.95], horn: ['stoop', 0.42], sign: ['stoop', 0.42] };

/** where the goose with the purse may be */
const GEESE: Partial<Record<LandId, [number, number][]>> = { kingsacre: [[-8, -8], [20, -9], [-30, -16], [12, 20], [-20, 6], [26, -36]], upper: [[-12, 10], [10, -20], [-18, -10], [22, 40], [52, 2], [-46, 38]] };
export class Wild {
  /** what is ready today */ up = new Set<string>(); job: Job | null = null; line: Line | null = null; apples: Apple[] = []; goose: Goose | null = null; /** the bell has been rung: which wave, and seconds until it comes */ toll: { n: number; t: number; x: number; z: number; ids: number[] } | null = null; /** what the hero is touching right now */ touching: Nook | null = null; private strokes = new Map<string, number>(); private rnd: Rng; private ids = 1; private quiet = 0; private seed: number;
  constructor(private g: Fight, seed: number) { this.seed = seed; this.rnd = rng(seed ^ 0x3c6ef372); }
  private get C() { return this.g.craft; }
  key(id: string) { return `${land.id}:${id}`; }
  done(n: Nook | NodeSpot) { const k = this.key(n.id); return this.C.used.has(k) || this.C.found.has(k); }
  get nodes(): NodeSpot[] { return land.nodes ?? []; }
  private seen: Nook[] = [];
  /** everything that answers here, with the sign you could look at next */
  get nooks(): Nook[] { return this.seen; }
  list() { const s = this.g.hunt?.nook, L = land.nooks ?? []; this.seen = s ? [...L, s] : L; }
  static trade(n: NodeSpot): TradeId { return n.k === 'water' ? 'fish' : (MATS[n.k].trade as TradeId); }

  /** a region is entered, or the sun came up over it: what has grown back? The same day always looks the same */
  fresh() {
    this.list(); this.job = this.line = this.toll = this.touching = null; this.apples = []; this.strokes.clear(); this.up.clear(); const g = this.g, r = rng((this.seed * 31 + g.day * 7919 + land.id.length * 101) >>> 0); for (let i = 0; i < 4; i++) r();
    for (const n of this.nodes) { const t = Wild.trade(n), roll = r(); if (t === 'fish' || roll < NODES_UP[t]) this.up.add(n.id); } /* never a day without the plainest of each */ const had = new Set<string>(); for (const n of this.nodes) if (n.k !== 'water' && MATS[n.k].grade === 0 && !had.has(n.k)) { had.add(n.k); this.up.add(n.id); }
    this.goose = null; const at = GEESE[land.id]; if (at && r() < GOOSE.chance && !this.C.used.has(this.key('goose'))) { const [x, z] = at[Math.floor(r() * at.length)]!, p = { x: x + r() * 3, z: z + r() * 3 }; resolve(p, 0.6); this.goose = { x: p.x, z: p.z, px: p.x, pz: p.z, face: r() * 6.28, t: 0, s: 'idle', veer: 0 }; }
  }
  /** the hands are full, or a rod is in them */
  /** you were still walking when it began. That key only counts again once it has been let go */ held = false;
  get busy() { return !!this.job || !!this.line; }
  /** is there anything here to work right now? */
  ready(n: NodeSpot) { return n.k === 'water' ? this.fishLeft(n) > 0 : this.up.has(n.id) && !this.C.used.has(this.key(n.id)); }
  fishLeft(n: { id: string }) { let k = 0; while (k < SHOALS && this.C.used.has(`${this.key(n.id)}.${k}`)) k++; return SHOALS - k; }
  tool(t: ToolId) { return this.g.story.tools.has(t); }
  /** what stands in the way until somebody has cleared it */
  walls(p: { x: number; z: number }, r: number) {
    let hit = false; for (const n of this.nooks) if (n.wall && !this.C.found.has(this.key(n.id))) hit = this.stop(n.wall, p, r) || hit; if (land.shuts) for (const s of land.shuts) if (!this.g.story.deeds.has(s.by)) hit = this.stop(s.wall, p, r) || hit; return hit;
  }
  private stop(wall: [number, number, number, number, number], p: { x: number; z: number }, r: number) {
    const [ax, az, bx, bz, w] = wall, dx = bx - ax, dz = bz - az, t = clamp(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)), x = p.x - ax - dx * t, z = p.z - az - dz * t, l = hyp(x, z), m = w + r; if (l >= m) return false; const k = l > 1e-4 ? m / l : 0; p.x = ax + dx * t + (k ? x * k : m); p.z = az + dz * t + z * k; return true;
  }

  // ------------------------------------------------------------------ what is within reach
  /** a place you can work, and whether you can */
  node(): { n: NodeSpot; can: Can } | null {
    const h = this.g.hero; let b: NodeSpot | null = null, bd = NEAR + 0.25; for (const n of this.nodes) { const d = hyp(n.x - h.x, n.z - h.z) + (Wild.trade(n) === 'herb' ? 0.35 : 0); if (d < bd && (n.k === 'water' ? this.up.has(n.id) : this.ready(n))) { bd = d; b = n; } } if (!b) return null; const t = Wild.trade(b), grade = b.k === 'water' ? 0 : MATS[b.k].grade;
    return { n: b, can: !this.tool(TOOL[t]) ? 'tool' : this.C.lvl(t) < OPEN[grade]! ? 'level' : b.k === 'water' && !this.ready(b) ? 'empty' : this.g.spoils.watched() ? 'watched' : 'yes' };
  }
  /** can this one be used now, is it there at all? */
  open(n: Nook) { if (this.done(n)) return false; if (n.need && !this.g.story.deeds.has(`p:${n.need}`)) return false; if (n.deed && this.g.story.deeds.has(n.deed)) return false; if (n.quest && !this.g.story.got(n.quest)) return false; if (n.k === 'camp') return this.g.story.done.has('pan'); if (n.k === 'dig') return this.C.found.has(this.key(n.id.replace('dig', 'draw'))); if (n.k === 'toll') return !this.toll; return true; }
  nook(): { n: Nook; can: Can } | null {
    const h = this.g.hero; let b: Nook | null = null, bd = 9; for (const n of this.nooks) { if (!this.open(n)) continue; const w = n.wall, d = w ? this.away(w) : hyp(n.x - h.x, n.z - h.z), r = w ? 1.2 : n.r ?? NEAR; if (d < r && d < bd) { bd = d; b = n; } } if (!b) return null; const c = CLEARS[b.k], t = b.k === 'sunk' ? TOOL.fish : c && TOOL[c[0]]; return { n: b, can: t && !this.tool(t) ? 'tool' : b.k !== 'doll' && b.k !== 'page' && this.g.spoils.watched() ? 'watched' : 'yes' };
  }
  private foot([ax, az, bx, bz]: [number, number, number, number, number], p: { x: number; z: number }): [number, number] { const dx = bx - ax, dz = bz - az, t = clamp(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)); return [ax + dx * t, az + dz * t]; }
  private away(w: [number, number, number, number, number]) { const h = this.g.hero, [x, z] = this.foot(w, h); return hyp(h.x - x, h.z - z) - w[4]; }

  /** F was pressed. Returns whether something began */
  use(i: Input, w: { k: 'node'; n: NodeSpot; can: Can } | { k: 'nook'; n: Nook; can: Can }): boolean {
    const g = this.g, h = g.hero; if (h.move && !h.move.startsWith('dash') && h.mt < (MOVES[h.move]?.next ?? 0)) return true;
    if (w.can === 'watched') { if (this.quiet <= 0) { this.quiet = 1.2; g.ev.push({ t: 'watched' }); } return true; } if (w.can !== 'yes') { if (this.quiet <= 0) { this.quiet = 0.8; g.ev.push({ t: 'cannot', why: w.can, id: w.n.id }); } return true; }
    this.held = hyp(i.mx, i.mz) > 0.1; if (w.k === 'node') { if (w.n.k === 'water') this.cast(i, w.n); else this.work(i, Wild.trade(w.n) as Job['k'], w.n, WORK[Wild.trade(w.n) as Job['k']].strokes); return true; }
    if (w.n.k === 'camp') { h.vx = h.vz = 0; h.face = h.aim = Math.atan2(w.n.x - h.x, w.n.z - h.z); g.ev.push({ t: 'open', what: 'pan' }); return true; } const c = CLEARS[w.n.k]; if (w.n.k === 'sunk') { this.cast(i, w.n); return true; } if (c) { this.work(i, c[0], w.n, c[1]); return true; } const m = WITH[w.n.k]!; this.touching = w.n; g.start(m[0], i); h.vx = h.vz = 0; if (w.n.x !== h.x) h.face = h.aim = Math.atan2(w.n.x - h.x, w.n.z - h.z); return true;
  }
  private work(i: Input, k: Job['k'], what: NodeSpot | Nook, of: number) { const key = this.key(what.id), left = this.strokes.get(key) ?? of; this.job = { key, k, what, left, of, hit: 0 }; this.g.start(WORK[k].move, i); this.g.hero.vx = this.g.hero.vz = 0; }
  /** where to stand and look: next to it, or next to the nearest bit of it */
  private spot(o: NodeSpot | Nook): [number, number] { return 'wall' in o && o.wall ? this.foot(o.wall, this.g.hero) : [o.x, o.z]; }
  /** ends whatever the hands were doing. Half a vein stays half a vein */
  drop() { if (this.job) this.strokes.set(this.job.key, this.job.left); this.job = null; this.touching = null; if (this.line) { const l = this.line; this.line = null; this.g.ev.push({ t: 'line', s: 'in', x: l.x, z: l.z }); } }

  // ------------------------------------------------------------------ one step
  step(i: Input, dt: number) {
    const g = this.g, h = g.hero; this.quiet -= dt; if (this.held && (hyp(i.mx, i.mz) < 0.1 || !this.busy || h.mt > 0.8)) this.held = false; const m = h.move; if ((this.job && m !== WORK[this.job.k].move) || (this.touching && !Object.values(WITH).some((w) => w![0] === m)) || (this.line && m !== 'cast' && m !== 'angle' && m !== 'haul' && m !== 'show')) this.drop();
    for (const a of this.apples) a.t += dt; if (this.apples.length) this.apples = this.apples.filter((a) => { if (a.t > 0.55 && !h.dead && h.hp < h.max && hyp(a.x - h.x, a.z - h.z) < APPLE.r) { g.mend(h.max * APPLE.heal); g.ev.push({ t: 'apple', x: a.x, z: a.z, eaten: true }); return false; } return a.t < APPLE.life; });
    this.stepGoose(dt); this.stepToll(dt); if (this.job) this.stepJob(i, dt); else if (this.touching) this.stepTouch(dt); else if (this.line && h.stop <= 0) this.stepLine(i, dt); this.was = h.mt; this.seq = h.seq;
  }
  private stepJob(i: Input, dt: number) {
    const g = this.g, h = g.hero, j = this.job!, W = WORK[j.k], [x, z] = this.spot(j.what), a = Math.atan2(x - h.x, z - h.z), d = hyp(x - h.x, z - h.z), want = REACH[j.k]! + (j.what.k === 'seat' ? 0.62 : 0) + ('wall' in j.what && j.what.wall ? j.what.wall[4] - 0.3 : 0); h.face = h.aim = turn(h.face, a, 14 * dt); if (h.mt < 0.3) { const k = (d - want) * Math.min(1, 9 * dt); h.x += Math.sin(a) * k; h.z += Math.cos(a) * k; g.solid(h, h.r); }
    if (this.passed(W.at)) this.blow();
    // a press just as the tool comes down: a clean stroke. Too early or too late costs nothing but the chance
    if ((i.press.use || i.press.light) && !j.hit && h.mt > 0.18 && this.job) { const late = h.mt - W.at; if (late <= BEAT) { j.hit = late >= -BEAT ? 1 : -1; if (j.hit > 0) { g.ev.push({ t: 'timed', x, z }); if (late >= 0 && j.left > 0) this.blow(true); } } }
    if (this.job && h.mt >= W.dur - 0.02) { if (j.left <= 0) { this.job = null; h.begin(null); g.forget(); } else { j.hit = 0; h.begin(W.move); g.ev.push({ t: 'swing', move: W.move, charge: 0 }); } }
  }
  /** has the hero's move just reached this moment? It must not count twice while everything holds its breath */
  private passed(at: number) { const h = this.g.hero; return h.seq === this.seq && this.was < at && h.mt >= at; }
  private was = 0; private seq = -1;
  /** the tool lands. late = the press came just after it, and makes it a clean one after all */
  private blow(late = false) {
    const g = this.g, j = this.job!, clean = late || j.hit === 1, [x, z] = this.spot(j.what); if (!late) j.left--; if (clean) j.left--; const last = j.left <= 0; this.strokes.set(j.key, Math.max(0, j.left)); g.ev.push({ t: 'stroke', k: j.k, id: j.what.id, x, z, clean, last, late }); g.hero.stop = Math.max(g.hero.stop, (j.k === 'herb' ? 0.02 : last ? 0.09 : clean ? 0.07 : 0.04) * g.feel); if (last) this.finish(j, clean);
  }
  private finish(j: Job, clean: boolean) {
    const g = this.g, C = this.C; if (CLEARS[j.what.k as NookKind]) { this.cleared(j.what as Nook); return; } if (C.used.has(j.key)) return; C.used.add(j.key);
    const n = j.what as NodeSpot, m = n.k as OreId | WoodId | HerbId, M = MATS[m], [a, b] = WORK[j.k].yield, k = a + Math.floor(this.rnd() * (b - a + 1)) + (clean ? 1 : 0) + (this.rnd() < EXTRA * (C.lvl(j.k) - 1) ? 1 : 0); this.gain(m, k, n.x, n.z, LEARN[M.grade]! + (clean ? 2 : 0));
    /* somebody is waiting for a green one */ const wanted = M.grade === 0 && g.story.at.stone?.g === 0 && !C.count('peridot'); if (j.k === 'mine' && this.rnd() < (wanted ? 0.6 : GLINT[M.grade]! * (1 + g.hero.m.find))) this.gain(GEMS[!wanted && M.grade > 0 && this.rnd() < 0.3 ? M.grade - 1 : M.grade]!, 1, n.x, n.z, 4);
  }
  /** into the pouch, and a little wiser */
  gain(m: MatId, n: number, x: number, z: number, xp = 0) { const g = this.g, t = MATS[m].trade as TradeId, first = this.C.give(m, n); if (m === 'boarhide' || m === 'deerhide') g.story.did('hide'); g.ev.push({ t: 'gather', mat: m, n, x, z, first }); if (xp) this.learn(t, xp); g.stock(); }
  private learn(t: TradeId, xp: number) { const up = this.C.learn(t, xp); if (up) this.g.ev.push({ t: 'trade', trade: t, lvl: this.C.lvl(t) }); }
  /** a stone out of a chest, or off somebody big */
  gem(x: number, z: number, luck = 0) { let r = luck + this.rnd() * (1 - luck), k = 0; while (k < 3 && (r -= GEM_ODDS[k]!) > 0) k++; this.gain(GEMS[k] as GemId, 1, x, z); }

  // ------------------------------------------------------------------ hay, bells, papers
  private stepTouch(dt: number) {
    const h = this.g.hero, n = this.touching!, at = WITH[n.k]![1]; if (n.x !== h.x) h.face = h.aim = turn(h.face, Math.atan2(n.x - h.x, n.z - h.z), 14 * dt); if (this.passed(at)) this.touch(n); if (h.mt >= (MOVES[h.move!]?.dur ?? 1) - 0.02) this.touching = null;
  }
  private touch(n: Nook) {
    const g = this.g, h = g.hero, C = this.C, r = this.rnd, key = this.key(n.id), ev = (what = '') => g.ev.push({ t: 'nook', k: n.k, id: n.id, x: n.x, z: n.z, what }), aim = Math.atan2(h.x - n.x, h.z - n.z); if (!this.open(n)) return; if (n.k !== 'toll' && n.k !== 'pet') (FOREVER.has(n.k) ? C.found : C.used).add(key);
    if (n.gives && !C.found.has(this.key(n.gives))) { C.found.add(this.key(n.gives)); ev(n.gives); if (n.k !== 'page') return; } 
    switch (n.k) {
      case 'cock': { const H = HAY; let q = r() * (H.nothing + H.coins + H.hen + H.mat + H.item + H.sleeper); const is = (w: number) => (q -= w) < 0; if (is(H.nothing)) ev('nothing'); else if (is(H.coins)) { ev('coins'); g.spoils.toss(n.x, n.z, null, Math.round((H.purse[0] + r() * (H.purse[1] - H.purse[0])) * (1 + 0.12 * (g.tough - 1))), aim); } else if (is(H.hen)) ev('hen'); else if (is(H.mat)) { ev('mat'); this.gain(r() < 0.7 ? 'sorrel' : 'garlic', 2, n.x, n.z); } else if (is(H.item)) { ev('item'); g.spoils.toss(n.x, n.z, g.spoils.roll(1.6), 0, aim); } else { ev('sleeper'); const f = g.add('harvester', n.x + Math.sin(aim + 2.4) * 1.5, n.z + Math.cos(aim + 2.4) * 1.5, '', 0, g.levelOf((land.levels?.[0] ?? 1) + 1)); f.state = 'stalk'; f.begin(null); f.face = Math.atan2(h.x - f.x, h.z - f.z); f.keep(); } break; }
      case 'boughs': ev(); this.shake(n); break;
      case 'font': ev(); g.mend(h.max * 0.3); h.flasks = Math.min(h.st.flask.charges, h.flasks + 1); break;
      case 'post': { const L = this.nooks.filter((q) => q.k === 'post'), lit = L.filter((q) => C.used.has(this.key(q.id))).length, G = (Object.keys(GRACES) as Grace[])[L.indexOf(n) % 5]!; C.grace = { id: G, secs: CANDLE.mins * 60 }; g.equip(); ev(G); if (lit >= CANDLE.all) { ev('all'); g.spoils.toss(n.x, n.z, null, 30 + 5 * (g.tough - 1), aim); this.gem(n.x, n.z, 0.35); g.spoils.toss(n.x, n.z, g.spoils.roll(CHEST.boost, 2), 0, aim); } break; }
      case 'toll': C.used.add(key); ev(); this.toll = { n: 0, t: 1.6, x: n.x, z: n.z, ids: [] }; break;
      case 'penny': if (g.gear.coins < WISH.cost) { C.used.delete(key); ev('poor'); break; } g.gear.coins -= WISH.cost; C.wish = true; g.equip(); ev(); break;
      case 'pet': ev(n.who); break;
      case 'doll': { const H = SECRETS[stretch(land.id)], k = H.lands.reduce((a, l) => a + C.tally(`${l}:doll`), 0), at = H.at[k]; ev(String(k)); g.study(DOLLS.xp); if (at) g.spoils.toss(n.x, n.z, g.spoils.roll(1, at), 0, aim); else g.spoils.toss(n.x, n.z, null, DOLLS.coins, aim); break; }
      case 'page': ev(); g.study(10); break;
      case 'bar': case 'lift': case 'torch': case 'wheel': case 'book': case 'gates': case 'horn': ev(); g.did(n.deed!, n.x, n.z); break;
      case 'sign': g.hunt.read(); break;
      case 'dig': ev(); this.cache(n.x, n.z, aim, 3); break;
    }
  }
  /** what somebody hid: always something worth having, and a stone */
  private cache(x: number, z: number, aim: number, best: 2 | 3) { const g = this.g; g.spoils.toss(x, z, g.spoils.roll(CHEST.boost, best), 0, aim); g.spoils.toss(x, z, g.spoils.roll(CHEST.boost, 1), 0, aim); g.spoils.toss(x, z, null, Math.round(45 * (1 + 0.12 * (g.tough - 1))), aim); this.gem(x, z, 0.3); g.study(40); }
  /** out of the way. A chest that stood behind it opens by itself */
  private cleared(n: Nook) { const g = this.g, h = g.hero, C = this.C, key = this.key(n.id); if (C.found.has(key)) return; C.found.add(key); const c = CLEARS[n.k]!; this.learn(c[0], 14); g.ev.push({ t: 'nook', k: n.k, id: n.id, x: n.x, z: n.z, what: '' }); if (n.gives && !C.found.has(this.key(n.gives))) { C.found.add(this.key(n.gives)); g.ev.push({ t: 'nook', k: n.k, id: n.id, x: n.x, z: n.z, what: n.gives }); } if (n.deed) g.did(n.deed, n.x, n.z); if (n.chest) this.cache(n.x, n.z, Math.atan2(h.x - n.x, h.z - n.z), 3); }
  /** apples come down. A blow against the trunk does it as well as a push */
  private shake(n: Nook) { this.C.used.add(this.key(n.id)); const k = APPLE.n[0] + Math.floor(this.rnd() * (APPLE.n[1] - APPLE.n[0] + 1)); for (let i = 0; i < k; i++) { const a = this.rnd() * 6.283, p = { x: n.x + Math.sin(a) * (0.9 + this.rnd() * 0.9), z: n.z + Math.cos(a) * (0.9 + this.rnd() * 0.9) }; resolve(p, 0.2); this.apples.push({ id: this.ids++, x: p.x, z: p.z, fx: n.x + Math.sin(a) * 0.7, fz: n.z + Math.cos(a) * 0.7, t: -i * 0.09 }); } }
  /** a weapon went through here. hits = is this spot in its way? */
  struck(hits: (x: number, z: number, r: number) => boolean) {
    for (const n of this.nooks) if (n.k === 'boughs' && !this.done(n) && hits(n.x, n.z, 0.35)) { this.g.ev.push({ t: 'nook', k: 'boughs', id: n.id, x: n.x, z: n.z, what: 'hit' }); this.shake(n); } const q = this.goose; if (q && q.s !== 'gone' && hits(q.x, q.z, GOOSE.r)) this.catch();
  }
  /** a crate, a pot, a sack: it breaks, and now and then something was in it */
  litter(b: Thing) { const g = this.g, r = this.rnd; b.state = 'gone'; g.ev.push({ t: 'litter', kind: b.kind as 'crate' | 'pot' | 'sack', x: b.x, z: b.z }); if (r() < LITTER.coins) g.spoils.toss(b.x, b.z, null, Math.round((LITTER.purse[0] + r() * (LITTER.purse[1] - LITTER.purse[0])) * (1 + 0.12 * (g.tough - 1)))); else if (r() < LITTER.mat) this.gain((['iron', 'ash', 'sorrel', 'garlic'] as const)[Math.floor(r() * 4)]!, 1, b.x, b.z); }

  // ------------------------------------------------------------------ the bell
  private stepToll(dt: number) {
    const T = this.toll, g = this.g, h = g.hero; if (!T) return; if (h.dead || hyp(h.x - T.x, h.z - T.z) > 34) { this.callOff(); return; } if (T.t > 0) { if ((T.t -= dt) > 0) return; const W = TOLL.waves[T.n]!, more = g.company.out.length, L = W.flatMap(([k, n]) => Array.from({ length: n + (k === 'harvester' ? more : 0) }, () => k)), a0 = this.rnd() * 6.28; T.ids = L.map((k, i) => { const a = a0 + (i / L.length) * 6.283, p = { x: T.x + Math.sin(a) * TOLL.far, z: T.z + Math.cos(a) * TOLL.far }, f = g.add(k, p.x, p.z, 'toll', i, g.levelOf((land.levels?.[0] ?? 1) + 1)); f.state = 'stalk'; f.begin(null); f.face = Math.atan2(h.x - f.x, h.z - f.z); f.keep(); return f.id; }); g.ev.push({ t: 'tolled', n: T.n + 1, of: TOLL.waves.length, x: T.x, z: T.z }); return; }
    if (g.foes.some((f) => f.alive && T.ids.includes(f.id))) return; if (++T.n < TOLL.waves.length) { T.t = TOLL.gap; return; } this.toll = null; g.ev.push({ t: 'tolled', n: 0, of: TOLL.waves.length, x: T.x, z: T.z }); const aim = Math.atan2(h.x - T.x, h.z - T.z); g.spoils.toss(T.x, T.z, g.spoils.roll(CHEST.boost, 3), 0, aim); g.spoils.toss(T.x, T.z, g.spoils.roll(CHEST.boost, 1), 0, aim); g.spoils.toss(T.x, T.z, null, Math.round(50 * (1 + 0.12 * (g.tough - 1))), aim); this.gem(T.x, T.z, 0.25);
  }
  private callOff() { const T = this.toll; if (!T) return; for (const f of this.g.foes) if (f.pack === 'toll') f.gone = true; this.toll = null; }
  /** the fight is over, whoever was in it */
  calm() { this.callOff(); this.drop(); }

  // ------------------------------------------------------------------ the goose
  private stepGoose(dt: number) {
    const q = this.goose, g = this.g, h = g.hero; if (!q || q.s === 'gone') return; q.px = q.x; q.pz = q.z; const dx = q.x - h.x, dz = q.z - h.z, d = hyp(dx, dz) || 1; if (q.s === 'idle') { q.t += dt; if (Math.sin(q.t * 0.7) > 0.55) { q.face += Math.sin(q.t * 1.9) * dt; q.x += Math.sin(q.face) * dt * 0.5; q.z += Math.cos(q.face) * dt * 0.5; resolve(q, 0.4); } if (d < GOOSE.see && !h.dead) { q.s = 'run'; q.t = 0; g.ev.push({ t: 'goose', s: 'run', x: q.x, z: q.z }); } return; }
    q.t += dt; q.veer -= dt; let a = Math.atan2(dx, dz); a += Math.sin(q.t * 1.7) * 0.7; const B = land.bounds, inX = q.x < B.x0 + 5 ? 1 : q.x > B.x1 - 5 ? -1 : 0, inZ = q.z < B.z0 + 5 ? 1 : q.z > B.z1 - 5 ? -1 : 0; if (inX || inZ) a = Math.atan2(Math.sin(a) + inX * 1.6, Math.cos(a) + inZ * 1.6); if (q.veer > 0) a = q.face; q.face = turn(q.face, a, GOOSE.turn * dt);
    const v = GOOSE.speed * (d > 7 ? 0.55 : d > 4.5 ? 0.85 : 1), p = { x: q.x + Math.sin(q.face) * v * dt, z: q.z + Math.cos(q.face) * v * dt }, x = p.x, z = p.z; g.field(p, 0.4); if (hyp(p.x - x, p.z - z) > v * dt * 0.4 && q.veer <= 0) { q.face = wrap(q.face + (Math.sin(q.t * 7) > 0 ? 1.3 : -1.3)); q.veer = 0.35; } q.x = p.x; q.z = p.z;
    if (h.move?.startsWith('dash') && d < 1.0) { this.catch(); return; } if (q.t > GOOSE.life) { q.s = 'gone'; q.t = 0; this.C.used.add(this.key('goose')); g.ev.push({ t: 'goose', s: 'away', x: q.x, z: q.z }); }
  }
  /** got it: the purse comes off. The goose is fine */
  catch() { const q = this.goose, g = this.g; if (!q || q.s === 'gone') return; q.s = 'gone'; q.t = 0; this.C.used.add(this.key('goose')); g.ev.push({ t: 'goose', s: 'got', x: q.x, z: q.z }); const [a, b] = GOOSE.coins; let left = Math.round((a + this.rnd() * (b - a)) * (1 + 0.12 * (g.tough - 1))); for (let n = 0; n < 4; n++) { const k = n === 3 ? left : Math.round(left / (4 - n)); left -= k; g.spoils.toss(q.x, q.z, null, k); } if (this.rnd() < GOOSE.gem) this.gem(q.x, q.z, 0.2); }
  /** an arrow went past here */
  shot(x: number, z: number) { const q = this.goose; if (q && q.s !== 'gone' && hyp(q.x - x, q.z - z) < GOOSE.r + 0.15) { this.catch(); return true; } return false; }

  // ------------------------------------------------------------------ fishing
  private cast(i: Input, n: NodeSpot | Nook) { const g = this.g, h = g.hero, to = n.to!; g.start('cast', i); h.vx = h.vz = 0; h.face = h.aim = Math.atan2(to[0] - h.x, to[1] - h.z); this.line = { spot: n.id, x: to[0] + (this.rnd() - 0.5) * 0.8, z: to[1] + (this.rnd() - 0.5) * 0.8, s: 'cast', t: 0, wait: 0, n: 0, fish: 'gudgeon', mm: 0, pull: 0, near: 0, run: 0, calm: 1, over: 0, slack: 0, best: false, side: 0 }; }
  private pickFish(deep: boolean): FishId { const lvl = this.C.lvl('fish'), night = dark(this.g.clock), brook = land.id === 'wood', L = FISHES.filter((f) => FISH[f].lvl <= lvl && (FISH[f].brook === undefined || FISH[f].brook === brook) && (!FISH[f].night || night)); let s = 0; const w = (f: FishId) => FISH[f].odds[deep ? 1 : 0]; for (const f of L) s += w(f); let q = this.rnd() * s; for (const f of L) if ((q -= w(f)) < 0) return f; return L[0]!; }
  private stepLine(i: Input, dt: number) {
    const g = this.g, h = g.hero, l = this.line!, A = ANGLE, r = this.rnd, press = !!(i.press.use || i.press.light), ev = (s: LineStep) => g.ev.push({ t: 'line', s, x: l.x, z: l.z, ...(s === 'land' ? { fish: l.fish, mm: l.mm, best: l.best } : {}) }), to = (s: Line['s'], move?: string) => { l.s = s; l.t = 0; if (move && h.move !== move) h.begin(move); }, spot = [...this.nodes, ...this.nooks].find((n) => n.id === l.spot)!;
    l.t += dt; h.vx = h.vz = 0; h.face = h.aim = turn(h.face, Math.atan2(l.x - h.x, l.z - h.z) + l.side * 0.25, 8 * dt); if (h.move === 'cast' && l.t < 0.4) { const k = Math.min(1, 7 * dt), p = { x: h.x + (spot.x - h.x) * k, z: h.z + (spot.z - h.z) * k }; g.solid(p, h.r); h.x = p.x; h.z = p.z; } const off = hyp(i.mx, i.mz) > 0.1 && !this.held && l.s !== 'show';
    if (off && l.t > 0.15 && !(l.s === 'fight' && l.t < 0.5)) { if (l.s === 'fight') ev('slip'); this.drop(); h.begin(null); return; }
    const again = () => { l.wait = A.wait[0] + r() * (A.wait[1] - A.wait[0]); l.n = 0; to('wait', 'angle'); };
    if (l.s === 'cast') { if (l.t - dt < A.land && l.t >= A.land) ev('splash'); if (l.t >= A.cast) again(); return; }
    if (l.s === 'wait' || l.s === 'nibble') {
      if (press && l.t > 0.12) { ev('early'); again(); l.wait += 1; return; } if (l.s === 'nibble') { if (l.t > A.nibble) { l.wait = 0.5 + r() * 1.2; to('wait'); } return; } if (l.t < l.wait) return;
      if (l.n < 2 && r() < 0.5 && spot.k !== 'sunk') { l.n++; to('nibble'); ev('nibble'); return; } if (spot.k === 'sunk') { l.fish = 'chest'; l.mm = 0; } else { l.fish = this.pickFish(!!(spot as NodeSpot).deep); const [a, b] = FISH[l.fish].cm; l.mm = Math.round((a + (b - a) * r() ** 2.1) * 10); } to('bite'); ev('bite'); return;
    }
    if (l.s === 'bite') { if (press) { l.pull = 0.5; l.near = 0.22; l.run = 0; l.calm = 0.9 + r(); l.over = l.slack = 0; to('fight', 'haul'); ev('hook'); return; } if (l.t > A.bite) { ev('missed'); again(); } return; }
    if (l.s === 'show') { if (l.t > A.show) { this.line = null; h.begin(null); } return; }
    // the fight: hold to haul it in, let go when it runs
    const F = l.fish === 'chest' ? 1 : FISH[l.fish].pull, hold = i.light || !!i.held?.use /* whoever strikes with the key keeps holding the key */, run = l.run > 0 ? 1 : 0; if (run) { if ((l.run -= dt) <= 0) l.calm = 1.1 + r() * 1.7; } else if ((l.calm -= dt) <= 0 && l.near < 0.93 && l.fish !== 'chest') { l.run = 0.55 + F * 0.45 + r() * 0.35; l.side = r() < 0.5 ? -1 : 1; ev('run'); } if (!run) l.side *= Math.exp(-1.5 * dt);
    const [g0, g1] = A.green; l.pull = clamp(l.pull + (hold ? A.up * (0.72 + 0.28 * F) + run * A.run * F : -A.down * (1 - 0.55 * run * Math.min(1, F)) + run * 0.3 * F) * dt); const good = l.pull > g0 && l.pull < g1; l.near = clamp(l.near + (good ? (hold ? 1 : 0.35) * A.haul / (0.75 + F * 0.42) * (run ? 0.25 : 1) : l.pull <= g0 ? -A.lose * (0.6 + F) : hold && !run ? A.haul * 0.3 : 0) * dt);
    l.over = l.pull > 0.97 ? l.over + dt : Math.max(0, l.over - dt * 2); l.slack = l.pull < 0.04 ? l.slack + dt : 0; if (l.over > A.snap) { ev('snap'); this.used(l.spot, spot.k); this.line = null; h.begin(null); return; } if (l.slack > A.slack || l.near <= 0) { ev('slip'); again(); return; }
    if (l.near >= 1) { this.used(l.spot, spot.k); to('show', 'show'); if (l.fish === 'chest') { const n = spot as Nook, C = this.C; C.found.add(this.key(n.id)); ev('land'); g.ev.push({ t: 'nook', k: 'sunk', id: n.id, x: h.x, z: h.z, what: n.gives ?? '' }); if (n.gives) C.found.add(this.key(n.gives)); this.cache(h.x + Math.sin(h.face) * 0.5, h.z + Math.cos(h.face) * 0.5, h.face + Math.PI, 3); this.learn('fish', 20); } else { l.best = this.C.landed(l.fish, l.mm); ev('land'); this.gain(l.fish, 1, h.x, h.z, FISH[l.fish].learn); } }
  }
  /** one fewer in this place until tomorrow */
  private used(id: string, k: string) { if (k !== 'water') return; const n = SHOALS - this.fishLeft({ id }); this.C.used.add(`${this.key(id)}.${n}`); }
}
export type LineStep = 'splash' | 'nibble' | 'bite' | 'missed' | 'early' | 'hook' | 'run' | 'snap' | 'slip' | 'land' | 'in';
