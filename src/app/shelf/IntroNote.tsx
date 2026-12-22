/**
 * 서재 탭 맨 위의 머리말. 아래 책장, 기록 묶음과 섞이지 않게 연필로 가볍게 두른 쪽지에 담습니다.
 * 인용 상자처럼 무겁지 않게, 테두리는 연필선 하나와 옅은 칠만 둡니다. 이름(label)은 화면 읽기 프로그램에만 알립니다.
 * art 를 주면 쪽지 오른쪽에 그 탭의 그림을 곁들입니다. 넓은 화면에서는 쪽지 오른쪽 변을 살짝 터 두고,
 * 그 틈에서 연필 줄 하나가 빠져나와 그림의 발밑까지 이어집니다. 좁은 화면에서는 닫힌 쪽지 위 오른쪽에 그림만 작게 걸칩니다.
 * scene 은 누를 수 있는 그림(감상평의 영화 보는 사람)입니다. 쪽지 아랫변 높이에 앉히고 줄도 그 바닥까지 내려옵니다. 좁은 화면에서는 쪽지 아래에 둡니다.
 * doing 을 주면 쪽지 오른쪽 아래에 작은 사람(Sitter)이 쪽지에 기대앉아 그 탭에 어울리는 일을 합니다.
 */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import SketchFrame from '@/components/sketch/SketchFrame';
import Sitter, { type Doing } from '@/components/Sitter';
import s from './library.module.css';

type Props = { label: string; seed: string; children: ReactNode; art?: ReactNode; artInside?: boolean; scene?: ReactNode; doing?: Doing };

export default function IntroNote({ label, seed, children, art, artInside, scene, doing }: Props) {
  const note = (
    <aside className={s.recordsIntro} aria-label={label}>
      {art || scene ? (
        <>
          <SketchFrame seed={`intro:${seed}`} radius={18} fill open className={clsx(s.introFrame, s.wideOnly)} />
          <SketchFrame seed={`intro:${seed}`} radius={18} fill className={clsx(s.introFrame, s.narrowOnly)} />
        </>
      ) : (
        <SketchFrame seed={`intro:${seed}`} radius={18} fill className={s.introFrame} />
      )}
      <div className={s.introBody}>
        {artInside && art && <div className={clsx(s.insideArt, 'dance-on-hover')} data-draw="" data-reveal="" aria-hidden="true">{art}</div>}
        {children}
      </div>
    </aside>
  );
  if ((!art || artInside) && !scene) return note;
  return (
    <div className={clsx(s.introRow, scene && s.withScene)}>
      {note}
      {/* 쪽지의 틈에서 그림까지 잇는 줄. 칸 폭에 맞춰 옆으로만 늘어납니다. 끝에는 땅을 칠한 듯 짧은 빗금 몇 개. */}
      <div className={s.introLink} data-draw="" data-reveal="" aria-hidden="true">
        <svg className={s.linkLine} viewBox="0 0 200 40" preserveAspectRatio="none">
          <path className="draw" pathLength={1} d="M0 2 C36 2 60 14 96 22 S170 36 200 38" />
        </svg>
        <svg className={s.linkHatch} viewBox="0 0 56 16">
          {['M6 14L12 3', 'M17 14L23 4', 'M28 15L33 5', 'M39 14L43 7'].map((d, i) => (
            <path key={d} className="draw" pathLength={1} d={d} style={{ ['--i' as string]: i + 4 }} />
          ))}
        </svg>
      </div>
      {art && !artInside && (
        <div className={clsx(s.introArt, 'dance-on-hover')} data-draw="" data-reveal="" aria-hidden="true">
          {art}
        </div>
      )}
      {scene && <div className={s.introScene}>{scene}</div>}
      {doing && <Sitter doing={doing} className={s.introSitter} />}
    </div>
  );
}
