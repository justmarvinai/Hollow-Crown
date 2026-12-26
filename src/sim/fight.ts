/** The rules of a field fight. Fixed steps, no graphics, same input gives the same fight. Who does what: folk.ts moves the enemies, air.ts everything that flies or rings, heavy.ts the right button, skills.ts the abilities, kits.ts Guard, notes and Momentum, panes.ts the rose window */
import { pace, TIME } from '../content/time';
import { ABILITIES, BANNER, FEINT, JUDGE, HEAD, OATH, REQUIEM, SKILL_KEYS, SKILL_OF, SWING, type AbilityId, type SkillKey } from '../content/abilities';
import { ARM_OF, ARMS, ROLE } from '../content/arms';
import type { Cls } from '../content/look';
import { AIM, GLARE, HEROES, NAMED, BARREL, POLE, STONE, BEES, BRACE, DIZZY, FOES, GUARD, MOMENTUM, MOVES, NOTE, REMAINS, type FoeAttack, type FoeKind, type Hit, type HeroMove, type ShotDef, HANDS } from '../content/moves';
import { lesson } from '../content/nodes';
import { POWERS, TRAITS, type PowerId, type Rarity, type TraitId } from '../content/items';
import { PACKS, PERCH, POLES, RESTS, YARD, type HomeId, type PackDef } from '../content/packs';
import { ANY_FISH, FIELDWORK, FOLK, LAIRS, MULE, prepared, QUESTS, SEATED, SPOTS, HOP, TALK, type FolkId, type Spot, type QuestId } from '../content/town';
import type { Act } from '../content/text/town';
import { OFFICER_IDS, PRIZE, type OfficerId } from '../content/duel';
import { Foe, Hero, Villager, type BlastKind, type Body, type Cloud, type Decoy, type Ev, type Input, type Key, type Note, type Pack, type Rain, type Remains, type Shot, type Sleepy, type Stone, type Swarm, type Thing, type Wall, type Wave, type Wire } from './bodies';
import { land, LANDS, PLACES, resolve, START, THINGS, visit, type LandId, type PlaceId } from './field';
import { armOf, Gear, make, type Item, type Worn } from './gear';
import { Growth, type Keys } from './growth';
import * as air from './air';
import * as harrier from './harrier';
import { noteHit, type Ring } from './air';
import { dress, guard, shove, stepStones } from './brutes';
import { leftover } from './beasts';
import { lay, letGo, pegOf, stepWood, trip, type Bloom, type Pile, type Snare } from './wood';
import { Happen } from './happen';
import { Hunt } from './hunt';
import { KNOWN } from '../content/met';
import { Morning } from './morning';
import { direct, inside, spread, stepFoe, wake } from './folk';
import { during, heavyish, loaded, loop, looping, mine, press, raised, release, slipping } from './heavy';
import { KITS } from './kits';
import { Spoils, type Drop } from './loot';
import { Craft, type Crafted } from './craft';
import { Wild } from './wild';
import { EAT, GEMS, LARDER, MATS, ORES, type DishId, type MatId } from '../content/trades';
import { hyp, clamp, rng, ss, turn, wrap, type Rng } from './math';
import { Company, type Kept } from './company';
import { company, K, KW, Mate, raise, sheltered, wound } from './mate';
import { DOWN, MATES, TRICKS, type MateId, type Stance } from '../content/mates';
import * as panes from './panes';
import { V, W } from './panes';
import * as skills from './skills';
import { SKILLS } from './skills';
import { Story, type Find, type News, type Told } from './story';
export * from './bodies';

export const STEP = 1 / 120;
/** what every level of theirs adds to their health and to their blows */
export const HARDER = { hp: [0.11, 0.0018], dmg: [0.075, 0.0012] };
/** how much more somebody of this level can take, or deals. It bends upwards, because better gear and panes multiply each other */
/** company makes more people come, and each of them takes a little longer: share of health for everybody who is with you */
export const CROWD = { hp: 0.1, elite: 0.35 };
export const harder = (k: 'hp' | 'dmg', lvl: number) => 1 + HARDER[k][0]! * (lvl - 1) + HARDER[k][1]! * (lvl - 1) ** 2;
const D = Math.PI / 180;
const inArc = (dx: number, dz: number, face: number) => wrap(Math.atan2(dx, dz) - face);

/** a region as you left it. Until the field starts over, everybody is still where they were */
type Left = { round: number; foes: Foe[]; packs: Pack[]; things: Thing[]; remains: Remains[]; lying: Drop[]; stones: Stone[] };
export type Setup = { /** where it begins */ at?: LandId; /** quests and everything people know about you */ told?: Told; /** decides what the board asks for */ seed?: number; /** mornings since the start, and the hour */ day?: number; clock?: number; /** who has joined, and who of them comes along */ company?: Kept; /** the trades, and everything found and used up */ craft?: Partial<Crafted> };
/** an order: at somebody, to a place, or how to behave from now on. Without a name it is meant for everybody */
export type Order = { who?: MateId; foe?: number; at?: [number, number]; stance?: Stance };
export class Fight {
  hero: Hero; /** how far people at work can see you: less with somebody who knows how to walk */ hush = 1; foes: Foe[] = []; ev: Ev[] = []; time = 0; readonly dt = STEP; kills = 0; banner: { x: number; z: number; t: number } | null = null; notes: Note[] = []; shots: Shot[] = []; rings: Ring[] = []; waves: Wave[] = []; walls: Wall[] = []; /** the Harrier's: arrows coming down, lime, wires, and the straw man */ rains: Rain[] = []; clouds: Cloud[] = []; wires: Wire[] = []; decoy: Decoy | null = null; /** flour in the air, and millstones on their own */ flour: { x: number; z: number; r: number; t: number }[] = []; stones: Stone[] = []; /** wire, logs and crownwort on the ground */ snares: Snare[] = []; piles: Pile[] = []; blooms: Bloom[] = []; naps: Sleepy[] = []; drowsy = new Set<number>(); things: Thing[] = []; swarms: Swarm[] = []; remains: Remains[] = []; packs: Pack[] = []; /** mornings since you set out: the traders, the board and the chests go by it */ day = 0; /** how often the field has filled up again. Everybody gets stronger with it */ round = 0; /** the hour of the day, 0 to 24 */ clock: number = TIME.first; private rush = 0; calm = 0; seen = new Set<PlaceId>(); place: PlaceId | null = null; home: HomeId = 'cart'; /** the region */ at: LandId; story: Story; folk: Villager[] = []; /** who you are talking to */ talking: FolkId | null = null; private left = new Map<LandId, Left>(); private leaving = false; last: Foe | null = null; order = 0; /** what the hero owns */ gear: Gear; /** and what they have learned */ grow: Growth; spoils: Spoils; /** the four trades, food, and what has been found */ craft: Craft; /** what can be worked and touched in this region */ wild: Wild; /** what happens by itself */ happen: Happen; hunt: Hunt; /** everybody who has joined you */ company: Company; /** those of them who are here */ mates: Mate[] = []; private chat = 25; /** something borrowed from the rack in the yard: a weapon to try, abilities to try */ loan: { base?: string; keys?: Partial<Keys> } | null = null;
  private rnd: Rng; private ids = 1; private buf: { k: string; t: number } | null = null; private queue: { t: number; f: () => void }[] = []; /** hit-stop strength, a player setting */ feel = 1;
  /** field = false gives an empty field, for tests and the lab */
  constructor(seed = 1, cls: Cls = 'warden', field = true, round = 0, gear?: Gear, grow?: Growth, o: Setup = {}) { this.at = o.at ?? 'kingsacre'; visit(this.at); this.story = new Story(o.told, o.seed ?? seed); this.round = round; this.day = o.day ?? round; this.clock = o.clock ?? TIME.first; this.gear = gear ?? new Gear(cls); this.grow = grow ?? new Growth(cls); this.company = new Company(this.gear, o.company); this.story.company = this.company; this.story.down = (p) => this.packs.some((q) => q.id === p && q.state === 'done'); this.story.purse = () => this.gear.coins; this.spoils = new Spoils(this, seed); this.craft = new Craft(() => this.gear.pouch, o.craft); this.gear.all.iron = this.story.done.has('ore'); this.wild = new Wild(this, o.seed ?? seed); this.happen = new Happen(this, o.seed ?? seed); this.hunt = new Hunt(this, o.seed ?? seed); this.rnd = rng(seed); this.hero = new Hero(0, cls); const h = this.hero; h.x = START[0]; h.z = START[1]; h.face = START[2]; h.keep(); this.equip(true); if (field) this.fill(); this.wild.fresh(); this.stock(); this.muster(); }
  /** the attack on the cart, as long as it goes on */ morning: Morning | null = null;
  /** the first thing that happens to somebody new */
  wakeUp() { this.morning = new Morning(this); }
  /** nobody fights here */
  get peace() { return !!land.peace; }
  /** how strong somebody of this level is today: they keep up with you, but never beyond what this land has to give */
  levelOf(lvl: number) { const top = land.levels?.[1] ?? 1; return Math.max(1, lvl, Math.min(top, this.grow.lvl)); }
  /** what is usual here */
  get tough() { return this.levelOf(land.levels?.[0] ?? 1); }
  id() { return ++this.ids; }
  dice() { return this.rnd(); }
  /** what is in the hero's hands and on them right now, the borrowed weapon included */
  get worn(): Worn { const w = this.gear.worn; return this.loan?.base && w.weapon ? { ...w, weapon: { ...w.weapon, base: this.loan.base } } : w; }
  /** the hero put something on or took it off, or learned something */
  equip(fresh = false) {
    this.gear.more = this.story.done.has('mule') ? MULE : 0; this.gear.grew = { lvl: this.grow.lvl, panes: this.grow.panes, extra: [...this.story.extra(this.grow.lvl), ...this.craft.extra(this.hero.cls, this.grow.lvl)] }; const h = this.hero, w = this.worn, m = (h.m = this.gear.might(w)), b = HEROES[h.cls], P = m.panes, whole = fresh || h.hp >= h.max - 0.5; h.st = { ...b, hp: m.health, speed: b.speed * (1 + m.move), dash: { ...b.dash, dist: m.dash, refill: m.refill / (P.has('still') ? V('still') : 1) / (P.has('wind2') ? V('wind2') : 1), charges: b.dash.charges + (m.powers.has('third') ? 1 : 0) }, flask: { ...b.flask, heal: b.flask.heal * (1 + m.flask + (this.company.with.some((c) => c.has('dregs')) ? K('dregs') : 0)) * (P.has('still') ? W('still') : 1), perKill: b.flask.perKill * (m.traits.has('crumbs') ? TRAITS.crumbs.v : 1) } };
    h.max = m.health; h.hp = whole ? h.max : Math.min(h.hp, h.max); h.dashes = fresh ? h.st.dash.charges : Math.min(h.dashes, h.st.dash.charges); h.base = h.rate = m.swing * (1 + m.rate); h.limit = P.has('deep') ? V('deep') : P.has('more') ? V('more') : GUARD.max; h.power = Math.min(h.power, h.limit); h.keys = { ...this.grow.keys, ...this.loan?.keys }; const id = armOf(w); if (id !== h.armId || fresh) { h.armId = id; h.arm = ARMS[id]; h.chain = 0; if (h.move && h.move in ARM_OF && ARM_OF[h.move] !== id) h.begin(null); }
    for (const k of this.mates) k.dress(this.grow.lvl, fresh);
  }
  // ------------------------------------------------------------------ those who came along
  /** whoever is with you stands beside you. In the inn they sit down at their table instead */
  muster() {
    const h = this.hero, was = this.mates; this.mates = land.inside && !land.deep ? [] : this.company.beside.map((f, n) => { const old = was.find((m) => m.own === f); if (old) { old.n = n; return old; } const m = new Mate(this.id(), f, n); m.dress(this.grow.lvl, true); const a = h.face + Math.PI + [0.7, -0.7, 0][n]!, p = { x: h.x + Math.sin(a) * 1.7, z: h.z + Math.cos(a) * 1.7 }; this.solid(p, m.r); m.x = p.x; m.z = p.z; m.face = h.face; m.keep(); return m; });
  }
  /** everybody next to you, on their feet and with nothing on their mind */
  private regroup(whole = false) { this.muster(); const h = this.hero; for (const m of this.mates) { const a = h.face + Math.PI + [0.7, -0.7, 0][m.n]!, p = { x: h.x + Math.sin(a) * 1.7, z: h.z + Math.cos(a) * 1.7 }; this.solid(p, m.r); m.x = p.x; m.z = p.z; m.face = h.face; m.still(); m.post = null; if (m.own.stance === 'hold') m.own.stance = 'with'; m.hp = whole ? m.max : Math.max(m.hp, m.max * DOWN.self); if (whole) m.spared = false; m.state = 'up'; m.st = 0; m.cd = {}; m.keep(); } }
  mate(w: MateId) { return this.mates.find((m) => m.who === w) ?? null; }
  /** somebody helps for a while without having joined, or goes again */
  guest(w: MateId | null, x = this.hero.x, z = this.hero.z) { this.company.borrow(w, this.grow.lvl); this.muster(); const m = w && this.mate(w); if (m) { m.x = x; m.z = z; m.face = this.hero.face; m.keep(); } this.settleFolk(); }
  /** you point, they go. Returns who heard it */
  command(o: Order): MateId[] {
    const L = this.mates.filter((m) => !o.who || m.who === o.who); if (!L.length || this.hero.dead) return []; const f = o.foe ? this.foes.find((q) => q.id === o.foe && q.alive) : null, p = o.at ? { x: o.at[0], z: o.at[1] } : null; if (p) this.solid(p, 0.45);
    L.forEach((m, n) => { m.path = []; m.pathT = 0; if (f) { m.told = f.id; m.prey = f; m.hot = 6; if (m.own.stance === 'hold') m.own.stance = 'with'; } else if (p) { const a = this.hero.face + Math.PI / 2, k = L.length > 1 ? (n - (L.length - 1) / 2) * 1.5 : 0; m.post = [p.x + Math.sin(a) * k, p.z + Math.cos(a) * k]; m.own.stance = 'hold'; m.told = 0; m.prey = null; } else if (o.stance) { m.own.stance = o.stance; m.told = 0; m.prey = null; m.post = o.stance === 'hold' ? [m.x, m.z] : null; } });
    this.ev.push({ t: 'order', who: L.map((m) => m.who), k: f ? 'foe' : p ? 'place' : o.stance ?? 'with', id: f?.id ?? 0, x: f?.x ?? p?.x ?? this.hero.x, z: f?.z ?? p?.z ?? this.hero.z }); return L.map((m) => m.who);
  }
  /** somebody comes along, or stays at the inn */
  invite(w: MateId, on: boolean) { if (on ? !this.company.come(w) : !this.company.is(w)) return false; if (!on) this.company.stay(w); this.muster(); this.ev.push({ t: 'company', who: w, on }); return true; }
  /** somebody changed what they wear, what they know or what they are there for */
  refit(w: MateId) { this.mate(w)?.dress(this.grow.lvl); }
  /** the last blow of a chain has landed: Hob has been waiting for that */
  private chorus(f: Foe) { for (const m of this.mates) if (m.up && m.has('chorus') && (m.cd.chorus ?? 0) <= 0 && f.alive && hyp(m.x - f.x, m.z - f.z) < 9) { m.cd.chop = 0; m.cd.chorus = KW('chorus'); m.told = f.id; m.prey = f; m.hot = K('chorus'); } }
  private talkative(dt: number) {
    if (!this.mates.length || this.talking || this.hero.dead) return; const any = this.foes.some((f) => f.awake); if (any) { this.chat = Math.max(this.chat, 12); return; } if ((this.chat -= dt) > 0) return; this.chat = 55 + this.rnd() * 60; const m = this.mates[Math.floor(this.rnd() * this.mates.length)]!; this.ev.push({ t: 'say', who: m.who, k: 'idle' });
  }
  /** a legendary power, a trait */
  power(p: PowerId) { return this.hero.m.powers.has(p); }
  private trait(t: TraitId) { return this.hero.m.traits.has(t); }
  /** notes the Cantor can keep in the field */
  get most() { return (this.power('sixth') ? POWERS.sixth.v : NOTE.max) + (this.hero.has('choirs') ? V('choirs') : 0); }
  /** share of the damage you do that pays off an oath */
  get pay() { return OATH.pay / Math.sqrt(this.hero.m.hit); }
  /** take seconds off every ability */
  hasten(s: number) { const c = this.hero.cd; for (const k of SKILL_KEYS) c[k] = Math.max(0, c[k] - s); }
  later(t: number, f: () => void) { this.queue.push({ t, f }); }
  /** walls of the field, and those that stand only for a while. Moves p out and says whether it had to */
  field(p: { x: number; z: number }, r: number) { const a = resolve(p, r); return this.wild.walls(p, r) || a; }
  /** out of the walls, and no longer with a speed that goes into them: legs only walk as far as the body gets */
  stopAt(b: Body) { const x = b.x, z = b.z; if (!this.solid(b, b.r)) return false; const nx = b.x - x, nz = b.z - z, l = hyp(nx, nz); if (l > 1e-7) { const into = (b.vx * nx + b.vz * nz) / l; if (into < 0) { b.vx -= (nx / l) * into; b.vz -= (nz / l) * into; } } return true; }
  solid(p: { x: number; z: number }, r: number) {
    let hit = this.field(p, r); for (const w of this.walls) { const s = Math.sin(w.a), c = Math.cos(w.a), dx = p.x - w.x, dz = p.z - w.z, fw = dx * s + dz * c, sd = dx * c - dz * s, ox = w.d + r - Math.abs(fw), oz = w.w + r - Math.abs(sd); if (ox <= 0 || oz <= 0) continue; hit = true; if (ox < oz) { const k = (fw < 0 ? -1 : 1) * ox; p.x += s * k; p.z += c * k; } else { const k = (sd < 0 ? -1 : 1) * oz; p.x += c * k; p.z -= s * k; } } return hit;
  }
  /** health back, with everything that makes it more. Returns how much it was */
  mend(n: number, quiet = false): number {
    const h = this.hero; if (h.dead || n <= 0) return 0; if (h.has('milk')) n *= V('milk'); const a = Math.min(h.max - h.hp, n), rest = n - a; h.hp += a; if (rest > 0 && h.has('wrapped')) { const s = h.skin; h.skin = Math.min(h.max * V('wrapped'), h.skin + rest); if (h.skin > s + 1) this.ev.push({ t: 'overheal' }); }
    if (a > 0 && h.has('goodfor') && !quiet) { const q = (h.balm += a); if (q > 9) { h.balm = 0; let b: Foe | null = null, bd = 7.5; for (const f of this.foes) if (f.alive && f.state !== 'work') { const d = hyp(f.x - h.x, f.z - h.z); if (d < bd) { bd = d; b = f; } } if (b) { this.order = 0; const l = bd || 1; this.strike(b, q * V('goodfor'), noteHit(q, 14, 'light', 0.6), (b.x - h.x) / l, (b.z - h.z) / l, 'goodfor', 0.6, 0); this.ev.push({ t: 'spark', x: b.x, z: b.z }); } } } return a;
  }
  slow(f: Foe, by: number, secs: number) { const k = f.def.elite ? by * 0.45 : by; if (f.slow > 0 && f.slowBy > k) { f.slow = Math.max(f.slow, secs * 0.5); return; } f.slowBy = k; f.slow = Math.max(f.slow, secs); }
  /** something that lasted has ended */
  over(what: AbilityId) { this.ev.push({ t: 'over', what }); const h = this.hero; if (what === 'blood') { this.ev.push({ t: 'blood', on: false }); if (h.has('boil') && !h.dead) this.blast('boil', h.x, h.z, W('boil'), noteHit(V('boil'), 90, 'heavy', 5)); } }
  /** the ground splits in front of the hero */
  crack(len: number, width: number, dmg: number, from = 0.8) { const h = this.hero, s = Math.sin(h.face), c = Math.cos(h.face); this.ev.push({ t: 'crackline', x: h.x + s * from, z: h.z + c * from, a: h.face, len }); this.order = 0; for (const f of this.foes) if (f.alive) { const dx = f.x - h.x, dz = f.z - h.z, fw = dx * s + dz * c; if (fw > from && fw < from + len + f.r && Math.abs(dx * c - dz * s) < width / 2 + f.r) this.strike(f, dmg, noteHit(dmg, 100, 'heavy', 4), s, c, 'crack', 4, 0); } }
  /** the pieces that live in air.ts */
  sing(x: number, z: number, dx: number, dz: number) { air.sing(this, x, z, dx, dz); }
  leave(x: number, z: number, pitch?: number) { air.leave(this, x, z, pitch); }
  play(at: { x: number; z: number }[], charge: number, again: [number, number][] = [], heal = 0) { air.play(this, at, charge, again, heal); }
  blast(what: BlastKind, x: number, z: number, r: number, hit: Hit, but?: Foe) { air.blast(this, what, x, z, r, hit, but); }
  wake(f: Foe, now = false) { wake(this, f, now); }
  inside(f: Foe, a: FoeAttack) { return inside(f, a, this.hero); }
  dealt(m: string, n: number, dmg: number) { KITS[this.hero.cls].dealt(this, this.hero, m, n, dmg); }

