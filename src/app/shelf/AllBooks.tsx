'use client';
/**
 * 서평 전체 보기. 기록에서 읽어 낸 문장, 색연필로 칠한 구절, 그리고 책 표지를 한 화면에 놓습니다.
 * - 표지는 해마다 한 줄 띠로 나눕니다. 왼쪽에 큰 연도를 세우고 오른쪽에 그 해의 책을 꽂습니다. 연도는 그 해를 다 볼 때까지 따라옵니다.
 * - 책장은 시기로만 나눕니다. 눈금자에서 한 해를 고를 수 있고, 고른 해는 주소에 남습니다. 완독한 책에는 작은 표시(DoneMark)를 붙입니다.
 */
import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import { circlePath } from '@/lib/handmark';
import type { Book } from '@/lib/books';
import { statusLabel } from '@/lib/bookStatus';
import type { Piece } from '@/lib/reading';
import PaintSwash from '@/components/PaintSwash';
import { DoneKey, DoneMark } from './DoneMark';
import IntroDrop from './IntroDrop';
import Passages, { type Passage } from './Passages';
import { TurnBack } from './ReadingBook';
import lib from './library.module.css';
import s from './reading.module.css';

/** year 는 다 읽은 책이면 다 읽은 해, 아니면 펼친 해 */
export type Volume = Pick<Book, 'id' | 'status' | 'title'> & { year: string; href: string; when: string; cover: ReactNode };

type Props = { volumes: Volume[]; insights: Piece[][]; passages: Passage[]; intro: ReactNode };

/** 문장마다 힘주는 말 밑에 묻히는 물감. 차례대로 돌려 씁니다. */
const PAINT = ['var(--pencil-ochre)', 'var(--pencil-sage)', 'var(--pencil-blue)', 'var(--pencil-rose)'];

export default function AllBooks({ volumes, insights, passages, intro }: Props) {
  const [year, setYear] = useState('');
  const head = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sync = () => setYear(volumes.find((v) => v.year === new URLSearchParams(location.search).get('year'))?.year ?? '');
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [volumes]);

  function choose(next: string) {
    const url = new URL(location.href);
    if (next) url.searchParams.set('year', next);
    else url.searchParams.delete('year');
    history.replaceState(history.state, '', url);
    setYear(next);
  }

  const years = [...new Set(volumes.map((v) => v.year))];
  const shown = volumes.filter((v) => !year || v.year === year);
  return (
    <div className={s.all}>
      {/* 좁은 화면에서는 종이가 전체 폭이라 머리부터, 넓은 화면에서는 고르는 줄부터 비켜 줍니다. */}
      <IntroDrop push={() => (matchMedia('(max-width: 1199px)').matches ? [head.current, rest.current] : [rest.current])}>{intro}</IntroDrop>
      <div ref={head}>
        <TurnBack />
        <h2 className="sr-only">독서 기록</h2>
        <div className={s.insights}>
          {insights.map((line, i) => (
            <p key={i} style={vars({ '--swash': PAINT[i % PAINT.length], '--turn': i })}>
              {line.map((piece, k) =>
                typeof piece === 'string' ? (
                  piece
                ) : (
                  <strong key={k}>
                    <PaintSwash seed={piece.text} length={150 + piece.text.length * 70} className={s.dab} />
                    <span>{piece.text}</span>
                  </strong>
                ),
              )}
            </p>
          ))}
          {/* 읽은 책이 날아가며 남긴 점선. 문장과 책장 사이를 가볍게 나눕니다. */}
          <svg className={s.trail} viewBox="0 0 420 74" aria-hidden="true">
            <path className={s.dots} d="M4 58Q70 74 128 52C170 36 176 8 152 8C126 8 128 48 168 56Q248 72 336 34" />
            <g transform="translate(346 4) rotate(-14 24 18)">
              <path d="M24 13Q16 5 3 9V26Q15 23 24 29Q33 23 45 26V9Q32 5 24 13ZM24 13V29M9 14.6Q14 13.6 18.6 16M39 14.6Q34 13.6 29.4 16" />
            </g>
          </svg>
        </div>
      </div>
      <div ref={rest}>
        <Passages passages={passages} />

        {/* 시기를 고르는 눈금자. 해마다 긴 눈금이 하나씩 있고, 고른 해에는 색연필로 동그라미를 칩니다. */}
        <div className={s.shelfTop}>
          <DoneKey />
          <div role="group" aria-label="연도" className={s.ruler}>
            {['', ...years].map((y) => (
              <button type="button" key={y} aria-pressed={year === y} onClick={() => choose(y === year ? '' : y)} data-ph="book_year" data-ph-year={y || 'all'}>
                {y || '모든 해'}
                <svg viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true">
                  <path d={circlePath('year' + y)} pathLength={1} />
                </svg>
              </button>
            ))}
          </div>
          <svg className={s.board} viewBox="0 0 1000 6" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 3.4Q220 1.8 480 3.2T1000 2.6" />
          </svg>
        </div>
        <p className="sr-only" aria-live="polite">{shown.length}권을 보고 있습니다.</p>

        <div key={year}>
          {years
            .map((y) => ({ y, list: shown.filter((v) => v.year === y) }))
            .filter(({ list }) => list.length)
            .map(({ y, list }) => (
              <section key={y} className={s.year}>
                <svg viewBox="0 0 1000 6" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 3.4Q220 1.8 480 3.2T1000 2.6" />
                </svg>
                <header>
                  <h3>{y}</h3>
                  <span>{list.length}권</span>
                </header>
                <ul>
                  {list.map((v) => (
                    <li key={v.id}>
                      <Link className={lib.item} href={v.href} aria-label={`${v.title}, ${statusLabel(v.status)}, ${v.when}`} data-ph="book_open" style={vars({ '--order': Math.min(shown.indexOf(v), 12) })}>
                        {v.cover}
                        <div className={lib.detail}>
                          <span className={s.when}>
                            {v.when}
                            {v.status === 'finished' && <DoneMark />}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      </div>
    </div>
  );
}
