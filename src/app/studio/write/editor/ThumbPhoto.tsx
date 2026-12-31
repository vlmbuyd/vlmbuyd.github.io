'use client';

/** 썸네일로 쓸 사진을 올리는 칸. 누르기, 끌어다 놓기, 붙여넣기, 본문 사진 고르기를 모두 받습니다. */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { storeImage } from '../lib/images';
import { useReviewPhoto } from './ReviewFields';
import s from './info.module.css';

const imageIn = (data: DataTransfer | null) => Array.from(data?.files ?? []).find((f) => f.type.startsWith('image/'));

/** 글에 든 사진의 주소. 같은 사진은 한 번만 셉니다. */
export const photosIn = (markdown: string) => [...new Set([...markdown.matchAll(/!\[[^\]]*\]\(\s*<?([^\s)>]+)|<img\b[^>]*?\ssrc="([^"]+)"/g)].map((m) => m[1] ?? m[2]))];

/** 사진 파일 하나를 받아 이 기기에 담는 일. 칸 밖(편집기 머리의 썸네일)에서도 같은 것을 씁니다. */
export function useThumbDrop(draftId: string, onPhoto: (src: string) => void, onError: (m: string) => void) {
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const take = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      onPhoto((await storeImage(file, draftId)).src);
    } catch {
      onError('사진을 불러오지 못했어요. JPG나 PNG로 다시 골라 주세요.');
    } finally {
      setBusy(false);
    }
  };
  const drop = {
    'data-over': over || undefined,
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes('Files')) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes('Files')) return;
      e.preventDefault();
      setOver(false);
      const file = imageIn(e.dataTransfer);
      if (file) void take(file);
      else onError('사진 파일만 썸네일로 쓸 수 있어요.');
    },
  };
  return { busy, take, drop };
}

function Pick({ src, on, onClick }: { src: string; on: boolean; onClick: () => void }) {
  const url = useReviewPhoto(src);
  return (
    <button type="button" aria-pressed={on} aria-label="본문의 이 사진을 썸네일로 쓰기" onClick={onClick}>
      {url && <img src={url} alt="" />}
    </button>
  );
}

export default function ThumbPhoto({ value, draftId, body, onChange, onError }: { value?: string; draftId: string; body: string; onChange: (src?: string) => void; onError: (m: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const url = useReviewPhoto(value);
  const { busy, take, drop } = useThumbDrop(draftId, onChange, onError);
  const inBody = photosIn(body);
  const paste = useRef(take);
  paste.current = take;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = imageIn(e.clipboardData);
      if (!file) return;
      e.preventDefault();
      e.stopPropagation();
      void paste.current(file);
    };
    // 커서가 본문에 남아 있어도 본문이 아니라 썸네일에 붙습니다.
    window.addEventListener('paste', onPaste, true);
    return () => window.removeEventListener('paste', onPaste, true);
  }, []);
  return (
    <div className={s.upload}>
      <button type="button" id="thumb-upload" className={clsx(s.drop, value && s.filled)} disabled={busy} onClick={() => input.current?.click()} aria-label={value ? '썸네일 사진 바꾸기' : '썸네일 사진 올리기'} {...drop}>
        {url && <img src={url} alt="지금 썸네일 사진" />}
        <span>
          <b>{busy ? '불러오는 중' : value ? '다른 사진으로 바꾸기' : '사진 올리기'}</b>
          {!busy && !value && <small>눌러서 고르거나, 끌어다 놓거나, 복사한 사진을 붙여 넣으세요</small>}
        </span>
      </button>
      <input
        ref={input} id="thumb-file" type="file" accept="image/*" hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          void take(file);
        }}
      />
      {inBody.length > 0 && (
        <div className={s.inBody} role="group" aria-label="본문에 있는 사진">
          <span>본문에 있는 사진에서 고르기</span>
          <div>{inBody.map((src) => <Pick key={src} src={src} on={src === value} onClick={() => onChange(src)} />)}</div>
        </div>
      )}
      {value && <button type="button" id="thumb-remove" className={s.remove} onClick={() => onChange(undefined)}>사진 빼고 낙서 쓰기</button>}
    </div>
  );
}
