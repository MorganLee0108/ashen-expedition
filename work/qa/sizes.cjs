const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
 let errs=[];let num=0;
 try{
  const p=await browser.newPage({offline:true});p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
  for(const [width,height] of [[568,320],[640,360],[667,375],[844,390],[900,350],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080],[384,820]]){
   await p.setViewportSize({width,height});const data=await p.evaluate(()=>{
    const out=[];function chk(id,items){for(let s of items){const e=$(s);if(e.offsetHeight>0&&(e.scrollHeight-e.clientHeight>3||e.scrollWidth-e.clientWidth>4))out.push(id+':'+s+':'+(e.scrollHeight-e.clientHeight)+'/'+(e.scrollWidth-e.clientWidth))}}
    prepare();rescale();chk('ready',['dock','ready','tags','squad','cards','advice','hero0','orders','battle']);
    for(let i=0;i<6;i++){select(i);chk(i,['orders','readout','advice','details']);}
    layout=[2,3,0,4,5,1];startBattle();freeze=true;chk('fight',['dock','squad','cards','hero2','fighting','orders']);
    outcome();chk('outcome',['dialog']);layout=HOME.slice();prepare();
    return out;
   });if(data.length)errs.push([width,height,data]);num++;
  }
 }finally{await browser.close()}
 console.log('Edge offline checks',num,JSON.stringify(errs).slice(0,490))
})()
