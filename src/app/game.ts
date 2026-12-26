/** The loop: read input, step the rules at a fixed rate, show the result. Also which page of the game you are on. */
import * as THREE from 'three/webgpu';
import type { V } from '../anim/v3';
import { Sound } from '../audio/audio';
import { DEFAULT, type Look } from '../content/look';
import { ahead } from '../render/assets';
import { PRESETS, Stage } from '../render/stage';
import { height, land, START, type LandId } from '../sim/field';
import { Fight, STEP, type Input } from '../sim/fight';
import { Gear, type Worn } from '../sim/gear';
import { Growth } from '../sim/growth';
import { RESTS, type HomeId } from '../content/packs';
import { clamp, damp, wrap } from '../sim/math';
import { fetchArt, fetchMap, fetchRest } from '../ui/art';
import { Chart } from '../ui/chart';
import { DuelHud } from '../ui/duel';
import { Hud } from '../ui/hud';
import { Menus } from '../ui/menu';
import { Faces } from './faces';
import { Pace } from './pace';
import { Perf } from '../ui/perf';
import { modelsOf } from '../content/fit';
import type { OwnPage, Place } from '../ui/bag';
import type { MateId, Stance } from '../content/mates';
import { BED, type FolkId, type TraderId } from '../content/town';
import { Talking } from '../sim/talk';
import type { Ev } from '../sim/bodies';
import { Bout } from './bout';
import { Duels } from './duels';
import { closeup } from './closeup';
import { Controls } from './input';
import { RideView } from '../ui/ride';
import { Bench } from './bench';
import { Road } from './road';
import { Room } from './room';
import { Saves, type Character } from './save';
import { loadSettings, saveSettings, type Preset } from './settings';
import { Show } from './show';

const seed = () => (Date.now() & 0xffff) + 1, REST: Input = { mx: 0, mz: 0, ax: 0, az: 0, light: false, heavy: false, press: {} };
/** where the camera stands on the pages outside the fight, measured from the hero's feet */
const VIEW: Record<'title' | 'body' | 'face', { from: V; at: V; fov: number }> = { title: { from: [-1.75, 1.42, 4.7], at: [-1.0, 1.62, -1.2], fov: 36 }, body: { from: [0, 1.5, 5.6], at: [0, 1.0, 0], fov: 26 }, face: { from: [0, 1.72, 2.6], at: [0, 1.66, 0], fov: 19 } };

