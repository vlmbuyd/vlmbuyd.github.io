---
title: 우아한테크코스 8기
short: 우아한테크코스
role: 웹 프론트엔드 크루, 유월
period: '2026.02 ~ 2026.12'
start: 2026-02-01
kind: program
summary: 10개월 동안 레벨1부터 레벨5까지 미션과 팀 프로젝트를 거쳤습니다. 스터디 네 개를 이끌고, 여섯 번 발표하고, 회고 열세 편을 남겼습니다.
motif: summit
color: blue
order: 1
stats:
  - { value: '4', unit: '개', label: '주도한 스터디' }
  - { value: '6', unit: '회', label: '발표' }
  - { value: '8', unit: '편', label: '기술 글' }
  - { value: '13', unit: '편', label: '회고' }
links:
  - { label: 테코톡 영상, href: 'https://www.youtube.com/watch?v=8iYymePD_sg' }
  - { label: knot 서비스, href: 'https://knoted.kr' }
talk:
  title: 'AI는 더 잘 쓰고, 사람은 더 믿어보기로 했습니다'
  event: 테코톡
  youtube: 8iYymePD_sg
  description: 기획과 디자인 결정이 저에게 몰려 팀이 기다리는 병목이 생겼습니다. 요청 한 문장이 PR이 되는 팀 AI 워크플로우를 만들고, 팀원과 결정권을 나눈 과정을 발표했습니다.
  points:
    - Claude Code 서브 에이전트 여섯 개로 요구사항부터 PR까지 잇기
    - 기획 확정과 PR 승인은 사람이, 문서 갱신과 구현은 AI가
    - 도입 후 PR 병합까지 걸린 시간 중앙값 7.5시간에서 2.4시간으로
  related:
    - { label: '블로그 글: 팀 AI 워크플로우를 만들고, 결정권을 나누기로 했습니다', href: 'https://velog.io/@vlmbuyd/팀-AI-워크플로우를-만들고-결정권을-나누기까지' }
    - { label: knot 프로젝트, href: '/projects/knot' }
threads:
  - file: effective-typescript
    title: 이펙티브 타입스크립트 스터디에서 남긴 질문과 답변
    note: 스터디 토론에서 직접 올린 질문과 단 답변을 세 주제로 묶었습니다. 누르면 원문을 이 페이지에서 바로 읽을 수 있습니다.
    repo: woowacourse-study/2026-effective-typescript-study
    topics:
      - { id: scope, title: 타입스크립트가 보장하는 범위 }
      - { id: safety, title: 안전성과 유연성 사이 }
      - { id: design, title: 요구사항을 타입으로 설계하기 }
