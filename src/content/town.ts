/** Harrow Cross in numbers: who stands where, who asks you for what, what it costs. The words are in text/town.ts, the engine is sim/story.ts. */
import type { FoeKind } from './moves';
import type { StatId } from './items';
import type { MateId } from './mates';
import type { OfficerId } from './duel';
import type { DishId, FishId, MatId, ToolId } from './trades';
import type { LandId, PlaceId } from '../sim/land';
import { ADA, roadX, BARN, MILL } from '../sim/lands/upper';
import { SEATS, KENNEL } from '../sim/lands/wood';
import type { RunnerId } from './happen';

export type FolkId = 'crewe' | 'harm' | 'nell' | 'grete' | 'jost' | 'gerrit' | 'alys' | 'ansel' | 'berta' | 'rolf' | 'peck' | 'clem' | 'sib' | 'edda' | 'tam' | 'ada' | 'lene' | 'ilse' | 'bram' | RunnerId | MateId;
export type QuestId = 'wages' | 'count' | 'hammer' | 'wax' | 'cloth' | 'map' | 'lute' | 'marsh' | 'apples' | 'tags' | 'slate' | 'ledger' | 'reeve' | 'ore' | 'stone' | 'sickle' | 'rod' | 'pan' | 'axle' | 'barn' | 'mill' | 'book' | 'clock' | 'mule' | 'wood' | 'tree' | 'kennels' | 'seats' | 'horn' | 'stack' | 'button' | 'gaffer' | 'ceps';
export const QUEST_IDS: QuestId[] = ['wages', 'count', 'reeve', 'wood', 'apples', 'tags', 'slate', 'ledger', 'hammer', 'cloth', 'wax', 'barn', 'mill', 'book', 'clock', 'mule', 'marsh', 'map', 'lute', 'ore', 'stone', 'axle', 'sickle', 'rod', 'pan', 'tree', 'kennels', 'seats', 'horn', 'stack', 'button', 'gaffer', 'ceps'];

