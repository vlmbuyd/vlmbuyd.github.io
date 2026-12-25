---
project: es-toolkit
title: "zipWith의 타입은 정말 잘못됐을까"
description: "버그처럼 보이는 타입과 진짜 고칠 수 있는 타입을 구별해 본 기록"
detail: "undefined를 숨기는 타입이 버그인지 살펴보고, 문서대로 호출하면 컴파일되지 않는 문제를 찾았습니다."
date: 2026-12-25
status: review
motif: unevenzip
color: sky
---
> 아직 PR을 올리지 않은 분석이에요. 재현 결과는 es-toolkit 1.54.0의 main 브랜치, TypeScript 5.8.2의 `strict` 모드에서 확인했습니다.

## 문서에는 undefined가 있는데 타입에는 없어요

es-toolkit의 `zipWith`는 여러 배열에서 같은 위치의 값을 꺼내 하나로 합치는 함수예요.

```ts
zipWith([1, 2, 3], [4, 5, 6], (a, b) => a + b);
// [5, 7, 9]
```

배열의 길이가 다르면 가장 긴 배열에 맞추고, 짧은 배열의 빈칸은 `undefined`로 채워요. [공식 문서](https://es-toolkit.dev/ko/reference/array/zipWith.html)에도 적혀 있는 동작입니다.
그런데 콜백이 받는 값의 타입에는 `undefined`가 보이지 않아요.

```ts
const result = zipWith([1, 2], [10, 20, 30], (a, b) => a + b);
//                                            ^? a: number, b: number

console.log(result); // [11, 22, NaN]
```

세 번째 차례에 `a`는 `undefined`인데 타입은 `number`라고 말해요. 타입 검사는 통과하고 결과에는 `NaN`이 섞입니다.
문자열이라면 결과가 이상해지는 데서 그치지 않고 에러가 나요.

```ts
zipWith(['a'], ['x', 'y'], (a, b) => a.toUpperCase() + b);
// 타입 검사는 통과
// TypeError: Cannot read properties of undefined (reading 'toUpperCase')
```

콜백의 타입을 `T | undefined`로 바꾸면 해결될 것처럼 보여요.

## 같은 수정이 이미 여러 번 거절됐어요

코드를 고치기 전에 같은 제안이 있었는지 찾아봤어요. `zipWith`와, 같은 방식으로 동작하는 `zip`에 모두 있었습니다.

| 제안 | 내용 | 결과 |
| --- | --- | --- |
| [이슈 #1586](https://github.com/toss/es-toolkit/issues/1586) | `zipWith` 콜백 타입에 `undefined`가 없다 | 받아들이지 않고 닫음 |
| [PR #1587](https://github.com/toss/es-toolkit/pull/1587) | `zipWith` 콜백을 `T \| undefined`로 변경 | 병합하지 않고 닫음 |
| [이슈 #1609](https://github.com/toss/es-toolkit/issues/1609) | `zip`의 반환 타입에 `undefined`가 없다 | 계획 없음으로 닫음 |
| [PR #1633](https://github.com/toss/es-toolkit/pull/1633) | `zip`의 반환 타입에 `undefined` 추가 | 병합하지 않고 닫음 |

메인테이너는 `undefined`가 올 수 있다는 사실을 부정하지 않았어요. 알면서도 받아들이지 않은 이유를 [이렇게 설명했습니다](https://github.com/toss/es-toolkit/issues/1586#issuecomment-3766275209).

> es-toolkit follows TypeScript's default strict mode behavior, so we'll pass on this one.

## TypeScript도 배열에서 같은 선택을 해요

`strict` 모드에서 배열의 범위를 벗어난 값을 읽어 보면 메인테이너의 설명을 이해할 수 있어요.

```ts
const numbers = [1, 2];
const third = numbers[2];
//    ^? number (실제 값은 undefined)
```

TypeScript도 `third`를 `number`라고 말해요. 배열을 읽을 때마다 `undefined`를 의심하게 하려면 `noUncheckedIndexedAccess`를 켜야 하는데, 이 옵션은 `strict`에 들어 있지 않습니다.

`zipWith`가 콜백에 넘기는 값도 결국 `arr[i]`로 읽은 값이에요. 직접 `arr[i]`를 쓸 때와 `zipWith`를 쓸 때 타입이 다르면 오히려 어색해집니다.

`T | undefined`로 바꿨을 때 치르는 비용도 있어요. 길이가 같은 두 배열을 더하는 가장 흔한 코드가 타입 에러를 냅니다.

```ts
// 콜백을 T | undefined로 바꿨다면
zipWith([1, 2, 3], [4, 5, 6], (a, b) => a + b);
// 'a' is possibly 'undefined'.
// 'b' is possibly 'undefined'.
```

길이가 다른 배열에서 생기는 실수를 막으려고, 길이가 같은 배열을 쓰는 사람 모두에게 확인을 요구하게 돼요. 타입만으로는 두 배열의 길이가 같은지 알기 어려워서 필요한 때만 골라 알려 줄 수도 없습니다.

`zip`의 PR이 닫힌 날, 이 원칙은 [기여 가이드의 타입 항목](https://github.com/toss/es-toolkit/blob/main/.github/CONTRIBUTING.md#14-types)에도 추가됐어요. TypeScript `strict` 모드와 같은 타입을 돌려주고, `noUncheckedIndexedAccess`처럼 기본으로 꺼진 옵션은 고려하지 않는다는 내용이에요.
그래서 undefined 문제는 버그가 아니라 ==알고 고른 트레이드오프==로 봐야 해요. 같은 PR을 다시 올려도 같은 이유로 닫힐 거예요.

### 옵션을 켠 사람에게만 알려 주는 방법

사용자가 `noUncheckedIndexedAccess`를 켰는지 타입에서 알아내는 방법도 실험해 봤어요.

```ts
declare const probe: Record<string, true>;
type Peek<T> = undefined extends typeof probe.x ? T | undefined : T;
```

옵션이 켜져 있으면 `probe.x`의 타입에 `undefined`가 붙는 점을 이용한 타입이에요. TypeScript 5.0, 5.8, 6.0에서 옵션을 켠 프로젝트에만 `undefined`가 나타났습니다.

동작은 하지만 기여 가이드가 고려하지 않겠다고 적은 바로 그 옵션이에요. 비슷한 방법을 받아 줄 수 있는지 [묻는 댓글](https://github.com/toss/es-toolkit/pull/1633#issuecomment-5608120557)도 이미 있고 답은 아직 없어서, 이 방향으로는 PR을 준비하지 않았어요.

### 지금 바로 쓸 수 있는 방법

길이가 다를 수 있다는 사실은 호출하는 사람이 가장 잘 알아요. 콜백의 매개변수에 타입을 적으면 라이브러리를 바꾸지 않고도 확인을 강제할 수 있습니다.

```ts
zipWith(
  [1, 2],
  [10, 20, 30],
  (a: number | undefined, b: number | undefined) => (a ?? 0) + (b ?? 0)
);
// [11, 22, 30]
```

## 문서대로 호출했더니 컴파일되지 않았어요

여기서 끝내기 전에 문서의 시그니처와 실제 타입을 한 줄씩 비교해 봤어요. 문서는 `zipWith`를 이렇게 소개합니다.

```ts
const result = zipWith(...arrs, combine);
```

문서처럼 배열 목록을 펼쳐서 넘기면 타입 에러가 나요.

```ts
const rows = [[1, 2], [10, 20], [100, 200]];

zipWith(...rows, (...args) => args);
// error TS2556: A spread argument must either have a tuple type
// or be passed to a rest parameter.
```

배열을 하나씩 적어도 다섯 개부터는 받지 않아요.

```ts
zipWith([1], [2], [3], [4], [5], (a, b, c, d, e) => a + b + c + d + e);
// error TS2554: Expected 2-5 arguments, but got 6.
```

구현은 처음부터 배열을 몇 개든 받을 수 있게 작성돼 있어서, 자바스크립트로 실행하면 두 코드 모두 잘 동작해요. 공개된 타입이 배열 네 개까지만 적혀 있어서 막히는 거예요.
비슷한 함수와 비교하면 차이가 보입니다.

| 함수 | 배열 다섯 개 | 배열 목록 펼치기 |
| --- | --- | --- |
| `zipWith` 실행 결과 | 동작 | 동작 |
| `zipWith` 타입 | **에러** | **에러** |
| `zip` 타입 | 통과 | 통과 |
| `es-toolkit/compat`의 `zipWith` 타입 | 통과 | 통과 |

### 배열 개수 제한도 트레이드오프일까요?

앞의 문제와 다르게, 이번에는 일부러 막았다는 기록을 찾지 못했어요.

`zip`에도 같은 문제가 있었는데, 배열 목록을 펼칠 수 있게 타입을 추가한 [PR #1154](https://github.com/toss/es-toolkit/pull/1154)가 병합됐습니다. 그때 `zipWith`는 함께 바뀌지 않았어요.

안전성과 편의를 맞바꾸는 문제도 아니에요. 지금은 올바른 코드가 거절되고 있고, 타입을 추가해도 이미 쓰고 있는 코드에는 확인할 것이 늘지 않습니다.

이전에 누가 고치고 있는지도 확인했어요. `zipWith`가 언급된 이슈와 PR, Discussions를 찾아보고, 열려 있는 PR 22개가 바꾼 파일도 모두 대조했습니다. 배열 개수나 펼치기를 고치는 제안은 없었어요.

## 타입 세 가지를 비교했어요

배열을 몇 개든 받는 타입을 추가하면 되는데, 콜백의 마지막에 순번(`index`)이 붙어서 `zip`보다 까다로워요.

| 후보 | 콜백 타입 | 결과 |
| --- | --- | --- |
| `zip`과 같은 방식 | `(...items: T[]) => R` | 숫자와 문자열 배열을 섞으면 에러. 문자열 배열에서는 `index`가 `string`이 됨 |
| 문서에 적힌 타입 | `(...items: [...T[], number]) => R` | 배열 다섯 개와 `(a, b, c, d, e)` 콜백을 넘기면 에러 |
| 배열마다 타입을 기억하는 방식 | `(...items: [...T, number]) => R` | 모두 통과 |

첫 번째는 가장 짧지만 `index`의 타입이 실제 값과 달라져요. 두 번째는 배열이 몇 개인지 잊어버려서 콜백의 매개변수 다섯 개를 채울 수 있는지 판단하지 못합니다.
그래서 ((세 번째 방식))을 골랐어요.

```ts
export function zipWith<T extends readonly unknown[], R>(
  ...args: [
    ...arrs: { [K in keyof T]: ReadonlyArray<T[K]> },
    combine: (...items: [...items: T, index: number]) => R,
  ]
): R[];
```

`T`는 배열마다 어떤 값이 들었는지 순서대로 적어 둔 목록이에요. 숫자 배열과 문자열 배열을 넘기면 `T`는 `[number, string]`이 되고, 콜백은 `[number, string, number]`를 받습니다. 마지막 `number`가 순번이에요.

배열이 네 개 이하일 때 쓰던 타입은 건드리지 않고 그 뒤에 추가했어요. 앞의 타입이 먼저 선택되므로 기존 코드의 추론 결과는 바뀌지 않습니다.

## 타입을 열었더니 빈 배열이 문제가 됐어요

배열 목록을 펼칠 수 있게 되면 그 목록이 비어 있을 수도 있어요.

```ts
const rows: number[][] = [];

zipWith(...rows, (first?: number, ...others: number[]) => [first, ...others]);
// TypeError: Function.prototype.apply was called on undefined
```

지금 구현은 첫 번째 인자를 무조건 배열로 여겨요. 배열이 하나도 없으면 콜백을 배열로 착각하고, 함수의 `length`를 배열의 길이처럼 읽습니다.

지금은 타입이 막고 있어서 만나기 어려운 에러예요. 타입만 열면 ==컴파일은 통과하고 실행하면 터지는 코드==를 새로 만들게 되니 구현도 함께 고쳐야 해요.

```diff
-export function zipWith<T, R>(arr1: readonly T[], ...rest: any[]): R[] {
-  const arrs = [arr1, ...rest.slice(0, -1)];
-  const combine = rest[rest.length - 1] as (...items: any[]) => R;
+export function zipWith<R>(...args: any[]): R[] {
+  const arrs: Array<readonly unknown[]> = args.slice(0, -1);
+  const combine = args[args.length - 1] as (...items: any[]) => R;

-  const maxIndex = Math.max(...arrs.map(arr => arr.length));
+  const maxIndex = Math.max(0, ...arrs.map(arr => arr.length));
```

이제 빈 목록을 넘기면 `zip`처럼 빈 배열을 돌려줘요. `Math.max(0, ...)`는 같은 저장소의 `unzipWith`가 이미 쓰는 방식이에요.

## 고치기 전과 후를 확인했어요

새 테스트 세 개를 추가하고, 같은 테스트를 고치기 전 코드에도 돌렸어요.

| 확인한 것 | 고치기 전 | 고친 후 |
| --- | --- | --- |
| 배열 다섯 개 | 타입 에러 | 통과 |
| 배열 목록 펼치기 | 타입 에러 | 통과 |
| 빈 목록 펼치기 | 타입 에러, 실행 에러 | 빈 배열 |
| `zipWith` 번들 크기 | 200바이트 | 193바이트 |
| `fp/zipWith` 번들 크기 | 254바이트 | 247바이트 |

기존 테스트와 타입 검사, 린트도 모두 통과했고, 타입 선언은 TypeScript 4.7, 5.0, 5.8, 6.0에서 확인했어요.
간단히 잰 실행 속도는 고치기 전과 비슷했어요. 측정할 때마다 앞뒤가 바뀔 만큼 작은 차이라 성능이 좋아졌다고 말할 수는 없습니다.

## 그래서 기여할 만할까요?

작지만 의미 있는 기여라고 봐요. 문서에 적힌 호출이 컴파일되지 않고, 구현과 형제 함수는 이미 허용하며, 같은 종류의 수정이 병합된 적도 있어요.

받아들여지지 않을 이유도 있어요.

- 배열 다섯 개를 합치는 일은 드물어요. es-toolkit은 가장 흔한 85%의 쓰임에 맞춘 단순한 인터페이스를 지향해서, 네 개면 넉넉하다고 답할 수 있습니다.
- 배열 목록은 `unzipWith(rows, combine)`으로도 합칠 수 있어요. 순번을 받지 못한다는 점만 달라요.
- 문서의 `...arrs`는 여러 배열을 받는다는 표기일 뿐, 펼치기를 약속한 것은 아니라고 볼 수도 있어요.
- 불편하다는 제보가 아직 없어서 실제로 얼마나 필요한지는 모릅니다.

그래서 PR보다 이슈를 먼저 올려 고칠 생각이 있는지 묻는 편이 좋아요.

## 어떤 순서로 기여할까요?

1. 버그 제보 양식으로 이슈를 올려요. 배열 다섯 개와 펼치기 예제, `zip`은 된다는 점, 병합된 PR #1154를 함께 적습니다.
2. 고쳐도 좋다는 답을 받으면 PR을 올려요. 제목은 저장소의 형식에 맞춰 `fix[zipWith]: support five or more arrays and spread arrays`로 준비했어요.
3. PR에는 `zipWith.ts`와 테스트, 달라진 번들 크기 스냅샷 두 개를 담아요. `CHANGELOG.md`는 메인테이너가 관리하므로 고치지 않습니다.
4. `undefined` 이야기는 섞지 않아요. 이미 결정된 문제를 함께 꺼내면 새로 찾은 문제까지 같은 제안으로 보일 수 있어요.

es-toolkit은 외부 기여자의 이슈와 PR 설명을 사람이 직접 쓰도록 정하고 있어요. 재현 코드와 조사에는 AI를 써도 되지만, 설명은 내용을 이해한 사람의 말이어야 합니다.

### 이번 수정에 넣지 않은 것

- 개수를 모르는 배열 목록을 펼치면서 `(a: number, b: number) => ...`처럼 필수 매개변수를 적으면 여전히 타입 에러가 나요. 배열이 두 개보다 적을 수 있으니 올바른 에러예요.
- 펼친 목록의 콜백을 `(...args)`로 받으면 마지막 값은 순번이에요. 합계를 구할 때는 빼고 계산해야 합니다.
- `es-toolkit/fp`의 `zipWith`도 배열을 네 개까지만 받아요. 먼저 기본 `zipWith`의 답을 듣고 판단하는 편이 좋아서 남겨 뒀습니다.
