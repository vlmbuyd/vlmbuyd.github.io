---
title: "try/catch는 왜 비동기 에러를 못 잡을까"
description: "fetch를 try/catch와 .catch()로 두 겹 감쌌는데, 바깥 catch 블록은 한 번도 실행되지 않았다. 콜 스택과 이벤트 루프로 그 이유를 따라갔다."
date: 2026-06-04T12:00:00Z
category: study
tags: ["react", "에러 처리", "비동기"]
series: react-async
seriesOrder: 1
keyword: try/catch가 못잡는 에러 분석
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

## 콘솔이 찍히는 순서부터

먼저 Promise 앞뒤에 로그를 찍어 봤다.

```javascript
console.log('A');
fetchUser().then(() => console.log('B'));
console.log('C');
```

A, C, B 순으로 찍힌다. `fetchUser`를 실행한 다음, 이 함수는 비동기이므로 그다음 동작을 동기적으로 먼저 실행한다. fetch가 끝나야 그제서야 `then`부터 실행된다.

정리하면 Promise에 체이닝된 `then`은 먼저 동기적으로 실행되면서 콜백만 예약하고, 그 안의 코드는 비동기적으로 실행된다.

## try 블록은 먼저 끝난다

`fetchUser`와 여기에 체이닝된 코드가 동기적으로 실행된 뒤에는 아직 에러가 뜨지 않은 상황이다. `fetchUser`가 데이터를 아직 못 받아왔기 때문이다. 그 사이 try/catch 블록은 끝나서 콜 스택에서 pop된다.

데이터를 받아온 뒤에 에러가 뜨면, 그 에러는 체이닝되어 있는 `.catch()`의 핸들러가 잡는다. 화면에 "유저 에러"가 뜬 것도 그래서다. `.catch()` 콜백 안의 핸들러가 처리해 줬고, 에러를 잡았으니 uncaught error도 뜨지 않는다.

결론적으로 바깥의 `catch (e) {}` 블록은 실행될 일이 없다. ==catch 블록은 사실상 죽은 코드다.== Promise의 에러는 try/catch 블록이 콜 스택에서 pop된 뒤에 `.catch()` 체인이 잡기 때문이다.

## 두 catch는 묶여 있는 곳이 다르다

try/catch는 메인 스레드의 콜 스택에 묶여 있다. 그래서 try 블록이 에러를 던지지 않고 끝나면 catch 블록도 함께 끝나 버린다.

반면 try 블록 안에서 단 `.catch()`는 이벤트 루프에 묶여 있어서 콜백으로 언제든 호출될 수 있다. try/catch 블록이 언제 끝났는지와 상관없이, 호출한 fetch의 결과에 따라 호출된다.

이 부분은 Promise와 `then`, `catch`가 어떻게 동작하는지 알고 있어야 이해할 수 있는 내용이었다.

## 그럼 .catch()는 다 잡아 줄까

처음에는 이렇게 적었다.

- try/catch는 동기 에러는 잡지만, 비동기 에러는 못 잡는다.
- `.catch()`는 동기 에러와 비동기 에러를 모두 잡을 수 있다.

두 번째 줄은 틀렸다. 렌더 도중 `user.profile!.address.city`처럼 값에 접근하다 터지는 에러는 Promise 체인 바깥에서 난다. 그래서 고쳐 적었다. `.catch()`는 ==Promise 체인 안에서 일어난 에러만== 잡고, 그 밖의 에러는 잡지 못한다.

둘을 한 묶음으로 부르면 안 되고, 서로 다른 채널로 떼어서 봐야 했다.

## 한 줄로 정리하면

API 호출에 단 `.catch()` 체인과 try/catch 구문의 catch 블록은 ((다른 메커니즘))으로 실행된다. 이 때문에 에러가 제대로 잡히지 않는 구간이 생길 수 있다.
