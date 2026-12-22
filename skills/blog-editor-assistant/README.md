# blog-editor-assistant

블로그 글쓰기 편집기(/studio/write)의 AI 작업대를 브라우저 속 AI나 Claude 앱이 대신 채우게 하는 스킬입니다.
API 키 없이 Claude 구독(앱, 크롬 확장)만으로 퇴고, 썸네일, 본문 그림, 컨셉 맵, 빈 페이지 글의 자리 찾기를 하기 위해 만들었습니다.
컨셉 맵의 지침과 초안 형식은 skills/concept-map 에 따로 있습니다.

- Claude 앱: 설정의 스킬(Capabilities)에서 이 폴더를 zip 으로 묶어 올립니다.
- Claude in Chrome: 확장의 단축 명령이나 지침에 SKILL.md 내용을 넣어 둡니다.
- Claude Code, Codex: 이 폴더를 각 도구의 skills 폴더에 복사합니다.

규칙은 편집기가 만드는 요청문에 들어 있어서, 이 파일은 "어디를 읽고 어디에 붙여 넣을지"만 다룹니다.
작업대의 이름(id)을 바꿀 때는 src/app/studio/write/editor/Workbench.tsx 와 SKILL.md 를 함께 고칩니다.
자리 찾기의 요청문과 답 검사는 src/app/studio/write/lib/place.ts, 시트는 editor/PlaceSheet.tsx 에 있습니다.
