/** The way to an officer and back: who comes along, the duel itself, and what comes after it. The pages are ui/lineup.ts, ui/duel.ts and ui/after.ts, the pictures under them app/bout.ts, the rules sim/duel.ts. */
import { ARM_DUEL, SKILL_DUEL, THREE, type OfficerId, type Skill } from '../content/duel';
import { FATAL, DUEL_TEXT as T, OFFICER, skillLine, skillName } from '../content/text/duel';
import { MATE_NAME, ROLE_TEXT } from '../content/text/mates';
import { TOWN_TEXT } from '../content/text/town';
import { TEXT } from '../content/text';
import { kindOfText, nameOf } from '../content/text/names';
import { ITEMS } from '../content/text/items';
import { FIELDWORK, LAIRS } from '../content/town';
import { TONE } from '../content/items';
import type { LandId } from '../sim/field';
import { Duel, type Fighter } from '../sim/duel';
import { After, type Hero3 } from '../ui/after';
import { tile, type TileName } from '../ui/art';
import { cell, icon } from '../ui/icons';
import { h } from '../ui/kit';
import { TRICK_SIGN } from '../ui/knacks';
import { face } from '../ui/party';
import { LineUp, type Person, type Who } from '../ui/lineup';
import { glyph } from '../ui/signs';
import { AcreBout } from './acrebout';
import { StandBout } from './standbout';
import type { Bout } from './bout';
import type { Show } from './show';
import type { Game } from './game';

/** the picture of a duel, by officer */
export const bout = (w: Show, d: Duel): Bout => (d.him.id === 'huntmaster' ? new StandBout(w, d) : new AcreBout(w, d)).open();

export class Duels {
  readonly line = new LineUp(); readonly after = new After(); private id: OfficerId = 'reeve'; private told = false; private home: { land: LandId; stand: [number, number, number]; clock: number } = { land: 'kingsacre', stand: [0, 0, 0], clock: 12 }; private rows: Partial<Record<Who, 0 | 1>> = {}; private wait = 0; /** how far the picture is pushed up, out from under the cards */ private lift = 0;
  constructor(private g: Game) { const R = g.ring; R.heard = (k) => { const H = g.fight.story.heard; if (H.has(k)) return true; H.add(k); return false; }; }
  /** you are at an officer's place, whichever page of it is open */
  get on() { return !!this.g.bout; }
  /** you may go home from here at any time */
  get fighting() { return this.on && this.g.ring.on; }

