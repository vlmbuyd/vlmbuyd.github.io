---
title: "string보다 더 구체적인 타입 쓰기"
description: "이펙티브 타입스크립트 아이템 35"
date: 2026-10-07T00:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "keyof"]
series: typescript
seriesOrder: 35
motif: ts
color: blue
keywords: ["리터럴 유니온", "keyof", "pluck", "인덱스 접근 타입"]
---
## 책 내용 정리

- `string`은 범위가 너무 넓다. 들어올 값이 정해져 있다면 리터럴 유니온처럼 더 좁은 타입을 쓴다.
- 좁은 타입을 쓰면 타입 체커가 오류를 잡고, 다른 함수로 값을 넘겨도 타입 정보가 유지되며, 타입의 의미를 문서로 남길 수 있다.
- 객체의 속성 이름을 매개변수로 받을 때는 `string` 대신 `keyof T`를 쓴다.
- 키를 제네릭 `K extends keyof T`로 받으면 반환 타입도 `T[K][]`처럼 정확해진다.

### 문자열을 남발해 선언되었다

`recordRelease(kindOfBlue.releaseDate, kindOfBlue.title)`처럼 순서를 뒤집어 넘겨도, 전달하는 두 값의 타입과 함수의 두 매개변수 타입이 모두 `string`이기 때문에 타입 체커는 문자열이 실제로 title인지 releaseDate인지 구별하지 않는다. 그래서 매개변수의 순서를 뒤집어도 타입 검사를 통과한다.

### 더 구체적인 타입을 사용함으로써 얻는 장점

`recordingType: string`에 주석으로 `'studio' 또는 'live'여야 함`이라고 적어 둬도, 타입스크립트는 `string`만 검사한다.

```ts
const album: Album = {
  title: 'Kind of Blue',
  recordingType: 'banana', // 문자열이므로 통과
};
```

`getAlbumsOfType(recordingType: string)`의 선언을 보고 알 수 있는 건 "문자열을 넣어라"뿐이라 다음 호출이 모두 허용된다.

```ts
getAlbumsOfType('studio'); // 정상
getAlbumsOfType('live'); // 정상
getAlbumsOfType('Studio'); // 오타여도 통과
getAlbumsOfType('banana'); // 엉뚱한 값이어도 통과
```

> [!warning]
> `Album`에 적어 둔 주석이 이 함수의 매개변수 규칙으로 자동으로 이어지지는 않는다. 함수를 사용하는 사람은 `Album` 정의까지 찾아서 주석을 읽어야 허용되는 값을 알 수 있다.

그래서 그 규칙을 실제 타입(`type RecordingType = 'studio' | 'live'`)으로 만들면, 앨범 속성과 함수 매개변수가 같은 규칙을 공유한다. 책의 "타입 정보가 유지된다"는 표현은 앨범 안에서도, 그 값을 받는 함수에서도 `'studio' | 'live'`라는 구체적인 정보를 사용할 수 있다는 의미다.

> [!note]
> 책은 여기서 타입의 의미를 설명하는 주석을 추가하라고 하는데, 아이템 31(문서에 타입 정보 쓰지 않기)과 부딪히는 말처럼 들린다. 두 아이템이 말하는 주석은 종류가 다르다. 아이템 31이 피하라는 건 `// 'studio' 또는 'live'여야 함`처럼 타입이 할 일을 주석이 대신하는 경우다. 이번 아이템이 권하는 건 타입을 `'studio' | 'live'`로 정확히 적은 뒤, 그 타입이 무슨 뜻인지(스튜디오 녹음과 라이브 녹음) JSDoc으로 덧붙이는 것이다. 규칙은 타입이 지키고, 주석은 의미만 설명한다.

### pluck에 담긴 세 가지 정보

`pluck`은 객체 배열에서 특정 속성의 값만 뽑아 배열로 만드는 함수다. 여기에는 서로 연결된 세 가지 정보가 있다.

- 어떤 객체들이 들어오는가?
- 그 객체에서 어떤 속성을 꺼낼 수 있는가?
- 꺼낸 값은 어떤 타입인가?

