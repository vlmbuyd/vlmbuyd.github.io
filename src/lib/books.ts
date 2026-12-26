/**
 * 독서 기록을 content/books 의 마크다운에서 읽어 옵니다.
 * 본문 규칙
 * - `## 제목` 은 소제목입니다.
 * - `> **18-19p** ...` 처럼 인용 블록으로 쓴 것은 책에서 밑줄 그은 문장입니다. 첫 굵은 글이 쪽수입니다.
 * - 그냥 문단은 내가 적은 글입니다. 연속한 문단은 한 덩어리가 되고, `@2024.03.13` 줄이 그 덩어리를 닫으며 날짜가 됩니다.
 */
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { renderInline } from './markdown';

export type BookBlock =
  | { type: 'heading'; text: string }
  | { type: 'quote'; page: string; paras: string[] }
  | { type: 'mine'; paras: string[]; date?: string };

export type Book = {
  id: string;
  title: string;
  coverTitle: string;
  author: string;
  status: 'reading' | 'finished';
  when: string;
  started?: string;
  finished?: string;
  stars: number;
  color: string;
  /** 처음 화면의 최근 글 카드에 올리는 낙서와 그 색. 책 내용에 맞춰 그리고, 없으면 펼친 책과 표지 색을 씁니다. */
  motif?: string;
  motifColor?: string;
  line: string;
  format?: string;
  categories: string[];
  blocks: BookBlock[];
  quoteCount: number;
  lastMarkedPage: number;
  firstQuote?: string;
  /** 교보문고 검색 주소 */
  buy: string;
};

const DIR = path.join(process.cwd(), 'content', 'books');
const PAGE = /^\*\*(\d[\dp~\-,]*)\*\*\s*/;

export const bookSearchUrl = (title: string) => `https://search.kyobobook.co.kr/search?keyword=${encodeURIComponent(title)}`;

const day = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'string' ? v : undefined);

export function parseBody(body: string): BookBlock[] {
  const blocks: BookBlock[] = [];
  let mine: string[] = [];
  const closeMine = (date?: string) => {
    if (mine.length > 0 || date) blocks.push({ type: 'mine', paras: mine, date });
    mine = [];
  };
  const lines = body.replace(/\r/g, '').split('\n');
  let k = 0;
  while (k < lines.length) {
    const line = lines[k];
    if (line.trim() === '') {
      k++;
      continue;
    }
    if (line.startsWith('## ')) {
      closeMine();
      blocks.push({ type: 'heading', text: line.slice(3).trim() });
      k++;
      continue;
    }
    if (line.startsWith('>')) {
      closeMine();
      const raw: string[] = [];
      while (k < lines.length && lines[k].startsWith('>')) raw.push(lines[k++].replace(/^>\s?/, ''));
      const paras = raw
        .join('\n')
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      let page = '';
      const m = paras[0] ? PAGE.exec(paras[0]) : null;
      if (m) {
        page = m[1];
        paras[0] = paras[0].slice(m[0].length).trim();
      }
      blocks.push({ type: 'quote', page, paras: paras.filter(Boolean) });
      continue;
    }
    const stamp = /^@(\d{4}\.\d{2}\.\d{2})$/.exec(line.trim());
    if (stamp) {
      closeMine(stamp[1]);
      k++;
      continue;
    }
    const para: string[] = [];
    while (k < lines.length && lines[k].trim() !== '' && !lines[k].startsWith('>') && !lines[k].startsWith('## ') && !/^@\d{4}\.\d{2}\.\d{2}$/.test(lines[k].trim())) para.push(lines[k++]);
    mine.push(para.join('\n').trim());
  }
  closeMine();
  return blocks;
}

let cache: Book[] | undefined;

export function getBooks(): Book[] {
  if (cache) return cache;
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.md')) : [];
  cache = files
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(DIR, f), 'utf8'));
      const blocks = parseBody(content);
      const quotes = blocks.filter((b): b is Extract<BookBlock, { type: 'quote' }> => b.type === 'quote');
      const title = String(data.title);
      return {
        id: f.replace(/\.md$/, ''),
        title,
        coverTitle: String(data.coverTitle ?? title),
        author: String(data.author ?? ''),
        status: data.status === 'reading' ? 'reading' : 'finished',
        // 다 읽은 날만 적은 책도 서재에서 언제 읽었는지 보이게 연월을 채웁니다.
        when: String(data.when ?? (day(data.finished) ?? '').slice(0, 7).replace('-', '.')),
        started: day(data.started),
        finished: day(data.finished),
        stars: Number(data.stars ?? 0),
        color: String(data.color ?? 'oat'),
        motif: data.motif ? String(data.motif) : undefined,
        motifColor: data.motifColor ? String(data.motifColor) : undefined,
        line: String(data.line ?? ''),
        format: data.format ? String(data.format) : undefined,
        categories: Array.isArray(data.categories) ? data.categories.map(String) : [],
        blocks,
        quoteCount: quotes.length,
        lastMarkedPage: Math.max(0, ...quotes.flatMap((q) => q.page.match(/\d+/g) ?? []).map(Number)),
        firstQuote: quotes.find((q) => q.paras.join('').length > 30)?.paras.join(' ').replace(/\*\*|\{\{|\}\}|==/g, ''),
        buy: bookSearchUrl(title),
      } satisfies Book;
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'reading' ? 1 : -1;
      // 날짜까지 남지 않은 책은 `when` 의 연월로 차례를 정합니다.
      const at = (x: Book) => (x.status === 'reading' ? x.started : x.finished) ?? x.when.replace('.', '-');
      return at(b).localeCompare(at(a));
    });
  return cache;
}

export const getBook = (id: string) => getBooks().find((b) => b.id === id);

/** 한 문단을 화면에 쓸 HTML 로 바꿉니다. 줄바꿈은 그대로 살립니다. */
export function paraHtml(text: string) {
  return renderInline(text);
}
