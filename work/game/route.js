
// The map, inventory and shop are different views of one first-chapter run.
let story=true,journey=null,book=freshBook(),road=null,starter=0,token=0,focusNode=-1;
let bagOwner=0,bagPage='gear',bagIndex=-1,saveProblem=false,roadDirty=true;
let roadBase=null;
const chapterKey='ashenvanguard.chapter1.1',bookKey='ashenvanguard.book.1';
const selectedRoom=()=>road.nodes[journey?.path.at(-1)??0];
const canTravel=n=>journey?.phase==='map'&&selectedRoom().next.includes(n.id);
function storeQuest(){
 try{
  localStorage.setItem(bookKey,JSON.stringify(book));
  if(journey)localStorage.setItem(chapterKey,JSON.stringify(journey));
  else localStorage.removeItem(chapterKey);
 }catch{if(!saveProblem){saveProblem=true;notice('이 환경에서는 이번 창에서만 진행 상황을 유지합니다.')}}
}
function readQuest(){
 try{
  const b=JSON.parse(localStorage.getItem(bookKey));
  if(b?.heroes?.includes(0)&&b.items?.includes(0))book=b;
  const q=JSON.parse(localStorage.getItem(chapterKey));
  if(q?.path?.[0]===0&&Array.isArray(q.layout)&&q.layout.length===6&&Number.isInteger(q.seed)){
   q.chapter??=1;q.history??=[];
   if(!CHAPTERS[q.chapter-1])return;
   // Old versions saved the first chapter as a completed run. Its rewards are already claimed.
   if(q.phase==='clear'&&!q.room?.final&&q.room?.kind==='boss')q.phase='passage';
   if(q.phase==='battle'&&!q.rolling&&!q.room.final){
    const oldLeader=['boss','elite'].includes(q.room.kind)&&!q.room.monsters.some(u=>u.id>=AXEMAN);
    const oldGuard=q.chapter>1&&q.room.monsters.some(u=>u.id<ABBESS);
    if(oldLeader||oldGuard){
     const node=roadMap(q.seed,q.chapter).nodes[q.room.id];
     if(node)q.room={...node,monsters:makeEncounter(q,node)};
    }
   }
   journey=q;seed=q.seed;starter=q.lead;token=q.item;
  }
 }catch{}
}
function portraitHTML(id,cls=''){return '<canvas class="portrait '+cls+'" data-id="'+id+'" style="--clr:'+DB[id].color+'"></canvas>'}
function paintPortraits(el){el.querySelectorAll('canvas.portrait').forEach(n=>portrait(n,+n.dataset.id))}
const metal=(s)=>'<span class="money">'+svg('coin')+s+'</span>';
const itemIcon=d=>'<span class="sigil" style="--tone:'+d.color+'">'+svg(d.icon)+'</span>';
const xpTag=h=>'<span class="levels">Lv.'+h.level+'<i class="miniXP">'+'<em></em>'.repeat(h.xp)+'<em class="off"></em>'.repeat(3-h.xp)+'</i></span>';
const itemCopy=d=>itemIcon(d)+'<span class="caption"><b>'+d.name+'</b><small>'+d.text+'</small></span>';
const train=()=>!story;
const nextPaths=()=>journey?.phase==='map'?selectedRoom().next:[];
const scoreLevel=q=>'<span class="partyLevel" title="원정대 레벨 · 레벨당 출전 한도 1명 증가">Lv.'+q.lvl+
 (q.lvl===6?' <small>최대</small>':'<small aria-label="원정대 경험치 '+q.xp+' / '+BORDER[q.lvl]+'">'+q.xp+'/'+BORDER[q.lvl]+'</small>')+'</span>';
const xpPrice=q=>q.lvl===6?'최대 레벨':'경험치 +1 '+metal(XP_PRICE);
function describeXP(button,q){
 const short=q.gold<XP_PRICE;
 button.disabled=q.lvl===6||short;
 button.title=q.lvl===6?'최대 출전 인원입니다':(short?'금화 '+(XP_PRICE-q.gold)+'개 부족 · ':'')+'원정대 경험치 +1 · 레벨이 오르면 출전 한도 +1명';
 button.setAttribute('aria-label',q.lvl===6?'최대 레벨':'원정대 경험치 1 구매 · 금화 '+XP_PRICE+'개'+(short?' · 금화 부족':''));
}
const capName=n=>n.final?'최종 보스전':n.floor===8?'보스전':n.floor+'층 · '+TYPES[n.kind][0];
const floorName=()=>journey?.path.length===8?'보스전':journey?journey.path.length+'층':'출발';
function roadRadius(n){
 const r=Math.min(W*.022,H*.053);
 return Math.max(Math.min(W*.034,H*.0615,14),r)*(n.kind==='boss'?1.45:n.kind==='camp'?1.07:1);
}
function nodePoint(n){
 const rows=road.rows[n.floor].length,small=clamp((288-H)/88,0,1);
 const y=rows===3?23+22.5*n.ix:rows===2?34+30*n.ix:n.y;
 return {x:W*n.x/100,y:H*(n.y+(y-n.y)*small)/100}
}
function paintSymbol(name,x,y,size,col,weight=1.85){
 ctx.save();ctx.translate(x-size/2,y-size/2);ctx.scale(size/24,size/24);
 ctx.lineWidth=weight;ctx.strokeStyle=col;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(new Path2D(paths[name]));ctx.restore();
}
function mapBase(){
 ctx.clearRect(0,0,W,H);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const zone=chapterOf(journey);
 if(zone<3)ctx.drawImage(zone===1?art.valley:art.night,0,0,W,H);
 else drawRealm(ctx,zone,W,H);
 const shade=ctx.createLinearGradient(0,0,0,H);
 for(const [f,col] of [[0,'#060c19ce'],[.17,'#060d195a'],[.42,'#050b163c'],[.76,'#040b1670'],[.98,'#040811f3']])shade.addColorStop(f,col);
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 const step=journey?.path.length-1||0;
 const fsz=clamp(15*U,9,28);
 const fy=Math.max(fsz*1.4,.083*H);
 for(let f=1;f<=8;f++){
  const x=W*(.058+.1098*f),hot=step+1===f&&!!journey;
  const ink=f<=step?'#88dfcf':hot?'#ffdd8b':'#e2dccb';
  title(x,fy,f===8?'보스':f+'층',fsz,ink,Math.max(2,3*U),'#0d1220d0');
  if(hot){diamond(x-fsz*1.78,fy,fsz*.23,ink);diamond(x+fsz*1.78,fy,fsz*.23,ink)}
 }
 const completed=journey?.path||[0];
 const routes=[];
 for(const n of road.nodes)for(const id of n.next){
  const m=road.nodes[id],v=completed.includes(n.id)&&completed.includes(id)?3:selectedRoom()===n?2:n.floor>=step+1?1:0;
  routes.push({n,m,v})
 }
 for(const {n,m,v} of routes.sort((a,b)=>a.v-b.v)){
  const a=nodePoint(n),b=nodePoint(m),rad=roadRadius(n);
  ctx.save();ctx.lineCap='round';
  const route=()=>{ctx.beginPath();ctx.moveTo(a.x,a.y);const gap=b.x-a.x;ctx.bezierCurveTo(a.x+gap*.38,a.y,b.x-gap*.38,b.y,b.x,b.y)};
  route();ctx.lineWidth=Math.max(3.2,6.2*U);ctx.strokeStyle='#070b13d8';ctx.stroke();
  ctx.lineWidth=Math.max(v>1?2:1.4,(v===3?4:3.1)*U);
  ctx.strokeStyle=['#857d7166','#d7c7a6d0','#ffd783','#7aebce'][v];
  if(v!==3)ctx.setLineDash([Math.max(2,rad*.17),Math.max(3.5,rad*.31)]);
  route();ctx.stroke();ctx.restore();
 }
 const legend=['battle','elite','shop','treasure','event'];
 const sz=clamp(15*U,9.5,25),dx=Math.min(W*.121,sz*6.75),cy=H-Math.max(14,.068*H);
 const edge=dx*2.65;
 ctx.save();
 for(const sign of [-1,1]){
  const x=W*.5+edge*sign;
  stroke(x,cy,x+sign*sz*2.3,cy,'#b4976499',Math.max(1,U));diamond(x,cy,sz*.2,'#eab66b')
 }
 for(let i=0;i<5;i++){
  const [label,key,color]=TYPES[legend[i]],x=W*.5+(i-2)*dx;
  paintSymbol(key,x-sz*1.33,cy,sz*1.34,color);
  title(x+sz*.6,cy,label,sz,'#efebde',2,'#0d111b');
 }
 ctx.restore();
 roadBase=cacheCanvas();roadBase.width=board.width;roadBase.height=board.height;
 roadBase.getContext('2d').drawImage(board,0,0);
 roadDirty=false;
}
function drawRoad(tm){
 if(!road)return;
 if(roadDirty||!roadBase)mapBase();else ctx.drawImage(roadBase,0,0,W,H);
 const step=journey?.path.length-1||0;
 for(const n of road.nodes){
  const [kind,key,ink]=TYPES[n.kind],pos=nodePoint(n),x=pos.x,y=pos.y;
  const here=selectedRoom().id===n.id,passed=journey?.path.includes(n.id),open=canTravel(n);
  const past=n.floor<=step&&!passed&&!here,boss=n.kind==='boss',hovered=focusNode===n.id;
  const r=roadRadius(n)*(hovered?1.095:1);
  const pulse=.4+.6*(Math.sin(tm*3)+1)*.5;
  const trim=passed||here?'#75e5ce':open?'#ffdb87':boss?'#e07b4d':ink;
  ctx.save();
  if(past)ctx.globalAlpha=.42;
  if(open||here||boss)shine(x,y,r*(2.28+pulse*.36),boss?'#e82d1799':here?'#33dfb759':'#ffbf3a9c');
  if(open||here||hovered){
   ctx.save();ctx.translate(x,y);ctx.rotate(.785398);ctx.strokeStyle=trim;ctx.lineWidth=Math.max(1,1.5*U);
   ctx.strokeRect(-r*.93,-r*.93,r*1.86,r*1.86);ctx.restore();
  }
  dot(x,y,r*1.10,'#0c0e18');
  dot(x,y,r*1.025,trim);
  dot(x,y,r*.95,'#0e111c');
  dot(x,y,r*.865,open?'#a67336':here?'#2e796d':'#414154');
  const grad=ctx.createLinearGradient(x,y-r,x,y+r);grad.addColorStop(0,here?'#245955':open?'#734720':boss?'#611f1c':'#2c3040');grad.addColorStop(1,'#0c1020');
  dot(x,y,r*.816,grad);
  if(boss){
   ctx.save();ctx.beginPath();ctx.arc(x,y,.91*r,0,Math.PI*2);ctx.clip();
   drawBossFace(ctx,chapterInfo(journey).boss,x-r,y-r,2*r);
   ctx.restore();
  }else if(n.champion){
   ctx.save();ctx.beginPath();ctx.arc(x,y,.91*r,0,Math.PI*2);ctx.clip();
   dot(x,y,r,DB[n.champion].color+'45');
   eliteFace(ctx,n.champion,x-r,y-r,2*r);ctx.restore();
   dot(x-r*.82,y+r*.58,.48*r,'#1d1213');paintSymbol('skull',x-r*.82,y+r*.58,.78*r,'#ffaf65',2.4);
  }else paintSymbol(key,x,y,r*1.075,open?'#fff2cb':ink,2.05);
  if(passed&&n.floor&&(!here||journey.phase==='map')){
   dot(x+r*.79,y-r*.68,r*.394,'#0b302d');paintSymbol('check',x+r*.79,y-r*.68,r*.592,'#96ffe3',3)
  }
  if(boss||n.floor===0||H>=168&&(hovered||here||open)){
   const size=clamp(14.4*U,9,23),txt=n.floor===0?'출발':boss?DB[chapterInfo(journey).boss].name:n.champion?DB[n.champion].name:kind;
   font(size);const width=ctx.measureText(txt).width+1.5*size;
   const by=Math.min(y+r*1.26+size,H*.842);
   const lx=clamp(x,width/2+3,W-width/2-3);
   round(lx-width/2,by-size*.789,width,1.58*size,size*.28,'#090e1cf0',hovered||open?'#b99962':'#574d4a');
   title(lx,by,txt,size,boss?'#ffb593':open?'#ffdf98':here?'#81e9d2':'#f6edd7',0);
  }
  ctx.restore()
 }
}
function resizeRoad(){
 roadDirty=true;
 if(!road)return;
 for(const n of road.nodes){
  const pin=$('room'+n.id);if(!pin)continue;
  const r=roadRadius(n);
  pin.style.top=nodePoint(n).y+'px';
  pin.style.width=Math.min(W*.093,Math.max(32,r*2.85))+'px';pin.style.height=Math.min(H*.206,Math.max(31,r*3.05))+'px';
 }
}
function scoutingTip(n){
 if(n.kind==='boss')return chapterInfo(journey).tip;
 if(n.kind==='battle'&&journey)return makeEncounter(journey,n).map(u=>DB[u.id].name).join(' · ');
 if(n.champion>=WARDEN){
  const lane=makeEncounter(journey,n)[0].r?'하단':'상단';
  const warning={
   [CODEX]:'중열을 비우면 공격을 반사합니다.',
   [BELLS]:'같은 행에서 한 칸씩 떨어지세요.',
   [STAG]:lane+' 전열로 돌진을 막으세요.',
   [SPIDER]:'두 행의 맨 뒤 영웅을 다른 열에 두세요.',
   [GENERAL]:lane+'에 아군을 모아 피해를 나누세요.',
   [ENGINE]:'전열부터 한 열씩 공격합니다.'
  };
  return DB[n.champion].name+' · '+warning[n.champion];
 }
 if(n.champion===CANTOR)return '장송 사제 · 같은 열의 두 영웅을 함께 공격합니다.';
 if(n.champion===AXEMAN){
  const lane=makeEncounter(journey??{seed},n)[0].r?'하단':'상단';
  return '집행관 · '+lane+'을 비우면 도끼가 빗나갑니다.';
 }
 return '';
}
function updatePins(){
 roadDirty=true;focusNode=-1;
 const pins=$('roadPins');pins.replaceChildren();
 for(const n of road.nodes){
  const b=document.createElement('button');
  b.id='room'+n.id;b.className='mapPin';b.style.left=n.x+'%';
  const go=canTravel(n);
  b.classList.toggle('reachable',!!go);
  b.setAttribute('aria-label',(n.floor?capName(n):'출발')+' '+(n.kind==='boss'?DB[chapterInfo(journey).boss].name:n.champion?DB[n.champion].name:n.ix+1)+(go?' · 이동 가능':''));
  b.setAttribute('aria-disabled',String(!go));b.tabIndex=go?0:-1;
  const tip=scoutingTip(n);
  if(tip)b.setAttribute('aria-description',tip);
  const focus=on=>{
   if(!b.isConnected)return;
   focusNode=on?n.id:-1;
   const hint=$('journeyDock').querySelector('.routeMsg');
   if(!hint)return;
   if(hint.dataset.original===undefined)hint.dataset.original=hint.textContent;
   hint.textContent=on&&tip?tip:hint.dataset.original;
  };
  b.onpointerenter=b.onfocus=()=>focus(true);
  b.onpointerleave=b.onblur=()=>focus(false);
  b.onclick=()=>{if(canTravel(n))visit(n.id);else if(!journey)notice('아래에서 대표 영웅과 장비를 정하고 출발하세요.');else notice('금빛 경로와 이어진 거점을 선택하세요.')};
  pins.append(b);
 }
 resizeRoad();
}

