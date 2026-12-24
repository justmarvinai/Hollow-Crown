// Writes the shape of the field to a file, so the map can be drawn from the same rules the game uses.
//   node tools/mapdata.mjs out.json
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' }), f = await v.ssrLoadModule('/src/sim/field.ts'), r = await v.ssrLoadModule('/src/content/packs.ts');
const M = f.MAP, S = 0.25, w = Math.round((M.x1 - M.x0) / S) + 1, h = Math.round((M.z1 - M.z0) / S) + 1, F = { height: f.height, road: f.roadD, track: f.trackD, floor: f.floorD, pond: f.pondD, barley: f.barley, wort: f.wort }, o = {};
for (const [k, g] of Object.entries(F)) { const a = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = g(M.x0 + i * S, M.z0 + j * S); o[k] = Buffer.from(a.buffer).toString('base64'); }
writeFileSync(process.argv[2], JSON.stringify({ map: M, step: S, w, h, fields: o, props: f.PROPS, things: f.THINGS, places: f.PLACES, rests: r.RESTS })); await v.close(); process.exit(0);
