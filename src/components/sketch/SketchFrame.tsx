'use client';
/**
 * 부모를 연필로 두른 테두리. 부모 크기를 재서 그 크기에 맞는 선을 긋습니다.
 * - kind="box"  : 둥근 상자. fill 을 주면 같은 모양으로 안쪽을 칠합니다.
 * - kind="vline": 왼쪽에 내려 긋는 세로 선.
 * - open        : 상자의 오른쪽 변 가운데를 살짝 터 둡니다. 틈으로 옆 그림까지 줄을 이을 때 씁니다.
 * drawn 이 켜질 때 펜으로 그리듯 선이 이어지고, 꺼지면 빠르게 지워집니다.
 * 부모에는 position 이 있어야 합니다.
 */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { boxPath, openBoxPath, vlinePath } from '@/lib/pencilFrame';
import s from './Sketch.module.css';

type Props = { seed: string; kind?: 'box' | 'vline'; radius?: number; fill?: boolean; open?: boolean; drawn?: boolean; className?: string };

export default function SketchFrame({ seed, kind = 'box', radius = 14, fill, open, drawn = true, className }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      const h = Math.round(e.contentRect.height);
      setSize((old) => (old && old[0] === w && old[1] === h ? old : w && h ? [w, h] : old));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 처음 한 번은 지운 상태로 그려 두고, 다음 장면에서 펜을 움직입니다.
  useEffect(() => {
    if (!size || ready) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, [size, ready]);

  const [w, h] = size ?? [0, 0];
  return (
    <svg
      ref={ref}
      className={clsx(s.frame, kind === 'vline' && s.vline, className)}
      viewBox={size ? `0 0 ${w} ${h}` : undefined}
      aria-hidden="true"
      focusable="false"
      data-ceiling={kind === 'box' ? radius : undefined}
    >
      {size && fill && kind === 'box' && <path className={s.fill} d={boxPath(w, h, seed, radius, true)} />}
      {size && (
        <path
          className={clsx(s.stroke, drawn && ready && s.drawn)}
          pathLength={1}
          d={kind === 'vline' ? vlinePath(h, seed, w / 2) : open ? openBoxPath(w, h, seed, radius) : boxPath(w, h, seed, radius)}
        />
      )}
    </svg>
  );
}
