---
title: "같은 책을 파는 두 서점의 URL과 URN"
description: "HTTP 완벽 가이드 1.1절부터 1.3절까지 읽고 서점 주소와 책의 판본, 응답 본문과 Content-Type을 구분했습니다."
date: 2026-12-09T09:00:00.000Z
category: study
tags: ["HTTP", "URI", "MIME"]
series: network
seriesOrder: 1
motif: network
color: sky
---
같은 책을 두 서점에서 팔면 판매 페이지 주소도 두 개입니다. 처음에는 여러 URL을 URN으로 묶는 걸까 싶었습니다. 그런데 주소마다 ==무엇을 가리키는지== 적어 보니 세 식별자의 관계가 보였습니다.

## 판매 페이지와 책의 판본

| 식별자 | 가리키는 대상 |
| --- | --- |
| `https://a.example/books/123` | A 서점의 판매 페이지 |
| `https://b.example/item/456` | B 서점의 판매 페이지 |
| `urn:isbn:9780131103627` | 두 서점에서 파는 책의 판본 |

A 서점에서 사이트를 개편해 판매 페이지 주소를 바꾸면 첫 번째 URL이 달라집니다. 여전히 같은 ((판본))을 판다면 ISBN으로 만든 URN은 계속 쓸 수 있습니다.

URL과 URN은 모두 리소스를 식별하는 URI에 속합니다. URL로는 어디에 어떻게 접근할지도 알 수 있습니다. ISBN을 입력했을 때 판매 페이지를 보여 주려면 서점에서 ISBN과 페이지 주소를 연결해 둬야 합니다.

## 같은 본문을 브라우저에서 열면

서버가 `<h1>안녕</h1>`을 보냈습니다. 문서로 직접 열었을 때 태그까지 화면에 보일까요?

- `Content-Type: text/html; charset=utf-8`이면 브라우저가 HTML을 해석해 ‘안녕’을 제목으로 표시합니다.
- `Content-Type: text/plain; charset=utf-8`이면 `<h1>안녕</h1>`이 모두 글자로 보입니다.

`Content-Type`은 헤더 이름이고 `text/html`과 `text/plain`은 그 값에 들어가는 미디어 타입입니다. 본문이 같아도 ==브라우저가 해석하는 방식==은 달라집니다.

[URI와 URL의 관계](https://www.rfc-editor.org/rfc/rfc3986.html#section-1.1.3)와 [URN의 용도](https://www.rfc-editor.org/rfc/rfc8141.html#section-1)를 다시 읽어 볼 수 있습니다.
