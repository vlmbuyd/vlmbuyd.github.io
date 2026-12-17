'use client';
/**
 * 첫 화면의 종이 한 장.
 * 어릴 적 종이에 그리던 게임을 연필로 그려 두었고, 누르면 주인공이 깃발까지 달려갑니다.
 */
import { useRef, useState } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import '@/styles/hero-sketch.css';

const ink = '#2a2824';
const blue = '#5b74d6';
const ochre = '#d9a640';
const rose = '#d27c84';
const coins = [
  { x: 186, y: 160, at: 25 },
  { x: 272, y: 118, at: 41 },
  { x: 332, y: 206, at: 57 },
];
const DURATION = 3600;

export default function HeroSketch() {
  const [state, setState] = useState<'idle' | 'playing' | 'clear'>('idle');
  const [got, setGot] = useState(0);
  const [round, setRound] = useState(0);
  const timers = useRef<number[]>([]);
  let n = 0;
  const i = () => vars({ '--i': n++ });

  const play = () => {
    timers.current.forEach(clearTimeout);
    setGot(0);
    setRound((r) => r + 1);
    setState('playing');
    coins.forEach((c, k) => {
      timers.current.push(window.setTimeout(() => setGot(k + 1), (DURATION * c.at) / 100));
    });
    timers.current.push(window.setTimeout(() => setState('clear'), DURATION * 0.66));
  };

  return (
    <figure className={clsx('hero-sketch', state !== 'idle' && 'is-playing', state === 'clear' && 'is-clear')} data-draw="">
      <div className="paper">
        <span className="tape tape--l" aria-hidden="true" />
        <span className="tape tape--r" aria-hidden="true" />
        <svg className="game" viewBox="0 0 400 300" role="img" aria-labelledby="sketch-title">
          <title id="sketch-title">연필로 그린 작은 게임: 주인공이 발판을 건너 깃발까지 가는 그림</title>
          <g filter="url(#pencil-boil)" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path className="draw" style={i()} pathLength={1} d="M58 74 Q56 56 76 58 Q84 40 104 48 Q122 40 126 60 Q144 62 138 78 Q120 84 96 80 Q70 84 58 74 Z" />
            <path className="draw" style={i()} pathLength={1} d="M300 40 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0" />
            <path className="draw" style={i()} pathLength={1} d="M300 14 L300 20 M300 60 L300 66 M274 40 L280 40 M320 40 L326 40 M282 22 L286 26 M314 54 L318 58 M318 22 L314 26 M282 58 L286 54" strokeWidth="1.8" />
            <path className="draw" style={i()} pathLength={1} d="M8 250 L124 250 L124 292" />
            <path className="draw" style={i()} pathLength={1} d="M158 292 L158 250 L394 250" />
            <path className="draw" style={i()} pathLength={1} d="M16 262 L30 276 M40 262 L54 276 M64 262 L78 276 M88 262 L102 276 M176 262 L190 276 M210 262 L224 276 M244 262 L258 276 M278 262 L292 276 M312 262 L326 276 M346 262 L360 276 M372 262 L386 276" strokeWidth="1.4" opacity="0.75" />
            <path className="draw" style={i()} pathLength={1} d="M150 190 L214 190 L214 200 L150 200 Z" />
            <path className="draw" style={i()} pathLength={1} d="M238 150 L304 150 L304 160 L238 160 Z" />
            <g className="enemy">
              <path className="draw" style={i()} pathLength={1} d="M214 250 Q214 226 230 226 Q246 226 246 250 Z" />
              <path d="M224 238 L224 240 M236 238 L236 240" strokeWidth="3" />
            </g>
            <path className="draw" style={i()} pathLength={1} d="M366 250 L366 156" />
            <path className="fill-in" style={i()} d="M366 158 L394 170 L366 182 Z" fill={rose} stroke="none" />
            <path className="draw" style={i()} pathLength={1} d="M366 158 L394 170 L366 182" />
            {coins.map((c, k) => (
              <g key={`${round}-${k}`} className={clsx('coin', got > k && 'got')}>
                <circle cx={c.x} cy={c.y} r="8" fill={ochre} stroke={ink} className="fill-in" />
                <path d={`M${c.x} ${c.y - 4} L${c.x} ${c.y + 4}`} strokeWidth="1.6" />
              </g>
            ))}
            <path className="trail draw" style={i()} pathLength={1} d="M60 214 L118 214 Q144 150 172 154 L202 154 Q226 96 262 114 L292 114 Q312 80 332 214" stroke={blue} strokeWidth="1.6" strokeDasharray="0.012 0.018" opacity="0.8" />
            <g className="hero" key={round}>
              <g className="hero-body">
                <circle cx="40" cy="216" r="9" fill="#f3eee3" />
                <path d="M40 225 L40 238 M40 229 L31 234 M40 229 L49 233" />
                <path className="legs legs-a" d="M40 238 L33 250 M40 238 L47 250" />
                <path className="legs legs-b" d="M40 238 L38 250 M40 238 L43 250" />
                <path d="M37 214 L37 215 M43 214 L43 215" strokeWidth="2.6" />
              </g>
            </g>
          </g>
          <text x="16" y="34" className="hand-text" fill={ink}>
            STAGE 1
          </text>
          <text x="16" y="56" className="hand-text small" fill={ink}>
            coin {got} / 3
          </text>
          <text x="318" y="140" className="hand-text clear" fill={blue}>
            CLEAR!
          </text>
        </svg>
        <button className="play" type="button" onClick={play} disabled={state === 'playing'} data-ph="hero_play">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 2.5 L13 8 L4 13.5 Z" />
          </svg>
          <span>{state === 'clear' ? '한 번 더' : '눌러서 플레이'}</span>
        </button>
      </div>
      <figcaption className="hand">
        <svg viewBox="0 0 60 40" aria-hidden="true">
          <path d="M6 34 C14 18 30 10 52 8 M44 2 L53 8 L45 15" />
        </svg>
        처음 만든 건 종이 위의 게임이었습니다
      </figcaption>
    </figure>
  );
}
