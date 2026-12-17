/**
 * 글과 프로젝트의 썸네일.
 * 어두운 바탕에 색 하나가 번져 나오는 그라데이션, 고운 입자, 가는 선으로 그린 낙서(또는 다시 그린 로고)를 얹습니다.
 * 글마다 항상 같은 조합으로 그립니다.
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
const LINE = '#EDE7DA';

function NightThumb({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
  const [W, H] = SIZES[shape];
  const r = rng(art.seed + shape);
  const unit = Math.min(W, H);
  const cx = W / 2 + (r() - 0.5) * W * 0.06;
  const cy = H / 2 + (r() - 0.5) * H * 0.05;
  const scale = (unit * 0.6) / 200;
  const rot = (r() - 0.5) * 10;
  const motifTransform = `translate(${cx - 100 * scale} ${cy - 100 * scale}) rotate(${rot.toFixed(1)} ${100 * scale} ${100 * scale}) scale(${scale.toFixed(3)})`;

  // 빛이 번져 나오는 자리와 흩날리는 입자
  const gx = 18 + r() * 64;
  const gy = 12 + r() * 60;
  const dust = Array.from({ length: 46 }, () => ({ x: r() * W, y: r() * H, o: 0.12 + r() * 0.5, d: 0.5 + r() * 1.1 }));
  const useLogo = isLogo(logo);
  const logoSize = unit * 0.6;
  const id = `g${art.seed.replace(/[^a-z0-9]/gi, '').slice(0, 14)}${shape}`;

  return (
    <div className={clsx(s.thumb, s[shape], 'thumb', className)} style={vars({ '--thumb-bg': art.bg })}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={id} cx={`${gx}%`} cy={`${gy}%`} r="95%">
            <stop offset="0" stopColor={art.bg} stopOpacity="0.62" />
            <stop offset="0.55" stopColor={art.bg} stopOpacity="0.14" />
            <stop offset="1" stopColor={art.bg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#121315" />
        <rect width={W} height={H} fill={`url(#${id})`} />
        <g fill={LINE}>
          {dust.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.d} opacity={p.o} />
          ))}
        </g>
        <g className="dancer">
          {useLogo ? (
            <ProjectLogoGroup
              id={logo}
              transform={`translate(${cx - logoSize / 2} ${cy - logoSize / 2}) rotate(${(rot / 2).toFixed(1)} ${logoSize / 2} ${logoSize / 2}) scale(${(logoSize / 200).toFixed(3)})`}
              className={clsx(boil === 'hover' && 'boil-target')}
            />
          ) : (
            <Doodle name={art.motif} asGroup transform={motifTransform} ink={LINE} paper="transparent" tint="transparent" weight={2.4} offset={0} boil={boil} draw={draw} />
          )}
        </g>
      </svg>
    </div>
  );
}

/** 색연필로 칠한 종이 느낌 */
function PaperThumb({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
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
    <div className={clsx(s.thumb, s.paper, s[shape], 'thumb', className)} style={vars({ '--thumb-bg': art.bg })}>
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

/**
 * 글의 성격에 맞춰 두 가지 분위기를 나눠 씁니다.
 * - night: 어두운 바탕에 번지는 색과 가는 선. 개발 글, 공부 노트, 프로젝트
 * - paper: 색연필로 칠한 종이에 빗금 덩어리. 일상, 감상, 일부 글
 */
export default function Thumbnail(props: Props) {
  return props.art.look === 'paper' ? <PaperThumb {...props} /> : <NightThumb {...props} />;
}
