const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=f=>fs.readFileSync('work/game/'+f,'utf8');
const ui=src('ui.js');
GlobalFonts.registerFromPath('C:/Windows/Fonts/malgunbd.ttf','Malgun Gothic');

global.Path2D=require('@napi-rs/canvas').Path2D;
const source=['logic','expedition','icons','art','route'].map(f=>src(f+'.js')).join('\n');
let w,h,can=createCanvas(4,4);can.getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});
const doc={getElementById:id=>id==='board'?can:null,createElement:id=>createCanvas(1,1),querySelectorAll:()=>[]};
const setup=Function('document','window','updateSlots','assert',source+`
return {art,cacheSprites,draw(n){
  seed=251628;road=roadMap(seed);
  mode='prep';rescale();
  if(n===2){
   journey=freshRun(seed,0,2);journey.phase='map';journey.path=[0];for(let i=0;i<8;i++)journey.path.push(selectedRoom().next[0]);
   journey.room=selectedRoom();journey.room.monsters=makeEncounter(journey,journey.room);
   for(const k of [1,2,3,4,5])enlist(journey,k);journey.lvl=6;
   journey.layout=layout=[2,3,0,4,5,1];const spec=teamSpec(journey);
   preview=starting(layout,spec);
   drawScene(.27);
   return;
  }
  mode='map';journey=null;
  if(n){journey=freshRun(seed,0,2);journey.phase='map';for(let i=0;i<3;i++)journey.path.push(selectedRoom().next[0])}
  resizeRoad();drawRoad(1.2)
}}
`)(doc,{devicePixelRatio:1},()=>{},assert);
(async()=>{
 const A=setup.art;
const built=fs.readFileSync('outputs/잿빛_원정대.html','utf8');const data=JSON.parse(built.match(/const FILES=(\{[^\n]+\});/)[1]);
for(let a of Object.keys(data)){
 const decoded=await require('sharp')(Buffer.from(data[a].split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const picture=createCanvas(decoded.info.width,decoded.info.height);
 const g=picture.getContext('2d'),im=g.createImageData(picture.width,picture.height);
 im.data.set(decoded.data);g.putImageData(im,0,0);A[a]=picture;
}


 setup.cacheSprites();
 for([w,h] of [[1366,476],[844,232],[568,170],[390,405]])for(let n=0;n<3;n++){
  setup.draw(n);fs.writeFileSync('work/qa/road'+w+'-'+n+'.png',can.toBuffer('image/png'))
 }
})().catch(err=>{console.error(err.stack.slice(0,380));process.exitCode=1});
