---
title: "녹음 방식이 하나 더 생기면 어디를 고쳐야 할까?"
description: "오브젝트 5장. 책임을 할당하는 원칙을 정리하고, knot의 녹음 훅에 카메라 녹음이 추가되는 상황을 다형성으로 풀어 봤다."
date: 2026-09-21T09:00:00.000Z
category: study
tags: ["오브젝트", "책임 할당", "다형성"]
series: object-oriented
seriesOrder: 5
motif: pencil
color: lavender
keywords: ["GRASP", "다형성"]
---
5장을 읽으며 책임을 나누는 원칙은 이해했는데, 정작 내 코드에서 첫 메시지를 고르는 일이 가장 어렵다는 생각이 들었다. 그래서 knot의 녹음 기능으로 직접 따라가 봤다.

## 책 내용 정리

### (복습) 데이터 중심 설계에서 책임 중심 설계로

#### 데이터보다 행동을 먼저 결정하라

객체에게 중요한 것은 데이터가 아니라 외부에 제공하는 행동이다. 그리고 객체가 수행하는 행동은 곧 객체의 책임을 의미한다. 객체의 책임을 먼저 결정한 후에 그에 맞는 객체의 상태를 결정하라.

#### 협력이라는 문맥 안에서 책임을 결정하라

객체에게 어떤 책임을 할당해야 하는가? 협력에 적합해야 한다. 협력에 적합한 책임이란 메시지 수신자가 아니라 **메시지 전송자에게 적합한 책임**을 의미한다. 책임은 ==메시지를 보내는 쪽에 맞춰== 정해야 한다. **메시지를 전송하는 클라이언트의 의도에 적합한 책임을 할당**해야 한다.

> [!quote]
> 메시지를 먼저 결정하기 때문에 메시지 송신자는 메시지 수신자에 대해 어떠한 가정도 할 수 없다. 메시지 전송자의 관점에서 메시지 수신자가 깔끔하게 캡슐화되는 것이다.
> (p. 136)

클라이언트 입장에서 메시지 수신자가 그걸 "어떻게 구현"할지에 대해서는 관심 없다. 클라이언트는 그저 "나 이거 필요해, 해줘"라는 메시지만 요청할 뿐이다.

### GRASP 패턴

> [!tip]
> **General Responsibility Assignment Software Pattern.** 일반적인 책임 할당을 위한 소프트웨어 패턴이다. 객체에게 책임을 할당할 때 지침으로 삼을 수 있는 원칙들을 말한다.

이 장에는 여섯 가지 패턴이 나온다.

| 패턴 | 책임을 맡기는 기준 | 영화 예매에서는 |
| --- | --- | --- |
| INFORMATION EXPERT (정보 전문가) | 필요한 정보를 알고 있는 객체에게 맡긴다. | 영화가 가격을 계산한다. |
| LOW COUPLING (낮은 결합도) | 전체 결합도가 낮은 쪽을 고른다. | 할인 조건은 이미 결합된 영화와 협력한다. |
| HIGH COHESION (높은 응집도) | 응집도가 높은 쪽을 고른다. | 상영은 요금 계산에 관여하지 않는다. |
| CREATOR (창조자) | 만들 객체와 이미 연결된 객체에게 맡긴다. | 상영이 예매를 만든다. |
| POLYMORPHISM (다형성) | 타입마다 다른 행동은 그 타입에게 맡긴다. | 순번 조건과 기간 조건이 할인 여부를 각자 판단한다. |
| PROTECTED VARIATIONS (변경 보호) | 바뀔 부분을 안정적인 인터페이스 뒤에 감춘다. | 영화는 할인 조건의 종류를 모른다. |

#### 도메인 모델

- 도메인 모델은 도메인을 개념적으로 표현한 것이다.
- 도메인 모델은 구현을 염두에 두고 구조화되어야 한다. 도메인을 사실적으로 그대로 투영한 모델보다 구현에 도움이 되는 것이 더 중요하다!

올바른 구현을 이끌어낼 수만 있다면 어떤 구조의 도메인 모델도 정답이다.

#### 정보 전문가에게 책임을 할당하라

> [!tip]
> **객체는 상태와 행동을 통합한 캡슐화 단위다.**
>
> - 객체는 자신의 상태를 스스로 처리하는 자율적인 존재여야 한다.
> - 객체의 책임과 책임을 수행하는 데 필요한 상태는 동일한 객체 안에 존재해야 한다.

> [!quote]
> 객체에게 책임을 할당하는 첫 번째 원칙은 책임을 수행할 정보를 알고 있는 객체에게 책임을 할당하는 것이다. GRASP에서는 이를 INFORMATION EXPERT(정보 전문가) 패턴이라고 부른다.
> (p. 139)

> [!note]
> 여기서 말하는 정보는 데이터와 다르다. 정보를 '알고' 있다고 해서 그 정보를 '저장'하고 있을 필요는 없다. 정보를 줄 수 있는 다른 객체를 알고 있거나, 필요할 때 계산해서 제공해도 된다. (p. 139)

