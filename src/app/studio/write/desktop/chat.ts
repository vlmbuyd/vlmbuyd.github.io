/**
 * 채팅창의 상태 (앱 전용). 글, 홈, 블로그 화면을 오가거나 창을 닫아도 이야기와 진행 중인 요청은 여기서 이어집니다.
 * 이야기는 페이지마다 따로 있고, 홈과 블로그 화면은 자유로운 이야기 하나를 함께 씁니다.
 */
import { sheetOpen } from './sheets';
import { useSyncExternalStore } from 'react';
import { AIError, currentAI, type AIId, type AITrouble } from '@/lib/desktop';
import type { Work } from '../lib/doWork';
import { assist, type AssistInput, type AssistReply, type Turn } from '../lib/assist';
import { partialReply } from '../lib/partial';
import { eraseThread, readThreads, writeThread } from './talks';

export type MetaPatch = { title?: string; description?: string; tags?: string[] };
export type AssistTurn = {
  id: number;
  /** 답을 맡은 AI */
  ai?: AIId;
  ask: string;
  picked?: string;
  /** 부탁할 때 쓰던 일기. 답과 견주어 보여 줍니다. */
  diary?: string;
  /** 답이 오는 동안 먼저 읽을 수 있는 말 */
  partial?: { reply: string; insert: string };
  /** 지금 하고 있는 일 (그림 보기, 가리기) */
  step?: string;
  /** 부탁받아 한 일. 바꾸기 전과 뒤를 함께 두어 언제든 되돌립니다. */
  work?: Work;
  reply?: AssistReply;
  error?: { code: AITrouble; message: string };
  used?: { insert?: boolean; edits?: boolean; work?: boolean; meta?: MetaPatch };
  /** 바꾸기 전의 제목, 설명, 태그. 되돌릴 때 씁니다. */
  was?: MetaPatch;
};
export type Thread = {
  key: string;
  title: string;
  updatedAt: number;
  turns: AssistTurn[];
  /** 새로 이야기하기로 넘긴 지난 이야기면, 원래 이야기하던 자리 */
  of?: string;
  /** 창을 닫았거나 다른 화면에 있을 때 온 답 */
  fresh?: boolean;
};
type Field = { ask: string; off: string[]; pin: string };
export type Input = Omit<AssistInput, 'history' | 'ask' | 'picked'>;

/** 열어 둔 페이지가 없을 때 쓰는 이야기 자리 */
export const HOME = 'home';
const MOST_THREADS = 40;
const MOST_TURNS = 40;

const NONE: AssistTurn[] = [];
const EMPTY: Field = { ask: '', off: [], pin: '' };
let shown = { open: false, focus: 0, top: false };
let focused = 0;
let openedAt = 0;
/** 지금 화면에 보이는 이야기 */
let seen = '';
let list: Thread[] = [];
const threads = new Map<string, Thread>();
const fields = new Map<string, Field>();
const running = new Map<number, AbortController>();
const editors = new Map<string, (turn: AssistTurn) => AssistTurn['used'] | void>();
const watchers = new Set<() => void>();
const tell = () => {
  list = [...threads.values()].filter((t) => t.turns.length).sort((a, b) => b.updatedAt - a.updatedAt);
  watchers.forEach((run) => run());
};
const watch = (run: () => void) => {
  watchers.add(run);
  return () => void watchers.delete(run);
};

/* ── 보관 ── */

const waiting = new Map<string, ReturnType<typeof setTimeout>>();
const kept = typeof indexedDB !== 'undefined';
function keep(key: string) {
  if (!kept) return;
  clearTimeout(waiting.get(key));
  waiting.set(key, setTimeout(() => {
    waiting.delete(key);
    const t = threads.get(key);
    const save = t?.turns.length ? writeThread({ ...t, turns: t.turns.map(({ partial: _, step: __, ...turn }) => turn) }) : eraseThread(key);
    void save.catch(() => {});
  }, 200));
}
function erase(key: string) {
  threads.delete(key);
  keep(key);
}

