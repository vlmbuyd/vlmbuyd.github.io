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
stack: [React, TypeScript]
highlights:
  - 캘린더와 다가오는 일정 목록에 등록한 일정 반영
  - 팀별로 캘린더 데이터를 구분하고 권한에 따라 할 일 편집 기능 제공
  - 두 번째 버전에서 처음으로 FSD 구조를 도입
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

## 어떤 서비스인가요

팀원들이 캘린더에서 함께할 일정을 정하고, 각자 맡은 일이 어디까지 진행됐는지 확인하는 서비스입니다.

- **팀 캘린더**: 날짜를 골라 그날의 일정을 보고 바로 추가합니다.
- **다가오는 일정**: 곧 있을 일정을 목록으로 모아 봅니다.
- **할 일과 진행 상황**: 팀원마다 맡은 일과 진행 상태를 확인합니다.

## 맡은 일

캘린더와 다가오는 일정 화면, 팀별 할 일 목록을 만들었습니다. UMC 6기에서 첫 버전을 만든 뒤에도 팀과 함께 두 번째 버전까지 이어 갔습니다.

두 번째 버전에서는 처음으로 ((FSD))(Feature-Sliced Design)를 도입해 봤습니다. 화면, 기능, 도메인 단위로 폴더를 나누면서 어떤 코드를 어느 층에 둘지 팀과 함께 고민했고, 기능이 늘어나도 어디를 고치면 되는지 찾기 쉬워졌습니다.
