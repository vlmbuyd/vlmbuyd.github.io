---
title: "null은 타입 바깥 한 곳으로 밀어내기"
description: "이펙티브 타입스크립트 아이템 33. 함께 움직이는 값을 묶어 null을 바깥으로 밀어내는 법과, 같은 발상을 React Suspense에서 찾아본 노트입니다."
date: 2026-10-07T00:30:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "Suspense"]
series: typescript
seriesOrder: 33
motif: ts
color: blue
---
"A가 null이 아니면 B도 null이 아니다" 같은 관계가 개발자 머릿속에만 있으면, 코드를 읽는 사람도 타입 체커도 그 관계를 알 수 없습니다. 이 아이템의 결론은 하나입니다. ==함께 움직이는 값들은 하나로 묶고, null은 그 바깥 한 곳에만 둡니다.==

## null 체크가 곳곳에 퍼지는 이유

`strictNullChecks`를 켜면 null일 수 있는 값을 쓰기 전에 매번 `if`로 좁혀야 합니다. 그런데 이런 체크가 늘어나는 이유는 대부분 값들 사이의 null 관계가 타입에 드러나 있지 않아서입니다. 값이 완전히 null이거나 완전히 non-null이면 다루기 쉽고, 둘이 섞여 있으면 어렵습니다.

## UserPosts: 먼저 만들고 나중에 채우면

사용자 정보와 그 사용자의 게시글을 서버에서 받아 한 객체에 담는 클래스입니다.

```ts
class UserPosts {
  user: UserInfo | null;
  posts: Post[] | null;

  constructor() {
    this.user = null;
    this.posts = null;
  }

  async init(userId: string) {
    return Promise.all([
      async () => (this.user = await fetchUser(userId)),
      async () => (this.posts = await fetchPostsForUser(userId)),
    ]);
  }
}
```

두 요청은 따로 끝나니, 시점에 따라 상태가 네 가지로 갈립니다. 둘 다 없음, user만 있음, posts만 있음, 둘 다 있음입니다. 그러면 모든 메서드가 이 네 상태를 떠안습니다. 메서드를 더할 때마다 null 체크가 따라붙고, null일 때 무엇을 돌려줄지 매번 정해야 하고, 한 곳이라도 빠뜨리면 버그가 됩니다. null 체크의 복잡함이 ((모든 메서드)) 로 스며드는 셈입니다.

## 다 받아온 다음에 만들기

```ts
class UserPosts {
  user: UserInfo;
  posts: Post[];

  constructor(user: UserInfo, posts: Post[]) {
    this.user = user;
    this.posts = posts;
  }

  static async init(userId: string): Promise<UserPosts> {
    const [user, posts] = await Promise.all([fetchUser(userId), fetchPostsForUser(userId)]);
    return new UserPosts(user, posts);
  }

  getUserName() {
    return this.user.name; // null 체크가 필요 없습니다.
  }
}
```

객체가 있다는 것 자체가 user와 posts가 둘 다 있다는 보장이 됩니다. null을 없앤 것이 아니라 안쪽에서 바깥으로 옮긴 것입니다. 클래스 안은 null이 없는 세계가 되고, "아직 없음"은 객체를 만들기 전, `await` 바깥 한 곳에서만 다룹니다.

함수에서도 같습니다. `[number | undefined, number | undefined]`처럼 최솟값과 최댓값을 따로 두면 "한쪽만 없음"도 가능한 타입이 됩니다. `[number, number] | null`로 묶으면 둘 다 있거나 통째로 없거나 둘 중 하나입니다. 덤으로 원래 코드의 `if (!min)`은 min이 0일 때도 참이 되는 버그가 있었는데, 배열로 묶으면 이 버그도 함께 사라집니다.

## React에서 본 같은 패턴

책에는 없는 내용이지만, 읽으면서 `useQuery`가 떠올랐습니다. UserPosts의 메서드마다 null 체크가 붙는 모습이, 컴포넌트마다 `isPending`과 `isError` 분기가 붙는 모습과 닮아 있었습니다.

다만 구분이 필요합니다. `useQuery`의 결과는 `status`를 태그로 가진 태그된 유니온이라, 상태 사이의 관계는 이미 타입에 잘 드러나 있습니다. 문제는 타입 설계가 아니라 **좁히는 분기를 쓰는 곳마다 직접 해야 한다는 것**입니다. 책의 해결책도 타입을 더 정교하게 만드는 것이 아니라 다 준비된 뒤에 만드는 것이었습니다.

```tsx
function UserProfile({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery({ queryKey: ['user', userId], queryFn: () => fetchUser(userId) });
  return <div>{data.name}</div>; // data에서 undefined가 빠졌습니다.
}

<ErrorBoundary fallback={<ErrorView />}>
  <Suspense fallback={<Spinner />}>
    <UserProfile userId="123" />
  </Suspense>
</ErrorBoundary>;
```

데이터가 준비된 뒤에야 컴포넌트가 그려지니, `static async init`으로 다 받은 뒤에 객체를 만드는 것과 같은 발상입니다. 분기가 줄어드는 데서 그치지 않고 ==data의 타입에서 undefined가 빠집니다.== "아직 없음"과 "실패"는 Suspense와 ErrorBoundary라는 바깥 경계에서 한 번만 다룹니다.

책이 말한 주의점도 겹칩니다. 로딩 중에도 일부를 먼저 보여 줘야 한다면 여러 상태를 다룰 수밖에 없습니다. React에서는 Suspense 경계를 잘게 나눠 준비된 부분부터 보여 주는 식으로 풀 수 있습니다.

## 정리

- 한 값의 null 여부가 다른 값과 암묵적으로 이어진 설계는 피합니다.
- 여러 값을 큰 객체로 묶어, 그 객체가 통째로 null이거나 완전히 non-null이 되게 합니다.
- 클래스라면 모든 값이 준비된 뒤에 만들어 완전히 non-null인 클래스로 둡니다.
