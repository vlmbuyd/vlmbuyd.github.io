'use client';

/** 발행하면 글 목록에 놓일 카드. 블로그의 카드 부품을 그대로 쓰고, 누르면 옮겨 가지 않게 막아 둡니다. */
import PostCard from '@/components/PostCard';
import type { Art } from '@/lib/art';
import { cardTags } from '@/lib/cardTags';
import { CATEGORY_META } from '@/data/site';
import { metaPhoto, readFields } from '../lib/fields';
import { reviewForPost, type Meta } from '../lib/frontmatter';
import { useReviewPhoto } from './ReviewFields';
import s from './info.module.css';

export default function CardPreview({ meta, slug, art, compact }: { meta: Meta; slug: string; art: Art; compact?: boolean }) {
  const { alsoIn } = readFields(meta.extra);
  const photo = useReviewPhoto(metaPhoto(meta));
  const alsoPhoto = useReviewPhoto(alsoIn?.photo);
  const title = meta.title || '제목 없음';
  const card = {
    id: slug || 'draft', title, description: meta.description, category: meta.category,
    date: meta.date && !Number.isNaN(Date.parse(meta.date)) ? new Date(meta.date).toISOString() : new Date().toISOString(),
    tags: meta.tags, cardTags: cardTags(meta.tags, title), art, photo, review: reviewForPost(meta),
  };
  const one = <div className={s.card} inert data-card-preview=""><PostCard post={card} /></div>;
  if (compact) return one;
  return (
    <div className={s.cards}>
      <figure>{one}<figcaption>{CATEGORY_META[meta.category].label} 목록의 카드</figcaption></figure>
      {alsoIn && alsoIn.category !== meta.category && (
        <figure>
          <div className={s.card} inert><PostCard post={{ ...card, category: alsoIn.category, photo: alsoPhoto ?? photo, review: undefined }} /></div>
          <figcaption>{CATEGORY_META[alsoIn.category].label} 목록에도 놓이는 카드</figcaption>
        </figure>
      )}
      <p>제목과 설명이 길면 카드에서는 끝이 잘려요. 태그는 앞의 두 개만 보여요.</p>
    </div>
  );
}
