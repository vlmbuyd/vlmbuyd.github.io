'use client';

/**
 * Mac 앱의 작업 공간. 왼쪽 사이드바에서 내 페이지와 블로그 글을 오가고, 오른쪽에서 탭과 나란히 놓은 칸으로 글을 쓰거나 블로그 화면을 고칩니다.
 * 웹의 글쓰기 화면은 이 파일을 불러오지 않습니다.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import clsx from 'clsx';
import { keyLabel } from '../editor/keys';
import { useOwner } from '@/app/maps/github';
import { CATEGORY_META } from '@/data/site';
import type { Release, SiteState } from '@/lib/desktop';
import { deleteDraft, DRAFTS_CHANGED, listDrafts, type Draft } from '../lib/store';
import { excerptOf, isSaved } from '../lib/drafts';
import { cachedSkill, type Skill } from '../lib/skill';
import { saveAll } from '../lib/quit';
import type { Place } from '../lib/place';
import Settings from '../editor/Settings';
import { aiOf, AIS, josa, nameOfAI, useAI, useAIState } from '../lib/ai';
import { Toast } from '../editor/Motion';
import Sheet from '../editor/Sheet';
import ShortcutHelp from '../editor/ShortcutHelp';
import type { PostIndex, SeriesNext } from '../Writer';
import Sidebar, { SCREENS, titleOf, type UpdateState } from './Sidebar';
import QuickOpen, { type Entry } from './QuickOpen';
import ImportSheet from './ImportSheet';
import { toggleTheme } from '@/scripts/site';
import { watchImages } from '@/scripts/images';
import { sheetOpen } from './sheets';
import SiteView, { pathOf } from './SiteView';
import HomePage, { KINDS } from './HomePage';
import PagePane, { ResumePane } from './PagePane';
import Stage from './Stage';
import TabStrip from './TabStrip';
import { closeOthers, closePane, closeTab, fits, focusPane, nthTab, paneNow, panesOf, pickTab, place, reopen, resize, seek, stepTab, tabNow, travel, type Held, type Spot, type View } from './desk';
import { toOf, useDesk, type To } from './useDesk';
import HomeChat from './HomeChat';
import { closeChat, dropPage, HOME, loadTalks, openChat, toggleChat, useChat, useChatNews } from './chat';
import Icon, { type IconName } from './icons';
import { answerCall } from './outside';
import { takeReceived } from './received';
import { useIndex, type Published } from './useIndex';
import { watchVault } from './vault';
import { EMPTY_TREE, move, publish, readTree, reveal, saveTree, toggleClosed, toggleFavorite, type Tree } from './tree';
import w from '../write.module.css';
import s from './workspace.module.css';

type Props = { posts: PostIndex[]; repoDrafts?: PostIndex[]; seriesNext?: Record<string, SeriesNext>; places?: Place[] };

const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export default function Workspace({ posts, repoDrafts = [], seriesNext = {}, places = [] }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const owner = useOwner();
  const built = useMemo(() => [...posts, ...repoDrafts], [posts, repoDrafts]);
  const index = useIndex(built);
  const work = useDesk(seriesNext);
  const { desk, change, busy, learn } = work;
  const at = paneNow(desk);
  const here = at.view;
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [tree, setTreeState] = useState<Tree>(EMPTY_TREE);
  const [hidden, setHidden] = useState(() => read('desktop:sidebar') === 'hidden');
  const [sheet, setSheet] = useState<'' | 'search' | 'settings' | 'import' | 'help'>('');
  const [seen, setSeen] = useState<SiteState | null>(null);
  const ai = useAI();
  const name = nameOfAI(ai);
  const [linked, checkAI] = useAIState(ai);
  const [skill, setSkill] = useState<Skill | null>(null);
  const [release, setRelease] = useState<Release | null>(null);
  const [update, setUpdate] = useState<UpdateState>({ phase: 'idle', percent: 0, message: '', version: '' });
  const [notice, setNotice] = useState('');
  const [vaultError, setVaultError] = useState('');

  const chat = useChat();
  const news = useChatNews();

  const loaded = useRef(false);
  const treeRef = useRef(tree);
  const setTree = useCallback((next: Tree) => {
    treeRef.current = next;
    setTreeState(next);
    // 읽기 전에 저장하면 있던 나무를 빈 것으로 덮어씁니다.
    if (loaded.current) void saveTree(next);
  }, []);

  /* ── 처음 켤 때 ── */

  // 앱의 틀에는 SiteEffects 가 없습니다. 미리보기의 사진도 블로그처럼 실제 비율로 칸을 맞추게 여기서 켭니다.
  useEffect(watchImages, []);

  useEffect(() => {
    const saved = read('desktop:theme');
    // 예전에 고른 밝은 화면은 남색 화면으로 이어 갑니다.
    if (saved) document.documentElement.dataset.theme = saved === 'dark' ? 'dark' : 'navy';
    const watch = new MutationObserver(() => store('desktop:theme', document.documentElement.dataset.theme ?? 'dark'));
    watch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    void readTree().then((t) => {
      loaded.current = true;
      treeRef.current = t;
      setTreeState(t);
    });
    void cachedSkill().then((k) => k && setSkill(k));
    void loadTalks();
    const stop = watchVault(setVaultError);
    return () => {
      watch.disconnect();
      stop();
    };
  }, []);

  // 사이드바를 접었는지 편집기 막대도 알아야 신호등 단추와 겹치지 않습니다.
  useEffect(() => {
    document.documentElement.dataset.desktop = hidden ? 'wide' : '';
  }, [hidden]);

  // 켜 둔 채로 있어도 새 릴리즈가 올라오면 사이드바에 보입니다.
  useEffect(() => {
    let last = 0;
    const look = () => {
      if (Date.now() - last < 10 * 60_000) return;
      last = Date.now();
      void window.studio.update().then(setRelease).catch(() => {});
    };
    look();
    void window.studio.version().then((version) => setUpdate((u) => ({ ...u, version })));
    const timer = setInterval(look, 30 * 60_000);
    window.addEventListener('focus', look);
    const stop = window.studio.onInstall((percent) => setUpdate((u) => (percent === null ? { ...u, phase: 'idle' } : { ...u, phase: percent < 100 ? 'download' : 'restart', percent })));
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', look);
      stop();
    };
  }, []);
  useEffect(() => {
    if (update.phase !== 'latest') return;
    const t = setTimeout(() => setUpdate((u) => ({ ...u, phase: 'idle' })), 5000);
    return () => clearTimeout(t);
  }, [update.phase]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => void listDrafts().then(setDrafts);
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 120);
    };
    load();
    window.addEventListener(DRAFTS_CHANGED, later);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(DRAFTS_CHANGED, later);
    };
  }, []);

  // 다른 AI 프로그램이 보낸 초안을 받습니다. 켤 때, 앱으로 돌아올 때, 켜 둔 동안에는 잠깐씩 살핍니다.
  useEffect(() => {
    const take = () => void takeReceived().then((titles) => titles.length && setNotice(titles.length > 1 ? `다른 AI가 보낸 초안 ${titles.length}개를 내 페이지에 넣었어요.` : `다른 AI가 보낸 '${titles[0]}' 초안을 내 페이지에 넣었어요.`)).catch(() => {});
    take();
    const timer = setInterval(take, 15_000);
    window.addEventListener('focus', take);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', take);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // 올린 글은 내 페이지에서 나와 블로그 글의 제자리로 들어갑니다. 목록을 다시 받거나 배포를 기다리지 않습니다.
  const [fresh, setFresh] = useState('');
  const { put } = index;
  useEffect(() => {
    const done = (e: Event) => {
      const { id, post, gone, first } = (e as CustomEvent<Published>).detail;
      put(post, gone);
      const moved = publish(treeRef.current, id, post.path);
      if (!first && gone === post.path) return setTree(moved);
      const series = places.find((p) => p.kind === 'series' && p.series === post.series);
      setTree(reveal(moved, post.category, series?.series));
      setFresh(post.path);
      const category = CATEGORY_META[post.category as keyof typeof CATEGORY_META]?.label;
      setNotice(`올린 글을 블로그 글의 '${[category, series?.label].filter(Boolean).join(', ')}' 자리로 옮겼어요.`);
    };
    window.addEventListener('desktop:published', done);
    return () => window.removeEventListener('desktop:published', done);
  }, [places, put, setTree]);
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setFresh(''), 3000);
    return () => clearTimeout(t);
  }, [fresh]);

  // 창을 닫을 때는 탭마다 열어 둔 글을 모두 저장한 뒤에 한 번만 답합니다.
  useEffect(() => window.studio.onClose(saveAll), []);
  useEffect(() => window.studio.site.onState(setSeen), []);
  useEffect(() => learn(drafts), [drafts, learn]);

  const opened = useMemo(() => new Set(panesOf(desk).map(({ view }) => (view.kind === 'page' ? view.draft : ''))), [desk]);
  const kept = useMemo(() => new Set([...Object.values(tree.parent), ...tree.favorites]), [tree]);
  const pages = useMemo(() => drafts.filter((d) => !d.path && (isSaved(d) || opened.has(d.id) || kept.has(d.id))), [drafts, opened, kept]);
  const editing = useMemo(() => drafts.filter((d) => d.path && d.dirty), [drafts]);

  /* ── 하는 일 ── */

  const [slid, setSlid] = useState(false);
  const toggleSide = useCallback(() => setHidden((v) => (store('desktop:sidebar', v ? 'shown' : 'hidden'), !v)), []);
  useEffect(() => {
    if (hidden) setSlid(true);
  }, [hidden]);
  const openSite = (to: string, where?: To) => work.open({ kind: 'site', to, at: Date.now() }, where);
  const openDraft = (d: Draft, where?: To) => work.open({ kind: 'page', draft: d.id, ...(d.path ? { path: d.path } : {}) }, where);
  const goWrite = (where?: To) => work.open({ kind: 'home' }, where);
  const create = async (preset?: Record<string, string> | URLSearchParams, parent?: string, where?: To) => {
    const d = await work.create(preset && new URLSearchParams(preset), where);
    if (parent) setTree(move(treeRef.current, d.id, parent));
  };
  const remove = async (d: Draft) => {
    const inner = Object.values(treeRef.current.parent).includes(d.id);
    if (!confirm(`'${titleOf(d)}' 페이지를 지울까요? 보관함의 마크다운 사본은 휴지통으로 옮겨요.${inner ? ' 안에 있던 페이지는 맨 위로 옮겨져요.' : ''}`)) return;
    await deleteDraft(d.id);
    dropPage(d.id);
    setTree(move({ ...treeRef.current, favorites: treeRef.current.favorites.filter((x) => x !== d.id) }, d.id));
    // 지운 페이지가 열려 있었으면 그 칸을 닫고, 되살릴 탭에도 남기지 않습니다.
    change((x) => {
      const p = seek(x, (v) => v.kind === 'page' && v.draft === d.id);
      return p ? { ...closePane(x, p.id), closed: x.closed } : x;
    });
  };
  const install = async () => {
    if (update.phase === 'check' || update.phase === 'download' || update.phase === 'restart') return;
    setHidden(false);
    setUpdate((u) => ({ ...u, phase: 'check', percent: 0, message: '' }));
    const r = await window.studio.install().catch(() => ({ error: '업데이트를 시작하지 못했어요. 다시 눌러 주세요.' }));
    if ('error' in r) {
      setUpdate((u) => ({ ...u, phase: 'error', message: r.error }));
      return void window.studio.update().then(setRelease).catch(() => {});
    }
    if ('latest' in r) {
      setRelease(null);
      setUpdate((u) => ({ ...u, phase: 'latest' }));
    }
  };

  const command = (name: string, arg = '') => {
    if (name.startsWith('tab-')) {
      // 설정이나 발행 창이 떠 있을 때는 그 뒤의 탭을 건드리지 않습니다.
      if (sheetOpen()) return;
      const what = name.slice(4);
      if (what === 'new') goWrite('tab');
      else if (what === 'reopen') change(reopen);
      else if (what === 'others') change(closeOthers);
      else if (what === 'next' || what === 'back') change((d) => stepTab(d, what === 'next' ? 1 : -1));
      else if (what !== 'close') change((d) => nthTab(d, Number(what)));
      // 빈 탭 하나만 남았을 때는 다른 앱처럼 창을 닫습니다.
      else if (desk.tabs.length === 1 && tabNow(desk).panes.length === 1 && here.kind === 'home') window.close();
      else change((d) => closePane(d, paneNow(d).id));
    } else if (name === 'site-focus') {
      // 블로그 화면은 앱과 다른 창이라, 눌러도 어느 칸을 눌렀는지 알 수 없어 따로 알려 줍니다.
      const p = tabNow(desk).panes.find((x) => x.view.kind === 'site');
      if (p) change((d) => focusPane(d, p.id));
    } else if (name === 'new') void create();
    else if (name === 'home') openSite('/');
    else if (name === 'compose') goWrite();
    else if (name === 'sidebar') toggleSide();
    else if (name === 'theme') toggleTheme();
    else if (name === 'back' || name === 'forward') {
      // 블로그 화면에서는 그 안에서 지나온 길을 먼저 되짚습니다.
      if (sheetOpen()) return;
      if (here.kind === 'site' && seen?.[name]) window.studio.site.go(name);
      else change((d) => travel(d, name === 'back' ? -1 : 1));
    }
    else if (name === 'chat') toggleChat();
    else if (name === 'update') void install();
    else if (name === 'vault') void window.studio.vault.open();
    else if (name === 'search' || name === 'settings' || name === 'import') setSheet(name);
    else if (name === 'help' && here.kind !== 'page') setSheet('help');
    else if (name === 'write') {
      // 블로그 화면에서 '이 글 고치기' 나 '새 글' 을 눌렀습니다.
      const p = new URLSearchParams(arg);
      if (p.get('open')) void work.openPost(p.get('open')!);
      else if (p.get('repo')) void work.openRepo(p.get('repo')!);
      else void create(p);
    } else window.dispatchEvent(new CustomEvent('desktop:command', { detail: name }));
  };
  const commandRef = useRef(command);
  commandRef.current = command;
  useEffect(() => window.studio.onCommand((name, arg) => commandRef.current(name, arg)), []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
      // 글자를 골라 두었으면 ⌘K 는 링크 넣기입니다.
      const el = document.activeElement;
      if (el instanceof HTMLElement && el.isContentEditable && !getSelection()?.isCollapsed) return;
      e.preventDefault();
      setSheet((v) => (v === 'search' ? '' : 'search'));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // 채팅의 이야기 목록에서 그 이야기를 나눈 페이지를 엽니다.
  const openTalk = (key: string) => {
    if (key === HOME) return goWrite();
    if (key.startsWith('content/posts/')) return void work.openPost(key);
    const d = drafts.find((x) => x.id === key);
    if (d) openDraft(d);
    else setNotice('지금은 없는 페이지예요. 이야기는 목록에서 계속 읽을 수 있어요.');
  };
  const openTalkRef = useRef(openTalk);
  openTalkRef.current = openTalk;
  useEffect(() => {
    const open = (e: Event) => openTalkRef.current((e as CustomEvent<string>).detail);
    window.addEventListener('desktop:open-page', open);
    return () => window.removeEventListener('desktop:open-page', open);
  }, []);

  // 다른 AI 프로그램이 MCP로 부탁한 일은 화면을 옮기지 않고 뒤에서 합니다.
  const sitePost = (path: string) => index.items.find((p) => p.slug === /^\/posts\/([^/]+)\/?$/.exec(path)?.[1] && p.path.startsWith('content/posts/'))?.path;
  const hereRef = useRef<() => string | undefined>(() => undefined);
  hereRef.current = () => (here.kind === 'page' ? here.draft : here.kind === 'resume' ? here.path : here.kind === 'site' ? sitePost(pathOf(seen?.url) || here.to) : undefined);
  useEffect(() => window.studio.mcp.onCall((call) => answerCall(call, { here: () => hereRef.current(), tell: setNotice })), []);

  const entries = (): Entry[] => [
    ...pages.concat(editing).sort((a, b) => b.updatedAt - a.updatedAt).map((d): Entry => ({ id: d.id, icon: 'page', title: titleOf(d), hint: d.path ? '고치는 중' : '내 페이지', text: excerptOf(d), run: (to) => openDraft(d, to) })),
    ...KINDS.map((k): Entry => ({ id: `new:${k.label}`, icon: 'plus', title: `새 ${k.label}`, hint: '만들기', run: (to) => void create(k.preset, undefined, to) })),
    { id: 'write', icon: 'pen', title: '글쓰기', hint: '종류를 골라 새로 쓰기', run: goWrite },
    ...index.items.filter((p) => p.path.startsWith('content/posts/')).map((p): Entry => ({ id: p.path, icon: 'page', title: p.title || p.slug, hint: '블로그 글', text: p.slug, run: (to) => void work.openPost(p.path, to) })),
    { id: 'diary:write', icon: 'plus', title: '일기 쓰기', hint: '생각들', run: (to) => openSite('/diary/?write', to) },
    ...SCREENS.map((x): Entry => ({ id: x.to, icon: x.to === '/' ? 'home' : 'globe', title: x.label, hint: '블로그 화면', run: (to) => openSite(x.to, to) })),
    { id: 'chat', icon: 'chat', title: 'AI와 이야기하기', text: AIS.map((x) => x.name).join(' '), run: openChat },
    { id: 'settings', icon: 'gear', title: '설정', run: () => setSheet('settings') },
    { id: 'import', icon: 'inbox', title: '노션이나 마크다운에서 가져오기', run: () => setSheet('import') },
    { id: 'vault', icon: 'folder', title: '보관함 폴더 열기', run: () => void window.studio.vault.open() },
  ];

  const github = owner.status === 'owner' ? 'GitHub 연결됨' : owner.status === 'error' ? 'GitHub 연결을 확인해 주세요.' : owner.status === 'visitor' ? 'GitHub를 연결하면 발행할 수 있어요.' : '연결을 확인하는 중';
  const label = aiOf(ai).name;
  const helper = !linked ? `${label} 연결을 확인하는 중` : linked.ok ? `${label} 연결됨` : `${josa(label, ['을', '를'])} 연결해 주세요.`;
  const ready = owner.status === 'owner' && !!linked?.ok;
  const recent = pages.concat(editing).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6);

  /* ── 탭과 칸 ── */

  const sitePath = pathOf(seen?.url);
  const named = (view: View): { label: string; icon: IconName } => {
    if (view.kind === 'home') return { label: '글쓰기', icon: 'pen' };
    if (view.kind === 'site') {
      const path = sitePath || view.to.split('?')[0];
      const post = /^\/posts\/([^/]+)\/$/.exec(path)?.[1];
      return { label: SCREENS.find((x) => x.to === path)?.label ?? index.items.find((p) => p.slug === post)?.title ?? (seen?.title.split(/ [|:] /)[0] || '블로그'), icon: path === '/' ? 'home' : 'globe' };
    }
    const d = view.kind === 'page' ? drafts.find((x) => x.id === view.draft) : undefined;
    const p = view.path ? index.items.find((x) => x.path === view.path) : undefined;
    return { label: d ? titleOf(d) : p ? p.title || p.slug : '제목 없음', icon: 'page' };
  };

  // 끌고 있는 것과, 놓았을 때 할 일. 사이드바의 블로그 글은 놓은 다음에 GitHub에서 받습니다.
  const [held, setHeld] = useState<{ what: Held; drop: (spot: Spot) => void } | null>(null);
  const hold = (e: DragEvent, what: Held, drop: (spot: Spot) => void) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('application/x-6log', '1');
    // 끌기 시작한 그 순간에 화면을 바꾸면 크롬이 끌기를 멈춥니다.
    setTimeout(() => setHeld({ what, drop }));
  };
  const carry = (what: Held) => (e: DragEvent) => hold(e, what, (spot) => change((d) => place(d, what, spot)));
  const letGo = (spot: Spot) => {
    setHeld(null);
    held?.drop(spot);
  };
  useEffect(() => {
    if (!held) return;
    // 끌던 줄이 다른 자리로 옮겨 다시 그려지면 dragend 가 오지 않아 drop 도 함께 봅니다.
    const end = () => setTimeout(() => setHeld(null));
    window.addEventListener('dragend', end, true);
    window.addEventListener('drop', end, true);
    return () => {
      window.removeEventListener('dragend', end, true);
      window.removeEventListener('drop', end, true);
    };
  }, [held]);

  const onSite = here.kind === 'site';

  return (
    <div ref={root} className={clsx(s.space, hidden && s.wideOpen, slid && s.sliding)}>
      {!hidden && (
        <Sidebar
          pages={pages} editing={editing} index={index.items} places={places} tree={tree} fresh={fresh} busy={busy} release={release}
          current={{ id: here.kind === 'page' ? here.draft : undefined, path: 'path' in here ? here.path : undefined, site: onSite ? sitePath || here.to : undefined, home: here.kind === 'home' }}
          update={update}
          status={{ github, ai: helper, name: label, ok: ready, list: index.message, loading: index.busy }}
          on={{
            hide: toggleSide,
            update: () => void install(),
            write: goWrite,
            search: () => setSheet('search'),
            create: (preset, parent, to) => void create(preset, parent, to),
            draft: openDraft,
            post: (path, to) => void work.openPost(path, to),
            repo: (path, to) => void work.openRepo(path, to),
            site: openSite,
            holdDraft: (e, d) => hold(e, { view: { kind: 'page', draft: d.id, path: d.path } }, (spot) => openDraft(d, spot)),
            holdPost: (e, path) => hold(e, { view: { kind: 'page', draft: '', path } }, (spot) => void work.openPost(path, spot)),
            holdRepo: (e, path) => hold(e, { view: { kind: 'page', draft: '' } }, (spot) => void work.openRepo(path, spot)),
            holdSite: (e, to) => hold(e, { view: { kind: 'site', to } }, (spot) => openSite(to, spot)),
            favorite: (id) => setTree(toggleFavorite(treeRef.current, id)),
            fold: (id) => setTree(toggleClosed(treeRef.current, id)),
            move: (id, to) => setTree(move(treeRef.current, id, to)),
            remove: (d) => void remove(d),
            settings: () => setSheet('settings'),
            reload: () => (index.reload(), checkAI()),
            bring: () => setSheet('import'),
          }}
        />
      )}

      <div className={s.main}>
        <TabStrip
          desk={desk}
          named={named}
          held={held?.what ?? null}
          fits={(spot) => !!held && fits(desk, held.what, spot)}
          onDrop={letGo}
          onHold={(e, tab) => carry({ tab })(e)}
          onPick={(tab, beside) => change((d) => {
            const next = beside ? place(d, { tab }, { pane: paneNow(d).id, side: 'right' }) : d;
            return next === d ? pickTab(d, tab) : next;
          })}
          onClose={(tab) => change((d) => closeTab(d, tab))}
          onNew={() => goWrite('tab')}
          onSide={hidden ? toggleSide : undefined}
        />
        {work.error && <p className={clsx(w.callout, w.bad, s.error)} role="alert">{work.error}</p>}
        {vaultError && <p className={clsx(w.warn)} role="status">{vaultError}</p>}
        <Stage
          desk={desk}
          named={named}
          held={held?.what ?? null}
          root={root}
          onDrop={letGo}
          onHold={(e, pane) => carry({ pane })(e)}
          onFocus={(pane) => change((d) => focusPane(d, pane))}
          onClose={(pane) => change((d) => closePane(d, pane))}
          onResize={(left, share) => change((d) => resize(d, left, share))}
        >
          {({ id, view }, shown, active) => {
            const inside = { pane: id };
            if (view.kind === 'site') return <SiteView path={view} shown={shown} active={active} covered={!!sheet || !!held || (chat.open && active)} onBack={closeChat} />;
            if (view.kind === 'page') return <PagePane key={view.draft} id={view.draft} places={places} posts={posts} active={active} onOpen={(d) => openDraft(d, inside)} onHome={() => goWrite(inside)} onGone={() => (view.path ? void work.openPost(view.path, inside, true) : goWrite(inside))} />;
            if (view.kind === 'resume') return <ResumePane key={view.path} path={view.path} busy={!!busy} onOpen={(d) => openDraft(d, inside)} onFresh={() => void work.openPost(view.path, inside, true)} />;
            return (
              <HomePage
                recent={recent}
                owner={owner}
                ready={ready || !linked}
                ai={linked && !linked.ok ? { label, how: `${josa(label, ['을', '를'])} 연결하거나 다른 AI를 고르면 글을 함께 다듬을 수 있어요.` } : null}
                onCreate={(e, preset) => void create(preset, undefined, toOf(e) ?? inside)}
                onDraft={(e, d) => openDraft(d, toOf(e) ?? inside)}
                onSite={(e, to) => openSite(to, toOf(e) ?? inside)}
                onImport={() => setSheet('import')}
                onSettings={() => setSheet('settings')}
              />
            );
          }}
        </Stage>
      </div>

      {!chat.open && (
        <button type="button" id="open-chat" className={clsx(s.chatOpen, onSite && s.onSite)} data-news={news || undefined} aria-label={`${josa(name, ['과', '와'])} 이야기하기${news === 'fresh' ? ', 새 답이 왔어요' : news ? ', 답을 쓰고 있어요' : ''}`} title={`${josa(name, ['과', '와'])} 이야기하기 ${keyLabel('⌘⇧J')}`} onClick={openChat}><Icon name="chat" size={20} /></button>
      )}
      {chat.open && here.kind !== 'page' && (
        <HomeChat
          skill={skill}
          site={onSite}
          drafts={pages.concat(editing)}
          posts={index.items}
          onCreate={async (page) => (await work.create(undefined, undefined, page)).id}
        />
      )}
      {sheet === 'search' && <QuickOpen entries={entries()} onClose={() => setSheet('')} />}
      {sheet === 'settings' && <Settings skill={skill} setSkill={setSkill} onClose={() => (setSheet(''), index.reload())} />}
      {sheet === 'help' && <Sheet title="단축키와 쓰는 법" onClose={() => setSheet('')}><ShortcutHelp /></Sheet>}
      {sheet === 'import' && (
        <ImportSheet
          onClose={() => setSheet('')}
          onDone={async (parents) => {
            const t = treeRef.current;
            setTree({ ...t, parent: { ...t.parent, ...parents } });
          }}
        />
      )}
      {notice && <Toast>{notice}</Toast>}
    </div>
  );
}
