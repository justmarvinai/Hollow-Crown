/** Harrow Cross: walking between regions, talking, quests, the board, the smith, the inn. */
import { ORES, TEMPER } from '../src/content/trades';
import { afterEach, describe, expect, it } from 'vitest';
import { FOLK_TEXT, QUEST_TEXT, type Line } from '../src/content/text/town';
import { FIELDWORK, FOLK, FOLK_IDS, FORGE, JOBS, LAIRS, MULE, QUEST_IDS, QUESTS, SPOTS, type FolkId, type QuestId } from '../src/content/town';
import type { OfficerId } from '../src/content/duel';
import { LAND_IDS, LANDS, land, resolve, visit, type LandId } from '../src/sim/field';
import { Fight, STEP, type Ev, type Input } from '../src/sim/fight';
import { armourOf, checkItem, Gear, make } from '../src/sim/gear';
import { rng } from '../src/sim/math';
import { checkTold, Story, TRACK } from '../src/sim/story';
import { dark, TIME } from '../src/content/time';
import { Talking } from '../src/sim/talk';

const REST: Input = { mx: 0, mz: 0, ax: 0, az: 0, light: false, heavy: false, press: {} };
const run = (g: Fight, secs: number, i: Partial<Input> = {}) => { const out: Ev[] = []; for (let n = 0; n < secs / STEP; n++) { g.step({ ...REST, ...i }); out.push(...g.ev.splice(0)); } return out; };
const to = (g: Fight, x: number, z: number) => { g.hero.x = x; g.hero.z = z; g.hero.vx = g.hero.vz = 0; g.hero.keep(); };
const use = (g: Fight) => run(g, STEP, { press: { use: true } });
/** walk up to somebody and talk until they have nothing more to say. say = which answers to give, by their number */
function talk(g: Fight, who: FolkId, ...say: number[]) {
  const s = g.story.spot(who)!; if (s.land !== g.at) g.travel(s.land); for (let a = 0; a < 6.3; a += 0.3) { const p = { x: s.x + Math.sin(s.face + a) * 1.5, z: s.z + Math.cos(s.face + a) * 1.5 }; if (!resolve({ ...p }, 0.42)) { to(g, p.x, p.z); g.hero.face = Math.atan2(s.x - p.x, s.z - p.z); break; } } run(g, STEP); const e = use(g).find((q) => q.t === 'talk'); expect(e, who).toMatchObject({ who }); const T = new Talking(g.story, who, (a) => g.deed(a)); const heard: Line[] = []; let n = 0;
  while (!T.done && n++ < 60) { heard.push(T.line!); if (T.more) { T.next(); continue; } const R = T.replies, a = R[0]!.k === 'answer' ? R[say.shift() ?? 0]! : R[R.length - 1]!; T.choose(a); } expect(n).toBeLessThan(60); g.talking = null; return heard;
}
/** pick up everything that lies about for this quest */
function gather(g: Fight, q: QuestId) { const G = g.story.goal(q)!; if (G.k === 'gather') { const was = g.story.at[q]!.g; for (const [m, n] of G.mats) g.craft.give(m === 'fish' ? 'perch' : m, n); g.stock(); expect(g.story.at[q]!.g).toBe(was + 1); return; } const at = (G.k === 'find' && G.land) || 'kingsacre'; if (g.at !== at) g.travel(at); for (const id of ['floor', 'gate', 'barley', 'poppies', 'tithe']) clear(g, id); let n = 0; const goal = g.story.at[q]!.g; while (g.story.at[q]?.g === goal && n++ < 9) { const f = g.finds.find((x) => x.quest === q)!; to(g, f.x + 0.5, f.z); use(g); } expect(g.story.at[q]!.g).toBe(goal + 1); }
const clear = (g: Fight, id: string) => { for (const f of g.foes) if (f.pack === id && f.alive) { f.poor = true; g.kill(f, [0, 1, 0], false); } run(g, STEP * 2); };
afterEach(() => visit('kingsacre'));

