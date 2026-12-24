# 잿빛 원정대

20명의 영웅으로 원정대를 꾸려 네 개의 장을 돌파하는 싱글 플레이 자동 전투 게임입니다. 두 줄, 여섯 칸의 전장에 영웅을 배치하고 최종 보스 **일식의 주인**에게 도전하세요.

**[게임 다운로드 · HTML 한 파일](https://github.com/MorganLee0108/ashen-expedition/releases/latest/download/Ashen-Expedition.html)**　·　[릴리즈 내역](https://github.com/MorganLee0108/ashen-expedition/releases)

내려받은 `Ashen-Expedition.html`을 웹 브라우저에서 열면 바로 시작합니다. 별도 설치나 인터넷 연결은 필요하지 않습니다. 진행 상황과 수집 기록은 브라우저에 저장되므로 이어서 플레이할 때는 같은 브라우저와 파일 위치를 사용하세요.

![인간 6인 시너지로 황금 쇠뇌를 소환한 원정대와 3장 정예 백골 사슴](docs/battle.png)

## 첫 원정

1. 대표 영웅과 시작 장비를 고릅니다. 잠긴 카드도 눌러서 능력을 확인할 수 있습니다.
2. 무료 선택 두 번으로 영웅이나 장비를 보충하고 지도에서 경로를 정합니다.
3. 전투 전 적의 스킬 예고와 아군의 공격 범위를 확인하세요. 전투를 시작하면 모든 행동은 자동으로 진행됩니다.
4. 같은 시너지의 영웅이 2명, 3명, 6명 출전할 때마다 단계별 효과가 발동합니다. 1~3장 보스 보상에서 고른 문장을 영웅에게 장착하면 시너지를 하나 더 얻습니다.
5. 상점에서 금화 4개를 내면 영웅 세 칸을 다시 뽑습니다. 이미 보유한 영웅을 영입하면 경험치가 쌓이며, 3칸을 채우면 레벨이 오릅니다.

같은 버전에서 시드, 선택, 리롤 횟수와 배치를 동일하게 유지하면 전투 결과도 재현됩니다.

## 원본 자료

**[v1.0.0 원본 전체 ZIP](https://github.com/MorganLee0108/ashen-expedition/releases/download/v1.0.0/Ashen-Expedition-v1.0.0-raw.zip)**

- [게임 소스](work/game)와 [원본 이미지 17장](work/game/assets)
- [영웅, 적, 시너지, 아이템, 확률, 스프라이트 배치 데이터](raw-data)
- [초기 전투 설계안과 문서 생성 원본](docs/design)
- [개발 중 사용한 테스트 스크립트](work/qa)

## 소스에서 실행 파일 만들기

Node.js 22 이상을 설치한 뒤 저장소 루트에서 다음 명령을 실행하세요. 외부 패키지 설치 없이 `outputs/잿빛_원정대.html`이 생성됩니다.

```sh
node work/game/build.cjs
```

## 규칙 검증

```sh
node work/qa/quest.cjs
node work/qa/traits-rules.cjs
node work/qa/loot.cjs
node work/qa/emblems.cjs
node work/qa/reroll.cjs
```
