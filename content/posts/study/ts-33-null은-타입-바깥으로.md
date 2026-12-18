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
keywords: ["null 밀어내기", "strictNullChecks", "Suspense", "UserPosts"]
---
## 책 내용 정리

- 한 값이 `null`인지가 다른 값이 `null`인지와 암묵적으로 얽혀 있으면 좋은 설계가 아니다.
- 관련된 값을 한 객체로 묶고, 그 객체 전체가 있거나 없도록 만든다. `extent`라면 `[number, number] | undefined`를 반환한다.
- 클래스는 필요한 값을 모두 받은 뒤에 만든다. 그러면 메서드마다 `null`을 검사하지 않아도 된다.
- `strictNullChecks`를 켜면 처음에는 오류가 많이 나지만 `null`과 관련된 문제를 미리 드러내 준다.

"A가 null이 아니면 B도 null이 아니다" 같은 관계가 개발자 머릿속에만 있으면, 코드를 읽는 사람도 타입 체커도 그 관계를 알 수 없다.

> [!tip]
> **함께 움직이는 값들은 하나로 묶고, null은 그 ((바깥 한 곳))에만 둔다.**

### null 체크가 곳곳에 퍼지는 이유

`strictNullChecks`를 켜면 코드 전체에 null 체크 if 문을 잔뜩 넣어야 한다. 그런데 대부분은 값들 사이의 null 관계가 타입에 드러나 있지 않아서 생기는 일이다.

- 값이 완전히 null이거나 완전히 non-null이면 다루기 쉽다.
- null과 non-null이 섞여 있으면 다루기 어렵다.

`strictNullChecks`(아이템 2)는 `null`, `undefined`를 모든 타입에 몰래 포함시킬지 결정하는 옵션이다.

```ts
// 꺼져 있을 때: number에 null이 몰래 포함됨
const x: number = null; // OK

// 켜져 있을 때: null은 명시해야만 허용됨
const x: number = null; // ❌ Type 'null' is not assignable to type 'number'
const y: number | null = null; // OK
```

켜져 있으면 null일 수 있는 값을 쓰기 전에 `if`로 좁히거나 `!`로 단언해야 한다. 이 아이템은 옵션이 켜져 있다는 전제에서 출발한다.

### 모든 메서드가 네 가지 상태를 떠안는다

`UserPosts`를 먼저 만들고 나중에 채우면, 메서드마다 아래처럼 null을 확인해야 한다.

```ts
getUserName() {
  if (!this.user) return ???; // undefined? 빈 문자열? 에러?
  return this.user.name;
}

getPostCount() {
  if (!this.posts) return ???;
  return this.posts.length;
}

getSummary() {
  if (!this.user || !this.posts) return ???; // 둘 다 봐야 하는 경우
  return `${this.user.name}: ${this.posts.length}개`;
}
```

- 메서드를 추가할 때마다 null 체크가 따라붙는다.
- null일 때 무엇을 반환할지 매번 정해야 한다.
- 한 곳이라도 체크를 빠뜨리면 버그가 된다.

> [!warning]
> null 체크의 복잡함이 클래스의 모든 메서드로 스며든다.

다 받아 온 다음에 만들면, 객체가 존재한다는 것 자체가 `user`와 `posts`가 둘 다 있다는 보장이 된다. 상태는 하나뿐이고 메서드 안의 null 체크가 전부 사라진다.

### null을 바깥으로 밀어내기

null을 없앤 게 아니라, 안쪽에서 바깥으로 옮긴 것이다.

```txt
전: UserPosts { user: UserInfo | null, posts: Post[] | null }   ← null이 안쪽 곳곳에 흩어짐
후: UserPosts { user: UserInfo,        posts: Post[] }          ← 안쪽은 전부 확실한 값
    "아직 로딩 중"은 객체가 만들어지기 전(await 전), 바깥 한 곳에서만 다룸
```

- 클래스 안: null이 없는 세계라서 메서드 작성이 쉬워진다.
- 클래스 밖: "아직 없음" 상태를 한 번만 다룬다.

