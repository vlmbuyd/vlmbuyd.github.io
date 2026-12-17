import type { STORY_PAGES } from '@/data/resume';
import s from './StoryBook.module.css';

type Art = (typeof STORY_PAGES)[number]['art'];
const blue = 'var(--accent)';
const paper = 'var(--bg)';
const wash = 'var(--sketch-wash)';

function Spark({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path style={{ animationDelay: `-${x / 91}s` }} className={s.spark} fill={blue} stroke={blue} d="M0-13Q1-2 11 0Q1 1 0 13Q-1 1-11 0Q-1-1 0-13Z" />
    </g>
  );
}

function Friend({ other = false }: { other?: boolean }) {
  return (
    <>
      <path d="M-57 88Q-53 28-14 29L16 31Q57 39 63 91" fill={other ? paper : wash} />
      <path d="M-17 33Q-5 63 17 33M-24 37Q-9 72 24 36" />
      <path d="M-43-13C-39-66 38-61 46-13Q55 31 12 36Q-23 41-36 17C-53 19-58-3-43-4Z" fill={paper} />
      {other ? (
        <path d="M-43 3Q-68-27-42-40Q-44-59-23-52Q-12-73 6-55Q23-63 31-47Q57-53 50-29Q65-14 44-2Q34-8 31-24Q25-12 10-16Q3-6-14-16Q-28 0-36-10Z" fill={wash} />
      ) : (
        <>
          <path d="M-46-2Q-64-54-13-58Q28-65 48-32L57-10Q44-9 26-23L33-9Q16-8 3-21L9-8Q-11-9-22-23Q-21-5-37 3Z" fill={wash} />
          <path d="M-11-58q-8-20-23-19M-9-58q0-15 12-16M-35-25l4-8m3 10 3-7" />
        </>
      )}
      <path strokeWidth="5" d="M-10 3v4M23 1v4" />
      <path d="M1 15q7 10 16-1" />
      <path d="M-24 11l-2 6m8-6-2 5m52-9-1 6m6-6-1 5" stroke={blue} strokeWidth="2.6" />
    </>
  );
}

function Friends() {
  return (
    <>
      <g transform="translate(188 133) rotate(9)">
        <Friend />
      </g>
      <g transform="translate(363 145) scale(-.91 .91) rotate(10)">
        <Friend other />
      </g>
      <path d="M37 232q233-8 476-1m-493 4 8-1m492-3h12" />
      <path d="M128 227q-7-21 20-24l29 9c13-4 25 2 27 14l-6 8-57-3zm228 5c-5-16 12-24 26-19l18-6q27 2 22 23z" fill={paper} />
      <path d="M182 234l-2-8m11 8-1-8m184-3-2 9m-8-8-1 6" />
      <path stroke={blue} d="M251 68l-7-17m22 14 2-20m11 27 12-16" />
    </>
  );
}

function Board() {
  return (
    <>
      <Friends />
      <path d="M90 339l337 35 50-83" strokeWidth="11" opacity=".17" />
      <path d="M82 339l70-97 326 21-55 108Z" fill={paper} />
      <path d="M154 246l318 20M92 335l326 31" strokeWidth="1.6" opacity=".5" />
      <path d="M152 315q25-50 70-23t56 5q28-35 64-7t69-7" stroke={blue} strokeDasharray="5 9" strokeWidth="4" />
      {[
        [157, 309],
        [198, 282],
        [248, 302],
        [302, 282],
        [354, 298],
        [406, 288],
      ].map(([x, y], i) => (
        <ellipse key={x} cx={x} cy={y} rx="15" ry="8" fill={i % 2 ? wash : paper} />
      ))}
      <path d="M146 310l4-22q-14-15 4-21 18 1 7 20l8 23q-10 8-23 0Z" fill={blue} />
      <path d="M406 287l1-53 31 12-31 12" fill={blue} />
      <g transform="translate(63 273) rotate(-14)">
        <path d="M-25-11 0-23 22-10 21 17-3 29-26 15Z" fill={paper} />
        <path d="M-25-11-2 3 22-10M-2 3v25" />
        <path d="M0-10h1M-18 1h1m5 13h1m16-4h1m5-3h1m5-3h1" strokeWidth="5" />
      </g>
      <g transform="translate(279 345) rotate(-16)">
        <path d="M0 0l25-11h108q10 10 0 21H25Z" fill={paper} />
        <path d="M25-11h89v21H25z" fill={blue} />
        <path d="M26 0h86m8-10v20M3 0h8" />
      </g>
      <path d="M47 316q8 18 23 21m-15-25q5 12 14 14m401-25-9 18m16-14-5 9" strokeWidth="2" />
    </>
  );
}

