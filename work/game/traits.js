// Shared hero labels, team counts and the in-run reference panel.
const traitSource=()=>story&&mode!=='menu'?journey:null;
const heroTraits=id=>heroTags(id,traitSource()).map(i=>TAGS[i].name).join(' · ');
function gradeLabel(id){
 const g=heroGrade(id);
 return '<span class="heroGrade" style="--grade:'+g.color+'" title="기본 시너지 '+g.traits+'개">'+g.name+'</span>';
}
function emblemOwners(i){
 const q=traitSource();
 return q?roster(q).filter(h=>!DB[h.id].tags.includes(i)&&equippedTags(h).includes(i)).map(h=>DB[h.id]):[];
}
function traitNames(id,previewRecruit=false){
 const source=traitSource(),counts=previewRecruit?synergies(journey.layout,journey):null;
 const tags=heroTags(id,source);
 return '<span class="traitNames'+(tags.length>4?' many':'')+'" title="'+heroTraits(id)+'">'+tags.map(i=>{
  const t=TAGS[i],next=counts&&!journey.party[id]?counts[i]+1:0;
  const bonus=TRAIT_STEPS.includes(next),extra=!DB[id].tags.includes(i);
  return '<span style="--ink:'+t.color+'" class="traitName'+(bonus?' improves':'')+(extra?' added':'')+'" title="'+t.name+(extra?' 문장':'')+(bonus?' · 출전 시 '+next+'명':'')+'">'+svg(t.key)+'<span>'+(extra?'+':'')+t.name+'</span>'+(bonus?'<i>↑'+next+'</i>':'')+'</span>';
 }).join('')+'</span>';
}
const teamForTraits=()=>mode==='menu'?[]:mode==='map'?journey.layout:layout;
const traitLevel=(n,t)=>n>=t.level?t.ultimate:n>0?'다음 단계까지 '+(TRAIT_STEPS.find(k=>k>n)-n)+'명':'미활성';
function pips(n){
 return '<span class="traitPips" aria-hidden="true">'+Array.from({length:TRAIT_MAX},(_,i)=>i+1).map(k=>'<i class="'+(n>=k?'lit':'')+'"></i>').join('')+'</span>'
}
let returnTraits='',focusTrait=0,inspectedHero=null;
function traitPanel(id=-1,hero=null){
 const field=teamForTraits(),counts=synergies(field,traitSource());
 if(overlayName!=='traits')returnTraits=overlayName;
 const box=$('dialog');
 const index=id<0?counts.indexOf(Math.max(...counts)):id;
 focusTrait=index;inspectedHero=hero;
 const t=TAGS[index],n=counts[index]||0;
 const list=TAGS.map((x,i)=>'<button class="traitTab" style="--ink:'+x.color+'" data-action="trait" data-val="'+i+'" aria-pressed="'+(i===index)+'">'+
  svg(x.key)+'<span>'+x.name+pips(counts[i])+'</span><b>'+counts[i]+'</b></button>').join('');
 const steps=t.steps.map((line,i)=>{
  const need=TRAIT_STEPS[i],on=n>=need;
  return '<div class="traitStep '+(on?'reached':'')+'"><b>'+need+'명</b><span>'+line+'</span>'+(on?svg('check'):'')+'</div>';
 }).join('');
 const people=traitMembers[index].map(d=>{
  const own=mode==='menu'?book.heroes.includes(d.id):!story||!!journey?.party[d.id],on=field.includes(d.id);
  const state=mode==='menu'?(own?'해금':'미해금'):on?'출전':own?(story?'대기':'미출전'):'미영입';
  return '<button data-action="traitHero" data-val="'+d.id+'" class="traitPerson '+(on?'active':own?'':'missing')+'" aria-pressed="'+(hero===d.id)+'">'+gradeLabel(d.id)+portraitHTML(d.id)+'<b>'+d.name+'</b><small>'+state+'</small></button>';
 }).join('');
 const extra=emblemOwners(index);
 const wearers=extra.length?'<div class="traitWearers">문장 착용　'+extra.map(a=>actionBtn('traitHero',a.name+' · '+(field.includes(a.id)?'출전':'대기'),'wearer',a.id)).join('')+'</div>':'';
 const d=DB[hero];
 const detail=d?'<div class="unitFacts">'+gradeLabel(d.id)+'<b>'+d.name+' · '+d.role+'</b>'+traitNames(d.id)+'<span>'+d.skill+' · '+d.desc+'</span></div>':
  '<div class="unitFacts">영웅을 누르면 다른 시너지와 스킬도 볼 수 있습니다.</div>';
 const info='<section class="traitInfo" style="--ink:'+t.color+'"><div class="traitHead">'+svg(t.key)+'<b>'+t.name+'</b><span>'+n+'명 출전</span><em>'+traitLevel(n,t)+'</em></div>'+
  '<div class="traitSteps">'+steps+'</div><div class="traitPeople">'+people+'</div>'+wearers+detail+'</section>';
 const body='<div class="traitGrid"><div class="traitTabs">'+list+'</div>'+info+'</div>';
 panel('traits','출전 영웅만 집계 · '+TRAIT_STEPS.join(' / ')+'명','시너지',body,btnBack('돌아가기'));
 const button=box.querySelector('[data-action="'+(hero!=null?'traitHero':'trait')+'"][data-val="'+(hero??index)+'"]');
 if(button?.matches(':focus-visible'))button.focus({preventScroll:true});
}
function backFromTraits(){
 const prior=returnTraits;returnTraits='';
 if(prior==='shop')merchant();
 else if(prior==='supply')supplies();
 else if(prior==='reward')rewards();
 else if(prior==='emblems')chooseEmblem();
 else if(prior==='codex')collectionPanel();
 else if(prior==='setup')openSetup(true);
 else closeDialog();
}
function refreshTraits(){
 const counts=synergies(layout,traitSource());
 const enabled=counts.filter(n=>n>=2).length;
 $('synHint').textContent='활성 '+enabled+' · 상세 보기';
 for(const t of TAGS){
  const i=t.id,b=$('tag'+i),n=counts[i];
  b.style.setProperty('--ink',t.color);
  b.classList.toggle('on',n>=2);b.classList.toggle('complete',n>=t.level);
  b.setAttribute('aria-label',t.name+' '+n+'명 · '+traitLevel(n,t)+' · '+t.desc);
  b.querySelector('.tagLabel').innerHTML=t.name+'<strong>'+n+'</strong>'+pips(n);
 }
}
function paintTraitTip(i){
 const t=TAGS[i],n=synergies(layout,traitSource())[i],tip=$('popover');
 tip.style.setProperty('--ink',t.color);
 const related=traitMembers[i].concat(emblemOwners(i));
 const members=related.map(d=>'<b class="'+(layout.includes(d.id)?'active':'')+'">'+d.name+'</b>').join(' · ');
 tip.innerHTML='<strong>'+t.name+' '+n+'명　'+traitLevel(n,t)+'</strong><div class="tipPeople">'+members+'</div>'+
  t.steps.map((s,k)=>'<div class="tipStep '+(n>=TRAIT_STEPS[k]?'active':'')+'"><b>'+TRAIT_STEPS[k]+'</b><span>'+s+'</span></div>').join('');
 for(const d of related){
  const b=$('hero'+d.id);
  b.classList.add('traitMatch');b.style.setProperty('--match',t.color)
 }
}
function scoutFoes(){
 if(mode!=='prep'||overlayName)return;
 const units=preview.filter(u=>u&&isFoe(u.id));
 const intro={6:'전투 시작 시 맞은편 행 맨 뒤의 영웅을 한 칸 당깁니다.',7:'세 번째 기본 공격마다 대상을 뒤로 밀어냅니다.',8:'6초마다 후방의 영웅을 저격합니다.',[AXEMAN]:'맞은편 행 전체를 공격합니다. 그 행을 비우면 집행관이 기절합니다.',[CANTOR]:'같은 열의 두 영웅을 공격합니다. 대상이 없으면 반사됩니다.',[BRAZIER]:'군주가 받는 피해를 75% 줄입니다. 화로를 파괴하면 군주가 기절합니다.'};
 const body=units.map(u=>{
  const d=DB[u.id],hint=d.desc||intro[kindOf(d.id)]||(u.id===ECLIPSE?FINAL_GATE:chapterInfo(journey)).tip;
  return '<div class="enemyRow" style="--ink:'+d.color+'"><canvas data-enemy="'+u.id+'" width="180" height="180"></canvas><div><b>'+d.name+'</b>　'+(u.r?'하단':'상단')+' '+RANKS[u.p]+' · 체력 '+u.hp+' · 공격 '+u.power+
   '<strong>'+(u.id===LORD?'낙성 심판':d.skill)+'</strong><span>'+hint+'</span></div></div>';
 }).join('');
 panel('intel',story?chapterLabel(journey):'연습전','적 정보',body,btnBack('배치로 돌아가기'));
 for(const c of $('dialog').querySelectorAll('canvas[data-enemy]')){
  const img=sprites[kindOf(+c.dataset.enemy)][0];
  picture(c.getContext('2d'),img,90,174,Math.min(168,170*img.height/img.width));
 }
}
let pendingRecruit=null;
function recruitChoice(id,k=null){
 const q=journey,d=DB[id];
 if(!needsSwap(q,id))return false;
 pendingRecruit={id,k};
 const deck=roster(q).sort((a,b)=>Number(q.layout.includes(a.id))-Number(q.layout.includes(b.id))).map(h=>{
  const a=DB[h.id];
  return '<button class="replaceCard" data-action="replaceHero" data-val="'+h.id+'">'+portraitHTML(h.id)+
   '<div><b>'+a.name+'</b> <small>Lv.'+h.level+' · '+(q.layout.includes(h.id)?'출전':'대기')+'</small>'+traitNames(h.id)+'</div></button>';
 }).join('');
 panel('swapHire','대기석 3 / 3 · '+heroTraits(id),d.name+' 영입을 위해 떠날 영웅 선택',
  '<p class="panelNote">선택한 영웅은 원정대를 떠나고 장비는 가방으로 돌아옵니다. 영웅의 성장 기록은 사라집니다.</p><div class="hireGrid">'+deck+'</div>',btnBack('취소'));
 return true;
}
function completeRecruit(replace){
 if(overlayName!=='swapHire'||!pendingRecruit)return;
 const {id,k}=pendingRecruit,q=journey;
 const ok=k===null?rewardPick(q,id,book,'hero',replace):purchase(q,k,book,replace);
 if(ok){pendingRecruit=null;clickSfx(true);storeQuest();showMap()}
}

