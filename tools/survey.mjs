// The real world photographed from straight above, square by square: what tools/assets/map.py paints the maps from.
//   npm run lab && IN=kingsacre OUT=/tmp/survey node tools/shoot.mjs tools/survey.mjs 512 512 q=high
// PART=0/3 does every third square, so several can run at the same time. ONLY=x,z does the one there.
import { mkdirSync, writeFileSync } from 'node:fs';
export default async ({ page }) => {
  const out = process.env.OUT, at = process.env.IN ?? 'kingsacre', PX = +(process.env.PX ?? (at === 'horse' ? 64 : 16)), SQ = 512 / PX, [part, parts] = (process.env.PART ?? '0/1').split('/').map(Number); mkdirSync(out, { recursive: true });
  const M = await page.evaluate(async (at) => {
    const s = HC.stage; HC.game.store = () => {}; await HC.go(at); const g = HC.game, U = s.U; g.fight.foes.length = 0; g.fight.folk && (g.fight.folk.length = 0); g.show.town.clear(); g.tick = () => {}; g.chart.sheet(at).land.sun = [-0.52, 0.78, -0.42]; s.world.mood(at === 'horse' ? 'inside' : 'noon'); U.fogD.value = 0; U.cloud.value = 0; U.wind.value = 0;
    for (const c of [s.hero.crowd, ...Object.values(s.crowds)]) { c.flush(0); c.flush = () => {}; } s.scene?.traverse?.((o) => { if (/hero|folk|crowd/i.test(o.name)) o.visible = false; });
    const f = s.world.flora; if (f) { f.fine = 4; const was = f.update.bind(f); f.update = (cam) => was({ position: { x: HC.eye[0], y: 12, z: HC.eye[1], toFixed: 0 }, quaternion: cam.quaternion, fov: cam.fov, aspect: 1, projectionMatrix: cam.projectionMatrix, matrixWorldInverse: cam.matrixWorldInverse }, 34); } return g.fight.land?.map ?? g.chart.sheet(at).land.map; }, at);
  const all = []; for (let z = M.z0; z < M.z1; z += SQ) for (let x = M.x0; x < M.x1; x += SQ) all.push([x + SQ / 2, z + SQ / 2]); const only = process.env.ONLY?.split(',').map(Number), t0 = Date.now(); writeFileSync(`${out}/plan_${at}.json`, JSON.stringify({ at, map: M, px: PX, side: SQ }));
  for (const [i, [x, z]] of all.entries()) { if (only ? Math.abs(only[0] - x) > SQ / 2 || Math.abs(only[1] - z) > SQ / 2 : i % parts !== part) continue;
    const u = await page.evaluate(async ([x, z, side]) => { const s = HC.stage, y = HC.height(x, z), D = side > 20 ? 160 : 90, V = HC.THREE.Vector3; HC.eye = [x, z]; await s.world.flora?.ready(x, z, side); s.cam.aspect = 1; s.cam.near = D - 40; s.cam.far = D + 60; s.cam.up.set(0, 0, -1); s.cam.fov = (2 * Math.atan(side / 2 / D) * 180) / Math.PI; s.cam.position.set(x, y + D, z); s.cam.lookAt(x, y, z); s.cam.updateProjectionMatrix(); for (let i = 0; i < 3; i++) { s.render(new V(x, y + 0.9, z), 0.001); if (i < 2) await new Promise((r) => requestAnimationFrame(r)); } const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(s.canvas, 0, 0, 512, 512); return c.toDataURL('image/png'); }, [x, z, SQ]);
    writeFileSync(`${out}/${at}_${x - SQ / 2}_${z - SQ / 2}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(x, z, ((Date.now() - t0) / 1000).toFixed(1)); }
};
