/** Cloak, skirts and plume: hanging chains with weight, wind, neighbours and a body to rest on. Runs in world space. */
import { add, frame, len, mad, mul, norm, rot, sub, type Q, type V } from './v3';
import type { Skeleton } from './rig';

type Node = { p: V; o: V; rest: V; l: number };
export type ClothStyle = { stiff: number; drag: number; gravity: number; closed: boolean; /** a cloak that stays this far behind the hips, whatever swings it: for somebody with a robe under it */ behind?: number };
type Cap = readonly [V, V, number, number];
const DT = 1 / 120;
/** for skirts: how finely legs are measured, where on a link, how much of the cut's own width is left once it hangs, how far off a leg cloth lies, more so further down, how fast it swings, how soon it stops */
const LEVEL = 0.05, PARTS = [0.3, 0.65, 1], FLARE = 0.75, SKIN = 0.013, SWING = 8.5, CALM = 3.2, /** how far from there, for every link down, and how far round: a strip that slips past a leg lets it out */ SWAY = 0.1, SLIP = 0.018, TAU = Math.PI * 2;
export class Cloth {
  /** how far a chain is let out, 1 = as it hangs */ out = 1; /** how many links down a skirt reaches: what is below its hem doesn't push it */ hem = 3;
  private col: Node[][] = []; private ids: number[][] = []; private ends: V[][] = []; private anchorBone: string; private acc = 0; private wl: number[][] = []; private fresh = true; /** which way is out, for every chain of a skirt */ private away: V[] = [];
  constructor(private sk: Skeleton, readonly prefix: string, cols: number, rows: number, anchor: string, private st: ClothStyle, /** bones the cloth rests on: from, to, how thick, how far behind the bones, as with a seat, and how thick at the far end */ private caps: [string, string, number, number?, number?][]) {
    this.anchorBone = anchor; const I = sk.def.index;
    for (let i = 0; i < cols; i++) { const names = Array.from({ length: rows }, (_, j) => (cols === 1 ? `${prefix}${j}` : `${prefix}${i}_${j}`)); this.ids.push(names.map((n) => I[n]!)); const pts = names.map((n) => sk.bind(n)); pts.push(add(pts[rows - 1]!, sub(pts[rows - 1]!, pts[rows - 2]!))); this.ends.push(pts); this.col.push(pts.map((p, j) => ({ p: [...p], o: [...p], rest: p, l: j ? len(sub(p, pts[j - 1]!)) : 0 }))); }
    if (st.closed) { const c = sk.bind(anchor); this.away = this.ends.map((e) => norm([e[1]![0] - c[0], 0, e[1]![2] - c[2]])); }
    for (let i = 0; i < cols; i++) this.wl.push(this.ends[i]!.map((p, j) => { const k = this.next(i); return k < 0 ? 0 : len(sub(p, this.ends[k]![j]!)); }));
  }
  private next(i: number) { return i + 1 < this.col.length ? i + 1 : this.st.closed ? 0 : -1; }
  reset() { this.fresh = true; }
  update(dt: number, wind: V, floor: number) {
    const sk = this.sk, target = (r: V) => sk.point(this.anchorBone, r); if (this.fresh) { for (const c of this.col) for (const n of c) { n.p = target(n.rest); n.o = [...n.p]; } this.fresh = false; }
    this.acc = Math.min(this.acc + dt, 0.05); const aq = sk.rotOf(this.anchorBone), back = rot(aq, [0, 0, -1]), caps = this.caps.map(([a, b, r, q, r2]) => (q ? [mad(sk.at(a), back, q), mad(sk.at(b), back, q), r, r2 ?? r] as const : [sk.at(a), sk.at(b), r, r2 ?? r] as const)), tops = this.col.map((c) => target(c[0]!.rest)), old = this.col.map((c) => [...c[0]!.p] as V), steps = Math.floor(this.acc / DT);
    if (this.st.closed && rot(aq, [0, 1, 0])[1] > 0.5) { this.hang(steps, wind, floor, caps, tops, old, aq); this.pose(); return; } this.was = null;
    const B = this.st.behind, hips = B ? sk.at('pelvis') : null, rear = B ? rot(sk.rotOf('pelvis'), [0, 0, -1]) : back; const T = this.col.map((c) => c.map((n) => target(n.rest))), away = this.away.map((a) => rot(aq, a));
    for (let s = 0; s < steps; s++) {
      this.acc -= DT; const f = (s + 1) / steps, damp = Math.exp(-this.st.drag * DT);
      this.col.forEach((c, i) => { c[0]!.p = mad(old[i]!, sub(tops[i]!, old[i]!), f); for (let j = 1; j < c.length; j++) { const n = c[j]!, vel = mul(sub(n.p, n.o), damp); n.o = n.p; const k = (this.st.stiff * (1.25 - j / c.length)) * DT * 60, g = j / c.length; n.p = add(n.p, [vel[0] + (wind[0] * this.st.drag * DT * DT) * (0.4 + g), vel[1] - this.st.gravity * DT * DT + wind[1] * DT * DT, vel[2] + (wind[2] * this.st.drag * DT * DT) * (0.4 + g)]); n.p = mad(n.p, sub(T[i]![j]!, n.p), Math.min(0.9, k)); } });
      for (let it = 0; it < 2; it++) {
        this.links();
        if (this.st.closed) this.col.forEach((c, i) => { for (let j = 1; j < c.length; j++) { const a = c[j]!; for (const cap of caps) { const s = clear(a.p, away[i]!, cap); if (s) a.p = mad(a.p, away[i]!, s); } if (a.p[1] < floor + 0.02) a.p[1] = floor + 0.02; } });
        else for (const c of this.col) for (let j = 1; j < c.length; j++) { const n = c[j]!; for (const [a, b, r] of caps) { const ab = sub(b, a), t = Math.max(0, Math.min(1, ((n.p[0] - a[0]) * ab[0] + (n.p[1] - a[1]) * ab[1] + (n.p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 + 1e-9))), q = mad(a, ab, t), d = sub(n.p, q), l = len(d); if (l < r && l > 1e-5) n.p = mad(q, d, r / l); } if (hips && j > 1) { const d = sub(n.p, hips), l = d[0] * rear[0] + d[1] * rear[1] + d[2] * rear[2], w = B! * (0.7 + 0.15 * j); if (l < w) n.p = mad(n.p, rear, w - l); } if (n.p[1] < floor + 0.02) n.p[1] = floor + 0.02; }
      }
    }
    if (!steps) this.col.forEach((c, i) => (c[0]!.p = tops[i]!)); this.pose();
  }
  /** neighbours keep their distance, up and down and side to side */
  private links(wide = this.wl, long?: number[][]) {
    this.col.forEach((c, i) => {
      for (let j = 1; j < c.length; j++) { const a = c[j - 1]!, b = c[j]!, d = sub(b.p, a.p), l = len(d) || 1e-5, L = long ? long[i]![j]! : b.l * this.out, e = (l - L) / l; if (j === 1) b.p = mad(b.p, d, -e); else { b.p = mad(b.p, d, -e * 0.65); a.p = mad(a.p, d, e * 0.35); } }
      const k = this.next(i); if (k >= 0) for (let j = 1; j < c.length; j++) { const a = c[j]!, b = this.col[k]![j]!, w = wide[i]![j]!, d = sub(b.p, a.p), l = len(d) || 1e-5; const e = l > w * 1.12 ? (l - w * 1.12) / l : l < w * 0.72 ? (l - w * 0.72) / l : 0; if (e) { a.p = mad(a.p, d, e * 0.35); b.p = mad(b.p, d, -e * 0.35); } }
    });
  }
  // ------------------------------------------------------------------ skirts of people who stand
  private lay: V[][] = []; private was: V[][] | null = null; /** how far the cloth itself lies outside its chain: a skirt is cut to go round the hips. Every quarter of a link */ private cut: number[][] = [];
  /** How far out the legs reach, for every chain and every 5 cm from the waist down. A skirt is drawn tight round both of them, so it is the outline of the two together */
  private room(caps: Cap[], mid: V, dir: V[], y0: number, floor: number) {
    const M = dir.length, N = M / 2, L = Math.max(2, Math.min(40, Math.ceil((y0 - floor) / LEVEL) + 1)), far = new Float32Array(L * M).fill(-9), R = new Float32Array(L * M);
    for (const [a, b, r, r2] of caps) { const n = Math.max(1, Math.ceil(len(sub(b, a)) / LEVEL)); for (let q = 0; q <= n; q++) { const t = q / n, x = a[0] + (b[0] - a[0]) * t - mid[0], y = y0 - a[1] - (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t - mid[2], w = r + (r2 - r) * t; for (let m = Math.max(0, Math.ceil((y - w) / LEVEL)); m <= Math.min(L - 1, Math.floor((y + w) / LEVEL)); m++) { const h = Math.sqrt(Math.max(0, w * w - (m * LEVEL - y) ** 2)); for (let k = 0; k < M; k++) { const s = x * dir[k]![0] + z * dir[k]![2] + h; if (s > far[m * M + k]!) far[m * M + k] = s; } } } }
    const co = dir.map((a) => dir.map((b) => a[0] * b[0] + a[2] * b[2])), edge = new Float32Array(M); for (let m = 0; m < L; m++) {
      if (far[m * M]! < -8) continue; for (let k = 0; k < M; k++) { let e = 9; for (let q = -5; q <= 5; q++) { const o = (k + q + M) % M, c = co[k]![o]!; if (c > 0.2) e = Math.min(e, far[m * M + o]! / c); } edge[k] = Math.max(0, e); } for (let k = 0; k < M; k++) R[m * M + k] = edge[k]!;
      /* a corner of the outline between two chains pushes both */ for (let i = 0; i < N; i++) { const p = m * M + i * 2, n = m * M + ((i * 2 + 2) % M), c = co[i * 2]![i * 2 + 1]!, e = edge[i * 2 + 1]! / c, a = R[p]!, b = R[n]!, w = Math.max(a, b, e), v = (e * w) / (2 * w - e || 1); R[p] = a < b ? Math.max(a, v) : w; R[n] = a < b ? w : Math.max(b, v); } }
    return (/** which way: 0 = the first chain, 2 the second, 1 between them */ k: number, y: number) => { const q = clamp((y0 - y) / LEVEL, 0, L - 1.001), m = Math.floor(q), f = q - m, a = Math.floor(k), g = k - a, b = (a + 1) % M, at = (l: number) => R[l * M + a]! * (1 - g) + (g ? R[l * M + b]! * g : 0); return at(m) * (1 - f) + at(m + 1) * f; };
  }
  private spokes(turn: (v: V) => V) { const N = this.away.length, dir: V[] = []; for (let i = 0; i < N; i++) { const a = turn(this.away[i]!); dir[i * 2] = norm([a[0], 0, a[2]], [0, 0, 1]); } for (let i = 0; i < N; i++) dir[i * 2 + 1] = norm(add(dir[i * 2]!, dir[(i * 2 + 2) % (N * 2)]!), dir[i * 2]!); return dir; }
  private fit() {
    const sk = this.sk, tops = this.col.map((c) => c[0]!.rest), mid = middle(tops), dir = this.spokes((v) => v), room = this.room(this.caps.map(([a, b, r, q, r2]) => [mad(sk.bind(a), [0, 0, -1], q ?? 0), mad(sk.bind(b), [0, 0, -1], q ?? 0), r, r2 ?? r]), mid, dir, Math.max(...tops.map((t) => t[1])) + 0.1, 0);
    this.cut = this.col.map((c, i) => Array.from({ length: (c.length - 1) * 4 + 1 }, (_, n) => { const j = Math.min(c.length - 2, Math.floor(n / 4)), p = mad(c[j]!.rest, sub(c[j + 1]!.rest, c[j]!.rest), n / 4 - j), o = dir[i * 2]!; return Math.max(0, room(i * 2, p[1]) - (p[0] - mid[0]) * o[0] - (p[2] - mid[2]) * o[2]); }));
  }
  /** First where every chain hangs if nothing moves: as steeply as the legs allow. Then the cloth swings about that, and never into a leg */
  private hang(steps: number, wind: V, floor: number, caps: Cap[], tops: V[], old: V[], aq: Q) {
    if (!this.cut.length) this.fit(); const N = this.col.length, mid = middle(tops), dir = this.spokes((v) => rot(aq, v)), leg = this.room(caps, mid, dir, Math.max(...tops.map((t) => t[1])) + 0.1, floor), room = (i: number, k: number, y: number, deep: number) => { const C = this.cut[i]!, q = Math.min(C.length - 1.001, deep * 4), m = Math.floor(q); return leg(k, y) - C[m]! - (C[m + 1]! - C[m]!) * (q - m); }, o0 = dir[0]!, M = N * 2; /* how far a point of a chain is from being outside */ const lack = (i: number, p: V, deep: number) => { const x = p[0] - mid[0], z = p[2] - mid[2]; return room(i, ((Math.atan2(x * o0[2] - z * o0[0], x * o0[0] + z * o0[2]) / TAU + 1) * M) % M, p[1], deep) + SKIN * deep - Math.hypot(x, z); };
    /* Somebody sits: cloth can't hang past a level leg, it lies on it, and across from one leg to the other */ const over = (() => { const by = (n: string) => this.caps.findIndex(([a, b]) => a === n && b !== `thigh${n === 'thighL' ? 'R' : 'L'}`), l = caps[by('thighL')], r = caps[by('thighR')], half = (a: V, b: V) => mul(add(a, b), 0.5); return l && r ? [...caps, [half(l[0], r[0]), half(l[1], r[1]), l[2], l[3]] as Cap] : caps; })(), hit = (p: V) => over.some(([a, b, r, r2]) => { const ab = sub(b, a), t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 + 1e-9), 0, 1); return len(sub(p, mad(a, ab, t))) < r + (r2 - r) * t + SKIN; });
    // where it hangs
    this.lay = this.col.map((c, i) => { const o = dir[i * 2]!, t = tops[i]!, e = sub(t, mid); let r = e[0] * o[0] + e[2] * o[2], y = t[1], down = 0, was = 0; const side = add(t, mul(o, -r)), at: V[] = [t]; for (let j = 1; j < c.length; j++) { const l = c[j]!.l, fl = Math.atan2(Math.hypot(c[j]!.rest[0], c[j]!.rest[2]) - Math.hypot(c[j - 1]!.rest[0], c[j - 1]!.rest[2]), Math.max(0.01, c[j - 1]!.rest[1] - c[j]!.rest[1])) * FLARE, bad = (a: number) => { let x = 0; for (const s of PARTS) { const q = y - l * s * Math.cos(a), u = r + l * s * Math.sin(a); if (q < floor + 0.02) return 1; if (down + s > this.hem + 0.15) break; x = Math.max(x, room(i, i * 2, q, down + s) + SKIN * (0.5 + down + s) - u); } return x; }; let edge = 9; /* the last bit above the hem goes on as the cloth above it does, or the edge turns in */ let a = down > this.hem - 0.4 ? Math.max(fl, was) : fl, b = bad(a) > 0 ? a : -1; if (b >= 0) { while (a < 1.7 && bad(a) > 0) { b = a; a += 0.12; } if (a < 1.7) for (let q = 0; q < 3; q++) { const h = (a + b) / 2; if (bad(h) > 0) b = h; else a = h; } else { a = 1.75; const on = (a: number) => [0.65, 1].some((s) => down + s <= this.hem + 0.15 && hit([side[0] + o[0] * (r + l * s * Math.sin(a)), y - l * s * Math.cos(a), side[2] + o[2] * (r + l * s * Math.sin(a))])); while (a < 2.2 && on(a)) a += 0.06; edge = Math.max(...caps.flatMap(([p, q, r1, r2]) => [(p[0] - mid[0]) * o[0] + (p[2] - mid[2]) * o[2] + r1, (q[0] - mid[0]) * o[0] + (q[2] - mid[2]) * o[2] + r2])) + SKIN; } } const past = r + l * Math.sin(a) - Math.max(edge, r); /* beyond the knee it falls */ if (past > 0) { r = Math.max(edge, r); y -= l * Math.cos(a) + past; } else { r += l * Math.sin(a); y -= l * Math.cos(a); } down++; was = a; at.push([side[0] + o[0] * r, y, side[2] + o[2] * r]); } return at; });
    const wide = this.lay.map((c, i) => c.map((p, j) => len(sub(p, this.lay[(i + 1) % N]![j]!)))); const long = this.lay.map((c) => c.map((p, j) => (j ? len(sub(p, c[j - 1]!)) : 0))); if (!this.was) this.was = this.lay; const was = this.was; this.was = this.lay;
    for (let s = 0; s < steps; s++) {
      this.acc -= DT; const f = (s + 1) / steps, damp = Math.exp(-this.st.drag * DT); this.col.forEach((c, i) => { c[0]!.p = mad(old[i]!, sub(tops[i]!, old[i]!), f); for (let j = 1; j < c.length; j++) { const n = c[j]!, g = j / c.length, w = SWING * (1.25 - 0.4 * g), D = mad(was[i]![j]!, sub(this.lay[i]![j]!, was[i]![j]!), f), v = mul(sub(this.lay[i]![j]!, was[i]![j]!), 1 / steps); let vel = mul(sub(n.p, n.o), damp); vel = mad(vel, sub(v, vel), CALM * DT); n.o = n.p; n.p = add(add(n.p, vel), add(mul(sub(D, n.p), w * w * DT * DT), [wind[0] * this.st.drag * DT * DT * (0.4 + g), wind[1] * DT * DT, wind[2] * this.st.drag * DT * DT * (0.4 + g)])); } });
      for (let it = 0; it < 2; it++) { this.links(wide, long); for (let i = 0; i < N; i++) { const c = this.col[i]!, o = dir[i * 2]!; for (let j = 1; j < c.length; j++) { const n = c[j]!, D = this.lay[i]![j]!, off = sub(n.p, D), side = off[0] * o[2] - off[2] * o[0], past = side - clamp(side, -j * SLIP, j * SLIP), far = len(off); if (past) n.p = [n.p[0] - o[2] * past, n.p[1], n.p[2] + o[0] * past]; if (far > j * SWAY) n.p = mad(D, sub(n.p, D), (j * SWAY) / far); for (const h of [0.5, 1]) { if (j - 1 + h > this.hem + 0.15) break; const u = c[j - 1]!.p, p = h === 1 ? n.p : mul(add(n.p, u), 0.5), d = lack(i, p, j - 1 + h) / h; if (d <= 0) continue; const to = sub(D, n.p), out = to[0] * o[0] + to[2] * o[2], m = mul(to, out > d ? d / out : 1); n.p = add(n.p, m); n.o = add(n.o, mul(m, 0.85)); } /* what is left of the chain below the hem carries no cloth. Held up by the ground it would push the skirt out */ if (n.p[1] < floor + 0.02 && j < this.hem + 0.5) n.p[1] = floor + 0.02; } }
        /* and halfway to the next strip */ for (let i = 0; i < N; i++) { const k = (i + 1) % N, u = dir[i * 2 + 1]!; for (let j = 1; j < this.col[i]!.length && j <= this.hem + 0.5; j++) { const a = this.col[i]![j]!, b = this.col[k]![j]!, d = lack(i, mul(add(a.p, b.p), 0.5), j); if (d > 0) for (const n of [a, b]) { n.p = mad(n.p, u, d); n.o = mad(n.o, u, d * 0.85); } } } }
    }
    if (!steps) this.col.forEach((c, i) => (c[0]!.p = tops[i]!));
  }
  private pose() {
    const sk = this.sk, aq = sk.rotOf(this.anchorBone), N = this.col.length;
    for (let i = 0; i < N; i++) for (let j = 0; j < this.ids[i]!.length; j++) {
      const id = this.ids[i]![j]!, c = this.col[i]!, a = c[j]!, b = c[j + 1]!, d0 = norm(sub(b.rest, a.rest)), d = norm(sub(b.p, a.p)); let l0: V, l1: V;
      if (N > 1) { const u = this.st.closed ? (i + 1) % N : Math.min(N - 1, i + 1), w = this.st.closed ? (i + N - 1) % N : Math.max(0, i - 1); l0 = norm(sub(this.col[u]![j]!.rest, this.col[w]![j]!.rest)); l1 = norm(sub(this.col[u]![j]!.p, this.col[w]![j]!.p), rot(aq, l0)); } else { l0 = [1, 0, 0]; l1 = rot(aq, l0); }
      sk.q[id] = frame(d0, l0, d, l1); sk.p[id] = a.p;
    }
  }
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const middle = (P: V[]): V => mul(P.reduce((a, b) => add(a, b), [0, 0, 0] as V), 1 / P.length);
/** how far a point has to go in direction `o` to leave a leg */
function clear(p: V, o: V, [a, b, r]: Cap) { const ab = sub(b, a), t = ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 + 1e-9), d = sub(p, mad(a, ab, t < 0 ? 0 : t > 1 ? 1 : t)), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; if (l2 >= r * r) return 0; const h = d[0] * o[0] + d[1] * o[1] + d[2] * o[2]; return Math.sqrt(h * h + r * r - l2) - h; }
