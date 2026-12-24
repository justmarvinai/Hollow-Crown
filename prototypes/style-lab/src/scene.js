// Layout of the test field: one toll road through Kingsacre, seen by both cameras.
import * as THREE from 'three/webgpu';
import { rng, noise, fbm, ss, pathX, pathD, height, barley, CASTLE } from './data.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function buildScene(kit, Q) {
  const S = new THREE.Scene(), reg = [], field = new THREE.Group(), battle = new THREE.Group(), all = new THREE.Group(); S.add(all, field, battle);
  const mesh = (g, mk, parent = all, sh = 3) => { const m = new THREE.Mesh(g); m.userData.mk = mk; m.castShadow = !!(sh & 1); m.receiveShadow = !!(sh & 2); m.frustumCulled = false; reg.push(m); parent.add(m); return m; };
  const put = (k, x, z, ry = 0, s = 1, parent = all, dy = 0, sh = 3) => { const m = mesh(kit.geos[k], k.endsWith('_leaf') ? 'leaf' : 'kit', parent, sh); m.position.set(x, height(x, z) + dy, z); m.rotation.y = ry; m.scale.setScalar(s); m.frustumCulled = true; return m; };
  const tree = (k, x, z, ry, s, sh = 3) => { put(k, x, z, ry, s, all, 0, sh); put(k + '_leaf', x, z, ry, s, all, 0, sh); };

  { // sky
    const m = mesh(new THREE.SphereGeometry(900, 48, 32), 'sky', all, 0); m.renderOrder = -10; }
  { // terrain: dense near the fight, stretched to the horizon
    const N = 260, p = [], g = [], ix = []; const map = (t) => Math.sign(t) * (52 * Math.abs(t) + 470 * Math.abs(t) ** 4.2);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = map((i / N) * 2 - 1), z = map((j / N) * 2 - 1); p.push(x, height(x, z), z); g.push(dryness(x, z), Math.min(pathD(x, z), 8), barley(x, z), ss(34, 62, Math.hypot(x, z))); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('aG', new THREE.Float32BufferAttribute(g, 4)); G.setIndex(ix); G.computeVertexNormals(); mesh(G, 'ground', all, 2);
  }

  // ---- hero props ----
  const gz = -9.2, gx = pathX(gz) + 0.1, ga = Math.atan(0.25 * Math.cos(gz * 0.05)) * -1; put('gate', gx, gz, ga, 0.98); put('gate_leaf', gx, gz, ga, 0.98);
  put('banner', gx - 3.75, gz + 1.7, 0.25); put('banner', gx + 4.35, gz + 1.5, -0.1);
  put('wallA', gx - 5.0, gz + 0.35, 0.1); put('wallB', gx - 7.95, gz + 0.75, 0.16); put('wallA', gx - 10.9, gz + 1.3, 0.2); put('wallC', gx + 5.3, gz + 0.1, -0.08);
  for (let i = 0; i < 5; i++) put(i % 2 ? 'wallA' : i === 4 ? 'wallC' : 'wallB', 8.45 - 0.35 * Math.sin((-3 + i * 2.95) * 0.3), -4.6 + i * 2.95, Math.PI / 2 + 0.05 * (i % 3) - 0.04);
  tree('oakA', -9.3, -5.2, 0.6, 1.12); tree('oakB', -16.5, 5.5, 2, 1.1); tree('oakB', 15.5, -15.5, 1, 1.35); tree('oakA', -20, -16, 3, 1.4); tree('oakA', 28, -30, 4, 1.7, 0); tree('oakB', -34, -34, 1.2, 1.9, 0);
  put('cart', 6.0, 4.2, 2.5, 0.95); put('shrine', -3.5, -5.4, 0.5); put('chest', -5.1, 1.6, 0.9, 0.95, field);
  for (const [x, z, s] of [[10.2, -5.4, 1.05], [11.4, -4.1, 0.95], [10.1, 1.6, 1], [11.7, 2.5, 1.08], [10.4, 6.4, 1], [13.4, -1.2, 1.1], [14, -7, 1], [15.4, 4.4, 1]]) put('stook', x, z, x * 7, s);
  const r = rng(12); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 6 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pathD(x, z) < 1.7 || barley(x, z) > 0.2) continue; const s = 0.35 + r() ** 3 * 1.5; put('rock' + (i % 3), x, z, r() * 6, s, all, -0.12 * s); }
  // worn paving
  { const pts = []; for (let z = -46; z < 22; z += 0.52) for (let u = -1.15; u <= 1.15; u += 0.55) { const x = pathX(z) + u + (r() - 0.5) * 0.26, zz = z + (r() - 0.5) * 0.24; if (noise(x * 0.62 + 50, zz * 0.62 + 50) < 0.44 + Math.abs(u) * 0.17) continue; pts.push([x, zz, r()]); }
    for (let k = 0; k < 3; k++) { const L = pts.filter((_, i) => i % 3 === k), im = new THREE.InstancedMesh(kit.geos['flag' + k], undefined, L.length), o = new THREE.Object3D(); L.forEach(([x, z, q], i) => { o.position.set(x, height(x, z) - 0.028 + q * 0.018, z); o.rotation.set((q - 0.5) * 0.09, q * 40, (((q * 7) % 1) - 0.5) * 0.09); o.scale.set(0.55 + q * 0.2, 0.8, 0.55 + ((q * 3) % 1) * 0.2); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.userData.mk = 'kit'; im.receiveShadow = true; im.frustumCulled = false; reg.push(im); all.add(im); } }

  // ---- distance ----
  put('castle', CASTLE[0], CASTLE[1], -0.12, 1.25, all, -1, 0); put('windmill', -27, -52, 0.5, 1.15, all, 0, 0); put('cottage', -19, -46, 0.5, 1, all, 0, 0); put('cottage', -34, -44, -0.4, 1.05, all, 0, 0); put('cottage', 40, -78, 0.3, 1.2, all, 0, 0);
  for (let i = 0; i < 13; i++) { const z = -34 - i * 13; tree('poplar', pathX(z) + (i % 2 ? 5.5 : -5.5) + r(), z, i, 1 + r() * 0.35, 0); }
  { const o = new THREE.Object3D(); for (const k of ['oakA', 'oakB']) { const L = []; let g = 0; while (L.length < 85 && g++ < 9000) { const a = -Math.PI / 2 + (r() - 0.5) * 3.4, d = 48 + r() * 230, x = Math.cos(a) * d, z = Math.sin(a) * d; if (noise(x * 0.035 + 7, z * 0.035 + 3) < 0.57 || pathD(x, z) < 11 || Math.hypot(x - CASTLE[0], z - CASTLE[1]) < 38) continue; L.push([x, z]); }
      for (const [kk, mk] of [[k, 'kit'], [k + '_leaf', 'leaf']]) { const im = new THREE.InstancedMesh(kit.geos[kk], undefined, L.length); L.forEach(([x, z], i) => { o.position.set(x, height(x, z) - 0.3, z); o.rotation.set(0, i * 2.4, 0); o.scale.setScalar(1.3 + (i % 5) * 0.16); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.userData.mk = mk; im.frustumCulled = false; reg.push(im); all.add(im); } } }

  // ---- vegetation ----
  const inst = (g, mk, P, V, sh = 2) => { const G = new THREE.InstancedBufferGeometry(); G.index = g.index; for (const k in g.attributes) G.setAttribute(k, g.attributes[k]); G.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); G.setAttribute('iVar', new THREE.InstancedBufferAttribute(new Float32Array(V), 4)); G.instanceCount = P.length / 4; return mesh(G, mk, all, sh); };
  { const P = [], V = [], B = [], W = []; const rings = [[0, 17, 34, 1, 1], [17, 34, 9, 1.75, 1.12], [34, 105, 0.95, 4.6, 1.35]];
    for (const [a, b, den, w, hs] of rings) { const n = Math.round(Math.PI * (b * b - a * a) * den * Q); for (let i = 0; i < n; i++) { const d = Math.sqrt(a * a + r() * (b * b - a * a)), t = r() * 6.2832, x = Math.cos(t) * d, z = Math.sin(t) * d; if (a >= 34 && z > 12) continue; const pd = pathD(x, z), bl = barley(x, z);
        if (bl > 0.5) { B.push(x, height(x, z), z, r() * 6.28); W.push((0.82 + r() * 0.24) * (0.92 + 0.16 * noise(x * 0.4, z * 0.4)), w * 1.05, 0, 0.8 + r() * 0.35); continue; }
        const edge = pd + (noise(x * 0.9 + 3, z * 0.9 + 8) - 0.5) * 1.5; if (edge < 1.25) { if (r() > 0.1 || pd < 0.4) continue; } const tall = 0.24 + 0.36 * fbm(x * 0.16 + 5, z * 0.16 + 9, 3) + 0.1 * ss(2.5, 7, pd); const trod = Math.hypot(x - 2, z) < 5.2 ? 0.66 : 1; const dr = dryness(x, z);
        P.push(x, height(x, z) - 0.02, z, r() * 6.28); V.push(tall * hs * trod * (0.75 + r() * 0.5), w * (0.85 + r() * 0.3), Math.min(1, Math.max(0, dr + (r() - 0.5) * 0.4)), 0.78 + r() * 0.42); } }
    inst(tuft(8, 0.2, 0.021, 0.42), 'grass', P, V); inst(barleyTuft(), 'barley', B, W); }
  { const spec = flowers(); const P = {}, V = {}; for (const k in spec) { P[k] = []; V[k] = []; }
    const add = (k, x, z, s) => { P[k].push(x, height(x, z), z, r() * 6.28); V[k].push(s, 0, 0, 0); };
    for (let i = 0; i < 90000 * Q; i++) { const d = Math.sqrt(r()) * 38, t = r() * 6.28, x = Math.cos(t) * d, z = Math.sin(t) * d; if (pathD(x, z) < 1.55 || (barley(x, z) > 0.3 && r() > 0.05)) continue; const big = d > 18 ? 1.35 : 1;
      const a = fbm(x * 0.13 + 11, z * 0.13 + 3, 2), b = fbm(x * 0.15 + 60, z * 0.15 + 33, 2), c = fbm(x * 0.17 + 90, z * 0.17 + 71, 2); const edge = ss(5.2, 8.2, x) * (1 - ss(9.4, 10.4, x)); const s = (0.95 + r() * 0.5) * big;
      if (r() < ss(0.56, 0.68, a) * 0.34 + edge * 0.22) add('poppy', x, z, s); else if (r() < ss(0.57, 0.7, b) * 0.4) add('daisy', x, z, s); else if (r() < ss(0.58, 0.7, c) * 0.34) add('corn', x, z, s); else if (r() < ss(0.6, 0.72, 1 - a) * 0.2) add('butter', x, z, s); else if (r() < ss(0.62, 0.7, 1 - c) * 0.16) add('lupin', x, z, s); }
    for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 2.6, x = 4.3 + Math.cos(a) * d, z = -0.3 + Math.sin(a) * d * 1.2; add('crown', x, z, 0.8 + r() * 0.7); }
    for (const k in spec) inst(spec[k], 'flower', P[k], V[k]); }
  { const g = new THREE.InstancedBufferGeometry().copy(new THREE.Sprite().geometry), P = [], n = 420; for (let i = 0; i < n; i++) P.push((r() - 0.5) * 34, 0.3 + r() * 5, (r() - 0.7) * 34, r() * 50); g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); const s = new THREE.Sprite(); s.geometry = g; s.count = n; s.userData.mk = 'motes'; s.frustumCulled = false; reg.push(s); all.add(s); }

  // ---- cast: field ----
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z); const movers = [];
  const act = (k, x, z, ry, s, parent, amp = 1) => { const m = put(k, x, z, ry, s, parent); movers.push({ m, y: m.position.y, ph: x * 3 + z, amp, ry }); return m; };
  act('warden', 0, 0, 1.15, 1.06, field); act('cantor', -2.5, 1.9, 1.35, 1.04, field); act('reaver', 1.1, -3.0, 1.35, 1.06, field);
  for (const [k, x, z, s] of [['harvester', 2.75, 0.75, 1.05], ['harvester', 3.0, -2.5, 1], ['levy', 4.7, 0.9, 1.08], ['harvester', 4.5, -1.2, 1.1], ['levy', 4.9, -3.5, 1.05], ['harvester', 3.5, 2.9, 1], ['levy', 6.2, -0.7, 1.1], ['harvester', 6.4, -2.6, 1.05], ['harvester', 5.7, 2.0, 1.02]]) act(k, x, z, face(x, z, k === 'levy' && z < -3 ? 1 : 0, z < -2 ? -3 : 0.3) + (r() - 0.5) * 0.4, s, field);
  { const n = 40, k = 6, p = [], u = [], ix = [], a0 = -0.55, a1 = 1.75; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = a0 + ((a1 - a0) * i) / n, R = 0.75 + (1.62 * j) / k; p.push(Math.cos(a) * R, 0.28 * Math.sin(a * 1.2) + 0.1 * j / k, Math.sin(a) * R); u.push(1 - i / n, j / k); } grid(ix, n, k); const m = mesh(geom(p, u, ix), 'slash', field, 0); m.position.set(0, height(0, 0) + 1.12, 0); m.rotation.set(0.1, 0, 0.12); m.renderOrder = 5; }
  const sector = (cx, cz, dir, half, R, parent) => { const n = 34, k = 14, p = [], u = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const a = dir - half + (2 * half * i) / n, q = (R * j) / k, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; p.push(x, height(x, z) + 0.09, z); u.push(i / n, j / k); } grid(ix, n, k); const m = mesh(geom(p, u, ix), 'danger', parent, 0); m.renderOrder = 3; return m; };
  sector(4.7, 0.9, Math.PI + 0.12, 0.34, 3.9, field);
  { const c = new THREE.CylinderGeometry(0.16, 0.3, 6.5, 20, 1, true); c.translate(0, 3.25, 0); const x = -5.1, z = 1.6; const m = mesh(c, 'beam', field, 0); m.position.set(x, height(x, z) + 0.3, z); m.renderOrder = 6; const d = mesh(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2), 'glow', field, 0); d.position.set(x, height(x, z) + 0.45, z); d.renderOrder = 4; }

  // ---- cast: battle ----
  act('warden', -0.55, 2.7, 2.55, 1.06, battle); act('cantor', -3.35, 3.3, 2.35, 1.04, battle); act('reaver', -1.9, 1.2, 2.45, 1.06, battle); act('reeve', 2.7, -3.3, -0.55, 2.15, battle, 1.6); act('levy', 5.9, -2.6, -0.8, 1.08, battle); act('harvester', 0.1, -4.6, -0.2, 1.05, battle);
  sector(2.7, -3.3, 2.05, 0.5, 6.2, battle);

  // ---- light ----
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.setScalar(Q > 0.6 ? 4096 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -23; sc.right = sc.top = 23; sc.near = 1; sc.far = 95; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2; const hemi = new THREE.HemisphereLight(), fill = new THREE.DirectionalLight(); fill.position.set(6, 14, 20); S.add(sun, sun.target, hemi, fill);
  return { fill, S, reg, field, battle, sun, hemi, movers };
}
const dryness = (x, z) => ss(0.4, 0.72, fbm(x * 0.06 + 21, z * 0.06 + 47, 3)) * 0.85 + 0.35 * (1 - ss(1.6, 3.6, pathD(x, z)));
const grid = (ix, n, k) => { for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j; ix.push(a, a + 1, a + k + 1, a + 1, a + k + 2, a + k + 1); } };
const geom = (p, u, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
function tuft(n, spread, w, lean) {
  const r = rng(5), p = [], ix = []; for (let b = 0; b < n; b++) { const a = r() * 6.28, d = Math.sqrt(r()) * spread, bx = Math.cos(a) * d, bz = Math.sin(a) * d, f = r() * 6.28, l = lean * (0.3 + r()), h = 0.6 + r() * 0.55, dx = Math.cos(f), dz = Math.sin(f), o = p.length / 3;
    for (let s = 0; s < 4; s++) { const t = s / 3, ww = w * (1 - t * t * 0.9), cx = bx + Math.cos(a) * l * t * t * 0.5, cz = bz + Math.sin(a) * l * t * t * 0.5, y = h * (t - 0.12 * t * t * l); if (s < 3) { p.push(cx - dx * ww, y, cz - dz * ww, cx + dx * ww, y, cz + dz * ww); } else p.push(cx, y, cz); }
    ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4, o + 4, o + 5, o + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function barleyTuft() {
  const r = rng(8), p = [], ix = []; const q = (a, b, c, d) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let b = 0; b < 7; b++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.17, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.28, dx = Math.cos(f), dz = Math.sin(f), h = 0.74 + r() * 0.2, k = 0.007, tx = x + Math.cos(a) * 0.09, tz = z + Math.sin(a) * 0.09; q([x - dx * k, 0, z - dz * k], [x + dx * k, 0, z + dz * k], [tx + dx * k, h, tz + dz * k], [tx - dx * k, h, tz - dz * k]);
    for (const [ax, az] of [[dx, dz], [-dz, dx]]) { const w = 0.021, ex = tx + Math.cos(a) * 0.06, ez = tz + Math.sin(a) * 0.06; q([tx, h - 0.02, tz], [tx + ax * w, h + 0.07, tz + az * w], [ex, h + 0.21, ez], [tx - ax * w, h + 0.07, tz - az * w]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function flowers() {
  const mk = (fn) => { const p = [], c = [], m = [], ix = []; const col = (h) => { const k = new THREE.Color(h).convertLinearToSRGB(); return [k.r * 255, k.g * 255, k.b * 255]; }; let em = 0; const tri = (a, b, d, k1, k2 = k1) => { const o = p.length / 3; p.push(...a, ...b, ...d); for (const k of [k1, k2, k2]) { c.push(...k, 255); m.push(0, 180, em, 0); } ix.push(o, o + 1, o + 2); };
    const stem = (h) => { const g = col('#4d7a2a'); for (const [x, z] of [[0.006, 0], [0, 0.006]]) { tri([-x, 0, -z], [x, 0, z], [x, h, z], g); tri([-x, 0, -z], [x, h, z], [-x, h, -z], g); } };
    const petals = (y, n, len, w, up, hx, hx2, tw = 0) => { const a1 = col(hx), a2 = col(hx2); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + tw, cx = Math.cos(a), cz = Math.sin(a), s = [-cz, cx], L = len, A = [cx * L * 0.55 - s[0] * w, y + up * L * 0.55, cz * L * 0.55 - s[1] * w], B = [cx * L * 0.55 + s[0] * w, y + up * L * 0.55, cz * L * 0.55 + s[1] * w], T = [cx * L, y + up * L * 0.9, cz * L]; tri([0, y, 0], A, B, a1, a2); tri(T, B, A, a2, a2); } };
    fn({ stem, petals, em: (v) => { em = v; } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(m), 4, true)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  return {
    poppy: mk((o) => { o.stem(0.5); o.petals(0.5, 5, 0.085, 0.056, 0.55, '#8c1509', '#f0381c'); o.petals(0.512, 5, 0.022, 0.014, 0.4, '#141010', '#201818'); }),
    daisy: mk((o) => { o.stem(0.42); o.petals(0.42, 10, 0.066, 0.017, 0.08, '#efe9d2', '#fffdf4'); o.petals(0.432, 6, 0.024, 0.013, 0.35, '#e39a0c', '#ffc928'); }),
    corn: mk((o) => { o.stem(0.48); o.petals(0.48, 9, 0.066, 0.021, 0.42, '#2036b8', '#4f74ff'); o.petals(0.492, 6, 0.032, 0.012, 1, '#40209a', '#6a48d8'); }),
    butter: mk((o) => { o.stem(0.36); o.petals(0.36, 5, 0.046, 0.032, 0.5, '#e6a400', '#ffdb2e'); }),
    lupin: mk((o) => { o.stem(0.72); for (let i = 0; i < 8; i++) o.petals(0.4 + i * 0.045, 5, 0.052 - i * 0.0045, 0.02, 0.3, '#5b3bb0', i > 5 ? '#d9b8ff' : '#9a6cf0', i * 0.7); }),
    crown: mk((o) => { o.stem(0.4); o.em(255); o.petals(0.4, 6, 0.1, 0.034, 0.45, '#d97a00', '#ffae12'); o.petals(0.415, 6, 0.055, 0.02, 1, '#ffb726', '#ffd45e', 0.5); }),
  };
}
