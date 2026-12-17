---
title: 팀매니저
tagline: 팀 프로젝트를 한곳에서 관리하기
summary: 팀원들이 캘린더에서 함께할 일정을 정하고, 각자 맡은 일의 진행 상황을 확인하는 서비스입니다. UMC 6기에서 첫 버전을 만들고 활동을 마친 뒤에도 개발을 이어 갔습니다.
period: '2024.07 ~ 2026.03'
start: 2024-07-08
type: team
activity: umc
team: UMC 6기 팀매니저 팀
role: 프론트엔드 개발
stack: [React, TypeScript, TanStack Query, Zustand]
highlights:
  - 캘린더와 다가오는 일정 목록에 등록한 일정 반영
  - 팀별로 캘린더 데이터를 구분하고 권한에 따라 할 일 편집 기능 제공
links:
  - { label: 첫 버전, href: 'https://github.com/Teammanagers/FrontEnd' }
  - { label: 두 번째 버전, href: 'https://github.com/Teammanagers/Frontend-V2' }
logo: teammanager
motif: calendar
color: lavender
order: 7
caseStudy: true
cover: /archive/teammanager/teammanager-home.webp
frame: browser
shots:
  - { src: /archive/teammanager/teammanager-home.webp, alt: 공지와 다가오는 일정, 투두리스트가 모인 팀 홈 화면, caption: 팀의 일정과 할 일을 모은 홈 }
  - { src: /archive/teammanager/teammanager-calendar.webp, alt: 월간 캘린더와 다가오는 일정 목록 화면, caption: 함께 정한 일정을 보는 캘린더 }
---

## 캘린더와 다가오는 일정

첫 버전에서는 캘린더에서 날짜를 고르면 그날의 일정을 확인하거나 바로 추가할 수 있게 만들었습니다. 일정을 추가하거나 수정하면 캘린더와 다가오는 일정 목록에 변경 내용이 반영되도록 했습니다. 일정을 확인할 때 참여자가 보이지 않던 문제도 고쳤습니다.

## 팀을 바꿔도 일정이 섞이지 않도록

한 사람이 여러 팀에 속할 수 있어 같은 달을 보더라도 팀에 따라 불러올 일정이 달라집니다. 두 번째 버전에서는 캘린더를 조회할 때 쓰는 쿼리 키에 `teamId`를 넣어 팀마다 캐시를 따로 관리했습니다.

할 일 목록에서는 팀원의 권한에 따라 추가, 수정, 삭제 버튼을 보여 주고 진행 상태를 바꿀 수 있는 경우를 구분했습니다.
