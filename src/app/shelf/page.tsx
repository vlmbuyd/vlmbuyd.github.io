import type { Metadata } from 'next';
import clsx from 'clsx';
import StripRail from '@/components/StripRail';
import SubNav from '@/components/SubNav';
import { bookItems, journalItems, reviewItems, studyItems, writtenItems } from '@/lib/shelf';
import { vars } from '@/lib/css';
import s from './shelf.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '개발하며 엮은 공부 노트와 연재, 그리고 읽은 책과 회고 같은 개인 기록을 두 개의 서가에 나눠 꽂아 두었습니다.',
};

const pad = (n: number) => String(n).padStart(2, '0');

export default function ShelfPage() {
  const study = studyItems();
  const written = writtenItems();
  const books = bookItems();
  const journals = journalItems();
  const reviews = reviewItems();
  return (
    <div>
      <SubNav current="shelf" />
      <header className={clsx('wrap', s.head)}>
        <span className="eyebrow" data-reveal="">
          Library
        </span>
        <h1 className={s.h1} data-reveal="" style={vars({ '--d': 1 })}>
          <span className={s.serif}>Two shelves,</span>
          <span className={s.ko}>개발자로서의 서가와 나를 위한 서가</span>
        </h1>
        <p className={clsx('muted', s.lead)} data-reveal="" style={vars({ '--d': 2 })}>
          모든 책은 흑백으로 꽂혀 있고, 마우스를 올리거나 고른 책만 제 색을 찾습니다. 책등마다 번호와 이름이 적혀 있어 들춰 보지 않아도 무엇이 꽂혀 있는지 알 수
          있습니다.
        </p>
        <nav className={s.rooms} aria-label="서가 고르기" data-reveal="" style={vars({ '--d': 3 })}>
          <a href="#dev" className={clsx(s.roomLink, s.roomDev)}>
            <span className="mono">01</span>
            <strong>개발 서가</strong>
            <small>
              공부 노트 {pad(study.length)} / 연재 {pad(written.length)}
            </small>
          </a>
          <a href="#records" className={clsx(s.roomLink, s.roomRec)}>
            <span className="mono">02</span>
            <strong>기록 서가</strong>
            <small>
              책 {pad(books.length)} / 회고와 생각 {pad(journals.length)}
            </small>
          </a>
        </nav>
      </header>

      <section id="dev" className={clsx(s.room, s.devRoom)} aria-labelledby="room-dev">
        <div className="wrap">
          <div className={s.roomHead} data-reveal="">
            <span className={clsx(s.roomNo, 'mono')}>01 / DEV SHELF</span>
            <h2 id="room-dev">개발 서가</h2>
            <p className="muted">공부하며 엮은 노트와 직접 이어 쓴 연재입니다. 표지를 누르면 첫 글부터 차례대로 읽을 수 있습니다.</p>
          </div>
          <div className={s.railBlock}>
            <h3 className={clsx(s.railName, 'mono')}>
              공부 노트 <span>{pad(study.length)}</span>
            </h3>
            <StripRail items={study} label="공부 노트" tone="dev" />
          </div>
          {written.length > 0 && (
            <div className={s.railBlock}>
              <h3 className={clsx(s.railName, 'mono')}>
                이어 쓴 연재 <span>{pad(written.length)}</span>
              </h3>
              <StripRail items={written} label="이어 쓴 연재" tone="dev" />
            </div>
          )}
        </div>
      </section>

      <section id="records" className={clsx(s.room, s.recRoom)} aria-labelledby="room-rec">
        <div className="wrap">
          <div className={s.roomHead} data-reveal="">
            <span className={clsx(s.roomNo, 'hand')}>02, 나를 위한 서가</span>
            <h2 id="room-rec" className={s.recTitle}>
              기록 서가
            </h2>
            <p className="muted">끝까지 읽은 책과 밑줄 그은 문장, 지나온 시간을 돌아본 회고를 모았습니다. 회고는 글 목록에도 함께 꽂혀 있습니다.</p>
          </div>
          <div className={s.railBlock}>
            <h3 className={clsx(s.railName, s.recName)}>
              읽은 책 <span className="mono">{pad(books.length)}</span>
            </h3>
            <StripRail items={books} label="읽은 책" tone="rec" />
          </div>
          <div className={s.railBlock}>
            <h3 className={clsx(s.railName, s.recName)}>
              회고와 떠도는 생각 <span className="mono">{pad(journals.length)}</span>
            </h3>
            <StripRail items={journals} label="회고와 떠도는 생각" tone="rec" />
          </div>
          {reviews.length > 0 && (
            <div className={s.railBlock}>
              <h3 className={clsx(s.railName, s.recName)}>
                보고 난 뒤 <span className="mono">{pad(reviews.length)}</span>
              </h3>
              <StripRail items={reviews} label="영화와 애니메이션" tone="rec" />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
