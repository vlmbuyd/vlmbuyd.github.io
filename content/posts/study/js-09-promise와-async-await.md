---
title: "콜백에서 Promise, async/await까지: 제어권으로 다시 읽기"
description: "콜백 지옥과 에러 처리의 한계부터 Promise의 상태 전이와 언래핑, await가 함수를 멈추고 다시 이어 가는 방식까지 정리했다."
date: 2026-06-09T00:13:48Z
category: study
tags: ["javascript", "비동기"]
series: javascript
seriesOrder: 9
motif: braces
color: ochre
---
## 책 내용 정리

- 콜백만으로 비동기를 다루면 중첩이 깊어지고, 콜백을 호출한 쪽에서 에러를 잡을 수 없다.
- 프로미스는 비동기 작업의 상태와 결과를 관리하는 객체다. 대기에서 성공이나 실패로 한 번 정해지면 다시 바뀌지 않는다.
- `then`, `catch`, `finally`는 언제나 프로미스를 반환하므로 체이닝으로 흐름을 이어 쓸 수 있다.
- `async` 함수는 언제나 프로미스를 반환하고, `await`는 프로미스가 정해질 때까지 함수 실행을 멈췄다가 결과를 돌려준다. 에러는 `try/catch`로 잡는다.

<!-- /책 내용 정리 -->

이벤트 루프를 공부하고 나니 콜백, Promise, async/await를 한 가지 질문으로 이어서 읽어 보고 싶었다.

> [!question]
> 셋 다 비동기를 다루는데 각각 실행 시점을 누가 정하는 걸까?

## 1. 콜백만으로 비동기를 다루면 생기는 문제

유저를 조회하고 그 유저의 주문 목록을 가져온 다음 첫 주문의 상세를 가져오는 코드다.

```javascript
getUser(1, (user) => {
  getOrders(user, (orders) => {
    getOrderDetail(orders[0].orderId, (detail) => {
      console.log('최종 결과:', detail);
    });
  });
});
```

단계마다 에러가 날 수 있으니 처음엔 블록마다 `try/catch`를 두르면 된다고 생각했다. 그런데 **바깥의 `try/catch`는 비동기 콜백에서 난 에러를 잡지 못한다.**

1. `getUser`를 호출하면 `setTimeout`으로 브라우저에 타이머를 등록한다.
2. `getUser`가 끝나고 바깥의 `try/catch` 블록도 실행을 마친다.
3. 1초 뒤 브라우저가 콜백을 실행할 작업을 태스크 큐에 넣는다.
4. 이벤트 루프가 그 작업을 꺼내면 콜백이 비어 있는 콜 스택에 올라간다.
5. 정작 콜백이 실행되는 이 순간에는 콜 스택에 ==`try/catch`가 남아 있지 않다.==

콜백은 새 프레임에서 실행된다. 그때는 이미 원래의 `try` 블록을 빠져나온 뒤다. 그래서 Node.js에서는 에러를 던지는 대신 콜백의 첫 번째 인자로 넘겼다. 이게 error-first 컨벤션이다.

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

그래도 중첩은 그대로다. 단계마다 `if`로 에러를 직접 확인해야 하고 하나라도 빠뜨리면 에러가 났는지조차 모른 채 넘어간다.

## 2. Promise

`Promise`는 비동기 작업이 끝나면 성공했는지 실패했는지와 그 결과를 담아 두는 객체다. 상태는 세 가지로 나뉜다.

- `pending`: 아직 결과가 없음
- `fulfilled`: 성공, `resolve(값)`이 호출됨
- `rejected`: 실패, `reject(에러)`가 호출됨

### `.then()`을 호출한 순간에는 무슨 일이 일어날까?

```javascript
const promiseA = getUser(1);
const promiseB = promiseA.then((user) => {
  console.log(user.name);
  return '완료';
});
```

`.then()`을 호출한 순간에는 `promiseA`에 콜백을 **등록**하고 새 `promiseB`를 만들어 **즉시 반환**한다. 아직 콜백은 실행되지 않았다. 1초 뒤 `promiseA`가 `fulfilled`가 되면 등록한 콜백이 실행되고 그 반환값으로 `promiseB`가 `fulfilled`가 된다.

- 동기 단계: Promise 생성, `.then()` 콜백 등록, 새 Promise 반환
- 비동기 단계: 작업 완료, resolve, 등록된 콜백 실행, 다음 Promise resolve

### Promise는 throw를 가로채 reject로 바꾼다

`.then()`의 콜백에서 `throw`를 하면 에러가 콜 스택 위로 올라가는 대신 **현재 `.then()`이 반환한 Promise가 `rejected`가 된다.** 에러를 값처럼 다음 단계로 넘긴다는 error-first 컨벤션의 아이디어를 Promise가 ((캡슐화))했다.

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

