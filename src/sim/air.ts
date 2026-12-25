/** Everything that flies, rings, widens or bursts: notes and chords, bolts and pages, stones, hooks, thrown blades. */
import { BRIGHT, FLENSE, HOOK, KNELL } from '../content/abilities';
import { POWERS } from '../content/items';
import { CHORD, NOTE, type Hit, type ShotDef } from '../content/moves';
import type { BlastKind, Foe, Note, Shot } from './bodies';
import type { Fight } from './fight';
import { KITS } from './kits';
import { hooked } from './skills';
import { clamp, wrap } from './math';
import { harder } from './fight';
import { heal, wound } from './mate';
import { V, W } from './panes';

export type Ring = { x: number; z: number; r: number; dmg: number; wait: number; pitch: number; full: boolean; of: number; wide: number; heal?: number };
export const noteHit = (dmg: number, poise: number, force: Hit['force'], knock: number, stop = 0.02): Hit => ({ t0: 0, t1: 0, from: -180, to: 180, range: 1, dmg, poise, force, knock, lift: force === 'heavy' ? 2 : 0, stop });
const D = Math.PI / 180;
const blank = (g: Fight, o: Partial<Shot> & Pick<Shot, 'kind' | 'x' | 'z' | 'vx' | 'vz' | 'life' | 'dmg'>): Shot => ({ id: g.id(), px: o.x, pz: o.z, t: 0, mine: true, by: 0, hits: new Set(), left: 1, aim: 0, pitch: 0, ...o });

// ------------------------------------------------------------------ notes
/** a note leaves the staff. It rings where it lands until a chord plays it */
export function sing(g: Fight, x: number, z: number, dx: number, dz: number) { const h = g.hero, best = g.pick(NOTE.range + 1.5, 0.5); let a = Math.atan2(dx, dz); if (best) a = Math.atan2(best.x - x, best.z - z); const s = blank(g, { kind: 'note', x, z, vx: Math.sin(a) * NOTE.speed, vz: Math.cos(a) * NOTE.speed, life: NOTE.range / NOTE.speed, dmg: NOTE.dmg, pitch: h.pitch++ % 4 }); g.shots.push(s); g.ev.push({ t: 'note', id: s.id, x, z, dx: Math.sin(a), dz: Math.cos(a), pitch: s.pitch }); }
/** leave a note ringing here */
export function leave(g: Fight, x: number, z: number, pitch = g.hero.pitch++ % 4) { while (g.notes.length >= g.most) { const o = g.notes.shift()!; g.ev.push({ t: 'fade', x: o.x, z: o.z }); } const p = { x, z }; g.solid(p, 0.3); const n: Note = { id: g.id(), x: p.x, z: p.z, t: 0, pitch }; g.notes.push(n); g.ev.push({ t: 'rest', id: n.id, x: p.x, z: p.z, pitch }); }
/** play notes one after another, as a chord. again = repeats: how loud, how much later */
export function play(g: Fight, at: { x: number; z: number }[], charge: number, again: [number, number][] = [], heal = 0) {
  const h = g.hero, n = at.length, full = n >= NOTE.max, more = 1 + (h.has('choirs') ? W('choirs') * n : 0), wide = h.has('room') ? V('room') : 1; if (h.round > 0) for (let i = 1; i <= (h.has('canon') ? V('canon') : 1); i++) again = [...again, [h.has('whole') ? V('whole') : 0.5, 0.5 * i]];
  for (const [k, late] of [[1, 0], ...again] as [number, number][]) at.forEach((p, i) => g.rings.push({ x: p.x, z: p.z, r: (CHORD.r + charge * CHORD.more) * wide, dmg: CHORD.dmg * k * more * (1 + charge * (CHORD.wide - 1)) * (i === n - 1 && n > 1 && h.has('topnote') ? 1 + V('topnote') : 1), wait: late + i * CHORD.gap, pitch: i, full, of: n, wide: charge, heal })); if (full && h.has('oncemore')) g.hasten(V('oncemore')); if (full && h.has('singoff')) h.safe = Math.max(h.safe, V('singoff'));
}
export function stepNotes(g: Fight, dt: number) {
  const h = g.hero, life = NOTE.life * (h.has('breath') ? V('breath') : 1); for (const n of g.notes) n.t += dt; while (g.notes.length && g.notes[0]!.t > life) { const o = g.notes.shift()!; g.ev.push({ t: 'fade', x: o.x, z: o.z }); } if (!g.rings.length) return;
  const go = g.rings.filter((r) => (r.wait -= dt) <= 0); g.rings = g.rings.filter((r) => r.wait > 0); for (const r of go) {
    g.ev.push({ t: 'ring', x: r.x, z: r.z, r: r.r, pitch: r.pitch, full: r.full, of: r.of, wide: r.wide }); let n = 0; g.order = 0; for (const f of g.foes) if (f.alive) { const dx = f.x - r.x, dz = f.z - r.z, l = Math.hypot(dx, dz); if (l < r.r + f.r) { const a = l > 0.1 ? Math.atan2(dx, dz) : h.face; g.strike(f, r.dmg, noteHit(r.dmg, r.full ? 40 : 20, r.full ? 'medium' : 'light', 2.4), Math.sin(a), Math.cos(a), 'chord', r.full ? 3.2 : 1.8, 0); if (r.full && f.alive && h.has('nobody')) f.held = Math.max(f.held, f.def.elite ? 0.5 : V('nobody')); n++; } }
    for (const b of g.things) if (b.state === 'rest' && Math.hypot(b.x - r.x, b.z - r.z) < r.r) g.kick(b, (b.x - r.x) || 0.1, (b.z - r.z) || 0.1, 9, true); if (h.dead) continue; if (r.heal) g.mend(h.max * r.heal); if (n && h.cls === 'cantor') { const k = r.full ? ((h.max * CHORD.heal) / 4) * Math.min(2, n) * (g.power('descant') ? POWERS.descant.v : 1) : h.has('give') && r.of > 1 ? h.max * V('give') : 0; if (k > 0) { /* it sounds the same for everybody who stands close */ for (const m of g.mates) if (m.up && Math.hypot(m.x - h.x, m.z - h.z) < 8) heal(g, m, (k / h.max) * m.max); const a = g.mend(k); if (a > 0.5 && r.pitch === r.of - 1) g.ev.push({ t: 'heal', n: Math.round(a * 4) }); } }
  }
}

