/**
 * 이름을 누르면 그 자리에서 펼쳐지는 카드(시리즈, 발표 슬라이드)의 여닫기와 자리 잡기.
 * - 넓은 화면에서는 화면 왼쪽 끝과 본문 사이의 가운데에 두어, 본문에도 화면 끝에도 붙지 않게 합니다.
 * - 바깥을 누르거나 Esc 를 누르면 접힙니다. 조금 내리는 동안에는 곁에 머물고, 첫 문단을 지나 글을 읽기 시작하면 스스로 접힙니다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

/** 접히는 움직임이 끝나는 시간(ms) */
const FOLD = 220;
/** 글을 읽기 시작했다고 보는 때. 첫 문단이 화면 위쪽 이 자리(화면 높이에 대한 비율)를 지나고, 연 자리에서 그만큼 더 내려왔을 때입니다. */
const READING = { line: 0.2, away: 0.5 };
/** 넓은 화면에서 카드의 폭과, 본문에서 떨어뜨리는 가장 넓은 틈(px) */
const WIDTH = { max: 272, min: 232 };
const GAP = { max: 88, min: 24 };
/** 머리글과 화면 아래에서 띄우는 틈(px) */
const HEAD = 72;
const EDGE = 16;

export function usePeek() {
  const [state, setState] = useState<'shut' | 'open' | 'folding'>('shut');
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const panel = useId();
  const open = state === 'open';

  const show = () => setState('open');
  const shut = (back?: boolean) => {
    setState((v) => (v === 'open' ? 'folding' : v));
    if (back) trigger.current?.focus({ preventScroll: true });
  };

  // 카드 자리를 잡고, 글을 읽기 시작하면 접습니다.
  useLayoutEffect(() => {
    const el = card.current;
    const at = root.current;
    if (!open || !el || !at) return;
    const wide = matchMedia('(min-width: 861px)');
    const body = at.closest('aside')?.nextElementSibling;
    const words = body?.querySelector('.prose p') ?? body;
    const from = scrollY;
    let frame = 0;

    /** 넓은 화면에서는 본문과 화면 왼쪽 끝 사이의 가운데. 여백이 아주 넓으면 본문 쪽에 가까이 둡니다. */
    const aside = () => {
      if (!wide.matches || !body) {
        // 좁은 화면에서는 이름 바로 아래에 두되, 이름이 오른쪽에 있으면 화면 안으로 끌어옵니다.
        el.style.removeProperty('--w');
        el.style.setProperty('--x', Math.min(-8, document.documentElement.clientWidth - 12 - el.offsetWidth - at.getBoundingClientRect().left) + 'px');
        return;
      }
      const room = body.getBoundingClientRect().left;
      const w = Math.max(WIDTH.min, Math.min(WIDTH.max, room - GAP.min - EDGE));
      const left = Math.max(EDGE, (room - w) / 2, room - GAP.max - w);
      el.style.setProperty('--w', w + 'px');
      el.style.setProperty('--x', left - at.getBoundingClientRect().left + 'px');
    };
    /** 화면 아래로 넘치면 그만큼 끌어올립니다. 내리는 동안에는 이름이 올라간 만큼 풀어 줍니다. */
    const lift = () => {
      const top = at.getBoundingClientRect().bottom + 12;
      const over = top + el.offsetHeight + EDGE - innerHeight;
      el.style.setProperty('--up', Math.max(0, Math.min(over, top - HEAD)) + 'px');
    };
    const reading = () => {
      // 좁은 화면에서는 카드가 글과 함께 올라가므로, 화면 밖으로 나가면 접습니다.
      if (!wide.matches) return el.getBoundingClientRect().bottom < 0;
      return scrollY - from > innerHeight * READING.away && !!words && words.getBoundingClientRect().bottom < innerHeight * READING.line;
    };
    const fit = () => {
      aside();
      lift();
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (reading()) shut();
        else if (wide.matches) lift();
      });
    };
    const outside = (e: PointerEvent) => {
      if (!at.contains(e.target as Node)) shut();
    };

    fit();
    el.focus({ preventScroll: true });
    addEventListener('resize', fit);
    addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', outside);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', fit);
      removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  useEffect(() => {
    if (state !== 'folding') return;
    const t = window.setTimeout(() => setState('shut'), FOLD);
    return () => clearTimeout(t);
  }, [state]);

  return { state, open, show, shut, root, trigger, card, panel };
}
