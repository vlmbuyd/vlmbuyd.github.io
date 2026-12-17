---
title: "readonly로 변경 관련 오류 막기"
description: "이펙티브 타입스크립트 아이템 14. readonly가 어디까지 막는지, 그리고 readonly T[]가 왜 T[]의 슈퍼타입인지 값의 집합으로 다시 따져 봤습니다."
date: 2026-08-19T01:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "readonly"]
series: typescript
seriesOrder: 14
motif: ts
color: blue
---
자바스크립트의 변수와 속성은 기본적으로 바뀔 수 있습니다. 그래서 부수 효과로 값이 "변경"되기도 합니다. `readonly`와 `Readonly<T>`를 쓰면 예상하지 못한 변경을 막을 수 있습니다.

## readonly가 막는 것

- readonly는 얕은 복사처럼 얕게 적용됩니다.
- 속성 그 자체를 바꾸는 것만 막습니다.

```ts
const date: Readonly<Date> = new Date();

date.setFullYear = 다른함수; // ❌ 칸을 갈아끼우는 건 막습니다
date.setFullYear(2037);     // ✅ 부르는 건 막지 않습니다
```

## const와는 반대 방향

```ts
function f(arr: readonly number[]) {
  arr.push(1);     // ❌ 배열 내용은 못 건드립니다
  arr = [1, 2, 3]; // ✅ 변수 자체는 다른 걸 가리켜도 됩니다
}
```

```ts
const x = [1, 2];
x.push(3);  // ✅ 내용은 바뀝니다
x = [4, 5]; // ❌ 변수는 못 바꿉니다
```

`readonly`는 내용 수정을 막고 재할당은 막지 않습니다. `const`는 그 반대입니다.

## readonly는 전파됩니다

```ts
function outer(arr: readonly number[]) {
  inner(arr);
}

function inner(arr: readonly number[]) { /* ... */ }
```

readonly 값을 다른 함수에 넘기면 그 함수의 매개변수도 readonly여야 합니다. 매개변수를 readonly로 넓게 선언하면 호출하는 쪽에서 넣을 수 있는 값의 범위가 넓어지고, 동시에 함수가 인자를 바꾸지 못하도록 컴파일러가 막아 줍니다. 그래서 ==읽기만 하는 함수는 매개변수를 readonly로== 둡니다.

## readonly T[]가 슈퍼타입인 이유

책은 `T[]`가 `readonly T[]`보다 기능이 많으니 `T[]`가 서브타입이라고 말합니다. 처음엔 "readonly는 읽기만 되니까 `T[]`가 더 넓은 슈퍼타입 아닌가?" 하고 거꾸로 생각했습니다.

구조적 타이핑에서는 ==값에게 요구하는 조건이 많을수록 받아들일 수 있는 값의 집합이 작아집니다.== 조건이 많은 쪽이 서브타입, 적은 쪽이 슈퍼타입입니다.

```ts
interface Animal { name: string }            // name만 요구
interface Dog { name: string; bark(): void } // name과 bark를 요구
```

요구가 많은 `Dog`가 서브타입입니다. 배열도 같습니다.

```ts
readonly number[] // "읽기"를 요구
number[]          // "읽기, 그리고 push, pop, sort까지 될 것"을 요구
```

```ts
const arr: number[] = [1, 2, 3];
const r: readonly number[] = arr; // 가능
const arr2: number[] = r;         // 불가능
```

서브타입에서 슈퍼타입 방향으로만 자동으로 대입됩니다. `as`로 단언할 수는 있지만 검사 없이 우기는 것이라 타입 안정성이 떨어집니다.

헷갈렸던 이유는 `readonly`라는 이름이 ((제약))처럼 들려서였습니다. 따져야 하는 것은 이름의 뉘앙스가 아니라 값에게 요구하는 조건의 수입니다. `readonly T[]`는 요구가 적어서 아무 배열이나 받아들입니다.

## 타입은 값의 집합

타입을 "조건을 만족하는 값들의 집합"으로 보면 하나의 규칙으로 설명됩니다. 조건이 늘어나면 집합이 좁아지고, 좁은 집합이 서브타입입니다.

- `unknown`: 조건이 없으니 모든 값입니다.
- `string`: 문자열이어야 하니 문자열 전부입니다.
- `'a'`: 'a'여야 하니 값 하나입니다.
- `never`: 만족할 수 없으니 공집합입니다.

`A & B`는 두 조건을 다 만족해야 하니 교집합이고, 그래서 속성은 늘고 집합은 좁아집니다. `A | B`는 하나만 만족하면 되니 합집합이라 집합이 넓어집니다. `never`가 모든 타입에 대입되는 것도 공집합이 모든 집합의 부분집합이기 때문입니다.
