---
title: "ErrorBoundary는 왜 아직 class일까"
description: "getDerivedStateFromError는 누가 부를까? 경계와 자식의 render 순서를 직접 찍어 보고, 함수 컴포넌트로는 경계를 만들 수 없는 이유를 정리했다."
date: 2026-06-15T12:00:00Z
category: study
tags: ["react", "에러 처리", "ErrorBoundary"]
series: react-async
seriesOrder: 3
keyword: try/catch 핸들러 에러 시나리오 실습, ErrorBoundaryV1 진입
motif: react
color: rose
---
v1에서는 터지는 컴포넌트를 ErrorBoundary로 감쌌다.

```tsx
<ErrorBoundaryV1 fallback={(error, reset) => <ErrorFallback error={error} onRetry={reset} />}>
  <UserProfileV1 />
</ErrorBoundaryV1>
```

ErrorBoundary는 `UserProfileV1`보다 부모 쪽에 있어야 한다. 공식 문서를 참고하면 렌더링 도중의 에러를 잡을 수 있다.

## getDerivedStateFromError는 누가 부를까

```tsx
static getDerivedStateFromError(error: Error) {
  return { error };
}
```

파일 어디에도 `getDerivedStateFromError`를 호출하는 줄이 없었다. 이 함수를 정의해 두면, 렌더링 도중 에러가 났을 때 React가 알아서 호출해 주는 식이다.

리턴한 값도 React가 처리한다. `getDerivedStateFromError`가 에러를 리턴하면 React가 그 에러를 ErrorBoundary의 state에 병합한다. 이어서 render 메서드가 다시 실행되고, 에러가 있으면 fallback UI를 그린다.

```tsx
render() {
  if (this.state.error) {
    return this.props.fallback(this.state.error, this.reset);
  }
  return this.props.children;
}
```

## render는 자식을 실행하지 않는다

경계의 render와 자식 컴포넌트 맨 위에 로그를 하나씩 넣고 순서를 봤다.

```tsx
console.log('① 경계 render');  // ErrorBoundaryV1.render()
console.log('② 자식 render');  // UserProfileV1 본문 맨 위
```

1, 2 순서대로 찍혔다. `return this.props.children`은 자식을 실제로 실행하지 않는다. 일반 컴포넌트의 children과 똑같이 동작한다. 자식이 ②에서 터질 때 경계의 render는 이미 끝나 있다.

> [!question]
> 경계의 render가 이미 끝났다면, 자식이 나중에 던진 에러는 누가 받을까? 함수 컴포넌트도 어쨌든 객체인데, 왜 hook으로는 경계를 만들 수 없을까?

## 함수는 사라지고, 인스턴스는 남는다

ErrorBoundary가 함수 컴포넌트와 hook 조합이었다면, 렌더를 하고 콜 스택에서 pop되어 없어진다. 그래서 자식 컴포넌트가 에러를 던져도 잡을 수 없다.

하지만 ErrorBoundary가 클래스로 만든 객체라면 렌더링된 뒤에도 살아 있다. 자식 컴포넌트가 에러를 던지면 다시 돌아와서 잡아 주고, 다시 렌더링할 수 있다.

다음 날 복습하면서 한 번 더 정리했다. 함수 컴포넌트는 실행된 뒤 결과만 남기고, 함수 자체는 pop돼서 끝난다. 클래스의 인스턴스는 React가 붙잡고 있다.

hook의 state는 fiber에 남지만, 나중에 자식이 throw하는 순간 그걸 받아 처리할 살아 있는 코드가 없다. React는 ErrorBoundary 클래스를 인스턴스로 만들어 fiber에 보관한다. render는 호출이 끝나면 pop되지만 ==인스턴스 자체는 메모리에 살아 있기 때문에== `getDerivedStateFromError`와 `componentDidCatch`를 호출할 수 있다.

## static과 인스턴스 메서드가 나뉜 이유

```tsx
static getDerivedStateFromError(error) { return { error }; }  // 렌더 단계
componentDidCatch(error, info) { console.error(error, info); }  // 커밋 단계
```

`getDerivedStateFromError`를 static으로 둔 이유는, ((순수해야 하는 렌더 단계))에 호출되는 이 메서드가 `this.state`를 건드리지 못하고 에러를 받아 반환만 하도록 순수 함수로 만들기 위해서다.

`componentDidCatch`는 커밋 단계에서 불리고, 로깅을 맡는 함수다. 그래서 static이 아니고 인스턴스에 접근할 수 있다.

## 남은 질문

> [!question]
> class의 인스턴스와 함수형 컴포넌트는 무엇이 다르길래, 하나는 렌더링 중에 pop되어 없어지고 하나는 메서드를 기억해서 살아남을까?
