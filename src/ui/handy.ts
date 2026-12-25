/** What the hands are doing, on screen: strokes and their beat, the line in the water, and what is still working in you (food, candle, penny, the inn's meal). */
import { TONE } from '../content/items';
import { TEXT } from '../content/text';
import { DISH_TEXT, MAT_TEXT, NODE_TEXT, TOOL_TEXT, TRADE_TEXT, WORK_TEXT } from '../content/text/trades';
import { NOOK_TEXT, WILD_TEXT } from '../content/text/wild';
import { ANGLE, DISHES, MATS, OPEN, TOOL, WORK, type FishId, type NodeSpot, type TradeId } from '../content/trades';
import { CANDLE, SECRETS, stretch, type Nook } from '../content/wild';
import { land } from '../sim/field';
import type { Ev, Fight } from '../sim/fight';
import { clamp } from '../sim/math';
import { CLEARS, Wild, type Can } from '../sim/wild';
import { good, type Good } from './icons';
import { h } from './kit';
import { glyph, type Sign } from './signs';
import { larder } from './town';
import { clock } from './trades';

const L = WORK_TEXT.line;
/** what this place is worked with, and why it can't be done right now. Empty when it can */
const lack = (can: Can, t: TradeId | null, lvl: number) => (can === 'tool' && t ? WORK_TEXT.need(TOOL_TEXT[TOOL[t]]) : can === 'level' && t ? WORK_TEXT.level(TRADE_TEXT[t].name, lvl) : can === 'watched' ? WORK_TEXT.watched : can === 'empty' ? WORK_TEXT.empty : '');
/** the line by the F key for a vein, a tree, a font. ok = pressing it does something */
export function offerNode(n: NodeSpot, can: Can, G: Fight): { t: string; ok: boolean; pic: Good } { const t = Wild.trade(n), ok = can === 'yes', w = n.k === 'water'; return { t: ok ? (w ? `${NODE_TEXT.water}. ${L.left(G.wild.fishLeft(n))}` : NODE_TEXT[n.k]) : lack(can, t, w ? 1 : OPEN[MATS[n.k as FishId].grade]!), ok, pic: w ? 'rod' : (n.k as FishId) }; }
export function offerNook(n: Nook, can: Can): { t: string; ok: boolean } { const c = CLEARS[n.k], t: TradeId | null = n.k === 'sunk' ? 'fish' : c ? c[0] : null; return { t: can === 'yes' ? NOOK_TEXT[n.k] : lack(can, t, 1), ok: can === 'yes' }; }

