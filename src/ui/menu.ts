/** Every page that is not the fight itself: title, characters, creation, how you fight, pause, settings, map. Conversations are in speak.ts, the board and the meals in town.ts. */
import { BEARDS, CLASSES, CLOTHS, DEFAULT, FACES, HAIRS, HUES, SKINS, surprise, type Cls, type Look } from '../content/look';
import { SKILL_KEYS } from '../content/abilities';
import type { ArmId } from '../content/arms';
import { WEAPONS } from '../content/items';
import { TEXT } from '../content/text';
import { ABILITY_TEXT, ARM_TEXT, HEAVY_TOO, LIGHT_TOO } from '../content/text/skills';
import { nameOf } from '../content/text/names';
import type { Keys } from '../sim/growth';
import { BAG_TEXT } from '../content/text/bag';
import { TOWN_TEXT } from '../content/text/town';
import { DUEL_TEXT } from '../content/text/duel';
import type { HomeId } from '../content/packs';
import { Faces } from '../app/faces';
import type { Preset, Settings } from '../app/settings';
import { pack, SLOTS, unpack, type Character, type Saves } from '../app/save';
import { sky, tile, type Spot, type TileName } from './art';
import { Bag, type Own, type OwnPage } from './bag';
import { key } from './hud';
import { PIN, PINS, type Chart, type Pin } from './chart';
import { BEARD_ORDER, dots, FACE_ORDER, HAIR_ORDER, heads } from './looks';
import { SpeakPage, type SpeakOn } from './speak';
import { TownPage, type TownOn } from './town';
import { KitchenPage } from './kitchen';
import { paper } from './papers';
import { WILD_TEXT } from '../content/text/wild';
import { SECRETS, stretch } from '../content/wild';
import { LANDS, type LandId } from '../sim/field';
import type { Talking } from '../sim/talk';
import { beside, button, cap, choice, glide, h, heading, rule, slider, swap, tabs, toggle, voice, type Kid } from './kit';
import { glyph, type Sign } from './signs';
import { veil } from './veil';

const OWN: OwnPage[] = ['bag', 'char', 'skills', 'trades', 'journal', 'stall', 'forge', 'sew', 'stash', 'dye', 'rack'];
export type Page = 'none' | 'title' | 'roster' | 'create' | 'how' | 'pause' | 'settings' | 'controls' | 'dead' | 'map' | 'talk' | 'board' | 'table' | 'pan' | 'paper' | OwnPage;
type Plain = Exclude<Page, 'none' | OwnPage>;
export type Hooks = { /** what is in the hero's hands, and on the keys */ hands: () => { arm: ArmId; keys: Keys }; play: (c: Character) => void; resume: () => void; /** in a duel: how to walk away from it */ duel: () => (() => void) | null; leave: () => void; up: () => void; change: (k: keyof Settings) => void; sound: (n: string, v?: number, r?: number) => void; look: (l: Look, fresh: boolean) => void; turn: (dx: number) => void; near: (d: number) => void; create: (on: boolean) => void; mark: (u: number, v: number) => void; /** to a place where you have rested */ go: (id: HomeId) => void; cls: () => Cls; home: () => HomeId; /** a picture of the new character, taken as they stand there */ pose: (id: string) => void; own: Own; map: Chart; speak: SpeakOn; town: TownOn };
const M = TEXT.menu, S = TEXT.set;
/** pages that cover the field completely. Nothing behind them has to be drawn */
const FULL: Page[] = ['roster', 'settings', 'controls', 'map'];
/** pages one can step back from */
const SIDE: Page[] = ['settings', 'controls', 'how', 'roster'];
const crest = (c: Cls) => { const e = h('span', 'crest'); e.style.backgroundImage = sky('crest_' + c); return e; };
const portrait = (c: Character) => { const e = h('span', 'pic'), f = Faces.get(c.id); if (f) e.style.backgroundImage = `url(${f})`; else { e.classList.add('none'); e.append(crest(c.look.cls)); } return e; };
const nameIt = (c: Character) => c.look.name || TEXT.classes[c.look.cls].name;
const levelOf = (c: Character) => c.grown?.lvl ?? 1;

