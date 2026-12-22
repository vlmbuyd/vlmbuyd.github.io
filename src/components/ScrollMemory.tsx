'use client';
/**
 * 뒤로 가기로 돌아온 페이지를 떠나기 전에 보던 위치로 되돌립니다.
 * 개념 지도처럼 다른 페이지를 열었다가 돌아와도 읽던 자리에서 이어 볼 수 있게 합니다.
 *
 * 링크를 눌러 새 페이지로 갈 때는 언제나 맨 위에서 시작합니다.
 * 예전에는 사이트에 처음 들어온 방식이 뒤로 가기였으면(performance 의 navigation type 이 back_forward),
 * 그 뒤로 링크를 눌러 옮겨 가는 페이지까지 모두 뒤로 가기로 여겨 지난번에 읽던 자리(글 맨 아래 등)로 내려갔습니다.
 * 이제 그 값은 처음 열린 페이지에만 쓰고, 이후에는 이 페이지로 돌아온 popstate 만 뒤로 가기로 봅니다.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const KEY = 'scroll-memory';
const shelfTab = /^\/(shelf|diary)\/?$/;
/** 뒤로 가기나 앞으로 가기로 도착한 주소. 같은 페이지 안에서 해시만 바뀐 popstate 가 다음 이동에 섞이지 않도록 주소까지 기억합니다. */
let poppedPath: string | null = null;
/** 사이트를 처음 연 뒤 첫 페이지인지. navigation type 은 처음 문서를 불러온 방식이라 첫 페이지에서만 뜻이 있습니다. */
let firstPage = true;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => (poppedPath = location.pathname));

function readAll(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
function save(path: string, y: number) {
  const all = readAll();
  all[path] = Math.round(y);
  try {
    sessionStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}

export default function ScrollMemory() {
  const path = usePathname();
  const previous = useRef(path);
  const switchingTabs = useRef(false);

  // 생각들은 주소만 다른 서재 탭이다. 탭을 오갈 때만 화면을 띄우는 효과와 스크롤 초기화를 건너뛴다.
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = path;
    switchingTabs.current = from !== path && shelfTab.test(from) && shelfTab.test(path);
    if (!switchingTabs.current) return;
    const page = document.getElementById('tab-diary')?.closest<HTMLElement>('.page-enter');
    if (page) page.style.animation = 'none';
  }, [path]);

  useEffect(() => {
    const own = location.pathname;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const first = firstPage;
    const back = poppedPath === own || (first && nav?.type === 'back_forward');
    firstPage = false;
    poppedPath = null;
    const target = readAll()[path];
    let stop = false;
    const cancel = () => (stop = true);
    if (back && target && !location.hash) {
      // 이미지와 카드가 자리를 잡는 동안 높이가 바뀌므로, 잠깐 동안 같은 위치로 여러 번 맞춥니다.
      const start = performance.now();
      let settled = 0;
      const tick = () => {
        if (stop) return;
        const max = document.documentElement.scrollHeight - innerHeight;
        window.scrollTo(0, Math.min(target, max));
        settled = Math.abs(window.scrollY - target) < 2 ? settled + 1 : 0;
        if (settled < 8 && performance.now() - start < 2000) requestAnimationFrame(tick);
      };
      addEventListener('wheel', cancel, { passive: true, once: true });
      addEventListener('touchstart', cancel, { passive: true, once: true });
      addEventListener('keydown', cancel, { once: true });
      requestAnimationFrame(tick);
    } else if (!first && !back && !switchingTabs.current && !location.hash && window.scrollY !== 0) {
      // 링크로 옮겨 온 페이지는 맨 위에서 시작합니다. 보통은 Next 가 이미 올려 두어 아무 일도 하지 않습니다.
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    // 저장은 이 페이지에 머무는 동안에만 합니다.
    // 다음 페이지로 넘어가며 생긴 스크롤(맨 위로 올리기)이 떠나는 페이지의 위치로 덮어쓰이지 않게, 주소가 바뀌었으면 저장하지 않습니다.
    const persist = () => {
      if (location.pathname === own) save(path, window.scrollY);
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(persist);
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('pagehide', persist);
    return () => {
      stop = true;
      cancelAnimationFrame(frame);
      removeEventListener('scroll', onScroll);
      removeEventListener('pagehide', persist);
      removeEventListener('wheel', cancel);
      removeEventListener('touchstart', cancel);
      removeEventListener('keydown', cancel);
    };
  }, [path]);
  return null;
}
