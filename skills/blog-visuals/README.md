# blog-visuals

vlmbuyd 블로그의 썸네일 낙서와 본문 기술 그림을 블로그 톤 앤 매너 그대로 만드는 스킬입니다.
Claude Code, Codex, Cursor 등 어떤 AI 도구에서 써도 같은 결이 나오도록, AI는 그림 설계도(JSON)만 쓰고 그림은 블로그 코드가 그립니다.

## 구성

```
skills/blog-visuals/
  SKILL.md                 스킬 본문 (언제, 어떻게)
  references/style-guide.md 톤 앤 매너 설명
  prompts/                  AI에게 주는 지침 (src/lib/visuals/prompts.ts 에서 뽑은 사본)
    thumbnail.md            썸네일 낙서
    sketch.md               본문 그림
    image-model.md          그림 생성 모델을 꼭 써야 할 때
  examples/                 설계도 예시 (본문 그림 6종, 낙서 1개)
  scripts/visual.mjs        검사, 그리기, 요청 글 만들기, 낙서 저장
  agents/openai.yaml        Codex 표시 정보
  install.sh                사용자 스킬 폴더에 연결
```

코드는 `src/lib/visuals/` 에 있고 블로그와 글쓰기 편집기가 함께 씁니다.

- `rules.ts` 색, 굵기, 글자 크기 같은 규칙 값
- `doodle.ts` 썸네일 낙서를 사이트와 똑같이 그리기, 낙서 저장
- `spec.ts` 본문 그림 설계도 형식
- `sketch.ts` 본문 그림 배치와 손그림 그리기, ```sketch 블록 바꾸기
- `check.ts` 겹침, 크기, 표기 검사
- `prompts.ts` AI 지침과 요청 글, 답 읽기

새로 그린 낙서는 `src/data/doodles.json` 에 쌓이고, `src/lib/doodles.ts` 가 기본 낙서와 합쳐 씁니다.

## 쓰는 법

블로그 저장소 뿌리에서:

```bash
node skills/blog-visuals/scripts/visual.mjs check skills/blog-visuals/examples/flow-render-commit.json
node skills/blog-visuals/scripts/visual.mjs render skills/blog-visuals/examples/graph-fiber.json --out /tmp/graph.png --theme light
node skills/blog-visuals/scripts/visual.mjs prompt thumbnail content/posts/article/글.md
node skills/blog-visuals/scripts/visual.mjs add-doodle 낙서.json --post content/posts/article/글.md
node skills/blog-visuals/scripts/visual.mjs check-post content/posts/article/글.md
```

사이트의 `/studio/visuals` 에서 예시를 보고, 설계도를 붙여 넣어 바로 그려 볼 수 있습니다.

## 다른 AI 도구에서

- 저장소 안: Claude Code는 `.claude/skills/blog-visuals`, Codex는 `.agents/skills/blog-visuals` 링크로 바로 찾습니다. 그 밖의 도구는 저장소 뿌리의 `AGENTS.md` 를 읽습니다.
- 저장소 밖: `./install.sh` 로 사용자 스킬 폴더에 연결합니다.
- 스킬을 못 읽는 도구나 API: `visual prompt thumbnail <글.md>` 가 내주는 system, user 글을 그대로 붙여 넣고, 답으로 받은 JSON 을 `visual check` 로 검사합니다.

## 검사

```bash
node --import ./skills/blog-visuals/scripts/register.mjs --test tests/visuals.test.mjs
```
