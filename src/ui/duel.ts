/** The screen over a duel: your people in the upper left, who acts next at the top, what you can do beside whoever has the turn, what the officer is about to do beside him, and the rings that close in on a blow. The rules are in sim/duel.ts, the picture under it is app/bout.ts */
import * as THREE from 'three/webgpu';
import type { V } from '../anim/v3';
import type { Bout } from '../app/bout';
import type { Settings } from '../app/settings';
import type { Label } from '../app/show';
import { ARM_DUEL, DUEL, EFFECTS, HUNT, SKILL_DUEL, type Effect, type Kind, type Skill } from '../content/duel';
import type { Cls } from '../content/look';
import { CMD, DUEL_TEXT as T, EFFECT_TEXT, KIND_TEXT, NO, OFFICER, skillLine, skillName } from '../content/text/duel';
import { MATE_NAME } from '../content/text/mates';
import type { Blow } from '../sim/arts';
import type { Foe } from '../sim/bodies';
import type { Beat, Cmd, Duel, DuelEv, Fighter } from '../sim/duel';
import { clamp, TAU } from '../sim/math';
import { sky, tile, type TileName } from './art';
import { stall } from './cut';
import { cap, h, voice } from './kit';
import { TRICK_SIGN } from './knacks';
import { numbers } from './numbers';
import { face } from './party';
import { glyph, type Sign } from './signs';

export const KIND_SIGN: Record<Kind, Sign> = { slash: 'sword', pierce: 'arrow', blunt: 'hammer', fire: 'flame', frost: 'frost', light: 'sun' };
const FX_SIGN: Record<Effect, Sign> = { guard: 'shield', wall: 'wall', dare: 'horn', oath: 'scroll', last: 'heart', blood: 'drop', feint: 'wind', sure: 'star', round: 'ring', vow: 'candle', harvest: 'ear', quiver: 'quiver', dodge: 'wind', cross: 'cross', tied: 'chain', flower: 'sun', banner: 'banner', apron: 'shield', choir: 'notes', gate: 'gate', straw: 'man', wire: 'snare', trophy: 'skull', rain: 'arrow', lime: 'flame', open: 'crack', nail: 'nailed', hawk: 'hawk', jar: 'crack', drowsy: 'moon', weak: 'feather', loop: 'snare', seat: 'up' };
/** what a key does, or a click on its label */
type Item = { code: string; key: string; stone: number; name: string; note?: string; cmd: Cmd | null; /** whom it can be for, when that is one of yours */ pick?: { on: (f: Fighter) => Cmd; list: Fighter[] }; cost: number; all?: boolean; no: string; col: 0 | 1 };
type Plate = { e: HTMLElement; x: number; y: number; k: string; hp: number; lag: number };
type Card = { e: HTMLElement; k: string; hp: number; lag: number };
/** faces in foes.avif, from left to right */
const FOES = ['reeve', 'harvester', 'huntmaster', 'hound'];
const q = (e: HTMLElement, s: string) => e.querySelector(s) as HTMLElement;

export class DuelHud {
  root = h('div'); private crew = h('div', 'crew'); private turns = h('div', 'turns'); private pool = h('div', 'pool'); private fan = h('div', 'fan'); private know = h('div', 'know'); private mean = h('div', 'mean'); private says = h('p', 'says'); private big = h('div', 'act1'); private tip = h('div', 'tip1'); private pass = h('div', 'pass'); private mine = h('i', 'mine'); /** over the one he has picked out */ private eyed = h('i', 'eyed', glyph('eye')); private cv = document.createElement('canvas'); private cx = this.cv.getContext('2d')!;
  private b: Bout | null = null; private cards = new Map<number, Card>(); private plates = new Map<number, Plate>(); private line = new Map<string, HTMLElement>(); private v = new THREE.Vector3(); private time = 0;
  /** what the pointer is on, and whom you are choosing somebody for */ private items: Item[] = []; private hot: Item | null = null; private asking: Item | null = null; private at = 0; private k = { fan: '', turns: '', pool: '', mean: '' }; private told: { t: number } = { t: 0 }; private bigT = 0; private tips: [string, string][] = []; private tipT = 0; private words: { t: number; text: string; x: number; y: number; tone: string; size: number }[] = []; private space = -1; private lastCmd: Cmd | null = null; private seen = new Set<number>();
  /** your own portrait and name, how things on the ground are found again, and what the player has been told before */
  you = { pic: '', name: T.you, cls: 'warden' as Cls }; heard: (k: string) => boolean = () => true; again = false; frozen = false;
  constructor(private set: Settings) {
    this.root.id = 'duel'; this.root.append(this.cv, this.crew, this.turns, this.mean, this.mine, this.eyed, this.fan, this.know, this.pool, this.says, this.big, this.tip, this.pass); document.body.append(this.root); this.size();
    this.fan.addEventListener('pointerover', (e) => { const n = (e.target as HTMLElement).closest<HTMLElement>('.do')?.dataset.n; this.point(n === undefined ? null : this.items[+n] ?? null); }); this.fan.addEventListener('pointerleave', () => this.point(null));
    addEventListener('pointerdown', (e) => this.click(e)); addEventListener('keyup', (e) => { if (e.code === 'Space') this.space = -1; }); addEventListener('blur', () => (this.space = -1));
  }
  get on() { return !!this.b; }
  private get d(): Duel { return this.b!.d; }
  size() { const d = Math.min(devicePixelRatio, 2); this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; this.cx.setTransform(d, 0, 0, d, 0, 0); }
  start(b: Bout) {
    this.b = b; b.tell = (e) => this.hear(e); this.cards.clear(); this.plates.clear(); this.line.clear(); this.turns.replaceChildren(h('i', 'brace l'), h('div', 'way2'), h('i', 'brace r')); this.k = { fan: '', turns: '', pool: '', mean: '' }; this.items = []; this.hot = this.asking = null; this.words = []; this.tips = []; this.tipT = this.bigT = this.told.t = 0; this.space = -1; this.seen.clear(); this.time = 0; this.at = b.d.boss.id;
    this.root.querySelectorAll('.foe1').forEach((e) => e.remove()); for (const e of [this.says, this.big, this.tip, this.pass, this.fan, this.know, this.mean]) e.classList.remove('on'); const L = b.d.us, tall = 26 + L.length * 96; const post = h('div', 'post'); post.innerHTML = stall(tall); this.crew.replaceChildren(post, ...L.map((f) => this.ally(f)), h('div', 'all2')); this.root.style.setProperty('--n', String(L.length));
    this.pool.replaceChildren(h('b', '', T.resolve), h('div', 'gems', ...Array.from({ length: DUEL.resolve.most }, () => h('i')))); this.pass.replaceChildren(cap('Space'), h('span', '', T.skip), h('i')); this.root.classList.add('on'); this.root.classList.toggle('early', b.d.mode === 'scene'); if (b.d.mode !== 'scene' || b.d.waits) this.root.classList.toggle('early', b.d.waits); if (b.d.mode === 'act') this.phase(0);
  }
  stop() { if (this.b) this.b.tell = () => {}; this.b = null; this.root.classList.remove('on'); this.cx.clearRect(0, 0, innerWidth, innerHeight); }

