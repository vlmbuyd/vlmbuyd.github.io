/**
 * 글 목록 중간에 비워 둔 한 칸. 작은 별 위에 아이와 여우가 나란히 앉아 은하수를 올려다보는 뒷모습입니다.
 * 주변 카드의 낙서와 한 식구로 보이도록 같은 연필 필터, 같은 선 굵기(LINE), 같은 색연필만 씁니다. 1px 이 그림 좌표로 2 입니다.
 * 가만히 두면 목도리가 바람에 날리고, 여우가 꼬리를 살랑이다 가끔 아이 쪽으로 고개를 기울입니다.
 * 손을 올리면 별똥별이 하나 떨어지고, 아이는 손으로 가리키고 여우는 폴짝 뛰어 꼬리를 흔듭니다. 둘의 고개는 커서 쪽을 따라갑니다.
 * 누르면 별똥별이 하나 더 떨어집니다.
 * 은하수는 색연필을 짧게 여러 번 겹쳐 그은 결이고, look 마다 결과 별 자리가 조금씩 다릅니다.
 * 언제 어디에 놓는지는 src/lib/feedRhythm.ts 가 정합니다.
 */
import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import s from './FeedScene.module.css';

/** 카드 낙서(WritingBento 의 Doodle)와 화면에서 같은 굵기로 보이는 값 */
const LINE = 4.4;
const n = (v: number) => v.toFixed(1);

type StrokeProps = { d: string; w?: number; fill?: 'paper' | 'ochre' | 'sage' | 'clay'; className?: string };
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
]
  .map(([x, y]) => `M${x - 5} ${y}h10M${x} ${y - 5}v10`)
  .join('');