  // ------------------------------------------------------------------ there
  /** through the gate. told = nobody goes anywhere, somebody at the inn wants to hear about it */
  open(id: OfficerId, told: boolean) {
    const g = this.g, f = g.fight, p = f.hero; if (g.busy || this.on) return; this.id = id; this.told = told; this.home = { land: f.at, stand: told ? [p.x, p.z, p.face] : LAIRS[id].back, clock: f.clock }; g.go('talk'); g.hud.show(false); const to = LAIRS[id].to, load = g.fetch(to); load.catch(() => {});
    void g.dark(async () => { g.held = true; g.store(); await load; await this.me(); f.travel(to); await g.arrive(); await this.build(); g.go('duel'); this.page(); });
  }
  /** your face, as you look right now, for the cards */
  private async me() { const g = this.g; g.ring.you = { pic: await g.mugshot(), name: g.who.name || TEXT.classes[g.who.cls].name, cls: g.who.cls }; }
  /** everybody takes their place, and he hasn't noticed yet */
  private async build(quick = false) { const g = this.g, f = g.fight; g.bout?.end(); await g.show.band.ready(); const d = new Duel(f, { officer: this.id, rows: this.rows, seed: Math.floor(Math.random() * 1e6), auto: g.set.auto, quick, wait: !quick }); for (const q of d.us) this.rows[q.who as Who] = q.row; g.bout = bout(g.show, d); f.ev.length = 0; }
  private page() { const g = this.g, d = g.bout!.d, O = OFFICER[this.id], him = d.boss; this.lift = 0.19; this.line.open(this.told ? T.retell : O.land, { name: O.name, mug: g.ring.mug(him), lvl: d.lvl, intro: this.told ? T.retellNote : O.intro, weak: d.him.weak, work: FIELDWORK[this.id].map((w) => { const on = d.before[w], X = TOWN_TEXT.journal.work.short[w]; return [X[on ? 1 : 0], on]; }), note: this.told && g.fight.story.beaten[this.id]?.told === g.fight.day ? T.retold : undefined }, this.people(), { row: (w) => this.row(w), bring: (w, on) => void this.bring(w, on), change: (w) => this.change(w), start: () => this.start(), away: () => this.leave() }); }
  private people(): Person[] {
    const g = this.g, f = g.fight, d = g.bout!.d, you = d.us[0]!, far = (q: Fighter) => { const A = ARM_DUEL[q.arm!]; return !!(A.far || A.long); }, pic = (s: Skill, mine: boolean) => { const e = h('div', 'pic3'); if (mine) { const u = h('u'); u.setAttribute('style', tile(f.hero.cls, s as TileName)); e.append(u); } else e.append(glyph(TRICK_SIGN[s as keyof typeof TRICK_SIGN] ?? 'star')); return e; };
    const three = (L: readonly Skill[], mine: boolean, q?: Fighter) => L.map((s) => ({ pic: pic(s, mine), name: skillName(s), cost: SKILL_DUEL[s].spend ? T.all : T.cost(q ? d.cost(q, s) : SKILL_DUEL[s].cost), text: skillLine(s, this.id) })), w = f.gear.worn.weapon;
    return [{ who: 'you', name: g.ring.you.name, mug: g.ring.mug(you), kind: w ? kindOfText(w) : '', lvl: f.grow.lvl, row: you.row, here: true, far: far(you), skills: three(you.skills, true, you), news: f.grow.points },
      ...f.company.met.map((m): Person => { const q = d.us.find((o) => o.who === m.who); return { who: m.who, name: MATE_NAME[m.who], mug: face(m.who), kind: ROLE_TEXT[m.as.id][1], lvl: f.grow.lvl, row: q?.row ?? 0, here: !!q, far: !!q && far(q), skills: three(THREE[m.who], false, q), news: m.points(f.grow.lvl) }; })];
  }
  private row(w: Who): boolean { const d = this.g.bout!.d, q = d.us.find((o) => o.who === w); if (!q || !d.shift(q)) return false; this.rows[w] = q.row; this.g.snd.play('press', { v: 0.35 }); this.line.fill(this.people(), true); return true; }
  private async bring(w: Exclude<Who, 'you'>, on: boolean) { const g = this.g; if (!g.fight.invite(w, on)) return; await g.dark(async () => { g.held = true; await this.build(); this.line.fill(this.people(), true); }); g.store(); }
  /** gear, abilities, roles: the same pages as always, for one person */
  private change(w: Who) { this.line.close(); this.g.menus.own.person = w === 'you' ? null : w; this.g.own('char'); }
  /** and back from there. Whatever changed counts at once */
  back() { const g = this.g; void g.dark(async () => { g.held = true; await this.me(); await this.build(); g.go('duel'); this.page(); }); }

