# 잿빛 원정대 원본 데이터

[원본 전체 ZIP 받기](https://github.com/MorganLee0108/ashen-expedition/releases/download/v1.0.0/Ashen-Expedition-v1.0.0-raw.zip) · [게임에 사용한 PNG 17장](../work/game/assets)

아래 JSON은 게임에서 사용하는 표를 그대로 읽어 내보낸 자료입니다. 플레이어의 저장 정보는 포함하지 않습니다.

| 파일 | 내용 |
| --- | --- |
| [heroes.json](heroes.json) | 영웅 20명의 고유 ID, 등급, 기본 능력치, 공격 범위, 스킬과 시너지 |
| [enemies.json](enemies.json) | 일반·정예 적, 보스, 소환물과 동시 등장용 복제 ID를 포함한 적 레코드 29개 |
| [synergies.json](synergies.json) | 8가지 시너지의 소속 영웅, 단계별 효과와 전용 기술 |
| [combat.json](combat.json) | 배치 선호 위치, 적의 공격 주기와 보스 패턴 수치 |
| [chapters.json](chapters.json) | 4개 장과 최종전, 장별 적과 거점 분류 |
| [equipment.json](equipment.json) | 기본·조합 장비 9개, 문장 8개, 조합식과 장착 칸 |
| [relics.json](relics.json) | 유물 9개와 강화 수치 |
| [economy.json](economy.json) | 영웅 등급별 가격, 경험치, 리롤 비용, 레벨별 상점·보상 확률 |
| [sprites.json](sprites.json) | 원화에서 사용하는 영역과 중심 좌표, 크기 배율 |
| [icons.json](icons.json) | SVG 아이콘 경로와 문장 도형 |
| [images.json](images.json) | PNG 원본 경로, 픽셀 크기, 파일 크기와 SHA-256 |

영웅과 적은 ID 공간을 공유합니다. 영웅은 배열 순서 대신 `id`로 찾아야 합니다. `tags`는 시너지 ID, `pos`는 스킬을 사용할 수 있는 열입니다. 0은 전열, 1은 중열, 2는 후열입니다. 전투 시간 수치 한 단위는 0.1초입니다.

수정할 때는 [전투 규칙](../work/game/logic.js), [원정 규칙](../work/game/expedition.js), [그래픽](../work/game/art.js), [시너지 연출](../work/game/traits.js), [아이콘](../work/game/icons.js)을 수정한 뒤 저장소 루트에서 아래 명령을 실행하세요. 지도 생성, 전투 판정, 스킬 동작 등 실행 규칙은 해당 소스에 들어 있습니다.

```sh
node work/export-data.cjs
node work/game/build.cjs
```

[초기 설계안](../docs/design)은 프로토타입 당시의 기록입니다. 현재 적용된 수치는 위 JSON에서 확인할 수 있습니다. [테스트 디렉터리](../work/qa)에는 이전 버전용 개발 스크립트도 들어 있습니다. 현재 버전의 규칙 검증 명령은 [실행 안내](../README.md#규칙-검증)에 정리했습니다.
