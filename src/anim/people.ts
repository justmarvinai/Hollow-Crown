/** Assembles a body: skeleton, cloth and moves for each kind of person. */
import { ARM_OF, type ArmId } from '../content/arms';
import type { Cls } from '../content/look';
import { MATES, type MateId } from '../content/mates';
import type { FoeKind } from '../content/moves';
import { HAMMERS, MACE, STAR } from '../content/poses/arms/blunt';
import { bowHold, HUNTBOW, JAVELINS, LONG } from '../content/poses/arms/bow';
import { BOWS, CROSSBOW, TOME } from '../content/poses/arms/far';
import { GREAT, GREATAXE, POLE, SPEAR } from '../content/poses/arms/long';
import { KNIVES, SHORT } from '../content/poses/arms/quick';
import { CANTOR } from '../content/poses/cantor';
import { BINDER, BIRDSCARER, HARVESTER, LEVY, THRESHER } from '../content/poses/foes';
import { BEADLE_SET, MILLER_SET, SACKMAN, SCARECROW } from '../content/poses/crew';
import { BEATER_SET, BERNER_SET, POACHER_SET, THRALE_SET } from '../content/poses/hunters';
import { duelSet } from '../content/poses/duel';
import { HARRIER } from '../content/poses/harrier';
import { help, mateSet } from '../content/poses/mates';
import { REAVER } from '../content/poses/reaver';
import { REEVE_SET } from '../content/poses/reeve';
import { SLEEP } from '../content/poses/skills';
import { adapt, sway, type Left, type Style } from '../content/poses/style';
import { HAND_CLIPS } from '../content/poses/trades';
import { WARDEN } from '../content/poses/warden';
import { Actor, type MoveSet } from './actor';
import { BOW_BONES } from './bow';
import { Cloth } from './cloth';
import { Lash } from './lash';
import { Skeleton, type Hold, type RigDef } from './rig';
import { BOW_HAND, HUNTMASTER_SET } from '../content/poses/huntmaster';

