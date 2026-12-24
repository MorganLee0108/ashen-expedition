const {dom,assets}=require('./dom.cjs'),assert=require('node:assert/strict');
(async()=>{
 const a=await assets(),p=dom(a),{click,sel,runner,state,exportPanel}=p;
 click('#newGame');sel('#seedInput').value='251628';sel('#seedInput').oninput();
 click('[data-action="equipment"][data-val="2"]');click('#depart');
 for(const n of [0,1])click('[data-action="supplyItem"][data-val="'+n+'"]');
 click('#room1');click('#hero0');
 assert.equal(sel('#readout .passive').textContent,'강제 이동 면역');
 if(process.argv.includes('capture'))exportPanel('branInfo');
 click('#cancel');click('#battle');runner.test(48);
 const {run,mode}=state();assert.equal(mode,'fight');
 assert(run.events.some(e=>e.a===7&&e.b===0&&e.t===48&&e.k==='immune'));
 assert(run.events.some(e=>e.a===7&&e.b===0&&e.t===48&&e.k==='hit'&&e.num===7));
 assert.equal(run.frames[48][0].shield,38);assert(run.frames.every(f=>f[0].p===0));
 assert(sel('#lastAction').textContent.includes('강제 이동 면역'));
 if(process.argv.includes('capture'))exportPanel('branHold');
 assert(run.win&&run.tick===96);runner.finish();
 assert.equal(state().journey.phase,'reward');assert.equal(state().journey.party[0].hp,229);
 p.window.close();console.log('PASS seed 251628 solo, 9.6s, HP 229, shield 38, reward');
})().catch(e=>{console.error(e.stack.slice(0,325));process.exitCode=1})
