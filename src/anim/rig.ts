/** Turns a compact pose description into a full skeleton. Knows nothing about time or about the renderer. */
import { hyp, TAU, wrap } from '../sim/math';
import { BOW_BONES, Bowstring, swing, type Bow } from './bow';
import { add, cross, euler, frame, mad, mix, mul, nlerp, norm, perp, qmul, qx, qy, reach, rot, sph, sub, len, dot, type Q, type V } from './v3';

export type RigDef = { names: string[]; parent: ArrayLike<number>; bind: ArrayLike<number>; index: Record<string, number> };

/** Pose channels. Angles in radians. Hands are placed around the chest as direction + reach, so swings travel in arcs. */
export const CH = {
  px: 0, py: 1, pz: 2, pp: 3, pw: 4, pr: 5,          // pelvis offset, pitch, yaw, roll
  sb: 6, st: 7, ss: 8,                               // spine bend, twist, side
  hp: 9, hw: 10, hr: 11,                             // head, relative to facing
  ra: 12, re: 13, rr: 14, ba: 15, be: 16, rs: 17,    // right hand, blade direction, elbow
  la: 18, le: 19, lr: 20, na: 21, ne: 22, nr: 23, ls: 24, // left hand, shield facing, shield roll, elbow
  grip: 25, gd: 26,                                  // left hand on the shaft (0..1), where along it. With a bow: right hand on the string, how far back
} as const;
export const NCH = 27;
export type Pose = Float64Array;
export type Foot = { p: V; yaw: number; pitch: number; toe: number };   // p = ankle projected to the sole; pitch + = heel up; toe = how much toes stay flat
/** edge = direction of the cutting edge in the bind pose; edge2 = the same for a second weapon in the left hand. tip = how far the weapon reaches from the hand. shield = the left hand carries something that has a front. level = held flat like a crossbow: the edge always looks at the ground. butt = how far it reaches behind the hand */
export type Hold = { edge: V; tip: number; shield: boolean; edge2?: V; level?: boolean; butt?: number; /** townspeople: how closed each hand is (right, left), and whether there is something in it */ close?: [number, number]; has?: [boolean, boolean]; /** a bow in the left hand. The shaft channel then puts the right hand on the string, this far behind the bow; N's third number says which way the arrow points */ bow?: Bow };

