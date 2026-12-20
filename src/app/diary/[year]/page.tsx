import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import clsx from 'clsx';
import type { Parser, RendererObject, Token } from 'marked';
import { notFound } from 'next/navigation';
import { PENCILS } from '@ds/tokens';
import Doodle from '@/components/Doodle';
import CoverArt from '../CoverArt';
import { DIARY_MARGIN } from '@/data/diary';
import { vars } from '@/lib/css';
import { getDiaryYears } from '@/lib/diary';
import { circleImage, underlineImage } from '@/lib/handmark';
import { renderMarkdown } from '@/lib/markdown';
import DiaryBrowser from '../DiaryBrowser';
import ScrollTop from '../ScrollTop';
import s from '../diary.module.css';

type Params = { params: Promise<{ year: string }> };

export function generateStaticParams() {
  return getDiaryYears().map(({ year }) => ({ year: String(year) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year } = await params;
  return { title: `${year}년의 기록`, robots: { index: false } };
}

/** 목차에 보일 첫 문장에서 마크다운과 손글씨 기호를 걷어 냅니다. */
const firstLine = (md: string) =>
  (md.trim().split('\n').find((l) => l.trim()) ?? '')
    .replace(/==|\(\(|\)\)|\*\*|^#+\s*|^>\s*|^[-*]\s+/g, '')
    .trim();

// 직접 나눈 줄마다 브라우저가 따로 줄 길이를 맞추도록 같은 문단 안에서 구분합니다.
function diaryLines(parser: Parser, tokens: Token[]) {
  if (!tokens.some(token => token.type === 'br')) return parser.parseInline(tokens);
  const lines: Token[][] = [[]];
  for (const token of tokens) {
    if (token.type === 'br') lines.push([]);
    else lines[lines.length - 1].push(token);
  }
  return lines.map(line => `<span data-line>${parser.parseInline(line)}</span>`).join('\n');
}

const diaryRenderer: RendererObject = {
  paragraph({ text, tokens }) {
    const attr = text.startsWith('P.S. ') ? ' data-postscript' : '';
    return `<p${attr}>${diaryLines(this.parser, tokens)}</p>\n`;
  },
  // 목록 안에서 나눈 줄은 marked가 text 토큰으로 넘깁니다.
  text(token) {
    if ('tokens' in token && token.tokens) return diaryLines(this.parser, token.tokens);
    return false;
  },
};

export default async function DiaryYearPage({ params }: Params) {
  const { year } = await params;
  const albums = getDiaryYears();
  const index = albums.findIndex((a) => String(a.year) === year);
  const album = albums[index];
  if (!album) notFound();
  const { cover, entries } = album;
  // 같은 날 적은 일기는 한 장에 이어 적습니다. 그래서 '몇 장'은 일기를 적은 날의 수입니다.
  const days = (list: { data: { date: Date } }[]) => new Set(list.map((e) => e.data.date.toISOString().slice(0, 10))).size;
  const years = albums.map((a) => ({ year: a.year, title: a.cover.title, count: days(a.entries), photo: a.cover.photo }));
  const entryItems = await Promise.all(entries.map(async (e) => {
    const iso = e.data.date.toISOString().slice(0, 10);
    const { html } = await renderMarkdown(e.body, { breaks: true, renderer: diaryRenderer });
    return {
      id: e.id,
      date: iso.slice(2).replaceAll('-', '.'),
      iso,
      when: e.data.when,
      title: e.data.title,
      preview: firstLine(e.body),
      html,
      margin: DIARY_MARGIN[e.id] && (
        <Doodle name={DIARY_MARGIN[e.id]} ink="var(--text-2)" paper="var(--bg)" tint={PENCILS[cover.pencil]} />
      ),
    };
  }));
  const items: (typeof entryItems[number] & { more: Omit<typeof entryItems[number], 'margin' | 'date' | 'iso'>[] })[] = [];
  for (const item of entryItems) {
    const day = items.at(-1);
    if (day?.iso === item.iso) day.more.push({ id: item.id, when: item.when, title: item.title, preview: item.preview, html: item.html });
    else items.push({ ...item, more: [] });
  }

  return (
    <div className={clsx('wrap', s.page)} style={vars({
      '--diary-underline': underlineImage(year),
      '--diary-circle': circleImage(year),
    })}>
      <DiaryBrowser
        key={year}
        items={items}
        year={album.year}
        years={years}
        prev={years.find((y, i) => Math.abs(i - index) === 1 && y.year < album.year)}
        next={years.find((y, i) => Math.abs(i - index) === 1 && y.year > album.year)}
      >
        <header className={s.yearStart}>
          <div>
            <h1 className={clsx(s.yearBig, 'hand')}>{year}<span className="sr-only">년의 기록</span></h1>
            {items.length > 0 && <span className={clsx(s.count, 'hand')}>{items.length}장의 일기</span>}
            {cover.title && <p className={s.yearLead} data-page-copy="/diary" data-page-field={year + '년 제목'}>{lineBreaks(cover.title)}</p>}
            {cover.note && <p data-page-copy="/diary" data-page-field={year + '년 소개'}>{lineBreaks(cover.note)}</p>}
          </div>
          {items.length > 0 && (
            <CoverArt cover={cover} ink="var(--text)" paper="var(--bg)" className={s.drawing} />
          )}
        </header>
      </DiaryBrowser>
      <ScrollTop />
    </div>
  );
}
