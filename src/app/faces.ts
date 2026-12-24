/** Small pictures of your characters for the title and the list. They are kept beside the save files, and losing them loses nothing. */
const KEY = (id: string) => `hollow-crown.face.${id}`;
export const Faces = {
  get: (id: string): string | null => { try { return localStorage.getItem(KEY(id)); } catch { return null; } },
  drop: (id: string) => { try { localStorage.removeItem(KEY(id)); } catch { /* nothing to lose */ } },
  /** cuts x y w h (in page pixels) out of the picture that was just drawn. Only works in the same breath as the drawing */
  take(id: string, from: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
    try { const k = from.width / innerWidth, c = document.createElement('canvas'); c.width = 640; c.height = 400; const q = c.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(from, x * k, y * k, w * k, h * k, 0, 0, 640, 400); const d = q.getImageData(300, 200, 1, 1).data; if (d[0]! + d[1]! + d[2]! < 6) return; localStorage.setItem(KEY(id), c.toDataURL('image/webp', 0.84)); } catch { /* full or private: the crest is shown instead */ }
  },
};
