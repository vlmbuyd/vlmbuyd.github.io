'use client';

/**
 * 임시 저장 목록. 이 브라우저에 남아 있는 쓰던 글을 이어 쓰거나 지웁니다.
 * 남는 것은 아직 발행하지 않은 글과, 발행한 글을 고치다 만 내용뿐입니다 (lib/drafts.ts).
 * 지워도 블로그에 올라간 글은 그대로입니다.
 *
 * 브라우저 속 AI 가 찾을 수 있게 이름을 고정해 둡니다.
 * section#saved, li[data-draft][data-kind=new|edit], button.saved-open, button.saved-delete, button.saved-delete-confirm
 */
import { useState } from 'react';
import { CATEGORY_META } from '@/data/site';
import type { Draft } from '../lib/store';
import { readMeta, reviewLabel } from '../lib/frontmatter';
import { excerptOf } from '../lib/drafts';
import Sheet from './Sheet';
import s from '../write.module.css';

const when = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function placeOf(d: Draft) {
  if (d.unplaced) return '자리 정하기 전';
  const m = readMeta(d.frontMatter);
  if (m.category === 'review') return reviewLabel(m.review);
  return CATEGORY_META[m.category]?.label ?? m.category;
}

export default function SavedSheet({
  drafts,
  onOpen,
  onDelete,
  onClose,
}: {
  drafts: Draft[] | null;
  onOpen: (d: Draft) => void;
  onDelete: (d: Draft) => Promise<void>;
  onClose: () => void;
}) {
  const [asking, setAsking] = useState('');

  return (
    <Sheet title="임시 저장" onClose={onClose}>
      <section id="saved" className={s.saved}>
        <p className="faint">아직 발행하지 않은 글과, 발행한 글을 고치다 만 내용이 이 브라우저에 저장돼요. 지금 쓰는 글은 따로 누르지 않아도 저절로 저장돼요.</p>
        {drafts == null ? (
          <p className="faint">불러오는 중</p>
        ) : drafts.length === 0 ? (
          <p className="faint">임시 저장된 글이 없어요.</p>
        ) : (
          <ul className={s.savedList}>
            {drafts.map((d) => {
              const edit = !!d.path;
              const title = d.title.trim() || readMeta(d.frontMatter).review?.title.trim() || excerptOf(d).slice(0, 30) || '제목 없음';
              return (
                <li key={d.id} data-draft={d.id} data-kind={edit ? 'edit' : 'new'}>
                  <div className={s.savedItem}>
                    <b>{title}</b>
                    <span className="faint">
                      {edit ? '발행한 글의 고친 내용' : `발행 전, ${placeOf(d)}`}, {when(d.updatedAt)}
                    </span>
                    {excerptOf(d) && <span className={s.excerpt}>{excerptOf(d).slice(0, 90)}</span>}
                  </div>
                  <div className={s.savedActions}>
                    <button type="button" className={`${s.ghost} saved-open`} onClick={() => onOpen(d)}>
                      이어 쓰기
                    </button>
                    {asking !== d.id && (
                      <button type="button" className={`${s.ghost} saved-delete`} onClick={() => setAsking(d.id)} aria-label={`${title} 임시 저장 지우기`}>
                        임시 저장 지우기
                      </button>
                    )}
                  </div>
                  {asking === d.id && (
                    <div className={s.savedWarn}>
                      <p>
                        {edit
                          ? '고친 내용만 지워요. 블로그에 올라간 글은 그대로 남아요.'
                          : '이 브라우저에 저장된 쓰던 글을 지워요. 아직 발행하지 않은 글이라 지우면 되돌릴 수 없어요.'}
                      </p>
                      <div className={s.savedActions}>
                        <button type="button" className={`${s.ghost} ${s.danger} saved-delete-confirm`} onClick={() => onDelete(d).then(() => setAsking(''))}>
                          {edit ? '고친 내용 지우기' : '쓰던 글 지우기'}
                        </button>
                        <button type="button" className={s.ghost} onClick={() => setAsking('')}>
                          그대로 두기
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Sheet>
  );
}
