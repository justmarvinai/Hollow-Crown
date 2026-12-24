/** Sends part of a picture to the graphics card. The engine only knows "all of it", which for the marks in the grass is more than a megabyte per frame. */
import * as THREE from 'three/webgpu';
let card: THREE.WebGPURenderer | null = null;
export const link = (r: THREE.WebGPURenderer) => { card = r; };
export function patch(t: THREE.DataTexture, x: number, y: number, w: number, h: number) {
  const b = card?.backend as any, d = b?.has?.(t) ? b.get(t) : null, im = t.image as { data: Uint8Array | Float32Array; width: number }; if (!d?.textureGPU) { t.needsUpdate = true; return; }
  const gl = b.gl as WebGL2RenderingContext, f = im.data instanceof Float32Array; b.state.bindTexture(gl.TEXTURE_2D, d.textureGPU); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, im.width);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, f ? gl.FLOAT : gl.UNSIGNED_BYTE, im.data as any, (y * im.width + x) * 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); b.state.unbindTexture();
}
