const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href;
const log=[];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME});
 const errors=[];
 try{
 for(const mobile of [false,true]){
  const opt=mobile?{width:844,height:390}:{width:1366,height:768};
  const ctx=await browser.newContext({viewport:opt,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,offline:true});
  const p=await ctx.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('request',req=>{if(!req.url().startsWith('file:')&&!req.url().startsWith('data:'))errors.push('External network used')});
  await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  const read=()=>p.evaluate(()=>layout),button=id=>p.locator('#'+id),tap=id=>mobile?button(id).tap():button(id).click();
  const home=[null,1,null,2,null,0];assert.deepEqual(await read(),home);
  const pos=async id=>{const r=await button(id).boundingBox();return {x:r.x+r.width*.5,y:r.y+r.height*.5}};
  let session;
  const drag=async(from,to)=>{
   const start=await pos(from),end=await pos(to);
   if(mobile){
    session??=await ctx.newCDPSession(p);
    const touch=async(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    await touch('touchStart',start);for(let i=1;i<=6;i++)await touch('touchMove',{x:start.x+(end.x-start.x)*i/6,y:start.y+(end.y-start.y)*i/6});await touch('touchEnd');
   }else{
    await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:6});await p.mouse.up()
   }
   await p.waitForTimeout(190);
  };
  await tap('help');assert(await button('guide').count()===0);assert(await button('gotit').isVisible());await tap('gotit');
  await tap('seed');await button('seedInput').fill('424242');await tap('accept');assert.equal(await button('seedText').textContent(),'424242');
  await tap('tag0');assert((await button('popover').textContent()).includes('인간'));await tap('hero3');assert(await button('details').isVisible());await tap('slot4');assert.deepEqual(await read(),[null,1,null,2,3,0]);
  await drag('hero4','slot0');assert.deepEqual(await read(),[4,1,null,2,3,0]);
  await tap('slot2');await tap('hero5');assert.equal(await button('count').textContent(),'6 / 6');
  await drag('slot5','slot0');assert.deepEqual(await read(),[0,1,5,2,3,4]);
  await drag('slot0','hero0');assert.deepEqual(await read(),[null,1,5,2,3,4]);
  await tap('slot1');await tap('slot2');assert.deepEqual(await read(),[null,5,1,2,3,4]);
  await tap('hero2');await tap('remove');assert.deepEqual(await read(),[null,5,1,null,3,4]);
  await tap('reset');assert.deepEqual(await read(),home);
  for(const j of [1,3,5]){await tap('slot'+j);await tap('remove')}
  assert(await button('battle').isDisabled());await tap('reset');await tap('battle');await p.waitForFunction(()=>mode==='fight'&&elapsed>=1);
  await tap('pause');let clock=await p.evaluate(()=>elapsed);await p.waitForTimeout(240);assert.equal(clock,await p.evaluate(()=>elapsed));await tap('speed');assert.equal(await p.evaluate(()=>rate),2);
  await tap('pause');await p.waitForFunction(()=>overlayName==='result',null,{timeout:18000});
  const end=await p.evaluate(()=>[run.tick,run.end.map(z=>z?.hp??null),run.win]);assert.deepEqual(end,[99,[201,57,105,null,null,null,0,0,0],true]);
  await tap('again');assert.deepEqual(await p.evaluate(()=>[run.tick,run.end.map(z=>z?.hp??null),run.win]),end);await tap('retreat');assert.deepEqual(await read(),home);
  await tap('hero0');await tap('remove');await tap('hero1');await tap('remove');await tap('battle');await tap('speed');await p.waitForFunction(()=>overlayName==='result',null,{timeout:19000});
  assert.equal(await p.evaluate(()=>run.win),false);await tap('return');assert.equal(await button('count').textContent(),'1 / 6');
  await tap('sound');await tap('sound');
  assert.deepEqual(errors,[]);log.push((mobile?'Touch':'Mouse')+' OK');await ctx.close();
 }
 }finally{await browser.close()}
 console.log(log.join(', '));
})().catch(e=>{console.error(log.join(', '),e.message.slice(0,270),e.stack?.split('\n').filter(l=>l.includes('play.cjs')).slice(-1)[0]);process.exitCode=1})
