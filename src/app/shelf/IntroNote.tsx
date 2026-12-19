/**
 * 서재 탭 맨 위의 머리말. 아래 책장, 기록 묶음과 섞이지 않게 연필로 가볍게 두른 쪽지에 담습니다.
 * 인용 상자처럼 무겁지 않게, 테두리는 연필선 하나와 옅은 칠, 왼쪽 위에 손글씨 이름표만 둡니다.
 * art 를 주면 쪽지 오른쪽 빈자리에 그 탭의 그림을 하나 곁들입니다. 좁은 화면에서는 쪽지 위 오른쪽에 작게 걸칩니다.
 */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import SketchFrame from '@/components/sketch/SketchFrame';
import s from './library.module.css';

type Props = { label: string; seed: string; children: ReactNode; art?: ReactNode };

export default function IntroNote({ label, seed, children, art }: Props) {
  const note = (
    <aside className={s.recordsIntro} aria-label={label}>
      <SketchFrame seed={`intro:${seed}`} radius={18} fill className={s.introFrame} />
      <span className={clsx(s.introLabel, 'hand')} aria-hidden="true">{label}</span>
      <div className={s.introBody}>{children}</div>
    </aside>
  );
  if (!art) return note;
  return (
    <div className={s.introRow}>
      {note}
      <div className={clsx(s.introArt, 'dance-on-hover')} data-draw="" data-reveal="" aria-hidden="true">
        {art}
      </div>
    </div>
  );
}
