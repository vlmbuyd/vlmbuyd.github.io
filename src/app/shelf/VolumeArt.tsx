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
  'object-oriented': { paper: '#e9e0cb', accent: '#c4553e', art: Objects },
  network: { paper: '#b0cfcd', accent: '#2f7d86', art: Exchange },
  'system-design': { paper: '#c4c1da', accent: '#6a62a8', art: Layers },
  'velog-knot': { paper: '#efede8', accent: '#5f625e', art: Knot },
  'velog-react': { paper: '#b9d8e2', accent: '#2f8fb0', art: Atom },
  'react-async': { paper: '#ead0cb', accent: '#c4566a', art: Boundary },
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

// 원 안의 원. 오브젝트 표지의 구성을 빌려, 큰 테두리(시스템) 안에서 겹치는 원(객체)과 가로지르는 선(메시지)으로 다시 그렸습니다.
function Objects({ accent }: { accent: string }) {
  const thin = { strokeWidth: 2.1 };
  return (
    <>
      {/* 테두리 뒤를 가로지르는 두 띠 */}
      <path d="M-20 18 L32 -18 L330 330 L276 368 Z" fill="#7fa79b" fillOpacity="0.78" stroke="none" />
      <path d="M320 30 L338 66 L-18 338 L-36 300 Z" fill="#dcb768" fillOpacity="0.72" stroke="none" />
      <circle cx="150" cy="172" r="104" fill="#efe7d4" stroke="none" />
      {/* 겹치는 원들 */}
      <circle cx="122" cy="132" r="34" fill="#d99aa6" fillOpacity="0.85" stroke="none" />
      <circle cx="150" cy="140" r="30" fill={accent} fillOpacity="0.9" stroke="none" />
      <circle cx="198" cy="128" r="21" fill="#8c4a6c" fillOpacity="0.85" stroke="none" />
      <circle cx="146" cy="190" r="40" fill="#6d6a3e" fillOpacity="0.62" stroke="none" />
      <circle cx="196" cy="180" r="32" fill="#4f8f82" fillOpacity="0.8" stroke="none" />
      <circle cx="184" cy="214" r="25" fill="#e2c94f" fillOpacity="0.78" stroke="none" />
      <circle cx="120" cy="222" r="18" fill="#c8513b" fillOpacity="0.9" stroke="none" />
      <circle cx="138" cy="172" r="16" fill="#d8573d" strokeWidth="4" />
      <circle cx="92" cy="186" r="12" fill="#8fb59e" strokeWidth="3.4" />
      <circle cx="84" cy="154" r="10" fill="#c8513b" strokeWidth="3.4" />
      {/* 점처럼 작은 객체 */}
      <circle cx="138" cy="172" r="4.5" fill="#26231f" stroke="none" />
      <circle cx="176" cy="148" r="7" fill="#26231f" stroke="none" />
      <circle cx="207" cy="181" r="10" fill="#2c3f5c" stroke="none" />
      <circle cx="200" cy="226" r="6" fill="#26231f" stroke="none" />
      <circle cx="160" cy="236" r="4" fill="#c8513b" stroke="none" />
      <circle cx="230" cy="232" r="7" fill="#b9617a" stroke="none" />
      <circle cx="104" cy="248" r="9" fill="#d9846a" stroke="none" />
      <circle cx="160" cy="94" r="4.5" fill="#c8513b" stroke="none" />
      <circle cx="70" cy="204" r="4" fill="#3d4f8a" stroke="none" />
      {/* 객체 사이를 가로지르는 메시지 */}
      <path d="M70 160 L238 196 M86 118 L224 240 M108 102 L188 238 M214 100 L178 244 M66 196 L214 132" {...thin} />
      <path d="M160 92 L176 104 M164 86 L180 98 M240 176 L262 172 M238 184 L260 180 M196 236 L210 254 M202 232 L216 250" {...thin} />
      {/* 시스템의 경계 */}
      <circle cx="150" cy="172" r="104" fill="none" strokeWidth="11" />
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

// 점선 경계 안의 컴포넌트가 기다림과 실패를 직접 처리하지 않고, 경계가 로딩과 에러 화면을 대신 꺼내 줍니다
function Boundary({ accent }: { accent: string }) {
  return (
    <>
      <rect x="54" y="82" width="192" height="140" rx="16" strokeWidth="5" strokeDasharray="13 11" />
      <rect x="76" y="106" width="70" height="92" rx="8" fill={accent} />
      <path d="M90 128h42M90 148h42M90 168h26" stroke="#f6ece9" strokeWidth="5" />
      <path d="M154 132l18-6m-7-6 7 6-5 7M154 172l18 6m-5-7 5 7-7 6" strokeWidth="4.5" />
      <path d="M198 108a16 16 0 1 1-16 16" strokeWidth="5.5" />
      <path d="M196 102l3 6-6 3" strokeWidth="4.5" />
      <path d="M198 160l19 33h-38z" fill="#f6ece9" strokeWidth="5" />
      <path d="M198 172v9M198 187v.5" strokeWidth="4.5" />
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
