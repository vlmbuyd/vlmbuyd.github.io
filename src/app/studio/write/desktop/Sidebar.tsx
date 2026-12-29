'use client';

import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { CATEGORY_META } from '@/data/site';
import { CATEGORIES } from '@/lib/schema';
import ThemeToggle from '@/components/ThemeToggle';
import type { Release } from '@/lib/desktop';
import type { Draft } from '../lib/store';
import { readMeta } from '../lib/frontmatter';
import { Pop, Unfold } from '../editor/Motion';
import { calm, useLeave } from '../lib/leave';
import type { PostIndex } from '../Writer';
import type { Place } from '../lib/place';
import { grow, type Branch, type Tree } from './tree';
import { toOf, type To } from './useDesk';
import { vars } from '@/lib/css';
import Icon, { type IconName } from './icons';
import s from './workspace.module.css';

export const titleOf = (d: Draft) => d.title.trim() || readMeta(d.frontMatter).review?.title.trim() || '제목 없음';

/** 블로그에서 보면서 고칠 수 있는 화면들 */
export const SCREENS = [
  { to: '/', label: '홈' },
  { to: '/projects/', label: '프로젝트' },
  { to: '/posts/', label: '글' },
  { to: '/shelf/', label: '서재' },
  { to: '/diary/', label: '생각들' },
  { to: '/about/', label: '소개' },
] as const;

export type UpdateState = { phase: 'idle' | 'check' | 'download' | 'restart' | 'latest' | 'error'; percent: number; message: string; version: string };
const RELEASES = 'https://github.com/vlmbuyd/vlmbuyd.github.io/releases';

type Props = {
  pages: Draft[];
  editing: Draft[];
  index: PostIndex[];
  places: Place[];
  tree: Tree;
  current: { id?: string; path?: string; site?: string; home?: boolean };
  /** 방금 올린 글. 자리를 펼쳐 보이고 잠깐 물들입니다. */
  fresh: string;
  busy: string;
  status: { github: string; ai: string; name: string; ok: boolean; list: string; loading: boolean };
  release: Release | null;
  update: UpdateState;
  on: {
    hide: () => void;
    update: () => void;
    write: (to?: To) => void;
    search: () => void;
    create: (preset?: Record<string, string>, parent?: string, to?: To) => void;
    draft: (d: Draft, to?: To) => void;
    post: (path: string, to?: To) => void;
    repo: (path: string, to?: To) => void;
    site: (path: string, to?: To) => void;
    /** 탭 줄이나 글 위로 끌어다 놓을 수 있게 붙잡습니다. */
    holdDraft: (e: DragEvent, d: Draft) => void;
    holdPost: (e: DragEvent, path: string) => void;
    holdRepo: (e: DragEvent, path: string) => void;
    holdSite: (e: DragEvent, path: string) => void;
    favorite: (id: string) => void;
    fold: (id: string) => void;
    move: (id: string, to?: string) => void;
    remove: (d: Draft) => void;
    settings: () => void;
    reload: () => void;
    bring: () => void;
  };
};

/** 누르면 새 탭으로 쌓이고, ⌥ 를 누르고 누르면 옆에 나란히 엽니다. */
function Row({ icon, label, on, fresh, depth = 0, onClick, onHold, before, after, title, dot }: { icon?: IconName; label: string; on?: boolean; fresh?: boolean; depth?: number; onClick: (to?: To) => void; onHold?: (e: DragEvent) => void; before?: ReactNode; after?: ReactNode; title?: string; dot?: boolean }) {
  return (
    <div className={clsx(s.row, on && s.on)} style={{ paddingLeft: 6 + depth * 14 }} draggable={!!onHold || undefined} onDragStart={onHold} data-fresh={fresh || undefined}>
      {before ?? (icon && <span className={s.rowIcon}><Icon name={icon} size={16} /></span>)}
      <button type="button" className={s.rowName} onClick={(e) => onClick(toOf(e))} onAuxClick={(e: MouseEvent) => e.button === 1 && onClick('tab')} title={title ?? label} aria-current={on ? 'page' : undefined}>
        <span>{label}</span>
        {dot && <i className={s.dot} aria-label="올리지 않은 수정이 있어요" />}
      </button>
      {after}
    </div>
  );
}

