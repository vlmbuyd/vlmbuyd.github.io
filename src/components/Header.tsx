'use client';
/**
 * 상단. 왼쪽에는 손글씨 로고, 오른쪽에는 알약 모양 메뉴가 있습니다.
 * 메뉴 안의 밝은 표시는 지금 있는 곳을 따라가고, 마우스를 올리면 그 칸으로 미끄러져 갑니다.
 * 글을 읽으며 아래로 내려가면 상단이 흐려져 본문을 가리지 않습니다.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Doodle from './Doodle';
import ThemeToggle from './ThemeToggle';
import { NAV } from '@/data/site';
import { underlinePath } from '@/lib/handmark';
import s from './Header.module.css';

const underline = underlinePath('blog-ink');
// 공유 이미지의 손글씨에서 첫 글자만 따로 움직일 수 있도록 배치합니다.
const letters = [
  ['juneloop', 'translate(84 104.5) rotate(-1.8) scale(1.144)'],
  ['penl', 'translate(212 104.5) rotate(0.2) scale(1.144)'],
  ['peno', 'translate(323 104.5) rotate(0.2) scale(1.144)'],
  ['peng', 'translate(480 147) rotate(0.2) scale(1.2 1.29)'],
] as const;

function BlogMark() {
  return (
    <Link href="/" className={s.home} aria-label="Blog 홈으로">
      <svg viewBox="0 0 544 264" className={s.wordmark} aria-hidden="true">
        {letters.map(([name, position]) => (
          <g key={name} className={name === 'juneloop' ? s.loop : undefined}>
            <Doodle
              asGroup
              name={name}
              transform={`${position} translate(-100 -100)`}
              ink="var(--text)"
              paper="var(--text)"
              tint="var(--accent)"
              accent="var(--accent)"
              offset={0}
            />
          </g>
        ))}
        <svg x="41" y="192" width="329" height="37" className={s.underline} viewBox="0 0 100 12" preserveAspectRatio="none">
          <path d={underline} pathLength={1} />
        </svg>
      </svg>
    </Link>
  );
}

export default function Header() {
  const raw = usePathname() ?? '/';
  const path = raw.replace(/\/$/, '') || '/';
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  const list = useRef<HTMLUListElement>(null);

  const activeIndex = NAV.findIndex((item) => [item.href, ...item.also].some((href) => path === href || path.startsWith(href + '/')));
  const target = hover ?? activeIndex;

  const measure = useCallback(() => {
    const ul = list.current;
    if (!ul || target < 0) return setBox(null);
    const el = ul.querySelectorAll<HTMLElement>(':scope > li')[target];
    if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
  }, [target]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    // 글꼴이 늦게 들어와 칸 너비가 바뀌면 다시 잽니다.
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 8);
        if (Math.abs(y - last) > 5 || y <= 240) {
          setTucked(y > 240 && y > last);
          last = y;
        }
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header data-tucked={tucked || undefined} className={clsx(s.header, scrolled && s.scrolled, tucked && s.tucked)}>
      <div className={clsx('wrap', s.inner)}>
        <BlogMark />

        <nav aria-label="주요 메뉴" className={s.navWrap}>
          <ul ref={list} className={s.pill} onPointerLeave={() => setHover(null)}>
            {box && <span className={clsx(s.thumb, hover !== null && hover !== activeIndex && s.thumbHover)} style={{ transform: `translateX(${box.x}px)`, width: box.w }} aria-hidden="true" />}
            {NAV.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={clsx(s.link, i === activeIndex && s.active)}
                  aria-current={i === activeIndex ? 'page' : undefined}
                  onPointerEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <ThemeToggle className={s.theme} />
      </div>
    </header>
  );
}
