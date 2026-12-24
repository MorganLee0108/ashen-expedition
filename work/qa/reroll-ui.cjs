const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve('outputs/잿빛_원정대.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true});
 const errors=new Set();
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});
  p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.add(e.message));
  const state=()=>p.evaluate(()=>journey),btn=(key,val)=>p.locator('[data-action="'+key+'"]'+(val!=null?'[data-val="'+val+'"]':'')).first();
  const fixture=async gold=>p.evaluate(gold=>{
   const q=journey=freshRun(251628,0,0);book=freshBook();q.free=0;q.lvl=5;q.gold=gold;
   const n=roadMap(q.seed,q.chapter).nodes.find(n=>n.kind==='shop');
   q.phase='shop';q.room={...n,stock:shopOffer(q,n)};q.path.push(n.id);storeQuest();showMap();
  },gold);
  await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  await p.locator('#newGame').click();
  for(const size of process.argv.slice(2)){
   const [width,height]=size.split('x').map(Number);await p.setViewportSize({width,height});
   const bad=await p.evaluate(()=>{
    const issues=[],panel=$('dialog'),opts=s=>[...panel.querySelectorAll(s)];
    const check=(id)=>{
     if(panel.scrollWidth>panel.clientWidth+2||panel.scrollHeight>panel.clientHeight+3)issues.push(id+' panel '+(panel.scrollHeight-panel.clientHeight));
     for(const el of opts('.loadout,.setupHeading')){
      if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push(id+' clip');
      if(el.getBoundingClientRect().bottom>panel.querySelector('.actions').getBoundingClientRect().top+2)issues.push(id+' overlap');
     }
    };
    for(const el of opts('.gearPane .locked')){el.click();check(el.title.slice(0,7))}
    for(const el of opts('.leaderPane .locked')){
     el.click();check(el.title.slice(0,7));
     if(!$('leaderInfo').textContent.includes(DB[el.dataset.val].desc))issues.push('hero description');
    }
    return [...new Set(issues)];
   });
   bad.forEach(w=>errors.add(size+' '+w));
  }
  await p.keyboard.press('Escape');
  let rolled;
  for(const size of process.argv.slice(2)){
   const [width,height]=size.split('x').map(Number);await p.setViewportSize({width,height});
   await fixture(60);
   const shot=async label=>{
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    if(['1366x768','320x568','390x844','568x320'].includes(size))await p.screenshot({path:'work/qa/shop-'+size+'-'+label+'.png',animations:'disabled'});
    const issues=await p.evaluate(()=>{
     const dlg=$('dialog'),bad=[];
     for(const el of dlg.querySelectorAll('.actions,.actions button,.reroll .money,.panelTitle,.offerHero,.pieceCopy')){
      if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+3)bad.push(el.className);
     }
     if(dlg.scrollWidth>dlg.clientWidth+2)bad.push('shop width');
     return bad
    });issues.forEach(s=>errors.add(size+' '+s));
   };
   await shot('initial');
   await btn('buy',0).tap();await btn('buy',3).tap();
   const before=await state();assert(before.room.stock[0].sold&&before.room.stock[3].sold);
   await btn('reroll').tap();await shot('rolled');
   const after=await state();
   assert.equal(after.room.rerolls,1);assert.equal(after.gold,before.gold-4);assert.deepEqual(after.room.stock.slice(3),before.room.stock.slice(3));
   assert.deepEqual(after.party,before.party);assert.equal(after.room.stock.slice(0,3).filter(h=>h.sold).length,0);
   if(!rolled)rolled=after;else assert.deepEqual(rolled,after);
   await btn('rates').tap();await p.keyboard.press('Escape');assert.deepEqual(await state(),after);
  }
  await p.setViewportSize({width:1366,height:768});
  await p.reload();await p.locator('#continueRun').click();assert.deepEqual(await state(),rolled);
  await btn('reroll').press('Enter');const fresh=await state();assert.equal(fresh.room.rerolls,2);assert.equal(fresh.gold,rolled.gold-4);
  assert(await btn('reroll').evaluate(b=>b===document.activeElement));
  const pick=fresh.room.stock[0];await btn('buy',0).click();
  const hired=await state();assert(hired.party[pick.id]);assert.equal(hired.gold,fresh.gold-pick.price);
  await fixture(8);await btn('reroll').click();await btn('reroll').click();
  assert(await btn('reroll').isDisabled());assert.equal((await state()).gold,0);
  await btn('leave').click();assert.equal((await state()).phase,'map');
  if(errors.size)throw Error([...errors].slice(0,12).join(' | '));
  console.log('PASS',process.argv.length-2,'sizes, preview, roll, buy, odds, reload, keyboard, low funds');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,550));process.exitCode=1});
