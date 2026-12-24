/** Everything that flies, glows or marks the ground. All pools are fixed in size, so a big fight costs no more than planned. */
import * as THREE from 'three/webgpu';
import { height } from '../sim/field';
import { clamp, lerp, TAU } from '../sim/math';
import type { V } from '../anim/v3';
import type { Shade } from './shade';
import { T, sst, type Node } from './tsl';

const { attribute, positionLocal, uv, vec2, vec3, vec4, float, varying, texture, time, sin, abs, atan, length, max, min, mix, pow, saturate, step, fract, cross, normalize, dot, cameraPosition, cameraViewMatrix, uniform, cos, floor, frontFacing } = T;
const quad = (max: number, attrs: Record<string, number>) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const A: Record<string, Float32Array> = {}; for (const [k, s] of Object.entries(attrs)) { const a = new THREE.InstancedBufferAttribute((A[k] = new Float32Array(max * s)), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; return { g, A }; };
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
type P = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; age: number; size: number; len: number; c: [number, number, number]; a: number; ax: number; ay: number; az: number; spin: number; ang: number; drag: number; g: number; shape: number; grow: number; rest: boolean };
export type Col = [number, number, number];
export const STRAW: Col = [0.86, 0.66, 0.3], PETAL: Col = [1.0, 0.62, 0.1], GRASS: Col = [0.32, 0.5, 0.14], BARLEY: Col = [0.9, 0.68, 0.32], CHIP: Col = [0.42, 0.3, 0.18], STONE: Col = [0.55, 0.52, 0.47];

class Pool {
  live: P[] = []; /** drawn exactly once, then forgotten: for things that are placed anew every frame */ once: P[] = []; mesh: THREE.Mesh; private g: THREE.InstancedBufferGeometry; private A: Record<string, Float32Array>;
  constructor(private max: number, mat: THREE.Material, order: number, shadow = false) { const q = quad(max, { iA: 4, iB: 4, iC: 4, iD: 4 }); this.g = q.g; this.A = q.A; this.mesh = new THREE.Mesh(q.g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.castShadow = shadow; }
  show(p: Partial<P>) { if (this.once.length < 160) this.once.push(this.make({ ang: 0, ax: 0, ay: 1, az: 0, ...p })); }
  add(p: Partial<P>) { if (this.live.length >= this.max - 160) this.live.shift(); this.live.push(this.make(p)); }
  private make(p: Partial<P>): P { return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, age: 0, size: 0.1, len: 1, c: [1, 1, 1], a: 1, ax: rnd(-1), ay: rnd(-1), az: rnd(-1), spin: rnd(-9, 9), ang: rnd(0, 6), drag: 1, g: 9.8, shape: 0, grow: 0, rest: false, ...p }; }
  update(dt: number, wx: number, wz: number, floor: boolean) {
    const L = this.live, { iA, iB, iC, iD } = this.A; let n = 0; for (let i = 0; i < L.length; i++) { const p = L[i]!; p.age += dt; if (p.age >= p.life) continue; L[n] = p; if (!p.rest && p.age > 0) { const k = Math.exp(-p.drag * dt); p.vx = wx + (p.vx - wx) * k; p.vz = wz + (p.vz - wz) * k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.ang += p.spin * dt; if (floor) { const h = height(p.x, p.z) + 0.02; if (p.y < h) { p.y = h; if (p.vy < -1.6) { p.vy *= -0.28; p.vx *= 0.5; p.vz *= 0.5; p.spin *= 0.4; } else { p.rest = true; } } } }
      const j = n * 4, u = p.age / p.life; iA!.set([p.x, p.y, p.z, p.size * (1 + p.grow * (1 - (1 - u) ** 2))], j); iB!.set([p.c[0], p.c[1], p.c[2], p.a], j); if (p.shape >= 10) iC!.set([p.vx, p.vy, p.vz, u], j); else iC!.set([p.ax, p.ay, p.az, p.ang], j); iD!.set([p.len, u, p.shape, p.age < 0 ? 0 : 1], j); n++; } L.length = n; for (const p of this.once) { const j = n * 4; iA!.set([p.x, p.y, p.z, p.size], j); iB!.set([p.c[0], p.c[1], p.c[2], p.a], j); iC!.set(p.shape >= 10 ? [p.vx, p.vy, p.vz, 0] : [p.ax, p.ay, p.az, p.ang], j); iD!.set([p.len, 0, p.shape, 1], j); n++; } this.once.length = 0;
    this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const k of ['iA', 'iB', 'iC', 'iD']) { const a = this.g.getAttribute(k) as THREE.InstancedBufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
const billboard = (c: Node, x: Node, y: Node): Node => { const r = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), u = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y); return c.add(r.mul(x)).add(u.mul(y)); };