type SetPage = keyof typeof S.pages; type Part = 'body' | 'face' | 'hair' | 'beard' | 'colours';
const SET_PAGES: { id: SetPage; t: string }[] = (Object.keys(S.pages) as SetPage[]).map((id) => ({ id, t: S.pages[id] }));
const PARTS: { id: Part; t: string; sign: Sign }[] = [{ id: 'body', t: TEXT.create.body, sign: 'body' }, { id: 'face', t: TEXT.create.face, sign: 'face' }, { id: 'hair', t: TEXT.create.hair, sign: 'hair' }, { id: 'beard', t: TEXT.create.beard, sign: 'beard' }, { id: 'colours', t: TEXT.create.colours, sign: 'dye' }];

export class Menus {
  private el = h('div'); private shade = h('div', 'shade'); private back0 = veil(); private leaf: HTMLElement | null = null; page: Page = 'none'; private from: Page = 'pause'; private look: Look = { ...DEFAULT.warden }; private named = false; private hero: Character | null = null; chart: HTMLCanvasElement | null = null; private news = ''; readonly own: Bag; readonly speak: SpeakPage; private town: TownPage; private pan: KitchenPage; private read = ''; private talk: Talking | null = null; private setPage: SetPage = 'picture'; private part: Part = 'body'; private chosen = ''; private sure = false;
  constructor(private set: Settings, private saves: Saves, private on: Hooks) {
    voice.play = on.sound; this.own = new Bag(on.own); this.speak = new SpeakPage(on.speak); this.town = new TownPage(on.town); this.pan = new KitchenPage(on.town); this.el.id = 'page'; this.el.append(this.shade, this.back0); document.body.append(this.el); this.el.addEventListener('pointerover', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b && !b.contains(e.relatedTarget as Node) && !b.classList.contains('cell')) on.sound('tick', 0.22); });
    const free = (e: Event) => (this.page === 'create' && !(e.target as HTMLElement).closest('.panel, button, nav')) || !!(e.target as HTMLElement).closest('.view'); let drag = false; this.el.addEventListener('pointerdown', (e) => { if (free(e)) { drag = true; this.el.setPointerCapture(e.pointerId); } }); this.el.addEventListener('pointermove', (e) => { if (drag) on.turn(e.movementX); }); for (const n of ['pointerup', 'pointercancel']) this.el.addEventListener(n, () => (drag = false)); this.el.addEventListener('wheel', (e) => { if (free(e)) on.near(Math.sign(e.deltaY)); }, { passive: true });
    document.addEventListener('fullscreenchange', () => { if (this.page === 'title' || this.page === 'settings') this.again(); });
  }
  /** the field behind can't be seen */
  get covers() { return FULL.includes(this.page); }
  /** puts a page on the screen. The old one leaves while the new one comes in */
  private show(p: Page, kids: Node[], still = false) {
    const old = this.leaf, box = h('div', `leaf ${p}${still ? ' still' : ''}`, ...kids); this.el.className = `on ${p}`; this.shade.className = `shade ${p === 'pause' || p === 'dead' || p === 'how' ? p : p === 'board' || p === 'table' || p === 'pan' || p === 'paper' ? 'how' : ''}`; this.back0.classList.toggle('on', FULL.includes(p)); if (old) { if (still) old.remove(); else { old.classList.add('bye'); setTimeout(() => old.remove(), 170); } } this.leaf = box; this.el.append(box); return box;
  }
  open(p: Page) {
    if (SIDE.includes(p) && (this.page === 'title' || this.page === 'pause')) this.from = this.page; const was = this.mine; this.page = p; if (was && !this.mine) this.own.shut(); this.chart = null; this.sure = false; if (p === 'controls') { this.setPage = 'controls'; p = this.page = 'settings'; }
    if (OWN.includes(p as OwnPage)) { const o = this.own.open(p as OwnPage, true); this.show(p, [o], was); this.el.classList.add('own-page'); this.fitOwn(o); return; }
    if (p === 'none') { this.el.className = ''; this.shade.className = 'shade'; this.back0.classList.remove('on'); const old = this.leaf; this.leaf = null; if (old) { old.classList.add('bye'); setTimeout(() => old.remove(), 170); } return; }
    const e = this.show(p, this.kids(p as Plain)); (e.querySelector('.first') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  private kids(p: Plain): Node[] { return ({ title: () => this.title(), roster: () => this.roster(), create: () => this.create(), how: () => this.how(), pause: () => this.pause(), settings: () => this.settings(), controls: () => this.settings(), dead: () => this.dead(), map: () => this.map(), talk: () => this.speak.open(this.talk!), board: () => this.town.open('board'), table: () => this.town.open('table'), pan: () => this.pan.open(), paper: () => this.sheet() }[p]().filter(Boolean)) as Node[]; }
  /** something with writing on it */
  show1(id: string) { this.read = id; this.open('paper'); }
  private sheet(): Kid[] { return [h('div', 'held', paper(this.read), button(WILD_TEXT.papers.close, this.on.resume, { key: TEXT.keys.use, cls: 'first' }))]; }
  /** a conversation begins */
  say(t: Talking) { this.talk = t; this.open('talk'); }
  /** the same page with something changed: no entrance, and the focus stays where it was */
  private again() { const k = (document.activeElement as HTMLElement | null)?.dataset?.k, at = this.leaf?.querySelector('.scroll')?.scrollTop ?? 0; this.show(this.page, this.kids(this.page as Plain), true); const s = this.leaf!.querySelector('.scroll'); if (s) s.scrollTop = at; if (k) (this.leaf!.querySelector(`[data-k="${k}"]`) as HTMLElement | null)?.focus({ preventScroll: true }); }
  /** the bag, the character page or the cart is open */
  get mine() { return OWN.includes(this.page as OwnPage); }
  /** these pages are 184 rem wide and shrink as a whole on narrow screens */
  private fitOwn(o: HTMLElement) { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); o.style.zoom = String(Math.min(1, innerWidth / rem / 188, innerHeight / rem / 106)); }
  /** Esc: one step back, never a dead end */
  back(): boolean { const p = this.page; if (p === 'settings' || p === 'roster' || (p === 'how' && !this.hero)) { voice.play('press'); this.open(this.from); return true; } if (p === 'pause' || p === 'map' || p === 'board' || p === 'table' || p === 'pan' || p === 'paper') { this.on.resume(); return true; } if (p === 'create') { this.on.create(false); this.open('title'); return true; } return p !== 'none'; }
  /** Q and E turn the pages */
  key(c: string, again = false): boolean { if (this.page === 'talk') return this.speak.key(c); if (this.page === 'pan') return this.pan.key(c, again); if (this.page === 'paper') { if ((c === 'KeyF' || c === 'Space') && !again) { this.on.resume(); return true; } return false; } if (this.page === 'board' || this.page === 'table') return this.town.key(c); const d = c === 'KeyQ' ? -1 : c === 'KeyE' ? 1 : 0; if (!d) return false; if (this.page === 'settings') { this.setPage = beside(SET_PAGES, this.setPage, d); voice.play('press', 0.3); this.turnSet(); return true; } if (this.page === 'create') { this.toPart(beside(PARTS, this.part, d)); return true; } if (this.page === 'map') { const L = this.lands; if (L.length > 1) { voice.play('press', 0.3); this.toLand(beside(L.map((id) => ({ id })), this.on.map.view, d)); } return true; } return false; }

  // ---------- title
  private title(): Kid[] {
    const c = this.saves.last, dock = (t: string, sign: Sign, f: () => void) => { const b = h('button', 'dock', h('span', 'win', glyph(sign)), h('span', 'band', t)) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { voice.play('press'); f(); }; return b; }; const fresh = () => (this.saves.full ? this.open('roster') : this.make()), wide = !!document.fullscreenElement;
    const card = h('button', 'front first', c ? portrait(c) : h('span', 'pic four', ...CLASSES.map(crest)), h('span', 'words', h('strong', '', c ? M.go : M.fresh), h('span', '', c ? M.who(nameIt(c), TEXT.classes[c.look.cls].name, levelOf(c)) : TEXT.create.title))) as HTMLButtonElement; card.type = 'button'; card.onclick = () => { voice.play('press'); if (c) this.on.play(c); else this.make(); };
    return [h('div', 'home', h('div', 'logo'), h('div', 'lift', card)), h('div', 'docks', c && dock(M.fresh, 'plus', fresh), dock(M.roster, 'folk', () => this.open('roster')), dock(M.settings, 'gear', () => this.open('settings')), dock(M.controls, 'keys', () => this.open('controls')), dock(wide ? M.small : M.wide, 'screen', () => this.wide()))];
  }
  private wide() { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => voice.play('denied')); }

  // ---------- characters
  private roster(): Kid[] {
    const T = TEXT.roster, F = BAG_TEXT.file, L = this.saves.file.list; let at = L.find((c) => c.id === this.chosen) ?? this.saves.last ?? L[0] ?? null; const side = h('div', 'shown'), file = h('input') as HTMLInputElement; file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.onchange = () => void file.files?.[0]?.text().then((t) => { const c = unpack(t), n = c && this.saves.take(c); this.news = !c ? F.bad : !n ? F.full : F.done(nameIt(n)); if (n) this.chosen = n.id; this.again(); });
    const row = (c: Character) => { const b = h('button', `folk${c === at ? ' on' : ''}`, portrait(c), h('span', 'words', h('strong', '', nameIt(c)), h('span', '', `${TEXT.classes[c.look.cls].name}`), h('span', 'two', h('span', '', T.level(levelOf(c))), h('span', '', T.time(c.secs))))) as HTMLButtonElement; b.type = 'button'; b.dataset.k = c.id; b.onclick = () => { voice.play('tick'); at = c; this.chosen = c.id; this.sure = false; for (const q of b.parentElement!.children) q.classList.toggle('on', q === b); tell(); }; b.ondblclick = () => this.on.play(c); return b; };
    const tell = () => { const c = at; if (!c) { swap(side, h('p', 'soft', T.nobody)); return; } const w = c.gear.worn.weapon, save = () => { const a = h('a') as HTMLAnchorElement; a.href = URL.createObjectURL(new Blob([pack(c)], { type: 'application/json' })); a.download = `hollow-crown-${nameIt(c).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
      swap(side, h('div', 'window', portrait(c)), h('div', 'about', h('h2', '', nameIt(c)), h('p', 'gilt', `${TEXT.classes[c.look.cls].name}. ${T.level(levelOf(c))}`), w && h('p', 'soft', `${T.worn}: ${nameOf(w)}`)), this.sure ? h('div', 'acts', h('p', 'warn', T.sure(nameIt(c))), button(T.no, () => { this.sure = false; tell(); }, { cls: 'on' }), button(T.yes, () => { this.saves.drop(c.id); Faces.drop(c.id); this.sure = false; this.chosen = ''; if (!this.saves.file.list.length) this.open('title'); else this.again(); }, { cls: 'x' })) : h('div', 'acts', button(M.play, () => this.on.play(c), { cls: 'on first' }), button(F.save, save, { sign: 'save', cls: 'file' }), button(T.drop, () => { this.sure = true; tell(); }, { sign: 'bin', cls: 'x' }))); }; tell();
    const more = L.length < SLOTS && (() => { const b = h('button', 'folk room', h('span', 'pic none', glyph('plus')), h('span', 'words', h('strong', '', M.fresh), h('span', '', T.room))) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { voice.play('press'); this.make(); }; return b; })(), news = this.news; this.news = '';
    return [h('header', '', h('h1', '', T.title), rule('knot')), h('div', 'cols', h('div', 'scroll list', ...L.map(row), more), side), h('footer', '', button(M.back, () => this.back(), { key: 'Esc' }), button(F.load, () => file.click(), { sign: 'load' }), (news || (L.length >= SLOTS && T.full)) && h('p', 'news', news || T.full)), file];
  }

  // ---------- creation
  /** the creation page shows the hero without armour. Only for looking, nothing remembers it */
  plain = false; private left!: HTMLElement; private right!: HTMLElement; private icons!: HTMLElement;
  private make() { this.plain = false; this.part = 'body'; this.look = { ...surprise(CLASSES[Math.floor(Math.random() * CLASSES.length)]!) }; const L = this.look; Object.assign(L, DEFAULT[L.cls], { name: this.anyName(DEFAULT[L.cls].body) }); this.named = false; this.on.create(true); this.on.look(L, true); this.open('create'); }
  /** a name to begin with that suits the body and isn't taken yet */
  private anyName(body: number) { const used = new Set(this.saves.file.list.map((c) => c.look.name)), all = TEXT.names.filter((n) => TEXT.anyones.includes(n) || TEXT.hers.includes(n) === (body === 1)), free = all.filter((n) => !used.has(n)), from = free.length ? free : all; return from[Math.floor(Math.random() * from.length)]!; }
  private toPart(p: Part) { const face = (q: Part) => q === 'face' || q === 'hair' || q === 'beard'; if (face(p) !== face(this.part)) this.on.near(face(p) ? -9 : 9); this.part = p; voice.play('press', 0.3); const n = this.partTabs(); this.icons.replaceWith(n); this.icons = n; this.fillPart(true); }
  private partTabs() { return tabs(PARTS, this.part, (p) => this.toPart(p), { cls: 'icons' }); }
  private create(): Kid[] {
    const T = TEXT.create, L = this.look; this.left = h('div', 'panel tiltl'); this.right = h('div', 'panel tiltr'); this.icons = this.partTabs(); this.fillWho(); this.fillPart(false);
    const done = button(T.done, () => { L.name = L.name.trim() || this.anyName(L.body); this.hero = this.saves.add({ ...L }); this.on.pose(this.hero.id); this.on.create(false); this.open('how'); }, { cls: 'on large' }), lucky = button(T.surprise, () => { const s = surprise(L.cls); s.name = this.named ? L.name : this.anyName(s.body); Object.assign(L, s); this.on.look(L, false); this.fillWho(); this.fillPart(false); }, { sign: 'dice' });
    return [this.icons, this.left, h('div', 'mid', h('span', 'tip', T.turn), h('div', 'rowb', button(M.back, () => this.back(), { key: 'Esc' }), done, lucky)), this.right];
  }
  private pick(o: Partial<Look>, sound = 'tick') { const L = this.look; let who = false; if (o.body !== undefined && o.body !== L.body) { /* the two hairstyles from the model sheets go with their bodies */ if (L.hair === 9 + L.body) o.hair = 9 + o.body; if (!this.named) { o.name = this.anyName(o.body); who = true; } } Object.assign(L, o); voice.play(sound); this.on.look(L, false); if (who) this.fillWho(); this.fillPart(false); }
  private fillWho() {
    const T = TEXT.create, L = this.look, X = TEXT.classes, cls = CLASSES.map((c) => { const b = h('button', 'cls' + (L.cls === c ? ' on' : ''), crest(c), h('strong', '', X[c].name)) as HTMLButtonElement; b.type = 'button'; b.dataset.k = 'cls' + c; b.onclick = () => { if (L.cls === c) { this.on.look(L, true); return; } voice.play('press'); const keep = this.named ? L.name : this.anyName(DEFAULT[c].body); Object.assign(L, { ...DEFAULT[c], name: keep }); this.on.look(L, true); this.fillWho(); this.fillPart(false); }; return b; });
    const name = h('input', 'name') as HTMLInputElement; name.maxLength = 18; name.value = L.name; name.placeholder = T.name; name.spellcheck = false; name.oninput = () => { L.name = name.value.replace(/\s+/g, ' ').trimStart(); this.named = true; }; name.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') name.blur(); };
    this.left.replaceChildren(h('h1', '', T.title), rule('vee'), heading(T.name), name, heading(T.cls), h('div', 'four', ...cls), h('div', 'inset', h('strong', '', X[L.cls].line), h('p', '', `${X[L.cls].gauge}: ${X[L.cls].gaugeText}`)));
  }
  private fillPart(fresh: boolean) {
    const T = TEXT.create, L = this.look, k0 = (document.activeElement as HTMLElement | null)?.dataset?.k, P: Kid[] = [h('h2', '', PARTS.find((p) => p.id === this.part)!.t), rule('vee')];
    const pick = (o: Partial<Look>) => this.pick(o), row = (t: string, e: Node) => h('div', 'row', h('span', '', t), e);
    if (this.part === 'body') P.push(row(T.body, choice(T.bodies, L.body, (v) => this.pick({ body: v as 0 | 1 }))), row(T.build, choice(T.builds, L.build, (v) => this.pick({ build: v as 0 | 1 | 2 }))), row(T.tall, choice(T.talls, L.tall, (v) => this.pick({ tall: v as 0 | 1 | 2 }))), heading(T.skin), dots('skin', SKINS, L, pick)); else if (this.part === 'face') P.push(heads('face', FACE_ORDER(FACES), L, pick), heading(T.skin), dots('skin', SKINS, L, pick)); else if (this.part === 'hair') P.push(heads('hair', HAIR_ORDER(HAIRS), L, pick), heading(T.hue), dots('hue', HUES, L, pick)); else if (this.part === 'beard') P.push(heads('beard', BEARD_ORDER(BEARDS), L, pick), heading(T.hue), dots('hue', HUES, L, pick));
    else P.push(heading(T.cloth), dots('cloth', CLOTHS, L, pick), heading(T.hue), dots('hue', HUES, L, pick), rule('vee'), row(T.armour, toggle(!this.plain, (v) => { this.plain = !v; this.pick({}); }, T.show)), row(T.helm, toggle(L.helm, (v) => this.pick({ helm: v }), T.show)));
    if (fresh) swap(this.right, ...P); else this.right.replaceChildren(...(P.filter(Boolean) as Node[])); if (k0) (this.right.querySelector(`[data-k="${k0}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  private how(): Kid[] {
    const c = this.hero?.look.cls ?? this.on.cls(), C = TEXT.classes[c]; document.documentElement.dataset.cls = c; const go = this.hero, { arm, keys } = go ? { arm: WEAPONS[go.gear.worn.weapon!.base]!.arm, keys: go.grown.keys } : this.on.hands(), A = ARM_TEXT[arm], one = (k: Spot, n: TileName, a: string, ...b: string[]) => { const t = h('div', 'tile'); t.innerHTML = `<u style="${tile(c, n)}"></u><b>${key(k)}</b>`; return h('div', 'skill', t, h('div', '', h('strong', '', a), h('p', '', b.filter(Boolean).join(' ')))); }, [q, e, r] = SKILL_KEYS.map((k) => one(k, keys[k], ...ABILITY_TEXT[keys[k]]));
    return [h('div', 'panel howto', h('h1', '', TEXT.how.title(C.name)), h('p', 'gauge', `${C.gauge}: ${C.gaugeText}`), rule('knot'), h('div', 'grid', one('light', `light.${arm}`, A.name, A.light, LIGHT_TOO[c](arm)), q!, one('heavy', `heavy.${arm}`, ...A.heavy, HEAVY_TOO[c](arm)), e!, one('dash', 'dash', TEXT.dash[0]!, TEXT.dash[1]!), r!, one('flask', 'flask', TEXT.flask[0]!, TEXT.flask[1]!)), h('div', 'rowb', go ? button(TEXT.how.go, () => { this.hero = null; this.on.play(go); }, { cls: 'on large first' }) : button(M.back, () => this.back(), { cls: 'first', key: 'Esc' })))];
  }

  // ---------- during play
  private pause(): Kid[] { const row = (t: string, f: () => void, first = false) => { const b = h('button', `line${first ? ' first' : ''}`, h('span', '', t)) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { voice.play('press'); f(); }; return b; }; return [h('div', 'aside', h('h1', '', M.paused), rule('knot'), glide(h('div', 'lines', row(this.on.duel() ? DUEL_TEXT.goOn : M.resume, this.on.resume, true), this.on.duel() ? row(DUEL_TEXT.giveUp, this.on.duel()!) : row(M.map, () => this.open('map')), this.on.duel() ? null : row(M.how, () => this.open('how')), row(M.settings, () => this.open('settings')), row(M.controls, () => this.open('controls')), row(M.leave, this.on.leave)), '.line'))]; }
  private dead(): Kid[] { return [h('div', 'fallen', h('div', 'banner', h('h1', '', TEXT.dead)), h('p', '', TEXT.deadNote[this.on.home()]), button(TEXT.up, this.on.up, { cls: 'on large first', key: TEXT.keys.dash }))]; }
  /** regions you have been to. Under a roof the map shows what is outside */
  private get lands(): LandId[] { const C = this.on.map; if (LANDS[C.view].inside && !LANDS[C.view].deep) C.view = LANDS[C.view].gates[0]!.to; return C.lands.filter((l) => C.been(l) || l === C.view); }
  private toLand(l: LandId) { this.on.map.view = l; this.again(); this.chart = this.leaf!.querySelector('canvas'); }
  private map(): Kid[] {
    const T = TEXT.chart, C = this.on.map, L = this.lands, at = C.view, cv = h('canvas') as HTMLCanvasElement; this.chart = cv; cv.style.aspectRatio = String(C.aspect); const G = this.on.town.fight(), under = (e: MouseEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; C.over = null; cv.onmousemove = (e) => { const o = C.rest(...under(e), G); if (o !== C.over) { C.over = o; if (o) voice.play('tick', 0.3); } cv.style.cursor = o ? 'pointer' : ''; }; cv.onmouseleave = () => { C.over = null; }; cv.onclick = (e) => { const p = under(e), o = C.rest(...p, G); if (o) { if (G.mayGo(o)) { voice.play('press'); this.on.go(o); } else voice.play('denied', 0.4); return; } voice.play('press'); this.on.mark(...p); }; const pins: Pin[] = LANDS[at].peace ? ['you', 'new', 'back', 'way', 'board', 'smith', 'trade', 'inn', 'mark'] : ['you', 'back', 'folk', 'elite', 'quiet', 'rest', 'chest', 'way', ...(at === G.at && G.happen.wagon ? ['wagon' as const] : []), ...(at === G.at && G.hunt.trail && (G.hunt.trail.at > 0 || G.story.done.has('button')) ? ['trail' as const] : []), 'mark']; const word = (p: Pin) => (p === 'elite' ? T.elites[at] ?? T.elite : p === 'folk' && LANDS[at].deep ? T.bugs : T[p]);
    requestAnimationFrame(() => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }); return [L.length > 1 && tabs(L.map((id) => ({ id, t: TOWN_TEXT.land[id][0] })), at, (l) => this.toLand(l)), h('div', 'chart', h('div', 'board', cv), h('div', 'legend', h('h1', '', TOWN_TEXT.land[at][0]), h('p', 'gilt', TOWN_TEXT.land[at][1]), rule('vee'), h('div', 'key', ...pins.flatMap((p) => { const e = h('i'); e.style.backgroundPosition = `${(PIN[p] / (PINS - 1)) * 100}% 0`; return [e, h('span', '', word(p))]; })), this.secrets(at), h('p', 'gilt', T.hint), h('p', 'gilt', TEXT.goHint), button(T.close, this.on.resume, { key: 'Esc', cls: 'first' })))];
  }

  /** what there is to find in a region, and how much of it you have */
  private secrets(at: LandId) { const H = Object.values(SECRETS).find((o) => o.lands.includes(at)); if (!H) return false; const C = this.on.town.fight().craft, X = WILD_TEXT.secrets, sum = (n: string) => H.lands.reduce((a, l) => a + C.tally(`${l}:${n}`), 0), row = (t: string, n: number, of: number) => h('div', n >= of ? 'all' : '', h('span', '', t), h('b', '', `${n} / ${of}`)); return h('div', 'secrets', h('h3', '', h('span', '', X.title[stretch(at)])), row(X.doll, sum('doll'), H.dolls), row(X.page, sum('page'), H.pages), row(X.draw, sum('dig'), H.drawings), row(X.hide, H.hides.filter((n) => C.found.has(n)).length, H.hides.length), h('p', 'soft', X.line)); }

  // ---------- settings
  private setBox!: HTMLElement; private help!: HTMLElement; private setTabs!: HTMLElement;
  private turnSet() { const t = this.settingTabs(); this.setTabs.replaceWith(t); this.setTabs = t; this.fillSet(); }
  private settingTabs() { return tabs(SET_PAGES, this.setPage, (p) => { this.setPage = p; this.turnSet(); }); }
  private settings(): Kid[] { this.setTabs = this.settingTabs(); this.setBox = h('div', 'scroll sets'); this.help = h('p', 'help'); this.fillSet(); return [h('header', '', this.setTabs), h('div', 'cols', this.setBox, this.help), h('footer', '', button(M.back, () => this.back(), { key: 'Esc' }))]; }
  private fillSet() {
    const s = this.set, H = S.head, box: Kid[] = [], say = (t: string) => { if (this.help.textContent !== t) swap(this.help, t); }, row = (T: readonly string[], c: Node) => { const r = h('div', 'set', h('span', 'light'), h('span', 'n', T[0]!), c); r.addEventListener('pointerenter', () => { for (const q of this.setBox.querySelectorAll('.set.at')) q.classList.remove('at'); r.classList.add('at'); say(T[1]!); }); r.addEventListener('focusin', () => { for (const q of this.setBox.querySelectorAll('.set.at')) q.classList.remove('at'); r.classList.add('at'); say(T[1]!); }); box.push(r); };
    const slide = (k: 'zoom' | 'tilt' | 'shake' | 'hitStop' | 'flash' | 'hud' | 'hudWidth' | 'master' | 'effects' | 'world' | 'music', lo: number, hi: number) => row(S[k], slider(s[k], lo, hi, (v) => { s[k] = v; this.on.change(k); }, k === 'tilt' ? S.degrees : S.percent, k === 'tilt' ? 1 : 0.05)), tick = (k: 'autoRes' | 'numbers' | 'bars') => row(S[k], toggle(s[k], (v) => { s[k] = v; this.on.change(k); }, S.on)), head = (t: string) => { if (box.length) box.push(rule('vee')); box.push(h('h3', '', h('span', '', t))); };
    if (this.setPage === 'picture') { const P = Object.keys(S.presets) as Preset[]; let wait = 0; head(H.quality); row(S.preset, choice(P.map((p) => S.presets[p]), P.indexOf(s.preset), (i) => { clearTimeout(wait); wait = window.setTimeout(() => { if (this.set.preset === P[i]) return; this.set.preset = P[i]!; this.on.change('preset'); }, 900); })); tick('autoRes'); row(S.full, toggle(!!document.fullscreenElement, () => this.wide(), S.on)); head(H.layout); slide('hud', 0.8, 1.5); slide('hudWidth', 0.7, 1.6); head(H.camera); slide('tilt', 38, 60); slide('zoom', 0.8, 1.25); }
    else if (this.setPage === 'feel') { head(H.impact); slide('shake', 0, 1.5); slide('hitStop', 0, 1.5); slide('flash', 0, 1); head(H.read); tick('numbers'); tick('bars'); head(DUEL_TEXT.duels); row(DUEL_TEXT.auto as [string, string], toggle(s.auto, (v) => { s.auto = v; this.on.change('auto'); }, [DUEL_TEXT.hand, DUEL_TEXT.autoWord])); }
    else if (this.setPage === 'sound') { head(H.levels); slide('master', 0, 1); slide('effects', 0, 1.5); slide('world', 0, 1.5); slide('music', 0, 1.5); }
    else { head(H.all); box.push(h('div', 'keys', ...TEXT.controls.map(([a, d]) => h('div', '', h('span', '', ...a.split('  ').map((k) => cap(k))), h('span', '', d))))); }
    swap(this.setBox, ...box); swap(this.help, ''); const f = this.setBox.querySelector('.set'); if (f) { f.classList.add('at'); const T = { picture: S.preset, feel: S.shake, sound: S.master, controls: S.zoom }[this.setPage]; this.help.textContent = T[1]!; }
  }
}
