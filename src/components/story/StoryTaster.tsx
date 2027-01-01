'use client';
/**
 * 첫 화면의 이야기 맛보기. 만드는 사람이 되기까지를 핵심만 간추려 여섯 장으로 넘겨 봅니다.
 * - 한 장에 낙서 하나(objects.ts, 글 썸네일과 같은 획)와 제목, 두세 줄뿐입니다. 자세한 이야기는 단추 하나로 소개 페이지에 넘기고, 넘어가면 그 이야기가 바로 재생됩니다(/about#story).
 * - 그림을 누르거나 밀거나, 방향키나 단추로 넘깁니다. 넘긴 장의 그림은 펜으로 그려지듯 나타납니다.
 * 스크립트가 없으면 여섯 장이 아래로 이어집니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import copy from '@/data/page-copy.json';
import { vars } from '@/lib/css';
import { underlinePath } from '@/lib/handmark';
import { track } from '@/scripts/analytics';
import { PENCILS, type PencilName } from '@ds/tokens';
import Doodle from '../Doodle';
import { lineBreaks } from '../Lines';
import { OBJECTS } from './objects';
import s from './taster.module.css';

/** 단추에 손이 닿으면 이야기를 그리는 코드를 미리 받아, 넘어가자마자 그림이 움직이게 합니다. */
const fetchStory = () => void Promise.all([import('@/app/about/toon/engine'), import('@/app/about/toon/panels')]).catch(() => {});

const home = copy['/'];
type N = 1 | 2 | 3 | 4 | 5 | 6;
/** 장마다 놓는 물건, 칠하는 색연필, 제목에서 연필로 밑줄을 긋는 말, 이어 읽을 글 */
const PAGES: { object: keyof typeof OBJECTS; tint: PencilName; key: string; link?: { href: string; label: string } }[] = [
  { object: 'sketchbook', tint: 'ochre', key: '종이 한 장' },
  { object: 'watch', tint: 'sage', key: '처음', link: { href: '/posts/processing-watch-face-디자인/', label: '워치 페이스를 만든 이야기' } },
  { object: 'picket', tint: 'rose', key: '실제 사용자' },
  { object: 'bug', tint: 'sky', key: '버그' },
  { object: 'puzzle', tint: 'clay', key: '같이' },
  { object: 'product', tint: 'blue', key: '왜' },
];
const COUNT = PAGES.length;
const TURN = 620; // 한 장이 넘어가는 시간. taster.module.css 의 --turn 과 같습니다

/** 제목의 한 낱말에 연필 밑줄을 긋습니다. */
function Title({ text, mark }: { text: string; mark: string }) {
  const [before, after] = text.split(mark);
  return (
    <>
      {before}
      <span className={s.mark}>
        {mark}
        <svg aria-hidden="true" viewBox="0 0 100 12" preserveAspectRatio="none">
          <path d={underlinePath(mark)} pathLength="1" />
        </svg>
      </span>
      {lineBreaks(after)}
    </>
  );
}

