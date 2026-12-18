import type { Metadata } from 'next';
import { getSeries } from '@/lib/content';
import { newestStudyFirst, volumeNumber } from '@/lib/shelf';
import ShelfAll from '../ShelfAll';
import { volumeEntry } from '../entries';

export const metadata: Metadata = {
  title: '공부 노트',
  description: '책 한 권이나 주제 하나를 정해 두고 공부하며 정리한 노트를 모두 모았습니다.',
};

export default function NotesPage() {
  const all = getSeries();
  const study = all.filter((v) => v.data.kind === 'study');
  return (
    <ShelfAll
      title="공부 노트"
      count={`${study.length}권`}
      intro="최근에 시작한 노트부터 놓았습니다. 책등에 손을 올리면 표지가 펼쳐집니다."
      entries={newestStudyFirst(study).map((v) => volumeEntry(v, volumeNumber(v, all)))}
    />
  );
}