records:
  - group: 이끈 스터디
    note: 좁은 주제를 남에게 설명할 수 있을 만큼 파는 것을 목표로 삼았습니다.
    items:
      - title: JavaScript 딥다이브
        note: 모던 자바스크립트 딥다이브를 읽으며 스코프부터 실행 컨텍스트, 이벤트 루프까지 코드가 실행되는 순서를 보드에 직접 그렸습니다.
        href: 'https://www.figma.com/board/nAwVxSlFxv1sOYthUxm8Aw/?node-id=32-3236'
        meta: FigJam 보드
        view: { type: figma }
      - title: 이펙티브 타입스크립트
        note: 타입스크립트가 어디까지 보장하는지 토론했습니다. 질문 7개를 올리고 질문 19개에 답했습니다.
        href: 'https://github.com/woowacourse-study/2026-effective-typescript-study'
        meta: GitHub
        extra:
          - { label: '블로그 글: 타입 검사를 통과한 코드가 런타임에 터졌다', href: 'https://velog.io/@vlmbuyd/타입-검사를-통과한-코드가-런타임에-터졌다' }
      - title: 함수형 프로그래밍 딥다이브
        note: 코드 스멜을 넣은 실습 코드를 직접 만들고, 세 페어가 같은 코드를 리팩터링했습니다.
        href: 'https://github.com/woowacourse-study/2026-fp-deep-dive/blob/main/part1/practice/ch3-5/base-code.js'
        meta: 직접 만든 실습 코드
        view: { type: doc, file: fp-base-code.js, lang: js }
        extra:
          - { label: 실습 코드 원본, href: 'https://github.com/woowacourse-study/2026-fp-deep-dive/blob/main/part1/practice/ch3-5/base-code.js' }
          - { label: 스터디 저장소, href: 'https://github.com/woowacourse-study/2026-fp-deep-dive' }
          - { label: 리팩터링 PR, href: 'https://github.com/woowacourse-study/2026-fp-deep-dive/pull/3' }
          - { label: 코드랩, href: 'https://functional-expedition.netlify.app/' }
      - title: 객체지향 설계
        note: 오브젝트를 끝까지 읽고 정리한 뒤, 같은 관점으로 knot의 녹음 바 훅을 다시 살펴봤습니다.
        href: 'https://github.com/woowacourse-study/2026-object-oriented-design/blob/main/01.%EA%B0%9D%EC%B2%B4,%20%EC%84%A4%EA%B3%84/%EB%B6%88%ED%95%84%EC%9A%94%ED%95%9C%20%EC%84%B8%EB%B6%80%20%EA%B5%AC%ED%98%84%EC%9D%84%20%EC%BA%A1%EC%8A%90%ED%99%94%ED%95%98%EC%97%AC%20%EA%B2%B0%ED%95%A9%EB%8F%84%20%EB%82%AE%EC%B6%94%EA%B8%B0_%EC%9C%A0%EC%9B%94.md'
        meta: '정리 글: 세부 구현을 캡슐화해 결합도 낮추기'
        view: { type: doc, file: ood-encapsulation.md }
        extra:
          - { label: 스터디 저장소, href: 'https://github.com/woowacourse-study/2026-object-oriented-design' }
          - { label: '블로그 글: 스스로 일하고, 함께 일하는 훅', href: 'https://velog.io/@vlmbuyd/스스로-일하고-함께-일하는-훅' }
  - group: 그리며 공부한 컨셉맵
    note: 헷갈리는 개념은 서로 어떻게 이어지는지 직접 그려 보며 정리했습니다. 누르면 크게 펼쳐 볼 수 있습니다.
    items:
      - title: 실행 컨텍스트 컨셉맵
        meta: Obsidian
        note: 소스코드 평가와 실행, 렉시컬 환경, 콜 스택이 실행 컨텍스트가 만들어지고 사라지는 동안 어떻게 이어지는지 개념 사이의 관계로 그렸습니다.
        href: /maps/execution-context.webp
        view: { type: image, src: /maps/execution-context.webp, alt: 실행 컨텍스트 컨셉맵 }
        extra:
          - { label: 단계별로 그린 FigJam 보드, href: 'https://www.figma.com/board/nAwVxSlFxv1sOYthUxm8Aw/?node-id=32-3236' }
          - { label: '공부 노트: 실행 컨텍스트', href: /posts/실행-컨텍스트-식별자와-실행-순서를-관리하는-환경 }
      - title: 타입 추론 컨셉맵
        meta: Obsidian
        note: tsc가 타입을 추론하고, 넓히고, 좁히는 과정을 딥다이브 스터디에서 단계별로 그렸습니다.
        href: /maps/type-inference.webp
        view: { type: image, src: /maps/type-inference.webp, alt: 타입 추론 컨셉맵 }
        extra:
          - { label: '블로그 글: 타입 검사를 통과한 코드가 런타임에 터졌다', href: 'https://velog.io/@vlmbuyd/타입-검사를-통과한-코드가-런타임에-터졌다' }
  - group: 발표
    note: 대학교 때는 대본 없이 발표하지 못했습니다. 그래서 발표 기회가 오면 먼저 맡았습니다.
    items:
      - title: 'AI는 더 잘 쓰고, 사람은 더 믿어보기로 했습니다'
        meta: 테코톡
        note: 요청 한 문장이 PR이 되는 팀 AI 워크플로우를 만들고, 팀원과 결정권을 나눈 과정을 발표했습니다.
        href: 'https://www.youtube.com/watch?v=8iYymePD_sg'
        view: { type: youtube, id: 8iYymePD_sg }
        extra:
          - { label: 블로그 글, href: 'https://velog.io/@vlmbuyd/팀-AI-워크플로우를-만들고-결정권을-나누기까지' }
      - title: 퍼널 분석과 가설 검증으로 첫 사용 경험 개선하기
        meta: 데모데이
        note: 팀을 대표해 데모데이 발표를 세 번 맡았습니다. 서비스 소개와 시연, 가설 검증, 꾸준히 쓴 사용자 세 명의 인터뷰 결과를 차례로 발표했습니다.
        href: 'https://drive.google.com/drive/folders/1SIS-bkqrz4eRVFr6XzogRoCyZ9OpJbTi?usp=sharing'
        view: { type: drive }
        extra:
          - { label: 블로그 글, href: 'https://velog.io/@vlmbuyd/사용자의-84는-어디서-떠났을까' }
      - title: 실행 컨텍스트
        meta: 테크살롱
        note: 동작 원리를 보여 주려고 퀴즈 웹앱을 직접 만들어 발표했습니다.
        href: 'https://www.figma.com/proto/x2JXr0pKqvAkxPq0IggcyX/%ED%85%8C%ED%81%AC%EC%82%B4%EB%A1%B1--%EC%9E%90%EB%B0%94%EC%8A%A4%ED%81%AC%EB%A6%BD%ED%8A%B8-%EC%8B%A4%ED%96%89%EC%BB%A8%ED%85%8D%EC%8A%A4%ED%8A%B8-%EC%9B%90%EC%A0%95%EB%8C%80?node-id=0-91&scaling=contain&content-scaling=fixed&page-id=0%3A1'
        view: { type: figma }
        extra:
          - { label: 발표용 웹앱, href: 'https://gemini.google.com/share/873022356ce7' }
          - { label: 발표 회고, href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기' }
      - title: 함수형 프로그래밍 맛보기
        meta: 테크살롱
        note: 처음으로 대본 없이 발표하고, 코드랩으로 함께 실습했습니다.
        href: 'https://drive.google.com/drive/folders/1s9JSDNiBcCt7rbj99YMbW3WDn8IELTHv?usp=sharing'
        view: { type: drive }
        extra:
          - { label: 코드랩, href: 'https://functional-expedition.netlify.app/' }
  - group: 기술 글
    items:
      - { title: 타입 검사를 통과한 코드가 런타임에 터졌다, meta: TypeScript, href: 'https://velog.io/@vlmbuyd/타입-검사를-통과한-코드가-런타임에-터졌다' }
      - { title: '관심사 분리를 해도 왜 여전히 찜찜할까? (feat. 함수형 프로그래밍)', meta: 함수형, href: 'https://velog.io/@vlmbuyd/좋은-함수란-무엇인가-관심사-분리와-함수형-프로그래밍-그-어딘가' }
      - { title: '스스로 일하고, 함께 일하는 훅', meta: 객체지향, href: 'https://velog.io/@vlmbuyd/스스로-일하고-함께-일하는-훅' }
      - { title: 디자이너도 기획자도 믿지 않는 아키텍처, meta: 아키텍처, href: 'https://velog.io/@vlmbuyd/디자이너도-기획자도-믿지-않는-아키텍처' }
      - { title: 한 곳에서만 쓰는 훅은 어디에 둘까, meta: 아키텍처, href: 'https://velog.io/@vlmbuyd/한-곳에서만-쓰는-훅은-어디에-둘까' }
      - { title: 망한 회의 100번 하고 만든 서비스, meta: 제품, href: 'https://velog.io/@vlmbuyd/knot-망한-회의-100번-하고-만든-서비스' }
      - { title: '팀 AI 워크플로우를 만들고, 결정권을 나누기로 했습니다', meta: AI, href: 'https://velog.io/@vlmbuyd/팀-AI-워크플로우를-만들고-결정권을-나누기까지' }
      - { title: 사용자의 84%는 어디서 떠났을까, meta: 제품, href: 'https://velog.io/@vlmbuyd/사용자의-84는-어디서-떠났을까' }
  - group: 회고
    note: 회고마다 부족했던 점을 먼저 찾고, 다음 레벨에서 해 볼 일을 정했습니다.
    items:
      - { title: '1주차: 헤맨 만큼 내 땅이다', meta: '2026.03.01', href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨1-회고-헤맨-만큼-내-땅이다' }
      - { title: '2주차: 나를 불안하게 하는 그 일을 하기', meta: '2026.03.11', href: 'https://velog.io/@vlmbuyd/우테코-레벨1-회고-2주차-나를-불안하게-하는-그-일을-하기' }
      - { title: '3-4주차: 나만의 뾰족한 송곳 만들기', meta: '2026.03.21', href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기' }
      - { title: '레벨1 전체: 우리 모두 각자만의 우테코를', meta: '2026.05.16', href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨1-회고-우리-모두-각자만의-우테코를-하고-있으니까' }
      - { title: '레벨2 1-4주차: 날카로움이 무기가 되지 않기를', meta: '2026.05.25', href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-1-4주차-날카로움이-무기가-되지-않기를' }
      - { title: '레벨2 5-7주차: 벽을 눕히면 다리가 된다', meta: '2026.07.14', href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-벽을-눕히면-다리가-된다' }
      - { title: '레벨2 전체: 저울을 내려놓고', meta: '2026.09.18', href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-함께-얘기하고-싶은-사람' }
      - { title: '레벨3 전체: 부족함을 드러내기', meta: '2026.10.06', href: 'https://velog.io/@vlmbuyd/우테코-레벨3-회고-부족함을-드러내기' }
      - { title: 'knot EP.1 모두의 일을 각자의 책임으로 나누기까지', meta: '2026.10.11', href: 'https://velog.io/@vlmbuyd/knot-EP.-1-모두의-일을-각자의-책임으로-나누기까지' }
      - { title: 'AI 시대, 이렇게 죽을 순 없어', meta: '2026.04.23', href: 'https://velog.io/@vlmbuyd/AI-시대에-이렇게-죽을-순-없어' }
      - { title: '오늘은 일단 글을 쓰고, 내일 다시 코드를 짜야겠다', meta: '2026.09.24', href: 'https://velog.io/@vlmbuyd/우리의-미래는-불확실하기에-더-아름답다' }
      - { title: 이 정도는 누구나 하는 거지, meta: '2026.10.27', href: 'https://velog.io/@vlmbuyd/이-정도는-다-하는-거지' }
      - { title: 아무도 대신 치러줄 수 없는 시험, meta: '2026.11.20', href: 'https://velog.io/@vlmbuyd/아무도-대신-치러줄-수-없는-시험' }
---

## 깊게 파려면 좁게

레벨1 테크살롱에서 꼬리 질문에 답하지 못했습니다. 그래서 넓게 훑기보다 좁은 주제를 남에게 설명할 수 있을 만큼 파는 딥다이브 스터디를 직접 만들었습니다. JavaScript, 이펙티브 타입스크립트, 함수형 프로그래밍, 객체지향 설계 스터디를 차례로 이끌었고, 공부한 기준을 knot 코드에 적용해 글로 정리했습니다.

## 이해될 때까지 묻기

레벨2 회고에서는 모르는 것을 묻지 못하고 아는 척 넘어가곤 했다는 점을 찾았습니다. 레벨3부터는 화이트보드 앞에서 이해한 내용을 설명하며 팀과 생각을 맞췄습니다.

## knot

레벨3부터는 FE 3명, BE 2명으로 팀 프로젝트 knot을 만들었습니다. 기획과 디자인을 전담하며 제품의 방향과 범위를 정했고, 퍼널 분석으로 첫 사용 이탈의 원인을 찾았습니다.
