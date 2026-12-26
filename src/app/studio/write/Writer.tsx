'use client';

/**
 * /studio/write 의 첫 화면. 이 기기에 저장된 쓰던 글과, 이미 올라간 글을 고릅니다.
 * 주소의 ?d=글id 로 쓰던 글을, ?open=경로 로 올라간 글을, ?repo=경로 로 저장소의 초안(content/drafts)을 바로 엽니다.
 * '공부 대화로 노트 만들기' 에 AI 가 정리한 노트를 붙여 넣으면 새 study 초안이 됩니다.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { desktop } from '@/lib/desktop';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { CATEGORY_META } from '@/data/site';
import { CATEGORIES, type Category } from '@/lib/schema';
import { askPersist, deleteDraft, getDraft, listDrafts, newId, putDraft, type Draft } from './lib/store';
import { readMeta, reviewLabel, reviewPreset, splitPost, writeMeta } from './lib/frontmatter';
import { fetchPost } from './lib/publish';
import { markdownToDoc } from './lib/markdown';
import Edit from './Edit';
import { slugify } from './lib/slug';
import s from './write.module.css';
import Setup from './editor/Setup';
import ImportNote from './editor/ImportNote';
import n from './editor/import.module.css';
import type { Place } from './lib/place';
import { templateFor } from './lib/templates';
import { excerptOf, isSaved, savedDrafts } from './lib/drafts';

const Workspace = dynamic(() => import('./desktop/Workspace'), { ssr: false });
const LAST = 'desktop:last';

/** 예전 판에서 남은 '발행 뒤 고침' 사본을 발행된 글과 견주려고 읽습니다. */
const publishedOf = async (path: string) => splitPost((await fetchPost(path)).text);

function readBack() {
  try {
    return sessionStorage.getItem('blog-writer:from') ?? '';
  } catch {
    return '';
  }
}

/** 시리즈의 다음 회차. page.tsx 가 빌드할 때 계산합니다. */
export type SeriesNext = { seriesOrder: number; slugPrefix?: string; motif?: string; color?: string };

export type PostIndex = { sha?: string; path: string; slug: string; title: string; category: string; date: string; series?: string };

function setQuery(q: Record<string, string> | null) {
  const url = new URL(location.href);
  url.search = q ? new URLSearchParams(q).toString() : '';
  history.replaceState(null, '', url);
}

/**
 * 새 글. 블로그의 어느 화면에서 '새 글' 을 눌렀는지에 따라 머리말을 미리 채웁니다.
 * 예: 서재의 이펙티브 타입스크립트에서 누르면 category: study, series: typescript, 다음 회차 번호까지.
 */
function blank(p?: URLSearchParams, next: Record<string, SeriesNext> = {}): Draft {
  const now = Date.now();
  // 주소창에서 온 값이라 머리말을 깨지 않도록 글자, 숫자, -, _ 만 남깁니다.
  const clean = (v: string | null | undefined) => v?.replace(/[^\p{L}\p{N}_-]/gu, '') || undefined;
  const cat = p?.get('category') ?? '';
  const category = (CATEGORIES as readonly string[]).includes(cat) ? (cat as Category) : 'journal';
  const series = clean(p?.get('series'));
  // 회차를 안 적은 링크(채팅 AI 가 준 링크 등)는 시리즈의 다음 회차로 채웁니다.
  const auto = series && !(Number(p?.get('seriesOrder')) > 0) ? next[series] : undefined;
  const order = auto ? auto.seriesOrder : Number(p?.get('seriesOrder'));
  const extra = series ? [`series: ${series}`, Number.isFinite(order) && order > 0 && `seriesOrder: ${order}`].filter(Boolean).join('\n') : '';
  const unplaced = !(CATEGORIES as readonly string[]).includes(cat) && !series;
  const review = reviewPreset(category, p?.get('reviewKind'));
  return {
    id: newId(),
    // 분류도 시리즈도 없이 연 빈 페이지는 다 쓴 뒤에 '어디에 올릴까' 로 자리를 정합니다.
    unplaced: unplaced || undefined,
    slug: '',
    slugPrefix: clean(p?.get('slugPrefix')) ?? auto?.slugPrefix,
    frontMatter: writeMeta({
      title: '', description: '', category, tags: [], extra,
      review,
      motif: clean(p?.get('motif')) ?? auto?.motif,
      color: clean(p?.get('color')) ?? auto?.color,
    }),
    body: '',
    // 종류를 고른 글은 그 종류의 기본 틀에서 시작합니다. 채우지 않은 칸은 글에 남지 않습니다.
    doc: unplaced ? undefined : templateFor({ category, review }),
    title: '',
    createdAt: now,
    updatedAt: now,
  };
}

