<div align="center">

# vlmbuyd.github.io

유월(김예안)의 블로그 겸 포트폴리오입니다.<br />
연필로 그린 낙서와 손글씨로, 만든 것과 생각한 것을 한곳에 모아 두었습니다.

**[블로그 보러 가기](https://vlmbuyd.github.io)**

<img src="docs/blog.webp" width="840" alt="블로그 첫 화면을 아래로 내려 보며 소개, 프로젝트, 글, 활동을 차례로 보는 모습" />

</div>

## 담겨 있는 것

| | |
| --- | --- |
| **[프로젝트](https://vlmbuyd.github.io/projects/)** | knot, 한자리, FAll:ing, OUCH!, 팀매니저처럼 직접 만든 서비스와 실제 사용자를 만난 이야기입니다. |
| **[활동](https://vlmbuyd.github.io/activities/)** | 우아한테크코스, UMC, 멋쟁이사자처럼에서 보낸 시간과 레벨마다 남긴 회고입니다. |
| **[글](https://vlmbuyd.github.io/posts/)** | 개발하며 부딪힌 문제와 결정, 그리고 지나온 날의 회고입니다. |
| **[서재](https://vlmbuyd.github.io/shelf/)** | 책과 주제별로 엮은 학습 노트, 서평과 감상평, 짧은 생각들입니다. |

<table>
  <tr>
    <td width="50%"><img src="docs/posts.webp" alt="글 묶음과 손그림 썸네일이 보이는 글 화면" /></td>
    <td width="50%"><img src="docs/shelf.webp" alt="학습 노트가 책처럼 꽂힌 서재 화면" /></td>
  </tr>
  <tr>
    <td align="center">글</td>
    <td align="center">서재</td>
  </tr>
</table>

## Mac에서 글쓰기

이 블로그에 글을 쓰려고 만든 Mac 앱입니다. 발행된 화면과 같은 틀에서 글을 쓰고, 옆에서 Claude와 다듬고, 고친 글을 바로 배포합니다. 아래 화면은 예시 글로 녹화했습니다.

<div align="center">
<img src="docs/app.webp" width="840" alt="앱에서 회고를 새로 쓰고, Claude의 제안을 받아들인 뒤, 다른 글을 찾아 여는 모습" />
</div>

**[최신 버전 내려받기](https://github.com/vlmbuyd/vlmbuyd.github.io/releases/latest)** 또는 [앱 안내 읽기](desktop/README.md)

## 직접 띄워 보기

Node.js 22가 필요합니다.

```bash
npm install
npm run dev
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run build` | 정적 파일을 `out/`에 만듭니다. |
| `npm test` | 편집기와 그림, 글 링크를 검사합니다. |
| `npm run check:design` | 색과 간격이 디자인 시스템을 따르는지 검사합니다. |

`main`에 올리면 GitHub Actions가 빌드해서 GitHub Pages에 배포합니다.

## 폴더

| 폴더 | 들어 있는 것 |
| --- | --- |
| `content/` | 글, 일기, 활동, 책 기록 (마크다운) |
| `src/` | Next.js로 만든 블로그와 편집기 |
| `design-system/` | 색, 선, 질감 토큰과 손그림 규칙 |
| `skills/` | AI 도구가 그림과 컨셉 맵을 같은 규칙으로 그리게 하는 지침 |
| `desktop/` | Mac 앱 |
