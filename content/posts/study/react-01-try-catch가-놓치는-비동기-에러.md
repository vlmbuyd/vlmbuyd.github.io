---
title: "try/catch는 왜 비동기 에러를 못 잡을까"
description: "fetch를 try/catch와 .catch()로 두 겹 감쌌는데, 바깥 catch 블록은 한 번도 실행되지 않았다. 콜 스택과 이벤트 루프로 그 이유를 따라갔다."
date: 2026-06-04T12:00:00Z
category: study
tags: ["react", "에러 처리", "비동기"]
series: react-async
seriesOrder: 1
keywords: ["콜 스택", "마이크로태스크", "에러 채널"]
motif: react
color: rose
---
실습 화면의 첫 버전(v0)은 익숙한 방식대로 짰다. 유저 정보를 가져오는 코드를 try/catch로 감싸고, Promise에도 `.catch()`를 달았다.

```tsx
try {
  fetchUser().then(setUser).catch(setUserError);
} catch (e) {
  setUserError(e as Error);
}
```

서버 에러가 나도록 두고 돌려 보니 화면에는 "유저 에러"가 떴다. 그렇다면 두 catch 중 누가 잡은 걸까?

> [!question]
> 같은 fetch를 두 겹으로 감쌌는데, 바깥 catch 블록은 한 번이라도 실행될까?

## 이 실습을 시작한 이유

지금까지 에러 처리는 "ErrorBoundary로 감싸면 됨", 로딩은 "isLoading 분기" 정도로 패턴만 외워 써왔다.

그런데 막상 왜 try/catch로는 부족했는지, 왜 ErrorBoundary는 아직도 class 컴포넌트여야 하는지, Suspense의 fallback이 어떤 메커니즘으로 뜨는지 잘 모르거나 흐릿하게 알고 있었다. 그래서 각 도구의 등장 배경을 알고 근거 있게 사용하고 싶었다.

React에서 에러와 로딩, 두 가지 상태(비정상, 대기 상태)를 어떻게 다뤄 왔는지 그 진화 과정을 따라간다. try/catch의 한계, ErrorBoundary, Suspense(throw-promise), Suspensive 추상화가 각각 어떤 문제를 풀려고 나왔고, 왜 그렇게 설계되었는가에 근거 있게 답하는 것이 목표였다.

> [!question]
> 처음에 세운 핵심 질문은 세 개였다.
> 1. 왜 `try/catch`만으로는 React 에러를 다룰 수 없고, ErrorBoundary는 정확히 어떤 메커니즘으로 그 틈을 메우는가? (그리고 왜 아직 class인가)
> 2. Suspensive는 React가 ErrorBoundary, Suspense 위에 무엇을 더했는가?
> 3. React는 에러 핸들링을 왜 "선언적"으로 관리하려고 노력하는가? 이로 인한 트레이드오프는 없는가?

## 실습 환경과 시나리오

Vite, React, TypeScript로 실습용 화면을 만들고 MSW로 API 응답을 흉내 냈다. 화면 위쪽 탭에서 v0, v1, v2, v3 단계를 오가며 같은 유저 프로필 화면을 단계마다 다시 짠 코드로 볼 수 있게 했다. 첫 단계 v0의 이름은 "try/catch 지옥"이다. 상태가 6개이고 분기가 가득하며, 렌더 에러는 흰 화면으로 끝난다.

| 무엇을 잡나 | v0 |
| --- | --- |
| 렌더 에러 | 못 잡음 |
| 비동기 에러 | 일부만 잡음 |
| 이벤트 에러 | 못 잡음 |
| 로딩 선언화 | 없음 |

v0에는 에러를 일부러 심어 둔 시나리오가 세 개 있다.

- 시나리오 1: 서버 에러. 주소에 `?fail=true`를 붙이면 유저 API가 실패한다.
- 시나리오 2: 렌더 중 에러. `?profileNull=true`를 붙이면 `profile`이 `null`로 와서 `user.profile!.address.city`에서 터진다.
- 시나리오 3: 이벤트 핸들러 에러. 버튼을 누르면 핸들러가 에러를 던진다.

이 글은 시나리오 1을 다룬다. 실제 `UserProfileV0.tsx`의 첫 번째 `useEffect`는 이렇게 생겼다.

```tsx
try {
  fetchUser()
    .then(setUser)
    .catch(setUserError)        // 의심의 출발점
    .finally(() => setIsLoadingUser(false));
} catch (e) {
  setUserError(e as Error);     // "중복 아니냐"고 의심했던 곳
}
```

출발점은 "try 안에 왜 체이닝 형태의 `.catch`를 두지? `catch (e) {}`랑 중복 아닌가?"라는 의심이었다. 직접 실험해 보며 결국 "중복이 아니라 다른 채널"이라는 결론까지 갔다.

## 콘솔이 찍히는 순서부터