function Pencil({ x, y, angle, tone = blue }: { x: number; y: number; angle: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d="M0 0l25-11h108q10 10 0 21H25Z" fill={paper} />
      <path d="M25-11h89v21H25z" fill={tone} />
      <path d="M26 0h86m8-10v20M3 0h8" />
    </g>
  );
}

/** 종이 한 장 위에서 두 자루의 연필이 각자 긋던 선이 가운데서 만나 하나의 모양이 됩니다. */
function Together() {
  return (
    <>
      <g transform="rotate(-4 275 212)">
        <path d="M104 330l338-4-4-212" opacity=".16" strokeWidth="12" />
        <path d="M92 104q170-5 343 0l4 214q-172 5-345 1Z" fill={paper} />
        <path d="M128 150q60-8 118 12" opacity=".5" />
        <path d="M134 282q90 8 150-6" opacity=".5" />
      </g>
      <path className={s.draw} pathLength={1} d="M150 268C150 196 196 168 262 196" />
      <path className={s.draw} style={{ animationDelay: '0.35s' }} pathLength={1} stroke={blue} strokeWidth="4.5" d="M392 152C396 222 352 248 288 214" />
      <path d="M262 196q14 4 26 18" strokeDasharray="3 7" />
      <g transform="translate(276 205)">
        <path className={s.spark} fill={blue} stroke={blue} d="M0-15Q1-2 13 0Q1 1 0 15Q-1 1-13 0Q-1-1 0-15Z" />
      </g>
      <Pencil x={150} y={268} angle={112} tone="var(--sketch-wash)" />
      <Pencil x={392} y={152} angle={-68} />
    </>
  );
}

/** 만든 것을 들고 나가 한 사람에게 직접 건네는 장면 */
function Street() {
  return (
    <>
      <path d="M36 318q240-8 480 0" />
      <path d="M70 332h120m140 0h150" opacity=".45" />
      <g transform="translate(168 228) rotate(4)">
        <Friend />
      </g>
      <g transform="translate(398 236) scale(-.94 .94) rotate(6)">
        <Friend other />
      </g>
      <path d="M210 280q22-10 48-24" />
      <g transform="translate(262 196) rotate(-9)">
        <path d="M0 6q0-8 8-8h38q8 0 8 8v76q0 8-8 8H8q-8 0-8-8Z" fill={paper} />
        <path d="M7 14h40v58H7Z" fill="var(--sketch-wash)" />
        <path d="M14 28h24m-24 10h16" stroke={blue} strokeWidth="3" />
        <path d="M22 82h10" />
      </g>
      <path d="M346 278q-24-8-40-20" />
      <path d="M418 92q-4-36 30-36 34-1 35 22 1 24-31 22l-16 12 2-13q-17-1-20-7Z" fill={paper} />
      <path d="M449 70v12m0 9v.5" stroke={blue} strokeWidth="5" />
      <path d="M392 108l-10-10m18 2 2-12" stroke={blue} />
    </>
  );
}

