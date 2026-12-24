const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),sharp=require('sharp');
const url=pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true}),issues=new Set();
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});
  p.on('pageerror',e=>issues.add(e.message));p.setDefaultTimeout(5000);
  await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  const click=s=>p.locator(s).first().tap();
  const state=()=>p.evaluate(()=>structuredClone(journey));
  async function fixture(kind='elite',left=9){
   await p.evaluate(({kind,left})=>{
    const q=journey=freshRun(251628,0,1);seed=q.seed;
    q.phase='battle';q.relics=RELICS.slice(left).map(v=>v.id);
    const node=roadMap(seed).nodes.find(n=>n.kind===kind);
    q.room={...node,monsters:makeEncounter(q,node)};q.path.push(node.id);
    settleFight(q,{win:true,tick:107,end:[{id:0,hp:184}]},book);storeQuest();showMap()
   },{kind,left})
  }
  async function reload(){
   const before=await state();await p.reload();await click('#continueRun');await p.locator('.rewardDeck').waitFor();
   assert.deepEqual(await state(),before)
  }
  for(const kind of ['battle','elite','boss']){
   await fixture(kind);await reload();
   const old=await state();
   assert.equal(old.bag.length,0);assert.equal(old.relics.length,0);
   const gear=old.loot.gear[0];assert(kind==='battle'?gear<3:gear>=3);
   await click('.rateButton');assert.equal(await p.locator('.rateTable td').count(),9);
   assert.equal(await p.locator('.rateTable .currentRate td').count(),3);
   await p.keyboard.press('Escape');assert.deepEqual(await state(),old);
   await click('[data-action=rewardGear] .rewardFigure');
   const picked=await state();assert.deepEqual(picked.bag,[gear]);assert.equal(picked.gold,old.gold);
   if(kind!=='battle'){
    assert.equal(picked.phase,'relic');assert.equal(picked.relics.length,0);await reload();
    await p.keyboard.press('Escape');assert.equal((await state()).phase,'relic');
    await click('.relicCard .rewardPick');
    const done=await state();assert.deepEqual(done.bag,[gear]);assert.deepEqual(done.relics,[picked.loot.relicOptions[0]]);
   }
   assert.equal((await state()).phase,kind==='boss'?'passage':'map');
  }
  for(const left of [1,2]){
   await fixture('elite',left);await click('.rewardCard');assert.equal(await p.locator('.relicCard').count(),left);
   await click('.relicCard');assert.equal((await state()).phase,'map');
  }
  for(const size of process.argv.slice(2)){
   const [width,height]=size.split('x').map(Number);
   await p.setViewportSize({width,height});await fixture();
   const shot=async name=>{
    await p.mouse.move(0,0);
    const errors=await p.evaluate(()=>{
     let errs=[];
     const box=n=>n.getBoundingClientRect(),dialog=document.querySelector('#dialog'),frame=box(dialog);
     const deck=dialog.querySelector('.rewardDeck');
     if(deck){
      const cards=Array.from(deck.children).map(box);
      if(cards.some((r,i)=>r.y!==cards[0].y||(i&&cards[i-1].right>=r.x)||r.height<r.width*1.52))errs.push('cards');
      if(box(dialog.querySelector('.rewardSummary')).bottom>frame.bottom+.1)errs.push('summary');
     }
     for(const el of dialog.querySelectorAll('.rewardInfo,.rewardName,.rewardPick,.rewardGrade,.lootEffect,.kicker,.rateTable')){
      if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)errs.push(el.className);
      if(el.matches('.rewardInfo')&&box(el.firstElementChild).top<box(el).top-2)errs.push('text top')
     }
     if(dialog.clientWidth<dialog.scrollWidth-1)errs.push('frame');
     return [...new Set(errs)]
    });
    if(errors.length)issues.add(size+' '+name+' '+errors.join(','));
    if(['1366x768','390x844','568x320','320x568'].includes(size)){
     const png=await p.screenshot({animations:'disabled'});
     const base='work/qa/prize-'+size+'-'+name;
     await sharp(png).toFile(base+'.png');if(width>1024)await sharp(png).resize(800).toFile(base+'-small.png')
    }
   };
   await p.evaluate(()=>{journey.loot.heroes=[3];journey.loot.gear=[4,7];journey.loot.relicOptions=[0,3,8];showMap()});
   await shot('mixed');await click('.rateButton');await shot('rates');await click('[data-action=back]');
   await click('.gearCard');await shot('relic');
   await p.evaluate(()=>{journey.loot.relicOptions=[1,2,5];showMap()});await shot('long');
   await p.evaluate(()=>{journey.loot.relicOptions=[6,7,4];showMap()});await shot('seal');
   await fixture('battle');await shot('basic')
  }
  if(issues.size)throw Error([...issues].join(' / '));console.log('PASS reward UI, odds, reload, short decks and finale')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
