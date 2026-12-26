/**
 * 사진 끝에서 이어지는 연필 그림. 사진 속 지평선과 구름, 노을이 액자 밖으로 나와 화면 끝까지 옅게 이어집니다.
 * 좌표는 사진의 픽셀(높이 666) 그대로이고, 서쪽은 사진의 왼쪽 끝이, 동쪽은 오른쪽 끝이 x = 0 입니다. 그래서 어느 화면에서나 사진의 끝과 맞물립니다.
 * 낙타는 사진첩 지도의 나라 그림과 같은 밑그림(travel.ts)을 씁니다.
 */
import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';
import { n, sparkle, tones } from '@/components/sketch/PencilStroke';
import { CAMEL, curve, put, type P } from '@/components/sketch/travel';
import { seeded } from './Torn';
import s from './horizon.module.css';

const rnd = seeded(207);
const wave = (x0: number, y0: number, to: number, steps: number, sway: number, drift = 0): P[] => Array.from({ length: steps + 1 }, (_, i) => [x0 + ((to - x0) * i) / steps, y0 + (i ? (rnd() - 0.5) * sway : 0) + (drift * i) / steps]);
/** 구름의 아랫면. 아래로 둥글게 처진 덩어리가 이어지다가 멀어질수록 잦아듭니다. */
function puff(x: number, y: number, many: number, rise: number) {
  let d = `M${n(x)} ${n(y)}`;
  for (let i = 0; i < many; i++) {
    const w = (74 + rnd() * 62) * (1 - i / (many * 2.2));
    const up = rise * (0.5 + rnd());
    d += `q${n(w * 0.1)} ${n(17 + rnd() * 12)} ${n(w * 0.52)} ${n(13 + rnd() * 6 - up)}t${n(w * 0.48)} ${n(-14 - rnd() * 6)}`;
  }
  return d;
}
/** 노을을 이어 칠한 색연필. 지평선에 가까울수록 붉고, 사진에서 멀수록 드물어집니다. */
const glow = (side: -1 | 1, far: number, list: readonly (readonly [string, number, number, number])[]) => list.map(([tone, top, bottom, many]) => ({
  tone,
  d: Array.from({ length: many }, () => {
    const x = side * rnd() ** 1.6 * far;
    const y = top + rnd() * (bottom - top);
    const len = 40 + rnd() * 96;
    return `M${n(x)} ${n(y)}q${n((side * len) / 2)} ${n(rnd() * 5 - 2.5)} ${n(side * len)} ${n(rnd() * 4 - 2)}`;
  }).join(''),
}));
/** 자갈밭의 풀과 돌 */
const tufts = (many: number, x0: number, x1: number, y0: number, y1: number) => Array.from({ length: many }, () => {
  const [x, y] = [x0 + rnd() * (x1 - x0), y0 + rnd() ** 0.8 * (y1 - y0)];
  const r = 2.4 + ((y - y0) / (y1 - y0)) * 4;
  return rnd() < 0.4 ? `M${n(x - r)} ${n(y)}q${n(r)} ${n(-r * 0.7)} ${n(r * 2)} 0` : `M${n(x - r)} ${n(y - r)}L${n(x)} ${n(y)}M${n(x + r * 0.2)} ${n(y - r * 1.7)}L${n(x + r * 0.2)} ${n(y)}M${n(x + r * 1.4)} ${n(y - r)}L${n(x + r * 0.4)} ${n(y)}`;
}).join('');

const WEST = {
  glow: glow(-1, 1000, [['ochre', 420, 438, 15], ['clay', 402, 434, 30], ['rose', 372, 404, 22], ['lavender', 332, 370, 14]]),
  lines: [curve(wave(0, 444, -2600, 30, 3)), curve(wave(-470, 482, -1010, 7, 5, 4))],
  tufts: tufts(18, -470, -1080, 540, 720),
};
const EAST = {
  glow: glow(1, 520, [['clay', 412, 440, 20], ['rose', 372, 410, 17], ['lavender', 306, 368, 15], ['blue', 190, 300, 10]]),
  lines: [curve(wave(0, 452, 2600, 28, 3)), curve(wave(0, 486, 900, 8, 5, -4))],
  clouds: [puff(0, 108, 5, 3), puff(0, 238, 4, 4)],
};

