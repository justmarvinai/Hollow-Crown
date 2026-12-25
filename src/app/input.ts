import { hyp } from '../sim/math';
import type { Input } from '../sim/fight';
type Press = keyof Input['press'];
const KEY: Record<string, Press> = { Space: 'dash', KeyQ: 'q', KeyE: 'e', KeyR: 'r', Digit1: 'flask', Digit2: 'eat', KeyF: 'use' };
export class Controls {
  down = new Set<string>(); mouse = { x: innerWidth / 2, y: innerHeight / 2, l: false, r: false }; press: Input['press'] = {}; wheel = 0; /** clicks belong to somebody else for the moment and are only noted */ aside = false; clicks: number[] = []; active = false; onKey: (code: string, again: boolean) => boolean = () => false; onLost: () => void = () => {};
  constructor(view: HTMLElement) {
    addEventListener('keydown', (e) => { if (this.onKey(e.code, e.repeat)) { e.preventDefault(); return; } if (!this.active) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'AltLeft', 'AltRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; this.down.add(e.code); const p = KEY[e.code]; if (p) this.press[p] = true; }); addEventListener('keyup', (e) => { if (this.active && e.code.startsWith('Alt')) e.preventDefault(); this.down.delete(e.code); });
    addEventListener('pointermove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; }); view.addEventListener('pointerdown', (e) => { if (!this.active) return; if (this.aside) { this.clicks.push(e.button); return; } if (e.button === 0) { this.mouse.l = true; this.press.light = true; } if (e.button === 2) { this.mouse.r = true; this.press.heavy = true; } view.setPointerCapture(e.pointerId); }); addEventListener('pointerup', (e) => { if (e.button === 0) this.mouse.l = false; if (e.button === 2) this.mouse.r = false; });
    // two buttons can be down at once; browsers report the second as a move
    view.addEventListener('mousedown', (e) => { if (!this.active || this.aside) return; if (e.button === 2 && !this.mouse.r) { this.mouse.r = true; this.press.heavy = true; } if (e.button === 0 && !this.mouse.l) { this.mouse.l = true; this.press.light = true; } }); addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.l = false; if (e.button === 2) this.mouse.r = false; });
    addEventListener('contextmenu', (e) => e.preventDefault()); view.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false }); addEventListener('blur', () => { this.clear(); this.onLost(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.clear(); this.onLost(); } });
  }
  /** Alt shows the names of everything lying about */
  get names() { return this.down.has('AltLeft') || this.down.has('AltRight'); }
  /** ability keys that are down. Some abilities last as long as you hold them */
  get held() { const d = this.down; return { q: d.has('KeyQ'), e: d.has('KeyE'), r: d.has('KeyR'), use: d.has('KeyF') }; }
  clear() { this.aside = false; this.clicks = []; this.down.clear(); this.mouse.l = this.mouse.r = false; this.press = {}; }
  move(): [number, number] { const d = this.down, x = +(d.has('KeyD') || d.has('ArrowRight')) - +(d.has('KeyA') || d.has('ArrowLeft')), z = +(d.has('KeyS') || d.has('ArrowDown')) - +(d.has('KeyW') || d.has('ArrowUp')), l = hyp(x, z) || 1; return [x / l, z / l]; }
}
