// The three art directions. Same meshes, same layout: only light, material response, sky and post differ.
import * as THREE from 'three/webgpu';
import {
  Fn, If, Loop, attribute, cameraPosition, color, dot, float, floor, fract, int, length, luminance, max, min, mix, mod, mrt, normalize, normalView, normalWorld, output,
  pass, positionLocal, positionWorld, pow, renderOutput, saturate, screenCoordinate, screenSize, screenUV, sin, cos, atan, exp, abs, step, texture, time, transformNormalToView, uniform, uv, vec2, vec3, vec4, sqrt, acos, clamp, perspectiveDepthToViewZ, cameraNear, cameraFar, convertToTexture, normalLocal, varying,
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';

const C = (h) => new THREE.Color(h);
// reversed edges are undefined in GLSL/WGSL smoothstep; this version is well defined either way
const smoothstep = (a, b, x) => { const t = saturate(float(x).sub(a).div(float(b).sub(a))); return t.mul(t).mul(float(3).sub(t.mul(2))); };
const sunDir = new THREE.Vector3(-0.74, 0.58, -0.3).normalize();

export const LOOKS = {
  summer: {
    name: 'High Summer', sun: ['#ffd49a', 5.4], hemi: ['#a9cbff', '#8f8c4e', 1.3], fill: ['#dfe8ff', 1.15], env: 0.65, exposure: 0.82,
    fog: ['#b9d0ea', '#ffe0ae', 0.0026], cloudShade: 0.42, light: 1,
    grass: ['#38561a', '#8cab34', '#d6ba57'], dirt: ['#6e5236', '#c09a68'], barley: ['#a37c30', '#f6cb5c'], sat: 1,
    slash: '#cfe4ff', danger: '#ff3a1c', loot: '#ffb52e', trans: 0.85,
  },
  oil: {
    name: 'Oil & Canvas', sun: ['#ffc98a', 6.0], hemi: ['#93abc9', '#73693f', 1.25], fill: ['#d9d3c4', 1.0], env: 0.65, exposure: 0.86,
    fog: ['#8f9fa8', '#f0c684', 0.0036], cloudShade: 0.66, light: 1,
    grass: ['#2f3a14', '#85902f', '#c49d42'], dirt: ['#54402a', '#b18c5c'], barley: ['#94692a', '#eebb4c'], sat: 0.9,
    slash: '#fff0cf', danger: '#d8331a', loot: '#f5a81f', trans: 0.7,
  },
  illumin: {
    name: 'Illuminated', sun: ['#ffffff', 3.2], hemi: ['#ffffff', '#ffffff', 0.62], fill: ['#ffffff', 0.85], env: 0, exposure: 1,
    fog: ['#e9d9b0', '#e9d9b0', 0.0045], cloudShade: 0, light: 0,
    grass: ['#3f7d4a', '#7fb55a', '#c9c257'], dirt: ['#d9ba88', '#f0dcb0'], barley: ['#c08a2a', '#f1c84f'], sat: 1.15,
    slash: '#fffbe9', danger: '#d42a1c', loot: '#f0b323', trans: 0,
  },
};

export function makeUniforms(noiseTex, leafTex, cloudTex) {
  const c = (v) => uniform(C(v));
  return {
    noise: noiseTex, leaf: leafTex, clouds: cloudTex, sunDir: uniform(sunDir), wind: uniform(1),
    root: c('#fff'), tip: c('#fff'), dry: c('#fff'), dirtA: c('#fff'), dirtB: c('#fff'), barA: c('#fff'), barB: c('#fff'),
    sun: c('#fff'), fogC: c('#fff'), fogS: c('#fff'), fogD: uniform(0.004), cloud: uniform(0.4), trans: uniform(1), sat: uniform(1), slash: c('#fff'), danger: c('#fff'), loot: c('#fff'),
  };
}
export function applyLook(U, L) {
  const s = (u, v) => u.value.set(v); s(U.root, L.grass[0]); s(U.tip, L.grass[1]); s(U.dry, L.grass[2]); s(U.dirtA, L.dirt[0]); s(U.dirtB, L.dirt[1]); s(U.barA, L.barley[0]); s(U.barB, L.barley[1]);
  s(U.sun, L.sun[0]); s(U.fogC, L.fog[0]); s(U.fogS, L.fog[1]); U.fogD.value = L.fog[2]; U.cloud.value = L.cloudShade; U.trans.value = L.trans; U.sat.value = L.sat; s(U.slash, L.slash); s(U.danger, L.danger); s(U.loot, L.loot);
}

const lin = (c) => pow(c, vec3(2.2));
const hash2 = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));