1. **책임을 수행하는 데 필요한 정보를 가지고 있는 객체에게 할당**하라.
2. 책임을 수행하기 위한 객체 내부로 들어가 메시지를 처리하기 위해 필요한 절차와 구현을 고민하자. 객체가 책임을 수행하는 데 필요한 작업을 구상해보고 스스로 처리할 수 없는 작업이 무엇인지 가릴 정도의 수준이면 된다.
3. 스스로 처리할 수 없는 작업이 있다면 외부에 도움을 요청한다(새 메시지).
4. 이 메시지가 새로운 객체의 책임으로 할당된다.

책임 중심 설계에서는 "적절한 메시지"를 선정하는 과정이 중요하다. 메시지가 곧 책임이고, 책임을 수행하기 위해 객체가 구성되기 때문이다.

> [!question]
> 책에서는 "적절한 메시지"를 선정하는 것이 너무 당연스럽게 흘러가는데, 사실 이 부분이 제일 어려운 부분이지 않을까?

> [!quote]
> *예매하라* 메시지를 완료하기 위해서는 예매 가격을 계산하는 작업이 필요하다.
> (p. 140)

내가 영화 예매 시스템에 객체들의 책임을 설계한다고 할 때 Screening 객체에 대해 "가격을 계산하라"는 협력에 이상적인 메시지를 바로 뽑아낼 수 있을까? "가격을 계산"하는 책임 외에도 예매를 구성하는 데에는 너무 다양한 요소가 있을 텐데. 또, "예매하라"는 메시지에 대해서는 바로 Reservation 객체를 구성할 생각부터 하지 않았을까?

> [!note]
> 책은 두 질문을 번갈아 던지며 메시지를 찾는다. "메시지를 전송할 객체는 무엇을 원하는가?", "메시지를 수신할 적합한 객체는 누구인가?" Screening은 예매하라는 메시지를 받지만 가격을 계산할 정보가 없다. 그래서 "가격을 계산하라"가 새 메시지가 되고 Movie가 받는다. Movie는 할인이 되는지 혼자 판단할 수 없으니 "할인 여부를 판단하라"를 DiscountCondition에게 보낸다. (pp. 139-141)

```sketch
{
  "kind": "graph",
  "caption": "혼자 처리할 수 없는 일이 다음 객체에게 보내는 메시지가 되고, 그 메시지가 받는 객체의 책임이 된다.",
  "nodes": [
    { "id": "s", "label": "Screening", "sub": "예매하라를 받는다", "col": 0, "row": 0 },
    { "id": "m", "label": "Movie", "sub": "가격 정보를 안다", "col": 2, "row": 0 },
    { "id": "d", "label": "DiscountCondition", "sub": "할인 조건을 안다", "col": 2, "row": 2 }
  ],
  "edges": [
    { "from": "s", "to": "m", "label": "가격 계산" },
    { "from": "m", "to": "d", "label": "할인 여부 판단" }
  ],
  "highlight": "m"
}
```

의도는 알겠지만 도메인 모델 구성을 현실에서도 그렇게 수월하게 진행할 수 있을지는 모르겠다.

지금 당장 적용할 수 있는 방법으로는 이 정도가 있다.

- 컴포넌트의 로직을 훅에게 위임
- 훅에서 다시 훅에게 위임

```text
RecorderBar 컴포넌트
└─ useRecorderBar
   ├─ RecorderBar의 로직 구현
   ├─ elapsedSeconds를 화면에 표시할 형식으로 변환
   ├─ 녹음 관련 사용자 동작 관리
   ├─ 녹음 종료 후 홈으로 이동
   └─ useRecording 사용
      ├─ 녹음 관련 상태 관리
      ├─ elapsedSeconds 계산
      └─ useInterval로 현재 시각 갱신
```

```sketch
{"kind": "layers", "caption": "녹음 바는 위에서 아래로 일을 맡긴다. 녹음을 직접 다루는 곳은 useRecording 한 층뿐이다.", "layers": [{"label": "RecorderBar", "items": ["무엇을 보여 줄지", "버튼을 누르면 무엇을 할지"]}, {"label": "useRecorderBar", "items": ["시간 표시 형식", "사용자 동작", "홈으로 이동"]}, {"label": "useRecording", "items": ["녹음 상태", "경과 시간 계산"]}, {"label": "useInterval", "items": ["현재 시각 갱신"]}], "arrow": "down", "arrowNote": "아래 훅에 요청을 맡긴다", "highlight": 2}
```

협력 관계로 보면 이렇다.

- `RecorderBar`는 `useRecorderBar`에게 무엇을 보여줄지(`isPaused`, `elapsedTime`)와 버튼을 누르면 무엇을 할지(`handlePause`, `handleResume`, `handleEnd`)만 요청한다.
- `useRecorderBar`는 녹음 상태는 `useRecording`에게, 화면 이동은 `useNavigateToWorkspaceHome`에게 다시 요청한다.
- `useRecording`은 현재 시각 갱신을 `useInterval`에게 맡긴다.

`RecorderBar`는 녹음 상태가 전역 store에 있는지, 경과 시간을 어떻게 계산하는지 몰라도 되고, `useRecorderBar`도 타이머가 어떻게 도는지 몰라도 된다. 각자 자기 책임 안의 일은 스스로 결정하고(자율성), 나머지는 다른 훅에 맡기는(협력) 구조라서, 함수형에서 말하는 계층 하나하나가 객체지향에서 말하는 역할 하나하나와 겹친다고 봤다.

