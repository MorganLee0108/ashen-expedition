const { chromium }=require('playwright'),fs=require('node:fs'),sharp=require('sharp');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true});
 try {
 const page=await b.newPage({offline:true,javaScriptEnabled:false});
 for(let param of process.argv.slice(2)){
  let [id,ww,hh]=param.split('/'),width=Number(ww)||1366,height=Number(hh)||768;
  const template=fs.readFileSync('work/qa/mock-'+id+'.htm','utf8');
  if(/<script|<iframe|<object|<embed|src="(?!(?:data:))/.test(template))throw Error('expect inert template');
  await page.setViewportSize({width,height});await page.setContent(template);
  const out='work/qa/layout-'+id+'-'+width;
  if(id.startsWith('reward')){
   const cards=await Promise.all([0,1,2].map(i=>page.locator('.rewardCard').nth(i).boundingBox()));
   const box=await page.locator('#dialog').boundingBox(),row=await page.locator('.rewardSummary').boundingBox();
   if(cards.some((c,i)=>Math.abs(c.y-cards[0].y)>1||c.height<1.55*c.width||c.x<box.x||c.x+c.width>box.x+box.width||(i&&c.x<=cards[i-1].x+cards[i-1].width)))throw Error(param+' card size/order');
   if(row.y<cards[0].y+cards[0].height-1||row.y+row.height>box.y+box.height+1||box.y<0)throw Error(param+' reward footer clipped '+Math.round(row.y+row.height-box.y-box.height));
  }
  if(id==='progress'&&width===1366){
   const zones=['#board','#journeyDock .hero .portrait','#journeyDock .major','#game','#journeyDock'];
   const boxes=await Promise.all(zones.map(k=>page.locator(k).first().boundingBox()));
   fs.writeFileSync('work/qa/measured.json',JSON.stringify(boxes));
   if(boxes[2].y+boxes[2].height>height)throw Error('map dock outside screen');
  }
  let img=await page.screenshot({animations:'disabled'});fs.writeFileSync(out+'.png',img);
  if(width>880)await sharp(img).resize(860).png().toFile(out+'-small.png');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,430));process.exitCode=1})
