/** The whole of Kingsacre: can you get everywhere, is everything where the book says, and does what you do outside stay done? */
import { afterEach, describe, expect, it } from 'vitest';
import { SECRETS, stretch } from '../src/content/wild';
import { EVERY, inner } from './places';
import { MATE_IDS, type MateId } from '../src/content/mates';
import { PAGES_TEXT } from '../src/content/text/wild';
import { PACKS, POLES, RESTS } from '../src/content/packs';
import { ROAM, RUNNERS, WAGON } from '../src/content/happen';
import { FOLK, LAIRS, QUESTS } from '../src/content/town';
import { BOUNDS, height, LANDS, pondD, resolve, visit, type LandId } from '../src/sim/field';
import { Fight } from '../src/sim/fight';

afterEach(() => visit('kingsacre'));
const free = (x: number, z: number, r = 0.42, by = 0.35) => { const p = { x, z }; resolve(p, r); return Math.hypot(p.x - x, p.z - z) < by; };

describe.each(EVERY)('%s', (id) => {
  const L = LANDS[id];
  it('lets you walk everywhere that matters', () => {
    const seen = inner(id), near = (x: number, z: number, d: number) => { for (let a = -d; a <= d; a += 0.5) for (let b = -d; b <= d; b += 0.5) if (Math.hypot(a, b) <= d && seen.has(`${Math.round((x + a) * 2)},${Math.round((z + b) * 2)}`)) return true; return false; };
    for (const [n, p] of Object.entries(L.places)) expect(near(p.x, p.z, 8), n).toBe(true); for (const p of PACKS) if ((p.land ?? 'kingsacre') === id) for (const [k, x, z] of [...p.foes, ...(p.more ?? [])]) expect(near(p.x + x, p.z + z, 1), `${p.id} ${k} ${x} ${z}`).toBe(true);
    for (const c of L.chests) expect(near(c.x, c.z, 1.9), `chest ${c.id} at ${c.x}, ${c.z}`).toBe(true); for (const n of [...(L.nodes ?? []), ...(L.nooks ?? [])]) expect(near(n.x, n.z, 1.9), `${n.id} at ${n.x}, ${n.z}`).toBe(true); for (const t of L.things) expect(near(t.x, t.z, 1.8), `${t.kind} at ${t.x}, ${t.z}`).toBe(true);
    for (const g of L.gates) { expect(near(g.x, g.z, g.r), `gate ${g.id}`).toBe(true); expect(near(g.spawn[0], g.spawn[1], 0.6), `inside ${g.id}`).toBe(true); expect(Math.hypot(g.spawn[0] - g.x, g.spawn[1] - g.z)).toBeGreaterThan(g.r + 0.35); const back = LANDS[g.to].gates.find((q) => q.id === g.at); expect(back?.to, `${id} ${g.id}`).toBe(id); }
    for (const r of RESTS) if (r.land === id) expect(near(r.x + r.up[0], r.z + r.up[1], 0.6), r.id).toBe(true);
  });
  it('has room around everybody and everything', () => {
    visit(id); for (const p of PACKS) if ((p.land ?? 'kingsacre') === id) for (const [k, x, z] of [...p.foes, ...(p.more ?? []), ...(p.later ?? []).map((l) => [l[1], l[2], l[3]] as const)]) expect(free(p.x + x, p.z + z, 0.4), `${p.id} ${k} at ${(p.x + x).toFixed(1)}, ${(p.z + z).toFixed(1)}`).toBe(true);
    for (const n of [...(L.nodes ?? []), ...(L.nooks ?? [])]) { let ok = 0; for (let a = 0; a < 6.28; a += 0.2) for (const d of [1.1, 1.5, 1.8]) if (free(n.x + Math.sin(a) * d, n.z + Math.cos(a) * d, 0.42, 1e-6)) ok++; expect(ok, `${n.id} at ${n.x}, ${n.z}`).toBeGreaterThan(6); if (n.to && L.pond) expect(pondD(...n.to), `${n.id} in the water`).toBeLessThan(-0.5); expect(n.x > BOUNDS.x0 - 1 && n.x < BOUNDS.x1 + 1 && n.z > BOUNDS.z0 - 1 && n.z < BOUNDS.z1 + 1, n.id).toBe(true); if (n.k !== 'water' && L.pond) expect(pondD(n.x, n.z), n.id).toBeGreaterThan(0.1); }
    for (const t of L.things) { expect(free(t.x, t.z, 0.42, 0.6), `${t.kind} at ${t.x}, ${t.z}`).toBe(true); expect(pondD(t.x, t.z)).toBeGreaterThan(0.3); } const ids = [...(L.nodes ?? []), ...(L.nooks ?? [])].map((n) => n.id); expect(new Set(ids).size).toBe(ids.length);
  });
  it('has no steps in the ground to trip over', () => { visit(id); if (L.inside) return; let worst = [0, 0, 0]; for (let z = BOUNDS.z0; z < BOUNDS.z1; z += 0.8) for (let x = BOUNDS.x0; x < BOUNDS.x1; x += 0.05) { if (pondD(x, z) < 0.6 || (id === 'kingsacre' && Math.hypot(x + 15, z - 31.2) < 2.6)) continue; for (const [a, b] of [[0.05, 0], [0, 0.05]] as const) { const d = Math.abs(height(x + a, z + b) - height(x, z)); if (d > worst[0]! && free(x, z, 0.42, 1e-6)) worst = [d, x, z]; } } expect(worst[0], `at ${worst[1]!.toFixed(1)}, ${worst[2]!.toFixed(1)}`).toBeLessThan(id === 'upper' || id === 'wood' ? 0.062 : 0.034); }, 30000);
});
describe('places to rest', () => { it('nobody stands so close that you are seen from them', () => { for (const r of RESTS) for (const p of PACKS) if ((p.land ?? 'kingsacre') === r.land && p.id !== r.id) for (const [x, z] of [...p.foes.map((f) => [f[1], f[2]]), ...(p.later ?? []).map((f) => [f[2], f[3]]), ...(p.more ?? []).map((f) => [f[1], f[2]])] as [number, number][]) expect(Math.hypot(p.x + x - r.x, p.z + z - r.z), `${r.id} ${p.id}`).toBeGreaterThan(8.5); }); });
describe('the book', () => {
  it('counts right: dolls, papers, drawings and hiding places', () => {
    const papers: string[] = []; for (const s of ['west', 'upper', 'wood'] as const) { const S = SECRETS[s], N = S.lands.flatMap((l) => (LANDS[l].nooks ?? []).map((n) => ({ ...n, l }))), of = (k: string) => N.filter((n) => n.k === k); expect(of('doll').length, s).toBe(S.dolls); expect(of('page').length, s).toBe(S.pages); papers.push(...of('page').map((n) => n.id)); expect(of('dig').length).toBe(S.drawings); const gives = N.flatMap((n) => (n.gives?.startsWith('draw') ? [n.gives.replace('draw', 'dig')] : [])); expect(gives.sort()).toEqual(of('dig').map((n) => n.id).sort()); for (const h of S.hides) expect(N.some((n) => `${n.l}:${n.id}` === h), h).toBe(true); expect(Object.keys(S.at).map(Number).at(-1)).toBe(S.dolls); }
    expect(papers.sort()).toEqual(Object.keys(PAGES_TEXT).sort()); expect(stretch('vault')).toBe('upper');
  });
  it('sends you to places that exist', () => {
    for (const [q, Q] of Object.entries(QUESTS)) for (const g of Q.goals) { if (g.k === 'deeds') for (const [id, x, z] of g.of) { const n = LANDS[g.land].nooks!.find((n) => n.deed === id)!; expect(Math.hypot(n.x - x, n.z - z), id).toBeLessThan(0.1); } const l = g.k === 'find' ? g.land ?? 'kingsacre' : g.k === 'deed' ? g.land : null; if (!l) continue; visit(l as LandId); if (g.k === 'find') for (const [x, z] of g.at) expect(free(x, z, 0.3, 1.2), `${q} at ${x}, ${z}`).toBe(true); if (g.k === 'deed' && (MATE_IDS as string[]).includes(g.id)) { expect(FOLK[g.id as MateId].spots.some((s) => s.land === l && s.x === g.x && s.z === g.z), q).toBe(true); continue; } if (g.k === 'deed') { const n = LANDS[l].nooks!.find((n) => n.deed === g.id)!; expect(Math.hypot(n.x - g.x, n.z - g.z), q).toBeLessThan(0.1); expect(n.need === undefined || PACKS.some((p) => p.id === n.need && p.land === l), q).toBe(true); } if ('place' in g) expect(LANDS[l].places[g.place], `${q} ${g.place}`).toBeTruthy(); }
    for (const o of Object.values(LAIRS)) { visit(o.land); expect(free(o.x, o.z, 0.42, 1)).toBe(true); expect(free(o.back[0], o.back[1])).toBe(true); }
    visit('upper'); for (const [x, z] of POLES) expect(free(-37 + x, -2 + z, 0.4), `pole ${x}, ${z}`).toBe(true); for (const W of [WAGON.barn.slice(0, -1), WAGON.north]) for (const [x, z] of W) expect(free(x, z, 1.1, 0.5), `wagon at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
    for (const R of Object.values(RUNNERS)) { visit(R.land); for (const [x, z] of R.at) { expect(free(x, z, 0.4), `runner at ${x}, ${z}`).toBe(true); for (const [k, a, b] of R.foes) expect(free(x + a, z + b, 0.4, 0.6), `${k} round ${x}, ${z}`).toBe(true); } } for (const [l, R] of Object.entries(ROAM)) { visit(l as LandId); for (const W of R!.ways) for (const [x, z] of W) expect(free(x, z, 0.5, 0.6), `walk ${x}, ${z}`).toBe(true); }
    for (const [w, f] of Object.entries(FOLK)) for (const s of f.spots) { visit(s.land); expect(Number.isFinite(height(s.x, s.z)), w).toBe(true); }
  });
});
describe('the way up', () => {
  it('opens only once the tollgate has been beaten and the pole is up', () => { const g = new Fight(3, 'warden'), n = LANDS.kingsacre.nooks!.find((q) => q.id === 'lift1')!; expect(g.wild.open(n)).toBe(false); g.story.deeds.add('p:gate'); expect(g.wild.open(n)).toBe(true); const w = LANDS.kingsacre.shuts![0]!, p = { x: w.x, z: w.z + 0.1 }; expect(g.field(p, 0.42)).toBe(true); g.did('gate'); expect(g.wild.open(n)).toBe(false); });
});
