/** What lies about in a wood and doesn't care who steps on it: snares, piles of logs, crownwort under the ground, and what fire and light do to people. */
import { BLOOM, BURN, GLARE, LOGS, SNARE } from '../content/moves';
import { noteHit } from './air';
import type { Body, Foe, Hero } from './bodies';
import { land } from './field';
import { harder, type Fight } from './fight';
import { hyp } from './math';
import { ours, sprung, wound, type Mate } from './mate';
import { TRICKS } from '../content/mates';

/** a loop of wire on the ground. by = who put it there, 0 = it has been here for a while */
export type Snare = { /** somebody of yours put it down: only the others get caught */ ours?: boolean; id: number; x: number; z: number; ry: number; t: number; by: number; shut: number; life: number };
/** logs on a slope with a peg in front. a = where they go. t = seconds since somebody hit the peg, below zero = still there */
export type Pile = { id: number; x: number; z: number; a: number; t: number; hits: Set<number> };
/** a flower on its way up */
export type Bloom = { id: number; x: number; z: number; t: number; wait: number; r: number; dmg: number; lvl: number; by: number };

/** the wood is as it was in the morning */
export function lay(g: Fight) { g.snares = (land.traps ?? []).map(([x, z], i) => ({ id: g.id(), x, z, ry: i * 2.1, t: 9, by: 0, shut: 0, life: 1e9 })); g.piles = (land.piles ?? []).map(([x, z, a]) => ({ id: g.id(), x, z, a, t: -1, hits: new Set<number>() })); g.blooms = []; }

// ------------------------------------------------------------------ snares
export function setSnare(g: Fight, x: number, z: number, by: number, life: number = SNARE.life, ours = false) { const p = { x, z }; g.solid(p, 0.3); const s: Snare = { id: g.id(), x: p.x, z: p.z, ry: g.dice() * 6, t: 0, by, shut: 0, life, ours }; g.snares.push(s); g.ev.push({ t: 'snare', s: 'set', id: s.id, x: s.x, z: s.z }); }
/** somebody can't move their feet for a while */
export function hold(g: Fight, b: Body, secs: number) { if (b === g.hero) { const h = b as Hero; h.snared = Math.max(h.snared, secs); h.vx = h.vz = 0; } else (b as Mate).snared = Math.max((b as Mate).snared, secs); }
function shut(g: Fight, s: Snare, who: Body | null) { s.shut = 1e-3; g.ev.push({ t: 'snare', s: 'shut', id: s.id, x: s.x, z: s.z, who: who?.id ?? -1 }); }
function stepSnares(g: Fight, dt: number) {
  const h = g.hero; for (const s of g.snares) {
    if (s.shut > 0) { s.shut += dt; continue; } s.t += dt; if (s.t < SNARE.wait) continue; if (s.t > s.life) { shut(g, s, null); continue; }
    if (!s.ours && !h.dead && h.safe <= 0 && !g.power('tiptoe') && !h.move?.startsWith('dash') && hyp(h.x - s.x, h.z - s.z) < SNARE.r) { shut(g, s, h); h.x = s.x; h.z = s.z; hold(g, h, SNARE.hero); g.hurt(SNARE.dmg, 0, 1, false, null); continue; }
    let got = false; if (!s.ours) for (const m of g.mates) if (m.up && m.safe <= 0 && hyp(m.x - s.x, m.z - s.z) < SNARE.r * 0.8) { shut(g, s, m); m.x = s.x; m.z = s.z; hold(g, m, SNARE.hero * 1.4); got = true; break; } if (got) continue;
    // whoever put it there knows where it is, for a moment. Knocked into it they are as stuck as anybody
    for (const f of g.foes) if (f.awake && !f.under && f.air <= 0 && f.state !== 'down' && hyp(f.x - s.x, f.z - s.z) < SNARE.r) {
      const thrown = hyp(f.kx, f.kz) > 1.4; if ((f.id === s.by && s.t < 2.5 && !thrown) || (!s.ours && !f.def.elite && f.kind === 'poacher' && !thrown)) continue;
      shut(g, s, f); g.ev.push({ t: 'caught', id: f.id, x: s.x, z: s.z }); f.kx = f.kz = 0; if (f.def.elite) { if (f.kind === 'gaffer') f.held = SNARE.big * 0.5; else g.daze(f, s.ours ? TRICKS.loop.elite : SNARE.elite, false); } else { f.x = s.x; f.z = s.z; const secs = f.def.mass > 2 ? SNARE.big : SNARE.foe; if (f.state !== 'attack' || f.def.mass < 2) g.stagger(f); f.held = Math.max(f.held, secs); } if (s.ours) sprung(g, s.by, f); break;
    }
  }
  if (g.snares.some((s) => s.shut > 1.6)) g.snares = g.snares.filter((s) => s.shut <= 1.6);
}
/** a blow lands on one: it snaps shut on nothing */
export function trip(g: Fight, inside: (x: number, z: number, r: number) => boolean) { for (const s of g.snares) if (!s.shut && s.t > SNARE.wait && inside(s.x, s.z, 0.15)) shut(g, s, null); }

