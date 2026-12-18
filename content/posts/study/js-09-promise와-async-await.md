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
keywords: ["Promise 상태 전이", "언래핑", "async/await", "제어권"]
---
## 책 내용 정리

### 콜백만으로 비동기를 다루면 무슨 문제가 생길까?

**콜백 지옥 코드**

```javascript
// 시나리오: 유저 ID로 유저를 조회하고, 그 유저의 주문 목록을 가져오고, 첫 번째 주문의 상세를 가져온다

function getUser(id, callback) {
  setTimeout(() => {
    console.log("유저 조회 완료");
    callback({ id, name: "예안" });
  }, 1000);
}

function getOrders(user, callback) {
  setTimeout(() => {
    console.log("주문 목록 조회 완료");
    callback([{ orderId: 100, item: "키보드" }]);
  }, 1000);
}

function getOrderDetail(orderId, callback) {
  setTimeout(() => {
    console.log("주문 상세 조회 완료");
    callback({ orderId, price: 150000, status: "배송중" });
  }, 1000);
}

// 실행
getUser(1, (user) => {
  getOrders(user, (orders) => {
    getOrderDetail(orders[0].orderId, (detail) => {
      console.log("최종 결과:", detail);
    });
  });
});
```

> [!question]
> 여기에 “에러 처리”를 추가해야 한다면 어떻게 될까? 각 단계마다 에러가 날 수 있다고 가정해 보자.

처음에는 각 콜백의 `{}`마다 `try/catch` 문을 추가해 줘야 할 것 같다고 생각했다.

```javascript
function getUser(id, callback) {
  if (!id) throw new Error('id가 존재하지 않습니다');
  setTimeout(() => {
    console.log('유저 조회 완료');
    callback(null);
  }, 1000);
}

function getOrders(user, callback) {
  if (!user) throw new Error('user가 존재하지 않습니다');
  setTimeout(() => {
    console.log('주문 목록 조회 완료');
    callback(null);
  }, 1000);
}

function getOrderDetail(orderId, callback) {
  if (!orderId) throw new Error('orderId가 존재하지 않습니다');
  setTimeout(() => {
    console.log('주문 상세 조회 완료');
    callback(null);
  }, 1000);
}

try {
  getUser(1, (user) => {
    try {
      getOrders(user, (orders) => {
        try {
          getOrderDetail(orders[0].orderId, (detail) => {
            console.log('최종 결과:', detail);
          });
        } catch (e) {
          console.error(e.message);
        }
      });
    } catch (e) {
      console.error(e.message);
    }
  });
} catch (e) {
  console.error(e.message);
}
```

> [!tip]
> 콜백이 호출되면 예약된 뒤 콜 스택으로 돌아오는 것은 맞지만, 기존의 `try` 블록 안으로 들어오는 것이 아니라 **새 콜 스택 프레임**으로 돌아오는 것이다. 새 콜 스택 프레임이란, 이벤트 루프가 큐에서 콜백을 꺼내서 비어 있는 콜 스택에 푸시한다는 뜻이다.
>
> 따라서 `try/catch`는 비동기 콜백의 에러를 잡지 못한다. `setTimeout` 내부에서 일어나는 비동기 작업의 실패가 그 예다.
>
> 1. `getUser` 호출
> 2. `setTimeout`으로 브라우저에 타이머 등록
> 3. `getUser` 리턴 후 종료
> 4. `try/catch` 블록이 콜 스택에서 pop
> 5. 1초 후 브라우저가 콜백을 태스크 큐에 넣음
> 6. 이벤트 루프가 콜 스택이 비어 있는 것을 확인하고, 큐에서 콜백을 꺼내 콜 스택에 push
> 7. **콜백 실행. 이 시점의 콜 스택에는 `try/catch`가 없어 에러를 잡을 수 없다.**

그래서 콜백 시대의 현실적인 해법은 Node.js의 **error-first 콜백 컨벤션**이었다. 에러를 `throw`하지 않고 콜백의 첫 번째 인자로 넘기는 것이다.

```javascript
function getUser(id, callback) {
  setTimeout(() => {
    // 실패 상황 시뮬레이션 (예: DB 조회 실패)
    if (Math.random() < 0.3) {
      callback(new Error("유저 조회 실패"), null); // throw 대신 이렇게
      return;
    }
    console.log("유저 조회 완료");
    callback(null, { id, name: "예안" }); // 성공: 에러는 null, 결과 전달
  }, 1000);
}

// getOrders, getOrderDetail도 같은 방식

getUser(1, (err, user) => {
  if (err) { console.error(err.message); return; }
  getOrders(user, (err, orders) => {
    if (err) { console.error(err.message); return; }
    getOrderDetail(orders[0].orderId, (err, detail) => {
      if (err) { console.error(err.message); return; }
      console.log("최종 결과:", detail);
    });
  });
});
```

