# 그림 규칙

블로그 썸네일, 본문 그림, 활동 그림을 어떤 AI가 만들어도 지금 블로그 무드로 나오게 하는 규칙입니다.
사람이 읽는 설명은 이 문서에, 숫자와 색은 [../tokens.ts](../tokens.ts) 에, 규칙을 잡는 검사는 [../visuals/check.ts](../visuals/check.ts) 에 있습니다.

## 한 줄로

어두운 바탕 위에 연필로 그린 담백한 손그림입니다. 조금 흔들리는 굵은 선 몇 개, 칠한 면 한두 개, 넉넉한 빈자리로 그립니다.
칠한 면은 바탕보다 한 단계 밝은 따뜻한 먹색이거나 색연필 색입니다.

## 나누어 맡는 일

| 누가 | 무엇을 |
| --- | --- |
| AI | 무엇을 그릴지 정합니다. 장면(낙서 설계도)이나 상자와 화살표의 내용(본문 그림 설계도)을 JSON 으로 냅니다. |
| 코드 | 어떻게 그릴지 정합니다. 색, 선 굵기, 연필 결, 글꼴, 크기, 배치, 기울기는 모두 토큰에서 나옵니다. |
| 검사기 | 규칙을 어긴 곳을 "고칠 것"과 "살펴볼 것"으로 알려 줍니다. 고칠 것이 없어질 때까지 고칩니다. |
| 사람 | 마지막으로 눈으로 봅니다. `/studio/design` 에서 휴대폰, 태블릿, PC 폭과 먹빛 밤, 남색 밤을 모두 봅니다. |

AI는 SVG나 이미지 파일을 직접 그리지 않습니다. 색 코드도 적지 않습니다. 색은 색연필 이름(blue, sky, sage, ochre, rose, lavender, clay, oat)으로만 고릅니다.

## 무엇을 그리나

| 그림 | 무엇을 | 틀 |
| --- | --- | --- |
| 썸네일 | 글의 핵심 생각 하나를 사물이나 장면 비유로. 글마다 새로 그립니다. | [templates/thumbnail.json](../templates/thumbnail.json) |
| 본문 그림 | 글만으로 머릿속에 그리기 어려운 흐름, 층, 비교, 반복, 관계, 수치. 문단 하나에 그림 하나. | [flow](../templates/flow.json), [layers](../templates/layers.json), [compare](../templates/compare.json), [cycle](../templates/cycle.json), [graph](../templates/graph.json), [bars](../templates/bars.json), [funnel](../templates/funnel.json), [crowd](../templates/crowd.json), [decision](../templates/decision.json), [sequence](../templates/sequence.json), [trees](../templates/trees.json), [stacks](../templates/stacks.json), [folders](../templates/folders.json), [range](../templates/range.json) |
| 활동 그림 | 그 활동을 떠올리게 하는 장소나 사물 하나. 공식 로고가 있으면 로고를 연필 톤으로 다시 그린 것을 씁니다. | [templates/activity.json](../templates/activity.json) |

틀은 구조를 보여 주는 뼈대입니다. 틀의 획이나 글자를 그대로 내지 않고, 글의 내용으로 새로 채웁니다.

### 글 종류별 결

| 글 종류 | 바탕 | 무엇을 | 색연필 |
| --- | --- | --- | --- |
| 개발글 (article) | 밤하늘 카드: 거의 검정 바탕, 상아색 선, 가운데 색연필 빛 번짐, 먼지 점 | 기술 개념 하나를 사물이나 장면으로. "렌더와 커밋"이면 점선으로 그려 본 화면이 실선 화면으로 한 번에 옮겨지는 장면 | blue, sky, lavender |
| 회고 (journal) | 밤하늘 카드. 사진이 있으면 사진이 먼저 | 그 시기를 떠올리게 하는 사물 하나로 따뜻하게 | ochre, clay, oat |
| 공부 노트 (study) | 색연필 종이: 색연필 바탕, 빗금 덩어리, 연필 자국 셋 | 개념의 구조가 보이는 단순한 장면 | sage, sky, oat |
| 감상 (review) | 색연필 종이 | 매체(책, 필름, 화면)와 분위기만. 줄거리, 결말, 인물의 운명은 그리지 않습니다 | rose, lavender, clay |
| 시리즈 | 같은 결 | 회차마다 장면과 색을 바꾸고, 시리즈를 잇는 작은 사물 하나(예: knot 시리즈의 매듭)를 되풀이합니다 | 앞 회차 색을 피합니다 |

