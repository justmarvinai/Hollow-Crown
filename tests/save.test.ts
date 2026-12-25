import { describe, expect, it } from 'vitest';
import { pack, read, Saves, SLOTS, unpack, VERSION } from '../src/app/save';
import { DEFAULT } from '../src/content/look';
import { Company } from '../src/sim/company';
import { Gear, make, starter } from '../src/sim/gear';
import { rng } from '../src/sim/math';
import { FRESH } from '../src/sim/story';
const box = (start: string | null = null) => { let v = start; return { getItem: () => v, setItem: (_: string, x: string) => { v = x; }, get raw() { return v; } }; };

describe('saves', () => {
  it('starts empty and survives rubbish', () => { for (const x of [null, '', '{', '7', 'null', '[]', '{"v":99,"list":[]}', '{"v":1,"list":[null,3,{"look":{"cls":"wizard"}}]}']) expect(read(x)).toEqual({ v: VERSION, last: null, list: [], box: [] }); });
  it('keeps a character through writing and reading', () => { const b = box(), s = new Saves(b); const c = s.add({ ...DEFAULT.reaver, name: 'Sib' }); c.day = 2; c.round = 1; c.clock = 21.5; c.home = 'candles'; c.seen = ['pond']; c.walked = { kingsacre: 'ab', cross: 'c' }; c.mark = { land: 'cross', at: [3, -4] }; s.write(); const t = new Saves(b); expect(t.last).toEqual(c); });
  it('brings the first format up to date', () => { const f = read(JSON.stringify({ look: { ...DEFAULT.cantor, name: 'Nell' } })); expect(f.v).toBe(VERSION); expect(f.list[0]).toMatchObject({ look: { cls: 'cantor', name: 'Nell' }, day: 0, home: 'cart' }); expect(f.last).toBe('first'); });
  it('repairs what makes no sense', () => { const f = read(JSON.stringify({ v: 1, last: 'gone', list: [{ id: 'a', look: { ...DEFAULT.warden, face: 99, name: 'x'.repeat(60) }, day: -3, home: 'moon', seen: ['pond', 'atlantis'], mark: ['a', 1] }] })); expect(f.last).toBe('a'); expect(f.list[0]).toMatchObject({ day: 0, home: 'cart', seen: ['pond'], mark: null }); expect(f.list[0]!.look.face).toBe(DEFAULT.warden.face); expect(f.list[0]!.look.name.length).toBe(18); });
  it('deleting moves on to the next one', () => { const s = new Saves(box()); s.add(DEFAULT.warden); const b = s.add(DEFAULT.cantor); expect(s.last).toBe(b); s.drop(b.id); expect(s.last?.look.cls).toBe('warden'); for (let i = 0; i < SLOTS - 1; i++) s.add(DEFAULT.reaver); expect(s.full).toBe(true); });
  it('gives characters from before loot the set they were wearing', () => { const f = read(JSON.stringify({ v: 1, last: 'a', list: [{ id: 'a', look: { ...DEFAULT.reaver, name: 'Peck' }, day: 4, home: 'candles', seen: ['pond'], walked: 'xy', mark: null, secs: 90, at: 5 }] })), c = f.list[0]!; expect(f.v).toBe(VERSION); expect(c).toMatchObject({ day: 4, home: 'candles', walked: { kingsacre: 'xy' }, secs: 90, opened: [], told: { ...FRESH(), deeds: ['cart'], rested: ['cart', 'candles'] } }); expect(c.gear).toMatchObject({ worn: starter('reaver'), bag: [], coins: 0 }); });
  it('gives characters from before the two bodies a body and a face of their own', () => {
    const old = (face: number) => ({ id: 'f' + face, look: { ...DEFAULT.warden, name: 'Ada', body: undefined, face, hair: 5, beard: 2, skin: 3 }, day: 2, home: 'cart', seen: [], secs: 9, at: 1 });
    const f = read(JSON.stringify({ v: 2, last: 'f3', list: [0, 1, 2, 3, 4, 5].map(old) })); expect(f.v).toBe(VERSION); expect(f.last).toBe('f3');
    expect(f.list.map((c) => [c.look.body, c.look.face])).toEqual([[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]]);
    for (const c of f.list) expect(c.look).toMatchObject({ name: 'Ada', hair: 5, beard: 2, skin: 3 });
    const odd = read(JSON.stringify({ v: 2, last: 'x', list: [{ id: 'x', look: { ...DEFAULT.cantor, face: 77 } }] })); expect(odd.list[0]!.look.face).toBe(DEFAULT.cantor.face);
  });
  it('gives characters from before Harrow Cross a town, and keeps their map, their pin and their trader', () => {
    const G = new Gear('reaver'), r = rng(8); for (let i = 0; i < 6; i++) G.add(make(r, { lvl: 3, rare: (i % 4) as 0, party: ['reaver'] })); G.coins = 212; const { scrap: _s, stalls: _t, ...gear } = structuredClone(G.owned) as any, goods = G.open(2, 9).goods.map((x) => structuredClone(x));
    const old = { v: 4, last: 'w', list: [{ id: 'w', look: { ...DEFAULT.reaver, name: 'Wyn' }, day: 2, home: 'candles', seen: ['pond', 'orchard'], walked: 'AAAAAB', mark: [12, -30], gear: { ...gear, stall: { day: 2, sacks: 1, goods } }, grown: { lvl: 9, xp: 40, main: 'str', keys: {}, panes: [] }, opened: ['c1'], secs: 5000, at: 7 }] };
    const f = read(JSON.stringify(old)), c = f.list[0]!; expect(f.v).toBe(VERSION); expect(f.box).toEqual([]); expect(c.walked).toEqual({ kingsacre: 'AAAAAB' }); expect(c.mark).toEqual({ land: 'kingsacre', at: [12, -30] }); expect(c.told).toEqual({ ...FRESH(), deeds: ['cart'], rested: c.told.rested });
    expect(c.gear.coins).toBe(212); expect(c.gear.bag.length).toBe(6); expect(c.gear.scrap).toBe(0); expect(c.gear.stalls.hob?.sacks).toBe(1); expect(c.gear.stalls.hob?.goods.length).toBe(goods.length); expect(c.gear).not.toHaveProperty('stall'); expect(c.day).toBe(2); expect(c.home).toBe('candles'); expect(read(JSON.stringify(f))).toEqual(f);
  });
  it('puts what older characters followed on their list and starts their clock', () => {
    const old = { v: 5, last: 'w', box: [], list: [{ id: 'w', look: { ...DEFAULT.reaver, name: 'Wyn' }, day: 3, told: { at: { wages: { g: 0, n: 0, got: [] }, wax: { g: 0, n: 0, got: [] } }, done: [], picks: {}, heard: [], board: null, meal: null, follow: 'wax' } }] }, c = read(JSON.stringify(old)).list[0]!;
    expect(c).toMatchObject({ day: 3, round: 3, clock: 9 }); expect(c.told.track).toEqual(['wax', 'wages']); expect(c.told).not.toHaveProperty('follow');
  });
  it('gives characters from before the companions an empty company, and keeps who has joined', () => {
    const old = { v: 5, last: 'w', box: [], list: [{ id: 'w', look: { ...DEFAULT.warden, name: 'Wyn' }, day: 2, home: 'candles', grown: { lvl: 9, xp: 40, main: 'str', keys: {}, panes: [] }, secs: 5000, at: 7 }] }, f = read(JSON.stringify(old)), c = f.list[0]!; expect(f.v).toBe(VERSION); expect(c.company).toEqual({ own: {}, out: [] }); expect(c.grown.lvl).toBe(9);
    const home = new Gear('warden', c.gear), C = new Company(home, c.company); C.join('hob', 9); C.join('maud', 9); C.stay('maud'); const H = C.all.hob!; expect(H.take('pockets', 9)).toBe(true); expect(H.take('knees', 9)).toBe(true); H.stance = 'wild'; H.fights = 7; home.add(make(rng(3), { lvl: 9, rare: 3, party: ['warden'], hands: { hammers: 'warden' }, base: 'hammers' })); expect(H.gear.wear(home.bag.at(-1)!.id)).toBe(true); c.company = C.kept; c.gear = home.owned;
    const d = read(JSON.stringify(f)).list[0]!; expect(d.company.out).toEqual(['hob']); expect(d.company.own.hob).toMatchObject({ role: 0, stance: 'wild', knacks: ['pockets', 'knees'], fights: 7, worn: { weapon: { base: 'hammers' } } }); expect(d.company).toEqual(c.company); expect(d.gear.bag.some((i) => i.base === 'axes')).toBe(true);
    const odd = read(JSON.stringify({ ...f, list: [{ ...c, company: { own: { hob: { role: 7, stance: 'angry', knacks: ['mule', 'dose', 'wide', 'moon'], fights: -4, worn: { weapon: { ...C.all.maud!.kept.worn.weapon } } }, tib: {} }, out: ['tib', 'hob', 'hob', 'maud'] } }] })).list[0]!.company; expect(Object.keys(odd.own)).toEqual(['hob']); expect(odd.out).toEqual(['hob']); expect(odd.own.hob).toMatchObject({ role: 0, stance: 'with', knacks: ['wide'], fights: 0, worn: { weapon: { base: 'axes' } } });
  });
  it('keeps everything you own', () => {
    const b = box(), s = new Saves(b), c = s.add({ ...DEFAULT.cantor, name: 'Nell' }), g = new Gear('cantor', c.gear), r = rng(4); for (let i = 0; i < 12; i++) g.add(make(r, { lvl: 1 + (i % 3), rare: (i % 5) as 0, party: ['cantor'] })); g.wear(g.bag.find((i) => i.base in { staff: 1, crook: 1, lantern: 1 } || i.base.includes('.'))!.id); g.lock(g.bag[2]!.id); g.junk(g.bag[3]!.id); g.coins = 77; g.open(0, 9); g.firsts.push('thresher'); g.luck = { dry: 4, gold: 11 };
    c.gear = g.owned; c.opened = ['floor']; s.write(); const t = new Saves(b).last!; expect(t).toEqual(c); expect(new Gear('cantor', t.gear).might()).toEqual(g.might());
  });
  it('gives a Reaver who used to shoot their axes, and keeps the crossbows in the bag', () => {
    const w = make(rng(3), { lvl: 9, rare: 4, party: ['harrier'], power: 'birds' }), c = (cls: 'reaver' | 'warden', weapon: unknown) => ({ id: cls, look: DEFAULT[cls], gear: { worn: { ...starter(cls), weapon }, bag: [], coins: 12 }, grown: { lvl: 9 } }), f = read(JSON.stringify({ v: 6, last: 'reaver', box: [], list: [c('reaver', w), c('warden', starter('warden').weapon)] })); expect(w.base).toBe('bows');
    expect(f.list[0]!.gear.worn.weapon!.base).toBe('axes'); expect(f.list[0]!.gear.bag).toHaveLength(1); expect(f.list[0]!.gear.bag[0]).toMatchObject({ base: 'bows', rare: 4, power: 'birds', lvl: 9 }); expect(f.list[0]!.gear.coins).toBe(12); expect(f.list[1]!.gear.worn.weapon!.base).toBe('sword'); expect(f.list[1]!.gear.bag).toHaveLength(0);
  });
  it('throws out items that make no sense and keeps the rest', () => {
    const good = make(rng(2), { lvl: 1, rare: 2, party: ['warden'] }), f = read(JSON.stringify({ v: 2, last: 'a', list: [{ id: 'a', look: DEFAULT.warden, gear: { worn: { weapon: { ...good, base: 'staff' }, chest: { base: 'moon.chest' }, charm1: { ...good, base: 'token', id: 5 } }, bag: [good, { base: 'spoon' }, null, { ...good, rare: 77, lvl: -3, stats: [['luck', 9], ['vit', 'x'], ['vit', 6]], power: 'ram' }], coins: 'lots' } }] })).list[0]!.gear;
    expect(f.worn.weapon!.base).toBe('sword'); expect(f.worn.chest!.base).toBe('warden.chest'); expect(f.worn.helm).toBeUndefined(); expect(f.worn.charm1!.base).toBe('token'); expect(f.bag.length).toBe(2); expect(f.bag[1]).toMatchObject({ lvl: 1, stats: [['vit', 6]] }); expect(new Set(f.bag.map((i) => i.id)).size).toBe(2); expect(f.coins).toBe(0);
  });
  it('moves a character to another computer as a file', () => { const a = new Saves(box()), c = a.add({ ...DEFAULT.warden, name: 'Hew' }); c.gear.coins = 31; const file = pack(c), b = new Saves(box()), n = b.take(unpack(file)!)!; expect(n).toMatchObject({ look: { name: 'Hew' }, gear: { coins: 31 } }); expect(b.last).toBe(n); expect(unpack('hello')).toBeNull(); while (!b.full) b.take(unpack(file)!); expect(b.take(unpack(file)!)).toBeNull(); });
  it('nobody had beaten an officer before there were any', () => {
    const f = read(JSON.stringify({ v: 7, last: 'w', box: [], list: [{ id: 'w', look: { ...DEFAULT.warden, name: 'Wyn' }, day: 3, home: 'cart', grown: { lvl: 9 }, told: { ...FRESH(), beaten: undefined, done: ['wages', 'count'], track: [] }, secs: 5, at: 7 }] })), t = f.list[0]!.told; expect(f.v).toBe(VERSION); expect(t.beaten).toEqual({}); expect(t.done).toEqual(['wages', 'count']);
    const won = (beaten: unknown) => read(JSON.stringify({ v: VERSION, last: 'w', box: [], list: [{ ...f.list[0], told: { ...t, beaten } }] })).list[0]!.told.beaten; expect(won({ reeve: { wins: 2, told: 5 } })).toEqual({ reeve: { wins: 2, told: 5 } }); expect(won({ reeve: { wins: 'x' }, king: { wins: 3 } })).toEqual({}); expect(won(7)).toEqual({});
  });
});
describe('version 9 to 10: the Upper Fields', () => {
  const old = (told: object, more: object = {}) => read(JSON.stringify({ v: 9, last: 'w', box: [], list: [{ id: 'w', look: { ...DEFAULT.warden, name: 'Wyn' }, day: 6, round: 5, home: 'candles', told: { ...FRESH(), deeds: undefined, rested: undefined, ...told }, secs: 5, at: 7, ...more }] })).list[0]!;
  it('nobody rides on the cart twice, and you can go back to where you rested', () => { const t = old({}).told; expect(t.deeds).toEqual(['cart']); expect(t.rested).toEqual(['cart', 'candles']); expect(t.at.barn).toBeUndefined(); });
  it('whoever was already sent to the Reeve finds the way open and hears what helps', () => { for (const told of [{ at: { reeve: { g: 0, got: [], n: 0 } } }, { done: ['reeve'], beaten: { reeve: { wins: 1, told: 0 } } }]) { const t = old(told).told; expect(t.deeds).toContain('gate'); for (const q of ['barn', 'mill', 'book'] as const) expect(t.at[q], q).toEqual({ g: 0, got: [], n: 0 }); } });
  it('keeps what was done, and only that', () => { const c = old({}), again = read(JSON.stringify({ v: VERSION, last: 'w', box: [], list: [{ ...c, told: { ...c.told, deeds: ['cart', 'barn', 'barn', 7], rested: ['horse', 'moon'] } }] })).list[0]!.told; expect(again.deeds).toEqual(['cart', 'barn']); expect(again.rested).toEqual(['cart', 'horse']); });
});