describe('regions', () => {
  it('every way out leads somewhere you can stand, and back', () => {
    for (const l of LAND_IDS) for (const w of LANDS[l].gates) { const G = LANDS[w.to].gates.find((q) => q.id === w.at)!; expect(G.to).toBe(l); visit(w.to); const p = { x: G.spawn[0], z: G.spawn[1] }; expect(resolve(p, 0.42), `${w.to} ${G.id}`).toBe(false); expect(Math.hypot(p.x - G.x, p.z - G.z)).toBeGreaterThan(G.r + 0.4); }
    for (const l of LAND_IDS) { visit(l); const [x, z] = land.start; expect(resolve({ x, z }, 0.42), l).toBe(false); }
  });
  it('you can walk out through every gate', () => { for (const l of LAND_IDS) for (const w of LANDS[l].gates) { const g = new Fight(3, 'warden', true, 0, undefined, undefined, { at: l }); g.story.deeds.add('west'); g.travel(l, w.id); const e = run(g, 2.5, { mx: Math.sign(w.x - g.hero.x) * Math.min(1, Math.abs(w.x - g.hero.x)), mz: w.out[1], ax: g.hero.x, az: g.hero.z + w.out[1] * 5 }).filter((q) => q.t === 'way'); expect(e, `${l} ${w.id}`).toEqual([{ t: 'way', to: w.to, at: w.at }]); } });
  it('leaves a region the way it was, until the next morning', () => {
    const g = new Fight(5, 'warden'); clear(g, 'road'); const n = g.foes.filter((f) => f.alive).length; g.travel('cross', 'north'); expect(g.foes.length).toBe(0); expect(land.id).toBe('cross'); g.travel('kingsacre', 'south'); expect(g.foes.filter((f) => f.alive).length).toBe(n); expect(g.packs.find((p) => p.id === 'road')!.state).toBe('done');
    g.travel('cross'); g.travel('horse'); g.sleep(); g.travel('cross'); g.travel('kingsacre'); expect(g.day).toBe(1); expect(g.packs.every((p) => p.state === 'idle')).toBe(true);
  });
  it('people who were after you are back at work when you return', () => { const g = new Fight(5, 'warden'); to(g, 1.5, 20); run(g, 1.5); expect(g.packs[0]!.state).toBe('fight'); g.travel('cross'); g.travel('kingsacre'); expect(g.packs[0]!.state).toBe('idle'); expect(g.foes.some((f) => f.awake)).toBe(false); });
  it('nobody swings anything in town, but you can still dash', () => { const g = new Fight(5, 'reaver', true, 0, undefined, undefined, { at: 'cross' }), e = run(g, 0.6, { light: true, heavy: true, press: { q: true, e: true } }); expect(e.some((q) => q.t === 'swing')).toBe(false); expect(run(g, 0.1, { press: { dash: true }, mz: 1 }).some((q) => q.t === 'dash')).toBe(true); });
  it('you wake up where you rested, even in another region', () => { const g = new Fight(5, 'cantor'); g.travel('horse'); to(g, 0, -3.8); expect(g.camp()?.id).toBe('horse'); use(g); expect(g.home).toBe('horse'); g.travel('cross'); g.travel('kingsacre'); g.hero.hp = 0; g.hero.dead = true; g.restart(); expect(g.at).toBe('horse'); expect(g.hero.dead).toBe(false); });
});

describe('people', () => {
  it('stand where nothing else stands, and can be reached', () => {
    const all = (Object.keys(FOLK) as FolkId[]).flatMap((w) => FOLK[w].spots.map((s) => [w, s] as const));
    for (const [w, s] of all) { visit(s.land); let ok = false; for (let a = 0; a < 6.28; a += 0.2) { const p = { x: s.x + Math.sin(a) * 1.7, z: s.z + Math.cos(a) * 1.7 }; if (!resolve({ ...p }, 0.42)) ok = true; } expect(ok, w).toBe(true); }
    for (const s of SPOTS) { visit(s.land); const p = { x: s.x, z: s.z }; resolve(p, 0.42); expect(Math.hypot(p.x - s.x, p.z - s.z), s.id).toBeLessThan(s.r * 0.6); }
  });
  it('have something to say at every point, and every quest has its words', () => { for (const w of FOLK_IDS) { const F = FOLK_TEXT[w]; if (FOLK[w].passing) { expect(F.barks!.length).toBeGreaterThan(1); continue; } expect(F.talk.at(-1)!.when, `${w} needs a line that always works`).toBeUndefined(); } for (const q of QUEST_IDS) expect(QUEST_TEXT[q].goals.length).toBe(QUESTS[q].goals.length); });
  it('use no long dashes and nothing from the list of things nobody says', () => { const all = JSON.stringify([FOLK_TEXT, QUEST_TEXT]); expect(all).not.toMatch(/[–—]|traveller|brave one|destiny|ancient|whisper/i); });
});

