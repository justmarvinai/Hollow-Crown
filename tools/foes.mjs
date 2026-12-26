// Portraits of whoever stands against you in a duel, for the order of turns. thumbs.py wants all four in one folder.
// usage: npm run lab && OUT=<folder> node tools/shoot.mjs tools/foes.mjs 320 320 q=high && python tools/assets/thumbs.py <folder> ../../assets/ui/foes.avif
// ONLY=reeve or ONLY=huntmaster does one half
export default async ({ page, snap }) => {
  const out = process.env.OUT, only = process.env.ONLY;
  const set = (id, meshes, go) => page.evaluate(`(async()=>{await HC.stage.folk;await HC.wear({...HC.DEFAULT.warden});const d=await HC.duel({officer:'${id}',who:[]});${go};const st=HC.stage,s=st.world.scene,keep=new Set(${meshes});s.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&!keep.has(o))o.visible=false});st.world.flora.group.visible=false;for(const o of s.children)if(o.isGroup&&![...keep].some(k=>{for(let p=k;p;p=p.parent)if(p===o)return true}))o.visible=false;s.background=new HC.THREE.Color('#6b1d26');s.fog=null;s.fogNode=null;globalThis.D=d;globalThis.head=(f)=>HC.game.show.folk.get(f.id).a.sk.at('head');globalThis.look=(p,a,up,r,fov)=>{const y=HC.height(0,0),n=5;HC.shot([p[0]+Math.sin(a)*n,p[1]-y+up+.12,p[2]+Math.cos(a)*n],[p[0]+(r?Math.cos(a)*r:0),p[1]-y+up,p[2]-(r?Math.sin(a)*r:0)],fov)};})()`);
  if (only !== 'huntmaster') {
    await set('reeve', '[...st.officer.body.meshes,...st.crowds.harvester.meshes]', 'd.him.hire();HC.bout(3.2,()=>null)');
    await snap(`${out}/reeve.png`, `look(HC.game.bout.head(),D.boss.b.face+.42,.15,0,10.4)`); await snap(`${out}/harvester.png`, `look(head(D.hands[0]),D.hands[0].b.face+.35,.03,0,8.4)`);
  }
  if (only !== 'reeve') {
    await set('huntmaster', '[...st.hunter.body.meshes,...st.crowds.hound.meshes]', `const r=HC.stage.render;HC.stage.render=()=>{};for(let i=0;i<900&&!(d.hands.length&&d.hands[0].b.state==='stalk'&&d.actor?.us);i++){if(d.actor!==d.boss&&d.him.intent.move!=='slip'&&!d.hands.length)d.him.intent={move:'slip',at:d.us[0]};for(const f of d.us)f.b.hp=f.b.max;HC.bout(1/60,()=>({k:'guard'}))}HC.stage.render=r;HC.bout(.5,()=>null)`);
    await snap(`${out}/huntmaster.png`, `look(HC.game.bout.head(),D.boss.b.face+.62,.17,0,9.4)`); await snap(`${out}/hound.png`, `look(head(D.hands[0]),D.hands[0].b.face+.62,.02,.02,8.4)`);
  }
};
