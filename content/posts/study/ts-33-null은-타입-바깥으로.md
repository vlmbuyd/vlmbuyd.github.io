---
title: "null은 타입 바깥 한 곳으로 밀어내기"
description: "이펙티브 타입스크립트 아이템 33"
date: 2026-10-07T00:30:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "Suspense"]
series: typescript
seriesOrder: 33
motif: ts
color: blue
---
## 책 내용 정리

- 한 값이 `null`인지가 다른 값이 `null`인지와 암묵적으로 얽혀 있으면 좋은 설계가 아니다.
- 관련된 값을 한 객체로 묶고, 그 객체 전체가 있거나 없도록 만든다. `extent`라면 `[number, number] | undefined`를 반환한다.
- 클래스는 필요한 값을 모두 받은 뒤에 만든다. 그러면 메서드마다 `null`을 검사하지 않아도 된다.
- `strictNullChecks`를 켜면 처음에는 오류가 많이 나지만 `null`과 관련된 문제를 미리 드러내 준다.

<!-- /책 내용 정리 -->

뭘 말하고 싶은지 눈에 잘 안 들어온다… ㅎㅎ 일단 예제부터 다시 정리해 봤다.

## UserPosts를 먼저 만들고 나중에 채우기

사용자 정보와 그 사용자가 쓴 게시글을 서버에서 받아 와서 `UserPosts`에 담는다. 일단 둘 다 `null`로 두고, 요청이 끝나는 대로 하나씩 채우려고 한다.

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

위 코드에는 한 가지 문제가 있다. `Promise.all`에 `async` 함수 두 개를 그대로 넘겨서 실제로는 요청이 시작되지 않는다. 두 함수를 호출하고 각각의 반환값을 넘겨야 한다.

두 요청을 시작했다고 해도 어느 쪽이 먼저 끝날지 모르니, `UserPosts`의 상태는 네 가지가 될 수 있다.

| 언제 | user | posts |
| --- | --- | --- |
| 객체를 막 만들었을 때 | `null` | `null` |
| 사용자 정보만 받아 왔을 때 | 있음 | `null` |
| 게시글만 받아 왔을 때 | `null` | 있음 |
| 둘 다 받아 왔을 때 | 있음 | 있음 |

책에선 `getUserName()` 안을 `// ...?`로 비워 뒀는데, 막상 여기에 뭘 써야 할지 애매하다.

> [!question]
> 아직 `user`가 없으면 뭘 반환하지? `undefined`? 빈 문자열? 에러를 던져야 하나?

게시글 수를 구할 때도 똑같은 고민을 해야 한다. 사용자 이름과 게시글 수를 같이 보여 주려면 둘 다 확인해야 하고, `strictNullChecks`를 켜 뒀다면 하나라도 빼먹었을 때 타입 오류가 난다.

## 다 받아 온 다음에 만들기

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

이제 `await UserPosts.init('123')`으로 객체를 받아 왔다면 사용자 정보랑 게시글이 둘 다 있다. `getUserName()`에서는 그냥 `this.user.name`을 반환하면 된다.

‘아직 받아 오지 못했다’는 상태는 여전히 있다. 다만 객체를 만들기 전에 한 번만 다루면 되니 메서드를 추가할 때마다 `null`을 확인할 필요가 없다. 이걸 두고 ==null을 바깥으로 밀어낸다==고 한 거구나.

최솟값과 최댓값을 구하는 `extent`도 마찬가지다. 빈 배열이면 둘 다 없을 텐데 `[number | undefined, number | undefined]`로 쓰면 최솟값만 있고 최댓값은 없는 경우까지 허용한다. `[number, number] | null`로 쓰면 딱 두 경우만 표현할 수 있다.

덤으로 `if (!min)`은 최솟값이 `0`일 때도 참이라 값을 덮어썼는데, `if (!minMax)`로 배열이 있는지 확인하면 `[0, 1]`도 제대로 구분한다.

## 읽다가 떠오른 useQuery

여기부터는 책을 읽다가 든 생각이다. 메서드마다 `null`을 확인하는 게 컴포넌트마다 `isPending`이랑 `isError`를 확인하는 거랑 비슷해 보였다.

다시 생각해 보니 `useQuery`의 반환 타입은 이미 `status`로 구별할 수 있는 유니온이다. 로딩 중일 때, 에러가 났을 때, 성공했을 때 `data`가 어떤 타입인지 알 수 있다. 그래도 데이터를 쓰는 컴포넌트마다 같은 분기를 작성해야 한다는 점은 닮았다.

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

`useSuspenseQuery`를 쓰면 `UserProfile`에서 바로 `data.name`을 쓸 수 있다. ==data의 타입에서 undefined가 빠진다.== 처음 데이터를 불러오는 동안에는 `Suspense`가 `Spinner`를 보여 주고, 데이터를 받지 못한 채 요청이 실패하면 `ErrorBoundary`가 처리한다.

> [!question]
> 근데 로딩 중에도 일부를 먼저 보여 줘야 한다면?

사용자 정보가 먼저 왔는데 게시글을 다 받아 올 때까지 기다릴 필요는 없다. 그럴 땐 `Suspense` 경계를 나눠서 준비된 부분부터 보여 주면 되겠다.