// ---------- sky ----------
function skyColor(U, id) {
  const d = normalize(positionLocal); const h = saturate(d.y); const s = saturate(dot(d, U.sunDir));
  if (id === 'illumin') {
    // gilded diaper-pattern sky, as in 15th century miniatures, over a pale horizon
    const a = atan(d.x, d.z.negate()).mul(9.0); const b = d.y.mul(10.0); const g = vec2(a.add(b), a.sub(b)); const f = abs(fract(g).sub(0.5)); const cell = floor(g);
    const line = smoothstep(0.445, 0.485, max(f.x, f.y)); const dia = length(fract(g).sub(0.5)); const chk = mod(cell.x.add(cell.y), 2.0);
    const q = fract(g).sub(0.5); const petals = smoothstep(0.03, 0.0, dia.sub(abs(cos(atan(q.y, q.x).mul(2.0))).mul(0.17).add(0.05)));
    const blue = mix(vec3(0.052, 0.12, 0.42), vec3(0.09, 0.19, 0.55), chk); const gold = vec3(0.9, 0.6, 0.15).mul(texture(U.noise, d.xy.mul(3)).g.mul(0.7).add(0.68));
    const dia2 = mix(mix(blue, gold, line), gold, petals); const hz = mix(vec3(0.93, 0.82, 0.56), vec3(0.55, 0.72, 0.8), smoothstep(0.03, 0.14, d.y));
    // scroll clouds on the horizon band
    const cx = atan(d.x, d.z.negate()).mul(7.0); const bump = abs(sin(cx.mul(1.7))).mul(0.045).add(abs(sin(cx.mul(4.1).add(1))).mul(0.018)).add(sin(cx.mul(0.6)).mul(0.02)).add(0.115);
    const cl = smoothstep(0.004, -0.004, d.y.sub(bump)); const rim = smoothstep(0.007, 0.004, abs(d.y.sub(bump))); const hzc = mix(hz, vec3(0.97, 0.93, 0.82), cl.mul(smoothstep(0.02, 0.1, d.y)));
    return mix(mix(dia2, hzc, step(d.y, bump.add(0.004))), vec3(0.17, 0.1, 0.06), rim);
  }
  const oil = id === 'oil';
  const zen = oil ? vec3(0.13, 0.24, 0.42) : vec3(0.09, 0.26, 0.66); const mid = oil ? vec3(0.42, 0.52, 0.6) : vec3(0.36, 0.58, 0.88); const hor = oil ? vec3(0.95, 0.78, 0.52) : vec3(0.98, 0.86, 0.68);
  const base = mix(mix(hor, mid, smoothstep(0, 0.16, h)), zen, smoothstep(0.1, 0.62, h)).add(U.sun.mul(pow(s, 9).mul(0.45).add(pow(s, 900).mul(20))));
  const hiC = oil ? vec3(1.75, 1.4, 0.98) : vec3(1.75, 1.6, 1.38), loC = oil ? vec3(0.17, 0.215, 0.29) : vec3(0.42, 0.55, 0.8); const az = atan(d.x, d.z.negate()).div(2.0944); let c = base;
  const bank = (x, y, k) => { const t = texture(U.clouds, vec2(x.add(time.mul(0.0006 * k)), y)).level(0); const w = smoothstep(0, 0.03, y).mul(smoothstep(1, 0.9, y)); return [t, t.a.mul(w)]; };
  const lay = (x, y, k, hi, lo) => { const [t, al] = bank(x, y, k); const l = pow(t.r, 1.25); c = mix(c, mix(lo, mix(mid, hi, 0.25), t.g.mul(0.6)).mul(l.oneMinus()).add(hi.mul(l)).add(U.sun.mul(pow(s, 5)).mul(0.5)), al.mul(0.98)); };
  if (oil) { lay(az.mul(0.7).add(0.31), d.y.mul(1.05).sub(0.1), 1, hiC.mul(0.62), loC); lay(az.mul(0.9).add(0.72), d.y.mul(1.5).add(0.02), 1.6, hiC, loC); } else lay(az.add(0.12), d.y.mul(1.55).add(0.03), 1, hiC, loC);
  return mix(c, mix(hor, c, 0.35), smoothstep(0.11, 0.0, d.y));
}