// ---------------------------------------------------------------- blade trails
const SEG = 48, TR = 14;
export class Trail { pts: { a: V; b: V; t: number; s: number }[] = []; prev: { a: V; b: V; c: V } | null = null; on = false; constructor(public col: Col, public power: number, public life: number) {} }
class Trails {
  mesh: THREE.Mesh; list: Trail[] = []; private p = new Float32Array(TR * SEG * 6); private d = new Float32Array(TR * SEG * 8); private c = new Float32Array(TR * SEG * 6); private g = new THREE.BufferGeometry();
  constructor(sh: Shade) {
    for (const [k, a, s] of [['position', this.p, 3], ['aD', this.d, 4], ['aC', this.c, 3]] as const) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, b); } const I: number[] = []; for (let t = 0; t < TR; t++) for (let i = 0; i < SEG - 1; i++) { const k = (t * SEG + i) * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } this.g.setIndex(I);
    const D = attribute('aD', 'vec4'), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); const u = D.x, v = D.y, n = texture(sh.tx.noise, vec2(u.mul(0.9).add(D.w), v.mul(0.22))).g; const edge = pow(v, 3.2), body = sst(0.0, 0.85, v).mul(sst(0.25, 0.75, n.add(v.mul(0.35)))).mul(0.34), tail = pow(u.oneMinus(), 1.5); m.colorNode = vec4(attribute('aC', 'vec3').mul(edge.mul(1.25).add(body.mul(0.8))).mul(tail).mul(D.z), 1); this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  update(dt: number) {
    this.d.fill(0); let any = false; for (const t of this.list) { for (const q of t.pts) q.t += dt; while (t.pts.length && t.pts[0]!.t > t.life) t.pts.shift(); } this.list.filter((t) => t.pts.length > 1).slice(0, TR).forEach((t, k) => { const P = t.pts.slice(-SEG), n = P.length; if (n < 2) return; any = true; for (let i = 0; i < SEG; i++) { const q = P[Math.max(0, n - 1 - i)]!, o = (k * SEG + i) * 2, u = i < n ? clamp(q.t / t.life) : 1, th = u * u * 0.85, pw = t.power * q.s; this.p.set([lerp(q.a[0], q.b[0], th), lerp(q.a[1], q.b[1], th), lerp(q.a[2], q.b[2], th)], o * 3); this.p.set(q.b, (o + 1) * 3); this.d.set([u, 0, pw, k * 0.37], o * 4); this.d.set([u, 1, pw, k * 0.37], (o + 1) * 4); this.c.set(t.col, o * 3); this.c.set(t.col, (o + 1) * 3); } });
    this.mesh.visible = any; if (any) for (const k of ['position', 'aD', 'aC']) (this.g.getAttribute(k) as THREE.BufferAttribute).needsUpdate = true;
  }
}

