# design-system

vlmbuyd 블로그의 화면 무드와 손그림 일러스트를 한 폴더에 모은 디자인 시스템입니다.
블로그 썸네일과 글 속 그림을 Claude, Codex 등 어떤 AI가 만들어도 지금 블로그 무드로 나오게 하는 것이 목적입니다.

## 한 줄로

AI는 무엇을 그릴지만 JSON 으로 정하고, 색과 선 굵기와 연필 결과 배치는 이 폴더의 토큰과 코드가 정합니다. 검사기가 규칙을 어긴 곳을 잡습니다.

## 구성

```
design-system/
  tokens.ts              값의 유일한 출처: 색, 선 굵기, 종이 질감, 글꼴, 간격, 움직임, 그림 구도
  tokens.css             tokens.ts 로 만든 CSS 변수 (블로그 화면이 씀, 손으로 고치지 않음)
  tokens.json            tokens.ts 로 만든 W3C 디자인 토큰 형식 (다른 도구와 앱이 읽음)
  rules/
    illustration.md      그림 규칙: 무엇을, 어떤 구도로, 하지 않는 것, 좋은 예와 나쁜 예
    ui.md                화면 규칙: 무드, 변수 쓰는 법, 하지 않는 것
  templates/             틀: 썸네일, 활동 그림, 본문 그림(flow, layers, compare, cycle, graph, bars, funnel, crowd, decision, sequence, trees, stacks, folders, range, workflow)
  examples/
    good/                좋은 예 설계도
    bad/                 나쁜 예 설계도. $expect 에 적은 검사 코드로 반드시 걸려야 함
  visuals/               그림 엔진: 설계도 형식, 손그림 그리기, 썸네일 구도, 검사기, AI 지침
  scripts/
    tokens.mjs           tokens.css, tokens.json 만들기 (--check 로 최신인지 보기)
    check.mjs            이 폴더 전체 검사
    register.mjs, hook.mjs  Node 에서 .ts 를 바로 불러오게 하는 고리
```

## 블로그와 이어진 곳

| 블로그 | 디자인 시스템에서 가져오는 것 |
| --- | --- |
| `src/app/layout.tsx` | `@ds/tokens.css` 를 맨 먼저 불러오고, 브라우저 테마 색도 토큰에서 |
| `src/styles/global.css` | 토큰 블록 없이 CSS 변수만 씀 |
| `src/lib/writingBoxes.ts`, `src/styles/prose.css` | 편집기와 본문에서 인용문, 콜아웃, 접기에 쓰는 다섯 색(`WRITING_COLORS`)과 테마별 농도(`WRITING_MIX`) |
| `src/components/PencilDefs.tsx` | 연필 결 필터(`pencilDefs`) |
| `src/components/Thumbnail.tsx` | 썸네일 구도(`nightLayout`, `paperLayout`, `bareLayout`)와 칠 색 |
| `src/components/Doodle.tsx`, `ActivityMark.tsx`, `ChapterArt.tsx` | 선 굵기, 점선 간격, 칠 어긋남, 활동 그림 칠 |
| `src/lib/art.ts` | 썸네일 색 고르기(`artColors`) |
| `src/components/ThemeToggle.tsx`, `Header.tsx`, `ToTop.tsx` | 우주 낙서 포인트(고리 행성과 궤도 달, 로고 한 획 그리기, 궤적 별)와 움직임 토큰 |
| `src/styles/global.css`, `public/cosmos/` | 그림을 불러오는 동안의 흐린 미리보기 위에 얹는 별과 궤도, 우주선과 먼지 별 그림 |
| `scripts/check-css.mjs` | 블로그 CSS 가 토큰 값을 그대로 베끼지 않았는지 검사 |
| `src/lib/visuals` | 그림 엔진 전체를 다시 내보냄. 편집기와 마크다운이 씀 |
| `skills/blog-visuals` | AI가 따르는 스킬. 이 폴더의 규칙, 틀, 검사기를 씀 |
| `/studio/design` | 토큰, 틀, 좋은 예와 나쁜 예를 휴대폰, 태블릿, PC 폭으로 미리 보고 검사 |
| [글 블록 색상](https://vlmbuyd.github.io/studio/design/#writing-colors) | 글에서 쓸 색을 골라 먹빛 밤과 남색 밤에서 나란히 비교 |

블로그 코드는 `@ds/...` 경로로만 이 폴더를 부릅니다(`tsconfig.json` 의 paths). 이 폴더는 블로그 코드(`@/...`), React, Next 를 부르지 않습니다. `scripts/check.mjs` 가 지킵니다.

## 쓰는 법

저장소 뿌리에서:

```bash
# 토큰을 고친 뒤 CSS, JSON 다시 만들기
node design-system/scripts/tokens.mjs

# 이 폴더 전체 검사 (토큰 최신, 바깥 의존 없음, 틀과 좋은 예 통과, 나쁜 예는 걸림, 규칙 문서 빠짐 없음)
# 이어서 블로그 CSS 가 토큰과 같은 색, 움직임 곡선을 그대로 적지 않았는지 봅니다
npm run check:design

# 그림 하나 검사하고 그려 보기 (블로그 스킬 명령)
node skills/blog-visuals/scripts/visual.mjs check design-system/templates/flow.json
node skills/blog-visuals/scripts/visual.mjs render design-system/templates/thumbnail.json --out /tmp/thumb.png
```

값을 바꿀 때는 `tokens.ts` 만 고칩니다. 규칙을 바꿀 때는 `rules/illustration.md` 와 `visuals/rules.ts` 의 `DONTS` 를 함께 고치고, 그 규칙을 어긴 나쁜 예를 `examples/bad/` 에 하나 더합니다.

## 다른 앱으로 떼어 낼 때

atlas 나 arche 같은 두 번째 앱이 쓰게 되면:

1. 이 폴더를 통째로 새 저장소(또는 npm 워크스페이스 패키지)로 옮깁니다. `package.json` 에 이름(`@vlmbuyd/design-system`)과 내보내는 경로가 이미 적혀 있습니다. 필요한 패키지는 `zod` 하나입니다.
2. 블로그의 `tsconfig.json` 에서 `@ds/*` 를 새 패키지 경로로 바꿉니다. 블로그 코드는 `@ds/...` 로만 불러서 다른 곳은 고치지 않아도 됩니다.
3. 블로그에만 있는 것은 블로그에 남습니다: 낙서 모음(`src/lib/doodles.ts`, `src/data/doodles.json`), 글 앞머리 읽기, 스킬의 글 검사(`check-post`).
4. 새 앱은 `tokens.css` 를 불러오고, 그림이 필요하면 `visuals` 를 씁니다. 앱만의 글 종류가 있으면 `tokens.ts` 의 `CATEGORY_PENCIL`, `LOOK_BY_CATEGORY` 에 더합니다.