// ---------- shared surface helpers ----------
const cloudLight = (U) => { const n = texture(U.noise, positionWorld.xz.mul(0.0115).add(vec2(time.mul(0.0035), time.mul(0.0012)))).a; return mix(float(1), smoothstep(0.42, 0.56, n).oneMinus(), U.cloud); };
export function fogNode(U, L) {
  if (!L.light) return null;
  const v = positionWorld.sub(cameraPosition); const dist = length(v); const f = exp(dist.mul(U.fogD).mul(exp(max(positionWorld.y, 0).mul(-0.012))).negate()).oneMinus();
  const sc = pow(saturate(dot(normalize(v), U.sunDir)), 4); return [mix(U.fogC, U.fogS, sc.mul(0.9).add(0.1)), saturate(f)];
}

/** Illuminated: re-express lit colour as pigment + 3 flat tones + world-space hatching */
const inkShade = (U, alb, metal) => Fn(() => {
  const L = luminance(output.rgb).div(max(luminance(alb).mul(mix(1, 0.16, metal)), 0.012)); const w = texture(U.noise, positionWorld.xz.mul(0.4).add(positionWorld.y.mul(0.3))).g.sub(0.5).mul(0.22);
  const t1 = smoothstep(0.36, 0.42, L.add(w)), t2 = smoothstep(0.7, 0.76, L.add(w)); const n = abs(normalWorld);
  const pl = n.y.greaterThan(0.6).select(positionWorld.xz, n.x.greaterThan(n.z).select(positionWorld.zy, positionWorld.xy)); const wob = texture(U.noise, pl.mul(0.21)).r.mul(0.5);
  const h = abs(fract(pl.x.add(pl.y).mul(12).add(wob)).sub(0.5)).mul(2); const hatch = smoothstep(0.62, 0.8, h).mul(t1.oneMinus()).mul(0.42).mul(smoothstep(48, 22, length(positionWorld.sub(cameraPosition))));
  const paper = texture(U.noise, positionWorld.xz.mul(1.3).add(positionWorld.y)).b.mul(0.16).add(0.92); const shade = mix(vec3(0.5, 0.5, 0.72), mix(vec3(0.8, 0.8, 0.86), vec3(1.05, 1.03, 0.97), t2), t1);
  const gl = normalView.y.mul(0.62).sub(normalView.x.mul(0.5)); const leaf = metal.mul(smoothstep(0.34, 0.4, gl).mul(0.5).add(smoothstep(0.62, 0.66, gl).mul(0.45))).mul(t1.mul(0.7).add(0.3));
  const c = alb.mul(shade).mul(paper).add(leaf.mul(vec3(1, 0.88, 0.62))); return vec4(mix(c, vec3(0.11, 0.06, 0.1), hatch), output.a);
})();

function std(U, L, o) {
  const m = new THREE.MeshStandardNodeMaterial(); m.side = o.side ?? THREE.FrontSide; const alb = o.color; const metal = o.metal ?? float(0);
  const lit = L.light ? alb.mul(cloudLight(U)) : alb; m.colorNode = lit; m.roughnessNode = o.rough ?? float(0.9); m.metalnessNode = L.light ? metal : float(0);
  if (o.ao) m.aoNode = o.ao; if (o.normal) m.normalNode = o.normal; if (o.pos) m.positionNode = o.pos; if (o.mask) m.maskNode = o.mask; if (o.emis) m.emissiveNode = L.light ? o.emis : o.emis.mul(0);
  if (!L.light) m.outputNode = inkShade(U, o.emis ? alb.add(o.emisFlat ?? 0) : alb, metal); return m;
}
const upNormal = (k) => transformNormalToView(normalize(mix(normalLocal, vec3(0, 1, 0), k)));
const windAt = (U, p, amp) => { const g = texture(U.noise, p.xz.mul(0.021).add(vec2(time.mul(0.045), time.mul(0.02)))).r.sub(0.36).mul(2.4); const f = sin(time.mul(3.1).add(p.x.mul(1.9)).add(p.z.mul(2.3))).mul(0.16); return vec3(g.add(f).mul(amp), g.mul(-0.22).mul(amp), g.mul(0.35).add(f).mul(amp)); };

