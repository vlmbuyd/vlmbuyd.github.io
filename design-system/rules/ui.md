# 화면 규칙

블로그 화면(글 목록, 글, 포트폴리오, 활동, 서재)의 무드를 지키는 규칙입니다. 값은 [../tokens.ts](../tokens.ts) 에 있고, 사이트는 [../tokens.css](../tokens.css) 의 CSS 변수만 씁니다.

## 무드

- 어두운 스케치북이 기본입니다. 밝은 화면은 따뜻한 미색 종이입니다. 두 화면 모두 같은 변수 이름을 쓰고 값만 바뀝니다.
- 포인트 색은 볼펜 잉크 파랑(`--accent`) 하나입니다. 색연필 여덟 색은 그림과 썸네일에만 씁니다.
- 화면 전체에 아주 옅은 연필 가루(`--grain-screen`)가 깔립니다. 종이 썸네일에는 종이 결 사진을 겹칩니다(`--grain-thumb-paper`).
- 그림자, 그라데이션 버튼, 광택은 쓰지 않습니다. 면은 한 단계 밝은 바탕(`--surface`, `--surface-2`)과 옅은 선(`--line`)으로 나눕니다.

## 쓰는 법

| 무엇 | 변수 |
| --- | --- |
| 바탕, 면 | `--bg`, `--bg-soft`, `--surface`, `--surface-2` |
| 글자 | `--text`, `--text-2`(설명), `--text-3`(날짜, 작은 표시) |
| 선 | `--line`, `--line-strong` |
| 포인트 | `--accent`, `--accent-strong`, `--accent-soft`, `--on-accent` |
| 그림의 칠한 면 | `--paper-raised` (바탕보다 한 단계 밝은 따뜻한 먹색) |
| 그림의 선 | `--text` 또는 `--graphite` |
| 글꼴 | `--font-sans`(본문), `--font-serif`(영문 장식 제목), `--font-hand`(손글씨 제목과 메모), `--font-mono`(코드) |
| 간격 | `--space-1`(4px) ~ `--space-9`(96px). 4의 배수로만 띄웁니다. |
| 모서리 | `--radius`(14px), `--radius-lg`(22px) |
| 폭 | `--wrap`(1120px), `--wrap-text`(720px, 본문) |
| 움직임 | `--ease`, `--ease-in-out`, `--spring` 과 `--t-fast`, `--t-base`, `--t-slow`, `--t-draw`, `--t-spring` |

## 하지 않는 것

- CSS 파일에 새 색 코드나 글꼴 이름을 바로 적기. 토큰에 없으면 tokens.ts 에 먼저 더하고 `node design-system/scripts/tokens.mjs` 를 돌립니다.
- 손그림의 칠한 면을 바탕색(`--bg`)으로 두기. 어두운 화면에서 면이 뚫린 구멍처럼 보입니다. `--paper-raised` 를 씁니다.
- 화면 글자에 가운뎃점(·)과 줄표(—) 쓰기. 서비스 이름은 소문자 knot.

## 확인할 화면

휴대폰(390), 태블릿(820), PC(1280) 폭에서 밝은 화면과 어두운 화면을 모두 봅니다. `/studio/design` 이 토큰과 그림 틀을 한 화면에 모아 보여 줍니다.
