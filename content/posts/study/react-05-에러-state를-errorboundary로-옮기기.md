---
title: "에러 state를 ErrorBoundary로 옮기기"
description: "v1에서 컴포넌트마다 반복하던 setState와 throw 두 줄이 v2에서 사라졌다. 사라진 줄이 어디로 갔는지 따라가 보니, 에러 state의 주인이 바뀌어 있었다."
date: 2026-06-17T09:00:00Z
category: study
tags: ["react", "에러 처리", "ErrorBoundary"]
series: react-async
seriesOrder: 5
keywords: ["단일 소스", "showBoundary", "Context"]
motif: react
color: rose
---
v1과 v2의 `UserProfile`을 나란히 놓고 보면, v2에서 두 줄이 사라졌다. 에러를 담아 두던 `useState`와 렌더 중에 다시 던지던 `if (asyncError) throw asyncError`다. 대신 이 한 줄이 생겼다.

```tsx
const { showBoundary } = useErrorBoundary();

useEffect(() => {
  fetchUser().then(setUser).catch(showBoundary);
}, []);
```

> [!question]
> 사라진 두 줄은 어디로 갔을까? `showBoundary`는 어디서 만들어질까?

## showBoundary는 경계가 만든다

```tsx
class ErrorBoundaryV2 extends Component {
  state = { error: null };
  showBoundary = (error: Error) => this.setState({ error });

  render() {
    if (this.state.error) return <Fallback error={this.state.error} />;
    return (
      <BoundaryContext.Provider value={{ showBoundary: this.showBoundary }}>
        {this.props.children}
      </BoundaryContext.Provider>
    );
  }
}
```

`showBoundary`는 ErrorBoundary 클래스 안에서 만든다. `useErrorBoundary`는 그 컨텍스트에서 `showBoundary`를 꺼내 올 수 있는 훅일 뿐이다.

`showBoundary` 안에는 `setState`가 있고, 이 `setState`가 에러 상태를 업데이트한다. v2에서는 ==에러 state를 ErrorBoundary 안에서 단일 소스로 관리하게 됐다.==

> [!note]
> `this.setState`는 `useState`를 흉내 낸 것이 아니라 그 원조다. `extends Component`가 물려준 메서드라서, state가 클래스 안에 있어도 `useState`의 setter와 똑같이 재렌더를 일으킨다.

## 왜 throw가 필요 없어졌을까

v1에서는 컴포넌트가 직접 에러 상태를 관리하고 있었다. 그래서 부모인 ErrorBoundary에 에러를 전달할 방법이 필요했고, 그 방법이 `setState`로 렌더링을 일으킨 뒤 throw로 던지는 것이었다.

v2에서는 클래스가 직접 에러 상태를 관리하고, 그에 따라 fallback을 렌더링한다. 그러니 ((전달 과정))이 생략될 수 있었다. `.catch(showBoundary)`로 에러가 넘어오면 `showBoundary`가 에러 state를 업데이트하고, render 메서드의 if 문이 실행돼서 fallback UI가 보인다. 그리고 `useContext`를 쓰는 훅 덕분에 자식 어디서나 `showBoundary`에 접근할 수 있다.

```tsx
render() {
  if (this.state.error) return <Fallback ... />;   // 34줄: 같은 state로 분기
```

> [!tip]
> v1과 v2의 차이는 "에러 state가 누구에게 있느냐"다. state가 자식에게 있으면 부모로 건너보내야 해서 렌더 중 throw가 필요했다. state가 이미 경계 안에 있으면 건너보낼 것이 없다.

## 두 에러 경로가 한곳으로 모인다

렌더 중에 throw하면 여전히 `getDerivedStateFromError`가 호출되어 에러 상태를 업데이트한다. 비동기 상황, 예를 들어 `.catch()`에서는 `showBoundary`를 통해 에러를 잡고 업데이트한다.

`componentDidCatch`는 이와 별개로 커밋 단계에서 주로 로깅하는 용도로 호출된다. 중간에 `componentDidCatch`가 에러를 잡는다고 헷갈렸다가, 메서드 안을 보고 로깅만 한다는 것을 다시 확인했다.

