/** What whoever came along says on the way: a remark, a warning, and now and then a short talk. The words are in content/text/mates.ts */
import { BANTER, BARKS, PASSING, type Bark } from '../content/text/mates';
import { MORNING_TEXT } from '../content/text/road';
import { dark } from '../content/time';
import type { MateId } from '../content/mates';
import type { V } from '../anim/v3';
import type { Ev, Fight } from '../sim/fight';
import { voice } from './kit';
import { plate } from './people';

/** how high somebody's voice is */ const TONE: Record<MateId, number> = { hob: 0.84, maud: 1.16, perrin: 1.04 };
type Who = MateId | 'you'; type Line = { who: Who; text: string; t: number; most: number; /** how much it matters. More of it cuts in */ w: number };
export class Chatter {
  /** where a head is in the picture. Set by the game */ head: (who: Who) => V | null = () => null; private now: Line | null = null; private next: Line[] = []; private quiet = 0; private last = new Map<string, number>(); /** seconds until somebody may warn you again */ private worry = 0;
  clear() { this.now = null; this.next = []; this.quiet = 2; }
  private put(who: Who, text: string, w: number, wait = 0) { this.next.push({ who, text, t: -wait, most: 1.9 + text.length * 0.048, w }); }
  /** w = 2 cuts in on anything, 1 waits for a short pause, 0 needs a long one */
  private bark(G: Fight, who: MateId, k: Bark, w: number, wait = 0) { const m = G.mate(who); if (!m || (w < 2 && (this.now || this.next.length || this.quiet > (w ? 0 : -5)))) return; if (w === 2) { this.next = []; this.now = null; } const L = BARKS[who][k], q = who + k, n = ((this.last.get(q) ?? Math.floor(Math.random() * L.length)) + 1) % L.length; this.last.set(q, n); this.put(who, L[n]!, w, wait); }
  private any(G: Fight, up = true): MateId | null { const L = G.mates.filter((m) => !up || m.up); return L.length ? L[Math.floor(Math.random() * L.length)]!.who : null; }
  event(e: Ev, G: Fight) {
    if (e.t === 'morning') { const L = MORNING_TEXT, say = (who: Who, t: string, wait = 0.3) => { if (t) { this.next = []; this.now = null; this.put(who, t, 2, wait); } }; if (e.s === 'wave') say('hob', L.wave[e.n]!); else if (e.s === 'won') say('hob', L.won[e.n]!, 0.9); else if (e.s === 'leaves') say('hob', L.leaves, 0.2); else if (e.s === 'again') say('hob', G.mate('hob') ? L.again : ''); else if (e.s === 'edge') say('you', L.edge, 0); else if (e.s === 'over') say('you', L.over, 3.2); return; }
    if (!G.mates.length && e.t !== 'company' && e.t !== 'joined') return; const w = this.any(G), some = (p: number) => Math.random() < p;
    if (e.t === 'mateDown') this.bark(G, e.who, 'down', 2, 0.7); else if (e.t === 'mateUp') this.bark(G, e.who, 'up', 2, 0.5); else if (e.t === 'mateMove' && e.move === 'lift') { const m = G.mates.find((q) => q.id === e.id); if (m) this.bark(G, m.who, 'lift', 1); } else if (e.t === 'order') { const L = e.who.filter((q) => G.mate(q)?.up), o = L[Math.floor(Math.random() * L.length)]; if (o) this.bark(G, o, e.k, 1, 0.15); } else if (e.t === 'company' && e.on) this.bark(G, e.who, 'hello', 2, 0.6);
    else if (!w) return; else if (e.t === 'beat') { if (!e.told) this.bark(G, w, e.id, 2, 2.4); } else if (e.t === 'pack' && e.state === 'fight') { if (some(0.5)) this.bark(G, w, G.foes.some((f) => f.pack === e.id && f.def.elite) ? 'elite' : 'fight', 1, 0.3); } else if (e.t === 'pack' && e.state === 'done') { if (some(0.6)) this.bark(G, w, 'win', 1, 1.6); } else if (e.t === 'hurt') { if (this.worry <= 0 && G.hero.hp > 0 && G.hero.hp < G.hero.max * 0.3) { this.worry = 25; this.bark(G, G.mate('maud')?.up ? 'maud' : w, 'low', 1); } } else if (e.t === 'chest') { if (some(0.5)) this.bark(G, w, 'chest', 0, 0.8); } else if (e.t === 'took' && e.item && e.item.rare >= 3) { if (some(0.5)) this.bark(G, w, 'find', 0, 0.5); }
    else if (e.t === 'place') { const k = `pass:${e.id}`, L = PASSING[e.id]?.filter(([q]) => G.mate(q)?.up); if (L?.length && !G.story.heard.has(k) && !this.now && !this.next.length) { G.story.heard.add(k); L.forEach(([q, t], i) => this.put(q, t, 0, i ? 0.25 : 1.4)); } } else if (e.t === 'say') this.idle(G, e.who);
  }
  private idle(G: Fight, who: MateId) {
    if (this.now || this.next.length) return; const L = BANTER.flatMap((b, i) => (!G.story.heard.has(`chat${i}`) && b.who.every((q) => G.mate(q)?.up) ? [i] : [])); if (L.length && Math.random() < 0.5) { const i = L[Math.floor(Math.random() * L.length)]!; G.story.heard.add(`chat${i}`); BANTER[i]!.say.forEach(([q, t], n) => this.put(q, t, 0, n ? 0.3 : 0)); return; } this.bark(G, who, dark(G.clock) && Math.random() < 0.4 ? 'night' : 'idle', 1);
  }
  draw(c: CanvasRenderingContext2D, dt: number, G: Fight, at: (x: number, y: number, z: number) => readonly [number, number], k: number) {
    this.worry -= dt; if (G.talking || G.hero.dead) { this.now = null; this.next = []; return; } if (!this.now) { this.quiet -= dt; const n = this.next[0]; if (n && (n.t += dt) >= 0) { this.next.shift(); n.t = 0; if (n.who === 'you' || G.mate(n.who)) { this.now = n; voice.play('talk', 0.13, n.who === 'you' ? 1 : TONE[n.who]); } } if (!this.now) return; }
    const s = this.now, p = this.head(s.who); s.t += dt; if (s.t > s.most || !p) { this.now = null; if (!this.next.length) this.quiet = 3; return; } const [x, y] = at(p[0], p[1] + 0.34, p[2]); c.textAlign = 'center'; c.lineJoin = 'round'; plate(c, s, x, y, k);
  }
}
