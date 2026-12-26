'use client';
/**
 * 서평 전체 보기에서 머리말을 꺼내 보는 끈. 끈을 당기면 책 읽던 작은 사람을 태운 쪽지가 화면 위에서 퉁 떨어집니다.
 * 땅에 닿는 순간 쪽지가 눌렸다 튀고, 먼지가 일고, 위에 앉은 사람이 한 번 붕 떴다가 앉습니다. 닫으면 쪽지가 위로 휙 올라갑니다.
 * 떨어지는 때와 닿는 때는 reading.module.css 의 --fall 한 곳에서 맞춥니다.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import SketchFrame from '@/components/sketch/SketchFrame';
import Sitter from '@/components/Sitter';
import { lockPage, openLayer, type Layer } from '@/lib/historyLayer';
import lib from './library.module.css';
import s from './reading.module.css';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const Dust = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 90 46" aria-hidden="true">
    <path d="M6 40Q-2 30 8 26Q10 14 22 18Q30 6 42 14Q54 10 56 22Q66 24 62 34Q60 42 48 41Z" />
    <path d="M70 26a5 5 0 1 1 .1 0M80 12a3 3 0 1 1 .1 0M60 6l5-4M76 38l8 1" />
  </svg>
);

export default function IntroDrop({ children }: { children: ReactNode }) {
  const [pulled, setPulled] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const cord = useRef<HTMLButtonElement>(null);
  const held = useRef<{ layer: Layer; unlock: () => void } | null>(null);
  const wait = useRef<number | undefined>(undefined);

  const hide = useCallback(() => {
    const d = dialog.current;
    if (!d?.open || d.dataset.out !== undefined) return;
    d.dataset.out = '';
    const done = () => {
      d.close();
      delete d.dataset.out;
      held.current?.unlock();
      held.current = null;
      cord.current?.focus({ preventScroll: true });
    };
    if (calm()) done();
    else wait.current = window.setTimeout(done, 340);
  }, []);
  const close = () => {
    held.current?.layer.close();
    hide();
  };
  const pull = () => {
    if (held.current) return;
    held.current = { layer: openLayer('shelf-intro', hide), unlock: lockPage('viewer-open') };
    setPulled(true);
    wait.current = window.setTimeout(
      () => {
        setPulled(false);
        dialog.current?.showModal();
      },
      calm() ? 0 : 230,
    );
  };
  useEffect(
    () => () => {
      window.clearTimeout(wait.current);
      held.current?.layer.dispose();
      held.current?.unlock();
      held.current = null;
    },
    [],
  );

  return (
    <>
      <button type="button" ref={cord} className={s.cord} data-pulled={pulled || undefined} onClick={pull} aria-haspopup="dialog" data-ph="shelf_intro">
        <span className={s.swing}>
          <svg viewBox="0 0 40 120" aria-hidden="true">
            <path d="M20 -40V0Q18.6 34 20.6 62L20 84" />
            <path className={s.ring} d="M20 84Q31 85 31 96Q30.6 107 20 107Q9 106.6 9 95.6Q9.6 84.6 20.6 84.2Z" />
            <path d="M16.4 82Q20 79.4 23.8 82.2" />
          </svg>
          <span>머리말 당겨 보기</span>
        </span>
      </button>
      <dialog
        ref={dialog}
        className={s.drop}
        aria-label="서평 소개"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => !(e.target as Element).closest('[data-note]') && close()}
      >
        <div className={s.stage}>
          <div className={s.fall} data-note="">
            <span className={s.rider}>
              <Sitter doing="read" />
            </span>
            <div className={s.note}>
              <SketchFrame seed="intro:drop" radius={18} fill className={lib.introFrame} />
              <div className={s.noteBody}>{children}</div>
              <button type="button" className={s.close} onClick={close} aria-label="머리말 닫기">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 5.4Q12 11 19 19M18.6 5Q12 12 5.4 18.8" />
                </svg>
              </button>
            </div>
          </div>
          <Dust className={s.dustLeft} />
          <Dust className={s.dustRight} />
          <svg className={s.floor} viewBox="0 0 800 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 8Q120 4 260 8T540 7T800 9" />
          </svg>
        </div>
      </dialog>
    </>
  );
}
