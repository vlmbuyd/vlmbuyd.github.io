# 이 저장소에서 일하는 AI 도구에게

이 저장소의 글쓰기와 커밋 규칙은 [CLAUDE.md](CLAUDE.md) 에 있습니다. 어떤 도구든 먼저 읽고 똑같이 지킵니다.

## 그림을 만들 때

썸네일 낙서, 본문 기술 그림(흐름도, 구조도, 비교, 순환, 관계, 수치)을 만들 때는 [skills/blog-visuals/SKILL.md](skills/blog-visuals/SKILL.md) 를 따릅니다.

- SVG나 이미지를 직접 그리지 않고, 설계도(JSON)를 써서 `node skills/blog-visuals/scripts/visual.mjs check` 로 검사합니다. 색과 선과 배치는 블로그 코드가 정합니다.
- 본문 그림은 글에 ```sketch 코드 블록으로 넣습니다.
- 글마다 새 썸네일 낙서를 그립니다. 다른 글의 낙서를 다시 쓰지 않습니다.
- 색, 선 굵기, 질감, 글꼴, 간격은 [design-system/tokens.ts](design-system/tokens.ts) 한 곳에만 있습니다. 그림 규칙은 [design-system/rules/illustration.md](design-system/rules/illustration.md), 틀은 `design-system/templates/` 에 있습니다. 값을 CSS 나 컴포넌트에 직접 적지 않습니다.
