'use client';
/**
 * 서평에서 색연필로 칠해 둔 구절({{ }})을 낫표(「 」) 안에 하나씩 보여 줍니다. 한 해의 책이 아니라 책장 전체에서 꺼낸 말이라, 해를 고르는 줄보다 위에 둡니다.
 * - 연필로 그은 큰 낫표가 구절, 출처, 넘기는 화살표를 함께 감싸, 화살표가 이 구절을 넘기는 것임을 한눈에 알게 합니다.
 * - 들를 때마다 다른 구절로 시작합니다. 첫 화면에 책도 함께 보이도록 짧은 구절부터 섞어 내고, 긴 구절은 뒤에서 만납니다.
 *   넘길 때는 화살표로 앞뒤 구절을 오갑니다.
 *   저절로 넘기지 않습니다. 읽는 빠르기가 저마다 다르기 때문입니다.
 * - 자리는 지금 구절만큼만 차지하고, 넘길 때는 그 높이까지 부드럽게 늘고 줄어듭니다.
 * - 한 카드에 칠한 구절은 문단이 떨어져 있어도 한 번에 보여 줍니다.
 * - 칠한 구절이 아직 없으면 방문한 사람에게는 아무것도 보이지 않고, 글쓴이에게만 칠하는 방법을 알려 줍니다.
 */
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent } from 'react';
import { useOwner } from '@/app/maps/github';
import HandMark from '@/components/HandMark';
import { lineBreaks } from '@/components/Lines';
import { vars } from '@/lib/css';
import s from './reading.module.css';

export type Passage = { text: string; title: string; author?: string; href: string; page?: string };

/** '하다.' 같은 짧은 끝말만 다음 줄로 떨어지지 않게 앞말에 붙입니다. 줄마다 긋는 칠에는 text-wrap 이 듣지 않습니다. */
const tied = (text: string) => text.replace(/ (?=\S{1,4}$)/gm, '\u00a0');

/** 넓은 화면에서 차지할 줄 수. 한 줄에 마흔여섯 자쯤 들어갑니다. */
const lines = (text: string) => text.split(/\n+/).reduce((n, line) => n + Math.ceil(line.length / 46), 0);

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
    const brief = (i: number) => lines(passages[i].text) <= 3;
    setOrder([...deck.filter(brief), ...deck.filter((i) => !brief(i))]);
  }, [passages]);
  /** 지금 자리와 넘긴 방향(1 다음, -1 이전, 0 아직 넘기지 않음) */
  const [{ at, way }, setTurn] = useState({ at: 0, way: 0 });
  const many = passages.length > 1;
  const deck = useRef<HTMLDivElement>(null);
  const tall = useRef(0);
  useLayoutEffect(() => {
    const el = deck.current;
    if (!el) return;
    const [from, to] = [tall.current, el.offsetHeight];
    tall.current = to;
    if (!way || from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const run = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    return () => run.cancel();
  }, [at, way, order]);

  if (!passages.length) {
    if (owner.status !== 'owner') return null;
    return (
      <p className={s.noPassage}>
        <Pencil />
        서평을 고칠 때 마음에 드는 구절을 고르고 색연필로 칠하면, 이 자리에 한 구절씩 나옵니다. 이 안내는 나에게만 보입니다.
      </p>
    );
  }
  const turn = (way: 1 | -1) => setTurn((t) => ({ at: (t.at + way + order.length) % order.length, way }));
  const p = passages[order[at]];
  return (
    <section className={s.passages} aria-label="마음에 드는 구절">
      <svg className={s.opening} viewBox="0 0 46 60" aria-hidden="true">
        <path d="M44 3.2Q24 1.8 4 3.4Q2.4 28 3.8 57" />
      </svg>
      <svg className={s.closing} viewBox="0 0 46 60" aria-hidden="true">
        <path d="M42.2 3Q43.8 30 42.4 56.4Q22 58.2 2 56.8" />
      </svg>
      <div className={s.deck} ref={deck} aria-live="polite">
        <figure key={p.href + p.text} className={s.passage} style={vars({ '--way': way })}>
          <blockquote onCopy={copyPlain}>
            {/* 떨어져 있던 문단은 조금 띄우고, 앞 문단을 그은 다음에 이어 긋습니다. */}
            {tied(p.text).split('\n\n').map((part, n) => (
              <span key={n} className={s.stanza} style={vars({ '--n': n })}>
                <HandMark kind="shade" seed={part}>{lineBreaks(part)}</HandMark>
              </span>
            ))}
          </blockquote>
          <figcaption>
            <Link href={p.href} data-ph="book_passage">
              {[p.title, p.author, p.page && `${p.page}쪽`].filter(Boolean).join(', ')} <span aria-hidden="true">↗</span>
            </Link>
          </figcaption>
        </figure>
      </div>
      {many && (
        <div className={s.turns}>
          <button type="button" aria-label="이전 구절" onClick={() => turn(-1)} data-ph="book_passage_turn">
            <svg viewBox="0 0 40 20" aria-hidden="true">
              <path d="M12 2 2 10l11 8M3 10q18-1 34 0" />
            </svg>
          </button>
          <span>{at + 1} / {order.length}</span>
          <button type="button" aria-label="다음 구절" onClick={() => turn(1)} data-ph="book_passage_turn">
            <svg viewBox="0 0 40 20" aria-hidden="true">
              <path d="M27 2 38 10 27 18M37 10q-16 1-34 0" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