export default function Writer({
  posts,
  repoDrafts = [],
  seriesNext = {},
  places = [],
}: {
  posts: PostIndex[];
  repoDrafts?: PostIndex[];
  seriesNext?: Record<string, SeriesNext>;
  places?: Place[];
}) {
  const [open, setOpen] = useState<Draft | null>(null);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [query, setQueryText] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [back, setBack] = useState('');
  // 주소가 글 하나를 가리키면(?d, ?open, ?repo, ?new) 그 글이 열릴 때까지 첫 화면 목록을 그리지 않습니다.
  // 미리 만든 HTML 이 목록을 잠깐 보여 주고 편집기로 바뀌면서 화면이 깜빡이던 것을 막습니다.
  const [ready, setReady] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (desktop && !open) return window.studio.onClose(async () => true);
  }, [open]);

  // 발행한 글을 고치다 만 내용이 있을 때, 이어 쓸지 발행된 글로 새로 시작할지 묻습니다.
  const [resume, setResume] = useState<Draft | null>(null);

  const refresh = useCallback(async () => {
    setReady(true);
    if (desktop) return; // 앱의 목록은 Workspace 가 읽습니다.
    // 빈 새 글과 고친 것 없는 발행 글은 임시 저장에 남기지 않습니다.
    return savedDrafts(undefined, publishedOf).then(setDrafts);
  }, []);

  const openDraft = useCallback((d: Draft) => {
    setOpen(d);
    setResume(null);
    setError('');
    setQuery({ d: d.id });
    // 목록을 내려 본 자리 그대로 열리면 화면이 바닥에 걸려 있으니, 글은 늘 맨 위에서 엽니다.
    window.scrollTo(0, 0);
    askPersist();
  }, []);

  /** 사이드바 목록보다 저장된 내용이 새로울 수 있어 다시 읽어 엽니다. */
  const openLatest = useCallback(async (d: Draft) => openDraft((await getDraft(d.id)) ?? d), [openDraft]);

  const openPost = useCallback(
    async (path: string, fresh = false) => {
      setError('');
      setResume(null);
      const mine = (await listDrafts()).filter((d) => d.path === path);
      const kept = mine.find(isSaved);
      if (kept && !fresh) {
        setOpen(null);
        return setResume(kept);
      }
      // 최신 글을 받아 저장한 다음에만 이전 사본을 지웁니다.
      setBusy(path);
      try {
        const { text, sha } = await fetchPost(path);
        const { frontMatter, body } = splitPost(text);
        const meta = readMeta(frontMatter);
        const now = Date.now();
        const d: Draft = {
          id: newId(),
          path,
          sha,
          slug: path.split('/').pop()!.replace(/\.md$/, ''),
          frontMatter,
          body,
          doc: markdownToDoc(body),
          title: meta.title,
          createdAt: now,
          updatedAt: now,
          publishedAt: now,
          published: { frontMatter, body },
        };
        await putDraft(d);
        for (const old of mine) await deleteDraft(old.id);
        openDraft(d);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        refresh();
      } finally {
        setBusy('');
      }
    },
    [openDraft, refresh],
  );

  /** AI 가 정리한 노트(머리말과 본문)로 이 기기에 새 초안을 만듭니다. */
  const fromNote = useCallback(
    async (note: { frontMatter: string; body: string }, repoDraft?: string, slug = '', repoSha?: string) => {
      const now = Date.now();
      // 채팅 AI 가 준 노트는 회차를 모릅니다. 시리즈만 있고 회차가 없으면 다음 회차와 파일 이름 앞머리를 붙입니다.
      let frontMatter = note.frontMatter;
      let prefix = '';
      const series = /^series:\s*["']?([\w-]+)["']?\s*$/m.exec(frontMatter)?.[1];
      const next = series && !/^seriesOrder:/m.test(frontMatter) ? seriesNext[series] : undefined;
      if (next) {
        frontMatter = frontMatter.replace(/^(series:.*)$/m, `$1\nseriesOrder: ${next.seriesOrder}`);
        prefix = next.slugPrefix ?? '';
      }
      const meta = readMeta(frontMatter);
      const d: Draft = {
        id: newId(),
        repoDraft,
        repoSha,
        slug: slug || (meta.title.trim() ? prefix + slugify(meta.title) : ''),
        slugPrefix: prefix || undefined,
        frontMatter,
        body: note.body,
        doc: markdownToDoc(note.body),
        title: meta.title,
        createdAt: now,
        updatedAt: now,
      };
      await putDraft(d);
      openDraft(d);
    },
    [openDraft, seriesNext],
  );

  /** content/drafts 의 초안을 저장소에서 새로 읽어 이 기기의 초안으로 엽니다. 이미 연 적이 있으면 그것을 엽니다. */
  const openRepoDraft = useCallback(
    async (path: string) => {
      setError('');
      const mine = (await listDrafts()).find((d) => d.repoDraft === path);
      if (mine) return openDraft(mine);
      setBusy(path);
      try {
        const { text, sha } = await fetchPost(path);
        const { frontMatter, body } = splitPost(text);
        await fromNote({ frontMatter, body }, path, path.split('/').pop()!.replace(/\.md$/, '').normalize('NFC'), sha);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        refresh();
      } finally {
        setBusy('');
      }
    },
    [fromNote, openDraft, refresh],
  );

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    // 블로그의 글이나 서재에서 들어왔으면, 다 쓰고 돌아갈 곳을 기억해 둡니다.
    const from = p.get('from');
    if (from && from.startsWith('/') && !from.startsWith('//')) {
      try {
        sessionStorage.setItem('blog-writer:from', from);
      } catch {}
    }
    setBack(readBack());
    const id = p.get('d');
    const path = p.get('open');
    if (id) getDraft(id).then((d) => (d ? openDraft(d) : refresh()));
    else if (path) openPost(path);
    else if (p.get('repo')) openRepoDraft(p.get('repo')!);
    else if (p.has('new')) {
      const d = blank(p, seriesNext);
      putDraft(d).then(() => openDraft(d));
    } else {
      // 앱은 마지막에 쓰던 페이지에서 다시 시작합니다.
      let last = '';
      try {
        last = desktop ? (localStorage.getItem(LAST) ?? '') : '';
      } catch {}
      if (last) getDraft(last).then((d) => (d ? openDraft(d) : refresh()));
      else refresh();
    }
  }, [openDraft, openPost, openRepoDraft, refresh, seriesNext]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? posts.filter((p) => (p.title + p.slug).toLowerCase().includes(q)) : posts;
    return list.slice(0, q ? 50 : 12);
  }, [posts, query]);

  useEffect(() => {
    if (!desktop || (!open && !ready)) return;
    try {
      if (open) localStorage.setItem(LAST, open.id);
      else localStorage.removeItem(LAST);
    } catch {}
  }, [open, ready]);
  const built = useMemo(() => [...posts, ...repoDrafts], [posts, repoDrafts]);
  const home = useCallback(() => {
    setOpen(null);
    setResume(null);
    setError('');
    setReady(true);
    setQuery(null);
  }, []);
  const create = useCallback(async (preset?: URLSearchParams, page?: { title: string; body: string }) => {
    const d = blank(preset, seriesNext);
    if (page) Object.assign(d, { title: page.title, body: page.body, doc: markdownToDoc(page.body), frontMatter: writeMeta({ ...readMeta(d.frontMatter), title: page.title }, d.frontMatter) });
    await putDraft(d);
    openDraft(d);
    return d;
  }, [openDraft, seriesNext]);

  function resumeCard() {
    if (!resume) return null;
    const at = new Date(resume.updatedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return (
      <div className={clsx('wrap', s.resume)}>
        <section id="resume" data-path={resume.path} className={s.resumeCard}>
          <h2>고치던 내용이 있어요</h2>
          <p>
            <b>{resume.title || '제목 없음'}</b>
            <br />
            {at}에 고치다 멈춘 내용이에요. 아직 발행하지 않았어요.
          </p>
          <div className={s.resumeActions}>
            <button type="button" id="resume-continue" className={s.primary} onClick={() => openDraft(resume)}>
              이어 쓰기
            </button>
            <button type="button" id="resume-fresh" className={s.ghost} onClick={() => openPost(resume.path!, true)} disabled={!!busy}>
              {busy ? '불러오는 중' : '발행된 글로 새로 시작'}
            </button>
          </div>
          <p className="faint">새로 시작하면 고치던 내용은 지워져요. 블로그에 올라간 글은 그대로예요.</p>
        </section>
      </div>
    );
  }

  if (desktop) {
    if (!open && !ready && !resume) return <div className={s.opening} aria-busy="true" />;
    return (
      <Workspace built={built} places={places} current={open} busy={busy} error={error} onDraft={openLatest} onPost={openPost} onRepo={openRepoDraft} onNew={create} onHome={home}>
        {open ? <Edit key={open.id} initial={open} places={places} posts={posts} onOpen={openDraft} onBack={home} /> : resume ? resumeCard() : null}
      </Workspace>
    );
  }

  if (open) {
    return (
      <Edit
        key={open.id}
        initial={open}
        places={places}
        posts={posts}
        onOpen={openDraft}
        backLabel={back ? '← 보던 곳으로' : undefined}
        onBack={() => {
          if (back) {
            try {
              sessionStorage.removeItem('blog-writer:from');
            } catch {}
            // 페이지를 새로 읽지 않고 돌아가서 깜빡이지 않게 합니다.
            router.push(back);
            return;
          }
          setOpen(null);
          setQuery(null);
          refresh();
        }}
      />
    );
  }

  if (resume) return resumeCard();

  if (!ready) return <div className={s.opening} aria-busy="true" />;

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

      <ImportNote onNote={(note) => fromNote(note)} />

      {repoDrafts.length > 0 && (
        <section className={s.homeSection}>
          <h2>저장소에 있는 초안</h2>
          <p className="faint">AI 가 저장소의 content/drafts 에 써 둔 노트예요. 열어서 다듬고 발행하면 초안 파일은 같은 커밋에서 지워져요.</p>
          <ul className={s.postList}>
            {repoDrafts.map((p) => (
              <li key={p.path}>
                <button type="button" onClick={() => openRepoDraft(p.path)} disabled={!!busy}>
                  <b>{p.title || p.slug}</b>
                  <span className="faint">
                    {CATEGORY_META[p.category as keyof typeof CATEGORY_META]?.label ?? p.category} <span className={n.repo}>{p.path}</span>
                    {busy === p.path && ' 불러오는 중'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={s.homeSection}>
        <h2>임시 저장</h2>
        {drafts == null ? (
          <p className="faint">불러오는 중</p>
        ) : drafts.length === 0 ? (
          <p className="faint">아직 없어요.</p>
        ) : (
          <ul className={s.draftList}>
            {drafts.map((d) => {
              const meta = readMeta(d.frontMatter);
              const title = d.title || meta.review?.title.trim() || '제목 없음';
              const label = meta.category === 'review' ? reviewLabel(meta.review) : CATEGORY_META[meta.category].label;
              return (
                <li key={d.id}>
                  <button type="button" className={s.draftItem} onClick={() => openDraft(d)}>
                    <b>{title}</b>
                    <span className="faint">
                      {d.path ? '발행한 글의 고친 내용' : `발행 전, ${d.unplaced ? '자리 정하기 전' : label}`},{' '}
                      {new Date(d.updatedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className={s.excerpt}>{excerptOf(d).slice(0, 90)}</span>
                  </button>
                  <button
                    type="button"
                    className={s.remove}
                    aria-label={`${title} 임시 저장 지우기`}
                    title="임시 저장 지우기"
                    onClick={async () => {
                      const msg = d.path ? '고친 내용만 지워요. 블로그에 올라간 글은 그대로 남아요.' : '아직 발행하지 않은 글이라 지우면 되돌릴 수 없어요.';
                      if (!confirm(`${d.title || '제목 없음'} 의 임시 저장을 지울까요? ${msg}`)) return;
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