> [!question]
> 이 코드의 구조적인 문제점은 무엇일까?
>
> - 중첩 구조라 직관적으로 코드를 읽기 힘들다. 각 `try/catch` 블록이 어디에 속하는지 따라가며 읽기가 힘들다.
> - error-first 콜백 컨벤션도 일일이 `if` 문으로 에러에 대응해야 하는 명령형 방식을 써야 하기 때문에 안정성 면에서 좋지 않다.

### 비동기 콜백을 Promise로 바꿔 보기

#### 실습 1: Promise 만들어 보기

Promise가 뭘까?

> [!quote]
> `Promise` 객체는 비동기 작업이 맞이할 미래의 완료 또는 실패와 그 결과 값을 나타냅니다.
>
> 프로미스를 사용하면 비동기 메서드에서 마치 동기 메서드처럼 값을 반환할 수 있습니다. 다만 최종 결과를 반환하는 것이 아니고, 미래의 어떤 시점에 결과를 제공하겠다는 ‘프로미스(promise)’를 반환합니다. (MDN)

비동기 작업을 수행할 때 미래에 받게 될 정보(실패 또는 완료 상태, 값 등)를 담고 있는 객체다.

- `pending`: 아직 결과가 없음
- `fulfilled`: 성공, `resolve(값)`이 호출됨
- `rejected`: 실패, `reject(에러)`가 호출됨

```javascript
// 2초 후에 "안녕"이라는 값으로 채워지는 Promise
const greeting = new Promise((resolve, reject) => {
  setTimeout(() => {
    resolve('안녕');
  }, 2000);
});

// 실행해서 결과 확인
greeting.then((value) => console.log(value));
```

#### 실습 2: `.then()` 체이닝

`.then()`은 새로운 Promise를 리턴한다.

```javascript
// .then() 콜백에서 리턴한 값이 다음 .then()의 인자가 된다
Promise.resolve(1)
  .then(n => n + 1)            // 1에서 2를 리턴
  .then(n => n * 3)            // 2에서 6을 리턴
  .then(n => console.log(n));  // 6 출력
```

```javascript
// 실행 결과는?
Promise.resolve("예안")
  .then(name => {
    return new Promise(resolve => {
      setTimeout(() => resolve("안녕, " + name), 1000);
    });
  })
  .then(result => console.log(result)); // 무엇이 출력될까?

// answer: 안녕, 예안
```

**`Promise.resolve()`**

```javascript
// 이 두 줄은 같은 결과
const p1 = Promise.resolve("예안");
const p2 = new Promise(resolve => resolve("예안"));
```

`new Promise`를 매번 쓰기 번거로워서 축약한 것이 `Promise.resolve()`다.

> [!question]
> 아래 설명은 무슨 말일까?

> `.then()`은 내부에서 Promise가 리턴되면, 그 Promise가 resolve될 때 다음 `.then()`을 실행하도록 연결만 걸어 두고 즉시 리턴한다. 덕분에 이벤트 루프가 그 사이에 다른 일을 할 수 있다. 이게 콜백 시절의 중첩 없이 순차 비동기를 표현할 수 있는 이유이다.

내가 이해한 대로 요약해 봤다.

> Promise란 비동기 작업을 수행할 때 미래에 받게 될 정보(실패 또는 완료 상태, 값 등)를 담고 있는 객체다. 여러 Promise가 `then`으로 체이닝되어 있을 경우, 각 Promise가 동기적으로 즉시 리턴되고, 해당 Promise에 `then`이 연결되어 있다면 다음 콜백(`then`)을 등록만 해 둔다. 비동기 작업이 끝난 후 순서대로 Promise가 resolve되면 상태가 변경되고, 등록해 뒀던 콜백(`then`)은 resolve된 Promise 값을 인자로 받아 실행한다.

**Promise의 생명 주기**

- **동기 단계**: Promise 생성, `.then()` 콜백 등록, 새 Promise 리턴 (전부 즉시)
- **비동기 단계**: 작업 완료, resolve, 등록된 콜백 실행, 다음 Promise resolve

**실행 흐름 추적**

```javascript
function getUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve({ id, name: "예안" });
    }, 1000);
  });
}

const promiseA = getUser(1);
const promiseB = promiseA.then(user => {
  console.log(user.name);
  return "완료";
});
```

AI에게 물어 가며 시점별로 따라가 봤다.

