import type { ComponentType } from 'react';
import BookCoverSketch from '@/components/BookCoverSketch';
import { blobPath, rng } from '@/lib/hash';
import s from './library.module.css';

type Study = { paper: string; art: ComponentType };

const studies: Partial<Record<string, Study>> = {
  javascript: { paper: '#ebcfa1', art: EventLoop },
  typescript: { paper: '#a9bfed', art: Generic },
  functional: { paper: '#c2d3b2', art: CompositionPipe },
  'object-oriented': { paper: '#f6ebd3', art: Composition },
  network: { paper: '#a0cfcf', art: HttpExchange },
  'velog-knot': { paper: '#d6cde9', art: Knot },
  'velog-react': { paper: '#b2deeb', art: ReactAtom },
  'system-design': { paper: '#bbb7d7', art: Architecture },
};

export default function VolumeArt({ id }: { id: string }) {
  const { paper, art: Sketch } = studies[id] ?? { paper: '#ded1b3', art: Notebook };
  const hatch = blobPath(148, 162, 132, 108, rng(id), 8);
  return (
    <div className={s.volumeArt} aria-hidden="true">
      <svg viewBox="0 0 300 400">
        <rect width="300" height="400" fill={paper} />
        <g stroke="#242321" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={hatch} fill="url(#hatch)" stroke="none" opacity="0.7" filter="url(#pencil)" />
          <path d="M26 116V128M20 122H32M265 198V205M262 202H269" opacity="0.7" strokeWidth="2.8" />
          <g transform="translate(32 72)">
            <BookCoverSketch>
              <Sketch />
            </BookCoverSketch>
          </g>
        </g>
      </svg>
    </div>
  );
}

// 큐에서 꺼낸 일을 스택에 쌓는 자바스크립트 이벤트 루프.
function EventLoop() {
  return (
    <g transform="rotate(-7 118 93)">
      <path d="M43 96C35 33 104 3 156 30M137 10L159 31 132 39" strokeWidth="6" />
      <path d="M193 84C212 146 144 185 84 159M101 179L80 158 108 148" stroke="#775023" strokeWidth="6" />
      <g fill="#fff5d5">
        <path d="M54 120l6-60 89-2-7 70z" />
        <path d="M69 127l2-73 92 1-2 77z" />
      </g>
      <path d="M86 46l90 3-4 74-89-3z" fill="#f8c443" />
      <path d="M117 72l-1 25q-1 17-15 7m54-28c-9-11-29-2-19 7 6 5 22 6 19 17-2 9-16 11-24 2" strokeWidth="7" />
      <circle cx="185" cy="50" r="9" fill="#846092" />
      <circle cx="51" cy="138" r="9" fill="#fff6dd" />
    </g>
  );
}

// 서로 다른 모양을 같은 타입 매개변수에 넣는다.
function Generic() {
  return (
    <g transform="rotate(4 118 92)">
      <path d="M33 99L116 25 205 100 118 162Z" strokeDasharray="4 10" strokeWidth="3.5" />
      <circle cx="119" cy="27" r="17" fill="#fff1c9" />
      <path d="M76 151l-36 4 14-33z" fill="#ce7972" />
      <path d="M163 128l34-5 4 33-34 5z" fill="#f4efdd" />
      <path d="M73 60L32 92l42 27m91-59 39 28-39 30" strokeWidth="9" stroke="#17497b" />
      <path d="M86 58l66-1v16h-24l-2 51-17 2 1-52H86z" fill="#357ac8" />
      <circle cx="118" cy="158" r="6" fill="#183c76" />
    </g>
  );
}

function CompositionPipe() {
  return (
    <g transform="rotate(-8 117 86)">
      <path d="M13 97q107-11 208-2M207 80l16 16-17 13" strokeWidth="4" />
      <g fill="#f4ca67">
        <circle cx="28" cy="66" r="9" />
        <circle cx="46" cy="93" r="10" />
        <circle cx="21" cy="120" r="8" />
      </g>
      <path d="M75 58l42-28 47 25-45 33z" fill="#f5f0d9" />
      <path d="M75 58l44 30 45-33-1 78-44 24-44-23z" fill="#66aa8a" />
      <path d="M74 58l45 30v69l-45-23z" fill="#d6e4be" />
      <path d="M88 85q9 3 12 21l10 30m-11-30-14 15" strokeWidth="5" />
      <path d="M134 110l13-8m-13 19 13-8" stroke="#fdf0cd" />
      <path d="M184 61l15-11 11 15-16 10zM175 125l12-11 12 12-11 12z" fill="#688bc4" />
    </g>
  );
}

