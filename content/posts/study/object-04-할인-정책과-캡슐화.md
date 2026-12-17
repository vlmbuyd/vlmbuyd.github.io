---
title: "영화가 요금을 계산해도 할인 정책이 드러나는 이유"
description: "오브젝트 4장. 필드를 감춘 뒤에도 할인 정책이 바뀔 때마다 예매 코드까지 수정해야 하는 이유를 살펴봤습니다."
date: 2026-08-17T09:00:00.000Z
category: study
tags: ["오브젝트", "응집도", "캡슐화"]
series: object-oriented
seriesOrder: 4
motif: pencil
color: lavender
---
영화의 기본요금 `fee`를 비공개로 두고 `getFee()`로 읽게 만들었습니다. 그런데 책에서는 이 코드가 캡슐화를 위반했다고 합니다. 메서드 이름에 필드 이름이 들어갔다는 이유만으로 그렇게 볼 수 있을까요?

## 할인 규칙이 바뀌면 어떤 코드를 고칠까요?

예매를 담당하는 `ReservationAgency`가 영화에서 기본요금과 할인 금액을 가져와 뺀다고 가정했습니다.

```ts
const fee = movie.getFee() - movie.getDiscountAmount();
```

할인 금액을 빼던 정책이 일정 비율을 할인하는 방식으로 바뀌면 예매 코드도 바뀝니다. `fee`를 직접 읽지 못하게 막아도 ==요금을 계산하는 규칙==은 영화 밖에 있습니다.

## 계산을 영화 안으로 넣어 봤습니다

```ts
switch (movie.getMovieType()) {
  case 'AMOUNT':
    return movie.calculateAmountDiscountedFee();
  case 'PERCENT':
    return movie.calculatePercentDiscountedFee();
  case 'NONE':
    return movie.calculateNoneDiscountedFee();
}
```

이제 정액 할인 계산식이 바뀌면 영화 안에서 고칠 수 있습니다. 그래도 새 할인 정책을 추가하면 예매 코드의 `switch`에 분기를 추가해야 합니다. 이번에는 ((정책의 종류))가 메서드 이름과 호출부에 드러났습니다.

## 예매에 필요한 결과만 요청하면

```ts
const fee = movie.calculateMovieFee(screening);
```

예매할 때는 해당 상영의 요금만 알면 됩니다. 어느 할인 정책을 적용할지 영화가 결정하면 예매 코드에서는 할인 정책의 종류를 확인할 필요가 없습니다.

처음에 품었던 의문으로 돌아가면, `getFee`라는 이름만 보고는 판단하기 어렵습니다. ==정책을 추가할 때 함께 수정해야 하는 코드==를 찾아보니 무엇을 감추지 못했는지 보였습니다.
