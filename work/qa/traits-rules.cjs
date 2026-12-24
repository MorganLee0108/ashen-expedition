const assert=require('node:assert/strict');
const {lib:L}=require('./quest.cjs'),{play}=require('./run20.cjs');
assert.equal(L.HEROES.length,20);
assert.equal(new Set(L.HEROES.map(h=>h.id)).size,20);
assert.equal(L.TAGS.length,8);
for(const t of L.TAGS){
 const members=L.traitMembers[t.id];
 assert.equal(members.length,7);
 const ids=members.slice(0,6).map(h=>h.id);
 const six=[...ids],five=[...ids.slice(0,5),null];
 assert.deepEqual(L.synergies(six),L.synergies([...six].reverse()));
 assert.equal(L.synergies(six)[t.id],6);
 assert.equal(L.synergies([...ids.slice(0,3),ids[0],null,null])[t.id],3);
 const spec={statsById:Object.fromEntries(ids.map(id=>[id,{hp:500,max:500}])),monsters:[{id:7,r:1,p:0,hp:3000,power:1,amp:0}]};
 const active=e=>e.k==='trait'&&e.tag===t.id;
 for(let i=2;i<6;i++)assert(!L.simulate(five.map((id,k)=>k<i?id:null),125000,spec).events.some(active));
 const {events,initial}=L.simulate(six,125000,spec);
 assert.equal(initial.filter(Boolean).length,7);
 const volley=events.filter(e=>active(e)&&e.t<t.first+t.period);
 assert.equal(volley.length,t.hits,t.name);
 volley.forEach((e,i)=>{
  assert.equal(e.t,t.first+i);
  const hit=events[events.indexOf(e)+1];
  assert.equal(hit.k,'hit');
  assert.equal(hit.kind,'trait');
  assert.equal(hit.num,t.power);
 });
}
const seen=new Set();
for(let c=1;c<=4;c++){
 const {ranks,elites}=L.CHAPTER_FOES[c-1];
 const allowed=[...ranks,...elites];
 for(let s=0;s<20;s++){
  const q=L.freshRun(125000+s,0,2);q.chapter=c;
  const map=L.roadMap(q.seed,c);
  for(const n of map.nodes.filter(n=>['battle','elite','boss'].includes(n.kind))){
   const foes=L.makeEncounter(q,n);
   for(const f of foes){
    const id=f.id>=10&&f.id<=12?f.id-4:f.id;
    if(n.kind==='boss'&&(id===L.CHAPTERS[c-1].boss||(c===1&&id===L.BRAZIER)))continue;
    assert((n.kind==='battle'?ranks:allowed).includes(id),[c,n.kind,id].join('/'));
    seen.add(id);
   }
   if(n.kind==='elite'){
    const combat=L.starting([2,3,1,4,5,0],{statsById:{},monsters:foes});
    assert.equal(L.intentFor(combat)?.id,n.champion);
   }
  }
 }
 assert(allowed.every(id=>seen.has(id)));
}
assert.equal(seen.size,20);
const sample=play(251628,true,4);
assert.equal(sample.q.phase,'clear');
for(let i=1;i<100;i++)assert.deepEqual(play(251628,true,4),sample);
console.log('PASS 20 heroes, 8 ultimates, 80 maps, 20 chapter foes, 100 identical clears');
