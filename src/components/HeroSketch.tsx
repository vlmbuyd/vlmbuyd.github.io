import type { STORY_PAGES } from '@/data/resume';
import s from './StoryBook.module.css';

type Art = (typeof STORY_PAGES)[number]['art'];
const blue = 'var(--accent)';
const paper = 'var(--bg)';
const wash = 'var(--sketch-wash)';

/** 종이 한 장. 위에 연필로 그린 말판 게임이 있습니다. */
function Paper() {
  return (
    <>
      <path d="M140 352l324-20-6-250" strokeWidth="13" opacity=".15" />
      <path d="M112 86q172-16 334-8l8 246q-166 14-332 12Z" fill={paper} />
      <path
        className={s.draw}
        pathLength={1}
        d="M160 298q40-6 62-44t70-18 64-30 20-68"
        stroke={blue}
        strokeWidth="4"
        strokeDasharray="0.02 0.035"
      />
      {[
        [160, 298],
        [214, 262],
        [278, 238],
        [340, 210],
      ].map(([cx, cy], i) => (
        <circle key={cx} cx={cx} cy={cy} r="15" fill={i % 2 ? wash : paper} />
      ))}
      <path d="M378 128l9-19 9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14Z" fill={blue} />
      <path d="M148 124h46m-46 18h28" opacity=".6" />
      <rect x="168" y="168" width="34" height="34" rx="6" fill={wash} transform="rotate(-10 185 185)" />
      <path d="M178 180h.5m13 12h.5" strokeWidth="6" />
    </>
  );
}

/** 처음 만든 서비스, 손목시계 화면 */
function Watch() {
  return (
    <>
      <path d="M234 70q2-34 41-34t41 34l6 44H228Zm-6 230h94l-6 46q-2 33-41 33t-41-33Z" fill={wash} />
      <path d="M248 62h54m-56 304h58" opacity=".45" />
      <circle cx="275" cy="207" r="104" fill={paper} strokeWidth="5" />
      <circle cx="275" cy="207" r="84" fill={paper} />
      <path d="M379 192h14v30h-14" fill={paper} />
      <path d="M275 136v10m0 122v10m71-71h-10m-122 0h-10" />
      <path className={s.draw} pathLength={1} d="M275 207V160m0 47 34 22" stroke={blue} strokeWidth="5" />
      <circle cx="275" cy="207" r="6" fill={blue} stroke="none" />
    </>
  );
}

/** 코드 몇 줄이 적힌 노트북 */
function Code() {
  return (
    <>
      <path d="M124 82q0-14 14-14h274q14 0 14 14v196H124Z" fill={paper} />
      <path d="M140 92h270v168H140Z" fill={wash} opacity=".55" />
      <path d="M96 292h358l-24 34H120Z" fill={paper} />
      <path d="M248 304h54" opacity=".6" />
      <path d="M200 150l-34 26 34 26m150-52 34 26-34 26m-56-70-38 92" stroke={blue} strokeWidth="6" />
      <path className={s.draw} pathLength={1} d="M168 232h66m-66 14h40" opacity=".7" />
      <path d="M244 246v-12" stroke={blue} strokeWidth="4" />
    </>
  );
}

/** 사용자 손에 건넨 서비스. 휴대폰에 마음이 닿은 표시 */
function Phone() {
  return (
    <>
      <path d="M198 84q0-20 20-20h116q20 0 20 20v256q0 20-20 20H218q-20 0-20-20Z" fill={paper} />
      <path d="M214 100h124v214H214Z" fill={wash} opacity=".5" />
      <path d="M258 338h36" />
      <path d="M232 128h88m-88 22h60m-60 22h74" opacity=".6" />
      <path d="M232 214h88v66h-88Z" fill={paper} />
      <path d="M248 262l18-24 14 16 10-10 16 18" stroke={blue} strokeWidth="3.5" />
      <path d="M374 112q-2-36 36-36t38 32q0 32-34 32l-18 16 4-18q-24-6-26-26Z" fill={paper} />
      <path
        className={s.draw}
        pathLength={1}
        d="M411 118q-24-14-18-28 8-12 18 0 10-12 18 0 6 14-18 28Z"
        fill={blue}
        stroke={blue}
        strokeWidth="2.5"
      />
    </>
  );
}

/** 돋보기 아래의 벌레 한 마리 */
function Bug() {
  return (
    <>
      <path d="M318 268l84 88q16 14 28-2l-82-90" fill={blue} />
      <circle cx="252" cy="196" r="112" fill={wash} strokeWidth="6" />
      <circle cx="252" cy="196" r="98" fill={paper} />
      <path d="M190 132q-26 14-34 42" opacity=".5" />
      <g transform="rotate(-18 252 206)">
        <path d="M228 196l-30-10m30 30h-34m38 20-28 14m84-54 30-10m-30 30h34m-38 20 28 14" />
        <path d="M240 158q-8-24-24-24m48 24q8-24 24-24" />
        <ellipse cx="252" cy="178" rx="20" ry="16" fill={blue} />
        <ellipse cx="252" cy="222" rx="36" ry="44" fill={paper} />
        <path d="M252 182v82m-22-46h10m24 18h10m-40 6h8" />
      </g>
    </>
  );
}

/** 가려는 방향을 가리키는 나침반 */
function Compass() {
  return (
    <>
      <path d="M260 60q-2-22 16-22t16 22" />
      <circle cx="276" cy="210" r="140" fill={paper} strokeWidth="5" />
      <circle cx="276" cy="210" r="116" fill={wash} opacity=".45" />
      <path d="M276 80v18m0 224v18m130-130h-18M164 210h-18" strokeWidth="4.5" />
      <g className={s.needle}>
        <path d="M276 210l-24 10 24-104 24 104Z" fill={blue} />
        <path d="M276 210l-24-10 24 104 24-104Z" fill={paper} />
      </g>
      <circle cx="276" cy="210" r="9" fill={paper} />
    </>
  );
}

const pictures = { paper: Paper, watch: Watch, code: Code, phone: Phone, bug: Bug, compass: Compass };

export default function HeroSketch({ art }: { art: Art }) {
  const Scene = pictures[art];
  return (
    <svg viewBox="0 0 550 415" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g filter="url(#pencil)">
        <Scene />
      </g>
    </svg>
  );
}
