/** Cloak, skirts and plume: hanging chains with weight, wind, neighbours and a body to rest on. Runs in world space. */
import { add, cross, frame, len, mad, mul, norm, rot, sub, type V } from './v3';
import type { Skeleton } from './rig';

type Node = { p: V; o: V; rest: V; l: number };
export type ClothStyle = { stiff: number; drag: number; gravity: number; closed: boolean };
const DT = 1 / 120;
export class Cloth {
  /** how far a chain is let out, 1 = as it hangs */ out = 1;
  private col: Node[][] = []; private ids: number[][] = []; private ends: V[][] = []; private anchorBone: string; private acc = 0; private wl: number[][] = []; private fresh = true; /** which way is out, for every chain of a skirt */ private away: V[] = [];
  constructor(private sk: Skeleton, readonly prefix: string, cols: number, rows: number, anchor: string, private st: ClothStyle, private caps: [string, string, number][]) {
    this.anchorBone = anchor; const I = sk.def.index;
    for (let i = 0; i < cols; i++) { const names = Array.from({ length: rows }, (_, j) => (cols === 1 ? `${prefix}${j}` : `${prefix}${i}_${j}`)); this.ids.push(names.map((n) => I[n]!)); const pts = names.map((n) => sk.bind(n)); pts.push(add(pts[rows - 1]!, sub(pts[rows - 1]!, pts[rows - 2]!))); this.ends.push(pts); this.col.push(pts.map((p, j) => ({ p: [...p], o: [...p], rest: p, l: j ? len(sub(p, pts[j - 1]!)) : 0 }))); }
    if (st.closed) { const c = sk.bind(anchor); this.away = this.ends.map((e) => norm([e[1]![0] - c[0], 0, e[1]![2] - c[2]])); }
    for (let i = 0; i < cols; i++) this.wl.push(this.ends[i]!.map((p, j) => { const k = this.next(i); return k < 0 ? 0 : len(sub(p, this.ends[k]![j]!)); }));
  }
  private next(i: number) { return i + 1 < this.col.length ? i + 1 : this.st.closed ? 0 : -1; }
  reset() { this.fresh = true; }
  update(dt: number, wind: V, floor: number) {
    const sk = this.sk, target = (r: V) => sk.point(this.anchorBone, r); if (this.fresh) { for (const c of this.col) for (const n of c) { n.p = target(n.rest); n.o = [...n.p]; } this.fresh = false; }
    this.acc = Math.min(this.acc + dt, 0.05); const caps = this.caps.map(([a, b, r]) => [sk.at(a), sk.at(b), r] as const), tops = this.col.map((c) => target(c[0]!.rest)), old = this.col.map((c) => [...c[0]!.p] as V), steps = Math.floor(this.acc / DT), aq = sk.rotOf(this.anchorBone), away = this.away.map((a) => rot(aq, a)); const T = this.col.map((c) => c.map((n) => target(n.rest)));
    for (let s = 0; s < steps; s++) {
      this.acc -= DT; const f = (s + 1) / steps, damp = Math.exp(-this.st.drag * DT);
      this.col.forEach((c, i) => { c[0]!.p = mad(old[i]!, sub(tops[i]!, old[i]!), f); for (let j = 1; j < c.length; j++) { const n = c[j]!, vel = mul(sub(n.p, n.o), damp); n.o = n.p; const k = (this.st.stiff * (1.25 - j / c.length)) * DT * 60, g = j / c.length; n.p = add(n.p, [vel[0] + (wind[0] * this.st.drag * DT * DT) * (0.4 + g), vel[1] - this.st.gravity * DT * DT + wind[1] * DT * DT, vel[2] + (wind[2] * this.st.drag * DT * DT) * (0.4 + g)]); n.p = mad(n.p, sub(T[i]![j]!, n.p), Math.min(0.9, k)); } });
      for (let it = 0; it < 2; it++) {
        this.col.forEach((c, i) => {
          for (let j = 1; j < c.length; j++) { const a = c[j - 1]!, b = c[j]!, d = sub(b.p, a.p), l = len(d) || 1e-5, L = b.l * this.out, e = (l - L) / l; if (j === 1) b.p = mad(b.p, d, -e); else { b.p = mad(b.p, d, -e * 0.65); a.p = mad(a.p, d, e * 0.35); } }
          const k = this.next(i); if (k >= 0) for (let j = 1; j < c.length; j++) { const a = c[j]!, b = this.col[k]![j]!, w = this.wl[i]![j]!, d = sub(b.p, a.p), l = len(d) || 1e-5; const e = l > w * 1.12 ? (l - w * 1.12) / l : l < w * 0.72 ? (l - w * 0.72) / l : 0; if (e) { a.p = mad(a.p, d, e * 0.35); b.p = mad(b.p, d, -e * 0.35); } }
        });
        // a skirt always gives way outwards, and halfway between two chains as well. Pushed any other way, it would slip past the leg and let it out through the front
        if (this.st.closed) for (let i = 0; i < this.col.length; i++) { const k = this.next(i), o = away[i]!, om = norm(add(o, away[k]!)); for (let j = 1; j < this.col[i]!.length; j++) { const a = this.col[i]![j]!, b = this.col[k]![j]!; for (const cap of caps) { const s = clear(a.p, o, cap); if (s) a.p = mad(a.p, o, s); if (j === 1) { const h = clear(mul(add(a.p, this.col[i]![0]!.p), 0.5), o, cap); if (h) a.p = mad(a.p, o, Math.min(0.12, h * 2)); } const m = clear(mul(add(a.p, b.p), 0.5), om, cap); if (m) { a.p = mad(a.p, om, m); b.p = mad(b.p, om, m); } } if (a.p[1] < floor + 0.02) a.p[1] = floor + 0.02; } }
        else for (const c of this.col) for (let j = 1; j < c.length; j++) { const n = c[j]!; for (const [a, b, r] of caps) { const ab = sub(b, a), t = Math.max(0, Math.min(1, ((n.p[0] - a[0]) * ab[0] + (n.p[1] - a[1]) * ab[1] + (n.p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 + 1e-9))), q = mad(a, ab, t), d = sub(n.p, q), l = len(d); if (l < r && l > 1e-5) n.p = mad(q, d, r / l); } if (n.p[1] < floor + 0.02) n.p[1] = floor + 0.02; }
      }
    }
    if (!steps) this.col.forEach((c, i) => (c[0]!.p = tops[i]!)); this.pose();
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
/** how far a point has to go in direction `o` to leave a leg */
function clear(p: V, o: V, [a, b, r]: readonly [V, V, number]) { const ab = sub(b, a), t = ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 + 1e-9), d = sub(p, mad(a, ab, t < 0 ? 0 : t > 1 ? 1 : t)), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; if (l2 >= r * r) return 0; const h = d[0] * o[0] + d[1] * o[1] + d[2] * o[2]; return Math.sqrt(h * h + r * r - l2) - h; }
void cross;
