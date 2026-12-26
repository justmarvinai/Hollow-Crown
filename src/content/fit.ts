/** Turns what somebody wears into the list of models that show it. */
import { SETS, WEAPONS, type Rarity, type SetId, type Slot } from './items';
import { HOME, type Look } from './look';

/** rare = -1: exactly as painted, for the title and for making a character */
export type Shown = { key: string; m: string; bone?: string; at?: { ry: number; t: [number, number, number] }; /** the colour its cloth has in the picture */ cloth: string; /** it takes the player's colour */ mine: boolean; rare: Rarity | -1; held?: boolean; /** parts of the model that stay away */ leave?: string };
type Has = Partial<Record<Slot, { base: string; rare: Rarity }>>;
/** two charms hang on the belt, one in front of each hip, from the chains the skirts hang on */
const HOOK: Record<'charm1' | 'charm2', { bone: string; at: { ry: number; t: [number, number, number] } }> = { charm1: { bone: 'skirt7_0', at: { ry: -0.75, t: [-0.052, -0.02, 0.058] } }, charm2: { bone: 'skirt1_0', at: { ry: 0.75, t: [0.052, -0.02, 0.058] } } };
export const FIRST: Record<Look['cls'], string> = { warden: 'sword', cantor: 'staff', reaver: 'axes', harrier: 'longbow' };

/** parts of the body, as the files name them */
export type Region = 'neck' | 'chest' | 'hips' | 'shoulder' | 'upper' | 'fore' | 'wrist' | 'palm' | 'finger' | 'thigh' | 'knee' | 'shin' | 'ankle' | 'foot';
/** what lies completely under a piece of armour and is therefore not drawn */
const UNDER: Record<'chest' | 'hands' | 'legs' | 'boots', Region[]> = { chest: ['chest', 'shoulder', 'upper'], hands: ['wrist', 'palm', 'finger'], legs: ['hips', 'thigh', 'knee'], boots: ['shin', 'ankle', 'foot'] };
/** sleeves that reach the wrist */
const LONG = ['warden_chest', 'tithe_chest', 'carter_chest', 'gleaner_chest', 'harrier_chest', 'verderer_chest', 'beater_chest', 'bluebell_chest'];
/** pieces that show skin somewhere */
const SHOWS: Record<string, Region[]> = { reaver_chest: ['shoulder', 'upper'], reaver_hands: ['wrist', 'finger', 'palm'], harrier_hands: ['wrist', 'finger', 'palm'], cantor_hands: ['wrist', 'finger', 'palm'], gleaner_hands: ['wrist', 'finger', 'palm'] };
/** gloves without fingers are the body's own palms once more, a little thicker and in this colour. Closed gloves only borrow the wrist, so no skin shows when the hand bends */
const GLOVE: Record<string, string> = { reaver_hands: '#4a2c1e', harrier_hands: '#5a3a24', cantor_hands: '#2b4a4c', gleaner_hands: '#cdbf9c', warden_hands: '#2c201a', tithe_hands: '#1f1a19', carter_hands: '#8f5427', verderer_hands: '#2a241d', beater_hands: '#5a3a22', bluebell_hands: '#5148a8' };
/** and this one is wound from strips of linen */
const WOUND = 'gleaner_hands';
/** and what lies under the clothes of somebody who comes along */
const OWN: Region[] = ['hips', 'shoulder', 'upper', 'thigh', 'knee', 'shin', 'ankle', 'foot'];
export function fit(k: Look, worn?: Has): { shown: Shown[]; helm: boolean; closed: boolean; under: Set<Region>; glove?: string; wrapped: boolean } {
  const out: Shown[] = [], own = k.cls as SetId, piece = (kind: 'helm' | 'chest' | 'hands' | 'legs' | 'boots', bone?: string) => { const i = worn ? worn[kind] : { base: `${own}.${kind}`, rare: -1 as const }; if (!i) return null; const s = i.base.split('.')[0] as SetId; out.push({ key: kind, m: `${s}_${kind}`, bone, cloth: SETS[s].cloth, mine: s === own || !!k.dye, rare: i.rare }); return s; };
  for (const p of ['chest', 'hands', 'legs', 'boots'] as const) if (!k.own) piece(p); const h = k.helm ? piece('helm', 'head') : null; if (k.mate) out.push({ key: 'own', m: `mate_${k.mate}`, cloth: '#ffffff', mine: false, rare: 0, leave: k.own ? 'belt' : '' }); if (k.mate && k.own) out.push({ key: 'clothes', m: `mate_${k.mate}_own`, cloth: '#ffffff', mine: false, rare: 0 });
  const w = worn?.weapon ?? { base: FIRST[k.cls], rare: (worn ? 0 : -1) as Rarity | -1 }, W = WEAPONS[w.base]!; W.held.forEach(([m, bone], n) => out.push({ key: `held${n}`, m, bone, cloth: W.cloth ?? HOME[k.cls].cloth, mine: w.base === FIRST[k.cls] || !!k.dye, rare: w.rare, held: true }));
  for (const c of ['charm1', 'charm2'] as const) { const i = worn?.[c]; if (i) out.push({ key: c, m: `charm_${i.base}`, ...HOOK[c], cloth: '#ffffff', mine: false, rare: i.rare }); }
  const under = new Set<Region>(k.own ? OWN : []); for (const o of out) for (const r of UNDER[o.key as keyof typeof UNDER] ?? []) if (!SHOWS[o.m]?.includes(r)) under.add(r); if (out.some((o) => LONG.includes(o.m))) under.add('fore');
  return { shown: out, under, glove: GLOVE[out.find((o) => o.key === 'hands')?.m ?? ''], wrapped: out.some((o) => o.m === WOUND), helm: !!h, closed: !!h && !!SETS[h].closed };
}
/** the models one piece needs, to have them ready before it is put on */
export const modelsOf = (base: string): string[] => (base in WEAPONS ? WEAPONS[base]!.held.map(([m]) => m) : base.includes('.') ? [base.replace('.', '_')] : [`charm_${base}`]);
