const assert=require('node:assert/strict'),{lib:L}=require('./quest.cjs');
const {freshRun,freshBook,victoryOffers,gearTier,DB,HERO_ODDS,FIGHT_DROPS}=L;
const freq=(n,p)=>Math.round(n/p*1000)/10;
const sample=10000;
for(const [i,kind] of ['battle','elite','boss'].entries()){
 const rule=FIGHT_DROPS[kind],room={kind,id:[1,6,20][i]},q=freshRun(0,0,1);q.room=room;q.chapter=4;
 const equip=[0,0,0],hero=[0,0,0];let second=0;
 for(q.lvl=3;q.lvl<=6;q.lvl++){
  hero.fill(0);
  for(q.seed=0;q.seed<sample;q.seed++){
   const result=victoryOffers(q),{heroes,gear}=result;
   if(q.seed<100)assert.deepEqual(victoryOffers(q),result);
   assert(heroes.length&&gear.length);
   assert.equal(new Set(heroes).size+new Set(gear).size,3);
   assert.equal(heroes.length+gear.length,3);
   assert(gear.every(id=>Number.isInteger(id)&&id>=0&&id<L.START_ITEMS.length&&(kind==='battle'?id<3:id>=3)));
   hero[DB[heroes[0]].tier-1]++;
   if(q.lvl===3){for(const id of gear)equip[gearTier(id)]++;if(gear.length===2)second++}
  }
  hero.forEach((n,k)=>assert(Math.abs(freq(n,sample)-L.heroOdds(q.lvl,kind)[k])<2));
 }
 assert(Math.abs(freq(second,sample)-rule.middleGear)<2);
 equip.forEach((n,k)=>assert(Math.abs(freq(n,sample+second)-rule.gear[k])<2));
 console.log(kind,freq(second,sample),equip.map(n=>freq(n,sample+second)).join('/'));
}
for(const kind of ['battle','elite','boss'])for(const left of [0,1,2,3,9]){
 const q=freshRun(4619,0,0),book=freshBook();
 q.relics=L.RELICS.slice(left).map(r=>r.id);
 q.phase='battle';q.room={kind,id:6};q.layout=[null,null,0,null,null,null];
 const prev=structuredClone(q),bk=structuredClone(book);
 assert(L.settleFight(q,{win:true,end:[{id:0,hp:190}],tick:10},book));
 assert.equal(q.gold,prev.gold+q.loot.gold);assert(q.loot.xp>0);
 assert.deepEqual(q.bag,prev.bag);assert.deepEqual(q.relics,prev.relics);assert.deepEqual(book,bk);
 const options=q.loot.relicOptions;
 assert.equal(options.length,kind==='battle'?0:Math.min(3,left));
 assert.equal(new Set(options).size,options.length);
 assert(options.every(id=>!q.relics.includes(id)));
 assert(!L.pickRelic(q,options[0]));assert(!L.rewardPick(q,10,book,'gear'));
 for(const type of ['gear','hero']){
  for(const id of q.loot[type==='hero'?'heroes':'gear']){
   const run=structuredClone(q),b=structuredClone(book);
   assert(L.rewardPick(run,id,b,type));assert(!L.rewardPick(run,id,b,type));
   assert.deepEqual(run.bag,type==='gear'?[id]:[]);
   if(type==='gear'){assert.deepEqual(run.party,q.party);assert(b.items.includes(id))}
   else {assert(run.party[id]);assert.deepEqual(b.items,bk.items)}
   assert.deepEqual(run.relics,prev.relics);
   if(options.length){
    assert.equal(run.phase,'relic');assert(!L.pickRelic(run,23));assert(L.pickRelic(run,options[0]));
    assert.deepEqual(run.relics,[...prev.relics,options[0]]);assert(!L.pickRelic(run,options[0]));
   }
   assert.equal(run.phase,kind==='boss'?'passage':'map');
   assert.equal(run.gold,q.gold);assert.equal(run.xp,q.xp);
  }
 }
}
