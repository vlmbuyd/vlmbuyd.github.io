import copy from '@/data/page-copy.json';
import OwnerEdit from '@/components/OwnerEdit';
import type { Metadata } from 'next';
import { getSeries } from '@/lib/content';
import { newestStudyFirst, volumeNumber } from '@/lib/shelf';
import ShelfAll from '../ShelfAll';
import JournalRail from '../JournalRail';
import { volumeEntry } from '../entries';
import s from '../library.module.css';

export const metadata: Metadata = {
  title: '학습 노트',
  description: '책 한 권이나 주제 하나를 정해 두고 공부하며 정리한 노트를 모두 모았습니다.',
};

export default function NotesPage() {
  const all = getSeries();
  const study = all.filter((v) => v.data.kind === 'study');
  return (
    <>
      <OwnerEdit write={{ category: 'study', label: '새 학습 노트' }} />
      <ShelfAll title="학습 노트" count={`${study.length}권`} intro={copy['/shelf/notes'].소개}>
        <div className={s.bookRail}>
          <JournalRail kind="book" noun="권" track="shelf_all_open" entries={newestStudyFirst(study).map((v) => volumeEntry(v, volumeNumber(v, all)))} />
        </div>
      </ShelfAll>
    </>
  );
}
