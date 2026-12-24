
let audio=null,audioOn=true;
function enableAudio(){
 if(!audioOn)return;
 try{if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function tone(freq,duration,amp=.04,shape='sine',to=freq,delay=0){
 if(!audioOn||!audio||audio.state!=='running')return;
 let t=audio.currentTime+delay;
 const env=audio.createGain(),osc=audio.createOscillator();osc.type=shape;
 osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(env);env.connect(audio.destination);osc.start(t);osc.stop(t+duration+.015);
}
function clickSfx(ok=false){tone(ok?610:370,.092,.031,'triangle',ok?810:465);if(ok)tone(836,.12,.026,'sine',826,.046)}
function sounds(e){
 if(e.k==='trait'){
  if(e.lead){const f=[115,588,309,132,96,722,864,247][e.tag];tone(f,.42,.066,'triangle',f*.44);tone(f*1.5,.31,.045,'sine',f*1.2,.07)}
 }else if(e.k==='hit'){
  if(e.kind==='normal'){tone(e.a===8||e.a===2?367:153,.14,.047,'triangle',50);tone(740+e.b*11,.077,.014,'square',135)}
  else{tone(112,.26,.075,'triangle',31);tone(445,.11,.04,'sawtooth',88)}
 }else if(e.k==='cast'){
  if(e.a===CANTOR||e.a===ABBESS||e.a===BELLS){for(let i=0;i<3;i++)tone(395*(i+1),.65,.035/(i+1),'sine',392*(i+1),.03*i)}
  else if(e.a===ECLIPSE){[110,165,220,330].forEach((n,i)=>tone(n,.72,.047,'sine',n*.57,i*.062))}
  else if(e.a===AXEMAN||e.a===LORD||e.a===KAISER||e.a===ENGINE||e.a===GENERAL){tone(179,.45,.09,'triangle',34);tone(103,.32,.051,'sawtooth',48,.09)}
  else if(kindOf(e.a)===6){for(let i=0;i<4;i++)tone(1360+i*75,.11,.027,'sine',691,i*.044)}
  else if(e.a===4||e.a===0){[554,830,1108].forEach((n,i)=>tone(n,.36,.04,'sine',n,i*.064))}
  else tone(238,.26,.026,'square',592)
 }else if(e.k==='shatter'||e.k==='totality'){[740,554,330,111].forEach((n,i)=>tone(n,.49,.056,'triangle',n*.82,.055*i))}
 else if(e.k==='dead')tone(143,.29,.07,'triangle',41)
}
const seedString=()=>String(seed).padStart(6,'0'),seconds=t=>String(Math.floor(Math.max(0,t)/600)).padStart(2,'0')+':'+String(Math.floor(Math.max(0,t)/10)%60).padStart(2,'0');
const slotName=i=>(i<3?'상단 ':'하단 ')+RANKS[2-i%3];
const heroName=id=>DB[id].name+' · '+DB[id].role;
const rankText=d=>d.pos.map(n=>RANKS[n][0]).join('·')+'열';
const canCastAt=(id,i)=>DB[id].pos.includes(2-i%3);
const rankWarning=d=>d.frontOnly?'공격 불가':'스킬 잠김';
const healthStyle=(el,hp,max)=>{
 el.classList.toggle('critical',hp>0&&hp*4<=max);
 el.classList.toggle('wounded',hp>0&&hp*4>max&&hp*2<=max);
};
// Keep owned cards in a stable order when moving a unit between the board and bench.
let rosterPage=0;
function groupRoster(){
 const list=$('cards'),button=$('rosterPage');
 const own=story?roster(journey).map(h=>h.id):HERO_IDS;
 let ids;
 if(story){
  if(own.length<=6)rosterPage=0;
  button.hidden=own.length<=6;
  const bench=own.filter(id=>!layout.includes(id));
  ids=own.length<=6?[...new Set([...own,...HERO_IDS])].slice(0,6):
   rosterPage?bench:own.filter(id=>layout.includes(id));
  button.textContent=rosterPage?'출전 목록':'대기 '+bench.length+'명';
 }else{
  const pages=Math.ceil(own.length/6);
  button.hidden=false;rosterPage%=pages;button.textContent='영웅 '+(rosterPage+1)+'/'+pages+' ›';
  ids=HERO_IDS.slice(rosterPage*6,rosterPage*6+6);
 }
 for(const id of HERO_IDS)$('hero'+id).hidden=!ids.includes(id);
 ids.forEach((id,i)=>{
  const card=$('hero'+id);
  if(list.children[i]!==card)list.insertBefore(card,list.children[i]);
 });
}
function placementHelp(count){
 const hint=$('advice'),bad=layout.findIndex((id,i)=>id!==null&&!canCastAt(id,i));
 const cap=story?journey.lvl:6,bench=(story?roster(journey).length:6)-count;
 const picked=selection!==null;
 const wrong=bad>=0&&!picked&&destination<0;
 hint.classList.toggle('warning',wrong);
 if(picked){
  const d=DB[selection],swap=layout.indexOf(selection)<0&&count===cap;
  hint.textContent=d.name+' · '+rankText(d)+(swap?' 아군과 교체':' 추천');
 }else if(destination>=0)hint.textContent=slotName(destination)+' · 영웅 선택';
 else if(!count)hint.textContent='영웅을 한 명 이상 배치하세요';
 else if(wrong){
  const d=DB[layout[bad]];
  hint.textContent=d.name+' '+rankWarning(d)+' → '+rankText(d);
 }else if(story&&bench&&count<cap)hint.textContent='대기 '+bench+'명 · '+Math.min(bench,cap-count)+'명 더 출전 가능';
 else hint.textContent=story&&bench?'대기 '+bench+'명 · 아군과 교체':'끌거나 눌러서 배치';
}
function combatControls(){
 $('pause').innerHTML=freeze?svg('play')+'계속':svg('pause')+'일시정지';
 $('phase').textContent=freeze?'일시정지':story?capName(journey.room)+' 중':'전투 중';
 $('speed').textContent=rate+'배속';
 $('speed').setAttribute('aria-label','현재 '+rate+'배속, '+(rate===1?2:1)+'배속으로 변경');
 $('speed').classList.toggle('fast',rate!==1);
}
let timerNotice=0;
function notice(message){
 $('notice').textContent=message;$('notice').classList.add('on');clearTimeout(timerNotice);timerNotice=setTimeout(()=>$('notice').classList.remove('on'),1750)
}
function resetPick(){selection=null;destination=-1;hover=-1;hideTip()}
function put(id,pos){
 const prev=layout.indexOf(id);
 if(story&&!journey.party[id])return;
 if(story&&prev<0&&layout[pos]===null&&layout.filter(k=>k!==null).length>=journey.lvl){notice('출전 한도입니다. 아군과 교체하거나 원정대 레벨을 올리세요.');resetPick();updatePrep();return}
 if(prev===pos){selection=null;destination=-1;updatePrep();return}
 if(prev!==-1)layout[prev]=layout[pos];
 layout[pos]=id;if(story)rosterPage=0;clickSfx(true);
 resetPick();updatePrep()
}
function recall(id){
 if(story&&roster(journey).length-layout.filter(n=>n!==null).length>=3){notice('대기석 3칸이 가득 찼습니다.');resetPick();updatePrep();return}
 const i=layout.indexOf(id);if(i>=0)layout[i]=null;
 resetPick();clickSfx();updatePrep()
}
function select(id){
 if(mode!=='prep'||story&&!journey.party[id])return;
 if(destination>=0){put(id,destination);return}
 selection=selection===id?null:id;
 clickSfx();updatePrep();
}
function slotPress(i){
 if(mode!=='prep')return;
 const current=layout[i];
 if(selection!==null){
  if(current===selection)recall(selection);else put(selection,i);
 }else if(current!==null){
  if(destination>=0)put(current,destination);else select(current)
 }else{
  destination=destination===i?-1:i;clickSfx();updatePrep();
 }
}
function dropAt(x,y){
 const rect=board.getBoundingClientRect(),xx=x-rect.left,yy=y-rect.top;
 for(let i=0;i<6;i++){
  const b=slotBounds(i);
  if(yy>=b.top&&yy<b.bottom&&Math.abs(xx-b.cx)<=b.width*.5)return i;
 }
 return -1;
}
function grab(e,id){
 if(mode!=='prep'||e.button!==0||id===null||!e.isPrimary||drag||overlayName||story&&!journey.party[id])return;
 drag={id,p:e.pointerId,sx:e.clientX,sy:e.clientY,started:false,was:selection};
}
let ignoreClickUntil=0;
function moveGrab(e){
 if(!drag||e.pointerId!==drag.p)return;
 const ghost=$('dragSprite');const id=drag.id;
 if(!drag.started){
  if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6)return;
  drag.started=true;selection=id;destination=-1;updatePrep();
  ghost.hidden=false;const pic=sprites[id][0];
  ghost.width=pic.width;ghost.height=pic.height;
  ghost.getContext('2d').drawImage(pic,0,0);
  ghost.style.height=bodyH+'px';
 }
 e.preventDefault();const game=$('game').getBoundingClientRect();
 ghost.style.left=(e.clientX-game.left)+'px';ghost.style.top=(e.clientY-game.top)+'px';
 hover=dropAt(e.clientX,e.clientY);
}
function release(e,cancel=false){
 if(!drag||e&&e.pointerId!==drag.p)return;
 const old=drag;drag=null;$('dragSprite').hidden=true;
 if(!old.started)return;
 ignoreClickUntil=performance.now()+140;
 selection=old.was;hover=-1;
 if(!cancel&&e){
  const dest=dropAt(e.clientX,e.clientY);if(dest!==-1)return put(old.id,dest);
  const tray=$('cards').getBoundingClientRect();
  if(e.clientX>tray.left&&e.clientX<tray.right&&e.clientY>tray.top&&e.clientY<tray.bottom&&layout.includes(old.id))return recall(old.id);
 }
 updatePrep()
}
function initButtons(){
 $('crest').innerHTML=crest;
 document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=svg(n.dataset.icon));
 for(const id of HERO_IDS){
  const b=document.createElement('button');b.type='button';b.className='hero';b.id='hero'+id;
  const d=DB[id];b.style.setProperty('--clr',d.color);b.style.setProperty('--tier',heroGrade(id).color);
  b.innerHTML='<canvas class="portrait" data-id="'+id+'"></canvas><span class="role">'+svg(d.icon)+'</span><span class="mark">'+svg('check')+'</span><span class="gems">'+'<i></i>'.repeat(d.tier)+'</span><span class="rankHint"></span>'+traitNames(id)+'<span class="cardName">'+d.name+'<small>'+d.role+'</small></span><div class="livebar" hidden><div><b>'+d.name+'</b><span class="life"></span></div><i><em></em></i><div><span>'+d.skill+'</span><span class="state"></span></div></div>';
  b.onpointerdown=e=>grab(e,id);b.onclick=()=>select(id);
  $('cards').append(b);
  if(id>=6)continue;
  const s=document.createElement('button');s.className='slot';s.id='slot'+id;
  const chosen=e=>{const i=dropAt(e.clientX,e.clientY);return i<0?id:i};
  s.onpointerdown=e=>grab(e,layout[chosen(e)]);
  s.onpointerenter=s.onpointermove=e=>{if(!drag?.started&&e.pointerType==='mouse')hover=chosen(e)};
  s.onpointerleave=()=>{if(!drag?.started)hover=-1};
  s.onclick=e=>slotPress(e.detail===0?id:chosen(e));
  $('slots').append(s)
 }
 for(let i=0;i<TAGS.length;i++){
  const t=document.createElement('button'),tag=TAGS[i];t.className='tag';t.id='tag'+i;
  t.innerHTML='<span class="tagIcon">'+svg(tag.key)+'</span><span class="tagLabel">'+tag.name+'<strong></strong></span>';
  t.onpointerenter=e=>{if(e.pointerType==='mouse'&&!drag)showTip(i)};
  t.onpointerleave=e=>{if(e.pointerType==='mouse')hideTip()};
  t.onfocus=()=>{if(t.matches(':focus-visible'))showTip(i)};t.onblur=hideTip;
  t.setAttribute('aria-haspopup','dialog');t.onclick=()=>traitPanel(i);
  $('tags').append(t);
 }
}
let tipId=-1;
function hideTip(){
 $('popover').hidden=true;tipId=-1;
 for(const c of $('cards').querySelectorAll('.traitMatch'))c.classList.remove('traitMatch')
}
function showTip(i){
 if(overlayName||mode!=='prep')return;
 hideTip();const t=$('popover');tipId=i;paintTraitTip(i);
 t.hidden=false;
 const r=$('tag'+i).getBoundingClientRect(),box=$('game').getBoundingClientRect();
 t.style.left=clamp(r.x-box.x+(r.width-t.offsetWidth)/2,6,box.width-t.offsetWidth-10)+'px';
 t.style.top=Math.max(4,r.y-box.y-t.offsetHeight-7)+'px';
}
function updateSlots(){
 if(!$('slot0'))return;
 for(let i=0;i<6;i++){
  const s=$('slot'+i),id=layout[i];
  s.setAttribute('aria-label',slotName(i)+' · '+(id===null?'빈칸':heroName(id))+(selection===null?'':canCastAt(selection,i)?' · 스킬 사용 가능':' · '+rankWarning(DB[selection])));
  s.setAttribute('aria-pressed',String(destination===i||selection!==null&&id===selection));
  s.hidden=mode!=='prep';s.classList.toggle('piece',id!==null);
  const box=slotBounds(i);
  s.style.width=box.width+'px';s.style.left=box.cx+'px';
  s.style.height=(box.bottom-box.top)+'px';s.style.top=box.top+'px';
 }
}
function readout(){
 const d=DB[selection],v=story?stats(journey,journey.party[selection]):{hp:d.hp,power:d.atk},l=layout.indexOf(d.id),pos=d.pos.map(n=>RANKS[n]).join('·');
 const usable=l===-1||canCastAt(d.id,l),unitNow=preview[d.id];
 const tags='<button class="readTraits" type="button">'+traitNames(d.id)+'</button>';
 $('readout').innerHTML='<div class="bio"><b>'+d.name+'</b> '+d.role+' <small>'+heroGrade(d.id).name+'  /  '+tags+'</small></div>'+
 '<div class="stat"><span>체력 '+v.hp+'</span><span>공격 '+(unitNow?.power??v.power)+'</span><span>간격 '+((unitNow?.delay??d.delay)/10).toFixed(1)+'초</span><span>사거리 '+d.range+'</span></div>'+
 '<div class="spell">'+d.skill+' <span'+(usable?'':' style="color:#ffad8a"')+'>'+pos+(usable?'':' · '+rankWarning(d))+'</span></div><p>'+(d.passive?'<b class="passive">'+d.passive+'</b> · ':'')+d.desc+'</p>';
 $('readout').querySelector('.readTraits').onclick=()=>traitPanel(d.tags[0],d.id);
 $('remove').hidden=l<0;
}
function updatePrep(){
 $('game').classList.remove('inCombat');
 groupRoster();
 preview=starting(layout,story?teamSpec(journey):null);updateSlots();
 const count=layout.filter(v=>v!==null).length;
 $('count').textContent=count+' / 6';
 $('phase').textContent='전투 준비';$('seedText').textContent=seedString();$('seed').disabled=false;
 $('ready').hidden=selection!==null;$('details').hidden=selection===null;
 $('fighting').hidden=true;
 if(selection!==null)readout();
 $('squadLabel').textContent='영웅 편성';$('reset').hidden=false;
 placementHelp(count);
 $('battle').disabled=!count;
 for(const i of HERO_IDS){
  const card=$('hero'+i);const idx=layout.indexOf(i),used=idx!==-1;
  card.querySelector('.cardName small').textContent=DB[i].role;
  card.querySelector('.traitNames').outerHTML=traitNames(i);
  card.disabled=false;card.className='hero'+(used?' active':'')+(selection===i?' sel':'');
  card.setAttribute('aria-pressed',String(selection===i));card.setAttribute('aria-label',heroName(i)+' · '+heroGrade(i).name+(used?' · '+slotName(idx):' · 대기'));
  const d=DB[i],bad=used&&!canCastAt(i,idx),rank=card.querySelector('.rankHint');
  card.classList.toggle('misplaced',bad);
  rank.textContent=bad?rankWarning(d):rankText(d);
  rank.title=d.skill+' 사용 위치 · '+rankText(d);
  card.setAttribute('aria-label',card.getAttribute('aria-label')+' · '+heroTraits(i)+' · '+d.skill+' '+rankText(d)+(bad?' · '+rankWarning(d):''));
  card.querySelector('.mark').hidden=!used;card.querySelector('.cardName').hidden=false;card.querySelector('.livebar').hidden=true;
 }
 refreshTraits();
 stagePrep();
 paintPortraits($('cards'));
}

