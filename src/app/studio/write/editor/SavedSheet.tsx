'use client';

/**
 * 임시 저장 목록. 이 기기에 저장된 쓰던 글을 다시 불러오거나 지웁니다.
 * 쓰는 글은 고칠 때마다, 그리고 다른 곳으로 나갈 때 저장되므로, 나갔다 들어와도 여기서 이어 쓸 수 있습니다.
 *
 * 브라우저 속 AI 가 찾을 수 있게 이름을 고정해 둡니다.
 * section#saved, button#saved-now, li[data-draft], button.saved-open, button.saved-delete
 */
import { useState } from 'react';
import { CATEGORY_META } from '@/data/site';
import type { Draft } from '../lib/store';
import { readMeta } from '../lib/frontmatter';
import Sheet from './Sheet';
import s from '../write.module.css';

const when = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export const excerptOf = (d: Draft) =>
  d.body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`=()[\]!_~|-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 제목도 설명도 본문도 태그도 없는, 아직 아무것도 쓰지 않은 글 */
export function isEmptyDraft(d: Draft) {
  if (d.path || d.repoDraft) return false;
  const m = readMeta(d.frontMatter);
  return !d.title.trim() && !m.description.trim() && !m.tags.length && !excerptOf(d) && !/!\[/.test(d.body);
}

function placeOf(d: Draft) {
  if (d.unplaced && !d.path) return '자리 정하기 전';
  const m = readMeta(d.frontMatter);
  return CATEGORY_META[m.category]?.label ?? m.category;
}

export default function SavedSheet({
  current,
  drafts,
  savedAt,
  onSaveNow,
  onOpen,
  onDelete,
  onClose,
}: {
  current: Draft;
  drafts: Draft[] | null;
  savedAt?: number;
  onSaveNow: () => void;
  onOpen: (d: Draft) => void;
  onDelete: (d: Draft) => Promise<void>;
  onClose: () => void;
}) {
  const [asking, setAsking] = useState('');
  const others = (drafts ?? []).filter((d) => d.id !== current.id && !isEmptyDraft(d));

  const row = (d: Draft, now: boolean) => (
    <li key={d.id} data-draft={d.id} data-current={now || undefined}>
      <div className={s.savedItem}>
        <b>{d.title.trim() || excerptOf(d).slice(0, 30) || '제목 없음'}</b>
        <span className="faint">
          {now ? '지금 쓰는 글, ' : ''}
          {placeOf(d)}, {when(now && savedAt ? savedAt : d.updatedAt)}
          {d.path ? (d.dirty ? ' 발행 뒤 고침' : ' 발행됨') : ''}
        </span>
        {excerptOf(d) && <span className={s.excerpt}>{excerptOf(d).slice(0, 90)}</span>}
      </div>
      <div className={s.savedActions}>
        {now ? (
          <button type="button" id="saved-now" className={s.ghost} onClick={onSaveNow}>
            지금 저장
          </button>
        ) : (
          <button type="button" className={`${s.ghost} saved-open`} onClick={() => onOpen(d)}>
            불러오기
          </button>
        )}
        {asking === d.id ? (
          <>
            <button type="button" className={`${s.ghost} ${s.danger} saved-delete`} onClick={() => onDelete(d).then(() => setAsking(''))}>
              지우기
            </button>
            <button type="button" className={s.ghost} onClick={() => setAsking('')}>
              두기
            </button>
          </>
        ) : (
          <button type="button" className={s.ghost} onClick={() => setAsking(d.id)} aria-label={`${d.title || '제목 없음'} 지우기`}>
            지우기
          </button>
        )}
      </div>
      {asking === d.id && (
        <p className={s.savedWarn}>
          {d.path && !d.dirty ? '이 기기의 사본만 지워요. 블로그에 올라간 글은 그대로예요.' : '지우면 되돌릴 수 없어요. 지난 판과 넣은 그림도 함께 지워져요.'}
        </p>
      )}
    </li>
  );

  return (
    <Sheet title="임시 저장" onClose={onClose}>
      <section id="saved" className={s.saved}>
        <p className="faint">쓰는 글은 고칠 때마다, 그리고 다른 곳으로 나갈 때 이 기기에 저장돼요. 나갔다 와도 여기서 불러와 이어 쓰면 돼요.</p>
        <ul className={s.savedList}>{row(current, true)}</ul>
        <h3>저장된 글</h3>
        {drafts == null ? (
          <p className="faint">불러오는 중</p>
        ) : others.length === 0 ? (
          <p className="faint">다른 글은 없어요.</p>
        ) : (
          <ul className={s.savedList}>{others.map((d) => row(d, false))}</ul>
        )}
      </section>
    </Sheet>
  );
}
