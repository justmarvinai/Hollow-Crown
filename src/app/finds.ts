/** What lies on the ground and the chests it comes out of: flight, light, glitter. Which light means what is in docs/ART.md. */
import { TONE, type Kind, type Rarity } from '../content/items';
import { CHESTS, height, pondD, WATER } from '../sim/field';
import { itemKind } from '../sim/gear';
import { FLIGHT, type Drop } from '../sim/loot';
import { hyp, clamp, damp, lerp, ss } from '../sim/math';
import type { Col } from '../render/fx';
import type { LooseKind } from '../render/world';
import type { Show } from './show';

const lin = (h: string, k = 1): Col => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 * k) as Col;
export const GLEAM: Record<Rarity, Col> = { 0: lin(TONE[0], 0.8), 1: lin(TONE[1], 1.2), 2: lin(TONE[2], 1.5), 3: lin(TONE[3], 1.6), 4: lin(TONE[4], 1.9) };
const SHAPE = (k: Kind): LooseKind => (k === 'weapon' ? 'parcel' : k === 'charm' ? 'pouch' : 'bundle'), HINGE = [0.46, -0.31], BIG = 1.28;
/** how high the light stands over a find: nothing below epic, and only a legendary piece has the tall amber column */
const BEAM: Record<Rarity, [number, number, number]> = { 0: [0, 0, 0], 1: [0, 0, 0], 2: [0, 0, 0], 3: [2.6, 0.42, 0.55], 4: [8.5, 0.6, 1.05] };

