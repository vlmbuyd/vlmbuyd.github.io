# 블로그

Apple Silicon Mac에서 유월 블로그 글을 쓰고 발행하는 앱입니다. 웹과 같은 편집기를 사용합니다.

## 글을 쓰고 발행하기

1. `블로그.app`을 열고 '새 글 쓰기'를 누르거나 '올라간 글 고치기'에서 제목을 검색합니다. 앱은 GitHub에서 글을 읽고 수정 중인 내용과 사진을 이 Mac에 자동으로 저장합니다.
2. '퇴고'를 누르면 선택한 부분과 앞뒤 문단, 글쓰기 지침을 Claude Code에 보냅니다. '본문 그림'과 '썸네일'에서는 블로그 그림 규칙에 맞는 결과를 미리 보고 선택합니다.
3. 처음 발행할 때 'GitHub 연결하기'를 누르고 `vlmbuyd.github.io` 저장소의 Contents 읽기와 쓰기 권한이 있는 토큰을 입력합니다. 앱은 토큰을 이 Mac에 암호화해 저장합니다.
4. 새 글은 '어디에 올릴까'에서 분류를 고릅니다. '발행'을 눌러 파일 경로와 주소를 확인한 뒤 발행하면 앱이 글과 그림을 `main`에 올리고 GitHub Actions가 블로그를 배포합니다.

**'공개 저장소에 초안 올리기'를 누르면 발행 전에도 누구나 GitHub에서 원문을 볼 수 있습니다.** 비공개로 쓰는 글은 '임시 저장'에서 이어 씁니다. 웹과 앱은 임시 저장 목록을 공유하지 않습니다.

## Claude Code 연결하기

터미널에서 `claude auth login`으로 Claude 계정에 로그인하고 앱에서 '새로고침'을 누릅니다. 'Claude Code 연결됨'이 보이면 Sonnet으로 요청할 수 있습니다. 앱은 `~/.local/share/agent-skills/writing`에서 글쓰기 지침을 읽습니다. 다른 폴더를 쓰려면 '설정'에서 '폴더에서 고르기'를 누릅니다.

## 소스에서 앱 빌드하기

Node.js 22.19에서 확인했습니다. 저장소 최상위 폴더에서 실행합니다.

```sh
npm ci
npm ci --prefix desktop
npm --prefix desktop test
npm --prefix desktop run package
```

빌드를 마치면 `desktop/dist/mac-arm64/블로그.app`이 생깁니다. 개인용으로 서명한 앱이며 Apple 공증은 받지 않았습니다. 웹용 정적 파일을 만들 때는 저장소 최상위 폴더에서 `npm run build`를 다시 실행합니다.
