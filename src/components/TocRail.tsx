'use client';
/**
 * 목차. 평소에는 화면 오른쪽 끝에 연필로 그은 짧은 획 몇 개만 조용히 있습니다.
 * 지금 읽는 제목의 획만 길고 파랗게 이어지고, 획에 마우스를 올리면 연필로 두른 상자에 제목 목록이 펼쳐집니다.
 * 휴대폰과 태블릿에서는 오른쪽 아래 작은 버튼으로 엽니다.
 * pinned를 주면 화면이 넓을 때 오른쪽 여백에 목차를 늘 펼쳐 둡니다. 긴 페이지에서 바로 옮겨 다니기 좋습니다.
 * side를 주면 화면이 넓을 때 글 왼쪽 여백에 붙어 글과 함께 시작하고 끝납니다. 제목이 없는 자리(data-toc-span="")를 읽는 동안에는 아무 제목도 켜지 않습니다.
 * 제목이 속한 묶음에 data-toc-span="제목 id" 를 달아 두면, 위로 거슬러 읽을 때도 그 묶음의 제목이 켜집니다.
 * place를 주면 지금 자리와 옮겨 가는 방법, 펼쳐 둘지를 부르는 쪽이 정합니다. 글쓰기 편집기의 목차(editor/Outline.tsx)가 씁니다.
 *
 * 지금 읽는 제목에는 펜으로 밑줄을 긋고, 옆에 짧은 세로 획을 남깁니다.
 * 키보드로는 '목차' 버튼에서 열고, Esc 로 닫습니다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import clsx from 'clsx';
import type { Heading } from '@/lib/markdown';
import { markPath, tickPath } from '@/lib/pencilFrame';
import SketchFrame from './sketch/SketchFrame';
import InkText from './sketch/InkText';
import s from './TocRail.module.css';

type Props = {
  headings: Heading[];
  pinned?: boolean;
  side?: boolean;
  title?: string;
  /** 일기처럼 손글씨로 적은 목차 */
  hand?: boolean;
  /** 'top' 이면 오른쪽 끝 획을 큰 제목에만 긋습니다. 항목이 아주 많은 페이지에서 획이 화면을 넘지 않게. */
  ticks?: 'all' | 'top';
  place?: { at: string; go: (slug: string, byKey: boolean) => void; show: 'list' | 'ticks' | 'none'; /** 휴대폰에서 단추를 잠시 감춤 */ away: boolean };
};

