/** Who you are: class, build, face, hair and colours. Shared by character creation, saves and rendering. */
export type Cls = 'warden' | 'cantor' | 'reaver';
export const CLASSES: Cls[] = ['warden', 'cantor', 'reaver'];
export type Look = { cls: Cls; name: string; build: number; tall: number; face: number; hair: number; beard: number; skin: number; hue: number; cloth: number; helm: boolean; /** your colour on everything you wear, not only on your own class's set */ dye?: boolean };

export const BUILDS = [-0.007, 0, 0.008];                          // padding in metres: lean, even, broad
export const TALL = [0.95, 1, 1.05];
export const FACES = 6, HAIRS = 9, BEARDS = 4;                     // hair 0 and beard 0 are none
export const SKINS = ['#efc6ab', '#dcab8b', '#c99272', '#a9724f', '#80512f', '#5b3822'];
export const HUES = ['#2a201c', '#4b3527', '#7f5a38', '#b98a4c', '#d9bd86', '#a4482a', '#8b8781', '#d8d4cc'];
export const CLOTHS = ['#2b56a3', '#1f7d7a', '#a82f24', '#4e7a35', '#6b3f86', '#c4811f', '#3a4350', '#8f2f55'];
/** the colour each set is painted in; other colours are worked out from these */
export const HOME: Record<Cls, { cloth: string; index: number }> = { warden: { cloth: '#2b56a3', index: 0 }, cantor: { cloth: '#1f7d7a', index: 1 }, reaver: { cloth: '#a82f24', index: 2 } };
export const DEFAULT: Record<Cls, Look> = {
  warden: { cls: 'warden', name: '', build: 2, tall: 1, face: 0, hair: 1, beard: 1, skin: 2, hue: 1, cloth: 0, helm: false },
  cantor: { cls: 'cantor', name: '', build: 0, tall: 1, face: 1, hair: 4, beard: 0, skin: 1, hue: 5, cloth: 1, helm: false },
  reaver: { cls: 'reaver', name: '', build: 1, tall: 1, face: 3, hair: 8, beard: 0, skin: 4, hue: 0, cloth: 2, helm: false },
};
const pick = (n: number, r: () => number) => Math.floor(r() * n);
export function surprise(cls: Cls, r: () => number = Math.random): Look { return { cls, name: '', build: pick(3, r), tall: pick(3, r), face: pick(FACES, r), hair: pick(HAIRS, r), beard: r() < 0.55 ? 0 : 1 + pick(BEARDS - 1, r), skin: pick(SKINS.length, r), hue: pick(HUES.length, r), cloth: r() < 0.5 ? HOME[cls].index : pick(CLOTHS.length, r), helm: false }; }
export function checkLook(x: any): Look | null {
  if (!x || !CLASSES.includes(x.cls)) return null; const n = (v: any, max: number, d: number) => (Number.isInteger(v) && v >= 0 && v < max ? v : d), d = DEFAULT[x.cls as Cls];
  return { cls: x.cls, name: String(x.name ?? '').slice(0, 18), build: n(x.build, 3, 1), tall: n(x.tall, 3, 1), face: n(x.face, FACES, d.face), hair: n(x.hair, HAIRS, d.hair), beard: n(x.beard, BEARDS, 0), skin: n(x.skin, SKINS.length, d.skin), hue: n(x.hue, HUES.length, d.hue), cloth: n(x.cloth, CLOTHS.length, d.cloth), helm: !!x.helm, ...(x.dye ? { dye: true } : {}) };
}