같은 낙서는 자리에 따라 세 가지 바탕으로 놓입니다. 낙서를 새로 그리지 않고 바탕만 바뀝니다.

| 바탕 | 어디에 | 모습 |
| --- | --- | --- |
| 결 그대로 (night, paper) | 글 목록, 서재, 처음 화면의 카드 | 위 표의 밤하늘 카드나 색연필 종이 |
| 바탕 없음 (bare) | 글 머리 | 그림만 화면 위에. 선 색은 화면 테마를 따릅니다 |
| 단색 (solid) | 글씨와 나란히 놓는 작은 자리 | 글의 색연필 한 색을 먹으로 한 톤 눌러(`MIX.solidBg`) 평평하게 칠한 바탕 가운데에 낙서를 작게(`COMPOSITION.solid`). 빛 번짐, 빗금, 먼지 점, 종이 결은 넣지 않습니다 |

글 목록의 밤하늘 썸네일 카드는 지금 모습 그대로 둡니다. 카드 바탕과 선, 칠 색은 `LOOKS.night` 토큰에 고정되어 있습니다.

### 우주 낙서 결

블로그 전체의 결은 밤하늘 위에 연필로 그은 낙서입니다. 그림에 우주를 꼭 넣어야 하는 것은 아니고, 글의 생각을 장면으로 바꿀 때 어울리면 한 가지만 살짝 빌립니다.

| 쓸 수 있는 것 | 이럴 때 |
| --- | --- |
| 점선 궤도 | 반복, 주기, 둘레를 도는 관계. 점선은 원래 뜻 그대로 "아직 없는 것, 상상한 것"이기도 합니다 |
| 고리 두른 작은 행성 | 따로 떨어진 모듈이나 팀 하나, 멀리 있는 목표 |
| 별자리 선 | 점과 점을 잇는 관계, 흩어진 결정이 하나로 이어지는 장면 |
| 망원경 | 찾기, 살펴보기, 측정 |
| 별 표시 하나 | 핵심 한 곳. 강조 색(accent)으로 하나만 |

- 한 그림에 우주 소재는 하나만 씁니다(토큰 `COSMOS`). 밤하늘 카드의 먼지 점은 코드가 깔아 주니 따로 그리지 않습니다.
- 우주선이나 로켓은 얼굴 없이 몸체, 창 하나, 속도선만 그립니다.
- 그라데이션 은하, 빛나는 별 무리, 반짝이 여러 개는 그리지 않습니다(`effects`, `childish`).
- 이미 올린 썸네일은 다시 그리지 않습니다. 이 결은 앞으로 그리는 그림에 씁니다.

## 어떤 구도로

### 썸네일과 활동 그림 (200 x 200 낙서)

- 주인공 사물 하나를 칠합니다(paper 또는 tint). 보조 사물은 한두 개, 선으로만 그립니다.
- 변화가 있으면 왼쪽에서 오른쪽으로 읽히게 놓고, 화살표 하나(accent)로 잇습니다.
- 장면 전체를 가운데(100, 100 둘레)에 모읍니다. 그림이 차지하는 폭이나 높이가 90 이상이 되게 그립니다. 모든 점은 12~188 안쪽에 둡니다.
- 획은 4~18개, 활동 그림은 작게 보이므로 10개 안쪽. 칠한 면은 그림 칸의 절반을 넘지 않게 하고, 나머지는 선과 빈자리로 둡니다.
- 획 굵기는 배율(w)로만 정합니다. 1이 기본, 보조 선 0.6~0.8, 강조 1.1~1.3. 실제 굵기는 토큰(`STROKE`)이 정합니다.
- 점선(dash)은 "아직 없는 것, 상상한 것, 예전 것"에만 씁니다.
- 썸네일 틀은 코드가 놓습니다. 밤하늘 카드는 짧은 변의 67.5% 크기로 최대 10도, 종이 카드는 64% 크기로 최대 12도, 글 머리 그림은 86% 크기로 최대 8도 기울입니다. 같은 글은 늘 같은 자리와 기울기가 나옵니다.

