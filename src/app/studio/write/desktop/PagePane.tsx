'use client';

import { useEffect, useState } from 'react';
import { desktop } from '@/lib/desktop';
import Edit from '../Edit';
import ResumeCard from '../editor/ResumeCard';
import { isSaved } from '../lib/drafts';
import { willOpen } from '../lib/openPages';
import type { Place } from '../lib/place';
import { getDraft, listDrafts, type Draft } from '../lib/store';
import type { PostIndex } from '../Writer';
import w from '../write.module.css';

/** 사이드바 목록보다 저장된 내용이 새로울 수 있어, 칸에 열 때마다 저장된 것을 다시 읽습니다. */
function useDraft(find: () => Promise<Draft | undefined>, onGone: () => void, id = '') {
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => {
    let on = true;
    const drop = id ? willOpen(id) : undefined;
    void find().then((d) => {
      if (!d) drop?.();
      if (on) (d ? setDraft(d) : onGone());
    });
    return () => {
      on = false;
      drop?.();
    };
    // 칸에 다른 글을 열면 key 가 바뀌어 새로 그립니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return draft;
}

type Props = { places: Place[]; posts: PostIndex[]; active: boolean; onOpen: (d: Draft) => void; onHome: () => void; /** 저장된 글이 없을 때 */ onGone: () => void };
export default function PagePane({ id, places, posts, active, onOpen, onHome, onGone }: Props & { id: string }) {
  const draft = useDraft(() => getDraft(id), onGone, id);
  if (!draft || !desktop) return <div className={w.opening} aria-busy="true" />;
  return <Edit initial={draft} places={places} posts={posts} active={active} onOpen={onOpen} onBack={onHome} />;
}

export function ResumePane({ path, busy, onOpen, onFresh }: { path: string; busy: boolean; onOpen: (d: Draft) => void; onFresh: () => void }) {
  const draft = useDraft(async () => (await listDrafts()).find((d) => d.path === path && isSaved(d)), onFresh);
  return draft && <ResumeCard draft={draft} busy={busy} onContinue={() => onOpen(draft)} onFresh={onFresh} />;
}
