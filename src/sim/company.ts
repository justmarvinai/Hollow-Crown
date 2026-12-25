/** Who has joined you, who of them is with you today, and what each of them wears and has learned. */
import { ARM_IDS, ARMS } from '../content/arms';
import type { Cls, Look } from '../content/look';
import { COMPANY, KNACKS, knackPoints, knacksOf, MATE_IDS, MATES, STANCES, type MateId, type Role, type Stance } from '../content/mates';
import { BARE, checkItem, Gear, itemKind, make, type Hands, type Item, type Worn } from './gear';
import { rng } from './math';
import { kindOf, SLOTS, WEAPONS, type Slot } from '../content/items';

export type Own = { role: 0 | 1; stance: Stance; knacks: string[]; /** groups you have put down together */ fights: number; worn: Worn; /** they keep their own clothes on, whatever you gave them */ plain: boolean };
export type Kept = { own: Partial<Record<MateId, Own>>; out: MateId[] };
/** why a knack can't be taken */
export type May = 'yes' | 'have' | 'before' | 'points';
/** one of them, whether they are with you or sitting in the inn */
export class Fellow {
  gear: Gear; role: 0 | 1; stance: Stance; knacks: Set<string>; fights: number; plain: boolean;
  constructor(public who: MateId, own: Own, home: Gear) { this.role = own.role; this.stance = own.stance; this.fights = own.fights; this.plain = own.plain; this.knacks = new Set(own.knacks); this.gear = new Gear(MATES[who].cls, { worn: own.worn }, home.all, MATES[who].arms); }
  get def() { return MATES[this.who]; }
  get as(): Role { return this.def.roles[this.role]; }
  get kept(): Own { return { role: this.role, stance: this.stance, knacks: [...this.knacks], fights: this.fights, worn: this.gear.worn, plain: this.plain }; }
  /** what they look like: the hat always stays on */
  get look(): Look { return { ...this.def.look, own: this.plain }; }
  /** a knack counts if it belongs to both roles or to the one they have now */
  has(id: string) { const k = KNACKS[id]!; return this.knacks.has(id) && (k.row === 2 || k.row === this.role); }
  points(lvl: number) { return knackPoints(lvl) - this.knacks.size; }
  may(id: string, lvl: number): May { const k = KNACKS[id]!; if (this.knacks.has(id)) return 'have'; if (k.at > 0 && !knacksOf(this.who).some((o) => o.row === k.row && o.at === k.at - 1 && this.knacks.has(o.id))) return 'before'; return this.points(lvl) > 0 ? 'yes' : 'points'; }
  take(id: string, lvl: number) { if (this.may(id, lvl) !== 'yes') return false; this.knacks.add(id); return true; }
  /** they forget it again, and whatever was built on it */
  drop(id: string) { const k = KNACKS[id]!; if (!this.knacks.has(id)) return false; for (const o of knacksOf(this.who)) if (o.row === k.row && o.at >= k.at) this.knacks.delete(o.id); return true; }
}
export class Company {
  all: Partial<Record<MateId, Fellow>> = {}; out: MateId[] = []; /** somebody who is only here for a moment and hasn't joined: nobody writes them down */ guest: Fellow | null = null;
  constructor(private home: Gear, from?: Kept) { if (from) { for (const w of MATE_IDS) if (from.own[w]) this.all[w] = new Fellow(w, from.own[w]!, home); this.out = from.out.filter((w) => this.all[w]).slice(0, COMPANY); } this.share(); }
  get kept(): Kept { return { own: Object.fromEntries(Object.entries(this.all).map(([w, f]) => [w, f.kept])), out: [...this.out] }; }
  /** everybody who has joined, in the order of the book */
  get met(): Fellow[] { return MATE_IDS.flatMap((w) => this.all[w] ?? []); }
  get with(): Fellow[] { return this.out.map((w) => this.all[w]!); }
  /** everybody who stands beside you right now */
  get beside(): Fellow[] { return this.guest ? [...this.with, this.guest] : this.with; }
  /** what they own, without them having joined */
  borrow(w: MateId | null, lvl: number) { if (!w) { this.guest = null; return; } const c = new Company(new Gear(this.home.cls)); c.join(w, lvl); this.guest = c.all[w]!; }
  is(w: MateId) { return this.out.includes(w); }
  fights(w: MateId) { return this.all[w]?.fights ?? 0; }
  /** somebody new. They bring what they own, made for the level you have */
  join(w: MateId, lvl: number) { if (this.all[w]) return; const D = MATES[w], r = rng(w.length * 7919 + lvl), worn: Worn = {}; for (const [s, base] of Object.entries(D.first) as [Slot, string][]) worn[s] = { ...make(r, { lvl, rare: lvl > 1 ? 1 : 0, party: [D.cls], hands: s === 'weapon' ? { [WEAPONS[base]!.arm]: D.cls } : undefined, base }), id: this.home.next++ }; this.all[w] = new Fellow(w, { role: D.suits[this.home.cls], stance: 'with', knacks: [], fights: 0, worn, plain: true }, this.home); this.come(w); }
  come(w: MateId) { if (!this.all[w] || this.is(w) || this.out.length >= COMPANY) return false; this.out.push(w); this.share(); return true; }
  stay(w: MateId) { this.out = this.out.filter((o) => o !== w); this.share(); }
  /** what lies in the field suits you first, and now and then somebody who is with you */
  private share() { const a = this.home.all, me = this.home.cls; if (!this.out.length) { a.party = [me]; a.hands = undefined; return; } a.party = [me, me, ...this.with.map((f) => f.def.cls)]; const hands: Hands = {}; for (const f of this.with) for (const k of f.def.arms) hands[k] = f.def.cls; for (const k of ARM_IDS) if (ARMS[k].cls.includes(me)) hands[k] = me; a.hands = hands; }
  /** would this be better than what somebody with you wears? The best of them, and by how much */
  suits(i: Item): { who: MateId; by: number } | null { let b: { who: MateId; by: number } | null = null; for (const f of this.with) { const by = f.gear.gain(i); if (by > 0.02 && by > (b?.by ?? 0)) b = { who: f.who, by }; } return b; }
}
/** makes sense of what a file says */
export function checkKept(x: any, cls: Cls, lvl: number): Kept {
  const own: Kept['own'] = {}, home = new Gear(cls); for (const w of MATE_IDS) {
    const o = x?.own?.[w]; if (!o || typeof o !== 'object') continue; const c = new Company(home); c.join(w, lvl); const plain = c.all[w]!.kept.worn, worn: Worn = {}; for (const s of SLOTS) { const i = checkItem(o.worn?.[s]); if (i && itemKind(i.base) === kindOf(s) && (s !== 'weapon' || MATES[w].arms.includes(WEAPONS[i.base]!.arm))) worn[s] = i; else if (!BARE.has(s)) worn[s] = plain[s]; }
    const f = new Fellow(w, { role: o.role === 1 ? 1 : 0, stance: STANCES.includes(o.stance) ? o.stance : 'with', knacks: [], fights: Number.isFinite(o.fights) ? Math.max(0, Math.round(o.fights)) : 0, worn, plain: o.plain !== false }, home); const L = new Set(Array.isArray(o.knacks) ? o.knacks : []); for (const k of knacksOf(w).sort((a, b) => a.at - b.at)) if (L.has(k.id)) f.take(k.id, lvl); own[w] = f.kept;
  } return { own, out: (Array.isArray(x?.out) ? x.out : []).filter((w: MateId, n: number, L: MateId[]) => !!own[w] && L.indexOf(w) === n).slice(0, COMPANY) };
}
