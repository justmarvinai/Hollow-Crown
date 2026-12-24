/** The pictures of the interface. Made by tools/assets/ui.py and map.py, fetched before the title appears. */
const files = import.meta.glob('../../assets/ui/*.{avif,png}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const ART: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.split('/').pop()!.replace(/\.\w+$/, ''), v]));
const held = new Map<string, HTMLImageElement>();
export function picture(n: string): HTMLImageElement { let i = held.get(n); if (!i) { i = new Image(); i.src = ART[n]!; held.set(n, i); } return i; }
export async function fetchArt() { await Promise.all(Object.keys(ART).map((n) => picture(n).decode().catch(() => {}))); }
export const sky = (n: string) => `url(${ART[n]})`;
/** where a tile sits in the strip of its class */
export const TILE = { light: 0, heavy: 1, q: 2, e: 3, r: 4, dash: 5, flask: 6 } as const;
export type TileName = keyof typeof TILE;
