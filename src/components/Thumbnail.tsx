/**
 * 글과 프로젝트의 썸네일.
 * 그라데이션 위에는 그림에만 연필 결을 넣고, 종이 표지에는 바탕까지 결을 냅니다.
 * 글마다 항상 같은 조합으로 그립니다. 구도와 색은 design-system 의 썸네일 틀(nightLayout, paperLayout, bareLayout)이 정하고,
 * 편집기와 스킬의 thumbnailSvg 도 같은 틀을 써서 어디서 그려도 똑같이 나옵니다.
 */
import { useId } from 'react';
import clsx from 'clsx';
import Doodle from './Doodle';
import { ProjectLogoGroup, isLogo } from './ProjectLogo';
import { COMPOSITION, INK, STROKE, THUMB_SIZES } from '@ds/tokens';
import { NIGHT_PAINT, bareLayout, barePaint, markPath, nightLayout, paperLayout, paperPaint, solidBg, solidLayout } from '@ds/visuals/thumbnail';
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
  /** 같은 그림을 색연필 한 색만 칠한 바탕 위에 둡니다. 글씨와 나란히 놓는 작은 자리에 씁니다. */
  solid?: boolean;
  className?: string;
};


function NightThumb({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
  const L = nightLayout(art.seed, shape);
  const [s0, s1, s2] = COMPOSITION.night.glow.stops;
  const useLogo = isLogo(logo);
  const id = useId();

  return (
    <div className={clsx(s.thumb, s[shape], 'thumb', 'night', className)} style={vars({ '--thumb-bg': art.bg })}>
      <svg viewBox={`0 0 ${L.W} ${L.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={id} cx={`${L.gx}%`} cy={`${L.gy}%`} r="95%">
            <stop offset="0" stopColor={art.bg} stopOpacity={s0} />
            <stop offset="0.55" stopColor={art.bg} stopOpacity={s1} />
            <stop offset="1" stopColor={art.bg} stopOpacity={s2} />
          </radialGradient>
        </defs>
        <rect width={L.W} height={L.H} fill="var(--night-bg)" />
        <rect width={L.W} height={L.H} fill={`url(#${id})`} />
        <g fill={NIGHT_PAINT.ink}>
          {L.dust.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.d} opacity={p.o} />
          ))}
        </g>
        <g className="dancer">
          {useLogo ? (
            <ProjectLogoGroup id={logo} className={clsx(boil === 'hover' && 'boil-target')} transform={L.logoTransform} />
          ) : (
            <Doodle name={art.motif} asGroup transform={L.transform} {...NIGHT_PAINT} boil={boil} draw={draw} />
          )}
        </g>
      </svg>
    </div>
  );
}

/** 색연필로 칠한 종이 느낌 */
function PaperThumb({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
  const L = paperLayout(art.seed, shape);
  const useLogo = isLogo(logo);
  const paint = paperPaint(art);

  return (
    <div className={clsx(s.thumb, s.paper, s[shape], 'thumb', className)} style={vars({ '--thumb-bg': art.bg })}>
      <svg viewBox={`0 0 ${L.W} ${L.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width={L.W} height={L.H} fill={art.bg} />
        <path d={L.blob} fill="url(#hatch)" opacity={L.blobOpacity} filter="url(#pencil)" />
        <g className={clsx(boil === 'hover' && 'boil-target')} filter="url(#pencil)" stroke={INK} strokeWidth={STROKE.mark} strokeLinecap="round" fill="none">
          {L.marks.map(markPath).map((m, i) => (m.d ? <path key={i} d={m.d} /> : <circle key={i} {...m.dot} fill={INK} />))}
        </g>
        <g className="dancer">
          {useLogo ? (
            <ProjectLogoGroup id={logo} transform={L.logoTransform} className={clsx(boil === 'hover' && 'boil-target')} />
          ) : (
            <Doodle name={art.motif} asGroup transform={L.transform} tint={paint.tint} weight={paint.weight} offset={paint.offset} boil={boil} draw={draw} />
          )}
        </g>
      </svg>
    </div>
  );
}


/** 바탕을 걷어 낸 같은 그림. 목록 카드와 같은 그림을 투명한 종이 위에 그대로 올립니다. */
function BareThumb({ art, logo, shape = 'wide', boil = 'hover', draw = false, className }: Props) {
  const L = bareLayout(art.seed, shape);
  const [W, H] = THUMB_SIZES[shape];
  const useLogo = isLogo(logo);
  const paint = barePaint(art);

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
            <ProjectLogoGroup id={logo} className={clsx(boil === 'hover' && 'boil-target')} transform={L.logoTransform} />
          ) : (
            <Doodle name={art.motif} asGroup transform={L.transform} {...paint} boil={boil} draw={draw} />
          )}
        </g>
      </svg>
    </div>
  );
}

/** 색연필 한 색만 칠한 바탕. 빛 번짐이나 빗금 없이 낙서만 가운데에 작게 놓습니다. */
function SolidThumb({ art, logo, shape = 'card', boil = 'hover', draw = false, className }: Props) {
  const L = solidLayout(art.seed, shape);
  const useLogo = isLogo(logo);
  const paint = paperPaint(art);
  const bg = solidBg(art);

  return (
    <div className={clsx(s.thumb, s.solid, s[shape], 'thumb', className)} style={vars({ '--thumb-bg': bg })} aria-hidden="true">
      <svg viewBox={`0 0 ${L.W} ${L.H}`} preserveAspectRatio="xMidYMid slice">
        <rect width={L.W} height={L.H} fill={bg} />
        <g className="dancer">
          {useLogo ? (
            <ProjectLogoGroup id={logo} transform={L.logoTransform} className={clsx(boil === 'hover' && 'boil-target')} />
          ) : (
            <Doodle name={art.motif} asGroup transform={L.transform} {...paint} boil={boil} draw={draw} />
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
 * 바탕 없이 그림만 두는 bare, 한 색만 칠한 바탕 위의 solid 는 자리에 따라 고릅니다.
 */
export default function Thumbnail(props: Props) {
  if (props.bare) return <BareThumb {...props} />;
  if (props.solid && props.art.motif !== 'boostcamp') return <SolidThumb {...props} />;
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