export default function TocRail({ headings, pinned, side, title = '이 글의 흐름', hand, ticks = 'all', place }: Props) {
  const [reading, setActive] = useState(side ? '' : headings[0]?.slug);
  const active = place ? place.at : reading;
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // 활동 페이지로 바로 들어올 때도 주소의 한글 제목과 목차가 가리키는 곳을 맞춥니다.
  useLayoutEffect(() => {
    if (!pinned) return;
    function followHash() {
      if (!location.hash) return;
      let slug: string;
      try {
        slug = decodeURIComponent(location.hash.slice(1)).normalize('NFC');
      } catch {
        return;
      }
      if (!headings.some((h) => h.slug === slug)) return;
      const target = document.getElementById(slug);
      if (!target) return;
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      setActive(slug);
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, [headings, pinned]);

  const placed = !!place;
  useEffect(() => {
    if (placed) return;
    const els = headings
      .map((h) => document.querySelector<HTMLElement>(`[data-toc-span="${CSS.escape(h.slug)}"]`) ?? document.getElementById(h.slug))
      .filter((e): e is HTMLElement => !!e)
      .concat([...document.querySelectorAll<HTMLElement>('[data-toc-span=""]')]);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.tocSpan ?? e.target.id);
      },
      { rootMargin: '-15% 0px -75% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [headings, placed]);

  // 열려 있을 때 바깥을 누르면 닫습니다. 휴대폰에서 목차를 덮어 두고 본문으로 돌아가기 쉽게.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // 목록이 길면 지금 읽는 제목이 상자 안에 보이도록 목록만 옮깁니다. 페이지는 움직이지 않습니다.
  useEffect(() => {
    const box = scrollRef.current;
    const cur = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !cur || box.scrollHeight <= box.clientHeight) return;
    const b = box.getBoundingClientRect();
    const c = cur.getBoundingClientRect();
    if (c.top >= b.top + 24 && c.bottom <= b.bottom - 24) return;
    // 늘 펼쳐 둔 목차에서만 부드럽게 옮기고, 닫혀 있거나 막 여는 상자는 바로 맞춰 둡니다.
    const glide = !open && getComputedStyle(box).visibility === 'visible' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ top: box.scrollTop + c.top - b.top - (b.height - c.height) / 2, behavior: glide ? 'smooth' : 'auto' });
  }, [active, open]);

  if (headings.length < (place ? 1 : 2)) return null;
  // 지금 읽는 자리가 속한 큰 제목도 함께 표시해, 펼친 목차에서 어디쯤인지 바로 보이게 합니다.
  const at = headings.findIndex((h) => h.slug === active);
  const top = Math.min(...headings.map((h) => h.depth));
  let part: string | undefined;
  for (let i = at; i >= 0; i--) if (headings[i].depth === top) { part = headings[i].slug; break; }
  const now = side ? headings.find((h) => h.slug === part) : pinned ? headings[at] : undefined;
  const go = (slug: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (place) {
      setOpen(false);
      return place.go(slug, e.detail === 0);
    }
    const target = document.getElementById(slug);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${slug}`);
    setOpen(false);
    // 키보드로 고른 경우에도 읽던 자리가 그 제목으로 옮겨 가도록 초점을 넘깁니다.
    if (target && e.detail === 0) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  };
  const seed = `${title}:${headings[0].slug}`;

  return (
    <nav
      ref={navRef}
      className={clsx(s.rail, open && s.open, pinned && s.pinned, side && s.side, hand && s.hand, place && s.write)}
      data-show={place?.show}
      data-away={place?.away || undefined}
      aria-label="목차"
      // 손가락으로 눌러 연 상자는 마우스가 벗어났다는 신호로 닫지 않습니다. 바깥을 누르면 닫힙니다.
      onMouseLeave={() => { if (matchMedia('(hover: hover)').matches) setOpen(false); }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          btnRef.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget as Node | null) && e.relatedTarget) setOpen(false);
      }}
    >
      <button
        ref={btnRef}
        type="button"
        className={s.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <SketchFrame seed={`${seed}:btn`} radius={22} fill className={s.toggleFrame} />
        <span className={clsx(s.toggleLabel, 'hand')}>목차</span>
        {now && <span className={s.toggleNow}>{now.text}</span>}
      </button>
      <ol className={s.ticks} aria-hidden="true" onMouseEnter={() => setOpen(true)} onClick={() => setOpen(true)}>
        {headings.filter((h) => ticks === 'all' || h.depth === top).map((h) => (
          <li key={h.slug} className={clsx(h.depth > top && s.sub, (ticks === 'all' ? active === h.slug : part === h.slug) && s.on)}>
            <svg viewBox="0 0 32 8" preserveAspectRatio="none">
              <path pathLength={1} d={tickPath(h.slug)} />
            </svg>
          </li>
        ))}
      </ol>
      <div id={panelId} className={s.panel}>
        <SketchFrame seed={`${seed}:panel`} radius={16} fill drawn={open} className={s.panelFrame} />
        <SketchFrame seed={`${seed}:line`} kind="vline" className={s.pinLine} />
        <div ref={scrollRef} className={s.scroll}>
        <p className={clsx(s.panelTitle, 'hand')}>{title}</p>
        <ol>
          {headings.map((h, i) => {
            const now = active === h.slug;
            return (
              <li
                key={h.slug}
                className={clsx(h.depth > top && s.subItem, h.depth === top && s.topItem)}
                style={{ '--i': Math.min(i, 14) } as CSSProperties}
              >
                <a
                  href={`#${h.slug}`}
                  onClick={go(h.slug)}
                  aria-current={now ? 'location' : undefined}
                  className={clsx(now && s.current, part === h.slug && !now && s.currentPart)}
                >
                  <svg className={s.mark} viewBox="0 0 8 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <path pathLength={1} d={markPath(h.slug)} />
                  </svg>
                  <InkText seed={h.slug} on={now}>
                    {h.text}
                  </InkText>
                </a>
              </li>
            );
          })}
        </ol>
        </div>
      </div>
    </nav>
  );
}
