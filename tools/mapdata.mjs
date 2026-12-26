// Writes the shape of a region to a file, so its map can be drawn from the same rules the game uses.
//   node tools/mapdata.mjs out.json [kingsacre|cross|upper|vault|wood|sett]
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const v = await createServer({ root: new URL('..', import.meta.url).pathname, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' }), f = await v.ssrLoadModule('/src/sim/field.ts'), r = await v.ssrLoadModule('/src/content/packs.ts');
const id = process.argv[3] ?? 'kingsacre'; f.visit(id);
const M = f.MAP, S = 0.25, w = Math.round((M.x1 - M.x0) / S) + 1, h = Math.round((M.z1 - M.z0) / S) + 1, F = { height: f.height, worn: f.wornD, floor: f.floorD, pond: f.pondD, barley: f.barley, wort: f.wort }, o = {}; if (id === 'vault' || id === 'sett') { const { roomy } = await v.ssrLoadModule(`/src/sim/lands/${id}.ts`); F.room = (x, z) => (roomy(x, z) ? 1 : 0); }
if (f.land.open) F.open = f.land.open; for (const [k, g] of Object.entries(F)) { const a = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = g(M.x0 + i * S, M.z0 + j * S); o[k] = Buffer.from(a.buffer).toString('base64'); }
writeFileSync(process.argv[2], JSON.stringify({ id, map: M, step: S, w, h, fields: o, props: f.PROPS, things: f.THINGS, trees: f.land.trees ?? [], places: f.PLACES, rests: r.RESTS.filter((q) => q.land === id) })); await v.close(); process.exit(0);