export default function StoryTaster() {
  const [{ index, was }, setAt] = useState<{ index: number; was: number | null }>({ index: 0, was: null });
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const press = useRef<number | null>(null);
  const last = index === COUNT - 1;

  const go = useCallback(
    (to: number, how: string) => {
      if (to < 0 || to >= COUNT || to === index) return;
      setAt({ index: to, was: index });
      track('home_story_page', { page: to + 1, how });
    },
    [index],
  );
  useEffect(() => {
    if (was === null) return;
    const id = setTimeout(() => setAt((at) => ({ ...at, was: null })), TURN);
    return () => clearTimeout(id);
  }, [index, was]);
  // 화면에 들어왔을 때 첫 그림을 그리기 시작합니다.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.3 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);
  // 맛보기가 화면 가운데에 있을 때만 방향키로 넘깁니다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = root.current?.getBoundingClientRect();
      if (!r || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) return;
      if (r.top > innerHeight * 0.45 || r.bottom < innerHeight * 0.55) return;
      if (e.key === 'ArrowRight') go(index + 1, 'key');
      if (e.key === 'ArrowLeft') go(index - 1, 'key');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  return (
    <section ref={root} className={`wrap ${s.story}`} id="story" data-seen={seen || undefined} aria-labelledby="story-title">
      <h2 id="story-title" data-page-field="이야기 제목">
        {home['이야기 제목']}
      </h2>
      {/* 첫 화면의 언덕에서 내려온 실. 그림을 매달아 두 화면을 잇습니다. */}
      <svg className={s.thread} viewBox="0 0 120 300" aria-hidden="true">
        <path pathLength="1" d="M60 2C52 40 74 66 62 104C52 138 22 128 30 106C38 86 80 100 76 142C72 184 52 206 60 250L60 284" />
      </svg>
      <div className={s.book} data-back={(was !== null && was > index) || undefined}>
        {PAGES.map(({ object, tint, key, link }, i) => {
          const n = (i + 1) as N;
          return (
            <article key={object} className={s.page} data-on={i === index} data-turn={was === null ? undefined : i === index ? 'in' : i === was ? 'out' : undefined} aria-label={`${n}번째 이야기`} style={vars({ '--tint': PENCILS[tint] })}>
              <div className={s.words}>
                <h3 data-page-field={`맛보기 ${n} 제목`}>
                  <Title text={home[`맛보기 ${n} 제목`]} mark={key} />
                </h3>
                <p data-page-field={`맛보기 ${n}`}>{lineBreaks(home[`맛보기 ${n}`])}</p>
                {link && (
                  <Link href={link.href} className={s.link}>
                    {link.label}
                  </Link>
                )}
              </div>
              <div
                className={`boil-on-hover ${s.object}`}
                aria-hidden="true"
                onPointerDown={(e) => {
                  press.current = e.isPrimary && !e.button ? e.clientX : null;
                }}
                onPointerCancel={() => {
                  press.current = null;
                }}
                onPointerUp={(e) => {
                  const dx = press.current === null ? null : e.clientX - press.current;
                  press.current = null;
                  if (dx === null) return;
                  if (Math.abs(dx) > 42) go(index + (dx < 0 ? 1 : -1), 'swipe');
                  else if (Math.abs(dx) < 8) go(last ? 0 : index + 1, 'turn');
                }}
              >
                <Doodle name={object} strokes={OBJECTS[object]} ink="var(--text)" paper="var(--bg)" tint="color-mix(in srgb, var(--tint) 62%, var(--bg))" accent="var(--tint)" weight={2.5} offset={3} draw boil="hover" />
              </div>
            </article>
          );
        })}
        <nav className={s.nav} aria-label="이야기 넘기기">
          <button type="button" onClick={() => go(index - 1, 'prev')} disabled={!index} aria-label="이전 장">
            <svg viewBox="0 0 40 24" aria-hidden="true">
              <path d="M37 13q-15-5-34 0m9-10-9 10 10 8" />
            </svg>
          </button>
          <span className={s.count} aria-live="polite">
            {index + 1} / {COUNT}
          </span>
          <button type="button" onClick={() => go(index + 1, 'next')} disabled={last} aria-label="다음 장">
            <svg viewBox="0 0 40 24" aria-hidden="true">
              <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
            </svg>
          </button>
        </nav>
        <p className={s.more}>
          <span data-page-field="이야기 안내">{home['이야기 안내']}</span>
          <Link href="/about#story" onPointerEnter={fetchStory} onPointerDown={fetchStory} onFocus={fetchStory} data-ph="about_open" data-ph-page={index + 1}>
            <svg className={s.cat} viewBox="0 0 90 58" aria-hidden="true">
              <path className={s.tail} d="M70 54Q92 50 84 30Q80 20 86 14" />
              <path d="M14 57L17 27Q15 14 18 5L30 15Q38 12 46 15L57 5Q60 16 58 28Q74 34 75 57Z" />
              <path className={s.eyes} d="M29 25L29 30M46 25L46 30" />
              <path className={s.nose} d="M35 34Q37.5 37 40 34" />
            </svg>
            <span data-page-field="이야기 단추">{home['이야기 단추']}</span>
            <svg className={s.arrow} viewBox="0 0 40 24" aria-hidden="true">
              <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
            </svg>
          </Link>
        </p>
      </div>
    </section>
  );
}
