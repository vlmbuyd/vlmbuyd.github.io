---
title: "ErrorBoundary는 왜 아직 class일까"
description: "getDerivedStateFromError는 누가 부를까? 경계와 자식의 render 순서를 직접 찍어 보고, 함수 컴포넌트로는 경계를 만들 수 없는 이유를 정리했다."
date: 2026-06-15T12:00:00Z
category: study
tags: ["react", "에러 처리", "ErrorBoundary"]
series: react-async
seriesOrder: 3
keywords: ["에러 경계", "클래스 인스턴스", "렌더 단계"]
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

> [!note]
> 경계가 터지는 컴포넌트의 부모에 있어야 하는 이유는 앞 글의 콜 스택 그림과 같다. 자식의 렌더 중 throw는 트리를 거슬러 위로 올라가다가, 가장 가까운 경계에서 잡힌다. 경계보다 위에서 터진 에러는 그 경계가 볼 수 없다.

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

다음 날 복습하며 이 흐름을 이렇게 적었다. React의 메커니즘에 의해 리턴된 에러 값이 state를 업데이트시켜서, 다음 render 메서드 호출 때 이를 참조할 수 있다. 그래서 fallback으로 넘겨줄 수 있다.

> [!note]
> `getDerivedStateFromError`는 state를 직접 저장하지 않는다. 리턴한 객체를 React가 받아 `setState`와 같은 방식으로 state에 병합한다. 그리고 render는 첫 마운트 때 한 번만 불리는 것이 아니라 state나 props가 바뀔 때마다 다시 불리므로, 같은 인스턴스의 `render()`가 다시 실행되며 fallback을 그린다.

## render는 자식을 실행하지 않는다

경계의 render와 자식 컴포넌트 맨 위에 로그를 하나씩 넣고 순서를 봤다.

```tsx
console.log('① 경계 render');  // ErrorBoundaryV1.render()
console.log('② 자식 render');  // UserProfileV1 본문 맨 위
```

1, 2 순서대로 찍혔다. `return this.props.children`은 자식을 실제로 실행하지 않는다. 일반 컴포넌트의 children과 똑같이 동작한다. 자식이 ②에서 터질 때 경계의 render는 이미 끝나 있다.

> [!note]
> `return this.props.children`이 돌려주는 것은 자식의 실행 결과가 아니라 "여기에 이 자식을 그려라"라는 설명서, 즉 React 엘리먼트 객체다. 그래서 경계의 render(①)가 먼저 끝나 스택에서 빠진 뒤에야 React가 자식(②)을 실행한다.

```sketch
{
  "kind": "flow",
  "caption": "경계의 render가 먼저 끝난 뒤 자식이 터지고, React가 살아 있는 경계 인스턴스로 돌아와 fallback을 그린다.",
  "direction": "column",
  "steps": [
    { "id": "b1", "label": "① 경계 render", "sub": "children 설명서만 반환" },
    { "id": "c2", "label": "② 자식 render", "sub": "렌더 중 throw" },
    { "id": "gd", "label": "React가 경계 호출", "sub": "getDerivedStateFromError", "note": "인스턴스가 남아 있어서 가능" },
    { "id": "fb", "label": "경계 render 다시", "sub": "fallback 그리기" }
  ],
  "highlight": "gd"
}
```

> [!question]
> 경계의 render가 이미 끝났다면, 자식이 나중에 던진 에러는 누가 받을까? 함수 컴포넌트도 어쨌든 객체인데, 왜 hook으로는 경계를 만들 수 없을까?

## 함수는 사라지고, 인스턴스는 남는다

ErrorBoundary가 함수 컴포넌트와 hook 조합이었다면, 렌더를 하고 콜 스택에서 pop되어 없어진다. 그래서 자식 컴포넌트가 에러를 던져도 잡을 수 없다.

하지만 ErrorBoundary가 클래스로 만든 객체라면 렌더링된 뒤에도 살아 있다. 자식 컴포넌트가 에러를 던지면 다시 돌아와서 잡아 주고, 다시 렌더링할 수 있다.

그때 하나를 더 물었다. 이 클래스의 render 함수는 React가 미리 정해 둔 키워드라서 React가 특별하게 알아볼 수 있는 것일까?

