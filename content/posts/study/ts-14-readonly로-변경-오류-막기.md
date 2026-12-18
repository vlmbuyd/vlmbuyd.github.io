---
title: "readonly로 변경 관련 오류 막기"
description: "이펙티브 타입스크립트 아이템 14"
date: 2026-08-19T01:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "readonly"]
series: typescript
seriesOrder: 14
motif: ts
color: blue
---
## 책 내용 정리

- 매개변수에 `readonly`를 붙이면 함수 안에서 그 값을 바꾸지 않는다고 호출하는 쪽에 약속하게 된다. 바꾸려고 하면 타입 오류가 난다.
- `readonly number[]`는 `number[]`의 슈퍼타입이다. 변경할 수 있는 배열은 읽기 전용 배열에 할당할 수 있지만 반대는 안 된다.
- `readonly`는 얕게 동작한다. 객체 안의 객체까지 막으려면 깊은 읽기 전용 타입을 따로 써야 한다.
- `const`는 변수에 다른 값을 할당하지 못하게 하고, `readonly`는 값 자체를 바꾸지 못하게 한다.

<!-- /책 내용 정리 -->

함수에 객체를 넘겼는데 함수 안에서 속성값을 바꿔 버리면 호출한 쪽에도 영향을 준다. 변경할 일이 없는 속성에는 `readonly`를 붙여 두자.

## readonly가 막는 것

- `Readonly<T>`는 바로 아래 속성에만 `readonly`를 붙인다.
- 메서드도 속성이다. 다른 함수로 바꿔 끼울 수는 없지만 호출은 가능하다.

```ts
const date: Readonly<Date> = new Date();

date.setFullYear = 다른함수; // ❌ 메서드 교체
date.setFullYear(2037);     // ✅ 호출하면 연도가 바뀐다
```

## const랑 비교해 보기

```ts
function f(arr: readonly number[]) {
  arr.push(1);     // ❌ 원소 추가
  arr = [1, 2, 3]; // ✅ 다른 배열 할당
}
```

```ts
const x = [1, 2];
x.push(3);  // ✅ 원소 추가
x = [4, 5]; // ❌ 다른 배열 할당
```

`arr`는 읽기 전용 배열이라 `push`를 쓸 수 없다. 근데 `arr`에 새 배열을 할당할 수는 있다. `const`로 선언한 `x`는 딱 반대다.

## readonly의 전파

```ts
function outer(arr: readonly number[]) {
  inner(arr);
}

function inner(arr: readonly number[]) { /* ... */ }
```

`outer`에서 받은 `arr`를 `inner`에 그대로 넘기려면 `inner`도 읽기 전용 배열을 받을 수 있어야 한다. 그러면 `inner` 안에서 `arr`를 수정하려고 할 때 타입 오류가 난다. 호출할 때는 `number[]`도, `readonly number[]`도 넘길 수 있다.

그래서 ==배열을 읽기만 하는 함수라면 매개변수에 readonly를 붙이자.==

## readonly T[]가 슈퍼타입인 이유

책에서는 `T[]`가 `readonly T[]`보다 기능이 많으니 `T[]`가 서브타입이라고 한다. 얼핏 보고 거꾸로 생각했다.

> [!question]
> `readonly T[]`는 읽기만 되니까 `T[]`가 더 넓은 슈퍼타입 아닌가?

구조적 타이핑을 떠올려 보자. ==값이 만족해야 하는 조건이 많아질수록 그 조건을 모두 만족하는 값의 집합은 작아진다.==

```ts
interface Animal { name: string }            // name만 요구
interface Dog { name: string; bark(): void } // name과 bark를 요구
```

`Dog`는 `name`에 `bark`까지 있어야 한다. 모든 `Dog`가 `Animal`에 들어가지만 `name`만 있는 `Animal`은 `Dog`에 들어갈 수 없다. 그래서 `Dog`가 서브타입이다. 배열도 마찬가지다.

```ts
readonly number[] // "읽기"를 요구
number[]          // "읽기, 그리고 push, pop, sort까지 될 것"을 요구
```

```ts
const arr: number[] = [1, 2, 3];
const r: readonly number[] = arr; // 가능
const arr2: number[] = r;         // 불가능
```

`number[]`를 `readonly number[]`에 할당할 수 있다. 반대로 할당할 수 있다면 `arr2.push(4)`도 가능해진다. `as`로 단언하면 타입 검사는 통과하겠지만 `push`를 써도 안전한지까지 확인해 주진 않는다.

> [!question]
> 왜 헷갈렸을까?

`readonly`가 붙으니 ((제약))이 하나 더 생겼다고 생각했다. 배열을 쓰는 쪽에서는 할 수 있는 일이 줄어든 게 맞다. 근데 매개변수로 받을 배열을 고를 때는 `push`가 되는지 따질 필요가 하나 줄어든다.

## 타입은 값의 집합

타입을 조건에 맞는 값들의 집합으로 보면 이해하기 편하다. 더 좁은 쪽이 서브타입이다.

- `unknown`은 모든 값을 포함한다.
- `string`은 모든 문자열을 포함한다.
- `'a'`에는 문자열 `'a'` 하나만 들어간다.
- `never`에 들어갈 수 있는 값은 없다. 공집합이다.

`A & B`는 두 조건을 다 만족해야 하니 교집합이고 `A | B`는 둘 중 하나만 만족해도 되니 합집합이다. `never`를 모든 타입에 할당할 수 있는 이유도 같다. 공집합은 모든 집합의 부분집합이다.
