'use client';
/**
 * 소개 페이지의 표지. 목도리 두른 작은 사람이 노트북을 두드리다 졸고, 기지개를 켜고, 양반다리로 고쳐 앉고, 고양이는 큰 글자에 올라가 놀거나 나비를 쫓습니다(puppet/cover.ts).
 * 마우스를 움직이면 하던 일을 멈추고 눈이 먼저, 고개가 뒤따라 그쪽을 봅니다.
 * '이야기 보러 가기'를 누르면 가방을 싸서 달려 나가고, 고양이가 뒤따르고, 글자가 쓸려 나간 뒤 빈 종이 위에서 바로 이야기(Story)가 시작됩니다.
 * 누르는 순간 단추와 인사말이 먼저 사라지고, 다 떠나기 전까지는 다시 눌러도 아무 일도 일어나지 않습니다. WebGL 이 없거나 움직임 줄이기 설정이면 멈춘 그림이 보이고 단추는 여느 링크처럼 움직입니다.
 */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import SketchFrame from '@/components/sketch/SketchFrame';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import { Cover as Show, coverBox } from './puppet/cover';
import { toTop } from './OneScroll';
import { readLetters } from './puppet/letters';
import { play } from './puppet/run';
import { DUSK, type Kit, type Tint } from './puppet/painter';
import { sheetUrl, versionOf } from './puppet/sheets';
import ink from './puppet/atlas.json';
import props from '@/components/room/atlas.json';
import s from './about.module.css';

/** 표지가 이야기에 보내는 신호 */
export const LEAVING = 'about:leaving';
export const TAKE = 'about:take';
/** 이야기를 닫고 표지로 돌아올 때 */
export const BACK = 'about:back';
/** 첫 화면과 함께 쓰는 소품(종이비행기를 접는 손, 비눗물 통, 사진기)이 든 조각 그림 */
const KIT: Kit = { atlas: { ...ink, ...props } as unknown as Kit['atlas'], sheets: [sheetUrl('people'), `/home/room-props.webp?v=${versionOf(props)}`] };
type Phase = 'here' | 'packing' | 'swept';

