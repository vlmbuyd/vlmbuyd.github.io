---
title: "할인이 없는 영화에도 할인 정책이 필요할까요?"
description: "오브젝트 2장. 할인이 없을 때 영화가 직접 분기하는 방법과 할인 금액을 0원으로 돌려주는 정책을 비교했습니다."
date: 2026-07-29T09:00:00.000Z
category: study
tags: ["오브젝트", "다형성", "합성"]
series: object-oriented
seriesOrder: 2
motif: pencil
color: lavender
---
영화 예매 규칙을 정리하면서 영화 한 편에 할인 정책이 없을 수도 있고, 있으면 한 가지만 적용한다고 적었습니다. 그런데 책에서는 할인을 안 하는 경우에도 `NoneDiscountPolicy`라는 클래스를 만들었습니다. 할인 금액이 0원이라는 걸 표현하려고 클래스까지 만들어야 할까요?

## 영화가 할인을 건너뛴다면

평소라면 할인 정책이 없을 때 기본요금을 바로 반환했을 겁니다. 타입스크립트로 써 보면 다음과 같습니다.

```ts
function feeFor(screening: Screening, policy?: DiscountPolicy) {
  if (!policy) return screening.fee;
  return screening.fee - policy.discountFor(screening);
}
```

보통은 할인 정책이 할인 금액을 계산합니다. 그런데 ==할인이 없을 때만== 영화가 직접 할인액을 0원으로 결정합니다.

## 할인 정책이 0원을 돌려준다면

```ts
interface DiscountPolicy {
  discountFor(screening: Screening): number;
}

const noDiscount: DiscountPolicy = {
  discountFor: () => 0,
};

function feeFor(screening: Screening, policy: DiscountPolicy) {
  return screening.fee - policy.discountFor(screening);
}
```

할인이 없는 영화를 만들 때는 `noDiscount`를 넘깁니다. 이제 영화는 정액 할인, 비율 할인, 할인 없음 중 어떤 정책을 받든 ((할인 금액))을 요청하고 기본요금에서 뺍니다.

할인이 없으면 바로 기본요금을 반환하는 쪽이 읽기에는 익숙했습니다. 두 번째 방법에서는 정책을 정하는 코드까지 찾아봐야 어느 영화에 할인이 없는지 압니다. 대신 ==할인액을 결정하는 책임==은 언제나 할인 정책에 있습니다.

책에서 클래스를 추가한 이유도 여기에 있었습니다. 위 예제처럼 같은 요청에 응답할 수 있는 객체를 넘기면 타입스크립트에서는 클래스 선언 없이도 정책을 추가할 수 있습니다.