// ---------------------------------------------------------------- marks on the ground
const DN = 30, DU = 28, DV = 9;
export type Decal = { kind: number; age: number; life: number; prog: number; alpha: number; col: Col; id: number };
class Decals {
  mesh: THREE.Mesh; list: (Decal | null)[] = Array(DN).fill(null); private used: boolean[] = Array(DN).fill(false); private p = new Float32Array(DN * DU * DV * 3); private u = new Float32Array(DN * DU * DV * 4); private d = new Float32Array(DN * DU * DV * 4); private c = new Float32Array(DN * DU * DV * 3); private g = new THREE.BufferGeometry();
  constructor(sh: Shade) {
    for (const [k, a, s] of [['position', this.p, 3], ['aU', this.u, 4], ['aD', this.d, 4], ['aC', this.c, 3]] as const) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, b); } const I: number[] = []; for (let n = 0; n < DN; n++) for (let i = 0; i < DU - 1; i++) for (let j = 0; j < DV - 1; j++) { const k = (n * DU + i) * DV + j; I.push(k, k + DV, k + 1, k + 1, k + DV, k + DV + 1); } this.g.setIndex(I);
    // aU: across 0..1, along 0..1, metres to the side edge, metres to the far edge. aD: kind, progress, alpha, metres along
    const U = attribute('aU', 'vec4'), D = attribute('aD', 'vec4'), P = positionLocal, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.positionNode = P.add(normalize(cameraPosition.sub(P)).mul(0.22)); const n = texture(sh.tx.noise, P.xz.mul(0.35)), col = attribute('aC', 'vec3');
    const edge = sst(0.1, 0.02, min(U.z, U.w)), front = sst(0.16, 0.0, abs(U.y.sub(D.y))).mul(step(U.y, D.y.add(0.02))), fill = step(U.y, D.y).mul(0.2).add(0.12).mul(n.g.mul(0.5).add(0.75)); const tele = saturate(edge.mul(0.85).add(fill).add(front.mul(0.35))).mul(sst(0, 0.12, U.y));
    const ring = sst(0.2, 0.0, abs(U.y.sub(D.y)).mul(1.6)).mul(n.g.add(0.45)).mul(D.y.oneMinus()); const an = U.x.mul(TAU), cr = abs(fract(U.x.mul(11).add(n.r.mul(1.3)).add(sin(U.y.mul(9)).mul(0.1))).sub(0.5)).mul(2), crack = sst(0.13, 0.0, cr.mul(U.y.add(0.22)).add(U.y.mul(0.07))).mul(sst(1, 0.45, U.y.add(n.g.sub(0.5).mul(0.7)))).add(sst(0.34, 0, U.y).mul(0.5)); const circ = sst(0.07, 0.015, abs(U.w.sub(0.09))).mul(0.9).add(sst(0.55, 1, U.y).mul(0.16)).add(sst(0.05, 0.0, abs(U.w.sub(0.3))).mul(step(0.5, fract(U.x.mul(36)))).mul(0.55)); void an;
    const k = D.x, a = mix(mix(tele, ring, step(0.5, k)), mix(crack, circ, step(2.5, k)), step(1.5, k)); m.colorNode = vec4(col.mul(mix(1.12, 1, step(0.5, k))), a.mul(D.z)); this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  private slot() { let i = this.list.indexOf(null); if (i < 0) i = 0; return i; }
  /** a slice of a circle: the usual shape of a swing */
  arc(x: number, z: number, face: number, half: number, r: number, o: Omit<Decal, 'age'>) { const n = this.slot(); this.list[n] = { ...o, age: 0 }; for (let i = 0; i < DU; i++) for (let j = 0; j < DV; j++) { const u = i / (DU - 1), v = j / (DV - 1), a = face + (u * 2 - 1) * half, q = Math.max(0.02, v * r); this.put(n, i, j, x + Math.sin(a) * q, z + Math.cos(a) * q, u, v, half > 3.1 ? 9 : Math.min(u, 1 - u) * 2 * half * q, r - q, q, o.col); } return n; }
  box(x: number, z: number, face: number, w: number, len: number, o: Omit<Decal, 'age'>) { const n = this.slot(), s = Math.sin(face), c = Math.cos(face); this.list[n] = { ...o, age: 0 }; for (let i = 0; i < DU; i++) for (let j = 0; j < DV; j++) { const u = i / (DU - 1), v = j / (DV - 1), a = (u - 0.5) * w, f = v * len; this.put(n, i, j, x + s * f + c * a, z + c * f - s * a, u, v, Math.min(u, 1 - u) * w, len - f, f, o.col); } return n; }
  private put(n: number, i: number, j: number, x: number, z: number, u: number, v: number, side: number, far: number, along: number, c: Col) { const k = (n * DU + i) * DV + j; this.p.set([x, height(x, z) + 0.03, z], k * 3); this.u.set([u, v, side, far], k * 4); this.d[k * 4 + 3] = along; this.c.set(c, k * 3); }
  update(dt: number) {
    let any = false; const N = DU * DV, touched: number[] = []; this.list.forEach((q, n) => { if (q) { q.age += dt; if (q.age > q.life) { this.list[n] = null; q = null; this.p.fill(0, n * N * 3, (n + 1) * N * 3); } else any = true; touched.push(n); } else if (!this.used[n]) return; else touched.push(n); this.used[n] = !!q; for (let k = n * N; k < (n + 1) * N; k++) { this.d[k * 4] = q?.kind ?? 0; this.d[k * 4 + 1] = q?.prog ?? 0; this.d[k * 4 + 2] = q?.alpha ?? 0; } });
    this.mesh.visible = any; for (const k of ['position', 'aU', 'aD', 'aC']) { const a = this.g.getAttribute(k) as THREE.BufferAttribute; if (a.updateRanges.length > 90) { a.clearUpdateRanges(); a.addUpdateRange(0, a.array.length); } for (const n of touched) a.addUpdateRange(n * N * a.itemSize, N * a.itemSize); if (touched.length) a.needsUpdate = true; }
  }
}

