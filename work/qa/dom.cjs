const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=f=>fs.readFileSync('work/game/'+f,'utf8');
const ui=src('ui.js');
GlobalFonts.registerFromPath('C:/Windows/Fonts/malgunbd.ttf','Malgun Gothic');

global.Path2D=require('@napi-rs/canvas').Path2D;
const {JSDOM,VirtualConsole}=require('jsdom');
const source=['logic','expedition','icons','art','route','menu','traits'].map(f=>src(f+'.js')).join('\n')+'\n'+ui.split('async function boot()')[0];
async function assets(){const A={};const built=fs.readFileSync('outputs/잿빛_원정대.html','utf8');const data=JSON.parse(built.match(/const FILES=(\{[^\n]+\});/)[1]);
for(let a of Object.keys(data)){
 const decoded=await require('sharp')(Buffer.from(data[a].split(',')[1],'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const picture=createCanvas(decoded.info.width,decoded.info.height);
 const g=picture.getContext('2d'),im=g.createImageData(picture.width,picture.height);
 im.data.set(decoded.data);g.putImageData(im,0,0);A[a]=picture;
}



 return A
}
function dom(images,stored={}){
 const [fieldBounds,mapHero]=JSON.parse(fs.readFileSync('work/qa/measured.json'));
 let w=fieldBounds.width,h=fieldBounds.height;
 const mock=src('shell.html').split('<script>')[0].replace('%%STYLE%%',src('ui.css')+'\n'+src('route.css')+'\n'+src('menu.css')+'\n'+src('traits.css'))+'</body></html>';
 const vc=new VirtualConsole(),errs=[];vc.on('jsdomError',e=>errs.push(e.detail||e));
 const {window}=new JSDOM(mock,{url:'https://unit.test.invalid',pretendToBeVisual:true,virtualConsole:vc}),{document,localStorage}=window;
 Object.entries(stored).forEach(([k,v])=>localStorage.setItem(k,v));
 const sel=s=>document.querySelector(s);
 const C=window.HTMLCanvasElement.prototype,weak=new WeakMap(),create=document.createElement.bind(document);
 document.createElement=tag=>tag==='canvas'?createCanvas(1,1):create(tag);
 const pixels=c=>{if(!weak.has(c))weak.set(c,createCanvas(c.width||1,c.height||1));return weak.get(c)};
 C.getContext=function(){return pixels(this).getContext('2d')};
 for(let k of ['width','height']){
   const d=Object.getOwnPropertyDescriptor(C,k);
   Object.defineProperty(C,k,{get:d.get,set(v){d.set.call(this,v);if(weak.has(this))weak.get(this)[k]=v}});
 }
 C.getBoundingClientRect=function(){if(this.closest('.members'))return {...mapHero,top:mapHero.y,left:mapHero.x};
 const board=this.id==='board',hero=this.closest('#cards .hero');return {x:0,y:0,left:0,top:0,width:board?w:hero?138:72,height:board?h:hero?(hero.matches('.owned,.live')?80:99):72}};
 const runner=Function('document','window','localStorage','requestAnimationFrame','navigator','setTimeout','clearTimeout','getComputedStyle','pixels',source.replace('drawImage(board,','drawImage(pixels(board),')+`
 return {init(A){Object.assign(art,A);cacheSprites();bind();rescale();startJourney();drawScene(0);$('splash').hidden=true},
 visual(){rescale();drawScene(.4)},test(t){elapsed=t;loop(0)},finish(){elapsed=run.tick+12;loop(0)},
 state:()=>({mode,story,journey,book,road,starter,token,overlayName,seed,run,freeze,rate,layout,selection,bagOwner,bagPage,bagIndex,saveProblem}),drawScene,showMap,selectedRoom,storeQuest,canTravel};
 `)(document,window,localStorage,()=>{},window.navigator,()=>0,()=>{},window.getComputedStyle,pixels);
 runner.init(images);
 // Active-run fixtures follow the same Continue action a player takes on reload.
 if(!sel('#continueRun').hidden)click('#continueRun');
 function check(){if(errs.length)throw errs[0]}
 function click(s){let el=typeof s==='string'?sel(s):s; assert.ok(el&&!el.closest('[hidden],[inert]')&&!el.disabled,'invalid button '+(typeof s==='string'?s:el?.outerHTML.slice(0,72)));el.click();check()}
 function exportPanel(id,W=w,H=h){
  w=W;h=H;runner.visual();check();
  const template=document.documentElement.cloneNode(true),items=[...template.querySelectorAll('canvas')];template.querySelector('#splash').remove();
  document.querySelectorAll('canvas').forEach((el,index)=>{let im=create('img');[...el.attributes].forEach(a=>{if(!['width','height'].includes(a.name))im.setAttribute(a.name,a.value)});im.src=pixels(el).toDataURL();items[index].replaceWith(im)});
  template.querySelector('style').textContent=template.querySelector('style').textContent.replace(/canvas/g,'img');
  const output='<!DOCTYPE html>'+template.outerHTML;
  if(output.includes('<script'))throw Error('not a static component');
  fs.writeFileSync('work/qa/mock-'+id+'.htm',output);
 }
 return {runner,window,document,sel,click,exportPanel,state:runner.state,save:()=>({...localStorage})};
}
module.exports={dom,assets}
