'use client';
/**
 * 글을 읽다 보면 가끔 생기는 작은 재미.
 * - 손님: 글 안(data-visitors 표시가 있는 페이지)에서만, 정해지지 않은 때에 본문 옆 빈 여백 어딘가로 오브제 하나가 쓱 나타나
 *   둥실 떠오르다 쓱 사라집니다. 한 글에서 COSMOS.visitor.max 번까지만 나오고, 여백이 모자라면 나오지 않습니다.
 * - 별똥별: 어느 페이지에서나 아주 가끔 한 번 지나갑니다. 본문 옆 여백이 넉넉하면 여백 쪽으로, 아니면 화면 맨 위쪽으로만 은은하게 지나가
 *   글 읽기를 가리지 않습니다.
 * 탭이 가려져 있거나 움직임 줄이기 설정이면 아무것도 나오지 않습니다. 화면 읽기 도구에는 보이지 않습니다.
 */
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import Doodle from './Doodle';
import { COSMOS } from '@ds/tokens';
import s from './SkyVisitors.module.css';

const V = COSMOS.visitor;
const W = COSMOS.wander;
const between = (min: number, max: number) => min + Math.random() * (max - min);

/** 본문 칸 양옆의 빈 여백 너비 */
function room() {
  const col = document.querySelector('main .wrap') ?? document.querySelector('main');
  const r = col?.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  if (!r) return { left: 0, right: 0, vw };
  return { left: Math.max(0, r.left), right: Math.max(0, vw - r.right), vw };
}
const quiet = () => document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Guest = { name: string; tint: string; x: number; y: number; key: number };

export default function SkyVisitors() {
  const path = usePathname();
  const [guest, setGuest] = useState<Guest | null>(null);
  const guestEl = useRef<HTMLSpanElement>(null);
  const meteorEl = useRef<HTMLSpanElement>(null);

  // 별똥별
  const flyMeteor = useCallback(() => {
    const el = meteorEl.current;
    if (!el || quiet()) return;
    const { left, right, vw } = room();
    const vh = window.innerHeight;
    const angle = between(18, 32);
    const rad = (angle * Math.PI) / 180;
    const travel = W.travel * between(0.8, 1.2);
    let x: number;
    let y: number;
    let glow = 0.85;
    if (Math.max(left, right) >= W.minRoom) {
      // 넉넉한 여백 쪽에서 바깥으로 비스듬히 빠져나갑니다.
      const side = left >= right ? 'left' : 'right';
      x = side === 'left' ? left * between(0.7, 1) : vw - right * between(0.05, 0.3) + travel * 0.4;
      y = vh * between(0.1, 0.45);
    } else {
      // 여백이 없으면 화면 맨 위쪽으로만, 더 옅게 지나갑니다.
      x = vw * between(0.55, 1);
      y = vh * between(0.04, 0.14);
      glow = 0.5;
    }
    const len = W.len * between(0.8, 1.25);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = `${len}px`;
    const dx = -Math.cos(rad) * travel;
    const dy = Math.sin(rad) * travel;
    el.animate(
      [
        { transform: `translate(0, 0) rotate(${-angle}deg) scaleX(0.4)`, opacity: 0 },
        { transform: `translate(${dx * 0.25}px, ${dy * 0.25}px) rotate(${-angle}deg) scaleX(1)`, opacity: glow, offset: 0.25 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${-angle}deg) scaleX(0.6)`, opacity: 0 },
      ],
      { duration: W.dur * between(0.85, 1.2), easing: 'cubic-bezier(.2,.6,.35,1)' },
    );
  }, []);

  useEffect(() => {
    let t: number;
    const next = (first: boolean) => {
      t = window.setTimeout(
        () => {
          flyMeteor();
          next(false);
        },
        (first ? between(W.firstMin, W.firstMax) : between(W.gapMin, W.gapMax)) * 1000,
      );
    };
    next(true);
    return () => window.clearTimeout(t);
  }, [flyMeteor]);

  // 손님: 글이 바뀔 때마다 새로 셉니다.
  useEffect(() => {
    setGuest(null);
    let t: number;
    let count = 0;
    const invite = () => {
      const mark = document.querySelector<HTMLElement>('[data-visitors]');
      if (!mark) return;
      const pool = (mark.dataset.visitors ?? '').split(' ').filter(Boolean);
      const { left, right, vw } = room();
      if (!pool.length || quiet() || Math.max(left, right) < V.minRoom) return;
      // 오른쪽에는 목차 막대가 있어 왼쪽 여백을 먼저 씁니다.
      const side = left >= V.minRoom ? 'left' : 'right';
      const span = side === 'left' ? left : right;
      const center = side === 'left' ? span / 2 : vw - span / 2;
      const x = Math.max(8, center - V.width / 2 + between(-span * 0.15, span * 0.15));
      const y = window.innerHeight * between(0.22, 0.66);
      const [name, tint] = pool[Math.floor(Math.random() * pool.length)].split(':');
      setGuest({ name, tint, x, y, key: Date.now() });
      count++;
    };
    const next = (first: boolean) => {
      if (count >= V.max) return;
      t = window.setTimeout(
        () => {
          invite();
          next(false);
        },
        (first ? between(V.firstMin, V.firstMax) : between(V.gapMin, V.gapMax)) * 1000,
      );
    };
    next(true);
    return () => window.clearTimeout(t);
  }, [path]);

  useEffect(() => {
    const el = guestEl.current;
    if (!guest || !el) return;
    const tilt = between(5, 10) * (Math.random() < 0.5 ? -1 : 1);
    const drift = between(-18, 18);
    const anim = el.animate(
      [
        { transform: `translate(0, 26px) rotate(${-tilt}deg)`, opacity: 0 },
        { opacity: 0.8, offset: 0.18 },
        { opacity: 0.8, offset: 0.78 },
        { transform: `translate(${drift}px, -46px) rotate(${tilt}deg)`, opacity: 0 },
      ],
      { duration: V.dur, easing: 'ease-in-out', fill: 'forwards' },
    );
    anim.onfinish = () => setGuest(null);
    return () => anim.cancel();
  }, [guest]);

  return (
    <div className={s.layer} aria-hidden="true">
      <span ref={meteorEl} className={s.meteor} />
      {guest && (
        <span key={guest.key} ref={guestEl} className={s.guest} style={{ left: guest.x, top: guest.y, width: V.width }}>
          <Doodle name={guest.name} ink="var(--graphite)" paper="var(--paper-raised)" tint={`var(--pencil-${guest.tint})`} accent="var(--accent)" />
        </span>
      )}
    </div>
  );
}