  // ------------------------------------------------------------------ the duel
  private start() { const g = this.g, b = g.bout!; this.line.close(); this.wait = 0; g.ring.again = this.told; g.ring.start(b); b.d.go(); }
  /** once more, without the walk there */
  private again() { const g = this.g; void g.dark(async () => { g.held = true; this.after.close(); await this.build(true); g.go('duel'); this.wait = 0; g.ring.start(g.bout!); }); }
  /** back to the page where you can change something */
  private rethink() { const g = this.g; void g.dark(async () => { g.held = true; this.after.close(); await this.build(); g.go('duel'); this.page(); }); }
  tick(dt: number) {
    const g = this.g, b = g.bout!; if (this.after.up) return; b.tick(dt); this.raise(dt); g.stage.render(g.show.focus(), dt); if (!g.ring.on) return; g.ring.update(dt, g.show.labels); if (b.d.mode === 'over' && (this.wait += dt) > (b.d.won ? 0.25 : 0.9)) this.end();
  }
  private raise(dt: number) { const to = this.line.up ? 0.19 : 0, c = this.g.stage.cam, was = this.lift; this.lift = Math.abs(to - was) < 0.002 ? to : to + (was - to) * Math.exp(-5 * dt); if (this.lift) c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * this.lift, innerWidth, innerHeight); else if (was) c.clearViewOffset(); }
  key(c: string): boolean { return this.after.key(c) || this.line.key(c); }
  /** the setting for the timing may change in the middle of it */
  timing() { const b = this.g.bout; if (b) b.d.auto = this.g.set.auto; }

  // ------------------------------------------------------------------ and after
  private end() {
    const g = this.g, b = g.bout!, d = b.d, sum = (f: (q: Fighter) => number) => d.us.reduce((s, q) => s + f(q), 0), time = `${Math.floor(d.time / 60)}:${String(Math.floor(d.time % 60)).padStart(2, '0')}`, n = (x: number) => Math.round(x).toLocaleString('en-GB'), hard = d.best && d.by(d.best.id), pressed: [string, string][] = d.auto ? [] : [[T.perfects, n(sum((q) => q.tally.perfect))], [T.parries, n(sum((q) => q.tally.parried))]], R: [string, string][] = [[T.time, time], [T.dealt, n(sum((q) => q.tally.dealt))], ...(d.best && hard ? [[T.best, `${n(d.best.dmg)}, ${g.ring.name(hard)}`] as [string, string]] : []), [T.taken, n(sum((q) => q.tally.taken))], ...pressed];
    if (!d.won) { const why = d.fatal?.move ?? Object.keys(d.him.moves)[0]!; g.ring.stop(); g.snd.piece('duellost', 0.9); this.after.lost({ mug: g.ring.mug(d.boss), name: OFFICER[this.id].name, left: Math.max(1, Math.round((d.boss.b.hp / d.boss.b.max) * 100)), move: OFFICER[this.id].moves[why]?.[0] ?? '', why: (FATAL as Record<string, string>)[why] ?? '', results: R }, { again: () => this.again(), change: () => this.rethink(), leave: () => this.leave() }); return; }
    const f = g.fight, w = f.grow, was = w.lvl, from = w.xp / w.need, first = !f.story.beaten[this.id], got = f.won(this.id, d.lvl, this.told), good = (q: Fighter) => q.tally.dealt + q.tally.healed * 1.4 + q.tally.taken * 0.35, top = d.us.reduce((a, q) => (good(q) > good(a) ? q : a)); g.store(); this.news = f.ev.filter((e) => e.t === 'quest' || e.t === 'paid'); f.ev.length = 0;
    const party = d.us.map((q): Hero3 => ({ name: g.ring.name(q), mug: g.ring.mug(q), lvl: w.lvl, from, to: w.lvl > was || w.xp ? w.xp / w.need : from, up: w.lvl - was, xp: got.xp ? TOWN_TEXT.quest.xp(got.xp) : '', line: `${T.dealt} ${n(q.tally.dealt)}`, most: d.us.length > 1 && q === top })), piece = h('i', `piece3 ${this.id}`);
    const coins = got.coins ? [{ pic: h('div', 'coin3', icon('coins')), name: TOWN_TEXT.quest.coins(got.coins) }] : [], treasure = [...(first ? [{ pic: piece, name: T.piece, big: OFFICER[this.id].piece }, ...coins] : []), ...got.items.map((i) => ({ pic: cell(i, 'div'), name: nameOf(i), tone: TONE[i.rare], ...(i.rare === 4 ? { big: ITEMS.rarity[4] } : {}) })), ...(first ? [] : coins)], free = w.points;
    g.ring.stop(); g.snd.piece('duelwon', 1); this.after.won({ party, results: R, treasure, kills: [g.ring.mug(d.boss), ...Array.from({ length: Math.min(9, d.felled) }, () => g.ring.helper())], points: free > 0 ? T.learn(free) : '', none: got.paid ? '' : T.nothing }, () => this.leave());
  }
  /** what the people who asked you for this will want to hear */ private news: import('../sim/bodies').Ev[] = [];
  /** home, or to wherever you were sitting */
  leave() {
    const g = this.g; if (g.busy) return; const f = g.fight, H = this.home, won = !!g.bout?.d.won; void g.dark(async () => {
      g.held = true; this.clear(); await g.fetch(H.land); f.comeBack(H.land, H.stand, this.told ? H.clock : this.id === 'huntmaster' ? 8.4 : H.clock > 5 && H.clock < 19.7 ? 19.7 : H.clock); await g.arrive(); g.menus.open('none'); g.hud.show(true); g.go('play'); f.ev.push(...this.news, ...(won ? [{ t: 'beat' as const, id: this.id, told: this.told }] : [])); this.news = []; g.store(); g.settle();
    });
  }
  /** nothing of it left on the screen */
  clear() { const g = this.g; g.ring.frozen = false; g.ring.stop(); this.line.close(); this.after.close(); g.bout?.end(); g.bout = null; if (this.lift) { this.lift = 0; g.stage.cam.clearViewOffset(); } }
}
