'use client';

/**
 * 앱 안에 띄운 실제 블로그. 주인으로 연결돼 있으면 블로그의 편집 단추(문구, 일기, 컨셉 맵)가 그대로 나옵니다.
 * 화면은 메인 프로세스가 이 자리 위에 얹습니다. 그 위에는 아무것도 그릴 수 없어서, 창이 뜨면(covered) 보던 화면을 사진으로 바꿔 둡니다.
 */
import { useEffect, useRef, useState } from 'react';
import { SITE } from '@/data/site';
import type { SiteState } from '@/lib/desktop';
import Icon from './icons';
import s from './workspace.module.css';

export function pathOf(url = '') {
  try {
    return url && decodeURI(new URL(url).pathname);
  } catch {
    return '';
  }
}

/** shown 은 이 칸이 있는 탭을 보고 있는지. 다른 탭을 볼 때는 블로그 화면을 창에서 떼어 두고, 보던 자리는 그대로 남깁니다. */
export default function SiteView({ path, shown, active, covered, onBack }: { path: { to: string; at?: number }; shown: boolean; active: boolean; covered: boolean; onBack: () => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SiteState | null>(null);

  const [still, setStill] = useState('');
  const [live, setLive] = useState(true);

  useEffect(() => window.studio.site.onState(setState), []);
  useEffect(() => window.studio.site.open(path.to), [path.to, path.at]);
  useEffect(() => {
    if (active && !covered) window.studio.site.go('focus');
    // 채팅이나 설정 창을 닫을 때는 커서를 옮기지 않습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, path.to, path.at]);
  const shot = () => {
    const r = slot.current!.getBoundingClientRect();
    return window.studio.site.shot({ x: r.x, y: r.y, width: r.width, height: r.height });
  };
  useEffect(() => {
    if (!shown || (live && !covered)) return;
    if (!covered) {
      // 위에 뜬 창이 접히는 동안은 사진을 그대로 둡니다.
      const t = setTimeout(() => setLive(true), 220);
      return () => clearTimeout(t);
    }
    if (!live) return;
    let on = true;
    // 사진으로 바뀌기 전에는 블로그 화면이 위를 덮고 있어서, 창이 떠오르는 움직임을 잠깐 세워 둡니다(write.module.css).
    const root = document.documentElement;
    root.dataset.covering = '';
    void shot().then((image) => {
      if (!on) return;
      setStill(image);
      setLive(false);
    }).catch(() => {}).finally(() => delete root.dataset.covering);
    return () => {
      on = false;
      delete root.dataset.covering;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [covered, shown]);
  // 채팅을 열어 둔 채 다른 화면으로 옮기거나 일기를 바꾸면, 덮어 둔 사진도 새로 찍습니다.
  useEffect(() => {
    if (!shown || !covered || live) return;
    let on = true;
    let wait: ReturnType<typeof setTimeout>;
    const again = () => {
      clearTimeout(wait);
      wait = setTimeout(() => void shot().then((image) => on && image && setStill(image)), 150);
    };
    const off = window.studio.site.onState((x) => !x.loading && again());
    window.addEventListener('desktop:site-changed', again);
    return () => {
      on = false;
      clearTimeout(wait);
      off();
      window.removeEventListener('desktop:site-changed', again);
    };
  }, [covered, live, shown]);
  useEffect(() => {
    const el = slot.current;
    if (!el || !live || !shown) return;
    let on = true;
    const place = () => {
      if (!on) return;
      const { x, y, width, height } = el.getBoundingClientRect();
      window.studio.site.bounds({ x, y, width, height });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    // 나란히 놓은 칸의 차례를 바꾸면 폭은 그대로여도 자리가 바뀝니다.
    const slide = () => requestAnimationFrame(place);
    window.addEventListener('desktop:arranged', slide);
    window.addEventListener('resize', place);
    return () => {
      on = false;
      watch.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('desktop:arranged', slide);
      window.studio.site.bounds(null);
    };
  }, [live, shown]);

  const here = pathOf(state?.url);
  // 이 화면에서 무엇을 어떻게 고치는지. 연필 단추는 블로그 화면 오른쪽 아래에 있습니다.
  const how = here.startsWith('/diary') ? '새 일기는 오른쪽 아래 연필에서 일기 쓰기를 눌러요.'
    : here.startsWith('/posts/') && here.length > 8 && !here.startsWith('/posts/all') ? '글은 오른쪽 아래 연필에서 이 글 고치기를 누르면 편집기에서 열려요.'
    : /^\/(shelf\/books|projects)\/./.test(here) || ['/', '/about/', '/shelf/', '/projects/', '/posts/', '/album/'].includes(here) ? '문구는 오른쪽 아래 연필에서 이 페이지 고치기를 눌러요.' : '';
  return (
    <section className={s.site} aria-label="블로그 화면">
      <header className={s.siteBar}>
        <button type="button" className={s.icon} aria-label="뒤로" disabled={!state?.back} onClick={() => window.studio.site.go('back')}><Icon name="back" /></button>
        <button type="button" className={`${s.icon} ${s.flip}`} aria-label="앞으로" disabled={!state?.forward} onClick={() => window.studio.site.go('forward')}><Icon name="back" /></button>
        <button type="button" className={s.icon} aria-label="새로 고침" onClick={() => window.studio.site.go('reload')}><Icon name="refresh" /></button>
        <span className={s.siteUrl} aria-live="polite">{state?.loading ? '불러오는 중' : `${SITE.url.replace('https://', '')}${here}`}</span>
        <button type="button" className={s.icon} aria-label="브라우저에서 열기" title="브라우저에서 열기" onClick={() => window.studio.site.go('browser')}><Icon name="out" /></button>
      </header>
      {state?.failed ? (
        <div className={s.siteFail}>
          <p>블로그를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>
          <button type="button" onClick={() => window.studio.site.go('reload')}>다시 불러오기</button>
        </div>
      ) : null}
      <div ref={slot} className={s.siteSlot} style={still && !live ? { backgroundImage: `url(${still})` } : undefined} onClick={onBack} />
      <p className={s.siteHow}>{state?.failed ? '' : how}</p>
    </section>
  );
}
