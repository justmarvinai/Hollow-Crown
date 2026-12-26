/** Draws what the hands do in the country and what they do it to: veins, trees, herbs, the line in the water, hay, bells, wells, things that break. The rules are in sim/wild.ts, the animals in beasts.ts. */
import { HANDS } from '../content/moves';
import { HAND_TOOL } from '../content/poses/trades';
import { ANGLE, FISH, GEMS, MATS, WORK, type FishId, type GemId, type MatId, type NodeSpot, type WoodId } from '../content/trades';
import type { Nook } from '../content/wild';
import type { Ev } from '../sim/bodies';
import { height, land, pondD, WATER } from '../sim/field';
import { Wild } from '../sim/wild';
import { clamp, damp, hyp, lerp, TAU } from '../sim/math';
import { add, len, mad, mul, norm, qmul, qx, qy, qz, rot, sub, type Q, type V } from '../anim/v3';
import { Trail, type Col } from '../render/fx';
import type { LooseKind } from '../render/world';
import { GLEAM } from './finds';
import type { Show } from './show';

/** the colour a piece of it has while it flies to you */
const HUE: Record<MatId, string> = { iron: '#a07a68', copper: '#d27a42', silver: '#d3dde6', star: '#8fa8f0', peridot: '#8fd84c', sapphire: '#3b78ea', amethyst: '#a95ce0', amber: '#f2a326', ash: '#e6d3a8', oak: '#b98d58', yew: '#c66c3e', thorn: '#8d6c60', sorrel: '#86b23e', garlic: '#e6efdc', borage: '#6a80e6', saffron: '#b487e6', gudgeon: '#c9c2a8', perch: '#9fae62', tench: '#7d8a4c', eel: '#5f6a58', pike: '#8fa26a', miller: '#d6b26a', cep: '#b07a48', trout: '#b98f6a', venison: '#b3524a', boarhide: '#6e5a4c', deerhide: '#b98a5c' };
const COOL: Col = [0.72, 0.9, 1.3], WET: Col = [0.92, 0.96, 0.98], FLAME: Col = [1.5, 0.82, 0.28], EARTH: Col = [0.36, 0.25, 0.16], FISHY = new Set<string>(Object.keys(FISH)), isGem = (m: MatId): m is GemId => (GEMS as MatId[]).includes(m), UP: V = [0, 1, 0];
/** when a move of the hands does something that can be heard and seen, apart from what the rules say */
const BEATS: Partial<Record<string, readonly number[]>> = { mine: [0.42], fell: [0.42], search: [0.16, 0.42, 0.68], dig: [0.46, 0.78, 1.1, 1.42], sip: [0.46], cast: [0.5], eat: [0.26, 0.82], toss: [0.4], shake: [0.4] };
/** how a tree goes over: slowly, then all at once. The sound knows the same moment */
const FALL = 1.82, LIE = 0.45;
type Bit = { mat: MatId; k: LooseKind; p: V; v: V; a: number; b: number; wa: number; wb: number; t: number; wait: number; s: number; n: number; go: number; first: boolean };
type Fell = { n: NodeSpot; t: number; dx: number; dz: number; items: { mat: MatId; n: number; first: boolean }[]; down: boolean };
class Jolt { a = 0; b = 0; va = 0; vb = 0; }
/** upright, turned by ry, leaning by lx and lz */
const lean = (ry: number, lx: number, lz: number): Q => { const a = hyp(lx, lz), q = qy(ry); if (a < 1e-5) return q; const s = Math.sin(a / 2) / a; return qmul([lz * s, 0, -lx * s, Math.cos(a / 2)], q); };
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, rnd = (a = 0, b = 1) => a + Math.random() * (b - a);

export class Country {
  private jolts = new Map<string, Jolt>(); private bits: Bit[] = []; private fells: Fell[] = []; private later: { t: number; f: () => void }[] = []; private was = 0; private wasMove: string | null = null; private trail = new Trail([0.95, 0.97, 1], 0.8, 0.12);
  /** how hard the line is pulled, smoothed: the pose follows it */ pull = 0; private flex: V = [0, 0, 0]; private flexV: V = [0, 0, 0]; private tip: V | null = null; private bob: V = [0, 0, 0]; private dip = 0; private side = 0; private hum = 0; private crowns = new Map<string, [V, number][]>(); private away: { x: number; z: number; a: number; t: number } | null = null;
  /** something has reached your bag: say so */ got: (m: MatId, n: number, first: boolean) => void = () => {};
  constructor(private w: Show) {}
  reset() { this.jolts.clear(); this.bits = []; this.fells = []; this.later = []; this.pull = 0; this.tip = null; this.away = null; this.crowns.clear(); this.trail.pts.length = 0; this.trail.prev = null; }
  private after(t: number, f: () => void) { this.later.push({ t, f }); }
  private jolt(id: string) { let j = this.jolts.get(id); if (!j) this.jolts.set(id, (j = new Jolt())); return j; }
  private kick(id: string, dx: number, dz: number, k: number) { const j = this.jolt(id); j.va += dx * k; j.vb += dz * k; }
  /** from the hero to there */
  private from(x: number, z: number): [number, number] { const H = this.w.heroP, dx = x - H[0], dz = z - H[2], l = hyp(dx, dz) || 1; return [dx / l, dz / l]; }
  private near(x: number, z: number, r = 36) { return hyp(x - this.w.heroP[0], z - this.w.heroP[2] + 3) < r; }
  private snd(n: string, x: number, z: number, v = 0.7, r = 1, vary = 0.07, delay = 0) { this.w.snd.play(n, { x, z, v, r, vary, ...(delay ? { delay } : {}) }); }

  // ------------------------------------------------------------------ water
  ripple(x: number, z: number, r: number, a = 0.5, life = 0.9) { this.w.fx.decals.arc(x, z, 0, Math.PI, r, { kind: 1, life, prog: 0, alpha: a, col: [0.9, 1, 1.1], id: -9, wet: true }); }
  splash(x: number, z: number, k: number) { const fx = this.w.fx; for (let i = 0; i < 5 + k * 12; i++) { const a = rnd(0, TAU), s = rnd(0.3, 1) * (0.7 + k); fx.puffs.add({ x: x + Math.sin(a) * 0.1, y: WATER + 0.05, z: z + Math.cos(a) * 0.1, vx: Math.sin(a) * s, vy: rnd(1.2, 2.2) * (0.6 + k * 0.7), vz: Math.cos(a) * s, size: rnd(0.07, 0.17) * (0.8 + k * 0.5), grow: 0.8, a: 0.75, c: WET, g: 7, drag: 0.8, life: rnd(0.3, 0.6) }); } this.ripple(x, z, 0.7 + k * 1.3, 0.55, 0.9 + k * 0.3); }

