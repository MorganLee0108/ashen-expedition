// Check the shipped standalone game in a fresh, offline profile. No shared saves.
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),sharp=require('sharp');
const url=pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true});
 const errors=[],warnings=new Set();
 try{
 for(const spec of process.argv.slice(2)){
  const [sz,...views]=spec.split('-'),[width,height]=sz.split('x').map(Number),touch=width<=1000;
  const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,offline:true});
  p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(5000);
  await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  await p.evaluate(()=>{seed=251628;showMap()});
  const click=sel=>touch?p.tap(sel):p.click(sel);
  async function shot(view){
   const dims=await p.evaluate(()=>{
    const box=n=>n.getBoundingClientRect(),game=box(document.getElementById('game'));
    const out=[];
    const name=n=>n.id||n.classList[0]||n.closest('.hero')?.id||n.tagName;
    for(const n of document.querySelectorAll('header button,.rosterHead,.rosterHead button,.hero,.livebar>div,.travelOrders .major,#orders button,#orders,#fieldBalance,.routeMsg,#advice,#fieldFunds,#dialog .offerFoot,#dialog .who button,#dialog .recipe,#dialog .actions button,.intentLine')){
     const r=box(n);if(!r.width||!r.height)continue;
     const frame=n.closest('#dialog')||n.parentElement;
     if(n.matches('.livebar>div')&&(r.top<box(n.parentElement).top-1||r.bottom>box(n.parentElement).bottom+1))out.push('livebar-clip');
     if(n.matches('#dialog>.actions button')&&n.closest('#dialog[data-page=shop],#dialog[data-page=pack]')&&r.bottom>box(frame).bottom-2)out.push('footer-clip');
     const bounds=box(frame);
     if(r.left<bounds.left-2||r.right>bounds.right+2)out.push(name(n)+'-x');
     if(!n.closest('#dialog')&&(r.top<game.top-1||r.bottom>game.bottom+1))out.push(name(n)+'-y');
     if(n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2)out.push(name(n)+'-overflow');
    }
    const r=document.querySelector('#squad .rosterHead');
    if(box(r).height>64&&innerWidth<=520)out.push('wrapped');
    const dlg=document.getElementById('dialog');
    if(dlg.scrollWidth>dlg.clientWidth+1)out.push('dialog-x');
    return [...new Set(out)];
   });
   if(dims.length)warnings.add(sz+':'+view+' '+dims.join(','));
   if(!views.includes(view)&&!views.includes('all'))return;
   if(view!=='slotDrop')await p.mouse.move(0,0);await p.waitForTimeout(170);
   const png=await p.screenshot({animations:'disabled'});
   await sharp(png).resize({width:Math.min(width,960)}).toFile('work/qa/ui-'+sz+'-'+view+'.png');
  }
  await shot('start');await click('#newGame');await click('#depart');await shot('offer');
  for(let i=0;i<2;i++)await click('[data-action=hero]');
  await shot('map');await click('.mapPin.reachable');
  await shot('prep');
  if(views.includes('rotate')){
   await click('#hero0');
   const saved=await p.evaluate(()=>JSON.stringify(journey.layout));
   await p.setViewportSize({width:height,height:width});
   await p.waitForFunction(()=>Math.abs(W-innerWidth)<1&&selection===0);
   await shot('side');
   await p.setViewportSize({width,height});
   await p.waitForFunction(()=>Math.abs(W-innerWidth)<1&&selection===0);
   await p.reload();await click('#continueRun');await p.locator('#battle').waitFor();
   assert.equal(await p.evaluate(()=>JSON.stringify(journey.layout)),saved);
  }
  await click('#hero0');await shot('detail');await click('#cancel');
  if(views.includes('slots')){
   await p.evaluate(()=>{journey.bag=[0,1,2,6];storeQuest()});
   const owner='[data-action=owner][data-val="0"]',empty=i=>'.emptyGear[data-val="'+i+'"]',item=i=>'.lootGrid [data-val="'+i+'"]';
   const loadGear=()=>p.evaluate(()=>{const h=journey.party[0];return [h.gear,journey.bag,stats(journey,h).guard]});
   const openGear=async()=>{await click('#modeSwitch');await click(owner)};
   const drag=async(i,slot)=>{
    const center=async selector=>{const r=await p.locator(selector).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
    await p.mouse.move(...await center(item(i)));await p.mouse.down();
    await p.mouse.move(...await center(empty(slot)),{steps:6});
    await p.locator(empty(slot)+'.willEquip').waitFor();
    if(slot===2)await shot('slotDrop');
    await p.mouse.up();
   };
   await openGear();
   assert.equal(await p.locator('.emptyGear').count(),2);
   await drag(1,2);assert.deepEqual(await loadGear(),[[0,null,1],[0,2,6],3]);
   await p.reload();await click('#continueRun');await p.locator('#battle').waitFor();await openGear();
   assert.deepEqual(await loadGear(),[[0,null,1],[0,2,6],3]);
   assert.equal(await p.locator(owner+' small').innerText(),'2/3');
   await click(item(2));assert.equal(await p.locator('.equipReady:enabled').count(),1);
   await shot('slotPick');await click(empty(1));assert.deepEqual(await loadGear(),[[0,6,1],[0,2],11]);
   await shot('worn');await click('[data-action=back]');await p.reload();await click('#continueRun');
   await p.locator('#battle').waitFor();assert.deepEqual(await loadGear(),[[0,6,1],[0,2],11]);
  }
  await click('#modeSwitch');await shot('pack');
  await click('[data-action=back]');await click('#battle');await click('#pause');await shot('live');
  if(views.includes('extra')){
   await p.evaluate(()=>{
    const q=journey;
    q.lvl=6;q.xp=0;q.gold=16;q.rolling=false;q.bag=[0,1,2,0,1,2,4,5,6,7,8];
    for(let i=0;i<6;i++)if(!q.party[i])enlist(q,i,book);
    q.party[2].hp=21;q.party[3].hp=36;
    q.layout=[2,3,0,4,5,1];
    const boss=road.nodes.find(n=>n.kind==='boss');
    q.room={...boss,monsters:makeEncounter(q,boss)};q.phase='battle';showMap();
   });
   await shot('boss');
   await click('#hero0');await click('#slot1');
   await shot('wrong');
   assert(await p.locator('#hero0.misplaced').count());
   await click('#modeSwitch');await shot('items');
   await click('[data-action=bagPick]');await shot('picked');
   assert.equal(await p.locator('.lootGrid [aria-pressed=true]').count(),1);
   await click('[data-action=wear][data-val="2"]');assert.equal(await p.locator('.wearGrid .fitted').count(),1);
   await click('[data-action=packTab][data-val=forge]');await shot('forge');
   await p.keyboard.press('Escape');assert.equal(await p.locator('#overlay').isVisible(),false);
   await click('#modeSwitch');
   await click('[data-action=back]');await click('#battle');await click('#pause');await shot('full');
   await p.evaluate(()=>{
    const q=journey,shop=road.nodes.find(n=>n.kind==='shop');
    q.rolling=false;q.room={...shop,stock:shopOffer(q,shop)};q.phase='shop';
    showMap();
   });
   await shot('shop'); 
   await click('[data-action=buy]:enabled');await shot('bought');
   await p.evaluate(()=>{
    closeDialog();
    const q=journey;q.room={...road.nodes.find(n=>n.kind==='elite')};
    q.loot={dead:[],fought:6,tick:137,gold:20,xp:2,heroes:[3],gear:[3,4],relicOptions:[2,4,5]};q.phase='reward';showMap();
   });
   await shot('reward');
   await p.evaluate(()=>{
    closeDialog();
    const q=journey=freshRun(251628,0,2);
    q.phase='map';showMap();visit(1);startBattle();togglePause();
   });
   await shot('solo');
  }
  if(views.includes('keys')){
   await p.evaluate(()=>{journey=null;showMap()});
   await p.locator('#newGame').focus();await p.keyboard.press('Enter');
   await p.keyboard.press('Shift+Tab');assert.equal(await p.locator('#dialog button:focus-visible').count(),1);
   await p.keyboard.press('Tab');assert.equal(await p.locator('#dialog button:focus-visible').count(),1);
   await p.keyboard.press('Escape');assert.equal(await p.locator('#newGame:focus').count(),1);
   await p.keyboard.press('Enter');await p.locator('#depart').focus();await p.keyboard.press('Enter');
   for(let i=0;i<2;i++){await p.keyboard.press('Tab');await p.keyboard.press('Enter')}
   await click('.mapPin.reachable');await click('#fieldXP');
   assert.equal(await p.locator('#fieldBalance small').textContent(),'1/2');
   await click('#fieldXP');assert.equal((await p.locator('#count').textContent()).trim(),'3 / 4');
   await click('#modeSwitch');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
   await p.keyboard.press('Tab');await p.keyboard.press('Enter');assert.equal(await p.locator('#dialog [data-val=forge]:focus-visible').count(),1);
   await p.keyboard.press('Escape');await p.locator('#battle').focus();await p.keyboard.press('Enter');
   await click('#speed');assert.equal(await p.locator('#speed').textContent(),'2배속');
  }
  await p.close();
 }
 assert.deepEqual(errors,[]);assert.equal(warnings.size,0,Array.from(warnings).join(' / '));console.log('UI OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,440));process.exitCode=1})
