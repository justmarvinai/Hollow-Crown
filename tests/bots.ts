/** Two make-believe players. One holds the left button, one pays attention. */
import type { Cls } from '../src/content/look';
import { ABILITIES, HEAD, type AbilityId } from '../src/content/abilities';
import { ARMS, type ArmId } from '../src/content/arms';
import { MOVES, type FoeKind } from '../src/content/moves';
import { Fight, STEP, type Ev, type Foe, type Input } from '../src/sim/fight';
import { Gear, starter } from '../src/sim/gear';
import { clear, route } from '../src/sim/path';
import { Growth } from '../src/sim/growth';
import { WEAPONS } from '../src/content/items';

export const none = (): Input => ({ mx: 0, mz: 0, ax: 0, az: 0, light: false, heavy: false, press: {} });
export type Bot = (g: Fight, t: number) => Input;
export function play(g: Fight, secs: number, bot: Bot, each: (g: Fight, ev: Ev[]) => void = () => {}) { for (let t = 0; t < secs; t += STEP) { g.step(bot(g, t)); each(g, g.ev); g.ev.length = 0; } return g; }
const dist = (g: Fight, f: Foe) => Math.hypot(f.x - g.hero.x, f.z - g.hero.z) - f.r + 0.4;
export const nearest = (g: Fight) => g.foes.filter((f) => f.awake).sort((a, b) => dist(g, a) - dist(g, b))[0];
/** how close somebody with this weapon wants to be */
const reach = (g: Fight) => { const a = g.hero.arm, m = MOVES[a.chain[0]!]!; return m.shots ? 6.2 : m.hits[0]!.range - 0.15; };
const ranged = (g: Fight) => !!MOVES[g.hero.arm.chain[0]!]!.shots;

