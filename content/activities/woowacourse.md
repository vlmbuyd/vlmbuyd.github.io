---
title: 우아한테크코스 8기
short: 우아한테크코스
role: 웹 프론트엔드 크루, 유월
period: '2026.02 ~ 2026.12'
start: 2026-02-01
kind: program
summary: 10개월 동안 레벨1부터 레벨5까지 미션과 팀 프로젝트를 거쳤습니다. 딥다이브 스터디 다섯 개를 하고, 여섯 번 발표하고, 팀 프로젝트 knot을 만들었습니다.
motif: summit
color: blue
order: 1
stats:
  - { value: '5', unit: '개', label: '스터디' }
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
sections:
  - group:발표
  - part:미션
  - group:레벨1 미션
  - group:레벨2 미션
  - part:스터디
  - group:내가 했던 스터디
  - group:JavaScript 딥다이브
  - group:이펙티브 타입스크립트
  - group:함수형 프로그래밍 딥다이브
  - group:객체지향 설계
  - group:쫍(고)쫍(은) 공방
  - part:글
  - group:기술 글
  - group:회고
parts:
  - name: 미션
    eyebrow: MISSION
    note: 레벨1과 레벨2에서 한 미션입니다. 미션마다 PR에 적은 고민과 리뷰를 주고받으며 배운 것을 짧게 정리했습니다. 제목을 누르면 PR로 이어집니다.
  - name: 스터디
    eyebrow: STUDY
    note: 레벨1 테크살롱에서 꼬리 질문에 답하지 못한 뒤로, 넓게 훑기보다 좁은 주제를 남에게 설명할 수 있을 만큼 파는 스터디를 직접 만들었습니다. 스터디마다 정리한 노트는 서재의 공부 노트에 모아 두었습니다.
  - name: 글
    eyebrow: WRITING
    note: 공부한 기준을 knot 코드에 적용해 본 기술 글과, 레벨마다 남긴 회고입니다.