const Line = ({ d, w = 1, soft, i = 0 }: { d: string; w?: number; soft?: boolean; i?: number }) => (
  <path className={clsx(s.line, soft && s.soft)} d={d} pathLength={1} style={{ '--w': w, '--i': i } as CSSProperties} />
);
function Camel({ at, k, i = 0 }: { at: P; k: number; i?: number }) {
  const d = (l: readonly P[], closed = false) => curve(put(l, CAMEL.foot, at, k), closed);
  return (
    <>
      <path className={s.fill} d={d(CAMEL.body, true)} />
      <Line d={d(CAMEL.body, true)} i={i} w={0.9} />
      {Math.abs(k) > 0.3 && CAMEL.lines.slice(0, 3).map((l, q) => <Line key={q} d={d(l)} w={0.56} i={i + 4} soft />)}
    </>
  );
}
const Glow = ({ list }: { list: typeof WEST.glow }) => <g className={s.glow}>{list.map((g) => <path key={g.tone} data-tone={g.tone} d={g.d} />)}</g>;
const Star = ({ at: [x, y], r, i }: { at: P; r: number; i: number }) => <path className={clsx(tones.ink, s.star)} style={{ '--i': i } as CSSProperties} d={sparkle(x, y, r)} />;
const Sheet = ({ className, box = '0 0 666 666', children }: { className: string; box?: string; children: ReactNode }) => (
  <span className={clsx(tones.sheet, s.land, className)} aria-hidden="true"><svg viewBox={box}>{children}</svg></span>
);

/** 좁은 화면에서 앞 사진 아래를 지나는 땅. 넓은 화면에서는 왼쪽 빈자리가 이 몫을 합니다. */
const LOW = [curve(wave(900, 96, -500, 16, 3)), curve(wave(210, 116, 480, 4, 4))];
export function Ground() {
  return (
    <Sheet className={s.low} box="0 0 390 140">
      <g className={s.pencil}>{LOW.map((d, i) => <Line key={i} d={d} w={i ? 0.6 : 0.95} soft={!!i} i={i * 3} />)}</g>
      <g className={s.pencil}><Camel at={[326, 106]} k={0.3} i={5} /></g>
    </Sheet>
  );
}
/** 사진 뒤에 깔리는 그림. 결을 입히는 넓이가 작을수록 가벼워, 선과 풀, 낙타를 따로 묶습니다. 사진과 같은 칸 안에 두면 같은 깊이로 함께 움직입니다. */
export default function Horizon() {
  return (
    <>
      <Sheet className={s.west}>
        <Glow list={WEST.glow} />
        <g className={s.pencil}>
          {WEST.lines.map((d, i) => <Line key={i} d={d} w={i ? 0.6 : 0.95} soft={!!i} i={i * 3} />)}
        </g>
        <path className={clsx(s.pencil, s.tufts)} d={WEST.tufts} />
        <g className={s.pencil}><Camel at={[-632, 526]} k={0.54} i={5} /></g>
        <g className={s.fine}><Camel at={[-800, 466]} k={-0.26} i={8} /></g>
      </Sheet>
      <Sheet className={s.east}>
        <Glow list={EAST.glow} />
        <g className={s.pencil}>
          {EAST.lines.map((d, i) => <Line key={i} d={d} w={i ? 0.6 : 0.95} soft={!!i} i={i * 3} />)}
        </g>
        <g className={s.pencil}>{EAST.clouds.map((d, i) => <Line key={i} d={d} w={0.7} soft i={i + 1} />)}</g>
        <Star at={[56, -52]} r={11} i={0} />
      </Sheet>
    </>
  );
}