/** what somebody does with their hands. The clips are in poses/town.ts */
export type Doing = 'stand' | 'write' | 'cross' | 'hammer' | 'trunk' | 'fold' | 'grind' | 'point' | 'wait' | 'guard' | 'wipe' | 'sit' | 'lute' | 'drink' | 'sweep' | 'wash' | 'bucket' | 'peg' | 'pick' | 'lean' | 'rest' | 'sew' | 'beans' | 'crouch' | 'knead' | 'knot' | 'tie' | 'perch' | /* only on the way here, see app/road.ts */ 'lead' | 'drive' | 'rouse';
export type Spot = { land: LandId; x: number; z: number; face: number; doing: Doing; /** which way they look when you come, instead of turning round */ still?: boolean; /** this far above the ground. Nobody can talk to them there */ up?: number };
/** where they are. The first spot whose condition holds counts; none = not in town. `after` = a quest that is done, `from` = one that has at least been taken */
export const FOLK: Record<FolkId, { spots: (Spot & { after?: QuestId; pick?: [QuestId, string]; /** only once this has been done */ deed?: string })[]; /** only says a line in passing */ passing?: boolean }> = {
  crewe: { spots: [{ land: 'cross', x: 24.5, z: -8.98, face: -0.12, doing: 'write' }] },
  harm: { spots: [{ land: 'cross', x: 13.3, z: -13.15, face: 0.38, doing: 'hammer', after: 'hammer' }, { land: 'cross', x: 14.9, z: -11.3, face: 0.1, doing: 'cross' }] },
  nell: { spots: [{ land: 'cross', x: -21.7, z: 2.2, face: 0.5, doing: 'fold', after: 'cloth' }, { land: 'cross', x: -4.7, z: -29.9, face: 0.7, doing: 'trunk' }] },
  grete: { spots: [{ land: 'cross', x: -21.85, z: 10.8, face: 0.35, doing: 'grind' }] },
  jost: { spots: [{ land: 'cross', x: 6.95, z: 5.45, face: -0.3, doing: 'point' }] },
  gerrit: { spots: [{ land: 'cross', x: 9.05, z: -2.15, face: -0.16, doing: 'stand' }] },
  alys: { spots: [{ land: 'cross', x: 25.2, z: 12.35, face: 0.3, doing: 'peg', after: 'marsh', pick: ['marsh', 'told'] }, { land: 'cross', x: 25.2, z: 12.35, face: 0.3, doing: 'peg', after: 'marsh', pick: ['marsh', 'work'] }, { land: 'cross', x: 1.7, z: -29.6, face: 2.6, doing: 'wait' }] },
  ansel: { spots: [{ land: 'cross', x: -3.0, z: -32.7, face: 0.5, doing: 'guard' }] },
  berta: { spots: [{ land: 'horse', x: 4.9, z: -3.7, face: 0, doing: 'wipe' }] },
  rolf: { spots: [{ land: 'horse', x: -2.35, z: -3.45, face: 0.75, doing: 'lute', after: 'lute', pick: ['lute', 'rolf'] }, { land: 'horse', x: -2.35, z: -3.45, face: 0.75, doing: 'sit' }] },
  peck: { spots: [{ land: 'horse', x: 5.2, z: 0.96, face: -0.57, doing: 'drink' }] },
  clem: { spots: [{ land: 'cross', x: -5.6, z: 8.9, face: 0.6, doing: 'sweep' }], passing: true },
  sib: { spots: [{ land: 'cross', x: -7.75, z: 20.55, face: 0.1, doing: 'wash' }], passing: true },
  edda: { spots: [{ land: 'cross', x: 12.3, z: 6.6, face: 1.0, doing: 'bucket' }], passing: true },
  tam: { spots: [{ land: 'horse', x: -0.7, z: 0.42, face: 1.77, doing: 'drink' }], passing: true },
  // further up, and those who came down from there
  ada: { spots: [{ land: 'upper', x: ADA[0] + 0.05, z: ADA[1] + 0.06, face: 0.03, doing: 'beans' }] },
  lene: { spots: [{ land: 'cross', x: -15.4, z: 3.6, face: 0.35, doing: 'knead', deed: 'lene' }, { land: 'upper', x: MILL[0] + 1.7, z: MILL[1] + 5.3, face: 0.2, doing: 'wait', deed: 'mill' }] },
  bette: { spots: [{ land: 'cross', x: 18.4, z: -4.6, face: -0.9, doing: 'sweep', deed: 'r:bette' }], passing: true },
  joss: { spots: [{ land: 'cross', x: 19.1, z: -11.2, face: -0.5, doing: 'lean', deed: 'r:joss' }], passing: true },
  hanne: { spots: [{ land: 'cross', x: -18.6, z: 11.2, face: 0.5, doing: 'fold', deed: 'r:hanne' }], passing: true },
  orrin: { spots: [{ land: 'cross', x: 2.6, z: 30.2, face: -0.4, doing: 'guard', deed: 'r:orrin' }], passing: true },
  // until they come along they have something to do in the field. From then on this is their table in the inn, whenever they are not walking next to you
  hob: { spots: [{ land: 'horse', x: -5.62, z: 0.34, face: 0.7, doing: 'rest', after: 'apples' }, { land: 'kingsacre', x: -29.5, z: -4.4, face: -1.97, doing: 'pick' }] },
  maud: { spots: [{ land: 'horse', x: -4.04, z: 0.48, face: -0.87, doing: 'sew', after: 'tags' }, { land: 'kingsacre', x: -25.9, z: -24.9, face: -1.9, doing: 'lean' }] },
  // up the tree until the hounds under it are gone, and then at the foot of it
  perrin: { spots: [{ land: 'horse', x: -6.1, z: -2.6, face: 0.9, doing: 'knot', after: 'tree' }, { land: 'wood', x: 43.3, z: -28.3, face: 0.2, doing: 'tie', deed: 'p:hollow' }, { land: 'wood', x: 43.2, z: -29.36, face: 0.12, doing: 'perch', up: 2.74 }] },
  // two who can't leave their fire
  ilse: { spots: [{ land: 'wood', x: 52.1, z: 33.4, face: 0.5, doing: 'stand' }] },
  bram: { spots: [{ land: 'cross', x: 23.75, z: 0.95, face: -0.35, doing: 'cross', deed: 'rides' }, { land: 'wood', x: 51.2, z: 28.6, face: 1.0, doing: 'cross' }], passing: true },
};
/** how the camera looks at somebody, where the usual way doesn't work. turn = round from the line between you, from = that line itself, far = metres, up = above their eyes */
export const CLOSE: Partial<Record<FolkId | `${FolkId}.${Doing}`, { turn?: number; from?: number; far?: number; up?: number }>> = { gerrit: { far: 2.05, up: -0.36, turn: -0.5 }, nell: { turn: -0.95 }, rolf: { turn: -0.85 }, 'hob.pick': { from: 1.17, turn: 0.35 } };
export const FOLK_IDS = Object.keys(FOLK) as FolkId[];
/** how close you have to be to talk, and how wide somebody is */
/** down from a tree: seconds in the air, how hard they push off, how fast they fall, seconds until they stand */
export const HOP = { /** they look first */ wait: 1.25, air: 0.76, up: 1, g: 12, dur: 1.4 };
export const TALK = { reach: 2.3, r: 0.36, bark: 6.5, /** you step back a little when a conversation begins */ room: 1.85 };
/** whoever sits stays sitting and only turns their head */
export const SEATED: ReadonlySet<Doing> = new Set(['trunk', 'sit', 'lute', 'drink', 'rest', 'sew', 'knot', 'perch']);

