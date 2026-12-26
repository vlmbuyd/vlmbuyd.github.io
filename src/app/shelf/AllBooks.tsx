'use client';
/**
 * 서평 전체 보기. 기록에서 읽어 낸 문장, 색연필로 칠한 구절, 그리고 책 표지를 한 화면에 놓습니다.
 * - 표지는 때가 늦은 책부터 이어 꽂고, 해가 바뀌는 책 위에 연도를 적습니다. 해마다 줄을 끊지 않아 권수가 적은 해도 빈자리가 남지 않습니다.
 * - 상태와 연도로 골라 볼 수 있고, 고른 것은 주소에 남습니다.
 */
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import HandMark from '@/components/HandMark';
import { vars } from '@/lib/css';
import { underlinePath } from '@/lib/handmark';
import type { Piece, Reading } from '@/lib/reading';
import IntroDrop from './IntroDrop';
import Passages, { type Passage } from './Passages';
import { TurnBack } from './ReadingBook';
import lib from './library.module.css';
import s from './reading.module.css';

export type Volume = Pick<Reading, 'id' | 'status' | 'year' | 'title'> & { href: string; when: string; cover: ReactNode };

const STATUS = [
  { id: 'all', label: '전체' },
  { id: 'reading', label: '읽는 중' },
  { id: 'finished', label: '완독' },
] as const;
type Status = (typeof STATUS)[number]['id'];

const TAIL = /^\S+/;
const isBook = (piece?: Piece) => typeof piece === 'object' && !!piece.book;

type Props = { volumes: Volume[]; insights: Piece[][]; passages: Passage[]; intro: ReactNode };

export default function AllBooks({ volumes, insights, passages, intro }: Props) {
  const [status, setStatus] = useState<Status>('all');
  const [year, setYear] = useState('');
  useLayoutEffect(() => {
    const query = new URLSearchParams(location.search);
    setStatus(STATUS.find((x) => x.id === query.get('status'))?.id ?? 'all');
    setYear(volumes.find((v) => v.year === query.get('year'))?.year ?? '');
  }, [volumes]);

  // 이 화면은 페이지가 열린 뒤에 펼쳐지므로, 책 이름을 감싸는 연필 낫표를 여기서 긋기 시작합니다.
  const lines = useRef<HTMLDivElement>(null);
  useEffect(() => lines.current?.querySelectorAll('[data-draw]').forEach((el) => el.classList.add('is-in')), []);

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
  const stroke = (seed: string) => (
    <svg className={lib.stroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
      <path d={underlinePath(seed)} pathLength={1} />
    </svg>
  );
  return (
    <div className={s.all}>
      <IntroDrop>{intro}</IntroDrop>
      <TurnBack />
      <h2 className={s.title}>독서 기록</h2>
      <div className={s.insights} ref={lines}>
        {insights.map((line, i) => (
          <p key={i}>
            {line.map((piece, k) => {
              if (typeof piece !== 'string' && !piece.book) return <strong key={k}>{piece.text}</strong>;
              if (typeof piece === 'string') return isBook(line[k - 1]) ? piece.replace(TAIL, '') : piece;
              // 책 이름 뒤의 조사나 쉼표가 다음 줄로 떨어지지 않게 함께 묶습니다.
              const next = line[k + 1];
              return (
                <span key={k} className={s.bookName}>
                  <Link href={`/shelf/books/${piece.book}`}>
                    <HandMark kind="bracket" seed={piece.text}>{piece.text}</HandMark>
                  </Link>
                  {typeof next === 'string' && next.match(TAIL)?.[0]}
                </span>
              );
            })}
          </p>
        ))}
      </div>
      <Passages passages={passages} />

      <div className={s.filters}>
        <div role="group" aria-label="독서 상태" className={lib.tabs}>
          {STATUS.map(({ id, label }) => (
            <button type="button" key={id} aria-pressed={status === id} onClick={() => choose(id, year)} data-ph="book_filter" data-ph-status={id}>
              {label} <small>{volumes.filter((v) => inStatus(v, id)).length}권</small>
              {stroke(id)}
            </button>
          ))}
        </div>
        <div role="group" aria-label="연도" className={lib.tabs}>
          {['', ...years].map((y) => (
            <button type="button" key={y} aria-pressed={year === y} disabled={!!y && !has(y)} onClick={() => choose(status, y)} data-ph="book_year" data-ph-year={y || 'all'}>
              {y || '모든 해'}
              {stroke('year' + y)}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{shown.length}권을 보고 있습니다.</p>

      <ul className={s.grid} key={status + year}>
        {shown.map((v, i) => (
          <li key={v.id}>
            <div className={s.mark}>
              {v.year !== shown[i - 1]?.year && <span>{v.year}</span>}
              <svg viewBox="0 0 200 6" preserveAspectRatio="none" aria-hidden="true">
                <path d={i % 2 ? 'M0 3.2Q50 1.8 104 3.4T200 2.8' : 'M0 2.8Q60 4.2 98 2.6T200 3.2'} />
              </svg>
            </div>
            <Link className={lib.item} href={v.href} aria-label={v.title} data-ph="book_open" style={vars({ '--order': Math.min(i, 12) })}>
              {v.cover}
              <div className={lib.detail}>
                <strong>{v.status === 'reading' ? '읽는 중' : '완독'}</strong>
                <span>{v.when}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