function routeTop(){
 leaveMenu();
 $('intentHUD').hidden=true;
 const q=journey;
 $('seedText').textContent=seedString();$('seed').disabled=false;
 $('modeSwitch').hidden=false;$('modeSwitch').innerHTML=svg('camp')+'메인 메뉴';
 $('phase').textContent=chapterLabel(q);
 $('field').setAttribute('aria-label',chapterLabel(q)+' 원정 지도');
 $('game').classList.remove('chapterFight','inCombat');$('game').classList.add('onMap');$('travel').hidden=false;$('journeyDock').hidden=false;$('dock').hidden=true;
 $('roadStatus').textContent='';
}
function fieldTop(){
 leaveMenu();if(paintedRealm!==realmNumber())createMap();
 $('game').classList.remove('onMap');$('travel').hidden=true;$('journeyDock').hidden=true;$('dock').hidden=false;
 $('field').setAttribute('aria-label','원정대 전투 대형');
 $('modeSwitch').hidden=false;
 $('modeSwitch').innerHTML=story?svg('bag')+'장비 · 유물':svg('camp')+'메인 메뉴';
}
function travelCard(member){
 const q=journey,d=DB[member.id],h=stats(q,member),selected=q.layout.includes(d.id);
 const condition=h.hp*4<=h.max?' critical':h.hp*2<=h.max?' wounded':'';
 const status=selected?'<span class="mark">'+svg('check')+'</span>':'<span class="benchLabel">대기</span>';
 const health='<div class="runHP"><i style="width:'+100*h.hp/h.max+'%"></i></div><div class="runLevel"><b>'+d.name+'</b><small>'+h.hp+'/'+h.max+'</small></div>';
 return '<button class="hero travelHero '+(selected?'active':'')+condition+'" data-leader="'+d.id+'" aria-label="'+d.name+' '+d.role+' · '+(selected?'출전':'대기')+' · 장비 관리" style="--clr:'+d.color+'">'+
  portraitHTML(d.id)+gradeLabel(d.id)+'<span class="role">'+svg(d.icon)+'</span>'+status+traitNames(d.id)+health+xpTag(member)+'</button>';
}
function mapDock(){
 const q=journey,el=$('journeyDock'),members=roster(q);
 const refocus=el.contains(document.activeElement)?document.activeElement:null;
 if(members.length<=6)rosterPage=0;
 const visible=members.length<=6?members:members.filter(h=>q.layout.includes(h.id)!==!!rosterPage);
 const pager=members.length>6?'<button id="mapRoster" class="textButton">'+(rosterPage?'출전 목록':'대기 '+(members.length-activeCount(q))+'명')+'</button>':'';
 const cards=visible.map(travelCard).join('')+('<div class="vacancy" aria-hidden="true">'+svg('team')+'</div>').repeat(6-visible.length);
 const msg=q.phase==='map'?(q.path.length===8?'금빛 보스 거점을 선택하세요':floorName()+' · 금빛 거점을 선택하세요'):'';
 const top='<div class="rosterHead"><div class="rowTitle">'+svg('team')+'<h2>원정대</h2><strong>'+members.length+'명</strong></div><p class="routeMsg">'+msg+'</p>'+
  pager+'<button id="mapTraits" class="textButton">'+svg('link')+'시너지</button><button id="journeyInfo" class="textButton">'+svg('book')+'원정 기록</button></div>';
 const order='<div class="rowTitle"><h2>원정대 '+scoreLevel(q)+'</h2>'+metal(q.gold)+'</div>'+
  '<div class="xpStrip"><span>출전 '+activeCount(q)+' / '+q.lvl+'명</span><button class="outlined" id="mapXP">'+xpPrice(q)+'</button></div>'+
  '<button id="mapPack" class="outlined major">'+svg('bag')+'가방 '+q.bag.length+' · 유물 '+q.relics.length+'</button>';
 el.innerHTML='<div class="journeySquad">'+top+'<div class="travelCards members">'+cards+'</div></div><div class="travelOrders">'+order+'</div>';
 for(const btn of el.querySelectorAll('[data-leader]'))btn.onclick=()=>openPack(+btn.dataset.leader,'gear');
  $('mapPack').onclick=()=>openPack();$('journeyInfo').onclick=()=>records();$('mapTraits').onclick=()=>traitPanel();
  if($('mapRoster'))$('mapRoster').onclick=()=>{rosterPage=1-rosterPage;mapDock()};
  describeXP($('mapXP'),q);$('mapXP').hidden=q.lvl>=6;$('mapXP').onclick=grow;
 paintPortraits(el);
 if(refocus){
  const next=refocus.id?$(refocus.id):el.querySelector('[data-leader="'+refocus.dataset.leader+'"]');
  if(next&&!next.disabled)next.focus({preventScroll:true});
 }
}
function showMap(){
 if(!journey){showMenu();return}
 closeDialog();resetPick();story=true;mode='map';rosterPage=0;run=null;shown=null;freeze=false;rate=1;
 road=roadMap(seed,chapterOf(journey));
 routeTop();updateSlots();updatePins();mapDock();drawScene(motion);
 const q=journey;
 switch(q.phase){
  case 'supply':supplies();break;
  case 'battle':encounter();break;
  case 'shop':merchant();break;
  case 'event':case 'treasure':resolveEvent();break;
  case 'reward':rewards();break;
  case 'relic':relicRewards();break;
  case 'passage':passage();break;
  case 'clear':case 'loss':finale();break;
 }
}
function visit(id){
 if(!enterRoom(journey,road,id))return;
 clickSfx(true);storeQuest();showMap();
}
function encounter(){
 const q=journey;closeDialog();resetPick();fieldTop();
 mode='prep';run=null;shown=null;elapsed=-7;rate=1;freeze=false;layout=q.layout.slice();
 updatePrep();
 if(q.rolling)startBattle();
}
function grow(){
 const q=journey,before=q.lvl;
 if(!buyXP(q))return;
 clickSfx(true);storeQuest();
 if(mode==='map')mapDock();else updatePrep();
 if(q.lvl!==before)notice('원정대 레벨 상승 · 최대 '+q.lvl+'명 출전 가능');
 else notice('원정대 경험치 +1 · '+q.xp+' / '+BORDER[q.lvl]);
}
function switchMode(){
 if(mode==='fight'||overlayName)return;
 if(!story||mode==='map'){clickSfx();showMenu()}
 else if(mode==='prep')openPack(selection??journey.layout.find(z=>z!=null));
}
function startJourney(){
 bindGear();readQuest();bindMenu();$('modeSwitch').onclick=switchMode;$('fieldXP').onclick=grow;
 $('dialog').addEventListener('click',e=>{
  const t=e.target.closest('[data-action]');if(t&&!t.disabled)actPanel(t.dataset.action,t.dataset.val);
 });
 showMenu()
}
function refreshAfterPack(){
 closeDialog();if(mode==='map'){
  mapDock();if(journey.phase==='shop')merchant()
 }else updatePrep()
}
function panel(name,kicker,title,body,buttons='',close=true){
 const active=document.activeElement;
 const restore=overlayName===name&&active?.matches('button[data-action]:focus-visible')?active.dataset:null;
 if(overlayName)closeDialog();
 $('dialog').dataset.page=name==='relic'?'reward':name;
 const top='<div class="panelTitle"><span class="kicker">'+kicker+'</span><h2>'+title+'</h2></div>';
 const exit=close?'<button class="close" data-action="back" aria-label="닫기">'+svg('close')+'</button>':'';
 showDialog(name,exit+top+'<div class="panelBody">'+body+'</div>'+(buttons?'<div class="actions">'+buttons+'</div>':''),title);
 paintPortraits($('dialog'));
 if(restore&&['packTab','owner','bagPick','buy','reroll'].includes(restore.action)){
  const next=$('dialog').querySelector('[data-action="'+restore.action+'"][data-val="'+restore.val+'"]');
  if(next&&!next.disabled)next.focus({preventScroll:true});
 }
}
function actionBtn(act,label,kind='outlined',val='',disabled=false){
 return '<button class="'+kind+'" data-action="'+act+'" data-val="'+val+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
}
const btnBack=(text='돌아가기')=>actionBtn('back',text,'gold');
const skillSummary=['피격 3회마다 보호막','두 행의 선두 공격','한 행을 관통','적이 많은 열 공격','체력이 낮은 아군 회복','약해진 적 마무리'];
function choiceHero(id,type='recruit',price=null,sold=false){
 const q=journey,h=q?.party[id],d=DB[id],quality=d.tier;
 const sign=needsSwap(q,id)?'교체 영입':h?(h.xp===2?'Lv.'+h.level+' → '+(h.level+1):'경험치 '+h.xp+'/3 → '+(h.xp+1)+'/3'):'신규 영입';
 const mini=type==='stock',short=price!==null&&price>q.gold&&!sold;
 const key=mini?q.room.stock.findIndex(s=>s.type==='hero'&&s.id===id):id;
 const action=sold?'판매 완료':short?'금화 '+(price-q.gold)+' 부족':sign;
 return '<button class="offerHero q'+quality+(sold?' sold':'')+(short?' short':'')+'" data-action="'+(mini?'buy':'hero')+'" data-val="'+key+'" '+(sold||short?'disabled':'')+'>'+
 '<span class="offerArt">'+portraitHTML(id)+'<span>'+ROLES[quality-1]+'</span><em>'+rankText(d)+'</em></span>'+
 '<span class="pieceCopy"><b>'+d.name+' <small>'+d.role+'</small></b>'+traitNames(id,true)+
 '<strong>'+svg(d.icon)+d.skill+'</strong><span>'+(d.summary||skillSummary[id])+'</span></span>'+
 '<span class="offerFoot"><strong>'+action+'</strong>'+(price===null||sold?'':metal(price))+'</span></button>';
}
function supplies(){
 const q=journey;
 const list='<div class="offers">'+startOffer(q).map(id=>choiceHero(id)).join('')+'</div>';
 const gear='<div class="itemGrid">'+ITEMS.slice(0,3).map(d=>actionBtn('supplyItem',itemCopy(d),'itemSwap',d.id)).join('')+'</div>';
 panel('supply','무료 선택 '+(3-q.free)+' / 2 '+actionBtn('traits','시너지','traitOpen'),'영웅 또는 장비를 하나 선택하세요',list+gear+'<p class="panelNote">현재 편성　'+roster(q).map(h=>DB[h.id].name).join(' · ')+'　<span>선택한 장비는 가방에 보관됩니다.</span></p>','',false);
}
function merchant(){
 const q=journey;
 const cards=q.room.stock.slice(0,3).map(e=>choiceHero(e.id,'stock',e.price,e.sold)).join('');
 const items=q.room.stock.slice(3).map((e,j)=>{
  let d=e.type==='gear'?ITEMS[e.id]:RELICS[e.id];
  return actionBtn('buy',itemCopy(d)+'<small>'+(e.sold?'판매 완료':metal(e.price))+'</small>','itemSwap shopItem'+(e.sold?' sold':q.gold<e.price?' short':''),j+3,e.sold||q.gold<e.price)
 }).join('');
 const short=q.gold<REROLL_PRICE;
 const roll=actionBtn('reroll',svg('reset')+'영웅 리롤 '+metal(REROLL_PRICE),'outlined reroll','',short);
 const note='영웅만 리롤 · 중복 영입 시 경험치 +1 · 장비 해제 무료';
 panel('shop',q.room.floor+'층 · 보유 금화 '+q.gold+' '+actionBtn('rates','등장 확률','rateButton')+actionBtn('traits','시너지','traitOpen'),'떠돌이 상단','<div class="offers">'+cards+'</div><div class="itemGrid">'+items+'</div><p class="panelNote">'+note+'</p>',roll+actionBtn('pack','장비 관리')+actionBtn('leave','상점 나가기','gold'),false);
 const button=$('dialog').querySelector('.reroll');
 button.title=short?'금화 '+(REROLL_PRICE-q.gold)+'개 부족':'영웅 세 칸을 다시 뽑습니다. 장비와 유물은 유지됩니다.';
 button.setAttribute('aria-label','영웅 리롤 · 금화 '+REROLL_PRICE+'개'+(short?' · '+button.title:''));
}
function resolveEvent(){
 const q=journey,e=q.room.offer;
 let body='<p class="storyText">'+e.text+'</p><div class="optionList">';
 body+=e.opts.map((o,i)=>{
  let d=o.gear!=null?ITEMS[o.gear]:o.relic!=null?RELICS[o.relic]:{name:o.xp?'원정대 경험치 +'+o.xp:'금화 주머니',icon:o.xp?'book':'coin',color:'#f2cf8b',text:o.xp?'원정대 레벨을 올리는 데 쓰입니다.':'금화를 챙겨 떠납니다.'};
  let cost=o.gold?metal((o.gold>0?'+':'')+o.gold):'';
  return actionBtn('event',itemCopy(d)+cost,'itemSwap eventItem',i,q.gold+(o.gold||0)<0)
 }).join('');
 panel('event',q.room.floor+'층 · 보유 금화 '+q.gold,e.title,body+'</div>','',false);
}
function rewardCard(id){
 const d=DB[id],hero=journey.party[id],tier=d.tier;
 let outcome=svg('team')+(needsSwap(journey,id)?'교체 영입':'신규 영입');
 if(hero)outcome=hero.xp===2?svg('crown')+'레벨 상승 <small>Lv.'+hero.level+' → '+(hero.level+1)+'</small>':
  '경험치 +1 <small>'+hero.xp+'/3 → '+(hero.xp+1)+'/3</small>';
 const scene='<span class="rewardScene" style="--ink:'+d.color+'">'+portraitHTML(id,'rewardFigure')+
  '<span class="rewardGrade">'+ROLES[tier-1]+'</span><span class="rewardPips" aria-hidden="true">'+'<i></i>'.repeat(tier)+'</span></span>';
 const info='<span class="rewardInfo"><span class="rewardName">'+d.name+'<small>'+d.role+'</small></span>'+
  '<span class="rewardTags">'+traitNames(id,true)+'</span>'+
  '<span class="rewardSkill">'+svg(d.icon)+d.skill+'<small>'+d.pos.map(n=>RANKS[n]).join(' / ')+'</small></span></span>';
 return actionBtn('hero',scene+info+'<span class="rewardPick">'+outcome+'</span>','rewardCard tier'+tier+(hero?.xp===2?' rising':''),id);
}
function relicDetails(q,id,offer=false){
 const d=RELICS[id],level=q.upgrades?.[id]||0;
 if(!level&&!offer)return d;
 const [label,step]=RELIC_UPGRADES[id];
 const text=offer?label+' +'+step:d.text+' · '+label+' +'+relicBonus(q,id);
 return {...d,name:d.name+' +'+(level+Number(offer)),text};
}
function lootCard(id,relic=false){
 const boost=relic&&journey.relics.includes(id);
 const d=relic?relicDetails(journey,id,boost):ITEMS[id],tier=relic?0:gearTier(id);
 const kind=boost?'유물 강화':relic?'유물':tier?'조합 장비':'기본 장비';
 const color=relic?relicColors[id]:d.color;
 const grade=relic?kind:ROLES[tier];
 const figure='<canvas class="portrait rewardFigure" data-id="'+id+'" data-loot="'+(relic?'relic':'gear')+'"></canvas>';
 const pips=relic?svg('star'):'<i></i>'.repeat(tier+1);
 const scene='<span class="rewardScene" style="--ink:'+color+'">'+figure+'<span class="rewardGrade">'+grade+'</span><span class="rewardPips" aria-hidden="true">'+pips+'</span></span>';
 const effect=d.text.split(' · ').map(t=>'<span>'+t+'</span>').join('');
 const info='<span class="rewardInfo"><span class="rewardName">'+d.name+'</span>'+(relic?'':'<span class="lootKind">'+kind+'</span>')+'<span class="lootEffect">'+effect+'</span></span>';
 const footer='<span class="rewardPick">'+svg(relic?'star':'bag')+(boost?'유물 강화':relic?'유물 획득':'가방에 담기')+'</span>';
 return actionBtn(relic?'claimRelic':'rewardGear',scene+info+footer,'rewardCard lootCard '+(relic?'relicCard':'gearCard tier'+(tier+1)),id);
}
function emblemCard(){
 const ring=TAGS.map(t=>'<i style="--turn:'+t.id*45+'deg;--glyph:'+t.color+'">'+svg(t.key)+'</i>').join('');
 const scene='<span class="rewardScene" style="--ink:#84efdc"><span class="rewardGrade">보스 한정</span><span class="sealRing">'+svg('crest')+ring+'</span></span>';
 const info='<span class="rewardInfo"><span class="rewardName">시너지 문장</span><span class="lootKind">특수 장비</span><span class="lootEffect"><span>착용자에게 시너지 1개 추가</span><span>1~3장 보스 보상 한정</span></span></span>';
 return actionBtn('emblems',scene+info+'<span class="rewardPick">'+svg('link')+'문장 고르기</span>','rewardCard lootCard emblemCard');
}
function chooseEmblem(){
 const q=journey;
 if(q.phase!=='reward'||!q.loot.emblem||!canClaimEmblem(q))return;
 const counts=synergies(q.layout,q);
 const options=EMBLEMS.map(d=>{
  const t=TAGS[d.trait],n=counts[t.id],step=TRAIT_STEPS.find(k=>k>n);
  const hint=step?step+'명까지 '+(step-n)+'명':'6명 완성';
  const title='<span class="sealName">'+svg(t.key)+d.name+'</span>';
  const status='<span class="sealCount">'+n+'명 출전'+pips(n)+'</span>';
  return actionBtn('takeEmblem','<span style="--ink:'+d.color+'">'+title+status+'<span class="sealNext">'+hint+'</span><small>6명 · '+t.ultimate+'</small></span>','sealOption',d.id);
 }).join('');
 const note='한 개를 고르면 이번 보상이 확정됩니다. 가방에서 해당 시너지가 없는 영웅의 빈 장비 칸에 장착하세요.';
 panel('emblems',chapterOf(q)+'장 보스 보상 · 원정당 최대 '+EMBLEM_LIMIT+'개 '+actionBtn('traits','시너지','traitOpen'),'시너지 문장 하나를 선택하세요',
  '<div class="sealGrid">'+options+'</div><p class="panelNote">'+note+'</p>',btnBack('보상으로 돌아가기'));
}
function rewards(){
 const q=journey,L=q.loot,second=!!L.relicOptions?.length;
 const result=chapterOf(q)+'장 '+capName(q.room)+' 승리　·　'+(L.tick/10).toFixed(1)+'초　·　생존 '+(L.fought-L.dead.length)+' / '+L.fought;
 const cards='<div class="rewardDeck" role="group" aria-label="보상 세 장 중 한 장 선택">'+L.heroes.map(rewardCard).join('')+(L.emblem?emblemCard():'')+(L.gear||[]).map(id=>lootCard(id)).join('')+'</div>';
 const contents=metal('금화 +'+L.gold)+'<span>'+svg('book')+(L.xp?'원정대 경험치 +'+L.xp:'경험치 · 최고 레벨')+'</span>';
 const losses=L.dead.length?'<p class="deathNote">전사　'+L.dead.map(id=>DB[id].name).join(' · ')+'　/　착용 장비 소실</p>':'';
 const automatic='<div class="rewardSummary"><div class="payRow"><b>'+svg('check')+'자동 획득</b>'+contents+'</div>'+losses+'</div>';
 const odds=L.gear?actionBtn('rates','등장 확률','rateButton'):'';
 const title=L.emblem?'1 / 2　영웅·문장·장비 중 하나 선택':L.gear?(second?'1 / 2　영웅 또는 장비 선택':'영웅 또는 장비 하나를 선택하세요'):'영웅 한 명을 선택하세요';
 panel('reward',result+odds+actionBtn('traits','시너지','traitOpen'),title,cards+automatic+(second?'<p class="rewardNext">다음 보상　'+svg('star')+' 유물 1개 선택</p>':''),'',false);
}
function relicRewards(){
 const q=journey,L=q.loot,pick=L.chosen;
 const first=(pick.type==='hero'?DB:ITEMS)[pick.id];
 const cards='<div class="rewardDeck relicDeck" role="group" aria-label="유물 한 개 선택" style="--choices:'+L.relicOptions.length+'">'+L.relicOptions.map(i=>lootCard(i,true)).join('')+'</div>';
 const summary='<div class="rewardSummary"><div class="payRow"><b>'+svg('check')+'선택 완료</b><span>'+svg(first.icon)+first.name+'</span></div></div>';
 const upgrade=q.relics.length===RELICS.length;
 panel('relic',chapterOf(q)+'장 '+capName(q.room)+' 승리 · 추가 보상',upgrade?'2 / 2　강화할 유물 선택':'2 / 2　유물 하나를 선택하세요',cards+summary,'',false);
}
function rewardRates(){
 const q=journey,shop=q.phase==='shop',kind=q.room.kind,rule=FIGHT_DROPS[kind];
 const row=(name,values,unit='',cur=false)=>'<tr'+(cur?' class="currentRate"':'')+'><th scope="row">'+name+'</th>'+values.map(n=>'<td>'+n+unit+'</td>').join('')+'</tr>';
 const grades=HERO_TIERS.map(g=>g.traits);
 const lines=shop?HERO_ODDS.map((_,i)=>row('Lv.'+(i+3),heroOdds(i+3),'%',i+3===q.lvl)).join('')+
  row('가격',HERO_TIERS.map(g=>g.price),'금'):
  row('영웅 · Lv.'+q.lvl,heroOdds(q.lvl,kind),'%',true)+row(kind==='battle'?'기본 장비':'조합 장비',rule.gear,'%');
 const table='<table class="rateTable"><thead><tr><th>등급</th>'+ROLES.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+row('기본 시너지',grades,'개')+lines+'</tbody></table>';
 const middle=shop?'':q.loot.emblem?'가운데 카드　시너지 문장 100%':'가운데 카드　영웅 '+(100-rule.middleGear)+'%　·　장비 '+rule.middleGear+'%';
 const intro=shop?'<p>현재 원정대 Lv.'+q.lvl+' · 첫 진열과 리롤에 동일하게 적용됩니다.</p>':'<p>왼쪽은 영웅, 오른쪽은 장비입니다.</p><p class="middleOdds">'+middle+'</p>';
 const notes='<p class="panelNote">각 칸마다 등급을 먼저 뽑고, 그 등급에서 아직 나오지 않은 영웅을 같은 확률로 뽑습니다.</p>'+
  (shop?'<p class="panelNote">리롤할 때는 등급별로 직전 진열에 없던 영웅을 우선합니다. 구매한 영웅은 바로 다시 나올 수 있습니다.</p>':'<p class="panelNote">승리 후 원정대 레벨을 적용합니다. 정예와 보스는 희귀·전설 영웅 확률이 더 높습니다. 일반전은 기본 장비, 정예·보스전은 조합 장비가 나옵니다.</p>')+
  (q.loot?.emblem?'<p class="panelNote">1~3장 보스전에서는 가운데 카드를 골라 문장 8종 중 하나를 얻을 수 있습니다.</p>':'')+
  (!shop&&q.loot.relicOptions?.length?'<p class="panelNote">첫 보상 선택 후 유물은 따로 고릅니다.</p>':'');
 panel('rates',shop?'떠돌이 상단':capName(q.room),shop?'상점 영웅 등장 확률':'보상 등장 확률',intro+table+notes,btnBack(shop?'상점으로 돌아가기':'보상으로 돌아가기'));
}

