/** Cloak, skirts and plume: hanging chains with weight, wind, neighbours and a body to rest on. Runs in world space.
 * Up to a dozen people wear this at once, so the parts that run for every point write into arrays that stay. New little arrays here were half of all the rubbish the browser had to stop for in a fight. */
import { add, frameInto, len, mad, mul, norm, perp, rot, sub, type Q, type V } from './v3';
import type { Skeleton } from './rig';

type Node = { p: V; o: V; rest: V; l: number };
export type ClothStyle = { stiff: number; drag: number; gravity: number; closed: boolean; /** a cloak that stays this far behind the hips, whatever swings it: for somebody with a robe under it */ behind?: number };
type Cap = readonly [V, V, number, number];
const DT = 1 / 120;
/** for skirts: how finely legs are measured, where on a link, how much of the cut's own width is left once it hangs, how far off a leg cloth lies, more so further down, how fast it swings, how soon it stops */
const LEVEL = 0.05, PARTS = [0.3, 0.65, 1], FLARE = 0.75, SKIN = 0.013, SWING = 8.5, CALM = 3.2, /** how far from there, for every link down, and how far round: a strip that slips past a leg lets it out */ SWAY = 0.1, SLIP = 0.018, TAU = Math.PI * 2, /** most levels of 5 cm between waist and ground */ LEVELS = 40;
const set = (a: V, b: V) => { a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; };
export class Cloth {
  /** how far a chain is let out, 1 = as it hangs */ out = 1; /** how many links down a skirt reaches: what is below its hem doesn't push it */ hem = 3;
  private col: Node[][] = []; private ids: number[][] = []; private ends: V[][] = []; private anchor: number; private acc = 0; private wl: number[][] = []; private fresh = true; /** which way is out, for every chain of a skirt */ private away: V[] = [];
  /** where every point wants to be; where the tops are and were; which way a link points in the bind pose, and across the cloth there */ private aim: V[][]; private tops: V[]; private old: V[]; private down0: V[][] = []; private side0: V[][] = []; private flat0: V[][] = []; /** what the bones get */ private turn: Q[][]; private spot: V[][];
  constructor(private sk: Skeleton, readonly prefix: string, cols: number, rows: number, anchor: string, private st: ClothStyle, /** bones the cloth rests on: from, to, how thick, how far behind the bones, as with a seat, and how thick at the far end */ private caps: [string, string, number, number?, number?][]) {
    const I = sk.def.index; this.anchor = I[anchor]!;
    for (let i = 0; i < cols; i++) { const names = Array.from({ length: rows }, (_, j) => (cols === 1 ? `${prefix}${j}` : `${prefix}${i}_${j}`)); this.ids.push(names.map((n) => I[n]!)); const pts = names.map((n) => sk.bind(n)); pts.push(add(pts[rows - 1]!, sub(pts[rows - 1]!, pts[rows - 2]!))); this.ends.push(pts); this.col.push(pts.map((p, j) => ({ p: [...p], o: [...p], rest: p, l: j ? len(sub(p, pts[j - 1]!)) : 0 }))); }
    if (st.closed) { const c = sk.bind(anchor); this.away = this.ends.map((e) => norm([e[1]![0] - c[0], 0, e[1]![2] - c[2]])); }
    for (let i = 0; i < cols; i++) this.wl.push(this.ends[i]!.map((p, j) => { const k = this.next(i); return k < 0 ? 0 : len(sub(p, this.ends[k]![j]!)); }));
    const same = (): V[][] => this.ends.map((e) => e.map((p) => [...p] as V)), N = cols; this.aim = same(); this.spot = same(); this.turn = this.ends.map((e) => e.map(() => [0, 0, 0, 1] as Q)); this.lay = same(); this.was = same(); this.tops = this.ends.map((e) => [...e[0]!] as V); this.old = this.ends.map((e) => [...e[0]!] as V); this.wide = this.ends.map((e) => e.map(() => 0)); this.long = this.ends.map((e) => e.map(() => 0));
    for (let i = 0; i < N; i++) { const [u, w] = this.beside(i), e = this.ends[i]!; this.down0.push(this.ids[i]!.map((_, j) => norm(sub(e[j + 1]!, e[j]!)))); this.side0.push(this.ids[i]!.map((_, j) => (N > 1 ? norm(sub(this.ends[u]![j]!, this.ends[w]![j]!)) : [1, 0, 0]))); this.flat0.push(this.ids[i]!.map((_, j) => perp(this.side0[i]![j]!, this.down0[i]![j]!))); }
    for (let i = 0; i < N * 2; i++) this.dir.push([0, 0, 1]);
  }
  private next(i: number) { return i + 1 < this.col.length ? i + 1 : this.st.closed ? 0 : -1; }
  private beside(i: number): [number, number] { const N = this.ends.length; return this.st.closed ? [(i + 1) % N, (i + N - 1) % N] : [Math.min(N - 1, i + 1), Math.max(0, i - 1)]; }
  reset() { this.fresh = true; }
  update(dt: number, wind: V, floor: number) {
    const sk = this.sk, A = this.anchor, N = this.col.length, tops = this.tops, old = this.old; if (this.fresh) { for (const c of this.col) for (const n of c) { sk.pointTo(n.p, A, n.rest); set(n.o, n.p); } this.fresh = false; }
    this.acc = Math.min(this.acc + dt, 0.05); const aq = sk.q[A]!, back = rot(aq, [0, 0, -1]), caps = this.caps.map(([a, b, r, q, r2]) => (q ? [mad(sk.at(a), back, q), mad(sk.at(b), back, q), r, r2 ?? r] as const : [sk.at(a), sk.at(b), r, r2 ?? r] as const)), steps = Math.floor(this.acc / DT); for (let i = 0; i < N; i++) { sk.pointTo(tops[i]!, A, this.col[i]![0]!.rest); set(old[i]!, this.col[i]![0]!.p); }
    if (this.st.closed && rot(aq, [0, 1, 0])[1] > 0.5) { this.hang(steps, wind, floor, caps, aq); this.pose(); return; } this.hung = false;
    const B = this.st.behind, hips = B ? sk.at('pelvis') : null, rear = B ? rot(sk.rotOf('pelvis'), [0, 0, -1]) : back, T = this.aim, S = this.st, damp = Math.exp(-S.drag * DT), W = S.drag * DT * DT; if (steps) for (let i = 0; i < N; i++) for (let j = 1; j < T[i]!.length; j++) sk.pointTo(T[i]![j]!, A, this.col[i]![j]!.rest); const away = S.closed ? this.away.map((a) => rot(aq, a)) : [];
    for (let s = 0; s < steps; s++) {
      this.acc -= DT; const f = (s + 1) / steps;
      for (let i = 0; i < N; i++) { const c = this.col[i]!, M = c.length; this.lead(i, f); for (let j = 1; j < M; j++) { const n = c[j]!, p = n.p, o = n.o, t = T[i]![j]!, g = j / M, k = Math.min(0.9, S.stiff * (1.25 - g) * DT * 60), x = p[0] + (p[0] - o[0]) * damp + wind[0] * W * (0.4 + g), y = p[1] + (p[1] - o[1]) * damp - S.gravity * DT * DT + wind[1] * DT * DT, z = p[2] + (p[2] - o[2]) * damp + wind[2] * W * (0.4 + g); set(o, p); p[0] = x + (t[0] - x) * k; p[1] = y + (t[1] - y) * k; p[2] = z + (t[2] - z) * k; } }
      for (let it = 0; it < 2; it++) {
        this.links(this.wl, null);
        for (let i = 0; i < N; i++) { const c = this.col[i]!; for (let j = 1; j < c.length; j++) { const p = c[j]!.p;
          if (S.closed) { const w = away[i]!; for (const q of caps) { const s = clear(p, w, q); if (s) { p[0] += w[0] * s; p[1] += w[1] * s; p[2] += w[2] * s; } } }
          else { for (const [a, b, r] of caps) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy + (p[2] - a[2]) * uz) / (ux * ux + uy * uy + uz * uz + 1e-9))), qx = a[0] + ux * t, qy = a[1] + uy * t, qz = a[2] + uz * t, dx = p[0] - qx, dy = p[1] - qy, dz = p[2] - qz, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < r && l > 1e-5) { const k = r / l; p[0] = qx + dx * k; p[1] = qy + dy * k; p[2] = qz + dz * k; } }
            if (hips && j > 1) { const l = (p[0] - hips[0]) * rear[0] + (p[1] - hips[1]) * rear[1] + (p[2] - hips[2]) * rear[2], w = B! * (0.7 + 0.15 * j) - l; if (w > 0) { p[0] += rear[0] * w; p[1] += rear[1] * w; p[2] += rear[2] * w; } } }
          if (p[1] < floor + 0.02) p[1] = floor + 0.02; } }
      }
    }
    if (!steps) for (let i = 0; i < N; i++) set(this.col[i]![0]!.p, tops[i]!); this.pose();
  }
  /** the top of a chain goes with the body, a part of the way in every step */
  private lead(i: number, f: number) { const a = this.old[i]!, b = this.tops[i]!, p = this.col[i]![0]!.p; p[0] = a[0] + (b[0] - a[0]) * f; p[1] = a[1] + (b[1] - a[1]) * f; p[2] = a[2] + (b[2] - a[2]) * f; }
  /** neighbours keep their distance, up and down and side to side */
  private links(wide: number[][], long: number[][] | null) {
    for (let i = 0; i < this.col.length; i++) {
      const c = this.col[i]!; for (let j = 1; j < c.length; j++) { const a = c[j - 1]!.p, b = c[j]!.p, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, L = long ? long[i]![j]! : c[j]!.l * this.out, e = (l - L) / l, k = j === 1 ? e : e * 0.65; b[0] -= dx * k; b[1] -= dy * k; b[2] -= dz * k; if (j > 1) { const h = e * 0.35; a[0] += dx * h; a[1] += dy * h; a[2] += dz * h; } }
      const n = this.next(i); if (n >= 0) for (let j = 1; j < c.length; j++) { const a = c[j]!.p, b = this.col[n]![j]!.p, w = wide[i]![j]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, e = (l > w * 1.12 ? (l - w * 1.12) / l : l < w * 0.72 ? (l - w * 0.72) / l : 0) * 0.35; if (e) { a[0] += dx * e; a[1] += dy * e; a[2] += dz * e; b[0] -= dx * e; b[1] -= dy * e; b[2] -= dz * e; } }
    }
  }
  // ------------------------------------------------------------------ skirts of people who stand
  /** where the skirt hangs now, and where it hung one picture ago */ private lay: V[][]; private was: V[][]; private hung = false; private wide: number[][]; private long: number[][]; /** out along every chain, and halfway to the next */ private dir: V[] = []; /** how far the cloth itself lies outside its chain: a skirt is cut to go round the hips. Every quarter of a link */ private cut: number[][] = [];
  /** the outline of both legs: metres from the middle, for every level and direction */ private R = new Float32Array(0); private far = new Float32Array(0); private edge = new Float32Array(0); private co = new Float64Array(0); private y0 = 0; private L = 2; private mid: V = [0, 0, 0];
  /** How far out the legs reach, for every chain and every 5 cm from the waist down. A skirt is drawn tight round both of them, so it is the outline of the two together */
  private room(caps: Cap[], y0: number, floor: number) {
    const { dir, mid } = this, M = dir.length, N = M / 2, L = (this.L = Math.max(2, Math.min(LEVELS, Math.ceil((y0 - floor) / LEVEL) + 1))); this.y0 = y0; if (this.R.length < LEVELS * M) { this.R = new Float32Array(LEVELS * M); this.far = new Float32Array(LEVELS * M); this.edge = new Float32Array(M); this.co = new Float64Array(M * M); } const { R, far, edge, co } = this; far.fill(-9, 0, L * M); R.fill(0, 0, L * M);
    for (const [a, b, r, r2] of caps) { const n = Math.max(1, Math.ceil(Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2) / LEVEL)); for (let q = 0; q <= n; q++) { const t = q / n, x = a[0] + (b[0] - a[0]) * t - mid[0], y = y0 - a[1] - (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t - mid[2], w = r + (r2 - r) * t, m1 = Math.min(L - 1, Math.floor((y + w) / LEVEL)); for (let m = Math.max(0, Math.ceil((y - w) / LEVEL)); m <= m1; m++) { const h = Math.sqrt(Math.max(0, w * w - (m * LEVEL - y) ** 2)); for (let k = 0; k < M; k++) { const s = x * dir[k]![0] + z * dir[k]![2] + h; if (s > far[m * M + k]!) far[m * M + k] = s; } } } }
    for (let k = 0; k < M; k++) for (let q = -5; q <= 5; q++) { const o = (k + q + M) % M; co[k * M + o] = dir[k]![0] * dir[o]![0] + dir[k]![2] * dir[o]![2]; } for (let m = 0; m < L; m++) {
      if (far[m * M]! < -8) continue; for (let k = 0; k < M; k++) { let e = 9; for (let q = -5; q <= 5; q++) { const o = (k + q + M) % M, c = co[k * M + o]!; if (c > 0.2) e = Math.min(e, far[m * M + o]! / c); } edge[k] = Math.max(0, e); } for (let k = 0; k < M; k++) R[m * M + k] = edge[k]!;
      /* a corner of the outline between two chains pushes both */ for (let i = 0; i < N; i++) { const p = m * M + i * 2, n = m * M + ((i * 2 + 2) % M), c = co[i * 2 * M + i * 2 + 1]!, e = edge[i * 2 + 1]! / c, a = R[p]!, b = R[n]!, w = Math.max(a, b, e), v = (e * w) / (2 * w - e || 1); R[p] = a < b ? Math.max(a, v) : w; R[n] = a < b ? w : Math.max(b, v); } }
  }
  /** the outline at a height, k = which way: 0 = the first chain, 2 the second, 1 between them */
  private leg(k: number, y: number) { const { R, L } = this, M = this.dir.length, q = clamp((this.y0 - y) / LEVEL, 0, L - 1.001), m = Math.floor(q), f = q - m, a = Math.floor(k), g = k - a, b = (a + 1) % M, i = m * M, j = i + M, u = R[i + a]! * (1 - g) + (g ? R[i + b]! * g : 0), v = R[j + a]! * (1 - g) + (g ? R[j + b]! * g : 0); return u * (1 - f) + v * f; }
  /** the room the chain itself has there, `deep` links down */
  private free(i: number, k: number, y: number, deep: number) { const C = this.cut[i]!, q = Math.min(C.length - 1.001, deep * 4), m = Math.floor(q); return this.leg(k, y) - C[m]! - (C[m + 1]! - C[m]!) * (q - m); }
  /** how far a point of a chain is from being outside */
  private lack(i: number, X: number, y: number, Z: number, deep: number) { const o = this.dir[0]!, M = this.dir.length, x = X - this.mid[0], z = Z - this.mid[2]; return this.free(i, ((Math.atan2(x * o[2] - z * o[0], x * o[0] + z * o[2]) / TAU + 1) * M) % M, y, deep) + SKIN * deep - Math.sqrt(x * x + z * z); }
  /** which way every chain hangs out, with the body turned by q */
  private spokes(q: Q | null) { const N = this.away.length, D = this.dir, flat = (o: V, x: number, z: number, f: V) => { const l = Math.sqrt(x * x + z * z), k = l > 1e-7; o[0] = k ? x / l : f[0]; o[1] = 0; o[2] = k ? z / l : f[2]; }; for (let i = 0; i < N; i++) { const a = q ? rot(q, this.away[i]!) : this.away[i]!; flat(D[i * 2]!, a[0], a[2], AHEAD); } for (let i = 0; i < N; i++) { const a = D[i * 2]!, b = D[(i * 2 + 2) % (N * 2)]!; flat(D[i * 2 + 1]!, a[0] + b[0], a[2] + b[2], a); } }
  private centre(P: V[]) { let x = 0, y = 0, z = 0; for (const p of P) { x += p[0]; y += p[1]; z += p[2]; } const k = 1 / P.length; this.mid[0] = x * k; this.mid[1] = y * k; this.mid[2] = z * k; }
  private fit() {
    const sk = this.sk, tops = this.col.map((c) => c[0]!.rest), mid = this.mid; this.centre(tops); this.spokes(null); this.room(this.caps.map(([a, b, r, q, r2]) => [mad(sk.bind(a), [0, 0, -1], q ?? 0), mad(sk.bind(b), [0, 0, -1], q ?? 0), r, r2 ?? r]), Math.max(...tops.map((t) => t[1])) + 0.1, 0);
    this.cut = this.col.map((c, i) => Array.from({ length: (c.length - 1) * 4 + 1 }, (_, n) => { const j = Math.min(c.length - 2, Math.floor(n / 4)), p = mad(c[j]!.rest, sub(c[j + 1]!.rest, c[j]!.rest), n / 4 - j), o = this.dir[i * 2]!; return Math.max(0, this.leg(i * 2, p[1]) - (p[0] - mid[0]) * o[0] - (p[2] - mid[2]) * o[2]); }));
  }
  /** First where every chain hangs if nothing moves: as steeply as the legs allow. Then the cloth swings about that, and never into a leg */
  private hang(steps: number, wind: V, floor: number, caps: Cap[], aq: Q) {
    if (!this.cut.length) this.fit(); const { tops, col, dir, mid, wide, long } = this, N = col.length; this.centre(tops); this.spokes(aq); let high = -1e9; for (const t of tops) high = Math.max(high, t[1]); this.room(caps, high + 0.1, floor);
    /* Somebody sits: cloth can't hang past a level leg, it lies on it, and across from one leg to the other */ let over: Cap[] | null = null; const across = () => { const by = (n: string) => this.caps.findIndex(([a, b]) => a === n && b !== `thigh${n === 'thighL' ? 'R' : 'L'}`), l = caps[by('thighL')], r = caps[by('thighR')], half = (a: V, b: V) => mul(add(a, b), 0.5); return l && r ? [...caps, [half(l[0], r[0]), half(l[1], r[1]), l[2], l[3]] as Cap] : caps; }, hit = (p: V) => (over ??= across()).some(([a, b, r, r2]) => { const ab = sub(b, a), t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 + 1e-9), 0, 1); return len(sub(p, mad(a, ab, t))) < r + (r2 - r) * t + SKIN; });
    // where it hangs. The two sets of points take turns: this one, and the one before it
    const swap = this.was; this.was = this.lay; this.lay = swap; const lay = this.lay; let i = 0, l = 0, y = 0, r = 0, down = 0;
    const bad = (a: number) => { let x = 0; const c = Math.cos(a), s = Math.sin(a); for (let n = 0; n < 3; n++) { const h = PARTS[n]!, q = y - l * h * c, u = r + l * h * s; if (q < floor + 0.02) return 1; if (down + h > this.hem + 0.15) break; x = Math.max(x, this.free(i, i * 2, q, down + h) + SKIN * (0.5 + down + h) - u); } return x; };
    for (i = 0; i < N; i++) {
      const c = col[i]!, o = dir[i * 2]!, t = tops[i]!, at = lay[i]!; r = (t[0] - mid[0]) * o[0] + (t[2] - mid[2]) * o[2]; y = t[1]; down = 0; let was = 0; const sx = t[0] - o[0] * r, sz = t[2] - o[2] * r; set(at[0]!, t);
      for (let j = 1; j < c.length; j++) {
        l = c[j]!.l; const u = c[j]!.rest, v = c[j - 1]!.rest, fl = Math.atan2(Math.sqrt(u[0] * u[0] + u[2] * u[2]) - Math.sqrt(v[0] * v[0] + v[2] * v[2]), Math.max(0.01, v[1] - u[1])) * FLARE; let edge = 9; /* the last bit above the hem goes on as the cloth above it does, or the edge turns in */ let a = down > this.hem - 0.4 ? Math.max(fl, was) : fl, b = bad(a) > 0 ? a : -1;
        if (b >= 0) { while (a < 1.7 && bad(a) > 0) { b = a; a += 0.12; } if (a < 1.7) for (let q = 0; q < 3; q++) { const h = (a + b) / 2; if (bad(h) > 0) b = h; else a = h; } else { a = 1.75; const on = (a: number) => [0.65, 1].some((s) => down + s <= this.hem + 0.15 && hit([sx + o[0] * (r + l * s * Math.sin(a)), y - l * s * Math.cos(a), sz + o[2] * (r + l * s * Math.sin(a))])); while (a < 2.2 && on(a)) a += 0.06; edge = Math.max(...caps.flatMap(([p, q, r1, r2]) => [(p[0] - mid[0]) * o[0] + (p[2] - mid[2]) * o[2] + r1, (q[0] - mid[0]) * o[0] + (q[2] - mid[2]) * o[2] + r2])) + SKIN; } }
        const past = r + l * Math.sin(a) - Math.max(edge, r); /* beyond the knee it falls */ if (past > 0) { r = Math.max(edge, r); y -= l * Math.cos(a) + past; } else { r += l * Math.sin(a); y -= l * Math.cos(a); } down++; was = a; const p = at[j]!; p[0] = sx + o[0] * r; p[1] = y; p[2] = sz + o[2] * r;
      }
    }
    for (i = 0; i < N; i++) for (let j = 0; j < lay[i]!.length; j++) { const p = lay[i]![j]!, q = lay[(i + 1) % N]![j]!; wide[i]![j] = Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); if (j) { const u = lay[i]![j - 1]!; long[i]![j] = Math.sqrt((p[0] - u[0]) ** 2 + (p[1] - u[1]) ** 2 + (p[2] - u[2]) ** 2); } } if (!this.hung) { this.hung = true; for (i = 0; i < N; i++) for (let j = 0; j < lay[i]!.length; j++) set(this.was[i]![j]!, lay[i]![j]!); }
    const was = this.was, damp = Math.exp(-this.st.drag * DT), W = this.st.drag * DT * DT;
    for (let s = 0; s < steps; s++) {
      this.acc -= DT; const f = (s + 1) / steps; for (i = 0; i < N; i++) { const c = col[i]!, M = c.length; this.lead(i, f); for (let j = 1; j < M; j++) { const n = c[j]!, p = n.p, o = n.o, a = was[i]![j]!, b = lay[i]![j]!, g = j / M, w = SWING * (1.25 - 0.4 * g), k = w * w * DT * DT, q = CALM * DT; for (let m = 0; m < 3; m++) { const x = p[m]!, d = b[m]! - a[m]!; let v = (x - o[m]!) * damp; v += (d / steps - v) * q; o[m] = x; p[m] = x + v + (a[m]! + d * f - x) * k + (m === 1 ? wind[1] * DT * DT : wind[m]! * W * (0.4 + g)); } } }
      for (let it = 0; it < 2; it++) { this.links(wide, long); for (i = 0; i < N; i++) { const c = col[i]!, o = dir[i * 2]!; for (let j = 1; j < c.length; j++) { const n = c[j]!, p = n.p, D = lay[i]![j]!, dx = p[0] - D[0], dy = p[1] - D[1], dz = p[2] - D[2], side = dx * o[2] - dz * o[0], past = side - clamp(side, -j * SLIP, j * SLIP), far = Math.sqrt(dx * dx + dy * dy + dz * dz); if (past) { p[0] -= o[2] * past; p[2] += o[0] * past; } if (far > j * SWAY) { const k = (j * SWAY) / far; p[0] = D[0] + (p[0] - D[0]) * k; p[1] = D[1] + (p[1] - D[1]) * k; p[2] = D[2] + (p[2] - D[2]) * k; }
        for (let h = 0.5; h <= 1; h += 0.5) { if (j - 1 + h > this.hem + 0.15) break; const u = c[j - 1]!.p, d = (h === 1 ? this.lack(i, p[0], p[1], p[2], j) : this.lack(i, (p[0] + u[0]) * 0.5, (p[1] + u[1]) * 0.5, (p[2] + u[2]) * 0.5, j - 0.5)) / h; if (d <= 0) continue; const tx = D[0] - p[0], ty = D[1] - p[1], tz = D[2] - p[2], out = tx * o[0] + tz * o[2], k = out > d ? d / out : 1; p[0] += tx * k; p[1] += ty * k; p[2] += tz * k; n.o[0] += tx * k * 0.85; n.o[1] += ty * k * 0.85; n.o[2] += tz * k * 0.85; }
        /* what is left of the chain below the hem carries no cloth. Held up by the ground it would push the skirt out */ if (p[1] < floor + 0.02 && j < this.hem + 0.5) p[1] = floor + 0.02; } }
        /* and halfway to the next strip */ for (i = 0; i < N; i++) { const A = col[i]!, B = col[(i + 1) % N]!, u = dir[i * 2 + 1]!; for (let j = 1; j < A.length && j <= this.hem + 0.5; j++) { const a = A[j]!, b = B[j]!, d = this.lack(i, (a.p[0] + b.p[0]) * 0.5, (a.p[1] + b.p[1]) * 0.5, (a.p[2] + b.p[2]) * 0.5, j); if (d > 0) { push(a, u, d); push(b, u, d); } } } }
    }
    if (!steps) for (i = 0; i < N; i++) set(col[i]![0]!.p, tops[i]!);
  }
  private pose() {
    const sk = this.sk, aq = sk.q[this.anchor]!, N = this.col.length;
    for (let i = 0; i < N; i++) { const c = this.col[i]!, I = this.ids[i]!, [u, w] = N > 1 ? this.near2(i) : ONE; for (let j = 0; j < I.length; j++) {
      const id = I[j]!, a = c[j]!.p, b = c[j + 1]!.p; let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.sqrt(x * x + y * y + z * z); if (l > 1e-7) { x /= l; y /= l; z /= l; } else { x = 0; y = 1; z = 0; }
      if (N > 1) { const p = this.col[u]![j]!.p, q = this.col[w]![j]!.p; SIDE[0] = p[0] - q[0]; SIDE[1] = p[1] - q[1]; SIDE[2] = p[2] - q[2]; l = Math.sqrt(SIDE[0] * SIDE[0] + SIDE[1] * SIDE[1] + SIDE[2] * SIDE[2]); if (l > 1e-7) { SIDE[0] /= l; SIDE[1] /= l; SIDE[2] /= l; } else set(SIDE, rot(aq, this.side0[i]![j]!)); } else set(SIDE, rot(aq, this.side0[i]![j]!));
      /* never write into the array a bone already has: bones share them with their parents */ const q = this.turn[i]![j]!; frameInto(q, this.down0[i]![j]!, this.flat0[i]![j]!, x, y, z, SIDE); sk.q[id] = q; /* a flail's trail keeps the points it was given, so it gets new ones */ if (N === 1) sk.p[id] = [a[0], a[1], a[2]]; else { const o = this.spot[i]![j]!; set(o, a); sk.p[id] = o; }
    } }
  }
  private pairs: [number, number][] | null = null; private near2(i: number) { return (this.pairs ??= this.col.map((_, n) => this.beside(n)))[i]!; }
}
const AHEAD: V = [0, 0, 1], SIDE: V = [0, 0, 0], ONE: [number, number] = [0, 0];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const push = (n: Node, u: V, d: number) => { for (let m = 0; m < 3; m++) { n.p[m]! += u[m]! * d; n.o[m]! += u[m]! * d * 0.85; } };
/** how far a point has to go in direction `o` to leave a leg */
function clear(p: V, o: V, c: Cap) { const a = c[0], b = c[1], r = c[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy + (p[2] - a[2]) * uz) / (ux * ux + uy * uy + uz * uz + 1e-9), k = t < 0 ? 0 : t > 1 ? 1 : t, x = p[0] - a[0] - ux * k, y = p[1] - a[1] - uy * k, z = p[2] - a[2] - uz * k, l2 = x * x + y * y + z * z; if (l2 >= r * r) return 0; const h = x * o[0] + y * o[1] + z * o[2]; return Math.sqrt(h * h + r * r - l2) - h; }
