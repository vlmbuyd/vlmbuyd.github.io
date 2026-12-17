/**
 * 책 표지를 우리 사이트의 말투로 다시 그린 것.
 * 어두운 바탕, 번져 나오는 색, 고운 입자, 가는 선 그림 하나, 그리고 책 이름을 얹습니다.
 */
import clsx from 'clsx';
import Doodle from './Doodle';
import { coverSpec } from '@/lib/bookcover';
import { pencil } from '@/lib/palette';
import { rng } from '@/lib/hash';
import { vars } from '@/lib/css';
import s from './BookCover.module.css';

const LINE = '#EDE7DA';

type Props = {
  id: string;
  title: string;
  author?: string;
  color: string;
  className?: string;
  /** 마우스를 올리면 그림이 살짝 떨립니다. */
  boil?: 'hover' | 'always' | 'none';
};

function wave(y: number, amp: number, phase: number) {
  let d = `M -10 ${y}`;
  for (let x = -10; x <= 310; x += 20) d += ` Q ${x + 5} ${(y + Math.sin(x / 38 + phase) * amp - amp).toFixed(1)} ${x + 10} ${(y + Math.sin((x + 10) / 38 + phase) * amp).toFixed(1)}`;
  return d;
}

export default function BookCover({ id, title, author, color, className, boil = 'hover' }: Props) {
  const spec = coverSpec(id);
  const tint = pencil(color) ?? '#E2D8C3';
  const r = rng(id);
  const uid = `bc-${id}`;
  const dust = Array.from({ length: 26 }, () => ({ x: r() * 300, y: r() * 400, o: 0.1 + r() * 0.4, d: 0.5 + r() * 1.0 }));
  const motifAt =
    spec.layout === 'plate'
      ? 'translate(62 54) scale(0.88)'
      : spec.layout === 'corner'
        ? 'translate(120 196) rotate(-6 100 100) scale(1.05)'
        : 'translate(110 36) scale(0.4)';

  return (
    <div className={clsx(s.cover, boil === 'hover' && 'boil-on-hover', className)} data-layout={spec.layout} style={vars({ '--tint': tint })}>
      <svg className={s.art} viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-g`} cx={spec.layout === 'corner' ? '78%' : '50%'} cy={spec.layout === 'corner' ? '80%' : '38%'} r="75%">
            <stop offset="0" stopColor={tint} stopOpacity="0.5" />
            <stop offset="0.55" stopColor={tint} stopOpacity="0.1" />
            <stop offset="1" stopColor={tint} stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-n`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0" />
          </filter>
        </defs>
        <rect width="300" height="400" fill="#121315" />
        <rect width="300" height="400" fill={`url(#${uid}-g)`} />
        {spec.layout === 'band' && <rect y="196" width="300" height="86" fill={tint} fillOpacity="0.9" />}
        {spec.waves && (
          <g fill="none" stroke={LINE} strokeLinecap="round" opacity="0.4">
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={wave(250 + i * 22, 7 + i, i * 1.3)} strokeWidth={1.4 - i * 0.12} opacity={1 - i * 0.14} />
            ))}
          </g>
        )}
        {dust.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.d} fill="#fff" opacity={p.o} />
        ))}
        <g transform={motifAt}>
          <Doodle name={spec.motif} asGroup ink={spec.layout === 'band' ? LINE : LINE} paper="transparent" tint="transparent" weight={2.4} offset={0} boil={boil === 'always' ? 'always' : 'hover'} />
        </g>
        <rect width="300" height="400" filter={`url(#${uid}-n)`} opacity="0.28" style={{ mixBlendMode: 'soft-light' }} />
      </svg>
      <span className={s.fold} aria-hidden="true" />
      <div className={s.text}>
        <span className={s.title}>{title}</span>
        {author && <span className={s.author}>{author}</span>}
      </div>
    </div>
  );
}
