const assert=require('node:assert/strict'),{lib:L,verify}=require('./quest.cjs');
const pick=(opts,prio)=>prio.find(x=>opts.includes(x))??opts[0];
function campaign(seed=251628,{log=false,onPhase=()=>{},path='safe',lead=0}={}){
 const q=L.freshRun(seed,lead,2),book=L.freshBook(),fights=[];
 const visit=()=>{verify(q);onPhase(q,book)};
 while(q.phase==='supply'){visit();assert(L.takeSupply(q,'hero',pick(L.startOffer(q),[0,4,1,2,3,5]),book))}
 for(let n=0;n<40;n++){
  visit();
  if(q.phase==='map'){
   const g=L.roadMap(seed,q.chapter),options=g.nodes[q.path.at(-1)].next.map(k=>g.nodes[k]);
   const order=path==='risk'?['shop','elite','battle','treasure','event']:['treasure','event','shop','battle','elite'];
   options.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind));
   assert(L.enterRoom(q,g,options[0].id));visit()
  }
  if(q.phase==='shop'){
   for(const k of [5,0,1,2,4,3])L.purchase(q,k,book);q.phase='map';
  }else if(['event','treasure'].includes(q.phase)){
   if(!L.settleEvent(q,0,book))assert(L.settleEvent(q,1,book));
  }else if(q.phase==='battle'){
   while(q.lvl<=L.roster(q).length&&L.buyXP(q)){}
   L.lineUp(q);
   const team=q.layout.filter(id=>id!=null);
   for(let i=q.bag.length-1;i>=0;i--){
    const id=q.bag[i],order=([0,3,5].includes(id)?[5,2,1,3,0,4]:[1,0,5,3,2,4]).filter(x=>team.includes(x));
    order.sort((a,b)=>q.party[a].gear.length-q.party[b].gear.length);
    for(let h of order)if(L.equip(q,h,i))break;
   }
   visit();
   const r=L.simulate(q.layout,L.battleSeed(q),L.teamSpec(q));
   assert(r.tick<699);
   const boss=q.room.kind==='boss';
   const fight=[q.chapter,q.room.floor,r.win,r.tick,r.events.filter(e=>e.k==='cast'&&e.skill).length];
   fights.push(fight);
   if(log&&(boss||!r.win))console.log(fight,q.layout.join(','),q.relics.length,r.end.slice(0,6).map(u=>u?.hp).join(','),r.end.filter(u=>u?.id>=6).map(u=>u.hp).join(','));
   assert(L.settleFight(q,r,book));assert(!L.settleFight(q,r,book));visit();
   if(q.phase==='loss'||q.phase==='clear')break;
   assert.equal(q.phase,'reward');
   const opts=q.loot.heroes,missing=opts.filter(i=>!q.party[i]);
   assert(L.rewardPick(q,pick(missing.length?missing:opts,[0,4,1,5,2,3]),book));
   if(boss||q.room.kind==='elite'){
    assert.equal(q.phase,'relic');visit();
    const choice=pick(q.loot.relicOptions,[0,5,1,6,2,3,4,7,8]);
    assert(L.pickRelic(q,choice));assert(!L.pickRelic(q,choice));
   }
   if(boss){
    visit();assert.equal(q.phase,'passage');
    const {party,bag,relics,lvl,xp,layout,gold,fallen,battles}=structuredClone(q);
    assert(L.advanceChapter(q));assert(!L.advanceChapter(q));
    assert.deepEqual({party:q.party,bag:q.bag,relics:q.relics,lvl:q.lvl,xp:q.xp,layout:q.layout,gold:q.gold,fallen:q.fallen,battles:q.battles},{party,bag,relics,lvl,xp,layout,gold,fallen,battles});
    if(q.room?.final){assert.equal(q.phase,'battle');assert.equal(q.chapter,4)}
    else{assert.equal(q.phase,'map');assert.deepEqual(q.path,[0])}
   }
  }else throw Error(q.phase)
 }
 return {q,book,fights};
}
module.exports={campaign};
if(require.main===module){
 const n=+process.argv[2]||100;
 const sample=campaign(251628,{log:true});
 for(const path of ['safe','risk']){
  const tally={};
  for(let i=0;i<n;i++){
   const {q}=campaign(100001+i,{path,lead:[0,2,4][i%3]});
   const k=q.phase==='clear'?'win':q.room.final?'final':q.chapter;
   tally[k]=(tally[k]||0)+1
  }
  console.log(path,tally)
 }
 if(process.argv.includes('repeat')){
  assert.equal(sample.q.phase,'clear');assert(sample.q.room.final);
  for(let i=0;i<99;i++)assert.deepEqual(campaign(),sample);
  console.log('Deterministic x100')
 }
}
