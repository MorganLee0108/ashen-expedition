const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve('outputs/잿빛_원정대.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  const loc=s=>p.locator(s),click=s=>loc(s).first().click(),back=()=>p.keyboard.press('Escape');
  const act=(k,i)=>'[data-action="'+k+'"]'+(i==null?'':'[data-val="'+i+'"]');
  const shot=name=>p.screenshot({path:'work/qa/emblem-'+name+'.png',animations:'disabled'});
  const badges=()=>p.evaluate(()=>synergies(layout,journey));
  const drag=async(from,to)=>{
   const point=async sel=>{const b=await loc(sel).first().boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
   await p.mouse.move(...await point(from));await p.mouse.down();await p.mouse.move(...await point(to),{steps:7});await p.mouse.up();
  };
  await p.goto(url);await loc('#splash').waitFor({state:'hidden'});
  await p.evaluate(()=>{
   const q=journey=freshRun(251628,0,2);book=freshBook();q.free=0;q.chapter=2;q.lvl=6;q.gold=80;
   for(const id of [DOREN,SERA,ORDIN,4,5])enlist(q,id,book);lineUp(q);
   const boss=roadMap(q.seed,q.chapter).nodes.at(-1);q.room={...boss};q.path=[0,boss.id];q.phase='reward';
   q.loot={...victoryOffers(q),fought:6,dead:[],tick:80,gold:40,xp:0,relicOptions:[0,1,2]};storeQuest();showMap();
  });
  await click('.emblemCard');await shot('options');await click(act('takeEmblem',9));
  assert((await loc('.rewardSummary').innerText()).includes('인간 문장'));
  await p.reload();await click('#continueRun');await click('.relicCard');await click(act('advance'));
  assert.deepEqual(await p.evaluate(()=>journey.bag),[9]);
  await p.evaluate(()=>{
   const q=journey,n=roadMap(q.seed,q.chapter).nodes.find(n=>n.kind==='elite');
   q.room={...n,monsters:makeEncounter(q,n)};q.path=[0,n.id];q.phase='battle';storeQuest();showMap();
  });
  assert.equal((await badges())[0],5);assert(!await loc('#tag0').evaluate(e=>e.classList.contains('complete')));
  await click('#modeSwitch');await click(act('owner',0));await click(act('bagPick',0));
  assert(await loc(act('wear',1)).isDisabled());assert((await loc('#gearHint').innerText()).includes('이미'));
  await drag(act('bagPick',0),act('wear',1));assert.deepEqual(await p.evaluate(()=>journey.bag),[9]);
  await click(act('owner',5));await drag(act('bagPick',0),act('wear',2));assert.deepEqual(await p.evaluate(()=>journey.party[5].gear),[null,null,9]);
  await shot('slot');await back();assert.equal((await badges())[0],6);
  assert(await loc('#tag0').evaluate(e=>e.classList.contains('complete')));
  assert((await loc('#hero5').getAttribute('aria-label')).includes('인간'));
  await click('#tag0');assert((await loc('.traitWearers').innerText()).includes('녹스'));
  await click('.wearer');assert((await loc('.unitFacts').innerText()).includes('+인간'));await shot('six');await back();
  await p.reload();await click('#continueRun');assert.equal((await badges())[0],6);
  await click('#battle');assert(await p.evaluate(()=>run.events.some(e=>e.k==='trait'&&e.tag===0)));
  await p.evaluate(()=>{
   const q=journey;q.rolling=false;q.phase='shop';q.room={id:7,kind:'shop',floor:4};q.room.stock=shopOffer(q,q.room);showMap();
  });
  await click(act('pack'));await click(act('owner',5));await click(act('detach',2));await back();
  assert.equal(await p.evaluate(()=>synergies(journey.layout,journey)[0]),5);
  await click(act('pack'));await click(act('owner',5));await click(act('bagPick',0));await click(act('wear',1));await back();
  assert.equal(await p.evaluate(()=>synergies(journey.layout,journey)[0]),6);
  await p.evaluate(()=>{showMenu();openSetup()});
  assert.equal(await loc('.startPick[data-action=equipment]').count(),9);assert.equal(await loc(act('equipment',9)).count(),0);
  assert.deepEqual(errors,[]);console.log('PASS emblem reward, restore, conflict, drag, 6th trait, shot fired, detach, click and starting gear exclusion');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,365));process.exitCode=1});
