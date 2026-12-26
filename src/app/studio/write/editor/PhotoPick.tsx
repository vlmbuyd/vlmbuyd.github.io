'use client';

import { useRef, useState } from 'react';
import { storeImage } from '../lib/images';
import { useReviewPhoto } from './ReviewFields';
import s from './info.module.css';

/** 사진 한 장 고르기. 고른 사진은 이 기기에 두었다가 발행할 때 함께 올립니다. */
export default function PhotoPick({ id, value, draftId, label, onChange, onError }: { id: string; value?: string; draftId: string; label: string; onChange: (src?: string) => void; onError: (m: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const photo = useReviewPhoto(value);
  return (
    <span className={s.photo}>
      {photo && <img src={photo} alt="" />}
      <button type="button" id={id} disabled={busy} onClick={() => input.current?.click()}>{busy ? '불러오는 중' : value ? `${label} 바꾸기` : `${label} 고르기`}</button>
      {value && <button type="button" onClick={() => onChange(undefined)}>빼기</button>}
      <input ref={input} type="file" accept="image/*" hidden onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setBusy(true);
        try {
          onChange((await storeImage(file, draftId)).src);
        } catch {
          onError('사진을 불러오지 못했어요. 다른 형식으로 다시 골라 주세요.');
        } finally {
          setBusy(false);
        }
      }} />
    </span>
  );
}
