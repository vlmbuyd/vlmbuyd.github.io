import { useLayoutEffect, type RefObject } from 'react';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 사라지는 창이 접히는 모습을 보여 줍니다. 창은 바로 없애고 모습만 베껴 잠깐 남기므로 커서와 단축키는 기다리지 않습니다.
 * 접히는 움직임은 CSS 의 [data-leaving] 이 그립니다. when 이 거짓이면(같은 창을 다른 자리에서 이어 그릴 때) 남기지 않습니다.
 */
export function useLeave(ref: RefObject<HTMLElement | null>, when?: () => boolean) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return () => {
      const parent = el.parentElement;
      if (!parent || calm() || (when && !when())) return;
      const copy = el.cloneNode(true) as HTMLElement;
      // 모양은 그대로 두고, 화면 읽기와 다른 코드가 진짜 창으로 알 만한 표시만 뗍니다.
      for (const x of [copy, ...copy.querySelectorAll('*')]) for (const name of ['id', 'role', 'aria-label', 'aria-modal', 'aria-live', 'data-chat', 'autofocus']) x.removeAttribute(name);
      const typed = el.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('textarea, input:not([type=file])');
      copy.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('textarea, input:not([type=file])').forEach((x, i) => (x.value = typed[i].value));
      const rolled = [...el.querySelectorAll('*')].map((x) => x.scrollTop);
      copy.inert = true;
      copy.ariaHidden = 'true';
      copy.dataset.leaving = '';
      copy.style.width = `${el.offsetWidth}px`;
      // 개발 모드처럼 다시 그리느라 잠깐 떼었다 붙인 것이면 남기지 않습니다.
      queueMicrotask(() => {
        if (el.isConnected || !parent.isConnected) return;
        parent.append(copy);
        copy.querySelectorAll('*').forEach((x, i) => rolled[i] && (x.scrollTop = rolled[i]));
        copy.addEventListener('animationend', (e) => e.target === copy && copy.remove());
        setTimeout(() => copy.remove(), 400);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
