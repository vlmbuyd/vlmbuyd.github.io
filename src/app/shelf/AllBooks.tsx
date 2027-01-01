'use client';
/**
 * 서평 칸. 들어서자마자 책장이 보이고, 기록에서 읽어 낸 문장은 머리에, 색연필로 칠한 구절은 첫 줄의 빈자리에 놓습니다.
 * - 책은 해마다(연도별) 또는 갈래마다(갈래별) 한 줄 띠로 나눕니다. 왼쪽에 큰 이름을 세우고 오른쪽에 책을 꽂습니다. 이름은 그 줄을 다 볼 때까지 따라옵니다.
 * - 눈금자에서 한 해나 한 갈래만 고를 수 있고, 고른 것은 주소에 남습니다. 완독한 책에는 작은 표시(DoneMark)를 붙입니다.
 * - 첫 줄의 책이 두 권 아래면 구절을 그 옆에 나란히, 더 많으면 그 아래 한 줄로 둡니다.
 */
import Link from 'next/link';
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import { circlePath, underlinePath } from '@/lib/handmark';
import type { Book } from '@/lib/books';
import { groupBooks, type GroupBy } from '@/lib/bookGroups';
import { statusLabel } from '@/lib/bookStatus';
import type { Piece } from '@/lib/reading';
import PaintSwash from '@/components/PaintSwash';
import { DoneKey, DoneMark } from './DoneMark';
import IntroDrop from './IntroDrop';
import Passages, { type Passage } from './Passages';
import ShelfHead from './ShelfHead';
import lib from './library.module.css';
import s from './reading.module.css';

/** year 는 다 읽은 책이면 다 읽은 해, 아니면 펼친 해. kind 는 처음 적은 갈래 */
export type Volume = Pick<Book, 'id' | 'status' | 'title'> & { year: string; kind?: string; href: string; when: string; cover: ReactNode };

type Props = { volumes: Volume[]; insights: Piece[][]; passages: Passage[]; intro: ReactNode; art: ReactNode };

/** 문장마다 힘주는 말 밑에 묻히는 물감. 차례대로 돌려 씁니다. */
const PAINT = ['var(--pencil-ochre)', 'var(--pencil-sage)', 'var(--pencil-blue)', 'var(--pencil-rose)'];
const WAYS: { id: GroupBy; label: string; all: string }[] = [
  { id: 'year', label: '연도별', all: '모든 해' },
  { id: 'kind', label: '갈래별', all: '모든 갈래' },
];
/** 구절을 책 옆에 나란히 둘 수 있는 첫 줄의 권수 */
const BESIDE = 2;

export default function AllBooks({ volumes, insights, passages, intro, art }: Props) {
  const [{ by, pick }, setView] = useState<{ by: GroupBy; pick: string }>({ by: 'year', pick: '' });
  const head = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const sync = () => {
      const q = new URLSearchParams(location.search);
      const by: GroupBy = q.has('kind') ? 'kind' : 'year';
      const pick = q.get(by) ?? '';
      setView({ by, pick: groupBooks(volumes, by).some((g) => g.name === pick) ? pick : '' });
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [volumes]);

  function choose(by: GroupBy, pick = '') {
    const url = new URL(location.href);
    for (const key of ['books', 'year', 'kind']) url.searchParams.delete(key);
    if (pick || by === 'kind') url.searchParams.set(by, pick);
    history.replaceState(history.state, '', url);
    setView({ by, pick });
  }

  const groups = groupBooks(volumes, by);
  const shown = groups.filter((g) => !pick || g.name === pick);
  const order = new Map(shown.flatMap((g) => g.list).map((v, i) => [v.id, i]));
  const way = WAYS.find((w) => w.id === by)!;
  return (
    <div className={s.all}>
      {/* 좁은 화면에서는 종이가 전체 폭이라 머리부터, 넓은 화면에서는 고르는 줄부터 비켜 줍니다. */}
      <IntroDrop push={() => (matchMedia('(max-width: 1023px)').matches ? [head.current, rest.current] : [rest.current])}>{intro}</IntroDrop>
      <div ref={head}>
        <ShelfHead what="Books" art={art} className={s.bookHead}>
          <p className={s.insights}>
            {insights.map((line, i) => (
              <Fragment key={i}>
                <span style={vars({ '--swash': PAINT[i % PAINT.length], '--turn': i })}>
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
                </span>{' '}
              </Fragment>
            ))}
          </p>
        </ShelfHead>
      </div>
      <div ref={rest}>
        <h2 className="sr-only">독서 기록</h2>
        <div className={s.shelfTop}>
          <div className={s.ways}>
            <div role="group" aria-label="책을 묶는 방법">
              {WAYS.map((w) => (
                <button type="button" key={w.id} aria-pressed={by === w.id} onClick={() => by !== w.id && choose(w.id)} data-ph="book_group" data-ph-by={w.id}>
                  {w.label}
                  <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                    <path d={underlinePath('way' + w.id)} pathLength={1} />
                  </svg>
                </button>
              ))}
            </div>
            <DoneKey />
          </div>
          {/* 하나만 골라 보는 눈금자. 해나 갈래마다 긴 눈금이 하나씩 있고, 고른 자리에는 색연필로 동그라미를 칩니다. */}
          <div key={by} role="group" aria-label={by === 'year' ? '연도' : '갈래'} className={s.ruler} data-by={by}>
            {['', ...groups.map((g) => g.name)].map((name) => (
              <button type="button" key={name} aria-pressed={pick === name} onClick={() => choose(by, name === pick ? '' : name)} {...(by === 'year' ? { 'data-ph': 'book_year', 'data-ph-year': name || 'all' } : { 'data-ph': 'book_kind', 'data-ph-kind': name || 'all' })}>
                {name || way.all}
                <svg viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true">
                  <path d={circlePath('year' + name)} pathLength={1} />
                </svg>
              </button>
            ))}
          </div>
          <svg className={s.board} viewBox="0 0 1000 6" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 3.4Q220 1.8 480 3.2T1000 2.6" />
          </svg>
        </div>
        <p className="sr-only" aria-live="polite">{order.size}권을 보고 있습니다.</p>

        <div key={by + pick}>
          {shown.map(({ name, note, list }, at) => (
            <section key={name} className={s.year}>
              <svg viewBox="0 0 1000 6" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 3.4Q220 1.8 480 3.2T1000 2.6" />
              </svg>
              <header data-by={by}>
                <h3>{name}</h3>
                <span>{list.length}권</span>
                {note && <small>{note}</small>}
              </header>
              <ul>
                {list.map((v) => (
                  <li key={v.id}>
                    <Link className={lib.item} href={v.href} aria-label={`${v.title}, ${statusLabel(v.status)}, ${v.when}`} data-ph="book_open" style={vars({ '--order': Math.min(order.get(v.id)!, 12) })}>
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
                {at === 0 && (
                  <li className={clsx(s.aside, list.length <= BESIDE && s.beside)}>
                    <Passages passages={passages} />
                  </li>
                )}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
