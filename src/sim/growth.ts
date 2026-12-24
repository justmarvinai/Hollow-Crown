/** Level, experience, panes and which ability sits on which key. Pure arithmetic */
import { ABILITIES, choices, firstKeys, SKILL_KEYS, type AbilityId, type SkillKey } from '../content/abilities';
import type { Cls } from '../content/look';
import { LEVELS, need, NODES, nodesOf, OPENS, washCost } from '../content/nodes';

export type Keys = Record<SkillKey, AbilityId>;
export type Grown = { lvl: number; xp: number; panes: string[]; keys: Keys; /** abilities the player has already looked at */ known: AbilityId[] };
/** why a pane can't be taken right now */
export type Why = 'yes' | 'have' | 'swap' | 'ring' | 'points' | 'ability' | 'keystone' | 'other';
export class Growth {
  lvl = 1; xp = 0; panes = new Set<string>(); keys: Keys; known = new Set<AbilityId>();
  constructor(public cls: Cls, from?: Partial<Grown>) { this.keys = firstKeys(cls); for (const k of SKILL_KEYS) this.known.add(this.keys[k]); if (from) { this.lvl = from.lvl ?? 1; this.xp = from.xp ?? 0; for (const p of from.panes ?? []) this.panes.add(p); for (const k of from.known ?? []) this.known.add(k); if (from.keys) this.keys = { ...this.keys, ...from.keys }; } }
  get grown(): Grown { return { lvl: this.lvl, xp: this.xp, panes: [...this.panes], keys: { ...this.keys }, known: [...this.known] }; }
  get need() { return need(this.lvl); }
  get spent() { let n = 0; for (const p of this.panes) n += NODES[p]!.cost; return n; }
  get points() { return this.lvl - 1 - this.spent; }
  /** points in one light, not counting its keystone */
  in(light: number) { let n = 0; for (const p of this.panes) { const d = NODES[p]!; if (d.light === light) n += d.cost; } return n; }
  open(light: number, ring: number) { return this.in(light) >= OPENS[ring - 1]!; }
  has(p: string) { return this.panes.has(p); }
  can(id: string): Why {
    const n = NODES[id]; if (!n || n.cls !== this.cls) return 'other'; if (this.has(id)) return 'have'; if (n.up && ABILITIES[n.up].lvl > this.lvl) return 'ability'; if (n.twin && this.has(n.twin)) return 'swap'; if (!this.open(n.light, n.ring)) return 'ring'; if (n.key && [...this.panes].some((p) => NODES[p]!.key)) return 'keystone'; return this.points >= n.cost ? 'yes' : 'points';
  }
  /** set a pane, or turn a pair to its other half */
  set(id: string): boolean { const w = this.can(id); if (w !== 'yes' && w !== 'swap') return false; if (w === 'swap') this.panes.delete(NODES[id]!.twin!); this.panes.add(id); return true; }
  wash() { this.panes.clear(); }
  get cost() { return washCost(this.spent, this.lvl); }
  owns(a: AbilityId) { return ABILITIES[a].cls === this.cls && ABILITIES[a].lvl <= this.lvl; }
  put(a: AbilityId): boolean { if (!this.owns(a)) return false; this.keys[ABILITIES[a].key] = a; this.known.add(a); return true; }
  /** abilities that opened and nobody has looked at yet */
  get news() { return SKILL_KEYS.flatMap((k) => choices(this.cls, k)).filter((a) => this.owns(a) && !this.known.has(a)); }
  /** returns how many levels that made */
  learn(xp: number): number { if (this.lvl >= LEVELS.cap) return 0; this.xp += xp; let n = 0; while (this.lvl < LEVELS.cap && this.xp >= this.need) { this.xp -= this.need; this.lvl++; n++; } if (this.lvl >= LEVELS.cap) this.xp = 0; return n; }
}
const whole = (x: unknown, a: number, b: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : d);
/** makes sense of what a file says. Panes nobody could have are left out */
export function checkGrown(cls: Cls, x: any): Grown {
  const g = new Growth(cls, { lvl: whole(x?.lvl, 1, LEVELS.cap, 1) }); g.xp = whole(x?.xp, 0, 1e6, 0); if (g.lvl >= LEVELS.cap || g.xp >= g.need) g.xp = 0;
  const L = new Set((Array.isArray(x?.panes) ? x.panes : []).filter((p: unknown) => typeof p === 'string' && p in NODES)); for (const n of nodesOf(cls).sort((a, b) => a.ring - b.ring || (a.key ? 1 : 0) - (b.key ? 1 : 0))) if (L.has(n.id) && g.can(n.id) === 'yes') g.set(n.id);
  for (const k of SKILL_KEYS) { const a = x?.keys?.[k]; if (typeof a === 'string' && a in ABILITIES && ABILITIES[a as AbilityId].key === k) g.put(a as AbilityId); } for (const a of Array.isArray(x?.known) ? x.known : []) if (typeof a === 'string' && a in ABILITIES && g.owns(a as AbilityId)) g.known.add(a as AbilityId); return g.grown;
}