처음에는 `rejected`가 들어오면 `.then`이 "onRejected를 실행하고 넘긴다"고 적었다. 그런데 `.then(콜백)`처럼 인자가 하나면 onRejected 자리는 비어 있으니 그냥 건너뛴다.

1. 상태와 핸들러가 맞으면 실행하고 아니면 건너뛴다. `fulfilled`에는 onFulfilled, `rejected`에는 onRejected가 대응한다.
2. 핸들러가 어떻게 끝나느냐에 따라 다음 상태가 정해진다. 일반 값을 반환하면 `fulfilled`, 에러를 던지면 `rejected`가 된다.
3. `.catch(fn)`은 onRejected만 등록한 `.then(undefined, fn)`을 줄여 쓴 것이다.

### Promise를 반환해도 중첩되지 않는 이유

콜백이 Promise를 반환하면 그 Promise가 끝날 때까지 기다렸다가 **풀린 값**을 다음 단계에 넘긴다.

```javascript
getUser(1)
  .then((user) => getOrders(user))
  .then((orders) => getOrderDetail(orders[0].orderId))
  .then((detail) => console.log(detail));
```

이렇게 언래핑해 주지 않으면 Promise를 받을 때마다 다시 `.then`으로 풀어야 한다. 그럼 또 콜백 지옥이다.

## 3. async/await

> `await`는 Promise가 끝날 때까지 그 async 함수의 실행을 잠시 멈추고 호출한 쪽에 제어권을 돌려준다. Promise가 resolve되면 값을 꺼내 함수를 다시 이어 간다.

자바스크립트 전체가 계속 실행되는 동안 해당 함수만 멈춘다.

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

1. `run`이 콜 스택에 올라가 "2"를 찍고 Promise를 만들어 타이머를 등록한다.
2. `await`를 만나면 함수 상태를 저장하고 `run`은 자신의 Promise를 반환하면서 콜 스택에서 빠진다.
3. 호출한 쪽의 다음 줄에서 "3"이 찍힌다.
4. 1초 뒤 타이머 콜백이 `resolve('값')`을 부르면 `run`의 나머지 부분을 실행할 작업이 마이크로태스크 큐에 들어간다.
5. 콜 스택이 비면 `run`이 **새 프레임으로** 다시 올라가 "4"를 찍는다.

### try/catch가 다시 작동하는 이유

`await`에서 함수가 멈출 때 엔진은 다시 시작할 위치와 함께 ==어느 `try` 블록 안에 있었는지까지== 기억해 둔다. 나중에 새 프레임에서 함수를 이어 갈 때 그 맥락을 복원하니 Promise가 reject되면 `catch`에서 에러를 잡을 수 있다. 비동기 콜백에서는 안 되던 `try/catch`가 여기서는 비동기의 경계를 넘어 작동하는 이유다.

## 4. 제어권으로 다시 읽기

- 지금 어떤 코드가 실행되고 있는지를 보면 **실행 제어권**을 누가 갖는지 알 수 있다. 콜 스택 맨 위의 함수다.
- 어떤 코드를 언제 실행할지 누가 정하느냐가 **호출 제어권**이다. 내가 직접 부르면 나한테 있고 "알맞을 때 불러 줘"라며 넘겼다면 호출을 위임한 거다.

| | 제어권 | 좋아진 점 | 남은 한계 |
| --- | --- | --- | --- |
| 콜백 | 외부에 **위임**한다 (제어의 역전) | 함수를 넘기기만 하면 된다 | 호출 횟수와 시점을 보장받기 어렵고 바깥에서 에러를 잡을 수 없다. 콜백도 중첩된다 |
| Promise | 결과를 **객체로 회수**한다 | 결과를 값처럼 다룬다. 체이닝으로 중첩이 줄고 에러가 `.catch`로 모인다 | 다음 행동을 여전히 콜백으로 등록해야 하고 조건문과 반복문이 섞이면 복잡해진다 |
| async/await | **명시적으로 양도하고 회수**한다 | 동기 코드와 같은 제어 구조를 쓰고 비동기 경계가 `await`로 드러난다 | 병렬로 돌려도 될 작업까지 하나씩 기다리기 쉽고 `async`가 호출한 쪽으로 번져 나간다 |

콜백에서는 다음에 부를 함수를 넘겼고 Promise에서는 작업의 결과를 객체로 돌려받았다. async/await에서는 코드에 직접 "여기서 멈춰"와 "이제 이어 가"를 적을 수 있다.
