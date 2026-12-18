---
title: "흰 화면은 어느 경로에서 올까"
description: "렌더 중에 터진 에러는 화면 전체를 하얗게 만들고, 클릭 핸들러에서 터진 에러는 콘솔에만 남았다. 둘을 가르는 기준을 콜 스택에서 찾았다."
date: 2026-06-12T12:00:00Z
category: study
tags: ["react", "에러 처리", "렌더링"]
series: react-async
seriesOrder: 2
keywords: ["렌더 경로", "이벤트 경로", "흰 화면"]
motif: react
color: rose
---
두 번째 시나리오는 데이터는 잘 받아왔는데, 그 안의 값이 `null`인 경우다.

```tsx
<UserCard name={user.name} city={user.profile!.address.city} />
```

try/catch가 잡아 줄지부터 예측했다. 안 잡아 줄 것 같았다. `null`이 반환된 시점에는 이미 try/catch 블록이 끝났기 때문이다.

예측대로 try/catch는 잡지 못했다. 그런데 결과가 예상보다 컸다. 화면 전체가 하얗게 변했다.

> [!note]
> 데이터를 받아오는 `useEffect`의 try/catch는 그 시점에 이미 실행이 끝나 콜 스택에서 사라진 상태다. 그 뒤 JSX를 렌더하다가 `user.profile`(null)에 접근하며 throw가 나면, 그 throw를 받아 줄 try/catch가 같은 스택에 더 이상 없다. 이 throw는 `.catch` 채널도 타지 않는다. Promise 체인 바깥, 렌더 도중에 났기 때문이다.

> [!question]
> 타입스크립트는 런타임에 사라지니까 타입이 안 맞는 건 컴파일 타임에만 잡아 줄 텐데, 점으로 접근하다 `null`이 나와도 그냥 렌더링할 수 있는 거 아닌가? 왜 에러를 뱉으면서 화면 자체가 흰 화면이 될까?

## `!`는 런타임에 아무것도 하지 않는다

처음 예측할 때는 `!`가 옵셔널 체이닝(`?.`)처럼 "null이면 undefined를 돌려주는" 것이라고 착각했다. 콘솔에서 직접 `null`에 접근해 봤다.

```ts
user.profile!.address.city   // ! 는 TS 컴파일러에게만 하는 말이다. 런타임에는 없다
// 콘솔: const profile = null; profile.address
// → Uncaught TypeError: Cannot read properties of null (reading 'address')
```

TypeScript는 컴파일된 뒤 지워지므로 타입 검사는 컴파일 타임에만 일어난다. `!`(non-null assertion)도 런타임 동작이 전혀 없는, 컴파일러를 위한 표시일 뿐이다. 그래서 런타임에는 맨손으로 `null.address`에 접근하는 것과 같고, `undefined`가 조용히 나오는 것이 아니라 `TypeError`가 던져진다.

> [!warning]
> `!`는 컴파일러의 입을 막을 뿐이고, 런타임에서 실제로 멈춰 주는 것은 `?.`다. `user.profile?.address.city`였다면 `profile`이 `null`인 순간 뒤쪽 접근 전체가 건너뛰어져 `undefined`가 되고, 이 시나리오의 throw도 나지 않았을 것이다.

## 누가 이 에러를 받았을까

try/catch는 이미 사라진 시점이니, 적어도 try/catch가 아닌 다른 무언가가 있을 것이다. React 내부 함수 중 하나일 것 같았다.

실제 콜 스택을 열어 보니 `<UserProfileV0 />`가 맨 위에서 호출되고 있었다. 그 아래로 `renderWithHooks`, `beginWork` 같은 React 내부 함수가 컴포넌트를 호출하는 것이 보였다. 에러는 이 경로를 따라 App의 루트까지 올라갔는데, 거기까지 이 에러를 받아 줄 코드가 없었다.

```
UserProfileV0          ← 63줄에서 TypeError throw
  renderWithHooks      ← react-dom 내부 함수
    beginWork
      workLoopSync
        performWorkOnRoot   ← 루트
```

손으로 그려 본 스택 그림이 실제 콘솔의 콜 스택(`react-dom_client.js`의 `renderWithHooks`, `beginWork`, `workLoopSync`)과 그대로 맞아떨어졌다. React도 결국 자바스크립트 함수 덩어리이고, 그 함수가 내 컴포넌트를 호출한다. 그러니 이 throw를 받아 낼 try/catch가 있다면 우리 코드가 아니라 React 내부 함수 안에 있어야 한다.

> [!note]
> 이때 React는 콘솔에 "Consider adding an error boundary to your tree"라는 안내를 남긴다. 그 error boundary가 바로 이 스택 어딘가에 끼어들어 throw를 가로채는 장치이고, 다음 단계(v1)의 주제가 된다.

## 왜 아예 흰 화면일까

