import type { Metadata } from 'next';
import { getSeries } from '@/lib/content';
import { personalSeries, recentFirst } from '@/lib/shelf';
import ShelfAll from '../ShelfAll';
import { volumeEntry } from '../entries';

export const metadata: Metadata = {
  title: '시리즈',
  description: '하나의 이야기를 여러 편에 나눠 쓴 시리즈를 모두 모았습니다.',
};

export default function SeriesListPage() {
  const writing = getSeries().filter((v) => v.data.kind === 'writing' && v.posts.length && !personalSeries(v));
  return (
    <ShelfAll
      title="시리즈"
      count={`${writing.length}개`}
      intro="최근에 이어 쓴 시리즈부터 놓았습니다. 책등에 손을 올리면 표지가 펼쳐집니다."
      entries={recentFirst(writing).map((v) => volumeEntry(v))}
    />
  );
}
