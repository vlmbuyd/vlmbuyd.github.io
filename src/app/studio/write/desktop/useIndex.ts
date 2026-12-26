'use client';

/** GitHub의 글 목록. 저장해 둔 목록을 먼저 보여 주고, 바뀐 글만 새로 읽습니다. */
import { useCallback, useEffect, useState } from 'react';
import { retryConnection, useOwner } from '@/app/maps/github';
import { fetchPost, listRemotePosts } from '../lib/publish';
import { readMeta, splitPost } from '../lib/frontmatter';
import { seriesOf } from '../lib/place';
import { kvGet, kvSet } from '../lib/store';
import type { PostIndex } from '../Writer';

/** 지금까지 읽은 글 목록. 편집기의 글 링크가 씁니다. */
let known: PostIndex[] | null = null;
export const knownPosts = () => known;

const CACHE = 'desktop-post-index-v2';

async function sync(previous: PostIndex[]) {
  const known = new Map(previous.map((post) => [post.path, post]));
  const remote = await listRemotePosts(true);
  const items: PostIndex[] = [];
  const stale: string[] = [];
  for (const { path, sha } of remote) {
    const old = known.get(path);
    if (old && old.sha === sha) items.push(old);
    else stale.push(path);
  }
  // 바뀐 글만 네 편씩 나란히 읽습니다.
  const read = async () => {
    for (let path = stale.shift(); path; path = stale.shift()) {
      const post = await fetchPost(path);
      const meta = readMeta(splitPost(post.text).frontMatter);
      const slug = path.split('/').pop()!.slice(0, -3);
      items.push({ path, sha: post.sha, slug, title: meta.title || slug, category: meta.category, date: meta.date ?? '', series: seriesOf(meta.extra).series });
    }
  };
  await Promise.all([read(), read(), read(), read()]);
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

export type IndexState = { items: PostIndex[]; busy: boolean; message: string; failed: boolean; reload: () => void };

export function useIndex(built: PostIndex[]): IndexState {
  const owner = useOwner();
  const [items, setItems] = useState(built);
  useEffect(() => { known = items; }, [items]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState({ message: '', failed: false });
  const [version, bump] = useState(0);
  const reload = useCallback(() => {
    void retryConnection();
    bump((v) => v + 1);
  }, []);

  useEffect(() => {
    window.addEventListener('online', reload);
    return () => window.removeEventListener('online', reload);
  }, [reload]);

  useEffect(() => {
    if (owner.status === 'checking' || owner.status === 'unknown') return;
    let stopped = false;
    setBusy(true);
    (async () => {
      const cached = await kvGet<PostIndex[]>(CACHE);
      if (stopped) return;
      if (cached) setItems(cached);
      const next = await sync(cached ?? built);
      if (stopped) return;
      await kvSet(CACHE, next);
      setItems(next);
      setNote({ message: `${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}에 글 목록을 새로 읽었어요.`, failed: false });
    })()
      .catch(() => !stopped && setNote({ message: 'GitHub에서 목록을 받지 못해 저장된 목록을 보여 드려요.', failed: true }))
      .finally(() => !stopped && setBusy(false));
    return () => {
      stopped = true;
    };
  }, [built, owner.status, version]);

  return { items, busy, ...note, reload };
}
