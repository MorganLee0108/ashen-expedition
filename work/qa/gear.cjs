// Isolated inventory component tests, without navigating to a page or using player data.
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp'),{chromium}=require('playwright');
const read=f=>fs.readFileSync('work/game/'+f,'utf8'),route=read('route.js'),ui=read('ui.js');
const section=(src,a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i,a);return src.slice(i,j)};
const css=read('ui.css')+'\n'+read('route.css');
const markup=section(read('shell.html'),'<div id="overlay"','<div id="splash"');
const code=[
 read('logic.js'),read('expedition.js'),read('icons.js'),read('traits.js'),
 `const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let journey,overlayName='',book,bagIndex=-1,bagPage='gear',bagOwner=0,ignoreClickUntil=0,saves=0;
 function clickSfx(){} function storeQuest(){saves++} function paintPortraits(){}
 function showDialog(name,html){overlayName=name;$('dialog').innerHTML=html;$('overlay').hidden=false;$('dialog').focus({preventScroll:true})}
 function closeDialog(){endGear();overlayName='';$('overlay').hidden=true}
 function fixture({worn,bag,shop=false}){
  book=freshBook();journey=freshRun(17,0,0);saves=0;journey.phase=shop?'shop':'map';
  journey.party[0].gear=worn;journey.bag=bag;openPack(0);
  $('dialog').scrollTop=0;
 }
 function model(){return {worn:journey.party[0].gear,bag:journey.bag,books:book.items,bagIndex,saves}}
 `,
 section(route,'function portraitHTML','function paintPortraits'),section(route,'const itemIcon','const train='),
 section(route,'function panel(','function choiceHero'),section(route,'function memberLine','function trackHTML'),
 section(route,'function actPanel','function stageFinish'),
 "bindGear();",section(route,"$('dialog').addEventListener('click'"," showMenu()"),
 section(ui,"document.addEventListener('click'"," window.addEventListener('pointerdown'"),
 `window.addEventListener('pointerdown',()=>ignoreClickUntil=0,true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&gearDrag)endGear()});
 window.addEventListener('blur',()=>endGear());`
].join('\n');
async function test(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME});
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>'+css+'</style><body><main id="game">'+markup+'</main></body></html>');
 await page.addScriptTag({content:code});
 const state=()=>page.evaluate(()=>model()),init=async(worn,bag,shop=false)=>{await page.evaluate(x=>fixture(x),{worn,bag,shop})};
 const card=(worn,i)=>page.locator((worn?'.fitted':'.lootGrid .itemSwap')+'[data-val="'+i+'"]');
 const pt=async(worn,i)=>{const b=await card(worn,i).boundingBox();return [b.x+b.width*.5,b.y+b.height*.5]};
 const loc=sel=>page.locator(sel),pick=async(w,i)=>{await page.mouse.move(...await pt(w,i));await page.mouse.down()};
 const hover=async(w,i)=>page.mouse.move(...await pt(w,i),{steps:3});
 const drag=async(w,i,t,j)=>{await pick(w,i);await hover(t,j);await page.mouse.up()};
 const expect=async(worn,bag,saves=1)=>{const s=await state();assert.deepEqual([s.worn,s.bag,s.saves],[worn,bag,saves]);assert.equal(await loc('.draggingGear').count(),0);assert(await loc('#forgePreview').isHidden())};
 const shot=async(name)=>{if(!process.argv.includes('capture'))return;
   const img=await page.screenshot({animations:'disabled'});await sharp(img).resize({width:850,withoutEnlargement:true}).toFile('work/qa/gear-'+name+'.png')};
 assert.deepEqual(errors,[]);
 await init([0,2,6],[0,0,1,4]);const baseline=await state();
 await pick(false,2);await page.waitForTimeout(335);assert.equal(await loc('.canFuse').count(),4);
 assert.equal(await loc('.willFuse').count(),0);await shot('highlight');
 await hover(true,0);assert.equal(await loc('#forgePreview .caption b').innerText(),'파수꾼의 검');
 assert((await loc('#forgePreview').innerText()).includes('공격력 +6'));assert.deepEqual(await state(),baseline);
 await shot('hover');await hover(true,1);assert((await loc('#forgePreview').innerText()).includes('순례자의 성배'));
 await hover(true,2);assert(await loc('#forgePreview').isHidden());assert.deepEqual(await state(),baseline);
 await hover(true,0);await page.mouse.up();await expect([4,2,6],[0,0,4]);assert((await state()).books.includes(4));
 await init([0,1,2],[0,0,1]);await drag(false,0,true,0);await expect([3,1,2],[0,1]);
 await init([1,2,0],[0,0,2]);await drag(true,0,false,2);await expect([7,2,0],[0,0]);
 await init([0,1,2],[0,1,2]);await drag(true,0,true,2);await expect([null,1,5],[0,1,2]);
 await init([0],[1,0,2,0]);await drag(false,0,false,2);await expect([0],[0,7,0]);
 await init([0],[1,2]);await card(false,1).click();assert.equal((await state()).bagIndex,1);
 assert.equal(await loc('.emptyGear.equipReady:enabled').count(),2);
 await loc('.emptyGear[data-val="1"]').click();await expect([0,2],[1]);
 const empty=i=>loc('.emptyGear[data-val="'+i+'"]');
 const toSlot=async i=>{const r=await empty(i).boundingBox();return [r.x+r.width*.5,r.y+r.height*.5]};
 await init([0],[7,1,2]);
 await pick(false,0);await page.mouse.move(...await toSlot(2),{steps:6});
 assert.equal(await loc('.canEquip').count(),2);assert.equal(await loc('.willEquip[data-val="2"]').count(),1);
 assert.equal(await loc('.canFuse').count(),0);await shot('equip-finished');
 await page.mouse.up();await expect([0,null,7],[1,2]);assert.equal(await loc('.emptyGear:enabled').count(),0);
 await pick(false,0);await hover(true,0);assert(await loc('#forgePreview').isVisible());
 await page.mouse.move(...await toSlot(1));assert(await loc('#forgePreview').isHidden());
 await page.mouse.up();await expect([0,1,7],[2],2);assert.equal(await loc('.emptyGear').count(),0);
 await init([],[0,3,1]);await card(false,1).click();await empty(2).click();
 await expect([null,null,3],[0,1]);await card(false,0).click();await card(false,0).click();
 assert.equal(await loc('.emptyGear:enabled').count(),0);
 await init([2],[1,0,6]);await pick(false,0);await page.mouse.move(...await toSlot(2),{steps:5});
 assert.equal(await loc('.canFuse').count(),2);await shot('equip-slot');
 await page.keyboard.press('Escape');await page.mouse.up();await expect([2],[1,0,6],0);
 await init([1,null,2],[0,6],true);await card(true,0).click();await expect([null,null,2],[0,6,1]);
 await drag(false,0,true,2);await expect([null,null,5],[6,1],2);
 await init([0,2],[1,1],true);await card(true,0).click();await expect([null,2],[1,1,0]);
 await init([0,1],[0,2],true);await pick(true,0);await page.waitForTimeout(330);await page.mouse.up();await expect([0,1],[0,2],0);
 await drag(true,0,true,1);await expect([null,4],[0,2]);
 await init([0,1],[0,2],true);await pick(false,0);await hover(true,1);await page.keyboard.press('Escape');await page.mouse.up();await expect([0,1],[0,2],0);
 await pick(true,1);await page.mouse.move(14,17,{steps:5});await page.mouse.up();await expect([0,1],[0,2],0);
 await init([0],[1]);await loc('[data-action="packTab"][data-val="forge"]').click();
 await loc('[data-action="combine"][data-val="1"]').click();await expect([4],[]);
 await page.setViewportSize({width:844,height:390});await init([0,2],[1,2,5]);
 await card(false,1).tap();assert.equal((await state()).bagIndex,1);
 // A real tap uses the browser's implicit capture. Synthetic multi-step PointerEvents do not have an active native ID.
 await page.evaluate(()=>{
  const el=document.getElementById('dialog');
  el.addEventListener('pointerdown',e=>{if(!e.isTrusted&&e.pointerType==='touch'){
   const button=e.target.closest('.ingredient,[data-action=bagPick]');if(button)button.setPointerCapture=()=>{};
  }},true);
 });
 const touch=async(kind,pair)=>{await page.evaluate(({kind,pair})=>{
  const [clientX,clientY]=pair||window.point;window.point=[clientX,clientY];
  const target=document.elementFromPoint(clientX,clientY);
  target.dispatchEvent(new PointerEvent('pointer'+kind,{clientX,clientY,pointerType:'touch',pointerId:37,button:0,isPrimary:true,bubbles:true,cancelable:true,buttons:kind==='up'?0:1}))
 },{kind,pair})};
 await touch('down',await pt(false,0));await page.waitForTimeout(330);
 assert.equal(await loc('.canFuse').count(),3);await touch('move',await pt(true,0));await shot('touch');
 assert(await loc('#forgePreview').isVisible());await touch('up');await expect([4,2],[2,5]);
 await init([1],[6,0]);await touch('down',await pt(false,0));await page.waitForTimeout(310);
 await touch('move',await toSlot(2));assert.equal(await loc('.willEquip').count(),1);await touch('up');await expect([1,null,6],[0]);
 await page.setViewportSize({width:568,height:320});await init([0,1,2],[2,2,1]);
 await touch('down',await pt(false,0));await page.waitForTimeout(320);
 await touch('move',await pt(true,1));await shot('small');
 assert((await loc('#forgePreview').innerText()).includes('순례자의 성배'));
 const tip=await loc('#forgePreview').boundingBox();assert(tip.y>=0&&tip.y+tip.height<=320);
 await touch('cancel');await expect([0,1,2],[2,2,1],0);
 await page.setViewportSize({width:844,height:390});
 const many=Array.from({length:17},(_,i)=>i%3);
 await init([1],many);const grid=loc('.lootGrid'),rect=await grid.boundingBox();
 const scroll=()=>grid.evaluate(e=>e.scrollTop),down=await pt(false,0);
 await touch('down',down);await touch('move',[down[0],down[1]-25]);await touch('up');
 assert(await scroll()>0);await expect([1],many,0);
 await grid.evaluate(e=>e.scrollTop=0);await touch('down',await pt(false,0));await page.waitForTimeout(325);
 assert.equal(await scroll(),0);await touch('move',[rect.x+rect.width*.5,rect.y+rect.height-3]);
 await page.waitForFunction(()=>document.querySelector('.lootGrid').scrollTop>12,null,{timeout:1500});
 await touch('move',await pt(true,0));assert(await loc('#forgePreview').isVisible());
 await touch('up');await expect([4],many.slice(1));
 await init([3],[0]);await pick(false,0);await page.waitForTimeout(325);
 assert.equal(await loc('.canFuse').count(),0);await hover(true,0);await page.mouse.up();await expect([3],[0],0);
 await init([2,2],[1,0],true);await pick(true,0);await hover(false,0);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await page.mouse.up();await expect([2,2],[1,0],0);
 assert.deepEqual(errors,[]);
 console.log('PASS inventory component: hold, preview, targeted pairs, duplicate, cancel, clicks and touch');
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e.stack.slice(0,440));process.exitCode=1});
