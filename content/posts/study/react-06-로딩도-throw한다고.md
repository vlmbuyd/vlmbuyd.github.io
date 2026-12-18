---
title: "Suspense, 로딩을 throw한다고?"
description: "v3에서 컴포넌트의 로딩과 에러 분기가 통째로 사라졌다. 로딩을 Promise로 던지는 createResource를 따라가며, 왜 하필 Promise인지와 fetch를 바깥에 둔 대가를 정리했다."
date: 2026-06-17T12:00:00Z
category: study
tags: ["react", "Suspense", "비동기"]
series: react-async
seriesOrder: 6
keywords: ["Suspense", "Promise 던지기", "모듈 스코프"]
motif: react
color: rose
---
지금까지는 에러를 렌더 경로로 끌어올리는 이야기였다. v3에서는 로딩까지 같은 틀로 들어온다.

```tsx
const userResource = createResource(() => fetchUser()); // 컴포넌트 바깥

function UserProfileV3() {
  const user = userResource.read();
  return <UserCard name={user.name} city={user.profile.address.city} />;
}
```

v0에 있던 로딩과 에러 분기가 컴포넌트에서 사라졌다. 컴포넌트는 성공한 경우만 그린다.

## 무엇을 던지고, 누가 받나

```ts
function createResource<T>(promiseFn: () => Promise<T>) {
  let status: 'pending' | 'success' | 'error' = 'pending';
  let result: T | Error;
  const promise = promiseFn().then(
    (data) => { status = 'success'; result = data; },
    (error) => { status = 'error'; result = error; },
  );
  return {
    read() {
      switch (status) {
        case 'pending': throw promise;
        case 'error': throw result;
        default: return result as T;
      }
    },
  };
}
```

로딩은 Promise로 표현되고 Suspense가 받는다. 에러는 Error 객체로 표현되고 ErrorBoundary가 받는다.

```tsx
// 던진 것이 Promise면 Suspense가, Error면 ErrorBoundary가 잡는다
<ErrorBoundary fallback={ui}>
  <Suspense fallback={<p>로딩중...</p>}>
    <UserProfileV3 />
  </Suspense>
</ErrorBoundary>
```

`status`는 React가 넣어 주는 값이 아니다. `createResource`가 클로저 변수로 선언하고, `promiseFn`의 콜백이 실행될 때 값을 바꾼다.

> [!warning]
> 처음에는 `status`를 React가 자동으로 넣어 주는 값이라고 짐작했다. 코드를 보니 `status`와 `result`는 `createResource` 안에서 선언된 클로저 변수였다. fetch가 끝나면 `then` 콜백이 그 값을 바꿔 두고, `read()`는 그 값을 들여다볼 뿐이다.

> [!question]
> 왜 하필 Promise를 던질까? 문자열을 던지면 안 될까?

## Promise여야 돌아올 수 있다

Suspense는 던져진 Promise를 받아 fallback UI를 렌더링한다. 그 Promise에는 `createResource`의 `.then()` 체인이 달려 있다. Promise로 관리되어야 resolve됐을 때 달아 놓은 체인을 따라 `createResource`로 돌아와 `status`를 업데이트할 수 있다. 문자열로는 이렇게 할 수 없다.

처음 떠올린 답은 이랬다. then을 통해 resolve되면 성공한 시점을 알 수 있다는 것 아닐까? 그리고 Suspense가 여기서 다시 렌더링하더라도 모듈 스코프의 변수는 초기화되지 않을 것이다.

> [!tip]
> 던진 Promise는 데이터를 나르는 것이 아니라 Suspense에게 보내는 ((재시도 알람))이다. `throw 'loading'` 같은 문자열로는 Suspense가 언제 다시 시도해야 할지 알 수 없다.

fetch가 끝나 `success`가 되면 컴포넌트는 다시 `read()`를 호출해 데이터를 받아 렌더링한다. 재렌더가 일어나도 받아 둔 데이터가 사라지지 않는 이유는, `createResource`가 모듈 스코프에 선언되어 ((렌더링 파이프라인과는 독립적으로)) 동작하기 때문이다.

흐름을 정리하면 이렇다.

1. 파일을 import할 때 `createResource`가 실행되고 fetch가 나간다.
2. 컴포넌트가 호출된다.
3. `status`가 `pending`이면 Promise를 던지고, Suspense가 받아서 fallback UI를 렌더링한다. 이때 Promise에는 `.then()` 콜백이 두 개 걸린다. 하나는 `createResource`가 건 체인으로 `status`를 바꾸지만 재렌더를 일으키지는 못한다. 다른 하나는 React가 직접 건 체인으로, resolve되면 서브트리를 다시 렌더하기 위한 것이다. 이 체인이 없으면 React는 클로저 변수가 바뀐 것을 알 길이 없다.
4. Promise가 resolve되면 Suspense가 자식 서브트리를 다시 렌더한다.
5. 컴포넌트가 다시 호출되면서 받아 온 `user`를 화면에 그린다.

```sketch
{
  "kind": "graph",
  "caption": "던진 Promise 하나에 체인이 두 개 걸린다. 하나는 값을 바꾸고, 다른 하나는 React에게 다시 그릴 때라고 알린다.",
  "nodes": [
    { "id": "p", "label": "던진 Promise", "col": 0, "row": 1, "shape": "pill" },
    { "id": "cr", "label": "status 변경", "col": 1, "row": 0 },
    { "id": "rr", "label": "서브트리 재렌더", "col": 1, "row": 2 },
    { "id": "read", "label": "read() 다시", "col": 2, "row": 1 }
  ],
  "edges": [
    { "from": "p", "to": "cr", "label": "직접 건 체인" },
    { "from": "p", "to": "rr", "label": "React 체인" },
    { "from": "rr", "to": "read" },
    { "from": "cr", "to": "read", "dash": true }
  ],
  "highlight": "rr"
}
```

