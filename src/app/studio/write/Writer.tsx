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
import { askPersist, deleteDraft, getDraft, listDrafts, putDraft, type Draft } from './lib/store';
import { readMeta, reviewLabel, splitPost } from './lib/frontmatter';
import { fetchPost } from './lib/publish';
import { blank, noteDraft, postDraft, repoDraftOf, type SeriesNext } from './lib/begin';
import Edit from './Edit';
import s from './write.module.css';
import Setup from './editor/Setup';
import ImportNote from './editor/ImportNote';
import n from './editor/import.module.css';
import type { Place } from './lib/place';
import ResumeCard from './editor/ResumeCard';
import { excerptOf, isSaved, savedDrafts } from './lib/drafts';

const Workspace = dynamic(() => import('./desktop/Workspace'), { ssr: false, loading: () => <div className={s.opening} aria-busy="true" /> });

/** 예전 판에서 남은 '발행 뒤 고침' 사본을 발행된 글과 견주려고 읽습니다. */
const publishedOf = async (path: string) => splitPost((await fetchPost(path)).text);

function readBack() {
  try {
    return sessionStorage.getItem('blog-writer:from') ?? '';
  } catch {
    return '';
  }
}

export type { SeriesNext };

export type PostIndex = { sha?: string; path: string; slug: string; title: string; category: string; date: string; series?: string; seriesOrder?: number };

function setQuery(q: Record<string, string> | null) {
  const url = new URL(location.href);
  url.search = q ? new URLSearchParams(q).toString() : '';
  history.replaceState(null, '', url);
}

type Props = { posts: PostIndex[]; repoDrafts?: PostIndex[]; seriesNext?: Record<string, SeriesNext>; places?: Place[] };

/** Mac 앱은 탭과 나란히 보기가 있는 작업 공간을, 웹은 글 하나를 여는 화면을 씁니다. */
export default function Writer(props: Props) {
  return desktop ? <Workspace {...props} /> : <WebWriter {...props} />;
}

function WebWriter({ posts, repoDrafts = [], seriesNext = {}, places = [] }: Props) {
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

  // 발행한 글을 고치다 만 내용이 있을 때, 이어 쓸지 발행된 글로 새로 시작할지 묻습니다.
  const [resume, setResume] = useState<Draft | null>(null);

  const refresh = useCallback(async () => {
    setReady(true);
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
      setBusy(path);
      try {
        openDraft(await postDraft(path));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        refresh();
      } finally {
        setBusy('');
      }
    },
    [openDraft, refresh],
  );

  const fromNote = useCallback(async (note: { frontMatter: string; body: string }) => openDraft(await noteDraft(note, seriesNext)), [openDraft, seriesNext]);

  const openRepoDraft = useCallback(
    async (path: string) => {
      setError('');
      setBusy(path);
      try {
        openDraft(await repoDraftOf(path, seriesNext));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        refresh();
      } finally {
        setBusy('');
      }
    },
    [openDraft, refresh, seriesNext],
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
    } else refresh();
  }, [openDraft, openPost, openRepoDraft, refresh, seriesNext]);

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

  if (resume) return <ResumeCard draft={resume} busy={!!busy} onContinue={() => openDraft(resume)} onFresh={() => void openPost(resume.path!, true)} />;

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