const EL: V = [0.819, 0.573, 0], BACK_EDGE: V = [0.573, -0.819, 0], ZF: V = [0, 0, 1], DEG = Math.PI / 180;
/** how far each finger bends at its three joints, in degrees, round a handle and at rest */
const FINGERS: [string, V, V][] = [['index', [64, 56, 52], [9, 16, 9]], ['middle', [67, 55, 50], [13, 21, 12]], ['ring', [66, 51, 55], [16, 25, 14]], ['little', [56, 44, 48], [19, 27, 16]]];
/** where the three parts of a closed thumb point: along the hand, toward the thumb's side, toward the back of the hand */
const THUMB: V[] = [[0.028, 0.026, -0.024], [0.028, 0.004, -0.019], [0.027, -0.006, -0.01]];
export class Skeleton {
  q: Q[]; p: V[]; readonly n: number; private b: V[]; private I: Record<string, number>; /** false while the weapons are put away */ armed = true; drop = 0; edge: V = [0, -1, 0]; private edgeL: V = [0, -1, 0]; /** with a bow: its string, where the arrow's end sits, where it points, whether the fingers are on it, and whether what lies on it is burning */ lit = false; string: Bowstring | null = null; nock: V = [0, 0, 0]; aim: V = [0, 0, 1]; on = false; private arm1: number; private arm2: number; readonly leg1: number; readonly leg2: number;
  /** how closed each hand is: right, left. want = where it is heading */
  close: [number, number] = [1, 1]; want: [number, number] = [1, 1]; /** 0 = arms as the pose says, 1 = hanging */ rest = 0; private far: number; private fing: Record<'L' | 'R', { along: V; side: V; back: V; axis: V; bones: { i: number; par: number; open: number; shut: number }[]; thumb: { i: number; par: number; q: Q }[] }> | null = null;
  constructor(public def: RigDef, public hold: Hold, readonly size = 1) {
    this.n = def.names.length; this.I = def.index; this.b = Array.from({ length: this.n }, (_, i) => [def.bind[i * 3]! * size, def.bind[i * 3 + 1]! * size, def.bind[i * 3 + 2]! * size]); this.q = this.b.map(() => [0, 0, 0, 1]); this.p = this.b.map((x) => [...x]);
    const L = (a: string, c: string) => len(sub(this.bind(a), this.bind(c))); this.arm1 = L('armR', 'foreR'); this.arm2 = L('foreR', 'handR'); this.leg1 = L('thighR', 'shinR'); this.leg2 = L('shinR', 'footR'); if (hold.bow) this.string = new Bowstring(hold.bow);
    // poses were drawn for arms 55 cm long. Other bodies reach a little less far, so their elbows bend the same way
    this.far = this.I.index0R === undefined ? 1 : (this.arm1 + this.arm2) / (0.55 * size); if (this.I.index0R !== undefined) this.fing = { L: this.grasp('L'), R: this.grasp('R') };
  }
  /** the directions of one hand and the bones of its fingers */
  private grasp(s: 'L' | 'R') {
    const I = this.I, b = (n: string) => this.bind(n + s), along = norm(sub(b('middle0'), b('hand'))), side = perp(norm(sub(b('index0'), b('little0'))), along), back0 = cross(side, along), back = s === 'L' ? mul(back0, dot(back0, [1, 0, 0]) < 0 ? -1 : 1) : mul(back0, dot(back0, [-1, 0, 0]) < 0 ? -1 : 1), axis = norm(cross(along, mul(back, -1)));
    const bones = FINGERS.flatMap(([n, shut, open]) => [0, 1, 2].map((k) => ({ i: I[n + k + s]!, par: k ? I[n + (k - 1) + s]! : I['hand' + s]!, open: open[k]! * DEG, shut: shut[k]! * DEG }))), end = [b('thumb1'), b('thumb2'), add(b('thumb2'), sub(b('thumb2'), b('thumb1')))];
    const thumb = THUMB.map((t, k) => ({ i: I['thumb' + k + s]!, par: k ? I['thumb' + (k - 1) + s]! : I['hand' + s]!, q: frameTo(norm(sub(end[k]!, b('thumb' + k))), norm(add(add(mul(along, t[0]), mul(side, t[1])), mul(back, t[2])))) })); return { along, side, back, axis, bones, thumb };
  }
  /** fingers follow the hand and curl by how closed it is */
  private curl(s: 'L' | 'R', c: number) {
    const f = this.fing![s], hq = this.rotOf('hand' + s); let turn = 0;
    f.bones.forEach((b, n) => { turn = (n % 3 ? turn : 0) + b.open + (b.shut - b.open) * c; const k = Math.sin(turn / 2); this.p[b.i] = add(this.p[b.par]!, rot(this.q[b.par]!, sub(this.b[b.i]!, this.b[b.par]!))); this.q[b.i] = qmul(hq, [f.axis[0] * k, f.axis[1] * k, f.axis[2] * k, Math.cos(turn / 2)]); });
    for (const b of f.thumb) { this.p[b.i] = add(this.p[b.par]!, rot(this.q[b.par]!, sub(this.b[b.i]!, this.b[b.par]!))); this.q[b.i] = qmul(hq, nlerp([0, 0, 0, 1], b.q, 0.25 + 0.75 * c)); }
  }
  /** after the hands are in place */
  hands(dt: number) { if (!this.fing) return; const k = 1 - Math.exp(-13 * dt); for (const i of [0, 1] as const) this.close[i] += (this.want[i] - this.close[i]) * k; this.curl('R', this.close[0]); this.curl('L', this.close[1]); }
  bind(n: string) { return this.b[this.I[n]!]!; }
  at(n: string) { return this.p[this.I[n]!]!; }
  rotOf(n: string) { return this.q[this.I[n]!]!; }
  /** put every joint back at the end of its parent, keeping all turns: lengths stay true after a blend */
  chain() { for (let i = 1; i < this.n; i++) { const j = this.def.parent[i]!; this.p[i] = add(this.p[j]!, rot(this.q[j]!, sub(this.b[i]!, this.b[j]!))); } this.slack(0); }
  /** the bow after somebody else moved the hand: nobody is pulling */ slack(dt: number) { if (this.string && this.hold.bow && this.I.bowU0 !== undefined) this.bend_(dt, 0); }
  private child(n: string, par: string, q?: Q) { const i = this.I[n]!, j = this.I[par]!; this.p[i] = add(this.p[j]!, rot(this.q[j]!, sub(this.b[i]!, this.b[j]!))); this.q[i] = q ?? this.q[j]!; return i; }
  /** a point given in the bind pose, carried by a bone */
  point(bone: string, bindPos: V): V { const i = this.I[bone]!; return add(this.p[i]!, rot(this.q[i]!, sub(bindPos, this.b[i]!))); }