/** to the officer's gate and in */
function hunt(g: Fight, who: OfficerId = 'reeve') { const l = LAIRS[who]; g.travel(l.land); g.foes = []; g.packs = []; expect(g.goal).toMatchObject({ x: l.x, z: l.z }); to(g, l.x, l.z); expect(g.reach()?.k).toBe('lair'); expect(use(g).some((e) => e.t === 'lair' && e.id === who && !e.told)).toBe(true); }

describe('quests', () => {
  it('an officer pays once, and then a little once a day for the story', () => {
    const g = new Fight(5, 'warden', true, 0, undefined, undefined, { at: 'cross' }), S = g.story; expect(g.won('reeve', 9).paid).toBe(true); expect(S.beaten.reeve).toEqual({ wins: 1, told: -1 }); const c = g.gear.coins; let r = g.won('reeve', 9, true); expect(r.paid).toBe(true); expect(r.items.length).toBe(1); expect(g.gear.coins).toBe(c + 25); r = g.won('reeve', 9, true); expect(r).toMatchObject({ paid: false, xp: 0, coins: 0, items: [] }); expect(g.gear.coins).toBe(c + 25); g.newDay(); expect(g.won('reeve', 9, true).paid).toBe(true); expect(S.beaten.reeve!.wins).toBe(4);
  });
  it('out of a duel you are back at the gate, rested, with everybody and everything', () => {
    const g = new Fight(5, 'warden'); g.company.join('hob', 8); g.muster(); g.travel('acre'); g.hero.hp = 1; g.hero.dead = true; const l = LAIRS.reeve; g.comeBack('kingsacre', l.back, 19.7); expect(g.at).toBe('kingsacre'); expect(g.hero.hp).toBe(g.hero.max); expect(g.hero.dead).toBe(false); expect(g.hero.flasks).toBe(g.hero.st.flask.charges); expect(Math.hypot(g.hero.x - l.back[0], g.hero.z - l.back[1])).toBeLessThan(1); expect(g.clock).toBe(19.7); expect(g.mates.length).toBe(1); run(g, 2); expect(g.hero.dead).toBe(false);
  });
  it('can all be done, one after another', () => {
    for (const cls of ['warden', 'cantor', 'reaver', 'harrier'] as const) {
      const g = new Fight(9, cls), S = g.story, coins = () => g.gear.coins; expect(S.follow).toBe('wages'); let c = coins();
      talk(g, 'crewe'); expect(S.at.wages!.g).toBe(1); gather(g, 'wages'); talk(g, 'crewe'); expect(S.done.has('wages')).toBe(true); expect(coins()).toBe(c + 66);
      talk(g, 'crewe'); expect(S.at.count).toBeTruthy(); g.travel('kingsacre'); for (const p of ['road', 'orchard', 'candles', 'pond', 'scarecrow']) clear(g, p); expect(S.at.count!.g).toBe(1); const bag = g.gear.bag.length; talk(g, 'crewe'); expect(g.gear.bag.length).toBe(bag + 1); expect(g.gear.bag.at(-1)!.rare).toBe(3);
      for (const [q, w] of [['hammer', 'harm'], ['cloth', 'nell'], ['wax', 'grete'], ['marsh', 'alys'], ['lute', 'rolf']] as [QuestId, FolkId][]) { talk(g, w); expect(S.at[q], q).toBeTruthy(); gather(g, q); if (q === 'wax') gather(g, q); talk(g, w); expect(S.done.has(q), q).toBe(true); }
      // four tools, and what they are good for
      const tools = () => [...S.tools].sort(); expect(tools()).toEqual([]); for (const [q, w, t] of [['ore', 'harm', 'pick'], ['rod', 'ansel', 'rod'], ['sickle', 'grete', 'sickle'], ['stone', 'peck', 'pick'], ['pan', 'berta', 'rod']] as [QuestId, FolkId, 'pick'][]) { if (q === 'stone' || q === 'pan') talk(g, w); talk(g, w); expect(S.at[q], q).toBeTruthy(); while (S.goal(q)!.k !== 'talk') gather(g, q); expect(S.tools.has(t), q).toBe(true); expect(S.back(w)).toBe(q); talk(g, w); expect(S.done.has(q), q).toBe(true); for (const m of ['iron', 'perch', 'sorrel', 'peridot', 'gudgeon'] as const) expect(g.craft.count(m), `${q} ${m}`).toBe(0); } expect(g.gear.all.iron).toBe(true); expect(g.craft.food.gudgeons).toBe(2);
      talk(g, 'jost'); g.travel('kingsacre'); for (const p of QUESTS.map.goals[0]!.k === 'places' ? QUESTS.map.goals[0]!.of : []) { const q = LANDS.kingsacre.places[p]!; to(g, q.x, q.z); run(g, STEP * 2); } expect(S.at.map!.g).toBe(1); talk(g, 'jost');
      // the two who come along: in the field first, then an evening each at the inn
      g.travel('kingsacre'); clear(g, 'orchard'); talk(g, 'hob'); expect(S.done.has('apples')).toBe(true); expect(g.company.is('hob')).toBe(true); expect(g.mates.length).toBe(1); expect(g.folk.some((f) => f.who === 'hob')).toBe(false);
      clear(g, 'candles'); talk(g, 'maud'); expect(S.at.tags).toBeTruthy(); gather(g, 'tags'); talk(g, 'maud'); expect(g.company.out).toEqual(['hob', 'maud']); expect(g.mates.map((m) => m.role.id)).toEqual({ warden: ['fighter', 'nurse'], cantor: ['fighter', 'matron'], reaver: ['loud', 'nurse'], harrier: ['loud', 'nurse'] }[cls]);
      talk(g, 'hob'); expect(g.mates.length).toBe(0); expect(S.at.slate).toBeUndefined(); expect(S.at.axle).toBeTruthy(); expect(S.tools.has('axe')).toBe(true); gather(g, 'axle'); talk(g, 'hob'); expect(S.done.has('axle')).toBe(true); g.newDay(); g.travel('kingsacre'); expect(g.mates.length).toBe(2); for (const p of ['road', 'pond', 'scarecrow']) clear(g, p); expect(g.company.fights('maud')).toBeGreaterThanOrEqual(3);
      const purse = (g.gear.coins = 100); talk(g, 'hob'); expect(S.at.slate).toBeTruthy(); talk(g, 'berta', 0); expect(S.picks.slate).toBe('paid'); expect(g.gear.coins).toBe(purse - 60); talk(g, 'hob'); talk(g, 'maud', cls === 'reaver' ? 0 : 1); expect(S.picks.ledger).toBe(cls === 'reaver' ? 'died' : 'ill'); talk(g, 'crewe'); talk(g, 'maud'); expect(S.done.has('ledger')).toBe(true);
      // the Reeve: sent by Crewe, found behind the tollgate, reported back
      talk(g, 'crewe'); expect(S.at.reeve, 'reeve').toBeTruthy(); /* what makes him weaker first */ for (const q of FIELDWORK.reeve) expect(S.at[q], q).toBeTruthy(); S.did('gate'); g.travel('upper'); for (const [q, p] of [['barn', 'tithe'], ['mill', 'mill']] as const) { S.follow = q; clear(g, p); expect(S.at[q]!.g, q).toBe(1); expect(S.did(q)).toBe(true); expect(S.done.has(q), q).toBe(true); } S.did('wheel'); S.did('book'); expect(S.at.book!.g).toBe(2); talk(g, 'crewe'); expect(S.done.has('book')).toBe(true); talk(g, 'ada'); expect(S.at.clock).toBeTruthy(); gather(g, 'clock'); talk(g, 'ada'); expect(S.done.has('clock')).toBe(true); const room = g.gear.room; talk(g, 'hob'); expect(S.at.mule).toBeTruthy(); gather(g, 'mule'); talk(g, 'hob'); expect(S.done.has('mule')).toBe(true); expect(g.gear.room).toBe(room + MULE); S.follow = 'reeve'; hunt(g); const gold = g.gear.bag.length, w1 = g.won('reeve', 9); expect(w1.paid).toBe(true); expect(w1.items.map((i) => i.rare)).toEqual([4, 3, 2]); expect(g.gear.bag.length).toBe(gold + 3); expect(g.reach()?.k).not.toBe('lair'); talk(g, 'crewe'); expect(S.done.has('reeve')).toBe(true);
      // Hartwood: the pole goes up, Perrin comes down, and what three people by two fires want
      talk(g, 'crewe'); expect(S.at.wood, 'wood').toBeTruthy(); expect(S.deeds.has('west')).toBe(true); g.travel('wood'); expect(g.goal).toMatchObject({ x: 43.3, z: -28.3 }); expect(S.spot('perrin')!.up).toBeGreaterThan(2); clear(g, 'hollow'); expect(S.spot('perrin')!.up).toBeUndefined(); run(g, 1.4); expect(g.folk.find((v) => v.who === 'perrin')!.hop).toBeTruthy(); expect(run(g, 1.8).some((e) => e.t === 'hopped')).toBe(true); expect(g.moved()).toBeNull(); talk(g, 'perrin'); expect(g.company.is('perrin')).toBe(true); expect(g.mates.some((m) => m.who === 'perrin')).toBe(true); expect(S.done.has('tree')).toBe(true); for (const q of FIELDWORK.huntmaster) expect(S.at[q], q).toBeTruthy(); expect(S.at.wood!.g).toBe(1);
      clear(g, 'kennels'); expect(S.at.kennels!.g).toBe(1); S.did('kennels'); expect(S.done.has('kennels')).toBe(true); for (let i = 1; i <= 3; i++) { expect(S.done.has('seats')).toBe(false); S.did(`seat${i}`); } expect(S.done.has('seats')).toBe(true); g.travel('sett'); clear(g, 'thrale'); S.did('horn'); expect(S.at.horn!.g).toBe(2); g.company.stay('perrin'); talk(g, 'perrin'); expect(S.done.has('horn')).toBe(true);
      talk(g, 'ilse'); gather(g, 'stack'); talk(g, 'ilse'); expect(S.done.has('stack')).toBe(true); talk(g, 'ilse'); gather(g, 'button'); talk(g, 'ilse'); expect(S.done.has('button')).toBe(true); for (let i = 0; i < 4 && !S.at.gaffer; i++) talk(g, 'berta'); expect(S.at.gaffer).toBeTruthy(); g.travel('wood'); clear(g, 'gaffer'); talk(g, 'berta'); expect(S.done.has('gaffer')).toBe(true); talk(g, 'grete'); gather(g, 'ceps'); talk(g, 'grete'); expect(S.done.has('ceps')).toBe(true);
      S.follow = 'wood'; hunt(g, 'huntmaster'); expect(g.won('huntmaster', 13).paid).toBe(true); talk(g, 'crewe'); expect(S.done.has('wood')).toBe(true); expect(S.done.size).toBe(QUEST_IDS.length); expect(S.open).toEqual([]); expect(S.follow).toBeNull(); for (const w of FOLK_IDS) if (!FOLK[w].passing && S.spot(w)) talk(g, w);
    }
  });
  it('offers can be refused and are still there later', () => { const g = new Fight(9, 'warden', true, 0, undefined, undefined, { at: 'cross' }); talk(g, 'grete', 1); expect(g.story.at.wax).toBeUndefined(); talk(g, 'grete', 0); expect(g.story.at.wax).toBeTruthy(); });
  it('what you decide changes what people do', () => {
    const a = new Fight(9, 'warden', true, 0, undefined, undefined, { at: 'cross' }); talk(a, 'alys'); gather(a, 'marsh'); talk(a, 'alys', 2); expect(a.story.picks.marsh).toBe('lied'); expect(a.story.spot('alys')).toMatchObject({ x: 1.7 }); const b = new Fight(9, 'warden', true, 0, undefined, undefined, { at: 'cross' }); talk(b, 'alys'); gather(b, 'marsh'); talk(b, 'alys', 1); expect(b.story.spot('alys')).toMatchObject({ x: 25.2 });
    talk(b, 'rolf'); gather(b, 'lute'); talk(b, 'berta', 0); expect(b.story.picks.lute).toBe('berta'); expect(b.story.mealCost('beef')).toBe(0); const before = b.hero.m.critd; b.deed(['eat', 'beef']); expect(b.hero.m.critd).toBeCloseTo(before + 0.22); b.newDay(); expect(b.hero.m.critd).toBeCloseTo(before);
  });
  it('somebody without five shillings lets Hob wash up, and eats for half', () => { const g = new Fight(9, 'warden'), S = g.story; g.company.join('hob', 1); S.done.add('wages').add('apples'); g.company.all.hob!.fights = 5; talk(g, 'hob'); g.gear.coins = 3; const cost = S.mealCost('beef'); talk(g, 'berta', 0); expect(S.picks.slate).toBe('dishes'); expect(g.gear.coins).toBe(3); talk(g, 'hob'); expect(S.mealCost('beef')).toBe(Math.ceil(cost / 2)); });
  it('of two people at one table the one you click on answers', () => {
    const g = new Fight(9, 'warden'); g.story.done.add('apples'); g.story.done.add('tags'); g.travel('horse'); const at = (w: FolkId) => g.folk.find((f) => f.who === w)!, a = at('hob'), b = at('maud'); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(2);
    for (const who of ['hob', 'maud'] as const) { to(g, (a.x + b.x) / 2, 1.7); g.hero.face = Math.PI; const e = run(g, STEP, { ax: at(who).x, az: at(who).z, press: { light: true } }).find((q) => q.t === 'talk'); expect(e, who).toMatchObject({ who }); g.talking = null; run(g, 0.1); }
  });
  it('Hob is where he said he would be, and at his table afterwards', () => { const g = new Fight(9, 'warden'); talk(g, 'hob', 1); expect(g.story.at.apples).toBeUndefined(); talk(g, 'hob', 0); expect(g.story.at.apples!.g).toBe(0); clear(g, 'orchard'); expect(g.story.at.apples!.g).toBe(1); talk(g, 'hob'); expect(g.company.is('hob')).toBe(true); const T = (w: 'come' | 'stay') => g.deed([w, 'hob']); g.travel('horse'); expect(g.mates.length).toBe(0); expect(g.folk.some((f) => f.who === 'hob')).toBe(true); T('stay'); g.travel('cross'); expect(g.mates.length).toBe(0); g.travel('horse'); T('come'); g.travel('cross'); expect(g.mates.length).toBe(1); });
  it('things only lie there once whoever kept them is down, and then stay', () => { const g = new Fight(9, 'warden'); g.story.start('hammer'); expect(g.finds.some((f) => f.what === 'hammer')).toBe(false); clear(g, 'floor'); expect(g.finds.some((f) => f.what === 'hammer')).toBe(true); g.newDay(); expect(g.finds.some((f) => f.what === 'hammer')).toBe(true); });
  it('the arrow always points somewhere, in every region', () => { for (const q of QUEST_IDS) { const g = new Fight(9, 'warden'); g.story.done.add('wages'); for (const a of [QUESTS[q].after ?? []].flat()) g.story.done.add(a); if (QUESTS[q].deed) g.story.deeds.add(QUESTS[q].deed!); if (QUESTS[q].along) { const w = QUESTS[q].along![0]; g.company.join(w, 1); g.company.all[w]!.fights = 9; } g.story.start(q); g.story.follow = q; for (let n = 0; n < QUESTS[q].goals.length; n++) { for (const l of LAND_IDS) { if (LANDS[l].duel) continue; g.travel(l as LandId); expect(g.goal, `${q} ${n} ${l}`).toBeTruthy(); } g.story.next(q); } } });
  it("Grete's draught and a meal make a difference", () => { const g = new Fight(9, 'warden'), f = g.hero.st.flask.heal; g.story.start('wax'); g.story.at.wax!.g = 2; g.deed(['next', 'wax']); expect(g.hero.st.flask.heal).toBeCloseTo(f * 1.15); });
  it('survive being written down, and rubbish is thrown out', () => {
    const g = new Fight(9, 'warden'); g.story.start('wax'); gather(g, 'wax'); g.story.post(0); const s = checkTold(JSON.parse(JSON.stringify(g.story.told))); expect(s).toEqual(JSON.parse(JSON.stringify(g.story.told))); expect(checkTold(null).track).toEqual(['wages']);
    const odd = checkTold({ at: { wax: { g: 0, n: 99, got: [0, 7, 'x'] }, moon: { g: 0 } }, done: ['wages', 'sun', 'wages'], heard: 7, meal: 'boots', board: { day: 1, list: [{ i: 99 }, { i: 0, n: 50 }] }, track: ['lute', 'wax', 'wax', 7] }); expect(odd).toMatchObject({ at: { wax: { g: 0, n: 1, got: [0] } }, done: ['wages'], heard: [], meal: null, track: ['wax'] }); expect(odd.board!.list).toEqual([{ i: 0, n: 8 }]);
  });
});