  // ------------------------------------------------------------------ faces
  name(f: Fighter) { return f.who === 'you' ? this.you.name : f.who === 'boss' ? this.O.name : f.who === 'hand' ? this.O.help : MATE_NAME[f.who]; }
  /** his words */ private get O() { return OFFICER[this.d.him.id]; }
  private foe(who: string): HTMLElement { const e = h('i', 'face1'); e.style.backgroundImage = sky('foes'); e.style.backgroundSize = `${FOES.length * 100}% 100%`; e.style.backgroundPositionX = `${(FOES.indexOf(who) / (FOES.length - 1)) * 100}%`; return e; }
  /** somebody who fights for him, no matter who */
  helper(): HTMLElement { return this.foe(this.d.him.id === 'huntmaster' ? 'hound' : 'harvester'); }
  mug(f: Fighter): HTMLElement { if (f.who === 'you') { const e = h('i', 'face1 you'); e.style.backgroundImage = this.you.pic ? `url(${this.you.pic})` : sky(`crest_${this.you.cls}`); return e; } return f.who === 'hand' ? this.helper() : f.who === 'boss' ? this.foe((f.b as Foe).kind) : face(f.who); }
  private fx(e: Effect, n = 0) { const b = h('span', `fx ${EFFECTS[e][1] ? '' : 'bad'}`, glyph(FX_SIGN[e] ?? 'star'), n > 1 && h('small', '', String(n))); b.title = EFFECT_TEXT[e]; return b; }
  private ally(f: Fighter): HTMLElement { const e = h('div', 'ally', h('div', 'pic2', this.mug(f), h('s'), glyph('skull'), h('em', '', glyph('eye'))), h('div', 'bits2', h('strong', '', this.name(f)), h('div', 'bar2', h('i', 'lag'), h('i', 'life'), h('span')), h('div', 'fx2'))); this.cards.set(f.id, { e, k: '', hp: 1, lag: 1 }); return e; }
  private party(dt: number) {
    const d = this.d, aim = this.aimed(); for (const f of d.us) {
      const c = this.cards.get(f.id)!, p = clamp(f.b.hp / f.b.max); if (p < c.hp - 0.004) { c.e.classList.remove('hit'); void c.e.offsetWidth; c.e.classList.add('hit'); } c.hp = p; c.lag = p < c.lag ? Math.max(p, c.lag - dt * 0.4) : p; c.e.style.setProperty('--hp', p.toFixed(3)); c.e.style.setProperty('--lag', c.lag.toFixed(3));
      const k = `${Math.ceil(f.b.hp)}|${f.out}|${f.row}|${f.flowers}|${[...f.on].map(([e, o]) => e + o.n)}|${d.actor === f && d.mode !== 'over'}|${aim.includes(f)}|${d.mark === f}`; if (k === c.k) continue; c.k = k;
      c.e.className = `ally${f.out ? ' out' : p < 0.3 ? ' low' : ''}${d.actor === f ? ' now' : ''}${aim.includes(f) ? ' aimed' : ''}${f.row ? ' rear' : ''}${d.mark === f && !f.out ? ' marked' : ''}`; q(c.e, '.bar2 span').textContent = `${Math.max(0, Math.ceil(f.b.hp))} / ${Math.round(f.b.max)}`;
      const flowers = f.flowers ? [Object.assign(h('span', 'buds', ...Array.from({ length: 3 }, (_, i) => { const s = h('i', i < f.flowers ? 'f' : ''); s.append(glyph('sun')); return s; })), { title: EFFECT_TEXT.flower })] : []; q(c.e, '.fx2').replaceChildren(...(f.row ? [h('em', '', T.rows[1])] : []), ...flowers, ...[...f.on].filter(([e]) => e !== 'flower').map(([e, o]) => this.fx(e, EFFECTS[e][0] === 'one' && e !== 'round' ? 0 : o.n)));
    }
    const all = q(this.crew, '.all2'), k = [...d.party].map(([e, o]) => e + o.n).join(); if (all.dataset.k !== k) { all.dataset.k = k; all.replaceChildren(...[...d.party].map(([e, o]) => this.fx(e, EFFECTS[e][0] === 'one' ? 0 : o.n))); }
  }
  /** whoever his next move would reach */
  private aimed(): Fighter[] { const d = this.d, m = d.him.moves[d.him.intent.move]; return d.mode === 'choose' && m && !d.broken ? d.reach(m.on, d.him.whom) : []; }

