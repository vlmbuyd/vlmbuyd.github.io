---
title: "useLike에서 어디까지 반환해야 할까요?"
description: "오브젝트 3장. 좋아요 버튼이 훅에 요청하는 동작을 먼저 써 보고, 컴포넌트에서 필요한 값과 함수를 골랐습니다."
date: 2026-08-04T09:00:00.000Z
category: study
tags: ["오브젝트", "책임 주도 설계", "React"]
series: object-oriented
seriesOrder: 3
motif: pencil
color: lavender
---
상태를 먼저 정하면 세부 구현이 인터페이스로 새어 나가기 쉽다는 대목을 읽고 의문이 들었습니다. 내부부터 구현해 놓더라도 마지막에 필요한 행동만 공개하면 되지 않을까요?

그렇게 생각하고 나니 이번에는 ==필요하다는 걸 어떻게 판단할지== 막막했습니다.

## 훅 이름부터 정했을 때

게시글에 좋아요 버튼을 붙이려고 `useLike`라는 이름부터 지었습니다. 좋아요를 눌렀는지, 몇 명이 눌렀는지, 서버에서 다시 가져올 수 있는지 생각하다 보면 반환값이 늘어납니다.

```tsx
const {
  liked, likeCount, toggle, isLoading,
  refetch, optimisticCount, error,
} = useLike(postId);
```

그런데 정작 버튼에서는 `liked`와 `toggle`만 씁니다. 나머지는 누가 요청했을까요?

## 버튼에서 먼저 호출해 보면

버튼에 색을 칠하려면 내가 좋아요를 눌렀는지 알아야 합니다. 버튼을 누르면 지금 상태를 반대로 바꿔 달라고 요청합니다. 버튼이 훅에 보내는 ((메시지))를 먼저 적으니 반환값을 고를 수 있었습니다.

```tsx
const { liked, toggle } = useLike(postId);

return (
  <button aria-pressed={liked} onClick={toggle}>
    좋아요
  </button>
);
```

`patchLikeCount(postId, 1)`처럼 요청하면 버튼이 좋아요 수를 얼마나 늘려야 하는지도 알아야 합니다. `toggle`을 호출하면 서버에 요청을 보내든 로컬 상태를 바꾸든 버튼 코드는 같습니다.

컴포넌트 파일을 먼저 만드는 습관까지 바꿀 필요는 없겠다는 생각이 들었습니다. 다만 훅 안에 어떤 상태를 둘지 결정하기 전에 ==컴포넌트에서 훅을 호출하는 코드부터== 써 보고 싶습니다.
