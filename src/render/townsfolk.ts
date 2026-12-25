/** The people of the town, put together from the hero's bodies and heads, clothes of their own and whatever they hold. Fetched with the town, not before. */
import * as THREE from 'three/webgpu';
import type { RigDef } from '../anim/rig';
import { CAST, type Cast, type TownId } from '../content/cast';
import { jobOf, type Job } from '../content/poses/town';
import type { Doing } from '../content/town';
import type { Wardrobe } from './heroes';
import { Crowd, fitOf } from './crowd';
import { makeTint, type Tint } from './shade';

/** what shows of the skin; the rest is under cloth */
const BARE = new Set(['neck', 'chest', 'fore', 'wrist', 'palm', 'finger']);
/** how a model hangs on somebody: hair in one piece sits on the head, longer hair brings its own joints */
const seated = (n: string) => (/^(hair4|[mf]_hair)$/.test(n) ? undefined : 'head');
export type Dressed = { crowd: Crowd; job: Job; cast: Cast; rig: RigDef; /** somebody who also comes along: weapons away and work in hand, or the other way round */ home?: (on: boolean) => void };
/** the models somebody is made of, and the files those are kept in */
export const pathsOf = (names: string[]) => names.flatMap((n) => [`people/${n}.bin`, ...'cnm'].map((c, i) => (i ? `people/${n}_${c}.avif` : c)));
export const files = (c: Cast) => [`${c.body}_body`, c.clothes, c.face, ...(c.hair ? [c.hair[0]] : []), ...(c.beard ? [c.beard[0]] : [])];

export class Townsfolk {
  private all = new Map<string, Promise<Dressed>>();
  constructor(private w: Wardrobe, private scene: THREE.Object3D) {}
  /** everything these people are made of */
  static files(who: TownId[]) { return [...new Set(['folk_tools', ...who.flatMap((w) => files(CAST[w]))])]; }
  /** one person at one job, ready to be drawn. Asking twice gives the same one */
  dress(who: TownId, doing: Doing): Promise<Dressed> { const id = `${who}.${doing}`; let d = this.all.get(id); if (!d) { d = this.make(CAST[who], doing); d.catch(() => this.all.delete(id)); this.all.set(id, d); } return d; }
  /** somebody who belongs to no town */
  guest(id: string, c: Cast, doing: Doing): Promise<Dressed> { const k = `${id}.${doing}`; let d = this.all.get(k); if (!d) { d = this.make(c, doing); d.catch(() => this.all.delete(k)); this.all.set(k, d); } return d; }
  private async make(c: Cast, doing: Doing): Promise<Dressed> {
    const job = jobOf(doing, c.body), names = files(c), [M, tools] = await Promise.all([Promise.all(names.map((n) => this.w.model(n))), job.held.length ? this.w.model('folk_tools') : null]), base = M[0]!, crowd = new Crowd(this.w.sh, base.rig, 1, [], fitOf(base)), brow = c.hair?.[1] ?? c.beard?.[1] ?? '#3a2620';
    const paint = (t: Tint, dye: string | null) => { if (dye) t.dyeTo.value.set(dye); t.skinTo.value.set(c.skin); return t; };
    M.forEach((m, i) => {
      const meta = m.pack.meta, n = names[i]!, skin = `#${meta.skin ?? 'c99272'}`, hair = `#${meta.hair ?? '6b4a30'}`; let mesh: THREE.Mesh;
      if (i === 0) { const t = paint(makeTint(false, hair, skin), null); t.soft = true; t.girth.value = c.girth ?? 0; mesh = crowd.add(m, undefined, t); crowd.parts(mesh, m, (r) => BARE.has(r)); }
      else if (i === 1) { const t = paint(makeTint(!!c.dye, c.dye?.[0] ?? '#808080', skin), c.dye?.[1] ?? null); t.girth.value = c.girth ?? 0; mesh = crowd.add(m, undefined, t); if (meta.regions && c.leave) crowd.parts(mesh, m, (r) => !c.leave!.includes(r)); }
      else if (i === 2) { const t = paint(makeTint(true, hair, skin), brow); t.most.value = 1.5; mesh = crowd.add(m, undefined, t); }
      else mesh = crowd.add(m, seated(n), paint(makeTint(true, hair, skin), n === c.hair?.[0] ? c.hair[1] : c.beard![1]), undefined, 'hair');
      this.scene.add(mesh);
    });
    for (const h of job.held) { const mesh = crowd.add(tools!, h.bone, null, h.at ? { ry: 0, t: h.at } : undefined, 'held'); crowd.parts(mesh, tools!, (r) => r === h.tool); this.scene.add(mesh); }
    crowd.flush(0); return { crowd, job, cast: c, rig: base.rig };
  }
}