export class Effects {
  bits: Pool; puffs: Pool; glows: Pool; trails: Trails; decals: Decals; group = new THREE.Group(); sun = uniform(1);
  constructor(sh: Shade) {
    const iA = attribute('iA', 'vec4'), iB = attribute('iB', 'vec4'), iC = attribute('iC', 'vec4'), iD = attribute('iD', 'vec4'), L = positionLocal;
    { // solid scraps: straw, petals, leaves, splinters. They tumble, land and stay a while
      const ax = normalize(iC.xyz.add(vec3(0.001, 0.002, 0.001))), c = cos(iC.w), s = sin(iC.w), sz = iA.w.mul(sst(1, 0.82, iD.y)).mul(iD.w), q = vec3(L.x.mul(sz), L.y.mul(sz).mul(iD.x), abs(L.x).mul(sz).mul(0.35)); const R = (p: Node): Node => p.mul(c).add(cross(ax, p).mul(s)).add(ax.mul(dot(ax, p)).mul(c.oneMinus())); const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }); m.positionNode = R(q).add(iA.xyz); const nr = varying(R(vec3(0, 0.25, 1))); void frontFacing;
      m.normalNode = T.transformNormalToView(normalize(mix(nr.mul(T.sign(nr.y.add(0.001))), vec3(0, 1, 0), 0.45))); const vb = varying(iB), w = uv().sub(0.5).mul(2); m.colorNode = vb.rgb.mul(vb.rgb).mul(sh.cloudLight()).mul(1.25); m.emissiveNode = vb.rgb.mul(vb.rgb).mul(vb.a.sub(1).max(0)); m.maskNode = mix(float(1), step(length(w), 1), step(0.5, varying(iD.z))).greaterThan(0.5); this.bits = new Pool(1700, m, 0, true);
    }
    { const m = new THREE.MeshLambertNodeMaterial({ transparent: true, depthWrite: false }); const c = cos(iC.w), s = sin(iC.w), x = L.x.mul(c).sub(L.y.mul(s)), y = L.x.mul(s).add(L.y.mul(c)); m.positionNode = billboard(iA.xyz, x.mul(iA.w), y.mul(iA.w)); m.normalNode = T.transformNormalToView(vec3(0, 1, 0)); const vb = varying(iB), u = varying(iD.y), w = uv().sub(0.5).mul(2), n = texture(sh.tx.noise, uv().mul(0.55).add(varying(iC.xy))).r; m.colorNode = vb.rgb.mul(vb.rgb).mul(sh.cloudLight()); m.opacityNode = sst(1, 0.15, length(w).add(n.sub(0.5).mul(1.1))).mul(vb.a).mul(sst(0, 0.12, u)).mul(pow(u.oneMinus(), 1.4)).mul(varying(iD.w)); this.puffs = new Pool(460, m, 4); }
    { // light: sparks (stretched along flight), stars, soft glows, rings
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const spark = step(9.5, iD.z), v = iC.xyz, sp = length(v), d = v.div(max(sp, 0.001)), to = normalize(cameraPosition.sub(iA.xyz)), side = normalize(cross(d, to).add(vec3(0.0001, 0, 0))); const ps = iA.xyz.add(side.mul(L.x).mul(iA.w)).add(d.mul(L.y).mul(iA.w.mul(iD.x).add(sp.mul(0.035)))); const c = cos(iC.w), s = sin(iC.w); const pb = billboard(iA.xyz.add(to.mul(0.35)), L.x.mul(c).sub(L.y.mul(s)).mul(iA.w), L.x.mul(s).add(L.y.mul(c)).mul(iA.w)); m.positionNode = mix(pb, ps, spark);
      const vb = varying(iB), vd = varying(iD), w = uv().sub(0.5).mul(2), r = length(w), soft = pow(saturate(r.oneMinus()), 2.2), star = pow(saturate(float(1).sub(abs(w.x)).sub(abs(w.y).mul(9))), 1.6).add(pow(saturate(float(1).sub(abs(w.y)).sub(abs(w.x).mul(9))), 1.6)).add(soft.mul(0.8)), ring = sst(0.16, 0, abs(r.sub(0.82))).mul(0.8), line = pow(saturate(abs(w.x).oneMinus()), 1.5).mul(sst(1, 0.4, abs(w.y))); const k = vd.z, sh4 = mix(mix(mix(soft, star, step(0.5, k)), ring, step(1.5, k)), line, step(9.5, k)); m.colorNode = vec4(vb.rgb.mul(sh4).mul(vb.a).mul(pow(vd.y.oneMinus(), 1.6)).mul(vd.w), 1); this.glows = new Pool(760, m, 7); }
    this.trails = new Trails(sh); this.decals = new Decals(sh); this.group.add(this.bits.mesh, this.puffs.mesh, this.glows.mesh, this.trails.mesh, this.decals.mesh); void time; void atan; void min; void floor; void vec4;
  }
  update(dt: number, wx: number, wz: number) { this.bits.update(dt, wx * 0.8, wz * 0.8, true); this.puffs.update(dt, wx * 0.35, wz * 0.35, false); this.glows.update(dt, 0, 0, false); this.trails.update(dt); this.decals.update(dt); }

  // ---------- recipes ----------
  scraps(p: V, dir: V, n: number, kind: 'straw' | 'petal' | 'grass' | 'barley' | 'chip' | 'stone', speed: number, spread = 0.6, up = 1.5) {
    const K = { straw: [STRAW, 0.013, 0.05, 11, 0], petal: [PETAL, 0.05, 0.03, 0.8, 1], grass: [GRASS, 0.011, 0.05, 9, 0], barley: [BARLEY, 0.012, 0.05, 12, 0], chip: [CHIP, 0.03, 0.03, 2.2, 0], stone: [STONE, 0.05, 0.04, 0.9, 1] }[kind] as [Col, number, number, number, number];
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = speed * rnd(0.25, 1), q = rnd(0.75, 1.2), petal = kind === 'petal', heavy = kind === 'stone'; this.bits.add({ x: p[0] + rnd(-0.12, 0.12), y: p[1] + rnd(-0.18, 0.18), z: p[2] + rnd(-0.12, 0.12), vx: dir[0] * s + Math.cos(a) * spread * s * rnd(), vy: dir[1] * s + rnd(0.1, 1) * up, vz: dir[2] * s + Math.sin(a) * spread * s * rnd(), size: K[1] * rnd(0.8, 1.5), len: K[3] * rnd(0.6, 1.3), c: [K[0][0] * q, K[0][1] * q, K[0][2] * q], a: petal ? 1.35 : 1, shape: K[4], g: petal ? 1.7 : heavy ? 14 : 6.5, drag: petal ? 2.4 : heavy ? 0.4 : 2.2, life: heavy ? rnd(1.2, 2.2) : rnd(1.6, 4.2), spin: rnd(-14, 14) }); }
  }
  dust(p: V, n: number, size: number, speed: number, dir: V = [0, 0, 0], a = 0.4, c: Col = [0.78, 0.68, 0.52]) { for (let i = 0; i < n; i++) { const q = rnd(0, TAU), s = speed * rnd(0.3, 1); this.puffs.add({ x: p[0] + Math.cos(q) * 0.12, y: p[1] + rnd(0.02, 0.2), z: p[2] + Math.sin(q) * 0.12, vx: dir[0] * s + Math.cos(q) * s * 0.6, vy: rnd(0.15, 0.7), vz: dir[2] * s + Math.sin(q) * s * 0.6, size: size * rnd(0.6, 1.2), grow: 1.5, a: a * rnd(0.5, 1), c, g: -0.12, drag: 3.4, life: rnd(0.45, 1.05), spin: rnd(-1.2, 1.2) }); } }
  sparks(p: V, dir: V, n: number, speed: number, c: Col = [1.5, 1.25, 0.85]) { for (let i = 0; i < n; i++) { const s = speed * rnd(0.3, 1); this.glows.add({ x: p[0], y: p[1], z: p[2], vx: (dir[0] + rnd(-0.8, 0.8)) * s, vy: (dir[1] + rnd(-0.2, 1)) * s, vz: (dir[2] + rnd(-0.8, 0.8)) * s, size: rnd(0.012, 0.026), len: 3, c, a: rnd(1.4, 3), g: 11, drag: 2.2, life: rnd(0.14, 0.42), shape: 10 }); } }
  star(p: V, size: number, a = 1.6, c: Col = [1, 0.95, 0.85], life = 0.12, rot = rnd(0, 3)) { this.glows.add({ x: p[0], y: p[1], z: p[2], size, a, c, g: 0, spin: 0, ang: rot, life, shape: 1, grow: 0.35 }); }
  ring(p: V, size: number, a: number, c: Col, life = 0.3) { this.glows.add({ x: p[0], y: p[1], z: p[2], size: size * 0.3, a, c, g: 0, spin: 0, life, shape: 2, grow: 2.4 }); }
  glow(p: V, size: number, a: number, c: Col, life: number, vy = 0) { this.glows.add({ x: p[0], y: p[1], z: p[2], vy, size, a, c, g: 0, drag: 0.5, spin: 0, life, shape: 0 }); }
  /** follow a blade between two frames in finer steps, so fast swings stay round */
  track(t: Trail, pivot: V, hilt: V, tip: V, on: boolean, dt: number) {
    if (!this.trails.list.includes(t)) this.trails.list.push(t); const cur = { a: hilt, b: tip, c: pivot }; if (on && t.prev && dt > 0) { const f = t.prev, N = 7, v = Math.hypot(tip[0] - f.b[0], tip[1] - f.b[1], tip[2] - f.b[2]) / dt, quick = clamp((v - 7) / 13); for (let i = 1; i <= N; i++) { const k = i / N, arc = (p0: V, p1: V): V => { const c: V = [lerp(f.c[0], pivot[0], k), lerp(f.c[1], pivot[1], k), lerp(f.c[2], pivot[2], k)], u: V = [p0[0] - f.c[0], p0[1] - f.c[1], p0[2] - f.c[2]], w: V = [p1[0] - pivot[0], p1[1] - pivot[1], p1[2] - pivot[2]], lu = Math.hypot(...u) || 1, lw = Math.hypot(...w) || 1, d: V = [lerp(u[0] / lu, w[0] / lw, k), lerp(u[1] / lu, w[1] / lw, k), lerp(u[2] / lu, w[2] / lw, k)], l = Math.hypot(...d) || 1, r = lerp(lu, lw, k) / l; return [c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r]; }; t.pts.push({ a: arc(f.a, hilt), b: arc(f.b, tip), t: dt * (1 - k), s: quick }); } } t.prev = cur; t.on = on;
  }
  clear() { for (const q of [this.bits, this.puffs, this.glows]) q.live.length = q.once.length = 0; for (const t of this.trails.list) t.pts.length = 0; this.decals.list.fill(null); this.update(0.001, 0, 0); }
  drop(t: Trail) { const i = this.trails.list.indexOf(t); if (i >= 0) this.trails.list.splice(i, 1); }
}
