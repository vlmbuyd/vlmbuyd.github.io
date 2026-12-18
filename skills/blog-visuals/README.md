# blog-visuals

vlmbuyd 블로그의 썸네일 낙서와 본문 기술 그림을 블로그 톤 앤 매너 그대로 만드는 스킬입니다.
Claude Code, Codex, Cursor 등 어떤 AI 도구에서 써도 같은 결이 나오도록, AI는 그림 설계도(JSON)만 쓰고 그림은 블로그 코드가 그립니다.

## 구성

```
skills/blog-visuals/
  SKILL.md                 스킬 본문 (언제, 어떻게)
  references/style-guide.md 디자인 시스템 규칙 문서로 가는 안내
  prompts/                  AI에게 주는 지침 (design-system/visuals/prompts.ts 에서 뽑은 사본)
    thumbnail.md            썸네일 낙서
    sketch.md               본문 그림
    image-model.md          그림 생성 모델을 꼭 써야 할 때
  scripts/visual.mjs        검사, 그리기, 요청 글 만들기, 낙서 저장
  agents/openai.yaml        Codex 표시 정보
  install.sh                사용자 스킬 폴더에 연결
```

토큰, 규칙, 틀, 예시, 그림 엔진은 디자인 시스템 폴더 [design-system/](../../design-system/README.md) 에 있고 블로그와 글쓰기 편집기가 함께 씁니다.

- `tokens.ts` 색, 굵기, 질감, 글꼴, 간격, 구도 값의 유일한 출처
- `rules/illustration.md` 무엇을 그릴지, 구도, 하지 않는 것, 좋은 예와 나쁜 예
- `templates/` 썸네일, 활동 그림, 본문 그림 여섯 종류의 틀
- `examples/good`, `examples/bad` 좋은 예와 검사기가 잡아야 하는 나쁜 예
- `visuals/` 낙서와 썸네일 그리기, 본문 그림 배치, 검사기, AI 지침

새로 그린 낙서는 `src/data/doodles.json` 에 쌓이고, `src/lib/doodles.ts` 가 기본 낙서와 합쳐 씁니다.

## 쓰는 법

블로그 저장소 뿌리에서:

```bash
node skills/blog-visuals/scripts/visual.mjs frame flow --out 새그림.json
node skills/blog-visuals/scripts/visual.mjs check design-system/examples/good/flow-render-commit.json
node skills/blog-visuals/scripts/visual.mjs render design-system/examples/good/graph-fiber.json --out /tmp/graph.png --theme light
node skills/blog-visuals/scripts/visual.mjs prompt thumbnail content/posts/article/글.md
node skills/blog-visuals/scripts/visual.mjs add-doodle 낙서.json --post content/posts/article/글.md
node skills/blog-visuals/scripts/visual.mjs check-post content/posts/article/글.md
```

사이트의 `/studio/visuals` 에서 예시를 보고, 설계도를 붙여 넣어 바로 그려 볼 수 있습니다. `/studio/design` 에서는 토큰, 틀, 좋은 예와 나쁜 예를 휴대폰, 태블릿, PC 폭으로 봅니다.

## 다른 AI 도구에서

- 저장소 안: Claude Code는 `.claude/skills/blog-visuals`, Codex는 `.agents/skills/blog-visuals` 링크로 바로 찾습니다. 그 밖의 도구는 저장소 뿌리의 `AGENTS.md` 를 읽습니다.
- 저장소 밖: `./install.sh` 로 사용자 스킬 폴더에 연결합니다.
- 스킬을 못 읽는 도구나 API: `visual prompt thumbnail <글.md>` 가 내주는 system, user 글을 그대로 붙여 넣고, 답으로 받은 JSON 을 `visual check` 로 검사합니다.

## 검사

```bash
npm test
npm run check:design
```
