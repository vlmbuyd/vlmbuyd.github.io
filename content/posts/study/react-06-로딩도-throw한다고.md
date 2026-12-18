---
title: "Suspense, 로딩을 throw한다고?"
description: "v3에서 컴포넌트의 로딩과 에러 분기가 통째로 사라졌다. 로딩을 Promise로 던지는 createResource를 따라가며, 왜 하필 Promise인지와 fetch를 바깥에 둔 대가를 정리했다."
date: 2026-06-17T12:00:00Z
category: study
tags: ["react", "Suspense", "비동기"]
series: react-async
seriesOrder: 6
keyword: Suspense, 로딩을 throw한다고?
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

`status`는 React가 넣어 주는 값이 아니다. `createResource`가 클로저 변수로 선언하고, `promiseFn`의 콜백이 실행될 때 값을 바꾼다.

> [!question]
> 왜 하필 Promise를 던질까? 문자열을 던지면 안 될까?

## Promise여야 돌아올 수 있다

Suspense는 던져진 Promise를 받아 fallback UI를 렌더링한다. 그 Promise에는 `createResource`의 `.then()` 체인이 달려 있다. Promise로 관리되어야 resolve됐을 때 달아 놓은 체인을 따라 `createResource`로 돌아와 `status`를 업데이트할 수 있다. 문자열로는 이렇게 할 수 없다.

fetch가 끝나 `success`가 되면 컴포넌트는 다시 `read()`를 호출해 데이터를 받아 렌더링한다. 재렌더가 일어나도 받아 둔 데이터가 사라지지 않는 이유는, `createResource`가 모듈 스코프에 선언되어 ((렌더링 파이프라인과는 독립적으로)) 동작하기 때문이다.

흐름을 정리하면 이렇다.

1. 파일을 import할 때 `createResource`가 실행되고 fetch가 나간다.
2. 컴포넌트가 호출된다.
3. `status`가 `pending`이면 Promise를 던지고, Suspense가 받아서 fallback UI를 렌더링한다. 이때 Promise에는 `.then()` 콜백이 두 개 걸린다. 하나는 `createResource`가 건 체인으로 `status`를 바꾸지만 재렌더를 일으키지는 못한다. 다른 하나는 React가 직접 건 체인으로, resolve되면 서브트리를 다시 렌더하기 위한 것이다. 이 체인이 없으면 React는 클로저 변수가 바뀐 것을 알 길이 없다.
4. Promise가 resolve되면 Suspense가 자식 서브트리를 다시 렌더한다.
5. 컴포넌트가 다시 호출되면서 받아 온 `user`를 화면에 그린다.

## 바깥에 둔 대가

fetch를 컴포넌트 바깥, 모듈 스코프에 둔 이유는 컴포넌트의 렌더링 파이프라인과 독립적으로 동작시키기 위해서다. 컴포넌트 안에 두면 무한 렌더링 문제가 생긴다.

1. 컴포넌트가 처음 렌더링되면 Promise를 던지고, Suspense가 받아서 fallback UI를 렌더링한다.
2. 컴포넌트가 다시 렌더링될 때마다 새 `createResource`가 만들어지고, `status`가 다시 `pending`이 되어 fallback UI를 렌더링한다. 이것이 계속 반복된다.

대신 props로 받은 동적 파라미터를 API 요청에 쓸 수 없다. ==fetch가 컴포넌트 호출 전에 실행되기 때문이다.== id 같은 파라미터를 API 경로에 넣어야 하는 경우는 컴포넌트가 호출된 이후니까, 지금 패턴과는 맞지 않는다.

## 한 줄로 정리하면

에러 상태뿐 아니라 Suspense를 활용해 로딩 상태와 렌더링 로직까지 컴포넌트에서 분리하면, 컴포넌트 안에서는 성공 로직만 신경 쓸 수 있다.
