/**
 * 마우스를 따라 휘었다가 고무줄처럼 돌아오는 줄. 구분선이나 공책 줄로 씁니다. 움직임은 src/scripts/pluck.ts 가 맡습니다.
 * tone: quiet(포트폴리오처럼 차분해야 하는 곳) / play(조금 더 크게 휘고 오래 출렁입니다)
 */
import clsx from 'clsx';
import type { CSSProperties } from 'react';
import s from './PluckLine.module.css';

export default function PluckLine({ tone = 'play', className, style }: { tone?: 'quiet' | 'play'; className?: string; style?: CSSProperties }) {
  return (
    <svg className={clsx(s.pluck, tone === 'quiet' && s.quiet, className)} style={style} data-pluck="" data-tone={tone} aria-hidden="true" viewBox="0 0 100 2" preserveAspectRatio="none">
      <path d="M0 1 H100" />
    </svg>
  );
}