## v3가 짧아진 이유

v0의 로딩과 에러 분기가 v3 컴포넌트에서 사라진 이유를 이렇게 적었다. 데이터 패칭 상태와 데이터 자체 상태를 훅처럼 `createResource`가 관리해 주고, 그에 따른 UI 렌더링도 컴포넌트 바깥의 부모(ErrorBoundary, Suspense)가 처리해 준다. 그래서 컴포넌트는 성공 케이스에만 집중할 수 있고 코드가 깔끔해진다.

```tsx
const user = userResource.read();   // 로딩이면 throw promise, 에러면 throw error, 성공이면 값
```

## 바깥에 둔 대가

fetch를 컴포넌트 바깥, 모듈 스코프에 둔 이유는 컴포넌트의 렌더링 파이프라인과 독립적으로 동작시키기 위해서다. 컴포넌트 안에 두면 무한 렌더링 문제가 생긴다.

1. 컴포넌트가 처음 렌더링되면 Promise를 던지고, Suspense가 받아서 fallback UI를 렌더링한다.
2. 컴포넌트가 다시 렌더링될 때마다 새 `createResource`가 만들어지고, `status`가 다시 `pending`이 되어 fallback UI를 렌더링한다. 이것이 계속 반복된다.

대신 props로 받은 동적 파라미터를 API 요청에 쓸 수 없다. ==fetch가 컴포넌트 호출 전에 실행되기 때문이다.== id 같은 파라미터를 API 경로에 넣어야 하는 경우는 컴포넌트가 호출된 이후니까, 지금 패턴과는 맞지 않는다.

반대로 바깥에 두면 성공한 `status` 값과 데이터는 클로저 변수에 저장되고, 컴포넌트가 다시 호출되더라도 로딩 시간 없이 바로 받아 올 수 있다.

> [!note]
> 모듈 스코프의 fetch는 import 시점에 한 번 발사되어 컴포넌트 렌더보다 앞선다. 렌더하기 전에 미리 가져오기 시작한다는 뜻에서 이 패턴을 render-as-you-fetch라고 부른다. 정리하면 "렌더 바깥은 값을 오래 붙들지만 props를 못 보고, 렌더 안은 props를 보지만 끝없이 멈춘다". 이 둘을 함께 풀려면 props로 만든 키로 결과를 캐시해 두고 같은 키면 다시 쓰는 장치가 필요하고, 그것이 다음 단계로 넘어가는 동력이 된다.

> [!note]
> 이 `createResource`는 실무에서 권장되던 방식이 아니라 React 팀이 Suspense를 보여 주려고 만든 실험용 데모에 가깝다. 같은 시기 실무에서는 React Query나 SWR이 주로 쓰였고, 초기에는 Suspense 없이 `isLoading` 분기로 로딩을 다뤘다. `use()` 훅은 React 19에서 정식이 되었다.

## 한 줄로 정리하면

에러 상태뿐 아니라 Suspense를 활용해 로딩 상태와 렌더링 로직까지 컴포넌트에서 분리하면, 컴포넌트 안에서는 성공 로직만 신경 쓸 수 있다.

> [!note]
> `React.lazy`를 쓰는 코드 스플리팅도 같은 Suspense 엔진 위에서 돈다. 데이터 대신 컴포넌트 코드를 기다리는 것만 다르다.

## 스터디에서 나눈 이야기

중간 발표에서 이 단계를 "로딩도 throw다"로 소개했다. 상태에 따라 던지는 값의 타입이 달라지고, 던진 것이 Promise면 Suspense가, Error면 ErrorBoundary가 잡는다는 내용이었다.

```ts
function read(resource) {
  if (resource.status === "pending") throw resource.promise; // 로딩이면 Promise를 throw
  if (resource.status === "error")   throw resource.error;   // 에러면 Error를 throw
  return resource.data;                                      // 성공이면 값 반환
}
```

그러자 한 크루가 물었다. Promise를 Suspense가 받는 것이라면, 로딩과 상관없는 Promise는 Suspense가 어떻게 알아채느냐는 질문이었다. 그 자리에서는 답을 정리하지 못했다.

```sketch
{
  "kind": "compare",
  "caption": "발표 자리에서 받은 질문과, 그 뒤 스스로 다시 좁혀 본 질문이다.",
  "columns": [
    { "title": "받은 질문", "items": ["로딩과 무관한 Promise는?", "Suspense가 어떻게 알아채나"] },
    { "title": "다시 좁힌 질문", "items": ["여러 Promise를 던지면?", "구별은 누구 책임인가", "queryKey 층일까"] }
  ],
  "arrow": true
}
```

> [!open]
> 시리즈를 마치며 이 질문을 "한 컴포넌트에서 여러 종류의 Promise를 던지면 Suspense가 정말 그것들을 구분할까, 여러 데이터의 정체성은 어느 층이 책임질까"로 다시 적었다. queryKey가 그 책임을 지는 층일 것이라고 짐작만 했고, 직접 확인하지는 못했다.
