---
title: "객체가 스스로 일하면 결합도도 낮아질까?"
description: "오브젝트 1장. 직접 티켓을 팔게 된 매표소에 의존성이 하나 더 생겼다. 장바구니 훅으로 옮겨 보면 어떨까?"
date: 2026-07-16T09:00:00.000Z
updated: 2026-12-25T11:24:15.933Z
category: study
tags: ["오브젝트", "캡슐화", "결합도"]
series: object-oriented
seriesOrder: 1
motif: pencil
color: lavender
keywords: ["자율적인 객체", "결합도"]
---
## 책 내용 정리

### 소프트웨어 모듈이 가져야 하는 세 가지 기능

1. 제대로 실행되어야 한다.
2. 변경에 용이해야 한다.
3. 이해하기 쉬워야 한다.

첫 예제인 극장 코드는 동작은 하지만 나머지 두 가지를 놓친다. 관람객과 판매원이 스스로 일하지 않고 극장이 그들의 가방과 매표소를 직접 뒤지기 때문이다.

```sketch
{
  "kind": "graph",
  "caption": "고치기 전의 극장은 판매원과 관람객뿐 아니라 그들의 매표소와 가방까지 직접 들여다본다. 넷 가운데 하나만 바뀌어도 극장을 함께 고쳐야 한다.",
  "nodes": [
    { "id": "theater", "label": "Theater", "sub": "극장", "col": 1, "row": 1 },
    { "id": "audience", "label": "Audience", "sub": "관람객", "col": 0, "row": 0 },
    { "id": "bag", "label": "Bag", "sub": "가방", "col": 0, "row": 3 },
    { "id": "seller", "label": "TicketSeller", "sub": "판매원", "col": 2, "row": 0 },
    { "id": "office", "label": "TicketOffice", "sub": "매표소", "col": 2, "row": 3 }
  ],
  "edges": [
    { "from": "theater", "to": "audience" },
    { "from": "theater", "to": "bag" },
    { "from": "theater", "to": "seller" },
    { "from": "theater", "to": "office" }
  ],
  "highlight": "theater"
}
```

### 의존성

- 의존성은 **변경**에 대한 영향을 암시한다.
- 의존성이라는 말에는 어떤 객체가 변경될 때 그 객체에게 의존하는(즉, 그 객체를 사용하는) 다른 객체도 함께 변경될 수 있다는 사실이 내포되어 있다.

> [!tip]
> 애플리케이션의 기능을 구현하는 데 필요한 최소한의 의존성만 유지하고 불필요한 의존성을 제거하는 것이 목표다.

### 결합도

객체 사이의 의존성이 과한 경우 **결합도(coupling)**가 높다고 한다. 반대로 객체들이 합리적인 수준으로 의존할 경우 결합도가 낮다고 한다.

결합도는 의존성과 관련되어 있기 때문에 변경과 관련이 있다.

- 두 객체 사이의 결합도가 높으면 **함께 변경**될 확률이 높아진다.
- 그래서 변경이 어려워진다.

객체 사이의 결합도를 낮춰 변경이 용이한 설계를 만드는 것이 목표다.

### 캡슐화

- 개념적이나 물리적으로 객체 내부의 세부적인 사항을 감추는 것이다.
- 변경하기 쉬운 객체를 만드는 것이 목적이다. 캡슐화를 통해 객체 내부로의 접근을 제한해서 객체 사이의 결합도를 낮추는 식이다.

> [!tip]
> 객체가 내부 구현을 캡슐화하여 감추고 **인터페이스만을 외부에 공개하여 이에 의존하도록** 하면 변경의 영향 범위가 객체 내부로 제한된다. 그래서 객체 사이의 **결합도를 낮추고 변경하기 쉬워진다.**

> [!question]
> 내부 구현을 캡슐화하여 인터페이스(메서드)에 의존하도록 한다는 것은 구현을 감추는 '추상화'를 했다고 볼 수 있는 것 아닌가?
>
> 캡슐화를 통해 객체(컴포넌트) 사이의 의존성을 관리하다 보면 자연스럽게 추상화 수준을 맞추는 것을 신경 쓰게 될 것 같다. (feat. 함수형 프로그래밍)

> [!note]
> 이 질문의 답은 4장에서 책이 직접 내놓는다. 책은 캡슐화를 "외부에서 알 필요가 없는 부분을 감춤으로써 대상을 단순화하는 추상화의 한 종류"라고 부른다.

### 응집도