#### 결합도는 낮게, 응집도는 높게

> [!question]
> DiscountCondition은 Movie와 Screening 중 무엇과 협력하는 것이 좋을까?

**결합도 관점.** 도메인 모델을 봤을 때 Movie와 DiscountCondition은 이미 결합되어 있다. 따라서 Screening과의 결합도를 추가하는 것보다 기존에 결합되어 있는 Movie와 협력하게 하여 전체적인 결합도를 추가하지 않고 협력을 완성할 수 있다.

**응집도 관점.** 만약 Screening이 DiscountCondition과 협력해야 한다면 Screening은 영화 요금 계산과 관련된 책임을 떠안아야 한다. 즉, 예매 요금을 계산하는 방식이 변경될 경우 Screening도 변경해야 한다. Screening은 서로 다른 이유로 변경되는 책임을 짊어지게 되므로 응집도가 낮아진다.

#### 창조자에게 객체 생성 책임을 할당하라

- **CREATOR(창조자) 패턴:** 객체를 생성할 책임을 어떤 객체에게 할당할지에 대한 지침을 제공한다.
- 이미 결합돼 있는 객체에게 생성 책임을 할당하라. 이미 존재하는 객체 사이의 관계를 이용하기 때문에 설계가 낮은 결합도를 유지할 수 있다.

A를 만들 객체로는 아래 조건을 되도록 많이 만족하는 B를 고른다. (p. 145)

- B가 A 객체를 포함하거나 참조한다.
- B가 A 객체를 기록한다.
- B가 A 객체를 긴밀하게 사용한다.
- B가 A 객체를 초기화하는 데 필요한 데이터를 가지고 있다.

Reservation을 만드는 일은 Screening이 맡는다. Screening은 영화, 상영 시간, 상영 순번을 알고 있고, 예매 요금을 계산하는 데 필요한 Movie도 알고 있기 때문이다.

### DiscountCondition 개선하기

문제점은 변경에 취약한 클래스를 포함하고 있다는 것이다. 변경에 취약한 클래스란 코드를 수정해야 하는 이유를 하나 이상 가지는 클래스(낮은 응집도)를 말한다.

> [!question]
> DiscountCondition이 정말 응집도가 낮은가? "할인 조건 판단"이라는 책임으로 묶여 있다고 볼 수는 없는 건가?

```java
public class DiscountCondition {
    private DiscountConditionType type;
    private int sequence;
    private DayOfWeek dayOfWeek;
    private LocalTime startTime;
    private LocalTime endTime;

    public boolean isSatisfiedBy(Screening screening) {
        if (type == DiscountConditionType.PERIOD) {
            return isSatisfiedByPeriod(screening);
        }

        return isSatisfiedBySequence(screening);
    }

    private boolean isSatisfiedByPeriod(Screening screening) {
        return dayOfWeek.equals(screening.getWhenScreened().getDayOfWeek()) &&
                startTime.compareTo(screening.getWhenScreened().toLocalTime()) <= 0 &&
                endTime.compareTo(screening.getWhenScreened().toLocalTime()) >= 0;
    }

    private boolean isSatisfiedBySequence(Screening screening) {
        return sequence == screening.getSequence();
    }
}
```

> [!note]
> 기간 조건의 마지막 비교는 상영 시각이 종료 시각보다 늦지 않은지 확인하는 부분이라 `>= 0`이어야 한다. 옮겨 적은 코드에 `<= 0`으로 되어 있던 것을 책의 코드에 맞춰 바로잡았다.

React에서 자주 쓰는 이런 컴포넌트에도 같은 질문을 해 볼 수 있다.

```tsx
function Comp() {
  const { isLoading, data, isSuccess } = useAQuery();

  if (isLoading) return ...
  if (data) return ...
  if (isSuccess) return ...
}
```

> [!quote]
> 응집도가 낮다는 것은 서로 연관성이 없는 기능이나 데이터가 하나의 클래스 안에 뭉쳐져 있다는 것을 의미한다. 따라서 낮은 응집도가 초래하는 문제를 해결하기 위해서는 **변경의 이유에 따라 클래스를 분리해야 한다.**
> (p. 152)

응집도를 같은 책임으로 묶여 있느냐보다 **같은 이유로 함께 변경되는가**로 판단하고 있다.

```text
DiscountCondition
├─ 순번 조건
│  ├─ sequence
│  └─ isSatisfiedBySequence()
│
├─ 기간 조건
│  ├─ dayOfWeek
│  ├─ startTime
│  ├─ endTime
│  └─ isSatisfiedByPeriod()
│
└─ isSatisfiedBy()
   └─ 기간/순번 조건 중 하나를 선택
```

| 메서드 | 변경되는 이유 |
| --- | --- |
| `isSatisfiedBy()` | 새로운 조건 종류 추가 |
| `isSatisfiedBySequence()` | 순번 조건 규칙 변경 |
| `isSatisfiedByPeriod()` | 기간 조건 규칙 변경 |

