---
title: OUCH!
tagline: 외국인을 위한 실시간 통역 의료 지원 플랫폼
summary: 한국에 머무는 외국인이 증상에 맞는 진료과를 찾고, 병원에서 실시간 AI 통역으로 의사와 대화하도록 돕는 의료 지원 플랫폼입니다. 가비아와 함께한 산학협력 캡스톤디자인에서 팀장을 맡아 기획, 디자인, 프론트엔드 개발을 이끌었습니다.
period: '2025.03 ~ 2025.06'
start: 2025-03-17
type: team
team: 산학협력 캡스톤디자인 (가비아)
role: 팀장, 기획과 디자인, 프론트엔드 개발
stack: [React, TypeScript, PWA, WebRTC]
highlights:
  - GPT-4o Realtime API와 WebRTC로 음성을 바로 음성으로 옮기는 실시간 통역
  - 매 턴마다 프롬프트를 다시 넣어 통역 방향이 뒤섞이지 않도록 고정
  - 한국어, 영어, 중국어 3개 언어 지원
links:
  - { label: 서비스 바로가기, href: 'https://ouchs.netlify.app' }
  - { label: GitHub, href: 'https://github.com/OUCH-cs/CAPSTONE-PWA' }
activity: capstone
logo: ouch
motif: bulb
color: rose
order: 6
point:
  title: 통역 역할을 벗어나지 않는 실시간 AI 통역
  body: 대화가 길어지면 모델이 통역을 멈추고 직접 대답하는 문제가 있었습니다. 통역 지침을 매 턴마다 다시 넣어 누가 말하는지와 어느 언어로 옮길지를 알려 주자, 긴 진료 대화에서도 통역 역할을 지켰습니다.
cover: /archive/ouch/ouch-home.webp
frame: phone
shots:
  - { src: /archive/ouch/ouch-home.webp, alt: 자가 진단과 통역, 추천 병원이 모인 OUCH 홈 화면, caption: 자가 진단과 통역으로 이어지는 홈 }
  - { src: /archive/ouch/ouch-interpret.webp, alt: 실시간 통역을 시작할지 묻는 화면, caption: 진료실에서 시작하는 실시간 통역 }
  - { src: /archive/ouch/ouch-hospital.webp, alt: 진료과별 병원과 약국 목록 화면, caption: 진료과에 맞는 병원 찾기 }
---

## 어떤 서비스인가요

교내 외국인 유학생에게 설문을 돌려 보니 79%가 아파도 병원에 가지 않았다고 답했고, 그 이유로 43%가 의사소통을 꼽았습니다. OUCH!는 이 문제에서 출발했습니다.

증상을 고르면 맞는 진료과를 추천하고, 공공데이터로 그 진료과가 있는 주변 병원을 지도에서 보여 줍니다. 병원에서는 휴대폰을 사이에 두고 AI 통역으로 의사와 대화하고, 진료 기록을 남겨 다음 진료 때 다시 꺼내 볼 수 있습니다.

## 맡은 일

팀장으로 기획과 화면 디자인을 맡았고, 프론트엔드에서는 실시간 통역, 병원 검색과 지도, 다국어 지원을 만들었습니다. Jira로 일감을 나누고 Git-flow 규칙을 정해 다섯 명이 같은 흐름으로 작업하도록 했습니다.

## 통역이 섞이던 문제

GPT-4o Realtime API를 WebRTC로 연결해 음성을 받아 바로 다른 언어의 음성으로 돌려주도록 만들었습니다. 그런데 대화가 길어지면 모델이 통역을 멈추고 직접 대답하거나, 어느 쪽 언어로 옮겨야 하는지 헷갈리는 일이 생겼습니다.

처음 한 번만 넣던 통역 지침을, DataChannel로 매 턴마다 다시 넣도록 바꿨습니다. 지금 누가 말하는지와 어느 언어로 옮겨야 하는지를 턴마다 알려 주자, 긴 대화에서도 통역 역할을 벗어나지 않았습니다.
