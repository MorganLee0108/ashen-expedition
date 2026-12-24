from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from pypdf import PdfReader
from itertools import combinations
from collections import Counter
import re
ROOT=Path.cwd()
OUT=ROOT/'outputs'/'전투_프로토타입_설계안.pdf'
for name,fn in [('m','malgun.ttf'),('b','malgunbd.ttf')]:
    fm.registerFont(TTFont(name,'C:/Windows/Fonts/'+fn))
W,H=640,906
c=canvas.Canvas(str(OUT),pagesize=(W,H),invariant=True,pageCompression=1)
c.setTitle('전투 프로토타입 설계안 | 영웅 6명과 사슬지기의 첫 수')
c.setAuthor('전투 기획')
ink='#192630'; muted='#52636B'; light='#D5DCD9'; paper='#FBFAF5'; blue='#175B5B'; red='#9D392A'
gold='#F2B956'; ivory='#FFFEFA'; paleblue='#DBECE7'; palered='#F7E4DB'; silver='#AEC5CA'
actual=[]
def box(x,y,w,h,color):
    c.setFillColor(HexColor(color)); c.rect(x,H-y-h,w,h,stroke=0,fill=1)
def line(y,x=36,w=568,color=light,d=.8):
    box(x,y,w,d,color)
def txt(x,y,s,size=11,color=ink,bold=False,align='l',width=None):
    font='b' if bold else 'm'
    sw=fm.stringWidth(s,font,size)
    xx=x-(sw/2 if align=='c' else sw if align=='r' else 0)
    assert (width is None or sw<=width+.1) and xx>=0 and xx+sw<W, (s,round(sw,1),width)
    assert all(ord(q) in fm.getFont(font).face.charWidths for q in s if q!=' '),s
    c.setFillColor(HexColor(color));c.setFont(font,size);c.drawString(xx,H-y,s);actual.append(s)
def mid(x,y,s,*args,**kwargs):
    txt(x,y,s,*args,align='c',**kwargs)
def right(x,y,s,*args,**kwargs):
    txt(x,y,s,*args,align='r',**kwargs)
def skyline():
    # Pixel skyline of a ruined keep.
    for y,w in enumerate([5,9,11,13,13,15,15,15,15,15,13,13,11,9,5]):
        box(548-w*2,24+y*4,4*w+.1,4.1,gold)
    for x,y,w in [(420,121,12),(432,113,12),(444,105,20),(464,93,32),(496,82,30),(526,94,52),(578,88,35),(613,81,27)]:
        box(x,y,w,135-y,'#3B5057')
    for x,y,w,roof in [(459,83,26,False),(495,56,25,True),(521,74,35,False),(567,45,28,True),(608,70,24,False)]:
        box(x,y,w,135-y,'#101C28')
        if roof:
            for j in range(6):
                d=w*(1-j/6);box(x+(w-d)/2,y-5*(j+1),d,5.1,'#101C28')
        else:
            for j in range(3):box(x+j*(w-6)/2,y-7,6,7,'#101C28')
        for j in range(2):
            box(x+6,y+10+19*j,3,7,gold if j==(1 if roof else 0) else '#435D66')
            box(x+w-9,y+10+19*j,3,7,'#435D66')
    for j,y in enumerate([120,117,119,110,110,100,94,98,105,108,110,120,124,118,120,115,109,110,106,104]):
        box(400+j*12,y,12,135-y,ink)
    for x,y in [(465,40),(520,22),(615,34),(444,62),(598,18)]:box(x,y,2.5,2.5,silver)
def head(n,tag,title,sub):
    box(0,0,W,H,paper);box(0,0,W,135,ink);skyline();box(36,25,5,11,gold)
    txt(50,35,'전투 프로토타입    /    검토안  0.1     +     '+tag,10.5,gold,True,width=360)
    txt(35,79,title,24.7,ivory,True,width=418)
    txt(37,111,sub,10.8,'#DDEAE9',width=423)
    line(861)
    txt(36,884,'다크 판타지  /  PvE 자동 전투',9.5,muted,True)
    right(604,884,'0'+str(n)+'    /    03',10,muted,True)
def finish():
    c.showPage()
