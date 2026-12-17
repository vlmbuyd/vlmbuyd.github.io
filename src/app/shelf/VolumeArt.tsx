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
  'velog-knot': { paper: '#d5cde4', accent: '#7b64a8', art: Knot },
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
  return (
    <>
      <rect x="62" y="118" width="96" height="72" rx="12" />
      <rect x="142" y="166" width="96" height="72" rx="12" fill={accent} />
      <path d="M86 146h46M86 164h28M166 194h46M166 212h28" strokeWidth="5" />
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

// 한 번 묶인 매듭
function Knot({ accent }: { accent: string }) {
  return (
    <>
      <path d="M58 214c30-4 52-18 70-46 20-32 56-40 74-18 18 22 2 58-30 58s-48-36-30-62c16-24 50-30 84-26" />
      <circle cx="58" cy="214" r="8" fill={accent} strokeWidth="5" />
      <circle cx="226" cy="120" r="8" fill={accent} strokeWidth="5" />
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