`const promiseA = getUser(1);` 시점에서 `promiseA`의 상태는 다음과 같다. 브라우저에는 타이머가 등록돼 있고, 1초 후에 `resolve`가 호출될 예정이다.

```text
promiseA: { 상태: "pending", 값: 없음, 등록된 콜백: 없음 }
```

`promiseA.then(...)`이 호출되는 순간 일어나는 일은 딱 두 가지다.

첫째, `promiseA` 내부에 콜백을 등록한다.

```text
promiseA: { 상태: "pending", 값: 없음, 등록된 콜백: [user => { ... }] }
```

둘째, 새로운 Promise를 만들어서 리턴한다.

```text
promiseB: { 상태: "pending", 값: 없음 }
```

여기서 끝이다. `promiseA`가 아직 `pending`이니 콜백은 실행되지 않는다. `.then()`은 이 두 가지만 하고 **즉시 리턴**한다.

1초 후 브라우저 타이머가 끝나서 `resolve({ id: 1, name: "예안" })`이 호출된다.

1. `promiseA`의 상태가 바뀐다. `promiseA: { 상태: "fulfilled", 값: { id: 1, name: "예안" } }`
2. 등록해 뒀던 콜백을 실행한다. 콜백에 `{ id: 1, name: "예안" }`이 인자로 들어가고 `"예안"`이 출력된다.
3. 콜백이 `"완료"`를 리턴했으니 이 값으로 `promiseB`를 resolve한다. `promiseB: { 상태: "fulfilled", 값: "완료" }`

```text
[즉시 실행]
  getUser(1) → promiseA 생성 (pending)
  promiseA.then(콜백) → 콜백을 promiseA에 등록 + promiseB 생성 (pending)
  여기까지 동기적으로 끝. 콜 스택이 빈다.

[1초 후]
  resolve 호출 → promiseA fulfilled
  → 등록된 콜백 실행 → 리턴값으로 promiseB fulfilled
```

> [!tip]
> `.then()`이 하는 일은 “콜백을 등록하고 새 Promise를 리턴하는 것”이 전부다. 실제 실행은 원래 Promise가 resolve될 때 일어난다.

#### 실습 3: `.catch()`

```javascript
Promise.resolve("예안")
  .then(name => {
    throw new Error("첫 번째 단계 실패");
    return "안녕, " + name;
  })
  .then(greeting => {
    console.log("두 번째:", greeting);
    return greeting.toUpperCase();
  })
  .catch(err => {
    console.log("잡힘:", err.message);
  });
```

> [!question]
> “두 번째:” 로그가 출력될까?

안 될 것 같다. 첫 번째 `then`에서 에러를 던졌기 때문에 바로 `catch` 블록으로 이동할 것 같다.

> [!question]
> `.then()` 안에서 `throw`하면 어떻게 되는 걸까? 콜백에서는 비동기 에러를 `throw`로 못 잡았는데, Promise는 왜 잡힐까?

`then`에서 던진 에러 객체가 `catch` 블록의 인자로 들어가지 않을까?

콜백에서 에러를 `throw`로 잡지 못한 이유는 비동기 콜백 코드가 실행되는 시점에는 `try/catch` 블록이 콜 스택에 남아 있지 않아 던진 에러를 처리해 줄 곳이 없기 때문이었다.

하지만 Promise의 동작상으로 봤을 때, 각 Promise가 동기적으로 리턴된 후 앞의 Promise부터 순차적으로 resolve되어 다음 체인으로 넘겨지기 때문에, 특정 블록에서 에러가 발생했을 때 곧장 `catch`로 이동되어서 잡을 수 있는 것 같다.

> [!tip]
> **Promise는 `throw`를 가로채서 reject로 변환한다.**
>
> **콜백**에서 에러를 `throw`로 잡지 못한 이유는 비동기 콜백 코드가 실행되는 시점에는 `try/catch` 블록이 콜 스택에 남아 있지 않아 던진 에러를 처리해 줄 곳이 없기 때문이었다.
>
> **Promise**는 `.then()` 내부에서 `throw`가 발생하면 Promise 시스템이 해당 `throw`를 가로채서 현재 `.then()`의 결과 Promise를 `rejected`로 만든다.
>
> 즉, `throw`를 던져서 콜 스택을 거슬러 올라가는 것이 아니라, **에러를 값처럼 Promise에 담아서 다음 단계로 전달**한다. error-first 컨벤션과 아이디어는 같지만 그 동작을 Promise 차원에서 캡슐화한 것이다.

