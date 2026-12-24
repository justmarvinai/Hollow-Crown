/** Asks the graphics card how long a picture really took. The answer comes a few pictures later; some browsers never give one. */
import type * as THREE from 'three/webgpu';
export class CardTimer {
  /** the last answer in ms, -1 = none */ ms = -1; private gl: WebGL2RenderingContext | null = null; private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null; private open: WebGLQuery | null = null; private wait: WebGLQuery[] = []; private spare: WebGLQuery[] = [];
  constructor(r: THREE.WebGPURenderer) { try { this.gl = (r.backend as any).gl; this.ext = this.gl!.getExtension('EXT_disjoint_timer_query_webgl2'); } catch { this.ext = null; } }
  begin() { const { gl, ext } = this; if (!gl || !ext || this.open || this.wait.length > 5) return; this.open = this.spare.pop() ?? gl.createQuery(); if (this.open) gl.beginQuery(ext.TIME_ELAPSED_EXT, this.open); }
  end() {
    const { gl, ext } = this; if (!gl || !ext) return; if (this.open) { gl.endQuery(ext.TIME_ELAPSED_EXT); this.wait.push(this.open); this.open = null; } const off = gl.getParameter(ext.GPU_DISJOINT_EXT) as boolean;
    while (this.wait.length && gl.getQueryParameter(this.wait[0]!, gl.QUERY_RESULT_AVAILABLE)) { const q = this.wait.shift()!; if (!off) { const ms = (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6; if (ms > 0) this.ms = ms; } this.spare.push(q); }
  }
}