/** things that are used on the spot: the board on the square, your box in the inn */
export const SPOTS: { id: 'board' | 'stash'; land: LandId; x: number; z: number; r: number }[] = [{ id: 'board', land: 'cross', x: 5.4, z: -8, r: 1.9 }, { id: 'stash', land: 'horse', x: -6.5, z: 3.4, r: 1.5 }];

// ------------------------------------------------------------------ what people ask of you
export type FindId = 'waybill' | 'hammer' | 'comb' | 'bogbean' | 'bale' | 'lute' | 'hat' | 'tag' | 'pick' | 'sickle' | 'rod' | 'clock' | 'mule' | 'button';
export type Goal =
  | { k: 'talk'; who: FolkId; /** or somebody else who would take it */ or?: FolkId }
  | { k: 'find'; what: FindId; /** the West Fields if nothing is said */ land?: LandId; at: [number, number, number][]; /** only there once this group is down */ from?: string; place: PlaceId }
  | { k: 'packs'; n: number }
  | { k: 'pack'; id: string; place: PlaceId; /** it counts if they have ever been down, not only today */ once?: true }
  | { k: 'places'; of: PlaceId[] }
  | { /** something that is done once and for all, and where */ k: 'deed'; id: string; land: LandId; x: number; z: number; place: PlaceId }
  | { /** the same for several, in any order */ k: 'deeds'; land: LandId; of: [string, number, number][] }
  | { /** have so much of it in the pouch. Whoever asked takes it when you talk to them next */ k: 'gather'; mats: [MatId | 'fish', number][] }
  | { /** win the duel with this officer */ k: 'duel'; id: OfficerId };
