const assert=require('node:assert/strict'),{dom,assets}=require('./dom.cjs'),{fixture,sim}=require('./tactics.cjs');
(async()=>{
 const A=await assets(),p=dom(A),{click,runner,state,sel}=p,j=()=>state().journey;
 click('#newGame');sel('#seedInput').value='251628';sel('#seedInput').oninput();click('#depart');
 for(let id of [46,36])click('[data-action="hero"][data-val="'+id+'"]');
 for(let next of [1,3]){
  click('#room'+next);assert(sel('#intentHUD').hidden);
  click('#battle');runner.finish();assert.equal(j().phase,'reward');
  const options=j().loot.heroes,chosen=options.find(i=>j().party[i])??options[0];
  click('[data-action="hero"][data-val="'+chosen+'"]');
 }
 let hint=sel('.routeMsg').textContent;sel('#room6').focus();
 assert(sel('.routeMsg').textContent.includes('하단'));sel('#room6').blur();assert.equal(sel('.routeMsg').textContent,hint);
 click('#room6');assert(sel('#castName').textContent.includes('단두'));
 const saved=JSON.stringify(j());click('#battle');runner.test(35);assert(!sel('#intentHUD').hidden);
 const replay=dom(A,p.save());assert.deepEqual(state().run,replay.state().run);replay.runner.finish();assert.equal(replay.state().journey.phase,'reward');assert.equal(replay.state().journey.loot.relicOptions.length,3);assert.deepEqual(replay.state().journey.relics,j().relics);
 const old=JSON.parse(saved);old.room.monsters=[{id:8,r:1,p:2,hp:72,power:9,amp:0}];
 const migrated=dom(A,{'ashenvanguard.chapter1.1':JSON.stringify(old)});
 assert.equal(migrated.state().journey.room.monsters[0].id,13);assert.deepEqual(migrated.state().journey.path,old.path);
 old.rolling=true;const pending=dom(A,{'ashenvanguard.chapter1.1':JSON.stringify(old)});
 assert.deepEqual(pending.state().run.end,sim(old).end);assert(pending.sel('#intentHUD').hidden);
 for(let page of [p,replay,migrated,pending])page.window.close();
 console.log('PASS route to 3F, scout, re-open, relic, older saves');
})().catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1});
