const { chromium }=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.QA_CHROME,headless:true,args:['--disable-background-timer-throttling']});
 try{
 let tests=process.argv.slice(2); if(!tests.length)tests=['1440x900','844x390'];
 for(const test of tests){
  const [dim,...modes]=test.split('-');const [width,height]=dim.split('x').map(Number);
  const mobile=width<=1000;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  page.on('pageerror',e=>console.error('ERR',e.message));page.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,110))});
  await page.goto(url);await page.waitForSelector('#splash[hidden]',{state:'attached',timeout:5500});
  async function shot(name){await page.waitForTimeout(170);await page.screenshot({path:'work/qa/'+dim+(name?'-'+name:'')+'.png'})}
  await shot('');
  for(const m of modes){
   if(m==='selected')await page.locator('#hero3').click();
   if(m==='fighter')await page.locator('#hero0').click();
   if(m==='guide')await page.locator('#help').click();
   if(m==='fight')await page.evaluate(()=>{if(overlayName)closeDialog();startBattle();elapsed=31;});
   if(m==='result')await page.evaluate(()=>{elapsed=run.tick+15;});
   if(m==='full')await page.evaluate(()=>{layout=[2,3,0,4,5,1];prepare()});
   await shot(m);
  }
  await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,230));process.exitCode=1});
