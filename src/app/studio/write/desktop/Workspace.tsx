'use client';

/**
 * Mac 앱의 작업 공간. 왼쪽 사이드바에서 내 페이지와 블로그 글을 오가고, 오른쪽에서 글을 쓰거나 블로그 화면을 고칩니다.
 * 웹의 글쓰기 화면은 이 파일을 불러오지 않습니다.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { keyLabel } from '../editor/keys';
import { useOwner } from '@/app/maps/github';
import Doodle from '@/components/Doodle';
import type { Release } from '@/lib/desktop';
import { deleteDraft, DRAFTS_CHANGED, listDrafts, type Draft } from '../lib/store';
import { excerptOf, isSaved } from '../lib/drafts';
import { cachedSkill, type Skill } from '../lib/skill';
import type { Place } from '../lib/place';
import Settings from '../editor/Settings';
import { aiOf, AIS, josa, nameOfAI, useAI, useAIState } from '../lib/ai';
import { Toast } from '../editor/Motion';
import Sheet from '../editor/Sheet';
import ShortcutHelp from '../editor/ShortcutHelp';
import type { PostIndex } from '../Writer';
import Sidebar, { SCREENS, titleOf, type UpdateState } from './Sidebar';
import QuickOpen, { type Entry } from './QuickOpen';
import ImportSheet from './ImportSheet';
import SiteView from './SiteView';
import HomeChat from './HomeChat';
import { closeChat, dropPage, HOME, loadTalks, openChat, toggleChat, useChat, useChatNews } from './chat';
import Icon from './icons';
import { takeReceived } from './received';
import { useIndex } from './useIndex';
import { watchVault } from './vault';
import { EMPTY_TREE, move, readTree, saveTree, toggleClosed, toggleFavorite, type Tree } from './tree';
import w from '../write.module.css';
import s from './workspace.module.css';

/** 글 종류마다 화면의 틀이 달라서, 처음부터 그 틀로 열어 줍니다. */
const KINDS: { label: string; hint: string; motif: string; preset?: Record<string, string> }[] = [
  { label: '빈 페이지', hint: '자리는 나중에 정해요', motif: 'pencil' },
  { label: '개발 글', hint: '문제와 해결, 코드', motif: 'braces', preset: { category: 'article' } },
  { label: '회고', hint: '사진과 그날의 이야기', motif: 'mug', preset: { category: 'journal' } },
  { label: '학습 노트', hint: '핵심 정리와 질문', motif: 'openbook', preset: { category: 'study' } },
  { label: '감상평', hint: '영화, 애니, 드라마', motif: 'ticket', preset: { category: 'review', reviewKind: 'screen' } },
  { label: '서평', hint: '책과 밑줄 그은 문장', motif: 'books', preset: { category: 'review', reviewKind: 'book' } },
];

/** 글 편집기가 아니라 블로그 화면에서 고치는 것들. 어디서 어떻게 쓰는지 한 줄로 알려 줍니다. */
const ELSEWHERE: { label: string; how: string; to: string; button: string }[] = [
  { label: '일기', how: '생각들 화면에서 날짜를 고르고 바로 써요. 제목은 비워 두어도 돼요.', to: '/diary/?write', button: '일기 쓰기' },
  { label: '서재의 책', how: '서재에서 책을 열고, 오른쪽 아래 연필에서 이 페이지 고치기를 눌러요. 새 책은 저장소의 content/books 에 파일로 더해요.', to: '/shelf/', button: '서재 열기' },
  { label: '프로젝트', how: '프로젝트를 열고, 오른쪽 아래 연필에서 이 페이지 고치기를 눌러요. 새 프로젝트는 저장소의 content/projects 에 파일로 더해요.', to: '/projects/', button: '프로젝트 열기' },
];