export function makeMaterials(U, id) {
  const L = LOOKS[id], M = {}; const aC = attribute('aCol', 'vec4'), aM = attribute('aMat', 'vec4'); const back = pow(saturate(dot(normalize(positionWorld.sub(cameraPosition)), U.sunDir)), 2);

  { // sculpted kit: characters, stone, timber, cloth
    const tri = texture(U.noise, positionWorld.xy.mul(0.9).add(positionWorld.zz.mul(0.7))).rgb; const k = tri.g.mul(0.5).add(0.76); const dirt = mix(1, k, aM.x.mul(-0.5).add(1));
    const base = lin(aC.rgb).mul(dirt).mul(mix(0.55, 1, aC.a)); const nrm = normalize(normalView.add(tri.sub(0.46).mul(mix(0.34, 0.1, aM.x)))); const V = normalize(cameraPosition.sub(positionWorld)); const rim = pow(saturate(dot(normalWorld, V)).oneMinus(), 3).mul(saturate(normalWorld.y.mul(0.6).add(0.5))); const emis = lin(aC.rgb).mul(aM.z).mul(2.2).add(base.add(0.03).mul(U.sun).mul(rim).mul(1.1).mul(aC.a));
    M.kit = std(U, L, { color: base, metal: aM.x, rough: clamp(aM.y.add(tri.r.sub(0.5).mul(0.3)), 0.3, 1), ao: aC.a, normal: nrm, emis, emisFlat: lin(aC.rgb).mul(aM.z).mul(0.6), side: THREE.DoubleSide });
  }
  { // leaves
    const t = texture(U.leaf, uv()); const p = positionWorld; const sway = windAt(U, attribute('position', 'vec3'), 0.09).mul(smoothstep(1, 5, positionLocal.y)); const base = lin(aC.rgb).mul(pow(t.r, 1.5).mul(1.9)).mul(mix(0.45, 1.05, aC.a));
    M.leaf = std(U, L, { color: base, rough: float(0.62), ao: aC.a, mask: t.a.greaterThan(0.45), normal: transformNormalToView(normalLocal), pos: positionLocal.add(sway), side: THREE.DoubleSide, emis: base.mul(U.sun).mul(back.mul(1.5).add(0.12)).mul(U.trans).mul(aC.a) });
  }
  { // ground
    const g = attribute('aG', 'vec4'); const x = positionWorld.xz; const a = texture(U.noise, x.mul(0.052)), b = texture(U.noise, x.mul(0.21)), c = texture(U.noise, x.mul(0.8));
    const soil = mix(U.dirtA, U.dirtB, saturate(b.g.mul(0.9).add(c.r.mul(0.6)).sub(0.28))).mul(c.g.mul(0.5).add(0.74)); const turf = mix(U.root.mul(1.5), mix(U.tip, U.dry, g.x), saturate(b.r.mul(0.75).add(0.02))).mul(c.g.mul(0.6).add(0.6));
    const e = smoothstep(0.95, 1.75, g.y.add(a.r.sub(0.5).mul(1.9)).add(b.g.sub(0.5).mul(0.9)));
    // far quilt of fields and hedgerows
    const r = vec2(x.x.mul(0.94).add(x.y.mul(0.34)), x.y.mul(0.94).sub(x.x.mul(0.34))).div(vec2(44, 31)).add(a.r.mul(0.2)); const cell = floor(r); const hh = hash2(cell); const f = fract(r); const ed = min(min(f.x, f.x.oneMinus()).mul(44), min(f.y, f.y.oneMinus()).mul(31)); const row = sin(x.x.mul(hh.mul(1.6).add(0.6)).add(x.y.mul(1.1))).mul(0.07).add(0.93);
    const crop = mix(mix(U.tip.mul(0.95), U.barB.mul(0.92), step(0.5, hh)), mix(U.dry, vec3(0.42, 0.24, 0.56), step(0.88, hh)), step(0.72, hh)).mul(row).mul(b.g.mul(0.5).add(0.75)); const quilt = mix(U.root.mul(1.1), crop, smoothstep(0.7, 2.0, ed.add(b.g)));
    const col = mix(mix(soil, mix(turf, quilt, g.w), e), mix(U.barA, U.barB, b.g).mul(0.62), g.z); const bump = vec3(c.r.sub(0.5), 0, c.g.sub(0.5)).mul(0.9);
    M.ground = std(U, L, { color: col, rough: float(0.96), normal: transformNormalToView(normalize(normalLocal.add(bump.mul(e.mul(-0.5).add(1))))) });
  }
  const blades = (A, B, amp, tr) => { // instanced tufts: iPos xyz+rot, iVar scale,width,dry,shade
    const ip = attribute('iPos', 'vec4'), iv = attribute('iVar', 'vec4'), y = positionLocal.y; const cs = cos(ip.w), sn = sin(ip.w); const q = positionLocal.mul(vec3(iv.y, iv.x, iv.y)); const p = vec3(q.x.mul(cs).add(q.z.mul(sn)), q.y, q.z.mul(cs).sub(q.x.mul(sn))).add(ip.xyz);
    const h = y.mul(iv.x); const pos = p.add(windAt(U, ip, amp).mul(h.mul(h).mul(1.6))); const t = varying(saturate(y)); const vv = varying(iv); const col = mix(A, B(vv), pow(t, 1.15)).mul(vv.w); const n = normalize(vec3(sin(ip.w.mul(3)).mul(0.34), 1, cos(ip.w.mul(5)).mul(0.34)));
    return std(U, L, { color: col, rough: float(0.72), pos, normal: transformNormalToView(n), ao: t.mul(0.75).add(0.25), side: THREE.DoubleSide, emis: col.mul(U.sun).mul(t.mul(t)).mul(back.mul(tr).add(0.1)).mul(U.trans) });
  };
  M.grass = blades(U.root, (v) => mix(U.tip, U.dry, v.z), 0.55, 1.9); M.barley = blades(U.barA, () => U.barB, 0.42, 1.7);
  { // flowers
    const ip = attribute('iPos', 'vec4'), s = attribute('iVar', 'vec4'); const cs = cos(ip.w), sn = sin(ip.w); const q = positionLocal.mul(s.x); const p = vec3(q.x.mul(cs).add(q.z.mul(sn)), q.y, q.z.mul(cs).sub(q.x.mul(sn))).add(ip.xyz); const pos = p.add(windAt(U, ip, 0.4).mul(q.y.mul(q.y).mul(1.7))); const c0 = lin(aC.rgb); const lum = luminance(c0); const c = mix(vec3(lum), c0, U.sat);
    M.flower = std(U, L, { color: c, rough: float(0.7), pos, normal: upNormal(0.6), side: THREE.DoubleSide, emis: c.mul(U.sun).mul(back.mul(1.4).add(0.16)).mul(U.trans).add(c.mul(aM.z).mul(0.12)), emisFlat: vec3(0) });
  }
  { M.sky = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }); M.sky.colorNode = skyColor(U, id); }
  const add = (colorNode, alpha, blend = THREE.AdditiveBlending) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: blend, fog: false }); m.colorNode = colorNode; m.opacityNode = alpha; return m; };
  { // slash arc: uv.x along the swing, uv.y from inner to outer edge
    const u = uv().x, v = uv().y; const n = texture(U.noise, vec2(u.mul(0.35), v.mul(0.9))).g; const body = smoothstep(0, 0.9, u).mul(smoothstep(0.02, 0.75, v)).mul(smoothstep(1, 0.965, v)); const edge = smoothstep(0.86, 0.95, v).mul(smoothstep(1, 0.975, v));
    M.slash = L.light ? add(U.slash.mul(n.mul(1.3).add(0.5)).mul(1.9), body.mul(0.2).add(edge.mul(u).mul(1.3)).mul(smoothstep(0, 0.25, u))) : add(mix(U.slash, vec3(0.85, 0.55, 0.12), step(0.5, fract(v.mul(4).add(n)))), smoothstep(0.35, 0.42, body.add(edge).add(n.sub(0.5).mul(0.3))).mul(0.92), THREE.NormalBlending);
  }
  { const v = uv().y, u = uv().x; const rim = smoothstep(0.93, 0.96, v).add(smoothstep(0.03, 0.015, min(u, u.oneMinus()))); const fill = smoothstep(0, 1, v).mul(0.3).add(0.2); const sweep = smoothstep(0.03, 0.0, abs(v.sub(0.7))).mul(0.5); const hat = L.light ? float(1) : step(0.45, fract(positionWorld.x.add(positionWorld.z).mul(4))).mul(0.6).add(0.4); M.danger = add(U.danger.mul(L.light ? 1.5 : 1), saturate(fill.mul(hat).add(rim.mul(0.85)).add(sweep)), THREE.NormalBlending); }
  { const v = uv().y; const f = abs(dot(normalView, vec3(0, 0, 1))); M.beam = add(U.loot.mul(L.light ? 2.2 : 1.1), pow(v.oneMinus(), 1.6).mul(pow(f, 2.2)).mul(L.light ? 0.75 : 0.85), L.light ? THREE.AdditiveBlending : THREE.NormalBlending); }
  { const d = length(uv().sub(0.5)).mul(2); M.glow = add(U.loot.mul(1.6), pow(saturate(d.oneMinus()), 2).mul(L.light ? 0.8 : 0.5)); }
  { const s = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const ip = attribute('iPos', 'vec4'); s.positionNode = ip.xyz.add(vec3(sin(time.mul(0.5).add(ip.w)).mul(0.5), sin(time.mul(0.3).add(ip.w.mul(2))).mul(0.3), cos(time.mul(0.4).add(ip.w)).mul(0.5))); s.scaleNode = vec2(fract(ip.w.mul(7)).mul(0.035).add(0.018)); s.colorNode = U.fogS.mul(2.4); s.opacityNode = smoothstep(1, 0, length(uv().sub(0.5)).mul(2)).mul(L.light ? 0.7 : 0); M.motes = s; }
  return M;
}

