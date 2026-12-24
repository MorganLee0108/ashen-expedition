const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{let failures=[];const b=await chromium.launch({headless:true,executablePath:process.env.QA_CHROME});try{
const p=await b.newPage({offline:true});await p.goto(pathToFileURL(path.resolve('outputs','잿빛_원정대.html')).href);
await p.locator('#splash').waitFor({state:'hidden'});
for(let [width,height] of [[1366,768],[1440,900],[844,390],[568,320],[390,844]]){
 await p.setViewportSize({width,height});
 const bad=await p.evaluate(()=>{
   layout=[2,3,0,4,5,1];resetPick();updatePrep();rescale();
   let bad=[];const a=board.getBoundingClientRect();
   for(let i=0;i<6;i++){
    const r=Number(i>=3),x=xat(false,2-i%3,r)+a.left;
    for(const [where,y] of [['caption',foot[r]-rankSize(r)-24*U],['body',foot[r]-rankSize(r)*.5],['circle',foot[r]]]){
     const v=document.elementFromPoint(x,y+a.top),picked=dropAt(x,y+a.top);
     if(!v?.classList?.contains('slot')||picked!==i)bad.push([i,where,v.id,picked])
    }
   }
   return bad;
 });if(bad.length)failures.push([width,bad]);
}
}finally{await b.close()}console.log(failures.length?JSON.stringify(failures).slice(0,240):'90 targets OK')})()
