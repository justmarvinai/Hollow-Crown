import { describe, expect, it } from 'vitest';
import { read, Saves, SLOTS, VERSION } from '../src/app/save';
import { DEFAULT } from '../src/content/look';
const box = (start: string | null = null) => { let v = start; return { getItem: () => v, setItem: (_: string, x: string) => { v = x; }, get raw() { return v; } }; };

describe('saves', () => {
  it('starts empty and survives rubbish', () => { for (const x of [null, '', '{', '7', 'null', '[]', '{"v":99,"list":[]}', '{"v":1,"list":[null,3,{"look":{"cls":"wizard"}}]}']) expect(read(x)).toEqual({ v: VERSION, last: null, list: [] }); });
  it('keeps a character through writing and reading', () => { const b = box(), s = new Saves(b); const c = s.add({ ...DEFAULT.reaver, name: 'Sib' }); c.day = 2; c.home = 'candles'; c.seen = ['pond']; c.walked = 'ab'; c.mark = [3, -4]; s.write(); const t = new Saves(b); expect(t.last).toEqual(c); });
  it('brings the first format up to date', () => { const f = read(JSON.stringify({ look: { ...DEFAULT.cantor, name: 'Nell' } })); expect(f.v).toBe(VERSION); expect(f.list[0]).toMatchObject({ look: { cls: 'cantor', name: 'Nell' }, day: 0, home: 'cart' }); expect(f.last).toBe('first'); });
  it('repairs what makes no sense', () => { const f = read(JSON.stringify({ v: 1, last: 'gone', list: [{ id: 'a', look: { ...DEFAULT.warden, face: 99, name: 'x'.repeat(60) }, day: -3, home: 'moon', seen: ['pond', 'atlantis'], mark: ['a', 1] }] })); expect(f.last).toBe('a'); expect(f.list[0]).toMatchObject({ day: 0, home: 'cart', seen: ['pond'], mark: null }); expect(f.list[0]!.look.face).toBe(DEFAULT.warden.face); expect(f.list[0]!.look.name.length).toBe(18); });
  it('deleting moves on to the next one', () => { const s = new Saves(box()); s.add(DEFAULT.warden); const b = s.add(DEFAULT.cantor); expect(s.last).toBe(b); s.drop(b.id); expect(s.last?.look.cls).toBe('warden'); for (let i = 0; i < SLOTS - 1; i++) s.add(DEFAULT.reaver); expect(s.full).toBe(true); });
});
