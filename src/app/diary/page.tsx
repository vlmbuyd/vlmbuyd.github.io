import type { Metadata } from 'next';
import clsx from 'clsx';
import { getDiaryYears } from '@/lib/diary';
import { PENCILS } from '@ds/tokens';
import { vars } from '@/lib/css';
import Doodle from '@/components/Doodle';
import { ShelfHeader } from '../shelf/Shelves';
import DiaryShelf from './DiaryShelf';
import IntroNote from '../shelf/IntroNote';
import s from './diary.module.css';
import lib from '../shelf/library.module.css';

export const metadata: Metadata = {
  title: '기록',
  description: '2021년부터 휴대폰 메모장과 일기장에 솔직하게 적어 온 그날의 생각.',
  robots: { index: false },
};

export default function DiaryPage() {
  const years = getDiaryYears();
  const albums = years.map(({ year, entries, cover }) => ({
    id: String(year),
    number: String(year),
    href: `/diary/${year}/`,
    title: cover.title,
    label: `${year}년`,
    meta: [`기록 ${entries.length}편`],
    excerpt: cover.note,
    cover: !cover.photo,
    // 접힌 책등은 사진을 채워 자르고, 펼친 해는 사진 전체를 비율 그대로 보여 줍니다.
    picture: cover.photo ? (
      <span className={s.yearPhoto}>
        <img className={s.fill} src={cover.photo} decoding="async" alt="" />
        <img className={s.whole} src={cover.photo} decoding="async" alt="" />
      </span>
    ) : (
      <div className={clsx(lib.volume, s.cover)} style={vars({ '--pencil': PENCILS[cover.pencil] })}>
        <span>{year}</span>
        <Doodle name={cover.motif} ink="var(--ink)" paper="var(--paper)" tint="var(--pencil)" />
      </div>
    ),
  }));

  return (
    <div className={clsx('wrap', s.archive)}>
      <ShelfHeader active="diary" />
      <section id="panel-diary" role="tabpanel" aria-labelledby="tab-diary">
        {years.length > 0 && (
          <IntroNote label="머리말" seed="diary" art={<Doodle name="nightdesk" ink="var(--text-2)" paper="var(--surface-2)" tint={PENCILS.blue} accent={PENCILS.blue} draw className="dancer" />}>
            <p>{years[0].year}년부터 휴대폰 메모장과 일기장에 그날의 생각을 적어 왔습니다.</p>
            <p>기쁜 날도 있었지만, 마음이 복잡하거나 스스로가 서툴게 느껴지던 날에 적은 글이 더 많습니다.<br />잘 쓰려고 하기보다 떠오르는 대로 적었던 글이라, 다듬지 않은 솔직한 문장을 그대로 옮겨 두었습니다.</p>
            <p>사람 사이에서 배운 것과 느린 나를 받아들이던 시간이 날짜 순서대로 담겨 있습니다.<br />지금 쓰는 글들의 생각이 어디서 시작됐는지, 이 기록을 따라가면 조금씩 보입니다.</p>
          </IntroNote>
        )}
        <h2 className="sr-only">연도별 기록</h2>
        <DiaryShelf albums={albums} />
      </section>
    </div>
  );
}
