# concept-map

블로그 글 속 컨셉 맵을 어떤 AI 에게 맡겨도 같은 결로 나오게 하는 스킬입니다.
AI 는 좌표 없이 카드와 연결만 적은 초안을 내고, 카드 크기와 자리는 블로그 코드가 정합니다.

- 지침, 검사, 배치: `src/lib/conceptMapDraft.ts` 한 곳. 편집기의 AI 창, API 키로 바로 부탁하기, 이 폴더의 명령줄이 모두 이것을 씁니다.
- `guide.md` 는 그 지침의 사본입니다. 지침을 고친 뒤 `node skills/concept-map/scripts/map.mjs guide --write` 로 다시 만듭니다.
- 블로그는 ```canvas 블록에 초안이 그대로 들어 있어도 그 자리에서 배치해 그립니다. 그래서 마크다운만 쓸 수 있는 곳에서도 됩니다.

쓰는 곳마다

- Claude Code, Codex: 저장소 안에서는 `.claude/skills`, `.agents/skills` 링크로 바로 잡힙니다.
- Claude 앱: 설정의 스킬(Capabilities)에서 이 폴더를 zip 으로 묶어 올립니다. `guide.md` 가 함께 가야 합니다.
- Claude in Chrome: 확장의 지침에 SKILL.md 내용을 넣어 둡니다. 편집기 요청문에 지침이 들어 있어서 SKILL.md 만으로 충분합니다.

편집기 화면의 이름(id)을 바꿀 때는 `src/app/studio/write/editor/MapAI.tsx`, `Workbench.tsx` 와 SKILL.md 의 표를 함께 고칩니다.