순번 조건 규칙을 수정해도 기간 조건은 영향을 받지 않는다. 반대로 기간 조건이 바뀌어도 순번 조건은 영향을 받지 않는다. 즉, **서로 다른 시점에 서로 다른 이유로 변경되는 코드가 같은 클래스에 들어 있다.**

> [!tip]
> 설계를 개선하는 작업은 변경의 이유가 하나 이상인 클래스를 찾는 것으로부터 시작하는 것이 좋다.

#### 응집도가 낮은 클래스의 패턴

클래스의 응집도가 낮은지는 세 가지를 살펴보면 알 수 있다.

| 살펴볼 것 | 응집도가 높다 | 응집도가 낮다 | 나누는 기준 |
| --- | --- | --- | --- |
| 변경 이유 | 한 가지 이유로만 변경된다. | 서로 다른 이유로 변경된다. | 변경의 이유 |
| 인스턴스 변수의 초기화 시점 | 생성할 때 모든 속성을 함께 채운다. | 일부만 채우고 나머지는 비워 둔다. | 함께 초기화한 속성 |
| 메서드가 쓰는 인스턴스 변수 | 모든 메서드가 모든 속성을 사용한다. | 사용하는 속성에 따라 메서드 그룹이 나뉜다. | 속성 그룹과 그 그룹에 접근하는 메서드 그룹 |

### 다형성을 통해 분리하기

순번 조건과 기간 조건을 두 클래스로 나누기만 하면 Movie가 두 클래스 양쪽 모두에게 결합된다. 새로운 할인 조건이 생길 때마다 Movie도 함께 수정해야 한다. (pp. 155-156) 그래서 DiscountCondition이라는 역할을 두고 두 조건이 그 역할을 구현하게 한다.

> [!quote]
> 역할을 사용하면 객체의 구체적인 타입을 추상화할 수 있다.
> (p. 156)

DiscountCondition이라는 추상화 계층을 하나 더 둠으로써 기간 조건과 순번 조건에 대한 세부 구현이 Movie까지 새어 나오지 않도록 제한한다.

> [!quote]
> 조건에 따른 변화는 프로그램의 기본 논리다. 프로그램을 if ~ else 또는 switch ~ case 등의 **조건 논리를 사용해서 설계한다면 새로운 변화가 일어난 경우 조건 논리를 수정해야 한다.** 이것은 프로그램을 수정하기 어렵고 변경에 취약하게 만든다.
>
> 대신 다형성을 이용해 새로운 변화를 다루기 쉽게 확장하라.
> (p. 158)

> [!tip]
> **POLYMORPHISM(다형성) 패턴.** 호출자가 객체의 타입을 검사해서 대신 처리하지 말고, 각 타입이 자신의 처리 방법을 직접 가지도록 한다. 같은 메시지에 객체마다 다른 방식으로 응답한다.

#### 프론트엔드에 다형성을 적용한다면?

> [!question]
> 녹음 방식이 마이크 녹음과 화면 녹화로 나뉘는 상황이라면 어떻게 나눌 수 있을까?

**1. 타입을 직접 검사하는 방식**

```ts
type RecordingMode = "microphone" | "screen";

function useRecording(mode: RecordingMode) {
  const startRecording = async () => {
    if (mode === "microphone") {
      await startMicrophoneRecording();
    } else {
      await startScreenRecording();
    }
  };

  const stopRecording = async () => {
    if (mode === "microphone") {
      return stopMicrophoneRecording();
    } else {
      return stopScreenRecording();
    }
  };

  return {
    startRecording,
    stopRecording,
  };
}
```

이 구조에서는 `useRecording`이 다음 두 가지를 모두 알고 있다.

- 어떤 녹음 방식이 존재하는지
- 각 녹음 방식을 어떻게 실행하는지

> [!warning]
> 만약 녹음 방식에 "camera"가 추가된다면? `useRecording`이 모든 녹음 방식을 알고 있기 때문에 훅의 `startRecording`, `stopRecording` 내부 조건문을 모두 수정해야 한다!

**2. 전략 패턴과 DI를 이용해 분리하기**

- **전략 패턴:** 변경 가능한 행동을 별도의 객체로 분리한 뒤 필요에 따라 교체하는 패턴
- **DI:** 객체가 필요한 의존성을 내부에서 직접 만들거나 선택하지 않고 외부에서 전달받는 것

```ts
// 공통 역할, 계약 추상화
type RecordingDriver = {
  start(): Promise<void>;
  stop(): Promise<Blob>;
};

// 갈아끼울 수 있는 구체적인 전략
const microphoneDriver: RecordingDriver = {
  start: startMicrophoneRecording,
  stop: stopMicrophoneRecording,
};

const screenDriver: RecordingDriver = {
  start: startScreenRecording,
  stop: stopScreenRecording,
};
```

여기서 `microphoneDriver`와 `screenDriver`는 내부 구현은 다르지만 둘 다 `start`, `stop`을 제공한다는 동일한 계약을 만족한다.

```ts
function useRecording(driver: RecordingDriver) {
  const startRecording = () => driver.start();
  const stopRecording = () => driver.stop();

  return {
    startRecording,
    stopRecording,
  };
}

function RecorderBar({ driver }: { driver: RecordingDriver }) {
  const { startRecording, stopRecording } = useRecording(driver);

  // driver가 microphone인지 screen인지 알 필요 없음
}
```