  // ------------------------------------------------------------------ who and what is in the field
  private fill() {
    this.sweepUp(); this.foes = this.foes.filter((f) => f.straw); this.packs = []; this.remains = []; this.stones = []; this.people(); this.happen.fresh(); this.hunt.fresh(); this.settleFolk();
    lay(this); this.things = THINGS.map((t) => ({ id: this.id(), kind: t.kind, x: t.x, z: t.z, px: t.x, pz: t.z, hx: t.x, hz: t.z, vx: 0, vz: 0, face: this.rnd() * 6.28, roll: 0, state: 'rest', hits: new Set<number>(), left: BARREL.hits, mine: true }));
  }
  /** everything that flies, rings or lies about for a moment */
  sweepUp() { this.swarms = []; this.shots = []; this.notes = []; this.rings = []; this.waves = []; this.naps = []; this.walls = []; this.rains = []; this.clouds = []; this.wires = []; this.decoy = null; this.flour = []; this.blooms = []; for (const f of this.foes) { f.under = false; f.air = 0; if (f.march) { f.march = null; f.state = 'stalk'; f.begin(null); } } }
  private people() {
    if (this.at === 'kingsacre' && !this.foes.length) for (const [x, z] of YARD.straw) this.straw(x, z); for (const p of PACKS) if ((p.land ?? 'kingsacre') === this.at) this.gather(p);
  }
  /** one group at its place, with whoever has joined it since, and more of them if you are not alone */
  private gather(p: PackDef) {
    const lvl = this.levelOf(p.lvl); this.packs.push({ id: p.id, x: p.x, z: p.z, state: 'idle', away: 0 }); if (p.id === 'poppies') { this.poles(p, lvl); return; }
    /* large groups bring two more for each of yours, and the second has nothing on them: company makes it harder, not richer */ const n = this.company.out.length, list = [...p.foes, ...(p.later ?? []).filter((l) => l[0] <= this.round).map((l) => [l[1], l[2], l[3], p.face ?? 0] as [FoeKind, number, number, number]), ...(p.more ?? []).slice(0, n * (p.foes.length > 4 ? 2 : 1)).map((l) => [...l, p.face ?? 1.5] as [FoeKind, number, number, number])];
    list.forEach(([k, x, z, f], i) => { const q = this.add(k, p.x + x, p.z + z, p.id, i, lvl); q.face = q.hf = f ?? p.face ?? 0; q.poor = i >= list.length - n && p.foes.length > 4; q.keep(); });
  }
  /** seven poles in the poppies. Which of them are only that is different every day */
  private poles(p: PackDef, lvl: number) { const L = POLES.map((q, i) => ({ q, i, o: rng((this.day * 911 + i * 37 + this.round * 5) >>> 0)() })).sort((a, b) => a.o - b.o), real = POLE.real + Math.min(2, this.company.out.length); L.forEach(({ q: [x, z, a], i }, n) => { const f = this.add('scarecrow', p.x + x, p.z + z, p.id, i, lvl); f.face = f.hf = a; if (n >= real) { f.mock = f.poor = true; f.hp = f.max = 30; } f.keep(); }); }
  add(kind: FoeKind, x: number, z: number, pack = '', slot = 0, lvl = this.tough): Foe { const f = new Foe(this.id(), kind); const p = { x, z }; this.solid(p, f.r); f.x = f.hx = p.x; f.z = f.hz = p.z; f.pack = pack; f.slot = slot; f.rest = 0.4 + this.rnd() * 1.4; f.wob = this.rnd() * 6; f.begin('work'); f.mt = this.rnd() * 3; f.keep(); f.lvl = lvl; f.hp = f.max = Math.round(f.max * harder('hp', lvl) * (land.stern?.[0] ?? 1) * (1 + this.company.out.length * (f.def.elite ? CROWD.elite : CROWD.hp))); dress(f); this.foes.push(f); return f; }
  /** a straw figure to hit */
  straw(x: number, z: number) { const f = new Foe(this.id(), 'harvester'); f.straw = true; f.x = f.hx = x; f.z = f.hz = z; f.r = 0.34; f.hp = f.max = 1e5; f.state = 'stalk'; f.pack = ''; f.poor = true; f.face = Math.atan2(YARD.x - x, YARD.z - z); f.keep(); this.foes.push(f); return f; }
  thing(kind: Thing['kind'], x: number, z: number): Thing { const t: Thing = { id: this.id(), kind, x, z, px: x, pz: z, hx: x, hz: z, vx: 0, vz: 0, face: 0, roll: 0, state: 'rest', hits: new Set(), left: BARREL.hits, mine: true }; this.things.push(t); return t; }
  /** drop people straight into a fight around the hero: tests and the lab */
  bring(list: [FoeKind, number, number][], lvl?: number) { return list.map(([k, x, z], i) => { const f = this.add(k, x, z, 'test', i, lvl); f.state = 'stalk'; f.begin(null); f.face = Math.atan2(this.hero.x - x, this.hero.z - z); f.keep(); return f; }); }
  // ------------------------------------------------------------------ other regions, and who lives there
  /** go to another region. by = the way you come in through; without one you stand where everybody starts */
  travel(to: LandId, by?: string, stand?: [number, number, number]) {
    const h = this.hero; if (this.loan) this.giveBack(); this.quiet(); this.left.set(this.at, { round: this.round, foes: this.foes, packs: this.packs, things: this.things, remains: this.remains, lying: this.spoils.lying, stones: this.stones }); this.at = to; visit(to); this.foes = []; this.place = null; this.calm = this.rush = 0; this.talking = null; this.last = null; const was = this.left.get(to);
    if (was?.round === this.round) { this.sweepUp(); this.foes = was.foes; this.packs = was.packs; this.things = was.things; this.remains = was.remains; this.stones = was.stones; this.foes = this.foes.filter((f) => !f.wagon); this.packs = this.packs.filter((p) => p.id !== 'wagon'); this.happen.fresh(true); this.foes = this.foes.filter((f) => f.pack !== 'chase' && f.pack !== 'trail'); this.packs = this.packs.filter((p) => p.id !== 'chase' && p.id !== 'trail'); this.hunt.fresh(); this.settleFolk(); this.keepUp(); } else this.fill(); lay(this); this.spoils.lying = was?.lying ?? []; this.left.delete(to); this.wild.fresh();
    const g = land.gates.find((q) => q.id === by), [x, z, a] = stand ?? g?.spawn ?? START; h.x = x; h.z = z; h.face = h.aim = a; h.vx = h.vz = h.kx = h.kz = 0; h.begin(null); h.chain = 0; h.stop = 0; h.keep(); this.regroup(); this.leaving = true; this.ev.push({ t: 'arrive', id: to });
  }
  /** out of a duel and back to where you were, rested. Whatever didn't fit into the bag comes with you */
  comeBack(to: LandId, stand: [number, number, number], clock: number) { const h = this.hero, L = this.spoils.lying.filter((d) => d.item); h.dead = false; h.fall = null; h.calm(); this.travel(to, undefined, stand); this.clock = clock; h.hp = h.max; h.heal = 0; h.flasks = h.st.flask.charges; h.flaskPart = 0; h.spared = false; this.regroup(true); for (const d of L) this.spoils.toss(h.x, h.z, d.item!); }
  /** everybody at the place story.ts has for them */
  settleFolk() { this.folk = this.present.map(([w, s]) => { const old = this.folk.find((v) => v.who === w && v.x === s.x && v.z === s.z && v.doing === s.doing); if (old) return old; const v = new Villager(w, s.x, s.z, s.face, s.face, s.doing, !!FOLK[w].passing && s.doing !== 'crouch'); v.up = s.up ?? 0; return v; }); }
  /** who lives here, and who is only hiding here */
  private get present(): [FolkId, Spot][] { const r = this.happen.runner, q = this.company.guest?.who, L = q ? this.story.here(this.at).filter(([w]) => w !== q) : this.story.here(this.at); return r ? [...L, [r.who, { land: this.at, x: r.x, z: r.z, face: r.face, doing: 'crouch' }]] : L; }
  /** has somebody got a new place to be? near = they stand in front of you, so the screen has to go dark for it */
  moved(near = 14) { if (this.folk.some((v) => v.hop || v.up)) return null; const L = this.present, h = this.hero, far = (x: number, z: number) => hyp(x - h.x, z - h.z) > near; let any = L.length !== this.folk.length, seen = false; for (const v of this.folk) { const s = L.find(([w]) => w === v.who)?.[1]; if (s && s.x === v.x && s.z === v.z && s.doing === v.doing) continue; any = true; if (!far(v.x, v.z) || (s && !far(s.x, s.z))) seen = true; } return any ? (seen ? 'near' : 'far') : null; }
  /** the people under the tree are gone: whoever sits in it comes down */
  private descend(v: Villager, dt: number) { const s = this.story.spot(v.who); if (!s || s.up || s.land !== this.at) return; if (!v.due) this.ev.push({ t: 'hopping', x: v.x, z: v.z, up: v.up }); if ((v.due += dt) < HOP.wait) return; const n = new Villager(v.who, v.x, v.z, s.face, v.face, s.doing, false); n.up = v.up; n.hop = { t: 0, x: v.x, z: v.z, up: v.up }; n.keep(); this.folk[this.folk.indexOf(v)] = n; }
  /** while somebody talks to you, you stand still and look at them. Too close, and you take a step back */
  private listen(i: Input): Input { const h = this.hero, v = this.folk.find((q) => q.who === this.talking); if (!v) return i; const dx = h.x - v.x, dz = h.z - v.z, d = hyp(dx, dz) || 1, k = d < TALK.room ? 0.42 : 0; h.aimT = 0; return { ...i, mx: (dx / d) * k, mz: (dz / d) * k, ax: v.x, az: v.z, light: false, heavy: false, press: {} }; }
  private live(dt: number) {
    const h = this.hero; for (const v of this.folk) { v.keep(); if (v.hop) { const H = v.hop, n = (H.t += dt), u = Math.min(1, n / HOP.air), s = this.story.spot(v.who); v.up = Math.max(0, H.up + HOP.up * n - 0.5 * HOP.g * n * n); if (s) { v.x = u < 1 ? H.x + (s.x - H.x) * u : s.x; v.z = u < 1 ? H.z + (s.z - H.z) * u : s.z; } if (n >= HOP.dur) v.hop = null; if (n - dt < HOP.air && n >= HOP.air) this.ev.push({ t: 'hopped', x: v.x, z: v.z }); continue; } if (v.up) this.descend(v, dt); /* whoever has a table in front of them needs more room */ const T = v.doing === 'knead' ? 0.42 : 0, ax = v.x + Math.sin(v.home) * T, az = v.z + Math.cos(v.home) * T, bx = h.x - ax, bz = h.z - az, b = hyp(bx, bz), m = TALK.r + h.r + T; if (!v.up && b < m && b > 1e-4) { h.x = ax + (bx / b) * m; h.z = az + (bz / b) * m; } const dx = h.x - v.x, dz = h.z - v.z, d = hyp(dx, dz), on = this.talking === v.who; v.heed += ((on || d < 3.4 ? 1 : 0) - v.heed) * (1 - Math.exp(-5 * dt)); v.face = turn(v.face, on && !SEATED.has(v.doing) ? Math.atan2(dx, dz) : v.home, 3.4 * dt); v.bark -= dt; }
    const w = land.gates.find((g) => hyp(h.x - g.x, h.z - g.z) < g.r + 0.35); if (!w) this.leaving = false; else if (!this.leaving && !h.dead && h.vx * w.out[0] + h.vz * w.out[1] > 0.6 && !this.morning?.on) { this.leaving = true; this.ev.push({ t: 'way', to: w.to, at: w.at }); }
  }
  /** the sun comes up: the traders have other things, the board other jobs, and somebody has filled the chests */
  private dawn() { this.day++; this.spoils.opened.clear(); this.story.dawn(); this.craft.dawn(this.day); this.wild.fresh(); this.hunt.dawn(); this.equip(); this.ev.push({ t: 'dawn' }); }
  /** time goes by. When the field is quiet it hurries on to the next morning */
  private tick(dt: number) { const was = this.clock, left = this.calm - dt; this.clock += this.rush > 0 && left > 0 && this.calm <= TIME.rush ? (this.rush * dt * 1.5 * (1 - (this.calm / (TIME.rush / 2) - 1) ** 2)) / TIME.rush : pace(was) * dt; if (this.clock >= 24) this.clock -= 24; if (was < TIME.dawn && this.clock >= TIME.dawn && !this.rush) this.dawn(); }
  /** the field fills up again, wherever you are, and it is morning */
  newDay() { this.day++; this.round++; this.craft.dawn(this.day); this.clock = TIME.wake; this.rush = 0; this.left.forEach((l) => { l.lying = l.lying.filter((d) => d.item && d.item.rare >= 3); }); this.fill(); this.spoils.dawn(); this.story.dawn(); this.wild.fresh(); this.equip(); this.ev.push({ t: 'day', n: this.round }); }
  /** a night at the inn: up early, rested, at the fire downstairs */
  sleep() { this.home = 'horse'; this.story.rested.add('horse'); const h = this.hero, f = RESTS.find((q) => q.id === 'horse')!; if (f.land === this.at) { h.x = f.x + f.up[0]; h.z = f.z + f.up[1]; h.face = h.aim = 0; h.vx = h.vz = 0; h.keep(); } this.newDay(); this.regroup(true); h.hp = h.max; h.flasks = h.st.flask.charges; h.flaskPart = 0; h.heal = 0; h.spared = false; }

