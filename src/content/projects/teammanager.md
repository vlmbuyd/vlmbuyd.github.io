---
title: 팀매니저
tagline: 팀 프로젝트를 한곳에서 관리하기
summary: 팀 프로젝트의 일정, 할 일, 역할을 한곳에서 관리하는 서비스입니다. 두 번째 버전에서는 Feature-Sliced Design 구조로 다시 설계했습니다.
period: '2024.06 ~ 2025.06'
start: 2024-06-12
type: team
team: SW중심대학사업단 창업 부문 프로젝트
role: 프론트엔드 개발 전담
stack: [React, TypeScript, TanStack Query, Zustand]
highlights:
  - entities, widgets, shared로 관심사를 나눈 Feature-Sliced Design 구조
  - 경로를 상수 객체 하나로 모아 잘못된 주소를 타입 검사에서 걸러 내도록 함
  - 로그인 여부에 따라 첫 화면을 나누는 라우트 가드
links:
  - { label: GitHub, href: 'https://github.com/Teammanagers/Frontend-V2' }
activity: sw-univ
motif: layers
color: lavender
order: 7
caseStudy: false
archiveHref: 'https://github.com/Teammanagers/Frontend-V2'
---

## 어떤 서비스인가요

팀 프로젝트를 하다 보면 일정은 캘린더에, 할 일은 메신저에, 역할은 회의록에 흩어집니다. 팀매니저는 이 정보를 한곳에 모아 팀원 모두가 같은 상황을 보도록 돕습니다.

## 구조

두 번째 버전에서는 `entities`, `widgets`, `shared`로 관심사를 나누고, 각 조각 안에서 `model`(데이터), `lib`(로직), `ui`(화면)를 분리했습니다.

<!--
## 내가 맡은 일

## 배운 점
-->