export type Says = { chip: (t: string, pic: HTMLElement, time?: number, tone?: string) => void; toast: (t: string) => void; card: (o: { a: string; b: string; plate?: string; big?: boolean }) => void; hint: (h: [string, string]) => void };
export class Handy {
  /** left of the bar: what is working in you */ boons = h('div'); /** over the bar: strokes or the line */ work = h('div'); line = h('div'); private was = ''; private strokes = ''; private state = ''; private said = { t: '', left: 0, big: false }; private needle: HTMLElement; private zone: HTMLElement; private shore: HTMLElement; private word: HTMLElement; private ring: HTMLElement; private pips: HTMLElement; private told = new Set<string>();
  constructor(private say: Says) {
    this.boons.id = 'boons'; this.work.id = 'strokes'; this.line.id = 'line'; this.needle = h('i', 'needle'); this.zone = h('i', 'zone'); this.zone.style.left = `${ANGLE.green[0] * 100}%`; this.zone.style.width = `${(ANGLE.green[1] - ANGLE.green[0]) * 100}%`; this.shore = h('i', 'fishy'); this.word = h('p'); this.line.append(this.word, h('div', 'heat', this.zone, this.needle), h('div', 'way1', h('s'), this.shore)); this.ring = h('i', 'beat'); this.pips = h('div', 'blows'); this.work.append(this.pips, this.ring);
  }
  clear() { this.was = this.strokes = this.state = ''; this.said.left = 0; this.boons.replaceChildren(); this.work.classList.remove('on'); this.line.classList.remove('on'); }
  private tell(t: string, left = 1.5, big = false) { this.said = { t, left, big }; }
  event(e: Ev, G: Fight) {
    const S = this.say, W = WILD_TEXT; switch (e.t) {
      case 'stroke': if (!this.told.has(e.k) && G.craft.xp[e.k] < 12) { this.told.add(e.k); S.hint([TEXT.keys.use, TRADE_TEXT[e.k].how]); } break;
      case 'trade': S.card({ a: WORK_TEXT.up(TRADE_TEXT[e.trade].name, e.lvl), b: WORK_TEXT.upLine[e.trade][e.lvl - 1] || WORK_TEXT.more }); break;
      case 'line': if (e.s === 'early' || e.s === 'missed' || e.s === 'slip' || e.s === 'snap') this.tell(L[e.s]); else if (e.s === 'hook' || e.s === 'splash') this.said.left = 0; else if (e.s === 'land') { this.tell(e.fish === 'chest' ? L.chest : L.land(MAT_TEXT[e.fish!][0], WORK_TEXT.cm(e.mm!)) + (e.best ? `. ${L.best}` : ''), 2.4, true); } if (e.s === 'splash' && !this.told.has('fish') && G.craft.xp.fish < 12) { this.told.add('fish'); S.hint([TEXT.keys.use, TRADE_TEXT.fish.how]); } break;
      case 'ate': S.chip(`${DISH_TEXT[e.dish][0]}, ${clock(DISHES[e.dish].mins * 60)}`, good(`dish.${e.dish}`), 4, TONE[DISHES[e.dish].rare]); break;
      case 'goose': S.toast(e.s === 'run' ? W.goose : e.s === 'got' ? W.gooseGot : W.gooseAway); break;
      case 'tolled': S.toast(e.n ? W.wave(e.n, e.of) : W.tolled); break;
      case 'nook': this.nook(e, G); break;
    }
  }
  private nook(e: Extract<Ev, { t: 'nook' }>, G: Fight) {
    const S = this.say, W = WILD_TEXT; if (e.what.startsWith('draw')) { S.card({ a: W.drawing, b: W.drawn }); return; } switch (e.k) {
      case 'cock': if (e.what === 'nothing' || e.what === 'hen' || e.what === 'sleeper') S.toast(W[e.what]); break; case 'font': S.toast(W.font); break; case 'toll': S.toast(W.toll); break; case 'penny': S.toast(e.what === 'poor' ? W.poor : W.wish); break;
      case 'post': S.toast(e.what === 'all' ? W.five : W.candle[e.what as keyof typeof W.candle]); break;
      case 'doll': { const n = +e.what; const all = SECRETS[stretch(land.id)].dolls; S.chip(W.doll(n, all), good('doll'), 4.5); if (n >= all) S.card({ a: W.doll(n, all), b: W.dolls }); break; }
      case 'pet': S.toast(this.told.has(e.what) ? `${W.pets[e.what as 'dog']}.` : W.petted[e.what as 'dog']); this.told.add(e.what); break;
      case 'dig': case 'sunk': S.toast(W.hidden); break; case 'bramble': case 'boulder': case 'log': { const n = G.wild.nooks.find((q) => q.id === e.id); S.toast(n?.chest ? W.hidden : W.open); break; }
    }
  }
  update(dt: number, G: Fight) { this.lasting(G); this.beat(G); this.pull(dt, G); }
  /** what lasts, each with its time. Redrawn once a second at most */
  private lasting(G: Fight) {
    const C = G.craft, m = G.story.meal, k = `${C.dish?.id}${Math.ceil(C.dish?.secs ?? 0)}|${C.grace?.id}${Math.ceil(C.grace?.secs ?? 0)}|${C.wish}|${m}`; if (k === this.was) return; this.was = k; const one = (pic: Node, secs: number, full: number) => { const e = h('div', secs && secs < 20 ? 'late' : '', h('i', 'left1'), h('u', '', pic), secs ? h('span', '', clock(secs)) : null); e.style.setProperty('--run', `${full ? (secs / full) * 100 : 100}%`); return e; }, sign = (s: Sign) => glyph(s);
    const L: Node[] = []; if (C.dish) L.push(one(good(`dish.${C.dish.id}`), C.dish.secs, DISHES[C.dish.id].mins * 60)); if (C.grace) L.push(one(sign('candle'), C.grace.secs, CANDLE.mins * 60)); if (m) L.push(one(larder(m), 0, 0)); if (C.wish) L.push(one(sign('coin'), 0, 0)); this.boons.replaceChildren(...L);
  }
  /** a diamond for every stroke that is left, and a ring that closes just as the tool lands */
  private beat(G: Fight) {
    const j = G.wild.job, W = this.work; if (!j) { if (this.strokes) { this.strokes = ''; W.classList.remove('on'); } return; } const k = `${j.key}|${j.left}|${j.of}`; if (k !== this.strokes) { this.strokes = k; this.pips.replaceChildren(...Array.from({ length: j.of }, (_, i) => h('a', i < j.of - j.left ? 'f' : i === j.of - j.left ? 'now' : ''))); W.classList.add('on'); }
    const at = WORK[j.k].at, t = (at - G.hero.mt) / at, i = Math.min(j.of - 1, j.of - j.left), on = t > -0.12 && t < 0.92 && j.left > 0; this.ring.style.opacity = on ? String(clamp(1.05 - Math.max(0, t))) : '0'; if (on) this.ring.style.transform = `translate(${(i - (j.of - 1) / 2) * 2.6}rem, 0) rotate(45deg) scale(${(1 + Math.max(0, t) * 2.1).toFixed(3)})`; this.ring.classList.toggle('hit', j.hit > 0); this.ring.classList.toggle('miss', j.hit < 0);
  }
  /** how hard the line is pulled, how near the fish is, and one line that says what to do */
  private pull(dt: number, G: Fight) {
    const l = G.wild.line, E = this.line; if (this.said.left > 0) this.said.left -= dt; const note = this.said.left > 0; if (!l && !note) { if (this.state) { this.state = ''; E.classList.remove('on', 'fight'); } return; } const s = l?.s ?? 'over', run = !!l && l.run > 0, over = !!l && l.pull > ANGLE.green[1], t = note ? this.said.t : s === 'fight' ? (run || over ? L.let : L.hold) : s === 'bite' ? L.hook : s === 'cast' || s === 'over' || s === 'show' ? '' : L.wait, k = `${s}|${run}|${over}|${t}|${note && this.said.big}`;
    if (k !== this.state) { const was = this.state.split('|')[0]; this.state = k; this.word.textContent = t; E.classList.toggle('on', !!t || s === 'fight'); E.classList.toggle('fight', s === 'fight'); E.classList.toggle('now', s === 'bite' || (s === 'fight' && (run || over))); E.classList.toggle('big', note && this.said.big); if (s === 'fight' && was !== 'fight') { const f = l!.fish; this.shore.replaceChildren(good(f === 'chest' ? 'rod' : G.craft.known.has(f) ? f : 'gudgeon')); this.shore.classList.toggle('dark', f === 'chest' || !G.craft.known.has(f)); } }
    if (l && s === 'fight') { this.needle.style.transform = `translateX(${(l.pull * 100).toFixed(1)}%)`; this.shore.style.transform = `translateX(${((1 - l.near) * 100).toFixed(1)}%)`; E.classList.toggle('good', l.pull > ANGLE.green[0] && l.pull < ANGLE.green[1]); }
  }
}