```javascript
Promise.reject(new Error('A'))
  .then((v) => console.log('1번:', v)) // 건너뜀 (rejected라서)
  .then((v) => console.log('2번:', v)) // 건너뜀
  .catch((e) => {
    console.log('3번 잡힘:', e.message); // 실행됨
    return '복구된 값'; // 리턴하면 fulfilled로 복귀
  })
  .then((v) => console.log('4번:', v)) // 실행됨, "4번: 복구된 값"
  .catch((e) => console.log('5번:', e.message)); // 건너뜀 (fulfilled니까)
```

**콜백을 Promise로 전환하기**

```javascript
// AS-IS
function getUser(id, callback) {
  setTimeout(() => {
    const error = Math.random() < 0.3;
    if (error) callback(new Error("유저 조회 실패"), null);
    else callback(null, { id, name: "예안" });
  }, 1000);
}

// TO-BE
function getUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const error = Math.random() < 0.3;
      if (error) reject(new Error("유저 조회 실패"));
      else resolve({ id, name: "예안" });
    }, 1000);
  });
}
```

#### 상태 전이 실습

**실습 1**

```javascript
Promise.reject(new Error("A"))
  .then(v => console.log("1번:", v))
  .then(v => console.log("2번:", v))
  .catch(e => {
    console.log("3번 잡힘:", e.message);
    return "복구된 값";
  })
  .then(v => console.log("4번:", v))
  .catch(e => console.log("5번:", e.message));
```

- `Promise.reject(new Error("A"))`
  - 나감: rejected(Error("A"))
- `.then(v => console.log("1번:", v))`
  - ~~들어옴: rejected(Error("A"))~~
  - ~~동작: onRejected 실행, 다음 콜백으로 패스~~
  - ~~나감: rejected(Error("A"))~~
  - 들어옴: rejected
  - 동작: onRejected가 없음, 건너뜀
  - 나감: rejected 그대로 전파
- `.then(v => console.log("2번:", v))`
  - 들어옴: rejected(Error("A"))
  - 동작: onRejected가 없음, 건너뜀
  - 나감: rejected(Error("A"))
- `.catch(e => { console.log("3번 잡힘:", e.message); return "복구된 값"; })`
  - 들어옴: rejected(Error("A"))
  - 동작: onRejected 실행, 콘솔 출력 후 "복구된 값" 리턴
  - 나감: fulfilled("복구된 값")
- `.then(v => console.log("4번:", v))`
  - 들어옴: fulfilled("복구된 값")
  - 동작: 콘솔 출력
  - 나감: fulfilled(undefined)

최종 출력은 이렇다.

- "1번", "2번"은 출력되지 않는다.
- "3번 잡힘: A"가 출력된다.
- "4번: 복구된 값"이 출력된다.
- "5번"은 출력되지 않는다. fulfilled가 흐르니까 건너뛴다.

```sketch
{
  "kind": "flow",
  "caption": "rejected 상태는 onRejected가 없는 then을 건너뛰다가 catch에서 처리되고, 값을 리턴하면 다시 fulfilled로 흐릅니다.",
  "steps": [
    { "id": "a", "label": "Promise.reject", "sub": "rejected(A)" },
    { "id": "b", "label": "then 두 번", "sub": "건너뜀" },
    { "id": "c", "label": "catch", "sub": "값 리턴", "note": "fulfilled로 복귀" },
    { "id": "d", "label": "then", "sub": "4번 출력" },
    { "id": "e", "label": "catch", "sub": "건너뜀" }
  ],
  "highlight": "c"
}
```

**실습 2**

```javascript
Promise.reject(new Error("A"))
  .catch(e => { throw new Error("B"); })
  .then(v => console.log("성공"))
  .catch(e => console.log("최종 잡힘:", e.message));
```

- `Promise.reject(new Error("A"))`
  - 나감: rejected(Error("A"))
- `.catch(e => { throw new Error("B"); })`
  - 들어옴: rejected(Error("A"))
  - 동작: onRejected 실행. "A" 에러를 인자로 받긴 했지만 다시 "B" 에러를 던짐
  - 나감: rejected(Error("B"))
- `.then(v => console.log("성공"))`
  - 들어옴: rejected(Error("B"))
  - 동작: onRejected가 없음, 건너뜀
  - 나감: rejected(Error("B"))
- `.catch(e => console.log("최종 잡힘:", e.message))`
  - 들어옴: rejected(Error("B"))
  - 동작: onRejected 실행, 에러를 잡고 콘솔 출력
  - 나감: ~~없음~~ fulfilled(undefined)

**실습 3**

```javascript
Promise.resolve(1)
  .then(n => Promise.reject(new Error("중간 실패")))
  .then(n => console.log("성공:", n))
  .catch(e => console.log("잡힘:", e.message));
```

