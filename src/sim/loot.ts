/** What people leave behind, what is in the chests, and picking it up. */
import { CHEST, DROPS, ELITE, HAND, POCKET, type Rarity } from '../content/items';
import { GEM_CHEST, GEM_ELITE } from '../content/trades';
import type { Foe } from './bodies';
import { CHESTS, land, resolve, type PlaceId } from './field';
import type { Fight } from './fight';
import { make, rarity, type Item } from './gear';
import { hyp, rng, type Rng } from './math';
import { K } from './mate';

/** something lying on the ground. t = how long, fx/fz = where it flew from. Coins have no item */
export type Drop = { id: number; x: number; z: number; fx: number; fz: number; t: number; item: Item | null; coins: number };
export const FLIGHT = 0.55;                                           // seconds in the air before anyone can take it
const between = (r: Rng, [a, b]: readonly [number, number] | readonly number[]) => Math.round(a! + (b! - a!) * r());

export class Spoils {
  lying: Drop[] = []; /** chests opened today */ opened = new Set<PlaceId>(); private r: Rng; private ids = 1; private full = 0;
  constructor(private g: Fight, seed: number) { this.r = rng(seed ^ 0x5bd1e995); }
  /** a new day: the chests are locked again and somebody has tidied up */
  dawn() { this.opened.clear(); this.lying = this.lying.filter((d) => d.item && d.item.rare >= 3); }
  /** make one thing for whoever is playing, and count it towards their luck */
  roll(boost: number, least: Rarity = 0, lvl = this.g.tough): Item { const g = this.g, k = g.gear, rare = Math.max(least, rarity(this.r, boost, Math.max(g.hero.m.find, ...g.mates.map((m) => m.m.find)), k.luck)) as Rarity, i = make(this.r, { lvl, rare, home: land.id === 'wood' || land.id === 'sett' ? 'wood' : 'fields', party: k.all.party, hands: k.all.hands, own: k.powers }); k.found(i); return i; }
  /** throw something out of (x, z) so that it lands next to what is already there */
  toss(x: number, z: number, item: Item | null, coins = 0, aim?: number) {
    let bx = x, bz = z, far = -1; for (let n = 0; n < 9; n++) { const a = aim === undefined ? this.r() * 6.283 : aim + (this.r() - 0.5) * 2.4, d = 0.75 + this.r() * 0.9 + n * 0.07, p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; resolve(p, 0.35); const h = this.g.hero, q = Math.min(1, hyp(h.x - p.x, h.z - p.z) / 0.95, ...this.lying.map((o) => hyp(o.x - p.x, o.z - p.z) / 0.8)); if (q > far) { far = q; bx = p.x; bz = p.z; } if (q >= 1) break; }
    const o: Drop = { id: this.ids++, x: bx, z: bz, fx: x, fz: z, t: 0, item, coins }; this.lying.push(o); this.g.ev.push({ t: 'drop', id: o.id, x: bx, z: bz, rare: item ? item.rare : -1 }); return o;
  }
  /** somebody went down */
  fall(f: Foe) {
    if (f.poor || f.kind === 'reeve' || f.kind === 'huntmaster') return; const D = DROPS[f.kind], r = this.r, k = this.g.gear; if (D.coins[1] > 0 && r() < (f.def.elite ? 1 : 0.55)) this.toss(f.x, f.z, null, Math.round(between(r, D.coins) * (1 + 0.12 * (f.lvl - 1)) * (f.named ? 5 : 1)));
    if (f.def.elite) { const id = f.named || f.kind, first = !k.firsts.includes(id); if (first) k.firsts.push(id); for (let n = 0; n < D.n; n++) this.toss(f.x, f.z, this.roll(ELITE.boost, n ? 0 : first ? 3 : 2, f.lvl)); if (first || r() < GEM_ELITE) this.g.wild.gem(f.x, f.z, 0.3); return; } if (r() < D.p) this.toss(f.x, f.z, this.roll(POCKET, 0, f.lvl));
  }
  /** somebody with you had it in their pocket before you saw it */
  pocket(d: Drop, k = 1) { const n = Math.max(1, Math.round(d.coins * k)); this.lying = this.lying.filter((o) => o !== d); this.g.gear.coins += n; this.g.ev.push({ t: 'took', id: d.id, x: d.x, z: d.z, item: null, coins: n }); }
  near(d: Drop) { const h = this.g.hero; return d.t > FLIGHT && hyp(d.x - h.x, d.z - h.z) < (d.item ? HAND : 1.5); }
  /** the closest thing in reach of your hand */
  hand(): Drop | null { const h = this.g.hero; let b: Drop | null = null, bd = 1e9; if (h.dead) return null; for (const d of this.lying) if (d.item && this.near(d)) { const l = hyp(d.x - h.x, d.z - h.z); if (l < bd) { bd = l; b = d; } } return b; }
  /** the chest in front of you */
  chest() { const h = this.g.hero; return h.dead ? null : CHESTS.find((c) => !this.opened.has(c.id) && hyp(c.x - h.x, c.z - h.z) < 2.1) ?? null; }
  /** nobody opens a chest with people swinging scythes at them */
  watched() { const h = this.g.hero; return this.g.foes.some((f) => f.awake && hyp(f.x - h.x, f.z - h.z) < 12); }
  /** pick up everything within reach. Returns false when there was nothing */
  take(): boolean {
    const g = this.g, L = this.lying.filter((d) => d.item && this.near(d)).sort((a, b) => b.item!.rare - a.item!.rare); if (!L.length) return false;
    for (const d of L) { if (!g.gear.add(d.item!)) { g.ev.push({ t: 'full' }); break; } this.lying.splice(this.lying.indexOf(d), 1); g.ev.push({ t: 'took', id: d.id, x: d.x, z: d.z, item: d.item, coins: 0 }); } return true;
  }
  open(): boolean {
    const g = this.g, c = this.chest(); if (!c) return false; if (this.watched()) { if (this.full <= 0) { this.full = 1.2; g.ev.push({ t: 'watched' }); } return true; }
    this.opened.add(c.id); g.note({ k: 'chest' }); g.ev.push({ t: 'chest', id: c.id, x: c.x, z: c.z }); const n = between(this.r, CHEST.n), a = c.ry; for (let i = 0; i < n; i++) this.toss(c.x + Math.sin(a) * 0.4, c.z + Math.cos(a) * 0.4, this.roll(CHEST.boost, i || c.id !== 'barley' ? 0 : 2, 2 + g.round * 2), 0, a); this.toss(c.x + Math.sin(a) * 0.4, c.z + Math.cos(a) * 0.4, null, Math.round(between(this.r, CHEST.coins) * (1 + 0.25 * g.round) * (g.mates.some((m) => m.has('locks')) ? 1 + K('locks') : 1)), a); for (const d of this.lying) if (d.t === 0) d.t = -0.35; if (this.r() < GEM_CHEST) g.wild.gem(c.x + Math.sin(a) * 0.6, c.z + Math.cos(a) * 0.6); return true;
  }
  step(dt: number) {
    this.full -= dt; const g = this.g; for (const d of this.lying) d.t += dt; if (g.hero.dead) return;
    for (const d of this.lying.slice()) if (!d.item && this.near(d)) { this.lying.splice(this.lying.indexOf(d), 1); g.gear.coins += d.coins; g.ev.push({ t: 'took', id: d.id, x: d.x, z: d.z, item: null, coins: d.coins }); }
  }
}
