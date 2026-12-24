/** Assembles a body: skeleton, cloth and moves for each kind of person. */
import { HARVESTER, LEVY, WARDEN } from '../content/bodies';
import { Actor, type MoveSet } from './actor';
import { Cloth } from './cloth';
import { Skeleton, type Hold, type RigDef } from './rig';

export type Kind = 'warden' | 'harvester' | 'levy';
const KIND: Record<Kind, { set: MoveSet; hold: Hold }> = {
  warden: { set: WARDEN, hold: { edge: [-0.573, -0.819, 0], tip: 1, shield: true } }, harvester: { set: HARVESTER, hold: { edge: [0, -1, 0], tip: 1.2, shield: false } }, levy: { set: LEVY, hold: { edge: [0, 1, 0], tip: 1.5, shield: false } },
};
export function makeActor(kind: Kind, rig: RigDef, seed = 0) {
  const k = KIND[kind], sk = new Skeleton(rig, k.hold), legs: [string, string, number][] = [['thighL', 'shinL', 0.115], ['thighR', 'shinR', 0.115], ['shinL', 'footL', 0.09], ['shinR', 'footR', 0.09]];
  const cloth = [new Cloth(sk, 'skirt', 8, 3, 'pelvis', { stiff: kind === 'warden' ? 0.1 : 0.06, drag: 1.6, gravity: 11, closed: true }, legs)];
  if (kind === 'warden') { cloth.push(new Cloth(sk, 'cloak', 5, 5, 'chest', { stiff: 0.012, drag: 1.9, gravity: 9.5, closed: false }, [['chest', 'spine2', 0.2], ['spine2', 'pelvis', 0.205], ['armL', 'foreL', 0.1], ['armR', 'foreR', 0.1], ...legs])); cloth.push(new Cloth(sk, 'crest', 1, 3, 'head', { stiff: 0.2, drag: 2.4, gravity: 5, closed: false }, [['head', 'head', 0.15]])); }
  return new Actor(sk, k.set, cloth, seed);
}