  /** the same, written into o */ pointTo(o: V, i: number, b: V) { const q = this.q[i]!, p = this.p[i]!, c = this.b[i]!, X = b[0] - c[0], Y = b[1] - c[1], Z = b[2] - c[2], x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * Z - z * Y), ty = 2 * (z * X - x * Z), tz = 2 * (x * Y - y * X); o[0] = p[0] + X + w * tx + y * tz - z * ty; o[1] = p[1] + Y + w * ty + z * tx - x * tz; o[2] = p[2] + Z + w * tz + x * ty - y * tx; }

  /** root = ground point, yaw = facing, feet in world space. extra = recoil added on top (bend, twist, side) */
  solve(P: Pose, root: V, yaw: number, L: Foot, R: Foot, dt: number, extra: V = [0, 0, 0], edgeHint: V | null = null, edgeHintL: V | null = null) {
    const I = this.I, F = qy(yaw), c = (k: keyof typeof CH) => P[CH[k]]!; const B = this.bind('pelvis'); this.most = 26 * dt;
    // hips first, low enough for planted feet to reach
    let hip = add(root, rot(F, [c('px'), B[1] + c('py'), c('pz')])); const pq = qmul(F, euler(c('pp') + extra[0] * 0.25, c('pw') + extra[1] * 0.2, c('pr') + extra[2] * 0.3)); const max = (this.leg1 + this.leg2) * 0.992; let need = 0; const ank = (f: Foot, s: string) => this.ankle(f, s);
    for (const [f, s] of [[L, 'L'], [R, 'R']] as const) { const h = add(hip, rot(pq, sub(this.bind('thigh' + s), B))), a = ank(f, s), dx = h[0] - a[0], dz = h[2] - a[2], r = Math.sqrt(Math.max(0.04, max * max - dx * dx - dz * dz)); need = Math.max(need, h[1] - (a[1] + r)); }
    this.drop += (Math.min(need, 0.42) - this.drop) * (1 - Math.exp(-(need > this.drop ? 60 : 14) * dt)); hip = mad(hip, [0, 1, 0], -this.drop); this.q[I.pelvis!] = pq; this.p[I.pelvis!] = hip;
    let q = pq; const e = euler((c('sb') + extra[0]) / 3, (c('st') + extra[1]) / 3, (c('ss') + extra[2]) / 3); for (const [n, par] of [['spine1', 'pelvis'], ['spine2', 'spine1'], ['chest', 'spine2']] as const) { q = qmul(q, e); this.child(n, par, q); }
    const hq = qmul(F, euler(c('hp') + extra[0] * 0.55, c('hw') + extra[1] * 0.45, c('hr') + extra[2] * 0.6)); this.child('neck', 'chest', nlerp(q, hq, 0.5)); this.child('head', 'neck', hq);
    // arms
    const piv = this.point('chest', [0, this.bind('armL')[1] - 0.035 * this.size, 0]), far = this.far, xq = qmul(F, euler(extra[0], extra[1], extra[2])); const dirW = (a: number, el: number) => rot(xq, sph(a, el)), ahead0 = rot(xq, [0, 0, 1]);
    const bow = this.hold.bow; let gL = mad(piv, dirW(c('la'), c('le')), c('lr') * far), nl = dirW(c('na'), c('ne')), aim: V = ahead0; if (bow) { nl = this.clear(nl, root[1], gL, 'L', yaw, dt); aim = perp(dirW(c('nr'), 0), nl, [0, 0, 1]); }
    const lev = this.hold.level, down = rot(xq, [0, -1, 0]), ahead = ahead0, pull = bow ? Math.max(0, Math.min(1, c('grip'))) : 0, g = bow ? 0 : c('grip'); let blade = bow ? swing(dirW(c('ba'), c('be')), nl, pull) : this.clear(dirW(c('ba'), c('be')), root[1], mad(piv, dirW(c('ra'), c('re')), c('rr') * far), 'R', yaw, dt); let gR = mad(piv, dirW(c('ra'), c('re')), c('rr') * far), on: V | null = null, hq2: Q | null = null; if (bow) gR = mix(gR, mad(gL, aim, -Math.min(c('gd'), bow.half * 0.82) * this.size), pull);
    if (g > 0) { // both hands on one shaft. The second hand has to reach it, so the whole weapon comes closer when it can't
      const sL = this.point('chest', this.bind('armL')); for (let i = 0; i < 2; i++) { on = mad(gR, blade, c('gd') * this.size); const sd = norm(sub(on, sL)); hq2 = frame(ZF, [0.573, -0.819, 0], blade, lev ? perp([0, -1, 0], blade, ahead) : perp(sd, blade)); const w = sub(sub(on, rot(hq2, sub(this.bind('gripL'), this.bind('handL')))), sL), l = len(w), over = l - (this.arm1 + this.arm2) * 1.02; if (over <= 0) break; gR = mad(gR, w, (-over / l) * g); } on = mad(gR, blade, c('gd') * this.size); blade = this.clear(blade, root[1], gR); }
    let e0 = perp(this.edge, blade); const fore0 = norm(sub(gR, add(this.point('chest', this.bind('armR')), rot(F, [-0.1, -0.22, -0.05])))); const nat = perp(fore0, blade, e0); e0 = edgeHint && !bow ? perp(mix(nat, edgeHint, Math.min(1, len(edgeHint))), blade, e0) : nat; this.edge = perp(mix(this.edge, e0, 1 - Math.exp(-26 * dt)), blade, e0);
    const hr = frame(ZF, this.hold.edge, blade, lev ? perp(down, blade, ahead) : this.edge); const has = this.hold.has; this.arm('R', gR, hr, c('rs'), F, dt, bow ? 0 : has ? +has[0] : this.armed ? 1 : 0);
    if (this.hold.edge2 && !bow) nl = this.clear(nl, root[1], gL, 'L', yaw, dt); const up = perp(rot(xq, [Math.sin(c('nr')), Math.cos(c('nr')), 0]), nl, [0, 0, 1]); let hl = bow ? frame(ZF, this.hold.edge2!, nl, aim) : frame(EL, ZF, nl, up);
    if (this.hold.edge2 && !bow) { // a second weapon: N is where it points, its edge leads the swing
      const f1 = norm(sub(gL, add(this.point('chest', this.bind('armL')), rot(F, [0.1, -0.22, -0.05])))), n1 = perp(f1, nl, this.edgeL), w = edgeHintL ? perp(mix(n1, edgeHintL, Math.min(1, len(edgeHintL))), nl, this.edgeL) : n1; this.edgeL = perp(mix(this.edgeL, w, 1 - Math.exp(-26 * dt)), nl, w); hl = frame(ZF, this.hold.edge2, nl, lev ? perp(down, nl, ahead) : this.edgeL); }
    if (on && hq2) { gL = mix(gL, on, g); hl = nlerp(hl, hq2, g); }
    if (this.fing) { // nothing to hold: the arms hang beside the body, hands as they grew
      this.rest += ((this.armed ? 0 : 1) - this.rest) * (1 - Math.exp(-7 * dt)); const k = this.rest, w = k * k * (3 - 2 * k); if (k > 0.002) { const cq = this.rotOf('chest'); for (const s of ['R', 'L'] as const) {
        const sg = s === 'L' ? 1 : -1, sh = this.point('chest', this.bind('arm' + s)), dn = norm(rot(nlerp(F, cq, 0.35), [sg * 0.2, -1, 0.07])), a0 = norm(sub(this.bind('hand' + s), this.bind('arm' + s))), hq0 = qmul(frameTo(rot(F, a0), dn), F), g0 = add(mad(sh, dn, (this.arm1 + this.arm2) * 0.965), rot(hq0, sub(this.bind('grip' + s), this.bind('hand' + s)))); if (s === 'R') this.arm('R', mix(gR, g0, w), nlerp(hr, hq0, w), c('rs') * (1 - w), F, 0, 0); else { gL = mix(gL, g0, w); hl = nlerp(hl, hq0, w); } } }
    }
    const both = has ? Math.max(+has[1], g) : this.armed ? (this.hold.shield || this.hold.edge2 ? 1 : g) : 0; this.arm('L', gL, hl, c('ls') * (1 - this.rest), F, dt, both); this.want = bow ? [this.armed ? 0.45 + 0.45 * pull : 0, both] : this.hold.close ? [this.hold.close[0], Math.max(this.hold.close[1], g)] : [this.armed ? 1 : 0, both]; this.hands(dt); this.leg('L', L, pq); this.leg('R', R, pq); Object.assign(this.bend, this.now); if (this.string && I.bowU0 !== undefined) { if (this.slung) this.sling(); else if (bow) this.bend_(dt, pull); }
  }
  /** the bow hangs across the back, its string over the chest */ slung = false;
  private sling() {
    const s = this.string!, q0 = this.rotOf('chest'), p = add(this.point('chest', this.bind('chest')), rot(q0, [0.02 * this.size, 0.02, -0.27 * this.size])), Y = ZF, Z = BACK_EDGE, X = cross(Y, Z), q = qmul(q0, frame(Y, Z, norm([0.5, 0.86, 0.06]), [0, 0, -1]));
    s.step(0.01, null); s.write((i, a, b) => { const n = this.I[BOW_BONES[i]!]!; this.p[n] = a; this.q[n] = b; }, p, q, X, Y, Z, this.size); const h = this.I.bowH; if (h !== undefined) { this.p[h] = p; this.q[h] = q; } this.on = false;
  }
  /** the string goes where the fingers are, and the bow gives way. All of it hangs on the left hand */
  private bend_(dt: number, pull: number) {
    const s = this.string!, h = this.I.gripL!, p = this.p[h]!, q = this.q[h]!, Y = ZF, Z = this.hold.edge2!, X = cross(Y, Z), S = this.size; this.on = this.armed && pull > 0.5; const d = sub(this.at('gripR'), p), ax = (a: V) => dot(d, rot(q, a)) / S;
    const H = this.I.bowH; if (H !== undefined) { this.p[H] = p; this.q[H] = q; } s.step(dt, this.on ? [ax(X), ax(Y), ax(Z)] : null); s.write((i, a, b) => { const n = this.I[BOW_BONES[i]!]!; this.p[n] = a; this.q[n] = b; }, p, q, X, Y, Z, S); this.nock = add(p, rot(q, mul(add(add(mul(X, s.at[0]), mul(Y, s.at[1])), mul(Z, s.at[2])), S))); this.aim = norm(sub(add(p, rot(q, mul(Y, 0.012 * S))), this.nock));
  }
  /** how far each hand has rolled round the handle, and how much of that it holds on to */
  private roll = { L: 0, R: 0 }; /** a crossbow is held from outside and a little below, with the thumb on top, and the hand hardly moves on it */ private static readonly STOCK = 1.85;
  /** Real wrists don't fold back on themselves. A hand round a handle can take hold from any side, so it rolls round it until it lines up with the forearm; what it holds stays where the pose wants it. An empty hand simply bends less. */
  private wrist(s: 'L' | 'R', grip: V, hq: Q, swivel: number, F: Q, dt: number, held: number): Q {
    const a = this.fing![s].along, z = rot(hq, [0, 0, 1]), al = rot(hq, a), ap = norm(sub(al, mul(z, dot(al, z)))), side = cross(z, ap); const turned = () => { const k = this.roll[s] / 2; return qmul([z[0] * Math.sin(k), z[1] * Math.sin(k), z[2] * Math.sin(k), Math.cos(k)], hq); };
    if (held > 0) { this.place(s, grip, turned(), swivel, F); const f = norm(sub(this.at('hand' + s), this.at('fore' + s))), x = dot(f, ap), y = dot(f, side), flat = Math.min(1, hyp(x, y)), off = Math.atan2(y, x), free = 0.45, at = s === 'L' ? -Skeleton.STOCK : Skeleton.STOCK, by = off - at - Math.PI * 2 * Math.round((off - at) / (Math.PI * 2)), want = this.hold.level ? held * (at + Math.max(-0.3, Math.min(0.3, by * 0.3))) : held * Math.sign(off) * Math.max(0, Math.abs(off) - free); let d = want - this.roll[s]; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); this.roll[s] += d * (1 - Math.exp(-42 * (this.hold.level ? 0.5 : flat) * dt)); this.roll[s] -= Math.PI * 2 * Math.round(this.roll[s] / (Math.PI * 2)); }
    let h = turned(); this.place(s, grip, h, swivel, F); const f = norm(sub(this.at('hand' + s), this.at('fore' + s))), v = rot(h, a), t = Math.acos(Math.max(-1, Math.min(1, dot(f, v)))), more = Math.max(0, t - 0.7), give = more * (1 - held) + held * 0.5 * (1 - Math.exp(-more / 0.5)); // a handle may lie across the palm by up to half a radian
    if (give > 0) h = qmul(nlerp([0, 0, 0, 1], frameTo(v, f), give / t), h);
    return h;
  }
  private arm(s: 'L' | 'R', grip: V, hq: Q, swivel: number, F: Q, dt: number, held: number) {
    if (!this.fing) return this.place(s, grip, hq, swivel, F);
    this.place(s, grip, this.wrist(s, grip, hq, swivel, F, dt, held), swivel, F); if (held > 0) this.q[this.I['grip' + s]!] = hq;
  }
  /** Elbows and knees swing round to their other side, they don't jump there: which way each one points, turned at most so far in one step */
  private bend: Record<string, V> = {}; private now: Record<string, V> = {}; private most = 0;
  private toward(k: string, o: V, t: V, pole: V): V {
    const ax = norm(sub(t, o)), w = perp(pole, ax), b = this.bend[k]; if (!b) return (this.now[k] = w); const f = perp(b, ax, w), c = dot(f, w), a = Math.acos(Math.max(-1, Math.min(1, c))); if (a <= this.most) return (this.now[k] = w); const m = Math.sign(dot(cross(f, w), ax)) || 1, r = m * this.most; return (this.now[k] = norm(add(mul(f, Math.cos(r)), mul(cross(ax, f), Math.sin(r)))));
  }
  private place(s: 'L' | 'R', grip: V, hq: Q, swivel: number, F: Q) {
    const sg = s === 'L' ? 1 : -1, cl = 'clav' + s, ar = 'arm' + s, fo = 'fore' + s, ha = 'hand' + s; const wrist = sub(grip, rot(hq, sub(this.bind('grip' + s), this.bind(ha)))); this.child(cl, 'chest'); const cq = this.rotOf('chest'), cp = this.at(cl);
    const d0 = norm(rot(cq, sub(this.bind(ar), this.bind(cl)))), to = norm(sub(wrist, cp)); this.q[this.I[cl]!] = qmul(nlerp([0, 0, 0, 1], frameTo(d0, to), 0.2), cq); this.child(ar, cl);
    const o = this.at(ar); const pole = rot(nlerp(F, cq, 0.6), norm([sg * (0.45 + swivel), -0.75 + swivel * 0.75, -0.45])); const k = reach(o, wrist, this.arm1, this.arm2, this.toward('arm' + s, o, wrist, pole));
    const u0 = norm(sub(this.bind(fo), this.bind(ar))), f0 = norm(sub(this.bind(ha), this.bind(fo))), h0 = norm(cross(u0, [0, 0, 1])), u = norm(sub(k.mid, o)), f = norm(sub(k.end, k.mid)); let h = cross(u, f); h = len(h) > 1e-3 ? norm(h) : norm(cross(k.side, u)); const aq = frame(u0, h0, u, h); this.q[this.I[ar]!] = aq; this.child(fo, ar);
    const fq = frame(f0, h0, f, h), tw = frame(f, rot(fq, [0, 0, 1]), f, rot(hq, [0, 0, 1])); this.q[this.I[fo]!] = qmul(nlerp([0, 0, 0, 1], tw, 0.55), fq); this.child(ha, fo, hq); this.child('grip' + s, ha); const pad = this.I['pad' + s]; if (pad !== undefined) { this.child('pad' + s, cl); this.q[pad] = nlerp(this.rotOf(cl), aq, 0.45); }
  }
  ankle(f: Foot, s: string): V { const a = this.bind('foot' + s), t = this.bind('toe' + s), piv: V = f.pitch > 0 ? [0, 0, t[2] - a[2]] : [0, 0, -0.07], q = qmul(qy(f.yaw), qx(f.pitch)); return add(f.p, add(rot(qy(f.yaw), piv), rot(q, sub([0, a[1], 0], piv)))); }
  private leg(s: 'L' | 'R', f: Foot, pq: Q) {
    const th = 'thigh' + s, sh = 'shin' + s, fo = 'foot' + s, sg = s === 'L' ? 1 : -1; this.child(th, 'pelvis'); const o = this.at(th), a = this.ankle(f, s), fw = rot(qy(f.yaw), [0, 0, 1]), pf = rot(pq, [sg * 0.12, 0, 1]); const k = reach(o, a, this.leg1, this.leg2, this.toward('leg' + s, o, a, norm(add(mul(fw, 0.6), mul(pf, 0.7)))));
    const u0 = norm(sub(this.bind(sh), this.bind(th))), f0 = norm(sub(this.bind(fo), this.bind(sh))), h0: V = [1, 0, 0], u = norm(sub(k.mid, o)), w = norm(sub(k.end, k.mid)); let h = cross(k.side, u); h = norm(h, [1, 0, 0]); h = mul(h, Math.sign(dot(h, rot(pq, [1, 0, 0]))) || 1);
    this.q[this.I[th]!] = frame(u0, h0, u, h); this.child(sh, th); this.q[this.I[sh]!] = frame(f0, h0, w, h); const q = qmul(qy(f.yaw), qx(f.pitch)); this.child(fo, sh, q); this.child('toe' + s, fo, nlerp(q, qmul(qy(f.yaw), qx(Math.min(0, f.pitch))), f.toe));
  }
  /** a point on the weapon, this far from the hand */
  tip(k: number): V { return this.point('gripR', add(this.bind('gripR'), [0, 0, k * this.size])); }
  tipL(k: number): V { return this.point('gripL', add(this.bind('gripL'), [0, 0, k * this.size])); }
  /** a weapon that would go deep into the ground is held a little flatter instead. Six centimetres are fine: that is where it struck */
  private side = { R: { a: 0, way: 0 }, L: { a: 0, way: 0 } };
  private clear(b: V, ground: number, hand: V, s: 'R' | 'L' | null = null, yaw = 0, dt = 0): V {
    const L = this.hold.tip * this.size, B = (this.hold.butt ?? 0) * this.size, low = ground - 0.06; let y = b[1]; if (hand[1] + y * L < low) y = Math.max(-1, (low - hand[1]) / L); else if (B > 0 && hand[1] - y * B < low) y = Math.min(1, (hand[1] - low) / B); const h = hyp(b[0], b[2]), k = Math.sqrt(Math.max(0, 1 - y * y));
    if (s) { // straight down is where the ground stops it, and just past that it would point the other way. It swings round the outside of the body instead of jumping there
      const w = this.side[s], to = Math.atan2(b[0], b[2]), d = wrap(to - w.a); if (!w.way && y !== b[1] && h < 0.8 && Math.abs(d) > 1) w.way = Math.abs(d) < 2 || Math.sin(w.a + d / 2 - yaw) > 0 === (s === 'L') ? Math.sign(d) : -Math.sign(d);
      if (w.way) { const left = (((to - w.a) * w.way) % TAU + TAU) % TAU, step = 24 * dt; if (left > step && left < TAU - 0.7) { w.a = wrap(w.a + step * w.way); return [Math.sin(w.a) * k, y, Math.cos(w.a) * k]; } w.way = 0; } if (h > 0.05) w.a = to;
    }
    if (y === b[1]) return b; return h > 1e-4 ? [(b[0] / h) * k, y, (b[2] / h) * k] : b;
  }
  /** write skin matrices: rows of [size * R, p - R * bind], where bind already carries the size. fit = twelve numbers per bone that first bring a point from the mannequin the armour was made on to this body */
  write(out: Float32Array, o: number, fit: Float32Array | null = null) {
    const S = this.size, n = fit ? fit.length / 12 : this.n;
    for (let i = 0; i < n; i++, o += 12) {
      const Q = this.q[i]!, x = Q[0], y = Q[1], z = Q[2], w = Q[3], p = this.p[i]!, b = this.b[i]!;
      for (let r = 0; r < 3; r++) {
        const u = r === 0 ? 1 - 2 * (y * y + z * z) : r === 1 ? 2 * (x * y + z * w) : 2 * (x * z - y * w), v = r === 0 ? 2 * (x * y - z * w) : r === 1 ? 1 - 2 * (x * x + z * z) : 2 * (y * z + x * w), q = r === 0 ? 2 * (x * z + y * w) : r === 1 ? 2 * (y * z - x * w) : 1 - 2 * (x * x + y * y), t = p[r]! - (u * b[0] + v * b[1] + q * b[2]), O = o + r * 4;
        if (!fit) { out[O] = u * S; out[O + 1] = v * S; out[O + 2] = q * S; out[O + 3] = t; } else for (let m = 0; m < 4; m++) out[O + m] = S * (u * fit[i * 12 + m]! + v * fit[i * 12 + 4 + m]! + q * fit[i * 12 + 8 + m]!) + (m === 3 ? t : 0);
      }
    }
  }
}
const frameTo = (a: V, b: V): Q => { const c = cross(a, b), k = 1 + dot(a, b); return k < 1e-3 ? [0, 0, 0, 1] : (() => { const l = hyp(c[0], c[1], c[2], k); return [c[0] / l, c[1] / l, c[2] / l, k / l] as Q; })(); };