```sketch
{ "kind": "compare", "caption": "null을 없앤 게 아니라, 클래스 안쪽 곳곳에서 객체를 만들기 전 바깥 한 곳으로 옮긴 것입니다.",
  "columns": [
    { "title": "먼저 만들고 채우기", "items": ["user: UserInfo | null", "posts: Post[] | null", "상태 네 가지", "메서드마다 null 체크"] },
    { "title": "다 받은 뒤 만들기", "items": ["user: UserInfo", "posts: Post[]", "상태 하나", "await 바깥에서 한 번"] }
  ],
  "arrow": true, "highlight": 1 }
```

같은 원리를 함수 반환값에 적용하면 `extent`가 된다.

```txt
전: [number | undefined, number | undefined]   // min, max를 따로 관리 → "한쪽만 없음"도 가능한 타입
후: [number, number] | null                     // 하나로 묶음 → 둘 다 있거나, 통째로 없거나
```

### 요약

- 한 값의 null 여부가 다른 값의 null 여부와 암묵적으로 연결된 설계는 피한다.
- 여러 값을 큰 객체로 묶어, 그 객체가 통째로 null이거나 완전히 non-null이 되게 한다. 그러면 사람도 타입 체커도 이해하기 쉬워진다.
- 클래스라면 모든 값이 준비된 뒤에 생성해서 완전히 non-null인 클래스로 만든다.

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

|  | UserPosts (책) | React |
| --- | --- | --- |
| 스며드는 상태 | `user`, `posts`의 null | `isPending`, `isError`, `data`의 undefined |
| 스며드는 곳 | 모든 메서드 | 데이터를 쓰는 모든 컴포넌트 |
| 밀어내는 방법 | 다 받은 뒤 생성 (`static async init`) | 준비된 뒤 렌더링 (`useSuspenseQuery`) |
| "아직 없음"을 다루는 곳 | 객체 생성 전 (`await` 바깥) | `Suspense`, `ErrorBoundary` 경계 |

> [!question]
> 근데 로딩 중에도 일부를 먼저 보여 줘야 한다면?

사용자 정보가 먼저 왔는데 게시글을 다 받아 올 때까지 기다릴 필요는 없다. 그럴 땐 `Suspense` 경계를 나눠서 준비된 부분부터 보여 주면 되겠다.

## 스터디에서 나눈 이야기

이 아이템을 다들 "널을 밖으로 밀어낸다", 또는 "널을 감추지 마라"로 이해했다.

`UserPosts` 예제에서는 생성자가 값을 `null`로 초기화하기 때문에, 유저는 `null`인데 게시글은 있는 경우처럼 상태가 네 가지로 늘어난다. 그만큼 처리할 분기가 많아지니 좋지 않다는 데 의견이 모였고, 값을 다 만든 뒤 주입하자는 방향에 다 같이 공감했다. `Promise.all`로 한꺼번에 받아 오는 부분은 좋다는 평도 있었다.

> [!question]
> 이 아이템, 스스로 설명할 수 있을 만큼 정리가 됐나?

소감은 솔직한 편이었다.

- 한 크루는 null 관련 내용이 아직 머릿속에 체계화되지 않아서 스스로 설명하기 어렵다고 했다.
- 책에 아이템이 많다 보니 아이템끼리 충돌할 수밖에 없고, 결국 정답이 없는 경우도 있을 거라는 의견이 있었다.
- 책의 예제가 전하려는 내용만 담지 않고 불필요한 요소까지 넣어서 애매할 때가 있다는 지적도 나왔다.
- `extent` 예제에서 `0`이 falsy로 처리되는 로직이 이해되지 않아 막혔다는 이야기도 있었다. 그 부분은 넘기고 `UserPosts` 예제를 제대로 이해하는 데 집중했다고 한다.

나는 null을 밖으로 밀어내는 아이디어에서 `Suspense`와 `ErrorBoundary`를 떠올렸다고 공유했다. 컴포넌트 안에서 `useQuery`를 쓰면 `isPending`, `isError`, `isSuccess` 같은 상태와 `data`가 `undefined`인 상태가 생기는데, 이걸 `Suspense`와 `ErrorBoundary`로 컴포넌트 밖으로 밀어내는 것과 비슷하다고 봤다. 다만 딱 맞는 예시가 아닐 수도 있다고 덧붙였다.

> [!conclusion]
> null이 섞인 상태가 여러 갈래로 늘어나지 않도록, 값을 다 만든 뒤에 객체를 만들자는 데 의견이 모였다. 아이템 자체를 어떻게 정리할지는 각자 아직 고민 중이다.