// ---------- post ----------
const luma = (c) => dot(c, vec3(0.299, 0.587, 0.114));
const vignette = (k) => { const p = screenUV.sub(0.5).mul(vec2(1, 0.86)); return smoothstep(0.9, 0.28, length(p)).mul(k).add(1 - k); };
const contrast = (c, k) => c.sub(0.5).mul(k).add(0.5);

export function makePost(renderer, scene, camera, U, id) {
  const L = LOOKS[id]; const sp = pass(scene, camera, { samples: 4 }); sp.setMRT(mrt({ output, normal: normalView })); const col = sp.getTextureNode('output'), dep = sp.getTextureNode('depth'), nrm = sp.getTextureNode('normal');
  const pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false; const viewZ = (uvN) => perspectiveDepthToViewZ(dep.sample(uvN).r, cameraNear, cameraFar).negate(); const px = vec2(1).div(screenSize);
  let out;
  if (id !== 'illumin') {
    const g = ao(dep, nrm, camera); g.radius.value = 0.55; g.scale.value = 1.25; g.samples.value = 12; g.resolutionScale = 0.5; const occ = g.getTextureNode().r; const lit = vec4(min(col.rgb, vec3(5)).mul(mix(vec3(0.5, 0.46, 0.52), vec3(1), pow(occ, 1.4))), 1);
    const b = bloom(lit, id === 'oil' ? 0.22 : 0.34, 0.7, 1.05); const hdr = lit.rgb.add(b.rgb); const ldr = renderOutput(vec4(hdr, 1), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
    if (id === 'summer') out = Fn(() => {
      const c = ldr.rgb.toVar(); const l = luma(c); c.assign(mix(vec3(l), c, 1.2)); c.assign(contrast(c, 1.13)); c.addAssign(vec3(-0.012, 0.004, 0.028).mul(smoothstep(0.45, 0, l))); c.addAssign(vec3(0.03, 0.013, -0.025).mul(smoothstep(0.45, 1, l))); return vec4(saturate(c.mul(vignette(0.42))), 1);
    })();
    else {
      const src = convertToTexture(ldr); // painterly: 8-sector Kuwahara, brush size grows with distance from the focus
      const kuwa = Fn(() => {
        const z = viewZ(screenUV); const R = mix(4.6, 9.5, smoothstep(14, 80, z)).mul(screenSize.y.div(1080)).max(1.6); const e = px.mul(2);
        const gx = luma(src.sample(screenUV.add(vec2(e.x, 0))).rgb).sub(luma(src.sample(screenUV.sub(vec2(e.x, 0))).rgb)), gy = luma(src.sample(screenUV.add(vec2(0, e.y))).rgb).sub(luma(src.sample(screenUV.sub(vec2(0, e.y))).rgb)); const an = atan(gy, gx).add(1.5708); const aniso = saturate(length(vec2(gx, gy)).mul(5)); const ca = cos(an), sa = sin(an); const sx = mix(1, 1.75, aniso), sy = mix(1, 0.62, aniso);
        const best = vec3(0).toVar(), wsum = float(0).toVar(); const cc = src.sample(screenUV).rgb;
        Loop(8, ({ i }) => { const m = cc.toVar(), s2 = cc.mul(cc).toVar(); const base = float(i).mul(0.7854);
          Loop({ start: int(0), end: int(6), name: 'j' }, ({ j }) => { const fj = float(j); const ring = floor(fj.div(2)).add(1).div(3); const a = base.add(mod(fj, 2).sub(0.5).mul(0.5)); const o = vec2(cos(a).mul(sx), sin(a).mul(sy)).mul(ring).mul(R); const s = src.sample(screenUV.add(vec2(o.x.mul(ca).sub(o.y.mul(sa)), o.x.mul(sa).add(o.y.mul(ca))).mul(px))).rgb; m.addAssign(s); s2.addAssign(s.mul(s)); });
          m.divAssign(7); const v = abs(s2.div(7).sub(m.mul(m))); const w = float(1).div(pow(dot(v, vec3(1)).mul(900).add(1), 4)); best.addAssign(m.mul(w)); wsum.addAssign(w); });
        return vec4(best.div(wsum), 1);
      })(); const kt = convertToTexture(kuwa);
      out = Fn(() => {
        const c = kt.sample(screenUV).rgb.toVar(); const q = screenCoordinate.div(screenSize.y).mul(1080); const e = px.mul(1.3); // impasto: relight the paint by its own relief
        const rel = luma(kt.sample(screenUV.add(vec2(e.x.negate(), e.y.negate()))).rgb).sub(luma(kt.sample(screenUV.add(e)).rgb)); const bris = texture(U.noise, q.mul(vec2(0.0045, 0.0017))).b.sub(0.5); const weave = texture(U.noise, q.mul(vec2(0.011, 0.003))).b.add(texture(U.noise, q.mul(vec2(0.003, 0.011))).b).sub(1).mul(0.075);
        c.addAssign(clamp(rel, -0.22, 0.22).mul(0.62)); c.mulAssign(bris.mul(0.13).add(1)); c.addAssign(weave); const l = luma(c); c.assign(mix(vec3(l), c, 1.14)); c.assign(contrast(c, 1.1)); c.addAssign(vec3(0.022, 0.008, -0.012).mul(smoothstep(0.5, 0, l))); c.mulAssign(vec3(1.02, 1, 0.94)); return vec4(saturate(c.mul(vignette(0.55))), 1);
      })();
    }
  } else {
    const src = convertToTexture(renderOutput(vec4(col.rgb, 1), THREE.NoToneMapping, THREE.SRGBColorSpace));
    out = Fn(() => {
      const q = screenCoordinate.div(screenSize.y).mul(1080); const wob = vec2(texture(U.noise, q.mul(0.0032)).r, texture(U.noise, q.mul(0.0032).add(0.37)).r).sub(0.5).mul(px).mul(3.2); const u0 = screenUV.add(wob); const z0 = viewZ(u0).toVar(); const w = mix(1.7, 0.8, smoothstep(12, 70, z0)).mul(screenSize.y.div(1080)).max(0.75); const n0 = nrm.sample(u0).xyz;
      const ed = float(0).toVar(), en = float(0).toVar();
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const uu = u0.add(vec2(x, y).mul(px).mul(w)); const z = viewZ(uu); ed.assign(max(ed, z.sub(z0).div(z0))); en.assign(max(en, float(1).sub(dot(n0, nrm.sample(uu).xyz)))); }
      const press = texture(U.noise, q.mul(0.006)).a.mul(0.6).add(0.55); const line = saturate(smoothstep(0.007, 0.018, ed).add(smoothstep(0.3, 0.75, en).mul(smoothstep(75, 22, z0)).mul(0.8))).mul(press).mul(smoothstep(420, 150, z0));
      const c = src.sample(screenUV).rgb.toVar(); const haze = smoothstep(40, 330, z0).mul(step(z0, 700)); c.assign(mix(c, vec3(0.9, 0.84, 0.68), haze.mul(0.55))); c.assign(mix(c, vec3(0.13, 0.07, 0.06), line));
      const fib = texture(U.noise, q.mul(vec2(0.0021, 0.0034))).b.mul(0.1).add(texture(U.noise, q.mul(0.0008)).r.mul(0.12)).add(0.89); c.mulAssign(vec3(1, 0.975, 0.91).mul(fib)); return vec4(saturate(c.mul(vignette(0.2))), 1);
    })();
    out = fxaa(out);
  }
  pipe.outputNode = out; return pipe;
}
export { sunDir };
