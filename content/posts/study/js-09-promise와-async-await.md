---
title: "콜백에서 Promise, async/await까지: 제어권으로 다시 읽기"
description: "콜백 지옥과 에러 처리의 한계에서 출발해, Promise의 상태 전이와 언래핑, await가 함수를 멈추고 다시 이어 가는 방식을 정리했습니다."
date: 2026-06-09T00:13:48Z
category: study
tags: ["javascript", "비동기"]
series: javascript
seriesOrder: 9
motif: braces
color: ochre
---
이벤트 루프 다음 주제로 비동기를 다루는 세 가지 방법을 공부했습니다. 각 방법을 따로 외우는 대신, "실행 시점을 누가 쥐고 있는가"라는 하나의 질문으로 이어서 읽어 보는 것이 목표였습니다.

## 1. 콜백만으로 비동기를 다루면 생기는 문제

유저를 조회하고, 그 유저의 주문 목록을 가져오고, 첫 주문의 상세를 가져오는 시나리오입니다.

```javascript
getUser(1, (user) => {
  getOrders(user, (orders) => {
    getOrderDetail(orders[0].orderId, (detail) => {
      console.log('최종 결과:', detail);
    });
  });
});
```

단계마다 에러가 날 수 있다면, 처음에는 블록마다 `try/catch`를 두르면 된다고 생각했습니다. 하지만 **`try/catch`는 비동기 콜백의 에러를 잡지 못합니다.**

1. `getUser`가 호출되고 `setTimeout`으로 브라우저에 타이머를 등록합니다.
2. `getUser`가 끝나고, `try/catch` 블록도 콜 스택에서 빠집니다.
3. 1초 뒤 브라우저가 콜백을 태스크 큐에 넣습니다.
4. 이벤트 루프가 콜백을 꺼내 비어 있는 콜 스택에 올립니다.
5. 콜백이 실행되는 이 순간 콜 스택에는 ==`try/catch`가 남아 있지 않습니다.==

콜백은 원래의 `try` 블록 안으로 돌아오는 것이 아니라 새 프레임으로 돌아옵니다. 그래서 콜백 시절의 현실적인 해법은 에러를 던지지 않고 콜백의 첫 번째 인자로 넘기는 Node.js의 error-first 컨벤션이었습니다.

```javascript
getUser(1, (err, user) => {
  if (err) return console.error(err.message);
  getOrders(user, (err, orders) => {
    if (err) return console.error(err.message);
    getOrderDetail(orders[0].orderId, (err, detail) => {
      if (err) return console.error(err.message);
      console.log('최종 결과:', detail);
    });
  });
});
```

중첩은 그대로이고, 단계마다 `if`로 에러를 직접 확인해야 합니다. 하나라도 빠뜨리면 에러가 조용히 사라집니다.

## 2. Promise

`Promise`는 비동기 작업이 미래에 맞이할 완료나 실패, 그리고 그 결과 값을 담는 객체입니다. 상태는 세 가지입니다.

- `pending`: 아직 결과가 없음
- `fulfilled`: 성공, `resolve(값)`이 호출됨
- `rejected`: 실패, `reject(에러)`가 호출됨

### `.then()`이 하는 일은 두 가지뿐입니다

```javascript
const promiseA = getUser(1);
const promiseB = promiseA.then((user) => {
  console.log(user.name);
  return '완료';
});
```

`.then()`이 호출되는 순간에는 콜백을 `promiseA`에 **등록**하고, 새 `promiseB`를 만들어 **즉시 반환**합니다. 콜백은 아직 실행되지 않습니다. 1초 뒤 `promiseA`가 `fulfilled`가 되면 등록된 콜백이 실행되고, 그 반환값으로 `promiseB`가 `fulfilled`가 됩니다.

- 동기 단계: Promise 생성, `.then()` 콜백 등록, 새 Promise 반환
- 비동기 단계: 작업 완료, resolve, 등록된 콜백 실행, 다음 Promise resolve

### Promise는 throw를 가로채 reject로 바꿉니다

`.then()` 안에서 `throw`가 일어나면, Promise는 그 에러를 콜 스택 위로 던지지 않고 **현재 `.then()`이 반환한 Promise를 `rejected`로 만듭니다.** 에러를 값처럼 Promise에 담아 다음 단계로 넘기는 것입니다. error-first 컨벤션과 같은 아이디어를 Promise가 ((캡슐화))한 셈입니다.

### 상태 전이 규칙

```javascript
Promise.reject(new Error('A'))
  .then((v) => console.log('1번:', v))  // 건너뜀
  .then((v) => console.log('2번:', v))  // 건너뜀
  .catch((e) => {
    console.log('3번 잡힘:', e.message); // 실행
    return '복구된 값';                  // fulfilled로 돌아옴
  })
  .then((v) => console.log('4번:', v))  // "4번: 복구된 값"
  .catch((e) => console.log('5번:', e.message)); // 건너뜀
```