export type Pay = { coins?: number; xp: number; /** one thing for your class */ item?: { rare: 2 | 3; kind?: 'weapon' | 'charm' }; /** something hot */ food?: [DishId, number] };
export const QUESTS: Record<QuestId, { who: FolkId; /** the main road through the story */ main?: boolean; after?: QuestId | QuestId[]; /** only once you have put down this many groups together */ along?: [MateId, number]; /** only once this has happened */ deed?: string; goals: Goal[]; pay: Pay }> = {
  wages: { who: 'crewe', main: true, goals: [{ k: 'talk', who: 'crewe' }, { k: 'find', what: 'waybill', at: [[-43.6, 4.6, 0.6]], place: 'orchard' }, { k: 'talk', who: 'crewe' }], pay: { coins: 66, xp: 90 } },
  count: { who: 'crewe', main: true, after: 'wages', goals: [{ k: 'packs', n: 5 }, { k: 'talk', who: 'crewe' }], pay: { coins: 60, xp: 160, item: { rare: 3 } } },
  reeve: { who: 'crewe', main: true, after: 'count', goals: [{ k: 'duel', id: 'reeve' }, { k: 'talk', who: 'crewe' }], pay: { coins: 120, xp: 260 } },
  apples: { who: 'hob', goals: [{ k: 'pack', id: 'orchard', place: 'orchard' }, { k: 'talk', who: 'hob' }], pay: { xp: 40 } },
  tags: { who: 'maud', after: 'apples', goals: [{ k: 'find', what: 'tag', at: [[-33.4, -25.2, 0.4], [-39.8, -26.6, 1.5], [-36.2, -24.4, 2.6]], from: 'candles', place: 'candles' }, { k: 'talk', who: 'maud' }], pay: { xp: 90 } },
  slate: { who: 'hob', after: 'apples', along: ['hob', 3], goals: [{ k: 'talk', who: 'berta' }, { k: 'talk', who: 'hob' }], pay: { xp: 80 } },
  ledger: { who: 'maud', after: 'tags', along: ['maud', 3], goals: [{ k: 'talk', who: 'crewe' }, { k: 'talk', who: 'maud' }], pay: { xp: 80 } },
  hammer: { who: 'harm', goals: [{ k: 'find', what: 'hammer', at: [[36.4, -23.2, 0.8]], from: 'floor', place: 'floor' }, { k: 'talk', who: 'harm' }], pay: { xp: 120 } },
  cloth: { who: 'nell', goals: [{ k: 'find', what: 'bale', at: [[5.2, -39.6, 0.5]], from: 'gate', place: 'gate' }, { k: 'talk', who: 'nell' }], pay: { coins: 24, xp: 110 } },
  wax: { who: 'grete', goals: [{ k: 'find', what: 'comb', at: [[-34.7, 2.5, 0.3], [-45.7, 2.4, 1.2], [-41.6, 11.6, 2.2]], place: 'orchard' }, { k: 'find', what: 'bogbean', at: [[-14.0, 28.0, 0], [-20.4, 24.6, 1], [-18.4, 38.6, 2]], place: 'pond' }, { k: 'talk', who: 'grete' }], pay: { xp: 110 } },
  marsh: { who: 'alys', goals: [{ k: 'find', what: 'hat', at: [[32.6, 11.4, 0.4]], from: 'barley', place: 'barley' }, { k: 'talk', who: 'alys' }], pay: { xp: 110, item: { rare: 2, kind: 'weapon' } } },
  map: { who: 'jost', goals: [{ k: 'places', of: ['gate', 'floor', 'barley', 'orchard', 'pond', 'candles'] }, { k: 'talk', who: 'jost' }], pay: { coins: 40, xp: 100 } },
  lute: { who: 'rolf', goals: [{ k: 'find', what: 'lute', at: [[-40.4, -30.6, 0.9]], place: 'candles' }, { k: 'talk', who: 'rolf', or: 'berta' }], pay: { xp: 90 } },
  // what changes the duel. Crewe only mentions it, and nobody has to come back and tell him
  barn: { who: 'crewe', after: 'count', goals: [{ k: 'pack', id: 'tithe', place: 'tithe', once: true }, { k: 'deed', id: 'barn', land: 'upper', x: BARN[0], z: BARN[1] + 5.9, place: 'tithe' }], pay: { xp: 170 } },
  mill: { who: 'crewe', after: 'count', goals: [{ k: 'pack', id: 'mill', place: 'mill', once: true }, { k: 'deed', id: 'mill', land: 'upper', x: MILL[0], z: MILL[1] + 4.3, place: 'mill' }], pay: { xp: 170 } },
  book: { who: 'crewe', after: 'count', goals: [{ k: 'deed', id: 'wheel', land: 'vault', x: 22.9, z: 7.4, place: 'store' }, { k: 'deed', id: 'book', land: 'vault', x: -0.2, z: -22.2, place: 'desk' }, { k: 'talk', who: 'crewe' }], pay: { coins: 40, xp: 200 } },
  clock: { who: 'ada', deed: 'gate', goals: [{ k: 'find', what: 'clock', land: 'upper', at: [[29.9, 21.2, 0.4]], place: 'tithe' }, { k: 'talk', who: 'ada' }], pay: { coins: 12, xp: 150, item: { rare: 2, kind: 'charm' } } },
  mule: { who: 'hob', deed: 'gate', after: ['apples', 'wages'], goals: [{ k: 'find', what: 'mule', land: 'upper', at: [[-44.6, 5.6, 1.2]], from: 'poppies', place: 'poppies' }, { k: 'talk', who: 'hob' }], pay: { xp: 150 } },
  // ---- Hartwood
  wood: { who: 'crewe', main: true, after: 'reeve', goals: [{ k: 'deed', id: 'perrin', land: 'wood', x: 43.3, z: -28.3, place: 'hollow' }, { k: 'duel', id: 'huntmaster' }, { k: 'talk', who: 'crewe' }], pay: { coins: 144, xp: 520 } },
  tree: { who: 'perrin', goals: [{ k: 'pack', id: 'hollow', place: 'hollow', once: true }, { k: 'talk', who: 'perrin' }], pay: { xp: 180 } },
  kennels: { who: 'perrin', after: 'tree', goals: [{ k: 'pack', id: 'kennels', place: 'kennels', once: true }, { k: 'deed', id: 'kennels', land: 'wood', x: KENNEL[0], z: KENNEL[1], place: 'kennels' }], pay: { xp: 320 } },
  seats: { who: 'perrin', after: 'tree', goals: [{ k: 'deeds', land: 'wood', of: SEATS.map(([x, z], i): [string, number, number] => [`seat${i + 1}`, x, z]) }], pay: { xp: 260 } },
  horn: { who: 'perrin', after: 'tree', goals: [{ k: 'pack', id: 'thrale', place: 'round', once: true }, { k: 'deed', id: 'horn', land: 'sett', x: -5.6, z: -24.9, place: 'round' }, { k: 'talk', who: 'perrin' }], pay: { xp: 360, item: { rare: 2, kind: 'charm' } } },
  stack: { who: 'ilse', after: 'axle', goals: [{ k: 'gather', mats: [['oak', 4]] }, { k: 'talk', who: 'ilse' }], pay: { coins: 30, xp: 240, item: { rare: 3, kind: 'weapon' } } },
  button: { who: 'ilse', after: 'stack', goals: [{ k: 'find', what: 'button', land: 'wood', at: [[26.9, -55.5, 0.2]], place: 'pits' }, { k: 'talk', who: 'ilse' }], pay: { xp: 240 } },
  gaffer: { who: 'berta', deed: 'west', goals: [{ k: 'pack', id: 'gaffer', place: 'wallow' }, { k: 'talk', who: 'berta' }], pay: { coins: 60, xp: 300, food: ['roast', 2] } },
  ceps: { who: 'grete', deed: 'west', after: 'sickle', goals: [{ k: 'gather', mats: [['cep', 4]] }, { k: 'talk', who: 'grete' }], pay: { coins: 24, xp: 240, food: ['stew', 1] } },
  // the four trades: a tool, and somebody who has a use for what it brings in
  ore: { who: 'harm', after: 'hammer', goals: [{ k: 'find', what: 'pick', at: [[12.7, -8.9, 0.5]], place: 'floor' }, { k: 'gather', mats: [['iron', 5]] }, { k: 'talk', who: 'harm' }], pay: { coins: 20, xp: 120 } },
  stone: { who: 'peck', after: 'ore', goals: [{ k: 'gather', mats: [['peridot', 1]] }, { k: 'talk', who: 'peck' }], pay: { coins: 40, xp: 120 } },
  axle: { who: 'hob', after: 'apples', goals: [{ k: 'gather', mats: [['ash', 4]] }, { k: 'talk', who: 'hob' }], pay: { coins: 10, xp: 90 } },
  sickle: { who: 'grete', after: 'wax', goals: [{ k: 'find', what: 'sickle', at: [[22.9, 6.6, 0.9]], place: 'barley' }, { k: 'gather', mats: [['sorrel', 5]] }, { k: 'talk', who: 'grete' }], pay: { coins: 20, xp: 100 } },
  rod: { who: 'ansel', goals: [{ k: 'find', what: 'rod', at: [[-15.7, 31.62, 1.2]], place: 'pond' }, { k: 'gather', mats: [['fish', 3]] }, { k: 'talk', who: 'ansel' }], pay: { coins: 20, xp: 100 } },
  pan: { who: 'berta', after: ['rod', 'sickle'], goals: [{ k: 'gather', mats: [['gudgeon', 2], ['sorrel', 1]] }, { k: 'talk', who: 'berta' }], pay: { xp: 90, food: ['gudgeons', 2] } },
};
/** whose tool is yours from which goal of which quest on */
export const TOOLS: Record<ToolId, [QuestId, number]> = { pick: ['ore', 1], axe: ['axle', 0], sickle: ['sickle', 1], rod: ['rod', 1] };
/** the cheapest ones go first when somebody just wants a fish */
export const ANY_FISH: FishId[] = ['gudgeon', 'perch', 'tench', 'eel', 'pike'];
/** the way to an officer: a place in the open country where you go through, and where you stand when you come back */
export const LAIRS: Record<OfficerId, { land: LandId; to: LandId; x: number; z: number; r: number; back: [number, number, number] }> = { reeve: { land: 'upper', to: 'acre', x: roadX(-47), z: -47, r: 2.8, back: [roadX(-44.6), -44.6, 0] }, huntmaster: { land: 'wood', to: 'stand', x: -76, z: -52, r: 2.8, back: [-75, -46.5, 0] } };
/** what a finished quest does for good. Grete's draught heals more, Jost marks the chests, Rolf's whistle is a charm of its own */
export const DRAUGHT = 15;
/** what the first evening with each of them leaves behind: what you find gets better, your flasks do */
/** what changes the duel, in the order it is told */
export type FieldWork = 'barn' | 'mill' | 'book' | 'kennels' | 'horn' | 'seats';
export const FIELDWORK: Record<OfficerId, readonly FieldWork[]> = { reeve: ['barn', 'mill', 'book'], huntmaster: ['kennels', 'horn', 'seats'] };
/** what has to have happened for it to count */
const TAKES: Partial<Record<FieldWork, string[]>> = { seats: ['seat1', 'seat2', 'seat3'] };
export const prepared = (deeds: ReadonlySet<string>, w: FieldWork) => (TAKES[w] ?? [w]).every((k) => deeds.has(k));
/** the mule carries this much more for you */
export const MULE = 6;
export const THANKS = { paid: 8, ill: 6, slate: 60 };

