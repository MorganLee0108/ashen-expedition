const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {play}=require('./run20.cjs');
const url=pathToFileURL(path.resolve('outputs/잿빛_원정대.html')).href,fixtures={};
const snaps=(q,book)=>{
 if(q.phase==='battle'&&q.room.kind!=='boss')return;
 const k=q.room?.final?'final':q.chapter;
 const id=q.phase+k;
 if(q.phase==='map'&&q.path.length>1)return;
 if(['reward','relic'].includes(q.phase)&&q.room.kind!=='boss')return;
 fixtures[id]=structuredClone({q,book})
}
const {q}=play(251628,true,4,snaps);
assert.equal(q.phase,'clear');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true});
 const issues=new Set(),warnings=new Set();
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});
  p.on('pageerror',e=>issues.add(e.message));p.setDefaultTimeout(6500);
  await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  const click=s=>p.locator(s).first().tap();
  const state=()=>p.evaluate(()=>structuredClone(journey));
  const fixture=id=>p.evaluate(({q,b})=>{
   seed=q.seed;journey=q;book=b;starter=q.lead;token=q.item;storeQuest();showMap();rescale();drawScene(0);
  },{q:fixtures[id].q,b:fixtures[id].book});
  const reload=async()=>{await p.reload();await click('#continueRun')};
  // Legacy completions become first chapter passages without another set of rewards.
  const old=structuredClone(fixtures.passage1.q);old.phase='clear';delete old.chapter;delete old.history;
  await p.evaluate(v=>localStorage.setItem(chapterKey,JSON.stringify(v)),old);
  await p.reload();assert.equal(await p.locator('#continueRun b').innerText(),'이어하기');
  await click('#continueRun');assert.equal((await state()).phase,'passage');
  await p.keyboard.press('Escape');assert(await p.locator('[data-action=advance]').isVisible());
  await click('[data-action=advance]');assert.equal((await state()).chapter,2);
  assert.deepEqual((await state()).party,old.party);assert.deepEqual((await state()).relics,old.relics);
  const sizes=process.argv.slice(2);
  for(const size of sizes){
   const [width,height]=size.split('x').map(Number);
   await p.setViewportSize({width,height});
   const show=async(id,shot=true)=>{
    const info=await p.evaluate(()=>{rescale();drawScene(.5);
     const out=[],warn=[],box=el=>el.getBoundingClientRect();
     const dialog=$('dialog'),vis=s=>Array.from(document.querySelectorAll(s)).filter(z=>box(z).width>0);
     for(const el of vis('#dialog .milestone,#dialog .milestone small,#dialog .actions button,.intentBox,.intentLine,#saveDetails,#phase')){
      const k=el.id||el.className;
      if(el.scrollWidth>el.clientWidth+2)warn.push(k+'+'+(el.scrollWidth-el.clientWidth));
      if(box(el).left<-.5||box(el).right>innerWidth+1)out.push(k+' outside');
     }
     if(overlayName){
      if(dialog.scrollWidth>dialog.clientWidth+1)out.push('dialog width');
      if(dialog.scrollHeight>dialog.clientHeight+3)warn.push('scroll '+(dialog.scrollHeight-dialog.clientHeight));
     }
     if(mode==='prep'){
      const a=box(document.querySelector('.castBox')),b=box(document.querySelector('.foeBox'));
      if(a.right>b.left+1&&a.bottom>b.top+1&&a.top<b.bottom-.5)out.push('intent overlaps');
      if(paintedRealm!==realmNumber())out.push('wrong realm');
     }
     return {out,warn};
    });
    for(const e of info.out)issues.add(size+' '+id+' '+e);
    for(const e of info.warn)warnings.add(size+' '+id+' '+e);
    if(shot&&['1366x768','390x844','568x320','320x568','844x390'].includes(size))
     await p.screenshot({path:'work/qa/chapter-'+size+'-'+id+'.png',animations:'disabled'});
   };
   for(const id of ['passage1','battle2','battle3','battle4','passage4','battlefinal','clearfinal']){
    await fixture(id);await show(id,width===1366||['passage4','battlefinal','clearfinal'].includes(id));
    if(id.startsWith('battle')){
     const key=id==='battlefinal'?'ECLIPSE':+id.at(-1);
     assert.equal(await p.locator('#foeTitle').innerText(),key==='ECLIPSE'?'일식의 주인':['','','침묵의 수녀장','가시 공작','흑철 황제'][key])
    }
   }
   if(width===1366){
    await fixture('map3');await show('map3');await click('#journeyInfo');await show('records');await click('[data-action=back]');
    for(const id of ['passage2','battle3','reward4','relic4','passage4','battlefinal','clearfinal']){
     await fixture(id);const before=await state();await reload();assert.deepEqual(await state(),before);
    }
    await fixture('relic4');await show('relic4');
    await click('.relicCard');assert.equal((await state()).phase,'passage');
    await click('[data-action=menu]');await show('menu');await click('#continueRun');
    await click('[data-action=advance]');assert((await state()).room.final);assert.equal(await p.evaluate(()=>mode),'prep');
    await click('#modeSwitch');assert(await p.locator('[data-page=pack]').isVisible());await click('[data-action=back]');
    await fixture('battlefinal');await click('#battle');const before=await state();assert(before.rolling);
    await reload();assert.deepEqual(await state(),before);assert.equal(await p.evaluate(()=>mode),'fight');
    await p.evaluate(()=>{const e=run.events.find(e=>e.k==='totality');elapsed=e.t+1;freeze=false});
    await p.waitForFunction(()=>document.querySelector('#foeRank').textContent==='2단계');await p.evaluate(()=>{freeze=true});
    assert.equal(await p.locator('#foeRank').innerText(),'2단계');
    await show('totality');
    await p.evaluate(()=>{elapsed=run.tick+12;freeze=false});
    await p.locator('[data-page=ending]').waitFor();assert.equal(await p.locator('#dialog h2').innerText(),'모험 완수');
    assert.equal(await p.locator('.milestone.passed').count(),5);
    await click('[data-action=same]');assert.equal(await p.locator('#seedInput').inputValue(),'251628');
   }
  }
  if(warnings.size)console.log('layout',warnings.size,Array.from(warnings).slice(0,12).join('; '));
  if(issues.size)throw Error(Array.from(issues).slice(0,6).join('; '));
  console.log('PASS',sizes.length,'sizes, legacy completion, restore, transition, final boss and replay')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,370));process.exitCode=1});