처음에는 `rejected`가 들어오면 `.then`이 "onRejected를 실행하고 넘긴다"고 적었는데, 고쳐 보니 `.then(콜백)`처럼 인자가 하나면 onRejected 자리는 비어 있고 그냥 건너뜁니다.

1. 상태와 핸들러가 맞으면 실행하고, 아니면 건너뜁니다. (`fulfilled`와 onFulfilled, `rejected`와 onRejected)
2. 핸들러가 끝나는 방식이 다음 상태를 정합니다. 값을 반환하면 `fulfilled`, 던지면 `rejected`입니다.
3. `.catch(fn)`은 onRejected만 등록한 `.then(undefined, fn)`의 줄임입니다.

### 언래핑 덕분에 평평하게 이어집니다

콜백이 Promise를 반환하면, 그 Promise가 끝날 때까지 기다렸다가 **풀린 값**을 다음 단계에 넘깁니다.

```javascript
getUser(1)
  .then((user) => getOrders(user))
  .then((orders) => getOrderDetail(orders[0].orderId))
  .then((detail) => console.log(detail));
```

언래핑이 없다면 Promise를 받을 때마다 다시 `.then`으로 풀어야 하니 콜백 지옥이 돌아옵니다.

## 3. async/await

> `await`는 Promise가 끝날 때까지 그 async 함수의 실행을 일시 정지하고, 호출한 쪽에 제어권을 돌려줍니다. Promise가 resolve되면 값을 꺼내 함수를 다시 이어 갑니다.

멈추는 것은 그 함수뿐이고, 자바스크립트 전체가 멈추지는 않습니다.

```javascript
console.log('1. 시작');

async function run() {
  console.log('2. async 함수 진입');
  const result = await new Promise((resolve) => setTimeout(() => resolve('값'), 1000));
  console.log('4. await 이후, result:', result);
}

run();
console.log('3. run() 호출 직후');
```

1. `run`이 콜 스택에 오르고 "2"를 찍습니다. Promise를 만들고 타이머를 등록합니다.
2. `await`를 만나면 함수 상태를 저장하고, `run`이 자신의 Promise를 반환하며 콜 스택에서 빠집니다.
3. 호출한 쪽의 다음 줄 "3"이 실행됩니다.
4. 1초 뒤 타이머 콜백이 `resolve('값')`을 부르면, `run`의 나머지가 마이크로태스크 큐에 등록됩니다.
5. 콜 스택이 비면 `run`이 **새 프레임으로** 다시 올라가 "4"를 찍습니다.

### try/catch가 다시 작동하는 이유

`await`에서 함수가 빠지기 전에 엔진은 다시 시작할 위치뿐 아니라 ==어느 `try` 블록 안에 있었는지까지== 기억해 둡니다. 나중에 함수가 새 프레임으로 이어질 때 그 맥락을 복원하므로, reject된 Promise가 `catch`로 들어옵니다. 콜백 시절과 달리 `try/catch`가 비동기의 경계를 넘어 작동합니다.

## 4. 제어권으로 다시 읽기

- **실행 제어권**: 지금 이 순간 어떤 코드가 실행되는가. 콜 스택 맨 위의 함수가 가집니다.
- **호출 제어권**: 어떤 코드가 언제 실행될지를 누가 정하는가. 내가 직접 부르면 내가, 넘기면서 "알맞을 때 불러 줘"라고 하면 위임한 것입니다.

| | 제어권 | 좋아진 점 | 남은 한계 |
| --- | --- | --- | --- |
| 콜백 | 외부에 **위임**합니다 (제어의 역전) | 함수를 넘기기만 하면 되는 가장 단순한 방법입니다 | 호출 횟수와 시점을 보장받지 못하고, 에러를 잡을 수 없고, 중첩됩니다 |
| Promise | 결과를 **객체로 회수**합니다 | 결과를 값처럼 다루고, 체이닝으로 평평해지고, 에러가 `.catch`로 모입니다 | 다음 행동을 여전히 콜백으로 등록해야 하고, 조건문과 반복문이 섞이면 복잡해집니다 |
| async/await | **명시적으로 양도하고 회수**합니다 | 동기 코드와 같은 제어 구조를 쓰고, 비동기 경계가 `await`로 드러납니다 | 순서대로 쓰기 쉬운 만큼 병렬로 돌려도 될 작업까지 하나씩 기다리기 쉽고, `async`가 호출한 쪽으로 번져 나갑니다 |

콜백처럼 바깥에 던지고 끝나는 것도, Promise처럼 객체를 거쳐 우회하는 것도 아니라, 코드에서 직접 "여기서 멈춰"와 "이제 이어 가"를 말하는 것이 async/await입니다.
