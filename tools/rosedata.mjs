// Writes the shape of the rose window to a file, so its frame can be carved from the same numbers the game uses.
//   node tools/rosedata.mjs out.json
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' }), r = await v.ssrLoadModule('/src/ui/rose.ts'), w = r.windowOf('warden');
writeFileSync(process.argv[2], JSON.stringify({ side: r.SIDE, hub: r.HUB, band: r.BAND, rim: r.RIM, lights: r.LIGHT_AT, panes: w.panes.map((p) => ({ edge: p.edge, ring: p.ring, key: !!p.key })), bosses: w.bosses })); await v.close(); process.exit(0);
