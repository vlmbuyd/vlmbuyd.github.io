'use client';

import { useEffect, useRef, useState } from 'react';
import { REVIEW_KIND_LABEL } from '@/data/site';
import { DRAFT_IMAGE, keptId, storeImage } from '../lib/images';
import { imageURL } from '../lib/store';
import type { Meta, Review } from '../lib/frontmatter';
import Choice from './Choice';
import s from '../write.module.css';

const kinds = (Object.keys(REVIEW_KIND_LABEL) as Review['kind'][]).map(value => ({ value, label: REVIEW_KIND_LABEL[value] }));

export function useReviewPhoto(value?: string) {
  const [resolved, setResolved] = useState<{ id: string; url?: string }>();
  // 막 발행한 사진은 사이트에 올라가기 전이라, 이 기기에 있는 원본을 먼저 찾습니다.
  const id = keptId(value);
  useEffect(() => {
    if (!id) return;
    let current = true;
    imageURL(id).catch(() => undefined).then(url => { if (current) setResolved({ id, url }); });
    return () => { current = false; };
  }, [id]);
  if (!id) return value;
  if (resolved?.id !== id) return undefined;
  return resolved.url ?? (value!.startsWith(DRAFT_IMAGE) ? undefined : value);
}

type Props = {
  meta: Meta;
  draftId: string;
  onChange: (patch: Partial<Meta>) => void;
  onError: (message: string) => void;
  onNext: () => void;
};

export default function ReviewFields({ meta, draftId, onChange, onError, onNext }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const photo = useReviewPhoto(meta.photo);
  const review = meta.review ?? { title: '', kind: 'etc' };
  const name = review.kind === 'book' ? '책 제목' : '작품 제목';
  const ratings = [5, 4, 3, 2, 1, 0];
  if (review.rating != null && !ratings.includes(review.rating)) ratings.unshift(review.rating);
  return (
    <div className={s.review} role="group" aria-label="작품 정보">
      <div className={s.work}>
        <Choice
          id="review-kind"
          label="작품 종류"
          value={review.kind}
          options={kinds}
          onChange={kind => onChange({ review: { ...review, kind } })}
        />
        <input
          id="review-title"
          aria-label={name}
          placeholder={name}
          value={review.title}
          onChange={e => onChange({ review: { ...review, title: e.target.value } })}
          onKeyDown={e => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            onNext();
          }}
        />
      </div>
      <div className={s.reviewOptions}>
        <Choice
          id="review-rating"
          label="별점"
          value={String(review.rating ?? '')}
          options={[{ value: '', label: '별점 없음' }, ...ratings.map(r => ({ value: String(r), label: r + '점' }))]}
          onChange={v => onChange({ review: { ...review, rating: v ? Number(v) : undefined } })}
        />
        <label>
          <input id="review-spoiler" type="checkbox" checked={!!meta.spoiler} onChange={e => onChange({ spoiler: e.target.checked || undefined })} />
          스포일러
        </label>
        <span className={s.photoField}>
          <button type="button" disabled={busy} onClick={() => input.current?.click()} aria-label={meta.photo ? '대표 사진 바꾸기' : '대표 사진 고르기'}>
            {photo && <img src={photo} alt="" />}
            {busy ? '불러오는 중' : meta.photo ? '바꾸기' : '대표 사진'}
          </button>
          {meta.photo && (
            <button type="button" disabled={busy} aria-label="대표 사진 빼기" onClick={() => onChange({ photo: undefined })}>×</button>
          )}
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            onChange={async e => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              setBusy(true);
              try {
                const { src } = await storeImage(file, draftId);
                onChange({ photo: src });
              } catch {
                onError('대표 사진을 불러오지 못했어요.');
              } finally {
                setBusy(false);
              }
            }}
          />
        </span>
      </div>
    </div>
  );
}