> [!question]
> `fetchUser().then().catch().finally()` 이 한 줄은 fetch가 끝날 때까지 기다렸다 넘어갈까, 시작만 시키고 즉시 다음 줄로 빠질까?

먼저 Promise 앞뒤에 로그를 찍어 봤다.

```javascript
console.log('A');
fetchUser().then(() => console.log('B'));
console.log('C');
```

A, C, B 순으로 찍힌다. `fetchUser`를 실행한 다음, 이 함수는 비동기이므로 그다음 동작을 동기적으로 먼저 실행한다. fetch가 끝나야 그제서야 `then`부터 실행된다.

정리하면 Promise에 체이닝된 `then`은 먼저 동기적으로 실행되면서 콜백만 예약하고, 그 안의 코드는 비동기적으로 실행된다.

며칠 뒤 기억이 흐릿해진 상태에서, React 없이 순수 자바스크립트 콘솔 예제로 같은 내용을 다시 내 말로 설명해 봤다.

```javascript
console.log('A: 시작');
Promise.resolve().then(() => console.log('B: then 안 콜백'));
console.log('C: then 다음 줄');
// A → C → B
```

Promise의 체이닝된 then은 먼저 동기적으로 실행된 후 콜백만 예약하고, 내부 코드는 비동기적으로 실행하므로 A, C, B 순으로 찍힌다.

> [!warning]
> "then이 동기적으로 실행된다"고만 쓰면 헷갈린다. ==then 호출은 동기, then에 넘긴 콜백은 마이크로태스크==로 둘을 나눠야 정확하다. `.then()`은 호출되는 순간 콜백을 등록하고 새 Promise를 반환하며 바로 끝난다. 등록된 콜백 본문만 나중에, 지금 실행 중인 동기 코드가 콜 스택을 다 비운 직후 마이크로태스크 큐에서 실행된다.

> [!note]
> 여기에 `setTimeout(() => ..., 0)`(매크로태스크)을 섞으면 then 콜백이 먼저 찍힌다. 이벤트 루프는 콜 스택이 비면 마이크로태스크 큐를 먼저 모두 비우고 나서 매크로태스크를 하나 꺼내기 때문이다.

## try 블록은 먼저 끝난다

`fetchUser`와 여기에 체이닝된 코드가 동기적으로 실행된 뒤에는 아직 에러가 뜨지 않은 상황이다. `fetchUser`가 데이터를 아직 못 받아왔기 때문이다. 그 사이 try/catch 블록은 끝나서 콜 스택에서 pop된다.

데이터를 받아온 뒤에 에러가 뜨면, 그 에러는 체이닝되어 있는 `.catch()`의 핸들러가 잡는다. 화면에 "유저 에러"가 뜬 것도 그래서다. `.catch()` 콜백 안의 핸들러가 처리해 줬고, 에러를 잡았으니 uncaught error도 뜨지 않는다.

결론적으로 바깥의 `catch (e) {}` 블록은 실행될 일이 없다. ==catch 블록은 사실상 죽은 코드다.== Promise의 에러는 try/catch 블록이 콜 스택에서 pop된 뒤에 `.catch()` 체인이 잡기 때문이다.

```sketch
{
  "kind": "flow",
  "caption": "try 블록은 fetch를 시작만 시키고 먼저 끝나고, 거부는 그 뒤에 도착해 .catch 콜백이 받는다.",
  "direction": "column",
  "steps": [
    { "id": "run", "label": "try 블록 실행", "sub": "fetch 시작, 콜백 예약" },
    { "id": "pop", "label": "try 블록 종료", "sub": "콜 스택에서 pop", "note": "바깥 catch도 함께 사라짐" },
    { "id": "reject", "label": "응답 도착", "sub": "Promise 거부" },
    { "id": "cb", "label": ".catch 콜백", "sub": "마이크로태스크에서 실행" }
  ],
  "highlight": "pop"
}
```

## .catch를 지우면 바깥 catch가 넘겨받을까

> [!question]
> `.catch(setUserError)`를 지우고 바깥 `catch (e)`만 남긴 뒤 `?fail=true`로 실패시키면, 바깥 catch가 일을 넘겨받아 에러를 잡을까?

30줄의 `.catch(setUserError)`를 지우고 실패시켜 봤다. 화면의 라이브 데모는 텅 비었고, 콘솔에만 "유저를 불러오지 못했어요"가 Unhandled Promise Rejection으로 찍혔다.

`fetchUser` API 호출이 비동기이므로 체이닝 다음 코드 블록으로 이동한다. 그 상태에서는 에러가 뜨지 않으므로 catch 블록도 그냥 지나간다. 결론적으로 에러가 뜨더라도 이는 비동기적으로 throw하므로, try/catch의 그 어떤 구문도 이 에러를 잡지 못한다.

콘솔 예제로도 확인했다.

```javascript
try {
  Promise.resolve().then(() => { throw new Error('비동기 throw'); });
} catch (e) {
  console.log('잡음:', e.message);   // 찍히지 않는다
}
console.log('try 블록은 이미 끝났음');
```

