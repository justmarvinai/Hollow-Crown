/** Every page that is not the fight itself: title, characters, creation, how you fight, pause, settings, map. */
import { BEARDS, CLASSES, CLOTHS, DEFAULT, FACES, HAIRS, HUES, SKINS, surprise, type Cls, type Look } from '../content/look';
import { SKILL_KEYS } from '../content/abilities';
import type { ArmId } from '../content/arms';
import { WEAPONS } from '../content/items';
import { TEXT } from '../content/text';
import { ABILITY_TEXT, ARM_TEXT, HEAVY_TOO, LIGHT_TOO } from '../content/text/skills';
import type { Keys } from '../sim/growth';
import { BAG_TEXT } from '../content/text/bag';
import type { Settings } from '../app/settings';
import { pack, SLOTS, unpack, type Character, type Saves } from '../app/save';
import { sky, tile, type Spot, type TileName } from './art';
import { Bag, type Own, type OwnPage } from './bag';
import { cap } from './hud';
import { PINS, type Pin } from './chart';

const OWN: OwnPage[] = ['bag', 'char', 'skills', 'stall', 'rack'];
export type Page = 'none' | 'title' | 'roster' | 'create' | 'how' | 'pause' | 'settings' | 'controls' | 'dead' | 'map' | OwnPage;
export type Hooks = { /** what is in the hero's hands, and on the keys */ hands: () => { arm: ArmId; keys: Keys }; play: (c: Character) => void; resume: () => void; leave: () => void; up: () => void; change: (k: keyof Settings) => void; sound: (n: string) => void; look: (l: Look, fresh: boolean) => void; turn: (dx: number) => void; near: (d: number) => void; create: (on: boolean) => void; mark: (u: number, v: number) => void; cls: () => Cls; home: () => 'cart' | 'candles'; own: Own };
type Kid = Node | string | null | undefined | false;
const h = (tag: string, cls = '', ...kids: Kid[]) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e; };
const M = TEXT.menu;
const crest = (c: Cls) => { const e = h('span', 'crest'); e.style.backgroundImage = sky('crest_' + c); return e; };

