/**
 * 프로젝트 로고를 연필 그림 톤으로 다시 그린 것.
 * 원래 로고의 모양과 색은 그대로 알아볼 수 있게 두고, 선은 흔들리고 면은 색연필로 칠한 느낌만 입혔습니다.
 * 면은 선에서 살짝 어긋나게 찍고, 그 위에 빗금을 한 겹 더 올립니다.
 */
import clsx from 'clsx';

export const PROJECT_LOGOS = ['knot', 'knotword', 'plop', 'hanjari', 'falling', 'ouch', 'recipick', 'likelion'] as const;
export type LogoId = (typeof PROJECT_LOGOS)[number];

const INK = '#1C1B19';

/** knot 앱 아이콘: 기둥 두 개와 매듭 줄기. 실제 아이콘(512 좌표)의 모양을 그대로 따릅니다. */
const KNOT_MARK =
  'M121.008 207.339C134.346 207.339 145.016 218.007 145.016 231.342V283.792C145.016 297.572 134.346 309.129 121.008 309.129C107.67 309.129 97 298.016 97 284.237V231.786C97 218.007 107.67 207.339 121.008 207.339ZM184.14 162C198.367 162 209.482 173.112 209.482 187.336V323.797C209.482 338.021 198.367 349.578 184.14 349.578C169.913 349.578 158.354 338.021 158.354 323.797V187.781C158.354 173.557 169.913 162 184.14 162ZM311.294 208.672H394.878C405.993 208.672 414.44 217.118 414.44 228.23C414.44 239.343 405.993 247.788 394.878 247.788H311.294C300.179 247.788 291.732 239.343 291.732 228.23C291.732 217.118 300.179 208.672 311.294 208.672ZM245.05 215.34C258.832 215.34 269.058 225.563 269.058 239.343C269.058 249.122 270.392 256.678 277.505 262.901C284.174 268.68 293.066 270.902 301.513 270.458C310.405 270.013 314.851 266.902 324.187 266.902H394.878C405.993 266.902 414.44 275.347 414.44 286.459C414.44 297.572 405.993 306.017 394.878 306.017H323.743C315.296 306.017 309.071 303.795 303.292 299.35C296.178 294.016 291.288 287.793 283.729 287.348C275.727 286.459 269.947 289.126 267.279 294.905C264.612 301.572 262.833 307.351 257.498 312.24C253.497 315.796 249.496 317.574 243.716 317.574C230.378 317.574 220.597 306.462 220.597 293.127V240.232C220.597 226.452 231.267 215.34 245.05 215.34Z';

/** knot 손글씨: k 기둥, k 고리, n, o, t 순서로 이어지는 한 획 + t 가로획 */
const KNOT =
  'M38 56 C34 84 30 112 26 142 ' +
  'M30 118 C42 98 62 90 60 104 C58 116 40 118 36 116 C48 122 56 132 64 138 C68 141 72 138 75 133 ' +
  'C77 122 79 112 81 104 C83 118 82 128 81 138 C85 120 93 104 103 104 C112 104 110 122 110 135 C111 140 116 140 120 134 ' +
  'C122 120 128 106 140 106 C152 106 154 128 142 136 C132 142 124 132 130 118 C136 110 146 112 154 113 ' +
  'M166 64 C166 90 163 116 160 142 C160 146 166 146 170 141 ' +
  'M146 96 C160 92 174 88 186 82';

