const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve('outputs/잿빛_원정대.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true}),errors=[],warnings=new Set();
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});p.setDefaultTimeout(4500);
  p.on('pageerror',e=>{if(!errors.includes(e.message))errors.push(e.message)});
  await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  const click=s=>p.locator(s).first().click(),get=code=>p.evaluate(code);
  const back=()=>p.keyboard.press('Escape');
  const state=()=>get(()=>structuredClone(journey));
  const sizeList=process.argv.slice(2);
  await p.evaluate(()=>{
   window.seedBattle=(chapter=3,kind='elite',champion=null,ids=[0,DOREN,SERA,ORDIN,4,BELLE,3,2,5])=>{
    seed=251628;const q=journey=freshRun(seed,ids[0],2);book=freshBook();q.free=0;q.chapter=chapter;q.lvl=6;q.gold=110;
    for(const id of ids.slice(1))enlist(q,id,book);
    lineUp(q);
    q.phase='map';const g=roadMap(seed,chapter);
    if(kind==='map'){storeQuest();showMap();return}
    const n=g.nodes.find(n=>n.kind===(kind==='final'?'boss':kind));
    q.room={...n};q.path=[0,n.id];
    if(champion!=null)q.room.champion=champion;
    if(kind==='final'){q.room.final=true;q.room.floor=9}
    if(kind==='shop'){q.phase='shop';q.room.stock=shopOffer(q,n)}
    else{q.phase='battle';q.room.monsters=makeEncounter(q,q.room)}
    storeQuest();showMap();rescale();drawScene(.1)
   }
  });
  for(const size of sizeList){
   const [width,height]=size.split('x').map(Number);await p.setViewportSize({width,height});
   const snap=async(id,force=false)=>{
    const check=await p.evaluate(()=>{
     rescale();drawScene(.1);
     const issues=[],rect=n=>n.getBoundingClientRect();
     const dlg=$('dialog');
     if(overlayName&&dlg.scrollWidth>dlg.clientWidth+2)issues.push('panel-x');
     const containers=overlayName?'#dialog .sealOption,#dialog .sealGrid,#dialog .traitGrid,#dialog .traitName,#dialog .traitHead,#dialog .traitStep,#dialog .setupOptions,#dialog .loadout,#dialog .traitPerson,#dialog .pieceCopy,#dialog .rewardCard,#dialog .replaceCard,#dialog .actionBtn,#dialog .traitTab,#dialog .starterTags':'#cards,#tags,.tag,.rosterHead,.hero,.hero .traitNames,#readout,.phase,.intentBox,.intentLine,#ready,#orders';
     for(const el of document.querySelectorAll(containers)){
      if(!rect(el).width||!el.clientWidth)continue;
      const name=el.id||el.className;
      if(el.scrollWidth>el.clientWidth+3)issues.push(name+'-x+'+(el.scrollWidth-el.clientWidth));
      if(el.scrollHeight>el.clientHeight+4&&!el.matches('.hero'))issues.push(name+'-y+'+(el.scrollHeight-el.clientHeight));
     }
     return [...new Set(issues)]
    });
    for(const w of check)warnings.add(size+' '+id+' '+w);
    if(force||['1366x768','390x844','568x320','320x568'].includes(size))await p.screenshot({path:'work/qa/tribe-'+size+'-'+id+'.png',animations:'disabled'});
   };
   await p.evaluate(()=>{journey=null;book=freshBook();showMenu()});await click('#newGame');await snap('setup');
   assert.equal(await p.locator('.startPick[data-leader]').count(),20);
   await click('#leaderInfo .starterTags');await snap('lookup');await back();assert.equal(await get(()=>overlayName),'setup');
   await click('#depart');await snap('offer');await click('[data-action=traits]');await back();assert.equal(await get(()=>overlayName),'supply');
   await p.evaluate(()=>seedBattle(3,'elite',STAG));await snap('prep');
   await click('#scoutFoes');await snap('scout');await back();await click('#tag0');await snap('traits');
   await click('[data-action=trait][data-val="7"]');await click('[data-action=traitHero]');await snap('machine');await back();
   await click('#hero37');await snap('selected');await click('#cancel');await click('#rosterPage');await snap('bench');
   await click('#hero3');await click('#slot2');assert((await state()).layout.includes(3));
   await p.evaluate(()=>seedBattle(4,'map'));await snap('map');await click('#mapTraits');await back();
   await p.evaluate(()=>{seedBattle(2,'shop');journey.room.stock[0]={id:40,type:'hero',price:16};merchant()});await snap('shop');await click('[data-action=rates]');await snap('shopOdds');await back();const before=await state();
   await click('[data-action=buy][data-val="0"]');await snap('swap');await back();assert.deepEqual(await state(),before);
   await click('[data-action=buy][data-val="0"]');await click('[data-action=replaceHero][data-val="0"]');
   const swapped=await state();assert(swapped.party[40]&&!swapped.party[0]);assert.equal(swapped.gold,before.gold-16);assert.deepEqual(swapped.bag,[2]);
   await p.evaluate(()=>{seedBattle(4,'elite');journey.phase='reward';journey.loot={fought:6,dead:[],tick:80,gold:22,xp:0,heroes:[KIRO,5],gear:[7],relicOptions:[0,1,2]};storeQuest();showMap()});
   await snap('reward');await click('[data-action=traits]');await back();await click('[data-action=hero][data-val="48"]');await click('[data-action=replaceHero][data-val="2"]');assert.equal((await state()).phase,'relic');
   await p.evaluate(()=>{seedBattle(2,'boss');const q=journey;q.phase='reward';q.loot={fought:6,dead:[],tick:80,gold:40,xp:0,...victoryOffers(q),relicOptions:[0,1,2]};storeQuest();showMap()});
   await snap('emblem-reward');assert.equal(await p.locator('.rewardCard').count(),3);
   await click('[data-action=rates]');await snap('bossOdds');await back();
   await click('.emblemCard');await snap('emblems');assert.equal(await p.locator('.sealOption').count(),8);
   await click('[data-action=traits]');await back();assert.equal(await get(()=>overlayName),'emblems');
   await back();assert.equal(await get(()=>overlayName),'reward');await click('.emblemCard');
   await click('[data-action=takeEmblem][data-val="10"]');
   const now=await state();assert.equal(now.phase,'relic');assert.deepEqual(now.bag,[10]);assert.deepEqual(now.emblemChapters,[2]);
   if(size==='1366x768'||size==='390x844'){
    for(let i=0;i<8;i++){
     await p.evaluate(i=>{
      const ids=traitMembers[i].slice(0,6).map(h=>h.id);
      seedBattle(4,'final',null,ids);
      startBattle();freeze=true;
      const first=run.events.find(e=>e.k==='trait'&&e.tag===i);
      if(!first)throw Error('no cast '+i);
      elapsed=first.t+[-2,0,1.1,-1,0,-.4,1.6,0][i];const tick=Math.floor(elapsed);shown=run.frames[tick];updateCombat(tick);drawScene(.2)
     },i);
     await snap('fx'+i)
    }
    await p.evaluate(()=>{seedBattle(3,'elite',SPIDER,[38,39,46,44,42,47]);showMenu()});await click('#collection');await snap('codex');await back();
   }
   if(errors.length)throw Error(errors.join(','));
  }
  console.log('PASS',sizeList.length,'sizes',warnings.size,'sizes/controls to inspect');console.log([...warnings].slice(0,18).join(' | '));
  require('fs').writeFileSync('work/qa/traits-check.txt',[...warnings].join('\n'));
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,490));process.exitCode=1})
