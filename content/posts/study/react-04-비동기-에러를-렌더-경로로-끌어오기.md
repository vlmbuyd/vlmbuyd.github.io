---
title: "비동기 에러를 렌더 경로로 끌어오기"
description: "ErrorBoundary는 렌더 중 에러만 잡는다. useEffect에서 받은 비동기 에러를 state에 담았다가 렌더 중에 다시 던지는 한 줄이 무슨 일을 하는지 지워 보며 확인했다."
date: 2026-06-16T12:00:00Z
category: study
tags: ["react", "에러 처리", "ErrorBoundary"]
series: react-async
seriesOrder: 4
keywords: ["렌더 파이프라인", "비동기 에러", "재렌더"]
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

게다가 데이터를 제대로 받아온 상황에서도, `user` 객체에 접근하는 도중 에러가 날 수 있다.

```tsx
<UserCard name={user.name} city={user.profile!.address.city} />
```

이때 부모에서 잡아 줄 ErrorBoundary가 없다면 흰 화면이 뜬다.

그래서 v1의 `UserProfileV1`에는 이런 줄이 하나 더 있었다.

```tsx
if (asyncError) throw asyncError;
```

> [!question]
> 이 한 줄은 왜 굳이 비동기 에러를 렌더 중에 다시 던질까? 이 줄이 없으면 무슨 일이 벌어질까?

## 지워 보면 로딩만 계속된다

그 줄을 지우고 서버 에러가 나게 돌렸다. 로딩만 계속됐다. 거부되면 `.then()` 체인이 실행되지 않으니 `user`는 끝까지 `null`이고, 그래서 로딩 화면만 뜬다.

```tsx
// if (asyncError) throw asyncError;   ← 지웠다고 가정
useEffect(() => { fetchUser().then(setUser).catch(setAsyncError); }, []);
if (!user) return <LoadingSkeleton />;   // 거부되면 user가 끝까지 null
```

에러는 이미 state에 들어와 있는데 화면은 로딩 중이다. ==현재 상태와 화면에 보이는 상태가 일치하지 않는 것이다.== 사용자에게 정확한 정보를 전달하지 못하는 상황이다.

> [!note]
> 실제 상태(에러)와 화면(로딩)이 어긋나면 사용자는 아직 데이터를 불러오는 중이라고 잘못 믿게 된다. v0에서 본 "반쪽만 그려진 화면이 잘못된 확신을 준다"는 이야기와 같은 결이다.

## .catch 안에서 던지면 안 되는 이유

그럼 `.catch` 안에서 바로 throw하면 어떨까. 그 안에서 던지면 ErrorBoundary에 닿는 것이 아니라 Promise 체인 안에 갇혀 버린다.

> [!note]
> 타이밍으로 보면 더 분명하다. `.catch` 콜백은 렌더가 끝나 콜 스택에서 빠진 뒤, 마이크로태스크에서 실행된다. 그 안에서 throw해도 React의 렌더 콜 스택 위가 아니므로, 렌더 경로의 throw만 잡는 ErrorBoundary에는 닿지 않는다. v0에서 세운 "렌더 경로냐 아니냐" 기준을 그대로 적용한 결과다.

## setState가 다시 렌더를 부른다

`setAsyncError`를 호출하면 상태가 업데이트됐으니 React는 그 컴포넌트를 리렌더링한다. 그 리렌더 도중 `throw asyncError`에서 에러가 터지면, 그곳은 지금 렌더링 중인 컴포넌트의 콜 스택 위다. 그래서 ErrorBoundary에게 에러가 전달될 수 있다.

```tsx
if (asyncError) throw asyncError; // 12줄: 재렌더 때 여기서 throw
// ...
  .catch(setAsyncError);          // 19줄: 에러를 state에 담음
```

흐름을 정리하면 이렇다.

1. 데이터를 가져올 때 `useEffect`에서 에러를 잡는다.
2. `setState`로 에러를 업데이트해서 컴포넌트 리렌더링을 일으킨다.
3. 컴포넌트가 렌더링되는 도중 `if (asyncError)`를 만나 에러를 던진다.
4. 그 에러를 부모인 ErrorBoundary가 잡는다.

```sketch
{
  "kind": "flow",
  "caption": "Promise 체인에 갇힌 에러를 state에 담아 재렌더를 일으키고, 그 렌더 도중 다시 던져 경계에 닿게 한다.",
  "steps": [
    { "id": "catch", "label": ".catch", "sub": "에러를 잡음", "note": "아직 체인 안" },
    { "id": "set", "label": "setAsyncError", "sub": "재렌더 요청" },
    { "id": "throw", "label": "렌더 중 throw", "sub": "if (asyncError)" },
    { "id": "eb", "label": "ErrorBoundary", "sub": "fallback 그리기" }
  ],
  "highlight": "throw"
}
```

## 기준은 재렌더가 아니라 렌더 도중

처음 렌더부터 에러를 던지는 컴포넌트도 ErrorBoundary가 잡는지 생각해 봤다. ErrorBoundary가 에러를 잡는 기준은 ((렌더 도중))인 것 같다. 어느 렌더 시점인지는 상황에 따라 다를 뿐이다.

이 예제는 비동기 데이터에 의존하기 때문에, 데이터를 업데이트하고 리렌더링되는 도중에 에러를 던져서 잡을 수밖에 없었다.

> [!tip]
> 재렌더에서 터지는 것은 ErrorBoundary의 성질이 아니라 이 예제의 성질이다. fetch 없이 첫 렌더부터 throw하는 컴포넌트도 ErrorBoundary가 잡는다.

ErrorBoundary 없이 이런 상황에 대응하려면 `if () return ...` 같은 분기를 여러 경우마다 넣어야 해서 코드가 복잡해진다.

## 한눈에 복습

내 말로 다시 설명해 보며 빈칸을 채웠다.

- 왜 class인가: 함수는 결과만 남기고 사라지고, 인스턴스는 React가 쥐고 있다.
- 에러 흐름: `getDerivedStateFromError`의 리턴값을 React가 state에 병합하고, 재렌더하며 fallback을 그린다.
- 끌어올리기: 비동기 에러를 잡아서 state에 담고, 렌더 중에 다시 던져 렌더 경로로 끌어올린다.
- `.catch` 안 throw가 닿지 않는 이유: 렌더 콜 스택이 이미 빠진 뒤라서.
- ErrorBoundary의 기준: "재렌더 중"이 아니라 "렌더 중". 초기 렌더든 재렌더든 상관없다.
- static과 인스턴스 메서드: 렌더 단계는 순수(static), 커밋 단계는 로깅 같은 부수 효과(`componentDidCatch`).

## 한 줄로 정리하면

원래 감지할 수 없는 여러 에러, 예를 들어 비동기 에러를 렌더 파이프라인으로 끌고 와서 던짐으로써 ErrorBoundary가 감지하고 처리할 수 있게 한다.

> [!note]
> 컴포넌트마다 "state에 담고, 렌더 중에 다시 던지는" 두 줄을 반복해야 한다는 번거로움이 남는다. 다음 단계(v2)에서는 `react-error-boundary`의 `showBoundary`(`useErrorBoundary`) 방식으로 이 두 줄을 감춘다. `showBoundary`는 학습용 장치가 아니라 실무에서도 쓰는 표준 패턴이다.
