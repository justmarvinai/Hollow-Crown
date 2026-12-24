/** Two make-believe players. One holds the left button, one pays attention. */
import type { Cls } from '../src/content/look';
import { HEAD, type FoeKind } from '../src/content/moves';
import { Fight, STEP, type Ev, type Foe, type Input } from '../src/sim/fight';

export const none = (): Input => ({ mx: 0, mz: 0, ax: 0, az: 0, light: false, heavy: false, press: {} });
export type Bot = (g: Fight, t: number) => Input;
export function play(g: Fight, secs: number, bot: Bot, each: (g: Fight, ev: Ev[]) => void = () => {}) { for (let t = 0; t < secs; t += STEP) { g.step(bot(g, t)); each(g, g.ev); g.ev.length = 0; } return g; }
const dist = (g: Fight, f: Foe) => Math.hypot(f.x - g.hero.x, f.z - g.hero.z) - f.r + 0.4;
export const nearest = (g: Fight) => g.foes.filter((f) => f.awake).sort((a, b) => dist(g, a) - dist(g, b))[0];
const REACH: Record<Cls, number> = { warden: 2.4, cantor: 2.4, reaver: 2.05 };

/** walks at people and holds the left button */
export const careless: Bot = (g) => { const h = g.hero, f = nearest(g), i = none(); if (!f) return i; const d = dist(g, f), l = Math.hypot(f.x - h.x, f.z - h.z) || 1; i.ax = f.x; i.az = f.z; if (d > REACH[h.cls]) { i.mx = (f.x - h.x) / l; i.mz = (f.z - h.z) / l; } else i.light = true; return i; };
/** goes for the people who matter first, watches for blows about to land, and uses what the class can do */
export const careful: Bot = (g) => {
  const h = g.hero, i = careless(g, 0), L = g.foes.filter((f) => f.awake), near = L.filter((f) => f.state === 'attack' && f.atk && !f.hitDone && !f.atk.bind && !f.atk.call && !f.atk.shot && (f.atk.spin ? dist(g, f) < 4.6 : g.inside(f, { ...f.atk, range: f.atk.range + 0.7 }))).map((f) => ({ f, left: f.atk!.spin && f.mt > f.atk!.at ? 0.1 : f.atk!.at - f.mt })).sort((a, b) => a.left - b.left), stones = g.shots.filter((s) => !s.mine && Math.hypot(s.x - h.x, s.z - h.z) < 4.5), n = near[0];
  const close = L.filter((f) => dist(g, f) < 4), crowd = close.length, key = L.filter((f) => f.def.role === 'swell' || (f.def.role === 'harass' && L.length < 5)).sort((a, b) => dist(g, a) - dist(g, b))[0], boss = L.find((f) => f.def.elite);
  if (key && (dist(g, key) < 9 || crowd < 2) && !n) { const l = Math.hypot(key.x - h.x, key.z - h.z) || 1; i.ax = key.x; i.az = key.z; const far = dist(g, key) > REACH[h.cls]; i.light = !far; i.mx = far ? (key.x - h.x) / l : 0; i.mz = far ? (key.z - h.z) / l : 0; if (h.dashes > 1 && dist(g, key) > 4 && dist(g, key) < 6) i.press.dash = true; }
  if (h.hp < h.max * 0.42) i.press.flask = true;
  if (h.cls === 'warden') { if (h.power >= 60 && (crowd >= 3 || (boss && dist(g, boss) < 3.5))) i.press.r = true; else if (h.power > 40 && crowd >= 4) i.press.e = true; else if (key && dist(g, key) > 3.5 && dist(g, key) < 6.5) i.press.q = true; }
  if (h.cls === 'cantor') { if (h.cd.r <= 0 && crowd >= 3) i.press.r = true; else if (h.cd.e <= 0 && h.lastChord >= 3 && crowd >= 2 && g.notes.length < 2) i.press.e = true; else if (h.cd.q <= 0 && crowd >= 2) i.press.q = true; const by = g.notes.filter((q) => L.some((f) => Math.hypot(f.x - q.x, f.z - q.z) < 2.6)).length; if (by >= 3 && !n && h.move !== 'chord') { i.press.heavy = true; i.light = false; } if (h.move === 'chord') i.heavy = false; }
  if (h.cls === 'reaver') { const weak = L.find((f) => dist(g, f) < HEAD.reach && f.hp < 60 + h.power); if (h.cd.r <= 0 && (weak || (boss && h.power > 80))) { i.press.r = true; const w = weak ?? boss!; i.ax = w.x; i.az = w.z; } else if (h.cd.q <= 0 && L.filter((f) => dist(g, f) < 6).length >= 3) i.press.q = true; else if (h.cd.e <= 0 && h.hp > h.max * 0.7 && crowd >= 2) i.press.e = true; else if (crowd >= 3 && h.power > 60 && h.move !== 'spin') { i.press.heavy = true; i.heavy = true; i.light = false; } if (h.move === 'chop' || h.move === 'spin') { i.heavy = crowd >= 2 && h.power > 15; i.light = false; } }
  if (stones.length && !n) { const s = stones[0]!, t = Math.hypot(s.x - h.x, s.z - h.z) / 17; if (h.cls === 'warden') { i.light = false; i.heavy = true; i.ax = s.x; i.az = s.z; if (h.move !== 'heavy' && t < 0.16) i.press.heavy = true; } else if (t < 0.12) { i.press.dash = true; i.mx = -s.vz; i.mz = s.vx; } }
  if (n && n.left < 0.3) {
    i.light = false; i.ax = n.f.x; i.az = n.f.z; const many = near.filter((x) => x.left < 0.45).length > 1 || !!n.f.atk!.spin; if (h.cls !== 'warden' || many || h.move === 'chain4') { if (h.move === 'spin' && !n.f.atk!.heavy) { i.heavy = true; return i; } if (n.left < 0.12) i.press.dash = true; const a = Math.atan2(h.x - n.f.x, h.z - n.f.z) + (n.f.atk!.spin ? 0.2 : 1.1); i.mx = Math.sin(a); i.mz = Math.cos(a); } else { i.heavy = true; i.mx = i.mz = 0; if (h.move !== 'heavy' && n.left < 0.2) i.press.heavy = true; }
  } return i;
};
export type Line = [FoeKind, number, number][];
export const TROUBLE: Record<string, Line> = {
  'three harvesters': [['harvester', 0, 6], ['harvester', 2.4, 6.6], ['harvester', -2.4, 6.4]],
  'five harvesters': [['harvester', 0, 6], ['harvester', 2.4, 6.6], ['harvester', -2.4, 6.4], ['harvester', 4.4, 7], ['harvester', -4.2, 7]],
  'spears and a slinger': [['levy', -1.2, 6], ['levy', 1.2, 6], ['birdscarer', 0, 11]],
  'a binder and four': [['harvester', 0, 6], ['harvester', 2.4, 6.6], ['harvester', -2.4, 6.4], ['levy', 1, 7.5], ['binder', 0, 10]],
  'the tollgate': [['levy', -1.7, 6], ['levy', 1.7, 6], ['levy', 0, 7], ['levy', 3.2, 7], ['birdscarer', -3, 11], ['birdscarer', 4, 11]],
  'Wat': [['thresher', 0, 6]],
};
export function trial(cls: Cls, list: Line, bot: Bot, n = 8, cap = 100) { let lost = 0, wins = 0, time = 0; for (let s = 1; s <= n; s++) { const g = new Fight(s, cls, false); g.hero.x = 14; g.hero.z = 22; g.hero.face = 0; g.bring(list.map(([k, x, z]) => [k, 14 + x, 22 + z])); let t = 0; for (; t < cap && g.foes.some((f) => f.alive) && !g.hero.dead; t += STEP) { g.step(bot(g, t)); g.ev.length = 0; } lost += (g.hero.st.flask.charges - g.hero.flasks) * g.hero.st.flask.heal + 1 - g.hero.hp / g.hero.max; time += t; if (!g.hero.dead && t < cap) wins++; } return { lost: +(lost / n).toFixed(2), wins: wins / n, time: +(time / n).toFixed(0) }; }