export default function Cover({ style, paper, label, note, children }: { style: CSSProperties; paper: ReactNode; label: ReactNode; note: ReactNode; children: ReactNode }) {
  const cover = useRef<HTMLElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = useRef<Show | null>(null);
  const [live, setLive] = useState(false);
  const [phase, setPhase] = useState<Phase>('here');

  useEffect(() => {
    const [el, box, cv] = [cover.current, spot.current, canvas.current];
    if (!el || !box || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    /** 고양이가 올라설 자리를 글자의 모양에서 읽습니다. */
    const measure = () => {
      const p = word.current;
      if (!p?.isConnected || !show.current) return;
      const c = document.createElement('canvas').getContext('2d')!;
      const style = getComputedStyle(p);
      const size = parseFloat(style.fontSize);
      c.font = `400 ${size}px ${style.fontFamily}`;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: low } = c.measureText('a');
      for (const span of p.children) (span as HTMLElement).style.transform = ''; // 흔들리던 글자는 제자리에서 잽니다
      const [a, b] = [box.getBoundingClientRect(), el.getBoundingClientRect()];
      const place = coverBox(a.left - b.left, a.top - b.top, a.width);
      const glyphs = [...p.children].map((span) => {
        const r = span.getBoundingClientRect();
        return { ch: span.textContent!, left: r.left - b.left, base: r.top - b.top + (r.height - up - low) / 2 + up, size };
      });
      show.current.place(readLetters(glyphs, style.fontFamily, place, style.color.match(/[\d.]+/g)!.slice(0, 3).map((v) => +v / 255) as unknown as Tint), -place.x / place.k, (b.width - place.x) / place.k);
    };
    const fresh = () => {
      show.current = new Show({
        // 고양이가 낀 글자는 밑동을 축으로 고양이와 함께 뒤뚱거립니다.
        sway: (n, deg, at, dx, dy) => {
          const span = word.current?.children[n] as HTMLElement | undefined;
          if (!span) return;
          const { x, y, k } = frame();
          span.style.transformOrigin = `${at[0] * k + x - span.offsetLeft - word.current!.offsetLeft}px ${at[1] * k + y - span.offsetTop - word.current!.offsetTop}px`;
          span.style.transform = deg || dx || dy ? `translate(${(dx * k).toFixed(2)}px, ${(dy * k).toFixed(2)}px) rotate(${deg.toFixed(3)}deg)` : '';
        },
        sweep: () => setPhase('swept'),
        gone: () => window.dispatchEvent(new CustomEvent(TAKE)),
        // 고양이가 디딘 글자는 살짝 눌렸다 돌아옵니다.
        touch: (n, force) => {
          const at = (y: number, deg: number) => ({ transform: `translateY(${y * force}em) rotate(${deg * force}deg)` });
          word.current?.children[n]?.animate([at(0, 0), at(0.012, 0.7), at(-0.004, -0.4), at(0.002, 0.15), at(0, 0)], { duration: 620, easing: 'ease-out', composite: 'add' });
        },
      });
      measure();
    };
    const frame = () => {
      const [a, b] = [box.getBoundingClientRect(), cv.getBoundingClientRect()];
      return coverBox(a.left - b.left, a.top - b.top, a.width);
    };
    fresh();
    // /about/?act=stuck 처럼 열면 그 장면부터 봅니다. 개발할 때 씁니다.
    const act = new URLSearchParams(location.search).get('act');
    if (act) show.current?.cue(act);
    const ro = new ResizeObserver(measure);
    document.fonts.ready.then(() => word.current && ro.observe(el));
    const { stop } = play({ canvas: cv, frame, show: () => (document.querySelector('[data-settling]') || 'story' in document.documentElement.dataset ? null : show.current), ready: () => setLive(true), lost: () => setLive(false), paper: DUSK, kit: KIT });

    const back = () => {
      if (show.current?.leaving) fresh();
      setPhase('here');
    };
    window.addEventListener(BACK, back);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = box.getBoundingClientRect();
      const k = r.width / 1080;
      const [dx, dy] = [e.clientX - (r.left + 392 * k), e.clientY - (r.top + 278 * k)];
      const far = Math.hypot(dx, dy) || 1;
      show.current?.gaze(Math.max(-19, Math.min(9, (Math.atan2(dy, Math.abs(dx) + 120) * 180) / Math.PI * 0.42 - 3)), dx / far, dy / far);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      stop();
      delete document.documentElement.dataset.focus;
      ro.disconnect();
      window.removeEventListener(BACK, back);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  const start = (e: MouseEvent) => {
    if (phase !== 'here') {
      e.preventDefault(); // 떠나는 동안에는 연출을 끝까지 보여 줍니다
      return;
    }
    track('about_story_start', { how: 'button' });
    if (!live || !show.current || !cover.current) return;
    e.preventDefault();
    const [a, b] = [spot.current!.getBoundingClientRect(), cover.current.getBoundingClientRect()];
    const { x, k } = coverBox(a.left - b.left, 0, a.width);
    window.dispatchEvent(new CustomEvent(LEAVING));
    document.documentElement.dataset.focus = ''; // 머리말과 떠다니는 것들이 모두 물러나고 이 화면만 남습니다
    toTop();
    setPhase('packing');
    show.current.leave((b.width - x) / k);
  };

  return (
    <header ref={cover} className={s.cover} style={style} data-cover="" data-leaving={phase !== 'here' || undefined} data-swept={phase === 'swept' || undefined}>
      {paper}
      <p ref={word} className={s.word} aria-hidden="true">
        {[...'about'].map((ch, i) => (
          <span key={i} style={vars({ '--i': i })}>
            {ch}
          </span>
        ))}
      </p>
      <div className={clsx('wrap', s.stage)}>
        <div className={s.hello}>
          {children}
          <a href="#story" className={s.start} onClick={start}>
            <SketchFrame seed="about:start" radius={16} fill className={s.startFrame} />
            <svg className={s.startHatch} viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength={1} d="M7 38L24 11L25 41L46 9L46 42L68 9L68 42L90 8L91 42L113 9L113 41L135 8L136 42L157 9L158 41L178 10L178 40L193 14" />
            </svg>
            {label}
            <svg className={s.startArrow} viewBox="0 0 40 24" aria-hidden="true">
              <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
            </svg>
          </a>
          <p className={s.music}>
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d="M10 21.500a3.500 3 0 1 1-1.500-2.500V6l13-2.500v14.500a3.500 3 0 1 1-1.500-2.500M8.500 10l13-2.500" />
            </svg>
            {note}
          </p>
        </div>
        <div ref={spot} className={s.ink} data-live={live || undefined}>
          <img src="/about/still-cover.webp" data-img="done" width={1170} height={920} fetchPriority="high" decoding="sync" alt="노란 목도리를 두르고 무릎을 세워 앉아 사과 로고가 빛나는 검은 노트북을 보는 사람과, 곁에 앉은 검은 고양이를 붓으로 그린 그림" />
        </div>
      </div>
      <canvas ref={canvas} className={s.players} aria-hidden="true" />
    </header>
  );
}
