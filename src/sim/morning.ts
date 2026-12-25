/** The attack on the cart: three small groups, Hob beside you for two of them, and a word about a key whenever you need one and haven't used it yet. Content in content/morning.ts, what you see in app/road.ts */
import { LESSONS, MORNING as M, type Lesson } from '../content/morning';
import { land } from './field';
import type { Input } from './bodies';
import type { Fight } from './fight';
import { inside } from './folk';
import { make, type Item } from './gear';
import { raise } from './mate';
import { clamp, hyp } from './math';

const id = (n: number) => `cart${n + 1}`;
export class Morning {
  /** which group is next or here */ n = 0; s: 'calm' | 'fight' | 'after' = 'calm'; /** what you are being told right now */ lesson: Lesson | null = null; readonly did = new Set<Lesson>(); /** how fast the world goes */ pace = 1;
  private t = M.calm[0]!; /** seconds since each of these became worth saying */ private want: Partial<Record<Lesson, number>> = {}; private walked = 0; private told = 9; private waits = 0; private fell = false; /** how often this group has got you. Every time one of them stays away */ private falls = 0; private item: Item | null = null; private late = 0; private leaves = false;
  constructor(private g: Fight) { const h = g.hero, [x, z, a] = M.up; h.x = x; h.z = z; h.face = h.aim = a; h.vx = h.vz = 0; h.begin(null); h.keep(); g.guest('hob', M.hob[0], M.hob[1]); this.shy(); /* whoever saw the ride has already seen him coming */ if (this.first) this.t = 0.05; }
  private get first() { return this.g.foes.find((f) => f.pack === 'ride'); }
  /** Hob has known Will Harker all his life */
  private shy() { const k = this.g.mate('hob'); if (k) { k.shy = this.n === 0; k.own.stance = this.n ? 'with' : 'hold'; k.post = this.n ? null : [...M.back]; } }
  /** still going on. After it only the last two words are left, and you can go wherever you want */
  get on() { return this.s !== 'after'; }
  private say(s: 'wave' | 'won' | 'leaves' | 'gone' | 'edge' | 'over' | 'again') { this.g.ev.push({ t: 'morning', s, n: this.n }); }
  private get here() { return this.g.foes.filter((f) => f.pack === id(this.n)); }
  private send() { const g = this.g; g.packs = g.packs.filter((p) => p.id !== id(this.n)); const W = M.waves[this.n]!, L = W.slice(0, Math.max(Math.min(2, W.length), W.length - this.falls)); g.packs.push({ id: id(this.n), x: M.near.x, z: M.near.z, state: 'idle', away: 0, extra: true }); L.forEach(([k, x, z], i) => { const was = i ? undefined : this.first, f = was ?? g.add(k, x, z, id(this.n), i, 1); f.pack = id(this.n); f.slot = i; f.state = 'stalk'; f.begin(null); f.delay = i * 0.5; f.face = Math.atan2(g.hero.x - f.x, g.hero.z - f.z); f.keep(); }); this.s = 'fight'; this.say('wave'); }
  /** you are on your feet again after they got you. The same ones come once more */
  private again() { const g = this.g; this.fell = false; this.falls++; g.foes = g.foes.filter((f) => f.pack !== id(this.n)); g.packs = g.packs.filter((p) => p.id !== id(this.n)); this.s = 'calm'; this.t = 2.4; this.pace = 1; this.shy(); this.say('again'); }
  private know(l: Lesson) { this.did.add(l); if (this.lesson === l) this.lesson = null; }

