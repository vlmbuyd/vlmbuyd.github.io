---
title: React가 비동기를 선언적으로 다루기까지
description: "React가 에러와 로딩을 어떻게 다뤄 왔는지 try/catch에서 Suspensive까지 따라갔습니다. 같은 화면을 버전마다 다시 짜 보며, \n각 단계가 어떤 문제를 풀려고 나왔는지 제 말로 답하는 것이 목표였습니다."
kind: study
motif: react
color: rose
order: 7
status: done
period: { from: '2026-05', to: '2026-06' }
chapters:
  - title: 'try/catch가 놓치는 에러'
    from: 1
    to: 2
    art: trycatch
    note: '비동기 에러와 렌더 중 에러가 try/catch를 어떻게 빠져나가는지, 흰 화면은 어디서 오는지 콜 스택으로 따라갔습니다.'
  - title: 'ErrorBoundary'
    from: 3
    to: 5
    art: errorboundary
    note: 'ErrorBoundary가 왜 class인지, 비동기 에러를 어떻게 렌더 경로로 끌어오는지, 에러 state를 경계로 옮기면 무엇이 사라지는지 정리했습니다.'
  - title: '로딩까지 선언적으로'
    from: 6
    to: 8
    art: suspense
    note: 'Suspense가 로딩을 throw로 받는 방식에서 use와 useSuspenseQuery를 거쳐, Suspensive가 그 경계를 트리로 선언하게 한 것까지 이어 읽었습니다.'
---

쫍(고)쫍(은) 공방 2기에서 판 주제입니다. 쫍(고)쫍(은) 공방은 좁은 주제 하나를 다른 사람에게 막힘없이 설명할 수 있을 때까지 파고, 그렇게 이해한 내용을 글과 발표로 나만의 언어로 완성하는 딥다이브 스터디입니다.

에러를 일부러 심어 둔 실습 화면을 만들고, 같은 화면을 v0부터 v4까지 다시 짰습니다. 
버전마다 먼저 예측하고, 직접 돌려 보고, 
예측과 달랐던 부분을 제 말로 다시 설명하며 하루씩 노트를 남겼습니다.

- **v0, try/catch**: 비동기 에러와 렌더 중 에러를 놓치는 자리
- **v1, v2, ErrorBoundary**: 에러를 렌더 경로로 끌어올리고, 에러 state를 경계로 옮기기
- **v3, v4, Suspense와 Suspensive**: 로딩까지 throw로 다루고, 그 경계를 트리로 선언하기
