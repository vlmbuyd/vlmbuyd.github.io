import type { ComponentType } from 'react';
import BookCoverSketch from '@/components/BookCoverSketch';
import s from './library.module.css';

/**
 * 서가의 표지. 단색 종이에 주제를 나타내는 연필 기호 하나만 그립니다.
 * 색은 종이 한 가지와 포인트 한 가지만 씁니다.
 */
type Study = { paper: string; accent: string; art: ComponentType<{ accent: string }> };

const studies: Partial<Record<string, Study>> = {
  javascript: { paper: '#e6cf9f', accent: '#c9962f', art: EventLoop },
  typescript: { paper: '#b6c6e6', accent: '#3d6fc0', art: Generic },
  functional: { paper: '#c6d3b6', accent: '#5f9a7a', art: Pipe },
  'object-oriented': { paper: '#eadfc6', accent: '#c46a4f', art: Objects },
  network: { paper: '#b0cfcd', accent: '#2f7d86', art: Exchange },
  'system-design': { paper: '#c4c1da', accent: '#6a62a8', art: Layers },
  'velog-knot': { paper: '#efede8', accent: '#5f625e', art: Knot },
  'velog-react': { paper: '#b9d8e2', accent: '#2f8fb0', art: Atom },
};

export default function VolumeArt({ id }: { id: string }) {
  const { paper, accent, art: Sketch } = studies[id] ?? { paper: '#ded1b3', accent: '#a0763a', art: Notebook };
  return (
    <div className={s.volumeArt} aria-hidden="true">
      <svg viewBox="0 0 300 400">
        <rect width="300" height="400" fill={paper} />
        <g stroke="#26231f" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <BookCoverSketch>
            <Sketch accent={accent} />
          </BookCoverSketch>
        </g>
      </svg>
    </div>
  );
}

// 큐와 스택 사이를 도는 이벤트 루프
function EventLoop({ accent }: { accent: string }) {
  return (
    <>
      <rect x="133" y="152" width="34" height="34" rx="5" fill={accent} />
      <path d="M94 169a56 56 0 0 1 94-41M174 113l15 16-21 4" />
      <path d="M206 169a56 56 0 0 1-94 41M126 225l-15-16 21-4" />
    </>
  );
}

// < T >
function Generic({ accent }: { accent: string }) {
  return (
    <>
      <path d="M96 128l-42 41 42 41M204 128l42 41-42 41" />
      <path d="M120 134h60v17h-21v60h-18v-60h-21z" fill={accent} strokeWidth="5" />
    </>
  );
}

// f → g → h
function Pipe({ accent }: { accent: string }) {
  return (
    <>
      <circle cx="78" cy="169" r="20" />
      <circle cx="150" cy="169" r="20" fill={accent} />
      <circle cx="222" cy="169" r="20" />
      <path d="M103 169h22m-8-8 8 8-8 8M175 169h22m-8-8 8 8-8 8" strokeWidth="5" />
    </>
  );
}

// 메시지를 주고받는 두 객체
function Objects({ accent }: { accent: string }) {
  // 책의 중심 생각: 객체는 메시지를 주고받으며 협력합니다. 세 객체가 메시지를 건네는 장면입니다.
  return (
    <>
      <rect x="54" y="96" width="78" height="64" rx="14" />
      <circle cx="214" cy="140" r="36" fill={accent} />
      <path d="M118 236l34-58 34 58z" />
      <path d="M140 118c22-14 40-14 54-4" strokeWidth="5" />
      <path d="M186 104l10 10-13 5" strokeWidth="5" />
      <path d="M202 184c-4 20-14 32-30 40" strokeWidth="5" />
      <path d="M168 212l4 14 12-6" strokeWidth="5" />
      <path d="M118 214c-22-4-34-18-38-40" strokeWidth="5" />
      <path d="M72 182l8-10 9 9" strokeWidth="5" />
      <path d="M74 120h38M74 138h22" strokeWidth="4.5" />
    </>
  );
}