const WANTED: Col = [1.35, 1.22, 0.86], LARGE = { waybill: 1.5, hammer: 1.35, comb: 1.5, bogbean: 1.3, bale: 1.1, lute: 1.25, hat: 1.3, tag: 1.5, pick: 1.15, sickle: 1.35, rod: 1, clock: 1.3, mule: 1, button: 1 }, LOOKS: Partial<Record<keyof typeof LARGE, LooseKind>> = { pick: 'find_pick', sickle: 'find_sickle', rod: 'find_rod' };
export class Finds {
  /** how far each chest's lid is open */ private lid = new Map<string, number>(); private down = new Set<number>();
  constructor(private w: Show) {}
  reset() { this.lid.clear(); this.down.clear(); for (const id of this.w.g.spoils.opened) this.lid.set(id, 1); }
  private where(d: Drop): [number, number, number, number] {
    const u = clamp(d.t / FLIGHT), x = lerp(d.fx, d.x, u), z = lerp(d.fz, d.z, u), g = (a: number, b: number) => (pondD(a, b) < 0 ? WATER : height(a, b)), after = Math.max(0, d.t - FLIGHT), hop = after < 0.22 ? 0.16 * Math.sin((after / 0.22) * Math.PI) : 0; return [x, lerp(g(d.fx, d.fz) + 0.55, g(d.x, d.z), u) + Math.sin(u * Math.PI) * 1.75 + hop, z, u];
  }
  frame(dt: number) {
    const w = this.w, g = w.g, fx = w.fx, t = w.time, L = w.st.world.loose, H = w.heroP, near = (x: number, z: number, r: number) => hyp(x - H[0], z - H[2]) < r;
    for (const c of CHESTS) {
      const open = g.spoils.opened.has(c.id), a = damp(this.lid.get(c.id) ?? 0, open ? 1 : 0, open ? 7 : 40, dt); this.lid.set(c.id, a); if (!near(c.x, c.z, 34)) continue; const y = height(c.x, c.z), s = Math.sin(c.ry), k = Math.cos(c.ry), over = open ? 0.14 * Math.sin(clamp(a) * Math.PI) : 0; w.st.marks.press(c.x, c.z, 0.95, 0.95); L.put('chest', c.x, y, c.z, c.ry, 0, 0, BIG); L.put('chest_lid', c.x + s * HINGE[1]! * BIG, y + HINGE[0]! * BIG, c.z + k * HINGE[1]! * BIG, c.ry, -1.95 * a - over, 0, 1.12);
      if (!open && Math.random() < dt * 1.6) fx.star([c.x + s * 0.36 + (Math.random() - 0.5) * 0.7 * k, y + 0.3 + Math.random() * 0.45, c.z + k * 0.36 - (Math.random() - 0.5) * 0.7 * s], 0.3, 0.9, [1.3, 1.05, 0.55], 0.28); if (open && a < 0.96) fx.glows.show({ x: c.x, y: y + 0.6, z: c.z, size: 1.9, a: 0.7 * (1 - a), c: [1.4, 1.0, 0.45] });
    }
    // what somebody has asked for: a pale gold light over it that nothing else has, so that it can be found in tall barley
    for (const f of g.finds) {
      if (!near(f.x, f.z, 38)) continue; const y = height(f.x, f.z) + 0.03, hang = f.what === 'comb' ? 0.02 : 0, pulse = 0.8 + 0.2 * Math.sin(t * 2.1 + f.n * 2); w.st.marks.press(f.x, f.z, f.what === 'bogbean' ? 0.2 : 0.75, 0.95); if (f.what === 'mule') { w.live.beasts.dora(f.x, f.z, f.ry); if (Math.random() < dt * 2) fx.star([f.x + (Math.random() - 0.5) * 1.2, y + 0.4 + Math.random() * 1.1, f.z + (Math.random() - 0.5) * 0.8], 0.4, 1, WANTED, 0.35); continue; } /* she is drawn with everything else on four legs */ if (f.what === 'button') { if (Math.random() < dt * 2) fx.star([f.x + (Math.random() - 0.5) * 0.9, y + 0.3 + Math.random() * 0.7, f.z + (Math.random() - 0.5) * 0.9], 0.36, 1, WANTED, 0.35); continue; } L.put(LOOKS[f.what] ?? (f.what as LooseKind), f.x, y + hang, f.z, f.ry, 0, 0, LARGE[f.what]);
      fx.glows.show({ x: f.x, y: y + 0.25, z: f.z, size: 1.5, a: 0.3 * pulse, c: WANTED }); for (const [q, lit] of [[0.5, 0.46], [0.16, 0.9]] as const) fx.glows.show({ x: f.x, y: y + 1.5, z: f.z, vx: 0, vy: 0.01, vz: 0, size: q, len: 3.2 / q, a: lit * pulse, c: WANTED, shape: 11 }); if (Math.random() < dt * 5) { const a = Math.random() * 6.28, o = Math.random() * 0.4; fx.star([f.x + Math.sin(a) * o, y + 0.15 + Math.random() * 0.5, f.z + Math.cos(a) * o], 0.3, 1, WANTED, 0.3); }
    }
    for (const d of g.spoils.lying) {
      if (d.t < 0 || !near(d.x, d.z, 36)) continue; const [x, y, z, u] = this.where(d), r = d.item?.rare ?? 0, fly = u < 1, still = d.id * 2.4;
      if (!d.item) { L.put('coins', x, y + (fly ? 0.1 : 0.01), z, still + (fly ? t * 9 : 0), fly ? t * 14 : 0, 0, 1.25); if (!fly && Math.random() < dt * 1.4) fx.star([x + (Math.random() - 0.5) * 0.3, y + 0.08, z + (Math.random() - 0.5) * 0.3], 0.26, 0.9, [1.4, 1.1, 0.5], 0.22); if (!fly) w.st.marks.press(x, z, 0.35, 0.9); continue; }
      const kind = SHAPE(itemKind(d.item.base)), z1 = kind === 'pouch' ? 1.75 : 1.25, tone = TONE[r], c = GLEAM[r], spin = fly ? (1 - u) * 7 : 0; L.put(kind, x, y, z, still + spin, spin * 0.6, 0, z1); L.put(`${kind}_tie` as LooseKind, x, y, z, still + spin, spin * 0.6, 0, z1, tone);
      if (fly) { if (r) fx.glows.show({ x, y: y + 0.15, z, size: 0.9 + r * 0.15, a: 0.5 + r * 0.15, c }); if (r >= 2) fx.glows.add({ x, y: y + 0.12, z, size: 0.34, a: 0.8, c, g: 0, spin: 0, life: 0.3, shape: 0 }); continue; }
      w.st.marks.press(x, z, 0.62, 0.95); if (!this.down.has(d.id)) { this.down.add(d.id); this.land(d, r); } if (!r) continue; const pulse = 0.86 + 0.14 * Math.sin(t * 2.3 + d.id); fx.glows.show({ x, y: y + 0.16, z, size: 1.25 + r * 0.22, a: (0.2 + r * 0.1) * pulse, c });
      const [h, wide, a] = BEAM[r]; if (h) { const up = ss(0, 0.35, d.t - FLIGHT) * pulse; for (const [q, m, lit] of [[1, 1, 0.5], [0.4, 1.06, 1]] as const) fx.glows.show({ x, y: y + (h * m) / 2 - 0.1, z, vx: 0, vy: 0.01, vz: 0, size: wide * q, len: (h * m) / (wide * q), a: a * lit * up, c, shape: 11 }); }
      if (Math.random() < dt * [0, 0, 2.2, 6, 13][r]!) { const q = Math.random() * 6.28, o = Math.random() * 0.45; fx.glow([x + Math.sin(q) * o, y + 0.1, z + Math.cos(q) * o], 0.07 + r * 0.012, 1.2, c, 0.9 + Math.random() * 0.6, 0.7 + r * 0.25); }
    }
    if (this.down.size > 200) this.down.clear();
  }
  private land(d: Drop, r: Rarity) {
    const w = this.w, fx = w.fx, p = w.at(d.x, d.z, 0.1), c = GLEAM[r]; fx.dust(p, 3, 0.35, 1, [0, 0, 0], 0.3); w.snd.play(`drop${'abcde'[r]}`, { v: [0.3, 0.34, 0.46, 0.7, 0.95][r]!, x: d.x, z: d.z, vary: r > 1 ? 0 : 0.06 });
    if (r >= 2) { fx.ring(w.at(d.x, d.z, 0.25), 1.2 + r * 0.5, 0.7, c, 0.4); fx.star(w.at(d.x, d.z, 0.35), 0.7 + r * 0.35, 1.3, c, 0.22, 0); } if (r === 4) { w.roll(d.x, d.z, 4.6, 0.6, 1, c); w.shake(0.25, [0, -1, 0], 0.12); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, q = Math.random() * 1.2; fx.glow([d.x + Math.sin(a) * q, p[1], d.z + Math.cos(a) * q], 0.16, 1.4, c, 1 + Math.random(), 1.5 + Math.random() * 3); } } else if (r === 3) w.roll(d.x, d.z, 2.6, 0.45, 0.7, c);
  }
  warm(x: number, z: number) { const L = this.w.st.world.loose; for (const k of (L.constructor as unknown as { kinds: LooseKind[] }).kinds) L.put(k, x + 1, height(x, z) + 0.3, z + 1, 0, 0, 0, 1, '#ffffff'); }
}