export class Game {
  set = loadSettings(); saves = new Saves(); chart = new Chart(); stage: Stage; fight = new Fight(import.meta.env.MODE === 'lab' ? 11 : seed()); show!: Show; private bench!: Bench; private sits = false; hud!: Hud; menus!: Menus; room!: Room; perf!: Perf; ctl!: Controls; snd = new Sound(); mode: 'title' | 'play' | 'talk' | 'pause' | 'dead' | 'duel' | 'road' = 'title'; /** the way here, for somebody new */ road!: Road; ride!: RideView; private hurry = 1; bout: Bout | null = null; /** the screen over a duel */ ring!: DuelHud; /** the way there and back */ duels!: Duels; aim: V = [4, 0, 4]; bot: ((g: Fight) => Input) | null = null; char: Character | null = null;
  private acc = 0; private last = 0; private ray = new THREE.Raycaster(); private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); private pace = new Pace(); private fade = document.createElement('div'); private keepT = 0; busy = false; /** the field stands still behind a page, so it is drawn again only now and then */ private still = 0; /** the screen is dark and a game is being set up: the title must not touch hero or camera */ held = false; /** seconds until Hob's box opens after a rest at the cart */ private shop = 0;
  /** the page that belongs to where you stand, whose goods you look at, and whether Peck is there to take panes out */ private place: Place | null = null; private trader: TraderId = 'hob'; private glazier = false; /** who you talk to, and how often you have talked to whom */ private with: FolkId | null = null; private turns = new Map<FolkId, number>(); /** a page that opens once this picture is done */ private next: Ev | null = null;
  // the title and the creation page
  private creating = false; private fetched = false; private turn = Math.PI + 0.35; private near = 0; private demo = 0; private cam = { from: [...VIEW.title.from] as V, at: [...VIEW.title.at] as V, fov: 36 }; private worn = 0; /** whose picture to take right after the next drawing */ private posing = '';
  constructor(canvas: HTMLCanvasElement) { if (import.meta.env.MODE === 'lab') { const q = new URLSearchParams(location.search).get('q'); if (q && q in PRESETS) this.set.preset = q as Preset; } this.stage = new Stage(canvas, PRESETS[this.set.preset]); this.fade.id = 'fade'; document.body.append(this.fade); }
  async load(step: (f: number) => void) {
    const last = import.meta.env.MODE === 'lab' ? null : this.saves.last, first = last?.look; if (first) this.fight = new Fight(seed(), first.cls); await Promise.all([this.stage.load(step, first, last?.gear.worn), fetchArt(), document.fonts.load("700 40px 'Grenze'"), document.fonts.load("800 40px 'Grenze'"), document.fonts.load("800 20px 'Alegreya Sans'")]); this.levels(); this.fight.feel = this.set.hitStop; void this.snd.load().catch(() => {}); const folk = this.stage.people(); folk.catch(() => {}); if (import.meta.env.MODE === 'lab') await folk; void folk.then(() => this.stage.country()).then(fetchRest).catch(() => {});                       // sound and enemies arrive while the title is up
    this.show = new Show(this.stage, this.snd, this.set, this.fight); this.room = new Room(this.stage); this.road = new Road(this.show); this.bench = new Bench(this.show); this.ride = new RideView(); this.road.says = (l) => { this.ride.line(l); if (l) this.snd.play('talk', { v: 0.3, r: l.startsWith('will') ? 0.72 : 0.84, vary: 0.06 }); }; this.road.dark = (on) => this.ride.dark(on); this.ride.skip = () => { void this.dark(() => this.road.skip()); }; this.chart.load({}, null); this.hud = new Hud(this.set, this.chart); this.show.live.country.got = (m, n, first) => this.hud.gathered(m, n, first); this.ring = new DuelHud(this.set); this.duels = new Duels(this); this.hud.people.head = (v) => this.show.town.head(v); this.hud.chatter.head = (w) => { if (w === 'you') return this.show.hero.sk.at('head'); const m = this.fight.mate(w); return m && this.show.band.head(m); }; this.hud.party.onStance = (s) => this.tell({ stance: s }); this.hud.party.onWho = (w) => { if (this.ord) this.ord.who = w; }; this.hud.dress(this.fight.hero.cls); this.ctl = new Controls(this.stage.canvas); this.perf = new Perf(this.stage, () => `quality ${this.set.preset}, monitor ${this.pace.hz} Hz, a picture every ${this.pace.step.every === 1 ? 'refresh' : `${this.pace.step.every} refreshes`}, drawn at ${Math.round(this.stage.scale * 100)}%, plants ${this.stage.world.flora?.drawn ?? 0}, hour ${this.fight.clock.toFixed(1)}`);
    this.menus = new Menus(this.set, this.saves, {
      play: (c) => void this.enter(c), duel: () => (this.duels.on ? () => this.duels.leave() : null), resume: () => { this.menus.open('none'); if (this.duels.on) { this.ring.frozen = false; this.go('duel'); return; } this.hud.show(true); this.go('play'); this.settle(); }, leave: () => void this.leave(), up: () => this.rise(), sound: (n, v = 0.35, r = 1) => { void this.snd.wake(); this.snd.play(n, { v, r }); }, pose: (id) => { this.posing = id; }, cls: () => this.fight.hero.cls, hands: () => ({ arm: this.fight.hero.armId, keys: this.fight.hero.keys }), home: () => this.fight.home, mark: (u, v) => { this.chart.click(u, v); this.store(); }, go: (id) => void this.back(id),
      look: (l, fresh) => void this.dress(l, fresh, this.menus.plain ? {} : undefined), turn: (dx) => { this.turn += dx * 0.011; this.room.turn = wrap(this.room.turn + dx * 0.011); }, near: (d) => { this.near = clamp(this.near - d * 0.34); this.room.near = clamp(this.room.near - d * 0.34); }, create: (on) => { this.creating = on; if (on && !this.fetched) { this.fetched = true; void Road.ahead(); } this.near = 0; this.turn = on ? 0 : Math.PI + 0.35; if (!on) { const c = this.saves.last; if (this.menus.page === 'create') void this.dress(c?.look ?? DEFAULT.warden, false, c?.gear.worn); } },
      own: {
        fight: () => this.fight, borrow: (o) => { const f = this.fight; if (o) f.borrow(o); else f.giveBack(); void this.room.dress(this.who, f.worn, !o || o.base ? 'weapon' : null); },
        gear: () => this.fight.gear, look: () => this.who, day: () => this.fight.day, seed: () => this.luck, place: () => this.place, trader: () => this.trader, glazier: () => this.glazier, box: () => this.saves.file.box, stand: () => void this.present(), guise: (l) => void this.room.dress(l ?? this.who, this.fight.gear.worn), sound: (n, v = 0.35, r = 1) => this.snd.play(n, { v, r }), close: () => this.shut(), to: (p) => this.own(p),
        try: (w) => { const m = this.menus.own.mate; if (m) { const k = m.gear.worn; void this.room.dress(w && (['chest', 'hands', 'legs', 'boots'] as const).some((s) => w[s] !== k[s]) ? { ...m.look, own: false } : m.look, w ?? k, null, this.show.band.body(m.who), m.who); return; } const L = this.who, k = this.fight.gear.worn; void this.room.dress(w && w.helm !== k.helm ? { ...L, helm: true } : L, w ?? k); },
        changed: (what) => { const m = this.menus.own.mate; if (m) { if (what) this.fight.refit(m.who); if (what && what !== 'skills') void this.present(what === 'looks' ? null : what); this.store(); return; } if (what && what !== 'looks') this.fight.equip(); if (what === 'skills') { this.store(); return; } if (what) void this.room.dress(this.who, this.fight.gear.worn, what === 'looks' ? null : what); this.store(); },
      },
      map: this.chart, speak: { line: (mine, last) => { if (!mine && this.with) this.show.town.speak(this.with, last); this.snd.play('talk', { v: mine ? 0.2 : 0.32, r: mine ? 1.15 : 1, vary: 0.08 }); }, end: () => this.hush() },
      town: { fight: () => this.fight, sound: (n, v = 0.35, r = 1) => this.snd.play(n, { v, r }), close: () => { this.menus.back(); }, changed: () => this.store() },
      change: (k) => { saveSettings(this.set); if (k === 'preset') { this.store(); location.reload(); return; } if (k === 'hud' || k === 'hudWidth') this.hud.size(); if (k === 'hitStop') this.fight.feel = this.set.hitStop; if (k === 'autoRes') { this.pace.resize = this.set.autoRes; if (!this.set.autoRes) this.stage.scale = 1; else this.stage.scale = this.pace.step.size; } if (k === 'auto') this.duels.timing(); this.levels(); },
    });
    if (import.meta.env.MODE !== 'lab' || location.search.includes('live')) await this.show.warm();
    this.ctl.onLost = () => { if (this.mode === 'play' || (this.mode === 'duel' && this.duels.fighting && !this.busy)) this.pause(); }; addEventListener('resize', () => { this.stage.resize(); this.hud.size(); this.ring.size(); if (this.menus.page === 'map' || this.menus.mine) this.menus.open(this.menus.page); }); addEventListener('pagehide', () => this.store());
    this.ctl.onKey = (c, again) => {
      if (c === 'F3') { this.perf.toggle(); return true; } if (this.mode === 'road') return true; if (this.mode === 'duel') { if (this.busy || (!again && this.duels.key(c)) || this.ring.key(c, again)) return true; if (c === 'Escape' && this.duels.fighting) this.pause(); return true; } if (this.ord && this.mode === 'play') { const s = ({ KeyQ: 'with', KeyE: 'hold', KeyR: 'wild' } as Record<string, Stance>)[c], n = /^Digit([1-4])$/.exec(c); if (s) { this.tell({ stance: s }); return true; } if (n) { const w = this.fight.mates[+n[1]! - 2]?.who; if (n[1] === '1' || w) { this.ord.who = w ?? null; this.ord.t = 1; this.snd.play('tick', { v: 0.3 }); } return true; } } if (this.menus.mine) return this.menus.own.key(c); if (this.menus.key(c, again)) return true; const mine = ({ KeyB: 'bag', KeyC: 'char', KeyK: 'skills', KeyJ: 'journal', KeyT: 'trades' } as Record<string, OwnPage>)[c]; if (mine && this.mode === 'play' && !this.busy) { this.own(mine); return true; } if (c === 'Escape') { if (this.busy) return true; if (this.mode === 'play') this.pause(); else if (this.mode !== 'dead') this.menus.back(); return true; } if (c === 'KeyM' && !this.busy) { if (this.mode === 'play') { this.go('pause'); this.snd.play('press', { v: 0.35 }); this.menus.open('map'); return true; } if (this.menus.page === 'map') { this.menus.back(); return true; } }
      if (c === 'KeyZ' && this.mode === 'play') { this.hud.zoom(); this.snd.play('tick', { v: 0.35 }); return true; } if (this.mode === 'dead' && c === 'Space' && this.fight.hero.deadT > 0.9) { this.rise(); return true; } return false;
    };
  }
  /** Tab is down. A tap points at somebody or calls everybody back, holding it slows the world down until you have said what you want */
  private ord: { t: number; used: boolean; who: MateId | null } | null = null;
  private tell(o: { foe?: number; at?: [number, number]; stance?: Stance }) { if (!this.ord) return; this.ord.used = true; const L = this.fight.command({ ...o, ...(this.ord.who ? { who: this.ord.who } : {}) }); this.snd.play(L.length ? 'press' : 'denied', { v: 0.3 }); }
  /** how fast the world goes while you give orders */
  private orders(dt: number): number {
    const f = this.fight, C = this.ctl, on = C.down.has('Tab') && this.mode === 'play' && f.mates.length > 0 && !f.hero.dead, foe = () => this.hud.pointed(f, this.stage.cam, C.mouse.x, C.mouse.y); if (on && !this.ord) { this.ord = { t: 0, used: false, who: null }; C.aside = true; C.clicks = []; C.mouse.l = C.mouse.r = false; } const o = this.ord; if (!o) return 1;
    if (!on) { if (!o.used && o.t < 0.22 && this.mode === 'play' && !f.hero.dead) { const q = foe(); this.tell(q ? { foe: q.id } : { stance: 'with' }); } this.ord = null; C.aside = false; this.hud.telling = null; return 1; }
    const was = o.t; o.t += dt; for (const b of C.clicks.splice(0)) { if (b === 2) { this.tell({ stance: 'with' }); continue; } const q = foe(); this.tell(q ? { foe: q.id } : { at: [this.aim[0], this.aim[2]] }); } if (o.t < 0.22) return 1; if (was < 0.22) this.snd.play('tick', { v: 0.4, r: 0.7 }); this.hud.telling = { who: o.who, foe: foe(), at: this.aim }; return 0.1;
  }
  private levels() { Object.assign(this.snd.vol, { master: this.set.master, effects: this.set.effects, world: this.set.world, music: this.set.music }); this.snd.levels(); }
  /** a fresh field for whoever is standing there now */
  begin(f: Fight) { this.fight = f; this.stage.visit(f.at, f.hero.x, f.hero.z); if (!land.duel) this.chart.visit(f.at); this.stage.hero.arms(true); f.feel = this.set.hitStop; this.show.begin(f); this.hud.dress(f.hero.cls); this.acc = 0; }
  /** other hands: the weapon changed, so everything that depends on it is set up again */
  private async rearm() { await this.stage.hero.wear({ ...this.who }, this.fight.worn); if (this.show.arm !== this.stage.hero.arm) this.show.dress(); }
  go(m: Game['mode']) { this.mode = m; if (m !== 'play') { this.ord = null; this.hud.telling = null; } this.ctl.active = m === 'play'; this.ctl.clear(); this.snd.mute(m === 'pause'); this.stage.canvas.classList.toggle('fight', m === 'play'); }
  /** your own look, the one that is saved */
  get who(): Look { return this.char?.look ?? this.stage.hero.look; }
  /** what Hob has on his cart depends on who asks */
  private get luck() { let n = 7; for (const c of this.char?.id ?? 'lab') n = (n * 31 + c.charCodeAt(0)) >>> 0; return n % 100003; }
  /** the bag, the character page, the skills, the cart or the rack. The fight waits */
  own(p: OwnPage) { if (p === 'bag') this.fight.morning?.did.add('bag'); document.body.classList.toggle('duels', this.fight.story.duels); if (!this.menus.mine) { if (!this.place && this.fight.camp()?.id === 'cart') { this.place = 'stall'; this.trader = 'hob'; } this.show.close = null; this.store(); this.go('pause'); this.hud.show(false); this.room.enter(this.fight.hero.x, this.fight.hero.z); this.snd.play('bag', { v: 0.5 }); } else this.snd.play('press', { v: 0.35 }); if (p !== 'rack') this.fight.giveBack(); this.menus.open(p); void this.present(); }
  /** whoever these pages are about stands on the stone, in what they wear */
  private present(show: 'weapon' | 'armour' | null = null) { const m = this.menus.own.mate; return m ? this.room.dress(m.look, m.gear.worn, show, this.show.band.body(m.who), m.who) : this.room.dress(this.who, this.fight.worn, show); }
  private shut() { if (this.duels.on) { this.portrait(); this.menus.open('none'); this.place = null; this.room.leave(); this.show.band.fresh(); this.snd.play('bag', { v: 0.35, r: 0.85 }); this.store(); /* not 'talk': there the field's own rules would run, and they don't know him */ this.go('duel'); void this.rearm().then(() => this.duels.back()); return; } const f = this.fight, lent = f.ev.filter((e) => e.t === 'loan').pop(); if (lent) f.ev = [...f.ev.filter((e) => e.t !== 'loan'), lent]; this.portrait(); this.menus.open('none'); this.place = null; this.glazier = false; this.room.leave(); this.show.band.fresh(); this.show.snapCamera(); this.hud.show(true); void this.rearm(); this.snd.play('bag', { v: 0.35, r: 0.85 }); this.store(); this.go('play'); this.settle(); }
  /** your face, for the pages of a duel. Taken while the screen is dark */
  async mugshot(): Promise<string> { const h = this.fight.hero, R = this.room; R.enter(h.x, h.z); await R.dress(this.who, this.fight.worn); const p = R.bust(); R.leave(); return p; }
  /** the picture for the title and the list of characters: from the waist up, as you look right now */
  private portrait() { const b = this.menus.own.view?.getBoundingClientRect(), c = this.char; if (!c || this.menus.own.mate || !b?.height || this.room.near > 0.3) return; this.room.frame(0, { x: b.x, y: b.y, w: b.width, h: b.height }); const m = b.height / 2.62, h = 1.12 * m; Faces.take(c.id, this.stage.canvas, b.x + b.width / 2 - h * 0.8, b.y + b.height / 2 - 1.2 * m, h * 1.6, h); }
  // ---------- in town
  /** a conversation: the camera goes in close, the town goes on */
  private speak(who: FolkId) { const f = this.fight, v = f.folk.find((q) => q.who === who); if (!v || this.mode !== 'play' || this.busy) { f.talking = null; return; } const n = this.turns.get(who) ?? 0; this.turns.set(who, n + 1); this.with = who; this.hud.show(false); this.go('talk'); this.show.close = closeup(f, v, this.show.town.head(v)); this.menus.say(new Talking(f.story, who, (a) => f.deed(a), n)); }
  /** it is over. Somebody who wanted to show you something does so with the next picture */
  private hush() { const f = this.fight; f.talking = this.with = null; this.show.close = null; this.menus.open('none'); if (f.ev.some((e) => e.t === 'open' || e.t === 'bed' || e.t === 'lair')) return; this.hud.show(true); this.go('play'); this.store(); this.settle(); }
  /** people who have somewhere else to be now go there. If you would see it, the screen goes dark for a moment */
  settle() { const f = this.fight, m = f.moved(); if (m === 'near') void this.dark(() => { f.settleFolk(); }); else if (m) f.settleFolk(); }
  /** what a word or a key in town opens */
  private visit(e: Ev) {
    const f = this.fight; if (e.t === 'lair') this.duels.open(e.id, e.told); else if (e.t === 'talk') this.speak(e.who); else if (e.t === 'use') { if (e.what === 'stash') { this.place = 'stash'; this.own('stash'); } else { f.story.post(f.day); this.leaflet('board'); } }
    else if (e.t === 'bed') { this.hud.show(true); this.go('play'); if (f.gear.coins < BED) { this.snd.play('denied', { v: 0.4 }); this.hud.poor(); return; } f.gear.coins -= BED; this.snd.play('coin', { v: 0.5 }); void this.dark(() => { f.sleep(); this.show.snapCamera(); f.settleFolk(); this.snd.play('morning', { v: 0.6 }); this.store(); }); }
    else if (e.t === 'open') { if (e.what === 'table' || e.what === 'pan') { this.leaflet(e.what); return; } if (e.what === 'window') { this.glazier = true; this.own('skills'); return; } this.trader = 'gerrit'; this.place = e.what === 'smith' ? 'forge' : e.what === 'dye' || e.what === 'sew' ? e.what : 'stall'; this.own(this.place); }
  }
  /** a paper you have just picked up, and how long until you have it in front of you */
  private sheet: { id: string; t: number } | null = null;
  /** the board and the meals lie over the picture of the town */
  private leaflet(p: 'board' | 'table' | 'pan') { this.show.close = null; this.show.snapCamera(); this.hud.show(false); this.go('pause'); this.snd.play('bag', { v: 0.4 }); this.menus.open(p); }
  pause() { this.store(); this.ring.frozen = true; this.go('pause'); this.menus.open('pause'); }
  /** from the map to a place where you have rested */
  private back(id: HomeId) { const f = this.fight; if (!f.mayGo(id)) return; this.menus.open('none'); return this.dark(async () => { this.held = true; await this.fetch(RESTS.find((r) => r.id === id)!.land); f.goHome(id); await this.arrive(); this.hud.show(true); this.go('play'); this.store(); }); }
  private rise() { const f = this.fight, to = RESTS.find((r) => r.id === f.home)!.land; if (to !== f.at) { void this.dark(async () => { this.held = true; await this.fetch(to); f.restart(); this.menus.open('none'); await this.arrive(); this.go('play'); }); return; } f.restart(); this.menus.open('none'); this.go('play'); }
  /** through a gate into another region. The hero keeps walking while the picture goes dark */
  private walk: [number, number] | null = null; /** the people of the field have been drawn once */ private warmed = false;
  /** houses, people and whatever else a region needs before you can go there */
  async fetch(to: LandId) { const S = this.snd; if (to === 'acre') void S.duel(); else if (to === 'upper' || to === 'vault') void S.fields(); else if (to === 'wood' || to === 'sett' || to === 'stand') { void S.hart(); void S.fields(); void (to === 'stand' ? S.duel() : S.town()); } else if (to !== 'kingsacre') void S.town(); await Promise.all([this.stage.fetch(to), this.show.town.fetch(to), fetchMap(to)]); }
  /** seconds in the field with this game. After a few the town is fetched quietly, so that its gate opens at once */
  private out = 0; private inn = false; private early() { this.out = -1; void this.show.town.ahead('cross').then(() => this.snd.town()).then(() => ahead(['world/fields.bin'])).then(() => this.snd.fields()); }
  private pass(to: LandId, by: string) { const f = this.fight, g = land.gates.find((q) => q.to === to && q.at === by); this.walk = g ? g.out : null; void this.fetch(to).catch(() => {}); return this.dark(async () => { this.held = true; this.walk = null; await this.fetch(to); f.travel(to, by); await this.arrive(); this.store(); }); }
  /** everything that has to change when the region does, behind a dark screen */
  async arrive(f = this.fight) { this.begin(f); await this.show.band.ready(); this.stage.world.clock(f.clock); this.stage.world.mood(land.inside ? 'inside' : 'out'); if (this.stage.world.now.fresh || !this.warmed) { this.warmed = true; await this.show.warm(); } this.show.snapCamera(); await this.stage.world.flora?.ready(f.hero.x, f.hero.z); if (land.peace && !land.inside && !this.inn) { this.inn = true; void this.show.town.ahead('horse'); } }
  async dark(work: () => void | Promise<void>) { if (this.busy) return; this.busy = true; this.fade.classList.add('on'); await new Promise((r) => setTimeout(r, 340)); try { await work(); } finally { this.held = false; } await new Promise((r) => setTimeout(r, 90)); this.fade.classList.remove('on'); this.busy = false; }
  /** into the field with this character */
  private enter(c: Character) { void this.snd.wake(); return this.dark(async () => { this.held = true; this.char = c; this.saves.use(c.id); this.creating = false; await Promise.all([this.stage.hero.wear(c.look, c.gear.worn), this.stage.there ? null : this.stage.folk.catch(() => this.stage.people())]); const at = c.secs > 1 ? RESTS.find((r) => r.id === c.home)!.land : 'kingsacre'; await this.fetch(at); const f = new Fight(seed(), c.look.cls, true, c.round, new Gear(c.look.cls, c.gear), new Growth(c.look.cls, c.grown), { at, told: structuredClone(c.told), seed: this.luck, day: c.day, clock: c.clock, company: c.company, craft: c.craft }); for (const id of c.opened) f.spoils.opened.add(id); for (const s of c.seen) f.seen.add(s); if (c.secs > 1) { f.home = c.home; f.restart(); f.ev.length = 0; } this.chart.load(c.walked, c.mark); this.show.stageCam = null; await this.arrive(f); if (!this.first) f.story.deeds.add('cart'); const fresh = !f.story.deeds.has('cart') && f.at === 'kingsacre'; if (fresh) await this.road.ready(); this.held = false; this.menus.open('none'); if (fresh) { this.opening(f); return; } this.hud.show(true); this.go('play'); }); }
  /** the lab can start in the field at once */ first = true;
  /** a new character arrives on a cart. Whoever has seen the ride and stopped in the middle of the fight wakes up beside it */
  private opening(f: Fight) {
    const up = () => { const s = this.show; f.wakeUp(); s.dress(); this.ride.show(false); this.hud.show(true); this.go('play'); this.store(); }; if (f.story.deeds.has('ride')) { up(); return; } f.story.deeds.add('ride'); this.hud.show(false); this.ride.show(true); this.go('road'); this.road.start(up);
  }
  private leave() { this.store(); return this.dark(async () => { this.char = null; this.hud.show(false); this.duels.clear(); this.home(); await this.stage.world.flora?.ready(START[0], START[1]); }); }
  /** the title: evening, and whoever you played last looks out over the country */
  home() { this.creating = false; this.turn = Math.PI + 0.35; this.begin(new Fight(seed(), this.stage.hero.look.cls)); this.stage.world.evening(true); this.cam = { from: [...VIEW.title.from] as V, at: [...VIEW.title.at] as V, fov: VIEW.title.fov }; this.go('title'); this.menus.open('title'); }
  /** the creation page changed something. fresh = show what this class can do */
  private async dress(l: Look, fresh: boolean, worn?: Worn) { const n = ++this.worn, swap = l.cls !== this.show.cls; if (!(await this.stage.hero.wear({ ...l }, worn)) || n !== this.worn) return; if (swap) { const t = this.fight; this.fight = new Fight(seed(), l.cls); this.show.begin(this.fight); this.fight.time = t.time; } else this.show.dress(); if (fresh) this.demo = l.cls === 'reaver' ? 1.05 : 1.3; }
  /** calm = in a quiet moment, so that nobody notices */
  store(calm = false) { const c = this.char, g = this.fight; if (!c || this.mode === 'title') return; c.day = g.day; c.round = g.round; c.clock = Math.round(g.clock * 100) / 100; c.home = g.home; c.seen = [...g.seen]; c.walked = this.chart.walked; c.mark = this.chart.mark; c.told = structuredClone(g.story.told); c.gear = g.gear.owned; c.grown = g.grow.grown; c.company = g.company.kept; c.craft = g.craft.kept; c.opened = [...g.spoils.opened]; c.at = Date.now(); if (calm) this.saves.later(); else this.saves.write(); }
  run() { this.last = performance.now(); this.home(); this.pace.resize = this.set.autoRes; let seen = this.last;
    const f = (t: number) => {
      requestAnimationFrame(f); const one = t - seen; seen = t; if (one <= 0 || !this.pace.beat(one)) return; const ms = t - this.last; this.last = t; if (ms <= 0) return;
      const c0 = performance.now(); this.tick(Math.min(ms / 1000, 0.1)); const code = performance.now() - c0; this.perf.add(ms, code, this.stage.timer.ms); if (this.held || ms > 250) this.pace.rest(); else if (this.pace.frame(ms, code, this.stage.timer.ms, this.show.heat < 0.15 && this.mode !== 'duel') && this.set.autoRes) this.stage.scale = this.pace.step.size;
    }; requestAnimationFrame(f);
  }
  private point(): V { const s = this.stage, m = this.ctl.mouse, h = this.fight.hero; this.ray.setFromCamera(new THREE.Vector2((m.x / innerWidth) * 2 - 1, 1 - (m.y / innerHeight) * 2), s.cam); this.plane.constant = -(height(h.x, h.z) + 0.6); const p = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3()); return p ? [p.x, height(h.x, h.z), p.z] : this.aim; }
  input(): Input { if (this.mode === 'talk') return { ...REST, ax: this.aim[0], az: this.aim[2], press: {} }; if (this.walk) { const h = this.fight.hero, [mx, mz] = this.walk; return { ...REST, mx, mz, ax: h.x + mx * 5, az: h.z + mz * 5, press: {} }; } if (this.bot) return this.bot(this.fight); const [mx, mz] = this.ctl.move(), m = this.ctl.mouse; if (this.ord) return { ...REST, mx, mz, ax: this.aim[0], az: this.aim[2], press: this.ctl.press.dash ? { dash: true } : {} }; return { mx, mz, ax: this.aim[0], az: this.aim[2], light: m.l, heavy: m.r, press: this.ctl.press, held: this.ctl.held }; }
  tick(dt: number) {
    if (this.held) return; if (this.mode === 'road') { this.ride.update(dt); this.road.tick(dt); this.stage.render(this.show.focus(), dt); return; } if (this.mode === 'duel' && this.bout) { this.duels.tick(dt); return; }
    const g = this.fight; if (this.mode === 'pause') { if (this.room.on) { const b = this.menus.own.view?.getBoundingClientRect(); if (b?.height || this.menus.page === 'skills' || this.menus.page === 'journal') this.room.frame(dt, b?.height ? { x: b.x, y: b.y, w: b.width, h: b.height } : null); return; } if (this.menus.chart) this.chart.large(this.menus.chart, g, g.seen, performance.now() / 1000); if (!this.menus.covers && (import.meta.env.MODE === 'lab' || (this.still = (this.still + 1) % 24) === 1)) this.stage.render(this.show.focus(), 0); return; } this.still = 0; if (this.mode === 'title') { if (!this.menus.covers) this.idle(dt); return; }
    if (this.ctl.wheel) { this.set.zoom = clamp(this.set.zoom + this.ctl.wheel * 0.06, 0.8, 1.25); this.ctl.wheel = 0; saveSettings(this.set); }
    this.show.slow = Math.max(0, this.show.slow - dt); /* in the first fight the world waits a moment for a new hand */ this.hurry = damp(this.hurry, g.morning?.pace ?? 1, 22, dt); const speed = (this.show.slow > 0 && g.hero.dead ? 0.35 : 1) * (this.hurry > 0.985 ? 1 : this.hurry) * this.orders(dt), d = dt * speed; const v = this.with && g.folk.find((q) => q.who === this.with); if (v) { const e = this.show.town.head(v); this.aim = [e[0], e[1] - 1, e[2]]; } else if (!this.bot) this.aim = this.point(); else { const i = this.bot(g); this.aim = [i.ax, height(i.ax, i.az), i.az]; }
    this.acc += d; let n = 0; while (this.acc >= STEP && n++ < 14) { g.step(this.input()); this.ctl.press = {}; this.acc -= STEP; } if (n >= 14) this.acc = 0; let keep = false; for (const e of g.ev) { this.hud.event(e, g); if (e.t === 'nook' && e.k === 'page' && !e.what) this.sheet = { id: e.id, t: 0.45 }; if (e.t === 'took' && e.item) for (const m of modelsOf(e.item.base)) void this.stage.wardrobe.model(m).catch(() => {}); if (e.t === 'camp') this.shop = e.id === 'cart' ? 1.15 : 0; if (e.t === 'shop') this.shop = 1e-6; if (e.t === 'rack') this.shop = -1; if (e.t === 'loan') void this.rearm(); if (e.t === 'way') void this.pass(e.to, e.at); if (e.t === 'talk' || e.t === 'use' || e.t === 'open' || e.t === 'bed' || e.t === 'lair') this.next = e; if (e.t === 'dead') { this.mode = 'dead'; this.ctl.active = false; this.stage.canvas.classList.remove('fight'); } if (e.t === 'place' || e.t === 'camp' || e.t === 'day' || e.t === 'chest' || e.t === 'level' || e.t === 'quest' || e.t === 'find' || e.t === 'arrive' || (e.t === 'took' && e.item && e.item.rare >= 2) || (e.t === 'pack' && e.state === 'done')) keep = true; }
    if (this.mode === 'dead' && this.menus.page === 'none' && g.hero.deadT > 1.7) this.menus.open('dead'); this.chart.walk(g.hero.x, g.hero.z); if (this.char) this.char.secs += dt; if (this.out >= 0 && g.at === 'kingsacre' && (this.out += dt) > 12) this.early(); if (keep || (this.keepT += dt) > 20) { this.keepT = 0; this.store(true); }
    if (this.bench.frame(d) !== this.sits) { this.sits = !this.sits; this.hud.show(!this.sits); } else if (this.sits && this.hud.shown) this.hud.show(false);
    this.show.frame(d, clamp(this.acc / STEP), this.aim, true); this.stage.render(this.show.focus(), d); this.hud.update(dt, g, this.stage.cam, this.show.labels, { light: this.ctl.mouse.l, heavy: this.ctl.mouse.r, names: this.ctl.names });
    if (this.shop < 0) { this.shop = 0; if (this.mode === 'play') this.own('rack'); } if (this.shop > 0 && (this.shop -= dt) <= 0) { this.shop = 0; if (this.mode === 'play' && g.camp()?.id === 'cart') this.own('stall'); } if (this.next) { const e = this.next; this.next = null; this.visit(e); } if (this.sheet && (this.sheet.t -= dt) <= 0) { const s = this.sheet; this.sheet = null; if (this.mode === 'play' && !this.busy) { this.hud.show(false); this.go('pause'); this.menus.show1(s.id); } }
  }
  /** title and creation: the field goes about its business, the hero stands for a portrait */
  private idle(dt: number) {
    const g = this.fight, h = g.hero; this.demo = Math.max(0, this.demo - dt); this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 14) { this.acc -= STEP; const a = h.face; g.step({ ...REST, ax: h.x + Math.sin(a) * 4, az: h.z + Math.cos(a) * 4, light: this.demo > 0, press: {} }); if (!h.move) { const k = 1 - Math.exp(-3 * STEP); h.x += (START[0] - h.x) * k; h.z += (START[1] - h.z) * k; h.vx = h.vz = 0; const q = wrap(this.turn - h.face); h.face += q * (1 - Math.exp(-9 * STEP)); } } if (n >= 14) this.acc = 0;
    const p = this.show.heroP, y = height(START[0], START[1]), body = VIEW.body, face = VIEW.face, W = VIEW.title, k = this.near, wide = clamp((innerWidth / innerHeight - 1.5) / 0.9), t = this.creating ? { from: body.from.map((v, i) => v + (face.from[i]! - v) * k) as V, at: body.at.map((v, i) => v + (face.at[i]! - v) * k) as V, fov: body.fov + (face.fov - body.fov) * k } : { from: W.from, at: [W.at[0] - 0.25 * wide, W.at[1], W.at[2]] as V, fov: W.fov }; const c = this.cam; for (let i = 0; i < 3; i++) { c.from[i] = damp(c.from[i]!, t.from[i]!, 4.5, dt); c.at[i] = damp(c.at[i]!, t.at[i]!, 4.5, dt); } c.fov = damp(c.fov, t.fov, 4.5, dt);
    const sway = Math.sin(performance.now() / 5200) * (this.creating ? 0 : 0.12), px = START[0] + (this.creating ? (p[0] - START[0]) * 0.7 : 0), pz = START[1] + (this.creating ? (p[2] - START[1]) * 0.7 : 0); this.show.stageCam = { from: [px + c.from[0]! + sway, y + c.from[1]!, pz + c.from[2]!], at: [px + c.at[0]!, y + c.at[1]!, pz + c.at[2]!], fov: c.fov }; const S = this.show.stageCam;
    this.show.frame(dt, clamp(this.acc / STEP), this.creating ? [S.from[0], S.from[1] - 1.1, S.from[2]] : [START[0] + 40, 4, START[1] - 180], true); this.stage.hero.arms(!this.creating || (c.fov > 22.5 && !this.menus.plain)); this.stage.render(this.show.focus(), dt); if (this.posing) { const H = innerHeight, z = k > 0.5 ? 0.9 : 0.46; Faces.take(this.posing, this.stage.canvas, innerWidth / 2 - z * 0.8 * H, (k > 0.5 ? 0.04 : 0.1) * H, z * 1.6 * H, z * H); this.posing = ''; }
  }
}