- `Promise.resolve(1)`
  - 나감: fulfilled(1)
- `.then(n => Promise.reject(new Error("중간 실패")))`
  - 들어옴: fulfilled(1)
  - 동작: onFulfilled 실행, `Promise.reject(new Error("중간 실패"))` 실행
  - 나감: rejected(Error("중간 실패"))
- `.then(n => console.log("성공:", n))`
  - 들어옴: rejected(Error("중간 실패"))
  - 동작: ~~onRejected 실행, 다음 콜백으로 패스~~ onRejected가 없어서 건너뜀
  - 나감: rejected(Error("중간 실패"))
- `.catch(e => console.log("잡힘:", e.message))`
  - 들어옴: rejected(Error("중간 실패"))
  - 동작: onRejected 실행, 에러를 잡고 콘솔 출력
  - 나감: fulfilled(undefined)

> [!note]
> 처음 적은 풀이에서 고친 곳이 몇 군데 있다. 실습 1의 두 번째 `then`과 실습 2의 `then`도 실습 1의 첫 번째 `then`처럼 onRejected가 없어서 건너뛴다. 실습 1의 `then(v => console.log("4번:", v))`은 콘솔에 찍고 아무것도 리턴하지 않으니 fulfilled(undefined)로 나간다. 실습 3의 마지막 `catch`도 핸들러가 정상적으로 끝났으니 “나감: 없음”이 아니라 fulfilled(undefined)다.

**용어 정리**

- 메서드: `.then()`, `.catch()`
- 핸들러: `.then(onFulfilled, onRejected)`는 `.then`이라는 메서드에 두 개의 핸들러(콜백)를 등록하는 것이다. `onFulfilled`와 `onRejected`, 이 둘이 핸들러다.

> [!tip]
> **1. 상태와 핸들러가 맞으면 실행하고, 아니면 건너뛴다.**
>
> - fulfilled와 onFulfilled가 만나면 실행
> - rejected와 onRejected가 만나면 실행
> - 나머지는 건너뜀
>
> **2. 핸들러 실행 후 나가는 상태는 콜백의 종료 방식에 따라 결정된다.**
>
> - 정상 리턴(값): fulfilled(값)
> - throw: rejected(에러)
> - 언래핑(unwrapping): 콜백이 Promise를 리턴하면, 그 Promise가 settled될 때까지 기다렸다가 그 결과(이행 값이나 거부 사유)를 다음 단계로 넘긴다.
>
> **3. `catch`는 onRejected만 등록한 `.then`의 단축이다.**
>
> - 등록한다는 것은 해당 메서드의 인자로 onFulfilled, onRejected 콜백을 넘겨준다는 것이다.
> - `.then(콜백1)`처럼 인자를 하나만 주면 onFulfilled만 등록되고 onRejected 자리는 비어 있다.

```javascript
.then(n => {
  return new Promise(resolve => {
    setTimeout(() => resolve(99), 1000);
  });
})
// Promise 객체가 then에 전달되면
// Promise 내부 값이 나올 때까지 기다린 후 결과만 넘긴다
.then(v => console.log(v)); // 1초 후 "99" 출력
```

이 동작 덕분에 비동기 작업을 평탄하게 체이닝할 수 있다.

**만약 언래핑이 일어나지 않는다면**

```javascript
getUser(1)
  .then(user => {
    return getOrders(user); // Promise<주문목록>
  })
  .then(ordersPromise => {
    // 받은 게 풀린 값이 아니라 Promise<주문목록> 그대로
    // 안의 값을 쓰려면 다시 .then 해야 함
    return ordersPromise.then(orders => {
      return getOrderDetail(orders[0].orderId);
    });
  })
  .then(/* ... 또 풀어 줘야 함 ... */);
```

콜백 지옥의 재림이다. Promise를 받을 때마다 수동으로 풀어 줘야 한다.

**실제 동작 (자동 언래핑 덕분에)**

```javascript
getUser(1)
  .then(user => getOrders(user))                     // Promise<주문목록> 리턴
  .then(orders => getOrderDetail(orders[0].orderId)) // 자동 언래핑, orders는 실제 배열
  .then(detail => console.log(detail));              // 자동 언래핑, detail은 실제 객체
```

`.then` 콜백이 Promise를 리턴하면, Promise 시스템이 그것을 자동으로 언래핑해서 **풀린 값**을 다음 `.then` 콜백의 인자로 넘겨준다. 그래서 중첩 없이 평탄하게 흐를 수 있다.

### async/await로 동기 코드처럼 비동기 다루기

