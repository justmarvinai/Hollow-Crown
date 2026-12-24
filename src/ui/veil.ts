/** The deep blue behind every page that fills the screen: a castle one can only guess, a rose window drawn in light, and small lights drifting up. */
import { dataUrl, svg, type P } from './cut';
import { h } from './kit';

const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** towers and walls from left to right, far ones first */
function castle(seed: number, base: number, k: number, step: number): string {
  const r = rnd(seed); let d = ''; for (let x = -60; x < 1980; ) {
    const w = (34 + r() * 46) * k, c = 1 - Math.abs(x - 1330) / 1500, t = (120 + r() * 210 + 260 * Math.max(0, c) ** 2) * k, top = base - t, cone = w * (1.1 + r() * 0.7), o = w * 0.16, n = Math.max(2, Math.round(w / 15));
    d += `M${x | 0} 1090V${top | 0}`; if (r() > 0.3) d += `L${(x - o) | 0} ${(top - 6) | 0}L${(x + w / 2) | 0} ${(top - cone) | 0}L${(x + w + o) | 0} ${(top - 6) | 0}L${(x + w) | 0} ${top | 0}`; else for (let i = 0; i < n; i++) { const a = x + (w * i) / n, b = x + (w * (i + 0.55)) / n; d += `L${a | 0} ${(top - 13 * k) | 0}H${b | 0}V${top | 0}H${(x + (w * (i + 1)) / n) | 0}`; } d += `V1090Z`;
    const g = (30 + r() * step) * k, wall = base - (50 + r() * 60) * k; d += `M${(x + w) | 0} 1090V${wall | 0}`; for (let q = x + w, m = 11 * k; q < x + w + g; q += m * 2) d += `V${(wall - 8 * k) | 0}H${Math.min(q + m, x + w + g) | 0}V${wall | 0}H${Math.min(q + m * 2, x + w + g) | 0}`; d += `V1090Z`; x += w + g;
  } return d;
}
/** the lines of a rose window, twelve petals */
export function rosette(col = '#58c8ff'): string {
  const S = 1200, c = S / 2, at = (r: number, a: number): P => [c + Math.cos(a) * r, c + Math.sin(a) * r], T = Math.PI * 2; let d = ''; const ring = (r: number, n = 48) => { d += 'M' + Array.from({ length: n }, (_, i) => at(r, (i / n) * T).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z'; }; for (const r of [590, 566, 420, 404, 236, 150, 138]) ring(r);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * T, p = (r: number, o: number) => at(r, a + o).map((v) => v.toFixed(1)).join(' '); d += `M${p(150, 0)}L${p(404, 0)}M${p(420, 0)}L${p(520, 0.13)}L${p(566, 0)}L${p(520, -0.13)}ZM${p(236, 0)}L${p(320, 0.17)}L${p(404, 0.262)}M${p(236, 0)}L${p(320, -0.17)}L${p(404, -0.262)}M${p(470, 0.262)}L${p(500, 0.32)}L${p(530, 0.262)}L${p(500, 0.204)}Z`; } return svg(S, S, `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4"/>`);
}
export function sceneSvg(light = 1): string {
  const stops = (L: [number, string, number?][]) => L.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a * light}"`}/>`).join('');
  return svg(1920, 1080, `<rect width="1920" height="1080" fill="url(#a)"/><path d="${castle(77, 760, 1, 90)}" fill="url(#e)"/><path d="${castle(311, 960, 1.5, 150)}" fill="url(#f)"/><rect width="1920" height="1080" fill="url(#c)"/><rect width="1920" height="1080" fill="url(#b)"/><rect width="1920" height="1080" fill="url(#d)"/>`,
    `<linearGradient id="a" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#071a31'], [0.45, '#0b2b4b'], [0.8, '#0d3c62'], [1, '#0f4a74']])}</linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1">${stops([[0.66, '#1c7fb0', 0], [0.9, '#1c86b8', 0.2], [1, '#2496c8', 0.34]])}</linearGradient><radialGradient id="c" cx=".5" cy=".42" r=".6">${stops([[0, '#1a6ea8', 0.34], [1, '#1a6ea8', 0]])}</radialGradient><linearGradient id="e" gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="0" y2="800">${stops([[0, '#17507f', 0.62], [0.5, '#12446f', 0.42], [1, '#103e66', 0]])}</linearGradient><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="1010">${stops([[0, '#061d36', 0.72], [0.55, '#082440', 0.55], [1, '#0a2c4c', 0]])}</linearGradient><radialGradient id="d" cx=".5" cy=".46" r=".78">${stops([[0.5, '#030b18', 0], [1, '#030b18', 0.72]])}</radialGradient>`);
}
/** small lights on their way up. They only move and fade, which costs the graphics card next to nothing */
export function motes(n = 26): HTMLElement { const r = rnd(4711), e = h('div', 'motes'); for (let i = 0; i < n; i++) { const s = h('i'), t = 9 + r() * 14; s.style.cssText = `left:${(r() * 100).toFixed(1)}%;top:${(24 + r() * 80).toFixed(1)}%;--s:${(0.28 + r() * r() * 0.6).toFixed(2)}rem;--x:${(r() * 8 - 4).toFixed(1)}rem;animation-duration:${t.toFixed(1)}s;animation-delay:${(-r() * t).toFixed(1)}s`; e.append(s); } return e; }
export function lay2(root: { setProperty(k: string, v: string): void }) { root.setProperty('--c-scene', dataUrl(sceneSvg())); root.setProperty('--c-rosette', dataUrl(rosette())); }
export const veil = () => h('div', 'veil', h('i', 'turn'), motes());
