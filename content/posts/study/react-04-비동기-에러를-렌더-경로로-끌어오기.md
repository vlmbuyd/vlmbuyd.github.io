---
title: "비동기 에러를 렌더 경로로 끌어오기"
description: "ErrorBoundary는 렌더 중 에러만 잡는다. useEffect에서 받은 비동기 에러를 state에 담았다가 렌더 중에 다시 던지는 한 줄이 무슨 일을 하는지 지워 보며 확인했다."
date: 2026-06-16T12:00:00Z
category: study
tags: ["react", "에러 처리", "ErrorBoundary"]
series: react-async
seriesOrder: 4
keyword: 비동기 에러 렌더 파이프라인으로 끌어오기
motif: react
color: rose
---
ErrorBoundary는 렌더 시의 에러가 아닌 에러는 처리할 수 없다. 이벤트 핸들러에서 난 에러도, 비동기 에러도 마찬가지다.

보통 데이터를 가져올 때는 `useEffect`에서 상태를 업데이트한다.

```tsx
const [asyncError, setAsyncError] = useState<Error | null>(null);

useEffect(() => {
  fetchUser()
    .then(setUser)
    .catch(setAsyncError);
}, []);
```

`useEffect`의 콜백은 렌더 직후에 실행되므로, 렌더 도중을 지키는 ErrorBoundary는 이 에러를 감지할 수 없다. 여기서 `.catch`로 잡더라도 에러는 Promise 체인 안에 갇힌다.

그래서 v1의 `UserProfileV1`에는 이런 줄이 하나 더 있었다.

```tsx
if (asyncError) throw asyncError;
```

> [!question]
> 이 한 줄은 왜 굳이 비동기 에러를 렌더 중에 다시 던질까? 이 줄이 없으면 무슨 일이 벌어질까?

## 지워 보면 로딩만 계속된다

그 줄을 지우고 서버 에러가 나게 돌렸다. 로딩만 계속됐다. 거부되면 `.then()` 체인이 실행되지 않으니 `user`는 끝까지 `null`이고, 그래서 로딩 화면만 뜬다.

에러는 이미 state에 들어와 있는데 화면은 로딩 중이다. ==현재 상태와 화면에 보이는 상태가 일치하지 않는 것이다.== 사용자에게 정확한 정보를 전달하지 못하는 상황이다.

## .catch 안에서 던지면 안 되는 이유

그럼 `.catch` 안에서 바로 throw하면 어떨까. 그 안에서 던지면 ErrorBoundary에 닿는 것이 아니라 Promise 체인 안에 갇혀 버린다.

## setState가 다시 렌더를 부른다

`setAsyncError`를 호출하면 상태가 업데이트됐으니 React는 그 컴포넌트를 리렌더링한다. 그 리렌더 도중 `throw asyncError`에서 에러가 터지면, 그곳은 지금 렌더링 중인 컴포넌트의 콜 스택 위다. 그래서 ErrorBoundary에게 에러가 전달될 수 있다.

흐름을 정리하면 이렇다.

1. 데이터를 가져올 때 `useEffect`에서 에러를 잡는다.
2. `setState`로 에러를 업데이트해서 컴포넌트 리렌더링을 일으킨다.
3. 컴포넌트가 렌더링되는 도중 `if (asyncError)`를 만나 에러를 던진다.
4. 그 에러를 부모인 ErrorBoundary가 잡는다.

## 기준은 재렌더가 아니라 렌더 도중

처음 렌더부터 에러를 던지는 컴포넌트도 ErrorBoundary가 잡는지 생각해 봤다. ErrorBoundary가 에러를 잡는 기준은 ((렌더 도중))인 것 같다. 어느 렌더 시점인지는 상황에 따라 다를 뿐이다.

이 예제는 비동기 데이터에 의존하기 때문에, 데이터를 업데이트하고 리렌더링되는 도중에 에러를 던져서 잡을 수밖에 없었다.

ErrorBoundary 없이 이런 상황에 대응하려면 `if () return ...` 같은 분기를 여러 경우마다 넣어야 해서 코드가 복잡해진다.

## 한 줄로 정리하면

원래 감지할 수 없는 여러 에러, 예를 들어 비동기 에러를 렌더 파이프라인으로 끌고 와서 던짐으로써 ErrorBoundary가 감지하고 처리할 수 있게 한다.