type Props = {
  built: PostIndex[];
  places: Place[];
  current: Draft | null;
  busy: string;
  error: string;
  onDraft: (d: Draft) => void;
  onPost: (path: string) => void;
  onRepo: (path: string) => void;
  onNew: (preset?: URLSearchParams, page?: { title: string; body: string }) => Promise<Draft>;
  onHome: () => void;
  children: ReactNode;
};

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
const ago = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Workspace({ built, places, current, busy, error, onDraft, onPost, onRepo, onNew, onHome, children }: Props) {
  const owner = useOwner();
  const index = useIndex(built);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [tree, setTreeState] = useState<Tree>(EMPTY_TREE);
  const [hidden, setHidden] = useState(() => read('desktop:sidebar') === 'hidden');
  const [sheet, setSheet] = useState<'' | 'search' | 'settings' | 'import' | 'help'>('');
  const [site, setSite] = useState<{ to: string; at: number } | null>(null);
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

  const kept = useMemo(() => new Set([...Object.values(tree.parent), ...tree.favorites]), [tree]);
  const pages = useMemo(() => drafts.filter((d) => !d.path && (isSaved(d) || d.id === current?.id || kept.has(d.id))), [drafts, current?.id, kept]);
  const editing = useMemo(() => drafts.filter((d) => d.path && d.dirty), [drafts]);

  /* ── 하는 일 ── */

  const [slid, setSlid] = useState(false);
  const toggleSide = useCallback(() => setHidden((v) => (store('desktop:sidebar', v ? 'shown' : 'hidden'), !v)), []);
  useEffect(() => {
    if (hidden) setSlid(true);
  }, [hidden]);
  const openSite = useCallback((to: string) => {
    onHome();
    setSite({ to, at: Date.now() });
  }, [onHome]);
  const go = <T,>(run: (v: T) => void) => (v: T) => {
    setSite(null);
    run(v);
  };
  const create = async (preset?: Record<string, string> | URLSearchParams, parent?: string) => {
    setSite(null);
    const d = await onNew(preset && new URLSearchParams(preset));
    if (parent) setTree(move(treeRef.current, d.id, parent));
  };
  const remove = async (d: Draft) => {
    const inner = Object.values(treeRef.current.parent).includes(d.id);
    if (!confirm(`'${titleOf(d)}' 페이지를 지울까요? 보관함의 마크다운 사본은 휴지통으로 옮겨요.${inner ? ' 안에 있던 페이지는 맨 위로 옮겨져요.' : ''}`)) return;
    await deleteDraft(d.id);
    dropPage(d.id);
    setTree(move({ ...treeRef.current, favorites: treeRef.current.favorites.filter((x) => x !== d.id) }, d.id));
    if (current?.id === d.id) onHome();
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
    if (name === 'new') void create();
    else if (name === 'home') go(onHome)(undefined);
    else if (name === 'sidebar') toggleSide();
    else if (name === 'chat') toggleChat();
    else if (name === 'update') void install();
    else if (name === 'vault') void window.studio.vault.open();
    else if (name === 'search' || name === 'settings' || name === 'import') setSheet(name);
    else if (name === 'help' && !current) setSheet('help');
    else if (name === 'write') {
      // 블로그 화면에서 '이 글 고치기' 나 '새 글' 을 눌렀습니다.
      const p = new URLSearchParams(arg);
      if (p.get('open')) go(onPost)(p.get('open')!);
      else if (p.get('repo')) go(onRepo)(p.get('repo')!);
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
    if (key === HOME) return go(onHome)(undefined);
    if (key.startsWith('content/posts/')) return go(onPost)(key);
    const d = drafts.find((x) => x.id === key);
    if (d) go(onDraft)(d);
    else setNotice('지금은 없는 페이지예요. 이야기는 목록에서 계속 읽을 수 있어요.');
  };
  const openTalkRef = useRef(openTalk);
  openTalkRef.current = openTalk;
  useEffect(() => {
    const open = (e: Event) => openTalkRef.current((e as CustomEvent<string>).detail);
    window.addEventListener('desktop:open-page', open);
    return () => window.removeEventListener('desktop:open-page', open);
  }, []);

  const entries = (): Entry[] => [
    ...pages.concat(editing).sort((a, b) => b.updatedAt - a.updatedAt).map((d): Entry => ({ id: d.id, icon: 'page', title: titleOf(d), hint: d.path ? '고치는 중' : '내 페이지', text: excerptOf(d), run: () => go(onDraft)(d) })),
    ...KINDS.map((k): Entry => ({ id: `new:${k.label}`, icon: 'plus', title: `새 ${k.label}`, hint: '만들기', run: () => void create(k.preset) })),
    ...index.items.filter((p) => p.path.startsWith('content/posts/')).map((p): Entry => ({ id: p.path, icon: 'page', title: p.title || p.slug, hint: '블로그 글', text: p.slug, run: () => go(onPost)(p.path) })),
    { id: 'diary:write', icon: 'plus', title: '일기 쓰기', hint: '생각들', run: () => openSite('/diary/?write') },
    ...SCREENS.map((x): Entry => ({ id: x.to, icon: 'globe', title: x.label, hint: '블로그 화면', run: () => openSite(x.to) })),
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
  const home = !children && !site;

  return (
    <div className={clsx(s.space, hidden && s.wideOpen, slid && s.sliding)}>
      {hidden ? (
        <button type="button" className={clsx(s.icon, s.show)} aria-label="사이드바 보이기" title="사이드바 보이기 ⌘\" onClick={toggleSide}><Icon name="sidebar" /></button>
      ) : (
        <Sidebar
          pages={pages} editing={editing} index={index.items} places={places} tree={tree} busy={busy} release={release}
          current={{ id: current?.id, path: current?.path, site: site?.to, home }}
          update={update}
          status={{ github, ai: helper, name: label, ok: ready, list: index.message, loading: index.busy }}
          on={{
            hide: toggleSide,
            update: () => void install(),
            home: () => go(onHome)(undefined),
            search: () => setSheet('search'),
            create: (preset, parent) => void create(preset, parent),
            draft: (d) => d.id !== current?.id && go(onDraft)(d),
            post: (path) => path !== current?.path && go(onPost)(path),
            repo: go(onRepo),
            site: openSite,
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
        {error && <p className={clsx(w.callout, w.bad, s.error)} role="alert">{error}</p>}
        {vaultError && <p className={clsx(w.warn)} role="status">{vaultError}</p>}
        {site ? (
          <SiteView path={site} covered={!!sheet || chat.open} onBack={closeChat} />
        ) : children ?? (
          <div className={s.homePage}>
            <div className={s.homeDrag} />
            <h1>무엇을 쓸까요</h1>
            <ul className={s.kinds}>
              {KINDS.map((k) => (
                <li key={k.label}>
                  <button type="button" onClick={() => void create(k.preset)}>
                    <Doodle name={k.motif} ink="currentColor" paper="var(--paper-raised)" tint="var(--line-strong)" className={s.kindArt} />
                    <b>{k.label}</b>
                    <small>{k.hint}</small>
                  </button>
                </li>
              ))}
            </ul>
            <section>
              <h2>이어 쓰기</h2>
              {recent.length ? (
                <ul className={s.recent}>
                  {recent.map((d) => (
                    <li key={d.id}>
                      <button type="button" onClick={() => go(onDraft)(d)}>
                        <b>{titleOf(d)}</b>
                        <span>{excerptOf(d).slice(0, 90) || '아직 본문이 없어요.'}</span>
                        <small>{d.path ? '올라간 글을 고치는 중, ' : ''}{ago(d.updatedAt)}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={s.blank}>쓰던 페이지가 없어요. 노션에 있던 글은 <button type="button" className={w.linkBtn} onClick={() => setSheet('import')}>가져오기</button>로 옮길 수 있어요.</p>
              )}
            </section>
            <section>
              <h2>글 말고 다른 것</h2>
              <ul className={s.links} id="elsewhere">
                {ELSEWHERE.map((x) => (
                  <li key={x.label}><b>{x.label}</b><span>{x.how}</span><button type="button" className={w.ghost} onClick={() => openSite(x.to)}>{x.button}</button></li>
                ))}
              </ul>
              {owner.status !== 'owner' && owner.status !== 'checking' && owner.status !== 'unknown' && <p className={s.blank}>GitHub를 연결해야 블로그 화면에 연필 단추가 나와요.</p>}
            </section>
            {!ready && owner.status !== 'checking' && owner.status !== 'unknown' && linked && (
              <section>
                <h2>연결하기</h2>
                <ul className={s.links}>
                  {owner.status !== 'owner' && <li><b>GitHub</b><span>{owner.status === 'error' ? owner.message : '토큰을 연결하면 글과 고친 내용을 앱에서 바로 올릴 수 있어요.'}</span><button type="button" className={w.ghost} onClick={() => setSheet('settings')}>연결하기</button></li>}
                  {!linked.ok && <li><b>{label}</b><span>{josa(label, ['을', '를'])} 연결하거나 다른 AI를 고르면 글을 함께 다듬을 수 있어요.</span><button type="button" className={w.ghost} onClick={() => setSheet('settings')}>연결하기</button></li>}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>

      {!chat.open && (
        <button type="button" id="open-chat" className={clsx(s.chatOpen, site && s.onSite)} data-news={news || undefined} aria-label={`${josa(name, ['과', '와'])} 이야기하기${news === 'fresh' ? ', 새 답이 왔어요' : news ? ', 답을 쓰고 있어요' : ''}`} title={`${josa(name, ['과', '와'])} 이야기하기 ${keyLabel('⌘⇧J')}`} onClick={openChat}><Icon name="chat" size={20} /></button>
      )}
      {chat.open && !current && (
        <HomeChat
          skill={skill}
          site={!!site}
          drafts={pages.concat(editing)}
          posts={index.items}
          onCreate={async (page) => {
            setSite(null);
            return (await onNew(undefined, page)).id;
          }}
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
