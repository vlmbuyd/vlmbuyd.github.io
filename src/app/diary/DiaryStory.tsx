'use client';
/** 시기별 일기 책의 그림 이야기. 책 첫머리의 단추를 누르면 그 화면 안에서 시작합니다. 트는 일은 소개 페이지와 같은 StoryPlay 가 맡습니다. */
import SketchFrame from '@/components/sketch/SketchFrame';
import { DIARY_BOOKS, type DiaryBook } from '@/data/diaryBooks';
import StoryPlay from '../about/StoryPlay';
import { CUE, TALES, talePrefix } from './story/tales';
import b from './books.module.css';

const send = (name: string) => window.dispatchEvent(new CustomEvent(name));
const NEXT = {
  now: () => window.scrollTo({ top: 0, behavior: 'instant' }),
  then: () => document.querySelector<HTMLElement>('[data-story-open]')?.focus({ preventScroll: true }),
};

export function StoryButton({ book }: { book: DiaryBook['id'] }) {
  if (!TALES[book]) return null;
  return (
    <p className={b.story}>
      <button type="button" data-story-open="" onPointerEnter={() => import('../about/toon/engine')} onClick={() => (send(CUE.leaving), send(CUE.take))}>
        <SketchFrame seed={`diary:${book}`} radius={14} fill className={b.storyFrame} />
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M8 5c1 6 1 12 0 18c6-2.500 11-5.500 15-9C19 10 14 7 8 5Z" />
        </svg>
        이야기로 보기
      </button>
      <span>잔잔한 음악이 함께 나옵니다.</span>
    </p>
  );
}

export default function DiaryStory({ book }: { book: DiaryBook['id'] }) {
  const tale = TALES[book];
  if (!tale) return null;
  const one = DIARY_BOOKS.find((q) => q.id === book)!;
  const links = DIARY_BOOKS.filter((q) => q.id !== book && TALES[q.id]).map((q) => ({ label: `${q.name} 이야기`, href: `/diary/books/${q.id}/#story` }));
  return <StoryPlay tale={tale} end={{ title: `${talePrefix(one)}끝`, next: `${talePrefix(one)}다음 단추`, links }} onNext={NEXT} />;
}
