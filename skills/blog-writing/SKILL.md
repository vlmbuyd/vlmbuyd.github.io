---
name: blog-writing
description: vlmbuyd 블로그(vlmbuyd.github.io)에 글을 올리기 전 마무리를 할 때 항상 사용한다. 어떤 글이든(개발글, 회고와 일기, 공부 노트, 에세이) 라이팅 스킬로 퇴고하고, 글 성격에 맞는 썸네일을 blog-visuals 규칙으로 그리고, 부탁받은 때만 본문 그림을 넣은 뒤 초안으로 올린다. "블로그에 올릴 거야", "이 글 다듬어서 올려줘", "퇴고하고 썸네일까지", "블로그 글로 마무리", http-study 등 다른 저장소에서 넘어온 초안 마무리, "/blog-writing" 에 적용한다.
---

# blog-writing

블로그에 올라가는 모든 글은 같은 마무리를 거친다. 글을 누가 어디서 썼든(편집기, 다른 저장소의 AI, 채팅 AI) 마지막은 이 순서다.

**글 성격 파악 → 라이팅 스킬로 퇴고 → 손 표시 두세 곳 → 썸네일 → (부탁받았을 때만) 본문 그림 → 검사 → 초안으로 올리고 알리기**

이 저장소의 글쓰기, 커밋 규칙은 [CLAUDE.md](../../CLAUDE.md) 에 있고 이 스킬보다 앞선다. 그림의 규칙은 [blog-visuals](../blog-visuals/SKILL.md) 에 있다. 이 스킬은 둘을 언제, 어떤 순서로 쓰는지만 정한다.

## 1. 글 성격 파악

머리말의 `category` 와 본문을 보고 고른다. 모드는 라이팅 스킬의 `references/modes/` 이름이다.

| 글 | category | 라이팅 스킬 모드 | 썸네일 |
| --- | --- | --- | --- |
| 개발글, 기술 정리 | `article` | `tech-blog` | 핵심 생각 하나를 사물 비유로 바꾼 새 낙서 |
| 회고, 일기 | `journal` | `retrospective` (생각 위주의 글은 `essay`) | 사진이 있으면 사진(`photo`)이 먼저, 없을 때만 낙서 |
| 공부 노트 | `study` | `tech-blog` (노트 형식 유지) | 노트의 핵심 장면 하나. 시리즈 글은 앞 회차와 결은 맞추고 장면과 색은 바꿈 |
| 문장만 다듬는 부탁 | 아무거나 | `polish` | 건드리지 않음 |

성격이 분명하지 않을 때만 한 번 묻는다.

## 2. 라이팅 스킬로 퇴고

1. 라이팅 스킬(비공개 저장소 `vlmbuyd/writing-skill`)을 찾는다. 블로그 옆 폴더 `../writing-skill` 이나 `WRITING_SKILL_DIR` 에 있으면 그것을, 클라우드 세션이면 저장소를 붙여(add_repo) 받는다. 내용을 이 저장소에 복사하거나 커밋하지 않는다.
2. 그 `SKILL.md`, 1단계에서 고른 `references/modes/<모드>.md`, `references/banned-patterns.md` 를 읽고 그대로 따른다. 퇴고한 뒤 `node <writing-skill>/scripts/lint.mjs <글.md>` 로 검사하고 error 를 없앤다.
3. **고치는 곳은 AI가 쓴 문장뿐이다.** 글쓴이가 직접 쓰거나 고친 문장, 인용, 코드, 링크, 쪽 번호는 한 글자도 바꾸지 않는다. 공부 노트의 `**내 정리**` 와 메모에서 온 문장도 글쓴이의 말이다. 어느 문장이 글쓴이의 것인지 모르면 고치지 않는다.
4. 라이팅 스킬을 구할 수 없으면 퇴고를 건너뛰고, 알릴 때 "편집기의 퇴고 단추로 라이팅 스킬 퇴고를 하세요" 라고 적는다.

## 3. 손 표시

꼭 남기고 싶은 문장 두세 곳에 `==짧은 구절==` (밑줄) 이나 `((한 단어))` (동그라미) 를 넣는다. 문장은 고치지 않고 표시만 더한다. 이미 표시가 있으면 더하지 않는다.

