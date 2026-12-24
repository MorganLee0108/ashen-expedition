const assert=require('node:assert/strict');
const {lib:L}=require('./quest.cjs');
const {AXEMAN,CANTOR,BRAZIER,LORD,teamSpec,makeEncounter,DB,simulate,battleSeed,intentFor,starting,enterRoom,roadMap}=L;
function fixture(id,layout,seed=251628){
 const seedHero=layout.includes(0)?0:layout.find(x=>x!=null);
 const q=L.freshRun(seed,seedHero,0),book=L.freshBook();
 for(let k of layout)if(k!=null&&k!==seedHero)L.enlist(q,k,book);
 const road=roadMap(seed),n=road.nodes.find(z=>id===LORD?z.kind==='boss':z.champion===id);
 assert(n);q.phase='map';q.free=0;q.layout=layout.slice();q.lvl=Math.max(3,L.roster(q).length);
 const reverse=[n.id];while(reverse.at(-1)!==0)reverse.push(road.nodes.find(z=>z.next.includes(reverse.at(-1))).id);
 q.path=reverse.reverse().slice(0,-1);q.gold=24;assert(enterRoom(q,road,n.id));
 return {q,book,store:{'ashenvanguard.chapter1.1':JSON.stringify(q),'ashenvanguard.book.1':JSON.stringify(book)}};
}
const sim=q=>simulate(q.layout,battleSeed(q),teamSpec(q));
const axes=[null,null,0,2,4,null],bells=[2,3,0,null,4,1],king=[2,3,1,null,4,0];
module.exports={fixture,sim,axes,bells,king};
if(require.main===module){
 const solo=fixture(AXEMAN,axes).q;
 const dodge=structuredClone(solo);dodge.layout=[2,4,0,null,null,null];
 const cleave=sim(solo),empty=sim(dodge);
 assert.deepEqual(cleave.events.filter(e=>e.t===35&&e.k==='hit'&&e.a===AXEMAN&&e.kind==='skill').map(e=>[e.b,e.num]),[[2,52],[4,52]]);
 assert.equal(empty.frames[35][AXEMAN].stun,55);
 assert(!empty.events.some(e=>e.a===AXEMAN&&e.k==='attack'&&e.t>=35&&e.t<55));
 const pair=fixture(CANTOR,[null,4,0,null,1,null]).q,space=structuredClone(pair);space.layout=[4,null,0,null,1,null];
 const ring=sim(pair),bounce=sim(space);
 assert.deepEqual(ring.events.filter(e=>e.t===35&&e.k==='hit'&&e.a===CANTOR&&e.kind==='skill').map(e=>[e.b,e.num]),[[1,38],[4,38]]);
 assert(bounce.events.some(e=>e.k==='hit'&&e.b===CANTOR&&e.kind==='echo'&&e.num===60));
 const base=fixture(LORD,king).q,quick=sim(base),slow=structuredClone(base);
 slow.layout=[null,4,1,2,3,0];const late=sim(slow);
 assert(!quick.events.some(e=>e.skill==='화로 폭발'));assert(late.events.some(e=>e.skill==='화로 폭발'));
 const e=quick.events.find(e=>e.k==='shatter');assert(e);assert.equal(quick.frames[e.t][LORD].stun,e.t+20);
 assert(!quick.events.some(ev=>ev.a===LORD&&ev.k==='attack'&&ev.t>=e.t&&ev.t<e.t+20));
 assert(quick.events.some(ev=>ev.a===LORD&&ev.skill==='낙성 심판'&&ev.power===48&&ev.cells.length===2&&ev.t===e.t+40));
 const single=structuredClone(base);single.layout=[2,3,null,1,4,0];
 assert(sim(single).events.some(ev=>ev.skill==='낙성 심판'&&ev.power===96&&ev.cells.length===1));
 const none=structuredClone(base);none.layout=[2,3,null,1,4,null];
 assert(sim(none).events.some(ev=>ev.skill==='낙성 심판'&&ev.power===96&&ev.cells.length>1));
 assert(quick.events.some(ev=>ev.k==='hit'&&ev.t<e.t&&ev.a===0&&ev.b===LORD&&ev.num===4));
 for(let [q,s] of [[solo,cleave],[dodge,empty],[pair,ring],[space,bounce],[base,quick],[slow,late]]){
  assert.deepEqual(s,sim(JSON.parse(JSON.stringify(q))));
  for(const cast of s.events.filter(e=>e.skill))assert(cast.t>=L.PATTERNS[cast.a].first)
 }
 console.log('PASS same heroes: axe evade, bell return, fire race, phase break, split, empty front, seed');
}

