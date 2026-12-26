'use client';
/**
 * 서평 탭을 책처럼 두 쪽으로 나눕니다. 첫 쪽은 머리말과 옆으로 넘기는 책장, 다음 쪽은 모든 책의 표지를 펼쳐 놓은 전체 보기입니다.
 * - 첫 쪽의 "전체 보기"를 누르면 종이 한 장이 왼쪽으로 넘어가고, "앞 장으로"나 브라우저의 뒤로 단추로 되돌아옵니다.
 * - 주소(?books=all)에 남으므로 책을 보고 돌아와도 보던 쪽이 그대로 열립니다.
 * - 말려 넘어가는 종이는 pageTurn.ts 가 그립니다. 움직임을 줄인 화면에서는 바로 바뀝니다.
 * - 전체 보기는 서평 탭이 보이고 잠시 뒤에 미리 만들어 두어, 단추를 누른 순간 기다리지 않습니다.
 */
import { createContext, startTransition, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import SketchFrame from '@/components/sketch/SketchFrame';
import { turnPage } from './pageTurn';
import s from './reading.module.css';

const Turn = createContext<() => void>(() => {});
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isOpen = () => new URLSearchParams(location.search).get('books') === 'all';

export default function ReadingBook({ front, all }: { front: ReactNode; all: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [visit, setVisit] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(open);
  const place = useRef(0); // 넘기기 전에 보던 세로 위치

  const flip = (to: boolean) => {
    const el = root.current;
    if (!el || shown.current === to) return;
    shown.current = to;
    const apply = () => {
      if (to) place.current = window.scrollY;
      flushSync(() => setOpen(to));
      // 탭이 보이는 자리에서 새 장을 펼치고, 되돌아오면 보던 자리로 갑니다.
      const top = window.scrollY + el.getBoundingClientRect().top - 150;
      window.scrollTo({ top: to ? Math.min(window.scrollY, top) : place.current, behavior: 'instant' });
    };
    // 다른 탭을 보고 있으면 넘기는 모습을 보여 줄 것이 없습니다.
    if (calm() || !el.offsetParent) apply();
    else turnPage(to ? 1 : -1, el, apply);
    // 닫은 전체 보기는 다음에 처음 모습으로 열립니다.
    if (!to) setVisit((n) => n + 1);
  };
  const latest = useRef(flip);
  latest.current = flip;

  useLayoutEffect(() => {
    shown.current = isOpen();
    setOpen(shown.current);
  }, []);
  useEffect(() => {
    const sync = () => latest.current(isOpen());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    let wait: number | undefined;
    const watch = new IntersectionObserver(([e]) => {
      window.clearTimeout(wait);
      if (e.isIntersecting) wait = window.setTimeout(() => startTransition(() => setReady(true)), 900);
    });
    watch.observe(root.current!);
    return () => {
      watch.disconnect();
      window.clearTimeout(wait);
    };
  }, []);

  const turn = () => {
    const url = new URL(location.href);
    if (open) {
      if (history.state?.turned) return history.back();
      for (const key of ['books', 'status', 'year']) url.searchParams.delete(key);
      history.replaceState(null, '', url);
    } else {
      url.searchParams.set('books', 'all');
      history.pushState({ ...history.state, turned: true }, '', url);
    }
    flip(!open);
  };

  return (
    <Turn.Provider value={turn}>
      <div className={s.book} ref={root} data-reading-book={open ? 'all' : 'front'}>
        <div hidden={open}>{front}</div>
        {(open || ready) && (
          <div key={visit} hidden={!open}>
            {all}
          </div>
        )}
      </div>
    </Turn.Provider>
  );
}

/** 첫 쪽에서 전체 보기로 넘기는 단추. 손을 올리면 종이 귀퉁이가 들립니다. */
export function TurnButton() {
  const turn = useContext(Turn);
  return (
    <button type="button" className={s.turn} onClick={turn} data-ph="books_all">
      <SketchFrame seed="books-all" radius={12} fill className={s.turnFrame} />
      전체 보기
      <svg viewBox="0 0 30 26" aria-hidden="true">
        <path d="M3 4Q9 2 15 5Q21 2 27 4V22Q21 20 15 23Q9 20 3 22ZM15 5V23" />
        <path className={s.leaf} d="M15 5Q21 2 27 4V22Q21 20 15 23Z" />
      </svg>
    </button>
  );
}

export function TurnBack() {
  const turn = useContext(Turn);
  return (
    <button type="button" className={s.back} onClick={turn}>
      <svg viewBox="0 0 40 20" aria-hidden="true">
        <path d="M12 2 2 10l11 8M3 10q18-1 34 0" />
      </svg>
      앞 장으로
    </button>
  );
}
