---
title: "타입 별칭에 null이나 undefined 넣지 않기"
description: "이펙티브 타입스크립트 아이템 32. User라는 이름을 보면 누구나 사용자가 있다고 생각하기 때문에, null은 별칭 바깥에 두는 편이 낫다는 내용을 정리했습니다."
date: 2026-10-07T09:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "타입 설계"]
series: typescript
seriesOrder: 32
motif: ts
color: blue
---
## 이름이 주는 약속

일반적으로 타입 별칭에는 `null`이나 `undefined`를 넣지 않는 것이 좋습니다. 개발자는 `User`라는 타입명을 봤을 때 ==‘사용자’라고 가정하지, ‘사용자일 수도 있다’라고 생각하지 않습니다.==

```ts
type User = { id: string; name: string } | null;

function greet(user: User) {
  return user?.name; // 왜 ?.가 필요한지 읽는 사람은 헷갈립니다
}
```

`User`를 보고 사용자가 확실히 있다고 생각한 사람에게는 `user?.id`의 `?.`가 왜 붙어 있는지 바로 보이지 않습니다.

## null이 필요하다면

`null`이 필요하면 쓰는 곳에서 `User | null`로 적는 것이 가장 명확하고 널리 쓰이는 방법입니다.

```ts
function greet(user: User | null) {
  return user?.name;
}
```

별칭에 꼭 넣어야 한다면 이름에서 드러나도록 합니다.

```ts
type NullableUser = { id: string; name: string } | null;
```

처음 책을 읽을 때는 "그래서 어떻게 하라는 걸까" 싶었는데, 정리해 보니 결론은 단순했습니다. ((이름이 거짓말을 하지 않게)) 하라는 것입니다.

## 최상위에만 해당하는 규칙

이 규칙은 타입 별칭의 가장 바깥 부분에만 해당합니다. 객체 안의 속성이 `undefined`일 수 있는 것은 문제가 없습니다.

```ts
type User = {
  name: string;
  lastLogin: Date | undefined;
};
```

속성은 이름과 함께 그 자리에서 바로 읽히기 때문입니다. 문제가 되는 것은 ==별칭 이름 하나가 값 전체의 존재를 약속할 때==입니다.
