'use client';
/**
 * 목차 맨 아래, 한 해를 얼마나 읽었는지 보여 주는 연필 줄.
 * - 아직 읽지 않은 길은 가운데 일기 옆 연필 점선처럼 옅은 점선으로 남겨 둡니다.
 * - 읽은 만큼은 일기장 색 잉크로 덧그어지고, 끝에는 지금 읽는 장을 짚는 작은 동그라미가 따라갑니다.
 * - 달이 바뀌는 자리에 짧은 눈금을 긋고, 지나온 달의 눈금은 잉크 색으로 바뀝니다.
 * - 줄 끝의 작은 별은 그해의 마지막 장에 닿으면 칠해집니다.
 * 선은 실제 폭(px)에 맞춰 긋고, 같은 해는 늘 같은 떨림으로 그립니다.
 * 화면 읽기 프로그램에는 progressbar 로 "몇 장 중 몇 번째"를 알려 줍니다.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { rng } from '@ds/visuals/hash';
import s from './DiaryProgress.module.css';

const H = 18;
const MID = 9;
/** 줄 끝에 별을 둘 자리 */
const END = 15;
const f = (n: number) => Math.round(n * 10) / 10;

/** 왼쪽에서 오른쪽으로 손으로 그은 듯 살짝 굽이치는 한 줄. */
function linePath(w: number, seed: string) {
  const r = rng(`progress:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const x0 = 3;
  const x1 = Math.max(x0 + 20, w - END - 4);
  const steps = Math.max(2, Math.round((x1 - x0) / 46));
  const seg = (x1 - x0) / steps;
  let y = MID + j(1.2);
  let d = `M${f(x0)} ${f(y)}`;
  for (let i = 1; i <= steps; i++) {
    const xa = x0 + seg * (i - 1);
    const ny = MID + j(2.6);
    d += ` C${f(xa + seg * 0.35)} ${f(y + j(3))} ${f(xa + seg * 0.65)} ${f(ny + j(3))} ${f(xa + seg)} ${f(ny)}`;
    y = ny;
  }
  return d;
}

/** 줄을 가로지르는 짧은 눈금. 세로로 조금 기울게 긋습니다. */
function tickPath(x: number, y: number, seed: string) {
  const r = rng(`progress-tick:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const lean = 0.8 + r() * 1.2;
  return `M${f(x - lean + j(0.6))} ${f(y - 4.4 + j(0.8))} Q${f(x + j(0.8))} ${f(y)} ${f(x + lean + j(0.6))} ${f(y + 4.4 + j(0.8))}`;
}

/** 지금 읽는 자리를 두르는 작은 동그라미. 시작과 끝이 살짝 겹칩니다. */
function ringPath(seed: string) {
  const r = rng(`progress-ring:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const R = 3.6;
  return `M${f(R * 0.9)} ${f(-R * 0.5 + j(0.6))} C${f(R * 0.6)} ${f(-R * 1.3)} ${f(-R * 1.2)} ${f(-R * 1.1 + j(0.6))} ${f(-R * 1.05)} ${f(j(0.6))} C${f(-R * 0.9)} ${f(R * 1.2)} ${f(R * 1.1 + j(0.6))} ${f(R * 1.1)} ${f(R * 1.05)} ${f(-R * 0.1)} L${f(R * 0.5 + j(0.6))} ${f(-R * 0.9)}`;
}

/** 줄 끝의 네 갈래 별 */
const STAR = 'M0 -5.2 C0.6 -1.4 1.4 -0.6 5.2 0 C1.4 0.6 0.6 1.4 0 5.2 C-0.6 1.4 -1.4 0.6 -5.2 0 C-1.4 -0.6 -0.6 -1.4 0 -5.2 Z';

type Props = {
  /** 같은 해는 같은 선으로 */
  seed: string;
  /** 지금 읽는 장의 순서(0부터) */
  index: number;
  total: number;
  /** 달이 바뀌는 장의 순서(0부터). 첫 달은 빼고 줍니다. */
  marks: number[];
  label: string;
  valueText: string;
};

export default function DiaryProgress({ seed, index, total, marks, label, valueText }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const [w, setW] = useState(0);
  const [len, setLen] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const next = Math.round(e.contentRect.width);
      if (next) setW(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const d = useMemo(() => (w ? linePath(w, seed) : ''), [w, seed]);

  // 선을 다 그은 뒤 길이를 재서 눈금과 동그라미 자리를 정합니다.
  useLayoutEffect(() => {
    if (lineRef.current && d) setLen(lineRef.current.getTotalLength());
  }, [d]);

  // 처음에는 빈 줄로 두었다가 다음 장면에서 읽은 만큼 펜으로 긋습니다.
  useEffect(() => {
    if (!len || ready) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, [len, ready]);

  const p = total > 0 ? (index + 1) / total : 0;
  const shown = ready ? p : 0;
  const at = (t: number) => {
    const line = lineRef.current;
    if (!line || !len) return { x: 0, y: MID };
    const pt = line.getPointAtLength(Math.min(1, Math.max(0, t)) * len);
    return { x: pt.x, y: pt.y };
  };
  const head = at(shown);
  const done = total > 0 && index >= total - 1;

  return (
    <div
      className={s.progress}
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={index + 1}
      aria-valuetext={valueText}
    >
      <svg ref={svgRef} className={s.svg} viewBox={w ? `0 0 ${w} ${H}` : undefined} height={H} aria-hidden="true" focusable="false">
        {d && (
          // 연필 결은 묶음 전체에 한 번 입힙니다. 빈 상자를 깔아 필터 영역이 줄보다 넉넉하게 잡히게 합니다.
          <g className={s.pencil}>
            <rect width={w} height={H} fill="none" />
            <path className={s.track} d={d} />
            <path ref={lineRef} className={s.ink} d={d} pathLength={1} style={{ '--p': shown } as CSSProperties} />
            {len > 0 &&
              marks.map((i) => {
                const t = i / total;
                const { x, y } = at(t);
                return <path key={i} className={s.tick} data-passed={index >= i || undefined} d={tickPath(x, y, `${seed}:${i}`)} />;
              })}
            {len > 0 && (
              <g className={s.head} style={{ transform: `translate(${f(head.x)}px, ${f(head.y)}px)` }}>
                <circle className={s.headDot} r={1.6} />
                <path className={s.headRing} d={ringPath(seed)} />
              </g>
            )}
            <g className={s.star} data-done={done || undefined} transform={`translate(${w - END / 2 - 1} ${MID})`}>
              <path d={STAR} />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
