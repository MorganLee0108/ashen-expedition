const assert=require('node:assert/strict'),{dom,assets}=require('./dom.cjs'),{lib,verify}=require('./quest.cjs');
const {play,pickEmblem,assemble,chooseHero,slots,front}=require('./run20.cjs');
let p,A,stage='initial';
const state=()=>p.state(),journey=()=>state().journey, click=s=>p.click(s),sel=s=>p.sel(s),saveScreen=(n,...sizes)=>{if(process.argv.includes('capture'))p.exportPanel(n,...sizes)};
const selector=(key,n)=>'[data-action="'+key+'"]'+(n==null?'':'[data-val="'+n+'"]');
const act=(key,n)=>click(selector(key,n)),back=()=>act('back');
function restore(){
 const raw=p.save(),state0=state(),last=p.window;
 p=dom(A,raw);last.close();assert.deepEqual(journey(),state0.journey);assert.deepEqual(state().book,state0.book);assert.equal(state().mode,state0.mode);assert(!state().saveProblem);
}
const setSeed=n=>{click('#newGame');sel('#seedInput').value=String(n);sel('#seedInput').oninput()};
async function test(){
 A=await assets();p=dom(A);assert.equal(state().mode,'menu');assert(!state().journey);
 stage='practice';click('#practice');assert.equal(state().story,false);
 click('#battle');p.runner.test(15);click('#pause');assert(state().freeze);click('#pause');click('#speed');p.runner.finish();assert.equal(state().overlayName,'result');click('#return');
 click('#modeSwitch');assert(state().story);
 stage='gear';click('#collection');saveScreen('book');back();setSeed(251628);saveScreen('initial');
 click('[data-leader="4"]');assert.equal(sel('[data-leader="4"]').getAttribute('aria-pressed'),'true');assert(!journey());click('[data-leader="0"]');click('#depart');
 act('supplyItem',0);restore();act('supplyItem',1);assert.equal(journey().phase,'map');click('#mapPack');act('packTab','forge');saveScreen('recipes');
 act('combine',0);assert.deepEqual(journey().party[0].gear,[3]);assert.deepEqual(journey().bag,[1]);assert(state().book.items.includes(3));
 act('bagPick',0);act('wear');assert.deepEqual(journey().party[0].gear,[3,1]);back();click('#journeyInfo');act('giveup');act('new');assert(!journey());assert(state().book.items.includes(3));
 stage='launch';setSeed(251628);act('leader',4);act('equipment',2);click('#depart');assert.equal(state().seed,251628);
 saveScreen('supply');
 const choose=(options,prio)=>[...options].sort((a,b)=>prio.indexOf(a)-prio.indexOf(b))[0];
 while(journey().free)act('hero',chooseHero(journey(),lib.startOffer(journey()),true).id);
 assert.equal(journey().phase,'map');assert.equal(lib.roster(journey()).length,3);
 click('#seed');assert(sel('#runNumber').readOnly);back();saveScreen('map');
 const route=[];let firstFight=true;
 while(['map','battle'].includes(journey().phase)){
  const final=journey().room?.final;
  const open=p.runner.selectedRoom().next.map(i=>state().road.nodes[i]);
  const order=journey().gold>35?['shop','treasure','event','battle','elite']:['treasure','event','battle','shop','elite'];
  open.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind));
  const n=final?journey().room:open[0];stage=journey().chapter+'-'+n.floor+' '+n.kind;route.push(n.kind);
  if(!final){assert(sel('#room'+n.id).classList.contains('reachable'));click('#room'+n.id)}
  if(journey().phase==='battle'){
   const q=journey();assert.equal(state().mode,'prep');
   while(q.lvl<=lib.roster(q).length&&!sel('#fieldXP').disabled)click('#fieldXP');
   const team=assemble(q,slots(q),true).chosen,expected=structuredClone(q);
   expected.layout=team.concat(Array(6-team.length).fill(null));lib.lineUp(expected);
   const place=(id,i)=>{
    if(sel('#hero'+id).hidden)click('#rosterPage');
    assert(!sel('#hero'+id).hidden);
    click('#hero'+id);click('#slot'+i);
   };
   for(const id of team)if(!q.layout.includes(id)){
    const i=q.layout.findIndex(a=>a!=null&&!team.includes(a));
    place(id,i<0?q.layout.indexOf(null):i)
   }
   expected.layout.forEach((id,i)=>{if(id!=null&&q.layout[i]!==id)place(id,i)});
   assert.deepEqual(q.layout,expected.layout);
   if(q.bag.length){
    click('#modeSwitch');
    for(let i=q.bag.length-1;i>=0;i--){
     const it=lib.ITEMS[q.bag[i]],priority=id=>q.party[id].gear.length*10-(it.atk?lib.DB[id].atk/4:front(id)?7:0);
     const id=team.slice().sort((a,b)=>priority(a)-priority(b)).find(id=>q.party[id].gear.length<3&&!lib.hasItemTrait(q.party[id],it.id));
     if(id!=null){act('owner',id);act('bagPick',i);act('wear')}
    }
    back()
   }
   if(firstFight)saveScreen('prep');if(n.kind==='boss')saveScreen('boss');click('#battle');assert.equal(state().mode,'fight');
   if(firstFight||final){
    const r=state().run;restore();assert.deepEqual(state().run,r);
   }
   p.runner.test(21);
   if(final){
    const r=state().run;assert(r.events.some(e=>e.k==='totality'));
    p.runner.test(r.events.find(e=>e.k==='totality').t+1);assert.equal(sel('#foeRank').textContent,'2단계');
    p.runner.finish();assert.equal(journey().phase,'clear');break;
   }
   p.runner.finish();assert.equal(journey().phase,'reward');
   if(firstFight){saveScreen('reward');restore();firstFight=false}
   const pay=chooseHero(journey(),journey().loot.heroes,true);
   const emblem=journey().loot.emblem?pickEmblem(journey()):null;
   if(emblem!=null){act('emblems');act('takeEmblem',emblem)}
   else if(pay.v<=7&&slots(journey()).length>=6)act('rewardGear',journey().loot.gear[0]);
   else{act('hero',pay.id);if(pay.replace!=null)act('replaceHero',pay.replace)}
   if(journey().phase==='relic'){restore();act('claimRelic',choose(journey().loot.relicOptions,[0,1,5,6,2,3,4,7,8]))}
   if(n.kind==='boss'){
    assert.equal(journey().phase,'passage');assert.equal(state().overlayName,'passage');restore();
    assert.equal(state().overlayName,'passage');
    const prev=journey().chapter;act('advance');
    if(prev<4){assert.equal(journey().chapter,prev+1);assert.equal(journey().phase,'map')}
    else{assert(journey().room.final);assert.equal(state().mode,'prep')}
   }
  }else if(journey().phase==='shop'){
   const shop=journey(),stock=shop.room.stock;saveScreen('shop');
   const heroes=[0,1,2].sort((a,b)=>chooseHero(shop,[stock[b].id],true).v-chooseHero(shop,[stock[a].id],true).v);
   for(const k of [heroes[0],5,...heroes.slice(1),3,4]){
    const s=stock[k];if(!s||s.price>shop.gold)continue;
    const c=s.type==='hero'?chooseHero(shop,[s.id],true):{};
    if(c.replace!=null&&c.v<13)continue;
    act('buy',k);if(c.replace!=null)act('replaceHero',c.replace);
    assert(sel(selector('buy',k)).disabled)
   }
   restore();act('leave');
  }else{
   assert.equal(state().overlayName,'event');saveScreen(n.kind);act('event',sel(selector('event',0)).disabled?1:0);
  }
  verify(journey());if(n.floor===3)saveScreen('progress');
 }
 assert.equal(journey().phase,'clear');assert.deepEqual(journey(),play(251628,true,4).q);assert.equal(state().overlayName,'ending');assert.equal(sel('#dialog h2').textContent,'모험 완수');saveScreen('clear');restore();
 const book=state().book;act('same');assert(!journey());assert.equal(state().seed,251628);assert.deepEqual(state().book,book);restore();
 console.log('PASS',route.length,'rooms',route.filter(x=>x==='boss').length,'bosses','book',book.heroes.length,book.items.length);
}
test().catch(e=>{console.error(stage,state()?.overlayName,e.stack.slice(0,550));process.exitCode=1})
