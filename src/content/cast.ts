/** Who wears what in Harrow Cross. People share the hero's bodies, faces and hair; the clothes are their own (tools/assets/townsfolk.py). */
import { HUES, SKINS } from './look';
import type { MateId } from './mates';
import type { FolkId } from './town';
/** everybody who only lives here. Whoever comes along with you is dressed like you, from what they really wear (content/mates.ts) */
export type TownId = Exclude<FolkId, MateId>;

export type Cast = { body: 'm' | 'f'; /** the model of their clothes */ clothes: string; /** parts of it they do without */ leave?: string[]; /** the main cloth in another colour: from, to */ dye?: [string, string]; face: string; hair?: [string, string]; beard?: [string, string]; skin: string; /** metres of padding */ girth?: number; /** a little taller or shorter than the rest */ tall?: number; /** half the width of a thigh in its trousers, so that aprons stay in front of it */ thigh?: number };
const [PALE, FAIR, TAN, BROWN] = SKINS as [string, string, string, string], [BLACK, DARK, MID, SAND, , RED, GREY, WHITE] = HUES as string[] as [string, string, string, string, string, string, string, string];
/** he walks in front of Hob's mule. Nobody meets him later, so he isn't in the list */
export const DUNSTAN: () => Cast = () => ({ body: 'm', clothes: 'folk_hand', dye: ['#7d8a5a', '#8a6a48'], face: 'm_face5', hair: ['hair3', WHITE], beard: ['beard3', GREY], skin: TAN, girth: 0.004, tall: 0.97 });
export const CAST: Record<TownId, Cast> = {
  crewe: { body: 'm', clothes: 'folk_crewe', face: 'm_face4', skin: PALE, girth: -0.003, tall: 1.02 }, harm: { body: 'm', clothes: 'folk_harm', face: 'm_face3', beard: ['beard1', GREY], skin: TAN, girth: 0.008, tall: 1.03, thigh: 0.15 },
  nell: { body: 'f', clothes: 'folk_nell', face: 'f_face2', hair: ['f_hair', DARK], skin: FAIR }, grete: { body: 'f', clothes: 'folk_grete', face: 'f_face3', skin: FAIR, tall: 0.95 },
  jost: { body: 'm', clothes: 'folk_jost', face: 'm_face2', beard: ['beard3', MID], skin: TAN, tall: 0.99 }, gerrit: { body: 'm', clothes: 'folk_gerrit', face: 'm_face5', beard: ['beard1', RED], skin: PALE, girth: 0.004 },
  alys: { body: 'f', clothes: 'folk_alys', face: 'f_face0', hair: ['hair4', SAND], skin: FAIR, tall: 1.01 }, ansel: { body: 'm', clothes: 'folk_ansel', face: 'm_face0', skin: BROWN, tall: 1.04 },
  berta: { body: 'f', clothes: 'folk_berta', face: 'f_face4', skin: FAIR, girth: 0.008, tall: 1.02 }, rolf: { body: 'm', clothes: 'folk_rolf', face: 'm_face1', hair: ['hair6', BLACK], skin: BROWN, girth: -0.004, tall: 0.98 },
  peck: { body: 'f', clothes: 'folk_peck', face: 'f_face1', hair: ['hair8', GREY], skin: FAIR, tall: 0.98, thigh: 0.145 },
  clem: { body: 'm', clothes: 'folk_hand', face: 'm_face5', hair: ['hair2', RED], skin: PALE, tall: 0.97 }, sib: { body: 'f', clothes: 'folk_berta', leave: ['extra'], dye: ['#9c4a2c', '#4f7487'], face: 'f_face1', skin: TAN, thigh: 0.14 },
  edda: { body: 'f', clothes: 'folk_alys', dye: ['#6f93b4', '#8b5a7a'], face: 'f_face2', hair: ['f_hair', RED], skin: PALE, tall: 0.96 }, tam: { body: 'm', clothes: 'folk_hand', dye: ['#7d8a5a', '#54657e'], face: 'm_face3', hair: ['hair6', WHITE], beard: ['beard2', WHITE], skin: TAN, girth: 0.006 },
  // the Upper Fields, and whoever got away from there
  ada: { body: 'f', clothes: 'folk_grete', dye: ['#64764a', '#6d5a78'], face: 'f_face1', skin: FAIR, tall: 0.93 }, lene: { body: 'f', clothes: 'folk_berta', leave: ['extra'], dye: ['#9c4a2c', '#8a9466'], face: 'f_face0', hair: ['f_hair', SAND], skin: PALE, tall: 0.99, thigh: 0.14 },
  bette: { body: 'f', clothes: 'folk_alys', dye: ['#6f93b4', '#a08a4a'], face: 'f_face4', hair: ['hair4', MID], skin: TAN, tall: 0.98 }, joss: { body: 'm', clothes: 'folk_hand', dye: ['#7d8a5a', '#9a6a3e'], face: 'm_face4', hair: ['hair3', DARK], skin: FAIR, tall: 1.01 },
  hanne: { body: 'f', clothes: 'folk_peck', leave: ['apron'], dye: ['#7f8f98', '#94584a'], face: 'f_face3', hair: ['f_hair', BLACK], skin: BROWN, tall: 1.0, thigh: 0.145 }, orrin: { body: 'm', clothes: 'folk_hand', dye: ['#7d8a5a', '#4c5a48'], face: 'm_face2', hair: ['hair2', GREY], beard: ['beard1', GREY], skin: TAN, girth: 0.008, tall: 1.03 },
  // two who are black to the elbows, and one of them is always asleep
  ilse: { body: 'f', clothes: 'folk_berta', leave: ['extra'], dye: ['#9c4a2c', '#5b5148'], face: 'f_face4', hair: ['f_hair', GREY], skin: TAN, tall: 0.97, thigh: 0.14 }, bram: { body: 'm', clothes: 'folk_harm', leave: ['extra'], face: 'm_face2', beard: ['beard2', DARK], skin: TAN, girth: 0.002, tall: 0.99, thigh: 0.15 },
};
