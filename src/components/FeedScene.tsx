/**
 * 글 목록 중간에 비워 둔 한 칸. 목도리를 두른 작은 사람이 옆 카드에 등을 기대고 책을 읽고, 위로는 은하수가 흐릅니다.
 * 주변 카드의 낙서와 한 식구로 보이도록 같은 연필 필터, 같은 선 굵기(LINE), 같은 색연필만 씁니다. 1px 이 그림 좌표로 2 입니다.
 * 책장을 두어 번 넘기고 나면 고개를 들어 은하수를 한참 올려다봅니다.
 * 은하수는 색연필을 짧게 여러 번 겹쳐 그은 결이고, look 마다 결과 별 자리가 조금씩 다릅니다.
 * 언제 어디에 놓는지는 src/lib/feedRhythm.ts 가 정합니다.
 */
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import s from './FeedScene.module.css';

/** 카드 낙서(WritingBento 의 Doodle)와 화면에서 같은 굵기로 보이는 값 */
const LINE = 4.4;
const n = (v: number) => v.toFixed(1);

type StrokeProps = { d: string; w?: number; fill?: 'paper' | 'ochre' | 'ink'; className?: string };
/** 획 하나. 칠한 면은 카드 낙서처럼 선에서 살짝 어긋나게 찍습니다. */
function Stroke({ d, w = 1, fill, className }: StrokeProps) {
  return (
    <>
      {fill && <path className={s[fill]} d={d} transform="translate(3 2)" />}
      <path className={className} d={d} strokeWidth={n(LINE * w)} />
    </>
  );
}

const sparkle = (x: number, y: number, r: number) => {
  const c = r * 0.16;
  return `M${n(x)} ${n(y - r)}Q${n(x + c)} ${n(y - c)} ${n(x + r)} ${n(y)}Q${n(x + c)} ${n(y + c)} ${n(x)} ${n(y + r)}Q${n(x - c)} ${n(y + c)} ${n(x - r)} ${n(y)}Q${n(x - c)} ${n(y - c)} ${n(x)} ${n(y - r)}Z`;
};

/** 은하수가 흐르는 가운데 줄과, 그 자리의 폭 */
const flow = (t: number) => [96 + 452 * t, 352 - 282 * t - 34 * Math.sin(t * 6.1 + 0.3)];
const breadth = (t: number) => 22 + 50 * Math.sin(Math.PI * (t * 0.92 + 0.04)) ** 1.1;
/** 물길을 따라 t 만큼 가서 옆으로 off(-1~1) 만큼 벗어난 자리 */
function spot(t: number, off: number) {
  const [x, y] = flow(t);
  const [x0, y0] = flow(t - 0.01);
  const [x1, y1] = flow(t + 0.01);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const far = off * breadth(t);
  return [x - ((y1 - y0) / len) * far, y + ((x1 - x0) / len) * far];
}
/** 물길을 따라 짧게 긋는 획. slant 만큼 비스듬해집니다. */
function dash(from: number, to: number, off: number, slant = 0) {
  let d = '';
  for (let i = 0; i <= 5; i++) {
    const [x, y] = spot(from + ((to - from) * i) / 5, off + slant * (i / 5 - 0.5));
    d += `${i ? 'L' : 'M'}${n(x)} ${n(y)}`;
  }
  return d;
}

/** 은하수 한 줄기. 씨앗(look)이 같으면 언제나 같은 그림입니다. */
function milkyWay(look: number) {
  let seed = 21 + (look % 97) * 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mid = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  // 같은 색, 같은 진하기의 획은 path 하나로 모읍니다. 가운데일수록 진합니다.
  const crayon = new Map<string, string>();
  for (let i = 0; i < 150; i++) {
    const t = rnd() * 0.93;
    const off = mid() * 1.05;
    const key = `${rnd() < 0.62 ? 'lavender' : 'blue'} ${Math.abs(off) < 0.35 ? 0.62 : Math.abs(off) < 0.7 ? 0.42 : 0.26}`;
    crayon.set(key, (crayon.get(key) ?? '') + dash(t, Math.min(1, t + 0.035 + rnd() * 0.075), off, 0.22 * (rnd() - 0.3)));
  }
  let lines = '';
  for (let i = 0; i < 7; i++) {
    const t = 0.05 + rnd() * 0.75;
    lines += dash(t, t + 0.05 + rnd() * 0.08, (i % 2 ? 1 : -1) * (0.55 + rnd() * 0.5));
  }
  const dust = Array.from({ length: 95 }, () => {
    const [x, y] = spot(rnd(), mid() * 1.5);
    return { x: n(x), y: n(y), r: n(1.2 + rnd() ** 3 * 2.6), warm: rnd() < 0.2, opacity: n(0.55 + rnd() * 0.45) };
  });
  return { crayon: [...crayon].map(([key, d]) => ({ d, color: key.split(' ')[0] as 'lavender' | 'blue', opacity: key.split(' ')[1] })), lines, dust };
}

const [A, B, C] = [spot(0.3, 0.1), spot(0.63, -0.15), spot(0.82, 0.5)];
/** 은하수에 얹은 별 셋과 하늘에 흩어진 별 셋. 뒤의 셋은 테두리 없이 색만 둡니다. */
const BRIGHT = [sparkle(A[0], A[1], 13), sparkle(B[0], B[1], 18), sparkle(C[0], C[1], 9)];
const FAINT = [sparkle(110, 110, 12), sparkle(500, 330, 10), sparkle(190, 40, 8)];
const PLUS = [
  [60, 200],
  [300, 390],
  [420, 300],
  [250, 330],
  [40, 60],
  [380, 450],
]
  .map(([x, y]) => `M${x - 5} ${y}h10M${x} ${y - 5}v10`)
  .join('');

