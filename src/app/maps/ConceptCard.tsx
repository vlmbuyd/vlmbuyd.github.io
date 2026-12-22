'use client';
/**
 * 지도에서 고른 카드를 그 자리에서 펼친 모습입니다.
 *
 * 지도에는 키워드와 짧은 설명만 두고, 카드를 누르면 정리한 내용이 여기에 펼쳐집니다.
 * "노트에서 자세히 보기"를 누르거나 펼친 카드를 두 번 누르면, 그 내용을 적은 노트의 소제목으로 들어갑니다.
 */
import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import type { Concept } from './concepts';
import s from './ConceptCard.module.css';

type Step = { id: string; title: string };
type Props = {
  concept: Concept;
  /** 화면 속 지도 카드의 가운데와 크기. 펼친 카드는 여기에서 자라납니다. */
  at: { x: number; y: number; width: number; height: number };
  near: Step[];
  prev?: Step;
  next?: Step;
  place: string;
  onShow: (id: string) => void;
  onOpenNote: () => void;
  onClose: () => void;
};

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className={s.icon}>
    <path d={back ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'} />
  </svg>
);

export default function ConceptCard({ concept, at, near, prev, next, place, onShow, onOpenNote, onClose }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const born = useRef(0);
  const pressed = useRef(false);
  // 선으로 이어진 개념이 이전과 다음뿐이면 아래 단추와 겹치니 적지 않습니다.
  const links = near.every((n) => n.id === prev?.id || n.id === next?.id) ? [] : near;

  // 누른 카드의 크기에서 시작해 부드럽게 커집니다. 처음 한 번만 움직입니다.
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    born.current = performance.now();
    el.focus({ preventScroll: true });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = Math.max(0.3, Math.min(0.9, at.width / el.offsetWidth));
    el.animate(
      [
        { transform: `translate(-50%, -50%) scale(${from})`, opacity: 0 },
        { opacity: 1, offset: 0.45 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      ],
      { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={card}
      className={s.card}
      role="dialog"
      aria-label={concept.title}
      tabIndex={-1}
      style={{ left: at.x, top: at.y }}
      onPointerDownCapture={() => (pressed.current = true)}
      onClickCapture={(e) => {
        // 지도 카드를 두 번 누르면 두 번째는 막 펼쳐진 이 카드에 닿습니다. 어디에 닿았든 노트를 엽니다.
        // 손가락을 뗀 자리에 뒤늦게 오는 첫 번째 누름(이 카드 위에서 누른 적이 없는 것)은 버립니다.
        if (!e.detail || performance.now() - born.current > 450) return;
        e.preventDefault();
        e.stopPropagation();
        if (pressed.current && concept.note) onOpenNote();
      }}
      onDoubleClick={(e) => {
        if (concept.note && !(e.target as HTMLElement).closest('a, button, pre')) onOpenNote();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        } else if (e.key === 'ArrowRight' && next) onShow(next.id);
        else if (e.key === 'ArrowLeft' && prev) onShow(prev.id);
      }}
    >
      <div className={s.head}>
        <h2>{concept.title}</h2>
        <button type="button" className={s.close} onClick={onClose} aria-label="카드 접기">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={s.icon}>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className={s.body}>
        <div className="prose" dangerouslySetInnerHTML={{ __html: concept.html }} />
        {links.length > 0 && (
          <div className={s.near}>
            <span>이어진 개념</span>
            {links.map((n) => (
              <button type="button" key={n.id} onClick={() => onShow(n.id)}>
                {n.title}
              </button>
            ))}
          </div>
        )}
      </div>
      {concept.note && (
        <Link
          href={concept.note.href}
          className={s.note}
          title="카드를 두 번 눌러도 열려요"
          data-ph="concept_note"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault();
            onOpenNote();
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className={s.icon}>
            <path d="M6 3h9l4 4v14H6zM14.5 3v4.5H19M9 12h7M9 16h5" />
          </svg>
          <span>
            <strong>노트에서 자세히 보기</strong>
            <small>{concept.note.label}</small>
          </span>
          <Arrow />
        </Link>
      )}
      <div className={s.steps}>
        <button type="button" disabled={!prev} onClick={() => prev && onShow(prev.id)} aria-label={prev ? `이전 개념: ${prev.title}` : '이전 개념 없음'}>
          <Arrow back />
          <span>{prev?.title}</span>
        </button>
        <span className={s.place}>{place}</span>
        <button type="button" disabled={!next} onClick={() => next && onShow(next.id)} aria-label={next ? `다음 개념: ${next.title}` : '다음 개념 없음'}>
          <span>{next?.title}</span>
          <Arrow />
        </button>
      </div>
    </div>
  );
}