describe('the list of quests', () => {
  it('holds five, the newest on top, and finished ones leave it', () => {
    const S = new Story(undefined, 5); S.done.add('wages'); S.track = []; delete S.at.wages; const L = QUEST_IDS.filter((q) => q !== 'wages'); for (const q of L) S.at[q] = { g: 0, n: 0, got: [] }; for (const q of L.slice(0, TRACK)) expect(S.toggle(q)).toBe(true); expect(S.toggle(L[TRACK]!)).toBe(false); expect(S.track).toEqual(L.slice(0, TRACK));
    expect(S.toggle(L[1]!)).toBe(true); expect(S.track.length).toBe(TRACK - 1); const f = S.track[0]!; while (S.at[f]) S.next(f); expect(S.track).not.toContain(f); expect(S.follow).toBe(S.track[0]);
  });
  it('every quest on it has a place on the map', () => { const g = new Fight(9, 'warden'), S = g.story; S.done.add('wages'); delete S.at.wages; S.track = []; for (const q of ['count', 'wax', 'hammer'] as const) S.start(q); expect(S.track).toEqual(['hammer', 'wax', 'count']); expect(g.goalsIn('kingsacre').map((p) => p.n)).toEqual([1, 2, 3]); expect(g.goalsIn('cross').length).toBe(3); });
});

