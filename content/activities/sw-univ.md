---
title: SW중심대학사업단 창업 부문
short: SW중심대학 창업 부문
role: 프론트엔드 개발, OUCH! 팀장
period: '2025.01 ~ 2025.12'
start: 2025-01-01
kind: project
summary: |-
  만들고 싶은 서비스를 사업으로 키워 보려고 도전한 기록입니다.
  한양대 ERICA SW중심대학사업단 창업 부문에 제가 참여한 프로젝트 두 건이 선정됐습니다.
motif: pitch
color: ochre
order: 5
projectIds: [ouch]
links:
  - { label: OUCH! 프로젝트, href: /projects/ouch/ }
  - { label: OUCH! 서비스, href: 'https://ouchs.netlify.app' }
  - { label: OUCH! GitHub, href: 'https://github.com/OUCH-cs/CAPSTONE-PWA' }
parts:
  - name: OUCH!
    eyebrow: PROJECTS
    note: |-
      외국인 유학생을 만나 병원에서 겪는 어려움을 듣고 만든 실시간 통역 의료 앱입니다.
      가비아와 함께한 산학협력 과제이기도 합니다.
      다섯 명 팀의 팀장으로 기획과 디자인, 프론트엔드 개발을 이끌었습니다.
sections:
  - part:OUCH!
  - group:병원을 찾아 의사와 대화하기까지
  - group:OUCH!를 만든 과정
  - group:PROX
  - group:그 전에 도전한 아이템
records:
  - group: 병원을 찾아 의사와 대화하기까지
    part: OUCH!
    display: screens
    items:
      - title: 증상으로 진료과 찾기
        note: 증상을 고르면 어느 진료과에 가야 하는지 알려 줍니다.
        photo: { src: /archive/ouch/ouch-home.webp, alt: '자가 진단과 통역, 추천 병원이 모인 OUCH! 홈 화면' }
      - title: 가까운 병원 찾기
        note: 진료과로 골라 보고, 지도에서 가까운 병원과 약국을 확인합니다.
        photo: { src: /archive/ouch/ouch-hospital.webp, alt: 진료과별 병원과 약국 목록 화면 }
      - title: 진료실에서 통역하기
        note: 한 번 시작하면 버튼을 다시 누르지 않아도 의사와 환자의 말을 이어서 통역합니다.
        photo: { src: /archive/ouch/ouch-interpret.webp, alt: 실시간 통역을 시작할지 묻는 화면 }
  - group: OUCH!를 만든 과정
    part: OUCH!
    items:
      - title: 유학생 96명에게 먼저 물었습니다
        note: |-
          79%가 아파도 병원에 가지 않았다고 답했습니다.
          직접 만나 보니 말이 통하지 않는 것만큼, 어디로 가서 무엇을 해야 할지 모르는 두려움이 컸습니다.
          그래서 통역만 하지 않고, 진료과와 가까운 병원을 찾는 일부터 약국까지 단계마다 안내했습니다.
        photo: { src: /archive/ouch/ouch-together.webp, alt: 여럿이 모여 앉아 휴대폰으로 앱을 써 보고 노트북 화면을 함께 보는 모습 }
      - title: 대화가 길어져도 통역을 잊지 않게 했습니다
        note: |-
          통역하는 AI가 대화가 길어지면 처음에 받은 지시를 잊었습니다.
          말을 알아들을 때마다 핵심 지시를 다시 보내, 끝까지 통역을 이어 가게 했습니다.
        photo: { src: /archive/ouch/ouch-handover.webp, alt: 책상 너머로 통역 화면을 켠 휴대폰을 건네는 모습 }
        extra:
          - { label: 해결한 방법 자세히 보기, href: /projects/ouch/ }
      - title: 유학생이 써 본 다음 날 바로 고쳤습니다
        note: |-
          접수와 약국에서 나눌 대화를 대본으로 준비해 직접 써 보게 했습니다.
          다음 날, 영어에 맞춰 둔 통역을 중국어로도 쓸 수 있게 하고, 주고받은 말을 읽는 대화 화면을 새로 만들었습니다.
        photo: { src: /archive/ouch/ouch-usertest.webp, alt: 회의실 탁자에 둘러앉아 휴대폰으로 OUCH! 화면을 함께 보는 모습 }
  - group: PROX
    eyebrow: PROJECTS
    art: pipeline
    note: |-
      팀의 할 일이 어디까지 왔는지 흐름도로 한눈에 보여 주는 이슈 관리 플랫폼입니다.
      프론트엔드 개발을 맡아 서비스를 함께 기획하고 개발했습니다.
    items:
      - title: 단계가 많아 쓰기 어려운 도구를 세 단계로 줄였습니다
        note: |-
          기존 협업 도구는 할 일을 나누는 단계가 많고 직접 채울 칸이 많아, 팀이 쓰다가 멀어진다고 봤습니다.
          그래서 Epic, Task, Subtask 세 단계만 두고, 할 일 사이의 관계를 흐름도로 그려 바로 보이게 했습니다.
      - title: 첫 버전에 넣을 것과 뺄 것을 정했습니다
        note: |-
          팀이 흐름을 더 빨리 이해하는지부터 확인하려고, 첫 버전은 흐름도에 집중했습니다.
          AI 기능과 일정표, 칸반 보드는 다음으로 미뤘습니다.
      - title: 경쟁 서비스와 수익 구조까지 따졌습니다
        note: |-
          창업 멘토링에서 비슷한 서비스가 이미 많고, 돈을 버는 방법이 구독료뿐이라는 약점을 들었습니다.
          비슷한 서비스의 기능과 가격을 비교하고, 누구에게 먼저 써 보게 할지까지 기획서에 담았습니다.
  - group: 그 전에 도전한 아이템
    eyebrow: BEFORE
    note: OUCH!와 PROX 전에도 팀을 꾸려 창업에 도전했습니다.
    items:
      - title: 개발 자료를 사고파는 장터
        meta: '2024.11 ~ 2024.12'
        note: |-
          PROX라는 이름으로 처음 만든 아이템입니다. 개발하며 쌓은 노트와 템플릿, 디자인 파일을 사고팔게 하려고 했습니다.
          세 명이 한 팀으로 창업 대회 SID Audition 결선까지 갔고, 저는 CTO로 프론트엔드를 맡았습니다.
      - title: 담다
        meta: '2024'
        note: |-
          일기를 쓰면 AI가 감정을 정리하고, 그날 해 볼 만한 일을 추천하는 일기 서비스입니다.
          캡스톤디자인 수업에서 첫 버전을 만들었고, 대학생 30명에게 일기를 쓰는지 물어 사업 계획을 세웠습니다.
---