구체적인 전략은 상위에서 선택해서 주입한다.

```tsx
function RecorderPage({ mode }: { mode: RecordingMode }) {
  const driver =
    mode === "microphone"
      ? microphoneDriver
      : screenDriver;

  // 의존성 주입
  return <RecorderBar driver={driver} />;
}
```

```sketch
{"kind": "graph", "caption": "녹음 페이지가 녹음 방식을 골라 넣어 주면, 녹음 훅은 어느 방식인지 모른 채 start와 stop만 보낸다.", "nodes": [{"id": "page", "label": "녹음 페이지", "col": 0, "row": 0}, {"id": "bar", "label": "녹음 바", "col": 0, "row": 2}, {"id": "hook", "label": "녹음 훅", "col": 0, "row": 4}, {"id": "role", "label": "녹음 방식", "col": 2, "row": 4}, {"id": "mic", "label": "마이크", "col": 1, "row": 2}, {"id": "screen", "label": "화면", "col": 2, "row": 2}, {"id": "camera", "label": "카메라", "col": 3, "row": 2, "dash": true}], "edges": [{"from": "page", "to": "bar", "label": "주입"}, {"from": "bar", "to": "hook"}, {"from": "hook", "to": "role", "label": "start, stop"}, {"from": "mic", "to": "role"}, {"from": "screen", "to": "role"}, {"from": "camera", "to": "role", "dash": true}], "highlight": "role"}
```

`driver`에는 서로 다른 객체가 들어올 수 있다. 두 객체는 내부 구현이 다르지만 동일한 `RecordingDriver` 계약을 만족한다. `useRecording`은 항상 똑같이 `driver.start()`, `driver.stop()`을 호출하지만, 실제 실행되는 함수는 주입된 객체에 따라 달라진다.

| 주입한 전략 | `driver.start()`가 실행하는 함수 |
| --- | --- |
| 마이크 | `startMicrophoneRecording()` |
| 화면 | `startScreenRecording()` |

> [!tip]
> 같은 역할에 같은 메시지를 보내지만, 실제 객체에 따라 서로 다른 행동이 실행되는 것이 다형성이다.

세 개념을 구분해서 보면 다음과 같다.

- **다형성:** 서로 다른 객체를 같은 `RecordingDriver`로 취급하고, 같은 메서드를 호출할 수 있는 성질
- **전략 패턴:** 변화하는 녹음 방식을 교체 가능한 객체로 분리하는 설계
- **DI:** 선택한 전략을 `RecorderBar` 내부에서 만들지 않고 외부에서 전달하는 방법

다형성의 목적은 조건문을 완전히 제거하는 것이 아니다. **구현을 선택하는 곳은 한곳에 모으고 실제 행동은 각 구현 안에 두는 것**이다. 종류가 고정돼 있고 분기가 단순하다면 `if/else`나 `switch`가 더 명확할 수도 있다.

만약 녹음 방식에 "camera"가 추가된다면? 새로운 전략을 추가한다.

```ts
const cameraDriver: RecordingDriver = {
  start: startCameraRecording,
  stop: stopCameraRecording,
};
```

그리고 `camera`를 선택할 수 있도록 타입과 조립부에도 등록한다.

```ts
type RecordingMode =
  | "microphone"
  | "screen"
  | "camera";

const recordingDrivers = {
  microphone: microphoneDriver,
  screen: screenDriver,
  camera: cameraDriver,
} satisfies Record<RecordingMode, RecordingDriver>;
```

| 코드 | 카메라 녹음을 추가할 때 |
| --- | --- |
| `cameraDriver` | 새로 만든다. |
| `RecordingMode` | `camera`를 추가한다. |
| 전략을 선택하는 조립부 | `camera`를 등록한다. |
| `useRecording` | 바뀌지 않는다. |
| `RecorderBar` | 바뀌지 않는다. |

따라서 "전략만 추가하고 주입해주면 된다"보다는 **새로운 전략과 이를 선택하는 조립부는 변경되지만, 전략을 사용하는 핵심 훅과 컴포넌트는 변경되지 않는다**가 더 정확하다.

> [!tip]
> 새로운 종류가 추가될 때마다 핵심 컴포넌트나 훅의 조건문을 계속 수정해야 하는가? 이 질문에 대한 답이 Yes라면 다형성을 고려해보자!

### 변경으로부터 보호하기

> [!quote]
> DiscountCondition이라는 역할이 Movie로부터 PeriodCondition과 SequenceCondition의 존재를 감춘다는 사실에 주목하라. DiscountCondition이라는 추상화가 구체적인 타입을 캡슐화한다. Movie의 관점에서 DiscountCondition의 타입이 캡슐화된다는 것은 새로운 DiscountCondition 타입을 추가하더라도 Movie가 영향을 받지 않는다는 것을 의미한다.
> (p. 159)

> [!tip]
> **PROTECTED VARIATIONS(변경 보호) 패턴.** 변경이 될 가능성이 높은 것에 대해 캡슐화하라.

