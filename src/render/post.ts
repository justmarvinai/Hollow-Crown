/** Final picture: ambient occlusion, bloom, film curve and the summer grade. */
import * as THREE from 'three/webgpu';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { T, sst, type Node } from './tsl';
import type { Quality } from './world';

const { Fn, cos, dot, float, If, length, Loop, max, min, mix, pass, perspectiveDepthToViewZ, pow, renderOutput, saturate, screenSize, screenUV, sin, sqrt, texture, uniform, vec2, vec3, vec4 } = T;
export type Post = { /** size = share of the full width the world is drawn at; the rest is made up by sharp upscaling */ render: (size: number) => void; flash: { value: number }; hurt: { value: number }; /** 0 to 1: light in your eyes */ glare: { value: number }; /** 0 to 1: how far everything well behind or before `focus` metres is out of focus, for a close look at somebody */ soft: { value: number }; focus: { value: number }; dispose: () => void };

export function makePost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, q: Quality, /** 0 by day, 1 at night */ night: Node = float(0)): Post {
  // light without a fourth channel takes half the memory, which is what large screens run out of first
  const sp = pass(scene, camera, { samples: q.samples }) as any, sheet = sp.renderTarget.texture as THREE.Texture; if ((renderer.backend as any).gl?.getExtension('EXT_color_buffer_float')) { sheet.internalFormat = 'R11F_G11F_B10F' as any; } /* leave `format` at four channels: with three the shaders write no opacity, and water, smoke and dust vanish */
  // one broken pixel would grow into a black square in the glow, so nothing below zero or above five gets through
  const flash = uniform(0), hurt = uniform(0), glare = uniform(0), soft = uniform(0), focus = uniform(2.4), near = uniform(camera.near), far = uniform(camera.far); let lit: Node = min(max(vec3(0), sp.getTextureNode('output').rgb), vec3(5)), g: any = null, b: any = null; const glow = lit;
  // out of focus: rings of samples round the point, those on somebody in front left out so that nobody gets a halo. Costs nothing while soft is 0
  const sheetN = sp.getTextureNode('output'), depthN = sp.getTextureNode('depth'), away = (uv: Node): Node => { const z = perspectiveDepthToViewZ(depthN.sample(uv).r, near, far).negate(); return max(saturate(z.sub(focus.add(0.55)).div(focus.mul(1.6))), saturate(focus.mul(0.74).sub(z).div(focus.mul(0.4)))); };
  lit = Fn(() => { const c = glow.toVar(); /* not `lit`: this runs later, when `lit` is already something else */ If(soft.greaterThan(0.004), () => { const uv = screenUV.toVar(), k = away(uv).mul(soft).toVar(); If(k.greaterThan(0.01), () => { const sum = vec4(c, 1).toVar(), px = vec2(screenSize.y.div(screenSize.x), 1).mul(k.mul(0.0165)); Loop(44, ({ i }: any) => { const n = float(i).add(0.5), a = n.mul(2.39996), at = uv.add(vec2(cos(a), sin(a)).mul(sqrt(n.div(44))).mul(px)), w = away(at).mul(1.4).add(0.015); sum.addAssign(vec4(min(max(vec3(0), sheetN.sample(at).rgb), vec3(1.25)), 1).mul(w)); }); c.assign(sum.rgb.div(sum.w)); }); }); return c; })();
  if (q.ao) { g = ao(sp.getTextureNode('depth'), null as any, camera as any); g.radius.value = 0.5; g.scale.value = 1.2; g.samples.value = 9; g.resolutionScale = 0.5; const shade = (n: Node) => n.mul(mix(vec3(0.46, 0.43, 0.52), vec3(1), pow(g.getTextureNode().r, 1.4))); lit = mix(shade(lit), lit, saturate(soft.mul(away(screenUV)).mul(1.5))); }
  if (q.bloom) { b = bloom(vec4(glow, 1) as any, 0.3, 0.68, 1.05); lit = lit.add(b.rgb); } const ldr = renderOutput(vec4(lit, 1), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
  const pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false;
  pipe.outputNode = Fn(() => {
    const c = ldr.rgb.toVar(), l = dot(c, vec3(0.299, 0.587, 0.114)); c.assign(mix(mix(vec3(l), vec3(0.88, 0.98, 1.2).mul(l), night), c, mix(float(1.16), sst(0.02, 0.62, max(c.r, c.b.mul(0.8))).mul(0.6).add(0.54), night))); /* by moonlight eyes hardly see colours, only near a lamp */ c.assign(c.sub(0.5).mul(1.1).add(0.5)); c.addAssign(vec3(-0.012, 0.004, 0.028).mul(sst(0.45, 0, l))); c.addAssign(vec3(0.03, 0.013, -0.025).mul(sst(0.45, 1, l)));
    const p = screenUV.sub(0.5).mul(vec2(1, 0.86)), v = length(p); c.mulAssign(sst(0.95, 0.28, v).mul(0.36).add(0.64)); c.assign(mix(c, vec3(0.62, 0.05, 0.03), sst(0.3, 0.72, v).mul(hurt))); c.addAssign(vec3(1, 0.94, 0.8).mul(flash)); c.assign(mix(c, vec3(1, 0.93, 0.72), glare.mul(sst(0.62, 0.1, v).mul(0.45).add(0.4)).mul(0.8))); return vec4(saturate(c), float(1));
  })();
  const small = new THREE.RenderTarget(8, 8, { depthBuffer: false }), up = new THREE.RenderPipeline(renderer); small.texture.minFilter = small.texture.magFilter = THREE.LinearFilter; up.outputColorTransform = false; up.outputNode = fsr1(texture(small.texture) as any, 0.45) as any;
  const full = new THREE.Vector2(); let was = 1;
  return { flash, hurt, glare, soft, focus, dispose: () => { pipe.dispose(); up.dispose(); small.dispose(); }, render: (size) => { near.value = camera.near; far.value = camera.far; if (b) b.strength.value = 0.3 * (1 - 0.6 * soft.value); /* white cloth in the sun would glow like a lamp up close */
    if (size !== was) { was = size; sp.setResolutionScale(size); if (g) g.resolutionScale = 0.5 * size; if (b) b.setResolutionScale(0.5 * size); } if (size >= 1) { pipe.render(); return; }
    renderer.getDrawingBufferSize(full); small.setSize(Math.floor(full.x * size), Math.floor(full.y * size)); renderer.setRenderTarget(small); pipe.render(); renderer.setRenderTarget(null); up.render();
  } };
}
