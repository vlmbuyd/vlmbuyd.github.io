'use client';

import { useCallback, useEffect, useState } from 'react';
import { useOwner, retryConnection } from '@/app/maps/github';
import { SITE } from '@/data/site';
import ThemeToggle from '@/components/ThemeToggle';
import { fetchPost, listRemotePosts } from '../lib/publish';
import { readMeta, splitPost } from '../lib/frontmatter';
import { kvGet, kvSet } from '../lib/store';
import { cachedSkill, type Skill } from '../lib/skill';
import type { PostIndex } from '../Writer';
import Settings from './Settings';
import s from '../write.module.css';

const CACHE = 'desktop-post-index-v1';

async function sync(previous: PostIndex[]) {
  const known = new Map(previous.map(post => [post.path, post]));
  const remote = await listRemotePosts(true);
  const items: PostIndex[] = [];
  for (const { path, sha } of remote) {
    const old = known.get(path);
    if (old && old.sha === sha) {
      items.push(old);
      continue;
    }
    const post = await fetchPost(path);
    const meta = readMeta(splitPost(post.text).frontMatter);
    const slug = path.split('/').pop()!.slice(0, -3);
    items.push({ path, sha: post.sha, slug, title: meta.title || slug, category: meta.category, date: meta.date ?? '' });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

type Props = { posts: PostIndex[]; drafts: PostIndex[]; onIndex: (index: PostIndex[]) => void };

export default function DesktopBar({ posts, drafts, onIndex }: Props) {
  const owner = useOwner();
  const [settings, setSettings] = useState(false);
  const [skill, setSkill] = useState<Skill | null>(null);
  const [claude, setClaude] = useState('확인 중');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, refresh] = useState(0);
  const reload = useCallback(() => {
    void retryConnection();
    refresh(v => v + 1);
  }, []);

  useEffect(() => {
    cachedSkill().then(value => setSkill(value ?? null));
    window.studio.status().then(setClaude).catch(() => setClaude('연결을 확인해 주세요.'));
    window.addEventListener('online', reload);
    return () => window.removeEventListener('online', reload);
  }, [reload, version]);

  useEffect(() => {
    if (owner.status === 'checking' || owner.status === 'unknown') return;
    let stopped = false;
    setBusy(true);
    setMessage('GitHub에서 글 목록을 읽고 있어요.');
    void (async () => {
      const cached = await kvGet<PostIndex[]>(CACHE);
      if (stopped) return;
      if (cached) onIndex(cached);
      const next = await sync(cached ?? [...posts, ...drafts]);
      if (stopped) return;
      await kvSet(CACHE, next);
      if (stopped) return;
      onIndex(next);
      setMessage('글 목록을 업데이트했어요. ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }));
    })().catch(() => {
      if (!stopped) setMessage('GitHub에서 목록을 받지 못해 저장된 목록을 보여 드려요.');
    }).finally(() => { if (!stopped) setBusy(false); });
    return () => { stopped = true; };
  }, [posts, drafts, owner.status, version, onIndex]);

  return (
    <>
      <div className={s.desktopBar}>
        <a href={SITE.url} target="_blank" rel="noopener noreferrer" className="eyebrow">유월 블로그 ↗</a>
        {(owner.status === 'visitor' || owner.status === 'error') && (
          <button type="button" className={s.ghost} onClick={() => setSettings(true)}>GitHub 연결하기</button>
        )}
        <button type="button" className={s.ghost} onClick={reload} disabled={busy}>새로고침</button>
        <button type="button" className={s.ghost} onClick={() => setSettings(true)}>설정</button>
        <ThemeToggle />
      </div>
      <div className={s.connections} role="status">
        <span>{owner.status === 'owner' ? 'GitHub 연결됨' : 'GitHub 읽기 전용'}</span>
        <span>Claude Code {claude}</span>
        <span>{message}</span>
      </div>
      {owner.status === 'error' && <p className={s.badText}>{owner.message}</p>}
      {settings && <Settings skill={skill} setSkill={setSkill} onClose={() => { setSettings(false); reload(); }} />}
    </>
  );
}