function memberLine(q,h){
 const d=DB[h.id],v=stats(q,h);
 const tags=traitNames(d.id);
 return '<div class="memberInfo"><div>'+portraitHTML(h.id)+'</div><div class="detailsText"><div class="memberName"><b>'+d.name+'</b> '+gradeLabel(d.id)+' '+d.role+'　'+tags+' '+xpTag(h)+'</div>'+
 '<span>체력 '+v.hp+' / '+v.max+'　 공격 '+v.power+'　 사거리 '+d.range+(v.guard?'　 피해 감소 '+v.guard:'')+'</span>'+
 '<small>'+d.skill+' · '+d.pos.map(n=>RANKS[n]).join(' / ')+(v.amp?' · 위력 +'+v.amp:'')+'　'+(d.passive?'<b class="passive">'+d.passive+'</b> · ':'')+d.desc+'</small></div></div>';
}
// The gear tab and recipe tab share forge(). A gesture only selects two specific slots.
const isIngredient=item=>RECIPES.some(parts=>parts.includes(item));
function gearCard(item,i,worn,shop){
 const material=isIngredient(item),type='itemSwap'+(worn?' fitted':i===bagIndex?' chosen':'')+(material?' ingredient':'');
 const text=itemCopy(ITEMS[item]);
 // A worn ingredient can be dragged in every room. Only the shop gets a detach button.
 if(worn&&!shop)return '<div class="'+type+'" data-val="'+i+'">'+text+'</div>';
 return actionBtn(worn?'detach':'bagPick',text+(worn?'<small>해제</small>':''),type,i);
}
function gearSlot(node){
 const e=node.classList.contains('fitted'),i=Number(node.dataset.val);
 return {e,i,item:(e?journey.party[bagOwner].gear:journey.bag)[i]};
}
function showGearSelection(){
 const box=$('dialog'),hint=$('gearHint'),selected=ITEMS[journey.bag[bagIndex]];
 const empty=box.querySelectorAll('.emptyGear');
 const conflict=hasItemTrait(journey.party[bagOwner],selected?.id);
 for(const node of box.querySelectorAll('[data-action="bagPick"]')){
  const chosen=+node.dataset.val===bagIndex;
  node.classList.toggle('chosen',chosen);
  node.setAttribute('aria-pressed',String(chosen));
 }
 for(const node of empty){
  node.disabled=!selected||conflict;
  node.classList.toggle('equipReady',!!selected&&!conflict);
  node.querySelector('.slotLabel').textContent=conflict?'중복 불가':selected?'여기에 장착':'빈 장비 칸';
  node.setAttribute('aria-label',(+node.dataset.val+1)+'번 장비 칸 · '+(conflict?'시너지 중복':selected?selected.name+' 장착':'비어 있음'));
 }
 hint.classList.remove('forged');
 hint.textContent=conflict?DB[bagOwner].name+' · 이미 보유한 시너지입니다':!journey.bag.length?'':!empty.length?'빈칸 없음 · 재료를 겹치면 조합 미리보기':
  selected?selected.name+' · 장착할 빈칸을 누르세요':'빈칸에 끌어 놓거나 장비 선택 후 빈칸 클릭';
}
function wearFromBag(index,slot){
 const item=journey.bag[index];
 if(!GEAR_SLOTS.includes(slot)||!equip(journey,bagOwner,index,slot))return;
 clickSfx(true);storeQuest();openPack(bagOwner);
 const hint=$('gearHint');
 hint.textContent=ITEMS[item].name+' · '+(slot+1)+'번 칸 장착 완료';
 hint.classList.add('forged');
}
let gearDrag=null;
function beginGearDrag(d){
 if(gearDrag!==d||d.scrolling||d.active||!d.source.isConnected)return;
 clearTimeout(d.timer);d.active=true;
 const box=$('dialog'),ghost=$('gearGhost');
 box.classList.add('draggingGear');d.source.classList.add('originGear');
 const conflict=hasItemTrait(journey.party[d.owner],d.slot.item);
 if(!d.slot.e&&!conflict)for(const node of box.querySelectorAll('.emptyGear')){
  const slot=+node.dataset.val;
  if(journey.party[d.owner].gear[slot]!=null)continue;
  d.targets.set(node,{slot});node.disabled=false;node.classList.add('canEquip');
  node.querySelector('.slotLabel').textContent='놓아서 장착';
 }
 const open=d.targets.size;
 for(const node of box.querySelectorAll('.ingredient')){
  const target=gearSlot(node),n=pairRecipe(d.slot,target);
  if(n<0)continue;
  d.targets.set(node,{target,n});node.classList.add('canFuse');
 }
 d.hint=$('gearHint').textContent;
 $('gearHint').textContent=conflict&&!d.slot.e?DB[d.owner].name+' · 이미 보유한 시너지입니다':open?(d.targets.size>open?'빈칸에 장착 · 재료 위에서 조합 미리보기':'빛나는 빈칸에 놓으면 장착됩니다'):
  d.targets.size?'빛나는 재료에 겹쳐서 미리보기':d.slot.e?'함께 조합할 재료가 없어요':'빈 장비 칸이 없습니다';
 ghost.innerHTML=itemIcon(ITEMS[d.slot.item]);
 ghost.hidden=false;positionGearDrag(d);
}
function hoverGear(d,node){
 const box=$('overlay').getBoundingClientRect(),tip=$('forgePreview'),ghost=$('gearGhost');
 const x=d.x-box.left,y=d.y-box.top;
 const match=d.targets.get(node),fuse=!!match?.target;
 if(node!==d.over){
  d.over?.classList.remove('willFuse','willEquip');
  d.over=match?node:null;
  if(match&&!fuse)node.classList.add('willEquip');
  if(fuse){
   node.classList.add('willFuse');
   const result=ITEMS[match.n+3],wearing=d.slot.e||match.target.e;
   tip.innerHTML='<div class="forgeParts">'+ITEMS[d.slot.item].name+' + '+ITEMS[match.target.item].name+'</div>'+
    '<div class="forgeProduct">'+itemCopy(result)+'</div><div class="forgeDrop">놓으면 조합 · '+(wearing?DB[d.owner].name+' 착용':'가방에 보관')+'</div>';
  }
 }
 tip.hidden=!fuse;ghost.hidden=fuse;
 if(!fuse){
  const w=ghost.offsetWidth;
  ghost.style.left=clamp(x+10,0,box.width-w)+'px';
  ghost.style.top=clamp(y-w-9,0,box.height-w)+'px';
  return;
 }
 const r=node.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;
 const above=r.top-box.top-height-10,below=r.bottom-box.top+10;
 const top=above>=5?above:below+height<=box.height-5?below:y-height-18;
 tip.style.left=clamp(r.left-box.left+(r.width-width)*.5,6,box.width-width-6)+'px';
 tip.style.top=clamp(top,5,box.height-height-5)+'px';
}
function gearUnderPointer(x,y){
 return document.elementFromPoint(x,y)?.closest('#dialog .ingredient,#dialog .emptyGear')||null;
}
function positionGearDrag(d){
 hoverGear(d,gearUnderPointer(d.x,d.y));
}
function pressGearSlot(e){
 if(overlayName!=='pack'||bagPage!=='gear'||e.button!==0||!e.isPrimary||gearDrag)return;
 const source=e.target.closest('[data-action="bagPick"],.fitted.ingredient');if(!source)return;
 const d=gearDrag={source,slot:gearSlot(source),owner:bagOwner,pointer:e.pointerId,
  x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,
  targets:new Map(),over:null,active:false,scrolling:false};
 d.timer=setTimeout(()=>beginGearDrag(d),280);
 source.setPointerCapture?.(e.pointerId);
}
// Let a held item reach slots beyond the visible rows. A stationary long press never scrolls.
function scrollGearEdge(d){
 d.frame=0;
 if(d!==gearDrag||!d.active)return;
 const box=$('dialog');
 for(const list of [box.querySelector('.lootGrid'),box]){
  if(!list||list.scrollHeight<=list.clientHeight)continue;
  const r=list.getBoundingClientRect(),edge=Math.min(22,r.height*.12);
  if(d.x<r.left||d.x>r.right||d.y<r.top||d.y>r.bottom)continue;
  const delta=d.y<r.top+edge?-1:d.y>r.bottom-edge?1:0;
  if(!delta)continue;
  const old=list.scrollTop;
  list.scrollTop+=delta*Math.max(2,Math.round(edge*.28));
  if(list.scrollTop!==old){
   d.frame=window.requestAnimationFrame(()=>scrollGearEdge(d));
   return;
  }
 }
}
function moveGear(e){
 const d=gearDrag;
 if(!d||d.pointer!==e.pointerId)return;
 const previousY=d.y;d.x=e.clientX;d.y=e.clientY;
 if(!d.active&&!d.scrolling){
  const dx=d.x-d.startX,dy=d.y-d.startY;
  if(Math.hypot(dx,dy)<(e.pointerType==='touch'?9:5))return;
  // Before a long press, a vertical swipe on a scrollable list still scrolls it.
  if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)){
   d.scrolling=[d.source.closest('.lootGrid'),$('dialog')].find(el=>el&&(dy>0?el.scrollTop>0:el.scrollTop+el.clientHeight<el.scrollHeight-1));
  }
  if(d.scrolling)clearTimeout(d.timer);else beginGearDrag(d);
 }
 if(d.scrolling){d.scrolling.scrollTop+=previousY-d.y;return}
 if(d.active){
  e.preventDefault();positionGearDrag(d);
  if(!d.frame&&Math.hypot(d.x-d.startX,d.y-d.startY)>5)d.frame=window.requestAnimationFrame(()=>scrollGearEdge(d));
 }
}
function endGear(e=null,cancel=true){
 const d=gearDrag;
 if(!d||(e&&d.pointer!==e.pointerId))return;
 gearDrag=null;clearTimeout(d.timer);
 if(d.frame)window.cancelAnimationFrame(d.frame);
 if(d.source.hasPointerCapture?.(d.pointer))d.source.releasePointerCapture(d.pointer);
 if(!cancel&&!d.active&&!d.scrolling)return;
 ignoreClickUntil=performance.now()+450;
 if(!d.active)return;
 const box=$('dialog'),tip=$('forgePreview'),hint=$('gearHint');
 // Do not trust a previous hover after a scroll, pointer cancellation or release outside.
 const node=cancel?null:gearUnderPointer(e.clientX,e.clientY);
 const pair=d.targets.get(node);
 box.classList.remove('draggingGear');d.source.classList.remove('originGear');
 for(const option of d.targets.keys()){
  option.classList.remove('canFuse','willFuse','canEquip','willEquip');
  if(option.classList.contains('emptyGear')){
   option.disabled=bagIndex<0||hasItemTrait(journey.party[bagOwner],journey.bag[bagIndex]);
   option.querySelector('.slotLabel').textContent=bagIndex<0?'빈 장비 칸':option.disabled?'중복 불가':'여기에 장착';
  }
 }
 $('gearGhost').hidden=true;tip.hidden=true;tip.replaceChildren();
 if(hint)hint.textContent=d.hint;
 if(!pair||!node.isConnected||d.owner!==bagOwner||overlayName!=='pack'||bagPage!=='gear')return;
 if(pair.slot!=null){
  if(!d.slot.e&&journey.bag[d.slot.i]===d.slot.item)wearFromBag(d.slot.i,pair.slot);
  return;
 }
 const {target,n}=pair;
 if(!forge(journey,bagOwner,n,book,[d.slot,target]))return;
 const scroll=box.scrollTop,bagScroll=box.querySelector('.lootGrid').scrollTop;
 clickSfx(true);storeQuest();openPack(bagOwner);
 box.scrollTop=scroll;box.querySelector('.lootGrid').scrollTop=bagScroll;
 const toast=$('gearHint');
 toast.textContent=ITEMS[n+3].name+' 완성 · '+(d.slot.e||target.e?DB[bagOwner].name+' 착용':'가방에 보관');
 toast.classList.add('forged');
}
function bindGear(){
 const box=$('dialog');
 box.addEventListener('pointerdown',pressGearSlot);
 box.addEventListener('lostpointercapture',e=>{if(gearDrag?.source===e.target)endGear(e)});
 box.addEventListener('contextmenu',e=>{if(e.target.closest('[data-action="bagPick"],.fitted.ingredient'))e.preventDefault()});
 box.addEventListener('scroll',()=>{if(gearDrag?.active)positionGearDrag(gearDrag)},true);
 window.addEventListener('pointermove',moveGear,{passive:false});
 window.addEventListener('pointerup',e=>endGear(e,false));
 window.addEventListener('pointercancel',e=>endGear(e));
 window.addEventListener('resize',()=>endGear());
}

