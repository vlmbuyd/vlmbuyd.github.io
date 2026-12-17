'use client';
/**
 * 상단. 왼쪽에는 연필을 꽂은 얼굴(홈), 오른쪽에는 공책 옆에 붙이는 인덱스 탭이 위에서 매달려 있습니다.
 * 지금 있는 곳의 탭은 한 칸 더 당겨져 내려와 있고, 마우스를 올린 탭은 살짝 내려왔다가 튕기며 올라갑니다.
 * 글을 읽으며 아래로 내려가면 탭이 접혀 올라가 본문을 가리지 않습니다.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import Mascot from './Mascot';
import ThemeToggle from './ThemeToggle';
import { NAV, SITE } from '@/data/site';
import { vars } from '@/lib/css';
import s from './Header.module.css';

export default function Header() {
  const raw = usePathname() ?? '/';
  const path = raw.replace(/\/$/, '') || '/';
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 8);
        setTucked(y > 240 && y > last);
        last = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={clsx(s.header, scrolled && s.scrolled, tucked && s.tucked)}>
      <div className={clsx('wrap', s.inner)}>
        <Link href="/" className={s.home} aria-label="홈으로">
          <span className={s.face}>
            <Mascot size={46} />
          </span>
          <span className={clsx(s.name, 'hand')}>{SITE.name}</span>
          <span className={clsx(s.bubble, 'hand')} aria-hidden="true">
            처음으로!
          </span>
        </Link>

        <nav aria-label="주요 메뉴" className={s.tabsWrap}>
          <ul className={s.tabs}>
            {NAV.map((item) => {
              const active = [item.href, ...item.also].some((href) => path === href || path.startsWith(href + '/'));
              return (
                <li key={item.href} style={vars({ '--tab': item.color })}>
                  <Link href={item.href} className={clsx(s.tab, active && s.active)} aria-current={active ? 'page' : undefined}>
                    <span className={s.en}>{item.en}</span>
                    <span className={s.label}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <ThemeToggle className={s.theme} />
      </div>
    </header>
  );
}
