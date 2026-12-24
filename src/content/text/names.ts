/** Puts the words for one item together. The words themselves are in items.ts. */
import type { Item } from '../../sim/gear';
import { itemKind, setOf } from '../../sim/gear';
import { WEAPONS, type StatId } from '../items';
import { TEXT } from './index';
import { ITEMS } from './items';
import { ARM_TEXT } from './skills';

/** what the thing is, without anything about who made it or how well */
export const plainName = (base: string): string => { const s = setOf(base); return s ? ITEMS.sets[s][itemKind(base) as 'helm'] : ITEMS.base[base]![0]; };
export function nameOf(i: Item): string {
  if (i.power) return ITEMS.power[i.power].name; const what = plainName(i.base); if (!i.rare || !i.stats.length) return what; const own = new Set<StatId>(['def', 'int', 'str']), best = i.stats.find(([s]) => !own.has(s) && s !== 'vit') ?? i.stats.find(([s]) => s !== 'vit') ?? i.stats[0]!, adj = ITEMS.adj[best[0]];
  return i.rare < 3 ? `${adj} ${what}` : ITEMS.owned(TEXT.names[(i.q * 7 + i.lvl + i.base.length * 3) % TEXT.names.length]!, `${adj} ${what}`);
}
/** the small line above a name: Epic, Heavy body armour */
export const kindOfText = (i: Item): string => (i.base in WEAPONS ? ARM_TEXT[WEAPONS[i.base]!.arm].name : ITEMS.kind[itemKind(i.base)]);
