'use client';

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { PhotoCrop } from '@/lib/photoLayout';
import s from './PhotoCropper.module.css';

type Props = {
  src: string;
  alt: string;
  initial?: PhotoCrop;
  onApply: (crop: PhotoCrop | null) => void;
  onClose: () => void;
};

const full: PhotoCrop = { x: 0, y: 0, width: 100, height: 100 };
const ratios = [['자유', 0], ['1:1', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['3:4', 3 / 4], ['9:16', 9 / 16]] as const;
const grips = { move: '선택 영역 이동', nw: '왼쪽 위 모서리', ne: '오른쪽 위 모서리', sw: '왼쪽 아래 모서리', se: '오른쪽 아래 모서리' };
type Grip = keyof typeof grips;
type Drag = { pointer: number; x: number; y: number; rect: DOMRect; start: PhotoCrop; grip: Grip };

const bound = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** 너비와 높이는 각각 원본에서 차지하는 백분율입니다. 비율을 바꿔도 선택한 곳을 중심으로 둡니다. */
function fit(crop: PhotoCrop, ratio: number): PhotoCrop {
  if (!ratio) return crop;
  const span = Math.max(crop.width, crop.height);
  const width = Math.min(span, span * ratio);
  const height = Math.min(span, span / ratio);
  return {
    x: bound(crop.x + (crop.width - width) / 2, 0, 100 - width),
    y: bound(crop.y + (crop.height - height) / 2, 0, 100 - height),
    width,
    height,
  };
}

/** 반대쪽 꼭짓점을 고정하고, 비율을 고른 경우 가로와 세로가 동시에 원본에 들어오도록 제한합니다. */
function adjust(crop: PhotoCrop, grip: Grip, dx: number, dy: number, ratio: number): PhotoCrop {
  if (grip === 'move') {
    return { ...crop, x: bound(crop.x + dx, 0, 100 - crop.width), y: bound(crop.y + dy, 0, 100 - crop.height) };
  }
  const left = grip.endsWith('w');
  const top = grip.startsWith('n');
  const anchorX = left ? crop.x + crop.width : crop.x;
  const anchorY = top ? crop.y + crop.height : crop.y;
  const maxW = left ? anchorX : 100 - anchorX;
  const maxH = top ? anchorY : 100 - anchorY;
  const rawW = crop.width + (left ? -dx : dx);
  const rawH = crop.height + (top ? -dy : dy);
  const minW = Math.min(5, crop.width);
  const minH = Math.min(5, crop.height);
  let width = bound(rawW, minW, maxW);
  let height = bound(rawH, minH, maxH);
  if (ratio) {
    const max = Math.min(maxW, maxH * ratio);
    const min = Math.min(max, Math.max(minW, minH * ratio));
    width = bound(Math.abs(dx) >= Math.abs(dy * ratio) ? rawW : rawH * ratio, min, max);
    height = width / ratio;
  }
  return { x: left ? Math.max(0, anchorX - width) : anchorX, y: top ? Math.max(0, anchorY - height) : anchorY, width, height };
}

export default function PhotoCropper({ src, alt, initial, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const titleId = useId();
  const hintId = useId();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [crop, setCrop] = useState(initial ?? full);
  const [preset, setPreset] = useState(0);
  const aspect = size ? size.width / size.height : 1;
  const ratio = preset / aspect;

  useLayoutEffect(() => {
    const el = dialog.current!;
    const previous = document.activeElement;
    const body = document.body.style;
    const overflow = body.overflow;
    body.overflow = 'hidden';
    el.showModal();
    return () => {
      body.overflow = overflow;
      el.close();
      if (previous instanceof HTMLElement && previous.isConnected && document.activeElement === document.body) previous.focus({ preventScroll: true });
    };
  }, []);

  function choose(value: number) {
    setPreset(value);
    setCrop((current) => fit(current, value / aspect));
  }

  function start(e: PointerEvent<HTMLDivElement>, grip: Grip) {
    if (!e.isPrimary || e.button !== 0 || !photo.current || drag.current) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, grip, start: crop, rect: photo.current.getBoundingClientRect() };
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    const dx = (e.clientX - d.x) * 100 / d.rect.width;
    const dy = (e.clientY - d.y) * 100 / d.rect.height;
    setCrop(adjust(d.start, d.grip, dx, dy, ratio));
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    if (e.type === 'pointerup') move(e);
    else setCrop(d.start);
    drag.current = null;
  }

  function nudge(e: KeyboardEvent<HTMLDivElement>, grip: Grip) {
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    const step = e.shiftKey ? 5 : 1;
    setCrop((current) => adjust(current, grip, dx * step, dy * step, ratio));
  }

  function apply() {
    if (!size || failed || drag.current) return;
    onApply(crop.width >= 99.9999 && crop.height >= 99.9999 ? null : crop);
  }

  const rect = { left: crop.x + '%', top: crop.y + '%', width: crop.width + '%', height: crop.height + '%' };
  const position = `왼쪽 ${Math.round(crop.x)}%, 위 ${Math.round(crop.y)}%, 너비 ${Math.round(crop.width)}%, 높이 ${Math.round(crop.height)}%`;

  return (
    <dialog
      className={s.dialog}
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.metaKey || e.ctrlKey) {
          if (e.key === 'Enter') { e.preventDefault(); apply(); }
          if (e.key.toLowerCase() === 's') e.preventDefault();
        }
      }}
    >
      <header className={s.header}>
        <h2 id={titleId}>사진 자르기</h2>
        {size && <span className={s.dimensions}>{Math.round(size.width * crop.width / 100)} × {Math.round(size.height * crop.height / 100)} px</span>}
        <button type="button" className={s.close} aria-label="사진 자르기 닫기" onClick={onClose}>✕</button>
      </header>

      <div className={s.stage}>
        {!size && <p role="status">{failed ? '사진을 불러오지 못했어요.' : '사진을 불러오고 있어요.'}</p>}
        <div ref={photo} className={s.photo} style={{ width: size ? `min(100%, calc(var(--photo-limit) * ${aspect}))` : '0' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            onLoad={({ currentTarget: img }) => setSize({ width: img.naturalWidth, height: img.naturalHeight })}
            onError={() => setFailed(true)}
          />
          {size && (
            <>
              <div className={s.mask} aria-hidden="true"><span style={rect} /></div>
              <div className={s.selection} style={rect} role="group" aria-label="자르기 영역">
                {(Object.keys(grips) as Grip[]).map((grip) => (
                  <div
                    key={grip}
                    className={s[grip]}
                    data-grip={grip}
                    role="group"
                    tabIndex={0}
                    aria-label={grips[grip]}
                    aria-describedby={hintId}
                    aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
                    onPointerDown={(e) => start(e, grip)}
                    onPointerMove={move}
                    onPointerUp={finish}
                    onPointerCancel={finish}
                    onLostPointerCapture={finish}
                    onKeyDown={(e) => nudge(e, grip)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className={s.controls}>
        <div className={s.ratios} role="group" aria-label="사진 비율">
          {ratios.map(([label, value]) => (
            <button key={label} type="button" disabled={!size} aria-pressed={preset === value} onClick={() => choose(value)}>{label}</button>
          ))}
        </div>
        <p id={hintId} className={s.hint}>
          모서리로 크기를 조절하고 안쪽을 끌어 위치를 바꿔요.
          <span className={s.original}>글에는 선택한 부분만 보여요. 원본 사진은 바뀌지 않아요.</span>
          <span className={s.keyboard}>Tab으로 영역이나 모서리를 고르고 방향키로 조절해요.</span>
        </p>
        <span className={s.sr} aria-live="polite">{position}</span>
      </div>
      <footer className={s.actions}>
        <button type="button" disabled={!size} onClick={() => { setPreset(0); setCrop(full); }}>초기화</button>
        <button type="button" onClick={onClose}>취소</button>
        <button type="button" disabled={!size || failed} className={s.apply} onClick={apply}>적용</button>
      </footer>
    </dialog>
  );
}
