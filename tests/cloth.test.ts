/** Skirts and coats: no leg comes through them, and they don't stand out like a balloon. */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { View } from '../src/anim/actor';
import { makeActor, withTools } from '../src/anim/people';
import { rot, type V } from '../src/anim/v3';
import type { Cls } from '../src/content/look';

const bones = (who: string) => { const f = zlib.gunzipSync(fs.readFileSync(`assets/people/${who}.bin`)), n = f.readUInt32LE(0), b = JSON.parse(f.subarray(4, 4 + n).toString()).bones as { n: string; p: number; t: number[] }[]; return { names: b.map((x) => x.n), parent: b.map((x) => x.p), bind: b.flatMap((x) => x.t), index: Object.fromEntries(b.map((x, i) => [x.n, i])) }; }, rig = withTools(bones('m_body'));
const to = (p: V, a: V, b: V) => { const d = [0, 1, 2].map((k) => b[k]! - a[k]!), t = Math.max(0, Math.min(1, d.reduce((s, x, k) => s + x * (p[k]! - a[k]!), 0) / d.reduce((s, x) => s + x * x, 1e-9))); return Math.hypot(...d.map((x, k) => p[k]! - a[k]! - x * t)); };
/** somebody stands, then moves for a while, and we look at every joint of the skirt */
function wear(cls: Cls, speed: number, secs: number, each: (joint: V, legs: [V, V][], row: number, middle: V) => void, move: string | null = null) {
  const a = makeActor(cls, rig, 0, 1), dt = 1 / 120, names = rig.names.filter((n) => /^skirt/.test(n)); let z = 0;
  for (let t = -1.5; t < secs; t += dt) { const go = t >= 0; z += go ? speed * dt : 0; a.update(dt, { x: 0, y: 0, z, vx: 0, vz: go ? speed : 0, face: 0, look: null, move: go ? move : null, t: Math.max(0, t), seq: go && move ? 1 : 0, frozen: false, fall: null, calm: 0 } as View, () => 0, [1.4, 0, 0.5]); if (t < 0.1) continue; const legs = ['L', 'R'].flatMap((s) => [[a.sk.at(`thigh${s}`), a.sk.at(`shin${s}`)], [a.sk.at(`shin${s}`), a.sk.at(`foot${s}`)]] as [V, V][]), c = a.sk.at('pelvis'); for (const n of names) each(a.sk.at(n), legs, +n.split('_')[1]!, c); }
}
const ALL: Cls[] = ['warden', 'cantor', 'reaver', 'harrier'];

describe('skirts', () => {
  it.each(ALL)('of a %s stay outside the legs, standing, walking and running', (c) => {
    for (const v of [0, 2.2, 5]) { let near = 9; wear(c, v, 1.3, (p, legs, row) => { if (row) for (const [a, b] of legs) near = Math.min(near, to(p, a, b)); }); expect(near, `at ${v} m/s`).toBeGreaterThan(0.06); }
  });
  it.each(ALL)('of a %s fall in one line from the hips, and never turn in at the hem', (c) => {
    for (const v of [0, 5]) { const out = [0, 0, 0], n = [0, 0, 0]; wear(c, v, 1.3, (p, _l, row, m) => { out[row]! += Math.hypot(p[0] - m[0], p[2] - m[2]); n[row]!++; }); const [, knee, hem] = out.map((x, i) => x / n[i]!) as [number, number, number]; expect(knee, `at ${v} m/s`).toBeLessThan(0.36); expect(hem - knee, `at ${v} m/s`).toBeGreaterThan(0.03); }
  });
  it('of the Reeve hang from his hips to his feet, and his cloak stays behind him', () => {
    const his = bones('reeve'), a = makeActor('reeve', his, 0, 1), dt = 1 / 60, row = (n: number) => his.names.filter((x) => new RegExp(`^skirt\\d_${n}$`).test(x)), tails = his.names.filter((n) => /^cloak\d_[34]$/.test(n)); a.skirt = 2.13; const wide = (n: number) => { const c = a.sk.at('pelvis'), r = row(n).map((x) => a.sk.at(x)); return r.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[2] - c[2]), 0) / r.length; };
    for (const move of [null, 'shard', 'reap', 'last']) for (let t = move ? 0 : -1.5; t < 2.6; t += dt) { a.update(dt, { x: 0, y: 0, z: 0, vx: 0, vz: 0, face: 0, look: null, move, t: Math.max(0, t), seq: move ? move.length : 0, frozen: false, fall: null, calm: 0 } as View, () => 0, [0.9, 0, 0.3]); if (!move && t > 0) { expect(wide(1)).toBeLessThan(0.5); expect(wide(2) - wide(1)).toBeGreaterThan(0.03); } const hip = a.sk.at('pelvis'), back = rot(a.sk.rotOf('pelvis'), [0, 0, -1]); if (t > 0) for (const n of tails) { const p = a.sk.at(n); expect((p[0] - hip[0]) * back[0] + (p[1] - hip[1]) * back[1] + (p[2] - hip[2]) * back[2], `${n} in ${move} at ${t.toFixed(2)}`).toBeGreaterThan(0.2); } }
  });
  it('gives the same picture for the same steps', () => { const run = () => { const o: number[] = []; wear('cantor', 5, 0.5, (p) => o.push(p[0], p[1], p[2])); return o; }; expect(run()).toEqual(run()); });
});