### Movie 클래스 개선하기

Movie도 DiscountCondition과 같은 문제를 가지고 있다. 금액 할인 영화와 비율 할인 영화라는 두 가지 타입이 한 클래스 안에 있어서 변경의 이유가 하나 이상이다. 해결 방법도 같다. 타입마다 클래스를 나누고, 할인 금액을 계산하라는 같은 메시지에 각자의 방식으로 응답하게 한다. (pp. 159-162)

```java
public abstract class Movie {
  private Money fee;
  private List<DiscountCondition> discountConditions;

  public Money calculateMovieFee(Screening screening) {
    if (isDiscountable(screening)) {
      return fee.minus(calculateDiscountAmount());
    }
    return fee;
  }

  // 할인 금액을 계산하는 방법은 하위 클래스가 정한다.
  abstract protected Money calculateDiscountAmount();
}

public class AmountDiscountMovie extends Movie {
  private Money discountAmount;

  @Override
  protected Money calculateDiscountAmount() {
    return discountAmount;
  }
}

public class PercentDiscountMovie extends Movie {
  private double percent;

  @Override
  protected Money calculateDiscountAmount() {
    return getFee().times(percent);
  }
}
```

DiscountCondition은 인터페이스로 만들었는데 Movie는 추상 클래스로 만들었다. 할인 조건끼리는 공유할 구현이 없지만, 영화는 할인 방식이 달라도 기본 요금과 할인 여부를 판단하는 코드를 공유해야 하기 때문이다. (pp. 157, 160)

이제 Movie의 타입을 추가하더라도 Screening은 영향을 받지 않는다. 4장에서 Screening의 `switch`까지 새어 나왔던 할인 정책의 종류가 Movie 뒤로 감춰졌다.

### 변경과 유연성

변경에 대비할 수 있는 두 가지 방법이 있다.

- 코드를 이해하고 수정하기 쉽도록 최대한 단순하게 설계
- 코드를 수정하지 않고도 변경을 수용할 수 있도록 유연하게 설계

대부분의 경우에 전자가 더 좋은 방법이지만 유사한 변경이 반복적으로 발생하고 있다면 복잡성이 상승하더라도 유연성을 추가하는 두 번째 방법이 더 좋다.

영화의 할인 정책을 실행 중에 바꿔야 한다는 요구사항이 생겼다고 하자. 상속으로 나눈 Movie는 할인 정책을 바꿀 때마다 새 인스턴스를 만들고 필요한 정보를 복사해야 한다. 할인 정책을 `DiscountPolicy`로 분리해 Movie에 합성하면, 연결된 인스턴스만 교체하면 된다. (p. 164)

```java
movie.changeDiscountPolicy(new PercentDiscountPolicy(...));
```

2장에서 봤던 영화 예매 시스템이 바로 이 구조다. **요소들 사이의 의존성의 정도가 유연성의 정도를 결정**한다.

### 책임 주도 설계의 대안: 리팩터링

적절한 책임과 객체를 고르는 일은 숙련된 설계자에게도 어렵다. (p. 166) 이때 책이 권하는 방법은 최대한 빠르게 목적한 기능을 수행하는 코드를 작성하는 것이다. 아무것도 없는 상태에서 책임과 협력에 관해 고민하기보다는 **일단 실행되는 코드를 얻고 난 후에 코드 상에 명확하게 드러나는 책임들을 올바른 위치로 이동시켜 보자!**

단, 코드를 수정한 후에 동작이 바뀌어서는 안 된다. 캡슐화를 향상시키고, 응집도를 높이고, 결합도를 낮춰야 하지만 동작은 그대로 유지해야 한다.

> [!tip]
> 리팩터링이란 보이는 동작은 바꾸지 않은 채 내부 구조를 변경하는 것이다.

책은 4장의 데이터 중심 코드를 이 방법으로 고친다. (pp. 167-174)

1. 긴 메서드를 응집도 높은 작은 메서드로 나눈다. 응집도 높은 메서드는 변경되는 이유가 단 하나다.
2. 나눈 메서드를 각 메서드가 사용하는 데이터를 가진 클래스로 옮긴다. 메서드 안에서 어떤 클래스의 접근자를 호출하는지 보면 옮길 곳을 알 수 있다.

## 읽으며 생각한 것

### 정말 응집도가 낮은가?

처음에는 둘 다 할인 여부를 판단하니 한 클래스에 있어도 괜찮아 보였다. 그래서 메서드마다 바뀌는 이유를 적어 봤다.

| 메서드 | 바뀌는 이유 |
| --- | --- |
| 순번 조건 확인 | 몇 번째 상영인지 판단하는 규칙이 바뀔 때 |
| 기간 조건 확인 | 요일과 시간을 판단하는 규칙이 바뀔 때 |

==같은 이유로 함께 바뀌는가==를 기준으로 보니 둘은 따로 바뀐다. 비슷한 일을 한다고 같은 곳에 둘 이유는 없었다.

### knot의 녹음 바를 따라가 보면

knot의 녹음 바는 `RecorderBar` 컴포넌트가 `useRecorderBar`를 쓰고, 그 안에서 `useRecording`이 녹음을 제어하고, 경과 시간은 `useInterval`이 맡는다. 화면, 녹음 제어, 시간 계산이 각자 자기 일을 한다.

