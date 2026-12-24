const assert=require('node:assert/strict'),{lib:L}=require('./quest.cjs');
assert.deepEqual(L.TRAIT_STEPS,[2,3,6]);
assert.deepEqual(L.HERO_TIERS.map(g=>L.HEROES.filter(h=>h.tier===g.tier).length),[8,8,4]);
for(const h of L.HEROES)assert.equal(new Set(h.tags).size,L.heroGrade(h.id).traits);
const count=10000;
let maxError=0;
for(let lvl=3;lvl<=6;lvl++)for(const kind of ['shop','battle','elite','boss']){
 const odds=L.heroOdds(lvl,kind),freq=Array.from({length:kind==='shop'?3:2},()=>[0,0,0]);
 assert.equal(odds.reduce((a,b)=>a+b),100);
 const q=L.freshRun(0,0,1);q.lvl=lvl;q.chapter=4;q.room={id:13,kind};
 for(q.seed=0;q.seed<count;q.seed++){
  const draws=()=>kind==='shop'?L.shopOffer(q,q.room).slice(0,3):L.victoryOffers(q).heroes.map(id=>({id}));
  const deck=draws();
  if(q.seed<100)assert.deepEqual(draws(),deck);
  assert.equal(new Set(deck.map(o=>o.id)).size,deck.length);
  deck.forEach(({id,price},idx)=>{
   if(kind==='shop')assert.equal(price,L.heroGrade(id).price);
   freq[idx][L.DB[id].tier-1]++;
  });
 }
 for(const slot of freq){
  const n=slot.reduce((a,b)=>a+b);
  assert(n>2000);
  slot.forEach((v,i)=>{
   const err=Math.abs(100*v/n-odds[i]);
   maxError=Math.max(maxError,err);
   assert(err<3,[lvl,kind,slot,odds,err].join(' '));
  });
 }
}
const book=L.freshBook(),campaign=L.freshRun(146927,0,0);
for(let c=1;c<=4;c++){
 campaign.chapter=c;
 for(const kind of ['battle','elite','boss']){
  const q=campaign;q.phase='reward';q.room={id:21,kind};
  q.loot={...L.victoryOffers(q),relicOptions:[c]};
  const eligible=kind==='boss'&&c<=3;
  assert.equal(!!q.loot.emblem,eligible);
  assert.equal(q.loot.gear.length+q.loot.heroes.length+Number(eligible),3);
  assert(q.loot.gear.every(id=>id<9));
  assert.equal(L.rewardPick(q,9,book,'emblem'),eligible);
  if(eligible){
   assert.equal(q.phase,'relic');assert(!L.rewardPick(q,10,book,'emblem'));
   assert(L.pickRelic(q,c));assert.equal(q.phase,'passage');
   assert(!L.victoryOffers(q).emblem);
  }
 }
}
assert.deepEqual(campaign.bag,[9,9,9]);
assert.deepEqual(campaign.emblemChapters,[1,2,3]);
assert.equal(book.items.filter(id=>id===9).length,1);
for(const e of L.EMBLEMS){
 const tag=e.trait,members=L.traitMembers[tag].map(d=>d.id);
 assert.equal(L.gearTier(e.id),-1);
 const bench=L.HEROES.find(d=>!d.tags.includes(tag)).id;
 const q=L.freshRun(251628,members[0],0);q.lvl=6;
 for(const id of [...members.slice(1,5),bench])assert(L.enlist(q,id,book));
 q.bag=[e.id,e.id];q.phase='battle';q.room={monsters:[{id:7,r:1,p:0,hp:6000,power:1,amp:0}]};
 const sim=()=>L.simulate(q.layout,112233,L.teamSpec(q));
 const activated=r=>r.events.some(ev=>ev.k==='trait'&&ev.tag===tag);
 const grade=L.DB[bench].tier,initial=structuredClone(q);
 assert(!L.equip(q,members[0],0,2));assert.deepEqual(initial,q);
 assert.equal(L.synergies(q.layout,q)[tag],5);assert(!activated(sim()));
 assert(L.equip(q,bench,0,2));assert(!L.equip(q,bench,0,1));
 assert.equal(L.heroTags(bench,q).length,L.DB[bench].tags.length+1);
 const after=sim();assert.equal(after.syn[tag],6);assert(activated(after));
 assert(after.initial[bench].tags.includes(tag));
 const u=after.initial[bench],d=L.DB[bench];
 if(tag===0)assert(u.shield>=24);
 if(tag===1)assert.equal(u.delay,Math.round(d.delay*.8));
 if(tag===2)assert.equal(u.combo,0);
 if(tag===3)assert(u.amp>=20);
 if(tag===4)assert(u.guard>=4);
 if(tag===5)assert.equal(u.aim,0);
 if(tag===6)assert.equal(after.initial[7].delay,Math.round(L.DB[7].delay*1.2));
 if(tag===7)assert(u.shield>=30&&u.amp>=18);
 assert.equal(L.DB[bench].tier,grade);assert(!L.DB[bench].tags.includes(tag));
 assert.equal(L.synergies(q.layout.map(id=>id===bench?null:id),q)[tag],5);
 const restored=JSON.parse(JSON.stringify(q));
 assert.deepEqual(after,L.simulate(restored.layout,112233,L.teamSpec(restored)));
 assert(!L.unequip(q,bench,2));q.phase='shop';assert(L.unequip(q,bench,2));
 assert.deepEqual(q.bag,[e.id,e.id]);assert.equal(sim().syn[tag],5);assert(!activated(sim()));
 assert(!L.freshRun(0,0,e.id).party[0].gear.includes(e.id));
}
console.log('PASS 160k draws, max slot error',maxError.toFixed(2),'pp, 3 emblems per run, 8 equipped 6-person effects incl. restore and removal');
