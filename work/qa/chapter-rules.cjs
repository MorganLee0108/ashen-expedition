const assert=require('node:assert/strict'),{lib:L}=require('./quest.cjs');
const {ABBESS:A,THORN:T,KAISER:K,ECLIPSE:F}=L,full=[2,3,1,4,5,0];
function trial(id,cells){
 const spec={statsById:{},monsters:[{id,p:0,r:1,power:0,hp:3600}]};
 const layout=full.map((h,i)=>cells.includes(i)?h:null);
 for(const i of cells)spec.statsById[full[i]]={hp:900,max:900};
 const us=L.starting(layout,spec),plan=L.intentFor(us),run=L.simulate(layout,42,spec);
 const cast=run.events.find(e=>e.a===id&&e.k==='cast');
 assert.deepEqual(plan.cells,cast.cells);assert.equal(plan.power,cast.power);
 const first=run.events.filter(e=>e.t===cast.t&&e.a===id);
 const targets=first.filter(e=>e.k==='hit'&&e.kind==='skill').map(e=>e.b);
 assert.deepEqual(plan.victims.map(u=>u.id),targets);
 return {plan,first,run,cast};
}
assert(trial(A,[0,2,3,5]).first.some(e=>e.k==='echo'));
assert.deepEqual(trial(A,[0,2,3]).plan.victims.map(h=>h.id),[1]);
assert(trial(T,[1,2,4,5]).first.some(e=>e.k==='evaded'));
const root=trial(T,[0,2,3,5]);assert.equal(root.run.frames[root.cast.t][2].stun,root.cast.t+L.PATTERNS[T].bind);
assert(trial(K,[0,2,3,5]).plan.balanced);assert.equal(trial(K,[0,2,5]).plan.victims.length,2);
const shadow=trial(F,[0,1,2,3,4,5]);
assert.equal(shadow.plan.power,L.PATTERNS[F].power/2);
assert.equal(trial(F,[0,2]).plan.power,L.PATTERNS[F].power);
assert(trial(F,[1,4]).first.some(e=>e.k==='echo'));
const casts=shadow.run.events.filter(e=>e.a===F&&e.k==='cast');
assert.deepEqual(casts.slice(0,3).map(c=>c.cells),[[2,3],[0,5],[2,3]]);
assert(casts.slice(1).some((c,i)=>c.t-casts[i].t===L.PATTERNS[F].quick));
assert.equal(shadow.run.events.filter(e=>e.k==='totality').length,1);
const q=L.freshRun(561289,0,1),book=L.freshBook();
for(let c=1;c<=4;c++){
 const g=L.roadMap(q.seed,c);assert.deepEqual(g,L.roadMap(q.seed,c));assert.equal(g.rows.length,9);
 const reached=new Set([0]);for(const n of g.nodes){assert(reached.has(n.id));if(n.kind!=='boss')assert(n.next.length>0);for(const k of n.next)reached.add(k)}
 q.chapter=c;assert(L.makeEncounter(q,g.nodes.at(-1)).some(u=>u.id===L.CHAPTERS[c-1].boss));
}
q.phase='passage';q.room={kind:'boss',floor:8,id:21};assert(L.advanceChapter(q));
q.party[0].hp=1;
const loss=L.simulate(q.layout,L.battleSeed(q),L.teamSpec(q));assert(!loss.win);assert(L.settleFight(q,loss,book));assert.equal(q.phase,'loss');assert.equal(q.battles,0);
assert(!L.advanceChapter(q));assert(!L.rewardPick(q,1,book));
console.log('PASS boss targets, counters, alternating marks, phase change, routes and final defeat');