책은 이 세 정보를 함수의 타입에 차례대로 담는 중이다.

**1. 제네릭 `T`로 입력 객체의 타입을 기억하기**

```ts
function pluck(records: any[], key: string): any[] {
  return records.map((r) => r[key]);
}

function pluck<T>(records: T[], key: string): any[] {
  return records.map((r) => r[key]); // 여기서는 타입 오류
}
```

`T`는 호출할 때 전달한 배열 요소의 타입이라고 생각하면 된다. `pluck(albums, 'title')`에서는 `T`가 `Album`으로 추론된다. 그런데 `key: string`은 `'banana'` 같은 문자열도 허용하므로, 타입스크립트는 그 속성이 `T`에 존재한다고 보장할 수 없다.

**2. `keyof T`로 실제로 존재하는 속성만 받기**

```ts
type AlbumKey = keyof Album; // 'title' | 'year'

function pluck<T>(records: T[], key: keyof T) {
  return records.map((r) => r[key]);
}

pluck(albums, 'title'); // 정상
pluck(albums, 'year'); // 정상
pluck(albums, 'banana'); // 오류
```

넓은 `string` 대신 구체적인 타입을 사용하자는 게 그대로 적용된 것이다. 여기서는 입력 객체에 따라 허용할 속성 이름이 달라지므로 `T`와 `keyof T`를 사용한다.

**3. `T[keyof T]`는 모든 속성의 값 타입을 모은 것**

```ts
type Title = Album['title']; // string
type Year = Album['year']; // number
type Value = Album['title' | 'year']; // string | number
type Value2 = Album[keyof Album]; // string | number
```

이 대괄호는 타입에서 해당 속성의 값 타입을 조회하는 문법이다. 실제 객체에서 값을 꺼내는 코드는 아니다. 여러 속성을 지정하면 그 값 타입들이 유니온으로 합쳐진다.

```txt
T             // 입력 객체의 타입
keyof T       // 그 객체의 모든 속성 이름
T[keyof T]    // 그 속성들의 값 타입을 모두 합친 타입
```

**4. 특정 속성을 골랐다는 정보까지는 담지 못했다**

```ts
const titles = pluck(albums, 'title');
// 타입: (string | number)[]
// 실제 값: ['Kind of Blue']
```

`T[keyof T][]`는 모든 속성의 값 타입을 합친 결과라서 `number`까지 포함한다. 그래서 선택한 키에도 `K`라는 이름을 붙인다. `K extends keyof T`는 "`K`는 `T`의 속성 이름 중 하나여야 한다"는 제약이다.

```sketch
{ "kind": "flow", "caption": "pluck의 타입은 객체, 고를 수 있는 키, 실제로 고른 키를 차례로 기억하면서 정확해집니다.",
  "steps": [
    { "id": "any", "label": "any[]", "sub": "속성 정보 없음" },
    { "id": "t", "label": "T", "sub": "객체 타입 기억" },
    { "id": "keyof", "label": "keyof T", "sub": "있는 키만 허용", "note": "(string | number)[]" },
    { "id": "k", "label": "K", "sub": "고른 키 기억", "note": "string[]" }
  ],
  "highlight": "k" }
```

> [!tip]
> `T`로 객체 타입을 기억하고, `keyof T`로 허용할 키를 제한하고, `K`로 ((선택한 키))까지 기억해 반환 타입을 더 정확하게 만든다.

<!-- /책 내용 정리 -->

좀 더 쉽게 풀어 쓸 수 있는 내용을 어렵게 적어 놓은 느낌이다. 흐름도 엉망이라 예제부터 다시 정리해 봤다.

## 문자열을 남발했다는 게 무슨 말인지

```ts
const kindOfBlue: Album = {
  artist: 'Miles Davis',
  title: 'Kind of Blue',
  releaseDate: 'August 17th, 1959', // 날짜 형식이 다릅니다.
  recordingType: 'Studio', // 오타(대문자 S)
}; // 정상

function recordRelease(title: string, date: string) {
  /* ... */
}
recordRelease(kindOfBlue.releaseDate, kindOfBlue.title); // 오류여야 하지만 정상
```

