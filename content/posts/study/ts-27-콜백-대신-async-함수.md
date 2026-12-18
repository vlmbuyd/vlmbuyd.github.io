---
title: "비동기 코드에는 콜백 대신 async 함수 쓰기"
description: "이펙티브 타입스크립트 아이템 27"
date: 2026-09-26T03:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "비동기"]
series: typescript
seriesOrder: 27
motif: ts
color: blue
---
## 책 내용 정리

- 콜백보다 `Promise`가 조합하기 쉽고, 타입 정보도 콜백을 거치지 않고 자연스럽게 흐른다.
- `Promise.all`, `Promise.race` 같은 도구로 여러 비동기 작업의 흐름을 표현할 수 있다.
- 새 코드에서는 `Promise`를 직접 만들기보다 `async`와 `await`를 쓴다. 코드가 간결해지고 오류는 `try/catch`로 이어서 처리한다.
- `async` 함수는 항상 `Promise`를 반환한다. 어떤 때는 바로, 어떤 때는 나중에 콜백을 부르는 반쯤 동기인 코드를 피할 수 있다.

<!-- /책 내용 정리 -->

## 콜백보다 Promise

같은 `fetchUser`를 콜백과 `Promise`로 각각 작성해 보자.

- 콜백을 쓰려면 에러가 났을 때와 사용자를 받아 왔을 때를 매개변수에 같이 표현해야 한다.
- `Promise<User>`라고 적으면 성공했을 때 어떤 값이 오는지 바로 보인다. 코드도 짧고 ((타입 추론))도 쉽다.

```ts
// 콜백의 매개변수에 결과 타입을 적는다.
function fetchUser(id: string, cb: (err: Error | null, user?: User) => void) {}

// Promise의 타입 인자로 결과 타입을 적는다.
function fetchUser(id: string): Promise<User> {}
```

## Promise보다 async/await

- `then`을 여러 번 이어 쓸 때보다 실행 순서를 따라가기 쉽다.
- ==async 함수는 항상 Promise를 반환한다.==

두 번째가 특히 중요하다. 캐시에서 값을 꺼내는 경우를 보자.

```ts
const cache: Record<string, string> = {};

function getUrl(url: string, cb: (text: string) => void) {
  if (url in cache) {
    cb(cache[url]); // 동기로 바로 호출
  } else {
    fetch(url).then((r) => r.text()).then((text) => {
      cache[url] = text;
      cb(text); // 나중에 비동기로 호출
    });
  }
}
```

캐시에 값이 있으면 `getUrl`이 끝나기도 전에 `cb`가 불린다. 없으면 `fetch`로 응답을 받고 본문을 읽은 다음에야 불린다. 호출하는 쪽에서는 캐시에 뭐가 들어 있는지 알아야 실행 순서를 예측할 수 있다.

같은 함수를 `async`로 바꿔 보자.

```ts
async function getUrl(url: string) {
  if (url in cache) return cache[url];
  const text = await fetch(url).then((r) => r.text());
  cache[url] = text;
  return text;
}
```

캐시에 값이 있으면 `return cache[url]`로 바로 문자열을 돌려줬는데도 `getUrl`의 반환 타입은 `Promise<string>`이다. 캐시에 값이 있든 없든 호출한 쪽에서는 ==항상 비동기로 결과를 받는다.==