  /** something is done for good, and whoever waits for it hears about it */
  did(id: string, x = this.hero.x, z = this.hero.z) { if (!this.story.did(id)) return false; this.ev.push({ t: 'deed', id, x, z }); this.hear(); return true; }
  /** what is in the pouch matters to somebody who is waiting for it */
  stock() { this.hear(); }
  /** tell the people who asked you for something what has happened, and pay out what is finished */
  note(e: News) { this.story.note(e); this.hear(); }
  private hear() {
    this.story.stock((m) => this.gear.pouch[m] ?? 0);
    for (const s of this.story.out.splice(0)) { this.ev.push({ t: 'quest', step: s }); if (s.id === 'board' || s.what !== 'done') continue; const P = QUESTS[s.id].pay; this.reward(s.id, P.coins ?? 0, P.xp, P.item ? make(this.rnd, { lvl: Math.max(2, this.grow.lvl), rare: P.item.rare, party: [this.hero.cls], ...(P.item.kind ? { kind: P.item.kind } : {}) }) : null); if (s.id === 'ore') this.gear.all.iron = true; if (s.id === 'clock' && this.story.did('ada')) this.ev.push({ t: 'deed', id: 'ada', x: this.hero.x, z: this.hero.z }); if (P.food) { const [d, n] = P.food; this.craft.food[d] = Math.min(LARDER, (this.craft.food[d] ?? 0) + n); this.craft.quick ??= d; this.craft.known.add(d); } this.equip(); }
  }
  private reward(q: QuestId | 'board', coins: number, xp: number, item: Item | null) { this.gear.coins += coins; if (item) this.give(item); this.ev.push({ t: 'paid', quest: q, coins, xp, item }); this.study(xp); }
  /** into the bag, or at your feet if it is full */
  private give(i: Item) { if (!this.gear.add(i)) this.spoils.toss(this.hero.x, this.hero.z, i); }
  /** out of the pouch. Any fish will do, the smallest kinds first */
  private hand(m: MatId | 'fish', n: number) { const p = this.gear.pouch; for (const k of m === 'fish' ? ANY_FISH : [m]) { const t = Math.min(n, p[k] ?? 0); if (t) { p[k]! -= t; n -= t; if (!p[k]) delete p[k]; } } }
  /** what an answer or a line of talk does */
  deed(a: Act) {
    const S = this.story; if (a[0] === 'start') S.start(a[1], this.seen); else if (a[0] === 'next') { for (const [m, n] of S.owed(a[1])) this.hand(m, n); S.next(a[1]); } else if (a[0] === 'pick') S.picks[a[1]] = a[2]; else if (a[0] === 'gift') this.give(make(this.rnd, { lvl: Math.max(2, this.grow.lvl), rare: a[1], party: [this.hero.cls], kind: a[2] })); else if (a[0] === 'join') this.join(a[1]); else if (a[0] === 'free') this.happen.free(a[1]); else if (a[0] === 'did') S.did(a[1]); else if (a[0] === 'come' || a[0] === 'stay') this.invite(a[1], a[0] === 'come'); else if (a[0] === 'coins') { this.gear.coins = Math.max(0, this.gear.coins + a[1]); } else if (a[0] === 'open') this.ev.push({ t: 'open', what: a[1] }); else if (a[0] === 'tell') this.ev.push({ t: 'lair', id: a[1], told: true }); else if (a[0] === 'sleep') this.ev.push({ t: 'bed' }); else if (a[0] === 'eat') { const c = S.mealCost(a[1]); if (S.meal === a[1] || this.gear.coins < c) return; this.gear.coins -= c; S.meal = a[1]; this.equip(); this.hero.hp = Math.min(this.hero.max, this.hero.hp + this.hero.max * 0.35); } this.hear();
  }
  /** somebody decides to come along. They set off from where they stand */
  private join(w: MateId) { const v = this.folk.find((q) => q.who === w); this.company.join(w, this.grow.lvl); this.settleFolk(); this.muster(); const m = this.mate(w); if (m && v) { m.x = v.x; m.z = v.z; m.face = v.face; m.keep(); } this.equip(); this.ev.push({ t: 'joined', who: w }); }
  /** an officer is down. The first time he leaves the best thing he had and something for whoever came along. Told again at the inn it brings a little, once a day */
  won(id: OfficerId, lvl: number, told = false): { xp: number; coins: number; items: Item[]; paid: boolean } {
    const S = this.story, b = S.beaten[id], first = !b, pays = first || !told || b.told !== this.day, P = first || !told ? PRIZE[id] : PRIZE[id].again, q = (S.beaten[id] ??= { wins: 0, told: -1 }); q.wins++; if (told) q.told = this.day; for (const f of this.company.with) f.fights++; const items: Item[] = [], cls = [this.hero.cls, ...this.company.with.map((f) => MATES[f.who].cls)], add = (rare: Rarity, party: Cls[], kind?: 'weapon' | 'charm') => { const i = make(this.rnd, { lvl: Math.max(lvl, this.grow.lvl), rare, party, ...(kind ? { kind } : {}) }); items.push(i); this.give(i); };
    if (first) { add(4, [this.hero.cls]); add(3, cls); add(2, cls, 'charm'); /* whoever left something out has fought the whole of him */ for (const w of FIELDWORK[id]) if (!prepared(S.deeds, w)) add(3, cls); if (id === 'reeve') { if (!S.deeds.has('barn')) S.did('fed'); /* and the men at the west gate lift their bar */ this.did('west'); } /* the rides are open again, and somebody can take things to market */ if (id === 'huntmaster') this.did('rides'); } else if (pays) add(this.rnd() < PRIZE[id].again.epic ? 3 : 2, cls); if (pays) { this.gear.coins += P.coins; this.study(P.xp); } this.story.note({ k: 'duel', id }); this.hear(); return { xp: pays ? P.xp : 0, coins: pays ? P.coins : 0, items, paid: pays };
  }
  /** take the money for a job from the board */
  collect(n: number) { const p = this.story.collect(n, this.round); if (p) this.reward('board', p.coins, p.xp, null); return !!p; }
  /** what lies about for somebody, here and today */
  get finds(): Find[] { return this.story.finds(this.at, (id) => this.packs.some((p) => p.id === id && p.state === 'done')); }
  /** where the quest you follow goes on, if it is in this region; otherwise the way there */
  get goal() { return this.goalIn(this.at); }
  /** the same for everything on your list, with its place on it */
  goalsIn(l: LandId): { n: number; x: number; z: number }[] { return this.story.track.flatMap((q, n) => { const p = this.goalIn(l, q); return p ? [{ n: n + 1, x: p.x, z: p.z }] : []; }); }
  goalIn(l: LandId, q = this.story.follow): { x: number; z: number } | null {
    const S = this.story, g = q && S.goal(q); if (!g) return null; let to: { land: LandId; x: number; z: number } | null = null; const h = this.hero, West = 'kingsacre' as LandId;
    if (g.k === 'talk') { const p = S.spot(g.who); if (p) to = p; } else if (g.k === 'find') { const got = S.at[q]!.got, L = g.at.filter((_, n) => !got.includes(n)).map(([x, z]) => ({ land: g.land ?? West, x, z })); to = L.sort((a, b) => hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z))[0] ?? null; }
    else if (g.k === 'places') { const got = S.at[q]!.got, n = g.of.findIndex((_, i) => !got.includes(i)), p = LANDS.kingsacre.places[g.of[n]!]; if (p) to = { land: West, x: p.x, z: p.z }; } else if (g.k === 'deeds') { const L = g.of.filter(([d]) => !S.deeds.has(d)).sort((a, b) => hyp(a[1] - h.x, a[2] - h.z) - hyp(b[1] - h.x, b[2] - h.z))[0]; if (L) to = { land: g.land, x: L[1], z: L[2] }; } else if (g.k === 'pack') { const p = PACKS.find((q) => q.id === g.id)!; to = { land: p.land ?? West, x: p.x, z: p.z }; } else if (g.k === 'duel') to = LAIRS[g.id]; else if (g.k === 'deed') to = g;
    else if (g.k === 'gather') to = this.source(g.mats.find(([m, n]) => m === 'fish' || this.craft.count(m) < n)?.[0] ?? 'iron');
    else { const p = this.packs.length ? this.packs.filter((a) => a.state !== 'done' && !a.extra).sort((a, b) => hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z))[0] : null; to = { land: p ? this.at : West, x: p?.x ?? LANDS.kingsacre.start[0], z: p?.z ?? LANDS.kingsacre.start[1] }; }
    if (!to) return null; if (to.land === l) return to; /* the way out: the first gate on the shortest way there */ const seen = new Set<LandId>([l]); let L = LANDS[l].gates.map((w) => ({ w, at: w.to })); while (L.length) { const hit = L.find((o) => o.at === to!.land); if (hit) return hit.w; const next: typeof L = []; for (const o of L) if (!seen.has(o.at)) { seen.add(o.at); for (const v of LANDS[o.at].gates) next.push({ w: o.w, at: v.to }); } L = next; } return null;
  }
  /** the nearest place to get some of this. Clear stones hide in the brown rocks, fish bite off the jetty */
  private source(m: MatId | 'fish'): { land: LandId; x: number; z: number } {
    const k = m === 'fish' || MATS[m].trade === 'fish' ? 'water' : (GEMS as MatId[]).includes(m) ? ORES[MATS[m].grade]! : m, h = this.hero, of = (l: LandId) => (LANDS[l].nodes ?? []).filter((n) => n.k === k), here = !land.peace && of(this.at).length > 0, l: LandId = here ? this.at : (['kingsacre', 'upper', 'wood', 'sett'] as LandId[]).find((q) => of(q).length > 0) ?? 'kingsacre', L = of(l), up = here ? L.filter((n) => this.wild.ready(n)) : L;
    const n = (up.length ? up : L).slice().sort((a, b) => (here ? hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z) : 0))[0], [x, z] = LANDS.kingsacre.start; return { land: l, x: n?.x ?? x, z: n?.z ?? z };
  }
  /** a swarm that starts here */
  bees(x: number, z: number): Swarm { return { id: this.id(), x, z, px: x, pz: z, t: 0, next: 0.35 }; }
  packOf(f: Foe) { return this.packs.find((p) => p.id === f.pack); }

  // ------------------------------------------------------------------ one step
  step(i: Input) {
    if (this.talking) i = this.listen(i); const dt = STEP; this.time += dt; this.tick(dt); this.hero.keep(); for (const f of this.foes) f.keep(); for (const s of this.shots) { s.px = s.x; s.pz = s.z; } for (const t of this.things) { t.px = t.x; t.pz = t.z; } for (const s of this.swarms) { s.px = s.x; s.pz = s.z; }
    for (const k of land.peace ? (['flask', 'dash', 'eat'] as const) : (['flask', 'eat', 'light', 'heavy', 'q', 'e', 'r', 'dash'] as const)) if (i.press[k]) this.buf = { k, t: 0.15 }; if (this.buf && (this.buf.t -= dt) <= 0) this.buf = null; const busy = this.wild.busy; /* while the hands are busy, F and the left button belong to what they do */ if (busy) { if (this.buf?.k === 'light' || this.buf?.k === 'heavy') this.buf = null; } else if (i.press.use) this.use(i); else if (land.peace && i.press.light && this.meant(i)) this.use(i, true);
    if (this.queue.length) { const go = this.queue.filter((q) => (q.t -= dt) <= 0); this.queue = this.queue.filter((q) => q.t > 0); if (!this.hero.dead) for (const q of go) q.f(); }
    this.stepHero(i, dt); this.morning?.step(i, dt); this.wild.step(i, dt); if (this.craft.tick(dt)) { this.equip(); this.ev.push({ t: 'worn' }); } direct(this, dt); company(this, dt); skills.field(this, dt); this.happen.step(dt); this.hunt.step(dt); for (const f of this.foes) stepFoe(this, f, dt); if (this.stones.length) stepStones(this, dt); stepWood(this, dt); if (this.flour.length) { for (const c of this.flour) c.t -= dt; this.flour = this.flour.filter((c) => c.t > 0); } spread(this); air.stepNotes(this, dt); air.stepShots(this, dt); air.stepWaves(this, dt); this.stepThings(dt); this.foes = this.foes.filter((f) => !f.gone); if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null; for (const r of this.remains) r.t += dt; if (this.remains.length) this.remains = this.remains.filter((r) => r.t < REMAINS.life && !this.packs.some((p) => p.id === r.pack && p.state === 'done')); this.spoils.step(dt); this.talkative(dt); this.live(dt); this.watch(dt);
  }
  /** close enough to the straw figures to try things out */
  get yard() { return this.at === 'kingsacre' && hyp(this.hero.x - YARD.x, this.hero.z - YARD.z) < YARD.r; }
  /** take something from the rack, or an ability nobody has taught you yet */
  borrow(o: { base?: string; keys?: Partial<Keys> }) { this.loan = { base: this.loan?.base, ...o, keys: { ...this.loan?.keys, ...o.keys } }; if (this.loan.base === this.gear.worn.weapon?.base) delete this.loan.base; for (const k of SKILL_KEYS) { if (this.loan.keys![k] === this.grow.keys[k]) delete this.loan.keys![k]; this.hero.cd[k] = 0; } if (!this.loan.base && !Object.keys(this.loan.keys!).length) this.loan = null; this.equip(); this.ev.push({ t: 'loan', on: !!this.loan }); }
  giveBack() { if (!this.loan) return; this.loan = null; this.equip(); this.ev.push({ t: 'loan', on: false }); }
  /** packs, places, days */
  private watch(dt: number) {
    if (this.loan && hyp(this.hero.x - YARD.x, this.hero.z - YARD.z) > YARD.r + 1.5) this.giveBack();
    const h = this.hero; let at: PlaceId | null = null; for (const [k, p] of Object.entries(PLACES)) if (hyp(h.x - p.x, h.z - p.z) < p.r) at = k as PlaceId; if (at && at !== this.place) { const first = !this.seen.has(at); this.seen.add(at); this.ev.push({ t: 'place', id: at, first }); this.note({ k: 'place', id: at }); } const o = this.place ? PLACES[this.place] : null; if (at || !o || hyp(h.x - o.x, h.z - o.z) > o.r + 4) this.place = at;
    for (const p of this.packs) { if (p.state === 'done') continue; const L = this.foes.filter((f) => f.pack === p.id && f.alive && !f.mock); if (!L.length) { p.state = 'done'; if (p.extra) { this.ev.push({ t: 'pack', id: p.id, state: 'done' }); if (p.id === 'runner') { const r = this.happen.runner; if (r) this.ev.push({ t: 'runner', who: r.who, s: 'free', x: r.x, z: r.z }); } continue; } this.story.deeds.add(`p:${p.id}`); for (const f of this.company.with) f.fights++; this.ev.push({ t: 'pack', id: p.id, state: 'done' }); this.note({ k: 'pack', id: p.id }); continue; } const on = L.some((f) => f.awake); if (on && p.state === 'idle') { p.state = 'fight'; if (h.has('face')) panes.gather(h, V('face')); p.away = 0; this.ev.push({ t: 'pack', id: p.id, state: 'fight' }); if (L.some((f) => f.def.elite)) this.ev.push({ t: 'elite', id: L.find((f) => f.def.elite)!.id, on: true }); }
      if (p.state === 'fight') { const far = L.every((f) => hyp(f.x - h.x, f.z - h.z) > 17) && hyp(p.x - h.x, p.z - h.z) > 24; p.away = far || h.dead ? p.away + dt : 0; if (p.away > (h.dead ? 2.5 : 3)) { p.state = 'idle'; this.ev.push({ t: 'pack', id: p.id, state: 'home' }); for (const f of L) { this.free_(f); if (f.def.elite) this.ev.push({ t: 'elite', id: f.id, on: false }); f.state = 'home'; f.st = 0; f.fall = null; f.march = null; f.under = false; f.begin(null); } this.foes = this.foes.filter((f) => f.pack !== p.id || f.calls >= 0 || !f.poor); } } }
    const own = this.packs.filter((p) => !p.extra); if (!land.deep && own.length && own.every((p) => p.state === 'done') && !h.dead) { if (this.calm === 0) { this.calm = 9; this.rush = (24 + TIME.wake - this.clock) % 24 || 24; this.ev.push({ t: 'cleared', day: this.round }); } else if (!this.wild.busy && !this.talking && (this.calm -= dt) <= 0) { this.calm = 0; this.newDay(); } }
  }
  /** back on your feet at the last place you rested */
  restart() { const h = this.hero, r = RESTS.find((q) => q.id === (this.taken(this.home) ? 'cart' : this.home))!; if (r.land !== this.at) this.travel(r.land); h.dead = false; h.fall = null; h.hp = h.max; h.power = 0; h.spared = false; h.flasks = h.st.flask.charges; h.begin(null); h.chain = 0; h.x = r.x + r.up[0]; h.z = r.z + r.up[1]; h.vx = h.vz = h.kx = h.kz = 0; h.face = r.land === 'horse' || r.id === 'ada' || r.id === 'hill' ? 0 : Math.PI; h.keep(); this.quiet(); this.regroup(true); this.ev.push({ t: 'rise' }); }
  /** the fight is over, whoever was in it: they go back to work, and nothing of yours is left in the air */
  private quiet() { const h = this.hero; this.sweepUp(); this.wild.calm(); this.queue = []; this.banner = null; h.calm(); for (const p of this.packs) if (p.state === 'fight') { p.state = 'idle'; const e = this.foes.find((f) => f.pack === p.id && f.def.elite && f.alive); if (e) this.ev.push({ t: 'elite', id: e.id, on: false }); for (const f of this.foes) if (f.pack === p.id && f.alive) { this.free_(f); f.x = f.hx; f.z = f.hz; f.face = f.hf; f.hp = f.max; f.fall = null; f.state = 'work'; f.delay = 0; f.bare = f.under = false; f.march = null; dress(f); f.begin('work'); f.keep(); } } this.foes = this.foes.filter((f) => !(f.poor && f.calls < 0)); this.stones = []; }
  /** the rest place within reach, if resting would do anything */
  camp() { const h = this.hero; return h.dead || this.packs.some((p) => p.state === 'fight') ? null : RESTS.find((r) => r.land === this.at && (!r.by || this.story.deeds.has(r.by)) && hyp(r.x - h.x, r.z - h.z) < r.r) ?? null; }
  /** back to a place where you have rested before, if nobody is after you. The rules only say whether it can be done; the screen goes dark first */
  /** a place to rest that has a group of its own is theirs again every morning, until you have dealt with them */
  /** a group stands there again since this morning */
  held(id: HomeId) { return this.taken(id); }
  private taken(id: HomeId) { const r = RESTS.find((q) => q.id === id)!; if (!PACKS.some((p) => p.id === id)) return false; const was = r.land === this.at ? this : this.left.get(r.land), L = was && (was === this || was.round === this.round) ? was.packs : []; return L.find((p) => p.id === id)?.state !== 'done'; }
  mayGo(id: HomeId) { return this.story.rested.has(id) && !this.taken(id) && !this.hero.dead && !this.packs.some((p) => p.state === 'fight') && !this.wild.busy && !this.foes.some((f) => f.awake && hyp(f.x - this.hero.x, f.z - this.hero.z) < 16); }
  goHome(id: HomeId) { const r = RESTS.find((q) => q.id === id)!; if (!this.mayGo(id)) return false; const at: [number, number, number] = [r.x + r.up[0], r.z + r.up[1], id === 'cart' ? Math.PI : 0]; if (r.land !== this.at) this.travel(r.land, undefined, at); else { const h = this.hero; h.x = at[0]; h.z = at[1]; h.face = h.aim = at[2]; h.vx = h.vz = h.kx = h.kz = 0; h.begin(null); this.quiet(); h.keep(); this.regroup(); } this.ev.push({ t: 'home', id }); return true; }
  /** what F would do right now. at = where somebody clicked: of two people next to each other the one under the mouse is meant */
  reach(at?: { ax: number; az: number }) {
    const h = this.hero, far = (p: { x: number; z: number }) => hyp(p.x - h.x, p.z - h.z), d = this.spoils.hand(), down = h.dead ? undefined : this.mates.filter((m) => m.state === 'down' && far(m) < DOWN.reach).sort((a, b) => far(a) - far(b))[0]; if (down) return { k: 'help' as const, m: down }; if (d) return { k: 'loot' as const, d }; if (h.dead) return null; const f = this.finds.filter((q) => far(q) < 1.9).sort((a, c) => far(a) - far(c))[0]; if (f) return { k: 'find' as const, f }; if (this.at === 'kingsacre' && far({ x: YARD.rack[0], z: YARD.rack[1] }) < 2) return { k: 'rack' as const };
    /* somebody you look at comes before somebody at your elbow */ const near = (q: { x: number; z: number }) => (at ? hyp(q.x - at.ax, q.z - at.az) : far(q) + Math.abs(inArc(q.x - h.x, q.z - h.z, h.face)) * 0.8), v = this.folk.filter((q) => !q.passing && !q.up && !q.hop && far(q) < TALK.reach && !this.foes.some((o) => o.awake && far(o) < 14)).sort((a, c) => near(a) - near(c))[0]; if (v) return { k: 'talk' as const, v }; const wagon = this.happen.load; if (wagon) return { k: 'load' as const, w: wagon }; const s = SPOTS.find((q) => q.land === this.at && far(q) < q.r); if (s) return { k: 'spot' as const, s }; const N = this.wild.node(), K2 = this.wild.nook(); if (N && (!K2 || far(N.n) <= far(K2.n))) return { k: 'node' as const, ...N }; if (K2) return { k: 'nook' as const, ...K2 };
    const peg = this.piles.length ? pegOf(this, h) : undefined; if (peg) return { k: 'peg' as const, p: peg }; for (const o of OFFICER_IDS) { const l = LAIRS[o]; if (l.land === this.at && far(l) < l.r && this.story.hunts(o)) return { k: 'lair' as const, id: o, busy: this.packs.some((p) => p.state === 'fight') }; }
    const b = this.spoils.chest(); if (b) return { k: 'chest' as const, b }; const c = this.camp(); return c ? { k: 'rest' as const, c } : null; }
  /** is there anything a rest would do for you */
  /** in town the left button does what F does, if you click on it */
  private meant(i: Input) { const r = this.reach(i), p = r?.k === 'talk' ? r.v : r?.k === 'spot' ? r.s : r?.k === 'loot' ? r.d : r?.k === 'rest' ? r.c : r?.k === 'node' || r?.k === 'nook' ? r.n : null; return !!p && hyp(i.ax - p.x, i.az - p.z) < 1.7; }
  tired(at: HomeId) { const h = this.hero; return this.mates.some((m) => m.hp < m.max * 0.99) || h.hp < h.max || h.flasks < h.st.flask.charges || this.home !== at || h.spared; }
  private use(i: Input, click = false) { if (this.hero.dead) return; const h = this.hero, w = this.reach(click ? i : undefined); if (w?.k === 'help') { if (h.move && !h.move.startsWith('dash') && h.mt < (MOVES[h.move]?.next ?? 0)) return; this.start('help', i); h.aim = h.face = Math.atan2(w.m.x - h.x, w.m.z - h.z); h.goalId = w.m.id; return; } if (this.spoils.take()) return; if (w?.k === 'find') { this.story.take(w.f); this.ev.push({ t: 'find', quest: w.f.quest, what: w.f.what, x: w.f.x, z: w.f.z }); h.face = Math.atan2(w.f.x - h.x, w.f.z - h.z); this.hear(); return; } if (w?.k === 'talk') { this.talking = w.v.who; h.vx = h.vz = 0; h.begin(null); this.ev.push({ t: 'talk', who: w.v.who }); return; } if (w?.k === 'spot') { this.ev.push({ t: 'use', what: w.s.id }); return; } if (w?.k === 'lair') { if (!w.busy) this.ev.push({ t: 'lair', id: w.id, told: false }); return; } if (w?.k === 'peg') { h.face = h.aim = Math.atan2(w.p.x - h.x, w.p.z - h.z); letGo(this, w.p); return; } if (w?.k === 'load') { this.happen.take(); h.face = h.aim = Math.atan2(w.w.x - h.x, w.w.z - h.z); return; } if (w?.k === 'node' || w?.k === 'nook') { this.wild.use(i, w); return; } if (this.spoils.open()) { return; } const c = this.camp(); if (w?.k === 'rack') { if (!this.foes.some((f) => f.awake && hyp(f.x - h.x, f.z - h.z) < 14)) this.ev.push({ t: 'rack' }); return; } if (!c || h.move) return; const fresh = !this.story.rested.has(c.id); this.story.rested.add(c.id); if (!this.tired(c.id) && !fresh && c.sit === undefined) { if (c.id === 'cart') this.ev.push({ t: 'shop' }); return; } h.spared = false; this.home = c.id; h.flasks = h.st.flask.charges; h.flaskPart = 0; h.heal = h.max; for (const m of this.mates) { if (m.state === 'down') raise(this, m, 1, 'self'); m.hp = m.max; } this.start(c.sit === undefined ? 'rest' : 'perch', i); h.aim = h.face = Math.atan2(c.x - h.x, c.z - h.z); if (c.sit !== undefined) { h.x = c.x + Math.sin(c.sit) * PERCH; h.z = c.z + Math.cos(c.sit) * PERCH; h.vx = h.vz = 0; h.aim = h.face = c.sit; } this.ev.push({ t: 'camp', id: c.id }); }

  // ------------------------------------------------------------------ hero
  wants(k: string) { return this.buf?.k === k; }
  forget() { this.buf = null; }
  private take(...k: string[]) { if (this.buf && k.includes(this.buf.k)) { const r = this.buf.k; this.buf = null; return r; } return null; }
  private stepHero(i: Input, dt: number) {
    const h = this.hero, kit = KITS[h.cls]; if (h.stop > 0) { h.stop -= dt; return; } if (h.dead) { h.deadT += dt; this.knock(h, dt); return; } const wish = hyp(i.mx, i.mz), moving = wish > 0.1 && !(this.wild.busy && this.wild.held);
    h.aim = Math.atan2(i.ax - h.x, i.az - h.z); if (h.move === 'headsman' || h.move === 'rest' || h.move === 'slipby' || h.move === 'help' || h.move === 'perch') h.aim = h.face; h.safe -= dt; h.aimT += dt; h.chainT += dt; h.lastHit += dt; h.quick -= dt; h.busyT -= dt; h.sprung -= dt; if (h.second > 0 && (h.second -= dt) <= 0) this.echo(); if (this.trait('mending') && h.lastHit > TRAITS.mending.w! && h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * TRAITS.mending.v * dt); const cool = dt * (h.has('clear') && h.hp > h.max * 0.5 ? V('clear') : 1) * (this.loan ? 3 : 1); for (const k of SKILL_KEYS) h.cd[k] = Math.max(0, h.cd[k] - cool); if (h.dashes < h.st.dash.charges && (h.refill += dt) >= h.st.dash.refill) { h.refill = 0; h.dashes++; }
    if (h.heal > 0) { const k = Math.min(h.heal, dt * h.max * h.st.flask.heal * 1.6); h.heal -= k; this.mend(k); if (h.hp >= h.max && !h.has('wrapped')) h.heal = 0; } kit.tick(this, h, dt); skills.tick(this, h, dt); panes.tick(this, h, dt, moving); if (this.loan && h.cls === 'warden') h.power = Math.max(h.power, 60);
    const m = h.move, def = m ? MOVES[m] : undefined;
    if ((!m || (m.startsWith('dash') ? h.mt > h.st.dash.time * 0.9 : m === 'rest' ? h.mt > 0.5 : this.canDash(h, m))) && this.take('dash')) { if (h.dashes > 0) { this.dash(i, moving); return; } this.ev.push({ t: 'denied', key: 'dash' }); }
    const S = m ? SKILLS[SKILL_OF[m]!] : undefined; if (m?.startsWith('dash')) this.stepDash(dt); else if (m && ((S?.own && S.own(this, h, i, dt)) || loop(this, h, i, dt))) { /* it did everything itself */ } else if (def) this.stepMove(def, i, dt * (HANDS.has(m!) ? 1 : (m === 'drink' || m === 'stagger' || m === 'help' ? 1 : h.rate) * (h.brisk > 0 ? 1 + KW('salts') : 1)), dt, moving); else this.free(i, dt, moving);
    this.knock(h, dt); h.wall = this.stopAt(h);
  }
  /** may a dash cut this short? */
  private canDash(h: Hero, m: string) { const S = SKILLS[SKILL_OF[m]!]; if (S?.dash) return S.dash(h, m); if (m !== h.arm.heavy || h.cls !== 'warden') return true; const last = MOVES[m]!.hits[0]; return raised(h) || (!!last && h.mt > last.t1 + 0.06); }
  walk(i: Input, dt: number, k: number) { const h = this.hero, S = h.st, v = S.speed * (h.blood > 0 ? 1.15 : 1) * (h.quick > 0 ? 1 + TRAITS.stride.v : 1) * (h.brisk > 0 ? 1 + KW('salts') : 1) * (h.snared > 0 ? 0 : 1) * k, w = hyp(i.mx, i.mz) || 1, tx = (i.mx / Math.max(1, w)) * v, tz = (i.mz / Math.max(1, w)) * v, dx = tx - h.vx, dz = tz - h.vz, l = hyp(dx, dz), a = (hyp(tx, tz) > 0.1 ? S.accel : S.brake) * dt; if (l <= a) { h.vx = tx; h.vz = tz; } else { h.vx += (dx / l) * a; h.vz += (dz / l) * a; } h.x += h.vx * dt; h.z += h.vz * dt; }
  /** come to rest */
  settle(dt: number) { const h = this.hero, f = Math.exp(-16 * dt); h.vx *= f; h.vz *= f; h.x += h.vx * dt; h.z += h.vz * dt; }
  private free(i: Input, dt: number, moving: boolean) {
    const h = this.hero; if (this.act(i)) return; this.walk(i, dt, 1); h.mt += dt; if (h.aimT < 0.55) h.face = turn(h.face, h.aim, 13 * dt); else if (moving) h.face = turn(h.face, h.wall && hyp(h.vx, h.vz) > 1.2 ? Math.atan2(h.vx, h.vz) : Math.atan2(i.mx, i.mz), h.st.turn * dt); else if (Math.abs(wrap(h.aim - h.face)) > 0.75) h.face = turn(h.face, h.aim, 9 * dt);
  }
  /** start whatever was asked for; returns true if something began */
  private act(i: Input): boolean {
    const h = this.hero; if (land.peace) i = { ...i, light: false, heavy: false }; /* a button that is still held counts, whatever the hero was busy with when it went down */ if (!this.buf && (i.heavy || i.light)) this.buf = { k: i.heavy ? 'heavy' : 'light', t: STEP * 2 }; const k = this.take('light', 'heavy', 'q', 'e', 'r', 'flask', 'eat'); if (!k) return false;
    if (k === 'light') { const C = h.arm.chain, step = h.chainT < 0.42 ? h.chain % C.length : 0; this.start(C[step]!, i); h.chain = (step + 1) % C.length; return true; }
    if (k === 'flask') { if (h.flasks < 1 || h.hp >= h.max || h.heal > 0) { this.ev.push({ t: 'denied', key: 'flask' }); return false; } h.flasks--; this.start('drink', i); return true; }
    if (k === 'eat') { if (!this.craft.next) { this.ev.push({ t: 'denied', key: 'eat' }); return false; } this.start('eat', i); return true; }
    if (k === 'heavy') { press(this, h, i); return true; } return this.skill(k as SkillKey, i);
  }
  private skill(k: SkillKey, i: Input): boolean {
    const h = this.hero, id = h.keys[k], A = ABILITIES[id], S = SKILLS[id], more = id === 'cut' && h.cuts > 0 && h.cutT > 0; if (!more && (h.cd[k] > 0 || h.power < (A.need ?? 0) || (S.ready && !S.ready(this, h)))) { this.ev.push({ t: 'denied', key: k }); return false; }
    if (!more) { h.cd[k] = h.cdFull[k] = A.cool * (1 - h.m.cool) * (k === 'e' && h.has('keeper') ? 1 - W('keeper') : 1); h.power -= A.cost ?? 0; } S.go(this, h, i); return true;
  }
  /** who the hero most likely means: close to the line of sight and near */
  pick(reach: number, wide = 0.75): Foe | null { const h = this.hero; let best: Foe | null = null, bs = 1e9; for (const f of this.foes) if (f.alive) { const dx = f.x - h.x, dz = f.z - h.z, l = hyp(dx, dz) - f.r + 0.4, a = Math.abs(inArc(dx, dz, h.aim)); if (l < reach && a < wide) { const s = l + a * 2.2; if (s < bs) { bs = s; best = f; } } } return best; }
  start(m: string, i: Input | null) {
    const h = this.hero; h.begin(m); h.done.clear(); h.landed = h.fired = 0; h.cast = h.rung = false; h.aimT = 0; h.slide = 0; h.mighty = false; const d = MOVES[m]; this.order = 0; void i; if (!d) return; const want = d.slide[2]; h.slide = want;
    if (d.assist > 0) { const r = d.hits[0]!.range, best = this.pick(r + d.assist); if (best) { const l = hyp(best.x - h.x, best.z - h.z) - best.r + 0.4; h.slide = clamp(l - r * 0.62, 0.04, want + d.assist * 0.75); } } else if (want < 0) h.slide = want;
    this.ev.push({ t: 'swing', move: m, charge: 0 });
  }
  /** dt = time inside the move (faster for a Reaver in full swing), real = time outside */
  private stepMove(d: HeroMove, i: Input, dt: number, real: number, moving: boolean) {
    const h = this.hero, m = h.move!, S = SKILLS[SKILL_OF[m]!]; if (S?.during?.(this, h, i, real, moving) || during(this, h, i, real, moving) || h.move !== m) return; const t = h.mt; if (t < d.lock) h.face = turn(h.face, h.aim, 24 * real); else if (d.stroll) h.face = turn(h.face, h.aim, 9 * real);
    if (m === 'help' && t < DOWN.help && t + dt >= DOWN.help) { const o = this.mates.find((q) => q.id === h.goalId); if (o) raise(this, o, DOWN.up, 'hero'); } if (m === 'eat' && t < EAT * 0.62 && t + dt >= EAT * 0.62) this.supper(); if (m === 'perch' && t > 0.95 && (moving || i.light || i.heavy || Object.values(i.press).some(Boolean))) { h.begin('arise'); this.buf = null; return; } if (m === 'slipby') slipping(this, h, dt); if (m === 'drink') { this.walk(i, real, 0.55); if (moving) h.face = turn(h.face, Math.atan2(i.mx, i.mz), 10 * real); if (t < 0.45 && t + dt >= 0.45) { if (this.trait('dregs')) { h.dashes = h.st.dash.charges; h.refill = 0; } h.heal = h.max * h.st.flask.heal; if (this.mates.some((q) => q.has('bottle'))) for (const q of this.mates) if (q.up) { q.hp = Math.min(q.max, q.hp + q.max * K('bottle')); this.ev.push({ t: 'mateCast', id: q.id, what: 'tend', x: h.x, z: h.z, r: 0, to: q.id, tx: q.x, tz: q.z }); } if (h.has('beer')) panes.gather(h, V('beer')); if (h.has('throat')) for (let k = 0; k < V('throat'); k++) this.leave(h.x + Math.sin(k * 1.57) * 1.7, h.z + Math.cos(k * 1.57) * 1.7); this.ev.push({ t: 'heal', n: Math.round(h.heal) }); } } else if (d.stroll && moving) this.walk(i, real, d.stroll); else this.settle(real);
    const [s0, s1] = d.slide; if (s1 > s0 && t >= s0 && t < s1) { const u = (q: number) => ss(-0.25, 1, (q - s0) / (s1 - s0)), a = (u(Math.min(s1, t + dt)) - u(t)) * h.slide / (1 - u(s0)); this.advance(h, Math.sin(h.face) * a, Math.cos(h.face) * a, m === 'judgement'); }
    h.mt += dt; if (d.hits.length && !h.landed && h.mt >= d.hits[0]!.t0 && h.has('onegood') && h.power >= W('onegood') && loaded(h, m).q >= 0.98) { h.mighty = true; h.power -= W('onegood'); } d.hits.forEach((x, n) => { if (n && n === h.landed && h.mt >= x.t0) h.done.clear(); if (h.mt >= x.t0 && t < x.t1 + dt) this.sweep(x, m); if (n === h.landed && h.mt >= x.t0) { h.landed++; this.ev.push({ t: 'land', move: m, x: h.x, z: h.z, charge: m === 'headsman' ? h.power / 100 : m === 'judgement' ? h.charge / 100 : m === 'swing' || loaded(h, m).q ? h.charge : 0, part: n }); if (n === 0) S?.land?.(this, h); if (x.shock && h.charge > 0.98) this.shock(x.shock); if (m === 'ham4' && this.power('boy')) this.shock(POWERS.boy.v); if (m === 'toll' && this.power('tenor')) { const q = h.charge; this.later(0.42, () => this.stroke(q)); } if (h.move === m && n === 0) { release(this, h, m); panes.through(this, m); } } });
    if (d.shots) for (const s of d.shots) if (h.fired < d.shots.length && h.mt >= s.t && d.shots.indexOf(s) === h.fired) { h.fired++; this.shoot(s, m); } if (d.cast !== undefined && !h.cast && h.mt >= d.cast) { h.cast = true; if (S?.cast) S.cast(this, h, i); else if (h.cls === 'cantor' && h.arm.note === 'fly' && ROLE[m] !== 'heavy') this.sing(h.x + Math.sin(h.face) * 0.9, h.z + Math.cos(h.face) * 0.9, Math.sin(h.face), Math.cos(h.face)); else release(this, h, m); }
    h.aimT = 0; if (h.move === m && h.mt >= d.next) { h.chainT = 0; if (this.act(i)) return; } if (h.move !== m) return; if (d.walk > 0 && h.mt >= d.walk && moving) { h.begin(null); return; } if (h.mt >= d.dur) h.begin(null);
  }
  /** swallowed. It works from now on, in place of what you had before */
  /** eaten in peace, out of the bag. Nobody unpacks lunch while somebody swings at them */
  dine(d: DishId) { if (this.hero.dead || this.spoils.watched() || !this.craft.eat(d)) return false; this.equip(); this.mend(this.hero.max * 0.15, true); return true; }
  private supper() { const d = this.craft.next, h = this.hero; if (!d || !this.craft.eat(d)) return; this.equip(); this.mend(h.max * 0.15, true); this.ev.push({ t: 'ate', dish: d }); }
  /** everybody close by loses their footing */
  private shock(r: number) { const h = this.hero; this.ev.push({ t: 'shock', x: h.x, z: h.z, r }); for (const f of this.foes) if (f.alive && !f.def.elite && !f.straw && f.state !== 'down' && hyp(f.x - h.x, f.z - h.z) < r + f.r) { this.wake(f, true); this.stagger(f); } }
  private shoot(s: ShotDef, m: string) { const h = this.hero, L = loaded(h, m); air.loose(this, s, m, this.weight(m) * (1 + L.q * (L.dmg - 1)), L.q); }
  /** what class, Momentum and gear make of a blow with the weapon in hand */
  private weight(m: string) { const h = this.hero; return (h.cls === 'reaver' ? 1 + (h.power / 100) * MOMENTUM.dmg * (h.has('home') ? V('home') : 1) : h.cls === 'harrier' ? harrier.weight(h, m) : 1) * (mine(h, m) ? h.arm.tune?.[h.cls] ?? 1 : 1) * (this.trait('grip') && heavyish(m) ? 1 + TRAITS.grip.v : 1) * (h.mighty && heavyish(m) ? 1 + V('onegood') : 1); }
  /** move without walking through people or walls */
  advance(b: Body, dx: number, dz: number, over = false) { const x0 = b.x, z0 = b.z; b.x += dx; b.z += dz; this.solid(b, b.r); if (over) return; for (const f of this.foes) if (f.alive && f.state !== 'down' && f !== b) { const x = b.x - f.x, z = b.z - f.z, l = hyp(x, z), m = b.r + f.r + 0.12; if (l < m && l > 1e-4) { /* already inside somebody: out again bit by bit */ const was = hyp(x0 - f.x, z0 - f.z), to = was > m - 1e-3 ? m : Math.min(m, Math.max(l, was) + 0.08); b.x = f.x + (x / l) * to; b.z = f.z + (z / l) * to; } } }
  sweep(x: Hit, m: string) {
    const h = this.hero, L = loaded(h, m), big = m === 'swing', q = L.q, own = mine(h, m), range = (x.range + (m === 'whirl' && this.power('longer') ? POWERS.longer.v : 0) + q * L.range + (big ? h.charge * SWING.range : 0)) * (own && h.has('rows') ? V('rows') : 1), u = clamp((h.mt - x.t0) / Math.max(1e-6, x.t1 - x.t0)), cur = (x.from + (x.to - x.from) * u) * D, dir = Math.sign(x.to - x.from), whole = Math.abs(x.to - x.from) >= 359, quick = x.t1 - x.t0 < 0.02 || !!x.width, fs = Math.sin(h.face), fc = Math.cos(h.face); let hit = 0, sum = 0;
    const inside = (bx: number, bz: number, r: number) => { const dx = bx - h.x, dz = bz - h.z, l = hyp(dx, dz); let ok = l < range + r; if (x.width) { const fw = dx * fs + dz * fc; ok = fw > -0.35 && fw < range + r && Math.abs(dx * fc - dz * fs) < x.width / 2 + r; } else if (ok && !whole) { const a = inArc(dx, dz, h.face), pad = Math.atan2(r, Math.max(l, 0.5)) + 0.06, lo = Math.min(x.from, x.to) * D - pad, hi = Math.max(x.from, x.to) * D + pad; ok = a > lo && a < hi && (quick || (a - cur) * dir < pad); if (l < 0.35 + r && Math.abs(a) < 2.4) ok = true; } if (!ok && x.ring) { const cx = h.x + fs * (range - 0.9), cz = h.z + fc * (range - 0.9); ok = hyp(bx - cx, bz - cz) < x.ring + r; } return ok; };
    const side = whole || quick ? 0 : dir * 0.5, many = big ? Math.min(SWING.most, SWING.per * Math.max(0, this.foes.filter((f) => f.alive && inside(f.x, f.z, f.r)).length - 1)) : 0, mul = this.weight(m) * (1 + many) * (big ? 1 + h.charge * (SWING.dmg - 1) : 1);
    for (const f of this.foes) {
      if (!f.alive || h.done.has(f.id) || !inside(f.x, f.z, f.r)) continue; h.done.add(f.id); const dx = f.x - h.x, dz = f.z - h.z, l = hyp(dx, dz); let dmg = x.dmg * mul * (1 + q * (L.dmg - 1)); if (m === 'judgement') dmg += h.charge * JUDGE.perGuard; if (m === 'headsman') dmg += h.power * HEAD.perMomentum;
      const away = x.width ? h.face + clamp(wrap(Math.atan2(dx, dz) - h.face), -0.4, 0.4) : Math.atan2(dx, dz), kx = Math.sin(away + side), kz = Math.cos(away + side); sum += this.strike(f, dmg, x, kx, kz, m, x.knock * (1 + q * (L.knock - 1)) * (whole ? clamp(1.25 - l / (range * 1.6), 0.6, 1.2) : 1), side); hit++; this.last = f;
    }
    for (const q of this.stones) if (!h.done.has(q.id) && inside(q.x, q.z, STONE.r)) { h.done.add(q.id); shove(this, q, q.x - h.x + Math.sin(h.face) * 2, q.z - h.z + Math.cos(h.face) * 2, STONE.push + x.knock * 0.3); h.stop = Math.max(h.stop, 0.05 * this.feel); }
    for (const b of this.things) if (b.state === 'rest' && !h.done.has(b.id) && inside(b.x, b.z, BARREL.r)) { h.done.add(b.id); const a = Math.atan2(b.x - h.x, b.z - h.z); this.kick(b, Math.sin(whole ? a : a * 0.4 + (h.face + wrap(a - h.face)) * 0.6), Math.cos(whole ? a : a * 0.4 + (h.face + wrap(a - h.face)) * 0.6), BARREL.kick + x.knock * 0.75 * (1 + q * 0.4), true); h.stop = Math.max(h.stop, 0.03 * this.feel); }
    this.wild.struck(inside); if (this.snares.length) trip(this, inside); for (const p of this.piles) if (p.t < 0 && inside(p.x + Math.sin(p.a) * 0.9, p.z + Math.cos(p.a) * 0.9, 0.3)) letGo(this, p); if (hit) { h.stop = Math.max(h.stop, (x.stop + q * L.stop) * this.feel); this.dealt(m, hit, sum); if (hit >= TRAITS.busy.w! && h.busyT <= 0 && this.trait('busy')) { h.busyT = 2; this.hasten(TRAITS.busy.v); } }
  }
  /** the bell sounds once more, by itself */
  private stroke(q: number) { const h = this.hero, x = MOVES.toll!.hits[0]!, keep = [h.charge, new Set(h.done)] as const; h.charge = q; h.done.clear(); this.order = 0; this.sweep({ ...x, dmg: x.dmg * POWERS.tenor.v }, 'toll'); this.ev.push({ t: 'land', move: 'toll', x: h.x, z: h.z, charge: q, part: 1 }); if (q > 0.98) this.shock(x.shock!); h.charge = keep[0]; h.done = keep[1]; }
  /** the Headsman comes down a second time */
  private echo() { const h = this.hero; const x = MOVES.headsman!.hits[0]!; h.done.clear(); this.order = 0; this.sweep({ ...x, from: -180, to: 180, dmg: (x.dmg + h.power * HEAD.perMomentum) * POWERS.twice.v }, 'twice'); this.ev.push({ t: 'land', move: 'headsman', x: h.x, z: h.z, charge: h.power / 100, part: 1 }); }
  /** one blow against one person. from = where it came from, to tell front from back */
  strike(f: Foe, dmg: number, x: Hit, kx: number, kz: number, m: string, knock: number, side: number, from: { x: number; z: number } = this.hero): number {
    if (!f.alive) return 0; const h = this.hero, elite = !!f.def.elite, own = mine(h, m), mad = m === 'mad', back = !mad && m !== 'chord' && m !== 'barrel' && Math.abs(inArc(from.x - f.x, from.z - f.z, f.face)) > 1.9 && f.state !== 'work'; if (back) dmg *= 1.25 + h.m.back + (own ? h.arm.back ?? 0 : 0); if (this.mates.length && this.power('lead')) dmg *= 1 + POWERS.lead.v * this.mates.length; if (this.story.knows(f.kind)) dmg *= 1 + KNOWN.more; if (own && h.arm.finish && f.hp < f.max * h.arm.finish[1]) dmg *= 1 + h.arm.finish[0]; const luck = this.rnd() < h.m.crit + (h.cls === 'harrier' ? (h.power / 100) * AIM.crit : 0), crit = !mad && (luck || panes.certain(h, f, back)); dmg *= h.m.hit; if (h.glare > 0) dmg *= 1 - GLARE.weak; if (crit) dmg *= 1 + h.m.critd + (h.has('deepcut') ? V('deepcut') : 0); const fresh = f.hp >= f.max; if (fresh && this.trait('opener')) dmg *= 1 + TRAITS.opener.v; if (f.hp < f.max * TRAITS.finisher.w! && this.trait('finisher')) dmg *= 1 + TRAITS.finisher.v; if (h.sprung > 0 && this.trait('spring')) { dmg *= 1 + TRAITS.spring.v; h.sprung = Math.min(h.sprung, 0.12); }
    if (this.banner && this.power('standard') && hyp(h.x - this.banner.x, h.z - this.banner.z) < BANNER.radius) dmg *= 1 + POWERS.standard.v; if (f.state === 'down') dmg *= 0.75; if (f.state === 'dizzy') dmg *= DIZZY.dmg; if (f.state === 'home') dmg *= 0.5; if (!mad) dmg *= panes.deal(this, f, m); dmg *= 0.92 + this.rnd() * 0.16; if (own && !elite && !f.straw && f.hp - dmg < f.max * POWERS.timber.v && this.power('timber')) dmg = Math.max(dmg, f.hp); if (!mad) { f.sore = 0; f.soreT = 2.5; if (m === h.arm.chain[h.arm.chain.length - 1]) this.chorus(f); }
    return this.land(f, dmg, x, kx, kz, m, knock, side, { back, crit, fresh, mad });
  }
  /** what a blow does once it is known how hard it is. by = one of those with you */
  land(f: Foe, dmg: number, x: Hit, kx: number, kz: number, m: string, knock: number, side: number, o: { back: boolean; crit: boolean; fresh?: boolean; mad?: boolean; by?: Mate }): number {
    if (!f.alive) return 0; { const G = guard(this, f, dmg, x, kx, kz); dmg = G.dmg; if (G.x !== x) { knock = Math.min(knock, G.x.knock); x = G.x; } if (f.under) return 0; } const h = this.hero, elite = !!f.def.elite, { back, crit, fresh, mad, by } = o; f.hp -= dmg; f.stop = x.stop * this.feel * (elite ? 0.5 : 1) + this.order * 0.008; const kill = f.hp <= 0 && !f.straw; this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: kx, dz: kz, force: x.force, dmg: Math.round(dmg), back, crit, move: m, kill, order: this.order++, side, ...(by ? { by: by.id } : {}) });
    if (f.straw) { f.kx += kx * Math.min(9, knock + 1.5); f.kz += kz * Math.min(9, knock + 1.5); f.st = 0; f.seq++; if (f.hp < f.max * 0.2) f.hp = f.max; if (!by) panes.landed(this, f, m, x, crit, dmg); return dmg; }
    if (f.state === 'sleep' && !kill && !f.snore && !by && this.power('minutes')) { f.snore = true; panes.landed(this, f, m, x, crit, dmg); return dmg; } this.wake(f, true); if (f.state === 'sleep') { f.state = 'stalk'; f.begin(null); f.rest = 0.4; } f.kx += (kx * knock) / f.def.mass; f.kz += (kz * knock) / f.def.mass; const push: [number, number, number] = [kx * knock * 0.75, x.lift + (kill ? 0.9 : 0), kz * knock * 0.75]; const set = f.state === 'attack' && !!f.atk && f.mt > f.atk.lock - 0.12; if (!elite) f.poise -= x.poise * (set ? 0.45 : 1); else if (f.firm <= 0) f.poise -= (x.poise * (set ? 0.45 : 1)) / (1 + DIZZY.share * this.mates.length); f.poiseT = elite ? 4 : 1.6; // someone already swinging is hard to stop
    if (kill) { this.kill(f, push, (x.force === 'heavy' && f.hp < -f.max * 0.3) || elite, m, by); if (m === 'headsman' || m === 'twice') { h.cd.r = 0; this.ev.push({ t: 'again', key: 'r' }); } return dmg; } if (f.state === 'down') { f.st = Math.min(f.st, 0.35); f.fall = { push, height: 0.5, spin: 2, id: this.id() }; if (!by) panes.landed(this, f, m, x, crit, dmg); return dmg; }
    const force = by ? x.force : x.force === 'medium' && h.has('full') && h.power >= V('full') ? 'heavy' : fresh && x.force === 'light' && h.has('intro') && !mad ? 'medium' : x.force; if (elite) { if (f.poise <= 0 && f.state !== 'dizzy' && f.firm <= 0) this.daze(f, DIZZY.broken, true); } else if (force === 'heavy' || f.poise < -f.def.poise * 2) this.drop(f, push); else if (force === 'medium' || f.poise <= 0) this.stagger(f); if (!by) panes.landed(this, f, m, x, crit, dmg); return dmg;
  }
  free_(f: Foe) { f.under = false; f.march = null; if (f.state === 'attack' && f.atk && !f.hitDone && f.mad <= 0 && this.hero.has('excuse') && !(this.hero.rest.excuse! > 0)) { this.hero.rest.excuse = 0.4; this.hasten(V('excuse')); } f.token = false; f.atk = null; f.carried = false; f.pulled = false; f.flee = 0; }
  stagger(f: Foe) { if (f.straw) return; if (f.def.elite) { if (f.firm <= 0) this.daze(f, DIZZY.broken, true); return; } this.free_(f); f.state = 'stagger'; f.st = 0; f.poise = f.def.poise; f.begin('stagger'); f.vx = f.vz = 0; }
  daze(f: Foe, secs: number, broken: boolean) { this.free_(f); f.state = 'dizzy'; f.st = -secs * (this.hero.has('weather') ? V('weather') : 1); f.poise = f.def.poise; if (f.def.elite) f.firm = Math.max(f.firm, -f.st + DIZZY.firm); f.begin('dizzy'); f.vx = f.vz = 0; this.ev.push({ t: 'dizzy', id: f.id, broken }); }
  /** sent to sleep on their feet */
  doze(f: Foe, secs: number) { this.free_(f); f.snore = false; f.state = 'sleep'; f.st = -secs; f.poise = f.def.poise; f.begin('sleep'); f.vx = f.vz = 0; this.ev.push({ t: 'asleep', id: f.id }); }
  drop(f: Foe, push: [number, number, number]) { this.free_(f); if (f.def.bug) this.ev.push({ t: 'onback', id: f.id }); f.march = null; f.state = 'down'; f.st = 0; f.poise = f.def.poise; f.begin(null); f.vx = f.vz = 0; f.fall = { push, height: 0.62 + this.rnd() * 0.25, spin: (this.rnd() - 0.5) * 7, id: this.id() }; }
  kill(f: Foe, push: [number, number, number], big: boolean, m = '', by?: Mate) {
    this.free_(f); f.state = 'dead'; f.st = 0; f.big = big; f.mad = f.held = f.tow = 0; f.begin(null); f.fall = { push: big && !f.def.elite ? [push[0] * 1.25, push[1] + 1.2, push[2] * 1.25] : push, height: 0.55 + this.rnd() * 0.35, spin: (this.rnd() - 0.5) * 8, id: this.id() }; if (f.mock) { this.ev.push({ t: 'jump', id: f.id }); return; } this.kills++; { const w = this.story.felled(f.kind); if (w) this.ev.push({ t: 'known', kind: f.kind, what: w }); } this.happen.fell(f); this.hunt.fell(f); const h = this.hero; if (by && !h.dead) this.learn(f); else if (!h.dead) { this.mend(h.m.kill, true); if (h.armId === 'great' && this.power('closing')) h.primed = true; if (this.power('away')) h.dashes = Math.min(h.st.dash.charges, h.dashes + POWERS.away.v); if (this.trait('stride')) h.quick = 2; if (h.harvest > 0) { const add = Math.min(h.has('evening') ? V('evening') : 1, 12 - h.harvestSum); if (add > 0) { h.harvest += add; h.harvestSum += add; } } this.learn(f); } this.note({ k: 'kill', kind: f.kind, elite: !!f.def.elite }); this.spoils.fall(f); if (h.flasks < h.st.flask.charges && (h.flaskPart += f.def.elite ? 1 : h.st.flask.perKill) >= 1) { h.flaskPart = 0; h.flasks++; }
    if (f.def.elite) { this.ev.push({ t: 'elite', id: f.id, on: false }); for (const o of this.foes) if (o.pack === f.pack && o.calls < 0 && o.alive) o.rest += 1.5; } leftover(this, f); if (!big && f.kind !== 'binder' && !f.def.beast && this.foes.some((o) => o.kind === 'binder' && o.alive && o.pack === f.pack)) this.remains.push({ x: f.x + push[0] * 0.12, z: f.z + push[2] * 0.12, t: 0, kind: f.kind, pack: f.pack, id: f.id, hx: f.hx, hz: f.hz, hf: f.hf, lvl: f.lvl }); if (!by) panes.killed(this, f, m);
  }
  /** what a fight teaches */
  private learn(f: Foe) { if (f.poor) return; const g = this.grow, n = lesson(f.named ? 'named' : f.kind, f.lvl, g.lvl); this.study(n, f); }
  /** experience, wherever it comes from */
  /** whoever hasn't met you yet keeps up with you while you get better */
  private keepUp() { for (const f of this.foes) { if (f.state !== 'work' || f.straw || f.mock || !f.pack || this.packs.some((p) => p.id === f.pack && p.state === 'fight')) continue; const n = this.levelOf(f.lvl), k = harder('hp', n) / harder('hp', f.lvl); if (n === f.lvl) continue; f.lvl = n; f.max = Math.round(f.max * k); f.hp = Math.round(f.hp * k); } }
  study(n: number, f?: Foe) { const h = this.hero, g = this.grow; if (!n || g.lvl >= 40) return; this.ev.push({ t: 'xp', n }); const up = g.learn(n); if (!up) return; this.equip(); h.hp = h.max; h.flasks = h.st.flask.charges; this.keepUp(); this.ev.push({ t: 'level', lvl: g.lvl, n: up }); for (const o of this.foes) if (o.awake && !o.def.elite && o !== f && hyp(o.x - h.x, o.z - h.z) < 4.5) this.stagger(o); }
  slam(f: Foe, dx: number, dz: number, dmg: number) { dmg = Math.round(dmg * this.hero.m.hit * (this.hero.has('walls') ? V('walls') : 1)); f.hp -= dmg; this.ev.push({ t: 'slam', id: f.id, x: f.x, z: f.z }); this.ev.push({ t: 'hit', id: f.id, x: f.x, z: f.z, dx: -dx, dz: -dz, force: 'medium', dmg, back: false, move: 'slam', kill: f.hp <= 0, order: 0, side: 0 }); f.kx = -dx * 1.5; f.kz = -dz * 1.5; f.tow = 0; const push: [number, number, number] = [-dx * 1.6, 1.4, -dz * 1.6]; if (f.hp <= 0) this.kill(f, push, false); else if (!f.def.elite) this.drop(f, push); }
  knock(b: Body, dt: number) { const k = Math.exp(-6.5 * dt); b.x += b.kx * dt; b.z += b.kz * dt; b.kx *= k; b.kz *= k; }

  private dash(i: Input, moving: boolean) {
    const h = this.hero, S = h.st.dash, a = moving ? Math.atan2(i.mx, i.mz) : h.aim, rel = wrap(a - h.face), fighting = h.aimT < 0.9; if (looping(h)) this.ev.push({ t: 'loop', move: h.move!, on: false }); if (h.move === 'under') this.ev.push({ t: 'over', what: 'under' }); if (h.snared > 0) { h.snared = 0; this.ev.push({ t: 'free' }); } h.dashes--; if (h.dashes === S.charges - 1) h.refill = 0; h.dir = [Math.sin(a), Math.cos(a)]; h.safe = S.safe; h.slipped = false; h.sprung = S.time + TRAITS.spring.w!; h.vx = h.vz = h.kx = h.kz = 0; h.charge = 0; h.done.clear(); h.cut = h.cls === 'reaver' && (h.power >= (h.has('elbows') ? V('elbows') : MOMENTUM.cut) || h.blood > 0);
    let m = 'dashF'; if (fighting && Math.abs(rel) > 2.25) m = 'dashB'; else if (fighting && Math.abs(rel) > 0.8) m = rel > 0 ? 'dashL' : 'dashR'; else h.face = a; h.begin(m); this.ev.push({ t: 'dash', x: h.x, z: h.z, dx: h.dir[0], dz: h.dir[1], cut: h.cut }); if (h.cls === 'cantor') this.leave(h.x, h.z);
  }
  private stepDash(dt: number) {
    const h = this.hero, S = h.st.dash, T = S.time, u = (q: number) => 1 - (1 - clamp(q / T)) ** 1.7, a = (u(h.mt + dt) - u(h.mt)) * S.dist; h.x += h.dir[0] * a; h.z += h.dir[1] * a; h.mt += dt; h.vx = h.dir[0] * (a / dt) * 0.6; h.vz = h.dir[1] * (a / dt) * 0.6;
    if (h.cut) for (const f of this.foes) if (f.alive && !h.done.has(f.id) && hyp(f.x - h.x, f.z - h.z) < 0.95 + f.r) { h.done.add(f.id); this.order = 0; this.strike(f, MOMENTUM.cutDmg, noteHit(MOMENTUM.cutDmg, 34, 'medium', 2, 0.03), h.dir[0], h.dir[1], 'dashcut', 2, 0.5); this.dealt('dashcut', 1, MOMENTUM.cutDmg); }
    if (this.power('stile')) for (const f of this.foes) if (f.alive && !f.def.elite && !f.straw && f.state !== 'down' && !h.done.has(f.id) && hyp(f.x - h.x, f.z - h.z) < POWERS.stile.v + f.r) { h.done.add(f.id); this.wake(f, true); this.drop(f, [h.dir[0] * 3.2, 2.2, h.dir[1] * 3.2]); }
    if (h.mt < T) return; h.land = 0; if (h.has('feet') && h.cls === 'cantor') this.leave(h.x, h.z); if (h.cls === 'harrier' && this.power('dog')) harrier.dog(this); if (this.buf?.k === 'light') { this.buf = null; const C = h.arm.chain, n = h.has('follow') ? C.length - 1 : h.arm.after; h.chain = (n + 1) % C.length; this.start(C[n]!, null); return; }
    h.vx = h.dir[0] * h.st.speed * 0.8; h.vz = h.dir[1] * h.st.speed * 0.8; const p = this.buf; h.aimT = Math.min(h.aimT, 5); h.begin(null); this.buf = p;
  }

  /** what a raised weapon, a held heavy or an ability keeps out: share of the blow, degrees to each side, and whether it was timed to the moment */
  private cover(): { soak: number; arc: number; perfect: boolean; aside: boolean } {
    const h = this.hero, a = h.arm, c = { soak: 0, arc: 0, perfect: false, aside: false }; if (raised(h)) { if (h.cls === 'warden') { c.perfect = h.braceT < panes.early(h); c.soak = a.block?.[0] ?? 0; c.arc = a.block?.[1] ?? 0; } else c.perfect = !!a.parry && h.braceT < a.parry; if (c.perfect) c.arc = Math.max(c.arc, 75); }
    if (looping(h) && a.loop!.guard) { c.soak = a.loop!.guard; c.arc = Math.abs(a.loop!.hit!.to - a.loop!.hit!.from) >= 359 ? 180 : 80; c.aside = true; } if (h.move === 'lowwall') { c.soak = 1; c.arc = 80; c.aside = true; } if (h.has('landing') && h.land < V('landing') && c.soak < 0.9) { c.soak = 0.9; c.arc = 85; } if (c.arc && h.has('shoulders')) c.arc += V('shoulders'); if (c.arc && h.has('keep') && h.power >= V('keep')) c.arc = 181; return c;
  }
  hurt(dmg: number, dx: number, dz: number, heavy: boolean, by: Foe | null, shot: Shot | null = null) {
    const h = this.hero; if (h.dead) return false; if (h.safe > 0) { if (!h.slipped && h.move?.startsWith('dash')) { h.slipped = true; this.ev.push({ t: 'dodge', x: h.x, z: h.z }); if (this.trait('clear')) this.hasten(TRAITS.clear.v); if (this.trait('slip')) h.dashes = Math.min(h.st.dash.charges, h.dashes + 1); panes.slipped(this, by); } return false; }
    if (h.feint > 0) { h.feint = 0; h.sure = FEINT.sure; h.safe = 0.4; this.ev.push({ t: 'missed', x: h.x, z: h.z }); if (by && !shot) { if (!by.def.elite) this.stagger(by); if (h.has('stepin')) { h.sure += V('stepin'); const p = { x: by.x - dx * (by.r + 0.9), z: by.z - dz * (by.r + 0.9) }; if (!this.solid({ ...p }, h.r)) { this.ev.push({ t: 'slip', x: h.x, z: h.z, tx: p.x, tz: p.z }); h.x = p.x; h.z = p.z; h.face = Math.atan2(by.x - h.x, by.z - h.z); } } } return false; }
    dmg *= harder('dmg', by?.lvl ?? this.tough) * (land.stern?.[1] ?? 1) * (by?.named ? NAMED.dmg : 1) * h.m.soak * panes.take(this, by) * (by && by.weak > 0 ? 1 - by.weakBy : 1) * (sheltered(this, h) ? 1 - TRICKS.apron.soft : 1); if (this.trait('steady') && h.hp < h.max * TRAITS.steady.w!) dmg *= 1 - TRAITS.steady.v; if (this.trait('padded') && h.lastHit > TRAITS.padded.w!) dmg *= 1 - TRAITS.padded.v; if (this.power('room')) { let n = 0; for (const f of this.foes) if (f.awake && hyp(f.x - h.x, f.z - h.z) < 4 + f.r) n++; dmg *= 1 - Math.min(POWERS.room.w!, n * POWERS.room.v); } const C = this.cover(), front = Math.abs(inArc(-dx, -dz, h.face)) < C.arc * D, twice = h.dare > 0 ? 2 : 1, halt = (s: number) => { h.stop = s * this.feel; if (by && !shot) by.stop = s * this.feel; };
    if (front && (C.soak > 0 || C.perfect)) {
      const perfect = C.perfect, sent = !!shot && !!by && (perfect || h.has('sender') || (h.move === 'lowwall' && h.has('wallback')) || (h.move === 'twirl' && this.power('manners'))); if (shot && C.aside && !sent) { this.ev.push({ t: 'aside', x: h.x - dx * 0.8, z: h.z - dz * 0.8, dx, dz }); panes.stopped(this, by, true); return true; }
      this.ev.push({ t: 'block', dx, dz, perfect, x: h.x - dx * 0.55, z: h.z - dz * 0.55 }); if (h.cls === 'warden') panes.gather(h, (perfect ? GUARD.perfect : GUARD.blocked) * twice); if (raised(h)) h.charge = perfect ? 1 : Math.min(1, h.charge + BRACE.charge); halt(perfect ? 0.1 : 0.045); const mine = h.move === 'lowwall' ? 0.5 : 1; h.kx += dx * (perfect ? 0.6 : 2.4) * mine; h.kz += dz * (perfect ? 0.6 : 2.4) * mine; panes.stopped(this, by, !!shot);
      if (perfect && this.power('ringing')) { this.ev.push({ t: 'toll', x: h.x, z: h.z, r: POWERS.ringing.v }); for (const f of this.foes) if (f.alive && f !== by && !f.def.elite && f.state !== 'down' && hyp(f.x - h.x, f.z - h.z) < POWERS.ringing.v + f.r) { this.wake(f, true); this.stagger(f); } }
      if (sent) { const l = hyp(by!.x - h.x, by!.z - h.z) || 1; this.shots.push({ ...shot!, id: this.id(), x: h.x - dx * 0.7, z: h.z - dz * 0.7, px: h.x - dx * 0.7, pz: h.z - dz * 0.7, vx: ((by!.x - h.x) / l) * 24, vz: ((by!.z - h.z) / l) * 24, t: 0, life: 1.2, mine: true, dmg: perfect ? 80 : h.move === 'twirl' ? POWERS.manners.v : V('sender'), hits: new Set(), aim: by!.id }); this.ev.push({ t: 'return', x: h.x, z: h.z }); } else if (perfect && by && !shot) { by.kx -= (dx * 5) / by.def.mass; by.kz -= (dz * 5) / by.def.mass; if (by.def.elite) { by.poise -= 90; if (by.poise <= 0) this.daze(by, DIZZY.broken, true); } else { this.stagger(by); by.st = -0.5; } }
      if (perfect && h.armId === 'short' && this.power('after')) h.safe = Math.max(h.safe, POWERS.after.v); if (perfect) return true; dmg *= 1 - C.soak; if (dmg > 0.5) this.bleed(dmg);
    } else {
      if (this.banner && hyp(h.x - this.banner.x, h.z - this.banner.z) < BANNER.radius) dmg *= 1 - BANNER.shield; if (h.move === 'rush' || h.move === 'judgement' || h.move === 'lance') dmg *= 0.4; if (looping(h) && h.cls === 'reaver') dmg *= 0.75; if (h.has('brick')) dmg = Math.min(dmg, h.max * V('brick')); this.bleed(dmg); if (h.cls === 'warden') panes.gather(h, GUARD.taken * twice); h.lastHit = 0; halt(heavy ? 0.075 : 0.04); h.kx += dx * (heavy ? 5 : 2.6); h.kz += dz * (heavy ? 5 : 2.6); this.ev.push({ t: 'hurt', dmg: Math.round(dmg), dx, dz, heavy });
      const F = h.move ? MOVES[h.move]?.firm : undefined, firm = (!!F && h.mt >= F[0] && h.mt <= F[1]) || looping(h) || ['judgement', 'rush', 'choir', 'headsman', 'reel', 'swing'].includes(h.move ?? '') || (h.has('quilted') && raised(h)) || (h.has('keep') && h.power >= V('keep')) || h.last > 0; if (heavy && this.trait('rooted')) { h.kx *= TRAITS.rooted.v; h.kz *= TRAITS.rooted.v; } else if (heavy && !firm) h.begin('stagger'); else if (heavy && firm) { h.kx *= 0.4; h.kz *= 0.4; } panes.stung(this); if (this.power('petals') && (h.rest.petals ?? 0) <= 0) { h.rest.petals = POWERS.petals.v; this.ev.push({ t: 'petals', x: h.x, z: h.z, r: POWERS.petals.w! }); for (const f of this.foes) if (f.alive && !f.def.elite && !f.straw && f.state !== 'down' && hyp(f.x - h.x, f.z - h.z) < POWERS.petals.w! + f.r) { this.wake(f, true); this.stagger(f); } } if (h.cls === 'harrier') harrier.shaken(this, by);
    }
    if (h.hp <= 0) { const m = this.mates.find((q) => q.up && !q.floor && q.has('floor') && hyp(q.x - h.x, q.z - h.z) < 15); if (m) { m.floor = true; h.hp = h.max * K('floor'); h.safe = 1.6; this.ev.push({ t: 'mateCast', id: m.id, what: 'floor', x: m.x, z: m.z, r: 0, to: 0, tx: h.x, tz: h.z }); this.ev.push({ t: 'notyet', x: h.x, z: h.z }); } }
    if (h.hp <= 0 && h.vow > 0) { h.vow = 0; h.hp = h.max * REQUIEM.up; h.safe = 1.6; this.over('requiem'); this.ev.push({ t: 'notyet', x: h.x, z: h.z }); this.shock(5); }
    if (h.hp <= 0 && this.power('notyet') && !h.spared) { h.hp = 1; h.spared = true; h.safe = 1.6; this.ev.push({ t: 'notyet', x: h.x, z: h.z }); for (const f of this.foes) if (f.awake && !f.def.elite && hyp(f.x - h.x, f.z - h.z) < 4) this.stagger(f); }
    if (h.hp <= 0) { h.hp = 0; h.dead = true; h.deadT = 0; h.vx = h.vz = 0; if (looping(h)) this.ev.push({ t: 'loop', move: h.move!, on: false }); this.queue = []; h.calm(); h.begin(null); h.fall = { push: [dx * 3.4, 1.6, dz * 3.4], height: 0.7, spin: 2, id: this.id() }; this.ev.push({ t: 'dead' }); } return true;
  }
  /** a blow gets through: part of it is owed, part of it lands on the second skin, the rest is yours */
  private bleed(dmg: number) { const h = this.hero; if (h.oath > 0) { h.owed += dmg * OATH.share; dmg *= 1 - OATH.share; } if (h.skin > 0) { const k = Math.min(h.skin, dmg); h.skin -= k; dmg -= k; } h.hp -= dmg; if (h.last > 0) h.hp = Math.max(1, h.hp); }

  // ------------------------------------------------------------------ barrels and bees
  kick(b: Thing, dx: number, dz: number, v: number, mine: boolean) {
    if (b.kind !== 'barrel' && b.kind !== 'hive') { this.wild.litter(b); return; } if (b.kind === 'hive') { b.state = 'gone'; this.swarms.push({ id: b.id, x: b.x, z: b.z, px: b.x, pz: b.z, t: 0, next: 0.35 }); this.ev.push({ t: 'hive', id: b.id, x: b.x, z: b.z }); return; }
    const l = hyp(dx, dz) || 1, s = Math.min(BARREL.most, v); b.vx = (dx / l) * s; b.vz = (dz / l) * s; b.mine = mine; b.hits.clear(); this.ev.push({ t: 'kick', id: b.id, x: b.x, z: b.z, v: s });
  }
  private smash(b: Thing) { const big = this.power('cooper') ? POWERS.cooper.v : 1; b.state = 'gone'; this.ev.push({ t: 'smash', id: b.id, x: b.x, z: b.z }); this.order = 0; for (const f of this.foes) if (f.alive) { const dx = f.x - b.x, dz = f.z - b.z, l = hyp(dx, dz) || 1; if (l < BARREL.burst * (big > 1 ? 1.25 : 1) + f.r) this.strike(f, BARREL.burstDmg * big, noteHit(BARREL.burstDmg, 40, 'medium', 4), dx / l, dz / l, 'barrel', 4, 0, b); } }
  private stepThings(dt: number) {
    const h = this.hero; for (const b of this.things) if (b.state === 'rest' && b.kind === 'barrel') {
      const v = hyp(b.vx, b.vz); if (v > 0.02) {
        const k = Math.max(0, v - BARREL.drag * dt) / v; b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.roll += (v * dt) / BARREL.r; b.face = turn(b.face, Math.atan2(b.vx, b.vz), 14 * dt); const c = { x: b.x, z: b.z }; if (this.solid(c, BARREL.r)) { const nx = c.x - b.x, nz = c.z - b.z, l = hyp(nx, nz) || 1, into = -(b.vx * nx + b.vz * nz) / l; b.x = c.x; b.z = c.z; if (into > 5.5) { this.smash(b); continue; } b.vx += ((nx / l) * into) * 1.4; b.vz += ((nz / l) * into) * 1.4; }
        if (v > 2.6) { for (const f of this.foes) if (f.alive && f.state !== 'down' && !b.hits.has(f.id) && hyp(f.x - b.x, f.z - b.z) < BARREL.r + f.r + 0.12) { b.hits.add(f.id); this.order = 0; const d = BARREL.dmg + v * BARREL.perSpeed; this.strike(f, d, noteHit(d, 90, 'heavy', v * 0.55, 0.05), b.vx / v, b.vz / v, 'barrel', v * 0.55, 0, b); b.vx *= f.def.elite ? 0.1 : 0.78; b.vz *= f.def.elite ? 0.1 : 0.78; if (--b.left <= 0 || f.def.elite) { this.smash(b); break; } }
          if (b.state === 'rest' && !b.mine && !h.dead && !b.hits.has(-1) && hyp(h.x - b.x, h.z - b.z) < BARREL.r + h.r + 0.05) { b.hits.add(-1); if (this.hurt(30, b.vx / v, b.vz / v, true, null)) this.smash(b); } if (b.state === 'rest' && !b.mine) for (const o of this.mates) if (o.up && !b.hits.has(-o.id) && hyp(o.x - b.x, o.z - b.z) < BARREL.r + o.r + 0.05) { b.hits.add(-o.id); if (wound(this, o, 30 * harder('dmg', this.tough), b.vx / v, b.vz / v, true, null)) { this.smash(b); break; } } }
      } else { b.vx = b.vz = 0; } if (b.state !== 'rest') continue;
      for (const o of [h, ...this.mates, ...this.foes] as Body[]) { if (o !== h && !(o as Foe).alive) continue; const dx = b.x - o.x, dz = b.z - o.z, d = hyp(dx, dz), m = BARREL.r + o.r; if (d < m && d > 1e-4 && v < 2.6 && !(o as Hero).move?.startsWith('dash')) { const p = m - d; b.x += (dx / d) * p * 0.7; b.z += (dz / d) * p * 0.7; o.x -= (dx / d) * p * 0.3; o.z -= (dz / d) * p * 0.3; b.vx += (dx / d) * p * 6; b.vz += (dz / d) * p * 6; } }
    } else if (b.state === 'rest') for (const o of [h, ...this.mates, ...this.foes] as Body[]) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), m = 0.42 + o.r; if (d < m && d > 1e-4) { o.x = b.x + (dx / d) * m; o.z = b.z + (dz / d) * m; } }
    for (const s of this.swarms) {
      s.t += dt; let best: Body | null = null, bd: number = BEES.reach; for (const o of (s.foe ? [h, ...this.mates.filter((m) => m.up)] : [h, ...this.foes]) as Body[]) { if (o === h ? h.dead || this.power('bees') : !s.foe && (!(o as Foe).alive || (o as Foe).under)) continue; const d = hyp(o.x - s.x, o.z - s.z); if (d < bd) { bd = d; best = o; } } if (best && bd > 0.4) { const v = BEES.speed * ss(0, 0.8, s.t); s.x += ((best.x - s.x) / bd) * v * dt; s.z += ((best.z - s.z) / bd) * v * dt; }
      if ((s.next -= dt) <= 0) { s.next = BEES.every; this.order = 0; if (!s.foe) for (const f of this.foes) if (f.alive && !f.under && hyp(f.x - s.x, f.z - s.z) < BEES.r + f.r * 0.5) { f.hp -= BEES.dmg * h.m.hit * (this.power('bees') ? POWERS.bees.v : 1); this.wake(f, true); this.ev.push({ t: 'sting', x: f.x, z: f.z }); if (f.hp <= 0) this.kill(f, [0, 1, 0], false); else if (!f.def.elite && f.state !== 'down' && f.state !== 'rise' && f.state !== 'stagger') this.stagger(f); } if (!h.dead && h.safe <= 0 && !this.power('bees') && hyp(h.x - s.x, h.z - s.z) < BEES.r * 0.8) { h.hp = Math.max(1, h.hp - BEES.hero); this.ev.push({ t: 'sting', x: h.x, z: h.z }); } }
    } if (this.swarms.length) this.swarms = this.swarms.filter((s) => s.t < BEES.time);
  }

}
export { FOES, type Key };