/** walks at people and holds the left button */
export const careless: Bot = (g) => { const h = g.hero, f = nearest(g), i = none(); if (!f) return i; const d = dist(g, f), l = Math.hypot(f.x - h.x, f.z - h.z) || 1; i.ax = f.x; i.az = f.z; if (d > reach(g)) { i.mx = (f.x - h.x) / l; i.mz = (f.z - h.z) / l; } else i.light = true; return i; };
type Eye = { crowd: number; /** within 6 metres */ far: number; boss?: Foe; key?: Foe; L: Foe[]; quiet: boolean };
/** when a sensible person would use each ability. Returns who to aim at, or true */
const USE: Record<AbilityId, (g: Fight, e: Eye) => boolean | Foe> = {
  rush: (g, e) => (e.key && dist(g, e.key) > 3.5 && dist(g, e.key) < 6.5 ? e.key : false), hook: (g, e) => (e.key && dist(g, e.key) > 3 && dist(g, e.key) < 9 ? e.key : false), lowwall: (_g, e) => e.crowd >= 3,
  banner: (g, e) => g.hero.power > 40 && e.crowd >= 4, dare: (_g, e) => e.crowd >= 3, oath: (g, e) => e.crowd >= 2 && g.hero.hp < g.hero.max * 0.8, judgement: (g, e) => g.hero.power >= 60 && (e.crowd >= 3 || (!!e.boss && dist(g, e.boss) < 3.5)), gate: (_g, e) => e.crowd >= 2, last: (g, e) => g.hero.hp < g.hero.max * 0.3 && e.crowd > 0,
  bright: (_g, e) => e.crowd >= 2, knell: (_g, e) => e.crowd >= 3, under: (_g, e) => e.quiet && e.far >= 2, refrain: (g, e) => g.hero.lastChord >= 3 && e.crowd >= 2 && g.notes.length < 2, lullaby: (_g, e) => e.crowd >= 3, round: (g, e) => g.notes.length >= 2 && e.crowd >= 2, choir: (_g, e) => e.crowd >= 3, requiem: (g, e) => g.hero.hp < g.hero.max * 0.55 && e.crowd > 0, discord: (_g, e) => e.far >= 3,
  pull: (_g, e) => e.far >= 3, cut: (_g, e) => e.crowd >= 1, flense: (_g, e) => e.far >= 2, blood: (g, e) => g.hero.hp > g.hero.max * 0.7 && e.crowd >= 2, feint: (g, e) => e.L.some((f) => f.state === 'attack' && !!f.atk && !f.hitDone && !f.atk.shot && !f.atk.bind && f.atk.at - f.mt < 0.5 && dist(g, f) < 3), trophy: (_g, e) => e.boss ?? false,
  headsman: (g, e) => e.L.find((f) => dist(g, f) < HEAD.reach && f.hp < 60 + g.hero.power) ?? (e.boss && g.hero.power > 80 ? e.boss : false), harvest: (_g, e) => e.crowd >= 3, swing: (_g, e) => e.crowd >= 3 && e.quiet,
  weather: (_g, e) => e.far >= 2 && e.L.sort((a, b) => a.id - b.id)[e.L.length >> 1]!, nail: (g, e) => e.L.find((f) => dist(g, f) < 5 && f.held <= 0) ?? false, lime: (_g, e) => e.crowd >= 2, ground: (_g, e) => e.crowd >= 1, wire: (g, e) => e.L.find((f) => dist(g, f) > 2.5 && dist(g, f) < 6) ?? false, strawman: (_g, e) => e.crowd >= 2, yard: (g, e) => g.hero.power > 70 && e.far >= 1, hawk: (_g, e) => e.far >= 2, quiver: (_g, e) => e.far >= 2,
};
/** goes for the people who matter first, watches for blows about to land, and uses what the class and the weapon can do */
export const careful: Bot = (g) => {
  const h = g.hero, A = h.arm, i = careless(g, 0), R = reach(g), L = g.foes.filter((f) => f.awake), near = L.filter((f) => f.state === 'attack' && f.mad <= 0 && f.atk && !f.hitDone && !f.atk.bind && !f.atk.call && !f.atk.shot && (f.atk.spin ? dist(g, f) < 4.6 : g.inside(f, { ...f.atk, range: f.atk.range + 0.7 }))).map((f) => ({ f, left: f.atk!.spin && f.mt > f.atk!.at ? 0.1 : f.atk!.at - f.mt })).sort((a, b) => a.left - b.left), stones = g.shots.filter((s) => !s.mine && Math.hypot(s.x - h.x, s.z - h.z) < 4.5), n = near[0];
  const close = L.filter((f) => dist(g, f) < 4), crowd = close.length, key = L.filter((f) => f.def.role === 'swell' || (f.def.role === 'harass' && L.length < 5)).sort((a, b) => dist(g, a) - dist(g, b))[0], boss = L.find((f) => f.def.elite), soon = near.some((x) => x.left < 0.9);
  if (key && (dist(g, key) < 9 || crowd < 2) && !n) { const l = Math.hypot(key.x - h.x, key.z - h.z) || 1; i.ax = key.x; i.az = key.z; const far = dist(g, key) > R; i.light = !far; i.mx = far ? (key.x - h.x) / l : 0; i.mz = far ? (key.z - h.z) / l : 0; if (h.dashes > 1 && dist(g, key) > R + 1.6 && dist(g, key) < 7) i.press.dash = true; }
  if (ranged(g) && L.length) { const c = close.sort((a, b) => dist(g, a) - dist(g, b))[0]; if (c && dist(g, c) < 3.2) { const a = Math.atan2(h.x - c.x, h.z - c.z) + 0.7; i.mx = Math.sin(a); i.mz = Math.cos(a); } }
  if (h.hp < h.max * 0.42) i.press.flask = true;
  if (h.move === 'lowwall' || h.move === 'under' || h.move === 'swing') { const k = ABILITIES[h.move as AbilityId].key; i.held = { [k]: h.move === 'swing' ? h.charge < 0.9 && !soon : true }; if (h.move !== 'lowwall' && n && n.left < 0.12) i.press.dash = true; return i; }
  if (h.move === 'cut1' || (h.cuts > 0 && h.cutT > 0 && !h.move && crowd)) i.press.q = true;
  if (!h.move || h.mt > 0.1) { const eye: Eye = { crowd, far: L.filter((f) => dist(g, f) < 6).length, boss, key, L, quiet: !soon }; for (const k of ['r', 'e', 'q'] as const) { const id = h.keys[k]; if (h.cd[k] > 0 || h.power < (ABILITIES[id].need ?? 0)) continue; const u = USE[id](g, eye); if (!u) continue; i.press[k] = true; if (u !== true) { i.ax = u.x; i.az = u.z; } break; } }
  // the right button: notes when there are some, a loop when there is a crowd, a load when there is time
  const mine = [A.heavy, A.loop?.move].includes(h.move ?? ''), block = h.cls === 'warden' && !!A.block; if (h.cls === 'cantor') { const by = g.notes.filter((q) => L.some((f) => Math.hypot(f.x - q.x, f.z - q.z) < 2.6)).length; if (by >= 3 && !n && !mine) { i.press.heavy = true; i.light = false; } }
  if (A.loop) { const go = crowd >= (h.cls === 'reaver' ? 3 : 2) && ((h.cls !== 'reaver' && h.cls !== 'harrier') || h.power > 60); if (go && !mine && h.cls !== 'cantor') { i.press.heavy = true; i.heavy = true; i.light = false; } if (mine) { i.heavy = crowd >= 1 && ((h.cls !== 'reaver' && h.cls !== 'harrier') || h.power > 15) && !(n?.f.atk!.heavy && n.left < 0.2); i.light = false; } } else if (mine && !block) i.heavy = (h.cls === 'harrier' ? h.fullT < 0.09 : h.charge < 0.95) && !soon;
  if (h.cls === 'harrier' && A.load && !h.move && L.length && !soon && L.every((f) => dist(g, f) > 4.4)) { i.press.heavy = true; i.heavy = true; i.light = false; }
  if (stones.length && !n) { const s = stones[0]!, t = Math.hypot(s.x - h.x, s.z - h.z) / 17; if (block) { i.light = false; i.heavy = true; i.ax = s.x; i.az = s.z; if (h.move !== A.heavy && t < 0.16) i.press.heavy = true; } else if (t < 0.12) { i.press.dash = true; i.mx = -s.vz; i.mz = s.vx; } }
  if (n && n.left < 0.3) {
    i.light = false; const many = near.filter((x) => x.left < 0.45).length > 1 || !!n.f.atk!.spin; i.ax = n.f.x; i.az = n.f.z; if (!block || many || h.move === A.chain[A.chain.length - 1]) { if (A.loop && h.move === A.loop.move && !n.f.atk!.heavy) { i.heavy = true; return i; } if (n.left < 0.12) i.press.dash = true; const a = Math.atan2(h.x - n.f.x, h.z - n.f.z) + (n.f.atk!.spin ? 0.2 : 1.1); i.mx = Math.sin(a); i.mz = Math.cos(a); } else { i.heavy = true; i.mx = i.mz = 0; if (h.move !== A.heavy && n.left < 0.2) i.press.heavy = true; }
  }
  const light = g.blooms.find((b) => b.t < b.wait && b.wait - b.t < 0.7 && Math.hypot(b.x - h.x, b.z - h.z) < b.r + h.r + 0.1); if (light) { const a = Math.atan2(h.x - light.x, h.z - light.z); i.mx = Math.sin(a); i.mz = Math.cos(a); i.light = false; if (light.wait - light.t < 0.2) i.press.dash = true; } return i;
};
/** the same person, but they find their way round walls and pillars. goal = who to look for while nobody is awake */
export const around = (bot: Bot, goal: (f: Foe) => boolean = () => false): Bot => {
  let way: [number, number][] = [], look = 0; return (g, t) => {
    const h = g.hero, i = bot(g, t), any = g.foes.some((f) => f.awake), f = g.foes.filter((q) => (any ? q.awake : q.alive && !q.mock && goal(q))).sort((x, y) => Math.hypot(x.x - h.x, x.z - h.z) - Math.hypot(y.x - h.x, y.z - h.z))[0]; if (!f || (any && clear(h, f))) return i;
    if ((look -= STEP) <= 0) { look = 0.5; way = route(h, f) ?? []; } while (way.length > 1 && Math.hypot(way[0]![0] - h.x, way[0]![1] - h.z) < 0.5) way.shift(); const [tx, tz] = way[0] ?? [f.x, f.z], l = Math.hypot(tx - h.x, tz - h.z) || 1; i.mx = (tx - h.x) / l; i.mz = (tz - h.z) / l; if (Math.hypot(f.x - h.x, f.z - h.z) > 2.2) i.light = false; return i;
  };
};
/** somebody with this weapon type in hand, starter gear otherwise */
export const armed = (cls: Cls, arm?: ArmId) => { const g = new Gear(cls), w = starter(cls); if (arm) w.weapon = { ...w.weapon!, base: Object.keys(WEAPONS).find((b) => WEAPONS[b]!.arm === arm)! }; g.worn = w; return g; };
/** somebody of this level with these panes and abilities */
export const grown = (cls: Cls, lvl = 1, panes: string[] = [], keys: Partial<Record<'q' | 'e' | 'r', AbilityId>> = {}) => { const w = new Growth(cls); w.lvl = lvl; for (const p of panes) w.panes.add(p); Object.assign(w.keys, keys); return w; };
export const armsOf = (cls: Cls) => (Object.keys(ARMS) as ArmId[]).filter((a) => ARMS[a].cls.includes(cls));
export type Line = [FoeKind, number, number][];
export const TROUBLE: Record<string, Line> = {
  'three harvesters': [['harvester', 0, 6], ['harvester', 2.4, 6.6], ['harvester', -2.4, 6.4]],
  'five harvesters': [['harvester', 0, 6], ['harvester', 2.4, 6.6], ['harvester', -2.4, 6.4], ['harvester', 4.4, 7], ['harvester', -4.2, 7]],
  'spears and a slinger': [['levy', -1.2, 6], ['levy', 1.2, 6], ['birdscarer', 0, 11]],
  'a binder and four': [['harvester', 0, 6], ['harvester', 2.4, 6.6], ['harvester', -2.4, 6.4], ['levy', 1, 7.5], ['binder', 0, 10]],
  'the tollgate': [['levy', -1.7, 6], ['levy', 1.7, 6], ['levy', 0, 7], ['levy', 3.2, 7], ['birdscarer', -3, 11], ['birdscarer', 4, 11]],
  'Wat': [['thresher', 0, 6]],
};
export function trial(cls: Cls, list: Line, bot: Bot, n = 8, cap = 100, arm?: ArmId, grow?: () => Growth) { let lost = 0, wins = 0, time = 0; for (let s = 1; s <= n; s++) { const g = new Fight(s, cls, false, 0, armed(cls, arm), grow?.()); g.grow.xp = -1e9; g.hero.x = 14; g.hero.z = 22; g.hero.face = 0; g.bring(list.map(([k, x, z]) => [k, 14 + x, 22 + z]), 1); let t = 0; for (; t < cap && g.foes.some((f) => f.alive) && !g.hero.dead; t += STEP) { g.step(bot(g, t)); g.ev.length = 0; } lost += (g.hero.st.flask.charges - g.hero.flasks) * g.hero.st.flask.heal + 1 - g.hero.hp / g.hero.max; time += t; if (!g.hero.dead && t < cap) wins++; } return { lost: +(lost / n).toFixed(2), wins: wins / n, time: +(time / n).toFixed(0) }; }