작품 이름(책, 영화, 애니메이션)은 `<<작품 이름>>` 으로 적으면 회색 낫표(「 」)가 그려진다. 강조가 아닌 표기라서 위의 두세 곳에 세지 않는다.

## 4. 썸네일

[blog-visuals](../blog-visuals/SKILL.md) 의 "썸네일 낙서" 순서를 그대로 따른다. 글마다 새 낙서를 그리고, 검사를 통과시킨 뒤 붙인다.

```bash
node skills/blog-visuals/scripts/visual.mjs add-doodle 낙서.json --post <글.md>
```

## 5. 본문 그림과 개념 지도는 부탁받았을 때만

글쓴이가 "그림 넣어줘", "개념 지도 그려줘", "이 부분 도식화" 처럼 부탁한 때만 그린다. 그릴 때는 blog-visuals 의 "본문 그림" 순서대로 설계도를 쓰고 검사해 ```` ```sketch ```` 블록으로 문단 사이에 넣는다. 개념 지도는 관계도(`graph`)다. 다른 도구로 그린 이미지는 넣지 않는다.

## 6. 검사

```bash
node skills/blog-visuals/scripts/visual.mjs check-post <글.md>
```

공부 노트는 형식(책 내용 정리, `> [!question]` 질문 절, `**내 정리**`, `## 출처`)이 그대로 남았는지 본다. 노트 형식은 http-study 저장소의 공부 짝 스킬이 정한다: https://github.com/vlmbuyd/http-study/blob/main/.agents/skills/http-study/references/format.md

## 7. 올리고 알리기

1. 글은 `content/drafts/<category>/<파일>.md` 에 둔다. `content/posts/` 에 바로 쓰지 않는다. 발행은 글쓴이가 편집기에서 한다.
2. 바뀐 파일(초안, `src/data/doodles.json`)을 커밋하고 `git pull --rebase` 뒤 main 에 푸시한다. 커밋 작성자는 CLAUDE.md 대로 한 사람뿐이다.
3. 글쓴이에게 알린다: "편집기에서 이 초안을 열고(저장소에 있는 초안), 비어 있는 자리를 채운 뒤 발행하세요." 공부 노트는 "AI 정리본 받기" 로 받는다.

## 다른 저장소에서 넘어온 글

- **공부 노트**: http-study 저장소의 공부 짝 스킬은 "정리해줘" 에서 노트를 그 저장소의 `study-log/<주제>.md` 에 두는 데서 끝난다. 그 저장소는 스터디원이 함께 보므로 이 블로그 얘기를 두지 않는다. 글쓴이가 가져와 달라고 하면 옆 폴더(`../http-study/study-log/`)의 노트를 `content/drafts/study/` 로 옮기고, 머리말에 `category: study`, `series: network`, `motif: network`, `color: sky` 를 채운 뒤 2단계부터 이어서 마무리한다. 채팅 AI 에게 줄 이 블로그용 덧붙임은 편집기 `ImportNote.tsx` 의 `BLOG_ADDON` 에만 있다. 책을 읽고 묻고 답하는 일, 쪽 번호표, 절별 본문은 모두 http-study 저장소에 있고 이 저장소에는 두지 않는다.
- **채팅 AI 에서 온 글**: 글쓴이가 편집기 첫 화면의 "공부 대화로 노트 만들기" 나 새 글에 붙여 넣는다. 편집기의 퇴고, ⋯ → 썸네일 단추가 이 스킬과 같은 순서의 요청문을 만든다. 브라우저 속 AI가 그 작업대를 채울 때는 [blog-editor-assistant](../blog-editor-assistant/SKILL.md) 를 따른다.

## 문장 규칙

- 가운뎃점(·)과 줄표(—)를 쓰지 않는다. 문장은 끝맺음까지 온전하게 쓴다.
- 서비스 이름 knot 는 소문자. 꼭 필요하지 않은 날짜와 시각을 적지 않는다.
- 영화, 애니메이션 감상은 내용을 미리 밝히지 않는다.