비정상적인 값을 받았을 때 어떻게 처리해야 할지에 대한 명령을 React가 받지 못했기 때문이 아닐까. 임의로 판단해서 망가진 부분만 빼고 메워서 보여 주기보다, 아예 아무것도 보여 주지 않는 쪽을 고른 것이다.

화면에 네 가지 정보가 있는데 3, 4번은 오류로 보이지 않고 1, 2번만 보인다고 생각해 봤다. 내가 한 액션이 제대로 수행된 것인지 헷갈릴 것 같다. 그래서 ==혼동을 줄 바에는 아예 보여 주지 않기로== 한 것 같고, 나름 합리적인 선택이라고 생각했다.

> [!note]
> 송금 화면을 떠올리면 더 분명하다. "잔액 1,000,000원"이 그려지고 "받는 사람"까지 그려진 뒤, 수수료를 계산하다 throw가 나서 "거래가 취소되었습니다"는 그려지지 못했다고 해 보자. 반쪽만 그려진 화면은 사용자에게 "내 액션이 정상적으로 처리됐다"는 잘못된 확신을 준다. 그래서 반쪽짜리 UI는 빈 화면보다 위험하고, 이 흰 화면이 ErrorBoundary가 존재하는 이유(대신 보여 줄 것을 명령으로 주는 장치)로 이어진다.

## 클릭에서 터진 에러는 다르다

세 번째 시나리오는 버튼을 누르면 에러를 던지는 경우다.

```tsx
<button onClick={() => { throw new Error('이벤트 핸들러 에러!'); }}>
```

이번에는 에러가 뜨는 시점이 달랐다. 렌더가 끝난 뒤, `onClick` 핸들러가 클릭될 때 뜬다. 에러는 콘솔에만 뜨고 화면이 흰 화면으로 바뀌지는 않았다.

화면은 이미 렌더가 끝나서 멀쩡히 떠 있다. 클릭할 때 에러만 던지는 지금 상황에서는 굳이 들어낼 UI가 없다. 콜 스택에도 `renderWithHooks` 대신 이벤트를 처리하는 함수들이 쌓여 있었다.

```
onClick                  ← 66줄에서 throw
  executeDispatch
    processDispatchQueue
      dispatchEvent      ← 이벤트 경로
```

시나리오 2의 렌더 중 throw와 달리, 이벤트 핸들러 throw는 이미 완성되어 화면에 반영된 뒤에 일어난다. React가 들어낼 "반쪽짜리 UI"가 없으니 콘솔에 uncaught 에러만 남고 화면은 그대로다.

## 기준은 동기와 비동기가 아니었다

지금까지 본 것을 바탕으로 유추해 보면, 흰 화면이냐 아니냐를 가르는 기준은 ((어느 경로에서 에러가 났느냐))인 것 같다. 렌더 경로인지, 이벤트 경로인지다.

그렇다면 핸들러를 클릭해서 비동기로 데이터를 불러오는 상황에서 에러가 나면 흰 화면이 뜰 것이다. 트리거 자체는 이벤트지만, 결국 데이터를 불러와서 렌더하는 과정을 거치기 때문이다.

```
클릭 → fetch → setState → 다시 렌더 → 그 렌더 도중 throw
(트리거는 이벤트, 하지만 throw는 렌더 경로에서 난다)
```

```sketch
{
  "kind": "compare",
  "caption": "같은 throw여도 렌더 경로에서 나면 트리 전체가 내려가고, 이벤트 경로에서 나면 화면은 그대로 남는다.",
  "columns": [
    { "title": "렌더 경로", "items": ["renderWithHooks", "beginWork", "트리 전체를 들어냄", "흰 화면"] },
    { "title": "이벤트 경로", "items": ["executeDispatch", "dispatchEvent", "이미 그린 화면 유지", "콘솔에만 에러"] }
  ],
  "arrow": false
}
```

v0의 세 시나리오를 한 기준으로 묶으면 이렇다.

| 시나리오 | 에러가 나는 곳 | 받는 곳 | 화면 |
| --- | --- | --- | --- |
| 1. 서버 에러 | Promise 체인 안 | `.catch` | "유저 에러" 표시 |
| 2. 렌더 중 `null` 접근 | 렌더 경로 | 없음 | 흰 화면 |
| 3. 클릭 핸들러 throw | 이벤트 경로 | 없음 | 그대로, 콘솔에만 에러 |

> [!tip]
> 흰 화면(트리 언마운트)을 가르는 기준은 동기와 비동기가 아니라 throw가 어느 경로에서 났느냐다. 직접 돌려 보지 않은 경우(클릭, fetch, 재렌더 중 throw)도 이 기준으로 유추할 수 있었다.

남은 질문은 하나였다. 렌더 경로에서 터진 에러를 루트까지 가기 전에 받아 줄 곳은 어디일까. 다음 버전에서 ErrorBoundary를 열었다.
