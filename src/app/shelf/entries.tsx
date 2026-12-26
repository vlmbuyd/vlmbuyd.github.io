import { Lexer, Parser, TextRenderer } from 'marked';
import Thumbnail from '@/components/Thumbnail';
import { postArt, type Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { seriesStatus } from '@/lib/shelf';
import type { Series } from '@/lib/content';
import type { RailEntry } from './JournalRail';
import Volume from './Volume';

function excerpt({ body, data }: Post) {
  if (data.spoiler) return data.description;
  const parser = new Parser();
  const renderer = new TextRenderer();
  for (const block of Lexer.lex(body)) {
    if (block.type !== 'paragraph' || !block.tokens) continue;
    const line = parser
      .parseInline(block.tokens, renderer)
      .replace(/<[^>]*>/g, '')
      .replace(/\{\{([^{}]+)\}\}|==([^=]+)==/g, '$1$2')
      .replace(/\s+/g, ' ')
      .trim();
    if (line.length >= 18) return line.length > 90 ? line.slice(0, 90) + '…' : line;
  }
  return data.description;
}

export function journalEntry(post: Post): RailEntry {
  const { title, date, photo, category } = post.data;
  const [, label, headline] = title.match(/^\[([^\]]+)\]\s*(.*)$/) ?? [];
  const art = postArt(post);
  return {
    id: post.id,
    href: `/posts/${post.id}`,
    title: (headline || title).trim(),
    label,
    excerpt: post.data.motif === 'boostcamp' ? post.data.description : excerpt(post),
    date: date.toISOString(),
    dateLabel: formatDate(date, 'short'),
    // 사진이 먼저인 건 회고와 감상 글뿐입니다. 개발 글은 본문 머리와 같은 낙서를 씁니다.
    picture: (category === 'journal' || category === 'review') && photo ? (
      <img src={photo} style={journalPhotoStyle(photo)} loading="lazy" decoding="async" alt="" />
    ) : (
      <Thumbnail art={{ ...art, look: 'paper' }} shape="square" />
    ),
  };
}

/** 최근에 쓴 글이 먼저 오도록 날짜 내림차순으로 정렬합니다. */
export const newestFirst = (posts: Post[]) => [...posts].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

/** 서가의 한 권을 독서 기록처럼 큰 표지와 책등으로 보여 줍니다. */
export function volumeEntry(v: Series, number?: number): RailEntry {
  return {
    id: v.id,
    href: `/shelf/${v.id}`,
    title: v.data.title,
    excerpt: v.data.description.replace(/\n/g, ' '),
    meta: [v.posts.length ? `${v.posts.length}편` : '아직 정리한 글이 없습니다', seriesStatus(v)],
    picture: <Volume series={v} number={number} />,
  };
}
