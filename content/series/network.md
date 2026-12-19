---
title: 네트워크
description: HTTP 완벽 가이드를 읽으며 브라우저가 리소스를 요청하고 응답을 받기까지 궁금했던 점을 정리했습니다.
kind: study
motif: network
color: sky
order: 5
status: writing
period: { from: '2026-12' }
maps:
  - { title: HTTP 한눈에 보기, note: "요청 하나가 주소에서 응답까지 가는 길을 예시와 그림으로 정리했어요. 노트를 쓸 때마다 핵심만 이어 붙입니다.", id: http }
  - { title: HTTP 키워드 지도, note: "HTTP에서 가지를 뻗어 개념과 키워드만 모았어요. 빨강은 헷갈리기 쉬운 것, 보라는 HTTP/2와 HTTP/3에서 달라지는 것입니다.", id: http-keywords }
book:
  title: 'HTTP 완벽 가이드'
  author: '데이빗 고울리 외'
  publisher: '인사이트'
  href: 'https://product.kyobobook.co.kr/detail/S000001033001'
parts:
  - title: '1부 HTTP: 웹의 기초'
    art: http
    note: '리소스와 URL, 메시지를 차례로 읽으며 요청 하나가 클라이언트에서 서버로 갔다가 돌아오는 길을 따라갑니다.'
chapters:
  - title: '1장 HTTP 개관'
    part: 1
    from: 1
    to: 2
    art: http
    note: '클라이언트와 리소스, 트랜잭션과 웹 구성 요소를 읽으며 요청 하나가 오가는 길을 따라갔습니다.'
  - title: '2장 URL과 리소스'
    part: 1
    from: 3
    to: 3
    art: address
    note: 'URL을 스킴, 호스트, 경로로 나눠 보고, 상대 경로가 기준 URL에 따라 최종 주소로 풀리는 규칙을 확인했습니다.'
  - title: '3장 HTTP 메시지'
    part: 1
    from: 4
    to: 4
    art: letter
    note: '요청과 응답 메시지를 시작줄, 헤더, 빈 줄, 본문으로 나눠 읽고, HTTP/2와 HTTP/3에서 시작줄이 의사 헤더로 바뀐 모습을 비교했습니다.'
---