### 녹음 방식이 늘어난다면

앞의 예시를 녹음 바에 대입해 봤다. 마이크 녹음과 화면 녹음이 있고, `useRecording` 안에서 모드에 따라 분기한다고 하자.

```ts
function start(mode: RecordingMode) {
  if (mode === 'microphone') {
    // 마이크 스트림을 열고 녹음 시작
  } else {
    // 화면 공유 스트림을 열고 녹음 시작
  }
}
```

카메라 녹음이 추가되면 `start`, `stop`, 정리하는 코드마다 분기를 하나씩 늘려야 한다. 그래서 앞에서 만든 `recordingDrivers`에서 드라이버를 고르는 일은 녹음 페이지에 맡기고, 훅은 드라이버만 받게 했다.

```tsx
function RecorderPage({ mode }: { mode: RecordingMode }) {
  return <RecorderBar driver={recordingDrivers[mode]} />;
}

function useRecording(driver: RecordingDriver) {
  // driver.start(), driver.stop()만 호출한다
}
```

`useRecording`은 이제 어떤 드라이버가 들어오는지 모른다. 드라이버는 바깥에서 골라 넣어 준다. 전략 패턴과 의존성 주입을 함께 쓴 모양이 됐다.

카메라가 추가될 때 바뀌는 곳과 그대로인 곳을 나눠 보면 이렇다.

- **바뀌는 곳:** `cameraDriver` 추가, `RecordingMode`와 드라이버 목록에 한 줄 추가
- **그대로인 곳:** `useRecording`, `useRecorderBar`, `RecorderBar`

`satisfies` 덕분에 모드만 추가하고 드라이버를 빠뜨리면 타입 오류가 난다.

### 다형성이 필요한 순간

> [!question]
> 새로운 종류가 추가될 때마다 조건문을 고쳐야 할까?

이 질문에 그렇다고 답하게 되면 다형성을 고려한다. 종류가 고정돼 있고 분기가 짧다면 조건문이 더 읽기 쉽다. 결국 ((변경 보호))도 바뀔 가능성이 보이는 곳에만 쓰는 도구라고 정리했다.

## 스터디에서 나눈 이야기

같은 모임에서 나온 이야기 가운데 AI 초안과 리팩터링, 푸시 알림 사례, 응집도와 `useQuery` 상태 이야기는 [오브젝트 5장, 원칙을 아는 것보다 어려운 것](/posts/오브젝트-5장-원칙을-아는-것보다-어려운-것/)에 따로 적어 두었다. 여기에는 그 글에서 짧게 넘어간 논쟁을 조금 더 자세히 남긴다.

### 정보 전문가라는 말이 헷갈렸던 이유

정보 전문가라는 표현은 직관적으로는 끌리지만 "필요한 정보를 안다"와 "그 데이터를 직접 가진다"의 관계를 설명하는 책의 문장이 혼란스럽다는 비판이 나왔다. 한 크루는 이 관계를 논리 명제로 풀어 보려 했는데, 다른 크루가 대우를 잘못 세웠고 용어 해석도 정확하지 않다고 짚었다. 처음 문제를 꺼낸 크루도 자기 형식화가 틀렸다는 점을 인정했고, 책의 뒷부분 설명을 읽으며 혼란은 어느 정도 풀렸다.

이 이야기는 결국 앞에서 적은 질문과 같은 곳으로 모였다. 원칙은 이해되지만 이미 정해진 객체를 구현하는 것보다 ((어떤 객체가 있어야 하는가))를 처음 정하는 일이 훨씬 어렵다는 것이다.

### SwitchCase 컴포넌트로 분기를 감쌀까

한 크루가 값에 따라 여러 컴포넌트 중 하나를 고르는 `SwitchCase` 컴포넌트를 만들면 JSX를 더 선언적으로 표현할 수 있지 않냐고 물었다. 반론이 여럿 나왔다.

- 컴포넌트로 감싸도 분기 흐름과 코드 길이는 그대로다. 값과 컴포넌트의 연결을 props로 넘기면 오히려 타입 추론과 추적이 더 어려워질 수 있다.
- 이런 목적이라면 기본 `switch` 문이 더 직접적이다.
- 긴 `SwitchCase`와 긴 `switch`는 본질적으로 다르지 않다. 다만 긴 분기가 JSX 안에 그대로 들어가면 반환부를 읽는 흐름이 끊긴다.

긴 분기는 별도 변수나 함수로 계산해 두고 JSX에는 의미 있는 이름 하나만 보이게 하면 도움이 된다는 데는 다들 동의했다. 그렇다고 사용자 정의 컴포넌트가 꼭 필요한 건 아니고, 기본 `switch`를 함수로 빼는 편이 더 단순할 수 있다. 공개된 React 유틸 라이브러리에 비슷한 컴포넌트가 있다는 이야기도 나왔지만 그 사실만으로 결론을 내리지는 않았다.

> [!open]
> 팀이 그 패턴에 익숙하다면 읽는 비용이 줄 수 있다는 장점은 인정했다. 분기 길이, 타입 안전성, JSX 맥락, 팀의 익숙함 가운데 무엇을 더 무겁게 볼지는 정하지 못했다.

