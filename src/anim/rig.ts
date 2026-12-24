/** Turns a compact pose description into a full skeleton. Knows nothing about time or about the renderer. */
import { add, cross, euler, frame, mad, mix, mul, nlerp, norm, perp, qmul, qx, qy, reach, rot, sph, sub, len, dot, type Q, type V } from './v3';

export type RigDef = { names: string[]; parent: ArrayLike<number>; bind: ArrayLike<number>; index: Record<string, number> };

/** Pose channels. Angles in radians. Hands are placed around the chest as direction + reach, so swings travel in arcs. */
export const CH = {
  px: 0, py: 1, pz: 2, pp: 3, pw: 4, pr: 5,          // pelvis offset, pitch, yaw, roll
  sb: 6, st: 7, ss: 8,                               // spine bend, twist, side
  hp: 9, hw: 10, hr: 11,                             // head, relative to facing
  ra: 12, re: 13, rr: 14, ba: 15, be: 16, rs: 17,    // right hand, blade direction, elbow
  la: 18, le: 19, lr: 20, na: 21, ne: 22, nr: 23, ls: 24, // left hand, shield facing, shield roll, elbow
  grip: 25, gd: 26,                                  // left hand on the shaft (0..1), where along it
} as const;
export const NCH = 27;
export type Pose = Float64Array;
export type Foot = { p: V; yaw: number; pitch: number; toe: number };   // p = ankle projected to the sole; pitch + = heel up; toe = how much toes stay flat
/** edge = direction of the cutting edge in the bind pose; edge2 = the same for a second weapon in the left hand */
export type Hold = { edge: V; tip: number; shield: boolean; edge2?: V };

const EL: V = [0.819, 0.573, 0], ZF: V = [0, 0, 1];
export class Skeleton {
  q: Q[]; p: V[]; readonly n: number; private b: V[]; private I: Record<string, number>; drop = 0; edge: V = [0, -1, 0]; private edgeL: V = [0, -1, 0]; private arm1: number; private arm2: number; readonly leg1: number; readonly leg2: number;
  constructor(public def: RigDef, public hold: Hold, readonly size = 1) {
    this.n = def.names.length; this.I = def.index; this.b = Array.from({ length: this.n }, (_, i) => [def.bind[i * 3]! * size, def.bind[i * 3 + 1]! * size, def.bind[i * 3 + 2]! * size]); this.q = this.b.map(() => [0, 0, 0, 1]); this.p = this.b.map((x) => [...x]);
    const L = (a: string, c: string) => len(sub(this.bind(a), this.bind(c))); this.arm1 = L('armR', 'foreR'); this.arm2 = L('foreR', 'handR'); this.leg1 = L('thighR', 'shinR'); this.leg2 = L('shinR', 'footR');
  }
  bind(n: string) { return this.b[this.I[n]!]!; }
  at(n: string) { return this.p[this.I[n]!]!; }
  rotOf(n: string) { return this.q[this.I[n]!]!; }
  /** put every joint back at the end of its parent, keeping all turns: lengths stay true after a blend */
  chain() { for (let i = 1; i < this.n; i++) { const j = this.def.parent[i]!; this.p[i] = add(this.p[j]!, rot(this.q[j]!, sub(this.b[i]!, this.b[j]!))); } }
  private child(n: string, par: string, q?: Q) { const i = this.I[n]!, j = this.I[par]!; this.p[i] = add(this.p[j]!, rot(this.q[j]!, sub(this.b[i]!, this.b[j]!))); this.q[i] = q ?? this.q[j]!; return i; }
  /** a point given in the bind pose, carried by a bone */
  point(bone: string, bindPos: V): V { const i = this.I[bone]!; return add(this.p[i]!, rot(this.q[i]!, sub(bindPos, this.b[i]!))); }