다룰 내용은 이렇다.

- `await`의 진짜 정체, “잠깐 멈추는 것”의 의미
- `try/catch`가 async/await에서 다시 작동하는 이유
- 남은 한계, 순차와 병렬 그리고 async 전염 문제

> [!tip]
> **`await`의 진짜 정체**
>
> `await`는 Promise가 settled될 때까지 그 async 함수의 실행을 일시 정지하고, 호출자에게 제어권을 돌려준다. Promise가 resolve되면 그 값을 꺼내서 함수 실행을 재개한다.
>
> **“일시 정지”의 의미**
>
> 함수 실행만 멈추는 것이지, 자바스크립트 전체가 멈추는 것이 아니다. 일시 정지된 동안 다른 코드는 계속 실행된다.

> [!question]
> 호출자에게 제어권을 돌려준다는데, 호출자란 async 함수를 호출한 함수를 말하는 걸까?
>
> 호출자는 해당 함수를 호출한 쪽을 말한다.
>
> ```javascript
> async function inner() {
>   await something(); // 여기서 일시 정지하면
> }
>
> function outer() {
>   inner(); // 제어권이 여기로 돌아감 (outer가 호출자)
>   doSomethingElse();
> }
>
> outer();
> ```
>
> `inner()`가 `await`를 만나서 일시 정지하면, `outer()` 안의 다음 줄(`doSomethingElse()`)이 실행된다.

**코드 실습**

```javascript
console.log("1. 시작");

async function run() {
  console.log("2. async 함수 진입");
  const result = await new Promise(resolve =>
    setTimeout(() => resolve("값"), 1000)
  );
  console.log("4. await 이후, result:", result);
}

run();
console.log("3. run() 호출 직후");
```

시점별로 추적해 봤다.

```text
[T=0ms]
1. console.log("1. 시작") 실행
2. run() 호출 → run 함수 콜 스택 진입
3. console.log("2. async 함수 진입") 실행
4. new Promise(...) 생성
   → 내부에서 setTimeout(콜백, 1000) 호출
   → 브라우저 타이머에 콜백 등록 (1초 후 실행 예약)
   → Promise는 pending 상태로 리턴됨
5. await가 그 pending Promise를 받음
   → run 함수 일시 정지
   → run 함수가 자체적인 Promise(P)를 리턴
   → 콜 스택에서 run 프레임 pop
6. console.log("3. run() 호출 직후") 실행
7. 콜 스택, 마이크로태스크 큐, 매크로태스크 큐가 모두 빔
   → 그냥 대기

[T=1000ms]
8. 브라우저 타이머가 콜백을 매크로태스크 큐에 넣음
9. 이벤트 루프가 큐에서 콜백을 꺼내서 실행
   → resolve("값") 호출
   → await하던 Promise가 fulfilled("값")로 settled됨
10. 그 결과로 "run 함수의 나머지"가 마이크로태스크 큐에 등록됨
    (result = "값" 할당 + console.log("4...") 부분)
11. 매크로태스크 콜백 종료 → 콜 스택이 빔
12. 이벤트 루프가 마이크로태스크 큐 확인 → run 함수의 나머지 발견
13. 콜 스택에 올림 → 실행
    → result에 "값" 할당
    → console.log("4. await 이후, result: 값") 실행
14. run 함수의 자체 Promise P가 fulfilled됨 (지금은 받는 쪽이 없으니 그냥 끝)
```

async 함수 내부에서 `await`를 만나면 다음과 같은 흐름으로 실행된다.

```text
[T=0~]
콜 스택: [run]
   │  await 만남
   ↓  상태 저장, Promise 리턴, run pop
콜 스택: []  ← 완전히 비어 있음
   │  호출자 다음 줄 실행
콜 스택: [console.log("3")] → pop
콜 스택: []  ← 대기

[T=1000ms]
콜 스택: [setTimeout 콜백] → resolve("값")
   │  저장된 run 상태가 마이크로태스크 큐에 등록
콜 스택: []

[마이크로태스크 실행]
콜 스택: [run 재개]  ← 같은 함수지만 새로 만들어진 프레임
   │  console.log("4") 실행
콜 스택: []
```

> [!tip]
> async 함수는 다음 흐름을 반복한다.
>
> 1. `await` 지점마다 멈추고
> 2. 콜 스택에서 빠지고
> 3. 나중에 새 프레임으로 재개한다.

**`try/catch`가 async/await에서 다시 작동하는 이유**