### 인터페이스를 두면 곧 DI일까

한 크루가 에러 추적 코드를 정리한 경험을 나눴다. AI가 처음에는 API 에러 처리 흐름과 에러 추적 모듈을 나눠서 제안했는데, 나눈 이유를 이해하지 못해 한곳에 합쳤다고 한다. 그러자 에러 보고와 상관없는 필드와 필터링 책임이 섞이는 게 보여서 다시 나눴다. 최종 구조에서는 사용처가 `ErrorTracker` 인터페이스만 알고, 외부 SDK를 아는 `SentryErrorTracker` 구현체는 사용처에 드러나지 않는다. 특정 도구를 감추고 응집도를 되찾으면서 나중에 다른 추적 도구로 바꿀 여지도 남기려는 의도였다.

이 구조를 무엇이라고 불러야 할지에서 이야기가 갈렸다.

- 인터페이스와 구현체가 있고 사용처가 추상화에 의존하니 다형성과 의존성 역전의 성격이 더 두드러진다는 의견이 있었다.
- 구현체 인스턴스를 한곳에서 만들어 쓰는 것만으로는 "주입"이라고 보기 어렵다는 의견도 나왔다. `ErrorTracker`가 필요한 쪽이 생성자나 함수 파라미터로 `SentryErrorTracker`나 다른 구현체를 바깥에서 받아야 DI가 분명해진다는 설명이었다.
- 합성이나 React의 `children`도 바깥에서 요소를 받아 조합한다는 점에서 DI와 닮았지만, 모든 합성을 곧 DI라고 부르기는 어렵다는 데서 멈췄다.

> [!note]
> 이 기준으로 보면 위 책 내용 정리의 `RecorderPage`가 드라이버를 골라 `RecorderBar`에 넘기는 코드는 바깥에서 구현체를 전달받는 쪽에 해당한다.

> [!open]
> 지금의 `ErrorTracker` 구조를 DI라고 부를 수 있는지, 그렇다면 주입 지점을 어디에 둘지, DI와 DIP가 정확히 어떻게 이어지는지는 더 공부해 보기로 했다.

### openModal인가, 목적이 드러나는 이름인가

책의 "수신자가 아니라 송신자에게 적합한 메시지를 고르라"는 원칙을 폴더 생성 화면에 대입해 봤다. 호출하는 쪽이 원하는 게 정말 "모달을 열어라"인지, "폴더를 만들 입력을 받아라"인지가 쟁점이었다.

- 한쪽은 `openModal`이 구현 방법을 명령하는 절차적인 이름에 가깝다고 봤다. 상위 호출자는 폴더 생성이라는 목적만 요청하고, 모달인지 바텀시트인지 패널인지는 아래 계층이 정하면 UI 수단이 바뀌어도 호출자는 그대로 둘 수 있다.
- 다른 쪽은 모달이 프론트엔드에서 중요한 상호작용인데 이름에서 완전히 감추면 읽는 사람이 실제 동작을 짐작하기 어려워진다고 반박했다.
- 목적과 UI 행위를 함께 담은 이름으로 두 정보를 같이 읽히게 하자는 절충안이 나왔다.
- 원칙만으로는 판단하기 어렵고 실제 호출 구조를 봐야 한다는 의견도 있었다.

> [!open]
> 상위 유스케이스에는 목적을, UI 계층에는 실제 표현 방식을 드러내는 식으로 계층마다 나눠 볼 수도 있다. 다만 이것도 합의한 결론은 아니다.

### 협력하는 대상이 많으면 결합도가 높은 걸까

한 크루가 `handleCreateFolder`처럼 모달 열기, 폴더 생성, 목록 새로고침 같은 잘게 나뉜 책임을 차례로 부르는 함수를 만든 사례를 꺼냈다. 폴더를 만드는 흐름은 한곳에서 읽히지만 협력하는 대상이 많아져 결합이 강해진 것처럼 느껴졌다고 한다.

결합이 새로 생긴 게 아니라 원래 있던 의존 관계가 한 흐름 안에 드러난 것에 가깝다는 답이 나왔다. 세부 구현이 충분히 감춰져 있고 그 함수가 "폴더 생성 흐름"이라는 큰 책임 하나를 맡는다면 오히려 응집된 설계로 볼 수 있다는 의견도 더해졌다.

> [!conclusion]
> 협력선이 많다는 이유만으로 결합도가 나쁘다고 단정하지 않는다. 상위 흐름이 하나의 책임으로 잘 읽히는지가 더 중요하다.

폴더 종류에 따라 분기하는 다른 컴포넌트를 다형성으로 바꿀 수 있을지도 잠깐 이야기했지만 결론까지 가지는 않았다.

### 남은 질문

> [!open]
> - 익숙하지 않은 도메인에서 책임과 메시지를 발견하는 재현 가능한 방법이 있을까?
> - React의 로딩, 에러, 성공 UI는 어떤 경계로 나누는 게 좋을까?
> - 폴더 종류에 따른 UI 분기를 다형성으로 바꿀 만한 가치가 있을까?
