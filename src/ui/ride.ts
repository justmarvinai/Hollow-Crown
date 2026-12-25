/** What lies over the picture while the cart is on the road: two dark strips, who says what, where you are, and a key to hold if you have seen enough. app/road.ts says when */
import { ROAD_TEXT as T, type RoadLine } from '../content/text/road';
import { cap, h } from './kit';
/** seconds you hold the key */
const HOLD = 0.75;
export class RideView {
  root = h('div'); private words = h('p', 'words'); private place = h('div', 'where', h('h2', '', T.place), h('p', '', T.hour)); private ring = h('i'); private skipper = h('button', 'hold', cap('Space'), h('span', '', T.skip), this.ring) as HTMLButtonElement; private t = 0; private held = 0; private down = false; private key = false; on = false; /** held long enough */ skip: () => void = () => {};
  constructor() {
    this.root.id = 'ride'; this.skipper.type = 'button'; this.root.append(h('i', 'strip up'), h('i', 'strip low'), this.place, this.words, this.skipper); document.body.append(this.root); const K = ['Space', 'Escape', 'Enter']; addEventListener('keydown', (e) => { if (this.on && K.includes(e.code)) { this.key = true; e.preventDefault(); } }); addEventListener('keyup', (e) => { if (K.includes(e.code)) this.key = false; }); addEventListener('blur', () => { this.key = this.down = false; }); this.skipper.addEventListener('pointerdown', () => { this.down = true; }); addEventListener('pointerup', () => { this.down = false; });
  }
  show(on: boolean) { this.on = on; this.t = this.held = 0; this.key = this.down = false; this.root.classList.toggle('on', on); this.place.classList.remove('on'); this.line(null); this.root.classList.remove('dark'); }
  dark(on: boolean) { this.root.classList.toggle('dark', on); }
  line(l: RoadLine | null) { this.words.classList.toggle('on', !!l); if (!l) return; const dun = l.startsWith('will'), n = h('b', '', dun ? T.dunstan : T.hob); this.words.replaceChildren(n, h('span', '', T[l])); }
  update(dt: number) { if (!this.on) return; this.t += dt; this.place.classList.toggle('on', this.t > 0.9 && this.t < 6.2); const d = this.key || this.down; this.held = Math.max(0, Math.min(HOLD, this.held + (d ? dt : -dt * 3))); this.ring.style.scale = `${this.held / HOLD} 1`; this.skipper.classList.toggle('now', d); if (this.held >= HOLD) { this.held = 0; this.key = this.down = false; this.skip(); } }
}
