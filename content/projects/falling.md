---
title: FAll:ing
tagline: 가을 축제를 손안에
summary: |-
  축제 부스와 공연을 찾는 모바일 웹입니다. 기획에 함께 참여하고 부스 지도와 검색을 개발했습니다.
  이동하면서 한 손으로 검색하는 상황을 생각해 이름을 다 쓰지 않아도 부스가 나오게 했고, 의견은 축제 중에 바로 반영했습니다.
numbers:
  - { value: '2,600명', label: 축제 기간 누적 사용자 }
period: '2024.09 ~ 2024.10'
start: 2024-09-01
type: team
team: 멋쟁이사자처럼 12기
role: 기획 참여, 프론트엔드 개발 (부스 지도와 검색)
stack: [React, TypeScript, PWA]
highlights:
  - 축제 기간 누적 사용자 2,600명
  - 날짜와 행사별로 골라 보는 부스 지도
  - 이름을 다 입력하지 않아도 부스가 나오는 지도 검색
links:
  - { label: 서비스 바로가기, href: 'https://falling-erica.web.app' }
  - { label: GitHub, href: 'https://github.com/Likelion-Festival/frontend' }
activity: likelion
logo: falling
hero: { src: /archive/falling/mascot.webp, alt: 파란 갈기의 하얀 사자가 두 팔을 벌리고 웃으며 누워 있고 오른쪽 위에 하얀 새가 떠 있는 보랏빛 축제 그림 }
motif: star
color: clay
featured: true
order: 5
point:
  title: 축제 기간 2,600명이 쓴 첫 실서비스
  body: 축제 3일 동안 공연 일정과 부스 위치를 찾는 학생 2,600명이 사용했습니다. 지도 위에 직접 만든 오버레이로 날짜와 행사별 부스를 걸러 보고, 이름을 다 입력하지 않아도 부스가 나오는 검색을 만들었습니다. 만든 뒤에는 축제 현장에서 QR 피켓을 들고 직접 서비스를 알리며, 쓰는 학생들의 목소리를 곁에서 들었습니다.
  photo: { src: /archive/falling/picket.webp, alt: 주황색 티셔츠를 입고 QR 피켓을 든 채 축제 현장에서 서비스를 알리는 모습, caption: 축제 현장에서 피켓을 들고 직접 알린 날 }
cover: /archive/falling/falling-home.webp
frame: phone
background:
  note: 축제 정보를 한곳에서 확인할 수 있게 만들었습니다.
  items:
    - { title: 학생의 불편, body: '인스타그램과 단톡방에 카드뉴스가 올라와도, 학생들은 축제 정보를 계속 물었습니다.' }
    - { title: 축제를 준비하는 사람의 부담, body: '학생이 쉽게 확인할 수 있으면, 축제를 준비하는 총동아리연합회의 부담도 줄일 수 있다고 봤습니다.' }
screensTitle: 부스와 공연을 찾는 화면
screensNote: 지도에서 부스와 주점, 먹거리, 화장실 위치를 찾고, 공연 시간표와 주점 메뉴, 공지를 확인합니다.
shots:
  - src: /archive/falling/falling-home.webp
    alt: 축제 배너와 프로그램, 공지가 담긴 홈 화면
    title: 홈
    body: 축제 프로그램과 공지를 모아 봅니다.
  - src: /archive/falling/falling-map.webp
    alt: 이벤트 부스 위치가 표시된 지도와 아래에 올라온 부스 목록
    title: 부스 지도
    body: 이벤트, 주점, 먹거리, 화장실을 골라 보고, 표시를 누르면 아래에서 시간과 장소가 올라옵니다.
  - src: /archive/falling/falling-search.webp
    alt: 오지까지만 입력했는데 주점 오징어게임이 나온 검색 화면
    title: 부스 검색
    body: "이름을 입력하는 도중에도 부스가 나옵니다. '오지'까지만 입력해도 주점 '오징어게임'이 나옵니다."
  - src: /archive/falling/falling-bar.webp
    alt: 주점 이름과 운영하는 학과, 대표 메뉴가 적힌 주점 목록
    title: 주점
    body: 주점마다 대표 메뉴를 보고, 지도에서 위치를 확인합니다.
---

## 맡은 일

기획에 함께 참여하고 프론트엔드를 개발했습니다. 저는 부스 지도와 검색을 맡았고, 앱을 설치하지 않아도 홈 화면에 추가해 쓸 수 있게 했습니다.

## 축제 현장의 불편을 이렇게 개선했습니다

### 걸으면서 한 손으로 검색할 때

축제 현장은 붐비고, 걸으면서 한 손으로 검색하면 이름을 정확히 다 입력하기 어렵습니다. 그래서 이름을 입력하는 도중에도 부스가 나오게 했습니다.

### 찾은 부스로 이동할 때

검색 결과를 누르면 지도가 그 위치로 이동합니다. 주점 정보를 보다가도 지도에서 위치를 바로 확인할 수 있습니다.

### 축제 중에 의견을 받았을 때

축제 둘째 날 밤에 사용자 의견을 반영해 잘못 적힌 포토부스 위치를 바로잡고, 부스 목록을 움직일 때 뒤 화면까지 함께 스크롤되던 문제도 개선해 마지막 날 배포했습니다.

사흘만 쓰인 서비스라, 그 뒤에 사용자가 어떻게 달라졌는지 오래 지켜보지는 못했습니다.
