---
title: "use만으로는 왜 안될까"
description: "use는 createResource의 보일러플레이트를 흡수했지만, Promise를 바깥에서 만들어야 한다는 숙제는 남겼다. 그 숙제가 useSuspenseQuery의 queryKey로 이어지는 과정을 정리했다."
date: 2026-06-18T12:00:00Z
category: study
tags: ["react", "Suspense", "react-query"]
series: react-async
seriesOrder: 7
keywords: ["use 훅", "queryKey", "캐시 정책"]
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

이 단계는 `use`, cache, query 세 개의 탭으로 나눠 실습했다. `use` 탭에서는 v3의 `createResource.ts`와 `UserProfileUse.tsx`를 나란히 보고, cache 탭에서는 Promise를 렌더 안에서 만들 때 무슨 일이 나는지 보고, query 탭에서는 `useSuspenseQuery`의 캐시와 다시 요청하는 모습을 봤다.

## use가 흡수한 것과 남긴 것

직접 구현했던 보일러플레이트가 사라졌다. `status`의 경우에 따라 값을 반환하거나 던지던 부분도 캡슐화됐고, 상태 선언과 업데이트도 `use` 안에 들어 있다.

하지만 캐싱 관점에서 보면 Promise를 컴포넌트 바깥, 모듈 스코프에서 관리해야 한다는 단점이 그대로 남아 있다.

> [!note]
> `use`가 흡수하지 못하고 남긴 일은 "Promise를 바깥에서 한 번 만들어 같은 참조를 유지하는 일"이다. 이 참조를 어디에 어떻게 붙들어 둘지가 다음 단계의 입구가 된다.

> [!question]
> 남은 한 줄, `const userPromise = fetchUser()`를 컴포넌트 안으로 옮기면 어떻게 될까?

## 안으로 옮기면 무한 로딩

컴포넌트 안으로 옮기면 v3처럼 무한 로딩이 생긴다. 컴포넌트가 호출될 때마다 Promise가 새로 만들어져서, 렌더링 사이에 상태를 유지하고 쓸 수가 없다.

컴포넌트 호출, Promise pending, fallback, resolve, 다시 컴포넌트 호출, 다시 Promise pending. ==Promise가 유지되지 않는 것이 가장 큰 문제다.== 네트워크 탭에는 요청이 계속 쌓인다.

```tsx
const user = use(inline ? fetchUser() : stablePromise);
// inline이 true면 렌더할 때마다 새 Promise
```

> [!warning]
> 처음에는 "Promise 값이 초기화된다"고 적었다. 정확히는 저장된 것이 애초에 없다. 렌더 안에서 만든 Promise는 렌더할 때마다 새 객체로 태어나고, `use`는 매번 새 pending을 던진다. 결과를 볼 새도 없이 다음 렌더가 또 새 Promise를 만들기 때문에 fallback이 영원히 사라지지 않는다.

## 모듈 스코프 캐싱의 두 가지 한계

모듈 스코프에서 데이터를 가져오고 Promise를 관리하면, 그 Promise는 메모리(힙)에 남아서 캐시처럼 쓰인다. 하지만 문제가 두 가지 있다.

- 동적 파라미터가 필요할 때 받을 수 없다. 받으려고 컴포넌트 안에서 호출하면, 호출할 때마다 Promise가 다시 만들어져 캐싱의 이점이 사라지고 무한 로딩이 생긴다.
- 동적 파라미터에 따라 Promise가 여러 개 생겼을 때, 각 Promise를 구별할 고유한 key가 없다. key가 없으면 캐시해 두고 다시 쓸 수 없다.

> [!note]
> "힙에 남아 캐시가 된다"는 말은 맞지만, 찾아볼 수 있는 캐시 자료구조가 생긴 것은 아니다. 변수 하나가 Promise 객체의 참조를 붙들고 있을 뿐이다. 칸이 하나뿐이고 이름표도 없는 캐시라고 보면 된다.

멤버 카드 열 개를 한 화면에 그린다고 생각해 보면 바로 보인다. 바깥 const는 한 명만 담으니, 열 개 카드가 전부 같은 사람으로 보인다.

```tsx
{ids.map((id) => <UserCard userId={id} />)}
// 바깥 const 하나로는 열 장 모두 같은 사람
```

컴포넌트는 props로 다른 값을 꽂아 쓰는 재사용 틀인데, 데이터를 바깥 const 하나에 박아 두면 그 틀과 어긋난다.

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

그때 내 말로는 이렇게 적었다. 둘은 다르다(저장과 요청 정책). `use`는 Promise를 받아서 어떻게 처리할지만 알고, 그 외의 정책은 React가 하는 것 같다.

> [!warning]
> 정책을 맡는 것은 React가 아니라 React Query다. `use`는 React가 준 기반 장치(인프라)이고, 캐시를 둘지, 데이터가 낡았는지(`staleTime`), 실패하면 다시 시도할지(`retry`) 같은 결정은 그 위에 얹힌 별도 라이브러리의 층이다. fallback 없이 요청만 다시 나간 것은 캐시에서 값을 바로 보여 주고, 기본값 `staleTime: 0` 때문에 뒤에서 새로 받아 오는(stale-while-revalidate) 모습이었다.

