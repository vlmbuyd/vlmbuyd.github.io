'use client';

/**
 * /studio/write 의 첫 화면. 이 기기에 저장된 쓰던 글과, 이미 올라간 글을 고릅니다.
 * 주소의 ?d=글id 로 쓰던 글을, ?open=경로 로 올라간 글을 바로 엽니다.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { CATEGORY_META } from '@/data/site';
import { askPersist, deleteDraft, getDraft, listDrafts, newId, putDraft, type Draft } from './lib/store';
import { readMeta, splitPost, writeMeta } from './lib/frontmatter';
import { fetchPost } from './lib/publish';
import { markdownToDoc } from './lib/markdown';
import Edit from './Edit';
import s from './write.module.css';
import Setup from './editor/Setup';

export type PostIndex = { path: string; slug: string; title: string; category: string; date: string };

function setQuery(q: Record<string, string> | null) {
  const url = new URL(location.href);
  url.search = q ? new URLSearchParams(q).toString() : '';
  history.replaceState(null, '', url);
}

function blank(): Draft {
  const now = Date.now();
  return {
    id: newId(),
    slug: '',
    frontMatter: writeMeta({ title: '', description: '', category: 'journal', tags: [], extra: '' }),
    body: '',
    title: '',
    createdAt: now,
    updatedAt: now,
  };
}

export default function Writer({ posts }: { posts: PostIndex[] }) {
  const [open, setOpen] = useState<Draft | null>(null);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [query, setQueryText] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(() => listDrafts().then((list) => setDrafts(list.sort((a, b) => b.updatedAt - a.updatedAt))), []);

  const openDraft = useCallback((d: Draft) => {
    setOpen(d);
    setQuery({ d: d.id });
    askPersist();
  }, []);

  const openPost = useCallback(
    async (path: string) => {
      setError('');
      const mine = (await listDrafts()).find((d) => d.path === path);
      if (mine) return openDraft(mine);
      setBusy(path);
      try {
        const { text } = await fetchPost(path);
        const { frontMatter, body } = splitPost(text);
        const meta = readMeta(frontMatter);
        const now = Date.now();
        const { gitBlobSha } = await import('./lib/publish');
        const d: Draft = {
          id: newId(),
          path,
          sha: await gitBlobSha(text),
          slug: path.split('/').pop()!.replace(/\.md$/, ''),
          frontMatter,
          body,
          doc: markdownToDoc(body),
          title: meta.title,
          createdAt: now,
          updatedAt: now,
          publishedAt: now,
        };
        await putDraft(d);
        openDraft(d);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy('');
      }
    },
    [openDraft],
  );

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const id = p.get('d');
    const path = p.get('open');
    if (id) getDraft(id).then((d) => (d ? openDraft(d) : refresh()));
    else if (path) openPost(path);
    else if (p.has('new')) {
      const d = blank();
      putDraft(d).then(() => openDraft(d));
    } else refresh();
  }, [openDraft, openPost, refresh]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? posts.filter((p) => (p.title + p.slug).toLowerCase().includes(q)) : posts;
    return list.slice(0, q ? 50 : 12);
  }, [posts, query]);

  if (open) {
    return (
      <Edit
        key={open.id}
        initial={open}
        onBack={() => {
          setOpen(null);
          setQuery(null);
          refresh();
        }}
      />
    );
  }

  return (
    <div className={clsx('wrap', s.home)}>
      <header className={s.homeHead}>
        <Link href="/studio/" className="eyebrow">
          작업실
        </Link>
        <h1>글쓰기</h1>
        <p className="muted">쓰는 글은 이 기기에만 저장되고, 발행을 눌렀을 때 블로그에 올라가요.</p>
        <button
          type="button"
          className={s.primary}
          onClick={async () => {
            const d = blank();
            await putDraft(d);
            openDraft(d);
          }}
        >
          새 글 쓰기
        </button>
      </header>

      <Setup />

      {error && <p className={clsx(s.callout, s.bad)}>{error}</p>}

      <section className={s.homeSection}>
        <h2>쓰던 글</h2>
        {drafts == null ? (
          <p className="faint">불러오는 중</p>
        ) : drafts.length === 0 ? (
          <p className="faint">아직 없어요.</p>
        ) : (
          <ul className={s.draftList}>
            {drafts.map((d) => {
              const meta = readMeta(d.frontMatter);
              return (
                <li key={d.id}>
                  <button type="button" className={s.draftItem} onClick={() => openDraft(d)}>
                    <b>{d.title || '제목 없음'}</b>
                    <span className="faint">
                      {CATEGORY_META[meta.category]?.label ?? meta.category}, {new Date(d.updatedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {d.path ? (d.dirty ? ' 발행 뒤 고침' : ' 발행됨') : ' 발행 전'}
                    </span>
                    <span className={s.excerpt}>{d.body.replace(/[#>*`=()[\]!-]/g, '').replace(/\s+/g, ' ').slice(0, 90)}</span>
                  </button>
                  <button
                    type="button"
                    className={s.remove}
                    aria-label={`${d.title || '제목 없음'} 지우기`}
                    onClick={async () => {
                      const msg = d.path && !d.dirty ? '이 기기의 사본만 지워요. 블로그 글은 그대로예요.' : '이 기기에서 지우면 되돌릴 수 없어요.';
                      if (!confirm(`${d.title || '제목 없음'} 를 지울까요? ${msg}`)) return;
                      await deleteDraft(d.id);
                      refresh();
                    }}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={s.homeSection}>
        <h2>올라간 글 고치기</h2>
        <input className={s.search} value={query} onChange={(e) => setQueryText(e.target.value)} placeholder="제목으로 찾기" aria-label="올라간 글 찾기" />
        <ul className={s.postList}>
          {shown.map((p) => (
            <li key={p.path}>
              <button type="button" onClick={() => openPost(p.path)} disabled={!!busy}>
                <b>{p.title}</b>
                <span className="faint">
                  {CATEGORY_META[p.category as keyof typeof CATEGORY_META]?.label ?? p.category} {p.date.slice(0, 10)}
                  {busy === p.path && ' 불러오는 중'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
