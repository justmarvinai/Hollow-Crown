/** Whoever came along, on the screen while you play: a card each in the upper left, the orders under Tab, and small portraits over whoever they were sent at. */
import { MATE_IDS, TRICKS, type MateId, type Stance } from '../content/mates';
import { COMPANY_TEXT as T, MATE_NAME, STANCE_TEXT } from '../content/text/mates';
import { TEXT } from '../content/text';
import { height } from '../sim/field';
import type { Fight } from '../sim/fight';
import { clamp, TAU } from '../sim/math';
import type { Mate } from '../sim/mate';
import type { Foe } from '../sim/bodies';
import { picture, sky } from './art';
import { cap, h } from './kit';
import { glyph, type Sign } from './signs';

const ORDER = MATE_IDS, KEYS: Stance[] = ['with', 'hold', 'wild'];
export const STANCE_SIGN: Record<Stance, Sign> = { with: 'folk', hold: 'banner', wild: 'claw' };
/** somebody's portrait. The sheet is made by tools/heads.mjs */
export const face = (w: MateId, cls = '') => { const e = h('i', `face1 ${cls}`); e.style.backgroundImage = sky('mates'); e.style.backgroundSize = `${ORDER.length * 100}% 100%`; e.style.backgroundPositionX = `${(ORDER.indexOf(w) / (ORDER.length - 1)) * 100}%`; return e; };
/** the same on a canvas: round, with a rim of gold */
export function badge(c: CanvasRenderingContext2D, w: MateId, x: number, y: number, s: number, dim = false) {
  const i = picture('mates'), z = i.naturalHeight; if (!z) return; c.save(); c.beginPath(); c.arc(x, y, s / 2 + s * 0.1, 0, TAU); c.fillStyle = '#0a1428'; c.fill(); c.beginPath(); c.arc(x, y, s / 2, 0, TAU); c.save(); c.clip(); if (dim) c.filter = 'grayscale(1) brightness(.7)'; c.drawImage(i, ORDER.indexOf(w) * z, 0, z, z, x - s / 2, y - s / 2, s, s); c.filter = 'none'; c.restore(); c.strokeStyle = dim ? '#ff7a5c' : '#eba632'; c.lineWidth = s * 0.08; c.stroke(); c.restore();
}
type Card = { e: HTMLElement; k: string; hp: number; lag: number; was: boolean };
/** what Tab is doing: which of them you talk to, null = everybody */
export type Telling = { who: MateId | null; /** who the pointer is on */ foe: Foe | null; at: readonly [number, number, number] };
export class Party {
  cards = h('div'); panel = h('div'); private all = new Map<MateId, Card>(); private names = ''; private told = ''; /** seconds for which it is still shown where you sent them */ private shown = 0;
  /** a click on one of the orders */ onStance: (s: Stance) => void = () => {}; onWho: (w: MateId | null) => void = () => {};
  constructor() { this.cards.id = 'party'; this.panel.id = 'orders'; }
  clear() { this.all.clear(); this.names = this.told = ''; this.cards.replaceChildren(); this.panel.classList.remove('on'); this.shown = 0; }
  show() { this.shown = 2.4; }
  private card(m: Mate): Card { const e = h('div', 'mate', h('div', 'pic1', face(m.who), h('s')), h('div', 'bits', h('strong', '', MATE_NAME[m.who]), h('span', 'job'), h('em', '', T.down), h('div', 'gauge', h('i', 'lag'), h('i', 'life')), h('div', 'soon', h('i')))); return { e, k: '', hp: 1, lag: 1, was: false }; }
  update(dt: number, G: Fight) {
    this.shown -= dt; const L = G.mates, names = L.map((m) => m.who).join(); if (names !== this.names) { this.names = names; const old = this.all; this.all = new Map(L.map((m) => [m.who, old.get(m.who) ?? this.card(m)])); this.cards.replaceChildren(...[...this.all.values()].map((c) => c.e)); (this.cards.parentElement as HTMLElement | null)?.style.setProperty('--party', String(L.length)); }
    for (const m of L) {
      const c = this.all.get(m.who)!, p = clamp(m.hp / m.max), t = m.role.does[0]!, full = t === 'crossed' ? 1 : TRICKS[t].cool, ready = 1 - clamp((m.cd[t] ?? 0) / full), down = m.state === 'down', k = `${m.stance}|${down}|${p < 0.3}`; if (p < c.hp - 0.004) { c.e.classList.remove('hit'); void c.e.offsetWidth; c.e.classList.add('hit'); } c.hp = p; c.lag = p < c.lag ? Math.max(p, c.lag - dt * 0.4) : p;
      c.e.style.setProperty('--hp', p.toFixed(3)); c.e.style.setProperty('--lag', c.lag.toFixed(3)); c.e.style.setProperty('--soon', ready.toFixed(2)); const on = ready >= 1 && m.up; if (on !== c.was) { c.was = on; c.e.classList.toggle('ready', on); }
      if (k !== c.k) { c.k = k; c.e.className = `mate${down ? ' down' : p < 0.3 ? ' low' : ''}${c.was ? ' ready' : ''} ${m.stance}`; c.e.querySelector('.job')!.replaceChildren(...(m.stance === 'with' ? [] : [glyph(STANCE_SIGN[m.stance])])); }
    }
  }
  /** the orders. who = whom you talk to. Without a list the panel goes away */
  tell(G: Fight, o: Telling | null) {
    if (!o) { if (this.told) { this.told = ''; this.panel.classList.remove('on'); } return; } const L = G.mates, S = new Set(L.filter((m) => !o.who || m.who === o.who).map((m) => m.stance)), k = `${L.map((m) => m.who)}|${o.who}|${[...S]}`; if (k === this.told) return; this.told = k;
    const tip = h('p', '', T.click), who = (w: MateId | null, n: number) => { const b = h('button', `whom${w === o.who ? ' on' : ''}`, cap(String(n)), w ? h('span', 'pic1', face(w)) : h('span', 'pic1 both', glyph('folk')), h('span', '', w ? MATE_NAME[w] : T.all)); b.onclick = () => this.onWho(w); return b; };
    this.panel.replaceChildren(...(L.length > 1 ? [h('div', 'row1', who(null, 1), ...L.map((m, i) => who(m.who, i + 2)))] : []), h('div', 'row1', ...KEYS.map((s, i) => { const b = h('button', `stance${S.has(s) && S.size === 1 ? ' on' : ''}`, cap([TEXT.keys.q, TEXT.keys.e, TEXT.keys.r][i]!), glyph(STANCE_SIGN[s]), STANCE_TEXT[s][0]); b.onclick = () => this.onStance(s); b.onpointerenter = () => (tip.textContent = STANCE_TEXT[s][1]); b.onpointerleave = () => (tip.textContent = T.click); return b; })), tip); this.panel.classList.add('on');
  }
  /** over the field: what the pointer is on, who goes for whom, who keeps which place */
  draw(c: CanvasRenderingContext2D, G: Fight, at: (x: number, y: number, z: number) => readonly [number, number], k: number, time: number, o: Telling | null) {
    if (!G.mates.length) return; const sent = new Map<number, MateId[]>(); for (const m of G.mates) if (m.told) sent.set(m.told, [...(sent.get(m.told) ?? []), m.who]);
    for (const [id, W] of sent) { const f = G.foes.find((q) => q.id === id && q.alive); if (!f) continue; const [x, y] = at(f.x, height(f.x, f.z) + (f.def.elite ? 3.1 : 2.5), f.z), s = 27 * k; W.forEach((w, i) => badge(c, w, x + (i - (W.length - 1) / 2) * s * 1.18, y - s * 0.95 + Math.sin(time * 4) * 1.5 * k, s)); }
    if (o || this.shown > 0) for (const m of G.mates) if (m.stance === 'hold' && m.post) { c.globalAlpha = o ? 1 : clamp(this.shown); this.ring(c, m.post[0], m.post[1], 0.55, at, k); const [x, y] = at(m.post[0], height(m.post[0], m.post[1]) + 0.05, m.post[1]); badge(c, m.who, x, y, 25 * k); c.globalAlpha = 1; }
    if (o?.foe) this.ring(c, o.foe.x, o.foe.z, 0.85 + Math.sin(time * 9) * 0.04, at, k, true); else if (o) this.ring(c, o.at[0], o.at[2], 0.5, at, k); for (const m of G.mates) if (m.state === 'down') { const [x, y] = at(m.x, height(m.x, m.z) + 1.55, m.z), s = (34 + Math.sin(time * 6) * 2.5) * k; badge(c, m.who, clamp(x, s, innerWidth - s), clamp(y - s * 0.5, s, innerHeight - s), s, true); }
  }
  /** a ring on the ground, cut into four, white with a dark edge. Red ones belong to the enemy */
  private ring(c: CanvasRenderingContext2D, x: number, z: number, r: number, at: (x: number, y: number, z: number) => readonly [number, number], k: number, foe = false) { const y = height(x, z) + 0.06; c.lineCap = 'round'; for (const [w, col] of [[6.5, '#0a1428c0'], [3, foe ? '#ffffff' : '#ffe08a']] as const) { c.strokeStyle = col; c.lineWidth = w * k; for (let q = 0; q < 4; q++) { c.beginPath(); for (let i = 0; i <= 8; i++) { const a = (q + 0.14 + (i / 8) * 0.72) * (TAU / 4), p = at(x + Math.sin(a) * r, y, z + Math.cos(a) * r); if (i) c.lineTo(...p); else c.moveTo(...p); } c.stroke(); } } c.lineCap = 'butt'; }
}
