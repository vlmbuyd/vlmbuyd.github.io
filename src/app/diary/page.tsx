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
  title: '생각들',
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
          <IntroNote label="생각들 소개" seed="diary" art={<Doodle name="loopencil" ink="var(--text-2)" paper="var(--surface-2)" tint={PENCILS.blue} accent={PENCILS.blue} draw className="dancer" />}>
            <p>{years[0].year}년부터 휴대폰 메모장과 일기장에 그날의 생각을 적어 왔습니다.</p>
            <p>기쁜 날도 있었지만, 마음이 복잡하거나 스스로가 서툴게 느껴지던 날에 적은 글이 더 많습니다.<br />잘 쓰려고 하기보다 떠오르는 대로 적었던 글이라, 다듬지 않은 솔직한 문장을 그대로 옮겨 두었습니다.</p>
            <p>예전부터 다른 사람들이 블로그에 남긴 글을 몰래 엿보곤 했습니다.<br />글에 담긴 생각과 속마음을 알고 나면 그 사람이 더 궁금해지고 매력적으로 보여서, 한번 이야기를 나눠 보고 싶어지곤 했습니다.</p>
            <p>존경하던 개발자의 오래된 글과 곁에서 동경하던 동료들의 이야기에서, 불안해하고 좌절하던 날들을 솔직하게 꺼내 놓은 모습을 마주한 적이 있습니다.<br />가장 약한 순간을 숨기지 않은 그 모습이 오히려 더 가깝고 따뜻하게 다가왔고,<br />늘 단단해 보이던 사람들도 그런 시간을 지나왔다는 걸 알았을 때 큰 위안과 다시 해 볼 용기를 얻었습니다.</p>
            <p>이곳에는 사람 사이에서 배운 것과 느린 나를 받아들이던 시간이 하루하루 쌓인 그대로 담겨 있습니다.<br />나만 보려고 적은 일기라 밖에 꺼내 놓는 게 망설여지기도 했고, 걱정도 됐습니다.</p>
            <p>그래도 누군가에게는 그저 재미나 호기심으로 읽혀도 좋습니다.<br />이 기록이 또 다른 누군가에게는 작은 위안과 용기가 된다면 좋겠습니다.</p>
          </IntroNote>
        )}
        <h2 className="sr-only">연도별 기록</h2>
        <DiaryShelf albums={albums} />
      </section>
    </div>
  );
}