icons={
'탱커':["00011000","01111110","11122111","11122111","01122110","01122110","00111100","00011000"],
'전사':["00000111","00001121","00011211","10112110","01121100","01111000","11001000","10000000"],
'궁수':["00110000","00011000","00001100","11111111","22222211","00001100","00011000","00110000"],
'마법사':["00011200","00122110","00122110","00011100","00011000","00110000","01100000","11000000"],
'힐러':["00011000","00011000","00011000","11122111","11122111","00011000","00011000","00011000"],
'암살자':["10000001","11000011","01100110","00111100","00011000","00122100","01100110","11000011"],
'사슬지기':["00011000","00100100","00011000","00011000","10011001","11011011","01111110","00011000"],
'방패망자':["00111100","01111110","11011011","11011011","01111110","00100100","00111100","00111100"],
'뼈궁수':["00001100","00011000","00110000","11111111","11222222","00110000","00011000","00001100"]}
def icon(s,x,y,size=16,col=blue):
    p=size/8
    for j,r in enumerate(icons[s]):
        for i,k in enumerate(r):
            if k!='0':box(x+i*p,y+j*p,p+.05,p+.05,col if k=='1' else '#C68A39')
def tip(y,label,lines,back='#E6EEEA',col=blue):
    h=35+len(lines)*18
    box(36,y,568,h,back);box(36,y,3,h,col)
    txt(49,y+21,label,11,col,True)
    for i,s in enumerate(lines):txt(49,y+41+i*18,s,10.5,ink,width=543)
def sec(y,label):
    txt(36,y,label,15,ink,True)
def pair(y,title,s,sub=None):
    txt(36,y,title,11,blue,True,width=99)
    txt(141,y,s,10.9,ink,width=463)
    if sub:txt(141,y+18,sub,10.9,ink,width=463)

setups=[(('궁수',None,'탱커'),(None,None,'전사')),(('궁수','전사',None),(None,None,'탱커')),((None,'전사',None),('궁수',None,'탱커'))]
foes=(('사슬지기',None,'뼈궁수'),('방패망자',None,None))
def board(y,slot,case,st,ex):
    left=setups[slot]
    txt(36,y,case,13.3,blue if slot==2 else red,True)
    txt(66,y,st,13.3,ink,True)
    right(604,y,'금색 밑줄은 끌어오기 대상',9.1,muted)
    for side,arr in enumerate([left,foes]):
        x0=36 if side==0 else 340
        col=[blue,red][side]; face=[paleblue,palered][side]
        labels=['후열','중열','전열'] if side==0 else ['전열','중열','후열']
        for j,k in enumerate(labels):
            x=x0+89*j
            mid(x+43,y+22,k,9.6,muted,True)
            for i,row in enumerate(arr):
                y0=y+30+32*i;s=row[j]
                box(x,y0,86,29,face if s else '#EDEDE7')
                if s:
                    icon(s,x+8,y0+7.5,14,col);mid(x+51,y0+19,s,10.8,col,True)
                    if side==0 and i==0 and j==(1 if slot==2 else 0):box(x,y0+26,86,3,'#D59223')
                else:mid(x+43,y0+18,'·',13,'#728181',True)
    mid(320,y+49,'상',10,muted,True);mid(320,y+81,'하',10,muted,True)
    txt(36,y+114,ex,11,ink,width=568)
    if slot!=2:line(y+132)
head(1,'배치 비교','끌어오기를 역이용하는 배치','아군은 왼쪽, 적은 오른쪽이다. 같은 세 영웅의 자리만 바꿔 첫 수를 비교한다.')
sec(164,'전투가 시작되면 사슬지기가 먼저 움직인다')
txt(36,188,'사슬지기는 같은 행의 후열, 그다음 중열을 노린다. 대상은 적 쪽으로 한 칸 끌려간다.',11,width=568)
txt(36,207,'아래는 끌려가기 전 배치다. 세 경우 모두 적의 진형과 시드는 같다.',11,width=568)
board(242,0,'A','궁수가 끌려가면 관통 화살을 잃는다','궁수가 후열에서 빈 중열로 이동한다. 기본 공격은 가능하지만 후열 전용 스킬은 잠긴다.')
board(403,1,'B','전사로 길을 막으면 두 명이 다친다','중열에 전사가 있어 이동은 실패한다. 둘 다 체력 18을 잃고, 끌려가던 궁수만 1.5초간 기절한다.')
board(564,2,'C','전사를 끌어오게 하면 횡베기를 쓸 수 있다','전사가 중열에서 빈 전열로 끌려가 5초 뒤 횡베기를 쓴다. 하단 궁수는 후열을 지킨다.')
tip(714,'추천 배치 C의 첫 5초 예상',['상단 전사는 인간 시너지 덕분에 사슬지기에게 10씩 두 번, 뼈궁수에게 9씩 세 번 맞아 체력 128이 남는다.','하단 탱커는 4.8초에 방패망자에게 중열로 밀려난다. 전사가 횡베기를 얻는 대신 탱커가 공격을 멈춘다.'])
txt(36,815,'확정 범위',10.5,blue,True)
txt(106,815,'1차는 정비와 자동 전투만 반복한다. 영웅 6명 중 1~6명을 2행 3열 어디든 배치한다.',10.4,width=499)
txt(106,835,'전투 테스트를 승인하면 지도·상점·장비·유물·보스를 포함한 1챕터 개발로 넘어간다.',10.4,width=499)
finish()

