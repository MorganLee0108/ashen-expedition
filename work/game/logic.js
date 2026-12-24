// Positions are absolute. p=0 is the front for either army; r=0 is the upper lane.
const RANKS=['전열','중열','후열'], ROLES=['일반','희귀','전설'];
const HERO_TIERS=ROLES.map((name,i)=>({tier:i+1,name,traits:i+2,price:[10,16,24][i],color:['#d1d8e8','#52c8ff','#ffbd57'][i]}));
const TRAIT_STEPS=[2,3,6],TRAIT_MAX=TRAIT_STEPS.at(-1);
const HOME=[null,1,null,2,null,0];
// Count only deployed heroes. Neither row nor slot changes trait strength.
const TAGS=[
 ['인간','crown','#ffcf78','인간이 받는 기본 공격 피해 −5','아군 전원 시작 보호막 +24','황금 쇠뇌','지원 포탑이 적 하나에 154 피해',10,14,154,1],
 ['엘프','leaf','#6ceaa7','엘프 공격력 +5','엘프 공격 간격 20% 감소','천궁의 비','모든 적에 화살 5발 × 52 피해',16,32,52,5],
 ['검사','sword','#ff9076','체력 절반 이하인 적에게 검사 기본 공격 +12','검사 3번째 기본 공격마다 추가 피해 26','섬광 검무','적을 추적해 68 피해로 6연속 참격',21,38,68,6],
 ['비술사','star','#c6a4ff','비술사 스킬 위력 +10','비술사 스킬 위력 총 +20','별의 심판','유성 낙하로 모든 적에 340 피해',24,40,340,1],
 ['야수','paw','#ffb177','야수 피격 피해 −4','체력 절반 이하인 야수 공격력 +14','달빛 늑대','늑대가 돌진해 모든 적에 296 피해',15,32,296,1],
 ['명사수','bow','#ffe991','명사수 공격력 +5','명사수 3번째 기본 공격마다 피해 2배','결정적 한 발','체력 비율이 가장 낮은 적에 370 피해',18,34,370,1],
 ['서리','snow','#87dfff','적 기본 공격 간격 10% 증가','적 기본 공격 간격 총 20% 증가','빙하 감옥','모든 적에 244 피해와 1.2초 기절',26,41,244,1],
 ['기계','gear','#73d9e6','기계 영웅 시작 보호막 +30','기계 영웅 스킬 위력 +18','공중 폭격','무인기가 미사일 5발 × 66 피해',13,31,66,5]
].map(([name,key,color,two,three,ultimate,text,first,period,power,hits],id)=>{
 const steps=[two,three,ultimate+' · '+period/10+'초마다 '+text];
 return {id,name,key,color,steps,ultimate,first,period,power,hits,need:TRAIT_STEPS[0],level:TRAIT_MAX,desc:steps.map((s,i)=>TRAIT_STEPS[i]+'명 · '+s).join(' / ')};
});
const DB=[
 ['브란','탱커',240,14,16,1,[0,7],[0],'방패벽','전열에서만 공격합니다. 기본 공격 3회 피격 시 4초간 보호막 38.','shield','#6aacf5'],
 ['레아','전사',175,21,13,2,[0,2],[0],'횡베기','5초마다 각 행에서 가장 앞선 적 1명씩을 베어 32의 피해를 줍니다.','sword','#f28a57'],
 ['이든','궁수',105,17,11,4,[1,6],[2],'관통 화살','기본 공격 3회마다 대상이 있는 행 전체에 30의 피해를 줍니다.','bow','#79dfa9'],
 ['루네','마법사',95,12,18,4,[1,3],[1],'불기둥','기본 공격 시 마나 +20, 피격 시 +10. 마나 50으로 적이 가장 많은 열에 피해 42를 줍니다.','wand','#c395ff'],
 ['미라','힐러',115,9,17,3,[3,0],[1,2],'봉합','5초마다 자신을 포함해 체력 비율이 가장 낮은 아군 1명의 체력을 34 회복합니다.','cross','#ffe7a1'],
 ['녹스','암살자',125,19,10,2,[1,2,3,5],[0,1],'처형','체력 비율이 가장 낮은 적이 절반 이하가 되면 피해 58을 줍니다. 전투당 1회 발동합니다.','daggers','#df93ff'],
 ['사슬지기','',185,14,17,1,[],[0,1,2],'갈고리','',null,'#ff945b'],
 ['방패망자','',175,17,16,1,[],[0,1,2],'방패 밀기','',null,'#f58c57'],
 ['뼈궁수','',90,13,15,4,[],[0,1,2],'뼈 화살','',null,'#ff8768']
].map(([name,role,hp,atk,delay,range,tags,pos,skill,desc,icon,color],id)=>{
 const frontOnly=id<6&&range===1&&pos.length===1&&pos[0]===0;
 return {id,name,role,hp,atk,delay,range,tags,pos,skill,desc,icon,color,foe:id>=6,frontOnly,
  passive:frontOnly?'강제 이동 면역':''};
});
DB.push({id:9,name:'잿불 군주',role:'',hp:560,atk:24,delay:16,range:4,tags:[],pos:[0,1,2],skill:'파멸의 종',desc:'',foe:true,color:'#ffa441'});
for(let i=6;i<=8;i++)DB.push({...DB[i],id:i+4});
const LORD=9,AXEMAN=13,CANTOR=14,BRAZIER=15;
const ABBESS=16,THORN=17,KAISER=18,ECLIPSE=19;
const kindOf=id=>id>=10&&id<=12?id-4:id;
for(const [id,name,hp,atk,delay,range,skill,color] of [
 [AXEMAN,'도끼 집행관',305,23,18,2,'단두의 일격','#ff9c54'],
 [CANTOR,'장송 사제',254,17,16,4,'장송곡','#5ae7d9'],
 [BRAZIER,'심장 화로',185,0,0,0,'화로 폭발','#ffbf57'],
 [ABBESS,'침묵의 수녀장',880,26,16,4,'고독의 종','#73e7ff'],
 [THORN,'가시 공작',4040,60,15,4,'가시 감옥','#bded71'],
 [KAISER,'흑철 황제',4680,71,16,4,'제국의 참수령','#ff9254'],
 [ECLIPSE,'일식의 주인',5100,56,15,4,'일식의 낙인','#dfabff']
])DB.push({id,name,role:'',hp,atk,delay,range,tags:[],pos:[0,1,2],skill,desc:'',foe:true,color});
const WARDEN=20,PENITENT=21,LANTERN=22,CODEX=23,BELLS=24,
 ROOT=25,WOLF=26,SPORE=27,STAG=28,SPIDER=29,
 GUARD=30,RIFLE=31,SMITH=32,GENERAL=33,ENGINE=34;
