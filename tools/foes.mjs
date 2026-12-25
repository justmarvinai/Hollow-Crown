// Portraits of whoever stands against you in a duel, for the order of turns.
// usage: npm run lab && OUT=<folder> node tools/shoot.mjs tools/foes.mjs 320 320 q=high && python tools/assets/thumbs.py <folder> ../../assets/ui/foes.avif
export default async ({ page, snap }) => {
  const out = process.env.OUT; await page.evaluate(`(async()=>{await HC.stage.folk;await HC.wear({...HC.DEFAULT.warden});const d=await HC.duel({who:[]});d.him.hire();HC.bout(3.2,()=>null);const st=HC.stage,s=st.world.scene,keep=new Set([...st.officer.body.meshes,...st.crowds.harvester.meshes]);s.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&!keep.has(o))o.visible=false});st.world.flora.group.visible=false;s.background=new HC.THREE.Color('#6b1d26');s.fog=null;s.fogNode=null;const r=st.render;globalThis.D=d;globalThis.look=(p,a,up,r,fov)=>{const y=HC.height(0,0),n=5;HC.shot([p[0]+Math.sin(a)*n,p[1]-y+up+.12,p[2]+Math.cos(a)*n],[p[0],p[1]-y+up,p[2]],fov)};})()`);
  await snap(`${out}/reeve.png`, `(()=>{const h=HC.game.bout.head(),b=D.boss.b;look(h,b.face+.42,.15,0,10.4)})()`);
  await snap(`${out}/harvester.png`, `(()=>{const f=D.hands[0],q=HC.game.show.folk.get(f.id),h=q.a.sk.at('head');look(h,f.b.face+.35,.03,0,8.4)})()`);
};
