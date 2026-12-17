/**
 * 서재 선반에 꽂을 책들을 한 모양으로 맞춥니다.
 * 공부 노트(시리즈), 읽은 책, 본 것에 대한 감상 글이 모두 같은 책등과 표지로 보이도록 합니다.
 */
import 'server-only';
import { BOOKS } from '@/data/books';
import { REVIEW_KIND_LABEL } from '@/data/site';
import { getPosts, getSeries, postArt } from './content';
import { hash } from './hash';
import { pencil } from './palette';

export type ShelfItem = {
  id: string;
  href: string;
  /** 책등과 표지 위쪽에 적히는 분류 */
  kind: string;
  title: string;
  sub?: string;
  /** 표지 아래쪽의 작은 글 (읽은 시기, 글 수) */
  meta?: string;
  /** 책등과 표지 색 */
  color: string;
  motif: string;
  /** 표지에 크게 적히는 한 줄 */
  line: string;
  /** 밑줄 그은 문장 */
  quote?: string;
  /** 책등 두께 (px) */
  width: number;
  /** 책등 높이 비율 (0.74 ~ 1) */
  height: number;
};

const BOOK_MOTIFS = ['openbook', 'bulb', 'sprout', 'moon', 'compass', 'star', 'mug', 'summit', 'eye', 'plane'];
const shape = (id: string) => ({
  width: 34 + (hash(id) % 3) * 5,
  height: 0.78 + ((hash(id + 'h') % 6) * 0.04),
});

export function studyItems(): ShelfItem[] {
  return getSeries()
    .filter((s) => s.data.kind === 'study')
    .map((s) => ({
      id: s.id,
      href: `/shelf/${s.id}`,
      kind: '공부 노트',
      title: s.data.title,
      sub: s.posts.length > 0 ? `${s.posts.length}편` : undefined,
      meta: s.data.status === 'done' ? '다 엮은 책' : '쓰는 중',
      color: pencil(s.data.color) ?? '#DDB877',
      motif: s.data.motif ?? 'books',
      line: s.data.description,
      width: 42,
      height: 0.96,
    }));
}

export function bookItems(): ShelfItem[] {
  return BOOKS.map((b, i) => ({
    id: b.id,
    href: `/shelf/books/${b.id}`,
    kind: b.status === 'reading' ? '읽는 중' : '읽은 책',
    title: b.title,
    sub: b.author,
    meta: `${b.when} ${b.status === 'reading' ? '부터' : '읽음'}`,
    color: pencil(b.color) ?? b.color,
    motif: BOOK_MOTIFS[i % BOOK_MOTIFS.length],
    line: b.line,
    quote: b.quotes[0]?.text,
    ...shape(b.id),
  }));
}

export function reviewItems(): ShelfItem[] {
  return getPosts()
    .filter((p) => p.data.category === 'review' && p.data.review)
    .map((p) => {
      const art = postArt(p);
      return {
        id: p.id,
        href: `/posts/${p.id}`,
        kind: REVIEW_KIND_LABEL[p.data.review!.kind],
        title: p.data.review!.title,
        meta: p.data.date.toISOString().slice(0, 7).replace('-', '.'),
        color: art.bg,
        motif: art.motif,
        line: p.data.description ?? p.data.title,
        ...shape(p.id),
      };
    });
}
