const fs=require('node:fs'),assert=require('node:assert/strict');
let load=f=>fs.readFileSync('work/game/'+f+'.js','utf8');
const lib=Function(load('logic')+load('expedition')+';return {roadMap,freshBook,freshRun,hiring:hireOffer,startOffer,takeSupply,enterRoom,settleEvent,settleFight,stats,rewardPick,pickRelic,gearTier,victoryOffers,HERO_ODDS,FIGHT_DROPS,teamSpec,battleSeed,DB,roster,activeCount,RECIPES,ITEMS,RELICS,buyXP,unequip,equip,planRecipe,forge,enlist,lineUp,simulate,purchase,autoSlot,makeEncounter,starting,intentFor,PATTERNS,AXEMAN,CANTOR,BRAZIER,LORD,ABBESS,THORN,KAISER,ECLIPSE,CHAPTERS,FINAL_GATE,advanceChapter,chapterInfo,chapterOf,chapterLabel,fightRelics,relicBonus,HERO_IDS,HEROES,TAGS,traitMembers,synergies,CHAPTER_FOES,isFoe,needsSwap,HERO_TIERS,heroGrade,heroTags,heroOdds,shopOffer,hireOffer,TRAIT_STEPS,EMBLEMS,EMBLEM_LIMIT,START_ITEMS,rerollShop,REROLL_PRICE,hasItemTrait,equippedTags}')();
const {roadMap,freshBook,freshRun,startOffer,takeSupply,enterRoom,settleEvent,settleFight,stats,rewardPick,teamSpec,battleSeed,DB,roster,activeCount,RECIPES,ITEMS,RELICS,buyXP,unequip,equip,planRecipe,forge,enlist,lineUp,simulate,purchase,autoSlot}=lib;
let times=0,stat={},last;
function verify(q){
 const heroes=roster(q);
 assert.equal(q.relics.length,new Set(q.relics).size);
 assert.equal(activeCount(q),new Set(q.layout.filter(i=>i!=null)).size);
 assert(activeCount(q)<=q.lvl&&heroes.length-activeCount(q)<=3);
 assert(q.gold>=0);
 for(const h of heroes){assert(h.gear.length<=3&&h.hp>0&&h.hp<=stats(q,h).max)}
}
function play(seed,smart,lead=0,log=false){
 const q=freshRun(seed,lead,2),book=freshBook(),g=roadMap(seed);
 const pick=(list,preference)=>list.slice().sort((a,b)=>preference.indexOf(a)-preference.indexOf(b))[0];
 while(q.phase==='supply')takeSupply(q,'hero',smart?pick(startOffer(q),[0,1,4,2,3,5]):startOffer(q)[0],book);
 const trail=[];
 while(q.phase==='map'){
  const options=g.nodes[q.path.at(-1)].next.map(k=>g.nodes[k]);
  if(smart)options.sort((a,b)=>['treasure','event','shop','battle','elite'].indexOf(a.kind)-['treasure','event','shop','battle','elite'].indexOf(b.kind));
  const n=options[0];assert(enterRoom(q,g,n.id));trail.push(n.kind);
  if(q.phase==='battle'){
   if(smart){
    while(q.lvl<=roster(q).length&&buyXP(q)){}
    for(let h of roster(q))autoSlot(q,h.id);
    const team=q.layout.filter(id=>id!=null);
    for(let i=q.bag.length-1;i>=0;i--)for(let id of team){
     if(q.party[id].gear.length<2&&equip(q,id,i))break;
    }
   }
   const outcome=simulate(q.layout,battleSeed(q),teamSpec(q));times++;assert(outcome.tick<699);
   if(log)console.log('floor',n.floor,'allies',q.layout.map(id=>id??'-').join(''),outcome.win,outcome.tick,outcome.end.map(z=>z?.hp).join(','));
   assert(settleFight(q,outcome,book));assert(!settleFight(q,outcome,book));
   if(q.phase==='reward'){
    let opts=q.loot.heroes,missing=opts.filter(i=>!q.party[i]);
    const id=smart?pick(missing.length?missing:opts,[0,4,1,5,2,3]):opts[0];
    if(lib.needsSwap(q,id))assert(rewardPick(q,q.loot.gear[0],book,'gear'));
    else assert(rewardPick(q,id,book));
    if(q.phase==='relic')assert(lib.pickRelic(q,q.loot.relicOptions[0]));
   }
  }else if(q.phase==='shop'){
   if(smart)for(let n of [5,0,1,2,4,3])purchase(q,n,book);q.phase='map';
  }else{if(!settleEvent(q,0,book))assert(settleEvent(q,1,book))}
  verify(q);
 }
 return q;
}
if(require.main===module){
for(let seed=1;seed<=300;seed++){
 let g=roadMap(seed);let seen=new Set([0]);assert.equal(g.rows.length,9);for(let n of g.nodes){assert(seen.has(n.id));if(n.kind!=='boss')assert(n.next.length>0);for(let k of n.next){seen.add(k);assert.equal(g.nodes[k].floor,n.floor+1)}}
 for(let kind of ['event','shop','elite','treasure'])assert(g.nodes.some(n=>n.kind===kind));
 for(let intelligent of [false,true]){
  const q=play(seed,intelligent,[0,2,4][seed%3]);let key=(intelligent?'built':'bare')+':'+(q.phase==='passage'?'win':q.room.floor);stat[key]=(stat[key]||0)+1;
 }
}
const sample=play(251628,true);for(let x=0;x<99;x++)assert.deepEqual(play(251628,true),sample);
console.log(stat,times,'battles, seed repeat 100',sample.phase)
}
module.exports={lib,play,verify};