응집도를 높이기 위해서는

- 밀접하게 연관된 작업만을 수행하고 연관성 없는 작업은 다른 객체에게 위임해야 한다.
- 객체는 자신의 데이터를 스스로 책임지고 처리하는 자율적인 존재여야 한다.

결국 외부의 간섭을 배제하고 메시지를 통해서만 협력하는 자율적인 객체들의 관계를 만드는 것이다.

### OOP(Object-Oriented Programming)

> [!quote]
> 객체지향 설계에서는 독재자가 존재하지 않고 각 객체에 책임이 적절하게 분배된다. 따라서 각 객체는 **자신을 스스로 책임**진다. 객체지향 애플리케이션은 스스로 책임을 수행하는 자율적인 객체들의 공동체를 구성함으로써 완성된다. 이런 관점에서 객체지향 프로그래밍을 흔히 **데이터와 프로세스를 하나의 단위로 통합해 놓는 방식**으로 표현하기도 한다.
>
> 비록 이 관점이 객체지향을 구현 관점에서만 바라본 지극히 편협한 시각인 것은 맞지만 객체지향에 갓 입문한 사람들에게 어느 정도 도움이 되는 실용적인 조언인 것 또한 사실이다.
> (p. 28)

OOP의 정의를 프론트엔드에 접목해 단어를 치환한다면, 데이터(**상태**)와 프로세스(**로직**)가 동일한 모듈(**컴포넌트**) 내부에 위치하도록 프로그래밍하는 방식이다.

각 컴포넌트는 해당 컴포넌트의 책임에 따라 상태와 로직을 내부에 캡슐화하여 관리한다. 컴포넌트가 바뀔 때 그 영향 범위가 퍼져 나가지 않도록 부모와 자식 사이의 결합도를 낮추는 방식으로 설계하는 것이 좋을 것 같다.

> [!quote]
> 이 책을 읽고 나면 객체지향 안에는 단순히 데이터와 프로세스를 하나의 객체 안으로 모으는 것 이상의 무엇이 있다는 점을 알게 될 것이다. 사실 객체지향 설계의 핵심은 적절한 객체에 적절한 책임을 할당하는 것이다. 객체는 **다른 객체와의 협력**이라는 문맥 안에서 특정한 역할을 수행하는 데 필요한 **적절한 책임을 수행**해야 한다. 따라서 객체가 어떤 데이터를 가지느냐보다는 **객체에 어떤 책임을 할당할 것이냐**에 초점을 맞춰야 한다.
> (p. 29)

자꾸 "객체 \=\= 컴포넌트"로 읽힌다. 컴포넌트 내부에는 해당 컴포넌트의 적절한 책임에 따른 데이터(상태)와 프로세스(로직)가 있고, 컴포넌트끼리 메시지를 보내면서 협력하고 있기 때문이다.

책에는 판매원과 관람객이 스스로 일하도록 바꾼 뒤의 협력 흐름이 그려져 있다. React로 보자면 상위 컴포넌트가 하위 컴포넌트의 인터페이스에 **단방향으로 의존**하도록 설계된 모습이다.

```sketch
{ "kind": "graph", "caption": "극장은 판매원에게, 판매원은 매표소와 관람객에게 요청만 보내고 안쪽 사정은 모른다.",
  "nodes": [
    { "id": "theater", "label": "Theater", "col": 0, "row": 0 },
    { "id": "seller", "label": "TicketSeller", "col": 0, "row": 2 },
    { "id": "office", "label": "TicketOffice", "col": 2, "row": 2 },
    { "id": "audience", "label": "Audience", "col": 0, "row": 4 }
  ],
  "edges": [
    { "from": "theater", "to": "seller", "label": "sellTo" },
    { "from": "seller", "to": "office", "label": "getTicket" },
    { "from": "seller", "to": "audience", "label": "buy" }
  ],
  "highlight": "seller" }
```

### 객체지향 설계

훌륭한 설계는 적절한 트레이드오프의 결과물이다.

> [!quote]
> 무생물 역시 스스로 행동하고 자기 자신을 책임지는 자율적인 존재로 취급한 것이다. 비록 현실에서는 수동적인 존재라고 하더라도 일단 객체지향의 세계에 들어오면 모든 것이 능동적이고 자율적인 존재로 바뀐다.
>
> 훌륭한 객체지향 설계란 소프트웨어를 구성하는 **모든 객체들이 자율적으로 행동하는 설계**를 가리킨다.
>
> 따라서 이해하기 쉽고 변경하기 쉬운 코드를 작성하고 싶다면 차라리 한 편의 애니메이션을 만든다고 생각하라.
> (pp. 33-34)