```tsx
static getDerivedStateFromError(error) { return { error }; }        // 20줄: state를 채움
componentDidCatch(error, info) { this.props.onError?.(error, info); } // 24줄: 로깅만
```

```sketch
{
  "kind": "graph",
  "caption": "렌더 중 throw는 getDerivedStateFromError로, 비동기 에러는 showBoundary로 들어와 경계 안의 state 하나에서 만난다.",
  "nodes": [
    { "id": "rt", "label": "렌더 중 throw", "col": 0, "row": 0 },
    { "id": "ac", "label": "비동기 에러", "col": 0, "row": 2 },
    { "id": "st", "label": "state.error", "col": 1, "row": 1, "shape": "pill" },
    { "id": "fb", "label": "fallback", "col": 2, "row": 1 }
  ],
  "edges": [
    { "from": "rt", "to": "st", "label": "리턴값 병합" },
    { "from": "ac", "to": "st", "label": "showBoundary" },
    { "from": "st", "to": "fb" }
  ],
  "highlight": "st"
}
```

> [!note]
> `onError`는 부모가 넘겨주는 선택 사항인 로깅 콜백이다(예를 들어 Sentry로 보내기). 이 줄을 지워도 fallback은 그대로 뜨고 로깅만 사라진다.

## 버티는 줄을 지워 보면

v2에서 이 구조를 떠받치는 줄은 두 개다. 40줄의 `BoundaryContext.Provider`(자식에게 `showBoundary`를 내려보내는 통로)와 31줄의 `setState`(에러를 state에 넣는 곳)다. 둘 중 하나를 지우면 v1에서 12줄을 지웠을 때처럼 영원한 로딩으로 돌아간다. 에러는 어딘가에서 잡혔지만 화면까지 이어지지 않기 때문이다.

## v1에서 v2까지 흐름

ErrorBoundaryV1에서 에러를 잡는 기본 메서드인 `getDerivedStateFromError`는 자식 컴포넌트가 에러를 throw할 때 React가 호출한다.

문제는 비동기 상황이었다. 비동기 데이터는 `useEffect`에서 받아 `setState`로 업데이트하는 경우가 많은데, `useEffect`는 컴포넌트가 렌더링된 직후에 실행되므로 ErrorBoundary가 지키는 시점(렌더 도중)과 맞지 않는다.

그래서 v1에서는 에러가 나면 `setState`로 렌더링을 일으키고, 컴포넌트 본문이 동기적으로 실행될 때 if 분기로 다시 throw해서 ErrorBoundary가 잡게 했다. v2에서는 이 보일러플레이트를 줄이려고 ErrorBoundary가 직접 에러 상태를 단일 소스로 관리하게 바꿨다. 동기 에러는 throw로 던지고, 비동기 에러는 컨텍스트로 받은 `showBoundary`에 넘긴다.

## 한눈에 복습

- v1에서 v2로 오며 에러 state가 자식에서 ErrorBoundary로 옮겨갔다. 그래서 throw가 필요 없어졌다.
- `showBoundary`는 클래스가 만들고, `useErrorBoundary`는 꺼내는 통로다. 몸통은 `this.setState({ error })`다.
- 동기 throw는 `getDerivedStateFromError`로, 비동기 에러는 `showBoundary`로 들어와 둘 다 `this.state.error` 한곳에 모인다.
- `componentDidCatch`는 state를 건드리지 않고 `onError`로 로깅만 한다.

> [!tip]
> v2의 차이를 한 문장으로 적으면 이렇다. setState에서 throw로 이어지던 보일러플레이트를, ErrorBoundary가 에러 state를 단일 소스로 들고 Context로 `showBoundary`를 내려보냄으로써 없앴다.

## 한 줄로 정리하면

에러 state를 ErrorBoundary로 옮기고 Context로 다루면, `setState` 업데이트부터 throw까지 이어지던 보일러플레이트를 줄일 수 있다.

> [!note]
> 지금까지는 "에러"를 렌더 경로로 끌어올리는 이야기였다. 다음 단계(v3)에서는 "로딩"까지 같은 틀, 즉 무언가를 throw하는 방식으로 끌어들인다.
