/** The rose window: 45 panes of glass, nine abilities, three keys. Glass and gold are drawn here, facet by facet, as sharp as the screen allows */
import { SKILL_DUEL } from '../content/duel';
import { DUEL_TEXT, SKILL_LINE } from '../content/text/duel';
import { ABILITIES, choices, SKILL_KEYS, type AbilityId, type SkillKey } from '../content/abilities';
import type { Cls } from '../content/look';
import { LEVELS, LIGHTS, NODES, OPENS } from '../content/nodes';
import { TEXT } from '../content/text';
import { ABILITY_TEXT, LIGHT_TEXT, PANE_TEXT, TREE_TEXT as T } from '../content/text/skills';
import type { Fight } from '../sim/fight';
import { clamp } from '../sim/math';
import { picture, tile, tileAt } from './art';
import { button, cap, h, rule, swap, type Kid, inDuel } from './kit';
import { BAND, HUB, LIGHT_AT, RIM, SIDE, windowOf, type Boss, type Pane, type Pt } from './rose';
import { signOf } from './signs';

export type SkillsOn = { fight: () => Fight; /** in front of Peck, who takes panes out */ glazier: () => boolean; changed: () => void; sound: (n: string, v?: number, r?: number) => void; pence: (n: number) => string };
type C3 = [number, number, number]; type What = { pane: string } | { skill: AbilityId } | null; const TAU = Math.PI * 2;
/** glass of the three lights */
const GLASS: Record<Cls, [C3, C3, C3]> = { warden: [[44, 120, 246], [255, 178, 44], [226, 52, 74]], cantor: [[24, 200, 178], [122, 104, 246], [120, 214, 70]], reaver: [[250, 128, 40], [232, 44, 52], [214, 58, 170]], harrier: [[168, 92, 232], [22, 176, 122], [240, 196, 60]] };
const mix = (c: C3, k: number): string => `rgb(${c.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join()})`, NIGHT: C3 = [24, 48, 82], still = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

export class SkillPage {
  private cv!: HTMLCanvasElement; private base = document.createElement('canvas'); private card!: HTMLElement; private side!: HTMLElement; private root!: HTMLElement; private w: ReturnType<typeof windowOf> = { panes: [], bosses: [] }; private cls: Cls = 'warden'; private hot: What = null; private live = 0; private lit = new Map<string, number>(); private sure = false; private last = 0;
  constructor(private on: SkillsOn) {}
  private get g() { return this.on.fight().grow; }
  /** the two halves of the page */
  open(): HTMLElement[] {
    const cls = (this.cls = this.g.cls); this.w = windowOf(cls); this.hot = null; this.sure = false; this.cv = h('canvas', 'rose') as HTMLCanvasElement; this.card = h('div', 'tells'); this.side = h('div', 'known'); this.root = h('div', 'panel tree tiltr', this.side, rule('vee'), this.card);
    this.cv.onpointermove = (e) => { const w = this.under(e); if (JSON.stringify(w) !== JSON.stringify(this.hot)) { this.hot = w; if (w) this.on.sound('tick', 0.16, 1.2); this.tell(); } }; this.cv.onpointerleave = () => { this.hot = null; this.tell(); }; this.cv.onclick = () => this.act();
    this.fill(); cancelAnimationFrame(this.live); requestAnimationFrame(() => this.size()); this.last = performance.now(); const f = (t: number) => { if (!this.cv.isConnected && t - this.last > 400) return; if (this.cv.isConnected) { this.frame(Math.min(0.05, (t - this.last) / 1000)); this.last = t; } this.live = requestAnimationFrame(f); }; this.live = requestAnimationFrame(f); return [h('div', 'glasshouse', h('i', 'halo'), this.cv), this.root];
  }
  shut() { cancelAnimationFrame(this.live); this.hot = null; }
  /** as many points as the picture has on the screen, so the lead stays sharp */
  private size() { const r = this.cv.getBoundingClientRect(), n = Math.round(clamp(r.width * Math.min(2, devicePixelRatio), 400, 1840)); this.cv.width = this.cv.height = this.base.width = this.base.height = n; this.paint(); }
  private under(e: PointerEvent): What {
    const r = this.cv.getBoundingClientRect(), k = SIDE / r.width, x = (e.clientX - r.left) * k - SIDE / 2, y = (e.clientY - r.top) * k - SIDE / 2; for (const b of this.w.bosses) if (Math.hypot(b.at[0] - x, b.at[1] - y) < b.r + 3) return { skill: b.id };
    for (const p of this.w.panes) { let c = false; for (let i = 0, j = p.edge.length - 1; i < p.edge.length; j = i++) { const [a, b] = p.edge[i]!, [q, d] = p.edge[j]!; if (b > y !== d > y && x < ((q - a) * (y - b)) / (d - b) + a) c = !c; } if (c) return { pane: p.id }; } return null;
  }

