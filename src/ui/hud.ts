/** Everything on screen during play: the bar with its two stones and the crown, the round map, the elite's bar, names of places, and the small things over people's heads. */
import * as THREE from 'three/webgpu';
import type { Label } from '../app/show';
import type { Settings } from '../app/settings';
import type { Cls } from '../content/look';
import { ABILITIES, BANNER, BLOOD, CHOIR, CUT, DARE, FEINT, HARVEST, HAWK, LAST, OATH, QUIVER, REQUIEM, ROUND, SKILL_KEYS, STRAW, TROPHY, type AbilityId } from '../content/abilities';
import { DIZZY, HEROES, MOMENTUM } from '../content/moves';
import { LEVELS } from '../content/nodes';
import { OFFICER_IDS, type OfficerId } from '../content/duel';
import { TEXT } from '../content/text';
import { dark, TIME } from '../content/time';
import { POWERS, TONE } from '../content/items';
import { BAG_TEXT } from '../content/text/bag';
import { ABILITY_TEXT, ARM_TEXT, LEVEL_TEXT, TREE_TEXT, YARD_TEXT } from '../content/text/skills';
import { COMPANY_TEXT, MATE_NAME } from '../content/text/mates';
import { nameOf } from '../content/text/names';
import { FIND_TEXT, FOLK_TEXT, QUEST_TEXT, TOWN_TEXT } from '../content/text/town';
import { JOBS, type QuestId } from '../content/town';
import { DISHES, MATS, type MatId } from '../content/trades';
import { DISH_TEXT, MAT_TEXT, WORK_TEXT } from '../content/text/trades';
import { height, LANDS, type PlaceId } from '../sim/field';
import type { Ev, Fight } from '../sim/fight';
import type { Item } from '../sim/gear';
import { inTime } from '../sim/harrier';
import { Story, type Step } from '../sim/story';
import { hyp, clamp } from '../sim/math';
import type { Lesson } from '../content/morning';
import { LESSON_TEXT } from '../content/text/road';
import { FOE_MET, MET_TEXT } from '../content/text/met';
import { KNOWN } from '../content/met';
import { HAPPEN_TEXT } from '../content/text/happen';
import { HUNT_TEXT } from '../content/text/hunt';
import { Herald, whoDown, whoIs } from './herald';
import { h } from './kit';
import { SKILLS } from '../sim/skills';
import { tile, type Spot, type TileName } from './art';
import type { Chart } from './chart';
import { Chatter } from './chatter';
import { good, icon, mark, type Good } from './icons';
import { Handy, offerNode, offerNook, type Says } from './handy';
import { Names } from './names';
import { numbers } from './numbers';
import { face, Party, type Telling } from './party';
import { People } from './people';
import { glyph, type Sign } from './signs';
import { jobText, pays } from './town';
import { Vessel } from './vessel';

/** places on the bar from left to right, and how large each is (1 = 8.4 rem) */
const SLOTS: [Spot, number][] = [['flask', 0.8], ['dash', 0.8], ['q', 1], ['e', 1], ['r', 1], ['light', 0.8], ['heavy', 0.8]];
const MOUSE = (right: boolean) => `<svg viewBox="0 0 16 20"><path d="M8 1C12 1 15 4 15 8V12C15 16 12 19 8 19C4 19 1 16 1 12V8C1 4 4 1 8 1Z" fill="none" stroke="#fff" stroke-width="1.8"/><path d="${right ? 'M8.8 1.8C12 2.2 14.2 4.6 14.2 8H8.8Z' : 'M7.2 1.8C4 2.2 1.8 4.6 1.8 8H7.2Z'}" fill="#ffcf4a"/></svg>`;
export const key = (k: Spot) => (k === 'light' ? MOUSE(false) : k === 'heavy' ? MOUSE(true) : TEXT.keys[k as 'q']);
const q = <T extends HTMLElement>(r: HTMLElement, s: string) => r.querySelector<T>(s)!;