`use`는 Promise 하나를 받아서 로딩이면 멈추고(Suspense), 에러면 위로 던지고(ErrorBoundary), resolve되면 값을 주는 처리만 한다. React Query는 그 위에서 데이터를 캐시에 넣고 꺼내고, 같은 요청은 다시 쓰고, 낡으면 다시 받아 온다.

```sketch
{
  "kind": "layers",
  "caption": "use는 던지고 받는 기반 장치이고, 언제 저장하고 다시 요청할지는 그 위의 React Query가 정한다.",
  "layers": [
    { "label": "정책 (React Query)", "items": ["queryKey 캐시", "staleTime", "retry", "중복 요청 재사용"] },
    { "label": "인프라 (React)", "items": ["use", "Suspense", "ErrorBoundary"], "note": "던지고 받기만 한다" }
  ],
  "arrow": "none"
}
```

`useSuspenseQuery`에 `isLoading`, `isError` 분기가 없는 이유도 여기에 있다. Promise의 상태에 따라 로딩과 에러를 던지고, 그 처리는 부모인 Suspense와 ErrorBoundary가 맡기 때문이다.

## 남은 실험

queryKey는 Promise마다 붙는 ==이름표 역할==을 한다. 그래서 이름표를 일부러 망가뜨려 보는 실험이 다음 차례다.

> [!question]
> queryKey를 `['user', Math.random()]`으로 바꾸면 어떻게 될까? 예측은 이렇다. 렌더할 때마다 다른 이름표가 붙으니 항상 캐시를 못 찾고, 매번 새 요청과 suspend가 일어나 cache 탭에서 본 "깨진" 모습과 같아질 것이다. 아직 직접 돌려 보지 못했다. `staleTime`을 `Infinity`로 두면 무엇이 달라지는지도 남은 질문이다.

## 스터디에서 나눈 이야기

중간 발표는 이 단계까지 공부한 상태에서 했다. try/catch에서 시작해 ErrorBoundary, Suspense(throw-promise)를 거쳐 `use`, cache, query까지 네 단계로 나눠 설명했다. 마지막 단계에서는 같은 `UserProfile`을 세 가지로 보여 줬다.

```tsx
function UserProfile() {
  const user = use(userPromise); // 바깥에서 한 번 만든 Promise
  return <div>{user.name}</div>;
}

function UserProfile({ id }) {
  const user = use(fetchUser(id)); // 렌더마다 새 Promise, 영원히 pending, 무한 로딩
  return <div>{user.name}</div>;
}

function UserProfile({ id }) {
  const { data: user } = useSuspenseQuery({
    queryKey: ["user", id],          // id별 고유 key, 같은 키면 캐시된 결과를 다시 씀
    queryFn: () => fetchUser(id),    // 컴포넌트 안에서 호출하니 id를 받을 수 있음
  });
  return <div>{user.name}</div>;
}
```

`use`가 어디의 문법이냐는 질문이 나왔다. React 19 문법이고, Promise나 Context 같은 데이터를 읽어 오는 훅이라고 답했다.

피드백은 점수와 함께 받았다. 나는 스스로에게 2점을 줬다. 매끄럽게 나만의 문장으로 설명하지 못했고, 흐름에서 더 나아가 "선언적"이라는 핵심 질문을 깊이 고민하지 못했고, 주어진 내용을 학습하기에 급급했다는 이유였다. 다른 크루들은 2점과 2.5점을 줬다. 한 크루는 흐름에 따른 설명은 이해가 잘 됐지만 짧은 시간에 전하기에는 내용이 많았다고 했다. 다른 크루는 왜 등장했는지에 대한 배경은 잘 이해됐지만, Suspense에서 갑자기 `use`로 넘어가는 부분부터 이해가 어려웠다고 했다.

개선 제안은 두 가지였다.

- 내용을 더 좁게 가져가서 "왜?"라는 의문을 계속 던져 보면 좋겠다. 나온 배경을 공부하다 보니 배꼽이 조금 더 커진 느낌이다.
- ErrorBoundary와 Suspense는 개념이 잡힌 것 같은데, 네 번째 단계의 이해도는 낮아 보인다. 단계별로 왜 등장했는지를 중심으로 보면 좋겠다.

> [!conclusion]
> 발표 직후 스스로 적은 추가 학습 목록은 두 가지였다. `useSuspenseQuery`에서 `<SuspenseQuery />` 트리 구조로 넘어가는 흐름을 아직 공부하지 못했고, try/catch부터 `<SuspenseQuery />`까지 전체 흐름을 다시 정돈해야 한다. 이 글의 `use`, cache, query 정리와 다음 글의 Suspensive 정리가 그 숙제를 푼 기록이다.