`Promise.then()`이 동기 동작 뒤에 비동기 동작으로 이어지기 때문에, 비동기 동작에서 에러가 날 때는 콜 스택에 이미 에러를 잡아 줄 try/catch 문이 남아 있지 않다.

> [!note]
> 바깥 `catch`는 A에서 C까지, 즉 동기로 흐르는 구간 동안만 지키는 안전망이다. 콜백은 완전히 새로운 콜 스택(마이크로태스크)에서 실행되고, 그 새 스택에는 try/catch가 없으니 잡을 곳이 없어 Unhandled Rejection으로 샌다.

> [!warning]
> 한동안 "비동기 에러도 `.catch`로 잡긴 했지만, 결국 위에 try/catch가 없어서 uncaught error가 뜬 것 아닌가?"라고 헷갈렸다. 두 경우를 나눠야 한다. `.catch`가 **있으면** 거부는 깨끗이 잡힌다. `.catch` 콜백이 실행됐다는 것 자체가 그 거부에 처리할 핸들러가 있었다는 뜻이고, 그래서 화면에 "유저 에러"가 뜨고 uncaught도 아니다. `.catch`가 **없으면** 위의 예제처럼 샌다.

## 두 catch는 묶여 있는 곳이 다르다

try/catch는 메인 스레드의 콜 스택에 묶여 있다. 그래서 try 블록이 에러를 던지지 않고 끝나면 catch 블록도 함께 끝나 버린다.

반면 try 블록 안에서 단 `.catch()`는 이벤트 루프에 묶여 있어서 콜백으로 언제든 호출될 수 있다. try/catch 블록이 언제 끝났는지와 상관없이, 호출한 fetch의 결과에 따라 호출된다.

```javascript
try {
  Promise.reject(new Error('reject 발생!'))
    .catch((e) => console.log('.catch 채널이 잡음:', e.message));  // 이것만 찍힌다
} catch (e) {
  console.log('try/catch 채널이 잡음:', e.message);  // 찍히지 않는다
}
```

`.catch`는 Promise 객체에 등록된 콜백이라 이벤트 루프가 호출하고, 바깥 `catch`는 콜 스택의 동기 채널이다. 처음의 "중복 아니냐"는 의심이 "아예 다른 메커니즘"으로 뒤집혔다.

> [!warning]
> 바깥 try/catch가 완전히 죽은 것은 아니다. try 블록을 실행하는 동안 **동기적으로** 던져지는 에러는 여전히 잡는다. 여기서는 try 안에서 하는 일이 "Promise 만들기와 `.catch` 등록"뿐이라 동기 에러가 나지 않으므로, 이 거부에 한해서만 죽은 코드다.

이 부분은 Promise와 `then`, `catch`가 어떻게 동작하는지 알고 있어야 이해할 수 있는 내용이었다.

> [!note]
> 한 칸 더 내려가면 Promise, then, catch API 자체보다 그 밑에 깔린 콜 스택과 이벤트 루프(마이크로태스크 큐) 모델을 알아야 풀리는 내용이다. Promise는 그 위에 얹힌 도구다.

## 그럼 .catch()는 다 잡아 줄까

처음에는 이렇게 적었다.

- try/catch는 동기 에러는 잡지만, 비동기 에러는 못 잡는다.
- `.catch()`는 동기 에러와 비동기 에러를 모두 잡을 수 있다.

두 번째 줄은 틀렸다. 렌더 도중 `user.profile!.address.city`처럼 값에 접근하다 터지는 에러는 Promise 체인 바깥에서 난다. 그래서 고쳐 적었다. `.catch()`는 ==Promise 체인 안에서 일어난 에러만== 잡고, 그 밖의 에러는 잡지 못한다.

둘을 한 묶음으로 부르면 안 되고, 서로 다른 채널로 떼어서 봐야 했다.

> [!tip]
> try/catch(동기 문장)는 콜 스택에 살아 있는 동안의 동기 throw만 잡는다. `.catch`(Promise 체인)는 자기 체인 안에서 일어난 거부만 잡고, 체인 밖에서 던져진 에러는 못 잡는다.

## 한 줄로 정리하면

API 호출에 단 `.catch()` 체인과 try/catch 구문의 catch 블록은 ((다른 메커니즘))으로 실행된다. 이 때문에 에러가 제대로 잡히지 않는 구간이 생길 수 있다.

## 다음으로 넘긴 질문

시나리오 1의 비동기 fetch 에러는 v0에서도 `.catch`로 잘 처리됐다. 그렇다면 v0는 멀쩡한 걸까?

> [!question]
> 시나리오 2에서 `?profileNull=true`로 렌더 중에 터지는 `user.profile!.address.city` 에러는 어디서 잡힐까? 시나리오 3에서 버튼 클릭 핸들러가 던지는 에러는?
