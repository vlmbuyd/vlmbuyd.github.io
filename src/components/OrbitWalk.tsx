/**
 * 우아한테크코스 행성 친구들이 연필로 그은 궤도 위를 줄지어 걸어가는 구분선.
 * 우테코 활동 페이지에서 숫자와 본문 사이의 가로줄 대신 놓습니다. 궤도는 펜으로 그려지고, 행성이들은 한 걸음씩 통통 걷습니다.
 */
import clsx from 'clsx';
import Planet, { type PlanetId } from './Planet';
import { vars } from '@/lib/css';
import s from './OrbitWalk.module.css';

/** 궤도는 viewBox 1000 x 80 의 완만한 포물선입니다. t(0~1) 자리의 높이와 기울기. */
const H = 96;
const orbitY = (t: number) => 88 - 160 * t * (1 - t);
const tilt = (t: number) => (Math.atan((-160 * (1 - 2 * t)) / 1120) * 180) / Math.PI;

const WALKERS: { id: PlanetId; t: number; width: number; fill: string }[] = [
  { id: 'backpack', t: 0.6, width: 60, fill: '#819be1' },
  { id: 'standing', t: 0.69, width: 52, fill: '#e3b562' },
  { id: 'sidestar', t: 0.79, width: 66, fill: '#d98f86' },
];

const STARS = [
  { x: 12, y: 40, r: 4 },
  { x: 33, y: 22, r: 3 },
  { x: 46, y: 62, r: 2.5 },
  { x: 93, y: 34, r: 3.5 },
];

const sparkle = (r: number) => `M0 ${-r}Q${r * 0.18} ${-r * 0.18} ${r} 0Q${r * 0.18} ${r * 0.18} 0 ${r}Q${-r * 0.18} ${r * 0.18} ${-r} 0Q${-r * 0.18} ${-r * 0.18} 0 ${-r}Z`;

export default function OrbitWalk({ className }: { className?: string }) {
  return (
    <div className={clsx(s.orbit, className)} data-draw="" data-reveal="" aria-hidden="true">
      <svg className={s.line} viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none">
        <path className="draw" pathLength={1} d="M0 88Q500 8 1000 88" />
      </svg>
      {STARS.map((star, i) => (
        <svg
          key={i}
          className={s.star}
          viewBox="-6 -6 12 12"
          style={vars({ left: `${star.x}%`, top: `${star.y}px`, width: `${star.r * 3}px`, '--i': i })}
        >
          <path d={sparkle(star.r)} />
        </svg>
      ))}
      {WALKERS.map((w, i) => (
        <span
          key={w.id}
          className={s.walker}
          style={vars({ left: `${w.t * 100}%`, top: `${orbitY(w.t)}px`, '--tilt': `${tilt(w.t)}deg`, '--i': i })}
        >
          <span className={s.step}>
            <Planet id={w.id} width={w.width} ink="var(--graphite)" fill={w.fill} sketch />
          </span>
        </span>
      ))}
    </div>
  );
}
