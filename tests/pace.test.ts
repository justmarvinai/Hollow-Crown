/** The rhythm the picture keeps, played on made-up computers. */
import { expect, test } from 'vitest';
import { ladder, Pace } from '../src/app/pace';

/** a computer: ms on the graphics card at full size, ms of code, monitor. Returns what the player saw in the last ten seconds */
function live(hz: number, card: (t: number) => number, code: number | (() => number) = 4, secs = 90, timer = true, resize = true) {
  const p = new Pace(resize); let t = 0, shown = 0, last = 0, free = 0, changes = 0; const gaps: number[] = [], sizes: number[] = [], when: number[] = [];
  while (t < secs * 1000) { // the card works on one picture at a time; a refresh passes without a new callback while it is behind
    const beat = 1000 / hz; let next = t + beat; while (next < free - beat * 1.5) next += beat; const one = next - t; t = next; if (!p.beat(one)) continue; const gap = t - last; last = t; const q = p.step.size, ms = card(t / 1000) * (0.25 + 0.75 * q * q); const c = typeof code === 'number' ? code : code(); free = Math.max(free, t) + Math.max(ms, c); if (t > (secs - 10) * 1000) { gaps.push(gap); sizes.push(q); } shown++;
    if (p.frame(gap, c, timer ? ms : -1)) { changes++; when.push(t / 1000); } }
  void shown; const s = [...gaps].sort((a, b) => a - b), m = s[s.length >> 1]!; return { fps: 1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length), even: gaps.filter((g) => Math.abs(g - m) < 1).length / gaps.length, size: Math.min(...sizes), changes, when, p };
}
test('the ladder never offers less than sixty on a fast monitor and only shrinks when it has to', () => {
  expect(ladder(60).map((s) => s.size)).toEqual([1, 0.87, 0.77, 0.67, 0.59]); expect(ladder(180).map((s) => 180 / s.every)).toEqual([180, 90, 90, 90, 60, 60, 60, 60, 60]); expect(ladder(144).every((s) => 144 / s.every >= 57)).toBe(true);
});
test('a strong computer keeps full size and the full rhythm of its monitor', () => { for (const hz of [60, 144, 180]) { const r = live(hz, () => 3, 2.5); expect(r.p.hz).toBe(hz); expect(r.size).toBe(1); expect(r.even).toBeGreaterThan(0.98); expect(r.changes).toBeLessThan(4); } });
test('eight milliseconds on a 180 Hz monitor: ninety even pictures, sharp or nearly', () => { const r = live(180, () => 8); expect(r.fps).toBeGreaterThan(88); expect(r.fps).toBeLessThan(92); expect(r.even).toBeGreaterThan(0.97); expect(r.size).toBeGreaterThanOrEqual(0.87); });
test('a weak computer still gets sixty, by drawing smaller', () => { for (const hz of [60, 180]) { const r = live(hz, () => 22); expect(r.fps).toBeGreaterThan(57); expect(r.size).toBeLessThan(0.9); expect(r.even).toBeGreaterThan(0.95); } });
test('a load that comes and goes does not make it restless', () => { const r = live(60, (t) => (Math.floor(t / 7) % 2 ? 18 : 9), 4, 240); expect(r.changes).toBeLessThan(9); });
test('without a clock on the graphics card it still finds a steady rhythm', () => { const r = live(60, () => 24, 4, 60, false); expect(r.fps).toBeGreaterThan(55); });
test('told not to shrink, it never does', () => { const r = live(180, () => 22, 4, 60, true, false); expect(r.size).toBe(1); });
test('one picture in ten that takes twice as long is stutter, so it picks a rhythm where even those fit', () => { let n = 0; const r = live(180, () => 3, () => (++n % 10 ? 3.4 : 7.4)); expect(r.even).toBeGreaterThan(0.98); expect(r.size).toBe(1); expect(r.fps).toBeGreaterThan(88); n = 0; expect(live(60, () => 6, () => (++n % 10 ? 7 : 13)).size).toBe(1); });
test('it never goes up while somebody is fighting', () => { const p = new Pace(); let n = 0; const run = (secs: number, card: number, calm: boolean) => { for (let i = 0; i < secs * 60; i++) { p.beat(1000 / 60); if (p.frame(1000 / 60, 4, card * p.step.size ** 2, calm)) n++; } }; run(8, 24, false); expect(p.step.size).toBeLessThan(0.9); n = 0; run(60, 5, false); expect(n).toBe(0); run(60, 5, true); expect(p.step.size).toBe(1); });
