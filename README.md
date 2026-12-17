# vlmbuyd.github.io

프론트엔드 개발자 김예안의 블로그 겸 포트폴리오입니다.

**https://vlmbuyd.github.io**

![첫 화면](docs/preview.webp)

## 무엇이 있나요

- **프로젝트**: knot, 한자리, FAll:ing 등 각 프로젝트에서 집중한 한 가지를 정리한 사례와 실제 화면 아카이브
- **활동**: 우아한테크코스, 멋쟁이사자처럼, UMC에서 한 일. 발표 영상과 스터디 기록을 페이지 안에서 바로 볼 수 있습니다.
- **글**: 개발 글, 학습 노트, 회고, 감상. 공부한 주제는 책장에 책처럼 엮었습니다.
- **소개**: 일하는 방식과 걸어온 길, 연락처

## 만든 방법

Astro와 TypeScript로 만들고 GitHub Actions로 GitHub Pages에 배포합니다. 썸네일과 일러스트는 SVG 연필 필터로 직접 그렸습니다.

```sh
npm install
npm run dev            # 로컬 실행
npm run import:velog   # velog 글 가져오기
```

글은 `src/content/posts`, 프로젝트는 `src/content/projects`, 이력은 `src/data/resume.ts`에서 고칩니다.
