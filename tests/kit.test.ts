import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CUT, lay } from '../src/ui/cut';
import { rosette, sceneSvg } from '../src/ui/veil';
import { GLYPHS } from '../src/ui/signs';

const CSS = ['style', 'hud', 'own'].map((n) => readFileSync(`src/ui/${n}.css`, 'utf8')).join('\n');
describe('the frames of the interface', () => {
  it('are drawn without a hole in the numbers', () => { for (const [n, f] of [...Object.entries(CUT), ['scene', sceneSvg], ['rosette', rosette]] as [string, () => string][]) { const s = f(); expect(s, n).toMatch(/^<svg .*<\/svg>$/s); expect(s, n).not.toMatch(/NaN|undefined|Infinity/); } });
  it('exist for everything the style sheets ask for', () => { const has = new Set(['--c-scene', '--c-rosette']); lay({ setProperty: (k: string) => void has.add(k) }); const asked = new Set([...CSS.matchAll(/var\((--c-[\w]+)/g)].map((m) => m[1]!)); expect(asked.size).toBeGreaterThan(20); for (const a of asked) expect(has.has(a), a).toBe(true); });
  it('never animate anything the browser would have to lay out again', () => { for (const [, body] of CSS.matchAll(/@keyframes \w+ \{((?:[^{}]*\{[^{}]*\})*)/g)) for (const [, p] of body!.matchAll(/([a-z-]+):/g)) expect(['opacity', 'translate', 'scale', 'rotate', 'filter', 'transform']).toContain(p); });
  it('use pictures that are there', () => { for (const [, f] of CSS.matchAll(/url\('\.\.\/\.\.\/(assets\/ui\/[\w.]+)'\)/g)) expect(() => readFileSync(f!)).not.toThrow(); });
  it('have a sign for every name', () => { for (const [n, d] of Object.entries(GLYPHS)) expect(d.length, n).toBeGreaterThan(5); });
});