  // ---------- glass
  private path(c: CanvasRenderingContext2D, P: Pt[]) { c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
  /** everything that stands still until something changes */
  private paint() {
    const c = this.base.getContext('2d')!, n = this.base.width, g = this.g; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.setTransform(n / SIDE, 0, 0, n / SIDE, n / 2, n / 2);
    c.save(); c.beginPath(); c.arc(0, 0, RIM, 0, TAU); c.fillStyle = 'rgba(7,20,42,.86)'; c.fill(); const w = c.createLinearGradient(0, -RIM, 0, RIM); w.addColorStop(0, 'rgba(30,96,160,.5)'); w.addColorStop(1, 'rgba(12,40,80,.5)'); c.fillStyle = w; c.fill(); c.restore();
    for (const p of this.w.panes) this.glass(c, p); this.hub(c); for (const p of this.w.panes) this.gold(c, p.edge, p.key ? 4.2 : 2.6, g.can(p.id) === 'have' ? 1 : p.key ? 0.86 : 0.6);
    for (const [r, z, k] of [[RIM - 4, 6, 1], [BAND[0], 2, 0.8], [BAND[1], 1.4, 0.55], [HUB, 5, 1], [HUB - 8, 1.2, 0.6]] as const) this.gold(c, Array.from({ length: 72 }, (_, i): Pt => [Math.cos((i / 72) * TAU) * r, Math.sin((i / 72) * TAU) * r]), z, k);
    for (const a of LIGHT_AT) { const q = a + Math.PI / 3, x = Math.cos(q), y = Math.sin(q); for (const r of [139, 209, 279, 347]) this.stud(c, x * r, y * r, 7); this.stud(c, (x * (BAND[0] + BAND[1])) / 2, (y * (BAND[0] + BAND[1])) / 2, 17, true); } for (const b of this.w.bosses) this.boss(c, b);
    for (let l = 0; l < 3; l++) { const N = LIGHT_TEXT[LIGHTS[this.cls][l]!]![0], s = g.in(l) ? T.spent(g.in(l), N) : N; this.around(c, s, LIGHT_AT[l]!, (BAND[0] + BAND[1]) / 2 + 1); }
  }
  /** a gold line with a lit and a dark side, like every line of the interface */
  private gold(c: CanvasRenderingContext2D, P: Pt[], w: number, k = 1) {
    c.lineJoin = 'round'; this.path(c, P); c.strokeStyle = `rgba(5,13,28,${0.75 * k})`; c.lineWidth = w + 3; c.stroke(); for (const [d, col] of [[w * 0.22, '#a4561c'], [0, '#eba632'], [-w * 0.24, '#ffe58a']] as const) { c.save(); c.translate(d * 0.5, d); this.path(c, P); c.globalAlpha = k; c.strokeStyle = col; c.lineWidth = d ? w * 0.42 : w * 0.8; c.stroke(); c.restore(); }
  }
  private stud(c: CanvasRenderingContext2D, x: number, y: number, r: number, ruby = false) { const D: Pt[] = [[x, y - r * 1.15], [x + r, y], [x, y + r * 1.15], [x - r, y]], C = ruby ? ['#ff8f86', '#c01c2c', '#7a0f1c', '#e8404a'] : ['#cfe6ff', '#4a93f6', '#1f4fb4', '#7db8ff']; c.save(); this.path(c, D.map(([a, b]): Pt => [x + (a - x) * 1.5, y + (b - y) * 1.5])); c.fillStyle = '#0a1c33'; c.fill(); this.gold(c, D.map(([a, b]): Pt => [x + (a - x) * 1.32, y + (b - y) * 1.32]), r * 0.3); [0, 1, 2, 3].forEach((i) => { c.beginPath(); c.moveTo(x, y); c.lineTo(...D[i]!); c.lineTo(...D[(i + 1) % 4]!); c.closePath(); c.fillStyle = C[i]!; c.fill(); }); c.restore(); }
  /** one pane: cut into facets, bright when it is yours */
  private glass(c: CanvasRenderingContext2D, p: Pane) {
    const g = this.g, w = g.can(p.id), have = w === 'have', can = w === 'yes', C = GLASS[this.cls][p.light]!, k = have ? 0 : can ? -0.38 : w === 'swap' ? -0.55 : -0.72, E = p.edge, m = E.length, seed = p.id.length * 7 + p.id.charCodeAt(0) + p.light * 31; const base: C3 = have ? C : (C.map((v, i) => v * (can ? 0.62 : 0.32) + NIGHT[i]! * (can ? 0.38 : 0.68)) as C3); void k;
    // the middle line, so that wide panes get a row of facets instead of a fan
    const half = Math.floor(m / 2); c.save(); this.path(c, E); c.clip(); c.fillStyle = mix(base, -0.2); c.fill(); for (let i = 0; i < m; i++) { const a = E[i]!, b = E[(i + 1) % m]!, u = E[(m - i) % m]!, v = E[(m - i - 1 + m) % m]!, mx = (a[0] + b[0] + u[0] + v[0]) / 4, my = (a[1] + b[1] + u[1] + v[1]) / 4, up = (-(a[0] + b[0]) * 0.44 - (a[1] + b[1]) * 0.72) / (2 * 430), q = have ? 0.2 : 0.1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo((mx * 2 + p.at[0]) / 3, (my * 2 + p.at[1]) / 3); c.closePath(); c.fillStyle = mix(base, (still(seed + i) - 0.5) * q * 2.2 + up * 0.2 + (i < half ? 0.08 : -0.1)); c.fill(); }
    const l = c.createRadialGradient(p.at[0], p.at[1], 2, p.at[0], p.at[1], p.size * 1.15); l.addColorStop(0, have ? 'rgba(255,255,255,.42)' : can ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.05)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(p.at[0] - 130, p.at[1] - 130, 260, 260);
    if (have) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; this.path(c, E); c.stroke(); } c.restore(); const s = p.size / 100; c.save(); c.translate(p.at[0] - 50 * s, p.at[1] - 50 * s); c.scale(s, s); const S = signOf(p.id); c.lineJoin = 'round'; c.lineWidth = 15; c.strokeStyle = have ? mix(C, -0.72) : 'rgba(6,16,31,.75)'; c.stroke(S); c.fillStyle = have ? '#fffbe6' : can ? mix(C, 0.55) : mix(base, 0.3); c.fill(S, 'evenodd'); c.restore();
  }
  private hub(c: CanvasRenderingContext2D) { const g = this.g, n = g.points; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * HUB, Math.sin(a) * HUB); c.lineTo(Math.cos(b) * HUB, Math.sin(b) * HUB); c.closePath(); c.fillStyle = mix(n ? [38, 110, 170] : [22, 58, 98], -0.1 + 0.25 * -Math.sin((a + b) / 2) + (i % 2) * 0.05); c.fill(); } c.textAlign = 'center'; c.lineJoin = 'round'; const t = (s: string, y: number, z: number, col: string, f = 'Grenze') => { c.font = `800 ${z}px '${f}'`; c.lineWidth = z * 0.18; c.strokeStyle = '#06101f'; c.strokeText(s, 0, y); c.fillStyle = col; c.fillText(s, 0, y); }; t(String(n), 14, 62, n ? '#ffe08a' : '#a9c3de'); t(T.left(n), 36, 17, '#ffffff', 'Alegreya Sans'); }
  private boss(c: CanvasRenderingContext2D, b: Boss) {
    const g = this.g, own = g.owns(b.id), on = Object.values(g.keys).includes(b.id), t = tileAt(this.cls, b.id), S = picture('tiles_' + this.cls), z = S.naturalWidth / 8, r = b.r, [x, y] = b.at, ring = Array.from({ length: 12 }, (_, i): Pt => [x + Math.cos(((i + 0.5) / 12) * TAU) * r, y + Math.sin(((i + 0.5) / 12) * TAU) * r]); c.save(); if (on) { const l = c.createRadialGradient(x, y, r * 0.7, x, y, r * 1.5); l.addColorStop(0, 'rgba(110,212,255,.75)'); l.addColorStop(1, 'rgba(110,212,255,0)'); c.fillStyle = l; c.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2); }
    this.path(c, ring); const f = c.createLinearGradient(0, y - r, 0, y + r); f.addColorStop(0, on ? '#38bdf8' : own ? '#1d4f86' : '#12243c'); f.addColorStop(1, on ? '#0f5ea8' : own ? '#0b2442' : '#0a1626'); c.fillStyle = f; c.fill(); c.filter = own ? 'none' : 'grayscale(.9) brightness(.45)'; c.drawImage(S, t.x * z, t.y * z, z, z, x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72); c.filter = 'none'; this.gold(c, ring, 4.4, own ? 1 : 0.6); c.restore();
    if (!own) { c.font = "700 24px 'Grenze'"; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#06101f'; const s = String(ABILITIES[b.id].lvl); c.strokeText(s, x, y + 8); c.fillStyle = '#fff'; c.fillText(s, x, y + 8); }
  }
  /** a word that follows the rim */
  private around(c: CanvasRenderingContext2D, s: string, mid: number, r: number) { c.font = "700 21px 'Grenze'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const low = Math.sin(mid) > 0.2, gap = 1.4, W = [...s].map((q) => c.measureText(q).width + gap), all = W.reduce((a, b) => a + b, 0); let a = mid - ((low ? -1 : 1) * all) / 2 / r; [...s].forEach((q, i) => { const d = W[i]! / r, at = a + ((low ? -1 : 1) * d) / 2; a += (low ? -1 : 1) * d; c.save(); c.translate(Math.cos(at) * r, Math.sin(at) * r); c.rotate(at + (low ? -Math.PI / 2 : Math.PI / 2)); c.lineWidth = 4; c.strokeStyle = '#06101f'; c.strokeText(q, 0, 0); c.fillStyle = '#ffe08a'; c.fillText(q, 0, 0); c.restore(); }); c.textBaseline = 'alphabetic'; }
  /** what moves: panes that wait to be taken breathe, a new one flares up, the one you point at has an edge of light */
  private frame(dt: number) {
    const n = this.cv.width; if (n < 10 || !this.base.width) return; const c = this.cv.getContext('2d')!, t = performance.now() / 1000, g = this.g; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.drawImage(this.base, 0, 0); c.setTransform(n / SIDE, 0, 0, n / SIDE, n / 2, n / 2); c.lineJoin = 'round';
    for (const p of this.w.panes) { const f = this.lit.get(p.id), hot = !!this.hot && 'pane' in this.hot && this.hot.pane === p.id; if (g.can(p.id) === 'yes') { this.path(c, p.edge); c.strokeStyle = `rgba(255,224,138,${0.5 + 0.35 * Math.sin(t * 3 + p.at[0] * 0.02)})`; c.lineWidth = 2.4; c.stroke(); } if (hot) { this.path(c, p.edge); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(); c.strokeStyle = '#6fd4ff'; c.lineWidth = 4.5; c.stroke(); }
      if (f !== undefined) { const u = f + dt / 0.75; if (u >= 1) this.lit.delete(p.id); else this.lit.set(p.id, u); const a = (1 - u) ** 1.6; this.path(c, p.edge); c.fillStyle = `rgba(255,255,255,${a * 0.9})`; c.fill(); c.strokeStyle = `rgba(255,244,200,${a})`; c.lineWidth = 3 + 16 * u; c.stroke(); for (let i = 0; i < 9; i++) { const q = i * 2.4 + p.at[0], d = 20 + 110 * (1 - (1 - u) ** 2) * (0.5 + still(i + p.at[1]) * 0.5), x = p.at[0] + Math.cos(q) * d, y = p.at[1] + Math.sin(q) * d, z = 7 * a; c.beginPath(); c.moveTo(x, y - z * 1.6); c.lineTo(x + z, y); c.lineTo(x, y + z * 1.6); c.lineTo(x - z, y); c.closePath(); c.fillStyle = `rgba(255,240,170,${a})`; c.fill(); } }
    }
    for (const b of this.w.bosses) if (this.hot && 'skill' in this.hot && this.hot.skill === b.id) { c.strokeStyle = '#6fd4ff'; c.lineWidth = 5; c.beginPath(); c.arc(b.at[0], b.at[1], b.r + 5, 0, TAU); c.stroke(); } else if (g.news.includes(b.id)) { c.strokeStyle = `rgba(255,224,138,${0.55 + 0.45 * Math.sin(t * 4)})`; c.lineWidth = 4; c.beginPath(); c.arc(b.at[0], b.at[1], b.r + 6, 0, TAU); c.stroke(); }
  }

  // ---------- the right half
  private fill() {
    const g = this.g, most = g.lvl >= LEVELS.cap, bar = h('div', 'xpb', h('i')); (bar.firstChild as HTMLElement).style.width = `${most ? 100 : (g.xp / g.need) * 100}%`; const rows = SKILL_KEYS.map((k) => h('div', 'krow', cap(TEXT.keys[k]), ...choices(this.cls, k).map((a) => this.pick(a, k))));
    this.side.replaceChildren(h('div', 'lvl', h('h1', '', T.level(g.lvl)), h('span', 'pts' + (g.points ? ' some' : ''), T.points(g.points))), bar, h('p', 'soft', most ? T.most : T.next(g.xp, g.need)), ...rows); this.tell();
  }
  private pick(a: AbilityId, k: SkillKey) {
    const g = this.g, own = g.owns(a), on = g.keys[k] === a, b = h('button', 'pick' + (on ? ' on' : own ? '' : ' far') + (g.news.includes(a) ? ' news' : ''), h('span', 'tile' + (on ? ' ready' : ''), h('i'), h('u')), h('span', '', ABILITY_TEXT[a][0])) as HTMLButtonElement; b.type = 'button'; b.querySelector('u')!.setAttribute('style', tile(this.cls, a)); if (!own) b.querySelector('.tile')!.append(h('em', '', String(ABILITIES[a].lvl)));
    b.onpointerenter = () => { this.hot = { skill: a }; this.on.sound('tick', 0.16, 1.2); this.tell(); }; b.onpointerleave = () => { this.hot = null; this.tell(); }; b.onfocus = b.onpointerenter as () => void; b.onclick = () => { this.hot = { skill: a }; this.act(); }; return b;
  }
  /** the card: what the thing under the pointer does, and what it takes */
  private tell() {
    const w = this.hot, g = this.g, line = (t: string, c = '') => h('p', c, t), N = (id: string) => PANE_TEXT[id]![0]; if (w && 'skill' in w) { const A = ABILITIES[w.skill], [n, d] = ABILITY_TEXT[w.skill], key = TEXT.keys[A.key], on = g.keys[A.key] === w.skill; if (g.owns(w.skill)) g.known.add(w.skill); swap(this.card, h('h2', '', n), line(d, 'says'), inDuel(`${DUEL_TEXT.inDuel}, ${SKILL_DUEL[w.skill].spend ? DUEL_TEXT.all : DUEL_TEXT.cost(SKILL_DUEL[w.skill].cost)}`, SKILL_LINE[w.skill]), h('div', 'grow'), line(on ? T.on(key) : !g.owns(w.skill) ? T.learnt(A.lvl) : this.cold(A.key) ? T.busy : T.put(key), on ? 'set on' : g.owns(w.skill) ? 'do' : 'soft')); return; }
    if (w) { const n = NODES[w.pane]!, [t, d] = PANE_TEXT[n.id]!, L = LIGHT_TEXT[LIGHTS[this.cls][n.light]!]![0], why = g.can(n.id), out: Kid[] = [h('h2', '', t), line(n.key ? `${L}. ${T.key}` : n.up ? `${L}. ${T.changes(ABILITY_TEXT[n.up][0])}` : L, 'soft kind'), line(d, 'says')]; { const e = inDuel(DUEL_TEXT.inDuel, n.key ? DUEL_TEXT.key : n.up ? DUEL_TEXT.pane : DUEL_TEXT.paneOther); if (e) out.push(e); } if (n.twin && why !== 'have' && why !== 'swap') out.push(line(T.orr(N(n.twin)), 'soft')); out.push(h('div', 'grow')); const cost = line(T.cost(n.cost), 'soft');
      if (why === 'have') out.push(line(T.taken, 'set on')); else if (why === 'swap') out.push(line(T.swap(N(n.twin!)), 'do')); else if (why === 'yes') out.push(cost, line(T.click, 'do')); else out.push(cost, line(why === 'ring' ? T.opens(OPENS[n.ring - 1]!, L) : why === 'ability' ? T.learnt(ABILITIES[n.up!].lvl) : why === 'keystone' ? T.oneKey : T.poor, 'lose')); swap(this.card, ...out); return; }
    const p = g.cost, coins = this.on.fight().gear.coins, near = this.on.glazier(), wash = button(this.sure ? T.yes : T.wash, () => { if (!this.sure) { this.sure = true; this.on.sound('press'); this.tell(); return; } this.sure = false; this.on.fight().gear.coins -= p; g.wash(); this.on.sound('unpane', 0.8); this.on.sound('coin', 0.5); this.on.changed(); this.paint(); this.fill(); }, { off: !g.spent || !near || coins < p, quiet: true });
    const no = this.sure && button(T.no, () => { this.sure = false; this.tell(); }); swap(this.card, ...LIGHTS[this.cls].map((l, i) => { const e = h('p', 'lightline', h('strong', '', LIGHT_TEXT[l]![0]), h('span', '', LIGHT_TEXT[l]![1])); e.style.setProperty('--c', mix(GLASS[this.cls][i]!, 0)); return e; }), h('div', 'grow'), h('p', 'soft', !g.spent ? T.about : this.sure ? T.washSure : near ? T.washAt(this.on.pence(p)) : T.washFar), g.spent > 0 && h('div', 'acts', wash, no));
  }
  /** an ability can only be swapped when its key is ready, or everything would be ready all the time */
  private cold(k: SkillKey) { const f = this.on.fight(); return !f.loan && f.hero.cd[k] > 0.05; }
  /** click, or F */
  act() {
    const w = this.hot, g = this.g, no = () => this.on.sound('denied', 0.4); if (!w) return; if ('skill' in w) { const k = ABILITIES[w.skill].key; if (g.keys[k] === w.skill) return; if (this.cold(k) || !g.put(w.skill)) return no(); this.on.sound('press', 0.5); this.on.sound('charged', 0.35); this.on.changed(); this.paint(); this.fill(); return; }
    const why = g.can(w.pane), twin = NODES[w.pane]!.twin; if (why === 'have') return; if (!g.set(w.pane)) return no(); if (why === 'swap' && twin) this.on.sound('unpane', 0.4, 1.2); this.lit.set(w.pane, 0); this.on.sound('pane', 0.8, 0.94 + 0.07 * NODES[w.pane]!.ring); this.on.changed(); this.paint(); this.fill();
  }
  private go(dx: number, dy: number) { const L: { w: What; at: Pt }[] = [...this.w.panes.map((p) => ({ w: { pane: p.id } as What, at: p.at })), ...this.w.bosses.map((b) => ({ w: { skill: b.id } as What, at: b.at }))], cur = L.find((q) => JSON.stringify(q.w) === JSON.stringify(this.hot))?.at ?? [0, 0]; let best = 1e9, to: What = null; for (const q of L) { const x = q.at[0] - cur[0], y = q.at[1] - cur[1], f = x * dx + y * dy, s = Math.abs(x * dy) + Math.abs(y * dx); if (f < 6 || s > f * 1.5) continue; if (f + s * 2 < best) { best = f + s * 2; to = q.w; } } if (to) { this.hot = to; this.on.sound('tick', 0.2); this.tell(); } }
  key(c: string): boolean { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Pt>)[c]; if (d) { this.go(...d); return true; } if (c === 'KeyF' || c === 'Enter') { if (c === 'Enter' && document.activeElement instanceof HTMLButtonElement) return false; this.act(); return true; } return false; }
}
