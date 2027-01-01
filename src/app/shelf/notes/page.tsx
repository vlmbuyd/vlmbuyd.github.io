import copy from '@/data/page-copy.json';
import OwnerEdit from '@/components/OwnerEdit';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getSeries } from '@/lib/content';
import { vars } from '@/lib/css';
import { newestStudyFirst, seriesStatus, volumeNumber } from '@/lib/shelf';
import ShelfAll from '../ShelfAll';
import Volume from '../Volume';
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
        {/* 한 권씩 펼치지 않고 표지를 모두 늘어놓습니다. 표지 아래의 짧은 소개는 시리즈 머리말의 description 입니다. */}
        <div className={s.notes}>
          {newestStudyFirst(study).map((v, i) => (
            <Link className={s.item} key={v.id} href={`/shelf/${v.id}`} data-ph="shelf_all_open" data-ph-index={i} style={vars({ '--order': Math.min(i, 8) })}>
              <Volume series={v} number={volumeNumber(v, all)} />
              <div className={s.detail}>
                <strong>{v.posts.length ? `${v.posts.length}편 정리` : '아직 정리한 글이 없습니다'}</strong>
                <span>{seriesStatus(v)}</span>
              </div>
              <p className={s.about}>{v.data.description.replace(/\s+/g, ' ')}</p>
            </Link>
          ))}
        </div>
      </ShelfAll>
    </>
  );
}
