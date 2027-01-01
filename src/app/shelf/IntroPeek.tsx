'use client';
/**
 * 감상평과 생각들의 머리말을 꺼내 보는 단추와, 그 아래로 펼쳐지는 종이.
 * - ticket: 관람권. 누르면 반쪽이 뜯기고, 문단마다 한 장씩 이어진 관람권이 왼쪽에서 드르륵 뽑혀 나옵니다. (감상평)
 * - letter: 접어 둔 쪽지. 누르면 접힌 자리를 따라 한 칸씩 펴집니다. (생각들)
 * 글로 안내하지 않습니다. 눌러 보기 전에는 그림이 이따금 살짝 들썩이고, 곁에 그림을 가리키는 화살표가 그려집니다.
 * 서평의 끈(IntroDrop)과 함께, 칸마다 꺼내는 방법이 다릅니다. 창을 띄우지 않고 아래 내용을 밀어 내리며, 다시 누르거나 Esc 를 누르면 접힙니다.
 */
import { Children, useEffect, useId, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import Nudge from './Nudge';
import ShelfHead from './ShelfHead';
import s from './head.module.css';

const LOOK = {
  ticket: {
    open: '머리말 뜯어 보기',
    shut: '머리말 도로 붙이기',
    icon: (
      <svg className={s.ticketIcon} viewBox="0 0 64 34" aria-hidden="true">
        <path d="M3 5Q20 3.6 41 4.6L41 29.6Q20 30.4 3 29.4L3 22Q8 21.6 8 17.2Q8 12.6 3 12.2ZM11 12Q20 11.2 32 12M11 18Q18 17.4 27 18" />
        <g className={s.stub}>
          <path d="M41 4.6Q52 4 61 5L61 12.2Q56 12.8 56 17.2Q56 21.6 61 22L61 29.4Q52 30.2 41 29.6" />
          <path className={s.dashes} d="M41 5V30" />
        </g>
      </svg>
    ),
  },
  letter: {
    open: '접어 둔 머리말 펴 보기',
    shut: '머리말 도로 접기',
    icon: (
      <svg className={s.letterIcon} viewBox="0 0 44 36" aria-hidden="true">
        <path d="M5 12Q22 10.800 39 12L38.600 32Q22 33 5.400 32Z" />
        <path d="M11 20Q20 19.200 32 20M11 26Q18 25.400 26 26" />
        <path className={s.flap} d="M5 12Q22 10.800 39 12L35 22Q22 23 9 22Z" />
      </svg>
    ),
  },
};

type Props = { kind: keyof typeof LOOK; label: string; what: string; lead: ReactNode; art: ReactNode; children: ReactNode };

export default function IntroPeek({ kind, label, what, lead, art, children }: Props) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const id = useId();
  const look = LOOK[kind];
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <>
      <ShelfHead what={what} art={art}>
        {lead}
        <button
          type="button"
          className={s.peek}
          data-open={open || undefined}
          data-new={!used || undefined}
          aria-label={open ? look.shut : look.open}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
            setUsed(true);
          }}
          data-ph="shelf_intro"
          data-ph-shelf={kind === 'ticket' ? 'reviews' : 'diary'}
        >
          {look.icon}
          {!used && <Nudge to="left" className={s.point} />}
        </button>
      </ShelfHead>
      <div id={id} className={clsx(s.sheet, s[kind])} data-open={open || undefined} role="region" aria-label={label} inert={!open}>
        <div className={s.clip}>
          <div className={s.paper}>
            {Children.map(children, (part, i) => (
              <div className={s.leaf} style={vars({ '--i': i })}>
                <div className={s.leafIn}>
                  {kind === 'ticket' && <small>No. {String(i + 1).padStart(2, '0')}</small>}
                  {part}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