// 요청과 응답
function Exchange({ accent }: { accent: string }) {
  return (
    <>
      <rect x="50" y="134" width="72" height="58" rx="7" />
      <path d="M68 210h36" />
      <rect x="180" y="116" width="72" height="96" rx="7" fill={accent} />
      <path d="M196 142h40M196 164h40M196 186h40" stroke="#f3ecdc" strokeWidth="5" />
      <path d="M132 150h36m-10-9 10 9-10 9M168 178h-36m10-9-10 9 10 9" strokeWidth="5" />
    </>
  );
}

// 쌓인 계층
function Layers({ accent }: { accent: string }) {
  return (
    <>
      <path d="M86 134l64-28 64 28-64 28z" fill={accent} />
      <path d="M86 172l64 28 64-28M86 210l64 28 64-28" />
    </>
  );
}

const KNOT_MARK = 'M121.008 207.339C134.346 207.339 145.016 218.007 145.016 231.342V283.792C145.016 297.572 134.346 309.129 121.008 309.129C107.67 309.129 97 298.016 97 284.237V231.786C97 218.007 107.67 207.339 121.008 207.339ZM184.14 162C198.367 162 209.482 173.112 209.482 187.336V323.797C209.482 338.021 198.367 349.578 184.14 349.578C169.913 349.578 158.354 338.021 158.354 323.797V187.781C158.354 173.557 169.913 162 184.14 162ZM311.294 208.672H394.878C405.993 208.672 414.44 217.118 414.44 228.23C414.44 239.343 405.993 247.788 394.878 247.788H311.294C300.179 247.788 291.732 239.343 291.732 228.23C291.732 217.118 300.179 208.672 311.294 208.672ZM245.05 215.34C258.832 215.34 269.058 225.563 269.058 239.343C269.058 249.122 270.392 256.678 277.505 262.901C284.174 268.68 293.066 270.902 301.513 270.458C310.405 270.013 314.851 266.902 324.187 266.902H394.878C405.993 266.902 414.44 275.347 414.44 286.459C414.44 297.572 405.993 306.017 394.878 306.017H323.743C315.296 306.017 309.071 303.795 303.292 299.35C296.178 294.016 291.288 287.793 283.729 287.348C275.727 286.459 269.947 289.126 267.279 294.905C264.612 301.572 262.833 307.351 257.498 312.24C253.497 315.796 249.496 317.574 243.716 317.574C230.378 317.574 220.597 306.462 220.597 293.127V240.232C220.597 226.452 231.267 215.34 245.05 215.34Z';

// knot 로고를 실제 로고처럼 회색 그라데이션으로 칠하고, 윤곽선은 연하게만 남깁니다.
function Knot({ accent }: { accent: string }) {
  return (
    <>
      <defs>
        <linearGradient id="knot-cover-ink" x1="97" y1="162" x2="414" y2="350" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8b8e89" />
          <stop offset="0.45" stopColor={accent} />
          <stop offset="0.7" stopColor="#4f524e" />
          <stop offset="1" stopColor="#868983" />
        </linearGradient>
      </defs>
      <path d={KNOT_MARK} transform="translate(-3 18) scale(.6)" fill="url(#knot-cover-ink)" stroke="#3a3c39" strokeOpacity="0.35" strokeWidth="3" />
    </>
  );
}

// 원자
function Atom({ accent }: { accent: string }) {
  return (
    <>
      <ellipse cx="150" cy="170" rx="80" ry="28" strokeWidth="5.5" />
      <ellipse cx="150" cy="170" rx="80" ry="28" strokeWidth="5.5" transform="rotate(60 150 170)" />
      <ellipse cx="150" cy="170" rx="80" ry="28" strokeWidth="5.5" transform="rotate(120 150 170)" />
      <circle cx="150" cy="170" r="11" fill={accent} strokeWidth="5" />
    </>
  );
}

// 줄 쳐진 공책
function Notebook({ accent }: { accent: string }) {
  return (
    <>
      <rect x="92" y="108" width="116" height="140" rx="8" />
      <path d="M112 144h76M112 170h76M112 196h48" strokeWidth="5" />
      <path d="M92 108v140" stroke={accent} />
    </>
  );
}
