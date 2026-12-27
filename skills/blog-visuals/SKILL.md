---
name: blog-visuals
description: vlmbuyd 블로그(vlmbuyd.github.io)의 썸네일과 본문 그림을 만들 때 항상 사용한다. 새 글이나 시리즈 회차의 썸네일 낙서, 개발글의 흐름도, 구조도, 전후 비교, 순환도, 관계도, 수치 막대 같은 기술 그림, 회고 글의 분위기 그림까지 포함한다. "썸네일 만들어줘", "그림 넣어줘", "도식화", "다이어그램", "시각화", "일러스트", "/blog-visuals" 요청에 적용한다. 블로그의 연필 손그림 톤 앤 매너를 어떤 AI 도구에서든 똑같이 지키도록, 그림은 JSON 설계도로 내고 블로그 코드가 그린다.
---

# blog-visuals

이 블로그의 그림은 "AI가 무엇을 그릴지 정하고, 블로그 코드가 어떻게 그릴지 정하는" 방식으로 만든다.
색, 선 굵기, 연필 결, 글꼴, 배치는 저장소의 디자인 시스템(`design-system/`)이 정한다. 그래서 Claude, Codex, Cursor 어디서 만들어도 같은 결이 나온다.
값은 `design-system/tokens.ts` 한 곳에만 있고, 그림 규칙은 `design-system/rules/illustration.md` 에 있다.
SVG나 이미지를 직접 그리지 않는다. 설계도(JSON)를 쓰고, 검사하고, 고친다.

작업은 블로그 저장소 뿌리에서 한다. 명령은 모두 `node skills/blog-visuals/scripts/visual.mjs` (아래 `visual`) 로 실행한다. Node 22.18 이상이 필요하다.

## 1. 무엇을 만들지 고르기

- **썸네일 낙서**: 새 글, 시리즈 새 회차. 글마다 새 낙서를 그린다. 이미 있는 낙서를 다시 쓰지 않는다.
- **본문 그림**: 글만으로 머릿속에 그리기 어려운 흐름, 층, 비교, 반복, 관계, 수치가 있는 자리. 문단 하나에 그림 하나.
- **회고 글**: 사진이 있으면 사진이 먼저다(`photo`). 사진이 없을 때만 낙서를 그린다.
- **활동 그림**: 활동 목록과 상세 머리의 그림. 썸네일 낙서와 같은 형식이고 바탕 없이 놓인다.
- 그림 파일이 꼭 필요할 때만 `prompts/image-model.md` 로 그림 생성 모델에 맡긴다.

무엇을 그릴지, 구도, 하지 않는 것, 좋은 예와 나쁜 예는 [design-system/rules/illustration.md](../../design-system/rules/illustration.md) 에 있다. 처음 그릴 때 한 번 읽는다.
틀은 `visual frame` 으로 본다. 썸네일, 활동 그림, 본문 그림 종류마다의 틀이 `design-system/templates/` 에 있다.

## 2. 썸네일 낙서

1. 글을 읽고 핵심 생각 하나를 고른다. 그 생각을 사물이나 장면 비유로 바꾼다. 아이콘을 옮겨 그리지 않는다.
2. 시리즈 글이면 `visual prompt thumbnail <글.md>` 로 앞 회차의 낙서와 색을 확인한다. 결은 맞추고 장면과 색은 바꾼다.
3. `visual frame thumbnail --out 낙서.json` 으로 틀을 꺼내고, [prompts/thumbnail.md](prompts/thumbnail.md) 의 형식대로 낙서를 새로 쓴다. 200 x 200 좌표, 획 4~18개, 모양 이름(circle, rect, arrow 등)을 써도 된다. 틀의 획을 그대로 두면 검사기가 다시 쓴 것으로 잡는다.
4. `visual check 낙서.json` 으로 검사하고, "고칠 것"이 없어질 때까지 고친다. 다른 낙서와 거의 같은 획, 얼굴처럼 보이는 점, 너무 무거운 먹칠과 굵은 선, 바탕에 묻히는 어두운 색, 너무 작거나 한쪽에 몰린 그림을 잡는다.
5. `visual render 낙서.json --out /tmp/thumb.png` 로 그려 보고 눈으로 확인한다. 얼굴, 글자, 숫자가 없어야 한다. `--shape wide` 나 `--bare` 로 다른 자리 모양도 본다. 활동 그림은 `--activity --size list` 로 본다.
6. `visual add-doodle 낙서.json --post <글.md>` 로 `src/data/doodles.json` 에 더하고 글 앞머리에 `motif`, `color` 를 적는다. 본문은 건드리지 않는다.

