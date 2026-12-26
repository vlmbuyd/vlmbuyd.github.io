'use client';
/**
 * 서평 전체 보기. 기록에서 읽어 낸 문장, 색연필로 칠한 구절, 그리고 책 표지를 한 화면에 놓습니다.
 * - 표지는 해마다 한 줄 띠로 나눕니다. 왼쪽에 큰 연도를 세우고 오른쪽에 그 해의 책을 꽂습니다. 연도는 그 해를 다 볼 때까지 따라옵니다.
 * - 상태 그림과 눈금자의 연도로 골라 보고, 고른 것을 한 번 더 누르면 풀립니다. 고른 것은 주소에 남습니다.
 */
import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import { circlePath } from '@/lib/handmark';
import type { Book } from '@/lib/books';
import { BOOK_STATUS, statusLabel, type BookStatus } from '@/lib/bookStatus';
import type { Piece } from '@/lib/reading';
import IntroDrop from './IntroDrop';
import Passages, { type Passage } from './Passages';
import { TurnBack } from './ReadingBook';
import StatusPicks, { StatusArt } from './StatusPicks';
import lib from './library.module.css';
import s from './reading.module.css';

/** year 는 다 읽은 책이면 다 읽은 해, 아니면 펼친 해 */
export type Volume = Pick<Book, 'id' | 'status' | 'title'> & { year: string; href: string; when: string; cover: ReactNode };

type Status = 'all' | BookStatus;

type Props = { volumes: Volume[]; insights: Piece[][]; passages: Passage[]; intro: ReactNode };

export default function AllBooks({ volumes, insights, passages, intro }: Props) {
  const [status, setStatus] = useState<Status>('all');
  const [year, setYear] = useState('');
  const head = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sync = () => {
      const query = new URLSearchParams(location.search);
      setStatus(BOOK_STATUS.find((x) => x.id === query.get('status'))?.id ?? 'all');
      setYear(volumes.find((v) => v.year === query.get('year'))?.year ?? '');
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [volumes]);

  const inStatus = (v: Volume, wanted: Status) => wanted === 'all' || v.status === wanted;
  const years = [...new Set(volumes.map((v) => v.year))];
  const has = (y: string, wanted = status) => volumes.some((v) => v.year === y && inStatus(v, wanted));

  function choose(nextStatus: Status, nextYear: string) {
    // 고른 해에 그 상태의 책이 없으면 모든 해로 넓힙니다.
    const y = nextYear && has(nextYear, nextStatus) ? nextYear : '';
    const url = new URL(location.href);
    if (nextStatus === 'all') url.searchParams.delete('status');
    else url.searchParams.set('status', nextStatus);
    if (y) url.searchParams.set('year', y);
    else url.searchParams.delete('year');
    history.replaceState(history.state, '', url);
    setStatus(nextStatus);
    setYear(y);
  }

  const shown = volumes.filter((v) => inStatus(v, status) && (!year || v.year === year));
  return (
    <div className={s.all}>
      {/* 좁은 화면에서는 종이가 전체 폭이라 머리부터, 넓은 화면에서는 고르는 줄부터 비켜 줍니다. */}
      <IntroDrop push={() => (matchMedia('(max-width: 1199px)').matches ? [head.current, rest.current] : [rest.current])}>{intro}</IntroDrop>
      <div ref={head}>
        <TurnBack />
        <h2 className={s.title}>독서 기록</h2>
        <div className={s.insights}>
          {insights.map((line, i) => (
            <p key={i}>{line.map((piece, k) => (typeof piece === 'string' ? piece : <strong key={k}>{piece.text}</strong>))}</p>
          ))}
        </div>
      </div>
      <div ref={rest}>
        <Passages passages={passages} />

        {/* 책을 세워 둔 선반이자 눈금자인 연필 줄 하나. 왼쪽에는 상태 그림이 서 있고, 오른쪽에는 해마다 눈금이 있습니다. */}
        <div className={s.filters}>
          <StatusPicks
            items={BOOK_STATUS.map(({ id }) => ({ id, count: volumes.filter((v) => v.status === id).length })).filter((x) => x.count)}
            picked={status === 'all' ? null : status}
            onPick={(id) => choose(id === status ? 'all' : id, year)}
          />
          {(status !== 'all' || year) && (
            <button type="button" className={s.clear} onClick={() => choose('all', '')} data-ph="book_filter" data-ph-status="all">
              모두 펼치기
            </button>
          )}
          <div role="group" aria-label="연도" className={s.ruler}>
            {years.map((y) => (
              <button type="button" key={y} aria-pressed={year === y} disabled={!has(y)} onClick={() => choose(status, year === y ? '' : y)} data-ph="book_year" data-ph-year={y}>
                {y}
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

        <div key={status + year}>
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
                          {/* 한 상태만 골라 보는 동안에는 모두 같은 그림이라 되풀이하지 않습니다. */}
                          <span className={s.when}>
                            {status === 'all' && <StatusArt status={v.status} />}
                            {v.when}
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
