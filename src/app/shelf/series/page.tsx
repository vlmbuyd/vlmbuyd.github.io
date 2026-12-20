import copy from '@/data/page-copy.json';
import OwnerEdit from '@/components/OwnerEdit';
import type { Metadata } from 'next';
import { getSeries } from '@/lib/content';
import { personalSeries, recentFirst } from '@/lib/shelf';
import ShelfAll from '../ShelfAll';
import SeriesPreview from '../SeriesPreview';
import s from '../library.module.css';

export const metadata: Metadata = {
  title: '시리즈',
  description: '하나의 이야기를 여러 편에 나눠 쓴 시리즈를 모두 모았습니다.',
};

export default function SeriesListPage() {
  const writing = getSeries().filter((v) => v.data.kind === 'writing' && v.posts.length && !personalSeries(v));
  return (
    <>
      <OwnerEdit write={{ category: 'journal', label: '새 시리즈 글' }} />
      <ShelfAll title="시리즈" count={`${writing.length}개`} intro={copy['/shelf/series'].소개}>
        <div className={s.series}>
          {recentFirst(writing).map((v) => <SeriesPreview key={v.id} series={v} />)}
        </div>
      </ShelfAll>
    </>
  );
}
