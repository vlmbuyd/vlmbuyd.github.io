'use client';
/**
 * 소개 페이지의 이야기. 표지에서 '이야기 보러 가기'를 누르면 그 화면 안에서 시작합니다. 트는 일은 StoryPlay.tsx 가 맡습니다.
 * 짜임과 시간은 toon/pages.ts, 칸 속 그림은 toon/panels.ts 에 있습니다. /about/#story-3 처럼 들어오면 셋째 장부터 시작합니다.
 */
import { CHAPTERS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { BACK, LEAVING, TAKE } from './Cover';
import { toMe } from './OneScroll';
import StoryPlay, { type Tale } from './StoryPlay';
import { PAGES } from './toon/pages';

const TALE: Tale = {
  id: 'story',
  label: '만드는 사람이 되기까지',
  pages: PAGES,
  chapters: CHAPTERS.length,
  text: copy['/about'],
  before: '',
  panels: () => import('./toon/panels').then((m) => m.PANELS),
  wait: { puzzle: 23, twice: 13 },
  cue: { leaving: LEAVING, take: TAKE, back: BACK },
};
const END = { title: '이야기 끝', next: '이야기 다음 단추', links: CHAPTERS.flatMap((c) => c.links) };
const NEXT = { now: () => toMe('instant'), then: () => document.getElementById('me-title')?.focus({ preventScroll: true }) };

export default function Story() {
  return <StoryPlay tale={TALE} end={END} onNext={NEXT} />;
}
