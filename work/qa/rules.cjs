const assert=require('node:assert/strict'), fs=require('node:fs');
const {DB,HOME,simulate,distance,starting,synergies,target}=Function(fs.readFileSync('work/game/logic.js','utf8')+';return {DB,HOME,simulate,distance,starting,synergies,target}')();
const A=[2,null,0,null,null,1],B=[2,1,null,null,null,0],C=HOME,full=[2,3,0,4,5,1],run=l=>simulate(l,571218);
let test=run(C);assert.equal(test.tick,99);assert.equal(test.frames[48][0].p,0);assert.equal(test.frames[47][0].p,0);
assert.equal(test.frames[50][1].hp,128);assert(test.events.some(e=>e.k==='cast'&&e.a===1&&e.t===50));assert.deepEqual(synergies(full),[2,3,2,3]);assert.deepEqual(synergies(C),[2,1,1,0]);
let a=run(A),b=run(B);
assert.equal(a.frames[0][2].p,1);assert.equal(distance(a.initial,a.initial[2],a.initial[6]),2);assert.equal(distance(a.frames[0],a.frames[0][2],a.frames[0][6]),2);assert(!a.events.some(e=>e.k==='cast'&&e.a===2));
assert.equal(b.frames[0][2].hp,87);assert.equal(b.frames[0][1].hp,157);assert.equal(b.frames[0][2].stun,15);assert.equal(b.frames[0][1].stun,-1);assert.equal(b.frames[0][2].p,2);
assert.equal(target(test.frames[49],test.frames[49][0]).id,7);
assert.equal(test.frames[48][0].shield,38);
assert(test.events.some(e=>e.t===48&&e.k==='immune'&&e.a===7&&e.b===0));
assert.deepEqual(DB.filter(u=>u.frontOnly).map(u=>u.id),[0]);
const isolated=(id,upper)=>simulate([...upper,null,null,null],17,{statsById:{},monsters:[{id,p:0,r:0,hp:350,power:12}]});
for(const id of [7,11]){
 const tank=isolated(id,[null,4,0]),warrior=isolated(id,[null,null,1]),blocked=isolated(id,[null,4,1]);
 assert(tank.events.some(e=>e.t===48&&e.a===id&&e.b===0&&e.kind==='normal'&&e.num===12));
 assert(tank.events.some(e=>e.t===48&&e.k==='immune'&&e.b===0));
 assert(!tank.events.some(e=>e.k==='bump'||e.kind==='collision'));
 assert.equal(tank.frames[48][0].stun,-1);assert.equal(tank.frames[48][4].hp,DB[4].hp);
 assert.equal(warrior.frames[48][1].p,1);assert.equal(blocked.frames[48][1].stun,63);
}
for(const id of [6,10]){
 const hooked=isolated(id,[0,4,null]);
 assert(hooked.events.some(e=>e.t===0&&e.a===id&&e.b===0&&e.k==='immune'));
 assert(!hooked.events.some(e=>e.k==='attack'&&e.a===0));
 assert.equal(hooked.frames[0][0].p,2);assert.equal(hooked.frames[0][4].hp,DB[4].hp);
 assert.equal(hooked.frames[0][0].stun,-1);assert.equal(isolated(id,[null,0,null]).frames[0][0].p,1);
 const other=isolated(id,[null,1,0]);
 assert(other.events.some(e=>e.k==='bump'&&e.b===1&&e.block===0));
 assert.equal(other.frames[0][1].stun,15);
}
const all=JSON.stringify(test);for(let i=1;i<100;i++){assert.equal(JSON.stringify(run(C)),all)}
let n=0,min=1000,max=0,cast=new Set,teams=Array(7).fill(0),wins=teams.slice(),fatigue=0,example=null;
function play(L){
 let size=L.filter(id=>id!=null).length;if(!size)return;
 const s=simulate(L,137057);n++;min=Math.min(min,s.tick);max=Math.max(max,s.tick);
 teams[size]++;if(s.win)wins[size]++;
 if(s.tick>=450){fatigue++;example??=L.slice()}
 if(s.win!==Boolean(s.end.some(z=>z&&z.hp>0&&z.id<6))||s.tick>=699)throw Error('terminal '+L);
 for(const e of s.events){
  if(e.k==='cast'){cast.add(e.a);if(!DB[e.a].pos.includes(e.ap))throw Error('skill lock '+L)}
  if((e.k==='move'||e.k==='bump')&&DB[e.b].frontOnly)throw Error('forced movement '+L);
  if(e.k==='immune'&&!DB[e.b].frontOnly)throw Error('incorrect immunity '+L);
  if(e.k==='attack'&&e.a===0&&e.ap!==0)throw Error('tank '+L);
  if(e.k==='attack'||e.k==='cast'){
   const u=s.frames[e.t][e.a];
   if(u.death>=0&&u.death<e.t)throw Error('dead '+L);
   if(!Number.isInteger(e.t))throw Error('time '+L)
  }
 }
 const fallen=new Set;
 for(let i=0;i<s.frames.length;i++){
  const f=s.frames[i];let occ=0;
  for(const z of f)if(z){
   if(z.hp===0){fallen.add(z.id);continue}
   if(fallen.has(z.id)||!Number.isFinite(z.hp)||z.hp<0||z.hp>DB[z.id].hp||z.p>2||z.p<0)throw Error('invalid '+L);
   const bit=1<<((z.id>=6?6:0)+z.r*3+z.p);if(occ&bit)throw Error('overlap '+L);occ|=bit;
  }
 }
}
let L=Array(6).fill(null);
function rec(i,used){if(i===6){play(L);return}rec(i+1,used);for(let k=0;k<6;k++)if(!(used&(1<<k))){L[i]=k;rec(i+1,used|(1<<k));L[i]=null}}
rec(0,0);assert.equal(n,13326);assert.equal(cast.size,9);
console.log({n,repeat:100,cast:cast.size,min,max,fatigue,example,wins})
