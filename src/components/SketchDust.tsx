'use client';
/**
 * 연필 가루 스케치북.
 * 짧은 연필 획 수백 개가 모여 낙서 한 장을 그립니다. 커서는 지우개처럼 획을 밀어내고,
 * 손을 떼면 획이 제자리로 돌아옵니다. 그림을 누르면 가루가 흩어졌다가 다음 낙서로 다시 모입니다.
 */
import { useEffect } from 'react';
import clsx from 'clsx';
import { DOODLES } from '@/lib/doodles';
import { PENCILS } from '@/lib/palette';
import { vars } from '@/lib/css';
import { bootDust } from '@/scripts/sketchDust';
import '@/styles/sketch-dust.css';

const SCENES = [
  { motif: 'pencil', color: 'blue', title: '연필 한 자루로 시작했습니다', label: '소개 읽기', href: '/about' },
  { motif: 'knot', color: 'sky', title: '흩어진 결정을 한 줄로 묶는 knot', label: 'knot 보러 가기', href: '/projects/knot' },
  { motif: 'books', color: 'sage', title: '공부한 것과 읽은 책을 꽂아 둡니다', label: '서재 구경하기', href: '/shelf' },
  { motif: 'compass', color: 'ochre', title: '오래 머물며 배운 곳들', label: '활동 보기', href: '/activities' },
  { motif: 'mug', color: 'clay', title: '한 주를 돌아보는 회고', label: '글 읽기', href: '/posts' },
  { motif: 'clapper', color: 'rose', title: '보고 읽은 것들의 감상', label: '감상 읽기', href: '/posts' },
  { motif: 'letter', color: 'lavender', title: '이야기는 언제든 반갑습니다', label: '연락하기', href: '#contact' },
] as const;

const scenes = SCENES.map((s) => ({ ...s, strokes: DOODLES[s.motif], tint: PENCILS[s.color] }));
const meta = JSON.stringify(scenes.map(({ title, label, href }) => ({ title, label, href })));
const data = JSON.stringify(scenes.map(({ strokes, tint }) => ({ strokes, tint })));

export default function SketchDust() {
  useEffect(() => bootDust(), []);
  return (
    <section className="wrap dustbook" aria-labelledby="dust-title" data-meta={meta}>
      <div className="sketch-copy" data-reveal="">
        <span className="eyebrow">Sketchbook</span>
        <h2 id="dust-title">연필 가루로 그린 낙서</h2>
        <p className="muted">커서를 지우개처럼 문질러 보세요. 손을 떼면 가루가 제자리로 돌아옵니다. 그림을 누르면 다음 낙서가 그려집니다.</p>
        <div className="scene" aria-live="polite">
          <span className="mono scene-count" data-dust-count="">
            01 / {String(scenes.length).padStart(2, '0')}
          </span>
          <p className="scene-title hand" data-dust-title="">
            {scenes[0].title}
          </p>
          <a className="arrow-link scene-link" href={scenes[0].href} data-dust-link="" data-ph="sketch_door">
            <span data-dust-label="">{scenes[0].label}</span> <span className="arrow">→</span>
          </a>
        </div>
        <div className="dots" role="tablist" aria-label="낙서 고르기">
          {scenes.map((s, i) => (
            <button
              key={s.motif}
              type="button"
              className={clsx('dot', i === 0 && 'is-on')}
              data-dust-dot={i}
              aria-label={`${i + 1}번째 낙서: ${s.title}`}
              style={vars({ '--c': s.tint })}
            />
          ))}
        </div>
      </div>
      <div className="sketch-paper" data-reveal="" style={vars({ '--d': 1 })}>
        <canvas data-dust="" data-scenes={data} aria-label="연필 가루가 모여 낙서를 그리는 캔버스. 누르면 다음 그림으로 바뀝니다." role="img" />
        <span className="paper-hint hand" aria-hidden="true">
          문질러 보세요
        </span>
      </div>
    </section>
  );
}