// Summons live outside the six deployable cells. Time comes from the simulation, including during pause.
const techniqueCrops=[[0,60,511,372],[515,55,505,390],[1032,15,500,453],[10,515,491,477],[519,511,493,500],[1026,524,506,479]];
function effectSprite(id,x,y,h,alpha=1,angle=0){
 const [sx,sy,w,b]=id===-1?[1087,747,361,314]:techniqueCrops[id];
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=alpha;
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(id===-1?art.company:art.techniques,sx,sy,w,b,-h*w/b*.5,-h*.5,h*w/b,h);
 ctx.restore()
}
function drawTraitFx(near,counts,t,tm,combat){
 const h=bodyH,shots=near.filter(e=>e.k==='trait');
 const tx=W*.061,ty=foot[0]-.32*h,dx=W*.48,dy=foot[0]-h*.68+Math.sin(tm*3)*h*.036;
 if(counts[0]>=TRAIT_MAX){
  const e=shots.find(e=>e.tag===0&&e.t-t>=0&&e.t-t<=5);
  const recoil=e?Math.sin((e.t-t)*PI/5)*.07:0;
  ctx.save();
  pad(tx,foot[0],h*.36,'#f5c55d','#3f2813a8',1.6);
  shine(tx,ty,h*.52,'#feac355e');
  effectSprite(-1,tx-h*recoil,ty,h*.66);
  ctx.restore()
 }
 if(counts[7]>=TRAIT_MAX){
  shine(dx,dy,h*.43,'#53efff61');effectSprite(1,dx,dy,h*.51);
  dot(dx+.11*h,dy,h*(.031+.008*Math.sin(tm*12)),'#c3ffff');
 }
 if(!combat)return;
 for(const e of shots){
  const {tag,seq}=e,dt=t-e.t;
  if(dt<-6||dt>12)continue;
  const {x,y:baseY}=posOf(e.b,e.br,e.bp),y=baseY-h*.57,ink=TAGS[tag].color;
  const fly=clamp((dt+6)/6,0,1),p=clamp(dt/7,0,1),sign=seq%2?-1:1;
  ctx.save();
  if(tag===0&&dt<=.7){
   const x1=mix(tx+.2*h,x,fly),y1=mix(ty,y,fly)-h*.26*Math.sin(fly*PI);
   const x0=mix(tx+.2*h,x,Math.max(0,fly-.21)),y0=mix(ty,y,Math.max(0,fly-.21))-h*.26*Math.sin(Math.max(0,fly-.21)*PI);
   stroke(x0,y0,x1,y1,'#ff8f38aa',h*.083);stroke(x0,y0,x1,y1,'#fff3a1',h*.028);
   shine(x1,y1,h*.24,'#ffb529ee');diamond(x1,y1,h*.068,'#fffbe3')
  }else if(tag===1&&dt<=.9){
   const gap=(seq-2)*h*.155;
   effectSprite(5,x+gap-h*(1-fly)*1.29,y-h*(1-fly)*1.6,h*.62,Math.min(1,fly*3),.16);
  }else if(tag===2&&dt>=-1.6&&dt<4){
   const k=(dt+1.6)/5.6,cx=x+sign*(k-.5)*h*1.71,cy=y-(k-.5)*h*1.42;
   ctx.globalAlpha=Math.sin(PI*k);
   stroke(x-sign*h*.7,y+h*.64,cx,cy,'#ff472e9a',h*.15);
   stroke(x-sign*h*.7,y+h*.64,cx,cy,'#fff6a4',h*.037);
   effectSprite(4,cx,cy,h*.86,1,sign===1?0:-PI*.5);
  }else if(tag===3){
   if(dt<=.4){
    const vx=x-h*(1-fly)*1.76,vy=y-h*(1-fly)*2.45;
    shine(vx,vy,h*1.08,'#bb4bffae');effectSprite(2,vx-h*.26,vy-h*.25,h*1.35)
   }else{
    ctx.globalAlpha=1-p;
    pad(x,baseY,h*(.25+p*1.29),ink,'#8e3bff44',4);
    shine(x,y,h*(.52+1.26*p),'#d788ffed');
    for(let i=0;i<11;i++)diamond(x+Math.cos(i*4.8)*h*p,y+Math.sin(i*4.8)*h*p*1.32,h*.062,'#f6d9ff')
   }
  }else if(tag===4&&e.lead&&dt<4){
   const k=(dt+6)/10,x0=mix(W*.26,x+(x-W*.26)*2/3,k);
   const y0=y-Math.sin(k*PI)*h*.36+h*.2;
   shine(x0,y0,h*.87,'#ff903e88');effectSprite(0,x0,y0,h,clamp((4-dt)/3,0,1));
  }else if(tag===5&&dt<4){
   ctx.globalAlpha=dt>0?1-dt/4:1;
   const r=h*(.32+.42*(1-fly));
   ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.strokeStyle=ink;ctx.lineWidth=Math.max(1,h*.02);ctx.stroke();
   stroke(x-r*1.3,y,x+r*1.3,y,ink,h*.013);stroke(x,y-r*1.3,x,y+r*1.3,ink,h*.013);
   if(dt>=0){stroke(W*.11,foot[1]-h*.65,x,y,'#ff7c427d',h*.124);stroke(W*.11,foot[1]-h*.65,x,y,'#fffca4',h*.032)}
  }else if(tag===6){
   const v=clamp((dt+2)/3,0,1);
   pad(x,baseY,h*.6,ink,'#67e8ff68',2);
   if(dt>=-2)effectSprite(3,x,baseY-h*.52*v,h*1.14*v,.85*clamp((12-dt)/4,0,1));
  }else if(tag===7&&dt<=.8){
   const px=mix(dx,x,fly),py=mix(dy,y,fly)-h*Math.sin(fly*PI)*(.58+seq*.13);
   ctx.translate(px,py);ctx.rotate(Math.atan2(y-dy-h*PI*Math.cos(fly*PI)*(.58+seq*.13),x-dx));
   stroke(-h*.4,0,0,0,'#60e2f1aa',h*.045);stroke(-h*.13,0,h*.04,0,'#f0faff',h*.065);
   diamond(h*.07,0,h*.044,'#ff8861')
  }
  if(dt>=0&&dt<4){
   ctx.globalAlpha=1-dt/4;shine(x,y,h*.85,ink+'cb');
   for(let j=0;j<8;j++){
    const a=j*PI/4+seq*.26,r=h*(.12+dt*.16);
    stroke(x+r*Math.cos(a),y+r*Math.sin(a),x+(r+h*.15)*Math.cos(a),y+(r+h*.15)*Math.sin(a),ink,h*.02)
   }
  }
  ctx.restore()
 }
 const titles=shots.filter(e=>e.lead&&t-e.t>=-4&&t-e.t<9);
 titles.forEach((e,i)=>{
  const tag=TAGS[e.tag],dt=t-e.t,sz=clamp(17*U,9,29),x=W*.5,y=H*.905-i*sz*1.93;
  const txt=tag.name+' '+tag.level+'   ◆   '+tag.ultimate;
  ctx.save();ctx.globalAlpha=clamp(Math.min((dt+4)/2,(9-dt)/3),0,1);
  font(sz);const w=ctx.measureText(txt).width+sz*2.48;
  round(x-w*.5,y-sz*.87,w,sz*1.74,sz*.18,'#0c101bf2',tag.color,1.1);
  diamond(x-w*.5,y,sz*.26,tag.color);diamond(x+w*.5,y,sz*.26,tag.color);
  title(x,y,txt,sz,tag.color,0);ctx.restore()
 })
}
