const assert=require('node:assert/strict'),{lib:L}=require('./quest.cjs');
const {rerollShop,shopOffer,REROLL_PRICE:cost,purchase}=L;
function fixture(seed,chapter,level){
 const q=L.freshRun(seed,0,2);q.phase='shop';q.chapter=chapter;q.lvl=level;q.gold=900;
 const node=L.roadMap(seed,chapter).nodes.find(n=>n.kind==='shop')||{id:8,kind:'shop'};
 q.room={...node,stock:shopOffer(q,node)};return q;
}
assert.equal(cost,4);
const base=fixture(251628,2,4);
for(const [phase,gold] of [['map',100],['supply',100],['battle',100],['shop',cost-1],['shop',0]]){
 const q={...structuredClone(base),phase,gold},prev=structuredClone(q);
 assert(!rerollShop(q));assert.deepEqual(q,prev);
}
const q=structuredClone(base),book=L.freshBook(),original=structuredClone(q.room.stock);
assert(purchase(q,0,book));assert(purchase(q,3,book));assert(purchase(q,5,book));
const paid=structuredClone(q),before=structuredClone(q.room.stock.slice(3));
assert(rerollShop(q));assert.deepEqual(q.room.stock.slice(3),before);assert(!purchase(q,3,book));assert(!purchase(q,5,book));
assert.deepEqual(q.party,paid.party);assert.deepEqual(q.relics,paid.relics);assert.deepEqual(q.bag,paid.bag);
assert.equal(q.gold,paid.gold-cost);assert.equal(q.room.rerolls,1);assert(q.room.stock.slice(0,3).every(h=>!h.sold));
assert(purchase(q,0,book));assert(q.party[q.room.stock[0].id]);
const exact=structuredClone(base);exact.gold=cost;
assert(rerollShop(exact));assert.equal(exact.gold,0);assert(!rerollShop(exact));
const full=structuredClone(base);full.relics=L.RELICS.map(t=>t.id);full.room.stock=shopOffer(full,full.room);
assert(rerollShop(full));assert.equal(full.room.stock.length,5);
for(let i=0;i<100;i++){
 const a=structuredClone(paid),b=JSON.parse(JSON.stringify(paid));
 for(let j=0;j<6;j++){assert(rerollShop(a));assert(rerollShop(b));assert.deepEqual(a,b)}
}
let maxError=0;
for(let level=3;level<=6;level++){
 const freqs=[0,0,0],count=10000;
 for(let i=0;i<count;i++){
  const q=fixture(100000+i,i%4+1,level),prev=q.room.stock.slice(0,3).map(h=>h.id);
  assert(rerollShop(q));const next=q.room.stock.slice(0,3);
  assert.equal(new Set(next.map(s=>s.id)).size,3);assert(next.some(s=>!prev.includes(s.id)));
  for(const offer of next){const g=L.heroGrade(offer.id);assert.equal(offer.price,g.price);freqs[g.tier-1]++}
 }
 freqs.forEach((n,i)=>{const error=Math.abs(100*n/(3*count)-L.heroOdds(level)[i]);maxError=Math.max(error,maxError);assert(error<1.5)});
}
console.log('PASS 40k rerolls, max grade error',maxError.toFixed(2),'pp, gold/stock/reload/100 replays');
