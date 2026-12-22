'use client';

/**
 * 앱 안에 띄운 실제 블로그. 주인으로 연결돼 있으면 블로그의 편집 단추(문구, 일기, 컨셉 맵)가 그대로 나옵니다.
 * 화면은 메인 프로세스가 이 자리 위에 얹습니다. 창이 떠서 자리를 덮으면(covered) 잠시 숨깁니다.
 */
import { useEffect, useRef, useState } from 'react';
import { SITE } from '@/data/site';
import type { SiteState } from '@/lib/desktop';
import Icon from './icons';
import s from './workspace.module.css';

export default function SiteView({ path, covered }: { path: { to: string; at: number }; covered: boolean }) {
  const slot = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SiteState | null>(null);

  useEffect(() => window.studio.site.onState(setState), []);
  useEffect(() => window.studio.site.open(path.to), [path]);
  useEffect(() => {
    const el = slot.current;
    if (!el || covered) return;
    const place = () => {
      const { x, y, width, height } = el.getBoundingClientRect();
      window.studio.site.bounds({ x, y, width, height });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    window.addEventListener('resize', place);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', place);
      window.studio.site.bounds(null);
    };
  }, [covered]);

  let here = '';
  try {
    here = state?.url ? decodeURI(new URL(state.url).pathname) : '';
  } catch {}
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
      <div ref={slot} className={s.siteSlot} />
    </section>
  );
}
