# vlmbuyd.github.io

종이 위에 게임을 그리던 아이가 지금은 화면 위에 경험을 그립니다.
프론트엔드 개발자 vlmbuyd의 블로그 겸 포트폴리오입니다.

**https://vlmbuyd.github.io**

## 무엇이 있나요

| 주소 | 내용 |
| --- | --- |
| `/` | 첫 화면. 공책 줄을 튕기고, 종이에 그린 게임을 플레이할 수 있습니다. |
| `/about` | 소개와 걸어온 길 |
| `/projects` | 팀 프로젝트와 개인 프로젝트 |
| `/posts` | 아티클, 학습 노트, 회고와 일기, 감상 |
| `/series` | 공부한 주제를 책처럼 엮은 책장 |

## 글 쓰기

`src/content/posts/<분류>/<주소>.md` 파일을 하나 만들면 됩니다. 폴더 이름은 정리용이고, 실제 분류는 `category`로 정합니다.

```md
---
title: 글 제목
description: 목록에 보일 한두 문장
date: 2026-12-17
category: journal        # article | study | journal | review
tags: [회고, 우테코]
series: typescript       # 책장에 꽂을 때만. src/content/series 의 파일 이름
seriesOrder: 1
motif: mug               # 썸네일 그림을 직접 고를 때만. src/lib/doodles.ts
color: ochre             # 썸네일 색을 직접 고를 때만. src/lib/palette.ts
---

본문
```

썸네일은 따로 만들 필요가 없습니다. 분류와 태그를 보고 색연필 색과 낙서를 골라 글마다 항상 같은 그림을 그립니다.

### 감상문과 스포일러

```md
---
category: review
review: { title: 영화 제목, kind: movie, rating: 4 }   # kind: movie | anime | book | drama | etc
spoiler: true                                          # 본문 전체를 가리고 '그래도 읽을게요'를 눌러야 보입니다.
---

결말은 <span class="spoiler">이 부분만 가릴 수도</span> 있습니다.
```

### 책장(시리즈) 만들기

`src/content/series/<주소>.md`

```md
---
title: 네트워크
description: 요청이 지나가는 길을 따라갑니다.
kind: study            # study(공부 기록) | writing(연재)
motif: network
color: sky
status: writing        # planned | writing | done
order: 3
---
```

## 벨로그 글 가져오기

```sh
npm run import:velog            # 새 글만
npm run import:velog -- --force # 이미 가져온 글도 다시 덮어쓰기
```

벨로그의 공개 글을 마크다운으로 가져와 분류를 짐작해 저장합니다. 이미 있는 파일은 건드리지 않으니, 가져온 뒤 고친 글은 안전합니다.

## 프로젝트와 이력 고치기

- 프로젝트: `src/content/projects/*.md` (본문 아래 주석으로 남긴 `내가 맡은 일`, `부딪힌 문제와 해결`, `배운 점`을 채워 주세요)
- 소개, 걸어온 길, 기술: `src/data/resume.ts`
- 이름과 링크: `src/data/site.ts`

## 디자인 원칙

- **어두운 화면이 기본**, 밝은 화면은 종이색입니다.
- **포인트 컬러는 볼펜 잉크 파랑** 하나만 씁니다.
- **움직임의 강도를 공간마다 나눕니다.** 프로젝트와 이력처럼 면접관이 보는 곳은 짧은 페이드와 은은한 hover만 쓰고, 첫 화면과 일기, 감상, 책장처럼 개인적인 곳에서만 연필 선이 그려지고 떨립니다.
- 모든 움직임은 같은 곡선(`--ease`)과 같은 시간 값(`--t-*`)으로 만듭니다. 동작 줄이기 설정을 켜면 모두 멈춥니다.

## 개발

```sh
npm install
npm run dev      # http://localhost:4321
npm run build
```

`main`에 올리면 GitHub Actions가 빌드해서 GitHub Pages에 배포합니다.
