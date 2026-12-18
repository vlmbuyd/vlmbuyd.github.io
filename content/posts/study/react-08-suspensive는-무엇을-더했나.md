---
title: "Suspensive는 무엇을 더했나"
description: "useSuspenseQuery를 SuspenseQuery 컴포넌트로 바꾸면 데이터 의존과 로딩, 에러의 경계가 트리 모양으로 드러난다. 선언적이라는 말의 뜻과 그 대가, 에러가 왜 위로 올라가는지까지 정리했다."
date: 2026-06-19T12:00:00Z
category: study
tags: ["react", "Suspense", "Suspensive"]
series: react-async
seriesOrder: 8
keywords: ["선언적", "트리 구조", "Suspensive"]
motif: react
color: rose
---
`useSuspenseQuery`를 복습하며 시작했다.

복습을 이끈 질문은 이것이었다. `useQuery`에는 `isLoading`과 `isError`가 있는데 `useSuspenseQuery`에는 없다. 그렇다면 로딩과 에러 분기는 누가 어디서 대신 할까.

원래는 `use`에서 에러와 로딩을 throw하고, 부모 ErrorBoundary와 Suspense가 받아 처리한다. `use`의 한계를 보완한 것이 `useSuspenseQuery`다. queryKey로 캐시해서 무한 로딩 문제를 풀었고, 그래서 함수 컴포넌트 안에서 호출하며 동적 파라미터도 받을 수 있다. 로딩과 에러 분기도 `useSuspenseQuery` 안에서 `use`처럼 throw하고 있다.

> [!note]
> 던지는 방식은 `use`와 같다. 로딩이면 Promise를, 에러면 Error를 던지고, 부모 Suspense와 ErrorBoundary가 받는다. `useSuspenseQuery`가 더한 것은 queryKey 캐시뿐이라, 컴포넌트 안에서 불러도 무한 로딩이 나지 않고 동적 파라미터를 받을 수 있다. 남은 질문은 그 throw를 "어디서 받을지"를 트리로 표현하면 무엇이 좋아지느냐였고, 그게 v4다.

> [!question]
> user는 0.5초, posts는 3초 걸린다면? user를 먼저 보여 줄 수 있을까?

## 먼저 온 것부터 보여 주기

먼저 두 hook을 한 컴포넌트에 둔 코드를 봤다.

```tsx
// 한 컴포넌트에 두 hook, 한 덩어리로 묶인다
const { data: user } = useSuspenseQuery(...);
const { data: posts } = useSuspenseQuery({ queryKey: ['posts', user.id], ... });
```

한 컴포넌트에서 두 Promise를 한꺼번에 쓰면, 둘 다 끝날 때까지 한 덩어리로 fallback이 뜬다. posts를 나중에 받아도 되는 경우라면 컴포넌트를 나눠서, posts를 받아오는 동안 user를 먼저 보여 주면 된다.

처음엔 hook으로는 이게 안 된다고 생각했다. 그런데 hook으로 관리할 때도 컴포넌트별로 나누면 먼저 온 것을 먼저 보여 줄 수 있다. 다만 자식 컴포넌트를 손으로 만들고 id를 props로 내려야 해서 덜 선언적이다. 그걸 `<SuspenseQuery>`로 한 꺼풀 추상화한 것이다.

> [!note]
> 처음에는 "hook이면 무조건 한 덩어리"라고 적었다가 스스로 바로잡았다. 자식 컴포넌트로 나누면 hook 버전도 같은 단위로 로딩을 쪼갤 수 있다. 그러니 차이는 쪼갤 수 있느냐가 아니라, ((분리를 손으로 하느냐)) 트리로 선언하느냐에 있다. hook 버전은 `Posts({ userId })` 같은 자식 컴포넌트를 따로 만들고 `user.id`를 props로 내려야 하고, `<SuspenseQuery>`는 그 분리를 트리 안에 그대로 적는다.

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

```sketch
{
  "kind": "compare",
  "caption": "user가 0.5초, posts가 3초 걸릴 때 한 덩어리로 묶으면 3초를 다 기다리고, 경계를 나누면 user부터 보인다.",
  "columns": [
    { "title": "hook 한 덩어리", "items": ["fallback 하나", "3초 뒤 한꺼번에 표시"] },
    { "title": "SuspenseQuery 트리", "items": ["0.5초에 UserCard", "posts만 스켈레톤", "3초 뒤 PostList"] }
  ],
  "arrow": false
}
```