/** something announced in the upper middle. lvl = the star with a level, plate = a small sign above the title, pay = what you got for it */
type Card = { a: string; b: string; big?: boolean; lvl?: number; plate?: string; pay?: { coins: number; xp: number; item: Item | null } };
export class Hud {
  root = document.createElement('div'); private over = document.createElement('canvas'); private cx: CanvasRenderingContext2D; private v = new THREE.Vector3(); private seen = new Map<number, { hp: number; lag: number; t: number }>(); private left!: Vessel; private right!: Vessel; private tiles = {} as Record<Spot, HTMLElement>; private skin = ''; private xpK = ''; private round!: HTMLCanvasElement; private cls: Cls | null = null; private charges = 0; private cardT = 0; private toastT = 0; private time = 0; private hpN = ''; private elite: { id: number; lag: number; hp: number } | null = null; private place: string = ''; private task = ''; private slow = 0; private span = 27; private queue: Card[] = []; private waiting: (() => void)[] = []; readonly people = new People(); readonly party = new Party(); readonly chatter = new Chatter(); /** Tab is held: what you are telling whom. Set by the game */ telling: Telling | null = null; private track = ''; private steps: Record<string, string> = {}; private nums!: [HTMLElement, HTMLElement]; private names = new Names(); private got: { e: HTMLElement; t: number; coins: number; mat?: MatId; n?: number }[] = []; private says: Says = { chip: (t, pic, time, tone) => this.note(t, pic, time, tone), toast: (t) => this.toast(t), card: (o) => this.tell(o), hint: (h) => this.hint(h) }; readonly handy = new Handy(this.says); private herald = new Herald(this.says); private food = ''; private ask = ''; private elHp = ''; private hour = -1;
  constructor(private set: Settings, private chart: Chart) {
    this.over.id = 'marks'; document.body.append(this.over); this.cx = this.over.getContext('2d')!; const r = this.root; r.id = 'hud';
    r.innerHTML = `<div id="bar"><div class="stone l"><canvas></canvas><i></i><span></span></div><div class="stone r"><canvas></canvas><i></i><span></span></div><div class="tray">${SLOTS.map(([k, z]) => `<div class="tile" data-k="${k}" style="--z:${z}"><i></i><s></s><u></u><em></em>${k === 'dash' || k === 'flask' ? '<div class="pips"></div>' : ''}<b>${key(k)}</b></div>`).join('')}</div><div id="side"><div class="tile" data-k="eat" style="--z:.8"><i></i><s></s><u></u><em></em><b>${key('eat')}</b><q></q></div></div><div id="xp"><i></i><div class="crown">${OFFICER_IDS.map((o, i) => `<s class="set1" data-o="${o}" style="--k:${i}"></s>`).join('')}</div><div class="star"><span></span></div></div><p id="news"><b class="cap">${TEXT.keys.skills}</b><em></em></p></div>
      <div id="round"><canvas></canvas><div class="wheel"></div><i class="hour"></i><span class="name"></span><p></p></div><div id="lesson"><div class="caps"></div><p></p></div><div id="elite"><span class="name">${TEXT.elite}</span><span class="hp"></span><div class="gauge"><i class="lag"></i><i class="life"></i></div><div class="wits"><i></i></div><div class="hooks"></div><em>${TEXT.dizzy}</em></div><div id="track"></div><div id="card"><div class="star"><span></span></div><div class="plate"></div><div class="lines"><h2></h2></div><p></p><div class="got"></div></div><div id="finds"></div><div id="toast"></div><div id="prompt"><b class="cap">${TEXT.keys.use}</b><span></span></div>`; document.body.append(r); r.append(this.party.cards, this.party.panel, this.handy.work, this.handy.line, this.herald.bar); q(r, '#side').append(this.handy.boons);
    r.querySelectorAll<HTMLElement>('.tile').forEach((t) => (this.tiles[t.dataset.k as Spot] = t)); this.left = new Vessel(q(r, '.stone.l canvas')); this.right = new Vessel(q(r, '.stone.r canvas')); this.round = q(r, '#round canvas'); this.nums = [q(r, '.stone.l span'), q(r, '.stone.r span')]; this.size();
  }
  /** 1 rem is ten pixels at 1080p; everything in the interface is measured in rem */
  size() {
    const base = clamp(innerHeight / 1080, 0.62, 2.2) * clamp(innerWidth / 1280, 0.55, 1), k = base * this.set.hud, d = Math.min(devicePixelRatio, 2), e = document.documentElement.style; e.fontSize = `${10 * base}px`; e.setProperty('--hud', String(this.set.hud)); e.setProperty('--side', `${Math.max(0, (innerWidth - Math.min(innerWidth, innerHeight * 1.78 * this.set.hudWidth)) / 2)}px`);
    this.over.width = innerWidth * d; this.over.height = innerHeight * d; this.cx.setTransform(d, 0, 0, d, 0, 0); if (!this.left) return; for (const v of [this.left, this.right]) v.cv.width = v.cv.height = Math.round(120 * k * d); this.round.width = this.round.height = Math.round(210 * k * d);
  }
  dress(cls: Cls) {
    this.cls = cls; document.documentElement.dataset.cls = cls; this.skin = this.xpK = ''; const S = HEROES[cls]; this.charges = S.dash.charges;
    for (const [k, n] of [['dash', S.dash.charges], ['flask', S.flask.charges]] as const) this.tiles[k].querySelector('.pips')!.innerHTML = '<a></a>'.repeat(n); for (const e of Object.values(this.tiles)) e.dataset.s = ''; this.right.show(cls); this.left.show('cantor'); this.elite = null; this.seen.clear(); this.queue = []; this.waiting = []; this.track = ''; this.cardT = this.toastT = 0; this.ask = ''; for (const g of this.got) g.e.remove(); this.got = []; this.party.clear(); this.handy.clear(); this.herald.clear(); this.food = ''; this.chatter.clear(); this.telling = null; for (const id of ['card', 'toast', 'elite', 'prompt']) q(this.root, '#' + id).classList.remove('on');
  }
  /** what happened while a page was open is told afterwards */
  get shown() { return this.root.classList.contains('on'); }
  show(on: boolean) { this.root.classList.toggle('on', on); this.over.style.opacity = on ? '1' : '0'; if (on) for (const f of this.waiting.splice(0)) f(); }
  private get on() { return this.root.classList.contains('on'); }
  private flick(e: HTMLElement, c: string) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
  /** a place, a day: names in the upper middle, one after another */
  card(a: string, b = '', big = false, lvl = 0) { this.tell({ a, b, big, lvl }); }
  private tell(o: Card) {
    if (!this.on) { this.waiting.push(() => this.tell(o)); return; } if (this.cardT > 0) { this.queue.push(o); return; } const c = q(this.root, '#card'); q(c, 'h2').textContent = o.a; q(c, 'p').textContent = o.b; q(c, '.star span').textContent = String(o.lvl ?? 0); q(c, '.plate').textContent = o.plate ?? ''; const P = o.pay, box = q(c, '.got'); box.replaceChildren(...(P ? [pays(P.coins, P.xp)] : [])); if (P?.item) { const e = document.createElement('span'); e.className = 'chip'; e.append(icon(P.item.base)); const n = document.createElement('b'); n.textContent = nameOf(P.item); n.style.color = TONE[P.item.rare]; e.append(n); box.firstElementChild!.append(e); }
    c.classList.toggle('big', !!o.big); c.classList.toggle('level', !!o.lvl); c.classList.toggle('quest', !!o.plate); this.flick(c, 'on'); this.cardT = P ? 5 : o.big ? 4.2 : o.plate ? 3 : 2.4;
  }
  toast(t: string) { if (!this.on) { this.waiting.push(() => this.toast(t)); return; } const e = q(this.root, '#toast'); e.textContent = t; this.flick(e, 'on'); this.toastT = 2.6; }
  poor() { this.toast(TOWN_TEXT.poor); }
  /** a small note on the right: something you are doing has moved on */
  private chip(t: string, sign: Sign = 'scroll', time = 3.6) { if (!this.on) { this.waiting.push(() => this.chip(t, sign, time)); return; } const e = document.createElement('div'), n = document.createElement('span'); e.className = 'moved'; n.textContent = t; e.append(glyph(sign), n); q(this.root, '#finds').append(e); this.got.push({ e, t: time, coins: 0 }); }
  private note(t: string, pic: HTMLElement, time = 3.6, tone = '') { if (!this.on) { this.waiting.push(() => this.note(t, pic, time, tone)); return; } const e = document.createElement('div'), n = document.createElement('span'); n.textContent = t; n.style.color = tone; e.append(pic, n); q(this.root, '#finds').append(e); this.got.push({ e, t: time, coins: 0 }); }
  /** something has gone into the pouch. More of the same goes on the same line */
  gathered(m: MatId, n: number, first: boolean) {
    if (!this.on) { this.waiting.push(() => this.gathered(m, n, first)); return; } const text = (k: number) => `${k} ${MAT_TEXT[m][k > 1 ? 1 : 0].replace(/^(?!The |the )./, (c) => c.toLowerCase())}`, was = this.got.find((g) => g.mat === m && g.t > 0.5); if (was) { was.n! += n; was.t = Math.max(was.t, 3.2); was.e.querySelector('span')!.textContent = text(was.n!); this.flick(was.e, 'more'); return; } const e = document.createElement('div'), s = document.createElement('span'); s.textContent = text(n); s.style.color = TONE[MATS[m].tone]; e.append(good(m), s); if (first) { const b = document.createElement('em'); b.textContent = WORK_TEXT.first; e.append(b); } q(this.root, '#finds').append(e); this.got.push({ e, t: first ? 5 : 3.4, coins: 0, mat: m, n }); while (this.got.length > 7) this.got.shift()!.e.remove();
  }
  private step(s: Step, G: Fight) {
    const T = TOWN_TEXT.quest; if (s.id === 'board') { const b = G.story.board!.list[s.n]!, J = JOBS[b.i]!.job, m = Story.most(J); this.chip(s.what === 'done' ? T.jobDone : `${jobText(J)[2]}: ${T.count(b.n, m)}`, s.what === 'done' ? 'star' : 'scroll'); return; } const X = QUEST_TEXT[s.id], at = G.story.at[s.id]; if (s.what === 'new') this.tell({ a: X.name, b: X.goals[0]![0], plate: T.fresh }); else if (at && s.what === 'step') this.chip(X.goals[at.g]![0]); else if (at && s.what === 'count') this.chip(`${X.goals[at.g]![0]}: ${T.count(at.n, G.story.most(s.id))}`);
  }
  /** the quests on your list, in the upper left. The numbers are the same as on the map */
  private tracker(G: Fight) {
    const S = G.story, due = S.due, k = `${S.track.map((f) => `${f}|${S.at[f]?.g}|${S.at[f]?.n}`)}|${due}`; if (k === this.track) return; const was = this.steps, first = !this.track; this.steps = {}; this.track = k; const e = q(this.root, '#track'), kids: Node[] = [];
    const row = (n: string, a: string, b: string, c: string) => { const d = document.createElement('div'), i = document.createElement('i'), t = document.createElement('div'); d.className = c; i.textContent = n; if (a) { const h = document.createElement('h3'); h.textContent = a; t.append(h); } const p = document.createElement('p'); p.textContent = b; t.append(p); d.append(i, t); kids.push(d); };
    S.track.forEach((f, n) => { const at = S.at[f]; if (!at) return; const now = (this.steps[f] = `${at.g}|${at.n}`), X = QUEST_TEXT[f], m = S.most(f), t = X.goals[at.g]![0]; row(String(n + 1), X.name, m > 1 ? `${t}: ${TOWN_TEXT.quest.count(at.n, m)}` : t, !first && was[f] !== now ? 'moved' : ''); }); if (due) row('', '', TOWN_TEXT.quest.jobDone, 'pay'); e.replaceChildren(...kids); e.classList.toggle('on', kids.length > 0);
  }
  event(e: Ev, G: Fight) {
    this.chatter.event(e, G); this.handy.event(e, G); this.herald.event(e, G); if (e.t === 'cannot') { this.flick(q(this.root, '#prompt'), 'bad'); return; } if (e.t === 'joined') { this.tell({ a: FOLK_TEXT[e.who].name, b: FOLK_TEXT[e.who].trade, plate: COMPANY_TEXT.comes }); if (G.company.met.length === 1) this.hint(COMPANY_TEXT.hint); return; } if (e.t === 'known') { const X = FOE_MET[e.kind].many; this.chip(e.what === 'well' ? MET_TEXT.known(X, Math.round(KNOWN.more * 100)) : MET_TEXT.told(X), 'star'); return; } if (e.t === 'company') { this.toast((e.on ? COMPANY_TEXT.on : COMPANY_TEXT.off)(MATE_NAME[e.who])); return; } if (e.t === 'order') { this.party.show(); return; }
    if (e.t === 'denied') this.flick(this.tiles[e.key], 'bad'); else if (e.t === 'hurt') { this.left.jolt(e.heavy ? 5 : 2.6); this.flick(q(this.root, '#bar'), 'hit'); } else if (e.t === 'block') this.right.jolt(e.perfect ? 4 : 1.8); else if (e.t === 'place') { if (!LANDS[G.at].peace || e.first) this.card(TEXT.place[e.id][0], e.first ? TEXT.place[e.id][1] : '', e.first); }
    else if (e.t === 'beat') { if (!e.told) this.root.querySelector(`.set1[data-o=${e.id}]`)?.classList.add('new'); } else if (e.t === 'pack' && e.state === 'done') this.fallen(e.id, G); else if (e.t === 'pack' && e.state === 'home') this.toast(TEXT.lost); else if (e.t === 'cleared') { const [a, b] = TEXT.still[G.at] ?? TEXT.cleared; this.card(a!, b, true); } else if (e.t === 'day') { const [a, b] = TEXT.again(e.n); this.card(a!, b, true); } else if (e.t === 'dawn') { if (G.story.board) this.chip(TOWN_TEXT.quest.morning, 'scroll'); } else if (e.t === 'camp') this.toast(TEXT.rested); else if (e.t === 'loan') this.toast(e.on ? this.lent(G) : YARD_TEXT.off); else if (e.t === 'xp') this.flick(q(this.root, '#xp'), 'more'); else if (e.t === 'level') { const n = G.grow.news.map((a) => ABILITY_TEXT[a][0]); this.card(LEVEL_TEXT.up(e.lvl), n.length ? LEVEL_TEXT.learnt(n.at(-1)!) : LEVEL_TEXT.point(G.grow.points), true, e.lvl); this.flick(q(this.root, '#xp'), 'up'); this.flick(q(this.root, '#bar'), 'up'); } else if (e.t === 'quest') this.step(e.step, G); else if (e.t === 'paid') { if (e.quest !== 'board') this.tell({ a: QUEST_TEXT[e.quest as QuestId].name, b: '', plate: TOWN_TEXT.quest.done, pay: e }); } else if (e.t === 'arrive') { const [a, b] = TOWN_TEXT.land[e.id]; this.card(a, b, e.id === 'cross' && !G.story.heard.size); } else if (e.t === 'full') this.toast(BAG_TEXT.full); else if (e.t === 'watched') this.toast(BAG_TEXT.watched); else if (e.t === 'took') this.found(e.item, e.coins, G);
    else if (e.t === 'elite') { const f = G.foes.find((x) => x.id === e.id); this.elite = e.on && f ? { id: e.id, lag: 1, hp: 1 } : null; if (f) { const [who, how] = whoIs(f), e2 = q(this.root, '#elite .name'); e2.textContent = `${who}, ${LEVEL_TEXT.short(f.lvl)}`; if (how) { const s = document.createElement('small'); s.textContent = how; e2.append(s); } this.elHp = ''; } q(this.root, '#elite').classList.toggle('on', !!this.elite); }
  }
  /** a group is down. How many are left only counts those who belong to the place */
  private fallen(id: string, G: Fight) { const big = G.foes.find((f) => f.pack === id && f.def.elite), P = G.packs.filter((p) => !p.extra); if (id === 'trail' || id === 'chase' || id === 'wagon' || id === 'runner') return; this.toast(`${big ? whoDown(big) : TEXT.down}. ${TEXT.left(P.filter((p) => p.state !== 'done').length)}.`); }
  private lent(G: Fight) { const a = G.loan?.keys && SKILL_KEYS.map((k) => G.loan!.keys![k]).find(Boolean); return a ? `${YARD_TEXT.on}: ${ABILITY_TEXT[a][0]}` : `${YARD_TEXT.on}: ${ARM_TEXT[G.hero.armId].name}`; }
  /** what you just picked up, one line each on the right */
  private found(i: Item | null, coins: number, G: Fight) {
    const box = q(this.root, '#finds'), last = this.got[this.got.length - 1]; if (!i && last?.coins && last.t > 1.2) { last.coins += coins; last.t = 3.2; last.e.querySelector('span')!.textContent = BAG_TEXT.coins(last.coins); this.flick(last.e, 'more'); return; }
    const e = document.createElement('div'); e.append(icon(i ? i.base : 'coins')); const n = document.createElement('span'); n.textContent = i ? nameOf(i) : BAG_TEXT.coins(coins); if (i) { n.style.color = TONE[i.rare]; if (this.names.up(G, i)) e.append(mark('up')); } e.append(n); const s = i && G.company.suits(i); if (s) e.append(face(s.who, 'tiny')); box.append(e); this.got.push({ e, t: i ? 4 + i.rare * 0.6 : 3.2, coins }); while (this.got.length > 7) this.got.shift()!.e.remove();
  }
  /** a key you have not needed before */
  private hint([k, t]: [string, string]) { if (!this.on) { this.waiting.push(() => this.hint([k, t])); return; } const e = document.createElement('div'), b = document.createElement('b'), n = document.createElement('span'); e.className = 'moved'; b.className = 'cap'; b.textContent = k; n.textContent = t; e.append(b, n); q(this.root, '#finds').append(e); this.got.push({ e, t: 14, coins: 0 }); }
  /** who the pointer is on, if anybody */
  pointed(G: Fight, cam: THREE.Camera, x: number, y: number) { const k = innerHeight / 1080; let b: Fight['foes'][number] | null = null, bs = 1; for (const f of G.foes) { if (!f.alive || f.straw) continue; const p = this.v.set(f.x, height(f.x, f.z) + 1, f.z).project(cam), dx = ((p.x * 0.5 + 0.5) * innerWidth - x) / (62 * k), dy = ((0.5 - p.y * 0.5) * innerHeight - y) / (92 * k), d = hyp(dx, dy); if (d < bs) { bs = d; b = f; } } return b; }
  zoom() { this.span = this.span < 30 ? 46 : 27; }

