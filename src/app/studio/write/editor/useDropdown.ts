import { useLayoutEffect, useRef, useState } from 'react';

/** 닫는 동안에는 메뉴를 누를 수 없게 하고, 전환이 끝날 때까지만 마지막 내용을 남깁니다. */
export function useDropdown<T>(value: T) {
  const ref = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState(value);
  useLayoutEffect(() => {
    if (value || !ref.current) {
      setLast(value);
      return;
    }
    let cancelled = false;
    const transitions = ref.current.getAnimations().map(animation => animation.finished);
    Promise.allSettled(transitions).then(() => {
      if (!cancelled) setLast(value);
    });
    return () => { cancelled = true; };
  }, [value]);

  return { ref, shown: value || last };
}
