/** The rose windows: 45 panes per class, three lights of fifteen. No pane is only a number; what each one does is in sim/panes.ts, its words are in text/skills.ts */
import type { AbilityId } from './abilities';
import type { Cls } from './look';

type P<T extends string> = [T, v?: number, w?: number];
/** a light: five rings from the centre outwards. A pair shares one pane, you have one or the other. The last pane of the last ring is the keystone */
type Light = { id: string; rings: [[P<string>, P<string>, P<string>], [AbilityId, P<string>, P<string>, P<string>], [AbilityId, P<string>, P<string>, P<string>], [AbilityId, P<string>, P<string>, P<string>], [P<string>, P<string>, P<string>]] };
const WINDOW: Record<Cls, [Light, Light, Light]> = {
  warden: [
    { id: 'gatehouse', rings: [
      [['early', 0.26], ['shoulders', 40], ['iron', 0.05, 5]], ['rush', ['downhill', 1.6, 8], ['doorstep', 1.4], ['sender', 60]], ['lowwall', ['wallback', 60], ['longwall', 1.2], ['brick', 0.25]], ['gate', ['topple', 60, 3.6], ['toll', 5, 0.25], ['landing', 0.4]], [['orders', 7, 0.8], ['splinters', 22], ['keep', 60]]] },
    { id: 'banner', rings: [
      [['breakfast', 0.02], ['deep', 140], ['face', 30]], ['banner', ['mud', 0.4], ['kitchen', 0.018], ['shoulder', 0.05, 5]], ['dare', ['loud', 4], ['comeon', 0.25], ['beer', 40]], ['oath', ['small', 0.35], ['interest', 0.4], ['wind', 60, 45]], [['paid', 0.05], ['weather', 1.5], ['firstin', 0.4]]] },
    { id: 'hammer', rings: [
      [['skittles', 24], ['back', 0.7], ['rude', 1.25]], ['hook', ['three', 3], ['sethook', 0.4, 5], ['walls', 2]], ['judgement', ['crack', 7.5, 55], ['mercy', 0.05], ['count', 9]], ['last', ['overtime', 1.2], ['redface', 0.35], ['nothing', 0.15, 80]], [['through', 5.5, 32], ['short', 0.25], ['onegood', 0.6, 30]]] },
  ],
  cantor: [
    { id: 'verse', rings: [
      [['drift', 1.7, 6], ['breath', 2], ['feet', 1]], ['refrain', ['heart', 4], ['sweet', 0.025], ['threads', 9]], ['round', ['canon', 2], ['whole', 1, 5], ['topnote', 0.8]], ['choir', ['mass', 1], ['voices', 1.5, 0.008], ['room', 1.22]], [['oncemore', 1.2], ['lastword', 1], ['choirs', 3, 0.06]]] },
    { id: 'hush', rings: [
      [['heavyair', 0.3, 2.2], ['arms', 3.2, 7], ['quiet', 0.18]], ['knell', ['second', 0.9], ['cracked', 0.25], ['excuse', 1.5]], ['lullaby', ['verse2', 5], ['dreams', 0.06], ['staydown', 1.1]], ['discord', ['sour', 2], ['lastarg', 45], ['mouths', 0.15]], [['row', 0.25, 5.5], ['hangs', 0.25, 2.4], ['nobody', 1.5]]] },
    { id: 'breath', rings: [
      [['milk', 1.3], ['wrapped', 0.2], ['throat', 4]], ['bright', ['two', 2], ['hanging', 1], ['goodfor', 1.2]], ['under', ['wide', 1.9, 5], ['undersong', 0.45], ['unhurried', 0.15, 0.8]], ['requiem', ['restthem', 2], ['candle', 30], ['give', 0.015]], [['fresh', 0.06], ['clear', 1.35], ['singoff', 0.9]]] },
  ],
  reaver: [
    { id: 'fox', rings: [
      [['elbows', 55], ['light', 18], ['follow', 1]], ['cut', ['fourth', 1], ['clean', 2], ['mist', 0.5, 0.7]], ['feint', ['stepin', 1.5], ['change', 1.3], ['fingers', 0.35]], ['flense', ['both', 2], ['hang', 1], ['behind', 1.9]], [['wasp', 45], ['pace', 0.25, 90], ['still', 2, 0.5]]] },
    { id: 'harvest', rings: [
      [['more', 130], ['steady', 0.45], ['rows', 1.12]], ['pull', ['arms2', 9.2], ['twice2', 0.7], ['merrier', 0.05, 5]], ['harvest', ['evening', 2], ['bread', 0.012], ['down', 14]], ['swing', ['roundagain', 0.6], ['go', 11, 60], ['lungs', 0.5]], [['chaff', 28, 2.4], ['full', 95], ['home', 2]]] },
    { id: 'hunter', rings: [
      [['alone', 0.2, 4], ['intro', 1], ['ripe', 0.18, 0.35]], ['blood', ['cheap', 0.07], ['boil', 65, 4], ['eye', 9]], ['trophy', ['next', 9], ['price', 0.25], ['place', 0.03, 8]], ['headsman', ['sun', 12.5, 2.8], ['necks', 0.9, 0.4], ['appetite', 0.05]], [['deepcut', 0.5], ['excuses', 0.3], ['nothing2', 0.45, 0.8]]] },
  ],
  harrier: [
    { id: 'feather', rings: [
      [['spare', 1], ['onfoot', 1.35], ['wind2', 1.3]], ['weather', ['setin', 1.7], ['follows', 2.4], ['boot', 5, 1]], ['ground', ['parting', 1], ['twosteps', 3], ['nobodyhome', 25]], ['quiver', ['borrowed', 1], ['hedgehog', 4], ['thoughts', 1]], [['moving', 0.2], ['eighth', 8], ['pairs', 0.62, 0.5]]] },
    { id: 'eye2', rings: [
      [['patience', 0.42], ['breathin', 0.72], ['longsight', 0.04, 0.32]], ['nail', ['tent', 2, 0.25], ['onastring', 1], ['cold', 8]], ['yard', ['barn', 0.2, 1], ['keep2', 0.5], ['sitting', 0.3]], ['hawk', ['twohawks', 2], ['glove', 1.5], ['tidy', 0.25]], [['steadyhand', 1], ['onebreath', 22, 0.7], ['onearrow', 0.8, 0.3]]] },
    { id: 'thorn', rings: [
      [['nettles', 0.4, 2], ['headstart', 0.25, 1.6], ['snag', 0.3, 2]], ['wire', ['barbs', 40], ['knots', 3, 2], ['elbowroom', 0.2, 3.5]], ['lime', ['dust', 1.4], ['cantsee', 0.7], ['quilted', 0.35]], ['strawman', ['stuffing', 4], ['pins', 28], ['trip', 6, 1.4]], [['cornered', 0.35], ['wastenot', 0.04], ['keeper', 2, 0.25]]] },
  ],
};
export type Ring = 1 | 2 | 3 | 4 | 5;
/** up = the ability this pane changes, twin = the other half of the pair */
export type NodeDef = { id: string; cls: Cls; light: 0 | 1 | 2; ring: Ring; /** place in its ring, 0 to 2 */ at: number; v: number; w: number; up?: AbilityId; twin?: string; key?: boolean; cost: number };
const COST = [1, 1, 1, 2, 2], KEYSTONE = 3;
export const NODES: Record<string, NodeDef> = {};
export const LIGHTS = Object.fromEntries(Object.entries(WINDOW).map(([c, L]) => [c, L.map((l) => l.id)])) as Record<Cls, [string, string, string]>;
for (const [cls, L] of Object.entries(WINDOW) as [Cls, Light[]][]) L.forEach((l, light) => l.rings.forEach((R, n) => { const up = typeof R[0] === 'string' ? (R[0] as AbilityId) : undefined, list = (up ? R.slice(1) : R) as P<string>[]; list.forEach(([id, v = 0, w = 0], at) => { NODES[id] = { id, cls, light: light as 0, ring: (n + 1) as Ring, at, v, w, cost: COST[n]!, ...(up && at < 2 ? { up, twin: list[1 - at]![0] } : {}), ...(n === 4 && at === 2 ? { key: true, cost: KEYSTONE } : {}) }; }); }));
export const nodesOf = (cls: Cls) => Object.values(NODES).filter((n) => n.cls === cls);
/** points you must have spent in a light before its ring opens */
export const OPENS = [0, 2, 4, 6, 10];

