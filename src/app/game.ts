/** The loop: read input, step the rules at a fixed rate, show the result. */
import * as THREE from 'three/webgpu';
import type { V } from '../anim/v3';
import { Sound } from '../audio/audio';
import { TEXT } from '../content/text';
import { height } from '../sim/field';
import { Fight, STEP, type Input } from '../sim/fight';
import { clamp } from '../sim/math';
import { PRESETS, Stage } from '../render/stage';
import { Hud } from '../ui/hud';
import { Menus } from '../ui/menu';
import { Perf } from '../ui/perf';
import { Controls } from './input';
import { loadSettings, saveSettings, type Preset } from './settings';
import { Show } from './show';

export class Game {
  set = loadSettings(); stage: Stage; fight = new Fight(import.meta.env.MODE === 'lab' ? 11 : (Date.now() & 0xffff) + 1); show!: Show; hud!: Hud; menus!: Menus; perf!: Perf; ctl!: Controls; snd = new Sound(); mode: 'title' | 'play' | 'pause' | 'dead' = 'title'; private acc = 0; private last = 0; aim: V = [4, 0, 4]; private ray = new THREE.Raycaster(); private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); private resWait = 2500; private resFloor = 0; private resHold = 20000; bot: ((g: Fight) => Input) | null = null;
  constructor(canvas: HTMLCanvasElement) { if (import.meta.env.MODE === 'lab') { const q = new URLSearchParams(location.search).get('q'); if (q && q in PRESETS) this.set.preset = q as Preset; } this.stage = new Stage(canvas, PRESETS[this.set.preset]); }
  async load(step: (f: number) => void) {
    await Promise.all([this.stage.load(step), this.snd.load().catch(() => {}), document.fonts.load("500 40px 'Grenze Gotisch'"), document.fonts.load("800 20px 'Alegreya Sans'"), document.fonts.load("700 20px 'Alegreya'")]); Object.assign(this.snd.vol, { master: this.set.master, effects: this.set.effects, world: this.set.world }); this.fight.feel = this.set.hitStop; this.show = new Show(this.stage, this.snd, this.set, this.fight); this.hud = new Hud(this.set); this.ctl = new Controls(this.stage.canvas); this.perf = new Perf(this.stage, () => `quality ${this.set.preset}, resolution ${Math.round(this.stage.scale * 100)}%, plants ${this.stage.world.flora.drawn}, group ${this.fight.wave + 1}`);
    this.menus = new Menus(this.set, { start: () => { void this.snd.wake(); this.menus.open('none'); this.go('play'); this.hud.root.classList.add('on'); this.hud.card(TEXT.place, TEXT.group(1)); }, resume: () => { this.menus.open('none'); this.go('play'); }, again: () => { this.fight.wave = 0; this.fight.kills = 0; const h = this.fight.hero; h.x = -1.5; h.z = 4; this.fight.restart(); this.show.snapCamera(); this.menus.open('none'); this.go('play'); }, up: () => this.rise(), sound: (n) => this.snd.play(n, { v: 0.35 }), change: (k) => { saveSettings(this.set); if (k === 'preset') { location.reload(); return; } if (k === 'hud' || k === 'hudWidth') this.hud.size(); if (k === 'hitStop') this.fight.feel = this.set.hitStop; if (k === 'autoRes' && !this.set.autoRes) { this.stage.scale = 1; this.stage.resize(); } Object.assign(this.snd.vol, { master: this.set.master, effects: this.set.effects, world: this.set.world }); this.snd.levels(); } });
    if (import.meta.env.MODE !== 'lab' || location.search.includes('live')) await this.show.warm();
    this.ctl.onLost = () => { if (this.mode === 'play') this.pause(); }; this.ctl.onKey = (c) => { if (c === 'F3') { this.perf.toggle(); return true; } if (c === 'Escape') { if (this.mode === 'play') this.pause(); else this.menus.back(); return true; } if (this.mode === 'dead' && c === 'Space' && this.fight.hero.deadT > 0.9) { this.rise(); return true; } return false; }; addEventListener('resize', () => { this.stage.resize(); this.hud.size(); });
  }
  private go(m: Game['mode']) { this.mode = m; this.ctl.active = m === 'play'; this.ctl.clear(); this.snd.mute(m === 'pause'); this.stage.canvas.style.cursor = m === 'play' ? 'crosshair' : 'default'; }
  private pause() { this.go('pause'); this.menus.open('pause'); }
  private rise() { this.fight.restart(); this.menus.open('none'); this.go('play'); }
  run() { this.last = performance.now(); this.menus.open('start'); const f = (t: number) => { requestAnimationFrame(f); const ms = t - this.last; this.last = t; if (ms <= 0) return; const c0 = performance.now(); this.tick(Math.min(ms / 1000, 0.1)); this.perf.add(ms, performance.now() - c0); this.tune(ms); }; requestAnimationFrame(f); }
  private point(): V { const s = this.stage, m = this.ctl.mouse, h = this.fight.hero; this.ray.setFromCamera(new THREE.Vector2((m.x / innerWidth) * 2 - 1, 1 - (m.y / innerHeight) * 2), s.cam); this.plane.constant = -(height(h.x, h.z) + 0.6); const p = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3()); return p ? [p.x, height(h.x, h.z), p.z] : this.aim; }
  input(): Input { if (this.bot) return this.bot(this.fight); const [mx, mz] = this.ctl.move(), m = this.ctl.mouse; const i: Input = { mx, mz, ax: this.aim[0], az: this.aim[2], light: m.l, heavy: m.r, press: this.ctl.press }; return i; }
  tick(dt: number) {
    const g = this.fight; if (this.mode === 'pause') { this.stage.render(this.show.focus(), 0); return; } if (this.ctl.wheel) { this.set.zoom = clamp(this.set.zoom + this.ctl.wheel * 0.06, 0.8, 1.25); this.ctl.wheel = 0; saveSettings(this.set); }
    this.show.slow = Math.max(0, this.show.slow - dt); const speed = this.show.slow > 0 && g.hero.dead ? 0.35 : 1, d = dt * speed; if (!this.bot) this.aim = this.point(); else { const i = this.bot(g); this.aim = [i.ax, height(i.ax, i.az), i.az]; }
    if (this.mode !== 'title') { this.acc += d; let n = 0; while (this.acc >= STEP && n++ < 14) { const i = this.input(); g.step(i); this.ctl.press = {}; this.acc -= STEP; } if (n >= 14) this.acc = 0; for (const e of g.ev) { if (e.t === 'wave' && e.n > 0) this.hud.card(TEXT.group(e.n + 1), TEXT.left(g.foes.filter((f) => f.alive).length), 2.2); if (e.t === 'cleared') this.hud.card(TEXT.clear, TEXT.next, 2.4); if (e.t === 'denied') this.hud.deny(e.key); if (e.t === 'hurt') this.hud.jolt(); if (e.t === 'dead') { this.mode = 'dead'; this.ctl.active = false; } } }
    if (this.mode === 'dead' && this.menus.page === 'none' && g.hero.deadT > 1.5) this.menus.open('dead');
    this.show.frame(d, clamp(this.acc / STEP), this.aim, true); this.stage.render(this.show.focus(), d); this.hud.update(dt, g, this.stage.cam, this.show.labels, { light: this.ctl.mouse.l, heavy: this.ctl.mouse.r });
  }
  /** lower the resolution in small steps when frames come too slowly, raise it again when there is room */
  private tune(ms: number) {
    if (!this.set.autoRes || this.mode !== 'play' || (this.resWait -= ms) > 0) return; const t = this.perf.typical(), s = this.stage, now = performance.now(); this.resWait = 1500;
    if (t > 17.8 && s.scale > 0.6) { if (now - this.resFloor < 6000) this.resHold = Math.min(300000, this.resHold * 2); this.resFloor = now; s.scale = Math.max(0.6, s.scale - (t > 26 ? 0.14 : 0.07)); s.resize(); }
    else if (t < 17.3 && s.scale < 1 && now - this.resFloor > this.resHold) { s.scale = Math.min(1, s.scale + 0.07); s.resize(); this.resFloor = now; }
  }
}