### 본문 그림 (600 폭 설계도)

- 그림 하나에 말하고 싶은 것 하나. 상자는 2~7개가 읽기 좋고, 넘으면 그림을 둘로 나눕니다.
- 그림 종류는 내용의 모양을 따라 고릅니다.

  | 종류 | 언제 |
  | --- | --- |
  | flow | 차례대로 이어지는 단계 (요청 흐름, 처리 순서, 사용자 여정) |
  | layers | 위아래로 쌓인 층 (아키텍처 계층, 콜 스택, 폴더 구조) |
  | compare | 나란히 놓고 견주기 (개선 전과 후, 두 방식의 차이) |
  | cycle | 한 바퀴 돌아 다시 처음으로 (가설 검증 사이클, 이벤트 루프) |
  | graph | 상자와 화살표로 잇는 관계 (컴포넌트 트리, 상태 전이, 분기) |
  | bars | 숫자를 막대로 견주기 (개선 전후 수치, 두 집단의 비율) |
  | funnel | 단계마다 줄어드는 퍼널 (단계별 전환율, 개선 전후 퍼널, 지금 이야기하는 단계만 밝히기) |
  | crowd | 사람들이 깔때기를 지나며 줄어드는 장면 (퍼널이 무엇인지 처음 설명할 때) |
  | decision | 질문에 답하며 내려가는 판단 흐름 (언제 무엇을 고를지 정리할 때) |
  | sequence | 누가 누구에게 무엇을 보내는지 시간 순서로 (네트워크 요청과 응답, 핸드셰이크) |
  | trees | 트리와 트리가 바뀌는 모습 (가상 DOM 비교, 컴포넌트 트리) |
  | stacks | 한 칸을 열면 다음 묶음이 나오는 구조 (폴더 계층, 레이어와 슬라이스) |
  | folders | 폴더마다 바뀌는 파일을 견주기 (흩어진 수정과 한 폴더에서 끝나는 수정) |
  | range | 사람마다 다른 범위와 원하는 지점 (의견 차이, 허용 범위) |

- 화면 캡처, 사진, 손그림 원본, 출처를 밝힌 대표 그림은 그대로 둡니다. 도형과 글자로만 된 그림(퍼널, 순서도, 구조도)을 이 틀로 다시 그리고, 숫자와 이름은 원본 그대로 옮깁니다.
- 남의 사이트에 있는 그림 주소를 바로 걸지 않습니다. 주소가 바뀌면 그림이 깨지므로 글의 내용으로 새로 그립니다.
- 사람은 얼굴 없이 머리와 어깨만 그립니다.
- 강조(highlight)는 독자가 가장 먼저 봐야 할 한 곳에만 줍니다.
- 상자 이름은 짧은 명사(한글 12자 안쪽), 작은 설명은 18자 안쪽, 손글씨 메모는 왜 그런지 무엇이 바뀌는지만 짧게.
- 선 이름은 그 선에서 오가는 일(부르는 함수, 보내는 요청, 걸리는 시간)을 적습니다. 코드가 선 위에 얹지 않고 선 곁의 빈자리에 놓습니다.
- 나란한 상자에 메모를 둘 이상 달 때는 한 줄에 들어가게 짧게 씁니다. 길면 코드가 그림을 세로로 놓아 메모를 상자마다 한 줄씩 떼어 놓습니다.
- 그림 아래 설명(caption)은 그림이 말하려는 것을 한 문장으로 끝맺어 씁니다. 화면 읽기 프로그램도 이 문장을 읽습니다.
- 그림 앞이나 뒤 문장이 그림이 말하는 것을 짚어 줍니다. 그림만 덩그러니 두지 않습니다.
- 글자 크기는 휴대폰 폭(340)으로 줄어도 11px 이상이 되게 코드가 정해 둡니다. 글을 짧게 쓸수록 시원해집니다.