function Fold({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className={clsx(s.fold, open && s.open)} aria-expanded={open} aria-label={`${label} ${open ? '접기' : '펼치기'}`} onClick={onClick}>
      <Icon name="chevron" size={14} />
    </button>
  );
}

export default function Sidebar({ pages, editing, index, places, tree, current, fresh, busy, status, release, update, on }: Props) {
  const [menu, setMenu] = useState('');
  const root = useRef<HTMLElement>(null);
  useLeave(root);
  const [over, setOver] = useState('');
  // 묶음이 다 펼쳐진 다음에 그 글이 보이는 데까지 넘깁니다.
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => root.current?.querySelector('[data-fresh]')?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }), 360);
    return () => clearTimeout(t);
  }, [fresh]);
  const roots = useMemo(() => grow(pages, tree), [pages, tree]);
  const posts = useMemo(() => index.filter((p) => p.path.startsWith('content/posts/')), [index]);
  const repo = index.filter((p) => p.path.startsWith('content/drafts/'));
  const dirty = new Set(editing.map((d) => d.path));
  const closed = (key: string) => tree.closed.includes(key);
  // 글 묶음은 처음에 접어 두므로, 펼친 묶음을 적어 둡니다.
  const opened = (key: string) => tree.closed.includes(`open:${key}`);
  const favorites = tree.favorites.flatMap((id): { id: string; page?: Draft; post?: PostIndex }[] => {
    const page = pages.find((d) => d.id === id);
    const post = page ? undefined : posts.find((p) => p.path === id);
    return page || post ? [{ id, page, post }] : [];
  });

  const drop = (to?: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!e.dataTransfer.types.includes('application/x-page')) return;
      e.preventDefault();
      e.stopPropagation();
      setOver(to ?? 'root');
    },
    onDragLeave: () => setOver(''),
    onDrop: (e: DragEvent) => {
      const id = e.dataTransfer.getData('application/x-page');
      setOver('');
      if (!id) return;
      e.preventDefault();
      e.stopPropagation();
      if (id !== to) on.move(id, to);
    },
  });

  const page = (d: Branch<Draft>, depth: number): ReactNode => {
    const open = !closed(d.id);
    const label = titleOf(d);
    return (
      <li key={d.id} data-page={d.id}>
        <div className={clsx(over === d.id && s.over)} draggable onDragStart={(e) => (e.dataTransfer.setData('application/x-page', d.id), on.holdDraft(e, d))} {...drop(d.id)}>
          <Row
            label={label}
            depth={depth}
            on={current.id === d.id}
            onClick={(to) => on.draft(d, to)}
            before={d.children.length ? <Fold open={open} label={label} onClick={() => on.fold(d.id)} /> : <span className={s.rowIcon}><Icon name="page" size={16} /></span>}
            after={
              <span className={clsx(s.tools, menu === d.id && s.open)}>
                <button type="button" aria-label={`${label} 더 보기`} aria-expanded={menu === d.id} onClick={() => setMenu(menu === d.id ? '' : d.id)}><Icon name="dots" size={15} /></button>
                <button type="button" aria-label={`${label} 안에 새 페이지`} title="안에 새 페이지" onClick={() => on.create(undefined, d.id)}><Icon name="plus" size={15} /></button>
              </span>
            }
          />
          {menu === d.id && (
            <>
              <div className={s.scrim} onClick={() => setMenu('')} />
              <Pop className={s.menu} role="menu" onClick={() => setMenu('')}>
                <button type="button" role="menuitem" onClick={() => on.draft(d, 'side')}>옆에 나란히 열기</button>
                <button type="button" role="menuitem" onClick={() => on.favorite(d.id)}>{tree.favorites.includes(d.id) ? '즐겨찾기에서 빼기' : '즐겨찾기'}</button>
                <button type="button" role="menuitem" onClick={() => on.create(undefined, d.id)}>안에 새 페이지</button>
                {tree.parent[d.id] && <button type="button" role="menuitem" onClick={() => on.move(d.id)}>맨 위로 옮기기</button>}
                <button type="button" role="menuitem" className={s.danger} onClick={() => on.remove(d)}>지우기</button>
              </Pop>
            </>
          )}
        </div>
        {d.children.length > 0 && <Unfold open={open}>{() => <ul>{d.children.map((c) => page(c, depth + 1))}</ul>}</Unfold>}
      </li>
    );
  };

  const post = (p: PostIndex, depth: number) => (
    <li key={p.path}>
      <Row
        icon="page"
        label={p.title || p.slug}
        depth={depth}
        on={current.path === p.path}
        fresh={fresh === p.path}
        dot={dirty.has(p.path) || busy === p.path}
        onClick={(to) => on.post(p.path, to)}
        onHold={(e) => on.holdPost(e, p.path)}
        after={
          <span className={s.tools}>
            <button type="button" aria-label={`${p.title} ${tree.favorites.includes(p.path) ? '즐겨찾기에서 빼기' : '즐겨찾기'}`} onClick={() => on.favorite(p.path)}><Icon name="star" size={15} fill={tree.favorites.includes(p.path)} /></button>
          </span>
        }
      />
    </li>
  );

  const group = (key: string, label: string, depth: number, body: () => ReactNode, preset?: Record<string, string>, count?: number) => (
    <li key={key}>
      <Row
        label={label}
        depth={depth}
        onClick={() => on.fold(`open:${key}`)}
        before={<Fold open={opened(key)} label={label} onClick={() => on.fold(`open:${key}`)} />}
        after={
          <>
            {count != null && <span className={s.count}>{count}</span>}
            {preset && (
              <span className={s.tools}>
                <button type="button" aria-label={`${label} 새 글`} title="새 글" onClick={() => on.create(preset)}><Icon name="plus" size={15} /></button>
              </span>
            )}
          </>
        }
      />
      <Unfold open={opened(key)}>{() => <ul>{body()}</ul>}</Unfold>
    </li>
  );

  const section = (key: string, title: string, body: ReactNode, tool?: ReactNode, extra = {}) => (
    <section className={clsx(s.section, over === 'root' && key === 'pages' && s.over)} {...extra}>
      <header>
        <button type="button" className={s.sectionName} aria-expanded={!closed(`s:${key}`)} onClick={() => on.fold(`s:${key}`)}>{title}</button>
        {tool}
      </header>
      <Unfold open={!closed(`s:${key}`)}>{() => body}</Unfold>
    </section>
  );

  return (
    <nav ref={root} className={s.side} aria-label="작업 공간">
      <div className={s.drag}>
        <button type="button" className={s.icon} aria-label="사이드바 숨기기" title="사이드바 숨기기 ⌘\" onClick={on.hide}><Icon name="sidebar" /></button>
      </div>
      <div className={s.top}>
        <Row icon="search" label="찾아서 열기" onClick={on.search} after={<kbd>⌘K</kbd>} />
        <Row icon="home" label="홈" on={current.site === '/'} onClick={(to) => on.site('/', to)} onHold={(e) => on.holdSite(e, '/')} />
        <Row icon="pen" label="글쓰기" on={current.home} onClick={on.write} />
        <Row icon="plus" label="새 페이지" onClick={(to) => on.create(undefined, undefined, to)} after={<kbd>⌘N</kbd>} />
      </div>

      <div className={s.scroll}>
        {favorites.length > 0 && section('fav', '즐겨찾기', (
          <ul>
            {favorites.map(({ id, page: d, post: p }) => (
              <li key={id}>
                <Row icon="star" label={d ? titleOf(d) : p!.title} on={d ? current.id === id : current.path === id} onClick={(to) => (d ? on.draft(d, to) : on.post(id, to))} onHold={(e) => (d ? on.holdDraft(e, d) : on.holdPost(e, id))}
                  after={<span className={s.tools}><button type="button" aria-label="즐겨찾기에서 빼기" onClick={() => on.favorite(id)}><Icon name="star" size={15} fill /></button></span>} />
              </li>
            ))}
          </ul>
        ))}

        {section('pages', '내 페이지', roots.length ? <ul>{roots.map((d) => page(d, 0))}</ul> : <p className={s.empty}>아직 올리지 않은 글을 두는 곳이에요. ⌘N을 누르면 바로 쓸 수 있고, 발행하면 블로그 글의 알맞은 자리로 옮겨 가요.</p>, (
          <span className={s.tools}>
            <button type="button" aria-label="마크다운이나 노션에서 가져오기" title="마크다운이나 노션에서 가져오기" onClick={on.bring}><Icon name="inbox" size={15} /></button>
            <button type="button" aria-label="새 페이지" title="새 페이지" onClick={() => on.create()}><Icon name="plus" size={15} /></button>
          </span>
        ), drop())}

        {editing.length > 0 && section('edit', '고치는 중', (
          <ul>
            {editing.map((d) => <li key={d.id}><Row icon="page" label={titleOf(d)} dot on={current.id === d.id} onClick={(to) => on.draft(d, to)} onHold={(e) => on.holdDraft(e, d)} /></li>)}
          </ul>
        ))}

        {section('blog', '블로그 글', (
          <ul>
            {CATEGORIES.map((c) => {
              const mine = posts.filter((p) => p.category === c);
              const series = places.filter((p) => p.kind === 'series' && mine.some((x) => x.series === p.series));
              const known = new Set(series.map((x) => x.series));
              return group(c, CATEGORY_META[c].label, 0, () => (
                <>
                  {series.map((x) => group(`series:${x.series}`, x.label, 1, () => mine.filter((p) => p.series === x.series).map((p) => post(p, 2)), { series: x.series! }))}
                  {mine.filter((p) => !p.series || !known.has(p.series)).map((p) => post(p, 1))}
                </>
              ), { category: c, ...(c === 'review' ? { reviewKind: 'screen' } : {}) }, mine.length);
            })}
          </ul>
        ), (
          <span className={s.tools}>
            <button type="button" aria-label="글 목록 새로 읽기" title={status.list || '글 목록 새로 읽기'} disabled={status.loading} onClick={on.reload}><Icon name="refresh" size={15} /></button>
          </span>
        ))}

        {repo.length > 0 && section('repo', '저장소 초안', (
          <ul>{repo.map((p) => <li key={p.path}><Row icon="page" label={p.title || p.slug} on={false} dot={busy === p.path} onClick={(to) => on.repo(p.path, to)} onHold={(e) => on.holdRepo(e, p.path)} /></li>)}</ul>
        ))}
      </div>

      <footer className={s.foot}>
        <button
          type="button"
          id="app-update"
          className={clsx(s.release, release && s.ready)}
          style={vars({ '--done': `${update.phase === 'download' ? update.percent : 0}%` })}
          disabled={update.phase === 'check' || update.phase === 'download' || update.phase === 'restart'}
          title="새 버전을 확인하고, 있으면 받아서 바로 설치해요. 쓰던 글은 저장한 뒤 다시 켜요."
          onClick={on.update}
        >
          <Icon name={release || update.phase === 'download' ? 'inbox' : 'refresh'} size={15} />
          <span aria-live="polite">
            {update.phase === 'check' ? '새 버전을 확인하는 중' :
              update.phase === 'download' ? `새 버전을 받는 중 ${update.percent}%` :
              update.phase === 'restart' ? '저장하고 다시 켜는 중' :
              update.phase === 'latest' ? '가장 새로운 버전이에요' :
              release ? `${release.version} 버전으로 업데이트` : '업데이트 확인'}
          </span>
          {update.version && <small>{update.version}</small>}
        </button>
        {update.phase === 'error' && (
          <p className={s.updateError} role="alert">{update.message} <a href={release?.url ?? RELEASES} target="_blank" rel="noopener noreferrer">릴리즈 페이지</a></p>
        )}
        <button type="button" id="desktop-settings" className={s.account} onClick={on.settings} title={`${status.github}\n${status.ai}`}>
          <Icon name="gear" />
          <span>
            <b>설정</b>
            <small className={clsx(!status.ok && s.warn)}>{status.ok ? `GitHub, ${status.name} 연결됨` : status.github !== 'GitHub 연결됨' ? status.github : status.ai}</small>
          </span>
        </button>
        <ThemeToggle />
      </footer>
    </nav>
  );
}
