# vlmbuyd.github.io

김예안의 블로그 겸 포트폴리오입니다. Next.js(App Router)를 정적 내보내기로 빌드해 GitHub Pages에 올립니다.

## 실행

```bash
npm install
npm run dev     # 개발 서버
npm run build   # out/ 에 정적 파일 생성
```

## 구조

- `content/` 글, 프로젝트, 활동, 시리즈 마크다운
- `src/app/` 페이지
- `src/components/` 화면 부품
- `src/data/` 사이트 정보, 이력, 책 기록
- `src/lib/` 마크다운 변환, 손그림 도구
- `.github/workflows/deploy.yml` main에 올리면 빌드해서 배포

글에 손으로 그은 밑줄과 동그라미를 넣는 규칙은 `CLAUDE.md`를 봐 주세요.

## 분석(PostHog)

저장소 Settings → Secrets and variables → Actions → Variables 에 `PUBLIC_POSTHOG_KEY`, `PUBLIC_POSTHOG_HOST`를 넣으면 다음 배포부터 켜집니다.