// ------------------------------------------------------------------ shots
export function bright(g: Fight, weak = 1) { const h = g.hero, L = g.foes.filter((f) => f.alive && f.state !== 'work' && Math.hypot(f.x - h.x, f.z - h.z) < 13), n = h.has('two') ? 2 : 1, first = g.pick(13, 0.9); for (let i = 0; i < n; i++) { const best = i ? L.filter((f) => f !== first).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0] ?? first : first, a = best ? Math.atan2(best.x - h.x, best.z - h.z) : h.face + i * 0.4; g.shots.push(blank(g, { kind: 'bright', x: h.x + Math.sin(a) * 0.8, z: h.z + Math.cos(a) * 0.8, vx: Math.sin(a) * BRIGHT.speed, vz: Math.cos(a) * BRIGHT.speed, life: 0.62, dmg: BRIGHT.dmg * weak, left: BRIGHT.bounces + (g.power('skipping') ? POWERS.skipping.v : 0), aim: best?.id ?? 0 })); } }
/** let go of what a weapon shoots. k = how much harder than usual, load = how far it was wound up */
export function loose(g: Fight, s: ShotDef, m: string, k = 1, load = 0) {
  const h = g.hero, n = s.n ?? 1, best = g.pick(s.range, 0.3), a0 = best ? h.aim + clamp(wrap(Math.atan2(best.x - h.x, best.z - h.z) - h.aim), -0.14, 0.14) : h.aim, side = s.hand === 'L' ? 1 : s.kind === 'rune' ? 0.4 : -1, bx = h.x + Math.cos(h.face) * 0.2 * side + Math.sin(h.face) * 0.75, bz = h.z - Math.sin(h.face) * 0.2 * side + Math.cos(h.face) * 0.75, note = h.cls === 'cantor' && h.arm.note === 'carry' && (m === h.arm.chain[0] || h.arm.chain.includes(m));
  for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? ((i / (n - 1) - 0.5) * (s.fan ?? 0)) * D : s.fan ? (g.dice() - 0.5) * s.fan * D : 0), v = s.speed * (1 + load * 0.2), q = blank(g, { kind: s.kind, x: bx, z: bz, vx: Math.sin(a) * v, vz: Math.cos(a) * v, life: s.range / s.speed, dmg: s.dmg * k, move: m, hit: { ...noteHit(s.dmg * k, s.poise * (1 + load * 0.6), load > 0.95 ? 'heavy' : s.force, s.knock * (1 + load * 0.4), 0.02 + load * 0.03) }, pierce: s.pierce || (h.armId === 'crossbow' && g.power('rabbits')), burst: s.burst, leaves: note && (n === 1 || i === (n >> 1)), pitch: h.pitch }); g.shots.push(q); g.ev.push({ t: 'shot', id: q.id, kind: s.kind, x: bx, z: bz, dx: Math.sin(a), dz: Math.cos(a), hand: s.hand ?? 'R' }); } if (note) h.pitch = (h.pitch + 1) % 4;
}
/** a page torn out of the book: finds somebody by itself */
export function page(g: Fight, x: number, z: number, dmg: number, speed: number, burst: number, n: number, note: boolean) { const L = g.foes.filter((f) => f.awake && Math.hypot(f.x - x, f.z - z) < 10).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)), f = L[n % Math.max(1, Math.min(3, L.length))], a = f ? Math.atan2(f.x - x, f.z - z) + (n % 2 ? 0.7 : -0.7) : g.hero.aim + (n - 2) * 0.3; g.shots.push(blank(g, { kind: 'page', x, z, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, life: 1.1, dmg, aim: f?.id ?? 0, home: true, burst, move: 'chapter', pitch: n % 4, leaves: note, hit: noteHit(dmg, 26, 'medium', 2.6) })); }
/** the chain, and the thrown blade */
export function hook(g: Fight, a: number) { const h = g.hero; g.shots.push(blank(g, { kind: 'hook', x: h.x + Math.sin(a) * 0.7, z: h.z + Math.cos(a) * 0.7, vx: Math.sin(a) * HOOK.speed, vz: Math.cos(a) * HOOK.speed, life: HOOK.reach / HOOK.speed, dmg: HOOK.dmg, move: 'hook', hit: noteHit(HOOK.dmg, 60, 'medium', 0) })); }
export function blade(g: Fight, a: number, dmg: number, reach: number, back: boolean, wide: number, hang = 0, m = 'flense') { const h = g.hero; g.shots.push(blank(g, { kind: 'blade', x: h.x + Math.sin(a) * 0.7, z: h.z + Math.cos(a) * 0.7, vx: Math.sin(a) * FLENSE.speed, vz: Math.cos(a) * FLENSE.speed, life: reach / FLENSE.speed, dmg, move: m, pierce: true, left: back ? 2 : 1, hang, wide, hit: noteHit(dmg, 30, 'light', 1.6, 0.03) })); }
/** hurts everybody around a point at once */
export function blast(g: Fight, what: BlastKind, x: number, z: number, r: number, hit: Hit, but?: Foe, m: string = what) { g.ev.push({ t: 'blast', what, x, z, r }); g.order = 0; for (const f of g.foes) if (f.alive && f !== but && f.state !== 'work') { const dx = f.x - x, dz = f.z - z, l = Math.hypot(dx, dz); if (l < r + f.r) g.strike(f, hit.dmg, hit, l > 0.05 ? dx / l : 0, l > 0.05 ? dz / l : 1, m, hit.knock, 0, { x, z }); } }

