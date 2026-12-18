---
title: "Suspensive는 무엇을 더했나"
description: "useSuspenseQuery를 SuspenseQuery 컴포넌트로 바꾸면 데이터 의존과 로딩, 에러의 경계가 트리 모양으로 드러난다. 선언적이라는 말의 뜻과 그 대가, 에러가 왜 위로 올라가는지까지 정리했다."
date: 2026-06-19T12:00:00Z
category: study
tags: ["react", "Suspense", "Suspensive"]
series: react-async
seriesOrder: 8
keyword: Suspensive는 무엇을 더했나?
motif: react
color: rose
---
`useSuspenseQuery`를 복습하며 시작했다.

원래는 `use`에서 에러와 로딩을 throw하고, 부모 ErrorBoundary와 Suspense가 받아 처리한다. `use`의 한계를 보완한 것이 `useSuspenseQuery`다. queryKey로 캐시해서 무한 로딩 문제를 풀었고, 그래서 함수 컴포넌트 안에서 호출하며 동적 파라미터도 받을 수 있다. 로딩과 에러 분기도 `useSuspenseQuery` 안에서 `use`처럼 throw하고 있다.

> [!question]
> user는 0.5초, posts는 3초 걸린다면? user를 먼저 보여 줄 수 있을까?

## 먼저 온 것부터 보여 주기

한 컴포넌트에서 두 Promise를 한꺼번에 쓰면, 둘 다 끝날 때까지 한 덩어리로 fallback이 뜬다. posts를 나중에 받아도 되는 경우라면 컴포넌트를 나눠서, posts를 받아오는 동안 user를 먼저 보여 주면 된다.

처음엔 hook으로는 이게 안 된다고 생각했다. 그런데 hook으로 관리할 때도 컴포넌트별로 나누면 먼저 온 것을 먼저 보여 줄 수 있다. 다만 자식 컴포넌트를 손으로 만들고 id를 props로 내려야 해서 덜 선언적이다. 그걸 `<SuspenseQuery>`로 한 꺼풀 추상화한 것이다.

```tsx
<Suspense fallback={<UserSkeleton />}>
  <SuspenseQuery queryKey={['user']} queryFn={fetchUser}>
    {({ data: user }) => (
      <>
        <UserCard user={user} />
        <Suspense fallback={<PostsSkeleton />}>
          <SuspenseQuery queryKey={['posts', user.id]} queryFn={() => fetchPosts(user.id)}>
            {({ data: posts }) => <PostList posts={posts} />}
          </SuspenseQuery>
        </Suspense>
      </>
    )}
  </SuspenseQuery>
</Suspense>
```

## 선언적이라는 것

복잡한 로직은 캡슐화해서 숨기고(How), 무엇을 하는지(What)는 경계에 드러내서 명시적으로 관리하는 것이다.

선언적이라는 것은 ==컴포넌트의 시그니처와 트리 모양만 보고도== 흐름과 각 컴포넌트의 책임을 파악할 수 있다는 뜻인 것 같다.

## Suspensive가 더한 것

Suspensive가 ErrorBoundary와 Suspense 위에 더한 것은 ((트리 구조를 통한 선언성))이다. 컴포넌트 사이의 데이터 의존성과 로딩, 에러의 경계를 트리 구조로 보여 줘서 더 명시적인 코드를 쓸 수 있게 됐다.

## 선언적으로 가는 대가

왜 선언적으로 가져가려고 할까. 트리 구조로 데이터 사이의 의존성이나 컴포넌트 사이의 에러, 로딩 경계를 명시적으로 파악할 수 있기 때문이다.

대신 에러와 로딩 상태를 하나의 선언적 모델로 다 처리할 수는 없다. 이벤트 핸들러나 렌더 밖 비동기에서 난 에러는 다룰 수 없다. 이건 지금까지 본 모든 에러 처리 방식에서 공통으로 못 잡던 에러라, 선언적 모델이 새로 만든 한계는 아니다.

그리고 상태가 fallback 렌더와 정상 렌더 두 가지뿐이라, 명령형 방식의 장점인 세밀한 처리가 어렵다.

## 부모가 에러를 떠안는 건 제어 역전일까

자식이 부모에게 책임을 넘기는 방식이 React의 하향식 데이터 흐름과 반대라서, 제어의 역전처럼 보였다.

그런데 기본 try/catch에서 throw로 에러를 던질 때도, 에러는 원래 콜 스택 위의 호출자에게 전달된다. 그러니 React가 특별히 에러를 상향식으로 설계한 것이 아니다. 기존의 에러 처리 메커니즘을 유지하면서 더 선언적으로 관리하려고 고민한 결과다.

그동안 지역적으로 처리하던 try/catch를 조금 더 확장해서, 컴포넌트 단위에서 관리하도록 바꾼 것이다.

## 남은 질문

발표를 준비하며 하나가 더 남았다. 핸들러 안의 try/catch는 어떻게 선언적으로 관리할 수 있을까. TanStack Query의 `mutate` 안에 캡슐화해서 관리하는 쪽으로 정리했다.

## 한 줄로 정리하면

Suspensive는 비동기를 선언적으로 처리하려고 트리 구조를 택했다. 전통적인 try/catch의 상향식 에러 처리 맥락을 유지하면서, 쓰는 곳과 호출하는 곳의 책임을 분명하게 나눠서 이를 이뤘다.
