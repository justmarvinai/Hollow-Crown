/** Plays the generated sounds, placed left and right of the hero. */
import { hyp, clamp } from '../sim/math';
const urls = import.meta.glob('/assets/sound/*.mp3', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
import loops from '../../assets/sound/loops.json';

/** only heard in town, so not part of the first download */
const TOWN = new Set(['inn', 'hen', 'pigeon', 'sparrow', 'dog', 'horse', 'cart', 'winch', 'laundry', 'swinging', 'chop', 'church', 'give', 'sizzle', 'served', 'lute', 'sweep', 'slap', 'pestle', 'forge', 'apart', 'eat', 'morning', 'door']), stem = (n: string) => n.replace(/\d+$/, '');
/** only heard in a duel, and fetched with its place */
const DUEL = new Set(['duel', 'hunt', 'huntin', 'huntfall', 'mark', 'tally', 'muddle', 'huntsman', 'duelin', 'duelfall', 'duelwon', 'duellost', 'swung', 'maul', 'bundle', 'mown', 'lash', 'reeve', 'heave', 'shatter', 'bloom', 'soon', 'good', 'early', 'yours', 'resolve', 'ready']), LAYERS = { duel: ['duel1', 'duel2', 'duel3'], hunt: ['hunt1', 'hunt2', 'hunt3'] } as const, LAYERED: ReadonlySet<string> = new Set(Object.values(LAYERS).flat());
/** only heard in the Upper Fields and under the chapel, and fetched with their models */
const FIELDS = new Set(['scuttle', 'chitter', 'shell', 'crunch', 'queen', 'rattle', 'burrow', 'erupt', 'gallop', 'flour', 'sack', 'alarm', 'rank', 'sprung', 'grind', 'knock', 'topple', 'unbar', 'sails', 'tollpole', 'ratchet', 'axle', 'load', 'barnfire', 'catch', 'drip', 'settle', 'ledger', 'found', 'vault', 'below']);
/** only heard in Hartwood, in the Sett and where the Huntmaster is. Hides, bows and a horn */
const HART = new Set(['growl', 'snarl', 'bark', 'yelp', 'jaws', 'bay', 'swine', 'squeal', 'hoofs', 'snort', 'bellow', 'clapper', 'whip', 'bowcreak', 'twang', 'thwack', 'snare', 'net', 'logs', 'hop', 'sprout', 'fire', 'hiss', 'glare', 'hunthorn', 'farhorn', 'thrush', 'bough', 'leaves', 'canopy', 'den', 'green', 'chased', 'mutton']);
type Part = 'first' | 'town' | 'duel' | 'fields' | 'hart';
const partOf = (b: string): Part => (TOWN.has(b) ? 'town' : DUEL.has(b) ? 'duel' : FIELDS.has(b) ? 'fields' : HART.has(b) ? 'hart' : 'first');
/** which three layers belong to a duel */
export type Tune = keyof typeof LAYERS;
/** where you are, as far as the ears are concerned */
export type Around = 'field' | 'town' | 'inn' | 'vault' | 'wood' | 'sett';
/** loops that are music and not the place itself: they follow the volume for music */
const SONGS: ReadonlySet<string> = new Set(['below', 'green', 'chased', 'mutton']);
type Opt = { v?: number; r?: number; x?: number; z?: number; delay?: number; vary?: number; /** metres at which it is still quite clear. Most noises are small and near: 2.5 */ reach?: number; /** belongs to the place, so it follows the volume of the world and falls silent with it */ bed?: boolean };
export class Sound {
  private ctx: AudioContext | null = null; private buf = new Map<string, AudioBuffer>(); private raw = new Map<string, ArrayBuffer>(); private out!: GainNode; private fx!: GainNode; private bed!: GainNode; /** music goes through a filter: while you think, it steps back */ private music!: GainNode; private tone!: BiquadFilterNode; private song: { g: GainNode[]; next: number; src: AudioBufferSourceNode[] } | null = null; private last = new Map<string, number>(); private sets = new Map<string, string[]>(); private loopG = new Map<string, GainNode>(); private loopNext = new Map<string, number>(); hx = 0; hz = 0; vol = { master: 0.8, effects: 1, world: 0.8, music: 0.8 }; private muted = false;
  private got: Promise<unknown> = Promise.resolve();
  private fetch(part: Part) { return Promise.all(Object.entries(urls).map(async ([p, u]) => { const n = p.split('/').pop()!.slice(0, -4), b = stem(n); if (partOf(b) !== part) return; this.raw.set(n, await (await fetch(u)).arrayBuffer()); (this.sets.get(b) ?? this.sets.set(b, []).get(b)!).push(n); })); }
  load() { return (this.got = this.fetch('first')); }
  private near: Promise<void> | null = null;
  /** what the town sounds like, fetched the first time you go there */
  town() { return (this.near ??= this.fetch('town').then(() => this.decode()).catch(() => { this.near = null; })); }
  private north: Promise<void> | null = null;
  /** beetles, millstones, drips */
  fields() { return (this.north ??= this.fetch('fields').then(() => this.decode()).catch(() => { this.north = null; })); }
  private west: Promise<void> | null = null;
  /** hounds, bows, leaves */
  hart() { return (this.west ??= this.fetch('hart').then(() => this.decode()).catch(() => { this.west = null; })); }
  private far: Promise<void> | null = null;
  /** the music and the noises of a duel */
  duel() { return (this.far ??= this.fetch('duel').then(() => this.decode()).catch(() => { this.far = null; })); }
  private async decode() { const c = this.ctx; if (!c) return; const L = [...this.raw]; this.raw.clear(); await Promise.all(L.map(async ([n, b]) => { try { this.buf.set(n, await c.decodeAudioData(b)); } catch { /* one missing sound must never stop the game */ } })); }
  /** browsers only allow sound after a click or key press */
  async wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; } const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' })); const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 9; lim.attack.value = 0.002; lim.release.value = 0.14; this.out = c.createGain(); this.fx = c.createGain(); this.bed = c.createGain(); this.fx.connect(this.out); this.bed.connect(this.out); this.music = c.createGain(); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 18000; this.tone.Q.value = 0.3; this.music.connect(this.tone); this.tone.connect(this.out); this.out.connect(lim); lim.connect(c.destination); this.levels(); await this.got.catch(() => {});
    await this.decode(); for (const n of Object.keys(loops)) { if (LAYERED.has(n)) continue; const g = c.createGain(); g.gain.value = 0; g.connect(SONGS.has(n) ? this.music : this.bed); this.loopG.set(n, g); this.loopNext.set(n, c.currentTime + 0.05); }
  }
  levels() { if (!this.ctx) return; const t = this.ctx.currentTime; this.out.gain.setTargetAtTime(this.vol.master, t, 0.05); this.fx.gain.setTargetAtTime(this.vol.effects, t, 0.05); this.music.gain.setTargetAtTime(this.vol.music * 0.62, t, 0.1); this.bed.gain.setTargetAtTime(this.muted ? 0 : this.vol.world, t, this.muted ? 0.25 : 0.4); }
  /** the field falls silent while a page is open; the page itself can still be heard */
  mute(m: boolean) { this.muted = m; this.levels(); }
  /** returns a way to end it early */
  play(name: string, o: Opt = {}): (() => void) | void {
    const c = this.ctx; if (!c || c.state !== 'running') return; const set = this.sets.get(name); if (!set) return; const now = c.currentTime; if (now - (this.last.get(name) ?? -1) < 0.022 && !o.delay) return; this.last.set(name, now); const b = this.buf.get(set[Math.floor(Math.random() * set.length)]!); if (!b) return;
    let v = o.v ?? 1, pan = 0; if (o.x !== undefined) { const dx = o.x - this.hx, dz = o.z! - this.hz, d = hyp(dx, dz); const R = o.reach ?? 2.5; v *= 1 / (1 + Math.max(0, d - R) * (o.reach ? 1.6 / (R + 7) : 0.17)); pan = clamp(dx / 11, -0.75, 0.75); if (v < 0.03) return; }
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = (o.r ?? 1) * (1 + (Math.random() - 0.5) * 2 * (o.vary ?? 0.05)); g.gain.value = v; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(o.bed ? this.bed : this.fx); s.start(now + (o.delay ?? 0)); return () => { const q = c.currentTime; g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(0, q, 0.05); s.stop(Math.max(q, now + (o.delay ?? 0)) + 0.35); };
  }
  /** the music of a duel: how loud each layer is, how open it sounds (0 to 1), and how fast that changes. Null lets it end */
  score(v: readonly number[] | null, open = 1, k = 0.6, tune: Tune = 'duel') {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime; if (!v) { const s = this.song; if (!s) return; for (const g of s.g) g.gain.setTargetAtTime(0, t, k); for (const x of s.src) { try { x.stop(t + k * 6); } catch { /* it has ended already */ } } this.song = null; return; }
    const L = LAYERS[tune]; if (!this.song) { if (L.some((n) => !this.buf.has(n))) return; this.song = { next: t + 0.04, src: [], g: L.map((_, i) => { const g = c.createGain(); g.gain.value = v[i] ?? 0; g.connect(this.music); return g; }) }; }
    const S = this.song; S.g.forEach((g, i) => g.gain.setTargetAtTime(v[i] ?? 0, t, k)); this.tone.frequency.setTargetAtTime(700 + 17300 * open ** 2.2, t, 0.22);
    if (S.next < t + 0.6) { const at = Math.max(S.next, t); S.src = L.map((n, i) => { const b = c.createBufferSource(); b.buffer = this.buf.get(n)!; b.connect(S.g[i]!); b.start(at); return b; }); S.next = at + (loops as Record<string, number>)[L[0]]!; }
  }
  /** one piece of music, once. Returns a way to end it early */
  piece(name: string, v = 1, delay = 0): () => void { const c = this.ctx, b = this.buf.get(name); if (!c || !b || c.state !== 'running') return () => {}; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + delay; s.buffer = b; g.gain.value = v; s.connect(g); g.connect(this.music); this.tone.frequency.setTargetAtTime(18000, c.currentTime, 0.2); s.start(t); return () => { const q = c.currentTime; g.gain.setTargetAtTime(0, q, 0.25); try { s.stop(q + 1.6); } catch { /* over already */ } }; }
  /** keep the beds going; heat = how much of a fight is on, tune = metres to whoever plays the lute */
  beds(heat: number, gust: number, pond = 99, at: Around = 'field', tune = 99, /** how dark it is outside */ night = 0, /** somebody is after you */ chased = false) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const idle = new Set<string>(), set = (n: string, v: number, k: number) => { this.loopG.get(n)?.gain.setTargetAtTime(v, c.currentTime, k); if (v <= 0 && partOf(n) !== 'first') idle.add(n); };
    const deep = at === 'vault' || at === 'sett', wood = at === 'wood', out = at === 'field' ? 1 : wood ? 0.55 : at === 'town' ? 0.45 : deep ? 0 : 0.05, calm = (1 - heat * 0.8) * (at === 'town' ? 0.5 : out);
    set('water', 0.9 * clamp(1 - pond / 13), 0.8); set('wind', (0.42 + gust * 0.25) * out, 1.2); set('meadow', wood ? 0 : 2.6 * calm * (1 - night), 1.6); set('night', (wood ? 1.7 : 1.15) * calm * night, 1.6); set('inn', at === 'inn' ? 0.85 : 0, 0.8); set('lute', at === 'inn' ? 0.75 / (1 + Math.max(0, tune - 2) * 0.16) : 0, 0.6); set('drums', chased ? 0 : heat * (deep ? 0.6 : 0.75), heat > 0.3 ? 0.8 : 2.4);
    set('vault', at === 'vault' ? 0.9 : 0, 1); set('below', at === 'vault' ? 0.62 - heat * 0.4 : 0, 1.6); set('canopy', wood ? (0.38 + gust * 0.24) * (1 - heat * 0.45) * (1 - night * 0.6) : 0, 1.6); set('den', at === 'sett' ? 0.95 : 0, 1); set('mutton', at === 'sett' ? 0.46 - heat * 0.34 : 0, 1.6);
    /* a tune that never stops is a noise after an hour: two rounds of it, then the wood has the word for one */ set('green', wood && !chased && Math.floor(c.currentTime / (loops as Record<string, number>).green!) % 3 < 2 ? (0.34 - heat * 0.29) * (1 - night * 0.45) : 0, 2.2); set('chased', chased ? 0.85 : 0, chased ? 0.35 : 1.6);
    for (const [n, L] of Object.entries(loops as Record<string, number>)) { if (LAYERED.has(n)) continue; const at = this.loopNext.get(n); if (at === undefined || idle.has(n) || at > c.currentTime + 0.4) continue; const b = this.buf.get(n); if (!b) continue; const s = c.createBufferSource(); s.buffer = b; s.connect(this.loopG.get(n)!); const w = Math.max(at, c.currentTime); s.start(w); this.loopNext.set(n, w + L); }
  }
}
