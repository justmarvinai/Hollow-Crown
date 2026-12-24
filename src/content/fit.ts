/** Turns what somebody wears into the list of models that show it. */
import { SETS, WEAPONS, type Rarity, type SetId, type Slot } from './items';
import { HOME, type Look } from './look';

/** rare = -1: exactly as painted, for the title and for making a character */
export type Shown = { key: string; m: string; bone?: string; at?: { ry: number; t: [number, number, number] }; /** the colour its cloth has in the picture */ cloth: string; /** it takes the player's colour */ mine: boolean; rare: Rarity | -1; held?: boolean };
type Has = Partial<Record<Slot, { base: string; rare: Rarity }>>;
/** two charms hang on the belt, one in front of each hip, from the chains the skirts hang on */
const HOOK: Record<'charm1' | 'charm2', { bone: string; at: { ry: number; t: [number, number, number] } }> = { charm1: { bone: 'skirt7_0', at: { ry: -0.75, t: [-0.052, -0.02, 0.058] } }, charm2: { bone: 'skirt1_0', at: { ry: 0.75, t: [0.052, -0.02, 0.058] } } };
export const FIRST: Record<Look['cls'], string> = { warden: 'sword', cantor: 'staff', reaver: 'axes' };

export function fit(k: Look, worn?: Has): { shown: Shown[]; helm: boolean; closed: boolean } {
  const out: Shown[] = [], own = k.cls as SetId, piece = (kind: 'helm' | 'chest' | 'hands' | 'legs' | 'boots', bone?: string) => { const i = worn ? worn[kind] : { base: `${own}.${kind}`, rare: -1 as const }; if (!i) return null; const s = i.base.split('.')[0] as SetId; out.push({ key: kind, m: `${s}_${kind}`, bone, cloth: SETS[s].cloth, mine: s === own || !!k.dye, rare: i.rare }); return s; };
  for (const p of ['chest', 'hands', 'legs', 'boots'] as const) piece(p); const h = k.helm ? piece('helm', 'head') : null;
  const w = worn?.weapon ?? { base: FIRST[k.cls], rare: (worn ? 0 : -1) as Rarity | -1 }, W = WEAPONS[w.base]!; W.held.forEach(([m, bone], n) => out.push({ key: `held${n}`, m, bone, cloth: W.cloth ?? HOME[k.cls].cloth, mine: w.base === FIRST[k.cls] || !!k.dye, rare: w.rare, held: true }));
  for (const c of ['charm1', 'charm2'] as const) { const i = worn?.[c]; if (i) out.push({ key: c, m: `charm_${i.base}`, ...HOOK[c], cloth: '#ffffff', mine: false, rare: i.rare }); }
  return { shown: out, helm: !!h, closed: !!h && !!SETS[h].closed };
}
/** the models one piece needs, to have them ready before it is put on */
export const modelsOf = (base: string): string[] => (base in WEAPONS ? WEAPONS[base]!.held.map(([m]) => m) : base.includes('.') ? [base.replace('.', '_')] : [`charm_${base}`]);