export class Menus {
  private el = h('div'); page: Page = 'none'; private from: Page = 'pause'; private look: Look = { ...DEFAULT.warden }; private named = false; private hero: Character | null = null; chart: HTMLCanvasElement | null = null; private sure = ''; private news = ''; readonly own: Bag;
  constructor(private set: Settings, private saves: Saves, private on: Hooks) {
    this.own = new Bag(on.own); this.el.id = 'page'; document.body.append(this.el); this.el.addEventListener('pointerover', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b && !b.contains(e.relatedTarget as Node) && !b.classList.contains('cell')) on.sound('tick'); });
    let drag = false; this.el.addEventListener('pointerdown', (e) => { if ((this.page === 'create' && !(e.target as HTMLElement).closest('.panel, button')) || (e.target as HTMLElement).closest('.view')) { drag = true; this.el.setPointerCapture(e.pointerId); } }); this.el.addEventListener('pointermove', (e) => { if (drag) on.turn(e.movementX); }); for (const n of ['pointerup', 'pointercancel']) this.el.addEventListener(n, () => (drag = false)); this.el.addEventListener('wheel', (e) => { if ((this.page === 'create' && !(e.target as HTMLElement).closest('.panel')) || (e.target as HTMLElement).closest('.view')) on.near(Math.sign(e.deltaY)); }, { passive: true });
  }
  private btn(t: string, f: () => void, c = 'b') { const b = h('button', c, t) as HTMLButtonElement; b.type = 'button'; b.onclick = () => { this.on.sound('press'); f(); }; return b; }
  private panel(cls: string, title: string, ...kids: Kid[]) { return h('div', 'panel ' + cls, h('div', 'top'), title && h('h2', '', title), title && h('div', 'rule'), ...kids); }
  open(p: Page) {
    if (p === 'settings' || p === 'controls' || p === 'how' || p === 'roster') { if (this.page === 'title' || this.page === 'pause') this.from = this.page; } const was = this.mine; this.page = p; if (was && !this.mine) this.own.shut(); this.chart = null; const e = this.el; if (OWN.includes(p as OwnPage)) { e.className = 'on own-page'; const o = this.own.open(p as OwnPage, true); e.replaceChildren(o); this.fitOwn(o); return; } e.className = p === 'none' ? '' : `on ${p}${p === 'title' || p === 'create' ? '' : ' dim'}`; e.replaceChildren(); if (p === 'none') return;
    const kids = { title: () => this.title(), roster: () => this.roster(), create: () => this.create(), how: () => this.how(), pause: () => this.pause(), settings: () => this.settings(), controls: () => this.controls(), dead: () => this.dead(), map: () => this.map() }[p as Exclude<Page, 'none' | OwnPage>](); e.append(...kids); (e.querySelector('.first') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  /** the bag, the character page or the cart is open */
  get mine() { return OWN.includes(this.page as OwnPage); }
  /** these pages are 176 rem wide and shrink as a whole on narrow screens */
  private fitOwn(o: HTMLElement) { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); o.style.zoom = String(Math.min(1, innerWidth / rem / 184, innerHeight / rem / 103)); }
  /** Esc: one step back, never a dead end */
  back(): boolean { const p = this.page; if (p === 'settings' || p === 'controls' || p === 'roster' || (p === 'how' && !this.hero)) { this.on.sound('press'); this.open(this.from); return true; } if (p === 'pause' || p === 'map') { this.on.resume(); return true; } if (p === 'create') { this.on.create(false); this.open('title'); return true; } return p !== 'none'; }

  private title() {
    const c = this.saves.last; const go = c ? this.btn(M.carry(c.look.name || TEXT.classes[c.look.cls].name), () => this.on.play(c), 'b big first') : this.btn(M.fresh, () => this.make(), 'b big first');
    return [h('div', 'home', h('div', 'logo'), h('div', 'col', go, c && this.btn(M.fresh, () => (this.saves.full ? this.open('roster') : this.make())), this.btn(M.roster, () => this.open('roster')), this.btn(M.settings, () => this.open('settings')), this.btn(M.controls, () => this.open('controls'))))];
  }
  /** the creation page shows the hero without armour. Only for looking, nothing remembers it */
  plain = false;
  private make() { this.plain = false; this.look = { ...surprise(CLASSES[Math.floor(Math.random() * 3)]!) }; const L = this.look; Object.assign(L, DEFAULT[L.cls], { name: this.anyName(DEFAULT[L.cls].body) }); this.named = false; this.on.create(true); this.on.look(L, true); this.open('create'); }
  /** a name to begin with that suits the body and isn't taken yet */
  private anyName(body: number) { const used = new Set(this.saves.file.list.map((c) => c.look.name)), all = TEXT.names.filter((n) => TEXT.anyones.includes(n) || TEXT.hers.includes(n) === (body === 1)), free = all.filter((n) => !used.has(n)), from = free.length ? free : all; return from[Math.floor(Math.random() * from.length)]!; }
  private roster() {
    const T = TEXT.roster, F = BAG_TEXT.file, rows = this.saves.file.list.map((c) => { const n = c.look.name || TEXT.classes[c.look.cls].name, sure = this.sure === c.id; return h('div', 'folk', crest(c.look.cls), h('div', '', h('strong', '', sure ? T.sure(n) : n), h('span', 'soft', `${TEXT.classes[c.look.cls].name}. ${TEXT.day(c.day)}`)), sure ? this.btn(T.no, () => { this.sure = ''; this.open('roster'); }) : this.btn(M.carry('').trim().split(' ')[0]!, () => this.on.play(c)), this.btn(sure ? T.yes : T.drop, () => { if (sure) { this.saves.drop(c.id); this.sure = ''; if (!this.saves.file.list.length) return this.open('title'); } else this.sure = c.id; this.open('roster'); }, 'x'), !sure && this.btn(F.save, () => { const a = h('a') as HTMLAnchorElement; a.href = URL.createObjectURL(new Blob([pack(c)], { type: 'application/json' })); a.download = `hollow-crown-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }, 'x file')); });
    const file = h('input') as HTMLInputElement; file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.onchange = () => void file.files?.[0]?.text().then((t) => { const c = unpack(t), n = c && this.saves.take(c); this.news = !c ? F.bad : !n ? F.full : F.done(n.look.name || TEXT.classes[n.look.cls].name); this.open('roster'); }); const news = this.news; this.news = '';
    return [this.panel('', T.title, ...rows, !rows.length && h('p', 'soft', T.nobody), news && h('p', 'news', news), file, this.saves.file.list.length >= SLOTS && h('p', 'soft', T.full), h('div', 'rowb', this.btn(M.back, () => { this.sure = ''; this.back(); }, 'b first'), this.btn(F.load, () => file.click())))];
  }

  // ---------- creation ----------
  private create() {
    const T = TEXT.create, L = this.look; const again = () => { const a = document.activeElement as HTMLElement | null, k = a?.dataset.k; this.open('create'); if (k) (this.el.querySelector(`[data-k="${k}"]`) as HTMLElement | null)?.focus({ preventScroll: true }); };
    const pick = (o: Partial<Look>, sound = 'tick') => { if (o.body !== undefined && o.body !== L.body) { /* the two hairstyles from the model sheets go with their bodies */ if (L.hair === 9 + L.body) o.hair = 9 + o.body; if (!this.named) o.name = this.anyName(o.body); } Object.assign(L, o); this.on.sound(sound); this.on.look(L, false); again(); };
    const cls = CLASSES.map((c) => { const b = h('button', 'cls' + (L.cls === c ? ' on' : ''), crest(c), h('div', '', h('strong', '', TEXT.classes[c].name), h('span', '', TEXT.classes[c].line))) as HTMLButtonElement; b.dataset.k = 'cls' + c; b.onclick = () => { if (L.cls === c) { this.on.look(L, true); return; } this.on.sound('press'); const keep = this.named ? L.name : this.anyName(DEFAULT[c].body); Object.assign(L, { ...DEFAULT[c], name: keep }); this.on.look(L, true); again(); }; return b; });
    const name = h('input', 'name') as HTMLInputElement; name.maxLength = 18; name.value = L.name; name.placeholder = T.name; name.spellcheck = false; name.oninput = () => { L.name = name.value.replace(/\s+/g, ' ').trimStart(); this.named = true; }; name.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') name.blur(); };
    const chip = (k: keyof Look, v: number, text: string) => { const b = h('button', 'chip' + (L[k] === v ? ' on' : ''), text); b.dataset.k = k + v; b.onclick = () => pick({ [k]: v }); return b; }, head = (k: 'face' | 'hair' | 'beard', v: number) => { if (v === 0 && k !== 'face') { const b = chip(k, 0, T.none); b.classList.add('pic'); return b; } const i = k === 'face' ? L.body * 3 + v : k === 'hair' ? 5 + v : 15 + v, b = h('button', 'chip pic' + (L[k] === v ? ' on' : ''), h('span')); b.dataset.k = k + v; b.title = `${T[k]} ${k === 'face' ? v + 1 : v}`; (b.firstChild as HTMLElement).style.backgroundPosition = `${((i % 7) / 6) * 100}% ${(Math.floor(i / 7) / 2) * 100}%`; b.onclick = () => { this.on.near(-9); pick({ [k]: v }); }; return b; };
    const dots = (k: 'skin' | 'hue' | 'cloth', C: string[]) => h('div', 'chips', ...C.map((c, i) => { const b = h('button', 'dot' + (L[k] === i ? ' on' : '')); b.dataset.k = k + i; b.title = `${T[k]} ${i + 1}`; b.style.setProperty('--c', c); b.onclick = () => pick({ [k]: i }); return b; })), n = (c: number) => Array.from({ length: c }, (_, i) => i);
    const seg = (k: 'body' | 'build' | 'tall', W: string[]) => h('div', 'seg', ...W.map((t, i) => chip(k, i, t))), helm = h('input') as HTMLInputElement; helm.type = 'checkbox'; helm.checked = L.helm; helm.dataset.k = 'helm'; helm.onchange = () => pick({ helm: helm.checked }); const bare = h('input') as HTMLInputElement; bare.type = 'checkbox'; bare.checked = !this.plain; bare.dataset.k = 'plain'; bare.onchange = () => { this.plain = !bare.checked; pick({}); }; const row = (t: string, e: Node) => h('label', 'row', h('span', '', t), e);
    const done = this.btn(T.done, () => { L.name = L.name.trim() || this.anyName(L.body); this.hero = this.saves.add({ ...L }); this.on.create(false); this.open('how'); }, 'b big'); const lucky = this.btn(T.surprise, () => { const s = surprise(L.cls); s.name = this.named ? L.name : this.anyName(s.body); Object.assign(L, s); this.on.look(L, false); again(); }); lucky.dataset.k = 'lucky';
    return [this.panel('', T.title, ...cls, h('h3', '', T.name), name), h('div', 'mid', h('span', 'tip', T.turn), h('div', 'rowb', this.btn(M.back, () => this.back()), lucky, done)),
      this.panel('', '', row(T.body, seg('body', T.bodies)), row(T.build, seg('build', T.builds)), row(T.tall, seg('tall', T.talls)), h('h3', '', T.face), h('div', 'chips', ...n(FACES).map((i) => head('face', i))), h('h3', '', T.hair), h('div', 'chips', ...[0, 9, 10, ...n(HAIRS).slice(1, 9)].map((i) => head('hair', i))), h('h3', '', T.beard), h('div', 'chips', ...n(BEARDS).map((i) => head('beard', i))), h('h3', '', T.skin), dots('skin', SKINS), h('h3', '', T.hue), dots('hue', HUES), h('h3', '', T.cloth), dots('cloth', CLOTHS), row(T.helm, helm), row(T.armour, bare))];
  }
  private how() {
    const c = this.hero?.look.cls ?? this.on.cls(), C = TEXT.classes[c]; document.documentElement.dataset.cls = c; const go = this.hero, { arm, keys } = go ? { arm: WEAPONS[go.gear.worn.weapon!.base]!.arm, keys: go.grown.keys } : this.on.hands(), A = ARM_TEXT[arm], one = (k: Spot, n: TileName, a: string, ...b: string[]) => { const t = h('div', 'tile'); t.innerHTML = `<u style="${tile(c, n)}"></u><b>${cap(k)}</b>`; return h('div', 'skill', t, h('div', '', h('strong', '', a), h('p', '', b.filter(Boolean).join(' ')))); }, [q, e, r] = SKILL_KEYS.map((k) => one(k, keys[k], ...ABILITY_TEXT[keys[k]]));
    return [this.panel('howto', TEXT.how.title(C.name), h('p', 'gauge', `${C.gauge}: ${C.gaugeText}`), h('div', 'grid', one('light', `light.${arm}`, A.name, A.light, LIGHT_TOO[c](arm)), q!, one('heavy', `heavy.${arm}`, ...A.heavy, HEAVY_TOO[c](arm)), e!, one('dash', 'dash', TEXT.dash[0]!, TEXT.dash[1]!), r!, one('flask', 'flask', TEXT.flask[0]!, TEXT.flask[1]!)), h('div', 'rowb', go ? this.btn(TEXT.how.go, () => { this.hero = null; this.on.play(go); }, 'b big first') : this.btn(M.back, () => this.back(), 'b first')))];
  }

  // ---------- during play ----------
  private pause() { return [this.panel('', M.paused, h('div', 'col', this.btn(M.resume, this.on.resume, 'b first'), this.btn(M.map, () => this.open('map')), this.btn(M.how, () => this.open('how')), this.btn(M.settings, () => this.open('settings')), this.btn(M.controls, () => this.open('controls')), this.btn(M.leave, this.on.leave)))]; }
  private dead() { return [this.panel('', TEXT.dead, h('p', '', TEXT.deadNote(this.on.home() === 'cart')), h('div', 'rowb', this.btn(TEXT.up, this.on.up, 'b big first')))]; }
  private controls() { return [this.panel('', TEXT.menu.controls, h('dl', '', ...TEXT.controls.flatMap(([a, d]) => [h('dt', '', h('b', 'cap', a)), h('dd', '', d)])), h('div', 'rowb', this.btn(M.back, () => this.back(), 'b first')))]; }
  private map() {
    const T = TEXT.chart, cv = h('canvas') as HTMLCanvasElement; this.chart = cv; cv.onclick = (e) => { const r = cv.getBoundingClientRect(); this.on.sound('press'); this.on.mark((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }; const pins: Pin[] = ['you', 'rest', 'folk', 'elite', 'quiet', 'mark', 'chest'];
    requestAnimationFrame(() => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }); return [this.panel('chart-page', '', h('div', 'chart', cv, h('aside', '', h('h2', '', T.title), h('div', 'key', ...pins.flatMap((p, i) => { const e = h('i'); e.style.backgroundPosition = `${(i / (PINS - 1)) * 100}% 0`; return [e, h('span', '', T[p])]; })), h('p', 'soft', T.hint), h('div', 'rowb', this.btn(T.close, this.on.resume, 'b first')))))];
  }
  private settings() {
    const S = TEXT.set, box = h('div', 'scroll'); box.style.cssText = 'max-height:70vh;width:62rem'; const row = (t: string, c: Node) => box.append(h('label', 'row', h('span', '', t), c)), head = (t: string) => box.append(h('h3', '', t));
    const slide = (t: string, k: keyof Settings, lo = 0, hi = 1.5) => { const i = h('input') as HTMLInputElement, o = h('output'); i.type = 'range'; i.min = String(lo); i.max = String(hi); i.step = '0.05'; i.value = String(this.set[k]); const show = () => (o.textContent = `${Math.round(+i.value * 100)}%`); show(); i.oninput = () => { (this.set as any)[k] = +i.value; show(); this.on.change(k); }; row(t, h('span', '', i, o)); }, tick = (t: string, k: keyof Settings) => { const i = h('input') as HTMLInputElement; i.type = 'checkbox'; i.checked = !!this.set[k]; i.onchange = () => { (this.set as any)[k] = i.checked; this.on.change(k); this.on.sound('tick'); }; row(t, i); };
    head(S.picture); const seg = h('div', 'seg'); for (const k of ['low', 'medium', 'high', 'ultra'] as const) seg.append(this.btn(S.presets[k], () => { if (this.set.preset === k) return; this.set.preset = k; this.on.change('preset'); }, 'chip' + (this.set.preset === k ? ' on' : ''))); row(S.preset, seg); box.append(h('p', 'soft', S.presetNote)); tick(S.autoRes, 'autoRes'); slide(S.zoom, 'zoom', 0.8, 1.25);
    head(S.feel); slide(S.shake, 'shake', 0, 1.5); slide(S.hitStop, 'hitStop', 0, 1.5); slide(S.flash, 'flash', 0, 1); tick(S.numbers, 'numbers'); tick(S.bars, 'bars'); head(S.screen); slide(S.hud, 'hud', 0.8, 1.5); slide(S.hudWidth, 'hudWidth', 0.7, 1.6); head(S.sound); slide(S.master, 'master', 0, 1); slide(S.effects, 'effects', 0, 1.5); slide(S.world, 'world', 0, 1.5);
    return [this.panel('', TEXT.menu.settings, box, h('div', 'rowb', this.btn(M.back, () => this.back(), 'b first')))];
  }
}
