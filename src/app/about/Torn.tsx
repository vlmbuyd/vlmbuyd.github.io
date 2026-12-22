import type { CSSProperties } from 'react';
import clsx from 'clsx';
import s from './about.module.css';

/** 빌드할 때마다 같은 자리에 찍히도록 씨앗이 있는 난수를 씁니다. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const STEPS = 160;
/** 찢긴 자리의 깊이. 0 에서 1 사이이고, 실제 높이는 CSS 의 --torn 이 정합니다. */
function edge(seed: number) {
  const rnd = seeded(seed);
  let y = 0.46;
  return Array.from({ length: STEPS + 1 }, () => {
    y = Math.min(0.78, Math.max(0.18, y + (rnd() - 0.5) * 0.16));
    return y + (rnd() - 0.5) * 0.06;
  });
}

/**
 * 구역의 위아래를 손으로 찢은 모양으로 오려 냅니다. 오려 낸 자리에는 뒤에 있던 바탕이 그대로 비칩니다.
 * 같은 씨앗의 <Torn> 을 안에 두면 찢긴 결을 따라 하얀 속지가 얇게 드러납니다.
 */
export function tornClip(top?: number, bottom?: number): CSSProperties {
  const x = (i: number) => `${((i / STEPS) * 100).toFixed(2)}%`;
  const head = top ? edge(top).map((v, i) => `${x(i)} calc(var(--torn) * ${v.toFixed(3)})`) : ['0 0', '100% 0'];
  const foot = bottom ? edge(bottom).map((v, i) => `${x(i)} calc(100% - var(--torn) * ${v.toFixed(3)})`).reverse() : ['100% 100%', '0 100%'];
  return { clipPath: `polygon(${[...head, ...foot].join(',')})` };
}

/** 찢긴 종이의 속지. over 를 주면 이웃한 종이(표지)가 이 구역 위로 찢겨 넘어온 모습까지 그립니다. */
export default function Torn({ seed, side, over }: { seed: number; side: 'top' | 'bottom'; over?: boolean }) {
  const rnd = seeded(seed + 1);
  const pts = edge(seed);
  const path = (gap: (i: number) => number) => `M0 0${pts.map((v, i) => `L${i * 9} ${(v * 56 + gap(i)).toFixed(1)}`).join('')}L1440 0Z`;
  return (
    <svg className={clsx(s.torn, s[side])} viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden="true">
      <path d={path((i) => 2.5 + 3.5 * Math.abs(Math.sin(i * 0.37)) + rnd() * 2)} className={s.pulp} />
      {over && <path d={path(() => 0)} className={s.paper} />}
    </svg>
  );
}