## 하지 않는 것

이 목록은 [../visuals/rules.ts](../visuals/rules.ts) 의 `DONTS` 와 같은 순서입니다. 검사 코드가 있는 규칙은 검사기가 잡고, 없는 규칙은 사람이 눈으로 봅니다.

| 규칙 | 하지 않는 것 | 검사 코드 |
| --- | --- | --- |
| `reuse` | 다른 글의 낙서를 다시 쓰거나 조금만 바꿔 쓰기. 이름이 같거나, 같은 획이 많거나, 점이 놓인 자리가 대부분 겹치면 걸립니다. | name-taken, reused-strokes, motif-reused |
| `overlap` | 글자끼리, 글자와 선, 글자와 상자 테두리가 겹치기. 상자 밖으로 글자가 삐져나오기. 나란한 메모가 바짝 붙어 한 문장처럼 이어져 읽히기. | text-overlap, text-too-close, text-on-line, text-on-border, text-in-box, text-overflow, out-of-bounds |
| `vague` | 그림만 보고는 뜻을 알 수 없는 이름. "건너뛴 화살표"처럼 그림 모양을 부르는 말 대신 거기서 무슨 일이 일어나는지 적습니다. 긴 이름이 낱말 중간에서 잘리게 두지 않습니다. | drawing-word, word-broken |
| `childish` | 얼굴(눈, 입), 캐릭터, 하트, 반짝이 여러 개 같은 유치한 장식. 우주를 그릴 때도 얼굴 달린 로켓, 우주인 캐릭터, 외계인, 웃는 별, 은하 그라데이션은 넣지 않습니다. 어른이 쓰는 작업 노트의 낙서처럼 담백하게 그립니다. | face-like, too-many-sparkles, childish-word |
| `heavy` | 면을 먹으로 꽉 채우거나 굵은 획을 남발해 그림이 무거워 보이기. 먹 칠은 화살촉과 작은 점에만 씁니다. | heavy-ink, heavy-fill, heavy-line |
| `dark` | 칠한 면이나 강조 색이 바탕만큼 어두워 그림이 꺼져 보이기. 칠한 면과 바탕의 대비는 1.3 이상, 직접 고른 색은 어두운 바탕에서 3 이상. | fill-too-dark, color-too-dark |
| `icon-copy` | 전구, 톱니 하나만 덩그러니 놓는 아이콘 옮겨 그리기. 글의 생각을 장면으로 바꿉니다. | too-few |
| `busy` | 획을 가득 채워 빈자리가 없거나, 강조를 여러 곳에 주기. | too-many, tint, accent, too-many-highlights |
| `tiny` | 그림이 틀 한구석에 작게 쏠려 점처럼 보이기. | too-small, off-center, near-edge, out-of-box |
| `text-in-thumb` | 썸네일 안에 글자, 숫자, 로고 넣기. 제목은 사이트가 따로 붙입니다. | 눈으로 확인 |
| `effects` | 그라데이션, 3D, 광택, 그림자 효과. 연필과 색연필로만 그립니다. | 눈으로 확인 |
| `spoiler` | 감상 글 그림에 줄거리, 결말, 인물의 운명 담기. | 눈으로 확인 |
| `private` | 전화번호, 인터뷰 참여자 닉네임, 테스트 계정을 그림 글자에 넣기. | 눈으로 확인 |

글자에는 가운뎃점(·)과 줄표(—)를 쓰지 않고, 서비스 이름은 항상 소문자 knot 으로 씁니다(banned-char, knot-case).

## 좋은 예와 나쁜 예

설계도는 [../examples/](../examples/) 에 있고, `/studio/design` 에서 그림과 검사 결과를 나란히 볼 수 있습니다.
나쁜 예는 일부러 규칙을 어긴 설계도라 검사기가 반드시 잡아야 합니다(`$expect` 에 적은 코드). 검사기를 고친 뒤에도 나쁜 예가 계속 걸리는지 `design-system/scripts/check.mjs` 가 확인합니다.

