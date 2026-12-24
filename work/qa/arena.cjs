const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=f=>fs.readFileSync('work/game/'+f,'utf8');
const ui=src('ui.js');
GlobalFonts.registerFromPath('C:/Windows/Fonts/malgunbd.ttf','Malgun Gothic');
const source=src('logic.js')+'\n'+src('art.js')+'\n'+ui.slice(ui.indexOf('function dropAt('),ui.indexOf('function grab('))+'\n'+ui.slice(ui.indexOf('function labelTracks('),ui.indexOf('function startBattle('));
let w,h,can=createCanvas(4,4);can.getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});
const doc={getElementById:id=>id==='board'?can:null,createElement:id=>createCanvas(1,1),querySelectorAll:()=>[]};
const setup=Function('document','window','updateSlots','assert',source+`
  return {art,cacheSprites,check(){
    rescale();
    for(let i=0;i<6;i++){
      const r=Number(i>=3),x=xat(false,2-i%3,r);
      for(const y of [foot[r],foot[r]-rankSize(r)*.5,captionY(r,false)])assert.equal(dropAt(x,y),i);
    }
    for(const r of [0,1]){
     const h=clamp(16*U,W<650?8.6:10,31);
     assert(statusY(r)>0&&statusY(r)<H);
     assert(Math.abs(statusY(r)-captionY(r,true))>h*1.3, W+'x'+H+' caption');
    }
    assert(Math.abs(foot[1]-foot[0]-.97*bodyH)<1);
    return (foot[1]-foot[0])+' / '+Math.round(bodyH);
  }, draw(kind,t){
    layout=kind==='idle'?HOME.slice():[2,3,0,4,5,1];preview=starting(layout);
    mode=kind==='combat'?'fight':'prep';selection=kind==='pick'?2:null;
    if(mode==='fight'){run=simulate(layout,127486);labelTracks(run.events);elapsed=t;shown=t<0?run.initial:run.frames[Math.floor(t)];}
    drawScene(.5);
  }}
`)(doc,{devicePixelRatio:1},()=>{},assert);
(async()=>{
const built=fs.readFileSync('outputs/잿빛_원정대.html','utf8');const data=JSON.parse(built.match(/const FILES=(\{[^\n]+\});/)[1]);
for(let a of Object.keys(data)){
 const decoded=await require('sharp')(Buffer.from(data[a].split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const picture=createCanvas(decoded.info.width,decoded.info.height);
 const g=picture.getContext('2d'),im=g.createImageData(picture.width,picture.height);
 im.data.set(decoded.data);g.putImageData(im,0,0);setup.art[a]=picture;
}
setup.cacheSprites();
let n=0;let stats=[];
for([w,h] of [[1366,476],[1440,590],[844,232],[568,170],[390,405],[1280,445],[1920,668],[640,219],[1024,521],[1200,375],[920,505]]){
 const v=setup.check();n+=18;
 if(process.argv.slice(2).includes(String(w))){
  stats.push(w+' -> '+v);
  for(const kind of ['idle','all','pick','combat']){
   for(const t of kind==='combat'?[-.4,15.1,31.9,48]:[0]){
    setup.draw(kind,t);
    fs.writeFileSync('work/qa/court'+w+'-'+kind+(t||'')+'.png',can.toBuffer('image/png'));
   }
  }
 }
}
console.log(n+' input zones OK. Step / height: '+stats.join(', '))
})().catch(err=>{console.error(err.stack.slice(0,440));process.exitCode=1});

