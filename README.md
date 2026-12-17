# vlmbuyd.github.io

김예안의 블로그 겸 포트폴리오입니다. Next.js(App Router)를 정적 내보내기로 빌드해 GitHub Pages에 올립니다.

## 실행

```bash
npm install
npm run dev     # 개발 서버
npm run build   # out/ 에 정적 파일 생성
npm run portfolio:pdf   # 빌드한 포트폴리오를 Chrome으로 인쇄해 out/portfolio/kim-yean-knot.pdf에 저장
```

## 구조

- `content/` 글, 프로젝트, 활동, 시리즈 마크다운
- `src/app/` 페이지
- `src/components/` 화면 부품
- `src/data/` 사이트 정보, 이력, 책 기록
- `src/lib/` 마크다운 변환, 손그림 도구
- `.github/workflows/deploy.yml` main에 올리면 빌드해서 배포

글에 손으로 그은 밑줄과 동그라미를 넣는 규칙은 `CLAUDE.md`를 봐 주세요.

[서재에 컨셉맵 추가하기](docs/concept-maps.md)에서 Obsidian 보관함에서 만든 맵을 가져오는 방법과 조작법을 확인할 수 있습니다.

## 분석(PostHog)

저장소의 Settings → Secrets and variables → Actions → Variables에 프로젝트 공개 토큰(`PUBLIC_POSTHOG_KEY`)과 이벤트 수집 주소(`PUBLIC_POSTHOG_HOST`)를 설정합니다. 둘 중 하나라도 비어 있거나 로컬에서 실행하면 통계를 수집하지 않습니다. 변경한 값은 다음 빌드부터 적용됩니다.