heroes=[
('브란','탱커','일반',['인간'],240,14,'1.6',1,'방패벽','전열','기본 공격을 3번 맞으면 4초간 피해 38을 막는 보호막을 얻는다.'),
('레아','전사','희귀',['인간','검사'],175,21,'1.3',2,'횡베기','전열','5초마다 적이 있는 각 행의 맨 앞 1명에게 피해를 32씩 준다.'),
('이든','궁수','일반',['엘프'],105,17,'1.1',4,'관통 화살','후열','기본 공격 3회마다 공격 대상과 같은 행의 모든 적에게 피해를 30씩 준다.'),
('루네','마법사','희귀',['엘프','비술사'],95,12,'1.8',4,'불기둥','중열','마나 50을 쓰고 적이 가장 많은 열 전체에 피해를 42씩 준다.'),
('미라','힐러','일반',['비술사'],115,9,'1.7',3,'봉합','중·후열','5초마다 자신을 포함해 남은 체력 비율이 가장 낮은 아군의 체력을 34 회복한다.'),
('녹스','암살자','전설',['엘프','검사','비술사'],125,19,'1.0',2,'처형','전·중열','체력 50% 이하인 적 중 체력 비율이 가장 낮은 1명에게 피해 58을 준다. 전투당 1회.')]
def stathead(y,foe=False):
    box(36,y,568,28,ink)
    txt(46,y+18.5,'몬스터' if foe else '영웅과 역할',10,ivory,True)
    txt(179,y+18.5,'첫 배치' if foe else '티어와 시너지',10,ivory,True)
    for x,s in zip([405,458,516,574],['체력','공격력','간격(초)','사거리']):
        mid(x,y+18.5,s,9.8,ivory,True)
def stats(i,y,row,foe=False):
    n,job,tier,tags,hp,atk,interval,rng,spell,pos,desc=row
    col=red if foe else blue
    box(36,y,568,60,'#F0F1EB' if i%2 else '#FFFFFF')
    icon(job,47,y+10,15,col)
    txt(71,y+22,n if foe else n+' · '+job,11.5,ink,True,width=104)
    txt(179,y+22,tier,10.6,col,True,width=127 if foe else 34)
    if tags:txt(215,y+22,' · '.join(tags),10.3,ink,width=155)
    for x,v in zip([405,458,516,574],[hp,atk,interval,rng]):mid(x,y+22,str(v),11.4,ink,True)
    txt(47,y+46,spell+'  /  '+pos if pos else spell,10.2,col,True,width=125)
    txt(179,y+46,desc,10.15,ink,width=417)
    line(y+59.4)
head(2,'아군','영웅 6명과 시너지 4종','첫 테스트는 전원 1레벨이다. 이름과 수치, 시너지 조합은 검토용 제안이다.')
stathead(154)
for i,hero in enumerate(heroes):stats(i,182+i*60,hero)
txt(36,564,'첫 기본 공격은 표의 간격이 지난 뒤에 나간다. 마법사의 마나는 0에서 시작해 기본 공격을 하면 20, 맞으면 10 오른다.',10.2,muted,width=568)
txt(36,584,'티어는 레벨과 독립적이다. 시너지 수는 일반 1개, 희귀 2개, 전설 3개로 두되 티어 개편 시 조정한다.',10.2,muted,width=568)
sec(621,'시너지는 전투 시작 때 한 번만 계산한다')
txt(36,644,'출전한 영웅만 센다. 전투 중 누군가 쓰러져도 효과는 유지하며, 같은 시너지는 가장 높은 단계만 적용한다.',10.6,width=568)
syn=[
('인간','2명','인간이 기본 공격으로 받는 피해가 4 줄어든다. 최소 피해는 1이다.'),
('엘프','2명 / 3명','엘프의 기본 공격 피해가 각각 3 또는 6 증가한다.'),
('검사','2명','검사가 체력 50% 이하인 적을 기본 공격하면 피해를 8 더 준다.'),
('비술사','2명 / 3명','비술사의 스킬 피해와 회복량이 대상마다 각각 6 또는 12 증가한다.')]
for i,(s,k,eff) in enumerate(syn):
    y=670+29*i
    txt(36,y,s,10.8,blue,True);txt(105,y,k,10.5,muted,True);txt(184,y,eff,10.5,ink,width=421);line(y+10)
tip(781,'두 조합의 차이',['브란·레아·이든을 배치하면 인간 효과가 켜진다. 이든을 녹스로 교체하면 검사 효과도 함께 받는다.'])
finish()

