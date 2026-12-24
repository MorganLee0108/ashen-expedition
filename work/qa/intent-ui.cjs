const assert=require('node:assert/strict'),{dom,assets}=require('./dom.cjs'),{lib:L}=require('./quest.cjs');
const {fixture,sim,axes,bells,king}=require('./tactics.cjs');
const capture=new Set(process.argv.slice(2));
async function run(){
 const a=await assets();
 for(const [id,name,layout] of [[L.AXEMAN,'axe',axes],[L.CANTOR,'bell',bells],[L.LORD,'king',king]]){
  const {store,q}=fixture(id,layout),p=dom(a,store),{sel,click,runner,state}=p;
  const save=key=>{if(capture.has(key))p.exportPanel(key,1366,475.40625);
   if(capture.has(key+'-s'))p.exportPanel(key+'-s',568,170);
   if(capture.has(key+'-m'))p.exportPanel(key+'-m',844,232)};
  const go=(n,key)=>{runner.test(n);if(key)save(key)};
  assert.equal(state().mode,'prep');assert.equal(sel('#intentHUD').hidden,false);save(name);
  if(id===L.AXEMAN){
   click('#hero2');click('#slot0');click('#hero4');click('#slot1');assert(sel('#castRisk').textContent.includes('회피'));save('dodge');
   click('#hero2');click('#slot3');click('#hero4');click('#slot4');
  }
  if(id===L.CANTOR){
   assert(sel('#castRisk').textContent.includes('2쌍'));click('#hero3');click('#remove');click('#hero0');click('#remove');
   assert(sel('#castRisk').textContent.includes('반사'));save('scatter');
   click('#hero3');click('#slot1');click('#hero0');click('#slot2');
  }
  assert.deepEqual(state().layout,layout);click('#battle');assert.equal(state().mode,'fight');
  const r=state().run;assert.equal(r.win,sim(q).win);
  go(10);click('#pause');go(11);assert.equal(state().freeze,true);click('#pause');click('#speed');
  if(id===L.LORD){
   const broken=r.events.find(e=>e.k==='shatter').t;go(broken-1);assert.equal(sel('#foeRank').textContent,'1단계');
   go(broken+1,'broken');assert.equal(sel('#foeRank').textContent,'2단계');assert(sel('#castRisk').textContent.includes('48'));
   go(broken+38,'fall');go(broken+42,'meteor');
  }else{go(28,name+'-warn');go(36,name+'-cast')}
  runner.finish();assert(sel('#intentHUD').hidden);assert(['reward','loss'].includes(state().journey.phase));
  if(r.win){
   const {phase,loot}=state().journey;
   assert.equal(phase,'reward');
   assert.equal(loot.relicOptions.length,3);
   assert.equal(new Set(loot.relicOptions).size,3);
  }
  p.window.close();
 }
 console.log('PASS HUD, rearrange, warning, pause, phase, 2x and drops');
}
run().catch(err=>{console.error(err.stack.slice(0,400));process.exitCode=1})