function Composition() {
  return (
    <>
      <g stroke="none">
        <path d="M6 151L194 -1H236L42 177Z" fill="#eab721" />
        <path d="M-6 24L23 -3L241 145L212 176Z" fill="#32915f" />
        <g fillOpacity="0.8">
          <circle cx="89" cy="62" r="39" fill="#d44f47" />
          <circle cx="153" cy="84" r="43" fill="#36995b" />
          <circle cx="109" cy="115" r="47" fill="#ec7991" />
          <circle cx="120" cy="91" r="31" fill="#ffca14" />
          <circle cx="132" cy="37" r="17" fill="#ef9570" />
          <circle cx="166" cy="131" r="16" fill="#ad3464" />
        </g>
      </g>
      <ellipse cx="120" cy="90" rx="79" ry="79" stroke="#141317" strokeWidth="11" />
      <path d="M10 135L229 53M67 9L176 166M51 164L171 21M179 29L150 163M83 144L143 23" strokeWidth="2.4" />
      <circle cx="146" cy="69" r="24" strokeWidth="2.4" />
    </>
  );
}

function HttpExchange() {
  return (
    <g transform="rotate(-4 118 90)">
      <path d="M11 59L93 57l-2 69-81-1z" fill="#fff7df" />
      <path d="M11 76l81-1m-69-9h2m10 0h2" />
      <g stroke="#1e6080" strokeWidth="3.5">
        <circle cx="51" cy="100" r="17" fill="#a1d5db" />
        <ellipse cx="51" cy="100" rx="7" ry="17" />
        <path d="M35 100h32" />
      </g>
      {[0, 27, 54].map((dy) => (
        <g key={dy} transform={`translate(0 ${dy})`}>
          <path d="M156 48h66l-1 26-65 1z" fill="#507caa" />
          <path d="M165 62h19m25-1h2" stroke="#fff8df" />
        </g>
      ))}
      <path d="M60 41Q109-5 175 27l-18 5m18-5-9-15" />
      <path d="M177 141Q122 180 56 145l9 17m-9-17 18-3" stroke="#1c5b70" />
      <g stroke="none" fill="#1b3640" fontSize="22" fontWeight="700" fontFamily="var(--font-mono)">
        <text x="103" y="80">
          GET
        </text>
        <text x="104" y="118" fill="#24584a">
          200
        </text>
      </g>
    </g>
  );
}

function Knot() {
  return (
    <g transform="rotate(-5 118 88)">
      <path d="M30 71l-1 46m42-91-1 123" stroke="#665485" strokeWidth="30" />
      <path d="M112 65v52m1-17c28 0 21 17 51 17l50-1" stroke="#296679" strokeWidth="29" />
      <path d="M156 72l57-1" stroke="#57705c" strokeWidth="25" />
      <path d="M24 73l-1 36m41-81-1 104m43-61v38m54-41h37m-58 39q5 6 32 5l37-1" stroke="#f6e9db" strokeWidth="3.2" opacity=".7" />
    </g>
  );
}

function ReactAtom() {
  return (
    <g transform="rotate(-9 118 91)" stroke="#1b516b" strokeWidth="6.5">
      {[0, 60, 120].map((angle) => (
        <ellipse key={angle} transform={`rotate(${angle} 118 91)`} cx="118" cy="91" rx="93" ry="34" />
      ))}
      <circle cx="118" cy="91" r="16" fill="#1aa0c8" strokeWidth="4" />
      <path d="M111 87q3-5 9-4" stroke="#fff7dc" strokeWidth="3" />
    </g>
  );
}

function Architecture() {
  return (
    <>
      <path d="M54 106V71H181V102M119 49V105" stroke="#4a5285" strokeDasharray="5 7" />
      <path d="M87 47V25L121 8 156 25V47L121 65Z" fill="#e9c07b" />
      <path d="M88 25L122 41 156 25M122 41L121 65" />
      {[51, 120, 189].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 126 : 110})`}>
          <path d="M-30 0L0 -16 30 0V31L0 47 -30 31Z" fill={['#87ab9e', '#8b99d5', '#d99882'][i]} />
          <path d="M-29 0L0 14 30 0M0 14V45" />
          <path d="M-22 15L-9 22M-22 24L-9 30" stroke="#fff1dc" strokeWidth="3.4" />
        </g>
      ))}
    </>
  );
}

function Notebook() {
  return <path d="M41 42Q77 37 121 57Q164 37 197 42V140Q159 136 121 152Q80 136 41 140ZM121 57V152" fill="#fffcec" />;
}
