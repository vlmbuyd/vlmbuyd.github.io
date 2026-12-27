---
headline: 사용자가 멈추는 곳을 찾아, 나아질 때까지 고칩니다.
art: { motif: laptopcode, color: lavender }
intro:
  - title: 좋은 제품 감각은 제품에 대한 애정에서 나온다고 믿습니다.
    body: |-
      그래서 배포한 뒤에도 사용자의 반응을 보며 끝까지 고칩니다.
      학교에서는 동아리 플랫폼과 축제 앱을 만들어 학생들의 의견을 받아 고쳤고, 지금은 회의 기록 서비스 knot에서 사용자가 떠나는 이유를 찾아 가설을 세우고, 결과를 숫자로 확인합니다.
    links:
      - { label: '사용자의 84%는 어디서 떠났을까', href: '/posts/사용자의-84는-어디서-떠났을까/' }
      - { label: 동아리 플랫폼 한자리, href: /projects/hanjari/ }
      - { label: '축제 앱 FAll:ing', href: /projects/falling/ }
  - title: 근거를 설명할 수 있는 코드를 씁니다.
    body: 대안과 트레이드오프를 비교해 선택하고, AI가 작성한 코드도 같은 기준으로 판단합니다.
    links:
      - { label: 디자이너도 기획자도 믿지 않는 아키텍처, href: '/posts/디자이너도-기획자도-믿지-않는-아키텍처/' }
      - { label: 끊긴 답변을 이어 보여 준 사례, case: knot/01 }
  - title: 함께 잘하는 팀을 만드는 데 관심이 많습니다.
    body: 끝나지 않던 회의에 결정할 사람과 역할을 정했고, 저에게 몰린 결정은 AI 워크플로우를 만들어 팀원과 나눴습니다.
    links:
      - { label: 모두의 일을 각자의 책임으로 나누기까지, href: '/posts/knot-ep-1-모두의-일을-각자의-책임으로-나누기까지/' }
      - { label: 테코톡 발표 영상, href: 'https://www.youtube.com/watch?v=8iYymePD_sg' }
cases:
  - { ref: knot/03 }
  - { ref: knot/01 }
  - { ref: knot/02 }
  - { ref: knot/05 }
  - { ref: knot/04 }
  - { ref: knot/06 }
talks: [knot/meeting-docs, knot/ab-test, knot/double-end, knot/logic-without-ui]
moreTitle: 학교 학생들이 실제로 쓴 서비스
more:
  - ref: hanjari
    title: 사용자 의견을 받아 관리자 화면을 다시 만든 동아리 플랫폼
    points:
      - 동아리 운영진이 소개, 모집 일정, 활동 기록을 직접 올리고 고치는 관리자 화면을 모두 만들었습니다.
      - 처음 버전을 쓴 사람들의 의견을 바탕으로 새 버전을 만들었습니다. 저는 의견을 보내는 창과, 받은 의견을 모아 보는 관리자 화면을 맡았습니다.
      - 동아리를 찾을 때만 간헐적으로 들어오는 서비스라, 다시 찾은 사용자는 22%였습니다.
    numbers:
      - { value: '3,216명', label: 출시 후 6개월 동안 누적 사용자 }
      - { value: '약 1,700명', label: 월간 활성 사용자 }
      - { value: 22%, label: 재방문율 }
  - ref: falling
    title: 축제 사흘 동안 2,600명이 쓴 모바일 웹
    points:
      - 지도에서 날짜와 행사별로 부스를 걸러 보는 필터와, 이름을 다 입력하지 않아도 부스가 나오는 검색을 만들었습니다.
      - 축제 현장에서 QR 피켓을 들고 직접 알리며, 쓰는 학생들의 목소리를 곁에서 들었습니다.
      - 축제가 이어지는 동안 사용자 의견을 받아, 잘못 적힌 포토부스 위치와 부스 목록의 스크롤을 고쳐 배포했습니다.
      - 사흘만 쓰인 서비스라, 고친 뒤에 사용자가 어떻게 달라졌는지 오래 지켜보지는 못했습니다.
    numbers:
      - { value: '2,600명', label: 축제 기간 누적 사용자 }
shares:
  - title: AI는 더 잘 쓰고, 사람은 더 믿어보기로 했습니다
    kind: 테코톡 발표 영상
    body: 저에게 몰린 결정을 팀원과 나누고, 팀 AI 워크플로우를 만든 이야기입니다.
    href: https://www.youtube.com/watch?v=8iYymePD_sg
    art: { motif: pitch, color: blue }
  - title: 함수형 프로그래밍 맛보기
    kind: 발표와 코드랩
    body: 대본 없이 발표하고, 직접 만든 코드랩으로 크루들과 함께 실습했습니다.
    href: https://functional-expedition.netlify.app/
    art: { motif: lambda, color: lavender }
  - title: 응답이 안 오면 다시 보내도 될까?
    body: 스터디에서 HTTP를 공부하며, 다시 보내도 되는 요청과 안 되는 요청을 비교했습니다.
    href: /posts/http-05-응답이-안-오면-다시-보내도-될까/
  - title: 타입 검사를 통과한 코드가 런타임에 터졌다
    body: 이펙티브 타입스크립트를 읽다가, 타입 검사만으로 막지 못하는 오류를 코드로 확인했습니다.
    href: /posts/타입-검사를-통과한-코드가-런타임에-터졌다/
---
