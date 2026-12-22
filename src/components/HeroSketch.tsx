import type { STORY_PAGES } from '@/data/resume';
import s from './StoryBook.module.css';

type Art = (typeof STORY_PAGES)[number]['art'];
const blue = 'var(--accent)';
const paper = 'var(--paper-raised)';
const wash = 'var(--sketch-wash)';
const skin = 'var(--sketch-skin)';

/** 게임판의 길. 왼쪽 아래에서 출발해 구불구불 올라갑니다. 굵은 선 위에 조금 가는 선을 덮어 길의 양쪽 테두리를 만듭니다. */
const ROAD = 'M52 214H262Q300 214 300 181T262 148H92Q56 148 56 115T92 82H236';
/** 길을 칸으로 나누는 짧은 선 */
const TILES = 'M92 196v36M132 195v37M172 196v36M212 195v37M252 196v36M283 181h34M252 130v36M212 129v37M172 130v36M132 129v37M96 130v36M39 115h34M100 64v36M140 63v37M180 64v36M220 63v37';

/**
 * 종이 한 장에 그린 게임판. 그리는 손은 아직 마지막 칸을 긋고 있고, 맞은편 친구는 벌써 말을 옮기며 웃습니다.
 * 말이 폴짝폴짝 뛰어 사다리를 타고 올라온 길이 포인트 색으로 그려집니다.
 */
function Paper() {
  return (
    <>
      <path d="M92 386l326-24-13-200" strokeWidth="13" opacity=".15" />
      <g transform="translate(62 128) rotate(-4.5) scale(.93)">
        <path d="M2 4L20 0l9 5 16-5 19 4 22-4 18 5 20-4 21 3 18-4 24 5 20-4 19 3 22-4 24 4 20-3 18 4 26-4 6 3 3 262q-60 4-120 1T118 270 4 268Z" fill={paper} />
        <path d={ROAD} strokeWidth="42" strokeLinecap="butt" />
        <path d={ROAD + 'h3'} stroke={paper} strokeWidth="35" strokeLinecap="butt" />
        <path d="M52 193v42" />
        <path d="M133 197h38v34h-38ZM213 131h38v34h-38ZM101 65h38v34h-38Z" fill={wash} stroke="none" />
        <path d={TILES} strokeWidth="3" opacity=".6" />
        <path d="M240 64h34m-34 36h30" strokeWidth="3" strokeDasharray="7 8" opacity=".55" />
        <path d="M198 224L164 76M220 219L186 71" strokeWidth="4" />
        <path d="M195 207l21-5M190 185l21-5M185 163l21-5M180 141l21-5M175 119l21-5M170 97l21-5" strokeWidth="3.5" />
        <path className={s.draw} pathLength={1} d="M72 220q18-34 40 0 20-34 40 0 20-36 44-4L164 80" stroke={blue} strokeWidth="5" />
      </g>
      <Pawn at="translate(324 262) rotate(9)" fill={paper} />
      <Pawn at="translate(207 178)" fill={blue} />
      <FriendHand />
      <DrawingHand />
      <g transform="translate(66 372) rotate(-12)">
        <path d="M0 0l28-14 27 13-1 31-27 14-26-14Z" fill={paper} />
        <path d="M0 0l27 14 28-15M27 14v30" />
        <path d="M27-1v1M9 15v1m9 13v1m23-8v1" strokeWidth="6" />
      </g>
      <path className={s.laugh} d="M112 84q13-3 18-2 1 13-4 26m-13-13 14-2M80 74q10-3 15-2 1 11-4 22m-10-11 12-2M52 58q8-2 12-1 1 9-3 17m-8-8 9-2" stroke={blue} strokeWidth="4" />
    </>
  );
}
/** 게임 말 하나. (0, 0)이 바닥 가운데입니다. */
function Pawn({ at, fill }: { at: string; fill: string }) {
  return <path transform={at} d="M-15 0q-2-20 8-31-9-4-8-14 1-12 13-12t13 12q0 9-7 14 11 10 11 30-15 4-30 1Z" fill={fill} />;
}
/** 연필을 쥐고 마지막 칸을 긋는 손. (0, 0)이 연필심 끝입니다. */
function DrawingHand() {
  return (
    <g transform="translate(330 176)">
      <g className={s.scribble}>
        <path d="M0 0l7-19L84-104l16 14L20-7Z" fill={paper} />
        <path d="M0 0l7-19q9 3 13 12Z" fill={wash} />
        <path d="M84-104l7-7q8-4 14 2t2 13l-7 6Z" fill={blue} />
        <path d="M75-94l16 14" />
        <path d="M17-20q-5-10 5-18L46-64q10-9 24-5 24 6 42 22l36 26-28 62q-20 0-34-9-12 8-24 0-12 3-17-9-12 1-15-10Z" fill={skin} />
        <path d="M62-41q-10 0-18 7L30-21" />
        <path d="M84 8Q66 4 52-8 36-20 22-15q-9 6-1 14Q40 4 54 18" fill={skin} />
        <path d="M45 23q10 0 16-6M62 32q9 0 15-7" strokeWidth="3" />
        <path d="M142-34l56 36q5 38-20 68l-64-24Z" fill={blue} />
        <path d="M156-25l-29 76" strokeWidth="3" opacity=".6" />
      </g>
    </g>
  );
}
/** 맞은편에서 말을 집어 옮기는 친구 손 */
function FriendHand() {
  return (
    <g transform="translate(-24 16)">
      <path d="M254 62l9 32q5 8 12 3 4-6 1-16l-3-12 6 17q6 5 11-1 3-10-3-30Z" fill={skin} />
      <path d="M208 14q-8 20-6 40 2 24 12 48 5 9 12 4 4-6 0-16l-4-20 12 34q5 8 12 3 4-6 2-16l-5-17q22 10 44-8 6-16-6-32l-9-24Z" fill={skin} />
      <path d="M243 74q-2-10-10-16" />
      <path d="M201-6q36 2 72-8l7 32q-38 10-76 8Z" fill={wash} />
    </g>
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

/** 사용자 손에 건넨 서비스. 휴대폰과 잘 닿았다는 짧은 답장 */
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
      <path className={s.draw} pathLength={1} d="M396 106l11 11 22-24" stroke={blue} strokeWidth="5" />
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