## 3. 본문 그림

1. 그림이 들어갈 자리의 앞뒤 문단을 읽고 그림 종류를 고른다: flow(단계), layers(층), compare(전과 후), cycle(순환), graph(관계), bars(수치), funnel과 crowd(줄어드는 단계), decision(판단), sequence(주고받기), trees(트리), stacks(폴더 계층), folders(흩어진 수정과 모인 수정), range(범위), workflow(사람과 도구가 이어 가는 작업 흐름).
2. [prompts/sketch.md](prompts/sketch.md) 형식대로 설계도 JSON 을 쓴다. 글자는 짧게, 설명은 caption 한 문장으로.
3. `visual check 그림.json` 으로 검사한다. 글자 겹침, 상자 밖으로 삐져나온 글자, 선에 걸린 글자, 휴대폰에서 너무 작은 글자를 잡아 준다.
4. 글에는 이렇게 넣는다. 블로그와 글쓰기 편집기가 이 블록을 손그림 그림으로 바꾼다.

   ````markdown
   ```sketch
   { "kind": "flow", "caption": "...", "steps": [ ... ] }
   ```
   ````

5. 다 넣은 뒤 `visual check-post <글.md>` 로 글 전체를 한 번 더 본다.

## 4. 지키는 규칙

- "·" 와 "—" 는 쓰지 않는다. 팀 서비스 이름은 항상 소문자 knot. 검사기가 잡는다.
- 감상(review) 글 그림에는 줄거리, 결말, 인물의 운명을 담지 않는다.
- 우주 낙서 결: 장면에 어울리면 점선 궤도, 고리 행성, 별자리 선, 망원경, 별 표시 가운데 하나만 빌린다. 얼굴 달린 로켓, 우주인, 외계인, 웃는 별, 은하 그라데이션은 그리지 않는다. 이미 올린 썸네일은 다시 그리지 않는다.
- 글쓴이가 직접 고친 문장은 덮어쓰지 않는다. 그림을 넣을 때도 문단은 그대로 두고 블록만 더한다.
- 전화번호, 인터뷰 참여자 닉네임, 테스트 계정 같은 정보는 그림 글자에도 넣지 않는다.
- 어두운 바탕 위의 칠한 면을 바탕과 같은 검정으로 두지 않는다. 바탕 없이 놓는 그림과 PNG는 한 단계 밝은 종이색(`--paper-raised`, 파일로는 `#3B3833`)으로 칠하고, 색을 직접 고르면 검사기가 대비를 본다.
- 검사를 통과해도 마지막 판단은 눈이다. `visual render` 나 사이트의 `/studio/visuals` 에서 먹빛 밤, 남색 밤 모두 본다. 틀과 좋은 예, 나쁜 예는 `/studio/design` 에서 휴대폰, 태블릿, PC 폭으로 본다.

## 5. 편집기와 코드에서 쓰기

같은 기능을 함수로도 쓸 수 있다. 모두 `@ds/visuals` (블로그 안에서는 `@/lib/visuals` 도 같음) 에서 꺼낸다.

- 썸네일: `thumbnailPrompt` → AI → `parseDoodleReply` → `thumbnailSvg` 로 미리보기 → `toEntry` + `upsertDoodle` 로 `src/data/doodles.json` 저장
- 본문 그림: `sketchPrompt` → AI → `parseSketchReply` → `sketchFigure` 로 미리보기 → `sketchFence` 로 마크다운 블록 만들기
- 검사에 걸리면 `fixPrompt(이전 JSON, issues)` 로 다시 부탁한다.
- 낙서 검사에 `library` 로 기존 낙서 모음을 넘기면 다시 쓴 낙서를 잡는다.

## 6. 규칙을 바꿀 때

- 색, 선 굵기, 질감, 글꼴, 간격은 `design-system/tokens.ts` 만 고치고 `npm run tokens` 로 CSS 와 JSON 을 다시 만든다.
- 지침은 `design-system/visuals/prompts.ts` 를 고치고 `visual prompts --write` 로 `prompts/*.md` 사본을 다시 뽑는다.
- 하지 않는 것을 더하면 `design-system/visuals/rules.ts` 의 `DONTS`, `rules/illustration.md`, 그리고 그 규칙을 어긴 나쁜 예(`design-system/examples/bad/`) 를 함께 더한다.
- 마치면 `npm run check:design` 과 `npm test` 를 돌린다.
