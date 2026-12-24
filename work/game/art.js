
const $=id=>document.getElementById(id);
const board=$('board'),ctx=board.getContext('2d',{alpha:false});
const cacheCanvas=()=>document.createElement('canvas');
const base=cacheCanvas(),sprites=[],strikes=[];let lamps=[];
const art={},PI=Math.PI;
const rects=[
 [[32,30,356,406],[430,51,808,405],[866,60,1184,405],[41,433,393,809],[460,444,778,810],[844,458,1218,810],[62,6,498,480],[574,0,976,480],[1110,2,1522,480]],
 [[8,53,422,384],[424,57,833,383],[834,48,1250,383],[7,444,421,804],[424,391,788,828],[812,484,1254,806],[0,586,586,973],[526,584,1044,973],[1061,508,1536,973]]
];
const face=[[203,151],[615,159],[1027,165],[203,568],[591,555],[1045,556]];
const sizeMod=[1,.94,.92,.98,.937,.92,1.032,1.056,.99,1.30,1,1,1,1.12,1.13,.96,1.27,1.34,1.32,1.73];
const strikeMod=[.87,.846,.909,.92,1.12,.817,.821,.848,1,.82,1,1,1,.875,.82,1,1,1,1,1];
let W=0,H=0,unit=1,foot=[],scale=1,U=1,bodyH=0,wcell=0;
let mode='prep',layout=HOME.slice(),preview=starting(layout),selection=null,destination=-1,hover=-1,drag=null;
let seed=Math.floor(Math.random()*900000)+100000,run=null,nowTime=0,rate=1,freeze=false,elapsed=-8,hold=false;
let shown=null,overlayName='',lastTick=-1000,lastSound=-1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,p)=>a+(b-a)*p;
function xat(foe,p,r){const x=r===0?.40-.126*p:.345-.132*p;return W*(foe?1-x:x)}
function posOf(id,r,p){return {x:xat(isFoe(id),p,r),y:foot[r]}}
function rankSize(r){return bodyH*(r?1.046:.934)}
function slotBounds(i){
 const r=i>=3?1:0,cx=xat(false,2-i%3,r);
 const split=foot[0]+bodyH*.095;
 const top=r?split:Math.max(0,captionY(0,false)-Math.max(16,22*U));
 const bottom=r?Math.min(H,captionY(1,false)+Math.max(16,22*U)):split;
 return {cx,top,bottom,width:W*(r?.132:.126)}
}
const newCanvas=(w,h)=>{const a=cacheCanvas();a.width=w;a.height=h;return a};
// Crops of the four independent silhouettes and the matching map portraits.
const sovereignRects=[[17,8,624,556],[664,0,1254,556],[4,599,705,1219],[661,559,1254,1250]];
const sovereignFaces=[[102,0,442],[159,9,349],[691,30,374],[114,604,377],[752,563,385]];
function drawBossFace(g,id,x,y,w){
 const [sx,sy,sz]=sovereignFaces[id===LORD?0:id-ABBESS+1];
 g.drawImage(id===LORD?art.regent:art.sovereigns,sx,sy,sz,sz,x,y,w,w);
}
const hostRects=[
 [0,8,311,318],[315,41,621,315],[633,24,944,315],[944,0,1276,326],[1280,0,1611,327],
 [0,340,313,618],[317,380,636,616],[642,345,934,616],[940,332,1263,626],[1264,333,1611,627],
 [0,649,309,951],[310,651,619,962],[620,679,929,962],[942,630,1265,963],[1268,634,1611,963]
];
const eliteFaces={
 [AXEMAN]:[178,65,230],[CANTOR]:[825,26,300],
 [CODEX]:[1020,2,202],[BELLS]:[1334,0,205],[STAG]:[946,336,203],
 [SPIDER]:[1309,389,213],[GENERAL]:[990,675,194],[ENGINE]:[1333,663,224]
};
function eliteFace(g,id,x,y,w){
 const [sx,sy,side]=eliteFaces[id];
 g.drawImage(id>=WARDEN?art.hosts:art.elites,sx,sy,side,side,x,y,w,w);
}
const companyRects=[
 [0,0,365,348],[365,2,724,349],[752,0,1068,348],[1100,0,1446,348],
 [7,349,351,714],[366,381,715,705],[732,352,1071,710],[1081,349,1448,718],
 [6,714,359,1084],[362,705,716,1085],[720,726,1070,1085]
];
for(const [i,p] of [[0,[53,41,374,488]],[1,[481,27,960,488]],[2,[995,15,1482,488]]]){
 rects[0][SERA+i]=p;
 rects[1][SERA+i]=[[0,522,433,991],[433,585,986,993],[986,557,1536,993]][i];
}
const newFaces=[[244,144],[749,146],[1256,141],[217,102],[534,102],[891,105],[1260,112],[182,464],[523,482],[915,449],[1266,449],[165,839],[507,836],[896,841]];
for(let id=SERA;id<=KIRO;id++){
 if(id>=GROM)rects[0][id]=rects[1][id]=companyRects[id-GROM];
 face[id]=newFaces[id-SERA];
 sizeMod[id]=[.94,.96,1.04,1.04,.89,.92,1,.97,.94,1.04,1,.98,.97,.94][id-SERA];
 strikeMod[id]=[1.02,.87,.9][id-SERA]??1;
}
function cacheSprites(){
 const variants={
  [LORD]:[[5,0,708,856],[637,149,1774,840]],
  [AXEMAN]:[[43,58,581,615],[0,695,627,1191]],
  [CANTOR]:[[704,4,1208,621],[628,678,1254,1183]],
  [BRAZIER]:[[156,5,1100,1219],[156,5,1100,1219]]
 };
 for(let id=0;id<DB.length;id++)for(let act=0;act<2;act++){
  if(kindOf(id)!==id)continue;
  if(id>=BRAZIER&&act&&(id<SERA||id>=GROM)){strikes[id]=sprites[id];continue}
  const [x,y,m,n]=hostRects[id-WARDEN]??sovereignRects[id-ABBESS]??variants[id]?.[act]??rects[act][id];
  const q=newCanvas(m-x,n-y);const g=q.getContext('2d');
  // The hook and the shield approach one another on the shared attack sheet.
  if(act&&(id===6||id===7)){
   const outside=(id===6?-2:1050)-x;
   g.beginPath();g.moveTo(outside,0);
   for(const [a,b] of [[530,580],[530,751],[559,793],[566,826],[576,863],[582,883],[582,976]])g.lineTo(a-x,b-y);
   g.lineTo(outside,n-y);g.closePath();g.clip();
  }
  if(id===9){
   g.beginPath();
   if(act){g.rect(0,0,q.width,q.height*.64);g.rect(80,q.height*.64,q.width-80,q.height*.36)}
   else {g.rect(0,0,628,q.height);g.rect(628,530,q.width-628,q.height-530)}
   g.clip();
  }
  if(id===KAISER||id===ECLIPSE){
   const side=id===KAISER?0:q.width;
   g.beginPath();g.moveTo(side,0);
   for(const [a,b] of [[655,550],[655,869],[702,1008],[712,1254]])g.lineTo(a-x,b-y);
   g.lineTo(side,q.height);g.closePath();g.clip();
  }
  if(id>=WARDEN&&id<=ENGINE)sizeMod[id]=[1.03,.91,.98,1.18,1.16,1,.76,.86,1.13,1.06,1.03,.93,.92,1.18,1.21][id-WARDEN];
  const sheet=id>=GROM?art.company:id>=SERA?art.recruits:id>=WARDEN?art.hosts:id>=ABBESS?art.sovereigns:id===BRAZIER?art.brazier:id===AXEMAN||id===CANTOR?art.elites:
   id===LORD?art.regent:id>=6?art.enemy:act?art.strike:art.idle;
  g.drawImage(sheet,x,y,m-x,n-y,0,0,m-x,n-y);
  const bright=newCanvas(m-x,n-y),z=bright.getContext('2d');
  z.drawImage(q,0,0);z.globalCompositeOperation='source-atop';z.fillStyle='#ffebe2';z.fillRect(0,0,q.width,q.height);
  (act?strikes:sprites)[id]=[q,bright];
 }
}
// Keep the complete sprite and its proportions even when the card changes width.
// Draw the small equipment and relic sprites on a pixel grid, using the same frame as the heroes.
const relicColors=['#ffbf5b','#9acaff','#ed7069','#b493f7','#ebac55','#85ebcc','#ffd475','#a5c7ec','#91c1ff'];
function lootSprite(id,relic){
 const pic=newCanvas(96,96),g=pic.getContext('2d');
 const dark='#100e21',gold='#f1b04c',light='#ffe39a',bronze='#98522d',steel='#95abce';
 g.lineJoin='round';g.lineCap='round';
 function draw(path,fill,edge=dark,w=2.5){
  const p=new Path2D(path);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(p)}
 }
 const flat=(path,c)=>draw(path,c,null);
 const line=(path,c,w=1.5)=>draw(path,'',c,w);
 function disk(x,y,r,c,edge=dark,w=2){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
 }
 function both(fn){for(let i=0;i<2;i++){g.save();if(i){g.translate(96,0);g.scale(-1,1)}fn();g.restore()}}
 function sparkle(x,y,r=5){
  g.save();g.translate(x,y);g.scale(r/5,r/5);
  flat('M0 -7L1 -1L5 0L1 1L0 7L-1 1L-5 0L-1 -1Z','#fff6d7');g.restore()
 }
 function gem(x,y,c,w=1){
  g.save();g.translate(x,y);g.scale(w,w);
  draw('M0 -9L7 0L0 9L-7 0Z',c,'#241425',1.7);flat('M-6 0L0 -7L0 0Z','#e9ffff');flat('M6 0L0 7L0 0Z','#0c164878');g.restore()
 }
 function sword(flame=false,wide=false){
  const hi=flame?'#ffddb0':'#e2faff',mid=flame?'#ed4149':steel,lo=flame?'#741534':'#415988';
  draw('M44 62L52 62L51 85L45 85Z','#6c3040');
  line('M45 69L51 67M45 74L51 72M45 79L51 77',gold,2);
  draw('M48 3L57 18L54 54L58 59L48 65L38 59L42 54L39 18Z',lo);
  flat('M48 6L48 59L41 54L40 18Z',mid);
  flat('M48 6L50 13L53 54L48 59Z',mid);
  flat('M48 6L43 21L44 53L41 53L40 18Z',hi);
  line('M48 10L48 53',hi,1.1);
  if(wide){line('M52 26L56 22M52 32L55 29M52 38L55 35',gold,1.7);both(()=>draw('M37 56L31 39L42 49L46 62Z',gold,dark,2))}
  draw('M26 51L42 56L48 53L55 56L70 51L62 62L52 64L48 69L43 64L33 62Z',bronze);
  flat('M29 53L43 57L48 54L55 57L68 53L60 59L49 61L36 60Z',light);
  gem(48,60,flame?'#ff4746':'#3285f0',.85);gem(48,85,gold,.68);sparkle(42,20,3.5);
 }
 function shield(){
  draw('M48 12L82 24L79 54Q74 74 48 86Q22 74 17 54L14 24Z','#394263');
  flat('M48 14L80 25L75 29L48 21L18 30L16 25Z','#bacce9');
  draw('M48 21L75 30L72 53Q66 69 48 78Q30 69 24 53L21 30Z','#151f36','#8195b8',2);
  flat('M48 22L48 75L28 55L24 32Z','#394d70');flat('M47 23L26 45L24 33Z','#637b9c');
  both(()=>{for(const [x,y] of [[20,28],[23,49],[32,65]])disk(x,y,1.8,light,dark,1)});
  draw('M48 26L53 39L67 42L54 49L48 69L42 49L29 42L43 39Z',gold);
  flat('M48 29L48 46L32 42L44 40Z',light);
  gem(48,45,'#739cee');sparkle(30,24,4)
 }
 function mail(){
  draw('M28 14L39 17L48 27L57 17L68 14L80 28L71 48L67 72L48 84L29 72L25 48L16 28Z','#313658');
  both(()=>{
   draw('M45 32L32 14L22 18L10 36L23 33L13 45L30 41L24 52L42 46Z','#556e9c');
   flat('M15 32L23 19L32 16L43 30L30 22Z','#c2d9f9');
   line('M17 40L33 30M29 45L39 39',gold,2);
   draw('M48 37L33 27L23 45L30 61L48 66Z',steel);
   flat('M28 42L34 30L46 39L45 43L33 36Z','#f1f6ff');
   flat('M26 48L45 57L47 64L31 59Z','#4a5f91');
   line('M30 65L48 73M30 71L48 80',gold,2.6)
  });
  draw('M48 31L59 46L48 68L37 46Z',gold);
  gem(48,47,'#4684d8',1.14);sparkle(24,19,5)
 }
 function chalice(){
  both(()=>draw('M25 29Q5 22 13 42L29 53L33 47Q4 32 26 35Z',gold));
  draw('M22 25L74 25L67 49L53 59L53 71L66 77L67 82L29 82L30 77L43 71L43 59L29 49Z',bronze);
  flat('M26 28L69 28L63 48L49 56L36 48Z',gold);
  flat('M31 31L38 32L45 53L37 48Z',light);
  draw('M21 25Q48 17 75 25L74 31Q48 38 22 31Z',gold);
  flat('M25 25Q48 19 71 25Q49 31 25 25','#349ca1');
  line('M42 58H54M44 69H52M32 77H63',light,2.4);
  gem(48,41,'#32e2d2');sparkle(32,25);sparkle(55,10,4)
 }
 function crystal(heart){
  const p=heart?'M48 83L14 47L17 28L32 19L48 29L64 19L79 28L82 47Z':'M44 89L19 58L33 25L68 7L77 40L62 71Z';
  draw(p,'#096459');
  if(heart){
   both(()=>{flat('M18 43L19 29L32 21L48 31L36 46Z','#89ffd9');flat('M18 44L35 47L48 79Z','#19c694');flat('M20 30L32 21L37 26Z','#dcfffe')});
   draw('M11 28L27 46L48 54L69 46L85 28L78 50L48 69L18 50Z',gold);
   gem(48,52,'#16eac6',1.55);sparkle(34,24)
  }else{
   flat('M32 32L66 10L54 46L43 85L37 54Z','#64e6b5');
   flat('M32 30L65 10L39 42Z','#d2ffde');
   flat('M55 44L68 10L75 39Z','#9afacc');
   flat('M21 57L32 32L39 74Z','#2aa392');
   flat('M44 85L56 46L73 41Z','#15b99a');line('M33 31L39 42L54 45L44 84','#d6fff7');
   gem(78,62,'#66f2b8',.69);gem(18,34,'#66f2b8',.53);sparkle(40,27,7)
  }
 }
 if(!relic){
  switch(id){
   case 0:case 3:g.translate(48,48);g.rotate(.72);g.scale(id===3?1.32:1.14,1.09);g.translate(-48,-48);sword(false,id===3);break;
   case 1:shield();break;
   case 2:case 8:crystal(id===8);break;
   case 4:g.save();g.translate(2,23);g.scale(.76,.76);shield();g.restore();g.translate(62,44);g.rotate(.56);g.scale(.85,1);g.translate(-48,-48);sword();break;
   case 5:both(()=>{g.translate(48,48);g.rotate(-.68);g.scale(.77,1.08);g.translate(-48,-48);sword(true)});break;
   case 6:mail();break;
   case 7:chalice();break;
  }
 }else{
  const color=relicColors[id],symbol=RELICS[id].icon;
  // A pendant engraved with the relic's mark.
  g.save();g.translate(48,47);
  for(let i=0;i<8;i++){
   g.rotate(Math.PI/4);
   draw('M-6 -28L0 -43L6 -28L0 -22Z',i%2?bronze:gold,dark,2);
   flat('M0 -40L0 -27L-4 -29Z',light);
  }
  g.restore();
  disk(48,47,34,bronze,dark,3);disk(48,46,31,gold);disk(48,46,28,'#241e36','#fff3ad',1.3);
  const shade=g.createRadialGradient(40,35,4,48,46,26);
  shade.addColorStop(0,color);shade.addColorStop(1,'#17162b');disk(48,46,25,shade,'#714132',2);
  for(let a=0;a<8;a++){const r=a*Math.PI/4;disk(48+Math.sin(r)*30,46+Math.cos(r)*30,2.3,color,dark,1)}
  g.save();g.translate(30,28);g.scale(1.5,1.5);
  line(paths[symbol],dark,4);line(paths[symbol],'#fff6d0',1.85);g.restore();
  gem(48,80,color,.97);sparkle(26,24);sparkle(67,25,3)
 }
 return pic;
}
function rewardFigure(canvas,id){
 if(canvas.dataset.painted===String(id))return;
 const loot=canvas.dataset.loot;
 const color=loot==='relic'?relicColors[id]:loot?ITEMS[id].color:DB[id].color,rand=seedRng(732+id);
 canvas.width=canvas.height=420;
 const g=canvas.getContext('2d');
 g.save();g.translate(210,222);
 g.strokeStyle=color;g.fillStyle=color;
 for(const radius of [148,159]){
  g.globalAlpha=.55;g.lineWidth=radius===148?2:1;
  g.beginPath();g.arc(0,0,radius,0,2*PI);g.stroke();
 }
 for(let i=0;i<32;i++){
  g.globalAlpha=i%4===0?.95:.56;
  if(i%4===0){
   g.beginPath();g.moveTo(0,-169);g.lineTo(5,-154);g.lineTo(0,-143);g.lineTo(-5,-154);g.closePath();g.fill();
  }else g.fillRect(-1,-157,2,6);
  g.rotate(PI/16)
 }
 g.restore();
 for(let i=0;i<46;i++){
  const x=rand()*420,y=rand()*330+42,r=1+rand()*3;
  g.fillStyle=i%4?'#ffedbfa1':color;
  g.fillRect(x,y,r,r);
  if(i%7===0){g.fillRect(x-r,y+r*.25,r*3,r*.5);g.fillRect(x+r*.25,y-r,r*.5,r*3)}
 }
 g.beginPath();g.ellipse(210,377,155,23,0,0,2*PI);
 g.fillStyle='#070d1ece';g.fill();g.strokeStyle=color+'82';g.lineWidth=2;g.stroke();
 g.beginPath();g.ellipse(210,377,132,15,0,0,2*PI);g.fillStyle='#040716';g.fill();
 if(loot){
  const pic=lootSprite(id,loot==='relic');g.imageSmoothingEnabled=false;
  g.drawImage(pic,48,62,324,324);
 }else{
  const sprite=sprites[id][0];
  picture(g,sprite,210,382,Math.min(319,360*sprite.height/sprite.width));
 }
 canvas.dataset.painted=String(id);
}
function portrait(canvas,id){
 if(canvas.classList?.contains('rewardFigure'))return rewardFigure(canvas,id);
 if(canvas.classList?.contains('itemPortrait')){
  if(canvas.dataset.painted===String(id))return;
  canvas.width=canvas.height=96;
  canvas.getContext('2d').drawImage(lootSprite(id,false),0,0);
  canvas.dataset.painted=String(id);return;
 }
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 // Hidden and visible roster cards use different proportions. Repaint only after a resize.
 const px=Math.round(r.width*scale),py=Math.round(r.height*scale);
 if(canvas.dataset?.painted===String(id)&&canvas.width===px&&canvas.height===py)return;
 if(canvas.dataset)canvas.dataset.painted=String(id);
 const wide=r.width/r.height;
 const cap=Math.min(rects[0][id][2]-rects[0][id][0],Math.max(195,Math.min(386,Math.floor((id>=SERA?206:254)*wide))));
 let [x,y]=face[id];const h=cap/wide;
 x=clamp(x-cap*.5,rects[0][id][0]-2,rects[0][id][2]-cap+2);
 y=Math.max(rects[0][id][1]-4,y-h*.49);
 if(wide<.9)y=rects[0][id][1];
 canvas.width=px;canvas.height=py;
 const c=canvas.getContext('2d'),w=canvas.width,b=canvas.height;
 const dots=seedRng(id+21);c.fillStyle='#fff8c643';
 for(let i=0;i<18;i++)c.fillRect(w*dots(),b*dots(),w*.012,w*.012);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(sprites[id][0],x-rects[0][id][0],y-rects[0][id][1],cap,h,0,0,w,b);
 let shade=c.createLinearGradient(0,b*.58,0,b);shade.addColorStop(0,'#0c0b1900');shade.addColorStop(1,'#090d1bd4');c.fillStyle=shade;c.fillRect(0,0,w,b);
}
function rescale(){
 const rect=board.getBoundingClientRect();W=rect.width;H=rect.height;
 if(!W||!H)return;
 scale=Math.min(window.devicePixelRatio||1,2.25);
 board.width=Math.round(W*scale);board.height=Math.round(H*scale);
 ctx.setTransform(scale,0,0,scale,0,0);
 U=Math.min(W/1440,H/528);unit=Math.max(1,U*2.22);
 const compact=clamp((250-H)/78,0,1);
 bodyH=Math.min((.274-.020*compact)*H,W*clamp(.109+(1.6-W/H)*.047,.109,.132));
 // Set the inter-rank step from sprite height. The silhouettes nearly touch at every aspect ratio.
 const spacing=Math.round(bodyH*.97),farFoot=Math.round((.677-.033*compact)*H-spacing*.5);
 foot=[farFoot,farFoot+spacing];
 wcell=Math.min(W*.121,H*.407);
 createMap();
 document.querySelectorAll('.portrait').forEach(c=>portrait(c,+c.dataset.id));
 updateSlots();
 if(mode==='map')resizeRoad();
}
let paintedRealm=0;
const realmNumber=()=>!story?1:journey?.room?.final?5:chapterOf(journey);
function drawRealm(g,realm,w,h){
 if(realm<=2){g.drawImage(realm===1?art.ruin:art.court,0,0,w,h);return}
 const strips=[[1,414],[419,414],[837,416]];
 const [sy,sh]=strips[realm-3],sw=art.realms.width;
 // Keep the central gate, throne and solar disc round across aspect ratios.
 const center=Math.min(w*.57,h*1.1),edge=(w-center)/2;
 const cx=sw*.32,cw=sw-2*cx;
 g.drawImage(art.realms,0,sy,cx,sh,0,0,edge+.6,h);
 g.drawImage(art.realms,cx,sy,cw,sh,edge,0,center+.6,h);
 g.drawImage(art.realms,sw-cx,sy,cx,sh,edge+center,0,edge+.5,h);
}
function createMap(){
 base.width=board.width;base.height=board.height;
 const bg=base.getContext('2d');bg.scale(scale,scale);
 // A single floor continues through both ranks. Preserve the round moon on wide displays.
 paintedRealm=realmNumber();
 if(paintedRealm>2){
  drawRealm(bg,paintedRealm,W,H);
  lamps=paintedRealm===4?[[.039*W,.489*H],[.962*W,.489*H]]:[];
  bg.fillStyle=paintedRealm===5?'#09072139':'#06091837';bg.fillRect(0,0,W,H);
 }else{
 const tex=paintedRealm===2?art.court:art.ruin,iw=tex.width,ih=tex.height;
 const width=Math.max(W,2.12*H),h=Math.min(width/3,H*1.045),x0=(W-width)/2;
 const cut=303,sky=Math.round(h*cut/ih),inner=Math.round(.18*3*h),edge=(width-inner)*.5;
 const l=Math.round(iw*.41);
 bg.imageSmoothingQuality='high';
 bg.drawImage(tex,0,0,l,cut,x0,0,edge+.4,sky);
 bg.drawImage(tex,l,0,iw-2*l,cut,x0+edge,0,inner+.4,sky);
 bg.drawImage(tex,iw-l,0,l,cut,x0+edge+inner,0,edge+.4,sky);
 bg.drawImage(tex,0,cut,iw,ih-cut,x0,sky,width,H-sky);
 const fY=sky-17*h/ih,fx=x0+edge*(132/l);
 lamps=[[fx,fY],[W-fx,fY]];
 }
 let veil=bg.createLinearGradient(0,0,0,H);veil.addColorStop(0,'#04081816');veil.addColorStop(.23,'#080e1c00');veil.addColorStop(.58,'#100d131f');veil.addColorStop(.85,'#120b1113');veil.addColorStop(1,'#0a090e94');bg.fillStyle=veil;bg.fillRect(0,0,W,H);
 const vign=bg.createLinearGradient(0,0,W,0);vign.addColorStop(0,'#04091d47');vign.addColorStop(.14,'#04091d00');vign.addColorStop(.86,'#04091d00');vign.addColorStop(1,'#04091d47');bg.fillStyle=vign;bg.fillRect(0,0,W,H);
}
const rgb=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))};
function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function shine(x,y,r,hue){
 const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,hue);grad.addColorStop(1,hue.slice(0,7)+'00');
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function stroke(x,y,a,b,col,line=1){ctx.strokeStyle=col;ctx.lineWidth=line;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
function diamond(x,y,r,color){
 ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function round(x,y,w,h,r,fill,outline=null,lw=1){
 ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fillStyle=fill;ctx.fill();if(outline){ctx.lineWidth=lw;ctx.strokeStyle=outline;ctx.stroke()}
}
function font(sz,bold=700){ctx.font=bold+' '+sz+'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'}
function title(x,y,str,sz,color,sw=3,strokeColor='#0b101e',weight=700){
 font(sz,weight);ctx.lineJoin='round';ctx.lineWidth=sw;ctx.strokeStyle=strokeColor;
 if(sw>0)ctx.strokeText(str,x,y);ctx.fillStyle=color;ctx.fillText(str,x,y);
}
function details(now){
 const s=unit;
 for(const [x,y] of lamps){
  if(x<-15||x>W+15)continue;
  const f=now*8+x*.08;
  shine(x,y,s*(23+Math.sin(f)*1.4),'#ff942548');
  const dy=2+1.8*Math.sin(f)+Math.cos(f*2.6);
  rgb(x-s,y-dy*s,s*1.1,dy*s,'#fff3a7');
  for(let k=0;k<8;k++){
   const p=(now*.63+k*.181+x*.031+y)%1;
   ctx.globalAlpha=(1-p)*.92;
   rgb(x+Math.sin(p*3+k*.69)*s*5,y-s*3-p*22*s,s,s,'#ffd077');
  }
  ctx.globalAlpha=1;
 }
 for(let i=0;i<68;i++){
  const x=W*((i*137.35217*.83+now*.007+i*Math.sin(now*.3+i)/3650)%1);
  const y=H*(1-((i*.47453+now*(.018+i%4*.006))%1));
  ctx.globalAlpha=.28+.22*Math.sin(now*2.3+i);
  rgb(x,y,Math.max(1,s*(i%6===0?1.45:.85)),s*.8,i%3===0?['','#ff925a','#80c5ff','#c8ff88','#ff7344','#e7a5ff'][paintedRealm]:'#e6cfad');
 }
 ctx.globalAlpha=1;
}
function pad(x,y,r,ink,fill,weight,dash=false){
 ctx.save();ctx.beginPath();ctx.ellipse(x,y,r,r*.196,0,0,PI*2);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(dash)ctx.setLineDash([Math.max(4,9*U),Math.max(2,5.5*U)]);
 ctx.lineWidth=Math.max(1,weight*U);ctx.strokeStyle=ink;ctx.stroke();ctx.restore()
}
function ground(foe,p,r,u){
 const x=xat(foe,p,r),y=foot[r],size=rankSize(r),rad=Math.min(wcell*.417,size*.50);
 const idx=r*3+2-p,prep=mode==='prep';
 const wish=prep&&!foe&&(hover===idx||destination===idx),sel=prep&&!foe&&selection!==null;
 const valid=sel&&DB[selection].pos.includes(p),active=sel&&u?.id===selection;
 const col=foe?'#ff856a':valid?'#ffd77e':'#68f5df';
 const raised=valid||active||wish;
 if(u){
  ctx.save();ctx.translate(x,y+size*.036);ctx.scale(1,.246);
  const s=(x/W-.5)*size*.36;
  const shadow=ctx.createRadialGradient(s*.4,0,0,s,0,size*.65);
  shadow.addColorStop(0,'#020410e6');shadow.addColorStop(.7,'#02041096');shadow.addColorStop(1,'#02041000');
  ctx.fillStyle=shadow;ctx.fillRect(-size,-size,size*2,size*2);ctx.restore();
 }
 if(!prep)return;
 if(!u&&foe)return;
 if(raised){
  const grad=ctx.createLinearGradient(0,y-size,0,y+rad*.12);grad.addColorStop(0,col+'00');grad.addColorStop(.7,col+'20');grad.addColorStop(1,col+'60');
  ctx.save();ctx.fillStyle=grad;
  ctx.beginPath();ctx.moveTo(x-rad,y);ctx.lineTo(x-rad*.84,y-size);ctx.lineTo(x+rad*.84,y-size);ctx.lineTo(x+rad,y);ctx.fill();ctx.restore();
  pad(x,y,rad*1.1,col+'74',null,1)
 }
 if(u){
  pad(x,y,rad,col+(raised?'ff':'8a'),col+(raised?'2d':'0f'),raised?2.5:1.45);
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=Math.max(1.4,U*2.6);ctx.beginPath();
  ctx.ellipse(x,y,rad,rad*.196,0,.24*PI,.76*PI);ctx.stroke();ctx.restore();
 }else{
  const tint=raised?col:sel?'#afb2ca':'#a7edea';
  pad(x,y,rad*.88,tint+(raised?'ff':'bb'),tint+(raised?'41':'14'),raised?2.1:1.6,!raised);
 }
 const sz=clamp(14*U,9.1,22);
 if(!u){
  const color=valid?'#ffdf90':sel?'#c2c2ca':'#d8eeeb';
  const cy=y-size*.32,szPlus=clamp(size*.069,5,16);
  diamond(x,cy,szPlus*1.94,'#0a111ddb');
  rgb(x-szPlus,cy-Math.max(1,U*1.4),szPlus*2,Math.max(2,U*2.8),color);
  rgb(x-Math.max(1,U*1.4),cy-szPlus,Math.max(2,U*2.8),szPlus*2,color);
  title(x,y,RANKS[p],sz,color,Math.max(2.7,U*4),'#0b1023');
 }
}
function captionY(r,live){
 const sz=clamp(16*U,W<650?8.6:10,31);
 return r===0?foot[0]-rankSize(0)-(live?2.33:1.96)*sz:foot[1]+Math.max(bodyH*.22,sz*1.31)+(live?sz*.26:0);
}
function statusY(r){
 const fs=clamp(16*U,9,28);
 return r===0?Math.max(fs+1,captionY(0,true)-2*fs):Math.min(H-fs-1,captionY(1,true)+1.86*fs);
}
function barName(u,x,plan,near){
 const d=DB[u.id],sz=clamp(16*U,W<650?8.6:10,31),live=mode!=='prep',foe=d.foe;
 const col=foe?(u.id>=AXEMAN||u.id===LORD?d.color:'#ff875e'):'#64f4d4';
 const compact=plan&&u.r===0;
 const y=compact?Math.max(captionY(0,live),H*.126+sz*1.34):captionY(u.r,live);
 const status=u.stun>Math.max(0,elapsed)?'기절':!d.pos.includes(u.p)&&!foe?'스킬 잠김':'';
 const cast=live&&compact&&near.find(e=>e.k==='cast'&&e.a===u.id&&!e.missed&&elapsed-e.t>=-1&&elapsed-e.t<7);
 const cue=live&&compact&&(status||(cast&&(cast.skill||d.skill)));
 const name=cue||d.name;
 const valid=!foe&&selection!==null&&DB[selection].pos.includes(u.p);
 const tier=!live&&!foe&&W>=495;
 font(sz);
 const tagSize=sz*.83,extra=tier?sz*2.55:0;
 const nw=Math.min(ctx.measureText(name).width,W*.123-sz*1.82-extra);
 const l=nw+sz*1.82+extra;
 const left=x-l/2;
 round(left,y-sz*.79,l,sz*1.56,sz*.28,'#0b101af2',valid?'#fbd083bc':foe?'#cf775181':'#559a988b',Math.max(.7,U));
 diamond(left+sz*.61,y,sz*.254,col);
 ctx.fillStyle=cue?'#ffe080':foe?'#ffdac2':'#e8fffb';
 ctx.fillText(name,left+sz*1.15+nw/2,y,Math.max(1,nw));
 if(tier){
  rgb(x+l/2-extra-sz*.17,y-sz*.4,Math.max(.7,.7*U),sz*.8,'#9da6b06a');
  title(x+l/2-extra*.56,y,RANKS[u.p],tagSize,valid?'#ffd87c':'#aed3d5',0);
 }
 if(live){
  const w=Math.min(Math.max(36,(u.r===0?95:104)*U),W*.114);
  const ht=Math.max(3,5.5*U);
  const cy=u.r===0?y+sz*.94:y-sz*.98-ht;
  rgb(x-w*.5-1,cy-1,w+2,ht+2,'#020716');
  rgb(x-w*.5,cy,w,ht,'#582631');
  rgb(x-w*.5,cy,w*u.hp/u.max,ht,col);
  if(u.shield>0)rgb(x-w*.5,cy+ht,w*u.shield/Math.max(38,u.shield),ht*.55,'#9fefff');
  if(status&&!compact){
   title(x,statusY(u.r),u.stun>Math.max(0,elapsed)?'기절':'스킬 잠김',Math.max(9,14*U),u.stun>Math.max(0,elapsed)?'#ffe994':'#fed69a',Math.max(2,4*U));
  }
 }
}
function picture(g,im,x,y,h,alpha=1){
 const w=h*im.width/im.height;g.save();g.globalAlpha*=alpha;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h));g.restore();
}
function drawUnit(u,near,tm,plan){
 const id=u.id,foe=isFoe(id),dir=foe?-1:1;
 const dead=!alive(u);if(dead&&(u.death<0||elapsed-u.death>6.5))return;
 let x=xat(foe,u.p,u.r),y=foot[u.r],act=0,flash=0,lung=0,hop=0,fade=1,impact=0;
 const d=DB[id];
 if(mode!=='prep'){
  for(const e of near){
   const dt=elapsed-e.t;
   if((e.k==='attack'||e.k==='cast')&&e.a===id&&dt>-2.3&&dt<2.25){
    const t=(dt+2.3)/4.55;
    act=dt>-.98&&dt<1.33?1:act;
    lung=Math.max(lung,Math.sin(PI*t)**2*(d.range<3?.224:.06));
    if(id===5||id===4)hop=bodyH*.07*Math.sin(PI*t);
   }
   if(e.b===id&&dt>=0){
    if(e.k==='move'&&dt<3.35){
     const t=1-Math.pow(1-dt/3.35,3);
     x=mix(xat(foe,e.bp,u.r),x,t);hop+=Math.sin(PI*t)*bodyH*.105;
    }
    if(e.k==='bump'&&dt<2.4)x+=Math.sin(dt/2.4*PI)*Math.sign(e.bp-e.dest)*bodyH*.135;
    if(e.k==='hit'&&dt<1.9){impact=Math.max(impact,Math.sin(PI*dt/1.9)*.068);flash=Math.max(flash,.76*(1-dt/1.9));}
   }
  }
 }
 const baseX=x;
 if(dead){fade=clamp(1-(elapsed-u.death)/6,0,1);y+=(1-fade)*bodyH*.15;}
 if(mode==='prep'&&drag?.started&&drag.id===id)fade=.23;
 const cadence=(tm*2.38+id*1.458);
 const lift=id===BRAZIER?0:Math.round((Math.sin(cadence)+.9)*1.35)*unit*.55;
 const skin=kindOf(id);
 let h=rankSize(u.r)*sizeMod[skin]*(act?(strikeMod[skin]??1):1);
 if(id!==BRAZIER)x+=dir*bodyH*(lung-impact);
 y-=lift+hop;
 if(u.shield>0&&!dead){shine(x,y-h/2,h*.74,'#4ebdffaa');ctx.strokeStyle='#9ef9ff';ctx.lineWidth=2.6*U;ctx.beginPath();ctx.ellipse(x,y-h*.485,h*.49,h*.55,0,0,PI*2);ctx.stroke()}
 if(mode==='prep'&&(id===selection||(!foe&&hover===u.r*3+2-u.p)))shine(x,y-h*.45,h*.7,'#ffd47958');
 const frames=act?strikes[skin]:sprites[skin];
 picture(ctx,frames[0],x,y+2*U,h,fade);
 if(flash)picture(ctx,frames[1],x,y+2*U,h,flash*fade);
 if(!dead){
  barName(u,baseX,plan,near);
  if(u.stun>Math.max(0,elapsed)&&mode!=='prep')for(let j=0;j<3;j++){
   const a=tm*7+j*PI*2/3;
   diamond(x+Math.cos(a)*h*.29,y-h*.96+Math.sin(a)*h*.061,5*U,'#ffdb54');
  }
 }
}

