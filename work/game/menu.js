// A pending selection belongs to the menu. Only launching a run writes it to the save.
let draft=null;
const hasRun=()=>!!journey&&!['loss','clear'].includes(journey.phase);
function savedLocation(q){
 const where=q.room?.final?'최종전':chapterOf(q)+'장';
 if(q.phase==='passage')return DB[q.lead].name+' · '+where+' 돌파 · '+(q.chapter===4?'최종전':(chapterOf(q)+1)+'장')+' 앞';
 const phase={supply:'무료 선택',battle:'전투 준비',shop:'상점',treasure:'보물',event:'사건',reward:'승리 보상',relic:'유물 선택'};
 const step=q.phase==='map'?(q.path.length===8?'보스전 앞':q.path.length+'층 진입 전'):
  (!q.room?.final&&q.room?(q.room.floor===8?'보스전':q.room.floor+'층')+' · ':'')+(q.rolling?'전투 중':phase[q.phase]);
 return DB[q.lead].name+' · '+where+' '+step;
}
function bindMenu(){
 $('menuCrest').innerHTML=crest.replaceAll('brass','menuBrass');
 $('newGame').onclick=()=>{clickSfx();openSetup()};
 $('continueRun').onclick=()=>{
  if(!journey)return;
  seed=journey.seed;starter=journey.lead;token=journey.item;clickSfx(true);showMap();
 };
 $('practice').onclick=()=>{
  story=false;fieldTop();layout=HOME.slice();prepare();clickSfx()
 };
 $('collection').onclick=()=>{clickSfx();collectionPanel()};
}
function showMenu(){
 closeDialog();resetPick();endGear();
 story=true;mode='menu';freeze=false;run=null;shown=null;rate=1;draft=null;
 if(journey)seed=journey.seed;
 $('game').classList.remove('onMap','chapterFight','inCombat');
 $('game').classList.add('onTitle');
 $('mainMenu').hidden=false;
 $('dock').hidden=$('journeyDock').hidden=$('travel').hidden=$('intentHUD').hidden=true;
 $('notice').classList.remove('on');$('seed').disabled=false;
 const resume=hasRun();
 const saved=$('continueRun');
 saved.hidden=!journey;
 saved.querySelector('b').textContent=resume?'이어하기':'지난 원정 결과';
 if(resume)$('newGame').before(saved);else $('newGame').after(saved);
 $('continueRun').classList.toggle('primary',resume);$('newGame').classList.toggle('primary',!resume);
 $('saveDetails').textContent=resume?savedLocation(journey):'';
 $('help').title='원정 안내';$('help').setAttribute('aria-label','원정 안내');
}
function leaveMenu(){
 $('mainMenu').hidden=true;$('game').classList.remove('onTitle');draft=null;
 const help=story?'원정 안내':'전투 안내';
 $('help').title=help;$('help').setAttribute('aria-label',help);
}
function collectionPanel(){
 const heroes='<div class="codexList">'+HEROES.map(d=>'<button data-action="codexHero" data-val="'+d.id+'" class="bookHero '+(book.heroes.includes(d.id)?'':'dim')+'">'+gradeLabel(d.id)+portraitHTML(d.id)+'<b>'+d.name+' · '+d.role+'</b>'+traitNames(d.id)+'</button>').join('')+'</div>';
 const gear='<div class="itemGrid">'+ITEMS.map(d=>{
  const known=book.items.includes(d.id);
  const note=known||d.trait!=null?d:{...d,text:'획득 또는 조합 시 해금'};
  return '<div class="itemSwap'+(known?'':' dim')+'">'+itemCopy(note)+'</div>';
 }).join('')+'</div>';
 panel('codex','영웅 '+book.heroes.length+' / '+HEROES.length+' · 장비 '+book.items.length+' / '+ITEMS.length,'수집 도감',heroes+gear,btnBack('닫기'));
}
function startChoice(d,hero){
 const owned=(hero?book.heroes:book.items).includes(d.id);
 const desc=hero?heroGrade(d.id).name+' · '+d.role+' · '+rankText(d)+' · '+heroTraits(d.id)+' · '+d.skill+' · '+d.desc:d.text;
 const explain=owned?desc:'미리보기 · '+desc+' · '+(hero?'원정 중 영입하면 해금':'획득하거나 조합하면 해금');
 const visual=hero?portraitHTML(d.id):'<canvas class="portrait itemPortrait" data-id="'+d.id+'"></canvas>';
 const card='<span class="setupPicture" style="--ink:'+d.color+'">'+visual+(hero?gradeLabel(d.id):'')+'</span>'+
  '<span class="pickMark">'+svg(owned?'check':'lock')+'</span>'+
  '<span class="pickLabel"><b>'+d.name+'</b>'+(hero?'<small>'+(owned?d.role:'미해금')+'</small>':'')+'</span>';
 return '<button class="startPick'+(owned?'':' locked')+'" aria-controls="'+(hero?'leaderInfo':'gearInfo')+'" data-action="'+(hero?'leader':'equipment')+'" '+(hero?'data-leader="'+d.id+'" ':'')+'data-val="'+d.id+'" aria-label="'+d.name+' · '+explain+'" title="'+explain+'">'+card+'</button>';
}
function setupSide(hero){
 const options=hero?HEROES:START_ITEMS;
 const count=options.filter(d=>(hero?book.heroes:book.items).includes(d.id)).length;
 const title=hero?'대표 영웅':'시작 장비';
 return '<section class="setupColumn '+(hero?'leaderPane':'gearPane')+'" aria-label="'+title+'">'+
  '<div class="setupHeading">'+svg(hero?'crown':'bag')+'<h3>'+title+'</h3><small>'+count+' / '+options.length+' 해금</small></div>'+
  '<div class="setupOptions">'+options.map(d=>startChoice(d,hero)).join('')+'</div>'+
  '<div class="loadout" id="'+(hero?'leaderInfo':'gearInfo')+'" aria-live="polite"></div></section>';
}
function updateSetup(){
 const h=DB[draft.peekHero??draft.hero],item=START_ITEMS[draft.peekItem??draft.item];
 const heroPreview=draft.peekHero!=null,itemPreview=draft.peekItem!=null;
 for(const b of $('dialog').querySelectorAll('.startPick')){
  const hero=b.dataset.action==='leader',id=+b.dataset.val;
  const on=id===(hero?draft.hero:draft.item);
  b.classList.toggle('previewing',id===(hero?draft.peekHero:draft.peekItem));
  b.setAttribute('aria-pressed',String(on));
 }
 const info=(id,preview,name)=>{
  const box=$(id),title=box.closest('.setupColumn').querySelector('.setupHeading small');
  title.dataset.progress??=title.textContent;
  title.textContent=preview?'출발 선택 · '+name:title.dataset.progress;
  box.classList.toggle('previewing',preview);
  return preview?'<b class="peekBadge">'+svg('lock')+'미리보기</b>':'';
 };
 const heroBadge=info('leaderInfo',heroPreview,DB[draft.hero].name);
 const itemBadge=info('gearInfo',itemPreview,START_ITEMS[draft.item].name);
 $('leaderInfo').innerHTML=heroBadge+'<strong>'+h.name+' '+gradeLabel(h.id)+'</strong><span>'+h.role+' · '+rankText(h)+' · '+h.skill+'</span><button class="starterTags" data-action="codexHero" data-val="'+h.id+'">'+traitNames(h.id)+'</button><p>'+h.desc+'</p>';
 const gearHint=itemPreview?'원정에서 획득하거나 조합하면 해금됩니다.':DB[draft.hero].name+'의 첫 번째 장비 칸에 장착됩니다.';
 $('gearInfo').innerHTML=itemBadge+'<strong>'+item.name+'</strong><span>'+item.text+'</span><p>'+gearHint+'</p>';
 $('depart').title=DB[draft.hero].name+' · '+START_ITEMS[draft.item].name+' 장착 후 출발';
}
function openSetup(restore=false){
 if(!restore||!draft){
  draft={hero:book.heroes.includes(starter)?starter:0,item:START_ITEMS[token]&&book.items.includes(token)?token:0,
   code:journey?String(100000+Math.floor(Math.random()*900000)):seedString()};
 }
 const controls='<div class="setupControls"><label class="runCode" for="seedInput">시드 <input id="seedInput" type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="원정 시드" value="'+draft.code+'"></label>'+
  '<button id="roll" class="outlined" aria-label="무작위 시드" title="무작위 시드">'+svg('dice')+'</button></div>';
 const actions=controls+'<span class="setupFree">시작 후 영웅·장비 무료 선택 <b>2회</b></span>'+
  '<button class="outlined" data-action="back">뒤로</button><button class="gold" id="depart">'+svg('camp')+'시작</button>';
 panel('setup',book.heroes.length<HEROES.length||START_ITEMS.some(d=>!book.items.includes(d.id))?'잠긴 카드도 눌러서 설명을 볼 수 있어요':'전 4장 · 최종 보스전','원정 준비','<div class="setupSides">'+setupSide(true)+setupSide(false)+'</div>',actions);
 updateSetup();
 const input=$('seedInput'),start=$('depart');
 start.disabled=!draft.code;
 input.oninput=()=>{
  input.value=input.value.replace(/\D/g,'').slice(0,6);
  draft.code=input.value;start.disabled=!draft.code;
 };
 $('roll').onclick=()=>{input.value=String(100000+Math.floor(Math.random()*900000));input.oninput();clickSfx()};
 start.onclick=()=>{
  if(!hasRun()){launchRun();return}
  panel('replaceRun','진행 중인 원정 · '+savedLocation(journey),'새 원정을 시작할까요?',
   '<p>현재 원정 진행 상황이 새 원정으로 교체됩니다.<br>수집 도감은 유지됩니다.</p>',actionBtn('back','돌아가기')+actionBtn('launch','새 원정 시작','gold'));
 };
}
function chooseStart(key,id){
 const hero=key==='leader';
 if(!draft||overlayName!=='setup'||(hero?!HERO_IDS.includes(id):!START_ITEMS[id]))return;
 const preview=hero?'peekHero':'peekItem';
 if((hero?book.heroes:book.items).includes(id)){
  draft[hero?'hero':'item']=id;delete draft[preview];
 }else if(draft[preview]===id)delete draft[preview];
 else draft[preview]=id;
 clickSfx();updateSetup();
}
function launchRun(){
 if(!draft||!/^\d{1,6}$/.test(draft.code)||!book.heroes.includes(draft.hero)||!START_ITEMS[draft.item]||!book.items.includes(draft.item))return;
 if(hasRun()&&overlayName!=='replaceRun')return;
 starter=draft.hero;token=draft.item;seed=Number(draft.code);
 journey=freshRun(seed,starter,token);storeQuest();clickSfx(true);showMap();
}
