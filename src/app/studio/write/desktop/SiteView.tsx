'use client';

/**
 * 앱 안에 띄운 실제 블로그. 주인으로 연결돼 있으면 블로그의 편집 단추(문구, 일기, 컨셉 맵)가 그대로 나옵니다.
 * 화면은 메인 프로세스가 이 자리 위에 얹습니다. 그 위에는 아무것도 그릴 수 없어서, 창이 뜨면(covered) 보던 화면을 사진으로 바꿔 둡니다.
 */
import { useEffect, useRef, useState } from 'react';
import { SITE } from '@/data/site';
import type { SiteState } from '@/lib/desktop';
import { keyLabel } from '../editor/keys';
import Icon from './icons';
import s from './workspace.module.css';

export default function SiteView({ path, covered, onChat, onBack }: { path: { to: string; at: number }; covered: boolean; onChat: () => void; onBack: () => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SiteState | null>(null);

  const [still, setStill] = useState('');
  const [live, setLive] = useState(true);

  useEffect(() => window.studio.site.onState(setState), []);
  useEffect(() => window.studio.site.open(path.to), [path]);
  useEffect(() => {
    if (!covered) return setLive(true);
    let on = true;
    void window.studio.site.shot().then((image) => {
      if (!on) return;
      setStill(image);
      setLive(false);
    });
    return () => {
      on = false;
    };
  }, [covered]);
  useEffect(() => {
    const el = slot.current;
    if (!el || !live) return;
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
  }, [live]);

  let here = '';
  try {
    here = state?.url ? decodeURI(new URL(state.url).pathname) : '';
  } catch {}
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
        <button type="button" className={s.icon} aria-label="Claude와 이야기하기" title={`Claude와 이야기하기 ${keyLabel('⌘⇧J')}`} onClick={onChat}><Icon name="chat" /></button>
        <button type="button" className={s.icon} aria-label="브라우저에서 열기" title="브라우저에서 열기" onClick={() => window.studio.site.go('browser')}><Icon name="out" /></button>
      </header>
      {how && !state?.failed && <p className={s.siteHow}>{how}</p>}
      {state?.failed ? (
        <div className={s.siteFail}>
          <p>블로그를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>
          <button type="button" onClick={() => window.studio.site.go('reload')}>다시 불러오기</button>
        </div>
      ) : null}
      <div ref={slot} className={s.siteSlot} style={still && !live ? { backgroundImage: `url(${still})` } : undefined} onClick={onBack} />
    </section>
  );
}
