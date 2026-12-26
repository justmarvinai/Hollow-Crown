/** Announces what happens out there by itself: the tithe wagon, somebody in hiding, the trail of the day, and the horn with the bar that shows how close the hounds are. */
import { CHASE, type SignKind } from '../content/hunt';
import { TEXT } from '../content/text';
import { HAPPEN_TEXT, HABIT_TEXT, WHO, WHO_DOWN } from '../content/text/happen';
import { HUNT_TEXT, WAYS } from '../content/text/hunt';
import { FOLK_TEXT } from '../content/text/town';
import type { Foe } from '../sim/bodies';
import type { Ev, Fight } from '../sim/fight';
import { clamp } from '../sim/math';
import { pegOf } from '../sim/wood';
import type { Says } from './handy';
import { portrait } from './icons';
import { h } from './kit';
import { glyph } from './signs';

/** the name over the big bar, and what else there is to say about them */
export const whoIs = (f: Foe): [string, string] => { const w = WHO[f.named || f.kind] ?? [f.kind, '']; return [w[0], [w[1], ...(f.habits ?? []).map((q) => HABIT_TEXT[q])].filter(Boolean).join('. ')]; };
export const whoDown = (f: Foe) => (f.named ? HAPPEN_TEXT.down(WHO[f.named]?.[0] ?? '') : WHO_DOWN[f.kind] ?? '');
/** which way from here to there */
export const way = (dx: number, dz: number) => WAYS[((Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) % 8) + 8) % 8]!;

export class Herald {
  /** at the top: a hound on its way to you */ bar = h('div'); private dog: HTMLElement; private far: HTMLElement; private on = false; private was = ''; private near = '';
  constructor(private say: Says) { this.bar.id = 'hunted'; this.dog = h('span', 'met1', portrait('hound')); this.far = h('b', ''); this.bar.append(h('span', 'name', HUNT_TEXT.bar), this.far, h('div', 'track1', h('i'), this.dog, glyph('boot'))); }
  clear() { this.on = false; this.was = this.near = ''; this.bar.classList.remove('on', 'close'); }
  /** something you only need to be told once in your life */
  private once(G: Fight, k: string, key: string, t: string) { const id = `tip:${k}`; if (G.story.heard.has(id)) return; G.story.heard.add(id); this.say.hint([key, t]); }
  event(e: Ev, G: Fight) {
    const S = this.say, H = HUNT_TEXT, W = HAPPEN_TEXT, dash = TEXT.keys.dash; switch (e.t) {
      case 'wagon': if (e.s === 'go' || e.s === 'won' || e.s === 'in') { const [a, b] = W.wagon[e.s === 'go' && G.story.deeds.has('barn') ? 'north' : e.s]; S.card({ a, b }); } break;
      case 'runner': if (e.s === 'go') { const [a, b] = W.runner.gone(FOLK_TEXT[e.who].name); S.card({ a, b }); } break;
      case 'sign': { const T = G.hunt.trail, to = e.n < e.of ? T?.signs[e.n] : T && { x: T.lair[0], z: T.lair[1] }, t = H.sign[e.kind][e.k as SignKind], w = to ? way(to.x - e.x, to.z - e.z) : ''; S.chip((e.n < e.of ? H.on : H.last)(t, w), h('i', 'gly', glyph('eye')), 7); break; }
      case 'trophy': { const w = WHO[G.foes.find((f) => f.named && !f.alive && f.pack === 'trail')?.named ?? '']; S.card({ a: W.down(w?.[0] ?? ''), b: e.first ? H.trophy : H.again, big: true }); break; }
      case 'horn': if (e.s === 'horn') S.card({ a: H.horn[0], b: H.horn[1], big: true }); else if (e.s === 'run') { if (G.story.heard.has('tip:run')) break; this.once(G, 'run', TEXT.keys.run, H.run); } else if (e.s === 'bay') S.toast(H.bay); else if (e.s === 'wave') S.toast(H.wave((G.hunt.chase?.wave ?? 0) + 1, CHASE.waves.length)); else if (e.s === 'won') S.card({ a: H.won[0], b: H.won[1], big: true }); else S.toast(H.lost); break;
      case 'snare': if (e.s === 'shut' && e.who === G.hero.id) this.once(G, 'snare', dash, H.snared); break;
      case 'netted': if (e.id === G.hero.id) this.once(G, 'snare', dash, H.snared); break;
      case 'burn': if (e.on) this.once(G, 'burn', dash, H.burn); break;
      case 'glare': if (e.on) this.once(G, 'glare', '!', H.glare); break;
    }
  }
  update(G: Fight) {
    if (G.piles.length && !G.story.heard.has('tip:logs') && pegOf(G, G.hero)) this.once(G, 'logs', TEXT.keys.use, HUNT_TEXT.logs);
    const r = G.happen.runner, p = r && G.packs.find((q) => q.id === 'runner'), by = r && p && p.state !== 'done' && Math.hypot(r.x - G.hero.x, r.z - G.hero.z) < 17 ? r.who : ''; if (by !== this.near) { this.near = by; if (by) this.say.toast(HAPPEN_TEXT.runner.near); }
    const C = G.hunt.chase, on = !!C && (C.s === 'run' || C.s === 'horn'); if (on !== this.on) { this.on = on; this.bar.classList.toggle('on', on); } if (!on) return; const k = String(Math.round(C.gap)); this.dog.style.setProperty('--at', (1 - clamp(C.gap / 70)).toFixed(3)); if (k === this.was) return; this.was = k; this.far.textContent = HUNT_TEXT.metres(+k); this.bar.classList.toggle('close', C.gap < 16);
  }
}