참신한 관점이었다. 컴포넌트와 훅도 자율적인 존재로 볼 수 있을까? 볼 수 있다면 각 존재의 책임을 더 명확하게 판단할 수 있을까?

> [!quote]
> 설계란 코드를 배치하는 것이다. (중략) 좋은 설계란 **오늘 요구하는 기능을 온전히 수행하면서 내일의 변경을 매끄럽게 수용할 수 있는 설계**다.
>
> 변경을 수용할 수 있는 설계가 중요한 이유는 **요구사항이 항상 변경**되기 때문이다. (중략) 그리고 변경을 수용할 수 있는 설계가 중요한 또 다른 이유는 **코드를 변경할 때 버그가 추가될 가능성이 높기 때문**이다. (중략) 코드 수정을 회피하려는 가장 큰 원인은 두려움이다. 그리고 그 두려움은 요구사항 변경으로 인해 버그를 추가할지도 모른다는 불확실성에 기인한다.
>
> 따라서 우리가 진정으로 원하는 것은 **변경에 유연하게 대응할 수 있는 코드**다. (중략) **변경 가능한 코드란 이해하기 쉬운 코드다.**
> (p. 34-36)

> [!quote]
> 불필요한 세부사항을 캡슐화하는 자율적인 객체들이 낮은 결합도와 높은 응집도를 가지고 협력하도록 **최소한의 의존성**만을 남기는 것이 훌륭한 객체지향 설계다.
> (p. 29)

> [!quote]
> TicketSeller가 Audience에 메시지를 전송하기 위해서는 Audience에 대해 알고 있어야 한다. 메시지를 전송하기 위한 이런 지식이 두 객체를 결합시키고 이 결합이 객체 사이의 의존성을 만든다.
>
> 훌륭한 객체지향 설계란 **협력하는 객체 사이의 의존성을 적절하게 관리**하는 설계다.
> (p. 36)

객체지향 관점에서 코드를 바라보면 각 객체는 자신의 상태를 책임지는 자율적인 존재이지만, 동시에 다른 객체들과 협력하며 상호작용하는 존재이기도 하다. 상호작용은 의존성을 낳는다.

결국 훌륭한 설계란 낮은 결합도와 높은 응집도를 가지고 객체들이 협력하도록 ==의존성을 적절하게 관리하는 것==이다.

> [!tip]
> **불필요한 세부 구현 캡슐화 → 낮은 결합도와 높은 응집도**
>
> 설계를 어렵게 만드는 것은 의존성이다. 해결 방법은 불필요한 의존성을 제거해서 객체 사이의 결합도를 낮추는 것이다. 세부 구현을 감춰 캡슐화하고 인터페이스에 의존하도록 해서 결합도를 낮추고 응집도를 높인다.

### 코드 실습: 극장 예제를 React로 옮겨 보기

원본 코드에서는 `Theater` 컴포넌트가 매표소와 관람객의 상태를 모두 들고, 입장 핸들러 안에서 둘을 직접 바꾼다. 화면 부분을 빼고 핸들러만 보면 이렇다.

```tsx
const TICKET_FEE = 10000;

const handleEnter = (audience, setAudience) => {
  if (audience.hasInvitation) {
    setTicketOffice((prev) => ({
      ...prev,
      tickets: prev.tickets - 1,
    }));
    setAudience({
      ...audience,
      hasInvitation: false,
      hasTicket: true,
    });
  } else {
    if (audience.amount >= TICKET_FEE) {
      setAudience({
        ...audience,
        amount: audience.amount - TICKET_FEE,
        hasTicket: true,
      });

      setTicketOffice((prev) => ({
        ...prev,
        tickets: prev.tickets - 1,
        amount: prev.amount + TICKET_FEE,
      }));
    } else {
      alert('현금이 부족합니다.');
    }
  }
};
```

`Theater`의 책임이 많다.

- ticketOffice의 상태 관리
- audience의 상태 관리

ticketOffice가 본인의 상태와 로직을 **자율적으로** 가지고 있을 수 있도록 만들어 보자.

```ts
export const useTicketOffice = (tickets: number, amount: number) => {
  const [ticketOffice, setTicketOffice] = useState({
    tickets,
    amount,
  });

  return {
    ticketOffice,
    setTicketOffice,
  };
};
```