let loaded = false;
/** 앱을 켤 때 한 번 읽습니다. 답을 기다리다 꺼진 부탁은 다시 보낼 수 있게 남깁니다. */
export async function loadTalks() {
  if (loaded || !kept) return;
  loaded = true;
  const saved = await readThreads().catch(() => []);
  for (const t of saved.sort((a, b) => b.updatedAt - a.updatedAt)) {
    if (threads.has(t.key)) continue;
    if (threads.size >= MOST_THREADS) {
      erase(t.key);
      continue;
    }
    threads.set(t.key, { ...t, turns: t.turns.map((x) => (x.reply || x.error ? x : { ...x, error: { code: 'other', message: '앱이 꺼져서 답을 받지 못했어요.' } })) });
  }
  tell();
}

function put(key: string, turns: AssistTurn[], patch: Partial<Thread> = {}) {
  const old = threads.get(key);
  threads.set(key, { key, title: '', ...old, updatedAt: Date.now(), ...patch, turns: turns.slice(-MOST_TURNS) });
  keep(key);
  tell();
}
/** 이야기가 다른 자리로 옮겨 갔어도 그 부탁을 찾아 고칩니다. */
function change(id: number, patch: Partial<AssistTurn>) {
  for (const t of threads.values()) {
    if (!t.turns.some((x) => x.id === id)) continue;
    const turns = t.turns.map((x) => (x.id === id ? { ...x, ...patch } : x));
    // 오는 중인 말은 저장하지 않고 화면에만 보입니다.
    threads.set(t.key, { ...t, turns });
    if (Object.keys(patch).some((k) => k !== 'partial' && k !== 'step')) keep(t.key);
    tell();
    return threads.get(t.key);
  }
}

/* ── 창 ── */

/** focus 는 창을 부를 때마다 올라서, 이미 떠 있어도 입력 칸으로 커서를 옮깁니다. */
export const useChat = () => useSyncExternalStore(watch, () => shown, () => shown);
/** 창을 막 열었는지. 화면을 옮기며 다시 그릴 때는 움직임 없이 그 자리에 둡니다. */
export const justOpened = () => performance.now() - openedAt < 300;
export const chatClosed = () => !shown.open;
export const openChat = () => {
  if (!shown.open) openedAt = performance.now();
  // 검색이나 설정 창이 떠 있을 때 부르면 그 위에 보입니다.
  shown = { open: true, focus: shown.focus + 1, top: sheetOpen() };
  tell();
};
export const closeChat = () => {
  if (!shown.open) return;
  shown = { ...shown, open: false };
  tell();
};
/** 다른 곳에 커서가 있으면 창으로 옮기고, 이미 창에서 쓰고 있으면 닫습니다. */
export const toggleChat = () => (shown.open && document.activeElement?.closest('[data-chat]') ? closeChat() : openChat());
/** 창을 부른 뒤 처음 한 번만 참입니다. 화면을 옮기며 창이 다시 그려질 때 쓰던 커서를 뺏지 않습니다. */
export function wantsFocus() {
  if (focused === shown.focus) return false;
  focused = shown.focus;
  return true;
}

let state: '' | 'busy' | 'fresh' = '';
/** 창을 닫아 둔 동안의 소식: 답을 기다리는 중이거나, 새 답이 왔거나 */
export const useChatNews = () => useSyncExternalStore(watch, () => (state = list.some((t) => t.fresh) ? 'fresh' : running.size ? 'busy' : ''), () => state);

/* ── 이야기 ── */

export const useThreads = () => useSyncExternalStore(watch, () => list, () => list);
export const threadOf = (key: string) => threads.get(key);

