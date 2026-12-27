/**
 * 회사별 포트폴리오 관리 화면(/studio/portfolios)이 쓰는 목록과 기록.
 * 목록은 저장소의 content/applications 에서 읽고, 지원 상태와 메모는 이 브라우저에만 둡니다.
 * 저장소와 사이트는 누구나 볼 수 있으므로 상태와 메모를 파일로 옮기지 않습니다.
 */
import { load } from 'js-yaml';
import { splitPost } from '../app/studio/write/lib/frontmatter';

export type Listed = { id: string; company?: string; position?: string; jd?: string; headline?: string; draft: boolean };

const word = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** 포트폴리오 파일의 머리말에서 목록에 보일 칸만 꺼냅니다. 머리말을 읽지 못해도 목록에서 빠지지 않습니다. */
export function readListed(id: string, text: string): Listed {
  let d: Record<string, unknown> = {};
  try {
    d = (load(splitPost(text).frontMatter) as Record<string, unknown>) ?? {};
  } catch {}
  const jd = word(d.jd);
  return { id, company: word(d.company), position: word(d.position), jd: jd && /^https?:\/\//.test(jd) ? jd : undefined, headline: word(d.headline), draft: d.draft === true };
}

export const STATES = ['준비 중', '제출함', '면접 진행 중', '합격', '불합격'] as const;
export type Note = { state: (typeof STATES)[number]; date: string; memo: string };
export type Notes = Record<string, Note>;
export const BLANK: Note = { state: '준비 중', date: '', memo: '' };

/** 저장해 둔 글자를 기록으로 풉니다. 모르는 값은 버리고 빈 기록으로 시작합니다. */
export function parseNotes(raw: string | null): Notes {
  try {
    const all = JSON.parse(raw ?? '{}') as Record<string, Partial<Note>>;
    return Object.fromEntries(
      Object.entries(all).map(([id, n]) => [
        id,
        { state: STATES.find((x) => x === n?.state) ?? BLANK.state, date: /^\d{4}-\d{2}-\d{2}$/.test(n?.date ?? '') ? n.date! : '', memo: typeof n?.memo === 'string' ? n.memo : '' },
      ]),
    );
  } catch {
    return {};
  }
}

/** 제출했다고 처음 고르면 오늘을 낸 날로 적어 둡니다. */
export function changeNote(now: Note, change: Partial<Note>, today: string): Note {
  const next = { ...now, ...change };
  if (change.state === '제출함' && !next.date) next.date = today;
  return next;
}

/** 최근에 낸 회사부터, 아직 내지 않은 곳은 맨 앞에, 회사를 정하지 않은 공통 포트폴리오는 맨 뒤에 둡니다. */
export function inOrder(list: Listed[], notes: Notes) {
  const day = (a: Listed) => notes[a.id]?.date || '9999';
  return [...list].sort((a, b) => Number(a.id === 'base') - Number(b.id === 'base') || day(b).localeCompare(day(a)) || (a.company ?? a.id).localeCompare(b.company ?? b.id, 'ko'));
}