ticketOffice 상태를 커스텀 훅으로 추출하여 캡슐화했다. 하지만 이것만으로는 부족하다. `handleEnter` 핸들러에 `setTicketOffice`가 남아 있다.

초대장 소유 여부에 따른 분기 처리는 `Theater`의 책임이다. 그래서 분기 흐름은 그대로 두되, ticketOffice의 세부 구현(setState)을 캡슐화한다.

```ts
export const useTicketOffice = (tickets: number, amount: number) => {
  const [ticketOffice, setTicketOffice] = useState({
    tickets,
    amount,
  });

  // ticketOffice가 audience에 의존한다 (hasInvitation)
  const handleTicketOffice = (hasInvitation: boolean) =>
    setTicketOffice((prev) => ({
      ...prev,
      tickets: prev.tickets - 1,
      amount: prev.amount + (hasInvitation ? 0 : TICKET_FEE),
    }));

  return {
    ticketOffice,
    setTicketOffice,
    handleTicketOffice,
  };
};
```

책의 예제와 같이 **ticketOffice와 audience 사이의 의존성이 추가됐다.**

> [!conclusion]
> useTicketOffice의 자율성은 높였지만 전체 설계의 관점에서는 결합도가 상승했다.

> [!question]
> "적절한 결합도"인가?

> [!note]
> 책의 개발팀도 같은 자리에서 멈춘다. 매표소의 자율성과 관람객에 대한 결합도를 둘 다 만족시키는 방법이 떠오르지 않자, 매표소의 자율성보다 관람객에 대한 결합도를 낮추는 쪽을 고른다. 같은 기능도 여러 방법으로 설계할 수 있으니 무엇을 먼저 지킬지 골라야 하고, 그래서 책은 설계를 트레이드오프의 산물이라고 말한다. (p. 33)

관람객 쪽도 훅으로 나눴다.

```ts
export interface Audience {
  amount: number;
  hasInvitation: boolean;
  hasTicket: boolean;
}

export const useAudience = ({ amount, hasInvitation, hasTicket }: Audience) => {
  const [audience, setAudience] = useState({
    amount,
    hasInvitation,
    hasTicket,
  });

  const handleAudience = (audience: Audience) => setAudience(audience);

  return {
    audience,
    setAudience,
    handleAudience,
  };
};
```

```ts
// TO-BE
const handleEnter = (
  audience: Audience,
  handleAudience: (next: Audience) => void,
) => {
  // audience를 한 번 더 캡슐화할 수 있지 않을까?
  // useAudience 내부 핸들러로 하나의 책임으로 분리
  const hasInvitation = audience.hasInvitation;

  if (hasInvitation) {
    handleTicketOffice(hasInvitation);
    handleAudience({
      ...audience,
      hasInvitation: false,
      hasTicket: true,
    });
  } else {
    if (audience.amount >= TICKET_FEE) {
      handleTicketOffice(hasInvitation);
      handleAudience({
        ...audience,
        amount: audience.amount - TICKET_FEE,
        hasTicket: true,
      });
    } else {
      alert('현금이 부족합니다.');
    }
  }
};
```

> [!note]
> 원래 TO-BE 코드는 `handleEnter(audience)` 하나만 받으면서 안에서 `handleAudience`를 불렀다. 그런데 컴포넌트에서는 관람객마다 `handleAudience1`, `handleAudience2`로 이름을 바꿔 꺼냈기 때문에 `handleAudience`라는 이름이 없다. 그래서 여기서는 관람객의 핸들러를 함께 넘기도록 고쳐 적었다. 화면 부분은 원본과 같아서 뺐다.

## 읽으며 생각한 것

### 캡슐화도 추상화일까?

세부 구현을 감추고 바깥에는 필요한 요청만 보여 준다는 점에서 캡슐화도 추상화의 한 종류라고 느꼈다. 무엇을 하는지만 남기고 어떻게 하는지는 지우기 때문이다.

### 객체를 컴포넌트로 읽어 보면

책의 용어를 프론트엔드에 옮겨 보면 이렇게 대응된다.

| 책 | 프론트엔드 |
| --- | --- |
| 데이터 | 상태 |
| 프로세스 | 로직 |
| 모듈 | 컴포넌트 |

컴포넌트는 자기 상태와 로직을 함께 감싸고 있으니 책에서 말하는 ((객체))에 가깝게 읽혔다. 그렇다면 컴포넌트와 훅도 자율적인 존재로 볼 수 있을지 궁금해졌다.

