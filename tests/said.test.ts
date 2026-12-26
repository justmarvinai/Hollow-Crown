/** Is everything that was written ever shown? For a while the names of the big enemies were written, tested and seen by nobody. */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { BEASTS, CHASE, TRAILS } from '../src/content/hunt';
import { FOES, type FoeKind } from '../src/content/moves';
import { WHO, WHO_DOWN } from '../src/content/text/happen';
import { HUNT_TEXT } from '../src/content/text/hunt';
import { TEXT } from '../src/content/text';
import { NOISES } from '../src/content/noises';
import { JOBS } from '../src/content/town';
import { TOWN_TEXT } from '../src/content/text/town';
import { ATK } from '../src/app/tells';
import { Fight } from '../src/sim/fight';
import { whoDown, whoIs, way } from '../src/ui/herald';
import { jobText } from '../src/ui/town';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
const ALL = files('src').map((p) => [p, readFileSync(p, 'utf8')] as const);
describe('what is written is shown', () => {
  it('somebody uses every file of words, and every word in the ones for the field', () => {
    for (const f of readdirSync('src/content/text')) { const n = f.replace('.ts', ''); if (n !== 'index') expect(ALL.some(([p, t]) => !p.startsWith('src/content/text') && new RegExp(`text/${n}'`).test(t)), f).toBe(true); }
    const ui = ALL.filter(([p]) => !p.startsWith('src/content')).map(([, t]) => t).join('\n'); for (const k of Object.keys(HUNT_TEXT)) expect(new RegExp(`(HUNT_TEXT|\\bH)\\.${k}\\b`).test(ui), k).toBe(true);
  });
  it('everybody big has a name, and somebody says when they are down', () => {
    for (const k of Object.keys(FOES) as FoeKind[]) if (FOES[k].elite && k !== 'reeve' && k !== 'huntmaster') { expect(WHO[k], k).toBeTruthy(); expect(WHO_DOWN[k], k).toBeTruthy(); }
    for (const k of [...Object.values(BEASTS).flat().map((b) => b.id), CHASE.whip.id]) expect(WHO[k], k).toBeTruthy(); const g = new Fight(3), f = g.add('thresher', 0, 0); expect(whoIs(f)[0]).toBe('Wat'); const o = g.add('hound', 2, 0); o.named = 'mercy'; expect(whoIs(o)[0]).toBe('Mercy'); expect(whoDown(o)).toContain('Mercy');
  });
  it('a trail says where it goes on', () => { expect(way(0, -5)).toBe('north'); expect(way(5, 0)).toBe('east'); expect(way(-3, 3)).toBe('south-west'); expect(way(0, 4)).toBe('south'); for (const t of TRAILS) for (const s of t.signs) expect(HUNT_TEXT.sign[t.kind][s[0]]).toBeTruthy(); });
  it('every notice on the board can be read', () => { for (const { job } of JOBS) { const [a, b, c] = jobText(job); for (const t of [a, b, c]) expect(t && !/undefined/.test(t), JSON.stringify(job)).toBe(true); } expect(Object.keys(TOWN_TEXT.notices.packs).every((k) => JOBS.some(({ job }) => job.k === 'pack' && job.id === k))).toBe(true); });
  it('every noise that is asked for has been made', () => {
    const made = new Set(readdirSync('assets/sound').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4).replace(/\d+$/, ''))), miss = new Set<string>();
    for (const [p, t] of ALL) { if (!/^src\/(app|ui)/.test(p)) continue; for (const m of t.matchAll(/\b(?:play|snd|piece|chip|noise)\(((?:[^,()]|\([^()]*\))*)[,)]/g)) for (const s of m[1]!.replace(/===? *'[^']*'/g, '').matchAll(/'([a-z_0-9]+)'(?!\[)/g)) if (!made.has(s[1]!)) miss.add(`${s[1]} in ${p}`); }
    for (const T of Object.values(ATK)) for (const a of Object.values(T!)) for (const [n] of [a!.tell, a!.swing]) if (!made.has(n)) miss.add(`${n} in tells`); for (const L of Object.values(NOISES)) for (const n of L!) if (!made.has(n.name)) miss.add(`${n.name} in noises`);
    expect([...miss]).toEqual([]);
  });
  it('every joint that is asked for is there (burning once stopped the picture because of one that was not)', () => {
    const f = gunzipSync(readFileSync('assets/people/m_body.bin')), bones = new Set((JSON.parse(f.subarray(4, 4 + f.readUInt32LE(0)).toString()).bones as { n: string }[]).map((b) => b.n)), more = /^(flail[0-2]|bow\w*|lash\d|jaw|ear[LR]|tail\d|neck|cloak.*|skirt.*)$/, miss = new Set<string>(); let n = 0;
    for (const [p, t] of ALL) { if (!/^src\/(app|render|anim)/.test(p)) continue; for (const m of t.matchAll(/(?:sk|a|actor)\??\.(?:at|point|rotOf|bind)\(((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*)\)|joint\([^,()]+, *([^()]*)\)/g)) for (const s of (m[1] ?? m[2]!).split(/\?\?|=== *'[^']*'/).join(' ').matchAll(/'([A-Za-z][A-Za-z0-9]*)'/g)) { n++; if (!bones.has(s[1]!) && !more.test(s[1]!)) miss.add(`${s[1]} in ${p}`); } }
    expect(n).toBeGreaterThan(50); expect([...miss]).toEqual([]);
  });
  it('no long dashes in it', () => { expect(JSON.stringify([HUNT_TEXT, WHO, TEXT.still])).not.toMatch(/[–—]/); });
});
