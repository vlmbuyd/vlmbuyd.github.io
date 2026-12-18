---
title: "슬래시 하나에 달라지는 이미지 주소와 메시지의 빈 줄"
description: "HTTP 완벽 가이드 2.1절부터 3.2.4절까지 읽고 상대 URL이 풀리는 기준과 HTTP 메시지가 실제로 오가는 모양을 정리했다."
category: study
tags: ["HTTP", "URL", "상대 경로", "메시지"]
series: network
seriesOrder: 3
motif: network
color: sky
---
## 책 내용 정리

- URL은 스킴, 호스트, 경로가 가장 중요한 세 컴포넌트이고, 그 밖에 포트, 질의, 프래그먼트 같은 조각이 붙는다. ([31쪽](https://vlmbuyd.github.io/http-study/#p31))
- 상대 URL은 기저 URL에서 빠진 정보를 물려받아 절대 URL이 된다. 기저 URL은 문서의 `<BASE>` 태그나 그 문서 자신의 URL에서 온다. ([38쪽](https://vlmbuyd.github.io/http-study/#p38))
- 안전하지 않은 문자는 `%`와 16진수 두 자리로 바꿔 적는다. ([42쪽](https://vlmbuyd.github.io/http-study/#p42))
- HTTP 메시지는 시작줄, 헤더, 본문으로 이뤄지고 시작줄과 헤더의 각 줄은 CRLF로 끝난다. ([50쪽](https://vlmbuyd.github.io/http-study/#p50))
- 요청이든 응답이든 메시지는 모두 다운스트림으로 흐른다. ([50쪽](https://vlmbuyd.github.io/http-study/#p50))

<!-- /책 내용 정리 -->

2주차는 주소를 읽는 법과 메시지를 읽는 법을 함께 봤다. 둘 다 눈에 잘 안 보이는 한 글자가 결과를 바꾼다는 점이 걸렸다.

## 슬래시 하나에 이미지 주소가 바뀐다

> [!question]
> 기준 URL 끝에 슬래시가 있냐 없냐로 상대 경로 결과가 달라진다는 게 무슨 말일까?

상대 URL은 기준 URL의 마지막 조각을 떼어 낸 자리에서 출발한다. `https://example.org/docs/http/`처럼 슬래시로 끝나면 떼어 낼 조각이 비어 있어 `/docs/http/`에서 출발하고, 슬래시가 없으면 `http`를 파일 이름으로 보고 떼어 내 `/docs/`에서 출발한다. ([39쪽](https://vlmbuyd.github.io/http-study/#p39))

```js
new URL('../img/logo.svg', 'https://example.org/docs/http/').href // .../docs/img/logo.svg
new URL('../img/logo.svg', 'https://example.org/docs/http').href  // .../img/logo.svg
```

**내 정리** (여기에 내 말로 한두 줄)

## #drills는 서버 로그에 남지 않는다

> [!question]
> 프래그먼트를 서버로 보내지 않는다면 `#drills`는 서버 로그에 안 남을까?

브라우저는 `#` 뒤를 떼고 요청을 보낸다. 서버는 `/tools.html` 전체를 돌려주고, 브라우저가 받은 문서 안에서 ((drills)) 자리로 옮겨 간다. ([35쪽](https://vlmbuyd.github.io/http-study/#p35))

**내 정리** (여기에 내 말로 한두 줄)

## 개발자 도구에는 빈 줄이 없다

> [!question]
> 개발자 도구 Headers 탭의 목록과 책의 HTTP/1.1 메시지는 무엇이 다를까?

책의 메시지는 실제로 오가는 텍스트 모양이다. 시작줄, 헤더 줄, 빈 줄, 본문 순서이고 ==빈 줄이 헤더가 끝났다는 표시==다. 개발자 도구는 이것을 읽은 뒤 이름과 값 목록으로 보여 주니 빈 줄이 보이지 않는다. HTTP/2 연결이면 메서드와 경로가 `:method`, `:path` 같은 의사 헤더로 들어간다. ([51쪽](https://vlmbuyd.github.io/http-study/#p51))

```http
GET /tools.html HTTP/1.1
Host: www.joes-hardware.com

```

헤더 값을 여러 줄로 접는 방식은 책에 나오지만, 지금 명세에서는 보내는 쪽이 쓰지 않도록 했다. ([59쪽](https://vlmbuyd.github.io/http-study/#p59))

**내 정리** (여기에 내 말로 한두 줄)

## HTTP/1.1로 답한 서버의 뜻

> [!question]
> 서버가 HTTP/1.1로 답하면 그 응답은 1.1 기능만 쓴다는 뜻일까?

버전 번호는 보낸 쪽이 이해하는 가장 높은 버전을 알린다. 그리고 버전은 분수가 아니라 숫자 두 개라서 따로 비교한다. 그래서 ==HTTP/2.22가 HTTP/2.3보다 크다.== ([58쪽](https://vlmbuyd.github.io/http-study/#p58))

**내 정리** (여기에 내 말로 한두 줄)

## 출처

- 책: 『HTTP 완벽 가이드』 2장 [2.1절부터 2.4절까지](https://vlmbuyd.github.io/http-study/#u2), 27~43쪽, 3장 [3.1절부터 3.2.4절까지](https://vlmbuyd.github.io/http-study/#u3), 49~60쪽
- 대화: Claude 사이드패널에서 묻고 답한 내용을 정리