records:
  - group: 발표
    feature: talk
    note: 대학교 때는 대본 없이 발표하지 못했습니다. 그래서 발표 기회가 오면 먼저 맡았고, 테코톡과 데모데이, 테크살롱에서 여섯 번 발표했습니다.
    items:
      - title: 퍼널 분석과 가설 검증으로 첫 사용 경험 개선하기
        meta: 데모데이
        note: 팀을 대표해 데모데이 발표를 세 번 맡았습니다. 서비스 소개와 시연, 가설 검증, 꾸준히 쓴 사용자 세 명의 인터뷰 결과를 차례로 발표했습니다.
        presentation: demo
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
        presentation: functional
        extra:
          - { label: 코드랩, embed: true, href: 'https://functional-expedition.netlify.app/' }
  - group: 레벨1 미션
    part: 미션
    display: missions
    note: 바닐라 JavaScript로 미션을 하며 TDD와 페어 프로그래밍을 처음 제대로 해 봤습니다. 도메인과 화면을 나누는 기준을 이때 세웠습니다.
    items:
      - title: 사용자가 있는 Gemini 웹앱 출시하기
        meta: '2026.02'
        note: Gemini Canvas로 레시피 정리 앱, 3D 러닝 게임, 렌더링 학습 앱, 페어 프롬프트 릴레이 앱 네 개를 만들었습니다.
        wrestled: 레시피 앱에서 긴 영상 스크립트와 블로그 글 속에서 재료와 조리 순서만 골라 정해진 JSON 형태로 받아 오는 방법을 고민했습니다.
        learned: 생각이 얕아질까 봐 AI를 경계하며 코드 조각을 묻는 데만 써 왔습니다. 이 미션에서 기획부터 출시까지 AI와 함께 해 보며 그 경계를 조금 허물었습니다.
        href: 'https://github.com/woowacourse/gemini-canvas-mission/pull/62'
        extra:
          - { label: 레시피 앱, href: 'https://gemini.google.com/share/cab17d811ba2' }
          - { label: 1주차 회고, href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨1-회고-헤맨-만큼-내-땅이다' }
      - title: 로또
        meta: '2026.03 / 1, 2단계'
        note: 콘솔 로또 게임을 페어와 TDD로 만들고, 2단계에서 웹 화면을 붙였습니다.
        wrestled: 실패하는 테스트부터 쓴다는 말이 처음에는 낯설었습니다. 페어와 이야기하며 TDD가 구현보다 작은 기능을 먼저 정의하고 빠르게 검증하는 설계 방법이라는 것을 이해했습니다. 2단계에서는 1단계에서 도메인과 UI를 나눠 둔 덕분에 도메인을 건드리지 않고 웹 화면을 붙였습니다.
        learned: 테스트는 각 계층이 자기 책임만 검증하면 된다는 것을 배웠습니다. 리팩터링은 통과한 테스트 범위 안에서 하고, 구조를 크게 바꾸는 일은 기능을 마친 뒤에 하기로 했습니다.
        href: 'https://github.com/woowacourse/javascript-lotto/pull/430'
        extra:
          - { label: 2단계 PR, href: 'https://github.com/woowacourse/javascript-lotto/pull/456' }
          - { label: 배포, href: 'https://vlmbuyd.github.io/javascript-lotto/' }
          - { label: 2주차 회고, href: 'https://velog.io/@vlmbuyd/우테코-레벨1-회고-2주차-나를-불안하게-하는-그-일을-하기' }
      - title: Today I Learn 페이지 만들기
        meta: '2026.03'
        note: HTML, CSS, JavaScript만으로 TIL 페이지를 만들어 배포했습니다.
        wrestled: 페이지를 header, main, section, footer로 나누고, 이미지를 img 태그로 둘지 CSS 배경으로 둘지 고민했습니다.
        learned: 내용에 의미가 있는 이미지는 img로, 꾸미는 이미지는 CSS 배경으로 나누는 기준을 세웠습니다. 사용자 입력을 innerHTML에 그대로 넣으면 XSS가 생길 수 있다는 것도 함께 정리했습니다.
        href: 'https://github.com/woowacourse/web-today-i-learn/pull/114'
        extra:
          - { label: 배포, href: 'https://vlmbuyd.github.io/web-today-i-learn/' }
      - title: TS와 학습법 튜닝하기
        meta: '2026.03'
        note: TypeScript 문제를 풀며 세 문제마다 학습 방법을 돌아보고 고쳤습니다.
        wrestled: 모르는 개념을 하나도 남기지 않고 파서 노션에 정리하다 보니 정작 문제 풀 시간이 모자랐습니다. 무엇을 어디까지 기록할지가 가장 큰 고민이었습니다.
        learned: 문제를 푸는 데 필요한 개념만 익히고 넘어가는 쪽으로 바꿨습니다. 기록은 잘 변하지 않는 문법, 딥다이브, 트러블슈팅처럼 다시 찾아볼 주제 위주로 남기기로 했습니다.
        href: 'https://github.com/woowacourse/ts-and-learning/pull/16'
      - title: 영화 리뷰
        meta: '2026.04 / 1, 2단계'
        note: 영화 API를 연동해 목록과 검색, 상세 정보를 보여 주고, 사용자 시나리오로 E2E 테스트를 작성했습니다.
        wrestled: 상태 관리 도구 없이 스켈레톤을 보여 줄지 정하다가, 전역 변수로는 값이 바뀐 것을 다른 모듈에 알릴 수 없다는 것을 겪었습니다. 2단계에서는 Repository 패턴을 적용하며 개방 폐쇄 원칙이 왜 필요한지 고민했습니다.
        learned: React의 setState가 왜 필요한지를 직접 부딪히며 엿봤습니다. 1단계 리뷰에서 모듈마다 책임을 나누라는 이야기를 듣고, 메서드 길이만으로 책임을 가늠하던 기준을 다시 돌아봤습니다.
        href: 'https://github.com/woowacourse/javascript-movie-review/pull/274'
        extra:
          - { label: 2단계 PR, href: 'https://github.com/woowacourse/javascript-movie-review/pull/308' }
          - { label: 배포, href: 'https://vlmbuyd.github.io/javascript-movie-review/' }
  - group: 레벨2 미션
    part: 미션
    display: missions
    note: React로 폼과 서버 상태를 다루고, 장바구니에서는 서버까지 직접 만들었습니다. 같은 로직을 어디에 두어야 하는지를 계속 물었습니다.
    items:
      - title: 페이먼츠
        meta: '2026.05 / 1~3단계'
        note: 카드 정보를 입력하는 폼을 만들고, 3단계에서 서버와 연동했습니다.
        wrestled: 1단계에서 UI와 로직을 나누고 CVC 상태를 따로 두어 리렌더링을 줄였습니다. 하지만 기능이 붙을수록 처음 만든 추상화가 맞지 않아 useForm 훅을 결국 쓰지 못했습니다. 3단계에서는 API 모듈과 데이터를 불러오는 훅을 만들며 상태 코드가 사라지는 문제와 경쟁 상태를 고민했습니다.
        learned: 컴포넌트는 재사용보다 바뀌는 이유를 기준으로 나누고, 검증은 바깥과 맞닿는 경계에서 하며 제출할 때 폼 전체를 다시 확인한다는 것을 배웠습니다. 아직 필요 없는 추상화는 미루고, 에러는 상태 코드를 담은 구조로 남기도록 바꿨습니다.
        href: 'https://github.com/woowacourse/react-payments/pull/570'
        extra:
          - { label: 1단계 PR, href: 'https://github.com/woowacourse/react-payments/pull/501' }
          - { label: 2단계 PR, href: 'https://github.com/woowacourse/react-payments/pull/539' }
          - { label: 배포, href: 'https://vlmbuyd.github.io/react-payments/' }
      - title: 장바구니 풀스택
        meta: '2026.05~06 / 1~4단계'
        note: Express 서버와 React 화면을 함께 만들고, 쿠폰과 주문까지 이어지는 결제 흐름을 설계했습니다.
        wrestled: 1단계에서 상품과 장바구니를 각자 상태를 가진 도메인 객체로 나눴더니 둘을 맞추기 위한 서비스만 생겼습니다. 꼼꼼히 써 둔 테스트가 뒤늦은 설계 변경의 발목을 잡기도 했습니다. 마지막 단계에서는 늘어나는 서비스를 한 도메인만 아는 서비스와 여러 도메인을 묶는 유스케이스로 나눴습니다.
        learned: 최종 금액은 서버가 계산하고 클라이언트는 ID만 보내야 한다는 것을 시스템 설계 단계에서 배웠습니다. 도메인 로직이 API를 모르게 두니 API는 얇은 연결로 남았고, 커스텀 훅은 로직이 복잡해서가 아니라 하나의 책임으로 떼어낼 수 있을 때 나눈다는 기준도 세웠습니다.
        href: 'https://github.com/woowacourse/shopping-cart-full-stack/pull/88'
        extra:
          - { label: 1단계 BE PR, href: 'https://github.com/woowacourse/shopping-cart-full-stack/pull/23' }
          - { label: 2단계 FE PR, href: 'https://github.com/woowacourse/shopping-cart-full-stack/pull/45' }
          - { label: 3단계 설계 PR, href: 'https://github.com/woowacourse/shopping-cart-full-stack/pull/72' }
  - group: 내가 했던 스터디
    part: 스터디
    display: studies
    note: 레벨을 지나며 다섯 개의 스터디를 차례로 했습니다. 카드를 누르면 아래에서 스터디마다 한 일을, 서재 노트를 누르면 공부하며 정리한 글을 볼 수 있습니다.
    items:
      - title: JavaScript 딥다이브
        art: callstack
        note: 모던 자바스크립트 딥다이브를 읽으며 스코프부터 실행 컨텍스트, 이벤트 루프까지 코드가 실행되는 순서를 직접 그렸습니다.
        href: '/activities/woowacourse/#JavaScript-딥다이브'
        extra:
          - { label: 서재 노트, href: /shelf/javascript/ }
      - title: 이펙티브 타입스크립트
        art: shapesort
        note: 타입스크립트가 어디까지 보장하는지 토론했습니다. 질문 7개를 올리고 질문 19개에 답했습니다.
        href: '/activities/woowacourse/#이펙티브-타입스크립트'
        extra:
          - { label: 서재 노트, href: /shelf/typescript/ }
      - title: 함수형 프로그래밍 딥다이브
        art: pipeline
        note: 코드 스멜을 넣은 실습 코드를 직접 만들고, 세 페어가 같은 코드를 리팩터링했습니다.
        href: '/activities/woowacourse/#함수형-프로그래밍-딥다이브'
        extra:
          - { label: 서재 노트, href: /shelf/functional/ }
      - title: 객체지향 설계
        art: messages
        note: 오브젝트를 5장까지 읽고 정리한 뒤, 같은 관점으로 knot의 녹음 바 훅을 다시 살펴봤습니다.
        href: '/activities/woowacourse/#객체지향-설계'
        extra:
          - { label: 서재 노트, href: /shelf/object-oriented/ }
      - title: 쫍(고)쫍(은) 공방
        art: react
        note: 좁은 주제 하나를 남에게 막힘없이 설명할 수 있을 때까지 파는 딥다이브 스터디를 직접 만들었습니다. 1기에서는 타입 추론을, 2기에서는 React가 에러와 로딩을 다루는 방식을 팠습니다.
        href: '/activities/woowacourse/#쫍-고-쫍-은-공방'
        extra:
          - { label: 서재 노트, href: /shelf/react-async/ }
  - group: JavaScript 딥다이브
    part: 스터디
    eyebrow: STUDY 01
    art: callstack
    note: 헷갈리는 개념은 서로 어떻게 이어지는지 직접 그려 보며 정리했습니다. 카드를 골라 앞뒤로 이어진 개념을 따라갈 수 있습니다.
    items:
      - title: 실행 컨텍스트 컨셉맵
        meta: 개념 지도
        note: 소스코드 평가와 실행, 렉시컬 환경, 콜 스택이 실행 컨텍스트가 만들어지고 사라지는 동안 어떻게 이어지는지 개념 사이의 관계로 그렸습니다.
        href: /maps/execution-context/
        extra:
          - { label: '공부 노트: 실행 컨텍스트', href: /posts/실행-컨텍스트-식별자와-실행-순서를-관리하는-환경 }
      - title: 실행 컨텍스트의 변화
        meta: 함수 호출 12단계
        note: 함수를 호출하면서 달라지는 콜 스택과 렉시컬 환경을 열두 단계로 비교해 보세요.
        href: /maps/execution-steps/
      - title: 스터디에서 정리한 노트
        meta: 서재
        note: 스코프, 클로저, this, 이벤트 루프까지 공부하며 정리한 노트를 서재의 공부 노트에 모았습니다.
        href: /shelf/javascript/
  - group: 이펙티브 타입스크립트
    part: 스터디
    eyebrow: STUDY 02
    art: shapesort
    note: 아이템을 읽고 끝내지 않고, 타입스크립트가 왜 이렇게 설계됐는지를 서로에게 물었습니다. 타입 체크를 통과해도 런타임은 보장되지 않는 이유, 구조적 타이핑의 유연성을 어디까지 허용할지, 타입 단언은 언제 괜찮은지를 두고 매주 토론했습니다. 타입은 자바스크립트를 대신하지 않고 설명한다는 철학을 그렇게 몸으로 익혔습니다.
    items:
      - title: 타입 추론 컨셉맵
        meta: 개념 지도
        note: tsc가 타입을 추론하고, 넓히고, 좁히는 과정을 단계별로 그렸습니다.
        href: /maps/type-inference/
      - title: 타입 검사를 통과한 코드가 런타임에 터졌다
        meta: 블로그 글
        note: 스터디에서 나눈 질문을 knot에서 겪은 오류와 이어 정리했습니다.
        href: 'https://velog.io/@vlmbuyd/타입-검사를-통과한-코드가-런타임에-터졌다'
      - title: 질문과 답변으로 이어 간 토론
        meta: 서재
        note: 매주 질문을 올리고 서로의 질문에 답했습니다. 올린 질문 7개와 답한 질문 19개를 주제별 카드로 모아 서재에 두었습니다.
        href: /shelf/typescript/#discussion
      - title: 장마다 정리한 노트
        meta: 서재
        note: 장마다 남긴 질문과 생각을 서재의 공부 노트에 모았습니다.
        href: /shelf/typescript/
        extra:
          - { label: 스터디 저장소, href: 'https://github.com/woowacourse-study/2026-effective-typescript-study' }
  - group: 함수형 프로그래밍 딥다이브
    part: 스터디
    eyebrow: STUDY 03
    art: pipeline
    note: 쏙쏙 들어오는 함수형 코딩을 끝까지 읽고, 코드를 데이터와 계산, 액션으로 나누는 연습을 했습니다.
    items:
      - title: 직접 만든 실습 코드
        meta: 실습
        note: 코드 스멜을 일부러 넣은 실습 코드를 만들고, 세 페어가 같은 코드를 리팩터링했습니다.
        href: 'https://github.com/woowacourse-study/2026-fp-deep-dive/blob/main/part1/practice/ch3-5/base-code.js'
        view: { type: doc, file: fp-base-code.js, lang: js }
        extra:
          - { label: 리팩터링 PR, href: 'https://github.com/woowacourse-study/2026-fp-deep-dive/pull/3' }
          - { label: 코드랩, embed: true, href: 'https://functional-expedition.netlify.app/' }
      - title: '관심사 분리를 해도 왜 여전히 찜찜할까?'
        meta: 블로그 글
        note: 스터디에서 배운 기준으로 knot의 코드를 다시 나눠 본 글입니다.
        href: 'https://velog.io/@vlmbuyd/좋은-함수란-무엇인가-관심사-분리와-함수형-프로그래밍-그-어딘가'
      - title: 장마다 정리한 노트
        meta: 서재
        note: 계산과 액션, 계층형 설계, 일급 함수, 타임라인까지 정리한 노트를 서재의 공부 노트에 모았습니다.
        href: /shelf/functional/
        extra:
          - { label: 스터디 저장소, href: 'https://github.com/woowacourse-study/2026-fp-deep-dive' }
  - group: 객체지향 설계
    part: 스터디
    eyebrow: STUDY 04
    art: messages
    note: 오브젝트를 5장까지 읽고, 같은 관점으로 knot의 녹음 바 훅을 다시 설계했습니다.
    items:
      - title: 세부 구현을 캡슐화해 결합도 낮추기
        meta: 정리 글
        note: 스터디 저장소에 올린 정리 글입니다.
        href: 'https://github.com/woowacourse-study/2026-object-oriented-design/blob/main/01.%EA%B0%9D%EC%B2%B4,%20%EC%84%A4%EA%B3%84/%EB%B6%88%ED%95%84%EC%9A%94%ED%95%9C%20%EC%84%B8%EB%B6%80%20%EA%B5%AC%ED%98%84%EC%9D%84%20%EC%BA%A1%EC%8A%90%ED%99%94%ED%95%98%EC%97%AC%20%EA%B2%B0%ED%95%A9%EB%8F%84%20%EB%82%AE%EC%B6%94%EA%B8%B0_%EC%9C%A0%EC%9B%94.md'
        view: { type: doc, file: ood-encapsulation.md }
      - title: 스스로 일하고, 함께 일하는 훅
        meta: 블로그 글
        note: 책임과 협력의 관점으로 녹음 바 훅을 나눈 과정을 정리했습니다.
        href: 'https://velog.io/@vlmbuyd/스스로-일하고-함께-일하는-훅'
      - title: 장마다 정리한 노트
        meta: 서재
        note: 장바구니 훅과 영화 할인 정책 예제로 장마다 정리한 노트를 서재의 공부 노트에 모았습니다.
        href: /shelf/object-oriented/
        extra:
          - { label: 스터디 저장소, href: 'https://github.com/woowacourse-study/2026-object-oriented-design' }
  - group: 쫍(고)쫍(은) 공방
    part: 스터디
    eyebrow: STUDY 05
    art: react
    note: 레벨1 테크살롱에서 꼬리 질문에 답하지 못한 뒤 만든 딥다이브 스터디입니다. 좁은 주제를 파고들어 다른 사람에게 설명할 수 있을 만큼의 깊이를 갖고, 그렇게 이해한 내용을 글과 발표로 나만의 언어로 완성하는 것을 목표로 했습니다. 중간에는 앙물(어뜯기)이라는 자리를 열어 그때까지 판 내용을 발표하고 자유롭게 질문을 받았습니다.
    items:
      - title: '1기: TS 컴파일러와 타입 추론'
        meta: 개념 지도
        note: TS 컴파일러의 동작 원리를 컨셉맵으로 그려 넓은 시야에서 먼저 이해한 뒤, 타입을 추론하고 넓히는 과정을 파고들었습니다.
        href: /maps/type-inference/
      - title: '2기: try/catch에서 Suspensive까지'
        meta: 서재
        note: 에러를 심어 둔 실습 화면을 try/catch, ErrorBoundary, Suspense, use, Suspensive 순으로 다시 짜며 React가 에러와 로딩을 선언적으로 다루게 된 과정을 따라갔습니다. 하루씩 남긴 노트 여덟 편을 서재에 모았습니다.
        href: /shelf/react-async/
      - title: 스터디를 만든 이야기
        meta: 회고
        note: 꼬리 질문에 막힌 날부터 좁게 정의하고 깊게 파기로 한 기준까지, 레벨1 회고에 적었습니다.
        href: /posts/우아한테크코스-8기-레벨1-회고-우리-모두-각자만의-우테코를-하고-있으니까/
  - group: 기술 글
    part: 글
    display: cards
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
    part: 글
    display: levels
    note: 회고마다 부족했던 점을 먼저 찾고, 다음 레벨의 액션 아이템을 정했습니다. 액션 아이템을 실제로 해 보고, 다음 회고에서 다시 돌아봤습니다.
    lessons:
      - label: 레벨1 회고에서 찾은 문제
        found: 테크살롱에서 꼬리 질문에 답하지 못했습니다.
        action: 깊게 파려면 좁게 가기
        result: 좁은 주제를 설명할 수 있을 만큼 파는 딥다이브 스터디를 만들었습니다.
        links:
          - { label: 3-4주차 회고, href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기' }
          - { label: 레벨1 전체 회고, href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨1-회고-우리-모두-각자만의-우테코를-하고-있으니까' }
      - label: 레벨2 회고에서 찾은 문제
        found: 모르는 것을 묻지 못하고 아는 척 넘어가곤 했습니다.
        action: 이해될 때까지 묻기
        result: 레벨3에서는 화이트보드 앞에서 이해한 내용을 설명하며 팀과 생각을 맞췄습니다.
        links:
          - { label: 레벨2 전체 회고, href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-함께-얘기하고-싶은-사람' }
          - { label: 레벨3 전체 회고, href: 'https://velog.io/@vlmbuyd/우테코-레벨3-회고-부족함을-드러내기' }
    items:
      - { level: 레벨1, title: '1주차: 헤맨 만큼 내 땅이다', meta: '2026.03.01', note: '연극, 첫 미션, 남에게 설명하기', href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨1-회고-헤맨-만큼-내-땅이다' }
      - { level: 레벨1, title: '2주차: 나를 불안하게 하는 그 일을 하기', meta: '2026.03.11', note: '첫 페어 프로그래밍과 TDD 사이클', href: 'https://velog.io/@vlmbuyd/우테코-레벨1-회고-2주차-나를-불안하게-하는-그-일을-하기' }
      - { level: 레벨1, title: '3-4주차: 나만의 뾰족한 송곳 만들기', meta: '2026.03.21', note: 'JS, 함수형 스터디와 테크살롱 발표', href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기' }
      - { level: 레벨1, title: '레벨1 전체: 우리 모두 각자만의 우테코를', meta: '2026.05.16', note: '깊게 파려면 좁게, 버릴 수 있는 용기', href: 'https://velog.io/@vlmbuyd/우아한테크코스-8기-레벨1-회고-우리-모두-각자만의-우테코를-하고-있으니까' }
      - { level: 레벨2, title: '1-4주차: 날카로움이 무기가 되지 않기를', meta: '2026.05.25', note: '페어 프로그래밍과 좋은 리더에 대한 고민', href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-1-4주차-날카로움이-무기가-되지-않기를' }
      - { level: 레벨2, title: '5-7주차: 벽을 눕히면 다리가 된다', meta: '2026.07.14', note: '레벨2 중반의 고비', href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-벽을-눕히면-다리가-된다' }
      - { level: 레벨2, title: '레벨2 전체: 저울을 내려놓고', meta: '2026.09.18', note: '토론장이 무서워진 이유와 다시 이야기하고 싶은 사람', href: 'https://velog.io/@vlmbuyd/우테코-레벨2-회고-함께-얘기하고-싶은-사람' }
      - { level: 레벨3, title: '레벨3 전체: 부족함을 드러내기', meta: '2026.10.06', note: '질문을 삼키지 않기, 우리만의 대화법', href: 'https://velog.io/@vlmbuyd/우테코-레벨3-회고-부족함을-드러내기' }
      - { level: 프로젝트, title: 'knot EP.1 모두의 일을 각자의 책임으로 나누기까지', meta: '2026.10.11', note: '모두의 일은 누구의 일도 아니었다', href: 'https://velog.io/@vlmbuyd/knot-EP.-1-모두의-일을-각자의-책임으로-나누기까지' }
      - { level: 클로드 원정대, title: 'AI 시대, 이렇게 죽을 순 없어', meta: '2026.04.23', note: '클로드 원정대를 마치며', href: 'https://velog.io/@vlmbuyd/AI-시대에-이렇게-죽을-순-없어' }
      - { level: 그 밖의 회고, title: '오늘은 일단 글을 쓰고, 내일 다시 코드를 짜야겠다', meta: '2026.09.24', note: '개발자로 살 수 있을지에 대한 불안', href: 'https://velog.io/@vlmbuyd/우리의-미래는-불확실하기에-더-아름답다' }
      - { level: 그 밖의 회고, title: '이 정도는 누구나 하는 거지', meta: '2026.10.27', note: '쌓아 온 시간이 당연해지지 않도록', href: 'https://velog.io/@vlmbuyd/이-정도는-다-하는-거지' }
      - { level: 그 밖의 회고, title: '아무도 대신 치러줄 수 없는 시험', meta: '2026.11.20', note: '수능 날 생각한 시험과 공부', href: 'https://velog.io/@vlmbuyd/아무도-대신-치러줄-수-없는-시험' }
---

## 한 일

- 레벨1과 레벨2에서 미션 일곱 개를 했습니다. 미션마다 PR에 고민을 적고, 리뷰를 주고받으며 설계 기준을 다듬었습니다.
- 딥다이브 스터디 다섯 개를 했습니다. JavaScript, 이펙티브 타입스크립트, 함수형 프로그래밍, 객체지향 설계를 차례로 팠고, 직접 만든 쫍(고)쫍(은) 공방에서는 타입 추론과 React의 비동기 처리를 좁고 깊게 팠습니다.
- 테코톡과 데모데이, 테크살롱에서 여섯 번 발표했습니다.
- 레벨3부터는 FE 3명, BE 2명으로 knot을 만들며 기획과 디자인을 전담했습니다.
- 공부한 기준을 knot 코드에 적용해 기술 글 여덟 편을 쓰고, 레벨마다 회고를 남겼습니다.

## 얻은 것

**깊게 파려면 좁게.** 레벨1 테크살롱에서 꼬리 질문에 답하지 못했습니다. 그 뒤로 넓게 훑기보다 좁은 주제를 남에게 설명할 수 있을 만큼 파는 쪽을 골랐습니다.

**이해될 때까지 묻기.** 레벨2 회고에서 모르는 것을 묻지 못하고 아는 척 넘어가곤 했다는 점을 찾았습니다. 레벨3부터는 화이트보드 앞에서 이해한 내용을 설명하며 팀과 생각을 맞췄습니다.

**제품을 보는 눈.** knot에서 퍼널 분석으로 첫 사용 이탈의 원인을 찾고 가설을 검증했습니다. 무엇을 만들지보다 왜 만드는지를 먼저 묻게 됐습니다.
