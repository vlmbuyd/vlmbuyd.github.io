---
title: "에러 state를 ErrorBoundary로 옮기기"
description: "v1에서 컴포넌트마다 반복하던 setState와 throw 두 줄이 v2에서 사라졌다. 사라진 줄이 어디로 갔는지 따라가 보니, 에러 state의 주인이 바뀌어 있었다."
date: 2026-06-17T09:00:00Z
category: study
tags: ["react", "에러 처리", "ErrorBoundary"]
series: react-async
seriesOrder: 5
keyword: 에러 state를 ErrorBoundary로 옮기기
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

## 왜 throw가 필요 없어졌을까

v1에서는 컴포넌트가 직접 에러 상태를 관리하고 있었다. 그래서 부모인 ErrorBoundary에 에러를 전달할 방법이 필요했고, 그 방법이 `setState`로 렌더링을 일으킨 뒤 throw로 던지는 것이었다.

v2에서는 클래스가 직접 에러 상태를 관리하고, 그에 따라 fallback을 렌더링한다. 그러니 ((전달 과정))이 생략될 수 있었다. `.catch(showBoundary)`로 에러가 넘어오면 `showBoundary`가 에러 state를 업데이트하고, render 메서드의 if 문이 실행돼서 fallback UI가 보인다. 그리고 `useContext`를 쓰는 훅 덕분에 자식 어디서나 `showBoundary`에 접근할 수 있다.

## 두 에러 경로가 한곳으로 모인다

렌더 중에 throw하면 여전히 `getDerivedStateFromError`가 호출되어 에러 상태를 업데이트한다. 비동기 상황, 예를 들어 `.catch()`에서는 `showBoundary`를 통해 에러를 잡고 업데이트한다.

`componentDidCatch`는 이와 별개로 커밋 단계에서 주로 로깅하는 용도로 호출된다. 중간에 `componentDidCatch`가 에러를 잡는다고 헷갈렸다가, 메서드 안을 보고 로깅만 한다는 것을 다시 확인했다.

## v1에서 v2까지 흐름

ErrorBoundaryV1에서 에러를 잡는 기본 메서드인 `getDerivedStateFromError`는 자식 컴포넌트가 에러를 throw할 때 React가 호출한다.

문제는 비동기 상황이었다. 비동기 데이터는 `useEffect`에서 받아 `setState`로 업데이트하는 경우가 많은데, `useEffect`는 컴포넌트가 렌더링된 직후에 실행되므로 ErrorBoundary가 지키는 시점(렌더 도중)과 맞지 않는다.

그래서 v1에서는 에러가 나면 `setState`로 렌더링을 일으키고, 컴포넌트 본문이 동기적으로 실행될 때 if 분기로 다시 throw해서 ErrorBoundary가 잡게 했다. v2에서는 이 보일러플레이트를 줄이려고 ErrorBoundary가 직접 에러 상태를 단일 소스로 관리하게 바꿨다. 동기 에러는 throw로 던지고, 비동기 에러는 컨텍스트로 받은 `showBoundary`에 넘긴다.

## 한 줄로 정리하면

에러 state를 ErrorBoundary로 옮기고 Context로 다루면, `setState` 업데이트부터 throw까지 이어지던 보일러플레이트를 줄일 수 있다.
