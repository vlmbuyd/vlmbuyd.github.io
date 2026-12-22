'use client';
/**
 * 글을 한 편씩 넘겨 보는 카드의 속. 추천(NextRead)과 시리즈(SeriesPeek)가 같은 모양과 움직임을 나눠 씁니다.
 * 넘겨 보기와 읽으러 가기를 나눕니다. 그림이나 양옆 화살표는 넘기기만 하고, 글로 옮겨 가는 것은 제목과 "이 글 읽기"뿐입니다.
 */
import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import SketchFrame from './sketch/SketchFrame';
import { vars } from '@/lib/css';
import type { NextItem } from '@/lib/related';
import s from './NextRead.module.css';

/** 옆으로 이만큼(px) 밀면 넘깁니다. */
const SWIPE = 36;

type Props = {
  items: NextItem[];
  at: number;
  /** 넘긴 방향. 처음 뜬 카드는 0 입니다. */
  dir: number;
  onFlip: (step: number) => void;
  onClose: () => void;
  lead: string;
  /** 넘겨 보는 것을 부르는 말. 화면 낭독에 씁니다. */
  noun: string;
  ph: string;
  /** 지금 읽고 있는 글의 주소. 이 글 차례에는 읽기 단추 대신 표시만 둡니다. */
  reading?: string;
  children?: ReactNode;
};

export default function ReadDeck({ items, at, dir, onFlip, onClose, lead, noun, ph, reading, children }: Props) {
  const swipe = useRef<number | undefined>(undefined);
  const item = items[at];
  const many = items.length > 1;
  const here = item.id === reading;
  const art = <Thumbnail art={item.art} logo={item.logo} shape="wide" draw />;
  const text = (
    <span className={s.text}>
      <span className={clsx(s.label, s.step)}>{item.label}</span>
      <span className={clsx(s.title, s.step)}>{item.title}</span>
      {item.description && <span className={clsx(s.desc, s.step)}>{item.description}</span>}
    </span>
  );

  return (
    <>
      {many && (
        <span className={s.behind} aria-hidden="true">
          <SketchFrame seed="next:behind" radius={18} fill />
        </span>
      )}
      <div
        className={s.sheet}
        data-flip={dir || undefined}
        style={vars({ '--dir': dir })}
        onPointerDown={(e) => {
          swipe.current = many && e.pointerType === 'touch' ? e.clientX : undefined;
        }}
        onPointerUp={(e) => {
          const moved = e.clientX - (swipe.current ?? e.clientX);
          swipe.current = undefined;
          if (Math.abs(moved) > SWIPE) onFlip(moved < 0 ? 1 : -1);
        }}
      >
        <SketchFrame seed="next:sheet" radius={18} fill className={s.frame} />
        <p className={clsx(s.lead, s.step)}>{lead}</p>
        {/* 넘길 때마다 새 글의 낙서와 제목이 처음부터 다시 나타나도록 글마다 새로 만듭니다. */}
        <div key={'art:' + item.id} className={clsx(s.art, 'is-in')} data-draw="" aria-hidden="true">
          {many || here ? (
            <span className={many ? s.flipArea : undefined} onClick={many ? () => onFlip(1) : undefined}>
              {art}
            </span>
          ) : (
            <Link href={`/posts/${item.id}`} tabIndex={-1} data-ph={ph} data-ph-post={item.id}>
              {art}
            </Link>
          )}
        </div>
        {many && (
          <div className={s.pager} role="group" aria-label={`${noun} 넘겨 보기`}>
            <button type="button" onClick={() => onFlip(-1)} aria-label={`이전 ${noun}`}>
              <SketchFrame seed="next:prev" radius={12} fill />
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
              </svg>
            </button>
            <span className={s.count} aria-hidden="true">
              <b>{at + 1}</b> / {items.length}
            </span>
            <button type="button" onClick={() => onFlip(1)} aria-label={`다음 ${noun}`}>
              <SketchFrame seed="next:next" radius={12} fill />
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
              </svg>
            </button>
          </div>
        )}
        {here ? (
          <div key={item.id} className={s.link}>
            {text}
            <span className={clsx(s.go, s.reading, s.step)}>지금 읽고 있는 글</span>
          </div>
        ) : (
          <Link key={item.id} href={`/posts/${item.id}`} className={s.link} data-ph={ph} data-ph-post={item.id}>
            {text}
            <span className={clsx(s.go, s.step)}>
              <SketchFrame seed="next:go" radius={12} fill />
              <span>이 글 읽기</span>
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
              </svg>
            </span>
          </Link>
        )}
        {children}
        <button type="button" className={s.close} onClick={onClose} aria-label={`${noun} 닫기`}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5.4C8.4 8.4 11.8 11.6 15.2 14.8M14.8 5C11.6 8.2 8.4 11.4 5.2 15" />
          </svg>
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {many ? `${items.length}편 가운데 ${at + 1}번째, ${item.title}` : ''}
      </span>
    </>
  );
}