// ------------------------------------------------------------------ logs
/** the pile somebody could let go of right now */
export const pegOf = (g: Fight, b: { x: number; z: number }) => g.piles.find((p) => p.t < 0 && hyp(p.x + Math.sin(p.a) * 0.9 - b.x, p.z + Math.cos(p.a) * 0.9 - b.z) < LOGS.near);
export function letGo(g: Fight, p: Pile) { if (p.t >= 0) return; p.t = 0; p.hits.clear(); g.ev.push({ t: 'logs', id: p.id, s: 'go', x: p.x, z: p.z, a: p.a }); }
/** where the n-th log of a pile is, and how fast */
export function logAt(p: Pile, n: number): { x: number; z: number; v: number; on: boolean; far: number } {
  const t = p.t - n * LOGS.gap, side = ((n * 0.618) % 1 - 0.5) * 1.1, a = p.a + side * 0.13, up = Math.min(1, Math.max(0, t) / 0.8), way = Math.max(0, t) <= 0 ? 0 : LOGS.speed * (t < 0.8 ? (t * t) / 1.6 : t - 0.4), far = Math.min(LOGS.far + side * 2, way), v = way >= LOGS.far + side * 2 ? 0 : LOGS.speed * up; return { x: p.x + Math.sin(a) * far + Math.cos(p.a) * side, z: p.z + Math.cos(a) * far - Math.sin(p.a) * side, v, on: t > 0 && v > 1.5, far };
}
function stepPiles(g: Fight, dt: number) {
  for (const p of g.piles) {
    if (p.t < 0 || p.t > 9) continue; p.t += dt; const s = Math.sin(p.a), c = Math.cos(p.a), lvl = g.tough; let on = false; for (let n = 0; n < LOGS.n; n++) {
      const L = logAt(p, n); if (!L.on) continue; on = true; const over = (o: Body) => { const dx = o.x - L.x, dz = o.z - L.z; return Math.abs(dx * s + dz * c) < LOGS.r + o.r && Math.abs(dx * c - dz * s) < LOGS.half + o.r * 0.5; };
      for (const o of ours(g) as Body[]) if (!p.hits.has(-o.id - 1) && over(o)) { p.hits.add(-o.id - 1); if (o === g.hero) g.hurt(LOGS.hero, s, c, true, null); else wound(g, o as Mate, LOGS.hero * harder('dmg', lvl), s, c, true, null); }
      for (const f of g.foes) if (f.alive && !f.under && f.air <= 0 && f.state !== 'down' && !p.hits.has(f.id) && over(f)) { p.hits.add(f.id); g.order = 0; g.strike(f, LOGS.dmg, noteHit(LOGS.dmg, 160, 'heavy', L.v * 0.8, 0.05), s, c, 'barrel', L.v * 0.8, 0, { x: L.x - s, z: L.z - c }); }
    } if (!on && p.t > 2) { p.t = 10; g.ev.push({ t: 'logs', id: p.id, s: 'stop', x: p.x, z: p.z, a: p.a }); }
  }
}

