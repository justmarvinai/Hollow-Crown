import * as THREE from 'three/webgpu';
import { fog } from 'three/tsl';
import { loadKit, noiseTexture, height } from './data.js';
import { LOOKS, makeUniforms, applyLook, makeMaterials, makePost, fogNode, sunDir } from './looks.js';
import { buildScene } from './scene.js';

/** createLab({canvas, base, quality, webgl}) -> {set(look, view), render()} */
export async function createLab({ canvas, base = './', quality = 1, webgl = true, dpr = 1.5, onStep = () => {} }) {
  onStep('Loading models'); const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: webgl, powerPreference: 'high-performance' }); await renderer.init();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; const kit = await loadKit(base, onStep); onStep('Planting the field'); await new Promise((r) => setTimeout(r)); const U = makeUniforms(noiseTexture(), kit.leaf, kit.clouds); const W = buildScene(kit, quality);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.3, 1400); const cache = {}; const st = { look: null, view: 'field', drift: true }; let env = {};
  const target = new THREE.Vector3(), eye = new THREE.Vector3();
  const views = { field: () => { const p = innerWidth / innerHeight < 1 ? 1.3 : 1; eye.set(1.0, 13.1 * p, 10.4 * p); target.set(1.0, 0.7, -0.9); cam.fov = 34; }, battle: () => { const n = cam.aspect < 1; eye.set(n ? -1.2 : -2.9, 2.05, n ? 13.5 : 9.6); target.set(n ? 0.6 : 1.35, 2.35, -4); cam.fov = n ? 52 : 40; } };
  function size() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, dpr)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  async function set(look, view = st.view) {
    const L = LOOKS[look]; st.view = view; W.field.visible = view === 'field'; W.battle.visible = view === 'battle';
    if (look !== st.look) {
      st.look = look; applyLook(U, L); const c = (cache[look] ||= { mats: makeMaterials(U, look) }); for (const m of W.reg) m.material = c.mats[m.userData.mk];
      W.sun.color.set(L.sun[0]); W.sun.intensity = L.sun[1]; W.sun.position.copy(sunDir).multiplyScalar(48).add(new THREE.Vector3(0, 0, -2)); W.sun.target.position.set(0, 0, -2); W.hemi.color.set(L.hemi[0]); W.hemi.groundColor.set(L.hemi[1]); W.hemi.intensity = L.hemi[2]; W.fill.color.set(L.fill[0]); W.fill.intensity = L.fill[1]; renderer.toneMappingExposure = L.exposure;
      const f = fogNode(U, L); W.S.fogNode = f ? fog(f[0], f[1]) : null;
      if (L.env) { if (!c.env) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), c.mats.sky)); const pm = new THREE.PMREMGenerator(renderer); c.env = pm.fromScene(s, 0.02, 1, 100).texture; } W.S.environment = c.env; W.S.environmentIntensity = L.env; } else W.S.environment = null;
      c.post ||= makePost(renderer, W.S, cam, U, look); st.post = c.post;
    }
  }
  const mouse = { x: 0, y: 0 }; addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }); const ease = { x: 0, y: 0 };
  function render(t = 0) {
    views[st.view](); if (st.drift) { ease.x += (mouse.x - ease.x) * 0.04; ease.y += (mouse.y - ease.y) * 0.04; const k = st.view === 'field' ? 2.2 : 1.6; eye.x += ease.x * k + Math.sin(t * 0.13) * 0.25; eye.y += ease.y * -k * 0.5; }
    for (const { m, y, ph, amp, ry } of W.movers) { const b = Math.sin(t * 1.9 + ph); m.scale.y = m.scale.x * (1 + b * 0.007); m.rotation.y = ry + Math.sin(t * 0.8 + ph) * 0.025 * amp; m.rotation.z = b * 0.006 * amp; m.position.y = y; }
    cam.position.copy(eye); cam.lookAt(target); cam.updateProjectionMatrix(); st.post.render();
  }
  size(); addEventListener('resize', size); return { set, render, size, st, renderer, W, U, cam, setDpr: (v) => { dpr = v; size(); } };
}
globalThis.createLab = createLab;