## 선언적이라는 것

복잡한 로직은 캡슐화해서 숨기고(How), 무엇을 하는지(What)는 경계에 드러내서 명시적으로 관리하는 것이다.

선언적이라는 것은 ==컴포넌트의 시그니처와 트리 모양만 보고도== 흐름과 각 컴포넌트의 책임을 파악할 수 있다는 뜻인 것 같다.

같은 정보를 알려면 몇 군데를 봐야 하는지로 비교해 보면 차이가 분명하다. 트리 버전은 한 파일에서 들여쓰기만 따라가면 데이터 의존과 로딩, 에러 경계가 다 보인다. hook 버전은 컴포넌트를 하나씩 열어서 머릿속으로 다시 조립해야 한다.

> [!tip]
> 자식은 성공했을 때의 로직에만 집중하고, 로딩과 에러는 경계에 맡긴다. 그래서 자식은 단순해지고, 의존과 경계는 트리 모양만 보고 읽힌다. ==읽는 쪽의 명시성과 쓰는 쪽의 단순함==을 둘 다 챙기는 것이 이 정의의 핵심이다.

## Suspensive가 더한 것

Suspensive가 ErrorBoundary와 Suspense 위에 더한 것은 ((트리 구조를 통한 선언성))이다. 컴포넌트 사이의 데이터 의존성과 로딩, 에러의 경계를 트리 구조로 보여 줘서 더 명시적인 코드를 쓸 수 있게 됐다.

`useSuspenseQuery`(hook)를 `<SuspenseQuery>`(컴포넌트)로 바꾸면, 데이터를 가져오는 일이 트리의 한 노드가 된다. 그 덕분에 데이터 의존과 로딩, 에러 경계를 트리 모양 그대로 읽을 수 있다.

> [!note]
> 빠짐없이 꼽자면 ErrorBoundaryGroup도 Suspensive가 더한 것이다. 여러 ErrorBoundary를 하나로 묶어 한 번에 reset할 수 있게 해 준다. 핵심 질문의 답에서는 부차적인 것이라 뺐다.

## 선언적으로 가는 대가

왜 선언적으로 가져가려고 할까. 트리 구조로 데이터 사이의 의존성이나 컴포넌트 사이의 에러, 로딩 경계를 명시적으로 파악할 수 있기 때문이다.

대신 에러와 로딩 상태를 하나의 선언적 모델로 다 처리할 수는 없다. 이벤트 핸들러나 렌더 밖 비동기에서 난 에러는 다룰 수 없다. 이건 지금까지 본 모든 에러 처리 방식에서 공통으로 못 잡던 에러라, 선언적 모델이 새로 만든 한계는 아니다.

> [!question]
> 처음에는 이 트레이드오프를 "선언적 모델은 이벤트 에러를 못 잡는다"로 좁게 들었다. 그래서 되물었다. 그 트레이드오프는, 특히 이벤트 에러는, 지금까지 다룬 모든 에러 처리 방식에서 못 잡는 것 아닌가?

> [!note]
> 그 반박이 맞다. 이벤트 에러를 못 잡는 것은 v1부터 v4까지 공통이다. 그래서 이 트레이드오프의 정확한 뜻은 "새 한계가 생겼다"가 아니라 "선언적 모델 하나로 모든 경우를 덮을 수는 없다"이다. 선언적 경계는 렌더 도중에 난 에러만 덮으니, 이벤트 핸들러와 렌더 밖 비동기에는 try/catch 같은 명령형 처리나 `showBoundary`를 함께 써야 한다.

그리고 상태가 fallback 렌더와 정상 렌더 두 가지뿐이라, 명령형 방식의 장점인 세밀한 처리가 어렵다.

> [!tip]
> 결과가 "정상 화면 아니면 fallback" 둘뿐이라는 뜻이다. 에러마다 다르게 대응하거나, 일부만 기본값으로 메우고 나머지는 보여 주는 식의 처리는 명령형이 더 잘한다.

## 부모가 에러를 떠안는 건 제어 역전일까