  // ------------------------------------------------------------------ who acts next
  private order() {
    const d = this.d, n = 8, c = this.hot?.cmd ?? (this.hot?.pick ? this.hot.pick.on(this.hot.pick.list[0]!) : null), k = `${d.mode === 'choose'}|${d.turns}|${d.actor?.id}|${c && JSON.stringify(c)}|${d.everybody.map((f) => +f.up + Math.round(f.wait)).join()}|${d.broken}`; if (k === this.k.turns || d.mode === 'over' || d.waits) return; this.k.turns = k;
    const L = d.order(n, d.mode === 'choose' ? c : null), way = q(this.turns, '.way2'), used = new Set<string>(), times = new Map<number, number>(); L.forEach((o, i) => { const t = times.get(o.f.id) ?? 0; times.set(o.f.id, t + 1); const id = `${o.f.id}:${t}`; used.add(id); let e = this.line.get(id); if (!e) { e = h('div', `one1 ${o.f.us ? 'ours' : 'his'}`, this.mug(o.f), glyph('skull')); e.style.setProperty('--i', String(Math.max(i, 1) + 0.6)); way.append(e); this.line.set(id, e); void e.offsetWidth; } e.style.setProperty('--i', String(i)); e.classList.toggle('now', i === 0); e.classList.toggle('mynext', o.soon && i > 0 && !!c); e.classList.toggle('floor', o.f === d.boss && d.broken); });
    for (const [id, e] of this.line) if (!used.has(id)) { e.classList.add('gone'); this.line.delete(id); setTimeout(() => e.remove(), 260); }
  }
  /** everybody's Resolve. What the thing under the pointer would cost or bring is marked */
  private stones() { const d = this.d, i = this.hot, n = d.resolve, pay = i && i.no !== NO.resolve ? i.cost : 0, get = i?.cmd && ['strike', 'cut', 'guard'].includes(i.cmd.k) ? 1 + (i.cmd.k === 'strike' && d.actor?.has('harvest') ? 1 : 0) : 0, k = `${n}|${pay}|${get}`; if (k === this.k.pool) return; const was = +this.k.pool.split('|')[0]!; this.k.pool = k; [...q(this.pool, '.gems').children].forEach((e, j) => { e.className = j < n - pay ? 'f' : j < n ? 'f pay' : j < n + get ? 'get' : ''; if (j >= was && j < n) e.classList.add('new'); }); }