function openPack(id=bagOwner,tab='gear',keep=false){
 const q=journey;
 if(!q.party[id])id=roster(q)[0].id;
 bagOwner=id;bagPage=tab;
 if(!keep)bagIndex=-1;
 const h=q.party[id];
 const box=$('dialog'),sameTab=overlayName==='pack'&&box.dataset.tab===tab;
 const scroll=sameTab?box.scrollTop:0,bagScroll=sameTab?box.querySelector('.lootGrid')?.scrollTop:0;
 const nav='<div class="packNav">'+[['gear','장비'],['forge','조합'],['relics','유물 '+q.relics.length]].map(([key,label])=>actionBtn('packTab',label,tab===key?'current':'',key)).join('')+'</div>';
 const owners='<div class="who" role="group" aria-label="정비할 영웅">'+roster(q).map(ally=>actionBtn('owner',DB[ally.id].name+'<small>'+wornCount(ally)+'/3</small>',ally.id===id?'current':'',ally.id)).join('')+'</div>';
 let content='',title='원정대 정비';
 if(tab==='gear'){
  const equipped=GEAR_SLOTS.map(j=>h.gear[j]==null?
   actionBtn('wear','<span class="slotPlus" aria-hidden="true">+</span><span class="slotLabel">빈 장비 칸</span>','nothing emptyGear',j,true):
   gearCard(h.gear[j],j,true,q.phase==='shop')).join('');
  const items=q.bag.map((v,i)=>gearCard(v,i,false,false)).join('');
  content=owners+memberLine(q,h)+'<div class="subheading gearHeading">착용 장비 '+wornCount(h)+' / 3<span>'+(q.phase==='shop'?'누르면 무료 해제':'상점에서 해제 가능')+'</span></div><div class="itemGrid wearGrid">'+equipped+'</div>'+
  '<div class="subheading gearHeading">가방 · '+q.bag.length+'개<span id="gearHint" role="status"></span></div><div class="itemGrid lootGrid">'+(items||'<span class="emptyList">가방이 비어 있습니다.</span>')+'</div>';
 }else if(tab==='forge'){
  content=owners+'<p class="panelNote">가방과 선택한 영웅의 장비를 조합해요. 착용 중인 장비는 그 자리에서 강화돼요.</p>';
  content+='<div class="recipes">'+RECIPES.map(([a,b],n)=>{
   const plan=planRecipe(q,id,n),auto=plan?.some(v=>v.e);
   return actionBtn('combine','<span>'+ITEMS[a].name+' + '+ITEMS[b].name+'</span><div class="fused">'+itemCopy(ITEMS[n+3])+'</div><small>'+(plan?auto?'조합 후 착용':'조합 후 보관':'재료 부족')+'</small>','recipe',n,!plan)
  }).join('')+'</div>'
 }else{
  content='<p class="panelNote">이번 원정에서 획득한 유물은 모두 자동으로 적용됩니다.</p>'+
  '<div class="relicGrid">'+(q.relics.map(i=>'<div class="payRelic">'+itemCopy(relicDetails(q,i))+'</div>').join('')||'<span class="emptyList">정예전, 상점, 보물과 사건에서 유물을 찾을 수 있습니다.</span>')+'</div>';
 }
 panel('pack',q.phase==='shop'?'상점 · 무료 탈착':'가방 '+q.bag.length+' · 유물 '+q.relics.length,title,nav+content,actionBtn('back',q.phase==='shop'?'상점으로':'정비 완료','gold'));
 box.dataset.tab=tab;
 for(const b of box.querySelectorAll('.packNav button,.who button'))b.setAttribute('aria-pressed',String(b.classList.contains('current')));
 if(tab==='gear')showGearSelection();
 if(scroll)box.scrollTop=scroll;
 if(bagScroll&&box.querySelector('.lootGrid'))box.querySelector('.lootGrid').scrollTop=bagScroll;
}
function trackHTML(){
 return '<div class="trail">'+journey.path.map(i=>{
  const n=road.nodes[i],[label,key,tone]=TYPES[n.kind];
  return '<span style="color:'+tone+'">'+svg(key)+'<small>'+(n.kind==='boss'?DB[chapterInfo(journey).boss].name:label)+'</small></span>'
 }).join('')+'</div>';
}
function campaignTrack(q){
 const passed=q.phase==='clear'?5:q.room?.final||q.phase==='passage'?chapterOf(q):chapterOf(q)-1;
 return '<div class="campaignTrack" aria-label="모험 진행도">'+[...CHAPTERS,FINAL_GATE].map(({boss,name},i)=>{
  const done=i<passed,stage=i===4?'최종전':(i+1)+'장';
  return '<div class="milestone '+(done?'passed':i===passed?'current':'')+'" title="'+name+' · '+DB[boss].name+'">'+
   '<b>'+stage+'</b><div><canvas width="128" height="128" data-boss="'+boss+'" aria-hidden="true"></canvas>'+
   (done?'<i aria-label="격파">'+svg('check')+'</i>':'')+'</div><small>'+DB[boss].name+'</small></div>'
 }).join('')+'</div>';
}
function paintCampaign(){
 for(const c of $('dialog').querySelectorAll('[data-boss]')){
  drawBossFace(c.getContext('2d'),Number(c.dataset.boss),0,0,c.width);
 }
 const c=$('crossing');
 if(!c)return;
 const g=c.getContext('2d'),w=c.width,h=c.height,win=journey.phase==='clear';
 const realm=win?2:chapterOf(journey)+1;
 drawRealm(g,realm,w,h);
 const shade=g.createLinearGradient(0,0,w,0);
 shade.addColorStop(0,'#080c19ec');shade.addColorStop(.46,'#060b17b0');shade.addColorStop(.77,'#060b1720');shade.addColorStop(1,'#080c19a0');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 const party=roster(journey).map(m=>m.id);
 const ids=win?party:[(CHAPTERS[realm-1]||FINAL_GATE).boss];
 ids.forEach((id,i)=>{
  const frame=sprites[id][0],step=w*.4/ids.length;
  const height=win?Math.min(h*.76,step*1.35):h*.95;
  const x=win?w*.77+(i-(ids.length-1)/2)*step:w*.8;
  picture(g,frame,x,h*.98,height)
 });
}
function campaignBanner(heading,caption){
 return '<div class="crossing"><canvas id="crossing" width="1120" height="272" aria-hidden="true"></canvas>'+
  '<div><small>'+heading+'</small><strong>'+caption+'</strong></div></div>';
}
function runTotals(q){
 return '<div class="resInfo"><span>전투 승리<b>'+q.battles+'회</b></span><span>잃은 영웅<b>'+q.fallen+'명</b></span><span>유물<b>'+q.relics.length+'개</b></span></div>'
}
function records(){
 const q=journey;
 panel('records',chapterLabel(q)+' · 시드 '+seedString(),'원정 기록',campaignTrack(q)+trackHTML()+runTotals(q)+
  '<p class="panelNote">체력과 장비는 다음 전투에 이어집니다. 사망한 영웅의 장비는 사라집니다.</p>',
  actionBtn('giveup','원정 포기','outlined danger')+btnBack('계속하기'));
 paintCampaign()
}
function passage(){
 const q=journey,stage=chapterOf(q),last=stage===CHAPTERS.length,next=last?FINAL_GATE:CHAPTERS[stage];
 const destination=last?'최종전':'제'+(stage+1)+'장';
 const body=campaignBanner(destination+' · '+next.name,DB[next.boss].name)+campaignTrack(q)+
  '<p class="crossingHint">'+next.tip+'</p><p class="panelNote">영웅의 현재 체력과 장비, 금화, 유물이 그대로 이어집니다.</p>';
 panel('passage',chapterLabel(q)+' 돌파',DB[chapterInfo(q).boss].name+' 격파',body,
  actionBtn('menu','메인 메뉴')+actionBtn('advance',last?'최종전 준비':destination+' 진입','gold'),false);
 paintCampaign()
}
function finale(){
 const q=journey,ok=q.phase==='clear';
 const storyText=ok?campaignBanner('일식의 주인 격파','되찾은 여명')+
  '<p>검은 해가 저물고, 네 땅에 빛이 돌아왔습니다.</p>':
  '<p>'+((q.room.final||q.room.kind==='boss')?DB[q.room.final?ECLIPSE:chapterInfo(q).boss].name+' 앞':capName(q.room))+'에서 출전한 영웅이 모두 쓰러졌습니다.</p>';
 const body=storyText+campaignTrack(q)+runTotals(q)+
  '<p class="panelNote">도감에 등록한 영웅 '+book.heroes.length+'명과 장비 '+book.items.length+'개는 다음 원정에서도 고를 수 있습니다.</p>';
 panel('ending',chapterLabel(q)+' · 시드 '+seedString(),ok?'모험 완수':'원정대 전멸',body,
  actionBtn('same','같은 시드로 준비')+actionBtn('new','새 원정 준비','gold'),false);
 paintCampaign()
}
function retire(reroll=true){
 closeDialog();journey=null;storeQuest();
 if(reroll)seed=Math.floor(Math.random()*900000)+100000;
 showMenu();if(!reroll)openSetup();
}
function chapterGuide(){
 const end=journey&&mode==='prep'?actionBtn('giveup','원정 포기','outlined danger')+actionBtn('menu','메인 메뉴'):'';
 panel('chapterGuide',journey?chapterLabel(journey):'전 4장 · 최종 보스전','원정 안내','<div class="guide"><b>여정</b><div>대표 영웅과 장비를 정하면 무료 선택권 2회를 받습니다. 각 장의 7개 층과 보스전을 돌파하세요. 4장 보스 뒤에 기다리는 일식의 주인까지 쓰러뜨리면 모험을 완수합니다.</div>'+
 '<b>전투</b><div>영웅을 선택해 빈칸에 놓거나 자리를 교환합니다. 금색은 스킬을 쓸 수 있는 위치입니다. 전열 전용 사거리 1 영웅은 밀기와 당기기에 면역입니다. 이동 중 충돌하면 둘 다 다치고 이동 대상만 기절합니다.</div>'+
 '<b>영웅 등급</b><div>일반은 기본 시너지 2개, 희귀는 3개, 전설은 4개를 보유합니다. 원정대 레벨이 오르면 희귀·전설 영웅을 만날 확률이 높아집니다.</div>'+
 '<b>시너지</b><div>배치와 무관하게 출전 영웅만 셉니다. 같은 시너지 2명과 3명에서 효과를 얻고, 6명을 채우면 전용 기술이 자동으로 발동합니다.</div>'+
 '<b>문장</b><div>1~3장 보스 보상에서 장마다 한 개씩 고를 수 있습니다. 해당 시너지가 없는 영웅에게 장착하세요. 상점에서 해제하면 추가 시너지도 사라집니다.</div>'+
 '<b>정예</b><div>각 장에 서로 다른 정예가 2종씩 있습니다. 전투 전 ‘적 정보’로 적의 스킬을 확인하고 공격 예고에 맞춰 배치하세요.</div>'+
 '<b>보스</b><div>'+(journey?.room?.final?FINAL_GATE:chapterInfo(journey)).tip+' 예고 피해는 방어와 보호막을 적용하기 전입니다.</div>'+ 
 '<b>보상</b><div>승리 시 금화와 원정대 경험치를 받고 영웅 또는 장비 한 장을 고릅니다. 일반전은 기본 장비, 정예·보스전은 조합 장비가 나옵니다. 정예·장 보스전은 유물도 하나 더 고릅니다. 9종을 다 모으면 유물을 강화합니다.</div>'+
 '<b>성장</b><div>중복 영입은 경험치 +1입니다. 영웅은 3칸마다 레벨이 오릅니다. 원정대 레벨은 전투와 금화로 올리며 최대 6명까지 출전합니다.</div>'+
 '<b>생존</b><div>장이 바뀌어도 체력이 유지됩니다. 힐러와 장비, 유물로 체력을 회복하세요. 영웅이 죽으면 착용 장비도 사라집니다. 출전한 아군이 모두 죽으면 패배합니다.</div>'+
 '<b>장비</b><div>가방 장비를 빈칸으로 끌거나 장비와 빈칸을 차례로 누르세요. 재료를 길게 눌러 다른 재료에 겹치면 조합 결과가 보입니다. 장비 해제는 상점에서만 가능합니다.</div></div>',end+btnBack('확인'));
}
function dismissPanel(){
 if(['supply','reward','relic','passage','ending','event','shop'].includes(overlayName))return;
 if(overlayName==='traits'){backFromTraits();return}
 if(overlayName==='swapHire'){pendingRecruit=null;if(journey.phase==='shop')merchant();else rewards();return}
 if(overlayName==='rates'||overlayName==='emblems'){if(journey.phase==='shop')merchant();else rewards();return}
 if(overlayName==='replaceRun'){openSetup(true);return}
 if(overlayName==='setup')draft=null;
 if(overlayName==='result'){prepare();return}
 if(overlayName==='pack'){refreshAfterPack();return}
 closeDialog()
}
function actPanel(key,val){
 const q=journey,n=Number(val);
 switch(key){
  case 'back':dismissPanel();return;
  case 'traits':traitPanel();return;
  case 'trait':traitPanel(n);return;
  case 'traitHero':traitPanel(focusTrait,n);return;
  case 'codexHero':traitPanel(DB[n].tags[0],n);return;
  case 'replaceHero':completeRecruit(n);return;
  case 'share':{const inp=$('runNumber');inp.focus();inp.select();let copied=false;try{copied=document.execCommand('copy')}catch{}if(copied)$('dialog').querySelector('[data-action="share"]').textContent='복사 완료';return;}
  case 'leader':case 'equipment':chooseStart(key,n);return;
  case 'launch':if(overlayName==='replaceRun')launchRun();return;
  case 'menu':showMenu();return;
  case 'hero':
   if(q.phase==='supply')takeSupply(q,'hero',n,book);
   else if(q.phase!=='reward'||!q.loot.heroes.includes(n)||recruitChoice(n)||!rewardPick(q,n,book))return;
   break;
  case 'rewardGear':if(!rewardPick(q,n,book,'gear'))return;break;
  case 'claimRelic':if(!pickRelic(q,n))return;break;
  case 'rates':if(q.phase==='shop'||q.phase==='reward'&&q.loot.gear)rewardRates();return;
  case 'emblems':chooseEmblem();return;
  case 'takeEmblem':if(overlayName!=='emblems'||!rewardPick(q,n,book,'emblem'))return;break;
  case 'supplyItem':takeSupply(q,'gear',n,book);break;
  case 'reroll':
   if(overlayName==='shop'&&rerollShop(q)){
    clickSfx(true);storeQuest();mapDock();merchant();
   }
   return;
  case 'buy':{
   const sale=q.room.stock?.[n];
   if(q.phase!=='shop'||!sale||sale.sold||sale.price>q.gold)return;
   if(sale.type==='hero'&&recruitChoice(sale.id,n))return;
   if(purchase(q,n,book)){clickSfx(true);storeQuest();mapDock();merchant()}return;
  }
  case 'pack':openPack();return;
  case 'packTab':openPack(bagOwner,val);return;
  case 'owner':openPack(n,bagPage,true);return;
  case 'bagPick':
   bagIndex=n===bagIndex?-1:n;showGearSelection();
   if(bagIndex>=0&&document.activeElement?.matches(':focus-visible'))$('dialog').querySelector('.emptyGear:enabled')?.focus();
   return;
  case 'wear':wearFromBag(bagIndex,n);return;
  case 'detach':if(unequip(q,bagOwner,n)){storeQuest();openPack(bagOwner)}return;
  case 'combine':if(forge(q,bagOwner,n,book)){clickSfx(true);storeQuest();openPack(bagOwner,'gear')}return;
  case 'leave':q.phase='map';break;
  case 'event':if(!settleEvent(q,n,book))return;break;
  case 'advance':if(!advanceChapter(q))return;break;
  case 'giveup':panel('stop',chapterLabel(q),'원정을 포기할까요?','<p>현재 경로와 보유 영웅, 장비는 초기화됩니다. 도감 기록은 유지됩니다.</p>',actionBtn('back','취소')+actionBtn('new','원정 포기','outlined danger'));return;
  case 'same':retire(false);return;
  case 'new':retire();return;
  default:return;
 }
 clickSfx(true);storeQuest();showMap()
}
function stageFinish(){
 mode='result';$('phase').textContent='전투 종료';
 const victory=run.win;
 (victory?[330,415,494,659]:[330,247,196,164]).forEach((v,i)=>tone(v,.58,.05,'triangle',v,i*.11));
 settleFight(journey,run,book);storeQuest();showMap();
}