function heroState(u,t){
 if(!alive(u))return '사망';
 if(u.stun>Math.max(0,t))return '기절';
 if(!DB[u.id].pos.includes(u.p))return '잠김';
 switch(u.id){
  case 0: return u.shield?'보호막':u.charge+'/3';
  case 1:case 4:return u.cast<=t?'준비':((u.cast-t)/10).toFixed(1)+'초';
  case 2:return u.charge+'/3';
  case 3:return u.charge+'/50';
  case 5:return u.spent?'사용함':'대기';
  default:return u.cast<=t?'준비':((u.cast-t)/10).toFixed(1)+'초';
 }
}
function eventText(e){
 const a=DB[e.a],b=DB[e.b];
 if(e.k==='shatter')return '<b>화로 파괴</b> · 군주 기절';
 if(e.k==='totality')return '<b>개기일식</b> · 낙인 주기 단축';
 if(e.k==='evaded')return '<b>회피 성공</b> · '+a.name+' 기절';
 if(e.k==='echo')return '<b>반사 성공</b> · '+a.name+' 피해 '+e.num;
 if(e.k==='fatigue')return '소진 피해 '+e.num;
 if(e.k==='dead')return '<b class="'+(b.foe?'foe':'')+'">'+b.name+'</b> 쓰러짐';
 if(e.k==='trait')return '<b style="color:'+TAGS[e.tag].color+'">'+TAGS[e.tag].name+'</b> '+TAGS[e.tag].ultimate;
 if(e.k==='combo')return '<b>'+a.name+'</b> 연격 +'+e.num;
 if(e.k==='miss')return '<b class="foe">'+a.name+'</b> 대상 없음';
 if(e.k==='immune')return '<b>'+b.name+'</b> · '+b.passive;
 if(e.k==='move')return '<b>'+b.name+'</b> '+RANKS[e.bp]+' → '+RANKS[e.dest];
 if(e.k==='bump')return '<b>'+b.name+'</b> · '+DB[e.block].name+' 충돌';
 if(e.k==='cast')return '<b class="'+(a.foe?'foe':'')+'">'+a.name+'</b> '+(e.skill||a.skill);
 return '';
}
function updateCombat(t){
 updateIntent(shown,t);
 $('clock').textContent=seconds(t);
 const enemies=shown.filter(u=>alive(u)&&isFoe(u.id)).length;
 const status='남은 적 '+enemies+'명';
 if($('advice').textContent!==status)$('advice').textContent=status;
 $('fightLabel').textContent=t>=450?'소진 피해':'자동 전투';
 $('count').textContent=shown.filter(s=>alive(s)&&!isFoe(s.id)).length+' / '+layout.filter(s=>s!==null).length;
 for(const i of HERO_IDS){
  let u=shown[i];if(!u)continue;
  const card=$('hero'+i);card.classList.toggle('fallen',!alive(u));
  healthStyle(card,u.hp,u.max);
  card.querySelector('.life').textContent=u.hp+'/'+u.max;
  card.querySelector('em').style.width=u.hp*100/u.max+'%';
  card.querySelector('.state').textContent=heroState(u,t);
 }
 const recent=run.events.filter(e=>e.t<=t&&['cast','move','bump','immune','dead','fatigue','miss','shatter','totality','evaded','echo','combo'].includes(e.k)||e.t<=t&&e.k==='trait'&&e.lead).slice(-3);
 $('lastAction').innerHTML=recent.length?recent.map(e=>'<p><span>'+seconds(e.t)+'</span>'+eventText(e)+'</p>').join(''):'<p>두 진영이 맞섭니다.</p>';
 for(;lastSound+1<run.events.length&&run.events[lastSound+1].t<=t;){lastSound++;const ev=run.events[lastSound];if(t-ev.t<2)sounds(ev)}
}
function labelTracks(events){
 const lanes=Array.from({length:DB.length},()=>[-100,-100,-100,-100]);
 for(const ev of events)if(ev.k==='hit'||ev.k==='heal'||ev.k==='ward'){
  const times=lanes[ev.b];let lane=times.findIndex(t=>ev.t-t>=8);
  if(lane<0)lane=times.indexOf(Math.min(...times));
  times[lane]=ev.t;ev.track=lane;
 }
}
function startBattle(){
 if(!layout.some(n=>n!==null))return;
 closeDialog();resetPick();enableAudio();$('notice').classList.remove('on');
 if(story){journey.layout=layout.slice();journey.rolling=true;storeQuest()}
 $('modeSwitch').hidden=true;$('fieldXP').hidden=true;$('fieldFunds').hidden=true;
 $('game').classList.add('inCombat');
 run=simulate(layout,story?battleSeed(journey):seed,story?teamSpec(journey):null);labelTracks(run.events);mode='fight';elapsed=-7;rate=1;freeze=false;lastTick=-100;lastSound=-1;shown=run.initial;
 updateSlots();$('seed').disabled=true;
 $('ready').hidden=true;$('details').hidden=true;$('fighting').hidden=false;
 $('squadLabel').textContent='아군 생존';$('reset').hidden=true;
 $('advice').classList.remove('warning');
 const teamSize=layout.filter(n=>n!==null).length;
 $('cards').style.setProperty('--team',teamSize);
 $('cards').classList.toggle('few',teamSize<=3);
 combatControls();
 $('rosterPage').hidden=true;
 for(const id of HERO_IDS){
  let c=$('hero'+id),inUse=!!shown[id];c.hidden=!inUse;c.disabled=true;
  c.querySelector('.livebar div:last-child>span:first-child').textContent=DB[id].skill;
  c.className='hero '+(inUse?'live active':'standby');
  c.querySelector('.mark').hidden=true;c.querySelector('.cardName').hidden=inUse;c.querySelector('.livebar').hidden=!inUse;
 }
 paintPortraits($('cards'));updateCombat(-7);tone(205,.33,.078,'triangle',110);tone(392,.43,.056,'sine',267,.065);
}
function prepare(){
 closeDialog();resetPick();mode='prep';rosterPage=0;run=null;shown=null;elapsed=-7;freeze=false;rate=1;updatePrep();
}
function togglePause(){
 if(mode!=='fight'||overlayName)return;
 freeze=!freeze;
 combatControls();
}
let previousFocus=null;
function showDialog(name,html,caption){
 hideTip();overlayName=name;
 previousFocus=document.activeElement;
 const box=$('dialog');box.innerHTML=html;box.scrollTop=0;box.setAttribute('aria-label',caption);$('overlay').hidden=false;
 for(const node of document.querySelectorAll('header,#field,#dock,#journeyDock,#mainMenu'))node.inert=true;
 box.focus({preventScroll:true});
 if($('close'))$('close').onclick=closeDialog;
}
function closeDialog(){
 if(!overlayName)return;
 endGear();
 overlayName='';$('overlay').hidden=true;delete $('dialog').dataset.page;
 for(const el of document.querySelectorAll('header,#field,#dock,#journeyDock,#mainMenu'))el.inert=false;
 if(previousFocus&&!previousFocus.disabled)previousFocus.focus({preventScroll:true});
 previousFocus=null;
}
const closer=()=>'<button class="close" id="close" aria-label="닫기">'+svg('close')+'</button>';
function outcome(){
 if(story){stageFinish();return}
 mode='result';const n=run.end.filter(z=>z&&!isFoe(z.id)),survive=n.filter(alive),win=run.win;
 const title=win?'전투 승리':'원정 실패';
 $('phase').textContent='전투 종료';
 let html='<div class="victory '+(win?'':'loss')+'">'+svg(win?'trophy':'shield')+'<span class="kicker">월영 성채</span><h2 class="result">'+title+'</h2></div>'+
 '<div class="resInfo"><span>전투 시간<b>'+(run.tick/10).toFixed(1)+'초</b></span><span>아군 생존<b>'+survive.length+' / '+n.length+'</b></span><span>처치한 적<b>'+run.end.filter(z=>z&&isFoe(z.id)&&!z.hp).length+' / 3</b></span></div>'+
 '<div class="resParty">'+n.map(z=>'<figure class="'+(z.hp?'':'fallen')+'"><canvas class="portrait" data-id="'+z.id+'"></canvas><figcaption>'+DB[z.id].name+' · '+(z.hp||'사망')+'</figcaption></figure>').join('')+'</div>'+
 '<div class="actions"><button id="again" class="outlined">'+svg('reset')+'같은 전투 반복</button><button id="return" class="gold">재정비</button></div>';
 showDialog('result',html,title);
 $('dialog').querySelectorAll('.portrait').forEach(c=>portrait(c,+c.dataset.id));
 $('again').onclick=startBattle;$('return').onclick=prepare;
 const steps=win?[330,415,494,659]:[330,247,196,164];steps.forEach((hz,i)=>tone(hz,.66,.05,'triangle',hz,i*.118));
}
function guide(){
 if(story){chapterGuide();return}
 showDialog('guide',closer()+'<span class="kicker">월영 성채</span><h2>전투 안내</h2>'+
 '<div class="guide"><b>영웅 편성</b><div>영웅 1~6명을 왼쪽 두 행에 배치하세요. 영웅을 끌거나 선택한 뒤 칸을 누릅니다. 아군이 있으면 서로 자리를 바꿉니다.</div>'+
 '<b>스킬 위치</b><div>영웅을 고르면 금색으로 표시된 열에서 고유 스킬을 쓸 수 있습니다. 영웅을 회수하려면 선택 후 배치 해제를 누르세요.</div>'+
 '<b>공격 거리</b><div>기본 거리는 1입니다. 양쪽에서 각자 앞에 있는 생존자 수를 더하고, 다른 행이면 1을 더합니다. 사거리 안에서 같은 행의 앞쪽을 먼저 공격합니다.</div>'+
 '<b>강제 이동</b><div>전열 전용 사거리 1 영웅은 밀기와 당기기에 면역입니다. 그 외 영웅은 이동한 위치의 스킬 조건을 따릅니다. 목적지가 막히면 둘 다 피해 18을 받고 이동 대상만 1.5초간 기절합니다.</div>'+
 '<b>자동 전투</b><div>시너지는 시작할 때 고정됩니다. 45초부터 양쪽 모두 점차 커지는 피해를 받습니다. 아군이 전멸하면 패배합니다.</div></div>'+
 '<div class="actions"><button class="gold" id="gotit">확인</button></div>','전투 안내');
 $('gotit').onclick=closeDialog;
}
function seedDialog(){
 if(!['map','prep'].includes(mode))return;
 if(story&&journey){stageSeedPanel();return}
 showDialog('seed',closer()+'<h2>전투 시드</h2><p>같은 시드로 같은 선택을 하면 결과가 재현됩니다.<br>원정 시드로 경로와 보상 후보가 결정됩니다.</p>'+
 '<div class="seedEdit"><input type="text" id="seedInput" inputmode="numeric" maxlength="6" value="'+seedString()+'" aria-label="시드 숫자"><button class="tool" id="roll" aria-label="무작위 시드">'+svg('dice')+'</button><button class="tool" id="copySeed" aria-label="시드 복사">'+svg('copy')+'</button></div>'+
 '<div class="actions"><button class="outlined" id="discard">취소</button><button class="gold" id="accept">적용</button></div>','전투 시드');
 const inp=$('seedInput');inp.oninput=()=>{inp.value=inp.value.replace(/\D/g,'');$('accept').disabled=$('copySeed').disabled=!inp.value};
 $('roll').onclick=()=>{inp.value=String(Math.floor(Math.random()*900000)+100000);inp.oninput()};
 $('copySeed').onclick=async()=>{
  inp.value=inp.value.padStart(6,'0');inp.focus();inp.select();
  let ok=false;try{await navigator.clipboard.writeText(inp.value);ok=true}catch{try{ok=document.execCommand('copy')}catch{}}
  if(ok)$('copySeed').innerHTML=svg('check')
 };
 $('discard').onclick=closeDialog;$('accept').onclick=()=>{seed=+inp.value;$('seedText').textContent=seedString();closeDialog();if(story)showMap()};
 inp.onkeydown=e=>{if(e.key==='Enter')$('accept').click()};
}