/** 칠한 면(살짝 어긋남) + 빗금 + 테두리 한 벌 */
function Shape({ d, fill, ink = INK, w = 4, hatch = true }: { d: string; fill: string; ink?: string; w?: number; hatch?: boolean }) {
  return (
    <>
      <path d={d} fill={fill} transform="translate(3 2.4)" />
      {hatch && <path d={d} fill="url(#hatch)" opacity="0.28" transform="translate(3 2.4)" />}
      <path d={d} fill="none" stroke={ink} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}

const pill = (x: number, y: number, w: number, h: number) => {
  const r = Math.min(w, h) / 2;
  return `M${x + r} ${y} L${x + w - r} ${y} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} L${x + r} ${y + h} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
};
const roundSquare = (x: number, y: number, s: number, r: number) =>
  `M${x + r} ${y} L${x + s - r} ${y + 1} Q${x + s} ${y} ${x + s} ${y + r} L${x + s - 1} ${y + s - r} Q${x + s} ${y + s} ${x + s - r} ${y + s} L${x + r} ${y + s - 1} Q${x} ${y + s} ${x} ${y + s - r} L${x + 1} ${y + r} Q${x} ${y} ${x + r} ${y} Z`;
const spark = (cx: number, cy: number, r: number) => {
  const k = r * 0.2;
  return `M${cx} ${cy - r} C${cx + k} ${cy - k} ${cx + k} ${cy - k} ${cx + r} ${cy} C${cx + k} ${cy + k} ${cx + k} ${cy + k} ${cx} ${cy + r} C${cx - k} ${cy + k} ${cx - k} ${cy + k} ${cx - r} ${cy} C${cx - k} ${cy - k} ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
};

function Logo({ id }: { id: LogoId }) {
  switch (id) {
    // knot: 실제 앱 아이콘. 크림색 판 위에 회색 연필로 칠한 기둥과 매듭 줄기.
    case 'knot':
      return (
        <>
          <Shape d={roundSquare(30, 30, 140, 36)} fill="#FAF9F7" ink={INK} hatch={false} />
          <g transform="translate(100 100) scale(0.4) translate(-255.7 -255.8)">
            <path d={KNOT_MARK} fill="#6B706C" transform="translate(7 6)" />
            <path d={KNOT_MARK} fill="url(#hatch)" opacity="0.3" transform="translate(7 6)" />
            <path d={KNOT_MARK} fill="none" stroke={INK} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        </>
      );
    // knot 워드마크: 실제 랜딩의 손글씨. 알갱이가 모여 글씨가 되는 느낌을 점선 획으로 살렸습니다.
    case 'knotword':
      return (
        <>
          <defs>
            <linearGradient id="knot-sheen" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0" stopColor="#CBC3EC" />
              <stop offset="0.5" stopColor="#B7D7E8" />
              <stop offset="1" stopColor="#E8DDC2" />
            </linearGradient>
          </defs>
          <path d={KNOT} fill="none" stroke="url(#knot-sheen)" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" transform="translate(2.5 2)" />
          <path d={KNOT} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 4.2" />
          <path d={KNOT} fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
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
            hatch={false}
          />
          <path d="M86 92 L86 104 M114 92 L114 104" stroke="#19392B" strokeWidth="8" strokeLinecap="round" />
        </>
      );
    // 한자리: 남색 앱 아이콘 위, 한 붓으로 그린 고리와 반짝이 둘
    case 'hanjari':
      return (
        <>
          <Shape d={roundSquare(22, 22, 156, 40)} fill="#1B2F5B" />
          <path
            d="M68 124 C56 108 70 92 84 100 C98 108 88 130 76 124 C66 118 78 94 92 78 C106 62 128 62 134 80 C140 98 132 120 124 138"
            fill="none"
            stroke="#F6F2E9"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d={spark(68, 66, 11)} fill="#F6F2E9" />
          <path d={spark(130, 150, 16)} fill="#F6F2E9" />
        </>
      );
    // FAll:ing: 분홍 기울어진 글자
    case 'falling':
      return (
        <>
          <defs>
            <linearGradient id="falling-pink" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F7B8E4" />
              <stop offset="1" stopColor="#E879C6" />
            </linearGradient>
          </defs>
          <g transform="translate(100 112) skewX(-10)">
            <text x="3" y="3" textAnchor="middle" fontFamily="var(--font-sans)" fontWeight="900" fontSize="54" fill={INK} letterSpacing="-2">
              Fall:ing
            </text>
            <text x="0" y="0" textAnchor="middle" fontFamily="var(--font-sans)" fontWeight="900" fontSize="54" fill="url(#falling-pink)" stroke={INK} strokeWidth="2.6" paintOrder="stroke" letterSpacing="-2">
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
          <Shape d="M88 58 L112 58 L112 88 L142 88 L142 112 L112 112 L112 142 L88 142 L88 112 L58 112 L58 88 L88 88 Z" fill="#F6F2E9" hatch={false} />
        </>
      );
    // 레시픽: 빨간 아이콘 위 김이 나는 그릇
    case 'recipick':
      return (
        <>
          <Shape d={roundSquare(30, 30, 140, 36)} fill="#EE5D4E" />
          <Shape d="M56 98 L144 98 C144 130 122 146 100 146 C78 146 56 130 56 98 Z" fill="#F6F2E9" hatch={false} />
          <path d="M84 84 C76 74 90 68 82 56 M104 84 C96 74 110 68 102 56 M124 84 C116 74 130 68 122 56" fill="none" stroke="#F6F2E9" strokeWidth="5" strokeLinecap="round" />
        </>
      );
    // 멋쟁이사자처럼: 계단처럼 꺾인 주황 기호와 하얀 깃발
    case 'likelion':
      return (
        <>
          <Shape d="M34 58 L80 58 L104 82 L104 128 L156 128 L156 156 L76 156 L76 94 L60 78 L34 78 Z" fill="#F08A24" />
          <Shape d="M126 58 L170 50 L132 90 Z" fill="#F6F2E9" hatch={false} />
        </>
      );
  }
}

export default function ProjectLogo({ id, className, boil = false }: { id: LogoId; className?: string; boil?: boolean }) {
  return (
    <svg className={clsx('project-logo', className)} viewBox="0 0 200 200" aria-hidden="true">
      <g filter={boil ? 'url(#pencil-boil)' : 'url(#pencil)'}>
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
