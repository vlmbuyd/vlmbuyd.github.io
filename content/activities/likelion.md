---
title: 멋쟁이사자처럼 12기
short: 멋쟁이사자처럼
role: 한양대 ERICA 프론트엔드
period: '2024.03 ~ 2025.04'
start: 2024-03-01
kind: club
summary: 12기 프론트엔드로 우아톤과 중앙 해커톤에 참여했습니다. 학교 가을 축제 웹앱 FAll:ing을 만들어 축제 기간 누적 사용자 2,600명을 만났습니다. 학식 리뷰 서비스 학식하냥을 기획하고 개발했고, 13기 모집 홈페이지에서는 메인 페이지를 맡았습니다.
motif: festival
color: clay
order: 2
stats:
  - { value: '2,600', unit: '명', label: '축제 웹앱 누적 사용자' }
  - { value: '3', unit: '개', label: '참여한 프로젝트' }
links:
  - { label: 공식 홈페이지, href: 'https://ericalion.vercel.app/' }
  - { label: FAll:ing, href: 'https://falling-erica.web.app' }
  - { label: 홈페이지 GitHub, href: 'https://github.com/HYU-ERICA-Likelion/Front' }
  - { label: FAll:ing GitHub, href: 'https://github.com/Likelion-Festival/frontend' }
sections:
  - projects
  - group:두 번의 해커톤
  - group:홈페이지에서 맡은 일
records:
  - group: 두 번의 해커톤
    eyebrow: HACKATHONS
    items:
      - title: 입맛에 맞는 음식점을 추천하는 MUNCH
        meta: '2024.04 우아톤'
        href: 'https://github.com/vlmbuyd/MUNCH'
      - title: 아마추어 예술인을 위한 무대창고
        meta: '2024.08 중앙 해커톤'
        href: 'https://github.com/Stagecontainer/Client'
  - group: 홈페이지에서 맡은 일
    eyebrow: WEBSITE
    note: 예비 지원자가 로드맵, 커리큘럼, 운영진 인터뷰를 지루하지 않게 둘러보도록 메인 페이지의 레이아웃과 인터랙션을 구현했습니다.
    items:
      - title: 스크롤 등장 애니메이션
        note: 스크롤 이벤트를 자주 호출하지 않도록 IntersectionObserver로 요소가 화면에 들어올 때만 나타나게 했고, useFadeInOnScroll 훅으로 묶어 섹션마다 다시 썼습니다.
      - title: 마우스 좌표로 기울어지는 카드
        note: 라이브러리 없이 마우스와 카드 중심 사이의 거리를 계산해 transform에 연결했고, 커스텀 훅으로 분리해 여러 카드에 재사용했습니다.
      - title: 기기별 반응형 레이아웃
        note: 모바일, 태블릿, 데스크톱에서 정보의 위계가 무너지지 않도록 레이아웃을 맞췄습니다.
---

## 축제에서 처음 만난 실제 사용자

FAll:ing은 축제 기간 동안 공연 시간표와 부스 위치, 공지를 한 화면에서 찾도록 만든 PWA입니다. 짧은 기간 안에 배포해 실제 학생들이 쓰는 모습을 처음으로 지켜봤습니다.

## 다음 기수를 위한 홈페이지

12기 활동이 끝난 뒤에는 13기 모집을 위한 공식 홈페이지를 함께 만들었습니다. 동아리의 활기를 보여 주기 위해 마우스 인터랙션과 반응형 레이아웃에 공을 들였습니다.
