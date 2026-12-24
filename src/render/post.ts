/** Final picture: ambient occlusion, bloom, film curve and the summer grade. */
import * as THREE from 'three/webgpu';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { T, sst, type Node } from './tsl';
import type { Quality } from './world';

const { Fn, dot, float, length, min, mix, mrt, normalView, output, pass, pow, renderOutput, saturate, screenUV, uniform, vec2, vec3, vec4 } = T;
export type Post = { render: () => void; flash: { value: number }; hurt: { value: number }; dispose: () => void };

/** Effects are light in the air: they must not write surface directions, or the contact shading under them goes black. */
export function airborne(o: THREE.Object3D) { const m = mrt({ normal: vec4(0, 0, 0, 0) }) as any; m.setBlendMode('normal', new THREE.BlendMode(THREE.MaterialBlending)); o.traverse((c) => { const t = (c as THREE.Mesh).material as any; if (t?.transparent) t.mrtNode = m; }); }

export function makePost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.Camera, q: Quality): Post {
  const sp = pass(scene, camera, { samples: q.samples }); const flash = uniform(0), hurt = uniform(0); let lit: Node;
  if (q.ao) { const out = mrt({ output, normal: vec4(normalView, 1) }) as any; out.setBlendMode('normal', new THREE.BlendMode(THREE.MaterialBlending)); sp.setMRT(out); const g = ao(sp.getTextureNode('depth'), sp.getTextureNode('normal'), camera as any) as any; g.radius.value = 0.5; g.scale.value = 1.2; g.samples.value = 10; g.resolutionScale = 0.5; lit = min(sp.getTextureNode('output').rgb, vec3(5)).mul(mix(vec3(0.46, 0.43, 0.52), vec3(1), pow(g.getTextureNode().r, 1.4))); }
  else lit = min(sp.getTextureNode('output').rgb, vec3(5));
  const hdr: Node = q.bloom ? lit.add((bloom(vec4(lit, 1) as any, 0.3, 0.68, 1.05) as any).rgb) : lit; const ldr = renderOutput(vec4(hdr, 1), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
  const pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false;
  pipe.outputNode = Fn(() => {
    const c = ldr.rgb.toVar(), l = dot(c, vec3(0.299, 0.587, 0.114)); c.assign(mix(vec3(l), c, 1.16)); c.assign(c.sub(0.5).mul(1.1).add(0.5)); c.addAssign(vec3(-0.012, 0.004, 0.028).mul(sst(0.45, 0, l))); c.addAssign(vec3(0.03, 0.013, -0.025).mul(sst(0.45, 1, l)));
    const p = screenUV.sub(0.5).mul(vec2(1, 0.86)), v = length(p); c.mulAssign(sst(0.95, 0.28, v).mul(0.36).add(0.64)); c.assign(mix(c, vec3(0.62, 0.05, 0.03), sst(0.3, 0.72, v).mul(hurt))); c.addAssign(vec3(1, 0.94, 0.8).mul(flash)); return vec4(saturate(c), float(1));
  })(); return { render: () => pipe.render(), flash, hurt, dispose: () => pipe.dispose() };
}
