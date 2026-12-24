const assert=require('node:assert/strict'),{lib:L,verify}=require('./quest.cjs');
const {freshBook,freshRun,roadMap,buyXP,enlist,equip,unequip,forge,takeSupply,startOffer,enterRoom,settleFight,stats}=L;
const book=freshBook(),q=freshRun(251628,0,0);
const first=stats(q,q.party[0]);
for(let i=0;i<2;i++) takeSupply(q,'hero',startOffer(q)[0],book);
assert(!takeSupply(q,'gear',1,book));
assert.equal(q.phase,'map');
enlist(q,0,book);let second=stats(q,q.party[0]);assert(second.max>first.max&&second.power>first.power&&second.hp===first.hp);
enlist(q,0,book);enlist(q,0,book);let next=stats(q,q.party[0]);assert(q.party[0].level===2&&q.party[0].xp===0&&next.amp>second.amp&&next.power>second.power);
const road=roadMap(q.seed);
assert(!enterRoom(q,road,19));assert(enterRoom(q,road,1));assert(!enterRoom(q,road,4));
q.bag.push(0,1,2);assert(equip(q,0,1)&&equip(q,0,1)&&!equip(q,0,0));assert(!unequip(q,0,0));const bag=[...q.bag];
const end=L.teamSpec(q).statsById;end[0].hp=0;
assert(settleFight(q,{win:true,end:Array.from({length:13},(_,i)=>end[i]??null),tick:30},book));assert(!q.party[0]&&!q.layout.includes(0));assert(q.bag.length===bag.length+1&&q.fallen===1);
enlist(q,0,book);assert.deepEqual(q.party[0],{id:0,hp:first.max,level:1,xp:0,gear:[]});
q.gold=200;for(let i=0;i<6;i++)enlist(q,i,book);assert.equal(L.activeCount(q),3);verify(q);
while(buyXP(q)){}assert.equal(q.lvl,6);L.lineUp(q);assert.equal(L.activeCount(q),6);verify(q);
for(const [i,[a,b]] of L.RECIPES.entries()){
 for(const k of [0,1,2]){let t=freshRun(27,2,a);
  t.party[2].gear=[a,b].slice(0,k);t.bag=[a,b].slice(k);
  assert( forge(t,2,i,book)&&!forge(t,2,i,book));
  assert.deepEqual(k?t.party[2].gear:t.bag,[i+3]);assert.deepEqual(k?t.bag:t.party[2].gear,[]);
 }
}
assert.equal(book.items.length,9);assert.equal(book.heroes.length,6);
const defeat=freshRun(37,0,1);for(let i=1;i<6;i++)enlist(defeat,i,book);
defeat.phase='map';enterRoom(defeat,roadMap(37),1);const defeated=L.teamSpec(defeat).statsById;
assert(settleFight(defeat,{win:false,tick:600,end:Object.values(defeated).map(a=>({...a,hp:0}))},book));
assert.equal(defeat.phase,'loss');assert.equal(L.roster(defeat).length,3);assert.equal(defeat.fallen,3);verify(defeat);
console.log('PASS XP, cap, death & rehire, gear x18, bench loss, codex');