/** 넘어가는 책장 한 장. 책등(0, 0)에서 deg 방향으로 뻗고 bow 만큼 휩니다. */
function page(deg: number, bow: number) {
  const a = (deg * Math.PI) / 180;
  const [x, y] = [Math.cos(a) * 25, Math.sin(a) * 25];
  const [mx, my] = [x * 0.5 - y * bow, y * 0.5 + x * bow];
  return `M0 0Q${n(mx)} ${n(my)} ${n(x)} ${n(y)}L${n(x + 10)} ${n(y - 8)}Q${n(mx + 10)} ${n(my - 8)} 10 -8Z`;
}
const TURN = [page(-48, -0.12), page(-68, -0.24), page(-90, -0.24), page(-112, -0.16), page(-130, 0.04)];

const HAIR = 'M66 -110C60 -109 56 -112 54 -117C52 -110 47 -105 41 -103C40 -98 38 -94 34 -90C24 -92 19 -101 21 -111C23 -124 36 -133 50 -131C60 -130 67 -122 66 -110Z';

/** 사람은 바닥의 왼쪽 끝이 (0, 0)입니다. 고개만 따로 움직이므로 몸, 고개, 팔과 책, 책장을 네 겹으로 나눕니다. */
function Layer({ sky = false, className, children }: { sky?: boolean; className?: string; children: ReactNode }) {
  return (
    <svg className={clsx(s.layer, !sky && s.person, className)} viewBox="0 0 580 656" preserveAspectRatio="xMidYMax meet">
      <g filter="url(#pencil)" transform={sky ? undefined : 'translate(-3 604)'}>
        {children}
      </g>
    </svg>
  );
}

export default function FeedScene({ look }: { look: number }) {
  const { crayon, lines, dust } = milkyWay(look);
  return (
    <span className={s.scene}>
      <Layer sky>
        {crayon.map(({ d, color, opacity }) => (
          <path key={color + opacity} className={s[color]} d={d} strokeWidth="6.5" opacity={opacity} />
        ))}
        <path d={lines} strokeWidth={LINE * 0.5} opacity="0.55" />
        {dust.map(({ x, y, r, warm, opacity }, i) => (
          <circle key={i} className={warm ? s.ochre : s.ink} cx={x} cy={y} r={r} opacity={opacity} />
        ))}
        <path d={PLUS} strokeWidth={LINE * 0.45} opacity="0.6" />
      </Layer>
      <Layer sky>
        {[...BRIGHT, ...FAINT].map((d, i) => (
          <g key={d} className={s.star} style={vars({ '--k': i })}>
            <path className={s.ochre} d={d} />
            {i < BRIGHT.length && <path d={d} strokeWidth={LINE * 0.5} />}
          </g>
        ))}
      </Layer>

      <Layer>
        <Stroke d="M4 1C46 -2 96 3 156 0S236 1 268 -1" w={0.7} className={s.ground} />
        <Stroke d="M27 -80C13 -68 6 -38 8 -2L58 -2C62 -30 61 -60 53 -78Z" fill="paper" />
        <Stroke d="M34 -2C50 -20 70 -45 84 -56C92 -62 100 -57 102 -48L110 -10L94 -8C92 -20 90 -30 86 -37L56 -2Z" fill="paper" />
        <Stroke d="M93 -9L110 -11C117 -10 124 -7 125 -1L93 -1Z" w={0.9} fill="paper" />
      </Layer>
      <Layer className={s.head}>
        <Stroke d="M30 -100C30 -116 42 -124 54 -121C62 -119 66 -113 65 -106L70 -99L65 -96C65 -88 59 -83 50 -84C41 -85 32 -90 30 -100Z" w={0.9} fill="paper" />
        <path className={s.hair} d={HAIR} strokeWidth={LINE * 0.8} />
        <Stroke d="M22 -104L15 -101M25 -96L19 -91M46 -131L42 -138M52 -131L53 -137" w={0.7} />
        <Stroke d="M56 -100Q59 -98 62 -100" w={0.75} className={s.eyeDown} />
        <Stroke d="M57 -102L61 -103" w={0.75} className={s.eyeUp} />
      </Layer>
      <Layer>
        <Stroke d="M26 -84C32 -92 50 -92 60 -84C64 -78 60 -72 52 -72C42 -71 30 -73 26 -84Z" fill="ochre" />
        <Stroke d="M46 -73L58 -74C62 -64 63 -54 62 -45L51 -44C52 -54 50 -64 46 -73Z" w={0.9} fill="ochre" />
        <g transform="translate(88 -64)">
          <Stroke d="M0 0L-19 -16L-9 -24L10 -8Z" w={0.8} fill="paper" />
          <Stroke d="M0 0L22 -14L32 -22L10 -8Z" w={0.8} fill="paper" />
        </g>
      </Layer>
      <Layer>
        <g transform="translate(88 -64)">
          {TURN.map((d, i) => (
            <path key={d} className={clsx(s.paper, s.turn)} style={vars({ '--k': i })} d={d} strokeWidth={LINE * 0.7} />
          ))}
        </g>
      </Layer>
      <Layer>
        <Stroke d="M25 -62C27 -45 36 -32 50 -31C62 -34 74 -45 85 -56L78 -65C69 -57 60 -51 53 -49C47 -52 44 -60 42 -67" fill="paper" />
      </Layer>
    </span>
  );
}
