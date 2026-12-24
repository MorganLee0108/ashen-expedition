const {lib:L}=require('./quest.cjs');
const assert=require('node:assert/strict');
// Fully castable six-hero teams, grouped by maximum shared trait count.
const highs=[[0,1,4,35,43,47],[2,3,5,36,39,46],[1,5,35,36,37,40],[3,4,5,35,37,44],[36,38,39,41,46,48],[5,39,42,43,45,48],[2,38,40,42,44,45],[0,37,40,43,45,48]];
const lows=[[0,3,4,36,38,40],[0,4,5,38,39,40],[1,2,3,41,47,48],[1,3,4,38,45,48],[1,3,39,40,43,44],[2,3,37,38,47,48],[3,4,36,38,40,47],[3,35,38,41,42,47]];
const mids=[[0,2,3,40,41,42],[0,3,42,43,44,48],[1,2,3,35,45,48],[1,3,39,44,45,47],[2,3,35,36,38,40],[2,36,40,43,45,47],[4,5,35,36,39,47],[5,37,40,43,46,47]];
function test(ids,ch,i){
 const final=ch===5;
 const seed=154786+i;
 const q=L.freshRun(seed,ids[0],2);q.chapter=final?4:ch;q.lvl=6;
 const book=L.freshBook();
 for(const id of ids.slice(1))L.enlist(q,id,book);
 const n={...L.roadMap(seed,q.chapter).nodes.at(-1)};if(final){n.final=true;n.id++;n.floor++}
 q.room={...n,monsters:L.makeEncounter(q,n)};
 L.lineUp(q);
 const lives=.72+.28*(i%5)/4;
 q.relics=[0,1,2,3,4,5,6,7,8].slice(0,ch<=2?5:9);
 const team=L.roster(q);
 for(const h of team){
  h.level=ch>=3&&(i+h.id)%3===0?2:1;
  h.xp=(i+h.id)%3;
  h.gear=[(h.id+i)%9];
  if(ch>=3&&(h.id+i)%2===0)h.gear.push((i+h.id*3)%9);
  if(ch>=4)h.gear.push((h.id+i+1)%3);
  h.hp=Math.round(lives*L.stats(q,h).max)
 }
 const r=L.simulate(q.layout,L.battleSeed(q),L.teamSpec(q));
 return {win:r.win,tick:r.tick,dead:r.end.filter(u=>u&&!L.isFoe(u.id)&&!u.hp).length,hp:r.end.filter(u=>u&&L.isFoe(u.id)).reduce((a,u)=>a+u.hp,0)}
}
function measure(c=6){
 for(const ch of [2,3,4,5]){
  const a=[lows,mids,highs].map(teams=>{
   const trials=teams.flatMap(team=>Array.from({length:c},(_,i)=>test(team,ch,i)));
   return Math.round(100*trials.filter(r=>r.win).length/trials.length)+'% ('+Math.round(trials.reduce((a,r)=>a+r.hp,0)/trials.length)+')';
  });console.log(ch,a.join(' / '));
 }
}
if(require.main===module){
 for(const [cap,teams] of [[2,lows],[3,mids],[6,highs]])for(const ids of teams){
  assert.equal(Math.max(...L.synergies(ids)),cap);
 }
 measure(10)
}
module.exports={L,highs,lows,mids,test,measure};
