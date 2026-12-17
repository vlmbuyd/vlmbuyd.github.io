---
title: "영화가 요금을 계산해도 할인 정책이 드러나는 이유"
description: "오브젝트 4장. 필드를 감췄는데도 할인 정책이 바뀔 때마다 예매 코드까지 고쳐야 했다. 어디서 정책이 드러났을까?"
date: 2026-08-17T09:00:00.000Z
category: study
tags: ["오브젝트", "응집도", "캡슐화"]
series: object-oriented
seriesOrder: 4
motif: pencil
color: lavender
---
영화의 기본요금 `fee`를 비공개로 두고 `getFee()`로 읽게 만들었다. 그런데 책에서는 이 코드가 캡슐화를 위반했다고 한다.

> [!question]
> 메서드 이름에 필드 이름이 들어갔다는 이유만으로 그렇게 볼 수 있을까?

## 할인 규칙이 바뀌면 어디를 고쳐야 할까?

예매를 담당하는 `ReservationAgency`가 영화에서 기본요금과 할인 금액을 가져와 뺀다고 가정했다.

```ts
const fee = movie.getFee() - movie.getDiscountAmount();
```

정해진 금액을 빼다가 기본요금의 일정 비율을 할인하는 방식으로 바꾸면 예매 코드도 고쳐야 한다. `fee`를 직접 읽지 못하게 막아도 ==요금을 계산하는 규칙==은 영화 밖에 있다.

## 영화가 직접 계산하게 해 봤다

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

이제 정액 할인 계산식이 바뀌면 영화 안에서 고칠 수 있다. 그래도 새 할인 정책이 생기면 예매 코드의 `switch`에 분기를 추가해야 한다. 이번에는 ((정책의 종류))가 메서드 이름과 호출부에 드러났다.

## 예매에 필요한 결과만 요청하면

```ts
const fee = movie.calculateMovieFee(screening);
```

예매할 때는 해당 상영의 요금만 알면 된다. 영화가 어느 할인 정책을 적용할지 결정하면 예매 코드에서는 정책의 종류를 확인할 필요가 없다.

처음에 궁금했던 건 `getFee`였는데, 이름만 보고는 판단하기 어렵겠다. ==정책을 추가할 때 함께 수정해야 하는 코드==를 찾아보니 뭘 감추지 못했는지가 보였다.
