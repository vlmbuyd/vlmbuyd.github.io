'use client';

/** 글쓰기 화면이자 새 탭의 첫 화면. 쓸 글의 종류를 고르고, 쓰던 페이지를 이어서 엽니다. */
import type { MouseEvent } from 'react';
import Doodle from '@/components/Doodle';
import type { useOwner } from '@/app/maps/github';
import type { Draft } from '../lib/store';
import { excerptOf } from '../lib/drafts';
import { titleOf } from './Sidebar';
import w from '../write.module.css';
import s from './workspace.module.css';

/** 글 종류마다 화면의 틀이 달라서, 처음부터 그 틀로 열어 줍니다. */
export const KINDS: { label: string; hint: string; motif: string; preset?: Record<string, string> }[] = [
  { label: '빈 페이지', hint: '자리는 나중에 정해요', motif: 'pencil' },
  { label: '개발 글', hint: '문제와 해결, 코드', motif: 'braces', preset: { category: 'article' } },
  { label: '회고', hint: '사진과 그날의 이야기', motif: 'mug', preset: { category: 'journal' } },
  { label: '학습 노트', hint: '핵심 정리와 질문', motif: 'openbook', preset: { category: 'study' } },
  { label: '감상평', hint: '영화, 애니, 드라마', motif: 'ticket', preset: { category: 'review', reviewKind: 'screen' } },
  { label: '서평', hint: '책과 밑줄 그은 문장', motif: 'books', preset: { category: 'review', reviewKind: 'book' } },
];

/** 글 편집기가 아니라 블로그 화면에서 고치는 것들. 어디서 어떻게 쓰는지 한 줄로 알려 줍니다. */
const ELSEWHERE: { label: string; how: string; to: string; button: string }[] = [
  { label: '일기', how: '생각들 화면에서 날짜를 고르고 바로 써요. 제목은 비워 두어도 돼요.', to: '/diary/?write', button: '일기 쓰기' },
  { label: '서재의 책', how: '서재에서 책을 열고, 오른쪽 아래 연필에서 이 페이지 고치기를 눌러요. 새 책은 저장소의 content/books 에 파일로 더해요.', to: '/shelf/', button: '서재 열기' },
  { label: '프로젝트', how: '프로젝트를 열고, 오른쪽 아래 연필에서 이 페이지 고치기를 눌러요. 새 프로젝트는 저장소의 content/projects 에 파일로 더해요.', to: '/projects/', button: '프로젝트 열기' },
];
const ago = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export type Link = { label: string; how: string };
type Props = {
  recent: Draft[];
  owner: ReturnType<typeof useOwner>;
  /** 아직 잇지 않은 AI */
  ai: Link | null;
  ready: boolean;
  onCreate: (e: MouseEvent, preset?: Record<string, string>) => void;
  onDraft: (e: MouseEvent, d: Draft) => void;
  onSite: (e: MouseEvent, to: string) => void;
  onImport: () => void;
  onSettings: () => void;
};

export default function HomePage({ recent, owner, ai, ready, onCreate, onDraft, onSite, onImport, onSettings }: Props) {
  const known = owner.status !== 'checking' && owner.status !== 'unknown';
  return (
    <div className={s.homePage}>
      <h1>무엇을 쓸까요</h1>
      <ul className={s.kinds}>
        {KINDS.map((k) => (
          <li key={k.label}>
            <button type="button" onClick={(e) => onCreate(e, k.preset)}>
              <Doodle name={k.motif} ink="currentColor" paper="var(--paper-raised)" tint="var(--line-strong)" className={s.kindArt} />
              <b>{k.label}</b>
              <small>{k.hint}</small>
            </button>
          </li>
        ))}
      </ul>
      <section>
        <h2>이어 쓰기</h2>
        {recent.length ? (
          <ul className={s.recent}>
            {recent.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={(e) => onDraft(e, d)}>
                  <b>{titleOf(d)}</b>
                  <span>{excerptOf(d).slice(0, 90) || '아직 본문이 없어요.'}</span>
                  <small>{d.path ? '올라간 글을 고치는 중, ' : ''}{ago(d.updatedAt)}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.blank}>쓰던 페이지가 없어요. 노션에 있던 글은 <button type="button" className={w.linkBtn} onClick={onImport}>가져오기</button>로 옮길 수 있어요.</p>
        )}
      </section>
      <section>
        <h2>글 말고 다른 것</h2>
        <ul className={s.links} id="elsewhere">
          {ELSEWHERE.map((x) => (
            <li key={x.label}><b>{x.label}</b><span>{x.how}</span><button type="button" className={w.ghost} onClick={(e) => onSite(e, x.to)}>{x.button}</button></li>
          ))}
        </ul>
        {owner.status !== 'owner' && known && <p className={s.blank}>GitHub를 연결해야 블로그 화면에 연필 단추가 나와요.</p>}
      </section>
      {!ready && known && (
        <section>
          <h2>연결하기</h2>
          <ul className={s.links}>
            {owner.status !== 'owner' && <li><b>GitHub</b><span>{owner.status === 'error' ? owner.message : '토큰을 연결하면 글과 고친 내용을 앱에서 바로 올릴 수 있어요.'}</span><button type="button" className={w.ghost} onClick={onSettings}>연결하기</button></li>}
            {ai && <li><b>{ai.label}</b><span>{ai.how}</span><button type="button" className={w.ghost} onClick={onSettings}>연결하기</button></li>}
          </ul>
        </section>
      )}
    </div>
  );
}