/** 바람에 날리는 목도리. 손그림 만화처럼 FRAMES 장면을 차례로 보여 줍니다. phase 가 커질수록 물결이 끝으로 흘러갑니다. */
const FRAMES = 12;
type Point = [number, number];
function scarf(phase: number) {
  const top: Point[] = [];
  const bottom: Point[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const x = 14 + 128 * u;
    const y = -76 - 6 * u + 20 * u * u + (2 + 12 * u) * Math.sin(u * 5.4 - phase);
    const half = 6.5 + 4.5 * u;
    top.push([x, y - half]);
    bottom.push([x + 2 * Math.sin(u * 5 - phase), y + half]);
  }
  const smooth = (points: Point[], start: 'M' | 'L') => {
    let d = `${start}${n(points[0][0])} ${n(points[0][1])}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [[x, y], [nx, ny]] = [points[i], points[i + 1]];
      d += `Q${n(x)} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`;
    }
    const [ex, ey] = points[points.length - 1];
    return `${d}L${n(ex)} ${n(ey)}`;
  };
  const [a, b] = [top[10], bottom[10]];
  const fringe = [0.08, 0.36, 0.64, 0.92].map((k) => `M${n(a[0] + (b[0] - a[0]) * k)} ${n(a[1] + (b[1] - a[1]) * k)}l11 ${n(2 + 2 * Math.sin(phase + k * 4))}`).join('');
  const fold = smooth(
    top.slice(2, 8).map(([x, y], i): Point => [(x + bottom[i + 2][0]) / 2, (y + bottom[i + 2][1]) / 2]),
    'M',
  );
  return { ribbon: `${smooth(top, 'M')}${smooth(bottom.reverse(), 'L')}Z`, fold, fringe };
}
const WAVE = Array.from({ length: FRAMES }, (_, i) => scarf((i / FRAMES) * Math.PI * 2));

const HAIR =
  'M-24 -84C-31 -90 -34 -101 -31 -112C-36 -113 -39 -116 -40 -120C-35 -119 -31 -121 -28 -124C-20 -136 -4 -140 9 -136C16 -139 24 -139 31 -135C27 -134 25 -132 24 -129C32 -128 40 -123 46 -115C41 -117 36 -117 32 -115C38 -110 42 -103 43 -95C39 -100 35 -102 31 -102C33 -96 33 -90 30 -83C27 -87 24 -88 21 -87C16 -79 6 -75 -4 -76C-7 -78 -9 -79 -12 -78C-16 -78 -21 -80 -24 -84Z';
const FOX = 'translate(-54 4)';
const CHILD = 'translate(34 2)';

function Layer({ on, className, children }: { on?: string; className?: string; children: ReactNode }) {
  const inner = on ? <g transform={on}>{children}</g> : children;
  return (
    <svg className={clsx(s.layer, className)} viewBox="0 0 580 656">
      {/* 작은 별의 꼭대기가 (0, 0)입니다. 하늘은 그림판 좌표를 그대로 씁니다. */}
      <g filter="url(#pencil)" transform={on === undefined ? undefined : 'translate(286 566)'}>
        {inner}
      </g>
    </svg>
  );
}

/** 별똥별이 나타나는 자리와 방향(1 이면 오른쪽 아래로, -1 이면 왼쪽 아래로). 차례로 돌려 씁니다. */
const METEORS = [
  { x: 470, y: 70, way: -1 },
  { x: 150, y: 60, way: 1 },
  { x: 540, y: 190, way: -1 },
  { x: 250, y: 30, way: 1 },
];
/** 별똥별이 다시 떨어지기까지의 짧은 쉼(ms) */
const REST = 700;

export default function FeedScene({ look }: { look: number }) {
  const { crayon, lines, dust } = useMemo(() => milkyWay(look), [look]);
  const [shots, setShots] = useState(0);
  const last = useRef(0);
  const shoot = () => {
    if (performance.now() - last.current < REST) return;
    last.current = performance.now();
    setShots((v) => v + 1);
  };
  const follow = (e: PointerEvent<HTMLSpanElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--turn', (((e.clientX - box.left) / box.width) * 2 - 1).toFixed(2));
  };
  const settle = (e: PointerEvent<HTMLSpanElement>) => e.currentTarget.style.removeProperty('--turn');
  const meteor = METEORS[(shots + look) % METEORS.length];
  return (
    <span className={s.scene} onPointerEnter={shoot} onPointerMove={follow} onPointerLeave={settle} onClick={shoot}>
      <Layer>
        {crayon.map(({ d, color, opacity }) => (
          <path key={color + opacity} className={s[color]} d={d} strokeWidth="6.5" opacity={opacity} />
        ))}
        <path d={lines} strokeWidth={LINE * 0.5} opacity="0.55" />
        {dust.map(({ x, y, r, warm, opacity }, i) => (
          <circle key={i} className={warm ? s.ochre : s.ink} cx={x} cy={y} r={r} opacity={opacity} />
        ))}
        <path d={PLUS} strokeWidth={LINE * 0.45} opacity="0.6" />
        <g transform="translate(96 120) rotate(-18)">
          <Stroke d="M21 0A21 21 0 1 1 -21 0A21 21 0 1 1 21 0Z" w={0.8} fill="clay" />
          <Stroke d="M-19 -7C-34 0 -40 8 -36 12C-28 18 28 4 37 -7C41 -13 34 -15 20 -12" w={0.75} />
          <Stroke d="M-10 -10q8 3 15 0" w={0.5} />
        </g>
      </Layer>
      <Layer>
        {[...BRIGHT, ...FAINT].map((d, i) => (
          <g key={d} className={s.star} style={vars({ '--k': i })}>
            <path className={s.ochre} d={d} />
            {i < BRIGHT.length && <path d={d} strokeWidth={LINE * 0.5} />}
          </g>
        ))}
      </Layer>

      {shots > 0 && (
        <Layer key={shots} className={clsx(s.meteor, meteor.way < 0 && s.left)}>
          <g transform={`translate(${meteor.x} ${meteor.y}) scale(${meteor.way} 1)`}>
            <path d="M-84 -42L-14 -7" strokeWidth={LINE * 0.55} opacity="0.8" />
            <path d="M-58 -39L-26 -23M-46 -13L-20 -3" strokeWidth={LINE * 0.4} opacity="0.5" />
            <Stroke d={sparkle(0, 0, 13)} w={0.55} fill="ochre" />
          </g>
        </Layer>
      )}

      <Layer on="">
        <path className={s.grass} d="M-160 83C-116 29 -54 9 4 9S126 29 170 83" strokeWidth="9" />
        <Stroke d="M-172 76C-124 19 -60 -1 0 -1S124 19 174 78" w={0.95} />
        <Stroke d="M-128 30l-5 -10M-121 25l1 -11M112 22l5 -11M119 27l9 -8M-70 38q8 -5 16 0M46 52q9 -6 19 0M-20 24q5 -3 10 0" w={0.55} />
      </Layer>
      <Layer on="translate(140 41) rotate(24)" className={s.flower}>
        <Stroke d="M0 0C-1 -9 1 -16 0 -24M0 -8C6 -13 11 -12 13 -17C7 -18 1 -15 0 -8" w={0.6} />
        <Stroke d="M-6 -25C-9 -32 -7 -38 -6 -42L-1 -36L4 -42C7 -37 8 -31 5 -25C2 -22 -3 -22 -6 -25Z" w={0.6} fill="clay" />
      </Layer>
      <Layer on={FOX} className={clsx(s.fox, s.tail)}>
        <Stroke d="M-24 -4C-40 5 -64 6 -78 -6C-90 -18 -86 -36 -72 -39C-74 -30 -68 -24 -58 -24C-46 -24 -36 -27 -27 -31L-24 -4Z" fill="clay" />
        <path className={s.paper} d="M-78 -6C-90 -18 -86 -36 -72 -39C-74 -30 -68 -24 -60 -24C-62 -16 -70 -10 -78 -6Z" />
        <Stroke d="M-78 -6C-90 -18 -86 -36 -72 -39C-74 -30 -68 -24 -60 -24C-64 -20 -62 -14 -68 -13C-70 -8 -74 -9 -78 -6" w={0.8} />
      </Layer>
      <Layer on={FOX} className={s.fox}>
        <Stroke d="M-15 -58C-28 -44 -33 -18 -26 -1L27 -1C34 -18 29 -44 17 -58Z" fill="clay" />
        <Stroke d="M-6 -44Q1 -38 8 -44M-12 -26l4 7M13 -26l-4 7" w={0.6} />
      </Layer>
      <Layer on={`${FOX} rotate(9 0 -56)`} className={clsx(s.fox, s.nod)}>
        <Stroke d="M-22 -84L-25 -116C-14 -111 -7 -102 -5 -92L7 -92C9 -102 16 -111 27 -116L24 -84C28 -72 20 -58 1 -57C-18 -58 -26 -72 -22 -84Z" fill="clay" />
        <Stroke d="M-24.5 -109L-20 -112M26.5 -109L22 -112M-18 -100L-16 -90M20 -100L18 -90" w={0.7} />
        <Stroke d="M-22 -70L-29 -67M-20 -64L-26 -59M24 -70L31 -67M22 -64L28 -59" w={0.55} />
      </Layer>
      <Layer on={CHILD} className={s.arm}>
        <Stroke d="M80 -119L95 -133M80 -119C73 -120 70 -126 74 -130C80 -134 89 -129 88 -121C87 -115 80 -113 76 -116" w={0.8} fill="paper" />
        <Stroke d="M16 -64L66 -122C73 -122 82 -113 83 -106L38 -46Z" w={0.95} fill="sage" />
      </Layer>
      <Layer on={CHILD}>
        <Stroke d="M-19 -73C-33 -66 -40 -42 -43 -20C-48 -14 -51 -7 -50 0C-20 5 22 5 50 0C51 -7 48 -14 43 -20C40 -42 33 -66 19 -73Z" fill="sage" />
        <Stroke d="M-26 -54C-29 -42 -29 -32 -28 -23M26 -54C29 -42 29 -32 28 -23M0 -14L0 2M-22 -13L-26 1M22 -13L26 1" w={0.6} />
        <Stroke d="M-41 -24C-16 -18 16 -18 41 -24M-42 -17C-16 -11 16 -11 42 -17" w={0.7} />
      </Layer>
      <Layer on={CHILD}>
        {WAVE.map(({ ribbon, fold, fringe }, i) => (
          <g key={i} className={s.wave} style={vars({ '--k': i })}>
            <Stroke d={ribbon} w={0.9} fill="ochre" />
            <Stroke d={fold} w={0.5} />
            <Stroke d={fringe} w={0.65} />
          </g>
        ))}
      </Layer>
      <Layer on={CHILD}>
        <Stroke d="M-23 -80C-10 -72 12 -72 24 -80C29 -76 28 -67 23 -64C10 -58 -10 -58 -22 -64C-27 -68 -27 -76 -23 -80Z" w={0.9} fill="ochre" />
        <Stroke d="M-14 -70C-6 -67 4 -67 12 -69" w={0.5} />
      </Layer>
      <Layer on={CHILD} className={s.head}>
        <Stroke d={HAIR} w={0.95} fill="ochre" />
        <Stroke d="M-10 -124C2 -129 14 -127 24 -120M-15 -115C-2 -121 16 -117 28 -106M-18 -105C-6 -110 12 -105 23 -94M-19 -95C-8 -98 5 -94 12 -85M-22 -117C-26 -107 -26 -97 -22 -90" w={0.6} />
      </Layer>
    </span>
  );
}
