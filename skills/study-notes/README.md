# study-notes

책을 읽으며 AI와 묻고 답하고, 그 대화를 기록해 블로그 공부 노트 초안으로 정리하는 공부 짝 스킬입니다. 지침은 [prompts/chat-prompt.md](prompts/chat-prompt.md) 한 파일이고, 어디서 쓰든 이 파일 하나를 읽게 합니다.

## 구성

```
skills/study-notes/
  SKILL.md                    스킬 본문 (Agent Skills 형식: Claude, Codex 가 읽음)
  prompts/chat-prompt.md      공부 짝 지침 (시작, 질문과 답, 기록, 정리, 안내)
  references/format.md        노트 형식과 칸마다 규칙
  references/http-study.md    HTTP 완벽 가이드 절 번호와 쪽 (자동 생성)
  scripts/note.mjs            범위 읽기(start, read), 기록(log), 검사(check), 쪽 찾기(where), 지침 출력(prompt), 쪽수표(sync-http-study)
  agents/openai.yaml          Codex 표시 정보
  install.sh                  내 컴퓨터의 Claude Code, Codex 사용자 스킬 폴더에 연결
```

## 어디서든 쓰는 법

| 쓰는 곳 | 하는 일 |
| --- | --- |
| 블로그 저장소의 Claude Code, Codex | 따로 할 일 없음. `.claude/skills`, `.agents/skills` 에 연결돼 있고 AGENTS.md 가 가리킵니다. "공부 시작" 이나 "/study-notes" 로 부릅니다 |
| 다른 폴더의 Claude Code, Codex | `bash skills/study-notes/install.sh` 한 번 |
| 그 밖의 터미널 AI | `node skills/study-notes/scripts/note.mjs prompt` 로 지침을 출력해 붙여 넣습니다. 저장소에서 일하는 AI면 AGENTS.md 를 읽고 알아서 따릅니다 |
| 브라우저 확장 (Claude 사이드패널, Codex, 다른 확장) | "https://vlmbuyd.github.io/study-notes.md 를 읽고 그대로 따라 줘" 라고 보냅니다. 주소를 못 읽는 AI면 편집기의 "AI에게 줄 지침 복사" 를 눌러 붙여 넣습니다. Claude 사이드패널은 이 말을 단축 명령(/)으로 저장해 두면 다음부터 한 번에 부릅니다 |
| claude.ai, ChatGPT 같은 채팅 앱 | 한 번만: 프로젝트(또는 내 GPT)를 만들어 지침 칸에 `note prompt` 출력(편집기 "AI에게 줄 지침 복사")을, 파일에 `public/study-notes/http-book.md` 를 올립니다. 그다음엔 "2장 공부할 거야" 만 말합니다 |

채팅 AI는 책을 `https://vlmbuyd.github.io/study-notes/http/u번호.md` 에서 읽습니다. 스터디판은 자바스크립트로 그려져 주소만으로는 본문이 안 보일 수 있어서, `note.mjs sync-http-study ../http-study` 가 절마다 글자만 뽑아 `public/study-notes/http/` 에 둡니다. http-study 본문이 바뀌면 이 명령을 다시 돌립니다.

채팅 AI는 저장소를 못 만지므로 "AI에게 보내기, 정리본 받기" 대신 이렇게 합니다: 편집기 ⋯ → 마크다운 원문에서 메모를 복사해 "정리해줘" 와 함께 보내고, 받은 코드 블록을 편집기 첫 화면 "공부 대화로 노트 만들기" 에 붙여 넣습니다. 시리즈 회차와 파일 이름 앞머리(http-03-)는 편집기가 채웁니다.

## 흐름 (모니터 두 개)

한쪽 화면에 스터디판, 다른 쪽에 블로그 편집기를 띄우고 Claude Code(또는 다른 AI)와 대화한다.

1. **범위 미리 읽기**: "이번에 URL과 상대 경로, 메시지의 구조 공부할 거야" 라고 하면 AI가 `note start u2 u3` 로 그 범위의 책 본문과 AI 카드를 먼저 다 읽고, 스터디판 링크와 블로그 메모 시작 링크를 준다.
2. **묻고 답하기**: 블로그에 메모하면서 묻는다. AI는 읽어 둔 본문을 근거로 쪽과 함께 답한다.
3. **기록**: 질문이 풀릴 때마다 AI가 `note log` 로 기록을 쌓는다.
4. **정리**: 편집기에서 ⋯ → **AI에게 보내기** 를 누르고 "정리해줘" 라고 한다. AI가 내 메모와 대화를 합쳐, 내가 궁금해하고 배운 것 위주로 노트를 다듬는다. 내가 메모에 쓴 문장은 고치지 않는다.
5. **썸네일**: AI가 blog-visuals 스킬로 이 노트의 새 낙서를 그려 붙이고 저장소에 올린다.
6. **발행**: 편집기에서 **AI 정리본 받기** 를 누르고, 비워 둔 내 정리를 채워 발행한다. 받기 전 내 메모는 지난 판에 남는다.

`start`, `read` 는 블로그 옆 폴더에 http-study 저장소가 있으면 그것을, 없으면 공개 스터디판을 읽는다.