monsters=[
('사슬지기','사슬지기','상단 전열',[],185,14,'1.7',1,'갈고리','개전 1회','같은 행의 후열을 한 칸 당긴다. 후열이 비었으면 중열을 당긴다.'),
('방패망자','방패망자','하단 전열',[],175,17,'1.6',1,'방패 밀기','3회마다','기본 공격 3회마다 대상을 뒤로 한 칸 민다. 이미 후열이면 밀려나지 않는다.'),
('뼈궁수','뼈궁수','상단 후열',[],90,13,'1.5',4,'뼈 화살','6초마다','같은 행에서 가장 뒤에 있는 적에게 피해 24를 준다. 그 행이 비면 다른 행을 노린다.')]
head(3,'적군과 판정','몬스터 3종과 전투 규칙','정비 화면에는 적의 종류와 위치만 보인다. 아래 수치와 스킬은 설계 검토용이다.')
stathead(154,True)
for i,foe in enumerate(monsters):stats(i,182+i*60,foe,True)
sec(394,'빈칸은 거리에서만 제외한다')
pair(421,'기본 공격','거리는 1에 공격자 앞의 아군 수와 대상 앞의 적 수를 더한다. 각자의 행에서만 센다.',
    '서로 다른 행이면 1을 더한다. 사거리 안에서 같은 행을 우선하고, 그 안에서는 앞쪽부터 친다.')
pair(471,'위치와 사거리','탱커는 전열에서만 기본 공격이 가능하다. 다른 영웅은 어느 열에서든 사거리를 적용한다.',
    '1쪽 A에서 궁수 앞에는 탱커만 있다. 궁수와 사슬지기의 거리는 끌려가기 전후 모두 2다.')
pair(521,'스킬 발동','실제 칸으로 사용 가능 여부를 정한다. 기본 공격이 막혀도 조건에 맞는 스킬은 쓸 수 있다.',
    '위치나 대상이 맞지 않으면 준비 상태를 유지한다. 시간 조건은 개전 또는 직전 발동부터 센다.')
pair(571,'밀기와 당기기','빈칸이면 이동하고 즉시 위치를 다시 판정한다. 아군이 막고 있으면 둘 다 피해 18을 받고',
    '이동 대상만 1.5초간 기절한다. 기절 중에는 공격과 스킬을 쓸 수 없다. 자동 전진은 없다.')
sec(634,'반복 전투에서 확인할 기준')
pair(661,'첫 교전','동일한 영웅으로 1쪽의 세 배치를 반복한다. A는 궁수 스킬 잠금, B는 충돌 직후',
    '궁수 체력 87·전사 체력 157, C는 전사 위치가 전열로 바뀌어야 한다.')
pair(711,'결과 재현','같은 시드와 같은 선택이면 공격 순서, 사망 시점, 남은 체력까지 매번 같아야 한다.',
    '동시 행동은 아군부터, 각 진영은 상단 행부터 전열 순으로 처리한다. 동률이면 앞쪽을 고른다.')
pair(761,'장기전','45초부터 매초 양측 모두에게 보호막을 무시하는 피해를 5, 10, 15 순으로 늘려 적용한다.',
    '출전한 아군이 모두 쓰러지면 패배한다. 양측이 동시에 전멸해도 패배로 본다.')
tip(797,'검토할 가정',['다른 행까지 거리를 1 더하는 규칙, 충돌 피해 18, 기절 1.5초는 첫 플레이 테스트에서 조정할 값이다.'],back='#F3EADA',col='#865228')
finish()
c.save()
# Validate draft data and the printed examples, without implementing game logic.
assert heroes[1][4] - sum(int(5/float(m[6]))*(m[5]-4) for m in [monsters[0],monsters[2]])==128 and round(3*float(monsters[1][6]),1)==4.8; assert len(set(h[0] for h in heroes))==6
assert all(len(h[3])=={'일반':1,'희귀':2,'전설':3}[h[2]] for h in heroes)
assert Counter(t for h in heroes for t in h[3])=={'인간':2,'검사':2,'엘프':3,'비술사':3}
assert all(sorted(s for row in a for s in row if s)==['궁수','전사','탱커'] for a in setups)
assert [(s[0][0] or s[0][1], bool(s[0][0] and s[0][1])) for s in setups]==[('궁수',False),('궁수',True),('전사',False)]
assert (heroes[2][4]-18,heroes[1][4]-18)==(87,157)
reader=PdfReader(OUT)
assert len(reader.pages)==3
contents=''.join(p.extract_text() for p in reader.pages)
norm=lambda s:re.sub(r'\s+','',s)
assert all(norm(s) in norm(contents) for s in actual)
print('3 pages / 6 heroes / 4 synergies / 3 enemies / 3 formations / text OK')

