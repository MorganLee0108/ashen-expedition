const assert=require('node:assert/strict'),{lib:L,verify}=require('./quest.cjs');
const heal=id=>L.DB[id].role==='힐러',front=id=>L.DB[id].pos.length===1&&L.DB[id].pos[0]===0;
const slots=q=>L.roster(q).map(h=>h.id);
function build(q,ids,smart){
 const counts=L.synergies(ids,q);
 let v=0;
 if(smart)for(const c of counts)v+=[0,0,10,29,41,67,225][c];
 const healers=ids.filter(heal).length,guards=ids.filter(front).length;
 v+=healers?73-15*(healers-1):0;
 v+=guards>=1?48+(guards===2?7:0)-120*Math.max(guards-2,0):0;
 for(const id of ids){
  const u=q.party[id];
  v+=L.DB[id].tags.length*1.5+L.DB[id].atk/5;
  if(u)v+=(u.level-1)*6+u.xp*2+u.hp/L.stats(q,u).max*4+u.gear.filter(x=>x!=null).length*2;
 }
 return v
}
function assemble(q,ids,smart){
 const size=Math.min(q.lvl,ids.length);let score=-1e4,chosen=[];
 function combinations(index,team){
  if(team.length===size){const n=build(q,team,smart);if(n>score){score=n;chosen=team}return}
  for(let i=index;i<=ids.length-size+team.length;i++)combinations(i+1,team.concat(ids[i]));
 }
 combinations(0,[]);return {score,chosen}
}
function chooseHero(q,options,smart){
 const current=slots(q),counts=L.synergies(current,q);
 function rate(i){
  const d=L.DB[i],owned=q.party[i];let v=d.tags.length;
  if(!owned){
   v+=current.length<6?35:6;
   if(!current.some(heal)&&heal(i))v+=76;
   if(!current.some(front)&&front(i))v+=48;
   if(smart)v+=d.tags.reduce((s,t)=>s+([0,8,22,14,33,96][counts[t]]??0),0);
  }else v+=owned.xp===2?10:3;
  return v
 }
 const id=[...options].sort((a,b)=>rate(b)-rate(a))[0];
 let replace=null;
 if(L.needsSwap(q,id)){
  const choices=current.filter(i=>!q.layout.includes(i));
  const keep=i=>L.heroTags(i,q).reduce((n,t)=>n+counts[t]**2,0)+q.party[i].xp*2;
  replace=(choices.length?choices:current).sort((a,b)=>keep(a)-keep(b))[0];
 }
 return {id,replace,v:rate(id)}
}
function pickEmblem(q){
 const counts=L.synergies(q.layout,q);
 return L.EMBLEMS.filter(e=>counts[e.trait]<6&&q.layout.some(id=>id!=null&&q.party[id].gear.length<3&&!L.hasItemTrait(q.party[id],e.id)))
  .sort((a,b)=>counts[b.trait]-counts[a.trait])[0]?.id;
}
function play(seed,smart=true,lead=0,visit=()=>{}){
 const q=L.freshRun(seed,lead,2),book=L.freshBook(),log=[];
 while(q.phase==='supply')assert(L.takeSupply(q,'hero',chooseHero(q,L.startOffer(q),smart).id,book));
 for(let r=0;r<35;r++){
  verify(q);
  if(q.phase==='map'){
   visit(q,book);
   const graph=L.roadMap(seed,q.chapter);
   const opt=graph.nodes[q.path.at(-1)].next.map(i=>graph.nodes[i]);
   const order=q.gold>35?['shop','treasure','event','battle','elite']:['treasure','event','battle','shop','elite'];
   const n=opt.sort((x,y)=>order.indexOf(x.kind)-order.indexOf(y.kind))[0];
   assert(L.enterRoom(q,graph,n.id));
  }
  visit(q,book);
  if(q.phase==='shop'){
   const stock=q.room.stock;
   const heroes=[0,1,2].sort((a,b)=>chooseHero(q,[stock[b].id],smart).v-chooseHero(q,[stock[a].id],smart).v);
   for(const k of [heroes[0],5,...heroes.slice(1),3,4]){
    const s=stock[k];if(!s||s.price>q.gold)continue;
    const c=s.type==='hero'?chooseHero(q,[s.id],smart):{};
    if(c.replace!=null&&c.v<13)continue;
    assert(L.purchase(q,k,book,c.replace));
   }
   q.phase='map';continue;
  }
  if(['event','treasure'].includes(q.phase)){if(!L.settleEvent(q,0,book))assert(L.settleEvent(q,1,book));continue}
  assert.equal(q.phase,'battle');
  while(q.lvl<=slots(q).length&&L.buyXP(q)){}
  const ids=assemble(q,slots(q),smart).chosen;
  q.layout=ids.concat(Array(6-ids.length).fill(null));
  L.lineUp(q);
  for(let i=q.bag.length-1;i>=0;i--){
   const it=L.ITEMS[q.bag[i]],priority=id=>q.party[id].gear.length*10-(it.atk?L.DB[id].atk/4:front(id)?7:0);
   for(const id of ids.slice().sort((a,b)=>priority(a)-priority(b)))if(L.equip(q,id,i))break;
  }
  const result=L.simulate(q.layout,L.battleSeed(q),L.teamSpec(q));
  const fight=[q.room.final?5:q.chapter,q.room.floor,ids.length,Math.max(...result.syn),result.tick,result.win,q.layout.slice()];
  log.push(fight);visit(q,book,result);
  assert(result.tick<699);assert(L.settleFight(q,result,book));
  visit(q,book);
  if(['clear','loss'].includes(q.phase))break;
  const {id,replace,v}=chooseHero(q,q.loot.heroes,smart);
  const emblem=smart&&q.loot.emblem?pickEmblem(q):null;
  if(emblem!=null)assert(L.rewardPick(q,emblem,book,'emblem'));
  else if(v<=7&&slots(q).length>=6)assert(L.rewardPick(q,q.loot.gear[0],book,'gear'));
  else assert(L.rewardPick(q,id,book,'hero',replace));
  if(q.phase==='relic'){
   visit(q,book);
   const relic=[0,1,5,6,2,3,4,7,8].find(i=>q.loot.relicOptions.includes(i));
   assert(L.pickRelic(q,relic))
  }
  if(q.phase==='passage'){visit(q,book);assert(L.advanceChapter(q))}
 }
 verify(q);
 return {q,log,book};
}
module.exports={play,pickEmblem,assemble,chooseHero,slots,front};
if(require.main===module){
 const trials=Number(process.argv[2])||100;
 for(const smart of [false,true]){
  let tally=[0,0,0,0,0,0,0],clean=0,samples=[],cap=[0,0,0,0,0,0];
  for(let i=0;i<trials;i++){
   const seed=i?176000+i:251628;
   const {q,log}=play(seed,smart,[0,2,4][i%3]);const step=q.phase==='clear'?6:q.room.final?5:q.chapter;
   tally[step]++;if(step===6&&samples.length<4)samples.push(seed);
   for(const f of log)if(f[1]>=8&&f[3]>=6)cap[f[0]]++;
   if(q.phase==='clear'&&!q.fallen)clean++
  }
  console.log(smart?'focus':'basic','loss C1-4/final/win',tally.slice(1).join(','),'capstone',cap.slice(1).join(','),'won',samples.join(','));
 }
}
