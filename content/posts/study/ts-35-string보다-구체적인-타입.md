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
---
## 책 내용 정리

- `string`은 범위가 너무 넓다. 들어올 값이 정해져 있다면 리터럴 유니온처럼 더 좁은 타입을 쓴다.
- 좁은 타입을 쓰면 타입 체커가 오류를 잡고, 다른 함수로 값을 넘겨도 타입 정보가 유지되며, 타입의 의미를 문서로 남길 수 있다.
- 객체의 속성 이름을 매개변수로 받을 때는 `string` 대신 `keyof T`를 쓴다.
- 키를 제네릭 `K extends keyof T`로 받으면 반환 타입도 `T[K][]`처럼 정확해진다.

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
