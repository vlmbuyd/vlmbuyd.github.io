# study-notes

책을 읽으며 AI와 묻고 답하고, 그 대화를 기록해 블로그 공부 노트 초안으로 정리하는 공부 짝 스킬입니다. 지침은 [prompts/chat-prompt.md](prompts/chat-prompt.md) 한 파일이고, 어디서 쓰든 이 파일 하나를 읽게 합니다.

## 구성

```
skills/study-notes/
  SKILL.md                    스킬 본문 (Agent Skills 형식: Claude, Codex 가 읽음)
  prompts/chat-prompt.md      공부 짝 지침 (시작, 질문과 답, 기록, 정리, 안내)
  references/format.md        노트 형식과 칸마다 규칙
  references/http-study.md    HTTP 완벽 가이드 절 번호와 쪽 (자동 생성)
  scripts/note.mjs            지침 출력, 기록 쌓기, 검사, 쪽 찾기, 쪽수표 만들기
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
| claude.ai, ChatGPT 같은 채팅 앱 | 위와 같습니다. 프로젝트 지침이나 맞춤 지침에 지침을 넣어 두면 매번 붙여 넣지 않아도 됩니다 |

## 흐름

1. 책을 읽다가 AI에게 "공부 시작" 이라고 하고 묻는다. AI는 짧게 답하고 근거 쪽을 함께 말하며, 가끔 내 말로 한 줄 정리해 보라고 권한다.
2. AI는 질문마다 질문, 답 요약, 내 정리, 근거를 기록한다. 저장소에서는 `.log.md` 파일에, 채팅에서는 대화 안에 쌓는다.
3. "블로그 노트로 정리" 라고 하면 노트 초안이 나온다. 저장소에서는 `content/drafts/study/` 에 파일로, 채팅에서는 코드 블록으로.
4. 블로그 `/studio/write` 에서 초안을 열고(붙여 넣기 또는 "저장소에 있는 초안"), 내 정리를 채워 발행한다.