// ------------------------------------------------------------------ crownwort
export function plant(g: Fight, x: number, z: number, wait: number, f: Foe | null, r: number = BLOOM.r, dmg: number = BLOOM.dmg) { const p = { x, z }; g.solid(p, 0.2); const b: Bloom = { id: g.id(), x: p.x, z: p.z, t: 0, wait, r, dmg, lvl: f?.lvl ?? g.tough, by: f?.id ?? 0 }; g.blooms.push(b); g.ev.push({ t: 'bloom', id: b.id, s: 'grow', x: b.x, z: b.z, r, wait }); }
function stepBlooms(g: Fight, dt: number) {
  for (const b of g.blooms) { b.t += dt; if (b.t - dt >= b.wait || b.t < b.wait) continue; g.ev.push({ t: 'bloom', id: b.id, s: 'burst', x: b.x, z: b.z, r: b.r, wait: 0 }); for (const o of ours(g) as Body[]) { const dx = o.x - b.x, dz = o.z - b.z, l = hyp(dx, dz); if (l > b.r + o.r * 0.5 || (o === g.hero && g.hero.glare > GLARE.secs * (1 - 2 * g.hero.m.light) - BLOOM.again)) continue; const k = l > 0.1 ? 1 / l : 0, hit = o === g.hero ? g.hurt((b.dmg * harder('dmg', b.lvl)) / harder('dmg', g.tough), dx * k, dz * k, false, null) : wound(g, o as Mate, b.dmg * harder('dmg', b.lvl), dx * k, dz * k, false, null); if (hit) dazzle(g, o); } }
  if (g.blooms.length && g.blooms[0]!.t > g.blooms[0]!.wait + 0.6) g.blooms = g.blooms.filter((b) => b.t < b.wait + 0.6);
}

// ------------------------------------------------------------------ fire and light
/** somebody is on fire. A dash puts it out */
export function ignite(g: Fight, b: Body, secs: number = BURN.secs) { if (b === g.hero) { const h = b as Hero; if (h.burn <= 0) g.ev.push({ t: 'burn', on: true }); h.burn = Math.max(h.burn, secs * (1 - h.m.fire)); } else wound(g, b as Mate, BURN.dps * secs * 0.6 * (1 - (b as Mate).m.fire) * harder('dmg', g.tough), 0, 0, false, null); }
/** everything is white */
export function dazzle(g: Fight, b: Body) { if (b !== g.hero) return; const h = b as Hero, s = GLARE.secs * (1 - 2 * h.m.light); if (h.glare <= 0) g.ev.push({ t: 'glare', on: true }); h.glare = Math.max(h.glare, s); }
function stepHurts(g: Fight, dt: number) {
  const h = g.hero; if (h.dead) { h.burn = h.glare = h.snared = 0; return; } if (h.snared > 0) h.snared -= dt; if (h.glare > 0 && (h.glare -= dt) <= 0) g.ev.push({ t: 'glare', on: false }); if (h.burn > 0) { h.burn -= dt; const n = BURN.dps * harder('dmg', g.tough) * (land.stern?.[1] ?? 1) * h.m.soak * (1 - h.m.fire) * dt; h.hp = Math.max(1, h.hp - n); h.lastHit = Math.min(h.lastHit, 0.5); if (h.burn <= 0 || h.move?.startsWith('dash')) { h.burn = 0; g.ev.push({ t: 'burn', on: false }); } }
}
export function stepWood(g: Fight, dt: number) { if (g.snares.length) stepSnares(g, dt); if (g.piles.length) stepPiles(g, dt); if (g.blooms.length) stepBlooms(g, dt); stepHurts(g, dt); }