function updateIntent(team,t=null){
 const box=$('intentHUD'),plan=intentFor(team);
 box.hidden=!plan;if(!plan)return;
 const {source,id,rule,allies,victims,skill,power}=plan;
 const prep=t===null,remaining=Math.max(0,source.cast-Math.max(0,t??0));
 const textTime=n=>Number.isInteger(n/10)?n/10:(n/10).toFixed(1);
 const stalled=!victims.length,fronts=frontLine(allies).length;
 const row=source.r?'하단':'상단';
 const boss=id===BRAZIER||id===LORD;
 let risk,hint,other='첫 시전 '+textTime(rule.first)+'초 후 · 이후 '+textTime(rule.period)+'초마다';
 if(id===AXEMAN){
  risk=stalled?'회피 성공':row+' '+victims.length+'명 · 각 '+power+' 피해';
  hint=row+'을 비우면 집행관이 '+rule.stagger/10+'초간 기절합니다.';
 }else if(id===CANTOR){
  risk=stalled?'사제에게 반사':victims.length/2+'쌍 · 각 '+power+' 피해';
  hint='한 열에 한 명씩만 두면 사제가 대신 '+rule.rebound+' 피해를 받습니다.';
 }else if(id===CODEX){
  risk=stalled?'반사 · '+rule.rebound+' 피해':'중열 '+victims.length+'명 · 각 '+power+' 피해';
  hint='중열 피격 시 1.5초 기절합니다. 비우면 반사합니다.';
 }else if(id===BELLS){
  risk=stalled?'기사 기절 · 2.1초':'인접 '+victims.length+'명 · 각 '+power+' 피해';
  hint='같은 행의 영웅 사이를 한 칸 띄우세요.';
 }else if(id===STAG){
  risk=stalled?'돌진 회피':plan.balanced?'전열이 방어 · '+power+' 피해':row+' · 각 '+power+' 피해';
  hint=row+' 전열에 한 명을 두면 뒤쪽은 안전합니다.';
 }else if(id===SPIDER){
  risk=stalled?'반사 · '+rule.rebound+' 피해':'맨 뒤 2명 · 각 '+power+' 피해';
  hint='두 행의 맨 뒤 영웅이 같은 열이면 1.3초 기절합니다.';
 }else if(id===GENERAL){
  risk=stalled?'공격 회피':row+' '+victims.length+'명 · 각 '+power+' 피해';
  hint=row+' 영웅이 '+rule.power+' 피해를 나눠 받습니다.';
 }else if(id===ENGINE){
  risk=RANKS[source.charge]+' · '+(stalled?'거인 기절':'각 '+power+' 피해');
  hint='전열 → 중열 → 후열 순서입니다. 빈 열을 치면 기절합니다.';
 }else if(id===ABBESS){
  risk=stalled?'종소리 반사 · '+rule.rebound+' 피해':'홀로 선 '+victims.length+'명 · 각 '+power+' 피해';
  hint='같은 열에 둘씩 짝지으면 종소리가 반사됩니다.';
 }else if(id===THORN){
  risk=stalled?'공작 기절 · '+textTime(rule.stagger)+'초':'후열 '+victims.length+'명 · 각 '+power+' 피해';
  hint='후열을 비우세요. 피격 시 '+textTime(rule.bind)+'초간 기절합니다.';
 }else if(id===KAISER){
  risk=plan.balanced?(stalled?'참수령 회피':'전열만 · 각 '+power+' 피해'):
   (victims[0]?.r?'하단':'상단')+' '+victims.length+'명 · 각 '+power+' 피해';
  hint='두 행의 인원을 맞추면 전열만 '+rule.balanced+' 피해를 받습니다.';
 }else if(id===ECLIPSE){
  risk=stalled?'낙인 반사 · '+rule.rebound+' 피해':victims.length===2?'두 명 분담 · 각 '+power+' 피해':'혼자 '+power+' 피해';
  hint='대각선 두 칸을 번갈아 공격합니다. 둘 다 비우면 반사됩니다.';
  other=plan.enraged?'개기일식 · '+textTime(plan.period)+'초마다 낙인':'체력 절반 이하 · 낙인 주기 '+textTime(rule.quick)+'초';
 }else if(id===BRAZIER){
  risk='전원 · 각 '+power+' 피해';
  hint='상단 화로를 깨면 군주의 피해 감소 '+rule.reduction+'%가 사라집니다.';
  const strike=PATTERNS[LORD].power;
  other='2단계 · '+['전열이 비면 전원 '+strike+' 피해','전열 1명은 '+strike+' 피해 · 둘이면 '+strike/2+'씩','전열 2명이 '+strike+' 분담 · 각 '+strike/2+' 피해'][fronts];
 }else{
  risk=fronts?'전열 '+fronts+'명 · 각 '+power+' 피해':'전원 · 각 '+power+' 피해';
  hint='전열이 피해를 나눠 받습니다. 전열이 비면 모두가 맞습니다.';
  other=source.stun>t?'결계 파괴 · 군주 기절':'결계 파괴 · '+rule.period/10+'초마다 낙성 심판';
 }
 const safe=stalled&&!boss||plan.balanced;
 if(box.dataset.spell!==String(id)){
  box.dataset.spell=id;
  $('castIcon').innerHTML=svg(id>=WARDEN?'skull':id===AXEMAN?'battle':id===CANTOR?'link':id===BRAZIER?'sun':'crown');
 }
 box.style.setProperty('--omen',id>=ABBESS?DB[id].color:id===CANTOR?'#70f3df':id===LORD?'#ff815c':'#ffc473');
 box.classList.toggle('countered',safe&&allies.length>0);
 box.classList.toggle('imminent',!prep&&!safe&&remaining<=15);
 $('castName').textContent=skill;
 $('castTime').textContent=(prep?textTime(remaining)+'초 후':(remaining/10).toFixed(1)+'초');
 $('castRisk').textContent=allies.length?risk:'출전 영웅 없음';
 $('castAdvice').textContent=hint;
 const first=source.cast===(id===LORD?team[BRAZIER].death:0)+rule.first;
 $('castProgress').style.width=(prep?100:100*(1-remaining/(first?rule.first:plan.period)))+'%';
 $('foeRank').textContent=id===ECLIPSE?(plan.enraged?'2단계':'1단계'):id>=WARDEN?'정예':id>=ABBESS?'보스':boss?(id===BRAZIER?'1단계':'2단계'):'정예';
 $('foeTitle').textContent=DB[id].name;
 $('foeHP').textContent=source.hp+' / '+source.max;
 $('foeHint').textContent=other;
 $('foeGauge').style.width=(100*source.hp/source.max)+'%';
}
function stagePrep(){
 updateIntent(preview);
 const q=journey;
 $('modeSwitch').hidden=false;
 $('fieldXP').hidden=$('fieldFunds').hidden=!story;
 $('reset').querySelector('span:last-child').textContent=story?'추천 배치':'배치 초기화';
 $('reset').title=story?'현재 영웅을 추천 위치에 배치':'추천 배치로 돌아가기';
 $('retreat').hidden=story;
 $('game').classList.toggle('chapterFight',story);
 if(!story)return;
 q.layout=layout.slice();storeQuest();
 $('phase').textContent=q.room.final?'최종전 · '+DB[ECLIPSE].name:chapterOf(q)+'장 '+(q.room.kind==='boss'?'보스 · '+DB[chapterInfo(q).boss].name:capName(q.room));
 $('modeSwitch').innerHTML=svg('bag')+'가방 '+q.bag.length+' · 유물 '+q.relics.length;
 $('count').textContent=activeCount(q)+' / '+q.lvl;
 $('squadLabel').textContent='출전';
 $('fieldBalance').innerHTML=scoreLevel(q)+metal(q.gold);
 $('fieldXP').hidden=q.lvl>=6;
 $('fieldXP').innerHTML=xpPrice(q);
 describeXP($('fieldXP'),q);
 for(const id of HERO_IDS){
  const c=$('hero'+id),h=q.party[id];
  c.disabled=!h;
  c.classList.toggle('unready',!h);
  c.classList.toggle('benched',!!h&&!layout.includes(id));
  if(!h){c.querySelector('.cardName small').textContent='미영입';c.setAttribute('aria-label',DB[id].name+' · 미영입 · '+heroTraits(id))}
  const bar=c.querySelector('.livebar');
  if(h){
   c.querySelector('.cardName').hidden=true;
   const a=stats(q,h);c.classList.add('owned');bar.hidden=false;
   healthStyle(c,a.hp,a.max);
   bar.querySelector('.life').textContent=a.hp+'/'+a.max;
   bar.querySelector('em').style.width=(a.hp*100/a.max)+'%';
   bar.querySelector('.state').innerHTML='Lv.'+h.level+' <span>· </span>'+h.xp+'/3';
   bar.querySelector('div:last-child>span:first-child').textContent=DB[id].role;
  }
 }
}
function stageSeedPanel(){
 panel('seedRun',chapterLabel(journey),'전투 시드','<div class="seedEdit"><input id="runNumber" aria-label="원정 시드" readonly value="'+seedString()+'"></div><p>출발한 뒤에는 시드가 고정됩니다. 같은 영웅과 장비, 같은 선택과 배치로 진행하면 결과가 재현됩니다.</p>',actionBtn('share','시드 복사')+btnBack('확인'));
}