### 좋은 예

| 설계도 | 왜 좋은가 |
| --- | --- |
| [thumb-rendercommit](../examples/good/thumb-rendercommit.json) | 렌더와 커밋을 "점선으로 그려 본 화면이 실선 화면으로 옮겨지는 장면"으로 바꿨습니다. 칠한 면은 오른쪽 화면 하나, 강조는 화살표 하나입니다. |
| [flow-render-commit](../examples/good/flow-render-commit.json) | 세 단계, 강조는 커밋 한 곳, 메모는 "여러 번 해도 괜찮아" 한 줄입니다. |
| [layers-frontend](../examples/good/layers-frontend.json) | 층마다 칩이 짧고, 화살표 메모가 의존 방향 하나만 말합니다. |
| [compare-before-after](../examples/good/compare-before-after.json) | 전과 후를 같은 기준의 항목으로 나란히 놓았습니다. |
| [cycle-hypothesis](../examples/good/cycle-hypothesis.json) | 네 단계 순환과 가운데 손글씨 하나로 주기를 말합니다. |
| [graph-fiber](../examples/good/graph-fiber.json) | 칸(col, row)을 나눠 선이 다른 상자를 가로지르지 않습니다. |
| [bars-lcp](../examples/good/bars-lcp.json) | 같은 단위의 수치 몇 개와 강조 막대 하나입니다. |
| [funnel-focus](../examples/good/funnel-focus.json) | 퍼널 전체를 두되 지금 이야기하는 두 단계만 밝힙니다. |
| [graph-bands](../examples/good/graph-bands.json) | 층 이름을 왼쪽 칸에 적고, 꺾인 선으로 의존 방향만 잇습니다. |

### 나쁜 예

| 설계도 | 무엇이 나쁜가 | 걸리는 검사 |
| --- | --- | --- |
| [reuse](../examples/bad/reuse.json) | 다른 글의 낙서를 화살표만 바꿔 다시 썼습니다. | reused-strokes |
| [childish](../examples/bad/childish.json) | 웃는 얼굴의 서버 캐릭터에 반짝이를 뿌렸습니다. | face-like, too-many-sparkles, childish-word |
| [heavy](../examples/bad/heavy.json) | 큰 면을 먹으로 채우고 굵은 획을 여러 개 썼습니다. | heavy-ink, heavy-fill, heavy-line |
| [dark](../examples/bad/dark.json) | 바탕만큼 어두운 색을 직접 골랐습니다. | color-too-dark |
| [tiny](../examples/bad/tiny.json) | 그림을 왼쪽 위 구석에 작게 그렸습니다. | too-small, off-center |
| [icon](../examples/bad/icon.json) | "아이디어" 글에 전구 아이콘 하나만 덩그러니 놓았습니다. | too-few |
| [sketch-overlap](../examples/bad/sketch-overlap.json) | 두 상자를 같은 칸에 놓아 글자가 겹칩니다. | same-cell, text-overlap |
| [sketch-vague](../examples/bad/sketch-vague.json) | 선 이름이 그림 모양만 부르고, 긴 이름이 낱말 중간에서 잘립니다. | drawing-word, word-broken |
| [sketch-busy](../examples/bad/sketch-busy.json) | 모든 단계를 강조했습니다. | too-many-highlights |
| [sketch-text](../examples/bad/sketch-text.json) | 가운뎃점, 줄표, 대문자 서비스 이름을 썼습니다. | banned-char, knot-case |

## 그림 생성 모델을 꼭 써야 할 때

회고 글의 분위기 그림처럼 낙서 설계도로 그리기 어려울 때만 씁니다. 프롬프트 틀은 [../../skills/blog-visuals/prompts/image-model.md](../../skills/blog-visuals/prompts/image-model.md) 에 있고, 같은 규칙(어두운 바탕, 한 단계 밝은 먹색 칠, 글자와 얼굴 없음)을 지킵니다. 나온 그림은 사람이 꼭 확인합니다.
