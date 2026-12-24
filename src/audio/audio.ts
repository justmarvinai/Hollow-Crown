/** Plays the generated sounds, placed left and right of the hero. */
import { clamp } from '../sim/math';
const urls = import.meta.glob('/assets/sound/*.mp3', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
import loops from '../../assets/sound/loops.json';

type Opt = { v?: number; r?: number; x?: number; z?: number; delay?: number; vary?: number };
export class Sound {
  private ctx: AudioContext | null = null; private buf = new Map<string, AudioBuffer>(); private raw = new Map<string, ArrayBuffer>(); private out!: GainNode; private fx!: GainNode; private bed!: GainNode; private last = new Map<string, number>(); private sets = new Map<string, string[]>(); private loopG = new Map<string, GainNode>(); private loopNext = new Map<string, number>(); hx = 0; hz = 0; vol = { master: 0.8, effects: 1, world: 0.8 }; private muted = false;
  private got: Promise<unknown> = Promise.resolve();
  load() { return (this.got = Promise.all(Object.entries(urls).map(async ([p, u]) => { const n = p.split('/').pop()!.slice(0, -4); this.raw.set(n, await (await fetch(u)).arrayBuffer()); const b = n.replace(/\d+$/, ''); (this.sets.get(b) ?? this.sets.set(b, []).get(b)!).push(n); }))); }
  /** browsers only allow sound after a click or key press */
  async wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; } const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' })); const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 9; lim.attack.value = 0.002; lim.release.value = 0.14; this.out = c.createGain(); this.fx = c.createGain(); this.bed = c.createGain(); this.fx.connect(this.out); this.bed.connect(this.out); this.out.connect(lim); lim.connect(c.destination); this.levels(); await this.got.catch(() => {});
    await Promise.all([...this.raw].map(async ([n, b]) => { try { this.buf.set(n, await c.decodeAudioData(b)); } catch { /* one missing sound must never stop the game */ } })); this.raw.clear(); for (const n of ['wind', 'meadow', 'drums', 'water']) { const g = c.createGain(); g.gain.value = 0; g.connect(this.bed); this.loopG.set(n, g); this.loopNext.set(n, c.currentTime + 0.05); }
  }
  levels() { if (!this.ctx) return; const t = this.ctx.currentTime; this.out.gain.setTargetAtTime(this.vol.master, t, 0.05); this.fx.gain.setTargetAtTime(this.vol.effects, t, 0.05); this.bed.gain.setTargetAtTime(this.muted ? 0 : this.vol.world, t, this.muted ? 0.25 : 0.4); }
  /** the field falls silent while a page is open; the page itself can still be heard */
  mute(m: boolean) { this.muted = m; this.levels(); }
  /** returns a way to end it early */
  play(name: string, o: Opt = {}): (() => void) | void {
    const c = this.ctx; if (!c || c.state !== 'running') return; const set = this.sets.get(name); if (!set) return; const now = c.currentTime; if (now - (this.last.get(name) ?? -1) < 0.022 && !o.delay) return; this.last.set(name, now); const b = this.buf.get(set[Math.floor(Math.random() * set.length)]!); if (!b) return;
    let v = o.v ?? 1, pan = 0; if (o.x !== undefined) { const dx = o.x - this.hx, dz = o.z! - this.hz, d = Math.hypot(dx, dz); v *= 1 / (1 + Math.max(0, d - 2.5) * 0.17); pan = clamp(dx / 11, -0.75, 0.75); if (v < 0.03) return; }
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = (o.r ?? 1) * (1 + (Math.random() - 0.5) * 2 * (o.vary ?? 0.05)); g.gain.value = v; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(this.fx); s.start(now + (o.delay ?? 0)); return () => { const q = c.currentTime; g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(0, q, 0.05); s.stop(Math.max(q, now + (o.delay ?? 0)) + 0.35); };
  }
  /** keep the beds going; heat = how much of a fight is on */
  beds(heat: number, gust: number, pond = 99) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const set = (n: string, v: number, k: number) => this.loopG.get(n)?.gain.setTargetAtTime(v, c.currentTime, k); set('water', 0.9 * clamp(1 - pond / 13), 0.8); set('wind', 0.42 + gust * 0.25, 1.2); set('meadow', 2.6 * (1 - heat * 0.8), 1.6); set('drums', heat * 0.75, heat > 0.3 ? 0.8 : 2.4);
    for (const [n, L] of Object.entries(loops as Record<string, number>)) { const at = this.loopNext.get(n); if (at === undefined || at > c.currentTime + 0.4) continue; const b = this.buf.get(n); if (!b) continue; const s = c.createBufferSource(); s.buffer = b; s.connect(this.loopG.get(n)!); const w = Math.max(at, c.currentTime); s.start(w); this.loopNext.set(n, w + L); }
  }
}
