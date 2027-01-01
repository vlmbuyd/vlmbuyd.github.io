import { createHash } from 'node:crypto';
import { desktop } from '@/lib/desktop';
import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import matter from 'gray-matter';
import Writer, { type PostIndex, type SeriesNext } from './Writer';
import { getSeries } from '@/lib/content';
import { seriesPreset } from '@/lib/ownerEdit';
import { CATEGORY_META } from '@/data/site';
import { CATEGORIES } from '@/lib/schema';
import type { Place } from './lib/place';

export const metadata: Metadata = { title: desktop ? { absolute: '6log' } : '글쓰기', robots: { index: false, follow: false } };

/** 고칠 글을 고를 수 있도록 빌드할 때 글 목록을 만들어 둡니다. 본문은 열 때 저장소에서 새로 읽습니다. */
function postIndex(folder = 'posts'): PostIndex[] {
  const root = path.join(process.cwd(), 'content', folder);
  const walk = (dir: string): string[] =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : /\.md$/.test(d.name) && !/\.log\.md$/.test(d.name) && !d.name.startsWith('_') ? [path.join(dir, d.name)] : []))
      : [];
  return walk(root)
    .map((file) => {
      const source = fs.readFileSync(file);
      const { data } = matter(source.toString('utf8'));
      const sha = desktop ? createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex') : undefined;
      const date = data.date instanceof Date ? data.date.toISOString() : String(data.date ?? '');
      return {
        ...(desktop ? { sha } : {}),
        ...(data.series ? { series: String(data.series), seriesOrder: Number(data.seriesOrder) || undefined } : {}),
        path: path.relative(process.cwd(), file).split(path.sep).join('/').normalize('NFC'),
        slug: path.basename(file, '.md').normalize('NFC'),
        title: String(data.title ?? ''),
        category: String(data.category ?? ''),
        date,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * 시리즈마다 다음 회차 번호와 파일 이름 앞머리. 채팅 AI 가 준 링크나 노트에 seriesOrder 가 없을 때 편집기가 채웁니다.
 * 저장소에 올려 둔 초안(content/drafts)이 이미 번호를 차지했으면 그 다음으로 넘깁니다.
 */
function seriesNext(): Record<string, SeriesNext> {
  const drafts = path.join(process.cwd(), 'content', 'drafts');
  const taken = new Map<string, number>();
  const walk = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, d.name);
      if (d.isDirectory()) walk(f);
      else if (/\.md$/.test(d.name) && !/\.log\.md$/.test(d.name)) {
        const { data } = matter(fs.readFileSync(f, 'utf8'));
        if (data.series && Number(data.seriesOrder) > 0) taken.set(String(data.series), Math.max(taken.get(String(data.series)) ?? 0, Number(data.seriesOrder)));
      }
    }
  };
  walk(drafts);
  return Object.fromEntries(
    getSeries().map((series) => {
      const p = seriesPreset(series);
      const order = Math.max(p.seriesOrder ?? 1, (taken.get(series.id) ?? 0) + 1);
      const slugPrefix = p.slugPrefix?.replace(/-(\d+)-$/, (_, n: string) => `-${String(order).padStart(n.length, '0')}-`);
      return [series.id, { seriesOrder: order, slugPrefix, motif: p.motif, color: p.color }];
    }),
  );
}

/** '어디에 올릴까' 의 자리 목록: 글의 분류 넷과 서재의 시리즈마다 다음 회차 */
function places(next: Record<string, SeriesNext>): Place[] {
  const cut = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n).trim()}…` : s);
  return [
    ...CATEGORIES.map((c): Place => ({ id: c, kind: 'category', label: CATEGORY_META[c]?.label ?? c, hint: CATEGORY_META[c]?.hint ?? '', category: c })),
    ...getSeries().map((series): Place => {
      const p = seriesPreset(series);
      const n = next[series.id];
      return {
        drawn: series.data.chapters.filter((c) => c.art).map(({ from, to, orders }) => ({ from, to, orders })),
        id: `series-${series.id}`,
        kind: 'series',
        label: series.data.title,
        hint: cut(series.data.description ?? ''),
        category: (CATEGORIES as readonly string[]).includes(p.category ?? '') ? (p.category as Place['category']) : 'study',
        series: series.id,
        seriesOrder: n?.seriesOrder ?? p.seriesOrder,
        slugPrefix: n?.slugPrefix ?? p.slugPrefix,
        motif: p.motif,
        color: p.color,
      };
    }),
  ];
}

export default function WritePage() {
  // content/drafts 는 빌드에 들어가지 않는 초안 자리입니다. AI 가 저장소에 써 둔 노트를 여기서 이어 다듬습니다.
  const next = seriesNext();
  return <Writer posts={postIndex()} repoDrafts={postIndex('drafts')} seriesNext={next} places={places(next)} />;
}