  /** root = ground point, yaw = facing, feet in world space. extra = recoil added on top (bend, twist, side) */
  solve(P: Pose, root: V, yaw: number, L: Foot, R: Foot, dt: number, extra: V = [0, 0, 0], edgeHint: V | null = null, edgeHintL: V | null = null) {
    const I = this.I, F = qy(yaw), c = (k: keyof typeof CH) => P[CH[k]]!; const B = this.bind('pelvis');
    // hips first, low enough for planted feet to reach
    let hip = add(root, rot(F, [c('px'), B[1] + c('py'), c('pz')])); const pq = qmul(F, euler(c('pp') + extra[0] * 0.25, c('pw') + extra[1] * 0.2, c('pr') + extra[2] * 0.3)); const max = (this.leg1 + this.leg2) * 0.992; let need = 0; const ank = (f: Foot, s: string) => this.ankle(f, s);
    for (const [f, s] of [[L, 'L'], [R, 'R']] as const) { const h = add(hip, rot(pq, sub(this.bind('thigh' + s), B))), a = ank(f, s), dx = h[0] - a[0], dz = h[2] - a[2], r = Math.sqrt(Math.max(0.04, max * max - dx * dx - dz * dz)); need = Math.max(need, h[1] - (a[1] + r)); }
    this.drop += (Math.min(need, 0.42) - this.drop) * (1 - Math.exp(-(need > this.drop ? 60 : 14) * dt)); hip = mad(hip, [0, 1, 0], -this.drop); this.q[I.pelvis!] = pq; this.p[I.pelvis!] = hip;
    let q = pq; const e = euler((c('sb') + extra[0]) / 3, (c('st') + extra[1]) / 3, (c('ss') + extra[2]) / 3); for (const [n, par] of [['spine1', 'pelvis'], ['spine2', 'spine1'], ['chest', 'spine2']] as const) { q = qmul(q, e); this.child(n, par, q); }
    const hq = qmul(F, euler(c('hp') + extra[0] * 0.55, c('hw') + extra[1] * 0.45, c('hr') + extra[2] * 0.6)); this.child('neck', 'chest', nlerp(q, hq, 0.5)); this.child('head', 'neck', hq);
    // arms
    const piv = this.point('chest', [0, 1.42 * (B[1] / 0.955), 0]), xq = qmul(F, euler(extra[0], extra[1], extra[2])); const dirW = (a: number, el: number) => rot(xq, sph(a, el));
    const blade = dirW(c('ba'), c('be')); const gR = mad(piv, dirW(c('ra'), c('re')), c('rr'));
    let e0 = perp(this.edge, blade); const fore0 = norm(sub(gR, add(this.point('chest', this.bind('armR')), rot(F, [-0.1, -0.22, -0.05])))); const nat = perp(fore0, blade, e0); e0 = edgeHint ? perp(mix(nat, edgeHint, Math.min(1, len(edgeHint))), blade, e0) : nat; this.edge = perp(mix(this.edge, e0, 1 - Math.exp(-26 * dt)), blade, e0);
    const hr = frame(ZF, this.hold.edge, blade, this.edge); this.arm('R', gR, hr, c('rs'), F);
    let gL = mad(piv, dirW(c('la'), c('le')), c('lr')), nl = dirW(c('na'), c('ne')); const up = perp(rot(xq, [Math.sin(c('nr')), Math.cos(c('nr')), 0]), nl, [0, 0, 1]); let hl = frame(EL, ZF, nl, up); const g = c('grip');
    if (this.hold.edge2) { // a second weapon: N is where it points, its edge leads the swing
      const f1 = norm(sub(gL, add(this.point('chest', this.bind('armL')), rot(F, [0.1, -0.22, -0.05])))), n1 = perp(f1, nl, this.edgeL), w = edgeHintL ? perp(mix(n1, edgeHintL, Math.min(1, len(edgeHintL))), nl, this.edgeL) : n1; this.edgeL = perp(mix(this.edgeL, w, 1 - Math.exp(-26 * dt)), nl, w); hl = frame(ZF, this.hold.edge2, nl, this.edgeL); }
    if (g > 0) { const on = mad(gR, blade, c('gd')), sd = norm(sub(on, this.point('chest', this.bind('armL')))), hq2 = frame(ZF, [0.573, -0.819, 0], blade, perp(sd, blade)); gL = mix(gL, on, g); hl = nlerp(hl, hq2, g); }
    this.arm('L', gL, hl, c('ls'), F); this.leg('L', L, pq); this.leg('R', R, pq);
  }
  private arm(s: 'L' | 'R', grip: V, hq: Q, swivel: number, F: Q) {
    const sg = s === 'L' ? 1 : -1, cl = 'clav' + s, ar = 'arm' + s, fo = 'fore' + s, ha = 'hand' + s; const wrist = sub(grip, rot(hq, sub(this.bind('grip' + s), this.bind(ha)))); this.child(cl, 'chest'); const cq = this.rotOf('chest'), cp = this.at(cl);
    const d0 = norm(rot(cq, sub(this.bind(ar), this.bind(cl)))), to = norm(sub(wrist, cp)); this.q[this.I[cl]!] = qmul(nlerp([0, 0, 0, 1], frameTo(d0, to), 0.2), cq); this.child(ar, cl);
    const o = this.at(ar); const pole = rot(nlerp(F, cq, 0.6), norm([sg * (0.45 + swivel), -0.75 + swivel * 0.75, -0.45])); const k = reach(o, wrist, this.arm1, this.arm2, pole);
    const u0 = norm(sub(this.bind(fo), this.bind(ar))), f0 = norm(sub(this.bind(ha), this.bind(fo))), h0 = norm(cross(u0, [0, 0, 1])), u = norm(sub(k.mid, o)), f = norm(sub(k.end, k.mid)); let h = cross(u, f); h = len(h) > 1e-3 ? norm(h) : norm(cross(k.side, u)); const aq = frame(u0, h0, u, h); this.q[this.I[ar]!] = aq; this.child(fo, ar);
    const fq = frame(f0, h0, f, h), tw = frame(f, rot(fq, [0, 0, 1]), f, rot(hq, [0, 0, 1])); this.q[this.I[fo]!] = qmul(nlerp([0, 0, 0, 1], tw, 0.55), fq); this.child(ha, fo, hq); this.child('grip' + s, ha); const pad = this.I['pad' + s]; if (pad !== undefined) { this.child('pad' + s, cl); this.q[pad] = nlerp(this.rotOf(cl), aq, 0.45); }
  }
  ankle(f: Foot, s: string): V { const a = this.bind('foot' + s), t = this.bind('toe' + s), piv: V = f.pitch > 0 ? [0, 0, t[2] - a[2]] : [0, 0, -0.07], q = qmul(qy(f.yaw), qx(f.pitch)); return add(f.p, add(rot(qy(f.yaw), piv), rot(q, sub([0, a[1], 0], piv)))); }
  private leg(s: 'L' | 'R', f: Foot, pq: Q) {
    const th = 'thigh' + s, sh = 'shin' + s, fo = 'foot' + s, sg = s === 'L' ? 1 : -1; this.child(th, 'pelvis'); const o = this.at(th), a = this.ankle(f, s), fw = rot(qy(f.yaw), [0, 0, 1]), pf = rot(pq, [sg * 0.12, 0, 1]); const k = reach(o, a, this.leg1, this.leg2, norm(add(mul(fw, 0.6), mul(pf, 0.7))));
    const u0 = norm(sub(this.bind(sh), this.bind(th))), f0 = norm(sub(this.bind(fo), this.bind(sh))), h0: V = [1, 0, 0], u = norm(sub(k.mid, o)), w = norm(sub(k.end, k.mid)); let h = cross(k.side, u); h = norm(h, [1, 0, 0]); h = mul(h, Math.sign(dot(h, rot(pq, [1, 0, 0]))) || 1);
    this.q[this.I[th]!] = frame(u0, h0, u, h); this.child(sh, th); this.q[this.I[sh]!] = frame(f0, h0, w, h); const q = qmul(qy(f.yaw), qx(f.pitch)); this.child(fo, sh, q); this.child('toe' + s, fo, nlerp(q, qmul(qy(f.yaw), qx(Math.min(0, f.pitch))), f.toe));
  }
  tip(k: number): V { return this.point('gripR', add(this.bind('gripR'), [0, 0, k * this.size])); }
  tipL(k: number): V { return this.point('gripL', add(this.bind('gripL'), [0, 0, k * this.size])); }
  /** write skin matrices: rows of [size * R, p - R * bind], where bind already carries the size */
  write(out: Float32Array, o: number) {
    const S = this.size;
    for (let i = 0; i < this.n; i++, o += 12) {
      const [x, y, z, w] = this.q[i]!, p = this.p[i]!, b = this.b[i]!; const a = 1 - 2 * (y * y + z * z), c = 2 * (x * y - z * w), d = 2 * (x * z + y * w), e = 2 * (x * y + z * w), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z - x * w), h = 2 * (x * z - y * w), j = 2 * (y * z + x * w), k = 1 - 2 * (x * x + y * y);
      out[o] = a * S; out[o + 1] = c * S; out[o + 2] = d * S; out[o + 3] = p[0] - (a * b[0] + c * b[1] + d * b[2]); out[o + 4] = e * S; out[o + 5] = f * S; out[o + 6] = g * S; out[o + 7] = p[1] - (e * b[0] + f * b[1] + g * b[2]); out[o + 8] = h * S; out[o + 9] = j * S; out[o + 10] = k * S; out[o + 11] = p[2] - (h * b[0] + j * b[1] + k * b[2]);
    }
  }
}
const frameTo = (a: V, b: V): Q => { const c = cross(a, b), k = 1 + dot(a, b); return k < 1e-3 ? [0, 0, 0, 1] : (() => { const l = Math.hypot(c[0], c[1], c[2], k); return [c[0] / l, c[1] / l, c[2] / l, k / l] as Q; })(); };