function Study() {
  return (
    <>
      <path d="M54 116L230 85l44 34 33-28 159 16 38 217-181-7-36 11-45-13-180 18Z" fill={paper} />
      <path d="M64 103l160-28q34 1 49 24 28-25 52-25l133 20 27 213-153-13q-26-1-46 18-21-19-55-17L75 315Z" fill={paper} />
      <path d="M273 99l13 213M96 133l89-12m-87 30 116-14m-114 30 54-6m161-54 96 9m-99 8 122 13m-117 8 80 9" opacity=".75" />
      <path d="M106 216l41 27 55-42 31 41m90 8 48-37 49 36" stroke={blue} />
      {[
        [106, 216],
        [147, 243],
        [202, 201],
        [233, 242],
        [323, 250],
        [371, 213],
        [420, 249],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="11" fill={wash} />
      ))}
      <path d="M300 258l71 75q15 12 23-10l-75-72" fill={blue} />
      <circle cx="260" cy="203" r="77" fill={wash} strokeWidth="6" />
      <circle cx="260" cy="203" r="68" fill={paper} />
      <path d="M240 188l-20 16 20 15m41-31 20 16-20 15m-14-46-15 61" stroke={blue} strokeWidth="5" />
      <path d="M249 148q-27 9-36 29" />
    </>
  );
}

function Meeting() {
  return (
    <>
      <path d="M71 99Q67 77 96 78l357 2q21 1 21 23l-1 194H71Z" fill={paper} />
      <path d="M91 98h361v180H91ZM70 297l-40 33q5 10 23 11h444q22 0 24-12l-48-32M35 329h480m-273-18h65" />
      <path d="M93 132h356m-342-17h1m11 0h1m12 0h1" />
      <path d="M124 198v39m19-60v74m19-55v36m18-33h30m-47 12q0 15 46 15" stroke={blue} strokeWidth="12" />
      <path d="M249 166h168l-26 26H272Zm25 41h115l-20 26h-74Zm23 37h65l-14 19h-31Z" fill={wash} />
      <path d="M390 188l49 35-23 1 14 26-14 7-13-30-15 16Z" fill={blue} />
      <path d="M384 180l-11-11m18 9 1-15m7 19 12-10" stroke={blue} />
    </>
  );
}

function Summit() {
  return (
    <>
      <path d="M21 322l151-167 77 86L367 96l161 225q-217-4-507 1Z" fill={paper} />
      <path d="M127 205l35-11 10 14 17-13 24 6m89-25 37-16 15 16 21-26 37 12-45-66z" fill={wash} />
      <path d="M249 241l-64 77m114-90q84 1 43 22t67 32q31 7-15 34" strokeDasharray="6 10" stroke={blue} />
      <path d="M367 96V33l51 15-51 22Z" fill={blue} />
      <path d="M76 90q-26-1-11-20 8-8 19-2 11-32 40-18 12 6 14 17 26-4 28 22Z" />
      <path d="M55 335h402m-218 12h145M76 345h60" opacity=".48" />
      <g transform="translate(180 285) scale(.7)">
        <Friend />
      </g>
      <path d="M105 349h143m-129 12h69" />
    </>
  );
}

const pictures = { board: Board, together: Together, street: Street, study: Study, knot: Meeting, mountain: Summit };

export default function HeroSketch({ art }: { art: Art }) {
  const Scene = pictures[art];
  return (
    <svg viewBox="0 0 550 415" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g filter="url(#pencil)">
        <Scene />
      </g>
      <g filter="url(#pencil)">
        <Spark x={72} y={art === 'board' ? 119 : 41} />
        <Spark x={472} y={66} size={0.75} />
        <Spark x={490} y={art === 'mountain' ? 185 : 356} size={0.55} />
        <g className={s.motes} strokeWidth="3">
          <path d="M47 146l-7 1m3-4v8m433 4h10m-5-5v11" />
          <path d="M103 57h1m16-17h1m298 17h1m90 71h1m-14 132h1M91 364h1" />
          <path d="M53 205h.2m10-130h.2m288-37h.2m116 137h.2M184 361h.2m167 12h.2" stroke={blue} />
        </g>
      </g>
    </svg>
  );
}
