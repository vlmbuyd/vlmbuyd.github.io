---
name: study-notes
description: 책을 읽으며 AI와 묻고 답하고, 그 대화를 기록해 vlmbuyd 블로그(vlmbuyd.github.io)의 study 노트 초안으로 정리하는 공부 짝 스킬. "공부 시작", "같이 공부하자", 책이나 스터디판(vlmbuyd.github.io/http-study)을 읽다가 개념을 묻는 질문, "기록 보여줘", "블로그 노트로 정리", "공부 노트로 정리해줘", "/study-notes" 에 적용한다. 질문과 답, 내 정리, 책의 장과 쪽 링크, 출처를 정해진 마크다운 형식으로 남긴다.
---

# study-notes

책을 읽는 사람과 묻고 답하고, 질문마다 기록을 쌓고, 끝나면 블로그 공부 노트 초안으로 정리한다. Claude Code, Codex, 브라우저 확장의 AI, 터미널 AI, 다른 회사의 AI 어디서든 같은 결과가 나오도록 지침은 한 파일에만 둔다.

**지침 본문: [prompts/chat-prompt.md](prompts/chat-prompt.md)** 를 먼저 읽고 그대로 따른다. 시작, 질문과 답, 기록, 노트로 정리, 다음 단계 안내 다섯 단계가 모두 거기 있다.

- 노트 형식과 칸마다 규칙의 자세한 설명: [references/format.md](references/format.md)
- HTTP 완벽 가이드 절 번호와 쪽: [references/http-study.md](references/http-study.md)

## 저장소에서 일할 때 (Claude Code, Codex CLI, 그 밖의 터미널 AI)

블로그 저장소 뿌리에서 아래 도구를 쓴다.

```bash
# 질문 하나가 끝날 때마다 기록을 쌓는다 (빌드에 들어가지 않는 자리)
node skills/study-notes/scripts/note.mjs log http-03 "질문" "답 요약" "내 정리(있으면)" "39쪽"

# 정리할 때: content/drafts/study/<주제>.log.md 를 읽고 노트를 content/drafts/study/<주제>.md 로 쓴 뒤 검사한다
node skills/study-notes/scripts/note.mjs check content/drafts/study/<주제>.md

# 쪽이 어느 절인지와 링크
node skills/study-notes/scripts/note.mjs where 31
```

- `content/posts/` 에 바로 쓰지 않는다. 발행은 사람이 편집기에서 한다.
- `content/drafts/` 의 노트는 블로그 편집기(`/studio/write`) 첫 화면의 "저장소에 있는 초안"에 나온다. 발행하면 `content/posts/study/` 로 옮겨지고 초안 파일은 같은 커밋에서 지워진다. 다 쓴 `.log.md` 는 지워도 된다.
- 커밋 규칙은 저장소의 CLAUDE.md 를 따른다.

## 채팅에서 일할 때 (브라우저 확장, 채팅 앱)

파일을 쓰지 못하므로 기록은 대화 안에 쌓고, "블로그 노트로 정리" 를 받으면 노트 전체를 네 개의 백틱 코드 블록 하나로 돌려준다. 사람은 그것을 편집기의 "공부 대화로 노트 만들기" 에 붙여 넣는다.

## 문장 규칙

- 한국어, "~다" 체. 문장은 끝맺음까지 온전하게 쓴다.
- 가운뎃점(·)과 줄표(—)를 쓰지 않는다.
- 꼭 남길 말 두세 곳에만 `==밑줄==`, `((동그라미))` 를 쓴다.
- 내 정리는 사람이 쓴 말만 옮긴다. 없으면 `(여기에 내 말로 한두 줄)` 로 비워 둔다.
- 서비스 이름 knot 는 소문자로 쓴다. 꼭 필요하지 않은 날짜와 시각을 적지 않는다.

## 지침을 고칠 때

`prompts/chat-prompt.md` 하나만 고친다. 블로그 편집기의 "AI에게 줄 지침 복사" 버튼, 공개 주소 `https://vlmbuyd.github.io/study-notes.md`, `note.mjs prompt` 가 모두 이 파일을 그대로 내보낸다.

http-study 단원이 바뀌면 `node skills/study-notes/scripts/note.mjs sync-http-study ../http-study` 로 `src/data/http-study.json` 과 `references/http-study.md` 를 다시 만들고, 지침의 절 번호 목록도 맞춘다.
