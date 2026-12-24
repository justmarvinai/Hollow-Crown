/** Assembles a body: skeleton, cloth and moves for each kind of person. */
import type { Cls } from '../content/look';
import type { FoeKind } from '../content/moves';
import { CANTOR } from '../content/poses/cantor';
import { BINDER, BIRDSCARER, HARVESTER, LEVY, THRESHER } from '../content/poses/foes';
import { REAVER } from '../content/poses/reaver';
import { WARDEN } from '../content/poses/warden';
import { Actor, type MoveSet } from './actor';
import { Cloth } from './cloth';
import { Skeleton, type Hold, type RigDef } from './rig';

export type Kind = Cls | FoeKind;
const E: [number, number, number] = [-0.573, -0.819, 0];
const KIND: Record<Kind, { set: MoveSet; hold: Hold }> = {
  warden: { set: WARDEN, hold: { edge: E, tip: 1.08, shield: true } }, cantor: { set: CANTOR, hold: { edge: E, tip: 1.2, shield: false } }, reaver: { set: REAVER, hold: { edge: E, tip: 0.6, shield: false, edge2: [0.573, -0.819, 0] } },
  harvester: { set: HARVESTER, hold: { edge: [0, -1, 0], tip: 1.2, shield: false } }, levy: { set: LEVY, hold: { edge: [0, 1, 0], tip: 1.5, shield: false } }, birdscarer: { set: BIRDSCARER, hold: { edge: [0, -1, 0], tip: 0.5, shield: false } }, binder: { set: BINDER, hold: { edge: [0, 1, 0], tip: 0.4, shield: false } }, thresher: { set: THRESHER, hold: { edge: [0, -1, 0], tip: 1.1, shield: false } },
};
export const isHero = (k: Kind): k is Cls => k === 'warden' || k === 'cantor' || k === 'reaver';
export function makeActor(kind: Kind, rig: RigDef, seed = 0, size = 1) {
  const k = KIND[kind], hero = isHero(kind), big = kind === 'thresher' ? 1.3 : 1, sk = new Skeleton(rig, k.hold, size), long = kind === 'cantor' || kind === 'binder' ? 1.28 : 1, legs: [string, string, number][] = [['thighL', 'shinL', 0.115 * big * long], ['thighR', 'shinR', 0.115 * big * long], ['shinL', 'footL', 0.09 * big * long], ['shinR', 'footR', 0.09 * big * long]], cloth: Cloth[] = [];
  if (rig.index.skirt0_0 !== undefined) cloth.push(new Cloth(sk, 'skirt', 8, 3, 'pelvis', { stiff: hero ? 0.09 : 0.06, drag: 1.6, gravity: 11, closed: true }, legs));
  if (rig.index.cloak0_0 !== undefined) cloth.push(new Cloth(sk, 'cloak', 5, 5, 'chest', { stiff: 0.012, drag: 1.8, gravity: 9.5, closed: false }, [['head', 'head', 0.17], ['chest', 'spine2', 0.2], ['spine2', 'pelvis', 0.205], ['armL', 'foreL', 0.1], ['armR', 'foreR', 0.1], ...legs]));
  if (rig.index.tail0 !== undefined) cloth.push(new Cloth(sk, 'tail', 1, 3, 'head', { stiff: 0.05, drag: 1.6, gravity: 10, closed: false }, [['head', 'head', 0.13], ['neck', 'chest', 0.13]]));
  if (rig.index.flail0 !== undefined) cloth.push(new Cloth(sk, 'flail', 1, 3, 'gripR', { stiff: 0.004, drag: 0.5, gravity: 12, closed: false }, []));
  return new Actor(sk, k.set, cloth, seed);
}
