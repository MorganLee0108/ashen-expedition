// Chapter 1 keeps its original seed stream so existing saves keep the same paths.
const CHAPTERS=[
 {name:'월영 성채',boss:LORD,tip:'상단 화로를 먼저 깨고 전열 둘로 낙성 피해를 나누세요.'},
 {name:'고요의 수도원',boss:ABBESS,tip:'같은 열에 두 명씩 짝을 지으면 종소리가 수녀장에게 반사됩니다.'},
 {name:'가시 묘원',boss:THORN,tip:'후열을 비우면 가시 감옥이 빗나가고 공작이 기절합니다.'},
 {name:'흑철 왕좌',boss:KAISER,tip:'두 행의 인원을 맞추면 참수령은 전열만 약하게 공격합니다.'}
];
const FINAL_GATE={name:'일식의 심연',boss:ECLIPSE,tip:'전열과 후열의 대각선 두 칸을 번갈아 공격합니다. 두 명이 피해를 나눠 받거나 두 칸을 모두 비워 반사하세요.'};
const chapterOf=q=>q?.chapter||1;
const chapterInfo=q=>CHAPTERS[chapterOf(q)-1];
const chapterLabel=q=>q?.room?.final?'최종전 · '+FINAL_GATE.name:'제'+chapterOf(q)+'장 · '+chapterInfo(q).name;
const stageSeed=q=>(q.seed+Math.imul(chapterOf(q)-1,0x9e3779b9))>>>0;
const TYPES={
 camp:['출발','camp','#7ce7d5'],battle:['전투','battle','#dfdbd3'],elite:['정예','skull','#f79463'],
 event:['사건','mystery','#ccacff'],shop:['상점','shop','#ffd172'],treasure:['보물','chest','#77dbbd'],
 boss:['잿불 군주','crown','#ff7654']
};
const ITEMS=[
 ['강철 검날','sword','공격력 +4',4,0,0,'#f9c88c'],
 ['검은 철판','shield','받는 피해 -3',0,3,0,'#b7caff'],
 ['생명의 파편','heart','기본 공격 시 체력 2 회복',0,0,2,'#8de7bb'],
 ['새벽 가르개','battle','공격력 +11',11,0,0,'#ffb469'],
 ['파수꾼의 검','sword','공격력 +6 · 받는 피해 -4',6,4,0,'#ffd780'],
 ['진홍 가시','daggers','공격력 +6 · 기본 공격 시 체력 3 회복',6,0,3,'#fd978d'],
 ['성채의 판금','shield','받는 피해 -8',0,8,0,'#9ed1ff'],
 ['순례자의 성배','chalice','받는 피해 -4 · 기본 공격 시 체력 3 회복',0,4,3,'#89d9de'],
 ['영혼의 심장','heart','기본 공격 시 체력 6 회복',0,0,6,'#83edb3']
].map(([name,icon,text,atk,guard,leech,color],id)=>({id,name,icon,text,atk,guard,leech,color}));
// Emblems fit normal slots but never enter normal loot, recipes or starting gear.
const START_ITEMS=ITEMS.slice(),EMBLEM_LIMIT=3;
const EMBLEMS=TAGS.map(t=>({
 id:START_ITEMS.length+t.id,trait:t.id,name:t.name+' 문장',icon:t.key,color:t.color,
 text:'착용자에게 '+t.name+' 시너지 추가',atk:0,guard:0,leech:0
}));
ITEMS.push(...EMBLEMS);
function equippedTags(h){
 const base=DB[h.id].tags;
 const extra=h.gear.map(id=>ITEMS[id]?.trait).filter(t=>t!=null);
 return extra.length?[...new Set([...base,...extra])]:base;
}
function hasItemTrait(h,id){
 const tag=ITEMS[id]?.trait;
 return tag!=null&&equippedTags(h).includes(tag);
}
const RECIPES=[[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]];
const RELICS=[
 ['순교자의 등불','sun','승리 후 생존한 출전 영웅이 체력을 16 회복합니다.'],
 ['무너진 성문','shield','전투 시작 시 아군에게 보호막 22를 부여합니다.'],
 ['붉은 맹세','battle','모든 아군의 공격력이 4 증가합니다.'],
 ['침묵의 성가','star','영웅 스킬의 피해, 회복량, 보호막이 8 증가합니다.'],
 ['가시 왕관','crown','아군이 받는 충돌 피해가 12 감소합니다.'],
 ['망자의 향로','heart','아군이 기본 공격을 할 때마다 체력을 2 회복합니다.'],
 ['사자의 인장','crest','아군이 받는 피해가 2 감소합니다.'],
 ['잿빛 주화','coin','전투 승리 시 금화 10개를 추가로 획득합니다.'],
 ['기록관의 깃펜','book','전투 승리 시 원정대 경험치를 1 더 얻습니다.']
].map(([name,icon,text],id)=>({name,icon,text,id,color:'#ffcb78'}));
const BORDER=[0,0,0,2,3,4,0],XP_PRICE=8,REROLL_PRICE=4;
const freshBook=()=>({heroes:[0,2,4],items:[0,1,2]});
const stream=(q,salt)=>seedRng(Math.imul((stageSeed(q)+1)>>>0,73939133)^Math.imul(salt,1013904223));
const shuffled=(arr,rng)=>{let a=arr.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function roadMap(seed,chapter=1){
 const rng=stream({seed,chapter},11),pick=arr=>arr[Math.floor(rng()*arr.length)];
 const layers=[
  ['camp'],['battle','battle'],
  ['event','battle',pick(['treasure','shop'])],
  ['shop','elite','battle'],
  ['battle',pick(['event','elite','battle'])],
  ['treasure','battle',pick(['shop','event'])],
  ['battle','elite',pick(['battle','event'])],
  ['shop',pick(['elite','treasure','event'])],['boss']
 ];
 // Later chapters have different forks, but every route still reaches the shop or a reward before the boss.
 if(chapter>1){
  layers[1]=['battle','battle',pick(['event','treasure'])];
  layers[2]=['battle','elite','shop'];
  layers[3]=['battle',chapter===3?'treasure':'event'];
  layers[4]=['elite','battle',pick(['event','shop'])];
  layers[5]=['battle',pick(['event','treasure'])];
  layers[6]=['battle','elite',pick(['battle','treasure','event'])];
  layers[7]=['shop',pick(['treasure','event'])];
 }
 const nodes=[],rows=layers.map((l,floor)=>shuffled(l,rng).map((kind,j)=>{
   const x=5.8+10.98*floor+(l.length>1?(rng()-.5)*1.72:0);
   const y=floor===0?55:floor===8?48:l.length===2?34+j*31+(rng()-.5)*8:23+j*24+(rng()-.5)*6;
   const n={id:nodes.length,floor,kind,ix:j,x,y,next:[]};nodes.push(n);return n;
 }));
 for(let i=0;i<rows.length-1;i++){
  const a=rows[i],b=rows[i+1];
  const link=(j,k)=>{if(!a[j].next.includes(b[k].id))a[j].next.push(b[k].id)};
  if(a.length===1)b.forEach((n,k)=>link(0,k));
  else if(b.length===1)a.forEach((n,j)=>link(j,0));
  else if(a.length===2&&b.length===3){link(0,0);link(0,1);link(1,1);link(1,2)}
  else if(a.length===3&&b.length===2){link(0,0);link(1,0);link(1,1);link(2,1);if(rng()<.5)link(0,1);else link(2,0)}
  else{
   a.forEach((_,j)=>link(j,j));
   for(let k=0;k<a.length-1;k++)if(rng()>.48)link(k,k+1);else link(k+1,k);
  }
 }
 // Assign a face to each elite without consuming a route or reward roll.
 const first=stream({seed,chapter},771)()<.5?0:1;
 const champions=CHAPTER_FOES[chapter-1].elites;
 nodes.filter(n=>n.kind==='elite').forEach((n,i)=>n.champion=champions[(i+first)%champions.length]);
 return {nodes,rows,chapter};
}
function heroRecord(id){return {id,hp:DB[id].hp,level:1,xp:0,gear:[]}}
function freshRun(seed,lead,item){
 if(!START_ITEMS[item])item=0;
 const q={seed,lead,item,chapter:1,history:[],phase:'supply',path:[0],party:{},layout:Array(6).fill(null),bag:[],relics:[],lvl:3,xp:0,gold:16,free:2,battles:0,fallen:0,room:null,loot:null,rolling:false};
 enlist(q,lead);q.party[lead].gear.push(item);
 return q;
}
const roster=q=>Object.values(q.party);
const activeCount=q=>q.layout.filter(id=>id!==null).length;
const desired=[[2,5],[5,2,1,4],[3,0],[1,4],[4,1,0,3],[4,1,5,2]];
function rankPreference(id){
 const d=DB[id];
 return desired[id]??d.pos.flatMap(p=>p===0?[5,2]:p===1?[1,4]:[3,0]);
}
function autoSlot(q,id){
 if(q.layout.includes(id)||activeCount(q)>=q.lvl)return;
 const idx=[...rankPreference(id),2,5,1,4,0,3].find(i=>q.layout[i]===null);
 if(idx!==undefined)q.layout[idx]=id;
}
function lineUp(q){
 // Keep the player's current team, then fill any empty places before optimizing skill ranges.
 const ids=[...new Set([...q.layout,q.lead,...roster(q).map(h=>h.id)])].filter(id=>id!=null&&q.party[id]).slice(0,q.lvl);
 let best=Infinity,answer=q.layout;
 const slots=Array(6).fill(null);
 function place(n,score){
  if(score>=best)return;
  if(n===ids.length){answer=slots.slice();best=score;return}
  const id=ids[n],d=DB[id],pref=rankPreference(id);
  for(let i=0;i<6;i++){
   if(slots[i]!=null)continue;
   let cost=d.pos.includes(2-i%3)?0:d.frontOnly?400:100;
   const rank=pref.indexOf(i);
   cost+=rank<0?8:rank;
   if(i<3&&d.range<=2&&q.room?.kind==='boss')cost+=d.frontOnly?6:3;
   slots[i]=id;place(n+1,score+cost);slots[i]=null;
  }
 }
 place(0,0);q.layout=answer;
}
function remember(list,id){if(!list.includes(id))list.push(id)}
const needsSwap=(q,id)=>!q.party[id]&&roster(q).length>=q.lvl+3;
function enlist(q,id,book,replace=null){
 if(!HERO_IDS.includes(id))return false;
 const prev=q.party[id];
 if(prev){prev.xp++;if(prev.xp>=3){prev.level++;prev.xp=0}}
 else{
  if(needsSwap(q,id)){
   if(replace==null||!q.party[replace])return false;
   const slot=q.layout.indexOf(replace);
   q.bag.push(...q.party[replace].gear.filter(x=>x!=null));
   delete q.party[replace];
   if(slot>=0)q.layout[slot]=id;
  }
  q.party[id]=heroRecord(id);autoSlot(q,id)
 }
 if(book)remember(book.heroes,id);
 return true;
}
function acquire(q,id,book){q.bag.push(id);remember(book.items,id)}
const GEAR_SLOTS=[0,1,2];
const wornCount=h=>h.gear.filter(item=>item!=null).length;
function itemSum(q,h,k){return h.gear.reduce((sum,item)=>item==null?sum:sum+ITEMS[item][k],0)}
// Only after every unique relic is owned do elite and boss chests offer upgrades.
const RELIC_UPGRADES={
 0:['승리 후 생존한 출전 영웅의 회복량',5],
 1:['전투 시작 시 아군 보호막',8],
 2:['모든 아군의 공격력',2],
 3:['영웅 스킬 피해·회복량·보호막',4],
 6:['아군이 받는 피해 감소량',1]
};
const relicBonus=(q,i)=>(q.upgrades?.[i]||0)*RELIC_UPGRADES[i][1];
function fightRelics(q,rng){
 const pool=relicOffers(q,rng);
 if(pool.length||chapterOf(q)===1)return pool.slice(0,3);
 return shuffled(Object.keys(RELIC_UPGRADES).map(Number),rng).slice(0,3);
}
function stats(q,h){
 const d=DB[h.id],up=h.level-1,has=i=>q.relics.includes(i);
 const max=Math.round(d.hp*(1+.20*up+.03*h.xp));
 const power=d.atk+up*5+h.xp+itemSum(q,h,'atk')+(has(2)?4+relicBonus(q,2):0);
 return {hp:h.hp,max,power,tags:equippedTags(h),guard:itemSum(q,h,'guard')+(has(6)?2+relicBonus(q,6):0),leech:itemSum(q,h,'leech')+(has(5)?2:0),amp:up*12+(has(3)?8+relicBonus(q,3):0),shield:has(1)?22+relicBonus(q,1):0,brace:has(4)?12:0}
}
function gainXP(q,n){
 if(q.lvl>=6)return;
 q.xp+=n;
 while(q.lvl<6&&q.xp>=BORDER[q.lvl]){q.xp-=BORDER[q.lvl];q.lvl++}
 if(q.lvl===6)q.xp=0;
}
function buyXP(q){
 if(q.lvl>=6||q.gold<XP_PRICE)return false;
 q.gold-=XP_PRICE;gainXP(q,1);return true;
}
// Bag entries are a list. Equipment indexes are physical slots, including any gaps.
function equip(q,id,index,slot){
 const h=q.party[id];
 if(!h||!Number.isInteger(index)||q.bag[index]==null||hasItemTrait(h,q.bag[index]))return false;
 if(slot===undefined)slot=GEAR_SLOTS.find(i=>h.gear[i]==null);
 if(!GEAR_SLOTS.includes(slot)||h.gear[slot]!=null)return false;
 while(h.gear.length<slot)h.gear.push(null);
 h.gear[slot]=q.bag.splice(index,1)[0];return true;
}
function clearGearSlot(h,index){
 h.gear[index]=null;
 while(h.gear.length&&h.gear.at(-1)==null)h.gear.pop();
}
function unequip(q,id,index){
 const h=q.party[id];
 if(q.phase!=='shop'||!h||!GEAR_SLOTS.includes(index)||h.gear[index]==null)return false;
 q.bag.push(h.gear[index]);clearGearSlot(h,index);return true;
}
function planRecipe(q,id,n){
 const h=q.party[id];if(!h||!RECIPES[n])return null;
 const sources=[...q.bag.map((item,i)=>({item,i,e:false})),...GEAR_SLOTS.filter(i=>h.gear[i]!=null).map(i=>({item:h.gear[i],i,e:true}))];
 const use=[];
 for(const ingredient of RECIPES[n]){
  const j=sources.findIndex(src=>src.item===ingredient);
  if(j<0)return null;
  use.push(sources.splice(j,1)[0]);
 }
 return use;
}
function pairRecipe(a,b){
 if(!a||!b||(a.e===b.e&&a.i===b.i))return -1;
 return RECIPES.findIndex(([x,y])=>(x===a.item&&y===b.item)||(x===b.item&&y===a.item));
}
function forge(q,id,n,book,pair=null){
 const hero=q.party[id],use=pair??planRecipe(q,id,n);
 if(!hero||!RECIPES[n]||use?.length!==2||pairRecipe(...use)!==n)return false;
 const slots=src=>src.e?hero.gear:q.bag;
 // Recheck both exact slots before consuming either one, even for identical ingredients.
 if(use.some(s=>!Number.isInteger(s.i)||slots(s)[s.i]!==s.item))return false;
 const [from,to]=use;
 if(from.e||to.e){
  // A targeted fusion keeps its destination. A recipe uses the first worn slot.
  const keep=from.e&&(!to.e||(!pair&&from.i<to.i))?from:to;
  const other=keep===from?to:from;
  hero.gear[keep.i]=n+3;
  if(other.e)clearGearSlot(hero,other.i);else q.bag.splice(other.i,1);
 }else if(pair){
  q.bag[to.i]=n+3;q.bag.splice(from.i,1);
 }else{
  q.bag.splice(Math.max(from.i,to.i),1);q.bag.splice(Math.min(from.i,to.i),1);
  q.bag.push(n+3);
 }
 remember(book.items,n+3);return true;
}
// Roll a grade for each slot, then draw from that grade without replacement.
const HERO_POOLS=HERO_TIERS.map(g=>HEROES.filter(d=>d.tier===g.tier).map(d=>d.id));
const HERO_ODDS=[[64,30,6],[56,34,10],[49,37,14],[44,38,18]];
function heroOdds(level,kind='shop'){
 const bonus=kind==='boss'?[-10,4,6]:kind==='elite'?[-6,3,3]:[0,0,0];
 return HERO_ODDS[level-3].map((w,i)=>w+bonus[i]);
}
const FIGHT_DROPS={
 battle:{middleGear:25,gear:[100,0,0]},
 elite:{middleGear:50,gear:[0,75,25]},
 boss:{middleGear:75,gear:[0,40,60]}
};
// The existing recipes produce either a specialized item or a two-effect item.
function gearTier(id){
 if(ITEMS[id]?.trait!=null)return -1;
 const pair=RECIPES[id-3];
 return !pair?0:pair[0]===pair[1]?1:2;
}
const gearByTier=ROLES.map((_,tier)=>START_ITEMS.filter(d=>gearTier(d.id)===tier).map(d=>d.id));
function hireOffer(q,rand,starter=false,count=3,kind='shop',avoid=null){
 const pools=HERO_POOLS.map(ids=>ids.filter(id=>!starter||!q.party[id]));
 const list=[],weights=heroOdds(q.lvl,kind);
 for(let slot=0;slot<count;slot++){
  const odds=weights.map((weight,k)=>pools[k].length?weight:0);
  let roll=rand()*odds.reduce((a,b)=>a+b,0),tier=0;
  while(tier<odds.length&&roll>=odds[tier])roll-=odds[tier++];
  if(tier===odds.length)break;
  const pool=pools[tier];
  // Prefer fresh faces on a reroll without changing the grade odds.
  const fresh=avoid?pool.filter(id=>!avoid.has(id)):pool;
  const options=fresh.length?fresh:pool;
  const index=pool.indexOf(options[Math.floor(roll*options.length/odds[tier])]);
  list.push(pool.splice(index,1)[0]);
 }
 return list;
}
function startOffer(q){return hireOffer(q,stream(q,500-q.free),true)}
function takeSupply(q,kind,id,book){
 if(q.phase!=='supply'||q.free===0)return false;
 if(kind==='hero'&&startOffer(q).includes(id))enlist(q,id,book);
 else if(kind==='gear'&&[0,1,2].includes(id))acquire(q,id,book);
 else return false;
 if(--q.free===0)q.phase='map';return true;
}
function relicOffers(q,rng){
 return shuffled(RELICS.map(r=>r.id).filter(i=>!q.relics.includes(i)),rng);
}
function nextRelic(q,rng){return relicOffers(q,rng)[0]??null}
function heroStock(q,rng,avoid){
 return hireOffer(q,rng,false,3,'shop',avoid).map(id=>({type:'hero',id,price:heroGrade(id).price}));
}
function shopOffer(q,node){
 const rng=stream(q,1000+node.id);
 const stock=heroStock(q,rng);
 for(const id of shuffled([0,1,2],rng).slice(0,2))stock.push({type:'gear',id,price:8});
 const relic=nextRelic(q,rng);if(relic!=null)stock.push({type:'relic',id:relic,price:22});
 return stock;
}
function rerollShop(q){
 const room=q.room;
 if(q.phase!=='shop'||room?.kind!=='shop'||!room.stock||q.gold<REROLL_PRICE)return false;
 const count=(room.rerolls??0)+1;
 const rng=stream(q,1000+room.id+Math.imul(count,0x9e3779b1));
 const unsold=new Set(room.stock.slice(0,3).filter(o=>!o.sold).map(o=>o.id));
 const next=heroStock(q,rng,unsold);
 room.stock.splice(0,3,...next);
 room.rerolls=count;
 q.gold-=REROLL_PRICE;
 return true;
}
function purchase(q,k,book,replace=null){
 if(q.phase!=='shop')return false;
 const offer=q.room.stock[k];
 if(!offer||offer.sold||offer.price>q.gold)return false;
 if(offer.type==='hero'&&!enlist(q,offer.id,book,replace))return false;
 q.gold-=offer.price;offer.sold=true;
 if(offer.type==='gear')acquire(q,offer.id,book);
 if(offer.type==='relic')remember(q.relics,offer.id);
 return true;
}
function eventOffer(q,n){
 const rng=stream(q,100+n.id),relic=nextRelic(q,rng);
 const piece=Math.floor(3*rng()),full=3+Math.floor(6*rng());
 if(n.kind==='treasure')return {title:'묻힌 성물함',text:'자물쇠가 부서졌다. 무너지는 지하실에서 한 상자만 꺼낼 수 있다.',opts:[relic==null?{gold:24}:{relic},{gear:full,gold:6}]};
 if(rng()<.5)return {title:'검은 종탑',text:'종지기가 제단에서 낡은 성물을 내민다. 탑의 기록을 읽고 병법을 익힐 수도 있다.',opts:[relic!=null?{gold:-8,relic}:{gear:full},q.lvl<6?{xp:2,gold:6}:{gold:20}]};
 return {title:'버려진 대장간',text:'마지막 장작이 타들어 간다. 화로를 쓸지 남은 재료를 챙겨 떠날지 결정한다.',opts:[{gear:full,gold:-6},{gear:piece,gold:11}]};
}
function settleEvent(q,index,book){
 if(!['event','treasure'].includes(q.phase))return false;
 const choice=q.room.offer.opts[index];if(!choice||q.gold+(choice.gold||0)<0)return false;
 if(choice.relic!=null)remember(q.relics,choice.relic);
 if(choice.gear!=null)acquire(q,choice.gear,book);
 if(choice.xp)gainXP(q,choice.xp);
 q.gold+=choice.gold||0;q.phase='map';return true;
}

// Encounter ids 10-12 are independent copies of the three ordinary monsters.
function makeEncounter(q,n){
 const f=n.floor,elite=n.kind==='elite',chapter=chapterOf(q);
 const rng=stream(q,1204+n.id),swap=rng()<.5?1:0;
 const {ranks:[vanguard,raider,support],elites}=CHAPTER_FOES[chapter-1];
 if(n.kind==='boss'&&(n.final||chapter>1)){
  const id=n.final?ECLIPSE:chapterInfo(q).boss;
  const boss={id,r:1,p:0,hp:DB[id].hp,power:DB[id].atk,amp:0};
  if(n.final)return [boss];
  const guard=[null,null,LANTERN,ROOT,GUARD][chapter];
  return [boss,{id:guard,r:0,p:guard===LANTERN?2:0,hp:Math.round(DB[guard].hp*(.9+.12*chapter)),power:DB[guard].atk+chapter,amp:0}];
 }
 if(n.kind==='boss')return [
  {id:BRAZIER,r:0,p:2,hp:DB[BRAZIER].hp,power:0,amp:0},
  {id:LORD,r:1,p:0,hp:DB[LORD].hp,power:DB[LORD].atk,amp:0}
 ];
 let choices;
 if(chapter>1&&elite){
  const known=n.champion??roadMap(q.seed,chapter).nodes[n.id]?.champion;
  const champion=elites.includes(known)?known:elites[0];
  choices=[[[champion,0,0],[f===4?raider:support,1,f===4?0:1]]];
  if(f>=6)choices[0].push([vanguard,1,0]);
 }else if(elite){
  const champion=n.champion??roadMap(q.seed,chapter).nodes[n.id]?.champion??AXEMAN;
  // Neither escort displaces heroes, so a successful formation stays reliable.
  choices=[[[champion,0,0],[8,1,2]]];
  if(f>=6)choices[0].push([12,0,2]);
 }else if(chapter>1){
  choices=[[[vanguard,0,0],[raider,1,0]],[[vanguard,1,0],[support,0,1]],[[raider,0,0],[support,1,2]]];
  if(f>=4||chapter===4)choices=[[[vanguard,0,0],[raider,1,0],[support,0,2]],[[raider,0,0],[vanguard,1,0],[support,0,1]]];
 }else if(f===1)choices=n.ix===0?[[[7,0,0]]]:[[[8,1,2]]];
 else if(f<=3)choices=[[[7,0,0],[8,1,2]],[[6,0,0],[7,1,0]],[[6,0,0],[8,0,2]]];
 else choices=[[[6,0,0],[8,0,2],[7,1,0]],[[7,0,0],[8,1,2],[11,1,0]],[[6,1,0],[8,1,2],[12,0,1]]];
 const units=choices[Math.floor(choices.length*rng())];
 const life=chapter>1?(.68+.19*(chapter-1)+.055*f+(elite?.09:0))*[0,1,1,1.27,1.58][chapter]:[0,.47,.56,.64,.73,.87,.95,1.00][f]+(elite?.15:0);
 const harm=chapter>1?(.69+.14*(chapter-1)+.035*f+(elite?.06:0))*[0,1,1,1.12,1.3][chapter]:[0,.40,.54,.61,.68,.77,.9,.95][f]+(elite?.12:0);
 return units.map(([id,line,p])=>({id,r:line^swap,p,
    hp:Math.round(DB[id].hp*life),power:Math.round(DB[id].atk*harm),amp:id>=AXEMAN?0:Math.round((harm-1)*24)}));
}
function enterRoom(q,graph,id){
 if(q.phase!=='map'||graph.chapter!==chapterOf(q)||!graph.nodes[q.path.at(-1)]?.next.includes(id))return false;
 const n=graph.nodes[id];q.path.push(id);q.room={...n};q.loot=null;
 switch(n.kind){
  case 'shop':q.phase='shop';q.room.stock=shopOffer(q,n);break;
  case 'event':case 'treasure':q.phase=n.kind;q.room.offer=eventOffer(q,n);break;
  default:
   q.phase='battle';q.room.monsters=makeEncounter(q,n);
   if(!activeCount(q))lineUp(q);
 }
 return true;
}
function teamSpec(q){
 const statsById=Object.fromEntries(roster(q).map(h=>[h.id,stats(q,h)]));
 return {statsById,monsters:q.room.monsters};
}
function battleSeed(q){return (stageSeed(q)+q.room.id*104729)>>>0}
function canClaimEmblem(q){
 const chapter=chapterOf(q);
 return q.room.kind==='boss'&&!q.room.final&&chapter<=EMBLEM_LIMIT&&!q.emblemChapters?.includes(chapter);
}
function victoryOffers(q){
 const {kind,id}=q.room,odds=FIGHT_DROPS[kind];
 // The first three chapter bosses reserve the middle choice for an emblem.
 const emblem=canClaimEmblem(q);
 const gearCount=!emblem&&stream(q,3100+id)()*100<odds.middleGear?2:1;
 const heroes=hireOffer(q,stream(q,3200+id),false,emblem?1:3-gearCount,kind);
 const roll=stream(q,3300+id),gear=[];
 // Grade is rolled first, then one unused item from that grade. Both gear cards use the same odds.
 while(gear.length<gearCount){
  const pick=roll()*100;
  const tier=pick<odds.gear[0]?0:pick<odds.gear[0]+odds.gear[1]?1:2;
  const pool=gearByTier[tier].filter(id=>!gear.includes(id));
  gear.push(pool[Math.floor(roll()*pool.length)]);
 }
 return emblem?{heroes,gear,emblem}:{heroes,gear};
}
function settleFight(q,result,book){
 if(q.phase!=='battle')return false;
 q.rolling=false;
 const dead=[],fought=activeCount(q);
 for(let k=0;k<q.layout.length;k++){
  const id=q.layout[k];if(id===null)continue;
  const z=result.end[id];
  if(!z.hp){delete q.party[id];dead.push(id);q.fallen++;q.layout[k]=null}
  else q.party[id].hp=z.hp;
 }
 const n=q.room;
 q.loot={dead,fought,tick:result.tick,remaining:result.end.filter(u=>alive(u)&&isFoe(u.id)).length};
 if(!result.win){q.phase='loss';return true}
 const rng=stream(q,2003+n.id);
 const elite=n.kind==='elite',boss=n.kind==='boss';
 const relicOptions=(elite||boss)&&!n.final?fightRelics(q,rng):[];
 const gold=(boss?40:elite?29:16)+Math.floor(5*rng())+(q.relics.includes(7)?10:0);
 const xp=q.lvl<6?1+Number(q.relics.includes(8)):0;
 if(q.relics.includes(0))for(const id of q.layout)if(id!=null)q.party[id].hp=Math.min(stats(q,q.party[id]).max,q.party[id].hp+16+relicBonus(q,0));
 q.gold+=gold;gainXP(q,xp);q.battles++;
 if(n.final){q.loot={...q.loot,gold,xp};q.phase='clear';return true}
 q.loot={...q.loot,gold,xp,relicOptions,...victoryOffers(q)};
 q.phase='reward';return true;
}
function rewardPick(q,id,book,type='hero',replace=null){
 if(q.phase!=='reward')return false;
 if(type==='hero'&&q.loot.heroes.includes(id)){if(!enlist(q,id,book,replace))return false}
 else if(type==='gear'&&q.loot.gear?.includes(id))acquire(q,id,book);
 else if(type==='emblem'&&q.loot.emblem&&canClaimEmblem(q)&&ITEMS[id]?.trait!=null){
  (q.emblemChapters??=[]).push(chapterOf(q));
  acquire(q,id,book);
 }
 else return false;
 // Old saves already received their automatic item and relic before choosing a hero.
 q.loot.chosen={type,id};
 q.phase=q.loot.relicOptions?.length?'relic':afterRewards(q);return true;
}
const afterRewards=q=>q.room.kind==='boss'?'passage':'map';
function advanceChapter(q){
 if(q.phase!=='passage'||q.room?.kind!=='boss'||q.room.final)return false;
 q.loot=null;
 if(chapterOf(q)<CHAPTERS.length){
  (q.history??=[]).push(q.path);
  q.chapter=chapterOf(q)+1;q.path=[0];q.phase='map';q.room=null;
 }else{
  // A separate encounter, with a preparation phase and a distinct seed, after the fourth set of rewards.
  q.room={kind:'boss',id:q.room.id+1,final:true,floor:q.room.floor+1};
  q.room.monsters=makeEncounter(q,q.room);q.phase='battle';
  if(!activeCount(q))lineUp(q);
 }
 return true;
}
function pickRelic(q,id){
 if(q.phase!=='relic'||!q.loot.relicOptions.includes(id))return false;
 if(q.relics.includes(id)){
  if(q.relics.length!==RELICS.length||!RELIC_UPGRADES[id])return false;
  q.upgrades??={};q.upgrades[id]=(q.upgrades[id]||0)+1;
 }else remember(q.relics,id);
 q.phase=afterRewards(q);return true;
}