// ------------------------------------------------------------------ the board: three small jobs, new every day
export type Job = { k: 'kind'; kind: FoeKind; n: number } | { k: 'chests'; n: number } | { k: 'pack'; id: string; place: PlaceId } | { k: 'elite' };
export const JOBS: { job: Job; coins: number; xp: number; /** only hangs there once this has been done */ deed?: string }[] = [
  { job: { k: 'kind', kind: 'harvester', n: 8 }, coins: 18, xp: 40 }, { job: { k: 'kind', kind: 'levy', n: 5 }, coins: 20, xp: 45 }, { job: { k: 'kind', kind: 'birdscarer', n: 2 }, coins: 18, xp: 40 }, { job: { k: 'chests', n: 3 }, coins: 15, xp: 35 },
  { job: { k: 'pack', id: 'sixpenny', place: 'sixpenny' }, coins: 26, xp: 70, deed: 'gate' }, { job: { k: 'pack', id: 'marl', place: 'marl' }, coins: 26, xp: 70, deed: 'gate' }, { job: { k: 'pack', id: 'chapel', place: 'chapel' }, coins: 28, xp: 75, deed: 'gate' },
  { job: { k: 'pack', id: 'pond', place: 'pond' }, coins: 18, xp: 40 }, { job: { k: 'pack', id: 'candles', place: 'candles' }, coins: 22, xp: 50 }, { job: { k: 'pack', id: 'gate', place: 'gate' }, coins: 22, xp: 50 }, { job: { k: 'pack', id: 'orchard', place: 'orchard' }, coins: 20, xp: 45 }, { job: { k: 'elite' }, coins: 34, xp: 70 },
  { job: { k: 'kind', kind: 'hound', n: 8 }, coins: 36, xp: 150, deed: 'west' }, { job: { k: 'kind', kind: 'beater', n: 3 }, coins: 36, xp: 150, deed: 'west' }, { job: { k: 'kind', kind: 'boar', n: 2 }, coins: 38, xp: 160, deed: 'west' }, { job: { k: 'pack', id: 'pits', place: 'pits' }, coins: 44, xp: 190, deed: 'west' }, { job: { k: 'pack', id: 'kingoak', place: 'kingoak' }, coins: 44, xp: 190, deed: 'west' }, { job: { k: 'pack', id: 'settmouth', place: 'settmouth' }, coins: 46, xp: 200, deed: 'west' },
];
/** each round pays a little more, as everything else does, up to so many rounds */
export const JOB_GROW = 0.2, JOB_TOP = 4;

// ------------------------------------------------------------------ The Spare Horse
export type MealId = 'soup' | 'beef' | 'tart' | 'loaf';
/** one at a time, until the day is over. per = more for each level you have */
export const MEALS: Record<MealId, { cost: number; gives: [StatId, number, number]; /** only once this has been done */ deed?: string }> = { soup: { cost: 8, gives: ['vit', 14, 3] }, beef: { cost: 10, gives: ['critd', 22, 0] }, tart: { cost: 12, gives: ['find', 22, 0] }, loaf: { cost: 11, gives: ['cool', 9, 0], deed: 'mill' } };
export const BED = 4, DYE = 12;

// ------------------------------------------------------------------ Harm's forge
/** what Harm changes and takes apart. Tempering and setting stones are in trades.ts. scrap = what a piece of each rarity leaves behind */
export const FORGE = { scrap: [1, 2, 4, 9, 22], turnScrap: 4, turnCoins: 1.6, turnGrow: 0.45, turns: 2 };
/** traders. goods = how many things, best = the rarity of the first one, price = times what they would pay you */
export const TRADERS = { hob: { goods: 4, sacks: true }, gerrit: { goods: 6, sacks: false } } as const;
export type TraderId = keyof typeof TRADERS;
