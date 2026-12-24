const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),sharp=require('sharp');
const url=pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true}),errors=new Set();
 try{
 const p=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});
 p.setDefaultTimeout(4200);p.on('pageerror',e=>errors.add(e.message));
 const click=s=>p.locator(s).first().tap();
 const open=async()=>{await p.goto(url);await p.locator('#newGame').waitFor()};
 const state=()=>p.evaluate(()=>structuredClone(journey));
 const code=async()=>p.evaluate(()=>localStorage.getItem(chapterKey));
 await open();
 assert.equal(await state(),null);
 for(const size of process.argv.slice(2)){
  const [width,height]=size.split('x').map(Number);
  await p.setViewportSize({width,height});
  const shot=async name=>{
   await p.waitForTimeout(70);
   const dims=await p.evaluate(()=>{
    const list=[],box=e=>e.getBoundingClientRect();
    const panel=document.getElementById('dialog');
    if(panel.clientWidth&&panel.scrollWidth>panel.clientWidth+2)list.push('wide');
    if(panel.clientHeight&&panel.scrollHeight>panel.clientHeight+3)list.push('tall '+(panel.scrollHeight-panel.clientHeight));
    for(const el of document.querySelectorAll('#depart,.startPick,.menuChoice,.loadout,.setupControls,.pickLabel,#newGame,#menuTitle')){
     const r=box(el);if(!r.width||!r.height)continue;
     if(r.x<-1||r.right>innerWidth+1||r.y<-1||r.bottom>innerHeight+1)list.push(el.id||el.className);
     if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)list.push((el.id||el.className)+' clipped');
    }
    return [...new Set(list)];
   });
   if(dims.length)errors.add(size+' '+name+' '+dims.join(','));
   if(!['1366x768','390x844','568x320','320x568','768x1024'].includes(size))return;
   const img=await p.screenshot({animations:'disabled'}),base='work/qa/title-'+size+'-'+name;
   await sharp(img).toFile(base+'.png');if(width>1000)await sharp(img).resize(860).toFile(base+'-small.png')
  };
  await shot('home');await click('#newGame');assert.equal(await state(),null);
  assert.equal(await p.locator('#dialog').getAttribute('data-page'),'setup');
  assert.equal(await p.locator('.leaderPane .startPick.locked').count(),17);
  assert.equal(await p.locator('.gearPane .startPick.locked').count(),6);
  await click('[data-leader="4"]');await click('[data-action=equipment][data-val="2"]');await shot('picks');
  assert.equal(await p.locator('.startPick[aria-pressed=true]').count(),2);
  await click('[data-leader="5"]');await click('[data-action=equipment][data-val="7"]');await shot('preview');
  assert.deepEqual(await p.locator('.startPick[aria-pressed=true]').evaluateAll(bs=>bs.map(b=>Number(b.dataset.val))),[4,2]);
  assert((await p.locator('#leaderInfo').innerText()).includes('처형'));
  assert((await p.locator('#gearInfo').innerText()).includes('순례자의 성배'));
  assert.equal(await p.locator('.startPick.locked.previewing').count(),2);
  assert.equal(await code(),null);
  await click('#dialog .actions [data-action=back]');assert.equal(await code(),null);
  await p.evaluate(()=>{book.heroes=HERO_IDS.slice();book.items=[0,1,2,3,4,5,6,7,8]});
  await click('#newGame');await click('[data-leader="3"]');await click('[data-action=equipment][data-val="7"]');await shot('all');
  await p.keyboard.press('Escape');await p.evaluate(()=>{book=freshBook()});
 }
 assert.equal(await code(),null);
 await p.setViewportSize({width:1366,height:768});
 await click('#collection');assert.equal(await p.locator('.bookHero').count(),20);await p.keyboard.press('Escape');
 await click('#practice');await click('#modeSwitch');assert.equal(await code(),null);
 await click('#newGame');const inp=p.locator('#seedInput');
 await inp.fill('aBC');assert(await p.locator('#depart').isDisabled());await click('#roll');assert.equal((await inp.inputValue()).length,6);
 await inp.fill('001007');await click('[data-leader="4"]');await click('[data-action=equipment][data-val="2"]');
 await click('[data-leader="3"]');await click('[data-action=equipment][data-val="6"]');
 await click('#leaderInfo .starterTags');await p.keyboard.press('Escape');
 assert.equal(await p.locator('.startPick.locked.previewing').count(),2);
 assert.equal(await p.locator('#seedInput').inputValue(),'001007');
 assert.equal(await code(),null);await click('#depart');
 const began=await state();assert.equal(began.phase,'supply');assert.deepEqual([began.lead,began.item,began.seed,began.free],[4,2,1007,2]);
 assert.deepEqual(began.party[4].gear,[2]);await click('[data-action=supplyItem]');assert.equal((await state()).free,1);
 const saved=await code();await p.reload();await p.locator('#continueRun').waitFor();
 await sharp(await p.screenshot()).resize(860).toFile('work/qa/title-save.png');
 await click('#newGame');await click('[data-leader="0"]');await inp.fill('000111');await click('#depart');
 assert.equal(await p.locator('#dialog').getAttribute('data-page'),'replaceRun');
 await p.keyboard.press('Escape');assert.equal(await inp.inputValue(),'000111');await p.keyboard.press('Escape');
 await click('#practice');await click('#modeSwitch');assert.equal(await code(),saved);
 await click('#continueRun');assert.deepEqual(await state(),JSON.parse(saved));
 await click('[data-action=supplyItem]');await click('#modeSwitch');await click('#continueRun');
 assert.equal((await state()).phase,'map');await click('.mapPin.reachable');await click('#help');
 await click('[data-action=menu]');await click('#continueRun');assert.equal((await state()).phase,'battle');await p.locator('#battle').waitFor();
 await click('#help');await click('[data-action=menu]');await click('#newGame');await inp.fill('000222');await click('[data-leader="2"]');await click('[data-action=equipment][data-val="1"]');
 await click('#depart');await click('[data-action=launch]');
 const next=await state();assert.deepEqual([next.lead,next.item,next.seed,next.free],[2,1,222,2]);
 if(errors.size)throw Error(Array.from(errors).join(' / '));
 console.log('PASS title and setup');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1})
