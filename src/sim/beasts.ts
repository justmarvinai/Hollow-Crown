/** Those with four legs and those who drive them: hounds that run round you, boars that can't stop, stags that kick, beaters, poachers, and the four in Hartwood everybody warns you about. Who may attack and when is in folk.ts. */
import { BERNER, BLOOM, PACK, SPUR, THRALE, TWELVE, type FoeAttack } from '../content/moves';
import type { Body, Foe } from './bodies';
import { land } from './field';
import type { Fight } from './fight';
import { clamp, hyp, ss, turn, wrap } from './math';
import { ours } from './mate';
import { clear } from './path';
import { hold, ignite, plant, setSnare } from './wood';

type Go = (x: number, z: number, v: number, a?: number) => void;
/** how far somebody is from looking at a point: 0 = straight at it */
const off = (b: Body, p: { x: number; z: number }) => Math.abs(wrap(Math.atan2(p.x - b.x, p.z - b.z) - b.face));
/** is somebody behind this animal, and close? */
const behind = (f: Foe, v: Body, r: number) => hyp(v.x - f.x, v.z - f.z) < r + f.r && off(f, v) > 1.95;

// ------------------------------------------------------------------ how patient they are
/** time until the next attack runs faster or slower: hounds wait until you look somewhere else, noise makes all animals bold, and nobody leaves somebody standing behind them */
export function haste(f: Foe, v: Body): number { let k = f.spur > 0 ? 1.7 : 1; if (f.def.role === 'pack') k *= off(v, f) < 0.95 ? PACK.front : off(v, f) > 1.7 ? PACK.back : 1; else if (f.def.attacks.kick && behind(f, v, 2.4)) k *= 3; return k; }
/** whoever stands at your back comes first */
export const order = (f: Foe, v: Body) => (f.def.role === 'pack' && off(v, f) > 1.7 ? -3 : 0);

// ------------------------------------------------------------------ what they do next
export function pickBeast(g: Fight, f: Foe, v: Body): string {
  const d = hyp(f.x - v.x, f.z - v.z) - f.r; if (f.def.role === 'pack') return d > 2.1 ? 'leap' : 'snap'; if (f.def.role === 'ram') return d > 3.2 && clear(f, v) ? 'charge' : 'hook'; if (behind(f, v, 2.4)) return 'kick'; return d > 3.8 || g.dice() < 0.28 ? 'leap' : 'sweep';
}
export function pickHunter(g: Fight, f: Foe, v: Body): string {
  const p = f.hp / f.max, d = hyp(f.x - v.x, f.z - v.z) - f.r + 0.4, r = g.dice();
  switch (f.kind) {
    case 'berner': if (f.calls < BERNER.calls.length && p < BERNER.calls[f.calls]!) { f.calls++; return 'loose'; } if (d < 3.6) return r < 0.72 ? 'round' : 'lash'; return f.count % 3 === 0 || r < 0.2 ? 'net' : 'lash';
    case 'gaffer': if (d > 3.4 && f.count % 2 === 0 && clear(f, v)) return 'charge'; if (off(f, v) > 1.6) return 'stamp'; return r < 0.42 ? 'hook' : r < 0.78 ? 'toss' : 'stamp';
    case 'twelve': if (f.calls < TWELVE.calls.length && p < TWELVE.calls[f.calls]!) { f.calls++; return 'bellow'; } if (behind(f, v, 3)) return 'kick'; if (d > 5.2) return r < 0.75 ? 'leap' : 'bellow'; return f.count % 5 === 4 ? 'bellow' : r < 0.62 ? 'sweep' : 'leap';
    case 'thrale': { const mine = g.snares.filter((s) => s.by === f.id && !s.shut).length; if (d < 3.4) return f.count % 2 ? 'hide' : 'stab'; if (mine < 2 && f.count % 3 === 1) return 'lay'; if (f.count % 4 === 3) return 'hide'; return r < 0.66 ? 'three' : 'pitch'; }
    default: return Object.keys(f.def.attacks)[0]!;
  }
}
/** a beater counts his animals. As long as there are some he makes noise, and when there are none he finds another */
export function drive(g: Fight, f: Foe, d: number): string | null { if (d < 2.7) return 'stick'; for (const o of g.foes) if (o.awake && o.def.beast && !o.def.elite && hyp(o.x - f.x, o.z - f.z) < SPUR.r) return 'clap'; if (f.calls >= 0 && f.calls < SPUR.drives) return 'drive'; return d < 9 ? 'stick' : null; }

// ------------------------------------------------------------------ where they are when it isn't their turn
/** hounds: a ring round you, all of them running the same way, as far from each other as they can. After a bite they are gone for a moment */
export function circle(g: Fight, f: Foe, v: Body, d: number, to: number, dt: number, go: Go) {
  let n = 0, k = 0; for (const o of g.foes) if (o.awake && o.def.role === 'pack') { if (o.id < f.id) k++; n++; } const [a, b] = f.def.stand, way = Math.floor(f.id / 3) % 2 && n < 3 ? -1 : 1, want = a + ((f.slot * 0.37) % 1) * (b - a), quick = f.spur > 0 ? SPUR.k : 1;
  if (f.flee > 0) { f.flee -= dt; const s = to + Math.PI + 0.8 * way; go(f.x + Math.sin(s) * 5, f.z + Math.cos(s) * 5, f.def.run * quick, 30); f.face = turn(f.face, Math.atan2(f.vx, f.vz), 11 * dt); return; }
  const ang = g.time * PACK.turn * way + (k / Math.max(1, n)) * Math.PI * 2 + Math.sin(g.time * 0.7 + f.wob) * 0.28, p = { x: v.x + Math.sin(ang) * want, z: v.z + Math.cos(ang) * want }; g.solid(p, f.r + 0.2); const l = hyp(p.x - f.x, p.z - f.z); go(p.x, p.z, (l > 2.2 || d > b + 3 ? f.def.run : f.def.speed) * quick, 22); const fast = hyp(f.vx, f.vz) > 1.2; f.face = turn(f.face, fast ? Math.atan2(f.vx, f.vz) : to, (fast ? 7 : 5) * dt);
}

