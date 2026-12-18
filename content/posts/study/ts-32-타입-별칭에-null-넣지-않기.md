---
title: "타입 별칭에 null이나 undefined 넣지 않기"
description: "이펙티브 타입스크립트 아이템 32"
date: 2026-10-07T09:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "타입 설계"]
series: typescript
seriesOrder: 32
motif: ts
color: blue
keywords: ["타입 별칭", "null", "NullableUser"]
---
## 책 내용 정리

- 타입 별칭에 `null`이나 `undefined`를 넣지 않는다. 이름만 보고는 값이 없을 수 있다는 걸 알기 어렵다.
- 값이 없을 수 있는 자리에서는 `User | null`처럼 그 자리에 드러낸다.
- 꼭 별칭에 넣어야 한다면 `NullableUser`처럼 이름에 드러낸다.
- 이 규칙은 별칭의 가장 바깥에만 해당한다. 객체의 속성이 `null`일 수 있는 것은 괜찮다.

일반적으로 타입 별칭에는 `null`이나 `undefined`를 넣지 않는 것이 좋다. 개발자는 `User`라는 타입명을 보면 보통 '사용자'라고 가정하지, '사용자일 수도 있다'고 생각하지는 않는다. 타입 별칭에 `null`을 꼭 넣어야 한다면 타입명에 드러내 주는 것이 좋다.

> [!quote]
> 그러나 User | null 형태가 더 명확하고 널리 사용되는 문법입니다.
> (p. 197)

> [!tip]
> - `type User = {...} | null`처럼 정의하면 읽는 사람은 `User`를 보고 사용자가 확실히 있다고 생각한다. 그래서 `user?.id`에 `?.`가 왜 필요한지 헷갈린다.
> - `null`이 필요하면 쓰는 곳에서 `User | null`로 적는 게 좋다. 별칭에 꼭 넣어야 한다면 `NullableUser`처럼 이름에서 드러나게 한다.
> - 이 규칙은 별칭의 최상위에만 해당한다. 객체 안의 속성에 `Date | undefined`를 쓰는 건 괜찮다.

> [!note]
> 속성이 비어 있을 수 있다는 걸 표현하는 방법은 `lastLogin: Date | undefined`와 `lastLogin?: Date` 두 가지다. 앞의 것은 속성 키는 꼭 있어야 하고 값만 `undefined`일 수 있다는 뜻이고, 뒤의 것은 키 자체를 빼도 된다는 뜻이다. `exactOptionalPropertyTypes`를 켜면 둘의 차이를 타입스크립트가 엄격하게 구분한다.

<!-- /책 내용 정리 -->

내가 `User`라는 타입을 보면 당연히 ‘사용자’라고 생각하지, ‘사용자일 수도 있다’고 생각하진 않을 것 같다.

```ts
type User = { id: string; name: string } | null;

function greet(user: User) {
  return user?.name; // 왜 ?.가 필요한지 읽는 사람은 헷갈립니다
}
```

`greet`만 읽다 보면 `user.name`에 왜 굳이 `?.`를 붙였는지 모르겠다. `User`를 찾아가 봐야 아, `null`일 수도 있구나 싶다.

## 별칭에 null이 꼭 필요하다면

책에서는 타입 이름에 `null`일 수 있다는 걸 명시해 주라고 한다.

```ts
type NullableUser = { id: string; name: string } | null;
```

> [!question]
> 근데 197쪽에서는 `User | null`로 쓰는 게 더 명확하고 많이 쓰인다는데… 그래서 어떻게 하라는겨?

일단 `User`에는 사용자 정보만 두고, 사용자가 없을 수도 있는 함수에서 `User | null`로 받자.

```ts
function greet(user: User | null) {
  return user?.name;
}
```

이렇게 써 놓으면 함수 선언만 봐도 `?.`가 왜 붙었는지 알 수 있다. 굳이 별칭에 `null`까지 포함해야 한다면 그때 `NullableUser`로 이름을 지으면 되겠다.

## 객체 안의 속성

이 규칙은 타입 별칭의 ==가장 바깥 부분==에만 해당한다.

```ts
type User = {
  name: string;
  lastLogin: Date | undefined;
};
```

한 번도 로그인하지 않은 사용자라면 `lastLogin`은 `undefined`일 수 있다. 그래도 `user`는 있으니 이렇게 써도 괜찮다.