const CHAPTER_FOES=[
 {ranks:[6,7,8],elites:[AXEMAN,CANTOR]},
 {ranks:[WARDEN,PENITENT,LANTERN],elites:[CODEX,BELLS]},
 {ranks:[ROOT,WOLF,SPORE],elites:[STAG,SPIDER]},
 {ranks:[GUARD,RIFLE,SMITH],elites:[GENERAL,ENGINE]}
];
for(const [id,name,hp,atk,delay,range,skill,desc,color] of [
 [WARDEN,'성소 파수병',186,15,17,1,'수호의 인장','전투 시작 시 최대 체력이 가장 낮은 동료에게 보호막 40을 부여합니다.','#8ec9ff'],
 [PENITENT,'속죄 수도사',139,18,15,2,'속죄의 쇠사슬','기본 공격 2회마다 대상을 1초 동안 기절시킵니다.','#aca9f5'],
 [LANTERN,'등불 시종',104,11,17,4,'혼불 봉헌','3초마다 남은 체력 비율이 가장 낮은 적군 한 명을 35 회복합니다.','#60fbe5'],
 [CODEX,'금서지기',386,19,16,4,'침묵의 서','중열을 공격해 1.5초간 기절시킵니다. 중열이 비면 금서지기에게 반사됩니다.','#66edff'],
 [BELLS,'쌍종 기사',435,22,17,2,'공명의 종','같은 행에서 앞뒤로 붙은 영웅들을 공격합니다. 사이를 한 칸 띄우면 기절합니다.','#ffcb7c'],
 [ROOT,'고목 망령',197,16,16,1,'나무껍질','체력이 절반 이하로 떨어지면 한 번만 보호막 55를 얻습니다.','#bdde75'],
 [WOLF,'가시 늑대',141,15,12,2,'피의 추적','2.6초 후부터 4초마다 체력 비율이 가장 낮은 영웅을 덮쳐 24 피해를 줍니다.','#d1ff7b'],
 [SPORE,'독갓 버섯',120,10,18,4,'포자 구름','3초 후부터 5초마다 맞은편 행의 영웅 모두에게 17 피해를 줍니다.','#b4ed54'],
 [STAG,'백골 사슴',456,24,16,3,'영혼 쇄도','맞은편 행으로 돌진합니다. 전열로 막으면 전열만 약한 피해를 받습니다.','#aeffde'],
 [SPIDER,'거미 여왕',413,21,15,4,'포획 그물','두 행의 맨 뒤 영웅이 같은 열에 있으면 둘을 묶습니다. 어긋나면 반사됩니다.','#d2fd5d'],
 [GUARD,'철갑 근위병',220,21,16,1,'갑옷 분쇄','기본 공격 3회마다 대상의 보호막을 깨고 20 피해를 줍니다.','#ff9574'],
 [RIFLE,'화약 사수',136,17,17,4,'관통 사격','3.2초 후부터 5초마다 같은 열의 영웅을 관통해 각각 27 피해를 줍니다.','#ffb681'],
 [SMITH,'전쟁 대장장이',179,19,17,2,'전장의 담금질','2초 후부터 4초마다 살아 있는 적군 전체의 공격력을 5씩 높입니다.','#ffc358'],
 [GENERAL,'홍련 장군',515,28,16,3,'군단의 창','맞은편 행에 창을 던집니다. 그 행을 비우거나 여러 명이 피해를 나눠 받으세요.','#ff8364'],
 [ENGINE,'용광로 거인',548,27,18,3,'과열 방출','전열, 중열, 후열을 차례로 공격합니다. 빈 열을 맞히면 거인이 기절합니다.','#ffab4a']
])DB.push({id,name,hp,atk,delay,range,skill,desc,color,foe:true,tags:[],pos:[0,1,2],role:CHAPTER_FOES.some(set=>set.elites.includes(id))?'정예':'일반'});
// Keep existing unit ids stable for earlier saves.
const SERA=35,KAEL=36,ORDIN=37,GROM=38,THEO=39,RIN=40,BOLT=41,LIV=42,DOREN=43,UR=44,NEVE=45,ARA=46,BELLE=47,KIRO=48;
for(const [id,name,role,hp,atk,delay,range,tags,pos,skill,desc,icon,color,first,period,summary] of [
 [SERA,'세라','힐러',124,9,17,3,[0,3,2],[1,2],'구급 약병','부상자 둘을 각각 24 회복합니다.','cross','#81e8ad',38,56,'아군 두 명 회복'],
 [KAEL,'카엘','검객',159,21,12,2,[1,2,4],[0,1],'잔영 베기','앞의 적을 두 번 베어 각각 22 피해를 줍니다.','daggers','#6ae4dc',34,44,'단일 대상 2연타'],
 [ORDIN,'오르딘','성기사',220,19,16,1,[0,2,3,7],[0],'태양의 서약','앞의 적에게 42 피해를 주고 보호막 34를 얻습니다.','shield','#ffce64',31,47,'공격과 자기 보호막'],
 [GROM,'그롬','전사',224,18,15,1,[4,6],[0],'야수의 포효','한 행에 32 피해를 주고 보호막 22를 얻습니다.','paw','#ffac80',35,50,'한 행 강타 · 보호막'],
 [THEO,'테오','사수',112,18,12,4,[4,5,1],[2],'사냥꾼의 표식','체력 비율이 가장 낮은 적에게 44 피해를 줍니다.','bow','#ffa15a',36,43,'약해진 적 저격'],
 [RIN,'린','마법사',113,13,16,4,[6,7,2],[1,2],'눈꽃 톱니','맨 앞 적에게 36 피해를 주고 1초간 기절시킵니다.','snow','#83dfff',37,54,'단일 공격 · 기절'],
 [BOLT,'볼트','탱커',238,14,17,1,[7,4],[0],'강철 압축','자신에게 보호막 46을 부여합니다.','gear','#e4b96d',24,45,'주기적인 보호막'],
 [LIV,'리브','궁수',106,19,12,4,[1,5,6],[2],'서리 화살','각 행의 맨 뒤 적에게 37 피해를 줍니다.','bow','#87dcff',35,47,'양쪽 후방 저격'],
 [DOREN,'도렌','포수',155,18,16,3,[5,7,0],[1,2],'산탄포','맨 앞 적과 같은 열의 적들에게 47 피해를 줍니다.','battle','#ffb765',41,51,'한 열 포격'],
 [UR,'우르','탱커',252,15,18,1,[4,6,3],[0],'동토의 수호','아군 전열에 각각 보호막 36을 부여합니다.','shield','#abe9ff',25,53,'전열 전체 보호막'],
 [NEVE,'네브','검객',172,20,13,2,[2,6,7,5],[0,1],'빙검난무','한 행에 45 피해를 주고 0.7초간 기절시킵니다.','sword','#7bd9ff',32,49,'한 행 공격 · 기절'],
 [ARA,'아라','힐러',128,10,17,4,[3,4,6,1],[1,2],'겨울숲의 축복','부상자 둘을 각각 26 회복합니다.','cross','#a3edcd',42,56,'부상자 두 명 회복'],
 [BELLE,'벨','사수',117,22,14,4,[0,5],[2],'갑주 파쇄탄','맨 앞 적의 보호막을 제거한 뒤 48 피해를 줍니다.','bow','#ff9076',30,48,'보호막 파괴 · 저격'],
 [KIRO,'키로','포격수',126,18,13,4,[4,5,7],[1,2],'검은 깃 미사일','남은 적들에게 20 피해의 미사일을 총 3발 발사합니다.','gear','#c8a2ff',39,51,'유도탄 3발']
]){
 const frontOnly=range===1;
 DB.push({id,name,role,hp,atk,delay,range,tags,pos,skill,desc:period/10+'초마다 '+desc,icon,color,first,period,summary,frontOnly,foe:false,passive:frontOnly?'강제 이동 면역':''});
}
const HEROES=DB.filter(d=>!d.foe),HERO_IDS=HEROES.map(d=>d.id);
// Only innate traits determine a hero's tier and price.
for(const d of HEROES)d.tier=HERO_TIERS.find(g=>g.traits===d.tags.length).tier;
const heroGrade=id=>HERO_TIERS[DB[id].tier-1];
const isFoe=id=>DB[id]?.foe===true;
const traitMembers=TAGS.map(t=>HEROES.filter(d=>d.tags.includes(t.id)));
// All times are in tenths of a second. Only one pattern is active per encounter.
const PATTERNS={
 [AXEMAN]:{first:35,period:50,power:52,stagger:20},
 [CANTOR]:{first:35,period:45,power:38,rebound:60},
 [BRAZIER]:{first:60,period:60,power:32,stagger:20,reduction:75},
 [LORD]:{first:40,period:50,power:96},
 [ABBESS]:{first:36,period:46,power:53,rebound:80},
 [THORN]:{first:40,period:48,power:76,bind:12,stagger:22},
 [KAISER]:{first:38,period:45,power:104,balanced:58},
 [ECLIPSE]:{first:36,period:41,quick:27,power:182,rebound:105},
 [CODEX]:{first:27,period:43,power:43,bind:15,rebound:80},
 [BELLS]:{first:31,period:40,power:25,stagger:21},
 [STAG]:{first:27,period:42,power:66,blocked:22,stagger:18},
 [SPIDER]:{first:30,period:38,power:41,bind:13,rebound:90},
 [GENERAL]:{first:27,period:38,power:114,stagger:16},
 [ENGINE]:{first:23,period:24,power:43,stagger:18}
};
const diagonalCells=[[2,3],[0,5]];
const heroCell=u=>u.r*3+2-u.p;
const frontLine=allies=>allies.filter(u=>u.p===0);
// Combat, the placement preview and the countdown all read the same live formation.
function intentFor(team){
 const source=alive(team[AXEMAN])?team[AXEMAN]:alive(team[CANTOR])?team[CANTOR]:
  team[BRAZIER]&&alive(team[LORD])?(alive(team[BRAZIER])?team[BRAZIER]:team[LORD]):team.find(u=>alive(u)&&u.id>=ABBESS&&PATTERNS[u.id]);
 if(!source)return null;
 const id=source.id,rule=PATTERNS[id],allies=team.filter(u=>alive(u)&&!isFoe(u.id));
 let victims=[],power=rule.power,cells=[],balanced=false;
 const enraged=id===ECLIPSE&&source.hp*2<=source.max;
 const period=enraged?rule.quick:rule.period;
 if(id===AXEMAN){
  cells=[0,1,2].map(p=>3*source.r+p);
  victims=allies.filter(u=>u.r===source.r);
 }else if(id===CANTOR){
  victims=allies.filter(u=>allies.some(z=>z.r!==u.r&&z.p===u.p));
 }else if(id===CODEX||id===ENGINE){
  const p=id===CODEX?1:source.charge%3;
  cells=[2-p,5-p];victims=allies.filter(u=>u.p===p);
 }else if(id===BELLS){
  victims=allies.filter(u=>allies.some(z=>z.r===u.r&&Math.abs(z.p-u.p)===1));
 }else if(id===STAG||id===GENERAL){
  const line=allies.filter(u=>u.r===source.r),front=frontLine(line);
  if(id===STAG&&front.length){
   victims=front;power=rule.blocked;balanced=true;
  }else{
   cells=[0,1,2].map(i=>source.r*3+i);victims=line;
   if(id===GENERAL&&victims.length)power/=victims.length;
  }
 }else if(id===SPIDER){
  const last=[0,1].map(r=>allies.filter(u=>u.r===r).sort((x,y)=>y.p-x.p)[0]);
  if(last[0]&&last[1]&&last[0].p===last[1].p)victims=last;
 }else if(id===ABBESS){
  victims=allies.filter(u=>!allies.some(z=>z.r!==u.r&&z.p===u.p));
 }else if(id===THORN){
  cells=[0,3];victims=allies.filter(u=>u.p===2);
 }else if(id===KAISER){
  const top=allies.filter(u=>!u.r).length;
  balanced=top*2===allies.length;
  if(balanced){victims=frontLine(allies);power=rule.balanced}
  else victims=allies.filter(u=>u.r===Number(top*2<allies.length));
 }else if(id===ECLIPSE){
  cells=diagonalCells[Number(source.spent)];
  victims=allies.filter(u=>cells.includes(heroCell(u)));
  if(victims.length)power/=victims.length;
 }else if(id===BRAZIER)victims=allies;
 else{
  victims=frontLine(allies);
  if(victims.length)power/=victims.length;
  else victims=allies;
 }
 if(!cells.length)cells=victims.map(heroCell);
 return {id,source,allies,victims,cells,power,rule,balanced,enraged,period,skill:id===LORD?'낙성 심판':id===ECLIPSE&&source.spent?'월식의 낙인':DB[id].skill};
}
function heroTags(id,source){
 const member=source?.party?.[id];
 return member?equippedTags(member):source?.statsById?.[id]?.tags??DB[id].tags;
}
function synergies(layout,source=null){
 const counts=Array(TAGS.length).fill(0);
 for(const id of new Set(layout))if(id!=null)for(const t of heroTags(id,source))counts[t]++;
 return counts;
}
const enemyFirst={[LANTERN]:30,[WOLF]:26,[SPORE]:30,[RIFLE]:32,[SMITH]:20};
function starting(layout,spec=null,counts=synergies(layout,spec)){
 const us=Array(spec?DB.length:Math.max(9,...layout.map(id=>(id??0)+1))).fill(null);
 function add(id,r,p,mods={}){
  const d=DB[id];
  us[id]={id,r,p,tags:d.tags,hp:d.hp,max:d.hp,power:d.atk,guard:0,leech:0,amp:0,brace:0,
   shield:0,expires:mods.shield?1000:-1,stun:-1,ready:d.delay,charge:0,cast:d.first??PATTERNS[id]?.first??enemyFirst[id]??(kindOf(id)===8?60:50),spent:false,damage:0,heal:0,death:-1,lastRow:r,...mods}
 }
 layout.forEach((id,i)=>{
  if(id===null)return;
  add(id,Math.floor(i/3),2-i%3,spec?.statsById[id]);
  const u=us[id],d=DB[id],active=(k,n=2)=>counts[k]>=n&&u.tags.includes(k);
  u.delay=d.delay;
  const shield=(counts[0]>=3?24:0)+(active(7)?30:0);
  if(shield){u.shield+=shield;u.expires=1000}
  if(active(1))u.power+=5;
  if(active(1,3))u.delay=u.ready=Math.round(d.delay*.8);
  if(active(2,3))u.combo=0;
  if(active(3))u.amp+=counts[3]>=3?20:10;
  if(active(4))u.guard+=4;
  if(active(5))u.power+=5;
  if(active(5,3))u.aim=0;
  if(active(7,3))u.amp+=18;
 });
 if(spec)for(const foe of spec.monsters)add(foe.id,foe.r,foe.p,{...foe,max:foe.hp});
 else{add(6,0,0);add(7,1,0);add(8,0,2)}
 if(counts[6]>=2)for(const u of us)if(u&&isFoe(u.id))u.delay=u.ready=Math.round(DB[u.id].delay*(counts[6]>=3?1.2:1.1));
 return us;
}
const alive=u=>u&&u.hp>0;
const teamOrder=(a,b)=>(isFoe(a.id))-(isFoe(b.id))||a.r-b.r||a.p-b.p||a.id-b.id;
function frontCount(us,u){return us.reduce((n,z)=>n+(alive(z)&&(isFoe(u.id))===(isFoe(z.id))&&u.r===z.r&&z.p<u.p?1:0),0)}
function distance(us,u,v){return 1+frontCount(us,u)+frontCount(us,v)+Number(u.r!==v.r)}
function adversaries(us,u){return us.filter(z=>alive(z)&&((isFoe(u.id))!==(isFoe(z.id)))).sort((a,b)=>(a.r!==u.r)-(b.r!==u.r)||a.p-b.p)}
function target(us,u){
 if(!alive(u)||(DB[u.id].frontOnly&&u.p!==0))return null;
 return adversaries(us,u).find(z=>distance(us,u,z)<=DB[u.id].range)||null;
}
function seedRng(seed){
 let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}
}
// Integer tenths of a second. Presentation consumes immutable snapshots and their events.
function simulate(layout,seed,spec=null){
 if(!layout.some(n=>n!==null))throw Error('아군이 없습니다.');
 const syn=synergies(layout,spec),us=starting(layout,spec,syn),events=[],frames=[],random=seedRng(seed);
 const snapshot=()=>us.map(s=>s?{...s}:null);
 const initial=snapshot();let tick=0,win=false;
 function emit(k,a,b,data={}){events.push({k,t:tick,a:a?.id,b:b?.id,ar:a?.r,ap:a?.p,br:b?.r,bp:b?.p,...data})}
 function hurt(a,b,num,kind){
  if(!alive(b))return;
  let hit=Math.max(1,num+(kind==='skill'?a.amp:0));
  if(b.id===LORD&&alive(us[BRAZIER])&&kind!=='fatigue')hit=Math.max(1,Math.floor(hit*(100-PATTERNS[BRAZIER].reduction)/100));
  if(kind!=='fatigue')hit=Math.max(1,hit-b.guard-(kind==='collision'?b.brace:0));
  if(kind==='normal'&&syn[0]>=2&&b.tags.includes(0))hit=Math.max(1,hit-5);
  const blocked=kind==='fatigue'?0:Math.min(hit,b.shield);
  b.shield-=blocked;hit=Math.min(b.hp,hit-blocked);b.hp-=hit;
  if(a)a.damage+=hit;
  emit('hit',a,b,{num:hit,kind,blocked});
  if(!b.hp){
   b.death=tick;emit('dead',a,b);
   if(b.id===BRAZIER&&alive(us[LORD])){
    const lord=us[LORD];lord.stun=tick+PATTERNS[BRAZIER].stagger;
    lord.cast=tick+PATTERNS[LORD].first;emit('shatter',lord,b);
   }else if(b.id===LORD&&alive(us[BRAZIER])){
    const fire=us[BRAZIER];fire.hp=0;fire.death=tick;emit('dead',b,fire);
   }
   return;
  }
  if(b.id===ECLIPSE&&b.hp*2<=b.max&&(b.hp+hit)*2>b.max){
   b.cast=Math.min(b.cast,tick+PATTERNS[ECLIPSE].quick);emit('totality',b,b);
  }
  if(b.id===ROOT&&!b.spent&&b.hp*2<=b.max&&kind!=='fatigue'){
   b.spent=true;b.shield+=55;b.expires=1000;
   emit('cast',b,b);emit('ward',b,b,{num:55});
  }
  if(kind==='normal'){
   if(b.id===0)b.charge=Math.min(3,b.charge+1);
   if(b.id===3)b.charge=Math.min(50,b.charge+10);
  }
 }
 function shift(a,b,delta){
  const dest=b.p+delta;
  if(dest<0||dest>2||!alive(b))return;
  // The hit has already landed. Resist displacement before checking the destination for collisions.
  if(DB[b.id].frontOnly){emit('immune',a,b,{dest});return}
  const block=us.find(z=>alive(z)&&(isFoe(z.id))===(isFoe(b.id))&&z.p===dest&&z.r===b.r);
  if(block){
   emit('bump',a,b,{dest,block:block.id});b.stun=tick+15;
   hurt(a,b,18,'collision');hurt(a,block,18,'collision');
  }else{emit('move',a,b,{dest});b.p=dest;}
 }
 function swing(a,b){
  const d=DB[a.id];let atk=a.power;
  if(a.tags.includes(2)&&syn[2]>=2&&b.hp*2<=b.max)atk+=12;
  if(a.tags.includes(4)&&syn[4]>=3&&a.hp*2<=a.max)atk+=14;
  if(a.aim!==undefined&&++a.aim===3){a.aim=0;emit('combo',a,b,{num:atk});atk*=2}
  if(a.combo!==undefined&&++a.combo===3){
   a.combo=0;atk+=26;emit('combo',a,b,{num:26});
  }
  a.ready=tick+(a.delay??d.delay);a.lastRow=b.r;
  emit('attack',a,b);hurt(a,b,atk,'normal');
  if(a.leech&&a.hp<a.max&&alive(a)){
   const n=Math.min(a.max-a.hp,a.leech);a.hp+=n;a.heal+=n;emit('heal',a,a,{num:n});
  }
  if(a.id===PENITENT||a.id===GUARD){
   if(++a.charge===(a.id===PENITENT?2:3)){
    a.charge=0;
    if(alive(b)){
     emit('cast',a,b);
     if(a.id===PENITENT)b.stun=Math.max(b.stun,tick+10);
     else{b.shield=0;hurt(a,b,20,'skill')}
    }
   }
  }
  if(a.id===2||kindOf(a.id)===7)a.charge=Math.min(a.charge+1,3);
  if(a.id===3)a.charge=Math.min(a.charge+20,50);
  if(kindOf(a.id)===7&&a.charge===3){
   a.charge=0;if(alive(b)&&b.p<2){emit('cast',a,b);shift(a,b,1)}
  }
 }
 function weakest(group){
  if(!group.length)return null;
  group.sort((a,b)=>a.hp*b.max-b.hp*a.max||a.p-b.p);
  const v=group[0];const tied=group.filter(z=>z.hp*v.max===v.hp*z.max&&z.p===v.p);
  return tied.length===1?v:tied[Math.floor(random()*tied.length)];
 }
 function castPattern(a){
  if(tick<a.cast)return;
  const plan=intentFor(us);if(!plan||plan.source!==a||!plan.allies.length)return;
  const {victims,cells,rule,skill,power}=plan;
  a.cast=tick+plan.period;
  if(a.id===ECLIPSE)a.spent=!a.spent;
  if(a.id===ENGINE)a.charge=(a.charge+1)%3;
  emit('cast',a,victims[0]||a,{skill,cells,power,missed:!victims.length});
  if(victims.length){
   for(const v of victims){
    hurt(a,v,power,'skill');
    if(rule.bind&&alive(v))v.stun=Math.max(v.stun,tick+rule.bind);
   }
  }else if(rule.stagger){
   a.stun=tick+rule.stagger;
   emit('evaded',a,a);
  }else if(rule.rebound){
   emit('echo',a,a,{num:rule.rebound});
   hurt(null,a,rule.rebound,'echo');
  }
 }
 function heroSkill(a){
  const d=DB[a.id];if(tick<a.cast)return;
  const foes=adversaries(us,a),friends=us.filter(z=>alive(z)&&!isFoe(z.id));
  if(!foes.length)return;
  const healers=a.id===SERA||a.id===ARA;
  const injured=healers?friends.filter(z=>z.hp<z.max).sort((x,y)=>x.hp*y.max-y.hp*x.max||x.id-y.id).slice(0,2):[];
  if(healers&&!injured.length)return;
  const main=healers?injured[0]:a.id===THEO?weakest(foes):a.id===BOLT||a.id===UR?a:foes[0];
  const ward=(v,base)=>{
   const n=base+a.amp;
   v.shield=Math.max(n,v.shield);v.expires=tick+44;
   emit('ward',a,v,{num:n});
  };
  const strike=(v,base,stun=0)=>{
   hurt(a,v,base,'skill');if(stun&&alive(v))v.stun=Math.max(v.stun,tick+stun)
  };
  a.cast=tick+d.period;
  emit('cast',a,main);
  switch(a.id){
   case SERA:case ARA:
    for(const z of injured){
     const n=Math.min(z.max-z.hp,(a.id===SERA?24:26)+a.amp);a.heal+=n;z.hp+=n;emit('heal',a,z,{num:n})
    }break;
   case KAEL:strike(main,22);strike(main,22);break;
   case ORDIN:strike(main,42);ward(a,34);break;
   case GROM:for(const v of foes)if(v.r===main.r)strike(v,32);ward(a,22);break;
   case THEO:strike(main,44);break;
   case RIN:strike(main,36,10);break;
   case BOLT:ward(a,46);break;
   case LIV:for(const r of [0,1]){const z=foes.filter(u=>u.r===r).at(-1);if(z)strike(z,37)}break;
   case DOREN:for(const v of foes)if(v.p===main.p)strike(v,47);break;
   case UR:for(const v of frontLine(friends))ward(v,36);break;
   case NEVE:for(const v of foes)if(v.r===main.r)strike(v,45,7);break;
   case BELLE:main.shield=0;strike(main,48);break;
   case KIRO:for(let i=0;i<3;i++){
    const pool=foes.filter(alive);if(!pool.length)break;strike(pool[i%pool.length],20)
   }break;
  }
 }
 // Independent, deterministic support actions. Summons neither occupy a tile nor count as survivors.
 const ultimates=TAGS.filter(t=>syn[t.id]>=t.level);
 function triggerTraits(){
  for(const trait of ultimates){
   const {id,first,period,power,hits}=trait;
   if(tick<first)continue;
   const seq=(tick-first)%period;
   if(seq>=hits)continue;
   const enemies=us.filter(u=>alive(u)&&isFoe(u.id));
   if(!enemies.length||!us.some(u=>alive(u)&&!isFoe(u.id)))break;
   const priority=enemies.slice().sort((a,b)=>a.hp*b.max-b.hp*a.max||a.id-b.id);
   const targets=id===0||id===2||id===5?[priority[0]]:id===7?[enemies[seq%enemies.length]]:enemies;
   for(let k=0;k<targets.length;k++){
    const v=targets[k];
    emit('trait',null,v,{tag:id,seq,lead:!seq&&!k,num:power});
    hurt(null,v,power,'trait');
    if(id===6&&alive(v))v.stun=Math.max(v.stun,tick+12);
   }
  }
 }
 function skill(a){
  if(!alive(a)||a.stun>tick||!DB[a.id].pos.includes(a.p))return;
  if(a.id>=SERA){heroSkill(a);return}
  let enemy,b;
  switch(kindOf(a.id)){
   case 0:
    if(a.charge===3){a.charge=0;a.shield=38+a.amp;a.expires=tick+40;emit('cast',a,a);emit('ward',a,a,{num:a.shield})} break;
   case 1:
    if(tick>=a.cast){
     enemy=adversaries(us,a);if(!enemy.length)return;
     const pair=[0,1].map(r=>enemy.find(z=>z.r===r)).filter(Boolean);
     a.cast=tick+50;emit('cast',a,pair[0]);for(const z of pair)hurt(a,z,32,'skill');
    } break;
   case 2:
    if(a.charge===3){
     enemy=adversaries(us,a);if(!enemy.length)return;
     const lane=enemy.some(z=>z.r===a.lastRow)?a.lastRow:enemy[0].r;
     a.charge=0;b=enemy.find(z=>z.r===lane);emit('cast',a,b);
     for(const z of enemy)if(z.r===lane)hurt(a,z,30,'skill');
    } break;
   case 3:
    if(a.charge>=50){
     enemy=adversaries(us,a);if(!enemy.length)return;
     const count=[0,0,0];enemy.forEach(z=>count[z.p]++);
     const lane=count.indexOf(Math.max(...count));b=enemy.find(z=>z.p===lane);
     a.charge-=50;emit('cast',a,b);
     for(const z of enemy)if(z.p===lane)hurt(a,z,42,'skill');
    } break;
   case 4:
    if(tick>=a.cast){
     b=weakest(us.filter(z=>alive(z)&&!isFoe(z.id)&&z.hp<z.max));if(!b)return;
     a.cast=tick+50;const n=Math.min(34+a.amp,b.max-b.hp);a.heal+=n;b.hp+=n;
     emit('cast',a,b);emit('heal',a,b,{num:n});
    } break;
   case 5:
    if(!a.spent){
     b=weakest(adversaries(us,a).filter(z=>z.hp*2<=z.max));if(!b)return;
     a.spent=true;emit('cast',a,b);hurt(a,b,58,'skill');
    } break;
   case LANTERN:
    if(tick>=a.cast){
     b=weakest(us.filter(z=>alive(z)&&isFoe(z.id)&&z.hp<z.max));if(!b)return;
     a.cast=tick+30;const n=Math.min(35,b.max-b.hp);b.hp+=n;a.heal+=n;
     emit('cast',a,b);emit('heal',a,b,{num:n});
    } break;
   case WOLF:
    if(tick>=a.cast){
     b=weakest(adversaries(us,a));if(!b)return;
     a.cast=tick+40;emit('cast',a,b);hurt(a,b,24,'skill');
    } break;
   case SPORE:case RIFLE:
    if(tick>=a.cast){
     enemy=adversaries(us,a);if(!enemy.length)return;
     a.cast=tick+50;
     const rifle=a.id===RIFLE,aim=enemy.filter(u=>rifle?u.p===enemy[0].p:u.r===a.r);
     if(aim.length)emit('cast',a,aim[0]);else emit('miss',a,null);
     for(const z of aim)hurt(a,z,rifle?27:17,'skill');
    } break;
   case SMITH:
    if(tick>=a.cast){
     a.cast=tick+40;emit('cast',a,a);
     for(const z of us)if(alive(z)&&isFoe(z.id))z.power+=5;
    } break;
   case AXEMAN:case CANTOR:case BRAZIER:
   case ABBESS:case THORN:case KAISER:case ECLIPSE:
   case CODEX:case BELLS:case STAG:case SPIDER:case GENERAL:case ENGINE:castPattern(a);break;
   case LORD:
    if(us[BRAZIER]){castPattern(a);break}
    // An in-flight encounter saved before the brazier was added finishes as it began.
    if(tick>=a.cast){
     enemy=adversaries(us,a);
     if(!enemy.length)return;
     a.cast=tick+50;emit('cast',a,enemy[0]);
     for(const r of [0,1]){
      const victim=enemy.filter(v=>v.r===r).at(-1);
      if(victim){hurt(a,victim,18,'skill');if(alive(victim)&&victim.p>0)shift(a,victim,-1)}
     }
    } break;
   case 8:
    if(tick>=a.cast){
     b=adversaries(us,a).sort((x,y)=>(x.r!==a.r)-(y.r!==a.r)||y.p-x.p)[0];if(!b)return;
     a.cast=tick+60;emit('cast',a,b);hurt(a,b,24,'skill');
    } break;
  }
 }
 if(alive(us[WARDEN])){
  const a=us[WARDEN],b=us.filter(u=>alive(u)&&isFoe(u.id)&&u!==a).sort((x,y)=>x.max-y.max)[0]||a;
  b.shield+=40;b.expires=1000;emit('cast',a,b);emit('ward',a,b,{num:40});
 }
 for(const hook of us.filter(z=>alive(z)&&kindOf(z.id)===6).sort(teamOrder)){
  const grabbed=us.filter(z=>alive(z)&&!isFoe(z.id)&&z.r===hook.r&&z.p>0).sort((a,b)=>b.p-a.p)[0];
  if(grabbed){emit('cast',hook,grabbed);shift(hook,grabbed,-1)}
  else emit('miss',hook,null);
 }
 for(tick=0;tick<700;tick++){
  const order=us.filter(alive).sort(teamOrder);
  for(const u of order)if(u.expires<=tick)u.shield=0;
  triggerTraits();
  for(const a of order){
   if(!alive(a)||a.stun>tick)continue;
   if(a.id!==BRAZIER&&tick>=a.ready){const b=target(us,a);if(b)swing(a,b)}
   skill(a);
  }
  for(const a of order)if([0,3,5].includes(a.id))skill(a);
  if(tick>=450&&tick%10===0){
   const n=5+(tick-450)/2;emit('fatigue',null,null,{num:n});
   for(const z of order)if(alive(z))hurt(null,z,n,'fatigue');
  }
  frames.push(snapshot());
  const friends=us.some(z=>alive(z)&&!isFoe(z.id)),enemies=us.some(z=>alive(z)&&isFoe(z.id));
  if(!friends||!enemies){win=friends&&!enemies;break;}
 }
 return {initial,frames,events,syn,win,tick,end:frames[frames.length-1]};
}
