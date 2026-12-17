---
title: 멋쟁이사자처럼 홈페이지
tagline: 한양대 ERICA 멋쟁이사자처럼 공식 홈페이지
summary: 13기 신입 부원 모집을 위한 공식 홍보 웹사이트입니다. 예비 지원자가 로드맵, 커리큘럼, 운영진 인터뷰를 지루하지 않게 둘러보도록 메인 페이지의 레이아웃과 인터랙션을 구현했습니다.
period: '2025.01 ~ 2025.04'
start: 2025-01-03
type: team
team: 멋쟁이사자처럼 한양대 ERICA
role: 메인 페이지 레이아웃과 인터랙션 구현
stack: [Next.js, TypeScript, TailwindCSS]
highlights:
  - IntersectionObserver로 만든 스크롤 등장 애니메이션 훅
  - 라이브러리 없이 마우스 좌표로 계산한 3D 틸트 카드
links:
  - { label: 서비스 바로가기, href: 'https://ericalion.vercel.app/' }
  - { label: GitHub, href: 'https://github.com/HYU-ERICA-Likelion/Front' }
activity: likelion
logo: likelion
motif: browser
color: sky
order: 8
caseStudy: false
archiveHref: 'https://ericalion.vercel.app/'
cover: /archive/likelion-web/likelion-live.webp
shots:
  - { src: /archive/likelion-web/likelion-live.webp, alt: 13기 모집 메인 화면, caption: 13기 모집 메인 화면 }
  - { src: /archive/likelion-web/carousel-falling-tf-12th.webp, alt: 12기 활동을 소개하는 캐러셀, caption: 지난 기수의 활동을 보여 주는 캐러셀 }
---

## 어떤 서비스인가요

동아리를 처음 알게 된 사람이 어떤 활동을 하는지, 어떤 사람들이 있는지, 언제 지원할 수 있는지 한 번에 알 수 있도록 만들었습니다. 단순한 정보 전달을 넘어 동아리의 활기를 보여 주기 위해 마우스 인터랙션과 반응형 레이아웃을 적극적으로 썼습니다.

## 맡은 일

### 스크롤 애니메이션을 가볍게

스크롤 이벤트를 자주 호출하면 성능이 떨어지기 때문에 IntersectionObserver를 썼습니다. 요소가 화면에 들어올 때만 부드럽게 나타나도록 하고, 이 로직을 `useFadeInOnScroll` 훅으로 묶어 섹션마다 다시 썼습니다.

### 마우스를 따라 기울어지는 카드

외부 라이브러리 없이 마우스 좌표와 카드 중심점 사이의 거리를 계산해 3D 회전 효과를 만들었습니다. `getBoundingClientRect`로 구한 값을 `transform`에 연결하고, 커스텀 훅으로 분리해 여러 카드에 쉽게 붙일 수 있도록 했습니다.

### 기기마다 맞는 레이아웃

연간 로드맵, 파트별 커리큘럼, 프로젝트 미리보기처럼 정보가 많은 메인 페이지를 모바일, 태블릿, 데스크톱에서 모두 읽기 좋도록 배치했습니다.