  update(dt: number, G: Fight, cam: THREE.Camera, labels: Label[], held: { light: boolean; heavy: boolean; names: boolean }) {
    const h = G.hero, cls = this.cls; this.time += dt; if (!cls) return; if (this.root.classList.contains('on')) {
      this.left.liquid(dt, clamp(h.hp / h.max), 'health', h.heal > 0 ? 1 : h.hp / h.max < 0.28 ? 0.5 + 0.5 * Math.sin(this.time * 6) : 0); if (cls === 'warden') this.right.liquid(dt, h.power / 100, 'guard', G.banner ? 0.6 : 0, (ABILITIES[h.keys.r].need ?? 0) / 100); else if (cls === 'reaver') this.right.fire(dt, h.power / h.limit, h.blood / this.redTime(G), MOMENTUM.cut / 100); else if (cls === 'harrier') { const load = h.move === h.arm.heavy || h.move === h.arm.loop?.move ? h.charge : 0; this.right.aim(dt, h.power / 100, (ABILITIES[h.keys.r].need ?? 0) / 100, load, load >= 1 && inTime(h)); } else this.right.notes(dt, Array.from({ length: G.most }, (_, i) => G.notes[i]?.pitch ?? null), h.choir > 0 ? 1 : 0);
      const n = `${Math.max(0, Math.ceil(h.hp))}|${cls === 'cantor' ? G.notes.length : Math.floor(h.power)}`; if (n !== this.hpN) { this.hpN = n; const [a, b] = n.split('|'); this.nums[0].textContent = a!; this.nums[1].textContent = b!; } this.keys(G, held); this.lunch(G); this.handy.update(dt, G); this.herald.update(G); this.xp(G); this.top(dt, G); this.party.update(dt, G); this.party.tell(G, this.telling);
      if ((this.slow -= dt) <= 0) { this.slow = 1 / 45; this.chart.round(this.round.getContext('2d')!, this.round.width, G, h.x, h.z, h.face, this.span, this.time); }
      const at = G.place ? TEXT.place[G.place as PlaceId][0] : TOWN_TEXT.land[G.at][0]; if (at !== this.place) { this.place = at; q(this.root, '#round .name').textContent = at; } const left = G.packs.filter((p) => p.state !== 'done').length, t = G.packs.length ? TEXT.left(left) : ''; if (t !== this.task) { this.task = t; q(this.root, '#round p').textContent = t; } const hr = Math.round(G.clock * 10); if (hr !== this.hour) { this.hour = hr; const e = q(this.root, '#round .hour'), night = dark(G.clock), f = night ? ((G.clock - TIME.dusk + 24) % 24) / (24 - TIME.dusk + TIME.dawn) : (G.clock - TIME.dawn) / (TIME.dusk - TIME.dawn); e.classList.toggle('moon', night); e.style.setProperty('--a', `${-78 + 156 * f}deg`); }
      if (this.cardT > 0 && (this.cardT -= dt) <= 0) { q(this.root, '#card').classList.remove('on'); const nx = this.queue.shift(); if (nx) setTimeout(() => this.tell(nx), 350); } if (this.toastT > 0 && (this.toastT -= dt) <= 0) q(this.root, '#toast').classList.remove('on'); this.offer(G); this.lesson(G); this.tracker(G); for (const g of this.got) if ((g.t -= dt) <= 0) { g.e.remove(); } else if (g.t < 0.4) g.e.classList.add('off'); this.got = this.got.filter((g) => g.t > 0);
    } this.draw(dt, G, cam, labels, held.names);
  }
  /** the first fight: which key would help right now */
  private lesson(G: Fight) {
    const e = q(this.root, '#lesson'), l = G.morning?.lesson ?? null; if (l === this.taught) return; const was = this.taught; this.taught = l; e.classList.toggle('done', !l && !!was && !!G.morning?.did.has(was)); e.classList.toggle('on', !!l); e.classList.toggle('now', l === 'dash'); if (l) e.classList.toggle('high', l === 'take'); /* over the line that says what lies there */ if (!l) return; const K = { move: ['W', 'A', 'S', 'D'], strike: [key('light')], heavy: [key('heavy')], dash: [key('dash')], skill: [key('q')], flask: [key('flask')], take: [TEXT.keys.use], bag: ['B'] }[l], T = LESSON_TEXT[l], p = q(e, 'p'); q(e, '.caps').innerHTML = K.map((k) => (k.startsWith('<') ? k : `<b class="cap">${k}</b>`)).join(''); p.replaceChildren(...(l === 'skill' ? [h('strong', '', ABILITY_TEXT[G.hero.keys.q][0]), ` ${T}`] : [T])); this.flick(e, 'fresh');
  }
  private taught: Lesson | null = null;
  /** what F would do right now */
  private offer(G: Fight) {
    const r = G.reach(), h = G.hero, p = q(this.root, '#prompt'), T = BAG_TEXT; let t = '', tone = '', ok = true, pic: Good | null = null; if (this.telling || G.wild.busy) t = ''; else if (r?.k === 'node') { const o = offerNode(r.n, r.can, G); t = o.t; ok = o.ok; pic = o.pic; } else if (r?.k === 'nook') { const o = offerNook(r.n, r.can); t = h.move && ok ? '' : o.t; ok = o.ok; } else if (r?.k === 'help') t = h.move === 'help' ? '' : COMPANY_TEXT.help(MATE_NAME[r.m.who]); else if (r?.k === 'loot') { const n = G.spoils.lying.filter((d) => d.item && G.spoils.near(d)).length; t = n > 1 ? T.things(n) : nameOf(r.d.item!); tone = TONE[r.d.item!.rare]; } else if (r?.k === 'chest') t = T.open; else if (r?.k === 'find') t = FIND_TEXT[r.f.what]; else if (r?.k === 'talk') t = TOWN_TEXT.talk(FOLK_TEXT[r.v.who].name); else if (r?.k === 'spot') t = r.s.id === 'board' ? TOWN_TEXT.board : TOWN_TEXT.box; else if (r?.k === 'rack') t = YARD_TEXT.rack; else if (r?.k === 'load') t = HAPPEN_TEXT.load; else if (r?.k === 'peg') t = HUNT_TEXT.peg; else if (r?.k === 'lair') t = r.busy ? TOWN_TEXT.lairBusy : TOWN_TEXT.lair[r.id]; else if (r?.k === 'rest' && h.move !== 'rest') { const tired = G.tired(r.c.id); t = r.c.id === 'cart' ? (tired ? T.restHob : T.hob) : tired ? TEXT.rest : ''; }
    const k = `${t}|${tone}|${ok}`; if (k === this.ask) return; this.ask = k; if (t) { const e = q(p, 'span'); e.textContent = t; e.style.color = tone; p.querySelector('.icon')?.remove(); if (pic) e.before(good(pic)); p.classList.toggle('cant', !ok); } p.classList.toggle('on', !!t);
  }
  private redTime(G: Fight) { return BLOOD.time * (G.hero.m.powers.has('redder') ? POWERS.redder.v : 1); }
  /** how much is left of an ability that lasts, 0 to 1 */
  private lasting(G: Fight, a: AbilityId): number {
    const h = G.hero; switch (a) { case 'banner': return G.banner ? G.banner.t / BANNER.time : 0; case 'dare': return h.dare / DARE.time; case 'oath': return h.oath / OATH.time; case 'last': return h.last / LAST.time; case 'gate': { const w = G.walls.at(-1); return w ? Math.max(0, 1 - w.t / w.max) : 0; } case 'choir': return h.choir / CHOIR.time; case 'round': return h.round / ROUND.time; case 'requiem': return h.vow / REQUIEM.vow; case 'blood': return h.blood / this.redTime(G); case 'feint': return h.feint / FEINT.time; case 'harvest': return h.harvest / HARVEST.time; case 'trophy': return h.mark ? h.markT / TROPHY.time : 0; case 'cut': return h.cuts > 0 ? h.cutT / CUT.again : 0; case 'hawk': return h.hawk / HAWK.time; case 'quiver': return h.quiver / QUIVER.time; case 'strawman': return G.decoy ? Math.min(1, G.decoy.time / STRAW.time) : 0; default: return 0; }
  }
  /** the right picture on every tile: the weapon in your hand, the abilities on your keys */
  private paint(G: Fight) { const h = G.hero, k = `${h.armId}|${h.keys.q}|${h.keys.e}|${h.keys.r}`; if (k === this.skin) return; const was = this.skin.split('|'); this.skin = k; const P: Record<Exclude<Spot, 'eat'>, TileName> = { light: `light.${h.armId}`, heavy: `heavy.${h.armId}`, q: h.keys.q, e: h.keys.e, r: h.keys.r, dash: 'dash', flask: 'flask' }, N = k.split('|'); for (const s of Object.keys(P) as (keyof typeof P)[]) { const e = this.tiles[s]; e.querySelector('u')!.setAttribute('style', tile(h.cls, P[s])); const n = s === 'light' || s === 'heavy' ? 0 : ['', 'q', 'e', 'r'].indexOf(s); if (was.length > 1 && n >= 0 && was[n] !== N[n]) this.flick(e, 'back'); } }
  /** what the eating key gives you. Only there once you have cooked something */
  private lunch(G: Fight) { const C = G.craft, d = C.next, n = d ? C.food[d]! : 0, k = `${d}|${n}`; if (k === this.food) return; this.food = k; const e = this.tiles.eat; e.classList.toggle('there', !!d); if (!d) return; e.querySelector('u')!.replaceChildren(good(`dish.${d}`)); e.querySelector('q')!.textContent = String(n); e.style.setProperty('--tone', TONE[DISHES[d].rare]); e.title = DISH_TEXT[d][0]; this.flick(e, 'back'); }
  private keys(G: Fight, held: { light: boolean; heavy: boolean }) {
    this.paint(G); const h = G.hero, C = h.cdFull, ct = h.cls === 'cantor';
    const put = (k: Spot, o: { left?: number; full?: number; ok?: boolean; ready?: boolean; down?: boolean; run?: number; n?: number }) => { const e = this.tiles[k], left = o.left ?? 0, s = `${Math.ceil(left * 12)}|${o.ok ?? true}|${!!o.ready}|${!!o.down}|${Math.round((o.run ?? 0) * 60)}|${o.n ?? ''}`; if (e.dataset.s === s) return; const was = e.classList.contains('wait'); e.dataset.s = s; e.style.setProperty('--cd', `${(left / (o.full ?? 1)) * 100}%`); e.style.setProperty('--run', `${(o.run ?? 0) * 100}%`); e.querySelector('em')!.textContent = left > 0.05 && k !== 'dash' ? (left < 1 ? left.toFixed(1) : String(Math.ceil(left))) : ''; e.classList.toggle('wait', left > 0); e.classList.toggle('no', o.ok === false && left <= 0); e.classList.toggle('ready', !!o.ready); e.classList.toggle('down', !!o.down); e.classList.toggle('run', (o.run ?? 0) > 0); if (was && left <= 0) this.flick(e, 'back'); if (o.n !== undefined) e.querySelectorAll('.pips a').forEach((a, i) => a.classList.toggle('f', i < o.n!)); };
    put('light', { down: held.light }); put('heavy', { down: held.heavy, ready: (h.move === h.arm.heavy && h.charge >= 1) || (ct && G.notes.length >= G.most) });
    for (const k of SKILL_KEYS) { const a = h.keys[k], A = ABILITIES[a], run = clamp(this.lasting(G, a)); put(k, { left: h.cd[k], full: C[k], down: !!h.move && A.moves.includes(h.move), ok: (A.need === undefined || h.power >= A.need) && (SKILLS[a].ready?.(G, h) ?? true), run, ready: (a === 'judgement' || a === 'yard') && h.power >= 95 && h.cd[k] <= 0 }); }
    put('dash', { left: h.dashes ? 0 : h.st.dash.refill - h.refill, full: h.st.dash.refill, n: h.dashes, ready: h.cls === 'reaver' && h.power >= MOMENTUM.cut }); put('flask', { ok: h.flasks > 0, n: h.flasks, ready: h.flasks > 0 && h.hp / h.max < 0.3 }); void this.charges;
  }
  /** the strip under the bar: experience, level, and a nudge when points lie about unused */
  private won = '-';
  /** a stone for every officer who is down */
  private stones(G: Fight) { const k = Object.keys(G.story.beaten).join(); if (k === this.won) return; this.won = k; for (const e of this.root.querySelectorAll<HTMLElement>('.set1')) e.classList.toggle('on', !!G.story.beaten[e.dataset.o as OfficerId]); }
  private xp(G: Fight) { this.stones(G); const g = G.grow, f = g.lvl >= LEVELS.cap ? 1 : g.xp / g.need, M = g.points || g.news.length ? undefined : G.company.with.find((o) => o.points(g.lvl) > 0), k = `${g.lvl}|${f.toFixed(3)}|${g.points}|${g.news.length}|${M?.who ?? ''}`; if (k === this.xpK) return; this.xpK = k; const r = q(this.root, '#xp'), n = q(this.root, '#news'); r.style.setProperty('--xp', String(f)); q(r, 'span').textContent = String(g.lvl); n.classList.toggle('on', g.points > 0 || g.news.length > 0 || !!M); q(n, 'em').textContent = M ? COMPANY_TEXT.news(MATE_NAME[M.who]) : TREE_TEXT.points(g.points); }
  private top(dt: number, G: Fight) {
    const E = this.elite, r = q(this.root, '#elite'); if (!E) return; const f = G.foes.find((x) => x.id === E.id); if (!f || !f.alive) { if (E.hp > 0) { E.hp = 0; r.style.setProperty('--hp', '0'); setTimeout(() => { if (this.elite === E) { this.elite = null; r.classList.remove('on'); } }, 1400); } E.lag = Math.max(0, E.lag - dt); r.style.setProperty('--lag', String(E.lag)); return; }
    const p = f.hp / f.max, n = `${Math.ceil(f.hp)} / ${Math.round(f.max)}`; if (n !== this.elHp) { this.elHp = n; q(r, '.hp').textContent = n; } if (p < E.hp - 1e-4) this.flick(r, 'hit'); E.hp = p; E.lag = p < E.lag ? Math.max(p, E.lag - dt * 0.22) : p; r.style.setProperty('--hp', p.toFixed(4)); r.style.setProperty('--lag', E.lag.toFixed(4)); const dz = f.state === 'dizzy'; r.classList.toggle('dizzy', dz); r.style.setProperty('--wits', (dz ? clamp(-f.st / DIZZY.whirl) : clamp(f.poise / f.def.poise)).toFixed(3));
  }
  private draw(dt: number, G: Fight, cam: THREE.Camera, labels: Label[], names: boolean) {
    const c = this.cx, W = innerWidth, H = innerHeight, k = Math.min(1.6, H / 1080) * (0.85 + 0.15 * this.set.hud); c.clearRect(0, 0, W, H); if (!this.root.classList.contains('on')) return; const at = (x: number, y: number, z: number) => { this.v.set(x, y, z).project(cam); return [(this.v.x * 0.5 + 0.5) * W, (0.5 - this.v.y * 0.5) * H] as const; };
    if (this.set.bars) for (const f of G.foes) {
      if (!f.alive || f.hp >= f.max || f.def.elite || f.straw) continue; let s = this.seen.get(f.id); if (!s) this.seen.set(f.id, (s = { hp: f.max, lag: f.max, t: 0 })); if (f.hp < s.hp) { s.hp = f.hp; s.t = 0; } s.t += dt; if (s.t > 0.3) s.lag = Math.max(f.hp, s.lag - dt * f.max * 1.4); if (f.state === 'down') continue; const [x, y] = at(f.x, height(f.x, f.z) + 2.25, f.z), w = 62 * k, h = 6 * k, e = 6 * k;
      const L = w + 2 * e, x0 = x - w / 2 - e, t = String(f.lvl), z = 15 * k, hard = f.lvl > G.grow.lvl + 2, cw = Math.max(20 * k, t.length * z * 0.56 + 9 * k), shape = (o: number) => { c.beginPath(); c.moveTo(x0 - o, y - o); c.lineTo(x0 + L - 4 * k + o * 0.4, y - o); c.lineTo(x0 + L + o * 1.4, y + h / 2); c.lineTo(x0 + L - 4 * k + o * 0.4, y + h + o); c.lineTo(x0 - o, y + h + o); c.closePath(); };
      shape(1.8 * k); c.fillStyle = '#050d1cd8'; c.fill(); c.save(); shape(0); c.clip(); c.fillStyle = '#1c0b16'; c.fillRect(x0, y, L, h); c.fillStyle = '#ffe9c0'; c.fillRect(x0, y, (L * s.lag) / f.max, h); const v = (L * f.hp) / f.max; c.fillStyle = '#b3121c'; c.fillRect(x0, y, v, h); c.fillStyle = '#ff4d48'; c.fillRect(x0, y, v, h * 0.5); c.restore();
      c.fillStyle = '#0a1a33ee'; c.beginPath(); c.rect(x0 - cw, y + h / 2 - 9.5 * k, cw, 19 * k); c.fill(); c.strokeStyle = hard ? '#ff7a5c' : '#c9964a'; c.lineWidth = 1.2 * k; c.stroke(); c.font = `700 ${z}px 'Grenze'`; c.textAlign = 'center'; c.fillStyle = hard ? '#ffb7a4' : '#ffffff'; c.fillText(t, x0 - cw / 2, y + h / 2 + z * 0.33);
    }
    if (!G.hero.dead) this.names.draw(c, dt, G, at, k, names); this.party.draw(c, G, at, k, this.time, this.telling); if (G.folk.length) this.people.draw(c, dt, G, at, k, this.cardT > 0); if (!this.telling) this.chatter.draw(c, dt, G, at, k);
    if (this.seen.size > 60) for (const id of this.seen.keys()) if (!G.foes.some((f) => f.id === id)) this.seen.delete(id);
    numbers(c, labels, at, k, dt);
  }
}
