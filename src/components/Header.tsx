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
// 6 과 b 를 겹친 첫 글자를 펜 한 획으로 따라가는 길. 6 처럼 위에서 내려와 아래 고리를 닫고,
// 다시 위로 올라가 b 의 고리를 닫은 뒤 꼬리를 튕깁니다. 이 굵은 선을 가림막으로 써서 글자가 그려지듯 드러납니다.
const JUNE_PEN =
  'M122 22 C97 26 79 47 67 76 C56 104 49 132 56 150 C66 166 98 166 124 158 C146 150 154 128 146 112 C138 100 112 100 90 116 C104 98 124 74 136 50 C142 34 136 22 120 22 M84 120 C104 112 118 140 146 136 C160 133 168 126 176 118';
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
        <defs>
          <mask id="june-pen" maskUnits="userSpaceOnUse" x="-40" y="-40" width="624" height="344">
            <path className={s.pen} d={JUNE_PEN} transform={`${letters[0][1]} translate(-100 -100)`} pathLength={1} />
          </mask>
        </defs>
        {letters.map(([name, position]) => (
          <g key={name} mask={name === 'juneloop' ? 'url(#june-pen)' : undefined}>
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
