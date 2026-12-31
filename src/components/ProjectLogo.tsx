import { useId } from 'react';
import clsx from 'clsx';

export const PROJECT_LOGOS = ['knot', 'knotword', 'plop', 'atlas', 'hanjari', 'falling', 'ouch', 'recipick', 'likelion', 'teammanager'] as const;
export type LogoId = (typeof PROJECT_LOGOS)[number];

const INK = '#1C1B19';

/** knot 손글씨: k 기둥, k 고리, n, o, t 순서로 이어지는 한 획 + t 가로획 */
const KNOT =
  'M38 56 C34 84 30 112 26 142 ' +
  'M30 118 C42 98 62 90 60 104 C58 116 40 118 36 116 C48 122 56 132 64 138 C68 141 72 138 75 133 ' +
  'C77 122 79 112 81 104 C83 118 82 128 81 138 C85 120 93 104 103 104 C112 104 110 122 110 135 C111 140 116 140 120 134 ' +
  'C122 120 128 106 140 106 C152 106 154 128 142 136 C132 142 124 132 130 118 C136 110 146 112 154 113 ' +
  'M166 64 C166 90 163 116 160 142 C160 146 166 146 170 141 ' +
  'M146 96 C160 92 174 88 186 82';

/** 색연필 면을 윤곽에서 조금 벗어나게 칠합니다. */
function Shape({ d, fill, ink = '#EDE7DA', w = 4 }: { d: string; fill: string; ink?: string; w?: number }) {
  return (
    <>
      <path d={d} fill={fill} transform="translate(3 2.4)" />
      <path d={d} fill="none" stroke={ink} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}

const roundSquare = (x: number, y: number, s: number, r: number) =>
  `M${x + r} ${y} L${x + s - r} ${y + 1} Q${x + s} ${y} ${x + s} ${y + r} L${x + s - 1} ${y + s - r} Q${x + s} ${y + s} ${x + s - r} ${y + s} L${x + r} ${y + s - 1} Q${x} ${y + s} ${x} ${y + s - r} L${x + 1} ${y + r} Q${x} ${y} ${x + r} ${y} Z`;
const spark = (cx: number, cy: number, r: number) => {
  const k = r * 0.2;
  return `M${cx} ${cy - r} C${cx + k} ${cy - k} ${cx + k} ${cy - k} ${cx + r} ${cy} C${cx + k} ${cy + k} ${cx + k} ${cy + k} ${cx} ${cy + r} C${cx - k} ${cy + k} ${cx - k} ${cy + k} ${cx - r} ${cy} C${cx - k} ${cy - k} ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
};

/** 앱 아이콘 원본의 비율과 색을 유지하고 바깥 테두리에 연필 효과를 입힙니다. */
function HanjariIcon({ clip }: { clip: string }) {
  const frame = roundSquare(22, 22, 156, 40);
  return (
    <>
      <defs>
        <clipPath id={clip}><path d={frame} /></clipPath>
      </defs>
      <image href="/brand/hanjari.svg" x="22" y="22" width="156" height="156" clipPath={`url(#${clip})`} />
      <path d={frame} fill="none" stroke="#EDE7DA" strokeWidth="4" />
    </>
  );
}

const Logo = ({ id }: { id: LogoId }) => <LogoDrawing id={id} uid={useId()} />;

/** uid 는 한 화면 안에서 겹치지 않는 이름입니다. 파일로 뽑는 그림(link-art)처럼 훅을 쓸 수 없는 곳에서는 직접 정해 넘깁니다. */
export function LogoDrawing({ id, uid: gradient }: { id: LogoId; uid: string }) {
  switch (id) {
    case 'knot':
      return <image href="/brand/knot.svg" x="9" y="46" width="182" height="108" />;
    case 'hanjari':
      return <HanjariIcon clip={gradient} />;
    // 랜딩의 손글씨를 진주색 연필로 따라 씁니다.
    case 'knotword':
      return (
        <>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0" stopColor="#CBC3EC" />
              <stop offset="0.5" stopColor="#B7D7E8" />
              <stop offset="1" stopColor="#E8DDC2" />
            </linearGradient>
          </defs>
          <path d={KNOT} fill="none" stroke={`url(#${gradient})`} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" transform="translate(2.5 2)" />
          <path d={KNOT} fill="none" stroke="#FFFBF0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
        </>
      );
    // plop: 짙은 초록 아이콘 위, 물방울 친구와 퐁 하고 퍼지는 물결
    case 'plop':
      return (
        <>
          <Shape d={roundSquare(26, 26, 148, 44)} fill="#15231D" />
          <path d="M44 138 C44 124 156 124 156 138 C156 152 44 152 44 138 Z" fill="none" stroke="#A1E8CE" strokeWidth="3" opacity="0.45" />
          <path d="M66 138 C66 130 134 130 134 138 C134 146 66 146 66 138 Z" fill="none" stroke="#A1E8CE" strokeWidth="3" opacity="0.75" />
          <Shape
            d="M100 50 C118 50 126 64 126 74 C148 74 158 94 150 112 C156 138 126 154 104 140 C80 156 50 136 58 112 C42 96 56 70 78 72 C78 58 88 50 100 50 Z"
            fill="#A1E8CE"
            ink="#19392B"
          />
          <path d="M86 92 L86 104 M114 92 L114 104" stroke="#19392B" strokeWidth="8" strokeLinecap="round" />
        </>
      );
    // atlas: 세 번 접힌 지도 위, 카드에서 카드로 이어지는 길
    case 'atlas':
      return (
        <g transform="translate(-4 -6)">
          <g transform="translate(4 2.8)">
            <path d="M38 63 C52 58.5 66 53 80.5 48 C80 81 81 115 80 149 C66 153 52 157.5 38.5 162 C39 129 37.5 96 38 63 Z" fill="#3B3833" />
            <path d="M80.5 48 C94 52 107 56.5 120.5 61 C121 94 120 127 120.5 161 C107 156.5 93.5 153 80 149 C81 115 80 81 80.5 48 Z" fill="#2E2C28" />
            <path d="M120.5 61 C134 56 148 51.5 162 47 C161 80.5 162.5 114 161.5 148 C148 152 134 156.5 120.5 161 C120 127 121 94 120.5 61 Z" fill="#3B3833" />
          </g>
          <g fill="none" stroke="#EDE7DA" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M38 63 C52 58.5 66 53 80.5 48 C80 81 81 115 80 149 C66 153 52 157.5 38.5 162 C39 129 37.5 96 38 63 Z M80.5 48 C94 52 107 56.5 120.5 61 C121 94 120 127 120.5 161 C107 156.5 93.5 153 80 149 M120.5 61 C134 56 148 51.5 162 47 C161 80.5 162.5 114 161.5 148 C148 152 134 156.5 120.5 161 M35.5 64 L44 61 M157 148.5 L164.5 146.5"
              strokeWidth="4.6"
            />
            <path d="M60 128 C68 118 79 110 94 104 M106 98 C118 90 124 80 133 74.5 M100 107 C102 118 104 125 104 133" strokeWidth="3.6" />
          </g>
          <path d="M60 119.5 a8.5 8.5 0 1 0 0.1 0 Z M100 92.5 a8.5 8.5 0 1 0 0.1 0 Z M104 132 a6 6 0 1 0 0.1 0 Z" fill="#EDE7DA" />
          <Shape d="M142 57 C151 57 156 63.5 156 71 C156 78.5 150 84.5 142 84.5 C134 84.5 128 78.5 128 70.5 C128 63 133.5 57 142 57 Z" fill="#8FA6EC" w={4.6} />
        </g>
      );
    // FAll:ing: 분홍 기울어진 글자
    case 'falling':
      return (
        <>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F7B8E4" />
              <stop offset="1" stopColor="#E879C6" />
            </linearGradient>
          </defs>
          <g transform="translate(100 112) skewX(-10)">
            <text x="3" y="3" textAnchor="middle" fontFamily="var(--font-sans)" fontWeight="900" fontSize="54" fill={INK} letterSpacing="-2">
              Fall:ing
            </text>
            <text x="0" y="0" textAnchor="middle" fontFamily="var(--font-sans)" fontWeight="900" fontSize="54" fill={`url(#${gradient})`} stroke={INK} strokeWidth="2.6" paintOrder="stroke" letterSpacing="-2">
              Fall:ing
            </text>
          </g>
          <path d="M40 64 L64 58 M70 60 L120 52" stroke="#E879C6" strokeWidth="4" strokeLinecap="round" />
          <path d={spark(160, 60, 9)} fill="#F7B8E4" stroke={INK} strokeWidth="2.4" />
        </>
      );
    // OUCH!: 청록색 아이콘 위 하얀 십자
    case 'ouch':
      return (
        <>
          <Shape d={roundSquare(30, 30, 140, 36)} fill="#2FB5AE" />
          <Shape d="M88 58 L112 58 L112 88 L142 88 L142 112 L112 112 L112 142 L88 142 L88 112 L58 112 L58 88 L88 88 Z" fill="#F6F2E9" />
        </>
      );
    // 레시픽: 빨간 아이콘 위 김이 나는 그릇
    case 'recipick':
      return (
        <>
          <Shape d={roundSquare(30, 30, 140, 36)} fill="#EE5D4E" />
          <Shape d="M56 98 L144 98 C144 130 122 146 100 146 C78 146 56 130 56 98 Z" fill="#F6F2E9" />
          <path d="M84 84 C76 74 90 68 82 56 M104 84 C96 74 110 68 102 56 M124 84 C116 74 130 68 122 56" fill="none" stroke="#F6F2E9" strokeWidth="5" strokeLinecap="round" />
        </>
      );
    // 팀매니저: 파란 그라데이션으로 이어 그린 M
    case 'teammanager':
      return (
        <>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0.2" x2="1" y2="0.8">
              <stop stopColor="#555aff" />
              <stop offset=".6" stopColor="#6093ff" />
              <stop offset="1" stopColor="#79acff" />
            </linearGradient>
          </defs>
          <path transform="translate(20 48) scale(0.5)" d="M28 88L92 32 92 176 176 28 196 168 272 28 292 168" stroke={`url(#${gradient})`} strokeWidth="60" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    // 멋쟁이사자처럼: 공식 심볼 (주황색 각진 사자)
    case 'likelion':
      return (
        <g transform="translate(28 64) scale(1.2)">
          <Shape d="M0 0L34.85 21.8083V60H85.1583V45.9333H41.8833V0H0ZM85.15 0V21.8083L120 0H85.15Z" fill="#FF6A1A" w={3.2} />
        </g>
      );
  }
}

export default function ProjectLogo({ id, className, boil = false }: { id: LogoId; className?: string; boil?: boolean }) {
  return (
    <svg className={clsx('project-logo', id === 'knot' && 'knot-mark', className)} viewBox="0 0 200 200" aria-hidden="true">
      <g filter={boil ? 'url(#pencil-boil)' : 'url(#pencil-mark)'}>
        <Logo id={id} />
      </g>
    </svg>
  );
}

/** 다른 SVG 안에 그릴 때 */
export function ProjectLogoGroup({ id, transform, className }: { id: LogoId; transform?: string; className?: string }) {
  return (
    <g transform={transform} className={className} filter="url(#pencil)">
      <Logo id={id} />
    </g>
  );
}

export const isLogo = (v?: string): v is LogoId => !!v && (PROJECT_LOGOS as readonly string[]).includes(v);
