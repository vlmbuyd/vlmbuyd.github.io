/**
 * 페이지 위에 전체 화면으로 덮는 창(컨셉 맵 크게 보기, 컨셉 맵 편집)을 브라우저 기록과 잇습니다.
 *
 * 창을 열 때 기록에 한 칸을 더해, 휴대폰의 뒤로 가기나 브라우저의 뒤로 단추가 페이지를 떠나지 않고 창만 닫게 합니다.
 * 주소는 그대로 두고 Next.js 가 쓰는 기록 정보(history.state)도 그대로 옮겨 적어, 라우터가 이를 페이지 이동으로 여기지 않습니다.
 * 이 칸에서 생긴 popstate 는 여기서 멈춰, 읽던 위치를 되살리는 ScrollMemory 나 라우터로 번지지 않습니다. (Viewer.tsx 와 같은 방식)
 *
 * 연 쪽에서 직접 부르는 함수입니다. 리액트 effect 에서 부르면 개발 모드에서 두 번 돌아 기록이 꼬이니, 누르는 순간에 부릅니다.
 */
export type Layer = {
  /** 화면의 단추로 닫을 때. 더했던 기록 한 칸을 되돌립니다. 연 자리가 아닌 곳으로 돌려보낼 때는 그 세로 위치를 넘깁니다. */
  close(to?: number): void;
  /** 다른 페이지로 옮겨 가는 등 창이 저절로 사라질 때. 기록은 건드리지 않습니다. */
  dispose(): void;
};

/** 창 위에 창이 겹쳐 열리면 맨 위의 것만 뒤로 가기에 닫힙니다. */
const stack: object[] = [];

export function openLayer(name: string, onBack: () => void): Layer {
  const url = location.href;
  const start = window.scrollY;
  let y = start;
  let state: 'open' | 'closing' | 'done' = 'open';
  const me = {};
  stack.push(me);
  const stop = () => {
    state = 'done';
    stack.splice(stack.indexOf(me), 1);
    window.removeEventListener('popstate', onPop, true);
  };
  function onPop(e: PopStateEvent) {
    if (stack.at(-1) !== me) return;
    const wasOpen = state === 'open';
    e.stopImmediatePropagation();
    stop();
    if (wasOpen) onBack();
    // 닫기 직후 도착한 history.back()이 일기의 #날짜나 연 자리로 다시 스크롤할 수 있습니다.
    else if ((location.hash || y !== start) && location.href === url) restoreScroll(y);
  }
  history.pushState({ ...history.state, layer: name }, '');
  window.addEventListener('popstate', onPop, true);
  return {
    close(to = y) {
      if (state !== 'open') return;
      y = to;
      state = 'closing';
      history.back();
    },
    dispose() {
      if (state === 'open') stop();
    },
  };
}

function restoreScroll(y: number) {
  requestAnimationFrame(() => {
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  });
}

/**
 * 창이 떠 있는 동안 뒤 페이지가 움직이지 않게 막고, 닫을 때 읽던 자리로 되돌립니다.
 * 창 뒤에서 높이가 바뀌어(바닥글을 숨기는 등) 스크롤이 밀렸더라도 연 순간의 자리로 돌아옵니다.
 */
export function lockPage(cls: string) {
  const y = window.scrollY;
  document.documentElement.classList.add(cls);
  return () => {
    document.documentElement.classList.remove(cls);
    restoreScroll(y);
  };
}
