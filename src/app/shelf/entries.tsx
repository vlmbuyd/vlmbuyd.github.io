import { Lexer, Parser, TextRenderer } from 'marked';
import Thumbnail from '@/components/Thumbnail';
import { postArt, type Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle, thumbPhoto } from '@/lib/journalPhoto';
import type { RailEntry } from './JournalRail';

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
  const { title, date } = post.data;
  const photo = thumbPhoto(post.data);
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
    picture: photo ? (
      <img src={photo} style={journalPhotoStyle(photo)} loading="lazy" decoding="async" alt="" />
    ) : (
      <Thumbnail art={{ ...art, look: 'paper' }} shape="square" />
    ),
  };
}

/** 최근에 쓴 글이 먼저 오도록 날짜 내림차순으로 정렬합니다. */
export const newestFirst = (posts: Post[]) => [...posts].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
