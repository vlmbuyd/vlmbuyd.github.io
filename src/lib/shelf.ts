/**
 * 서재 선반에 꽂을 책들을 한 모양으로 맞춥니다.
 * 공부 노트(시리즈), 읽은 책, 본 것에 대한 감상 글이 모두 같은 책등과 표지로 보이도록 합니다.
 */
import 'server-only';
import { getBooks } from './books';
import { coverSpec } from './bookcover';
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
  /** 책등에 세로로 적을 짧은 이름. 없으면 title 을 씁니다. */
  spine?: string;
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
  /** 책이면 교보문고 검색 주소 */
  buy?: string;
  /** 책이면 표지를 그리는 데 쓰는 정보 */
  cover?: { id: string; title: string; author: string; color: string };
};

const shape = (id: string) => ({
  width: 34 + (hash(id) % 3) * 5,
  height: 0.78 + (hash(id + 'h') % 6) * 0.04,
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
      ...shape(s.id),
    }));
}

/** 내가 연재한 글 묶음 (knot, React, 우아한테크코스 시리즈 등) */
export function writtenItems(): ShelfItem[] {
  return getSeries()
    .filter((s) => s.data.kind === 'writing' && s.posts.length > 0)
    .map((s, i) => ({
      id: s.id,
      href: `/shelf/${s.id}`,
      kind: '쓴 시리즈',
      title: s.data.title,
      sub: `${s.posts.length}편`,
      meta: s.data.status === 'done' ? '완결' : '이어 쓰는 중',
      color: pencil(s.data.color) ?? ['#8FA6EC', '#B7A8DB', '#A2BC9C'][i % 3],
      motif: s.data.motif ?? ['pencil', 'layers', 'compass'][i % 3],
      line: s.data.description,
      ...shape(s.id),
    }));
}

export function bookItems(): ShelfItem[] {
  return getBooks().map((b) => ({
    id: b.id,
    href: `/shelf/books/${b.id}`,
    kind: '읽은 책',
    title: b.title,
    sub: b.author,
    meta: `${b.when} 읽음`,
    color: pencil(b.color) ?? b.color,
    motif: coverSpec(b.id).motif,
    line: b.line,
    quote: b.firstQuote,
    buy: b.buy,
    cover: { id: b.id, title: b.title, author: b.author, color: b.color },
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

/** 회고와 떠도는 생각들. 개인 기록 서가에 함께 꽂습니다. */
export function journalItems(): ShelfItem[] {
  return getPosts()
    .filter((p) => p.data.category === 'journal')
    .map((p) => {
      const art = postArt(p);
      const title = p.data.title.trim();
      const tag = title.match(/^\[([^\]]+)\]\s*(.*)$/);
      return {
        id: p.id,
        href: `/posts/${p.id}`,
        kind: tag ? tag[1] : /회고/.test(title) ? '회고' : '생각',
        title,
        spine: tag ? tag[2].replace(/^[\d-]+주차:\s*/, '') : title,
        meta: p.data.date.toISOString().slice(0, 10).replaceAll('-', '.'),
        color: art.bg,
        motif: art.motif,
        line: p.data.description ?? '',
        ...shape(p.id),
      };
    });
}
