'use client';

/** GitHub의 글 목록. 저장해 둔 목록을 먼저 보여 주고, 바뀐 글만 새로 읽습니다. */
import { useCallback, useEffect, useRef, useState } from 'react';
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

/** 편집기가 글을 올린 뒤 작업 공간에 알리는 것(desktop:published). first 는 처음 올린 글인지 */
export type Published = { id: string; post: PostIndex; gone?: string; first: boolean };

export type IndexState = { items: PostIndex[]; busy: boolean; message: string; failed: boolean; reload: () => void; /** 방금 올린 글을 목록을 다시 받지 않고 바로 넣습니다. gone 은 주소가 바뀌거나 옮겨져 사라진 파일입니다. */ put: (post: PostIndex, gone?: string) => void };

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

  // 목록을 받는 사이에 올린 글이 옛 목록에 덮이지 않게 따로 들고 있습니다.
  const fresh = useRef(new Map<string, PostIndex | null>());
  const settle = useCallback((list: PostIndex[]) => {
    const next = [...list.filter((p) => !fresh.current.has(p.path)), ...[...fresh.current.values()].filter((p) => p !== null)].sort((a, b) => b.date.localeCompare(a.date));
    setItems(next);
    return kvSet(CACHE, next);
  }, []);
  const latest = useRef(items);
  latest.current = items;
  const put = useCallback((post: PostIndex, gone?: string) => {
    if (gone && gone !== post.path) fresh.current.set(gone, null);
    fresh.current.set(post.path, post);
    void settle(latest.current);
  }, [settle]);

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
      const began = [...fresh.current.keys()];
      const next = await sync(cached ?? built);
      if (stopped) return;
      // 이번에 받기 전에 올린 글은 새 목록에 들어 있습니다.
      for (const path of began) fresh.current.delete(path);
      await settle(next);
      setNote({ message: `${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}에 글 목록을 새로 읽었어요.`, failed: false });
    })()
      .catch(() => !stopped && setNote({ message: 'GitHub에서 목록을 받지 못해 저장된 목록을 보여 드려요.', failed: true }))
      .finally(() => !stopped && setBusy(false));
    return () => {
      stopped = true;
    };
  }, [built, owner.status, version, settle]);

  return { items, busy, ...note, reload, put };
}
