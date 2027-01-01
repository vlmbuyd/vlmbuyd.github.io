'use client';
/**
 * 서평에서 색연필로 칠해 둔 구절({{ }})을 순서를 섞어 한 구절씩 보여 줍니다.
 * - 한 카드에 칠한 구절은 문단이 떨어져 있어도 한 번에 보여 줍니다.
 * - 가만히 두면 저절로 다음 구절로 넘어가고, 손을 올리거나 초점을 두면 멈춥니다. 움직임을 줄인 화면에서는 누를 때만 바뀝니다.
 * - 구절마다 길이가 달라도 아래 책장이 밀리지 않게, 모든 구절을 같은 자리에 겹쳐 가장 긴 구절만큼 자리를 잡습니다.
 * - 칠한 구절이 아직 없으면 방문한 사람에게는 아무것도 보이지 않고, 글쓴이에게만 칠하는 방법을 알려 줍니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import { useEffect, useState, type ClipboardEvent } from 'react';
import { useOwner } from '@/app/maps/github';
import HandMark from '@/components/HandMark';
import { lineBreaks } from '@/components/Lines';
import { vars } from '@/lib/css';
import s from './reading.module.css';

export type Passage = { text: string; title: string; author?: string; href: string; page?: string };

const STAY = 11000;

/** '하다.' 같은 짧은 끝말만 다음 줄로 떨어지지 않게 앞말에 붙입니다. 줄마다 긋는 칠에는 text-wrap 이 듣지 않습니다. */
const tied = (text: string) => text.replace(/ (?=\S{1,4}$)/gm, '\u00a0');

/** 이 자리의 굵은 글꼴과 칠은 보여 주기 위한 것이라, 복사하면 문장만 가져가게 합니다. */
function copyPlain(e: ClipboardEvent) {
  const text = getSelection()?.toString();
  if (!text) return;
  e.preventDefault();
  e.clipboardData.setData('text/plain', text.replaceAll('\u00a0', ' '));
}

const Pencil = () => (
  <svg viewBox="0 0 34 30" aria-hidden="true">
    <path className={s.scribble} pathLength={1} d="M2 27Q9 23 13 26T23 25T32 26" />
    <g className={s.crayon}>
      <path className={s.crayonBody} d="M9 22L11 15L24 2Q28 2 29 6L16 20Z" />
      <path d="M9 22L11 15L24 2Q28 2 29 6L16 20ZM11 15Q15 16 16 20M21 5Q25 5.6 26 9" />
    </g>
  </svg>
);

export default function Passages({ passages }: { passages: Passage[] }) {
  const owner = useOwner();
  // 서버가 그린 화면과 어긋나지 않게, 처음에는 적힌 차례로 두고 화면에 펼쳐진 뒤에 한 번 섞습니다.
  const [order, setOrder] = useState(() => passages.map((_, i) => i));
  useEffect(() => {
    const deck = passages.map((_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[k]] = [deck[k], deck[i]];
    }
    setOrder(deck);
  }, [passages]);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const many = passages.length > 1;

  useEffect(() => {
    if (!many || held || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => !document.hidden && setAt((i) => (i + 1) % order.length), STAY);
    return () => clearTimeout(id);
  }, [at, held, many, order.length]);

  if (!passages.length) {
    if (owner.status !== 'owner') return null;
    return (
      <p className={s.noPassage}>
        <Pencil />
        서평을 고칠 때 마음에 드는 구절을 고르고 색연필로 칠하면, 이 자리에 한 구절씩 나옵니다. 이 안내는 나에게만 보입니다.
      </p>
    );
  }
  const now = order[at];
  return (
    <section className={s.passages} aria-label="마음에 드는 구절" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className={s.deck}>
        {passages.map((p, i) => (
          <figure key={i === now ? `${i}-now` : i} className={clsx(s.passage, i === now && s.now)} inert={i !== now} aria-hidden={i !== now}>
            <blockquote onCopy={copyPlain}>
              {/* 떨어져 있던 문단은 조금 띄우고, 앞 문단을 그은 다음에 이어 긋습니다. */}
              {tied(p.text).split('\n\n').map((part, n) => (
                <span key={n} className={s.stanza} style={vars({ '--n': n })}>
                  {i === now ? <HandMark kind="shade" seed={part}>{lineBreaks(part)}</HandMark> : lineBreaks(part)}
                </span>
              ))}
            </blockquote>
            <figcaption>
              <Link href={p.href} data-ph="book_passage">
                {[p.title, p.author, p.page && `${p.page}쪽`].filter(Boolean).join(', ')} <span aria-hidden="true">↗</span>
              </Link>
            </figcaption>
          </figure>
        ))}
      </div>
      {many && (
        <button type="button" className={s.another} onClick={() => setAt((i) => (i + 1) % order.length)}>
          <Pencil />
          다른 구절
        </button>
      )}
    </section>
  );
}