`recordRelease`에 제목이랑 발매일을 거꾸로 넘겼는데도 타입 검사를 통과한다. 둘 다 `string`이니 타입 체커 입장에선 뭐가 제목이고 뭐가 발매일인지 알 수가 없다.

## 다른 함수에 값을 전달해도 타입 정보가 유지된다

```ts
interface Album {
  title: string;
  recordingType: string; // 'studio' 또는 'live'여야 함
}
```

주석을 보면 ‘아, 녹음 방식은 둘 중 하나여야 하는구나’ 싶은데 타입스크립트는 `string`인지만 확인한다. `'Studio'`처럼 대문자로 잘못 적어도, 아예 `'banana'`라고 적어도 통과한다.

특정 녹음 방식의 앨범을 찾는 함수도 마찬가지다. `getAlbumsOfType(recordingType: string)`만 보고는 무슨 값을 넣어야 할지 몰라서 `Album`까지 찾아가서 주석을 읽어야 한다.

```ts
type RecordingType = 'studio' | 'live';

interface Album {
  title: string;
  recordingType: RecordingType;
}

function getAlbumsOfType(recordingType: RecordingType): Album[] {
  return [];
}

getAlbumsOfType('Studio'); // 타입 오류
getAlbumsOfType(album.recordingType); // 앨범에서 꺼낸 값도 그대로 통과
```

이제 `Album`에서 꺼낸 `recordingType`도, 함수가 받는 `recordingType`도 `'studio' | 'live'`다. 책에서 ‘타입 정보가 유지된다’고 한 게 이 얘기였다. 물론 함수의 매개변수 타입을 `string`으로 그대로 두면 여전히 아무 문자열이나 넣을 수 있다.

> [!question]
> 근데 여기서는 타입의 의미를 설명하는 주석을 추가하라고 한다. 앞에서는 문서에 타입 정보를 쓰지 말라며…?

## pluck으로 앨범 제목만 뽑아 보기

이번엔 `{ title: 'Kind of Blue', year: 1959 }`처럼 제목이랑 발매 연도만 있는 앨범 배열을 쓴다. `pluck(albums, 'title')`은 제목만, `pluck(albums, 'year')`는 발매 연도만 뽑아 배열로 반환한다.

앨범만 다룰 거라면 `records: Album[]`으로 받으면 된다. 사용자나 상품 목록에도 쓰고 싶은데, 그렇다고 `any[]`로 받으면 각 객체에 어떤 속성이 있는지 알 수 없다. 일단 배열 요소의 타입에 `T`라는 이름을 붙이자.

근데 `key: string`으로 받으면 이번에도 `'banana'`를 넘길 수 있다. `T`에 진짜 있는 속성만 받으려면 `keyof T`로 제한하면 된다.

```ts
function pluck<T>(records: T[], key: keyof T): T[keyof T][] {
  return records.map((r) => r[key]);
}
```

앨범을 넣었다고 생각하고 `T[keyof T]`를 하나씩 풀어 보자.

- `keyof Album`은 `'title' | 'year'`다.
- `Album['title']`은 `string`이고, `Album['year']`는 `number`다.
- 그러니 `Album[keyof Album]`은 `string | number`가 된다.

아, 근데 제목만 뽑았는데도 반환 타입이 `(string | number)[]`다. 어떤 키를 고를 수 있는지만 정해 놨지, ==실제로 어떤 키를 골랐는지==는 반환 타입에 반영하지 못했다.

## 고른 키에도 K라는 이름을 붙이자

```ts
function pluck<T, K extends keyof T>(records: T[], key: K): T[K][] {
  return records.map((r) => r[key]);
}

const titles = pluck(albums, 'title'); // string[]
const years = pluck(albums, 'year'); // number[]
```

`K extends keyof T`로 허용할 키를 제한하고, 반환 타입에는 `T[K][]`를 쓴다. 이제 `'title'`을 넘기면 `K`는 `'title'`로 추론된다. `Album['title']`은 `string`이니 드디어 `string[]`이 나온다.