describe('the hours of the day', () => {
  it('pass faster in the dark, and a new morning brings new things without bringing anybody back', () => {
    const g = new Fight(9, 'warden', true, 0, undefined, undefined, { clock: 20.4 }); let night = 0, light = 0; const p = g.packs[0]!; for (const f of g.foes) if (f.pack === p.id) { f.poor = true; g.kill(f, [0, 1, 0], false); } g.spoils.opened.add('barley'); const lvl = g.foes.find((f) => f.pack === 'gate')!.lvl;
    while (!g.day) { g.step(REST); if (dark(g.clock)) night += STEP; else light += STEP; } expect(night / 60).toBeCloseTo(TIME.dark, 0); expect(light).toBeLessThan(60); expect(g.clock).toBeCloseTo(TIME.dawn, 1); expect(g.round).toBe(0); expect(p.state).toBe('done'); expect(g.spoils.opened.size).toBe(0); expect(g.foes.find((f) => f.pack === 'gate')!.lvl).toBe(lvl);
  }, 30000);
  it('fly by once the field is quiet, and then everybody is back', () => { for (const clock of [6.5, 13, 23]) { const g = new Fight(9, 'warden', true, 0, undefined, undefined, { clock }); for (const f of g.foes.filter((q) => q.alive && !q.straw)) { f.poor = true; g.kill(f, [0, 1, 0], false); } let last = 0; for (let t = 0; t < 12 && !g.round; t += STEP) { last = g.clock; g.step(REST); } expect(g.round).toBe(1); expect(g.day).toBe(1); expect(Math.abs(last - TIME.wake)).toBeLessThan(0.1); expect(g.packs.every((q) => q.state === 'idle')).toBe(true); } });
});

