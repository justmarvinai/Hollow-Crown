/** Developer tool, left out of the real game: film strips, stills and slow motion for judging movement. */
import * as THREE from 'three/webgpu';
import type { View } from '../anim/actor';
import { isHero, makeActor, type Kind } from '../anim/people';
import { height, LANDS, type LandId } from '../sim/field';
import type { Game } from '../app/game';
import { Fight, type Input } from '../sim/fight';
import { Gear, make, rarity, type Item, type Worn } from '../sim/gear';
import { rng } from '../sim/math';
import type { Rarity } from '../content/items';
import { CLASSES, DEFAULT, TALL, type Look } from '../content/look';
import { FOLK } from '../content/town';
import { choices, SKILL_KEYS } from '../content/abilities';
import { WEAPONS } from '../content/items';
import { ARMS, ARM_IDS } from '../content/arms';
import { MOVES } from '../content/moves';
import { MATES, type MateId } from '../content/mates';
import { trick, wound } from '../sim/mate';
import { bout as picture } from '../app/duels';
import type { OfficerId } from '../content/duel';
import { Duel, type Cmd, type Plan } from '../sim/duel';
import { Growth } from '../sim/growth';

const DT = 1 / 120;
type Act = { t: number; view: (t: number) => Partial<View> };
export function lab(game: Game) {
  const stage = game.stage; let first = true;
  /** play the real game with a script and stop at a moment. script(t, fight) returns input */
  function play(secs: number, script: (t: number, g: Fight) => Partial<Input>, o: { fps?: number; setup?: (g: Fight) => void } = {}) { let t = 0; const g = game.fight; if (first || o.setup) { game.mode = 'play'; game.hud.show(true); first = false; o.setup?.(g); } const f = 1 / (o.fps ?? 60); const st = stage.render; stage.render = () => {}; for (let n = Math.round(secs / f), i = 0; i < n; i++) { let fresh = true; game.bot = (q) => { const p = script(t, q); const x = { mx: 0, mz: 0, ax: q.hero.x, az: q.hero.z + 4, light: false, heavy: false, press: {}, ...p } as Input; if (!fresh) x.press = {}; return x; }; const inp = game.input.bind(game); game.input = () => { const r = inp(); fresh = false; return r; }; if (i === n - 1) stage.render = st; game.tick(f); game.input = inp; t += f; } stage.render = st; }
  /** let the title, creation or pause pages run for a while, drawing only the last frame */
  function idle(secs: number) { const st = stage.render; stage.render = () => {}; const n = Math.max(1, Math.round(secs * 60)); for (let i = 0; i < n; i++) { if (i === n - 1) stage.render = st; game.tick(1 / 60); } stage.render = st; }
  const flat = (x: number, z: number) => height(x, z), focus = new THREE.Vector3(0, height(0, 0) + 0.9, 0); let clear: (() => void) | null = null;
  const actorAt = (kind: Kind, x: number, z: number, t: number, f: Act['view'], face = 0) => {
    const a = makeActor(kind, isHero(kind) ? stage.hero.crowd.rig : stage.rigs[kind], x, isHero(kind) ? TALL[stage.hero.look.tall] ?? 1 : 1, stage.hero.arm); const at = (s: number): View => { const v = { x, y: 0, z, vx: 0, vz: 0, face, look: null, move: null, t: 0, seq: 0, frozen: false, fall: null, ...f(s) } as View; v.y = flat(v.x, v.z); return v; };
    let p = at(-0.8); for (let s = -0.8; s <= t; s += DT) { const v = at(s); v.vx = (v.x - p.x) / DT; v.vz = (v.z - p.z) / DT; p = v; a.update(DT, v, flat, [1.4, 0, 0.5]); } return a;
  };
  /** the same move, later and later from left to right */
  function strip(kind: Kind, times: number[], f: Act['view'], o: { gap?: number; az?: number; dist?: number; h?: number; fov?: number; face?: number; root?: (t: number) => number } = {}) {
    clear?.(); const gap = o.gap ?? 1.9, n = times.length, c = isHero(kind) ? stage.hero.crowd : stage.crowds[kind], z0 = 0; times.forEach((t, i) => { const a = actorAt(kind, (i - (n - 1) / 2) * gap, z0, t, (s) => { const q = f(s); return { ...q, x: (i - (n - 1) / 2) * gap + (q.x ?? 0), z: z0 + (q.z ?? 0) }; }, o.face ?? 0); c.put(a.sk, i); if (!isHero(kind)) c.fx[i * 4 + 2] = 0.6; else c.fx.set([0, 0, 0, 1.3], i * 4); });
    for (const k of [stage.hero.crowd, ...Object.values(stage.crowds)]) k.flush(k === c ? n : 0); const beds = stage.world.flora?.group; if (beds) { beds.visible = false; clear = () => { beds.visible = true; }; } const W = n * gap, d = o.dist ?? 14, az = o.az ?? 0, h = o.h ?? 1.6, y = height(0, 0); stage.cam.fov = o.fov ?? (2 * Math.atan(W / 2 / d / stage.cam.aspect) * 180) / Math.PI; stage.cam.position.set(Math.sin(az) * d, y + h, Math.cos(az) * d); stage.cam.lookAt(0, y + 0.95, 0); stage.cam.updateProjectionMatrix(); stage.render(focus, 0.016);
  }
  const move = (name: string, z: (t: number) => number = () => 0) => (t: number) => ({ move: t >= 0 ? name : null, t: Math.max(0, t), seq: t >= 0 ? 1 : 0, z: z(t) });
  const run = (v: number, dir = 0) => (t: number) => ({ x: Math.sin(dir) * v * t, z: Math.cos(dir) * v * t });
  function shot(e = [0, 13.3, 9.3], t = [0, 0.9, -0.4], fov = 34) { const y = height(0, 0); stage.cam.fov = fov; stage.cam.position.set(e[0]!, e[1]! + y, e[2]!); stage.cam.lookAt(t[0]!, t[1]! + y, t[2]!); stage.cam.updateProjectionMatrix(); stage.render(focus, 0.016); }
  /** dress as someone else and start a new fight */
  async function wear(look: Look, field = true, worn?: Worn) { await stage.hero.wear(look, worn); const f = new Fight(11, look.cls, field, 0, worn ? new Gear(look.cls, { worn }) : undefined); game.begin(f); first = true; }
  /** stand somewhere in another region */
  async function go(at: LandId, x?: number, z?: number, face?: number) { await Promise.all([stage.fetch(at), game.show.town.fetch(at)]); const f = new Fight(11, stage.hero.look.cls, true, 1, undefined, undefined, { at }); if (x !== undefined) { f.hero.x = x; f.hero.z = z!; } if (face !== undefined) f.hero.face = face; f.hero.keep(); game.mode = 'play'; game.hud.show(true); first = false; game.begin(f); stage.world.clock(f.clock); stage.world.mood(LANDS[at].inside ? 'inside' : 'out'); if (stage.world.now.fresh) await game.show.warm(); game.show.snapCamera(); await stage.world.flora?.ready(f.hero.x, f.hero.z); }
  /** look at the hero from close by, wherever they stand */
  function near(e: number[], t: number[], fov = 30) { stage.world.loose.whole = true; /* from the next `play` on */ const p = game.show.heroP; stage.cam.fov = fov; stage.cam.position.set(p[0] + e[0]!, p[1] + e[1]!, p[2] + e[2]!); stage.cam.lookAt(p[0] + t[0]!, p[1] + t[1]!, p[2] + t[2]!); stage.cam.updateProjectionMatrix(); stage.render(new THREE.Vector3(p[0], p[1] + 0.9, p[2]), 0.001); }
  /** a whole outfit in one word per slot: outfit('sword', 'tithe', 3) or outfit('share', ['tithe', 'carter', 'warden', 'warden', 'gleaner'], [3, 2, 0, 0, 4], 'key', 'bell') */
  function outfit(weapon: string, sets: string | string[], rare: Rarity | Rarity[] = 0, ...charms: string[]): Worn { let id = 1; const q = (base: string, r: Rarity): Item => ({ id: id++, base, rare: r, lvl: 1, q: 50, stats: [] }), S = (i: number) => (Array.isArray(sets) ? sets[i]! : sets), R = (i: number) => (Array.isArray(rare) ? rare[i]! : rare); return { weapon: q(weapon, R(0)), ...Object.fromEntries((['helm', 'chest', 'hands', 'legs', 'boots'] as const).map((k, i) => [k, q(`${S(i)}.${k}`, R(i))])), ...Object.fromEntries(charms.map((c, i) => [`charm${i + 1}`, q(c, R(0))])) } as Worn; }
  /** fill the bag with whatever luck brings */
  function loot(n: number, seed = 5, lvl = 2, boost = 3) { const r = rng(seed), g = game.fight.gear; for (let i = 0; i < n; i++) g.add(make(r, { lvl, rare: rarity(r, boost), party: [g.cls] })); }
  /** one certain thing in the bag */
  const give = (base: string, rare = 2, lvl = 3) => { const G = game.fight.gear, i = { ...make(rng(base.length * 31 + rare), { lvl, rare: rare as 2, party: [G.cls], base }), id: G.next++ }; G.bag.push(i); return i; };
  /** they come along, whatever the story says. arm = another weapon, set = armour instead of their own clothes, role = 0 or 1 */
  async function along(who: MateId[], o: { arm?: Partial<Record<MateId, string>>; set?: string; role?: 0 | 1; knacks?: string[]; lvl?: number } = {}) { const g = game.fight, C = g.company; for (const w of who) { C.join(w, o.lvl ?? g.grow.lvl); const f = C.all[w]!; if (o.role !== undefined) f.role = o.role; if (o.arm?.[w]) f.gear.worn.weapon = { id: 900, base: o.arm[w]!, rare: 1, lvl: 1, q: 60, stats: [] }; if (o.set) { f.plain = false; for (const k of ['helm', 'chest', 'hands', 'legs', 'boots'] as const) f.gear.worn[k] = { id: 901, base: `${o.set}.${k}`, rare: 2, lvl: 1, q: 60, stats: [] }; } for (const k of o.knacks ?? []) f.knacks.add(k); } g.settleFolk(); g.muster(); for (const m of g.mates) m.dress(g.grow.lvl, true); await game.show.band.ready(); return g.mates.map((m) => m.who); }
  /** straight into the duel with the Reeve. rows: who stands at the back. hp = share of his health he starts with, phase = which of his three */
  async function duel(o: { who?: MateId[]; rows?: Partial<Record<'you' | MateId, 0 | 1>>; quick?: boolean; hp?: number; phase?: number; lvl?: number; seed?: number; auto?: boolean; worn?: Worn; officer?: OfficerId; before?: Plan['before'] } = {}) {
    const id = o.officer ?? 'reeve', at = id === 'huntmaster' ? 'stand' : 'acre'; await stage.fetch(at); void game.snd.duel(); const c = stage.hero.look.cls, G = new Gear(c, o.worn ? { worn: o.worn } : { worn: game.fight.gear.worn }), grow = new Growth(c); grow.lvl = o.lvl ?? 8; const f = new Fight(o.seed ?? 11, c, false, 1, G, grow, { at }); game.stage.visit(at, 0, 0); for (const w of o.who ?? ['hob', 'maud']) f.company.join(w, grow.lvl); f.muster(); const d = new Duel(f, { officer: id, before: o.before, rows: o.rows ?? { maud: 1 }, seed: o.seed ?? 1, quick: o.quick ?? true, auto: o.auto }); game.fight = f; game.show.g = f; await game.show.band.ready(); game.bout = picture(game.show, d); stage.world.clock(f.clock); stage.world.mood('out'); await game.show.warm(); await stage.world.flora?.ready(0, 0); game.mode = 'duel'; game.hud.show(false); game.menus.open('none'); game.ring.start(game.bout); if (o.hp) d.boss.b.hp = d.boss.b.max * o.hp; return d;
  }
  /** play the duel for a while, drawing only the last frame. give(duel) says what whoever has the turn does; press = how the blows are timed */
  function bout(secs: number, give?: (d: Duel) => Cmd | null | undefined, press?: (d: Duel) => void, fps = 60) { const st = stage.render, b = game.bout!; stage.render = () => {}; for (let n = Math.max(1, Math.round(secs * fps)), i = 0; i < n; i++) { if (b.d.ready && give) { const c = give(b.d); if (c) b.d.give(c); } press?.(b.d); if (i === n - 1) stage.render = st; game.tick(1 / fps); } stage.render = st; return { mode: b.d.mode, actor: b.d.actor?.who, move: b.d.him.intent.move, mt: b.d.boss.b.mt, m: b.d.boss.b.move, clock: b.d.clock }; }
  /** the plainest weapon of each type */
  const ARMBASE = Object.fromEntries(ARM_IDS.map((a) => [a, Object.keys(WEAPONS).find((b) => WEAPONS[b]!.arm === a)!]));
  const SKILLS = Object.fromEntries(CLASSES.map((c) => [c, SKILL_KEYS.map((k) => choices(c, k))]));
  /** somebody of yours does something now: one of their own moves, a move of their weapon, or 'fall' */
  const make1 = (n: number, what: string) => { const g = game.fight, m = g.mates[n]!; if (what === 'fall') { m.safe = 0; wound(g, m, 1e5, 0, 1, true, null); return; } m.st = 0; m.begin(null); if (what in MOVES) { m.begin(what); g.ev.push({ t: 'mateMove', id: m.id, move: what, x: m.x, z: m.z }); } else trick(g, m, what as 'tend'); };
  return { make, rng, duel, bout, give, does: make1, along, MATES, FOLK, go, ARMBASE, SKILLS, ARMS, WEAPONS, MOVES, loot, idle, near, outfit, DEFAULT, wear, Fight, game, play, stage, THREE, strip, move, run, shot, actorAt, height };
}