자식이 부모에게 책임을 넘기는 방식이 React의 하향식 데이터 흐름과 반대라서, 제어의 역전처럼 보였다.

그런데 기본 try/catch에서 throw로 에러를 던질 때도, 에러는 원래 콜 스택 위의 호출자에게 전달된다. 그러니 React가 특별히 에러를 상향식으로 설계한 것이 아니다. 기존의 에러 처리 메커니즘을 유지하면서 더 선언적으로 관리하려고 고민한 결과다.

이 문장을 쓰다가 질문이 하나 더 생겼다. 그럼 에러는 애초에 왜 상향식으로 설계됐을까?

> [!note]
> 에러가 난 함수는 보통 그 에러를 어떻게 수습할지 모른다. 재시도할지, 기본값을 쓸지, 화면을 바꿀지는 그 함수를 부른 쪽이 가진 맥락이다. 그래서 "여기서는 정할 수 없으니 맥락을 더 가진 호출자에게 올려 보낸다"가 합리적이다. 아래로 보내는 것은 말이 되지 않는다. 아래는 이미 실패한 구현 세부일 뿐이다.
>
> ErrorBoundary도 같은 철학이다. 트리에서 위쪽에 있는 부모가 "이 영역이 실패하면 어떤 fallback을 보일지"라는 맥락을 쥐고 있으니 거기서 받게 한 것이다. 콜스택의 호출자가 트리의 부모로 바뀌었을 뿐이다.

그동안 지역적으로 처리하던 try/catch를 조금 더 확장해서, 컴포넌트 단위에서 관리하도록 바꾼 것이다.

## 남은 질문

발표를 준비하며 하나가 더 남았다. 핸들러 안의 try/catch는 어떻게 선언적으로 관리할 수 있을까. TanStack Query의 `mutate` 안에 캡슐화해서 관리하는 쪽으로 정리했다.

아직 풀지 못한 질문도 적어 두었다.

- 의존이 한 겹 더 깊어지면(user, posts, comments) hook 버전과 트리 버전의 차이는 어떻게 더 벌어질까?
- ErrorBoundary는 왜 하필 class일까. 콜스택 문제만 푸는 것이라면 전역 컨텍스트 같은 설계도 가능했을 텐데, 왜 트리 위치를 가진 class 컴포넌트였을까?
- 한 컴포넌트에서 여러 종류의 Promise를 던지면 Suspense는 그것들을 구분할까? 여러 데이터의 정체성은 queryKey 층이 책임지는 것일까?
- queryKey를 `['user', Math.random()]`으로 바꿔 매번 캐시를 못 찾는 모습을 직접 확인하고, queryKey가 안정적이어야 하는 이유를 한 문장으로 적어 보기.
- 맨 나중의 보너스로 `React.lazy`. 같은 throw와 Suspense 구조에 데이터 대신 컴포넌트 코드를 얹은 응용이다.

## 한 줄로 정리하면

Suspensive는 비동기를 선언적으로 처리하려고 트리 구조를 택했다. 전통적인 try/catch의 상향식 에러 처리 맥락을 유지하면서, 쓰는 곳과 호출하는 곳의 책임을 분명하게 나눠서 이를 이뤘다.

## 스터디에서 나눈 이야기

중간 발표 뒤에 한 크루가 물었다. Suspense나 ErrorBoundary는 왜 컴포넌트를 감싸는 방식을 택했을까. 자식이 부모에게 책임을 넘기는 모양이라, 하향식 흐름을 거스르는 제어 역전(IOC)처럼 보인다는 질문이었다.

그 자리에서는 처리가 복잡해져서 위로 올린 것이라고 생각한다고만 답했다. 위의 "부모가 에러를 떠안는 건 제어 역전일까"는 이 질문을 다시 붙잡고 정리한 내용이다.

> [!conclusion]
> 지금 다시 답한다면 이렇다. 위로 보내는 것은 throw가 원래 하던 일이라 React가 새로 만든 것이 아니다. React가 새로 한 일은 그 에러를 트리의 어느 위치에서 받을지를 컴포넌트 자리로 선언하게 한 것이다. 지역적으로 쓰던 try/catch를 컴포넌트 단위로 넓힌 셈이다.

