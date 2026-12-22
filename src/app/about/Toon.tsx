'use client';
/**
 * 소개 페이지의 이야기. 여덟 장을 세로로 읽는 웹툰입니다.
 * 표지의 종이가 그대로 이어지고, 먹으로 그린 칸마다 작은 사람들이 움직입니다. 내려 볼수록 카메라가 다가가고, 목도리에서 풀린 실 한 줄이 칸과 칸을 이어 줍니다.
 * 몇몇 칸은 독자가 직접 누를 수 있습니다. 주사위를 굴리고, 떨리는 대본을 내려놓고, 빈자리에 조각을 맞춥니다. 누르지 않아도 이야기는 이어집니다.
 * 글은 src/data/page-copy.json 의 '/about', 칸 속 그림은 toon/panels.ts, 그리는 붓은 toon/engine.ts 에 있습니다.
 * 스크립트가 없거나 움직임 줄이기 설정이면 멈춘 그림(public/about/toon/still-이름.webp)이 그대로 보입니다.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { lineBreaks } from '@/components/Lines';
import { CHAPTERS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { track } from '@/scripts/analytics';
import { TAKE } from './Cover';
import s from './toon.module.css';

const text = copy['/about'];
type Field = keyof typeof text;

/** 칸 하나. shape 은 칸의 가로세로, touch 는 누를 수 있는 칸의 안내입니다. */
type Cut = { name: string; alt: string; shape: 'wide' | 'tall' | 'strip' | 'square'; touch?: string };
type Page = { lay: 'a' | 'b' | 'c' | 'd' | 'e' | 'f'; cuts: Cut[]; thread: number };

const PAGES: Page[] = [
  {
    lay: 'a',
    thread: 0,
    cuts: [
      { name: 'classroom', shape: 'wide', alt: '햇살이 드는 빈 교실 바닥에 엎드려 연습장에 그림을 그리는 아이와, 구경하러 온 친구' },
      { name: 'game', shape: 'square', alt: '연습장에서 이어진 말판 위를 보라색 괴물이 한 칸씩 뛰어가고 친구가 응원하는 모습', touch: '주사위를 눌러 보세요.' },
      { name: 'faces', shape: 'strip', alt: '연습장을 보여 주는 아이 앞에서 웃고 있는 친구 셋의 얼굴' },
    ],
  },
  {
    lay: 'b',
    thread: 1,
    cuts: [
      { name: 'dorm', shape: 'tall', alt: '불이 모두 꺼진 기숙사에서 혼자 켜진 세탁실 창을 보고 걸어가는 학생' },
      { name: 'laundry', shape: 'wide', alt: '새벽의 세탁실에서 돌아가는 세탁기 곁에 앉아 공부하다 꾸벅꾸벅 조는 모습', touch: '세탁기를 톡 두드려 보세요.' },
    ],
  },
  {
    lay: 'e',
    thread: 2,
    cuts: [
      { name: 'nights', shape: 'wide', alt: '창밖으로 해와 달이 번갈아 지나는 동안 방바닥에 앉아 노트북을 두드리는 모습' },
      { name: 'watch', shape: 'tall', alt: '선인장을 뛰어넘으며 달리는 도트 공룡이 그려진 커다란 손목시계', touch: '화면을 누르면 공룡이 뜁니다.' },
    ],
  },
  {
    lay: 'f',
    thread: 3,
    cuts: [
      { name: 'festival', shape: 'wide', alt: '줄전구가 켜진 축제에서 QR 피켓을 들고 사람들을 부르는 모습' },
      { name: 'lights', shape: 'tall', alt: '들판을 가득 메운 사람들의 휴대폰 불빛이 하나씩 켜지는 것을 곁에서 지켜보는 모습', touch: '손끝이 닿는 곳부터 불이 켜집니다.' },
    ],
  },
  {
    lay: 'c',
    thread: 4,
    cuts: [
      { name: 'learning', shape: 'square', alt: '나무 아래 왼쪽에 앉아 워크북을 보며 배우는 모습', touch: '손을 들어 물어봅니다.' },
      { name: 'leading', shape: 'square', alt: '같은 나무 아래 이번에는 오른쪽에 앉아 다른 사람에게 알려 주는 모습', touch: '이번에는 질문에 답합니다.' },
    ],
  },
  {
    lay: 'd',
    thread: 5,
    cuts: [
      { name: 'script', shape: 'strip', alt: '어둠 속의 눈들 앞에서 떨리는 손으로 대본을 쥐고 있는 모습', touch: '대본을 눌러 내려놓아 보세요.' },
      { name: 'share', shape: 'wide', alt: '무대 위 화면을 짚으며 이야기하고, 듣던 사람들이 손을 들어 묻는 모습' },
    ],
  },
  {
    lay: 'b',
    thread: 6,
    cuts: [
      { name: 'puzzle', shape: 'square', alt: '세 사람이 조각을 하나씩 들고 와 웃는 얼굴 그림을 맞추는 모습', touch: '빈자리를 눌러 조각을 맞춰 보세요.' },
      { name: 'talk', shape: 'wide', alt: '달이 하늘을 건너는 동안 옥상에 둘러앉아 이야기를 주고받는 세 사람과 고양이', touch: '눌러서 말을 건네 보세요.' },
    ],
  },
  {
    lay: 'd',
    thread: 7,
    cuts: [
      { name: 'bridge', shape: 'wide', alt: '동이 트는 물가에서 다리 위에 멈춘 사람들을 돋보기로 들여다보며 돕는 모습' },
      { name: 'twice', shape: 'wide', alt: '엎드려 그림을 그리는 어린 나와 노트북을 두드리는 지금의 내가 실 한 줄로 이어진 모습' },
    ],
  },
];

