// Test the full inventory flow against simulated storage. Only script-free snapshots enter the CSS renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),{assets,dom}=require('./dom.cjs'),{lib:L}=require('./quest.cjs');
const {chromium}=require('playwright'),sharp=require('sharp');
async function test(){
 const A=await assets(),q=L.freshRun(251628,0,0),book=L.freshBook();
 for(let id of [2,4,1])L.enlist(q,id,book);
 q.phase='map';q.free=0;q.lvl=4;q.gold=24;q.bag=[2,1,0,5];q.party[0].gear=[0,2,6];q.relics=[2];
 book.items.push(5,6);q.path=[0,1,4,7];q.room={...L.roadMap(q.seed).nodes[7]};
 const p=dom(A,{'ashenvanguard.chapter1.1':JSON.stringify(q),'ashenvanguard.book.1':JSON.stringify(book)});
 const {sel,state,click,document}=p;
 click('#mapPack');
 const source=sel('.lootGrid [data-val="1"]'),dest=sel('.fitted[data-val="0"]'),tip=sel('#forgePreview');
 const emit=(type,x,y)=>{const e=new p.window.MouseEvent(type,{button:0,clientX:x,clientY:y,bubbles:true,cancelable:true});
  Object.defineProperties(e,{pointerId:{value:13},isPrimary:{value:true},pointerType:{value:'mouse'}});source.dispatchEvent(e)};
 document.elementFromPoint=()=>dest.querySelector('b');
 emit('pointerdown',600,520);emit('pointermove',400,410);
 assert(tip.textContent.includes('파수꾼의 검')&&tip.textContent.includes('브란 착용'));
 assert.deepEqual(state().journey.bag,q.bag);assert(!state().book.items.includes(4));
 const browser=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true});
 try{
  const page=await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:1366,height:768}});
  const render=async()=>{p.exportPanel('fusion');const content=fs.readFileSync('work/qa/mock-fusion.htm','utf8');
   assert(!/<script|<iframe|<object|<embed|src="(?!(?:data:))/.test(content));await page.setContent(content)};
  await render();
  for(const s of ['#overlay','.fitted[data-val="0"]','#forgePreview']){
   const box=await page.locator(s).boundingBox();
   sel(s).getBoundingClientRect=()=>({...box,top:box.y,left:box.x,bottom:box.y+box.height,right:box.x+box.width});
   Object.defineProperties(sel(s),{offsetWidth:{value:box.width},offsetHeight:{value:box.height}});
  }
  emit('pointermove',421,413);await render();
  const product=await page.locator('#forgePreview').boundingBox();
  assert(product.y>0&&product.y+product.height<dest.getBoundingClientRect().top);
  const img=await page.screenshot({animations:'disabled'});
  fs.writeFileSync('work/qa/fusion.png',img);await sharp(img).resize(850).png().toFile('work/qa/fusion-s.png');
 }finally{await browser.close()}
 emit('pointerup',421,413);
 assert.deepEqual(state().journey.party[0].gear,[4,2,6]);assert.deepEqual(state().journey.bag,[2,0,5]);
 assert(state().book.items.includes(4));assert(sel('#gearHint').textContent.includes('완성'));
 const saved=p.save(),state0=state();p.window.close();const restored=dom(A,saved);
 assert.deepEqual(restored.state().journey,state0.journey);assert.deepEqual(restored.state().book,state0.book);
 restored.window.close();
 console.log('PASS drag in pack, hover-only, full slots, save/reload and unlock');
}
test().catch(e=>{console.error(e.stack.slice(0,415));process.exitCode=1});