function chain(e,dt){
 if(e.b==null||dt<-5.6||dt>3.3)return;
 const a=posOf(e.a,e.ar,e.ap),b=posOf(e.b,e.br,e.bp);
 const t=clamp((dt+5.6)/5.6,0,1);
 const value=dt<0?1-(1-t)**2:1-(dt/3.3)**1.45;
 const from=a.x-bodyH*.22,to=mix(from,b.x,value),y=a.y-bodyH*.45;
 const n=Math.ceil(Math.abs(to-from)/(10*U));
 ctx.lineWidth=2.3*U;
 for(let i=0;i<n;i++){
  let p=i/n,f=i%2===0?1:.64;
  const x=mix(from,to,p),cy=y+Math.sin(PI*p)*11*U;
  ctx.beginPath();ctx.ellipse(x,cy,6.6*U,3.9*U*f,0,0,PI*2);ctx.lineWidth=4*U;ctx.strokeStyle='#070817';ctx.stroke();
  ctx.strokeStyle=i%2===0?'#ffe2aa':'#aca39f';ctx.lineWidth=2*U;ctx.stroke();
 }
 ctx.beginPath();ctx.arc(to,y+5*U,13*U,-PI*.47,PI*.92);ctx.strokeStyle='#fff3c8';ctx.lineWidth=4*U;ctx.stroke();
 diamond(to-12*U,y+6*U,5*U,'#ffab63');
}
function shot(e,dt){
 if(dt<-2.55||dt>0||![2,3,4,8,LANTERN,RIFLE,SPORE,SERA,THEO,RIN,LIV,DOREN,ARA,BELLE,KIRO].includes(kindOf(e.a)))return;
 const s=posOf(e.a,e.ar,e.ap),v=posOf(e.b,e.br,e.bp);
 let t=clamp((dt+2.55)/2.55,0,1);
 const x=mix(s.x,v.x,t),y=mix(s.y,v.y,t)-bodyH*(.55+.24*Math.sin(PI*t));
 let angle=Math.atan2((v.y-s.y)-bodyH*.24*PI*Math.cos(PI*t),v.x-s.x);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);const color=DB[e.a].color;
 if([2,8,THEO,LIV,BELLE,RIFLE].includes(kindOf(e.a))){
  stroke(-41*U,0,0,0,'#161729',4*U);stroke(-41*U,0,0,0,'#ffddb1',2*U);
  for(let dy of [-1,1]){stroke(0,0,-7*U,dy*4*U,'#f9fcf0',2.4*U);stroke(-29*U,0,-39*U,dy*5*U,color,3.3*U);}
 }else{
  for(let j=0;j<7;j++){ctx.globalAlpha=1-j/7;dot(-j*7*U,0,(8-j)*U,color)}
  ctx.globalAlpha=1;shine(0,0,25*U,color+'c6');dot(0,0,5*U,'#fffbea');
 }
 ctx.restore()
}
function burst(e,dt){
 let v=posOf(e.b,e.br,e.bp),h=bodyH,X=v.x,Y=v.y-h*.49;
 const crit=e.kind==='skill',hot=crit||e.kind==='collision'||e.kind==='fatigue';
 const omenHit=crit&&!!PATTERNS[e.a];
 const color=e.k==='heal'?'#76ffd2':e.k==='ward'?'#8df5ff':e.a===CANTOR?'#74fce7':hot?(isFoe(e.a)||e.a==null?'#ffad76':DB[e.a].color):'#fff4d7';
 if(dt<0||dt>7.6)return;
 if(e.k==='heal'||e.k==='ward'){
  ctx.save();ctx.globalAlpha=1-dt/7.6;shine(X,Y,h*.94,color+'8e');
  for(let i=0;i<7;i++){
   let x=X+Math.sin(i*5.75)*h*.41,y=Y+h*(.28-dt/10+Math.sin(i*7)*.24);
   rgb(x-5*U,y-U,10*U,2*U,color);rgb(x-U,y-5*U,2*U,10*U,color);
  }ctx.restore();
 }else if(dt<3.9){
  let p=dt/3.9;ctx.save();ctx.globalAlpha=1-p;
  if(crit&&e.a===3){
   for(let i=-3;i<=3;i++){
    let x=X+i*h*.116,y=v.y-h*(1.25-Math.abs(i)*.18)*Math.sin(p*2.6+.43);
    let grad=ctx.createLinearGradient(x,y,x,v.y);grad.addColorStop(0,'#985fff00');grad.addColorStop(.32,'#d99bffbd');grad.addColorStop(1,'#fff9ed');ctx.fillStyle=grad;ctx.fillRect(x,y,h*.12,v.y-y)
   }
  }else if(!omenHit&&(crit||[0,1,5,6,7,9].includes(kindOf(e.a)))){
   const q=!isFoe(e.b)?-1:1;
   ctx.translate(X,Y);ctx.scale(q,1);ctx.rotate(-.43+p*.58);
   for(let i=0;i<(e.a===5?2:1);i++){
    ctx.beginPath();ctx.moveTo(-h*.57,-h*.48);ctx.quadraticCurveTo(h*.43,-h*.46,h*.51,h*.46);ctx.quadraticCurveTo(h*.26,-h*.25,-h*.57,-h*.48);ctx.fillStyle=color;ctx.fill();
    ctx.beginPath();ctx.arc(-h*.2,h*.31,h*.71,-1.8,-.1);
    ctx.strokeStyle='#fffbe4';ctx.lineWidth=2.8*U;ctx.stroke();ctx.rotate(-1.5)
   }ctx.setTransform(scale,0,0,scale,0,0);
  }
  shine(X,Y,h*(hot?.66:.35),color+'ae');
  for(let i=0;i<(hot?16:8);i++){
   let a=i*5.113+e.b*.43,dx=Math.cos(a),dy=Math.sin(a),L=(.2+(i%6)*.14)*h*(p+.23);
   stroke(X+dx*L,Y+dy*L+18*p*p*U,X+dx*(L+8*U),Y+dy*(L+8*U)+18*p*p*U,i%3?color:'#fff9ed',(i%3+2)*U)
  }
  ctx.restore()
 }
}
function floats(events,tm,plan){
 
 for(const e of events){
  const dt=tm-e.t,back=!isFoe(e.b);
  if((e.k==='immune'||e.k==='combo')&&dt>=0&&dt<11){
   const pos=posOf(e.b,e.br,e.bp),sz=clamp(15*U,8.6,26),y=pos.y;
   ctx.save();ctx.globalAlpha=Math.min(1,(11-dt)/3);
   round(pos.x-sz*2.78,y-sz*.78,sz*5.56,sz*1.56,sz*.29,'#09232bf2','#79f1d3',Math.max(.75,U));
   title(pos.x,y,e.k==='combo'?'연격 +'+e.num:'이동 면역',sz,e.k==='combo'?TAGS[2].color:'#a6ffe3',0);ctx.restore();
  }
  if(e.k==='cast'&&!e.missed&&(!plan||e.ar!==0)&&dt>=-1&&dt<7){
   const a=posOf(e.a,e.ar,e.ap),p=clamp((dt+1)/8,0,1);
   ctx.save();ctx.globalAlpha=Math.min(1,(1-p)*3.4);
   const tx=a.x,ty=statusY(e.ar),fs=clamp(16*U,9,28);
   const label=e.skill||DB[e.a].skill;
   font(fs);let w=ctx.measureText(label).width+26*U;
   round(tx-w/2,ty-fs*.84,w,fs*1.64,3*U,'#090e20f2',DB[e.a].color,1);
   title(tx,ty,label,fs,DB[e.a].color,0);
   ctx.restore();
  }
  if(dt<0||dt>7.8||!['hit','heal','ward'].includes(e.k))continue;
  const pos=posOf(e.b,e.br,e.bp),p=dt/7.8;
  const extra=e.track||0;
  const x=pos.x+bodyH*([.32,-.34,.33,-.33][extra])*(back?-1:1);
  const y=pos.y-bodyH*(.49+.4*p-(extra>1?.285:0));
  const magic=e.kind==='skill'||e.kind==='collision'||e.kind==='echo'||e.kind==='trait';
  const clr=e.k==='heal'?'#74ffb3':e.k==='ward'||!e.num?'#8ae9ff':back?'#ffab8f':magic?'#ffdb64':'#fff7db';
  const val=e.k==='heal'?'+'+e.num:e.k==='ward'?'+'+e.num:e.num?''+e.num:'방어';
  ctx.globalAlpha=Math.min(1,(1-p)*2.9);
  title(x,y,val,clamp((magic?29:23)*U*(1+.22*Math.exp(-dt*1.5)),10,52),clr,Math.max(2,4.3*U),'#130e1a',900);
  ctx.globalAlpha=1;
 }
}
// The same cell order as the six deployment buttons: rear, middle, front, then the lower row.
function tileCenter(i){
 const r=i<3?0:1;
 return {x:xat(false,2-i%3,r),y:foot[r],r};
}
function drawOmen(plan,team,tm){
 const {id,source,cells}=plan,prep=mode==='prep',h=bodyH;
 const left=source.cast-Math.max(0,elapsed),urgent=!prep&&left<=15;
 const pulse=.5+.5*Math.sin(tm*(urgent?11:4.4));
 ctx.save();
 if(id===BRAZIER||id===LORD){
  const boss=team[LORD],bx=xat(true,boss.p,boss.r),by=foot[boss.r]-h*.68;
  if(id===BRAZIER){
   const x=xat(true,source.p,source.r),y=foot[source.r]-h*.64;
   const flow=k=>[mix(x,bx,k),mix(y,by,k)-Math.sin(PI*k)*h*.25];
   ctx.lineCap='round';
   for(const [lw,ink] of [[11,'#ff451635'],[4,'#f9632bca'],[1.55,'#ffdda3']]){
    ctx.beginPath();ctx.moveTo(x,y);
    for(let j=1;j<=22;j++)ctx.lineTo(...flow(j/22));
    ctx.strokeStyle=ink;ctx.lineWidth=Math.max(.8,U*lw);ctx.stroke()
   }
   for(let j=0;j<5;j++)diamond(...flow((tm*.4+j/5)%1),Math.max(1.2,4*U),'#fff4b6');
   shine(x,y,h*.91,'#ff5a197b');
   ctx.translate(bx,by);ctx.scale(.82,1);
   ctx.beginPath();ctx.arc(0,0,h*.73,0,2*PI);
   ctx.fillStyle='#ff83151a';ctx.fill();ctx.strokeStyle='#ffa34498';ctx.lineWidth=Math.max(1,2*U);ctx.stroke();
   for(let j=0;j<12;j++){
    const a=j*PI/6+tm*.17;
    diamond(Math.cos(a)*h*.73,Math.sin(a)*h*.73,h*.033,'#ffc96b');
   }
  }else{
   shine(bx,by,h*(1.25+pulse*.22),'#ff3100ae');
   for(let j=0;j<26;j++){
    const k=(tm*.64+j*.319)%1,px=bx+h*(.48+.15*Math.sin(j*7+k*3))*(j%2?-1:1);
    const py=by+h*(.67-k*1.29);
    diamond(px,py,h*.025*(1-k),j%3===2?'#fff390':'#ff6329');
   }
  }
  ctx.restore();ctx.save();
 }
 const marked=prep&&id===BRAZIER?[2,5]:cells;
 const color=id>=ABBESS?DB[id].color:id===CANTOR?'#54ffdc':id===BRAZIER&&prep?'#ffe28a':'#ff6140';
 const radius=Math.min(wcell*.45,h*.55);
 ctx.globalAlpha=prep?.94:urgent?.95:.39;
 if(id===AXEMAN||id===GENERAL||id===STAG&&cells.length===3){
  const first=tileCenter(3*source.r),last=tileCenter(3*source.r+2);
  const y=first.y+h*.044;
  stroke(first.x-radius,y,last.x+radius,y,'#fc4b2b69',h*.17);
  ctx.setLineDash([h*.059,h*.035]);stroke(first.x-radius,y,last.x+radius,y,'#ffb674',Math.max(1,1.5*U));ctx.setLineDash([]);
 }
 for(const i of marked){
  const {x,y}=tileCenter(i);
  const hgt=h*(urgent?.94:.63);
  const g=ctx.createLinearGradient(0,y-hgt,0,y);g.addColorStop(0,color+'00');g.addColorStop(1,color+'71');
  ctx.fillStyle=g;ctx.fillRect(x-radius*.86,y-hgt,radius*1.72,hgt);
  pad(x,y,radius,color,color+'4a',2.8);
  pad(x,y,radius*(1.06+pulse*.084),color+'cc',null,1.5,true);
  if(prep&&layout[i]===null)title(x,y,RANKS[2-i%3],clamp(14*U,9.1,22),'#fff5dc',Math.max(2.7,U*4),'#0b1023');
 }
 ctx.restore();
}
function drawLinks(plan){
 const {source,id,cells}=plan,h=bodyH;
 const prep=mode==='prep',urgent=!prep&&source.cast-elapsed<=15;
 if(!prep&&!urgent)return;
 ctx.save();
 if(id===ECLIPSE){
  const a=tileCenter(cells[0]),b=tileCenter(cells[1]);
  ctx.setLineDash([h*.068,h*.04]);
  stroke(a.x,a.y,b.x,b.y,'#edc6ffd9',Math.max(1.5,U*2));ctx.setLineDash([]);
 }
 if(id===CANTOR){
  for(const i of cells){
   if(i>=3)continue;
   const a=tileCenter(i),b=tileCenter(i+3);
   const x1=a.x+h*.38,y1=a.y-h*.44,x2=b.x+h*.40,y2=b.y-h*.55;
   stroke(x1,y1,x2,y2,'#04292deb',Math.max(3,6*U));
   stroke(x1,y1,x2,y2,'#45f3d8',Math.max(1.3,2.75*U));
   for(let j=0;j<=5;j++){
    const x=mix(x1,x2,j/5),y=mix(y1,y2,j/5);
    diamond(x,y,h*(j===0||j===5?.066:.038),'#135b60');diamond(x,y,h*(j===0||j===5?.046:.026),'#c7ffef')
   }
  }
 }else if(id!==BRAZIER||!prep){
  for(const i of cells){
   const {x,y}=tileCenter(i),r=h*.046,cy=y+h*.114;
   const px=x+h*.4;
   diamond(px,cy,r*1.55,'#580f0d');diamond(px,cy,r*1.12,'#ffd597');diamond(px,cy,r*.68,'#ff421a');
  }
 }
 ctx.restore();
}
function patternEffect(e,dt){
 const h=bodyH;
 if(e.k==='cast'&&e.skill){
  const id=e.a,ink=id>=ABBESS?DB[id].color:id===CANTOR?'#6ffff1':'#ff9447';
  if(dt>=-4.5&&dt<=6.5){
   const p=clamp(dt/6.5,0,1);
   ctx.save();ctx.globalAlpha=1-p;
   if((id===CANTOR||id===ABBESS||id===BELLS)&&dt>=0){
    const x=xat(true,e.ap,e.ar)-h*.37,y=foot[e.ar]-h*.49;
    for(let j=0;j<3;j++){
     ctx.beginPath();ctx.arc(x,y,h*(.21+p*1.7+j*.085),0,2*PI);
     ctx.strokeStyle=j===1?'#46caba99':'#ccfffcdd';ctx.lineWidth=Math.max(1,h*.021);ctx.stroke()
    }
   }
   for(const i of e.cells){
    const {x,y}=tileCenter(i),cy=y-h*.41;
    if(id===LORD&&dt<.35){
     const k=clamp(-dt/4.5,0,1),dir=i>=3?-1:1;
     const px=x+dir*k*h*1.12,py=cy-(1-(1-k)**1.42)*(cy+h*.14);
     ctx.save();ctx.translate(px,py);ctx.rotate(dir*.44);
     const trail=ctx.createLinearGradient(0,0,0,-h*.85);
     trail.addColorStop(0,'#ffb22c');trail.addColorStop(.35,'#fc3907e3');trail.addColorStop(1,'#ce190000');
     ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(-h*.11,0);ctx.lineTo(-h*.064,-h*.42);
     ctx.lineTo(0,-h*.93);ctx.lineTo(h*.064,-h*.46);ctx.lineTo(h*.11,0);ctx.closePath();ctx.fill();
     for(let j=0;j<11;j++){
      const fall=(k*3+j*.374)%1,dx=Math.cos(j*17)*h*.13;
      diamond(dx,-h*(.11+fall*.78),h*.026*(1-fall),j%2?'#ffdb4d':'#ff7934')
     }
     shine(0,0,h*.45,'#ff3402ff');dot(0,0,h*.122,'#ff710a');dot(0,0,h*.089,'#ffeb84');dot(0,h*.012,h*.053,'#fffcec');
     ctx.restore()
    }
    if(dt<0)continue;
    if(id===AXEMAN||id===KAISER||id===GENERAL){
     ctx.beginPath();ctx.moveTo(x-h*.37,y);ctx.lineTo(x+h*.37,y-h*1.16);
     ctx.lineTo(x-h*(.21+p*.2),y-h*.18);ctx.closePath();ctx.fillStyle='#ffb735de';ctx.fill();
     stroke(x-h*.36,y,x+h*.37,y-h*1.14,'#fff3b4',h*.021);
    }
    if(id===BRAZIER||id===LORD||id===ENGINE){
     for(let j=0;j<7;j++){
      const dx=h*(j-3)*.081,Ht=h*(.24+Math.cos(j*7+1)*.19+.61*(1-Math.abs(j-3)/4));
      const top=y-Ht*(.72+p);
      const g=ctx.createLinearGradient(0,top,0,y);
      g.addColorStop(0,'#ff481100');g.addColorStop(.66,'#ff531cce');g.addColorStop(1,'#ffeb77');
      ctx.fillStyle=g;ctx.fillRect(x+dx,top,h*.084,y-top)
     }
    }
    if(id===CODEX||id===SPIDER){
     for(let j=0;j<6;j++){
      const a=j*PI/3+p,r=h*(.53-.21*p);
      stroke(x,cy,x+Math.cos(a)*r,cy+Math.sin(a)*r,ink,Math.max(1,h*.015));
      ctx.beginPath();ctx.arc(x,cy,r*(.32+j*.12),0,2*PI);
      ctx.strokeStyle=ink+'b4';ctx.lineWidth=Math.max(.8,h*.009);ctx.stroke()
     }
    }
    if(id===STAG)for(let j=0;j<5;j++)stroke(x+h*.6,cy+j*h*.05,x-h*p,cy+j*h*.05-h*.1,ink,h*.021);
    if(id===THORN){
     for(let j=-2;j<=2;j++){
      const px=x+j*h*.18,top=y-h*(.96-.22*Math.abs(j))*(.5+p);
      ctx.beginPath();ctx.moveTo(px-h*.075,y);ctx.lineTo(px+h*.042,y);ctx.lineTo(px-j*h*.075,top);
      ctx.closePath();ctx.fillStyle='#204c38';ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=Math.max(1,h*.016);ctx.stroke()
     }
    }else if(id===ECLIPSE){
     const radius=h*(.13+p*.26);
     shine(x,cy,radius*2.1,'#ce65ffee');dot(x,cy,radius,ink);dot(x,cy,radius*.88,'#110c27');
     stroke(x,cy-h*.68,x,cy+h*.58,'#fffadb',Math.max(1,h*.018));
     for(let i=0;i<10;i++)diamond(x+Math.cos(i*.628)*radius*1.29,cy+Math.sin(i*.628)*radius*1.29,h*.034,'#ffcf76');
    }
    pad(x,y,h*(.16+p*.61),ink,null,3);
    if(id===CANTOR){ctx.beginPath();ctx.arc(x,cy,h*(.04+p*.51),0,2*PI);ctx.lineWidth=Math.max(1,h*.03);ctx.strokeStyle=ink;ctx.stroke()}
   }
   ctx.restore();
  }
 }
 if(dt<0||dt>=14)return;
 if(['shatter','evaded','echo','totality'].includes(e.k)){
  const txt=e.k==='shatter'?'화로 파괴 · 군주 기절':e.k==='totality'?'개기일식 · 낙인 주기 단축':
   e.k==='evaded'?'회피 성공 · '+DB[e.a].name+' 기절':'반사 성공 · '+DB[e.a].name+' 피해 '+e.num;
  const sz=clamp(18*U,9.5,33),y=H*.17;
  ctx.save();ctx.globalAlpha=Math.min(1,(14-dt)/4);
  font(sz);const w=ctx.measureText(txt).width+sz*2;
  round(W/2-w*.5,y-sz*.88,w,sz*1.76,sz*.25,'#061c24f2','#96ffe3',1);
  title(W*.5,y,txt,sz,'#a6ffe2',0);
  if(e.k==='shatter'&&dt<9){
   const p=dt/9,fire=posOf(e.b,e.br,e.bp);
   ctx.globalAlpha=1-p;
   shine(fire.x,fire.y-.48*h,h*(.12+1.3*p),'#ffd450fb');
   for(let j=0;j<22;j++){
    const a=j*2.4;
    diamond(fire.x+Math.cos(a)*p*h*.95,fire.y-h*(.46+Math.sin(a)*p*.82-p*p*.49),h*.04,'#fff4aa')
   }
  }
  ctx.restore()
 }
}

