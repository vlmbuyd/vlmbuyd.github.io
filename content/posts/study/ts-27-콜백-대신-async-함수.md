---
title: "비동기 코드에는 콜백 대신 async 함수 쓰기"
description: "이펙티브 타입스크립트 아이템 27. 콜백보다 Promise, Promise보다 async/await를 고르는 이유를 짧게 정리했습니다."
date: 2026-09-26T03:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "비동기"]
series: typescript
seriesOrder: 27
motif: ts
color: blue
---
## 콜백보다 Promise

콜백보다 Promise나 async/await를 써야 하는 이유는 두 가지입니다.

- 코드를 더 쉽게 작성할 수 있습니다.
- ((타입 추론))이 더 쉬워집니다.

```ts
// 콜백: 결과 타입을 콜백의 매개변수로 따로 적어야 합니다
function fetchUser(id: string, cb: (err: Error | null, user?: User) => void) {}

// Promise: 반환 타입 하나로 결과가 드러납니다
function fetchUser(id: string): Promise<User> {}
```

## Promise보다 async/await

- 일반적으로 더 간결하고 직관적인 코드가 됩니다.
- ==async 함수는 항상 Promise를 반환하도록 강제됩니다.==

콜백이나 Promise를 직접 다루면 한 함수 안에서 동기로 끝나는 경로와 비동기로 끝나는 경로가 섞일 수 있습니다.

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

호출하는 쪽에서는 콜백이 언제 불릴지 예측할 수 없습니다. 같은 함수를 async로 바꾸면 캐시에 있든 없든 반환값은 항상 `Promise<string>`이고, ==결과는 늘 비동기로 도착==합니다.

```ts
async function getUrl(url: string) {
  if (url in cache) return cache[url];
  const text = await fetch(url).then((r) => r.text());
  cache[url] = text;
  return text;
}
```

타입이 동작의 일관성까지 지켜 주는 셈이라, 비동기 코드는 async 함수로 쓰는 편이 안전합니다.