export type Kind = Cls | Exclude<FoeKind, Bug | FourLegs>;
const E: [number, number, number] = [-0.573, -0.819, 0];
for (const s of [HARVESTER, LEVY, BIRDSCARER, BINDER, THRESHER, SACKMAN, SCARECROW, BEADLE_SET, MILLER_SET, BEATER_SET, POACHER_SET, BERNER_SET, THRALE_SET]) s.clips.sleep ??= SLEEP;
/** six legs don't fit a skeleton: beetles are drawn in app/bugs.ts */
export type Bug = 'beetle' | 'queen';
/** neither do four: see anim/beast.ts */
export type FourLegs = 'hound' | 'boar' | 'stag' | 'gaffer' | 'twelve';
const KIND: Record<Exclude<FoeKind, Bug | FourLegs>, { set: MoveSet; hold: Hold }> = {
  harvester: { set: HARVESTER, hold: { edge: [0, -1, 0], tip: 1.2, shield: false } }, levy: { set: LEVY, hold: { edge: [0, 1, 0], tip: 1.5, shield: false } }, birdscarer: { set: BIRDSCARER, hold: { edge: [0, -1, 0], tip: 0.5, shield: false } }, binder: { set: BINDER, hold: { edge: [0, 1, 0], tip: 0.4, shield: false } }, thresher: { set: THRESHER, hold: { edge: [0, -1, 0], tip: 1.1, shield: false } }, sackman: { set: SACKMAN, hold: { edge: [0, -1, 0], tip: 0.3, shield: false, close: [1, 0.35], has: [true, false] } }, scarecrow: { set: SCARECROW, hold: { edge: [0, -1, 0], tip: 1.5, butt: 0.16, shield: false } }, beadle: { set: BEADLE_SET, hold: { edge: [0, -1, 0], tip: 1.7, butt: 1.12, shield: false } }, miller: { set: MILLER_SET, hold: { edge: [0, -1, 0], tip: 0.9, butt: 0.68, shield: false } }, reeve: { set: REEVE_SET, hold: { edge: [0, -1, 0], tip: 1.28, butt: 0.8, shield: false } },
  beater: { set: BEATER_SET, hold: { edge: [0, -1, 0], tip: 0.88, shield: true } }, poacher: { set: POACHER_SET, hold: bowHold(LONG) }, berner: { set: BERNER_SET, hold: { edge: [0, -1, 0], tip: 0.24, shield: false } }, thrale: { set: THRALE_SET, hold: bowHold(LONG) }, huntmaster: { set: HUNTMASTER_SET, hold: BOW_HAND },
};
/** the weapon every class was drawn with, and what the left hand does in those drawings */
const OWN: Record<Cls, { arm: ArmId; left: Left; set: MoveSet }> = { warden: { arm: 'shield', left: 'shield', set: WARDEN }, cantor: { arm: 'staff', left: 'shaft', set: CANTOR }, reaver: { arm: 'axes', left: 'blade', set: REAVER }, harrier: { arm: 'longbow', left: 'bow', set: HARRIER } };
for (const o of Object.values(OWN)) { o.set.clips.help ??= help(o.left, 0.4); Object.assign(o.set.clips, HAND_CLIPS); }
/** who holds their side and who rubs their knee */
const DOWN = (c: Cls) => (c === 'cantor' || c === 'harrier' ? 'maud' as const : 'hob' as const);
for (const c of Object.keys(OWN) as Cls[]) OWN[c].set = duelSet(OWN[c].set, OWN[c].left, 0.4, DOWN(c));
const STYLE: Partial<Record<ArmId, Style>> = { mace: MACE, star: STAR, hammers: HAMMERS, great: GREAT, pole: POLE, tome: TOME, crossbow: CROSSBOW, short: SHORT, knives: KNIVES, greataxe: GREATAXE, spear: SPEAR, bows: BOWS, huntbow: HUNTBOW, javelins: JAVELINS };
/** how each weapon is held, and which part of it glows in a swing. ends = the far end as well */
export type Grip = { hold: Hold; glow: [number, number]; ends?: [number, number]; two: boolean };
const GRIP: Partial<Record<ArmId, Grip>> = { shield: { hold: { edge: E, tip: 1.08, shield: true }, glow: [0.22, 1.08], two: false }, staff: { hold: { edge: E, tip: 1.2, shield: false }, glow: [0.55, 1.2], two: false }, axes: { hold: { edge: E, tip: 0.6, shield: false, edge2: [0.573, -0.819, 0] }, glow: [0.22, 0.64], two: true }, longbow: { hold: bowHold(LONG), glow: [0.2, 0.84], two: false } };
for (const [k, s] of Object.entries(STYLE)) GRIP[k as ArmId] = { hold: s.hold, glow: s.glow, ends: s.ends, two: !!s.hold.edge2 && s.left === 'blade' };
export const gripOf = (a: ArmId): Grip => GRIP[a]!;
const sets = new Map<string, MoveSet>();
/** everything one class can do with one weapon: the weapon's own moves, and the class's moves as that weapon allows them */
export function setOf(cls: Cls, arm: ArmId): MoveSet {
  const own = OWN[cls]; if (own.arm === arm) return own.set; const id = `${cls}.${arm}`, old = sets.get(id); if (old) return old; const st = STYLE[arm]!, clips: MoveSet['clips'] = {}; for (const [k, d] of Object.entries(own.set.clips)) if (!(k in ARM_OF)) clips[k] = adapt(d, own.left, st); clips.help = help(st.left, st.gd); Object.assign(clips, HAND_CLIPS);
  const base = { ...st.base, ...st.tone?.[cls] }, quick = cls === 'reaver' ? 1.5 : cls === 'harrier' ? 1.2 : 1, set: MoveSet = { base, run: st.run, idle: sway(base, 6.4 / quick, quick * 0.8), stance: st.stance, gait: own.set.gait, clips: { ...clips, ...st.clips }, calm: { base: st.calm.base, run: st.calm.run, idle: sway(st.calm.base, 7.4, 0.9), stance: st.calm.stance } }, all = duelSet(set, st.left, st.gd, DOWN(cls)); sets.set(id, all); return all;
}
/** the same for somebody who comes along, with what only they do on top */
export function setOfMate(who: MateId, arm: ArmId): MoveSet { const id = `${who}.${arm}`, old = sets.get(id); if (old) return old; const b = MATES[who].body, st = STYLE[arm], set = mateSet(who, setOf(b, arm), st?.left ?? OWN[b].left, st?.gd ?? 0.4, arm === 'huntbow' ? 0.48 : 0.67); sets.set(id, set); return set; }
/** a hero's skeleton also carries the three joints of a chain, for whoever swings a ball on one, and the joints of a bow */
export function withTools<T extends RigDef>(r: T): T { if (r.index.flail0 !== undefined) return r; const l = r.index.gripL!, b = [0, 1, 2].map((i) => r.bind[l * 3 + i]!), m = r.names.length + 3; const g = r.index.gripR!, at = [0, 1, 2].map((i) => r.bind[g * 3 + i]!), Z = [0.5, 0.66, 0.82], n = r.names.length; return { ...r, names: [...r.names, 'flail0', 'flail1', 'flail2', ...BOW_BONES], parent: Int16Array.from([...Array.from(r.parent), g, n, n + 1, ...BOW_BONES.map(() => l)]), bind: Float32Array.from([...Array.from(r.bind), ...Z.flatMap((z) => [at[0]!, at[1]!, at[2]! + z]), ...BOW_BONES.flatMap(() => b)]), index: { ...r.index, flail0: n, flail1: n + 1, flail2: n + 2, ...Object.fromEntries(BOW_BONES.map((x, i) => [x, m + i])) } }; }
/** the joints of a bow, for whoever shoots at you */
export function withBow<T extends RigDef>(r: T): T { if (r.index.bowU0 !== undefined) return r; const l = r.index.gripL!, b = [0, 1, 2].map((i) => r.bind[l * 3 + i]!), n = r.names.length; return { ...r, names: [...r.names, ...BOW_BONES], parent: Int16Array.from([...Array.from(r.parent), ...BOW_BONES.map(() => l)]), bind: Float32Array.from([...Array.from(r.bind), ...BOW_BONES.flatMap(() => b)]), index: { ...r.index, ...Object.fromEntries(BOW_BONES.map((x, i) => [x, n + i])) } }; }
/** the same for somebody who can hang the bow over their back: its handle gets a joint of its own */
export function withSling<T extends RigDef>(r: T): T { if (r.index.bowH !== undefined) return r; const q = withBow(r), l = q.index.gripL!, n = q.names.length; return { ...q, names: [...q.names, 'bowH'], parent: Int16Array.from([...Array.from(q.parent), l]), bind: Float32Array.from([...Array.from(q.bind), q.bind[l * 3]!, q.bind[l * 3 + 1]!, q.bind[l * 3 + 2]!]), index: { ...q.index, bowH: n } }; }
/** what a whip does, and when. The times belong to FOES.berner */
const CRACKS = { lash: { from: 0.65, at: 0.78, far: 6.1, arc: 0, h: 0.45 }, round: { from: 0.8, at: 0.98, far: 4.5, arc: 230, h: 0.7 } };
export const isHero = (k: Kind): k is Cls => k === 'warden' || k === 'cantor' || k === 'reaver' || k === 'harrier';
/** somebody from the town at their work: the hero's skeleton and skirt, other moves */
export function makeFolk(rig: RigDef, set: MoveSet, hold: Hold, seed = 0, size = 1, plait = false, /** half the width of a thigh in its trousers */ thigh = 0.125) {
  const sk = new Skeleton(rig, hold, size), cloth: Cloth[] = []; if (rig.index.skirt0_0 !== undefined) cloth.push(new Cloth(sk, 'skirt', 8, 3, 'pelvis', { stiff: 0.09, drag: 1.6, gravity: 11, closed: true }, [['thighL', 'shinL', thigh], ['thighR', 'shinR', thigh], ['shinL', 'footL', thigh * 0.93], ['shinR', 'footR', thigh * 0.93]])); if (plait && rig.index.tail0 !== undefined) cloth.push(new Cloth(sk, 'tail', 1, 3, 'head', { stiff: 0.05, drag: 1.6, gravity: 10, closed: false }, [['head', 'head', 0.13], ['neck', 'chest', 0.13]])); return new Actor(sk, set, cloth, seed);
}
export function makeActor(kind: Kind, rig: RigDef, seed = 0, size = 1, arm?: ArmId, /** in their own clothes, which are cut closer than armour */ slim = false, who?: MateId) {
  const hero = isHero(kind), a = hero ? arm ?? OWN[kind].arm : null, k = hero ? { set: who ? setOfMate(who, a!) : setOf(kind, a!), hold: gripOf(a!).hold } : KIND[kind], big = kind === 'reeve' ? 1.42 : kind === 'thresher' ? 1.3 : 1, sk = new Skeleton(rig, k.hold, size), long = kind === 'cantor' || kind === 'binder' ? 1.28 : 1, thigh = (hero ? (slim ? 0.1 : 0.106) : 0.115) * big * (slim ? 1 : kind === 'cantor' ? 1.06 : long), legs: [string, string, number, number?, number?][] = [['thighL', 'shinL', thigh, 0, thigh * 0.8], ['thighR', 'shinR', thigh, 0, thigh * 0.8], ['shinL', 'footL', 0.09 * big * (slim ? 1.1 : long)], ['shinR', 'footR', 0.09 * big * (slim ? 1.1 : long)]], cloth: Cloth[] = [], wide = kind === 'reeve' ? 1.55 : 1;
  if (rig.index.skirt0_0 !== undefined) cloth.push(new Cloth(sk, 'skirt', 8, 3, 'pelvis', { stiff: hero ? 0.09 : 0.06, drag: 1.6, gravity: 11, closed: true }, hero ? [['thighL', 'thighR', slim ? 0.1 : 0.12, who === 'hob' ? 0.04 : 0.01], ...legs] : legs));
  if (rig.index.cloak0_0 !== undefined) cloth.push(new Cloth(sk, 'cloak', 5, 5, 'chest', { stiff: 0.012, drag: 1.8, gravity: 9.5, closed: false, ...(kind === 'reeve' ? { behind: 0.36 } : {}) }, [['head', 'head', 0.17 * wide], ['chest', 'spine2', 0.2 * wide], ['spine2', 'pelvis', 0.205 * wide], ['armL', 'foreL', 0.1 * wide], ['armR', 'foreR', 0.1 * wide], ...legs.map(([a, b, r]): [string, string, number] => [a, b, r + (hero ? 0.055 : 0)]) /* the skirt lies between leg and cape */]));
  if (rig.index.tail0 !== undefined) cloth.push(new Cloth(sk, 'tail', 1, 3, 'head', { stiff: 0.05, drag: 1.6, gravity: 10, closed: false }, [['head', 'head', 0.13], ['neck', 'chest', 0.13]]));
  if (rig.index.flail0 !== undefined && (!hero || a === 'star')) cloth.push(new Cloth(sk, 'flail', 1, 3, 'gripR', { stiff: 0.004, drag: 0.5, gravity: 12, closed: false }, []));
  const a1 = new Actor(sk, k.set, cloth, seed); if (rig.index.lash0 !== undefined) a1.lash = new Lash(sk, CRACKS); return a1;
}
