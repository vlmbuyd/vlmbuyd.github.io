/**
 * 글과 프로젝트의 썸네일.
 * 그라데이션 위에는 그림에만 연필 결을 넣고, 종이 표지에는 바탕까지 결을 냅니다.
 * 글마다 항상 같은 조합으로 그립니다.
 */
import { useId } from 'react';
import clsx from 'clsx';
import Doodle, { NIGHT_PENCIL } from './Doodle';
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
  /** 글 상세 머리처럼 바탕 없이 그림만 둡니다. 선 색은 화면 테마를 따릅니다. */
  bare?: boolean;
  className?: string;
};

const SIZES = { wide: [480, 240], card: [320, 220], cover: [300, 400], square: [300, 300] } as const;

function NightThumb({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
  const [W, H] = SIZES[shape];
  const r = rng(art.seed + shape);
  const unit = Math.min(W, H);
  const cx = W / 2 + (r() - 0.5) * W * 0.06;
  const cy = H / 2 + (r() - 0.5) * H * 0.05;
  const scale = (unit * 0.675) / 200;
  const rot = (r() - 0.5) * 10;
  const motifTransform = `translate(${cx - 100 * scale} ${cy - 100 * scale}) rotate(${rot.toFixed(1)} ${100 * scale} ${100 * scale}) scale(${scale.toFixed(3)})`;

  // 빛이 번져 나오는 자리와 흩날리는 입자
  const gx = 18 + r() * 64;
  const gy = 12 + r() * 60;
  const dust = Array.from({ length: 16 }, () => ({ x: r() * W, y: r() * H, o: 0.12 + r() * 0.26, d: 0.45 + r() * 0.76 }));
  const useLogo = isLogo(logo);
  const logoSize = unit * 0.66;
  const id = useId();

  return (
    <div className={clsx(s.thumb, s[shape], 'thumb', className)} style={vars({ '--thumb-bg': art.bg })}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={id} cx={`${gx}%`} cy={`${gy}%`} r="95%">
            <stop offset="0" stopColor={art.bg} stopOpacity="0.48" />
            <stop offset="0.55" stopColor={art.bg} stopOpacity="0.14" />
            <stop offset="1" stopColor={art.bg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#121315" />
        <rect width={W} height={H} fill={`url(#${id})`} />
        <g fill={NIGHT_PENCIL.ink}>
          {dust.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.d} opacity={p.o} />
          ))}
        </g>
        <g className="dancer">
          {useLogo ? (
            <ProjectLogoGroup
              id={logo}
              className={clsx(boil === 'hover' && 'boil-target')}
              transform={`translate(${cx - logoSize / 2} ${cy - logoSize / 2}) rotate(${(rot / 2).toFixed(1)} ${logoSize / 2} ${logoSize / 2}) scale(${(logoSize / 200).toFixed(3)})`}
            />
          ) : (
            <Doodle name={art.motif} asGroup transform={motifTransform} {...NIGHT_PENCIL} weight={4.1} offset={2} boil={boil} draw={draw} />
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
  const cy = H * (shape === 'cover' ? 0.446 : 0.5) + (r() - 0.5) * H * 0.06;
  const blob = blobPath(cx + (r() - 0.5) * unit * 0.12, cy + (r() - 0.5) * unit * 0.1, unit * 0.42, unit * 0.36, r, 7);
  const scale = (unit * (shape === 'cover' ? 0.54 : 0.64)) / 200;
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


/** 바탕을 걷어 낸 같은 그림. 목록 카드와 같은 그림을 투명한 종이 위에 그대로 올립니다. */
function BareThumb({ art, logo, shape = 'wide', boil = 'hover', draw = false, className }: Props) {
  const [W, H] = SIZES[shape];
  const r = rng(art.seed + shape);
  const unit = Math.min(W, H);
  const cx = W / 2;
  const cy = H / 2;
  const scale = (unit * 0.86) / 200;
  const rot = (r() - 0.5) * 8;
  const motifTransform = `translate(${cx - 100 * scale} ${cy - 100 * scale}) rotate(${rot.toFixed(1)} ${100 * scale} ${100 * scale}) scale(${scale.toFixed(3)})`;
  const useLogo = isLogo(logo);
  const logoSize = unit * 0.84;
  const night = art.look !== 'paper';

  if (art.motif === 'boostcamp') {
    return (
      <div className={clsx(s.thumb, s.bare, s[shape], 'thumb', className)} aria-hidden="true">
        <svg viewBox="0 0 320 160">
          <Doodle name="boostcamp" asGroup transform="translate(112 6) scale(.48)" ink="var(--text)" tint="#459fff" paper="#1868c9" weight={5.6} />
          <text x="160" y="132" textAnchor="middle" fontSize="30" fontWeight="750" letterSpacing="-1.3" fill="var(--text)" filter="url(#pencil)">
            boost<tspan fill="#3d86e0">camp</tspan>
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className={clsx(s.thumb, s.bare, s[shape], 'thumb', className)} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <g className="dancer">
          {useLogo ? (
            <ProjectLogoGroup
              id={logo}
              className={clsx(boil === 'hover' && 'boil-target')}
              transform={`translate(${cx - logoSize / 2} ${cy - logoSize / 2}) rotate(${(rot / 2).toFixed(1)} ${logoSize / 2} ${logoSize / 2}) scale(${(logoSize / 200).toFixed(3)})`}
            />
          ) : (
            <Doodle
              name={art.motif}
              asGroup
              transform={motifTransform}
              ink="var(--text)"
              paper="var(--paper-raised)"
              tint={night ? `color-mix(in srgb, ${art.bg} 62%, var(--bg))` : art.tint}
              accent={night ? `color-mix(in srgb, ${art.bg} 78%, var(--text))` : 'var(--text)'}
              weight={night ? 4.1 : 4.4}
              offset={night ? 2 : 4}
              boil={boil}
              draw={draw}
            />
          )}
        </g>
      </svg>
    </div>
  );
}

/**
 * 글의 성격에 맞춰 두 가지 분위기를 나눠 씁니다.
 * - night: 어두운 바탕에 번지는 색과 아이보리 연필선. 개발 글과 프로젝트
 * - paper: 색연필 종이와 빗금. 공부 노트와 일상 기록
 */
export default function Thumbnail(props: Props) {
  if (props.bare) return <BareThumb {...props} />;
  if (props.art.motif === 'boostcamp') {
    return (
      <div className={clsx(s.thumb, s[props.shape ?? 'card'], s.paper, 'thumb', props.className)} style={vars({ '--thumb-bg': '#e5eff7' })} aria-hidden="true">
        <svg viewBox="0 0 320 220">
          <Doodle name="boostcamp" asGroup transform="translate(105 27) scale(.55)" ink="#103670" tint="#459fff" paper="#1868c9" weight={5.6} />
          <text x="160" y="159" textAnchor="middle" fontSize="32" fontWeight="750" letterSpacing="-1.3" fill="#12283c" filter="url(#pencil)">
            boost<tspan fill="#1763c2">camp</tspan>
          </text>
        </svg>
      </div>
    );
  }
  return props.art.look === 'paper' ? <PaperThumb {...props} /> : <NightThumb {...props} />;
}