  // ------------------------------------------------------------------ what happened
  react(e: Ev) {
    const w = this.w, fx = w.fx, g = w.g;
    switch (e.t) {
      case 'stroke': this.stroke(e); break;
      case 'timed': { const [dx, dz] = this.from(e.x, e.z), p = w.at(e.x - dx * 0.4, e.z - dz * 0.4, 0.8); fx.star(p, 1.1, 1.5, COOL, 0.16, 0); fx.ring(p, 0.9, 0.8, COOL, 0.22); w.snd.play('tick', { v: 0.5, r: 1.5, vary: 0 }); break; }
      case 'gather': this.gather(e.mat, e.n, e.x, e.z, e.first); break;
      case 'nook': this.nook(e); break;
      case 'apple': { const p = w.at(e.x, e.z, 0.15); this.snd('munch', e.x, e.z, 0.5); fx.scraps(p, [0, 1, 0], 4, 'petal', 1, 1, 1); this.heal(0.5); break; }
      case 'litter': { const p = w.at(e.x, e.z, 0.35), K = e.kind; this.snd(K === 'pot' ? 'shatter' : K === 'crate' ? 'smash' : 'burst', e.x, e.z, K === 'sack' ? 0.4 : 0.55, K === 'pot' ? 1.5 : 1.25, 0.12); fx.scraps(p, [0, 0.4, 0], 13, K === 'pot' ? 'stone' : K === 'crate' ? 'chip' : 'straw', 3, 1, 2.2); if (K === 'crate') for (let i = 0; i < 6; i++) fx.bits.add({ x: p[0], y: p[1], z: p[2], vx: rnd(-2.6, 2.6), vy: rnd(1, 3), vz: rnd(-2.6, 2.6), size: 0.1, len: 3.4, c: [0.52, 0.37, 0.21], life: rnd(2, 3.4), drag: 1.2, shape: 0 }); fx.dust(p, 5, 0.5, 1.2, [0, 0, 0], 0.34, K === 'sack' ? [0.92, 0.86, 0.7] : undefined); break; }
      case 'tolled': this.kick('bell', 0.4, 1, 3.4); if (e.n) this.snd('notice', e.x, e.z, 0.6, 0.8); else { w.snd.play('secret', { v: 0.8, vary: 0 }); w.roll(e.x, e.z, 6, 0.8, 0.6, COOL); } break;
      case 'goose': if (e.s === 'run') { this.snd('honk', e.x, e.z, 0.8); fx.scraps(w.at(e.x, e.z, 0.4), UP, 5, 'petal', 1.4, 1, 1.6); } else { const q = g.wild.goose; this.away = { x: e.x, z: e.z, a: (q?.face ?? 0) + (e.s === 'got' ? 0.6 : 0), t: 0 }; this.snd('honk', e.x, e.z, 0.9, e.s === 'got' ? 1.12 : 0.95); if (e.s === 'got') { const p = w.at(e.x, e.z, 0.5); this.snd('purse', e.x, e.z, 0.9); fx.star(p, 1.3, 1.3, [1.4, 1.15, 0.6], 0.2); for (let i = 0; i < 16; i++) fx.bits.add({ x: p[0], y: p[1], z: p[2], vx: rnd(-1.6, 1.6), vy: rnd(0.8, 2.6), vz: rnd(-1.6, 1.6), size: 0.07, len: 1.8, c: [0.97, 0.96, 0.92], life: rnd(1.4, 2.8), g: 1.4, drag: 2.4, shape: 1 }); } } break;
      case 'line': this.line(e); break;
      case 'ate': this.heal(1); this.snd('munch', w.heroP[0], w.heroP[2], 0.35, 1.2); break;
      default: break;
    }
  }
  private heal(k: number) { const w = this.w, h = w.g.hero; for (let i = 0; i < 5 + k * 9; i++) { const a = rnd(0, TAU), r = rnd(0.2, 0.5); w.fx.glow([h.x + Math.sin(a) * r, w.heroP[1] + rnd(0.2, 1.2), h.z + Math.cos(a) * r], 0.09, 0.9 * k + 0.4, [0.6, 1.25, 0.6], rnd(0.5, 0.9), rnd(0.8, 1.5)); } }
  private stroke(e: Extract<Ev, { t: 'stroke' }>) {
    const w = this.w, fx = w.fx, [dx, dz] = this.from(e.x, e.z), n = [...w.g.wild.nodes, ...w.g.wild.nooks].find((q) => q.id === e.id), back: V = [-dx, 0.35, -dz], big = e.last || e.clean;
    if (e.late) { this.snd(e.k === 'mine' ? 'pick' : 'hew', e.x, e.z, 0.35, 1.3); return; }
    if (e.k === 'mine') {
      const p = w.at(e.x - dx * 0.55, e.z - dz * 0.55, 0.42); this.snd('pick', e.x, e.z, 0.75, e.clean ? 1.07 : 1); fx.sparks(p, back, big ? 20 : 10, 5.5, [1.5, 1.3, 0.9]); fx.scraps(p, back, big ? 12 : 7, 'stone', 3.2, 0.8, 2); fx.dust(p, 3, 0.35, 0.9, [0, 0, 0], 0.3, [0.72, 0.68, 0.62]); this.kick(e.id, dx, dz, 0.55); w.shake(e.clean ? 0.2 : 0.12, [dx, -0.5, dz], 0.04); if (e.clean) fx.star(p, 0.9, 1.2, COOL, 0.13);
      if (e.last) { const q = w.at(e.x, e.z, 0.4); this.snd('rubble', e.x, e.z, 0.9, 1, 0.04); fx.scraps(q, UP, 26, 'stone', 3.6, 1, 3); fx.dust(q, 12, 0.8, 2, [0, 0, 0], 0.4, [0.74, 0.7, 0.64]); w.shake(0.32); for (let i = 0; i < 7; i++) fx.star([q[0] + rnd(-0.6, 0.6), q[1] + rnd(0, 0.7), q[2] + rnd(-0.6, 0.6)], rnd(0.25, 0.5), 1.2, [1.2, 1.2, 1.3], rnd(0.15, 0.4)); }
    } else if (e.k === 'wood') {
      const p = w.at(e.x - dx * 0.24, e.z - dz * 0.24, 0.38); this.snd('hew', e.x, e.z, 0.8, e.clean ? 1.06 : 0.98); fx.scraps(p, back, big ? 15 : 9, 'chip', 3.4, 0.7, 2.4); for (let i = 0; i < (big ? 7 : 4); i++) fx.bits.add({ x: p[0], y: p[1], z: p[2], vx: back[0] * rnd(1, 3) + rnd(-1, 1), vy: rnd(1.4, 3.2), vz: back[2] * rnd(1, 3) + rnd(-1, 1), size: 0.055, len: 1.6, c: [0.93, 0.8, 0.55], life: rnd(2, 4), drag: 1.1, shape: 0 }); this.kick(e.id, dx, dz, e.clean ? 0.42 : 0.28); w.shake(e.clean ? 0.18 : 0.1, [dx, 0, dz], 0.04); if (e.clean) fx.star(p, 0.8, 1.1, COOL, 0.13); this.leaves(e.x, e.z, big ? 14 : 7, n && 'k' in n && n.k === 'thorn' ? 1.4 : 3.6);
      if (e.last && n && n.k in MATS) { this.fells.push({ n: n as NodeSpot, t: 0, dx, dz, items: [], down: false }); this.snd('timber', e.x, e.z, 1, 1, 0); } else if (e.last) { this.snd('smash', e.x, e.z, 0.8, 0.7); w.shake(0.3); fx.dust(w.at(e.x, e.z, 0.3), 10, 0.7, 1.6, [0, 0, 0], 0.4); }
    } else { const p = w.at(e.x, e.z, 0.3); this.snd('snip', e.x, e.z, 0.7); fx.scraps(p, back, n?.k === 'bramble' ? 16 : 9, 'grass', 2.2, 0.8, 2); this.kick(e.id, -dx, -dz, 0.5); if (e.clean) fx.star(p, 0.7, 1.1, COOL, 0.13); if (n?.k === 'bramble') { this.snd('rustle', e.x, e.z, 0.5, 0.8); this.leaves(e.x, e.z, 12, 0.7); } }
  }
  leaves(x: number, z: number, n: number, y: number) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(0.2, 1.5), p = this.w.at(x + Math.sin(a) * r, z + Math.cos(a) * r, y + rnd(-0.4, 1.2)); this.w.fx.bits.add({ x: p[0], y: p[1], z: p[2], vx: rnd(-0.5, 0.5), vy: rnd(-0.6, 0.3), vz: rnd(-0.5, 0.5), size: rnd(0.05, 0.085), len: 1.5, c: Math.random() < 0.3 ? [0.55, 0.62, 0.18] : [0.3, 0.5, 0.13], life: rnd(2, 4.5), g: 1.1, drag: 1.9, shape: 1 }); } }
  private gather(m: MatId, n: number, x: number, z: number, first: boolean) {
    if (FISHY.has(m)) { this.after(0.75, () => this.got(m, n, first)); return; } const f = this.fells.find((q) => !q.down && hyp(q.n.x - x, q.n.z - z) < 0.1); if (f) { f.items.push({ mat: m, n, first }); return; } this.burst(m, n, first, this.w.at(x, z, 0.5));
  }
  /** pieces of it jump out, lie there for a moment and come to you */
  private burst(m: MatId, n: number, first: boolean, p: V, wide = 1) {
    const M = MATS[m], gem = isGem(m), k: LooseKind = gem ? 'jewel_tie' : M.trade === 'mine' ? 'lump_tie' : M.trade === 'wood' ? 'billet_tie' : 'sprig_tie', c = Math.min(6, n), H = this.w.heroP, a0 = Math.atan2(H[0] - p[0], H[2] - p[2]);
    for (let i = 0; i < c; i++) { const a = a0 + rnd(-1.5, 1.5), s = rnd(0.7, 1.7) * wide; this.bits.push({ mat: m, k, p: [p[0] + rnd(-0.15, 0.15), p[1] + rnd(0, 0.2), p[2] + rnd(-0.15, 0.15)], v: [Math.sin(a) * s, rnd(3, 4.4), Math.cos(a) * s], a: rnd(0, TAU), b: rnd(0, TAU), wa: rnd(-9, 9), wb: rnd(-9, 9), t: 0, wait: 0.78 + i * 0.07 + (gem ? 0.35 : 0), s: gem ? 1.5 : M.trade === 'wood' ? 1 : 1.25, n: Math.floor(n / c) + (i < n % c ? 1 : 0), go: 0, first: first && !i }); }
    if (gem) { this.w.fx.star(p, 1.5, 1.6, GLEAM[M.tone], 0.3); this.snd('set', p[0], p[2], 0.7, 1.2, 0); }
  }
  private nook(e: Extract<Ev, { t: 'nook' }>) {
    const w = this.w, fx = w.fx, p = w.at(e.x, e.z, 0.5), [dx, dz] = this.from(e.x, e.z), straw = (n: number) => fx.scraps(p, [-dx * 0.5, 0.7, -dz * 0.5], n, 'straw', 3, 1, 2.6);
    if (e.what.startsWith('draw')) { w.snd.play('paper', { v: 0.8, vary: 0 }); w.snd.play('secret', { v: 0.7, vary: 0, delay: 0.25 }); fx.star(w.at(e.x, e.z, 0.8), 1.2, 1.2, COOL, 0.3); return; }
    switch (e.k) {
      case 'cock': straw(e.what === 'sleeper' ? 46 : 26); fx.dust(p, 5, 0.6, 1, [0, 0, 0], 0.3, [0.95, 0.84, 0.55]); this.snd('rustle', e.x, e.z, 0.7); if (e.what === 'hen') w.live.beasts.burst(e.x, e.z, -dx, -dz); if (e.what === 'sleeper') this.snd('notice', e.x, e.z, 0.7); break;
      case 'boughs': this.snd('shake', e.x, e.z, 0.8); this.leaves(e.x, e.z, 26, 1.7); this.kick(e.id, dx, dz, 1.6); w.shake(0.12, [dx, 0, dz], 0.05); break;
      case 'font': this.heal(1.2); this.snd('splash', e.x, e.z, 0.3, 1.5); break;
      case 'post': if (e.what === 'all') { w.snd.play('secret', { v: 0.9, vary: 0 }); for (const n of w.g.wild.nooks) if (n.k === 'post') fx.star(w.at(n.x, n.z, 1.5), 1.6, 1.4, FLAME, 0.6); w.roll(e.x, e.z, 5, 0.8, 0.7, [1.3, 0.95, 0.5]); break; } this.snd('candle', e.x, e.z, 0.8); fx.star(w.at(e.x, e.z, 1.46), 0.9, 1.4, FLAME, 0.3); this.heal(0.5); break;
      case 'toll': this.kick('bell', dx, dz, 5); this.after(0.62, () => this.kick('bell', -dx, -dz, 3)); w.snd.play('harvestbell', { v: 0.9, vary: 0, x: e.x, z: e.z }); w.roll(e.x, e.z, 12, 1.1, 0.35, COOL); w.live.scare(e.x, e.z, 40); break;
      case 'penny': if (e.what === 'poor') break; this.snd('coin', e.x, e.z, 0.35, 1.5); this.after(0.95, () => { this.snd('plop', e.x, e.z, 0.6, 0.8); fx.star(w.at(e.x, e.z, 1.0), 1, 1.2, COOL, 0.35); this.heal(0.6); }); break;
      case 'pet': if (e.what === 'button') w.live.button.pet(); else w.live.beasts.pet(e.what); break;
      case 'doll': w.snd.play('doll', { v: 0.8, vary: 0 }); fx.scraps(w.at(e.x, e.z, 0.2), UP, 12, 'straw', 1.6, 1, 1.8); fx.star(w.at(e.x, e.z, 0.3), 1.1, 1.3, [1.35, 1.1, 0.6], 0.3); break;
      case 'page': w.snd.play('paper', { v: 0.8, vary: 0 }); break;
      case 'dig': this.snd('lid', e.x, e.z, 0.8); w.snd.play('secret', { v: 0.8, vary: 0, delay: 0.2 }); fx.star(p, 1.8, 1.4, [1.4, 1.1, 0.55], 0.35); this.soil(e.x, e.z, 24); break;
      case 'bramble': case 'log': case 'boulder': { this.after(0.25, () => w.snd.play('secret', { v: 0.8, vary: 0 })); if (e.k === 'bramble') for (let i = -3; i <= 3; i++) { fx.scraps(w.at(e.x + i * 1.1, e.z, 0.5), UP, 12, 'grass', 2.4, 1, 2.4); this.leaves(e.x + i * 1.1, e.z, 7, 0.8); } break; }
      case 'seat': this.after(0.2, () => { this.snd('timber', e.x, e.z, 0.9, 1.15, 0); w.shake(0.4); }); this.after(0.9, () => w.snd.play('secret', { v: 0.8, vary: 0 })); this.leaves(e.x, e.z, 30, 3.4); fx.scraps(p, UP, 24, 'chip', 4, 1, 3); fx.dust(p, 12, 0.9, 2.4, [0, 0, 0], 0.42); break;
      case 'gates': this.snd('unbar', e.x, e.z, 1, 1, 0); this.after(0.3, () => this.snd('bark', e.x, e.z - 1, 0.7)); w.snd.play('secret', { v: 0.7, vary: 0, delay: 1 }); break;
      case 'horn': this.snd('stick', e.x, e.z, 0.5, 1.2); w.snd.play('found', { v: 0.7, vary: 0, delay: 0.2 }); fx.star(w.at(e.x, e.z, 1.1), 1.4, 1.3, [1.35, 1.22, 0.86], 0.35); break;
      case 'sign': this.snd('rustle', e.x, e.z, 0.5); fx.star(w.at(e.x, e.z, 0.4), 1.1, 1.1, COOL, 0.3); break;
      case 'sunk': w.snd.play('secret', { v: 0.8, vary: 0, delay: 0.3 }); break;
      case 'torch': this.snd('candle', e.x, e.z, 0.8); fx.star(p, 1, 1.4, FLAME, 0.3); break; case 'bar': case 'lift': this.snd('stick', e.x, e.z, 0.6, 0.8); break;
    }
  }
  private soil(x: number, z: number, n: number) { const p = this.w.at(x, z, 0.12), [dx, dz] = this.from(x, z); for (let i = 0; i < n; i++) this.w.fx.bits.add({ x: p[0] + rnd(-0.2, 0.2), y: p[1], z: p[2] + rnd(-0.2, 0.2), vx: -dx * rnd(0.4, 2.2) + rnd(-0.9, 0.9), vy: rnd(1.6, 3.4), vz: -dz * rnd(0.4, 2.2) + rnd(-0.9, 0.9), size: rnd(0.03, 0.07), len: 1.1, c: EARTH, life: rnd(2, 4), drag: 0.9, shape: 1 }); }
  private line(e: Extract<Ev, { t: 'line' }>) {
    const { x, z } = e; switch (e.s) {
      case 'splash': this.splash(x, z, 0.1); this.snd('plop', x, z, 0.7); this.dip = -0.05; break;
      case 'nibble': this.dip -= 0.075; this.ripple(x, z, 0.5, 0.45, 0.6); this.snd('nibble', x, z, 0.6); this.flexV[1] -= 1.2; break;
      case 'bite': this.dip -= 0.24; this.splash(x, z, 0.3); this.snd('bite', x, z, 1, 1, 0.03); this.flexV[1] -= 5; this.w.fx.star([x, WATER + 0.35, z], 1.2, 1.5, COOL, 0.35, 0); this.w.fx.ring([x, WATER + 0.2, z], 1.4, 0.9, COOL, 0.4); break;
      case 'hook': this.splash(x, z, 0.5); this.snd('splash', x, z, 0.6); this.flexV[1] -= 7; this.w.shake(0.12); break;
      case 'run': this.splash(this.bob[0], this.bob[2], 0.55); this.snd('splash', this.bob[0], this.bob[2], 0.55, 1.1); this.flexV[1] -= 4; break;
      case 'early': case 'missed': this.snd('splash', x, z, 0.25, 1.3); this.ripple(x, z, 0.8, 0.4); this.flexV[1] += 2; break;
      case 'slip': this.snd('splash', this.bob[0], this.bob[2], 0.5, 0.9); this.splash(this.bob[0], this.bob[2], 0.4); this.flexV[1] += 6; break;
      case 'snap': this.w.snd.play('snap', { v: 0.9 }); this.splash(this.bob[0], this.bob[2], 0.5); this.flexV[1] += 9; this.w.shake(0.15); break;
      case 'land': this.w.snd.play('landed', { v: 0.9, vary: 0 }); this.splash(this.bob[0], this.bob[2], 1); break;
    }
  }

  // ------------------------------------------------------------------ every frame
  frame(dt: number, k: number) {
    const w = this.w, L = w.st.world.loose; for (const q of this.later) q.t -= dt; if (this.later.length) { const now = this.later.filter((q) => q.t <= 0); this.later = this.later.filter((q) => q.t > 0); for (const q of now) q.f(); }
    for (const [id, j] of this.jolts) { const n = Math.max(1, Math.ceil(dt * 120)), s = dt / n, c = id === 'bell' ? [22, 0.7] : [190, 5.5]; for (let i = 0; i < n; i++) { j.va += (-j.a * c[0]! - j.va * c[1]!) * s; j.vb += (-j.b * c[0]! - j.vb * c[1]!) * s; j.a += j.va * s; j.b += j.vb * s; } if (Math.abs(j.a) + Math.abs(j.b) + Math.abs(j.va) + Math.abs(j.vb) < 1e-4) this.jolts.delete(id); }
    if (!L.full || !w.st.there) return; this.nodes(dt); this.nooks(dt); this.falling(dt); this.flying(dt); this.goose(dt, k); this.hands(dt);
  }
  private still = new Jolt();
  private nodes(dt: number) {
    const w = this.w, fx = w.fx, W = w.g.wild, L = w.st.world.loose, t = w.time;
    for (const n of W.nodes) {
      if (!this.near(n.x, n.z)) continue; const y = height(n.x, n.z), ry = n.ry ?? (n.x * 1.7 + n.z) % TAU, s = n.s ?? 1, j = this.jolts.get(n.id) ?? this.still, up = W.ready(n), o = Wild.trade(n), K = n.k as string;
      if (o === 'mine') { w.st.marks.press(n.x, n.z, 1.0 * s, 0.95); if (!up) { L.put('vein_rest', n.x, y, n.z, ry, 0, 0, s); continue; } L.hold(`vein_${K}` as LooseKind, [n.x + j.a * 0.25, y, n.z + j.b * 0.25], lean(ry, j.a * 0.35, j.b * 0.35), s); if (Math.random() < dt * 0.9) { const a = rnd(0, TAU), r = rnd(0.2, 0.7), c = K === 'copper' ? [1.4, 0.85, 0.5] : K === 'star' ? [0.8, 0.95, 1.5] : [1.15, 1.2, 1.3]; fx.star([n.x + Math.sin(a) * r, y + rnd(0.3, 0.9), n.z + Math.cos(a) * r + 0.2], rnd(0.22, 0.4), 1.1, c as Col, 0.3); } }
      else if (o === 'wood') { w.st.marks.press(n.x, n.z, 0.5 * s, 0.9); L.put(`stump_${K}` as LooseKind, n.x, y, n.z, ry, 0, 0, s); if (!up) continue; const g = 0.006 + w.gust * 0.012, lx = j.a * 0.22 + Math.sin(t * 1.1 + n.x) * g + g, lz = j.b * 0.22 + Math.cos(t * 0.9 + n.z) * g * 0.6; this.tree(K, [n.x, y + 0.3 * s, n.z], lean(ry, lx, lz), s, s); }
      else if (o === 'herb') { w.st.marks.press(n.x, n.z, 0.34, 0.85); if (!up) { if (W.up.has(n.id)) L.put('cutherb', n.x, y, n.z, ry, 0, 0, s * 1.2); continue; } const g = 0.05 + w.gust * 0.07; L.hold(K as LooseKind, [n.x, y, n.z], lean(ry, j.a + Math.sin(t * 1.9 + n.x * 3) * g + g * 0.6, j.b + Math.cos(t * 1.5 + n.z * 2) * g * 0.7), s * 1.25); if (n.k !== 'water' && MATS[n.k].grade >= 2 && Math.random() < dt * 0.6) fx.star([n.x + rnd(-0.2, 0.2), y + rnd(0.3, 0.8), n.z + rnd(-0.2, 0.2)], 0.24, 0.9, [1, 1, 1.2], 0.3); }
      else { L.put('pail', n.x + Math.sin(ry + 2) * 0.75, height(n.x + Math.sin(ry + 2) * 0.75, n.z + Math.cos(ry + 2) * 0.75), n.z + Math.cos(ry + 2) * 0.75, ry); this.water(n, dt, W.fishLeft(n)); }
    }
  }
  private tree(k: string, p: V, q: Q, s: number, crown: number) { const L = this.w.st.world.loose; L.hold(`tree_${k}` as LooseKind, p, q, s); if (crown > 0.02) L.hold(`tree_${k}_leaf` as LooseKind, p, q, crown); }
  private leaps = new Map<string, { t: number; x: number; z: number; a: number }>();
  /** where fish are, they can be seen: rings, bubbles, and now and then one jumps */
  private water(n: NodeSpot, dt: number, left: number) {
    const w = this.w, fx = w.fx, [x, z] = n.to!, L = w.st.world.loose, busy = w.g.wild.line?.spot === n.id; if (left > 0 && !busy) { if (Math.random() < dt * (0.35 + left * 0.12)) { const a = rnd(0, TAU), r = rnd(0, 1.1), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (pondD(X, Z) < -0.4) { this.ripple(X, Z, rnd(0.45, 0.9), 0.5, 1.1); for (let i = 0; i < 3; i++) fx.puffs.add({ x: X + rnd(-0.1, 0.1), y: WATER + 0.03, z: Z + rnd(-0.1, 0.1), vx: 0, vy: 0.05, vz: 0, size: 0.06, grow: 0.4, a: 0.8, c: WET, g: 0, life: 0.5 }); } } if (!this.leaps.has(n.id) && Math.random() < dt * 0.07) { this.leaps.set(n.id, { t: 0, x, z, a: rnd(0, TAU) }); this.splash(x, z, 0.25); this.snd('splash', x, z, 0.3, 1.4); } }
    const o = this.leaps.get(n.id); if (o) { const T = 0.62, u = (o.t += dt) / T, sx = Math.sin(o.a), sz = Math.cos(o.a), px = o.x + sx * (u - 0.0) * 0.8, pz = o.z + sz * u * 0.8, y = WATER - 0.1 + 0.62 * 4 * u * (1 - u); L.hold(n.deep ? 'fish_perch' : 'fish_gudgeon', [px, y, pz], qmul(qy(o.a), qx(-1.1 + 2.2 * u)), 0.3); if (u >= 1) { this.leaps.delete(n.id); this.splash(px, pz, 0.35); } }
  }
  /** where apples hang in this tree, by its own turn and size */
  private crown(n: Nook): [V, number][] {
    let c = this.crowns.get(n.id); if (c) return c; const P = land.props.find((q) => q.k === 'apple' && hyp(q.x - n.x, q.z - n.z) < 0.6), ry = P?.ry ?? 0, s = P?.s ?? 1, y = height(n.x, n.z), sd = n.x * 13.7 + n.z * 5.3; c = Array.from({ length: 11 }, (_, i): [V, number] => { const a = (i / 11) * TAU + hash(sd + i) * 0.5, e = -0.5 + hash(sd + i * 3.1) * 1.0, r = 0.93; const p = rot(qy(ry), [0.35 + Math.sin(a) * Math.cos(e) * 1.32 * r, 1.72 + Math.sin(e) * 0.72 * r, Math.cos(a) * Math.cos(e) * 1.42 * r]); return [[n.x + p[0] * s, y + p[1] * s, n.z + p[2] * s], hash(sd + i * 7.7) * TAU]; }); this.crowns.set(n.id, c); return c;
  }
  private nooks(dt: number) {
    const w = this.w, fx = w.fx, g = w.g, W = g.wild, L = w.st.world.loose, t = w.time, night = w.st.world.dark, job = W.job;
    for (const n of W.nooks) {
      if (!this.near(n.x, n.z)) continue; const y = height(n.x, n.z), ry = n.ry ?? 0, s = n.s ?? 1, done = W.done(n), j = this.jolts.get(n.id) ?? this.still, P = w.st.marks;
      switch (n.k) {
        case 'cock': P.press(n.x, n.z, 1.3, 0.95); L.hold(done ? 'cock_rest' : 'cock', [n.x, y, n.z], lean(ry, j.a * 0.3, j.b * 0.3), done ? s * 0.8 : s); break;
        case 'boughs': if (!done) for (const [p, a] of this.crown(n)) L.put('fruit_tie', p[0] + j.a * 0.1, p[1] - 0.12 + Math.sin(t * 1.4 + a) * 0.008, p[2] + j.b * 0.1, a, 0, Math.sin(t * 1.9 + a) * 0.08, 1.05, a > 3 ? '#d8402c' : '#e0612c'); break;
        case 'font': P.press(n.x, n.z, 0.8, 0.95); L.put('font', n.x, y, n.z, ry, 0, 0, s); if (!done && Math.random() < dt * 2.2) { const a = rnd(0, TAU), r = rnd(0, 0.22); fx.star([n.x + Math.sin(a) * r, y + 0.84, n.z + Math.cos(a) * r], rnd(0.2, 0.36), 1.1, [0.85, 1.05, 1.3], 0.3); } break;
        case 'post': { P.press(n.x, n.z, 0.3, 0.9); L.put('post', n.x, y, n.z, ry, 0, 0, s); if (!done) break; const q = qy(ry), c = rot(q, [0, 1.47, 0.03]), f = 0.92 + 0.08 * Math.sin(t * 13 + n.x) * Math.sin(t * 7.3), p: V = [n.x + c[0], y + c[1], n.z + c[2]]; fx.glows.show({ x: p[0], y: p[1], z: p[2], vx: 0, vy: 0.01, vz: 0, size: 0.05, len: 2.4, a: 2.4 * f, c: FLAME, shape: 11 }); fx.glows.show({ x: p[0], y: p[1], z: p[2], size: 0.22, a: 1.3 * f, c: FLAME }); fx.glows.show({ x: p[0], y: p[1], z: p[2], size: 1.1, a: (0.16 + night * 0.4) * f, c: FLAME }); break; }
        case 'toll': { P.press(n.x, n.z, 1.2, 0.9); L.put('toll', n.x, y, n.z, ry, 0, 0, s); const b = this.jolts.get('bell') ?? this.still, a = clamp(b.b * Math.cos(ry) + b.a * Math.sin(ry), -0.9, 0.9) + Math.sin(t * 0.8) * 0.012; L.hold('toll_bell', [n.x, y + 2.16 * s, n.z], qmul(qy(ry), qx(a)), s); if (!done && !W.toll && Math.random() < dt * 0.7) fx.star([n.x + rnd(-0.2, 0.2), y + 1.7, n.z + 0.2], 0.4, 1, [1.35, 1.1, 0.6], 0.35); break; }
        case 'penny': if (!done && Math.random() < dt * 0.9) fx.star(w.at(n.x + rnd(-0.4, 0.4), n.z + rnd(-0.4, 0.4), 0.95), 0.3, 1, [0.85, 1.05, 1.3], 0.35); break;
        case 'camp': {
          P.press(n.x, n.z, 0.95, 0.95); L.put('camp', n.x, y, n.z, ry, 0, 0, s); const f = 0.86 + 0.14 * Math.sin(t * 11 + n.x) * Math.sin(t * 6.1);
          for (let i = 0; i < 9; i++) { const a = (t * (1.05 + 0.17 * (i % 3)) + i * 0.111) % 1, w1 = i * 2.4 + Math.sin(t * 2 + i) * 0.4, r = (i ? 0.05 + 0.13 * ((i * 0.37) % 1) : 0) * (1 - 0.7 * a), h = (0.5 - 0.3 * a) * (i % 3 ? 0.8 : 1.15); fx.glows.show({ x: n.x + Math.sin(w1) * r + w.gust * 0.16 * a, y: y + 0.18 + a * 0.5, z: n.z + Math.cos(w1) * r, vx: Math.sin(w1) * -0.1 + w.gust * 0.3 + 0.12 * Math.sin(t * 9 + i * 2), vy: 0.9, vz: 0, size: 0.17 * (1 - 0.55 * a), len: h / (0.17 * (1 - 0.55 * a)), a: 1.5 * Math.min(1, a * 5) * (1 - a) ** 0.7, c: [2.8, 1.25 - 0.75 * a, 0.3 - 0.2 * a], shape: 11 }); }
          fx.glows.show({ x: n.x, y: y + 0.36, z: n.z, size: 0.95 * f, a: 0.42 + 0.12 * night, c: [1.9, 0.8, 0.24] }); if (Math.random() < dt * 3.5) fx.glows.add({ x: n.x + rnd(-0.2, 0.2), y: y + 0.3, z: n.z + rnd(-0.2, 0.2), vx: rnd(-0.2, 0.2) + w.gust * 0.2, vy: rnd(0.9, 1.7), vz: 0.1, life: 0.9, size: 0.045, a: 1, g: 0, spin: 0, c: [2.4, 1.1, 0.3] });
          if (Math.random() < dt * 3) fx.puffs.add({ x: n.x + rnd(-0.1, 0.1), y: y + 0.85, z: n.z + rnd(-0.1, 0.1), vx: rnd(-0.05, 0.05) + w.gust * 0.15, vy: rnd(0.5, 0.8), vz: 0, size: 0.24, grow: 2.2, a: 0.16, c: [0.72, 0.74, 0.78], g: -0.05, drag: 0.4, life: 2.6 }); break;
        }
        case 'pet': break;
        case 'doll': if (done) break; P.press(n.x, n.z, 0.45, 0.95); L.put('dolly', n.x, y, n.z, ry, 0, 0, 1.35); this.wink(n, y + 0.3, dt); break;
        case 'page': if (done) break; P.press(n.x, n.z, 0.5, 0.95); L.put('paper', n.x, y + 0.02, n.z, ry, Math.sin(t * 5) * 0.012 * w.gust, 0, 1.35); this.wink(n, y + 0.15, dt); break;
        case 'dig': if (done) { P.press(n.x, n.z, 0.8, 0.95); L.put('hole', n.x, y, n.z, ry); } else if (W.open(n)) { P.press(n.x, n.z, 0.8, 0.95); L.put('mound', n.x, y, n.z, ry); this.wink(n, y + 0.4, dt); } break;
        case 'bramble': case 'log': { const [ax, az, bx, bz] = n.wall!, a = Math.atan2(az - bz, bx - ax), x = (ax + bx) / 2, z = (az + bz) / 2, Y = height(x, z), left = job?.what === n ? job.left / job.of : 1; if (n.k === 'log') { P.press(x, z, 1, 0.9); L.hold(done ? 'log_rest' : 'log', [x, Y, z], lean(a, j.a * 0.1, j.b * 0.1), s); } else if (!done) { const q = lean(a, j.a * 0.2 + Math.sin(t * 1.3) * 0.01, j.b * 0.2), z3: V = [s, s * (0.62 + 0.38 * left), s]; L.hold('bramble', [x, Y, z], q, z3); L.hold('bramble_leaf', [x, Y, z], q, z3); } break; }
        case 'boulder': P.press(n.x, n.z, 1.2, 0.95); L.hold(done ? 'rubble' : 'boulder', [n.x, y, n.z], lean(ry, j.a * 0.2, j.b * 0.2), s); break;
        case 'torch': if (done) break; P.press(n.x, n.z, 1, 0.95); L.put('cock_rest', n.x + 0.2, y, n.z - 0.5, ry + 0.6, 0, 0, 0.92); if (W.open(n)) this.wink(n, y + 0.5, dt * 2); break;
        case 'bar': case 'lift': case 'wheel': if (W.open(n)) this.wink(n, y + 1.3, dt * 2); break;
        case 'seat': if (done || !L.hart) break; if (W.open(n)) this.wink(n, y + 1, dt); break;
        case 'gates': if (W.open(n)) this.wink(n, y + 1.1, dt * 2); break;
        case 'horn': if (done || !L.hart) break; L.put('shorn', n.x, y + 1.24, n.z, ry, 0, Math.sin(t * 1.3) * 0.05); fx.glows.show({ x: n.x, y: y + 1.1, z: n.z + 0.1, size: 1.1, a: 0.35, c: [1.35, 1.22, 0.86] }); if (W.open(n)) this.wink(n, y + 1.1, dt * 2); break;
        case 'sunk': if (done) break; { const [x, z] = n.to!; if (Math.random() < dt * 1.1) { this.ripple(x, z, 0.5, 0.45, 1); for (let i = 0; i < 4; i++) fx.puffs.add({ x: x + rnd(-0.15, 0.15), y: WATER + 0.03, z: z + rnd(-0.15, 0.15), vx: 0, vy: 0.06, vz: 0, size: 0.07, grow: 0.5, a: 0.9, c: WET, g: 0, life: 0.6 }); } if (Math.random() < dt * 1.6) fx.star([x + rnd(-0.3, 0.3), WATER + 0.06, z + rnd(-0.3, 0.3)], 0.45, 1.1, [1.4, 1.1, 0.55], 0.35); } break;
      }
    }
    for (const b of g.things) if ((b.kind === 'crate' || b.kind === 'pot' || b.kind === 'sack') && b.state !== 'gone' && this.near(b.x, b.z)) { w.st.marks.press(b.x, b.z, 0.42, 0.9); L.put(b.kind, b.x, height(b.x, b.z), b.z, b.face + b.x * 3, 0, 0, b.kind === 'pot' ? 1.15 : 1); }
    for (const a of W.apples) { if (a.t < 0) { L.put('fruit_tie', a.fx, height(a.fx, a.fz) + 1.5, a.fz, a.id, 0, 0, 1.15, '#d8402c'); continue; } const T = 0.5, u = clamp(a.t / T), b = a.t - T, x = lerp(a.fx, a.x, u), z = lerp(a.fz, a.z, u), hop = b > 0 && b < 0.3 ? 0.16 * Math.sin((b / 0.3) * Math.PI) : 0, y = lerp(1.5, 0, u * u) + hop; if (b >= 0 && b - dt < 0) this.snd('apple', x, z, 0.4); const fade = clamp((45 - a.t) / 0.4); L.put('fruit_tie', x, height(x, z) + y, z, a.id * 2.1, a.id + Math.min(a.t, 0.8) * 7, 0, 1.25 * fade, '#d8402c'); if (b > 0) { w.st.marks.press(x, z, 0.25, 0.9); fx.glows.show({ x, y: height(x, z) + 0.12, z, size: 0.55, a: 0.16 + 0.05 * Math.sin(t * 4 + a.id), c: [0.7, 1.2, 0.6] }); } }
  }
  /** small things that want to be found catch the light now and then */
  private wink(n: Nook, y: number, dt: number) { if (Math.random() < dt * 0.55) this.w.fx.star([n.x + rnd(-0.1, 0.1), y, n.z + rnd(-0.05, 0.15)], rnd(0.4, 0.6), 1.2, [1.25, 1.2, 1.05], 0.45); }
  private falling(dt: number) {
    const w = this.w, fx = w.fx; this.fells = this.fells.filter((f) => {
      f.t += dt; const { n, dx, dz } = f, s = n.s ?? 1, y = height(n.x, n.z) + 0.3 * s, b = f.t - FALL, a = b < 0 ? 0.03 + 1.47 * (f.t / FALL) ** 3.5 : 1.5 - 0.055 * Math.exp(-b * 6) * Math.abs(Math.sin(b * 15)), K = n.k as WoodId, tall = { ash: 6, oak: 5.2, yew: 4.4, thorn: 2 }[K] * s;
      this.tree(K, [n.x, y, n.z], lean(n.ry ?? (n.x * 1.7 + n.z) % TAU, dx * a, dz * a), s, s * (b > LIE - 0.12 ? clamp((LIE - b) / 0.12) : 1)); for (let i = 1; i < 6; i++) { const r = (i / 5.5) * tall * Math.sin(a); if (a > 1.1) w.st.marks.press(n.x + dx * r, n.z + dz * r, 0.7, 0.95, dx * 0.4, dz * 0.4); }
      if (b >= 0 && !f.down) { f.down = true; w.shake(0.55, [0, -1, 0], 0.12); for (let i = 1; i < 8; i++) { const r = (i / 8) * tall, p = w.at(n.x + dx * r, n.z + dz * r, 0.1); fx.dust(p, 3, 0.7, 2, [0, 0, 0], 0.36); if (i > 2) this.leaves(p[0], p[2], 9, 0.8); } }
      if (b < LIE) return true; for (let i = 2; i < 8; i++) { const r = (i / 8) * tall; this.leaves(n.x + dx * r, n.z + dz * r, 7, 0.5); fx.scraps(w.at(n.x + dx * r * 0.7, n.z + dz * r * 0.7, 0.3), UP, 4, 'chip', 2, 1, 2); } this.snd('hew', n.x, n.z, 0.5, 0.8); f.items.forEach((q, i) => this.burst(q.mat, q.n, q.first, w.at(n.x + dx * tall * (0.2 + 0.14 * i), n.z + dz * tall * (0.2 + 0.14 * i), 0.35), 1.2)); return false;
    });
  }
  private flying(dt: number) {
    const w = this.w, L = w.st.world.loose, fx = w.fx, H = w.heroP, to: V = [H[0], H[1] + 1.0, H[2]]; if (!this.bits.length) return;
    this.bits = this.bits.filter((b) => {
      b.t += dt; const M = MATS[b.mat], gem = isGem(b.mat); if (b.t < b.wait) { const y = height(b.p[0], b.p[2]) + 0.07; b.v[1] -= 13 * dt; b.p = mad(b.p, b.v, dt); if (b.p[1] < y) { b.p[1] = y; if (b.v[1] < -1) { b.v = [b.v[0] * 0.5, -b.v[1] * 0.36, b.v[2] * 0.5]; b.wa *= 0.5; b.wb *= 0.5; } else { b.v = [0, 0, 0]; b.wa = b.wb = 0; } } }
      else { b.go += dt; const d = sub(to, b.p), l = len(d), sp = Math.min(20, 1.5 + b.go * 34); if (l < sp * dt + 0.3 || b.go > 1.6) { fx.star(to, 0.4, 0.9, gem ? GLEAM[M.tone] : [1, 1, 1.05], 0.12); this.snd('take', H[0], H[2], 0.34, 1.1 + 0.07 * (this.hum++ % 5), 0.02); this.got(b.mat, b.n, b.first); return false; } b.p = add(b.p, mul(d, (sp * dt) / l)); b.p[1] += Math.sin(Math.min(1, b.go * 3) * Math.PI) * dt * 2.4; b.wa = 9; b.wb = 6; fx.glows.add({ x: b.p[0], y: b.p[1], z: b.p[2], size: gem ? 0.22 : 0.13, a: gem ? 0.9 : 0.4, c: gem ? GLEAM[M.tone] : [1, 0.98, 0.9], g: 0, spin: 0, life: 0.2, shape: 0 }); }
      b.a += b.wa * dt; b.b += b.wb * dt; L.put(b.k, b.p[0], b.p[1], b.p[2], b.a, b.b, 0, b.s, HUE[b.mat]); if (gem) fx.glows.show({ x: b.p[0], y: b.p[1], z: b.p[2], size: 0.7, a: 0.5, c: GLEAM[M.tone] }); return true;
    });
  }
  private goose(dt: number, k: number) {
    const w = this.w, q = w.g.wild.goose, L = w.st.world.loose, t = w.time, draw = (x: number, z: number, a: number, run: number, purse: boolean) => { const y = height(x, z) + 0.2, hop = run * Math.abs(Math.sin(t * 15)) * 0.07, roll = Math.sin(t * 15) * 0.16 * run, Q = qmul(qmul(qy(a), qz(roll)), qx(0.08 * run)), p: V = [x, y + hop, z]; w.st.marks.press(x, z, 0.35, 0.8); L.hold('goose', p, Q, 1.15); if (purse) L.hold('purse', add(p, rot(Q, [0, 0.27, 0.31])), Q, 1.6); for (const s of [1, -1]) { const c = add(p, rot(Q, [s * 0.07, -0.13, Math.sin(t * 15 + s) * 0.08 * run])); w.fx.bits.show({ x: c[0], y: c[1], z: c[2], size: 0.035, len: 5.5, c: [0.87, 0.5, 0.14], ax: Math.cos(a), ay: 0, az: -Math.sin(a), ang: Math.sin(t * 15 + s) * 0.5 * run, shape: 0 }); } if (run) for (const s of [1, -1]) { const f = Math.sin(t * 26) * 0.75 + 0.3; L.hold('goose_wing', add(p, rot(Q, [s * 0.1, 0.3, 0.02])), qmul(Q, qz(s > 0 ? f : Math.PI - f)), 1.5); } };
    if (q && q.s !== 'gone' && this.near(q.x, q.z, 40)) { const x = lerp(q.px, q.x, k), z = lerp(q.pz, q.z, k), v = q.s === 'run' ? clamp(hyp(q.x - q.px, q.z - q.pz) / dt / 4) || 1 : 0; draw(x, z, q.face, v, true); if (Math.random() < dt * (q.s === 'run' ? 9 : 1.6)) w.fx.star([x + rnd(-0.2, 0.2), height(x, z) + rnd(0.2, 0.6), z + rnd(-0.2, 0.2)], 0.34, 1.2, [1.4, 1.12, 0.55], 0.3); if (q.s === 'run' && Math.random() < dt * 14) w.fx.dust([x, height(x, z), z], 1, 0.3, 0.5, [0, 0, 0], 0.25); if (q.s === 'run' && Math.random() < dt * 0.8) this.snd('honk', x, z, 0.45, 1.1); }
    const o = this.away; if (o) { o.t += dt; o.x += Math.sin(o.a) * dt * 8.5; o.z += Math.cos(o.a) * dt * 8.5; if (o.t > 3.2 || !this.near(o.x, o.z, 34)) this.away = null; else draw(o.x, o.z, o.a, 1, false); }
  }

  // ------------------------------------------------------------------ the hands
  /** before the hero is posed: the pull of the line takes the place of the clock */
  mind(move: string | null, dt: number) { const l = this.w.g.wild.line; this.pull = damp(this.pull, l?.s === 'fight' ? clamp(l.pull) : 0.35, 9, dt); return move === 'haul' ? 0.02 + this.pull * 0.96 : null; }
  private hands(dt: number) {
    const w = this.w, h = w.g.hero, m = h.move, sk = w.hero.sk, L = w.st.world.loose, fx = w.fx, on = !!m && HANDS.has(m), swing = m === 'mine' || m === 'fell'; if (!on && this.wasMove === null && !this.trail.pts.length && !this.tip) return;
    const B = m ? BEATS[m] : undefined; if (B) { const a = this.wasMove === m && h.mt >= this.was ? this.was : -1; for (const x of B) if (a < x && h.mt >= x) this.beat(m!, x); } this.was = h.mt; this.wasMove = m;
    const tool = m ? HAND_TOOL[m] : undefined, grip = sk.at('gripR'), q = qmul(sk.rotOf('gripR'), qx(Math.PI / 2)), along = (y: number): V => add(grip, rot(q, [0, y, 0])); if (tool === 'pasty') { if (h.mt < 1.0) L.hold('pasty', add(grip, rot(sk.rotOf('gripR'), [0, 0, 0.03])), qmul(q, qx(-1.2)), h.mt > 0.3 ? 0.8 : 1); } else if (tool) L.hold(tool, grip, q);
    const hot = swing && ((m === 'mine' && h.mt > 0.45 && h.mt < 0.555) || (m === 'fell' && h.mt > 0.47 && h.mt < 0.575)); fx.track(this.trail, sk.point('chest', [0, 1.42 * sk.size, 0]), along(0.25), along(0.7), hot, dt);
    const job = w.g.wild.job; if (job && m === WORK[job.k].move && !job.hit) { const at = WORK[job.k].at, u = clamp((h.mt - 0.16) / (at - 0.16)); if (h.mt > 0.16 && h.mt < at + 0.03) { const [dx, dz] = this.from(...this.contact(job.what)), [cx, cz] = this.contact(job.what), p = w.at(cx - dx * 0.4, cz - dz * 0.4, job.k === 'herb' ? 0.35 : 0.6), r = lerp(1.5, 0.34, u ** 1.15); fx.glows.show({ x: p[0], y: p[1], z: p[2], size: r, a: 0.25 + 0.75 * u, c: COOL, shape: 2 }); fx.glows.show({ x: p[0], y: p[1], z: p[2], size: 0.36, a: 0.2 + 0.3 * u, c: COOL, shape: 2 }); } }
    if (tool === 'rod') this.rod(dt, along, rot(q, [0, 1, 0])); else this.tip = null;
  }
  /** the place the tool goes for: the middle of a thing, or the nearest bit of a long one */
  private contact(o: NodeSpot | Nook): [number, number] { if (!('wall' in o) || !o.wall) return [o.x, o.z]; const [ax, az, bx, bz] = o.wall, H = this.w.heroP, dx = bx - ax, dz = bz - az, t = clamp(((H[0] - ax) * dx + (H[2] - az) * dz) / (dx * dx + dz * dz)); return [ax + dx * t, az + dz * t]; }
  private beat(m: string, t: number) {
    const w = this.w, h = w.g.hero, n = w.g.wild.touching, x = n?.x ?? h.x, z = n?.z ?? h.z, [dx, dz] = this.from(x, z);
    if (m === 'mine' || m === 'fell') this.snd('swing', h.x, h.z, 0.3, m === 'mine' ? 0.8 : 0.9);
    else if (m === 'search') { const p = w.at(x - dx * 0.8, z - dz * 0.8, 0.9), s = t === 0.42 ? 1 : -1; w.fx.scraps(p, [-dz * s * 0.7, 0.5, dx * s * 0.7], 16, 'straw', 3.4, 0.5, 2); this.snd('rustle', x, z, 0.5, 1.05); if (n) this.kick(n.id, dx, dz, 1.4); }
    else if (m === 'dig') { this.snd('dig', x, z, 0.55, 1, 0.12); this.soil(x, z, 9); }
    else if (m === 'sip') { this.snd('splash', x, z, 0.35, 1.2); const p = w.at(x - dx * 0.1, z - dz * 0.1, 0.85); for (let i = 0; i < 8; i++) w.fx.puffs.add({ x: p[0] + rnd(-0.1, 0.1), y: p[1], z: p[2] + rnd(-0.1, 0.1), vx: rnd(-0.6, 0.6), vy: rnd(0.6, 1.3), vz: rnd(-0.6, 0.6), size: 0.07, grow: 0.6, a: 0.8, c: WET, g: 6, life: 0.4 }); }
    else if (m === 'cast') { this.snd('fling', h.x, h.z, 0.7); }
    else if (m === 'eat') { this.snd('munch', h.x, h.z, 0.45, 1, 0.1); const p = w.hero.sk.at('head'); w.fx.scraps([p[0] + Math.sin(h.face) * 0.14, p[1] - 0.02, p[2] + Math.cos(h.face) * 0.14], [0, 0, 0], 4, 'straw', 0.6, 1, 0.3); }
    else if (m === 'toss') { const p = w.hero.sk.at('gripR'), T = 0.55, vx = (x - p[0]) / T, vz = (z - p[2]) / T; w.fx.glows.add({ x: p[0], y: p[1], z: p[2], vx, vy: 9.8 * 0.5 * T - 0.35 / T, vz, size: 0.16, a: 2, c: [1.5, 1.2, 0.5], g: 9.8, drag: 0, life: T, shape: 1, spin: 20 }); }
  }
  /** the upper half of the rod bends by itself, the line hangs from it, the float rides on the water */
  private rod(dt: number, along: (y: number) => V, d: V) {
    const w = this.w, fx = w.fx, L = w.st.world.loose, l = w.g.wild.line, h = w.g.hero, N = 9, LEN = 2.1, base = along(0.48), ideal = mad(base, d, LEN), H = w.heroP, t = w.time; if (!l) return;
    // where the other end of the line is
    const air = l.s === 'cast' && l.t < ANGLE.land, out = clamp((l.t - 0.5) / (ANGLE.land - 0.5)), sx = Math.sin(h.face), sz = Math.cos(h.face); this.side = damp(this.side, l.s === 'fight' ? l.side : 0, 3, dt); this.dip = damp(this.dip, l.s === 'bite' ? -0.16 : 0, l.s === 'bite' ? 12 : 7, dt);
    const shore = 1.5, dist = hyp(l.x - H[0], l.z - H[2]), T = this.tip ?? ideal; let end: V;
    if (l.s === 'cast' && l.t < 0.5) end = [T[0] + Math.sin(t * 3) * 0.02, T[1] - 0.55, T[2]]; else if (air) { const a: V = [ideal[0], ideal[1] - 0.2, ideal[2]]; end = [lerp(a[0], l.x, out), lerp(a[1], WATER, out) + Math.sin(out * Math.PI) * 1.1, lerp(a[2], l.z, out)]; }
    else if (l.s === 'fight') { const r = lerp(dist, shore, clamp((l.near - 0.2) / 0.8)), q = this.side * (0.5 + r * 0.28) + Math.sin(t * 2.3) * 0.12; end = [H[0] + sx * r + sz * q, WATER - 0.05, H[2] + sz * r - sx * q]; if (Math.random() < dt * (l.run > 0 ? 16 : 3)) { this.splash(end[0] + rnd(-0.2, 0.2), end[2] + rnd(-0.2, 0.2), l.run > 0 ? 0.3 : 0.05); if (l.run > 0) this.snd('splash', end[0], end[2], 0.25, 1.3, 0.15); } if (w.g.wild.line!.pull > 0.8) this.flexV[0] += rnd(-1, 1) * 0.5; }
    else end = [l.x, WATER + 0.02 + Math.sin(t * 1.7) * 0.012 + this.dip, l.z];
    this.bob = l.s === 'show' ? this.bob : end;
    // the tip is heavy and springs back, and the line pulls at it
    const pullV = norm(sub(end, ideal)), force = l.s === 'fight' ? 0.18 + 0.8 * this.pull : l.s === 'bite' ? 0.16 : l.s === 'show' ? 0.05 : 0.035, want = mul(sub(pullV, mul(d, pullV[0] * d[0] + pullV[1] * d[1] + pullV[2] * d[2])), force * LEN * 0.72); if (this.tip) { const mv = sub(ideal, this.tip0); this.flex = mad(this.flex, mv, -0.75); if (len(this.flex) > 1.25) this.flex = mul(this.flex, 1.25 / len(this.flex)); } this.tip0 = ideal; const n = Math.max(1, Math.ceil(dt * 120)), s = dt / n; for (let i = 0; i < n; i++) { this.flexV = add(this.flexV, mul(add(mul(sub(want, this.flex), 260), mul(this.flexV, -13)), s)); this.flex = mad(this.flex, this.flexV, s); }
    let p = base; const seg = LEN / N; for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, a = mad(mad(base, d, LEN * u0), this.flex, u0 ** 2.1), b = mad(mad(base, d, LEN * u1), this.flex, u1 ** 2.1), v = norm(sub(b, a)); const r = lerp(0.013, 0.005, u0); L.hold('cane', p, qBetween(v), [r, seg * 1.04, r]); p = mad(p, v, seg); } this.tip = p;
    // the line
    const hand = sk0(w), fish = l.fish as FishId; let to = end; if (l.s === 'show') { const at = hand, u = clamp(l.t / 0.36), from: V = [this.bob[0], WATER, this.bob[2]], k = 1 - (1 - u) ** 1.6; to = [lerp(from[0], at[0], k), lerp(from[1], at[1], k) + Math.sin(u * Math.PI) * 0.7, lerp(from[2], at[2], k)];
      if (l.fish === 'chest') { const c: V = [lerp(from[0], H[0] + sx * 0.95, u), lerp(WATER - 0.3, height(H[0] + sx * 0.95, H[2] + sz * 0.95), u) + Math.sin(u * Math.PI) * 0.6, lerp(from[2], H[2] + sz * 0.95, u)]; L.put('chest', c[0], c[1], c[2], h.face + Math.PI, 0, 0, 0.8); L.put('chest_lid', c[0], c[1] + 0.37, c[2], h.face + Math.PI, 0, 0, 0.72); to = [c[0], c[1] + 0.4, c[2]]; }
      else { const size = 0.16 + l.mm * 0.00092, wr = Math.sin(t * 24) * 0.22 * Math.max(0, Math.sin(t * 2.3 + 1)) ** 3 + Math.sin(t * 2) * 0.05, spin = (1 - u) * 5; const q = qmul(qmul(qy(h.face + 1.35 + wr * 0.6 + spin), qz(wr)), qx(-Math.PI / 2)); L.hold(`fish_${fish}`, sub(to, rot(q, [0, 0, size * 0.46])), q, size / 1.12); if (Math.random() < dt * (14 - l.t * 7)) fx.puffs.add({ x: to[0] + rnd(-0.06, 0.06), y: to[1] - size * rnd(0.2, 1), z: to[2] + rnd(-0.06, 0.06), vx: 0, vy: -0.4, vz: 0, size: 0.04, a: 0.9, c: WET, g: 7, life: 0.35 }); if (u >= 1 && Math.random() < dt * 7) fx.star([to[0] + rnd(-0.1, 0.1), to[1] - rnd(0, size), to[2] + rnd(-0.1, 0.1)], 0.34, 1.1, l.best ? [1.4, 1.15, 0.6] : [1, 1.1, 1.2], 0.25); } }
    else if (l.s !== 'fight') L.hold('bob', end, lean(0, this.dip * 1.4 + Math.sin(t * 1.3) * 0.08, Math.cos(t * 1.1) * 0.06), 1.5);
    const K = 14, slack = l.s === 'fight' ? 0.35 * Math.max(0, 0.45 - this.pull) : air ? 0.1 : l.s === 'show' ? 0.05 : 0.34, L3 = (u: number): V => { const q: V = [lerp(p[0], to[0], u), lerp(p[1], to[1], u) - slack * 4 * u * (1 - u), lerp(p[2], to[2], u)]; return q; }; for (let i = 0; i < K; i++) { const a = L3(i / K), b = L3((i + 1) / K), v = sub(b, a), m = mad(a, v, 0.5), ln = len(v), un = norm(v), ax = Math.hypot(un[2], un[0]); fx.bits.show({ x: m[0], y: m[1], z: m[2], size: 0.013, len: (ln * 1.05) / 0.013, c: [0.95, 0.96, 0.94], a: 1, ax: ax > 1e-4 ? un[2] / ax : 1, ay: 0, az: ax > 1e-4 ? -un[0] / ax : 0, ang: Math.atan2(ax, un[1]), shape: 0 }); }
    if (l.s === 'fight' && (this.reel -= dt) < 0) { this.reel = w.g.wild.line!.pull > 0.36 ? 0.34 : 0.7; if (l.pull > this.drawn) this.snd('reel', h.x, h.z, 0.35, 0.9 + this.pull * 0.4); }
    this.drawn = damp(this.drawn, l.pull, 6, dt);
  }
  private tip0: V = [0, 0, 0]; private reel = 0; private drawn = 0;
  /** between the camera and the hero? then the crowns open, as they do with trees that can't be felled */
  hides(hero: V, cam: { x: number; y: number; z: number }) { const W = this.w.g.wild; for (const n of W.nodes) { if (Wild.trade(n) !== 'wood' || n.k === 'thorn' || !W.ready(n)) continue; const dz = n.z - hero[2]; if (dz < 0.4 || dz > 9) continue; const u = dz / Math.max(0.1, cam.z - hero[2]), y = height(n.x, n.z) + 3.4, at = lerp(hero[1] + 1, cam.y, u), x = lerp(hero[0], cam.x, u); if (Math.abs(x - n.x) < 2.2 && Math.abs(at - y) < 2.6) return true; } return false; }
}
/** turns up into this direction */
const qBetween = (v: V): Q => { const c = v[1], x = v[2], z = -v[0], w = 1 + c; if (w < 1e-4) return [1, 0, 0, 0]; const l = Math.sqrt(x * x + z * z + w * w); return [x / l, 0, z / l, w / l]; };
const sk0 = (w: Show): V => w.hero.sk.at('gripL');
