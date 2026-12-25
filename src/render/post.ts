/** Final picture: ambient occlusion, bloom, film curve and the summer grade. */
import * as THREE from 'three/webgpu';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { T, sst, type Node } from './tsl';
import type { Quality } from './world';

const { Fn, dot, float, length, max, min, mix, pass, pow, renderOutput, saturate, screenUV, texture, uniform, vec2, vec3, vec4 } = T;
export type Post = { /** size = share of the full width the world is drawn at; the rest is made up by sharp upscaling */ render: (size: number) => void; flash: { value: number }; hurt: { value: number }; dispose: () => void };

export function makePost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.Camera, q: Quality): Post {
  // light without a fourth channel takes half the memory, which is what large screens run out of first
  const sp = pass(scene, camera, { samples: q.samples }) as any, sheet = sp.renderTarget.texture as THREE.Texture; if ((renderer.backend as any).gl?.getExtension('EXT_color_buffer_float')) { sheet.internalFormat = 'R11F_G11F_B10F' as any; } /* leave `format` at four channels: with three the shaders write no opacity, and water, smoke and dust vanish */
  // one broken pixel would grow into a black square in the glow, so nothing below zero or above five gets through
  const flash = uniform(0), hurt = uniform(0); let lit: Node = min(max(vec3(0), sp.getTextureNode('output').rgb), vec3(5)), g: any = null, b: any = null;
  if (q.ao) { g = ao(sp.getTextureNode('depth'), null as any, camera as any); g.radius.value = 0.5; g.scale.value = 1.2; g.samples.value = 9; g.resolutionScale = 0.5; lit = lit.mul(mix(vec3(0.46, 0.43, 0.52), vec3(1), pow(g.getTextureNode().r, 1.4))); }
  if (q.bloom) { b = bloom(vec4(lit, 1) as any, 0.3, 0.68, 1.05); lit = lit.add(b.rgb); } const ldr = renderOutput(vec4(lit, 1), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
  const pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false;
  pipe.outputNode = Fn(() => {
    const c = ldr.rgb.toVar(), l = dot(c, vec3(0.299, 0.587, 0.114)); c.assign(mix(vec3(l), c, 1.16)); c.assign(c.sub(0.5).mul(1.1).add(0.5)); c.addAssign(vec3(-0.012, 0.004, 0.028).mul(sst(0.45, 0, l))); c.addAssign(vec3(0.03, 0.013, -0.025).mul(sst(0.45, 1, l)));
    const p = screenUV.sub(0.5).mul(vec2(1, 0.86)), v = length(p); c.mulAssign(sst(0.95, 0.28, v).mul(0.36).add(0.64)); c.assign(mix(c, vec3(0.62, 0.05, 0.03), sst(0.3, 0.72, v).mul(hurt))); c.addAssign(vec3(1, 0.94, 0.8).mul(flash)); return vec4(saturate(c), float(1));
  })();
  const small = new THREE.RenderTarget(8, 8, { depthBuffer: false }), up = new THREE.RenderPipeline(renderer); small.texture.minFilter = small.texture.magFilter = THREE.LinearFilter; up.outputColorTransform = false; up.outputNode = fsr1(texture(small.texture) as any, 0.45) as any;
  const full = new THREE.Vector2(); let was = 1;
  return { flash, hurt, dispose: () => { pipe.dispose(); up.dispose(); small.dispose(); }, render: (size) => {
    if (size !== was) { was = size; sp.setResolutionScale(size); if (g) g.resolutionScale = 0.5 * size; if (b) b.setResolutionScale(0.5 * size); } if (size >= 1) { pipe.render(); return; }
    renderer.getDrawingBufferSize(full); small.setSize(Math.floor(full.x * size), Math.floor(full.y * size)); renderer.setRenderTarget(small); pipe.render(); renderer.setRenderTarget(null); up.render();
  } };
}