function drawScene(time){
 if(mode==='menu')return;
 if(!W||!art.idle)return;
 if(mode==='map'){drawRoad(time);return}
 const combat=mode!=='prep';
 const team=combat?shown:preview;
 const plan=intentFor(team);
 const near=combat?run.events.filter(e=>e.t>=elapsed-14&&e.t<=elapsed+6):[];
 ctx.drawImage(base,0,0,W,H);details(time);
 for(let r=0;r<=1;r++)for(let side=0;side<2;side++)for(let p=2;p>=0;p--){
  const u=team.find(s=>alive(s)&&Number(isFoe(s.id))===side&&s.r===r&&s.p===p);
  ground(side,p,r,u);
 }
 if(plan)drawOmen(plan,team,time);
 for(let r=0;r<2;r++)for(let u of team)if(u?.r===r)drawUnit(u,near,time,plan);
 if(plan)drawLinks(plan);
 const traitCounts=combat?run.syn:synergies(layout,traitSource());
 if(traitCounts.some(n=>n>=TRAIT_MAX))drawTraitFx(near,traitCounts,combat?elapsed:-8,time,combat);
 if(!combat)return;
 for(const e of near){
  let dt=elapsed-e.t;
  if(e.k==='cast'&&kindOf(e.a)===6)chain(e,dt);
  if(e.skill||['shatter','evaded','echo','totality'].includes(e.k))patternEffect(e,dt);
  if(e.k==='cast'&&e.a===9&&dt>-.5&&dt<5){const c=posOf(e.a,e.ar,e.ap);ctx.save();ctx.globalAlpha=(5-dt)/5.5;pad(c.x,c.y,bodyH*(.5+dt*.32),'#ff993d','#ff552619',3);ctx.restore()}
  if(e.k==='attack')shot(e,dt);
  if(['hit','ward','heal'].includes(e.k))burst(e,dt);
 }
 floats(near,elapsed,plan);
 if(elapsed>449){
  const a=.12+.04*Math.sin(time*4);
  rgb(0,0,W,H,'rgba(168,31,10,'+a+')');
 }
 if(freeze&&!overlayName&&mode==='fight'){
  rgb(0,0,W,H,'#090f243f');
  const fs=Math.max(12,23*U);
  round(W*.5-fs*3,H*.5-fs,fs*6,fs*2,6*U,'#080e20e6','#b99b62');
  title(W*.5,H*.5,'일시정지',fs,'#ffdd9d',0);
 }
}