let prevTime=0,motion=0;
function loop(ts){
 const delta=prevTime===0?0:clamp((ts-prevTime)/1000,0,.18);prevTime=ts;
 if(!overlayName&&!document.hidden&&(!freeze||mode==='prep')){
  motion+=delta*(mode==='fight'?rate:1);
  if(mode==='fight'){
   elapsed+=delta*10*rate;
   const tick=Math.min(run.tick,Math.floor(elapsed));
   if(lastTick!==tick){
    shown=tick<0?run.initial:run.frames[tick];lastTick=tick;updateCombat(tick)
   }
   if(elapsed>=run.tick+10)outcome()
  }
 }
 drawScene(motion);requestAnimationFrame(loop);
}
function bind(){
 $('scoutFoes').onclick=scoutFoes;
 $('synHint').onclick=()=>traitPanel();
 $('rosterPage').onclick=()=>{
  rosterPage=story?1-rosterPage:(rosterPage+1)%Math.ceil(HEROES.length/6);
  resetPick();updatePrep();
 };
 initButtons();
 $('battle').onclick=startBattle;$('reset').onclick=()=>{resetPick();if(story){lineUp(journey);layout=journey.layout.slice()}else layout=HOME.slice();clickSfx(true);updatePrep()};
 $('remove').onclick=()=>recall(selection);$('cancel').onclick=()=>{resetPick();updatePrep()};
 $('pause').onclick=togglePause;$('speed').onclick=()=>{rate=rate===1?2:1;combatControls()};
 $('retreat').onclick=prepare;$('help').onclick=guide;$('seed').onclick=seedDialog;
 $('overlay').onclick=e=>{if(e.target===$('overlay')&&overlayName!=='result')dismissPanel()};
 $('sound').onclick=()=>{audioOn=!audioOn;$('sound').innerHTML=svg(audioOn?'sound':'muted');$('sound').setAttribute('aria-pressed',String(audioOn));if(audioOn){enableAudio();clickSfx(true)}else if(audio)audio.suspend().catch(()=>{})};
 $('sound').setAttribute('aria-pressed','true');
 if(!document.fullscreenEnabled)$('expand').hidden=true;
 $('expand').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{notice('전체 화면을 지원하지 않는 브라우저입니다.')}};
 document.addEventListener('fullscreenchange',()=>{$('expand').innerHTML=svg(document.fullscreenElement?'shrink':'expand')});
 document.addEventListener('click',e=>{if(e.detail>0&&performance.now()<ignoreClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
 window.addEventListener('pointerdown',e=>{
  ignoreClickUntil=0;if(!e.target.closest('.tag'))hideTip();
  if(!e.target.closest('#field,#cards,#orders,header,#overlay,.textButton')&&mode==='prep'&&!drag){resetPick();updatePrep()}
 },true);
 window.addEventListener('pointermove',moveGrab,{passive:false});
 window.addEventListener('pointerup',e=>release(e));
 window.addEventListener('pointercancel',e=>release(e,true));
 $('field').addEventListener('click',e=>{if(mode==='prep'&&!e.target.closest('.slot')&&!drag){resetPick();updatePrep()}});
 window.addEventListener('keydown',e=>{
  if(overlayName&&e.key==='Tab'){
   const buttons=Array.from($('dialog').querySelectorAll('button:enabled,input:enabled,a[href]')).filter(n=>n.getClientRects().length);
   const from=document.activeElement;
   if(!buttons.length){e.preventDefault();return}
   if(from===$('dialog')||(e.shiftKey?from===buttons[0]:from===buttons.at(-1))){
    e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus();
   }
   return;
  }
  if(e.repeat)return;
  if(e.key==='Escape'){
   if(gearDrag){e.preventDefault();endGear();return}
   if(overlayName==='result')prepare();
   else if(overlayName)dismissPanel();
   else if(mode==='prep'){release(null,true);resetPick();updatePrep()}
   else togglePause();
  }
  if(overlayName||e.target.tagName==='INPUT')return;
  if(e.code==='Space'&&!(document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))){
   e.preventDefault();if(mode==='fight')togglePause();else if(mode==='prep'&&selection===null)startBattle();
  }
 });
 document.addEventListener('visibilitychange',()=>{prevTime=0;if(document.hidden){endGear();release(null,true);if(mode==='fight'&&!freeze&&!overlayName)togglePause()}});
 window.addEventListener('blur',()=>{endGear();release(null,true)});
}
async function boot(){
 await Promise.all(Object.entries(FILES).map(async([k,uri])=>{const img=new Image();img.src=uri;await img.decode();art[k]=img}));
 $('menuScenery').append(art.menu);
 cacheSprites();bind();rescale();startJourney();
 new ResizeObserver(rescale).observe($('field'));
 drawScene(0);$('splash').hidden=true;requestAnimationFrame(loop);
}
boot().catch(err=>{console.error(err);$('splash').textContent='전장을 열 수 없습니다. 파일을 다시 열어 주세요.'});
