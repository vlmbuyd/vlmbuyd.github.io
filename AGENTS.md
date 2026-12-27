# 이 저장소에서 일하는 AI 도구에게

이 저장소의 글쓰기와 커밋 규칙은 [CLAUDE.md](CLAUDE.md) 에 있습니다. 어떤 도구든 먼저 읽고 똑같이 지킵니다.

회사별 포트폴리오를 만들거나 고칠 때는 그 회사 공식 로고 심볼을 블로그 연필 낙서로 다시 그리고, `/studio/portfolios` 카드와 `/portfolio/<회사>/` 오른쪽 위와 PDF 표지에 같은 그림을 둡니다. 자세한 순서는 [skills/job-portfolio/SKILL.md](skills/job-portfolio/SKILL.md) 에 있습니다.

커밋 메시지는 무조건 영어로 씁니다. 커밋하기 전에 `git config core.hooksPath .githooks` 로 메시지 검사 훅을 켜 둡니다.

## 그림을 만들 때

썸네일 낙서, 본문 기술 그림(흐름도, 구조도, 비교, 순환, 관계, 수치)을 만들 때는 [skills/blog-visuals/SKILL.md](skills/blog-visuals/SKILL.md) 를 따릅니다.

- SVG나 이미지를 직접 그리지 않고, 설계도(JSON)를 써서 `node skills/blog-visuals/scripts/visual.mjs check` 로 검사합니다. 색과 선과 배치는 블로그 코드가 정합니다.
- 본문 그림은 글에 ```sketch 코드 블록으로 넣습니다.
- 글마다 새 썸네일 낙서를 그립니다. 다른 글의 낙서를 다시 쓰지 않습니다.
- 색, 선 굵기, 질감, 글꼴, 간격은 [design-system/tokens.ts](design-system/tokens.ts) 한 곳에만 있습니다. 그림 규칙은 [design-system/rules/illustration.md](design-system/rules/illustration.md), 틀은 `design-system/templates/` 에 있습니다. 값을 CSS 나 컴포넌트에 직접 적지 않습니다.

## 글을 올리기 전 마무리할 때

어떤 글이든 블로그에 올리기 전에는 [skills/blog-writing/SKILL.md](skills/blog-writing/SKILL.md) 를 따릅니다. 라이팅 스킬(vlmbuyd/writing-skill)로 퇴고하고, 글 성격에 맞는 썸네일을 blog-visuals 규칙으로 그리고, 본문 그림과 개념 지도는 글쓴이가 부탁할 때만 그립니다. 초안은 `content/drafts/` 에 두고, 발행은 글쓴이가 편집기에서 합니다. 다만 공부 대화를 정리해 달라고 하면 노트 발행, 시리즈 지도, 발표용 슬라이드([skills/study-slides/SKILL.md](skills/study-slides/SKILL.md)), 노션 학습 정리까지 한 번에 마칩니다(같은 스킬의 "공부 대화를 노트로 정리할 때").

## 책을 읽으며 공부할 때

HTTP 완벽 가이드 공부(범위 읽기, 묻고 답하기, 기록, 노트 정리)는 이 저장소의 일이 아닙니다. 공부 짝 스킬은 [vlmbuyd/http-study](https://github.com/vlmbuyd/http-study) 저장소에 있습니다. 그 저장소를 열고 "2장 공부할 거야" 라고 하면 됩니다. 그 저장소와 스터디판은 스터디원이 함께 쓰므로 이 블로그 얘기를 넣지 않습니다. 거기서 정리한 노트(`../http-study/study-log/`)를 가져와 달라고 하면 `content/drafts/study/` 로 옮기고 위의 blog-writing 순서로 마무리합니다.

글쓴이와 직접 묻고 답하며 공부할 때는 이론에서 멈추지 않고, 핵심 개념을 이해한 뒤에 현업에서 흔히 겪는 상황이나 글쓴이가 겪은 일을 꼬리 질문으로 던집니다(예: 502는 어떤 상황에서 나올까). 글쓴이가 먼저 답하게 하고, 사소한 것마다 묻지 않습니다.