/** 홈에서 나눈 이야기를 거기서 만든 페이지로, 새 글의 이야기를 올라간 글로 옮깁니다. */
export function moveTalk(from: string, to: string) {
  const t = threads.get(from);
  if (from === to || !t) return;
  threads.delete(from);
  keep(from);
  if (fields.has(from)) fields.set(to, fields.get(from)!);
  fields.delete(from);
  for (const old of [...threads.values()]) if (old.of === from && from !== HOME) put(old.key, old.turns, { of: to, updatedAt: old.updatedAt });
  put(to, t.turns, { title: from === HOME ? '' : t.title, fresh: t.fresh });
}
export function dropTalk(key: string) {
  for (const t of threads.get(key)?.turns ?? []) running.get(t.id)?.abort();
  erase(key);
  tell();
}
/** 페이지를 지우면 거기서 나눈 이야기도 함께 지웁니다. */
export function dropPage(key: string) {
  for (const t of [...threads.values()]) if (t.key === key || t.of === key) dropTalk(t.key);
}
function shelve(key: string) {
  const t = threads.get(key);
  if (!t?.turns.length) return;
  erase(key);
  const old = `old:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  threads.set(old, { ...t, key: old, of: key, fresh: false });
  keep(old);
  // 오래된 이야기부터 덜어 냅니다.
  for (const x of list.slice(MOST_THREADS)) erase(x.key);
}
/** 지난 이야기를 원래 자리로 다시 꺼냅니다. */
export function resumeTalk(key: string) {
  const t = threads.get(key);
  if (!t?.of) return;
  const to = t.of;
  erase(key);
  shelve(to);
  put(to, t.turns, { title: t.title, of: undefined, updatedAt: t.updatedAt });
}

const setField = (key: string, patch: Partial<Field>) => {
  fields.set(key, { ...(fields.get(key) ?? EMPTY), ...patch });
  tell();
};
/** 고른 글을 붙여 둔 채 창을 엽니다. */
export function askAbout(key: string, text: string) {
  setField(key, { pin: text });
  openChat();
}

/** 이 이야기의 글이 편집기에 열려 있는 동안, 고칠 곳이 오면 본문에 바로 표시하고 한 일은 글에 넣습니다. 넣은 것을 돌려줍니다. */
export function onEdits(key: string, show: (turn: AssistTurn) => AssistTurn['used'] | void) {
  editors.set(key, show);
  return () => {
    if (editors.get(key) === show) editors.delete(key);
  };
}
/** 지금 어느 이야기를 보고 있는지. 보고 있으면 새 답 표시를 지웁니다. */
export function lookAt(key: string) {
  seen = key;
  const t = threads.get(key);
  if (t?.fresh) put(key, t.turns, { fresh: false, updatedAt: t.updatedAt });
  return () => {
    if (seen === key) seen = '';
  };
}

/** 한 일을 짧게. 이야기에도 보이고, 이어서 부탁할 때 AI에게도 알려 줍니다. */
export const workText = (w: Work) => [w.changed ? `글 ${w.changed}곳을 고침` : '', w.pictures.length ? `그림 ${w.pictures.length}장을 고침` : '', w.thumb ? '썸네일을 그림' : ''].filter(Boolean).join(', ') || '바뀐 곳 없음';

const said = (t: AssistTurn): Turn[] => [
  { role: 'me', text: t.picked ? `(고른 글: ${t.picked.slice(0, 400)}) ${t.ask}` : t.ask },
  ...(t.reply ? [{ role: 'ai' as const, text: [t.reply.reply, t.reply.insert && `(써 준 글)\n${t.reply.insert.slice(0, 3000)}`, t.reply.edits.length ? `(고칠 곳 ${t.reply.edits.length}개를 제안했다)` : '', t.work && `(${t.used?.work ? '글에 넣었다' : '했지만 글쓴이가 글에 넣지 않았다'}: ${workText(t.work)})`].filter(Boolean).join('\n') }] : []),
];

export type Ask = { text: string; picked?: string; title: string; input: () => Promise<Input>; /** 그림을 보고 답하겠다고 하면 그 그림을 붙입니다. */ look?: (ids: string[], input: Input, signal: AbortSignal) => Promise<Partial<Input>>; /** 답에 적힌 일을 합니다. */ work?: (reply: AssistReply, input: Input, signal: AbortSignal, step: (text: string) => void) => Promise<Work | undefined>; diary?: string; /** 이 부탁의 답을 다시 받습니다. */ again?: number };

export async function ask(key: string, a: Ask) {
  const all = threads.get(key)?.turns ?? NONE;
  if (all.some((t) => running.has(t.id))) return;
  const at = a.again ? all.findIndex((t) => t.id === a.again) : -1;
  const before = at < 0 ? all : all.slice(0, at);
  const id = Math.max(Date.now(), (all.at(-1)?.id ?? 0) + 1);
  const ctl = new AbortController();
  running.set(id, ctl);
  put(key, [...before, { id, ai: currentAI().id, ask: a.text, picked: a.picked, diary: a.diary }], { title: a.title });
  try {
    const step = (text?: string) => void change(id, { step: text });
    let input = await a.input();
    if (input.pictures?.length && input.seen === undefined && input.wants?.length && a.look) {
      step('그림을 보고 있어요');
      input = { ...input, ...(await a.look(input.wants, input, ctl.signal)) };
    }
    const send = () => {
      step();
      return assist({ ...input, picked: a.picked, history: before.filter((t) => t.reply).flatMap(said), ask: a.text }, ctl.signal, (text) => change(id, { partial: partialReply(text) }));
    };
    let { look, ...reply } = await send();
    if (look?.length && !input.seen && a.look) {
      step('그림을 보고 있어요');
      input = { ...input, ...(await a.look(look, input, ctl.signal)) };
      ({ look, ...reply } = await send());
    }
    ctl.signal.throwIfAborted();
    if (reply.reply) change(id, { partial: { reply: reply.reply, insert: '' } });
    const work = await a.work?.(reply, input, ctl.signal, step);
    ctl.signal.throwIfAborted();
    const t = change(id, { reply, work, partial: undefined, step: undefined });
    const show = t && (reply.edits.length || work || reply.open) ? editors.get(t.key) : undefined;
    if (show) {
      const done = show(t!.turns.find((x) => x.id === id)!);
      change(id, { used: { ...(reply.edits.length ? { edits: true } : {}), ...done } });
    }
  } catch (e) {
    const error = ctl.signal.aborted ? { code: 'stop' as const, message: '멈췄어요.' } : { code: e instanceof AIError ? e.code : ('other' as const), message: e instanceof Error ? e.message : String(e) };
    change(id, { error, partial: undefined, step: undefined });
  } finally {
    running.delete(id);
    const t = [...threads.values()].find((x) => x.turns.some((y) => y.id === id));
    if (t && !ctl.signal.aborted && !(shown.open && seen === t.key)) put(t.key, t.turns, { fresh: true });
    else tell();
  }
}

export function useTalk(key: string) {
  const turns = useSyncExternalStore(watch, () => threads.get(key)?.turns ?? NONE, () => NONE);
  const field = useSyncExternalStore(watch, () => fields.get(key) ?? EMPTY, () => EMPTY);
  return {
    key,
    turns,
    field,
    busy: turns.some((t) => running.has(t.id)),
    set: (patch: Partial<Field>) => setField(key, patch),
    ask: (a: Ask) => ask(key, a),
    stop: () => turns.forEach((t) => running.get(t.id)?.abort()),
    clear: () => {
      shelve(key);
      tell();
    },
    /** 답을 어떻게 썼는지 적어 둡니다. 잇달아 눌러도 앞의 것이 지워지지 않게 지금 값에 더합니다. */
    mark: (t: AssistTurn, used: AssistTurn['used'], was?: MetaPatch) => {
      const now = [...threads.values()].flatMap((x) => x.turns).find((x) => x.id === t.id);
      if (now) change(t.id, { used: { ...now.used, ...used, meta: { ...now.used?.meta, ...used?.meta } }, was: { ...now.was, ...was } });
    },
  };
}
export type Talk = ReturnType<typeof useTalk>;