// ------------------------------------------------------------------ through the air
/** where the jump ends, decided the moment they stop turning */
export function aim(g: Fight, f: Foe, a: FoeAttack, d: number, v: Body) { const l = clamp(d - (f.def.elite ? 0.4 : 0.15), 1, a.leap!.far), p = { x: f.x + Math.sin(f.face) * l, z: f.z + Math.cos(f.face) * l }; g.solid(p, f.r); f.lx = p.x; f.lz = p.z; f.ox = f.x; f.oz = f.z; void v; }
export function fly(f: Foe, a: FoeAttack) { const t0 = a.leap!.t0; if (f.mt < t0) { f.ox = f.x; f.oz = f.z; f.air = 0; return; } const u = clamp((f.mt - t0) / (a.at - t0)), k = (ss(-0.2, 1.3, u) - 0.0486) / 0.8474; /* off the ground, fastest in the middle */ f.air = u < 1 ? Math.sin(Math.PI * u) : 0; const x = f.ox + (f.lx - f.ox) * k, z = f.oz + (f.lz - f.oz) * k; f.vx = f.vz = 0; f.x = x; f.z = z; }

// ------------------------------------------------------------------ everything that isn't a blow
/** the moment of an attack that has something else in it. True = that was all */
export function special(g: Fight, f: Foe, a: FoeAttack, v: Body): boolean {
  if (a.clap) { g.ev.push({ t: 'clap', id: f.id, x: f.x, z: f.z }); for (const o of g.foes) if (o.awake && o.def.beast && hyp(o.x - f.x, o.z - f.z) < SPUR.r) { o.spur = a.clap; o.rest = Math.min(o.rest, 0.5); } return true; }
  if (a.snare) { const s = Math.sin(f.face), c = Math.cos(f.face); if (a.snare === 1) setSnare(g, f.x + s * 0.35, f.z + c * 0.35, f.id); else { const mine = g.snares.filter((q) => q.by === f.id && !q.shut); for (const q of mine.slice(0, Math.max(0, mine.length + a.snare - THRALE.snares))) q.t = q.life; for (let i = 0; i < a.snare; i++) { const w = (i - (a.snare - 1) / 2) * 1.5, l = 2.1 + (i % 2) * 0.8; setSnare(g, f.x + s * l + c * w, f.z + c * l - s * w, f.id); } } return true; }
  if (a.bloom) { g.ev.push({ t: 'bellow', id: f.id, x: f.x, z: f.z }); const L = ours(g) as Body[]; for (const o of L) plant(g, o.x, o.z, BLOOM.wait, f); for (let i = 0; i < a.bloom; i++) { const w = g.dice() * 6.28, l = 1.8 + g.dice() * 4.4, o = L[i % Math.max(1, L.length)] ?? v; plant(g, o.x + Math.sin(w) * l, o.z + Math.cos(w) * l, BLOOM.wait + 0.12 * i, f); } g.later(BLOOM.more, () => { if (f.alive) for (const o of ours(g) as Body[]) plant(g, o.x, o.z, BLOOM.wait, f); }); return true; }
  if (a.hide) { f.under = true; g.ev.push({ t: 'hide', id: f.id, s: 'in', x: f.x, z: f.z }); return true; }
  return false;
}
/** back from wherever she was, somewhere you aren't looking */
export function appear(g: Fight, f: Foe, v: Body) {
  const B = land.bounds, q = { x: 0, z: 0 }; let bx = f.x, bz = f.z, bs = -9; for (let i = 0; i < 18; i++) { const a = v.face + Math.PI + (i % 2 ? -1 : 1) * Math.floor(i / 2) * 0.35 + g.dice() * 0.2, l = 7.5 + g.dice() * 3.5; q.x = clamp(v.x + Math.sin(a) * l, B.x0 + 1, B.x1 - 1); q.z = clamp(v.z + Math.cos(a) * l, B.z0 + 1, B.z1 - 1); g.solid(q, f.r + 0.15); const d = hyp(q.x - v.x, q.z - v.z); if (d < 6 || d > 13 || !clear(q, v)) continue; const s = Math.min(d, 9) - i * 0.25; if (s > bs) { bs = s; bx = q.x; bz = q.z; } }
  f.x = bx; f.z = bz; f.vx = f.vz = f.kx = f.kz = 0; f.face = Math.atan2(v.x - f.x, v.z - f.z); f.under = false; g.ev.push({ t: 'hide', id: f.id, s: 'out', x: f.x, z: f.z });
}
/** what an arrow or a net still does after it has hit */
export function sting(g: Fight, kind: string, o: Body) { if (kind === 'pitch') ignite(g, o); else if (kind === 'net') { hold(g, o, 1.5); g.ev.push({ t: 'netted', id: o.id, x: o.x, z: o.z }); } }
/** an animal falls. What grew on it doesn't stay where it is */
export function leftover(g: Fight, f: Foe) { if (f.kind === 'stag') plant(g, f.x, f.z, 1.25, f, 2.1, BLOOM.dmg * 0.9); if (f.kind === 'berner') for (const o of g.foes) if (o.kind === 'hound' && o.pack === f.pack && o.alive) { o.rest = Math.max(o.rest, 2.5); g.stagger(o); } }