export function stepShots(g: Fight, dt: number) {
  const h = g.hero; if (!g.shots.length) return; for (const s of g.shots.slice()) {
    s.t += dt; if (s.hang && s.t >= s.life && s.left > 1) { if (s.t < s.life + s.hang) { if (Math.floor(s.t / 0.22) !== Math.floor((s.t - dt) / 0.22)) s.hits.clear(); struck(g, s, 0, 0); continue; } s.hang = 0; }
    if (s.kind === 'bright' || (s.kind === 'stone' && s.mine)) { const f = g.foes.find((q) => q.id === s.aim && q.alive); if (f) { const v = Math.hypot(s.vx, s.vz), a = Math.atan2(f.x - s.x, f.z - s.z); s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; } }
    if (s.home) { const f = g.foes.find((q) => q.id === s.aim && q.alive); if (f) { const v = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vx, s.vz), b = a + clamp(wrap(Math.atan2(f.x - s.x, f.z - s.z) - a), -(3 + s.t * 22) * dt, (3 + s.t * 22) * dt); s.vx = Math.sin(b) * v; s.vz = Math.cos(b) * v; } }
    if (s.back) { const l = Math.hypot(h.x - s.x, h.z - s.z) || 1, v = FLENSE.speed * 1.15; s.vx = ((h.x - s.x) / l) * v; s.vz = ((h.z - s.z) / l) * v; if (l < 0.9 || h.dead) { g.shots.splice(g.shots.indexOf(s), 1); g.ev.push({ t: 'back', x: h.x, z: h.z }); continue; } }
    s.x += s.vx * dt; s.z += s.vz * dt; const v = Math.hypot(s.vx, s.vz) || 1, dx = s.vx / v, dz = s.vz / v; let over = !s.back && s.t >= s.life; if (s.mine) over = struck(g, s, dx, dz) || over;
    if (!s.mine && !h.dead && Math.hypot(h.x - s.x, h.z - s.z) < h.r + 0.2) { const by = g.foes.find((q) => q.id === s.by) ?? null; if (g.hurt(s.dmg, dx, dz, false, by, s)) { g.ev.push({ t: 'crack', x: s.x, z: s.z, dx, dz }); over = true; } }
    if (!s.mine && !over) for (const m of g.mates) if (m.up && Math.hypot(m.x - s.x, m.z - s.z) < m.r + 0.2) { const by = g.foes.find((q) => q.id === s.by) ?? null; if (wound(g, m, s.dmg * harder('dmg', by?.lvl ?? 1), dx, dz, false, by)) { g.ev.push({ t: 'crack', x: s.x, z: s.z, dx, dz }); over = true; break; } }
    if (!over && !s.back && s.kind !== 'note' && s.kind !== 'bright') { const c = { x: s.x, z: s.z }; if (s.mine ? g.field(c, 0.08) : g.solid(c, 0.08)) { g.ev.push(s.kind === 'stone' ? { t: 'crack', x: s.x, z: s.z, dx, dz } : { t: 'stuck', kind: s.kind, x: s.x, z: s.z, dx, dz, foe: false }); over = true; } } if (!over || s.kind === 'note') for (const b of g.things) if (b.state === 'rest' && s.kind !== 'note' && s.kind !== 'bright' && !s.hits.has(-b.id) && Math.hypot(b.x - s.x, b.z - s.z) < 0.55) { s.hits.add(-b.id); g.kick(b, dx, dz, b.kind === 'hive' ? 1 : 7, s.mine); if (!s.pierce) over = true; }
    if (!over) continue; if (s.kind === 'blade' && s.left > 1) { s.left = 1; s.back = true; s.hits.clear(); continue; } if (s.burst) blast(g, s.kind === 'page' ? 'page' : 'rune', s.x, s.z, s.burst, s.hit!, undefined, s.move || undefined); g.shots.splice(g.shots.indexOf(s), 1); if (s.kind === 'note' || s.leaves) leave(g, s.x, s.z, s.pitch % 4);
  }
}
/** something of the hero's meets people. true = that was the end of it */
function struck(g: Fight, s: Shot, dx: number, dz: number): boolean {
  const h = g.hero; for (const f of g.foes) if (f.alive && !s.hits.has(f.id) && Math.hypot(f.x - s.x, f.z - s.z) < f.r + (s.wide ?? 0.38)) {
    s.hits.add(f.id); g.order = 0; g.last = f; if (!dx && !dz) { const l = Math.hypot(f.x - s.x, f.z - s.z) || 1; g.strike(f, s.dmg * 0.4, { ...s.hit!, knock: -1 }, (f.x - s.x) / l, (f.z - s.z) / l, s.move!, -1, 0, s); continue; }
    if (s.kind === 'note') { g.strike(f, s.dmg, noteHit(s.dmg, 8, 'light', 1), dx, dz, 'note', 1, 0, s); KITS.cantor.dealt(g, h, 'note', 1, s.dmg); s.x = f.x; s.z = f.z; return true; }
    if (s.kind === 'stone') { g.strike(f, s.dmg, noteHit(s.dmg, 90, 'heavy', 6, 0.05), dx, dz, 'stone', 6, 0, s); g.ev.push({ t: 'crack', x: s.x, z: s.z, dx, dz }); return true; }
    if (s.kind === 'hook') { hooked(g, f, s); return true; }
    if (s.kind !== 'bright') { g.ev.push({ t: 'stuck', kind: s.kind, x: f.x - dx * 0.3, z: f.z - dz * 0.3, dx, dz, foe: true }); if (s.burst) { s.x = f.x; s.z = f.z; } else { const d = g.strike(f, s.dmg, s.hit!, dx, dz, s.move!, s.hit!.knock, 0.35, s); KITS[h.cls].dealt(g, h, s.move!, 1, d); } if (s.pierce) { if (s.leaves) { leave(g, f.x, f.z, s.pitch % 4); s.leaves = false; } continue; }
      if (h.armId === 'bows' && s.kind === 'bolt' && s.hits.size < 2 && g.power('birds')) { let o: Foe | null = null, bd = POWERS.birds.v; for (const q of g.foes) if (q.alive && !s.hits.has(q.id) && q.state !== 'work') { const l = Math.hypot(q.x - f.x, q.z - f.z); if (l < bd) { bd = l; o = q; } } if (o) { const v = Math.hypot(s.vx, s.vz); s.x = f.x; s.z = f.z; s.vx = ((o.x - f.x) / (bd || 1)) * v; s.vz = ((o.z - f.z) / (bd || 1)) * v; s.t = 0; s.life = (POWERS.birds.v + 1) / v; return false; } }
      if (s.leaves) { s.x = f.x; s.z = f.z; } return true; }
    g.strike(f, s.dmg, noteHit(s.dmg, 34, 'medium', 2.2, 0.025), dx, dz, 'bright', 2.2, 0, s); g.ev.push({ t: 'bounce', x: f.x, z: f.z, n: BRIGHT.bounces + (g.power('skipping') ? POWERS.skipping.v : 0) - s.left }); g.mend(h.max * BRIGHT.heal); if (h.has('hanging')) leave(g, f.x, f.z); let next: Foe | null = null, bd = BRIGHT.reach; for (const o of g.foes) if (o.alive && !s.hits.has(o.id)) { const l = Math.hypot(o.x - f.x, o.z - f.z); if (l < bd) { bd = l; next = o; } } if (--s.left <= 0 || !next) return true; s.aim = next.id; s.t = 0; s.life = 0.7; return false;
  } return false;
}
// ------------------------------------------------------------------ rings that widen
export function stepWaves(g: Fight, dt: number) {
  if (!g.waves.length) return; for (const w of g.waves) { if (w.wait > 0) { if ((w.wait -= dt) <= 0) g.ev.push({ t: 'wave', x: w.x, z: w.z, r: w.r, time: w.time }); continue; } w.t += dt; const r = w.r * (1 - (1 - clamp(w.t / w.time)) ** 1.6); g.order = 0; for (const f of g.foes) if (f.alive && !w.hits.has(f.id)) { const dx = f.x - w.x, dz = f.z - w.z, l = Math.hypot(dx, dz) || 1; if (l > r + f.r) continue; w.hits.add(f.id); const busy = f.state === 'attack' && !f.hitDone; g.strike(f, KNELL.dmg, noteHit(KNELL.dmg, 70, 'medium', 2.5), dx / l, dz / l, 'knell', 2.5, 0, w); if (!f.alive) continue; g.slow(f, KNELL.slow, KNELL.secs); if (g.hero.has('cracked')) { f.open = KNELL.secs; f.openBy = V('cracked'); } if (busy && g.hero.has('excuse')) g.hasten(V('excuse')); } }
  g.waves = g.waves.filter((w) => w.t < w.time);
}