// ------------------------------------------------------------------ levels
export const LEVELS = { cap: 40, /** what every level adds */ main: 2, vit: 3, /** experience to the next level: a + b * level + c * level² */ need: [-80, 130, 0] as const };
export const need = (lvl: number) => (lvl >= LEVELS.cap ? Infinity : LEVELS.need[0] + LEVELS.need[1] * lvl + LEVELS.need[2] * lvl * lvl);
/** what somebody is worth at level 1, and how much more each level of theirs adds. People far below you teach you little */
export const XP: Record<string, number> = { harvester: 10, levy: 14, birdscarer: 12, binder: 22, sackman: 20, scarecrow: 18, beetle: 4, thresher: 130, beadle: 150, miller: 170, queen: 200, hound: 7, boar: 20, stag: 24, beater: 14, poacher: 15, berner: 150, gaffer: 170, twelve: 170, thrale: 170, named: 70 }, XP_LEVEL = 0.1;
export const lesson = (kind: string, foe: number, you: number) => Math.round((XP[kind] ?? 0) * (1 + XP_LEVEL * (foe - 1)) * Math.min(1, Math.max(0.1, 1 - 0.18 * Math.max(0, you - foe - 3))));
/** pence to take every pane out again: per point, and what your level adds */
export const WASH = { point: 3, level: 0.12 };
export const washCost = (spent: number, lvl: number) => Math.round(spent * WASH.point * (1 + WASH.level * (lvl - 1)));
