/**
 * 주인에게만 보이는 편집 버튼(src/components/OwnerEdit.tsx)이 쓸 값을 빌드할 때 계산합니다.
 * 글의 저장소 경로, 그리고 시리즈에서 새 노트를 쓸 때 미리 채울 머리말(분류, 다음 회차, 파일 이름 앞머리)입니다.
 */
import 'server-only';
import type { WritePreset } from '@/components/OwnerEdit';
import { getSeries, isNote, type Post, type Series } from './content';

export const postPath = (post: Post) => `content/posts/${post.data.category}/${post.id}.md`;

/** 시리즈의 다음 노트. 앞 노트들의 파일 이름이 ts-04-... 처럼 생겼으면 같은 모양으로 이어 갑니다. */
export function seriesPreset(series: Series): WritePreset {
  // 공부 기록 책에는 블로그 글도 끼어 있으니, 다음 번호는 정리 노트만 보고 매깁니다.
  const notes = series.posts.filter(isNote);
  const posts = notes.length > 0 ? notes : series.posts;
  const next = Math.max(0, ...posts.map((p) => p.data.seriesOrder ?? 0)) + 1;
  const counts = new Map<string, number>();
  for (const p of posts) counts.set(p.data.category, (counts.get(p.data.category) ?? 0) + 1);
  const category = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (series.data.kind === 'study' ? 'study' : 'journal');
  const latest = [...posts].sort((a, b) => (b.data.seriesOrder ?? 0) - (a.data.seriesOrder ?? 0))[0];
  const m = latest && /^([a-z]+)-(\d+)-/.exec(latest.id);
  const slugPrefix = m ? `${m[1]}-${String(next).padStart(m[2].length, '0')}-` : undefined;
  return {
    category,
    series: series.id,
    seriesOrder: next,
    motif: series.data.motif ?? latest?.data.motif,
    color: series.data.color ?? latest?.data.color,
    slugPrefix,
    label: series.data.kind === 'study' ? `${next}번째 노트 쓰기` : '이어서 쓰기',
  };
}

/** 글을 보다가 '새 글' 을 누르면: 시리즈 글이면 그 시리즈의 다음 회차, 아니면 같은 분류의 새 글 */
export function presetFromPost(post: Post): WritePreset {
  const series = post.data.series ? getSeries().find((s) => s.id === post.data.series) : undefined;
  return series ? seriesPreset(series) : { category: post.data.category, label: '새 글' };
}
