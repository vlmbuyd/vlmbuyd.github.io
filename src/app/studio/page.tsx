import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getSeries } from '@/lib/content';
import Studio from './Studio';

// 사이트 주인이 컨셉맵을 새로 만들고 고치는 곳입니다. 검색에 나오지 않고 메뉴에도 없습니다.
export const metadata: Metadata = { title: '작업실', robots: { index: false, follow: false } };

export default function StudioPage() {
  const series = getSeries().map((s) => ({ id: s.id, title: s.data.title, maps: s.data.maps }));
  return (
    <Suspense>
      <Studio series={series} />
    </Suspense>
  );
}