  step(i: Input, dt: number) {
    const g = this.g, h = g.hero, m = h.move ?? ''; if (land.id !== 'kingsacre') return; this.told += dt; if (h.dead) { this.fell = true; this.lesson = null; this.pace = 1; return; } if (this.fell) this.again();
    // ---- who comes, and what happens in between
    const far = this.leaves ? g.mate('hob') : null; if (far && far.z < M.gone) { this.leaves = false; g.guest(null); this.say('gone'); }
    if (this.s === 'calm' && (this.t -= dt) <= 0) this.send();
    else if (this.s === 'fight' && !this.here.some((f) => f.alive)) { this.say('won'); this.n++; this.falls = 0; if (this.n === 1) this.shy(); if (this.n === M.waves.length - 1) { const k = g.mate('hob'); if (k) { if (!k.up) raise(g, k, 0.5, 'self'); k.own.stance = 'hold'; k.post = [...M.goes]; k.prey = null; k.told = 0; this.leaves = true; this.say('leaves'); } } if (this.n < M.waves.length) { this.s = 'calm'; this.t = M.calm[this.n]!; } else this.end(); }
    if (this.on) { const N = M.near, x = clamp(h.x, N.x - N.w, N.x + N.w), z = clamp(h.z, N.z - N.l, N.z + N.l); if (x !== h.x || z !== h.z) { h.x = x; h.z = z; if (this.told > 9 && hyp(h.vx, h.vz) > 1) { this.told = 0; this.say('edge'); } } }
    // ---- what you have shown that you can do
    this.walked += hyp(h.x - h.px, h.z - h.pz); if (this.walked > 2.4) this.know('move'); if (h.arm.chain.includes(m) && h.mt > 0.1) this.know('strike'); if (m === h.arm.heavy && h.mt > 0.2) this.know('heavy'); if (m.startsWith('dash')) this.know('dash'); if (h.cd.q > 0) this.know('skill'); if (h.flasks < h.st.flask.charges) this.know('flask'); if (this.item && !g.spoils.lying.some((d) => d.item === this.item)) this.know('take');
    // ---- what somebody should tell you now
    const L = this.s === 'fight' ? this.here.filter((f) => f.alive) : [], close = L.some((f) => hyp(f.x - h.x, f.z - h.z) < 5.5), blow = L.some((f) => f.state === 'attack' && f.atk && !f.hitDone && f.atk.at - f.mt < 0.42 && f.atk.at - f.mt > 0.03 && inside(f, f.atk, h));
    const now: Record<Lesson, boolean> = { move: this.s === 'calm' || !close, strike: close, dash: blow || (this.lesson === 'dash' && close), heavy: this.n > 0 && close && this.did.has('strike'), skill: this.n > 0 && close && h.cd.q <= 0, flask: h.hp < h.max * M.thirsty && h.flasks > 0, take: this.s === 'after' && !!this.item, bag: this.s === 'after' && this.did.has('take') };
    let l: Lesson | null = null; for (const k of LESSONS) { if (this.did.has(k) || !now[k]) { if (this.lesson !== k) this.want[k] = 0; continue; } this.want[k] = (this.want[k] ?? 0) + dt; if (!l && this.want[k]! > M.after[k]) l = k; } if (l && (!this.lesson || LESSONS.indexOf(l) < LESSONS.indexOf(this.lesson) || !now[this.lesson])) this.lesson = l; if (this.lesson && !now[this.lesson]) this.lesson = null;
    // ---- and the world waits for you the first time a blow comes down
    this.pace = this.lesson === 'dash' && this.waits < M.most ? M.slow : 1; if (this.pace < 1) this.waits += dt / M.slow; void i; if (this.s === 'after' && (this.did.has('bag') || (this.late += dt) > M.patience)) { this.lesson = null; g.morning = null; }
  }
  /** they are all down. The last of them had something on him that fits you */
  private end() {
    const g = this.g, h = g.hero; this.n = M.waves.length - 1; this.s = 'after'; const f = this.here.sort((a, b) => hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z))[0]; this.item = make(() => g.dice(), { lvl: 1, rare: 1, party: [h.cls], base: COAT }); g.spoils.toss(f?.x ?? h.x, f?.z ?? h.z - 1.5, this.item); g.guest(null); g.story.did('cart'); this.say('over');
  }
}
/** what lies there afterwards: a carter's coat. You can see at once that you have it on */
const COAT = 'carter.chest';
