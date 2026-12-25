/** Keeps the picture even. A steady 90 looks smoother than a number that wanders between 100 and 170, so the game picks a rhythm the monitor can keep and stays with it:
 * every refresh, every second, every third. Only when that isn't enough does it draw a little smaller and scale up.
 * What counts is the slow picture, not the usual one: one in twenty that comes too late is what people see as stutter. And it never looks for something better in the middle of a fight, because every change costs one long picture.
 * Pure arithmetic, no browser in here, so the tests can play a slow and a fast computer. */

/** how often (one picture per so many refreshes) and how large (share of the full width) */
export type Step = { every: number; size: number };
export const SIZES = [1, 0.87, 0.77, 0.67, 0.59] as const;
/** what counts as smooth, and from where on more pictures aren't worth a smaller one */
const SMOOTH = 57, PLENTY = 101;

/** all the ways to play on this monitor, best first */
export function ladder(hz: number): Step[] {
  const out: Step[] = []; let last = 1; while (hz / (last + 1) >= SMOOTH) last++;
  for (let n = 1; n <= last; n++) { const fps = hz / n; for (const s of n === last ? SIZES : fps > PLENTY ? [1] : [1, 0.87, 0.77]) out.push({ every: n, size: s }); } return out;
}
const RATES = [60, 72, 75, 90, 100, 120, 144, 165, 170, 175, 180, 200, 240, 280, 300, 360, 480, 500];
const middle = (a: number[], at: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * at))] ?? 0; };

export class Pace {
  hz = 60; step: Step = { every: 1, size: 1 }; private list = ladder(60); private at = 0; private beats: number[] = []; private code: number[] = []; private card: number[] = []; private late: number[] = []; /** of the last few seconds: which pictures came a refresh or more too late */ private missed: number[] = []; private over = 0; private under = 0; private patience = 6; private since = 0; private count = 0; private settle = 1.5;
  /** resize = may the picture get smaller */
  constructor(public resize = true) {}
  /** one refresh of the monitor went by. True = draw now */
  beat(ms: number): boolean { if (ms > 0 && ms < 60) { this.beats.push(ms); if (this.beats.length > 240) this.beats.shift(); if (this.beats.length % 60 === 0) this.listen(); } this.count++; if (this.count < this.step.every) return false; this.count = 0; return true; }
  /** the monitor's own rhythm: the shortest gaps are single refreshes */
  private listen() { const g = middle(this.beats, 0.12); if (!g) return; const hz = 1000 / g, near = RATES.reduce((a, b) => (Math.abs(b - hz) < Math.abs(a - hz) ? b : a)); if (hz < 50 || near === this.hz || Math.abs(near - hz) / near > 0.06 || (near < this.hz && this.beats.length < 200)) return; const size = this.step.size; this.hz = near; this.list = ladder(near); this.at = Math.max(0, this.list.findIndex((s) => near / s.every < 130 && s.size <= size)); this.go(this.at); }
  private go(i: number) { this.at = Math.max(0, Math.min(this.list.length - 1, i)); this.step = this.list[this.at]!; this.code.length = this.card.length = this.late.length = this.missed.length = 0; this.over = this.under = 0; this.settle = 0.7; }
  /** after loading or coming back: don't judge the first moments */
  rest(s = 1.5) { this.settle = Math.max(this.settle, s); this.code.length = this.card.length = this.late.length = this.missed.length = 0; this.over = this.under = 0; }
  private get room() { return 1000 / this.hz; }
  /** what a picture would cost at another size: a quarter of the work doesn't care */
  private guess(ms: number, to: number) { const q = to / this.step.size; return ms * (0.25 + 0.75 * q * q); }
  /** one picture is done. gap = ms since the last one, code = ms of work in here, card = ms of work on the graphics card or -1 if the browser won't say, calm = nobody is fighting. True = the step changed */
  frame(gap: number, code: number, card: number, calm = true): boolean {
    const dt = Math.min(gap, 100) / 1000; this.since += dt; if ((this.settle -= dt) > 0) return false; this.code.push(code); if (card >= 0) this.card.push(card); this.late.push(gap); for (const a of [this.code, this.card, this.late]) if (a.length > 120) a.shift(); if (this.late.length < 24) return false;
    const js = middle(this.code, 0.8), slow = middle(this.code, 0.95), gpu = this.card.length > 12 ? middle(this.card, 0.8) : -1, have = this.room * this.step.every, beat = gpu >= 0 ? middle(this.late, 0.5) : this.late.reduce((a, b) => a + b, 0) / this.late.length;
    this.missed.push(gap > have * 1.45 ? 1 : 0); if (this.missed.length > Math.max(120, (3 * this.hz) / this.step.every)) this.missed.shift(); const often = this.missed.length > 100 && this.missed.reduce((a, b) => a + b, 0) / this.missed.length > 0.05;
    const tight = often || slow > have || (gpu >= 0 ? gpu > have * 0.93 || js > have * 0.93 || beat > have * 1.25 : beat > have * 1.1); this.over = tight ? this.over + dt : Math.max(0, this.over - dt * 2);
    if (this.over > 0.9) { // too slow: the best step that should fit
      let i = this.at + 1; const busy = Math.max(gpu, gpu >= 0 ? 0 : beat * 0.95), fits = (s: Step) => { const r = this.room * s.every * 0.85; return this.guess(busy, s.size) < r && js < r && slow < this.room * s.every * 0.95 && !(often && s.every === this.step.every && busy < r * 0.8); }; while (i < this.list.length - 1 && !(fits(this.list[i]!) && (this.resize || this.list[i]!.size === 1))) i++;
      if (!this.resize) while (i > 0 && this.list[i]!.size < 1) i--; if (i <= this.at) { this.over = 0; return false; } if (this.since < 12) this.patience = Math.min(240, this.patience * 2.5); this.since = 0; this.go(i); return true;
    }
    if (this.at === 0 || !calm) return false; let up = this.at - 1; if (!this.resize) while (up > 0 && this.list[up]!.size < 1) up--; const t = this.list[up]!, r = this.room * t.every, easy = gpu >= 0 ? this.guess(gpu, t.size) < r * 0.74 && js < r * 0.62 && middle(this.code, 0.97) < r * 0.8 : t.every === this.step.every && !tight; this.under = easy ? this.under + dt : Math.max(0, this.under - dt * 3);
    if (this.under > (gpu >= 0 ? this.patience : this.patience * 3)) { this.since = 0; this.go(up); return true; } return false;
  }
}