### 코드를 바꾸기 무서운 이유

깃허브에 이전 버전이 다 남아 있는데도 코드를 고치기가 무서울 때가 있다. 하나를 바꾸면 어디가 같이 깨질지 모르기 때문이다. 설계가 하는 일은 결국 이 두려움을 줄이는 것 같다. 바꿀 때 영향을 받는 범위를 미리 좁혀 두는 것이다.

> [!question]
> 극장 예제를 React로 옮겨 `useTicketOffice`와 `useAudience`로 나눴다. `handleTicketOffice(hasInvitation)`처럼 매표소 쪽이 초대장 여부를 받게 하면 의존성이 하나 늘어난다. 책의 개발팀처럼 자율성을 조금 내려놓아야 할까, 아니면 이 정도는 적절한 결합도일까?

## 매표소와 장바구니에 적용해 보기

처음에는 객체의 자율성이 높아질수록 결합도는 낮아진다고 이해했다. 그런데 매표소가 스스로 티켓을 팔게 만들었더니 전에는 몰라도 됐던 관객을 알아야 했다.

### 매표소가 관객을 알게 된 이유

판매원이 매표소에서 티켓을 꺼내 관객에게 건네고, 받은 돈을 매표소에 넣는다. 이때 매표소는 누가 티켓을 사는지 몰라도 된다.

판매원이 매표소에 티켓을 팔아 달라고 요청하면 어떨까? 이제 매표소가 티켓을 꺼내 관객에게 건네고 돈을 받는다. 판매원은 매표소 안에서 돈과 티켓을 어떻게 관리하는지 몰라도 된다. 대신 매표소에 ((관객))에 대한 의존성이 새로 생긴다.

```sketch
{
  "kind": "graph",
  "caption": "매표소가 티켓을 직접 팔면 매표소에서 관객으로 가는 화살표가 하나 더 생긴다.",
  "nodes": [
    { "id": "seller", "label": "판매원", "col": 0, "row": 0 },
    { "id": "office", "label": "매표소", "col": 2, "row": 0 },
    { "id": "audience", "label": "관객", "col": 1, "row": 2 }
  ],
  "edges": [
    { "from": "seller", "to": "office", "label": "팔아 달라" },
    { "from": "seller", "to": "audience" },
    { "from": "office", "to": "audience", "label": "새 의존성" }
  ],
  "highlight": "office"
}
```

그래서 결합도를 볼 때 질문을 두 가지로 나눠 봤다.

> [!question]
> ==누구를 알아야 할까?== 그 객체가 내부에서 어떻게 일하는지는 어디까지 알아야 할까?

- **누구를 아는가:** 협력하는 이상 필연적이고, 자율성을 높이면 오히려 늘어나기도 한다.
- **내부 구현이 어떻게 돌아가는지 아는가:** 캡슐화가 줄이는 건 이쪽이다.

협력이 기본인 이상 의존성 자체는 없앨 수 없다. 관리해야 할 것은 얼마나 많이 의존하는가가 아니라 내부를 얼마나 아는가다. 외부에서 객체의 내부 구현을 모를수록 구현에 대한 결합은 낮아지고 그 객체는 자율적이 된다. 다만 '누구를 아는가'라는 결합은 그대로 남는다.

### 장바구니가 꽉 찼는지는 누가 확인할까?

컴포넌트와 훅도 각자 자율적으로 일할 수 있을까 싶어서 장바구니를 예로 들어 봤다. 상품은 열 개까지만 담을 수 있다고 하자.

```tsx
const { items, setItems } = useCart();

function handleAdd(item: Item) {
  if (items.length >= 10) return;
  setItems([...items, item]);
}
```

다른 화면에도 상품을 담는 버튼이 생기면 거기서도 수량을 확인해야 한다. 훅 안에서 수량을 확인하고 컴포넌트에는 `add`만 넘겨주면 어떨까?

```tsx
const { add } = useCart();

function handleAdd(item: Item) {
  add(item);
}
```

여전히 컴포넌트는 `useCart`를 호출한다. 다만 이제 상품을 ==몇 개까지 담을 수 있는지==는 몰라도 된다. 열 개에서 스무 개로 제한이 바뀌면 훅 안의 규칙만 고치면 된다.

사라진 건 의존 자체가 아니라 내부 규칙에 대한 의존이다. 반대로 훅이 `items`를 통째로 노출하는 순간 그 훅은 자율성을 잃는다.
