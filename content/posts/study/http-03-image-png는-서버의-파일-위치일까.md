---
title: "/image.png는 서버의 파일 위치일까?"
description: "HTTP 완벽 가이드 2.1절부터 2.4절까지 읽고 URL의 구성 요소와 상대 경로가 최종 주소로 바뀌는 규칙을 정리했다."
date: 2026-12-19T04:00:00.000Z
category: study
tags: ["HTTP", "URL", "상대 경로"]
series: network
seriesOrder: 2
keywords: ["URL 구성 요소", "상대 URL"]
motif: network
color: sky
---
## 책 내용 정리

`http://www.joes-hardware.com/seasonal/index-fall.html` 을 세 부분으로 나눠 봤다. ([28쪽](https://vlmbuyd.github.io/http-study/#p28))

- `http`: 스킴. 웹 클라이언트가 리소스에 어떻게 접근하는지 알려 준다. 이 URL이 HTTP 프로토콜을 사용한다는 뜻이다.
- `www.joes-hardware.com`: 서버 위치. 웹 클라이언트에게 리소스가 어디에 호스팅되어 있는지 알려 준다. 접근하려고 하는 리소스를 가지고 있는 인터넷 상의 호스트 장비를 가리킨다. 호스트는 도메인 이름(호스트 명)이나 IP 주소로 적는다.
- `/seasonal/index-fall.html`: 리소스 경로. 서버에 존재하는 리소스 중 요청받은 리소스가 무엇인지 알려 준다. 서버가 리소스의 위치를 찾는 데 사용하는 정보다.
- URL에서 가장 중요한 세 가지 컴포넌트는 스킴, 호스트, 경로다. 여기에 포트, 질의(`?` 뒤), 프래그먼트(`#` 뒤) 등이 붙을 수 있다. ([31쪽](https://vlmbuyd.github.io/http-study/#p31))
- 상대 URL은 기저 URL을 바탕으로 빠진 정보를 채워 절대 URL이 된다. ([36쪽](https://vlmbuyd.github.io/http-study/#p36))

<!-- /책 내용 정리 -->

이번에 학습하면서 궁금했던 부분과 직접 설명해 본 내용을 중심으로 정리했다. 특히 기존에 프론트엔드 개발을 하면서 알고 있던 개념과 HTTP에서 설명하는 개념을 연결하는 데 집중했다.

## 페이지 주소만 URL은 아니었다

> [!question]
> 책에서 설명하는 URL은 사실상 API 엔드포인트를 말하는 걸까?

기존에는 React나 Next.js로 개발하면서 URL을 주로 브라우저 주소창에 표시되는 페이지 주소로 이해하고 있었다. 하나의 페이지에 접근하면 해당 페이지를 렌더링하고, 필요한 데이터를 가져오기 위해 여러 API 엔드포인트에 요청을 보내는 방식에 익숙했기 때문이다.

하지만 HTTP에서 설명하는 URL은 이보다 넓은 개념이다.

| 주소 | 용도 |
| --- | --- |
| `example.com/products` | 상품 목록 페이지 |
| `api.example.com/products` | 상품 목록 데이터 요청 |
| `example.com/images/cat.png` | 이미지 요청 |

HTTP 관점에서는 모두 리소스에 접근하기 위한 URL이다.

- URL은 리소스에 접근하기 위한 주소다.
- API 엔드포인트는 서버가 API 요청을 받아 처리하는 접점이다.
- API를 설계할 때는 일반적으로 메서드와 경로를 함께 고려한다.

```http
GET /products
POST /products
```

같은 주소라도 메서드에 따라 각각 상품 조회와 상품 등록이라는 서로 다른 동작을 수행할 수 있다.

**결론** 결국 책에서 서버에 요청을 보내고 응답을 받는 과정을 설명할 때는 평소에 Axios나 fetch를 통해 API를 호출하는 과정을 떠올리면서 이해하면 된다. 다만 HTTP 통신은 HTML, 이미지, 파일 요청까지 포함한다.

## 주소의 모양과 서버의 파일 구조

> [!question]
> `/image.png`라는 주소가 실제 서버의 파일 위치를 의미할까?

URL의 경로는 리소스에 접근하기 위한 ==논리적인 주소==다. 실제 서버 내부의 파일 구조와 일치할 필요는 없다.

```http
GET /image.png
GET /assets/cat.png
GET /photos/123
GET /api/users/1/profile-image
```

위 요청 모두 서버의 구현에 따라 동일한 이미지를 반환할 수 있다. 서버는 실제 파일을 읽어서 반환할 수도 있고, 데이터베이스에서 정보를 조회한 뒤 이미지를 찾아 반환할 수도 있다.

```http
HTTP/1.1 200 OK
Content-Type: image/png

[이미지 바이너리 데이터]
```

브라우저는 응답받은 데이터와 `Content-Type` 등의 정보를 바탕으로 이미지를 표시한다.

**결론** 주소가 어떤 형태로 생겼는지와 서버가 실제로 리소스를 어떻게 관리하는지는 ==별개의 문제==다.

## 아파트 단지로 보는 URL

```text
https://example.com/products/123?color=blue&sort=price#review
```

| 구성 요소 | 예시 | 의미 |
| --- | --- | --- |
| 스킴 | `https` | 어떤 방식으로 접근할 것인가 |
| 호스트 | `example.com` | 어느 서버로 접근할 것인가 |
| 포트 | `443` | 어느 포트로 연결할 것인가. 예시에서는 기본값이라 생략 |
| 경로 | `/products/123` | 어떤 리소스에 접근할 것인가 |
| 질의 문자열 | `color=blue&sort=price` | 어떤 조건이나 추가 정보를 전달할 것인가 |
| 프래그먼트 | `#review` | 리소스 내부의 어느 부분을 가리킬 것인가 |

서버를 하나의 아파트 단지라고 생각하면 이해하기 쉽다.

- 호스트는 어떤 아파트 단지인지 나타낸다.
- 경로는 몇 동 몇 호로 찾아갈지 나타낸다.
- 질의 문자열은 해당 주소에서 구체적으로 무엇을 원하는지 전달한다.

```http
GET /products?color=blue&sort=price
```

상품 목록을 조회하되 파란색 상품을 가격 기준으로 정렬해서 달라는 요청으로 해석할 수 있다. ([34쪽](https://vlmbuyd.github.io/http-study/#p34))

- `?`는 질의 문자열의 시작을 나타낸다.
- `=`는 일반적으로 키와 값을 구분한다.
- `&`는 여러 매개변수를 구분한다.

여기서 `&` 자체가 논리적인 AND 연산을 의미하지는 않는다. 각 매개변수를 어떻게 처리할지는 서버의 구현에 달려 있다.

## 프래그먼트는 서버에 가지 않는다

> [!question]
> 프래그먼트는 누가 처리할까?

```text
https://example.com/guide#install
```

1. 브라우저가 프래그먼트를 제외하고 서버에 `/guide`를 요청한다.
2. 서버가 해당 HTML 문서를 반환한다.
3. 브라우저가 기존 URL의 `#install`을 확인한다.
4. HTML 내부에서 `id="install"`인 요소를 찾아 해당 위치로 이동한다.

```html
<section id="install">
  설치 방법
</section>
```

프래그먼트는 처음부터 브라우저가 가지고 있으며, 서버에 HTTP 요청을 보낼 때 ((제외))된다. 서버는 문서를 제공하고, 브라우저는 문서 내부의 위치를 찾는다. ([35쪽](https://vlmbuyd.github.io/http-study/#p35))

## 마지막 슬래시 하나로 바뀌는 상대 경로

절대 URL은 리소스에 접근하는 데 필요한 주소 정보를 포함하고, 상대 URL은 기준 URL을 바탕으로 최종 주소를 결정한다. 기준 URL이 `https://example.com/docs/guide/` 라고 가정하자.

| 상대 경로 | 최종 경로 |
| --- | --- |
| `image.png` | `/docs/guide/image.png` |
| `./image.png` | `/docs/guide/image.png` |
| `../image.png` | `/docs/image.png` |
| `../../image.png` | `/image.png` |
| `/image.png` | `/image.png` |

- `./`는 현재 디렉터리를 기준으로 한다.
- `../`는 상위 디렉터리로 이동한다.
- `/`로 시작하면 해당 호스트의 루트부터 탐색한다.

특히 헷갈리기 쉬운 것이 마지막 슬래시다.

| 기준 URL | 상대 URL | 최종 경로 |
| --- | --- | --- |
| `example.com/docs/` | `image.png` | `/docs/image.png` |
| `example.com/docs` | `image.png` | `/image.png` |

마지막에 `/`가 있으면 `docs`까지 기준 디렉터리에 포함된다. `/`가 없으면 마지막 경로 요소인 `docs`가 교체된다.

이 역시 실제 서버의 폴더 구조와 관계없이 브라우저가 URL을 해석하는 규칙이다. ([38쪽](https://vlmbuyd.github.io/http-study/#p38))

## 검색어에 &가 들어 있으면

퍼센트 인코딩은 URL에서 한글이나 특별한 의미를 가진 문자를 데이터로 안전하게 표현하기 위해 사용한다. ([40쪽](https://vlmbuyd.github.io/http-study/#p40))

```js
encodeURIComponent("안녕")
// "%EC%95%88%EB%85%95"

encodeURIComponent("A&B")
// "A%26B"
```

예를 들어 검색어 자체가 `A&B`라면 `&`가 질의 매개변수의 구분자로 해석되지 않도록 인코딩해야 한다.

## 내 말로 정리하면

URL은 웹에서 리소스에 접근하기 위한 논리적인 주소다. React에서 사용하는 페이지 주소와 API 요청 주소 모두 URL에 해당한다.

## 출처

- 책: 『HTTP 완벽 가이드』 2장 [2.1절부터 2.4절까지](https://vlmbuyd.github.io/http-study/#u2), 27~43쪽
- 대화: Codex와 묻고 답한 내용과 복습한 내용을 함께 정리
