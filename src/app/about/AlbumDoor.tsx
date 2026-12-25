/**
 * 사진첩으로 들어가는 문. 몽골에서 찍은 노을 사진 한 장이 놓이고, 사진 속 지평선과 구름이 액자 밖으로 연필 그림이 되어 이어집니다.
 * 낙타와 모자 쓴 사람은 사진첩의 사진(mongolia-camel, mongolia-hill)을 본떠 그린 선입니다.
 * 그림의 좌표는 사진의 픽셀 그대로입니다(1182 x 666). 그래서 사진의 끝과 그림의 시작이 어느 화면에서나 맞물립니다.
 */
import type { ReactNode } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { n, sparkle, tones, type Tone } from '@/components/sketch/PencilStroke';
import { seeded } from './Torn';
import s from './album-door.module.css';

type P = readonly [number, number];
const PHOTO = '/photos/review/mongolia-camel.webp';

/** 점을 부드럽게 잇습니다. */
function curve(list: readonly P[], closed = false) {
  const at = (i: number) => (closed ? list[(i + list.length) % list.length] : list[Math.min(list.length - 1, Math.max(0, i))]);
  let d = `M${n(list[0][0])} ${n(list[0][1])}`;
  for (let i = 0; i < list.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}
const pts = (t: string): P[] => t.split(' ').map((p) => p.split(',').map(Number) as unknown as P);
/** 발이 (x, y) 에 닿게 크기를 바꿔 옮깁니다. k 가 음수면 좌우를 뒤집습니다. */
const put = (list: readonly P[], foot: P, [x, y]: P, k: number): P[] => list.map(([a, b]) => [x + (a - foot[0]) * k, y + (b - foot[1]) * Math.abs(k)]);

const CAMEL = {
  body: pts('712,592 705,587 701,574 699,562 696,551 697,543 704,535 713,530 724,524 736,517 747,507 756,495 764,481 770,469 777,460 784,453 787,443 790,432 795,421 800,414 805,416 809,424 813,434 819,444 827,448 835,447 842,440 848,430 850,419 854,412 860,410 868,415 876,422 884,432 889,444 893,454 900,458 909,463 916,472 918,486 919,502 917,520 915,533 919,547 925,559 933,573 931,586 930,602 928,616 928,630 916,630 906,627 911,622 920,619 922,604 921,588 918,574 911,561 912,573 907,585 902,598 898,609 898,618 888,618 880,615 884,610 891,604 896,590 898,574 898,556 896,543 889,535 883,523 877,513 867,520 855,527 840,530 822,528 808,526 800,531 799,546 801,561 800,580 797,596 800,606 789,608 778,605 781,599 787,589 787,575 783,562 775,549 774,541 781,533 783,524 777,513 768,524 758,535 745,541 733,546 726,554 722,564 719,577 717,588'),
  lines: ['790,452 789,470 791,492 797,512 800,528', '872,470 872,488 877,506 884,522', '805,478 818,488 836,492 852,488', '897,462 908,474 913,492 914,512'].map(pts),
  fur: ['797,417 794,412', '802,414 803,408', '856,411 854,404', '862,410 864,403', '870,416 875,410', '879,426 885,421'].map(pts),
};
const FOOT: P = [855, 620];

const ME = {
  brim: pts('671,898 670,920 674,950 681,978 694,1007 712,1034 733,1056 757,1077 784,1094 784,1068 778,1042 757,1030 738,1009 723,983 714,957 711,934 695,915'),
  crown: pts('711,934 723,930 736,934 750,929 765,930 780,942 793,959 800,972 807,987 805,1002 795,1013 785,1025 778,1042 757,1030 738,1009 723,983 714,957'),
  face: pts('680,980 675,991 670,1001 675,1009 673,1018 676,1026 676,1039 683,1047 693,1050 699,1056 704,1072 707,1096'),
  strap: pts('708,1030 696,1054 684,1067 681,1084 687,1101 692,1092 688,1078'),
  coat: pts('752,1082 781,1096 801,1134 822,1174 831,1200 833,1262 836,1330 839,1400 838,1450 830,1474 812,1480 790,1479 774,1470 754,1468 737,1474 720,1485 700,1487 684,1477 670,1463 655,1446 652,1420 650,1360 650,1300 654,1230 659,1165 664,1130 682,1114 708,1096 730,1090'),
  shirt: pts('708,1098 690,1126 675,1156 664,1190 659,1220'),
  arm: pts('818,1210 802,1246 792,1290 783,1340 771,1388 767,1424 744,1470'),
  sleeve: pts('735,1200 724,1262 713,1308 696,1330 685,1370 681,1396 676,1420 680,1450'),
  hand: pts('684,1480 677,1500 685,1522 700,1532 716,1537 722,1530 712,1514 708,1488'),
  legs: pts('661,1466 659,1520 662,1620 668,1720 672,1830 672,1925 735,1925 738,1800 742,1690 748,1800 750,1925 806,1925 808,1800 808,1660 806,1560 812,1480'),
  shoes: ['668,1925 652,1938 646,1952 660,1958 700,1957 736,1955 736,1926', '750,1926 740,1941 736,1954 760,1958 796,1957 808,1952 806,1926'].map(pts),
};
const STAND: P = [736, 1956];

/** 사진 끝에서 바깥으로 이어 긋는 선들. 왼쪽은 -1, 오른쪽은 1 */
const rnd = seeded(207);
const wave = (x0: number, y0: number, to: number, steps: number, sway: number, drift = 0): P[] => Array.from({ length: steps + 1 }, (_, i) => [x0 + ((to - x0) * i) / steps, y0 + (i ? (rnd() - 0.5) * sway : 0) + (drift * i) / steps]);
/** 구름의 아랫면. 사진 속 구름처럼 아래로 둥글게 처진 덩어리가 이어지다가 멀어질수록 잦아듭니다. */
function puff(x: number, y: number, side: number, many: number, rise: number) {
  let d = `M${n(x)} ${n(y)}`;
  for (let i = 0; i < many; i++) {
    const w = (74 + rnd() * 62) * (1 - i / (many * 2.2)) * side;
    const up = rise * (0.5 + rnd());
    d += `q${n(w * 0.1)} ${n(17 + rnd() * 12)} ${n(w * 0.52)} ${n(13 + rnd() * 6 - up)}t${n(w * 0.48)} ${n(-14 - rnd() * 6)}`;
  }
  return d;
}
const SKY = [[puff(0, 282, -1, 4, 5), puff(-64, 236, -1, 3, 3)], [puff(1182, 108, 1, 5, 3), puff(1182, 236, 1, 4, 4), puff(1300, 180, 1, 3, 2)]];
/** 노을을 이어 칠한 색연필. 지평선에 가까울수록 붉고, 사진에서 멀수록 드물어집니다. */
const GLOW = ([['clay', 406, 430, 30], ['rose', 368, 406, 26], ['lavender', 306, 368, 24], ['blue', 196, 300, 16]] as const).map(([tone, top, bottom, many]) => ({
  tone,
  d: [-1, 1].map((side) => Array.from({ length: many }, () => {
    const far = rnd() ** 1.7 * (tone === 'blue' ? 240 : 560);
    const x = side < 0 ? -far : 1182 + far;
    const y = top + rnd() * (bottom - top);
    const len = 46 + rnd() * 110;
    return `M${n(x)} ${n(y)}q${n((side * len) / 2)} ${n(rnd() * 5 - 2.5)} ${n(side * len)} ${n(rnd() * 4 - 2)}`;
  }).join('')),
}));
const GROUND = [
  [curve(wave(0, 438, -2600, 26, 3)), curve(wave(0, 470, -720, 8, 5, 6))],
  [curve(wave(1182, 445, 3600, 24, 3)), curve(wave(1182, 478, 1900, 8, 5, -4))],
];
const TUFTS = [-1, 1].map((side) => Array.from({ length: 24 }, () => {
  const x = (side < 0 ? 0 : 1182) + side * (30 + rnd() * 860);
  const y = 492 + rnd() ** 0.8 * 168;
  const r = 2 + ((y - 480) / 180) * 5;
  return rnd() < 0.4 ? `M${n(x - r)} ${n(y)}q${n(r)} ${n(-r * 0.7)} ${n(r * 2)} 0` : `M${n(x - r)} ${n(y - r)}L${n(x)} ${n(y)}M${n(x + r * 0.2)} ${n(y - r * 1.7)}L${n(x + r * 0.2)} ${n(y)}M${n(x + r * 1.4)} ${n(y - r)}L${n(x + r * 0.4)} ${n(y)}`;
}).join(''));
const STARS: P[] = [[-150, -84], [-330, -120], [-900, 40], [-1010, 190], [1270, -70], [1400, 20], [1560, -40], [1690, 120], [1840, 30]];

const Line = ({ d, w = 1, fill, soft, i = 0 }: { d: string; w?: number; fill?: Tone | 'oat' | 'coat'; soft?: boolean; i?: number }) => (
  <>
    {fill && <path className={clsx(fill === 'oat' || fill === 'coat' ? s[fill] : tones[fill], s.fill)} d={d} />}
    <path className={clsx(s.line, soft && s.soft)} d={d} pathLength={1} style={{ '--w': w, '--i': i } as React.CSSProperties} />
  </>
);
function Camel({ at, k, tone, i = 0 }: { at: P; k: number; tone: Tone; i?: number }) {
  const to = (l: readonly P[]) => put(l, FOOT, at, k);
  return (
    <g>
      <Line d={curve(to(CAMEL.body), true)} fill={tone} i={i} w={0.94} />
      {Math.abs(k) > 0.4 && CAMEL.lines.map((l, q) => <Line key={q} d={curve(to(l))} w={0.6} i={i + 4} soft />)}
      {Math.abs(k) > 0.4 && CAMEL.fur.map((l, q) => <Line key={q} d={curve(to(l))} w={0.6} i={i + 5} />)}
    </g>
  );
}
/** 노을을 바라보고 선 사람. 사진에서는 왼쪽을 보고 있어 뒤집었습니다. */
function Me({ at, k }: { at: P; k: number }) {
  const d = (l: readonly P[], closed = false) => curve(put(l, STAND, at, -k), closed);
  return (
    <g>
      {ME.shoes.map((l, q) => <Line key={q} d={d(l, true)} fill="ink" w={0.8} i={6} />)}
      <Line d={d(ME.legs)} fill="oat" i={5} />
      <Line d={d(ME.hand)} fill="paper" w={0.7} i={6} />
      <Line d={d(ME.coat, true)} fill="coat" i={3} />
      <Line d={d(ME.shirt)} w={0.7} i={6} />
      <Line d={d(ME.arm)} w={0.8} i={6} />
      <Line d={d(ME.sleeve)} w={0.6} i={7} soft />
      <Line d={d(ME.face)} fill="paper" i={2} />
      <Line d={d(ME.strap)} w={0.6} i={4} />
      <Line d={d(ME.crown, true)} fill="clay" i={1} />
      <Line d={d(ME.brim, true)} fill="clay" i={0} />
    </g>
  );
}

export default function AlbumDoor({ title, go, alt }: { title: ReactNode; go: ReactNode; alt: string }) {
  return (
    <section className={s.door} aria-labelledby="album-title" data-draw="">
      <div className={s.words}>
        <h2 id="album-title">{title}</h2>
        <Link href="/album" className={s.go} data-ph="about_album">
          {go}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5" /></svg>
        </Link>
      </div>
      <div className={s.scene}>
        <div className={clsx(tones.sheet, s.land)} aria-hidden="true">
          <svg viewBox="0 0 1182 666">
            {STARS.map(([x, y], i) => <path key={i} className={clsx(tones.ink, s.star)} style={{ '--i': i } as React.CSSProperties} d={sparkle(x, y, 6 + (i % 3) * 2.4)} />)}
            {[0, 1].map((k) => (
              <g key={k} className={k ? undefined : s.left}>
                <g className={s.glow}>{GLOW.map((g) => <path key={g.tone} data-tone={g.tone} d={g.d[k]} />)}</g>
                <g className={s.pencil}>
                  {SKY[k].map((d, i) => <Line key={i} d={d} w={0.72} soft i={i} />)}
                  {GROUND[k].map((d, i) => <Line key={i} d={d} w={i ? 0.6 : 1} soft={!!i} i={i} />)}
                  <path className={clsx(s.line, s.soft, s.tufts)} d={TUFTS[k]} />
                  {k ? <><Camel at={[1312, 570]} k={0.56} tone="paper" i={3} /><Camel at={[1424, 512]} k={-0.27} tone="paper" i={5} /></> : <Camel at={[-520, 474]} k={-0.17} tone="paper" i={4} />}
                </g>
              </g>
            ))}
          </svg>
        </div>
        <Link href="/album" className={s.photo} aria-label={alt} data-ph="about_album">
          <img src={PHOTO} width={1182} height={666} alt={alt} loading="lazy" decoding="async" />
        </Link>
        <div className={clsx(tones.sheet, s.land, s.front)} aria-hidden="true">
          <svg viewBox="0 0 1182 666"><g className={clsx(s.pencil, s.left)}><Me at={[-112, 640]} k={0.335} /></g></svg>
        </div>
      </div>
    </section>
  );
}