describe('the board', () => {
  it('has three different jobs every day, the same ones when you look twice', () => { const S = new Story(undefined, 5), seen = new Set<string>(); for (let d = 0; d < 40; d++) { const L = S.post(d).list.map((n) => n.i); expect(new Set(L).size).toBe(3); for (const i of L) seen.add(JOBS[i]!.job.k); expect(S.post(d).list.map((n) => n.i)).toEqual(L); } expect(seen.size).toBe(4); });
  it('pays once', () => { const g = new Fight(9, 'warden'), S = g.story; S.post(0); for (const f of g.foes.filter((q) => q.alive && !q.straw)) { f.poor = true; g.kill(f, [0, 1, 0], false); } run(g, STEP * 2); const ok = S.board!.list.findIndex((n) => JOBS[n.i]!.job.k !== 'chests'), c = g.gear.coins; expect(S.due).toBeGreaterThan(0); expect(g.collect(ok)).toBe(true); expect(g.gear.coins).toBeGreaterThan(c); expect(g.collect(ok)).toBe(false); });
});

describe('the forge', () => {
  const own = () => { const G = new Gear('warden'); G.add(make(rng(8), { lvl: 6, rare: 3, party: ['warden'], kind: 'chest' })); G.scrap = 500; G.coins = 5000; return G; };
  it('goes to five with scrap alone, and to twenty once there is iron', () => { const G = own(), i = G.bag[0]!, a = armourOf(i); for (let n = 0; n < TEMPER.early; n++) { expect(G.betterCost(i).mats).toEqual([]); expect(G.better(i.id)).toBe(true); } expect(G.better(i.id)).toBe(false); G.all.iron = true; expect(G.better(i.id)).toBe(false); for (const m of ORES) G.pouch[m] = 99; G.coins = 99999; let last = 0; while (i.up! < TEMPER.most) { const c = G.betterCost(i).coins; expect(c).toBeGreaterThan(last); last = c; expect(G.better(i.id)).toBe(true); } expect(G.better(i.id)).toBe(false); expect(armourOf(i)).toBeGreaterThan(a * 1.45); expect(checkItem(JSON.parse(JSON.stringify(i)))).toEqual(JSON.parse(JSON.stringify(i))); });
  it('changes one stat and no other', () => { const G = own(), i = G.bag[0]!, was = structuredClone(i.stats); expect(G.turn(i.id, 1, rng(3))).toBe(true); expect(i.turn!.offer!.length).toBe(2); expect(G.turn(i.id, 1, rng(4))).toBe(false); for (const [s] of i.turn!.offer!) expect(was.filter((_, n) => n !== 1).some(([q]) => q === s)).toBe(false); const pick = i.turn!.offer![1]!; expect(checkItem(JSON.parse(JSON.stringify(i)))!.turn).toEqual(i.turn); expect(G.choose(i.id, 1)).toBe(true); expect(i.stats[1]).toEqual(pick); expect(i.stats[0]).toEqual(was[0]); expect(G.turn(i.id, 0, rng(5))).toBe(false); expect(G.turn(i.id, 1, rng(5))).toBe(true); expect(G.choose(i.id, -1)).toBe(true); expect(i.stats[1]).toEqual(pick); });
  it('takes things apart, but not what is locked or worn', () => { const G = own(); G.scrap = 0; const i = G.bag[0]!; G.lock(i.id); expect(G.apart(i.id)).toBe(0); G.lock(i.id); expect(G.apart(i.id)).toBe(FORGE.scrap[3]); expect(G.bag.length).toBe(0); expect(G.apart(G.worn.chest!.id)).toBe(0); });
  it('nothing is free', () => { const G = own(); G.scrap = G.coins = 0; const i = G.bag[0]!; expect(G.better(i.id) || G.turn(i.id, 0, rng(1))).toBe(false); });
});
it('two traders have different things and keep them apart', () => { const G = new Gear('cantor'), a = G.open(0, 5), b = G.open(0, 5, 1, 'gerrit'); expect(a.goods.length).toBe(4); expect(b.goods.length).toBe(6); expect(b.goods[0]).not.toEqual(a.goods[0]); G.coins = 999; expect(G.buy(1)).toBeTruthy(); expect(G.stalls.gerrit!.goods[1]).toBeNull(); expect(G.stalls.hob!.goods[1]).toBeTruthy(); });
