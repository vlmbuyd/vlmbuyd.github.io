/**
 * 글과 프로젝트의 썸네일.
 * 색연필로 칠한 배경 + 빗금 덩어리 + 주제에 맞는 낙서(또는 다시 그린 로고)를, 글마다 항상 같은 조합으로 그립니다.
 */
import clsx from 'clsx';
import Doodle from './Doodle';
import { ProjectLogoGroup, isLogo } from './ProjectLogo';
import { blobPath, rng } from '@/lib/hash';
import { INK } from '@/lib/palette';
import { vars } from '@/lib/css';
import type { Art } from '@/lib/art';
import s from './Thumbnail.module.css';

type Props = {
  art: Art;
  /** 그림 대신 쓸 프로젝트 로고 */
  logo?: string;
  shape?: 'wide' | 'card' | 'cover' | 'square';
  boil?: 'hover' | 'always' | 'none';
  draw?: boolean;
  className?: string;
};

const SIZES = { wide: [480, 240], card: [320, 220], cover: [300, 400], square: [300, 300] } as const;

export default function Thumbnail({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
  const [W, H] = SIZES[shape];
  const r = rng(art.seed + shape);
  const unit = Math.min(W, H);
  const cx = W / 2 + (r() - 0.5) * W * 0.08;
  const cy = H / 2 + (r() - 0.5) * H * 0.06;
  const blob = blobPath(cx + (r() - 0.5) * unit * 0.12, cy + (r() - 0.5) * unit * 0.1, unit * 0.42, unit * 0.36, r, 7);
  const scale = (unit * 0.64) / 200;
  const rot = (r() - 0.5) * 12;
  const motifTransform = `translate(${cx - 100 * scale} ${cy - 100 * scale}) rotate(${rot.toFixed(1)} ${100 * scale} ${100 * scale}) scale(${scale.toFixed(3)})`;

  // 여백에 흩어지는 작은 표시들
  const marks = Array.from({ length: 3 }, () => {
    const side = r() > 0.5 ? 1 : -1;
    return { x: W / 2 + side * (unit * 0.42 + r() * W * 0.12), y: H * (0.18 + r() * 0.64), kind: Math.floor(r() * 3), s: 4 + r() * 4 };
  });
  const useLogo = isLogo(logo);
  const logoSize = unit * 0.7;

  return (
    <div className={clsx(s.thumb, s[shape], 'thumb', className)} style={vars({ '--thumb-bg': art.bg })}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width={W} height={H} fill={art.bg} />
        <path d={blob} fill="url(#hatch)" opacity="0.62" filter="url(#pencil)" />
        <g className={clsx(boil === 'hover' && 'boil-target')} filter="url(#pencil)" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none">
          {marks.map((m, i) =>
            m.kind === 0 ? (
              <path key={i} d={`M${m.x - m.s} ${m.y} L${m.x + m.s} ${m.y} M${m.x} ${m.y - m.s} L${m.x} ${m.y + m.s}`} />
            ) : m.kind === 1 ? (
              <circle key={i} cx={m.x} cy={m.y} r={m.s * 0.35} fill={INK} />
            ) : (
              <path key={i} d={`M${m.x - m.s} ${m.y + m.s * 0.6} Q${m.x} ${m.y - m.s} ${m.x + m.s} ${m.y + m.s * 0.4}`} />
            ),
          )}
        </g>
        <g className="dancer">
        {useLogo ? (
          <ProjectLogoGroup
            id={logo}
            transform={`translate(${cx - logoSize / 2} ${cy - logoSize / 2}) rotate(${(rot / 2).toFixed(1)} ${logoSize / 2} ${logoSize / 2}) scale(${(logoSize / 200).toFixed(3)})`}
            className={clsx(boil === 'hover' && 'boil-target')}
          />
        ) : (
          <Doodle name={art.motif} asGroup transform={motifTransform} tint={art.tint} weight={4.4} boil={boil} draw={draw} />
        )}
        </g>
      </svg>
    </div>
  );
}