```javascript
function getUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      reject(new Error("유저 조회 실패")); // 항상 reject되도록
    }, 1000);
  });
}

async function run() {
  console.log("A. try 진입 전");
  try {
    console.log("B. await 직전");
    const user = await getUser(1); // 여기서 reject된 Promise를 받음
    console.log("C. await 직후 (실행될까?)");
  } catch (err) {
    console.log("D. catch 잡힘:", err.message);
  }
  console.log("E. 함수 끝");
}

run();

// 결과
// A. try 진입 전
// B. await 직전
// D. catch 잡힘: 유저 조회 실패
// E. 함수 끝
```

`await`를 만나 async 함수가 콜 스택에서 pop되기 전, 자바스크립트 엔진은 `await`의 재개 위치와 어느 블록에서 실행되고 있었는지(예: `try` 블록)에 대한 정보까지 기록해 둔다. 이후 콜 스택이 비워지고 마이크로태스크 큐의 비동기 콜백이 다시 실행될 때, 원래의 `try` 문은 pop됐지만 자바스크립트 엔진이 기억하고 있는 컨텍스트를 바탕으로 런타임에 새 `try` 문을 만들어 해당 맥락에서 코드를 실행할 수 있다.

그래서 에러를 잡을 수 있다. 콜백 시절과 비교하면, `try/catch`가 비동기의 경계를 넘어 작동하는 것이다.

> [!note]
> 엔진이 `try` 문을 새로 만든다기보다는, 멈춰 둔 함수의 실행 상태를 통째로 복원한다고 보는 편이 정확하다. 재개할 때 `await`한 Promise가 rejected였다면 엔진은 그 자리에서 에러를 `throw`한 것처럼 이어 가고, 복원된 상태 안에는 원래 감싸고 있던 `try` 블록 정보도 들어 있어서 그 `catch`가 에러를 받는다. 제너레이터를 재개하면서 `throw`를 넣어 주는 것과 같은 원리다.

### 제어권 렌즈로 비동기 계보 통합 정리

> [!tip]
> **실행 제어권: 지금 이 순간 어떤 코드가 실행되고 있는가**
>
> - 콜 스택의 가장 위에 있는 함수가 실행 제어권을 갖고 있다.
> - 함수가 다른 함수를 호출하면 잠시 제어권을 넘긴다.
> - 호출된 함수가 끝나면 제어권이 다시 돌아온다.
>
> **호출 제어권: 어떤 코드가 언제 실행될지를 누가 결정하는가**
>
> - 내가 직접 함수를 호출하면 내가 호출 제어권을 갖는다.
> - 내 함수를 다른 누군가에게 넘기고 “적절할 때 호출해 줘”라고 하면 호출 제어권을 위임한 것이다.

#### 콜백: 제어권을 외부에 위임

```javascript
setTimeout(() => {
  console.log("실행");
}, 1000);
```

내 코드의 실행 시점을 내가 결정하지 못한다. 제어권이 완전히 외부로 넘어간 상태다(제어의 역전).

**한계**

- 콜백의 호출 횟수, 호출 시점을 보장하지 못한다(신뢰성).
- 호출 시점에는 `try/catch`가 콜 스택에서 pop된 뒤라 에러 처리가 불가능하다.
- 중첩 구조가 생긴다(콜백 지옥).

#### Promise: 제어권을 객체로 회수

```javascript
const userPromise = getUser(1);
userPromise.then(user => console.log(user));
```

비동기 작업의 결과를 객체 형태로 갖고 있게 된다. 호출 시점은 외부가 결정하지만, 결과를 어떻게 처리할지는 객체를 통해 스스로 제어할 수 있다.

**개선된 점**

- 결과를 값처럼 변수에 담고 전달할 수 있다.
- `.then` 체이닝으로 평탄한 흐름을 표현한다(중첩 해결).
- 에러도 객체에 담겨 전파되므로 `.catch`로 통합 처리할 수 있다.

**남은 한계**

- 여전히 다음 행동을 콜백 형태로 `.then`에 등록해야 한다. 흐름 제어가 동기 코드만큼 직관적이지 않다.
- 조건문, 반복문이 섞이면 여전히 복잡해진다.

#### async/await: 제어권을 명시적으로 양도하고 회수

```javascript
async function run() {
  const user = await getUser(1);
  console.log(user);
}
```

콜백처럼 외부에 던지고 끝나는 것도 아니고, Promise처럼 객체를 통해 우회하는 것도 아니다. **내가 직접 “여기서 멈춰”, “이제 재개”라고 코드로 표현하는 것**이다.

자바스크립트 엔진이 함수의 상태를 저장했다가 복원해 주기 때문에, **동기 코드와 똑같이 위에서 아래로 흐르는 제어권**을 다룰 수 있다.

**개선된 점**

