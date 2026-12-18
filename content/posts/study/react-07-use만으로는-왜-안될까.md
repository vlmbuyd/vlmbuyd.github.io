---
title: "use만으로는 왜 안될까"
description: "use는 createResource의 보일러플레이트를 흡수했지만, Promise를 바깥에서 만들어야 한다는 숙제는 남겼다. 그 숙제가 useSuspenseQuery의 queryKey로 이어지는 과정을 정리했다."
date: 2026-06-18T12:00:00Z
category: study
tags: ["react", "Suspense", "react-query"]
series: react-async
seriesOrder: 7
keyword: use만으로는 왜 안될까?
motif: react
color: rose
---
React 19의 `use`로 v3를 다시 짜면 이렇게 된다.

```tsx
const userPromise = fetchUser(); // 바깥에서 한 번

function UserProfileUse() {
  const user = use(userPromise);
  return <UserCard name={user.name} />;
}
```

동작은 v3와 똑같다. 로딩이면 Promise를 던지고, 에러면 에러를 던지고, resolve되면 값을 돌려준다. 바뀐 것은 동작이 아니라 코드다.

## use가 흡수한 것과 남긴 것

직접 구현했던 보일러플레이트가 사라졌다. `status`의 경우에 따라 값을 반환하거나 던지던 부분도 캡슐화됐고, 상태 선언과 업데이트도 `use` 안에 들어 있다.

하지만 캐싱 관점에서 보면 Promise를 컴포넌트 바깥, 모듈 스코프에서 관리해야 한다는 단점이 그대로 남아 있다.

> [!question]
> 남은 한 줄, `const userPromise = fetchUser()`를 컴포넌트 안으로 옮기면 어떻게 될까?

## 안으로 옮기면 무한 로딩

컴포넌트 안으로 옮기면 v3처럼 무한 로딩이 생긴다. 컴포넌트가 호출될 때마다 Promise가 새로 만들어져서, 렌더링 사이에 상태를 유지하고 쓸 수가 없다.

컴포넌트 호출, Promise pending, fallback, resolve, 다시 컴포넌트 호출, 다시 Promise pending. ==Promise가 유지되지 않는 것이 가장 큰 문제다.== 네트워크 탭에는 요청이 계속 쌓인다.

## 모듈 스코프 캐싱의 두 가지 한계

모듈 스코프에서 데이터를 가져오고 Promise를 관리하면, 그 Promise는 메모리(힙)에 남아서 캐시처럼 쓰인다. 하지만 문제가 두 가지 있다.

- 동적 파라미터가 필요할 때 받을 수 없다. 받으려고 컴포넌트 안에서 호출하면, 호출할 때마다 Promise가 다시 만들어져 캐싱의 이점이 사라지고 무한 로딩이 생긴다.
- 동적 파라미터에 따라 Promise가 여러 개 생겼을 때, 각 Promise를 구별할 고유한 key가 없다. key가 없으면 캐시해 두고 다시 쓸 수 없다.

멤버 카드 열 개를 한 화면에 그린다고 생각해 보면 바로 보인다. 바깥 const는 한 명만 담으니, 열 개 카드가 전부 같은 사람으로 보인다.

두 문제를 함께 풀려면 이 두 가지가 필요하다.

- 함수 안에서 호출되어 동적 파라미터를 받을 수 있어야 한다.
- 여러 Promise 호출을 구분할 수 있는 ((key))가 있어야 한다.

그리고 이것을 라이브러리로 구현한 것이 `useSuspenseQuery`다.

```tsx
const { data: user } = useSuspenseQuery({
  queryKey: ['user', userId],
  queryFn: () => fetchUser(userId),
});
```

## 저장과 요청 정책은 다르다

query 화면에서 fallback은 뜨지 않는데 네트워크 요청은 또 나가는 것을 봤다. 값을 저장하는 것과 언제 다시 요청할지 정하는 것은 서로 다른 일이다.

`use`는 Promise 하나를 받아서 로딩이면 멈추고(Suspense), 에러면 위로 던지고(ErrorBoundary), resolve되면 값을 주는 처리만 한다. React Query는 그 위에서 데이터를 캐시에 넣고 꺼내고, 같은 요청은 다시 쓰고, 낡으면 다시 받아 온다.

`useSuspenseQuery`에 `isLoading`, `isError` 분기가 없는 이유도 여기에 있다. Promise의 상태에 따라 로딩과 에러를 던지고, 그 처리는 부모인 Suspense와 ErrorBoundary가 맡기 때문이다.