> [!warning]
> 두 가지를 나눠 봐야 했다. 첫째, "함수도 객체 아닌가?"는 맞는 말이다. 갈림길은 객체냐 아니냐가 아니라, React가 나중에 이름으로 부를 메서드가 붙어 있느냐다. 함수 컴포넌트는 그런 메서드를 남기지 않고, class 인스턴스는 `getDerivedStateFromError` 같은 메서드를 남긴다. 둘째, `render`나 `getDerivedStateFromError`는 자바스크립트 키워드가 아니다. React가 찾는 ((약속된 이름))이다. React는 class에 이 이름의 메서드가 있는지를 보고 에러 경계로 알아본다.

다음 날 복습하면서 한 번 더 정리했다. 함수 컴포넌트는 실행된 뒤 결과만 남기고, 함수 자체는 pop돼서 끝난다. 클래스의 인스턴스는 React가 붙잡고 있다.

```tsx
UserProfileV1()        // 실행 → JSX 반환 → 끝
new ErrorBoundaryV1()  // React가 인스턴스를 만들어 들고 있음
```

hook의 state는 fiber에 남지만, 나중에 자식이 throw하는 순간 그걸 받아 처리할 살아 있는 코드가 없다. React는 ErrorBoundary 클래스를 인스턴스로 만들어 fiber에 보관한다. render는 호출이 끝나면 pop되지만 ==인스턴스 자체는 메모리에 살아 있기 때문에== `getDerivedStateFromError`와 `componentDidCatch`를 호출할 수 있다.

> [!tip]
> 갈림길은 "힙에 있느냐"가 아니라 "누가 그것을 가리키고 있느냐"다. 함수 컴포넌트는 결과만 남기고 사라지고, class 인스턴스는 React가 참조로 쥐고 있어서 나중에 다시 부를 수 있다. 그래서 ErrorBoundary는 렌더 도중에 에러가 나도 잡을 수 있다.

## static과 인스턴스 메서드가 나뉜 이유

```tsx
static getDerivedStateFromError(error) { return { error }; }  // 렌더 단계
componentDidCatch(error, info) { console.error(error, info); }  // 커밋 단계
```

`getDerivedStateFromError`를 static으로 둔 이유는, ((순수해야 하는 렌더 단계))에 호출되는 이 메서드가 `this.state`를 건드리지 못하고 에러를 받아 반환만 하도록 순수 함수로 만들기 위해서다.

`componentDidCatch`는 커밋 단계에서 불리고, 로깅을 맡는 함수다. 그래서 static이 아니고 인스턴스에 접근할 수 있다.

> [!warning]
> `componentDidCatch`는 커밋 단계에서 불리지만 "브라우저가 화면을 그린 뒤"가 아니다. 보통 페인트 직전에 동기로 실행된다. 페인트 뒤에 실행되는 쪽은 `useEffect`다.

## 남은 질문

> [!question]
> class의 인스턴스와 함수형 컴포넌트는 무엇이 다르길래, 하나는 렌더링 중에 pop되어 없어지고 하나는 메서드를 기억해서 살아남을까?

## 스터디에서 나눈 이야기

중간 발표에서 "왜 class인가"를 설명하자 한 크루가 물었다. ErrorBoundary를 전역에 하나 두면 스택에서 빠져나가지 않고 계속 살아 있는 상태를 유지할 수 있지 않느냐는 질문이었다. 그 자리에서는 거기까지는 생각해 보지 못했다고 답했다.

이 질문은 위의 남은 질문과 한 묶음이 되었다. 콜 스택에서 사라지는 문제만 푸는 것이 목적이라면 전역 컨텍스트 같은 다른 설계도 가능했을 텐데, 왜 하필 트리 안의 위치를 가진 class 컴포넌트였을까.

> [!open]
> ErrorBoundary가 전역 장치가 아니라 트리 위치를 가진 class여야 하는 이유는 따로 한 번 더 파야 할 질문으로 남겼다. 시리즈 마지막 글에서 "에러를 트리의 어느 위치에서 받을지 선언한다"는 쪽으로 실마리를 잡았지만, class 인스턴스와 함수 컴포넌트의 근본 차이는 아직 정리하지 못했다.