/** 칸 사이를 흐르는 실의 길. 1000 x 240 안에서 위에서 들어와 아래로 나갑니다. */
const PATHS = [
  'M700 -6C690 72 566 40 490 90C412 142 440 214 504 194C566 172 530 92 456 116C398 136 500 180 500 246', // 마지막 장에서 다음 구역으로
  'M720 -6C716 50 620 66 520 84C380 110 330 70 356 40C384 12 440 60 400 110C362 156 250 150 236 246',
  'M240 -6C250 70 420 60 520 112C590 148 560 196 520 180C478 162 520 108 600 124C680 142 716 190 712 246',
  'M700 -6C690 80 540 30 470 90C420 134 470 176 500 146C530 112 460 80 380 118C312 152 292 190 296 246',
  'M300 -6C300 60 400 96 500 96C610 96 640 40 600 26C560 16 552 80 610 120C660 154 700 180 704 246',
  'M500 -6C470 40 330 46 320 110C314 156 382 160 384 118C386 74 300 84 268 140C248 178 264 214 270 246',
  'M740 -6C740 66 610 50 530 100C470 138 500 186 540 170C584 152 552 96 470 116C380 138 330 176 326 246',
  'M300 -6C320 60 450 50 540 96C612 134 590 184 550 170C508 154 546 100 626 122C692 140 712 190 706 246',
];
function Thread({ n }: { n: number }) {
  const d = PATHS[n];
  return (
    <svg data-thread="" className={s.thread} viewBox="0 0 1000 240" aria-hidden="true">
      <mask id={`thread-${n}`} maskUnits="userSpaceOnUse" x="0" y="-10" width="1000" height="260">
        <path d={d} pathLength={1} className={s.pull} />
      </mask>
      <g mask={`url(#thread-${n})`}>
        <path d={d} className={s.yarnInk} />
        <path d={d} className={s.yarn} />
        <path d={d} className={s.twist} />
      </g>
    </svg>
  );
}

function Panel({ cut, area }: { cut: Cut; area: string }) {
  return (
    <figure className={s.cut} data-shape={cut.shape} style={{ gridArea: area }}>
      <div className={s.box} data-panel={cut.name}>
        <picture>
          {(cut.shape === 'wide' || cut.shape === 'strip') && <source media="(max-width: 859px)" srcSet={`/about/toon/still-${cut.name}-s.webp`} />}
          <img src={`/about/toon/still-${cut.name}.webp`} data-img="done" alt={cut.alt} loading="lazy" decoding="async" />
        </picture>
        <canvas role="img" aria-label={cut.alt} />
        {cut.touch && <button type="button" aria-label={cut.touch} data-touch={cut.name} />}
      </div>
      {cut.touch && <figcaption>{cut.touch}</figcaption>}
    </figure>
  );
}

export default function Toon({ style, children }: { style?: CSSProperties; children?: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // 표지에서 사람이 달려 나가면 이야기의 첫 칸으로 천천히 내려갑니다.
    const take = () => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 40, behavior: 'smooth' });
    window.addEventListener(TAKE, take);
    const seen = new IntersectionObserver(
      (all) => {
        for (const e of all) {
          if (!e.isIntersecting) continue;
          seen.unobserve(e.target);
          track('about_story_page', { page: Number(e.target.id.slice(6)), how: 'scroll' });
        }
      },
      { rootMargin: '-40% 0px' },
    );
    el.querySelectorAll('article').forEach((a) => seen.observe(a));
    let stop = () => {};
    let gone = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      Promise.all([import('./toon/engine'), import('./toon/panels')])
        .then(([{ mount }, { PANELS }]) => {
          if (!gone) stop = mount(el, PANELS);
        })
        .catch(() => {});
    return () => {
      gone = true;
      stop();
      seen.disconnect();
      window.removeEventListener(TAKE, take);
    };
  }, []);

  return (
    <section
      ref={root}
      id="story"
      className={s.toon}
      style={style}
      aria-label="만드는 사람이 되기까지"
      onClick={(e) => {
        const what = (e.target as HTMLElement).dataset.touch;
        if (what) track('about_panel_touch', { what });
      }}
    >
      {children}
      <a href="#me" className={s.skip} data-ph="about_story_skip">
        이야기 건너뛰기
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3q1 8 0 16M5 13l7 7 7-8" />
        </svg>
      </a>
      <div className={clsx('wrap', s.strip)}>
        {PAGES.map(({ lay, cuts, thread }, i) => {
          const [when, title, tale] = [`${i + 1}장 때`, `${i + 1}장 제목`, `${i + 1}장 이야기`] as Field[];
          return (
            <article key={when} id={`story-${i + 1}`} className={s.page} data-lay={lay} aria-label={`${i + 1}번째 이야기`}>
              {i > 0 && <Thread n={thread} />}
              <header className={s.head} data-reveal="">
                <p data-page-field={when}>{lineBreaks(text[when])}</p>
                <h2 data-page-field={title}>{lineBreaks(text[title])}</h2>
              </header>
              <Panel cut={cuts[0]} area="one" />
              <div className={s.tale} data-reveal="">
                <p data-page-field={tale}>{lineBreaks(text[tale])}</p>
                <p className={s.doors}>
                  {CHAPTERS[i].links.map((l) => (
                    <Link key={l.href} href={l.href} data-ph="about_door" data-ph-to={l.href}>
                      {l.label}
                    </Link>
                  ))}
                </p>
              </div>
              {cuts.slice(1).map((c, j) => (
                <Panel key={c.name} cut={c} area={['two', 'three'][j]} />
              ))}
            </article>
          );
        })}
      </div>
      <div className={clsx('wrap', s.leave)}>
        <Thread n={0} />
      </div>
    </section>
  );
}
