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
// 6 과 b 를 겹친 첫 글자를 그리는 펜의 길. 6 을 쓰는 순서대로 위에서 왼쪽으로 내려와 아래를 돌고,
// 오른쪽으로 올라가 가운데에서 고리를 닫습니다. 마지막에 b 의 등줄기를 타고 처음 자리로 돌아갑니다.
// 굵은 선을 가림막으로 써서 흰 글자가 이 순서대로 드러나고, 같은 6 의 길을 포인트 색 선이 조금 늦게 따라옵니다.
const JUNE_SIX =
  'M142 28 C130 20 110 20 96 30 C80 42 66 62 56 86 C46 110 42 140 54 156 C66 168 104 166 124 154 C144 142 146 114 134 102 C122 92 100 96 84 112';
const JUNE_PEN = `${JUNE_SIX} C92 100 104 86 116 70 C126 54 138 40 142 28`;
// 글자를 가로지르는 파란 꼬리를 왼쪽에서 오른쪽으로 긋는 길
const JUNE_TAIL = 'M84 120 C104 112 118 140 146 136 C160 133 168 126 176 118';
// 공유 이미지의 손글씨에서 첫 글자만 따로 움직일 수 있도록 배치합니다.
const letters = [
  ['juneloop', 'translate(84 104.5) rotate(-1.8) scale(1.144)'],
  ['penl', 'translate(212 104.5) rotate(0.2) scale(1.144)'],
  ['peno', 'translate(323 104.5) rotate(0.2) scale(1.144)'],
  ['peng', 'translate(480 147) rotate(0.2) scale(1.2 1.29)'],
] as const;
const JUNE_AT = `${letters[0][1]} translate(-100 -100)`;
const INK_SET = { ink: 'var(--text)', paper: 'var(--text)', tint: 'var(--accent)', accent: 'var(--accent)', offset: 0 };

/**
 * 마우스를 올리거나 키보드로 닿으면 첫 글자를 한 번 그립니다. 도중에 마우스를 떼도 그리던 박자대로 끝까지 마무리하도록,
 * 그리기를 시작할 때 표시를 달고 밑줄의 마지막 움직임이 끝나야 표시를 뗍니다. 움직임 줄이기 설정처럼 움직임이 없으면 시간이 지나 뗍니다.
 */
function BlogMark() {
  const [drawing, setDrawing] = useState(false);
  const last = useRef<SVGPathElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const finish = useCallback(() => {
    window.clearTimeout(timer.current);
    setDrawing(false);
  }, []);
  const start = useCallback(() => {
    if (drawing) return;
    setDrawing(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(finish, 2600);
  }, [drawing, finish]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Link
      href="/"
      className={s.home}
      aria-label="Blog 홈으로"
      data-drawing={drawing || undefined}
      onPointerEnter={start}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && start()}
      onAnimationEnd={(e) => e.target === last.current && finish()}
    >
      <svg viewBox="0 0 544 264" className={s.wordmark} aria-hidden="true">
        <defs>
          <mask id="june-pen" maskUnits="userSpaceOnUse" x="-40" y="-40" width="624" height="344">
            <path className={s.pen} d={JUNE_PEN} transform={JUNE_AT} pathLength={1} />
          </mask>
          <mask id="june-tail" maskUnits="userSpaceOnUse" x="-40" y="-40" width="624" height="344">
            <path className={s.tail} d={JUNE_TAIL} transform={JUNE_AT} pathLength={1} />
          </mask>
        </defs>
        <g mask="url(#june-pen)">
          <Doodle asGroup part="plain" name="juneloop" transform={JUNE_AT} {...INK_SET} />
        </g>
        <g mask="url(#june-tail)">
          <Doodle asGroup part="accent" name="juneloop" transform={JUNE_AT} {...INK_SET} />
        </g>
        <path className={s.trail} d={JUNE_SIX} transform={JUNE_AT} pathLength={1} />
        {letters.slice(1).map(([name, position]) => (
          <Doodle key={name} asGroup name={name} transform={`${position} translate(-100 -100)`} {...INK_SET} />
        ))}
        <svg x="41" y="192" width="329" height="37" className={s.underline} viewBox="0 0 100 12" preserveAspectRatio="none">
          <path ref={last} d={underline} pathLength={1} />
        </svg>
      </svg>
    </Link>
  );
}

/** 이만큼 내려오면 머리말이 숨기 시작하고, 글 상세의 양옆 칸도 비켜 사라집니다. */
const TUCK_AT = 240;

export default function Header() {
  const raw = usePathname() ?? '/';
  const path = raw.replace(/\/$/, '') || '/';
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  // 글 첫머리를 지나 내려왔는지. 위로 조금 올려도 풀리지 않고, 첫머리 근처로 돌아와야 풀립니다.
  const [past, setPast] = useState(false);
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
        setPast(y > TUCK_AT);
        if (Math.abs(y - last) > 5 || y <= TUCK_AT) {
          setTucked(y > TUCK_AT && y > last);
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
    <header data-tucked={tucked || undefined} data-past={past || undefined} className={clsx(s.header, scrolled && s.scrolled, tucked && s.tucked)}>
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
