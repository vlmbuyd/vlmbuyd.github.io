/**
 * Claude 채팅창의 상태 (앱 전용). 글, 홈, 블로그 화면을 오가도 창은 그대로 떠 있고, 이야기는 페이지마다 따로 이어집니다.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { assist, type AssistInput, type AssistReply, type Turn } from '../lib/assist';

export type AssistTurn = { id: number; ask: string; picked?: string; reply?: AssistReply; error?: string; used?: { insert?: boolean; meta?: boolean } };

/** 열어 둔 페이지가 없을 때 쓰는 이야기 자리 */
export const HOME = 'home';

const NONE: AssistTurn[] = [];
let shown = { open: false, focus: 0 };
const talks = new Map<string, AssistTurn[]>();
const watchers = new Set<() => void>();
const tell = () => watchers.forEach((run) => run());
const watch = (run: () => void) => {
  watchers.add(run);
  return () => void watchers.delete(run);
};
const setTurns = (key: string, change: (all: AssistTurn[]) => AssistTurn[]) => {
  talks.set(key, change(talks.get(key) ?? NONE));
  tell();
};

/** focus 는 창을 부를 때마다 올라서, 이미 떠 있어도 입력 칸으로 커서를 옮깁니다. */
export const useChat = () => useSyncExternalStore(watch, () => shown, () => shown);
export const openChat = () => {
  shown = { open: true, focus: shown.focus + 1 };
  tell();
};
export const closeChat = () => {
  if (!shown.open) return;
  shown = { ...shown, open: false };
  tell();
};
/** 다른 곳에 커서가 있으면 창으로 옮기고, 이미 창에서 쓰고 있으면 닫습니다. */
export const toggleChat = () => (shown.open && document.activeElement?.closest('[data-chat]') ? closeChat() : openChat());

/** 홈에서 나눈 이야기를 거기서 만든 페이지로 옮깁니다. */
export const moveTalk = (from: string, to: string) => {
  talks.set(to, talks.get(from) ?? NONE);
  talks.delete(from);
  tell();
};

export function useTalk(key: string) {
  const turns = useSyncExternalStore(watch, () => talks.get(key) ?? NONE, () => NONE);
  const [busy, setBusy] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), [key]);
  const change = (id: number, patch: Partial<AssistTurn>) => setTurns(key, (all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  return {
    turns,
    busy,
    async ask(text: string, input: () => Promise<Omit<AssistInput, 'history' | 'ask'>>, picked?: string, onReply?: (reply: AssistReply) => void) {
      if (busy) return;
      const id = Date.now();
      const history: Turn[] = turns.flatMap((t) => [{ role: 'me' as const, text: t.ask }, ...(t.reply ? [{ role: 'claude' as const, text: t.reply.reply }] : [])]);
      setTurns(key, (all) => [...all, { id, ask: text, picked }]);
      setBusy(true);
      const now = (ctl.current = new AbortController());
      try {
        const reply = await assist({ ...(await input()), picked, history, ask: text }, now.signal);
        now.signal.throwIfAborted();
        onReply?.(reply);
        change(id, { reply });
      } catch (e) {
        change(id, { error: now.signal.aborted ? '멈췄어요.' : e instanceof Error ? e.message : String(e) });
      } finally {
        setBusy(false);
      }
    },
    stop: () => ctl.current?.abort(),
    clear: () => setTurns(key, () => NONE),
    use: (t: AssistTurn, used: AssistTurn['used']) => change(t.id, { used: { ...t.used, ...used } }),
  };
}
export type Talk = ReturnType<typeof useTalk>;
