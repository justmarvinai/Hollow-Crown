/** The pictures of the interface. Made by tools/assets/ui.py and map.py, fetched before the title appears. */
import { choices, SKILL_KEYS, type AbilityId } from '../content/abilities';
import { ARM_IDS, ARMS, type ArmId } from '../content/arms';
import type { Cls } from '../content/look';
const files = import.meta.glob('../../assets/ui/*.{avif,png}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const ART: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.split('/').pop()!.replace(/\.\w+$/, ''), v]));
const held = new Map<string, HTMLImageElement>();
export function picture(n: string): HTMLImageElement { let i = held.get(n); if (!i) { i = new Image(); i.src = ART[n]!; held.set(n, i); } return i; }
/** what nobody needs before they are out in the country: the maps of the other regions and the faces of everybody you have met */
const LATE = /^(map|chart)_|^met$/, ready = (n: string) => (ART[n] ? picture(n).decode().catch(() => {}) : Promise.resolve());
export async function fetchArt() { await Promise.all(Object.keys(ART).filter((n) => !LATE.test(n)).map(ready)); }
/** the rest, one after the other, while the title is up */
export async function fetchRest() { for (const n of Object.keys(ART)) if (LATE.test(n)) await ready(n); }
/** the map of a region, there before you are */
export const fetchMap = (id: string) => Promise.all([ready(`map_${id}`), ready(`chart_${id}`)]);
export const sky = (n: string) => `url(${ART[n]})`;
/** places on the bar */
export type Spot = 'light' | 'heavy' | 'q' | 'e' | 'r' | 'dash' | 'flask' | 'eat';
export type TileName = `light.${ArmId}` | `heavy.${ArmId}` | AbilityId | 'dash' | 'flask';
/** the sheet of a class: its weapons from left to right, then the nine, then dash and flask. The same order as SHEET in tools/assets/ui.py */
export const sheetOf = (cls: Cls): TileName[] => [...ARM_IDS.filter((a) => ARMS[a].cls.includes(cls)).flatMap((a) => [`light.${a}`, `heavy.${a}`] as TileName[]), ...SKILL_KEYS.flatMap((k) => choices(cls, k)), 'dash', 'flask'];
const COLS = 8;
/** where a tile is on its sheet: column, row, rows altogether */
export function tileAt(cls: Cls, n: TileName) { const L = sheetOf(cls), i = Math.max(0, L.indexOf(n)), R = Math.ceil(L.length / COLS); return { x: i % COLS, y: Math.floor(i / COLS), rows: R }; }
export const tile = (cls: Cls, n: TileName) => { const t = tileAt(cls, n); return `background-image:${sky('tiles_' + cls)};background-size:${COLS * 100}% ${t.rows * 100}%;background-position:${(t.x / (COLS - 1)) * 100}% ${(t.y / (t.rows - 1)) * 100}%`; };
