const {assets,dom}=require('./dom.cjs'),assert=require('node:assert/strict');
const {lib:L}=require('./quest.cjs'),{fixture,sim,king}=require('./tactics.cjs');
(async()=>{
 const a=await assets(),base=fixture(L.LORD,king);
 assert(L.settleFight(base.q,sim(base.q),base.book));assert.equal(base.q.phase,'reward');
 const store={'ashenvanguard.chapter1.1':JSON.stringify(base.q),'ashenvanguard.book.1':JSON.stringify(base.book)};
 const p=dom(a,store),{state,sel,click,runner,document}=p;
 const q=state().journey;
 const cards=()=>[...document.querySelectorAll('#dialog .rewardCard')];
 const offered=[...base.q.loot.heroes,...base.q.loot.gear];
 assert.deepEqual(cards().map(c=>+c.dataset.val),offered);
 assert.equal(cards().length,3);assert(sel('.gearCard'));assert(!sel('.rewardSummary button'));
 assert(!sel('.rewardSummary .rewardRelic'));assert.equal(sel('.payRow').children.length,3);
 click('.rateButton');assert.equal(state().overlayName,'rates');click('#overlay');
 assert.deepEqual(cards().map(c=>+c.dataset.val),offered);
 for(const n of [0,1,2]){
  const flow=dom(a,store),q0=flow.state().journey;
  const options=()=>[...flow.document.querySelectorAll('.rewardCard')],btn=options()[n];
  const type=btn.dataset.action==='hero'?'hero':'gear';
  const id=+btn.dataset.val,expected=structuredClone(q0),bk=structuredClone(base.book);
  assert(L.rewardPick(expected,id,bk,type));
  flow.click(btn.querySelector(['.rewardFigure','.rewardInfo','.rewardPick'][n]));
  assert.equal(q0.phase,'relic');assert.deepEqual(q0,expected);assert.deepEqual(flow.state().book,bk);
  btn.click();assert.deepEqual(q0,expected);assert.deepEqual(options().map(b=>+b.dataset.val),expected.loot.relicOptions);
  const restored=dom(a,flow.save());flow.window.close();
  assert.deepEqual(restored.state().journey,expected);
  assert.equal(restored.state().overlayName,'relic');restored.click('#overlay');assert.equal(restored.state().overlayName,'relic');
  const relics=[...restored.document.querySelectorAll('.relicCard')];assert.equal(relics.length,3);
  assert(L.pickRelic(expected,+relics[n].dataset.val));
  restored.click(relics[n].querySelector('.rewardFigure'));
  assert.deepEqual(restored.state().journey,expected);assert.equal(restored.state().overlayName,'passage');
  relics[0].click();assert.deepEqual(restored.state().journey,expected);restored.window.close();
 }
 // Saved pre-update cards retain their old hero choices and cannot grant the automatic item twice.
 assert.equal(state().overlayName,'reward');click('#overlay');assert.equal(state().overlayName,'reward');
 const sample=structuredClone(q);delete sample.loot.gear;delete sample.loot.relicOptions;
 // Create all three outcomes in the same offer and include the longest possible summary.
 sample.party[0].xp=2;sample.party[1].xp=1;sample.loot.heroes=[0,1,5];
 sample.loot.dead=[2,3,4];sample.loot.fought=5;sample.loot.relic=3;sample.loot.item=7;
 for(const k of sample.loot.dead)delete sample.party[k];sample.layout=sample.layout.map(i=>sample.loot.dead.includes(i)?null:i);
 for(const n of [0,1,2]){
  Object.assign(q,structuredClone(sample));runner.showMap();const options=cards();
  assert.equal(options.length,3);
  assert(options.every(el=>el.tagName==='BUTTON'&&!el.disabled&&el.querySelector('canvas').width===420));
  assert.deepEqual(options.map(b=>b.querySelector('.rewardPick').textContent.trim().split(' ')[0]),['레벨','경험치','신규']);
  if(n===0)p.exportPanel('reward-rich');
  const expected=structuredClone(q),dummy=L.freshBook();L.rewardPick(expected,sample.loot.heroes[n],dummy);
  click(options[n].querySelector(['.rewardFigure','.rewardInfo','.rewardPick'][n]));
  assert.deepEqual(q,expected);assert.equal(q.phase,'passage');assert.equal(state().overlayName,'passage');
  options[(n+1)%3].click();assert.deepEqual(q,expected);
 }
 const e=fixture(L.AXEMAN,[2,4,0,null,null,null]);L.settleFight(e.q,sim(e.q),e.book);assert.equal(e.q.phase,'reward');
 Object.assign(q,e.q);q.loot.heroes=[2];q.loot.gear=[3,7];runner.showMap();assert.equal(cards().length,3);assert(sel('.gearCard'));
 p.exportPanel('reward-elite');const pre=structuredClone(q);const amount=pre.gold;
 click(cards()[0]);assert.equal(q.phase,'relic');assert.equal(q.gold,amount);assert.equal(q.party[2].xp,pre.party[2].xp+1);
 assert.deepEqual(q.relics,pre.relics);p.exportPanel('relic-elite');
 click(cards()[1]);assert.equal(q.phase,'map');assert.deepEqual(q.relics,[...pre.relics,pre.loot.relicOptions[1]]);
 p.window.close();console.log('PASS 3 independent card outcomes, nested clicks, single claim, elite and boss');
})().catch(e=>{console.error(e.stack.slice(0,430));process.exitCode=1});
