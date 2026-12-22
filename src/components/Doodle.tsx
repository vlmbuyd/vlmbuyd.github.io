/**
 * 손그림 낙서 하나. 그림은 src/lib/doodles.ts 에 모여 있습니다.
 * - draw: 펜으로 그리듯 나타남 (부모에 data-draw 가 필요)
 * - boil: always(계속 떨림) / hover(부모 .boil-on-hover 에 마우스를 올릴 때만) / none
 */
import clsx from 'clsx';
import { DOODLES, type Stroke } from '@/lib/doodles';
import { INK, LOOKS, PAPER, PENCILS, STROKE } from '@ds/tokens';
import { vars } from '@/lib/css';

// 그림책과 같은 아이보리 선, 한 톤 어두운 파랑으로 칠한 면과 밝은 색연필 자국. 값은 design-system/tokens.ts 의 LOOKS.night
export const NIGHT_PENCIL = { ink: LOOKS.night.ink, tint: LOOKS.night.tint, paper: LOOKS.night.paper, accent: LOOKS.night.accent };

type Props = {
  name: string;
  /** 낙서장에 없는 그림을 바로 그릴 때의 획. name 대신 씁니다. */
  strokes?: Stroke[];
  ink?: string;
  paper?: string;
  tint?: string;
  /** 선 굵기 (200 좌표 기준) */
  weight?: number;
  accent?: string;
  draw?: boolean;
  boil?: 'always' | 'hover' | 'none';
  /** 칠한 면을 선에서 살짝 어긋나게 찍어 색연필 느낌을 냅니다. */
  offset?: number;
  className?: string;
  /** 다른 SVG 안에 넣을 때는 g 로만 그립니다. */
  asGroup?: boolean;
  transform?: string;
  delay?: number;
  /** 포인트 색 선만(accent) 또는 나머지 선만(plain) 그립니다. 같은 그림을 두 겹으로 나눠 따로 움직일 때 씁니다. */
  part?: 'accent' | 'plain';
};

export default function Doodle({
  name,
  strokes: own,
  ink = `var(--doodle-ink, ${INK})`,
  paper = `var(--doodle-paper, ${PAPER})`,
  tint = PENCILS.blue,
  weight = STROKE.doodle,
  draw = false,
  accent = ink,
  boil = 'none',
  offset = STROKE.offset.doodle,
  className,
  asGroup = false,
  transform,
  delay = 0,
  part,
}: Props) {
  const all = own ?? DOODLES[name] ?? DOODLES.pencil;
  const strokes = part ? all.filter((s) => !!s.accent === (part === 'accent')) : all;
  const fillColor = (f?: string) => (f === 'paper' ? paper : f === 'tint' ? tint : f === 'ink' ? ink : 'none');
  const filter = boil === 'always' ? 'url(#pencil-boil)' : 'url(#pencil)';
  const fills = strokes.filter((s) => s.fill);

  const body = (
    <g
      className={clsx('doodle', boil === 'hover' && 'boil-target', asGroup && className)}
      transform={asGroup ? transform : undefined}
      filter={filter}
      style={vars({ '--draw-delay': `${delay}ms` })}
    >
      <g transform={`translate(${offset} ${offset * 0.7})`}>
        {fills.map((s, i) => (
          <path key={i} d={s.d} className={clsx(draw && 'fill-in')} style={vars({ fill: fillColor(s.fill), '--i': i })} />
        ))}
      </g>
      {strokes.map((s, i) => (
        <path
          key={i}
          d={s.d}
          style={vars({ fill: s.fill === 'ink' ? ink : 'none', stroke: s.accent ? accent : ink, '--i': i })}
          strokeWidth={weight * (s.w ?? 1)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={s.dash ? `${weight * STROKE.dash.doodle[0]} ${weight * STROKE.dash.doodle[1]}` : undefined}
          pathLength={draw && !s.dash ? 1 : undefined}
          className={clsx(draw && !s.dash && 'draw')}
        />
      ))}
    </g>
  );

  if (asGroup) return body;
  return (
    <svg className={clsx('doodle-svg', className)} viewBox="0 0 200 200" aria-hidden="true">
      {body}
    </svg>
  );
}