  // ------------------------------------------------------------------ what you can do
  private build(f: Fighter): Item[] {
    const d = this.d, L: Item[] = [], say = (c: Cmd) => { const w = d.may(f, c); return w === 'yes' ? '' : NO[w]; }, to = d.by(this.at)?.up ? this.at : (this.at = d.boss.id), friend = (code: string, key: string, stone: number, name: string, on: (o: Fighter) => Cmd, col: 0 | 1, cost = 0, note?: string): Item => { const can = d.us.filter((o) => d.may(f, on(o)) === 'yes'), no = can.length ? '' : say(on(f)) || NO.nobody; return can.length === 1 && !(d.us.length > 1 && cost) ? { code, key, stone, name, note, cmd: on(can[0]!), cost, no: '', col } : { code, key, stone, name, note, cmd: null, pick: { on, list: can }, cost, no, col }; };
    L.push({ code: 'Digit1', key: '1', stone: 0, name: CMD.strike[0], cmd: { k: 'strike', at: to }, cost: 0, no: '', col: 0 });
    f.skills.forEach((s, i) => { const S = SKILL_DUEL[s], code = ['KeyQ', 'KeyE', 'KeyR'][i]!, cost = d.cost(f, s), key = 'QER'[i]!; if (S.at === 'friend') { L.push(friend(code, key, 1, skillName(s), (o) => ({ k: 'skill', id: s, at: o.id }), 0, cost)); return; } const c: Cmd = { k: 'skill', id: s, ...(S.at === 'foe' ? { at: to } : {}) }; L.push({ code, key, stone: 1, name: skillName(s), cmd: c, cost, all: !!S.spend, no: say(c), col: 0 }); });
    if (d.sheaves.length) L.push({ code: 'Digit5', key: '5', stone: 0, name: CMD.cut[0], cmd: { k: 'cut' }, cost: 0, no: '', col: 0 });
    L.push({ code: 'Digit2', key: '2', stone: 2, name: CMD.guard[0], cmd: { k: 'guard' }, cost: 0, no: '', col: 1 }, friend('Digit3', '3', 3, CMD.flask[0], (o) => ({ k: 'flask', at: o.id }), 1, 0, T.flasks(d.flasks))); L.push({ code: 'Digit4', key: '4', stone: 4, name: f.row ? CMD.up[0] : CMD.back[0], cmd: { k: 'row' }, cost: 0, no: say({ k: 'row' }), col: 1 });
    if (d.mark && d.mark !== f && d.us.length > 1) L.push({ code: 'Digit5', key: '5', stone: 0, name: CMD.mark('')[0]!, cmd: { k: 'mark' }, cost: 0, no: say({ k: 'mark' }), col: 1 }); if (d.may(f, { k: 'horn' }) === 'yes') L.push({ code: 'Digit6', key: '6', stone: 3, name: CMD.horn[0], cmd: { k: 'horn' }, cost: 0, no: '', col: 1 });
    const lost = d.us.filter((o) => o !== f && (o.out || o.has('tied'))); if (lost.length === 1) { const o = lost[0]!, you = o.who === 'you', w = o.out ? (you ? CMD.helpYou(d.rising(o)) : CMD.help(this.name(o), d.rising(o))) : you ? CMD.freeYou : CMD.free(this.name(o)); L.push({ code: 'KeyF', key: 'F', stone: 0, name: w[0]!, cmd: { k: 'help', at: o.id }, cost: 0, no: '', col: 1 }); } else if (lost.length) L.push({ ...friend('KeyF', 'F', 0, CMD.help('')[0]!.replace('  ', ' '), (o) => ({ k: 'help', at: o.id }), 1), name: T.helpAll }); return L;
  }
  private commands() {
    const d = this.d, f = d.actor, on = d.mode === 'choose' && !!f && !this.frozen; const k = on ? `${f!.id}|${d.turns}|${d.resolve}|${this.at}|${d.sheaves.length > 0}|${d.flasks}|${this.asking?.code ?? ''}|${d.mark?.id ?? 0}|${d.blown}|${d.us.map((o) => `${o.out}${o.has('tied')}`)}` : ''; if (k === this.k.fan) return; const had = !!this.k.fan; this.k.fan = k; if (!on) { this.fan.classList.remove('on'); this.asking = null; this.point(null); this.root.classList.remove('choosing'); return; }
    this.root.classList.add('choosing'); if (this.asking) { const a = this.asking, p = a.pick!; this.items = p.list.map((o, i) => ({ code: `Digit${i + 1}`, key: String(i + 1), stone: 1, name: this.name(o), note: `${Math.ceil(o.b.hp)} / ${Math.round(o.b.max)}`, cmd: p.on(o), cost: a.cost, no: '', col: 0 })); } else this.items = this.build(f!);
    const row = [0, 0], head = h('div', 'whose', this.asking ? h('strong', '', T.who) : h('strong', '', f!.who === 'you' ? T.yourTurn : T.turn(this.name(f!)))), kids = this.items.map((i, n) => { const e = h('button', `do${i.no ? ' no' : ''}`, h('i', `eye s${i.stone}`, h('b', '', i.key)), h('span', '', i.name, i.note && h('small', '', i.note), i.cost > 0 && h('u', '', ...(i.all ? [h('em', '', T.allShort)] : Array.from({ length: i.cost }, () => h('i')))))) as HTMLButtonElement; e.type = 'button'; e.dataset.n = String(n); e.style.setProperty('--i', String(row[i.col]!++)); e.style.setProperty('--c', String(i.col)); return e; });
    this.fan.replaceChildren(head, ...kids, ...(this.asking ? [h('button', 'do back', h('i', 'eye s4', h('b', '', 'Esc')), h('span', '', T.back))] : [])); const back = this.fan.querySelector<HTMLElement>('.back'); if (back) { back.style.setProperty('--i', String(row[0])); back.style.setProperty('--c', '0'); } /* the second column makes room for the longest name in the first */ this.fan.style.setProperty('--col', `max(31.4rem, ${Math.max(0, ...kids.filter((_, n) => !this.items[n]!.col).map((e) => e.offsetWidth)) + 6}px)`); this.fan.classList.toggle('still', had); this.fan.classList.toggle('tall', Math.max(row[0]!, row[1]!) > 4); this.fan.classList.add('on'); this.point(null); const under = this.fan.querySelector<HTMLElement>('.do:hover'); if (under?.dataset.n) this.point(this.items[+under.dataset.n] ?? null);
  }
  /** the pointer is on a command: what it is, what it costs, and where your next turn would be */
  private point(i: Item | null) {
    if (i === this.hot) return; this.hot = i; this.know.classList.toggle('on', !!i && !this.asking); if (!i) return; voice.play('tick', 0.16, 1.2); const d = this.d, f = d.actor; if (!f || this.asking) return; const c = i.cmd ?? i.pick!.on(i.pick!.list[0] ?? f), s = c.k === 'skill' ? c.id : null, kind = c.k === 'strike' || c.k === 'cut' ? ARM_DUEL[f.arm!].kind : s ? SKILL_DUEL[s].kind ?? null : null, weak = kind && d.him.weak.includes(kind), A = ARM_DUEL[f.arm!], straw = kind && d.him.takes(kind, { reach: s ? !HUNT.short.has(s) : !!A.far } as Blow) < 1;
    const far = A.far || A.long, text = s ? skillLine(s, d.him.id) : c.k === 'mark' ? (d.mark!.who === 'you' ? CMD.markYou[1] : CMD.mark(this.name(d.mark!))[1]!) : c.k === 'row' ? (f.row ? CMD.up : far ? CMD.backFar : CMD.back)[1] : c.k === 'help' ? (() => { const o = d.by(c.at)!, you = o.who === 'you'; return (o.out ? (you ? CMD.helpYou(d.rising(o)) : CMD.help(this.name(o), d.rising(o))) : you ? CMD.freeYou : CMD.free(this.name(o)))[1]!; })() : CMD[c.k as 'strike' | 'cut' | 'guard' | 'flask' | 'horn'][1];
    this.know.replaceChildren(h('header', '', this.sign(f, c), h('div', '', h('strong', '', i.name), h('span', 'cost', i.all ? T.all : i.cost ? T.cost(i.cost) : T.free))), h('p', '', text), ...(kind ? [h('div', `kind ${kind}${weak ? ' weak' : ''}`, glyph(KIND_SIGN[kind]), h('span', '', KIND_TEXT[kind]), weak ? h('b', '', T.weakNow) : straw ? h('em', '', d.him.id === 'reeve' ? T.straw : T.high) : null)] : []), ...(i.no ? [h('p', 'warn', i.no)] : []));
  }
  /** the picture of what somebody does: painted for you, a sign for the others */
  private sign(f: Fighter, c: Cmd): HTMLElement { const p = h('div', 'pic3'), t: TileName | null = f.who !== 'you' ? null : c.k === 'skill' ? (c.id as TileName) : c.k === 'strike' || c.k === 'cut' ? `light.${f.arm!}` : c.k === 'flask' ? 'flask' : null; if (t) { const u = h('u'); u.setAttribute('style', tile(this.you.cls, t)); p.append(u); } else p.append(glyph(c.k === 'skill' ? TRICK_SIGN[c.id as keyof typeof TRICK_SIGN] ?? 'star' : ({ strike: KIND_SIGN[ARM_DUEL[f.arm!].kind], cut: 'sheaf', guard: 'shield', flask: 'glass', row: f.row ? 'up' : 'back', help: 'plus', mark: 'eye', horn: 'horn' } as Record<string, Sign>)[c.k]!)); return p; }
  private take(i: Item) { const d = this.d; if (!d.ready) return; if (i.no) { voice.play('denied', 0.4); const e = this.fan.querySelectorAll<HTMLElement>('.do')[this.items.indexOf(i)]; if (e) { e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); } this.point(i); return; } if (!i.cmd) { this.asking = i; voice.play('press', 0.3); return; } if (d.give(i.cmd)) { voice.play('press', 0.35); this.lastCmd = i.cmd; this.asking = null; } }
  /** true = that key was meant for the duel */
  key(c: string, again: boolean): boolean {
    if (!this.b) return false; const d = this.d; if (c === 'Space') { if (again) return true; this.space = 0; if (d.mode !== 'choose') d.press('guard'); return true; } if (again) return true; if (this.asking && (c === 'Escape' || c === 'Backspace')) { this.asking = null; voice.play('press', 0.25); return true; } if (c === 'Escape') return false; if (d.mode !== 'choose') return true;
    if (c === 'KeyA' || c === 'KeyD' || c === 'ArrowLeft' || c === 'ArrowRight' || c === 'Tab') { const L = d.foes.sort((a, b) => this.px(a) - this.px(b)), n = L.findIndex((f) => f.id === this.at), to = L[(n + (c === 'KeyA' || c === 'ArrowLeft' ? -1 : 1) + L.length) % L.length]!; if (to.id !== this.at) { this.at = to.id; voice.play('tick', 0.35); } return true; } const i = this.items.find((o) => o.code === c); if (i) this.take(i); return true;
  }
  private click(e: PointerEvent) {
    if (!this.b || this.frozen || !this.root.classList.contains('on')) return; const d = this.d; if (d.mode !== 'choose') { if (e.button === 0) d.press('hit'); else if (e.button === 2) d.press('parry'); return; } const b = (e.target as HTMLElement).closest?.<HTMLElement>('#duel .do'); if (e.button === 2) { if (this.asking) { this.asking = null; voice.play('press', 0.25); } return; } if (e.button !== 0) return; if (b) { if (b.classList.contains('back')) { this.asking = null; voice.play('press', 0.25); } else this.take(this.items[+b.dataset.n!]!); return; }
    const f = this.under(e.clientX, e.clientY); if (f && f.id !== this.at) { this.at = f.id; voice.play('tick', 0.35); }
  }
  /** the enemy at this place in the picture */
  private under(x: number, y: number): Fighter | null { let best: Fighter | null = null, bs = 1; for (const f of this.d.foes) { const [ax, ay] = this.to(this.b!.crown(f)), [bx, by] = this.to(this.b!.spot(f, 0.1)), tall = Math.abs(by - ay), s = Math.max(Math.abs(x - (ax + bx) / 2) / (tall * 0.42), Math.abs(y - (ay + by) / 2) / (tall * 0.56)); if (s < bs) { bs = s; best = f; } } return best; }

  // ------------------------------------------------------------------ over the picture
  private to(p: V): [number, number] { this.v.set(p[0], p[1], p[2]).project(this.b!.w.st.cam); return [(this.v.x * 0.5 + 0.5) * innerWidth, (0.5 - this.v.y * 0.5) * innerHeight]; }
  private px(f: Fighter) { return this.to(this.b!.spot(f))[0]; }
  private foes(dt: number, rem: number) {
    const d = this.d, B = this.b!, have = new Set<number>(), quiet = d.mode === 'scene' || d.mode === 'over' || B.close;
    for (const f of d.foes) {
      have.add(f.id); const boss = f === d.boss; let p = this.plates.get(f.id); if (!p) { const e = h('div', `foe1${boss ? ' boss' : ''}`, h('strong', '', this.name(f)), h('div', 'gauge', h('i', 'lag'), h('i', 'life'), ...(boss ? d.him.at.map((x) => { const t = h('u'); t.style.setProperty('--x', String(x)); return t; }) : [])), boss && h('div', 'wear', h('i')), h('div', 'under2'), h('i', 'chev')); this.root.insertBefore(e, this.mean); this.plates.set(f.id, (p = { e, x: 0, y: 0, k: '', hp: 1, lag: 1 })); }
      const [x0, y0] = this.to(B.crown(f)), W = innerWidth, H = innerHeight, x = clamp(x0, W * 0.24, W * 0.76), y = clamp(y0 - (boss ? 4.6 : 4.2) * rem, (boss ? 22.6 : 16) * rem, H * 0.62), k = p.k ? 1 - Math.exp(-(d.mode === 'choose' ? 14 : 7) * dt) : 1; p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.e.style.translate = `calc(${p.x.toFixed(1)}px - 50%) calc(${p.y.toFixed(1)}px - 100%)`;
      const s = clamp(f.b.hp / f.b.max); if (s < p.hp - 1e-4) { p.e.classList.remove('hit'); void p.e.offsetWidth; p.e.classList.add('hit'); } p.hp = s; p.lag = s < p.lag ? Math.max(s, p.lag - dt * 0.25) : s; p.e.style.setProperty('--hp', s.toFixed(4)); p.e.style.setProperty('--lag', p.lag.toFixed(4)); if (boss) p.e.style.setProperty('--wear', (d.broken ? 0 : clamp(d.bar / DUEL.brk.bar)).toFixed(3));
      const pick = d.mode === 'choose' && this.at === f.id, away = !boss && (x0 < 0 || x0 > W || this.v.z > 1), key = `${pick}|${quiet || away}|${d.broken}|${d.load}|${d.him.phase}|${d.him.tally?.join()}|${[...f.on].map(([e, o]) => e + o.n)}`; if (key === p.k) continue; p.k = key; p.e.className = `foe1${boss ? ' boss' : ''}${pick ? ' pick' : ''}${quiet || away ? ' quiet' : ''}${boss && d.broken ? ' broken' : ''}`;
      q(p.e, '.under2').replaceChildren(...(boss ? [h('span', 'weakto', h('small', '', T.weakAt), ...d.him.weak.map((w) => { const g = h('i', w, glyph(KIND_SIGN[w])); g.title = KIND_TEXT[w]; return g; })), ...(d.load ? [h('span', 'sheaves', ...Array.from({ length: d.load }, () => glyph('sheaf')))] : []), ...(d.him.tally ? [this.tally(...d.him.tally)] : []), ...(d.broken ? [h('b', 'broke', T.broken)] : [])] : []), ...[...f.on].map(([e, o]) => this.fx(e, EFFECTS[e][0] === 'one' ? 0 : o.n)));
    }
    for (const [id, p] of this.plates) if (!have.has(id)) { p.e.classList.add('gone'); this.plates.delete(id); setTimeout(() => p.e.remove(), 700); }
    // what he is about to do stands next to him
    const p = this.plates.get(d.boss.id)!, on = d.mode === 'choose'; this.mean.classList.toggle('on', on); this.mean.style.translate = `calc(${(p.x + 17.5 * rem).toFixed(1)}px) max(1.6rem, calc(${p.y.toFixed(1)}px - 100%))`; if (on) this.next();
    const a = d.actor, my = on && a?.us; this.mine.classList.toggle('on', !!my); if (my) { const [x, y] = this.to(B.crown(a!)); this.mine.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${(y + (Math.sin(this.time * 3.4) * 0.3 - (d.mark === a ? 4.6 : 0)) * rem).toFixed(1)}px - 100%)`; }
    const M = d.mark, at2 = M?.up && !quiet && !d.broken ? this.to(B.crown(M)) : null, eyed = !!at2 && this.v.z < 1 && at2[0] > 0 && at2[0] < innerWidth; this.eyed.classList.toggle('on', eyed); if (eyed) { const [x, y] = at2!; this.eyed.style.translate = `calc(${clamp(x, 3 * rem, innerWidth - 3 * rem).toFixed(1)}px - 50%) calc(${Math.max(y, 6 * rem).toFixed(1)}px - 100%)`; }
  }
  /** four strokes and one across, as often as he has counted to five, and how often he has been put off it */
  private tally(n: number, lost: number) { const e = h('span', 'tally1', ...Array.from({ length: 4 }, (_, g) => h('span', '', ...Array.from({ length: 5 }, (_, i) => h('i', g * 5 + i < n ? 'f' : '')))), h('small', '', ...Array.from({ length: HUNT.lose }, (_, i) => h('u', i < lost ? 'f' : '')))); e.title = `${T.count(n)}. ${T.lost(lost)}.`; return e; }
  private next() {
    const d = this.d, I = d.him.intent, m = d.him.moves[I.move]!, L = this.aimed(), w = L.map((f) => Math.round(d.him.threat(f))), k = `${I.move}|${L.map((f) => f.id)}|${w}|${d.load}|${d.broken}|${d.before.book ? d.him.ahead(2) : ''}`; if (k === this.k.mean) return; this.k.mean = k; if (d.broken) { this.mean.replaceChildren(h('small', '', T.next), h('strong', '', T.getsUp)); this.mean.classList.remove('sign'); return; }
    const [name, line] = this.O.moves[I.move]!, hard = L.map((f, i) => w[i]! * (d.behind(f) && !m.sign ? DUEL.back.taken : 1)), dead = L.some((f, i) => hard[i]! >= f.b.hp); this.mean.classList.toggle('sign', !!m.sign);
    this.mean.replaceChildren(h('small', '', T.next), h('strong', '', name), ...(L.length ? [h('div', 'to1', ...L.map((f, i) => h('span', hard[i]! >= f.b.hp ? 'kill' : '', this.mug(f), hard[i]! > 0 && h('b', '', String(Math.round(hard[i]!))))), dead && h('em', '', T.deadly))] : []), h('p', '', line), ...(d.before.book ? [h('div', 'then1', h('small', '', T.then), ...d.him.ahead(2).map((m) => h('span', '', this.O.moves[m]![0])))] : []));
  }

  // ------------------------------------------------------------------ what happens
  private hear(e: DuelEv) {
    const d = this.d; switch (e.t) {
      case 'cmd': this.lastCmd = e.cmd; if (e.cmd.k !== 'guard' && e.cmd.k !== 'row' && e.cmd.k !== 'flask' && e.cmd.k !== 'help' && e.cmd.k !== 'mark' && e.cmd.k !== 'horn') this.hint('ours'); break;
      case 'turn': if (d.by(e.id)?.us && d.mode === 'choose') { this.hint('choose'); if (d.us.some((f) => f.out)) this.hint('down'); } break;
      case 'act': { const m = d.him.moves[e.move]; if (m?.dmg.length) this.hint(m.sign ? 'sign' : 'his'); break; }
      case 'sheaf': if (e.how === 'stand') this.hint('sheaf'); break; case 'flower': if (e.n) this.hint('flower'); break; case 'hand': if (e.what === 'come') this.hint(d.him.id === 'huntmaster' ? 'hounds' : 'hands'); break; case 'mark': if (e.id && d.turns > 1) this.hint('mark'); break; case 'seat': if (e.how === 'up') this.hint('seat'); break; case 'count': if (e.n) this.hint('count'); break; case 'lost': if (e.n) this.words.push({ t: 0, text: T.muddled, ...this.xy(d.boss, 1.5), tone: '#8fe6ff', size: 1.15 }); break; case 'named': if (d.turns > 1) this.hint('named'); break;
      case 'press': this.word(e.beat, e.q === 'plain' ? '' : { perfect: T.perfect, good: T.good, parry: T.parry, held: T.held }[e.q as 'good'], { perfect: '#ffe88a', good: '#ffffff', parry: '#8fe6ff', held: '#cfe2ff' }[e.q as 'good'] ?? '#fff', e.q === 'perfect' || e.q === 'parry' ? 1.25 : 1); break; case 'early': this.word(e.beat, T.early, '#ff9a82', 0.95); break;
      case 'broken': this.words.push({ t: 0, text: T.broken, ...this.xy(d.boss, 1.4), tone: '#8fe6ff', size: 1.9 }); break;
      case 'scene': this.root.classList.toggle('early', e.on); if (!e.on && e.k === 'enter') this.phase(0); break; case 'phase': this.phase(e.n); break;
      case 'line': { const O = this.O, f = /^field(\d+)$/.exec(e.k), L = (this.again && O.again[e.k]) || O.lines[e.k], [who, text] = f ? (['him', O.fields[+f[1]! % O.fields.length]!] as const) : L ?? ['him', '']; if (text) { this.says.replaceChildren(h('b', who, who === 'him' ? O.name : this.you.name), h('span', '', text)); this.says.classList.add('on'); this.told.t = 1.6 + text.length * 0.055; } break; }
      case 'over': this.root.classList.add('early'); break;
    }
  }
  private phase(n: number) { const O = this.O; this.big.replaceChildren(h('small', '', T.phase(n + 1)), h('strong', '', O.phases[n]!)); this.big.classList.remove('on'); void this.big.offsetWidth; this.big.classList.add('on'); this.bigT = 2.4; }
  /** said once in a whole game */
  private hint(k: string) { const t = T.first[k]; if (!t || this.heard(`duel:${k}`)) return; this.tips.push(t); if (this.tipT <= 0) this.tipT = 0.001; }
  private xy(f: Fighter, up = 1.15) { const [x, y] = this.to(this.b!.spot(f, up)); return { x, y }; }
  /** where a ring belongs: ours over whoever we go for, his over whoever he goes for */
  private ringAt(b: Beat): { x: number; y: number } { const d = this.d, c = this.lastCmd; let f = d.by(b.on) ?? d.boss, up = 1.15; if (b.ours) { if (c?.k === 'cut') { const s = d.sheaves[0]; if (s) { const [x, y] = this.to([s.x, 0.7, s.z]); return { x, y }; } } f = (c && 'at' in c && d.by(c.at ?? 0)) || d.boss; if (f.us) f = d.boss; up = f === d.boss ? 1.45 : 1.2; } const p = this.xy(f, up), m = innerHeight * 0.13; return { x: clamp(p.x, m, innerWidth - m), y: clamp(p.y, m, innerHeight - m) }; }
  private word(b: Beat, text: string, tone: string, size: number) { if (text) { const p = this.ringAt(b); this.words.push({ t: 0, text, x: p.x, y: p.y - innerHeight * 0.075, tone, size }); } }

  /** one picture. dt in real seconds */
  update(dt: number, labels: Label[]) {
    if (!this.b) return; const d = this.d, rem = parseFloat(document.documentElement.style.fontSize) || 10; this.time += dt; this.party(dt); this.order(); this.commands(); this.stones(); this.foes(dt, rem); if (this.told.t > 0 && (this.told.t -= dt) <= 0) this.says.classList.remove('on'); if (this.bigT > 0 && (this.bigT -= dt) <= 0) this.big.classList.remove('on');
    if (this.tipT > 0 && (this.tipT -= dt) <= 0) { const t = this.tips.shift(); this.tip.classList.toggle('on', !!t); if (t) { this.tip.replaceChildren(h('strong', '', t[0]), h('p', '', t[1])); this.tipT = 6.5; } }
    const show = d.mode === 'scene' && this.root.classList.contains('early') && !d.won && d.turns === 0 && !d.waits; this.pass.classList.toggle('on', show && this.time > 0.8); if (this.space >= 0) { this.space += dt; if (show) { this.pass.style.setProperty('--v', String(clamp(this.space / 0.55))); if (this.space > 0.55) { this.space = -1; this.b.skip(); this.root.classList.remove('early'); this.phase(0); this.says.classList.remove('on'); } } } else this.pass.style.setProperty('--v', '0');
    this.draw(dt, labels, rem);
  }
  private draw(dt: number, labels: Label[], rem: number) {
    const c = this.cx, W = innerWidth, H = innerHeight, k = Math.min(1.7, H / 1080) * 1.12, d = this.d; c.clearRect(0, 0, W, H); if (this.set.numbers) numbers(c, labels, (x, y, z) => this.to([x, y, z]), k, dt); if (!d.auto) for (const b of d.beats) this.ring(c, b, k);
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const w of this.words) { w.t += dt; const u = w.t / 0.8, pop = w.t < 0.09 ? 0.6 + 6 * w.t : 1 + 0.18 * Math.exp(-(w.t - 0.09) * 12), s = 4.1 * rem * w.size * pop; c.globalAlpha = clamp((1 - u) * 2.5); c.font = `800 ${s.toFixed(1)}px 'Grenze'`; c.lineWidth = s * 0.2; c.strokeStyle = '#0a1428'; const y = w.y - (1 - (1 - Math.min(1, u * 1.6)) ** 3) * 2.6 * rem; c.strokeText(w.text, w.x, y); c.fillStyle = w.tone; c.fillText(w.text, w.x, y); } c.globalAlpha = 1; this.words = this.words.filter((w) => w.t < 0.8);
  }
  /** a ring that closes on the moment of the blow. Yours is white and round, his is red; a square one can't be turned aside */
  private ring(c: CanvasRenderingContext2D, b: Beat, k: number) {
    const P = DUEL.press, clock = this.d.clock, left = b.at - clock; if (left > P.shown) return; if (!this.seen.has(b.id)) { this.seen.add(b.id); if (!this.heard(b.ours ? 'duel:ring1' : 'duel:ring2')) this.b!.slow = Math.max(this.b!.slow, 1.5); } const { x, y } = this.ringAt(b), R = 44 * k, u = clamp(left / P.shown), done = b.q !== null || left < -P.late, win = b.ours ? P.good : P.held, hot = left <= win && !done && !b.spoilt; const after = done ? clamp((-left) / 0.32) : 0, col = b.spoilt ? '#8d97a8' : b.ours ? '#ffffff' : '#ff6a45', gold = '#ffd75a';
    const path = (r: number) => { c.beginPath(); if (b.sign) { const s = r * 1.18; c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y); c.closePath(); } else c.arc(x, y, r, 0, TAU); }; c.save(); c.lineJoin = 'miter'; c.globalAlpha = done ? 1 - after : clamp((P.shown - left) / 0.1);
    if (!done) { path(R); c.fillStyle = b.ours ? '#0a1c3870' : '#3a0c0870'; c.fill(); if (hot) { c.fillStyle = '#ffd75a40'; c.fill(); } } const line = (r: number, w: number, s: string) => { path(r); c.lineWidth = (w + 3.4) * k; c.strokeStyle = '#0a1428c8'; c.stroke(); c.lineWidth = w * k; c.strokeStyle = s; c.stroke(); };
    line(R, hot ? 5.5 : 3.4, hot ? gold : b.ours ? '#bfe4ff' : '#ffc4ae'); if (!done) line(R * (1 + 2.1 * u), 5, hot ? '#fff6cf' : col); else if (b.q && b.q !== 'plain') { path(R * (1 + after * 1.3)); c.lineWidth = 6 * k * (1 - after); c.strokeStyle = b.q === 'perfect' ? gold : b.q === 'parry' ? '#8fe6ff' : '#ffffff'; c.stroke(); }
    if (!done) { if (b.ours) this.mouse(c, x, y, k); else { c.font = `800 ${(20 * k).toFixed(1)}px 'Alegreya Sans'`; c.textAlign = 'center'; const w = 62 * k, h2 = 30 * k; c.fillStyle = '#0a1428'; c.fillRect(x - w / 2 - 2 * k, y - h2 / 2 - 2 * k, w + 4 * k, h2 + 4 * k); const g = c.createLinearGradient(0, y - h2 / 2, 0, y + h2 / 2); g.addColorStop(0, '#ffe2a0'); g.addColorStop(1, '#cf8b33'); c.fillStyle = g; c.fillRect(x - w / 2, y - h2 / 2, w, h2); c.fillStyle = '#14202f'; c.fillText(T.space, x, y + 6.8 * k); } } c.restore();
  }
  private mouse(c: CanvasRenderingContext2D, x: number, y: number, k: number) { const w = 13 * k, h2 = 19 * k; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - w, y - h2 * 0.55); c.quadraticCurveTo(x - w, y - h2, x, y - h2); c.quadraticCurveTo(x + w, y - h2, x + w, y - h2 * 0.55); c.lineTo(x + w, y + h2 * 0.45); c.quadraticCurveTo(x + w, y + h2, x, y + h2); c.quadraticCurveTo(x - w, y + h2, x - w, y + h2 * 0.45); c.closePath(); c.fillStyle = '#eaf4ff'; c.strokeStyle = '#0a1428'; c.lineWidth = 3 * k; c.stroke(); c.fill(); c.beginPath(); c.moveTo(x - w, y - h2 * 0.1); c.lineTo(x - w, y - h2 * 0.55); c.quadraticCurveTo(x - w, y - h2, x, y - h2); c.lineTo(x, y - h2 * 0.1); c.closePath(); c.fillStyle = '#e09a2e'; c.fill(); c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(x, y - h2); c.lineTo(x, y - h2 * 0.1); c.moveTo(x - w, y - h2 * 0.1); c.lineTo(x + w, y - h2 * 0.1); c.stroke(); }
}
export type { Skill };
