/** F3: how fast the game really runs on this machine, as a text the player can send. */
import { TEXT } from '../content/text';
import type { Stage } from '../render/stage';
export class Perf {
  private el = document.createElement('div'); private pre = document.createElement('pre'); private cv = document.createElement('canvas'); private t: number[] = []; private cpu: number[] = []; on = false; private wait = 0; private gpu = '';
  constructor(private st: Stage, private info: () => string) {
    this.el.id = 'perf'; this.el.className = 'panel'; const h = document.createElement('b'); h.textContent = TEXT.perf.title; const b = document.createElement('button'); b.textContent = TEXT.perf.copy; b.onclick = async () => { try { await navigator.clipboard.writeText(this.report()); } catch { const a = document.createElement('textarea'); a.value = this.report(); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = TEXT.perf.copied; setTimeout(() => (b.textContent = TEXT.perf.copy), 1800); }; this.cv.width = 240; this.cv.height = 54; this.el.append(h, this.pre, this.cv, b); document.body.append(this.el);
    try { const gl = (st.renderer.backend as any).gl as WebGL2RenderingContext, e = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { this.gpu = 'unknown'; }
  }
  toggle() { this.on = !this.on; this.el.classList.toggle('on', this.on); }
  add(frame: number, cpu: number) { this.t.push(frame); this.cpu.push(cpu); if (this.t.length > 600) { this.t.shift(); this.cpu.shift(); } if (this.on && (this.wait -= frame) <= 0) { this.wait = 400; this.pre.textContent = this.lines().join('\n'); this.graph(); } }
  /** typical frame time over the last n frames, ms */
  typical(n = 45) { const a = this.t.slice(-n).sort((x, y) => x - y); return a[a.length >> 1] ?? 16; }
  private lines() { const s = [...this.t].sort((a, b) => b - a), avg = s.reduce((a, b) => a + b, 0) / Math.max(1, s.length), low = s.slice(0, Math.max(1, Math.ceil(s.length / 100))).reduce((a, b) => a + b, 0) / Math.max(1, Math.ceil(s.length / 100)), c = this.cpu.reduce((a, b) => a + b, 0) / Math.max(1, this.cpu.length), r = this.st.renderer.info.render, w = this.st.canvas; return [`${(1000 / avg).toFixed(0)} fps average, ${(1000 / low).toFixed(0)} fps worst 1%`, `${avg.toFixed(1)} ms per frame, ${c.toFixed(1)} ms of it game code`, `${w.width} x ${w.height}, window ${innerWidth} x ${innerHeight}, pixel ratio ${devicePixelRatio}`, `${r.drawCalls ?? (r as any).calls} draw calls, ${((r.triangles ?? 0) / 1e6).toFixed(2)} M triangles`, this.info(), this.gpu]; }
  report() { return ['Hollow Crown speed report', ...this.lines(), navigator.userAgent].join('\n'); }
  private graph() { const c = this.cv.getContext('2d')!; c.clearRect(0, 0, 240, 54); c.fillStyle = '#6d5a3a'; for (const f of [60, 120]) c.fillRect(0, 54 - (1000 / f) * 1.6, 240, 1); const n = this.t.slice(-240); n.forEach((t, i) => { c.fillStyle = t > 1000 / 55 ? '#c8503c' : '#8fb0f2'; const h = Math.min(54, t * 1.6); c.fillRect(i, 54 - h, 1, h); }); }
}
