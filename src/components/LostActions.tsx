'use client';
/**
 * 길을 잃은 화면(404, 오류)의 단추 두 개. 연필로 두른 상자 안에 손으로 그은 그림과 글자를 둡니다.
 * 손을 올리면 색연필 빗금이 왼쪽부터 슥 칠해지고, 다시 시도는 화살표가 한 바퀴 돌고 처음으로는 문이 열립니다.
 * retry 를 주지 않으면 지금 주소를 새로 불러옵니다.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import SketchFrame from './sketch/SketchFrame';
import s from './LostActions.module.css';

function Face({ seed, icon, children }: { seed: string; icon: ReactNode; children: ReactNode }) {
  return (
    <>
      <SketchFrame seed={'lost:' + seed} radius={16} fill className={s.frame} />
      <svg className={s.hatch} viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength={1} d="M7 38L24 11L25 41L46 9L46 42L68 9L68 42L90 8L91 42L113 9L113 41L135 8L136 42L157 9L158 41L178 10L178 40L193 14" />
      </svg>
      <svg className={s.icon} viewBox="0 0 28 28" aria-hidden="true">
        {icon}
      </svg>
      <span className={s.word}>{children}</span>
    </>
  );
}

export default function LostActions({ retry }: { retry?: () => void }) {
  return (
    <div className={s.actions}>
      <button type="button" className={s.action} onClick={() => (retry ? retry() : location.reload())}>
        <Face
          seed="retry"
          icon={
            <g className={s.turn}>
              <path d="M22.6 10.4C20.4 6 15.6 3.9 11 5.3C6 6.9 3.3 12 4.7 16.9C6.2 21.9 11.4 24.6 16.3 23C19.5 22 21.8 19.6 22.9 16.5" />
              <path d="M23.7 4.3C23.6 6.6 23.3 8.8 22.8 10.9C20.7 10.9 18.6 10.6 16.5 10.1" />
            </g>
          }
        >
          다시 시도하기
        </Face>
      </button>
      <Link href="/" className={s.action}>
        <Face
          seed="home"
          icon={
            <>
              <path d="M3 13.8C6.6 10.7 10.2 7.5 13.9 4.2C17.6 7.3 21.3 10.4 25.1 13.6" />
              <path d="M6.3 12.2C6.1 16 6.2 19.9 6.4 23.7C11.5 24 16.6 23.9 21.7 23.6C21.9 19.8 21.9 16 21.7 12.1" />
              <path className={s.door} d="M11.6 23.5C11.4 21 11.4 18.5 11.6 16C13.2 15.8 14.8 15.8 16.4 16C16.6 18.5 16.6 21 16.4 23.5" />
            </>
          }
        >
          처음으로 돌아가기
        </Face>
      </Link>
    </div>
  );
}
