---
title: "string보다 더 구체적인 타입 쓰기"
description: "이펙티브 타입스크립트 아이템 35. 문자열을 남발한 타입의 문제와, pluck 함수를 T, keyof T, K 순서로 좁혀 가는 과정을 정리했습니다."
date: 2026-10-07T00:00:00.000Z
category: study
tags: ["typescript", "이펙티브 타입스크립트", "keyof"]
series: typescript
seriesOrder: 35
motif: ts
color: blue
---
책의 설명이 조금 어렵게 쓰여 있다고 느껴서, 흐름을 다시 잡아 가며 정리한 노트입니다.

## 문자열을 남발한 타입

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

넘기는 두 값과 매개변수가 모두 `string`이라, 타입 체커는 그 문자열이 제목인지 날짜인지 구별하지 않습니다. 매개변수 순서를 뒤집어도 검사를 통과합니다.

## 규칙을 주석이 아니라 타입으로

```ts
interface Album {
  title: string;
  recordingType: string; // 'studio' 또는 'live'여야 함
}
```

사람은 주석을 읽고 두 값 중 하나라는 것을 알지만, 타입스크립트는 `string`만 검사합니다. 이 앨범으로 녹음 방식을 받는 함수 `getAlbumsOfType(recordingType: string)`을 만들면 `'Studio'`도 `'banana'`도 통과합니다. ==주석에 적은 규칙은 함수 매개변수로 이어지지 않습니다.==

규칙을 타입으로 만들면 앨범 속성과 함수 매개변수가 같은 규칙을 공유합니다.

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

책이 말하는 "타입 정보가 유지된다"는 이렇게 앨범 안에서도, 그 값을 받는 함수에서도 `'studio' | 'live'`라는 정보를 쓸 수 있다는 뜻입니다. 함수 매개변수를 그대로 `string`으로 두면 여전히 아무 문자열이나 받으니, 매개변수도 같은 타입으로 선언해야 합니다.

책은 이어서 "타입의 의미를 설명하는 주석을 달라"고도 하는데, 아이템 30에서는 문서에 타입 정보를 쓰지 말라고 했습니다. 이 둘이 부딪힌다고 느껴서 질문으로 남겨 두었습니다.

## pluck을 한 단계씩 좁히기

`pluck`은 객체 배열에서 특정 속성 값만 뽑아 배열로 만드는 함수입니다. 여기에는 서로 연결된 정보가 세 가지 있습니다. 어떤 객체가 들어오는지, 그 객체에서 어떤 속성을 꺼낼 수 있는지, 꺼낸 값은 어떤 타입인지입니다.

**1. `T`로 입력 객체의 타입을 기억합니다.** `any[]`로 받으면 객체가 어떤 속성을 가졌는지 알 수 없습니다. 그래서 요소 타입에 `T`라는 이름을 붙입니다. 다만 `key: string`이면 `'banana'`도 허용되니, 그 속성이 `T`에 있다는 보장이 없습니다.

**2. `keyof T`로 실제로 있는 속성만 받습니다.** `T`가 `Album`이면 `keyof T`는 `'title' | 'year'`입니다. 앞에서 배운 "넓은 `string` 대신 구체적인 타입"이 그대로 적용된 모습입니다.

```ts
function pluck<T>(records: T[], key: keyof T): T[keyof T][] {
  return records.map((r) => r[key]);
}
```

**3. `T[keyof T]`는 모든 속성의 값 타입을 합친 것입니다.** `Album['title']`은 `string`, `Album['title' | 'year']`은 `string | number`입니다. 그래서 `'title'`을 골라도 반환 타입이 `(string | number)[]`가 됩니다.

**4. 고른 키까지 `K`로 기억합니다.**

```ts
function pluck<T, K extends keyof T>(records: T[], key: K): T[K][] {
  return records.map((r) => r[key]);
}

const titles = pluck(albums, 'title'); // string[]
const years = pluck(albums, 'year'); // number[]
```

`K extends keyof T`는 "K는 T의 속성 이름 중 하나"라는 제약입니다. `'title'`을 넘기면 `K`가 `'title'`로 추론되어 `T[K]`가 `string`이 됩니다.

정리하면 ((T로 기억하고)), `keyof T`로 허용할 키를 제한하고, `K`로 고른 키까지 기억해 ==반환 타입을 더 정확하게== 만드는 과정입니다.
