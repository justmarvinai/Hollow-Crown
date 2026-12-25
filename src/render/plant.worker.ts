/** Grows a region in the background, nearest squares first. */
import { visit, type LandId } from '../sim/field';
import { chunksFrom, plant } from './plant';
const W = self as unknown as { onmessage: (e: MessageEvent) => void; postMessage: (m: unknown, t?: Transferable[]) => void };
W.onmessage = (e) => { const { id, x, z, density } = e.data as { id: LandId; x: number; z: number; density: number }; visit(id); for (const c of chunksFrom(x, z)) { const p = plant(c, density); W.postMessage({ c, p }, Object.values(p).map((a) => a.buffer as ArrayBuffer)); } W.postMessage({ c: -1 }); };