- 동기 코드와 같은 제어 구조(조건문, 반복문, `try/catch`)를 쓸 수 있다.
- 비동기 경계가 코드에서 명시적으로 보인다(`await` 키워드).
- 가장 직관적이고 명시적이다.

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

## 스터디에서 나눈 이야기

**각자 부족한 개념 꺼내 놓기**

Promise와 async/await를 공부해 온 뒤 모인 자리에서는 먼저 각자 아직 흐릿한 개념을 적었다.

- 한 크루는 async/await의 기본기, 특히 `await`가 붙은 함수 호출이 어느 타이밍에 실행되는지가 흐릿하다고 했다.
- 다른 크루는 async/await를 실행 컨텍스트와 콜 스택, 큐 관점에서 흐름으로 그려 오고 싶다고 했고, `Promise.all`과 `Promise.allSettled`도 짚어 보기로 했다.
- 또 다른 크루는 Promise 내부의 에러 처리와, async 함수를 `await`를 붙여 부를 때와 붙이지 않고 부를 때의 차이를 꼽았다.
- 나는 Promise의 에러 처리, async/await의 기본기, 태스크 큐와 마이크로태스크 큐를 포함한 이벤트 루프를 적었다.

> [!conclusion]
> 다음까지 **제어권**을 기준으로 콜백, Promise, async/await의 차이를 분석해 오기로 했다. 스스로 점검할 기준도 함께 정했다.
>
> 1. 세 방식의 차이를 거의 설명하지 못한다.
> 2. 차이를 조금은 알지만, 왜 등장했는지와 장단점 설명은 흐릿하다.
> 3. 기본 차이와 장단점을 간단히 설명할 수 있다.
> 4. 왜 등장했고 무엇이 나아졌고 무엇이 남았는지 비교 설명할 수 있다.
> 5. 코드 예시와 함께 차이, 한계, 잘 맞는 상황까지 명확히 설명할 수 있다.
>
> “이 계보를 알아서 뭐가 좋을까?”도 각자의 문장으로 정리해 오기로 했다. 이 글의 마지막 절 ‘제어권 렌즈’가 그 과제의 결과다.

**클로저와 async를 섞은 문제**

다음 모임에서는 지금까지 배운 클로저, async/await, `setTimeout`을 한 코드에 섞어 놓고 출력 순서를 함께 따라가며 그려 봤다.

```javascript
function makeApi(url) {
  let count = 0;
  return async function getUser() {
    console.log("A", count);
    const user = await fetchData();
    count = user.id;
    console.log("B", url, count);
  };
}

function fetchData() {
  console.log("request");
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log("response");
      resolve({ id: 1 });
    }, 0);
  });
}

const getUser = makeApi("/users");
console.log("start");
getUser();
console.log("end");
```

> [!note]
> 출력은 `start`, `A 0`, `request`, `end`, `response`, `B /users 1` 순서다. `getUser()`는 `await`를 만나기 전까지 동기로 실행되므로 `A 0`과 `request`가 `end`보다 먼저 찍힌다. `await`에서 멈춘 뒤 호출자로 돌아가 `end`가 찍히고, 타이머 콜백이 태스크로 실행되며 `response`를 찍고 resolve한다. 그러면 `getUser`의 나머지가 마이크로태스크로 재개된다. 이때 `url`과 `count`는 `makeApi`의 렉시컬 환경에 있는 값이라, 함수가 콜 스택에서 빠졌다가 새 프레임으로 돌아와도 그대로 참조할 수 있다.

**멘토링에서 받은 질문**

멘토링에서는 질문이 한 단계 더 깊어졌다.

- async/await를 ES5로 트랜스파일하면 어떤 코드가 될까? Babel REPL에 넣어 보면 직접 확인할 수 있다.
- Babel과 폴리필은 무엇이 다를까? 문법을 바꾸는 일과 없는 기능을 채워 넣는 일은 다르다.
- 이런 걸 아는 게 왜 의미가 있을까? 자바스크립트 생태계가 새 문법을 어떻게 받아들이는지 이해하게 된다.
- async/await에도 한계가 있다. 새 문법이 표준이 되는 과정(TC39의 단계)과 `await using` 같은 제안도 함께 살펴보라는 이야기가 나왔다.

> [!open]
> 과제로 React에서 모달을 async/await로 다뤄 보기를 받았다. `const modal = await openModal(); if (modal.ok) { ... }`처럼 쓰는 방식이다. 모달이 모달을 여는 상황이 콜백 지옥과 닮았다는 점, overlay-kit 같은 라이브러리가 참고가 된다는 점을 힌트로 받았다.
