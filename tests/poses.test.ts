/** Every move has a picture, the picture hits when the rules say so, and no limb ever jumps. */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { View } from '../src/anim/actor';
import { gripOf, makeActor, setOf, withFlail } from '../src/anim/people';
import type { RigDef } from '../src/anim/rig';
import { ABILITIES } from '../src/content/abilities';
import { ARM_OF, ARMS, type ArmId } from '../src/content/arms';
import type { Cls } from '../src/content/look';
import { MOVES } from '../src/content/moves';

const pairs = (Object.keys(ARMS) as ArmId[]).flatMap((a) => ARMS[a].cls.map((c) => [c, a] as [Cls, ArmId]));
const own = (a: ArmId) => Object.keys(ARM_OF).filter((m) => ARM_OF[m] === a), skills = (c: Cls) => Object.values(ABILITIES).filter((A) => A.cls === c).flatMap((A) => A.moves), common = (c: Cls) => ['dashF', 'dashB', 'dashL', 'dashR', 'stagger', 'drink', 'rest', ...(c === 'warden' ? ['block'] : [])];
const rig = (() => { const f = zlib.gunzipSync(fs.readFileSync('assets/people/m_body.bin')), n = f.readUInt32LE(0), b = JSON.parse(f.subarray(4, 4 + n).toString()).bones as { n: string; p: number; t: number[] }[]; return withFlail({ names: b.map((x) => x.n), parent: b.map((x) => x.p), bind: b.flatMap((x) => x.t), index: Object.fromEntries(b.map((x, i) => [x.n, i])) } as RigDef); })();

describe('moves have pictures', () => {
  it.each(pairs)('%s with %s', (c, a) => {
    const set = setOf(c, a), missing = [...own(a), ...skills(c), ...common(c)].filter((m) => !set.clips[m]); expect(missing).toEqual([]);
    for (const m of [...own(a), ...skills(c)]) { const M = MOVES[m], d = set.clips[m]!; for (let i = 1; i < d.keys.length; i++) expect(d.keys[i]!.t, `${m} key ${i}`).toBeGreaterThan(d.keys[i - 1]!.t); if (!M || d.upper) continue; expect(Math.abs(d.dur - M.dur), `${m} is as long as the rules say`).toBeLessThan(0.051); for (const h of M.hits) expect(d.keys.some((k) => Math.abs(k.t - (h.t0 + h.t1) / 2) < 0.07), `${m}: a key near the blow at ${h.t0}`).toBe(true); }
  });
});

/** plays moves one after the other and looks at the skeleton every step */
function play(c: Cls, a: ArmId, list: [string, number][], each: (sk: ReturnType<typeof makeActor>['sk'], m: string, t: number, root: number[]) => void) {
  const act = makeActor(c, rig, 0, 1, a), dt = 1 / 120, root = [0, 0, 0]; const v = (m: string | null, t: number, seq: number, vz: number): View => ({ x: 0, y: 0, z: root[2]!, vx: 0, vz, face: 0, look: [0, 1.4, 6], move: m, t, seq, frozen: false, fall: null, calm: 0 });
  for (let i = 0; i < 90; i++) act.update(dt, v(null, 0, 0, 0), () => 0, [0, 0, 0]);
  list.forEach(([m, till], k) => { const s = MOVES[m]?.slide ?? [0, 0, 0]; for (let t = 0; t < till; t += dt) { const vz = t >= s[0] && t < s[1] ? s[2] / (s[1] - s[0]) : 0; root[2]! += vz * dt; act.update(dt, v(m, t, k + 1, vz), () => 0, [0, 0, 0]); each(act.sk, m, t, root); } });
  for (let i = 0; i < 60; i++) { act.update(dt, v(null, 0, 0, 0), () => 0, [0, 0, 0]); each(act.sk, '', i * dt, root); }
}
const near = new Set<ArmId>(['shield', 'mace', 'hammers', 'great', 'staff', 'pole', 'short', 'knives', 'axes', 'greataxe', 'spear']);

describe('the weapon is there when it hurts', () => {
  it.each(pairs.filter(([, a]) => near.has(a)))('%s with %s', (c, a) => {
    const g = gripOf(a), set = setOf(c, a); for (const m of own(a)) { const M = MOVES[m]; if (!M || !M.hits.length || set.clips[m]!.upper) continue; const seen = M.hits.map(() => 0);
      play(c, a, [[m, M.dur]], (sk, _m, t, root) => M.hits.forEach((h, i) => { if (t < h.t0 - 0.045 || t > h.t1 + 0.045) return; for (const p of [sk.tip(g.glow[1]), ...(g.two ? [sk.tipL(g.glow[1])] : []), ...(g.ends ? [sk.tip(g.ends[1])] : []), sk.at('gripL')]) { const dx = p[0] - root[0]!, dz = p[2] - root[2]!, off = Math.abs(Math.atan2(dx, dz)) * 57.3; if (off < 60) seen[i] = Math.max(seen[i]!, Math.hypot(dx, dz)); } }));
      seen.forEach((r, i) => expect(r, `${m}, blow ${i + 1}: something in front`).toBeGreaterThan(0.62)); }
  });
});

describe('nothing jumps', () => {
  it.each(pairs)('%s with %s', (c, a) => {
    const moves = [...ARMS[a].chain, ARMS[a].heavy, ...skills(c).filter((m) => MOVES[m]).reverse(), 'stagger', 'dashF'], list = moves.map((m): [string, number] => [m, MOVES[m]?.next ?? (m === 'stagger' ? 0.4 : 0.3)]); let last: number[][] | null = null, worst = 0, where = '';
    play(c, a, list, (sk, m, t, root) => { const now = ['handL', 'handR', 'foreL', 'foreR', 'head', 'shinL', 'shinR', 'footL', 'footR'].map((n) => { const p = sk.at(n); return [p[0], p[1], p[2] - root[2]!]; }); if (last) now.forEach((p, i) => { const d = Math.hypot(...p.map((x, j) => x - last![i]![j]!)); expect(Number.isFinite(d)).toBe(true); if (d > worst) { worst = d; where = `${m} at ${t.toFixed(2)}, part ${i}`; } }); last = now; });
    expect(worst, where).toBeLessThan(0.5); /* 120 looks a second: the end of a long pole being whipped round makes 45 cm in one */;
  });
});

