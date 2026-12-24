'use client';
/** 시기별 일기 책의 이야기. 책 첫머리의 단추를 누르면 그 화면 안에서 시작합니다. 군대는 만지며 넘기는 그림 이야기(소개 페이지와 같은 StoryPlay), 우테코는 한 편의 영상(FilmPlay)입니다. */
import SketchFrame from '@/components/sketch/SketchFrame';
import { DIARY_BOOKS, type DiaryBook } from '@/data/diaryBooks';
import StoryPlay from '../about/StoryPlay';
import FilmPlay from './FilmPlay';
import { CUE, TALES, talePrefix } from './story/tales';
import b from './books.module.css';

const send = (name: string) => window.dispatchEvent(new CustomEvent(name));
const NEXT = {
  now: () => window.scrollTo({ top: 0, behavior: 'instant' }),
  then: () => document.querySelector<HTMLElement>('[data-story-open]')?.focus({ preventScroll: true }),
};

/** 이야기 대신 영상이 있는 책 */
const FILM: DiaryBook['id'] = 'woowacourse';

export function StoryButton({ book }: { book: DiaryBook['id'] }) {
  const film = book === FILM;
  if (!film && !TALES[book]) return null;
  return (
    <p className={b.story}>
      <button type="button" data-story-open="" onPointerEnter={() => (film ? document.querySelector('#story video')?.setAttribute('preload', 'metadata') : import('../about/toon/engine'))} onClick={() => (send(CUE.leaving), send(CUE.take))}>
        <SketchFrame seed={`diary:${book}`} radius={14} fill className={b.storyFrame} />
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M8 5c1 6 1 12 0 18c6-2.500 11-5.500 15-9C19 10 14 7 8 5Z" />
        </svg>
        {film ? '영상으로 보기' : '이야기로 보기'}
      </button>
      <span>{film ? '소리가 함께 나오는 2분짜리 애니메이션입니다.' : '잔잔한 음악이 함께 나옵니다.'}</span>
    </p>
  );
}

export default function DiaryStory({ book }: { book: DiaryBook['id'] }) {
  const tale = TALES[book];
  const links = DIARY_BOOKS.filter((q) => q.id !== book && (q.id === FILM || TALES[q.id])).map((q) => ({ label: `${q.name} ${q.id === FILM ? '영상' : '이야기'}`, href: `/diary/books/${q.id}/#story` }));
  if (book === FILM) return <FilmPlay cue={CUE} links={links} onNext={NEXT} />;
  if (!tale) return null;
  const one = DIARY_BOOKS.find((q) => q.id === book)!;
  return <StoryPlay tale={tale} end={{ title: `${talePrefix(one)}끝`, next: `${talePrefix(one)}다음 단추`, links }} onNext={NEXT} />;
}
